// Raise this number when a cached file changes under the same name, such as an icon.
const CACHE = 'next-chapter-v3';
const PAGES = ['/', '/library', '/book', '/edit', '/add', '/settings', '/feedback', '/privacy', '/terms', '/data-deletion'];
const FILES = ['/manifest.json', '/icon.svg', '/android-chrome-192x192.png', '/badge-96x96.png'];

// Saves every page and the code it needs, so the app opens offline even on a page never visited.
async function saveApp() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES);
  const code = new Set();
  await Promise.all(PAGES.map(async (page) => {
    const response = await fetch(page, { cache: 'no-cache' });
    if (!response.ok) return;
    const html = await response.clone().text();
    await cache.put(page, response);
    for (const [file] of html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) code.add(file);
  }));
  await Promise.all([...code].map((file) => cache.add(file).catch(() => {})));
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveApp());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Pages: newest first, saved copy without a connection. /book?id=1 and /book?id=2 share one saved page.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && !response.redirected && PAGES.includes(url.pathname)) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(url.pathname, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(url.pathname)) || (await caches.match('/')) || Response.error())
    );
    return;
  }

  // Code, fonts and images: their names change when they do, so the saved copy is always right.
  if (url.pathname.startsWith('/_next/static/') || FILES.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then((saved) => saved || fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }))
    );
  }
});

// Reminders. Sent by netlify/functions/remind.mts.
self.addEventListener('push', (event) => {
  const { title, body, url, tag } = event.data?.json() ?? { title: 'Next Chapter', body: 'A review is due soon.', url: '/' };
  event.waitUntil(self.registration.showNotification(title, { body, tag, icon: '/android-chrome-192x192.png', badge: '/badge-96x96.png', data: { url } }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    if (!open) return self.clients.openWindow(url);
    await open.focus();
    return open.navigate(url);
  })());
});
