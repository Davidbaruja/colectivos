const CACHE_NAME = 'colectivos-pwa-v1';
const APP_SHELL = [
  './pasajero.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE_NAME) return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// Estrategia Network-First solo para archivos propios de la app (HTML, manifest, iconos)
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match('./pasajero.html');
      });
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const busId = event.notification.data && event.notification.data.busId;
  const targetUrl = './pasajero.html' + (busId ? '#bus=' + encodeURIComponent(busId) : '');
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
      for (let i = 0; i < clients.length; i++) {
        const c = clients[i];
        if (c.url.indexOf('pasajero.html') >= 0 && 'focus' in c) {
          if (busId) { c.postMessage({ tipo: 'seleccionarBus', busId: busId }); }
          return c.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
