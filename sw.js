// Eigene Dateien: Netz zuerst, Cache als Reserve. Hilfsbibliotheken: Cache zuerst.
const C = 'mabrawl-v26';
const FILES = ['./', './index.html', './sim.js', './p2p.js', './icons.js', './manifest.json', './icon-192.png', './icon-512.png'];
const LIBS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' }))).then(() => Promise.all(LIBS.map(u => c.add(u).catch(() => {}))))));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const net = () => fetch(e.request, LIBS.includes(e.request.url) ? {} : { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; });
  if (LIBS.includes(e.request.url)) e.respondWith(caches.open(C).then(c => c.match(e.request)).then(hit => hit || net()));
  else e.respondWith(net().catch(() => caches.open(C).then(c => c.match(e.request, { ignoreSearch: true }))));
});
