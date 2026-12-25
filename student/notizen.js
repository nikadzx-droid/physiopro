/* PhysioPro Student – Notizen: Bibliothek (Ordner, Favoriten, Papierkorb) und Speicher.
   Editor: notizen-editor.js · Grundlage: nt-kern.js */
window.PPNotizen = function (C) {
  'use strict';
  var K = window.NTK, S = C.S, sb = C.sb, esc = C.esc, ic = C.ic, toast = C.toast, $ = C.$, N = { C: C };
  var FARBEN = N.FARBEN = ['#2F66F0', '#0E7C86', '#163A86', '#E0892B', '#5B45B0', '#1E9E6A', '#C2414B', '#3D4A66', '#EF5DA8', '#8A5A2B'];
  N.MUSTER = [['', 'Einfarbig'], ['streifen', 'Streifen'], ['punkte', 'Punkte'], ['wellen', 'Wellen'], ['karo', 'Karo'], ['rand', 'Mit Rand'], ['seite', 'Erste Seite']];

  // ── Speicher: Gerät (IndexedDB) und Konto (Supabase) ──
  var idb = null;
  function db() { if (idb) return idb; idb = new Promise(function (res, rej) { var r = indexedDB.open('pp-student', 1); r.onupgradeneeded = function () { r.result.createObjectStore('notes', { keyPath: 'id' }); r.result.createObjectStore('files'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); return idb; }
  function idbAll() { return db().then(function (d) { return new Promise(function (res) { var o = [], c = d.transaction('notes').objectStore('notes').openCursor(); c.onsuccess = function () { var x = c.result; if (x) { if (x.value.uid === S.user.id) o.push(x.value); x.continue(); } else res(o); }; c.onerror = function () { res(o); }; }); }).catch(function () { return []; }); }
  function idbPut(n) { if (n.fremd || !S.user) return Promise.resolve(); return db().then(function (d) { d.transaction('notes', 'readwrite').objectStore('notes').put(Object.assign({ uid: S.user.id }, n)); }).catch(function () {}); }
  function idbDel(id) { return db().then(function (d) { d.transaction('notes', 'readwrite').objectStore('notes').delete(id); }).catch(function () {}); }
  function fileGet(k) { return db().then(function (d) { return new Promise(function (res) { var r = d.transaction('files').objectStore('files').get(k); r.onsuccess = function () { res(r.result || null); }; r.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function filePut(k, v) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction('files', 'readwrite'); t.objectStore('files').put(v, k); t.oncomplete = t.onerror = t.onabort = res; }); }).catch(function () {}); }
  N.fileGet = fileGet; N.filePut = filePut;
  function lies(blob) { return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { res(f.result); }; f.onerror = rej; f.readAsDataURL(blob); }); }
  N.lies = lies;
  N.blobAus = function (d) { var a = String(d).split(','), m = /^data:([^;,]+)/.exec(a[0]), b = atob(a[1] || ''), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: m ? m[1] : 'application/octet-stream' }); };
  // Datei ablegen: sofort auf dem Gerät, danach im Konto; was offline nicht hochgeht, wird später nachgeholt
  N.ablegen = function (nb, blob, endung) {
    var key = (S.user ? S.user.id : 'gast') + '/' + nb.id + '/' + C.uid() + '.' + endung;
    return lies(blob).then(function (d) { return filePut(key, d).then(function () { hoch(key, blob); return key; }); });
  };
  function offenL() { try { return JSON.parse(localStorage.getItem('st_nt_hoch') || '[]'); } catch (e) { return []; } }
  function offenS(L) { try { localStorage.setItem('st_nt_hoch', JSON.stringify(L)); } catch (e) {} }
  function hoch(key, blob) { if (!S.user) return Promise.resolve(); var L = offenL(); if (L.indexOf(key) < 0) { L.push(key); offenS(L); } return sb.storage.from('student-files').upload(key, blob, { contentType: blob.type || 'application/octet-stream', upsert: true }).then(function (r) { if (!r.error) offenS(offenL().filter(function (k) { return k !== key; })); }).catch(function () {}); }
  N.nachholen = function () { offenL().filter(function (k) { return S.user && k.indexOf(S.user.id) === 0; }).reduce(function (p, k) { return p.then(function () { return fileGet(k).then(function (d) { if (d) return hoch(k, N.blobAus(d)); offenS(offenL().filter(function (x) { return x !== k; })); }); }); }, Promise.resolve()); };
  N.datei = function (key) { // Datei als data-URL: Gerät, sonst Konto, sonst von der Person, die teilt
    if (/^data:/.test(key)) return Promise.resolve(key);
    return fileGet(key).then(function (d) { if (d) return d; if (N.fremdBild && N.fremdBild(key)) return N.fremdBild(key); if (!S.user) return null;
      return sb.storage.from('student-files').download(key).then(function (r) { if (!r.data) return null; return lies(r.data).then(function (u) { filePut(key, u); return u; }); }).catch(function () { return null; }); });
  };
  K.ladeBild = N.datei;

  // Zusatzangaben (Ordner, Art, Gliederung …) reisen auf der ersten Seite mit, die Tabelle bleibt wie sie ist
  function auspacken(n) {
    n.pages = Array.isArray(n.pages) && n.pages.length ? n.pages : [{ s: [] }]; var m = n.m || {};
    n.pages = n.pages.map(function (p) { if (p.m) m = p.m; var q = Object.assign({}, p); delete q.m; if (!q.i) q.i = K.rid(); q.s = (q.s || []).map(function (o) { return o.i ? o : Object.assign({ i: K.rid() }, o); }); return q; }); n.m = m; return n;
  }
  N.auspacken = auspacken;
  function einpacken(n) { return n.pages.map(function (p, i) { return i ? p : Object.assign({}, p, { m: n.m || {} }); }); }
  N.einpacken = einpacken;
  var wolke = true, T = {};
  // Die gerade offene Notiz bleibt dieselbe, auch wenn neu geladen wird
  function behalte(L) { var e = N.E && N.E(); return !e || e.fremd ? L : L.map(function (n) { return n.id === e.nb.id ? e.nb : n; }); }
  N.lade = function () {
    return idbAll().then(function (loc) {
      S.notes = behalte(loc.map(auspacken));
      return sb.from('student_notes').select('*').order('updated_at', { ascending: false }).then(function (r) {
        if (r.error) { wolke = false; return; } wolke = true; var by = {}; S.notes.forEach(function (n) { by[n.id] = n; });
        (r.data || []).forEach(function (n) { n.synced = true; var l = by[n.id]; if (!l || (n.updated_at || '') > (l.updated_at || '')) { by[n.id] = auspacken(n); idbPut(by[n.id]); } else if ((l.updated_at || '') > (n.updated_at || '')) schick(l); });
        Object.keys(by).forEach(function (id) { if (!(r.data || []).some(function (x) { return x.id === id; }) && by[id].synced) { delete by[id]; idbDel(id); } });
        S.notes = behalte(Object.keys(by).map(function (k) { return by[k]; })); S.notes.forEach(function (n) { if (!n.synced) schick(n); });
        var alt = Date.now() - 30 * 864e5; S.notes.filter(function (n) { return n.m.del && n.m.del < alt; }).forEach(function (n) { N.weg(n, true); }); N.nachholen();
      });
    }).catch(function () {});
  };
  N.sichern = function (n, jetzt) { if (n.fremd) return; n.updated_at = new Date().toISOString(); n.synced = false; clearTimeout(T['i' + n.id]); T['i' + n.id] = setTimeout(function () { idbPut(n); }, jetzt ? 0 : 250); clearTimeout(T[n.id]); T[n.id] = setTimeout(function () { schick(n); }, jetzt ? 0 : 1800); if (N.teilenNeu) N.teilenNeu(n); };
  function schick(n) {
    if (!S.user || n.fremd) return; var stand = n.updated_at;
    sb.from('student_notes').upsert({ id: n.id, user_id: S.user.id, title: n.title, cover: n.cover, paper: n.paper || 'liniert', pages: einpacken(n), updated_at: n.updated_at }).then(function (r) { if (r.error) console.warn('notes', r.error.message); else if (n.updated_at === stand) { n.synced = true; idbPut(n); } }, function () {});
  }
  window.addEventListener('online', function () { if (S.user && !wolke) { N.lade().then(function () { C.render(); }); return; } if (S.user) { S.notes.forEach(function (n) { if (!n.synced) schick(n); }); N.nachholen(); } });
  N.weg = function (n, still) { // endgültig löschen, samt Dateien
    S.notes = S.notes.filter(function (x) { return x !== n; }); idbDel(n.id); clearTimeout(T[n.id]); clearTimeout(T['i' + n.id]); if (N.teilenEnde) N.teilenEnde(n, true);
    sb.from('student_notes').delete().eq('id', n.id).then(function () {}, function () {});
    if (S.user) { var pf = S.user.id + '/' + n.id; try { sb.storage.from('student-files').list(pf, { limit: 1000 }).then(function (r) { var L = (r && r.data || []).map(function (f) { return pf + '/' + f.name; }); if (L.length) sb.storage.from('student-files').remove(L); }, function () {}); } catch (e) {} }
    if (!still) C.render();
  };

  // ── Bibliothek ──
  var LB = N.LB = { f: '', q: '', w: 'alle', sort: 'datum', art: 'raster' }; try { Object.assign(LB, JSON.parse(localStorage.getItem('st_nt_lb') || '{}')); } catch (e) {} LB.q = '';
  function lbS() { try { localStorage.setItem('st_nt_lb', JSON.stringify({ sort: LB.sort, art: LB.art })); } catch (e) {} }
  function ordner() { return S.data.nf || (S.data.nf = []); } N.ordner = ordner;
  function aufg() { return S.data.nauf || (S.data.nauf = []); } N.aufg = aufg;
  function nb(id) { return S.notes.filter(function (n) { return n.id === id; })[0]; } N.nb = nb;
  function shade(h) { var n = parseInt(String(h).slice(1), 16) || 0; return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v * .72); }).join(',') + ')'; }
  N.huelle = function (n) {
    var c = n.cover || FARBEN[0], p = n.m && n.m.cp, w = 'rgba(255,255,255,.2)', g = 'linear-gradient(160deg,' + c + ',' + shade(c) + ')', M = { streifen: 'repeating-linear-gradient(45deg,' + w + ' 0 8px,transparent 8px 24px),', punkte: 'radial-gradient(' + w + ' 3px,transparent 3.5px) 0 0/22px 22px,', karo: 'linear-gradient(' + w + ' 2px,transparent 2px) 0 0/24px 24px,linear-gradient(90deg,' + w + ' 2px,transparent 2px) 0 0/24px 24px,', wellen: 'radial-gradient(circle at 50% 120%,transparent 15px,' + w + ' 16px 19px,transparent 20px) 0 0/34px 26px,', rand: 'linear-gradient(90deg,rgba(0,0,0,.24) 0 22px,transparent 22px),' };
    return 'background:' + (M[p] || '') + g;
  };
  var ART = { heft: ['Notizbuch', 'book'], board: ['Whiteboard', 'board'], doc: ['Textdokument', 'text'] };
  N.art = function (n) { return n.m && n.m.k || 'heft'; };
  function karte(n) {
    var a = N.art(n), pc = n.pages.length, vor = n.m.cp === 'seite' || a !== 'heft';
    var info = a === 'heft' ? pc + (pc === 1 ? ' Seite' : ' Seiten') : ART[a][0];
    if (LB.art === 'liste') return '<div class="row nt-z"><button class="nt-zo" data-nt="auf:' + n.id + '"><span class="nt-mini" style="' + N.huelle(n) + '"></span><span class="tx"><b data-notr="1">' + esc(n.title) + '</b><small>' + info + ' · ' + C.fmtD(n.updated_at) + '</small></span></button>' + (n.m.fav ? '<span class="nt-fav">' + ic('star', 16) + '</span>' : '') + '<button class="tb" data-nt="menue:' + n.id + '" aria-label="Mehr">' + ic('dots', 20) + '</button></div>';
    return '<div class="nt-k"><button class="nb ' + (vor ? 'vor' : '') + '" data-nt="auf:' + n.id + '" ' + (vor ? 'data-vor="' + n.id + '"' : 'style="' + N.huelle(n) + '"') + '>' + (vor ? '<canvas width="300" height="400"></canvas><i class="nt-ar">' + ic(ART[a][1], 15, 2.2) + '</i>' : '<b data-notr="1">' + esc(n.title) + '</b>') + (n.m.fav ? '<span class="nt-fav">' + ic('star', 16) + '</span>' : '') + '</button>' +
      '<div class="nt-ku"><span><b data-notr="1">' + esc(n.title) + '</b><small>' + info + ' · ' + C.fmtD(n.updated_at) + '</small></span><button class="tb" data-nt="menue:' + n.id + '" aria-label="Mehr">' + ic('dots', 20) + '</button></div></div>';
  }
  N.alltext = function (n) { // alles Durchsuchbare einer Notiz
    var t = [n.title]; n.pages.forEach(function (p) { if (p.tx) t.push(p.tx); if (p.doc) t.push(String(p.doc).replace(/<[^>]+>/g, ' ')); (p.s || []).forEach(function (o) { if (o.x_) t.push(o.x_); }); }); (n.m.ol || []).forEach(function (o) { t.push(o.t); }); (n.m.au || []).forEach(function (a) { t.push(a.n || ''); (a.tr || []).forEach(function (x) { t.push(x[1]); }); }); return t.join('\n');
  };
  N.ansicht = function () {
    var q = LB.q.toLowerCase().trim(), L = S.notes.filter(function (n) { return !!n.m.del === (LB.w === 'papier'); }), O = ordner(), h = '';
    if (q) L = L.filter(function (n) { return N.alltext(n).toLowerCase().indexOf(q) >= 0; }); else if (LB.w === 'fav') L = L.filter(function (n) { return n.m.fav; }); else if (LB.w === 'alle') L = L.filter(function (n) { return (n.m.f || '') === LB.f || !LB.f && n.m.f && !O.some(function (o) { return o.i === n.m.f; }); });
    L.sort(function (a, b) { return LB.sort === 'name' ? a.title.localeCompare(b.title) : LB.sort === 'art' ? N.art(a).localeCompare(N.art(b)) || (b.updated_at || '').localeCompare(a.updated_at || '') : (b.updated_at || '').localeCompare(a.updated_at || ''); });
    var hier = O.filter(function (o) { return o.i === LB.f; })[0]; if (LB.f && !hier) LB.f = '';
    h += '<div class="nt-kopf"><label class="nt-such">' + ic('search', 18) + '<input id="ntq" value="' + esc(LB.q) + '" placeholder="In allen Notizen suchen" enterkeyhint="search"></label><button class="btn" data-nt="neu">' + ic('plus', 18, 2.4) + 'Neu</button></div>';
    h += '<div class="nt-chips">' + [['alle', 'Alle'], ['fav', 'Favoriten'], ['aufg', 'Aufgaben'], ['papier', 'Papierkorb']].map(function (x) { return '<button class="' + (LB.w === x[0] ? 'on' : '') + '" data-nt="w:' + x[0] + '" aria-pressed="' + (LB.w === x[0]) + '">' + x[1] + '</button>'; }).join('') + '<span class="sp"></span><button data-nt="sort" aria-label="Sortieren">' + ic('sort', 18) + '</button><button data-nt="art" aria-label="Ansicht wechseln">' + ic(LB.art === 'liste' ? 'grid' : 'menu', 18) + '</button></div><div id="ntl">';
    if (LB.w === 'aufg' && !q) return h + aufgabenHtml() + '</div>';
    if (hier && !q && LB.w === 'alle') h += '<div class="nt-pfad"><button data-nt="ord:' + (hier.p || '') + '">' + ic('back', 18, 2.4) + '<span data-notr="1">' + esc(hier.n) + '</span></button><button class="tb" data-nt="omenue:' + hier.i + '" aria-label="Mehr">' + ic('dots', 20) + '</button></div>';
    if (LB.w === 'alle' && !q) { var U = O.filter(function (o) { return (o.p || '') === LB.f; }); if (U.length) h += '<div class="nt-ord">' + U.map(function (o) { var z = S.notes.filter(function (n) { return n.m.f === o.i && !n.m.del; }).length; return '<button data-nt="ord:' + o.i + '"><i style="color:' + esc(o.c || FARBEN[0]) + '">' + ic('ordner', 28, 1.8) + '</i><span><b data-notr="1">' + esc(o.n) + '</b><small>' + z + (z === 1 ? ' Notiz' : ' Notizen') + '</small></span></button>'; }).join('') + '</div>'; }
    if (LB.w === 'papier' && L.length) h += '<p class="mute small" style="margin:0 0 12px">Nach 30 Tagen wird hier automatisch gelöscht.</p>';
    if (L.length) h += '<div class="' + (LB.art === 'liste' ? 'list' : 'nt-g') + '">' + L.map(karte).join('') + '</div>';
    else h += '<div class="card empty">' + C.cloud(q ? 'frage' : 'hallo', 120) + (q ? 'Nichts gefunden.' : LB.w === 'papier' ? 'Der Papierkorb ist leer.' : LB.w === 'fav' ? 'Markiere Notizen als Favorit, dann stehen sie hier.' : 'Schreibe mit Stift oder Finger wie auf Papier, nimm Ton auf und importiere Skripte als PDF.') + '</div>';
    return h + '</div>';
  };
  function aufgabenHtml() { var A = aufg().slice().sort(function (a, b) { return !!a.ok - !!b.ok; }); return '<form data-ntf="aufg" class="nt-kopf"><label class="nt-such"><input name="t" placeholder="Neue Aufgabe" aria-label="Neue Aufgabe" autocomplete="off"></label><button class="btn">Hinzufügen</button></form>' + (A.length ? '<div class="list">' + A.map(function (a) { var n = nb(a.nb); return '<div class="row nt-z"><button class="nt-hak ' + (a.ok ? 'on' : '') + '" data-nt="ahak:' + a.i + '" aria-pressed="' + !!a.ok + '" aria-label="Erledigt">' + ic('check', 16, 3) + '</button><span class="tx"><b data-notr="1" style="white-space:normal;' + (a.ok ? 'text-decoration:line-through;opacity:.6' : '') + '">' + esc(a.x) + '</b>' + (n ? '<small><button class="lnk" data-nt="aufp:' + n.id + ':' + (a.p || '') + '" data-notr="1">' + esc(n.title) + '</button></small>' : '') + '</span><button class="tb" data-nt="aweg:' + a.i + '" aria-label="Löschen">' + ic('trash', 18) + '</button></div>'; }).join('') + '</div>' : '<div class="card empty">' + C.cloud('tipp', 120) + 'Umkreise etwas in deinen Notizen und mache daraus eine Aufgabe.</div>'); }
  N.nachAnsicht = function () { // nach dem Zeichnen: Suche und Vorschaubilder
    var q = $('ntq'); if (q) q.addEventListener('input', function () { LB.q = q.value; var d = document.createElement('div'); d.innerHTML = N.ansicht(); $('ntl').innerHTML = d.querySelector('#ntl').innerHTML; vorschau(); });
    vorschau();
  };
  function vorschau() { document.querySelectorAll('[data-vor]').forEach(function (b) { var n = nb(b.getAttribute('data-vor')), c = b.querySelector('canvas'); if (!n || !c) return; N.vorschau(n, n.pages[0], c, function () { N.vorschau(n, n.pages[0], c); }); }); }
  N.vorschau = function (n, pg, c, neu) { // eine Seite verkleinert zeichnen
    var g = c.getContext('2d'), W = c.width, H = c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = pg.img ? '#fff' : K.pc(pg, n)[0]; g.fillRect(0, 0, W, H);
    if (pg.doc != null) { g.fillStyle = '#1B2340'; var d = document.createElement('div'); d.innerHTML = K.saubere(pg.doc).replace(/<(?:\/p|br|\/h\d|\/li|\/div|\/tr)[^>]*>/gi, '\n'); g.font = '600 15px "Plus Jakarta Sans",sans-serif'; var y = 40; K.umbruch(g, { x_: d.textContent.slice(0, 900), z: 15, w: W - 44 }).forEach(function (l) { if (l.trim() && y < H - 16) { g.fillText(l, 28, y); } y += l.trim() ? 21 : 8; }); return; }
    var pw = pg.w || K.PW, ph = pg.h || K.PH, s = Math.min(W / pw, H / ph), ox = 0, oy = 0, L = K.sichtbar(pg), dk = K.dunkel(pg, n);
    if (pg.inf) { var B = L.length ? K.boxen(L) : [0, 0, 600, 800], m = 40; s = Math.min(1, Math.min(W / (B[2] - B[0] + m * 2), H / (B[3] - B[1] + m * 2))); ox = W / 2 - (B[0] + B[2]) / 2 * s; oy = H / 2 - (B[1] + B[3]) / 2 * s; }
    g.setTransform(s, 0, 0, s, ox, oy); if (!pg.inf) { K.papier(g, pg, n, pw, ph); if (pg.img) N.seitenbild(g, pg, pw, ph, neu); } K.ordnen(L).forEach(function (o) { K.zeichne(g, o, dk, neu); }); g.setTransform(1, 0, 0, 1, 0, 0);
  };
  N.seitenbild = function (g, pg, W, H, neu) { var im = K.bild(pg.img, neu); if (!im) return false; g.save(); var r = (pg.rt || 0) % 4; if (r) { g.translate(W / 2, H / 2); g.rotate(r * Math.PI / 2); if (r % 2) { g.translate(-H / 2, -W / 2); var t = W; W = H; H = t; } else g.translate(-W / 2, -H / 2); } var q = Math.min(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * q, h = im.naturalHeight * q; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); g.restore(); return true; };

  // ── Blätter der Bibliothek ──
  function blatt(h) { S.sheet = { k: 'nt', h: h }; C.render(); } N.blatt = blatt;
  function zeile(a, i, t, u, cls) { return '<button class="nt-bz ' + (cls || '') + '" data-nt="' + a + '">' + ic(i, 21) + '<span><b>' + t + '</b>' + (u ? '<small>' + u + '</small>' : '') + '</span></button>'; }
  function farbwahl(name, wert) { return '<div class="nt-fw" role="radiogroup">' + FARBEN.map(function (c) { return '<label><input type="radio" name="' + name + '" value="' + c + '" ' + (wert === c ? 'checked' : '') + '><span style="background:' + c + '"></span></label>'; }).join('') + '</div>'; }
  N.farbwahl = farbwahl;
  N.vorlagenHtml = function (wert, name) { return K.VORLAGEN.map(function (g) { return '<div class="nt-vl">' + g[0] + '</div><div class="nt-vg">' + g[1].map(function (v) { return '<label><input type="radio" name="' + (name || 'p') + '" value="' + v[0] + '" ' + (wert === v[0] ? 'checked' : '') + '><canvas width="120" height="170" data-vl="' + v[0] + '"></canvas><span>' + v[1] + '</span></label>'; }).join('') + '</div>'; }).join(''); };
  N.vorlagenBild = function (el, pc) { (el || document).querySelectorAll('[data-vl]').forEach(function (c) { var g = c.getContext('2d'); g.setTransform(.12, 0, 0, .12, 0, 0); K.papier(g, { paper: c.getAttribute('data-vl'), pc: pc }, { m: {} }, 1000, 1414); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = pc === 'dunkel' ? 'screen' : 'multiply'; g.drawImage(c, 0, 0); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; }); };
  function metaForm(n, neu) {
    return '<form data-ntf="' + (neu ? 'neu' : 'meta') + '" data-id="' + (n.id || '') + '"><label class="fld"><span>Titel</span><input name="t" required maxlength="120" value="' + esc(n.title) + '" data-notr="1"></label><div class="fld"><span>Farbe</span>' + farbwahl('c', n.cover) + '</div><label class="fld"><span>Einband</span><select name="cp">' + N.MUSTER.map(function (m) { return '<option value="' + m[0] + '" ' + ((n.m.cp || '') === m[0] ? 'selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></label>' +
      (neu ? '<label class="fld"><span>Papierfarbe</span><select name="pc" data-ntc="pc"><option value="weiss">Weiß</option><option value="creme">Creme</option><option value="blau">Blau</option><option value="dunkel">Dunkel</option></select></label><label class="fld"><span>Format</span><select name="gr"><option value="">A4 hoch</option><option value="quer">A4 quer</option><option value="quadrat">Quadrat</option><option value="handy">Handy</option></select></label><div class="fld"><span>Vorlage</span>' + N.vorlagenHtml('liniert') + '</div>' : '') + '<div class="nt-fuss"><button class="btn w">' + (neu ? 'Erstellen' : 'Speichern') + '</button></div></form>';
  }
  N.FORMAT = { quer: [1414, 1000], quadrat: [1100, 1100], handy: [800, 1500] };
  N.anlegen = function (o) { var n = { id: o.id || C.newId(), title: o.title || 'Notizbuch', paper: o.paper || 'liniert', cover: o.cover || FARBEN[S.notes.length % FARBEN.length], pages: o.pages || [{ i: K.rid(), s: [] }], m: Object.assign({ f: LB.w === 'alle' ? LB.f : '' }, o.m), updated_at: new Date().toISOString() }; S.notes.unshift(n); N.sichern(n, true); return n; };
  function heuteT() { return new Date().toLocaleDateString(window.ppLang && ppLang.lang === 'ar' ? 'ar-u-nu-latn' : window.ppLang && ppLang.lang || 'de', { day: 'numeric', month: 'short' }); }
  function tt(x) { return window.ppLang && ppLang.t ? ppLang.t(x) : x; } N.tt = tt;
  N.schnell = function () { var n = N.anlegen({ title: tt('Schnellnotiz') + ' ' + heuteT(), paper: 'punkte', m: { schnell: 1 } }); C.render(); N.oeffne(n.id); return n; };
  N.kopieVon = function (n) { var m = JSON.parse(JSON.stringify(n.m)); delete m.sh; delete m.del; return N.anlegen({ title: n.title + ' (2)', paper: n.paper, cover: n.cover, m: m, pages: n.pages.map(function (p) { return Object.assign({}, p); }) }); };

  function frage(t, ok, ja) { N._ja = ja; blatt('<h2>' + t + '</h2><div class="btns" style="margin-top:18px"><button class="btn ghost" data-a="close">Abbrechen</button><button class="btn red" data-nt="ja">' + ok + '</button></div>'); }
  function verschieben(id) { return '<h2>Verschieben</h2><div class="nt-bl">' + zeile('nach:' + id + ':', 'home', 'Alle Notizen') + ordner().map(function (o) { return '<button class="nt-bz" data-nt="nach:' + id + ':' + o.i + '"><i style="color:' + esc(o.c || FARBEN[0]) + ';display:flex">' + ic('ordner', 21) + '</i><span><b data-notr="1">' + esc(o.n) + '</b></span></button>'; }).join('') + '</div>'; }
  function ordForm(o) { return '<h2>' + (o ? 'Ordner bearbeiten' : 'Neuer Ordner') + '</h2><form data-ntf="ordner" data-id="' + (o ? o.i : '') + '" style="margin-top:12px"><label class="fld"><span>Name</span><input name="n" required maxlength="60" value="' + esc(o ? o.n : '') + '" data-notr="1"></label><div class="fld"><span>Farbe</span>' + farbwahl('c', o ? o.c || FARBEN[0] : FARBEN[0]) + '</div><button class="btn w">Speichern</button></form>'; }

  N.tu = function (a, el) { // Klick in der Bibliothek
    var t = a.split(':'), k = t[0], id = t[1], n = nb(id);
    if (k === 'neu') { if (C.needKonto()) return; blatt('<h2>Neu</h2><div class="nt-bl nt-zw">' + zeile('nheft', 'book', 'Notizbuch', 'Mit Vorlagen') + zeile('nschnell', 'pen', 'Schnellnotiz', 'Sofort schreiben') + zeile('nboard', 'board', 'Whiteboard', 'Fläche ohne Rand') + zeile('ndoc', 'text', 'Textdokument', 'Mit Tastatur oder Diktat') + zeile('nimp', 'file', 'Importieren', 'PDF, Bilder, Sicherung') + zeile('nscan', 'camera', 'Scannen', 'Blatt abfotografieren') + zeile('nauf', 'mic', 'Aufnahme', 'Ton aufnehmen und mitschreiben') + zeile('nkart', 'cards', 'Lernkarten', 'Karten zum Abfragen') + zeile('nord', 'ordner', 'Ordner', 'Notizen ordnen') + '</div><input type="file" id="ntimp" multiple accept="application/pdf,image/*,.ppnotiz,application/json" class="hide"><input type="file" id="ntscan" multiple accept="image/*" capture="environment" class="hide">'); ['ntimp', 'ntscan'].forEach(function (i) { var f = $(i); if (f) f.onchange = function () { var L = [].slice.call(f.files || []); if (L.length) { S.sheet = null; C.render(); N.importiere(L, i === 'ntscan'); } }; }); return; }
    if (k === 'auf') { if (n && n.m.del) { N.tu('menue:' + id); return; } N.oeffne(id); return; } if (k === 'aufp') { S.sheet = null; N.oeffne(id, t[2]); return; }
    if (k === 'w') { LB.w = id; LB.f = ''; LB.q = ''; C.render(); return; } if (k === 'ord') { LB.f = id || ''; LB.w = 'alle'; C.render(); return; }
    if (k === 'art') { LB.art = LB.art === 'liste' ? 'raster' : 'liste'; lbS(); C.render(); return; }
    if (k === 'sort') { if (id) { LB.sort = id; lbS(); S.sheet = null; C.render(); return; } blatt('<h2>Sortieren</h2><div class="nt-bl">' + [['datum', 'Zuletzt geändert', 'uhr'], ['name', 'Name', 'text'], ['art', 'Art', 'grid']].map(function (x) { return zeile('sort:' + x[0], x[2], x[1], '', LB.sort === x[0] ? 'on' : ''); }).join('') + '</div>'); return; }
    if (k === 'nheft') { blatt('<h2>Neues Notizbuch</h2>' + metaForm({ title: tt('Notizbuch'), cover: FARBEN[S.notes.length % FARBEN.length], m: {} }, true)); N.vorlagenBild($('shroot') || document); return; }
    if (k === 'nschnell') { S.sheet = null; N.schnell(); return; }
    if (k === 'nboard') { S.sheet = null; n = N.anlegen({ title: tt('Whiteboard'), paper: 'punkte', m: { k: 'board' }, pages: [{ i: K.rid(), s: [], inf: 1 }] }); C.render(); N.oeffne(n.id); return; }
    if (k === 'ndoc') { S.sheet = null; n = N.anlegen({ title: tt('Textdokument'), paper: 'blanko', m: { k: 'doc' }, pages: [{ i: K.rid(), s: [], doc: '' }] }); C.render(); N.oeffne(n.id); return; }
    if (k === 'nauf') { S.sheet = null; n = N.schnell(); N.aufnahme && N.aufnahme(); return; }
    if (k === 'nkart') { S.sheet = null; C.go('lernen'); return; } if (k === 'nord') { blatt(ordForm()); return; }
    if (k === 'nimp') { $('ntimp').click(); return; } if (k === 'nscan') { $('ntscan').click(); return; }
    if (k === 'ja') { var f = N._ja; N._ja = null; S.sheet = null; C.render(); if (f) f(); return; }
    if (k === 'omenue') { var o = ordner().filter(function (x) { return x.i === id; })[0]; if (!o) return; blatt('<h2 data-notr="1">' + esc(o.n) + '</h2><div class="nt-bl">' + zeile('obearb:' + id, 'edit', 'Umbenennen und Farbe') + zeile('oweg:' + id, 'trash', 'Ordner löschen', 'Die Notizen darin bleiben erhalten', 'rot') + '</div>'); return; }
    if (k === 'obearb') { blatt(ordForm(ordner().filter(function (x) { return x.i === id; })[0])); return; }
    if (k === 'oweg') { var od = ordner().filter(function (x) { return x.i === id; })[0], pa = od && od.p || ''; S.data.nf = ordner().filter(function (x) { return x.i !== id; }); S.data.nf.forEach(function (x) { if (x.p === id) x.p = pa; }); S.notes.forEach(function (x) { if (x.m.f === id) { x.m.f = pa; N.sichern(x); } }); LB.f = pa; C.save(); S.sheet = null; C.render(); return; }
    if (k === 'ahak') { aufg().forEach(function (x) { if (x.i === id) x.ok = !x.ok; }); C.save(); C.render(); return; } if (k === 'aweg') { S.data.nauf = aufg().filter(function (x) { return x.i !== id; }); C.save(); C.render(); return; }
    if (!n) return;
    if (k === 'menue') { blatt('<h2 data-notr="1">' + esc(n.title) + '</h2><div class="nt-bl">' + (n.m.del ? zeile('zurueck:' + id, 'undo', 'Wiederherstellen') + zeile('endg:' + id, 'trash', 'Endgültig löschen', '', 'rot') : zeile('auf:' + id, 'edit', 'Öffnen') + zeile('fav:' + id, 'star', n.m.fav ? 'Favorit entfernen' : 'Als Favorit markieren') + zeile('meta:' + id, 'pen', 'Titel und Einband') + zeile('versch:' + id, 'ordner', 'Verschieben') + zeile('dupl:' + id, 'cards', 'Duplizieren') + zeile('exp:' + id, 'file', 'Exportieren', 'PDF, Bilder, Sicherung') + zeile('teil:' + id, 'share', 'Teilen') + zeile('weg:' + id, 'trash', 'In den Papierkorb', '', 'rot')) + '</div>'); return; }
    if (k === 'fav') { n.m.fav = !n.m.fav; N.sichern(n); S.sheet = null; C.render(); return; } if (k === 'meta') { blatt('<h2>Titel und Einband</h2>' + metaForm(n)); return; } if (k === 'versch') { blatt(verschieben(id)); return; }
    if (k === 'nach') { n.m.f = t[2] || ''; N.sichern(n); S.sheet = null; C.render(); toast('Verschoben'); return; } if (k === 'dupl') { N.kopieVon(n); S.sheet = null; C.render(); toast('Kopie erstellt'); return; }
    if (k === 'exp' || k === 'teil') { S.sheet = null; N.oeffne(id).then(function () { N.editorTu(k === 'exp' ? 'export' : 'teilen'); }); return; }
    if (k === 'weg') { n.m.del = Date.now(); N.sichern(n, true); S.sheet = null; C.render(); toast('Im Papierkorb. Du kannst es 30 Tage lang zurückholen.'); return; } if (k === 'zurueck') { delete n.m.del; N.sichern(n, true); S.sheet = null; C.render(); return; }
    if (k === 'endg') { frage('Endgültig löschen?', 'Löschen', function () { N.weg(n); }); return; }
  };
  N.absenden = function (f) {
    var k = f.getAttribute('data-ntf'), id = f.getAttribute('data-id');
    function rad(x) { return (f.querySelector('input[name=' + x + ']:checked') || {}).value; }
    if (k === 'neu') { var g = N.FORMAT[f.gr.value], n = N.anlegen({ title: f.t.value.trim() || tt('Notizbuch'), paper: rad('p') || 'liniert', cover: rad('c'), m: { cp: f.cp.value, pc: f.pc.value, gr: f.gr.value }, pages: [Object.assign({ i: K.rid(), s: [] }, g ? { w: g[0], h: g[1] } : {})] }); S.sheet = null; C.render(); N.oeffne(n.id); return; }
    if (k === 'meta') { var x = nb(id); x.title = f.t.value.trim() || x.title; x.cover = rad('c') || x.cover; x.m.cp = f.cp.value; N.sichern(x); S.sheet = null; C.render(); return; }
    if (k === 'ordner') { if (id) ordner().forEach(function (o) { if (o.i === id) { o.n = f.n.value.trim(); o.c = rad('c'); } }); else ordner().push({ i: K.rid(), n: f.n.value.trim(), c: rad('c'), p: LB.w === 'alle' ? LB.f : '' }); LB.w = 'alle'; C.save(); S.sheet = null; C.render(); return; }
    if (k === 'aufg') { var v = f.t.value.trim(); if (!v) return; aufg().unshift({ i: K.rid(), x: v }); C.save(); C.render(); var i = document.querySelector('[data-ntf=aufg] input'); if (i) i.focus(); }
  };

  // ── Importieren: PDF, Bilder, Sicherungen ──
  var pdfP = null;
  function pdfjs() { if (pdfP) return pdfP; pdfP = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'; s.onload = function () { var p = window.pdfjsLib; p.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; res(p); }; s.onerror = function () { pdfP = null; rej(new Error('pdf')); }; document.head.appendChild(s); }); return pdfP; }
  function blobVon(c, q) { return new Promise(function (r) { c.toBlob(function (b) { r(b); }, 'image/jpeg', q || .84); }); } N.blobVon = blobVon;
  N.kleiner = function (file, max, scan) { // Bild verkleinern, Scan: Papier weiß, Schrift kräftig
    return new Promise(function (res, rej) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { var s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s)); var g = c.getContext('2d'), png = /png|webp|gif|svg/.test(file.type) && !scan; if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); if (scan) scanne(g, c.width, c.height); c.toBlob(function (b) { res({ blob: b, w: c.width, h: c.height, endung: png ? 'png' : 'jpg' }); }, png ? 'image/png' : 'image/jpeg', .86); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('bild')); }; im.src = u; });
  };
  function scanne(g, W, H) { // Helligkeit des Papiers in Kacheln schätzen und ausgleichen
    var d = g.getImageData(0, 0, W, H), a = d.data, k = 32, gw = Math.ceil(W / k) + 1, gh = Math.ceil(H / k) + 1, m = new Float32Array(gw * gh), x, y;
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { var h = new Uint32Array(64), n = 0; for (var j = Math.max(0, (y - 1) * k); j < Math.min(H, (y + 1) * k); j += 3) for (var i = Math.max(0, (x - 1) * k); i < Math.min(W, (x + 1) * k); i += 3) { var p = (j * W + i) * 4; h[(a[p] * 3 + a[p + 1] * 6 + a[p + 2]) / 10 >> 2]++; n++; } var s = 0, t = 63; while (t > 0 && (s += h[t]) < n * .22) t--; m[y * gw + x] = Math.max(60, t * 4 + 2); }
    for (y = 0; y < H; y++) { var fy = y / k, y0 = Math.floor(fy), ty = fy - y0; for (x = 0; x < W; x++) { var fx = x / k, x0 = Math.floor(fx), tx = fx - x0, q = y0 * gw + x0, b = (m[q] * (1 - tx) + m[q + 1] * tx) * (1 - ty) + ((m[q + gw] || m[q]) * (1 - tx) + (m[q + gw + 1] || m[q + 1]) * tx) * ty, z = (y * W + x) * 4; for (var c = 0; c < 3; c++) { var v = a[z + c] / b; v = v > .93 ? 1 : Math.pow(v, 1.5); a[z + c] = v * 255; } } } g.putImageData(d, 0, 0);
  }
  N.pdfSeiten = function (file, nbk, info) {
    return pdfjs().then(function (P) { return file.arrayBuffer().then(function (b) { return P.getDocument({ data: b }).promise; }); }).then(function (doc) {
      var n = Math.min(doc.numPages, 300), out = [], ids = [], kette = Promise.resolve(); for (var i = 1; i <= n; i++) ids.push(K.rid());
      ids.forEach(function (pid, k) { kette = kette.then(function () { info && info(k + 1, n); return doc.getPage(k + 1).then(function (page) { var v = page.getViewport({ scale: 1 }), s = 1700 / Math.max(v.width, v.height), w = page.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = Math.round(w.width); c.height = Math.round(w.height); return page.render({ canvasContext: c.getContext('2d'), viewport: w }).promise.then(function () { return Promise.all([blobVon(c), page.getTextContent().catch(function () { return { items: [] }; })]); }).then(function (r) { return N.ablegen(nbk, r[0], 'jpg').then(function (key) { out.push({ i: pid, s: [], img: key, w: 1000, h: Math.round(1000 * v.height / v.width), tx: r[1].items.map(function (t) { return t.str + (t.hasEOL ? '\n' : ' '); }).join('').replace(/[ \t]+/g, ' ').trim().slice(0, 20000) }); }); }); }); }); });
      return kette.then(function () { return doc.getOutline().catch(function () { return null; }); }).then(function (ol) { var L = [], kt = Promise.resolve(); (function geh(a, e) { (a || []).forEach(function (o) { kt = kt.then(function () { return Promise.resolve(typeof o.dest === 'string' ? doc.getDestination(o.dest) : o.dest).then(function (d) { return d && d[0] ? doc.getPageIndex(d[0]) : -1; }).then(function (ix) { if (ix >= 0 && ids[ix]) L.push({ p: ids[ix], t: String(o.title || '').slice(0, 120), e: e }); }).catch(function () {}); }); if (e < 2) geh(o.items, e + 1); }); })(ol, 0); return kt.then(function () { return { seiten: out, ol: L.slice(0, 200), mehr: doc.numPages > 300 }; }); });
    });
  };
  // Dateien → Seiten (für ein neues oder das offene Notizbuch)
  N.dateienZuSeiten = function (L, nbk, scan) {
    var S_ = [], ol = [], kette = Promise.resolve(); L.forEach(function (f) { kette = kette.then(function () { if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) return N.pdfSeiten(f, nbk, function (i, n) { toast(tt('Importiere Seite') + ' ' + i + ' / ' + n); }).then(function (r) { S_ = S_.concat(r.seiten); ol = ol.concat(r.ol); if (r.mehr) toast('Es wurden die ersten 300 Seiten importiert.'); }); if (/^image\//.test(f.type)) return N.kleiner(f, 1800, scan).then(function (b) { return N.ablegen(nbk, b.blob, b.endung).then(function (key) { S_.push({ i: K.rid(), s: [], img: key, w: 1000, h: Math.round(1000 * b.h / b.w), paper: 'blanko' }); }); }); }); }); return kette.then(function () { return { seiten: S_, ol: ol }; });
  };
  N.importiere = function (L, scan) {
    var sich = L.filter(function (f) { return /\.(ppnotiz|json)$/i.test(f.name); }), rest = L.filter(function (f) { return sich.indexOf(f) < 0; }); toast('Wird importiert …');
    var p = Promise.all(sich.map(function (f) { return f.text().then(function (t) { return N.ausSicherung(JSON.parse(t)); }); }));
    return p.then(function (A) { if (!rest.length) { C.render(); if (A[0]) { toast('Importiert'); if (A[0].length === 1) N.oeffne(A[0][0].id); } return; }
      var id = C.newId(), tmp = { id: id }; return N.dateienZuSeiten(rest, tmp, scan).then(function (r) { if (!r.seiten.length) throw new Error('leer'); var n = N.anlegen({ id: id, title: scan ? tt('Scan') + ' ' + heuteT() : rest[0].name.replace(/\.[^.]+$/, '').slice(0, 100), paper: 'blanko', pages: r.seiten, m: { cp: 'seite', ol: r.ol } }); C.render(); N.oeffne(n.id); toast('Importiert'); }); }).catch(function (e) { console.error(e); toast('Import fehlgeschlagen. Unterstützt werden PDF, Bilder und Sicherungen.'); });
  };
  // Sicherung: Notizen samt Bildern und Ton in einer Datei
  N.dateienVon = function (n) { var k = {}; n.pages.forEach(function (p) { if (p.img && !/^data:/.test(p.img)) k[p.img] = 1; (p.s || []).forEach(function (o) { if (o.src && !/^data:/.test(o.src)) k[o.src] = 1; }); String(p.doc || '').replace(/data-k="([^"]+)"/g, function (_, x) { k[x] = 1; }); }); (n.m.au || []).forEach(function (a) { k[a.k] = 1; }); return Object.keys(k); };
  N.sicherung = function (L) { var F = {}, keys = {}; L.forEach(function (n) { N.dateienVon(n).forEach(function (k) { keys[k] = 1; }); }); return Object.keys(keys).reduce(function (p, k) { return p.then(function () { return N.datei(k).then(function (d) { if (d) F[k] = d; }); }); }, Promise.resolve()).then(function () { return new Blob([JSON.stringify({ art: 'physiopro-notizen', v: 1, notizen: L.map(function (n) { var m = JSON.parse(JSON.stringify(n.m)); delete m.sh; return { title: n.title, cover: n.cover, paper: n.paper, m: m, pages: n.pages }; }), dateien: F })], { type: 'application/json' }); }); };
  N.ausSicherung = function (j) {
    if (!j || j.art !== 'physiopro-notizen' || !Array.isArray(j.notizen)) throw new Error('format'); return j.notizen.reduce(function (p, x) { return p.then(function (A) { var tmp = { id: C.newId() }, um = {}, alt = N.dateienVon({ pages: x.pages || [], m: x.m || {} }); return alt.reduce(function (q, k) { return q.then(function () { var d = (j.dateien || {})[k]; if (!/^data:/.test(d || '')) return; return N.ablegen(tmp, N.blobAus(d), (k.split('.').pop() || 'bin').replace(/\W/g, '')).then(function (nk) { um[k] = nk; }); }); }, Promise.resolve()).then(function () { var y = JSON.parse(JSON.stringify(x), function (k, v) { return typeof v === 'string' && um[v] ? um[v] : v; }); y.pages.forEach(function (pg) { if (pg.doc) { pg.doc = K.saubere(String(pg.doc).replace(/data-k="([^"]+)"/g, function (a, k) { return 'data-k="' + (um[k] || k) + '"'; })); } }); delete (y.m || {}).f; var n = N.anlegen({ id: tmp.id, title: String(y.title || '').slice(0, 120), cover: /^#[0-9a-f]{6}$/i.test(y.cover) ? y.cover : FARBEN[0], paper: y.paper, m: y.m || {}, pages: y.pages }); auspacken(n); A.push(n); return A; }); }); }, Promise.resolve([]));
  };
  N.speichernAls = function (blob, name) { name = String(name || 'Notiz').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim() || 'Notiz'; var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000); };
  N.teileDatei = function (blob, name) { try { var f = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).catch(function (e) { if (e && e.name !== 'AbortError') N.speichernAls(blob, name); }); return; } } catch (e) {} N.speichernAls(blob, name); };

  window.PPNotizenEditor(N);
  return N;
};
