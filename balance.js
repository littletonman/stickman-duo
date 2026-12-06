import { pathToFileURL } from 'node:url';
import { CONTROLS, DEFENSE, OFFENSE, COLORS } from './site/data.js';
import { Game } from './site/game.js';

const dt = 1 / 60;
const limit = 30;
function randomSource(seed) {
  return () => {
    seed += 0x6d2b79f5;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function policy(random) {
  return {random, think: 0, held: new Set(), patience: random(), guard: random(), rhythm: .095 + random() * .125};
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
    const desired = p.weapon.range ? p.weapon.range * (.62 + ai.patience * .27) : p.weapon.reach * (.19 + ai.patience * .72);
    const incoming = game.projectiles.some(s => s.owner === target && s.delay <= dt &&
      (p.x - s.x) * s.vx > 0 && Math.abs(s.x - p.x) < 80 + Math.abs(s.vx) * .09 &&
      s.y > p.y - 99 - s.radius && s.y < p.y + s.radius);
    const imminentMelee = distance < (target.weapon.range ?? 0) + 25 && target.cooldown < .08 && level < 46;
    if ((incoming || imminentMelee) && ai.random() < .12 + ai.guard * .58) {
      held.add(ai.random() < .72 ? keys.defend : keys.down);
    } else {
      if (distance > desired + 12) held.add(walking);
      else if (distance < desired * .74 && !p.weapon.range && ai.random() < .73) held.add(retreat);
      if (distance > desired + 86 && ai.random() < .35 + (1 - ai.patience) * .4) held.add(keys.dash);
      if ((incoming || target.y < p.y - 65) && ai.random() < .30) held.add(keys.jump);
      if (p.meter >= 100 && distance < (p.weapon.range ? p.weapon.range * 1.55 : (p.weapon.reach ?? 400)) && level < 65) held.add(keys.super);
      if (p.weapon.id === 'bow') {
        const chargeGoal = distance < 175 ? .18 + ai.patience * .22 : .35 + ai.patience * .65;
        if ((p.charging && p.charge < chargeGoal) ||
            (!p.charging && !p.cooldown && distance <= p.weapon.reach && level < 90)) held.add(keys.attack);
      } else if (distance <= (p.weapon.range ? p.weapon.range + 5 : p.weapon.reach ?? 400) && level < 75) held.add(keys.attack);
    }
    for (const k of held) if (!previous.has(k)) input.pressed.add(k);
    for (const k of previous) if (!held.has(k)) input.released.add(k);
    ai.think = game.time + ai.rhythm * (.75 + ai.random() * .5);
  }
  for (const k of ai.held) input.held.add(k);
}

function round(weapons, seed, side) {
  const scenario = randomSource(seed);
  const defense = DEFENSE[Math.floor(scenario() * DEFENSE.length)];
  const game = new Game(weapons.map((weapon, i) => ({
    weapon, defense, color: COLORS[i].value,
  })), {arena: 'rooftop', random: randomSource(seed)});
  const gap = 70 + 535 * scenario();
  game.players[0].x = 560 - gap / 2;
  game.players[1].x = 560 + gap / 2;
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

export function balance(seeds = 8) {
  const totals = OFFENSE.map(() => 0);
  const pairs = [];
  for (let i = 0; i < OFFENSE.length; i++) for (let j = i + 1; j < OFFENSE.length; j++) {
    const a = OFFENSE[i], b = OFFENSE[j];
    let points = 0;
    for (let repeat = 0; repeat < seeds; repeat++) {
      const seed = 1709 + repeat * 829 + i * 53 + j * 443;
      points += round([a, b], seed, 0) + 1 - round([b, a], seed, 1);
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
  const seeds = Number(process.argv[2] ?? 8);
  if (!Number.isSafeInteger(seeds) || seeds < 1) throw new Error('Seed count must be a positive integer.');
  const {rounds, rates, pairs} = balance(seeds);
  const percent = rate => (rate * 100).toFixed(1) + '%';
  console.log(`${rounds} mirrored Rooftop rounds — varied starting gaps and matching defenses, crates off`);
  for (const [id, rate] of Object.entries(rates)) console.log(`${id.padEnd(12)} ${percent(rate)}`);
  const missed = pairs.filter(({rate}) => rate < .3 || rate > .7);
  console.log(`40–60% overall: ${Object.values(rates).filter(rate => rate >= .4 && rate <= .6).length}/${OFFENSE.length}; 30–70% pairwise: ${pairs.length - missed.length}/${pairs.length}`);
  for (const {a, b, rate} of missed.sort((x, y) => Math.abs(y.rate - .5) - Math.abs(x.rate - .5)).slice(0, 8)) {
    console.log(`${a} vs ${b}: ${percent(rate)}`);
  }
}
