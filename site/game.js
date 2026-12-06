import { CONTROLS, PICKUPS } from './data.js';

export const WIDTH = 1120;
export const HEIGHT = 560;
export const GROUND = 472;
const GRAVITY = 1430;
const MIN_X = 42;
const MAX_X = WIDTH - MIN_X;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const buffs = () => ({power: 0, speed: 0, jump: 0, star: 0, chill: 0});

function fighter(loadout, i, wins = 0) {
  return {...loadout, i, wins, x: i ? 825 : 295, y: GROUND, vx: 0, vy: 0,
    face: i ? -1 : 1, health: 100, meter: 0, jumps: 0, cooldown: 0,
    guarding: false, bubble: 0, bubbleCooldown: 0, crouch: false, dodge: 0,
    dodgeCooldown: 0, dodgeDir: 1, charge: 0, charging: false, swing: 0,
    flash: 0, stun: 0, buffs: buffs()};
}

export class Game {
  constructor(loadouts, {random = Math.random, emit = () => {}} = {}) {
    Object.assign(this, {loadouts, random, emit, round: 1});
    this.resetRound();
  }

  resetRound() {
    this.players = this.loadouts.map((loadout, i) => fighter(loadout, i, this.players?.[i].wins));
    Object.assign(this, {projectiles: [], crates: [], effects: [], time: 0, dropIn: 6.5,
      phase: 'intro', timer: 1.6, winner: null, notice: null});
  }

  step(dt, {held, pressed, released}) {
    if (this.phase === 'over') return;
    this.time += dt;
    this.effects = this.effects.filter(effect => (effect.life -= dt) > 0);
    if (this.notice && (this.notice.life -= dt) <= 0) this.notice = null;
    if (this.phase !== 'play') {
      if ((this.timer -= dt) <= 0) {
        if (this.phase === 'intro') { this.phase = 'play'; this.emit('fight'); }
        else if (this.winner?.wins === 2) this.phase = 'over';
        else {
          if (this.winner) this.round++;
          this.resetRound();
        }
      }
      return;
    }
    for (const p of this.players) this.move(p, dt, held, pressed);
    const [a, b] = this.players;
    if (Math.abs(a.y - b.y) < 49 && Math.abs(a.x - b.x) < 32) {
      const side = a.x <= b.x ? 1 : -1;
      const shift = (32 - Math.abs(a.x - b.x)) / 2;
      a.x = clamp(a.x - shift * side, MIN_X, MAX_X);
      b.x = clamp(b.x + shift * side, MIN_X, MAX_X);
    }
    for (const p of this.players) p.face = this.players[1 - p.i].x >= p.x ? 1 : -1;
    for (const p of this.players) this.act(p, dt, held, pressed, released);
    this.updateProjectiles(dt);
    if ((this.dropIn -= dt) <= 0) {
      this.drop();
      this.dropIn = 7 + this.random() * 3;
    }
    this.updateCrates(dt);
    if (a.health <= 0 || b.health <= 0) {
      this.winner = a.health === b.health ? null : a.health > b.health ? a : b;
      if (this.winner) this.winner.wins++;
      this.phase = 'result';
      this.timer = 2;
      this.emit('round');
    }
  }

  move(p, dt, held, pressed) {
    for (const key of ['bubble', 'bubbleCooldown', 'dodge', 'dodgeCooldown', 'cooldown', 'swing', 'flash', 'stun']) {
      p[key] = Math.max(0, p[key] - dt);
    }
    for (const key in p.buffs) p.buffs[key] = Math.max(0, p.buffs[key] - dt);
    const k = CONTROLS[p.i];
    const direction = Number(held.has(k.right)) - Number(held.has(k.left));
    const ground = p.y === GROUND;
    p.guarding = held.has(k.defend) && p.defense.id !== 'bubble';
    if (p.defense.id === 'bubble' && pressed.has(k.defend) && !p.bubbleCooldown) {
      p.bubble = 1.05;
      p.bubbleCooldown = 5;
      this.emit('block');
    }
    if (ground && pressed.has(k.down) && !p.dodgeCooldown) {
      p.dodge = .24;
      p.dodgeDir = direction || -p.face;
      p.dodgeCooldown = .9;
      this.emit('dash');
    }
    p.crouch = ground && (held.has(k.down) || p.dodge > 0);
    if (pressed.has(k.jump) && !p.crouch && (ground || (p.buffs.jump && p.jumps < 2))) {
      p.vy = ground ? -610 : -530;
      p.jumps++;
      this.emit('jump');
    }
    const speed = 290 * (p.buffs.speed ? 1.38 : 1) * (p.buffs.chill ? .54 : 1);
    p.vx = p.dodge ? p.dodgeDir * 510 : direction * speed * (p.crouch ? .43 : p.guarding ? .52 : p.stun ? .3 : 1);
    p.x = clamp(p.x + p.vx * dt, MIN_X, MAX_X);
    p.vy += GRAVITY * dt;
    p.y = Math.min(GROUND, p.y + p.vy * dt);
    if (p.y === GROUND) { p.jumps = 0; p.vy = 0; }
  }

