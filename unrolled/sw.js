// Own files: network first, so updates show up at once, with a short wait. Font files: cache first. Everything except the Bible.com links works offline once opened.
const CACHE = 'bible-5', CDN = ['fonts.googleapis.com', 'fonts.gstatic.com'], SHELL = ['./', 'index.html', 'css/app.css', 'img/relief.jpg', 'js/vendor/maplibre-gl.css', 'js/vendor/maplibre-gl.mjs', 'js/vendor/maplibre-gl-worker.mjs', ...['main', 'util', 'store', 'data', 'bible', 'visuals', 'terms', 'pins', 'xp', 'views/today', 'views/atlas', 'views/codex'].map(x => `js/${x}.js`), ...['studyData', 'places', 'land', 'lakes', 'rivers', 'modern'].map(x => `data/${x}.json`)];
const STILL = /\/(data\/terrain|js\/vendor)\//; // never changes, so the saved copy is always good
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('bible-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), own = u.origin === location.origin; if (e.request.method !== 'GET' || !(own || CDN.includes(u.hostname))) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request, { ignoreVary: true }); if (hit && (!own || STILL.test(u.pathname))) return hit;
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }); if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 4000))]);
  })());
});
