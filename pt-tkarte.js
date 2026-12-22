/* PhysioPro – Terminkarte: großes Fenster für Termine (neu und bearbeiten).
   Links: Patient:in + Terminhistorie · Mitte: Formular (das bestehende Termin-Formular)
   Rechts: Terminstatus + Aktionen. Auf dem Handy untereinander, alles scrollbar. */
(function () {
  function el(id) { return document.getElementById(id); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function T() { try { return termine; } catch (e) { return []; } }
  function PAT() { try { return patienten; } catch (e) { return []; } }
  function pIdx(name) { try { return msgPatientByName(name); } catch (e) { return -1; } }
  var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], MO = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
  function fmt(d) { if (!d) return '–'; var x = new Date(d + 'T00:00:00'); if (isNaN(x)) return d; return WD[x.getDay()] + '., ' + x.getDate() + '. ' + MO[x.getMonth()] + ' ' + x.getFullYear(); }
  function age(g) { var b = new Date(g + 'T00:00:00'); if (isNaN(b)) return ''; var n = new Date(), a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; }
  function toast(msg) {
    var t = el('tk-toast'); if (!t) { t = document.createElement('div'); t.id = 'tk-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show'; clearTimeout(t._h); t._h = setTimeout(function () { t.className = ''; }, 3000);
  }

  // ── Grundgerüst ──
  var ov = document.createElement('div'); ov.id = 'tk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'tk-title');
  ov.innerHTML = '<div class="tk-card">' +
    '<header class="tk-head"><div class="tk-crumb"><span>Termin</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><b id="tk-title">Details zum Termin</b></div>' +
    '<button type="button" class="tk-x" id="tk-close"><span>Terminkarte schließen</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
    '<div class="tk-body"><aside class="tk-left" id="tk-left"></aside><div class="tk-main" id="tk-main"><section class="tk-mid" id="tk-mid"></section><aside class="tk-right" id="tk-right"></aside></div></div></div>';
  document.body.appendChild(ov);
  var home = null, homeNext = null, mode = null, curIdx = null;
  el('tk-close').onclick = function () { closeQuickModal(); };
  ov.addEventListener('mousedown', function (e) { if (e.target === ov) closeQuickModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('show')) closeQuickModal(); });

  // Notizen-Feld unter das Formular
  var notesWrap = document.createElement('div'); notesWrap.className = 'tk-notes';
  notesWrap.innerHTML = '<label for="tk-notes-in">Notizen zum Termin</label><textarea id="tk-notes-in" rows="3" placeholder="z. B. Schlüssel beim Nachbarn, Befund mitbringen …"></textarea>';

  function mount() {
    var qm = el('quick-modal'); if (!qm) return;
    if (!home) { home = qm.parentNode; homeNext = qm.nextSibling; }
    var mid = el('tk-mid');
    if (qm.parentNode !== mid) { mid.insertBefore(qm, mid.firstChild); }
    var row = qm.querySelector('.btn-row'); if (row && notesWrap.parentNode !== qm) qm.insertBefore(notesWrap, row);
    qm.classList.add('in-tk');
  }
  function unmount() {
    var qm = el('quick-modal'); if (!qm || !home) return;
    qm.classList.remove('in-tk');
    if (qm.parentNode !== home) home.insertBefore(qm, homeNext && homeNext.parentNode === home ? homeNext : null);
  }

  // ── Linke Spalte: Patient:in ──
  function left() {
    var box = el('tk-left'), name = (el('qm-patient').value || '').trim(), i = pIdx(name), p = i >= 0 ? PAT()[i] : null;
    ov.classList.toggle('tk-nopat', !p);
    if (!p) { box.innerHTML = name ? '<div class="tk-empty"><b>' + esc(name) + '</b><span>Noch nicht in deinen Patient:innen. Beim Speichern wird nur der Termin angelegt.</span>' + (mode === 'edit' ? '<button type="button" class="tk-akte" data-a="pedit">Als Patient:in anlegen</button>' : '') + '</div>' : '<div class="tk-empty"><span>Wähle eine Patient:in – hier erscheinen dann Kontaktdaten und alle Termine.</span></div>'; return; }
    var adr = [p.strasse, [p.plz, p.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    var info = [['Telefon', p.telefon ? '<a href="tel:' + esc(String(p.telefon).replace(/\s/g, '')) + '">' + esc(p.telefon) + '</a>' : ''], ['E-Mail', p.email ? '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>' : ''],
      ['Adresse', esc(adr)], ['Diagnose', esc(p.diagnose || '')], ['Arzt', esc(p.arzt || '')], ['Versicherung', esc(p.kasse || p.versicherung || '')]];
    var rz = (p.rezepte || []).filter(function (r) { return !r.archiviert; });
    var rzHtml = rz.length ? rz.map(function (r) { var tot = parseInt(r.einheiten, 10) || 0, d = parseInt(r.sitzungen, 10) || 0; return '<div class="tk-rz"><span>' + esc(r.heilmittel || 'Rezept') + '</span>' + (tot ? '<b>' + d + '/' + tot + '</b>' : '') + '</div>'; }).join('') : '';
    var list = []; T().forEach(function (t, k) { if (String(t.patient || '').trim().toLowerCase() === name.toLowerCase()) list.push({ t: t, k: k }); });
    list.sort(function (a, b) { return (b.t.datum + (b.t.uhrzeit || '')).localeCompare(a.t.datum + (a.t.uhrzeit || '')); });
    var today = new Date().toISOString().slice(0, 10), fut = list.filter(function (x) { return x.t.datum >= today; }).length;
    box.innerHTML = '<div class="tk-pat"><div class="tk-av">' + esc(((p.vorname || ' ')[0] + (p.nachname || ' ')[0]).toUpperCase()) + '</div><div><div class="tk-pn">' + esc(p.nachname || '') + '<span>' + esc(p.vorname || '') + '</span></div>' +
      (p.geb ? '<div class="tk-pg">' + esc(new Date(p.geb + 'T00:00:00').toLocaleDateString('de-DE')) + ' (' + age(p.geb) + ' Jahre)</div>' : '') + '</div></div>' +
      '<button type="button" class="tk-akte" data-a="akte"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6l2 2h8v12H4z"/></svg>Patientenakte öffnen</button><button type="button" class="tk-akte" style="margin-top:8px" data-a="pedit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>Patientendaten bearbeiten</button>' +
      '<h4>Kontakt &amp; Daten</h4><dl class="tk-dl">' + info.map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + (f[1] || '<i>–</i>') + '</dd>'; }).join('') + '</dl>' +
      (rzHtml ? '<h4>Rezepte</h4>' + rzHtml : '') +
      '<h4>Terminhistorie</h4><div class="tk-hsum">' + list.length + ' Termine' + (fut ? ' · ' + fut + ' kommend' : '') + '</div>' +
      '<div class="tk-hist">' + (list.length ? list.slice(0, 60).map(function (x) {
        var t = x.t, cls = (x.k === curIdx ? ' cur' : '') + (t.status === 'abgesagt' ? ' off' : '') + (t.status === 'abgeschlossen' ? ' done' : '');
        return '<button type="button" class="tk-h' + cls + '" data-k="' + x.k + '"' + (x.k === curIdx ? ' aria-current="true"' : '') + '><b>' + esc(fmt(t.datum)) + ', ' + esc(t.uhrzeit || '') + '</b><span>' + esc(t.art || 'Termin') + (t.status === 'abgesagt' ? ' · abgesagt' : t.status === 'abgeschlossen' ? ' · behandelt' : '') + '</span></button>';
      }).join('') : '<div class="tk-hsum">Noch keine Termine.</div>') + '</div>';
  }

  // ── Rechte Spalte: Status + Aktionen ──
  var ST = [['geplant', 'Geplant', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'], ['abgeschlossen', 'Behandelt', '<path d="M5 12l5 5L20 7"/>'], ['abgesagt', 'Abgesagt', '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>']];
  function right() {
    var box = el('tk-right'), st = el('qm-status').value, isEdit = mode === 'edit';
    var name = (el('qm-patient').value || '').trim(), hasP = pIdx(name) >= 0;
    var act = isEdit ? [['copy', 'Termin kopieren (+1 Woche)', '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'],
      hasP ? ['print', 'Termine drucken', '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/>'] : null,
      hasP ? ['chat', 'Nachricht senden', '<path d="M4 5h16v11H9l-5 4z"/>'] : null,
      hasP ? ['akte', 'Patientenakte öffnen', '<path d="M4 5h6l2 2h8v12H4z"/>'] : null,
      ['serie', 'Als Serie wiederholen', '<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4"/>'],
      ['del', 'Termin löschen', '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>']].filter(Boolean) :
      [['serie', 'Als Serie anlegen', '<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4"/>']];
    box.innerHTML = '<h4>Terminstatus</h4><div class="tk-st" role="radiogroup" aria-label="Terminstatus">' + ST.map(function (s) {
      return '<button type="button" role="radio" aria-checked="' + (st === s[0]) + '" class="tk-s' + (st === s[0] ? ' on' : '') + ' s-' + s[0] + '" data-s="' + s[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + s[2] + '</svg>' + s[1] + '</button>';
    }).join('') + '</div><h4>Aktionen</h4><div class="tk-act">' + act.map(function (a) {
      return '<button type="button" class="tk-a' + (a[0] === 'del' ? ' del' : '') + '" data-a="' + a[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + '</svg>' + a[1] + '</button>';
    }).join('') + '</div>';
  }

  ov.addEventListener('click', function (e) {
    var h = e.target.closest('.tk-h'); if (h) { var k = parseInt(h.getAttribute('data-k'), 10); if (k !== curIdx) openEditTermin(k); return; }
    var s = e.target.closest('.tk-s'); if (s) {
      var nv = s.getAttribute('data-s'); el('qm-status').value = nv; right();
      // Beim Bearbeiten sofort speichern – der Kalender zeigt den Status direkt an
      if (mode === 'edit' && T()[curIdx]) {
        var was = T()[curIdx].status;
        T()[curIdx].status = nv;
        // Patient:in per E-Mail informieren, wenn ein kommender Termin abgesagt wird (Patienten-App aktualisiert sich automatisch)
        try { if (nv === 'abgesagt' && was !== 'abgesagt' && T()[curIdx].datum >= new Date().toISOString().slice(0, 10) && window.ppMailTermin) ppMailTermin('abgesagt', [T()[curIdx]]); } catch (x) {}
        try { DB.set('termine', T()); } catch (x) {}
        try { if (typeof renderCalendar === 'function') renderCalendar(); } catch (x) {}
        try { if (window.renderStart) renderStart(); if (typeof updateDashboard === 'function') updateDashboard(); } catch (x) {}
        left();
        toast(nv === 'abgeschlossen' ? '✓ Als behandelt markiert' : nv === 'abgesagt' ? 'Termin als abgesagt markiert' : 'Termin wieder geplant');
      } else dirty();
      return;
    }
    var a = e.target.closest('[data-a]'); if (!a) return;
    var w = a.getAttribute('data-a'), name = (el('qm-patient').value || '').trim(), i = pIdx(name);
    if (w === 'akte') { if (window.qmOpenAkte) qmOpenAkte(); else if (i >= 0) { closeQuickModal(); openPatientDetail(i); } }
    else if (w === 'pedit') { if (window.ppEditFromTermin) ppEditFromTermin(); }
    else if (w === 'print') { closeQuickModal(); if (window.ppPrintTermine) ppPrintTermine(i); }
    else if (w === 'chat') { closeQuickModal(); if (window.ppChatFor) ppChatFor(name); else if (window.ppChat) ppChat(); }
    else if (w === 'serie') { if (typeof toggleSerie === 'function') { toggleSerie(); var sec = el('qm-serie-section'); if (sec && sec.style.display !== 'none') sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
    else if (w === 'del') { var t = T()[curIdx]; var ci = curIdx; if (t) ppAsk('Termin löschen?\n\n{0} um {1}', { args: [new Date(t.datum + 'T00:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }), t.uhrzeit || ''], del: 1 }).then(function (y) { if (y && curIdx === ci && T()[ci] === t) deleteEditTermin(); }); }
    else if (w === 'copy') {
      var src = T()[curIdx]; if (!src) return;
      var d = new Date(src.datum + 'T00:00:00'); d.setDate(d.getDate() + 7);
      var nd = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      if (window.ppTNeu) { closeQuickModal(); ppTNeu(nd, src.uhrzeit || '09:00', { patient: src.patient, art: src.art, dauer: parseInt(src.dauer, 10) || 40, hausbesuch: !!src.hausbesuch }); return; }
      openQuickModal(nd, src.uhrzeit || '09:00', { currentTarget: document.body });
      el('qm-patient').value = src.patient || ''; el('qm-art').value = src.art || ''; el('qm-dauer').value = String(parseInt(src.dauer, 10) || 40);
      var hb = el('qm-haus'); if (hb) hb.checked = !!src.hausbesuch;
      try { if (window.qmPatientChanged) qmPatientChanged(); } catch (x) {}
      try { if (window.qmDurRender) qmDurRender(); if (window.qmNotifyHint) qmNotifyHint(); if (window.ppArtChipsRefresh) ppArtChipsRefresh(); } catch (x) {}
      refreshArt(); left(); toast('Kopie für ' + fmt(nd) + ' – prüfen und speichern.');
    }
  });
  function refreshArt() { try { document.querySelectorAll('#quick-modal .art-chips').forEach(function (c) { if (typeof renderArtChips === 'function') renderArtChips(c); }); } catch (e) {} }
  function dirty() { var b = el('qm-save-btn'); if (b) { b.classList.add('tk-pulse'); setTimeout(function () { b.classList.remove('tk-pulse'); }, 900); } }
  document.addEventListener('change', function (e) { if (!ov.classList.contains('show')) return; if (e.target.id === 'qm-patient') { left(); right(); } if (e.target.id === 'qm-status') right(); });
  document.addEventListener('input', function (e) { if (ov.classList.contains('show') && e.target.id === 'qm-patient') { clearTimeout(left._t); left._t = setTimeout(function () { left(); right(); }, 250); } });

  function show(m, idx) {
    mode = m; curIdx = idx; mount();
    ov.classList.toggle('tk-new', m === 'new');
    el('tk-title').textContent = m === 'new' ? 'Neuer Termin' : 'Details zum Termin';
    var t = m === 'edit' ? T()[idx] : null;
    if (t && t.status === 'erledigt') el('qm-status').value = 'abgeschlossen';
    el('tk-notes-in').value = t ? (t.notizen || '') : '';
    var hb = el('qm-haus'); if (hb && t) hb.checked = !!t.hausbesuch; else if (hb && m === 'new') hb.checked = false;
    left(); right();
    ov.classList.add('show'); document.body.classList.add('tk-open');
    el('tk-mid').scrollTop = 0; el('tk-main').scrollTop = 0; ov.querySelector('.tk-body').scrollTop = 0; el('tk-left').scrollTop = 0;
    setTimeout(function () { var c = ov.querySelector('.tk-h.cur'), hl = ov.querySelector('.tk-hist'), L = el('tk-left'); function into(box) { if (!c || !box || box.scrollHeight <= box.clientHeight + 2 || getComputedStyle(box).overflowY === 'visible') return false; box.scrollTop += c.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2; return true; } into(hl); if (m === 'new' && !el('qm-patient').value) try { el('qm-patient').focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  var oq = window.openQuickModal, oe = window.openEditTermin, oc = window.closeQuickModal, os = window.saveQuickTermin;
  window.openQuickModal = function (d, tm, ev) {
    var e2 = ev && ev.currentTarget ? ev : { currentTarget: document.body };
    var r = oq.call(this, d, tm, e2); show('new', null); return r;
  };
  window.openEditTermin = function (i) { var r = oe.apply(this, arguments); if (T()[i]) show('edit', i); return r; };
  window.closeQuickModal = function () {
    var r = oc.apply(this, arguments);
    ov.classList.remove('show'); document.body.classList.remove('tk-open'); unmount(); mode = null; curIdx = null; return r;
  };
  window.saveQuickTermin = function () {
    var idx = typeof editTerminIdx !== 'undefined' ? editTerminIdx : null, n0 = T().length, note = el('tk-notes-in').value.trim();
    var r = os.apply(this, arguments);
    try {
      var tt = T(), t = idx !== null && idx !== undefined ? tt[idx] : (tt.length > n0 ? tt[tt.length - 1] : null);
      if (t && (t.notizen || '') !== note) { t.notizen = note; DB.set('termine', tt); }
    } catch (e) {}
    return r;
  };

  var css = document.createElement('style'); css.id = 'tk-css';
  css.textContent =
    '#tk-ov{display:none;position:fixed;inset:0;z-index:950;background:rgba(15,23,42,.45);backdrop-filter:blur(2px);padding:16px;box-sizing:border-box;align-items:center;justify-content:center}' +
    '#tk-ov.show{display:flex}body.tk-open{overflow:hidden}body.tk-open #ppc-bub{display:none!important}body.tk-open #qm-backdrop{display:none!important}' +
    '.tk-card{background:var(--white);color:var(--text);width:min(1240px,100%);height:min(880px,100%);border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--border)}' +
    '#tk-ov.tk-new .tk-card{width:min(1000px,100%)}' +
    '.tk-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-bottom:1px solid var(--border);flex:none}' +
    '.tk-crumb{display:flex;align-items:center;gap:6px;font-size:.95rem;color:var(--muted);min-width:0}.tk-crumb svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2}.tk-crumb b{color:var(--navy);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tk-x{display:inline-flex;align-items:center;gap:8px;background:none;border:1px solid transparent;border-radius:10px;padding:8px 10px;font:inherit;font-weight:700;color:var(--primary);cursor:pointer;min-height:42px}.tk-x:hover{background:var(--primary-faint)}.tk-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}' +
    '.tk-body{flex:1;min-height:0;display:grid;grid-template-columns:290px minmax(0,1fr) 250px}' +
    '#tk-ov.tk-new .tk-body{grid-template-columns:270px minmax(0,1fr) 220px}' +
    '.tk-left,.tk-mid,.tk-right{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;min-height:0}' +
    '.tk-left{background:var(--primary-faint);border-right:1px solid var(--border);padding:16px}' +
    '.tk-mid{padding:18px 22px 0}.tk-right{border-left:1px solid var(--border);padding:16px}' +
    '.tk-left h4,.tk-right h4{margin:18px 0 8px;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:800}.tk-right h4:first-child{margin-top:0}' +
    '.tk-pat{display:flex;gap:12px;align-items:center}.tk-av{width:46px;height:46px;border-radius:50%;background:var(--primary);color:#fff;display:grid;place-items:center;font-weight:800;flex:none}' +
    '.tk-pn{font-size:1.15rem;font-weight:800;color:var(--navy);text-transform:uppercase;letter-spacing:.02em;line-height:1.2}.tk-pn span{display:block;text-transform:none;letter-spacing:0;font-size:1rem}.tk-pg{font-size:.85rem;color:var(--muted);margin-top:2px}' +
    '.tk-akte{margin-top:12px;width:100%}' +
    '.tk-akte,.tk-a,.tk-s{display:flex;align-items:center;gap:10px;font:inherit;font-size:.9rem;font-weight:600;color:var(--navy);background:var(--white);border:1px solid var(--border);border-radius:10px;padding:9px 12px;min-height:42px;cursor:pointer;text-align:left}' +
    '.tk-akte:hover,.tk-a:hover,.tk-s:hover{border-color:var(--primary)}.tk-akte svg,.tk-a svg,.tk-s svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.tk-dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 10px;font-size:.86rem}.tk-dl dt{color:var(--muted)}.tk-dl dd{margin:0;color:var(--navy);font-weight:600;overflow-wrap:anywhere}.tk-dl dd i{color:var(--muted);font-weight:400}.tk-dl a{color:var(--primary)}' +
    '.tk-rz{display:flex;justify-content:space-between;font-size:.86rem;padding:6px 10px;background:var(--white);border:1px solid var(--border);border-radius:8px;margin-bottom:6px}' +
    '.tk-hsum{font-size:.82rem;color:var(--muted);margin-bottom:8px}.tk-hist{display:flex;flex-direction:column;gap:6px}' +
    '.tk-h{display:block;width:100%;text-align:left;font:inherit;background:var(--white);border:1px solid var(--border);border-left:4px solid var(--primary);border-radius:8px;padding:8px 10px;cursor:pointer}.tk-h:hover{border-color:var(--primary)}' +
    '.tk-h b{display:block;font-size:.86rem;color:var(--navy)}.tk-h span{font-size:.8rem;color:var(--muted)}.tk-h.cur{background:var(--primary-light);box-shadow:inset 0 0 0 1px var(--primary)}.tk-h.off b,.tk-h.off span{text-decoration:line-through}.tk-h.off{border-left-color:var(--border-strong,#94a3b8)}.tk-h.done{border-left-color:#16a34a}' +
    '.tk-empty{font-size:.88rem;color:var(--muted);display:flex;flex-direction:column;gap:6px}.tk-empty b{color:var(--navy);font-size:1rem}' +
    '.tk-st,.tk-act{display:flex;flex-direction:column;gap:6px}.tk-s.on{background:var(--primary);border-color:var(--primary);color:#fff}.tk-s.s-abgeschlossen.on{background:#15803d;border-color:#15803d}.tk-s.s-abgesagt.on{background:#b42318;border-color:#b42318}' +
    '.tk-a.del{color:#b42318}.tk-a.del:hover{border-color:#b42318}' +
    /* Formular im Fenster */
    '#quick-modal.in-tk{display:block!important;position:static!important;inset:auto!important;width:auto!important;height:auto!important;max-width:640px;margin:0 auto!important;padding:0!important;border:none!important;box-shadow:none!important;border-radius:0!important;background:transparent!important;overflow:visible!important;z-index:auto!important}' +
    '#quick-modal.in-tk>div:first-child{display:none!important}' +
    '#quick-modal.in-tk>div{margin-bottom:14px!important}#quick-modal.in-tk label{font-size:.78rem}' +
    '#quick-modal.in-tk #qm-delete-btn{display:none!important}' +
    '#quick-modal.in-tk .btn-row{position:sticky!important;bottom:0;z-index:4;background:var(--white)!important;margin:16px 0 0!important;padding:12px 0 calc(14px + env(safe-area-inset-bottom))!important;border-top:1px solid var(--border)!important;box-shadow:none!important;display:flex;gap:8px}' +
    '#quick-modal.in-tk .btn-row .btn{min-height:46px;font-size:.92rem}' +
    '#quick-modal.in-tk #qm-serie-section{margin-bottom:16px!important}' +
    '.tk-notes label{display:block}.tk-notes textarea{width:100%;box-sizing:border-box;resize:vertical;min-height:80px}' +
    '#qm-save-btn.tk-pulse{animation:tkp .9s}@keyframes tkp{0%,100%{box-shadow:0 0 0 0 rgba(37,99,235,0)}40%{box-shadow:0 0 0 6px rgba(37,99,235,.3)}}' +
    '#tk-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);background:#1B2230;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700;font-size:.9rem;opacity:0;pointer-events:none;transition:.2s;z-index:1200;max-width:90vw;text-align:center}#tk-toast.show{opacity:1;transform:translate(-50%,0)}' +
    '.tk-main{display:contents}' +
    /* mittlere Breite: Status/Aktionen unter das Formular */
    '@media(max-width:1100px){.tk-body,#tk-ov.tk-new .tk-body{grid-template-columns:260px minmax(0,1fr)}.tk-main{display:block;overflow-y:auto;overscroll-behavior:contain;min-height:0}.tk-mid,.tk-right{overflow:visible}.tk-right{border-left:none;border-top:1px solid var(--border);padding:16px 22px 24px}.tk-act,.tk-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}}' +
    /* Handy: alles untereinander, eine Scroll-Fläche */
    '@media(max-width:760px){#tk-ov{padding:0}.tk-card{width:100%!important;height:100%;border-radius:0;border:none}.tk-head{padding:calc(8px + env(safe-area-inset-top)) 12px 8px}.tk-x span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.tk-x{border-color:var(--border);width:44px;height:44px;justify-content:center;padding:0}' +
    '.tk-body{display:flex!important;flex-direction:column;overflow-y:auto}.tk-main{overflow:visible;order:1;flex:none}.tk-left{order:2;flex:none}.tk-left{border-right:none;border-top:1px solid var(--border);overflow:visible}.tk-mid{padding:16px 16px 0}.tk-right{padding:16px 16px 24px}' +
    '.tk-hist{max-height:260px;overflow-y:auto}.tk-act,.tk-st{grid-template-columns:1fr 1fr}}' +
    /* Dunkelmodus */
    'html[data-theme="dark"] .tk-card{background:var(--pd-panel,#161B2B);border-color:var(--pd-line,#2D3348)}' +
    'html[data-theme="dark"] .tk-left{background:#121827}' +
    'html[data-theme="dark"] .tk-akte,html[data-theme="dark"] .tk-a,html[data-theme="dark"] .tk-s,html[data-theme="dark"] .tk-h,html[data-theme="dark"] .tk-rz{background:var(--pd-card,#1E2438);border-color:var(--pd-line,#2D3348);color:var(--pd-text,#E8EAF0)}' +
    'html[data-theme="dark"] .tk-h b,html[data-theme="dark"] .tk-dl dd,html[data-theme="dark"] .tk-pn,html[data-theme="dark"] .tk-crumb b,html[data-theme="dark"] .tk-empty b{color:var(--pd-text,#E8EAF0)}' +
    'html[data-theme="dark"] .tk-h span,html[data-theme="dark"] .tk-dl dt,html[data-theme="dark"] .tk-hsum,html[data-theme="dark"] .tk-pg,html[data-theme="dark"] .tk-left h4,html[data-theme="dark"] .tk-right h4,html[data-theme="dark"] .tk-crumb,html[data-theme="dark"] .tk-empty{color:var(--pd-mute,#9AA5B5)}' +
    'html[data-theme="dark"] .tk-h.cur{background:#1B2B47;box-shadow:inset 0 0 0 1px var(--pd-acc,#3F6FE8)}html[data-theme="dark"] .tk-h{border-left-color:var(--pd-acc,#3F6FE8)}html[data-theme="dark"] .tk-h.done{border-left-color:#6EE7A8}' +
    'html[data-theme="dark"] .tk-s.on{background:var(--pd-acc,#3F6FE8);border-color:var(--pd-acc,#3F6FE8);color:var(--pd-on-acc,#FFFFFF)}html[data-theme="dark"] .tk-s.s-abgeschlossen.on{background:#6EE7A8;border-color:#6EE7A8;color:#062414}html[data-theme="dark"] .tk-s.s-abgesagt.on{background:#FF8A80;border-color:#FF8A80;color:#2A0A08}' +
    'html[data-theme="dark"] .tk-a.del{color:var(--pd-red,#FF8A80)}html[data-theme="dark"] .tk-x,html[data-theme="dark"] .tk-dl a{color:var(--pd-acc,#3F6FE8)}html[data-theme="dark"] .tk-x:hover{background:#1B2B47}' +
    'html[data-theme="dark"] .tk-av{background:var(--pd-acc,#3F6FE8);color:var(--pd-on-acc,#FFFFFF)}' +
    'html[data-theme="dark"] #quick-modal.in-tk .btn-row{background:var(--pd-panel,#161B2B)!important;border-color:var(--pd-line,#2D3348)!important}' +
    'html[data-theme="dark"] .tk-head,html[data-theme="dark"] .tk-right,html[data-theme="dark"] .tk-left{border-color:var(--pd-line,#2D3348)}' +
    '@media(prefers-reduced-motion:reduce){#tk-toast{transition:none}#qm-save-btn.tk-pulse{animation:none}}';
  document.head.appendChild(css);
})();
