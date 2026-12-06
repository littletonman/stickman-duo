import { ICONS } from './data.js';
import { WIDTH, HEIGHT, GROUND } from './game.js';
import { chooseArena, surfaceY } from './arenas.js';

const paths = Object.fromEntries(Object.entries(ICONS).map(([key, value]) => [key, new Path2D(value)]));
const shotColors = {stars: '#ffd270', dart: '#b4ff87', cannon: '#ff9b79', bubbles: '#a0fff0', disc: '#c7a3ff', fist: '#ff8eaa'};

function line(g, color, width, ...points) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}

function oval(g, x, y, rx, ry, color, stroke, width = 2) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (color) { g.fillStyle = color; g.fill(); }
  if (stroke) { g.lineWidth = width; g.strokeStyle = stroke; g.stroke(); }
}

function glyph(g, id, x, y, size, color, width = 2) {
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 24, size / 24);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke(paths[id]);
  g.restore();
}

export function drawFighter(g, p, t) {
  const swing = p.swing ? Math.sin((1 - p.swing / .34) * Math.PI) : 0;
  const walking = Math.abs(p.vx) > 1 ? Math.sin(t * 17) * 12 : 0;
  const shade = p.color + '63';
  const glow = p.flash ? '#fff7e2' : p.color;
  const x = p.x;
  const y = p.y;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (p.bubble || p.buffs?.star) {
    const color = p.buffs.star ? '#c9b5ff' : p.color;
    oval(g, x, y - 46, 58, 61, color + '24', color + 'cf', 3);
    g.setLineDash([5, 8]);
    oval(g, x, y - 46, 48, 51, null, color + '80', 1);
    g.setLineDash([]);
  }
  g.translate(x, y);
  if (p.dash) {
    const dir = p.dashDir;
    for (let i = 0; i < 3; i++) line(g, p.color + '63', 3, [-dir * (29 + i * 8), -19 - i * 18], [-dir * (65 + i * 12), -19 - i * 18]);
  }
  g.translate(0, -42);
  g.rotate((p.lean ?? 0) + (p.health <= 0 ? 1.28 : 0));
  g.translate(0, 42);
  g.scale(p.face, 1);
  if (p.health <= 0) { g.scale(.77, .77); g.globalAlpha = .55; }
  if (p.dodge) g.scale(1.14, .68);
  else if (p.crouch) g.scale(1, .65);
  const bob = p.crouch ? 0 : Math.sin(t * 6) * 2;
  const flying = p.groundId === -1 ? Math.min(1, Math.abs(p.vy) / 430) : 0;
  const loose = (p.flail ?? 0) * Math.sin(t * 22);
  line(g, shade, 7, [0, -38], [-16 + walking - loose * 15, -18 - flying * 10], [-19 + walking - loose * 18, -2 - flying * 24]);
  line(g, glow, 7, [0, -38], [14 - walking + loose * 7, -19 - flying * 16], [21 - walking + loose * 14, -2 - flying * 8]);
  line(g, shade, 6, [-2, -66 + bob], [-16 - flying * 10, -53 - loose * 13], [-15 - flying * 20, -42 - loose * 26]);
  line(g, glow, 8, [0, -38], [-2, -68 + bob]);
  oval(g, -2, -81 + bob, 14, 15, '#171a28', glow, 5);
  line(g, glow, 2.5, [3, -82 + bob], [9, -82 + bob]);
  const handX = p.pendingAttack ? 10 : p.charging ? 8 : p.guarding ? 17 : 20 + swing * 22 + loose * 9;
  const handY = p.pendingAttack ? -68 : p.charging ? -66 : p.guarding ? -53 : -50 - swing * 18 + loose * 15;
  line(g, glow, 6, [-1, -65 + bob], [9, -54], [handX, handY]);
  if (p.guarding || p.bubble) {
    glyph(g, p.defense.icon, 24, -53, p.defense.id === 'shield' ? 38 : 32, glow, 1.6);
  } else {
    const size = ['sword', 'spear', 'hammer'].includes(p.weapon.id) ? 48 : 33;
    glyph(g, p.weapon.icon, handX + size * .34, handY - size * .27, size, glow, 1.55);
    if (p.pendingAttack) {
      const gx = handX + size * .67, gy = handY - size * .44;
      const flare = p.pendingSuper ? '#ffac62' : '#fff18f';
      const length = 12 + Math.cos(t * 36) * 3;
      oval(g, gx, gy, length + 4, length + 4, flare + '38', flare, 2);
      line(g, '#fffbea', 3, [gx - length, gy], [gx + length, gy]);
      line(g, '#fffbea', 3, [gx, gy - length], [gx, gy + length]);
    }
  }
  if (p.parryStun) for (let i = 0; i < 3; i++)
    oval(g, Math.cos(t * 11 + i * 2.09) * 23, -108 + Math.sin(t * 11 + i * 2.09) * 5, 3, 3, '#ffeb9b');
  if (p.charging) {
    g.fillStyle = '#202438';
    g.fillRect(-21, -112, 44, 5);
    g.fillStyle = glow;
    g.fillRect(-21, -112, 44 * p.charge, 5);
  }
  g.restore();
}

