// PhysioPro Student: immer die neueste Version laden, offline auf den Cache zurückfallen. Cloud-Daten werden nie zwischengespeichert.
var CACHE = 'pp-student-v10';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return;
  // Seite selbst immer frisch holen (GitHub Pages erlaubt sonst 10 Minuten alte Kopien)
  if (req.mode === 'navigate') req = new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' });
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.status === 200 && (url.origin === location.origin || /jsdelivr|googleapis|gstatic/.test(url.hostname))) { var c = res.clone(); caches.open(CACHE).then(function (x) { x.put(req, c); }); }
    return res;
  }).catch(function () { return caches.match(req).then(function (r) { return r || caches.match('/student/'); }); }));
});
