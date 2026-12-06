import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLORS, CONTROLS, DEFENSE, OFFENSE, PICKUPS } from '../site/data.js';
import { Game, GROUND } from '../site/game.js';

const empty = () => ({held: new Set(), pressed: new Set(), released: new Set()});
const dt = 1 / 120;
function advance(game, duration, held = []) {
  const input = empty();
  input.held = new Set(held);
  for (let i = 0; i < Math.round(duration / dt); i++) game.step(dt, input);
}
function press(game, ...codes) {
  game.step(dt, {held: new Set(codes), pressed: new Set(codes), released: new Set()});
}
function make(weapon = OFFENSE[0], defense = DEFENSE[0], distance = 58) {
  const game = new Game([
    {weapon, defense: DEFENSE[0], color: COLORS[0].value},
    {weapon: OFFENSE[1], defense, color: COLORS[1].value},
  ], {random: () => .5});
  advance(game, 1.65);
  assert.equal(game.phase, 'play');
  game.players[0].x = 390;
  game.players[1].x = 390 + distance;
  return game;
}

test('both control sets act in the same frame and a dodge avoids damage', () => {
  const game = make(OFFENSE[0], DEFENSE[0], 240);
  const [a, b] = game.players;
  press(game, CONTROLS[0].right, CONTROLS[0].jump, CONTROLS[1].left, CONTROLS[1].down);
  assert.ok(a.x > 390 && a.y < GROUND);
  assert.ok(b.x < 630 && b.crouch && b.dodge > 0);
  game.hit(a, b, 30, a.x);
  assert.equal(b.health, 100);
  advance(game, .27, [CONTROLS[1].down]);
  assert.ok(b.crouch && !b.dodge);
});

for (const weapon of OFFENSE) {
  test(`${weapon.name} hits and charges meters; ${weapon.super} spends meter and hits harder`, () => {
    const distance = {knife: 58, sword: 106, spear: 140, bow: 200, pistol: 220, boomerang: 160, ice: 200}[weapon.id];
    const game = make(weapon, DEFENSE[0], distance);
    const [a, b] = game.players;
    press(game, CONTROLS[0].attack);
    if (weapon.id === 'bow') {
      advance(game, .9, [CONTROLS[0].attack]);
      assert.equal(b.health, 100, 'bow only shoots on release');
      game.step(dt, {...empty(), released: new Set([CONTROLS[0].attack])});
    }
    advance(game, 1.35);
    const basicDamage = 100 - b.health;
    assert.ok(basicDamage > 0);
    assert.ok(a.meter > 0 && b.meter > 0);
    if (weapon.id === 'bow') assert.equal(basicDamage, 21);
    if (weapon.id === 'boomerang') assert.equal(basicDamage, 14, 'outbound and returning hits');
    if (weapon.id === 'ice') assert.ok(b.buffs.chill > 0);
    a.meter = 100;
    press(game, CONTROLS[0].super);
    assert.equal(game.notice.text, weapon.super);
    assert.ok(a.meter < 100);
    advance(game, 1.35);
    assert.ok(100 - basicDamage - b.health > basicDamage);
    if (weapon.id === 'spear') assert.ok(a.x > 390);
  });
}

test('Shield protects in front, bubble protects everywhere and recharges, thorns reflect', () => {
  for (const defense of DEFENSE) {
    const game = make(OFFENSE[0], defense);
    const [a, b] = game.players;
    press(game, CONTROLS[1].defend);
    game.hit(a, b, 10, a.x);
    if (defense.id === 'shield') {
      assert.ok(b.health > 97 && b.health < 100);
      game.hit(a, b, 10, b.x + 40);
      assert.ok(b.health < 88);
    } else if (defense.id === 'bubble') {
      game.hit(a, b, 10, b.x + 40);
      assert.equal(b.health, 100);
      advance(game, 1.2);
      press(game, CONTROLS[1].defend);
      assert.equal(b.bubble, 0);
      advance(game, 4);
      press(game, CONTROLS[1].defend);
      assert.ok(b.bubble > 0);
    } else {
      assert.ok(a.health < 100 && b.health > 90 && b.health < 100);
    }
  }
});

for (const pickup of PICKUPS) {
  test(`falling ${pickup.name} crate applies its effect on contact`, () => {
    const game = make();
    const [a, b] = game.players;
    a.health = 51;
    game.drop(pickup, a.x);
    assert.ok(game.crates[0].y < 0);
    advance(game, 4);
    assert.equal(game.crates.length, 0);
    switch (pickup.id) {
      case 'heal': assert.equal(a.health, 80); break;
      case 'power': game.hit(a, b, 10, a.x); assert.equal(b.health, 85); break;
      case 'speed': advance(game, .1, [CONTROLS[0].left]); assert.ok(a.x < 355); break;
      case 'jump':
        press(game, CONTROLS[0].jump);
        advance(game, .2);
        press(game, CONTROLS[0].jump);
        assert.equal(a.jumps, 2);
        assert.ok(a.vy < -500);
        break;
      case 'super': assert.equal(a.meter, 100); break;
      case 'star': game.hit(b, a, 10, b.x); assert.equal(a.health, 51); break;
      case 'trap': assert.equal(a.health, 34); break;
    }
  });
}

test('rounds reset health, a tie replays, and two wins end a best of three', () => {
  const game = make();
  game.players[0].health = game.players[1].health = 0;
  advance(game, 2.1);
  assert.equal(game.round, 1);
  assert.deepEqual(game.players.map(p => p.wins), [0, 0]);
  for (const [index, loser] of [1, 0, 1].entries()) {
    advance(game, 1.7);
    assert.equal(game.round, index + 1);
    assert.deepEqual(game.players.map(p => p.health), [100, 100]);
    game.players[loser].health = 0;
    advance(game, 2.1);
  }
  assert.equal(game.phase, 'over');
  assert.equal(game.winner.i, 0);
  assert.deepEqual(game.players.map(p => p.wins), [2, 1]);
});
