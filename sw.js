// Change the version when you publish new files.
const V = 'food-plan-v4';
const SHELL = ['./', 'index.html', 'builder.html', 'credits.html', 'css/app.css', 'js/theme.js', 'js/core.js', 'js/i18n.js', 'js/sign.js', 'js/patient.js', 'js/builder.js', 'js/presets.js', 'js/sheet.js', 'js/credits.js', 'js/vendor-qrcode.js', 'data/foods.json', 'data/config.json', 'fonts/outfit-latin-wght-normal.woff2', 'fonts/playfair-display-latin-wght-normal.woff2', 'fonts/yaldevi-sinhala-wght-normal.woff2', 'manifest.webmanifest', 'icons/icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('food-plan-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Newest version first, saved copy when offline. The part after # holds the plan, so it is never stored here.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request.url.split('#')[0], c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
