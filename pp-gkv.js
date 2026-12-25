// PhysioPro – Kassenpatienten (GKV), Phase 1
// • Versichertenkarte fotografieren → Daten automatisch in „Patient hinzufügen“
// • Preise nach der bundeseinheitlichen GKV-Vergütungsliste Physiotherapie (Stand 01.01.2026, änderbar)
// • Zuzahlung automatisch: 10 € je Verordnung + 10 % der Kosten (außer bei Befreiung)
// • Zuzahlungsquittung drucken, Export (CSV) für das Abrechnungszentrum
(function () {
  'use strict';
  var D = document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function eur(n) { return (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €'; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // Vergütungsliste Physiotherapie (Leistungserbringergruppe Physiotherapeut, Positionsnummern 2xxxx), gültig ab 01.01.2026
  var DEF = [
    ['20501', 'Krankengymnastik (KG)', 29.63, /\bkg\b(?!.*(ger|zns|muko|gruppe))|krankengymnastik(?!.*(ger|zns|gruppe))/i],
    ['20507', 'KG am Gerät (KG-Gerät)', 55.81, /kg[- ]?ger|gerätegest|kgg\b|ger[aä]t/i],
    ['20601', 'KG Gruppe', 13.26, /kg.*gruppe|gruppe.*kg/i],
    ['21201', 'Manuelle Therapie (MT)', 35.59, /\bmt\b|manuelle therapie/i],
    ['20710', 'KG-ZNS nach Bobath (ab 18)', 47.06, /bobath/i],
    ['20711', 'KG-ZNS nach Vojta (ab 18)', 47.06, /vojta/i],
    ['20712', 'KG-ZNS nach PNF (ab 18)', 47.06, /pnf|zns/i],
    ['20205', 'Manuelle Lymphdrainage 30 Min.', 35.97, /mld.?30|lymph\w*\s*30/i],
    ['20201', 'Manuelle Lymphdrainage 45 Min.', 53.94, /mld.?45|lymph\w*\s*45/i],
    ['20202', 'Manuelle Lymphdrainage 60 Min.', 71.94, /mld.?60|lymph\w*\s*60/i],
    ['20204', 'Kompressionsbandagierung einer Extremität', 22.92, /kompression|bandag/i],
    ['20106', 'Klassische Massagetherapie (KMT)', 21.63, /\bkmt\b|massage/i],
    ['20107', 'Bindegewebsmassage (BGM)', 25.98, /\bbgm\b|bindegewebs/i],
    ['20301', 'Übungsbehandlung Einzel', 13.68, /übungsbehandlung|uebungsbehandlung/i],
    ['21104', 'Traktionsbehandlung mit Gerät', 8.63, /traktion|extension/i],
    ['21302', 'Elektrotherapie', 8.43, /elektro|\bet\b|tens|reizstrom/i],
    ['21501', 'Warmpackung', 16.16, /warmpack|fango|heißpack|heisspack|wärme(?!.*luft)/i],
    ['21517', 'Wärmetherapie mit Heißluft', 7.43, /heißluft|heissluft|\bhl\b/i],
    ['21530', 'Heiße Rolle', 13.47, /heiße rolle|heisse rolle/i],
    ['21531', 'Ultraschall-Wärmetherapie', 14.66, /ultraschall|\bus\b/i],
    ['21534', 'Kältetherapie', 11.95, /kälte|kaelte|eis\b|kryo/i],
    ['22001', 'Standardisierte Heilmittelkombination D1', 70.45, /\bd1\b|heilmittelkombination/i],
    ['29950', 'Hausbesuch inkl. Wegegeld', 22.78, null],
    ['29951', 'Hausbesuch in sozialer Einrichtung inkl. Wegegeld', 13.09, null],
    ['29701', 'Übermittlungsgebühr Therapiebericht', 1.40, null]
  ];
  function preise() {
    var own = {}; try { own = JSON.parse(localStorage.getItem('physio_gkv_preise') || '{}') || {}; } catch (e) {}
    return DEF.map(function (d) { return { nr: d[0], name: d[1], preis: own[d[0]] != null ? +own[d[0]] : d[2], re: d[3] }; });
  }
  function pos(nr) { return preise().filter(function (p) { return p.nr === nr; })[0]; }

  var css = D.createElement('style');
  css.textContent =
    '#gkv-ov{position:fixed;inset:0;z-index:9000;background:rgba(15,27,61,.5);display:flex;align-items:flex-end;justify-content:center}' +
    '@media(min-width:760px){#gkv-ov{align-items:center}}' +
    '#gkv-ov .gk-s{background:var(--card,#fff);color:var(--text,#0F1B3D);width:100%;max-width:720px;max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:18px 18px 22px}' +
    '@media(min-width:760px){#gkv-ov .gk-s{border-radius:24px}}' +
    '#gkv-ov h3{margin:0;font-size:1.15rem;flex:1}#gkv-ov .gk-h{display:flex;align-items:center;gap:10px;margin-bottom:4px}' +
    '#gkv-ov .gk-sub{color:var(--muted,#6B7486);font-size:.85rem;margin:0 0 14px}' +
    '#gkv-ov .gk-x{width:38px;height:38px;border-radius:12px;border:0;background:var(--bg,#F1F4F9);cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '#gkv-ov table{width:100%;border-collapse:collapse;font-size:.88rem}#gkv-ov th{text-align:left;font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#6B7486);padding:6px 4px;border-bottom:1px solid var(--border,#E3E8F0)}' +
    '#gkv-ov td{padding:6px 4px;border-bottom:1px solid var(--border,#EEF1F6);vertical-align:middle}#gkv-ov td.n{text-align:right;white-space:nowrap}' +
    '#gkv-ov select,#gkv-ov input[type=number]{height:36px;border:1.5px solid var(--border,#D5E0FA);border-radius:9px;font:600 .85rem inherit;padding:0 6px;background:#fff;color:inherit;max-width:100%}' +
    '#gkv-ov input[type=number]{width:62px;text-align:center}' +
    '#gkv-ov .gk-del{border:0;background:#FDECEC;color:#C0392B;width:30px;height:30px;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '#gkv-ov .gk-opts{display:flex;flex-wrap:wrap;gap:14px;margin:12px 0;font-size:.9rem;font-weight:600}#gkv-ov .gk-opts label{display:flex;align-items:center;gap:6px;cursor:pointer}' +
    '#gkv-ov .gk-sum{background:var(--bg,#F5F7FB);border-radius:16px;padding:12px 14px;display:grid;gap:6px;margin:12px 0}' +
    '#gkv-ov .gk-sum div{display:flex;justify-content:space-between;font-size:.92rem}#gkv-ov .gk-sum .big{font-weight:800;font-size:1.02rem;border-top:1px solid var(--border,#E3E8F0);padding-top:6px}' +
    '#gkv-ov .gk-btns{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}' +
    '#gkv-ov .gk-note{font-size:.76rem;color:var(--muted,#6B7486);margin-top:10px}' +
    '.gk-kbtn{display:flex;align-items:center;gap:8px;justify-content:center;width:100%;margin:0 0 12px;padding:12px;border-radius:14px;border:1.5px dashed #9DB7F5;background:#F3F7FF;color:#2459E6;font:700 .92rem inherit;cursor:pointer}' +
    '.gk-kmsg{font-size:.82rem;margin:-6px 0 10px;color:#2459E6;font-weight:600}' +
    '.gk-kasse{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0 10px}@media(max-width:520px){.gk-kasse{grid-template-columns:1fr}}' +
    '.gk-kasse label{display:block;font-size:.78rem;font-weight:700;color:var(--muted,#6B7486);margin-bottom:4px}.gk-kasse input{width:100%}' +
    '.gk-kasse .gk-bf{grid-column:1/-1;position:relative;display:flex;align-items:center;gap:12px;min-height:62px;margin:2px 0 0;padding:10px 14px;box-sizing:border-box;border:1.5px solid var(--border,#D5E0FA);border-radius:18px;background:var(--white,#fff);color:var(--navy,#1B2230);cursor:pointer;transition:background .15s,border-color .15s;text-transform:none;letter-spacing:0}' +
    '.gk-kasse .gk-bf input{position:absolute;opacity:0;width:1px;height:1px}.gk-bi{width:40px;height:40px;border-radius:13px;background:#E6EEFF;color:#2F66F0;display:flex;align-items:center;justify-content:center;flex:none}.gk-bt{flex:1;min-width:0}.gk-bt b{display:block;font-size:.95rem;font-weight:800}.gk-bt small{display:block;font-size:.8rem;font-weight:600;color:var(--muted,#6B7486);margin-top:1px}' +
    '.gk-sw{width:50px;height:30px;border-radius:99px;background:#CBD5E6;position:relative;flex:none;transition:background .18s}.gk-sw:after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(15,27,61,.25);transition:transform .18s}' +
    '.gk-bf:has(input:checked){border-color:#2F66F0!important;background:#EEF4FF!important}.gk-bf:has(input:checked) .gk-sw{background:#2F66F0}.gk-bf:has(input:checked) .gk-sw:after{transform:translateX(20px)}.gk-bf:has(input:checked) .gk-bi{background:#2F66F0;color:#fff}.gk-bf:focus-within{outline:3px solid rgba(47,102,240,.35);outline-offset:2px}' +
    'html[data-theme="dark"] .gk-kasse .gk-bf{background:var(--pd-card,#1E2438)!important;border-color:var(--pd-line,#2D3348)!important;color:var(--pd-text,#E8EAF0)}html[data-theme="dark"] .gk-bf:has(input:checked){background:#1B2B47!important}' +
    '.gk-kbtn{border-style:solid!important;border-color:transparent!important;background:linear-gradient(135deg,#4A86FF,#2652D9)!important;color:#fff!important;min-height:64px;text-align:left;justify-content:flex-start!important;padding:10px 16px!important;border-radius:18px!important;box-shadow:0 10px 22px rgba(47,102,240,.28)}.gk-kbtn svg{flex:none;width:28px;height:28px}.gk-kbtn b{display:block;font-size:1rem;font-weight:800}.gk-kbtn small{display:block;font-size:.8rem;font-weight:600;opacity:.92;margin-top:2px}.gk-kbtn[disabled]{opacity:.7}';
  D.head.appendChild(css);

  var X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ── Positionen aus dem Heilmittel-Text der Verordnung erkennen ──
  function guess(r) {
    var txt = String(r.heilmittel || '') + ' ' + String(r.ergaenzend || ''), out = [], units = parseInt(r.einheiten, 10) || 6;
    var parts = txt.split(/[,;+\/]|\bund\b/i).map(function (x) { return x.trim(); }).filter(Boolean);
    var list = preise().filter(function (p) { return p.re; });
    parts.forEach(function (pt) {
      var m = pt.match(/[×x]\s*(\d+)/i), n = m ? parseInt(m[1], 10) : units;
      for (var i = 0; i < list.length; i++) if (list[i].re.test(pt)) { if (!out.some(function (o) { return o.nr === list[i].nr; })) out.push({ nr: list[i].nr, n: n }); break; }
    });
    if (!out.length) out.push({ nr: '20501', n: units });
    return out;
  }

  function calc(st) {
    var rows = st.rows.map(function (x) { var p = pos(x.nr) || { preis: 0, name: x.nr }; var sum = r2(p.preis * x.n), zz = r2(r2(p.preis * 0.1) * x.n); return { nr: x.nr, name: p.name, preis: p.preis, n: x.n, sum: sum, zz: zz }; });
    if (st.haus) { var hp = pos(st.hausHeim ? '29951' : '29950'); var hn = Math.max.apply(null, st.rows.map(function (x) { return x.n; }).concat([0])); rows.push({ nr: hp.nr, name: hp.name, preis: hp.preis, n: hn, sum: r2(hp.preis * hn), zz: r2(r2(hp.preis * 0.1) * hn) }); }
    if (st.bericht) { var bp = pos('29701'); rows.push({ nr: bp.nr, name: bp.name, preis: bp.preis, n: 1, sum: bp.preis, zz: 0 }); }
    var total = r2(rows.reduce(function (a, x) { return a + x.sum; }, 0));
    var zz = st.befreit ? 0 : r2(10 + rows.reduce(function (a, x) { return a + x.zz; }, 0));
    return { rows: rows, total: total, zz: zz, kasse: r2(total - zz) };
  }

  var cur = null;
  window.ppGkv = function (pi, ri) {
    var p = patienten[pi], r = p && p.rezepte && p.rezepte[ri]; if (!r) return;
    var saved = r.gkv || {};
    cur = { pi: pi, ri: ri, rows: saved.rows ? saved.rows.map(function (x) { return { nr: x.nr, n: x.n }; }) : guess(r), haus: saved.haus != null ? saved.haus : /ja|true|1/i.test(String(r.hausbesuch || '')), hausHeim: !!saved.hausHeim, bericht: saved.bericht != null ? saved.bericht : /ja|true|1/i.test(String(r.therapiebericht || '')), befreit: saved.befreit != null ? saved.befreit : !!p.zuzahlungsbefreit };
    draw();
  };
  function draw() {
    var p = patienten[cur.pi], r = p.rezepte[cur.ri], c = calc(cur), all = preise();
    var old = D.getElementById('gkv-ov'); if (old) old.remove();
    var ov = D.createElement('div'); ov.id = 'gkv-ov';
    var opt = function (sel) { return all.filter(function (x) { return x.re || x.nr === sel; }).map(function (x) { return '<option value="' + x.nr + '"' + (x.nr === sel ? ' selected' : '') + '>' + x.nr + ' · ' + esc(x.name) + ' (' + eur(x.preis) + ')</option>'; }).join(''); };
    ov.innerHTML = '<div class="gk-s" role="dialog" aria-label="GKV-Abrechnung"><div class="gk-h"><h3>GKV-Abrechnung</h3><button type="button" class="gk-x" data-g="close" aria-label="Schließen">' + X + '</button></div>' +
      '<p class="gk-sub">' + esc((p.vorname || '') + ' ' + (p.nachname || '')) + ' · ' + esc(p.kasse || r.kasse || 'Krankenkasse fehlt') + (p.versichertennr ? ' · ' + esc(p.versichertennr) : '') + ' · Verordnung vom ' + esc(r.datum || '–') + '</p>' +
      '<table><thead><tr><th>Position</th><th>Einh.</th><th style="text-align:right">Betrag</th><th></th></tr></thead><tbody>' +
      cur.rows.map(function (x, k) { var cr = c.rows[k]; return '<tr><td><select data-g="nr" data-k="' + k + '">' + opt(x.nr) + '</select></td><td><input type="number" min="1" max="60" value="' + x.n + '" data-g="n" data-k="' + k + '"></td><td class="n">' + eur(cr.sum) + '</td><td><button type="button" class="gk-del" data-g="del" data-k="' + k + '" aria-label="Position entfernen">' + X + '</button></td></tr>'; }).join('') +
      c.rows.slice(cur.rows.length).map(function (cr) { return '<tr><td>' + cr.nr + ' · ' + esc(cr.name) + '</td><td>' + cr.n + '</td><td class="n">' + eur(cr.sum) + '</td><td></td></tr>'; }).join('') +
      '</tbody></table><button type="button" class="btn btn-outline btn-sm" data-g="add" style="margin-top:8px">+ Position</button>' +
      '<div class="gk-opts"><label><input type="checkbox" data-g="haus"' + (cur.haus ? ' checked' : '') + '> Hausbesuch</label>' + (cur.haus ? '<label><input type="checkbox" data-g="heim"' + (cur.hausHeim ? ' checked' : '') + '> in sozialer Einrichtung (Heim)</label>' : '') +
      '<label><input type="checkbox" data-g="bericht"' + (cur.bericht ? ' checked' : '') + '> Therapiebericht</label><label><input type="checkbox" data-g="befreit"' + (cur.befreit ? ' checked' : '') + '> von der Zuzahlung befreit</label></div>' +
      '<div class="gk-sum"><div><span>Gesamtbetrag</span><b>' + eur(c.total) + '</b></div><div><span>Zuzahlung Patient:in' + (cur.befreit ? ' (befreit)' : ' (10 € + 10 %)') + '</span><b>' + eur(c.zz) + '</b></div><div class="big"><span>Anteil Krankenkasse</span><span>' + eur(c.kasse) + '</span></div></div>' +
      '<div class="gk-btns"><button type="button" class="btn btn-outline btn-sm" data-g="quit"' + (cur.befreit ? ' disabled' : '') + '>Zuzahlungsquittung</button><button type="button" class="btn btn-outline btn-sm" data-g="csv">Export für Abrechnungszentrum</button><button type="button" class="btn btn-primary btn-sm" data-g="save">Speichern</button></div>' +
      '<p class="gk-note">Preise: GKV-Vergütungsliste Physiotherapie, gültig ab 01.01.2026 (Positionsnummern für Physiotherapeut:innen). Bitte vor der ersten Abrechnung mit der offiziellen Liste deines Abrechnungszentrums vergleichen – Preise lassen sich unter „GKV-Preise“ anpassen. Die Zuzahlung beträgt gesetzlich 10 € je Verordnung plus 10 % der Kosten.</p></div>';
    ov.addEventListener('click', onClick); ov.addEventListener('change', onChange);
    D.body.appendChild(ov);
  }
  function persist() {
    var p = patienten[cur.pi], r = p.rezepte[cur.ri], c = calc(cur);
    r.gkv = { rows: cur.rows, haus: cur.haus, hausHeim: cur.hausHeim, bericht: cur.bericht, befreit: cur.befreit, total: c.total, zz: c.zz, kasse: c.kasse, status: (r.gkv && r.gkv.status) || 'offen' };
    p.zuzahlungsbefreit = cur.befreit;
    DB.set('patienten', patienten);
  }
  function onChange(e) {
    var g = e.target.getAttribute('data-g'), k = +e.target.getAttribute('data-k');
    if (g === 'nr') cur.rows[k].nr = e.target.value;
    else if (g === 'n') cur.rows[k].n = Math.max(1, parseInt(e.target.value, 10) || 1);
    else if (g === 'haus') cur.haus = e.target.checked;
    else if (g === 'heim') cur.hausHeim = e.target.checked;
    else if (g === 'bericht') cur.bericht = e.target.checked;
    else if (g === 'befreit') cur.befreit = e.target.checked;
    else return;
    draw();
  }
  function onClick(e) {
    var b = e.target.closest('[data-g]'); var ov = D.getElementById('gkv-ov');
    if (e.target === ov) { ov.remove(); return; }
    if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    var g = b.getAttribute('data-g');
    if (g === 'close') ov.remove();
    else if (g === 'del') { cur.rows.splice(+b.getAttribute('data-k'), 1); draw(); }
    else if (g === 'add') { cur.rows.push({ nr: '20501', n: (cur.rows[0] && cur.rows[0].n) || 6 }); draw(); }
    else if (g === 'save') { persist(); ov.remove(); try { openPatientDetail(cur.pi); } catch (x) {} }
    else if (g === 'quit') { persist(); quittung(); }
    else if (g === 'csv') { persist(); exportCsv(); }
  }

  // ── Zuzahlungsquittung ──
  function quittung() {
    var p = patienten[cur.pi], r = p.rezepte[cur.ri], c = calc(cur), px = {};
    try { px = JSON.parse(localStorage.getItem('physio_praxis') || '{}') || {}; } catch (e) {}
    var w = window.open('', '_blank'); if (!w) return alert('Bitte Pop-ups für PhysioPro erlauben.');
    w.document.write('<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Zuzahlungsquittung</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#111;max-width:640px;margin:30px auto;padding:0 20px}h1{font-size:20px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{padding:6px;border-bottom:1px solid #ddd;text-align:left}td.n,th.n{text-align:right}.tot{font-weight:700;font-size:16px}.sig{margin-top:50px;border-top:1px solid #111;width:260px;padding-top:4px;font-size:12px}@media print{button{display:none}}</style></head><body>' +
      '<div style="text-align:right;font-size:12px">' + esc([px.name || px.praxisname, px.strasse, ((px.plz || '') + ' ' + (px.ort || '')).trim(), px.ik ? 'IK ' + px.ik : ''].filter(Boolean).join('<br>')) + '</div>' +
      '<h1>Quittung über die gesetzliche Zuzahlung</h1><p>' + esc((p.vorname || '') + ' ' + (p.nachname || '')) + (p.geb ? ', geb. ' + esc(p.geb.split('-').reverse().join('.')) : '') + '<br>' + esc(p.kasse || r.kasse || '') + (p.versichertennr ? ' · Vers.-Nr. ' + esc(p.versichertennr) : '') + '<br>Verordnung vom ' + esc(r.datum || '') + (r.arzt ? ' · ' + esc(r.arzt) : '') + '</p>' +
      '<table><tr><th>Leistung</th><th class="n">Einheiten</th><th class="n">10 % Anteil</th></tr>' + c.rows.map(function (x) { return '<tr><td>' + x.nr + ' ' + esc(x.name) + '</td><td class="n">' + x.n + '</td><td class="n">' + eur(x.zz) + '</td></tr>'; }).join('') +
      '<tr><td>Verordnungsgebühr</td><td class="n">1</td><td class="n">10,00 €</td></tr><tr class="tot"><td>Zuzahlung gesamt</td><td></td><td class="n">' + eur(c.zz) + '</td></tr></table>' +
      '<p>Betrag erhalten am ' + new Date().toLocaleDateString('de-DE') + '.</p><div class="sig">Unterschrift / Praxisstempel</div><p><button onclick="print()">Drucken</button></p></body></html>');
    w.document.close();
  }

  // ── Export für das Abrechnungszentrum (alle offenen GKV-Verordnungen) ──
  function exportCsv() {
    var head = ['Nachname', 'Vorname', 'Geburtsdatum', 'Krankenkasse', 'Kassen-IK', 'Versichertennummer', 'Status', 'Zuzahlungsbefreit', 'VO-Datum', 'Arzt', 'LANR', 'BSNR', 'ICD-10', 'Diagnosegruppe', 'Position', 'Leistung', 'Einheiten', 'Einzelpreis', 'Betrag', 'Zuzahlung gesamt VO', 'Kassenanteil VO'];
    var lines = [head];
    patienten.forEach(function (p) {
      (p.rezepte || []).forEach(function (r) {
        if (!r.gkv || r.gkv.status === 'abgerechnet' || /ja|true/i.test(String(r.privat || ''))) return;
        var st = { rows: r.gkv.rows, haus: r.gkv.haus, hausHeim: r.gkv.hausHeim, bericht: r.gkv.bericht, befreit: r.gkv.befreit }, c = calc(st);
        c.rows.forEach(function (x, i) {
          lines.push([p.nachname || '', p.vorname || '', p.geb || '', p.kasse || r.kasse || '', p.kassen_ik || '', p.versichertennr || '', p.vstatus || '', st.befreit ? 'ja' : 'nein', r.datum || '', r.arzt || '', r.lanr || '', r.bsnr || '', r.icd || r.diagnose || '', r.diagnosegruppe || '', x.nr, x.name, x.n, x.preis.toFixed(2).replace('.', ','), x.sum.toFixed(2).replace('.', ','), i ? '' : c.zz.toFixed(2).replace('.', ','), i ? '' : c.kasse.toFixed(2).replace('.', ',')]);
        });
      });
    });
    if (lines.length < 2) return alert('Keine offenen GKV-Verordnungen mit Abrechnung gefunden. Öffne bei einer Verordnung „GKV“ und speichere die Abrechnung.');
    var csv = '\ufeff' + lines.map(function (l) { return l.map(function (v) { v = String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\r\n');
    var a = D.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'GKV-Abrechnung-' + new Date().toISOString().slice(0, 10) + '.csv'; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    ppAsk('Export erstellt\n\nDiese Verordnungen als „abgerechnet“ markieren?').then(function (y) { if (!y) return;
      patienten.forEach(function (p) { (p.rezepte || []).forEach(function (r) { if (r.gkv && r.gkv.status !== 'abgerechnet' && !/ja|true/i.test(String(r.privat || ''))) { r.gkv.status = 'abgerechnet'; r.gkv.abgerechnet = new Date().toISOString().slice(0, 10); } }); });
      DB.set('patienten', patienten);
    });
  }
  window.ppGkvExport = exportCsv;

  // ── GKV-Knopf an jeder Kassen-Verordnung in der Akte ──
  function addButtons() {
    var box = D.getElementById('pd-rezepte'); if (!box) return;
    [].forEach.call(box.querySelectorAll('button[onclick^="deleteRezeptFromPatient("]'), function (del) {
      if (del.previousElementSibling && del.previousElementSibling.classList.contains('gk-b')) return;
      var m = del.getAttribute('onclick').match(/deleteRezeptFromPatient\((\d+),(\d+)\)/); if (!m) return;
      var p = patienten[+m[1]], r = p && p.rezepte && p.rezepte[+m[2]]; if (!r || /ja|true/i.test(String(r.privat || ''))) return;
      var b = D.createElement('button'); b.type = 'button'; b.className = 'btn btn-outline btn-xs gk-b';
      b.textContent = r.gkv ? (r.gkv.status === 'abgerechnet' ? 'GKV ✓' : 'GKV ' + eur(r.gkv.total)) : 'GKV abrechnen';
      b.onclick = function () { window.ppGkv(+m[1], +m[2]); };
      del.parentNode.insertBefore(b, del);
    });
  }
  new MutationObserver(function () { addButtons(); }).observe(D.documentElement, { childList: true, subtree: true });

  // ── Kassendaten + Versichertenkarte im Formular „Patient hinzufügen / bearbeiten“ ──
  function form() {
    var vn = D.getElementById('pm-vorname'); if (!vn || D.getElementById('gk-kasse')) return;
    var grid = vn.closest('.grid-2'); if (!grid) return;
    var wrap = D.createElement('div');
    wrap.innerHTML = '<button type="button" class="gk-kbtn" id="gk-kbtn"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/></svg><span><b>Krankenkassenkarte scannen</b><small>Antippen, Karte fotografieren – Daten füllen sich von selbst</small></span></button><input type="file" accept="image/*" capture="environment" id="gk-kfile" multiple style="display:none"><div class="gk-kmsg" id="gk-kmsg"></div>';
    grid.parentNode.insertBefore(wrap, grid);
    var k = D.createElement('div'); k.id = 'gk-kasse'; k.className = 'gk-kasse';
    k.innerHTML = '<div><label for="gk-k">Krankenkasse</label><input id="gk-k" type="text" placeholder="z. B. AOK Rheinland/Hamburg"></div><div><label for="gk-ik">Kassen-IK (9-stellig)</label><input id="gk-ik" type="text" inputmode="numeric" maxlength="9"></div>' +
      '<div><label for="gk-vnr">Versichertennummer</label><input id="gk-vnr" type="text" maxlength="10" placeholder="A123456789"></div><label class="gk-bf"><input type="checkbox" id="gk-bf"><span class="gk-bi"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg></span><span class="gk-bt"><b>Von der Zuzahlung befreit</b><small>Befreiungsausweis liegt vor</small></span><i class="gk-sw" aria-hidden="true"></i></label>';
    var mehr = D.getElementById('pm-mehr'); if (mehr) mehr.appendChild(k); else grid.parentNode.insertBefore(k, grid.nextSibling);
    D.getElementById('gk-kbtn').onclick = function () { D.getElementById('gk-kfile').click(); };
    D.getElementById('gk-kfile').onchange = function (e) { scanCard([].slice.call(e.target.files || [], 0, 2)); e.target.value = ''; };
    fill();
  }
  function fill() {
    if (!D.getElementById('gk-k')) return;
    var idx = parseInt((D.getElementById('pm-edit-idx') || {}).value, 10), p = idx >= 0 ? patienten[idx] : {};
    D.getElementById('gk-k').value = (p && p.kasse) || ''; D.getElementById('gk-ik').value = (p && p.kassen_ik) || '';
    D.getElementById('gk-vnr').value = (p && p.versichertennr) || ''; D.getElementById('gk-bf').checked = !!(p && p.zuzahlungsbefreit);
    var m = D.getElementById('gk-kmsg'); if (m) m.textContent = '';
  }
  function toData(f) { return new Promise(function (res, rej) { var img = new Image(), u = URL.createObjectURL(f); img.onload = function () { var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = D.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.88)); }; img.onerror = rej; img.src = u; }); }
  // Karte lesen – auch vom Fenster „Neue:n Patient:in erstellen“ (Termin) genutzt
  window.ppCardRead = function (files) {
    if (!window.PhysioSB) return Promise.reject(new Error('Bitte zuerst anmelden.'));
    return Promise.all([].slice.call(files, 0, 2).map(toData)).then(function (imgs) { return window.PhysioSB.functions.invoke('plattform', { body: { action: 'karte', images: imgs } }); })
      .then(function (r) { var d = r && r.data; if (!d || !d.ok) throw new Error((d && d.error) || 'Die Karte konnte nicht gelesen werden.'); return d.result || {}; });
  };
  function scanCard(files) {
    if (!files.length) return; var msg = D.getElementById('gk-kmsg');
    if (!window.PhysioSB) { msg.textContent = 'Bitte zuerst anmelden.'; return; }
    msg.textContent = 'Karte wird gelesen …'; var kb = D.getElementById('gk-kbtn'); if (kb) kb.disabled = true;
    Promise.all(files.map(toData)).then(function (imgs) { return window.PhysioSB.functions.invoke('plattform', { body: { action: 'karte', images: imgs } }); })
      .then(function (r) {
        var d = r && r.data; if (!d || !d.ok) { msg.textContent = (d && d.error) || 'Die Karte konnte nicht gelesen werden.'; return; }
        var x = d.result || {}, set = function (id, v) { var el = D.getElementById(id); if (el && v && !el.value) el.value = v; };
        set('pm-vorname', x.vorname); set('pm-nachname', x.nachname); if (x.geb && /^\d{4}-\d{2}-\d{2}$/.test(x.geb)) set('pm-geb', x.geb);
        set('gk-k', x.kasse); set('gk-ik', String(x.kassen_nr || '').replace(/\D/g, '').slice(0, 9)); set('gk-vnr', String(x.versichertennr || '').toUpperCase().replace(/\s/g, ''));
        if (D.getElementById('pm-mehr')) D.getElementById('pm-mehr').open = true;
        msg.textContent = 'Daten von der Karte übernommen – bitte kurz prüfen.' + (x.geb ? '' : ' Geburtsdatum steht auf der Rückseite – ggf. auch die Rückseite fotografieren.');
      }).catch(function (e) { msg.textContent = 'Fehler: ' + (e && e.message || e); }).then(function () { var kb = D.getElementById('gk-kbtn'); if (kb) kb.disabled = false; });
  }
  function wrapSave() {
    if (typeof window.savePatient !== 'function' || window.savePatient.__gk) return;
    var orig = window.savePatient;
    var fn = function () {
      var el = D.getElementById('gk-k'), vals = el ? { kasse: el.value.trim(), kassen_ik: D.getElementById('gk-ik').value.trim(), versichertennr: D.getElementById('gk-vnr').value.trim().toUpperCase(), zuzahlungsbefreit: D.getElementById('gk-bf').checked } : null;
      var idx = parseInt((D.getElementById('pm-edit-idx') || {}).value, 10), before = patienten.length;
      var keep = idx >= 0 && patienten[idx] ? { kasse: patienten[idx].kasse, kassen_ik: patienten[idx].kassen_ik, versichertennr: patienten[idx].versichertennr, zuzahlungsbefreit: patienten[idx].zuzahlungsbefreit } : null;
      var res = orig.apply(this, arguments);
      var p = idx >= 0 ? patienten[idx] : (patienten.length > before ? patienten[patienten.length - 1] : null);
      if (p && (vals || keep)) { var v = vals || keep; Object.keys(v).forEach(function (k) { if (v[k] !== undefined) p[k] = v[k]; }); try { DB.set('patienten', patienten); } catch (e) {} }
      return res;
    };
    fn.__gk = 1; window.savePatient = fn;
  }
  ['openPatientModal', 'openEditPatient'].forEach(function (n) {
    var t = setInterval(function () { if (typeof window[n] !== 'function') return; clearInterval(t); if (window[n].__gk) return; var o = window[n]; var w = function () { var r = o.apply(this, arguments); setTimeout(function () { form(); fill(); }, 0); return r; }; w.__gk = 1; window[n] = w; }, 300);
  });
  var ts = setInterval(function () { if (typeof window.savePatient === 'function') { clearInterval(ts); wrapSave(); } }, 300);

  // ── GKV-Preise anpassen ──
  window.ppGkvPreise = function () {
    var own = {}; try { own = JSON.parse(localStorage.getItem('physio_gkv_preise') || '{}') || {}; } catch (e) {}
    var old = D.getElementById('gkv-ov'); if (old) old.remove();
    var ov = D.createElement('div'); ov.id = 'gkv-ov';
    ov.innerHTML = '<div class="gk-s"><div class="gk-h"><h3>GKV-Preise Physiotherapie</h3><button type="button" class="gk-x" data-p="close" aria-label="Schließen">' + X + '</button></div><p class="gk-sub">Vergütungsliste gültig ab 01.01.2026. Ändern sich die Preise (meist zum Jahreswechsel), hier anpassen.</p>' +
      '<table><thead><tr><th>Pos.</th><th>Leistung</th><th style="text-align:right">Preis €</th></tr></thead><tbody>' + DEF.map(function (d) { return '<tr><td>' + d[0] + '</td><td>' + esc(d[1]) + '</td><td class="n"><input type="number" step="0.01" min="0" data-nr="' + d[0] + '" value="' + (own[d[0]] != null ? own[d[0]] : d[2]).toFixed(2) + '" style="width:90px"></td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="gk-btns" style="margin-top:12px"><button type="button" class="btn btn-outline btn-sm" data-p="reset">Standard wiederherstellen</button><button type="button" class="btn btn-primary btn-sm" data-p="save">Speichern</button></div></div>';
    ov.addEventListener('click', function (e) {
      if (e.target === ov) return ov.remove();
      var b = e.target.closest('[data-p]'); if (!b) return; var a = b.getAttribute('data-p');
      if (a === 'close') ov.remove();
      else if (a === 'reset') { localStorage.removeItem('physio_gkv_preise'); ov.remove(); window.ppGkvPreise(); }
      else if (a === 'save') { var o = {}; [].forEach.call(ov.querySelectorAll('input[data-nr]'), function (i) { var d = DEF.filter(function (x) { return x[0] === i.getAttribute('data-nr'); })[0]; var v = parseFloat(i.value); if (isFinite(v) && d && Math.abs(v - d[2]) > 0.001) o[d[0]] = v; }); localStorage.setItem('physio_gkv_preise', JSON.stringify(o)); ov.remove(); }
    });
    D.body.appendChild(ov);
  };

  // Knöpfe auf der Rezepte-Seite: Export + Preise
  setInterval(function () {
    var pg = D.getElementById('page-rezepte'); if (!pg || D.getElementById('gk-tools')) return;
    var t = D.createElement('div'); t.id = 'gk-tools'; t.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px';
    t.innerHTML = '<button type="button" class="btn btn-primary btn-sm" onclick="ppGkvExport()">GKV-Export für Abrechnungszentrum</button><button type="button" class="btn btn-outline btn-sm" onclick="ppGkvPreise()">GKV-Preise</button>';
    pg.insertBefore(t, pg.firstChild);
  }, 1500);
})();
