import { CONTROLS } from './data.js';
import { surfaceY, walkSurface } from './arenas.js';

export const BOT_DIFFICULTIES = {
  easy: {reaction: .60, aim: 55, defense: .12, dash: .25, super: .15, ledges: .62, crates: .15, parry: 0, rest: .90},
  normal: {reaction: .25, aim: 24, defense: .49, dash: .57, super: .57, ledges: .81, crates: .44, parry: .22, rest: .25},
  hard: {reaction: .15, aim: 12, defense: .72, dash: .79, super: .77, ledges: .92, crates: .65, parry: .45, rest: .17},
  expert: {reaction: .085, aim: 4, defense: .91, dash: .95, super: .94, ledges: .98, crates: .88, parry: .70, rest: .04},
};

export function policy(random, settings) {
  return {random, think: 0, nextAttack: 0, held: new Set(), patience: random(), guard: random(), rhythm: .055 + random() * .105,
    approach: random(), vertical: random(), settings};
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

export function drive(game, p, ai, input) {
  const keys = CONTROLS[p.i];
  if (game.time >= ai.think) {
    const previous = ai.held;
    const held = ai.held = new Set();
    const target = game.players[1 - p.i];
    const ahead = target.x >= p.x ? 1 : -1;
    const walking = ahead > 0 ? keys.right : keys.left;
    const retreat = ahead > 0 ? keys.left : keys.right;
    const {settings} = ai;
    const distance = Math.abs(target.x - p.x);
    const estimatedDistance = settings ? distance + (ai.random() * 2 - 1) * settings.aim : distance;
    const level = Math.abs(target.y - p.y);
    const range = p.weapon.range ? p.weapon.range + (game.platforms[p.groundId] ? p.weapon.lunge ?? 19 : 0) : p.weapon.reach;
    const desired = range * (p.weapon.range ? .62 + ai.patience * .28 : .28 + ai.patience * .59);
    const ground = game.platforms[p.groundId];
    const safe = x => game.arena.walls || game.platforms.some(s => x > s.x + 16 && x < s.x + s.w - 16 &&
      (!game.arena.terrain || surfaceY(s, x) > p.y - 120));
    const incoming = projectileThreat(game, p, target, .12 + ai.guard * .19);
    const imminentMelee = target.pendingAttack && target.windup <= .15 &&
      distance < (target.weapon.range ?? 0) + (target.weapon.lunge ?? 19) + (target.pendingSuper ? 55 : 16) &&
      Boolean(target.weapon.range) && level < 58;
    const firstShot = target.windup + Math.max(0, distance - 44) / (target.weapon.shot?.speed ?? 650);
    const imminentShot = target.pendingAttack && !target.weapon.range && firstShot <= .15 &&
      (p.x - target.x) * target.face > 0 && level < 55;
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
    const gap = ground && (goal < ground.x + 12 || goal > ground.x + ground.w - 12) &&
      (game.arena.terrain && !game.arena.walls ? !walkSurface(game.platforms, ground, goal) : !safe(goal));
    const launch = game.arena.terrain && !ground && p.vy < -610 && distance > desired;
    const needsHeight = target.y + 70 < p.y && distance < 290;
    if (canJump && (gap && (!settings || ai.random() < settings.ledges) || needsHeight || (shouldApproach && distance > 110 && ai.random() < ai.vertical * .10))) held.add(keys.jump);
    if (shouldApproach && distance > desired + 54 && !p.dashCooldown && !previous.has(keys.dash) &&
        (launch || safe(p.x + ahead * 132) || held.has(keys.jump)) && ai.random() < (.26 + ai.approach * .61) * (settings?.dash ?? 1)) held.add(keys.dash);
    if (cornered && (canJump || p.vy < -150) && !p.dashCooldown && !previous.has(keys.dash)) {
      held.delete(retreat);
      held.add(walking);
      if (canJump) held.add(keys.jump);
      held.add(keys.dash);
    }
    if (settings && !hazard && !incoming && distance > 150 && ai.random() < settings.crates) {
      const crate = game.crates.find(c => c.type.id !== 'bomb' && c.y > p.y - 135 &&
        Math.abs(c.x - p.x) < 220 && (p.health < 88 || c.type.id !== 'heal') && safe(c.x));
      if (crate && Math.abs(crate.x - p.x) > 20) {
        held.delete(keys.left);
        held.delete(keys.right);
        held.delete(keys.dash);
        held.add(crate.x > p.x ? keys.right : keys.left);
      }
    }
    if (hazard && (!settings || ai.random() < settings.ledges)) {
      held.delete(walking);
      held.delete(retreat);
      const escape = p.x < hazard.x ? -1 : 1;
      const direction = safe(p.x + escape * 75) ? escape : -escape;
      held.add(direction > 0 ? keys.right : keys.left);
      if (!p.dashCooldown && !previous.has(keys.dash) && safe(p.x + direction * 132)) held.add(keys.dash);
    }

    let guarding = false;
    const timing = imminentMelee || imminentShot || incoming?.time <= .13;
    const tryParry = timing && !p.parryCooldown && !previous.has(keys.defend) &&
      ai.random() < (settings?.parry ?? .33 + ai.guard * .30);
    if (!hazard && tryParry && !p.pendingAttack && !p.recovery && !p.stun && !p.dodge) {
      held.add(keys.defend);
      guarding = true;
    } else if (!hazard && (incoming || imminentMelee || imminentShot) && !p.dodge && !p.bubble &&
        ai.random() < (.30 + ai.guard * .57) * (settings?.defense ?? 1)) {
      const behind = incoming && (incoming.shot.x - p.x) * ahead < 0;
      const dodge = ground && !p.dodgeCooldown && !previous.has(keys.down) &&
        safe(p.x + (held.has(walking) ? ahead : -ahead) * 120);
      if (dodge && (behind || imminentMelee || imminentShot || ai.random() < ai.approach)) {
        if (!held.has(walking)) held.add(retreat);
        held.add(keys.down);
      } else if (canJump && incoming && incoming.time > .085 && (behind || ai.random() < ai.vertical)) {
        held.add(keys.jump);
      } else if (p.defense.id === 'bubble' ? !p.bubbleCooldown && !previous.has(keys.defend) : p.defense.id !== 'shield' || !behind) {
        held.add(keys.defend);
        guarding = p.defense.id !== 'bubble';
      }
    }
    if (!guarding && !held.has(keys.down) && (!settings || game.time >= ai.nextAttack || p.charging)) {
      if (p.meter >= 100 && !previous.has(keys.super) && estimatedDistance < (p.weapon.meleeSuper?.range ?? range * (p.weapon.range ? 1.51 : 1)) && level < 65 && (!settings || ai.random() < settings.super)) held.add(keys.super);
      if (p.weapon.id === 'bow') {
        const chargeGoal = distance < 175 ? .13 + ai.patience * .22 : .33 + ai.patience * .66;
        if ((p.charging && p.charge < chargeGoal) ||
            (!p.charging && !p.cooldown && !previous.has(keys.attack) && estimatedDistance <= range && level < 75)) held.add(keys.attack);
      } else if ((!settings || !previous.has(keys.attack) && !p.pendingAttack && !p.cooldown && !p.recovery && !p.stun) &&
          estimatedDistance <= range + (p.weapon.range ? 0 : 14) && level < (p.weapon.range ? 51 : 70)) held.add(keys.attack);
    }
    if (settings && (held.has(keys.attack) && !previous.has(keys.attack) || held.has(keys.super)))
      ai.nextAttack = game.time + settings.rest * (.8 + ai.random() * .4);
    for (const k of held) if (!previous.has(k)) input.pressed.add(k);
    for (const k of previous) if (!held.has(k)) input.released.add(k);
    ai.think = game.time + (settings?.reaction ?? ai.rhythm) * (.75 + ai.random() * .5);
  }
  for (const k of ai.held) if (!ai.settings || k !== keys.attack || p.weapon.id === 'bow') input.held.add(k);
  if (ai.settings?.parry === 0 && input.pressed.has(keys.defend)) (input.earlyGuard ??= new Set()).add(keys.defend);
}

export function createBot(difficulty, random = Math.random) {
  const settings = BOT_DIFFICULTIES[difficulty] ?? BOT_DIFFICULTIES.normal;
  let fighter, ai;
  return (game, input) => {
    if (game.phase !== 'play') return;
    if (fighter !== game.players[1]) {
      fighter = game.players[1];
      ai = policy(random, settings);
    }
    drive(game, fighter, ai, input);
  };
}
