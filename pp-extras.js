// PhysioPro – Extras für die Physio-App
// • Route zum Hausbesuch: öffnet direkt die Navi-App des Handys mit der Adresse
// • Mein QR-Code: Patient:in scannt → kommt in die App, registriert sich und landet bei dir
// • Patientendaten direkt aus dem Termin öffnen und bearbeiten
(function () {
  'use strict';
  var D = document;
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(p, s) { return '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = { nav: '<path d="M3 11l19-9-9 19-2-8z"/>', qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17 20h4M20 17v4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    share: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>', dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/>', link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    folder: '<path d="M4 5h6l2 2h8v12H4z"/>', pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', add: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/>', tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>', check: '<path d="M5 12l5 5L20 7"/>' };

  var css = D.createElement('style');
  css.textContent = [
    '.ppx-ov{position:fixed;inset:0;z-index:100050;background:rgba(11,25,55,.55);display:flex;align-items:flex-end;justify-content:center;overscroll-behavior:contain}',
    '.ppx-m{background:var(--white,#fff);color:var(--text,#142A45);width:100%;max-width:440px;max-height:94vh;overflow:auto;border-radius:28px 28px 0 0;padding:20px 20px calc(22px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;gap:12px}',
    '@media(min-width:620px){.ppx-ov{align-items:center}.ppx-m{border-radius:28px}}',
    '.ppx-h{display:flex;align-items:center;gap:10px}.ppx-h b{flex:1;font-size:1.2rem;font-weight:800}.ppx-x{width:42px;height:42px;border-radius:14px;border:1px solid var(--border,#DDE1E7);background:var(--white,#fff);color:inherit;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}',
    '.ppx-p{margin:0;color:var(--muted,#4A5363);font-size:.92rem;line-height:1.45}',
    '.ppx-qr{align-self:center;background:#fff;border-radius:26px;padding:18px;box-shadow:0 14px 34px rgba(31,64,140,.16);width:min(280px,74vw)}.ppx-qr svg{display:block;width:100%;height:auto}',
    '.ppx-nm{text-align:center;font-weight:800;font-size:1.05rem}.ppx-nm small{display:block;color:var(--muted,#4A5363);font-weight:600;font-size:.85rem;margin-top:2px}',
    '.ppx-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ppx-b{min-height:50px;border-radius:16px;border:1.5px solid var(--border,#DDE1E7);background:var(--white,#fff);color:inherit;font:inherit;font-size:.92rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;padding:0 12px}.ppx-b.pri{border:0;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff}.ppx-b.wide{grid-column:1/-1}',
    '.ppx-note{background:#FFF4E0;color:#7A4100;border-radius:14px;padding:10px 12px;font-size:.86rem;line-height:1.45}',
    '.ppx-o{display:flex;align-items:center;gap:12px;min-height:54px;border-radius:16px;border:1.5px solid var(--border,#DDE1E7);background:var(--white,#fff);color:inherit;font:inherit;font-weight:700;padding:0 16px;cursor:pointer;text-align:left}.ppx-o span{flex:1}.ppx-o.on{border-color:#2F66F0;background:#EEF4FF;color:#2459E6}',
    // Schnellzugriff im Termin
    '#tk-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-width:640px;margin:0 auto 16px}#tk-quick:empty{display:none}',
    '#tk-quick button,#tk-quick a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:6px 10px;border-radius:14px;border:1.5px solid var(--border,#DDE1E7);background:var(--white,#fff);color:var(--navy,#1B2230);font:inherit;font-size:.88rem;font-weight:800;cursor:pointer;text-decoration:none;text-align:center;line-height:1.2}',
    '#tk-quick svg{flex:none;color:#2F66F0}#tk-quick .rt{grid-column:1/-1;border:0;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;min-height:54px;font-size:1rem;box-shadow:0 10px 22px rgba(47,102,240,.28)}#tk-quick .rt svg{color:#fff}#tk-quick .rt small{display:block;font-weight:600;font-size:.78rem;opacity:.9;margin-top:2px}#tk-quick .rt.no{background:#FFF4E0;color:#7A4100;box-shadow:none}#tk-quick .rt.no svg{color:#7A4100}',
    '#quick-modal.in-tk .qm-akte{display:none!important}.db-qa .ppx-qa{grid-column:1/-1}',
    '#tk-quick .na{grid-column:1/-1;min-height:32px;border:0;background:none;color:var(--muted,#4A5363);font-size:.8rem;font-weight:700;padding:0}#tk-quick .full{grid-column:1/-1}',
    'html[data-theme="dark"] .ppx-m{background:var(--pd-panel,#161B2B);color:var(--pd-text,#E8EAF0)}html[data-theme="dark"] .ppx-b:not(.pri),html[data-theme="dark"] .ppx-x,html[data-theme="dark"] .ppx-o,html[data-theme="dark"] #tk-quick button:not(.rt),html[data-theme="dark"] #tk-quick a{background:var(--pd-card,#1E2438);border-color:var(--pd-line,#2D3348);color:var(--pd-text,#E8EAF0)}html[data-theme="dark"] .ppx-o.on{background:#1B2B47;color:#A9C3FF}html[data-theme="dark"] #tk-quick .na{background:none!important}html[data-theme="dark"] .ppx-note,html[data-theme="dark"] #tk-quick .rt.no{background:#3A2C10;color:#FDBA74}'
  ].join('\n');
  D.head.appendChild(css);

  function modal(title, body) {
    var o = D.createElement('div'); o.className = 'ppx-ov';
    o.innerHTML = '<div class="ppx-m" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="ppx-h"><b>' + esc(title) + '</b><button type="button" class="ppx-x" aria-label="Schließen">' + ic(IC.x) + '</button></div>' + body + '</div>';
    o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('.ppx-x')) o.remove(); });
    D.body.appendChild(o); return o;
  }

  /* ───────────── Route ───────────── */
  var UA = navigator.userAgent, IOS = /iphone|ipad|ipod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /android/i.test(UA);
  function navPref() { try { return localStorage.getItem('pp_nav') || 'auto'; } catch (e) { return 'auto'; } }
  // Adresse: am Termin → aus der Online-Buchung (Notiz) → aus der Patientenakte
  window.ppTerminAdresse = function (t) {
    if (!t) return '';
    if (t.adresse) return String(t.adresse).trim();
    var m = String(t.notizen || '').match(/Adresse:\s*([^·\n]+)/); if (m && m[1].trim()) return m[1].trim();
    var i = -1; try { i = msgPatientByName(t.patient); } catch (e) {}
    return i >= 0 ? window.ppPatAdresse(patienten[i]) : '';
  };
  window.ppPatAdresse = function (p) { if (!p || !p.strasse || !(p.plz || p.ort)) return ''; return [p.strasse, [p.plz, p.ort].filter(Boolean).join(' ')].filter(Boolean).join(', '); };
  window.ppRouteUrl = function (adr, app) {
    var q = encodeURIComponent(adr); app = app || navPref();
    if (app === 'waze') return 'https://waze.com/ul?q=' + q + '&navigate=yes';
    if (app === 'apple' || (app === 'auto' && IOS)) return IOS ? 'maps://?daddr=' + q + '&dirflg=d' : 'https://maps.apple.com/?daddr=' + q + '&dirflg=d';
    if (app === 'auto' && AND) return 'google.navigation:q=' + q + '&mode=d';
    return 'https://www.google.com/maps/dir/?api=1&destination=' + q + '&travelmode=driving&dir_action=navigate';
  };
  window.ppRoute = function (adr) {
    if (!adr) return;
    var u = window.ppRouteUrl(adr);
    if (/^https:/.test(u)) { var w = window.open(u, '_blank', 'noopener'); return w; }
    // Navi-App des Handys öffnen; meldet sich keine, geht es im Browser mit Google Maps weiter
    var gone = false, hid = function () { if (D.visibilityState === 'hidden') gone = true; };
    D.addEventListener('visibilitychange', hid); window.addEventListener('blur', function () { gone = true; }, { once: true });
    location.href = u;
    setTimeout(function () { D.removeEventListener('visibilitychange', hid); if (!gone && D.visibilityState === 'visible') location.href = window.ppRouteUrl(adr, 'google'); }, 2200);
  };
  window.ppNavPick = function () {
    var cur = navPref(), L = [['auto', 'Standard des Handys'], ['google', 'Google Maps'], ['waze', 'Waze']]; if (IOS) L.splice(2, 0, ['apple', 'Apple Karten']);
    var o = modal('Navi-App', '<p class="ppx-p">Mit welcher App soll die Route starten? Deine Wahl gilt auf diesem Gerät.</p>' + L.map(function (x) { return '<button type="button" class="ppx-o' + (x[0] === cur ? ' on' : '') + '" data-n="' + x[0] + '"><span>' + x[1] + '</span>' + (x[0] === cur ? ic(IC.check) : '') + '</button>'; }).join(''));
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (!b) return; try { localStorage.setItem('pp_nav', b.getAttribute('data-n')); } catch (x) {} o.remove(); });
  };

  /* ───────────── Termin: Akte, Daten bearbeiten, Route ───────────── */
  var backTo = null;
  function el(id) { return D.getElementById(id); }
  function curT() { try { return typeof editTerminIdx !== 'undefined' && editTerminIdx != null ? termine[editTerminIdx] : null; } catch (e) { return null; } }
  function patI() { try { return msgPatientByName((el('qm-patient') || {}).value || ''); } catch (e) { return -1; } }
  window.ppTkQuick = function () {
    var mid = el('tk-mid'), qm = el('quick-modal'); if (!mid || !qm || qm.parentNode !== mid) return;
    var b = el('tk-quick'); if (!b) { b = D.createElement('div'); b.id = 'tk-quick'; b.addEventListener('click', onQuick); }
    if (b.parentNode !== mid || b.nextSibling !== qm) mid.insertBefore(b, qm);
    var t = curT(), name = ((el('qm-patient') || {}).value || '').trim(), i = patI(), p = i >= 0 ? patienten[i] : null, h = '';
    if (!t || !name) { b.innerHTML = ''; return; }
    var haus = el('qm-haus') ? el('qm-haus').checked : !!t.hausbesuch;
    if (haus) {
      var adr = window.ppTerminAdresse(t);
      h += adr ? '<button type="button" class="rt" data-q="route">' + ic(IC.nav, 22) + '<span>Route starten<small data-notr="1">' + esc(adr) + '</small></span></button><button type="button" class="na" data-q="navi">Navi-App ändern</button>'
        : '<button type="button" class="rt no" data-q="edit">' + ic(IC.nav, 22) + '<span>Für die Route fehlt die Adresse<small>Jetzt eintragen</small></span></button>';
    }
    if (p) h += '<button type="button" data-q="akte">' + ic(IC.folder) + 'Akte öffnen</button><button type="button" data-q="edit">' + ic(IC.pen) + 'Daten bearbeiten</button>';
    else h += '<button type="button" class="full" data-q="new">' + ic(IC.add) + 'Als Patient:in anlegen</button>';
    b.innerHTML = h;
  };
  function onQuick(e) {
    var b = e.target.closest('[data-q]'); if (!b) return; var a = b.getAttribute('data-q'), t = curT(), i = patI();
    if (a === 'route') window.ppRoute(window.ppTerminAdresse(t));
    else if (a === 'navi') window.ppNavPick();
    else if (a === 'akte') { if (window.qmOpenAkte) qmOpenAkte(); }
    else if (a === 'edit') { if (i >= 0) editFrom(t, i); else newFrom(t); }
    else if (a === 'new') newFrom(t);
  }
  function editFrom(t, i) { var id = t && t.id, old = patName(patienten[i]); closeQuickModal(); openEditPatient(i); backTo = { id: id, old: old, i: i }; }
  function patName(p) { return ((p && p.vorname || '') + ' ' + (p && p.nachname || '')).trim(); }
  function newFrom(t) {
    var nm = String(t.patient || '').trim().split(/\s+/), n = String(t.notizen || ''), tel = (n.match(/Tel:\s*([+\d][\d\s\/()-]{5,})/) || [])[1], em = (n.match(/[^\s·]+@[^\s·]+\.[^\s·]+/) || [])[0], adr = window.ppTerminAdresse(t).match(/^(.+?),\s*(\d{2}-\d{3}|\d{4,7}(?:-\d{4})?|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})\s+(.+)$/i);
    closeQuickModal(); openPatientModal();
    backTo = { id: t.id, old: String(t.patient || '').trim(), i: -1, n: patienten.length };
    setTimeout(function () {
      var set = function (id, v) { var e = el(id); if (e && v) e.value = v; };
      set('pm-vorname', nm.length > 1 ? nm.slice(0, -1).join(' ') : nm[0]); set('pm-nachname', nm.length > 1 ? nm[nm.length - 1] : ''); set('pm-telefon', tel && tel.trim()); set('pm-email', em);
      if (adr) { set('pm-strasse', adr[1]); set('pm-plz', adr[2]); set('pm-ort', adr[3].trim()); }
      if (el('pm-haus')) el('pm-haus').checked = !!t.hausbesuch;
    }, 30);
  }
  window.ppEditFromTermin = function () { var t = curT(), i = patI(); if (i >= 0) editFrom(t, i); else if (t) newFrom(t); };
  // Nach dem Speichern: Termine und App-Verbindung auf den neuen Namen umstellen und zurück zum Termin
  function returnTo(saved) {
    var b = backTo; backTo = null; if (!b) return;
    if (saved) {
      var p = b.i >= 0 ? patienten[b.i] : patienten[patienten.length - 1], nn = patName(p);
      if (nn && b.old && nn !== b.old) {
        var ch = false; termine.forEach(function (t) { if (t && String(t.patient || '').trim() === b.old) { t.patient = nn; ch = true; } });
        if (ch) DB.set('termine', termine);
        if (window.PhysioSB) window.PhysioSB.from('pt_links').update({ patient_key: nn }).eq('patient_key', b.old).then(function () {}, function () {});
      }
    }
    var k = -1; termine.forEach(function (t, j) { if (t && t.id === b.id) k = j; });
    if (k >= 0) setTimeout(function () { openEditTermin(k); }, 60);
  }
  function wrap(name, fn) { (function go() { var f = window[name]; if (typeof f !== 'function') return setTimeout(go, 300); var w = fn(f); for (var k in f) w[k] = f[k]; window[name] = w; })(); }
  window.addEventListener('load', function () { setTimeout(function () {
    wrap('savePatient', function (f) { return function () { var r = f.apply(this, arguments); var o = el('patient-modal-overlay'); if (backTo && o && !o.classList.contains('show')) returnTo(true); return r; }; });
    wrap('closePatientModal', function (f) { return function () { var r = f.apply(this, arguments); var o = el('patient-modal-overlay'); if (backTo && o && !o.classList.contains('show')) returnTo(false); return r; }; });
  }, 1200); });
  ['openPatientModal', 'openEditPatient'].forEach(function (n) { wrap(n, function (f) { return function () { backTo = null; return f.apply(this, arguments); }; }); });
  wrap('openEditTermin', function (f) { return function () { var r = f.apply(this, arguments); try { window.ppTkQuick(); } catch (e) { console.warn(e); } return r; }; });
  wrap('openQuickModal', function (f) { return function () { var r = f.apply(this, arguments); var q = el('tk-quick'); if (q) q.innerHTML = ''; return r; }; });
  D.addEventListener('change', function (e) { if (e.target && (e.target.id === 'qm-haus' || e.target.id === 'qm-patient')) try { window.ppTkQuick(); } catch (x) {} });

  /* ───────────── Mein QR-Code ───────────── */
  function qrSvg(url) {
    var q = qrcode(0, 'Q'); q.addData(url); q.make(); var n = q.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return { n: n, d: d, svg: '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><rect width="' + n + '" height="' + n + '" fill="#fff"/><path d="' + d + '" fill="#0F1B3D"/></svg>' };
  }
  function lib() { return window.qrcode ? Promise.resolve() : new Promise(function (ok, no) { var s = D.createElement('script'); s.src = '/pp-qrlib.js?v=1'; s.onload = ok; s.onerror = no; D.head.appendChild(s); }); }
  function png(q, name, sub) {
    var W = 1080, H = 1350, c = D.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2F66F0'); gr.addColorStop(1, '#163A86'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; var F = '"Plus Jakarta Sans",Inter,Arial,sans-serif';
    g.font = '800 64px ' + F; g.fillText('PhysioPro', W / 2, 120);
    g.font = '700 44px ' + F; g.fillText('Scannen und registrieren', W / 2, 200);
    var S = 760, x0 = (W - S) / 2, y0 = 260; g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, S, S, 56); else g.rect(x0, y0, S, S); g.fill();
    var cell = Math.floor((S - 110) / q.n), off = Math.round((S - cell * q.n) / 2); g.fillStyle = '#0F1B3D';
    q.d.replace(/M(\d+) (\d+)h1v1h-1z/g, function (_, a, b) { g.fillRect(x0 + off + a * cell, y0 + off + b * cell, cell, cell); });
    g.fillStyle = '#fff'; var fs = 58; do { g.font = '800 ' + fs + 'px ' + F; fs -= 3; } while (g.measureText(name).width > W - 120 && fs > 26); g.fillText(name, W / 2, 1130);
    g.font = '600 38px ' + F; if (sub) g.fillText(sub, W / 2, 1190); g.font = '600 34px ' + F; g.fillText('Termine · Übungen · Chat', W / 2, 1265);
    return c;
  }
  window.ppQr = function () {
    var c = window.PhysioSB; if (!c) { alert('Bitte zuerst anmelden.'); return; }
    Promise.all([lib(), c.auth.getSession()]).then(function (r) {
      var ses = r[1] && r[1].data && r[1].data.session; if (!ses) { alert('Bitte zuerst anmelden.'); return; }
      var id = (window.ppPraxisOwner && ppPraxisOwner()) || ses.user.id, p = window.ppMyProfile ? ppMyProfile() : null, pr = {}; try { pr = getPraxisData() || {}; } catch (e) {}
      var url = 'https://physiopros.de/app/?physio=' + id, name = (p && p.name) || pr.name || (ses.user.user_metadata || {}).name || 'Deine Physiotherapie', sub = [p && p.title, p && p.city].filter(Boolean).join(' · ');
      var q = qrSvg(url), ok = p && p.status === 'approved';
      var o = modal('Mein QR-Code', (ok || id !== ses.user.id ? '' : '<div class="ppx-note">' + (p ? 'Dein Profil wird noch geprüft. Patient:innen können sich schon registrieren – dein Profil öffnet sich nach dem Scannen, sobald du freigegeben bist.' : 'Leg zuerst dein Profil an. Erst mit freigegebenem Profil landen Patient:innen nach dem Scannen direkt bei dir.') + '</div>') +
        '<div class="ppx-qr">' + q.svg + '</div><div class="ppx-nm" data-notr="1">' + esc(name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' +
        '<p class="ppx-p" style="text-align:center">Patient:in scannt den Code mit der Handykamera, erstellt ein Konto und kommt direkt zu deinem Profil.</p>' +
        '<div class="ppx-g"><button type="button" class="ppx-b pri wide" data-x="share">' + ic(IC.share) + 'Teilen</button><button type="button" class="ppx-b" data-x="save">' + ic(IC.dl) + 'Als Bild</button><button type="button" class="ppx-b" data-x="print">' + ic(IC.print) + 'Aushang drucken</button><button type="button" class="ppx-b wide" data-x="copy">' + ic(IC.link) + '<span>Link kopieren</span></button></div>');
      o.addEventListener('click', function (e) {
        var b = e.target.closest('[data-x]'); if (!b) return; var a = b.getAttribute('data-x');
        if (a === 'copy') { var done = function () { b.querySelector('span').textContent = 'Kopiert'; setTimeout(function () { b.querySelector('span').textContent = 'Link kopieren'; }, 1800); }; if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Link:', url); }); else prompt('Link:', url); return; }
        var cv = png(q, name, sub);
        if (a === 'save') { var l = D.createElement('a'); l.href = cv.toDataURL('image/png'); l.download = 'PhysioPro-QR-Code.png'; D.body.appendChild(l); l.click(); l.remove(); }
        else if (a === 'print') { var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>QR-Code</title><style>@page{size:A4;margin:14mm}body{margin:0;text-align:center}img{width:100%;max-height:265mm;object-fit:contain;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body><img src="' + cv.toDataURL('image/png') + '"></body></html>'; if (window.safePrint) safePrint(h); else { var w = window.open('', '_blank'); if (w) { w.document.write(h); w.document.close(); w.print(); } } }
        else if (a === 'share') {
          var txt = 'Registriere dich in der PhysioPro-App – Termine, Übungen und Chat mit ' + name + ':';
          if (navigator.share) navigator.share({ title: 'PhysioPro', text: txt, url: url }).catch(function () {}); else window.open('https://wa.me/?text=' + encodeURIComponent(txt + ' ' + url), '_blank', 'noopener');
        }
      });
    }, function () { alert('Der QR-Code konnte nicht geladen werden. Bitte Internetverbindung prüfen.'); });
  };
  // Im Menü und oben auf der Startseite
  function menu() {
    var set = el('dd-settings'); if (set && !el('ppx-qrm')) { var b = D.createElement('button'); b.type = 'button'; b.id = 'ppx-qrm'; b.className = 'dropdown-item'; b.setAttribute('onclick', 'ppQr();closeDropdown()'); b.innerHTML = ic(IC.qr, 15) + 'Mein QR-Code für Patienten'; set.insertBefore(b, set.firstChild); }
    if (set && !el('ppx-dsm')) { var d = D.createElement('button'); d.type = 'button'; d.id = 'ppx-dsm'; d.className = 'dropdown-item'; d.setAttribute('onclick', "closeDropdown();window.open('/datenschutz/#physio','_blank')"); d.innerHTML = ic('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>', 15) + 'Datenschutz: Wo liegen die Daten?'; set.appendChild(d); }
    var top = D.querySelector('.pph-top'), prof = el('pph-prof'); if (top && prof && !el('pph-qr')) { var q = D.createElement('button'); q.type = 'button'; q.id = 'pph-qr'; q.className = 'pph-gear'; q.title = 'Mein QR-Code'; q.setAttribute('aria-label', 'Mein QR-Code für Patienten'); q.innerHTML = ic(IC.qr, 20); q.onclick = window.ppQr; top.insertBefore(q, prof.nextSibling); }
    var qa = D.querySelector('.db-hero .db-qa'); if (qa && !qa.querySelector('.ppx-qa')) { var s = D.createElement('button'); s.type = 'button'; s.className = 'ppx-qa'; s.textContent = 'Mein QR-Code'; s.onclick = window.ppQr; qa.appendChild(s); }
  }
  menu(); setInterval(menu, 1200);
})();
