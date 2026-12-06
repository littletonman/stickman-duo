import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FightRoom} from '../room-worker.js';
import {Game} from '../site/game.js';
import {PICKUPS} from '../site/data.js';
import {INPUT_MASK, decodeLoadout, defaultLoadout, keyBit, mergeRemoteKeys} from '../site/online-protocol.js';
import {modeCopy, packSnapshot, unpackSnapshot} from '../site/online.js';

test('the header and footer distinguish local play, online entry, and a joined room', () => {
  assert.deepEqual(modeCopy(false), {badge: 'LOCAL MULTIPLAYER', tagline: 'ONE KEYBOARD, TWO FIGHTERS'});
  assert.deepEqual(modeCopy(true), {badge: 'ONLINE MULTIPLAYER', tagline: 'TWO COMPUTERS, ONE ARENA'});
  assert.deepEqual(modeCopy(true, 'V6F7'), {badge: 'ONLINE · ROOM V6F7', tagline: 'TWO COMPUTERS, ONE ARENA'});
});

test('a new weapon survives room loadout coding and projectile snapshots', () => {
  const loadouts = [decodeLoadout({...defaultLoadout(0), weapon: 'cannon'}), decodeLoadout(defaultLoadout(1))];
  const game = new Game(loadouts);
  game.attack(game.players[0], true);
  const view = unpackSnapshot(JSON.parse(JSON.stringify(packSnapshot(game))), loadouts);
  assert.equal(view.players[0].weapon.id, 'cannon');
  assert.equal(view.projectiles[0].type, 'cannon');
  assert.equal(view.projectiles[0].radius, 34);
  assert.equal(view.projectiles[0].owner, view.players[0]);
});

function setup() {
  const sockets = [];
  const saved = new Map();
  let alarm = null, ready;
  const ctx = {
    blockConcurrencyWhile: fn => { ready = fn(); },
    getWebSockets: () => sockets,
    storage: {
      get: async key => saved.get(key),
      put: async (key, value) => saved.set(key, structuredClone(value)),
      getAlarm: async () => alarm,
      setAlarm: async deadline => { alarm = deadline; },
      deleteAlarm: async () => { alarm = null; },
    },
  };
  const room = new FightRoom(ctx);
  function socket() {
    const messages = [];
    const ws = {
      readyState: 1, messages, attachment: {pending: Date.now() + 8000},
      close() { this.readyState = 3; },
      send: raw => messages.push(JSON.parse(raw)),
      serializeAttachment(a) { this.attachment = a; },
      deserializeAttachment() { return this.attachment; },
    };
    sockets.push(ws);
    return ws;
  }
  const send = (ws, type, fields = {}) => room.webSocketMessage(ws, JSON.stringify({type, ...fields}));
  return {room, ready, socket, send};
}

test('a room has two seats, shares loadouts, and enforces host snapshots and guest input per match', async () => {
  const {room, ready, socket, send} = setup();
  await ready;
  const [host, guest, third] = [socket(), socket(), socket()];
  await send(host, 'join', {create: true, token: 'a'.repeat(32)});
  await send(guest, 'join', {token: 'b'.repeat(32)});
  await send(third, 'join', {token: 'c'.repeat(32)});
  assert.equal(third.messages.at(-1).reason, 'full');
  assert.equal(guest.messages.at(-1).slot, 1);
  const loadout = {...defaultLoadout(1), weapon: 'pistol'};
  await send(guest, 'loadout', {loadout});
  assert.deepEqual(host.messages.at(-1).players[1].loadout, loadout);
  await send(guest, 'arena', {arena: 'sky'});
  assert.equal(host.messages.at(-1).arenaChoice, 'rooftop');
  await send(host, 'arena', {arena: 'meteor'});
  assert.equal(guest.messages.at(-1).arenaChoice, 'meteor');
  await send(host, 'ready', {ready: true});
  assert.equal(room.room.phase, 'lobby');
  await send(guest, 'ready', {ready: true});
  const {match} = room.room;
  assert.equal(room.room.phase, 'playing');
  assert.equal(guest.messages.at(-1).arena, 'meteor');
  const keys = {held: 1, pressed: 1, released: 0};
  await send(host, 'input', {match, keys});
  await send(guest, 'input', {match: 'stale', keys});
  await send(guest, 'input', {match, keys: {held: INPUT_MASK + 1, pressed: 0, released: 0}});
  assert.notEqual(host.messages.at(-1).type, 'input');
  assert.notEqual(guest.messages.at(-1).type, 'input');
  await send(guest, 'input', {match, keys});
  assert.deepEqual(host.messages.at(-1), {type: 'input', match, keys});
  const state = {phase: 'over', players: [{}, {}], sounds: ['hit']};
  await send(guest, 'snapshot', {match, state});
  assert.equal(room.room.phase, 'playing');
  await send(host, 'snapshot', {match, state});
  assert.equal(room.room.phase, 'finished');
  assert.ok(guest.messages.some(m => m.type === 'snapshot'));
  await send(host, 'ready', {ready: true});
  await send(guest, 'ready', {ready: true});
  assert.equal(room.room.phase, 'playing');
  assert.notEqual(room.room.match, match);
});

