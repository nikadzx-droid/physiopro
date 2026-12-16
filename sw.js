// Network-first: immer die neueste Version laden, offline auf den Cache zurückfallen.
// Cloud-Daten (Supabase) werden nie zwischengespeichert.
var CACHE = 'physiopro-v55';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return;
  e.respondWith(
    (req.mode === 'navigate' || /\.html$|\/$/.test(url.pathname) ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req)).then(function (res) {
      if (res && res.redirected && req.mode === 'navigate') return Response.redirect(res.url, 302);
      if (res && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req).then(function (r) { return r || caches.match('index.html'); }); })
  );
});

// Push-Benachrichtigungen (Patienten-App-Chat)
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  var opt = { body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '/' }, tag: d.call ? 'pp-call' : 'pp-chat', renotify: true };
  if (d.call) { opt.requireInteraction = true; opt.vibrate = [600, 200, 600, 200, 600, 200, 600]; opt.actions = [{ action: 'join', title: 'Annehmen' }]; }
  var jobs = [self.registration.showNotification(d.title || 'PhysioPro', opt)];
  try { if (self.navigator && self.navigator.setAppBadge) jobs.push(d.unread ? self.navigator.setAppBadge(d.unread) : self.navigator.setAppBadge()); } catch (x) {}
  jobs.push(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) { list.forEach(function (c) { c.postMessage({ type: 'pp-push' }); }); }));
  e.waitUntil(Promise.all(jobs).catch(function () {}));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  if (e.action === 'dismiss') return;
  var url = (e.notification.data && e.notification.data.url) || '/';
  if (/^https:\/\/meet\./.test(url)) { e.waitUntil(self.clients.openWindow(url)); return; }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) { list[i].navigate(url); return list[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
