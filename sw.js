// Offline support for the feed calculator.
// Pages and feeds.json are fetched from the network first, so an update shows up as soon as the device is online,
// and the last good copy is served when it isn't. Everything the user enters is stored on the device by the app itself.
const CACHE = 'foderkalkyl-offline-v1';
const PRECACHE = ['./', 'index.html', 'feeds.json'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(PRECACHE.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then(hit => {
          if (hit) return hit;
          // Opening the app offline from any address inside it gives the app itself
          if (req.mode === 'navigate') return caches.match('index.html').then(r => r || caches.match('./'));
          return Response.error();
        })
      )
  );
});