  act(p, dt, held, pressed, released) {
    const k = CONTROLS[p.i];
    if (p.health <= 0 || p.dodge || p.guarding) {
      p.charging = false;
      return;
    }
    if (pressed.has(k.super) && p.meter >= 100) {
      p.meter = 0;
      p.charging = false;
      this.attack(p, true);
      return;
    }
    if (p.weapon.id === 'bow') {
      if (pressed.has(k.attack) && !p.cooldown) { p.charge = 0; p.charging = true; }
      if (p.charging && held.has(k.attack)) p.charge = Math.min(1, p.charge + dt / .85);
      if (p.charging && released.has(k.attack)) { p.charging = false; this.attack(p); }
    } else if ((held.has(k.attack) || pressed.has(k.attack)) && !p.cooldown) {
      this.attack(p);
    }
  }

  attack(p, superMove = false) {
    const weapon = p.weapon;
    const target = this.players[1 - p.i];
    const mid = p.y - (p.crouch ? 30 : 56);
    const shot = (damage, speed, opts = {}) => this.projectiles.push({
      owner: p, damage, x: p.x + p.face * 25, y: mid, vx: p.face * speed, vy: 0,
      life: 2, radius: 7, age: 0, type: weapon.id, ...opts,
    });
    p.cooldown = superMove ? .8 : weapon.cooldown;
    p.swing = superMove ? .34 : .22;
    this.emit(superMove ? 'super' : 'attack');
    if (superMove) this.announce(weapon.super, p.color);
    switch (weapon.id) {
      case 'knife':
      case 'sword':
      case 'spear': {
        const range = superMove ? {knife: 119, sword: 207, spear: 240}[weapon.id] : weapon.range;
        this.effect('slash', p.x, mid, p.color, {range, face: p.face});
        if (Math.abs(target.x - p.x) <= range && Math.abs(mid - (target.y - (target.crouch ? 25 : 55))) < (superMove ? 94 : 51)) {
          this.hit(p, target, superMove ? {knife: 31, sword: 41, spear: 34}[weapon.id] : weapon.damage, p.x);
        }
        if (superMove && weapon.id === 'spear') {
          const distance = Math.min(120, Math.max(0, Math.abs(target.x - p.x) - 36));
          p.x = clamp(p.x + distance * p.face, MIN_X, MAX_X);
        }
        break;
      }
      case 'bow':
        if (superMove) for (const vy of [-102, 0, 102]) shot(12, 760, {vy, radius: 11});
        else shot(weapon.damage + 13 * p.charge, 560 + 300 * p.charge);
        break;
      case 'pistol':
        if (superMove) for (let i = 0; i < 5; i++) shot(7, 740, {delay: i * .085, radius: 9});
        else shot(weapon.damage, 730);
        break;
      case 'boomerang':
        shot(superMove ? 19 : weapon.damage, superMove ? 770 : 550,
          {life: 1.75, radius: superMove ? 23 : 12, turnsAt: .55, struck: new Set()});
        break;
      case 'ice':
        shot(superMove ? 23 : weapon.damage, superMove ? 540 : 495,
          {chill: superMove ? 4.5 : 2.4, radius: superMove ? 38 : 12});
        break;
    }
  }

