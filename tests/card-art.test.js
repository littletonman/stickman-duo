import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_CHOICES, platformsAt, surfaceY } from '../site/arenas.js';
import { arenaArt, gearArt } from '../site/card-art.js';
import { DEFENSE, OFFENSE } from '../site/data.js';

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
