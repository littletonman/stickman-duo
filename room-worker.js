import { ROOM_CODE, decodeLoadout, defaultLoadout, encodeLoadout, validInput } from './site/online-protocol.js';
import { ARENA_CHOICES, DEFAULT_ARENA, chooseArena } from './site/arenas.js';

const RECONNECT_MS = 30_000;
const JOIN_MS = 8_000;
const MAX_MESSAGE = 48 * 1024;
const MAX_PENDING = 4;
const NOW = () => Date.now();

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const code = url.pathname.match(/^\/api\/room\/([^/]+)$/)?.[1];
    if (!ROOM_CODE.test(code ?? '')) return new Response('Not found', {status: 404});
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket required', {status: 426, headers: {'Cache-Control': 'no-store'}});
    }
    if (request.headers.get('Origin') !== url.origin) return new Response('Not allowed', {status: 403});
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};

export class FightRoom {
  constructor(ctx) {
    this.ctx = ctx;
    this.sockets = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.room = await ctx.storage.get('room') ?? {seats: [null, null], phase: 'lobby', match: null};
      for (const socket of ctx.getWebSockets()) {
        const slot = socket.deserializeAttachment()?.slot;
        if (slot === 0 || slot === 1) this.sockets.set(slot, socket);
      }
    });
  }

  async fetch() {
    if (this.ctx.getWebSockets().filter(ws => ws.deserializeAttachment()?.pending).length >= MAX_PENDING) {
      return new Response('Room busy', {status: 429});
    }
    const {0: client, 1: server} = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({pending: NOW() + JOIN_MS});
    await this.schedule();
    return new Response(null, {status: 101, webSocket: client});
  }

  send(socket, message) {
    if (socket?.readyState !== 1) return;
    try { socket.send(JSON.stringify(message)); } catch {}
  }

  publish() {
    const {seats, phase, match, arenaChoice = DEFAULT_ARENA, arena = DEFAULT_ARENA} = this.room;
    const players = seats.map((seat, i) => seat && {
      loadout: seat.loadout, ready: seat.ready, connected: this.sockets.has(i),
    });
    for (const [slot, socket] of this.sockets) this.send(socket, {type: 'state', slot, players, phase, match, arenaChoice, arena});
  }

  async save() {
    await this.ctx.storage.put('room', this.room);
  }

  reset() {
    this.room.phase = 'lobby';
    this.room.match = null;
    delete this.room.final;
    for (const seat of this.room.seats) if (seat) seat.ready = false;
  }

  async schedule() {
    const deadlines = [
      ...this.room.seats.map(seat => seat?.expires),
      ...this.ctx.getWebSockets().map(ws => ws.deserializeAttachment()?.pending),
    ].filter(Boolean);
    const next = deadlines.length ? Math.min(...deadlines) : null;
    const previous = await this.ctx.storage.getAlarm();
    if (next === previous) return;
    if (next === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(next);
  }

  reject(socket, reason) {
    this.send(socket, {type: 'error', reason});
    socket.serializeAttachment(null);
    socket.close(4001, reason);
  }

  async join(socket, m) {
    if (!/^[a-f0-9]{32}$/.test(m.token ?? '')) return this.reject(socket, 'invalid');
    const seats = this.room.seats;
    let slot = seats.findIndex(seat => seat?.token === m.token);
    if (slot === -1) {
      if (m.create) {
        if (seats[0]) return this.reject(socket, 'taken');
        slot = 0;
      } else {
        if (!seats[0]) return this.reject(socket, 'missing');
        if (seats[1]) return this.reject(socket, 'full');
        slot = 1;
      }
      seats[slot] = {token: m.token, loadout: defaultLoadout(slot), ready: false, expires: null};
    } else {
      const old = this.sockets.get(slot);
      if (old && old !== socket) this.reject(old, 'replaced');
      seats[slot].expires = null;
      if (this.room.match && m.resume !== this.room.match) this.reset();
    }
    this.sockets.set(slot, socket);
    socket.serializeAttachment({slot});
    await this.save();
    this.publish();
    if (slot === 1 && this.room.phase === 'finished' && this.room.final) {
      this.send(socket, {type: 'snapshot', match: this.room.match, state: this.room.final});
    }
    await this.schedule();
  }

  async webSocketMessage(socket, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MESSAGE) {
      if (socket.deserializeAttachment()?.pending) this.reject(socket, 'invalid');
      else socket.close(1009, 'Message too large');
      return;
    }
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const info = socket.deserializeAttachment();
    if (info?.pending) {
      if (m.type === 'join') await this.join(socket, m);
      return;
    }
    const slot = info?.slot;
    if (this.sockets.get(slot) !== socket) return;
    if (m.type === 'leave') return this.disconnect(socket, true);
    const {seats, phase, match} = this.room;
    const opponent = this.sockets.get(1 - slot);
    if (m.type === 'input' || m.type === 'snapshot') {
      if (!opponent || m.match !== match || phase !== 'playing') return;
      if (m.type === 'input' && slot === 1 && validInput(m.keys)) this.send(opponent, {type: 'input', match, keys: m.keys});
      if (m.type === 'snapshot' && slot === 0 && m.state?.players?.length === 2) {
        this.send(opponent, {type: 'snapshot', match, state: m.state});
        if (m.state.phase === 'over') {
          this.room.phase = 'finished';
          this.room.final = {...m.state, sounds: []};
          seats.forEach(seat => { if (seat) seat.ready = false; });
          await this.save();
          this.publish();
        }
      }
      return;
    }
    if (m.type === 'lobby') {
      this.reset();
    } else if (m.type === 'loadout' && phase === 'lobby') {
      const loadout = decodeLoadout(['weapon', 'defense', 'color'].includes(m.pick)
        ? {...seats[slot].loadout, [m.pick]: m.value} : m.loadout);
      if (!loadout) return;
      seats[slot].loadout = encodeLoadout(loadout);
      seats[slot].ready = false;
    } else if (m.type === 'arena' && slot === 0 && phase === 'lobby' && ARENA_CHOICES.some(a => a.id === m.arena)) {
      this.room.arenaChoice = m.arena;
      seats.forEach(seat => { if (seat) seat.ready = false; });
    } else if (m.type === 'ready' && phase !== 'playing' && typeof m.ready === 'boolean') {
      seats[slot].ready = m.ready;
      if (this.sockets.size === 2 && seats.every(seat => seat?.ready)) {
        this.room.phase = 'playing';
        this.room.match = crypto.randomUUID();
        this.room.arena = chooseArena(this.room.arenaChoice).id;
        delete this.room.final;
        seats.forEach(seat => { seat.ready = false; });
      }
    } else return;
    await this.save();
    this.publish();
  }

  remove(slot) {
    this.room.seats[slot] = null;
    this.reset();
    if (slot === 0) {
      const guest = this.sockets.get(1);
      if (guest) this.reject(guest, 'ended');
      this.sockets.clear();
      this.room.seats[1] = null;
      delete this.room.arenaChoice;
    }
  }

  async disconnect(socket, leave = false) {
    const slot = socket.deserializeAttachment()?.slot;
    socket.serializeAttachment(null);
    if (this.sockets.get(slot) !== socket) return this.schedule();
    this.sockets.delete(slot);
    const seat = this.room.seats[slot];
    seat.ready = false;
    if (leave) {
      this.remove(slot);
      socket.close(1000, 'left');
    } else seat.expires = NOW() + RECONNECT_MS;
    await this.save();
    this.publish();
    await this.schedule();
  }

  webSocketClose(socket) {
    if (socket.readyState === 2) socket.close(1000);
    return this.disconnect(socket);
  }

  webSocketError(socket) { return this.disconnect(socket); }

  async alarm() {
    const now = NOW();
    for (const socket of this.ctx.getWebSockets()) {
      const pending = socket.deserializeAttachment()?.pending;
      if (pending && pending <= now) this.reject(socket, 'timeout');
    }
    for (const [i, seat] of this.room.seats.entries()) {
      if (seat?.expires && seat.expires <= now) this.remove(i);
    }
    await this.save();
    this.publish();
    await this.schedule();
  }
}
