const CACHE = 'stickman-duo-v18';
const SHELL = new URL('./', self.location).href;
const ASSETS = new Set([
  './', './style.css', './main.js', './data.js', './game.js', './render.js',
  './online.js', './online-protocol.js',
  './arenas.js', './picker.js', './card-art.js', './touch.js', './bot.js',
  './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
].map(path => new URL(path, self.location).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...ASSETS].map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('stickman-duo-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(new URL('./api/', self.location).pathname)) return;
  const key = event.request.mode === 'navigate' ? SHELL : url.href;
  if (!ASSETS.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(key)) ?? fetch(event.request);
  })());
});
