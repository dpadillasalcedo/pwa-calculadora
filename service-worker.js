const CACHE_NAME = 'critical-care-tools-v7';

const PRECACHE_ASSETS = [
  '/style.css',
  '/manifest.json',
  '/icons/icon-192.png'
];

const STATIC_EXTENSIONS = [
  '.css',
  '.js',
  '.png',
  '.jpg',
  '.jpeg',
  '.svg',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf'
];

// =========================
// INSTALL
// =========================
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(
        PRECACHE_ASSETS.map(asset => cache.add(asset))
      ))
      .then(() => self.skipWaiting())
  );
});

// =========================
// ACTIVATE
// =========================
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// =========================
// FETCH
// =========================
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // No interceptar navegación HTML
  if (event.request.mode === 'navigate') return;

  // Ignorar servicios externos de analítica / publicidad
  if (
    url.hostname.includes('google-analytics.com') ||
    url.hostname.includes('googletagmanager.com') ||
    url.hostname.includes('googlesyndication.com')
  ) {
    return;
  }

  const isLocalStaticAsset =
    url.origin === self.location.origin &&
    STATIC_EXTENSIONS.some(ext => url.pathname.toLowerCase().endsWith(ext));

  if (!isLocalStaticAsset) return;

  // Stale-While-Revalidate para recursos estáticos locales
  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(event.request).then(cachedResponse => {
        const networkFetch = fetch(event.request)
          .then(networkResponse => {
            if (networkResponse && networkResponse.ok && networkResponse.status !== 206) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse || new Response('', {
            status: 504,
            statusText: 'Offline / Cache Miss'
          }));

        return cachedResponse || networkFetch;
      })
    )
  );
});
