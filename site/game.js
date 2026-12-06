import { CONTROLS, PICKUPS } from './data.js';
import { WIDTH, HEIGHT, chooseArena, platformsAt, surfaceY, walkSurface } from './arenas.js';

export { WIDTH, HEIGHT, GROUND } from './arenas.js';
const GRAVITY = 1430;
const MIN_X = 42;
const MAX_X = WIDTH - MIN_X;
export const DAMAGE_SCALE = .35;
export const RETURN_DAMAGE_SCALE = .55;
export const PARRY_WINDOW = .15;
export const attackWindup = (weapon, superMove = false) =>
  superMove ? .44 : .29 + Math.min(.12, Math.max(0, weapon.cooldown - .35) * .13);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const buffs = () => ({power: 0, speed: 0, jump: 0, star: 0, chill: 0});

function fighter(loadout, i, [x, y], groundId, wins = 0) {
  return {...loadout, i, wins, x, y, vx: 0, vy: 0, groundId,
    face: i ? -1 : 1, health: 100, meter: 0, jumps: 0, cooldown: 0,
    guarding: false, bubble: 0, bubbleCooldown: 0, crouch: false, dodge: 0,
    dodgeCooldown: 0, dodgeDir: 1, charge: 0, charging: false, swing: 0,
    flash: 0, stun: 0, buffs: buffs(), knock: 0, lean: 0, spin: 0, flail: 0,
    dash: 0, dashCooldown: 0, dashDir: 1, tapDir: 0, tapTime: -1, gloveArmor: 0,
    windup: 0, pendingAttack: false, pendingSuper: false, recovery: 0, cast: 0,
    dodgeGrace: 0, parryWindow: 0, parryCooldown: 0, parryStun: 0, combo: 0, comboTime: 0, comboGrace: 0};
}

export class Game {
  constructor(loadouts, {random = Math.random, emit = () => {}, arena} = {}) {
    Object.assign(this, {loadouts, random, emit, round: 1, arena: chooseArena(arena, random)});
    this.resetRound();
  }

  resetRound() {
    this.platforms = platformsAt(this.arena, 0);
    this.players = this.loadouts.map((loadout, i) => {
      const spawn = this.arena.spawn[i];
      const surface = this.platforms.find(p => spawn[0] >= p.x && spawn[0] <= p.x + p.w && surfaceY(p, spawn[0]) === spawn[1]);
      return fighter(loadout, i, spawn, surface?.id ?? -1, this.players?.[i].wins);
    });
    Object.assign(this, {projectiles: [], crates: [], effects: [], hazards: [], time: 0, dropIn: 6.5, hazardIn: 3.3,
      phase: 'intro', timer: 1.6, winner: null, notice: null});
  }

  step(dt, {held, pressed, released, earlyGuard}) {
    if (this.phase === 'over') return;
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
    const previous = this.platforms;
    this.time += dt;
    this.platforms = platformsAt(this.arena, this.time);
    for (const p of this.players) this.move(p, dt, held, pressed, previous, earlyGuard);
    const [a, b] = this.players;
    if (Math.abs(a.y - b.y) < 49 && Math.abs(a.x - b.x) < 32) {
      const side = a.x <= b.x ? 1 : -1;
      const shift = (32 - Math.abs(a.x - b.x)) / 2;
      a.x = this.boundX(a.x - shift * side);
      b.x = this.boundX(b.x + shift * side);
      for (const p of [a, b]) if (this.arena.terrain && p.groundId >= 0) this.followTerrain(p);
    }
    for (const p of this.players) if (!p.pendingAttack) p.face = this.players[1 - p.i].x >= p.x ? 1 : -1;
    for (const p of this.players) this.act(p, dt, held, pressed, released);
    this.updateProjectiles(dt);
    if ((this.dropIn -= dt) <= 0) {
      this.drop();
      this.dropIn = 7 + this.random() * 3;
    }
    this.updateCrates(dt, previous);
    this.updateHazards(dt);
    if (a.health <= 0 || b.health <= 0) {
      this.winner = a.health === b.health ? null : a.health > b.health ? a : b;
      if (this.winner) this.winner.wins++;
      this.phase = 'result';
      this.timer = 2;
      this.emit('round');
    }
  }

