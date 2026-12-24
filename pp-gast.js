// PhysioPro – Physio-App ohne Konto ansehen
// Frei: Seiten ansehen, Übungen, Übungsblatt als PDF, Wissen, 3D Anatomie, Sprache, Hell/Dunkel. Alles andere öffnet die Anmeldung.
(function () {
  'use strict';
  var an = false, auf = null, D = document;
  // Diese Seiten darf man ansehen (leer, ohne Funktion), alle übrigen brauchen ein Konto
  var SEITEN = 'start|dashboard|kalender|patienten|uebungen|wissen';
  var FREI = new RegExp("^\\s*(?:event\\.stopPropagation\\(\\);?)?\\s*(?:PPWissen\\.reset\\(\\);)?\\s*(?:showPage\\(['\"](?:" + SEITEN + ")['\"]\\)|toggleDropdown\\(|closeDropdown\\(|toggleTheme\\(|ddGroup\\(|gMenuToggle\\(|ppBlatt\\(|openUebungDetail\\(|closeUebungDetail\\(|ppUebSearchClear\\(|ppLangPick\\(|try\\{closeDropdown\\(\\)\\}catch\\(e\\)\\{\\}ppLangPick\\(|location\\.href='/anatomie/|window\\.open\\(['\"]https://(?:www\\.doccheck|www\\.kenhub|www\\.elster|www\\.google|calendar\\.google|mail\\.google|drive\\.google))");
  var BEREICH = '#pplg,#pp-langpick,#page-wissen,#pbl-ov,#gast-leiste,#ccov,.ppu-ov,#pp-inst';
  var AKTIV = 'a,button,input,select,textarea,label,summary,[onclick],[role=button],[role=tab],[contenteditable=true],[draggable=true]';
  function frei(t) {
    if (!t || !t.closest) return true;
    if (t.closest(BEREICH)) return true;
    if (t.closest('#uebung-search,#uebung-cat-filter,.ppc-chips,.uc-chips')) return true;
    var o = t.closest('[onclick]'), q = t.closest(AKTIV);
    if (t.closest('#pph') && !o) return true; // Menü selbst: Gruppen, Zurück, Schließen
    if (t.closest('#page-uebungen') && !o) return true; // Suche, Filter
    if (t.closest('#uebung-detail-overlay')) { if (!q || q.id === 'uebung-detail-overlay') return true; if (q.matches('.modal-close') || /ppf-back|ppf-b/.test(q.className)) return true; return false; }
    if (t.closest('#page-dashboard')) return false; // Kalender: nur ansehen
    if (o) return FREI.test(o.getAttribute('onclick') || '');
    if (q) { if (q.matches('a[href^="/"],a[href^="#"]')) return true; return /ppf-|pph-|ppx-/.test(q.className || '') || !!q.closest('.ppf-back'); }
    return true;
  }
  function halt(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  window.addEventListener('click', function (e) {
    if (!an || (!e.isTrusted && !(e.target.closest && e.target.closest('.dropdown-item')))) return;
    if (frei(e.target)) return; halt(e); if (auf) auf('signup');
  }, true);
  // Ziehen, Doppelklick und Tippen außerhalb der freien Bereiche ohne Wirkung
  ['pointerdown', 'mousedown', 'touchstart', 'dblclick', 'contextmenu', 'dragstart'].forEach(function (n) {
    window.addEventListener(n, function (e) { if (an && e.target.closest && e.target.closest('#page-dashboard')) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  });
  ['submit', 'change', 'drop'].forEach(function (n) { window.addEventListener(n, function (e) { if (an && !frei(e.target)) halt(e); }, true); });
  D.addEventListener('focusin', function (e) { if (an && e.target.matches && e.target.matches('input,textarea,select,[contenteditable=true]') && !frei(e.target)) e.target.blur(); }, true);

  function eigeneDaten() { // auf diesem Gerät hat schon jemand gearbeitet: nicht als Gast zeigen
    try { if (localStorage.getItem('physio_owner_uid')) return true; return ['patienten', 'termine', 'rechnungen', 'protokolle'].some(function (k) { var v = (localStorage.getItem('physio_' + k) || '').trim(); return v && v !== '[]' && v !== '{}' && v !== 'null'; }); } catch (e) { return false; }
  }
  function bibliothek() {
    var L = [], da = {}; DEFAULT_UEBUNGEN.concat(STANDARD_BIBLIOTHEK).forEach(function (u, i) { var k = u.name.trim().toLowerCase(); if (da[k]) return; da[k] = 1; L.push(Object.assign({}, u, { id: 'g' + i, foto: '' })); });
    uebungen = L; try { initUebungen = function () {}; renderUebungen(); } catch (e) {}
    fetch('/wissen/fotos.json').then(function (r) { return r.json(); }).then(function (d) { L.forEach(function (u) { if (d.fotos[u.name]) u.foto = d.basis + d.fotos[u.name]; }); if (an) renderUebungen(); }).catch(function () {});
  }
  function leiste() {
    if (D.getElementById('gast-leiste')) return;
    var e = D.createElement('div'); e.id = 'gast-leiste';
    e.innerHTML = '<span><b>Du siehst dich ohne Konto um.</b> <small>Mit Konto finden dich Patienten und du nutzt Kalender, Patienten, Chat und alles andere.</small></span><span class="gl-b"><button type="button" class="btn btn-outline btn-sm" data-g="login">Anmelden</button><button type="button" class="btn btn-primary btn-sm" data-g="signup">Konto erstellen</button></span>' +
      '<span class="gl-w"><button type="button" data-g="rolle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg><span>Rolle wechseln</span></button><button type="button" data-g="sprache" data-notr="1" aria-label="Sprache · Language"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg><span>' + (window.ppLang ? ppLang.names[ppLang.lang] : 'Deutsch') + '</span></button></span>';
    e.addEventListener('click', function (x) { var b = x.target.closest('[data-g]'), g = b && b.getAttribute('data-g'); if (!g) return; if (g === 'sprache') ppLangPick(); else if (g === 'rolle') { try { localStorage.removeItem('pp_role'); } catch (y) {} location.href = '/app/?rolle=1'; } else if (auf) auf(g); });
    var m = D.querySelector('.page.active'); if (m && m.parentNode) m.parentNode.insertBefore(e, m.parentNode.firstElementChild); else D.body.appendChild(e);
  }
  var st = D.createElement('style');
  st.textContent = '#gast-leiste{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;background:var(--white,#fff);border:1px solid var(--border,#E1E7F2);border-radius:16px;padding:12px 16px;margin:0 0 14px;font-size:.92rem;line-height:1.4}#gast-leiste>span:first-child{flex:1;min-width:220px}#gast-leiste small{color:var(--muted,#5B6B82);font-size:.85rem}#gast-leiste .gl-b{display:flex;gap:8px;flex-wrap:wrap}#gast-leiste .btn{min-height:42px}#gast-leiste .gl-w{display:flex;gap:4px 8px;flex-wrap:wrap;width:100%;border-top:1px solid var(--border,#E1E7F2);padding-top:8px}#gast-leiste .gl-w button{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:4px 10px;border:0;border-radius:12px;background:none;color:var(--primary,#2459E6);font:inherit;font-weight:700;cursor:pointer}#gast-leiste .gl-w button:hover{background:var(--primary-light,#EEF3FF)}#gast-leiste .gl-w svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}[dir=rtl] #gast-leiste .gl-w button:first-child svg{transform:scaleX(-1)}' +
    'html.pp-gast #sync-badge,html.pp-gast #pp-start-extra,html.pp-gast .uebung-card [onclick^="editUebung"],html.pp-gast .uebung-card [onclick^="deleteUebung"],html.pp-gast [onclick*="ppLogout"],html.pp-gast #ppc-bub{display:none!important}html.pp-zu,html.pp-zu body{background:#EEF3FF!important}html.pp-zu[data-theme=dark],html.pp-zu[data-theme=dark] body{background:#12161F!important}html.pp-zu body>*:not(#pplg):not(#pp-langpick):not(script):not(style){visibility:hidden!important}';
  D.head.appendChild(st);
  window.ppGast = {
    an: function () { return an; }, eigeneDaten: eigeneDaten,
    start: function (oeffnen) { if (an) return; an = true; auf = oeffnen; D.documentElement.classList.add('pp-gast'); D.documentElement.classList.remove('pp-pre', 'pp-zu'); bibliothek(); leiste(); },
    // Einstellungen dürfen Gäste behalten, Praxisdaten werden ohne Konto nicht gespeichert
    sperrt: function (k) { return an && typeof k === 'string' && k.indexOf('physio_') === 0 && !/^physio_(theme|uilang)$/.test(k); }
  };
})();