  hit(owner, target, damage, originX, chill) {
    if (target.health <= 0) return;
    if (target.dodge || target.bubble || target.buffs.star) {
      this.effect('block', target.x, target.y - 44, '#83f4ed');
      this.emit('block');
      return;
    }
    damage *= owner.buffs.power ? 1.5 : 1;
    if (target.guarding && target.defense.id === 'shield' && (originX - target.x) * target.face >= 0) {
      damage *= .22;
      this.effect('block', target.x, target.y - 49, '#83f4ed');
      this.emit('block');
    } else if (target.guarding && target.defense.id === 'thorn') {
      if (!owner.dodge && !owner.bubble && !owner.buffs.star) {
        this.damage(owner, damage * .38, true);
      }
      damage *= .78;
      this.emit('block');
    } else {
      this.emit('hit');
    }
    if (chill) target.buffs.chill = chill;
    this.damage(target, damage, true);
    owner.meter = Math.min(100, owner.meter + damage * 1.65);
  }

  damage(p, amount, buildMeter) {
    p.health = Math.max(0, p.health - amount);
    if (buildMeter) p.meter = Math.min(100, p.meter + 1.3 * amount);
    p.flash = .16;
    p.stun = .14;
    this.effect('hit', p.x, p.y - (p.crouch ? 28 : 58), p.color);
  }

  updateProjectiles(dt) {
    this.projectiles = this.projectiles.filter(shot => {
      if (shot.delay > 0) { shot.delay -= dt; return true; }
      shot.life -= dt;
      shot.age += dt;
      if (shot.turnsAt && !shot.returning && (shot.age >= shot.turnsAt || shot.x < MIN_X || shot.x > MAX_X)) {
        shot.returning = true;
        shot.struck.clear();
      }
      if (shot.returning) {
        const dx = shot.owner.x - shot.x;
        const dy = shot.owner.y - 54 - shot.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 20) return false;
        shot.vx = dx / distance * 660;
        shot.vy = dy / distance * 660;
      }
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      const target = this.players[1 - shot.owner.i];
      if (Math.abs(shot.x - target.x) <= 15 + shot.radius &&
          shot.y >= target.y - (target.crouch ? 45 : 99) - shot.radius &&
          shot.y <= target.y + shot.radius && !shot.struck?.has(target)) {
        this.hit(shot.owner, target, shot.damage, shot.x - shot.vx * dt * 2, shot.chill);
        if (!shot.turnsAt) return false;
        shot.struck.add(target);
      }
      return shot.life > 0 && shot.x > -50 && shot.x < WIDTH + 50 && shot.y > -50 && shot.y < HEIGHT + 50;
    });
  }

  drop(type = PICKUPS[Math.floor(this.random() * PICKUPS.length)], x = 150 + this.random() * 820) {
    this.crates.push({type, x, y: -24, vy: 120, life: 15});
    this.emit('drop');
  }

  updateCrates(dt) {
    this.crates = this.crates.filter(crate => {
      crate.vy += (crate.y < 55 ? 0 : 43) * dt;
      crate.y = Math.min(GROUND - 20, crate.y + crate.vy * dt);
      crate.life -= dt;
      const p = this.players.filter(p => p.health > 0 && Math.abs(p.x - crate.x) < 36 &&
        crate.y >= p.y - (p.crouch ? 52 : 106) && crate.y <= p.y + 13)
        .sort((a, b) => Math.abs(a.x - crate.x) - Math.abs(b.x - crate.x))[0];
      if (!p) return crate.life > 0;
      this.pickup(p, crate.type);
      return false;
    });
  }

  pickup(p, type) {
    switch (type.id) {
      case 'heal': p.health = Math.min(100, p.health + 29); break;
      case 'power': p.buffs.power = 9; break;
      case 'speed': p.buffs.speed = 9; break;
      case 'jump': p.buffs.jump = 11; break;
      case 'super': p.meter = 100; break;
      case 'star': p.buffs.star = 4; break;
      case 'trap':
        if (!p.dodge && !p.bubble && !p.buffs.star) this.damage(p, 17, true);
        break;
    }
    this.effect('pickup', p.x, p.y - 50, type.color);
    this.announce(`P${p.i + 1} · ${type.name}`, type.color);
    this.emit(type.id === 'trap' ? 'hit' : 'pickup');
  }

  effect(type, x, y, color, extra = {}) {
    const max = type === 'pickup' ? .55 : .29;
    this.effects.push({type, x, y, color, life: max, max, ...extra});
  }

  announce(text, color) {
    this.notice = {text, color, life: 1.5};
  }
}
