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
    '#ppst{position:fixed;inset:0;z-index:610;background:#EEF2FB;color:#1B2230;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:none}#ppst.show{display:block}',
    '#ppst .in{max-width:860px;margin:0 auto;padding:calc(14px + env(safe-area-inset-top)) 16px calc(120px + env(safe-area-inset-bottom))}',
    '#ppst .ppst-top{display:flex;align-items:center;gap:10px;margin-bottom:14px}',
    '#ppst h2{font-size:1.45rem;font-weight:800;margin:0;flex:1;color:inherit;letter-spacing:-.02em}',
    '#ppst .x{height:42px;padding:0 16px;border-radius:14px;border:1px solid #DDE1E7;background:#fff;color:#2459E6;font:inherit;font-weight:800;cursor:pointer}',
    '#ppst h3{font-size:1.02rem;font-weight:800;margin:22px 2px 10px;color:inherit}',
    '#ppst .tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:5px;border-radius:18px;background:#fff;box-shadow:0 8px 20px rgba(31,64,140,.07);margin:0 0 16px}',
    '#ppst .tabs button{border:0;background:none;color:#4A5363;border-radius:14px;min-height:42px;font:inherit;font-weight:800;font-size:.92rem;cursor:pointer}',
    '#ppst .tabs button.on{background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;box-shadow:0 8px 16px rgba(47,102,240,.3)}',
    '#ppst .kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
    '@media(min-width:700px){#ppst .kpis{grid-template-columns:repeat(4,minmax(0,1fr))}}',
    '#ppst .kpi{background:#fff;border-radius:20px;padding:14px;box-shadow:0 8px 20px rgba(31,64,140,.07);min-width:0}',
    '#ppst .kpi b{display:block;font-size:1.7rem;font-weight:800;line-height:1.1;color:#1B2230;font-variant-numeric:tabular-nums}',
    '#ppst .kpi small{display:block;margin-top:4px;color:#4A5363;font-weight:700;font-size:.8rem;line-height:1.3}',
    '#ppst .kpi.blue b{color:#2459E6}#ppst .kpi.green b{color:#11804F}#ppst .kpi.amber b{color:#B45F06}',
    '#ppst .hero{display:flex;align-items:center;gap:16px;padding:18px;border-radius:24px;background:linear-gradient(135deg,#5B8DFF 0%,#2F66F0 55%,#2450CF 100%);color:#fff;box-shadow:0 14px 30px rgba(47,102,240,.32);margin-bottom:10px}',
    '#ppst .hero .tx{flex:1;min-width:0}#ppst .hero .tx b{display:block;font-size:1.15rem;font-weight:800;line-height:1.25}#ppst .hero .tx small{display:block;margin-top:4px;color:#DCE7FF;font-size:.85rem;line-height:1.4}',
    '#ppst .ring{width:86px;height:86px;flex:none}',
    '#ppst .box{background:#fff;border-radius:22px;padding:14px;box-shadow:0 8px 20px rgba(31,64,140,.07)}',
    '#ppst svg.ch{display:block;width:100%;height:auto;max-height:240px}#ppst svg.ch text{font:700 11px "Plus Jakarta Sans",system-ui,sans-serif;fill:#5A6788}',
    '#ppst .plist{display:flex;flex-direction:column;gap:10px}',
    '#ppst .pc{background:#fff;border-radius:20px;padding:14px;box-shadow:0 8px 20px rgba(31,64,140,.07)}',
    '#ppst .pc .r1{display:flex;align-items:center;gap:10px}#ppst .pc .av{width:40px;height:40px;border-radius:50%;background:#E6EEFF;color:#2459E6;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none;font-size:.85rem}',
    '#ppst .pc .nm{flex:1;min-width:0}#ppst .pc .nm b{display:block;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ppst .pc .nm small{color:#4A5363;font-size:.78rem;font-weight:600}',
    '#ppst .wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:12px 0 10px}',
    '#ppst .wk span{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.7rem;font-weight:800;color:#5A6788}',
    '#ppst .wk i{display:block;width:100%;height:26px;border-radius:9px;background:#E3E7ED}#ppst .wk i.p{background:#9DBBF2}#ppst .wk i.f{background:#2F66F0}',
    '#ppst .pc .r3{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:.8rem;color:#4A5363;font-weight:700}',
    '#ppst .pc .tb{flex:1;min-width:90px;height:8px;border-radius:99px;background:#E3E7ED;overflow:hidden}#ppst .pc .tb i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#4A86FF,#2652D9)}',
    '#ppst .pc .acts{display:flex;gap:8px;margin-top:10px}#ppst .pc .acts button{flex:1;height:40px;border-radius:12px;border:1px solid #DDE1E7;background:#fff;color:#2459E6;font:inherit;font-weight:800;font-size:.85rem;cursor:pointer}',
    '#ppst .st{display:inline-flex;align-items:center;gap:4px;font-weight:800;border-radius:999px;padding:4px 10px;font-size:.78rem;white-space:nowrap}#ppst .st.ok{background:#DDF3EA;color:#11603A}#ppst .st.half{background:#FFF1D1;color:#8A5A00}#ppst .st.no{background:#EEF1F5;color:#4A5363}',
    '#ppst .mu{color:#4A5363;font-size:.88rem;line-height:1.5}',
    '#ppst .leg{display:flex;gap:12px;flex-wrap:wrap;font-size:.76rem;color:#4A5363;font-weight:700;margin-top:10px}#ppst .leg i{display:inline-block;width:11px;height:11px;border-radius:4px;margin-right:5px;vertical-align:-1px}',
    '#ppst .hb{display:flex;flex-direction:column;gap:10px}#ppst .hb div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;font-size:.88rem;font-weight:700}#ppst .hb em{grid-column:1/-1;display:block;height:8px;border-radius:99px;background:#E3E7ED;overflow:hidden}#ppst .hb em i{display:block;height:100%;background:#2F66F0;border-radius:99px}',
    '#ppst table{width:100%;border-collapse:collapse;font-size:.9rem}#ppst td{padding:8px 4px;border-top:1px solid #E3E7ED}',
    // Dunkelmodus
    'html[data-theme="dark"] #ppst{background:#111622;color:#E8EAF0}',
    'html[data-theme="dark"] #ppst .x,html[data-theme="dark"] #ppst .pc .acts button{background:#252D42;border-color:#2D3348;color:#A9C3FF}',
    'html[data-theme="dark"] #ppst .tabs,html[data-theme="dark"] #ppst .kpi,html[data-theme="dark"] #ppst .box,html[data-theme="dark"] #ppst .pc{background:#1E2438;box-shadow:none;border:1px solid #2D3348}',
    'html[data-theme="dark"] #ppst .tabs button{color:#9AA5B5}',
    'html[data-theme="dark"] #ppst .kpi b{color:#E8EAF0}html[data-theme="dark"] #ppst .kpi.blue b{color:#A9C3FF}html[data-theme="dark"] #ppst .kpi.green b{color:#6EE7A8}html[data-theme="dark"] #ppst .kpi.amber b{color:#FDBA74}',
    'html[data-theme="dark"] #ppst .kpi small,html[data-theme="dark"] #ppst .mu,html[data-theme="dark"] #ppst .leg,html[data-theme="dark"] #ppst .pc .nm small,html[data-theme="dark"] #ppst .pc .r3,html[data-theme="dark"] #ppst .wk span{color:#9AA5B5}',
    'html[data-theme="dark"] #ppst svg.ch text{fill:#9AA5B5}html[data-theme="dark"] #ppst svg.ch line{stroke:#2D3348}',
    'html[data-theme="dark"] #ppst .wk i,html[data-theme="dark"] #ppst .pc .tb,html[data-theme="dark"] #ppst .hb em{background:#2D3348}html[data-theme="dark"] #ppst .wk i.p{background:#3F5E9E}',
    'html[data-theme="dark"] #ppst .pc .av{background:#1B2B47;color:#A9C3FF}',
    'html[data-theme="dark"] #ppst .st.ok{background:#123A2A;color:#6EE7A8}html[data-theme="dark"] #ppst .st.half{background:#3A2C10;color:#FDBA74}html[data-theme="dark"] #ppst .st.no{background:#252D42;color:#9AA5B5}',
    'html[data-theme="dark"] #ppst td{border-color:#2D3348}',
    'html[data-theme="dark"] #ppst .hero{background:linear-gradient(135deg,#2A3F73,#1E2F5C);box-shadow:none}'
  ].join('\n');
  document.head.appendChild(css);

  var tab = 'ueb', cache = null, admin = null, isAdmin = false;
  function el() { var o = document.getElementById('ppst'); if (!o) { o = document.createElement('div'); o.id = 'ppst'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Statistik'); document.body.appendChild(o); } return o; }
  function shell(body) {
    return '<div class="in"><div class="ppst-top"><h2>Statistik</h2><button type="button" class="x" onclick="ppStatsClose()">Schließen</button></div>' +
      '<div class="tabs" role="tablist"><button type="button" class="' + (tab === 'ueb' ? 'on' : '') + '" onclick="ppStatsTab(\'ueb\')">Übungen</button><button type="button" class="' + (tab === 'praxis' ? 'on' : '') + '" onclick="ppStatsTab(\'praxis\')">Praxis</button>' +
      (isAdmin ? '<button type="button" class="' + (tab === 'traffic' ? 'on' : '') + '" onclick="ppStatsTab(\'traffic\')">App</button>' : '') + '</div>' + body + '</div>';
  }
  // Balkendiagramm als SVG: passt sich der Breite an, mit Hilfslinien und Beschriftung
  function bars(vals, labels, unit, every) {
    var W = 380, Hh = 190, L = 26, R = 6, T = 10, B = 24, n = vals.length;
    var max = Math.max.apply(null, vals.concat([1])), nice = max <= 4 ? 4 : max <= 10 ? Math.ceil(max / 2) * 2 : Math.ceil(max / 5) * 5;
    var iw = W - L - R, ih = Hh - T - B, bw = iw / n, g = '';
    [0, nice / 2, nice].forEach(function (v) { var y = T + ih - v / nice * ih; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="#E3E7ED" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + (Math.round(v * 10) / 10) + '</text>'; });
    vals.forEach(function (v, i) {
      var h = v / nice * ih, x = L + i * bw + bw * 0.18, w = Math.max(2, bw * 0.64), y = T + ih - h;
      if (v) g += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(2, h).toFixed(1) + '" rx="' + Math.min(5, w / 2).toFixed(1) + '" fill="' + (i === n - 1 ? '#2652D9' : '#5B8DFF') + '"><title>' + esc(labels[i] + ': ' + v + ' ' + unit) + '</title></rect>';
      if (i % (every || 1) === 0 || i === n - 1) g += '<text x="' + (L + i * bw + bw / 2).toFixed(1) + '" y="' + (Hh - 8) + '" text-anchor="middle">' + esc(labels[i]) + '</text>';
    });
    var sum = vals.reduce(function (a, b) { return a + b; }, 0);
    return '<svg class="ch" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc('Diagramm: insgesamt ' + sum + ' ' + unit) + '">' + g + '</svg>';
  }
  function ring(pct) {
    var r = 36, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<svg class="ring" viewBox="0 0 86 86" aria-hidden="true"><circle cx="43" cy="43" r="' + r + '" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="9"/><circle cx="43" cy="43" r="' + r + '" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 43 43)"/><text x="43" y="49" text-anchor="middle" fill="#fff" style="font:800 19px \'Plus Jakarta Sans\',system-ui,sans-serif">' + pct + '%</text></svg>';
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
      var day = window.PPWoche ? PPWoche.forDay(items, PPWoche.idx()) : items;
      var doneToday = day.filter(function (it) { return byDay[td] && byDay[td][String(it.id)]; }).length;
      var act14 = 0, frei = 0; for (var i = 0; i < 14; i++) { if (byDay[ago(i)]) act14++; else if (window.PPWoche && PPWoche.free(items, PPWoche.idx(new Date(ago(i) + 'T12:00')))) frei++; }
      var pains = lg.filter(function (x) { return x.pain != null; });
      var last = lg.length ? lg[lg.length - 1] : null;
      return { l: l, items: items, day: day, soll: Math.max(1, 14 - frei), byDay: byDay, today: doneToday, act14: act14, pain: pains.length ? pains[pains.length - 1].pain : null, pain0: pains.length ? pains[0].pain : null, last: last, unread: d.unread[l.id] || 0, connected: !!l.patient_uid };
    });
  }

  function uebView(d) {
    var R = rows(d), withPlan = R.filter(function (r) { return r.items.length && r.connected; });
    var doneAll = withPlan.filter(function (r) { return r.day.length && r.today >= r.day.length; }).length, some = withPlan.filter(function (r) { return r.today > 0; }).length;
    var avg = withPlan.length ? Math.round(withPlan.reduce(function (a, r) { return a + r.act14 / r.soll; }, 0) / withPlan.length * 100) : 0;
    var unread = R.reduce(function (a, r) { return a + r.unread; }, 0);
    var conn = R.filter(function (r) { return r.connected; }).length;
    var h = '<div class="hero">' + ring(avg) + '<div class="tx"><b>Übungstreue ' + avg + ' %</b><small>' +
      (withPlan.length ? 'So oft haben deine Patient:innen in den letzten 14 Tagen geübt.' : 'Sobald Patient:innen in der App Übungen haben, siehst du hier, wie regelmäßig sie üben.') + '</small></div></div>';
    h += '<div class="kpis">' +
      '<div class="kpi blue"><b>' + conn + '</b><small>Patient:innen in der App</small></div>' +
      '<div class="kpi"><b>' + some + ' / ' + withPlan.length + '</b><small>haben heute geübt</small></div>' +
      '<div class="kpi green"><b>' + doneAll + '</b><small>heute alles erledigt</small></div>' +
      '<div class="kpi amber"><b>' + unread + '</b><small>ungelesene Nachrichten</small></div></div>';
    // Übungen pro Tag (alle Patient:innen, 4 Wochen)
    var v = [], lb = []; for (var j = 27; j >= 0; j--) { var dk = ago(j); v.push(d.logs.filter(function (x) { return x.day === dk; }).length); lb.push(new Date(dk + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })); }
    h += '<h3>Erledigte Übungen pro Tag · 4 Wochen</h3><div class="box">' + bars(v, lb, 'Übungen', 7) + '</div>';
    h += '<h3>Wer hat seine Übungen gemacht?</h3>';
    if (!R.length) return h + '<div class="box mu">Noch keine Patient:innen in der App. Lade sie in der Patientenakte unter „App &amp; Chat“ ein.</div>';
    R.sort(function (a, b) { return (b.connected - a.connected) || (a.day.length ? a.today / a.day.length : 1) - (b.day.length ? b.today / b.day.length : 1); });
    h += '<div class="plist">' + R.map(function (r) {
      var n = r.day.length, name = r.l.patient_name || r.l.patient_key || 'Patient:in';
      var ini = name.split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase();
      var st = !r.connected ? '<span class="st no">wartet auf Anmeldung</span>' : !r.items.length ? '<span class="st no">keine Übungen</span>' : !n ? '<span class="st ok">heute Ruhetag</span>' : r.today >= n ? '<span class="st ok">' + ic('check', 13) + ' ' + r.today + '/' + n + ' heute</span>' : r.today ? '<span class="st half">' + r.today + '/' + n + ' heute</span>' : '<span class="st no">0/' + n + ' heute</span>';
      var wk = ''; for (var k = 6; k >= 0; k--) { var day = ago(k), c = r.byDay[day] ? Object.keys(r.byDay[day]).length : 0, dd = new Date(day + 'T12:00'), m = window.PPWoche ? PPWoche.forDay(r.items, PPWoche.idx(dd)).length : n; wk += '<span><i class="' + (c && c >= m ? 'f' : c ? 'p' : '') + '" title="' + esc(dd.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) + ': ' + c + (m ? '/' + m : '') + ' Übungen') + '"></i>' + WD[dd.getDay()] + '</span>'; }
      var tr = r.connected && r.items.length ? Math.min(100, Math.round(r.act14 / r.soll * 100)) : null;
      var pain = r.pain == null ? '' : 'Schmerz ' + (r.pain0 != null && r.pain0 !== r.pain ? r.pain0 + ' → ' : '') + r.pain + '/10';
      var last = r.last ? 'zuletzt ' + new Date(r.last.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : 'noch nicht geübt';
      return '<div class="pc"><div class="r1"><span class="av">' + esc(ini) + '</span><div class="nm"><b>' + esc(name) + '</b><small>' + esc(last) + (r.unread ? ' · ' + r.unread + ' neue Nachricht' + (r.unread > 1 ? 'en' : '') : '') + '</small></div>' + st + '</div>' +
        '<div class="wk">' + wk + '</div>' +
        '<div class="r3">' + (tr == null ? '<span>Übungstreue –</span>' : '<span>Treue ' + tr + ' %</span><span class="tb"><i style="width:' + tr + '%"></i></span>') + (pain ? '<span>' + esc(pain) + '</span>' : '') + '</div>' +
        '<div class="acts"><button type="button" data-k="' + esc(r.l.patient_key) + '" onclick="ppStatsOpen(this.getAttribute(\'data-k\'))">Akte öffnen</button>' + (r.connected ? '<button type="button" onclick="ppStatsClose();ppChat(\'' + esc(r.l.id) + '\')">Chat</button>' : '') + '</div></div>';
    }).join('') + '</div><div class="leg"><span><i style="background:#2F66F0"></i>alle Übungen</span><span><i style="background:#9DBBF2"></i>teilweise</span><span><i style="background:#E3E7ED"></i>nicht geübt</span></div>';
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
    var a = cnt(thisM), b = cnt(prevM), diff = a - b;
    var h = '<div class="hero">' + '<div class="tx"><b>' + a + ' Termine im ' + now.toLocaleDateString('de-DE', { month: 'long' }) + '</b><small>' +
      (b ? (diff >= 0 ? diff + ' mehr' : (-diff) + ' weniger') + ' als im ' + prev.toLocaleDateString('de-DE', { month: 'long' }) + ' (' + b + ').' : 'Im Vormonat gab es noch keine Termine.') + '</small></div></div>';
    h += '<div class="kpis">' +
      '<div class="kpi blue"><b>' + pat.length + '</b><small>Patient:innen gesamt</small></div>' +
      '<div class="kpi"><b>' + Object.keys(seen).length + '</b><small>Patient:innen diesen Monat</small></div>' +
      '<div class="kpi green"><b>' + next7 + '</b><small>Termine in den nächsten 7 Tagen</small></div>' +
      '<div class="kpi"><b>' + b + '</b><small>Termine im ' + prev.toLocaleDateString('de-DE', { month: 'long' }) + '</small></div></div>';
    var v = [], lb = [];
    for (var i = 11; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); v.push(cnt(ym(d))); lb.push(d.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '')); }
    h += '<h3>Termine pro Monat · 12 Monate</h3><div class="box">' + bars(v, lb, 'Termine', 2) + '</div>';
    var arten = {}; ter.filter(function (t) { return t.datum >= ago(90); }).forEach(function (t) { var x = t.art || 'Ohne Angabe'; arten[x] = (arten[x] || 0) + 1; });
    var ak = Object.keys(arten).sort(function (x, y) { return arten[y] - arten[x]; }).slice(0, 8), top = ak.length ? arten[ak[0]] : 1;
    if (ak.length) h += '<h3>Häufigste Leistungen · 90 Tage</h3><div class="box hb">' + ak.map(function (x) { return '<div><span>' + esc(x) + '</span><b>' + arten[x] + '</b><em><i style="width:' + Math.round(arten[x] / top * 100) + '%"></i></em></div>'; }).join('') + '</div>';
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
    h += '<h3>Seitenaufrufe pro Tag (30 Tage)</h3><div class="box">' + bars(tot, lb, 'Aufrufe', 7) + '<table style="margin-top:10px"><tbody>' +
      ['start', 'app', 'termin'].map(function (k) { return '<tr><td>' + PG[k] + '</td><td style="text-align:right"><b>' + (per[k] || 0) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
      (sum ? '' : '<p class="mu" style="margin:8px 0 0">Gezählt wird ab jetzt – die ersten Zahlen erscheinen nach den nächsten Besuchen.</p>') + '</div>';
    h += '<h3>Neue Konten pro Tag (30 Tage)</h3><div class="box">' + bars(su, lb, 'Konten', 7) + '</div>';
    h += '<p class="mu" style="margin-top:14px">Datenschutzfreundlich: Es werden nur Seitenaufrufe pro Tag gezählt – keine Cookies, keine IP-Adressen, keine Personen.</p>';
    return h;
  }

  function draw() {
    var o = el();
    if (!cache) { o.innerHTML = shell('<div class="box mu">Lädt …</div>'); return; }
    o.innerHTML = shell(tab === 'praxis' ? praxisView() : tab === 'traffic' ? trafficView() : uebView(cache));
  }
  window.ppStats = function () {
    var o = el(); o.classList.add('show'); cache = null; draw();
    load().then(function (d) { cache = d || { links: [], plans: {}, logs: [], unread: {} }; draw(); }).catch(function () { cache = { links: [], plans: {}, logs: [], unread: {} }; draw(); });
  };
  window.ppStatsTab = function (t) {
    tab = t; draw();
    if (t === 'traffic' && !admin) sb().rpc('pp_stats').then(function (r) { admin = r.error ? { error: r.error.message } : r.data || {}; draw(); });
  };
  window.ppStatsClose = function () { var o = document.getElementById('ppst'); if (o) o.classList.remove('show'); admin = null; };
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
