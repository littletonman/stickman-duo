import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createTouchControls, padActions, preventTouchZoom, screenPadActions } from '../site/touch.js';
import { Game } from '../site/game.js';
import { ARENAS, HEIGHT } from '../site/arenas.js';
import { decodeLoadout, defaultLoadout, keyBit, mergeRemoteKeys, validInput } from '../site/online-protocol.js';

test('touch options and the thumb dock are anchored to the arena, hidden by default', async () => {
  const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
  const arena = html.match(/<div class="arena">([\s\S]*?)<\/div><\/div>/)?.[1] ?? '';
  assert.match(arena, /id="touch-toolbar"[^>]* hidden>/);
  assert.match(arena, /id="touch-room"[^>]*aria-label="Back to room"/);
  assert.match(arena, /id="touch-sound"[^>]*aria-label="Mute sound"/);
  assert.match(arena, /id="touch-controls"[^>]* hidden>/);
});

test('the wide-screen touch fallback starts below every playable surface', async () => {
  const css = await readFile(new URL('../site/style.css', import.meta.url), 'utf8');
  const clearance = Number(css.match(/--touch-floor-clearance:\s*([.\d]+)/)?.[1]);
  for (const arena of ARENAS) {
    for (const {y, dy = 0, rise = 0, tilt = 0} of arena.platforms)
      assert.ok(clearance * HEIGHT > y + Math.max(0, rise) + Math.abs(dy) + Math.abs(tilt) / 2, arena.id);
  }
});

test('the joystick has a neutral zone, supports diagonals and re-arms a jump near center', () => {
  assert.deepEqual(padActions(.1, -.2), []);
  assert.deepEqual(padActions(-.75, 0), ['left']);
  assert.deepEqual(padActions(.75, -.8), ['right', 'jump']);
  assert.deepEqual(padActions(0, .7), ['down']);
  assert.deepEqual(padActions(0, -.45, ['jump']), ['jump']);
  assert.deepEqual(padActions(0, -.2, ['jump']), []);
  assert.deepEqual(padActions(0, -.45), []);
});

test('a quarter turn maps screen positions to the same logical pad directions', () => {
  assert.deepEqual(screenPadActions(.8, .75, true), ['right', 'jump']);
  assert.deepEqual(screenPadActions(-.8, -.75, true), ['left', 'down']);
  assert.deepEqual(screenPadActions(.1, -.1, true), []);
  assert.deepEqual(screenPadActions(.8, .75, false), ['right', 'down']);
});

test('touch contacts survive independently but missing, cancelled or sliding contacts release', () => {
  const doc = new EventTarget();
  const pad = {contains: el => el === pad, getBoundingClientRect: () => ({left: 0, top: 0})};
  const ring = {style: {setProperty() {}}, hidden: true};
  const button = {closest: () => button, contains: el => el === button,
    dataset: {touch: 'attack'}, classList: {toggle() {}}};
  const root = Object.assign(new EventTarget(), {ownerDocument: doc,
    querySelector: selector => selector === '.joystick-zone' ? pad : ring,
    querySelectorAll: () => [button]});
  doc.elementFromPoint = () => pad;
  const held = new Set(), pressed = [];
  let enabled = true;
  const reset = createTouchControls(root, (action, down) => {
    if (down) { held.add(action); pressed.push(action); }
    else held.delete(action);
  }, {enabled: () => enabled});
  const touch = (identifier, target, clientX, clientY) => ({identifier, target, clientX, clientY});
  const emit = (type, touches, changedTouches) =>
    doc.dispatchEvent(Object.assign(new Event(type), {touches, changedTouches}));
  const thumb = touch(17, pad, 80, 80), jump = {...thumb, clientY: 56};
  const attack = touch(42, button, 600, 70);

  emit('touchstart', [thumb, attack], [thumb, attack]);
  assert.equal(ring.hidden, false);
  emit('touchmove', [jump, attack], [jump]);
  assert.deepEqual([...held], ['attack', 'jump']);
  emit('touchmove', [jump, attack], [attack]);
  assert.deepEqual([...held], ['jump']);
  emit('touchend', [], []);
  assert.equal(held.size, 0);
  assert.equal(ring.hidden, true);

  emit('touchstart', [thumb, attack], [thumb, attack]);
  const flick = {...thumb, clientX: 130};
  emit('touchmove', [flick, attack], [flick]);
  assert.deepEqual(pressed.slice(-2), ['right', 'dash']);
  assert.deepEqual([...held], ['attack', 'right']);
  emit('touchcancel', [attack], [flick]);
  assert.deepEqual([...held], ['attack']);
  doc.dispatchEvent(Object.assign(new Event('pointercancel'), {pointerType: 'touch'}));
  assert.equal(held.size, 0);
  emit('touchstart', [thumb], [thumb]);
  reset();
  assert.equal(ring.hidden, true);
  enabled = false;
  emit('touchstart', [thumb, attack], [thumb, attack]);
  assert.equal(held.size, 0);
  assert.equal(ring.hidden, true);
});

