/* PhysioPro – neues Start-Dashboard (Design „Dashboard Redesign“) */
(function () {
  if (typeof window.renderStart !== 'function') return;
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function mins(t) { var p = String(t.uhrzeit || '00:00').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
  function arr(k) { try { var a = DB.get(k); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function color(a) { try { return getArtColor(a); } catch (e) { return '#16A06A'; } }
  function euro(n) { n = Math.round((Number(n) || 0) * 100) / 100; var t = ppRechn.geld(n); return n % 1 ? t : t.replace(/[.,]00(?!\d)/, ''); }
  function dur(t) { return parseInt(t.dauer, 10) || 30; }
  function pnameOf(p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim(); }
  function split(n) { var s = String(n || '').trim().split(/\s+/); if (s.length < 2) return '<b>' + esc(s[0] || '') + '</b>'; var last = s.pop(); return '<b>' + esc(last.toUpperCase()) + '</b> ' + esc(s.join(' ')); }
  function ago(iso) {
    var d = new Date(iso), m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return 'gerade eben'; if (m < 60) return 'vor ' + m + ' Min.';
    var h = Math.round(m / 60); if (h < 24 && key(d) === key(new Date())) return 'vor ' + h + ' Std.';
    var y = new Date(); y.setDate(y.getDate() - 1); if (key(d) === key(y)) return 'gestern';
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  }
  function svg(p, c, w) { return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="' + (w || 2.4) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    done: ['#E8F7EE', svg('<path d="M5 12l5 5 9-10"/>', '#17663A', 3)],
    pain: ['#FDECEC', svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 17h.01"/>', '#B42318')],
    sign: ['#E6EEFF', svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', '#1B2230')],
    tip: ['#F7EFE3', '<svg width="16" height="16" viewBox="0 0 24 24" fill="#E5484D" aria-hidden="true"><path d="M12 21C5 16 2 12.5 2 8.5 2 5.5 4.4 3 7.3 3c1.9 0 3.6 1 4.7 2.6C13.1 4 14.8 3 16.7 3 19.6 3 22 5.5 22 8.5c0 4-3 7.5-10 12.5z"/></svg>'],
    msg: ['#E6EEFF', svg('<path d="M4 5h16v11H9l-5 4z"/>', '#16A06A', 2.2)],
    end: ['#DDE1E7', svg('<path d="M18 6L6 18M6 6l12 12"/>', '#344155')]
  };

  // ── Daten aus der Patienten-App (Supabase), alle 90 s neu ──
  var app = { at: 0, busy: false, links: [], feed: [], pain: [], unsigned: [], rating: null, ok: false };
  try { var c0 = JSON.parse(sessionStorage.getItem('pp_dash') || 'null'); if (c0 && c0.ok) { ['links', 'feed', 'pain', 'unsigned', 'rating'].forEach(function (k) { app[k] = c0[k]; }); app.ok = true; } if (!(window.ptUnread || []).length && c0 && c0.un) window.ptUnread = c0.un; } catch (e) {}
  function saveCache() { try { sessionStorage.setItem('pp_dash', JSON.stringify({ ok: app.ok, links: app.links, feed: app.feed, pain: app.pain, unsigned: app.unsigned, rating: app.rating, un: window.ptUnread || [] })); } catch (e) {} }
  function loadApp(force) {
    var c = window.PhysioSB; if (!c || app.busy || (!force && Date.now() - app.at < 90000)) return;
    app.busy = true;
    c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) { app.busy = false; return; }
      var uid = s.data.session.user.id;
      return c.from('pt_links').select('id, patient_name, patient_key, active, ended_at').eq('physio_id', (window.ppPraxisOwner && ppPraxisOwner()) || uid).then(function (lr) {
        var links = lr.data || [], ids = links.map(function (l) { return l.id; }), by = {};
        links.forEach(function (l) { by[l.id] = l; });
        var since = new Date(); since.setDate(since.getDate() - 7);
        var since3 = new Date(); since3.setDate(since3.getDate() - 3);
        var none = Promise.resolve({ data: [] });
        return Promise.all([
          ids.length ? c.from('pt_messages').select('link_id, from_physio, body, created_at, file_type, file_name, read_at').eq('from_physio', false).in('link_id', ids).gte('created_at', since.toISOString()).order('created_at', { ascending: false }).limit(60) : none,
          ids.length ? c.from('pt_consents').select('link_id, accepted_at').in('link_id', ids) : none,
          ids.length ? c.from('pt_logs').select('link_id, day, pain').in('link_id', ids).gte('day', key(since3)).gte('pain', 7) : none,
          c.from('therapist_ratings').select('avg, n').eq('physio_id', uid).maybeSingle()
        ]).then(function (r) {
          var feed = [], seenMsg = {};
          (r[0].data || []).forEach(function (m) {
            var l = by[m.link_id]; if (!l || m.from_physio) return;
            var b = String(m.body || '');
            if (m.file_type === 'tip') { var amt = esc(m.file_name || ''); feed.push({ at: m.created_at, k: 'tip', l: l, t: 'hat dir ' + amt + ' € Trinkgeld gegeben' }); }
            else if (b.indexOf('✅') === 0) feed.push({ at: m.created_at, k: 'done', l: l, t: 'hat alle Übungen von heute geschafft' });
            else if (b.indexOf('📅') === 0) return;
            else if (!m.read_at && !seenMsg[m.link_id]) { seenMsg[m.link_id] = 1; feed.push({ at: m.created_at, k: 'msg', l: l, t: 'schreibt: „' + esc(b.length > 60 ? b.slice(0, 60) + '…' : (b || 'Datei')) + '“' }); }
          });
          var signed = {}, sg = {};
          (r[1].data || []).forEach(function (x) {
            signed[x.link_id] = 1;
            if (x.accepted_at && new Date(x.accepted_at) >= since) { var k2 = x.link_id + '|' + String(x.accepted_at).slice(0, 10); sg[k2] = sg[k2] || { n: 0, at: x.accepted_at, l: by[x.link_id] }; sg[k2].n++; if (x.accepted_at > sg[k2].at) sg[k2].at = x.accepted_at; }
          });
          Object.keys(sg).forEach(function (k2) { var g = sg[k2]; if (g.l) feed.push({ at: g.at, k: 'sign', l: g.l, t: g.n === 1 ? 'hat 1 Dokument unterschrieben' : 'hat ' + g.n + ' Dokumente unterschrieben' }); });
          var pain = {};
          (r[2].data || []).forEach(function (x) { var p = pain[x.link_id]; if (!p || x.day > p.day || (x.day === p.day && x.pain > p.pain)) pain[x.link_id] = x; });
          app.pain = Object.keys(pain).map(function (id) { return { l: by[id], pain: pain[id].pain, day: pain[id].day }; }).filter(function (x) { return x.l && x.l.active !== false; });
          app.pain.forEach(function (x) { feed.push({ at: x.day + 'T12:00:00', k: 'pain', l: x.l, t: 'meldet Schmerz ' + x.pain + '/10' }); });
          links.forEach(function (l) { if (l.ended_at && new Date(l.ended_at) >= since) feed.push({ at: l.ended_at, k: 'end', l: l, t: 'hat die Therapie beendet' }); });
          feed.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
          app.links = links; app.feed = feed.slice(0, 6);
          app.unsigned = links.filter(function (l) { return l.active !== false && !l.ended_at && !signed[l.id]; });
          app.rating = r[3] && r[3].data && r[3].data.n ? r[3].data : null;
          app.ok = true; app.at = Date.now(); app.busy = false; saveCache();
          try { if (document.getElementById('page-start').classList.contains('active')) window.renderStart(); } catch (e) {}
        });
      });
    }).catch(function (e) { console.warn('dash', e); app.busy = false; app.at = Date.now(); });
  }
  window.ppDashReload = function () { loadApp(true); };

  // ── Erledigt-Häkchen bei „Zu erledigen“ (nur auf diesem Gerät) ──
  function doneMap() { try { return JSON.parse(localStorage.getItem('pp_todo_done') || '{}') || {}; } catch (e) { return {}; } }
  window.ppTodo = function (id, el) {
    var m = doneMap(); m[id] = Date.now(); try { localStorage.setItem('pp_todo_done', JSON.stringify(m)); } catch (e) {}
    var row = el && el.closest('.db-todo'); if (row) { row.style.opacity = '.4'; setTimeout(function () { try { window.renderStart(); } catch (e) {} }, 450); }
  };

  // ── Erste Schritte für neue Konten: Sprechzeiten, ein Patient, eine Übung ──
  function gastAn() { return !!(window.ppGast && ppGast.an()); }
  function schritte() {
    if (gastAn() || document.documentElement.classList.contains('pp-ther')) return null;
    try { if (localStorage.getItem('physio_start_ok')) return null; } catch (e) {}
    if (!window.ppSyncReady || !(window.ppProfBereit && ppProfBereit())) return null; // erst wenn die Daten aus dem Konto da sind
    var P = arr('patienten'), s = [!!(window.ppZeiten && ppZeiten()), P.length > 0, P.some(function (p) { return (p.uebungen || []).length > 0; })];
    if ((s[0] && s[1] && s[2]) || P.length > 3 || arr('termine').length > 5) { try { localStorage.setItem('physio_start_ok', '1'); } catch (e) {} return null; }
    return s;
  }
  window.ppStartSchritte = schritte;
  window.ppStartWeg = function () { try { localStorage.setItem('physio_start_ok', '1'); } catch (e) {} window.renderStart(); };
  window.ppStartUebung = function () {
    var P = arr('patienten'); if (!P.length) { openPatientModal(); return; }
    openPatientDetail(P.length - 1); setTimeout(function () { ptPicker(); }, 250);
  };
  var HAKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  var PFEIL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  function zeile(cls, n, t, sub, click) { return '<button type="button" class="s' + cls + '" onclick="' + click + '"><span class="n">' + n + '</span><span class="t"><b>' + t + '</b><small>' + sub + '</small></span>' + (cls ? '' : PFEIL) + '</button>'; }
  function schritteHtml(s) {
    var n = s.filter(Boolean).length;
    return '<section class="db-card db-st"><div class="db-h"><h2>In drei Schritten startklar</h2><button type="button" onclick="ppStartWeg()">Ausblenden</button></div><p class="db-empty" style="margin:0">' + n + ' von 3 erledigt</p><div class="fort"><i style="width:' + Math.round(n / 3 * 100) + '%"></i></div>' +
      [['Sprechzeiten festlegen', 'Wann können Patienten zu dir kommen?', 'ppHours()'], ['Patient anlegen', 'Der Name genügt', 'openPatientModal()'], ['Übung schicken', 'Der Patient sieht sie in seiner App', 'ppStartUebung()']].map(function (x, i) { return zeile(s[i] ? ' ok' : '', s[i] ? HAKEN : i + 1, x[0], s[i] ? 'Erledigt' : x[1], x[2]); }).join('') + '</section>';
  }
  var GI = {
    blatt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6v20h12V6z"/><path d="M14 2v4h4M9 12h6M9 16h6"/></svg>',
    koerper: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.2" r="2.2"/><path d="M4 8.5l5.5 1h5L20 8.5M9.5 9.5V21M14.5 9.5V21M9.5 15h5"/></svg>',
    buch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>'
  };
  window.ppZahlen = function (el) { try { localStorage.setItem('pp_zahlen', el.open ? '1' : ''); } catch (e) {} };

  window.renderStart = function () {
    var root = document.getElementById('start-root'); if (!root) return;
    root.className = 'db-wrap';
    loadApp(false);
    var now = new Date(), d0 = key(now), tm = new Date(now); tm.setDate(tm.getDate() + 1); var d1 = key(tm);
    var nowM = now.getHours() * 60 + now.getMinutes();
    var all = arr('termine').map(function (t, i) { return { t: t, i: i }; }).filter(function (x) { return x.t && x.t.datum && x.t.status !== 'abgesagt'; });
    all.sort(function (a, b) { return a.t.datum < b.t.datum ? -1 : a.t.datum > b.t.datum ? 1 : mins(a.t) - mins(b.t); });
    var today = all.filter(function (x) { return x.t.datum === d0; });
    var next = all.filter(function (x) { return x.t.status !== 'erledigt' && x.t.status !== 'abgeschlossen' && x.t.status !== 'abgesagt' && (x.t.datum > d0 || (x.t.datum === d0 && mins(x.t) + dur(x.t) > nowM)); })[0];

    // Woche (Mo–So)
    var mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    var week = [], wn = 0;
    for (var i = 0; i < 7; i++) { var d = new Date(mon); d.setDate(mon.getDate() + i); var k = key(d); var ts = all.filter(function (x) { return x.t.datum === k; }); wn += ts.length; week.push({ k: k, n: ts.length, h: ts.reduce(function (s, x) { return s + dur(x.t); }, 0) / 60, lbl: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i] }); }
    var days = week.slice(0, 5); if (week[5].n) days.push(week[5]); if (week[6].n) days.push(week[6]);

    // Geld
    var rech = arr('rechnungen');
    var ym = d0.slice(0, 7), pm = new Date(now.getFullYear(), now.getMonth() - 1, 1), pym = key(pm).slice(0, 7);
    function sumM(m) { return rech.filter(function (r) { return r && String(r.datum || '').slice(0, 7) === m; }).reduce(function (s, r) { return s + (Number(r.total) || 0); }, 0); }
    var umsatz = sumM(ym), umsatzV = sumM(pym);
    var open = rech.filter(function (r) { return r && !r.bezahlt; });
    var openSum = open.reduce(function (s, r) { return s + (Number(r.total) || 0); }, 0);
    var overdue = open.filter(function (r) { return r.datum && (now - new Date(r.datum + 'T00:00:00')) / 864e5 > 14; });
    var monat = now.toLocaleDateString('de-DE', { month: 'long' });

    var pats = arr('patienten');
    var hello = now.getHours() < 11 ? 'Guten Morgen' : now.getHours() < 18 ? 'Guten Tag' : 'Guten Abend';
    var praxis = {}; try { praxis = getPraxisData() || {}; } catch (e) {}
    var first = ''; try { var me = window.ppMyProfile && window.ppMyProfile(); first = (me && me.name) || praxis.name || ''; } catch (e) {}
    first = String(first).trim().split(/\s+/)[0] || '';
    try { if (first) localStorage.setItem('pp_first', first); else first = localStorage.getItem('pp_first') || ''; } catch (e) {}
    var un = window.ptUnread || [];
    var doneToday = app.feed.filter(function (f) { return f.k === 'done' && String(f.at).slice(0, 10) === d0; }).length;
    var onlineToday = today.filter(function (x) { return window.ppIsVideo && ppIsVideo(x.t); }).length;

    // Zusammenfassung
    var parts = [today.length === 1 ? '1 Termin' : today.length + ' Termine'];
    if (un.length) parts.push(un.length === 1 ? '1 ungelesene Nachricht' : un.length + ' ungelesene Nachrichten');
    if (doneToday) parts.push(doneToday === 1 ? '1 Patient hat alle Übungen geschafft' : 'Alle Übungen geschafft: ' + doneToday + ' Patienten');
    var summary = 'Heute: ' + parts.join(' · ');

    // ── Begrüßung ──
    if (gastAn()) {
      var gh = '<div class="st-hello" style="display:none"></div><section class="db-kopf"><div><h1>' + hello + '</h1><p>Schau dich in Ruhe um.</p></div></section>' +
        '<section class="db-card db-st"><div class="db-h"><h2>Ohne Konto ausprobieren</h2></div>' + zeile('', GI.blatt, 'Übungsblatt als PDF', 'Übungen auswählen und drucken', "showPage('uebungen');ppBlatt()") +
        zeile('', GI.koerper, '3D Anatomie', 'Muskeln und Knochen zum Drehen', "location.href='/anatomie/?von=physio'") + zeile('', GI.buch, 'Wissen', 'Artikel mit Quellen', "PPWissen.reset();showPage('wissen')") + '</section>';
      if (root.__dbHtml === gh) return; root.__dbHtml = gh; root.innerHTML = gh; return;
    }
    var hero = '<section class="db-kopf"><div><h1>' + hello + (first ? ', ' + esc(first) : '') + '</h1><p>' + esc(summary) + '</p></div>' +
      '<div class="db-qa"><button type="button" class="pri" onclick="dwNew(event)">+ Termin</button><button type="button" onclick="openPatientModal()">+ Patient</button></div></section>';
    var st = schritte();

    // ── Nächster Termin ──
    var nextHtml;
    if (next) {
      var t = next.t, when;
      if (t.datum === d0) { var diff = mins(t) - nowM; when = diff > 0 ? (diff < 60 ? 'in ' + diff + ' Min.' : 'heute') : 'läuft gerade'; }
      else if (t.datum === d1) when = 'morgen';
      else { var p = t.datum.split('-'); when = p[2] + '.' + p[1] + '.'; }
      var pi = -1; try { pi = msgPatientByName(t.patient); } catch (e) {}
      if (pi < 0) pi = pats.findIndex(function (q) { return pnameOf(q) === t.patient; });
      var pt = pi >= 0 ? pats[pi] : null;
      var ini = String(t.patient || '?').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase();
      var note = pt && pt.diagnose ? 'Diagnose: ' + pt.diagnose : (t.notizen ? t.notizen : '');
      nextHtml = '<section class="db-card db-next"><div class="db-row"><span class="db-k">NÄCHSTER TERMIN</span><span class="db-pill orange">' + esc(when) + '</span></div>' +
        '<div class="db-who"><div class="av">' + esc(ini) + '</div><div><div class="nm">' + esc(t.patient) + '</div><div class="sub">' + esc(t.uhrzeit || '') + ' · ' + esc(t.art || 'Termin') + ' · ' + dur(t) + ' Min.' + (t.hausbesuch ? ' · Hausbesuch' : '') + '</div></div></div>' +
        (note ? '<div class="db-note">' + esc(note.length > 140 ? note.slice(0, 140) + '…' : note) + '</div>' : '') +
        '<div class="db-btns">' + (pi >= 0 ? '<button type="button" class="b1" onclick="openPatientDetail(' + pi + ')">Akte öffnen</button>' : '') +
        (t.video_room && window.ppIsVideo && ppIsVideo(t) ? '<a class="b2" target="_blank" rel="noopener" href="https://meet.ffmuc.net/' + encodeURIComponent(t.video_room) + '">Video starten</a>' : t.hausbesuch && window.ppTerminAdresse && ppTerminAdresse(t) ? '<button type="button" class="b2" onclick="ppRoute(ppTerminAdresse(termine[' + next.i + ']))">Route starten</button>' : '<button type="button" class="b2" onclick="openEditTermin(' + next.i + ')">Termin bearbeiten</button>') + '</div></section>';
    } else {
      nextHtml = '';
    }

    // ── Kennzahlen ──
    var wmax = Math.max.apply(null, week.slice(0, 5).map(function (w) { return w.n; }).concat([1]));
    var bars = week.slice(0, 5).map(function (w) { return '<span style="height:' + Math.max(12, Math.round(w.n / wmax * 100)) + '%"' + (w.k === d0 ? ' class="on"' : '') + '></span>'; }).join('');
    var delta = umsatzV > 0 ? Math.round((umsatz - umsatzV) / umsatzV * 100) : null;
    var ratingTxt = app.rating ? String(app.rating.avg).replace('.', ',') : '';
    var activeApp = app.links.filter(function (l) { return l.active !== false && !l.ended_at; }).length;
    var kpi = '<section class="db-kpis">' +
      '<button type="button" class="db-kpi" onclick="showPage(\'dashboard\')"><span>Termine heute</span><b>' + today.length + '</b><i class="blue">' + (onlineToday ? 'davon ' + onlineToday + ' online' : 'im Kalender') + '</i></button>' +
      '<button type="button" class="db-kpi k-week" onclick="showPage(\'dashboard\')"><span>Diese Woche</span><b>' + wn + '</b><div class="db-mini">' + bars + '</div></button>' +
      '<button type="button" class="db-kpi" onclick="showPage(\'rverwaltung\')"><span>Umsatz diesen Monat</span><b>' + euro(umsatz) + '</b><i class="' + (delta == null ? 'grey' : delta >= 0 ? 'green' : 'red') + '">' + (delta == null ? 'aus PhysioPro-Rechnungen' : (delta >= 0 ? '+' : '') + delta + ' % zum Vormonat') + '</i></button>' +
      '<button type="button" class="db-kpi' + (overdue.length ? ' warn' : '') + '" onclick="showPage(\'rechnungen\')"><span>Offene Rechnungen</span><b' + (open.length ? ' class="red"' : '') + '>' + euro(openSum) + '</b><i class="' + (overdue.length ? 'red' : 'grey') + '">' + (open.length ? open.length + (open.length === 1 ? ' Rechnung' : ' Rechnungen') + (overdue.length ? ' · ' + overdue.length + ' überfällig' : '') : 'alles bezahlt') + '</i></button>' +
      '<button type="button" class="db-kpi" onclick="showPage(\'patienten\')"><span>App-Patienten</span><b>' + (app.ok ? activeApp : '–') + ' <small>aktiv</small></b><i class="orange">' + (app.rating ? 'Bewertung ' + ratingTxt + ' von 5' : 'noch keine Bewertung') + '</i></button>' +
      '</section>';

    // ── Heute ──
    var off = null; try { off = arr('abwesenheit').filter(function (a) { return a && a.von <= d0 && a.bis >= d0; })[0]; } catch (e) {}
    var listDay = today, listTitle = 'Heute';
    if (!today.length && !off) { var tmr = all.filter(function (x) { return x.t.datum === d1; }); if (tmr.length) { listDay = tmr; listTitle = 'Morgen'; } }
    function row(x) {
      var t = x.t, isT = t.datum === d0, done = t.status === 'erledigt' || t.status === 'abgeschlossen' || (isT && mins(t) + dur(t) < nowM);
      var e = mins(t) + dur(t), end = ('0' + Math.floor(e / 60) % 24).slice(-2) + ':' + ('0' + e % 60).slice(-2);
      var tag = next && x.i === next.i ? '<span class="db-pill orange">als Nächstes</span>' : t.status === 'erledigt' || t.status === 'abgeschlossen' ? '<span class="db-pill grey">erledigt</span>' : t.status === 'abgesagt' ? '<span class="db-pill grey">abgesagt</span>' : window.ppIsVideo && ppIsVideo(t) ? '<span class="db-pill">Video</span>' : t.hausbesuch ? '<span class="db-pill">Hausbesuch</span>' : '';
      return '<button type="button" class="db-ap' + (done ? ' done' : '') + '" onclick="openEditTermin(' + x.i + ')"><div class="tm"><b>' + esc(t.uhrzeit || '') + '</b><small>' + end + '</small></div><span class="bar" style="background:' + esc(color(t.art)) + '"></span><div class="tx">' + split(t.patient) + '<small>' + esc(t.art || 'Termin') + (t.hausbesuch ? ' · Hausbesuch' : '') + '</small></div>' + tag + '</button>';
    }
    var todayHtml = '<section class="db-card"><div class="db-h"><h2>' + listTitle + '</h2><button type="button" onclick="showPage(\'dashboard\')">Kalender öffnen</button></div>' +
      (off ? '<div class="db-off">Heute abwesend' + (off.grund ? ' · ' + esc(off.grund) : '') + '<small>' + (off.ganztag ? 'Ganztägig' : esc(off.start) + '–' + esc(off.ende)) + ' · keine Online-Buchungen</small></div>' : '') +
      (listDay.length ? listDay.map(row).join('') : '<div class="db-empty">Heute keine Termine.</div>') + '</section>';

    // ── Auslastung ──
    var hmax = Math.max.apply(null, days.map(function (w) { return w.h; }).concat([4]));
    function hh(h) { return (Math.round(h * 2) / 2).toLocaleString('de-DE') + ' h'; }
    var load = '<section class="db-card db-load"><div class="db-h"><h2>Auslastung diese Woche</h2><span>Stunden mit Patienten</span></div><div class="db-chart" style="grid-template-columns:repeat(' + days.length + ',minmax(0,1fr))">' +
      days.map(function (w) { return '<div><small>' + hh(w.h) + '</small><span style="height:' + Math.max(4, Math.round(w.h / hmax * 100)) + '%"' + (w.k === d0 ? ' class="on"' : '') + '></span><em>' + w.lbl + '</em></div>'; }).join('') + '</div></section>';

    // ── Aus der Patienten-App ──
    var feed = app.feed.slice();
    un.forEach(function (m) { if (!feed.some(function (f) { return f.k === 'msg' && f.l.patient_key === m.key; })) feed.push({ at: m.at, k: 'msg', l: { patient_name: m.name, patient_key: m.key }, t: 'schreibt: „' + esc(String(m.body || '').slice(0, 60)) + '“' }); });
    feed.sort(function (a, b) { return a.at < b.at ? 1 : -1; }); feed = feed.slice(0, 6);
    var feedHtml = '<section class="db-card"><div class="db-h"><h2>Aus der Patienten-App</h2>' + (un.length ? '<span class="db-pill blue">' + un.length + ' neu</span>' : '') + '</div>' +
      (feed.length ? feed.map(function (f) {
        var ic = IC[f.k] || IC.msg;
        return '<button type="button" class="db-ev" data-key="' + esc(f.l.patient_key || '') + '" onclick="ptOpenByKey(this.getAttribute(\'data-key\'))"><span class="ic" style="background:' + ic[0] + '">' + ic[1] + '</span><div><b>' + esc(f.l.patient_name || '') + '</b> ' + f.t + '<small>' + esc(ago(f.at)) + '</small></div></button>';
      }).join('') : '<div class="db-empty">' + (app.ok || (window.ppGast && ppGast.an()) ? 'Noch keine Aktivität. Lade Patienten in die App ein – dann siehst du hier Übungen, Schmerzwerte, Unterschriften und Trinkgeld.' : 'Wird geladen …') + '</div>') + '</section>';

    // ── Zu erledigen ──
    var dm = doneMap(), todos = [];
    overdue.forEach(function (r) { var n = Math.floor((now - new Date(r.datum + 'T00:00:00')) / 864e5); todos.push({ id: 'r' + (r.id || r.nr), t: '<b>' + esc(r.nr || '') + (r.patient ? ' · ' + esc(r.patient) : '') + '</b> ' + 'Rechnung seit ' + n + ' Tagen offen' }); });
    app.pain.forEach(function (x) { todos.push({ id: 'p' + x.l.id + x.day, t: '<b>' + esc(x.l.patient_name) + '</b> ' + 'Übungsplan prüfen (Schmerz ' + x.pain + '/10)' }); });
    pats.forEach(function (p) { (p.rezepte || []).forEach(function (r, ri) { var tot = parseInt(r.einheiten, 10) || 10, rest = tot - (r.sitzungen || 0); if (rest > 0 && rest <= 2) todos.push({ id: 'z' + (p.id || pnameOf(p)) + '-' + ri + '-' + (r.sitzungen || 0), t: '<b>' + esc(pnameOf(p)) + '</b> ' + (rest === 1 ? 'Rezept: nur noch 1 Einheit – Folgerezept anfragen' : 'Rezept: nur noch ' + rest + ' Einheiten – Folgerezept anfragen') }); }); });
    if (app.unsigned.length) todos.push({ id: 'u' + app.unsigned.map(function (l) { return l.id.slice(0, 4); }).join(''), t: app.unsigned.length === 1 ? '<b>' + esc(app.unsigned[0].patient_name) + '</b> ' + 'hat die Dokumente noch nicht unterschrieben' : 'Dokumente noch nicht unterschrieben: ' + app.unsigned.length + ' Patienten' });
    todos.forEach(function (x) { x.id = String(x.id).replace(/[^\w-]/g, ''); });
    todos = todos.filter(function (x) { return !dm[x.id]; });
    var todoHtml = '<section class="db-card"><div class="db-h"><h2>Zu erledigen</h2>' + (todos.length ? '<span class="db-pill">' + todos.length + '</span>' : '') + '</div>' +
      (todos.length ? todos.slice(0, 8).map(function (x) { return '<label class="db-todo"><input type="checkbox" onchange="ppTodo(\'' + x.id + '\',this)"><span>' + x.t + '</span></label>'; }).join('') : '<div class="db-empty">Alles erledigt. Gut gemacht!</div>') + '</section>';

    // Zahlen eingeklappt, leere Bereiche gar nicht zeigen
    var auf = false; try { auf = !!localStorage.getItem('pp_zahlen'); } catch (e) {}
    var rechts = (feed.length ? feedHtml : '') + (todos.length ? todoHtml : '');
    var html = hero + '<div class="st-hello" style="display:none"></div>' + (st ? schritteHtml(st) : '') +
      '<div class="db-main"><div class="db-left">' + nextHtml + (st && !listDay.length ? '' : todayHtml) + '</div>' + (rechts ? '<div class="db-right">' + rechts + '</div>' : '') + '</div>' +
      (st ? '' : '<details class="db-zahl"' + (auf ? ' open' : '') + ' ontoggle="ppZahlen(this)"><summary><span>Umsatz und Auslastung</span>' + PFEIL + '</summary>' + kpi + load + '</details>');
    if (root.__dbHtml === html && root.querySelector('.db-kopf')) return;
    root.__dbHtml = html; root.innerHTML = html;
    saveCache();
  };
  try { if (document.getElementById('page-start').classList.contains('active')) window.renderStart(); } catch (e) {}
  setTimeout(function () { loadApp(true); }, 3000);
})();