  boundX(x) {
    return this.arena.walls ? clamp(x, MIN_X, MAX_X) : clamp(x, -180, WIDTH + 180);
  }

  followTerrain(p) {
    const landing = walkSurface(this.platforms, this.platforms[p.groundId], p.x);
    p.groundId = landing?.id ?? -1;
    if (landing) p.y = surfaceY(landing, p.x);
  }

  move(p, dt, held, pressed, previous, earlyGuard) {
    if (p.health <= 0) return;
    for (const key of ['bubble', 'bubbleCooldown', 'dash', 'dashCooldown', 'dodge', 'dodgeCooldown',
      'cooldown', 'swing', 'flash', 'stun', 'gloveArmor', 'windup', 'recovery',
      'dodgeGrace', 'parryWindow', 'parryCooldown', 'parryStun', 'comboTime', 'comboGrace']) {
      p[key] = Math.max(0, p[key] - dt);
    }
    if (!p.comboTime) p.combo = 0;
    for (const key in p.buffs) p.buffs[key] = Math.max(0, p.buffs[key] - dt);
    const k = CONTROLS[p.i];
    const direction = Number(held.has(k.right)) - Number(held.has(k.left));
    const tap = Number(pressed.has(k.right)) - Number(pressed.has(k.left));
    const oldGround = previous[p.groundId];
    const ground = oldGround && Math.abs(p.y - surfaceY(oldGround, p.x)) < 1 && p.x >= oldGround.x - 7 && p.x <= oldGround.x + oldGround.w + 7;
    const surface = ground && this.platforms[p.groundId];
    if (surface) {
      p.x += surface.x - oldGround.x;
      p.y = surfaceY(surface, p.x);
    }
    const free = !p.stun && !p.recovery && !p.pendingAttack;
    const dash = !p.parryStun && !p.recovery && !p.pendingAttack &&
      (pressed.has(k.dash) || (tap && tap === p.tapDir && this.time - p.tapTime <= .25));
    if (dash && !p.dashCooldown) {
      p.dash = .19;
      p.dashDir = direction || tap || p.tapDir || p.face;
      p.dashCooldown = .47;
      p.tapTime = -1;
      if (!ground) p.vy = Math.min(p.vy, -85);
      this.emit('dash');
    } else if (tap) p.tapTime = this.time;
    if (tap) p.tapDir = tap;
    if (free && pressed.has(k.defend) && !p.parryCooldown && !earlyGuard?.has(k.defend)) {
      p.parryWindow = PARRY_WINDOW;
      p.parryCooldown = .55;
    }
    p.guarding = free && held.has(k.defend) && p.defense.id !== 'bubble';
    if (free && p.defense.id === 'bubble' && pressed.has(k.defend) && !p.bubbleCooldown) {
      p.bubble = 1.05;
      p.bubbleCooldown = 5;
      this.emit('block');
    }
    if (free && ground && pressed.has(k.down) && !p.dodgeCooldown) {
      p.dodge = .24;
      p.dodgeGrace = .16;
      p.dodgeDir = direction || -p.face;
      p.dodgeCooldown = .9;
      this.emit('dash');
    }
    p.crouch = ground && (held.has(k.down) || p.dodge > 0);
    if (free && pressed.has(k.jump) && !p.crouch && (ground || p.jumps < (p.buffs.jump ? 3 : 2))) {
      p.vy = ground ? -610 : -530;
      p.jumps = ground ? 1 : Math.max(2, p.jumps + 1);
      this.emit('jump');
    }
    const speed = 290 * (p.buffs.speed ? 1.38 : 1) * (p.buffs.chill ? .54 : 1);
    const drive = p.dodge ? p.dodgeDir * 510 : p.dash ? p.dashDir * 710 :
      direction * speed * (p.stun ? .20 : p.recovery ? .46 : p.crouch ? .43 : p.guarding ? .52 :
        p.pendingAttack && !p.weapon.range ? .18 : 1);
    p.knock *= Math.exp(-dt * (ground ? 8 : 3.8));
    const slope = (surface?.rise ?? 0) / (surface?.w ?? 1);
    p.vx = drive + p.knock + (p.vy >= 0 ? slope * (p.knock || p.dodge ? 99 : 18) : 0);
    const oldX = p.x;
    p.x = this.boundX(p.x + p.vx * dt);
    p.vy += GRAVITY * dt;
    const nextY = p.y + p.vy * dt;
    const walking = this.arena.terrain && surface && p.vy >= 0 && walkSurface(this.platforms, surface, p.x);
    const edge = this.arena.terrain ? 0 : 7;
    const landing = walking || (p.vy >= 0 && this.platforms.filter((s, i) =>
      p.x >= s.x - edge && p.x <= s.x + s.w + edge &&
      p.y <= surfaceY(s === surface ? s : previous[i], oldX) + .12 && nextY >= surfaceY(s, p.x)
    ).sort((a, b) => surfaceY(a, p.x) - surfaceY(b, p.x))[0]);
    p.groundId = landing ? landing.id : -1;
    p.y = landing ? surfaceY(landing, p.x) : nextY;
    if (landing) { p.jumps = 0; p.vy = 0; }
    if (landing?.bounce) {
      p.groundId = -1;
      p.vy = -790;
      p.jumps = 1;
      this.effect('block', p.x, p.y, this.arena.ledge);
      this.emit('jump');
    }
    const targetLean = clamp(p.vx / 1050, -.55, .55);
    p.spin += (targetLean - p.lean) * 34 * dt;
    p.spin *= Math.exp(-5.8 * dt);
    p.lean += p.spin * dt;
    p.flail = Math.max(0, p.flail - dt * 2.2);
    if (p.y > HEIGHT + 68) {
      p.health = 0;
      this.announce(`P${p.i + 1} · Cliff fall!`, '#ffb083');
      this.emit('hazard');
    }
  }

