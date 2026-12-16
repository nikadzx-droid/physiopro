// PhysioPro – Rezept fotografieren oder scannen: die KI liest die Verordnung aus,
// legt (nach Prüfung) den Patienten an und speichert Rezept + Foto in der Akte.
(function () {
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sb() { return window.PhysioSB; }
  var files = [], res = null;

  var css = document.createElement('style');
  css.textContent = [
    '.rzk{position:relative;overflow:hidden;border-radius:24px;padding:20px;margin-bottom:16px;background:linear-gradient(135deg,#5B8DFF 0%,#2F66F0 55%,#2450CF 100%);color:#fff;box-shadow:0 18px 34px rgba(47,102,240,.3)}',
    '.rzk:before{content:"";position:absolute;right:-40px;top:-60px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,.12)}',
    '.rzk>*{position:relative}.rzk h3{margin:0 0 4px;font-size:1.2rem;font-weight:800;color:#fff}.rzk p{margin:0 0 14px;color:#DCE7FF;font-size:.9rem;line-height:1.45;max-width:560px}',
    '.rzk-b{display:flex;gap:10px;flex-wrap:wrap}.rzk-b label{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 16px;border-radius:14px;background:#fff;color:#2459E6;font-weight:800;cursor:pointer;box-shadow:0 8px 16px rgba(0,0,0,.12)}',
    '.rzk-b label.g{background:rgba(255,255,255,.16);color:#fff;box-shadow:none;border:1px solid rgba(255,255,255,.35)}.rzk-b input{position:absolute;width:1px;height:1px;opacity:0}',
    '#rzk-ov{position:fixed;inset:0;z-index:10050;background:rgba(15,27,61,.45);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}',
    '#rzk-ov .rzk-m{width:100%;max-width:760px;background:var(--white,#fff);border-radius:28px;padding:22px;box-shadow:0 24px 60px rgba(31,64,140,.25);color:var(--text)}',
    '.rzk-h{display:flex;align-items:center;gap:12px;margin-bottom:12px}.rzk-h b{flex:1;font-size:1.2rem}.rzk-x{width:40px;height:40px;border-radius:12px;border:1px solid var(--border);background:var(--white,#fff);font-size:1.2rem;cursor:pointer;color:inherit}',
    '.rzk-th{display:flex;gap:8px;overflow-x:auto;margin-bottom:12px}.rzk-th img,.rzk-th span{height:110px;border-radius:12px;border:1px solid var(--border);flex:none}.rzk-th span{width:90px;display:flex;align-items:center;justify-content:center;font-size:2rem;background:var(--primary-faint)}',
    '.rzk-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}.rzk-g .f{grid-column:1/-1}.rzk-g label{display:block;font-size:.75rem;font-weight:700;color:var(--muted);margin-bottom:4px}',
    '.rzk-g input,.rzk-g textarea,.rzk-g select{width:100%;box-sizing:border-box}.rzk-g textarea{min-height:56px}',
    '.rzk-sec{grid-column:1/-1;font-weight:800;color:var(--primary);margin-top:8px;font-size:.85rem;text-transform:uppercase;letter-spacing:.4px}',
    '.rzk-chk{display:flex;gap:14px;flex-wrap:wrap;grid-column:1/-1}.rzk-chk label{display:flex;align-items:center;gap:6px;font-size:.9rem;color:var(--text);font-weight:600}.rzk-chk input{width:20px;height:20px}',
    '.rzk-who{grid-column:1/-1;display:flex;flex-direction:column;gap:6px;background:var(--primary-faint);border-radius:16px;padding:12px}.rzk-who label{display:flex;align-items:center;gap:8px;font-weight:700;color:var(--text);font-size:.92rem}',
    '.rzk-warn{background:#FFF2D9;color:#8A5A00;border-radius:14px;padding:10px 12px;font-size:.85rem;font-weight:600;margin-bottom:10px}',
    '.rzk-f{display:flex;gap:10px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}',
    '.rzk-load{display:flex;flex-direction:column;align-items:center;gap:12px;padding:40px 10px;text-align:center;font-weight:700}.rzk-sp{width:46px;height:46px;border-radius:50%;border:5px solid #E6EEFF;border-top-color:#2F66F0;animation:rzksp 1s linear infinite}@keyframes rzksp{to{transform:rotate(360deg)}}',
    '@media(max-width:600px){.rzk-g{grid-template-columns:minmax(0,1fr)}#rzk-ov{padding:0}#rzk-ov .rzk-m{border-radius:0;min-height:100%}}'
  ].join('\n');
  document.head.appendChild(css);

  var CAM = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  var UP = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';
  function card() {
    return '<div class="rzk" id="rzk-card"><h3>Rezept fotografieren oder scannen</h3><p>Halte das Rezept vor die Kamera (Handy, Tablet oder Webcam) – die Ränder werden automatisch gefunden und das Blatt wie ein Scan aufgehellt. Die KI liest Name, Geburtsdatum, Adresse, Krankenkasse, Arzt, Diagnose und Heilmittel aus. Du prüfst alles kurz – dann wird der Patient angelegt und Rezept + Foto liegen in seiner Akte.</p>' +
      '<div class="rzk-b"><label role="button" tabindex="0" data-rzscan="1">' + CAM + 'Jetzt scannen (Kamera)</label>' +
      '<label class="g">' + UP + 'Scan / Datei hochladen<input type="file" accept="image/*,application/pdf" multiple data-rzk="1"></label></div></div>';
  }
  function mount() {
    var pg = document.getElementById('page-rezepte'); if (!pg) return setTimeout(mount, 400);
    if (!document.getElementById('rzk-card')) pg.insertAdjacentHTML('afterbegin', card());
  }
  mount();
  window.ppRezeptScan = function () { try { showPage('rezepte'); } catch (e) {} setTimeout(function () { var i = document.querySelector('[data-rzscan]'); if (i) i.click(); }, 300); };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rzscan]'); if (!b) return;
    if (window.ppPlanGate && !ppPlanGate('ki_rezept', 'Das Rezept-Auslesen mit KI')) return;
    if (!window.ppDocScan) { alert('Der Scanner lädt noch – bitte gleich noch einmal tippen.'); return; }
    ppDocScan(function (pages) { files = pages.slice(0, 4); if (files.length) run(); });
  });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('data-rzscan')) { e.preventDefault(); e.target.click(); } });
  document.addEventListener('change', function (e) {
    var inp = e.target; if (!inp || !inp.getAttribute || !inp.getAttribute('data-rzk')) return;
    var list = [].slice.call(inp.files || []).slice(0, 4); inp.value = '';
    if (!list.length) return;
    if (window.ppPlanGate && !ppPlanGate('ki_rezept', 'Das Rezept-Auslesen mit KI')) return;
    Promise.all(list.map(prep)).then(function (a) { files = a.filter(Boolean); if (files.length) run(); }).catch(function (x) { alert(x.message || x); });
  });
  function prep(f) {
    return new Promise(function (ok, bad) {
      var rd = new FileReader();
      if (f.type === 'application/pdf') {
        if (f.size > 6.5e6) return bad(new Error('Die PDF ist zu groß (max. 6 MB).'));
        rd.onload = function () { ok({ data: rd.result, type: f.type, name: f.name }); }; rd.onerror = bad; rd.readAsDataURL(f); return;
      }
      if (!/^image\//.test(f.type)) return bad(new Error('Bitte ein Foto (JPG/PNG) oder eine PDF wählen.'));
      rd.onload = function () {
        var im = new Image();
        im.onload = function () {
          var mx = 2000, w = im.width, h = im.height, k = Math.min(1, mx / Math.max(w, h)), c = document.createElement('canvas');
          c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          ok({ data: c.toDataURL('image/jpeg', 0.86), type: 'image/jpeg', name: (f.name || 'rezept').replace(/\.\w+$/, '') + '.jpg' });
        };
        im.onerror = function () { bad(new Error('Das Bild konnte nicht geöffnet werden.')); };
        im.src = rd.result;
      };
      rd.onerror = bad; rd.readAsDataURL(f);
    });
  }
  function ov(html) {
    var o = document.getElementById('rzk-ov');
    if (!o) { o = document.createElement('div'); o.id = 'rzk-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Rezept auslesen'); document.body.appendChild(o); o.addEventListener('click', click); }
    o.innerHTML = '<div class="rzk-m">' + html + '</div>';
  }
  function close() { var o = document.getElementById('rzk-ov'); if (o) o.remove(); files = []; res = null; }
  function thumbs() { return '<div class="rzk-th">' + files.map(function (f) { return /^image/.test(f.type) ? '<img src="' + f.data + '" alt="Rezept">' : '<span>📄</span>'; }).join('') + '</div>'; }
  function run() {
    ov('<div class="rzk-h"><b>Rezept wird gelesen …</b><button class="rzk-x" data-rz="x" aria-label="Schließen">✕</button></div>' + thumbs() + '<div class="rzk-load"><div class="rzk-sp"></div>Die KI liest das Rezept – das dauert ein paar Sekunden.</div>');
    var c = sb(); if (!c) { ov('<p>Bitte zuerst anmelden.</p>'); return; }
    c.functions.invoke('plattform', { body: { action: 'rezept', images: files.map(function (f) { return f.data; }) } }).then(function (r) {
      var j = r.data || {};
      if (r.error && !j.error) { var ctx = r.error.context; return (ctx && ctx.json ? ctx.json() : Promise.resolve({})).then(function (x) { fail((x && x.error) || 'Verbindung fehlgeschlagen.'); }); }
      if (!j.ok) return fail(j.error || 'Das Rezept konnte nicht gelesen werden.');
      res = j.result || {}; form();
    }, function () { fail('Verbindung fehlgeschlagen. Bitte erneut versuchen.'); });
  }
  function fail(m) { ov('<div class="rzk-h"><b>Das hat nicht geklappt</b><button class="rzk-x" data-rz="x" aria-label="Schließen">✕</button></div>' + thumbs() + '<p style="font-weight:600">' + esc(m) + '</p><div class="rzk-f"><button class="btn btn-outline" data-rz="x">Schließen</button><button class="btn btn-primary" data-rz="again">Neues Foto</button></div>'); }
  function hm(r) { var a = Array.isArray(r.heilmittel) ? r.heilmittel : []; return a.map(function (x) { return x && (x.name || '') + (x.einheiten ? ' × ' + x.einheiten : ''); }).filter(Boolean).join(', '); }
  function same(p) {
    var n = function (s) { return String(s || '').trim().toLowerCase(); };
    if (!res) return false;
    if (n(p.nachname) !== n(res.nachname) || !n(res.nachname)) return false;
    if (res.geb && p.geb) return p.geb === res.geb;
    return n(p.vorname) === n(res.vorname);
  }
  function fld(id, label, val, type, full) { return '<div' + (full ? ' class="f"' : '') + '><label for="rz-' + id + '">' + esc(label) + '</label>' + (type === 'area' ? '<textarea id="rz-' + id + '">' + esc(val) + '</textarea>' : '<input id="rz-' + id + '" type="' + (type || 'text') + '" value="' + esc(val) + '">') + '</div>'; }
  function form() {
    var r = res, pl = []; try { pl = patienten || []; } catch (e) {}
    var match = -1; pl.forEach(function (p, i) { if (match < 0 && same(p)) match = i; });
    var icd = Array.isArray(r.icd10) ? r.icd10.join(', ') : (r.icd10 || '');
    var h = '<div class="rzk-h"><b>Rezept prüfen</b><button class="rzk-x" data-rz="x" aria-label="Schließen">✕</button></div>' + thumbs() +
      (r.lesbarkeit === 'schlecht' ? '<div class="rzk-warn">Das Foto war schwer zu lesen – bitte die Angaben besonders genau prüfen.</div>' : '<div class="rzk-warn" style="background:#E6EEFF;color:#2459E6">Bitte alles kurz prüfen – die KI kann sich verlesen.</div>') +
      '<div class="rzk-g">' +
      '<div class="rzk-who"><label><input type="radio" name="rzwho" value="new"' + (match < 0 ? ' checked' : '') + '> Neuen Patienten anlegen</label>' +
      (match >= 0 ? '<label><input type="radio" name="rzwho" value="' + match + '" checked> Zu ' + esc(pl[match].vorname + ' ' + pl[match].nachname) + ' hinzufügen (schon angelegt)</label>' : '') + '</div>' +
      '<div class="rzk-sec">Patient</div>' + fld('vorname', 'Vorname', r.vorname) + fld('nachname', 'Nachname', r.nachname) + fld('geb', 'Geburtsdatum', r.geb, 'date') +
      '<div><label for="rz-geschlecht">Geschlecht</label><select id="rz-geschlecht"><option value=""></option><option value="w"' + (r.geschlecht === 'w' ? ' selected' : '') + '>weiblich</option><option value="m"' + (r.geschlecht === 'm' ? ' selected' : '') + '>männlich</option><option value="d"' + (r.geschlecht === 'd' ? ' selected' : '') + '>divers</option></select></div>' +
      fld('strasse', 'Straße + Nr.', r.strasse, 'text', true) + fld('plz', 'PLZ', r.plz) + fld('ort', 'Ort', r.ort) +
      fld('telefon', 'Handynummer (steht meist nicht auf dem Rezept)', '', 'tel') + fld('email', 'E-Mail (optional)', '', 'email') +
      '<div class="rzk-sec">Versicherung</div>' + fld('kasse', 'Krankenkasse', r.kasse) + fld('versichertennr', 'Versicherten-Nr.', r.versichertennr) +
      '<div class="rzk-sec">Verordnung</div>' + fld('arzt', 'Arzt / Ärztin', [r.arzt, r.arzt_ort].filter(Boolean).join(', ')) + fld('datum', 'Ausgestellt am', r.datum, 'date') +
      fld('icd', 'ICD-10', icd) + fld('dg', 'Diagnosegruppe', r.diagnosegruppe) + fld('diagnose', 'Diagnose / Leitsymptomatik', [r.diagnose, r.leitsymptomatik].filter(Boolean).join(' – '), 'area', true) +
      fld('heilmittel', 'Heilmittel', hm(r) + (r.ergaenzend ? (hm(r) ? ', ' : '') + r.ergaenzend : '')) + fld('einheiten', 'Anzahl Einheiten', r.einheiten || '', 'number') + fld('frequenz', 'Frequenz', r.frequenz) +
      '<div class="rzk-chk"><label><input type="checkbox" id="rz-haus"' + (r.hausbesuch ? ' checked' : '') + '> Hausbesuch</label><label><input type="checkbox" id="rz-bericht"' + (r.therapiebericht ? ' checked' : '') + '> Therapiebericht</label><label><input type="checkbox" id="rz-dringlich"' + (r.dringlich ? ' checked' : '') + '> Dringlich (14 Tage)</label><label><input type="checkbox" id="rz-privat"' + (r.privat ? ' checked' : '') + '> Privatrezept</label></div>' +
      fld('hinweise', 'Hinweise', r.hinweise, 'area', true) + '</div>' +
      '<div class="rzk-f"><button class="btn btn-outline" data-rz="x">Abbrechen</button><button class="btn btn-primary" data-rz="save">Speichern & Akte öffnen</button></div>';
    ov(h);
  }
  function v(id) { var e = document.getElementById('rz-' + id); return e ? (e.type === 'checkbox' ? e.checked : String(e.value || '').trim()) : ''; }
  function save() {
    var who = (document.querySelector('input[name=rzwho]:checked') || {}).value || 'new';
    if (!v('vorname') && !v('nachname')) { alert('Bitte mindestens den Namen eintragen.'); return; }
    var pl; try { pl = patienten; } catch (e) { return; }
    if (who === 'new' && window.ppPlanAtLimit && ppPlanAtLimit()) return;
    var today = new Date().toISOString().split('T')[0], datum = v('datum') || today;
    var diag = [v('icd'), v('diagnose')].filter(Boolean).join(' – ');
    var idx = who === 'new' ? -1 : parseInt(who, 10), p = idx >= 0 ? pl[idx] : { id: Date.now(), rezepte: [], uebungen: [], dokumente: [], therapeut: '', art: '' };
    var set = function (k, val) { if (val !== '' && val != null && (idx < 0 || !p[k])) p[k] = val; };
    set('vorname', v('vorname')); set('nachname', v('nachname')); set('geb', v('geb')); set('geschlecht', v('geschlecht'));
    set('strasse', v('strasse')); set('plz', v('plz')); set('ort', v('ort')); set('telefon', v('telefon')); set('email', v('email'));
    set('kasse', v('kasse')); set('versichertennr', v('versichertennr')); set('arzt', v('arzt'));
    if (diag) p.diagnose = idx >= 0 && p.diagnose && p.diagnose.indexOf(diag) < 0 ? p.diagnose : (p.diagnose || diag);
    if (v('haus')) p.hausbesuch = true;
    p.rezepte = p.rezepte || []; p.dokumente = p.dokumente || [];
    var fotoId = Date.now();
    p.rezepte.push({ datum: datum, heilmittel: v('heilmittel'), einheiten: v('einheiten'), arzt: v('arzt'), diagnose: diag, sitzungen: 0, frequenz: v('frequenz'), diagnosegruppe: v('dg'),
      kasse: v('kasse'), hausbesuch: v('haus'), therapiebericht: v('bericht'), dringlich: v('dringlich'), privat: v('privat'), hinweise: v('hinweise'), foto: fotoId, quelle: 'KI-Scan' });
    var dstr = new Date(datum + 'T12:00:00').toLocaleDateString('de-DE');
    files.forEach(function (f, i) { p.dokumente.push({ id: fotoId + i, name: 'Rezept ' + dstr + (files.length > 1 ? ' (' + (i + 1) + ')' : '') + (/pdf/.test(f.type) ? '.pdf' : '.jpg'), type: f.type, size: Math.round(f.data.length * 0.75), data: f.data, datum: today }); });
    if (idx < 0) { pl.push(p); idx = pl.length - 1; } else pl[idx] = p;
    try { DB.set('patienten', pl); } catch (e) {}
    try {
      rezeptFotos.push({ id: fotoId, patient: (p.vorname + ' ' + p.nachname).trim(), datum: datum, einheiten: v('einheiten'), status: 'offen', notizen: [diag, v('heilmittel')].filter(Boolean).join(' · '), fileData: files[0].data, fileType: files[0].type });
      DB.set('rezepte_fotos', rezeptFotos);
    } catch (e) {}
    close();
    try { renderRezepte(); } catch (e) {} try { renderPatienten(); } catch (e) {}
    try { openPatientDetail(idx); } catch (e) {}
    if (!p.telefon) setTimeout(function () { alert('Gespeichert. Tipp: Trag noch die Handynummer ein (Bearbeiten), damit Terminerinnerungen ankommen.'); }, 400);
  }
  function click(e) {
    var b = e.target.closest('[data-rz]'); if (!b) { if (e.target.id === 'rzk-ov') close(); return; }
    var a = b.getAttribute('data-rz');
    if (a === 'x') close(); else if (a === 'save') save(); else if (a === 'again') { close(); var i = document.querySelector('[data-rzscan]'); if (i) i.click(); }
  }
})();
