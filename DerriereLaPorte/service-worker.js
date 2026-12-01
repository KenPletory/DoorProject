const CACHE = 'la-porte-v41';
const FILES = ['./', './index.html', './style.css', './premium.css?v=41', './game.js?v=41', './manifest.webmanifest', './icon.svg',
  './assets/BLEU_model_FACE_SSFD.png', './assets/GREEN_model_FACE_SSFD.png', './assets/JAUNE_model_FACE_SSFD.png',
  './assets/RED_model_FACE_SSFD.png', './assets/ROSE_model_FACE_SSFD.png', './assets/VIOLET_model_FACE_SSFD.png',
  './assets/DOOR_red.png', './assets/DOOR_bleu.png', './assets/DOOR_green.png', './assets/porte-rouge-fermee.png', './assets/personnage-apparition-rouge.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).pathname.endsWith('/assets/test3d/personnage-test.glb')) {
    event.respondWith(fetch(event.request));
    return;
  }
  if (event.request.mode === 'navigate' || /\.(js|css)$/.test(new URL(event.request.url).pathname)) {
    event.respondWith(fetch(event.request).then(response => {
      if (response.ok && new URL(event.request.url).origin === self.location.origin) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request).then(cached => cached || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok && new URL(event.request.url).origin === self.location.origin) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match('./index.html'))));
});
