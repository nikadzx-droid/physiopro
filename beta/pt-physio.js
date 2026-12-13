// PhysioPro ↔ PhysioPro Patienten-App (Seite der Physiotherapeutin)
(function () {
  'use strict';
  var APP_URL = location.origin + '/app/';
  function sb() { return window.PhysioSB || null; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pname(p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim(); }
  function fmt(ts) { var d = new Date(ts); return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var cur = { idx: null, link: null, msgs: [] }, poll = null;

  function shrink(src) {
    return new Promise(function (res) {
      if (!src || src.indexOf('data:') !== 0) return res(src || '');
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, 900 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        try { res(c.toDataURL('image/jpeg', 0.8)); } catch (e) { res(src); }
      };
      img.onerror = function () { res(''); };
      img.src = src;
    });
  }
  function buildItems(p) {
    var lib = []; try { lib = DB.get('uebungen') || []; } catch (e) {}
    var seen = {};
    var list = (p.uebungen || []).map(function (u) { return typeof u === 'string' ? { name: u } : u; }).filter(function (u) {
      if (!u || !u.name || seen[u.name]) return false; seen[u.name] = 1; return true;
    });
    return Promise.all(list.map(function (u) {
      var l = lib.filter(function (x) { return x.name === u.name; })[0] || {};
      return shrink(l.foto).then(function (foto) {
        return { id: String(l.id || u.name), name: u.name, sets: u.sets || l.sets || '', desc: l.desc || '', foto: foto };
      });
    }));
  }

  // ── Bereich in der Patientenakte ──
  function box(html) { var el = document.getElementById('pd-app'); if (el) el.innerHTML = html; }
  var head = '<div class="pta-h"><b>Patienten-App</b></div>';
  window.ptRender = function (i) {
    cur.idx = i; cur.link = null; cur.msgs = []; clearInterval(poll);
    var p = patienten[i]; if (!p) return;
    var c = sb();
    if (!c) { box(head + '<p class="pta-mu">Nur mit Cloud-Anmeldung verfügbar.</p>'); return; }
    box(head + '<p class="pta-mu">Lädt …</p>');
    c.from('pt_links').select('*').eq('patient_key', pname(p)).maybeSingle().then(function (r) {
      if (cur.idx !== i) return;
      if (r.error) { box(head + '<p class="pta-mu">Patienten-App noch nicht eingerichtet (Supabase-SQL fehlt).</p>'); return; }
      cur.link = r.data;
      if (!cur.link) {
        box(head + '<p class="pta-mu">Übungen, Fortschritt und Chat aufs Handy des Patienten.</p>' +
          '<div class="pta-row"><input id="pta-mail" type="email" placeholder="E-Mail des Patienten" value="' + esc(p.email || '') + '">' +
          '<button class="btn btn-primary btn-sm" onclick="ptInvite()">Einladen</button></div><div id="pta-msg" class="pta-mu"></div>');
        return;
      }
      draw(); loadChat();
      poll = setInterval(function () { if (document.getElementById('patient-detail-overlay').classList.contains('show')) loadChat(); else clearInterval(poll); }, 15000);
    });
  };
  function draw() {
    var l = cur.link, p = patienten[cur.idx]; if (!l || !p) return;
    var st = l.patient_uid ? '<span class="badge badge-green">Verbunden</span>' : '<span class="badge badge-yellow">Wartet auf Anmeldung</span>';
    var h = head.replace('</div>', st + '</div>');
    if (!l.patient_uid) {
      h += '<p class="pta-mu">Der Patient registriert sich in der App mit <b>' + esc(l.email) + '</b>.</p>' +
        '<div class="pta-row"><a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('Hallo ' + (p.vorname || '') + ', hier ist deine Übungs-App: ' + APP_URL + ' – bitte mit dieser E-Mail registrieren: ' + l.email) + '">Per WhatsApp senden</a>' +
        '<button class="btn btn-outline btn-sm" onclick="ptCopy()">Link kopieren</button></div>';
    }
    h += '<div id="pta-stats" class="pta-mu"></div>' +
      '<textarea id="pta-note" rows="2" placeholder="Hinweis für den Patienten (optional)"></textarea>' +
      '<div class="pta-row"><button class="btn btn-primary btn-sm" onclick="ptSend()">Übungen senden</button><span id="pta-msg" class="pta-mu"></span></div>' +
      '<div class="pta-chat" id="pta-chat"></div>' +
      '<div class="pta-row"><textarea id="pta-in" rows="1" placeholder="Nachricht an ' + esc(p.vorname || 'Patient') + ' …"></textarea><button class="btn btn-primary btn-sm" onclick="ptMsg()">Senden</button></div>' +
      '<button class="pta-link" onclick="ptStop()">Zugang beenden</button>';
    box(h);
    var c = sb();
    c.from('pt_plans').select('items, note, updated_at').eq('link_id', l.id).maybeSingle().then(function (r) {
      var n = document.getElementById('pta-note'); if (n && r.data && r.data.note) n.value = r.data.note;
      var cnt = r.data && r.data.items ? r.data.items.length : 0;
      var since = new Date(); since.setDate(since.getDate() - 6);
      c.from('pt_logs').select('day, pain').eq('link_id', l.id).gte('day', dkey(since)).then(function (q) {
        var days = {}, last = null; (q.data || []).forEach(function (x) { days[x.day] = 1; if (x.pain != null) last = x.pain; });
        var s = document.getElementById('pta-stats');
        if (s) s.innerHTML = cnt + ' Übungen gesendet' + (r.data && r.data.updated_at ? ' (' + new Date(r.data.updated_at).toLocaleDateString('de-DE') + ')' : '') +
          ' · aktiv an <b>' + Object.keys(days).length + '/7</b> Tagen' + (last != null ? ' · letzter Schmerz <b>' + last + '/10</b>' : '');
      });
    });
  }
  function loadChat() {
    var l = cur.link, c = sb(); if (!l || !c) return;
    c.from('pt_messages').select('id, from_physio, body, created_at, read_at').eq('link_id', l.id).order('created_at').limit(200).then(function (r) {
      cur.msgs = r.data || [];
      var el = document.getElementById('pta-chat'); if (!el) return;
      el.innerHTML = cur.msgs.length ? cur.msgs.map(function (m) {
        return '<div class="pta-b ' + (m.from_physio ? 'me' : 'them') + '">' + esc(m.body) + '<small>' + fmt(m.created_at) + '</small></div>';
      }).join('') : '<p class="pta-mu">Noch keine Nachrichten.</p>';
      el.scrollTop = el.scrollHeight;
      var ids = cur.msgs.filter(function (m) { return !m.from_physio && !m.read_at; }).map(function (m) { return m.id; });
      if (ids.length) c.from('pt_messages').update({ read_at: new Date().toISOString() }).in('id', ids).then(function () { try { if (window.renderStart) renderStart(); } catch (e) {} });
    });
  }
  function say(t) { var m = document.getElementById('pta-msg'); if (m) m.textContent = t; }
  window.ptInvite = function () {
    var p = patienten[cur.idx], c = sb(); var em = (document.getElementById('pta-mail').value || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { say('Bitte eine gültige E-Mail eingeben.'); return; }
    say('Wird eingerichtet …');
    c.from('pt_links').insert({ patient_key: pname(p), patient_name: pname(p), email: em }).select('*').single().then(function (r) {
      if (r.error) { say('Fehler: ' + r.error.message); return; }
      cur.link = r.data;
      if (!p.email) { p.email = em; DB.set('patienten', patienten); }
      draw(); window.ptSend(true); loadChat();
    });
  };
  window.ptSend = function (quiet) {
    var p = patienten[cur.idx], l = cur.link, c = sb(); if (!l) return;
    if (!quiet) say('Wird gesendet …');
    var n = document.getElementById('pta-note');
    buildItems(p).then(function (items) {
      return c.from('pt_plans').upsert({ link_id: l.id, items: items, note: n ? n.value.trim() : '', updated_at: new Date().toISOString() }, { onConflict: 'link_id' }).then(function (r) {
        if (r.error) { say('Fehler: ' + r.error.message); return; }
        say(items.length ? items.length + ' Übungen gesendet ✓' : 'Noch keine Übungen zugewiesen.'); draw();
      });
    });
  };
  window.ptMsg = function () {
    var ta = document.getElementById('pta-in'), l = cur.link, c = sb(); if (!ta || !l) return;
    var body = ta.value.trim(); if (!body) return; ta.value = '';
    c.from('pt_messages').insert({ link_id: l.id, from_physio: true, body: body }).select('id').single().then(function (r) {
      if (r.error) { alert('Nachricht nicht gesendet: ' + r.error.message); ta.value = body; return; }
      c.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
      loadChat();
    });
  };
  window.ptCopy = function () {
    var l = cur.link; var txt = APP_URL + ' (E-Mail: ' + l.email + ')';
    try { navigator.clipboard.writeText(txt).then(function () { alert('Kopiert: ' + txt); }); } catch (e) { prompt('Link:', txt); }
  };
  window.ptStop = function () {
    var l = cur.link; if (!l || !confirm('Zugang zur Patienten-App für diesen Patienten beenden? Übungen und Chat sind dann für ihn nicht mehr sichtbar.')) return;
    sb().from('pt_links').delete().eq('id', l.id).then(function (r) { if (r.error) alert(r.error.message); else ptRender(cur.idx); });
  };

  // Akte: Bereich nach dem Rendern ergänzen
  if (typeof renderPatientDetail === 'function') {
    var rpd = renderPatientDetail;
    renderPatientDetail = function () { var r = rpd.apply(this, arguments); try { ptRender(currentPatientDetailIdx); } catch (e) {} return r; };
  }

  // ── Ungelesene Nachrichten (für die Startseite) ──
  window.ptUnread = [];
  window.ptCheckUnread = function () {
    var c = sb(); if (!c) return;
    c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) return;
      c.from('pt_links').select('id, patient_name, patient_key').eq('physio_id', s.data.session.user.id).then(function (lr) {
        if (lr.error || !lr.data || !lr.data.length) return;
        var names = {}; lr.data.forEach(function (x) { names[x.id] = x; });
        c.from('pt_messages').select('id, link_id, body, created_at').eq('from_physio', false).is('read_at', null).in('link_id', Object.keys(names)).order('created_at', { ascending: false }).limit(20).then(function (r) {
          var seen = {}; window.ptUnread = (r.data || []).filter(function (m) { if (!names[m.link_id] || m.from_physio || m.read_at || seen[m.link_id]) return false; seen[m.link_id] = 1; return true; })
            .map(function (m) { return { link: m.link_id, name: names[m.link_id].patient_name, key: names[m.link_id].patient_key, body: m.body, at: m.created_at }; });
          try { if (document.getElementById('page-start').classList.contains('active')) renderStart(); } catch (e) {}
        });
      });
    });
  };
  window.ptOpenByKey = function (key) {
    var i = patienten.findIndex(function (p) { return pname(p) === key; });
    if (i < 0) { alert('Patient „' + key + '“ nicht gefunden.'); return; }
    openPatientDetail(i);
    setTimeout(function () { var el = document.getElementById('pd-app'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 600);
  };
  setTimeout(ptCheckUnread, 2500);
  setInterval(function () { if (document.visibilityState === 'visible') ptCheckUnread(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ptCheckUnread(); });
  // Aus einer Benachrichtigung geöffnet: /beta/?chat=<id>
  var q = new URLSearchParams(location.search).get('chat');
  if (q) setTimeout(function () {
    var c = sb(); if (!c) return;
    c.from('pt_links').select('patient_key').eq('id', q).maybeSingle().then(function (r) { if (r.data) ptOpenByKey(r.data.patient_key); });
  }, 3000);

  // ── Push für die Physio ──
  function urlB64(b) { var p = '='.repeat((4 - b.length % 4) % 4); var s = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  window.ptEnablePush = function () {
    var c = sb(); if (!c) { alert('Bitte zuerst in der Cloud anmelden.'); return; }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) { alert('Dieser Browser unterstützt keine Benachrichtigungen. Auf dem iPhone: zuerst „Zum Home-Bildschirm“ hinzufügen.'); return; }
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { alert('Benachrichtigungen wurden nicht erlaubt.'); return; }
      return navigator.serviceWorker.register('push-sw.js', { scope: './' }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return c.functions.invoke('push', { method: 'GET' }).then(function (r) {
          var key = r.data && r.data.publicKey; if (!key) throw new Error('Push ist in Supabase noch nicht eingerichtet.');
          return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(key) }); });
        }).then(function (sub) {
          var j = sub.toJSON();
          return c.auth.getUser().then(function (u) { return c.from('push_subs').upsert({ endpoint: j.endpoint, user_id: u.data.user.id, sub: j }, { onConflict: 'endpoint' }); });
        }).then(function (r) { if (r && r.error) throw r.error; alert('Benachrichtigungen sind an ✓'); });
      });
    }).catch(function (e) { alert('Benachrichtigungen konnten nicht eingeschaltet werden: ' + (e && e.message || e)); });
  };
})();