export function drawPreview(canvas, loadout, i) {
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);
  g.strokeStyle = loadout.color + '24';
  g.lineWidth = 1;
  for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) {
    g.fillStyle = '#fff1';
    g.fillRect(x, y, 1, 1);
  }
  oval(g, w / 2, h / 2 + 1, 49, 49, loadout.color + '16', loadout.color + '40');
  oval(g, w / 2, h / 2 + 1, 62, 62, null, loadout.color + '22', 1);
  line(g, loadout.color + '70', 1, [25, h - 14], [w - 25, h - 14]);
  g.save();
  g.translate(w / 2 - (i ? -6 : 6), h - 15);
  g.scale(.97, .97);
  drawFighter(g, {...loadout, x: 0, y: 0, face: i ? -1 : 1}, 0);
  g.restore();
}

function backdrop(arena) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, arena.sky[0]);
  sky.addColorStop(.63, arena.sky[1]);
  sky.addColorStop(1, arena.sky[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 100; i++) {
    const x = (i * 347.91) % WIDTH;
    const y = 60 + (i * 173.23) % 310;
    g.fillStyle = i % 5 ? '#e4dcff42' : '#ffdfbbba';
    g.fillRect(x, y, i % 5 ? 1.5 : 3, i % 5 ? 1.5 : 3);
  }
  oval(g, 557, 323, 119, 119, '#f4a78c13');
  oval(g, 557, 323, 102, 102, arena.sun, '#ffd1ae80', 3);
  g.save();
  g.beginPath();
  g.arc(557, 323, 101, 0, Math.PI * 2);
  g.clip();
  for (let i = 0; i < 9; i++) {
    g.fillStyle = '#54445e' + (i < 2 ? '25' : '70');
    g.fillRect(442, 315 + i * 12, 230, 3 + i * .8);
  }
  g.restore();
  if (arena.scene === 'city') for (const [layer, color] of ['#35344e', '#25283e', '#1b2032'].entries()) {
    for (let i = 0, x = -17; x < WIDTH; i++) {
      const w = 24 + ((i * 17 + layer * 13) % 54);
      const h = 16 + ((i * 29 + layer * 36) % 101);
      const top = GROUND - h + layer * 9;
      g.fillStyle = color;
      g.fillRect(x, top, w, HEIGHT - top);
      if (i % 4 === 1) g.fillRect(x + 10, top - 17, 2, 17);
      for (let col = 8; col < w - 3; col += 13) for (let row = 10; row < h - 9; row += 15) {
        if ((i + col + row) % 5 < 2) {
          g.fillStyle = layer === 2 ? '#c79b6761' : '#d7c3e43b';
          g.fillRect(x + col, top + row, 4, 6);
        }
      }
      x += w + 6 + ((i + layer) % 4) * 7;
    }
  }
  if (arena.scene === 'sky') {
    for (let i = 0; i < 14; i++) {
      const x = (i * 191 + 41) % WIDTH;
      const y = 180 + (i * 67) % 350;
      oval(g, x, y, 80 + i % 4 * 20, 12 + i % 3 * 5, '#caf1ed27');
      oval(g, x + 26, y - 12, 51, 12, '#daf6ef22');
    }
  }
  if (arena.scene === 'ridge') {
    for (const [layer, color] of ['#693c52', '#4d2b40', '#352738'].entries()) {
      g.beginPath();
      g.moveTo(0, HEIGHT);
      for (let i = 0; i <= 18; i++) {
        g.lineTo(i * 63, 354 + layer * 42 - ((i * 31 + layer * 53) % 93));
      }
      g.lineTo(WIDTH + 30, HEIGHT);
      g.fillStyle = color;
      g.fill();
    }
  }
  if (arena.terrain) themedBackdrop(g, arena);
  return canvas;
}

