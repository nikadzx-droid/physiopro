// PhysioPro – Kalender im Praxis-Stil: Seitenleiste mit Monatskalender, Ansichten Tagesliste / Tag / Woche / Monat,
// Sprechzeiten hell, Rest grau, Abwesenheiten als dunkle Blöcke.
(function () {
  if (typeof renderDashWeek !== 'function') return;
  var MODES = [['list', 'Tagesliste'], ['day', 'Tag'], ['week', 'Woche'], ['month', 'Monat']];
  var mode = (function () { try { return localStorage.getItem('pp_calview') || 'week'; } catch (e) { return 'week'; } })();
  var miniM = null, hidden = {};
  var WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var CATS = [['Hausbesuch', '#dc2626'], ['Krankengymnastik', '#2459E6'], ['Manuelle Therapie', '#7c3aed'], ['Massage', '#16a34a'], ['MLD', '#d97706'], ['KGG', '#2F66F0'], ['Elektrotherapie', '#db2777']];
  var ICAL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M10 14h4"/></svg>';
  var ICAL1 = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><rect x="8" y="13" width="4" height="4" fill="currentColor"/></svg>';
  var ILIST = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h12M9 12h12M9 18h12M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>';
  var ISEARCH = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
  var VIDEO = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3z"/></svg>';
  function esc(s) { return typeof dwEsc === 'function' ? dwEsc(s) : String(s == null ? '' : s); }
  function key(d) { return dwKey(d); }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mins(hm) { var p = String(hm || '').split(':'); return parseInt(p[0], 10) * 60 + (parseInt(p[1], 10) || 0); }
  function colorOf(t) { return t.hausbesuch ? HAUS_COLOR : artColor(t.art); }
  function visible(t) { return !hidden[colorOf(t)]; }
  function nameFmt(n) {
    var p = String(n || '').trim().split(/\s+/); if (p.length < 2) return '<b>' + esc(n) + '</b>';
    var last = p.pop(); return '<b>' + esc(last.toUpperCase()) + '</b> ' + esc(p.join(' '));
  }
  function hoursFor(wdi) { // wdi: 0 = Mo … 6 = So → [[startMin, endMin], …]
    var prof = window.ppMyProfile ? window.ppMyProfile() : null, h = prof && prof.hours;
    var jsDay = String((wdi + 1) % 7);
    if (h && Object.keys(h).length) return (h[jsDay] || []).map(function (r) { return [mins(r[0]), mins(r[1])]; });
    return wdi < 5 ? [[8 * 60, 18 * 60]] : [];
  }
  function save() { try { localStorage.setItem('pp_calview', mode); } catch (e) {} }

  // ── Grundgerüst: Seitenleiste + Werkzeugleiste ──
  function layout() {
    var card = document.getElementById('dash-week'); if (!card || card.getAttribute('data-dc')) return;
    card.setAttribute('data-dc', '1'); card.classList.add('dc-card');
    var bar = card.querySelector('.dw-bar'), scroll = document.getElementById('dw-scroll'), legend = document.getElementById('dw-legend');
    var wrap = document.createElement('div'); wrap.className = 'dc-wrap';
    var side = document.createElement('aside'); side.className = 'dc-side';
    side.innerHTML = '<button class="dc-new" onclick="dwNew(event)"><span>+</span> Termin anlegen</button>' +
      '<div class="dc-mini" id="dc-mini"></div>' +
      '<button class="dc-sb" onclick="abwOpen()">🚫 Abwesenheit eintragen</button>' +
      '<button class="dc-sb" onclick="dcHours()">🕒 Sprechzeiten ändern</button>' +
      '<button class="dc-sb" id="dc-rangebtn" onclick="dcRange()">⏱ Uhrzeit: ' + rangeLbl() + '</button>' +
      '<div class="dc-filt"><div class="dc-ft">Behandlungsarten</div><div id="dc-cats"></div></div>';
    var main = document.createElement('div'); main.className = 'dc-main';
    bar.className = 'dc-bar';
    bar.innerHTML = '<div class="dc-l"><button class="dc-btn" onclick="dwToday()">Heute</button><button class="dc-ic" onclick="dwNav(-1)" aria-label="Zurück">‹</button><button class="dc-ic" onclick="dwNav(1)" aria-label="Weiter">›</button><div class="dw-title" id="dw-title"></div></div>' +
      '<div class="dc-seg" id="dc-seg">' + MODES.map(function (m) { return '<button data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<div class="dc-r"><button class="dc-btn dc-mob" onclick="abwOpen()" title="Abwesenheit">🚫</button><button class="dc-btn dc-pri dc-mob" onclick="dwNew(event)">+ Termin</button></div>' +
      '<div class="dc-mbar"><button class="dc-mi" id="dc-mset" aria-label="Kalenderanzeige">' + ICAL + '</button><button class="dc-mt" id="dc-mtitle"><span id="dc-mtt"></span> <i>▾</i></button><span style="flex:1"></span><button class="dc-mi" id="dc-msearch" aria-label="Termin suchen">' + ISEARCH + '</button></div>' +
      '<div class="dc-mdrop" id="dc-mdrop"><div class="dc-mini" id="dc-mini-m"></div></div>';
    card.insertBefore(wrap, bar);
    wrap.appendChild(side); wrap.appendChild(main);
    main.appendChild(bar); main.appendChild(scroll); if (legend) legend.style.display = 'none';
    bar.querySelector('#dc-mset').onclick = sheetView;
    bar.querySelector('#dc-msearch').onclick = sheetSearch;
    bar.querySelector('#dc-mtitle').onclick = function () { var d = document.getElementById('dc-mdrop'); d.classList.toggle('open'); mini(); };
    bar.querySelector('#dc-mdrop').addEventListener('click', function (e) {
      var nav = e.target.closest('[data-mn]'); if (nav) { miniM.setMonth(miniM.getMonth() + parseInt(nav.getAttribute('data-mn'), 10)); mini(); return; }
      var d = e.target.closest('[data-k]'); if (!d) return;
      document.getElementById('dc-mdrop').classList.remove('open'); goto(parse(d.getAttribute('data-k')));
    });
    var fab = document.createElement('div'); fab.className = 'dc-fab';
    fab.innerHTML = '<button class="dc-fh" onclick="dwToday()">⟲ Heute</button><button class="dc-fc" onclick="dwNew(event)">+ Erstellen</button>';
    card.appendChild(fab);
    var sx = 0, sy = 0, st = 0;
    scroll.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
    scroll.addEventListener('touchend', function (e) {
      if (window.innerWidth > 760 || mode === 'month') return;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - st < 700) dwNav(dx < 0 ? 1 : -1);
    }, { passive: true });
    bar.querySelector('#dc-seg').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-m]'); if (!b) return; setMode(b.getAttribute('data-m'));
    });
    side.querySelector('#dc-mini').addEventListener('click', function (e) {
      var nav = e.target.closest('[data-mn]'); if (nav) { miniM.setMonth(miniM.getMonth() + parseInt(nav.getAttribute('data-mn'), 10)); mini(); return; }
      var d = e.target.closest('[data-k]'); if (!d) return;
      goto(parse(d.getAttribute('data-k')));
    });
    side.querySelector('#dc-cats').addEventListener('change', function (e) {
      var c = e.target.getAttribute('data-c'); if (!c) return; if (e.target.checked) delete hidden[c]; else hidden[c] = 1; renderDashWeek();
    });
    side.querySelector('#dc-cats').innerHTML = CATS.map(function (c) {
      return '<label><input type="checkbox" checked data-c="' + c[1] + '"><i style="background:' + c[1] + '"></i>' + c[0] + '</label>';
    }).join('');
  }
  function goto(d) {
    d = new Date(d); d.setHours(0, 0, 0, 0);
    if (mode === 'week') dashStart = dwSpan() === 7 ? dwMonday(d) : d;
    else if (mode === 'month') dashStart = new Date(d.getFullYear(), d.getMonth(), 1);
    else dashStart = d;
    dwScrolled = false; renderDashWeek();
  }
  function setMode(m) {
    var cur = dashStart ? new Date(dashStart) : new Date();
    if (mode === 'month' && m !== 'month') { var t = new Date(); cur = (t.getMonth() === cur.getMonth() && t.getFullYear() === cur.getFullYear()) ? t : cur; }
    // Von Woche zu Tag/Tagesliste: liegt heute in der angezeigten Woche, mit heute beginnen (nicht mit Montag)
    if (mode === 'week' && m !== 'week') { var td = new Date(); td.setHours(0, 0, 0, 0); var st = new Date(cur); st.setHours(0, 0, 0, 0); var en = new Date(st); en.setDate(en.getDate() + (dwSpan ? dwSpan() : 7)); if (td >= st && td < en) cur = td; }
    mode = m; save(); dashStart = null; goto(cur);
  }
  window.dcHours = function () { if (window.ppHours) ppHours('kalender'); };

  // ── Monatskalender in der Seitenleiste ──
  function mini() {
    var el = document.getElementById('dc-mini'); if (!el) return;
    if (!miniM) { miniM = new Date(dashStart || new Date()); miniM.setDate(1); }
    var y = miniM.getFullYear(), mo = miniM.getMonth(), first = new Date(y, mo, 1), off = (first.getDay() + 6) % 7;
    var start = new Date(y, mo, 1 - off), today = key(new Date()), has = {};
    termine.forEach(function (t) { if (t && t.datum && t.status !== 'abgesagt') has[t.datum] = 1; });
    var span = dwSpan(), vis = {};
    if (dashStart && mode !== 'month') for (var v = 0; v < (mode === 'week' ? span : 1); v++) { var x = new Date(dashStart); x.setDate(x.getDate() + v); vis[key(x)] = 1; }
    var h = '<div class="dc-mh"><button data-mn="-1" aria-label="Vorheriger Monat">‹</button><b>' + MON[mo] + ' ' + y + '</b><button data-mn="1" aria-label="Nächster Monat">›</button></div><div class="dc-mg">' +
      WD.map(function (w) { return '<span class="dc-wd">' + w + '</span>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i); var k = key(d);
      h += '<button data-k="' + k + '" class="' + (d.getMonth() !== mo ? 'o ' : '') + (k === today ? 't ' : '') + (vis[k] ? 's ' : '') + (has[k] ? 'h' : '') + '">' + d.getDate() + '</button>';
    }
    el.innerHTML = h + '</div>';
    var m2 = document.getElementById('dc-mini-m'); if (m2) m2.innerHTML = el.innerHTML;
  }

  // ── Angezeigte Uhrzeit (von–bis) ──
  function getRange() { try { var v = JSON.parse(localStorage.getItem('physio_calhours') || 'null'); if (v && v.von >= 0 && v.bis > v.von && v.bis <= 24) return v; } catch (e) {} return null; }
  function rangeLbl() { var r = getRange(); return r ? ('0' + r.von).slice(-2) + ':00–' + ('0' + r.bis).slice(-2) + ':00' : 'automatisch'; }
  function rangeBtn() { var b = document.getElementById('dc-rangebtn'); if (b) b.textContent = '⏱ Uhrzeit: ' + rangeLbl(); }
  window.dcRange = function () {
    var r = getRange() || { von: 7, bis: 19 }, auto = !getRange();
    var o = document.getElementById('dc-range'); if (!o) { o = document.createElement('div'); o.id = 'dc-range'; document.body.appendChild(o); }
    function opts(from, to, sel) { var h = ''; for (var i = from; i <= to; i++) h += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + ('0' + i).slice(-2) + ':00</option>'; return h; }
    o.innerHTML = '<div class="dr-box" role="dialog" aria-label="Angezeigte Uhrzeit"><div class="dr-h"><b>Angezeigte Uhrzeit</b><button class="dr-x" aria-label="Schließen">✕</button></div>' +
      '<p class="dr-p">Welche Stunden soll dein Kalender zeigen?</p>' +
      '<div class="dr-q">' + [[7, 19, 'Standard'], [6, 22, 'Ganzer Tag'], [8, 18, 'Tagsüber'], [17, 20, 'Abends']].map(function (q) { return '<button type="button" data-v="' + q[0] + '" data-b="' + q[1] + '">' + q[2] + '<small>' + q[0] + '–' + q[1] + ' Uhr</small></button>'; }).join('') + '</div>' +
      '<div class="dr-row"><label>Von<select id="dr-von">' + opts(0, 23, r.von) + '</select></label><label>Bis<select id="dr-bis">' + opts(1, 24, r.bis) + '</select></label></div>' +
      '<div class="dr-err" id="dr-err"></div>' +
      '<label class="dr-auto"><input type="checkbox" id="dr-auto"' + (auto ? ' checked' : '') + '> Automatisch (7–19 Uhr, erweitert sich bei früheren oder späteren Terminen)</label>' +
      '<div class="dr-f"><button type="button" class="dr-c">Abbrechen</button><button type="button" class="dr-s">Speichern</button></div></div>';
    o.classList.add('show'); document.body.style.overflow = 'hidden';
    var von = o.querySelector('#dr-von'), bis = o.querySelector('#dr-bis'), au = o.querySelector('#dr-auto');
    function close() { o.classList.remove('show'); document.body.style.overflow = ''; }
    o.onclick = function (e) {
      if (e.target === o || e.target.closest('.dr-x') || e.target.closest('.dr-c')) return close();
      var q = e.target.closest('.dr-q button'); if (q) { von.value = q.getAttribute('data-v'); bis.value = q.getAttribute('data-b'); au.checked = false; return; }
      if (e.target.closest('.dr-s')) {
        var v = +von.value, b = +bis.value;
        if (!au.checked && b <= v) { o.querySelector('#dr-err').textContent = '„Bis“ muss später als „Von“ sein.'; return; }
        try { localStorage.setItem('physio_calhours', au.checked ? '{"auto":true}' : JSON.stringify({ von: v, bis: b })); } catch (x) {}
        close(); rangeBtn(); dwScrolled = false; renderDashWeek();
        try { var sc = document.getElementById('dw-scroll'); if (sc && !au.checked) sc.scrollTop = 0; } catch (x) {}
      }
    };
    von.onchange = bis.onchange = function () { au.checked = false; };
  };

  // ── Handy: Kalenderanzeige & Suche als Blätter ──
  function sheet(title, html) {
    var o = document.getElementById('dc-sheet'); if (!o) { o = document.createElement('div'); o.id = 'dc-sheet'; document.body.appendChild(o); }
    o.innerHTML = '<div class="dc-sh"><div class="dc-shh"><b>' + esc(title) + '</b><button class="dc-shx" aria-label="Schließen">✕</button></div><div class="dc-shb">' + html + '</div></div>';
    o.classList.add('show'); document.body.style.overflow = 'hidden';
    o.onclick = function (e) { if (e.target === o || e.target.closest('.dc-shx')) closeSheet(); };
    return o;
  }
  function closeSheet() { var o = document.getElementById('dc-sheet'); if (o) o.classList.remove('show'); document.body.style.overflow = ''; }
  function sheetView() {
    var cur = mode === 'day' ? 'day' : mode === 'list' ? 'list' : mode === 'month' ? 'month' : 'week';
    var opts = [['day', '1 Tag', ICAL1], ['week', '3 Tage', ICAL], ['list', 'Liste', ILIST], ['month', 'Monat', ICAL]];
    var hint = (function () { try { return !localStorage.getItem('pp_cal_hint'); } catch (e) { return true; } })();
    var o = sheet('Kalenderanzeige', '<div class="dc-sl">Anzeige wählen</div><div class="dc-opts">' + opts.map(function (x) {
      return '<button class="dc-opt' + (x[0] === cur ? ' on' : '') + '" data-v="' + x[0] + '"><span class="r"></span>' + x[2] + '<span>' + x[1] + '</span></button>';
    }).join('') + '</div>' +
      (hint ? '<div class="dc-hint"><span>📱↻</span><span>Dreh dein Handy quer, um die ganze Woche zu sehen.</span><button class="dc-hx" aria-label="Hinweis schließen">✕</button></div>' : '') +
      '<div class="dc-sl">Behandlungsarten anzeigen</div><div class="dc-cats-m">' + CATS.map(function (c) {
        return '<label><input type="checkbox" data-c="' + c[1] + '"' + (hidden[c[1]] ? '' : ' checked') + '><i style="background:' + c[1] + '"></i>' + c[0] + '</label>';
      }).join('') + '</div>' +
      '<div class="dc-sl">Mehr</div><button class="dc-sbtn" data-a="abw">🚫 Abwesenheit eintragen</button><button class="dc-sbtn" data-a="hrs">🕒 Sprechzeiten ändern</button><button class="dc-sbtn" data-a="range">⏱ Angezeigte Uhrzeit: ' + rangeLbl() + '</button>' +
      '<button class="dc-done">Fertig</button>');
    o.querySelector('.dc-shb').addEventListener('click', function (e) {
      var b = e.target.closest('.dc-opt'); if (b) { o.querySelectorAll('.dc-opt').forEach(function (x) { x.classList.toggle('on', x === b); }); setMode(b.getAttribute('data-v')); return; }
      if (e.target.closest('.dc-hx')) { try { localStorage.setItem('pp_cal_hint', '1'); } catch (x) {} e.target.closest('.dc-hint').remove(); return; }
      var a = e.target.closest('.dc-sbtn'); if (a) { closeSheet(); var aa = a.getAttribute('data-a'); if (aa === 'abw') abwOpen(); else if (aa === 'range') dcRange(); else dcHours(); return; }
      if (e.target.closest('.dc-done')) closeSheet();
    });
    o.querySelector('.dc-shb').addEventListener('change', function (e) {
      var c = e.target.getAttribute('data-c'); if (!c) return; if (e.target.checked) delete hidden[c]; else hidden[c] = 1;
      var d = document.querySelector('#dc-cats input[data-c="' + c + '"]'); if (d) d.checked = e.target.checked; renderDashWeek();
    });
  }
  function sheetSearch() {
    var o = sheet('Termin suchen', '<input type="search" class="dc-q" placeholder="Name des Patienten …" autocomplete="off"><div class="dc-res"><p class="dc-rmu">Tippe einen Namen ein.</p></div>');
    var inp = o.querySelector('.dc-q'), res = o.querySelector('.dc-res'), today = key(new Date());
    setTimeout(function () { inp.focus(); }, 60);
    inp.oninput = function () {
      var q = inp.value.trim().toLowerCase(); if (q.length < 2) { res.innerHTML = '<p class="dc-rmu">Tippe einen Namen ein.</p>'; return; }
      var hits = termine.map(function (t, i) { return { t: t, i: i }; }).filter(function (x) { return x.t && String(x.t.patient || '').toLowerCase().indexOf(q) >= 0; })
        .sort(function (a, b) { var A = a.t.datum >= today, B = b.t.datum >= today; if (A !== B) return A ? -1 : 1; return A ? (a.t.datum + a.t.uhrzeit).localeCompare(b.t.datum + b.t.uhrzeit) : (b.t.datum + b.t.uhrzeit).localeCompare(a.t.datum + a.t.uhrzeit); }).slice(0, 30);
      res.innerHTML = hits.length ? hits.map(function (x) {
        var d = parse(x.t.datum);
        return '<button class="dc-hit' + (x.t.datum < today ? ' past' : '') + '" data-k="' + x.t.datum + '"><i style="background:' + colorOf(x.t) + '"></i><span><b>' + esc(x.t.patient) + '</b><small>' + WD[(d.getDay() + 6) % 7] + '. ' + d.getDate() + '. ' + MON[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear() + ' · ' + esc(x.t.uhrzeit) + ' · ' + esc(x.t.art || '') + '</small></span></button>';
      }).join('') : '<p class="dc-rmu">Keine Termine gefunden.</p>';
    };
    res.onclick = function (e) { var b = e.target.closest('.dc-hit'); if (!b) return; closeSheet(); mode = 'day'; save(); dashStart = null; goto(parse(b.getAttribute('data-k'))); };
  }

  // ── Wochen-/Tagesraster verfeinern ──
  function polish() {
    var grid = document.getElementById('dw-grid'); if (!grid) return;
    grid.classList.remove('dc-month', 'dc-list');
    grid.querySelectorAll('.dw-dh').forEach(function (dh, i) {
      var col = grid.querySelectorAll('.dw-col')[i]; if (!col) return;
      var d = parse(col.getAttribute('data-day')), wdi = (d.getDay() + 6) % 7;
      var n = termine.filter(function (t) { return t && t.datum === col.getAttribute('data-day') && t.status !== 'abgesagt'; }).length;
      dh.innerHTML = '<span>' + WD[wdi] + '. <b>' + d.getDate() + '.</b></span>' + (n ? '<small>' + n + ' Termin' + (n > 1 ? 'e' : '') + '</small>' : '');
      dh.style.cursor = 'pointer'; dh.title = 'Tagesansicht';
      dh.onclick = function () { mode = 'day'; save(); dashStart = null; goto(d); };
    });
    grid.querySelectorAll('.dw-col').forEach(function (col) {
      var d = parse(col.getAttribute('data-day')), wdi = (d.getDay() + 6) % 7, sm = parseInt(col.getAttribute('data-start'), 10);
      var H = col.clientHeight || parseFloat(col.parentNode.style.height) || 0, em = sm + H / DW_PX;
      var open = hoursFor(wdi).sort(function (a, b) { return a[0] - b[0]; }), gaps = [], c = sm;
      open.forEach(function (r) { if (r[0] > c) gaps.push([c, r[0]]); c = Math.max(c, r[1]); });
      if (c < em) gaps.push([c, em]);
      gaps.forEach(function (g) {
        var top = Math.max(0, (g[0] - sm) * DW_PX), bot = Math.min(H, (g[1] - sm) * DW_PX); if (bot <= top) return;
        var x = document.createElement('div'); x.className = 'dc-off'; x.style.top = top + 'px'; x.style.height = (bot - top) + 'px';
        col.insertBefore(x, col.firstChild);
      });
    });
    grid.querySelectorAll('.dw-ev').forEach(function (el) {
      var t = termine[parseInt(el.getAttribute('data-idx'), 10)]; if (!t) return;
      if (!visible(t)) { el.style.display = 'none'; return; }
      var tall = el.offsetHeight >= 34, st = t.status || 'geplant';
      el.classList.toggle('st-done', st === 'abgeschlossen' || st === 'erledigt'); el.classList.toggle('st-off', st === 'abgesagt');
      if (window.innerWidth <= 760) {
        var pp = String(t.patient || '').trim().split(/\s+/), ln = pp.length > 1 ? pp.pop() : pp[0] || '', fn = pp.length ? pp.join(' ') : '';
        el.innerHTML = '<div class="dc-m1">' + (st === 'abgeschlossen' ? '<i class="dc-ok">✓</i>' : '') + '<b>' + esc(ln.toUpperCase()) + '</b>' + (fn ? ' ' + esc(fn) : '') + ((window.ppIsVideo && ppIsVideo(t)) ? ' <span class="dc-vi">' + VIDEO + '</span>' : '') + (t.hausbesuch ? ' 🏠' : '') + '</div>' +
          (el.offsetHeight >= 40 ? '<div class="dc-m2">' + esc(t.art || t.uhrzeit) + '</div>' : '');
        return;
      }
      el.innerHTML = '<div class="dc-l1">' + (st === 'abgeschlossen' ? '✓ ' : '') + nameFmt(t.patient) + ' <span class="dc-tm">' + esc(t.uhrzeit) + '</span>' +
        ((window.ppIsVideo && ppIsVideo(t)) ? '<span class="dc-vi" title="Videotermin">' + VIDEO + '</span>' : '') + (t.hausbesuch ? '<span class="dc-vi" title="Hausbesuch">🏠</span>' : '') + '</div>' +
        (tall && t.art ? '<div class="dw-art">' + esc(t.art) + (st === 'abgesagt' ? ' · abgesagt' : '') + '</div>' : '');
    });
    grid.querySelectorAll('.dw-abw').forEach(function (a) {
      var col = a.parentNode, sm = parseInt(col.getAttribute('data-start'), 10), m = sm + parseFloat(a.style.top) / DW_PX;
      var txt = a.textContent.replace(/^🚫\s*/, '');
      a.innerHTML = '<b>' + esc(txt) + '</b> ' + dwFmt(Math.round(m));
    });
  }

  // ── Monatsansicht ──
  function month() {
    var host = document.getElementById('dw-grid'); if (!host) return;
    if (!dashStart) { var t0 = new Date(); dashStart = new Date(t0.getFullYear(), t0.getMonth(), 1); }
    var y = dashStart.getFullYear(), mo = dashStart.getMonth(), first = new Date(y, mo, 1), off = (first.getDay() + 6) % 7;
    var start = new Date(y, mo, 1 - off), today = key(new Date()), by = {};
    termine.forEach(function (t, i) { if (t && t.datum && visible(t)) (by[t.datum] = by[t.datum] || []).push({ t: t, i: i }); });
    var te = document.getElementById('dw-title'); if (te) te.textContent = MON[mo] + ' ' + y;
    var abw = (typeof abwesenheit !== 'undefined' && Array.isArray(abwesenheit)) ? abwesenheit : [];
    var h = '<div class="dc-mo">' + WD.map(function (w) { return '<div class="dc-moh">' + w + '</div>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i); var k = key(d), list = (by[k] || []).sort(function (a, b) { return mins(a.t.uhrzeit) - mins(b.t.uhrzeit); });
      var ab = abw.filter(function (a) { return k >= a.von && k <= a.bis; })[0];
      h += '<div class="dc-mc' + (d.getMonth() !== mo ? ' o' : '') + (k === today ? ' t' : '') + '" data-k="' + k + '"><span class="dc-mn">' + d.getDate() + '</span>' +
        (ab ? '<div class="dc-mab">' + esc(ab.grund || 'Abwesend') + (ab.ganztag ? '' : ' ' + ab.start) + '</div>' : '') +
        list.slice(0, 3).map(function (x) {
          var c = colorOf(x.t);
          return '<div class="dc-mev' + (x.t.status === 'abgesagt' ? ' x' : '') + '" data-i="' + x.i + '" style="border-left-color:' + c + ';background:color-mix(in srgb,' + c + ' 14%,var(--white,#fff))"><span>' + esc(x.t.uhrzeit) + '</span> ' + esc(x.t.patient) + '</div>';
        }).join('') + (list.length > 3 ? '<div class="dc-more">+' + (list.length - 3) + ' weitere</div>' : '') + '</div>';
    }
    host.innerHTML = h + '</div>';
    host.className = 'dc-month';
    host.onclick = function (e) {
      var ev = e.target.closest('.dc-mev'); if (ev) { openEditTermin(parseInt(ev.getAttribute('data-i'), 10)); return; }
      var c = e.target.closest('.dc-mc'); if (c) { mode = 'day'; save(); dashStart = null; goto(parse(c.getAttribute('data-k'))); }
    };
  }

  // ── Tagesliste ──
  function dayList() {
    var host = document.getElementById('dw-grid'); if (!host) return;
    if (!dashStart) { dashStart = new Date(); dashStart.setHours(0, 0, 0, 0); }
    var k = key(dashStart), d = dashStart, wdi = (d.getDay() + 6) % 7;
    var te = document.getElementById('dw-title'); if (te) te.textContent = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][wdi] + ', ' + d.getDate() + '. ' + MON[d.getMonth()] + ' ' + d.getFullYear();
    var list = termine.map(function (t, i) { return { t: t, i: i }; }).filter(function (x) { return x.t && x.t.datum === k && visible(x.t); })
      .sort(function (a, b) { return mins(a.t.uhrzeit) - mins(b.t.uhrzeit); });
    var abw = (typeof abwesenheit !== 'undefined' && Array.isArray(abwesenheit) ? abwesenheit : []).filter(function (a) { return k >= a.von && k <= a.bis; });
    var h = '<div class="dc-ls">';
    abw.forEach(function (a) { h += '<div class="dc-lab">🚫 <b>' + esc(a.grund || 'Abwesend') + '</b> ' + (a.ganztag ? 'ganztägig' : esc(a.start) + '–' + esc(a.ende)) + '</div>'; });
    if (!list.length) h += '<div class="dc-lempty">Keine Termine an diesem Tag.<br><button class="dc-btn dc-pri" onclick="openQuickModal(\'' + k + '\',\'09:00\',event)">+ Termin anlegen</button></div>';
    list.forEach(function (x) {
      var t = x.t, c = colorOf(t), st = t.status || 'geplant', e = mins(t.uhrzeit) + (parseInt(t.dauer, 10) || 30);
      h += '<button class="dc-li' + (st === 'abgesagt' ? ' x' : '') + '" data-i="' + x.i + '"><span class="dc-lt"><b>' + esc(t.uhrzeit) + '</b><small>' + dwFmt(e) + '</small></span><i style="background:' + c + '"></i>' +
        '<span class="dc-ln">' + nameFmt(t.patient) + '<small>' + esc(t.art || 'Behandlung') + ' · ' + (parseInt(t.dauer, 10) || 30) + ' Min.' + (t.hausbesuch ? ' · 🏠 Hausbesuch' : '') + ((window.ppIsVideo && ppIsVideo(t)) ? ' · Video' : '') + '</small></span>' +
        '<span class="dc-ls-st ' + st + '">' + (st === 'abgeschlossen' ? 'erledigt' : st) + '</span></button>';
    });
    host.innerHTML = h + '</div>';
    host.className = 'dc-list';
    host.onclick = function (e) { var b = e.target.closest('.dc-li'); if (b) openEditTermin(parseInt(b.getAttribute('data-i'), 10)); };
  }

  // ── Anbindung an den bestehenden Kalender ──
  var baseSpan = dwSpan;
  window.dwSpan = dwSpan = function () { return mode === 'day' ? 1 : baseSpan(); };
  var baseRender = renderDashWeek;
  window.renderDashWeek = renderDashWeek = function () {
    layout();
    var grid = document.getElementById('dw-grid');
    document.querySelectorAll('#dc-seg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === mode); });
    var card = document.getElementById('dash-week'); if (card) card.setAttribute('data-mode', mode);
    var r;
    var sc = document.getElementById('dw-scroll');
    if (mode === 'month' || mode === 'list') { if (sc) sc.scrollTop = 0; }
    if (mode === 'month') month();
    else if (mode === 'list') dayList();
    else { if (grid) { grid.className = ''; grid.onclick = null; } r = baseRender.apply(this, arguments); try { polish(); } catch (e) { console.warn(e); }
      if (mode === 'day' && dashStart) { var te = document.getElementById('dw-title'), dd = dashStart; if (te) te.textContent = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][dd.getDay()] + ', ' + dd.getDate() + '. ' + MON[dd.getMonth()] + ' ' + dd.getFullYear(); } }
    if (dashStart) { miniM = new Date(dashStart); miniM.setDate(1); }
    mini();
    var mt = document.getElementById('dc-mtt'); if (mt && dashStart) mt.textContent = MON[dashStart.getMonth()] + ' ' + dashStart.getFullYear();
    return r;
  };
  window.dwNav = dwNav = function (dir) {
    if (!dashStart) renderDashWeek();
    if (mode === 'month') dashStart = new Date(dashStart.getFullYear(), dashStart.getMonth() + dir, 1);
    else dashStart.setDate(dashStart.getDate() + dir * (mode === 'week' ? dwSpan() : 1));
    renderDashWeek();
  };
  window.dwToday = dwToday = function () { dashStart = null; dwScrolled = false; if (mode === 'month') { var t = new Date(); dashStart = new Date(t.getFullYear(), t.getMonth(), 1); } renderDashWeek(); };

  var css = document.createElement('style');
  css.textContent = [
    '#dash-week.dc-card{padding:0!important;overflow:visible!important;border-radius:18px}',
    '.dc-wrap{display:grid;grid-template-columns:250px minmax(0,1fr);min-height:calc(100vh - 150px)}',
    '#dc-range{position:fixed;inset:0;z-index:400;background:rgba(11,37,69,.45);display:none;align-items:center;justify-content:center;padding:16px}#dc-range.show{display:flex}',
    '.dr-box{background:var(--white,#fff);border-radius:20px;width:100%;max-width:440px;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:12px;color:var(--navy,#2459E6)}',
    '.dr-h{display:flex;justify-content:space-between;align-items:center}.dr-h b{font-size:1.1rem;font-weight:900}.dr-x{width:40px;height:40px;border:0;background:none;font-size:1.1rem;cursor:pointer;color:inherit}',
    '.dr-p{margin:0;color:var(--muted);font-size:.9rem}',
    '.dr-q{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.dr-q button{border:1px solid var(--border);background:var(--white,#fff);border-radius:12px;padding:8px 4px;font:inherit;font-weight:800;font-size:.82rem;cursor:pointer;color:inherit;min-height:52px}.dr-q button small{display:block;font-weight:600;color:var(--muted);font-size:.72rem}.dr-q button:hover{border-color:#1B2230}',
    '.dr-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dr-row label{display:flex;flex-direction:column;gap:4px;font-weight:800;font-size:.82rem}.dr-row select{min-height:44px;border-radius:10px;border:1px solid var(--border);padding:0 10px;font:inherit;font-size:1rem;background:var(--white,#fff);color:inherit}',
    '.dr-auto{display:flex;gap:8px;align-items:flex-start;font-size:.85rem;color:var(--muted);line-height:1.4}.dr-auto input{width:18px;height:18px;margin:1px 0 0;flex:none}',
    '.dr-err{color:#B42318;font-weight:800;font-size:.85rem;min-height:0}.dr-err:empty{display:none}',
    '.dr-f{display:flex;gap:8px;justify-content:flex-end}.dr-f button{min-height:44px;border-radius:12px;padding:0 18px;font:inherit;font-weight:900;cursor:pointer}.dr-c{border:1px solid var(--border);background:none;color:inherit}.dr-s{border:0;background:#1B2230;color:#fff}',
    '@media(max-width:480px){.dr-q{grid-template-columns:repeat(2,minmax(0,1fr))}#dc-range{align-items:flex-end;padding:0}.dr-box{border-radius:20px 20px 0 0;max-width:none;padding-bottom:calc(18px + env(safe-area-inset-bottom))}}',
    '.dc-side{border-right:1px solid var(--border);padding:16px 14px;display:flex;flex-direction:column;gap:12px;background:var(--white)}',
    '.dc-new{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border:0;border-radius:12px;background:var(--primary,#1B2230);color:#fff;font:inherit;font-weight:800;font-size:.95rem;cursor:pointer;box-shadow:0 6px 16px rgba(19,49,92,.25)}',
    '.dc-new span{font-size:1.3rem;line-height:1}',
    '.dc-mh{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.dc-mh b{font-size:.9rem}',
    '.dc-mh button{border:0;background:none;font-size:1.2rem;cursor:pointer;color:var(--text);width:30px;height:30px;border-radius:8px}.dc-mh button:hover{background:var(--bg)}',
    '.dc-mg{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}',
    '.dc-wd{font-size:.68rem;font-weight:800;color:var(--muted);padding:2px 0}',
    '.dc-mg button{position:relative;border:0;background:none;font:inherit;font-size:.78rem;height:30px;border-radius:50%;cursor:pointer;color:var(--text)}',
    '.dc-mg button:hover{background:var(--bg)}.dc-mg button.o{color:var(--muted);opacity:.55}',
    '.dc-mg button.s{background:color-mix(in srgb,var(--primary,#1B2230) 12%,transparent);border-radius:8px}',
    '.dc-mg button.t{background:var(--primary,#1B2230);color:#fff;font-weight:800;border-radius:50%}',
    '.dc-mg button.h:after{content:"";position:absolute;left:50%;bottom:3px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:#D9A23A}',
    '.dc-sb{display:flex;align-items:center;gap:8px;min-height:40px;border:1px solid var(--border);background:var(--white);border-radius:10px;padding:0 12px;font:inherit;font-weight:700;font-size:.84rem;cursor:pointer;color:var(--text);text-align:left}',
    '.dc-sb:hover{background:var(--bg)}',
    '.dc-ft{font-weight:800;font-size:.8rem;margin:6px 0 6px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}',
    '#dc-cats label{display:flex;align-items:center;gap:8px;font-size:.84rem;font-weight:600;padding:4px 0;cursor:pointer;margin:0}',
    '#dc-cats input{width:16px;height:16px;margin:0;accent-color:var(--primary,#1B2230)}#dc-cats i{width:10px;height:10px;border-radius:3px;flex:none}',
    '.dc-main{min-width:0;display:flex;flex-direction:column}',
    '.dc-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid var(--border);flex-wrap:wrap;position:sticky;top:0;z-index:6;background:var(--white);border-radius:0 18px 0 0}',
    '.dc-l,.dc-r{display:flex;align-items:center;gap:6px}',
    '.dc-btn{min-height:36px;border:1px solid var(--border-strong,#C9CFD8);background:var(--white);border-radius:10px;padding:0 14px;font:inherit;font-weight:800;font-size:.84rem;cursor:pointer;color:var(--text)}',
    '.dc-btn.dc-pri{background:var(--primary,#1B2230);border-color:var(--primary,#1B2230);color:#fff}',
    '.dc-ic{width:34px;height:34px;border:0;background:none;font-size:1.35rem;cursor:pointer;border-radius:50%;color:var(--text)}.dc-ic:hover{background:var(--bg)}',
    '.dc-bar .dw-title{font-size:1rem;font-weight:800;margin-left:4px;white-space:nowrap}',
    '.dc-seg{display:flex;background:var(--bg,#F1EEE8);border-radius:999px;padding:3px;gap:2px}',
    '.dc-seg button{border:0;background:none;border-radius:999px;padding:7px 14px;font:inherit;font-weight:700;font-size:.82rem;cursor:pointer;color:var(--muted)}',
    '.dc-seg button.on{background:var(--primary,#1B2230);color:#fff}',
    '.dc-mob{display:none}',
    '#dash-week .dw-scroll{max-height:calc(100vh - 205px);overflow:auto}',
    '#dash-week .dw-head{background:var(--white)}',
    '#dash-week .dw-dh{display:flex;flex-direction:column;align-items:flex-start;padding:8px 10px;font-size:.86rem;color:var(--text);text-align:left}',
    '#dash-week .dw-dh b{font-size:.86rem;display:inline}#dash-week .dw-dh small{font-size:.7rem;color:var(--muted);font-weight:600}',
    '#dash-week .dw-dh.today span{color:#fff;background:var(--primary,#1B2230);border-radius:8px;padding:1px 8px;margin-left:-8px}',
    '#dash-week .dw-dh:hover{background:var(--bg)}',
    '#dash-week .dw-col.we{background-color:transparent}',
    '.dc-off{position:absolute;left:0;right:0;background:color-mix(in srgb,#A9B8C2 22%,transparent);pointer-events:none;z-index:0}',
    '[data-theme="dark"] .dc-off{background:rgba(255,255,255,.05)}',
    '#dash-week .dw-ev{border-left-width:4px;border-radius:5px;padding:3px 6px;box-shadow:0 1px 2px rgba(11,37,69,.12);z-index:1}',
    '#dash-week .dw-ev:hover{box-shadow:0 4px 10px rgba(11,37,69,.18);z-index:5}',
    '.dc-l1{display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.74rem}',
    '.dc-l1 b{font-weight:900;letter-spacing:.01em}.dc-tm{font-weight:600;opacity:.85}.dc-vi{margin-left:auto;display:flex;align-items:center;flex:none}',
    '#dash-week .dw-ev.abgesagt{text-decoration:line-through;opacity:.6}',
    '#dash-week .dw-abw{background:#2F66F0!important;border:0!important;border-radius:5px;color:#fff;font-size:.74rem;padding:4px 7px;box-sizing:border-box;overflow:hidden;z-index:2;opacity:.95;left:2px!important;right:2px!important}',
    '.dc-month{padding:0}.dc-mo{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}',
    '.dc-moh{padding:8px 10px;font-size:.78rem;font-weight:800;color:var(--muted);border-bottom:1px solid var(--border)}',
    '.dc-mc{min-height:112px;border-right:1px solid var(--border);border-bottom:1px solid var(--border);padding:6px;cursor:pointer;display:flex;flex-direction:column;gap:3px;min-width:0}',
    '.dc-mc:hover{background:var(--bg)}.dc-mc.o{background:color-mix(in srgb,#A9B8C2 10%,transparent)}.dc-mc.o .dc-mn{opacity:.45}',
    '.dc-mn{font-size:.8rem;font-weight:800;width:26px;height:26px;display:flex;align-items:center;justify-content:center;border-radius:50%}',
    '.dc-mc.t .dc-mn{background:var(--primary,#1B2230);color:#fff}',
    '.dc-mev{font-size:.72rem;border-left:3px solid;border-radius:4px;padding:2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)}.dc-mev span{font-weight:800}.dc-mev.x{text-decoration:line-through;opacity:.6}',
    '.dc-mab{font-size:.7rem;background:#2F66F0;color:#fff;border-radius:4px;padding:2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}',
    '.dc-more{font-size:.7rem;color:var(--muted);font-weight:800;padding-left:4px}',
    '.dc-ls{padding:12px 16px;display:flex;flex-direction:column;gap:8px}',
    '.dc-li{display:flex;align-items:center;gap:14px;width:100%;border:1px solid var(--border);background:var(--white);border-radius:12px;padding:12px 14px;text-align:left;font:inherit;cursor:pointer;color:var(--text)}',
    '.dc-li:hover{box-shadow:0 4px 12px rgba(11,37,69,.1)}.dc-li.x{opacity:.55;text-decoration:line-through}',
    '.dc-li i{width:4px;align-self:stretch;border-radius:4px;flex:none}',
    '.dc-lt{display:flex;flex-direction:column;min-width:52px}.dc-lt b{font-size:1rem}.dc-lt small{color:var(--muted);font-size:.74rem}',
    '.dc-ln{flex:1;min-width:0}.dc-ln small{display:block;color:var(--muted);font-size:.8rem;margin-top:2px}',
    '.dc-ls-st{font-size:.72rem;font-weight:800;border-radius:999px;padding:4px 10px;background:#E6EEFF;color:#1B2230;text-transform:capitalize}',
    '.dc-ls-st.abgeschlossen{background:#E3F4EA;color:#17663A}.dc-ls-st.abgesagt{background:#FDE7E7;color:#B42318}',
    '.dc-lab{background:#2F66F0;color:#fff;border-radius:12px;padding:12px 14px;font-size:.88rem}',
    '.dc-lempty{text-align:center;color:var(--muted);padding:40px 10px;line-height:2}',
    '.dc-mbar,.dc-mdrop,.dc-fab{display:none}',
    '#dc-sheet{position:fixed;inset:0;z-index:9600;background:rgba(11,37,69,.45);display:none;align-items:flex-end;justify-content:center}#dc-sheet.show{display:flex}',
    '.dc-sh{width:100%;max-width:560px;max-height:92vh;overflow:auto;background:var(--white);border-radius:22px 22px 0 0;padding:16px 18px calc(22px + env(safe-area-inset-bottom));animation:dcUp .18s ease}',
    '@keyframes dcUp{from{transform:translateY(30px);opacity:.4}to{transform:none;opacity:1}}',
    '.dc-shh{display:flex;align-items:center;justify-content:center;position:relative;margin-bottom:8px}.dc-shh b{font-size:1.15rem}',
    '.dc-shx{position:absolute;right:0;width:42px;height:42px;border-radius:50%;border:1px solid var(--border);background:var(--white);font-size:1rem;cursor:pointer;color:var(--text)}',
    '.dc-sl{font-weight:800;margin:16px 0 8px}',
    '.dc-opts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}',
    '.dc-opt{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:26px 4px 12px;border:2px solid var(--border);border-radius:14px;background:var(--white);font:inherit;font-size:.88rem;color:var(--text);cursor:pointer}',
    '.dc-opt .r{position:absolute;top:8px;left:8px;width:18px;height:18px;border-radius:50%;border:2px solid var(--border-strong,#C9CFD8)}',
    '.dc-opt.on{border-color:var(--primary,#1B2230);background:var(--primary-light,#E6EEFF)}.dc-opt.on .r{border-color:var(--primary,#1B2230);box-shadow:inset 0 0 0 3px var(--white);background:var(--primary,#1B2230)}',
    '.dc-hint{display:flex;align-items:center;gap:12px;background:#E6EEFF;color:#1B2230;border-radius:14px;padding:12px 14px;margin-top:14px;font-size:.9rem;line-height:1.4}.dc-hint>span:first-child{font-size:1.4rem}.dc-hint span:nth-child(2){flex:1}',
    '.dc-hx{border:0;background:none;font-size:1rem;cursor:pointer;color:#1B2230}',
    '.dc-cats-m{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px}.dc-cats-m label{display:flex;align-items:center;gap:8px;font-weight:600;font-size:.9rem;min-height:36px;margin:0}.dc-cats-m input{width:18px;height:18px;margin:0;accent-color:var(--primary,#1B2230)}.dc-cats-m i{width:10px;height:10px;border-radius:3px}',
    '.dc-sbtn{display:flex;width:100%;align-items:center;gap:8px;min-height:48px;border:1px solid var(--border);border-radius:12px;background:var(--white);font:inherit;font-weight:700;margin-bottom:8px;padding:0 14px;color:var(--text);cursor:pointer}',
    '.dc-done{width:100%;min-height:52px;border:0;border-radius:14px;background:var(--primary,#1B2230);color:#fff;font:inherit;font-weight:800;font-size:1rem;margin-top:14px;cursor:pointer}',
    '.dc-q{width:100%;min-height:50px;border-radius:14px;border:1.5px solid var(--border-strong,#C9CFD8);padding:0 14px;font:inherit;font-size:1rem;margin-top:8px;box-sizing:border-box}',
    '.dc-res{margin-top:10px;display:flex;flex-direction:column;gap:6px;min-height:40vh}.dc-rmu{color:var(--muted);text-align:center;margin-top:20px}',
    '.dc-hit{display:flex;align-items:center;gap:12px;width:100%;border:1px solid var(--border);border-radius:12px;background:var(--white);padding:10px 12px;font:inherit;text-align:left;cursor:pointer;color:var(--text)}.dc-hit i{width:4px;align-self:stretch;border-radius:4px}.dc-hit b{display:block}.dc-hit small{color:var(--muted)}.dc-hit.past{opacity:.6}',
    '@media(max-width:1100px){.dc-wrap{grid-template-columns:minmax(0,1fr)}.dc-side{display:none}.dc-mob{display:inline-flex;align-items:center}.dc-bar{border-radius:18px 18px 0 0}}',
    '@media(max-width:760px){.dc-bar{padding:10px}.dc-seg{order:3;width:100%}.dc-seg button{flex:1;padding:8px 4px}.dc-bar .dw-title{font-size:.88rem}',
    '#dash-week .dw-scroll{max-height:none;overflow:visible}.dc-mc{min-height:70px;padding:3px}.dc-mev{font-size:.6rem;padding:1px 3px}.dc-mev span{display:none}.dc-moh{padding:6px 4px;text-align:center}',
    '#dash-week .dw-dh{padding:6px 4px;font-size:.74rem}.dc-l1{font-size:.62rem}.dc-r .dc-btn{padding:0 10px}',
    '#dash-week.dc-card{border-radius:0!important;margin:-12px -12px 0!important;box-shadow:none!important;border:0!important}',
    '#dash-week[data-mode=week] .dw-scroll,#dash-week[data-mode=day] .dw-scroll{max-height:calc(100dvh - 205px - env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain}',
    '#dash-week .dw-head{position:sticky;top:0;z-index:4}',
    '.dc-bar .dc-l,.dc-bar .dc-seg,.dc-bar .dc-r{display:none!important}',
    '.dc-bar{padding:6px 8px;border-radius:0;flex-direction:column;align-items:stretch;gap:0;top:0}',
    '.dc-mbar{display:flex;align-items:center;gap:4px}',
    '.dc-mi{width:46px;height:46px;border:0;background:none;border-radius:12px;color:var(--primary,#1B2230);display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.dc-mt{border:0;background:none;font:inherit;font-weight:900;font-size:1.3rem;color:var(--text);display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px}.dc-mt i{font-style:normal;font-size:.9rem;color:var(--muted)}',
    '.dc-mdrop.open{display:block;padding:4px 6px 10px}',
    '#dash-week .dw-dh{align-items:center;text-align:center;padding:6px 2px;font-size:.95rem}',
    '#dash-week .dw-dh span{display:flex;flex-direction:column;align-items:center;line-height:1.3;font-size:.95rem}#dash-week .dw-dh span b{font-weight:600}',
    '#dash-week .dw-dh small{display:none}#dash-week .dw-dh.today span{margin-left:0;padding:2px 10px}',
    '.dc-off{background:repeating-linear-gradient(135deg,rgba(120,150,195,.16) 0 7px,rgba(120,150,195,.06) 7px 14px)}',
    '#dash-week .dw-ev{padding:3px 5px;border-radius:4px;white-space:normal}',
    '.dc-m1{font-size:.8rem;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.dc-m1 b{font-weight:900}.dc-m1 .dc-vi{display:inline-flex;vertical-align:middle}',
    '.dc-m2{font-size:.74rem;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}',
    '.dc-fab{display:flex;position:fixed;left:0;right:0;bottom:calc(78px + env(safe-area-inset-bottom));justify-content:center;gap:10px;z-index:140;pointer-events:none}',
    '.dc-fab button{pointer-events:auto;min-height:50px;border-radius:999px;font:inherit;font-weight:800;font-size:1rem;padding:0 22px;cursor:pointer;box-shadow:0 8px 20px rgba(11,37,69,.25)}',
    '.dc-fh{background:var(--white);color:var(--primary,#1B2230);border:1.5px solid color-mix(in srgb,var(--primary,#1B2230) 30%,transparent)}.dc-fc{background:var(--primary,#1B2230);color:#fff;border:0}',
    'body:has(#page-dashboard.active) #ppc-bub{bottom:calc(144px + env(safe-area-inset-bottom))!important}',
    'body:not(:has(#page-dashboard.active)) .dc-fab{display:none}}'
  ].join('\n');
  document.head.appendChild(css);

  try { renderDashWeek(); } catch (e) {}
})();
