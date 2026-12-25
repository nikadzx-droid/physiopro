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
    star: '<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.200L12 16.9 6.4 20l1.3-6.200L3 9.500l6.3-.7z"/>',
    dots: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
    sort: '<path d="M7 5v14M4 16l3 3 3-3M13 7h8M13 12h6M13 17h4"/>',
    ordner: '<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    board: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21l4-4 4 4M7 12l3-3 3 2 4-4"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    uhr: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    share: '<path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    lasso: '<path d="M7 16c-2.5-1-4-2.9-4-5.200C3 6.5 7 4 12 4s9 2.5 9 6.500S17 17 12 17c-1 0-2-.1-2.9-.3"/><circle cx="7.5" cy="16.5" r="2"/><path d="M7.5 18.500c0 1.5-.7 2.5-2 3"/>',
    formen: '<circle cx="8" cy="8" r="5"/><rect x="11" y="11" width="10" height="10" rx="1.5"/>',
    zettel: '<path d="M4 4h16v10l-6 6H4z"/><path d="M20 14h-6v6"/>',
    bild: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.500c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2M9 9.500v.01M15 9.500v.01"/>',
    band: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M7 8l-3 8M12 8l-3 8M17 8l-3 8M22 9l-3 7"/>',
    laser: '<circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.1 2.100M16.3 16.300l2.1 2.100M5.6 18.400l2.1-2.100M16.3 7.700l2.1-2.1"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    platz: '<path d="M4 4h16M4 20h16M12 8v8M9 13l3 3 3-3"/>',
    pipette: '<path d="M13 6l5 5M4 20l1-4 9-9 3 3-9 9zM14.5 7.500L17 5a2.1 2.1 0 0 1 3 3l-2.5 2.5"/>',
    lineal: '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>',
    lupe: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.300M8.5 11h5M11 8.500v5"/>',
    regler: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    seiten: '<rect x="3" y="4" width="7" height="16" rx="1.5"/><path d="M14 5h7M14 10h7M14 15h7M14 20h4"/>',
    auge: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    augezu: '<path d="M4 4l16 16M10 5.300A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.800M6.5 6.700A16 16 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.5-1"/>',
    palette: '<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.6-2-.6-1.5.2-3 2-3H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/>',
    lesez: '<path d="M6 3h12v18l-6-4.500L6 21z" fill="currentColor"/>',
    liste: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    zahlen: '<path d="M10 6h11M10 12h11M10 18h11M4 4.500L5.5 4v5M4 15h2.500L4 19h2.5"/>',
    drehen: '<path d="M20 11a8 8 0 1 0-2.3 6.300M20 5v6h-6"/>',
    schere: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.700L20 17M8.5 16.300L20 7"/>',
    vorn: '<rect x="8" y="8" width="13" height="13" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v1"/>',
    hinten: '<rect x="3" y="3" width="13" height="13" rx="2"/><path d="M19 8h1a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-1"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.600L11.5 6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.400L12.5 18"/>',
    gerade: '<path d="M3 18h18M5 13l3-7 3 7M6 10.500h4M14 13V9.500a2.3 2.3 0 0 1 4.6 0V13M14 11.500h4.6"/>',
    schmal: '<path d="M3 5v14M21 5v14M6 12h4M8 10l2 2-2 2M18 12h-4M16 10l-2 2 2 2"/>',
    breit: '<path d="M3 5v14M21 5v14M7 12h10M9 9l-3 3 3 3M15 9l3 3-3 3"/>',
    unter: '<path d="M3 20h18M4 15c3-9 6-11 7-9s-4 9-2 9 3-4 4.5-4 0 3 1.5 3 2-1 5-1"/>',
    hoch: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    runter: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    ganz: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    ebenen: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    praes: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M10 7.500l4.5 2.5-4.5 2.500z"/>',
    frage: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.500a2.7 2.7 0 0 1 5.3.5c0 1.8-2.6 2.2-2.6 4M12 17v.01"/>',
    play: '<path d="M7 4.500l12 7.5-12 7.500z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',
    minus: '<path d="M5 12h14"/>',
    zeile: '<path d="M20 6v5a3 3 0 0 1-3 3H5M9 10l-4 4 4 4"/>',
    idee: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.7.7 1 1.5 1 2.500h6c0-1 .3-1.8 1-2.500A6 6 0 0 0 12 3z"/>',
    welle: '<path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4"/>',
    al: '<path d="M4 6h16M4 11h10M4 16h16M4 21h8"/>',
    ac: '<path d="M4 6h16M7 11h10M4 16h16M8 21h8"/>',
    ar: '<path d="M4 6h16M10 11h10M4 16h16M12 21h8"/>',
    schnitt: '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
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
  // Fehlende Bilder derselben Art: farbige Linie, gleiche Größe
  function ficon(n, c, w) { return '<span class="i3f" style="width:' + w + 'px;height:' + w + 'px;color:' + c + '">' + ic(n, Math.round(w * .74), 1.7) + '</span>'; }
  function masc(n, w) { return '<i class="masc" style="width:' + w + 'px;height:' + w + 'px;--m:url(/student/img/t_' + n + '.webp?v=2)"></i>'; }
  function tile3(n, w, big) { return '<img class="i3" src="/student/img/' + (big ? 'm_' : 't_') + n + '.webp?v=2" alt="" width="' + w + '" height="' + w + '">'; }
  function cnt() {
    if (!S.data.cnt) { var n = 0; Object.keys(S.data.srs).forEach(function (k) { n += Math.max(1, S.data.srs[k].box || 0); }); S.data.cnt = { karten: n, quiz: 0, perfekt: 0, serie: 0 }; }
    var c = S.data.cnt; c.serie = Math.max(c.serie || 0, streakN()); return c;
  }
  function sure() { return Object.keys(S.data.srs).filter(function (k) { return S.data.srs[k].box >= 3; }).length; }
  function mastered() { return (window.ST_LERNEN || []).filter(function (t) { return topicStats(t).pct === 100; }).length; }
  function protN() { return S.data.prot.filter(function (p) { return p.v !== 2 || (p.n || 0) > 0; }).length; }
  // Gruppe, Bild, Einheit, Stufen [Anzahl, Name]
  var ACH = [
    ['karten', 'Karten gelernt', '/student/img/t_lernen.webp?v=2', 'Karten', function () { return cnt().karten; }, [[10, 'Erste Schritte'], [50, 'Fleißig'], [100, 'Hunderter-Club'], [250, 'Kartenprofi'], [500, 'Lernmaschine'], [1000, 'Legende']]],
    ['sicher', 'Sicher im Kopf', '/app/img/xp.webp', 'sichere Karten', sure, [[5, 'Sitzt!'], [25, 'Gedächtnis-Ass'], [60, 'Wissensspeicher'], [115, 'Alles im Kopf']]],
    ['serie', 'Lernserie', '/app/img/fire.webp', 'Tage in Folge', function () { return cnt().serie; }, [[3, 'Warmgelaufen'], [7, 'Eine Woche'], [14, 'Zwei Wochen'], [30, 'Ein Monat'], [100, 'Unaufhaltsam']]],
    ['quiz', 'Quizrunden', '/app/img/n_tipp.webp', 'Runden', function () { return cnt().quiz; }, [[1, 'Quiz-Start'], [10, 'Quiz-Fan'], [25, 'Quiz-Meister'], [50, 'Quiz-Champion']]],
    ['perfekt', 'Perfekte Runden', '/app/img/n_jubel.webp', 'perfekte Runden', function () { return cnt().perfekt; }, [[1, 'Fehlerfrei'], [5, 'Volltreffer'], [15, 'Perfektion']]],
    ['themen', 'Themen gemeistert', '/app/img/lv20.webp?v=2', 'Themen', mastered, [[1, 'Themen-Held'], [5, 'Halbzeit'], [13, 'Examensreif']]],
    ['prot', 'Protokolle', '/student/img/t_protokolle.webp?v=2', 'Protokolle', protN, [[1, 'Erster Befund'], [5, 'Schreibtalent'], [20, 'Doku-Profi']]]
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
      '<div><div class="s-kpi" style="margin-top:0"><div><img src="/student/img/t_lernen.webp?v=2" alt=""><b>' + cards + '</b><small>Karten</small></div><div><img src="' + IMG + 'fire.webp" alt=""><b>' + sn + ' Tag' + (sn === 1 ? '' : 'e') + '</b><small>Serie · Rekord ' + cnt().serie + '</small></div><div><img src="' + IMG + 'lv' + tier + '.webp?v=2" alt=""><b>Level ' + lv + '</b><small>noch ' + (100 - xp() % 100) + ' XP</small></div></div>' +
      '<div style="margin-top:16px">' + say(days >= 5 ? 'stolz' : days ? 'vamos' : 'langweilig', days ? 'An ' + days + ' von ' + stSpan + ' Tagen gelernt' : 'Los geht es!', nx ? 'Noch ' + unit(nx.n - nx.v, nx.g[3]) + ' bis „' + nx.name + '“.' : 'Du hast alle Erfolge geschafft. Wahnsinn!') + '</div></div></div>';
    var wk = '', mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    for (i = 0; i < 7; i++) { d = new Date(mon); d.setDate(mon.getDate() + i); k = dkey(d); var don = a[k] || (S.data.streak && S.data.streak.last === k); wk += '<span class="' + (don ? 'on' : '') + (k === today() ? ' td' : '') + '"><i>' + (don ? '<img src="' + IMG + 'fire.webp" alt="">' : '') + '</i>' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i] + '</span>'; }
    h += '<div class="sec">Deine Woche</div><div class="card"><div class="s-week" style="margin:0">' + wk + '</div></div>';
    h += '<div class="sec">Erfolge<span class="sp"></span><small>' + got.length + ' von ' + A.length + '</small></div>' + ACH.map(function (g) {
      var B = A.filter(function (x) { return x.g === g; }), n = B.filter(function (x) { return !x.ok; })[0];
      return '<div class="card f-ach"><div class="hd"><b>' + g[1] + '</b><small>' + (n ? n.v + ' / ' + n.n : 'Komplett') + '</small></div><div class="bs">' + B.map(function (x) { return '<div class="' + (x.ok ? 'got' : '') + '">' + badge(x, 66) + '<small>' + esc(x.name) + '</small></div>'; }).join('') + '</div><div class="bar"><i style="width:' + (n ? Math.min(100, Math.round(n.v / n.n * 100)) : 100) + '%"></i></div></div>';
    }).join('');
    h = h.replace('<div class="card f-ach">', '<div class="f-grid"><div class="card f-ach">') + '</div>';
    h += '<div class="sec">So sicher bist du</div><div class="card f-top">' + T.map(function (t) { var s = topicStats(t); return '<button data-go="thema/' + t.id + '"><span>' + esc(t.titel) + '</span><div class="bar"><i style="width:' + s.pct + '%"></i></div><b>' + s.pct + ' %</b></button>'; }).join('') + '</div>';
    h += '<div class="sec">Dein Level-Weg</div>' + lvPath(lv, tier);
    return shell('Fortschritt', h, { back: 'konto' });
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
  function route() { if (location.hash.indexOf('#teilen=') === 0) return { v: 'notizen', a: '', b: '' }; var h = (location.hash || '#start').slice(1).split('/'); return { v: h[0] || 'start', a: h[1] ? decodeURIComponent(h[1]) : '', b: h[2] ? decodeURIComponent(h[2]) : '' }; }
  function go(h) { if (gast() && (h === 'anatomie' || h === 'avatar' || h.indexOf('protokoll/') === 0)) { konto(h === 'avatar' ? '' : h); return; } if (h === 'anatomie') { location.href = '/anatomie/?von=student'; return; } if (location.hash === '#' + h) render(); else location.hash = h; }
  window.addEventListener('hashchange', function () { if (S.data) { NT.zu(true); render(); window.scrollTo(0, 0); } geteilt(); });
  // Geteilte Notiz aus einem Link öffnen, auch ohne Konto
  function geteilt() { var m = /^#teilen=([\w-]+)$/.exec(location.hash); if (!m) return; NT.fremdOeffnen(m[1]).catch(function (e) { console.warn('teilen', e && e.message); go('notizen'); toast('Diese Notiz wird nicht mehr geteilt oder der Link ist unvollständig.'); }); }

  var NAV = [
    ['start', 'Start', 'home'], ['lernen', 'Lernen', 'book'], ['uebungen', 'Übungen', 'dumbbell'], ['anatomie', '3D Anatomie', 'koerper'], ['wissen', 'Wissen', 'pulse'],
    ['protokolle', 'Protokolle', 'clip'], ['patienten', 'Patienten', 'users'], ['notizen', 'Notizen', 'pen'], ['fortschritt', 'Fortschritt', 'chart']
  ];
  // Handy: vier Bereiche mit Namen; Nachschlagen steht unter „Lernen“, der Rest unter „Mehr“
  var MOBNAV = [['start', 'Heute', 'home'], ['lernen', 'Lernen', 'book'], ['notizen', 'Notizen', 'pen'], ['konto', 'Mehr', 'menu']];
  function mobKey(k) { return { uebungen: 'lernen', anatomie: 'lernen', wissen: 'lernen', protokolle: 'notizen', patienten: 'notizen', fortschritt: 'konto' }[k] || k; }
  function navKey(v) { return { thema: 'lernen', karten: 'lernen', stapel: 'lernen', ki: 'lernen', quiz: 'lernen', uebung: 'uebungen', patient: 'patienten', protokoll: 'protokolle', notiz: 'notizen', avatar: 'konto' }[v] || v; }

  function navI(n, w) { return /^(lernen|uebungen|protokolle|patienten|notizen)$/.test(n[0]) ? masc(n[0], w) : ic(n[2], w); }
  function shell(title, body, opts) {
    opts = opts || {};
    var r = route(), cur = navKey(r.v);
    var side = '<aside class="side"><div class="brand"><img src="/icon-192.png" alt=""><div>PhysioPro<small>Student</small></div></div>' +
      NAV.map(function (n) { return '<button class="it' + (cur === n[0] ? ' on' : '') + '" data-go="' + n[0] + '">' + navI(n, 24) + n[1] + '</button>'; }).join('') +
      '<button class="it" data-a="doccheck"><img src="/student/img/doccheck.webp" alt="" width="24" height="24" style="border-radius:7px">DocCheck</button>' +
      '<div class="sp"></div>' + cloud('hallo', 96) +
      (S.plus ? '<div class="pill plus" style="align-self:flex-start;margin:0 0 10px 10px">' + ic('crown', 14, 2.2) + 'Student Plus</div>' : '<button class="btn amber sm" data-a="plus" style="margin:0 6px 10px">' + ic('crown', 16, 2.2) + 'Plus holen</button>') +
      '<button class="it' + (cur === 'konto' ? ' on' : '') + '" data-go="konto">' + ic('menu') + 'Mehr</button></aside>';
    var top = opts.noTop ? '' : '<div class="top">' + (opts.back ? '<button class="back' + (/^(uebungen|wissen|patienten|protokolle|fortschritt)$/.test(r.v) ? ' nurh' : '') + '" data-back="' + esc(opts.back) + '" aria-label="Zurück">' + ic('back') + '</button>' : '') +
      '<h1>' + esc(title) + '</h1>' + (opts.right || '') + (gast() ? '<button class="btn sm" data-a="anmelden">Anmelden</button>' : '') + '<button class="avb" data-go="konto" aria-label="Konto">' + avaHtml(40) + '</button></div>';
var nav = '<nav class="nav">' + MOBNAV.map(function (n) { var on = mobKey(cur) === n[0]; return '<button class="' + (on ? 'on' : '') + '" data-go="' + n[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + navI(n, 23) + '<span>' + n[1] + '</span></button>'; }).join('') + '</nav>';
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
      case 'wissen': h = shell('Wissen', '<div id="kbw-host" data-notr="1"></div>', { back: 'lernen' }); break;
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
    var h = '<div class="s-top"><span class="s-fire"><img src="' + IMG + 'fire.webp" alt="" width="28" height="33" style="object-fit:contain">' + sn + ' Tag' + (sn === 1 ? '' : 'e') + '</span>' + (gast() ? '<button class="btn sm" data-a="anmelden">Anmelden</button>' : '<button class="top-c back" data-go="konto" aria-label="Mehr" style="width:46px;height:46px;border-radius:16px;background:#fff;box-shadow:var(--sh);display:flex;align-items:center;justify-content:center">' + ic('user', 21) + '</button>') + '</div>' + (gast() ? '<div class="s-gast"><button data-a="rolle">' + ic('back', 18) + '<span>Rolle wechseln</span></button><button data-a="sprache">' + ic('globe', 18) + '<span data-notr="1">' + esc(ppLang.names[ppLang.lang]) + '</span></button></div>' : '') +
      '<div class="s-hi"><button class="avb big" data-go="avatar" aria-label="Avatar ändern">' + avaHtml(64) + '</button><div><h1>' + (hr < 5 ? 'Gute Nacht' : hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Hallo' : 'Guten Abend') + (firstName() ? ', ' + esc(firstName()) : '') + '</h1><p>' + (md0[1] ? esc(md0[1]) : due ? due + ' Karte' + (due === 1 ? ' wartet' : 'n warten') + ' auf dich' : 'Bereit für eine Runde Lernen?') + '</p></div></div>' +
      '<div class="s-hero"><div><small>Dein Tagesziel</small><h2>' + (pct >= 100 ? 'Geschafft!' : esc(nx ? nx.titel : 'Los geht es')) + '</h2><div class="bar"><i style="width:' + pct + '%"></i></div><p>' + Math.min(n, GOAL) + ' von ' + GOAL + ' Karten</p><button class="go" data-go="karten/t/' + (nx ? nx.id : '') + (nx && !topicStats(nx).due ? '-alle' : '') + '">' + (pct >= 100 ? 'Weiterlernen' : 'Los geht\'s') + '<i>' + ic('chev', 16, 3) + '</i></button></div>' + cloud(md0[0], 138) + '</div>' +
'';
    // Eine Aufgabe groß, darunter nur zwei kurze Wege
    h += '<div class="list" style="margin-top:16px"><button class="row" data-go="quiz' + (nx ? '/' + nx.id : '') + '">' + ficon('brain', '#7C3AED', 52) + '<span class="tx"><b>Kurzes Quiz</b><small>' + esc(nx ? nx.titel : 'Gemischte Fragen aus allen Themen') + '</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      (xp() ? '<button class="row" data-go="fortschritt"><img class="i3" src="' + IMG + 'lv' + tier + '.webp?v=2" alt="" width="52" height="52"><span class="tx"><b>Fortschritt und Erfolge</b><small>Level ' + lv + ' · ' + xp() + ' XP</small></span><span class="chev">' + ic('chev') + '</span></button>' : '') +
      (lastProt ? protRow(lastProt) : '') + '</div>';
    return shell('Start', h, { noTop: true });
  }
  function plusTeaser() { return '<div class="plusbox" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><div class="pill plus">' + ic('crown', 14, 2.2) + 'Student Plus</div><p class="b" style="margin-top:8px">KI-Lernhilfe, KI im Protokoll und Lernkarten von der KI</p><p class="mute small" style="margin-top:4px">' + ppGeldHtml(EUR) + ' im Monat, monatlich kündbar.</p></div><button class="btn amber" data-a="plus">Mehr erfahren</button></div>'; }

  // ── Lernen ──
  function lernenView() {
    var T = window.ST_LERNEN || [];
    var h = '<button class="qz" data-go="quiz">' + cloud('tipp', 84) + '<span><b>Quiz mit der Wolke</b><small>Gemischte Fragen aus allen Themen</small></span>' + ic('chev', 22, 2.6) + '</button><button class="row" data-go="ki" style="background:linear-gradient(135deg,#F1F5FF,#FFF7E8)"><span class="ic" style="background:#fff">' + ic('spark') + '</span><span class="tx"><b>KI-Lernhilfe</b><small>Erklärungen zu jedem Thema, in deinen Worten</small></span>' + (S.plus ? '' : '<span class="pill lock">' + ic('lock', 12, 2.4) + 'Plus</span>') + '<span class="chev">' + ic('chev') + '</span></button>';
    h += '<div class="sec">Nachschlagen</div><div class="nach">' + [['anatomie', '3D Anatomie', ficon('koerper', '#2563EB', 46)], ['uebungen', 'Übungen', tile3('uebungen', 46)], ['wissen', 'Wissen', ficon('pulse', '#DC2626', 46)]].map(function (x) { return '<button data-go="' + x[0] + '">' + x[2] + x[1] + '</button>'; }).join('') + '</div>';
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
      '<div class="flash"><div class="fc' + (sess.flip ? ' flip' : '') + '" data-a="flip"><div class="fs"><small>Frage</small>' + kBild(c, 'vb') + esc(c.v) + '<p class="mute small" style="margin-top:18px;font-weight:600">Tippen zum Umdrehen</p></div><div class="fs bk"><small>Antwort</small>' + kBild(c, 'rb') + esc(c.r) + '</div></div></div>' +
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
      return '<div class="row">' + (kBild(c, 'vb') || kBild(c, 'rb')) + '<span class="tx"><b style="white-space:normal">' + esc(c.v) + '</b><small style="white-space:normal">' + esc(c.r) + '</small></span><button class="tb" data-a="editcard" data-d="' + d.id + '" data-c="' + c.id + '" aria-label="Bearbeiten">' + ic('edit', 18) + '</button></div>';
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
    return sb.functions.invoke('plattform', { body: Object.assign({ action: 'student_ki', lang: window.ppLang && ppLang.lang || 'de' }, body) }).then(function (r) {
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
    return shell('Übungen', h, { back: 'lernen', right: '<button class="btn sm" data-a="newex">' + ic('plus', 16, 2.4) + '<span class="hideS">Eigene Übung</span>' + '</button>' });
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
    return shell('Patienten', segPP('patienten') + h, { back: 'notizen', right: P.length ? '<button class="btn sm" data-a="newpat">' + ic('plus', 16, 2.4) + '<span class="hideS">Neu</span></button>' : '' });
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
    return shell('Protokolle', segPP('protokolle') + h, { back: 'notizen', right: L.length ? '<button class="btn sm" data-go="protokoll/neu">' + ic('plus', 16, 2.4) + '<span class="hideS">Neu</span></button>' : '' });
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

  // ── Notizen: notizen.js, notizen-editor.js, notizen-extra.js ──
  function newId() { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })); }
  var NT = PPNotizen({ S: S, sb: sb, url: SUPABASE_URL, $: $, ic: ic, esc: esc, uid: uid, newId: newId, toast: toast, go: go, render: function () { render(); }, cloud: cloud, md: md, fmtD: fmtD, save: function () { save(); }, callKi: function (b) { return callKi(b); }, openPlus: function (w) { if (NT.offen()) NT.zu(); openPlus(w); }, needKonto: function () { return needKonto('notizen'); } });
  function notizenView() {
    var h = gast() ? '<div class="nt-kopf"><span class="sp" style="flex:1"></span><button class="btn" data-nt="neu">' + ic('plus', 18, 2.4) + 'Neu</button></div>' + say('hallo', 'Dein erstes Notizbuch?', 'Schreibe mit Stift oder Finger wie auf Papier, nimm Ton auf und importiere Skripte als PDF.') : NT.ansicht();
    if (gast() || !NT.LB.f && !NT.LB.q && NT.LB.w === 'alle') h += '<div class="sec">Protokolle</div><div class="list"><button class="row" data-go="protokolle">' + tile3('protokolle', 52) + '<span class="tx"><b>Protokoll üben</b><small>' + S.data.prot.length + ' gespeichert</small></span><span class="chev">' + ic('chev') + '</span></button></div>';
    return shell('Notizen', h);
  }
  // Bild auf einer Lernkarte (aus den Notizen)
  function kBild(c, k) { return c[k] ? '<img class="kb" data-fk="' + esc(c[k]) + '" alt="">' : ''; }
  function kBilder() { document.querySelectorAll('img[data-fk]').forEach(function (i) { if (i.src) return; NT.datei(i.getAttribute('data-fk')).then(function (u) { if (u) i.src = u; }); }); }

  // ── Konto ──
  function kontoView() {
    if (gast()) return shell('Mehr', say('hallo', 'Du siehst dich ohne Konto um.', 'Mit einem kostenlosen Konto schreibst du Notizen und Protokolle, legst eigene Karten an und öffnest die 3D Anatomie. Nur die KI kostet extra.') +
      '<div class="btns" style="margin-top:16px"><button class="btn" data-a="konto">Konto erstellen</button><button class="btn ghost" data-a="anmelden">Anmelden</button></div><div class="sec">Einstellungen</div><div class="list">' +
      '<button class="row" data-a="sprache">' + tile3('sprache', 52) + '<span class="tx"><b>Sprache</b><small data-notr="1">' + esc(ppLang.names[ppLang.lang]) + '</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<a class="row" href="/datenschutz/#student" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">' + tile3('datenschutz', 52) + '<span class="tx"><b>Datenschutz</b><small>Gespeichert in der EU, nur für dich sichtbar, kein Verkauf</small></span><span class="chev">' + ic('chev') + '</span></a>' +
      '<button class="row" data-a="rolle">' + tile3('rolle', 52) + '<span class="tx"><b>Rolle wechseln</b><small>Zur Auswahl Patient/in, Physio, Student/in</small></span><span class="chev">' + ic('chev') + '</span></button></div>');
    var u = S.user, pi = S.plusInfo || {};
    var h = '<div class="card" style="display:flex;gap:16px;align-items:center"><button class="avb big" data-go="avatar" aria-label="Avatar ändern">' + avaHtml(66) + '</button><div style="flex:1;min-width:0"><b style="font-size:1.1rem">' + esc((u.user_metadata && u.user_metadata.name) || 'Student/in') + '</b><p class="mute b small" style="overflow:hidden;text-overflow:ellipsis">' + esc(u.email) + '</p>' + (u.user_metadata && u.user_metadata.schule ? '<p class="mute small">' + esc(u.user_metadata.schule) + '</p>' : '') + '</div></div>';
    h += '<div class="list" style="margin-top:14px"><button class="row" data-go="fortschritt"><img class="i3" src="' + IMG + 'lv' + lvTier(level()) + '.webp?v=2" alt="" width="52" height="52"><span class="tx"><b>Fortschritt und Erfolge</b><small>Level ' + level() + ' · ' + achAll().filter(function (x) { return x.ok; }).length + ' Erfolge</small></span><span class="chev">' + ic('chev') + '</span></button></div><div class="list" style="margin-top:10px"><button class="row" data-go="ki">' + ficon('spark', '#E0892B', 52) + '<span class="tx"><b>KI-Lernhilfe</b><small>Frag mich alles zu Anatomie und Befund</small></span><span class="chev">' + ic('chev') + '</span></button></div><div class="sec">Mitgliedschaft</div>';
    if (S.plus) h += '<div class="plusbox"><div class="pill plus">' + ic('crown', 14, 2.2) + 'Student Plus aktiv</div><p class="b" style="margin-top:10px">' + (pi.source === 'paid' ? (pi.cancel_at_end ? 'Gekündigt – aktiv bis ' : 'Verlängert sich am ') + fmtD(pi.until) : 'Freigeschaltet') + '</p>' + (pi.source === 'paid' ? '<div class="btns"><button class="btn ghost" data-a="portal">Abo verwalten</button></div>' : '') + '</div>';
    else h += plusTeaser() + (pi.had_sub ? '<div class="btns"><button class="btn ghost sm" data-a="portal">Rechnungen und früheres Abo</button></div>' : '');
    h += '<div class="sec">Einstellungen</div><div class="list">' +
      '<button class="row" data-a="sprache">' + tile3('sprache', 52) + '<span class="tx"><b>Sprache</b><small data-notr="1">' + esc(ppLang.names[ppLang.lang]) + '</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-go="avatar">' + tile3('avatar', 52) + '<span class="tx"><b>Avatar</b><small>Bild und Rahmenfarbe wählen</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<a class="row" href="/datenschutz/#student" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">' + tile3('datenschutz', 52) + '<span class="tx"><b>Datenschutz</b><small>Gespeichert in der EU, nur für dich sichtbar, kein Verkauf</small></span><span class="chev">' + ic('chev') + '</span></a>' +
      '<button class="row" data-a="doccheck"><img class="i3" src="/student/img/doccheck.webp" alt="" width="52" height="52"><span class="tx"><b>DocCheck</b><small>Login und Fachwissen für Gesundheitsberufe</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-go="protokolle">' + tile3('protokolle', 52) + '<span class="tx"><b>Alle Protokolle</b><small>' + S.data.prot.length + ' gespeichert</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-a="rolle">' + tile3('rolle', 52) + '<span class="tx"><b>Rolle wechseln</b><small>Zur Auswahl Patient/in, Physio, Student/in</small></span><span class="chev">' + ic('chev') + '</span></button>' +
      '<button class="row" data-a="logout">' + tile3('abmelden', 52) + '<span class="tx"><b>Abmelden</b></span></button>' +
      '<button class="row" data-a="delacc">' + tile3('loeschen', 52) + '<span class="tx"><b>Konto löschen</b><small>Alle Lerndaten endgültig entfernen</small></span></button></div>' +
      '<p class="mute small" style="margin-top:18px;line-height:1.5">Deine Lerndaten liegen verschlüsselt in einem Rechenzentrum in der EU (Irland). Nur du siehst sie, sie werden nicht verkauft und nicht für Werbung genutzt. Lerninhalte ersetzen nicht den Unterricht; Normwerte sind Richtwerte. <a href="/impressum/" target="_blank" rel="noopener">Impressum</a></p>';
    return shell('Mehr', h);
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
    else if (k === 'nt') h = S.sheet.h;
    return '<div class="ov" data-a="ovclose" style="z-index:' + 60 + '"><div class="sh"><div class="shh"><button class="xb" data-a="close" aria-label="Schließen">' + ic('x', 18, 2.4) + '</button>' + h + '</div></div></div>';
  }

  // ── Ereignisse ──
  function afterRender(r) {
    if (r.v === 'notizen' && !gast()) NT.nachAnsicht(); kBilder();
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
  render = function () { if (NT.offen()) return; document.querySelectorAll('body > .ov').forEach(function (x) { x.remove(); }); _render(); };

  document.addEventListener('click', function (e) {
    if ($('ned') && $('ned').contains(e.target)) return;
    var nt = e.target.closest('[data-nt]'); if (nt) { e.preventDefault(); if (gast()) { needKonto('notizen'); return; } NT.tu(nt.getAttribute('data-nt'), nt); return; }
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
    Promise.all(S.notes.concat([{ id: 'karten' }]).map(function (n) { return st.list(root + '/' + n.id, { limit: 1000 }).then(function (r) { var fs = ((r && r.data) || []).map(function (x) { return root + '/' + n.id + '/' + x.name; }); return fs.length ? st.remove(fs) : null; }, function () {}); }))
      .then(function () { return sb.rpc('delete_my_account'); }).then(function (r) {
        if (r.error) { b.disabled = false; toast(/physio_account/.test(r.error.message) ? 'Mit dieser E-Mail gibt es auch ein Physio-Konto. Bitte melde dich bei uns.' : 'Das hat nicht geklappt. Bitte später erneut versuchen.'); return; }
        try { localStorage.removeItem(lkey()); localStorage.removeItem('pp_role'); indexedDB.deleteDatabase('pp-student'); } catch (e) {}
        cloudOk = false; clearTimeout(saveT); sb.auth.signOut({ scope: 'local' }).then(function () { location.href = '/app/?rolle=1'; });
      });
  }
  document.addEventListener('submit', function (e) {
    var f = e.target, k = f.getAttribute('data-f'); if (f.getAttribute('data-ntf')) { e.preventDefault(); NT.absenden(f); return; } if ($('ned') && $('ned').contains(f)) return; if (!k) return; e.preventDefault();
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
    Promise.all([pullCloud(), loadPlus(), NT.lade()]).then(function () { S.booted = true; if (S.user && S.data) { gastDazu(g); checkAch(true); } render(); weiter(); });
    if (/[?&]abo=ok/.test(location.search)) { toast('Danke! Student Plus wird freigeschaltet …'); var n = 0; var poll = setInterval(function () { loadPlus().then(function () { if (S.plus || ++n > 10) { clearInterval(poll); render(); if (S.plus) toast('Student Plus ist aktiv'); } }); }, 2500); history.replaceState(null, '', location.pathname + location.hash); }
    if (/[?&]abo=abbruch/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
  }
  sb.auth.onAuthStateChange(function (ev, session) {
    if (ev === 'PASSWORD_RECOVERY') { S.booted = true; if (S.auth !== 'newpw') { S.auth = 'newpw'; render(); } return; }
    if ((ev === 'SIGNED_IN' || ev === 'TOKEN_REFRESHED') && session && S.auth !== 'newpw' && (!S.user || S.user.id !== session.user.id)) { S.booted = false; render(); enter(session.user); }
    if (ev === 'SIGNED_OUT') { if (S.user) NT.zu(true); S.user = null; S.booted = true; render(); }
  });
  // Angemeldet bleiben – auch wenn beim Öffnen kurz das Netz fehlt
  ppAuth.init({ sb: function () { return sb; }, redirect: location.origin + '/student/', lang: login.lang, before: function () { try { localStorage.setItem('pp_role', 'student'); localStorage.setItem('pp_nokeep_student', '0'); sessionStorage.setItem('pp_alive', '1'); } catch (e) {} }, fail: function (m) { login.say(m); } });
  if (ppAuth.link && ppAuth.link.kind === 'reset') { S.auth = 'newpw'; S.booted = true; }
  window.ppSession(sb, 'pp-student-auth', 'student', function (s) {
    if (S.auth === 'newpw') return;
    setTimeout(geteilt, 0);
    if (s) { if (!S.user) enter(s.user); return; } if (S.user) return;
    S.booted = true; render(); if (location.hash.indexOf('#teilen=') === 0) return;
    // Schon einmal hier angemeldet gewesen, Link aus einer E-Mail oder Rückkehr von einer gesperrten Seite → Anmeldung gleich zeigen
    var w = null; try { w = sessionStorage.getItem('st_nach'); if (!w && Object.keys(localStorage).some(function (k) { return /^st_data_(?!x$)/.test(k); })) w = 'war'; } catch (e) {}
    if (w === 'anatomie') konto('anatomie'); else if (w === 'war' || (ppAuth.link && ppAuth.link.kind !== 'reset')) login.show('login', '', true);
  });
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/student/sw.js').catch(function () {});
})();
