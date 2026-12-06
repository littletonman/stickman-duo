import { ICONS } from './data.js';
import { WIDTH, HEIGHT, GROUND } from './game.js';

const paths = Object.fromEntries(Object.entries(ICONS).map(([key, value]) => [key, new Path2D(value)]));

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
  g.scale(p.face, 1);
  if (p.health <= 0) { g.rotate(1.28); g.scale(.77, .77); g.globalAlpha = .55; }
  if (p.dodge) g.scale(1.14, .68);
  else if (p.crouch) g.scale(1, .65);
  const bob = p.crouch ? 0 : Math.sin(t * 6) * 2;
  line(g, shade, 7, [0, -38], [-16 + walking, -18], [-19 + walking, -2]);
  line(g, glow, 7, [0, -38], [14 - walking, -19], [21 - walking, -2]);
  line(g, shade, 6, [-2, -66 + bob], [-16, -53], [-15, -42]);
  line(g, glow, 8, [0, -38], [-2, -68 + bob]);
  oval(g, -2, -81 + bob, 14, 15, '#171a28', glow, 5);
  line(g, glow, 2.5, [3, -82 + bob], [9, -82 + bob]);
  const handX = p.charging ? 8 : p.guarding ? 17 : 20 + swing * 22;
  const handY = p.charging ? -66 : p.guarding ? -53 : -50 - swing * 18;
  line(g, glow, 6, [-1, -65 + bob], [9, -54], [handX, handY]);
  if (p.guarding || p.bubble) {
    glyph(g, p.defense.icon, 24, -53, p.defense.id === 'shield' ? 38 : 32, glow, 1.6);
  } else {
    const size = p.weapon.id === 'sword' || p.weapon.id === 'spear' ? 48 : 33;
    glyph(g, p.weapon.icon, handX + size * .34, handY - size * .27, size, glow, 1.55);
  }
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

function backdrop() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#151a31');
  sky.addColorStop(.63, '#303255');
  sky.addColorStop(1, '#5d4a65');
  g.fillStyle = sky;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 100; i++) {
    const x = (i * 347.91) % WIDTH;
    const y = 60 + (i * 173.23) % 310;
    g.fillStyle = i % 5 ? '#e4dcff42' : '#ffdfbbba';
    g.fillRect(x, y, i % 5 ? 1.5 : 3, i % 5 ? 1.5 : 3);
  }
  oval(g, 557, 323, 119, 119, '#f4a78c13');
  oval(g, 557, 323, 102, 102, '#ffb19d', '#ffd1ae80', 3);
  g.save();
  g.beginPath();
  g.arc(557, 323, 101, 0, Math.PI * 2);
  g.clip();
  for (let i = 0; i < 9; i++) {
    g.fillStyle = '#54445e' + (i < 2 ? '25' : '70');
    g.fillRect(442, 315 + i * 12, 230, 3 + i * .8);
  }
  g.restore();
  for (const [layer, color] of ['#35344e', '#25283e', '#1b2032'].entries()) {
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
  g.fillStyle = '#181b29';
  g.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
  g.fillStyle = '#38374d';
  g.fillRect(0, GROUND, WIDTH, 14);
  g.fillStyle = '#f8b78f';
  g.fillRect(0, GROUND, WIDTH, 2);
  g.fillStyle = '#ffcf9d';
  for (let x = 12; x < WIDTH; x += 52) g.fillRect(x, GROUND + 7, 23, 2);
  g.strokeStyle = '#fff1';
  g.lineWidth = 1;
  for (let x = -600; x < WIDTH + 600; x += 56) line(g, '#fff1', 1, [x, GROUND + 14], [WIDTH / 2 + (x - WIDTH / 2) * 1.6, HEIGHT]);
  for (const y of [GROUND + 22, GROUND + 34, GROUND + 53, GROUND + 83]) line(g, '#fff1', 1, [0, y], [WIDTH, y]);
  return canvas;
}

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  const background = backdrop();
  return game => {
    g.drawImage(background, 0, 0);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const p of game.players) {
      oval(g, p.x, GROUND + 4, 30, 5, p.color + (p.y < GROUND - 10 ? '30' : '78'));
      drawFighter(g, p, game.time);
    }
    for (const shot of game.projectiles) {
      if (shot.delay > 0) continue;
      g.save();
      g.translate(shot.x, shot.y);
      g.rotate(shot.turnsAt ? shot.age * 18 : Math.atan2(shot.vy, shot.vx));
      const color = shot.type === 'ice' ? '#9af3ff' : shot.owner.color;
      if (shot.turnsAt) glyph(g, 'boomerang', 0, 0, shot.radius * 2, color, 2.7);
      else if (shot.type === 'ice') {
        oval(g, 0, 0, shot.radius * .75, shot.radius * .75, '#9af3ff44', color, 2);
        glyph(g, 'ice', 0, 0, shot.radius * 1.2, '#e0fcff');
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
