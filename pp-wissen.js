// PhysioPro Wissen – Krankheitsbilder für Patient:innen, Studierende und Physios.
// Ein Renderer für alle: die drei Apps (mount) und die öffentlichen Seiten unter /wissen/ (wissen/build.mjs).
(function (root) {
  'use strict';
  var V = '2', idx = null, arts = {}, loading = null, S = { k: '', a: '', q: '' }, pos = {};
  // Fotos zu Artikeln: liegen öffentlich lesbar im Speicher des Admin-Kontos, nur dieses Konto darf dort schreiben.
  // bilder.json: { "<artikel>": { "titel": "<Adresse>", "<abschnitt>": "<Adresse>" } }
  var OWNER = '738d5b43-3fff-48e7-85ce-c3bc4d6bf710', ORD = OWNER + '/wissen/', PUB = 'https://unqodusmfnioetpcexab.supabase.co/storage/v1/object/public/avatars/' + ORD;
  var BILD = {}, bildP = null, edit = false, darf = false, busy = '', meld = {};
  var STIL = ' Ilustración médica realista y limpia, dibujo en tonos grises con la zona importante en rojo anaranjado, fondo blanco puro, luz suave, anatomía correcta, formato horizontal 16:9, alta resolución. Sin texto, sin letras, sin números, sin logotipos y sin marcas de agua.';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(p, s) { return '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    ortho: '<path d="M7.5 3a2.5 2.5 0 0 0-2 4 2.500 2.500 0 0 0 2.800 3.200l5.500 5.500A2.500 2.500 0 0 0 17 18.500a2.500 2.500 0 1 0 1.500-4.500 2.500 2.500 0 0 0-2.800-.2l-5.500-5.500A2.500 2.500 0 0 0 7.500 3z"/>',
    innere: '<path d="M12 4v7M12 11c-1.500 0-2.500 1-3 2M12 11c1.500 0 2.500 1 3 2"/><path d="M8.500 6C5.500 6 3 12 3 16.500 3 19 4.300 20 6 20c2 0 3-1.200 3-3.500V8c0-1.200 0-2-.5-2zM15.500 6C18.500 6 21 12 21 16.500c0 2.500-1.300 3.500-3 3.500-2 0-3-1.200-3-3.500V8c0-1.200 0-2 .5-2z"/>',
    neuro: '<path d="M12 5a3 3 0 0 0-5.800-1A3 3 0 0 0 4 8.500 3.500 3.500 0 0 0 4 15a3.500 3.500 0 0 0 4 4.500 2.500 2.500 0 0 0 4-1.500zM12 5a3 3 0 0 1 5.800-1A3 3 0 0 1 20 8.500 3.500 3.500 0 0 1 20 15a3.500 3.500 0 0 1-4 4.500 2.500 2.500 0 0 1-4-1.500z"/>',
    kardio: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/><path d="M4.500 12H9l1.500-3 2.500 5 1.500-2h5"/>',
    rheuma: '<path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8a7 7 0 0 1-7 7c-3 0-4.500-1.500-6-4l-1.500-3a1.500 1.500 0 0 1 2.500-1.500z"/>',
    paed: '<circle cx="12" cy="6" r="3"/><path d="M12 9v6M7 12h10M12 15l-3 6M12 15l3 6"/>',
    geri: '<circle cx="10" cy="5" r="2.500"/><path d="M10 8v6l-3 7M10 14l3 7M10 10l5 3M16 12v9"/>',
    gyn: '<circle cx="12" cy="8" r="5"/><path d="M12 13v8M9 18h6"/>',
    sport: '<circle cx="14" cy="4.500" r="2"/><path d="M8 9l4-2 3 3 3 1M12 7l-2 6 4 3v5M10 13l-2 4H4"/>',
    schmerz: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
    foto: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.500"/>',
    chev: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 18l-6-6 6-6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.800-3.800"/>',
    warn: '<path d="M12 3L2 20h20z"/><path d="M12 10v4M12 17v.01"/>', dumb: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>', home: '<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z"/>', pro: '<path d="M4 5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1-2-2z"/><path d="M8 8h8M8 12h8"/>'
  };
  function inl(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[(\d{1,2})\]/g, '<a class="ref" href="#kbw-q$1" aria-label="Quelle $1">[$1]</a>'); }
  function md(t) {
    return String(t || '').trim().split(/\n{2,}/).map(function (b) {
      var L = b.split('\n'), m;
      if ((m = b.match(/^###\s+(.*)$/))) return '<h3>' + inl(m[1]) + '</h3>';
      if (/^- /.test(L[0])) return '<ul>' + L.map(function (l) { return '<li>' + inl(l.replace(/^- /, '')) + '</li>'; }).join('') + '</ul>';
      if (/^\d+\. /.test(L[0])) return '<ol>' + L.map(function (l) { return '<li>' + inl(l.replace(/^\d+\. /, '')) + '</li>'; }).join('') + '</ol>';
      return '<p>' + inl(L.join(' ')) + '</p>';
    }).join('');
  }
  function ab(t) { return String(t).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function sicher(u) { return typeof u === 'string' && u.indexOf(PUB) === 0 ? u : ''; }
  function ladeBilder(neu) {
    if (bildP && !neu) return bildP;
    bildP = fetch(PUB + 'bilder.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (r.ok) return r.json(); if (r.status === 400 || r.status === 404) return {}; throw new Error(r.status); }).then(function (d) { BILD = d && typeof d === 'object' ? d : {}; });
    bildP.catch(function () { bildP = null; });
    return bildP;
  }
  // Platz für ein Foto: ohne Foto unsichtbar, im Bearbeiten-Modus mit Knöpfen
  function slotInner(slug, k, name, prompt) {
    var u = sicher((BILD[slug] || {})[k]), h = u ? '<figure><img src="' + esc(u) + '" alt="' + esc(name) + '"></figure>' : '';
    if (!edit || !darf) return h;
    var b = busy === k;
    return h + '<div class="kbw-ed"><b>' + (k === 'titel' ? 'Titelbild' : 'Foto unter diesem Abschnitt') + '</b><div>' +
      '<label class="kbw-btn' + (b ? ' off' : '') + '">' + svg(IC.foto, 18) + (b ? 'Wird gespeichert …' : u ? 'Ersetzen' : 'Foto hinzufügen') + '<input type="file" accept="image/*" data-w-file="' + k + '"' + (busy ? ' disabled' : '') + '></label>' +
      (u ? '<button type="button" class="kbw-btn g" data-w-weg="' + k + '"' + (busy ? ' disabled' : '') + '>Entfernen</button>' : '') +
      (prompt ? '<button type="button" class="kbw-btn g" data-w-prompt="' + k + '">Prompt für Gemini kopieren</button>' : '') + '</div>' + (meld[k] ? '<small role="status">' + esc(meld[k]) + '</small>' : '') + '</div>';
  }
  function promptFuer(a, k) { var B = a.bilder || [], b = k === 'titel' ? B[0] : null; if (!b) a.abschnitte.forEach(function (s) { if (s.bild && ab(s.titel) === k) b = B[s.bild - 1]; }); return b ? b.prompt + STIL : ''; }
  function slot(a, k, name) { return '<div class="kbw-slot" data-w-slot="' + k + '" data-w-name="' + esc(name) + '">' + slotInner(a.slug, k, name, promptFuer(a, k)) + '</div>'; }
  function kat(id) { return idx.kategorien.filter(function (k) { return k.id === id; })[0] || { id: '', name: '' }; }
  function card(a) {
    var cov = sicher((BILD[a.slug] || {}).titel);
    return '<a class="kbw-card" data-w-a="' + esc(a.slug) + '" href="/wissen/' + esc(a.slug) + '/">' +
      (cov ? '<img src="' + esc(cov) + '" alt="" loading="lazy">' : '<span class="kbw-ph">' + svg(IC[a.kat] || IC.pro, 34) + '</span>') +
      '<span class="kbw-ct"><small>' + esc(kat(a.kat).name) + '</small><b>' + esc(a.titel) + '</b><span>' + esc(a.kurz) + '</span></span></a>';
  }
  function hits(q) { q = q.toLowerCase().trim(); return idx.artikel.filter(function (a) { return !q || (a.titel + ' ' + a.kurz + ' ' + (a.stichworte || []).join(' ') + ' ' + kat(a.kat).name).toLowerCase().indexOf(q) >= 0; }); }
  function grid(L) { return L.length ? '<div class="kbw-grid">' + L.map(card).join('') + '</div>' : '<p class="kbw-empty">Kein Artikel gefunden.</p>'; }
  function results() {
    if (S.q.trim()) return '<h2>Suchergebnisse</h2>' + grid(hits(S.q));
    return '<h2>Fachgebiete</h2><div class="kbw-kats">' + idx.kategorien.map(function (k) {
      var n = idx.artikel.filter(function (a) { return a.kat === k.id; }).length;
      return '<button type="button" class="kbw-kat" data-w-k="' + k.id + '"' + (n ? '' : ' disabled') + '><span class="kbw-ki">' + svg(IC[k.id], 24) + '</span><b>' + esc(k.name) + '</b><small>' + (n ? n + ' Artikel' : 'Folgt bald') + '</small></button>';
    }).join('') + '</div><h2>Neueste Artikel</h2>' + grid(idx.artikel.slice(0, 8));
  }
  function homeHtml() {
    return '<div class="kbw"><div class="kbw-srch">' + svg(IC.search, 19) + '<input type="search" id="kbw-q" autocomplete="off" placeholder="Krankheitsbild suchen …" aria-label="Krankheitsbild suchen" value="' + esc(S.q) + '"></div><div id="kbw-r">' + results() + '</div></div>';
  }
  function backBtn(t) { return '<button type="button" class="kbw-back" data-w-back>' + svg(IC.back, 18) + esc(t) + '</button>'; }
  function katHtml(id) { var k = kat(id); return '<div class="kbw">' + backBtn('Alle Fachgebiete') + '<h1>' + esc(k.name) + '</h1>' + grid(idx.artikel.filter(function (a) { return a.kat === id; })) + '</div>'; }
  // o: { rolle: 'physio'|'student'|'patient'|'web', foto: function (name) -> Adresse, fotos: {} }
  function artikelHtml(a, o) {
    o = o || {};
    var F = o.fotos || (idx && idx.fotos) || {}, pro = o.rolle === 'physio' || o.rolle === 'student';
    var ex = (a.uebungen || []).map(function (u) {
      var f = (o.foto && o.foto(u.name)) || F[u.name] || '';
      return '<div class="kbw-ex">' + (f ? '<img src="' + esc(f) + '" alt="' + esc(u.name) + '" loading="lazy" onerror="this.remove()">' : '') + '<div><h3>' + esc(u.titel || u.name) + '</h3><span class="kbw-pill">' + esc(u.dosis) + '</span>' + (u.phase ? '<span class="kbw-pill g">' + esc(u.phase) + '</span>' : '') + '<p>' + inl(u.text) + '</p>' + (u.vorsicht ? '<p class="v"><strong>Achte darauf:</strong> ' + inl(u.vorsicht) + '</p>' : '') + '</div></div>';
    }).join('');
    var d = String(a.datum || '').split('-').reverse().join('.');
    return slot(a, 'titel', a.titel) + '<h1>' + esc(a.titel) + '</h1><p class="kbw-meta">' + (a.geprueft ? 'Fachlich geprüft: ' + esc(a.geprueft) : 'Mit KI-Unterstützung aus den unten genannten Quellen erstellt') + ' · Stand ' + esc(d) + '</p>' +
      '<p class="kbw-intro">' + inl(a.intro) + '</p>' +
      (a.notfall ? '<div class="kbw-warn hot"><h2>' + svg(IC.warn, 20) + esc(a.notfall.titel) + '</h2>' + md(a.notfall.text) + '</div>' : '') +
      a.abschnitte.map(function (s) { return '<h2>' + esc(s.titel) + '</h2>' + md(s.text) + slot(a, ab(s.titel), s.titel); }).join('') +
      '<h2>Übungen für zu Hause</h2><p>' + inl(a.uebungIntro) + '</p><div class="kbw-exs">' + ex + '</div>' +
      '<div class="kbw-warn"><h2>' + svg(IC.warn, 20) + 'Wann ärztlich abklären?</h2>' + md(a.warnzeichen) + '</div>' +
      '<details class="kbw-pro"' + (pro ? ' open' : '') + '><summary>' + svg(IC.pro, 20) + 'Fachwissen für Physios und Studierende</summary>' + md(a.fach) + '</details>' +
      '<section class="kbw-qu"><h2>Quellen</h2><ol>' + a.quellen.map(function (q, i) { return '<li id="kbw-q' + (i + 1) + '">' + esc(q.von) + ': <a href="' + esc(q.url) + '" target="_blank" rel="noopener nofollow">' + esc(q.titel) + '</a></li>'; }).join('') + '</ol></section>' +
      '<p class="kbw-note">Dieser Artikel dient der allgemeinen Information und ersetzt keine ärztliche oder physiotherapeutische Untersuchung. Vorgaben deiner Klinik oder deiner Praxis haben immer Vorrang.</p>';
  }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function css() { if (document.getElementById('kbw-css')) return; var l = document.createElement('link'); l.id = 'kbw-css'; l.rel = 'stylesheet'; l.href = '/pp-wissen.css?v=' + V; document.head.appendChild(l); }

  var host = null, opt = {};
  function key() { return S.a ? 'a:' + S.a : 'k:' + S.k; }
  function draw() {
    if (!host || !host.isConnected) return;
    if (!idx) {
      host.innerHTML = '<div class="kbw"><p class="kbw-empty">Lädt …</p></div>';
      if (!loading) loading = get('/wissen/daten/index.json').then(function (d) { return ladeBilder().catch(function () {}).then(function () { idx = d; loading = null; draw(); }); }, function () { loading = null; if (host) host.innerHTML = '<div class="kbw"><p class="kbw-empty">Artikel konnten nicht geladen werden.</p><button type="button" class="kbw-back" data-w-retry>Erneut versuchen</button></div>'; });
      return;
    }
    if (S.a) {
      var a = arts[S.a], want = S.a;
      if (!a) { host.innerHTML = '<div class="kbw"><p class="kbw-empty">Lädt …</p></div>'; get('/wissen/daten/' + encodeURIComponent(want) + '.json').then(function (d) { arts[want] = d; if (S.a === want) draw(); }, function () { if (S.a === want) { S.a = ''; draw(); } }); return; }
      host.innerHTML = '<div class="kbw kbw-art">' + '<div class="kbw-bar">' + backBtn(S.k ? kat(S.k).name : 'Alle Artikel') + (darf ? '<button type="button" class="kbw-back" data-w-edit aria-pressed="' + edit + '">' + svg(IC.foto, 18) + (edit ? 'Fertig' : 'Fotos bearbeiten') + '</button>' : '') + '</div>' + artikelHtml(a, opt) + '</div>';
    } else host.innerHTML = S.k ? katHtml(S.k) : homeHtml();
  }
  function neuZeichnen() { var y = window.scrollY; draw(); window.scrollTo(0, y); }
  function verkleinern(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var f = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * f); c.height = Math.round(im.height * f);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('Bild konnte nicht gelesen werden')); }, 'image/jpeg', .86);
      };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('Dieses Bildformat geht nicht. Bitte JPG oder PNG nehmen')); };
      im.src = u;
    });
  }
  function ok(r) { if (r.error) throw r.error; return r; }
  // Neuesten Stand holen, ändern, speichern. Lässt sich der Stand nicht lesen, wird nichts überschrieben.
  function sichern(slug, k, url) {
    var st = opt.sb().storage.from('avatars');
    return st.list(OWNER + '/wissen', { limit: 1000, search: 'bilder.json' }).then(ok).then(function (r) {
      var da = (r.data || []).some(function (x) { return x.name === 'bilder.json'; });
      if (!da) return {};
      return fetch(PUB + 'bilder.json?t=' + Date.now(), { cache: 'no-store' }).then(function (x) { if (!x.ok) throw new Error('Speicherstand nicht lesbar'); return x.json(); });
    }).then(function (d) {
      d[slug] = d[slug] || {}; if (url) d[slug][k] = url; else delete d[slug][k];
      return st.upload(ORD + 'bilder.json', new Blob([JSON.stringify(d)], { type: 'application/json' }), { contentType: 'application/json', cacheControl: '0', upsert: true }).then(ok).then(function () { BILD = d; });
    });
  }
  function speichere(k, p) {
    busy = k; meld = {}; neuZeichnen();
    p.then(function () { meld[k] = 'Gespeichert. Jetzt für alle sichtbar.'; }, function (e) { meld[k] = 'Nicht gespeichert: ' + (e && e.message || e); }).then(function () { busy = ''; neuZeichnen(); });
  }
  function onChange(e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-w-file'), f = k && e.target.files[0], slug = S.a; if (!f || busy || !darf) return;
    speichere(k, verkleinern(f).then(function (b) { var n = slug + '-' + k + '-' + Date.now() + '.jpg'; return opt.sb().storage.from('avatars').upload(ORD + n, b, { contentType: 'image/jpeg' }).then(ok).then(function () { return sichern(slug, k, PUB + n); }); }));
  }
  function pruefeRecht() {
    if (darf || !opt.sb || !opt.sb()) return;
    opt.sb().auth.getSession().then(function (r) { var u = r.data && r.data.session && r.data.session.user; if (u && u.id === OWNER) { darf = true; if (S.a) neuZeichnen(); } }, function () {});
  }
  function goto(n) { edit = n.a ? edit : false; meld = {}; pos[key()] = window.scrollY; S.k = n.k; S.a = n.a; draw(); window.scrollTo(0, n.back ? pos[key()] || 0 : 0); }
  function onClick(e) {
    var x;
    if ((x = e.target.closest('[data-w-a]'))) { e.preventDefault(); goto({ k: S.k, a: x.getAttribute('data-w-a') }); }
    else if ((x = e.target.closest('[data-w-k]'))) goto({ k: x.getAttribute('data-w-k'), a: '' });
    else if (e.target.closest('[data-w-back]')) goto({ k: S.a ? S.k : '', a: '', back: 1 });
    else if (e.target.closest('[data-w-retry]')) draw();
    else if (e.target.closest('[data-w-edit]')) { edit = !edit; meld = {}; neuZeichnen(); }
    else if ((x = e.target.closest('[data-w-weg]'))) { var k = x.getAttribute('data-w-weg'), sl = S.a; ppAsk('Foto entfernen?', { del: 1 }).then(function (y) { if (y) speichere(k, sichern(sl, k, '')); }); }
    else if ((x = e.target.closest('[data-w-prompt]'))) { var pk = x.getAttribute('data-w-prompt'); navigator.clipboard.writeText(promptFuer(arts[S.a], pk)).then(function () { meld = {}; meld[pk] = 'Prompt kopiert. Jetzt in Gemini einfügen.'; neuZeichnen(); }, function () { meld = {}; meld[pk] = promptFuer(arts[S.a], pk); neuZeichnen(); }); }
    else if ((x = e.target.closest('a.ref'))) { e.preventDefault(); var t = document.getElementById(x.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else return;
    e.stopPropagation();
  }
  function onInput(e) { if (e.target.id !== 'kbw-q') return; S.q = e.target.value; document.getElementById('kbw-r').innerHTML = results(); }
  function mount(el, o) {
    css(); opt = o || {};
    if (host !== el) { host = el; el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', onChange); }
    draw(); pruefeRecht();
  }
  // Öffentliche Seiten: Fotos in die fertigen Seiten einsetzen
  function hydrate(slug) {
    ladeBilder().then(function () {
      document.querySelectorAll('[data-w-slot]').forEach(function (d) { d.innerHTML = slotInner(slug, d.getAttribute('data-w-slot'), d.getAttribute('data-w-name')); });
      document.querySelectorAll('.kbw-card').forEach(function (c) { var u = sicher((BILD[c.getAttribute('data-w-a')] || {}).titel), p = c.querySelector('.kbw-ph'); if (u && p) { var i = new Image(); i.alt = ''; i.src = u; p.replaceWith(i); } });
    }).catch(function () {});
  }
  function reset() { edit = false; meld = {}; S.k = ''; S.a = ''; S.q = ''; }

  var api = { mount: mount, hydrate: hydrate, reset: reset, artikelHtml: artikelHtml, card: card, setIndex: function (d) { idx = d; }, esc: esc, icon: function (k, s) { return svg(IC[k], s); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PPWissen = api;
})(typeof window !== 'undefined' ? window : globalThis);
