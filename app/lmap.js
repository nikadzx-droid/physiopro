// PhysioPro – echte Karte (OpenStreetMap über Leaflet) für „Physios in der Nähe“ und das Physio-Profil.
// Die Karte bleibt beim Neuzeichnen der App erhalten (Zoom/Position gehen nicht verloren).
// Route: öffnet Google Maps mit der Wegbeschreibung.
(function () {
  'use strict';
  var LCSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
  var LJS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
  var loading = null, slots = {};

  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LCSS; document.head.appendChild(l);
      var s = document.createElement('script'); s.src = LJS; s.onload = function () { res(); }; s.onerror = function () { loading = null; rej(); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var css = document.createElement('style');
  css.textContent =
    '.lm-in{position:absolute;inset:0;z-index:0;background:#E9EEF3}' +
    '[data-lmap]{position:relative;isolation:isolate}' +
    '.lm-pin{position:relative;width:46px;height:56px}' +
    '.lm-pin .lm-b{position:absolute;left:0;top:0;width:46px;height:46px;border-radius:50% 50% 50% 6px;transform:rotate(-45deg);background:#2A6EF2;box-shadow:0 6px 14px rgba(30,58,95,.35)}' +
    '.lm-pin .lm-a{position:absolute;left:5px;top:5px;width:36px;height:36px;border-radius:50%;overflow:hidden;background:#fff;color:#1E3A5F;font:800 14px/36px system-ui,sans-serif;text-align:center}' +
    '.lm-pin .lm-a img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.lm-me{width:18px;height:18px;border-radius:50%;background:#2A6EF2;border:3px solid #fff;box-shadow:0 0 0 6px rgba(42,110,242,.22)}' +
    '.lm-pop b{display:block;font-size:14px;margin-bottom:2px}.lm-pop small{display:block;color:#6B7486;margin-bottom:8px}' +
    '.lm-pop .lm-btns{display:flex;gap:6px}.lm-pop button,.lm-pop a{flex:1;border:0;border-radius:10px;padding:8px 10px;font:700 12.5px system-ui,sans-serif;cursor:pointer;text-decoration:none;text-align:center}' +
    '.lm-pop button{background:#2A6EF2;color:#fff}.lm-pop a{background:#EEF4FF;color:#2A6EF2!important}' +
    '.leaflet-container{font-family:inherit}.leaflet-popup-content-wrapper{border-radius:16px}.leaflet-popup-content{margin:12px 14px;min-width:190px}' +
    '.leaflet-control-zoom a{border-radius:10px!important}.leaflet-bar{border:0!important;box-shadow:0 4px 14px rgba(27,34,48,.18)!important;border-radius:12px!important;overflow:hidden}';
  document.head.appendChild(css);

  function initials(x) { return String((x && x.name) || '?').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function pinIcon(x) {
    var inner = x.photo_url ? '<img src="' + esc(x.photo_url) + '" alt="">' : esc(initials(x));
    return L.divIcon({ className: '', html: '<div class="lm-pin"><span class="lm-b"></span><span class="lm-a">' + inner + '</span></div>', iconSize: [46, 56], iconAnchor: [6, 50], popupAnchor: [17, -46] });
  }

  // opts: { list:[{id,name,lat,lng,photo_url,city,zip}], me:{lat,lng}|null, single:boolean, routeUrl:fn, profileLabel, routeLabel }
  window.ppMountMap = function (root, opts) {
    var ph = root.querySelector('[data-lmap]'); if (!ph) return;
    var key = ph.getAttribute('data-lmap');
    var pts = (opts.list || []).filter(function (x) { return x && isFinite(parseFloat(x.lat)) && isFinite(parseFloat(x.lng)); });
    loadLeaflet().then(function () {
      if (!document.body.contains(ph)) return;
      var sl = slots[key];
      if (!sl) {
        var el = document.createElement('div'); el.className = 'lm-in';
        sl = slots[key] = { el: el, map: null, layer: null, sig: '' };
      }
      ph.insertBefore(sl.el, ph.firstChild);
      if (!sl.map) {
        sl.map = L.map(sl.el, { zoomControl: true, attributionControl: true, scrollWheelZoom: !opts.single, tap: true });
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(sl.map);
        sl.layer = L.layerGroup().addTo(sl.map);
      }
      var sig = JSON.stringify([pts.map(function (x) { return [x.id, x.lat, x.lng]; }), opts.me ? [opts.me.lat, opts.me.lng] : 0]);
      setTimeout(function () { try { sl.map.invalidateSize(); } catch (e) {} }, 30);
      if (sig === sl.sig) return;
      sl.sig = sig; sl.layer.clearLayers();
      var bounds = [];
      pts.forEach(function (x) {
        var ll = [parseFloat(x.lat), parseFloat(x.lng)]; bounds.push(ll);
        var m = L.marker(ll, { icon: pinIcon(x), title: x.name || '' }).addTo(sl.layer);
        var addr = [((x.zip || '') + ' ' + (x.city || '')).trim()].filter(Boolean).join('');
        var pop = '<div class="lm-pop"><b>' + esc(x.name || 'Physio') + '</b>' + (addr ? '<small>' + esc(addr) + '</small>' : '') + '<div class="lm-btns">' +
          (opts.single ? '' : '<button type="button" data-a="tprof" data-id="' + esc(x.id) + '">' + esc(opts.profileLabel || 'Profil') + '</button>') +
          '<a href="' + esc(opts.routeUrl ? opts.routeUrl(x) : '#') + '" target="_blank" rel="noopener">' + esc(opts.routeLabel || 'Route') + '</a></div></div>';
        m.bindPopup(pop);
      });
      if (opts.me && isFinite(opts.me.lat)) { var me = [opts.me.lat, opts.me.lng]; bounds.push(me); L.marker(me, { icon: L.divIcon({ className: '', html: '<div class="lm-me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), interactive: false }).addTo(sl.layer); }
      if (bounds.length === 1) sl.map.setView(bounds[0], opts.single ? 15 : 13);
      else if (bounds.length) sl.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      else sl.map.setView([51.16, 10.45], 6);
    }).catch(function () {});
  };
})();
