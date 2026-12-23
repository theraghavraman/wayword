// Network first, cache as fallback: always fresh when online, usable offline after the first visit.
// The long courses (js/data) are large and only change with a new version, so each is fetched once, when its language is opened.
// Raise the number whenever js/data changes.
const CACHE = 'wayword-3';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  ...['app', 'art', 'audio', 'content', 'course', 'engine', 'lesson', 'progress', 'store', 'ui', ...['ar', 'el', 'en', 'fa', 'he', 'la', 'ru', 'ur', 'zh'].map((l) => `lang/${l}`), 'more/readings'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('wayword-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const { origin } = new URL(e.request.url);
  if (![location.origin, 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'].includes(origin)) return;
  const once = origin === location.origin && e.request.url.includes('/js/data/') ? caches.match(e.request) : Promise.resolve();
  e.respondWith(once.then((hit) => hit || fetch(e.request).then((r) => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: origin === location.origin })) || Response.error())));
});