test('a reserved seat can reconnect to the live match; a refreshed host resets to the lobby', async () => {
  const {room, ready, socket, send} = setup();
  await ready;
  const [host, guest] = [socket(), socket()];
  const [a, b] = ['a'.repeat(32), 'b'.repeat(32)];
  await send(host, 'join', {create: true, token: a});
  await send(guest, 'join', {token: b});
  await send(host, 'ready', {ready: true});
  await send(guest, 'ready', {ready: true});
  const {match} = room.room;
  await room.webSocketClose(guest, 1006, '');
  assert.equal(host.messages.at(-1).players[1].connected, false);
  const reopenedGuest = socket();
  await send(reopenedGuest, 'join', {token: b, resume: match});
  assert.equal(host.messages.at(-1).players[1].connected, true);
  assert.equal(room.room.match, match);
  const refreshedHost = socket();
  await send(refreshedHost, 'join', {token: a});
  assert.equal(host.messages.at(-1).reason, 'replaced');
  assert.equal(reopenedGuest.messages.at(-1).phase, 'lobby');
  await send(refreshedHost, 'leave');
  assert.equal(reopenedGuest.messages.at(-1).reason, 'ended');
});

test('guest keyboard events map to fighter two and snapshots restore shared entities', () => {
  const keys = {held: new Set(), pressed: new Set(), released: new Set()};
  const right = keyBit('KeyD');
  const attack = keyBit('KeyF');
  mergeRemoteKeys(keys, {held: right | attack, pressed: right | attack, released: 0});
  mergeRemoteKeys(keys, {held: right, pressed: 0, released: attack});
  assert.deepEqual([...keys.held], ['ArrowRight']);
  assert.deepEqual([...keys.pressed], ['ArrowRight', 'Comma']);
  assert.deepEqual([...keys.released], ['Comma']);
  const loadouts = [0, 1].map(i => decodeLoadout(defaultLoadout(i)));
  const game = new Game(loadouts, {arena: 'meteor'});
  game.hazards.push({x: 540, y: 12, warning: 0, radius: 25});
  game.players[1].lean = .4;
  game.drop(PICKUPS[0], 460);
  game.attack(game.players[1]);
  const snapshot = JSON.parse(JSON.stringify(packSnapshot(game, ['drop'])));
  const view = unpackSnapshot(snapshot, loadouts);
  assert.equal(view.crates[0].type.id, 'heal');
  assert.equal(view.projectiles[0].owner, view.players[1]);
  assert.equal(view.players[1].weapon.id, 'bow');
  assert.equal(view.arena.id, 'meteor');
  assert.equal(view.hazards[0].x, 540);
  assert.equal(view.players[1].lean, .4);
});

test('the guest reconstructs a changing tilt from the host clock', () => {
  const loadouts = [0, 1].map(i => decodeLoadout(defaultLoadout(i)));
  const game = new Game(loadouts, {arena: 'orbit'});
  const bridge = () => unpackSnapshot(JSON.parse(JSON.stringify(packSnapshot(game))), loadouts).platforms[2];
  const start = bridge();
  for (let frame = 0; frame < 170; frame++)
    game.step(1 / 60, {held: new Set(), pressed: new Set(), released: new Set()});
  assert.notEqual(bridge().rise, start.rise);
  assert.deepEqual(bridge(), game.platforms[2]);
  assert.equal(bridge().y + bridge().rise / 2, 393);
});
