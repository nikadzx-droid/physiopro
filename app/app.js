// PhysioPro – Patienten-App
(function () {
  'use strict';
  var SUPABASE_URL = 'https://unqodusmfnioetpcexab.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_RFxVfL9WzzbMAZgmI15FZw_7rrAI1B8';
  var L = window.LP_I18N;
  var LANGS = ['de', 'en', 'es', 'uk', 'ru', 'tr', 'pl'];

  var app = document.getElementById('app');
  var sb = null, user = null, link = null, items = [], note = '', logs = [], msgs = [], appts = [];
  var VIDEO_BASE = 'https://meet.ffmuc.net/';
  var bk = null, incoming = null, seenCall = {};
  var view = 'home', exId = null, pain = null, celebrate = null, sheet = false, authMode = 'login', authMsg = '', authOk = false;
  var toastTimer = null, pollTimer = null, booting = true;

  // ── Hilfen ──
  function pickLang() {
    var saved = null; try { saved = localStorage.getItem('lp_lang'); } catch (e) {}
    if (saved && L[saved]) return saved;
    return 'de';
  }
  var lang = pickLang();
  function t(k) { return (L[lang] && L[lang][k] !== undefined) ? L[lang][k] : L.de[k]; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today() { return dkey(new Date()); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return dkey(d); }
  function doneToday(id) { var d = today(); return logs.some(function (l) { return l.day === d && l.item_id === id; }); }
  function icon(name, size) {
    var s = size || 24, p = {
      check: '<path d="M5 12l5 5 9-10"/>',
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
      plus: '<path d="M12 5v14M5 12h14"/>'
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
    var n = 0, start = days[today()] ? 0 : -1;
    for (var i = start; i > -400; i--) { if (days[addDays(i)]) n++; else break; }
    return n;
  }
  function loadAll() {
    return Promise.all([
      sb.from('pt_plans').select('items, note').eq('link_id', link.id).maybeSingle(),
      sb.from('pt_logs').select('day, item_id, pain').eq('link_id', link.id).gte('day', addDays(-90)).order('day'),
      sb.from('pt_messages').select('id, from_physio, body, created_at, read_at').eq('link_id', link.id).order('created_at').limit(300),
      sb.from('pt_appts').select('*').eq('link_id', link.id).gte('datum', today()).order('datum').order('zeit')
    ]).then(function (r) {
      appts = (r[3] && r[3].data) || [];
      items = (r[0].data && Array.isArray(r[0].data.items)) ? r[0].data.items : [];
      note = (r[0].data && r[0].data.note) || '';
      logs = r[1].data || [];
      msgs = r[2].data || [];
    });
  }
  function loadMsgs() {
    if (!link) return Promise.resolve();
    return sb.from('pt_messages').select('id, from_physio, body, created_at, read_at').eq('link_id', link.id).order('created_at').limit(300)
      .then(function (r) { if (r.data) { var changed = r.data.length !== msgs.length; msgs = r.data; checkCall(); if (changed) { if (view === 'chat') markRead(); render(); } } });
  }
  function checkCall() {
    var c = msgs.filter(function (m) { return m.from_physio && /^📹/.test(m.body || '') && Date.now() - new Date(m.created_at).getTime() < 90000 && !seenCall[m.id]; }).pop();
    if (c) { seenCall[c.id] = 1; var u = (String(c.body).match(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9-]+/) || [''])[0]; if (u) { incoming = { url: u }; render(); try { navigator.vibrate && navigator.vibrate([600, 200, 600, 200, 600]); } catch (e) {} } }
  }
  function unread() { return msgs.filter(function (m) { return m.from_physio && !m.read_at; }).length; }
  function markRead() {
    var ids = msgs.filter(function (m) { return m.from_physio && !m.read_at; }).map(function (m) { return m.id; });
    if (!ids.length) return;
    var now = new Date().toISOString();
    msgs.forEach(function (m) { if (ids.indexOf(m.id) >= 0) m.read_at = now; });
    sb.from('pt_messages').update({ read_at: now }).in('id', ids).then(function () {});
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
    if (after === items.length && before < items.length) celebrate = { all: true, pain: painVal };
    else if (fromDetail) celebrate = { all: false, pain: painVal };
    else { var ts = t('toasts'); toast(ts[Math.max(0, after - 1) % ts.length] + ' ' + after + ' ' + t('of') + ' ' + items.length); }
    render();
  }
  function undo(id) {
    var d = today();
    logs = logs.filter(function (l) { return !(l.day === d && l.item_id === id); });
    sb.from('pt_logs').delete().eq('link_id', link.id).eq('day', d).eq('item_id', id).then(function () {});
    render();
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
  function scrollChat() { setTimeout(function () { window.scrollTo(0, document.body.scrollHeight); }, 30); }

  function urlB64(b) { var p = '='.repeat((4 - b.length % 4) % 4); var s = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone; }
  function enablePush() {
    var out = document.getElementById('pmsg');
    function say(k, ok) { if (out) { out.textContent = t(k); out.className = 'msg' + (ok ? ' ok' : ''); } }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) { say(isIos() && !standalone() ? 'notifIos' : 'notifFail'); return; }
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { say('notifDenied'); return; }
      return navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return sb.functions.invoke('push', { method: 'GET' }).then(function (r) {
          var key = r.data && r.data.publicKey; if (!key) throw new Error('no key');
          return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(key) }); });
        }).then(function (sub) {
          var j = sub.toJSON();
          return sb.from('push_subs').upsert({ endpoint: j.endpoint, user_id: user.id, sub: j }, { onConflict: 'endpoint' });
        }).then(function (r) { if (r && r.error) throw r.error; say('notifOn', true); });
      });
    }).catch(function () { say('notifFail'); });
  }

  // ── Ansichten ──
  function linkify(h) { return h.replace(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9\-]+/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener" style="color:inherit;font-weight:800;text-decoration:underline">' + esc(t('joinVideo')) + '</a>'; }); }
  function roomFor() { return 'PhysioPro-' + String(link.id).replace(/-/g, '').slice(0, 20); }
  function startVideo() {
    var url = VIDEO_BASE + roomFor();
    window.open(url, '_blank', 'noopener');
    sb.from('pt_messages').insert({ link_id: link.id, from_physio: false, body: '📹 ' + t('videoCall') + ': ' + url }).select('id').single().then(function (r) {
      if (r.data) sb.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
      loadMsgs();
    });
  }
  function dayLabel(d, long) {
    var x = new Date(d + 'T12:00:00');
    var r; try { r = x.toLocaleDateString(lang, long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { r = d; } return r.charAt(0).toUpperCase() + r.slice(1);
  }
  function ics(a) {
    var s = a.datum.replace(/-/g, '') + 'T' + a.zeit.replace(':', '') + '00';
    var e = new Date(a.datum + 'T' + a.zeit + ':00'); e.setMinutes(e.getMinutes() + (a.dauer || 30));
    var p2 = function (n) { return ('0' + n).slice(-2); };
    var en = e.getFullYear() + p2(e.getMonth() + 1) + p2(e.getDate()) + 'T' + p2(e.getHours()) + p2(e.getMinutes()) + '00';
    var loc = a.room ? VIDEO_BASE + a.room : a.hausbesuch ? t('homeVisit') : 'Physiostudio, Theaterplatz 4, 47798 Krefeld';
    var txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PhysioPro//DE', 'BEGIN:VEVENT', 'UID:pp-' + a.id + '@physiopro.website',
      'DTSTART;TZID=Europe/Berlin:' + s, 'DTEND;TZID=Europe/Berlin:' + en, 'SUMMARY:Physiotherapie – ' + (a.art || ''), 'LOCATION:' + loc,
      'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Physiotherapie', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var url = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' }));
    var el = document.createElement('a'); el.href = url; el.download = 'Termin-' + a.datum + '.ics'; document.body.appendChild(el); el.click(); el.remove();
  }
  function apptsView() {
    var h = '<div class="wrap"><div class="top"><h1 style="flex:1">' + esc(t('apptsT')) + '</h1></div>' +
      '<button class="btn" data-a="book">' + icon('plus', 22) + esc(t('book')) + '</button><h2>' + esc(t('upcoming')) + '</h2>';
    if (!appts.length) return h + '<div class="card empty">' + icon('cal', 36) + '<p style="margin-top:10px">' + esc(t('noAppts')) + '</p></div></div>';
    h += '<div style="display:flex;flex-direction:column;gap:12px">' + appts.map(function (a) {
      var place = a.video ? t('online') : a.hausbesuch ? t('homeVisit') : t('practiceAddr');
      return '<div class="card" style="display:flex;flex-direction:column;gap:10px;padding:16px">' +
        '<div style="display:flex;gap:14px;align-items:center"><div style="background:var(--gl);color:var(--g);border-radius:14px;padding:8px 10px;text-align:center;min-width:64px"><b style="font-size:1.3rem;display:block">' + esc(a.zeit) + '</b><span style="font-size:.75rem;font-weight:800">' + esc(a.dauer) + ' min</span></div>' +
        '<div style="min-width:0"><b style="font-size:1.05rem">' + esc(dayLabel(a.datum, true)) + '</b><div class="mu" style="font-weight:700">' + esc(a.art || '') + '</div>' +
        '<div class="mu" style="font-size:.85rem;display:flex;gap:4px;align-items:center">' + icon(a.video ? 'video' : 'pin', 14) + esc(place) + '</div></div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (a.room ? '<a class="btn" style="height:46px;flex:1;text-decoration:none" target="_blank" rel="noopener" href="' + esc(VIDEO_BASE + a.room) + '">' + icon('video', 20) + esc(t('joinVideo')) + '</a>' : '') +
        '<button class="btn ghost" style="height:46px;flex:1" data-a="ics" data-id="' + esc(a.id) + '">' + icon('cal', 20) + esc(t('addCal')) + '</button></div></div>';
    }).join('') + '</div></div>';
    return h;
  }
  function chipStyle(on) { return 'border:none;border-radius:14px;padding:10px 14px;font-weight:800;font-size:.95rem;background:' + (on ? 'var(--g)' : '#fff') + ';color:' + (on ? '#fff' : 'var(--ink)') + ';box-shadow:var(--sh);min-height:44px'; }
  function bookView() {
    var h = '<div class="wrap"><div class="top"><button class="icon-btn" data-a="nav" data-v="appts" aria-label="' + esc(t('back')) + '">' + icon('back', 22) + '</button><h1 style="font-size:1.3rem;flex:1">' + esc(t('book')) + '</h1></div>';
    if (!bk.arten) return h + '<p class="mu" style="font-weight:700">' + esc(t('loadingT')) + '</p></div>';
    h += '<h2>' + esc(t('chooseService')) + '</h2><div style="display:flex;flex-wrap:wrap;gap:8px">' + Object.keys(bk.arten).map(function (k, i) {
      return '<button data-a="bart" data-n="' + i + '" style="' + chipStyle(bk.art === k) + '">' + esc(k) + ' · ' + bk.arten[k] + ' min</button>';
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
            if (!video) h += '<label style="display:flex;gap:10px;align-items:center;font-weight:800;min-height:44px"><input type="checkbox" id="bhaus"' + (bk.haus ? ' checked' : '') + ' data-a="bhaus" style="width:22px;height:22px;accent-color:var(--g)">' + esc(t('homeVisit')) + '</label>' +
              (bk.haus ? '<label class="field">' + esc(t('address')) + '<input id="badr" value="' + esc(bk.adr || '') + '" placeholder="Musterstr. 1, 47798 Krefeld"></label>' : '');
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
    sb.functions.invoke('buchung', { body: { action: 'slots', art: bk.art } }).then(function (r) {
      bk.slots = (r.data && r.data.slots) || {}; var d = Object.keys(bk.slots).sort(); bk.day = d[0] || null; render();
    });
  }
  function openBooking() {
    bk = { arten: null, art: null, slots: null, day: null, time: null, haus: false, adr: '', note: '', err: '', busy: false };
    view = 'book'; render(); window.scrollTo(0, 0);
    sb.functions.invoke('buchung', { body: { action: 'slots' } }).then(function (r) { bk.arten = (r.data && r.data.arten) || {}; render(); });
  }
  function confirmBooking() {
    var adr = document.getElementById('badr'), nt = document.getElementById('bnote');
    if (adr) bk.adr = adr.value; if (nt) bk.note = nt.value;
    bk.busy = true; bk.err = ''; render();
    sb.functions.invoke('buchung', { body: { action: 'book', link_id: link.id, art: bk.art, datum: bk.day, zeit: bk.time, hausbesuch: !!bk.haus, adresse: bk.adr, notiz: bk.note } }).then(function (r) {
      var err = (r.data && r.data.error) || (r.error && (r.error.context && r.error.context.status === 409 ? t('noSlots') : t('bookErr')));
      if (err || !(r.data && r.data.ok)) {
        var p = r.error && r.error.context && r.error.context.json ? r.error.context.json() : Promise.resolve(null);
        return p.then(function (j) { bk.busy = false; bk.err = (j && j.error) || err || t('bookErr'); render(); }, function () { bk.busy = false; bk.err = err || t('bookErr'); render(); });
      }
      return sb.from('pt_appts').select('*').eq('link_id', link.id).gte('datum', today()).order('datum').order('zeit').then(function (q) {
        appts = q.data || appts; bk = null; view = 'appts'; celebrate = { booked: true }; render(); window.scrollTo(0, 0);
      });
    });
  }

  function navHtml() {
    var u = unread();
    function b(v, ic, label) { return '<button type="button" data-a="nav" data-v="' + v + '" class="' + (view === v || (v === 'home' && view === 'ex') || (v === 'appts' && view === 'book') ? 'on' : '') + '">' + icon(ic) + esc(label) + (v === 'chat' && u ? '<span class="dot">' + u + '</span>' : '') + '</button>'; }
    return '<nav class="nav" aria-label="Navigation"><div>' + b('home', 'home', t('navToday')) + b('appts', 'cal', t('navAppts')) + b('progress', 'chart', t('navProgress')) + b('chat', 'chat', t('navChat')) + '</div></nav>';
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
        '<label class="field">' + esc(t('password')) + '<input id="pw" type="password" autocomplete="current-password"></label>' +
        '<div class="msg' + (authOk ? ' ok' : '') + '">' + esc(authMsg) + '</div>' +
        '<button class="btn" data-a="login">' + esc(t('login')) + '</button>' +
        '<button class="btn ghost" data-a="signup">' + esc(t('signup')) + '</button>' +
        '<button class="btn link" data-a="forgot">' + esc(t('forgot')) + '</button>';
    return '<div class="wrap" style="padding-top:calc(48px + env(safe-area-inset-top))">' +
      '<div class="logo">' + '<span style="color:#fff">' + icon('pulse', 32) + '</span></div>' +
      '<div><h1>' + esc(title) + '</h1><p class="mu" style="font-weight:700;margin-top:4px">' + esc(t('authSub')) + '</p></div>' +
      form + langSelect('lsel') + '</div>';
  }
  function nolinkView() {
    return '<div class="wrap" style="padding-top:calc(48px + env(safe-area-inset-top))"><div class="logo"><span style="color:#fff">' + icon('pulse', 32) + '</span></div>' +
      '<h1>' + esc(t('nolinkT')) + '</h1><p class="mu" style="font-size:1.05rem;line-height:1.5">' + esc(t('nolinkB')) + '</p>' +
      '<p style="font-weight:800">' + esc(user && user.email) + '</p>' +
      '<button class="btn" data-a="retry">' + esc(t('retry')) + '</button><button class="btn ghost" data-a="logout">' + esc(t('logout')) + '</button>' + langSelect('lsel') + '</div>';
  }
  function first() { return String(link.patient_name || '').split(' ')[0]; }
  function homeView() {
    var n = items.filter(function (x) { return doneToday(x.id); }).length, s = streak();
    var pct = items.length ? Math.round(n / items.length * 100) : 0;
    var h = '<div class="wrap"><div class="top"><div class="av">' + esc(first().charAt(0).toUpperCase()) + '</div>' +
      '<div style="flex:1;min-width:0"><h1>' + esc(t('hello')) + ', ' + esc(first()) + '</h1></div>' +
      (s ? '<div class="pill">' + icon('flame', 18) + s + '</div>' : '') +
      '<button class="icon-btn" data-a="sheet" aria-label="' + esc(t('settings')) + '">' + icon('gear', 22) + '</button></div>';
    if (!items.length) return h + '<div class="card empty">' + icon('dumb', 36) + '<p style="margin-top:10px">' + esc(t('emptyPlan')) + '</p></div></div>';
    h += '<div class="card" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2>' + esc(t('todayEx')) + '</h2>' +
      '<b style="color:var(--g)">' + n + ' ' + esc(t('of')) + ' ' + items.length + '</b></div><div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<span class="mu" style="font-size:.88rem;font-weight:700">' + esc(t('allBonus')) + '</span></div>';
    if (note) h += '<div class="note"><b>' + esc(t('noteFrom')) + ':</b> ' + esc(note) + '</div>';
    h += '<div style="display:flex;flex-direction:column;gap:12px">' + items.map(function (x) {
      var on = doneToday(x.id);
      return '<div class="ex"><button class="ph" data-a="open" data-id="' + esc(x.id) + '" aria-label="' + esc(x.name) + '">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="">' : icon('dumb', 28)) + '</button>' +
        '<button class="tx" data-a="open" data-id="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><span>' + esc(x.sets || '') + '</span></button>' +
        '<button class="chk' + (on ? ' on' : '') + '" data-a="' + (on ? 'undo' : 'done') + '" data-id="' + esc(x.id) + '" aria-label="' + esc(on ? t('undo') : t('markDone')) + '">' + (on ? icon('check', 24) : '') + '</button></div>';
    }).join('') + '</div></div>';
    return h;
  }
  function exView() {
    var x = items.filter(function (i) { return i.id === exId; })[0];
    if (!x) { view = 'home'; return homeView(); }
    var on = doneToday(x.id);
    var h = '<div class="wrap"><div class="top"><button class="icon-btn" data-a="nav" data-v="home" aria-label="' + esc(t('back')) + '">' + icon('back', 22) + '</button><h1 style="font-size:1.3rem;flex:1">' + esc(x.name) + '</h1></div>' +
      '<div class="photo">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="' + esc(x.name) + '">' : icon('dumb', 48)) + '</div>' +
      (x.sets ? '<div class="chips"><span>' + esc(x.sets) + '</span></div>' : '') +
      (x.desc ? '<div class="card"><h2 style="margin-bottom:6px">' + esc(t('how')) + '</h2><p class="desc">' + esc(x.desc) + '</p></div>' : '') +
      '<div style="display:flex;flex-direction:column;gap:8px"><h2>' + esc(t('painQ')) + ' <span class="mu">(0–10)</span></h2><div class="pain">';
    for (var i = 0; i <= 10; i++) {
      var sel = pain === i, base = i <= 3 ? '#E6ECF5' : i <= 6 ? '#FFE8D1' : '#FBE0DD', strong = i <= 3 ? '#1D3A6B' : i <= 6 ? '#B45309' : '#B42318';
      h += '<button data-a="pain" data-n="' + i + '" aria-pressed="' + sel + '" style="background:' + (sel ? strong : base) + ';color:' + (sel ? '#fff' : '#0F1B2D') + '">' + i + '</button>';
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
      var c = v >= 6 ? '#F28C28' : v >= 4 ? '#F5B971' : '#2B5FB4';
      return '<div><span>' + v + '</span><em style="height:' + Math.max(6, v * 9) + 'px;background:' + c + '"></em>' + esc(t('week')) + (i + 1) + '</div>';
    }).join('') + '</div>' : '<p class="mu" style="font-weight:700">' + esc(t('noPain')) + '</p>';
    var total = logs.length;
    var bd = [[total >= 1, 'b1'], [s >= 3, 'b2'], [s >= 7, 'b3'], [total >= 50, 'b4']];
    return '<div class="wrap"><h1>' + esc(t('progress')) + '</h1>' +
      '<div class="streak"><div class="top"><div class="av" style="background:#F28C28;color:#0F1B2D">' + icon('flame', 24) + '</div><div><div style="font-size:1.4rem;font-weight:900">' + s + ' ' + esc(t('streak')) + '</div><div style="color:#B7C3D6;font-size:.88rem">' + esc(t('streakSub')) + '</div></div></div>' +
      '<div class="week">' + week + '</div></div>' +
      '<div class="stats"><div class="card"><b>' + active + '/14</b><span>' + esc(t('activeDays')) + '</span></div><div class="card"><b>' + total + '</b><span>' + esc(t('exDone')) + '</span></div></div>' +
      '<div class="card" style="display:flex;flex-direction:column;gap:10px"><h2>' + esc(t('painTrend')) + '</h2>' + bars + '</div>' +
      '<h2>' + esc(t('badges')) + '</h2><div class="badges">' + bd.map(function (b) {
        return '<div class="' + (b[0] ? '' : 'off') + '"><i style="background:' + (b[0] ? '#FFE8D1' : '#E1E6EE') + ';color:' + (b[0] ? '#8A4A0B' : '#5B6676') + '">' + icon('medal', 22) + '</i>' + esc(t(b[1])) + '</div>';
      }).join('') + '</div></div>';
  }
  function chatView() {
    var h = '<div class="wrap"><div class="top"><div class="av">' + icon('pulse', 22) + '</div><h1 style="font-size:1.3rem;flex:1">' + esc(t('chat')) + '</h1><button class="icon-btn" data-a="video" aria-label="' + esc(t('videoCall')) + '" style="width:auto;padding:0 14px;border-radius:22px;gap:6px;font-weight:800;color:var(--g)">' + icon('video', 20) + esc(t('videoCall')) + '</button></div><div class="chatwrap">';
    if (!msgs.length) h += '<p class="empty">' + esc(t('chatEmpty')) + '</p>';
    h += msgs.map(function (m) {
      var tm = new Date(m.created_at); var lbl = tm.toLocaleDateString(lang, { day: '2-digit', month: '2-digit' }) + ' ' + ('0' + tm.getHours()).slice(-2) + ':' + ('0' + tm.getMinutes()).slice(-2);
      return '<div class="bub ' + (m.from_physio ? 'them' : 'me') + '">' + linkify(esc(m.body)) + '<small>' + esc(lbl) + '</small></div>';
    }).join('');
    h += '</div></div><div class="compose"><div><label for="cmsg" class="sr">' + esc(t('chatPh')) + '</label><textarea id="cmsg" rows="1" maxlength="2000" placeholder="' + esc(t('chatPh')) + '"></textarea>' +
      '<button data-a="send" aria-label="' + esc(t('send')) + '">' + icon('send', 20) + '</button></div></div>';
    return h;
  }
  function overlays() {
    var h = '';
    if (celebrate) {
      var conf = ''; var cols = ['#2B5FB4', '#F28C28', '#A9C4F5', '#F5B971', '#1D3A6B'];
      for (var i = 0; i < 24; i++) conf += '<span class="conf" style="left:' + (4 + i * 4) + '%;background:' + cols[i % 5] + ';animation-delay:' + (i % 6) * 0.08 + 's"></span>';
      var high = celebrate.pain != null && celebrate.pain >= 7;
      h += '<div class="ov"><div class="cel">' + conf + '<div class="big" style="color:#fff">' + icon('check', 54) + '</div><h2>' + esc(celebrate.booked ? t('booked') : t('great')) + '</h2>' +
        '<p class="mu" style="font-size:1.02rem">' + esc(celebrate.booked ? t('bookedSub') : celebrate.all ? t('allDone') : t('oneDone')) + '</p>' +
        (high ? '<p style="font-weight:700;color:#B42318">' + esc(t('painHigh')) + '</p><button class="btn ghost" data-a="tochat">' + esc(t('writePhysio')) + '</button>' : '') +
        '<button class="btn" data-a="closecel">' + esc(t('cont')) + '</button></div></div>';
    }
    if (incoming) {
      h += '<div class="ov"><div class="cel"><div class="big" style="color:#fff;animation:pop 1s infinite">' + icon('video', 48) + '</div><h2>' + esc(t('incoming')) + '</h2><p class="mu">' + esc(t('incomingSub')) + '</p>' +
        '<a class="btn" style="text-decoration:none" target="_blank" rel="noopener" data-a="acceptcall" href="' + esc(incoming.url) + '">' + esc(t('accept')) + '</a><button class="btn ghost" data-a="declinecall">' + esc(t('decline')) + '</button></div></div>';
    }
    if (sheet) {
      h += '<div class="ov" data-a="closesheet"><div class="sheet" data-stop="1"><h2>' + esc(t('settings')) + '</h2>' + langSelect('lsel2') +
        '<button class="btn" data-a="push">' + esc(t('notif')) + '</button><div id="pmsg" class="msg"></div>' +
        '<button class="btn ghost" data-a="logout">' + esc(t('logout')) + '</button><button class="btn link" data-a="closesheet">' + esc(t('close')) + '</button></div></div>';
    }
    return h;
  }
  function render() {
    document.documentElement.lang = lang;
    if (booting) return;
    if (!user) { app.innerHTML = authView(); return; }
    if (!link) { app.innerHTML = nolinkView(); return; }
    var keepDraft = document.getElementById('cmsg'); var draft = keepDraft ? keepDraft.value : '';
    var body = view === 'progress' ? progressView() : view === 'chat' ? chatView() : view === 'ex' ? exView() : view === 'appts' ? apptsView() : view === 'book' && bk ? bookView() : homeView();
    app.innerHTML = body + navHtml() + overlays();
    var ta = document.getElementById('cmsg'); if (ta && draft) ta.value = draft;
  }

  // ── Ereignisse ──
  app.addEventListener('change', function (e) {
    if (e.target && e.target.getAttribute('data-a') === 'lang') {
      lang = e.target.value; try { localStorage.setItem('lp_lang', lang); } catch (x) {}
      if (link) sb.rpc('pt_set_lang', { l: lang }).then(function () {});
      render();
    }
  });
  app.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var a = el.getAttribute('data-a'), id = el.getAttribute('data-id');
    if (a === 'closesheet' && e.target.closest('[data-stop]') && el.classList.contains('ov')) return;
    if (a === 'lang') return;
    if (a === 'nav') { view = el.getAttribute('data-v'); pain = null; if (view === 'chat') { markRead(); render(); scrollChat(); return; } render(); window.scrollTo(0, 0); }
    else if (a === 'open') { exId = id; pain = null; view = 'ex'; render(); window.scrollTo(0, 0); }
    else if (a === 'done') setDone(id, null, false);
    else if (a === 'undo') undo(id);
    else if (a === 'finish') setDone(id, pain, true);
    else if (a === 'pain') { pain = parseInt(el.getAttribute('data-n'), 10); render(); }
    else if (a === 'closecel') { celebrate = null; if (view === 'ex') view = 'home'; render(); window.scrollTo(0, 0); }
    else if (a === 'tochat') { celebrate = null; view = 'chat'; markRead(); render(); scrollChat(); }
    else if (a === 'send') sendMsg();
    else if (a === 'video') startVideo();
    else if (a === 'acceptcall' || a === 'declinecall') { incoming = null; setTimeout(render, 50); }
    else if (a === 'book') openBooking();
    else if (a === 'bart') { bk.art = Object.keys(bk.arten)[parseInt(el.getAttribute('data-n'), 10)]; bk.haus = false; loadSlots(); }
    else if (a === 'bday') { bk.day = el.getAttribute('data-d'); bk.time = null; render(); }
    else if (a === 'btime') { bk.time = el.getAttribute('data-z'); render(); }
    else if (a === 'bhaus') { var ad = document.getElementById('badr'); if (ad) bk.adr = ad.value; bk.haus = el.checked; render(); }
    else if (a === 'bconfirm') confirmBooking();
    else if (a === 'ics') { var ap = appts.filter(function (x) { return String(x.id) === id; })[0]; if (ap) ics(ap); }
    else if (a === 'sheet') { sheet = true; render(); }
    else if (a === 'closesheet') { sheet = false; render(); }
    else if (a === 'push') enablePush();
    else if (a === 'logout') { sheet = false; sb.auth.signOut(); }
    else if (a === 'retry') claim();
    else if (a === 'login' || a === 'signup' || a === 'forgot' || a === 'savepw') authAction(a);
  });

  function setAuthMsg(m, ok) { authMsg = m; authOk = !!ok; var el = document.querySelector('.msg'); if (el) { el.textContent = m; el.className = 'msg' + (ok ? ' ok' : ''); } }
  function authAction(a) {
    var em = (document.getElementById('em') || {}).value, pw = (document.getElementById('pw') || {}).value;
    em = (em || '').trim();
    if (a === 'savepw') {
      if (!pw || pw.length < 8) { setAuthMsg(t('required')); return; }
      sb.auth.updateUser({ password: pw }).then(function (r) { if (r.error) setAuthMsg(r.error.message); else { authMode = 'login'; setAuthMsg(t('pwSaved'), true); sb.auth.getUser().then(function (g) { user = g.data && g.data.user; if (user) claim(); }); } });
      return;
    }
    if (a === 'forgot') {
      if (!em) { setAuthMsg(t('required')); return; }
      sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + '/app/' }).then(function () { setAuthMsg(t('resetSent'), true); });
      return;
    }
    if (!em || !pw || pw.length < 8) { setAuthMsg(t('required')); return; }
    if (a === 'login') {
      sb.auth.signInWithPassword({ email: em, password: pw }).then(function (r) { if (r.error) setAuthMsg(t('loginFail')); });
    } else {
      sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.origin + '/app/' } }).then(function (r) {
        if (r.error) setAuthMsg(r.error.message); else if (!r.data.session) setAuthMsg(t('checkMail'), true);
      });
    }
  }
  function claim() {
    return sb.rpc('pt_claim').then(function (r) {
      var list = r.data || [];
      link = list[0] || null;
      if (!link) { booting = false; render(); return; }
      if (link.lang !== lang) sb.rpc('pt_set_lang', { l: lang }).then(function () {});
      return loadAll().then(function () {
        booting = false;
        if (location.hash === '#chat') { view = 'chat'; markRead(); }
        checkCall(); render(); if (view === 'chat') scrollChat();
        clearInterval(pollTimer);
        pollTimer = setInterval(function () { if (document.visibilityState === 'visible') loadMsgs(); }, 8000);
      });
    });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && link) loadMsgs(); });
  window.addEventListener('hashchange', function () { if (location.hash === '#chat' && link) { view = 'chat'; markRead(); render(); scrollChat(); } });

  // ── Start ──
  if (!window.supabase) { app.innerHTML = '<div class="spin">Offline</div>'; return; }
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'lp-patient-auth', detectSessionInUrl: true } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(function () {});
  sb.auth.onAuthStateChange(function (ev, session) {
    if (ev === 'PASSWORD_RECOVERY') { user = null; authMode = 'reset'; booting = false; render(); return; }
    var u = session ? session.user : null;
    if (ev === 'SIGNED_OUT' || !u) { user = null; link = null; booting = false; clearInterval(pollTimer); render(); return; }
    if (!user || user.id !== u.id) { user = u; if (authMode !== 'reset') claim(); }
  });
  sb.auth.getSession().then(function (r) { if (!r.data || !r.data.session) { booting = false; render(); } });
})();
