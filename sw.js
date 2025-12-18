const CACHE_NAME = 'nightbar-v1';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './css/modal.css',
  './js/main.js',
  './js/config.js',
  './js/services/api.js',
  './js/ui/render.js',
  './js/ui/feedback.js',
  './js/utils/helpers.js',
  'https://fonts.googleapis.com/icon?family=Material+Icons'
];

// 1. Instalación: Guardar archivos estáticos
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// 2. Activación: Limpiar cachés viejos
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => {
        if (key !== CACHE_NAME) return caches.delete(key);
      }));
    })
  );
});

// 3. Fetch: Cache primero, luego Internet (Stale-while-revalidate light)
self.addEventListener('fetch', (e) => {
  // Solo interceptamos GET
  if (e.request.method !== 'GET') return;

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      // Si está en caché, devolverlo (Velocidad Inmediata)
      if (cachedResponse) return cachedResponse;
      // Si no, ir a Internet
      return fetch(e.request);
    })
  );
});