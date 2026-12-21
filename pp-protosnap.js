// PhysioPro – Protokoll vollständig sichern und wieder öffnen (alle Felder, ROM, MFT, Flags, Verlauf)
// Außerdem: dieselbe Protokoll-Seite eingebettet in der Studierenden-App (/?embed=student) – ein Protokoll für beide, immer gleich.
(function () {
  'use strict';
  var D = document, EMB = D.documentElement.classList.contains('pp-embed');
  var IGN = { 'diag-input': 1, 'verl-datum': 1, 'verl-rom': 1, 'verl-befund': 1 };
  // Offene Abschnitte liegen im Fenster #ppr-ov, daher beides durchsuchen
  function fields() { return [].filter.call(D.querySelectorAll('#page-protokoll input[id],#page-protokoll textarea[id],#page-protokoll select[id],#ppr-ov input[id],#ppr-ov textarea[id],#ppr-ov select[id]'), function (e) { return !IGN[e.id] && e.type !== 'file' && e.type !== 'button'; }); }
  function get() {
    var s = { v: 1, f: {}, flags: [], mft: [], diag: [], verl: [], ueb: [], mode: 'befund' };
    fields().forEach(function (e) { var v = e.type === 'checkbox' || e.type === 'radio' ? (e.checked ? '1' : '') : String(e.value || ''); if (v && v !== '–') s.f[e.id] = v; });
    [].forEach.call(D.querySelectorAll('.flag-item'), function (el) { var i = el.querySelector('input'); if (i && i.checked) s.flags.push(el.getAttribute('data-label') || el.textContent.trim()); });
    [].forEach.call(D.querySelectorAll('#mft-tbody tr'), function (tr) { var t = tr.querySelectorAll('input[type=text]'), o = tr.querySelectorAll('select'), g = tr.querySelector('[data-selected]'); s.mft.push([t[0] ? t[0].value : '', g ? g.getAttribute('data-grade') : '', o[0] ? o[0].value : '', o[1] ? o[1].value : '', t[1] ? t[1].value : '']); });
    try { s.diag = selectedDiagnosen.slice(); } catch (e) {}
    try { s.verl = JSON.parse(JSON.stringify(currentVerlauf || [])); } catch (e) {}
    try { s.ueb = JSON.parse(JSON.stringify(protoUebungen || [])); } catch (e) {}
    try { s.mode = protoMode || 'befund'; } catch (e) {}
    return s;
  }
  function set(s) {
    var oc = window.confirm; window.confirm = function () { return true; }; try { resetProtoForm(); } catch (e) {} finally { window.confirm = oc; }
    if (!s || !s.f) { tilesSoon(); return; }
    var r = D.getElementById('rom-region'); if (r && s.f['rom-region']) { r.value = s.f['rom-region']; try { renderROM(); } catch (e) {} }
    fields().forEach(function (e) { if (!(e.id in s.f)) return; if (e.type === 'checkbox' || e.type === 'radio') e.checked = s.f[e.id] === '1'; else e.value = s.f[e.id]; });
    var vas = D.getElementById('p-vas'); if (vas && s.f['p-vas']) try { updateVas(vas); } catch (e) {}
    [].forEach.call(D.querySelectorAll('.flag-item'), function (el) { if ((s.flags || []).indexOf(el.getAttribute('data-label') || el.textContent.trim()) < 0) return; var i = el.querySelector('input'); if (i && !i.checked) { var m = String(el.getAttribute('onclick') || '').match(/'(red|yellow)'/); if (m) toggleFlag(el, m[1]); else i.checked = true; } });
    (s.mft || []).forEach(function (m) { try { addMFTRow(''); var tr = D.querySelector('#mft-tbody tr:last-child'), t = tr.querySelectorAll('input[type=text]'), o = tr.querySelectorAll('select'); t[0].value = m[0] || ''; if (m[1] !== '') { var b = tr.querySelector('[data-grade="' + m[1] + '"]'); if (b) selectMFTGrade(b, b.getAttribute('data-mft-id'), +m[1]); } if (m[2]) o[0].value = m[2]; if (m[3]) o[1].value = m[3]; if (t[1]) t[1].value = m[4] || ''; } catch (e) {} });
    try { selectedDiagnosen = (s.diag || []).slice(); renderDiagTags(); } catch (e) {}
    try { currentVerlauf = (s.verl || []).slice(); renderVerlauf(); } catch (e) {}
    try { protoUebungen = (s.ueb || []).slice(); renderProtoUebungen(); } catch (e) {}
    try { setProtoMode(s.mode || 'befund'); } catch (e) {}
    tilesSoon();
  }
  function tilesSoon() { try { if (window.ppProtoTiles) ppProtoTiles(); } catch (e) {} setTimeout(function () { try { if (window.ppProtoTiles) ppProtoTiles(); } catch (e) {} }, 120); }
  // Wie viel wurde wirklich ausgefüllt? (Voreinstellungen zählen nicht)
  function count(s) { if (!s) return 0; var n = 0; Object.keys(s.f || {}).forEach(function (k) { if (/^(p-datum|p-vas|rom-region|p-therapeut)$/.test(k)) return; var e = D.getElementById(k); if (e && e.tagName === 'SELECT' && e.options[0] && e.options[0].value === s.f[k]) return; n++; }); return n + (s.flags || []).length + (s.mft || []).filter(function (m) { return m[0]; }).length + (s.diag || []).length + (s.verl || []).length + (s.ueb || []).length; }
  window.ppSnap = { get: get, set: set, count: count };

  if (!EMB) {
    // Physio-App: beim Speichern alles mitsichern, beim Laden alles wiederherstellen
    var hook = function (n, mk) { (function go() { var f = window[n]; if (typeof f !== 'function') return setTimeout(go, 400); var w = mk(f); for (var k in f) w[k] = f[k]; window[n] = w; })(); };
    hook('savePatientFromForm', function (f) { return function () {
      var snap = get(), L0 = (DB.get('protokolle') || []).length, P0 = patienten.length, r = f.apply(this, arguments), L = DB.get('protokolle') || [];
      if (L.length > L0) { L[L.length - 1].snap = snap; DB.set('protokolle', L); }
      // Dieselbe Person nicht jedes Mal neu anlegen
      if (patienten.length > P0) { var nm = function (p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim().toLowerCase(); }, last = patienten[patienten.length - 1]; if (patienten.slice(0, -1).some(function (p) { return nm(p) === nm(last); })) { patienten.pop(); DB.set('patienten', patienten); } }
      return r;
    }; });
    hook('loadProtoFromList', function (f) { return function (i) { var p = (DB.get('protokolle') || [])[i], r = f.apply(this, arguments); if (p && p.snap) set(p.snap); return r; }; });
    return;
  }

  // ── Eingebettet in der Studierenden-App ──
  var css = D.createElement('style');
  css.textContent = 'html.pp-embed,html.pp-embed body{background:transparent!important;overflow:hidden!important;height:auto!important;min-height:0!important}html.pp-embed body>*:not(#main):not(#ppr-ov):not(.modal-overlay):not(script):not(style){display:none!important}html.pp-embed .topbar,html.pp-embed .page:not(#page-protokoll),html.pp-embed [data-ppr="ki"],html.pp-embed #sync-badge,html.pp-embed #ppc-bub,html.pp-embed #botnav,html.pp-embed #loop-bnav{display:none!important}' +
    'html.pp-embed #main,html.pp-embed .content,html.pp-embed #page-protokoll{display:block!important;margin:0!important;padding:0!important;height:auto!important;min-height:0!important;max-width:none!important;overflow:visible!important;background:transparent!important}html.pp-embed #page-protokoll{padding:2px 2px 10px!important}html.pp-embed.pp-dlg body{min-height:640px!important}html.pp-embed #ppr-ov{position:absolute!important;inset:0 0 auto 0!important;min-height:100%;background:transparent!important;padding:0!important}html.pp-embed.pp-dlg #main{visibility:hidden}';
  D.head.appendChild(css);
  var ready = false, last = '', T = null;
  function pw() { try { return window.parent && window.parent.stEmbed; } catch (e) { return null; } }
  function size() { var o = D.getElementById('ppr-ov'), dlg = !!o; D.documentElement.classList.toggle('pp-dlg', dlg); var h = dlg ? Math.max(640, o.firstElementChild.scrollHeight + 10) : D.getElementById('page-protokoll').scrollHeight + 14; var p = pw(); if (p && h !== size.h) { size.h = h; p.height(h, dlg !== size.d && dlg); } if (p && dlg !== size.d && dlg) p.top(); size.d = dlg; }
  function changed() { if (!ready) return; var s = get(), j = JSON.stringify(s); if (j === last) return; last = j; var p = pw(); if (p) p.save(s, count(s)); }
  function put1(id, v) { if (id === 'p-diagnose') { try { selectedDiagnosen = String(v).split(/\s*[,;\n]\s*/).filter(Boolean); renderDiagTags(); } catch (x) {} return; } var e = D.getElementById(id); if (e) e.value = v; }
  function val1(id) { if (id === 'p-diagnose') { try { return selectedDiagnosen.length; } catch (x) { return 0; } } var e = D.getElementById(id); return e ? e.value : ''; }
  window.ppEmbed = {
    load: function (s, preset) { ready = false; set(s); Object.keys(preset || {}).forEach(function (k) { if (preset[k] && !val1(k)) put1(k, preset[k]); }); last = JSON.stringify(get()); ready = true; size(); },
    get: get, put: function (id, v) { put1(id, v); changed(); tilesSoon(); }, print: function () { exportBefundPDF(); }
  };
  window.savePatientFromForm = function () { changed(); var p = pw(); if (p) p.saved(); };
  window.alert = function (m) { var p = pw(); if (p) p.toast(String(m)); };
  D.addEventListener('input', function () { clearTimeout(T); T = setTimeout(changed, 400); }, true);
  D.addEventListener('change', function () { setTimeout(changed, 60); }, true);
  D.addEventListener('click', function () { setTimeout(changed, 150); setTimeout(size, 60); }, true);
  window.addEventListener('load', function () { setTimeout(function () {
    try { showPage('protokoll'); } catch (e) {}
    var b = D.querySelector('#page-protokoll button[onclick="savePatientFromForm()"]'); if (b) b.textContent = 'Speichern';
    var l = D.querySelector('label[for="p-vorname"]'); var v = D.getElementById('p-vorname'), n = D.getElementById('p-nachname'); if (v) v.placeholder = 'Kürzel'; if (n) n.placeholder = 'nur Initiale';
    setInterval(size, 400); var p = pw(); if (p) p.ready(window.ppEmbed);
  }, 500); });
})();
