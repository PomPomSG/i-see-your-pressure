const CACHE_NAME = 'isyp-v7';
const STATIC_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/images/icon-192.png',
  '/images/icon-512.png',
  '/images/avatar_maya.jpg',
  '/images/avatar_dad.jpg',
  '/images/avatar_lily.jpg',
  '/images/avatar_leo.jpg',
  '/images/mascot_heart.jpg',
  '/images/bp_monitor_photo.jpg',
  '/images/cuff_step1_arm.jpg',
  '/images/cuff_step2_tube.jpg',
  '/images/cuff_step3_heart_level.jpg',
  '/images/cuff_step4_snap.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('/'));
    })
  );
});
