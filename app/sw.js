// PhysioPro Patienten-App: Push-Benachrichtigungen + App-Symbol-Zähler
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
// Seite immer frisch holen, damit neue Versionen sofort ankommen (GitHub Pages erlaubt sonst 10 Minuten alte Kopien)
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET' || req.mode !== 'navigate') return;
  e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) { return res.redirected ? Response.redirect(res.url, 302) : res; }).catch(function () { return fetch(req); }));
});
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  var opt = { body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '/app/' }, tag: d.call ? 'pp-call' : 'pp-chat', renotify: true };
  if (d.call) { opt.requireInteraction = true; opt.vibrate = [600, 200, 600, 200, 600, 200, 600]; opt.actions = [{ action: 'join', title: 'Annehmen' }]; }
  var jobs = [self.registration.showNotification(d.title || 'PhysioPro', opt)];
  // Roter Zähler auf dem App-Symbol
  try { if (self.navigator && self.navigator.setAppBadge) jobs.push(d.unread ? self.navigator.setAppBadge(d.unread) : self.navigator.setAppBadge()); } catch (x) {}
  // Offene App sofort neu laden lassen
  jobs.push(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) { list.forEach(function (c) { c.postMessage({ type: 'pp-push' }); }); }));
  e.waitUntil(Promise.all(jobs).catch(function () {}));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  if (e.action === 'dismiss') return;
  var url = (e.notification.data && e.notification.data.url) || '/app/';
  if (/^https:\/\/meet\./.test(url)) url = '/app/' + '?video=' + encodeURIComponent(url);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) { list[i].navigate(url); return list[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
