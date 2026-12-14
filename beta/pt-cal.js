// PhysioPro – Kalender im Praxis-Stil: Seitenleiste mit Monatskalender, Ansichten Tagesliste / Tag / Woche / Monat,
// Sprechzeiten hell, Rest grau, Abwesenheiten als dunkle Blöcke.
(function () {
  if (typeof renderDashWeek !== 'function') return;
  var MODES = [['list', 'Tagesliste'], ['day', 'Tag'], ['week', 'Woche'], ['month', 'Monat']];
  var mode = (function () { try { return localStorage.getItem('pp_calview') || 'week'; } catch (e) { return 'week'; } })();
  var miniM = null, hidden = {};
  var WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var CATS = [['Hausbesuch', '#dc2626'], ['Krankengymnastik', '#2563eb'], ['Manuelle Therapie', '#7c3aed'], ['Massage', '#16a34a'], ['MLD', '#d97706'], ['KGG', '#0d9488'], ['Elektrotherapie', '#db2777']];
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
      '<div class="dc-filt"><div class="dc-ft">Behandlungsarten</div><div id="dc-cats"></div></div>';
    var main = document.createElement('div'); main.className = 'dc-main';
    bar.className = 'dc-bar';
    bar.innerHTML = '<div class="dc-l"><button class="dc-btn" onclick="dwToday()">Heute</button><button class="dc-ic" onclick="dwNav(-1)" aria-label="Zurück">‹</button><button class="dc-ic" onclick="dwNav(1)" aria-label="Weiter">›</button><div class="dw-title" id="dw-title"></div></div>' +
      '<div class="dc-seg" id="dc-seg">' + MODES.map(function (m) { return '<button data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<div class="dc-r"><button class="dc-btn dc-mob" onclick="abwOpen()" title="Abwesenheit">🚫</button><button class="dc-btn dc-pri dc-mob" onclick="dwNew(event)">+ Termin</button></div>';
    card.insertBefore(wrap, bar);
    wrap.appendChild(side); wrap.appendChild(main);
    main.appendChild(bar); main.appendChild(scroll); if (legend) legend.style.display = 'none';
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
      el.innerHTML = '<div class="dc-l1">' + (st === 'abgeschlossen' ? '✓ ' : '') + nameFmt(t.patient) + ' <span class="dc-tm">' + esc(t.uhrzeit) + '</span>' +
        (t.online || t.video_room ? '<span class="dc-vi" title="Videotermin">' + VIDEO + '</span>' : '') + (t.hausbesuch ? '<span class="dc-vi" title="Hausbesuch">🏠</span>' : '') + '</div>' +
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
        '<span class="dc-ln">' + nameFmt(t.patient) + '<small>' + esc(t.art || 'Behandlung') + ' · ' + (parseInt(t.dauer, 10) || 30) + ' Min.' + (t.hausbesuch ? ' · 🏠 Hausbesuch' : '') + (t.online || t.video_room ? ' · Video' : '') + '</small></span>' +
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
    '.dc-side{border-right:1px solid var(--border);padding:16px 14px;display:flex;flex-direction:column;gap:12px;background:var(--white)}',
    '.dc-new{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border:0;border-radius:12px;background:var(--primary,#13315C);color:#fff;font:inherit;font-weight:800;font-size:.95rem;cursor:pointer;box-shadow:0 6px 16px rgba(19,49,92,.25)}',
    '.dc-new span{font-size:1.3rem;line-height:1}',
    '.dc-mh{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.dc-mh b{font-size:.9rem}',
    '.dc-mh button{border:0;background:none;font-size:1.2rem;cursor:pointer;color:var(--text);width:30px;height:30px;border-radius:8px}.dc-mh button:hover{background:var(--bg)}',
    '.dc-mg{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}',
    '.dc-wd{font-size:.68rem;font-weight:800;color:var(--muted);padding:2px 0}',
    '.dc-mg button{position:relative;border:0;background:none;font:inherit;font-size:.78rem;height:30px;border-radius:50%;cursor:pointer;color:var(--text)}',
    '.dc-mg button:hover{background:var(--bg)}.dc-mg button.o{color:var(--muted);opacity:.55}',
    '.dc-mg button.s{background:color-mix(in srgb,var(--primary,#13315C) 12%,transparent);border-radius:8px}',
    '.dc-mg button.t{background:var(--primary,#13315C);color:#fff;font-weight:800;border-radius:50%}',
    '.dc-mg button.h:after{content:"";position:absolute;left:50%;bottom:3px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:#F28C28}',
    '.dc-sb{display:flex;align-items:center;gap:8px;min-height:40px;border:1px solid var(--border);background:var(--white);border-radius:10px;padding:0 12px;font:inherit;font-weight:700;font-size:.84rem;cursor:pointer;color:var(--text);text-align:left}',
    '.dc-sb:hover{background:var(--bg)}',
    '.dc-ft{font-weight:800;font-size:.8rem;margin:6px 0 6px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}',
    '#dc-cats label{display:flex;align-items:center;gap:8px;font-size:.84rem;font-weight:600;padding:4px 0;cursor:pointer;margin:0}',
    '#dc-cats input{width:16px;height:16px;margin:0;accent-color:var(--primary,#13315C)}#dc-cats i{width:10px;height:10px;border-radius:3px;flex:none}',
    '.dc-main{min-width:0;display:flex;flex-direction:column}',
    '.dc-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid var(--border);flex-wrap:wrap;position:sticky;top:0;z-index:6;background:var(--white);border-radius:0 18px 0 0}',
    '.dc-l,.dc-r{display:flex;align-items:center;gap:6px}',
    '.dc-btn{min-height:36px;border:1px solid var(--border-strong,#C6CFDC);background:var(--white);border-radius:10px;padding:0 14px;font:inherit;font-weight:800;font-size:.84rem;cursor:pointer;color:var(--text)}',
    '.dc-btn.dc-pri{background:var(--primary,#13315C);border-color:var(--primary,#13315C);color:#fff}',
    '.dc-ic{width:34px;height:34px;border:0;background:none;font-size:1.35rem;cursor:pointer;border-radius:50%;color:var(--text)}.dc-ic:hover{background:var(--bg)}',
    '.dc-bar .dw-title{font-size:1rem;font-weight:800;margin-left:4px;white-space:nowrap}',
    '.dc-seg{display:flex;background:var(--bg,#F1F4F8);border-radius:999px;padding:3px;gap:2px}',
    '.dc-seg button{border:0;background:none;border-radius:999px;padding:7px 14px;font:inherit;font-weight:700;font-size:.82rem;cursor:pointer;color:var(--muted)}',
    '.dc-seg button.on{background:var(--primary,#13315C);color:#fff}',
    '.dc-mob{display:none}',
    '#dash-week .dw-scroll{max-height:calc(100vh - 205px);overflow:auto}',
    '#dash-week .dw-head{background:var(--white)}',
    '#dash-week .dw-dh{display:flex;flex-direction:column;align-items:flex-start;padding:8px 10px;font-size:.86rem;color:var(--text);text-align:left}',
    '#dash-week .dw-dh b{font-size:.86rem;display:inline}#dash-week .dw-dh small{font-size:.7rem;color:var(--muted);font-weight:600}',
    '#dash-week .dw-dh.today span{color:#fff;background:var(--primary,#13315C);border-radius:8px;padding:1px 8px;margin-left:-8px}',
    '#dash-week .dw-dh:hover{background:var(--bg)}',
    '#dash-week .dw-col.we{background-color:transparent}',
    '.dc-off{position:absolute;left:0;right:0;background:color-mix(in srgb,#9DB3D3 22%,transparent);pointer-events:none;z-index:0}',
    '[data-theme="dark"] .dc-off{background:rgba(255,255,255,.05)}',
    '#dash-week .dw-ev{border-left-width:4px;border-radius:5px;padding:3px 6px;box-shadow:0 1px 2px rgba(11,37,69,.12);z-index:1}',
    '#dash-week .dw-ev:hover{box-shadow:0 4px 10px rgba(11,37,69,.18);z-index:5}',
    '.dc-l1{display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.74rem}',
    '.dc-l1 b{font-weight:900;letter-spacing:.01em}.dc-tm{font-weight:600;opacity:.85}.dc-vi{margin-left:auto;display:flex;align-items:center;flex:none}',
    '#dash-week .dw-ev.abgesagt{text-decoration:line-through;opacity:.6}',
    '#dash-week .dw-abw{background:#1F3A5F!important;border:0!important;border-radius:5px;color:#fff;font-size:.74rem;padding:4px 7px;box-sizing:border-box;overflow:hidden;z-index:2;opacity:.95;left:2px!important;right:2px!important}',
    '.dc-month{padding:0}.dc-mo{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}',
    '.dc-moh{padding:8px 10px;font-size:.78rem;font-weight:800;color:var(--muted);border-bottom:1px solid var(--border)}',
    '.dc-mc{min-height:112px;border-right:1px solid var(--border);border-bottom:1px solid var(--border);padding:6px;cursor:pointer;display:flex;flex-direction:column;gap:3px;min-width:0}',
    '.dc-mc:hover{background:var(--bg)}.dc-mc.o{background:color-mix(in srgb,#9DB3D3 10%,transparent)}.dc-mc.o .dc-mn{opacity:.45}',
    '.dc-mn{font-size:.8rem;font-weight:800;width:26px;height:26px;display:flex;align-items:center;justify-content:center;border-radius:50%}',
    '.dc-mc.t .dc-mn{background:var(--primary,#13315C);color:#fff}',
    '.dc-mev{font-size:.72rem;border-left:3px solid;border-radius:4px;padding:2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)}.dc-mev span{font-weight:800}.dc-mev.x{text-decoration:line-through;opacity:.6}',
    '.dc-mab{font-size:.7rem;background:#1F3A5F;color:#fff;border-radius:4px;padding:2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}',
    '.dc-more{font-size:.7rem;color:var(--muted);font-weight:800;padding-left:4px}',
    '.dc-ls{padding:12px 16px;display:flex;flex-direction:column;gap:8px}',
    '.dc-li{display:flex;align-items:center;gap:14px;width:100%;border:1px solid var(--border);background:var(--white);border-radius:12px;padding:12px 14px;text-align:left;font:inherit;cursor:pointer;color:var(--text)}',
    '.dc-li:hover{box-shadow:0 4px 12px rgba(11,37,69,.1)}.dc-li.x{opacity:.55;text-decoration:line-through}',
    '.dc-li i{width:4px;align-self:stretch;border-radius:4px;flex:none}',
    '.dc-lt{display:flex;flex-direction:column;min-width:52px}.dc-lt b{font-size:1rem}.dc-lt small{color:var(--muted);font-size:.74rem}',
    '.dc-ln{flex:1;min-width:0}.dc-ln small{display:block;color:var(--muted);font-size:.8rem;margin-top:2px}',
    '.dc-ls-st{font-size:.72rem;font-weight:800;border-radius:999px;padding:4px 10px;background:#E6ECF5;color:#13315C;text-transform:capitalize}',
    '.dc-ls-st.abgeschlossen{background:#E3F4EA;color:#17663A}.dc-ls-st.abgesagt{background:#FDE7E7;color:#B42318}',
    '.dc-lab{background:#1F3A5F;color:#fff;border-radius:12px;padding:12px 14px;font-size:.88rem}',
    '.dc-lempty{text-align:center;color:var(--muted);padding:40px 10px;line-height:2}',
    '@media(max-width:1100px){.dc-wrap{grid-template-columns:minmax(0,1fr)}.dc-side{display:none}.dc-mob{display:inline-flex;align-items:center}.dc-bar{border-radius:18px 18px 0 0}}',
    '@media(max-width:760px){.dc-bar{padding:10px}.dc-seg{order:3;width:100%}.dc-seg button{flex:1;padding:8px 4px}.dc-bar .dw-title{font-size:.88rem}',
    '#dash-week .dw-scroll{max-height:none;overflow:visible}.dc-mc{min-height:70px;padding:3px}.dc-mev{font-size:.6rem;padding:1px 3px}.dc-mev span{display:none}.dc-moh{padding:6px 4px;text-align:center}',
    '#dash-week .dw-dh{padding:6px 4px;font-size:.74rem}.dc-l1{font-size:.62rem}.dc-r .dc-btn{padding:0 10px}}'
  ].join('\n');
  document.head.appendChild(css);

  try { renderDashWeek(); } catch (e) {}
})();
