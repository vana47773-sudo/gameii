const CACHE = 'gonki3d-v1';
const CORE = [
  './gonki-3d-v2.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(CORE.map(u => cache.add(new Request(u, { mode: u.startsWith('http') ? 'no-cors' : 'same-origin' }))));
  })());
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Онлайн-режим (Firebase) — всегда пытаться сеть, не кэшировать
  if (url.hostname.endsWith('firebasedatabase.app')) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreVary: true });
    const fetchAndUpdate = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => null);

    if (cached) {
      fetchAndUpdate; // обновляем кэш в фоне, если есть сеть
      return cached;
    }
    const fresh = await fetchAndUpdate;
    if (fresh) return fresh;
    if (req.mode === 'navigate') return cache.match('./gonki-3d-v2.html');
    return new Response('', { status: 504 });
  })());
});
