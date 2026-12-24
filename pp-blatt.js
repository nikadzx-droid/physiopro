/* PhysioPro – Übungsblatt ohne Patientendaten: Übungen auswählen → fertiges PDF öffnen, herunterladen, teilen oder drucken.
   Das PDF entsteht komplett auf dem Gerät (Seiten werden gezeichnet, Fotos immer ganz). Außerdem: Übungssuche für die Bibliothek. */
(function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tr(s) { try { return window.ppLang ? ppLang.t(s) : s; } catch (e) { return s; } }

  // ── Suche: Groß-/Kleinschreibung, Umlaute und Akzente egal, mehrere Wörter möglich ──
  function fold(s) { return String(s == null ? '' : s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/([aou])e/g, '$1'); }
  window.ppUebFind = function (list, q, cat) {
    var words = fold(q).split(/[\s,;]+/).filter(Boolean), hit = [];
    list.forEach(function (u, i) {
      if (!u || (cat && u.cat !== cat)) return;
      if (!words.length) { hit.push([0, i, u]); return; }
      var name = fold(u.name + ' ' + tr(u.name || '')), all = name + ' ' + fold([u.cat, tr(u.cat || ''), u.desc].join(' '));
      if (!words.every(function (w) { return all.indexOf(w) >= 0; })) return;
      hit.push([name.indexOf(words[0]) === 0 ? 0 : words.every(function (w) { return name.indexOf(w) >= 0; }) ? 1 : 2, i, u]);
    });
    return hit.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (h) { return h[2]; });
  };

  // ── Symbole ──
  function svg(p, s) { return '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var I = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
    open: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', dl: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>',
    share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.3M8.3 13.3l7.4 4.3"/>',
    print: '<path d="M7 8V4h10v4M7 17H5a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z"/>',
    dumb: '<path d="M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10"/>'
  };

  var css = document.createElement('style'); css.id = 'pbl-css';
  css.textContent =
    '#pbl-ov .pbl{width:min(980px,96vw);height:min(90vh,900px);height:min(90dvh,900px);display:flex;flex-direction:column;background:var(--white,#fff);color:var(--text,#0F1B3D);border-radius:28px;overflow:hidden;box-shadow:0 24px 60px rgba(31,64,140,.22)}' +
    '.pbl-h{display:flex;align-items:center;gap:10px;padding:16px 20px 12px;flex:none}.pbl-h h3{flex:1;min-width:0;margin:0;font-size:1.15rem;font-weight:800;color:var(--navy,#0F1B3D)}.pbl-h small{display:block;font-size:.82rem;font-weight:600;color:var(--muted,#5A6788);margin-top:2px}' +
    '.pbl-i{width:44px;height:44px;flex:none;border:1px solid var(--border,#DCE4F5);border-radius:13px;background:none;color:inherit;display:grid;place-items:center;cursor:pointer}.pbl-i:hover{background:var(--primary-faint,#F3F6FD)}' +
    '.pbl-t{display:flex;gap:10px;padding:0 20px 12px;flex:none}.pbl-t select{width:auto;max-width:42%;min-height:46px}' +
    '.pbl-m{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:3px 20px 16px}' +
    '.pbl-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}' +
    '.pbl-c{position:relative;display:flex;flex-direction:column;padding:0;border:2px solid var(--border,#DCE4F5);border-radius:18px;background:var(--white,#fff);color:inherit;font:inherit;text-align:left;cursor:pointer;overflow:hidden}.pbl-c.on{border-color:var(--primary,#2F66F0)}' +
    '.pbl-c .f{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:3/2;background:#fff;color:#A9B8DA;overflow:hidden}.pbl-c .f img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}' +
    '.pbl-c .n{display:block;padding:9px 11px 11px;font-weight:700;font-size:.88rem;line-height:1.3;overflow-wrap:anywhere}.pbl-c small{display:block;font-size:.76rem;font-weight:600;color:var(--muted,#5A6788);margin-top:2px}' +
    '.pbl-c .k{position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;background:var(--primary,#2F66F0);color:#fff;display:none;place-items:center}.pbl-c.on .k{display:grid}' +
    '.pbl-f{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 20px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--border,#DCE4F5);flex:none}.pbl-f .s{flex:1;min-width:0;font-weight:700;font-size:.9rem;color:var(--muted,#5A6788)}.pbl-f .s b{color:var(--primary,#2F66F0);font-size:1.1rem}' +
    '.pbl-f .btn{min-height:48px;display:inline-flex;align-items:center;justify-content:center;gap:8px}.pbl-f .btn[disabled]{opacity:.45;cursor:default}' +
    '.pbl-r{display:flex;align-items:center;gap:12px;border:1px solid var(--border,#DCE4F5);border-radius:18px;padding:10px;margin-bottom:10px}.pbl-r .f{position:relative;width:108px;height:76px;flex:none;border-radius:12px;background:#fff;display:grid;place-items:center;color:#A9B8DA;overflow:hidden}.pbl-r .f img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}' +
    '.pbl-r .d{flex:1;min-width:0}.pbl-r .d b{display:block;font-size:.92rem;line-height:1.3;margin-bottom:6px;overflow-wrap:anywhere}.pbl-r .d input{width:100%;box-sizing:border-box}.pbl-r .v{display:grid;grid-template-columns:44px 44px;gap:4px;flex:none}.pbl-r .v .pbl-i:last-child{grid-column:1/-1;width:100%;color:#B42318;border-color:transparent;background:#FDECEC}.pbl-i[disabled]{opacity:.3;cursor:default}' +
    '.pbl-p{display:grid;gap:16px;justify-items:center;background:var(--silver,#EEF2FB);border-radius:18px;padding:16px}.pbl-p img{width:100%;max-width:620px;height:auto;display:block;background:#fff;border-radius:6px;box-shadow:0 6px 20px rgba(15,35,90,.16)}' +
    '.pbl-e{padding:40px 16px;text-align:center;color:var(--muted,#5A6788);font-weight:600}.pbl-w{background:#FFF4E3;color:#7A4A06;border-radius:14px;padding:10px 14px;font-size:.88rem;font-weight:600;margin-bottom:12px}' +
    '.pbl-a{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:100%}.pbl-a .btn{padding-left:8px;padding-right:8px}' +
    '.pp-srch{position:relative;display:flex;align-items:center;flex:1 1 240px;min-width:0}.pp-srch>svg{position:absolute;left:14px;color:var(--muted,#5A6788);pointer-events:none}.pp-srch input{width:100%;box-sizing:border-box;min-height:46px;padding:10px 46px 10px 42px!important}.pp-srch input::-webkit-search-cancel-button{display:none}' +
    '.pp-srch button{position:absolute;right:3px;width:40px;height:40px;border:0;background:none;color:var(--muted,#5A6788);display:grid;place-items:center;cursor:pointer;border-radius:12px}.pp-srch button[hidden]{display:none}' +
    '.ub-foto{width:100%;aspect-ratio:3/2;background:#fff;overflow:hidden}.ub-foto img{width:100%;height:100%;object-fit:contain;display:block}' +
    '[data-theme="dark"] .pbl-r .v .pbl-i:last-child{background:#44232B;color:#FF9AA2}[data-theme="dark"] #pbl-ov .pbl{background:#161b2b}[data-theme="dark"] .pbl-c{background:#1E2438}' +
    '@media(max-width:760px){#pbl-ov .pbl{width:100%;height:100%;border-radius:0}.pbl-h{padding:calc(12px + env(safe-area-inset-top)) 14px 10px}.pbl-t{padding:0 14px 10px;flex-direction:column}.pbl-t .pp-srch{flex:none}.pbl-t select{width:100%;max-width:none}.pbl-m{padding:3px 14px 14px}.pbl-g{grid-template-columns:1fr 1fr;gap:10px}.pbl-f{padding:10px 14px calc(12px + env(safe-area-inset-bottom))}.pbl-r .f{width:84px;height:64px}.pbl-a{grid-template-columns:1fr 1fr}.pbl-p{padding:10px}' +
    '.ub-bar .pp-srch{flex:1 1 100%}.ub-bar>.btn{flex:1 1 40%!important}}';
  document.head.appendChild(css);

  // ── Suchfeld der Bibliothek: sucht in allen Kategorien, beim Leeren kommt die Kategorie zurück ──
  var keep = null;
  function setCat(v) { var s = document.getElementById('uebung-cat-filter'); if (!s || s.value === v) return false; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  window.ppUebSearch = function (el) {
    var x = document.getElementById('uebung-search-x'); if (x) x.hidden = !el.value;
    if (el.value.trim()) {
      if (keep === null) { keep = document.getElementById('uebung-cat-filter').value; if (setCat('')) return; }
    } else if (keep !== null) { var k = keep; keep = null; if (k && !document.getElementById('uebung-cat-filter').value && setCat(k)) return; }
    renderUebungen();
  };
  window.ppUebSearchClear = function () { var e = document.getElementById('uebung-search'); e.value = ''; window.ppUebSearch(e); e.focus(); };

  // ── Fenster ──
  var ov, step = 1, sel = [], q = '', cat = '', pdf = null, busy = 0;
  function lib() { try { return uebungen || []; } catch (e) { return []; } }
  function foto(u) { return u.foto ? '<img src="' + esc(u.foto) + '" alt="" loading="lazy" decoding="async">' : svg(I.dumb, 34); }
  function freePdf() { if (pdf) { pdf.pages.concat(pdf.url).forEach(function (u) { URL.revokeObjectURL(u); }); pdf = null; } }

  window.ppBlatt = function () {
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'pbl-ov'; ov.className = 'modal-overlay'; document.body.appendChild(ov);
      ov.addEventListener('click', click);
      ov.addEventListener('input', function (e) {
        if (e.target.id === 'pbl-q') { q = e.target.value; ov.querySelector('.pp-srch button').hidden = !q; grid(); }
        else if (e.target.dataset.sets) sel[+e.target.dataset.sets].sets = e.target.value;
      });
      ov.addEventListener('change', function (e) { if (e.target.id === 'pbl-cat') { cat = e.target.value; grid(); } });
    }
    sel = []; q = ''; cat = ''; step = 1; freePdf(); draw(); ov.classList.add('show');
  };
  function close() { busy++; ov.classList.remove('show'); freePdf(); ov.innerHTML = ''; }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov && ov.classList.contains('show')) close(); });

  function head(t, s, back) {
    return '<div class="pbl-h">' + (back ? '<button type="button" class="pbl-i" data-a="back" aria-label="Zurück">' + svg(I.back, 20) + '</button>' : '') +
      '<h3>' + t + '<small>' + s + '</small></h3><button type="button" class="pbl-i" data-close data-a="close" aria-label="Schließen">' + svg(I.x, 20) + '</button></div>';
  }
  function foot() {
    var f = ov.querySelector('.pbl-f'); if (!f) return;
    f.innerHTML = '<span class="s"><b>' + sel.length + '</b> <span>ausgewählt</span></span><button type="button" class="btn btn-primary" data-a="' + (step === 1 ? 'next' : 'make') + '"' + (sel.length ? '' : ' disabled') + '>' + (step === 1 ? 'Weiter' : 'PDF erstellen') + '</button>';
  }
  function grid() {
    var g = ov.querySelector('.pbl-m'); if (!g) return;
    var L = window.ppUebFind(lib(), q, cat);
    g.innerHTML = L.length ? '<div class="pbl-g">' + L.map(function (u) {
      var on = sel.some(function (s) { return s.u === u; });
      return '<button type="button" class="pbl-c' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-u="' + lib().indexOf(u) + '"><span class="f">' + foto(u) + '</span><span class="k">' + svg(I.check, 16) + '</span><span class="n"><span>' + esc(u.name) + '</span><small>' + esc(u.sets || '') + '</small></span></button>';
    }).join('') + '</div>' : '<div class="pbl-e">Keine Übungen gefunden</div>';
    g.scrollTop = 0;
  }
  function rows() {
    ov.querySelector('.pbl-m').innerHTML = sel.length ? sel.map(function (s, i) {
      return '<div class="pbl-r"><span class="f">' + foto(s.u) + '</span><div class="d"><b>' + esc(s.u.name) + '</b><input type="text" data-sets="' + i + '" value="' + esc(s.sets) + '" placeholder="z. B. 3 × 12" aria-label="Sätze und Wiederholungen"></div><div class="v">' +
        '<button type="button" class="pbl-i" data-a="up" data-i="' + i + '" aria-label="Nach oben"' + (i ? '' : ' disabled') + '>' + svg(I.up) + '</button><button type="button" class="pbl-i" data-a="dn" data-i="' + i + '" aria-label="Nach unten"' + (i < sel.length - 1 ? '' : ' disabled') + '>' + svg(I.down) + '</button>' +
        '<button type="button" class="pbl-i" data-a="rm" data-i="' + i + '" aria-label="Entfernen">' + svg(I.x) + '</button></div></div>';
    }).join('') : '<div class="pbl-e">Noch keine Übungen ausgewählt</div>';
  }
  function draw() {
    var h;
    if (step === 1) {
      var cats = []; lib().forEach(function (u) { if (u.cat && cats.indexOf(u.cat) < 0) cats.push(u.cat); });
      h = head('Übungsblatt erstellen', 'Ohne Patientendaten – Übungen antippen') + '<div class="pbl-t"><div class="pp-srch">' + svg(I.search) + '<input type="search" id="pbl-q" autocomplete="off" enterkeyhint="search" placeholder="Übung suchen …" aria-label="Übung suchen" value="' + esc(q) + '"><button type="button" data-a="clr" aria-label="Suche löschen"' + (q ? '' : ' hidden') + '>' + svg(I.x) + '</button></div>' +
        '<select id="pbl-cat" aria-label="Kategorie"><option value="">Alle Kategorien</option>' + cats.map(function (c) { return '<option value="' + esc(c) + '"' + (c === cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div><div class="pbl-m"></div><div class="pbl-f"></div>';
    } else if (step === 2) h = head('Auswahl prüfen', 'Reihenfolge und Wiederholungen anpassen', 1) + '<div class="pbl-m"></div><div class="pbl-f"></div>';
    else h = head('Übungsblatt', 'Fertig zum Weitergeben', 1) + '<div class="pbl-m"><div class="pbl-e">PDF wird erstellt …</div></div>';
    ov.innerHTML = '<div class="pbl" role="dialog" aria-modal="true" aria-label="Übungsblatt erstellen">' + h + '</div>';
    if (step === 1) grid(); if (step === 2) rows();
    foot();
  }
  function done(d) {
    ov.querySelector('.pbl-m').innerHTML = (d.miss ? '<div class="pbl-w">Einige Fotos konnten nicht geladen werden. Bitte Internetverbindung prüfen und das PDF neu erstellen.</div>' : '') +
      '<div class="pbl-p">' + d.pages.map(function (p) { return '<img src="' + p + '" alt="">'; }).join('') + '</div>';
    var f = document.createElement('div'); f.className = 'pbl-f';
    f.innerHTML = '<div class="pbl-a"><button type="button" class="btn btn-primary" data-a="share">' + svg(I.share) + '<span>Teilen</span></button><button type="button" class="btn btn-outline" data-a="dl">' + svg(I.dl) + '<span>Herunterladen</span></button>' +
      '<button type="button" class="btn btn-outline" data-a="open">' + svg(I.open) + '<span>Öffnen</span></button><button type="button" class="btn btn-outline" data-a="print">' + svg(I.print) + '<span>Drucken</span></button></div>';
    ov.firstChild.appendChild(f);
  }
  function save() { var a = document.createElement('a'); a.href = pdf.url; a.download = pdf.file.name; document.body.appendChild(a); a.click(); a.remove(); }

  function click(e) {
    if (e.target === ov) { if (!sel.length) close(); return; } // Auswahl nicht durch einen Klick daneben verlieren
    var c = e.target.closest('[data-u]');
    if (c) {
      var u = lib()[+c.dataset.u], k = -1; sel.forEach(function (s, i) { if (s.u === u) k = i; });
      if (k >= 0) sel.splice(k, 1); else sel.push({ u: u, sets: u.sets || '' });
      c.classList.toggle('on', k < 0); c.setAttribute('aria-pressed', k < 0); foot(); return;
    }
    var b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    var a = b.dataset.a, i = +b.dataset.i;
    if (a === 'close') close();
    else if (a === 'clr') { q = ''; var inp = ov.querySelector('#pbl-q'); inp.value = ''; b.hidden = true; grid(); inp.focus(); }
    else if (a === 'back') { busy++; freePdf(); step--; draw(); }
    else if (a === 'next') { step = 2; draw(); }
    else if (a === 'up' || a === 'dn') { var j = a === 'up' ? i - 1 : i + 1, t = sel[i]; sel[i] = sel[j]; sel[j] = t; rows(); }
    else if (a === 'rm') { sel.splice(i, 1); rows(); foot(); }
    else if (a === 'make') {
      step = 3; draw(); var my = ++busy;
      build(sel).then(function (d) { if (my !== busy) { d.pages.concat(d.url).forEach(function (x) { URL.revokeObjectURL(x); }); return; } pdf = d; done(d); }).catch(function (err) {
        console.warn(err); if (my === busy) ov.querySelector('.pbl-m').innerHTML = '<div class="pbl-e">Das PDF konnte nicht erstellt werden. Bitte erneut versuchen.</div>';
      });
    }
    else if (!pdf) return;
    else if (a === 'dl') save();
    else if (a === 'open') { if (!window.open(pdf.url, '_blank')) save(); }
    else if (a === 'print') print();
    else if (a === 'share') {
      var can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [pdf.file] })); } catch (x) {}
      if (can) navigator.share({ files: [pdf.file], title: 'Übungsplan' }).catch(function (x) { if (x && x.name !== 'AbortError' && pdf) save(); });
      else { save(); alert('Teilen wird von diesem Browser nicht unterstützt. Das PDF wurde stattdessen heruntergeladen.'); }
    }
  }
  function print() {
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f); var w = f.contentWindow, d = w.document;
    d.open(); d.write('<!doctype html><html lang="de"><head><title>Übungsplan</title><style>@page{size:A4;margin:0}html,body{margin:0}img{display:block;width:100%;max-height:100vh;object-fit:contain;break-after:page;break-inside:avoid}img:last-child{break-after:auto}</style></head><body>' + pdf.pages.map(function (p) { return '<img src="' + p + '">'; }).join('') + '</body></html>'); d.close();
    Promise.all([].map.call(d.images, function (m) { return m.decode().catch(function () {}); })).then(function () { w.focus(); w.print(); setTimeout(function () { f.remove(); }, 60000); });
  }

  // ── PDF: A4-Seiten zeichnen (200 dpi) und als JPEG in ein PDF legen ──
  var W = 1654, H = 2339, M = 118, FONT = '"Plus Jakarta Sans",Arial,sans-serif';
  function wrap(g, text, max) {
    var out = [];
    String(text || '').split(/\n+/).forEach(function (par) {
      var line = '';
      par.trim().split(/\s+/).forEach(function (w) {
        while (g.measureText(w).width > max && w.length > 1) { var n = w.length; while (n > 1 && g.measureText(w.slice(0, n)).width > max) n--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
        var t = line ? line + ' ' + w : w;
        if (g.measureText(t).width > max) { out.push(line); line = w; } else line = t;
      });
      if (line) out.push(line);
    });
    return out;
  }
  function load(src) {
    return fetch(src).then(function (r) { if (!r.ok) throw new Error('foto'); return r.blob(); }).then(function (b) {
      return new Promise(function (res, rej) { var u = URL.createObjectURL(b), m = new Image(); m.onload = function () { URL.revokeObjectURL(u); res(m); }; m.onerror = function () { URL.revokeObjectURL(u); rej(new Error('foto')); }; m.src = u; });
    });
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function toJpg(c) { return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('jpg')); }, 'image/jpeg', 0.88); }); }

  async function build(list) {
    list = list.map(function (s) { return { u: s.u, sets: s.sets }; });
    try { await Promise.all(['400', '600', '800'].map(function (w) { return document.fonts.load(w + ' 30px "Plus Jakarta Sans"'); })); } catch (e) {}
    var miss = 0, imgs = await Promise.all(list.map(function (s) { return s.u.foto ? load(s.u.foto).catch(function () { miss++; return null; }) : null; }));
    var c = document.createElement('canvas'), g = c.getContext('2d'), blobs = [], y, PW = 620, PH = 440, bottom = H - 130;
    c.width = W; c.height = H; g.textBaseline = 'alphabetic';
    function f(w, s) { g.font = w + ' ' + s + 'px ' + FONT; }
    function page() {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); y = M;
      if (!blobs.length) { g.fillStyle = '#0F1B3D'; f(800, 62); g.fillText('Übungsplan', M, y + 50); y += 90; g.fillStyle = '#2F66F0'; g.fillRect(M, y, W - 2 * M, 5); y += 45; }
    }
    async function flush() { g.fillStyle = '#5A6788'; f(400, 24); g.textAlign = 'right'; g.fillText('Seite ' + (blobs.length + 1), W - M, H - 70); g.textAlign = 'left'; blobs.push(await toJpg(c)); }
    page();
    for (var i = 0; i < list.length; i++) {
      var u = list[i].u, m = imgs[i], iw = 0, ih = 0;
      if (m) { var k = Math.min(PW / m.naturalWidth, PH / m.naturalHeight); iw = Math.round(m.naturalWidth * k); ih = Math.round(m.naturalHeight * k); }
      var tx = m ? M + PW + 48 : M, tw = W - M - tx, T = [];
      f(800, 36); wrap(g, (i + 1) + '. ' + u.name, tw).forEach(function (l) { T.push([l, 800, 36, 46, '#0F1B3D']); });
      f(800, 32); wrap(g, list[i].sets, tw).forEach(function (l) { T.push([l, 800, 32, 46, '#2459E6']); });
      f(400, 29); wrap(g, u.desc, tw).forEach(function (l) { T.push([l, 400, 29, 42, '#26324F']); });
      if (u.kontra) { f(600, 26); wrap(g, 'Vorsicht: ' + u.kontra, tw).forEach(function (l, n) { T.push([l, 600, 26, 37 + (n ? 0 : 8), '#B42318']); }); }
      var th = T.reduce(function (a, l) { return a + l[3]; }, 0);
      if (y + Math.min(Math.max(th, ih), bottom - M) > bottom) { await flush(); page(); }
      var top = y, ty = y, low = y + ih;
      if (m) { g.drawImage(m, M + (PW - iw) / 2, top, iw, ih); g.strokeStyle = '#DCE4F5'; g.lineWidth = 2; rr(g, M + (PW - iw) / 2, top, iw, ih, 14); g.stroke(); }
      for (var j = 0; j < T.length; j++) {
        if (ty + T[j][3] > bottom) { await flush(); page(); ty = y; low = y; }
        ty += T[j][3]; g.fillStyle = T[j][4]; f(T[j][1], T[j][2]); g.fillText(T[j][0], tx, ty - 10);
      }
      y = Math.max(ty, low) + 34;
      if (i < list.length - 1) { g.fillStyle = '#E3E9F5'; g.fillRect(M, y, W - 2 * M, 2); y += 36; }
    }
    await flush(); c.width = c.height = 1;
    var d = new Date(), day = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    var file = new File([await toPdf(blobs)], 'Uebungsplan_' + day + '.pdf', { type: 'application/pdf' });
    return { file: file, url: URL.createObjectURL(file), pages: blobs.map(function (b) { return URL.createObjectURL(b); }), miss: miss };
  }
  async function toPdf(blobs) {
    var enc = new TextEncoder(), parts = [], len = 0, off = [], n = blobs.length;
    function add(x) { if (typeof x === 'string') x = enc.encode(x); parts.push(x); len += x.length; }
    function obj(id, s) { off[id] = len; add(id + ' 0 obj\n' + s + '\nendobj\n'); }
    function stream(id, dict, data) { off[id] = len; add(id + ' 0 obj\n<<' + dict + '/Length ' + data.length + '>>\nstream\n'); add(data); add('\nendstream\nendobj\n'); }
    add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, '<</Type/Pages/Count ' + n + '/Kids[' + blobs.map(function (b, i) { return (4 + i * 3) + ' 0 R'; }).join(' ') + ']>>');
    obj(3, '<</Title(Uebungsplan)/Producer(PhysioPro)>>');
    for (var i = 0; i < n; i++) {
      var p = 4 + i * 3, jpg = new Uint8Array(await blobs[i].arrayBuffer());
      obj(p, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ' + (p + 2) + ' 0 R>>>>/Contents ' + (p + 1) + ' 0 R>>');
      stream(p + 1, '', enc.encode('q 595.28 0 0 841.89 0 0 cm /I Do Q'));
      stream(p + 2, '/Type/XObject/Subtype/Image/Width ' + W + '/Height ' + H + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode', jpg);
    }
    var x = len, tot = 4 + n * 3;
    add('xref\n0 ' + tot + '\n0000000000 65535 f \n'); for (var o = 1; o < tot; o++) add(('000000000' + off[o]).slice(-10) + ' 00000 n \n');
    add('trailer\n<</Size ' + tot + '/Root 1 0 R/Info 3 0 R>>\nstartxref\n' + x + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
})();