  act(p, dt, held, pressed, released) {
    const k = CONTROLS[p.i];
    if (p.pendingAttack && p.health > 0) {
      if (p.windup <= 0) {
        p.pendingAttack = false;
        this.attack(p, p.pendingSuper);
        p.pendingSuper = false;
      }
      return;
    }
    if (p.health <= 0 || p.dodge || p.guarding || p.stun || p.recovery) {
      p.charging = false;
      return;
    }
    if (p.weapon.id === 'boomerang' && this.projectiles.some(shot => shot.owner === p && shot.turnsAt)) return;
    if (pressed.has(k.super) && p.meter >= 100) {
      p.meter = 0;
      p.charging = false;
      this.windup(p, true);
      return;
    }
    if (p.weapon.id === 'bow') {
      if (pressed.has(k.attack) && !p.cooldown) { p.charge = 0; p.charging = true; }
      if (p.charging && held.has(k.attack)) p.charge = Math.min(1, p.charge + dt / .69);
      if (p.charging && released.has(k.attack)) { p.charging = false; this.windup(p); }
    } else if ((held.has(k.attack) || pressed.has(k.attack)) && !p.cooldown) {
      this.windup(p);
    }
  }

  windup(p, superMove = false) {
    p.windup = attackWindup(p.weapon, superMove);
    p.pendingAttack = true;
    p.pendingSuper = superMove;
    p.parryWindow = 0;
    if (!p.weapon.range) p.dash = 0;
    if (superMove) this.announce(p.weapon.super, p.color);
    this.emit('windup');
  }

