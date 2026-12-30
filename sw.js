// Network first, cache as fallback: always fresh when online, usable offline after the first visit.
// On a weak connection nobody waits longer than three seconds for something that is already here.
// The long courses (js/data) are large and rarely change, so they have a cache of their own that survives an update of the app.
// Raise VERSION with every release (npm test checks it), and DATA whenever js/data changes.
const VERSION = '1.4.0', APP = `wayword-${VERSION}`, DATA = 'wayword-data-1', PATIENCE = 3000;
const FILES = ['./', 'index.html', 'privacy.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['app', 'art', 'audio', 'care', 'content', 'course', 'engine', 'lesson', 'progress', 'scripts', 'store', 'trace', 'ui', ...['ar', 'el', 'en', 'fa', 'he', 'la', 'ru', 'ur', 'zh'].map((l) => `lang/${l}`), 'more/readings'].map((f) => `js/${f}.js`)];
const isData = (url) => url.includes('/js/data/');

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const app = await caches.open(APP), data = await caches.open(DATA);
  await app.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
  // Languages that were opened before stay usable offline. Version 1.3 kept the same courses together with the app.
  for (const old of (await caches.keys()).filter((k) => k.startsWith('wayword-') && k !== APP && k !== DATA)) {
    const from = await caches.open(old);
    for (const req of (await from.keys()).filter((r) => isData(r.url))) {
      if (await data.match(req)) continue;
      if (old === 'wayword-5') await data.put(req, await from.match(req)); else if (old.startsWith('wayword-data-')) await data.add(req.url).catch(() => {});
    }
  }
  for (const req of await data.keys()) await app.add(new Request(req.url.replace('/js/data/', '/js/more/'), { cache: 'reload' })).catch(() => {});
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('wayword-') && x !== APP && x !== DATA).map((x) => caches.delete(x)))).then(() => self.clients.claim())));

const fromCache = new Set(); // pages that had to start from the cache go on with it, so that old and new files do not mix
async function answer(e) {
  const name = isData(e.request.url) ? DATA : APP, cache = await caches.open(name), hit = await cache.match(e.request, { ignoreSearch: true });
  if (hit && name === DATA) return hit;
  const net = fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(cache.put(e.request, copy).catch(() => {})); } // a full phone may refuse the copy
    return r.status >= 500 && hit ? hit : r;
  });
  if (!hit) return net.catch(() => Response.error());
  const page = e.resultingClientId || e.clientId;
  if (fromCache.has(page)) { net.catch(() => {}); return hit; }
  return Promise.race([net.catch(() => hit), new Promise((ok) => setTimeout(() => { fromCache.add(page); ok(hit); }, PATIENCE))]);
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(answer(e));
});
