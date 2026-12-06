import assert from 'node:assert/strict';
import { test } from 'node:test';
import { padActions } from '../site/touch.js';
import { Game } from '../site/game.js';
import { decodeLoadout, defaultLoadout, keyBit, mergeRemoteKeys, validInput } from '../site/online-protocol.js';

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
