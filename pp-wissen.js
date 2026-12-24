// PhysioPro Wissen – Krankheitsbilder für Patient:innen, Studierende und Physios.
// Ein Renderer für alle: die drei Apps (mount) und die öffentlichen Seiten unter /wissen/ (wissen/build.mjs).
(function (root) {
  'use strict';
  var V = '1', idx = null, arts = {}, loading = null, S = { k: '', a: '', q: '' }, pos = {};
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
  function kat(id) { return idx.kategorien.filter(function (k) { return k.id === id; })[0] || { id: '', name: '' }; }
  function card(a) {
    return '<a class="kbw-card" data-w-a="' + esc(a.slug) + '" href="/wissen/' + esc(a.slug) + '/">' +
      (a.bild ? '<img src="' + esc(a.bild) + '" alt="" loading="lazy">' : '<span class="kbw-ph">' + svg(IC[a.kat] || IC.pro, 34) + '</span>') +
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
  function bild(b) { return b && b.src ? '<figure><img src="' + esc(b.src) + '" alt="' + esc(b.alt) + '" loading="lazy"><figcaption>' + esc(b.text || b.alt) + ' <span>KI-generierte Illustration</span></figcaption></figure>' : ''; }
  // o: { rolle: 'physio'|'student'|'patient'|'web', foto: function (name) -> Adresse, fotos: {} }
  function artikelHtml(a, o) {
    o = o || {};
    var B = a.bilder || [], F = o.fotos || (idx && idx.fotos) || {}, pro = o.rolle === 'physio' || o.rolle === 'student';
    var ex = (a.uebungen || []).map(function (u) {
      var f = (o.foto && o.foto(u.name)) || F[u.name] || '';
      return '<div class="kbw-ex">' + (f ? '<img src="' + esc(f) + '" alt="' + esc(u.name) + '" loading="lazy" onerror="this.remove()">' : '') + '<div><h3>' + esc(u.titel || u.name) + '</h3><span class="kbw-pill">' + esc(u.dosis) + '</span>' + (u.phase ? '<span class="kbw-pill g">' + esc(u.phase) + '</span>' : '') + '<p>' + inl(u.text) + '</p>' + (u.vorsicht ? '<p class="v"><strong>Achte darauf:</strong> ' + inl(u.vorsicht) + '</p>' : '') + '</div></div>';
    }).join('');
    var d = String(a.datum || '').split('-').reverse().join('.');
    return '<h1>' + esc(a.titel) + '</h1><p class="kbw-meta">' + (a.geprueft ? 'Fachlich geprüft: ' + esc(a.geprueft) : 'Mit KI-Unterstützung aus den unten genannten Quellen erstellt') + ' · Stand ' + esc(d) + '</p>' +
      '<p class="kbw-intro">' + inl(a.intro) + '</p>' +
      (a.notfall ? '<div class="kbw-warn hot"><h2>' + svg(IC.warn, 20) + esc(a.notfall.titel) + '</h2>' + md(a.notfall.text) + '</div>' : '') + bild(B[0]) +
      a.abschnitte.map(function (s) { return '<h2>' + esc(s.titel) + '</h2>' + md(s.text) + (s.bild ? bild(B[s.bild - 1]) : ''); }).join('') +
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
      if (!loading) loading = get('/wissen/daten/index.json').then(function (d) { idx = d; loading = null; draw(); }, function () { loading = null; if (host) host.innerHTML = '<div class="kbw"><p class="kbw-empty">Artikel konnten nicht geladen werden.</p><button type="button" class="kbw-back" data-w-retry>Erneut versuchen</button></div>'; });
      return;
    }
    if (S.a) {
      var a = arts[S.a], want = S.a;
      if (!a) { host.innerHTML = '<div class="kbw"><p class="kbw-empty">Lädt …</p></div>'; get('/wissen/daten/' + encodeURIComponent(want) + '.json').then(function (d) { arts[want] = d; if (S.a === want) draw(); }, function () { if (S.a === want) { S.a = ''; draw(); } }); return; }
      var im = (idx.artikel.filter(function (x) { return x.slug === want; })[0] || {}).bilder || [];
      a.bilder.forEach(function (b, i) { b.src = im[i] || ''; });
      host.innerHTML = '<div class="kbw kbw-art">' + backBtn(S.k ? kat(S.k).name : 'Alle Artikel') + artikelHtml(a, opt) + '</div>';
    } else host.innerHTML = S.k ? katHtml(S.k) : homeHtml();
  }
  function goto(n) { pos[key()] = window.scrollY; S.k = n.k; S.a = n.a; draw(); window.scrollTo(0, n.back ? pos[key()] || 0 : 0); }
  function onClick(e) {
    var x;
    if ((x = e.target.closest('[data-w-a]'))) { e.preventDefault(); goto({ k: S.k, a: x.getAttribute('data-w-a') }); }
    else if ((x = e.target.closest('[data-w-k]'))) goto({ k: x.getAttribute('data-w-k'), a: '' });
    else if (e.target.closest('[data-w-back]')) goto({ k: S.a ? S.k : '', a: '', back: 1 });
    else if (e.target.closest('[data-w-retry]')) draw();
    else if ((x = e.target.closest('a.ref'))) { e.preventDefault(); var t = document.getElementById(x.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else return;
    e.stopPropagation();
  }
  function onInput(e) { if (e.target.id !== 'kbw-q') return; S.q = e.target.value; document.getElementById('kbw-r').innerHTML = results(); }
  function mount(el, o) {
    css(); opt = o || {};
    if (host !== el) { host = el; el.addEventListener('click', onClick); el.addEventListener('input', onInput); }
    draw();
  }
  function reset() { S.k = ''; S.a = ''; S.q = ''; }

  var api = { mount: mount, reset: reset, artikelHtml: artikelHtml, card: card, setIndex: function (d) { idx = d; }, esc: esc, icon: function (k, s) { return svg(IC[k], s); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PPWissen = api;
})(typeof window !== 'undefined' ? window : globalThis);