test('touch zoom guards allow pinch recovery only while zoomed and preserve form taps', () => {
  const doc = new EventTarget();
  const viewport = Object.assign(new EventTarget(), {scale: 1, offsetTop: 10, offsetLeft: 20});
  const reset = Object.assign(new EventTarget(), {style: {}});
  let reapplied = 0;
  const meta = {cloneNode: () => meta, replaceWith: () => reapplied++};
  doc.querySelector = () => meta;
  let match = false;
  doc.documentElement = {classList: {toggle() {}, contains: () => match}};
  doc.getElementById = () => reset;
  preventTouchZoom(doc, viewport, () => true);

  const send = (type, props = {}) => doc.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), props));
  const outside = {closest: () => null};
  const field = {closest: () => true};
  function tapFrom(node, type = 'touchend') {
    const event = Object.assign(new Event(type, {cancelable: true}), {touches: [], changedTouches: [{clientX: 10, clientY: 20}]});
    Object.defineProperty(event, 'target', {value: node});
    return doc.dispatchEvent(event);
  }
  assert.equal(send('gesturestart'), false);
  assert.equal(send('touchmove', {touches: [{}, {}]}), false);
  assert.equal(tapFrom(outside), true);
  assert.equal(tapFrom(outside), false);
  assert.equal(tapFrom(field), true);
  match = true;
  assert.equal(tapFrom(outside, 'touchstart'), false);
  assert.equal(tapFrom(outside), false);
  assert.equal(tapFrom(field, 'touchstart'), true);
  assert.equal(tapFrom(field), true);
  assert.equal(reset.hidden, true);
  viewport.scale = 2;
  viewport.dispatchEvent(new Event('resize'));
  assert.equal(reset.hidden, false);
  reset.dispatchEvent(new Event('click'));
  assert.equal(reapplied, 1);
  assert.equal(send('touchmove', {touches: [{}, {}]}), true);
  assert.equal(tapFrom(outside, 'touchstart'), true);
  viewport.scale = 1;
  viewport.dispatchEvent(new Event('resize'));
  assert.equal(reset.hidden, true);
});

test('direct dash and direction relay together to an online guest fighter', () => {
  const game = new Game([0, 1].map(i => decodeLoadout(defaultLoadout(i))));
  game.phase = 'play';
  const input = {held: new Set(), pressed: new Set(), released: new Set()};
  const held = keyBit('KeyA') | keyBit('ShiftLeft');
  const frame = {held, pressed: held, released: 0};
  assert.ok(validInput(frame));
  mergeRemoteKeys(input, frame);
  game.step(1 / 120, input);
  assert.equal(game.players[1].dashDir, -1);
  assert.ok(game.players[1].vx < -650);
  assert.equal(game.players[0].dash, 0);
});
