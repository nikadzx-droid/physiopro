// PhysioPro – Ratgeber-Artikel für physiopros.de (nur Admins)
// Ablauf: Thema eingeben → Claude schreibt Entwurf mit echten Quellen (Websuche) → du prüfst und bearbeitest → veröffentlichen
(function () {
  'use strict';
  var isAdm = null, list = [], cur = null, busy = false, prev = false;
  function sb() { return window.PhysioSB; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var IC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h12l4 4v12H4z"/><path d="M8 10h8M8 14h8M8 18h5"/></svg>';
  var X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  var st = document.createElement('style');
  st.textContent = '#ppa-ov{position:fixed;inset:0;z-index:99990;background:rgba(11,25,55,.55);display:flex;justify-content:center;align-items:flex-start;overflow-y:auto;padding:20px 10px}' +
    '#ppa-ov .ppa{background:#fff;color:#142A45;width:100%;max-width:820px;border-radius:24px;padding:22px;box-sizing:border-box;margin:auto 0}' +
    '#ppa-ov .ppa-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}#ppa-ov .ppa-h h2{flex:1;margin:0;font-size:1.3rem}' +
    '#ppa-ov .ppa-x{width:40px;height:40px;border-radius:12px;border:1px solid #E1E7F2;background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;color:inherit;padding:0}' +
    '#ppa-ov .ppa-b{min-height:44px;border-radius:14px;border:0;padding:0 18px;font:inherit;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff}' +
    '#ppa-ov .ppa-b.g{background:#fff;color:#142A45;border:1.5px solid #E1E7F2}#ppa-ov .ppa-b.r{background:#fff;color:#B42318;border:1.5px solid #F4C7C3}#ppa-ov .ppa-b[disabled]{opacity:.5;cursor:default}' +
    '#ppa-ov input[type=text],#ppa-ov textarea{width:100%;box-sizing:border-box;border:1.5px solid #E1E7F2;border-radius:14px;padding:11px 13px;font:inherit;color:inherit;background:#fff}' +
    '#ppa-ov textarea{min-height:380px;line-height:1.55;font-size:.95rem}#ppa-ov label.l{display:block;font-weight:800;font-size:.85rem;margin:14px 0 6px;color:#3C4A6B}' +
    '#ppa-ov .ppa-it{display:flex;gap:12px;align-items:center;padding:14px;border:1px solid #E1E7F2;border-radius:16px;margin-top:10px;cursor:pointer}#ppa-ov .ppa-it b{display:block}#ppa-ov .ppa-it small{color:#5A6788}' +
    '#ppa-ov .pill{font-size:.72rem;font-weight:800;padding:3px 9px;border-radius:999px;white-space:nowrap}#ppa-ov .pill.on{background:#DCF5E7;color:#11643A}#ppa-ov .pill.dr{background:#FFF1D6;color:#8A5A00}' +
    '#ppa-ov .q{display:flex;gap:8px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:#F4F7FC;margin-top:8px;font-size:.88rem}#ppa-ov .q div{flex:1;min-width:0;overflow-wrap:anywhere}#ppa-ov .q a{color:#2652D9}' +
    '#ppa-ov .warn{color:#8A5A00;font-weight:700}#ppa-ov .ok{color:#11643A;font-weight:700}#ppa-ov .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;align-items:center}' +
    '#ppa-ov .note{background:#FFF8EC;border:1px solid #F5DDB0;color:#6B4206;border-radius:14px;padding:12px 14px;font-size:.88rem;line-height:1.5;margin-top:10px}' +
    '#ppa-ov .pv{border:1px solid #E1E7F2;border-radius:16px;padding:6px 18px;line-height:1.6}#ppa-ov .pv h2{font-size:1.15rem}#ppa-ov .chk{display:flex;gap:10px;align-items:flex-start;margin-top:16px;font-weight:700;font-size:.92rem}' +
    '[data-theme=dark] #ppa-ov .ppa{background:#18213A;color:#EAF0FF}[data-theme=dark] #ppa-ov input,[data-theme=dark] #ppa-ov textarea,[data-theme=dark] #ppa-ov .ppa-x,[data-theme=dark] #ppa-ov .ppa-b.g{background:#111A2E;color:#EAF0FF;border-color:#2B3445}[data-theme=dark] #ppa-ov .q{background:#111A2E}';
  document.head.appendChild(st);

  function ov() { var o = document.getElementById('ppa-ov'); if (!o) { o = document.createElement('div'); o.id = 'ppa-ov'; document.body.appendChild(o); o.addEventListener('click', onClick); o.addEventListener('input', onInput); } document.body.style.overflow = 'hidden'; return o; }
  function close() { var o = document.getElementById('ppa-ov'); if (o) o.remove(); document.body.style.overflow = ''; cur = null; }
  function head(t, back) { return '<div class="ppa-h">' + (back ? '<button type="button" class="ppa-x" data-p="list" aria-label="Zurück"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' : '') + '<h2>' + esc(t) + '</h2><button type="button" class="ppa-x" data-p="close" aria-label="Schließen">' + X + '</button></div>'; }

  function load() {
    return sb().from('artikel').select('*').order('updated_at', { ascending: false }).then(function (r) { list = r.data || []; });
  }
  function showList(msg) {
    var o = ov();
    o.innerHTML = '<div class="ppa">' + head('Ratgeber-Artikel') +
      '<p style="margin:0 0 6px;color:#5A6788">Claude recherchiert in seriösen Quellen und schreibt einen Entwurf in eigenen Worten. Erst nachdem du ihn geprüft hast, erscheint er auf physiopros.de.</p>' +
      '<label class="l" for="ppa-th">Neues Thema</label><div class="row" style="margin-top:0"><input type="text" id="ppa-th" maxlength="300" placeholder="z. B. Übungen bei Schulterschmerzen, Was hilft bei Ischias?" style="flex:1;min-width:220px">' +
      '<button type="button" class="ppa-b" data-p="gen"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Claude schreibt … (1–2 Min.)' : 'Entwurf erstellen') + '</button></div>' +
      (msg ? '<div class="note">' + esc(msg) + '</div>' : '') +
      (list.length ? list.map(function (a, i) {
        return '<div class="ppa-it" data-p="open" data-i="' + i + '"><div style="flex:1;min-width:0"><b>' + esc(a.titel) + '</b><small>' + esc(new Date(a.updated_at).toLocaleDateString('de-DE')) + ' · ' + esc(a.thema || '') + '</small></div><span class="pill ' + (a.status === 'veroeffentlicht' ? 'on">Online' : 'dr">Entwurf') + '</span></div>';
      }).join('') : '<p style="color:#5A6788;margin-top:16px">Noch keine Artikel.</p>') + '</div>';
  }
  function qHtml(q, i) {
    return '<div class="q"><div><b>[' + (i + 1) + ']</b> ' + esc(q.herausgeber ? q.herausgeber + ': ' : '') + '<a href="' + esc(q.url) + '" target="_blank" rel="noopener">' + esc(q.titel || q.url) + '</a><br>' +
      (q.geprueft ? '<span class="ok">Von der Websuche gefunden</span>' : '<span class="warn">Nicht von der Websuche bestätigt – bitte Link öffnen und prüfen</span>') + '</div>' +
      '<button type="button" class="ppa-x" data-p="qdel" data-i="' + i + '" aria-label="Quelle entfernen" style="width:34px;height:34px">' + X + '</button></div>';
  }
  function md(t) {
    return String(t || '').split(/\n{2,}/).map(function (b) {
      var m = b.match(/^#{2,4}\s+(.*)/); if (m) return '<h2>' + esc(m[1]) + '</h2>';
      if (/^\s*[-*]\s/.test(b)) return '<ul>' + b.split('\n').map(function (l) { return '<li>' + esc(l.replace(/^\s*[-*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
      return '<p>' + esc(b).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function showEdit(msg) {
    var a = cur, o = ov(), on = a.status === 'veroeffentlicht';
    o.innerHTML = '<div class="ppa">' + head(on ? 'Artikel (online)' : 'Entwurf prüfen', true) +
      '<label class="l" for="ppa-ti">Titel</label><input type="text" id="ppa-ti" maxlength="160" value="' + esc(a.titel) + '">' +
      '<label class="l" for="ppa-ku">Kurzbeschreibung (für Google, max. 155 Zeichen)</label><input type="text" id="ppa-ku" maxlength="200" value="' + esc(a.kurz) + '">' +
      '<label class="l" for="ppa-in">Text <span style="font-weight:600;color:#5A6788">(## = Zwischenüberschrift, - = Liste, [1] = Quellenverweis)</span></label>' +
      '<div class="row" style="margin-top:0;margin-bottom:8px"><button type="button" class="ppa-b g" data-p="prev">' + (prev ? 'Bearbeiten' : 'Vorschau') + '</button></div>' +
      (prev ? '<div class="pv">' + md(a.inhalt) + '</div>' : '<textarea id="ppa-in">' + esc(a.inhalt) + '</textarea>') +
      '<label class="l">Quellen</label>' + ((a.quellen || []).length ? a.quellen.map(qHtml).join('') : '<p class="warn">Keine Quellen – bitte mindestens eine seriöse Quelle hinzufügen.</p>') +
      '<div class="row" style="margin-top:8px"><input type="text" id="ppa-qu" placeholder="https://… (weitere Quelle)" style="flex:1;min-width:200px"><input type="text" id="ppa-qt" placeholder="Titel / Herausgeber" style="flex:1;min-width:160px"><button type="button" class="ppa-b g" data-p="qadd">Hinzufügen</button></div>' +
      '<div class="note">Bitte vor dem Veröffentlichen prüfen: Stimmen die Inhalte fachlich? Passen die Übungen? Führen die Quellen-Links zu seriösen Seiten und stützen sie die Aussagen? Der Text ist von Claude in eigenen Worten geschrieben – trotzdem kann die KI Fehler machen.</div>' +
      (on ? '' : '<label class="chk"><input type="checkbox" id="ppa-ok"><span>Ich habe Inhalt und Quellen geprüft und bin damit einverstanden, dass der Artikel auf physiopros.de erscheint.</span></label>') +
      (msg ? '<div class="note" style="background:#EEF4FF;border-color:#C9D8FB;color:#1F3F8F">' + esc(msg) + '</div>' : '') +
      '<div class="row"><button type="button" class="ppa-b g" data-p="save">Speichern</button>' +
      (on ? '<a class="ppa-b g" style="display:inline-flex;align-items:center;text-decoration:none" target="_blank" rel="noopener" href="/physiotherapie/ratgeber/?a=' + encodeURIComponent(a.slug) + '">Ansehen</a><button type="button" class="ppa-b g" data-p="unpub">Offline nehmen</button>'
        : '<button type="button" class="ppa-b" data-p="pub">Veröffentlichen</button>') +
      '<span style="flex:1"></span><button type="button" class="ppa-b r" data-p="del">Löschen</button></div></div>';
  }
  function readForm() {
    if (!cur) return; var g = function (id) { var e = document.getElementById(id); return e ? e.value : null; };
    var t = g('ppa-ti'), k = g('ppa-ku'), i = g('ppa-in');
    if (t != null) cur.titel = t.trim(); if (k != null) cur.kurz = k.trim(); if (i != null) cur.inhalt = i;
  }
  function save(extra) {
    readForm();
    var d = { titel: cur.titel, kurz: cur.kurz, inhalt: cur.inhalt, quellen: cur.quellen || [], updated_at: new Date().toISOString() };
    for (var k in (extra || {})) d[k] = extra[k];
    return sb().from('artikel').update(d).eq('id', cur.id).select().single().then(function (r) { if (r.error) throw r.error; cur = r.data; return cur; });
  }
  function onInput() {}
  function onClick(e) {
    var o = document.getElementById('ppa-ov');
    if (e.target === o) return;
    var b = e.target.closest('[data-p]'); if (!b) return;
    var p = b.getAttribute('data-p');
    if (p === 'close') close();
    else if (p === 'list') { readForm(); cur = null; prev = false; load().then(function () { showList(); }); }
    else if (p === 'open') { cur = JSON.parse(JSON.stringify(list[+b.getAttribute('data-i')])); prev = false; showEdit(); }
    else if (p === 'prev') { readForm(); prev = !prev; showEdit(); }
    else if (p === 'gen') {
      var th = (document.getElementById('ppa-th') || {}).value || ''; if (th.trim().length < 3) return;
      busy = true; showList();
      sb().functions.invoke('plattform', { body: { action: 'artikel_entwurf', thema: th.trim() } }).then(function (r) {
        busy = false; var d = r.data || {};
        if (!d.ok) { showList(d.error || (r.error && r.error.message) || 'Fehler beim Erstellen.'); return; }
        cur = d.artikel; prev = true; showEdit('Entwurf fertig. Bitte lesen, korrigieren und die Quellen prüfen.');
      }, function (e) { busy = false; showList('Fehler: ' + (e && e.message || e)); });
    }
    else if (p === 'qdel') { readForm(); cur.quellen.splice(+b.getAttribute('data-i'), 1); showEdit(); }
    else if (p === 'qadd') {
      readForm(); var u = ((document.getElementById('ppa-qu') || {}).value || '').trim(), tt = ((document.getElementById('ppa-qt') || {}).value || '').trim();
      if (!/^https:\/\/\S+$/.test(u)) { showEdit('Bitte einen vollständigen Link mit https:// eingeben.'); return; }
      cur.quellen = (cur.quellen || []).concat([{ url: u, titel: tt || u, herausgeber: '', geprueft: false }]); showEdit();
    }
    else if (p === 'save') save().then(function () { showEdit('Gespeichert.'); }, function (er) { showEdit('Fehler: ' + er.message); });
    else if (p === 'pub') {
      var ok = document.getElementById('ppa-ok'); readForm();
      if (!ok || !ok.checked) { showEdit('Bitte zuerst bestätigen, dass du den Artikel geprüft hast.'); return; }
      if (!(cur.quellen || []).length) { showEdit('Bitte mindestens eine Quelle angeben.'); return; }
      var now = new Date().toISOString();
      save({ status: 'veroeffentlicht', geprueft_am: now, published_at: cur.published_at || now }).then(function () { showEdit('Veröffentlicht – der Artikel ist jetzt auf physiopros.de/physiotherapie/ratgeber/ zu sehen.'); }, function (er) { showEdit('Fehler: ' + er.message); });
    }
    else if (p === 'unpub') save({ status: 'entwurf' }).then(function () { showEdit('Offline genommen.'); }, function (er) { showEdit('Fehler: ' + er.message); });
    else if (p === 'del') {
      var did = cur.id;
      ppAsk('Artikel „{0}“ endgültig löschen?', { args: [cur.titel], del: 1 }).then(function (y) { if (y) sb().from('artikel').delete().eq('id', did).then(function () { cur = null; load().then(function () { showList('Gelöscht.'); }); }); });
    }
  }
  window.ppArtikel = function () { if (!sb()) return; load().then(function () { showList(); }); };

  function menu() {
    if (isAdm !== true) return;
    var anchor = document.getElementById('nav-empfang');
    if (!anchor || document.getElementById('nav-ppa')) return;
    var m = document.createElement('button'); m.type = 'button'; m.id = 'nav-ppa'; m.className = 'dropdown-item';
    m.innerHTML = IC + ' Ratgeber-Artikel';
    m.onclick = function () { try { closeDropdown(); } catch (e) {} window.ppArtikel(); };
    anchor.parentNode.insertBefore(m, anchor);
  }
  var tries = 0;
  (function check() {
    if (++tries > 30) return;
    var c = sb(); if (!c) { setTimeout(check, 2000); return; }
    c.rpc('is_admin').then(function (r) { if (r.error) { setTimeout(check, 4000); return; } isAdm = r.data === true; if (isAdm) menu(); else setTimeout(check, 5000); });
  })();
  new MutationObserver(function () { if (isAdm) menu(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