function themedBackdrop(g, arena) {
  const shape = (color, points) => {
    g.beginPath();
    for (const [i, [x, y]] of points.entries()) i ? g.lineTo(x, y) : g.moveTo(x, y);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  };
  if (arena.scene === 'forest') {
    for (let layer = 0; layer < 3; layer++) for (let i = -1; i < 14; i++) {
      const x = 103 * i + layer * 26, top = 139 + layer * 62 + (i * 173 + 230) % 128;
      const color = ['#2f625f', '#24504f', '#173b41'][layer];
      g.fillStyle = color;
      g.fillRect(x - 8, top + 85, 16, HEIGHT);
      for (let j = 0; j < 3; j++) shape(color, [[x, top + j * 38], [x - 53 - j * 11, top + 91 + j * 46],
        [x + 53 + j * 11, top + 91 + j * 46]]);
    }
  } else if (arena.scene === 'snow') {
    for (let i = -1; i < 7; i++) {
      const x = i * 214, y = 112 + (i + 2) * 79 % 129;
      shape('#495b81', [[x - 196, HEIGHT], [x, y], [x + 230, HEIGHT]]);
      shape('#adc4df', [[x - 68, y + 156], [x, y], [x + 84, y + 163],
        [x + 32, y + 123], [x + 12, y + 170], [x - 17, y + 117]]);
    }
    shape('#334569', [[0, 405], [195, 350], [390, 451], [672, 355], [830, 406], [1120, 345], [1120, HEIGHT], [0, HEIGHT]]);
  } else if (arena.scene === 'beach') {
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? '#564277' : '#614b85';
      g.fillRect(0, 351 + i * 32, WIDTH, 32);
    }
    for (const x of [44, 1068]) {
      shape('#33314f', [[x - 26, HEIGHT], [x + 14, 257], [x + 29, 251], [x + 5, HEIGHT]]);
      for (let i = 0; i < 6; i++) {
        const endX = x + 22 + (i - 2.5) * 54, endY = 221 + Math.abs(i - 2.2) ** 2 * 16;
        shape('#33314f', [[x + 20, 267], [(x + endX) / 2, endY - 43], [endX, endY], [x + 17, 281]]);
      }
    }
  } else if (arena.scene === 'orbit') {
    oval(g, 840, 159, 139, 139, '#6c5c91');
    g.save();
    g.translate(840, 158);
    g.rotate(-.25);
    oval(g, 0, 16, 214, 43, '#987db52b', '#b8a2d58a', 5);
    g.restore();
    for (const x of [130, 975]) {
      line(g, '#46517a', 12, [x, 311], [x, HEIGHT]);
      g.fillStyle = '#3c456d';
      g.fillRect(x - 76, 340, 152, 63);
      for (let i = -3; i <= 3; i++) {
        g.fillStyle = '#a8b1ee61';
        g.fillRect(x + i * 20 - 5, 351, 10, 29);
      }
    }
  }
}

function ambient(g, arena, time, center) {
  if (!arena.terrain) return;
  const drift = (WIDTH / 2 - center) * .17;
  for (let i = 0; i < 22; i++) {
    const x = ((i * 187 + drift + time * (arena.scene === 'snow' ? 22 : 7)) % WIDTH + WIDTH) % WIDTH;
    const y = 40 + (i * 79 + time * (arena.scene === 'snow' ? 23 : 8)) % 444;
    if (arena.scene === 'beach') {
      line(g, '#ffd5bc30', 2, [x, 359 + y * .34], [x + 18 + i % 5 * 10, 359 + y * .34]);
    } else {
      g.globalAlpha = .26 + Math.sin(time * 1.8 + i) * .19;
      oval(g, x, y, 1 + i % 3, 1 + i % 3, arena.ledge);
    }
  }
  g.globalAlpha = 1;
}