  attack(p, superMove = false) {
    const weapon = p.weapon;
    const target = this.players[1 - p.i];
    let mid = p.y - (p.crouch ? 30 : 56);
    const volley = {cast: ++p.cast, remaining: 0, connected: false};
    const shot = (damage, speed, opts = {}) => {
      volley.remaining++;
      this.projectiles.push({
        owner: p, damage, x: p.x + p.face * 25, y: mid, vx: p.face * speed, vy: 0,
        life: superMove ? 2 : (weapon.reach - 25) / speed, radius: 7, age: 0, type: weapon.id, volley, ...opts,
      });
    };
    p.cooldown = superMove ? 1.05 : Math.max(.27, weapon.cooldown - attackWindup(weapon) * .36) + (weapon.range ? .04 : .18);
    p.swing = superMove ? .34 : .22;
    this.emit(superMove ? 'super' : 'attack');
    switch (weapon.id) {
      case 'knife':
      case 'sword':
      case 'spear':
      case 'hammer':
      case 'ribbon':
      case 'saber':
      case 'gauntlet': {
        const surface = this.platforms[p.groundId];
        const gap = Math.abs(target.x - p.x);
        const lunge = weapon.lunge ?? 19;
        if (!superMove && surface && gap > weapon.range * .65 &&
            gap <= weapon.range + lunge + 6 && Math.abs(target.y - p.y) < 48 && (target.x - p.x) * p.face >= 0) {
          const step = Math.min(lunge, gap - weapon.range * .65);
          const edge = p.face > 0 ? surface.x + surface.w - 12 : surface.x + 12;
          const travel = Math.max(0, Math.min(step, (edge - p.x) * p.face));
          p.x = this.boundX(p.x + p.face * travel);
          if (this.arena.terrain) {
            this.followTerrain(p);
            mid = p.y - (p.crouch ? 30 : 56);
          }
          if (weapon.id === 'gauntlet' && travel > 10) p.gloveArmor = .14;
        }
        const range = superMove ? weapon.meleeSuper?.range ?? {knife: 119, sword: 186, spear: 240, hammer: 177, gauntlet: 134}[weapon.id] : weapon.range;
        this.effect('slash', p.x, mid, p.color, {range, face: p.face});
        if ((target.x - p.x) * p.face >= 0 && Math.abs(target.x - p.x) <= range &&
            Math.abs(mid - (target.y - (target.crouch ? 25 : 55))) < (superMove ? 94 : 51)) {
          this.hit(p, target, superMove ? weapon.meleeSuper?.damage ?? {knife: 30, sword: 35, spear: 34, hammer: 36, gauntlet: 28}[weapon.id] : weapon.damage, p.x,
            0, (weapon.id === 'hammer' || (weapon.id === 'gauntlet' && superMove)) ? 1.42 : 1);
        } else this.whiff(p);
        if (superMove && weapon.id === 'spear') {
          const distance = Math.min(120, Math.max(0, Math.abs(target.x - p.x) - 36));
          p.x = this.boundX(p.x + distance * p.face);
          if (this.arena.terrain && p.groundId >= 0) this.followTerrain(p);
        }
        break;
      }
      case 'bow':
        if (superMove) for (const vy of [-102, 0, 102]) shot(12, 760, {vy, radius: 11});
        else shot(weapon.damage + 8 * p.charge, 640 + 260 * p.charge, {radius: 11});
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
          {chill: superMove ? 3.65 : 1.7, radius: superMove ? 38 : 12});
        break;
      case 'slingshot':
        if (superMove) for (const vy of [-210, -130, -55]) shot(13, 710, {vy, gravity: 260, radius: 12});
        else shot(weapon.damage, 675, {vy: -64, gravity: 205, radius: 11});
        break;
      case 'spark':
        if (superMove) for (let i = 0; i < 3; i++) shot(10, 870, {delay: i * .085, radius: 14});
        else shot(weapon.damage, 900, {radius: 8});
        break;
      case 'paint':
        for (const vy of superMove ? [-155, -75, 0, 75, 155] : [-58, 0, 58]) {
          shot(superMove ? 9 : weapon.damage, 620, {vy, radius: superMove ? 14 : 8, ...(superMove ? {life: 1.25} : {})});
        }
        break;
      case 'fan':
        shot(superMove ? 19 : weapon.damage, superMove ? 640 : 550,
          {radius: superMove ? 34 : 20, force: superMove ? 2.5 : 1.75, ...(superMove ? {life: 1.24} : {})});
        break;
      default: {
        const {speed, ...flight} = weapon.shot;
        const {damage, shots = 1, delay = 0, spread = 0, ...bonus} = weapon.burst;
        for (let i = 0; i < (superMove ? shots : 1); i++) {
          shot(superMove ? damage : weapon.damage, speed, superMove ? {...flight, ...bonus, delay: i * delay,
            vy: (flight.vy ?? 0) + (i - (shots - 1) / 2) * spread} : flight);
        }
      }
    }
  }

  whiff(p) {
    p.recovery = Math.max(p.recovery, .22);
  }

  hit(owner, target, damage, originX, chill, force = 1) {
    if (target.health <= 0) return;
    if (target.parryWindow > 0 && !target.stun) {
      target.parryWindow = 0;
      target.comboGrace = Math.max(target.comboGrace, .16);
      owner.windup = 0;
      owner.pendingAttack = owner.pendingSuper = owner.charging = owner.guarding = false;
      owner.dash = owner.dodge = owner.dodgeGrace = 0;
      owner.stun = owner.parryStun = .60;
      this.effect('parry', target.x, target.y - 50, '#ffeb9b');
      this.announce('PARRY!', '#ffeb9b');
      this.emit('parry');
      return true;
    }
    if (target.dodgeGrace || target.comboGrace || target.bubble || target.buffs.star) {
      this.effect('block', target.x, target.y - 44, '#83f4ed');
      this.emit('block');
      return;
    }
    damage *= owner.buffs.power ? 1.5 : 1;
    const blocked = target.guarding && target.defense.id === 'shield' && (originX - target.x) * target.face >= 0;
    if (blocked) {
      damage *= .22;
      this.effect('block', target.x, target.y - 49, '#83f4ed');
      this.emit('block');
    } else if (target.guarding && target.defense.id === 'thorn') {
      if (!owner.dodgeGrace && !owner.bubble && !owner.buffs.star) {
        this.damage(owner, damage * .38, true);
      }
      damage *= .78;
      this.emit('block');
    } else {
      this.emit('hit');
    }
    if (chill) target.buffs.chill = chill;
    this.damage(target, damage, true);
    const direction = Math.sign(target.x - originX) || owner.face;
    if (!blocked) {
      target.comboTime = .56;
      if (++target.combo >= 3) {
        target.combo = 0;
        target.comboGrace = .46;
        force = Math.max(force, 1.8);
        this.effect('parry', target.x, target.y - 45, '#91e9ff');
        this.announce('COMBO BREAK!', '#91e9ff');
      }
    }
    this.push(target, direction, damage, owner.weapon.range ? force : force * .65);
    owner.meter = Math.min(100, owner.meter + damage * DAMAGE_SCALE * 1.65);
  }

  push(p, direction, damage, force = 1) {
    const power = damage * force;
    p.knock = clamp(p.knock * .38 + direction * power * 11, -680, 680);
    p.spin = clamp(p.spin + direction * power * .12, -8, 8);
    p.flail = clamp(power / 24, .08, 1);
    if (power >= 13) {
      p.vy = Math.min(p.vy, -Math.min(510, power * 9));
      p.groundId = -1;
      p.jumps = Math.max(p.jumps, 1);
    }
  }

  damage(p, amount, buildMeter) {
    p.health = Math.max(0, p.health - amount * DAMAGE_SCALE);
    if (buildMeter) p.meter = Math.min(100, p.meter + 1.3 * amount * DAMAGE_SCALE);
    p.flash = .16;
    p.stun = Math.max(p.stun, .105);
    this.effect('hit', p.x, p.y - (p.crouch ? 28 : 58), p.color);
  }

  updateProjectiles(dt) {
    this.projectiles = this.projectiles.filter(shot => {
      const finish = () => {
        const {owner, volley} = shot;
        if (volley && --volley.remaining === 0 && !volley.connected &&
            owner.cast === volley.cast && !owner.pendingAttack) this.whiff(owner);
        return false;
      };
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
        if (distance < 20) return finish();
        shot.vx = dx / distance * 660;
        shot.vy = dy / distance * 660;
      }
      shot.vy += (shot.gravity ?? 0) * dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      const target = this.players[1 - shot.owner.i];
      if (Math.abs(shot.x - target.x) <= 15 + shot.radius &&
          shot.y >= target.y - (target.crouch ? 45 : 99) - shot.radius &&
          shot.y <= target.y + shot.radius && !shot.struck?.has(target)) {
        if (shot.volley) shot.volley.connected = true;
        const damage = shot.damage * (shot.returning ? RETURN_DAMAGE_SCALE : 1);
        if (target.gloveArmor > 0 && shot.radius <= 14 && damage < 11) {
          this.effect('block', target.x, target.y - 44, '#83f4ed');
          this.emit('block');
        } else if (this.hit(shot.owner, target, damage, shot.x - shot.vx * dt * 2, shot.chill, shot.force)) return finish();
        if (!shot.turnsAt) return finish();
        shot.struck.add(target);
      }
      return shot.life > 0 && shot.x > -50 && shot.x < WIDTH + 50 && shot.y > -50 && shot.y < HEIGHT + 50 || finish();
    });
  }

  drop(type = PICKUPS[Math.floor(this.random() * PICKUPS.length)], x = 150 + this.random() * 820) {
    this.crates.push({type, x, y: -24, vy: 120, life: 15});
    this.emit('drop');
  }

  updateCrates(dt, previous = this.platforms) {
    this.crates = this.crates.filter(crate => {
      const surface = this.platforms[crate.platform];
      if (surface) {
        crate.x += surface.x - previous[crate.platform].x;
        crate.y = surfaceY(surface, crate.x) - 20;
      } else crate.vy += (crate.y < 55 ? 0 : 43) * dt;
      const landing = this.platforms.filter(p => crate.x >= p.x && crate.x <= p.x + p.w &&
        crate.y <= surfaceY(p, crate.x) - 19 && crate.y + crate.vy * dt >= surfaceY(p, crate.x) - 19)
        .sort((a, b) => surfaceY(a, crate.x) - surfaceY(b, crate.x))[0];
      if (landing) { crate.y = surfaceY(landing, crate.x) - 20; crate.vy = 0; crate.platform = landing.id; }
      else crate.y += crate.vy * dt;
      crate.life -= dt;
      const p = this.players.filter(p => p.health > 0 && Math.abs(p.x - crate.x) < 36 &&
        crate.y >= p.y - (p.crouch ? 52 : 106) && crate.y <= p.y + 13)
        .sort((a, b) => Math.abs(a.x - crate.x) - Math.abs(b.x - crate.x))[0];
      if (!p) return crate.life > 0 && crate.y < HEIGHT + 25;
      this.pickup(p, crate.type);
      return false;
    });
  }

  updateHazards(dt) {
    if (!this.arena.hazards) return;
    this.hazardIn -= dt;
    if (this.hazardIn <= 0) {
      const target = this.players[Math.floor(this.random() * 2)];
      const x = clamp(target.x + (this.random() - .5) * 45, 145, WIDTH - 145);
      this.hazards.push({x, y: -32, vy: 220, warning: 1.15, radius: 26});
      this.hazardIn = 4.8 + this.random() * 1.2;
      this.emit('hazard');
    }
    this.hazards = this.hazards.filter(rock => {
      if (rock.warning > 0) { rock.warning -= dt; return true; }
      const oldY = rock.y;
      rock.vy += 970 * dt;
      rock.y += rock.vy * dt;
      const hit = this.players.find(p => p.health > 0 && Math.abs(rock.x - p.x) < rock.radius + 13 &&
        rock.y >= p.y - (p.crouch ? 42 : 94) && oldY <= p.y);
      if (hit) {
        if (!hit.bubble && !hit.buffs.star && !hit.dodgeGrace) {
          this.damage(hit, 46, true);
          this.push(hit, hit.x < rock.x ? -1 : 1, 38);
          this.announce('Meteor hit!', '#ffb083');
          this.emit('hit');
        } else this.emit('block');
        return false;
      }
      const impact = this.platforms.find(p => rock.x >= p.x && rock.x <= p.x + p.w &&
        oldY <= surfaceY(p, rock.x) && rock.y >= surfaceY(p, rock.x));
      if (impact) this.effect('hit', rock.x, impact.y, '#ff9d63');
      return !impact && rock.y < HEIGHT + 60;
    });
  }

  pickup(p, type) {
    switch (type.id) {
      case 'heal': p.health = Math.min(100, p.health + 29 * DAMAGE_SCALE); break;
      case 'power': p.buffs.power = 9; break;
      case 'speed': p.buffs.speed = 9; break;
      case 'jump': p.buffs.jump = 11; break;
      case 'super': p.meter = 100; break;
      case 'star': p.buffs.star = 4; break;
      case 'trap':
        if (!p.dodgeGrace && !p.bubble && !p.buffs.star) this.damage(p, 17, true);
        break;
    }
    this.effect('pickup', p.x, p.y - 50, type.color);
    this.announce(`P${p.i + 1} · ${type.name}`, type.color);
    this.emit(type.id === 'trap' ? 'hit' : 'pickup');
  }

  effect(type, x, y, color, extra = {}) {
    const max = type === 'pickup' || type === 'parry' ? .55 : .29;
    this.effects.push({type, x, y, color, life: max, max, ...extra});
  }

  announce(text, color) {
    this.notice = {text, color, life: 1.5};
  }
}
