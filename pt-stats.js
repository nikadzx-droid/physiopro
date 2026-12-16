// PhysioPro – Statistik für Physios (Übungstreue, Patienten, Termine) + App-Traffic für Admins
(function () {
  'use strict';
  function sb() { return window.PhysioSB || null; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ago(n) { var d = new Date(); d.setDate(d.getDate() - n); return dkey(d); }
  function pname(p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim(); }
  var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var IC = {
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
    check: '<path d="M5 12l5 5 9-10"/>'
  };
  function ic(n, s) { return '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }

  var css = document.createElement('style');
  css.textContent = [
    '#pps{position:fixed;inset:0;z-index:610;background:var(--bg,#EEF2FB);overflow-y:auto;display:none}#pps.show{display:block}',
    '#pps .in{max-width:860px;margin:0 auto;padding:20px 16px 120px}',
    '#pps .top{display:flex;align-items:center;gap:10px;margin-bottom:14px}#pps h2{font-size:1.5rem;font-weight:900;margin:0;flex:1}',
    '#pps h3{font-size:1.02rem;font-weight:900;margin:22px 0 10px}',
    '#pps .tabs{display:flex;gap:6px;margin:0 0 14px;flex-wrap:wrap}#pps .tabs button{border:1px solid var(--border);background:var(--card,#fff);color:inherit;border-radius:999px;padding:8px 14px;font:inherit;font-weight:800;cursor:pointer}#pps .tabs button.on{background:var(--primary);color:#fff;border-color:var(--primary)}',
    '#pps .kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}',
    '#pps .kpi{background:var(--card,#fff);border:1px solid var(--border);border-radius:14px;padding:12px 14px}#pps .kpi b{display:block;font-size:1.6rem;font-weight:900;line-height:1.1}#pps .kpi small{color:var(--muted);font-weight:700;font-size:.8rem}',
    '#pps .box{background:var(--card,#fff);border:1px solid var(--border);border-radius:14px;padding:12px 14px;overflow-x:auto}',
    '#pps table{width:100%;border-collapse:collapse;font-size:.9rem}#pps th{text-align:left;color:var(--muted);font-weight:800;font-size:.75rem;padding:6px 6px;white-space:nowrap}#pps td{padding:8px 6px;border-top:1px solid var(--border);vertical-align:middle;white-space:nowrap}',
    '#pps .dots{display:flex;gap:3px}#pps .dots i{width:14px;height:14px;border-radius:4px;background:var(--border);display:block}#pps .dots i.p{background:#8FB3E8}#pps .dots i.f{background:var(--primary)}',
    '#pps .st{display:inline-flex;align-items:center;gap:4px;font-weight:800;border-radius:999px;padding:3px 9px;font-size:.8rem}#pps .st.ok{background:#E3F4EC;color:#11603A}#pps .st.half{background:#FFF1DB;color:#8A4B00}#pps .st.no{background:var(--border);color:var(--muted)}',
    '#pps .bars{display:flex;align-items:flex-end;gap:2px;height:120px;border-bottom:1px solid var(--border);padding-top:6px}#pps .bars span{flex:1;min-width:3px;background:var(--primary);border-radius:4px 4px 0 0;position:relative}#pps .bars span:hover{opacity:.75}',
    '#pps .ax{display:flex;justify-content:space-between;color:var(--muted);font-size:.72rem;font-weight:700;margin-top:4px}',
    '#pps .mu{color:var(--muted);font-size:.85rem}#pps .lnk{border:0;background:none;color:var(--primary);font:inherit;font-weight:800;cursor:pointer;padding:4px 6px}',
    '#pps .leg{display:flex;gap:12px;flex-wrap:wrap;font-size:.78rem;color:var(--muted);font-weight:700;margin-top:8px}#pps .leg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px}'
  ].join('\n');
  document.head.appendChild(css);

  var tab = 'ueb', cache = null, admin = null, isAdmin = false;
  function el() { var o = document.getElementById('pps'); if (!o) { o = document.createElement('div'); o.id = 'pps'; document.body.appendChild(o); } return o; }
  function shell(body) {
    return '<div class="in"><div class="top">' + ic('chart', 22) + '<h2>Statistik</h2><button class="btn btn-outline btn-sm" onclick="ppStatsClose()">Schließen</button></div>' +
      '<div class="tabs"><button class="' + (tab === 'ueb' ? 'on' : '') + '" onclick="ppStatsTab(\'ueb\')">Übungen</button><button class="' + (tab === 'praxis' ? 'on' : '') + '" onclick="ppStatsTab(\'praxis\')">Praxis</button>' +
      (isAdmin ? '<button class="' + (tab === 'traffic' ? 'on' : '') + '" onclick="ppStatsTab(\'traffic\')">App &amp; Besucher</button>' : '') + '</div>' + body + '</div>';
  }
  function bars(vals, labels, unit) {
    var max = Math.max.apply(null, vals.concat([1]));
    return '<div class="bars" role="img" aria-label="Balkendiagramm">' + vals.map(function (v, i) {
      return '<span style="height:' + Math.max(v ? 3 : 0, Math.round(v / max * 100)) + '%" title="' + esc(labels[i] + ': ' + v + ' ' + unit) + '"></span>';
    }).join('') + '</div><div class="ax"><span>' + esc(labels[0]) + '</span><span>max. ' + max + ' ' + esc(unit) + '</span><span>' + esc(labels[labels.length - 1]) + '</span></div>';
  }

  // ── Daten der eigenen Patient:innen laden ──
  function load() {
    var c = sb(); if (!c) return Promise.resolve(null);
    return Promise.all([
      c.from('pt_links').select('id, patient_key, patient_name, patient_uid, active, created_at').eq('active', true),
      c.rpc('is_admin')
    ]).then(function (r) {
      isAdmin = !!(r[1] && r[1].data);
      var links = (r[0] && r[0].data) || [], ids = links.map(function (l) { return l.id; });
      if (!ids.length) return { links: [], plans: {}, logs: [], unread: {} };
      return Promise.all([
        c.from('pt_plans').select('link_id, items').in('link_id', ids),
        c.from('pt_logs').select('link_id, day, item_id, pain, created_at').in('link_id', ids).gte('day', ago(27)).order('day'),
        c.from('pt_messages').select('link_id').in('link_id', ids).eq('from_physio', false).is('read_at', null)
      ]).then(function (q) {
        var plans = {}, unread = {};
        ((q[0] && q[0].data) || []).forEach(function (p) { plans[p.link_id] = Array.isArray(p.items) ? p.items : []; });
        ((q[2] && q[2].data) || []).forEach(function (m) { unread[m.link_id] = (unread[m.link_id] || 0) + 1; });
        return { links: links, plans: plans, logs: (q[1] && q[1].data) || [], unread: unread };
      });
    });
  }

  function rows(d) {
    var td = ago(0);
    return d.links.map(function (l) {
      var items = d.plans[l.id] || [], lg = d.logs.filter(function (x) { return x.link_id === l.id; });
      var byDay = {}; lg.forEach(function (x) { (byDay[x.day] = byDay[x.day] || {})[x.item_id] = 1; });
      var doneToday = items.filter(function (it) { return byDay[td] && byDay[td][String(it.id)]; }).length;
      var act14 = 0; for (var i = 0; i < 14; i++) if (byDay[ago(i)]) act14++;
      var pains = lg.filter(function (x) { return x.pain != null; });
      var last = lg.length ? lg[lg.length - 1] : null;
      return { l: l, items: items, byDay: byDay, today: doneToday, act14: act14, pain: pains.length ? pains[pains.length - 1].pain : null, pain0: pains.length ? pains[0].pain : null, last: last, unread: d.unread[l.id] || 0, connected: !!l.patient_uid };
    });
  }

  function uebView(d) {
    var R = rows(d), withPlan = R.filter(function (r) { return r.items.length && r.connected; });
    var doneAll = withPlan.filter(function (r) { return r.today >= r.items.length; }).length, some = withPlan.filter(function (r) { return r.today > 0; }).length;
    var avg = withPlan.length ? Math.round(withPlan.reduce(function (a, r) { return a + r.act14; }, 0) / withPlan.length / 14 * 100) : 0;
    var unread = R.reduce(function (a, r) { return a + r.unread; }, 0);
    var h = '<div class="kpis">' +
      '<div class="kpi"><b>' + R.filter(function (r) { return r.connected; }).length + '</b><small>Patient:innen in der App</small></div>' +
      '<div class="kpi"><b>' + some + '/' + withPlan.length + '</b><small>haben heute geübt</small></div>' +
      '<div class="kpi"><b>' + doneAll + '</b><small>heute alles erledigt</small></div>' +
      '<div class="kpi"><b>' + avg + ' %</b><small>Übungstreue (14 Tage)</small></div>' +
      '<div class="kpi"><b>' + unread + '</b><small>ungelesene Nachrichten</small></div></div>';
    h += '<h3>Wer hat seine Übungen gemacht?</h3>';
    if (!R.length) return h + '<div class="box mu">Noch keine Patient:innen in der App. Lade sie in der Patientenakte unter „Patienten-App“ ein.</div>';
    R.sort(function (a, b) { return (b.connected - a.connected) || (a.today / (a.items.length || 1)) - (b.today / (b.items.length || 1)); });
    var hd = ''; for (var i = 6; i >= 0; i--) { var dd = new Date(); dd.setDate(dd.getDate() - i); hd += WD[dd.getDay()].charAt(0); }
    h += '<div class="box"><table><thead><tr><th>Patient:in</th><th>Heute</th><th>Letzte 7 Tage</th><th>Treue 14 T.</th><th>Schmerz</th><th>Zuletzt aktiv</th><th></th></tr></thead><tbody>' + R.map(function (r) {
      var n = r.items.length, st = !r.connected ? '<span class="st no">wartet auf Anmeldung</span>' : !n ? '<span class="st no">keine Übungen</span>' : r.today >= n ? '<span class="st ok">' + ic('check', 13) + ' ' + r.today + '/' + n + '</span>' : r.today ? '<span class="st half">' + r.today + '/' + n + '</span>' : '<span class="st no">0/' + n + '</span>';
      var dots = ''; for (var k = 6; k >= 0; k--) { var day = ago(k), c = r.byDay[day] ? Object.keys(r.byDay[day]).length : 0; dots += '<i class="' + (c && n && c >= n ? 'f' : c ? 'p' : '') + '" title="' + esc(new Date(day + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) + ': ' + c + (n ? '/' + n : '') + ' Übungen') + '"></i>'; }
      var pain = r.pain == null ? '–' : (r.pain0 != null && r.pain0 !== r.pain ? r.pain0 + ' → ' : '') + r.pain + '/10';
      var last = r.last ? new Date(r.last.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : '–';
      return '<tr><td><b>' + esc(r.l.patient_name || r.l.patient_key) + '</b>' + (r.unread ? ' <span class="st half" title="ungelesene Nachrichten">' + r.unread + ' neu</span>' : '') + '</td><td>' + st + '</td><td><div class="dots">' + dots + '</div></td><td>' + (r.connected && n ? Math.round(r.act14 / 14 * 100) + ' %' : '–') + '</td><td>' + esc(pain) + '</td><td>' + last + '</td>' +
        '<td><button class="lnk" data-k="' + esc(r.l.patient_key) + '" onclick="ppStatsOpen(this.getAttribute(\'data-k\'))">Akte</button>' + (r.connected ? '<button class="lnk" onclick="ppStatsClose();ppChat(\'' + esc(r.l.id) + '\')">Chat</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table><div class="leg"><span><i style="background:var(--primary)"></i>alle Übungen</span><span><i style="background:#8FB3E8"></i>teilweise</span><span><i style="background:var(--border)"></i>nicht geübt</span><span>· Treue = Tage mit Übungen in den letzten 14 Tagen</span></div></div>';
    // Übungen pro Tag (alle Patient:innen, 28 Tage)
    var v = [], lb = []; for (var j = 27; j >= 0; j--) { var dk = ago(j); v.push(d.logs.filter(function (x) { return x.day === dk; }).length); lb.push(new Date(dk + 'T12:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })); }
    h += '<h3>Erledigte Übungen pro Tag (alle Patient:innen, 4 Wochen)</h3><div class="box">' + bars(v, lb, 'Übungen') + '</div>';
    return h;
  }

  function praxisView() {
    var pat = [], ter = []; try { pat = (typeof patienten !== 'undefined' && patienten) || DB.get('patienten') || []; ter = DB.get('termine') || []; } catch (e) {}
    ter = ter.filter(function (t) { return t && t.datum && t.status !== 'abgesagt' && t.status !== 'storniert'; });
    var now = new Date(), ym = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); };
    var thisM = ym(now), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1), prevM = ym(prev);
    var cnt = function (m) { return ter.filter(function (t) { return String(t.datum).slice(0, 7) === m; }).length; };
    var td = dkey(now), wk = ago(-7);
    var next7 = ter.filter(function (t) { return t.datum >= td && t.datum <= wk; }).length;
    var seen = {}; ter.filter(function (t) { return String(t.datum).slice(0, 7) === thisM; }).forEach(function (t) { seen[t.patient] = 1; });
    var h = '<div class="kpis">' +
      '<div class="kpi"><b>' + pat.length + '</b><small>Patient:innen gesamt</small></div>' +
      '<div class="kpi"><b>' + cnt(thisM) + '</b><small>Termine ' + now.toLocaleDateString('de-DE', { month: 'long' }) + '</small></div>' +
      '<div class="kpi"><b>' + cnt(prevM) + '</b><small>Termine ' + prev.toLocaleDateString('de-DE', { month: 'long' }) + '</small></div>' +
      '<div class="kpi"><b>' + next7 + '</b><small>Termine nächste 7 Tage</small></div>' +
      '<div class="kpi"><b>' + Object.keys(seen).length + '</b><small>verschiedene Patient:innen diesen Monat</small></div></div>';
    var v = [], lb = [];
    for (var i = 11; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); v.push(cnt(ym(d))); lb.push(d.toLocaleDateString('de-DE', { month: 'short', year: '2-digit' })); }
    h += '<h3>Termine pro Monat (12 Monate)</h3><div class="box">' + bars(v, lb, 'Termine') + '</div>';
    var arten = {}; ter.filter(function (t) { return t.datum >= ago(90); }).forEach(function (t) { var a = t.art || 'Ohne Angabe'; arten[a] = (arten[a] || 0) + 1; });
    var ak = Object.keys(arten).sort(function (a, b) { return arten[b] - arten[a]; }).slice(0, 8);
    if (ak.length) h += '<h3>Häufigste Leistungen (90 Tage)</h3><div class="box"><table><tbody>' + ak.map(function (a) { return '<tr><td>' + esc(a) + '</td><td style="text-align:right"><b>' + arten[a] + '</b></td></tr>'; }).join('') + '</tbody></table></div>';
    return h;
  }

  function trafficView() {
    if (!admin) return '<div class="box mu">Lädt …</div>';
    if (admin.error) return '<div class="box mu">Noch nicht eingerichtet: bitte die Datei <b>supabase/live_statistik.sql</b> einmal im Supabase SQL-Editor ausführen.</div>';
    var a = admin, PG = { start: 'Startseite / Physio-App', app: 'Patienten-App', termin: 'Online-Buchung' };
    var days = [], lb = [], per = {}; for (var i = 29; i >= 0; i--) { days.push(ago(i)); lb.push(new Date(ago(i) + 'T12:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })); }
    var tot = days.map(function () { return 0; });
    (a.hits || []).forEach(function (x) { var k = days.indexOf(x.day); if (k >= 0) tot[k] += x.views; per[x.page] = (per[x.page] || 0) + x.views; });
    var sum = tot.reduce(function (s, v) { return s + v; }, 0), today = tot[29];
    var su = days.map(function (dk) { var r = (a.signups || []).filter(function (x) { return x.day === dk; })[0]; return r ? r.n : 0; });
    var ph = a.physios || {};
    var h = '<div class="kpis">' +
      '<div class="kpi"><b>' + today + '</b><small>Seitenaufrufe heute</small></div>' +
      '<div class="kpi"><b>' + sum + '</b><small>Seitenaufrufe 30 Tage</small></div>' +
      '<div class="kpi"><b>' + (a.users || 0) + '</b><small>Konten gesamt</small></div>' +
      '<div class="kpi"><b>' + su.reduce(function (s, v) { return s + v; }, 0) + '</b><small>neue Konten 30 Tage</small></div>' +
      '<div class="kpi"><b>' + (ph.approved || 0) + '</b><small>Physios freigegeben' + (ph.pending ? ' · ' + ph.pending + ' warten' : '') + '</small></div>' +
      '<div class="kpi"><b>' + (a.patients || 0) + '</b><small>Patient:innen in der App' + (a.links_waiting ? ' · ' + a.links_waiting + ' eingeladen' : '') + '</small></div>' +
      '<div class="kpi"><b>' + (a.active7 || 0) + '</b><small>aktiv geübt (7 Tage)</small></div>' +
      '<div class="kpi"><b>' + (a.logs7 || 0) + '</b><small>erledigte Übungen (7 Tage)</small></div>' +
      '<div class="kpi"><b>' + (a.msgs7 || 0) + '</b><small>Chat-Nachrichten (7 Tage)</small></div>' +
      '<div class="kpi"><b>' + (a.bookings30 || 0) + '</b><small>Online-Buchungen (30 Tage)</small></div></div>';
    h += '<h3>Seitenaufrufe pro Tag (30 Tage)</h3><div class="box">' + bars(tot, lb, 'Aufrufe') + '<table style="margin-top:10px"><tbody>' +
      ['start', 'app', 'termin'].map(function (k) { return '<tr><td>' + PG[k] + '</td><td style="text-align:right"><b>' + (per[k] || 0) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
      (sum ? '' : '<p class="mu" style="margin:8px 0 0">Gezählt wird ab jetzt – die ersten Zahlen erscheinen nach den nächsten Besuchen.</p>') + '</div>';
    h += '<h3>Neue Konten pro Tag (30 Tage)</h3><div class="box">' + bars(su, lb, 'Konten') + '</div>';
    h += '<p class="mu" style="margin-top:14px">Datenschutzfreundlich: Es werden nur Seitenaufrufe pro Tag gezählt – keine Cookies, keine IP-Adressen, keine Personen.</p>';
    return h;
  }

  function draw() {
    var o = el();
    if (!cache) { o.innerHTML = shell('<div class="box mu">Lädt …</div>'); return; }
    o.innerHTML = shell(tab === 'praxis' ? praxisView() : tab === 'traffic' ? trafficView() : uebView(cache));
  }
  window.ppStats = function () {
    var o = el(); o.classList.add('show'); document.body.style.overflow = 'hidden'; cache = null; draw();
    load().then(function (d) { cache = d || { links: [], plans: {}, logs: [], unread: {} }; draw(); }).catch(function () { cache = { links: [], plans: {}, logs: [], unread: {} }; draw(); });
  };
  window.ppStatsTab = function (t) {
    tab = t; draw();
    if (t === 'traffic' && !admin) sb().rpc('pp_stats').then(function (r) { admin = r.error ? { error: r.error.message } : r.data || {}; draw(); });
  };
  window.ppStatsClose = function () { var o = document.getElementById('pps'); if (o) o.classList.remove('show'); document.body.style.overflow = ''; admin = null; };
  window.ppStatsOpen = function (key) {
    var list = []; try { list = (typeof patienten !== 'undefined' && patienten) || DB.get('patienten') || []; } catch (e) {}
    var i = -1; list.forEach(function (p, k) { if (i < 0 && pname(p) === key) i = k; });
    if (i < 0) { alert('Diese Person ist (noch) nicht in deiner Patientenliste – sie hat sich selbst über die App verbunden.'); return; }
    ppStatsClose(); if (window.openPatientDetail) openPatientDetail(i);
  };

  // ── Eintrag im Menü „Mehr“ ──
  (function addMenu(tries) {
    var set = document.getElementById('dd-settings');
    if (!set) { if (tries < 40) setTimeout(function () { addMenu(tries + 1); }, 500); return; }
    if (document.getElementById('pps-menu')) return;
    var b = document.createElement('button'); b.id = 'pps-menu'; b.className = 'dropdown-item';
    b.setAttribute('onclick', 'ppStats();closeDropdown()');
    b.innerHTML = ic('chart', 15) + 'Statistik';
    set.insertBefore(b, set.firstChild);
  })(0);
})();
