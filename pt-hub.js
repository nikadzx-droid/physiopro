// PhysioPro – oben rechts: Profil-Symbol + Zahnrad. Das Zahnrad öffnet eine übersichtliche Kachel-Ansicht
// mit allen Bereichen, Vorlagen, Verwaltung, Links und Einstellungen (statt einer langen Liste).
(function () {
  var dd = document.getElementById('main-dropdown'); if (!dd) return;
  var GEAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ── Symbole oben rechts ──
  var right = document.querySelector('.topbar-right'), mw = document.querySelector('.topbar-right .menu-wrap');
  var box = document.createElement('div'); box.className = 'pph-top';
  box.innerHTML = '<button type="button" class="pph-av" id="pph-prof" title="Mein Profil" aria-label="Mein Profil"><span>?</span></button>' +
    '<button type="button" class="pph-tip" id="pph-tip" title="Trinkgeld von Patienten über Stripe" aria-label="Trinkgeld einrichten"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5C6 16.3 3 13.2 3 9.6 3 7 5.1 5 7.6 5c1.7 0 3.2.9 4.4 2.3C13.2 5.9 14.7 5 16.4 5 18.9 5 21 7 21 9.6c0 3.6-3 6.7-9 10.9z"/></svg><span id="pph-tipt">Trinkgeld einrichten</span></button>' +
    '<button type="button" class="pph-lang" id="pph-lang" data-notr="1" title="Sprache · Language" aria-label="Sprache · Language"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/></svg><b>' + ((window.ppLang && ppLang.lang) || 'de').toUpperCase() + '</b></button>' +
    '<button type="button" class="pph-gear pph-theme" id="pph-theme" title="Hell / Dunkel" aria-label="Hell / Dunkel umschalten"></button>' +
    '<button type="button" class="pph-gear" id="pph-gear" title="Einstellungen & Werkzeuge" aria-label="Einstellungen und Werkzeuge">' + GEAR + '</button>';
  if (right) right.insertBefore(box, mw || null);
  box.querySelector('#pph-prof').onclick = function () { if (window.ppWizard) ppWizard(); };
  box.querySelector('#pph-tip').onclick = function () { if (window.ppPayments) ppPayments(); };
  box.querySelector('#pph-lang').onclick = function () { if (window.ppLangPick) ppLangPick(); };
  box.querySelector('#pph-gear').onclick = function (e) { e.stopPropagation(); hubOpen(); };
  var SUN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
  function themeIcon() { var b = document.getElementById('pph-theme'); if (!b) return; var dark = document.documentElement.getAttribute('data-theme') === 'dark'; b.innerHTML = dark ? MOON : SUN; b.title = dark ? 'Dunkel – tippen für Hell' : 'Hell – tippen für Dunkel'; b.setAttribute('aria-pressed', dark ? 'true' : 'false'); }
  box.querySelector('#pph-theme').onclick = function () { if (window.toggleTheme) toggleTheme(); themeIcon(); };
  themeIcon(); try { new MutationObserver(themeIcon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) {}

  function avatar() {
    var p = window.ppMyProfile ? window.ppMyProfile() : null, b = document.getElementById('pph-prof'); if (!b) return false;
    if (!p) return false;
    b.innerHTML = p.photo_url ? '<img src="' + esc(p.photo_url) + '" alt="">' : '<span>' + esc((p.name || '?').trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase()) + '</span>';
    b.title = (p.name || 'Mein Profil') + ' – Profil bearbeiten';
    var tb = document.getElementById('pph-tip'), tt = document.getElementById('pph-tipt'); if (tb && tt) { tb.classList.toggle('ok', !!p.stripe_ready); tt.textContent = p.stripe_ready ? 'Trinkgeld aktiv' : 'Trinkgeld einrichten'; tb.title = p.stripe_ready ? 'Patienten können dir im Chat ein Trinkgeld geben (Stripe verbunden)' : 'Stripe verbinden, damit Patienten dir im Chat ein Trinkgeld geben können'; }
    return true;
  }
  var tries = 0; (function poll() { if (!avatar() && tries++ < 40) setTimeout(poll, 1500); })();

  // ── Kachel-Ansicht ──
  var hub = document.createElement('div'); hub.id = 'pph'; hub.setAttribute('role', 'dialog'); hub.setAttribute('aria-label', 'Einstellungen und Werkzeuge');
  document.body.appendChild(hub);
  function clone(btn) {
    var c = btn.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
    c.className = 'pph-it' + (/ppLogout/.test(btn.getAttribute('onclick') || '') ? ' out' : '');
    return c;
  }
  function card(title, icon, items, cls) {
    var sec = document.createElement('section'); sec.className = 'pph-card' + (cls ? ' ' + cls : '');
    sec.innerHTML = '<h3>' + (icon || '') + '<span>' + esc(title) + '</span></h3><div class="pph-list"></div>';
    var l = sec.querySelector('.pph-list'); items.forEach(function (b) { l.appendChild(clone(b)); });
    return sec;
  }
  var groups = [];
  function isMob() { return window.innerWidth <= 600; }
  function buildMobile() {
    hub.innerHTML = '<div class="pph-in pph-m"><div class="pph-hd"><h2>Menü</h2><button type="button" class="pph-x" aria-label="Schließen">✕</button></div><div class="pph-body"></div></div>';
    var body = hub.querySelector('.pph-body');
    var nav = navItems(), s = document.createElement('section'); s.className = 'pph-card pph-nav';
    s.innerHTML = '<h3><span>Bereiche</span></h3><div class="pph-tiles"></div>';
    nav.forEach(function (b) { var c = clone(b); c.className = 'pph-tile'; s.querySelector('.pph-tiles').appendChild(c); });
    body.appendChild(s);
    var g = document.createElement('section'); g.className = 'pph-card pph-nav';
    g.innerHTML = '<h3><span>Mehr</span></h3><div class="pph-gtiles"></div>';
    groups = collectGroups();
    groups.forEach(function (gr, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pph-gt'; b.setAttribute('data-g', i);
      b.innerHTML = '<span class="ic">' + (gr.icon || '') + '</span><span class="tx"><b>' + esc(gr.title) + '</b><small>' + gr.items.length + ' ' + (gr.items.length === 1 ? 'Eintrag' : 'Einträge') + '</small></span><span class="ar">›</span>';
      g.querySelector('.pph-gtiles').appendChild(b);
    });
    body.appendChild(g);
    var foot = document.createElement('div'); foot.className = 'pph-foot';
    dd.querySelectorAll('#dd-bottom .dropdown-item').forEach(function (b) { foot.appendChild(clone(b)); });
    body.appendChild(foot);
  }
  function showGroup(i) {
    var gr = groups[i]; if (!gr) return;
    var body = hub.querySelector('.pph-body'), hd = hub.querySelector('.pph-hd h2');
    hd.innerHTML = '<button type="button" class="pph-back" aria-label="Zurück">‹</button>' + esc(gr.title);
    body.innerHTML = '<div class="pph-card pph-glist"></div>';
    var l = body.querySelector('.pph-glist'); gr.items.forEach(function (b) { var c = clone(b); c.classList.add('big'); l.appendChild(c); });
    hub.scrollTop = 0;
  }
  function navItems() {
    var nav = [], kids = Array.prototype.slice.call(dd.children);
    for (var i = 0; i < kids.length; i++) { if (kids[i].classList.contains('dd-group')) break; if (kids[i].classList.contains('dropdown-item')) nav.push(kids[i]); }
    return nav;
  }
  function collectGroups() {
    var out = [], set = null;
    dd.querySelectorAll('.dd-group').forEach(function (g) {
      var sub = g.nextElementSibling; if (!sub || !sub.classList.contains('dd-sub')) return;
      var lbl = g.querySelector('.dd-lbl'), svg = lbl && lbl.querySelector('svg');
      var o = { title: lbl ? lbl.textContent.trim() : 'Mehr', icon: svg ? svg.outerHTML : '', items: Array.prototype.slice.call(sub.querySelectorAll('.dropdown-item')) };
      if (sub.id === 'dd-settings') set = o; else out.push(o);
    });
    if (set) out.unshift(set);
    return out;
  }
  function build() {
    if (isMob()) return buildMobile();
    hub.innerHTML = '<div class="pph-in"><div class="pph-hd"><h2>Einstellungen &amp; Werkzeuge</h2><button type="button" class="pph-x" aria-label="Schließen">✕</button></div><div class="pph-grid"></div><div class="pph-foot"></div></div>';
    var grid = hub.querySelector('.pph-grid'), foot = hub.querySelector('.pph-foot');
    // Bereiche (Seiten)
    var nav = [], kids = Array.prototype.slice.call(dd.children), i = 0;
    for (; i < kids.length; i++) { if (kids[i].classList.contains('dd-group')) break; if (kids[i].classList.contains('dropdown-item')) nav.push(kids[i]); }
    if (nav.length) {
      var s = document.createElement('section'); s.className = 'pph-card pph-nav';
      s.innerHTML = '<h3><span>Bereiche</span></h3><div class="pph-tiles"></div>';
      nav.forEach(function (b) { var c = clone(b); c.className = 'pph-tile'; s.querySelector('.pph-tiles').appendChild(c); });
      grid.appendChild(s);
    }
    // Gruppen
    var settings = null;
    dd.querySelectorAll('.dd-group').forEach(function (g) {
      var sub = g.nextElementSibling; if (!sub || !sub.classList.contains('dd-sub')) return;
      var lbl = g.querySelector('.dd-lbl'), svg = lbl && lbl.querySelector('svg'), title = lbl ? lbl.textContent.trim() : 'Mehr';
      var items = Array.prototype.slice.call(sub.querySelectorAll('.dropdown-item'));
      var c = card(title, svg ? svg.outerHTML : '', items, sub.id === 'dd-settings' ? 'pph-set' : '');
      if (sub.id === 'dd-settings') settings = c; else grid.appendChild(c);
    });
    if (settings) grid.appendChild(settings);
    // Abmelden ganz unten
    var out = dd.querySelectorAll('#dd-bottom .dropdown-item');
    out.forEach(function (b) { foot.appendChild(clone(b)); });
  }
  var animT;
  function hubOpen() { build(); hub.classList.add('show', 'anim'); document.body.classList.add('pph-on'); clearTimeout(animT); animT = setTimeout(function () { hub.classList.remove('anim'); }, 250); }
  function hubClose() { hub.classList.remove('show'); document.body.classList.remove('pph-on'); }
  window.ppHubOpen = hubOpen; window.ppHubClose = hubClose;
  hub.addEventListener('click', function (e) {
    e.stopPropagation();
    if (e.target === hub || e.target.closest('.pph-x')) { hubClose(); return; }
    var gt = e.target.closest('.pph-gt'); if (gt) { showGroup(parseInt(gt.getAttribute('data-g'), 10)); return; }
    if (e.target.closest('.pph-back')) { hub.classList.remove('anim'); build(); hub.scrollTop = 0; return; }
    if (e.target.closest('.pph-it,.pph-tile')) setTimeout(hubClose, 0);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && hub.classList.contains('show')) hubClose(); });

  // „Mehr“ (unten am Handy und alte Menü-Taste) öffnet ab jetzt die Kachel-Ansicht
  window.toggleDropdown = function () { if (hub.classList.contains('show')) hubClose(); else hubOpen(); };
  var cd = window.closeDropdown;
  window.closeDropdown = function () { try { cd && cd(); } catch (e) {} hubClose(); };

  // ── Nach dem Neuladen (z. B. Herunterziehen am Handy) auf derselben Seite bleiben ──
  (function () {
    var KEY = 'pp_page';
    var sp = window.showPage;
    if (typeof sp === 'function') {
      window.showPage = showPage = function (id) {
        var r = sp.apply(this, arguments);
        try { if (id && document.getElementById('page-' + id)) sessionStorage.setItem(KEY, id); } catch (e) {}
        return r;
      };
    }
    function restore() {
      var id = null; try { id = sessionStorage.getItem(KEY); } catch (e) {}
      if (id && id !== 'start' && document.getElementById('page-' + id)) {
        try { showPage(id); } catch (e) {}
      }
      document.documentElement.removeAttribute('data-pp-restore');
    }
    restore();
  })();

  var css = document.createElement('style');
  css.textContent = [
    '.topbar-right .menu-wrap .menu-btn{display:none!important}',
    '.pph-top{display:flex;align-items:center;gap:8px}',
    '.pph-av,.pph-gear{width:42px;height:42px;border-radius:50%;border:1px solid var(--border);background:var(--white);color:var(--text);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;overflow:hidden;flex:none}',
    '.pph-av{background:var(--primary-light,#E6EEFF);color:var(--primary,#1B2230);font-weight:900;font-size:.85rem}.pph-av img{width:100%;height:100%;object-fit:cover}',
    '.pph-lang{display:flex;align-items:center;gap:5px;height:42px;padding:0 12px;border-radius:21px;border:1px solid var(--border);background:var(--white);color:var(--text);font:inherit;font-weight:900;font-size:.84rem;cursor:pointer}.pph-lang svg{color:#16A06A;flex:none}.pph-lang:hover{border-color:#1B2230}',
    '.pph-tip{display:flex;align-items:center;gap:7px;height:42px;padding:0 14px;border-radius:21px;border:1px solid var(--border);background:var(--white);color:var(--text);font:inherit;font-weight:800;font-size:.84rem;cursor:pointer;white-space:nowrap}.pph-tip svg{color:#E5484D;flex:none}.pph-tip:hover{background:var(--bg)}',
    '.pph-tip.ok{border-color:#B7E4C7;background:#EAF7EF;color:#17663A}.pph-tip.ok svg{color:#17663A}',
    '.pph-gear:hover,.pph-av:hover{box-shadow:0 0 0 3px color-mix(in srgb,var(--primary,#1B2230) 18%,transparent)}',
    '#pph{position:fixed;inset:0;z-index:9500;background:rgba(11,37,69,.45);display:none;align-items:flex-start;justify-content:center;padding:60px 18px 24px;overflow:auto}',
    '#pph.show{display:flex}body.pph-on{overflow:hidden}',
    '.pph-in{width:min(1040px,100%);background:var(--bg,#F3F6FD);border-radius:22px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.3)}',
    '#pph.anim .pph-in{animation:pphIn .16s ease}',
    '@keyframes pphIn{from{transform:translateY(-8px);opacity:0}to{transform:none;opacity:1}}',
    '.pph-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}.pph-hd h2{margin:0;font-size:1.25rem}',
    '.pph-x{width:40px;height:40px;border-radius:12px;border:1px solid var(--border);background:var(--white);cursor:pointer;font-size:1rem;color:var(--text)}',
    '.pph-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
    '.pph-card{background:var(--white);border-radius:16px;padding:14px;border:1px solid var(--border);min-width:0}',
    '.pph-card h3{display:flex;align-items:center;gap:8px;font-size:.78rem;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);margin:0 0 8px}',
    '.pph-card h3 svg{width:16px;height:16px;flex:none}',
    '.pph-nav{grid-column:1/-1}.pph-tiles{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px}',
    '@media(max-width:1000px){.pph-tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}',
    '.pph-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:66px;border:1px solid var(--border);border-radius:14px;background:var(--bg,#F3F6FD);font:inherit;font-weight:800;font-size:.82rem;color:var(--text);cursor:pointer;padding:8px;text-align:center}',
    '.pph-tile svg{width:22px;height:22px}.pph-tile:hover{border-color:var(--primary,#1B2230);background:var(--primary-light,#E6EEFF)}',
    '.pph-list{display:flex;flex-direction:column;gap:2px}',
    '.pph-it{display:flex;align-items:center;gap:10px;width:100%;min-height:38px;border:0;background:none;border-radius:10px;padding:6px 8px;font:inherit;font-weight:700;font-size:.86rem;color:var(--text);cursor:pointer;text-align:left}',
    '.pph-it:hover{background:var(--bg,#F3F6FD)}.pph-it svg{width:16px;height:16px;flex:none;opacity:.75}',
    '.pph-set{grid-column:span 2}.pph-set .pph-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 8px}',
    '.pph-foot{margin-top:12px;display:flex;justify-content:flex-end}',
    '.pph-foot .pph-it{width:auto;background:var(--white);border:1px solid #F3C4C4;color:#B42318;padding:8px 16px}',
    '@media(max-width:900px){.pph-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pph-set{grid-column:1/-1}}',
    '@media(max-width:600px){#pph{padding:0;align-items:stretch}.pph-in{border-radius:0;min-height:100%;padding:14px 12px calc(90px + env(safe-area-inset-bottom))}',
    '.pph-grid{grid-template-columns:minmax(0,1fr)}.pph-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.pph-tile{min-height:68px;font-size:.74rem}',
    '.pph-set .pph-list{grid-template-columns:minmax(0,1fr)}.pph-foot .pph-it{width:100%;justify-content:center}.pph-top{display:none}}',
    'body:has(#pph.show) #ppc-bub{display:none!important}',
    '.pph-m .pph-body{display:flex;flex-direction:column;gap:12px}',
    '.pph-m .pph-hd h2{display:flex;align-items:center;gap:10px}',
    '.pph-back{width:40px;height:40px;border-radius:12px;border:1px solid var(--border);background:var(--white);font-size:1.5rem;line-height:1;cursor:pointer;color:var(--text);flex:none}',
    '.pph-gtiles{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}',
    '.pph-gt{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;border:1px solid var(--border);border-radius:14px;background:var(--bg,#F3F6FD);padding:10px 14px;font:inherit;color:var(--text);cursor:pointer;text-align:left}',
    '.pph-gt .ic{width:40px;height:40px;border-radius:12px;background:var(--primary-light,#E6EEFF);color:var(--primary,#1B2230);display:flex;align-items:center;justify-content:center;flex:none}.pph-gt .ic svg{width:20px;height:20px}',
    '.pph-gt .tx{flex:1;min-width:0}.pph-gt b{display:block;font-size:.98rem}.pph-gt small{color:var(--muted);font-weight:600;font-size:.78rem}',
    '.pph-gt .ar{font-size:1.5rem;color:var(--muted)}',
    '.pph-glist{display:flex;flex-direction:column;gap:6px}',
    '.pph-it.big{min-height:54px;font-size:1rem;border:1px solid var(--border);background:var(--bg,#F3F6FD);border-radius:14px;padding:10px 14px}.pph-it.big svg{width:20px;height:20px}'
  ].join('\n');
  document.head.appendChild(css);
})();
