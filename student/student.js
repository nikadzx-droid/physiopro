// PhysioPro Student – Bereich für Auszubildende und Studierende der Physiotherapie
(function () {
  'use strict';
  var SUPABASE_URL = 'https://unqodusmfnioetpcexab.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_RFxVfL9WzzbMAZgmI15FZw_7rrAI1B8';
  var EUR = 5.99; // Preis Student Plus
  var DOCCHECK = 'https://www.doccheck.com/welcome';
  var app = document.getElementById('app');
  function markStudent(force) { try { if (force || !localStorage.getItem('pp_role')) localStorage.setItem('pp_role', 'student'); } catch (e) {} }

  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'pp-student-auth', detectSessionInUrl: true } });
  var S = { user: null, plus: false, plusInfo: null, data: null, notes: [], auth: 'login', authMsg: null, busy: false, sheet: null, booted: false };

  // ── Hilfen ──
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); } // Ortszeit, sonst zählt nach Mitternacht noch der Vortag
  function today() { return dkey(new Date()); }
  function fmtD(d) { if (!d) return ''; var x = new Date(d); return isNaN(x) ? d : x.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value : ''; }
  var toastT = null;
  function toast(m) { var t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); } t.textContent = m; t.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add('hide'); }, 2600); }
  function md(s) {
    var out = [], inList = false;
    String(s || '').split('\n').forEach(function (l) {
      var t = l.trim();
      if (/^[-*•]\s+/.test(t)) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + inl(t.replace(/^[-*•]\s+/, '')) + '</li>'); return; }
      if (inList) { out.push('</ul>'); inList = false; }
      if (/^#{1,3}\s+/.test(t)) out.push('<h3>' + inl(t.replace(/^#{1,3}\s+/, '')) + '</h3>');
      else if (t) out.push('<p>' + inl(t) + '</p>');
    });
    if (inList) out.push('</ul>');
    return out.join('');
    function inl(x) { return esc(x).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
  }

  // ── Symbole (Linien, keine Emojis) ──
  var P = {
    chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    pulse: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/><path d="M4.500 12H9l1.500-3 2.500 5 1.500-2h5"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    koerper: '<circle cx="12" cy="4.2" r="2.2"/><path d="M4 8.5l5.5 1h5L20 8.5M9.5 9.5V21M14.5 9.5V21M9.5 15h5"/>',
    dumbbell: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
    clip: '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 14 0v1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    chev: '<path d="M9 18l6-6-6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    spark: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>',
    cards: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 2h12a2 2 0 0 1 2 2v12"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3v.5A3 3 0 0 0 4 13a3 3 0 0 0 2 4.5V18a3 3 0 0 0 6 0V4.5A2.5 2.5 0 0 0 9 4z"/><path d="M15 4a3 3 0 0 1 3 3v.5a3 3 0 0 1 2 5.5 3 3 0 0 1-2 4.5V18a3 3 0 0 1-6 0"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/><path d="M3 12h4l2-3 3 6 2-3h7"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    swap: '<path d="M7 16V4M3 8l4-4 4 4M17 8v12M21 16l-4 4-4-4"/>',
    hl: '<path d="M9 11l-6 6v3h9l3-3"/><path d="M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    eraser: '<path d="M20 20H7L3 16a1.5 1.5 0 0 1 0-2.1L13.9 3a1.5 1.5 0 0 1 2.1 0l5 5a1.5 1.5 0 0 1 0 2.1L12 19"/>',
    text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-1"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h1"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/>',
    page: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 9v6M9 12h6"/>',
    grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
    crown: '<path d="M2 18h20M3 7l4.5 5L12 5l4.5 7L21 7l-2 11H5z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>'
  };
  function ic(n, s, w) { return '<svg class="i" width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>'; }

  // ── Daten (lokal zuerst, dann Cloud) ──
  function blank() { return { patients: [], prot: [], myEx: [], exEdit: {}, decks: [], srs: {}, streak: { last: '', n: 0 }, ts: 0 }; }
  function lkey() { return 'st_data_' + (S.user ? S.user.id : 'x'); }
  function loadLocal() { try { var d = JSON.parse(localStorage.getItem(lkey()) || 'null'); return d && typeof d === 'object' ? Object.assign(blank(), d) : null; } catch (e) { return null; } }
  var saveT = null, cloudOk = true;
  function save() {
    S.data.ts = Date.now();
    try { localStorage.setItem(lkey(), JSON.stringify(S.data)); } catch (e) { toast('Speicher auf diesem Gerät ist voll.'); }
    clearTimeout(saveT); saveT = setTimeout(pushCloud, 1200);
  }
  function pushCloud() {
    if (!S.user || !cloudOk) return;
    sb.from('student_data').upsert({ user_id: S.user.id, data: S.data, updated_at: new Date().toISOString() }).then(function (r) { if (r.error) { console.warn('student_data', r.error.message); if (/does not exist|schema cache/.test(r.error.message)) cloudOk = false; } });
  }
  function pullCloud() {
    return sb.from('student_data').select('data,updated_at').eq('user_id', S.user.id).maybeSingle().then(function (r) {
      if (r.error) { console.warn(r.error.message); if (/does not exist|schema cache/.test(r.error.message)) cloudOk = false; return; }
      var remote = r.data && r.data.data;
      if (remote && (!S.data || (remote.ts || 0) > (S.data.ts || 0))) { S.data = Object.assign(blank(), remote); try { localStorage.setItem(lkey(), JSON.stringify(S.data)); } catch (e) {} }
      else if (S.data && (!remote || (S.data.ts || 0) > (remote.ts || 0))) pushCloud();
    }).catch(function () {});
  }
  function loadPlus() {
    return sb.rpc('student_status').then(function (r) { S.plusInfo = r.data || null; S.plus = !!(r.data && r.data.plus); }).catch(function () { S.plus = false; });
  }
  // Ohne Konto umsehen: Lernen, Karten, Quiz, Übungen und Wissen sind frei, der Fortschritt bleibt auf dem Gerät.
  // Etwas anlegen (Notizen, Protokolle, eigene Karten und Übungen), KI und 3D Anatomie brauchen ein Konto. Nur die KI kostet (Student Plus).
  function gast() { return !S.user; }
  function konto(nach) { S.nach = nach || ''; S.sheet = null; try { if (nach) sessionStorage.setItem('st_nach', nach); else sessionStorage.removeItem('st_nach'); } catch (e) {} render(); login.show('signup', '', true); return true; }
  function needKonto(nach) { return gast() ? konto(nach) : false; }
  function needPlus(what) { if (gast()) return konto(what === 'ki' ? 'ki' : ''); if (what !== 'ki' || S.plus) return false; openPlus(what); return true; }
  // Lernstand von vor der Anmeldung übernehmen, ohne vorhandene Daten zu überschreiben
  function gastDazu(g) {
    if (!g || !g.ts) return; var leer = !S.data.ts, d = S.data;
    if (leer) { S.data = Object.assign(blank(), g); } else { Object.keys(g.srs || {}).forEach(function (k) { if (!d.srs[k]) d.srs[k] = g.srs[k]; }); }
    try { localStorage.removeItem('st_data_x'); } catch (e) {} save();
  }

  // ── Wolke, Punkte und Level (gleiche Bilder wie in der Patienten-App) ──
  var IMG = '/app/img/', CSZ = { hallo: [320, 202], front: [320, 245], tipp: [320, 262], jubel: [320, 220], ruhe: [320, 224], dehnen: [291, 307], muede: [314, 291], denken: [460, 324], vamos: [460, 304], schlaf: [460, 324], weinen: [460, 324], wow: [460, 324], wut: [460, 324], angst: [460, 324], liebe: [460, 324], frage: [460, 324], stolz: [460, 324], scheu: [460, 324], idee: [460, 286], langweilig: [460, 324], eilig: [460, 324], schwindel: [460, 324], frech: [460, 324] };
  function cloud(pose, w) { var z = CSZ[pose] || CSZ.front; return '<img class="cloud c-' + pose + '" data-cloud src="' + IMG + 'n_' + pose + '.webp" alt="" width="' + w + '" height="' + Math.round(w * z[1] / z[0]) + '">'; }
  function say(pose, title, text, tag) { return '<div class="say">' + cloud(pose, 104) + '<div class="bb">' + (tag ? '<em>' + esc(tag) + '</em>' : '') + (title ? '<b>' + esc(title) + '</b>' : '') + (text ? esc(text) : '') + '</div></div>'; }
  function empty(pose, html) { return '<div class="card empty">' + cloud(pose, 132) + html + '</div>'; }
  var FACTS = ['Kurze Einheiten schlagen lange Nächte: 10 Karten am Tag bleiben besser hängen als 100 am Wochenende.', 'Erkläre ein Thema laut, als wäre ich deine Patientin. Wo du stockst, lohnt sich eine Karte.', 'Taste beim Lernen am eigenen Körper mit. So merkst du dir Ursprung und Ansatz leichter.', 'Schreib im Befund zuerst, was du siehst, und erst danach, was du vermutest.', 'Karten, die sich schwer anfühlen, bringen am meisten. Bleib dran!', 'Mach nach 25 Minuten eine Pause und beweg dich. Das hilft auch dem Kopf.', 'SMART-Ziele brauchen eine Zahl und ein Datum. „Mehr Beweglichkeit“ reicht nicht.'];
  var TAPS = { frech: 'Hihi, das kitzelt!', scheu: 'Oh, du bist ja lieb.', liebe: 'Ich glaube an dich!', wow: 'Huch! Noch eine Karte?', wut: 'He! Jetzt wird aber gelernt!', schwindel: 'Mir ist ganz schwindelig …' };
  // Reaktionen im Quiz: wechseln, damit es nicht langweilig wird
  function react(ok, run, n) { return ok ? (run >= 5 ? 'liebe' : run >= 3 ? 'vamos' : ['jubel', 'stolz'][n % 2]) : ['frage', 'wow', 'scheu', 'weinen'][n % 4]; }
  // Stimmung auf der Startseite
  function mood(pct, n, hr) {
    var st = S.data.streak || {}, y = new Date(); y.setDate(y.getDate() - 1); var gap = st.last && st.last < dkey(y);
    if (hr >= 23 || hr < 5) return ['schlaf', 'Schon spät! Auch dein Kopf braucht Schlaf.'];
    if (pct >= 100) return ['stolz', 'Tagesziel geschafft. Klasse!'];
    if (n) return ['vamos', 'Weiter so, noch ' + (GOAL - n) + ' bis zum Tagesziel!'];
    if (gap) return ['liebe', 'Schön, dass du wieder da bist!'];
    if (streakN() > 1 && hr >= 18) return ['eilig', 'Rette deine Serie: eine Karte reicht!'];
    return ['tipp', ''];
  }
  function xp() { if (S.data.xp == null) { var n = 0; Object.keys(S.data.srs).forEach(function (k) { n += (S.data.srs[k].box || 0) * 10; }); S.data.xp = n + S.data.prot.length * 20; } return S.data.xp; }
  function level() { return Math.floor(xp() / 100) + 1; }
  var LV_T = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  function lvTier(l) { var r = 1; LV_T.forEach(function (x) { if (l >= x) r = x; }); return r; }
  var GOAL = 10;
  function act() { if (!S.data.act) S.data.act = {}; return S.data.act; }
  // Lernaktivität: Tagesziel, Serie und Punkte
  function gain(p) {
    var l0 = level(), t = today(), a = act(), xd = S.data.xpd || (S.data.xpd = {}), st = S.data.streak || { last: '', n: 0 }; S.data.xp = xp() + p; a[t] = (a[t] || 0) + 1; xd[t] = (xd[t] || 0) + p; cnt().karten++;
    Object.keys(xd).sort().slice(0, -120).forEach(function (k) { delete xd[k]; });
    Object.keys(a).sort().slice(0, -60).forEach(function (k) { delete a[k]; });
    if (st.last !== t) { var y = new Date(); y.setDate(y.getDate() - 1); st.n = st.last === dkey(y) ? st.n + 1 : 1; st.last = t; S.data.streak = st; }
    save(); if (checkAch()) return;
    if (level() > l0) { confetti(); toast('Level ' + level() + ' erreicht!'); } else if (a[t] === GOAL) { confetti(); toast('Tagesziel geschafft!'); }
  }
  function streakN() { var st = S.data.streak; if (!st || !st.last) return 0; var y = new Date(); y.setDate(y.getDate() - 1); return st.last === today() || st.last === dkey(y) ? st.n : 0; }
  function confetti() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var c = document.createElement('div'), C = ['#2F66F0', '#22A06B', '#F2A93B', '#8B5CF6', '#E5484D']; c.className = 'conf';
    for (var i = 0; i < 36; i++) c.innerHTML += '<i style="left:' + Math.round(Math.random() * 100) + '%;background:' + C[i % 5] + ';animation-delay:' + (Math.random() * .7).toFixed(2) + 's"></i>';
    document.body.appendChild(c); setTimeout(function () { c.remove(); }, 3400);
  }

  // ── Erfolge ──
  function tile3(n, w, big) { return '<img class="i3" src="/student/img/' + (big ? 'm_' : 't_') + n + '.webp" alt="" width="' + w + '" height="' + w + '">'; }
  function cnt() {
    if (!S.data.cnt) { var n = 0; Object.keys(S.data.srs).forEach(function (k) { n += Math.max(1, S.data.srs[k].box || 0); }); S.data.cnt = { karten: n, quiz: 0, perfekt: 0, serie: 0 }; }
    var c = S.data.cnt; c.serie = Math.max(c.serie || 0, streakN()); return c;
  }
  function sure() { return Object.keys(S.data.srs).filter(function (k) { return S.data.srs[k].box >= 3; }).length; }
  function mastered() { return (window.ST_LERNEN || []).filter(function (t) { return topicStats(t).pct === 100; }).length; }
  function protN() { return S.data.prot.filter(function (p) { return p.v !== 2 || (p.n || 0) > 0; }).length; }
  // Gruppe, Bild, Einheit, Stufen [Anzahl, Name]
  var ACH = [
    ['karten', 'Karten gelernt', '/student/img/t_lernen.webp', 'Karten', function () { return cnt().karten; }, [[10, 'Erste Schritte'], [50, 'Fleißig'], [100, 'Hunderter-Club'], [250, 'Kartenprofi'], [500, 'Lernmaschine'], [1000, 'Legende']]],
    ['sicher', 'Sicher im Kopf', '/app/img/xp.webp', 'sichere Karten', sure, [[5, 'Sitzt!'], [25, 'Gedächtnis-Ass'], [60, 'Wissensspeicher'], [115, 'Alles im Kopf']]],
    ['serie', 'Lernserie', '/app/img/fire.webp', 'Tage in Folge', function () { return cnt().serie; }, [[3, 'Warmgelaufen'], [7, 'Eine Woche'], [14, 'Zwei Wochen'], [30, 'Ein Monat'], [100, 'Unaufhaltsam']]],
    ['quiz', 'Quizrunden', '/app/img/n_tipp.webp', 'Runden', function () { return cnt().quiz; }, [[1, 'Quiz-Start'], [10, 'Quiz-Fan'], [25, 'Quiz-Meister'], [50, 'Quiz-Champion']]],
    ['perfekt', 'Perfekte Runden', '/app/img/n_jubel.webp', 'perfekte Runden', function () { return cnt().perfekt; }, [[1, 'Fehlerfrei'], [5, 'Volltreffer'], [15, 'Perfektion']]],
    ['themen', 'Themen gemeistert', '/app/img/lv20.webp?v=2', 'Themen', mastered, [[1, 'Themen-Held'], [5, 'Halbzeit'], [13, 'Examensreif']]],
    ['prot', 'Protokolle', '/student/img/t_protokolle.webp', 'Protokolle', protN, [[1, 'Erster Befund'], [5, 'Schreibtalent'], [20, 'Doku-Profi']]]
  ];
  function achAll() { var o = []; ACH.forEach(function (g) { var v = g[4](); g[5].forEach(function (x, i) { o.push({ id: g[0] + x[0], g: g, n: x[0], name: x[1], v: v, ok: v >= x[0] || !!(S.data.ach && S.data.ach[g[0] + x[0]]), tier: i }); }); }); return o; }
  var EINS = { 'Karten': 'Karte', 'sichere Karten': 'sichere Karte', 'Tage in Folge': 'Tag in Folge', 'Runden': 'Runde', 'perfekte Runden': 'perfekte Runde', 'Themen': 'Thema', 'Protokolle': 'Protokoll' };
  function unit(n, u) { return n + ' ' + (n === 1 ? EINS[u] : u); }
  function achNext() { return achAll().filter(function (x) { return !x.ok; }).sort(function (a, b) { return b.v / b.n - a.v / a.n; })[0]; }
  function badge(x, sz) { return '<span class="bdg t' + Math.min(4, x.tier) + (x.ok ? '' : ' off') + '" style="width:' + sz + 'px;height:' + sz + 'px"><img src="' + x.g[2] + '" alt=""><i>' + x.n + '</i></span>'; }
  // Neue Erfolge merken und feiern. quiet: beim ersten Start vorhandene Erfolge still übernehmen
  var achQ = [];
  function checkAch(quiet) {
    var first = !S.data.ach; if (first) S.data.ach = {}; var neu = achAll().filter(function (x) { return x.ok && !S.data.ach[x.id]; });
    if (!neu.length) return false; neu.forEach(function (x) { S.data.ach[x.id] = today(); }); save(); if (quiet || first && neu.length > 2) return false;
    achQ = achQ.concat(neu); showAch(); return true;
  }
  function showAch() {
    if (document.getElementById('achov') || !achQ.length) return; var x = achQ.shift(), o = document.createElement('div'); o.id = 'achov'; o.className = 'ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Neuer Erfolg');
    o.innerHTML = '<div class="achc">' + cloud(['vamos', 'liebe', 'jubel', 'stolz'][x.tier % 4], 160) + '<em>Neuer Erfolg</em>' + badge(Object.assign({}, x, { ok: true }), 116) + '<h2>' + esc(x.name) + '</h2><p>' + esc(unit(x.n, x.g[3])) + ' geschafft. Ich bin stolz auf dich!</p><button class="btn w">Weiter</button></div>';
    document.body.appendChild(o); confetti(); var b = o.querySelector('button'); b.focus({ preventScroll: true });
    b.addEventListener('click', function () { o.remove(); showAch(); });
  }
  // ── Fortschritt ──
  var stSpan = 7;
  function fortschrittView() {
    var xd = S.data.xpd || {}, a = act(), V = [], L = [], i, d, k, sum = 0, cards = 0, days = 0, T = window.ST_LERNEN || [], lv = level(), tier = lvTier(lv), sn = streakN();
    for (i = stSpan - 1; i >= 0; i--) { d = new Date(); d.setDate(d.getDate() - i); k = dkey(d); V.push(xd[k] || 0); L.push(stSpan === 7 ? ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()] : d.getDate() + '.'); sum += xd[k] || 0; cards += a[k] || 0; if (a[k]) days++; }
    var mx = Math.max.apply(null, V.concat(20)), A = achAll(), got = A.filter(function (x) { return x.ok; }), nx = achNext();
    var h = '<div class="f-tabs"><button data-span="7" class="' + (stSpan === 7 ? 'on' : '') + '">7 Tage</button><button data-span="30" class="' + (stSpan === 30 ? 'on' : '') + '">30 Tage</button></div>' +
      '<div class="f-two"><div class="card"><small class="mute b">Punkte gesammelt</small><div class="f-big">' + sum + ' <span>XP</span></div><div class="f-ch s' + stSpan + '" role="img" aria-label="' + sum + ' XP in ' + stSpan + ' Tagen">' + V.map(function (v, j) { return '<div class="' + (j === V.length - 1 ? 'td' : '') + '"><b>' + (v && stSpan === 7 ? v : '') + '</b><i style="height:' + (v ? Math.max(6, Math.round(v / mx * 100)) : 3) + '%"' + (v ? '' : ' class="z"') + '></i><small>' + (stSpan === 7 || j % 5 === 4 ? L[j] : '') + '</small></div>'; }).join('') + '</div></div>' +
      '<div><div class="s-kpi" style="margin-top:0"><div><img src="/student/img/t_lernen.webp" alt=""><b>' + cards + '</b><small>Karten</small></div><div><img src="' + IMG + 'fire.webp" alt=""><b>' + sn + ' Tag' + (sn === 1 ? '' : 'e') + '</b><small>Serie · Rekord ' + cnt().serie + '</small></div><div><img src="' + IMG + 'lv' + tier + '.webp?v=2" alt=""><b>Level ' + lv + '</b><small>noch ' + (100 - xp() % 100) + ' XP</small></div></div>' +
      '<div style="margin-top:16px">' + say(days >= 5 ? 'stolz' : days ? 'vamos' : 'langweilig', days ? 'An ' + days + ' von ' + stSpan + ' Tagen gelernt' : 'Los geht es!', nx ? 'Noch ' + unit(nx.n - nx.v, nx.g[3]) + ' bis „' + nx.name + '“.' : 'Du hast alle Erfolge geschafft. Wahnsinn!') + '</div></div></div>';
    h += '<div class="sec">Erfolge<span class="sp"></span><small>' + got.length + ' von ' + A.length + '</small></div>' + ACH.map(function (g) {
      var B = A.filter(function (x) { return x.g === g; }), n = B.filter(function (x) { return !x.ok; })[0];
      return '<div class="card f-ach"><div class="hd"><b>' + g[1] + '</b><small>' + (n ? n.v + ' / ' + n.n : 'Komplett') + '</small></div><div class="bs">' + B.map(function (x) { return '<div class="' + (x.ok ? 'got' : '') + '">' + badge(x, 66) + '<small>' + esc(x.name) + '</small></div>'; }).join('') + '</div><div class="bar"><i style="width:' + (n ? Math.min(100, Math.round(n.v / n.n * 100)) : 100) + '%"></i></div></div>';
    }).join('');
    h = h.replace('<div class="card f-ach">', '<div class="f-grid"><div class="card f-ach">') + '</div>';
    h += '<div class="sec">So sicher bist du</div><div class="card f-top">' + T.map(function (t) { var s = topicStats(t); return '<button data-go="thema/' + t.id + '"><span>' + esc(t.titel) + '</span><div class="bar"><i style="width:' + s.pct + '%"></i></div><b>' + s.pct + ' %</b></button>'; }).join('') + '</div>';
    h += '<div class="sec">Dein Level-Weg</div>' + lvPath(lv, tier);
    return shell('Fortschritt', h);
  }
  function lvPath(lv, tier) { return '<div class="lvl">' + LV_T.map(function (x) { return '<div class="' + (x === tier ? 'cur' : lv >= x ? '' : 'off') + '"><span><img src="' + IMG + 'lv' + x + '.webp?v=2" alt="" loading="lazy"></span>Level ' + x + '</div>'; }).join('') + '</div>'; }

  // ── Quiz mit der Wolke ──
  var quiz = null;
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function newQuiz(id) {
    var T = window.ST_LERNEN || [], src = id ? T.filter(function (t) { return t.id === id; }) : T, pool = [];
    src.forEach(function (t) { t.karten.forEach(function (c, i) { pool.push({ t: t, i: i, c: c }); }); });
    var q = shuffle(pool).slice(0, 8).map(function (x) {
      var wrong = shuffle(x.t.karten.filter(function (k, i) { return i !== x.i && k.r !== x.c.r; }).slice()).slice(0, 2).map(function (k) { return { r: k.r, ok: false }; });
      return { v: x.c.v, a: shuffle([{ r: x.c.r, ok: true }].concat(wrong)) };
    });
    quiz = { id: id || '', q: q, n: 0, ok: 0, pick: -1, run: 0 };
  }
  function quizView(id) {
    if (!quiz || quiz.id !== (id || '')) newQuiz(id);
    var back = id ? 'thema/' + id : 'lernen', Q = quiz;
    if (Q.n >= Q.q.length) {
      var p = Q.q.length ? Q.ok / Q.q.length : 0;
      return shell('Quiz', '<div class="card fin">' + cloud(p === 1 ? 'liebe' : p >= .6 ? 'vamos' : 'idee', 190) + '<h2>' + (p === 1 ? 'Perfekt!' : p >= .6 ? 'Stark gemacht!' : 'Guter Anfang!') + '</h2><p class="mute b">' + Q.ok + ' von ' + Q.q.length + ' richtig · +' + (Q.ok * 10) + ' XP</p><p class="mute" style="margin-top:8px;font-weight:600">' + (p >= .6 ? 'Weiter so, ich bin stolz auf dich.' : 'Schau dir die Karten noch einmal an, dann klappt es.') + '</p><div class="btns" style="justify-content:center"><button class="btn" data-a="quiznew">Noch eine Runde</button><button class="btn ghost" data-a="quizend" data-back="' + back + '">Fertig</button></div></div>', { back: back });
    }
    var q = Q.q[Q.n], done = Q.pick >= 0, right = done && q.a[Q.pick].ok;
    var h = '<div class="qq"><div class="qhd"><div class="bar"><i style="width:' + Math.round((Q.n + (done ? 1 : 0)) / Q.q.length * 100) + '%"></i></div><span>' + (Q.n + 1) + '/' + Q.q.length + '</span></div>' +
      '<div class="say">' + cloud(!done ? 'denken' : react(right, Q.run, Q.n), 122) + '<div class="bb">' + (done ? '<em>' + (right ? (Q.run >= 3 ? Q.run + ' in Folge!' : 'Richtig!') : 'Fast! Schau auf die grüne Antwort.') + '</em>' : '') + esc(q.v) + '</div></div>' +
      '<div class="qa">' + q.a.map(function (a, i) { return '<button data-qa="' + i + '"' + (done ? ' disabled' : '') + ' class="' + (done ? (a.ok ? 'ok' : i === Q.pick ? 'no' : 'dim') : '') + '"><i>' + (done && a.ok ? ic('check', 18, 3) : done && i === Q.pick ? ic('x', 18, 3) : 'ABC'[i]) + '</i><span>' + esc(a.r) + '</span></button>'; }).join('') + '</div>' +
      (done ? '<button class="btn w" style="margin-top:18px" data-a="quiznext">Weiter</button>' : '') + '</div>';
    return shell('Quiz', h, { back: back });
  }
  function quizPick(i) { var Q = quiz; if (!Q || Q.pick >= 0) return; Q.pick = i; var r = Q.q[Q.n].a[i].ok; if (r) { Q.ok++; Q.run++; } else Q.run = 0; gain(r ? 10 : 2); render(); }

  // ── Lernfortschritt (Leitner-System) ──
  var IV = [0, 1, 2, 4, 8, 16];
  function cardKey(topic, i) { return 't:' + topic + ':' + i; }
  function srsGet(k) { return S.data.srs[k] || null; }
  function isDue(k) { var s = srsGet(k); return !s || s.due <= today(); }
  function rate(k, q) {
    var s = srsGet(k) || { box: 0, due: today() };
    if (q === 1) s.box = 1; else if (q === 3) s.box = Math.min(5, (s.box || 0) + 1); else s.box = Math.max(1, s.box || 1);
    var d = new Date(); d.setDate(d.getDate() + (q === 1 ? 0 : q === 2 ? 1 : IV[s.box])); s.due = dkey(d);
    S.data.srs[k] = s;
    gain(q === 3 ? 10 : 5);
  }
  function topicStats(t) {
    var known = 0, due = 0;
    t.karten.forEach(function (c, i) { var s = srsGet(cardKey(t.id, i)); if (s && s.box >= 3) known++; if (isDue(cardKey(t.id, i))) due++; });
    return { known: known, total: t.karten.length, due: due, pct: Math.round(known / t.karten.length * 100) };
  }
  function deckStats(d) {
    var known = 0, due = 0;
    d.cards.forEach(function (c) { var k = 'd:' + d.id + ':' + c.id, s = srsGet(k); if (s && s.box >= 3) known++; if (isDue(k)) due++; });
    return { known: known, total: d.cards.length, due: due, pct: d.cards.length ? Math.round(known / d.cards.length * 100) : 0 };
  }
  function allDue() {
    var n = 0; (window.ST_LERNEN || []).forEach(function (t) { var s = srsGet(cardKey(t.id, 0)); /* nur begonnene Themen */ if (Object.keys(S.data.srs).some(function (k) { return k.indexOf('t:' + t.id + ':') === 0; })) n += topicStats(t).due; });
    (S.data.decks || []).forEach(function (d) { n += deckStats(d).due; });
    return n;
  }

  // ── Router ──
  function route() { var h = (location.hash || '#start').slice(1).split('/'); return { v: h[0] || 'start', a: h[1] ? decodeURIComponent(h[1]) : '', b: h[2] ? decodeURIComponent(h[2]) : '' }; }
  function go(h) { if (gast() && (h === 'anatomie' || h === 'avatar' || h.indexOf('protokoll/') === 0)) { konto(h === 'avatar' ? '' : h); return; } if (h === 'anatomie') { location.href = '/anatomie/?von=student'; return; } if (location.hash === '#' + h) render(); else location.hash = h; }
  window.addEventListener('hashchange', function () { if (S.data) { closeNoteEditor(true); render(); window.scrollTo(0, 0); } });

  var NAV = [
    ['start', 'Start', 'home'], ['lernen', 'Lernen', 'book'], ['uebungen', 'Übungen', 'dumbbell'], ['anatomie', '3D Anatomie', 'koerper'], ['wissen', 'Wissen', 'pulse'],
    ['protokolle', 'Protokolle', 'clip'], ['patienten', 'Patienten', 'users'], ['notizen', 'Notizen', 'pen'], ['fortschritt', 'Fortschritt', 'chart']
  ];
  var MOBNAV = ['start', 'lernen', 'uebungen', 'anatomie', 'wissen', 'protokolle', 'notizen'];
  function navKey(v) { return { thema: 'lernen', karten: 'lernen', stapel: 'lernen', ki: 'lernen', quiz: 'lernen', uebung: 'uebungen', patient: 'patienten', protokoll: 'protokolle', notiz: 'notizen', avatar: 'konto' }[v] || v; }

  function shell(title, body, opts) {
    opts = opts || {};
    var r = route(), cur = navKey(r.v);
    var side = '<aside class="side"><div class="brand"><img src="/icon-192.png" alt=""><div>PhysioPro<small>Student</small></div></div>' +
      NAV.map(function (n) { return '<button class="it' + (cur === n[0] ? ' on' : '') + '" data-go="' + n[0] + '">' + ic(n[2]) + n[1] + '</button>'; }).join('') +
      '<button class="it" data-a="doccheck"><img src="/student/img/doccheck.webp" alt="" width="24" height="24" style="border-radius:7px">DocCheck</button>' +
      '<div class="sp"></div>' + cloud('hallo', 96) +
      (S.plus ? '<div class="pill plus" style="align-self:flex-start;margin:0 0 10px 10px">' + ic('crown', 14, 2.2) + 'Student Plus</div>' : '<button class="btn amber sm" data-a="plus" style="margin:0 6px 10px">' + ic('crown', 16, 2.2) + 'Plus holen</button>') +
      '<button class="it' + (cur === 'konto' ? ' on' : '') + '" data-go="konto">' + ic('user') + 'Konto</button></aside>';
    var top = opts.noTop ? '' : '<div class="top">' + (opts.back ? '<button class="back" data-back="' + esc(opts.back) + '" aria-label="Zurück">' + ic('back') + '</button>' : '') +
      '<h1>' + esc(title) + '</h1>' + (opts.right || '') + (gast() ? '<button class="btn sm" data-a="anmelden">Anmelden</button>' : '') + '<button class="avb" data-go="konto" aria-label="Konto">' + avaHtml(40) + '</button></div>';
    var nav = '<nav class="nav">' + MOBNAV.map(function (k) { var n = NAV.filter(function (x) { return x[0] === k; })[0]; return '<button class="' + (cur === k || (k === 'protokolle' && cur === 'patienten') ? 'on' : '') + '" data-go="' + k + '" aria-label="' + n[1] + '">' + ic(n[2], 23) + '<span>' + n[1] + '</span></button>'; }).join('') + '</nav>';
    return '<div class="shell">' + side + '<main class="mainc">' + top + '<div class="wrap">' + body + '</div></main></div>' + nav;
  }
  function initials() { var n = (S.user && S.user.user_metadata && S.user.user_metadata.name) || (S.user && S.user.email) || '?'; return n.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0].toUpperCase(); }).join(''); }
  function firstName() { var n = (S.user && S.user.user_metadata && S.user.user_metadata.name) || ''; return n.split(' ')[0]; }

  function purgeEmpty() {
    if (!S.data) return; var r = route(), keep = r.v === 'protokoll' ? r.a : '';
    var before = S.data.prot.length;
    S.data.prot = S.data.prot.filter(function (p) { if (p.id === keep) return true; if (p.v === 2) return (p.n || 0) > 0; var f = p.f || {}; return p.nrs != null || Object.keys(f).some(function (k) { return String(f[k] || '').trim(); }); });
    if (S.data.prot.length !== before) save();
  }
  function render() {
    if (S.user && S.data) purgeEmpty();
    if (!S.booted) { if (!document.querySelector('.boot')) app.innerHTML = '<div class="boot">' + cloud('hallo', 150) + '<span>PhysioPro Student</span></div>'; return; }
    if (S.auth === 'newpw') { app.innerHTML = ''; login.show('reset'); return; }
    if (S.user) login.hide(); else if (!S.data) { S.data = loadLocal() || blank(); S.notes = []; gastFotos(); }
    var r = route(), h;
    if (gast() && /^(protokoll|avatar)$/.test(r.v)) r = { v: 'protokolle', a: '', b: '' };
    // Das eingebettete Protokoll nicht neu laden, wenn sich nur drumherum etwas ändert
    if (r.v === 'protokoll' && PF && PF.id === r.a && $('pframe')) { var ks = $('kislot'); if (ks) ks.innerHTML = kiBox(PF.id); renderSheetOnly(); return; }
    if (r.v !== 'avatar') avPick = null;
    PF = null;
    switch (r.v) {
      case 'lernen': h = lernenView(); break;
      case 'thema': h = themaView(r.a); break;
      case 'karten': h = kartenView(r.a, r.b); break;
      case 'stapel': h = stapelView(r.a); break;
      case 'ki': h = kiView(); break;
      case 'quiz': h = quizView(r.a); break;
      case 'fortschritt': checkAch(); h = fortschrittView(); break;
      case 'uebungen': h = uebungenView(); break;
      case 'wissen': h = shell('Wissen', '<div id="kbw-host" data-notr="1"></div>'); break;
      case 'patienten': h = patientenView(); break;
      case 'patient': h = patientView(r.a); break;
      case 'protokolle': h = protokolleView(); break;
      case 'protokoll': h = protokollView(r.a, r.b); break;
      case 'notizen': h = notizenView(); break;
      case 'konto': h = kontoView(); break;
      case 'avatar': h = avatarView(); break;
      default: h = startView();
    }
    if (r.v !== 'quiz') quiz = null;
    app.innerHTML = (h + sheetHtml()).replace(/<img /g, '<img decoding="sync" ');
    afterRender(r);
  }

  // ── Anmeldung (gleiches Aussehen wie bei Patienten und Physios, siehe /pp-login.js) ──
  var login = window.ppLogin({ role: 'student', sb: function () { return sb; }, onClose: function () { S.nach = ''; try { sessionStorage.removeItem('st_nach'); } catch (e) {} }, redirect: location.origin + '/student/', onOld: function () { S.auth = ''; S.user = null; sb.auth.signOut({ scope: 'local' }).catch(function () {}); }, onReset: function () { S.auth = ''; login.hide(); sb.auth.getSession().then(function (r) { if (r.data && r.data.session) enter(r.data.session.user); else render(); }); } });

  // ── Avatar (dieselben Bilder und Rahmen wie in der Patienten-App) ──
  var AV_KEYS = (function () { var r = []; ['w1', 'm1', 'w2', 'm2', 'w3', 'm3', 'w4', 'm4'].forEach(function (k) { ['', 'c', 'd', 'e', 'b'].forEach(function (x) { r.push(x + k); }); }); return r; })(), AV_FR = ['#2F66F0', '#22A06B', '#F08A24', '#8B5CF6', '#E5B52E'], avPick = null;
  function um() { return (S.user && S.user.user_metadata) || {}; }
  function myAv() { return AV_KEYS.indexOf(um().avatar) >= 0 ? um().avatar : ''; }
  function myFr() { var f = parseInt(um().aframe, 10); return f >= 0 && f < AV_FR.length ? f : 0; }
  function avaHtml(size, extra) { var a = myAv(), s = 'width:' + size + 'px;height:' + size + 'px;' + (size > 44 ? 'font-size:' + Math.round(size / 2.8) + 'px;' : ''); return a ? '<span class="ava avi" style="' + s + 'box-shadow:0 0 0 ' + (size > 60 ? 4 : 2) + 'px ' + AV_FR[myFr()] + '"><img src="/app/img/' + a + '.webp?v=3" alt=""></span>' : '<span class="ava" style="' + s + '">' + esc(initials()) + '</span>'; }
  function avatarView() {
    if (!avPick) avPick = { a: myAv() || AV_KEYS[0], f: myFr() };
    var dirty = avPick.a !== myAv() || avPick.f !== myFr();
    var h = '<div class="card" style="text-align:center;max-width:720px;margin:0 auto"><span class="ava avi" style="width:132px;height:132px;margin:6px auto 12px;box-shadow:0 0 0 6px ' + AV_FR[avPick.f] + '"><img src="/app/img/' + avPick.a + '.webp?v=3" alt=""></span><b style="font-size:1.15rem;display:block">' + esc(firstName() || 'Dein Avatar') + '</b>' +
      '<div class="sec" style="text-align:left">Avatar wählen</div><div class="avg">' + AV_KEYS.map(function (k) { return '<button type="button" data-av="' + k + '" class="' + (k === avPick.a ? 'on' : '') + '" aria-pressed="' + (k === avPick.a) + '" aria-label="Avatar"><img src="/app/img/' + k + '.webp?v=3" alt="" loading="lazy"></button>'; }).join('') + '</div>' +
      '<div class="sec" style="text-align:left">Rahmenfarbe</div><div class="avf">' + AV_FR.map(function (c, i) { return '<button type="button" data-avf="' + i + '" class="' + (i === avPick.f ? 'on' : '') + '" style="background:' + c + '" aria-label="Rahmen ' + (i + 1) + '"></button>'; }).join('') + '</div>' +
      '<button type="button" class="btn w" style="margin-top:20px" data-a="avsave"' + (dirty ? '' : ' disabled') + '>' + (dirty ? 'Avatar speichern' : 'Gespeichert') + '</button></div>';
    return shell('Avatar', h, { back: 'konto' });
  }
  function avSave(b) {
    b.disabled = true; var d = { avatar: avPick.a, aframe: avPick.f };
    sb.auth.updateUser({ data: d }).then(function (r) { if (r.error) throw r.error; S.user.user_metadata = Object.assign({}, um(), d); avPick = null; toast('Avatar gespeichert'); go('konto'); }).catch(function () { b.disabled = false; toast('Das hat nicht geklappt. Bitte später erneut versuchen.'); });
  }

  // ── Start ──
  function startView() {
    var d = S.data, due = allDue(), n = act()[today()] || 0, pct = Math.min(100, Math.round(n / GOAL * 100)), hr = new Date().getHours(), T = window.ST_LERNEN || [];
    var lastProt = d.prot.slice().sort(function (a, b) { return (b.upd || 0) - (a.upd || 0); })[0], sn = streakN(), lv = level(), tier = lvTier(lv);
    // Vorschlag: begonnenes Thema mit fälligen Karten, sonst das nächste neue
    var beg = T.filter(function (t) { return topicStats(t).due && Object.keys(d.srs).some(function (k) { return k.indexOf('t:' + t.id + ':') === 0; }); })[0], md0 = mood(pct, n, hr), nx = beg || T.filter(function (t) { return topicStats(t).known < t.karten.length; })[0] || T[0];
    var doy = Math.floor(Date.now() / 864e5), mon = new Date(), wk = ''; mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    for (var i = 0; i < 7; i++) { var x = new Date(mon); x.setDate(mon.getDate() + i); var k = dkey(x), on = act()[k] || (d.streak && d.streak.last === k); wk += '<span class="' + (on ? 'on' : '') + (k === today() ? ' td' : '') + '"><i>' + (on ? '<img src="' + IMG + 'fire.webp" alt="">' : '') + '</i>' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i] + '</span>'; }
    var h = '<div class="s-top"><span class="s-fire"><img src="' + IMG + 'fire.webp" alt="" width="28" height="33" style="object-fit:contain">' + sn + ' Tag' + (sn === 1 ? '' : 'e') + '</span><button class="top-c back" data-go="konto" aria-label="Konto" style="width:46px;height:46px;border-radius:16px;background:#fff;box-shadow:var(--sh);display:flex;align-items:center;justify-content:center">' + ic('user', 21) + '</button></div>' + (gast() ? '<div class="s-gast"><button data-a="rolle">' + ic('back', 18) + '<span>Rolle wechseln</span></button><button data-a="sprache">' + ic('globe', 18) + '<span data-notr="1">' + esc(ppLang.names[ppLang.lang]) + '</span></button><button class="an" data-a="anmelden">Anmelden</button></div>' : '') +
      '<div class="s-hi"><button class="avb big" data-go="avatar" aria-label="Avatar ändern">' + avaHtml(64) + '</button><div><h1>' + (hr < 5 ? 'Gute Nacht' : hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Hallo' : 'Guten Abend') + (firstName() ? ', ' + esc(firstName()) : '') + '</h1><p>' + (md0[1] ? esc(md0[1]) : due ? due + ' Karte' + (due === 1 ? ' wartet' : 'n warten') + ' auf dich' : 'Bereit für eine Runde Lernen?') + '</p></div></div>' +
      '<div class="s-hero"><div><small>Dein Tagesziel</small><h2>' + (pct >= 100 ? 'Geschafft!' : esc(nx ? nx.titel : 'Los geht es')) + '</h2><div class="bar"><i style="width:' + pct + '%"></i></div><p>' + Math.min(n, GOAL) + ' von ' + GOAL + ' Karten</p><button class="go" data-go="karten/t/' + (nx ? nx.id : '') + (nx && !topicStats(nx).due ? '-alle' : '') + '">' + (pct >= 100 ? 'Weiterlernen' : 'Los geht\'s') + '<i>' + ic('chev', 16, 3) + '</i></button></div>' + cloud(md0[0], 138) + '</div>' +
      '<div class="s-kpi" data-go="fortschritt" role="button" tabindex="0" style="cursor:pointer"><div><img src="' + IMG + 'xp.webp" alt=""><b>' + xp() + '</b><small>XP</small></div><div><img src="' + IMG + 'fire.webp" alt=""><b>' + sn + ' Tag' + (sn === 1 ? '' : 'e') + '</b><small>Serie</small></div><div><img src="' + IMG + 'lv' + tier + '.webp?v=2" alt=""><b>Level ' + lv + '</b><small>noch ' + (100 - xp() % 100) + ' XP</small></div></div>';
    h += '<div class="sec">Was machen wir heute?</div><button class="qz" data-go="quiz">' + cloud('front', 84) + '<span><b>Quiz mit der Wolke</b><small>8 Fragen, 3 Antworten, viele XP</small></span>' + ic('chev', 22, 2.6) + '</button><div class="s-go">' +
      [['lernen', 'Lernen', T.length + ' Themen'], ['uebungen', 'Übungen', exList().length + ' mit Anleitung'], ['protokoll', 'Neues Protokoll', 'Befund & Behandlung'], ['notizen', 'Notizen', 'Wie auf Papier'], ['patienten', 'Patienten', d.patients.length + ' zum Üben']].map(function (x) { return '<button class="g-' + x[0] + '" data-go="' + (x[0] === 'protokoll' ? 'protokoll/neu' : x[0]) + '">' + tile3(x[0], 96, true) + '<b>' + x[1] + '</b><small>' + esc(x[2]) + '</small></button>'; }).join('') +
      '<button class="g-dc" data-a="doccheck"><img class="i3 dc" src="/student/img/doccheck.webp" alt="" width="72" height="72"><b>DocCheck</b><small>Fachwissen & Login</small></button></div>' +
      '<button class="row" data-go="ki" style="margin-top:14px">' + '<img src="' + IMG + 'n_front.webp" alt="" width="52" height="40" style="object-fit:contain;flex:none"><span class="tx"><b>KI-Lernhilfe</b><small>Frag mich alles zu Anatomie und Befund</small></span>' + (S.plus ? '' : '<span class="pill lock">' + ic('lock', 12, 2.4) + 'Plus</span>') + '<span class="chev">' + ic('chev') + '</span></button>';
    var A = achAll(), got = A.filter(function (x) { return x.ok; }).sort(function (x, y) { return ((d.ach || {})[y.id] || '').localeCompare((d.ach || {})[x.id] || ''); }), an = achNext(), show = got.slice(0, 3).concat(A.filter(function (x) { return !x.ok; }).sort(function (x, y) { return y.v / y.n - x.v / x.n; })).slice(0, 4);
    h += '<div class="sec">Deine Erfolge<span class="sp"></span><button class="lnk" data-go="fortschritt" style="font-size:.88rem">Alle ' + A.length + '</button></div><button class="card s-ach" data-go="fortschritt"><span class="bs">' + show.map(function (x) { return '<span class="' + (x.ok ? 'got' : '') + '">' + badge(x, 62) + '<small>' + esc(x.name) + '</small></span>'; }).join('') + '</span>' + (an ? '<span class="nx"><span>Nächster Erfolg: <b>' + esc(an.name) + '</b></span><span>' + an.v + ' / ' + an.n + '</span></span><span class="bar" style="display:block"><i style="width:' + Math.round(an.v / an.n * 100) + '%"></i></span>' : '') + '</button>';
    h += '<div class="sec">Deine Woche</div><div class="card"><div class="s-week" style="margin:0">' + wk + '</div></div>';
    h += '<div style="margin-top:20px">' + say('idee', '', FACTS[doy % FACTS.length], 'Tipp des Tages') + '</div>';
    if (lastProt) h += '<div class="sec">Zuletzt bearbeitet</div><div class="list">' + protRow(lastProt) + '</div>';
    if (!S.plus) h += '<div style="height:20px"></div>' + plusTeaser();
    return shell('Start', h, { noTop: true });
  }
  function plusTeaser() { return '<div class="plusbox" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><div class="pill plus">' + ic('crown', 14, 2.2) + 'Student Plus</div><p class="b" style="margin-top:8px">KI-Lernhilfe, KI im Protokoll und Lernkarten von der KI</p><p class="mute small" style="margin-top:4px">' + ppGeldHtml(EUR) + ' im Monat, monatlich kündbar.</p></div><button class="btn amber" data-a="plus">Mehr erfahren</button></div>'; }

  // ── Lernen ──
  function lernenView() {
    var T = window.ST_LERNEN || [];
    var h = '<button class="qz" data-go="quiz">' + cloud('tipp', 84) + '<span><b>Quiz mit der Wolke</b><small>Gemischte Fragen aus allen Themen</small></span>' + ic('chev', 22, 2.6) + '</button><button class="row" data-go="ki" style="background:linear-gradient(135deg,#F1F5FF,#FFF7E8)"><span class="ic" style="background:#fff">' + ic('spark') + '</span><span class="tx"><b>KI-Lernhilfe fragen</b><small>Erklärungen zu jedem Thema, in deinen Worten</small></span>' + (S.plus ? '' : '<span class="pill lock">' + ic('lock', 12, 2.4) + 'Plus</span>') + '<span class="chev">' + ic('chev') + '</span></button>';
    ['Anatomie', 'Physiologie'].forEach(function (b) {
      h += '<div class="sec">' + b + '</div><div class="grid">' + T.filter(function (t) { return t.bereich === b; }).map(function (t, ti) {
        var s = topicStats(t);
        return '<button class="card topic k' + (1 + (ti + (b === 'Anatomie' ? 0 : 3)) % 6) + '" data-go="thema/' + t.id + '"><div class="hd"><span class="ic" style="width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;">' + ic(b === 'Anatomie' ? 'book' : 'heart') + '</span><b>' + esc(t.titel) + '</b></div><small class="mute" style="font-weight:600;line-height:1.4">' + esc(t.kurz) + '</small><div class="bar"><i style="width:' + s.pct + '%"></i></div><small class="mute b">' + s.known + ' von ' + s.total + ' Karten sicher</small></button>';
      }).join('') + '</div>';
    });
    var D = S.data.decks;
    h += '<div class="sec">Meine Lernkarten<span class="sp"></span><button class="btn soft sm" data-a="newdeck">' + ic('plus', 16, 2.4) + 'Neuer Stapel' + '</button></div>';
    h += D.length ? '<div class="grid">' + D.map(function (d) { var s = deckStats(d); return '<button class="card topic" data-go="stapel/' + d.id + '"><div class="hd"><span class="ic" style="width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#F0ECFB;color:#5B45B0">' + ic('cards') + '</span><b>' + esc(d.name) + '</b></div><div class="bar"><i style="width:' + s.pct + '%"></i></div><small class="mute b">' + s.total + ' Karten · ' + s.due + ' fällig</small></button>'; }).join('') + '</div>'
      : '<div class="card empty">' + cloud('tipp', 132) + 'Erstelle eigene Karteikarten für deine Prüfungen – selbst geschrieben oder von der KI aus deinem Lernstoff erstellt.</div>';
    return shell('Lernen', h);
  }
  function themaView(id) {
    var t = (window.ST_LERNEN || []).filter(function (x) { return x.id === id; })[0]; if (!t) return shell('Lernen', '<div class="empty">Thema nicht gefunden.</div>', { back: 'lernen' });
    var s = topicStats(t);
    var h = '<div class="card"><span class="pill">' + esc(t.bereich) + '</span><div class="prose" style="margin-top:12px">' + t.text.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '<div class="bar" style="margin:6px 0 8px"><i style="width:' + s.pct + '%"></i></div><small class="mute b">' + s.known + ' von ' + s.total + ' sicher · ' + s.due + ' fällig</small>' +
      '<div class="btns"><button class="btn" data-go="karten/t/' + t.id + '">' + ic('cards', 18) + 'Karten lernen</button><button class="btn ghost" data-go="quiz/' + t.id + '">' + ic('brain', 18) + 'Quiz</button><button class="btn ghost" data-go="karten/t/' + t.id + '-alle">Alle durchgehen</button>' +
      '<button class="btn ghost" data-a="kitopic" data-t="' + esc(t.titel) + '">' + ic('spark', 18) + 'KI fragen</button></div></div>';
    h += '<div class="sec">Alle Karten</div><div class="list">' + t.karten.map(function (c, i) {
      var st = srsGet(cardKey(t.id, i)), lv = st ? st.box : 0;
      return '<details class="row" style="display:block"><summary style="list-style:none;display:flex;gap:12px;align-items:center;cursor:pointer"><span class="ic" style="width:34px;height:34px;font-size:.8rem">' + (i + 1) + '</span><b style="flex:1">' + esc(c.v) + '</b><span class="pill" title="Lernstufe">' + lv + '/5</span></summary><p style="margin:10px 0 0 46px;line-height:1.5;color:#2A3655">' + esc(c.r) + '</p></details>';
    }).join('') + '</div>';
    return shell(t.titel, h, { back: 'lernen' });
  }
  // Lernsitzung
  var sess = null;
  function buildSession(kind, id) {
    var all = id && /-alle$/.test(id), tid = all ? id.replace(/-alle$/, '') : id, cards = [];
    if (kind === 't') { var t = (window.ST_LERNEN || []).filter(function (x) { return x.id === tid; })[0]; if (t) t.karten.forEach(function (c, i) { cards.push({ k: cardKey(t.id, i), v: c.v, r: c.r }); }); }
    else { var d = S.data.decks.filter(function (x) { return x.id === tid; })[0]; if (d) d.cards.forEach(function (c) { cards.push({ k: 'd:' + d.id + ':' + c.id, v: c.v, r: c.r }); }); }
    var q = all ? cards : cards.filter(function (c) { return isDue(c.k); });
    q.sort(function () { return Math.random() - .5 });
    return { kind: kind, id: id, tid: tid, q: q.slice(0, 30), n: 0, done: 0, flip: false, total: Math.min(30, q.length) };
  }
  function kartenView(kind, id) {
    if (!sess || sess.kind !== kind || sess.id !== id) sess = buildSession(kind, id);
    var back = kind === 't' ? 'thema/' + sess.tid : 'stapel/' + sess.tid;
    if (!sess.q.length) {
      return shell('Lernen', '<div class="card fin">' + cloud(sess.done ? 'stolz' : 'ruhe', 190) + '<h2>' + (sess.done ? 'Geschafft!' : 'Alles erledigt') + '</h2>' +
        (sess.done ? sess.done + ' Karten wiederholt. Ich bin stolz auf dich!' : 'Heute ist hier nichts fällig.') + '<div class="btns" style="justify-content:center"><button class="btn" data-a="sessreset" data-back="' + back + '">Zurück zum Thema</button><button class="btn ghost" data-go="karten/' + kind + '/' + sess.tid + '-alle">Trotzdem alle üben</button></div></div>', { back: back });
    }
    var c = sess.q[0], pct = Math.round(sess.done / Math.max(1, sess.total) * 100);
    var h = '<div style="max-width:620px;margin:0 auto"><div class="bar"><i style="width:' + pct + '%"></i></div><p class="mute small b" style="margin-top:6px">' + sess.done + ' / ' + sess.total + '</p></div>' +
      '<div class="flash"><div class="fc' + (sess.flip ? ' flip' : '') + '" data-a="flip"><div class="fs"><small>Frage</small>' + esc(c.v) + '<p class="mute small" style="margin-top:18px;font-weight:600">Tippen zum Umdrehen</p></div><div class="fs bk"><small>Antwort</small>' + esc(c.r) + '</div></div></div>' +
      '<div class="fbtns">' + (sess.flip ? '<button class="btn f1" data-rate="1">Nochmal</button><button class="btn f2" data-rate="2">Schwer</button><button class="btn f3" data-rate="3">Gewusst</button>' : '<button class="btn" data-a="flip">Antwort zeigen</button>') + '</div>';
    return shell(kind === 't' ? ((window.ST_LERNEN || []).filter(function (x) { return x.id === sess.tid; })[0] || {}).titel || 'Lernen' : 'Lernkarten', h, { back: back });
  }
  function rateCard(q) {
    var c = sess.q.shift(); rate(c.k, q);
    if (q === 1) sess.q.splice(Math.min(3, sess.q.length), 0, c); else sess.done++;
    sess.flip = false; render();
  }
  function stapelView(id) {
    var d = S.data.decks.filter(function (x) { return x.id === id; })[0]; if (!d) return shell('Lernen', '<div class="empty">Stapel nicht gefunden.</div>', { back: 'lernen' });
    var s = deckStats(d);
    var h = '<div class="card"><div class="bar" style="margin-bottom:8px"><i style="width:' + s.pct + '%"></i></div><small class="mute b">' + s.known + ' von ' + s.total + ' sicher · ' + s.due + ' fällig</small><div class="btns">' +
      (d.cards.length ? '<button class="btn" data-go="karten/d/' + d.id + '">' + ic('cards', 18) + 'Lernen</button>' : '') +
      '<button class="btn ghost" data-a="addcard" data-d="' + d.id + '">' + ic('plus', 18) + 'Karte</button>' +
      '<button class="btn ghost" data-a="kicards" data-d="' + d.id + '">' + ic('spark', 18) + 'KI-Karten erstellen</button>' +
      '<button class="btn ghost" data-a="renamedeck" data-d="' + d.id + '">' + ic('edit', 18) + '</button><button class="btn red" data-a="deldeck" data-d="' + d.id + '">' + ic('trash', 18) + '</button></div></div>';
    h += '<div class="sec">' + d.cards.length + ' Karten</div>' + (d.cards.length ? '<div class="list">' + d.cards.map(function (c) {
      return '<div class="row"><span class="tx"><b style="white-space:normal">' + esc(c.v) + '</b><small style="white-space:normal">' + esc(c.r) + '</small></span><button class="tb" data-a="editcard" data-d="' + d.id + '" data-c="' + c.id + '" aria-label="Bearbeiten">' + ic('edit', 18) + '</button></div>';
    }).join('') + '</div>' : '<div class="card empty">' + cloud('front', 132) + 'Noch keine Karten. Füge welche hinzu oder lass die KI aus deinem Lernstoff Karten erstellen.</div>');
    return shell(d.name, h, { back: 'lernen' });
  }
  var kiChat = [];
  function kiView() {
    var h = '<div class="card" style="max-width:760px">' + (S.plus ? '' : '<div class="msg" style="background:#FFF4E3;color:#7A4A06">Die KI-Lernhilfe gehört zu Student Plus.</div>') +
      (kiChat.length ? '' : '<div style="margin-bottom:16px">' + say(S.busy ? 'denken' : 'idee', S.busy ? 'Ich denke nach …' : 'Frag mich etwas!', S.busy ? '' : 'Ich erkläre dir Anatomie, Physiologie und Befund in einfachen Worten.') + '</div>') + '<form data-f="kiask"><label class="fld"><span>Deine Frage</span><textarea name="q" id="kiq" placeholder="z. B. Erkläre mir den Unterschied zwischen konzentrischer und exzentrischer Kontraktion mit Beispielen aus der Therapie."></textarea></label>' +
      '<button class="btn" ' + (S.busy ? 'disabled' : '') + '>' + ic('send', 18) + (S.busy ? 'Denkt nach …' : 'Fragen') + '</button></form>' +
      kiChat.slice().reverse().map(function (m) { return '<div class="kiout"><p class="b" style="margin-bottom:6px">' + esc(m.q) + '</p><div class="prose">' + md(m.a) + '</div></div>'; }).join('') +
      '<p class="mute small" style="margin-top:12px">Die KI kann Fehler machen. Prüfe wichtige Inhalte mit deinen Unterlagen.</p></div>';
    return shell('KI-Lernhilfe', h, { back: 'lernen' });
  }
  function callKi(body) {
    return sb.functions.invoke('plattform', { body: Object.assign({ action: 'student_ki' }, body) }).then(function (r) {
      var j = r.data || {};
      if (r.error && !r.data) { return r.error.context && r.error.context.json ? r.error.context.json().then(function (x) { throw new Error(x.error || 'Fehler'); }) : Promise.reject(new Error('Die KI ist gerade nicht erreichbar.')); }
      if (!j.ok) { if (j.plus === false) { S.plus = false; openPlus('ki'); } throw new Error(j.error || 'Fehler'); }
      return j;
    });
  }

  // ── Übungen ──
  var exF = { q: '', cat: '' };
  var lib = null, libMap = {}, libExtra = [];
  function nrm(n) { return String(n || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function libSet(a) { lib = Array.isArray(a) ? a : []; libMap = {}; var std = {}; (window.ST_UEBUNGEN || []).forEach(function (u) { std[nrm(u.name)] = 1; }); libExtra = []; lib.forEach(function (u) { if (!u || !u.name) return; var k = nrm(u.name); if (libMap[k]) return; libMap[k] = u; if (!std[k]) libExtra.push(u); }); }
  // Neue Fotos und Übungen aus der PhysioPro-Bibliothek kommen automatisch dazu
  function loadLib() {
    try { if (!lib) { var c = JSON.parse(localStorage.getItem('st_lib') || 'null'); if (c) libSet(c); } } catch (e) {}
    return sb.rpc('lib_uebungen').then(function (r) { if (r.error || !Array.isArray(r.data)) return; var same = JSON.stringify(lib) === JSON.stringify(r.data); libSet(r.data); try { localStorage.setItem('st_lib', JSON.stringify(r.data)); } catch (e) {} if (!same && route().v === 'uebungen' && !S.sheet) render(); }).catch(function () {});
  }
  // Fotos der Bibliothek ohne Konto
  function gastFotos() { if (lib) return; fetch('/wissen/fotos.json').then(function (r) { return r.json(); }).then(function (d) { if (lib || S.user) return; Object.keys(d.fotos).forEach(function (n) { libMap[nrm(n)] = { name: n, foto: d.basis + d.fotos[n] }; }); if (/^uebung/.test(route().v) && !S.sheet) render(); }).catch(function () {}); }
  function exList() {
    var base = (window.ST_UEBUNGEN || []).map(function (u, i) { var k = 'b' + i, e = S.data.exEdit[k]; var l = libMap[nrm(u.name)]; return Object.assign({ key: k, std: true }, u, l && l.foto ? { foto: l.foto } : {}, e || {}); })
      .concat(libExtra.map(function (u) { var k = 'l:' + nrm(u.name); return Object.assign({ key: k, std: true }, u, S.data.exEdit[k] || {}); })).filter(function (u) { return !u.hidden; });
    return S.data.myEx.map(function (u) { return Object.assign({ key: u.id, own: true }, u); }).concat(base);
  }
  window.ppStudUeb = { liste: exList, sb: sb }; // Übungstexte für die Übersetzung in pp-i18n.js
  function uebungenView() {
    var L = exList(), cats = [];
    L.forEach(function (u) { if (u.cat && cats.indexOf(u.cat) < 0) cats.push(u.cat); });
    var q = exF.q.toLowerCase(), F = L.filter(function (u) { return (!exF.cat || (exF.cat === '_own' ? u.own : u.cat === exF.cat)) && (!q || (u.name + ' ' + u.desc + ' ' + u.cat).toLowerCase().indexOf(q) >= 0); });
    var h = '<div class="srch">' + ic('search', 20) + '<input id="exq" placeholder="Übung suchen …" value="' + esc(exF.q) + '"></div>' +
      '<div class="chips"><button class="chip' + (!exF.cat ? ' on' : '') + '" data-cat="">Alle</button>' + (S.data.myEx.length ? '<button class="chip' + (exF.cat === '_own' ? ' on' : '') + '" data-cat="_own">Meine</button>' : '') + cats.map(function (c) { return '<button class="chip' + (exF.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '<div id="exlist" class="list">' + exRows(F) + '</div>';
    return shell('Übungen', h, { right: '<button class="btn sm" data-a="newex">' + ic('plus', 16, 2.4) + '<span class="hideS">Eigene Übung</span>' + '</button>' });
  }
  function exRows(F) {
    if (!F.length) return empty('frage', 'Keine Übung gefunden. Versuch ein anderes Wort.');
    return F.slice(0, 150).map(function (u) {
      return '<button class="row" data-a="ex" data-k="' + esc(u.key) + '">' + (u.foto ? '<img src="' + esc(u.foto) + '" alt="" loading="lazy" style="width:84px;height:64px;border-radius:14px;object-fit:contain;background:#fff;flex:none">' : tile3('uebungen', 60)) +
        '<span class="tx"><b>' + esc(u.name) + '</b><small>' + esc(u.cat || '') + (u.sets ? ' · ' + esc(u.sets) : '') + '</small></span>' + (u.own ? '<span class="pill">Eigene</span>' : u.std && S.data.exEdit[u.key] ? '<span class="pill">Angepasst</span>' : '') + '<span class="chev">' + ic('chev') + '</span></button>';
    }).join('') + (F.length > 150 ? '<p class="mute small" style="text-align:center">… und ' + (F.length - 150) + ' weitere. Suche genauer.</p>' : '');
  }
  function findEx(k) { return exList().filter(function (u) { return u.key === k; })[0]; }
  function exSheet(k) {
    var u = findEx(k); if (!u) return '';
    return '<h2>' + esc(u.name) + '</h2><p><span class="pill">' + esc(u.cat || 'Übung') + '</span>' + (u.own ? ' <span class="pill">Eigene</span>' : '') + '</p>' +
      (u.foto ? '<img src="' + esc(u.foto) + '" alt="" style="width:100%;border-radius:18px;margin-top:14px;max-height:60vh;object-fit:contain;background:#fff">' : '') +
      (u.sets ? '<p style="margin-top:14px"><b>Dosierung:</b> ' + esc(u.sets) + '</p>' : '') +
      '<div class="prose" style="margin-top:10px"><p>' + esc(u.desc || '') + '</p></div>' +
      (u.kontra ? '<div class="msg" style="background:#FFF4E3;color:#7A4A06;margin-top:6px"><b>Kontraindikation / Vorsicht:</b> ' + esc(u.kontra) + '</div>' : '') +
      '<div class="btns"><button class="btn ghost" data-a="editex" data-k="' + esc(u.key) + '">' + ic('edit', 18) + 'Bearbeiten' + '</button>' +
      (u.own ? '<button class="btn red" data-a="delex" data-k="' + esc(u.key) + '">' + ic('trash', 18) + 'Löschen</button>' : u.std && S.data.exEdit[u.key] ? '<button class="btn ghost" data-a="resetex" data-k="' + esc(u.key) + '">Original wiederherstellen</button>' : '') + '</div>';
  }
  function exForm(k) {
    var u = k ? findEx(k) : { name: '', cat: '', sets: '', desc: '', kontra: '' };
    var cats = []; exList().forEach(function (x) { if (x.cat && cats.indexOf(x.cat) < 0) cats.push(x.cat); });
    return '<h2>' + (k ? 'Übung bearbeiten' : 'Eigene Übung') + '</h2><form data-f="ex" data-k="' + esc(k || '') + '" style="margin-top:12px">' +
      '<label class="fld"><span>Name</span><input name="name" required value="' + esc(u.name) + '"></label>' +
      '<label class="fld"><span>Kategorie</span><input name="cat" list="exCats" value="' + esc(u.cat) + '"><datalist id="exCats">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></label>' +
      '<label class="fld"><span>Dosierung</span><input name="sets" placeholder="z. B. 3 x 12 Wdh." value="' + esc(u.sets) + '"></label>' +
      '<label class="fld"><span>Ausführung</span><textarea name="desc">' + esc(u.desc) + '</textarea></label>' +
      '<label class="fld"><span>Kontraindikation / Vorsicht</span><input name="kontra" value="' + esc(u.kontra) + '"></label>' +
      '<label class="fld"><span>Foto (optional)</span><input name="foto" type="file" accept="image/*"></label>' +
      '<button class="btn w">Speichern</button></form>';
  }
  function imgToData(file, max) {
    return new Promise(function (res, rej) {
      var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); }; im.onerror = rej; im.src = r.result; }; r.onerror = rej; r.readAsDataURL(file);
    });
  }
  function saveEx(f) {
    var k = f.getAttribute('data-k'), o = { name: f.name.value.trim(), cat: f.cat.value.trim(), sets: f.sets.value.trim(), desc: f.desc.value.trim(), kontra: f.kontra.value.trim() };
    if (!o.name) return;
    var file = f.foto.files && f.foto.files[0];
    (file ? imgToData(file, 520) : Promise.resolve(null)).then(function (foto) {
      if (foto) o.foto = foto;
      if (!k) { o.id = 'e' + uid(); S.data.myEx.unshift(o); }
      else if (/^(b\d+$|l:)/.test(k)) S.data.exEdit[k] = Object.assign({}, S.data.exEdit[k] || {}, o);
      else S.data.myEx = S.data.myEx.map(function (x) { return x.id === k ? Object.assign(x, o) : x; });
      save(); S.sheet = null; toast('Übung gespeichert'); render();
    });
  }

  // ── Patienten ──
  function segPP(k) { return '<div class="f-tabs"><button data-go="protokolle" class="' + (k === 'protokolle' ? 'on' : '') + '">Protokolle</button><button data-go="patienten" class="' + (k === 'patienten' ? 'on' : '') + '">Patienten</button></div>'; }
  function patientenView() {
    var P = S.data.patients;
    var h = '<div class="msg" style="background:#EEF3FF;color:#2A3E78;display:flex;gap:10px;align-items:flex-start">' + ic('shield', 20) + '<span>Datenschutz: Nutze Initialen oder ein Kürzel statt echter Namen. Speichere keine Daten, die eine Person eindeutig erkennbar machen.</span></div>';
    h += P.length ? '<div class="list">' + P.map(function (p) {
      var n = S.data.prot.filter(function (x) { return x.pid === p.id; }).length;
      return '<button class="row" data-go="patient/' + p.id + '"><span class="ic">' + esc((p.name || '?').slice(0, 2).toUpperCase()) + '</span><span class="tx"><b>' + esc(p.name) + (p.alter ? ', ' + esc(p.alter) + ' J.' : '') + '</b><small>' + esc(p.diagnose || 'Keine Diagnose') + ' · ' + n + ' Protokoll' + (n === 1 ? '' : 'e') + '</small></span><span class="chev">' + ic('chev') + '</span></button>';
    }).join('') + '</div>' : '<div class="card empty">' + cloud('hallo', 132) + 'Lege Übungspatienten aus deinem Praktikum oder Unterricht an und schreibe Protokolle dazu.<div class="btns" style="justify-content:center"><button class="btn" data-a="newpat">' + ic('plus', 18) + 'Patient/in anlegen</button></div></div>';
    return shell('Patienten', segPP('patienten') + h, { right: P.length ? '<button class="btn sm" data-a="newpat">' + ic('plus', 16, 2.4) + '<span class="hideS">Neu</span></button>' : '' });
  }
  function patForm(id) {
    var p = id ? S.data.patients.filter(function (x) { return x.id === id; })[0] : {}; p = p || {};
    return '<h2>' + (id ? 'Patient/in bearbeiten' : 'Neue/r Patient/in') + '</h2><form data-f="pat" data-id="' + esc(id || '') + '" style="margin-top:12px">' +
      '<label class="fld"><span>Kürzel oder Initialen</span><input name="name" required placeholder="z. B. M. K." value="' + esc(p.name || '') + '"></label>' +
      '<div class="pform"><div class="two"><label class="fld"><span>Alter</span><input name="alter" inputmode="numeric" value="' + esc(p.alter || '') + '"></label>' +
      '<label class="fld"><span>Geschlecht</span><select name="g"><option value=""></option>' + ['weiblich', 'männlich', 'divers'].map(function (g) { return '<option' + (p.g === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></label></div></div>' +
      '<label class="fld"><span>Diagnose / Verordnung</span><input name="diagnose" value="' + esc(p.diagnose || '') + '"></label>' +
      '<label class="fld"><span>Einrichtung / Praktikum</span><input name="ort" placeholder="z. B. Orthopädie, Klinik XY" value="' + esc(p.ort || '') + '"></label>' +
      '<label class="fld"><span>Notizen</span><textarea name="notiz">' + esc(p.notiz || '') + '</textarea></label>' +
      '<button class="btn w">Speichern</button>' + (id ? '<button type="button" class="btn red w" style="margin-top:10px" data-a="delpat" data-id="' + esc(id) + '">' + ic('trash', 18) + 'Patient/in löschen</button>' : '') + '</form>';
  }
  function patientView(id) {
    var p = S.data.patients.filter(function (x) { return x.id === id; })[0]; if (!p) return shell('Patienten', '<div class="empty">Nicht gefunden.</div>', { back: 'patienten' });
    var pr = S.data.prot.filter(function (x) { return x.pid === id; }).sort(function (a, b) { return (b.datum || '').localeCompare(a.datum || ''); });
    var h = '<div class="card"><div style="display:flex;gap:14px;align-items:center"><span class="ava" style="width:56px;height:56px;font-size:1.1rem">' + esc((p.name || '?').slice(0, 2).toUpperCase()) + '</span><div style="flex:1"><b style="font-size:1.15rem">' + esc(p.name) + '</b><p class="mute b small">' + [p.alter ? p.alter + ' Jahre' : '', p.g, p.ort].filter(Boolean).map(esc).join(' · ') + '</p></div><button class="btn ghost sm" data-a="editpat" data-id="' + p.id + '">' + ic('edit', 16) + 'Bearbeiten</button></div>' +
      (p.diagnose ? '<p style="margin-top:14px"><b>Diagnose:</b> ' + esc(p.diagnose) + '</p>' : '') + (p.notiz ? '<p class="mute" style="margin-top:8px;white-space:pre-wrap">' + esc(p.notiz) + '</p>' : '') + '</div>';
    h += '<div class="sec">Protokolle<span class="sp"></span><button class="btn sm" data-go="protokoll/neu/' + p.id + '">' + ic('plus', 16, 2.4) + 'Neues Protokoll</button></div>';
    h += pr.length ? '<div class="list">' + pr.map(protRow).join('') + '</div>' : empty('tipp', 'Noch kein Protokoll für diese Person.');
    return shell(p.name, h, { back: 'patienten' });
  }

  // ── Protokolle ──
  var PFIELDS = [
    ['Anamnese', [['hauptproblem', 'Hauptproblem / Grund der Behandlung'], ['schmerz', 'Schmerz: Lokalisation, Art, Verlauf (24 h)'], ['verlauf', 'Beginn und bisheriger Verlauf'], ['vorerkr', 'Vorerkrankungen, OPs'], ['medi', 'Medikamente'], ['sozial', 'Beruf, Alltag, Sport'], ['pziel', 'Ziel der Patientin / des Patienten'], ['redflags', 'Red Flags / Kontraindikationen']]],
    ['Inspektion & Palpation', [['inspektion', 'Inspektion (Haltung, Gangbild, Haut, Schwellung)'], ['palpation', 'Palpation (Tonus, Druckschmerz, Temperatur)']]],
    ['Funktionsuntersuchung', [['rom', 'Beweglichkeit aktiv / passiv (Neutral-Null-Methode)'], ['kraft', 'Muskelkraft (MFT 0–5)'], ['tests', 'Spezifische Tests und Ergebnis'], ['neuro', 'Neurologie (Sensibilität, Reflexe, Kennmuskeln)']]],
    ['Problemanalyse (ICF)', [['icf_k', 'Körperfunktion / -struktur'], ['icf_a', 'Aktivität'], ['icf_p', 'Partizipation'], ['icf_x', 'Kontextfaktoren'], ['hypothese', 'Physiotherapeutische Hypothese']]],
    ['Ziele & Behandlung', [['ziel_k', 'Kurzfristige Ziele (SMART)'], ['ziel_l', 'Langfristige Ziele'], ['massnahmen', 'Maßnahmen / Behandlungsplan'], ['durchf', 'Durchführung und Dosierung']]],
    ['Verlauf & Reflexion', [['verlaufdok', 'Verlauf / Wiederbefund'], ['reflexion', 'Reflexion: Was lief gut, was würde ich ändern?']]]
  ];
  var PTYPES = ['Befund', 'Behandlungsprotokoll', 'Verlaufsprotokoll', 'Fallbericht'];
  function protRow(p) {
    var pat = S.data.patients.filter(function (x) { return x.id === p.pid; })[0];
    return '<button class="row" data-go="protokoll/' + p.id + '">' + tile3('protokolle', 52) + '<span class="tx"><b>' + esc(p.art || 'Protokoll') + (pat ? ' – ' + esc(pat.name) : p.f && p.f.wer ? ' – ' + esc(p.f.wer) : '') + '</b><small>' + fmtD(p.datum) + (p.f && p.f.hauptproblem ? ' · ' + esc(p.f.hauptproblem) : '') + '</small></span><span class="chev">' + ic('chev') + '</span></button>';
  }
  function protokolleView() {
    var L = S.data.prot.slice().sort(function (a, b) { return (b.datum || '').localeCompare(a.datum || '') || (b.upd || 0) - (a.upd || 0); });
    var h = L.length ? '<div class="list">' + L.map(protRow).join('') + '</div>' : '<div class="card empty">' + cloud('tipp', 132) + 'Schreibe Befund- und Behandlungsprotokolle Schritt für Schritt. Mit Student Plus hilft dir die KI beim Ausformulieren und Prüfen.<div class="btns" style="justify-content:center"><button class="btn" data-go="protokoll/neu">' + ic('plus', 18) + 'Neues Protokoll</button></div></div>';
    return shell('Protokolle', segPP('protokolle') + h, { right: L.length ? '<button class="btn sm" data-go="protokoll/neu">' + ic('plus', 16, 2.4) + '<span class="hideS">Neu</span></button>' : '' });
  }
  var kiRes = null;
  // Das Protokoll ist dieselbe Seite wie in der Physio-App (eingebettet) – Änderungen dort gelten automatisch auch hier
  var PF = null, KMAP = { hauptproblem: 'p-patbericht', schmerz: 'p-lokal', verlauf: 'p-anamnese', vorerkr: 'p-nebendiag', medi: 'p-medikamente', sozial: 'p-beruf', inspektion: 'p-inspektion', palpation: 'p-palpation', rom: 'rom-notes', kraft: 'mft-notes', tests: 'p-tests', gang: 'p-ganganalyse', ziel_k: 'p-zkurz', ziel_l: 'p-zlang', massnahmen: 'p-massnahmen', durchf: 'p-heim', diagnose: 'p-diagnose' };
  function kiBox(id) {
    if (!kiRes || kiRes.id !== id) return '';
    return '<div class="kiout" style="margin:0 0 12px">' + (kiRes.busy ? '<p class="b">Die KI arbeitet …</p>' : kiRes.err ? '<p style="color:var(--red)" class="b">' + esc(kiRes.err) + '</p>' : kiRes.fields ? '<p class="b">Ausformulierter Vorschlag ist fertig.</p><p class="mute small">' + Object.keys(kiRes.fields).length + ' Felder überarbeitet. Prüfe die Texte, bevor du sie übernimmst.</p><div class="btns"><button class="btn sm" data-a="kiapply">Alle übernehmen</button><button class="btn sm ghost" data-a="kiclose">Verwerfen</button></div>' : '<div class="prose">' + md(kiRes.text) + '</div><div class="btns">' + (kiRes.task === 'ziele' ? '<button class="btn sm soft" data-a="kiziele">In Ziele übernehmen</button>' : '') + '<button class="btn sm ghost" data-a="kiclose">Schließen</button></div>') + '</div>';
  }
  function frameView(p) {
    var pats = S.data.patients;
    PF = { id: p.id, api: null };
    window.stEmbed = {
      ready: function (api) { if (!PF || PF.id !== p.id) return; PF.api = api; var pat = pats.filter(function (x) { return x.id === p.pid; })[0], u = um(); var pre = { 'p-therapeut': u.name || '' }; if (pat && !p.snap) { pre['p-vorname'] = pat.name || ''; pre['p-diagnose'] = pat.diagnose || ''; } api.load(p.snap || null, pre); if (pat && pat.g && !p.snap) api.put('p-geschlecht', pat.g); var w = $('pwait'); if (w) w.remove(); $('pframe').style.opacity = 1; },
      save: function (s, n) { p.snap = s; p.n = n; p.upd = Date.now(); if (s.f['p-datum']) p.datum = s.f['p-datum']; p.f = p.f || {}; p.f.hauptproblem = (s.diag || []).join(', ') || s.f['p-patbericht'] || ''; p.f.wer = [s.f['p-vorname'], s.f['p-nachname']].filter(Boolean).join(' '); var e = $('psaved'); if (e) e.textContent = 'Speichert …'; clearTimeout(PF && PF.t); if (PF) PF.t = setTimeout(function () { save(); if ($('psaved')) $('psaved').textContent = 'Gespeichert'; }, 500); else save(); },
      height: function (h) { var f = $('pframe'); if (f) f.style.height = h + 'px'; }, top: function () { var f = $('pframe'); if (f) window.scrollTo({ top: f.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); },
      saved: function () { save(); toast('Protokoll gespeichert'); }, toast: function (m) { toast(m); }
    };
    var h = '<div class="kibar"><b>' + ic('spark', 20) + 'KI-Unterstützung' + (S.plus ? '' : ' <span class="pill lock">' + ic('lock', 12, 2.4) + 'Plus</span>') + '</b><button class="btn sm soft" data-ki="ausformulieren">Ausformulieren</button><button class="btn sm soft" data-ki="pruefen">Prüfen</button><button class="btn sm soft" data-ki="ziele">Ziele vorschlagen</button></div><div id="kislot">' + kiBox(p.id) + '</div>' +
      '<div class="card" style="margin-bottom:14px"><div class="two pform"><label class="fld" style="margin:0"><span>Art</span><select data-pm="art">' + PTYPES.map(function (t) { return '<option' + (p.art === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label><label class="fld" style="margin:0"><span>Übungspatient/in</span><select data-pm="pid"><option value="">– ohne –</option>' + pats.map(function (x) { return '<option value="' + x.id + '"' + (p.pid === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label></div><p class="mute small" style="margin-top:10px">Bitte nur Kürzel statt echter Namen eintragen.</p></div>' +
      '<div style="position:relative;min-height:420px"><div id="pwait" class="card empty" style="position:absolute;inset:0 0 auto 0">Protokoll wird geöffnet …</div><iframe id="pframe" title="Protokoll" src="/?embed=student" style="width:100%;height:1500px;border:0;display:block;opacity:0;background:transparent"></iframe></div>' +
      '<div class="btns" style="margin:14px 0 20px"><button class="btn ghost" data-a="printframe">' + ic('print', 18) + 'Drucken / PDF</button><button class="btn red" data-a="delprot" data-id="' + p.id + '">' + ic('trash', 18) + 'Löschen</button></div>';
    return shell(p.art || 'Protokoll', h, { back: p.pid ? 'patient/' + p.pid : 'protokolle', right: '<span class="mute small b" id="psaved">Gespeichert</span>' });
  }
  function protokollView(id, pid) {
    var p;
    if (id === 'neu') { p = { id: 'p' + uid(), v: 2, art: 'Befund', datum: today(), pid: pid || '', f: {}, nrs: null, created: Date.now() }; S.data.prot.push(p); save(); history.replaceState(null, '', '#protokoll/' + p.id); kiRes = null; }
    else p = S.data.prot.filter(function (x) { return x.id === id; })[0];
    if (!p) return shell('Protokolle', '<div class="empty">Nicht gefunden.</div>', { back: 'protokolle' });
    if (p.v === 2) return frameView(p);
    var pats = S.data.patients;
    var h = '<div class="kibar"><b>' + ic('spark', 20) + 'KI-Unterstützung' + (S.plus ? '' : ' <span class="pill lock">' + ic('lock', 12, 2.4) + 'Plus</span>') + '</b>' +
      '<button class="btn sm soft" data-ki="ausformulieren">Ausformulieren</button><button class="btn sm soft" data-ki="pruefen">Prüfen</button><button class="btn sm soft" data-ki="ziele">Ziele vorschlagen</button></div>';
    if (kiRes && kiRes.id === p.id) h += '<div class="kiout" style="margin:0 0 12px">' + (kiRes.busy ? '<p class="b">Die KI arbeitet …</p>' : kiRes.err ? '<p style="color:var(--red)" class="b">' + esc(kiRes.err) + '</p>' : kiRes.fields ? '<p class="b">Ausformulierter Vorschlag ist fertig.</p><p class="mute small">' + Object.keys(kiRes.fields).length + ' Felder überarbeitet. Prüfe die Texte, bevor du sie übernimmst.</p><div class="btns"><button class="btn sm" data-a="kiapply">Alle übernehmen</button><button class="btn sm ghost" data-a="kiclose">Verwerfen</button></div>' : '<div class="prose">' + md(kiRes.text) + '</div><div class="btns">' + (kiRes.task === 'ziele' ? '<button class="btn sm soft" data-a="kiziele">In Ziele übernehmen</button>' : '') + '<button class="btn sm ghost" data-a="kiclose">Schließen</button></div>') + '</div>';
    h += '<form class="pform" data-f="prot" data-id="' + p.id + '"><div class="grp"><div class="two">' +
      '<label class="fld"><span>Art</span><select name="art">' + PTYPES.map(function (t) { return '<option' + (p.art === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
      '<label class="fld"><span>Datum</span><input type="date" name="datum" value="' + esc(p.datum || '') + '"></label>' +
      '<label class="fld"><span>Patient/in</span><select name="pid"><option value="">– ohne –</option>' + pats.map(function (x) { return '<option value="' + x.id + '"' + (p.pid === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fld"><span>Diagnose</span><input name="diag" value="' + esc((p.f && p.f.diag) || '') + '" placeholder="z. B. Z. n. VKB-Plastik re."></label></div></div>';
    PFIELDS.forEach(function (g, gi) {
      h += '<div class="grp"><h3>' + esc(g[0]) + '</h3>';
      if (gi === 0) h += '<div class="fld"><span>Schmerzintensität (NRS 0–10)</span><div class="nrs">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button type="button" data-nrs="' + n + '" class="' + (p.nrs === n ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div></div>';
      h += '<div class="two">' + g[1].map(function (f) { return '<label class="fld"><span>' + esc(f[1]) + '</span><textarea name="' + f[0] + '">' + esc((p.f && p.f[f[0]]) || '') + '</textarea></label>'; }).join('') + '</div></div>';
    });
    h += '</form><div class="btns" style="margin-bottom:20px"><button class="btn ghost" data-a="printprot" data-id="' + p.id + '">' + ic('print', 18) + 'Drucken / PDF</button><button class="btn red" data-a="delprot" data-id="' + p.id + '">' + ic('trash', 18) + 'Löschen</button></div>';
    return shell(p.art || 'Protokoll', h, { back: p.pid ? 'patient/' + p.pid : 'protokolle', right: '<span class="mute small b" id="psaved">Gespeichert</span>' });
  }
  function protFromForm(f) {
    var p = S.data.prot.filter(function (x) { return x.id === f.getAttribute('data-id'); })[0]; if (!p) return null;
    p.art = f.art.value; p.datum = f.datum.value; p.pid = f.pid.value; p.f = p.f || {}; p.f.diag = f.diag.value;
    PFIELDS.forEach(function (g) { g[1].forEach(function (x) { p.f[x[0]] = f[x[0]].value; }); });
    p.upd = Date.now(); return p;
  }
  function protKiData(p) {
    var o = { art: p.art, diagnose: p.f.diag || '', schmerz_nrs: p.nrs == null ? '' : p.nrs + '/10' };
    PFIELDS.forEach(function (g) { g[1].forEach(function (x) { if (p.f[x[0]]) o[x[0]] = p.f[x[0]]; }); });
    var pat = S.data.patients.filter(function (x) { return x.id === p.pid; })[0];
    if (pat) { o.alter = pat.alter || ''; o.geschlecht = pat.g || ''; }
    return o;
  }
  function printProt(id) {
    var p = S.data.prot.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var pat = S.data.patients.filter(function (x) { return x.id === p.pid; })[0];
    var h = '<h1>' + esc(p.art) + '</h1><div class="f"><b>Datum:</b>' + fmtD(p.datum) + '</div>' + (pat ? '<div class="f"><b>Patient/in:</b>' + esc(pat.name) + (pat.alter ? ', ' + esc(pat.alter) + ' J.' : '') + (pat.g ? ', ' + esc(pat.g) : '') + '</div>' : '') +
      (p.f.diag ? '<div class="f"><b>Diagnose:</b>' + esc(p.f.diag) + '</div>' : '') + '<div class="f"><b>Erstellt von:</b>' + esc((S.user.user_metadata && S.user.user_metadata.name) || S.user.email) + '</div>';
    PFIELDS.forEach(function (g, gi) {
      var rows = g[1].filter(function (x) { return p.f[x[0]]; }).map(function (x) { return '<div class="f"><b>' + esc(x[1]) + ':</b><br>' + esc(p.f[x[0]]) + '</div>'; });
      if (gi === 0 && p.nrs != null) rows.unshift('<div class="f"><b>Schmerz (NRS):</b>' + p.nrs + '/10</div>');
      if (rows.length) h += '<h2>' + esc(g[0]) + '</h2>' + rows.join('');
    });
    $('print').innerHTML = h; window.print();
  }

  // ── Notizen (Notizbücher mit Handschrift) ──
  var COVERS = ['#2F66F0', '#0E7C86', '#163A86', '#E0892B', '#5B45B0', '#1E9E6A', '#C2414B', '#3D4A66'];
  var PAPERS = [['liniert', 'Liniert'], ['kariert', 'Kariert'], ['punkte', 'Punkte'], ['blanko', 'Blanko']];
  function notizenView() {
    var N = S.notes.slice().sort(function (a, b) { return (b.updated_at || '').localeCompare(a.updated_at || ''); });
    var h = '<div class="g2" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))"><button class="nb new" data-a="newnb">' + ic('plus', 30, 2) + '<b>Neues Notizbuch</b></button>' +
      N.map(function (n) { return '<button class="nb" data-a="opennb" data-id="' + n.id + '" style="background:linear-gradient(160deg,' + (n.cover || COVERS[0]) + ',' + shade(n.cover || COVERS[0]) + ')"><b>' + esc(n.title) + '</b><small>' + (n.pages || []).length + ' Seite' + ((n.pages || []).length === 1 ? '' : 'n') + ' · ' + fmtD(n.updated_at) + '</small></button>'; }).join('') + '</div>';
    if (!N.length) h += '<div style="margin-top:20px">' + say('hallo', 'Dein erstes Notizbuch?', 'Schreibe mit Stift oder Finger wie auf Papier, markiere, radiere und importiere Skripte als PDF.') + '</div>';
    return shell('Notizen', h);
  }
  function shade(hex) { var n = parseInt(hex.slice(1), 16), r = Math.round((n >> 16) * .72), g = Math.round((n >> 8 & 255) * .72), b = Math.round((n & 255) * .72); return 'rgb(' + r + ',' + g + ',' + b + ')'; }
  // lokale Notizbuch-Ablage (IndexedDB)
  var idb = null;
  function db() { if (idb) return idb; idb = new Promise(function (res, rej) { var r = indexedDB.open('pp-student', 1); r.onupgradeneeded = function () { r.result.createObjectStore('notes', { keyPath: 'id' }); r.result.createObjectStore('files'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); return idb; }
  function idbAll() { return db().then(function (d) { return new Promise(function (res) { var o = [], c = d.transaction('notes').objectStore('notes').openCursor(); c.onsuccess = function () { var x = c.result; if (x) { if (x.value.uid === S.user.id) o.push(x.value); x.continue(); } else res(o); }; c.onerror = function () { res(o); }; }); }).catch(function () { return []; }); }
  function idbPut(n) { return db().then(function (d) { d.transaction('notes', 'readwrite').objectStore('notes').put(Object.assign({ uid: S.user.id }, n)); }).catch(function () {}); }
  function idbDel(id) { return db().then(function (d) { d.transaction('notes', 'readwrite').objectStore('notes').delete(id); }).catch(function () {}); }
  function fileGet(k) { return db().then(function (d) { return new Promise(function (res) { var r = d.transaction('files').objectStore('files').get(k); r.onsuccess = function () { res(r.result || null); }; r.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function filePut(k, v) { return db().then(function (d) { d.transaction('files', 'readwrite').objectStore('files').put(v, k); }).catch(function () {}); }
  var notesCloud = true;
  function loadNotes() {
    return idbAll().then(function (loc) {
      S.notes = loc;
      return sb.from('student_notes').select('*').order('updated_at', { ascending: false }).then(function (r) {
        if (r.error) { notesCloud = false; return; }
        var byId = {}; S.notes.forEach(function (n) { byId[n.id] = n; });
        (r.data || []).forEach(function (n) { n.synced = true; var l = byId[n.id]; if (!l || (n.updated_at || '') > (l.updated_at || '')) { byId[n.id] = n; idbPut(n); } else if (l && (l.updated_at || '') > (n.updated_at || '')) pushNote(l); });
        Object.keys(byId).forEach(function (id) { if (!(r.data || []).some(function (x) { return x.id === id; }) && byId[id].synced) { delete byId[id]; idbDel(id); } });
        S.notes = Object.keys(byId).map(function (k) { return byId[k]; });
        S.notes.forEach(function (n) { if (!n.synced) pushNote(n); });
      });
    }).catch(function () {});
  }
  var noteT = {};
  function saveNote(n, now) { n.updated_at = new Date().toISOString(); n.synced = false; idbPut(n); clearTimeout(noteT[n.id]); noteT[n.id] = setTimeout(function () { pushNote(n); }, now ? 0 : 1800); }
  function pushNote(n) {
    if (!notesCloud) return;
    sb.from('student_notes').upsert({ id: n.id, user_id: S.user.id, title: n.title, cover: n.cover, paper: n.paper, pages: n.pages, updated_at: n.updated_at }).then(function (r) { if (r.error) console.warn('notes', r.error.message); else { n.synced = true; idbPut(n); } });
  }
  function newId() { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })); }

  // Editor
  var PW = 1000, PH = 1414;
  var ED = null; // { nb, tool, color, width, hlColor, undo:[], redo:[], fingerDraw, zoom, canv:[] }
  var PEN_COLORS = ['#1B2340', '#2F66F0', '#D64545', '#1E9E6A', '#8A4FD8'];
  var HL_COLORS = ['#FFE14D', '#7CE0A3', '#7FC4FF', '#FF9EC4'];
  function openNoteEditor(id) {
    var nb = S.notes.filter(function (n) { return n.id === id; })[0]; if (!nb) return;
    if (!nb.pages || !nb.pages.length) nb.pages = [{ s: [] }];
    var prefs = {}; try { prefs = JSON.parse(localStorage.getItem('st_pen') || '{}'); } catch (e) {}
    ED = { nb: nb, tool: 'pen', color: prefs.color || PEN_COLORS[0], width: prefs.width || 3, hl: prefs.hl || HL_COLORS[0], undo: [], redo: [], fingerDraw: prefs.finger !== false, penSeen: false, zoom: 1 };
    var el = document.createElement('div'); el.className = 'ned'; el.id = 'ned'; document.body.appendChild(el); document.body.style.overflow = 'hidden';
    drawEditor();
  }
  function closeNoteEditor(silent) {
    var el = $('ned'); if (!el) return;
    commitText(); if (ED) saveNote(ED.nb, true);
    el.remove(); document.body.style.overflow = ''; ED = null; if (!silent) render();
  }
  function edToolbar() {
    var t = ED.tool, cols = t === 'hl' ? HL_COLORS : PEN_COLORS, cur = t === 'hl' ? ED.hl : ED.color;
    var widths = t === 'hl' ? [14, 22, 32] : [2, 3, 5];
    return '<button class="tb" data-ne="close" aria-label="Schließen">' + ic('back') + '</button><input class="ntitle" id="ntitle" value="' + esc(ED.nb.title) + '" aria-label="Titel"><span class="sep"></span>' +
      '<button class="tb' + (t === 'pen' ? ' on' : '') + '" data-ne="tool" data-v="pen" title="Stift">' + ic('pen') + '</button>' +
      '<button class="tb' + (t === 'hl' ? ' on' : '') + '" data-ne="tool" data-v="hl" title="Textmarker">' + ic('hl') + '</button>' +
      '<button class="tb' + (t === 'eraser' ? ' on' : '') + '" data-ne="tool" data-v="eraser" title="Radierer">' + ic('eraser') + '</button>' +
      '<button class="tb' + (t === 'text' ? ' on' : '') + '" data-ne="tool" data-v="text" title="Text">' + ic('text') + '</button><span class="sep"></span>' +
      (t === 'eraser' ? '' : cols.map(function (c) { return '<button class="sw' + (cur === c ? ' on' : '') + '" data-ne="color" data-v="' + c + '" style="background:' + c + '" aria-label="Farbe"></button>'; }).join('') +
        (t === 'text' ? '' : '<span class="sep"></span>' + widths.map(function (w, i) { var cw = t === 'hl' ? ED.hlw || 22 : ED.width; return '<button class="wd' + (cw === w ? ' on' : '') + '" data-ne="width" data-v="' + w + '" aria-label="Stärke"><i style="width:' + (8 + i * 6) + 'px;height:' + (2 + i * 2.5) + 'px;' + (t === 'hl' ? 'background:' + ED.hl : '') + '"></i></button>'; }).join('')) + '<span class="sep"></span>') +
      '<button class="tb" data-ne="undo" title="Rückgängig" ' + (ED.undo.length ? '' : 'disabled') + '>' + ic('undo') + '</button><button class="tb" data-ne="redo" title="Wiederholen" ' + (ED.redo.length ? '' : 'disabled') + '>' + ic('redo') + '</button><span class="sep"></span>' +
      '<button class="tb' + (ED.fingerDraw ? '' : ' on') + '" data-ne="finger" title="' + (ED.fingerDraw ? 'Finger zeichnet – tippen, damit der Finger nur scrollt' : 'Finger scrollt, nur Stift zeichnet') + '">' + ic('hand') + '</button>' +
      '<button class="tb" data-ne="paper" title="Papier">' + ic('grid') + '</button><button class="tb" data-ne="addpage" title="Seite hinzufügen">' + ic('page') + '</button>' +
      '<button class="tb" data-ne="import" title="PDF oder Bild importieren">' + ic('file') + '</button><button class="tb" data-ne="print" title="Drucken / PDF">' + ic('print') + '</button><button class="tb" data-ne="menu" title="Mehr">' + ic('edit') + '</button>' +
      '<input type="file" id="nimport" accept="application/pdf,image/*" class="hide">';
  }
  function drawEditor() {
    var el = $('ned'); if (!el || !ED) return;
    var scroll = el.querySelector('.npages') ? el.querySelector('.npages').scrollTop : 0;
    el.innerHTML = '<div class="ntb">' + edToolbar() + '</div><div class="npages" id="npages"></div><div class="zoomb"><button data-ne="zin" aria-label="Vergrößern">+</button><button data-ne="zout" aria-label="Verkleinern">−</button></div>';
    var box = $('npages'), w = Math.min(box.clientWidth - 24, 900) * ED.zoom;
    ED.canv = [];
    ED.nb.pages.forEach(function (pg, i) {
      var d = document.createElement('div'); d.className = 'npg' + (ED.fingerDraw ? '' : ' pan'); d.style.width = w + 'px'; d.style.height = (w * PH / PW) + 'px'; d.setAttribute('data-i', i);
      var bg = document.createElement('canvas'), fg = document.createElement('canvas'), n = document.createElement('span'); n.className = 'pn'; n.textContent = (i + 1) + ' / ' + ED.nb.pages.length;
      d.appendChild(bg); d.appendChild(fg); d.appendChild(n); box.appendChild(d);
      var dpr = Math.min(2.5, window.devicePixelRatio || 1);
      [bg, fg].forEach(function (c) { c.width = Math.round(w * dpr); c.height = Math.round(w * PH / PW * dpr); });
      var o = { el: d, bg: bg, fg: fg, s: w / PW * dpr, cssS: w / PW, i: i };
      ED.canv.push(o); drawPaper(o, pg); drawPage(o);
      bindPage(o);
    });
    box.scrollTop = scroll;
  }
  function drawPaper(o, pg) {
    var c = o.bg.getContext('2d'), s = o.s, W = o.bg.width, H = o.bg.height, p = pg.paper || ED.nb.paper || 'liniert';
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    if (pg.img) {
      var draw = function (src) { var im = new Image(); im.onload = function () { var r = Math.min(W / im.width, H / im.height), iw = im.width * r, ih = im.height * r; c.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); }; im.src = src; };
      if (/^data:/.test(pg.img)) draw(pg.img); else fileGet(pg.img).then(function (d) { if (d) draw(d); else sb.storage.from('student-files').download(pg.img).then(function (r) { if (r.data) { var fr = new FileReader(); fr.onload = function () { filePut(pg.img, fr.result); draw(fr.result); }; fr.readAsDataURL(r.data); } }); });
      return;
    }
    c.strokeStyle = '#D9E2F2'; c.fillStyle = '#C3CEE3'; c.lineWidth = Math.max(1, s * 1.2);
    var g = 40 * s;
    if (p === 'liniert') { for (var y = 120 * s; y < H - 40 * s; y += g * 1.2) { c.beginPath(); c.moveTo(60 * s, y); c.lineTo(W - 60 * s, y); c.stroke(); } c.strokeStyle = '#F3C4C4'; c.beginPath(); c.moveTo(110 * s, 40 * s); c.lineTo(110 * s, H - 40 * s); c.stroke(); }
    else if (p === 'kariert') { for (var x = 0; x < W; x += g) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (var y2 = 0; y2 < H; y2 += g) { c.beginPath(); c.moveTo(0, y2); c.lineTo(W, y2); c.stroke(); } }
    else if (p === 'punkte') { for (var x3 = g; x3 < W; x3 += g) for (var y3 = g; y3 < H; y3 += g) { c.beginPath(); c.arc(x3, y3, Math.max(1, 1.6 * s), 0, 6.3); c.fill(); } }
  }
  function drawPage(o) {
    var pg = ED.nb.pages[o.i], c = o.fg.getContext('2d'); c.clearRect(0, 0, o.fg.width, o.fg.height);
    (pg.s || []).forEach(function (st) { if (st.t === 'hl') drawStroke(c, st, o.s); });
    (pg.s || []).forEach(function (st) { if (st.t === 'pen') drawStroke(c, st, o.s); else if (st.t === 'txt') drawTxt(c, st, o.s); });
  }
  function drawTxt(c, st, s) { c.fillStyle = st.c; c.font = '600 ' + (st.z * s) + 'px "Plus Jakarta Sans",sans-serif'; c.textBaseline = 'top'; String(st.x_ || '').split('\n').forEach(function (l, i) { c.fillText(l, st.x * s, (st.y + i * st.z * 1.3) * s); }); }
  function drawStroke(c, st, s) {
    var p = st.p; if (!p || p.length < 3) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (st.t === 'hl') { c.save(); c.globalAlpha = .38; c.strokeStyle = st.c; c.lineWidth = st.w * s; c.beginPath(); c.moveTo(p[0] * s, p[1] * s); for (var i = 3; i < p.length; i += 3) c.lineTo(p[i] * s, p[i + 1] * s); c.stroke(); c.restore(); return; }
    c.strokeStyle = st.c; c.fillStyle = st.c;
    if (p.length === 3) { c.beginPath(); c.arc(p[0] * s, p[1] * s, st.w * s * .6, 0, 6.3); c.fill(); return; }
    for (var j = 3; j < p.length; j += 3) {
      var x0 = p[j - 3], y0 = p[j - 2], x1 = p[j], y1 = p[j + 1], pr = (p[j - 1] + p[j + 2]) / 2 / 100;
      c.lineWidth = Math.max(.6, st.w * (st.pr ? (.35 + pr * 1.1) : 1)) * s;
      c.beginPath();
      if (j >= 6) { var mx0 = (p[j - 6] + x0) / 2, my0 = (p[j - 5] + y0) / 2, mx1 = (x0 + x1) / 2, my1 = (y0 + y1) / 2; c.moveTo(mx0 * s, my0 * s); c.quadraticCurveTo(x0 * s, y0 * s, mx1 * s, my1 * s); }
      else { c.moveTo(x0 * s, y0 * s); c.lineTo((x0 + x1) / 2 * s, (y0 + y1) / 2 * s); }
      c.stroke();
    }
  }
  var cur = null, txtEd = null, TOUCH = {}, panning = false;
  function bindPage(o) {
    var el = o.el;
    function pos(e) { var r = el.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / o.cssS), Math.round((e.clientY - r.top) / o.cssS)]; }
    el.addEventListener('pointerdown', function (e) {
      if (!ED) return;
      if (e.pointerType === 'pen' && !ED.penSeen) { ED.penSeen = true; if (ED.fingerDraw) { ED.fingerDraw = false; prefsSave(); document.querySelectorAll('.npg').forEach(function (x) { x.classList.add('pan'); }); var b = document.querySelector('[data-ne="finger"]'); if (b) b.classList.add('on'); } }
      if (e.pointerType === 'touch' && !ED.fingerDraw) return;
      if (e.button > 0) return;
      e.preventDefault();
      if (e.pointerType === 'touch') {
        TOUCH[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (Object.keys(TOUCH).length >= 2) { if (cur && cur.o === o && !cur.er) { cur = null; drawPage(o); } panning = true; return; }
      }
      var pt = pos(e);
      if (ED.tool === 'text') { startText(o, pt); return; }
      commitText();
      el.setPointerCapture(e.pointerId);
      var pg = ED.nb.pages[o.i];
      if (ED.tool === 'eraser') { cur = { o: o, er: true, removed: [] }; erase(o, pt); return; }
      var pr = e.pointerType === 'pen' && e.pressure > 0;
      cur = { o: o, st: { t: ED.tool, c: ED.tool === 'hl' ? ED.hl : ED.color, w: ED.tool === 'hl' ? (ED.hlw || 22) : ED.width, pr: pr, p: [pt[0], pt[1], Math.round((pr ? e.pressure : .5) * 100)] } };
    });
    el.addEventListener('pointermove', function (e) {
      if (panning && TOUCH[e.pointerId]) {
        var t = TOUCH[e.pointerId], box = $('npages'); e.preventDefault();
        if (box) { box.scrollTop -= (e.clientY - t.y) / Object.keys(TOUCH).length; box.scrollLeft -= (e.clientX - t.x) / Object.keys(TOUCH).length; }
        t.x = e.clientX; t.y = e.clientY; return;
      }
      if (!cur || cur.o !== o) return;
      e.preventDefault();
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (!evs.length) evs = [e];
      evs.forEach(function (ev) {
        var pt = pos(ev);
        if (cur.er) { erase(o, pt); return; }
        var p = cur.st.p, lx = p[p.length - 3], ly = p[p.length - 2];
        if (Math.abs(pt[0] - lx) + Math.abs(pt[1] - ly) < 2) return;
        p.push(pt[0], pt[1], Math.round((cur.st.pr ? ev.pressure : .5) * 100));
      });
      if (!cur.er) liveDraw(o, cur.st);
    });
    function end(e) {
      if (e && TOUCH[e.pointerId]) { delete TOUCH[e.pointerId]; if (!Object.keys(TOUCH).length) panning = false; if (panning) return; }
      if (!cur || cur.o !== o) return;
      var pg = ED.nb.pages[o.i]; pg.s = pg.s || [];
      if (cur.er) { if (cur.removed.length) { ED.undo.push({ k: 'del', i: o.i, items: cur.removed }); ED.redo = []; saveNote(ED.nb); } }
      else { if (cur.st.t === 'hl' && cur.st.p.length > 6) straightenHl(cur.st); pg.s.push(cur.st); ED.undo.push({ k: 'add', i: o.i, st: cur.st }); ED.redo = []; saveNote(ED.nb); }
      cur = null; drawPage(o); refreshUndo();
    }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function straightenHl(st) {
    // Textmarker gerade ziehen, wenn die Linie fast waagerecht ist (wie beim Markieren von Text)
    var p = st.p, x0 = p[0], y0 = p[1], x1 = p[p.length - 3], y1 = p[p.length - 2];
    if (Math.abs(x1 - x0) > 60 && Math.abs(y1 - y0) < 26) { var maxd = 0; for (var i = 0; i < p.length; i += 3) maxd = Math.max(maxd, Math.abs(p[i + 1] - (y0 + (y1 - y0) * (p[i] - x0) / (x1 - x0)))); if (maxd < 22) { var ym = Math.round((y0 + y1) / 2); st.p = [x0, ym, 50, x1, ym, 50]; } }
  }
  function liveDraw(o, st) { drawPage(o); var c = o.fg.getContext('2d'); drawStroke(c, st, o.s); }
  function erase(o, pt) {
    var pg = ED.nb.pages[o.i], r = 14, changed = false;
    pg.s = (pg.s || []).filter(function (st, idx) {
      var hit = false;
      if (st.t === 'txt') { var lines = String(st.x_ || '').split('\n'), wmax = Math.max.apply(null, lines.map(function (l) { return l.length; })) * st.z * .55; hit = pt[0] >= st.x - r && pt[0] <= st.x + wmax + r && pt[1] >= st.y - r && pt[1] <= st.y + lines.length * st.z * 1.3 + r; }
      else for (var i = 0; i < st.p.length; i += 3) { if (Math.abs(st.p[i] - pt[0]) < r + st.w / 2 && Math.abs(st.p[i + 1] - pt[1]) < r + st.w / 2) { hit = true; break; } if (i + 3 < st.p.length && segDist(pt, st.p[i], st.p[i + 1], st.p[i + 3], st.p[i + 4]) < r + st.w / 2) { hit = true; break; } }
      if (hit) { cur.removed.push({ st: st }); changed = true; }
      return !hit;
    });
    if (changed) drawPage(o);
  }
  function segDist(p, x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / l)) : 0; return Math.hypot(p[0] - (x1 + t * dx), p[1] - (y1 + t * dy)); }
  function startText(o, pt) {
    commitText();
    var ta = document.createElement('textarea'); ta.className = 'ntxt'; var z = 26;
    ta.style.left = pt[0] * o.cssS + 'px'; ta.style.top = pt[1] * o.cssS + 'px'; ta.style.fontSize = z * o.cssS + 'px'; ta.style.color = ED.color; ta.rows = 2;
    o.el.appendChild(ta); ta.focus(); setTimeout(function () { ta.focus(); }, 30);
    txtEd = { o: o, ta: ta, x: pt[0], y: pt[1], z: z };
    ta.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  }
  function commitText() {
    if (!txtEd || !ED) { txtEd = null; return; }
    var t = txtEd; txtEd = null; var v = t.ta.value.trim(); t.ta.remove();
    if (!v) return;
    var st = { t: 'txt', c: ED.color, x: t.x, y: t.y, z: t.z, x_: v, p: [] }, pg = ED.nb.pages[t.o.i]; pg.s = pg.s || []; pg.s.push(st);
    ED.undo.push({ k: 'add', i: t.o.i, st: st }); ED.redo = []; saveNote(ED.nb); drawPage(t.o); refreshUndo();
  }
  function refreshUndo() { var u = document.querySelector('[data-ne="undo"]'), r = document.querySelector('[data-ne="redo"]'); if (u) u.disabled = !ED.undo.length; if (r) r.disabled = !ED.redo.length; }
  function undoRedo(isUndo) {
    var a = (isUndo ? ED.undo : ED.redo).pop(); if (!a) return;
    var pg = ED.nb.pages[a.i]; if (!pg) return; pg.s = pg.s || [];
    var doRemove = (a.k === 'add') === isUndo;
    if (a.k === 'add') { if (doRemove) pg.s = pg.s.filter(function (x) { return x !== a.st; }); else pg.s.push(a.st); }
    else { if (doRemove) { var rm = a.items.map(function (x) { return x.st; }); pg.s = pg.s.filter(function (x) { return rm.indexOf(x) < 0; }); } else a.items.forEach(function (x) { pg.s.push(x.st); }); }
    (isUndo ? ED.redo : ED.undo).push(a);
    saveNote(ED.nb); var o = ED.canv[a.i]; if (o) drawPage(o); refreshUndo();
  }
  function prefsSave() { try { localStorage.setItem('st_pen', JSON.stringify({ color: ED.color, width: ED.width, hl: ED.hl, finger: ED.fingerDraw })); } catch (e) {} }
  function importFile(file) {
    if (!file || !ED) return;
    toast('Wird importiert …');
    var nb = ED.nb;
    var addImg = function (dataUrl) {
      var key = S.user.id + '/' + nb.id + '/' + uid() + '.jpg';
      return fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (blob) {
        return sb.storage.from('student-files').upload(key, blob, { contentType: 'image/jpeg', upsert: true }).then(function (r) {
          if (r.error) return { s: [], img: dataUrl };
          filePut(key, dataUrl); return { s: [], img: key };
        });
      }).catch(function () { return { s: [], img: dataUrl }; });
    };
    var pages = [];
    var pr;
    if (/pdf$/i.test(file.type) || /\.pdf$/i.test(file.name)) {
      pr = loadPdfJs().then(function (pdfjs) {
        return file.arrayBuffer().then(function (buf) { return pdfjs.getDocument({ data: buf }).promise; }).then(function (doc) {
          var n = Math.min(doc.numPages, 60), chain = Promise.resolve();
          for (var i = 1; i <= n; i++) (function (i) { chain = chain.then(function () { return doc.getPage(i).then(function (page) { var vp = page.getViewport({ scale: 1 }), sc = 1400 / Math.max(vp.width, vp.height), v2 = page.getViewport({ scale: sc }), c = document.createElement('canvas'); c.width = v2.width; c.height = v2.height; return page.render({ canvasContext: c.getContext('2d'), viewport: v2 }).promise.then(function () { return addImg(c.toDataURL('image/jpeg', .82)).then(function (pg) { pages.push(pg); }); }); }); }); })(i);
          return chain.then(function () { if (doc.numPages > 60) toast('Die ersten 60 Seiten wurden importiert.'); });
        });
      });
    } else pr = imgToData(file, 1600).then(addImg).then(function (pg) { pages.push(pg); });
    pr.then(function () {
      if (!pages.length) return;
      var only = nb.pages.length === 1 && !(nb.pages[0].s || []).length && !nb.pages[0].img;
      nb.pages = only ? pages : nb.pages.concat(pages);
      saveNote(nb); drawEditor(); toast(pages.length + ' Seite' + (pages.length === 1 ? '' : 'n') + ' importiert');
    }).catch(function (e) { console.error(e); toast('Import fehlgeschlagen.'); });
  }
  var pdfjsP = null;
  function loadPdfJs() {
    if (pdfjsP) return pdfjsP;
    pdfjsP = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
      s.onload = function () { var p = window.pdfjsLib; p.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; res(p); };
      s.onerror = rej; document.head.appendChild(s);
    });
    return pdfjsP;
  }
  function printNotebook() {
    if (!ED) return;
    var out = [], chain = Promise.resolve();
    ED.nb.pages.forEach(function (pg, i) {
      chain = chain.then(function () {
        var c = document.createElement('canvas'); c.width = PW * 1.4; c.height = PH * 1.4; var o = { bg: c, fg: c, s: 1.4, i: i };
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        var bgP = pg.img ? (/^data:/.test(pg.img) ? Promise.resolve(pg.img) : fileGet(pg.img)) : Promise.resolve(null);
        return bgP.then(function (src) {
          return new Promise(function (res) {
            if (!src) { drawPaper({ bg: c, s: 1.4 }, pg); return res(); }
            var im = new Image(); im.onload = function () { var r = Math.min(c.width / im.width, c.height / im.height), iw = im.width * r, ih = im.height * r; ctx.drawImage(im, (c.width - iw) / 2, (c.height - ih) / 2, iw, ih); res(); }; im.onerror = res; im.src = src;
          });
        }).then(function () { (pg.s || []).forEach(function (st) { if (st.t === 'hl') drawStroke(ctx, st, 1.4); }); (pg.s || []).forEach(function (st) { if (st.t === 'pen') drawStroke(ctx, st, 1.4); else if (st.t === 'txt') drawTxt(ctx, st, 1.4); }); out.push(c.toDataURL('image/jpeg', .9)); });
      });
    });
    chain.then(function () { $('print').innerHTML = out.map(function (d) { return '<div class="pg"><img src="' + d + '" alt=""></div>'; }).join(''); setTimeout(function () { window.print(); }, 300); });
  }
  function nbMenuSheet() {
    var nb = ED.nb;
    return '<h2>Notizbuch</h2><form data-f="nbmeta" style="margin-top:12px"><label class="fld"><span>Titel</span><input name="t" value="' + esc(nb.title) + '"></label>' +
      '<div class="fld"><span>Farbe</span><div style="display:flex;gap:8px;flex-wrap:wrap">' + COVERS.map(function (c) { return '<label style="cursor:pointer"><input type="radio" name="c" value="' + c + '" ' + (nb.cover === c ? 'checked' : '') + ' class="hide"><span class="sw' + (nb.cover === c ? ' on' : '') + '" style="display:block;width:34px;height:34px;background:' + c + '"></span></label>'; }).join('') + '</div></div>' +
      '<button class="btn w">Speichern</button></form>' +
      '<div class="btns"><button class="btn ghost" data-a="delpage">' + ic('trash', 18) + 'Aktuelle Seite löschen</button><button class="btn red" data-a="delnb">' + ic('trash', 18) + 'Notizbuch löschen</button></div>';
  }
  function paperSheet() {
    return '<h2>Papier</h2><p class="mute b small">Gilt für alle Seiten dieses Notizbuchs (außer importierten Seiten).</p><div class="g2" style="margin-top:14px;grid-template-columns:repeat(2,1fr)">' +
      PAPERS.map(function (p) { return '<button class="btn ' + (ED.nb.paper === p[0] ? '' : 'ghost') + '" data-a="setpaper" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>';
  }
  function visiblePage() { var box = $('npages'); if (!box || !ED) return 0; var mid = box.scrollTop + box.clientHeight / 2, best = 0; ED.canv.forEach(function (o) { if (o.el.offsetTop < mid) best = o.i; }); return best; }
  function onEditorClick(e) {
    var b = e.target.closest('[data-ne]'); if (!b || !ED) return;
    var a = b.getAttribute('data-ne'), v = b.getAttribute('data-v');
    if (a === 'close') { closeNoteEditor(); return; }
    if (a === 'tool') { commitText(); ED.tool = v; }
    else if (a === 'color') { if (ED.tool === 'hl') ED.hl = v; else ED.color = v; prefsSave(); }
    else if (a === 'width') { if (ED.tool === 'hl') ED.hlw = +v; else ED.width = +v; prefsSave(); }
    else if (a === 'undo') { undoRedo(true); return; }
    else if (a === 'redo') { undoRedo(false); return; }
    else if (a === 'finger') { ED.fingerDraw = !ED.fingerDraw; prefsSave(); toast(ED.fingerDraw ? 'Finger zeichnet' : 'Finger scrollt – nur der Stift zeichnet'); drawEditor(); return; }
    else if (a === 'addpage') { var at = visiblePage() + 1; ED.nb.pages.splice(at, 0, { s: [] }); saveNote(ED.nb); drawEditor(); var o = ED.canv[at]; if (o) $('npages').scrollTop = o.el.offsetTop - 20; return; }
    else if (a === 'paper') { S.sheet = { k: 'paper' }; render(); return; }
    else if (a === 'menu') { S.sheet = { k: 'nbmenu' }; render(); return; }
    else if (a === 'import') { $('nimport').click(); return; }
    else if (a === 'print') { printNotebook(); return; }
    else if (a === 'zin' || a === 'zout') { ED.zoom = Math.max(.6, Math.min(2.4, ED.zoom * (a === 'zin' ? 1.2 : 1 / 1.2))); drawEditor(); return; }
    var tb = document.querySelector('.ntb'); if (tb) { var sl = tb.scrollLeft; tb.innerHTML = edToolbar(); tb.scrollLeft = sl; }
  }
  document.addEventListener('click', function (e) { if ($('ned') && $('ned').contains(e.target)) onEditorClick(e); });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'nimport') { importFile(e.target.files[0]); e.target.value = ''; }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'ntitle' && ED) { ED.nb.title = e.target.value || 'Notizbuch'; saveNote(ED.nb); } });
  document.addEventListener('keydown', function (e) {
    if (!ED || txtEd) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoRedo(!e.shiftKey); }
  });
  var rzT = null; window.addEventListener('resize', function () { if (!ED) return; clearTimeout(rzT); rzT = setTimeout(drawEditor, 200); });

  // ── Konto ──
  function kontoView() {
    if (gast()) return shell('Konto', say('hallo', 'Du siehst dich ohne Konto um.', 'Mit einem kostenlosen Konto schreibst du Notizen und Protokolle, legst eigene Karten an und öffnest die 3D Anatomie. Nur die KI kostet extra.') +
      '<div class="btns" style="margin-top:16px"><button class="btn" data-a="konto">Konto erstellen</button><button class="btn ghost" data-a="anmelden">Anmelden</button></div><div class="sec">Mehr</div><div class="list">' +
      '<button class="row" data-a="sprache"><span class="ic" style="width:52px;height:52px">' + ic('globe', 24) + '</span><span class="tx"><b>Sprache</b><small data-notr="1">' + esc(ppLang.names[ppLang.lang]) + '</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<a class="row" href="/datenschutz/#student" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">' + tile3('datenschutz', 52) + '<span class="tx"><b>Datenschutz</b><small>Gespeichert in der EU, nur für dich sichtbar, kein Verkauf</small></span><span class="chev">' + ic('chev') + '</span></a>' +
      '<button class="row" data-a="rolle">' + tile3('rolle', 52) + '<span class="tx"><b>Rolle wechseln</b><small>Zur Auswahl Patient/in, Physio, Student/in</small></span><span class="chev">' + ic('chev') + '</span></button></div>');
    var u = S.user, pi = S.plusInfo || {};
    var h = '<div class="card" style="display:flex;gap:16px;align-items:center"><button class="avb big" data-go="avatar" aria-label="Avatar ändern">' + avaHtml(66) + '</button><div style="flex:1;min-width:0"><b style="font-size:1.1rem">' + esc((u.user_metadata && u.user_metadata.name) || 'Student/in') + '</b><p class="mute b small" style="overflow:hidden;text-overflow:ellipsis">' + esc(u.email) + '</p>' + (u.user_metadata && u.user_metadata.schule ? '<p class="mute small">' + esc(u.user_metadata.schule) + '</p>' : '') + '</div></div>';
    h += '<div class="list" style="margin-top:14px"><button class="row" data-go="fortschritt"><img class="i3" src="' + IMG + 'lv' + lvTier(level()) + '.webp?v=2" alt="" width="52" height="52"><span class="tx"><b>Fortschritt und Erfolge</b><small>Level ' + level() + ' · ' + achAll().filter(function (x) { return x.ok; }).length + ' Erfolge</small></span><span class="chev">' + ic('chev') + '</span></button></div><div class="sec">Mitgliedschaft</div>';
    if (S.plus) h += '<div class="plusbox"><div class="pill plus">' + ic('crown', 14, 2.2) + 'Student Plus aktiv</div><p class="b" style="margin-top:10px">' + (pi.source === 'paid' ? (pi.cancel_at_end ? 'Gekündigt – aktiv bis ' : 'Verlängert sich am ') + fmtD(pi.until) : 'Freigeschaltet') + '</p>' + (pi.source === 'paid' ? '<div class="btns"><button class="btn ghost" data-a="portal">Abo verwalten</button></div>' : '') + '</div>';
    else h += plusTeaser() + (pi.had_sub ? '<div class="btns"><button class="btn ghost sm" data-a="portal">Rechnungen und früheres Abo</button></div>' : '');
    h += '<div class="sec">Mehr</div><div class="list">' +
      '<button class="row" data-a="sprache"><span class="ic" style="width:52px;height:52px">' + ic('globe', 24) + '</span><span class="tx"><b>Sprache</b><small data-notr="1">' + esc(ppLang.names[ppLang.lang]) + '</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-go="avatar">' + tile3('avatar', 52) + '<span class="tx"><b>Avatar</b><small>Bild und Rahmenfarbe wählen</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<a class="row" href="/datenschutz/#student" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">' + tile3('datenschutz', 52) + '<span class="tx"><b>Datenschutz</b><small>Gespeichert in der EU, nur für dich sichtbar, kein Verkauf</small></span><span class="chev">' + ic('chev') + '</span></a>' +
      '<button class="row" data-a="doccheck"><img class="i3" src="/student/img/doccheck.webp" alt="" width="52" height="52"><span class="tx"><b>DocCheck</b><small>Login und Fachwissen für Gesundheitsberufe</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-go="protokolle">' + tile3('protokolle', 52) + '<span class="tx"><b>Alle Protokolle</b><small>' + S.data.prot.length + ' gespeichert</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-a="rolle">' + tile3('rolle', 52) + '<span class="tx"><b>Rolle wechseln</b><small>Zur Auswahl Patient/in, Physio, Student/in</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-a="logout">' + tile3('abmelden', 52) + '<span class="tx"><b>Abmelden</b></span></button>' +
      '<button class="row" data-a="delacc">' + tile3('loeschen', 52) + '<span class="tx"><b>Konto löschen</b><small>Alle Lerndaten endgültig entfernen</small></span></button></div>' +
      '<p class="mute small" style="margin-top:18px;line-height:1.5">Deine Lerndaten liegen verschlüsselt in einem Rechenzentrum in der EU (Irland). Nur du siehst sie, sie werden nicht verkauft und nicht für Werbung genutzt. Lerninhalte ersetzen nicht den Unterricht; Normwerte sind Richtwerte. <a href="/impressum/" target="_blank" rel="noopener">Impressum</a></p>';
    return shell('Konto', h);
  }

  // ── Plus ──
  function openPlus(what) { S.sheet = { k: 'plus', what: what }; render(); }
  function plusSheet() {
    return '<h2>Student Plus</h2>' + '<p class="mute b">Mehr Unterstützung für deine Ausbildung.</p>' +
      '<div class="plusbox" style="margin-top:14px"><div class="price">' + ppGeldHtml(EUR) + ' <small>pro Monat</small></div>' + (ppGeldNote('x') ? '<p class="mute small">' + ppGeldNote('5,99 €') + '</p>' : '') + '<ul>' +
      ['KI-Lernhilfe: Fragen zu jedem Thema stellen', 'KI im Protokoll: ausformulieren, prüfen, SMART-Ziele vorschlagen', 'KI erstellt Lernkarten aus deinem Lernstoff'].map(function (x) { return '<li>' + ic('check', 18, 2.6) + x + '</li>'; }).join('') +
      '</ul><button class="btn amber w" data-a="checkout" ' + (S.busy ? 'disabled' : '') + '>' + (S.busy ? 'Einen Moment …' : 'Jetzt Plus holen') + '</button><p class="mute small" style="margin-top:10px;text-align:center">Monatlich kündbar. Bezahlung sicher über Stripe.</p></div>' +
      '<p class="mute small" style="margin-top:12px">Alles andere ist mit Konto kostenlos.</p>';
  }
  function checkout(kind) {
    S.busy = true; render();
    sb.functions.invoke('plattform', { body: { action: kind === 'portal' ? 'student_portal' : 'student_checkout' } }).then(function (r) {
      var j = r.data || {}; if (j.url) { location.href = j.url; return; }
      S.busy = false; toast(j.error || 'Das hat nicht geklappt. Bitte später erneut versuchen.'); render();
    }).catch(function () { S.busy = false; toast('Keine Verbindung.'); render(); });
  }

  // ── Sheets ──
  function sheetHtml() {
    if (!S.sheet) return '';
    var k = S.sheet.k, h = '';
    if (k === 'plus') h = plusSheet();
    else if (k === 'ex') h = exSheet(S.sheet.id);
    else if (k === 'exform') h = exForm(S.sheet.id);
    else if (k === 'pat') h = patForm(S.sheet.id);
    else if (k === 'deck') h = '<h2>' + (S.sheet.id ? 'Stapel umbenennen' : 'Neuer Stapel') + '</h2><form data-f="deck" data-id="' + esc(S.sheet.id || '') + '" style="margin-top:12px"><label class="fld"><span>Name</span><input name="n" required placeholder="z. B. Muskeln Unterschenkel" value="' + esc(S.sheet.id ? (S.data.decks.filter(function (d) { return d.id === S.sheet.id; })[0] || {}).name : '') + '"></label><button class="btn w">Speichern</button></form>';
    else if (k === 'card') { var d = S.data.decks.filter(function (x) { return x.id === S.sheet.d; })[0], c = S.sheet.c && d ? d.cards.filter(function (x) { return x.id === S.sheet.c; })[0] : null; h = '<h2>' + (c ? 'Karte bearbeiten' : 'Neue Karte') + '</h2><form data-f="card" style="margin-top:12px"><label class="fld"><span>Vorderseite (Frage)</span><textarea name="v" required>' + esc(c ? c.v : '') + '</textarea></label><label class="fld"><span>Rückseite (Antwort)</span><textarea name="r" required>' + esc(c ? c.r : '') + '</textarea></label><button class="btn w">Speichern</button>' + (c ? '<button type="button" class="btn red w" style="margin-top:10px" data-a="delcard">Karte löschen</button>' : '') + '</form>'; }
    else if (k === 'kicards') h = '<h2>KI-Karten erstellen</h2><p class="mute b small">Füge deinen Lernstoff ein oder nenne ein Thema.</p><form data-f="kicards" style="margin-top:12px"><label class="fld"><span>Thema oder Text</span><textarea name="t" required style="min-height:140px" placeholder="z. B. Muskeln der Rotatorenmanschette mit Ursprung, Ansatz, Funktion und Innervation">' + esc(S.sheet.t || '') + '</textarea></label><label class="fld"><span>Anzahl</span><select name="n"><option>5</option><option selected>10</option><option>15</option><option>20</option></select></label><button class="btn w" ' + (S.busy ? 'disabled' : '') + '>' + ic('spark', 18) + (S.busy ? 'Wird erstellt …' : 'Karten erstellen') + '</button></form>' +
      (S.sheet.res ? '<div class="sec">' + S.sheet.res.length + ' Vorschläge</div><div class="list">' + S.sheet.res.map(function (c, i) { return '<label class="row" style="cursor:pointer"><input type="checkbox" data-kc="' + i + '" checked style="width:20px;height:20px"><span class="tx"><b style="white-space:normal">' + esc(c.v) + '</b><small style="white-space:normal">' + esc(c.r) + '</small></span></label>'; }).join('') + '</div><button class="btn w" style="margin-top:12px" data-a="kicardsadd">Ausgewählte hinzufügen</button>' : '');
    else if (k === 'paper') h = paperSheet();
    else if (k === 'nbmenu') h = nbMenuSheet();
    else if (k === 'newnb') h = '<h2>Neues Notizbuch</h2><form data-f="newnb" style="margin-top:12px"><label class="fld"><span>Titel</span><input name="t" required value="Notizbuch" ></label><div class="fld"><span>Papier</span><select name="p">' + PAPERS.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join('') + '</select></div><div class="fld"><span>Farbe</span><div style="display:flex;gap:8px;flex-wrap:wrap">' + COVERS.map(function (c, i) { return '<label style="cursor:pointer"><input type="radio" name="c" value="' + c + '" ' + (i === 0 ? 'checked' : '') + ' class="hide"><span class="sw' + (i === 0 ? ' on' : '') + '" style="display:block;width:34px;height:34px;background:' + c + '"></span></label>'; }).join('') + '</div></div><button class="btn w">Erstellen</button></form>';
    return '<div class="ov" data-a="ovclose" style="z-index:' + (ED ? 70 : 60) + '"><div class="sh"><div class="shh"><button class="xb" data-a="close" aria-label="Schließen">' + ic('x', 18, 2.4) + '</button>' + h + '</div></div></div>';
  }

  // ── Ereignisse ──
  function afterRender(r) {
    if (r.v === 'wissen' && $('kbw-host')) PPWissen.mount($('kbw-host'), { rolle: 'student', lang: login.lang, sb: function () { return sb; }, foto: function (n) { var u = libMap[nrm(n)]; return u && u.foto || ''; } });
    var q = $('exq'); if (q) { q.addEventListener('input', function () { exF.q = q.value; var L = exList(), ql = exF.q.toLowerCase(); $('exlist').innerHTML = exRows(L.filter(function (u) { return (!exF.cat || (exF.cat === '_own' ? u.own : u.cat === exF.cat)) && (!ql || (u.name + ' ' + u.desc + ' ' + u.cat).toLowerCase().indexOf(ql) >= 0); })); }); }
    var pf = document.querySelector('form[data-f="prot"]');
    if (pf) { var t = null; pf.addEventListener('input', function () { protFromForm(pf); var s = $('psaved'); if (s) s.textContent = 'Speichert …'; clearTimeout(t); t = setTimeout(function () { save(); if ($('psaved')) $('psaved').textContent = 'Gespeichert'; }, 600); }); }
    bindRadios();
  }
  function bindRadios() {
    document.querySelectorAll('.sh input[type=radio][name=c]').forEach(function (x) { x.addEventListener('change', function () { document.querySelectorAll('.sh .sw').forEach(function (s) { s.classList.remove('on'); }); x.nextElementSibling.classList.add('on'); }); });
  }
  // Sheets über dem Editor: separate Ebene
  function renderSheetOnly() { var old = document.querySelectorAll('body > .ov'); old.forEach(function (x) { x.remove(); }); var d = document.createElement('div'); d.innerHTML = sheetHtml(); if (d.firstChild) document.body.appendChild(d.firstChild); bindRadios(); }
  var _render = render;
  render = function () { if (ED) { renderSheetOnly(); return; } document.querySelectorAll('body > .ov').forEach(function (x) { x.remove(); }); _render(); };

  document.addEventListener('click', function (e) {
    if ($('ned') && $('ned').contains(e.target)) return;
    var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); if (g.getAttribute('data-go') === 'wissen') PPWissen.reset(); S.sheet = null; if (g.getAttribute('data-go').indexOf('karten/') === 0) sess = null; go(g.getAttribute('data-go')); return; }
    var bk = e.target.closest('[data-back]'); if (bk && !bk.getAttribute('data-a')) { go(bk.getAttribute('data-back')); return; }
    var au = e.target.closest('[data-auth]'); if (au) { S.auth = au.getAttribute('data-auth'); S.authMsg = null; render(); return; }
    var cat = e.target.closest('[data-cat]'); if (cat) { exF.cat = cat.getAttribute('data-cat'); render(); return; }
    var rt = e.target.closest('[data-rate]'); if (rt) { rateCard(+rt.getAttribute('data-rate')); return; }
    var nr = e.target.closest('[data-nrs]'); if (nr) { var f = nr.closest('form'), p = S.data.prot.filter(function (x) { return x.id === f.getAttribute('data-id'); })[0]; var n = +nr.getAttribute('data-nrs'); p.nrs = p.nrs === n ? null : n; save(); f.querySelectorAll('[data-nrs]').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-nrs') === p.nrs); }); return; }
    var cl = e.target.closest('[data-cloud]'); if (cl && !cl.closest('[data-go]')) { toast(TAPS[ppCloudTap(cl)]); return; }
    var sp = e.target.closest('[data-span]'); if (sp) { stSpan = +sp.getAttribute('data-span'); render(); return; }
    var qa = e.target.closest('[data-qa]'); if (qa) { quizPick(+qa.getAttribute('data-qa')); return; }
    var av = e.target.closest('[data-av]'); if (av) { avPick.a = av.getAttribute('data-av'); var y1 = window.scrollY; render(); window.scrollTo(0, y1); return; }
    var af = e.target.closest('[data-avf]'); if (af) { avPick.f = +af.getAttribute('data-avf'); var y2 = window.scrollY; render(); window.scrollTo(0, y2); return; }
    var kb = e.target.closest('[data-ki]'); if (kb) { protKi(kb.getAttribute('data-ki')); return; }
    var kc = e.target.closest('[data-kc]'); if (kc) return;
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'ovclose') { if (e.target === b) { S.sheet = null; render(); } return; }
    if (a === 'otherrole') { try { localStorage.removeItem('pp_role'); } catch (x) {} return; }
    e.preventDefault();
    switch (a) {
      case 'close': S.sheet = null; S.busy = false; render(); break;
      case 'doccheck': window.open(DOCCHECK, '_blank', 'noopener'); break;
      case 'plus': if (needKonto('plus')) break; openPlus(''); break;
      case 'checkout': if (needKonto('plus')) break; checkout('checkout'); break;
      case 'portal': checkout('portal'); break;
      case 'flip': sess.flip = !sess.flip; var fc = document.querySelector('.fc'); if (fc) { fc.classList.toggle('flip', sess.flip); document.querySelector('.fbtns').innerHTML = sess.flip ? '<button class="btn f1" data-rate="1">Nochmal</button><button class="btn f2" data-rate="2">Schwer</button><button class="btn f3" data-rate="3">Gewusst</button>' : '<button class="btn" data-a="flip">Antwort zeigen</button>'; } break;
      case 'quiznext': quiz.n++; quiz.pick = -1; var qe = quiz.n >= quiz.q.length; if (qe) { cnt().quiz++; if (quiz.ok === quiz.q.length) cnt().perfekt++; save(); } render(); window.scrollTo(0, 0); if (qe && !checkAch() && quiz.ok / quiz.q.length >= .6) confetti(); break;
      case 'quiznew': var qi = quiz.id; quiz = null; newQuiz(qi); render(); break;
      case 'quizend': quiz = null; go(b.getAttribute('data-back')); break;
      case 'sessreset': sess = null; go(b.getAttribute('data-back')); break;
      case 'kitopic': if (needPlus('ki')) break; go('ki'); setTimeout(function () { var t = $('kiq'); if (t) { t.value = 'Erkläre mir das Thema „' + b.getAttribute('data-t') + '“ prüfungsnah mit den wichtigsten Fakten.'; t.focus(); } }, 50); break;
      case 'newdeck': if (needPlus('deck')) break; S.sheet = { k: 'deck' }; render(); break;
      case 'renamedeck': S.sheet = { k: 'deck', id: b.getAttribute('data-d') }; render(); break;
      case 'deldeck': if (confirm('Diesen Stapel mit allen Karten löschen?')) { var did = b.getAttribute('data-d'); S.data.decks = S.data.decks.filter(function (d) { return d.id !== did; }); Object.keys(S.data.srs).forEach(function (k) { if (k.indexOf('d:' + did + ':') === 0) delete S.data.srs[k]; }); save(); go('lernen'); } break;
      case 'addcard': if (needPlus('deck')) break; S.sheet = { k: 'card', d: b.getAttribute('data-d') }; render(); break;
      case 'editcard': if (needPlus('deck')) break; S.sheet = { k: 'card', d: b.getAttribute('data-d'), c: b.getAttribute('data-c') }; render(); break;
      case 'delcard': var dk = S.data.decks.filter(function (x) { return x.id === S.sheet.d; })[0]; if (dk) { dk.cards = dk.cards.filter(function (c) { return c.id !== S.sheet.c; }); delete S.data.srs['d:' + dk.id + ':' + S.sheet.c]; save(); } S.sheet = null; render(); break;
      case 'kicards': if (needPlus('ki')) break; S.sheet = { k: 'kicards', d: b.getAttribute('data-d') }; render(); break;
      case 'kicardsadd': var dd = S.data.decks.filter(function (x) { return x.id === S.sheet.d; })[0], sel = []; document.querySelectorAll('[data-kc]').forEach(function (x) { if (x.checked) sel.push(S.sheet.res[+x.getAttribute('data-kc')]); }); if (dd) { sel.forEach(function (c) { dd.cards.push({ id: uid(), v: c.v, r: c.r }); }); save(); toast(sel.length + ' Karten hinzugefügt'); } S.sheet = null; render(); break;
      case 'ex': S.sheet = { k: 'ex', id: b.getAttribute('data-k') }; render(); break;
      case 'newex': if (needPlus('ex')) break; S.sheet = { k: 'exform' }; render(); break;
      case 'editex': if (needPlus('ex')) break; S.sheet = { k: 'exform', id: b.getAttribute('data-k') }; render(); break;
      case 'delex': if (confirm('Diese Übung löschen?')) { var ek = b.getAttribute('data-k'); S.data.myEx = S.data.myEx.filter(function (x) { return x.id !== ek; }); save(); S.sheet = null; render(); } break;
      case 'resetex': delete S.data.exEdit[b.getAttribute('data-k')]; save(); S.sheet = { k: 'ex', id: b.getAttribute('data-k') }; render(); break;
      case 'newpat': if (needKonto()) break; S.sheet = { k: 'pat' }; render(); break;
      case 'editpat': S.sheet = { k: 'pat', id: b.getAttribute('data-id') }; render(); break;
      case 'delpat': if (confirm('Patient/in löschen? Die Protokolle bleiben erhalten (ohne Zuordnung).')) { var pid = b.getAttribute('data-id'); S.data.patients = S.data.patients.filter(function (x) { return x.id !== pid; }); S.data.prot.forEach(function (x) { if (x.pid === pid) x.pid = ''; }); save(); S.sheet = null; go('patienten'); } break;
      case 'delprot': if (confirm('Dieses Protokoll löschen?')) { var prid = b.getAttribute('data-id'), pp = S.data.prot.filter(function (x) { return x.id === prid; })[0]; S.data.prot = S.data.prot.filter(function (x) { return x.id !== prid; }); save(); go(pp && pp.pid ? 'patient/' + pp.pid : 'protokolle'); } break;
      case 'printprot': printProt(b.getAttribute('data-id')); break;
      case 'printframe': if (PF && PF.api) PF.api.print(); break;
      case 'avsave': avSave(b); break;
      case 'delacc': delAcc(b); break;
      case 'kiapply': if (PF && PF.api) { Object.keys(kiRes.fields).forEach(function (k) { var v = kiRes.fields[k]; if (KMAP[k] && k !== 'rom' && k !== 'kraft' && typeof v === 'string' && v.trim()) PF.api.put(KMAP[k], v); }); toast('Übernommen'); kiRes = null; render(); break; }
        var pa = S.data.prot.filter(function (x) { return x.id === kiRes.id; })[0]; if (pa) { Object.keys(kiRes.fields).forEach(function (k) { var v = kiRes.fields[k]; if (typeof v !== 'string' || !v.trim()) return; if (k === 'diagnose' || k === 'diag') pa.f.diag = v; else if (PFIELDS.some(function (g) { return g[1].some(function (x) { return x[0] === k; }); })) pa.f[k] = v; }); pa.upd = Date.now(); save(); toast('Übernommen'); } kiRes = null; render(); break;
      case 'kiziele': if (PF && PF.api) { var zt = kiRes.text.replace(/^#+\s*/gm, '').replace(/\*\*/g, ''), z0 = PF.api.get().f['p-zkurz']; PF.api.put('p-zkurz', (z0 ? z0 + '\n\n' : '') + zt); toast('In Ziele übernommen'); kiRes = null; render(); break; }
        var pz = S.data.prot.filter(function (x) { return x.id === kiRes.id; })[0]; if (pz) { pz.f.ziel_k = (pz.f.ziel_k ? pz.f.ziel_k + '\n\n' : '') + kiRes.text.replace(/^#+\s*/gm, '').replace(/\*\*/g, ''); save(); toast('In Ziele übernommen'); } kiRes = null; render(); break;
      case 'kiclose': kiRes = null; render(); break;
      case 'newnb': if (needKonto()) break; S.sheet = { k: 'newnb' }; render(); break;
      case 'opennb': if (needKonto()) break; openNoteEditor(b.getAttribute('data-id')); break;
      case 'setpaper': ED.nb.paper = b.getAttribute('data-v'); ED.nb.pages.forEach(function (p) { delete p.paper; }); saveNote(ED.nb); S.sheet = null; render(); drawEditor(); break;
      case 'delpage': if (ED.nb.pages.length <= 1) { ED.nb.pages = [{ s: [] }]; } else if (confirm('Seite ' + (visiblePage() + 1) + ' löschen?')) { ED.nb.pages.splice(visiblePage(), 1); } else break; ED.undo = []; ED.redo = []; saveNote(ED.nb); S.sheet = null; render(); drawEditor(); break;
      case 'delnb': if (confirm('Notizbuch „' + ED.nb.title + '“ endgültig löschen?')) { var nid = ED.nb.id; S.notes = S.notes.filter(function (n) { return n.id !== nid; }); idbDel(nid); if (notesCloud) sb.from('student_notes').delete().eq('id', nid).then(function () {}); S.sheet = null; var el = $('ned'); if (el) el.remove(); document.body.style.overflow = ''; ED = null; render(); } break;
      case 'rolle': try { localStorage.removeItem('pp_role'); } catch (x) {} location.href = '/app/?rolle=1'; break;
      case 'sprache': ppLangPick(); break;
      case 'konto': konto(''); break;
      case 'anmelden': konto(''); login.show('login', '', true); break;
      case 'logout': sb.auth.signOut({ scope: 'local' }).then(function () { S.user = null; S.data = null; S.notes = []; location.hash = ''; render(); }); break;
    }
  });
  document.addEventListener('change', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-pm'); if (!k || !PF) return; var p = S.data.prot.filter(function (x) { return x.id === PF.id; })[0]; if (!p) return;
    p[k] = e.target.value; p.upd = Date.now(); save();
    if (k === 'art') { var h1 = document.querySelector('.top h1'); if (h1) h1.textContent = p.art; }
    if (k === 'pid' && PF.api) { var pat = S.data.patients.filter(function (x) { return x.id === p.pid; })[0], s = PF.api.get(); if (pat) { if (!s.f['p-vorname']) PF.api.put('p-vorname', pat.name || ''); if (!s.diag.length && pat.diagnose) PF.api.put('p-diagnose', pat.diagnose); } }
  });
  function delAcc(b) {
    var w = prompt('Dein Konto mit allen Lernkarten, Protokollen und Notizen wird endgültig gelöscht. Ein laufendes Abo bitte vorher unter „Abo verwalten“ kündigen.\n\nZum Bestätigen LÖSCHEN eingeben:'); if (w == null) return; if (w.trim().toUpperCase() !== 'LÖSCHEN') { toast('Nicht gelöscht.'); return; }
    if (S.plus && S.plusInfo && S.plusInfo.source === 'paid' && !S.plusInfo.cancel_at_end) { toast('Bitte kündige zuerst dein Abo unter „Abo verwalten“.'); return; }
    b.disabled = true; var root = S.user.id, st = sb.storage.from('student-files');
    Promise.all(S.notes.map(function (n) { return st.list(root + '/' + n.id, { limit: 1000 }).then(function (r) { var fs = ((r && r.data) || []).map(function (x) { return root + '/' + n.id + '/' + x.name; }); return fs.length ? st.remove(fs) : null; }, function () {}); }))
      .then(function () { return sb.rpc('delete_my_account'); }).then(function (r) {
        if (r.error) { b.disabled = false; toast(/physio_account/.test(r.error.message) ? 'Mit dieser E-Mail gibt es auch ein Physio-Konto. Bitte melde dich bei uns.' : 'Das hat nicht geklappt. Bitte später erneut versuchen.'); return; }
        try { localStorage.removeItem(lkey()); localStorage.removeItem('pp_role'); indexedDB.deleteDatabase('pp-student'); } catch (e) {}
        cloudOk = false; clearTimeout(saveT); sb.auth.signOut({ scope: 'local' }).then(function () { location.href = '/app/?rolle=1'; });
      });
  }
  document.addEventListener('submit', function (e) {
    var f = e.target, k = f.getAttribute('data-f'); if (!k) return; e.preventDefault();
    if (k === 'ex') { saveEx(f); return; }
    if (k === 'pat') {
      var id = f.getAttribute('data-id'), o = { name: f.name.value.trim(), alter: f.alter.value.trim(), g: f.g.value, diagnose: f.diagnose.value.trim(), ort: f.ort.value.trim(), notiz: f.notiz.value.trim() };
      if (id) S.data.patients = S.data.patients.map(function (p) { return p.id === id ? Object.assign(p, o) : p; }); else { o.id = 'pa' + uid(); S.data.patients.unshift(o); }
      save(); S.sheet = null; if (!id) go('patient/' + o.id); else render(); return;
    }
    if (k === 'deck') { var did = f.getAttribute('data-id'), n = f.n.value.trim(); if (!n) return; if (did) S.data.decks.forEach(function (d) { if (d.id === did) d.name = n; }); else { did = 'd' + uid(); S.data.decks.push({ id: did, name: n, cards: [] }); } save(); S.sheet = null; go('stapel/' + did); return; }
    if (k === 'card') { var d = S.data.decks.filter(function (x) { return x.id === S.sheet.d; })[0]; if (!d) return; var v = f.v.value.trim(), r = f.r.value.trim(); if (!v || !r) return; if (S.sheet.c) d.cards.forEach(function (c) { if (c.id === S.sheet.c) { c.v = v; c.r = r; } }); else d.cards.push({ id: uid(), v: v, r: r }); save(); var keep = !S.sheet.c; S.sheet = keep ? { k: 'card', d: d.id } : null; toast('Karte gespeichert'); render(); return; }
    if (k === 'kicards') {
      var t = f.t.value.trim(), num = +f.n.value; S.sheet.t = t; S.busy = true; render();
      callKi({ mode: 'karten', text: t, anzahl: num }).then(function (j) { S.busy = false; var ks = (j.result && j.result.karten || []).filter(function (c) { return c && c.v && c.r; }); S.sheet = Object.assign(S.sheet || { k: 'kicards' }, { res: ks }); render(); })
        .catch(function (err) { S.busy = false; toast(err.message); render(); });
      return;
    }
    if (k === 'kiask') {
      if (needPlus('ki')) return;
      var q = f.q.value.trim(); if (!q) return; S.busy = true; render();
      callKi({ mode: 'frage', text: q }).then(function (j) { kiChat.push({ q: q, a: j.text }); }).catch(function (err) { toast(err.message); }).then(function () { S.busy = false; render(); });
      return;
    }
    if (k === 'newnb') {
      var nb = { id: newId(), title: f.t.value.trim() || 'Notizbuch', paper: f.p.value, cover: (f.querySelector('input[name=c]:checked') || {}).value || COVERS[0], pages: [{ s: [] }], updated_at: new Date().toISOString() };
      S.notes.unshift(nb); saveNote(nb, true); S.sheet = null; render(); openNoteEditor(nb.id); return;
    }
    if (k === 'nbmeta') { ED.nb.title = f.t.value.trim() || 'Notizbuch'; ED.nb.cover = (f.querySelector('input[name=c]:checked') || {}).value || ED.nb.cover; saveNote(ED.nb); S.sheet = null; render(); drawEditor(); return; }
  });
  function protKi(task) {
    if (needPlus('ki')) return;
    var p, data;
    if (PF) {
      p = S.data.prot.filter(function (x) { return x.id === PF.id; })[0]; if (!p || !PF.api) return; var sn = PF.api.get(); data = { art: p.art, schmerz_nrs: sn.f['p-vas'] ? sn.f['p-vas'] + '/10' : '' };
      Object.keys(KMAP).forEach(function (k) { if (sn.f[KMAP[k]]) data[k] = sn.f[KMAP[k]]; }); if (sn.diag.length) data.diagnose = sn.diag.join(', '); if (sn.flags.length) data.redflags = sn.flags.join(', ');
      var rt = Object.keys(sn.f).filter(function (k) { return /^rom-(al|ar)-/.test(k); }).map(function (k) { return k.replace('rom-al-', 'links ').replace('rom-ar-', 'rechts ') + ': ' + sn.f[k]; }).join('; '); if (rt) data.rom = (data.rom ? data.rom + '\n' : '') + (sn.f['rom-region'] || '') + ' ' + rt;
      if (sn.mft.length) data.kraft = (data.kraft ? data.kraft + '\n' : '') + sn.mft.map(function (m) { return m[0] + ' ' + m[2] + ' ' + m[1] + '/5'; }).join('; ');
    } else { var f = document.querySelector('form[data-f="prot"]'); p = protFromForm(f); data = protKiData(p); }
    save();
    if (Object.keys(data).filter(function (k) { return data[k]; }).length < 3) { toast('Fülle zuerst ein paar Felder aus.'); return; }
    kiRes = { id: p.id, task: task, busy: true }; render();
    callKi({ mode: 'protokoll', task: task, protokoll: data }).then(function (j) {
      if (task === 'ausformulieren') kiRes = { id: p.id, task: task, fields: j.result || {} };
      else kiRes = { id: p.id, task: task, text: j.text };
      render();
    }).catch(function (err) { kiRes = { id: p.id, task: task, err: err.message }; render(); });
  }

  // ── Start ──
  // Nach der Anmeldung dort weitermachen, wo das Konto gebraucht wurde
  function weiter() {
    var n = S.nach; try { n = n || sessionStorage.getItem('st_nach'); sessionStorage.removeItem('st_nach'); } catch (e) {} S.nach = '';
    if (!n || !S.user) return; if (n === 'plus') openPlus(''); else if (n === 'ki') { if (S.plus) go('ki'); else openPlus('ki'); } else go(n);
  }
  function enter(user) {
    if (ppAuth.needs(user)) { S.user = null; S.booted = true; login.hide(); render(); ppAuth.profile({ user: user, sb: sb, lang: login.lang(), role: 'student', t: { name: login.t('yourName'), nameBad: login.t('nameBad'), school: login.t('school'), ok: login.t('ok'), okNeed: login.t('okNeed'), out: login.t('close') }, done: function (u) { login.hide(); enter(u); }, leave: function () { sb.auth.signOut({ scope: 'local' }); } }); return; }
    markStudent(user.user_metadata && user.user_metadata.role === 'student');
    var g = S.user ? null : S.data || (function () { try { return JSON.parse(localStorage.getItem('st_data_x') || 'null'); } catch (e) { return null; } })();
    S.user = user; S.data = loadLocal() || blank(); login.hide();
    // Sprache: die Wahl auf diesem Gerät zählt und wird im Konto gemerkt, ohne Wahl gilt die aus dem Konto
    try { var hierL = localStorage.getItem('pp_lang') || localStorage.getItem('lp_lang'), dortL = um().lang; if (hierL && hierL !== dortL) sb.auth.updateUser({ data: { lang: hierL } }).then(function (r) { if (r.data && r.data.user && S.user && S.user.id === r.data.user.id) S.user.user_metadata = r.data.user.user_metadata; }, function () {}); else if (!hierL && dortL && ppLang.names[dortL] && dortL !== ppLang.lang) ppLang.set(dortL); } catch (e) {}
    loadLib();
    Promise.all([pullCloud(), loadPlus(), loadNotes()]).then(function () { S.booted = true; if (S.user && S.data) { gastDazu(g); checkAch(true); } render(); weiter(); });
    if (/[?&]abo=ok/.test(location.search)) { toast('Danke! Student Plus wird freigeschaltet …'); var n = 0; var poll = setInterval(function () { loadPlus().then(function () { if (S.plus || ++n > 10) { clearInterval(poll); render(); if (S.plus) toast('Student Plus ist aktiv'); } }); }, 2500); history.replaceState(null, '', location.pathname + location.hash); }
    if (/[?&]abo=abbruch/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
  }
  sb.auth.onAuthStateChange(function (ev, session) {
    if (ev === 'PASSWORD_RECOVERY') { S.booted = true; if (S.auth !== 'newpw') { S.auth = 'newpw'; render(); } return; }
    if ((ev === 'SIGNED_IN' || ev === 'TOKEN_REFRESHED') && session && S.auth !== 'newpw' && (!S.user || S.user.id !== session.user.id)) { S.booted = false; render(); enter(session.user); }
    if (ev === 'SIGNED_OUT') { S.user = null; S.booted = true; render(); }
  });
  // Angemeldet bleiben – auch wenn beim Öffnen kurz das Netz fehlt
  ppAuth.init({ sb: function () { return sb; }, redirect: location.origin + '/student/', lang: login.lang, before: function () { try { localStorage.setItem('pp_role', 'student'); localStorage.setItem('pp_nokeep_student', '0'); sessionStorage.setItem('pp_alive', '1'); } catch (e) {} }, fail: function (m) { login.say(m); } });
  if (ppAuth.link && ppAuth.link.kind === 'reset') { S.auth = 'newpw'; S.booted = true; }
  window.ppSession(sb, 'pp-student-auth', 'student', function (s) {
    if (S.auth === 'newpw') return;
    if (s) { if (!S.user) enter(s.user); return; } if (S.user) return;
    S.booted = true; render();
    // Schon einmal hier angemeldet gewesen, Link aus einer E-Mail oder Rückkehr von einer gesperrten Seite → Anmeldung gleich zeigen
    var w = null; try { w = sessionStorage.getItem('st_nach'); if (!w && Object.keys(localStorage).some(function (k) { return /^st_data_(?!x$)/.test(k); })) w = 'war'; } catch (e) {}
    if (w === 'anatomie') konto('anatomie'); else if (w === 'war' || (ppAuth.link && ppAuth.link.kind !== 'reset')) login.show('login', '', true);
  });
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/student/sw.js').catch(function () {});
})();
