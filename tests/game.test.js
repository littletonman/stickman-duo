import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLORS, CONTROLS, DEFENSE, OFFENSE, PICKUPS } from '../site/data.js';
import { ARENAS, chooseArena, surfaceY } from '../site/arenas.js';
import { DAMAGE_SCALE, Game, GROUND, RETURN_DAMAGE_SCALE } from '../site/game.js';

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

test('an attack flashes before impact and a miss locks out another attack briefly', () => {
  const game = make(OFFENSE[0], DEFENSE[0], 145);
  const [a, b] = game.players;
  press(game, CONTROLS[0].attack);
  assert.ok(a.pendingAttack && a.windup > .25);
  advance(game, .25);
  assert.equal(b.health, 100);
  advance(game, .06);
  assert.equal(a.pendingAttack, false);
  assert.ok(a.recovery > .18);
  press(game, CONTROLS[0].attack, CONTROLS[0].dash);
  assert.equal(a.pendingAttack, false);
  assert.equal(a.dash, 0);
});

test('a late defend parries, cancels the attacker and creates a punish window', () => {
  for (const defense of DEFENSE) {
    const game = make(OFFENSE[0], defense);
    const [a, b] = game.players;
    const events = [];
    game.emit = event => events.push(event);
    press(game, CONTROLS[0].attack);
    advance(game, .20);
    press(game, CONTROLS[1].defend);
    advance(game, .1);
    assert.equal(b.health, 100, defense.id);
    assert.ok(a.stun > .55);
    assert.equal(b.parryWindow, 0);
    assert.ok(events.includes('parry'));
    assert.equal(game.notice.text, 'PARRY!');
    press(game, CONTROLS[0].attack, CONTROLS[0].super);
    assert.equal(a.pendingAttack, false);
  }
});

test('dodge invulnerability expires before the dodge animation; three hits break a chain', () => {
  const game = make();
  const [a, b] = game.players;
  press(game, CONTROLS[1].down);
  game.hit(a, b, 10, a.x);
  assert.equal(b.health, 100);
  advance(game, .18);
  assert.ok(b.dodge > 0 && !b.dodgeGrace);
  for (let i = 0; i < 3; i++) game.hit(a, b, 10, a.x);
  assert.equal(b.health, 100 - 30 * DAMAGE_SCALE);
  assert.ok(b.stun > 0 && b.comboGrace > .4);
  game.hit(a, b, 10, a.x);
  assert.equal(b.health, 100 - 30 * DAMAGE_SCALE);
  advance(game, .48);
  game.hit(a, b, 10, a.x);
  assert.equal(b.health, 100 - 40 * DAMAGE_SCALE);
});

test('only one boomerang can fly at a time and a timed parry catches the return', () => {
  const game = make(OFFENSE.find(w => w.id === 'boomerang'), DEFENSE[0], 140);
  const [a, b] = game.players;
  press(game, CONTROLS[0].attack);
  advance(game, .4);
  const [shot] = game.projectiles;
  assert.ok(shot);
  a.cooldown = 0;
  a.meter = 100;
  press(game, CONTROLS[0].attack, CONTROLS[0].super);
  assert.equal(a.pendingAttack, false);
  assert.equal(a.meter, 100);
  Object.assign(shot, {returning: true, x: b.x + 39, y: b.y - 54});
  const health = b.health;
  press(game, CONTROLS[1].defend);
  advance(game, .06);
  assert.equal(b.health, health);
  assert.equal(game.projectiles.length, 0);
  assert.ok(a.parryStun > .5);
});

test('Spring Glove rushes into reach and deflects light but not heavy shots', () => {
  const game = make(OFFENSE.find(w => w.id === 'gauntlet'), DEFENSE[0], 126);
  const [glove, target] = game.players;
  const start = glove.x;
  press(game, CONTROLS[0].attack);
  advance(game, .32);
  assert.ok(glove.x > start + 40);
  assert.ok(target.health < 100);
  const shot = {owner: target, x: glove.x, y: glove.y - 55, vx: 0, vy: 0, life: 1, age: 0, radius: 8};
  game.projectiles.push({...shot, damage: 7});
  game.updateProjectiles(dt);
  assert.equal(glove.health, 100);
  game.projectiles.push({...shot, damage: 13});
  game.updateProjectiles(dt);
  assert.equal(glove.health, 100 - 13 * DAMAGE_SCALE);
});

