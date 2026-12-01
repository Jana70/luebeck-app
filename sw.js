const CACHE_NAME = 'luebeck-cache-v5'; // Bei jeder Änderung an der App hochzählen
const FILES = ['./', 'index.html', 'lehrer.html', 'manifest.json', 'icon.png', 'icon-192.png', 'icon-maskable.png', 'apple-touch-icon.png'];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
});

// Nur alte Caches DIESER App löschen
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith('luebeck-') && key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

// Network-First mit Zeitlimit: bei schlechtem Empfang nach 4 Sekunden aus dem Speicher laden
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  const network = fetch(request).then(async response => {
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  });
  event.waitUntil(network.catch(() => {}));

  const cached = () => caches.match(request, { ignoreSearch: true })
    .then(hit => hit || (request.mode === 'navigate' ? caches.match('index.html') : undefined));
  const timeout = new Promise(resolve => setTimeout(resolve, 4000));

  event.respondWith(
    Promise.race([network, timeout.then(cached).then(hit => hit || network)])
      .catch(() => cached().then(hit => hit || Response.error()))
  );
});
