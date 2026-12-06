import { CONTROLS, PICKUPS } from './data.js';
import { ROOM_ALPHABET, SOUND_EVENTS, decodeLoadout, keyBit } from './online-protocol.js';
import { chooseArena, platformsAt, surfaceY } from './arenas.js';

const randomHex = () => [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');
export const randomCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map(n => ROOM_ALPHABET[n % ROOM_ALPHABET.length]).join('');

export function modeCopy(isOnline, roomCode) {
  if (!isOnline) return {badge: 'LOCAL MULTIPLAYER', tagline: 'ONE KEYBOARD, TWO FIGHTERS'};
  return {badge: roomCode ? `ONLINE · ROOM ${roomCode}` : 'ONLINE MULTIPLAYER', tagline: 'TWO COMPUTERS, ONE ARENA'};
}

export class OnlineRoom {
  constructor(code, create, change) {
    Object.assign(this, {code, create, change, state: null, activeMatch: null, keys: 0,
      received: null, previous: null, attempts: 0, status: 'connecting', socket: null});
    try {
      const key = `stickman-room-${code}`;
      this.token = sessionStorage.getItem(key) || randomHex();
      sessionStorage.setItem(key, this.token);
    } catch { this.token = randomHex(); }
    this.connect();
  }

  connect() {
    const url = new URL(`./api/room/${this.code}`, location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = this.socket = new WebSocket(url);
    const timeout = setTimeout(() => socket.close(), 8000);
    socket.onopen = () => this.send('join', {create: this.create, token: this.token, resume: this.activeMatch});
    socket.onmessage = event => {
      let m;
      try { m = JSON.parse(event.data); } catch { return; }
      if (m.type === 'error') {
        clearTimeout(timeout);
        this.status = m.reason;
        this.change(this, m);
      } else if (m.type === 'state') {
        clearTimeout(timeout);
        this.status = 'connected';
        this.attempts = 0;
        this.create = false;
        this.state = m;
        this.change(this, m);
      } else if (m.match === this.activeMatch) {
        this.change(this, m);
      }
    };
    socket.onclose = () => {
      clearTimeout(timeout);
      if (this.closed || !['connecting', 'connected', 'reconnecting'].includes(this.status)) return;
      if (!this.state || this.attempts >= 6) this.status = 'unavailable';
      else {
        this.status = 'reconnecting';
        this.retry = setTimeout(() => this.connect(), Math.min(4500, 600 * 2 ** this.attempts++));
      }
      this.change(this);
    };
  }

  send(type, fields = {}) {
    if (this.socket?.readyState === WebSocket.OPEN && this.socket.bufferedAmount < 96 * 1024) {
      this.socket.send(JSON.stringify({type, ...fields}));
    }
  }

  get bothConnected() {
    return this.status === 'connected' && this.state?.players.every(p => p?.connected);
  }

  setMatch(match) {
    this.activeMatch = match;
    this.previous = this.received = null;
    this.keys = 0;
  }

  key(code, down) {
    const mask = keyBit(code);
    if (!mask || Boolean(this.keys & mask) === down) return;
    this.keys = down ? this.keys | mask : this.keys & ~mask;
    this.send('input', {match: this.activeMatch, keys: {held: this.keys, pressed: down ? mask : 0, released: down ? 0 : mask}});
  }

  clearKeys() {
    if (this.keys) this.send('input', {match: this.activeMatch, keys: {held: 0, pressed: 0, released: this.keys}});
    this.keys = 0;
  }

  accept(frame, play) {
    const roster = this.state.players.map(p => decodeLoadout(p?.loadout));
    const view = unpackSnapshot(frame, roster);
    if (!view) return;
    this.previous = this.received;
    this.received = {view, at: performance.now()};
    for (const sound of frame.sounds ?? []) if (SOUND_EVENTS.includes(sound)) play(sound);
  }

  view(now) {
    if (!this.received) return null;
    const {view, at} = this.received;
    const before = this.previous;
    if (!before || view.phase !== before.view.phase || view.round !== before.view.round) return view;
    const blend = Math.min(1, Math.max(0, (now - at) / Math.max(25, Math.min(90, at - before.at))));
    const time = before.view.time + (view.time - before.view.time) * blend;
    const platforms = platformsAt(view.arena, time);
    const players = view.players.map((p, i) => {
      const last = before.view.players[i];
      const x = last.x + (p.x - last.x) * blend;
      const localMotion = i === 1 && view.phase === 'play' && this.bothConnected && this.keys
        ? (Number(Boolean(this.keys & keyBit(CONTROLS[0].right))) - Number(Boolean(this.keys & keyBit(CONTROLS[0].left)))) * 11 : 0;
      const edge = view.arena.walls ? 42 : -180;
      const renderedX = Math.max(edge, Math.min(1120 - edge, x + localMotion));
      const ground = view.arena.terrain && last.groundId === p.groundId && platforms[p.groundId];
      const y = ground && renderedX >= ground.x && renderedX <= ground.x + ground.w
        ? surfaceY(ground, renderedX) : last.y + (p.y - last.y) * blend;
      return {...p, x: renderedX, y,
        lean: (last.lean ?? 0) + ((p.lean ?? 0) - (last.lean ?? 0)) * blend};
    });
    const hazards = view.hazards.map(rock => {
      const last = before.view.hazards.find(h => h.x === rock.x);
      return last && last.warning <= 0 && rock.warning <= 0
        ? {...rock, y: last.y + (rock.y - last.y) * blend} : rock;
    });
    return {...view, time, hazards, players, platforms};
  }

  leave() {
    this.closed = true;
    clearTimeout(this.retry);
    this.send('leave');
    this.socket?.close();
  }
}

export function packSnapshot(game, sounds = []) {
  const {players, projectiles, crates, effects, hazards, arena, round, time, phase, timer, winner, notice} = game;
  return {
    players: players.map(({weapon, defense, color, ...rest}) => rest),
    projectiles: projectiles.map(({owner, struck, volley, ...rest}) => ({...rest, owner: owner.i})),
    crates: crates.map(({type, ...rest}) => ({...rest, type: type.id})),
    effects, hazards, arena: arena.id, round, time, phase, timer, winner: winner?.i ?? null, notice, sounds,
  };
}

export function unpackSnapshot(frame, roster) {
  if (!frame || frame.players?.length !== 2 || !roster.every(Boolean) ||
      ![frame.projectiles, frame.crates, frame.effects, frame.sounds].every(Array.isArray) ||
      !['intro', 'play', 'result', 'over'].includes(frame.phase) ||
      !frame.players.every(p => [p?.x, p?.y, p?.health, p?.meter].every(Number.isFinite) &&
        [0, 1, 2].includes(p.wins) && p.buffs)) return null;
  const players = frame.players.map((p, i) => ({...p, ...roster[i], i}));
  const crates = frame.crates.map(c => ({...c, type: PICKUPS.find(p => p.id === c?.type)})).filter(c => c.type);
  const projectiles = frame.projectiles.filter(s => [0, 1].includes(s?.owner)).map(s => ({...s, owner: players[s.owner]}));
  const arena = chooseArena(frame.arena);
  const hazards = Array.isArray(frame.hazards) ? frame.hazards : [];
  return {...frame, arena, hazards, platforms: platformsAt(arena, frame.time), players, crates, projectiles, winner: players[frame.winner] ?? null};
}
