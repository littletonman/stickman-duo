import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { padActions } from '../site/touch.js';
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
    for (const {y, dy = 0} of arena.platforms) assert.ok(clearance * HEIGHT > y + Math.abs(dy), arena.id);
  }
});

test('the D-pad has a neutral zone and supports moving and jumping together', () => {
  assert.deepEqual(padActions(.1, -.2), []);
  assert.deepEqual(padActions(-.75, 0), ['left']);
  assert.deepEqual(padActions(.75, -.8), ['right', 'jump']);
  assert.deepEqual(padActions(0, .7), ['down']);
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