for (const weapon of OFFENSE) {
  test(`${weapon.name} hits and charges meters; ${weapon.super} spends meter and hits harder`, () => {
    const distance = {knife: 58, sword: 106, spear: 140, bow: 200, pistol: 220, boomerang: 160, ice: 200,
      hammer: 78, gauntlet: 65, slingshot: 195, spark: 205, paint: 144, fan: 190,
      stars: 170, dart: 230, cannon: 185, ribbon: 140, saber: 76, bubbles: 155, disc: 132, fist: 137}[weapon.id];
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
    if (weapon.id === 'bow') assert.ok(Math.abs(basicDamage - 18 * DAMAGE_SCALE) < 1e-9);
    if (weapon.id === 'boomerang') assert.ok(Math.abs(basicDamage - 7 * (1 + RETURN_DAMAGE_SCALE) * DAMAGE_SCALE) < 1e-9, 'outbound and weaker returning hits');
    if (weapon.id === 'ice') assert.ok(b.buffs.chill > 0);
    if (weapon.id === 'boomerang') {
      for (let i = 0; i < 120 && game.projectiles.length; i++) game.step(dt, empty());
      assert.equal(game.projectiles.length, 0);
    }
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
    advance(game, .16, [CONTROLS[1].defend]);
    game.hit(a, b, 10, a.x);
    if (defense.id === 'shield') {
      const guardedHealth = 100 - 10 * .22 * DAMAGE_SCALE;
      assert.equal(b.health, guardedHealth);
      game.hit(a, b, 10, b.x + 40);
      assert.equal(b.health, guardedHealth - 10 * DAMAGE_SCALE);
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
      case 'heal': assert.equal(a.health, 51 + 29 * DAMAGE_SCALE); break;
      case 'power': game.hit(a, b, 10, a.x); assert.equal(b.health, 100 - 15 * DAMAGE_SCALE); break;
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
      case 'trap': assert.equal(a.health, 51 - 17 * DAMAGE_SCALE); break;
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

function enterArena(arena) {
  const game = new Game([
    {weapon: OFFENSE[0], defense: DEFENSE[0], color: COLORS[0].value},
    {weapon: OFFENSE[1], defense: DEFENSE[1], color: COLORS[1].value},
  ], {arena, random: () => .5});
  advance(game, 1.65);
  return game;
}

test('each arena has safe spawns and Random can choose distinct arenas', () => {
  for (const arena of ARENAS) {
    const game = enterArena(arena.id);
    assert.equal(game.arena.id, arena.id);
    for (const p of game.players) {
      const surface = game.platforms[p.groundId];
      assert.ok(p.x >= surface.x && p.x <= surface.x + surface.w);
      assert.equal(p.y, surfaceY(surface, p.x));
    }
  }
  assert.equal(chooseArena('random', () => 0).id, 'rooftop');
  assert.equal(chooseArena('random', () => .49).id, 'meteor');
  assert.equal(chooseArena('random', () => .99).id, 'orbit');
});

test('fighters walk up and down ramps and stairs without jumping', () => {
  for (const arena of ['forest', 'snow']) {
    const game = enterArena(arena);
    const [p] = game.players;
    const base = p.y;
    advance(game, 1, [CONTROLS[0].right]);
    assert.ok(p.y <= base - 50, arena);
    assert.equal(p.y, surfaceY(game.platforms[p.groundId], p.x));
    assert.equal(p.jumps, 0);
    advance(game, 1, [CONTROLS[0].left]);
    assert.equal(p.y, base);
  }
});

test('ramp knockback carries fighters downhill along the surface', () => {
  const game = enterArena('forest');
  const [p] = game.players;
  const ramp = game.platforms[1];
  Object.assign(p, {x: 345, y: surfaceY(ramp, 345), groundId: ramp.id, knock: -250});
  const start = p.y;
  advance(game, .16);
  assert.ok(p.x < 325 && p.y > start);
  assert.equal(p.y, surfaceY(ramp, p.x));
});

test('beach bounce pads launch on contact and give the fighter an air jump', () => {
  const game = enterArena('beach');
  const [p] = game.players;
  advance(game, .27, [CONTROLS[0].right]);
  assert.equal(p.groundId, -1);
  assert.equal(p.jumps, 1);
  assert.ok(p.vy <= -650);
  press(game, CONTROLS[0].jump);
  assert.equal(p.jumps, 2);
});

test('normal double jump resets on a platform; double-tapping dashes both ways', () => {
  const game = enterArena('sky');
  const [a] = game.players;
  const keys = CONTROLS[0];
  press(game, keys.jump);
  advance(game, .14);
  press(game, keys.jump);
  assert.equal(a.jumps, 2);
  advance(game, .15);
  const speed = a.vy;
  press(game, keys.jump);
  assert.ok(a.vy > speed, 'a third jump needs the pickup');
  press(game, keys.right);
  advance(game, .08);
  press(game, keys.right);
  assert.ok(a.dash > 0 && a.vx > 650);
  advance(game, .55);
  press(game, keys.left);
  advance(game, .08);
  press(game, keys.left);
  assert.ok(a.dash > 0 && a.vx < -650);
});

test('moving platforms carry standing fighters; walking into a cliff loses a round', () => {
  const lifts = enterArena('lifts');
  const [a] = lifts.players;
  const lift = lifts.platforms[3];
  Object.assign(a, {x: lift.x + 60, y: lift.y, groundId: lift.id});
  advance(lifts, .28);
  assert.equal(a.groundId, lift.id);
  assert.ok(a.x > lift.x + 72 && a.y > lift.y + 3);
  const sky = enterArena('sky');
  advance(sky, 1.6, [CONTROLS[0].left]);
  assert.equal(sky.phase, 'result');
  assert.equal(sky.winner.i, 1);
  assert.match(sky.notice.text, /Cliff fall/);
});

test('Meteor Ridge warns before the drop, and a meteor can knock out a stationary fighter', () => {
  const game = enterArena('meteor');
  const [, b] = game.players;
  b.health = 40 * DAMAGE_SCALE;
  advance(game, 3.4);
  assert.ok(game.hazards[0].warning > 0);
  assert.equal(b.health, 40 * DAMAGE_SCALE);
  advance(game, 2.25);
  assert.equal(game.phase, 'result');
  assert.equal(game.winner.i, 0);
});

test('a heavy hit adds sideways velocity, lift, and an articulated impact pose', () => {
  const game = enterArena('rooftop');
  const [a, b] = game.players;
  game.hit(a, b, 26, a.x);
  assert.ok(b.knock > 200 && b.vy < -200 && b.spin > 1 && b.flail > .5);
  advance(game, .08);
  assert.ok(b.x > 838 && b.y < GROUND && b.lean > 0);
});