function drawSurface(g, p, arena) {
  const {x, y, w} = p;
  const moving = p.dx || p.dy;
  const end = surfaceY(p, x + w);
  const h = p.tall ? HEIGHT - y + 1 : 16;
  if (moving) {
    line(g, arena.ledge + '40', 2, [x + w / 2, y - 36], [x + w / 2, y + 40]);
    glyph(g, 'lifts', x + w / 2, y + 27, 20, arena.ledge + 'a5');
  }
  g.fillStyle = p.tall ? '#191e2c' : '#23283b';
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w, end);
  g.lineTo(x + w, p.tall ? HEIGHT + 1 : end + h);
  g.lineTo(x, y + h);
  g.closePath();
  g.fill();
  line(g, p.bounce ? '#ff8bc9' : arena.ledge, 3, [x, y + 1], [x + w, end + 1]);
  if (p.bounce) for (let dx = 16; dx < w; dx += 24)
    line(g, '#ff8bc9', 2, [x + dx - 5, y - 5], [x + dx, y - 11], [x + dx + 5, y - 5]);
  if (p.tilt) {
    g.fillStyle = '#34385d';
    g.fillRect(x + w / 2 - 8, p.y + p.rise / 2 + 14, 16, 36);
    oval(g, x + w / 2, p.y + p.rise / 2 + 10, 7, 7, arena.ledge);
  }
  g.fillStyle = arena.ledge + '55';
  for (let dx = 8; dx < w - 8; dx += 19) g.fillRect(x + dx, surfaceY(p, x + dx) + 7, Math.min(11, w - dx - 4), 2);
  if (p.tall) {
    for (let dx = 18; dx < w - 4; dx += 44) line(g, arena.ledge + '19', 1, [x + dx, surfaceY(p, x + dx) + 13], [x + dx + 9, HEIGHT]);
    line(g, arena.ledge + '55', 2, [x + 1, y + 3], [x + 1, y + 22]);
    line(g, arena.ledge + '55', 2, [x + w - 1, end + 3], [x + w - 1, end + 22]);
  }
}

