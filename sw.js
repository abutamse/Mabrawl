// Eigene Dateien: Netz zuerst, Cache als Reserve. Hilfsbibliotheken: Cache zuerst.
const C = 'mabrawl-v24';
const FILES = ['./', './sim.js', './p2p.js', './icons.js', './manifest.json', './icon-192.png', './icon-512.png'];
const LIBS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES).then(() => Promise.all(LIBS.map(u => c.add(u).catch(() => {}))))));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const net = () => fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; });
  if (LIBS.includes(e.request.url)) e.respondWith(caches.match(e.request).then(hit => hit || net()));
  else e.respondWith(net().catch(() => caches.match(e.request)));
});
