import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { ARENA_CHOICES, platformsAt, surfaceY } from '../site/arenas.js';
import { arenaArt, gearArt } from '../site/card-art.js';
import { DEFENSE, OFFENSE } from '../site/data.js';

test('picker cards use the shared selected label without a browser tap tint', async () => {
  const css = await readFile(new URL('../site/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.choice-card\s*\{[^}]*-webkit-tap-highlight-color:\s*transparent/);
  assert.match(css, /\.choice-card\[aria-pressed="true"\]\s*>\s*span\s*\{\s*background:\s*var\(--player,\s*var\(--cyan\)\);\s*color:\s*#172235/);
});

test('every weapon and defense has a distinct, multicolor filled illustration', () => {
  const images = [...OFFENSE, ...DEFENSE].map(item => gearArt(item.id));
  assert.equal(new Set(images).size, images.length);
  for (const image of images) {
    assert.match(image, /<svg.*aria-hidden="true"/);
    assert.ok(new Set(image.match(/fill="#[0-9a-f]+"/g)).size >= 4);
  }
});

test('arena thumbnails contain their actual platform geometry', () => {
  for (const arena of ARENA_CHOICES) {
    const {id, platforms} = arena;
    const image = arenaArt(id);
    assert.match(image, /viewBox="0 0 1120 560"/);
    if (!platforms) {
      assert.equal((image.match(/scale\(\.25 \.5\)/g) ?? []).length, ARENA_CHOICES.length - 1);
      continue;
    }
    for (const p of platformsAt(arena, 0)) {
      const {x, y, w, rise} = p;
      assert.ok(image.includes(rise ? `M${x} ${y}L${x + w} ${surfaceY(p, x + w)}` : `y="${y}" width="${w}"`), id);
    }
  }
});
