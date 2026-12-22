// PhysioPro – Protokoll übersichtlich als Kacheln (jede öffnet ein eigenes Fenster),
// Protokoll + KI-Bildgebung direkt in der Patientenakte, und ein eigener Reiter „Fortschritt“ für die Physio.
(function () {
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(p, s) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var SPARK = '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>';
  var PLUS = '<path d="M12 5v14M5 12h14"/>', DOC = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>';
  var css = document.createElement('style');
  css.textContent = [
    '.ppr-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin:0 0 16px}',
    '.ppr-t{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-height:118px;padding:16px;border:0;border-radius:22px;background:var(--white,#fff);box-shadow:0 10px 24px rgba(31,64,140,.07);text-align:left;font:inherit;color:var(--text);cursor:pointer;transition:transform .12s,box-shadow .12s}',
    '.ppr-t:hover{transform:translateY(-2px);box-shadow:0 14px 28px rgba(31,64,140,.12)}.ppr-t:focus-visible{outline:3px solid #2F66F0;outline-offset:2px}',
    '.ppr-ic{width:44px;height:44px;border-radius:14px;background:#E6EEFF;color:#2F66F0;display:flex;align-items:center;justify-content:center}.ppr-ic svg{width:22px;height:22px}',
    '.ppr-ic:has(img){background:none!important;overflow:hidden}.ppr-ic img{width:100%;height:100%;object-fit:contain;display:block}.ppr-t.ki .ppr-ic:has(img){background:rgba(255,255,255,.18)!important}.ppr-t .ppr-ic{width:52px;height:52px;border-radius:16px}',
    '.ppr-t b{font-size:.98rem;line-height:1.25}.ppr-st{font-size:.78rem;font-weight:700;color:var(--muted)}.ppr-t.done .ppr-st{color:#16A06A}.ppr-t.done .ppr-ic{background:#E2F6EE;color:#16A06A}',
    '.ppr-t.done:after{content:"✓";position:absolute;right:14px;top:12px;width:24px;height:24px;border-radius:50%;background:#16A06A;color:#fff;font-size:.8rem;font-weight:900;display:flex;align-items:center;justify-content:center}',
    '.ppr-t.ki{background:linear-gradient(135deg,#5B8DFF,#2F66F0 55%,#2450CF);color:#fff;box-shadow:0 14px 28px rgba(47,102,240,.3)}.ppr-t.ki .ppr-ic{background:rgba(255,255,255,.2);color:#fff}.ppr-t.ki .ppr-st{color:#DCE7FF}',
    '.ppr-hid{display:none!important}',
    '#ppr-ov{position:fixed;inset:0;z-index:10040;background:rgba(15,27,61,.45);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}',
    '#ppr-ov .ppr-m{width:100%;max-width:820px;background:var(--white,#fff);border-radius:28px;box-shadow:0 24px 60px rgba(31,64,140,.25);overflow:hidden}',
    '.ppr-mh{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;padding:16px 18px;background:var(--white,#fff);border-bottom:1px solid var(--border)}.ppr-mh b{flex:1;font-size:1.1rem}',
    '.ppr-x{width:40px;height:40px;border-radius:12px;border:1px solid var(--border);background:var(--white,#fff);font-size:1.2rem;cursor:pointer;color:inherit}',
    '#ppr-ov .ppr-body>.card{box-shadow:none!important;margin:0!important;border:0!important;border-radius:0!important}',
    '#ppr-ov .ppr-body>.card>.card-header{display:none!important}',
    '.ppr-mf{position:sticky;bottom:0;display:flex;justify-content:flex-end;gap:10px;padding:14px 18px;background:var(--white,#fff);border-top:1px solid var(--border)}',
    '.ppa{display:flex;flex-direction:column;gap:10px;margin-bottom:18px}.ppa-new{display:flex;align-items:center;gap:12px;width:100%;border:0;border-radius:18px;padding:14px 16px;background:var(--primary-faint,#F3F6FD);color:var(--text);font:inherit;cursor:pointer;text-align:left;outline:2px dashed #BFD0FA}',
    '.ppa-new .ppr-ic{flex:none}.ppa-new b{display:block}.ppa-new small{color:var(--muted)}',
    '.ppa-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:var(--white,#fff);border:1px solid var(--border)}.ppa-row .ppr-ic{flex:none}.ppa-row>span:not(.ppr-ic){flex:1;min-width:0}.ppa-row small{display:block;color:var(--muted)}',
    '.ppf{display:flex;flex-direction:column;gap:14px}.ppf-st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
    '.ppf-st>div{border-radius:20px;background:var(--white,#fff);box-shadow:0 8px 20px rgba(31,64,140,.07);padding:10px 6px 12px;display:flex;flex-direction:column;align-items:center;text-align:center}',
    '.ppf-st img{width:48px;height:46px;object-fit:contain}.ppf-st b{font-size:1.05rem}.ppf-st small{font-size:.72rem;color:var(--muted);font-weight:600}',
    '.ppf-c{border-radius:20px;background:var(--white,#fff);box-shadow:0 8px 20px rgba(31,64,140,.07);padding:14px 16px}.ppf-c h4{margin:0 0 10px;font-size:.95rem;display:flex;justify-content:space-between;gap:8px}.ppf-c h4 span{font-size:.78rem;color:#16A06A}',
    '.ppf-bars{display:flex;align-items:flex-end;gap:6px;height:90px}.ppf-bars div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;font-size:.65rem;color:var(--muted);font-weight:700}.ppf-bars i{display:block;width:100%;border-radius:6px;min-height:4px}',
    '.ppf-badges{display:flex;gap:8px;flex-wrap:wrap}.ppf-badges span{display:flex;flex-direction:column;align-items:center;font-size:.7rem;font-weight:800;color:var(--muted);width:56px}.ppf-badges img{width:40px;height:38px;object-fit:contain;filter:grayscale(1);opacity:.35}.ppf-badges .on{color:var(--text)}.ppf-badges .on img{filter:none;opacity:1}',
    '[data-theme="dark"] .ppr-t,[data-theme="dark"] .ppf-st>div,[data-theme="dark"] .ppf-c{background:var(--pd-card,#1E2438)}[data-theme="dark"] .ppr-ic{background:#1B2B47;color:#3F6FE8}',
    '@media(max-width:600px){#ppr-ov{padding:0}#ppr-ov .ppr-m{border-radius:0;min-height:100%}.ppr-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}'
  ].join('\n');
  document.head.appendChild(css);

  // ── Protokoll-Seite: Abschnitte als Kacheln ──
  var cards = [], holder = {};
  function filled(card) {
    var n = 0;
    card.querySelectorAll('input,textarea,select').forEach(function (e) {
      if (e.type === 'checkbox' || e.type === 'radio') { if (e.checked) n++; }
      else if (e.type !== 'button' && e.type !== 'file' && String(e.value || '').trim() && e.value !== '–') n++;
    });
    card.querySelectorAll('.tag,.diag-tag,[data-diag]').forEach(function () { n++; });
    return n;
  }
  function title(card) { var t = card.querySelector('.card-title'); return t ? t.textContent.replace(/\s+/g, ' ').trim() : 'Abschnitt'; }
  var PIMG = { 'pc-befund': 'befund', 'pc-patbericht': 'patbericht', 'pc-inspektion': 'inspektion', 'pc-palpation': 'palpation', 'pc-ganganalyse': 'ganganalyse', 'pc-rom': 'rom', 'pc-vitals': 'vitals', 'pc-flags': 'flags', 'pc-ziele': 'ziele' };
  function icon(card) { var k = PIMG[card.id]; if (k) return '<img src="/img-proto/' + k + '.webp" alt="">'; var s = card.querySelector('.card-title svg'); return s ? s.outerHTML : ic(DOC); }
  function tiles() {
    var box = document.getElementById('ppr-tiles'); if (!box) return;
    box.innerHTML = '<button type="button" class="ppr-t ki" data-ppr="ki"><span class="ppr-ic"><img src="/img-proto/ki.webp" alt=""></span><b>Bildgebung &amp; KI</b><span class="ppr-st">MRT, Röntgen, CT fotografieren – Therapievorschlag</span></button>' +
      cards.map(function (c, i) { var n = filled(c); return '<button type="button" class="ppr-t' + (n ? ' done' : '') + '" data-ppr="' + i + '"><span class="ppr-ic">' + icon(c) + '</span><b>' + esc(title(c)) + '</b><span class="ppr-st">' + (n ? n + ' Angabe' + (n === 1 ? '' : 'n') : 'Noch leer') + '</span></button>'; }).join('');
  }
  function setup() {
    var sec = document.getElementById('proto-befund-sections'); if (!sec) return setTimeout(setup, 400);
    if (document.getElementById('ppr-tiles')) return;
    cards = [].slice.call(sec.querySelectorAll('.card[id^="pc-"]')).filter(function (c) { return !c.parentNode.closest('.card[id^="pc-"]'); });
    if (!cards.length) return;
    cards.forEach(function (c) { c.classList.add('ppr-hid'); });
    var box = document.createElement('div'); box.id = 'ppr-tiles'; box.className = 'ppr-tiles'; box.setAttribute('aria-label', 'Abschnitte des Protokolls');
    sec.insertBefore(box, sec.firstChild);
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-ppr]'); if (!b) return; var k = b.getAttribute('data-ppr'); if (k === 'ki') ki(); else open(+k); });
    tiles();
  }
  window.ppProtoTiles = tiles;
  setup();
  function open(i) {
    var c = cards[i]; if (!c) return;
    var ph = document.createComment('ppr'); c.parentNode.insertBefore(ph, c); holder = { card: c, ph: ph };
    c.classList.remove('ppr-hid', 'proto-collapsed');
    var o = document.createElement('div'); o.id = 'ppr-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', title(c));
    o.innerHTML = '<div class="ppr-m"><div class="ppr-mh"><span class="ppr-ic">' + icon(c) + '</span><b>' + esc(title(c)) + '</b><button type="button" class="ppr-x" data-pprc="1" aria-label="Schließen">✕</button></div><div class="ppr-body"></div>' +
      '<div class="ppr-mf"><button type="button" class="btn btn-primary" data-pprc="1">Fertig</button></div></div>';
    o.querySelector('.ppr-body').appendChild(c);
    document.body.appendChild(o);
    o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('[data-pprc]')) closeSec(); });
    document.addEventListener('keydown', esc1);
    var f = c.querySelector('input,textarea,select'); if (f) setTimeout(function () { try { f.focus(); } catch (x) {} }, 50);
  }
  function esc1(e) { if (e.key === 'Escape') closeSec(); }
  function closeSec() {
    var o = document.getElementById('ppr-ov'); document.removeEventListener('keydown', esc1);
    if (holder.card && holder.ph && holder.ph.parentNode) { holder.ph.parentNode.insertBefore(holder.card, holder.ph); holder.ph.remove(); holder.card.classList.add('ppr-hid'); }
    holder = {}; if (o) o.remove(); tiles();
  }
  // Nach Laden/Zurücksetzen des Protokolls die Kacheln aktualisieren
  ['loadProtoFromList', 'resetProtoForm', 'loadPatientToForm', 'setProtoMode'].forEach(function (n) {
    (function wrap() { var f = window[n]; if (typeof f !== 'function') return setTimeout(wrap, 500); if (f.__ppr) return; var w = function () { var r = f.apply(this, arguments); setTimeout(tiles, 50); return r; }; w.__ppr = 1; window[n] = w; })();
  });
  function curIdx() {
    var v = (document.getElementById('p-vorname') || {}).value || '', n = (document.getElementById('p-nachname') || {}).value || '', k = (v + ' ' + n).trim().toLowerCase(), r = -1;
    try { patienten.forEach(function (p, i) { if (r < 0 && ((p.vorname || '') + ' ' + (p.nachname || '')).trim().toLowerCase() === k) r = i; }); } catch (e) {}
    return k ? r : -2;
  }
  async function ki() {
    var i = curIdx();
    if (i === -2) { alert('Trag oben zuerst Vor- und Nachname der Patientin / des Patienten ein.'); return; }
    if (i < 0) { if (await ppAsk('Diese Person ist noch nicht als Patient gespeichert\n\nJetzt speichern und dann die Bildgebung auswerten?')) { try { savePatientFromForm(); } catch (e) {} setTimeout(function () { var j = curIdx(); if (j >= 0 && window.pbfOpen) pbfOpen(j); }, 400); } return; }
    if (window.pbfOpen) pbfOpen(i);
  }
  // KI-Vorschlag ins offene Protokoll übernehmen
  window.ppProtoKI = function (r) {
    var pg = document.getElementById('page-protokoll'); if (!pg || !r) return;
    function add(id, txt) { var e = document.getElementById(id); if (!e || !txt) return; e.value = e.value ? e.value.replace(/\s+$/, '') + '\n' + txt : txt; try { e.dispatchEvent(new Event('input', { bubbles: true })); } catch (x) {} }
    var L = function (a) { return (Array.isArray(a) ? a : []).filter(Boolean); };
    if (r.zusammenfassung) add('p-anamnese', 'Bildgebung (KI-Zusammenfassung, geprüft): ' + r.zusammenfassung);
    if (L(r.ziele).length) add('p-zkurz', L(r.ziele).join(', '));
    var m = L(r.massnahmen).concat(L(r.uebungen).map(function (u) { return u.name + (u.dosierung ? ' (' + u.dosierung + ')' : ''); }));
    if (m.length) add('p-massnahmen', m.join('\n'));
    tiles();
  };
  (function hookSave() {
    var f = window.pbfSave; if (typeof f !== 'function') return setTimeout(hookSave, 500); if (f.__ppr) return;
    var w = function () {
      var pg = document.getElementById('page-protokoll'), on = !!(pg && pg.offsetParent !== null);
      var r = null; try { r = window.pbfLast ? pbfLast() : null; } catch (e) {}
      var out = f.apply(this, arguments);
      if (on && r) window.ppProtoKI(r);
      return out;
    };
    w.__ppr = 1; window.pbfSave = w;
  })();

  // ── Patientenakte: Reiter „Protokoll“ ──
  function protosFor(p) {
    var k = ((p.vorname || '') + ' ' + (p.nachname || '')).trim().toLowerCase(), all = [];
    try { all = DB.get('protokolle') || []; } catch (e) {}
    return all.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return ((o.x.vorname || '') + ' ' + (o.x.nachname || '')).trim().toLowerCase() === k; }).reverse();
  }
  window.ppAkteProt = function (pane, idx) {
    var p; try { p = patienten[idx]; } catch (e) { return; } if (!p || !pane) return;
    var box = document.getElementById('pda-proto');
    if (!box) { box = document.createElement('div'); box.id = 'pda-proto'; }
    if (box.parentNode !== pane || pane.firstChild !== box) pane.insertBefore(box, pane.firstChild);
    var list = protosFor(p);
    box.innerHTML = '<div class="ppa"><button type="button" class="ppa-new" onclick="ppProtoNew(' + idx + ')"><span class="ppr-ic">' + ic(PLUS) + '</span><span><b>Protokoll ausfüllen</b><small>Befund, Inspektion, Palpation, Bewegung, Ziele – Abschnitt für Abschnitt</small></span></button>' +
      (list.length ? list.map(function (o) {
        var d = o.x.datum ? new Date(o.x.datum + 'T00:00:00').toLocaleDateString('de-DE') : '–';
        return '<div class="ppa-row"><span class="ppr-ic" style="width:36px;height:36px">' + ic(DOC, 18) + '</span><span><b>Protokoll vom ' + esc(d) + '</b><small>' + esc([o.x.diagnose, o.x.vas ? 'Schmerz ' + o.x.vas + '/10' : ''].filter(Boolean).join(' · ') || 'Befund') + '</small></span>' +
          '<button class="btn btn-outline btn-xs" onclick="ppProtoOpen(' + o.i + ')">Öffnen</button></div>';
      }).join('') : '<div style="font-size:.85rem;color:var(--muted)">Noch kein Protokoll gespeichert.</div>') + '</div>';
  };
  window.ppProtoNew = function (idx) {
    var p = patienten[idx]; if (!p) return;
    try { closePatientDetail(); } catch (e) {}
    var oc = window.confirm; window.confirm = function () { return true; };
    try { resetProtoForm(); } catch (e) {} finally { window.confirm = oc; }
    try { loadPatientToForm(idx); } catch (e) { try { showPage('protokoll'); } catch (x) {} }
    var set = function (id, v) { var e = document.getElementById(id); if (e && v && !e.value) e.value = v; };
    set('p-telefon', p.telefon); set('p-kasse', p.kasse); set('p-datum', new Date().toISOString().split('T')[0]);
    var g = document.getElementById('p-geschlecht'); if (g && p.geschlecht) { var m = { w: 'weiblich', m: 'männlich', d: 'divers', weiblich: 'weiblich', männlich: 'männlich', divers: 'divers' }[p.geschlecht]; if (m) g.value = m; }
    window.scrollTo(0, 0); setTimeout(tiles, 60);
  };
  window.ppProtoOpen = function (i) { try { closePatientDetail(); } catch (e) {} try { loadProtoFromList(i); } catch (e) {} setTimeout(tiles, 80); };

  // ── Patientenakte: Reiter „Fortschritt“ (dieselben Werte, die die Patientin in der App sieht) ──
  var IMG = '/app/img/';
  function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addD(n) { var d = new Date(); d.setDate(d.getDate() + n); return dkey(d); }
  function tier(lv) { var r = 1; [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].forEach(function (x) { if (lv >= x) r = x; }); return r; }
  window.ppAkteFort = function (pane, idx) {
    var p; try { p = patienten[idx]; } catch (e) { return; } if (!p || !pane) return;
    pane.innerHTML = '<div class="ppf" id="ppf"><div style="color:var(--muted);font-size:.9rem">Lädt …</div></div>';
    var c = window.PhysioSB, name = ((p.vorname || '') + ' ' + (p.nachname || '')).trim().replace(/"/g, '');
    var protos = protosFor(p).filter(function (o) { return o.x.vas !== '' && o.x.vas != null; }).reverse();
    function done(logs, items, inApp) {
      var el = document.getElementById('ppf'); if (!el || currentPatientDetailIdx !== idx) return;
      var days = {}; logs.forEach(function (l) { days[l.day] = 1; });
      var s = 0; for (var k = 0; k < 400; k++) { if (days[addD(-k)]) s++; else if (k > 0) break; }
      var ks = Object.keys(days).sort(), best = 0, run = 0, prev = null;
      ks.forEach(function (d) { var x = new Date(d + 'T12:00:00'); run = prev && Math.round((x - prev) / 864e5) === 1 ? run + 1 : 1; prev = x; if (run > best) best = run; });
      var xp = logs.length * 10, lv = Math.floor(xp / 100) + 1;
      var h = '';
      if (!inApp) h += '<div class="ppf-c" style="background:#FFF2D9;color:#8A5A00;font-weight:600">' + esc(name) + ' nutzt die Patienten-App noch nicht – Übungsfortschritt erscheint hier, sobald sie oder er die App nutzt.</div>';
      h += '<div class="ppf-st"><div><img src="' + IMG + 'xp.webp" alt=""><b>' + xp + '</b><small>XP</small></div><div><img src="' + IMG + 'fire.webp" alt=""><b>' + s + ' ' + (s === 1 ? 'Tag' : 'Tage') + '</b><small>Serie (beste: ' + best + ')</small></div><div><img src="' + IMG + 'lv' + tier(lv) + '.webp" alt=""><b>Level ' + lv + '</b><small>noch ' + (100 - xp % 100) + ' XP</small></div></div>';
      var per = [], mx = Math.max(1, items.length);
      for (var i = 13; i >= 0; i--) { var dk = addD(-i); per.push([dk, logs.filter(function (l) { return l.day === dk; }).length]); }
      var a14 = per.filter(function (x) { return x[1]; }).length;
      h += '<div class="ppf-c"><h4>Übungen der letzten 14 Tage <span>' + a14 + '/14 aktiv</span></h4><div class="ppf-bars">' + per.map(function (x) {
        var d = new Date(x[0] + 'T12:00:00'), hgt = Math.round(Math.min(1, x[1] / mx) * 100);
        return '<div title="' + x[1] + ' Übungen"><i style="height:' + Math.max(4, hgt) + '%;background:' + (x[1] >= mx ? '#16A06A' : x[1] ? '#4A86FF' : '#E3E7ED') + '"></i>' + ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()] + '</div>';
      }).join('') + '</div></div>';
      var weeks = [];
      for (var w = 7; w >= 0; w--) { var from = addD(-7 * w - 6), to = addD(-7 * w); var ps = logs.filter(function (l) { return l.pain != null && l.day >= from && l.day <= to; }).map(function (l) { return l.pain; }); weeks.push(ps.length ? Math.round(ps.reduce(function (a, b) { return a + b; }, 0) / ps.length * 10) / 10 : null); }
      var pv = weeks.filter(function (v) { return v != null; });
      h += '<div class="ppf-c"><h4>Schmerz nach den Übungen (Wochenschnitt) ' + (pv.length > 1 ? '<span>von ' + String(pv[0]).replace('.', ',') + ' auf ' + String(pv[pv.length - 1]).replace('.', ',') + '</span>' : '') + '</h4>' +
        (pv.length ? '<div class="ppf-bars">' + weeks.map(function (v, i) { return '<div title="' + (v == null ? 'keine Angabe' : v) + '">' + (v == null ? '' : String(v).replace('.', ',')) + '<i style="height:' + (v == null ? 4 : Math.max(8, v * 10)) + '%;background:' + (v == null ? '#E3E7ED' : v >= 6 ? '#F2C6BC' : v >= 4 ? '#F5DCB4' : '#C9E6DB') + '"></i>W' + (i + 1) + '</div>'; }).join('') + '</div>' : '<div style="color:var(--muted);font-size:.85rem">Noch keine Schmerzangaben aus der App.</div>') + '</div>';
      if (protos.length) h += '<div class="ppf-c"><h4>Schmerz laut Protokollen (VAS)</h4><div class="ppf-bars">' + protos.slice(-10).map(function (o) { var v = parseFloat(String(o.x.vas).replace(',', '.')) || 0, d = o.x.datum ? new Date(o.x.datum + 'T00:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : ''; return '<div>' + esc(o.x.vas) + '<i style="height:' + Math.max(8, v * 10) + '%;background:#4A86FF"></i>' + esc(d) + '</div>'; }).join('') + '</div></div>';
      h += '<div class="ppf-c"><h4>Abzeichen</h4><div class="ppf-badges">' + [1, 3, 7, 14, 30].map(function (d) { return '<span class="' + (best >= d ? 'on' : '') + '"><img src="' + IMG + 'fire.webp" alt="">' + d + ' ' + (d === 1 ? 'Tag' : 'Tage') + '</span>'; }).join('') +
        [1, 5, 10, 20].map(function (x) { return '<span class="' + (lv >= x ? 'on' : '') + '"><img src="' + IMG + 'lv' + x + '.webp" alt="">Level ' + x + '</span>'; }).join('') + '</div></div>';
      el.innerHTML = h;
    }
    if (!c) return done([], [], false);
    c.auth.getSession().then(function (ss) {
      var uid = (window.ppPraxisOwner && ppPraxisOwner()) || (ss.data && ss.data.session && ss.data.session.user.id); if (!uid) return done([], [], false);
      c.from('pt_links').select('id, patient_uid').eq('physio_id', uid).or('patient_key.eq."' + name + '",patient_name.eq."' + name + '"').then(function (r) {
        var ls = (r.data || []), ids = ls.map(function (x) { return x.id; });
        if (!ids.length) return done([], [], false);
        Promise.all([c.from('pt_logs').select('day, item_id, pain').in('link_id', ids).gte('day', addD(-120)).order('day'), c.from('pt_plans').select('items').in('link_id', ids)]).then(function (q) {
          var items = []; (q[1].data || []).forEach(function (x) { if (Array.isArray(x.items) && x.items.length > items.length) items = x.items; });
          done(q[0].data || [], items, ls.some(function (x) { return x.patient_uid; }));
        }, function () { done([], [], false); });
      });
    });
  };
})();
