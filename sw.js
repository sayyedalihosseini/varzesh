/* Bump VERSION on every release, so phones pick up new exercises next time they are online. */
const VERSION = 'v10';
const FILES = ['./', 'index.html', 'app.css', 'character.js', 'bank.js', 'app.js', 'vazirmatn.woff2',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const CACHE = 'varzesh-' + VERSION;
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('varzesh-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true, ignoreVary: true }))
    .then(hit => hit || fetch(e.request)));
});
