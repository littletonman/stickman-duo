import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_CHOICES } from '../site/arenas.js';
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
  for (const {id, platforms} of ARENA_CHOICES) {
    const image = arenaArt(id);
    assert.match(image, /viewBox="0 0 1120 560"/);
    if (!platforms) {
      assert.equal((image.match(/scale\(\.5\)/g) ?? []).length, 4);
      continue;
    }
    for (const {y, w} of platforms) assert.ok(image.includes(`y="${y}" width="${w}"`));
  }
});
