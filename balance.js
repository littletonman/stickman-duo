import { pathToFileURL } from 'node:url';
import { DEFENSE, OFFENSE, COLORS } from './site/data.js';
import { Game } from './site/game.js';
import { ARENAS, WIDTH, surfaceY } from './site/arenas.js';
import { drive, policy } from './site/bot.js';

const dt = 1 / 60;
const limit = 60;
export const balanceArenas = ['rooftop', 'meteor'];
export function randomSource(seed) {
  return () => {
    seed += 0x6d2b79f5;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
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
  if (game.arena.terrain) for (const player of game.players) {
    const surface = game.platforms.find(p => p.walk && player.x >= p.x && player.x <= p.x + p.w);
    if (surface) {
      player.y = surfaceY(surface, player.x);
      player.groundId = surface.id;
    } else [player.x, player.y] = game.arena.spawn[player.i];
  }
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
    if (!map) throw new Error(`Unsupported arena: ${arena}`);
    const {rounds, rates, pairs} = balance(seeds, arena);
    console.log(`${rounds} mirrored ${map.name} rounds — varied starting gaps and matching defenses, crates off`);
    for (const [id, rate] of Object.entries(rates)) console.log(`${id.padEnd(12)} ${percent(rate)}`);
    const missed = pairs.filter(({rate}) => rate < .15 || rate > .85);
    const overall = Object.values(rates).filter(rate => rate >= .40 && rate <= .60).length;
    console.log(`40–60% overall: ${overall}/${OFFENSE.length}; 15–85% pairwise: ${pairs.length - missed.length}/${pairs.length}`);
    for (const {a, b, rate} of missed.sort((x, y) => Math.abs(y.rate - .5) - Math.abs(x.rate - .5)).slice(0, 12)) {
      console.log(`${a} vs ${b}: ${percent(rate)}`);
    }
    if (balanceArenas.includes(arena) && (missed.length || overall !== OFFENSE.length)) process.exitCode = 1;
  }
}
