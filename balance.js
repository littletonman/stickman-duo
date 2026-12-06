import { pathToFileURL } from 'node:url';
import { CONTROLS, DEFENSE, OFFENSE, COLORS } from './site/data.js';
import { Game } from './site/game.js';
import { ARENAS, WIDTH } from './site/arenas.js';

const dt = 1 / 60;
const limit = 30;
export const balanceArenas = ['rooftop', 'meteor'];
function randomSource(seed) {
  return () => {
    seed += 0x6d2b79f5;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function policy(random) {
  return {random, think: 0, held: new Set(), patience: random(), guard: random(), rhythm: .055 + random() * .105,
    approach: random(), vertical: random()};
}

function projectileThreat(game, p, target, horizon) {
  for (const shot of game.projectiles) {
    if (shot.owner !== target || shot.struck?.has(p) && !shot.turnsAt) continue;
    const delay = Math.max(0, shot.delay ?? 0);
    let vx = shot.vx, vy = shot.vy;
    if (shot.returning) {
      const dx = target.x - shot.x;
      const dy = target.y - 54 - shot.y;
      const distance = Math.hypot(dx, dy) || 1;
      vx = dx / distance * 660;
      vy = dy / distance * 660;
    }
    const closing = vx - p.vx * .65;
    const time = Math.max(0, (p.x - shot.x) / closing);
    if ((p.x - shot.x) * closing < 0 || time > shot.life || time + delay > horizon ||
        shot.struck?.has(p) && !shot.returning && shot.age + time < shot.turnsAt) continue;
    const y = shot.y + vy * time + (shot.gravity ?? 0) * time * time / 2;
    const feet = p.y + p.vy * time * .65;
    if (y >= feet - 99 - shot.radius && y <= feet + shot.radius) return {shot, time, y};
  }
  return null;
}

function drive(game, p, ai, input) {
  const keys = CONTROLS[p.i];
  if (game.time >= ai.think) {
    const previous = ai.held;
    const held = ai.held = new Set();
    const target = game.players[1 - p.i];
    const ahead = target.x >= p.x ? 1 : -1;
    const walking = ahead > 0 ? keys.right : keys.left;
    const retreat = ahead > 0 ? keys.left : keys.right;
    const distance = Math.abs(target.x - p.x);
    const level = Math.abs(target.y - p.y);
    const range = p.weapon.range ?? p.weapon.reach;
    const desired = range * (p.weapon.range ? .62 + ai.patience * .28 : .28 + ai.patience * .59);
    const ground = game.platforms[p.groundId];
    const safe = x => game.arena.walls || game.platforms.some(s => x > s.x + 16 && x < s.x + s.w - 16);
    const incoming = projectileThreat(game, p, target, .12 + ai.guard * .19);
    const imminentMelee = distance < (target.weapon.range ?? 0) + 16 && target.cooldown < .07 && level < 48;
    const hazard = game.hazards.find(h => Math.abs(h.x - p.x) < h.radius + 26);
    const shouldApproach = distance > desired + 12;
    const shouldRetreat = (!p.weapon.range && distance < desired * .78 ||
      p.weapon.range && p.weapon.cooldown > .9 && p.cooldown > .31 &&
      distance < (target.weapon.range ?? 0) + 15 && ai.patience > .36) && safe(p.x - ahead * 65);
    if (shouldApproach) held.add(walking);
    else if (shouldRetreat) held.add(retreat);

    const goal = p.x + (held.has(walking) ? ahead : held.has(retreat) ? -ahead : 0) * 90;
    const canJump = !previous.has(keys.jump) && (ground || p.jumps < 2);
    const cornered = !p.weapon.range && !game.arena.walls && distance < Math.min(desired, 195) &&
      !safe(p.x - ahead * 85) && safe(p.x + ahead * 160);
    const gap = ground && (goal < ground.x + 12 || goal > ground.x + ground.w - 12) && !safe(goal);
    const needsHeight = target.y + 70 < p.y && distance < 290;
    if (canJump && (gap || needsHeight || (shouldApproach && distance > 110 && ai.random() < ai.vertical * .10))) held.add(keys.jump);
    if (shouldApproach && distance > desired + 54 && !p.dashCooldown && !previous.has(keys.dash) &&
        (safe(p.x + ahead * 132) || held.has(keys.jump)) && ai.random() < .26 + ai.approach * .61) held.add(keys.dash);
    if (cornered && (canJump || p.vy < -150) && !p.dashCooldown && !previous.has(keys.dash)) {
      held.delete(retreat);
      held.add(walking);
      if (canJump) held.add(keys.jump);
      held.add(keys.dash);
    }
    if (hazard) {
      held.delete(walking);
      held.delete(retreat);
      const escape = p.x < hazard.x ? -1 : 1;
      const direction = safe(p.x + escape * 75) ? escape : -escape;
      held.add(direction > 0 ? keys.right : keys.left);
      if (!p.dashCooldown && !previous.has(keys.dash) && safe(p.x + direction * 132)) held.add(keys.dash);
    }

    let guarding = false;
    if (!hazard && (incoming || imminentMelee) && !p.dodge && !p.bubble && ai.random() < .30 + ai.guard * .57) {
      const behind = incoming && (incoming.shot.x - p.x) * ahead < 0;
      const dodge = ground && !p.dodgeCooldown && !previous.has(keys.down) &&
        safe(p.x + (held.has(walking) ? ahead : -ahead) * 120);
      if (dodge && (behind || imminentMelee || ai.random() < ai.approach)) {
        if (!held.has(walking)) held.add(retreat);
        held.add(keys.down);
      } else if (canJump && incoming && incoming.time > .085 && (behind || ai.random() < ai.vertical)) {
        held.add(keys.jump);
      } else if (p.defense.id === 'bubble' ? !p.bubbleCooldown && !previous.has(keys.defend) : p.defense.id !== 'shield' || !behind) {
        held.add(keys.defend);
        guarding = p.defense.id !== 'bubble';
      }
    }
    if (!guarding && !held.has(keys.down)) {
      if (p.meter >= 100 && !previous.has(keys.super) && distance < (p.weapon.meleeSuper?.range ?? range * (p.weapon.range ? 1.51 : 1)) && level < 65) held.add(keys.super);
      if (p.weapon.id === 'bow') {
        const chargeGoal = distance < 175 ? .13 + ai.patience * .22 : .33 + ai.patience * .66;
        if ((p.charging && p.charge < chargeGoal) ||
            (!p.charging && !p.cooldown && !previous.has(keys.attack) && distance <= range && level < 75)) held.add(keys.attack);
      } else if (distance <= range + (p.weapon.range ? 0 : 14) && level < (p.weapon.range ? 51 : 70)) held.add(keys.attack);
    }
    for (const k of held) if (!previous.has(k)) input.pressed.add(k);
    for (const k of previous) if (!held.has(k)) input.released.add(k);
    ai.think = game.time + ai.rhythm * (.75 + ai.random() * .5);
  }
  for (const k of ai.held) input.held.add(k);
}

function round(weapons, seed, side, arena) {
  const scenario = randomSource(seed);
  const defense = DEFENSE[Math.floor(scenario() * DEFENSE.length)];
  const game = new Game(weapons.map((weapon, i) => ({
    weapon, defense, color: COLORS[i].value,
  })), {arena, random: randomSource(seed + side * 271)});
  const gap = 72 + (arena === 'rooftop' ? 535 : 475) * scenario();
  game.players[0].x = WIDTH / 2 - gap / 2;
  game.players[1].x = WIDTH / 2 + gap / 2;
  game.phase = 'play';
  game.dropIn = Infinity;
  const ai = [0, 1].map(i => policy(randomSource(seed + 31 + ((i + side) % 2) * 1637)));
  const input = {held: new Set(), pressed: new Set(), released: new Set()};
  while (game.phase === 'play' && game.time < limit) {
    for (const keys of Object.values(input)) keys.clear();
    for (const p of game.players) drive(game, p, ai[p.i], input);
    game.step(dt, input);
  }
  const [left, right] = game.players;
  if (game.winner) return game.winner.i === 0 ? 1 : 0;
  return Math.abs(left.health - right.health) < 1 ? .5 : Number(left.health > right.health);
}

export function balance(seeds = 8, arena = 'rooftop') {
  const totals = OFFENSE.map(() => 0);
  const pairs = [];
  for (let i = 0; i < OFFENSE.length; i++) for (let j = i + 1; j < OFFENSE.length; j++) {
    const a = OFFENSE[i], b = OFFENSE[j];
    let points = 0;
    for (let repeat = 0; repeat < seeds; repeat++) {
      const seed = 1709 + repeat * 829 + i * 53 + j * 443;
      points += round([a, b], seed, 0, arena) + 1 - round([b, a], seed, 1, arena);
    }
    const rate = points / (seeds * 2);
    totals[i] += rate;
    totals[j] += 1 - rate;
    pairs.push({a: a.id, b: b.id, rate});
  }
  return {
    rounds: pairs.length * seeds * 2,
    rates: Object.fromEntries(OFFENSE.map((w, i) => [w.id, totals[i] / (OFFENSE.length - 1)])),
    pairs,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const seeds = Number(process.argv[2] ?? 16);
  const arenas = process.argv[3] ? [process.argv[3]] : balanceArenas;
  if (!Number.isSafeInteger(seeds) || seeds < 1) throw new Error('Seed count must be a positive integer.');
  const percent = rate => (rate * 100).toFixed(1) + '%';
  for (const arena of arenas) {
    const map = ARENAS.find(a => a.id === arena);
    if (!map || !balanceArenas.includes(arena)) throw new Error(`Unsupported arena: ${arena}`);
    const {rounds, rates, pairs} = balance(seeds, arena);
    console.log(`${rounds} mirrored ${map.name} rounds — varied starting gaps and matching defenses, crates off`);
    for (const [id, rate] of Object.entries(rates)) console.log(`${id.padEnd(12)} ${percent(rate)}`);
    const missed = pairs.filter(({rate}) => rate < .2 || rate > .8);
    const overall = Object.values(rates).filter(rate => rate >= .42 && rate <= .58).length;
    console.log(`42–58% overall: ${overall}/${OFFENSE.length}; 20–80% pairwise: ${pairs.length - missed.length}/${pairs.length}`);
    for (const {a, b, rate} of missed.sort((x, y) => Math.abs(y.rate - .5) - Math.abs(x.rate - .5)).slice(0, 12)) {
      console.log(`${a} vs ${b}: ${percent(rate)}`);
    }
    if (missed.length || overall !== OFFENSE.length) process.exitCode = 1;
  }
}
