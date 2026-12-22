// PhysioPro – Chat-Blase für Physios: alle Patienten-Chats an einem Ort
(function () {
  var VIDEO = 'https://meet.ffmuc.net/';
  function sb() { return window.PhysioSB || null; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function linkify(h) { return h.replace(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9\-]+/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">Videoanruf beitreten</a>'; }); }
  function when(ts) {
    var d = new Date(ts), n = new Date(), hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    if (d.toDateString() === n.toDateString()) return hm;
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + (arguments[1] ? ' ' + hm : '');
  }
  function initials(n) { return String(n || '?').trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  var ICON = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';

  var css = document.createElement('style');
  css.textContent =
    '#ppc-bub{position:fixed;right:22px;bottom:22px;z-index:9000;width:60px;height:60px;border-radius:50%;border:0;background:#1B2230;color:#fff;display:none;align-items:center;justify-content:center;box-shadow:0 10px 26px rgba(11,37,69,.35);cursor:pointer;transition:transform .15s}' +
    '#ppc-bub:hover{transform:scale(1.06)}#ppc-bub.on{display:flex}' +
    'body:has(#main-dropdown.show) #ppc-bub,body:has(.modal-overlay.show) #ppc-bub,body:has(#ppw.show) #ppc-bub{display:none!important}' +
    '#ppc-bub .n{position:absolute;top:-3px;right:-3px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#E5484D;color:#fff;font:800 12px/22px Plus Jakarta Sans,system-ui,sans-serif;border:2px solid #fff;display:none}' +
    '#ppc{position:fixed;right:22px;bottom:94px;z-index:9001;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 130px));background:var(--white,#fff);color:var(--text,#2459E6);border-radius:22px;box-shadow:0 20px 50px rgba(11,37,69,.3);display:none;flex-direction:column;overflow:hidden;font-family:Plus Jakarta Sans,system-ui,sans-serif;border:1px solid var(--border,#e2e8f0)}' +
    '#ppc.show{display:flex}' +
    '#ppc .hd{display:flex;align-items:center;gap:10px;padding:14px 16px;background:#1B2230;color:#fff}' +
    '#ppc .hd b{flex:1;font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#ppc .hd button{background:rgba(255,255,255,.14);border:0;color:#fff;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:1rem;display:flex;align-items:center;justify-content:center}' +
    '#ppc .ls{flex:1;overflow:auto}' +
    '#ppc .it{display:flex;gap:12px;align-items:center;width:100%;padding:12px 16px;border:0;border-bottom:1px solid var(--border,#eef2f7);background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}' +
    '#ppc .it:hover{background:rgba(19,49,92,.06)}' +
    '#ppc .av{width:42px;height:42px;border-radius:50%;background:#E6EEFF;color:#1B2230;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none}' +
    '#ppc .tx{flex:1;min-width:0}#ppc .tx b{display:block;font-size:.98rem}#ppc .tx b .anf{font-style:normal;font-size:.68rem;font-weight:800;background:#FFF1D6;color:#8A5A00;border-radius:999px;padding:1px 7px;margin-left:4px;vertical-align:1px}' +
    '#ppc .tx small{display:block;color:var(--text-muted,#64748b);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.85rem}' +
    '#ppc .mt{text-align:right;font-size:.75rem;color:var(--text-muted,#64748b);flex:none}' +
    '#ppc .mt i{display:block;margin:4px 0 0 auto;font-style:normal;background:#E5484D;color:#fff;border-radius:10px;min-width:20px;height:20px;line-height:20px;text-align:center;font-weight:800;padding:0 6px;width:max-content}' +
    '#ppc .it.unr b{font-weight:900}#ppc .it.unr small{color:inherit;font-weight:700}' +
    '#ppc .em{padding:30px 22px;text-align:center;color:var(--text-muted,#64748b);line-height:1.5}' +
    '#ppc .ms{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px;background:var(--bg,#F3F6FD)}' +
    '#ppc .b{max-width:80%;padding:9px 12px;border-radius:16px;font-size:.95rem;line-height:1.4;word-wrap:break-word;white-space:pre-wrap}' +
    '#ppc .b.me{align-self:flex-end;background:#1B2230;color:#fff;border-bottom-right-radius:5px}' +
    '#ppc .b.th{align-self:flex-start;background:var(--white,#fff);border:1px solid var(--border,#e2e8f0);border-bottom-left-radius:5px}' +
    '#ppc .b a{color:inherit;font-weight:800}#ppc .b small{display:block;opacity:.65;font-size:.7rem;margin-top:3px}' +
    '#ppc .in{display:flex;gap:8px;padding:10px;border-top:1px solid var(--border,#e2e8f0)}' +
    '#ppc .in textarea{flex:1;resize:none;height:42px;padding:10px 12px;border:1px solid var(--border,#cbd5e1);border-radius:14px;font:inherit;background:var(--white,#fff);color:inherit}' +
    '#ppc .in .att{width:44px;display:flex;align-items:center;justify-content:center;border:1px solid var(--border,#cbd5e1);border-radius:14px;cursor:pointer;font-size:1.15rem}' +
    '#ppc .b.stk{background:none!important;border:0!important;padding:0;color:var(--text,#2459E6)!important}#ppc .b.stk small{text-align:center}' +
    '#ppc .in button.att{background:none;color:inherit;border:1px solid var(--border,#cbd5e1);font-size:1.2rem}' +
    '#ppc .in button{width:44px;border:0;border-radius:14px;background:#1B2230;color:#fff;cursor:pointer;font-size:1.1rem}' +
    '@media(max-width:760px){#ppc-bub{right:14px;bottom:calc(84px + env(safe-area-inset-bottom));width:54px;height:54px}' +
    '#ppc{right:0;left:0;bottom:0;top:0;width:auto;height:auto;border-radius:0;z-index:99990;border:0}}';
  document.head.appendChild(css);

  var bub = document.createElement('button');
  bub.id = 'ppc-bub'; bub.type = 'button'; bub.title = 'Chats'; bub.setAttribute('aria-label', 'Chats');
  bub.innerHTML = ICON + '<span class="n"></span>';
  var pan = document.createElement('div'); pan.id = 'ppc';
  document.body.appendChild(bub); document.body.appendChild(pan);

  var links = [], last = {}, unread = {}, open = null, uid = null, msgTimer = null;

  function badge() {
    var t = 0; Object.keys(unread).forEach(function (k) { t += unread[k]; });
    var n = bub.querySelector('.n'); n.textContent = t > 99 ? '99+' : t; n.style.display = t ? 'block' : 'none';
    try { if (navigator.setAppBadge) { if (t) navigator.setAppBadge(t).catch(function () {}); else navigator.clearAppBadge().catch(function () {}); } } catch (e) {}
  }

  function refresh() {
    var c = sb(); if (!c) return Promise.resolve();
    return c.auth.getSession().then(function (s) {
      var u = s.data && s.data.session && s.data.session.user;
      if (!u) { uid = null; bub.classList.remove('on'); pan.classList.remove('show'); return; }
      uid = u.id; bub.classList.add('on');
      return c.from('pt_links').select('id, patient_name, patient_key, active, anfrage').eq('physio_id', (window.ppPraxisOwner && ppPraxisOwner()) || uid).then(function (lr) {
        links = (lr.data || []).filter(function (l) { return l.active !== false; });
        if (!links.length) { last = {}; unread = {}; badge(); return; }
        var ids = links.map(function (l) { return l.id; });
        return c.from('pt_messages').select('id, link_id, from_physio, body, created_at, read_at').in('link_id', ids).order('created_at', { ascending: false }).limit(500).then(function (mr) {
          last = {}; unread = {};
          (mr.data || []).forEach(function (m) {
            if (!last[m.link_id]) last[m.link_id] = m;
            if (!m.from_physio && !m.read_at) unread[m.link_id] = (unread[m.link_id] || 0) + 1;
          });
          badge();
          if (pan.classList.contains('show') && !open) list();
        });
      });
    }).catch(function () {});
  }

  function list() {
    open = null; clearInterval(msgTimer);
    var rows = links.slice().sort(function (a, b) {
      var ta = last[a.id] ? last[a.id].created_at : '', tb = last[b.id] ? last[b.id].created_at : '';
      return tb < ta ? -1 : tb > ta ? 1 : 0;
    });
    pan.innerHTML = '<div class="hd"><b>Chats</b><button type="button" data-x="close" aria-label="Schließen">✕</button></div><div class="ls">' +
      (rows.length ? rows.map(function (l) {
        var m = last[l.id], u = unread[l.id] || 0, nm = l.patient_name || l.patient_key || 'Patient';
        return '<button type="button" class="it' + (u ? ' unr' : '') + '" data-id="' + esc(l.id) + '"><span class="av">' + esc(initials(nm)) + '</span>' +
          '<span class="tx"><b>' + esc(nm) + (l.anfrage ? ' <i class="anf">Anfrage</i>' : '') + '</b><small>' + (m ? (m.from_physio ? 'Du: ' : '') + esc(m.body.replace(/https:\/\/meet\.ffmuc\.net\/\S+/, 'Videoanruf')) : 'Noch keine Nachrichten') + '</small></span>' +
          '<span class="mt">' + (m ? esc(when(m.created_at)) : '') + (u ? '<i>' + u + '</i>' : '') + '</span></button>';
      }).join('') : '<div class="em">Noch keine Patienten in der App.<br>Lade Patienten in ihrer Akte unter „Patienten-App“ ein.</div>') + '</div>';
  }

  // Videoanruf nur, wenn mit diesem Patienten ein Video-Termin (heute oder später) geplant ist
  function hasVid(l) {
    var d = new Date(), d0 = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), all = [];
    try { all = DB.get('termine') || []; } catch (e) {}
    return all.some(function (t) { return t && t.video_room && window.ppIsVideo && ppIsVideo(t) && t.datum >= d0 && t.status !== 'abgesagt' && (t.link_id ? t.link_id === l.id : t.patient === l.patient_key); });
  }
  function thread(id) {
    var l = links.filter(function (x) { return x.id === id; })[0]; if (!l) return;
    open = l;
    var nm = l.patient_name || l.patient_key || 'Patient';
    pan.innerHTML = '<div class="hd"><button type="button" data-x="back" aria-label="Zurück" class="ppc-back"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button><button type="button" data-x="akte" title="Akte öffnen" style="flex:1;min-width:0;display:flex;align-items:center;gap:6px;background:none;border:0;padding:4px 6px;font:inherit;font-weight:800;color:inherit;cursor:pointer;text-align:left;width:auto;height:auto"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(nm) + '</span><span style="font-size:.72rem;font-weight:700;opacity:.7;white-space:nowrap">Akte ›</span></button>' +
      (hasVid(l) ? '<button type="button" data-x="video" title="Videoanruf" aria-label="Videoanruf"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3z"/></svg></button>' : '') +
      '<button type="button" data-x="close" aria-label="Schließen">✕</button></div>' +
      '<div class="ms" id="ppc-ms"><div class="em">Lädt…</div></div>' +
      '<div class="in"><button type="button" class="att" data-emo-btn data-x="emo" aria-label="Emoji">'+(window.ppIco?ppIco('smile'):'☺')+'</button><label class="att" title="Foto oder Video senden" aria-label="Foto oder Video senden">📎<input type="file" id="ppc-f" accept="image/*,video/*" style="display:none"></label><textarea id="ppc-t" placeholder="Nachricht schreiben…"></textarea><button type="button" data-x="send" aria-label="Senden">'+(window.ppIco?ppIco('send'):'➤')+'</button></div>';
    load();
    clearInterval(msgTimer); msgTimer = setInterval(function () { if (open && pan.classList.contains('show')) load(); else clearInterval(msgTimer); }, 8000);
    setTimeout(function () { var t = document.getElementById('ppc-t'); if (t && window.innerWidth > 760) t.focus(); }, 50);
  }

  function load() {
    var l = open, c = sb(); if (!l || !c) return;
    c.from('pt_messages').select('id, from_physio, body, created_at, read_at, file_path, file_type, file_name').eq('link_id', l.id).order('created_at').limit(300).then(function (r) {
      if (open !== l) return;
      var ms0 = r.data || [], el0 = document.getElementById('ppc-ms');
      if (el0 && [].some.call(el0.querySelectorAll('video'), function (v) { return !v.paused; })) return;
      if (el0 && el0.dataset.n == ms0.length && el0.dataset.done) { markRead(ms0, l, c); return; }
      var ms = r.data || [], el = document.getElementById('ppc-ms'); if (!el) return;
      var atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      el.innerHTML = ms.length ? ms.map(function (m) {
        if (m.file_type === 'tip') return '<div class="b th" style="background:linear-gradient(135deg,#C2410C,#B42318 55%,#9F1239);color:#fff;border:0"><b style="font-size:1.05rem">💝 Trinkgeld ' + esc(m.file_name) + ' €</b><br>Danke für die tolle Behandlung!<small style="opacity:.92">' + esc(when(m.created_at, 1)) + '</small></div>';
        if (m.file_type === 'sticker' && window.PP_EMO && PP_EMO.has(m.file_name)) return '<div class="b stk ' + (m.from_physio ? 'me' : 'th') + '">' + PP_EMO.sticker(m.file_name, 'de') + '<small>' + esc(when(m.created_at, 1)) + '</small></div>';
        var med = m.file_path && window.PP_MEDIA ? PP_MEDIA.html(m, '⬇ Herunterladen') : '';
        return '<div class="b ' + (m.from_physio ? 'me' : 'th') + '">' + med + (med && /^(📷|🎬|📎)/.test(m.body) ? '' : (window.ppTr ? (ppTr.remember(m), ppTr.wrap(m, linkify(esc(ppTr.text(m)))) + ppTr.btn(m)) : linkify(esc(m.body)))) + '<small>' + esc(when(m.created_at, 1)) + '</small></div>';
      }).join('') : '<div class="em">Noch keine Nachrichten. Schreib die erste!</div>';
      el.dataset.n = ms.length;
      if (window.PP_MEDIA) PP_MEDIA.hydrate(c, el);
      if (atEnd || !el.dataset.done) { el.scrollTop = el.scrollHeight; el.dataset.done = 1; }
      markRead(ms, l, c);
      if (window.ppTr && ppTr.auto) ppTr.auto(ms, function () { var e = document.getElementById('ppc-ms'); if (e) e.dataset.n = ''; load(); });
    });
  }
  function markRead(ms, l, c) {
    var ids = ms.filter(function (m) { return !m.from_physio && !m.read_at; }).map(function (m) { return m.id; });
    if (ids.length) c.from('pt_messages').update({ read_at: new Date().toISOString() }).in('id', ids).then(function () {
      unread[l.id] = 0; badge(); try { if (window.renderStart) renderStart(); } catch (e) {}
    });
  }

  function post(body) {
    var l = open, c = sb(); if (!l || !c || !body) return;
    c.from('pt_messages').insert({ link_id: l.id, from_physio: true, body: body }).select('id, created_at').single().then(function (r) {
      if (r.error) { alert('Nicht gesendet: ' + r.error.message); return; }
      last[l.id] = { body: body, from_physio: true, created_at: r.data.created_at };
      c.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
      load();
    });
  }

  bub.addEventListener('click', function () {
    if (pan.classList.contains('show')) { pan.classList.remove('show'); clearInterval(msgTimer); return; }
    pan.classList.add('show'); list(); refresh();
  });
  pan.addEventListener('click', function (e) {
    var b = e.target.closest('[data-x],[data-id]'); if (!b) return;
    var x = b.getAttribute('data-x');
    if (b.hasAttribute('data-id')) thread(b.getAttribute('data-id'));
    else if (x === 'akte' && open) {
      var key = String(open.patient_key || open.patient_name || '').trim(), i = -1;
      try { i = patienten.findIndex(function (p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim() === key; }); } catch (e2) {}
      if (i < 0) { try { i = patienten.findIndex(function (p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim().toLowerCase() === key.toLowerCase(); }); } catch (e3) {} }
      if (i < 0) { var oid = open.id; if (window.ppAddPatient) ppAsk('„{0}“ hat noch keine Akte\n\nJetzt als Patient anlegen?', { args: [key], ok: 'Anlegen' }).then(function (y) { if (y) { pan.classList.remove('show'); ppAddPatient(oid); } }); return; }
      pan.classList.remove('show');
      try { if (typeof showPage === 'function') showPage('patienten'); } catch (e4) {}
      openPatientDetail(i);
    }
    else if (x === 'close') { pan.classList.remove('show'); open = null; clearInterval(msgTimer); }
    else if (x === 'back') { list(); refresh(); }
    else if (x === 'emo' && window.PP_EMO && open) {
      PP_EMO.open({ lang: 'de', anchor: b, onEmoji: function (em) { PP_EMO.insertAt(document.getElementById('ppc-t'), em); },
        onSticker: function (k) { var l = open, c = sb(); c.from('pt_messages').insert({ link_id: l.id, from_physio: true, body: PP_EMO.bodyText(k), file_type: 'sticker', file_name: k }).select('id').single().then(function (r) { if (r.data) c.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {}); load(); }); } });
    }
    else if (x === 'send') { var t = document.getElementById('ppc-t'); var v = t.value.trim(); if (v) { t.value = ''; post(v); } }
    else if (x === 'video' && open && hasVid(open)) {
      var url = VIDEO + 'PhysioPro-' + String(open.id).replace(/-/g, '').slice(0, 20);
      if (window.ppVideo) ppVideo(url, open.patient_name || ''); else window.open(url, '_blank', 'noopener'); post('📹 Videoanruf: ' + url);
    }
  });
  pan.addEventListener('change', function (e) {
    if (e.target.id !== 'ppc-f' || !open || !window.PP_MEDIA) return;
    var f = e.target.files && e.target.files[0], l = open, c = sb(); e.target.value = ''; if (!f) return;
    var el = document.getElementById('ppc-ms'); if (el) el.insertAdjacentHTML('beforeend', '<div class="b me" id="ppc-up">Wird gesendet …</div>'), el.scrollTop = el.scrollHeight;
    PP_MEDIA.upload(c, l.id, f).then(function (u) {
      var body = u.type === 'video' ? '🎬 Video' : '📷 Foto';
      return c.from('pt_messages').insert({ link_id: l.id, from_physio: true, body: body, file_path: u.path, file_type: u.type, file_name: u.name }).select('id').single().then(function (r) {
        if (r.error) throw r.error;
        c.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
        var x = document.getElementById('ppc-up'); if (x) x.remove(); load();
      });
    }).catch(function (er) { var x = document.getElementById('ppc-up'); if (x) x.remove(); alert(er && er.message === 'too_big' ? 'Datei zu groß (max. 50 MB).' : 'Senden fehlgeschlagen: ' + ((er && er.message) || er)); });
  });
  pan.addEventListener('keydown', function (e) {
    if (e.target.id === 'ppc-t' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); var v = e.target.value.trim(); if (v) { e.target.value = ''; post(v); } }
  });

  // Öffnen direkt aus anderen Stellen (z. B. Startseite)
  window.ppChatFor = function (name) {
    var n = String(name || '').trim().toLowerCase();
    pan.classList.add('show');
    refresh().then(function () {
      var l = links.filter(function (x) { return String(x.patient_key || '').trim().toLowerCase() === n || String(x.patient_name || '').trim().toLowerCase() === n; })[0];
      if (l) thread(l.id); else list();
    });
  };
  window.ppChat = function (linkId) { pan.classList.add('show'); refresh().then(function () { if (linkId) thread(linkId); else list(); }); };

  function start() { if (sb()) { refresh(); setInterval(refresh, 20000); try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'pp-push') { refresh(); if (open && pan.classList.contains('show')) load(); } }); } catch (e) {} document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); }); var c = sb(); try { c.auth.onAuthStateChange(function () { refresh(); }); } catch (e) {} } else setTimeout(start, 800); }
  start();
})();
