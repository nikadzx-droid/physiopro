// PhysioPro – Google Maps in der App (eingebettete Google-Karte, ohne API-Schlüssel)
// „Physios in der Nähe“: Karte zeigt die gewählte Physio, darunter Chips zum Wechseln, „Route“ öffnet Google Maps.
// Profil: Karte mit genauer Lage und Route.
// Die Karte bleibt beim Neuzeichnen der App erhalten (kein Neuladen, Zoom bleibt).
(function () {
  'use strict';
  var slots = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var css = document.createElement('style');
  css.textContent =
    '[data-lmap]{position:relative;isolation:isolate;overflow:hidden}' +
    '.gm-box{position:absolute;inset:0;display:flex;flex-direction:column;background:#E9EEF3}' +
    '.gm-box iframe{flex:1;width:100%;border:0;display:block;min-height:0}' +
    '.gm-bar{position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;align-items:center;z-index:2;pointer-events:none}' +
    '.gm-chips{flex:1;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;pointer-events:auto;padding:2px}' +
    '.gm-chips::-webkit-scrollbar{display:none}' +
    '.gm-chip{flex:none;display:flex;align-items:center;gap:6px;height:38px;padding:0 12px 0 4px;border-radius:999px;border:0;background:#fff;box-shadow:0 4px 14px rgba(27,34,48,.18);font:700 13px system-ui,sans-serif;color:#1B2230;cursor:pointer;white-space:nowrap}' +
    '.gm-chip.on{background:#2A6EF2;color:#fff}' +
    '.gm-chip i{width:30px;height:30px;border-radius:50%;overflow:hidden;background:#EEF4FF;color:#2A6EF2;display:flex;align-items:center;justify-content:center;font:800 11px system-ui;font-style:normal}' +
    '.gm-chip i img{width:100%;height:100%;object-fit:cover}' +
    '.gm-go{pointer-events:auto;flex:none;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px;border-radius:999px;background:#fff;color:#2A6EF2!important;font:800 13px system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 14px rgba(27,34,48,.18)}' +
    '.gm-go svg{width:16px;height:16px}' +
    '.mhero .gm-bar{bottom:68px}.gm-prof{pointer-events:auto;flex:none;height:40px;padding:0 14px;border-radius:999px;border:0;background:#2A6EF2;color:#fff;font:800 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(42,110,242,.35)}';
  document.head.appendChild(css);

  function initials(x) { return String((x && x.name) || '?').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function where(x) { return (x && isFinite(parseFloat(x.lat)) && isFinite(parseFloat(x.lng))) ? parseFloat(x.lat) + ',' + parseFloat(x.lng) : [x && x.street, x && x.zip, x && x.city].filter(Boolean).join(' '); }
  function src(x, z) { return 'https://maps.google.com/maps?q=' + encodeURIComponent(where(x)) + '&z=' + (z || 15) + '&hl=de&output=embed'; }
  var NAV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l18-8-8 18-2-8-8-2z"/></svg>';

  // opts: { list, single, routeUrl(x), routeLabel, profileLabel }
  window.ppMountMap = function (root, opts) {
    var ph = root.querySelector('[data-lmap]'); if (!ph) return;
    var key = ph.getAttribute('data-lmap');
    var pts = (opts.list || []).filter(function (x) { return x && where(x); });
    var sl = slots[key];
    if (!sl) { sl = slots[key] = { el: document.createElement('div'), sel: null, cur: '' }; sl.el.className = 'gm-box'; sl.el.innerHTML = '<iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Google Maps" allowfullscreen></iframe><div class="gm-bar"></div>'; }
    ph.insertBefore(sl.el, ph.firstChild);
    if (!pts.length) { sl.el.style.display = 'none'; return; }
    sl.el.style.display = '';
    if (!sl.sel || !pts.some(function (x) { return String(x.id) === sl.sel; })) sl.sel = String(pts[0].id);
    var x = pts.filter(function (p) { return String(p.id) === sl.sel; })[0];
    var u = src(x, opts.single ? 16 : 15), fr = sl.el.querySelector('iframe');
    if (sl.cur !== u) { sl.cur = u; fr.src = u; }
    var bar = sl.el.querySelector('.gm-bar'), h = '';
    if (!opts.single && pts.length > 1) h += '<div class="gm-chips">' + pts.slice(0, 12).map(function (p) { return '<button type="button" class="gm-chip' + (String(p.id) === sl.sel ? ' on' : '') + '" data-gm="' + esc(p.id) + '"><i>' + (p.photo_url ? '<img src="' + esc(p.photo_url) + '" alt="">' : esc(initials(p))) + '</i>' + esc(p.name || 'Physio') + '</button>'; }).join('') + '</div>';
    else h += '<div style="flex:1"></div>';
    if (!opts.single) h += '<button type="button" class="gm-prof" data-a="tprof" data-id="' + esc(x.id) + '">' + esc(opts.profileLabel || 'Profil') + '</button>';
    h += '<a class="gm-go" href="' + esc(opts.routeUrl ? opts.routeUrl(x) : '#') + '" target="_blank" rel="noopener">' + NAV + esc(opts.routeLabel || 'Route') + '</a>';
    bar.innerHTML = opts.single ? '' : h;
    if (!sl.bound) { sl.bound = 1; sl.el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-gm]'); if (!b) return; e.stopPropagation(); sl.sel = b.getAttribute('data-gm'); window.ppMountMap(sl.el.parentNode.parentNode || document, sl.lastOpts); }); }
    sl.lastOpts = opts;
  };
})();
