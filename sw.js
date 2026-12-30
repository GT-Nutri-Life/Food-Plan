// Change the version when you publish new files.
const V = 'food-plan-v1';
const SHELL = ['./', 'index.html', 'builder.html', 'css/app.css', 'js/core.js', 'js/patient.js', 'js/builder.js', 'js/vendor-qrcode.js', 'data/foods.json', 'data/config.json', 'fonts/yaldevi-latin-wght-normal.woff2', 'manifest.webmanifest', 'icons/icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('food-plan-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Newest version first, saved copy when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
