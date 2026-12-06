import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('offline navigation uses the cached directory URL, not the host’s index redirect', async () => {
  const root = 'https://example.com/stickman-duo/';
  const handlers = new Map();
  const entries = new Map();
  const cache = {
    addAll: async requests => {
      for (const {url} of requests) entries.set(url, {url, redirected: url === root + 'index.html'});
    },
    match: async key => entries.get(key),
  };
  const self = {
    location: new URL('sw.js', root),
    addEventListener: (type, handler) => handlers.set(type, handler),
    skipWaiting: async () => {},
  };
  runInNewContext(await readFile(new URL('../site/sw.js', import.meta.url), 'utf8'), {
    self, URL, Request, caches: {open: async () => cache}, fetch: () => assert.fail('unexpected network request'),
  });
  let pending;
  handlers.get('install')({waitUntil: result => { pending = result; }});
  await pending;
  for (const url of [root, root + 'index.html']) {
    handlers.get('fetch')({
      request: {method: 'GET', mode: 'navigate', url},
      respondWith: result => { pending = result; },
    });
    const response = await pending;
    assert.equal(response.url, root);
    assert.equal(response.redirected, false);
  }
  handlers.get('fetch')({
    request: {method: 'GET', mode: 'navigate', url: root + 'api/room/ABCD'},
    respondWith: () => assert.fail('the service worker intercepted a room request'),
  });
  assert.ok(entries.has(root + 'online.js'));
  assert.ok(entries.has(root + 'card-art.js'));
  assert.ok(entries.has(root + 'touch.js'));
  assert.ok(entries.has(root + 'bot.js'));
});
