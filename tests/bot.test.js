import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOT_DIFFICULTIES, createBot } from '../site/bot.js';
import { CONTROLS, OFFENSE, DEFENSE, COLORS } from '../site/data.js';
import { Game } from '../site/game.js';

test('difficulty profiles react faster with fewer judgement errors', () => {
  const levels = Object.values(BOT_DIFFICULTIES);
  assert.equal(levels.length, 4);
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i].reaction < levels[i - 1].reaction);
    assert.ok(levels[i].aim < levels[i - 1].aim);
    for (const skill of ['defense', 'dash', 'super', 'ledges', 'crates']) {
      assert.ok(levels[i][skill] > levels[i - 1][skill]);
    }
  }
});

test('the bot jumps toward Orbit Station’s bridge rather than walking underneath it', () => {
  const game = new Game([0, 1].map(i => ({weapon: OFFENSE[0], defense: DEFENSE[0], color: COLORS[i].value})), {arena: 'orbit'});
  const bot = createBot('expert', () => .5);
  game.phase = 'play';
  for (let frame = 0; frame < 120; frame++) {
    const input = {held: new Set(), pressed: new Set(), released: new Set()};
    bot(game, input);
    game.step(1 / 120, input);
  }
  assert.ok(game.players[1].x < 750);
  assert.ok(game.players[1].y < 440);
});

for (const level of Object.keys(BOT_DIFFICULTIES)) {
  test(`${level} guides seat two to attack without affecting player-one input`, () => {
    const game = new Game([0, 1].map(i => ({weapon: OFFENSE[0], defense: DEFENSE[0], color: COLORS[i].value})));
    const bot = createBot(level, () => .5);
    const keys = new Set(Object.values(CONTROLS[1]));
    game.phase = 'play';
    for (let i = 0; i < 360 && game.players[0].health === 100; i++) {
      const input = {held: new Set(), pressed: new Set(), released: new Set()};
      bot(game, input);
      for (const group of Object.values(input)) assert.ok([...group].every(k => keys.has(k)));
      game.step(1 / 120, input);
    }
    assert.ok(game.players[0].health < 100);
  });
}
