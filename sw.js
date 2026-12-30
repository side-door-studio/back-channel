// Own files: network first, so updates show up at once. Versioned CDN files: cache first. Everything visited works offline.
const CACHE = 'fpa-1', CDN = ['cdn.jsdelivr.net', 'esm.sh', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fpa-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), own = u.origin === location.origin || u.hostname === 'raw.githubusercontent.com'; // the news files
  if (e.request.method !== 'GET' || !(own || CDN.includes(u.hostname))) return; // sync traffic is never cached
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = () => c.match(e.request, { ignoreVary: true });
    if (!own) { const h = await hit(); if (h) return h; }
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch (err) { const h = await hit(); if (h) return h; throw err; }
  })());
});
