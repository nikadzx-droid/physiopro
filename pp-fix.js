// PhysioPro – App-weite Feinschliffe (Physio-App)
// • Zurück-Pfeil in jedem Fenster und auf jeder Seite (führt dorthin zurück, wo man herkam – auch ins Menü)
// • Hintergrund bewegt sich nicht mehr, wenn ein Fenster offen ist
// • Rechnungen werden nur in Lexware geschrieben (keine Rechnungen in der App)
// • Dunkelmodus: Statusleiste oben, Menü/Einstellungen, Übungsbilder
// • Dokumente der Patientenakte: saubere Liste mit Lösch-Symbol
(function () {
  'use strict';
  var LEX = 'https://app.lexware.de/dashboard';
  var D = document, H = D.documentElement;
  var BACK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var EXT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

  /* ───────────── Stile ───────────── */
  var css = D.createElement('style'); css.id = 'pp-fix-css';
  css.textContent = [
    // Kein dunkler „Punkt“ mehr oben rechts auf Übungskarten/-bildern
    '.uebung-card::after{display:none!important;content:none!important}',
    // Fenster: Scrollen bleibt im Fenster, der Hintergrund bewegt sich nicht
    'html.ppf-lock,html.ppf-lock body{overflow:hidden!important;overscroll-behavior:none!important}',
    'html.ppf-lock body{position:fixed!important;left:0;right:0;width:100%}',
    'html.ppf-lock #ppc-bub{display:none!important}',
    '.ppf-ov,.ppf-ov .modal,#pph,.pph-in{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    // Zurück-Pfeil (Fenster + Kopfzeile)
    '.ppf-back{width:42px;height:42px;min-width:42px;border-radius:14px;border:1px solid var(--border,#DDE1E7);background:var(--white,#fff);color:var(--text,#1B2230);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;flex:none;box-shadow:0 4px 12px rgba(27,34,48,.06);margin-right:10px;vertical-align:middle;-webkit-tap-highlight-color:transparent}',
    '.ppf-back:active{transform:scale(.94)}',
    '.ppf-back.ppf-float{position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));z-index:2147483000;margin:0;box-shadow:0 8px 20px rgba(27,34,48,.18)}',
    '#ppf-tback{display:none}#ppf-tback.on{display:inline-flex}.topbar-left:has(#ppf-tback.on) .logo-mark{display:none!important}',
    '.prx-h{display:flex;align-items:center;gap:8px}.prx-h b{flex:1}',
    '.modal-header .ppf-back+h3,.modal-header .ppf-back+*{min-width:0}',
    // Schließen-Knopf der Patientenakte: rund und ruhig
    '.pda-x{display:inline-flex!important;align-items:center;justify-content:center;width:42px!important;height:42px!important;border-radius:14px!important;font-size:0!important;padding:0!important}',
    '.pda-x::before{content:"";width:18px;height:18px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272.4%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M6 6l12 12M18 6L6 18%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272.4%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M6 6l12 12M18 6L6 18%27/%3E%3C/svg%3E") center/contain no-repeat}',
    '.pda-top .ppf-back{margin-right:0}',
    // Dokumente
    '.ppd-list{display:flex;flex-direction:column}',
    '.ppd-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border,#DDE1E7)}.ppd-row:last-child{border-bottom:0}',
    '.ppd-open{border:0;padding:0;background:none;cursor:pointer;flex:none;border-radius:14px}',
    '.ppd-th{width:56px;height:56px;border-radius:14px;object-fit:cover;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;flex:none;border:1px solid var(--border,#DDE1E7);background:var(--silver,#EEF2FB)}',
    '.ppd-pdf{color:#C2410C;background:#FFF1E8;border-color:#FAD7C3;font-size:.62rem;font-weight:900;letter-spacing:.04em}',
    '.ppd-spin{position:relative;background:var(--silver,#EEF2FB)}.ppd-spin::after{content:"";width:22px;height:22px;border-radius:50%;border:3px solid rgba(47,102,240,.25);border-top-color:#2F66F0;animation:ppdSpin .8s linear infinite}',
    '@keyframes ppdSpin{to{transform:rotate(360deg)}}',
    '.ppd-tx{flex:1;min-width:0}.ppd-tx b{display:block;font-size:.95rem;font-weight:800;color:var(--navy,#1B2230);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ppd-tx small{display:block;font-size:.78rem;color:var(--muted,#4A5363);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.is-pending .ppd-tx small{color:#2F66F0;font-weight:700}',
    '.ppd-btn{height:42px;padding:0 16px;border-radius:14px;border:1px solid var(--border,#DDE1E7);background:var(--white,#fff);color:#2459E6;font:inherit;font-size:.88rem;font-weight:800;cursor:pointer;flex:none}',
    '.ppd-del{width:42px;height:42px;border-radius:14px;border:1px solid #F6D3D3;background:#FDF0F0;color:#C62828;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;flex:none}',
    '.ppd-del:active,.ppd-btn:active{transform:scale(.95)}',
    '.ppd-empty{font-size:.88rem;color:var(--muted,#4A5363);padding:10px 0;line-height:1.45}',
    '@media(max-width:430px){.ppd-row{gap:10px}.ppd-btn{padding:0 12px;font-size:.85rem}.ppd-th{width:50px;height:50px}}',
    '#ppd-view{position:fixed;inset:0;z-index:12000;background:#0B1226;display:none;flex-direction:column}#ppd-view.show{display:flex}',
    '.ppd-vhd{display:flex;align-items:center;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;color:#fff}.ppd-vhd b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ppd-vx{width:44px;height:44px;border-radius:14px;border:0;background:rgba(255,255,255,.14);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}',
    '.ppd-vdl{height:44px;padding:0 16px;border-radius:14px;background:rgba(255,255,255,.14);color:#fff;font-weight:800;display:inline-flex;align-items:center;text-decoration:none}',
    '.ppd-vimg{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:8px 8px calc(16px + env(safe-area-inset-bottom));overflow:auto}.ppd-vimg img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}',
    // Rechnungen → Lexware
    '.pda-tabs button[data-t="rech"]::after{content:" ↗";font-weight:800}',
    '.pda-pane[data-pane="rech"]>*:not(.ppf-lex){display:none!important}',
    '.ppf-lex{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:20px;border-radius:24px;background:linear-gradient(135deg,#5B8DFF 0%,#2F66F0 55%,#2450CF 100%);color:#fff;box-shadow:0 14px 30px rgba(47,102,240,.3)}',
    '.ppf-lex b{font-size:1.15rem;font-weight:800}.ppf-lex p{margin:0;font-size:.9rem;line-height:1.45;color:#E6EEFF}',
    '.ppf-lex a{display:inline-flex;align-items:center;gap:8px;height:46px;padding:0 18px;border-radius:14px;background:#fff;color:#2459E6!important;font-weight:800;text-decoration:none;margin-top:4px}',
    // Menü (Kachel-Ansicht): ganzes Fenster sichtbar, auch ganz unten
    '@media(max-width:600px){#pph{display:none;padding:0!important}#pph.show{display:block!important}#pph .pph-in{min-height:100%;min-height:100dvh;box-sizing:border-box;padding-top:calc(14px + env(safe-area-inset-top))!important;padding-bottom:calc(110px + env(safe-area-inset-bottom))!important}}',
    '.pph-hd h2{display:flex;align-items:center;gap:10px}',
    // ── Dunkelmodus ──
    'html[data-theme="dark"]{background:#111622;color-scheme:dark}',
    'html[data-theme="dark"] .ppf-back,html[data-theme="dark"] .ppd-btn{background:var(--pd-raised,#252D42);border-color:var(--pd-line,#2D3348);color:var(--pd-text,#E8EAF0)}',
    'html[data-theme="dark"] .ppd-btn{color:#A9C3FF}',
    'html[data-theme="dark"] .ppd-del{background:#3A1E22;border-color:#5A2A30;color:#FF8A80}',
    'html[data-theme="dark"] .ppd-th{background:var(--pd-raised,#252D42);border-color:var(--pd-line,#2D3348)}html[data-theme="dark"] .ppd-pdf{background:#3A2614;border-color:#5A3A1E;color:#FDBA74}',
    'html[data-theme="dark"] .ppd-tx b{color:var(--pd-text,#E8EAF0)}html[data-theme="dark"] .ppd-tx small,html[data-theme="dark"] .ppd-empty{color:var(--pd-mute,#9AA5B5)}',
    'html[data-theme="dark"] .ppd-row{border-color:var(--pd-line,#2D3348)}',
    'html[data-theme="dark"] #pph{background:rgba(0,0,0,.55)}',
    'html[data-theme="dark"] .pph-in{background:var(--pd-panel,#161B2B)!important;color:var(--pd-text,#E8EAF0)}',
    'html[data-theme="dark"] .pph-card{background:var(--pd-card,#1E2438)!important;border-color:var(--pd-line,#2D3348)!important}',
    'html[data-theme="dark"] .pph-card h3,html[data-theme="dark"] .pph-gt small,html[data-theme="dark"] .pph-gt .ar{color:var(--pd-mute,#9AA5B5)!important}',
    'html[data-theme="dark"] .pph-tile,html[data-theme="dark"] .pph-gt,html[data-theme="dark"] .pph-it.big{background:var(--pd-raised,#252D42)!important;border-color:var(--pd-line,#2D3348)!important;color:var(--pd-text,#E8EAF0)!important}',
    'html[data-theme="dark"] .pph-it{color:var(--pd-text,#E8EAF0)!important}html[data-theme="dark"] .pph-it:hover{background:var(--pd-raised,#252D42)!important}',
    'html[data-theme="dark"] .pph-it *:not(svg):not(path),html[data-theme="dark"] .pph-tile *:not(svg):not(path),html[data-theme="dark"] .pph-gt b{color:inherit!important}',
    'html[data-theme="dark"] .pph-it .ppl-badge{color:#3A2A00!important;background:#FFC857!important}',
    'html[data-theme="dark"] .pph-gt .ic{background:#1B2B47!important;color:#A9C3FF!important}',
    'html[data-theme="dark"] .pph-x,html[data-theme="dark"] .pph-back{background:var(--pd-raised,#252D42)!important;border-color:var(--pd-line,#2D3348)!important;color:var(--pd-text,#E8EAF0)!important}',
    'html[data-theme="dark"] .pph-hd h2{color:var(--pd-text,#E8EAF0)}',
    'html[data-theme="dark"] .pph-foot .pph-it{background:#3A1E22!important;border-color:#5A2A30!important;color:#FF8A80!important}',
    'html[data-theme="dark"] .ppf-lex{background:linear-gradient(135deg,#2A3F73,#1E2F5C)}'
  ].join('\n');
  D.head.appendChild(css);

  /* ───────────── Statusleiste im Dunkelmodus ───────────── */
  function syncThemeColor() {
    var dark = H.getAttribute('data-theme') === 'dark';
    var c = dark ? '#111622' : '#EEF2FB';
    var metas = D.querySelectorAll('meta[name="theme-color"]');
    if (!metas.length) { var m = D.createElement('meta'); m.name = 'theme-color'; D.head.appendChild(m); metas = [m]; }
    [].forEach.call(metas, function (m) { m.setAttribute('content', c); });
    H.style.backgroundColor = c === '#111622' ? '#111622' : '';
  }
  syncThemeColor();
  try { new MutationObserver(syncThemeColor).observe(H, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) {}

  /* ───────────── Fenster erkennen ───────────── */
  var SEL = '[id$="overlay"],[id$="-ov"],[id$="Overlay"],[role="dialog"],[class*="overlay"],.modal-overlay,#pph,#ppst,#pps,#dc-sheet,#pp-printdlg,#ppd-view';
  function covers(el) {
    if (!el || el.nodeType !== 1 || el.id === 'ppf-tback') return false;
    var cs = getComputedStyle(el);
    if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    if (cs.pointerEvents === 'none') return false;
    var bg = cs.backgroundColor.match(/[\d.]+/g), alpha = bg ? (bg.length > 3 ? parseFloat(bg[3]) : 1) : 0;
    if (alpha < 0.03 && cs.backdropFilter === 'none' && !el.querySelector('.modal,[role="dialog"],.prx-box')) return false;
    var r = el.getBoundingClientRect();
    return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.7;
  }
  function openOverlays() {
    var set = [], seen = new Set();
    [].slice.call(D.body.children).concat([].slice.call(D.querySelectorAll(SEL))).forEach(function (el) {
      if (seen.has(el)) return; seen.add(el);
      if (/^(SCRIPT|STYLE|NAV|HEADER)$/.test(el.tagName) || el.id === 'main' || el.classList.contains('topbar')) return;
      if (covers(el)) set.push(el);
    });
    // innerste zuerst entfernen (Fenster in Fenstern), oberstes = höchster z-index, dann spätestes im DOM
    set.sort(function (a, b) {
      var za = parseInt(getComputedStyle(a).zIndex, 10) || 0, zb = parseInt(getComputedStyle(b).zIndex, 10) || 0;
      if (za !== zb) return za - zb;
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    return set;
  }

  /* ───────────── Hintergrund festhalten ───────────── */
  var lockedY = null;
  function lock(on) {
    if (on && lockedY === null) {
      lockedY = window.scrollY || 0;
      D.body.style.top = -lockedY + 'px';
      H.classList.add('ppf-lock');
    } else if (!on && lockedY !== null) {
      var y = lockedY; lockedY = null;
      H.classList.remove('ppf-lock'); D.body.style.top = '';
      window.scrollTo(0, y);
    }
  }

  /* ───────────── Wohin führt „Zurück“? ───────────── */
  var fromHub = new WeakMap();      // Fenster → Menü-Gruppe, aus der es geöffnet wurde
  var pageFromHub = {};             // Seite  → Menü-Gruppe
  var pageHist = [];                // vorherige Seiten
  var curPage = 'start', goingBack = false, pendingHub = null;

  function hubTitle() {
    var hd = D.querySelector('#pph .pph-hd h2');
    if (!hd || !D.querySelector('#pph .pph-hd .pph-back')) return '';   // Hauptmenü
    return hd.textContent.replace(/^‹/, '').trim();
  }
  function reopenHub(title) {
    if (!window.ppHubOpen) return;
    ppHubOpen();
    if (title) {
      var t = [].filter.call(D.querySelectorAll('#pph .pph-gt'), function (b) { var x = b.querySelector('b'); return x && x.textContent.trim() === title; })[0];
      if (t) t.click();
    }
  }
  function closeOverlay(el) {
    if (el.id === 'pph') { if (window.ppHubClose) ppHubClose(); return; }
    if (el.id === 'ppd-view') { if (window.ppDocViewClose) ppDocViewClose(); return; }
    var btn = el.querySelector('.modal-close,.pph-x,.pda-x,.pps-x,.tk-x,.tn-x,[data-close],[aria-label="Schließen"],[aria-label="schließen"],[aria-label="Close"],[title="Schließen"]');
    if (!btn) btn = [].filter.call(el.querySelectorAll('button,a'), function (b) {
      if (b.classList.contains('ppf-back')) return false;
      var t = (b.textContent || '').trim();
      return /^(×|✕|✖|x|X|Schließen|Abbrechen|Fertig|Zurück)$/.test(t) || /schließen/i.test(b.getAttribute('aria-label') || '');
    })[0];
    if (btn) { btn.click(); }
    if (covers(el)) { el.classList.remove('show', 'open', 'on', 'active'); if (covers(el)) el.style.display = 'none'; }
    D.body.style.overflow = '';
  }
  function back() {
    var ovs = openOverlays();
    if (ovs.length) {
      var top = ovs[ovs.length - 1], hub = fromHub.get(top);
      closeOverlay(top);
      if (hub !== undefined && top.id !== 'pph') setTimeout(function () { reopenHub(hub); }, 30);
      setTimeout(refresh, 60);
      return;
    }
    pageBack();
  }
  function pageBack() {
    var hub = pageFromHub[curPage];
    var prev = pageHist.length ? pageHist.pop() : 'start';
    goingBack = true;
    try { showPage(prev); } catch (e) {}
    goingBack = false;
    if (hub !== undefined) { delete pageFromHub[curPage === prev ? '' : prev]; setTimeout(function () { reopenHub(hub); }, 30); }
    setTimeout(refresh, 60);
  }
  window.ppBack = back;

  /* ───────────── Zurück-Pfeile einsetzen ───────────── */
  function headerOf(el) {
    var cand = el.querySelector('.modal-header,.pph-hd,.pda-top,.ppst-top,.pps-top,.prx-h,.tk-hd,.tn-hd,.ppr-hd,.rzk-hd,header,[class$="-hd"],[class*="-hd "],[class$="-h"],[class$="-head"],[class$="header"]');
    if (!cand) return null;
    var r = cand.getBoundingClientRect(); if (r.height === 0 || r.top > innerHeight * 0.5) return null;
    return cand;
  }
  function addBack(el) {
    if (el.id === 'ppd-view') return;            // hat schon einen Zurück-Knopf
    if (el.querySelector('.pph-back') ) { var f0 = el.querySelector(':scope > .ppf-back'); if (f0) f0.remove(); var o0 = el.querySelector('.ppf-back'); if (o0) o0.remove(); return; }
    if (el.querySelector('.ppf-back')) return;
    var b = D.createElement('button'); b.type = 'button'; b.className = 'ppf-back'; b.setAttribute('aria-label', 'Zurück'); b.title = 'Zurück'; b.innerHTML = BACK;
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); back(); });
    var hd = headerOf(el);
    if (hd) {
      var cs = getComputedStyle(hd);
      if (cs.display !== 'flex' && cs.display !== 'inline-flex') { hd.style.display = 'flex'; hd.style.alignItems = 'center'; hd.style.gap = hd.style.gap || '8px'; }
      var tgt = hd.querySelector('.pda-top') || hd;
      if (hd.id === 'pda-hero' || hd.classList.contains('pda-top')) tgt = hd;
      var first = tgt.firstElementChild;
      if (hd.classList.contains('pph-hd')) { var h2 = hd.querySelector('h2'); if (h2) { h2.insertBefore(b, h2.firstChild); return; } }
      tgt.insertBefore(b, first);
    } else {
      b.classList.add('ppf-float'); el.appendChild(b);
    }
  }

  // Zurück-Pfeil in der Kopfzeile der Seiten (Rechnungsverwaltung, Übungen, …)
  function topBack() {
    var b = D.getElementById('ppf-tback'); if (b) return b;
    var left = D.querySelector('.topbar .topbar-left'); if (!left) return null;
    b = D.createElement('button'); b.type = 'button'; b.id = 'ppf-tback'; b.className = 'ppf-back'; b.setAttribute('aria-label', 'Zurück'); b.title = 'Zurück'; b.innerHTML = BACK;
    b.addEventListener('click', function (e) { e.preventDefault(); pageBack(); });
    left.insertBefore(b, left.firstChild);
    return b;
  }

  var raf = 0;
  function refresh() {
    raf = 0;
    var ovs = openOverlays();
    lock(ovs.length > 0);
    ovs.forEach(function (el) { if (el.style.overscrollBehavior !== 'contain') el.style.overscrollBehavior = 'contain'; addBack(el); });
    // Patientenakte: Pfeil neu setzen, wenn der Kopf neu gezeichnet wurde
    var tb = topBack();
    if (tb) tb.classList.toggle('on', curPage !== 'start');
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(refresh); }
  try { new MutationObserver(schedule).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] }); } catch (e) {}
  window.addEventListener('resize', schedule);

  // Woher kam ein Fenster / eine Seite? (Klick im Menü merken)
  D.addEventListener('click', function (e) {
    var it = e.target.closest && e.target.closest('#pph .pph-it,#pph .pph-tile');
    if (!it) return;
    var title = hubTitle(), before = openOverlays().filter(function (o) { return o.id !== 'pph'; });
    pendingHub = title;
    setTimeout(function () {
      var now = openOverlays().filter(function (o) { return o.id !== 'pph' && before.indexOf(o) < 0; });
      if (now.length) fromHub.set(now[now.length - 1], title);
      else if (curPage !== 'start') pageFromHub[curPage] = title;
      pendingHub = null; schedule();
    }, 350);
  }, true);

  /* ───────────── Seitenwechsel merken + Rechnungen → Lexware ───────────── */
  function lex() { window.open(LEX, '_blank', 'noopener'); }
  window.ppLexware = lex;
  function wrapNav() {
    var sp = window.showPage;
    if (typeof sp !== 'function' || sp.__ppf) return;
    var w = function (id) {
      if (id === 'rechnungen') { lex(); try { closeDropdown(); } catch (e) {} return; }
      var from = curPage;
      var r = sp.apply(this, arguments);
      var act = D.querySelector('.page.active'); var now = act ? act.id.replace(/^page-/, '') : id;
      if (!goingBack && now !== from) { pageHist.push(from); if (pageHist.length > 30) pageHist.shift(); if (pendingHub === null) delete pageFromHub[now]; }
      if (now === 'start') { pageHist = []; pageFromHub = {}; }
      curPage = now; schedule();
      return r;
    };
    w.__ppf = true;
    window.showPage = w; try { showPage = w; } catch (e) {}
    ['openRechnungModal', 'createRechnungFromDetail'].forEach(function (n) { if (typeof window[n] === 'function') { window[n] = lex; } });
    var act = D.querySelector('.page.active'); if (act) curPage = act.id.replace(/^page-/, '');
  }

  // Patientenakte: Reiter „Rechnungen“ öffnet Lexware
  D.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.pda-tabs button[data-t="rech"]');
    if (t) { e.preventDefault(); e.stopPropagation(); lex(); }
  }, true);
  function lexCard() {
    var pane = D.querySelector('.pda-pane[data-pane="rech"]');
    if (!pane || pane.querySelector('.ppf-lex')) return;
    var c = D.createElement('div'); c.className = 'ppf-lex';
    c.innerHTML = '<b>Rechnungen in Lexware</b><p>Rechnungen schreibst und verwaltest du rechtssicher in Lexware – nicht in der App.</p><a href="' + LEX + '" target="_blank" rel="noopener">Lexware öffnen ' + EXT + '</a>';
    pane.insertBefore(c, pane.firstChild);
  }

  /* ───────────── Menü: Bewegungsanalyse ───────────── */
  function addAnalyseLink() {
    var dd = D.getElementById('main-dropdown'); if (!dd || D.getElementById('ppf-ba')) return;
    var firstGroup = dd.querySelector('.dd-group'); if (!firstGroup) return;
    var b = D.createElement('button'); b.className = 'dropdown-item'; b.id = 'ppf-ba'; b.type = 'button';
    b.setAttribute('onclick', "location.href='/bewegungsanalyse/'");
    b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>Bewegungs&shy;analyse';
    dd.insertBefore(b, firstGroup);
  }

  function init() {
    wrapNav(); lexCard(); addAnalyseLink(); refresh();
    // andere Module setzen showPage evtl. später neu → nochmal einhängen
    setTimeout(wrapNav, 800); setTimeout(wrapNav, 2500); setTimeout(lexCard, 1500);
  }
  if (D.readyState === 'complete') init(); else window.addEventListener('load', init);
  // Akte neu gezeichnet → Lexware-Karte sicherstellen
  (function hook() {
    if (typeof window.renderPatientDetail !== 'function') return setTimeout(hook, 400);
    var o = window.renderPatientDetail;
    window.renderPatientDetail = function () { var r = o.apply(this, arguments); try { lexCard(); schedule(); } catch (e) {} return r; };
    try { renderPatientDetail = window.renderPatientDetail; } catch (e) {}
  })();
})();
