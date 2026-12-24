// PhysioPro – KI-Vorschlag aus Befund und Bildgebung (MRT, Röntgen, CT, Ultraschall) in der Patientenakte.
// Die Bilder werden nur für die Auswertung gesendet und nicht gespeichert. In der Akte bleibt nur der freigegebene Vorschlag.
(function () {
  'use strict';
  function sb() { return window.PhysioSB || null; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ART = [['befund', 'Befundbericht'], ['mrt', 'MRT'], ['roentgen', 'Röntgen'], ['ct', 'CT'], ['us', 'Ultraschall']];
  var S = null; // { idx, art, imgs:[dataURL], consent, busy, res, pick:{} }
  var ic = function (p, s) { return '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var I = {
    doc: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    cam: '<path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>',
    warn: '<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    spark: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'
  };

  var css = document.createElement('style');
  css.textContent = [
    '.pbf-in{max-width:600px;margin:0 auto;padding:22px 18px 80px;display:flex;flex-direction:column;gap:16px}',
    '.pbf-in h2{font-size:1.6rem;font-weight:800;margin:0;letter-spacing:-.3px;color:var(--navy,#1B2230)}',
    '.pbf-sub{margin:0;color:var(--muted);line-height:1.45}',
    '.pbf-lbl{font-size:.82rem;font-weight:800;color:var(--muted)}',
    '.pbf-chips{display:flex;flex-wrap:wrap;gap:8px}.pbf-chip{min-height:42px;padding:0 16px;border-radius:999px;border:1px solid var(--border-strong,#C9CFD8);background:var(--white,#fff);font:inherit;font-weight:700;cursor:pointer;color:inherit}.pbf-chip.on{background:var(--primary,#2F66F0);border-color:var(--primary,#2F66F0);color:#fff}',
    '.pbf-box{background:var(--white,#fff);border:1px solid var(--border);border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:12px}',
    '.pbf-box.key{border:2px solid var(--primary,#2F66F0)}',
    '.pbf-h{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.05rem}.pbf-h .i{width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
    '.pbf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
    '.pbf-th{position:relative;aspect-ratio:1/1;border-radius:16px;overflow:hidden;background:#141A24}.pbf-th img{width:100%;height:100%;object-fit:cover}',
    '.pbf-th button{position:absolute;top:6px;right:6px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:18px;cursor:pointer}',
    '.pbf-add{aspect-ratio:1/1;border-radius:16px;border:2px dashed var(--border-strong,#C9CFD8);background:var(--white,#fff);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--primary);font-weight:700;font-size:.85rem;cursor:pointer}',
    '.pbf-btns{display:flex;gap:10px}.pbf-btns .btn{flex:1;min-height:46px;justify-content:center}',
    '.pbf-ok{display:flex;gap:12px;align-items:flex-start;background:var(--white,#fff);border:1px solid var(--border);border-radius:16px;padding:14px;line-height:1.4;cursor:pointer}.pbf-ok input{width:22px;height:22px;margin:0;flex-shrink:0;accent-color:var(--primary)}',
    '.pbf-go{min-height:54px;font-size:1rem;justify-content:center}',
    '.pbf-warn{background:#FFF1D1;color:#5C3D00;border-radius:16px;padding:12px 14px;display:flex;gap:10px;line-height:1.4;font-size:.92rem}.pbf-warn svg{flex-shrink:0;color:#8A5A00;margin-top:1px}',
    '.pbf-q label{display:flex;gap:10px;align-items:center;min-height:36px}.pbf-q input{width:20px;height:20px;accent-color:var(--primary)}',
    '.pbf-tags{display:flex;flex-wrap:wrap;gap:8px}.pbf-tags span{font-size:.85rem;font-weight:700;padding:7px 12px;border-radius:999px;background:#E6EEFF;color:#2F66F0}',
    '.pbf-ex{display:flex;gap:12px;align-items:center;background:var(--white,#fff);border:1px solid var(--border);border-radius:18px;padding:12px;cursor:pointer}.pbf-ex input{width:24px;height:24px;flex-shrink:0;accent-color:var(--primary)}',
    '.pbf-ex .ph{width:56px;height:56px;border-radius:14px;flex-shrink:0;background:#E6EEFF;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#2F66F0}.pbf-ex .ph img{width:100%;height:100%;object-fit:contain;background:#fff}',
    '.pbf-err{color:#B42318;font-weight:700}',
    '.pbf-load{display:flex;flex-direction:column;align-items:center;gap:14px;padding:60px 0;text-align:center;color:var(--muted);font-weight:700}',
    '.pbf-spin{width:46px;height:46px;border-radius:50%;border:5px solid #E6EEFF;border-top-color:var(--primary,#2F66F0);animation:pbfs 1s linear infinite}@keyframes pbfs{to{transform:rotate(360deg)}}',
    '.pbf-akte{display:flex;flex-direction:column;gap:8px;margin-bottom:16px}.pbf-akte .row{background:var(--white,#fff);border:1px solid var(--border);border-radius:14px;padding:10px 12px;font-size:.88rem;line-height:1.4}',
    '[data-theme="dark"] .pbf-warn{background:#3A2E14;color:#F5DFA8}'
  ].join('\n');
  document.head.appendChild(css);

  function ov() {
    var o = document.getElementById('pbf'); if (!o) { o = document.createElement('div'); o.id = 'pbf'; o.className = 'ppw'; document.body.appendChild(o); }
    o.classList.add('show'); return o;
  }
  window.pbfLast = function () { return S && S.res; };
  window.pbfClose = function () { var o = document.getElementById('pbf'); if (o) o.classList.remove('show'); S = null; };
  var TOP = '<div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="pbfClose()">Schließen</button></div>';
  function pat() { try { return patienten[S.idx]; } catch (e) { return null; } }
  function lib() { try { return (uebungen || []).filter(function (u) { return u && u.name; }); } catch (e) { return []; } }

  // ── Start aus der Akte ──
  window.pbfOpen = function (idx) {
    if (window.ppPlanGate && !ppPlanGate('ki_befund', 'Der KI-Vorschlag aus Befund und Bildgebung')) return;
    S = { idx: idx, art: 'befund', imgs: [], consent: false, busy: false, res: null, pick: {}, err: '' };
    draw();
  };
  function draw() {
    if (!S) return;
    var o = ov(), p = pat() || {};
    if (S.busy) { o.innerHTML = '<div class="pbf-in">' + TOP + '<div class="pbf-load"><div class="pbf-spin"></div>Die KI liest Befund und Aufnahmen …<br><span style="font-weight:500">Das dauert meist 10–30 Sekunden.</span></div></div>'; return; }
    if (S.res) return drawResult();
    var h = '<div class="pbf-in">' + TOP + '<div class="pbf-lbl">' + esc(((p.vorname || '') + ' ' + (p.nachname || '')).trim()) + '</div><h2>Befund &amp; Bildgebung</h2><p class="pbf-sub">Fotografiere den Befund und die Aufnahmen oder lade sie hoch. Die KI macht dir daraus einen Vorschlag, den du prüfst.</p>';
    h += '<div><div class="pbf-lbl" style="margin-bottom:8px">Was lädst du hoch?</div><div class="pbf-chips">' + ART.map(function (a) { return '<button class="pbf-chip' + (S.art === a[0] ? ' on' : '') + '" onclick="pbfArt(\'' + a[0] + '\')">' + a[1] + '</button>'; }).join('') + '</div></div>';
    h += '<div class="pbf-box key"><div class="pbf-h"><span class="i" style="background:#E6EEFF;color:#2F66F0">' + ic(I.doc) + '</span>Tipp: Befund vom Radiologen mitfotografieren</div><div style="font-size:.9rem;line-height:1.45">Der schriftliche Befund ist die sicherste Grundlage. Aus Fotos der Aufnahmen allein stellt die KI keine Diagnose.</div></div>';
    h += '<div><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px"><div class="pbf-lbl">Fotos</div><div class="pbf-lbl">' + S.imgs.length + ' / 6</div></div><div class="pbf-grid">' +
      S.imgs.map(function (src, i) { return '<div class="pbf-th"><img src="' + src + '" alt="Foto ' + (i + 1) + '"><button aria-label="Foto entfernen" onclick="pbfDel(' + i + ')">×</button></div>'; }).join('') +
      (S.imgs.length < 6 ? '<label class="pbf-add">' + ic('<path d="M12 5v14M5 12h14"/>', 22) + 'Hinzufügen<input type="file" accept="image/*" multiple hidden onchange="pbfFiles(this)"></label>' : '') + '</div>';
    h += '<div class="pbf-btns" style="margin-top:10px"><label class="btn btn-outline">' + ic(I.cam) + ' Kamera<input type="file" accept="image/*" capture="environment" hidden onchange="pbfFiles(this)"></label><label class="btn btn-outline">Galerie / Datei<input type="file" accept="image/*" multiple hidden onchange="pbfFiles(this)"></label></div></div>';
    h += '<div><div class="pbf-lbl" style="margin-bottom:8px">Zusatzinfo für die KI (optional, ohne Namen)</div><textarea id="pbf-info" rows="2" style="width:100%;box-sizing:border-box" placeholder="z. B. Schmerzen seit 3 Wochen, strahlt ins linke Bein">' + esc(S.info || '') + '</textarea></div>';
    h += '<label class="pbf-ok"><input type="checkbox" ' + (S.consent ? 'checked' : '') + ' onchange="pbfConsent(this.checked)"><span>Die Patientin / der Patient hat eingewilligt, dass die Bilder zur KI-Auswertung verarbeitet werden. Name und Gesicht sind nicht zu sehen.</span></label>';
    if (S.err) h += '<div class="pbf-err">' + esc(S.err) + '</div>';
    h += '<button class="btn btn-primary pbf-go" ' + (S.imgs.length && S.consent ? '' : 'disabled') + ' onclick="pbfRun()">' + ic(I.spark, 20) + ' Mit KI auswerten</button>';
    h += '<p class="pbf-sub" style="font-size:.82rem;text-align:center">Die Fotos werden nur für die Auswertung gesendet und nicht gespeichert.</p></div>';
    o.innerHTML = h;
  }
  window.pbfArt = function (a) { keepInfo(); S.art = a; draw(); };
  window.pbfConsent = function (v) { keepInfo(); S.consent = !!v; draw(); };
  window.pbfDel = function (i) { keepInfo(); S.imgs.splice(i, 1); draw(); };
  function keepInfo() { var t = document.getElementById('pbf-info'); if (t && S) S.info = t.value; }
  function shrink(file) {
    return new Promise(function (res) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          try { res(c.toDataURL('image/jpeg', 0.85)); } catch (e) { res(null); }
        };
        img.onerror = function () { res(null); };
        img.src = fr.result;
      };
      fr.onerror = function () { res(null); };
      fr.readAsDataURL(file);
    });
  }
  window.pbfFiles = function (inp) {
    keepInfo();
    var fs = Array.prototype.slice.call(inp.files || []).slice(0, 6 - S.imgs.length);
    Promise.all(fs.map(shrink)).then(function (list) {
      list.forEach(function (d) { if (d) S.imgs.push(d); });
      if (list.some(function (d) { return !d; })) S.err = 'Ein Bild konnte nicht gelesen werden (bitte JPG oder PNG).'; else S.err = '';
      draw();
    });
  };
  window.pbfRun = function () {
    keepInfo();
    var c = sb(); if (!c) { S.err = 'Bitte zuerst anmelden.'; return draw(); }
    S.busy = true; S.err = ''; draw();
    var L = lib().map(function (u) { return { name: u.name, cat: u.cat || '', kontra: u.kontra || '' }; });
    c.functions.invoke('plattform', { body: { action: 'befund', art: S.art, info: S.info || '', images: S.imgs, lib: L } }).then(function (r) {
      if (!S) return;
      S.busy = false;
      var d = r && r.data;
      if (r.error || !d || !d.ok) { S.err = (d && d.error) || 'Die Auswertung hat nicht geklappt. Bitte später erneut versuchen.'; return draw(); }
      S.res = d.result; S.pick = {};
      (S.res.uebungen || []).forEach(function (u) { S.pick[u.name] = true; });
      draw();
    }).catch(function () { if (!S) return; S.busy = false; S.err = 'Keine Verbindung. Bitte erneut versuchen.'; draw(); });
  };

  // ── Ergebnis ──
  function list(a) { return (Array.isArray(a) ? a : []).filter(Boolean); }
  function drawResult() {
    var r = S.res, p = pat() || {}, o = ov(), L = lib();
    var h = '<div class="pbf-in">' + TOP + '<div class="pbf-lbl">' + esc(((p.vorname || '') + ' ' + (p.nachname || '')).trim()) + (r.region ? ' · ' + esc(r.region) : '') + '</div><h2>KI-Vorschlag</h2>';
    h += '<div class="pbf-warn">' + ic(I.info, 20) + '<span><b>Vorschlag, keine Diagnose.</b> Du prüfst und entscheidest. Nichts geht ohne deine Freigabe an die Patientin.</span></div>';
    h += '<div class="pbf-box"><div class="pbf-h"><span class="i" style="background:#E6EEFF;color:#2F66F0">' + ic(I.doc) + '</span>Befund in einfachen Worten</div><div style="line-height:1.5">' + esc(r.zusammenfassung || '–') + '</div>' +
      (r.befund_zitat ? '<div style="font-size:.85rem;color:var(--muted);line-height:1.45">Aus dem Befund: „' + esc(r.befund_zitat) + '“</div>' : '') +
      (r.befund_lesbar === false ? '<div class="pbf-err" style="font-size:.9rem">Kein lesbarer Befundtext gefunden – bitte den schriftlichen Befund fotografieren.</div>' : '') + '</div>';
    var flags = list(r.warnzeichen), auff = list(r.auffaellig_im_befund);
    if (flags.length || auff.length) {
      h += '<div class="pbf-box"><div class="pbf-h"><span class="i" style="background:#FBE0DD;color:#B42318">' + ic(I.warn) + '</span>Erst Warnzeichen abfragen</div>';
      if (auff.length) h += '<div style="font-size:.9rem;line-height:1.45"><b>Im Befund auffällig:</b> ' + auff.map(esc).join('; ') + '</div>';
      h += '<div class="pbf-q">' + flags.map(function (f) { return '<label><input type="checkbox">' + esc(f) + '</label>'; }).join('') + '</div><div style="font-size:.85rem;color:var(--muted)">Trifft etwas zu: keine Übungen, ärztliche Abklärung empfehlen.</div></div>';
    }
    if (list(r.ziele).length || list(r.massnahmen).length) {
      h += '<div class="pbf-box"><div class="pbf-h"><span class="i" style="background:#DDF3EE;color:#0F6B5C">' + ic(I.goal) + '</span>Behandlungsvorschlag</div>' +
        (list(r.ziele).length ? '<div class="pbf-lbl">Ziele</div><div class="pbf-tags">' + list(r.ziele).map(function (z) { return '<span>' + esc(z) + '</span>'; }).join('') + '</div>' : '') +
        (list(r.massnahmen).length ? '<div class="pbf-lbl">Mögliche Maßnahmen</div><div style="line-height:1.5">' + list(r.massnahmen).map(esc).join(' · ') + '</div>' : '') + '</div>';
    }
    var ex = list(r.uebungen);
    if (ex.length) {
      h += '<div style="display:flex;flex-direction:column;gap:10px"><div class="pbf-h">Übungen aus deiner Bibliothek</div>' + ex.map(function (u, i) {
        var l = L.filter(function (x) { return x.name === u.name; })[0] || {};
        return '<label class="pbf-ex"><span class="ph">' + (l.foto ? '<img src="' + esc(l.foto) + '" alt="">' : ic('<rect x="2" y="9" width="3" height="6" rx="1"/><rect x="5" y="6" width="3" height="12" rx="1"/><rect x="16" y="6" width="3" height="12" rx="1"/><rect x="19" y="9" width="3" height="6" rx="1"/><path d="M8 12h8"/>', 24)) + '</span>' +
          '<span style="flex:1;min-width:0"><b>' + esc(u.name) + '</b><br><span style="font-size:.85rem;color:var(--muted)">' + esc(u.dosierung || l.sets || '') + (u.warum ? ' · ' + esc(u.warum) : '') + (l.kontra ? '<br>Kontraindikation: ' + esc(l.kontra) : '') + '</span></span>' +
          '<input type="checkbox" ' + (S.pick[u.name] ? 'checked' : '') + ' data-i="' + i + '" onchange="pbfPick(this)" aria-label="Übung übernehmen"></label>';
      }).join('') + '</div>';
    }
    if (r.hinweis) h += '<p class="pbf-sub" style="font-size:.85rem">' + esc(r.hinweis) + '</p>';
    h += '<button class="btn btn-primary pbf-go" onclick="pbfSave(true)">In die Akte übernehmen' + (ex.length ? ' (mit Übungen)' : '') + '</button>' +
      '<button class="btn btn-outline" style="min-height:48px;justify-content:center" onclick="pbfSave(false)">Nur Vorschlag speichern, keine Übungen</button>' +
      '<button class="btn btn-outline" style="min-height:44px;justify-content:center" onclick="pbfClose()">Verwerfen</button></div>';
    o.innerHTML = h;
  }
  window.pbfPick = function (el) { var u = list(S.res.uebungen)[+el.getAttribute('data-i')]; if (u) S.pick[u.name] = el.checked; };
  window.pbfSave = function (withEx) {
    var p = pat(); if (!p || !S.res) return;
    var r = S.res, added = [];
    if (withEx) {
      p.uebungen = Array.isArray(p.uebungen) ? p.uebungen : [];
      var have = {}; p.uebungen.forEach(function (u) { have[typeof u === 'string' ? u : u && u.name] = 1; });
      list(r.uebungen).forEach(function (u) {
        if (!S.pick[u.name] || have[u.name]) return;
        var l = lib().filter(function (x) { return x.name === u.name; })[0] || {};
        p.uebungen.push({ name: u.name, sets: u.dosierung || l.sets || '', datum: new Date().toISOString().split('T')[0] }); added.push(u.name);
      });
    }
    p.bildgebung = Array.isArray(p.bildgebung) ? p.bildgebung : [];
    p.bildgebung.unshift({ datum: new Date().toISOString(), art: S.art, region: r.region || '', zusammenfassung: r.zusammenfassung || '', ziele: list(r.ziele), massnahmen: list(r.massnahmen), uebungen: added, ki: true });
    try { DB.set('patienten', patienten); } catch (e) {}
    var idx = S.idx; pbfClose();
    try { if (window.currentPatientDetailIdx === idx || currentPatientDetailIdx === idx) renderPatientDetail(); } catch (e) {}
    // Ist die Person mit der Patienten-App verbunden, gehen die Übungen gleich raus (wie beim Zuweisen von Hand)
    if (added.length && typeof window.ptSend === 'function') setTimeout(function () { try { window.ptSend(true); } catch (e) {} }, 800);
  };

  // ── Bereich in der Patientenakte ──
  function section() {
    var i; try { i = currentPatientDetailIdx; } catch (e) { return; }
    var p; try { p = patienten[i]; } catch (e) { return; }
    var anchor = document.getElementById('pd-uebungen'); if (!p || !anchor) return;
    var box = document.getElementById('pd-bild');
    if (!box) { box = document.createElement('div'); box.id = 'pd-bild'; box.style.marginBottom = '16px'; anchor.parentNode.parentNode.insertBefore(box, anchor.parentNode.nextSibling); }
    var hist = (p.bildgebung || []).slice(0, 3);
    var NAME = {}; ART.forEach(function (a) { NAME[a[0]] = a[1]; });
    box.innerHTML = '<div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;color:var(--muted);margin-bottom:8px">Befund &amp; Bildgebung</div>' +
      '<button type="button" onclick="pbfOpen(' + i + ')" style="width:100%;display:flex;align-items:center;gap:12px;text-align:left;border:0;border-radius:16px;padding:14px 16px;background:#2F66F0;color:#fff;font:inherit;cursor:pointer;margin-bottom:10px">' +
        '<span style="width:40px;height:40px;border-radius:12px;background:#FFC857;color:#2F66F0;display:flex;align-items:center;justify-content:center;flex-shrink:0">' + ic(I.spark, 20) + '</span>' +
        '<span style="flex:1;min-width:0"><b style="display:block">MRT, Röntgen oder CT mit KI auswerten</b><span style="font-size:.85rem;opacity:.85">Befund fotografieren – Vorschlag mit Übungen aus deiner Bibliothek</span></span></button>' +
      (hist.length ? '<div class="pbf-akte">' + hist.map(function (b) {
        return '<div class="row"><b>' + esc(NAME[b.art] || 'Bildgebung') + (b.region ? ' · ' + esc(b.region) : '') + '</b> <span style="color:var(--muted)">' + new Date(b.datum).toLocaleDateString('de-DE') + ' · KI-Vorschlag</span><br>' + esc(b.zusammenfassung) +
          (b.ziele && b.ziele.length ? '<br><span style="color:var(--muted)">Ziele: ' + b.ziele.map(esc).join(', ') + '</span>' : '') + '</div>';
      }).join('') + '</div>' : '<div style="font-size:.85rem;color:var(--muted)">Noch nichts hinterlegt. Fotografiere Befund oder Aufnahmen für einen Behandlungsvorschlag.</div>');
  }
  (function hook() {
    if (typeof window.renderPatientDetail !== 'function') return setTimeout(hook, 300);
    var orig = window.renderPatientDetail;
    window.renderPatientDetail = function () { var r = orig.apply(this, arguments); try { section(); } catch (e) { console.warn(e); } return r; };
    try { renderPatientDetail = window.renderPatientDetail; } catch (e) {}
  })();
})();
