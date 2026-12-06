import { pathToFileURL } from 'node:url';
import { randomSource, balanceArenas } from './balance.js';
import { CONTROLS, COLORS, DEFENSE, OFFENSE } from './site/data.js';
import { createBot, drive, policy, BOT_DIFFICULTIES } from './site/bot.js';
import { Game } from './site/game.js';

const step = 1 / 60;
const timeLimit = 100;
const reaction = .25;
const playerSettings = {
  reaction, aim: 19, defense: .54, dash: .60, super: .66, ledges: .83, crates: .43, parry: 0, rest: .19,
};

function createScriptedPlayer(seed) {
  const random = randomSource(seed);
  const ai = policy(random, playerSettings);
  let reactAt, attempted;
  return (game, input) => {
    const [p, other] = game.players, keys = CONTROLS[0];
    if (!other.pendingAttack) { reactAt = undefined; attempted = false; }
    else reactAt ??= game.time + reaction + (random() - .5) * .08;
    drive(game, p, ai, input);
    if (attempted || reactAt === undefined || reactAt > game.time ||
        Math.abs(p.x - other.x) > (other.weapon.range ?? 140) + (other.weapon.lunge ?? 0) + 20 ||
        Math.abs(p.y - other.y) > 60 || p.stun || p.pendingAttack || p.recovery) return;
    attempted = true;
    if (random() < .72 && !p.parryCooldown && !input.held.has(keys.defend)) {
      input.held.add(keys.defend);
      input.pressed.add(keys.defend);
    } else if (p.groundId >= 0 && !p.dodgeCooldown) {
      input.held.add(keys.down);
      input.pressed.add(keys.down);
    }
  };
}

export function simulateDifficulty(seeds = 126) {
  return Object.fromEntries(Object.keys(BOT_DIFFICULTIES).map(level => {
    let points = 0, decisions = 0, parries = 0;
    const durations = Object.fromEntries(balanceArenas.map(arena => [arena, []]));
    for (let j = 0; j < seeds; j++) {
      const seed = 12931 + j * 1999;
      const weapon = OFFENSE[j % OFFENSE.length];
      const defense = DEFENSE[Math.floor(j / OFFENSE.length) % DEFENSE.length];
      const arena = balanceArenas[Math.floor(j / (OFFENSE.length * DEFENSE.length)) % balanceArenas.length];
      const game = new Game(COLORS.slice(0, 2).map(c => ({weapon, defense, color: c.value})),
        {arena, random: randomSource(seed + 2)});
      const player = createScriptedPlayer(seed + 3);
      const cpu = createBot(level, randomSource(seed + 4));
      const parry = game.hit.bind(game);
      game.hit = (owner, target, ...args) => {
        const active = target.parryWindow > 0 && !target.stun && target.health > 0;
        parry(owner, target, ...args);
        if (active && target.i === 0) parries++;
      };
      game.phase = 'play';
      while (game.phase === 'play' && game.time < timeLimit) {
        const input = {held: new Set(), pressed: new Set(), released: new Set()};
        player(game, input);
        cpu(game, input);
        game.step(step, input);
      }
      if (game.phase === 'result') {
        decisions++;
        durations[arena].push(game.time);
      }
      const [p, bot] = game.players;
      points += game.winner ? Number(game.winner.i === 0) : Math.abs(p.health - bot.health) < 1 ? .5 : Number(p.health > bot.health);
    }
    const medians = Object.fromEntries(Object.entries(durations).map(([arena, times]) => {
      times.sort((a, b) => a - b);
      return [arena, times[Math.floor(times.length / 2)]];
    }));
    return [level, {rate: points / seeds, decisions, medians, parries}];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const seeds = Number(process.argv[2] ?? 126);
  if (!Number.isSafeInteger(seeds) || seeds < 1) throw new Error('Seed count must be a positive integer.');
  for (const [level, {rate, decisions, medians, parries}] of Object.entries(simulateDifficulty(seeds))) {
    const times = Object.entries(medians).map(([arena, median]) => `${arena} ${median?.toFixed(1) ?? 'n/a'}s`).join(', ');
    console.log(`${level}: ${(rate * 100).toFixed(1)}% player wins · ${decisions}/${seeds} completed · medians ${times} · ${parries} player parries`);
  }
}
