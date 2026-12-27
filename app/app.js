// PhysioPro – Patienten-App
(function () {
  'use strict';
  var SUPABASE_URL = 'https://unqodusmfnioetpcexab.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_RFxVfL9WzzbMAZgmI15FZw_7rrAI1B8';
  var L = window.LP_I18N;
  var LANGS = ['de', 'de-CH', 'fr', 'it', 'en', 'es', 'ar', 'tr', 'uk', 'ru', 'pl', 'ka'];
  function deut() { return lang === 'de' || lang === 'de-CH'; }

  // Das App-Symbol öffnet immer /app/. Physios und Studierende direkt in ihren Bereich schicken, wo ihre Anmeldung gespeichert ist.
  (function () {
    try {
      var has = function (k) { return /"refresh_token"\s*:\s*"[^"]/.test(localStorage.getItem(k) || ''); };
      if (/[?&]rolle=/.test(location.search)) { setRole(null); history.replaceState(null, '', location.pathname); return; }
      if (/[?&]physio=/.test(location.search)) { if (role() !== 'patient') setRole('patient'); return; }
      if (!role()) { if (has('lp-patient-auth')) setRole('patient'); else if (has('sb-unqodusmfnioetpcexab-auth-token')) setRole('physio'); else if (has('pp-student-auth')) setRole('student'); }
    } catch (e) {}
  })();
  // Als Physio oder Student/in nur umgesehen, ohne Konto auf diesem Gerät: Rolle vergessen, damit man wieder frei wählen kann
  function nurGast() {
    try {
      if ((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone) return false;
      var g = function (k) { return localStorage.getItem(k) || ''; }, tk = /"refresh_token"\s*:\s*"[^"]/;
      if (tk.test(g('sb-unqodusmfnioetpcexab-auth-token')) || tk.test(g('pp-student-auth')) || g('physio_owner_uid') || g('pp_praxis')) return false;
      if (['patienten', 'termine', 'rechnungen', 'protokolle'].some(function (k) { var v = g('physio_' + k).trim(); return v && !/^(\[\]|\{\}|null)$/.test(v); })) return false;
      if (Object.keys(localStorage).some(function (k) { return /^st_data_(?!x$)/.test(k); })) return false;
      localStorage.removeItem('pp_role'); return true;
    } catch (e) { return false; }
  }
  if (!(window.ppAuth && ppAuth.link) && !/type=recovery|access_token=/.test(location.hash) && (role() === 'student' || role() === 'physio') && !nurGast()) { location.replace(role() === 'student' ? '/student/' : '/?physio=1'); return; }
  var app = document.getElementById('app');
  var insPick = false, langPick = false;
  var ratings = {}, reviews = {}, lastView = null, signed = [], sgs = null, signKasse = '', sb = null, user = null, link = null, items = [], note = '', logs = [], msgs = [], appts = [];
  var VIDEO_BASE = 'https://meet.ffmuc.net/';
  var bk = null, incoming = null, seenCall = {};
  var chatOpen = null, chatList = null, oldMsgs = [], calFor = null, prOpen = false, delOpen = false, qrInfo = null;
  var links = [], tinfo = {}, disc = { q: '', all: null, list: null, geo: null, busy: false, msg: '' }, tprof = null, consent = null;
  function role() { try { return localStorage.getItem('pp_role'); } catch (e) { return null; } }
  function setRole(r) { try { if (r) localStorage.setItem('pp_role', r); else localStorage.removeItem('pp_role'); } catch (e) {} }
  var view = (function () { try { var v = sessionStorage.getItem('lp_view'); return /^(home|appts|progress|chat|avatar|ich)$/.test(v || '') ? v : 'home'; } catch (e) { return 'home'; } })(), exId = null, pain = null, celebrate = null, sheet = false, authMode = 'choose', authMsg = '', authOk = false;
  var toastTimer = null, pollTimer = null, booting = true;
  // Ohne Konto umsehen: Das Konto kommt erst, wenn man eine Physio gewählt hat (Termin oder Nachricht).
  // authOpen = Anmeldung sichtbar, nachher = was danach weitergeht. Wer schon verbunden war, sieht gleich die Anmeldung.
  var nachher = null, authOpen = (function () { try { return !!localStorage.getItem('lp_link') || /[?&]konto=1/.test(location.search); } catch (e) { return false; } })();
  function kontoFuer(act, id) {
    nachher = { act: act, id: id }; qrInfo = tinfo[id] || null; deepT = id;
    try { localStorage.setItem('lp_deepT', id); } catch (e) {}
    authOpen = true; authMode = 'signup'; authMsg = ''; render();
  }
  function authZu() { authOpen = false; authMsg = ''; qrInfo = null; if (nachher) { nachher = null; deepT = null; try { localStorage.removeItem('lp_deepT'); } catch (e) {} } render(); }

  // ── Hilfen ──
  function pickLang() {
    var saved = null; try { saved = localStorage.getItem('pp_lang') || localStorage.getItem('lp_lang'); } catch (e) {}
    if (saved && L[saved]) return saved;
    return 'de';
  }
  var lang = pickLang();
  // Eine Sprachwahl gilt für alle Teile von PhysioPro (Patienten, Physios, Studierende, 3D Anatomie)
  function merkLang() { try { localStorage.setItem('pp_lang', lang); localStorage.setItem('lp_lang', lang); localStorage.setItem('physio_uilang', JSON.stringify(lang)); } catch (e) {} }
  var LNAT = { de: 'Deutsch', en: 'English', es: 'Español', tr: 'Türkçe', ru: 'Русский', uk: 'Українська', pl: 'Polski', ka: 'ქართული', ar: 'العربية', fr: 'Français', it: 'Italiano' };
  function sprachWahl() { try { return !!(localStorage.getItem('pp_lang') || localStorage.getItem('lp_lang')); } catch (e) { return false; } }
  function langName(c) {
    c = String(c || '').toLowerCase();
    try { var n = new Intl.DisplayNames([lang], { type: 'language' }).of(c); if (n && n.toLowerCase() !== c) return n.charAt(0).toLocaleUpperCase(lang) + n.slice(1); } catch (e) {}
    return LNAT[c] || c.toUpperCase();
  }
  function t(k) { return (L[lang] && L[lang][k] !== undefined) ? L[lang][k] : L.de[k]; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today() { return dkey(new Date()); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return dkey(d); }
  function doneToday(id) { var d = today(); return logs.some(function (l) { return l.day === d && l.item_id === id; }); }
  function icon(name, size) {
    var s = size || 24, p = {
      check: '<path d="M5 12l5 5 9-10"/>',
      refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
      phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
      pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      dl: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
      clip: '<path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7L10 17.4a1.7 1.7 0 0 1-2.4-2.4L15.5 7"/>',
      home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
      chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
      flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z"/>',
      back: '<path d="M15 18l-6-6 6-6"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
      send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
      dumb: '<path d="M6.5 6.5h11M6.5 17.5h11M3 9v6M21 9v6M6 6v12M18 6v12"/>',
      medal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
      pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
      cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
      video: '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
      pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
      nav: '<path d="M3 11l19-9-9 19-2-8-8-2z"/>',
      home2: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
      bolt: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
      shield: '<path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/>',
      star: '<path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/>',
      bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
      globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
      out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
      stop: '<circle cx="12" cy="12" r="9"/><path d="M6.5 6.5l11 11"/>',
    }[name];
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  function toast(txt) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'toast'; el.textContent = txt; document.body.appendChild(el);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.remove(); }, 2200);
  }

  // ── Daten ──
  function streak() {
    var days = {}; logs.forEach(function (l) { days[l.day] = true; });
    return PPWoche.streak(days, itemsAll);
  }
  function bestStreak() {
    var ds = {}; logs.forEach(function (l) { ds[l.day] = 1; });
    return Math.max(PPWoche.best(ds, itemsAll), streak());
  }
  function loadAll() {
    return Promise.all([
      sb.from('pt_plans').select('items, note').eq('link_id', link.id).maybeSingle(),
      sb.from('pt_logs').select('day, item_id, pain').eq('link_id', link.id).gte('day', addDays(-90)).order('day'),
      sb.from('pt_messages').select('id, from_physio, body, created_at, read_at, file_path, file_type, file_name').eq('link_id', link.id).order('created_at', { ascending: false }).limit(300),
      sb.from('pt_appts').select('*').eq('link_id', link.id).gte('datum', today()).order('datum').order('zeit'),
      sb.from('pt_consents').select('id, kind, version, title, body, signed_name, signature, accepted_at').eq('link_id', link.id).order('accepted_at')
    ]).then(function (r) {
      signed = (r[4] && r[4].data) || [];
      appts = apApply((r[3] && r[3].data) || []);
      itemsOrig = (r[0].data && Array.isArray(r[0].data.items)) ? r[0].data.items : [];
      noteOrig = (r[0].data && r[0].data.note) || '';
      trItems();
      logs = r[1].data || [];
      msgs = (r[2].data || []).slice().reverse();
      planSig = JSON.stringify([itemsOrig, noteOrig]); apptSig = JSON.stringify((r[3] && r[3].data) || []) + JSON.stringify(apPend());
      updateBadge();
    });
  }
  // ── Übersetzen: Übungen, Notiz, Nachrichten, Dokumente (in die Sprache des Patienten) ──
  var itemsOrig = [], noteOrig = '', trMap = {}, trLang = '', showOrig = false, msgTr = {};
  function trLoad() { if (trLang === lang) return; trLang = lang; try { trMap = JSON.parse(localStorage.getItem('lp_tr2_' + lang) || '{}') || {}; } catch (e) { trMap = {}; } }
  function trSave() { try { var k = Object.keys(trMap); if (k.length > 600) k.slice(0, k.length - 600).forEach(function (x) { delete trMap[x]; }); localStorage.setItem('lp_tr2_' + lang, JSON.stringify(trMap)); } catch (e) {} }
  function trOn() { return !deut(); }
  function applyTr() {
    try { localStorage.setItem('pp_ba_ex', JSON.stringify(itemsOrig.map(function (x) { return { name: x.name, cat: x.cat || '' }; }))); } catch (e) {}
    trLoad();
    var use = trOn() && !showOrig;
    if (lang === 'de-CH') { var ss = function (z) { return typeof z === 'string' ? z.replace(/ß/g, 'ss') : z; }; itemsAll = itemsOrig.map(function (x) { return Object.assign({}, x, { name: ss(x.name), desc: ss(x.desc), sets: ss(x.sets) }); }); dayItems(); note = ss(noteOrig); return; }
    itemsAll = itemsOrig.map(function (x) {
      if (!use) return x;
      var y = {}; for (var k in x) y[k] = x[k];
      ['name', 'desc', 'sets'].forEach(function (f) { if (y[f] && trMap[y[f]] != null) y[f] = trMap[y[f]]; });
      if (x.wd) { y.wd = {}; Object.keys(x.wd).forEach(function (d) { var v = x.wd[d]; y.wd[d] = v && trMap[v] != null ? trMap[v] : v; }); }
      return y;
    });
    dayItems();
    note = use && noteOrig && trMap[noteOrig] != null ? trMap[noteOrig] : noteOrig;
  }
  // Ist die Übersetzung noch (teilweise) Deutsch? Kurze Namen und Fremdwörter dürfen gleich bleiben
  function nochDe(a, b) {
    if (!b || !String(b).trim()) return true; a = String(a).trim(); b = String(b).trim();
    if (a === b) return /[äöüß]|(^|[^a-z])(der|die|das|und|nicht|mit|bei|im|auf|für|pro|den|dem)(?![a-zà-ÿ])/i.test(a);
    function wo(t) { return String(t).toLowerCase().match(/[a-zäöüß]{5,}/g) || []; } var A = wo(a).filter(function (w, i, L) { return L.indexOf(w) === i; }), B = wo(b); if (A.length > 3 && A.filter(function (w) { return B.indexOf(w) >= 0; }).length / A.length > .35) return true;
    var n = {}; (b.toLowerCase().match(/(^|[^a-zà-ÿ])(der|das|und|nicht|wenn|oder|wird|einen|auf|mit|bei|dem|ist|eine|ein|zu)(?![a-zà-ÿ])/g) || []).forEach(function (w) { n[w.replace(/[^a-z]/g, '')] = 1; });
    return !!n.und || Object.keys(n).length > 1;
  }
  function trFetch(texts) {
    trLoad();
    var seen = {}, need = texts.filter(function (x) { if (!x || !String(x).trim() || trMap[x] != null || seen[x]) return false; seen[x] = 1; return true; });
    if (!need.length || !sb || !user) return Promise.resolve(false);
    var L = lang, chunks = [];
    for (var i = 0; i < need.length; i += 25) chunks.push(need.slice(i, i + 25));
    return Promise.all(chunks.map(function (c) {
      return sb.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: L, texts: c } }).then(function (r) {
        var out = r.data && r.data.texts; if (!out || L !== lang) return;
        var nochmal = [];
        c.forEach(function (src, k) { if (nochDe(src, out[k])) nochmal.push(src); else trMap[src] = out[k]; });
        // Unübersetzt zurückgekommen: einzeln erneut anfragen (Leerzeichen am Ende erzwingen einen neuen Versuch)
        return Promise.all(nochmal.map(function (src) {
          var z = 0; function hol() { z++; return sb.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: L, texts: [src + '    '.slice(0, z)] } }).then(function (q) { var y = q.data && q.data.texts && q.data.texts[0]; if (L !== lang) return; if (y && !nochDe(src, y)) trMap[src] = y.trim(); else if (z < 4) return hol(); }, function () {}); }
          return hol().then(function () { // lange Texte: Satz für Satz
            if (trMap[src] != null || L !== lang || String(src).length < 150) return; var S = String(src).match(/[^.!?]+[.!?]*\s*/g) || [];
            return Promise.all(S.map(function (s) {
              var v = 0, k = s.trim(); if (!k) return s;
              function ein() { return sb.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: L, texts: [k + '    '.slice(0, v)] } }).then(function (q) { var y = q.data && q.data.texts && q.data.texts[0]; if (y && !nochDe(k, y)) return y.trim() + (/\n/.test(s) ? '\n' : ' '); if (y && v++ < 3) return ein(); return null; }, function () { return null; }); }
              return ein();
            })).then(function (O) { if (L === lang && O.every(function (o) { return o != null; })) trMap[src] = O.join('').trim(); });
          });
        }));
      });
    })).then(function () { trSave(); return true; }).catch(function () { return false; });
  }
  // Profiltexte sind öffentlich: Übersetzung auch ohne Konto (der Server prüft, dass der Text im Profil steht)
  var pfAsk = {}, pfZeit = 0;
  function pf(x, s) {
    if (!s) return ''; var f = ppKat.fach(s, lang); if (f != null) return f; trLoad(); s = String(s);
    if (trMap[s] != null) return trMap[s];
    var id = x && x.id, k = lang + '|' + s; if (!id || !sb || pfAsk[k]) return s; pfAsk[k] = 1;
    var L0 = lang; sb.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: L0, wissen: 'profil-' + id, texts: [s] } }).then(function (r) {
      var y = r.data && r.data.texts && r.data.texts[0]; if (!y || L0 !== lang) return; trMap[s] = y.trim(); trSave(); clearTimeout(pfZeit); pfZeit = setTimeout(function () { if (/^(find|tprof|book)$/.test(view) && !document.activeElement.matches('input,textarea')) render(); }, 250);
    }, function () {});
    return s;
  }
  function trItems() {
    applyTr();
    if (!trOn()) return;
    var texts = [noteOrig];
    itemsOrig.forEach(function (x) { texts.push(x.name, x.desc, x.sets); if (x.wd) Object.keys(x.wd).forEach(function (d) { if (texts.indexOf(x.wd[d]) < 0) texts.push(x.wd[d]); }); });
    trFetch(texts).then(function (ch) { if (ch) { applyTr(); render(); } });
  }
  function minT() { return { ka: 'წთ', ar: 'د', uk: 'хв', ru: 'мин', tr: 'dk' }[lang] || 'min'; }
  function trBody(m) { return trOn() && !msgTr[m.id] && trMap[m.body] != null ? trMap[m.body] : null; }
  var trMsgBusy = false;
  function trMsgsAuto() {
    if (!trOn() || trMsgBusy) return; trLoad();
    var need = msgs.filter(function (m) { return m.from_physio && m.body && !m.file_type && !/^(📹|📅|✅|💝|📷|🎬|📎|🛑|✍️)/.test(m.body) && trMap[m.body] == null; }).slice(-40).map(function (m) { return m.body; });
    if (!need.length) return; trMsgBusy = true;
    trFetch(need).then(function (ch) { trMsgBusy = false; if (ch && inChat() && !sgs) { var cw = document.querySelector('.chatv .chatwrap'), b = !cw || cw.scrollHeight - cw.scrollTop - cw.clientHeight < 80; render(); if (b) scrollChat(); } });
  }
  function deDay(d) { try { var r = new Date(d + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); return r; } catch (e) { return d; } }
  // Systemnachrichten: gespeichert auf Deutsch (für die Physio), angezeigt in der App-Sprache
  function sysBody(m) {
    var b = String(m.body || ''), x;
    if (deut()) return null;
    if (m.file_type === 'appt') { try { var i = JSON.parse(m.file_name || '{}'); return i.act === 'cancel' ? t('apMsgCancel').replace('{d}', dayLabel(i.datum, true) + ', ' + i.zeit) : t('apMsgMove').replace('{d}', dayLabel(i.datum, true) + ', ' + i.zeit).replace('{n}', dayLabel(i.neu_datum, true) + ', ' + i.neu_zeit); } catch (e) { return null; } }
    if ((x = b.match(/^✅ Alle Übungen von heute geschafft \((\d+)\/(\d+)\)!/))) return '✅ ' + t('sysAll').replace('{n}', x[1]).replace('{m}', x[2]) + (/📅/.test(b) ? '\n📅 ' + t('sysAskAppt') : '');
    if ((x = b.match(/^🛑 Therapie beendet – Grund: ([\s\S]*)$/))) return '🛑 ' + t('sysEnded') + ': ' + x[1];
    if ((x = b.match(/^📹 Videoanruf: (\S+)/))) return '📹 ' + t('videoCall') + ': ' + x[1];
    if ((x = b.match(/^✍️ Dokumente unterschrieben: ([\s\S]*)$/))) return '✍️ ' + t('docSignedMsg') + ': ' + x[1];
    if ((x = b.match(/^💝 Trinkgeld von (.+?) – Danke!/))) return '💝 ' + t('sysTip').replace('{a}', x[1]);
    if ((x = b.match(/^📅 Termin abgesagt: ([\s\S]*)$/))) return '📅 ' + t('sysApptCancelled') + ': ' + x[1];
    return null;
  }
  // ── Live-Aktualisierung: Nachrichten, Übungen, Termine (ohne App neu zu öffnen) ──
  var planSig = '', apptSig = '', otherUnread = 0, liveCh = null, kickT = null, refreshing = false;
  function msgSig(a) { a = a.filter(function (m) { return String(m.id).indexOf('tmp') !== 0; }); return a.length + ':' + (a.length ? a[a.length - 1].id : '') + ':' + a.filter(function (m) { return m.read_at; }).length; }
  function nearBottom() { return window.innerHeight + window.scrollY > document.body.scrollHeight - 160; }
  function loadMsgs() { return refreshAll(); }
  function refreshAll() {
    if (!link || !sb || !user || refreshing) return Promise.resolve();
    refreshing = true;
    var L0 = link, others = links.filter(function (l) { return l.id !== L0.id; }).map(function (l) { return l.id; });
    return Promise.all([
      sb.from('pt_messages').select('id, from_physio, body, created_at, read_at, file_path, file_type, file_name').eq('link_id', L0.id).order('created_at', { ascending: false }).limit(300),
      sb.from('pt_plans').select('items, note').eq('link_id', L0.id).maybeSingle(),
      sb.from('pt_appts').select('*').eq('link_id', L0.id).gte('datum', today()).order('datum').order('zeit'),
      others.length ? sb.from('pt_messages').select('id').in('link_id', others).eq('from_physio', true).is('read_at', null) : Promise.resolve({ data: [] })
    ]).then(function (r) {
      refreshing = false;
      if (link !== L0) return;
      var changed = false, newMsg = false, newEx = false, newAp = false, wasBottom = nearBottom();
      if (r[0].data) {
        var nm = r[0].data.slice().reverse();
        if (msgSig(nm) !== msgSig(msgs)) {
          newMsg = nm.some(function (m) { return m.from_physio && !m.read_at && !msgs.some(function (x) { return x.id === m.id; }); });
          var pend = msgs.filter(function (m) { return String(m.id).indexOf('tmp') === 0; });
          msgs = nm.concat(pend); changed = true; checkCall();
        }
      }
      if (!r[1].error) {
        var it = (r[1].data && Array.isArray(r[1].data.items)) ? r[1].data.items : [], nt = (r[1].data && r[1].data.note) || '', ps = JSON.stringify([it, nt]);
        if (ps !== planSig) { newEx = planSig !== ''; planSig = ps; itemsOrig = it; noteOrig = nt; trItems(); changed = true; }
      }
      if (r[2].data) { var as = JSON.stringify(r[2].data) + JSON.stringify(apPend()); if (as !== apptSig) { newAp = apptSig !== ''; apptSig = as; appts = apApply(r[2].data); changed = true; } }
      var ou = (r[3] && r[3].data) ? r[3].data.length : 0; if (ou !== otherUnread) { otherUnread = ou; changed = true; if (view === 'chat' && !chatOpen) loadChats(); }
      if (changed) {
        if (inChat()) markRead();
        var typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.id !== 'cmsg';
        if (!typing && !sgs) { renderBg(); if (inChat() && (wasBottom || newMsg)) scrollChat(); }
      }
      if (newMsg && view === 'chat' && !chatOpen) loadChats();
      if (newMsg && !inChat()) { toast(t('newMsg')); try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} }
      else if (newEx && view !== 'chat') toast(t('newEx'));
      else if (newAp && view !== 'chat') toast(t('newAppt'));
      updateBadge();
    }, function () { refreshing = false; });
  }
  function kick() { clearTimeout(kickT); kickT = setTimeout(refreshAll, 250); }
  function live() {
    try { if (liveCh) sb.removeChannel(liveCh); } catch (e) {}
    liveCh = null; if (!link || !sb.channel) return;
    var f = 'link_id=eq.' + link.id;
    try {
      liveCh = sb.channel('pt-' + link.id)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pt_messages', filter: f }, kick)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pt_plans', filter: f }, kick)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pt_appts', filter: f }, kick)
        .subscribe();
    } catch (e) { liveCh = null; }
  }
  function updateBadge() {
    var n = (link ? unread() : 0) + otherUnread;
    try { if (navigator.setAppBadge) { if (n) navigator.setAppBadge(n).catch(function () {}); else navigator.clearAppBadge().catch(function () {}); } } catch (e) {}
    try { document.title = (n ? '(' + n + ') ' : '') + 'PhysioPro'; } catch (e) {}
  }
  function checkCall() {
    var c = msgs.filter(function (m) { return m.from_physio && /^📹/.test(m.body || '') && Date.now() - new Date(m.created_at).getTime() < 90000 && !seenCall[m.id]; }).pop();
    if (c) { seenCall[c.id] = 1; var u = (String(c.body).match(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9-]+/) || [''])[0]; if (u) { incoming = { url: u }; render(); try { navigator.vibrate && navigator.vibrate([600, 200, 600, 200, 600]); } catch (e) {} } }
  }
  // Ist gerade ein (laufender) Chat offen – und nicht nur die Chat-Übersicht?
  function inChat() { return view === 'chat' && !!link && chatOpen === link.id; }
  function openChat(id) {
    var l = links.filter(function (x) { return x.id === id; })[0]; chatOpen = id; view = 'chat';
    if (l) { var go = function () { markRead(); render(); scrollChat(); loadChats(); }; if (link && link.id === id) go(); else { render(); useLink(l).then(go); } return; }
    oldMsgs = null; render();
    sb.from('pt_messages').select('id, from_physio, body, created_at, read_at, file_path, file_type, file_name').eq('link_id', id).order('created_at', { ascending: false }).limit(300).then(function (r) { if (chatOpen !== id) return; oldMsgs = (r.data || []).slice().reverse(); render(); scrollChat(); });
  }
  function loadChats() {
    if (!sb || !user) return Promise.resolve();
    return sb.rpc('pt_chats').then(function (r) {
      if (r.error || !Array.isArray(r.data)) { if (!chatList) chatList = links.map(function (l) { var x = tinfo[l.physio_id] || {}; return { link_id: l.id, physio_id: l.physio_id, active: true, name: x.name || 'Physio', photo_url: x.photo_url, last_at: l.created_at, unread: 0 }; }); }
      else chatList = r.data;
      if (view === 'chat' && !chatOpen) render();
    });
  }
  function unread() { return msgs.filter(function (m) { return m.from_physio && !m.read_at; }).length; }
  function markRead() {
    var ids = msgs.filter(function (m) { return m.from_physio && !m.read_at; }).map(function (m) { return m.id; });
    if (!ids.length) return;
    var now = new Date().toISOString();
    msgs.forEach(function (m) { if (ids.indexOf(m.id) >= 0) m.read_at = now; });
    sb.from('pt_messages').update({ read_at: now }).in('id', ids).then(function () {});
    updateBadge();
  }

  // ── Aktionen ──
  function setDone(id, painVal, fromDetail) {
    var d = today();
    var existing = logs.filter(function (l) { return l.day === d && l.item_id === id; })[0];
    var row = { link_id: link.id, day: d, item_id: id, pain: painVal == null ? null : painVal };
    var before = items.filter(function (x) { return doneToday(x.id); }).length;
    if (existing) existing.pain = row.pain; else logs.push({ day: d, item_id: id, pain: row.pain });
    var after = items.filter(function (x) { return doneToday(x.id); }).length;
    sb.from('pt_logs').upsert(row, { onConflict: 'link_id,day,item_id' }).then(function (r) { if (r.error) { toast(r.error.message); } });
    if (after === items.length && before < items.length && items.length) allDoneMsg();
    var lvAfter = levelOf(xpTotal()), lvBefore = existing ? lvAfter : levelOf(xpTotal() - 10);
    if (lvAfter > lvBefore) celebrate = { levelUp: lvAfter, pain: painVal };
    else if (after === items.length && before < items.length) celebrate = { all: true, pain: painVal };
    else if (fromDetail) celebrate = { all: false, pain: painVal };
    else { var ts = t('toasts'); toast(ts[Math.max(0, after - 1) % ts.length] + ' +10 ' + t('xpT')); }
    render();
  }
  function hasNextAppt() { return (appts || []).some(function (a) { return a.datum >= today(); }); }
  function allDoneMsg() {
    var k = 'lp_alldone_' + link.id + '_' + today(); try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) {}
    var body = '✅ Alle Übungen von heute geschafft (' + items.length + '/' + items.length + ')!' + (hasNextAppt() ? '' : '\n📅 Zeit für einen Termin, um über das Training zu sprechen?');
    sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: body }).select('id, created_at').single().then(function (r) {
      if (r.data) { msgs.push({ id: r.data.id, from_physio: false, body: body, created_at: r.data.created_at }); sb.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {}); }
    });
  }
  function undo(id) {
    var d = today();
    logs = logs.filter(function (l) { return !(l.day === d && l.item_id === id); });
    sb.from('pt_logs').delete().eq('link_id', link.id).eq('day', d).eq('item_id', id).then(function () {});
    render();
  }
  // ── Therapie beenden → Bewertung → neue Physio ──
  var END_DE = { r1: 'Ziel erreicht', r2: 'Nicht zufrieden', r3: 'Umzug / zu weit weg', r4: 'Anderer Grund' };
  function endOpen() {
    if (!link) return;
    var L = link, ti = tinfo[L.physio_id] || {}, nm = ti.name || 'Physio', fn = nm.split(' ')[0];
    var el = sgEl(), st = { reason: 'r1', stars: 0, tags: {} };
    var dset = {}; logs.forEach(function (l) { dset[l.day] = 1; });
    var pl = logs.filter(function (l) { return l.pain != null; }).sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    var sum = { done: logs.length, days: Object.keys(dset).length, xp: xpTotal(), lv: levelOf(xpTotal()), p0: pl.length ? pl[0].pain : null, p1: pl.length ? pl[pl.length - 1].pain : null, badges: badgeList(streak(), xpTotal(), 0, 0).filter(function (b) { return b[2]; }) };
    function s1() {
      el.innerHTML = '<div class="sg"><div class="sg-top"><button class="sg-x" data-en="x" aria-label="' + esc(t('close')) + '">' + icon('x', 22) + '</button><b style="flex:1">' + esc(t('endT')) + '</b></div><div class="sg-in endf">' +
        '<p class="mu" style="font-weight:700;margin:0 0 12px">' + esc(t('endSub').replace('{name}', nm)) + '</p>' +
        ['r1', 'r2', 'r3', 'r4'].map(function (k) { return '<button class="endr' + (st.reason === k ? ' on' : '') + '" data-en="r" data-k="' + k + '"><i></i><span><b>' + esc(t('end_' + k)) + '</b>' + (t('end_' + k + 's') ? '<small>' + esc(t('end_' + k + 's')) + '</small>' : '') + '</span></button>'; }).join('') +
        '<label class="field">' + esc(t('endNote')) + '<textarea id="endnote" rows="2"></textarea></label>' +
        '<div class="endinfo">' + esc(t('endInfo')) + '</div><div class="msg" id="endmsg"></div>' +
        '<button class="btn endbtn" data-en="go">' + esc(t('endT')) + '</button><button class="btn link" data-en="x">' + esc(t('cancelT')) + '</button></div></div>';
    }
    function s2() {
      var lbl = ['', t('rl1'), t('rl2'), t('rl3'), t('rl4'), t('rl5')][st.stars] || '';
      el.innerHTML = '<div class="sg"><div class="sg-in endf" style="text-align:center;padding-top:30px">' + avatar(ti, 76) +
        '<h2 style="margin:14px 0 6px">' + esc(t('rateT').replace('{name}', fn)) + '</h2><div class="rstars">' + [1, 2, 3, 4, 5].map(function (i) { return '<button data-en="s" data-v="' + i + '" aria-label="' + i + '"><svg width="46" height="46" viewBox="0 0 24 24" fill="' + (st.stars >= i ? '#F5A524' : '#DAD5CC') + '" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg></button>'; }).join('') + '</div>' +
        '<div class="rlbl">' + esc(lbl) + '</div><div style="text-align:left"><b>' + esc(t('rateGood')) + '</b><div class="rtags">' +
        ['tg1', 'tg2', 'tg3', 'tg4', 'tg5'].map(function (g) { return '<button data-en="t" data-g="' + g + '" class="' + (st.tags[g] ? 'on' : '') + '">' + (st.tags[g] ? '✓ ' : '') + esc(t(g)) + '</button>'; }).join('') + '</div>' +
        '<label class="field">' + esc(t('rateComment')) + '<textarea id="rcom" rows="3"></textarea></label>' +
        '<label class="sg-ok"><input type="checkbox" id="rpub" checked><span>' + esc(t('ratePublic')) + '</span></label><div class="msg" id="endmsg"></div></div>' +
        '<button class="btn" data-en="send">' + esc(t('rateSend')) + '</button><button class="btn link" data-en="skip">' + esc(t('rateSkip')) + '</button></div></div>';
    }
    function s3() {
      var pain = sum.p0 != null && sum.p1 != null ? '<div class="sumc"><b>' + sum.p0 + ' → ' + sum.p1 + '</b><small>' + esc(t('sumPain')) + '</small></div>' : '';
      el.innerHTML = '<div class="sg"><div class="sg-in endf"><button class="btn" data-en="find">' + icon('search', 20) + ' ' + esc(t('findPhysio')) + '</button>' +
        '<div class="sumhead"><div class="big">' + icon('check', 34) + '</div><h2>' + esc(t('sumT').replace('{name}', fn)) + '</h2><p class="mu" style="font-weight:700">' + esc(t('thanksSub')) + '</p></div>' +
        '<div class="sumg"><div class="sumc"><b>' + sum.done + '</b><small>' + esc(t('sumDone')) + '</small></div><div class="sumc"><b>' + sum.days + '</b><small>' + esc(t('sumDays')) + '</small></div>' +
        '<div class="sumc"><b>' + sum.xp + '</b><small>' + esc(t('xpT')) + ' · ' + esc(t('levelT')) + ' ' + sum.lv + '</small></div>' + pain + '</div>' +
        (sum.badges.length ? '<h2 class="sec">' + esc(t('badgesT')) + '</h2><div class="badges">' + sum.badges.map(function (b) { return '<div class="badge on"><span>' + b[0] + '</span><small>' + esc(b[1]) + '</small></div>'; }).join('') + '</div>' : '') +
        '<button class="btn link" data-en="later">' + esc(t('later')) + '</button></div></div>';
    }
    function done(goFind) { sgClose(); claim().then(function () { if (goFind || !link) { view = 'find'; disc.list = null; } render(); }); }
    el.onclick = function (e) {
      var b = e.target.closest('[data-en]'); if (!b) return; var a = b.getAttribute('data-en');
      if (a === 'x') { sgClose(); render(); return; }
      if (a === 'r') { st.reason = b.getAttribute('data-k'); el.querySelectorAll('.endr').forEach(function (x) { x.classList.toggle('on', x === b); }); return; }
      if (a === 'go') {
        b.disabled = true; var note = (document.getElementById('endnote') || {}).value || '';
        sb.rpc('pt_end', { l: L.id, reason: END_DE[st.reason], note: note }).then(function (r) {
          if (r.error) { b.disabled = false; document.getElementById('endmsg').textContent = r.error.message; return; }
          try { localStorage.removeItem('lp_link'); } catch (x) {}
          s2();
        });
        return;
      }
      if (a === 's') { st.stars = parseInt(b.getAttribute('data-v'), 10); var c = (document.getElementById('rcom') || {}).value; s2(); if (c) document.getElementById('rcom').value = c; return; }
      if (a === 't') { var g = b.getAttribute('data-g'); if (st.tags[g]) delete st.tags[g]; else st.tags[g] = 1; b.classList.toggle('on', !!st.tags[g]); b.textContent = (st.tags[g] ? '✓ ' : '') + t(g); return; }
      if (a === 'send') {
        if (!st.stars) { document.getElementById('endmsg').textContent = t('rateNeed'); return; }
        b.disabled = true;
        sb.rpc('pt_review', { l: L.id, s: st.stars, t: Object.keys(st.tags), c: (document.getElementById('rcom') || {}).value || '', pub: !!(document.getElementById('rpub') || {}).checked }).then(function (r) {
          if (r.error) { b.disabled = false; document.getElementById('endmsg').textContent = r.error.message; return; }
          ratings = {}; disc.all = null; s3();
        });
        return;
      }
      if (a === 'skip') { s3(); return; }
      if (a === 'find') { done(true); return; }
      if (a === 'later') { done(false); return; }
    };
    s1();
  }
  function tipOpen() {
    var ti = (link && tinfo[link.physio_id]) || {}; if (!ti.pays_online) return;
    var el = document.getElementById('tipov'); if (!el) { el = document.createElement('div'); el.id = 'tipov'; document.body.appendChild(el); }
    var amt = 5;
    el.innerHTML = '<div class="tipsh"><button class="tipx" data-tp="x" aria-label="' + esc(t('close')) + '">✕</button><div class="tipbig">💝</div><h2>' + esc(t('tipH')) + '</h2><p class="mu" style="font-weight:700">' + esc(t('tipSub').replace('{name}', (ti.name || 'Physio').split(' ')[0])) + '</p>' +
      '<div class="tipam">' + [2, 5, 10, 20].map(function (a) { return '<button data-tp="a" data-v="' + a + '" class="' + (a === amt ? 'on' : '') + '">' + a + ' €</button>'; }).join('') + '</div>' +
      '<label class="field">' + esc(t('tipOther')) + '<input id="tipin" type="number" min="1" max="200" step="1" inputmode="numeric" placeholder="€"></label><div class="msg" id="tipmsg"></div>' +
      '<button class="btn" data-tp="pay">' + esc(t('tipPay')) + ' · <span id="tipsum">' + amt + '</span> €</button><p class="mu" style="text-align:center;font-size:.8rem;font-weight:700;margin:8px 0 0">' + esc(t('tipNote')) + '</p></div>';
    el.classList.add('show');
    el.onclick = function (e) {
      if (e.target === el) { el.classList.remove('show'); return; }
      var b = e.target.closest('[data-tp]'); if (!b) return; var a = b.getAttribute('data-tp');
      if (a === 'x') { el.classList.remove('show'); return; }
      if (a === 'a') { amt = parseInt(b.getAttribute('data-v'), 10); el.querySelectorAll('.tipam button').forEach(function (x) { x.classList.toggle('on', x === b); }); document.getElementById('tipin').value = ''; document.getElementById('tipsum').textContent = amt; return; }
      if (a === 'pay') {
        var c = parseInt(document.getElementById('tipin').value, 10); if (c >= 1 && c <= 200) amt = c;
        b.disabled = true; b.textContent = '…';
        sb.functions.invoke('buchung', { body: { action: 'tip', link_id: link.id, amount: amt } }).then(function (r) {
          var ctx = r.error && r.error.context, gj = ctx && ctx.json ? ctx.json().catch(function () { return null; }) : Promise.resolve(r.data);
          return gj.then(function (j) { j = j || r.data || {}; if (j.checkout_url) { location.href = j.checkout_url; return; } b.disabled = false; b.textContent = t('tipPay') + ' · ' + amt + ' €'; document.getElementById('tipmsg').textContent = j.error || t('bookErr'); });
        });
      }
    };
    el.oninput = function (e) { if (e.target.id === 'tipin') { var c = parseInt(e.target.value, 10); document.getElementById('tipsum').textContent = c > 0 ? c : amt; if (c > 0) el.querySelectorAll('.tipam button').forEach(function (x) { x.classList.remove('on'); }); } };
  }
  function sendSticker(k) {
    if (!window.PP_EMO || !link) return;
    var body = PP_EMO.bodyText(k), tmp = { id: 'tmp' + Date.now(), from_physio: false, body: body, file_type: 'sticker', file_name: k, created_at: new Date().toISOString() };
    msgs.push(tmp); render(); scrollChat();
    sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: body, file_type: 'sticker', file_name: k }).select('id').single().then(function (r) {
      if (r.error) { toast(r.error.message); return; }
      tmp.id = r.data.id; sb.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
    });
  }
  function sendFile(file) {
    if (!file || !window.PP_MEDIA) return;
    if (file.size > PP_MEDIA.MAX && !/^image\//.test(file.type)) { toast(t('tooBig')); return; }
    var isV = /^video\//.test(file.type), body = isV ? '🎬 ' + t('video') : '📷 ' + t('photo');
    var tmp = { id: 'tmp' + Date.now(), from_physio: false, body: body, created_at: new Date().toISOString(), uploading: true };
    msgs.push(tmp); render(); scrollChat();
    PP_MEDIA.upload(sb, link.id, file).then(function (f) {
      return sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: body, file_path: f.path, file_type: f.type, file_name: f.name }).select('id, file_path, file_type, file_name').single().then(function (r) {
        if (r.error) throw r.error;
        tmp.id = r.data.id; tmp.uploading = false; tmp.file_path = r.data.file_path; tmp.file_type = r.data.file_type; tmp.file_name = r.data.file_name;
        render(); scrollChat();
        sb.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
      });
    }).catch(function (e) {
      msgs = msgs.filter(function (m) { return m !== tmp; }); render();
      toast(e && e.message === 'too_big' ? t('tooBig') : (e && e.message) || 'Fehler');
    });
  }
  function sendMsg() {
    var ta = document.getElementById('cmsg'); if (!ta) return;
    var body = ta.value.trim(); if (!body) return;
    ta.value = '';
    var tmp = { id: 'tmp' + Date.now(), from_physio: false, body: body, created_at: new Date().toISOString() };
    msgs.push(tmp); render(); scrollChat();
    sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: body }).select('id').single().then(function (r) {
      if (r.error) { toast(r.error.message); return; }
      tmp.id = r.data.id;
      sb.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
    });
  }
  function scrollChat() { setTimeout(function () { var cw = document.querySelector('.chatv .chatwrap'); if (cw) cw.scrollTop = cw.scrollHeight; }, 30); }
  // Chat wie WhatsApp: Kopf und Eingabe bleiben stehen, nur die Nachrichten scrollen
  var chatPos = null;
  function fitChat() {
    var w = document.querySelector('.wrap.chatv'), cp = document.querySelector('.compose');
    document.documentElement.classList.toggle('lp-chatmode', !!w);
    if (!w) return;
    var r = app.getBoundingClientRect(), vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    w.style.left = r.left + 'px'; w.style.width = r.width + 'px';
    w.style.bottom = Math.max(0, (window.innerHeight - (cp ? cp.getBoundingClientRect().top : window.innerHeight))) + 'px';
    var cw = w.querySelector('.chatwrap'); if (cw) { if (!chatPos || chatPos.bottom) cw.scrollTop = cw.scrollHeight; else cw.scrollTop = chatPos.top; } chatPos = null;
  }
  window.addEventListener('resize', fitChat); if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { if (!document.querySelector('.wrap.chatv')) return; var nb = nearBottom(); fitChat(); if (nb) scrollChat(); }); // sonst springt die Seite, wenn iPhone/Android die Browserleiste ein- oder ausfährt

  function urlB64(b) { var p = '='.repeat((4 - b.length % 4) % 4); var s = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone; }
  // ── App installieren (PWA) ──
  var bip = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); bip = e; if (document.getElementById('instov')) instRender(false); });
  window.addEventListener('appinstalled', function () { bip = null; try { localStorage.setItem('lp_inst', 'done'); } catch (e) {} if (document.getElementById('instov')) instRender(true); });
  function iosDev() { return isIos() || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); }
  function inAppBrowser() { return /FBAN|FBAV|Instagram|Line\/|; wv\)|WhatsApp|Snapchat|TikTok/i.test(navigator.userAgent); }
  function isMobile() { return iosDev() || /android|mobile/i.test(navigator.userAgent); }
  var SHARE_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0F6B5C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-5px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  function instCss() {
    if (document.getElementById('instcss')) return;
    var st = document.createElement('style'); st.id = 'instcss';
    st.textContent = '#instov{position:fixed;inset:0;z-index:500;background:rgba(11,37,69,.55);display:flex;align-items:flex-end;justify-content:center;animation:instf .2s}' +
      '@keyframes instf{from{opacity:0}}@keyframes instu{from{transform:translateY(40px)}}' +
      '#instov .ib{background:#fff;color:#142A45;width:100%;max-width:480px;border-radius:26px 26px 0 0;padding:26px 22px calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px;text-align:center;animation:instu .25s}' +
      '@media(min-width:600px){#instov{align-items:center}#instov .ib{border-radius:26px}}' +
      '#instov .ii{flex:none;width:84px;height:84px;margin:0 auto;border-radius:22px;overflow:hidden;box-shadow:0 8px 24px rgba(19,49,92,.25)}#instov .ii img{width:100%;height:100%;display:block}' +
      '#instov h2{margin:0;font-size:1.35rem;font-weight:900}#instov p{margin:0;color:#4A5A72;line-height:1.5}' +
      '#instov ol{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px;text-align:left}' +
      '#instov li{display:flex;gap:12px;align-items:center;background:#F7F8FA;border-radius:14px;padding:12px 14px;font-weight:700;line-height:1.4}' +
      '#instov li b{flex:none;width:28px;height:28px;border-radius:50%;background:#1B2230;color:#fff;display:flex;align-items:center;justify-content:center;font-size:.9rem}' +
      '#instov .ibig{min-height:54px;font-size:1.05rem}#instov .inote{font-size:.85rem;background:#F7EFE3;color:#8A5A00;border-radius:12px;padding:10px 12px}' +
      '#instov .idev{display:grid;grid-template-columns:1fr 1fr;gap:10px}#instov .idev button{display:flex;flex-direction:column;align-items:center;gap:4px;border:2px solid #DDE1E7;background:#fff;border-radius:18px;padding:14px 8px;font:inherit;color:#1B2230;cursor:pointer}#instov .idev button.on{border-color:#1E3A5F;background:#E8EEF6}#instov .idev small{color:#4A5363}' +
      '#instov .ib{max-height:92vh;overflow-y:auto}' +
      '#instov .iok{font-weight:800;color:#17663A;background:#E8F7EE;border-radius:14px;padding:14px}';
    document.head.appendChild(st);
  }
  var instDev = null;
  var ADD_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0F6B5C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-5px"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var DOTS_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="#0F6B5C" aria-hidden="true" style="vertical-align:-5px"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
  function steps(a) { return '<ol>' + a.map(function (x, i) { return '<li><b>' + (i + 1) + '</b><span>' + x + '</span></li>'; }).join('') + '</ol>'; }
  function instRender(done) {
    var o = document.getElementById('instov'); if (!o) return;
    if (!instDev) instDev = iosDev() ? 'ios' : /android/i.test(navigator.userAgent) ? 'android' : null;
    var h = '<div class="ib" role="dialog" aria-modal="true" aria-label="' + esc(t('instTitle')) + '"><div class="ii"><img src="/icon-192.png" alt=""></div><h2>' + esc(t('instTitle')) + '</h2>';
    if (done) h += '<p class="iok">' + esc(t('instDone')) + '</p><button class="btn" data-i="close">OK</button>';
    else {
      h += '<p>' + esc(t('instSub')) + '</p>';
      h += '<div class="idev"><button class="' + (instDev === 'ios' ? 'on' : '') + '" data-i="dev" data-d="ios">' + icon('phone', 28) + '<b>iPhone / iPad</b><small>Safari</small></button>' +
        '<button class="' + (instDev === 'android' ? 'on' : '') + '" data-i="dev" data-d="android">' + icon('phone', 28) + '<b>Android</b><small>Chrome</small></button></div>';
      if (inAppBrowser()) h += '<p class="inote">' + esc(t('instInApp')) + '</p><button class="btn ibig" data-i="copy">' + esc(t('instCopy')) + '</button>';
      else if (instDev === 'ios') h += steps([esc(t('instI0')), esc(t('instI1')) + ' ' + SHARE_SVG, esc(t('instI2')) + ' ' + ADD_SVG, esc(t('instI3')), esc(t('instI4'))]) + '<p class="inote">' + esc(t('instIosNote')) + '</p>';
      else if (instDev === 'android') h += steps([esc(t('instA0')), esc(t('instA1')) + ' ' + DOTS_SVG, esc(t('instA2')), esc(t('instA3')), esc(t('instI4'))]);
      else h += '<p class="inote">' + esc(t('instPick')) + '</p>';
      h += '<button class="btn link" data-i="later">' + esc(t('instLater')) + '</button>';
    }
    o.innerHTML = h + '</div>';
  }
  function instOpen() {
    if (standalone() || document.getElementById('instov')) return;
    instCss();
    var o = document.createElement('div'); o.id = 'instov'; document.body.appendChild(o);
    try { document.body.style.overflow = 'hidden'; } catch (e) {}
    o.addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]');
      if (!b) { if (e.target === o) instClose(); return; }
      var a = b.getAttribute('data-i');
      if (a === 'install' && bip) {
        var p = bip; bip = null; p.prompt();
        p.userChoice.then(function (c) { if (c && c.outcome === 'accepted') { try { localStorage.setItem('lp_inst', 'done'); } catch (x) {} instRender(true); } else instRender(false); }).catch(function () { instRender(false); });
      } else if (a === 'dev') { instDev = b.getAttribute('data-d'); instRender(false);
      } else if (a === 'copy') {
        var u = location.origin + '/app/';
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast(t('instCopied')); }).catch(function () { window.prompt('', u); });
      } else instClose();
    });
    instRender(false);
    try { if (!localStorage.getItem('lp_inst')) localStorage.setItem('lp_inst', 'shown'); } catch (e) {}
  }
  // Ein Tipp → der Browser installiert die App direkt (Android/Chrome, Edge, Samsung, Laptop)
  function instDirect() {
    var p = bip; bip = null; if (!p) return instOpen();
    try { p.prompt(); } catch (e) { return instOpen(); }
    p.userChoice.then(function (c) { if (c && c.outcome === 'accepted') { try { localStorage.setItem('lp_inst', 'done'); } catch (x) {} toast(t('instDone')); } render(); }).catch(function () { render(); });
  }
  function instClose() { var o = document.getElementById('instov'); if (o) o.remove(); try { document.body.style.overflow = ''; } catch (e) {} }
  function instAuto() { try { if (!standalone() && !localStorage.getItem('lp_inst')) setTimeout(function () { if (view !== 'book' && !sgs) instOpen(); }, 1200); } catch (e) {} }

  function pushState() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return iosDev() && !standalone() ? 'ios' : 'na';
    return Notification.permission === 'granted' ? 'on' : Notification.permission === 'denied' ? 'denied' : 'ask';
  }
  function subscribePush() {
    return navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      return sb.functions.invoke('push', { method: 'GET' }).then(function (r) {
        var key = r.data && r.data.publicKey; if (!key) throw new Error('no key');
        function sub() { return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(key) }); }); }
        function save(s) { var j = s.toJSON(); return sb.from('push_subs').upsert({ endpoint: j.endpoint, user_id: user.id, sub: j }, { onConflict: 'endpoint' }); }
        return sub().then(function (s) {
          return save(s).then(function (r) {
            if (!r || !r.error) return r;
            // Gerät war vorher mit einem anderen Konto verbunden → neu abonnieren
            return s.unsubscribe().then(sub).then(save);
          });
        });
      });
    }).then(function (r) { if (r && r.error) throw r.error; try { localStorage.setItem('lp_push_ok', user.id); } catch (e) {} });
  }
  function enablePush() {
    var btns = [].slice.call(document.querySelectorAll('[data-a="push"]'));
    function busy(on) { btns.forEach(function (b) { b.disabled = on; b.style.opacity = on ? '.6' : ''; }); }
    function say(k, ok) { render(); var out = document.getElementById('pmsg'); if (out) { out.textContent = t(k); out.className = 'msg' + (ok ? ' ok' : ''); } toast(t(k)); }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { say(iosDev() && !standalone() ? 'notifIos' : 'notifFail'); return; }
    if (Notification.permission === 'denied') { say('pushDenS'); return; }
    busy(true);
    var asked = new Promise(function (res) { var p = Notification.requestPermission(function (x) { res(x); }); if (p && p.then) p.then(res, function () { res(Notification.permission); }); });
    function limit(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]); }
    asked.then(function (perm) {
      if (perm !== 'granted') { busy(false); say(perm === 'denied' ? 'pushDenS' : 'notifDenied'); return; }
      return limit(subscribePush(), 20000).then(function () { busy(false); say('notifOn', true); });
    }).catch(function () { busy(false); say('notifFail'); });
  }
  // Bereits erlaubt → Abo still erneuern (z. B. nach neuem Login oder abgelaufenem Abo)
  function autoPush() { if (user && pushState() === 'on') subscribePush().catch(function () {}); }
  function pushCard() {
    var st = pushState(); if (st === 'on' || st === 'na') return '';
    try { if (Date.now() - Number(localStorage.getItem('lp_push_later') || 0) < 3 * 86400000) return ''; } catch (e) {}
    var T = st === 'ios' ? ['pushIosT', 'pushIosS', 'instBtn', 'install'] : st === 'denied' ? ['pushDenT', 'pushDenS', '', ''] : ['pushT', 'pushS', 'pushBtn', 'push'];
    return '<div class="card" style="display:flex;gap:12px;align-items:flex-start;border:2px solid var(--g)"><div style="flex:0 0 auto;width:40px;height:40px;border-radius:12px;background:var(--g);color:#fff;display:grid;place-items:center">' + icon('bell', 22) + '</div>' +
      '<div style="flex:1"><b>' + esc(t(T[0])) + '</b><p class="mu" style="margin:4px 0 10px;font-size:.92rem">' + esc(t(T[1])) + '</p><div style="display:flex;gap:8px;flex-wrap:wrap">' +
      (T[3] ? '<button class="btn" style="width:auto;padding:10px 18px;min-height:44px" data-a="' + T[3] + '">' + esc(t(T[2])) + '</button>' : '') +
      '<button class="btn ghost" style="width:auto;padding:10px 18px;min-height:44px" data-a="pushlater">' + esc(t('later')) + '</button></div></div></div>';
  }

  // Gleich zu Beginn nach Benachrichtigungen fragen (einmal pro Sitzung, „Später“ = 3 Tage Ruhe)
  var pushAsked = false;
  function maybeAskPush() {
    if (pushAsked || !user || sgs || document.getElementById('pushov') || document.getElementById('sigov')) return;
    var st = pushState(); if (st !== 'ask' && st !== 'ios') return;
    try { if (Date.now() - Number(localStorage.getItem('lp_push_later') || 0) < 3 * 86400000) return; } catch (e) {}
    pushAsked = true;
    var ios = st === 'ios', el = document.createElement('div'); el.id = 'pushov'; el.className = 'ov'; el.style.zIndex = '85';
    el.innerHTML = '<div class="sheet push-sheet"><div class="push-ic">' + icon('bell', 30) + '</div><h2>' + esc(t(ios ? 'pushIosT' : 'pushT')) + '</h2><p>' + esc(t(ios ? 'pushIosS' : 'pushS')) + '</p>' +
      '<button class="btn" data-pa="go">' + esc(t(ios ? 'instBtn' : 'pushBtn')) + '</button><button class="btn ghost" data-pa="later">' + esc(t('later')) + '</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pa]'); if (!b && e.target !== el) return;
      var go = b && b.getAttribute('data-pa') === 'go'; el.remove();
      if (go) { if (ios) instOpen(); else enablePush(); }
      else { try { localStorage.setItem('lp_push_later', String(Date.now())); } catch (x) {} render(); }
    });
  }
  // ── Ansichten ──
  function linkify(h) { return h.replace(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9\-]+/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener" style="color:inherit;font-weight:800;text-decoration:underline">' + esc(t('joinVideo')) + '</a>'; }); }
  function roomFor() { return 'PhysioPro-' + String(link.id).replace(/-/g, '').slice(0, 20); }
  function startVideo() {
    var url = VIDEO_BASE + roomFor();
    if (window.ppVideo) ppVideo(url); else window.open(url, '_blank', 'noopener');
    sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: '📹 Videoanruf: ' + url }).select('id').single().then(function (r) {
      if (r.data) sb.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
      loadMsgs();
    });
  }
  // Termin absagen / verschieben → Nachricht an die Physio (PhysioPro übernimmt sie automatisch in den Kalender)
  // Absagen/Verschieben sofort sichtbar halten, bis die Praxis es übernommen hat (auch nach Neuladen)
  function apPend(o) { try { if (o === undefined) return JSON.parse(localStorage.getItem('pp_ap_pend') || '{}') || {}; localStorage.setItem('pp_ap_pend', JSON.stringify(o)); } catch (e) { return {}; } }
  function apApply(list) {
    var P = apPend(), ch = false, now = Date.now();
    var out = (list || []).filter(function (a) {
      var p = P[a.id]; if (!p) return true;
      if (now - p.at > 21 * 864e5) { delete P[a.id]; ch = true; return true; }
      if (a.status === 'abgesagt') { delete P[a.id]; ch = true; return false; }
      if (p.act === 'cancel') return false;
      if (p.act === 'move' && a.datum === p.nd && String(a.zeit).slice(0, 5) === p.nt) { delete P[a.id]; ch = true; }
      return true;
    }).map(function (a) {
      var p = P[a.id]; if (!p || p.act !== 'move') return a;
      var c = {}; for (var k in a) c[k] = a[k]; c.pend = { datum: a.datum, zeit: a.zeit }; c.datum = p.nd; c.zeit = p.nt; return c;
    }).filter(function (a) { return a.status !== 'abgesagt'; });
    var ids = {}; (list || []).forEach(function (a) { ids[a.id] = 1; });
    for (var k in P) if (!ids[k] && P[k].act === 'cancel') { delete P[k]; ch = true; }
    if (ch) apPend(P);
    out.sort(function (x, y) { return (x.datum + x.zeit) < (y.datum + y.zeit) ? -1 : 1; });
    return out;
  }
  var apMove = null;
  function apptMsg(act, ap, nd, nt) {
    if (!link) return;
    var info = { act: act, datum: ap.datum, zeit: ap.zeit, art: ap.art || '' };
    if (act === 'move') { info.neu_datum = nd; info.neu_zeit = nt; }
    var body = act === 'cancel' ? L.de.apMsgCancel.replace('{d}', deDay(ap.datum) + ', ' + ap.zeit)
      : L.de.apMsgMove.replace('{d}', deDay(ap.datum) + ', ' + ap.zeit).replace('{n}', deDay(nd) + ', ' + nt);
    sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: body, file_type: 'appt', file_name: JSON.stringify(info) }).select('id').single().then(function (r) {
      if (r.error) { toast(t('errNet')); return; }
      if (r.data) sb.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
      var P = apPend(); P[ap.id] = act === 'cancel' ? { act: 'cancel', at: Date.now() } : { act: 'move', nd: nd, nt: nt, at: Date.now() }; apPend(P);
      appts = act === 'cancel' ? appts.filter(function (x) { return x.id !== ap.id; }) : appts.map(function (x) { return x.id !== ap.id ? x : Object.assign({}, x, { pend: x.pend || { datum: x.datum, zeit: x.zeit }, datum: nd, zeit: nt }); });
      appts.sort(function (x, y) { return (x.datum + x.zeit) < (y.datum + y.zeit) ? -1 : 1; });
      toast(act === 'cancel' ? t('apSentCancel') : t('apSentMove')); render(); try { loadMsgs(); } catch (e) {}
    });
  }
  function apMoveView() {
    if (!apMove) return '';
    var td = new Date(); td.setDate(td.getDate() + 1); var min = td.toISOString().slice(0, 10);
    return '<div class="ov" data-a="apmoveclose"><div class="sheet" data-stop="1"><h2>' + esc(t('apMove')) + '</h2><p class="mu">' + esc(t('apMoveSub').replace('{d}', dayLabel(apMove.datum, true) + ', ' + apMove.zeit)) + '</p>' +
      '<label class="field">' + esc(t('apNewDay')) + '<input id="apd" type="date" min="' + min + '" value="' + esc(apMove.datum >= min ? apMove.datum : min) + '"></label>' +
      '<label class="field">' + esc(t('apNewTime')) + '<input id="apt" type="time" step="900" value="' + esc(apMove.zeit) + '"></label>' +
      '<button class="btn" data-a="apmovesend">' + esc(t('apSend')) + '</button><button class="btn link" data-a="apmoveclose">' + esc(t('close')) + '</button></div></div>';
  }
  function dayLabel(d, long) {
    var x = new Date(d + 'T12:00:00');
    var r; try { r = x.toLocaleDateString(lang, long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { r = d; } return r.charAt(0).toUpperCase() + r.slice(1);
  }
  // Termin in den Kalender: Google direkt, Apple/Outlook über eine .ics-Datei vom Server (Datei-Downloads aus der App heraus blockieren viele Handys)
  function ics(a) { calFor = a; render(); }
  function calParts(a) {
    var z = String(a.zeit || '09:00').slice(0, 5), p2 = function (n) { return ('0' + n).slice(-2); }, e = new Date(a.datum + 'T' + z + ':00'); e.setMinutes(e.getMinutes() + (parseInt(a.dauer, 10) || 30));
    var vid = a.room && /video|online/i.test(a.art || ''), ti = (link && tinfo[link.physio_id]) || {};
    return { s: a.datum.replace(/-/g, '') + 'T' + z.replace(':', '') + '00', e: e.getFullYear() + p2(e.getMonth() + 1) + p2(e.getDate()) + 'T' + p2(e.getHours()) + p2(e.getMinutes()) + '00',
      title: 'Physiotherapie' + (a.art ? ' – ' + a.art : ''), loc: vid ? VIDEO_BASE + a.room : a.hausbesuch ? t('homeVisit') : [ti.name, ti.city].filter(Boolean).join(', ') };
  }
  function calView() {
    if (!calFor) return ''; var c = calParts(calFor), I2 = function (b) { return '<span class="kp-ic">' + icon(b, 22) + '</span>'; };
    var g = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(c.title) + '&dates=' + c.s + '/' + c.e + '&ctz=' + encodeURIComponent(ppLand.von(link && tinfo[link.physio_id]).tz) + '&location=' + encodeURIComponent(c.loc) + '&details=' + encodeURIComponent('PhysioPro · https://physiopros.de/app/');
    var f = SUPABASE_URL + '/functions/v1/buchung?l=' + encodeURIComponent(link.id) + '&d=' + ((calFor.pend && calFor.pend.datum) || calFor.datum) + '&t=' + String((calFor.pend && calFor.pend.zeit) || calFor.zeit).slice(0, 5);
    var row = function (href, ic, lab) { return '<a class="kp-opt" data-a="calgo" target="_blank" rel="noopener" href="' + esc(href) + '" style="text-decoration:none">' + I2(ic) + '<span class="kp-tx"><b>' + esc(lab) + '</b></span><span class="kp-ck">›</span></a>'; };
    var go = row(g, 'cal', t('calG')), ap = row(f, 'phone', t('calA')), ou = row(f + '&dl=1', 'mail', t('calO'));
    return '<div class="ov" data-a="calclose" style="z-index:80"><div class="sheet kp-sheet" data-stop="1"><div class="st-head"><h2>' + esc(t('calT')) + '</h2><button type="button" class="st-x" data-a="calclose" aria-label="' + esc(t('close')) + '">' + icon('x', 20) + '</button></div>' +
      '<p class="mu" style="font-weight:700;margin:-4px 0 12px">' + esc(dayLabel(calFor.datum, true) + ', ' + String(calFor.zeit).slice(0, 5)) + '</p><div class="kp-list">' + (iosDev() ? ap + go + ou : go + ap + ou) + '</div><p class="mu" style="font-size:.85rem;margin-top:12px;line-height:1.45">' + esc(t('calHint')) + '</p></div></div>';
  }
  function apNote() { return '<div class="ap-note"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 7v5.5M12 16.5h.01"/></svg><span><b>' + esc(t('cancelNoteT')) + '</b>' + esc(t('cancelNote')) + '</span></div>'; }
  function apptsView() {
    var h = '<div class="wrap"><div class="top"><h1 style="flex:1">' + esc(t('apptsT')) + '</h1></div>' +
      '<button class="btn" data-a="book">' + icon('plus', 22) + esc(t('book')) + '</button><h2>' + esc(t('upcoming')) + '</h2>';
    if (!appts.length) return h + '<div class="card empty">' + icon('cal', 36) + '<p style="margin-top:10px">' + esc(t('noAppts')) + '</p></div></div>';
    h += '<div style="display:flex;flex-direction:column;gap:12px">' + appts.map(function (a) {
      var tiP = (link && tinfo[link.physio_id]) || {}; var place = a.video && /video|online/i.test(a.art || '') ? t('online') : a.hausbesuch ? t('homeVisit') : (tiP.city ? t('practiceAddr') + ' · ' + tiP.city : t('practiceAddr'));
      return '<div class="card" style="display:flex;flex-direction:column;gap:10px;padding:16px">' +
        '<div style="display:flex;gap:14px;align-items:center"><div style="background:var(--gl);color:var(--g);border-radius:14px;padding:8px 10px;text-align:center;min-width:64px"><b style="font-size:1.3rem;display:block">' + esc(a.zeit) + '</b><span style="font-size:.75rem;font-weight:800">' + esc(a.dauer) + ' min</span></div>' +
        '<div style="min-width:0"><b style="font-size:1.05rem">' + esc(dayLabel(a.datum, true)) + '</b><div class="mu" style="font-weight:700">' + esc(a.art || '') + '</div>' +
        (a.pend ? '<div style="font-size:.8rem;font-weight:800;color:#B7791F">' + esc(t('apPendMove').replace('{d}', dayLabel(a.pend.datum) + ', ' + String(a.pend.zeit).slice(0, 5))) + '</div>' : '') +
        '<div class="mu" style="font-size:.85rem;display:flex;gap:4px;align-items:center">' + icon(a.video && /video|online/i.test(a.art || '') ? 'video' : 'pin', 14) + esc(place) + '</div></div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (vidLive(a) ? '<a class="btn btn-video" target="_blank" rel="noopener" href="' + esc(VIDEO_BASE + a.room) + '">' + icon('video', 20) + '<span>' + esc(t('joinVideo')) + '</span></a>' : '') +
        '<button class="btn ghost" style="height:46px;flex:1" data-a="apmove" data-id="' + esc(a.id) + '">' + icon('cal', 20) + esc(t('apMove')) + '</button>' +
        '<button class="btn ghost apx" style="height:46px;flex:1" data-a="apcancel" data-id="' + esc(a.id) + '">' + icon('x', 20) + esc(t('apCancel')) + '</button>' +
        '<button class="btn ghost" style="height:46px;flex:1" data-a="ics" data-id="' + esc(a.id) + '">' + icon('cal', 20) + esc(t('addCal')) + '</button>' +
        (!a.video && !a.room && !a.hausbesuch && (tiP.lat || tiP.city) ? '<a class="btn ghost" style="height:46px;flex:1;text-decoration:none" target="_blank" rel="noopener" href="' + esc(routeUrl(tiP)) + '">' + icon('nav', 20) + esc(t('routeT')) + '</a>' : '') + '</div></div>';
    }).join('') + '</div>' + apNote() + '</div>';
    return h;
  }
  function chipStyle(on) { return 'border:none;border-radius:14px;padding:10px 14px;font-weight:800;font-size:.95rem;background:' + (on ? 'var(--g)' : '#fff') + ';color:' + (on ? '#fff' : 'var(--ink)') + ';box-shadow:var(--sh);min-height:44px'; }
  function bookView() {
    var h = '<div class="wrap"><div class="top"><button class="icon-btn" data-a="nav" data-v="appts" aria-label="' + esc(t('back')) + '">' + icon('back', 22) + '</button><h1 style="font-size:1.3rem;flex:1">' + esc(t('book')) + '</h1></div>';
    if (!bk.arten) return h + '<p class="mu" style="font-weight:700">' + esc(t('loadingT')) + '</p></div>';
    h += '<h2>' + esc(t('chooseService')) + '</h2><div style="display:flex;flex-wrap:wrap;gap:8px">' + Object.keys(bk.arten).map(function (k, i) {
      var sv = (bk.services || []).filter(function (x) { return x.name === k; })[0];
      return '<button data-a="bart" data-n="' + i + '" style="' + chipStyle(bk.art === k) + '">' + esc(pf(tinfo[bk.tid || (link && link.physio_id)] || {}, k)) + ' · ' + bk.arten[k] + ' ' + minT() + '</button>';
    }).join('') + '</div>';
    if (bk.art) {
      if (!bk.slots) h += '<p class="mu" style="font-weight:700">' + esc(t('loadingT')) + '</p>';
      else {
        var days = Object.keys(bk.slots).sort();
        if (!days.length) h += '<div class="card empty">' + esc(t('noSlots')) + '</div>';
        else {
          h += '<h2>' + esc(t('chooseDay')) + '</h2><div style="display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px">' + days.map(function (d) {
            return '<button data-a="bday" data-d="' + esc(d) + '" style="' + chipStyle(bk.day === d) + ';flex-shrink:0">' + esc(dayLabel(d)) + '</button>';
          }).join('') + '</div>';
          if (bk.day && bk.slots[bk.day]) {
            h += '<h2>' + esc(t('chooseTime')) + '</h2><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">' + bk.slots[bk.day].map(function (z) {
              return '<button data-a="btime" data-z="' + esc(z) + '" style="' + chipStyle(bk.time === z) + '">' + esc(z) + '</button>';
            }).join('') + '</div>';
          }
          if (bk.time) {
            var video = /Video/.test(bk.art);
            var tiH = link && typeof tinfo !== 'undefined' ? tinfo[link.physio_id] : null;
            if (!video && (!tiH || tiH.home_visits !== false)) h += '<label style="display:flex;gap:10px;align-items:center;font-weight:800;min-height:44px"><input type="checkbox" id="bhaus"' + (bk.haus ? ' checked' : '') + ' data-a="bhaus" style="width:22px;height:22px;accent-color:var(--g)">' + esc(t('homeVisit')) + '</label>' +
              (bk.haus ? '<label class="field">' + esc(t('address')) + '<input id="badr" value="' + esc(bk.adr || '') + '" placeholder="' + esc(adrBsp()) + '" autocomplete="street-address"></label>' : '');
            h += apNote();
            h += '<label class="field">' + esc(t('note')) + '<input id="bnote" maxlength="300" value="' + esc(bk.note || '') + '"></label>' +
              '<div class="msg">' + esc(bk.err || '') + '</div><button class="btn" data-a="bconfirm"' + (bk.busy ? ' disabled' : '') + '>' + icon('check', 22) + esc(t('confirmBook')) + '</button>';
          }
        }
      }
    }
    return h + '</div>';
  }
  function loadSlots() {
    bk.slots = null; bk.day = null; bk.time = null; render();
    sb.functions.invoke('buchung', { body: bk.pre ? { action: 'slots', art: bk.art, therapist_id: bk.tid, app: true } : { action: 'slots', art: bk.art, link_id: link.id } }).then(function (r) {
      bk.slots = (r.data && r.data.slots) || {}; var d = Object.keys(bk.slots).sort(); bk.day = d[0] || null; render();
    });
  }
  function openBooking() {
    if (pendingDocs().length) { openSign(function () { openBooking(); }); return; }
    bk = { arten: null, art: null, slots: null, day: null, time: null, haus: false, adr: '', note: '', err: '', busy: false };
    view = 'book'; render(); window.scrollTo(0, 0);
    sb.functions.invoke('buchung', { body: { action: 'slots', link_id: link.id } }).then(function (r) { bk.arten = (r.data && r.data.arten) || {}; bk.services = (r.data && r.data.services) || []; bk.pay = !!(r.data && r.data.pays_online); render(); });
  }
  // Eingaben auf der Buchungsseite überstehen jedes Neuzeichnen (auch wenn die Uhrzeit gewechselt wird)
  var BKF = ['nm', 'em', 'ph', 'pw', 'badr', 'bnote'];
  function bkMerk() { if (view !== 'book' || !app.querySelector('.b-wrap')) return; bk.f = bk.f || {}; BKF.forEach(function (k) { var x = app.querySelector('#' + k); if (x) bk.f[k] = x.value; }); }
  function bkSetz() { if (view !== 'book' || !bk.f) return; BKF.forEach(function (k) { var x = app.querySelector('#' + k); if (x && bk.f[k] != null) x.value = bk.f[k]; }); }
  // Ohne Konto: Die Angaben unter der Uhrzeit legen das Konto an und buchen in einem Schritt
  function kontoForm(ti) {
    var neu = !bk.login, eye = '<button type="button" class="g-eye" data-a="peye" aria-label="' + esc(t('password')) + '">' + I('eyeoff', 20) + '</button>';
    var h = '<div class="b-h b-kh"><h2>' + esc(t(neu ? 'bkT' : 'welcomeBack')) + '</h2></div><p class="b-ks">' + esc(t(neu ? 'bkS' : 'bkLs')) + '</p><div class="g-form b-konto">' +
      (neu ? gField('user', '<input id="nm" autocomplete="name" aria-label="' + esc(t('yourName')) + '" placeholder="' + esc(t('yourName')) + '">') : '') +
      gField('mail', '<input id="em" type="email" autocomplete="' + (neu ? 'email' : 'username') + '" inputmode="email" aria-label="' + esc(t('email')) + '" placeholder="' + esc(t('emailPh')) + '">') +
      (neu ? '<div class="g-in g-ph"><button type="button" class="cc-btn" data-a="ccopen" aria-label="' + esc(t('ccT')) + '">' + ccBtnInner() + '</button><input id="ph" type="tel" autocomplete="tel-national" inputmode="tel" aria-label="' + esc(t('phoneReq')) + '" placeholder="' + esc(t('phoneReq')) + '"></div>' : '') +
      gField('lock', '<input id="pw" type="password" autocomplete="' + (neu ? 'new-password' : 'current-password') + '" aria-label="' + esc(t('password')) + '" placeholder="' + esc(t(neu ? 'bkPw' : 'password')) + '">', eye);
    if (neu) {
      h += '<div class="g-kasse">' + kasseChips() + '</div>' + (signKasse === 'gkv' && !ti.gkv ? '<p class="b-hin">' + esc(t('bkGkv')) + '</p>' : '');
      if (/Video/.test(bk.art)) h += '<label class="g-ok"><input type="checkbox" id="vok"' + (bk.vok ? ' checked' : '') + '><span>' + esc(t('bkVid')) + '</span></label><details class="b-vt"><summary>' + esc(t('bkVidL')) + '</summary><div>' + esc(CONTRACT) + '</div></details>';
      h += '<label class="g-ok"><input type="checkbox" id="sok"' + (signOk ? ' checked' : '') + '><span>' + esc(t('consOk')).replace('{a}', '<a href="/datenschutz/#patient" target="_blank" rel="noopener">').replace('{/a}', '</a>') + '</span></label>';
    } else h += '<div class="g-row"><span></span><button type="button" class="g-link" data-a="forgot">' + esc(t('forgot')) + '</button></div>';
    return h + '<div class="msg" role="alert">' + esc(bk.err || '') + '</div><p class="b-sum"><b>' + esc(new Date(bk.day + 'T12:00:00').toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + bk.time) + '</b>' + esc(pf(ti, bk.art)) + '</p><button type="button" class="g-btn" data-a="bconfirm"' + (bk.busy ? ' disabled' : '') + '>' + esc(bk.busy ? ppAuth.t(lang, 'wait') : t('confirmBook')) + '</button><button type="button" class="g-ghost b-wx" data-a="bkwx">' + esc(t(neu ? 'bkHave' : 'bkNew')) + '</button></div>';
  }
  function bkFehler(m, id) {
    bk.busy = false; bk.err = m; render();
    var x = id && document.getElementById(id); if (x) x.focus({ preventScroll: true });
    var z = x || app.querySelector('.b-konto .msg') || app.querySelector('.b-err'); if (z) z.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (x) toast(m);
  }
  function kontoBuchen() {
    if (bk.busy) return; bkMerk(); var f = bk.f || {}, em = (f.em || '').trim(), pw = f.pw || '', nm = (f.nm || '').trim(), ph = fullPhone(f.ph), adr = (f.badr || '').trim(), video = /Video/.test(bk.art);
    bk.adr = adr; bk.note = f.bnote || '';
    if (bk.haus && !(adr.length >= 8 && /\d/.test(adr))) return bkFehler(t('bkAdr'), 'badr');
    if (!bk.login && nm.length < 3) return bkFehler(t('yourName'), 'nm');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return bkFehler(t('errEmail'), 'em');
    if (!bk.login && ph.replace(/\D/g, '').length < 8) return bkFehler(t('phoneBad'), 'ph');
    if (!pw || (!bk.login && pw.length < 8)) return bkFehler(bk.login ? t('required') : t('errPwShort'), 'pw');
    if (!bk.login && video && !bk.vok) return bkFehler(t('bkVidN'), 'vok');
    if (!bk.login && !signOk) return bkFehler(t('consNeed'), 'sok');
    var me = bk; bk.busy = true; bk.err = ''; render();
    var aus = function (e) { if (bk === me) bkFehler(authErr(e)); };
    if (bk.login) {
      ppAuth.limit(sb.auth.signInWithPassword({ email: em, password: pw })).then(function (r) {
        if (bk !== me) return;
        if (r.error) { var am = authErr(r.error); if (am === t('notConfirmed')) resendEmail = em; return bkFehler(am === t('loginFail') ? ppAuth.t(lang, 'wrong') : am, 'pw'); }
        user = user || r.data.user; if (ppAuth.needs(user)) { bk.busy = false; return claim(); }
        return Promise.resolve(claim()).then(function () { if (bk === me) { view = 'book'; confirmBooking(); } });
      }, aus);
      return;
    }
    var kl = signKasse === 'skip' ? '' : signKasse; try { if (kl) localStorage.setItem('lp_kasse', kl); } catch (e) {}
    // Zweiter Versuch (z. B. Uhrzeit war weg): Konto gibt es schon, nur noch buchen
    var konto = bk.su && bk.su.em === em ? Promise.resolve(bk.su) : ppAuth.limit(sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.origin + '/app/', data: { name: nm, phone: ph, role: 'patient', lang: lang, datenschutz_ok: new Date().toISOString(), kasse: kl } } })).then(function (r) {
      if (r.error) { if (authErr(r.error) === t('errExists')) return { da: true }; throw r.error; }
      if (r.data.session) { user = user || r.data.user; return { an: true }; }
      if (!r.data.user || !(r.data.user.identities || []).length) return { da: true };
      return { em: em, id: r.data.user.id };
    });
    konto.then(function (k) {
      if (bk !== me) return;
      if (k.da) { bk.login = true; bk.f.pw = ''; var p0 = document.getElementById('pw'); if (p0) p0.value = ''; return bkFehler(t('bkExist'), 'pw'); }
      if (k.an) return Promise.resolve(claim()).then(function () { if (bk === me) { view = 'book'; confirmBooking(); } });
      bk.su = k;
      return sb.functions.invoke('buchung', { body: { action: 'book', neu: k.id, therapist_id: bk.tid, name: nm, email: em, telefon: ph, lang: lang, art: bk.art, datum: bk.day, zeit: bk.time, hausbesuch: !!bk.haus, adresse: adr, notiz: bk.note, vertrag: video && !!bk.vok } }).then(function (r) {
        var cx = r.error && r.error.context;
        return (cx && cx.json ? cx.json().catch(function () { return {}; }) : Promise.resolve(r.data || {})).then(function (j) {
          if (bk !== me) return; j = j || {};
          if (r.error || !j.ok) { bk.busy = false; if (j.code === 'slot') { loadSlots(); bk.err = t('bkWeg'); return render(); } if (j.code === 'konto') bk.su = null; return bkFehler(j.code === 'adresse' ? t('bkAdr') : t('bookErr')); }
          var ti = tinfo[bk.tid] || {};
          wartet = { em: em, d: bk.day, z: bk.time, a: pf(ti, bk.art), n: ti.name || '', v: video, h: !!bk.haus, o: bk.haus ? adr : '' };
          try { localStorage.setItem('lp_wait', JSON.stringify(wartet)); } catch (e) {}
          resendEmail = em; authMsg = ''; bk = null; view = 'done'; render(); window.scrollTo(0, 0);
        });
      });
    }).catch(aus);
  }
  // Gebucht, E-Mail noch nicht bestätigt: Termin, Bestätigung, App installieren
  var wartet = (function () { try { var w = JSON.parse(localStorage.getItem('lp_wait') || 'null'); return w && w.d >= today() ? w : null; } catch (e) { return null; } })();
  function doneView() {
    var w = wartet, dl = new Date(w.d + 'T12:00:00').toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
    return '<div class="h-wrap dn"><div class="dn-t"><span class="dn-ok">' + I('check', 34, 3) + '</span><h1>' + esc(t('dnT')) + '</h1></div>' +
      '<div class="dn-c dn-ap"><b>' + esc(dl) + '</b><strong>' + esc(w.z) + '</strong><span>' + esc(w.a) + '</span><small>' + esc([w.n, w.v ? 'Online' : w.h ? t('homeVisit') : ''].filter(Boolean).join(' · ')) + '</small>' + (w.o ? '<small>' + esc(w.o) + '</small>' : '') + '</div>' +
      '<div class="dn-c"><h2>' + icon('mail', 22) + esc(t('dnM')) + '</h2><p>' + esc(t('dnMs')).replace('{e}', '<b>' + esc(w.em) + '</b>') + '</p><p class="mu">' + esc(t('spamHint')) + '</p><div class="msg' + (authOk ? ' ok' : '') + '" role="status">' + esc(authMsg) + '</div>' + (resendEmail ? resendBtn() : '') + '</div>' +
      (standalone() ? '' : '<div class="dn-c dn-in"><img src="/icon-192.png" alt="" width="60" height="60"><h2>' + esc(t('instTitle')) + '</h2><p>' + esc(t('instSub')) + '</p><button class="g-btn" data-a="install">' + esc(t('instBtn')) + '</button></div>') +
      '<button class="g-ghost" data-a="tologin">' + esc(t('login')) + '</button></div>';
  }
  // Termin bei einer Physio, mit der man noch nicht verbunden ist: erst beim Bestätigen verbinden
  function openBookingPre(tid) {
    bk = { arten: null, art: null, slots: null, day: null, time: null, haus: wantWhere === 'haus', adr: '', note: '', err: '', busy: false, pre: true, tid: tid };
    view = 'book'; render(); window.scrollTo(0, 0);
    sb.functions.invoke('buchung', { body: { action: 'slots', therapist_id: tid, app: true } }).then(function (r) { if (!bk) return; bk.arten = (r.data && r.data.arten) || {}; bk.services = (r.data && r.data.services) || []; bk.pay = !!(r.data && r.data.pays_online); render(); });
  }
  function confirmBooking() {
    if (!user) { kontoBuchen(); return; }
    var adr = document.getElementById('badr'), nt = document.getElementById('bnote');
    if (adr) bk.adr = adr.value; if (nt) bk.note = nt.value;
    if (bk.pre) {
      bk.busy = true; bk.err = ''; render();
      var keep = bk;
      connectTo(keep.tid).then(function () {
        bk = keep; bk.pre = false; bk.busy = false; view = 'book';
        if (pendingDocs().length) { render(); openSign(function () { confirmBooking(); }); } else confirmBooking();
      }).catch(function () { bk = keep; bk.busy = false; bk.err = t('bookErr'); render(); });
      return;
    }
    bk.busy = true; bk.err = ''; render();
    sb.functions.invoke('buchung', { body: { action: 'book', lang: lang, link_id: link.id, art: bk.art, datum: bk.day, zeit: bk.time, hausbesuch: !!bk.haus, adresse: bk.adr, notiz: bk.note } }).then(function (r) {
      var ctx = r.error && r.error.context;
      var getJ = ctx && ctx.json ? ctx.json().catch(function () { return null; }) : Promise.resolve(r.data);
      return getJ.then(function (j) {
        j = j || r.data || {};
        if (j.error === 'consent_required') { bk.busy = false; if (pendingDocs().length) { render(); openSign(function () { confirmBooking(); }); } else { consent = { err: '' }; render(); } return; }
        if (r.error || !j.ok) { bk.busy = false; if (j.code === 'slot') { loadSlots(); bk.err = t('bkWeg'); } else bk.err = j.code === 'adresse' ? t('bkAdr') : j.error || t('bookErr'); render(); return; }
        if (j.checkout_url) { location.href = j.checkout_url; return; }
        return sb.from('pt_appts').select('*').eq('link_id', link.id).gte('datum', today()).order('datum').order('zeit').then(function (q) {
          appts = apApply(q.data || appts); bk = null; view = 'appts'; celebrate = { booked: true }; render(); window.scrollTo(0, 0);
        });
      });
    });
  }
  function signConsent() {
    var nm = (document.getElementById('csig') || {}).value || '';
    if (nm.trim().length < 3) { consent.err = t('consentSign'); render(); return; }
    sb.from('pt_consents').insert({ link_id: link.id, kind: 'vertrag_online', version: '2026-12', signed_name: nm.trim(), user_agent: navigator.userAgent.slice(0, 200) }).then(function (r) {
      if (r.error) { consent.err = r.error.message; render(); return; }
      consent = null; render(); if (bk && bk.time) confirmBooking();
    });
  }

  // ── Rollenwahl ──
  function instHidden() { try { return localStorage.getItem('lp_inst_hide') === '1'; } catch (e) { return false; } }
  function instBtnHtml() { return standalone() || !isMobile() || instHidden() ? '' : '<div class="g-instw"><button class="g-inst" data-a="install">' + icon('dl', 20) + '<span><b>' + esc(t('instBtn')) + '</b><small>' + esc(t('instIosShort')) + '</small></span></button><button type="button" class="g-instx" data-a="insthide" aria-label="' + esc(t('close')) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'; }
  function roleView() {
    var globe = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
    function card(r, img, tt, sub) { return '<button class="rcard r-' + r + '" data-a="role" data-r="' + r + '"><img src="' + IMG + 'role_' + r + '.webp?v=4" alt=""><span class="rtx"><b>' + esc(t(tt)) + '</b><small>' + esc(t(sub)) + '</small></span><span class="rchev">›</span></button>'; }
    return '<div class="rhero"><span class="rorb o1"></span><span class="rorb o2"></span><div class="rhero-in"><div class="logo"><img src="/logo-glyph.png" alt="" style="width:100%;height:100%;display:block"></div>' +
      '<h1>' + esc(t('roleT')) + '</h1><p>' + esc(t('roleSub')) + '</p></div></div>' +
      '<div class="rsheet">' + card('patient', 0, 'iamPatient', 'iamPatientSub') + card('physio', 0, 'iamPhysio', 'iamPhysioSub') + card('student', 0, 'iamStudent', 'iamStudentSub') +
      '<button type="button" class="rlang" data-a="langpick">' + globe + '<span>' + esc(t('language')) + ':</span><b style="margin-left:4px">' + esc(L[lang].name) + '</b></button>' + instBtnHtml() + '<nav class="rfoot"><a href="/ueber/">' + esc(t('aboutPP')) + '</a><button type="button" data-a="priv">' + esc(t('prT')) + '</button><a href="/impressum/">' + esc(t('impr')) + '</a></nav></div>';
  }

  // ── Physio-Suche ──
  function km(a, b) { var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180, x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2); return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)); }
  function loadTherapists() {
    if (disc.all) return Promise.resolve(disc.all);
    return Promise.all([sb.from('therapists_public').select('*'), sb.from('therapist_ratings').select('*')]).then(function (rr) {
      var r = rr[0]; (rr[1].data || []).forEach(function (q) { ratings[q.physio_id] = q; });
      disc.all = r.data || []; r.data && r.data.forEach(function (x) { tinfo[x.id] = x; }); return disc.all;
    });
  }
  function sortByGeo() {
    disc.list = disc.all.slice().map(function (x) { var o = Object.assign({}, x); o.dist = (disc.geo && x.lat) ? km(disc.geo, { lat: x.lat, lng: x.lng }) : null; return o; });
    disc.list.sort(function (a, b) { return (a.dist == null ? 1e9 : a.dist) - (b.dist == null ? 1e9 : b.dist); });
  }
  function katZeigen() { var kr = document.querySelector('.d-kat'), ko = kr && kr.querySelector('.on'); if (ko) ko.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  function doSearch() {
    var q = (document.getElementById('dq') || {}).value; q = (q || '').trim(); var ks = ppKat.ausText(q); if (ks) { disc.kat = ks.k; q = ks.rest; } else if (q) disc.kat = ''; disc.q = q; disc.busy = true; disc.msg = ''; render();
    loadTherapists().then(function () {
      if (!q) { sortByGeo(); disc.busy = false; render(); katZeigen(); return; }
      var ql = q.toLowerCase();
      // Name oder Leistung aus einem Profil
      var tr0 = ppKat.klein(q), leist = tr0.length > 2 ? disc.all.filter(function (x) { return ppKat.klein([x.name, x.title].concat((x.services || []).map(function (y) { return y.name + ' ' + pf(x, y.name); }), pf(x, x.title)).join(' ')).indexOf(tr0) >= 0; }) : [];
      if (leist.length) { sortByGeo(); disc.list = disc.list.filter(function (x) { return leist.some(function (y) { return y.id === x.id; }); }); disc.busy = false; render(); return; }
      var direct = disc.all.filter(function (x) { return (x.city || '').toLowerCase().indexOf(ql) >= 0 || (x.zip || '').indexOf(q) === 0; });
      // Postleitzahl oder Ort: steht schon eine Praxis dort, gilt deren Lage, sonst Suche im Land des Geräts und danach überall
      var da = direct.filter(function (x) { return x.lat && ((x.zip || '').toLowerCase() === ql || (x.city || '').toLowerCase() === ql); })[0], LS = { de: 'DE', 'de-CH': 'CH', fr: 'FR', it: 'IT', es: 'ES', pl: 'PL', tr: 'TR', uk: 'UA', ru: 'RU', ka: 'GE' }[lang];
      return (da ? Promise.resolve({ lat: da.lat, lng: da.lng }) : ppLand.suche(q, [ppLand.hier(), LS], lang).catch(function () { return null; })).then(function (g) {
          var j = g ? [g] : []; if (g) disc.geo = g;
          sortByGeo();
          if (!j || !j[0]) disc.list = disc.list.filter(function (x) { return direct.indexOf(disc.all.filter(function (a) { return a.id === x.id; })[0]) >= 0; });
          else disc.list = disc.list.filter(function (x) { return x.dist == null ? direct.some(function (d) { return d.id === x.id; }) : x.dist < 60 || direct.some(function (d) { return d.id === x.id; }); });
          disc.busy = false; render();
        });
    });
  }
  function vorschlaege() {
    var i = document.getElementById('dq'), v = document.getElementById('d-vor'); if (!i || !v) return;
    var L0 = ppKat.vor(i.value, lang); v.hidden = !L0.length;
    v.innerHTML = L0.map(function (c) { return '<button type="button" data-a="dkat" data-vor="1" data-k="' + c.k + '"><img src="/app/img/kat/' + c.k + '.webp?v=1" alt="" width="36" height="36"><span>' + esc(ppKat.name(c.k, lang)) + '</span></button>'; }).join('');
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'dq') vorschlaege(); });
  function nearMe() {
    if (!navigator.geolocation) { disc.msg = t('locDenied'); render(); return; }
    disc.busy = true; disc.msg = ''; render();
    navigator.geolocation.getCurrentPosition(function (pos) {
      disc.geo = { lat: pos.coords.latitude, lng: pos.coords.longitude }; disc.q = '';
      loadTherapists().then(function () { sortByGeo(); disc.list = disc.list.filter(function (x) { return x.dist == null || x.dist < 80; }); disc.busy = false; render(); });
    }, function () { disc.busy = false; disc.msg = t('locDenied'); render(); }, { timeout: 10000, maximumAge: 600000 });
  }
  function adrBsp() { var x = bk && bk.tid ? tinfo[bk.tid] : link && tinfo[link.physio_id]; return ppLand.von(x).land === 'DE' ? 'Musterstr. 1, 47798 Krefeld' : t('address'); }
  // Preis in der Währung, in der behandelt wird
  function preis(n, x) { return ppLand.geld(n, ppLand.von(x).cur, lang === 'ar' ? 'ar-u-nu-latn' : lang); }
  function minPrice(x) { var p = (x.services || []).map(function (s) { return s.price || 0; }).filter(function (v) { return v > 0; }); return p.length ? Math.min.apply(null, p) : null; }
  function avatar(x, size) { size = size || 64; return '<span class="tav" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size / 2.6) + 'px">' + (x && x.photo_url ? '<img src="' + esc(x.photo_url) + '" alt="">' : esc(((x && x.name) || '?').charAt(0))) + '</span>'; }
  function stars(v, size) { var h = ''; for (var i = 1; i <= 5; i++) h += '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' + (v >= i - 0.25 ? '#F5A524' : '#DAD5CC') + '" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>'; return h; }
  function ratingLine(x) { var q = ratings[x.id]; return q && q.n ? '<span class="rline">' + stars(Number(q.avg), 14) + ' <b>' + String(q.avg).replace('.', ',') + '</b> <span class="mu">· ' + q.n + ' ' + esc(t('reviewsT')) + '</span></span>' : ''; }
  function badges(x) {
    return (x.online ? '<span class="tb">' + icon('video', 14) + ' Online</span>' : '') + (x.home_visits ? '<span class="tb">' + icon('home2', 14) + ' ' + esc(t('homeVisit')) + '</span>' : '') +
      (x.in_praxis ? '<span class="tb">' + icon('pin', 14) + ' ' + esc(t('inPraxis')) + '</span>' : '') + (x.gkv ? '<span class="tb tgkv">' + esc(t('gkvOk')) + '</span>' : '') +
      ((x.languages || []).length > 1 ? '<span class="tb">' + esc((x.languages || []).join(' · ').toUpperCase()) + '</span>' : '');
  }
  // Illustrierte 3D-Karte (Stadt) mit Physio-Pins – Positionen relativ zum Suchort
  function cityMap(list) { return '<div class="cmap" data-lmap="find"></div>'; }
  function findView() {
    var h = '<div class="mhero">' + cityMap(disc.list) + '<div class="hero-in">' + (link ? '<button class="icon-btn" data-a="nav" data-v="home" aria-label="' + esc(t('back')) + '" style="margin-bottom:10px">' + icon('back', 22) + '</button>' : '<div style="display:flex;justify-content:flex-end"><button class="icon-btn" data-a="sheet" aria-label="' + esc(t('settings')) + '" >' + icon('gear', 22) + '</button></div>') +
      '<h1 style="font-size:1.6rem">' + esc(t('findT')) + '</h1><p class="mu" style="font-weight:700;margin-top:2px">' + esc(link ? t('findSub') : t('noPhysio') + ' ' + t('findSub')) + '</p>' +
      '<div class="sbox"><span style="color:var(--mu)">' + icon('search', 20) + '</span><input id="dq" placeholder="' + esc(t('searchPh')) + '" value="' + esc(disc.q) + '" enterkeyhint="search" aria-label="' + esc(t('searchPh')) + '"><button data-a="dsearch" class="sbtn">' + icon('search', 18) + '</button></div>' +
      '<button data-a="dnear" class="nearbtn">' + icon('nav', 16) + ' ' + esc(t('nearMe')) + '</button></div></div><div class="wrap" style="padding-top:16px">';
    if (disc.msg) h += '<p class="msg">' + esc(disc.msg) + '</p>';
    if (disc.busy) return h + '<p class="mu" style="font-weight:800">' + esc(t('searching')) + '</p></div>';
    if (!disc.list) return h + '</div>';
    var gk = kasse() === 'gkv', shown = gk ? disc.list.filter(function (x) { return x.gkv; }) : disc.list, others = gk ? disc.list.filter(function (x) { return !x.gkv; }) : [];
    var card = function (x) {
      return '<button class="tcard" data-a="tprof" data-id="' + esc(x.id) + '">' + avatar(x, 68) + '<span class="tci"><b>' + esc(x.name) + '</b><small>' + esc(x.title) + '</small>' +
        '<small class="mu">' + icon('pin', 13) + ' ' + esc(x.city || '') + (x.dist != null ? ' · ' + (x.dist < 10 ? x.dist.toFixed(1) : Math.round(x.dist)) + ' ' + esc(t('kmAway')) : '') + '</small>' +
        ratingLine(x) + '<span class="tbs">' + badges(x) + '</span></span></button>';
    };
    if (!shown.length && !others.length) return h + '<div class="card empty" style="text-align:center">' + cloud('frage', 130) + '<br>' + esc(t('noResults')) + '</div></div>';
    if (gk && shown.length) h += '<p class="mu" style="font-weight:800;margin:0 0 10px">' + esc(t('gkvSec')) + '</p>';
    h += shown.map(card).join('');
    if (others.length) h += '<p class="mu" style="font-weight:800;margin:' + (shown.length ? '18px' : '0') + ' 0 10px">' + esc(t('privSec')) + '</p>' + others.map(card).join('');
    return h + '</div>';
  }
  function hoursList(x) {
    var wd = t('days'), order = ['1', '2', '3', '4', '5', '6', '0'], out = '';
    order.forEach(function (d, i) { var r = (x.hours || {})[d]; if (r && r.length) out += '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--bd)"><b>' + esc(wd[i]) + '</b><span>' + r.map(function (a) { return esc(a[0] + '–' + a[1]); }).join(', ') + '</span></div>'; });
    return out;
  }
  function tprofView() {
    var x = tinfo[tprof]; if (!x) { view = 'find'; return findView(); }
    var h = '<div class="hero" style="padding-bottom:70px"><div class="hero-in"><button class="icon-btn" data-a="back2find" aria-label="' + esc(t('back')) + '" style="background:rgba(255,255,255,.15);color:#fff;box-shadow:none">' + icon('back', 22) + '</button></div></div>' +
      '<div class="wrap" style="margin-top:-80px;align-items:center;text-align:center">' + avatar(x, 120) +
      '<div><h1>' + esc(x.name) + '</h1><p class="mu" style="font-weight:700">' + esc(x.title) + '</p><p class="mu" style="font-weight:700">' + icon('pin', 14) + ' ' + esc((x.zip || '') + ' ' + (x.city || '')) + '</p></div>' +
      (ratingLine(x) ? '<div>' + ratingLine(x) + '</div>' : '') + '<div class="tbs" style="justify-content:center">' + badges(x) + '</div>' +
      '<div style="display:flex;gap:10px;width:100%"><button class="btn ghost" style="flex:1" data-a="tmsg" data-id="' + esc(x.id) + '">' + icon('chat', 20) + esc(t('writeMsg')) + '</button><button class="btn" style="flex:1" data-a="tbook" data-id="' + esc(x.id) + '">' + icon('cal', 20) + esc(t('bookNow')) + '</button></div>' +
      (x.in_praxis !== false && (x.lat || x.city) ? '<a class="btn ghost" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(routeUrl(x)) + '">' + icon('nav', 20) + esc(t('routeT')) + '</a>' : '') +
      '<div class="msg" style="width:100%">' + esc(disc.msg || '') + '</div></div><div class="wrap" style="padding-top:0">';
    if (x.bio) h += '<div class="card"><h2 style="margin-bottom:6px">' + esc(t('about')) + '</h2><p class="desc">' + esc(pf(x, x.bio)) + '</p></div>';
    if ((x.services || []).length) h += '<div class="card"><h2 style="margin-bottom:8px">' + esc(t('servicesT')) + '</h2>' + x.services.map(function (s) {
      return '<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--bd)"><span><b>' + esc(s.name) + '</b><br><small class="mu">' + esc(s.min) + ' ' + minT() + (s.online ? ' · Video' : '') + '</small></span></div>';
    }).join('') + '</div>';
    var hl = hoursList(x); if (hl) h += '<div class="card"><h2 style="margin-bottom:6px">' + esc(t('hoursT')) + '</h2>' + hl + '</div>';
    if (reviews[x.id] === undefined) { reviews[x.id] = null; sb.from('public_reviews').select('*').eq('physio_id', x.id).order('created_at', { ascending: false }).limit(10).then(function (r) { reviews[x.id] = r.data || []; if (view === 'tprof') render(); }); }
    var rv = reviews[x.id] || [];
    if (rv.length) h += '<div class="card"><h2 style="margin-bottom:8px">' + esc(t('reviewsT')) + '</h2>' + rv.map(function (q) {
      return '<div class="rev"><div style="display:flex;justify-content:space-between;align-items:center"><b>' + esc(q.first_name || '') + '</b><span>' + stars(q.stars, 14) + '</span></div>' +
        ((q.tags || []).length ? '<div class="revtags">' + q.tags.map(function (g) { return '<span>' + esc(t(g) || g) + '</span>'; }).join('') + '</div>' : '') + (q.comment ? '<p class="desc" style="margin:4px 0 0">' + esc(pf(x, q.comment)) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
    return h + '</div>';
  }
  function connectTo(tid, onlyAsk) {
    var md = (user && user.user_metadata) || {};
    disc.msg = t('connecting'); render();
    return sb.rpc('pt_connect', { t: tid, pname: md.name || '', pphone: md.phone || null, nur_anfrage: !!onlyAsk }).then(function (r) {
      if (r.error) { disc.msg = r.error.message; render(); throw r.error; }
      disc.msg = '';
      var l = r.data; if (!links.some(function (x) { return x.id === l.id; })) links.push(l);
      return useLink(l);
    });
  }
  function useLink(l) {
    link = l; try { localStorage.setItem('lp_link', l.id); } catch (e) {}
    items = []; itemsAll = []; itemsOrig = []; logs = []; msgs = []; appts = []; note = ''; planSig = ''; apptSig = '';
    return loadAll().then(function () { live(); refreshAll(); if (!tinfo[l.physio_id]) return sb.from('therapists_public').select('*').eq('id', l.physio_id).maybeSingle().then(function (q) { if (q.data) tinfo[l.physio_id] = q.data; }); });
  }

  // ── Einwilligung für Online-Therapie ──
  var CONTRACT = 'Behandlungsvertrag für physiotherapeutische Online-Behandlung (Videotherapie)\n\n' +
    '1. Vertragspartner: Dieser Vertrag kommt zwischen dir (Patient/in) und der von dir gewählten Physiotherapeutin bzw. dem Physiotherapeuten zustande. PhysioPro stellt nur die Technik bereit.\n' +
    '2. Leistung: Physiotherapeutische Beratung, Anleitung und Übungstherapie per Video. Eine Online-Behandlung ersetzt keine ärztliche Untersuchung. Bei akuten Beschwerden, starken Schmerzen, Taubheit, Lähmungen oder Notfällen wende dich sofort an eine Ärztin/einen Arzt oder den Notruf 112.\n' +
    '3. Voraussetzungen: Ruhiger, gut beleuchteter Raum, ausreichend Platz zum Üben, stabile Internetverbindung. Du übst eigenverantwortlich und brichst ab, wenn Schmerzen auftreten.\n' +
    '4. Datenschutz: Der Videoanruf läuft verschlüsselt über einen Server in Deutschland; es wird nichts aufgezeichnet. Gesundheitsdaten werden nur zur Behandlung verarbeitet (Art. 9 Abs. 2 lit. h DSGVO). Du kannst deine Einwilligung jederzeit für die Zukunft widerrufen.\n' +
    '5. Vergütung: Es gilt der in der App angezeigte Preis. Bei Online-Zahlung wird der Betrag bei der Buchung fällig. Private Krankenversicherungen erstatten Online-Leistungen nicht immer – bitte vorher klären.\n' +
    '6. Absage: Termine bitte mindestens 24 Stunden vorher absagen; bei späterer Absage kann das Honorar fällig werden.\n' +
    '7. Ärztliche Verordnung: Physiotherapie setzt in Deutschland in der Regel eine ärztliche Verordnung oder eine Heilpraktiker-Erlaubnis der Therapeutin voraus. Du bestätigst, dass du deine Physiotherapeutin über eine vorliegende Verordnung informierst.';
  function consentView() {
    return '<div class="ov"><div class="sheet" style="max-height:92vh;overflow:auto"><h2>' + esc(t('consentT')) + '</h2><p class="mu">' + esc(t('consentSub')) + '</p>' +
      '<div class="desc" style="background:var(--bg);border-radius:14px;padding:12px;font-size:.88rem;max-height:40vh;overflow:auto">' + esc(CONTRACT) + '</div>' +
      (!deut() ? '<p class="mu" style="font-size:.8rem">Der Vertrag gilt in deutscher Sprache.</p>' : '') +
      '<label class="field">' + esc(t('consentSign')) + '<input id="csig" autocomplete="name" value="' + esc((user && user.user_metadata && user.user_metadata.name) || (link && link.patient_name) || '') + '"></label>' +
      '<div class="msg">' + esc(consent && consent.err || '') + '</div><button class="btn" data-a="csign">' + esc(t('consentAccept')) + '</button><button class="btn link" data-a="cclose">' + esc(t('close')) + '</button></div></div>';
  }

  function navHtml() {
    var u = unread();
    function b(v, ic, label) { return '<button type="button" data-a="nav" data-v="' + v + '" class="' + (view === v || (v === 'home' && view === 'ex') || (v === 'appts' && view === 'book') ? 'on' : '') + '">' + icon(ic) + esc(label) + (v === 'chat' && u ? '<span class="dot">' + u + '</span>' : '') + '</button>'; }
    return '<nav class="nav" aria-label="Navigation"><div>' + b('home', 'home', t('navToday')) + b('appts', 'cal', t('navAppts')) + b('progress', 'chart', t('navProgress')) + b('chat', 'chat', t('navChat')) + '</div></nav>';
  }
  function kasse() { var k = user && user.user_metadata && user.user_metadata.kasse; if (!k) try { k = localStorage.getItem('lp_kasse'); } catch (e) {} return k || ''; }
  function setKasse(k) { try { localStorage.setItem('lp_kasse', k); } catch (e) {} if (user && sb) sb.auth.updateUser({ data: { kasse: k } }).then(function (r) { if (r.data && r.data.user) user = r.data.user; }); }
  function kasseSelect(id) {
    var k = kasse();
    return '<label class="field">' + esc(t('insT')) + '<select id="' + id + '" data-a="kasse"><option value="">' + esc(t('insSkip')) + '</option><option value="privat"' + (k === 'privat' ? ' selected' : '') + '>' + esc(t('insPriv')) + '</option><option value="gkv"' + (k === 'gkv' ? ' selected' : '') + '>' + esc(t('insGkv')) + '</option></select></label>';
  }
  function kasseChips() {
    var k = signKasse;
    function c(v, lab) { return '<button type="button" data-a="skasse" data-k="' + v + '" class="kchip' + (k === v ? ' on' : '') + '">' + esc(lab) + '</button>'; }
    return '<div class="field">' + esc(t('insT')) + '<div class="kchips">' + c('privat', t('insPriv')) + c('gkv', t('insGkv')) + c('skip', t('insSkip')) + '</div></div>';
  }
  function langSelect(id) {
    return '<label class="field">' + esc(t('language')) + '<select id="' + id + '" data-a="lang">' + LANGS.map(function (k) { return '<option value="' + k + '"' + (k === lang ? ' selected' : '') + '>' + esc(L[k].name) + '</option>'; }).join('') + '</select></label>';
  }
  function authView() {
    var title = authMode === 'reset' ? t('newPw') : 'PhysioPro';
    var form = authMode === 'reset'
      ? '<label class="field">' + esc(t('newPw')) + '<input id="pw" type="password" autocomplete="new-password" minlength="8"></label>' +
        '<div class="msg' + (authOk ? ' ok' : '') + '">' + esc(authMsg) + '</div><button class="btn" data-a="savepw">' + esc(t('savePw')) + '</button>'
      : '<label class="field">' + esc(t('email')) + '<input id="em" type="email" autocomplete="username" inputmode="email"></label>' +
        '<label class="field">' + esc(t('password')) + '<input id="pw" type="password" autocomplete="' + (authMode === 'signup' ? 'new-password' : 'current-password') + '"></label>' +
        (authMode === 'signup' ? '<label class="field">' + esc(t('yourName')) + '<input id="nm" autocomplete="name"></label><label class="field">' + esc(t('phoneReq')) + '<input id="ph" type="tel" autocomplete="tel" inputmode="tel" required placeholder="+49 …"></label>' + kasseChips() : '') +
        '<div class="msg' + (authOk ? ' ok' : '') + '">' + esc(authMsg) + '</div>' + (resendEmail ? resendBtn() : '') +
        (authMode === 'signup'
          ? '<button class="btn" data-a="signup">' + esc(t('signup')) + '</button>' + spamBox() + '<button class="btn ghost" data-a="tologin">' + esc(t('login')) + '</button>'
          : '<button class="btn" data-a="login">' + esc(t('login')) + '</button><button class="btn ghost" data-a="tosignup">' + esc(t('signup')) + '</button><button class="btn link" data-a="forgot">' + esc(t('forgot')) + '</button>') +
        '<button class="btn link" data-a="rolereset" style="color:var(--mu)">← ' + esc(t('roleBack')) + '</button>';
    return '<div class="wrap" style="padding-top:calc(48px + env(safe-area-inset-top))">' +
      '<div class="logo"><img src="/logo-glyph.png" alt="" style="width:100%;height:100%;display:block"></div>' +
      '<div><h1>' + (authMode === 'reset' ? esc(title) : 'Physio<span style="color:#2F66F0">Pro</span>') + '</h1><p class="mu" style="font-weight:700;margin-top:4px">' + esc(t('authSub')) + '</p></div>' +
      form + langSelect('lsel') + '</div>';
  }
  function spamBox() {
    return '<div style="display:flex;gap:10px;align-items:flex-start;background:#FFF1D1;color:#5C3D00;border-radius:14px;padding:12px 14px;font-size:.92rem;line-height:1.45;font-weight:700">' +
      '<span style="flex:none;color:#8A5A00">' + icon('mail', 20) + '</span><span>' + esc(t('spamBox')) + '</span></div>';
  }
  function nolinkView() {
    return '<div class="wrap" style="padding-top:calc(48px + env(safe-area-inset-top))"><div class="logo"><img src="/logo-glyph.png" alt="" style="width:100%;height:100%;display:block"></div>' +
      '<h1>' + esc(t('nolinkT')) + '</h1><p class="mu" style="font-size:1.05rem;line-height:1.5">' + esc(t('nolinkB')) + '</p>' +
      '<p style="font-weight:800">' + esc(user && user.email) + '</p>' +
      '<button class="btn" data-a="retry">' + esc(t('retry')) + '</button><button class="btn ghost" data-a="logout">' + esc(t('logout')) + '</button>' + langSelect('lsel') + '</div>';
  }
  function first() { return String(link.patient_name || '').split(' ')[0]; }
  function xpTotal() { return logs.length * 10; }
  function levelOf(x) { return Math.floor(x / 100) + 1; }
  function ring(pct, size) {
    var r = (size - 12) / 2, c = 2 * Math.PI * r;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#DDE1E7" stroke-width="10"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (pct >= 100 ? '#D9A23A' : '#0F6B5C') + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - Math.min(pct, 100) / 100)) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')" style="transition:stroke-dashoffset .6s"/></svg>';
  }
  // ── Dokumente mit dem Finger unterschreiben ──
  function pname() { return (user && user.user_metadata && user.user_metadata.name) || (link && link.patient_name) || ''; }
  function physioDocs() { return window.PP_DOCS && link ? PP_DOCS.forTherapist(tinfo[link.physio_id] || {}, { patient: pname() }) : []; }
  function pendingDocs() { return physioDocs().filter(function (d) { return !signed.some(function (x) { return x.kind === d.key && x.version === d.v; }); }); }
  function sgEl() { var el = document.getElementById('sigov'); if (!el) { el = document.createElement('div'); el.id = 'sigov'; document.body.appendChild(el); } document.body.style.overflow = 'hidden'; return el; }
  function sgClose() { var el = document.getElementById('sigov'); if (el) el.remove(); document.body.style.overflow = ''; sgs = null; }
  function openSign(after) {
    var docs = pendingDocs(); if (!docs.length) { if (after) after(); return; }
    sgs = { docs: docs, i: 0, after: after, done: [] }; sgDraw();
  }
  function sgDraw() {
    var d = sgs.docs[sgs.i], n = sgs.docs.length, el = sgEl();
    el.innerHTML = '<div class="sg"><div class="sg-top"><button class="sg-x" data-sg="x" aria-label="' + esc(t('close')) + '">' + icon('x', 22) + '</button><div class="sg-prog"><i style="width:' + Math.round((sgs.i) / n * 100) + '%"></i></div><b>' + (sgs.i + 1) + '/' + n + '</b></div>' +
      '<div class="sg-in">' + (sgs.i === 0 ? '<div class="sg-intro">' + icon('pen', 22) + '<span>' + esc(t('docIntro').replace('{n}', n)) + '</span></div>' : '') +
      (function () { var tl = (link && tinfo[link.physio_id]) || {}; return '<div class="sg-brand">' + (tl.logo ? '<img src="' + esc(tl.logo) + '" alt="Logo">' : '') + '<span>' + esc(tl.name || '') + '</span></div>'; })() + '<p class="sg-step"><span>1</span>' + esc(t('docStep1')) + '</p><h2>' + esc(d.title) + '</h2>' + (!deut() ? '<p class="mu" style="font-weight:700;margin:0 0 8px">' + esc(t('docLang')) + '</p>' : '') +
      (function () { if (deut()) return '<div class="sg-doc">' + esc(d.body) + '</div>'; trLoad(); var tr = trMap[d.body], orig = sgs.orig || tr == null;
        if (tr == null && !sgs.trBusy) { sgs.trBusy = true; var cur = sgs; trFetch([d.body]).then(function () { if (sgs === cur) { cur.trBusy = false; sgDraw(); } }); }
        return (orig ? '' : '<p class="sg-trn">' + esc(t('trDocNote')) + '</p>') + '<div class="sg-doc">' + esc(orig ? d.body : tr) + '</div>' + (tr == null ? '<p class="mu" style="font-weight:700">' + esc(t('loadingT')) + '</p>' : '<button type="button" class="trl sg-trb" data-sg="trdoc">🌐 ' + esc(orig ? t('trShow') : t('trOrig')) + '</button>'); })() +
      '<p class="sg-step"><span>2</span>' + esc(t('docStep2')) + '</p>' +
      '<div class="sg-padw"><canvas id="sg-pad"></canvas><span class="sg-hint" id="sg-hint">' + icon('pen', 18) + ' ' + esc(t('docSignHere')) + '</span><span class="sg-line"></span><button type="button" class="sg-clr" data-sg="clr">' + esc(t('docClear')) + '</button></div>' +
      '<label class="field">' + esc(t('docName')) + '<input id="sg-nm" value="' + esc(pname()) + '" autocomplete="name"></label>' +
      '<label class="sg-ok"><input type="checkbox" id="sg-ok"><span>' + esc(t('docAgree')) + '</span></label>' +
      '<div class="msg" id="sg-msg"></div><button class="btn" data-sg="go">' + esc(sgs.i + 1 < n ? t('docNext') : t('docFinish')) + '</button></div></div>';
    el.scrollTop = 0; var sc = el.querySelector('.sg'); if (sc) sc.scrollTop = 0;
    sgPad();
  }
  var sgInk = false;
  function sgPad() {
    var c = document.getElementById('sg-pad'); if (!c) return;
    var r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    var g = c.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#142A45';
    sgInk = false; var down = false, lx = 0, ly = 0;
    function pos(e) { var b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    c.addEventListener('pointerdown', function (e) { e.preventDefault(); down = true; try { c.setPointerCapture(e.pointerId); } catch (x) {} var p = pos(e); lx = p[0]; ly = p[1]; g.beginPath(); g.arc(lx, ly, 1.2, 0, 7); g.fillStyle = '#142A45'; g.fill(); if (!sgInk) { sgInk = true; var h = document.getElementById('sg-hint'); if (h) h.style.display = 'none'; } });
    c.addEventListener('pointermove', function (e) { if (!down) return; e.preventDefault(); var p = pos(e); g.beginPath(); g.moveTo(lx, ly); g.lineTo(p[0], p[1]); g.stroke(); lx = p[0]; ly = p[1]; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { c.addEventListener(ev, function () { down = false; }); });
  }
  function sgMsg(m) { var x = document.getElementById('sg-msg'); if (x) x.textContent = m || ''; }
  function sgSubmit(btn) {
    var d = sgs.docs[sgs.i], nm = ((document.getElementById('sg-nm') || {}).value || '').trim(), ok = (document.getElementById('sg-ok') || {}).checked;
    if (!sgInk) return sgMsg(t('docNeedSig'));
    if (nm.length < 3) return sgMsg(t('docNeedName'));
    if (!ok) return sgMsg(t('docNeedOk'));
    var c = document.getElementById('sg-pad'), out = document.createElement('canvas'), k = Math.min(1, 600 / c.width);
    out.width = Math.round(c.width * k); out.height = Math.round(c.height * k);
    var g = out.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height); g.drawImage(c, 0, 0, out.width, out.height);
    var png = out.toDataURL('image/png');
    btn.disabled = true; btn.textContent = '…';
    var row = { link_id: link.id, kind: d.key, version: d.v, title: d.title, body: d.body, signed_name: nm, signature: png, user_agent: navigator.userAgent.slice(0, 200) };
    sb.from('pt_consents').insert(row).select('id, kind, version, title, body, signed_name, signature, accepted_at').single().then(function (r) {
      if (r.error) { btn.disabled = false; btn.textContent = t('docNext'); return sgMsg(r.error.message); }
      var row2 = r.data || row; if (!row2.accepted_at) row2.accepted_at = new Date().toISOString();
      signed.push(row2); sgs.done.push(d.title);
      if (sgs.i + 1 < sgs.docs.length) { sgs.i++; sgDraw(); return; }
      sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: '✍️ ' + L.de.docSignedMsg + ': ' + sgs.done.join(', ') }).select('id').single().then(function (m) { if (m.data) sb.functions.invoke('push', { body: { message_id: m.data.id } }).catch(function () {}); });
      var el = sgEl(), after = sgs.after;
      el.innerHTML = '<div class="sg"><div class="sg-in sg-fin"><div class="big">' + icon('check', 46) + '</div><h2>' + esc(t('docDoneT')) + '</h2><p class="mu">' + esc(t('docDoneSub')) + '</p><button class="btn" data-sg="fin">' + esc(t('cont')) + '</button></div></div>';
      sgs = { after: after, fin: true };
    });
  }
  // Unterschriebenes Dokument als echtes PDF herunterladen (Text + Unterschrift)
  var jspdfP = null;
  function loadJsPdf() {
    if (window.jspdf) return Promise.resolve(window.jspdf);
    if (!jspdfP) jspdfP = new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'; sc.onload = function () { ok(window.jspdf); }; sc.onerror = function () { jspdfP = null; no(); }; document.head.appendChild(sc); });
    return jspdfP;
  }
  function pdfTxt(x) { return String(x || '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D\u201E]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[\u2022\u25CF]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u20AC]/g, ''); }
  function sgPdf(x, btn) {
    var lbl = btn && btn.querySelector('span'), old = lbl && lbl.textContent; if (lbl) lbl.textContent = '…';
    loadJsPdf().then(function (J) {
      var doc = new J.jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 20, y = 22, ti = (link && tinfo[link.physio_id]) || {};
      function page(h) { if (y + h > 280) { doc.addPage(); y = 20; } }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(110);
      doc.text(pdfTxt((ti.name ? ti.name + ' · ' : '') + 'PhysioPro'), M, y); y += 10;
      doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
      doc.splitTextToSize(pdfTxt(x.title || x.kind), W - 2 * M).forEach(function (l) { page(8); doc.text(l, M, y); y += 7.5; }); y += 3;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
      String(x.body || '').split('\n').forEach(function (par) {
        var ls = par.trim() ? doc.splitTextToSize(pdfTxt(par), W - 2 * M) : [''];
        ls.forEach(function (l) { page(5.2); doc.text(l, M, y); y += 5.2; });
      });
      y += 8; page(50);
      doc.setDrawColor(200); doc.line(M, y, W - M, y); y += 7;
      doc.setFontSize(10); doc.setTextColor(90); doc.text(pdfTxt(t('signedOn')) + ' ' + new Date(x.accepted_at).toLocaleString(lang), M, y); y += 4;
      if (x.signature && /^data:image\/(png|jpe?g)/.test(x.signature)) { try { doc.addImage(x.signature, /png/.test(x.signature) ? 'PNG' : 'JPEG', M, y, 70, 26); } catch (e) {} y += 28; }
      doc.setDrawColor(60); doc.line(M, y, M + 80, y); y += 5; doc.setTextColor(20); doc.text(pdfTxt(x.signed_name || ''), M, y);
      var fn = (String(x.title || x.kind || 'Dokument').replace(/[^A-Za-z0-9ÄÖÜäöüß _-]+/g, '').trim().replace(/\s+/g, '_') || 'Dokument') + '_' + String(x.accepted_at || '').slice(0, 10) + '.pdf';
      var blob = doc.output('blob'), file = null; try { file = new File([blob], fn, { type: 'application/pdf' }); } catch (e) {}
      if (lbl) lbl.textContent = old;
      var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (ios && file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: fn }).catch(function () {}); return; }
      var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
      toast(t('docPdfOk'));
    }).catch(function () { if (lbl) lbl.textContent = old; toast(t('errNet')); });
  }
  function sgShowSigned() {
    var el = sgEl();
    el.innerHTML = '<div class="sg"><div class="sg-top"><button class="sg-x" data-sg="x" aria-label="' + esc(t('close')) + '">' + icon('x', 22) + '</button><b style="flex:1">' + esc(t('myDocs')) + '</b></div><div class="sg-in">' +
      (signed.length ? signed.map(function (x, i) {
        return '<details class="sg-sd"><summary><b>' + esc(x.title || x.kind) + '</b><small>' + esc(t('signedOn')) + ' ' + new Date(x.accepted_at).toLocaleDateString(lang) + '</small></summary>' +
          (x.body ? '<div class="sg-doc">' + esc(x.body) + '</div>' : '') + (x.signature ? '<img src="' + esc(x.signature) + '" alt="" class="sg-img">' : '') + '<p class="mu">' + esc(x.signed_name) + ' · ' + new Date(x.accepted_at).toLocaleString(lang) + '</p></details>' +
          '<button type="button" class="btn ghost sg-dl" data-sg="pdf" data-i="' + i + '">' + icon('dl', 20) + '<span>' + esc(t('docPdf')) + '</span></button>';
      }).join('') : '<p class="mu">—</p>') + '</div></div>';
    sgs = { view: true };
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#sigov [data-sg]'); if (!b) return;
    var a = b.getAttribute('data-sg');
    if (a === 'x') { sgClose(); render(); }
    else if (a === 'clr') { var c = document.getElementById('sg-pad'); if (c) { c.getContext('2d').clearRect(0, 0, c.width * 4, c.height * 4); sgInk = false; var h = document.getElementById('sg-hint'); if (h) h.style.display = ''; } }
    else if (a === 'go') sgSubmit(b);
    else if (a === 'pdf') { var sx = signed[+b.getAttribute('data-i')]; if (sx) sgPdf(sx, b); }
    else if (a === 'trdoc') { if (sgs && sgs.docs) { sgs.orig = !sgs.orig; sgDraw(); } }
    else if (a === 'fin') { var af = sgs && sgs.after; sgClose(); render(); if (af) af(); }
  });


  // ── Avatar, Wolke & Level (Redesign) ──
  var IMG = '/app/img/', avPick = null, waved = false, waveT = null;
  var AV_KEYS = (function () { var r = []; ['w1', 'm1', 'w2', 'm2', 'w3', 'm3', 'w4', 'm4'].forEach(function (k) { ['', 'c', 'd', 'e', 'b'].forEach(function (x) { r.push(x + k); }); }); return r; })();
  // Figuren mit je 6 Outfits (Bilder in /app/img/av/), sortiert nach Alter
  var CHARS = (function () { var r = [], G = [['a', [0, 1, 3]], ['b', [0, 1, 3]], ['c', [2, 4]], ['d', [2, 4]]]; G.forEach(function (g) { g[1].forEach(function (sh) { r.push('s' + sh + 'w' + g[0], 's' + sh + 'm' + g[0]); }); }); return r; })();
  function isS() { return false; }
  var AV_FR = ['#2F66F0', '#22A06B', '#F08A24', '#8B5CF6', '#E5B52E'];
  var LV_T = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  var missed = (function () { try { var p = Number(localStorage.getItem('lp_last') || 0); localStorage.setItem('lp_last', String(Date.now())); return p > 0 && Date.now() - p > 2 * 864e5; } catch (e) { return false; } })();
  function myAv() { var a = null; try { a = localStorage.getItem('lp_av'); } catch (e) {} if (AV_KEYS.indexOf(a) < 0) { var m = (user && user.user_metadata) || {}; a = m.avatar; } return AV_KEYS.indexOf(a) >= 0 ? a : ''; }
  function avSync() {
    // Auswahl auf dem Gerät hat Vorrang; falls das Speichern am Server nicht geklappt hat, wird es nachgeholt
    if (!user || !sb) return; var a = null, f = null; try { a = localStorage.getItem('lp_av'); f = localStorage.getItem('lp_avf'); } catch (e) {}
    if (AV_KEYS.indexOf(a) < 0) return; var m = user.user_metadata || {}; f = parseInt(f, 10) || 0;
    if (m.avatar === a && Number(m.aframe || 0) === f) return;
    sb.auth.updateUser({ data: { avatar: a, aframe: f } }).then(function (r) { if (r.data && r.data.user) user = r.data.user; }).catch(function () {});
  }
  function avHead(a) { return isS(a) ? IMG + 'av/' + a + 'h.webp' : IMG + a + '.webp?v=2'; }
  function myFrI() { var f = null; try { f = localStorage.getItem('lp_avf'); } catch (e) {} if (f == null) { var m = (user && user.user_metadata) || {}; f = m.aframe; } f = parseInt(f, 10); return f >= 0 && f < AV_FR.length ? f : 0; }
  function meAv(size, edit) {
    var a = myAv();
    return '<button type="button" class="meav" data-a="avatar" aria-label="' + esc(t('avT')) + '" style="width:' + size + 'px;height:' + size + 'px;box-shadow:0 0 0 3px ' + AV_FR[myFrI()] + '">' +
      (a ? '<img src="' + avHead(a) + '" alt="">' : '<span>' + esc((pname() || '?').charAt(0).toUpperCase()) + '</span>') + (edit ? '<i>' + icon('pen', 12) + '</i>' : '') + '</button>';
  }
  function lvTier(lv) { var r = 1; LV_T.forEach(function (x) { if (lv >= x) r = x; }); return r; }
  function lvImg(lv, size) { return '<img src="' + IMG + 'lv' + lvTier(lv) + '.webp?v=2" alt="" width="' + size + '" height="' + size + '" style="object-fit:contain">'; }
  function fireImg(size) { return '<img src="' + IMG + 'fire.webp" alt="" width="' + size + '" height="' + size + '" style="object-fit:contain">'; }
  function cloud(pose, size, cls) { return '<img class="cloud c-' + pose + ' ' + (cls || '') + '" src="' + IMG + 'n_' + pose + '.webp" alt="" width="' + size + '" height="' + size + '" data-a="cloudtap" draggable="false">'; }
  // Die Wolke entscheidet selbst, wie sie sich fühlt
  function cloudMood(n, left, s, hr) {
    var last = logs.reduce(function (m, l) { return l.day > m ? l.day : m; }, '');
    var away = n === 0 && (missed || (last && last < addDays(-2)));
    if (!items.length) return ['hallo', t('mEmpty')];
    if (left === 0) return hr >= 21 || hr < 5 ? ['schlaf', t('mRest')] : hr >= 19 ? ['ruhe', t('mRest')] : [['jubel', 'stolz', 'liebe', 'vamos'][new Date().getDate() % 4], t('mDone')];
    if (away) return ['liebe', t('mMiss')];
    if (n === 0 && s > 0 && hr >= 18) return ['eilig', t('mRisk')];
    if (!waved) return ['hallo', n === 0 ? t('mStart') : t('mLeft').replace('{n}', left)];
    return n === 0 ? ['tipp', t('mStart')] : ['dehnen', t('mLeft').replace('{n}', left)];
  }
  function waveLater() {
    if (waved || waveT) return;
    waveT = setTimeout(function () {
      waved = true; var c = document.querySelector('.h-tip .cloud.c-hallo'); if (!c) return;
      var n = items.filter(function (x) { return doneToday(x.id); }).length; if (!items.length || n === items.length) return;
      var pose = n === 0 ? 'tipp' : 'dehnen'; c.src = IMG + 'n_' + pose + '.webp'; c.className = 'cloud c-' + pose;
    }, 7000);
  }
  function avSheet() {
    var cur = avPick.a, fr = avPick.f;
    return '<div class="ov" data-a="avclose"><div class="sheet avsh" data-stop="1">' +
      '<div style="display:flex;align-items:center;gap:12px"><h2 style="flex:1">' + esc(t('avT')) + '</h2><button class="icon-btn" data-a="avclose" aria-label="' + esc(t('back')) + '">✕</button></div>' +
      '<div class="avbig" style="box-shadow:0 0 0 5px ' + AV_FR[fr] + '"><img src="' + IMG + cur + '.webp?v=3" alt=""></div>' +
      '<div class="avgrid">' + AV_KEYS.map(function (k) { return '<button type="button" data-a="avsel" data-k="' + k + '" class="' + (k === cur ? 'on' : '') + '" aria-label="Avatar"><img src="' + IMG + k + '.webp?v=3" alt="" loading="lazy"></button>'; }).join('') + '</div>' +
      '<b style="font-size:.95rem">' + esc(t('avFrame')) + '</b><div class="avfr">' + AV_FR.map(function (c, i) { return '<button type="button" data-a="avfr" data-n="' + i + '" class="' + (i === fr ? 'on' : '') + '" style="background:' + c + '" aria-label="' + esc(t('avFrame')) + ' ' + (i + 1) + '"></button>'; }).join('') + '</div>' +
      '<button class="btn" data-a="avsave">' + esc(t('avSave')) + '</button></div></div>';
  }
  function avSave() {
    var a = avPick.a, f = avPick.f; avPick = null;
    try { localStorage.setItem('lp_av', a); localStorage.setItem('lp_avf', String(f)); } catch (e) {}
    if (user) { user.user_metadata = Object.assign({}, user.user_metadata, { avatar: a, aframe: f }); sb.auth.updateUser({ data: { avatar: a, aframe: f } }).then(function (r) { if (r.data && r.data.user) user = r.data.user; }).catch(function () {}); }
    avPick = null; render(); toast(t('avSaved'));
  }
  function routeUrl(x) { var d = x && x.lat && x.lng ? x.lat + ',' + x.lng : [x && x.name, x && x.zip, x && x.city].filter(Boolean).join(' '); return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(d); }
  function mascot(mood) {
    // Eigene Figur „Physi“: freundlicher Tropfen mit Stirnband
    var arms = mood === 'party' ? '<path d="M18 52 L6 34" stroke="#1E3A5F" stroke-width="6" stroke-linecap="round"/><path d="M82 52 L94 34" stroke="#1E3A5F" stroke-width="6" stroke-linecap="round"/>'
      : '<path d="M18 60 L8 70" stroke="#1E3A5F" stroke-width="6" stroke-linecap="round"/><path d="M82 56 L94 44" stroke="#1E3A5F" stroke-width="6" stroke-linecap="round"/>';
    var mouth = mood === 'party' ? '<path d="M38 62 Q50 76 62 62 Z" fill="#fff"/>' : mood === 'sleepy' ? '<path d="M42 66 Q50 70 58 66" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>' : '<path d="M40 63 Q50 72 60 63" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>';
    return '<svg class="physi ' + (mood || '') + '" viewBox="0 0 100 100" width="84" height="84" aria-hidden="true">' + arms +
      '<path d="M50 10 C74 10 86 32 86 56 C86 78 70 92 50 92 C30 92 14 78 14 56 C14 32 26 10 50 10 Z" fill="url(#pg)"/>' +
      '<defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B74D0"/><stop offset="1" stop-color="#1E3A5F"/></linearGradient></defs>' +
      '<path d="M17 38 Q50 26 83 38 L83 46 Q50 34 17 46 Z" fill="#D9A23A"/><circle cx="84" cy="42" r="5" fill="#D9A23A"/>' +
      '<circle cx="38" cy="52" r="6.5" fill="#fff"/><circle cx="62" cy="52" r="6.5" fill="#fff"/><circle cx="39.5" cy="53" r="3.2" fill="#142A45"/><circle cx="63.5" cy="53" r="3.2" fill="#142A45"/>' +
      '<circle cx="30" cy="64" r="4" fill="#E3B9A4" opacity=".7"/><circle cx="70" cy="64" r="4" fill="#E3B9A4" opacity=".7"/>' + mouth + '</svg>';
  }
  function badgeList(s, xp, n, total) {
    var days = {}; logs.forEach(function (l) { days[l.day] = 1; }); var dCount = Object.keys(days).length;
    return [
      ['🌱', t('bFirst'), logs.length >= 1], ['🔥', t('bS3'), s >= 3], ['🏆', t('bS7'), s >= 7],
      ['⚡', t('b100'), xp >= 100], ['⭐', t('bLv3'), xp >= 200], ['💪', t('b10d'), dCount >= 10], ['🎯', t('bAll'), total > 0 && n >= total]
    ];
  }
  function homeView() {
    var n = items.filter(function (x) { return doneToday(x.id); }).length, s = streak(), xp = xpTotal(), lv = levelOf(xp);
    var pct = items.length ? Math.round(n / items.length * 100) : 0, ti = tinfo[link.physio_id] || {};
    var days = {}; logs.forEach(function (l) { days[l.day] = 1; });
    var now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    var wk = '', wd = t('days'), wkDone = 0;
    for (var i = 0; i < 7; i++) { var d = new Date(mon); d.setDate(mon.getDate() + i); var on = days[dkey(d)]; if (on) wkDone++; wk += '<span class="wd' + (on ? ' on' : '') + (dkey(d) === today() ? ' td' : '') + '">' + (on ? '🔥' : esc(wd[i])) + '</span>'; }
    var hr = now.getHours(), greet = hr < 11 ? t('gm') : hr < 18 ? t('gd') : t('ge'), emo = hr < 11 ? '☀️' : hr < 18 ? '👋' : '🌙';
    var doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5), mot = t('mot' + (1 + doy % 4));
    var left = items.length - n, mood = !items.length ? 'happy' : left === 0 ? 'party' : n === 0 && hr >= 20 ? 'sleepy' : 'happy';
    var say = !items.length ? t('mEmpty') : left === 0 ? t('mDone') : n === 0 ? t('mStart') : t('mLeft').replace('{n}', left);
    var h = '<div class="hhero"><span class="blob b1"></span><span class="blob b2"></span><div class="hhero-in">' +
      '<div class="hrow">' + meAv(54, true) + '<div style="flex:1"></div><span class="firechip">' + fireImg(22) + s + ' ' + esc(s === 1 ? t('dayS') : t('daysS')) + '</span>' +
      '<button class="icon-btn glass" data-a="refresh" aria-label="' + esc(t('refresh')) + '" style="margin-right:8px">' + icon('refresh', 22) + '</button>' +
      '<button class="icon-btn glass" data-a="sheet" aria-label="' + esc(t('settings')) + '" style="position:relative">' + icon('gear', 22) + (otherUnread ? '<span class="dot" style="top:-4px;right:-4px;left:auto">' + otherUnread + '</span>' : '') + '</button></div>' +
      '<h1>' + esc(greet) + ', ' + esc(first()) + ' ' + emo + '</h1><p>' + esc(mot) + '</p>' +
      '<div class="hphys">' + avatar(ti, 26) + '<span>' + esc(t('yourPhysio')) + ': <b>' + esc(ti.name || 'PhysioPro') + '</b></span></div>' +
      '<div class="hstats"><span><img src="' + IMG + 'xp.webp" alt="" width="40" height="40"><b>' + xp + '</b><small>' + esc(t('xpT')) + '</small></span><span>' + fireImg(40) + '<b>' + s + '</b><small>' + esc(t('streakT')) + '</small></span><span>' + lvImg(lv, 40) + '<b>' + lv + '</b><small>' + esc(t('levelT')) + '</small></span></div>' +
      '</div></div><div class="wrap hwrap">';
    h += pushCard();
    if (!standalone()) h += '<button class="btn ghost" data-a="install" style="display:flex;align-items:center;justify-content:center;gap:8px">' + icon('phone', 20) + esc(t('instBtn')) + '</button>';
    var pd = pendingDocs();
    if (pd.length) h += '<button class="card sgcard" data-a="signdocs"><span class="sgic">' + icon('pen', 26) + '</span><span style="flex:1;text-align:left"><b>' + esc(t('docsT').replace('{n}', pd.length)) + '</b><small>' + esc(t('docsSub')) + '</small></span><span class="sgbtn">' + esc(t('docGo')) + '</span></button>';
    if (!myAv()) h += '<button class="card avcard" data-a="avatar"><span class="avst">' + ['w1', 'cm1', 'dw3', 'em4'].map(function (k) { return '<img src="' + IMG + k + '.webp?v=3" alt="">'; }).join('') + '</span><span style="flex:1;text-align:left"><b>' + esc(t('avPickT')) + '</b><small>' + esc(t('avPickS')) + '</small></span><span class="ar">›</span></button>';
    var cm = cloudMood(n, left, s, hr);
    h += '<div class="card mcard' + (left === 0 && items.length ? ' won' : '') + (cm[0] === 'muede' ? ' sad' : '') + '">' + cloud(cm[0], 96) + '<div class="bubble">' + esc(cm[1]) + '</div></div>';
    waveLater();
    if (!items.length) return h + '<div class="card empty">' + icon('dumb', 36) + '<p style="margin-top:10px">' + esc(t('emptyPlan')) + '</p></div></div>';
    h += '<div class="card goal2"><div class="ringw">' + ring(pct, 96) + '<b>' + n + '/' + items.length + '</b></div><div style="flex:1;min-width:0"><h2>' + esc(pct >= 100 ? t('goalDone') : t('dailyGoal')) + '</h2>' +
      '<div class="lvbar"><i style="width:' + (xp % 100) + '%"></i></div><div class="mu" style="font-size:.78rem;font-weight:800">' + esc(t('levelT')) + ' ' + lv + ' · ' + (xp % 100) + '/100 ' + esc(t('xpT')) + '</div>' +
      '<div class="wkrow">' + wk + '</div><div class="mu" style="font-size:.78rem;font-weight:800">' + esc(t('weekGoal')) + ' · ' + Math.min(wkDone, 5) + '/5</div></div></div>';
    if (items.length && left === 0 && !hasNextAppt()) h += '<button class="card ncard" data-a="book"><span class="ncal"><small>📅</small><b>+</b></span><span style="flex:1;text-align:left"><small>' + esc(t('reviewApptQ')) + '</small><b>' + esc(t('reviewApptBtn')) + '</b></span><span class="ar">›</span></button>';
    var nx = (appts || []).filter(function (a) { return a.datum >= today(); })[0];
    if (nx) {
      var nd = new Date(nx.datum + 'T12:00:00');
      h += '<button class="card ncard" data-a="nav" data-v="appts"><span class="ncal"><small>' + esc(nd.toLocaleDateString(lang, { month: 'short' })) + '</small><b>' + nd.getDate() + '</b></span><span style="flex:1;text-align:left"><small>' + esc(t('nextAppt')) + '</small><b>' + esc(nd.toLocaleDateString(lang, { weekday: 'long' })) + ', ' + esc(String(nx.zeit || '').slice(0, 5)) + '</b></span><span class="ar">›</span></button>';
    }
    if (note) h += '<div class="note"><b>' + esc(t('noteFrom')) + ':</b> ' + esc(note) + '</div>';
    h += '<h2 class="sec">' + esc(t('pathT')) + ' <span>' + n + '/' + items.length + '</span></h2><div class="plist fun">';
    var nextIdx = -1, cols = ['#E8EEF6', '#F7EFE3', '#E8F7EE', '#F3EBFF', '#FFEAF0', '#E3F6F6'];
    items.forEach(function (x, i) { if (nextIdx < 0 && !doneToday(x.id)) nextIdx = i; });
    h += items.map(function (x, i) {
      var on = doneToday(x.id), nx2 = i === nextIdx;
      return '<button class="prow' + (on ? ' done' : nx2 ? ' next' : '') + '" data-a="open" data-id="' + esc(x.id) + '">' +
        '<span class="pimg" style="background:' + cols[i % cols.length] + '">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="">' : icon('dumb', 28)) + (on ? '<i class="pdone">' + icon('check', 16) + '</i>' : '') + '</span>' +
        '<span class="ptx"><b>' + esc(x.name) + '</b><small>' + esc(x.sets || '') + ' · +10 ' + esc(t('xpT')) + '</small></span>' +
        (on ? '<span class="pst ok">' + icon('check', 18) + '</span>' : nx2 ? '<span class="pst go">' + esc(t('start')) + ' ›</span>' : '<span class="pst ar">›</span>') + '</button>';
    }).join('') + '</div>';
    
    h += '<div class="card tip">' + cloud('tipp', 78) + '<div><b>' + esc(t('tipT')) + '</b><p>' + esc(t('tip' + (1 + doy % 5))) + '</p></div></div>';
    return h + '</div>';
  }
  function exView() {
    var heute = items.filter(function (i) { return i.id === exId; })[0], x = heute;
    if (openDay != null && openDay !== PPWoche.idx()) x = PPWoche.forDay(itemsAll, openDay).filter(function (i) { return i.id === exId; })[0] || heute;
    if (!x) x = itemsAll.filter(function (i) { return i.id === exId; })[0];
    if (!x) { view = 'home'; return homeView(); }
    var on = doneToday(x.id), vor = !heute || x !== heute;
    var h = '<div class="wrap"><div class="top"><button class="icon-btn" data-a="nav" data-v="home" aria-label="' + esc(t('back')) + '">' + icon('back', 22) + '</button><h1 style="font-size:1.3rem;flex:1">' + esc(x.name) + '</h1></div>' +
      '<div class="photo">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="' + esc(x.name) + '">' : icon('dumb', 48)) + '</div>' +
      (x.sets ? '<div class="chips"><span>' + esc(x.sets) + '</span></div>' : '') +
      (vor ? '' : '<div class="card mcard">' + cloud(on ? 'jubel' : 'dehnen', 72) + '<div class="bubble">' + esc(on ? t('mDone1') : t('mEx')) + '</div></div>') +
      (x.desc ? '<div class="card"><h2 style="margin-bottom:6px">' + esc(t('how')) + '</h2><p class="desc">' + esc(x.desc) + '</p>' + (trOn() ? '<button type="button" class="trl" data-a="trorig">🌐 ' + esc(showOrig ? t('trShow') : t('trAuto') + ' · ' + t('trOrig')) + '</button>' : '') + '</div>' : '') +
      '';
    if (vor) return h + '<div class="card"><b>' + esc(t('onDays')) + '</b><p class="desc" style="text-transform:capitalize">' + esc(PPWoche.daysOf(itemsAll, x).map(dayName).join(', ')) + '</p></div></div>';
    h += '<div style="display:flex;flex-direction:column;gap:8px"><h2>' + esc(t('painQ')) + ' <span class="mu">(0–10)</span></h2><div class="pain">';
    for (var i = 0; i <= 10; i++) {
      var sel = pain === i, base = i <= 3 ? '#E8EEF6' : i <= 6 ? '#FFF1D1' : '#FBE0DD', strong = i <= 3 ? '#1E3A5F' : i <= 6 ? '#B45309' : '#B42318';
      h += '<button data-a="pain" data-n="' + i + '" aria-pressed="' + sel + '" style="background:' + (sel ? strong : base) + ';color:' + (sel ? '#fff' : '#1B2230') + '">' + i + '</button>';
    }
    h += '</div></div>' + (on
      ? '<button class="btn ghost" data-a="undo" data-id="' + esc(x.id) + '">' + esc(t('undo')) + '</button>'
      : '<button class="btn" data-a="finish" data-id="' + esc(x.id) + '">' + icon('check', 22) + esc(t('markDone')) + '</button>') + '</div>';
    return h;
  }
  function progressView() {
    var s = streak(), days = {}; logs.forEach(function (l) { days[l.day] = true; });
    var wd = t('days'), week = '';
    var now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    for (var i = 0; i < 7; i++) { var d = new Date(mon); d.setDate(mon.getDate() + i); var on = days[dkey(d)]; week += '<div><i class="' + (on ? 'on' : '') + '">' + (on ? icon('check', 16) : '') + '</i>' + esc(wd[i]) + '</div>'; }
    var active = 0; for (var k = 0; k < 14; k++) if (days[addDays(-k)]) active++;
    var weeks = [];
    for (var w = 5; w >= 0; w--) {
      var from = addDays(-7 * w - 6), to = addDays(-7 * w);
      var ps = logs.filter(function (l) { return l.pain != null && l.day >= from && l.day <= to; }).map(function (l) { return l.pain; });
      weeks.push(ps.length ? Math.round(ps.reduce(function (a, b) { return a + b; }, 0) / ps.length * 10) / 10 : null);
    }
    var hasPain = weeks.some(function (v) { return v != null; });
    var bars = hasPain ? '<div class="bars">' + weeks.map(function (v, i) {
      if (v == null) return '<div><span>&nbsp;</span><em style="height:4px;background:var(--bd)"></em>' + esc(t('week')) + (i + 1) + '</div>';
      var c = v >= 6 ? '#D9A23A' : v >= 4 ? '#D9B57E' : '#0F6B5C';
      return '<div><span>' + v + '</span><em style="height:' + Math.max(6, v * 9) + 'px;background:' + c + '"></em>' + esc(t('week')) + (i + 1) + '</div>';
    }).join('') + '</div>' : '<p class="mu" style="font-weight:700">' + esc(t('noPain')) + '</p>';
    var total = logs.length;
    var xp = xpTotal(), lv = levelOf(xp), tier = lvTier(lv), best = bestStreak();
    return '<div class="wrap"><h1>' + esc(t('progress')) + '</h1>' +
      '<div class="streak"><div class="top"><div class="av" style="background:rgba(255,255,255,.18)">' + fireImg(34) + '</div><div><div style="font-size:1.4rem;font-weight:900">' + s + ' ' + esc(t('streak')) + '</div><div style="color:#BFC6C9;font-size:.88rem">' + esc(t('streakSub')) + '</div></div></div>' +
      '<div class="week">' + week + '</div></div>' +
      '<div class="stats"><div class="card"><b>' + active + '/14</b><span>' + esc(t('activeDays')) + '</span></div><div class="card"><b>' + total + '</b><span>' + esc(t('exDone')) + '</span></div></div>' +
      '<div class="card" style="display:flex;flex-direction:column;gap:10px"><h2>' + esc(t('painTrend')) + '</h2>' + bars + '</div>' +
      '<div class="card lvcard"><div style="display:flex;align-items:center;gap:14px">' + lvImg(lv, 64) + '<div style="flex:1"><b style="font-size:1.25rem">' + esc(t('levelT')) + ' ' + lv + '</b><div class="lvbar"><i style="width:' + (xp % 100) + '%"></i></div><small class="mu" style="font-weight:800">' + esc(t('lvNext').replace('{n}', 100 - xp % 100).replace('{l}', lv + 1)) + '</small></div></div></div>' +
      '<h2>' + esc(t('lvPath')) + '</h2><div class="lvpath">' + LV_T.map(function (x) {
        return '<div class="' + (x === tier ? 'cur' : lv >= x ? 'got' : 'off') + '"><span><img src="' + IMG + 'lv' + x + '.webp?v=2" alt="" loading="lazy"></span>' + esc(t('levelT')) + ' ' + x + '</div>';
      }).join('') + '</div>' +
      '<h2>' + esc(t('streakB')) + '</h2><div class="sbadges">' + [1, 3, 7, 14, 30].map(function (d) {
        return '<div class="' + (best >= d ? 'on' : '') + '"><span>' + fireImg(40) + '</span>' + d + ' ' + esc(d === 1 ? t('dayS') : t('daysS')) + '</div>';
      }).join('') + '</div></div>';
  }
  function vidLive(a) { if (!a || !a.room || !/video|online/i.test(a.art || '') || a.status === 'abgesagt' || a.pend) return false; var st = new Date(a.datum + 'T' + String(a.zeit || '00:00').slice(0, 5) + ':00'); if (isNaN(st)) return false; var en = st.getTime() + ((parseInt(a.dauer, 10) || 30) + 15) * 60000; return Date.now() < en; }
  function hasVideoAppt() { return (appts || []).some(vidLive); }
  function bubble(m) {
      var tm = new Date(m.created_at); var lbl = tm.toLocaleDateString(lang, { day: '2-digit', month: '2-digit' }) + ' ' + ('0' + tm.getHours()).slice(-2) + ':' + ('0' + tm.getMinutes()).slice(-2);
      if (m.file_type === 'tip') return '<div class="bub tipb ' + (m.from_physio ? 'them' : 'me') + '"><span class="tipi">💝</span><span><b>' + esc(t('tipCard')) + ' ' + esc(m.file_name) + ' €</b><br>' + esc(t('tipThanks')) + '</span><small>' + esc(lbl) + '</small></div>';
      if (m.file_type === 'sticker' && window.PP_EMO && PP_EMO.has(m.file_name)) return '<div class="bub stk ' + (m.from_physio ? 'them' : 'me') + '">' + PP_EMO.sticker(m.file_name, lang) + '<small>' + esc(lbl) + '</small></div>';
      var med = m.file_path && window.PP_MEDIA ? PP_MEDIA.html(m, '⬇ ' + t('download')) : m.uploading ? '<div class="mu" style="font-weight:800">' + esc(t('sending')) + '</div>' : '';
      var sy = sysBody(m), tb = sy != null ? sy : trBody(m), canTr = sy == null && trOn() && m.from_physio && !med && m.body && !/^(📹|📅|✅|💝|🛑|✍️)/.test(m.body) && trMap[m.body] != null;
      return '<div class="bub ' + (m.from_physio ? 'them' : 'me') + '">' + med + (med && /^(📷|🎬|📎)/.test(m.body) ? '' : linkify(esc(tb != null ? tb : m.body))) + (canTr ? '<button type="button" class="trl" data-a="trmsg" data-id="' + esc(m.id) + '">🌐 ' + esc(tb != null ? t('trOrig') : t('trBtn')) + '</button>' : '') + '<small>' + esc(lbl) + '</small></div>';
  }
  // Alle Chats auf einen Blick: laufende und frühere Physios
  function chatWhen(ts) { if (!ts) return ''; var d = new Date(ts), n = new Date(); if (dkey(d) === dkey(n)) return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); return d.toLocaleDateString(lang, (n - d) < 6 * 864e5 ? { weekday: 'short' } : { day: '2-digit', month: '2-digit', year: '2-digit' }); }
  function chatLast(c) {
    if (!c.last_body && !c.last_type) return t('chatStart');
    var m = { file_type: c.last_type, file_name: c.last_file, body: c.last_body || '', from_physio: c.last_from_physio }, s = null; try { s = sysBody(m); } catch (e) {}
    if (c.last_type === 'sticker') s = 'Sticker'; s = s != null ? s : /^📹/.test(m.body) ? t('videoCall') : trOn() && trMap[m.body] != null ? trMap[m.body] : m.body;
    return (c.last_from_physio ? '' : t('you') + ': ') + String(s).replace(/\s+/g, ' ').slice(0, 90);
  }
  function chatListView() {
    var h = '<div class="h-wrap ch-wrap"><div class="f-top"><h1>' + esc(t('chatsT')) + '</h1><button type="button" class="ch-new" data-a="gofind">' + icon('plus', 20) + '<span>' + esc(t('newChat')) + '</span></button></div>';
    if (!chatList) return h + '<p class="mu" style="font-weight:700;padding:20px 4px">' + esc(t('loadingT')) + '</p></div>';
    if (!chatList.length) return h + '<div class="h-tip nl">' + cloud('denken', 104) + '<div class="h-bub"><div>' + esc(t('chatsNone')) + '</div></div></div><button class="g-btn" data-a="gofind">' + esc(t('findPhysio')) + '<span>' + I('arrow', 20, 2.4) + '</span></button></div>';
    return h + '<div class="ch-list">' + chatList.map(function (c) {
      return '<button type="button" class="ch-row' + (c.unread ? ' un' : '') + (c.active ? '' : ' old') + '" data-a="chatopen" data-id="' + esc(c.link_id) + '">' + avatar({ name: c.name, photo_url: c.photo_url }, 56) + '<span class="ch-tx"><span class="ch-l1"><b>' + esc(c.name) + '</b><small>' + esc(chatWhen(c.last_at)) + '</small></span><span class="ch-l2"><span>' + esc(chatLast(c)) + '</span>' + (c.unread ? '<i>' + c.unread + '</i>' : '') + '</span>' + (c.active ? '' : '<em>' + esc(t('chatOld')) + '</em>') + '</span></button>';
    }).join('') + '</div></div>';
  }
  function oldChatView() {
    var c = (chatList || []).filter(function (x) { return x.link_id === chatOpen; })[0] || {};
    return '<div class="wrap chatv oldc"><div class="top"><button type="button" class="icon-btn" data-a="chatback" aria-label="' + esc(t('chatsT')) + '">' + icon('back', 22) + '</button>' + avatar({ name: c.name, photo_url: c.photo_url }, 44) + '<h1 class="ch-nm">' + esc(c.name || '') + '</h1></div><div class="chatwrap">' +
      (oldMsgs ? oldMsgs.map(bubble).join('') || '<p class="empty">' + esc(t('chatStart')) + '</p>' : '<p class="empty">' + esc(t('loadingT')) + '</p>') + '</div></div>' +
      '<div class="compose oldbar"><div><span>' + esc(t('chatOldT')) + '</span><button type="button" data-a="tmsg" data-id="' + esc(c.physio_id || '') + '" class="ch-again">' + esc(t('chatAgain')) + '</button></div></div>';
  }
  function chatView() {
    setTimeout(trMsgsAuto, 0);
    var h = '<div class="wrap chatv"><div class="top"><button type="button" class="icon-btn" data-a="chatback" aria-label="' + esc(t('chatsT')) + '">' + icon('back', 22) + '</button>' + avatar(tinfo[link.physio_id] || {}, 44) + '<h1 class="ch-nm">' + esc((tinfo[link.physio_id] || {}).name || t('chat')) + '</h1>' + ((tinfo[link.physio_id] || {}).pays_online ? '<button class="icon-btn tipbtn" data-a="tip" aria-label="' + esc(t('tipBtn')) + '">💝<span class="tl"> ' + esc(t('tipBtn')) + '</span></button>' : '') + (hasVideoAppt() ? '<button class="icon-btn" data-a="video" aria-label="' + esc(t('videoCall')) + '" style="width:auto;padding:0 14px;border-radius:22px;gap:6px;font-weight:800;color:var(--g)">' + icon('video', 20) + esc(t('videoCall')) + '</button>' : '') + '</div>' + pushCard() + '<div class="chatwrap">';
    if (!msgs.length) h += '<p class="empty">' + esc(t('chatEmpty')) + '</p>';
    h += msgs.map(bubble).join('');
    h += '</div></div><div class="compose"><div><label for="cmsg" class="sr">' + esc(t('chatPh')) + '</label><textarea id="cmsg" rows="1" maxlength="2000" placeholder="' + esc(t('chatPh')) + '"></textarea>' +
      '<button class="attach" type="button" data-a="emo" data-emo-btn aria-label="Emoji" style="font-size:1.35rem">😊</button>' +
      '<label class="attach" aria-label="' + esc(t('attach')) + '" title="' + esc(t('attach')) + '">' + icon('clip', 22) + '<input type="file" accept="image/*,video/*" data-a="file" style="display:none"></label>' +
      '<button data-a="send" aria-label="' + esc(t('send')) + '">' + icon('send', 20) + '</button></div></div>';
    return h;
  }
  function overlays() {
    var h = '';
    if (celebrate) {
      var conf = ''; var cols = ['#0F6B5C', '#D9A23A', '#B7CBB3', '#D9B57E', '#1E3A5F'];
      for (var i = 0; i < 24; i++) conf += '<span class="conf" style="left:' + (4 + i * 4) + '%;background:' + cols[i % 5] + ';animation-delay:' + (i % 6) * 0.08 + 's"></span>';
      var high = celebrate.pain != null && celebrate.pain >= 7;
      h += '<div class="ov"><div class="cel">' + conf + (celebrate.levelUp ? '<div class="celimg lvup">' + lvImg(celebrate.levelUp, 130) + '</div>' : '<div class="celimg">' + cloud(high ? 'muede' : celebrate.tip ? 'liebe' : celebrate.booked ? 'stolz' : celebrate.all ? 'vamos' : 'jubel', 140) + '</div>') + '<h2>' + esc(celebrate.tip ? t('tipDoneT') : celebrate.levelUp ? t('levelUp') : celebrate.booked ? t('booked') : t('great')) + '</h2>' +
        '<p class="mu" style="font-size:1.02rem">' + esc(celebrate.tip ? t('tipDoneSub') : celebrate.levelUp ? t('levelUpSub') + ' ' + celebrate.levelUp + '!' : celebrate.booked ? t('bookedSub') : celebrate.all ? t('allDone') : t('oneDone')) + '</p>' + (celebrate.booked || celebrate.tip ? '' : '<p style="font-weight:900;color:#B45309">+10 ' + esc(t('xpT')) + '</p>') +
        (high ? '<p style="font-weight:700;color:#B42318">' + esc(t('painHigh')) + '</p><button class="btn ghost" data-a="tochat">' + esc(t('writePhysio')) + '</button>' : '') +
        (celebrate.all && !hasNextAppt() ? '<p style="font-weight:800;margin:6px 0 0">' + esc(t('reviewApptQ')) + '</p><button class="btn ghost" data-a="celbook">📅 ' + esc(t('reviewApptBtn')) + '</button>' : '') +
        '<button class="btn" data-a="closecel">' + esc(t('cont')) + '</button></div></div>';
    }
    if (incoming) {
      h += '<div class="ov"><div class="cel"><div class="big" style="color:#fff;animation:pop 1s infinite">' + icon('video', 48) + '</div><h2>' + esc(t('incoming')) + '</h2><p class="mu">' + esc(t('incomingSub')) + '</p>' +
        '<a class="btn" style="text-decoration:none" target="_blank" rel="noopener" data-a="acceptcall" href="' + esc(incoming.url) + '">' + esc(t('accept')) + '</a><button class="btn ghost" data-a="declinecall">' + esc(t('decline')) + '</button></div></div>';
    }
    if (apMove) h += apMoveView();
    if (calFor) h += calView();
    if (prOpen) h += privView();
    if (delOpen) h += delView();
    if (consent) h += consentView();
    if (langPick) h += langSheet();
    if (insPick) {
      var kp = kasse(), opt = function (v, ic, lab, sub) { return '<button type="button" class="kp-opt' + (kp === v ? ' on' : '') + '" data-a="kpick" data-k="' + v + '"><span class="kp-ic">' + icon(ic, 22) + '</span><span class="kp-tx"><b>' + esc(lab) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="kp-ck">' + (kp === v ? icon('check', 18) : '') + '</span></button>'; };
      h += '<div class="ov" data-a="kpclose" style="z-index:80"><div class="sheet kp-sheet" data-stop="1">' +
        '<div class="st-head"><h2>' + esc(t('insT')) + '</h2><button type="button" class="st-x" data-a="kpclose" aria-label="' + esc(t('close')) + '">' + icon('x', 20) + '</button></div>' +
        '<div class="kp-list">' + opt('privat', 'shield', t('insPriv'), '') + opt('gkv', 'pulse', t('insGkv'), t('gkvOnly')) + opt('', 'x', t('insNone'), '') + '</div></div></div>';
    }
    if (sheet) {
      var row = function (a, ic, label, sub, cls) { return '<button type="button" class="st-row' + (cls ? ' ' + cls : '') + '" data-a="' + a + '"><span class="st-ic">' + icon(ic, 20) + '</span><span class="st-tx"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="st-ch">›</span></button>'; };
      var tiS = (link && tinfo[link.physio_id]) || {};
      var kv = kasse();
      h += '<div class="ov" data-a="closesheet"><div class="sheet st-sheet" data-stop="1">' +
        '<div class="st-head"><h2>' + esc(t('settings')) + '</h2><button type="button" class="st-x" data-a="closesheet" aria-label="' + esc(t('close')) + '">' + icon('x', 20) + '</button></div>' +
        (user ? '<div class="st-me">' + meAv(48, false) + '<div><b>' + esc(link ? link.patient_name || '' : '') + '</b><small>' + esc(user && user.email || '') + '</small></div></div>' : '') +
        '<div class="st-grp"><div class="st-gt">' + esc(t('stPhysio')) + '</div>' +
          (link ? '<div class="st-row st-static"><span class="st-ic">' + avatar(tiS, 36) + '</span><span class="st-tx"><b>' + esc(tiS.name || 'Physio') + '</b><small>' + esc(t('stYourPhysio')) + '</small></span></div>' : '') +
          (links.length > 1 ? links.filter(function (l) { return !link || l.id !== link.id; }).map(function (l) { var ti = tinfo[l.physio_id] || {}; return '<button type="button" class="st-row" data-a="swlink" data-id="' + esc(l.id) + '"><span class="st-ic">' + avatar(ti, 36) + '</span><span class="st-tx"><b>' + esc(ti.name || 'Physio') + '</b><small>' + esc(t('stSwitch')) + '</small></span><span class="st-ch">›</span></button>'; }).join('') : '') +
          row('gofind', 'search', t('findPhysio'), '') +
          (signed.length ? row('mydocs', 'pen', t('myDocs'), '') : '') +
        '</div>' +
        '<div class="st-grp"><div class="st-gt">' + esc(t('stApp')) + '</div>' +
          row('langpick', 'globe', t('language'), L[lang].name) +
          row('inspick', 'shield', t('insShort'), kv === 'privat' ? t('insPriv') : kv === 'gkv' ? t('insGkv') : t('insNone')) +
          (user ? row('push', 'bell', t('notif'), '') : '') + '<div id="pmsg" class="msg"></div>' +
          (standalone() ? '' : row('install', 'phone', t('instBtn'), '')) +
          row('priv', 'shield', t('prT'), t('prSub')) +
        '</div>' +
        '<div class="st-grp"><div class="st-gt">' + esc(t('stAccount')) + '</div>' +
          (user ? row('logout', 'out', t('logout'), '') : row('tologin', 'out', t('login'), '') + row('rolereset', 'back', t('roleBack'), '')) +
          (link ? row('endtherapy', 'stop', t('endT'), '', 'danger') : '') +
        '</div>' +
        '</div></div>';
    }
    return h;
  }
  // Datenschutz kurz und klar
  function privView() {
    var it = [['shield', 'pr1'], ['home', 'pr2'], ['x', 'pr3'], ['send', 'pr4'], ['pen', 'pr5']];
    return '<div class="ov" data-a="prclose" style="z-index:80"><div class="sheet kp-sheet" data-stop="1"><div class="st-head"><h2>' + esc(t('prT')) + '</h2><button type="button" class="st-x" data-a="prclose" aria-label="' + esc(t('close')) + '">' + icon('x', 20) + '</button></div>' +
      '<div class="pr-l">' + it.map(function (x) { return '<div><span class="kp-ic">' + icon(x[0], 22) + '</span><p><b>' + esc(t(x[1] + 'T')) + '</b>' + esc(t(x[1])) + '</p></div>'; }).join('') + '</div>' +
      '<a class="btn" style="text-decoration:none;margin-top:14px" target="_blank" rel="noopener" href="/datenschutz/#patient">' + esc(t('prMore')) + '</a><a class="btn link" style="text-decoration:none" target="_blank" rel="noopener" href="/impressum/">Impressum</a>' + (user ? '<button type="button" class="btn link" style="color:#B42318" data-a="delacc">' + esc(t('delAcc')) + '</button>' : '') + '</div></div>';
  }
  function delView() {
    return '<div class="ov" style="z-index:85"><div class="sheet"><h2>' + esc(t('delQ')) + '</h2><p class="mu" style="line-height:1.5">' + esc(t('delS')) + '</p><label class="field">' + esc(t('delW')) + '<input id="delw" autocomplete="off" autocapitalize="characters"></label><div class="msg" id="delm"></div>' +
      '<button type="button" class="btn" style="background:#B42318" data-a="delgo">' + esc(t('delAcc')) + '</button><button type="button" class="btn link" data-a="delx">' + esc(t('cancelT')) + '</button></div></div>';
  }
  function mountMap() {
    if (!window.ppMountMap) return;
    var ph = app.querySelector('[data-lmap]'); if (!ph) return;
    var k = ph.getAttribute('data-lmap'), o = { routeUrl: routeUrl, profileLabel: t('profileT') || 'Profil', routeLabel: t('routeS') || 'Route' };
    if (k === 'find') { o.list = (disc.list || []).filter(function (x) { return !disc.kat || ppKat.passt(x, disc.kat); }); o.me = disc.geo || null; }
    else { var id = k.slice(2), x = tinfo[id] || (disc.list || []).filter(function (d) { return String(d.id) === id; })[0]; o.list = x ? [x] : []; o.single = true; }
    window.ppMountMap(app, o);
  }
  function langSheet() {
    return '<div class="ov" data-a="lpclose" style="z-index:80"><div class="sheet kp-sheet" data-stop="1">' +
        '<div class="st-head"><h2>' + esc(t('language')) + '</h2><button type="button" class="st-x" data-a="lpclose" aria-label="' + esc(t('close')) + '">' + icon('x', 20) + '</button></div>' +
        '<div class="kp-list">' + LANGS.map(function (k) { return '<button type="button" class="kp-opt' + (k === lang ? ' on' : '') + '" data-a="lpick" data-k="' + k + '"><span class="kp-ic kp-lc">' + esc(k.slice(-2).toUpperCase()) + '</span><span class="kp-tx"><b>' + esc(L[k].name) + '</b></span><span class="kp-ck">' + (k === lang ? icon('check', 18) : '') + '</span></button>'; }).join('') + '</div></div></div>';
  }
  var lastHtml = '', bgRender = false;
  // Bei Aktualisierungen im Hintergrund nur neu zeichnen, wenn sich wirklich etwas geändert hat (kein Flackern)
  function renderBg() { bgRender = true; try { render(); } finally { bgRender = false; } }
  function paint(h) {
    if (bgRender && h === lastHtml && app.firstElementChild) return false;
    if (bk) bkMerk(); var af = document.activeElement && app.contains(document.activeElement) ? document.activeElement.id : '';
    lastHtml = h; app.innerHTML = h.replace(/<img /g, '<img decoding="sync" ');
    if (bk) { bkSetz(); var fe = af && /^(nm|em|ph|pw|badr|bnote)$/.test(af) && document.getElementById(af); if (fe) { fe.focus({ preventScroll: true }); try { fe.setSelectionRange(fe.value.length, fe.value.length); } catch (e) {} } }
    return true;
  }
  // Nur die Übungen, die heute dran sind (wechselt um Mitternacht von selbst)
  var itemsAll = [], openDay = null, dayWas = '';
  function dayItems() { items = PPWoche.forDay(itemsAll, PPWoche.idx()); if (dayWas !== today()) { dayWas = today(); openDay = null; } }
  function render() { dayItems(); seite(); blatt(); }
  // Anmelden/Registrieren als Blatt über der Seite. Eingaben bleiben beim Neuzeichnen erhalten.
  var authEl = document.createElement('div'), authHtml = ''; authEl.id = 'authsh'; authEl.hidden = true; document.body.appendChild(authEl);
  authEl.addEventListener('keydown', function (e) { if (e.key === 'Escape') authZu(); });
  function blatt() {
    var an = !booting && !user && role() === 'patient' && authOpen && authMode !== 'reset';
    if (!an) { if (!authEl.hidden) { authEl.hidden = true; authEl.innerHTML = authHtml = ''; document.body.style.overflow = ''; } return; }
    var h = authBlatt(); if (h === authHtml && !authEl.hidden) return;
    var alt = {}, f = document.activeElement && document.activeElement.id, neu = authEl.hidden, y = (authEl.querySelector('.as-in') || {}).scrollTop || 0;
    ['nm', 'em', 'pw', 'ph'].forEach(function (k) { var x = authEl.querySelector('#' + k); if (x) alt[k] = x.value; });
    authHtml = h; authEl.innerHTML = h; authEl.hidden = false; document.body.style.overflow = 'hidden';
    Object.keys(alt).forEach(function (k) { var x = authEl.querySelector('#' + k); if (x) x.value = alt[k]; });
    authEl.className = neu ? 'neu' : ''; var b = authEl.querySelector('.as-in'); if (b) b.scrollTop = y;
    var g = f && authEl.querySelector('#' + f); if (g) g.focus(); else if (neu && b) b.focus();
  }
  function authBlatt() {
    var su = authMode === 'signup', keep = true; try { keep = localStorage.getItem('lp_nokeep') !== '1'; } catch (e) {}
    var eye = '<button type="button" class="g-eye" data-a="peye" aria-label="' + esc(t('password')) + '">' + I('eyeoff', 20) + '</button>', tab = function (a, on, l) { return '<button type="button" data-a="' + a + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + esc(l) + '</button>'; };
    var h = '<div class="as-bg" data-a="authzu"></div><div class="as-in g-form" role="dialog" aria-modal="true" aria-labelledby="as-t" tabindex="-1"><i class="as-gr"></i>' +
      '<div class="as-h">' + (qrInfo ? avatar(qrInfo, 44) : '') + '<div><h2 id="as-t">' + esc(qrInfo && su ? t('qrT').replace('{name}', qrInfo.name || 'Physio') : su ? t('signup') : t('welcomeBack')) + '</h2><small>' + esc(su ? t('createSub') : t('loginSub')) + '</small></div>' +
      '<button type="button" class="st-x" data-a="authzu" aria-label="' + esc(t('close')) + '">' + icon('x', 18) + '</button></div>' +
      '<div class="as-tab">' + tab('tosignup', su, t('signup')) + tab('tologin', !su, t('login')) + '</div>' +
      (su ? gField('user', '<input id="nm" autocomplete="name" placeholder="' + esc(t('yourName')) + '">') : '') +
      gField('mail', '<input id="em" type="email" autocomplete="username" inputmode="email" placeholder="' + esc(t('emailPh')) + '">') +
      gField('lock', '<input id="pw" type="password" autocomplete="' + (su ? 'new-password' : 'current-password') + '" placeholder="' + esc(t('password')) + '">', eye);
    if (su) h += '<div class="g-in g-ph"><button type="button" class="cc-btn" data-a="ccopen" aria-label="' + esc(t('ccT')) + '">' + ccBtnInner() + '</button><input id="ph" type="tel" autocomplete="tel-national" inputmode="tel" required placeholder="' + esc(t('phoneReq')) + '"></div><div class="g-kasse">' + kasseChips() + '</div>' +
      '<label class="g-ok"><input type="checkbox" id="sok"' + (signOk ? ' checked' : '') + '><span>' + esc(t('consOk')).replace('{a}', '<a href="/datenschutz/#patient" target="_blank" rel="noopener">').replace('{/a}', '</a>') + '</span></label>';
    else h += '<div class="g-row"><label class="g-keep"><input type="checkbox" id="keep"' + (keep ? ' checked' : '') + '>' + esc(t('keepIn')) + '</label><button type="button" class="g-link" data-a="forgot">' + esc(t('forgot')) + '</button></div>';
    return h + '<div class="msg' + (authOk ? ' ok' : '') + '" role="status">' + esc(authMsg) + '</div>' + (resendEmail ? resendBtn() : '') +
      '<button class="g-btn" data-a="' + (su ? 'signup' : 'login') + '">' + esc(su ? t('signup') : t('login')) + '</button>' + ppAuth.slot(lang) + (su ? trustLine() : '') + '</div>';
  }
  function seite() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (booting) return;
    if (document.documentElement.classList.contains('pp-pre')) requestAnimationFrame(function () { document.documentElement.classList.remove('pp-pre'); });
    var cw0 = document.querySelector('.chatv .chatwrap'); chatPos = cw0 ? { top: cw0.scrollTop, bottom: cw0.scrollHeight - cw0.scrollTop - cw0.clientHeight < 60 } : null;
    if (view === 'chat' && user && chatOpen && [].some.call(document.querySelectorAll('.ppm video'), function (v) { return !v.paused; })) return;
    if ((!user && role() !== 'patient') || authMode === 'reset') { lastHtml = ''; app.innerHTML = ((role() === 'patient' || authMode === 'reset') ? authView() : roleView()) + (langPick ? langSheet() : '') + (prOpen ? privView() : ''); return; }
    try { if (/^(home|appts|progress|chat|avatar|ich)$/.test(view)) sessionStorage.setItem('lp_view', view); } catch (e) {}
    if (view === 'wissen') {
      if (!paint('<div class="h-wrap w-wrap"><div class="f-top">' + ichBack() + '<h1>' + esc(wisT()) + '</h1></div><div id="kbw-host"></div></div>' + navHtml() + overlays())) return;
      PPWissen.mount(document.getElementById('kbw-host'), { rolle: 'patient', lang: function () { return lang; }, sb: function () { return sb; }, foto: function (n) { var u = (items || []).filter(function (x) { return x.name === n; })[0]; return u && u.foto || ''; } });
      return;
    }
    if (!link || view === 'find' || view === 'tprof' || (view === 'book' && bk && bk.pre)) {
      if (!link && !/^(tprof|avatar|appts|chat|progress|ich)$/.test(view) && !(view === 'done' && wartet) && !(view === 'book' && bk && bk.pre)) view = 'find';
      if (!disc.list && !disc.busy) { disc.busy = true; loadTherapists().then(function () { sortByGeo(); disc.busy = false; render(); }); }
      var p1 = paint((view === 'tprof' ? tprofView() : view === 'book' ? bookView() : view === 'ich' ? ichView() : view === 'avatar' ? avatarView() : (!link && user && view === 'chat') ? (chatOpen ? oldChatView() : chatListView()) : (!link && !user && wartet && /^(done|appts|progress|chat)$/.test(view)) ? doneView() : (!link && /^(appts|progress|chat)$/.test(view)) ? needLinkView() : findView()) + navHtml() + overlays()); if (!p1) return;
      var dq = document.getElementById('dq'); if (dq) dq.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(); });
      fitChat(); if (view === 'chat' && chatOpen && window.PP_MEDIA) PP_MEDIA.hydrate(sb, app);
      mountMap();
      if (!pushAsked) setTimeout(maybeAskPush, 1200);
      return;
    }
    try { if (/^(home|appts|progress|chat|avatar)$/.test(view)) sessionStorage.setItem('lp_view', view); } catch (e) {}
    var keepDraft = document.getElementById('cmsg'); var draft = keepDraft ? keepDraft.value : '';
    var enter = view !== lastView; lastView = view;
    var body = view === 'ich' ? ichView() : view === 'avatar' ? avatarView() : view === 'progress' ? progressView() : view === 'chat' ? (!chatOpen ? chatListView() : chatOpen === link.id ? chatView() : links.some(function (l) { return l.id === chatOpen; }) ? '<div class="wrap"><p class="mu" style="font-weight:700">' + esc(t('loadingT')) + '</p></div>' : oldChatView()) : view === 'ex' ? exView() : view === 'appts' ? apptsView() : view === 'book' && bk ? bookView() : homeView();
    if (!paint(body + navHtml() + overlays())) return;
    if (!pushAsked) setTimeout(maybeAskPush, 1200);
    if (!enter) app.classList.remove('enter'); // Einblendung nicht noch einmal abspielen
    if (enter) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); setTimeout(function () { app.classList.remove('enter'); }, 900); }
    var ta = document.getElementById('cmsg'); if (ta && draft) { ta.value = draft; ta.style.height = '48px'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; ta.style.overflowY = ta.scrollHeight > 120 ? 'auto' : 'hidden'; }
    if (view === 'chat' && window.PP_MEDIA) PP_MEDIA.hydrate(sb, app);
    fitChat();
    mountMap();
  }


  // ══ Design Dezember 2026 – diese Ansichten ersetzen die älteren gleichen Namens ══
  var SV = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 18l-6-6 6-6"/>',
    home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>', menu: '<path d="M4 7h16M4 12h10M4 17h16"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>', filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    check: '<path d="M5 12l5 5L20 7"/>', pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/>',
    nav: '<path d="M3 11l19-9-9 19-2-8z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    dumb: '<rect x="2" y="9" width="3" height="6" rx="1"/><rect x="5" y="6" width="3" height="12" rx="1"/><rect x="16" y="6" width="3" height="12" rx="1"/><rect x="19" y="9" width="3" height="6" rx="1"/><path d="M8 12h8"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    down: '<path d="M6 9l6 6 6-6"/>'
  };
  function I(k, s, w) { return '<svg aria-hidden="true" width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round">' + SV[k] + '</svg>'; }
  var STAR = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#F5A524"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
  var HEART = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/></svg>';
  var LOGO = '<img src="/logo-glyph.png" alt="PhysioPro" style="width:100%;height:100%;display:block">';
  var roomN = 0;
  function roomSvg() {
    var k = 'r' + (++roomN);
    return '<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 240 130" preserveAspectRatio="xMidYMid slice"><defs>' +
      '<linearGradient id="' + k + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F7FD"/><stop offset="1" stop-color="#DCE5F3"/></linearGradient>' +
      '<linearGradient id="' + k + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9DCC8"/><stop offset="1" stop-color="#D7C4A8"/></linearGradient>' +
      '<linearGradient id="' + k + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2BB3A0"/><stop offset="1" stop-color="#14897A"/></linearGradient>' +
      '<linearGradient id="' + k + 'l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#CFE0F7"/></linearGradient></defs>' +
      '<rect width="240" height="130" fill="url(#' + k + 'w)"/><rect x="150" y="14" width="64" height="62" rx="4" fill="url(#' + k + 'l)" stroke="#FFFFFF" stroke-width="5"/><path d="M182 14v62M150 45h64" stroke="#FFFFFF" stroke-width="3"/>' +
      '<rect x="20" y="22" width="40" height="28" rx="3" fill="#FFFFFF" opacity="0.9"/><path d="M26 30h28M26 36h20M26 42h24" stroke="#B9C7DE" stroke-width="2" stroke-linecap="round"/>' +
      '<rect y="92" width="240" height="38" fill="url(#' + k + 'f)"/><rect x="24" y="74" width="130" height="14" rx="7" fill="url(#' + k + 'b)"/><rect x="18" y="66" width="36" height="12" rx="6" fill="#33C2AE"/>' +
      '<rect x="30" y="86" width="6" height="22" rx="2" fill="#8A97AB"/><rect x="140" y="86" width="6" height="22" rx="2" fill="#8A97AB"/><rect x="24" y="86" width="130" height="4" fill="#0E6E62" opacity="0.35"/>' +
      '<ellipse cx="88" cy="112" rx="70" ry="5" fill="#000" opacity="0.08"/><rect x="196" y="84" width="18" height="24" rx="3" fill="#F2F2F2"/>' +
      '<path d="M205 84c-10-10-4-22 0-26 4 4 10 16 0 26z" fill="#4CAF7D"/><path d="M205 84c-14-4-16-14-14-18 4 0 14 6 14 18z" fill="#3E9A6C"/></svg>';
  }
  function laptopArt() { return '<div class="d-lap"><i class="s"></i><i class="f"></i><i class="b"></i></div>'; }
  function first2(nm) { return String(nm || '').split(' ')[0]; }
  function initials(nm) { return String(nm || '?').split(' ').filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(''); }
  function langPill(id) {
    return '<button type="button" class="g-pill" data-a="langpick">' + I('globe', 16) + '<span>' + esc(L[lang].name) + '</span>' + I('down', 14, 2.6) + '</button>';
  }
  // Ländervorwahl mit Flaggen
  var phCc = (function () { try { return localStorage.getItem('lp_cc') || ''; } catch (e) { return ''; } })() || ({ es: 'ES', tr: 'TR', uk: 'UA', ru: 'RU', pl: 'PL', ka: 'GE', en: 'GB', fr: 'FR', it: 'IT', 'de-CH': 'CH' }[lang] || 'DE');
  function ccDial(c) { var r = (window.PP_CC || []).filter(function (x) { return x[0] === c; })[0]; return r ? r[1] : '49'; }
  function ccName(c) { try { return new Intl.DisplayNames([lang, 'de'], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  function ccFlag(c) { return '<img class="cc-fl" src="/app/flags/' + String(c).toLowerCase() + '.svg" alt="" width="24" height="18" loading="lazy">'; }
  function ccBtnInner() { return ccFlag(phCc) + '<b>+' + ccDial(phCc) + '</b><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'; }
  function ccOpen() {
    var top = ['DE', 'AT', 'CH', 'NL', 'ES', 'TR', 'PL', 'UA', 'RU', 'GE', 'IT', 'FR', 'GB'];
    var all = (window.PP_CC || []).map(function (x) { return [x[0], x[1], ccName(x[0])]; }).sort(function (a, b) { return a[2].localeCompare(b[2], lang); });
    var row = function (x) { return '<button type="button" class="kp-opt cc-o' + (x[0] === phCc ? ' on' : '') + '" data-cc="' + x[0] + '" data-q="' + esc((x[2] + ' ' + x[0] + ' +' + x[1]).toLowerCase()) + '"><span class="kp-ic cc-ic">' + ccFlag(x[0]) + '</span><span class="kp-tx"><b>' + esc(x[2]) + '</b></span><span class="cc-d">+' + x[1] + '</span></button>'; };
    var topL = top.map(function (c) { return all.filter(function (x) { return x[0] === c; })[0]; }).filter(Boolean);
    var el = document.createElement('div'); el.id = 'ccov'; el.className = 'ov'; el.style.zIndex = '90';
    el.innerHTML = '<div class="sheet kp-sheet cc-sheet"><div class="st-head"><h2>' + esc(t('ccT')) + '</h2><button type="button" class="st-x" data-cc="x" aria-label="' + esc(t('close')) + '">' + icon('x', 20) + '</button></div>' +
      '<label class="cc-s">' + I('search', 18, 2.2) + '<input id="ccq" type="search" placeholder="' + esc(t('ccSearch')) + '" autocomplete="off"></label><div class="kp-list cc-list">' + topL.map(row).join('') + '<div class="cc-sep"></div>' + all.map(row).join('') + '</div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cc]');
      if (!b) { if (e.target === el) el.remove(); return; }
      var c = b.getAttribute('data-cc'); if (c !== 'x') { phCc = c; try { localStorage.setItem('lp_cc', c); } catch (x) {} var bt = document.querySelector('.cc-btn'); if (bt) bt.innerHTML = ccBtnInner(); var ip = document.getElementById('ph'); if (ip) setTimeout(function () { ip.focus(); }, 50); }
      el.remove();
    });
    var q = el.querySelector('#ccq'); q.addEventListener('input', function () { var v = q.value.trim().toLowerCase().replace(/^\+/, '+'); var sep = el.querySelector('.cc-sep');
      sep.style.display = v ? 'none' : ''; [].forEach.call(el.querySelectorAll('.cc-o'), function (o, i) { var inTop = i < topL.length; o.style.display = v ? (inTop ? 'none' : (o.getAttribute('data-q').indexOf(v) >= 0 ? '' : 'none')) : ''; }); });
  }
  function fullPhone(v) { v = String(v || '').trim(); if (!v) return ''; if (/^(\+|00)/.test(v)) return v.replace(/^00/, '+'); return '+' + ccDial(phCc) + ' ' + v.replace(/^0+/, ''); }
  function gField(ic, inner, extra) { return '<label class="g-in">' + I(ic, 20) + inner + (extra || '') + '</label>'; }

  // ── Anmelden / Registrieren ──
  function authView() {
    var reset = authMode === 'reset', su = authMode === 'signup', ch = authMode === 'choose';
    var keep = true; try { keep = localStorage.getItem('lp_nokeep') !== '1'; } catch (e) {}
    var h = '<div class="g-wrap"><i class="g-o o1"></i><i class="g-o o2"></i><i class="g-o o3"></i><i class="g-o o4"></i><i class="g-o o5"></i>' +
      '<div class="g-top">' + langPill('lsel') + '<button class="g-sq" data-a="' + (reset ? 'rolereset' : ch ? 'authzu' : 'tochoose') + '" aria-label="' + esc(t(reset ? 'roleBack' : 'back')) + '">' + I('back', 20, 2.4) + '</button></div>' +
      '<div class="g-head"><div class="g-tile"><div class="g-logo">' + LOGO + '</div></div><div class="g-word"><span>Physio</span><span>Pro</span></div>' +
      (qrInfo && !reset ? '<div class="g-qr">' + avatar(qrInfo, 44) + '<span><b>' + esc(t('qrT').replace('{name}', qrInfo.name || 'Physio')) + '</b><small>' + esc(t(nachher ? 'chooseHint' : 'qrS')) + '</small></span></div>' : '') + '<h1>' + esc(reset ? t('newPw') : ch ? t('chooseT') : su ? t('signup') : t('welcomeBack')) + '</h1><p>' + esc(reset ? '' : ch ? t('chooseSub') : su ? t('createSub') : t('loginSub')) + '</p></div><div class="g-form">';
    if (ch) return h + '<button class="g-btn" data-a="tologin">' + esc(t('login')) + '<span>' + I('arrow', 20, 2.4) + '</span></button>' +
      '<button class="g-ghost" data-a="tosignup">' + esc(t('signup')) + '</button>' +
      ppAuth.slot(lang) + (qrInfo && nachher ? '' : '<p class="g-hint">' + esc(t('chooseHint')) + '</p>') + instBtnHtml() + trustLine() + '</div><p class="g-tag">' + esc(t('tagline')) + '</p></div>';
    var eye = '<button type="button" class="g-eye" data-a="peye" aria-label="' + esc(t('password')) + '">' + I('eyeoff', 20) + '</button>';
    if (reset) {
      h += gField('lock', '<input id="pw" type="password" autocomplete="new-password" minlength="8" placeholder="' + esc(t('newPw')) + '">', eye) +
        '<div class="msg' + (authOk ? ' ok' : '') + '">' + esc(authMsg) + '</div><button class="g-btn" data-a="savepw">' + esc(t('savePw')) + '<span>' + I('arrow', 20, 2.4) + '</span></button>';
    } else {
      if (su) h += gField('user', '<input id="nm" autocomplete="name" placeholder="' + esc(t('yourName')) + '">');
      h += gField(su ? 'mail' : 'user', '<input id="em" type="email" autocomplete="username" inputmode="email" placeholder="' + esc(t('emailPh')) + '">') +
        gField('lock', '<input id="pw" type="password" autocomplete="' + (su ? 'new-password' : 'current-password') + '" placeholder="' + esc(t('password')) + '">', eye);
      if (su) h += '<div class="g-in g-ph"><button type="button" class="cc-btn" data-a="ccopen" aria-label="' + esc(t('ccT')) + '">' + ccBtnInner() + '</button><input id="ph" type="tel" autocomplete="tel-national" inputmode="tel" required placeholder="' + esc(t('phoneReq')) + '"></div>' + '<div class="g-kasse">' + kasseChips() + '</div><label class="g-ok"><input type="checkbox" id="sok"' + (signOk ? ' checked' : '') + '><span>' + esc(t('consOk')).replace('{a}', '<a href="/datenschutz/#patient" target="_blank" rel="noopener">').replace('{/a}', '</a>') + '</span></label>';
      else h += '<div class="g-row"><label class="g-keep"><input type="checkbox" id="keep"' + (keep ? ' checked' : '') + '>' + esc(t('keepIn')) + '</label><button type="button" class="g-link" data-a="forgot">' + esc(t('forgot')) + '</button></div>';
      h += '<div class="msg' + (authOk ? ' ok' : '') + '">' + esc(authMsg) + '</div>' + (resendEmail ? resendBtn() : '') +
        '<button class="g-btn" data-a="' + (su ? 'signup' : 'login') + '">' + esc(su ? t('signup') : t('login')) + '<span>' + I('arrow', 20, 2.4) + '</span></button>' + (su ? spamBox() : '') + ppAuth.slot(lang) +
        '<div class="g-div"><i></i>' + esc(su ? t('haveAcc') : t('newHere')) + '<i></i></div>' +
        '<button class="g-ghost" data-a="' + (su ? 'tologin' : 'tosignup') + '">' + esc(su ? t('login') : t('signup')) + '</button>';
    }
    return h + trustLine() + '</div><p class="g-tag">' + esc(t('tagline')) + '</p></div>';
  }
  var signOk = false;
  function trustLine() { return '<button type="button" class="g-trust" data-a="priv">' + icon('shield', 18) + '<span>' + esc(t('pr1T') + ' · ' + t('pr3T')) + ' <b>' + esc(t('prT')) + '</b></span></button>'; }

  // ── Physio finden ──
  function openInfo(x) {
    var r = (x.hours || {})[String(new Date().getDay())]; if (!r || !r.length) return null;
    var d = new Date(), now = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    for (var i = 0; i < r.length; i++) { if (now < r[i][1]) return now >= r[i][0] ? { open: true, txt: t('openUntil').replace('{h}', r[i][1]) } : { open: false, txt: t('openFrom').replace('{h}', r[i][0]) }; }
    return null;
  }
  function physioCard(x) {
    var q = ratings[x.id], onlineOnly = x.online && x.in_praxis === false && !x.home_visits, oi = openInfo(x);
    var tags = (x.services || []).slice(0, 2).map(function (s) { var nm = pf(x, s.name); return '<span>' + esc(nm.length > 18 ? nm.slice(0, 17) + '…' : nm) + '</span>'; }).join('') +
      (x.home_visits ? '<span class="g">' + esc(t('homeVisit')) + '</span>' : '') + (x.online && !onlineOnly ? '<span>Online</span>' : '') + (x.gkv ? '<span class="g">' + esc(t('gkvOk')) + '</span>' : '');
    return '<button class="d-card" data-a="tprof" data-id="' + esc(x.id) + '"><div class="d-img">' + (onlineOnly ? laptopArt() : roomSvg()) +
      (onlineOnly ? '<span class="d-badge b">' + esc(t('onlineT')) + '</span>' : oi ? '<span class="d-badge' + (oi.open ? '' : ' c') + '"><i></i>' + esc(oi.txt) + '</span>' : '') +
      (x.photo_url ? '<img class="d-ph" src="' + esc(x.photo_url) + '" alt="">' : '') + '</div>' +
      '<div class="d-body"><div class="d-r1"><b>' + esc(x.name) + '</b>' + (q && q.n ? '<span>' + STAR + String(q.avg).replace('.', ',') + '</span>' : '') + '</div>' +
      '<small>' + I('pin', 13, 2.2) + esc(x.city || '') + (x.dist != null ? ' · ' + (x.dist < 10 ? x.dist.toFixed(1).replace('.', ',') : Math.round(x.dist)) + ' km' : '') + '</small>' +
      (tags ? '<div class="d-tags">' + tags + '</div>' : '') + '</div></button>';
  }
  function findView() {
    var fn = first2(pname());
    var all = disc.list || [], hv = all.filter(function (x) { return x.home_visits; }).length;
    var h = '<div class="d-wrap"><div class="d-head' + (user ? '' : ' gast') + '">' + meAv(50, false) + '<div class="d-hi"><small>' + esc(t('dHello')) + (fn ? ', ' + esc(fn) : '') + '</small><b>' + esc(t('dHow')) + '</b></div>' +
      (link ? '<button class="d-ib" data-a="nav" data-v="home" aria-label="' + esc(t('back')) + '">' + I('back', 21, 2.2) + '</button>' : (user ? '' : '<button class="d-login" data-a="tologin">' + esc(t('login')) + '</button>') + '<button class="d-ib" data-a="sheet" aria-label="' + esc(t('settings')) + '">' + I('menu', 21, 2.2) + '</button>') + '</div>' +
      '<div class="d-search">' + I('search', 20) + '<input id="dq" placeholder="' + esc(t('searchPh')) + '" value="' + esc(disc.q) + '" enterkeyhint="search" aria-label="' + esc(t('searchPh')) + '"><button data-a="dsearch" aria-label="' + esc(t('searchPh')) + '">' + I('search', 18, 2.4) + '</button></div><div id="d-vor" class="d-vor" hidden></div>' +
      '<div class="d-sec"><h2>' + esc(t('catT')) + '</h2>' + (disc.kat ? '<button class="d-lk" data-a="dkat" data-k="">' + esc(t('catShow')) + '</button>' : '') + '</div><div class="d-kat">' + ppKat.liste.map(function (c) {
        return '<button data-a="dkat" data-k="' + c.k + '" class="' + (disc.kat === c.k ? 'on' : '') + '" aria-pressed="' + (disc.kat === c.k) + '"><img src="/app/img/kat/' + c.k + (disc.kat === c.k && /^(physio|massage)$/.test(c.k) ? '_an' : '') + '.webp?v=1" alt="" width="58" height="58"><span>' + esc(ppKat.name(c.k, lang)) + '</span></button>';
      }).join('') + '</div>';
    h += '<div class="d-sec" id="d-erg"><h2>' + esc(disc.kat ? ppKat.name(disc.kat, lang) : t('nearT')) + '</h2>' + (disc.list && disc.list.length ? '<button class="d-lk" data-a="dmap">' + esc(disc.map ? t('listT') : t('mapT')) + '</button>' : '') + '</div>';
    h += '<div class="d-chips n"><button data-a="dnear">' + I('pin', 15, 2.2) + esc(t('meinOrt')) + '</button></div>';
    if (disc.msg) h += '<p class="msg">' + esc(disc.msg) + '</p>';
    if (disc.busy || !disc.list) return h + '<p class="mu" style="font-weight:700">' + esc(t('searching')) + '</p></div>';
    var gef = disc.kat ? disc.list.filter(function (x) { return ppKat.passt(x, disc.kat); }) : disc.list, gk = kasse() === 'gkv', shown = gk ? gef.filter(function (x) { return x.gkv; }) : gef, others = gk ? gef.filter(function (x) { return !x.gkv; }) : [];
    if (!gef.length) return h + '<div class="card empty" style="text-align:center">' + cloud('frage', 130) + '<br>' + esc(disc.kat && disc.list.length ? t('catNone').replace('{k}', ppKat.name(disc.kat, lang)) : t('noResults')) + (disc.kat ? '<br><button class="g-ghost" style="margin-top:14px" data-a="dkat" data-k="">' + esc(t('catShow')) + '</button>' : '') + '</div></div>';
    if (disc.map) h += '<div class="d-map">' + cityMap(gef) + '</div>';
    if (gk && shown.length) h += '<p class="d-sub">' + esc(t('gkvSec')) + '</p>';
    if (shown.length) h += '<div class="d-row">' + shown.map(physioCard).join('') + '</div>';
    if (others.length) h += '<p class="d-sub">' + esc(t('privSec')) + '</p><div class="d-row">' + others.map(physioCard).join('') + '</div>';
    return h + '</div>';
  }

  // ── Physio-Profil ──
  var wantWhere = 'praxis';
  function isFav(id) { try { return (JSON.parse(localStorage.getItem('lp_fav') || '[]')).indexOf(id) >= 0; } catch (e) { return false; } }
  function mapCard(x, lbl) {
    return '<div class="p-map" data-lmap="p:' + esc(x.id || '') + '"><div class="p-mb"><div><b>' + esc(lbl || x.name) + '</b><small>' + esc([(x.zip || '') + ' ' + (x.city || '')].join('').trim()) + (x.dist != null ? ' · ' + x.dist.toFixed(1).replace('.', ',') + ' km' : '') + ' · Google Maps</small></div>' +
      '<a href="' + esc(routeUrl(x)) + '" target="_blank" rel="noopener">' + I('nav', 14, 2.4) + esc(t('routeS')) + '</a></div></div>';
  }
  function tprofView() {
    var x = tinfo[tprof]; if (!x) { view = 'find'; return findView(); }
    var dx = (disc.list || []).filter(function (d) { return d.id === x.id; })[0]; if (dx && dx.dist != null) x = Object.assign({}, x, { dist: dx.dist });
    var q = ratings[x.id] || {}, sv0 = (x.services || [])[0], fav = isFav(x.id);
    var opts = []; if (x.in_praxis !== false) opts.push(['praxis', t('inPraxis')]); if (x.home_visits) opts.push(['haus', t('homeVisit')]); if (x.online) opts.push(['online', 'Online']);
    if (!opts.some(function (o) { return o[0] === wantWhere; }) && opts[0]) wantWhere = opts[0][0];
    var h = '<div class="p-hero">' + (x.in_praxis === false && x.online ? laptopArt() : roomSvg()) + '<img class="p-ban" src="' + SUPABASE_URL + '/storage/v1/object/public/avatars/' + esc(x.id) + '/banner?v=' + Math.floor(Date.now() / 3e5) + '" alt="" onload="this.naturalWidth<50?this.remove():this.classList.add(\'da\')" onerror="this.remove()"><button class="p-ib l" data-a="back2find" aria-label="' + esc(t('back')) + '">' + I('back', 20, 2.2) + '</button>' +
      '<button class="p-ib r' + (fav ? ' on' : '') + '" data-a="pfav" data-id="' + esc(x.id) + '" aria-pressed="' + fav + '" aria-label="' + esc(t('favT')) + '">' + HEART + '</button></div>' +
      '<div class="p-card"><div class="p-row"><span class="p-av">' + (x.photo_url ? '<img src="' + esc(x.photo_url) + '" alt="">' : esc(initials(x.name))) + '<i>' + I('check', 11, 3.5) + '</i></span>' +
      '<div class="p-nm"><b>' + esc(x.name) + '</b><small>' + esc(pf(x, x.title)) + '</small></div><button class="p-chat" data-a="tmsg" data-id="' + esc(x.id) + '" aria-label="' + esc(t('writeMsg')) + '">' + I('chat', 20) + '</button></div>' +
      '<div class="p-st"><div><b>' + (q.n ? String(q.avg).replace('.', ',') : '–') + '</b><small>' + esc(t('ratingT')) + '</small></div><div><b>' + (q.n || 0) + '</b><small>' + esc(t('votesT')) + '</small></div><div><b>' + (x.services || []).length + '</b><small>' + esc(t('servT')) + '</small></div><div><b>' + Math.max(1, (x.languages || []).length) + '</b><small>' + esc(t('langsT')) + '</small></div></div></div>' +
      '<div class="p-wrap wn">';
    if (opts.length > 1) h += '<div><div class="p-lbl">' + esc(t('whereT')) + '</div><div class="p-where">' + opts.map(function (o) { return '<button data-a="pwhere" data-k="' + o[0] + '" class="' + (wantWhere === o[0] ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div></div>';
    if (disc.msg) h += '<div class="msg">' + esc(disc.msg) + '</div>';
    var lgs = (x.languages && x.languages.length) ? x.languages : ['de'];
    h += '<div class="card"><h2 style="margin-bottom:8px">' + esc(t('langsT')) + '</h2><div class="p-lgs">' + lgs.map(function (c) { return '<span>' + esc(langName(c)) + '</span>'; }).join('') + '</div></div>';
    if (x.bio) h += '<div class="card"><h2 style="margin-bottom:6px">' + esc(t('about')) + '</h2><p class="desc">' + esc(pf(x, x.bio)) + '</p></div>';
    if ((x.services || []).length) h += '<div class="card"><h2 style="margin-bottom:4px">' + esc(t('servicesT')) + '</h2>' + x.services.map(function (s) {
      return '<div class="p-sv"><span><b>' + esc(pf(x, s.name)) + '</b><small>' + esc(s.min) + ' ' + minT() + (s.online ? ' · Video' : '') + '</small></span>' + (s.price ? '<em dir="auto">' + esc(preis(s.price, x)) + '</em>' : '') + '</div>';
    }).join('') + '</div>';
    var hl = hoursList(x); if (hl) h += '<div class="card"><h2 style="margin-bottom:6px">' + esc(t('hoursT')) + '</h2>' + hl + '</div>';
    if (x.in_praxis !== false && (x.lat || x.city)) h += mapCard(x);
    if (reviews[x.id] === undefined) { reviews[x.id] = null; sb.from('public_reviews').select('*').eq('physio_id', x.id).order('created_at', { ascending: false }).limit(10).then(function (r) { reviews[x.id] = r.data || []; if (view === 'tprof') render(); }); }
    var rv = reviews[x.id] || [];
    if (rv.length) h += '<div class="card"><h2 style="margin-bottom:8px">' + esc(t('reviewsT')) + '</h2>' + rv.map(function (r) {
      return '<div class="rev"><div style="display:flex;justify-content:space-between;align-items:center"><b>' + esc(r.first_name || '') + '</b><span>' + stars(r.stars, 14) + '</span></div>' +
        ((r.tags || []).length ? '<div class="revtags">' + r.tags.map(function (g) { return '<span>' + esc(t(g) || g) + '</span>'; }).join('') + '</div>' : '') + (r.comment ? '<p class="desc" style="margin:4px 0 0">' + esc(r.comment) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
    var mp = minPrice(x);
    h += '</div><div class="p-bar wn"><div><small>' + esc(mp ? t('fromPrice').replace(/€?\s*\{p\}\s*€?/, function (m) { return (/^\s/.test(m) ? ' ' : '') + preis(mp, x); }) : (x.city || '')) + '</small><b>' + esc(sv0 ? pf(x, sv0.name) + ' · ' + sv0.min + ' ' + minT() : x.name) + '</b></div><button data-a="tbook" data-id="' + esc(x.id) + '">' + esc(t('bookNow')) + '</button></div>';
    return h;
  }

  // ── Termin buchen ──
  function bookView() {
    var ti = (bk.tid ? tinfo[bk.tid] : link && tinfo[link.physio_id]) || {};
    var h = '<div class="b-wrap"><div class="b-top"><button class="d-ib" data-a="bback" aria-label="' + esc(t('back')) + '">' + I('back', 20, 2.2) + '</button><div><small>' + esc(ti.name || '') + '</small><h1>' + esc(t('book')) + '</h1></div></div>';
    if (!bk.arten) return h + '<p class="mu" style="font-weight:700">' + esc(t('loadingT')) + '</p></div>';
    var SVP = {
      kg: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
      waerme: '<rect x="3.5" y="13" width="17" height="7.5" rx="2.5"/><path d="M8 10c-1.3-1.6 1.3-2.6 0-4.5M12 10c-1.3-1.6 1.3-2.6 0-4.5M16 10c-1.3-1.6 1.3-2.6 0-4.5"/>',
      elektro: '<path d="M12.5 2.5 7 11h4.5l-1 6 5.5-8.5h-4.5z"/><path d="M2 20.5h5l1.5-2.5 2 4 1.5-1.5H22"/>',
      online: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>',
      geraet: '<path d="M4.5 21V3.5M19.5 21V3.5M3 21h18M4.5 5h15M12 5v6"/><rect x="9" y="11" width="6" height="7" rx="1"/><path d="M9 14.5h6"/>',
      mt: '<circle cx="12" cy="6.5" r="2.5"/><path d="M12 9v3M3.5 21v-4.5a3 3 0 0 1 3-3h1.5l3.5 3M20.5 21v-4.5a3 3 0 0 0-3-3H16l-3.5 3"/>',
      massage: '<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11M10 10.5V4.5a1.5 1.5 0 0 1 3 0V11M13 11V5.5a1.5 1.5 0 0 1 3 0V12M16 12v-1.5a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-6.5 6.5h-1a6 6 0 0 1-5-2.8L4 15a1.5 1.5 0 0 1 2.5-1.6L7 14"/>',
      lymph: '<path d="M2.5 6.5c2-1.8 3.8-1.8 5.8 0s3.8 1.8 5.8 0 3.8-1.8 5.8 0M2.5 11c2-1.8 3.8-1.8 5.8 0s3.8 1.8 5.8 0 3.8-1.8 5.8 0"/><path d="M12 14c-2.2 2.6-3.2 4.1-3.2 5.2a3.2 3.2 0 0 0 6.4 0c0-1.1-1-2.6-3.2-5.2z"/>',
      kaelte: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M9 4.5l3 2 3-2M9 19.5l3-2 3 2"/>',
      ultra: '<path d="M9.5 2.5h5l-.8 9h-3.4z"/><path d="M12 11.5v2.5M7.5 14h9l-1.2 3h-6.6z"/><path d="M7 20c3.2 1.6 6.8 1.6 10 0"/>',
      stoss: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5" stroke-dasharray="2.5 2.5"/><path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4"/>',
      haus: '<path d="M3 11 12 3.8 21 11M5.5 9.5V20.5h13V9.5"/><path d="m12 18-2.6-2.5a1.7 1.7 0 0 1 2.6-2.1 1.7 1.7 0 0 1 2.6 2.1z"/>',
      bobath: '<path d="M9.5 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3 3 0 0 0 7 17a3 3 0 0 0 5 1.5V5.5A3 3 0 0 0 9.5 4zM14.5 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2A3 3 0 0 1 17 17a3 3 0 0 1-5 1.5"/>'
    };
    var svKey = function (k) { k = String(k).toLowerCase();
      return /video|online/.test(k) ? 'online' : /^elektro|tens\b|\bems\b|reizstrom/.test(k) ? 'elektro' : /lymph/.test(k) ? 'lymph' : /massage/.test(k) ? 'massage' : /manuell|\bmt\b/.test(k) ? 'mt' : /kälte|kaelte|kryo|\beis/.test(k) ? 'kaelte' : /stoß|stoss/.test(k) ? 'stoss' : /ultraschall/.test(k) ? 'ultra' :
        /elektro|tens|ems|reizstrom/.test(k) ? 'elektro' : /wärme|waerme|fango|heiß|heiss|rotlicht/.test(k) ? 'waerme' : /gerät|geraet|kgg|training/.test(k) ? 'geraet' : /haus/.test(k) ? 'haus' : /bobath|pnf|neuro|zns/.test(k) ? 'bobath' : 'kg'; };
    var svSvg = function (k) { var x = svKey(k); if (x !== 'bobath') return '<img src="/app/img/sv/' + x + '.webp?v=1" alt="" width="48" height="48">'; return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVP[svKey(k)] + '</svg>'; };
    var svDesc = function (k) { var x = svKey(k); return x !== 'kg' || /krankengymnastik|\bkg\b/i.test(k) ? t('sv_' + x) : t('sv_other'); };
    h += '<div class="p-lbl">' + esc(t('chooseService')) + '</div><div class="b-arts b-list">' + Object.keys(bk.arten).map(function (k, i) {
      var on = bk.art === k;
      return '<button data-a="bart" data-n="' + i + '" class="b-svc' + (on ? ' on' : '') + '" aria-pressed="' + on + '"><span class="b-si">' + svSvg(k) + '</span><span class="b-st"><b>' + esc(k) + '</b><em class="b-sd">' + esc(svDesc(k)) + '</em><small>' + bk.arten[k] + ' min</small></span><span class="b-sr">' + (on ? I('check', 16, 3) : '') + '</span></button>';
    }).join('') + '</div>';
    var bar = '';
    if (bk.art) {
      if (!bk.slots) h += '<p class="mu" style="font-weight:700">' + esc(t('loadingT')) + '</p>';
      else {
        var days = Object.keys(bk.slots).sort();
        if (!days.length) h += '<div class="card empty">' + esc(t('noSlots')) + '</div>';
        else {
          var d0 = new Date((bk.day || days[0]) + 'T12:00:00');
          h += '<div class="b-h"><h2>' + esc(d0.toLocaleDateString(lang, { month: 'long', year: 'numeric' })) + '</h2></div><div class="b-days">' + days.map(function (d) {
            var dd = new Date(d + 'T12:00:00');
            return '<button data-a="bday" data-d="' + esc(d) + '" class="' + (bk.day === d ? 'on' : '') + '"><span>' + esc(dd.toLocaleDateString(lang, { weekday: 'short' }).replace('.', '')) + '</span><b>' + dd.getDate() + '</b></button>';
          }).join('') + '</div>';
          if (bk.day && bk.slots[bk.day]) {
            h += '<div class="b-h"><h2>' + esc(t('chooseTime')) + '</h2><span class="b-free">' + esc(t('freeT').replace('{n}', bk.slots[bk.day].length)) + '</span></div><div class="b-times">' + bk.slots[bk.day].map(function (z) {
              return '<button data-a="btime" data-z="' + esc(z) + '" class="' + (bk.time === z ? 'on' : '') + '">' + esc(z) + '</button>';
            }).join('') + '</div>';
          }
          if (bk.time) {
            var video = /Video/.test(bk.art);
            if (!video && ti.home_visits !== false) h += (ti.in_praxis === false ? '<div class="b-chk b-nurh">' + I('home', 22) + esc(t('homeVisit')) + '</div>' : '<label class="b-chk"><input type="checkbox" id="bhaus"' + (bk.haus ? ' checked' : '') + ' data-a="bhaus">' + esc(t('homeVisit')) + '</label>') +
              (bk.haus ? '<label class="field">' + esc(t('address')) + '<input id="badr" value="' + esc(bk.adr || '') + '" placeholder="' + esc(adrBsp()) + '" autocomplete="street-address"></label>' : '');
            h += '<label class="field">' + esc(t('note')) + '<input id="bnote" maxlength="300" value="' + esc(bk.note || '') + '"></label>' + (user ? '<div class="msg">' + esc(bk.err || '') + '</div>' : '');
            if (!video && !bk.haus && ti.in_praxis !== false && (ti.lat || ti.city)) h += mapCard(ti);
            if (!user) h += kontoForm(ti);
            var dl = new Date(bk.day + 'T12:00:00');
            if (user) bar = '<div class="p-bar wn"><div><small>' + esc(bk.time) + ' · ' + esc(dl.toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short' })) + '</small><b>' + esc(pf(tinfo[bk.tid || (link && link.physio_id)] || {}, bk.art)) + ' · ' + esc(bk.arten[bk.art]) + ' Min.</b></div><button data-a="bconfirm"' + (bk.busy ? ' disabled' : '') + '>' + esc(bk.busy ? ppAuth.t(lang, 'wait') : t('confirmBook')) + '</button></div>';
          } else if (bk.err) h += '<div class="msg b-err" role="alert">' + esc(bk.err) + '</div>';
        }
      }
    }
    return h + '</div>' + bar;
  }

  // ── Heute ──
  function statTiles(xp, s, lv) {
    return '<div class="h-stats"><div><img src="' + IMG + 'xp.webp" alt=""><b>' + xp + '</b><small>' + esc(t('xpT')) + '</small></div><div><img src="' + IMG + 'fire.webp" alt=""><b>' + s + ' ' + esc(s === 1 ? t('dayS') : t('daysS')) + '</b><small>' + esc(t('seriesT')) + '</small></div>' +
      '<div><img src="' + IMG + 'lv' + lvTier(lv) + '.webp?v=2" alt=""><b>' + esc(t('levelT')) + ' ' + lv + '</b><small>' + esc(t('xpLeft').replace('{n}', 100 - xp % 100)) + '</small></div></div>';
  }
  // ── Wochenplan: Tage antippen, Ruhetage ──
  var MOON = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
  function moon(n) { return '<svg width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + MOON + '</svg>'; }
  function dayName(i) { return new Date(2027, 0, 4 + i, 12).toLocaleDateString(lang, { weekday: 'long' }); }
  function restTxt() { var a = PPWoche.idx(); for (var k = 1; k < 8; k++) if (PPWoche.forDay(itemsAll, (a + k) % 7).length) return t('restS').replace('{d}', dayName((a + k) % 7)); return ''; }
  function weekStrip() {
    var td = PPWoche.idx(), wd = t('days');
    return '<div class="d-sec"><h2>' + esc(t('weekT')) + '</h2></div><div class="wk7">' + wd.map(function (x, i) {
      var n = PPWoche.forDay(itemsAll, i).length;
      return '<button type="button" data-a="wday" data-i="' + i + '" class="' + (i === td ? 'td' : '') + '" aria-pressed="' + (i === openDay) + '" aria-label="' + esc(dayName(i)) + ': ' + (n || esc(t('restT'))) + '"><b>' + esc(x) + '</b><span>' + (n || moon(15)) + '</span></button>';
    }).join('') + '</div>';
  }
  function restCard(sub) { return '<div class="h-card wkrest"><span class="h-date">' + moon(24) + '</span><div style="flex:1;text-align:left"><b>' + esc(t('restT')) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>'; }
  function dayPreview() {
    var L = PPWoche.forDay(itemsAll, openDay), h = '<div class="d-sec"><h2 style="text-transform:capitalize">' + esc(dayName(openDay)) + '</h2>' + (L.length ? '<span class="d-cnt">' + L.length + '</span>' : '') + '</div>';
    if (!L.length) return h + restCard('');
    return h + '<div class="h-list">' + L.map(function (x, i) {
      return '<button class="h-ex" data-a="open" data-id="' + esc(x.id) + '"><span class="h-t ' + ['b', 'y', 'v', 'p'][i % 4] + '">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="">' : I('dumb', 24)) + '</span><span class="h-tx"><b>' + esc(x.name) + '</b><small>' + esc(x.sets || '') + '</small></span><span class="h-ch">' + I('chev', 20, 2.4) + '</span></button>';
    }).join('') + '</div>';
  }
  function homeView() {
    var n = items.filter(function (x) { return doneToday(x.id); }).length, s = streak(), xp = xpTotal(), lv = levelOf(xp);
    var left = items.length - n, pct = items.length ? Math.round(n / items.length * 100) : 0, ti = tinfo[link.physio_id] || {}, hr = new Date().getHours();
    var doy = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
    var weekly = PPWoche.weekly(itemsAll), frei = weekly && !items.length;
    if (openDay == null) openDay = PPWoche.idx();
    var nextIdx = -1; items.forEach(function (x, i) { if (nextIdx < 0 && !doneToday(x.id)) nextIdx = i; });
    var h = '<div class="h-wrap"><div class="h-top"><span class="h-fire"><img src="' + IMG + 'fire.webp" alt="">' + s + ' ' + esc(s === 1 ? t('dayS') : t('daysS')) + '</span>' +
      '<div class="h-tr"><button class="d-ib sm" data-a="refresh" aria-label="' + esc(t('refresh')) + '">' + I('refresh', 18, 2.2) + '</button></div></div>' +
      '<div class="h-hi">' + meAv(60, true) + '<div><h1>' + esc(t('dHello')) + ', ' + esc(first()) + '</h1><p>' + esc(t(frei ? 'restT' : 'readyQ')) + '</p></div></div>';
    var nx2 = (appts || []).filter(function (a) { return a.datum >= today(); })[0];
    if (nx2) {
      var nd = new Date(nx2.datum + 'T12:00:00');
      h += '<button class="h-card" data-a="nav" data-v="appts"><span class="h-date"><b>' + nd.getDate() + '</b><small>' + esc(nd.toLocaleDateString(lang, { month: 'short' }).replace('.', '').toUpperCase()) + '</small></span><div style="flex:1;text-align:left"><b>' + esc(t('nextAppt')) + ' · ' + esc(String(nx2.zeit || '').slice(0, 5)) + '</b><small>' + esc(t('withT').replace('{art}', nx2.art || '').replace('{name}', ti.name || '')) + '</small></div></button>';
    }
    var av = myAv();
    h += '<div class="h-hero"><i class="o"></i>' + (n > 0 ? '<span class="h-super">' + esc(t('superT')) + '</span>' : '') +
      (av ? '<img class="h-av" src="' + avHead(av) + '" alt="">' : '<button class="h-av h-avc" data-a="avatar" aria-label="' + esc(t('avPickT')) + '"><img src="' + IMG + 'n_front.webp" alt=""></button>') +
      '<div class="h-hin"><small>' + esc(frei ? t('restT') : !items.length ? t('dHow') : left === 0 ? t('goalDone') : n > 0 ? t('contT') : t('todayPlan')) + '</small><b>' + esc(t('progOf').replace('{name}', first2(ti.name) || 'PhysioPro')) + '</b>' +
      (items.length ? '<div class="h-bar"><i style="width:' + pct + '%"></i></div><small>' + esc(t('exOf').replace('{n}', n).replace('{m}', items.length).replace('{p}', pct)) + '</small>' : '<small>' + esc(frei ? restTxt() : t('emptyPlan')) + '</small>') +
      (left > 0 ? '<button class="h-go" data-a="open" data-id="' + esc(items[nextIdx].id) + '">' + esc(n > 0 ? t('keepGo') : t('start')) + '<span>' + I('chev', 12, 3.4) + '</span></button>' : '') + '</div></div>';
    h += pushCard();
    var pd = pendingDocs();
    if (pd.length) h += '<button class="card sgcard" data-a="signdocs"><span class="sgic">' + icon('pen', 26) + '</span><span style="flex:1;text-align:left"><b>' + esc(t('docsT').replace('{n}', pd.length)) + '</b><small>' + esc(t('docsSub')) + '</small></span><span class="sgbtn">' + esc(t('docGo')) + '</span></button>';
    if (weekly) h += weekStrip();
    if (weekly && openDay !== PPWoche.idx()) h += dayPreview();
    if (items.length && !(weekly && openDay !== PPWoche.idx())) {
      h += '<div class="d-sec"><h2>' + esc(t('yourEx')) + '</h2><span class="d-cnt">' + n + '/' + items.length + '</span></div><div class="h-list">' + items.map(function (x, i) {
        var on = doneToday(x.id), nx = i === nextIdx, tc = ['b', 'y', 'v', 'p'][i % 4];
        return '<button class="h-ex' + (on ? ' done' : nx ? ' next' : '') + '" data-a="open" data-id="' + esc(x.id) + '"><span class="h-t ' + (on ? 'ok' : nx ? 'b' : tc) + '">' + (on ? I('check', 24, 2.6) : x.foto ? '<img src="' + esc(x.foto) + '" alt="">' : I('dumb', 24)) + '</span>' +
          '<span class="h-tx"><b>' + esc(x.name) + '</b><small>' + esc((x.sets ? x.sets + ' · ' : '') + (on ? t('doneShort') : nx ? '+10 ' + t('xpT') : t('openShort'))) + '</small><i class="h-pb"><i style="width:' + (on ? 100 : 0) + '%"></i></i></span>' +
          (on ? '' : '<span class="h-ch">' + I('chev', 20, 2.4) + '</span>') + '</button>';
      }).join('') + '</div>';
      
    }
    if (items.length && left === 0 && !hasNextAppt()) h += '<button class="h-card" data-a="book"><span class="h-date">' + I('cal', 22) + '</span><div style="flex:1;text-align:left"><b>' + esc(t('reviewApptBtn')) + '</b><small>' + esc(t('reviewApptQ')) + '</small></div><span class="h-ch">' + I('chev', 20, 2.4) + '</span></button>';
    if (note) h += '<div class="note"><b>' + esc(t('noteFrom')) + ':</b> ' + esc(note) + '</div>';
    waveLater();
    return h + '</div>';
  }

  // ── Wissen: Krankheitsbilder (/pp-wissen.js), Texte auf Deutsch ──
  var WIS = { de: 'Wissen', en: 'Knowledge', es: 'Saber más', tr: 'Bilgi', uk: 'Знання', ru: 'Знания', pl: 'Wiedza', ka: 'ცოდნა', fr: 'Savoir', it: 'Sapere', ar: 'معرفة', 'de-CH': 'Wissen' };
  function wisT() { return WIS[lang] || WIS.en; }

  // ── Fortschritt ──
  function smooth(pts) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length; i++) { var p = pts[i - 1], c = pts[i], mx = (p[0] + c[0]) / 2; d += ' C' + mx + ' ' + p[1] + ' ' + mx + ' ' + c[1] + ' ' + c[0] + ' ' + c[1]; }
    return d;
  }
  function progressView() {
    var s = streak(), xp = xpTotal(), lv = levelOf(xp), tier = lvTier(lv), best = bestStreak(), wd = t('days');
    var now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    var per = [], ti = (now.getDay() + 6) % 7;
    for (var i = 0; i < 7; i++) { var d = new Date(mon); d.setDate(mon.getDate() + i); var k = dkey(d); per.push(logs.filter(function (l) { return l.day === k; }).length * 10); }
    var mx = Math.max(30, Math.max.apply(null, per)), pts = per.map(function (v, i) { return [Math.round(i * 330 / 6), Math.round(124 - v / mx * 100)]; });
    var line = smooth(pts);
    var h = '<div class="h-wrap"><div class="f-top">' + ichBack() + '<h1>' + esc(t('progress')) + '</h1><span class="f-pill">' + esc(t('thisWeek')) + '</span></div>' +
      '<div class="f-card"><div class="f-r"><div><small>' + esc(t('ptsT')) + '</small><b>' + xp + ' <span>' + esc(t('xpT')) + '</span></b></div>' + (per[ti] ? '<span class="f-chip">' + esc(t('xpToday').replace('{n}', per[ti])) + '</span>' : '') + '</div>' +
      '<svg role="img" aria-label="' + esc(t('ptsT')) + '" width="100%" height="140" viewBox="0 0 330 140" preserveAspectRatio="none"><path d="' + line + ' L330 140 L0 140 Z" fill="#DCE7FF"/><path d="' + line + '" fill="none" stroke="#2F66F0" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="' + pts[ti][0] + '" cy="' + pts[ti][1] + '" r="7" fill="#2F66F0" stroke="#FFFFFF" stroke-width="3"/></svg>' +
      '<div class="f-days">' + wd.map(function (x, i) { return '<span' + (i === ti ? ' class="on"' : '') + '>' + esc(x) + '</span>'; }).join('') + '</div></div>';
    h += statTiles(xp, s, lv);
    var weeks = [];
    for (var w = 6; w >= 0; w--) {
      var from = addDays(-7 * w - 6), to = addDays(-7 * w);
      var ps = logs.filter(function (l) { return l.pain != null && l.day >= from && l.day <= to; }).map(function (l) { return l.pain; });
      weeks.push(ps.length ? Math.round(ps.reduce(function (a, b) { return a + b; }, 0) / ps.length * 10) / 10 : null);
    }
    var pv = weeks.filter(function (v) { return v != null; });
    h += '<div class="f-card"><div class="f-r"><b class="f-t">' + esc(t('painTrend')) + '</b>' + (pv.length > 1 ? '<span class="f-g">' + esc(t('painFromTo').replace('{a}', String(pv[0]).replace('.', ',')).replace('{b}', String(pv[pv.length - 1]).replace('.', ','))) + '</span>' : '') + '</div>' +
      (pv.length ? '<div class="f-bars">' + weeks.map(function (v, i) {
        if (v == null) return '<i style="height:6%;background:#EEF1F6"></i>';
        return '<i style="height:' + Math.max(8, v * 10) + '%;background:' + (i === weeks.length - 1 ? '#0F6B5C' : v >= 6 ? '#F2C6BC' : v >= 4 ? '#F5DCB4' : '#C9E6DB') + '" title="' + v + '"></i>';
      }).join('') + '</div><small class="f-note">' + esc(t('painNote')) + '</small>' : '<small class="f-note">' + esc(t('noPain')) + '</small>') + '</div>';
    h += '<div class="d-sec"><h2>' + esc(t('lvPath')) + '</h2><span class="f-s">' + esc(t('lvNext').replace('{n}', 100 - xp % 100).replace('{l}', lv + 1)) + '</span></div><div class="lvpath f-white">' + LV_T.map(function (x) {
      return '<div class="' + (x === tier ? 'cur' : lv >= x ? 'got' : 'off') + '"><span><img src="' + IMG + 'lv' + x + '.webp?v=2" alt="" loading="lazy"></span>' + esc(t('levelT')) + ' ' + x + '</div>';
    }).join('') + '</div>';
    var B = [1, 3, 7, 14, 30], nxt = B.filter(function (d) { return d > s; })[0];
    h += '<div class="d-sec"><h2>' + esc(t('streakB')) + '</h2>' + (nxt ? '<span class="f-s">' + esc(t('nextBadge').replace('{n}', nxt)) + '</span>' : '') + '</div><div class="sbadges f-white">' + B.map(function (d) {
      return '<div class="' + (best >= d ? 'on' : '') + '"><span><img src="' + IMG + 'fire.webp" alt=""></span>' + d + ' ' + esc(d === 1 ? t('dayS') : t('daysS')) + '</div>';
    }).join('') + '</div>';
    h += nxt ? '<div class="f-sbar"><i style="width:' + Math.round(s / nxt * 100) + '%"></i></div><small class="f-note">' + esc(t('toBadge').replace('{n}', nxt - s).replace('{d}', nxt)) + '</small>' : '<small class="f-note">' + esc(t('allBadges')) + '</small>';
    return h + '</div>';
  }

  // ── Navigation ── vier Bereiche, immer mit Namen; der Rest steht unter „Ich“
  function navHtml() {
    var u = link ? unread() : 0;
    function b(v, ic, label) {
      var on = view === v || (v === 'home' && (view === 'ex' || (!link && /^(find|tprof)$/.test(view)))) || (v === 'appts' && view === 'book') || (v === 'ich' && (/^(progress|wissen|avatar)$/.test(view) || (link && /^(find|tprof)$/.test(view))));
      return '<button type="button" data-a="nav" data-v="' + v + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '><i>' + I(ic, 22) + (v === 'chat' && u ? '<span class="dot">' + u + '</span>' : '') + '</i><span class="nm">' + esc(label) + '</span></button>';
    }
    return '<nav class="nav2 n4" aria-label="Navigation">' + (link ? b('home', 'home', t('navToday')) : b('home', 'search', t('findPhysio'))) + b('appts', 'cal', t('navAppts')) + b('chat', 'chat', t('navChat')) + b('ich', 'user', t('navMe')) + '</nav>';
  }
  function ichBack() { return '<button class="d-ib" data-a="nav" data-v="ich" aria-label="' + esc(t('back')) + '">' + I('back', 20, 2.2) + '</button>'; }
  // ── Ich: Fortschritt, Wissen, Avatar, Einstellungen ──
  function ichView() {
    function z(attr, ic, b, sm) { return '<button class="h-card ich" ' + attr + '><span class="ich-i">' + ic + '</span><div style="flex:1;min-width:0;text-align:left"><b>' + esc(b) + '</b>' + (sm ? '<small>' + esc(sm) + '</small>' : '') + '</div><span class="h-ch">' + I('chev', 20, 2.4) + '</span></button>'; }
    var h = '<div class="h-wrap"><div class="f-top"><h1>' + esc(first2(pname()) || t('navMe')) + '</h1>' + meAv(56, true) + '</div>';
    if (!user) h += '<button class="g-btn" data-a="tosignup">' + esc(t('signup')) + '<span>' + I('arrow', 20, 2.4) + '</span></button><button class="g-ghost" data-a="tologin">' + esc(t('login')) + '</button>';
    h += '<div class="ich-l">' + (link ? z('data-a="nav" data-v="progress"', I('chart', 22), t('navProgress'), t('ichProgS')) : '') +
      z('data-a="nav" data-v="wissen"', I('book', 22), wisT(), t('ichWisS')) +
      z('data-a="nav" data-v="avatar"', I('user', 22), t('navAvatar'), t('avPickS')) +
      (link ? z('data-a="gofind"', I('search', 22), t('findPhysio'), t('ichFindS')) : '') +
      (signed.length ? z('data-a="mydocs"', icon('pen', 22), t('myDocs'), '') : '') +
      (standalone() ? '' : z('data-a="install"', icon('phone', 22), t('instBtn'), '')) +
      z('data-a="sheet"', icon('gear', 22), t('settings'), t('ichSetS')) + '</div>';
    return h + '</div>';
  }
  function needLinkView() {
    var tt = view === 'chat' ? t('navChat') : view === 'progress' ? t('navProgress') : t('navAppts');
    return '<div class="h-wrap"><div class="f-top"><h1>' + esc(tt) + '</h1></div><div class="h-tip nl">' + cloud('tipp', 104) + '<div class="h-bub"><b class="mood">' + esc(t('nlT')) + '</b><div>' + esc(t('nlS')) + '</div></div></div>' +
      '<button class="g-btn" data-a="nav" data-v="home">' + esc(t('findCardT')) + '<span>' + I('arrow', 20, 2.4) + '</span></button>' + (user ? '' : '<button class="g-ghost" style="margin-top:12px" data-a="tologin">' + esc(t('login')) + '</button>') + '</div>';
  }
  // ── Avatar-Seite: Porträt + Rahmenfarbe ──
  function avatarView() {
    if (!avPick) avPick = { a: myAv() || 'w1', f: myFrI() };
    var cur = avPick.a, fr = avPick.f, dirty = cur !== myAv() || fr !== myFrI();
    var h = '<div class="h-wrap av-wrap' + (dirty ? ' dirty' : '') + '"><div class="f-top">' + ichBack() + '<h1>' + esc(t('avT')) + '</h1></div>' +
      '<div class="av-prev"><span class="av-circ" style="box-shadow:0 0 0 5px ' + AV_FR[fr] + '"><img src="' + IMG + cur + '.webp?v=3" alt="' + esc(t('avT')) + '"></span><b>' + esc(first2(pname()) || '') + '</b></div>' +
      '<div class="d-sec"><h2>' + esc(t('avPickT')) + '</h2></div><div class="avgrid av-faces">' + AV_KEYS.map(function (k) { return '<button type="button" data-a="avsel" data-k="' + k + '" class="' + (k === cur ? 'on' : '') + '" aria-pressed="' + (k === cur) + '" aria-label="Avatar"><img src="' + IMG + k + '.webp?v=3" alt="" loading="lazy"></button>'; }).join('') + '</div>' +
      '<div class="d-sec"><h2>' + esc(t('avFrame')) + '</h2></div><div class="avfr">' + AV_FR.map(function (c, i) { return '<button type="button" data-a="avfr" data-n="' + i + '" class="' + (i === fr ? 'on' : '') + '" style="background:' + c + '" aria-label="' + esc(t('avFrame')) + ' ' + (i + 1) + '"></button>'; }).join('') + '</div></div>';
    if (dirty) h += '<div class="p-bar wn"><div><small>' + esc(t('avT')) + '</small><b>' + esc(t('avChanged')) + '</b></div><button data-a="avsave">' + esc(t('avSave')) + '</button></div>';
    return h;
  }

  // ── Ereignisse ──
  app.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'cmsg') { var ta = e.target; ta.style.height = '48px'; var h = Math.min(ta.scrollHeight, 120); ta.style.height = h + 'px'; ta.style.overflowY = ta.scrollHeight > 120 ? 'auto' : 'hidden'; }
  });
  app.addEventListener('change', onAend); authEl.addEventListener('change', onAend);
  function onAend(e) {
    if (e.target && e.target.id === 'sok') { signOk = e.target.checked; return; }
    if (e.target && e.target.id === 'vok' && bk) { bk.vok = e.target.checked; return; }
    if (e.target && e.target.getAttribute('data-a') === 'kasse') { setKasse(e.target.value); if (sheet) render(); return; }
    if (e.target && e.target.getAttribute('data-a') === 'file') { var f = e.target.files && e.target.files[0]; e.target.value = ''; sendFile(f); return; }
    if (e.target && e.target.getAttribute('data-a') === 'lang') {
      lang = e.target.value; merkLang();
      if (link) sb.rpc('pt_set_lang', { l: lang }).then(function () {});
      msgTr = {}; trItems();
      render();
    }
  }
  app.addEventListener('click', onTipp); authEl.addEventListener('click', onTipp);
  function onTipp(e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var a = el.getAttribute('data-a'), id = el.getAttribute('data-id');
    if (a === 'closesheet' && e.target.closest('[data-stop]') && el.classList.contains('ov')) return;
    if (a === 'lang') return;
    if (a === 'nav') { view = el.getAttribute('data-v'); pain = null; if (view === 'wissen') PPWissen.reset(); if (view === 'chat') { chatOpen = null; loadChats(); } render(); window.scrollTo(0, 0); }
    else if (a === 'chatopen') openChat(id);
    else if (a === 'chatback') { chatOpen = null; render(); loadChats(); window.scrollTo(0, 0); }
    else if (a === 'calclose' || a === 'prclose') { if (el.classList.contains('ov') && e.target.closest('[data-stop]')) return; calFor = null; prOpen = false; render(); }
    else if (a === 'calgo') { setTimeout(function () { calFor = null; render(); }, 400); return; }
    else if (a === 'priv') { sheet = false; prOpen = true; render(); }
    else if (a === 'delacc') { prOpen = false; delOpen = true; render(); }
    else if (a === 'delx') { delOpen = false; render(); }
    else if (a === 'delgo') delGo(el);
    else if (a === 'wday') { openDay = +el.getAttribute('data-i'); render(); }
    else if (a === 'open') { if (el.classList.contains('h-go')) openDay = PPWoche.idx(); exId = id; pain = null; view = 'ex'; render(); window.scrollTo(0, 0); }
    else if (a === 'avatar') { avPick = null; view = 'avatar'; render(); window.scrollTo(0, 0); }
    else if (a === 'avclose') { if (el.classList.contains('ov') && e.target.closest('[data-stop]') && !e.target.closest('.icon-btn')) return; avPick = null; render(); }
    else if (a === 'avsel') { avPick.a = el.getAttribute('data-k'); var ys = window.scrollY; render(); window.scrollTo(0, ys); }
    else if (a === 'avfr') { avPick.f = parseInt(el.getAttribute('data-n'), 10); var yf = window.scrollY; render(); window.scrollTo(0, yf); }
    else if (a === 'avsave') avSave();
    else if (a === 'cloudtap') { ppCloudTap(el); var bu = el.parentNode && el.parentNode.querySelector('.bubble'), cs = t('mTap'); if (bu && cs && cs.length) bu.textContent = cs[Math.floor(Math.random() * cs.length)]; }
    else if (a === 'peye') { var pf = document.getElementById('pw'); if (pf) { var sh = pf.type === 'password'; pf.type = sh ? 'text' : 'password'; el.innerHTML = I(sh ? 'eye' : 'eyeoff', 20); } }
    else if (a === 'dbp') { var bk2 = el.getAttribute('data-k'), cur = ''; try { cur = localStorage.getItem('lp_bp') || ''; } catch (x) {} var nv = cur === bk2 ? '' : bk2; try { localStorage.setItem('lp_bp', nv); } catch (x) {} if (user) sb.auth.updateUser({ data: { beschwerde: nv } }).then(function () {}); render(); var r0 = document.querySelector('.d-row'); if (r0 && nv) r0.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else if (a === 'dmap') { disc.map = !disc.map; render(); }
    else if (a === 'pfav') { var fl = []; try { fl = JSON.parse(localStorage.getItem('lp_fav') || '[]'); } catch (x) {} var ix = fl.indexOf(id); if (ix >= 0) fl.splice(ix, 1); else fl.push(id); try { localStorage.setItem('lp_fav', JSON.stringify(fl)); } catch (x) {} render(); }
    else if (a === 'pwhere') { wantWhere = el.getAttribute('data-k'); render(); }
    else if (a === 'done') setDone(id, null, false);
    else if (a === 'undo') undo(id);
    else if (a === 'finish') setDone(id, pain, true);
    else if (a === 'pain') { pain = parseInt(el.getAttribute('data-n'), 10); render(); }
    else if (a === 'closecel') { var nb = celebrate && celebrate.booked; celebrate = null; if (nb) { var li0 = ''; try { li0 = localStorage.getItem('lp_inst'); } catch (x) {} if (li0 !== 'done') setTimeout(instOpen, 500); } if (view === 'ex') view = 'home'; render(); window.scrollTo(0, 0); }
    else if (a === 'tochat') { celebrate = null; if (link) openChat(link.id); else { view = 'chat'; chatOpen = null; loadChats(); render(); } }
    else if (a === 'send') sendMsg();
    else if (a === 'celbook') { celebrate = null; openBooking(); }
    else if (a === 'tip') tipOpen();
    else if (a === 'endtherapy') { sheet = false; render(); endOpen(); }
    else if (a === 'emo' && window.PP_EMO) PP_EMO.open({ lang: lang, anchor: el, onEmoji: function (x) { PP_EMO.insertAt(document.getElementById('cmsg'), x); }, onSticker: sendSticker });
    else if (a === 'video') { if (hasVideoAppt()) startVideo(); }
    else if (a === 'acceptcall' || a === 'declinecall') { incoming = null; setTimeout(render, 50); }
    else if (a === 'book') openBooking();
    else if (a === 'signdocs') openSign(function () { render(); });
    else if (a === 'mydocs') { sheet = false; render(); sgShowSigned(); }
    else if (a === 'bart') { bk.art = Object.keys(bk.arten)[parseInt(el.getAttribute('data-n'), 10)]; var tw = tinfo[bk.tid || (link && link.physio_id)] || {}; bk.haus = !/Video/.test(bk.art) && tw.home_visits !== false && (tw.in_praxis === false || wantWhere === 'haus'); loadSlots(); }
    else if (a === 'bday') { bk.day = el.getAttribute('data-d'); bk.time = null; render(); }
    else if (a === 'btime') { var ez = !bk.time; bk.time = el.getAttribute('data-z'); bk.err = ''; render(); if (ez && !user) { var kh = app.querySelector('.b-times + *'); if (kh) kh.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }
    else if (a === 'bhaus') { var ad = document.getElementById('badr'); if (ad) bk.adr = ad.value; bk.haus = el.checked; render(); }
    else if (a === 'bconfirm') confirmBooking();
    else if (a === 'ics') { var ap = appts.filter(function (x) { return String(x.id) === id; })[0]; if (ap) ics(ap); }
    else if (a === 'apcancel') { var ac = appts.filter(function (x) { return String(x.id) === id; })[0]; if (ac && confirm(t('apCancelQ').replace('{d}', dayLabel(ac.datum, true) + ', ' + ac.zeit))) apptMsg('cancel', ac); }
    else if (a === 'apmove') { var am = appts.filter(function (x) { return String(x.id) === id; })[0]; if (am) { apMove = am; render(); } }
    else if (a === 'apmoveclose') { apMove = null; render(); }
    else if (a === 'apmovesend') { var nd = (document.getElementById('apd') || {}).value, nt = (document.getElementById('apt') || {}).value; if (!nd || !nt) { toast(t('apPick')); return; } var o = apMove; apMove = null; apptMsg('move', o, nd, nt); }
    else if (a === 'sheet') { sheet = true; render(); }
    else if (a === 'closesheet') { sheet = false; render(); }
    else if (a === 'ccopen') { ccOpen(); return; }
    else if (a === 'insthide') { try { localStorage.setItem('lp_inst_hide', '1'); } catch (x) {} var w = el.closest('.g-instw'); if (w) w.remove(); return; }
    else if (a === 'inspick') { insPick = true; render(); }
    else if (a === 'langpick') { langPick = true; render(); }
    else if (a === 'lpclose') { if (e.target.closest('[data-stop]') && el.classList.contains('ov')) return; langPick = false; render(); }
    else if (a === 'lpick') { var nl = el.getAttribute('data-k'); langPick = false; var ls = document.createElement('select'); ls.setAttribute('data-a', 'lang'); ls.innerHTML = '<option value="' + nl + '" selected></option>'; ls.value = nl; ls.style.display = 'none'; app.appendChild(ls); ls.dispatchEvent(new Event('change', { bubbles: true })); ls.remove(); render(); }
    else if (a === 'kpclose') { if (e.target.closest('[data-stop]') && el.classList.contains('ov')) return; insPick = false; render(); }
    else if (a === 'kpick') { setKasse(el.getAttribute('data-k') || ''); insPick = false; render(); }
    else if (a === 'push') enablePush();
    else if (a === 'pushlater') { try { localStorage.setItem('lp_push_later', String(Date.now())); } catch (x) {} render(); }
    else if (a === 'trorig') { showOrig = !showOrig; applyTr(); render(); }
    else if (a === 'trmsg') {
      var mid = id, mm = msgs.filter(function (q) { return String(q.id) === mid; })[0];
      if (!mm) return;
      if (msgTr[mid]) delete msgTr[mid]; else msgTr[mid] = 1; render();
    }
    else if (a === 'install') { sheet = false; render(); instOpen(); }
    else if (a === 'refresh') hardRefresh();
    else if (a === 'logout') { sheet = false; sb.auth.signOut({ scope: 'local' }); }
    else if (a === 'retry') claim();
    else if (a === 'login' || a === 'signup' || a === 'forgot' || a === 'savepw' || a === 'resend') { if (a === 'login') { var kp = document.getElementById('keep'); try { localStorage.setItem('lp_nokeep', kp && !kp.checked ? '1' : '0'); sessionStorage.setItem('lp_alive', '1'); } catch (x) {} } authAction(a); }
    else if (a === 'role') { var r = el.getAttribute('data-r'); if (r === 'physio') { setRole('physio'); location.href = '/?physio=1'; } else if (r === 'student') { setRole('student'); location.href = '/student/'; } else { setRole('patient'); authMode = 'choose'; authMsg = ''; view = 'find'; if (document.startViewTransition) document.startViewTransition(function () { render(); }); else render(); } }
    else if (a === 'rolereset') { if (authMode === 'reset' && user) { ppAuth.link = null; authMode = 'login'; authMsg = ''; claim(); return; } setRole(null); qrInfo = null; sheet = false; authOpen = false; nachher = null; authMode = 'choose'; authMsg = ''; render(); }
    else if (a === 'authzu') authZu();
    else if (a === 'skasse') { var nmv = (document.getElementById('nm') || {}).value, phv = (document.getElementById('ph') || {}).value, emv = (document.getElementById('em') || {}).value, pwv = (document.getElementById('pw') || {}).value; signKasse = el.getAttribute('data-k'); render(); [['nm', nmv], ['ph', phv], ['em', emv], ['pw', pwv]].forEach(function (p) { var f = document.getElementById(p[0]); if (f && p[1]) f.value = p[1]; }); }
    else if (a === 'tosignup') { sheet = false; authOpen = true; authMode = 'signup'; authMsg = ''; render(); }
    else if (a === 'tologin') { if (sheet || !authOpen) qrInfo = null; sheet = false; authOpen = true; authMode = 'login'; authMsg = ''; render(); }
    else if (a === 'tochoose') { authMode = 'choose'; authMsg = ''; render(); }
    else if (a === 'dkat') { var nk = el.getAttribute('data-k'); var sl = (document.querySelector('.d-kat') || {}).scrollLeft || 0; if (el.getAttribute('data-vor')) { disc.kat = nk; if (disc.q) { disc.q = ''; sortByGeo(); } } else disc.kat = disc.kat === nk ? '' : nk; render(); var kr = document.querySelector('.d-kat'), ko = kr && kr.querySelector('.on'); if (kr) { kr.scrollLeft = sl; if (ko) ko.scrollIntoView({ inline: 'center', block: 'nearest' }); } var er = document.getElementById('d-erg'); if (er && disc.kat) er.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (a === 'dsearch') doSearch();
    else if (a === 'dnear') nearMe();
    else if (a === 'gofind') { sheet = false; view = 'find'; render(); window.scrollTo(0, 0); }
    else if (a === 'tprof') { tprof = id; disc.msg = ''; view = 'tprof'; render(); window.scrollTo(0, 0); }
    else if (a === 'back2find') { view = 'find'; render(); }
    else if (a === 'tbook') openBookingPre(id);
    else if (a === 'bkwx') { bk.login = !bk.login; bk.err = ''; render(); }
    else if (a === 'bback') { if (bk && bk.tid) { tprof = bk.tid; view = 'tprof'; } else view = 'appts'; bk = null; render(); window.scrollTo(0, 0); }
    else if (a === 'tmsg' && !user) kontoFuer('msg', id);
    else if (a === 'tmsg') { connectTo(id, true).then(function () { if (a === 'tmsg') { openChat(link.id); } }).catch(function () {}); }
    else if (a === 'csign') signConsent();
    else if (a === 'cclose') { consent = null; render(); }
    else if (a === 'swlink') { var l2 = links.filter(function (x) { return x.id === id; })[0]; if (l2) { sheet = false; useLink(l2).then(function () { view = 'home'; render(); }); } }
  }

  var resendEmail = '', resendWait = 0;
  function resendBtn() { return '<button class="btn ghost" id="rsbtn" data-a="resend"' + (resendWait > 0 ? ' disabled' : '') + '>' + esc(t('resendMail')) + (resendWait > 0 ? ' (' + resendWait + ' s)' : '') + '</button>'; }
  function showResend(em) {
    resendEmail = em;
    var b = document.getElementById('rsbtn'), m = document.querySelector('.g-form .msg') || document.querySelector('.msg');
    if (b) b.outerHTML = resendBtn(); else if (m) m.insertAdjacentHTML('afterend', resendBtn());
  }
  function resendTick() { resendWait = 60; var iv = setInterval(function () { resendWait--; var b = document.getElementById('rsbtn'); if (b) b.outerHTML = resendBtn(); if (resendWait <= 0) clearInterval(iv); }, 1000); showResend(resendEmail); }
  function authErr(e) {
    var m = String((e && (e.message || e.msg)) || e || ''), c = String((e && e.code) || '');
    var w = m.match(/after (\d+) seconds?/i);
    if (w) return t('errWait').replace('{n}', w[1]);
    if (/rate.?limit|too many|over_email_send_rate_limit|over_request_rate_limit/i.test(m + ' ' + c)) return t('errRate');
    if (/already (been )?registered|user_already_exists|email_exists/i.test(m + ' ' + c)) return t('errExists');
    if (/password.*(at least|should be|short)|weak_password/i.test(m + ' ' + c)) return t('errPwShort');
    if (/invalid login|invalid_credentials/i.test(m + ' ' + c)) return t('loginFail');
    if (/email.*(invalid|validate)|email_address_invalid|validation_failed/i.test(m + ' ' + c)) return t('errEmail');
    if (/not confirmed|email_not_confirmed/i.test(m + ' ' + c)) return t('notConfirmed');
    if (/failed to fetch|network|load failed/i.test(m)) return t('errNet');
    return t('errGeneric');
  }
  var aBusy = false;
  function setBusy(on) { aBusy = on; var b = document.querySelector('.g-form .g-btn[data-a]'); if (b) { b.disabled = on; b.style.opacity = on ? '.65' : ''; } }
  function pwAgain() { var p = document.getElementById('pw'); if (p) { p.focus(); try { p.select(); } catch (e) {} } }
  // Enter-Taste in den Anmeldefeldern drückt den großen Knopf
  [app, authEl].forEach(function (z) { z.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || !/^(em|pw|nm|ph)$/.test(e.target.id || '')) return; var b = document.querySelector('.g-form .g-btn[data-a]'); if (b) { e.preventDefault(); b.click(); } }); });
  function setAuthMsg(m, ok) { authMsg = m; authOk = !!ok; var el = document.querySelector('.g-form .msg') || document.querySelector('.msg'); if (el) { el.textContent = m; el.className = 'msg' + (ok ? ' ok' : ''); } }
  function authAction(a) {
    var em = (document.getElementById('em') || {}).value, pw = (document.getElementById('pw') || {}).value;
    em = (em || '').trim();
    if (a === 'savepw') {
      if (aBusy) return;
      if (!pw || pw.length < 8) { setAuthMsg(t('errPwShort')); pwAgain(); return; }
      setBusy(true); setAuthMsg(ppAuth.t(lang, 'wait'), true);
      ppAuth.setPw(sb, pw).then(function (r) {
        setBusy(false);
        if (r.old) { ppAuth.link = null; authMode = 'login'; authOpen = true; authOk = false; authMsg = ppAuth.t(lang, 'old'); setRole('patient'); if (user) { user = null; sb.auth.signOut({ scope: 'local' }).catch(function () {}); } render(); return; }
        if (r.error) { setAuthMsg(r.same ? ppAuth.t(lang, 'same') : authErr(r.error)); pwAgain(); return; }
        authMode = 'login'; authMsg = ''; toast(t('pwSaved')); try { history.replaceState(null, '', location.pathname); } catch (e) {}
        sb.auth.getSession().then(function (g) { var s = g.data && g.data.session; if (s) { user = s.user; claim(); } else render(); });
      });
      return;
    }
    if (a === 'forgot') {
      if (aBusy) return;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { setAuthMsg(t('errEmail')); var ef = document.getElementById('em'); if (ef) ef.focus(); return; }
      setBusy(true); setAuthMsg(ppAuth.t(lang, 'wait'), true);
      ppAuth.limit(sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + '/app/' })).then(function (r) { setBusy(false); if (r && r.error) setAuthMsg(authErr(r.error)); else setAuthMsg(t('resetSent') + ' ' + t('spamHint'), true); }, function (e) { setBusy(false); setAuthMsg(authErr(e)); });
      return;
    }
    if (a === 'resend') {
      var re = resendEmail || em; if (!re) { setAuthMsg(t('required')); return; }
      sb.auth.resend({ type: 'signup', email: re, options: { emailRedirectTo: location.origin + '/app/' } }).then(function (r) {
        if (r.error) setAuthMsg(authErr(r.error)); else setAuthMsg(t('resent') + ' ' + t('spamHint'), true);
        resendEmail = re; resendTick();
      });
      return;
    }
    if (aBusy) return;
    if (!em || !pw || (a === 'signup' && pw.length < 8)) { setAuthMsg(t('required')); return; }
    var nm = ((document.getElementById('nm') || {}).value || '').trim(), ph = fullPhone((document.getElementById('ph') || {}).value);
    if (a === 'signup' && nm.length < 3) { setAuthMsg(t('yourName')); return; }
    if (a === 'signup' && ph.replace(/\D/g, '').length < 6) { setAuthMsg(t('phoneBad')); var pe = document.getElementById('ph'); if (pe) pe.focus(); return; }
    if (a === 'signup' && !(document.getElementById('sok') || {}).checked) { setAuthMsg(t('consNeed')); return; }
    if (a === 'signup' && signKasse && signKasse !== 'skip') { try { localStorage.setItem('lp_kasse', signKasse); } catch (e) {} }
    if (a === 'login') {
      setBusy(true); setAuthMsg(ppAuth.t(lang, 'wait'), true);
      ppAuth.limit(sb.auth.signInWithPassword({ email: em, password: pw })).then(function (r) {
        setBusy(false);
        if (!r.error) { setAuthMsg('', true); if (!user && r.data && r.data.user) { user = r.data.user; claim(); } return; }
        if (/confirm/i.test(r.error.message || '') || r.error.code === 'email_not_confirmed') { setAuthMsg(t('notConfirmed')); showResend(em); }
        else { var am = authErr(r.error); setAuthMsg(am === t('loginFail') ? ppAuth.t(lang, 'wrong') : am); pwAgain(); }
      }, function (e) { setBusy(false); setAuthMsg(authErr(e)); });
    } else {
      setBusy(true); setAuthMsg(ppAuth.t(lang, 'wait'), true);
      ppAuth.limit(sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.origin + '/app/', data: { name: nm, phone: ph, role: 'patient', lang: lang, datenschutz_ok: new Date().toISOString(), kasse: signKasse === 'skip' ? '' : signKasse } } })).then(function (r) {
        setBusy(false); if (r.error) setAuthMsg(authErr(r.error)); else if (!r.data.session) { setAuthMsg(t('checkMail') + ' ' + t('spamHint'), true); showResend(em); }
      }, function (e) { setBusy(false); setAuthMsg(authErr(e)); });
    }
  }
  function delGo(b) {
    var w = (document.getElementById('delw') || {}).value || '', m = document.getElementById('delm');
    if (w.trim().toLocaleUpperCase(lang) !== t('delWord').toLocaleUpperCase(lang)) { m.textContent = t('delW'); return; }
    b.disabled = true;
    sb.rpc('delete_my_account').then(function (r) {
      if (r.error) { b.disabled = false; m.textContent = /physio_account/.test(r.error.message) ? t('delPhysio') : t('errGeneric'); return; }
      delOpen = false; try { Object.keys(localStorage).filter(function (k) { return k.indexOf('lp_') === 0 && k !== 'lp_lang'; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
      sb.auth.signOut({ scope: 'local' }).then(function () { setRole(null); toast(t('delDone')); render(); });
    });
  }
  // Direktlink zu einem Physio-Profil: /app/?physio=<id> (bleibt über Login/Registrierung erhalten)
  var deepT = (function () { try { var q = new URLSearchParams(location.search).get('physio'); if (q) { localStorage.setItem('lp_deepT', q); history.replaceState(null, '', location.pathname + location.hash); } return localStorage.getItem('lp_deepT'); } catch (e) { return null; } })();
  function deepOpen() {
    if (!deepT) return; var id = deepT; deepT = null;
    try { localStorage.removeItem('lp_deepT'); } catch (e) {}
    sb.from('therapists_public').select('*').eq('id', id).maybeSingle().then(function (q) { if (!q || !q.data) return; tinfo[id] = q.data; tprof = id; view = 'tprof'; render(); window.scrollTo(0, 0);
      var n = user && nachher; if (n) { nachher = null; if (n.act === 'book') openBookingPre(id); else connectTo(id, true).then(function () { openChat(link.id); }).catch(function () {}); } });
  }
  function claim() {
    if (ppAuth.needs(user)) { booting = false; document.documentElement.classList.remove('pp-pre'); ppAuth.profile({ user: user, sb: sb, lang: lang, role: 'patient', phone: fullPhone, t: { name: t('yourName'), nameBad: t('yourName'), phone: t('phoneReq'), phoneBad: t('phoneBad'), ok: t('consOk'), okNeed: t('consNeed'), out: t('logout') }, done: function (u) { user = u; claim(); }, leave: function () { sb.auth.signOut({ scope: 'local' }); } }); return Promise.resolve(); }
    return sb.rpc('pt_claim').then(function (r) {
      links = r.data || [];
      var saved = null; try { saved = localStorage.getItem('lp_link'); } catch (e) {}
      link = links.filter(function (l) { return l.id === saved; })[0] || links[0] || null;
      setRole('patient'); authOpen = false;
      if (wartet) { wartet = null; try { localStorage.removeItem('lp_wait'); } catch (e) {} if (link && !bk) view = 'appts'; }
      if (!link) { booting = false; if (view === 'chat') loadChats(); if (!/^(find|tprof|avatar|appts|chat|progress|ich)$/.test(view) && !(view === 'book' && bk && bk.pre)) view = 'find'; render(); deepOpen(); return; }
      sb.from('therapists_public').select('*').in('id', links.map(function (l) { return l.physio_id; })).then(function (q) { (q.data || []).forEach(function (x) { tinfo[x.id] = x; }); render(); });
      if (!sprachWahl() && link.lang && L[link.lang] && link.lang !== lang) { lang = link.lang; merkLang(); trItems(); render(); } else if (link.lang !== lang) sb.rpc('pt_set_lang', { l: lang }).then(function () {});
      return loadAll().then(function () {
        booting = false;
        if (location.hash === '#chat') { view = 'chat'; chatOpen = unread() || links.length === 1 ? link.id : null; if (chatOpen) markRead(); loadChats(); } else if (view === 'chat') loadChats();
        var qs = new URLSearchParams(location.search);
        if (qs.get('paid') === '1') { view = 'appts'; celebrate = { booked: true }; setTimeout(function () { sb.from('pt_appts').select('*').eq('link_id', link.id).gte('datum', today()).order('datum').order('zeit').then(function (q) { appts = q.data || appts; render(); }); }, 3000); }
        if (qs.get('paid') === '0') { view = 'appts'; setTimeout(function () { toast(t('paidNo')); }, 300); }
        if (qs.get('tip') && qs.get('tip') !== '0') { view = 'chat'; chatOpen = link.id; celebrate = { tip: qs.get('tip') }; setTimeout(function () { loadAll().then(render); }, 4000); }
        if (qs.get('tip') === '0') { view = 'chat'; chatOpen = link.id; }
        if (qs.get('paid') || qs.get('tip')) history.replaceState(null, '', location.pathname + location.hash);
        checkCall(); renderBg(); if (inChat()) scrollChat(); deepOpen();
        clearInterval(pollTimer);
        pollTimer = setInterval(function () { if (document.visibilityState === 'visible') refreshAll(); }, 10000);
        live(); autoPush(); refreshAll();
      });
    });
  }
  // Alles neu laden (neue Physio-Verbindung, Übungen, Nachrichten, Termine) – ohne Abmelden
  var hrBusy = false;
  function hardRefresh() {
    if (!user || hrBusy) return;
    hrBusy = true; toast(t('refreshing'));
    var b = document.querySelector('[data-a="refresh"]'); if (b) b.classList.add('rot');
    var done = function () { hrBusy = false; toast(t('refreshed')); };
    var p; try { p = claim(); } catch (e) { p = null; }
    if (p && p.then) p.then(done, function () { hrBusy = false; toast(t('errNet')); }); else done();
  }
  function linkIds(a) { return (a || []).map(function (l) { return l.id; }).sort().join(','); }
  function checkLinks() {
    if (!user || !sb || hrBusy || document.visibilityState !== 'visible') return;
    sb.rpc('pt_claim').then(function (r) { if (!r.error && linkIds(r.data) !== linkIds(links)) claim(); });
  }
  setInterval(checkLinks, 20000);
  (function () {
    var y0 = null, pulled = false;
    var x0 = 0, t0 = 0;
    function atTop(el) { if ((document.scrollingElement || document.documentElement).scrollTop > 0 || window.scrollY > 0) return false; for (; el && el !== document.body; el = el.parentElement) { if (el.scrollTop > 0) return false; } return true; }
    window.addEventListener('touchstart', function (e) { pulled = false; y0 = null; if (!standalone()) return; /* im Browser gibt es das eigene Herunterziehen */ if (e.touches.length !== 1 || !atTop(e.target) || (e.target.closest && e.target.closest('.ov,.sheet,input,textarea,select,.avgrid'))) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); }, { passive: true });
    window.addEventListener('touchmove', function (e) { if (y0 == null) return; var dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0); if (dy < -8 || dx > 40 || !atTop(e.target)) { y0 = null; pulled = false; return; } if (dy > 150) pulled = true; }, { passive: true });
    window.addEventListener('touchend', function () { if (pulled && user && !document.getElementById('instov')) hardRefresh(); y0 = null; pulled = false; }, { passive: true });
  })();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkLinks(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && link) { refreshAll(); if (liveCh && liveCh.state !== 'joined') live(); } });
  window.addEventListener('focus', function () { if (link) refreshAll(); });
  window.addEventListener('pageshow', function () { if (link) refreshAll(); });
  window.addEventListener('online', function () { if (link) { live(); refreshAll(); } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'pp-push' && link) kick(); });
  window.addEventListener('hashchange', function () { if (location.hash === '#chat' && link) openChat(link.id); });

  // ── Start ──
  if (!window.supabase) { app.innerHTML = '<div class="spin">Offline</div>'; return; }
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'lp-patient-auth', detectSessionInUrl: true } });
  try { if (localStorage.getItem('lp_nokeep') === '1' && !sessionStorage.getItem('lp_alive')) sb.auth.signOut({ scope: 'local' }); sessionStorage.setItem('lp_alive', '1'); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(function () {});
  sb.auth.onAuthStateChange(function (ev, session) {
    if (ev === 'PASSWORD_RECOVERY') { if (aBusy) return; authMode = 'reset'; booting = false; render(); return; }
    var u = session ? session.user : null;
    if (!u && ev !== 'SIGNED_OUT' && stored()) return; // Netz fehlt gerade: Anmeldung ist noch gespeichert → weiter versuchen (unten)
    if (ev === 'SIGNED_OUT' || !u) { if (user || ev === 'SIGNED_OUT') { view = 'home'; authOpen = (function () { try { return !!localStorage.getItem('lp_link'); } catch (x) { return false; } })(); if (authOpen) authMode = 'login'; }
      else if (booting) return; // erster Start ohne Konto: siehe sess() unten
      user = null; link = null; links = []; booting = false; clearInterval(pollTimer); try { if (liveCh) sb.removeChannel(liveCh); } catch (x) {} liveCh = null; otherUnread = 0; updateBadge(); render(); return; }
    if (!user || user.id !== u.id) {
      try { var la = localStorage.getItem('lp_av_u'); if (la && la !== u.id) { localStorage.removeItem('lp_av'); localStorage.removeItem('lp_avf'); } localStorage.setItem('lp_av_u', u.id); var um = u.user_metadata || {}; if (!localStorage.getItem('lp_av') && um.avatar) { localStorage.setItem('lp_av', um.avatar); localStorage.setItem('lp_avf', String(um.aframe || 0)); } } catch (x) {}
      user = u; if (authMode !== 'reset') { claim(); instAuto(); setTimeout(avSync, 1500); }
    }
  });
  function stored() { try { return /"refresh_token"\s*:\s*"[^"]/.test(localStorage.getItem('lp-patient-auth') || ''); } catch (e) { return false; } }
  var sTry = 0;
  ppAuth.init({ sb: function () { return sb; }, redirect: location.origin + '/app/', lang: function () { return lang; }, before: function () { setRole('patient'); try { localStorage.setItem('lp_nokeep', '0'); sessionStorage.setItem('lp_alive', '1'); } catch (e) {} }, fail: function (m) { if (!user && !authOpen) { authOpen = true; authMode = 'login'; render(); } setAuthMsg(m); } });
  if (ppAuth.link) {
    if (ppAuth.link.kind === 'reset') { authMode = 'reset'; booting = false; render(); }
    else if (!stored()) { setRole('patient'); authOpen = true; authMode = 'login'; authMsg = ppAuth.t(lang, ppAuth.link.kind === 'old' ? 'old' : 'oErr'); ppAuth.link = null; }
    else ppAuth.link = null;
  }
  (function sess() {
    var next = function () { if (user) return; if (!stored()) { booting = false; if (deepT && !role()) setRole('patient'); if (/[?&]konto=1/.test(location.search)) { setRole('patient'); authOpen = true; authMode = 'signup'; } else if (authOpen) authMode = 'login'; var dg = !user && role() === 'patient' && authMode !== 'reset' && deepT; render(); if (dg) deepOpen(); return; } setTimeout(sess, Math.min(1000 * Math.pow(1.6, sTry++), 15000)); };
    sb.auth.getSession().then(function (r) { if (r.data && r.data.session) { if (!user) { user = r.data.session.user; if (authMode !== 'reset') { claim(); instAuto(); setTimeout(avSync, 1500); } } } else next(); }, next);
  })();
  // QR-Code einer Physio gescannt: zeigen, bei wem man sich registriert
  if (deepT) sb.from('therapists_public').select('id, name, title, photo_url, city').eq('id', deepT).maybeSingle().then(function (q) { if (q && q.data) { qrInfo = q.data; if (!user) render(); } });
})();