function drawHazard(g, rock, platforms, time) {
  const target = Math.min(GROUND, ...platforms.filter(p => rock.x >= p.x && rock.x <= p.x + p.w).map(p => surfaceY(p, rock.x)));
  if (rock.warning > 0) {
    const pulse = .62 + Math.sin(time * 17) * .24;
    g.save();
    g.globalAlpha = pulse;
    const glow = g.createLinearGradient(0, 95, 0, target);
    glow.addColorStop(0, '#ff8f6400');
    glow.addColorStop(1, '#ff8f6465');
    g.fillStyle = glow;
    g.fillRect(rock.x - 27, 95, 54, target - 95);
    oval(g, rock.x, target, 32, 8, '#ff8f6490', '#ffd275', 2);
    glyph(g, 'meteor', rock.x, target - 30, 32, '#ffd275', 2);
    g.restore();
  } else {
    line(g, '#ff8c613a', 40, [rock.x, rock.y - 60], [rock.x, rock.y]);
    oval(g, rock.x, rock.y, rock.radius, rock.radius, '#ee8a59', '#ffe183', 3);
    oval(g, rock.x - 8, rock.y + 4, 7, 5, '#aa4d48');
    oval(g, rock.x + 9, rock.y - 9, 5, 4, '#b45348');
  }
}

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  const backgrounds = new Map();
  return game => {
    const arena = game.arena ?? chooseArena();
    if (!backgrounds.has(arena.id)) backgrounds.set(arena.id, backdrop(arena));
    g.drawImage(backgrounds.get(arena.id), 0, 0);
    ambient(g, arena, game.time, (game.players[0].x + game.players[1].x) / 2);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const platform of game.platforms) drawSurface(g, platform, arena);
    for (const hazard of game.hazards) drawHazard(g, hazard, game.platforms, game.time);
    for (const p of game.players) {
      const ground = Math.min(Infinity, ...game.platforms.filter(s => p.x >= s.x && p.x <= s.x + s.w)
        .map(s => surfaceY(s, p.x)).filter(y => y >= p.y - 1));
      if (Number.isFinite(ground)) oval(g, p.x, ground + 3, 23, 4, p.color + (p.y < ground - 10 ? '30' : '78'));
      drawFighter(g, p, game.time);
    }
    for (const shot of game.projectiles) {
      if (shot.delay > 0) continue;
      g.save();
      g.translate(shot.x, shot.y);
      g.rotate(shot.turnsAt || shot.type === 'stars' || shot.type === 'disc' ? shot.age * 18 : Math.atan2(shot.vy, shot.vx));
      const color = shot.type === 'ice' ? '#9af3ff' : shot.owner.color;
      if (shot.turnsAt) glyph(g, 'boomerang', 0, 0, shot.radius * 2, color, 2.7);
      else if (shot.type === 'ice') {
        oval(g, 0, 0, shot.radius * .75, shot.radius * .75, '#9af3ff44', color, 2);
        glyph(g, 'ice', 0, 0, shot.radius * 1.2, '#e0fcff');
      } else if (shotColors[shot.type]) {
        const tint = shotColors[shot.type];
        oval(g, 0, 0, shot.radius, shot.radius, tint + '50', tint, 2);
        glyph(g, shot.type, 0, 0, Math.max(20, shot.radius * 1.8), tint, 2);
      } else if (['slingshot', 'spark', 'paint', 'fan'].includes(shot.type)) {
        const tint = {slingshot: '#ffdc85', spark: '#fff18c', paint: ['#fd83c8', '#7ae4dd', '#ac9aff'][Math.abs(Math.round(shot.vy)) % 3], fan: '#c6ffe8'}[shot.type];
        oval(g, 0, 0, shot.radius, shot.type === 'fan' ? shot.radius * .54 : shot.radius, tint + '4d', tint, 2.4);
        if (shot.type === 'fan' || shot.type === 'spark') glyph(g, shot.type, 0, 0, shot.radius * 1.25, tint, 2);
      } else {
        line(g, color + '60', 7, [-27, 0], [0, 0]);
        line(g, color, shot.type === 'bow' ? 3 : 6, [shot.type === 'bow' ? -19 : -5, 0], [8, 0]);
        if (shot.type === 'bow') line(g, '#fff7e2', 2, [1, -5], [8, 0], [1, 5]);
      }
      g.restore();
    }
    for (const {x, y, type} of game.crates) {
      g.shadowColor = type.color;
      g.shadowBlur = 14;
      g.fillStyle = '#222637';
      g.strokeStyle = type.color;
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(x - 17, y - 17, 34, 34, 5);
      g.fill();
      g.stroke();
      g.shadowBlur = 0;
      glyph(g, type.icon, x, y, 22, type.color);
    }
    for (const effect of game.effects) {
      const t = 1 - effect.life / effect.max;
      const {x, y, color} = effect;
      g.save();
      g.globalAlpha = 1 - t;
      if (effect.type === 'slash') {
        g.beginPath();
        g.ellipse(x, y, effect.range * (.65 + t * .35), 26, 0,
          effect.face > 0 ? -.94 : 2.2, effect.face > 0 ? .94 : 4.09);
        g.strokeStyle = color;
        g.lineWidth = 6 - 4 * t;
        g.stroke();
      } else if (effect.type === 'parry') {
        oval(g, x, y, 22 + t * 68, 22 + t * 68, null, color, 6 - 4 * t);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          const r = 21 + t * 64;
          line(g, i % 2 ? '#fff9d4' : color, 4, [x + Math.cos(a) * r, y + Math.sin(a) * r],
            [x + Math.cos(a) * (r + 17), y + Math.sin(a) * (r + 17)]);
        }
      } else {
        oval(g, x, y, 10 + t * 35, 10 + t * 35, null, color, 2);
        for (let i = 0; i < 7; i++) {
          const a = i * Math.PI * 2 / 7;
          const r = 14 + t * 44;
          line(g, i % 2 ? '#fff3dc' : color, 2, [x + Math.cos(a) * r, y + Math.sin(a) * r],
            [x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7)]);
        }
      }
      g.restore();
    }
  };
}
