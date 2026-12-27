// PhysioPro ↔ PhysioPro Patienten-App (Seite der Physiotherapeutin)
(function () {
  'use strict';
  var APP_URL = location.origin + '/app/?konto=1'; // eingeladen = Physio schon gewählt, deshalb direkt zum Konto
  var VIDEO_BASE = 'https://meet.ffmuc.net/';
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
        var it = { id: String(l.id || u.name), name: u.name, sets: u.sets || l.sets || '', desc: l.desc || '', foto: foto };
        if (u.wd) it.wd = u.wd; if (u.rd && u.rd.length) it.rd = u.rd;
        return it;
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
          '<button class="btn btn-primary btn-sm" onclick="ptInvite()">Einladen</button></div><div id="pta-msg" class="pta-mu"></div>' +
          '<button class="btn btn-outline btn-sm" style="align-self:flex-start" onclick="ptPicker()">Übungen auswählen (' + ((p.uebungen || []).length) + ')</button>');
        return;
      }
      draw(); loadChat();
      poll = setInterval(function () { if (document.getElementById('patient-detail-overlay').classList.contains('show')) loadChat(); else clearInterval(poll); }, 15000);
    });
  };
  // Kamera-Knopf nur, wenn ein Video-Termin (heute oder später) gebucht ist
  function hasVid(l) {
    var d0 = dkey(new Date()), all = []; try { all = DB.get('termine') || []; } catch (e) {}
    return all.some(function (t) { return t && window.ppIsVideo && ppIsVideo(t) && t.datum >= d0 && (t.link_id ? t.link_id === l.id : t.patient === l.patient_key); });
  }
  function draw() {
    var l = cur.link, p = patienten[cur.idx]; if (!l || !p) return;
    var st = l.active === false ? '<span class="badge badge-red">Therapie beendet' + (l.ended_at ? ' am ' + new Date(l.ended_at).toLocaleDateString('de-DE') : '') + '</span>' : l.patient_uid ? '<span class="badge badge-green">Verbunden</span>' : '<span class="badge badge-yellow">Wartet auf Anmeldung</span>';
    var h = head.replace('</div>', st + '</div>');
    if (!l.patient_uid) {
      h += '<p class="pta-mu">Der Patient registriert sich in der App mit <b>' + esc(l.email) + '</b>.</p>' +
        '<div class="pta-row"><a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('Hallo ' + (p.vorname || '') + ', hier ist deine Übungs-App: ' + APP_URL + ' – bitte mit dieser E-Mail registrieren: ' + l.email) + '">Per WhatsApp senden</a>' +
        '<button class="btn btn-outline btn-sm" onclick="ptCopy()">Link kopieren</button></div>';
    }
    if (l.active === false) h += '<div class="pta-mu" style="background:#FDECEC;border-radius:10px;padding:8px 10px;margin:6px 0">Der Patient hat die Therapie beendet' + (l.end_reason ? ' – Grund: <b>' + esc(l.end_reason) + '</b>' : '') + '. Offene Termine bitte im Kalender absagen.</div><div id="pta-rev" class="pta-mu"></div>';
    var SEND = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>';
    var CAM = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';
    h += '<div id="pta-docs"></div>' +
      '<div class="pta-chatbox"><div class="pta-chathd"><span class="pta-cav">' + esc(((p.vorname || '?').charAt(0) + (p.nachname || '').charAt(0)).toUpperCase()) + '</span><b>' + esc(pname(p)) + '</b>' +
      (hasVid(l) ? '<button type="button" class="pta-ib" onclick="ptVideo()" aria-label="Videoanruf starten" title="Videoanruf">' + CAM + '</button>' : '') + '</div>' +
      '<div class="pta-chat" id="pta-chat"></div>' +
      '<div class="pta-compose"><textarea id="pta-in" rows="1" placeholder="Nachricht an ' + esc(p.vorname || 'Patient') + ' …"></textarea><button type="button" class="pta-send" onclick="ptMsg()" aria-label="Senden">' + SEND + '</button></div></div>' +
      '<details class="pta-plan"><summary>Übungsplan in der App</summary><textarea id="pta-note" rows="2" placeholder="Hinweis für den Patienten (optional)"></textarea>' +
      '<div class="pta-row"><button class="btn btn-primary btn-sm" onclick="ptPicker()">Übungen auswählen</button><button class="btn btn-outline btn-sm" onclick="ptSend()">Erneut senden</button><span id="pta-msg" class="pta-mu"></span></div>' +
      '<p class="pta-mu" style="margin:0">Wie fleißig geübt wird, siehst du im Reiter „Fortschritt“.</p></details>' +
      '<button class="pta-link" onclick="ptStop()">Zugang beenden</button>';
    box(h);
    var c = sb();
    if (l.active === false) c.from('pt_reviews').select('stars, tags, comment, created_at').eq('link_id', l.id).maybeSingle().then(function (r) {
      var el = document.getElementById('pta-rev'); if (!el || !r.data) return; var q = r.data;
      var TG = { tg1: 'Pünktlich', tg2: 'Freundlich', tg3: 'Gut erklärt', tg4: 'Übungen haben geholfen', tg5: 'Würde ich empfehlen' };
      el.innerHTML = '<div style="margin:4px 0 8px"><b>Bewertung:</b> <span style="color:#F5A524;font-size:1.1rem">' + '★★★★★'.slice(0, q.stars) + '</span><span style="color:#C9CFD8;font-size:1.1rem">' + '★★★★★'.slice(q.stars) + '</span>' +
        ((q.tags || []).length ? ' · ' + q.tags.map(function (g) { return esc(TG[g] || g); }).join(', ') : '') + (q.comment ? '<br>„' + esc(q.comment) + '“' : '') + '</div>';
    });
    c.from('pt_consents').select('id, kind, title, signed_name, accepted_at').eq('link_id', l.id).order('accepted_at', { ascending: false }).then(function (r) {
      var el = document.getElementById('pta-docs'); if (!el) return;
      var seen = {}, rows = (r.data || []).filter(function (x) { if (seen[x.kind]) return false; seen[x.kind] = 1; return true; });
      var need = window.PP_DOCS ? PP_DOCS.raw(window.ppMyProfile ? window.ppMyProfile() : null).filter(function (d) { return d.on; }) : [];
      var miss = need.filter(function (d) { return !seen[d.key]; });
      el.innerHTML = (miss.length ? '<div class="pta-note warn"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg><div><b>Noch nicht unterschrieben</b><span>' + miss.map(function (d) { return esc(d.title); }).join(', ') + ' – die App erinnert den Patienten daran.</span></div></div>' : '') +
        (rows.length ? '<div class="pta-note ok"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg><div><b>Unterschrieben</b><span>' + rows.map(function (x) { return esc(x.title || x.kind); }).join(', ') + '</span></div><button type="button" onclick="ptDocPrint(\'all\')">Drucken</button></div>' : '');
    });
    c.from('pt_plans').select('items, note, updated_at').eq('link_id', l.id).maybeSingle().then(function (r) {
      var n = document.getElementById('pta-note'); if (n) { if (r.data && r.data.note) n.value = r.data.note; if (!r.error) n.setAttribute('data-ok', '1'); }
      var cnt = r.data && r.data.items ? r.data.items.length : 0;
      var items = (r.data && Array.isArray(r.data.items)) ? r.data.items : [];
      var since = new Date(); since.setDate(since.getDate() - 6);
      c.from('pt_logs').select('day, item_id, pain').eq('link_id', l.id).gte('day', dkey(since)).then(function (q) {
        var days = {}, last = null, by = {}; (q.data || []).forEach(function (x) { days[x.day] = 1; if (x.pain != null) last = x.pain; (by[x.day] = by[x.day] || {})[x.item_id] = 1; });
        var s = document.getElementById('pta-stats'); if (!s) return;
        var ds = []; for (var i = 6; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); ds.push(d); }
        var td = dkey(new Date()), doneT = items.filter(function (it) { return by[td] && by[td][String(it.id)]; }).length;
        var col = !items.length ? '#64748b' : doneT >= items.length ? '#11603A' : doneT ? '#8A4B00' : '#B42318';
        var h = '<div style="margin:6px 0 4px"><b style="color:' + col + '">Heute: ' + doneT + '/' + items.length + ' Übungen erledigt</b> · aktiv an <b>' + Object.keys(days).length + '/7</b> Tagen' + (last != null ? ' · letzter Schmerz <b>' + last + '/10</b>' : '') +
          (r.data && r.data.updated_at ? ' · Plan vom ' + new Date(r.data.updated_at).toLocaleDateString('de-DE') : '') + '</div>';
        if (items.length) {
          var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
          h += '<div style="overflow-x:auto;margin-bottom:8px"><table style="border-collapse:collapse;font-size:.82rem;width:100%"><thead><tr><th style="text-align:left;padding:4px 6px;font-weight:800">Übung</th>' +
            ds.map(function (d) { var t = dkey(d) === td; return '<th style="padding:4px 3px;font-weight:' + (t ? 900 : 700) + ';text-align:center">' + (t ? 'Heute' : WD[d.getDay()]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            items.map(function (it) {
              return '<tr><td style="padding:4px 6px;border-top:1px solid var(--border);white-space:nowrap;max-width:180px;overflow:hidden;text-overflow:ellipsis">' + esc(it.name) + '</td>' + ds.map(function (d) {
                var ok = by[dkey(d)] && by[dkey(d)][String(it.id)];
                return '<td style="text-align:center;border-top:1px solid var(--border);padding:4px 3px"><span title="' + (ok ? 'erledigt' : 'nicht erledigt') + '" style="display:inline-grid;place-items:center;width:20px;height:20px;border-radius:6px;background:' + (ok ? 'var(--primary)' : 'var(--border)') + ';color:#fff">' + (ok ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>' : '') + '</span></td>';
              }).join('') + '</tr>';
            }).join('') + '</tbody></table></div>';
        }
        s.innerHTML = h;
      });
    });
  }
  function loadChat() {
    var l = cur.link, c = sb(); if (!l || !c) return;
    c.from('pt_messages').select('id, from_physio, body, created_at, read_at, file_path, file_type, file_name').eq('link_id', l.id).order('created_at').limit(200).then(function (r) {
      var el = document.getElementById('pta-chat'); if (!el) return;
      if ([].some.call(el.querySelectorAll('video'), function (v) { return !v.paused; })) return;
      cur.msgs = r.data || [];
      el.innerHTML = cur.msgs.length ? cur.msgs.map(function (m) {
        if (m.file_type === 'tip') return '<div class="pta-b them" style="background:linear-gradient(135deg,#C2410C,#B42318 55%,#9F1239);color:#fff"><b>💝 Trinkgeld ' + esc(m.file_name) + ' €</b><small>' + fmt(m.created_at) + '</small></div>';
        if (m.file_type === 'sticker' && window.PP_EMO && PP_EMO.has(m.file_name)) return '<div class="pta-b ' + (m.from_physio ? 'me' : 'them') + '" style="background:none;border:0;box-shadow:none">' + PP_EMO.sticker(m.file_name, 'de') + '<small>' + fmt(m.created_at) + '</small></div>';
        var med = m.file_path && window.PP_MEDIA ? PP_MEDIA.html(m, '⬇ Herunterladen') : '';
        return '<div class="pta-b ' + (m.from_physio ? 'me' : 'them') + '">' + med + (med && /^(📷|🎬|📎)/.test(m.body) ? '' : (window.ppTr ? (ppTr.remember(m), ppTr.wrap(m, linkify(esc(ppTr.text(m)))) + ppTr.btn(m)) : linkify(esc(m.body)))) + '<small>' + fmt(m.created_at) + '</small></div>';
      }).join('') : '<p class="pta-mu">Noch keine Nachrichten.</p>';
      if (window.PP_MEDIA) PP_MEDIA.hydrate(c, el);
      el.scrollTop = el.scrollHeight;
      var ids = cur.msgs.filter(function (m) { return !m.from_physio && !m.read_at; }).map(function (m) { return m.id; });
      if (ids.length) c.from('pt_messages').update({ read_at: new Date().toISOString() }).in('id', ids).then(function () { try { if (window.renderStart) renderStart(); } catch (e) {} });
    });
  }
  function say(t) { var m = document.getElementById('pta-msg'); if (m) m.textContent = t; }
  window.ptDocPrint = function (id) { return window.ppConsentPrint(cur.link && cur.link.id, id); };
  window.ppConsentPrint = function (linkId, id) {
    var w = window.open('', '_blank'); if (!w) return;
    w.document.write('<p style="font-family:sans-serif">Lädt …</p>');
    var q = sb().from('pt_consents').select('*');
    q = id === 'all' ? q.eq('link_id', linkId).order('accepted_at') : q.eq('id', id);
    q.then(function (r) {
      var list = r.data || [], nm = (list[0] && list[0].signed_name) || 'Patient';
      var one = function (x) {
        return '<section>' + (window.physioNikaHeader ? physioNikaHeader() : '') + '<h1>' + esc(x.title || x.kind) + '</h1><pre>' + esc(x.body || '') + '</pre>' +
          '<p><b>Unterschrift</b></p>' + (x.signature ? '<img src="' + esc(x.signature) + '" alt="Unterschrift">' : '') +
          '<p>' + esc(x.signed_name || '') + '<br><small>Elektronisch unterschrieben in der PhysioPro-App am ' + new Date(x.accepted_at).toLocaleString('de-DE') + ' · Version ' + esc(x.version || '') + '<br>' + esc(x.user_agent || '') + '</small></p></section>';
      };
      w.document.open();
      w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc((id === 'all' ? 'Dokumente ' : (list[0] && list[0].title || 'Dokument') + ' ') + nm) + '</title><style>body{font-family:Arial,sans-serif;max-width:760px;margin:30px auto;padding:0 20px;color:#111;line-height:1.5}pre{white-space:pre-wrap;font-family:inherit}img{height:110px;border-bottom:1px solid #999}small{color:#555}section+section{page-break-before:always;margin-top:40px}.bar{position:sticky;top:0;background:#FFF7EE;border:1px solid #D9B57E;border-radius:10px;padding:10px 14px;margin-bottom:20px;display:flex;gap:12px;align-items:center;justify-content:space-between}@media print{.bar{display:none}}</style></head><body>' +
        '<div class="bar"><span>Zum Speichern: <b>„Als PDF speichern“</b> als Drucker wählen.</span><button onclick="print()" style="padding:8px 14px;font-weight:bold">PDF speichern / Drucken</button></div>' +
        (list.length ? list.map(one).join('') : '<p>Keine Dokumente.</p>') + '</body></html>');
      w.document.close();
    });
  };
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
  // Plan genau dieses Patienten senden – auch wenn inzwischen eine andere Akte offen ist
  function sendPlan(p, l, quiet) {
    var c = sb(); if (!l || !p || !c) return;
    function here() { return cur.link && cur.link.id === l.id; }
    if (!quiet) say('Wird gesendet …');
    return buildItems(p).then(function (items) {
      var row = { link_id: l.id, items: items, updated_at: new Date().toISOString() };
      // Hinweis nur mitschicken, wenn er geladen ist – sonst würde er gelöscht
      var n = here() && document.getElementById('pta-note'); if (n && (n.getAttribute('data-ok') || n.value.trim())) row.note = n.value.trim();
      return c.from('pt_plans').upsert(row, { onConflict: 'link_id' }).then(function (r) {
        if (r.error) { if (here()) say('Fehler: ' + r.error.message); if (quiet) alert('Der Übungsplan konnte nicht gesendet werden: ' + r.error.message); return; }
        if (!here()) return;
        var tx = items.length ? items.length + ' Übungen gesendet ✓' : 'Noch keine Übungen zugewiesen.';
        if (quiet) say(tx); else { draw(); say(tx); }
      });
    });
  }
  window.ptSend = function (quiet) { return sendPlan(patienten[cur.idx], cur.link, quiet); };
  var sendT = {};
  function sendSoon() {
    var p = patienten[cur.idx], l = cur.link; if (!l || !p) return;
    clearTimeout(sendT[l.id]); sendT[l.id] = setTimeout(function () { delete sendT[l.id]; sendPlan(p, l, true); }, 900);
  }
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
    try { navigator.clipboard.writeText(txt).then(function () { alert('Kopiert: ' + txt); }); } catch (e) { alert(txt); }
  };
  window.ptStop = async function () {
    var l = cur.link; if (!l || !await ppAsk('Zugang zur Patienten-App beenden?\n\nÜbungen und Chat sind dann für diese Person nicht mehr sichtbar.', { ok: 'Beenden', del: 1 })) return;
    sb().from('pt_links').delete().eq('id', l.id).then(function (r) { if (r.error) alert(r.error.message); else ptRender(cur.idx); });
  };


  // ── Übungen auswählen (mit Fotos) ──
  var pick = {};
  window.ptPicker = function () {
    var p = patienten[cur.idx]; if (!p) return;
    var lib = []; try { lib = DB.get('uebungen') || []; } catch (e) {}
    var w = plan(p); pick = {};
    ulist(p).forEach(function (u) { if (!w.on || !u.wd || u.wd[w.day] != null) pick[u.name] = 1; });
    var ov = document.getElementById('pta-pick');
    if (!ov) { ov = document.createElement('div'); ov.id = 'pta-pick'; ov.className = 'pta-ov'; document.body.appendChild(ov); }
    ov.innerHTML = '<div class="pta-pk"><div class="pta-pk-h"><b><span>Übungen für</span> ' + (w.on ? dn(w.day) : esc(p.vorname || '')) + '</b><button class="modal-close" onclick="ptPickClose()">×</button></div>' +
      catChips(lib) +
      '<div class="pta-grid" id="pta-grid">' + (lib.length ? lib.map(function (u, i) {
        return '<button type="button" class="pta-it' + (pick[u.name] ? ' on' : '') + '" data-c="' + esc(u.cat || '') + '" onclick="ptPickToggle(' + i + ',this)">' +
          '<span class="pta-img">' + (u.foto ? '<img src="' + esc(u.foto) + '" alt="" loading="lazy">' : '') + '<i>✓</i></span><b>' + esc(u.name) + '</b><small>' + esc(u.sets || '') + '</small></button>';
      }).join('') : '<p class="pta-mu">Noch keine Übungen in der Bibliothek (Mehr › Übungen).</p>') + '</div>' +
      '<div class="pta-pk-f"><span id="pta-cnt"></span><button class="btn btn-primary" onclick="ptPickSave()">Speichern &amp; an Patient senden</button></div></div>';
    ov.classList.add('show'); cnt();
  };
  function cnt() { var c = document.getElementById('pta-cnt'); if (c) c.textContent = Object.keys(pick).length + ' ausgewählt'; }
  window.ptPickToggle = function (i, el) {
    var lib = DB.get('uebungen') || [], u = lib[i]; if (!u) return;
    if (pick[u.name]) { delete pick[u.name]; el.classList.remove('on'); } else { pick[u.name] = 1; el.classList.add('on'); }
    cnt();
  };
  // Körperregion wählen statt suchen (LWS, Knie, Schulter …)
  var CATS = [['LWS / Rücken', 'LWS'], ['HWS / Nacken', 'HWS'], ['BWS / Brustwirbelsäule', 'BWS'], ['Schulter', 'Schulter'], ['Hand & Ellenbogen', 'Hand / Ellenbogen'], ['Hüfte', 'Hüfte'], ['Knie', 'Knie'], ['Sprunggelenk', 'Fuß / OSG'], ['Beckenboden', 'Beckenboden'], ['Allgemein / Kraft', 'Kraft'], ['Kraft & Ausdauer', 'Ausdauer'], ['Gleichgewicht & Sturzprävention', 'Balance'], ['Neurologie & Koordination', 'Neuro'], ['Atemtherapie', 'Atmung'], ['Fasziendehnung', 'Faszien'], ['Yoga & Entspannung', 'Entspannung'], ['Brust', 'Brust'], ['Plyometrie', 'Plyometrie'], ['Isometrie', 'Isometrie'], ['Prophylaxen', 'Prophylaxen']];
  var pickCat = '', catList = [], catHave = {}, catTotal = 0;
  function catLabel(v) { var c = catList.filter(function (x) { return x[0] === v; })[0]; return c ? c[1] : 'Alle Körperregionen'; }
  function catChips(lib) {
    var have = {}; lib.forEach(function (u) { if (u.cat) have[u.cat] = (have[u.cat] || 0) + 1; });
    var list = CATS.filter(function (c) { return have[c[0]]; });
    Object.keys(have).forEach(function (k) { if (!CATS.some(function (c) { return c[0] === k; })) list.push([k, k]); });
    pickCat = ''; catList = list; catHave = have; catTotal = lib.length;
    return '<div class="pta-catw"><button type="button" class="pta-catb" id="pta-catb" onclick="ptCatToggle(event)" aria-haspopup="listbox" aria-expanded="false">' +
      '<span>Körperregion: <b id="pta-catl">Alle</b></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<div class="pta-catm" id="pta-catm" role="listbox"></div></div>';
  }
  function catMenu() {
    var row = function (v, lab, n) { return '<button type="button" role="option" class="' + (v === pickCat ? 'on' : '') + '" data-v="' + esc(v) + '" onclick="ptPickCat(this)"><span>' + esc(lab) + '</span><small>' + n + '</small></button>'; };
    return row('', 'Alle', catTotal) + catList.map(function (c) { return row(c[0], c[1], catHave[c[0]]); }).join('');
  }
  window.ptCatToggle = function (e) {
    if (e) e.stopPropagation();
    var m = document.getElementById('pta-catm'), b = document.getElementById('pta-catb'); if (!m) return;
    var open = !m.classList.contains('show');
    if (open) m.innerHTML = catMenu();
    m.classList.toggle('show', open); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  document.addEventListener('click', function (e) {
    var m = document.getElementById('pta-catm');
    if (m && m.classList.contains('show') && !e.target.closest('.pta-catw')) { m.classList.remove('show'); var cb = document.getElementById('pta-catb'); if (cb) cb.setAttribute('aria-expanded', 'false'); }
  });
  window.ptPickCat = function (b) {
    pickCat = b.getAttribute('data-v') || '';
    var l = document.getElementById('pta-catl'); if (l) l.textContent = pickCat ? catLabel(pickCat) : 'Alle';
    var m = document.getElementById('pta-catm'); if (m) m.classList.remove('show');
    var cb = document.getElementById('pta-catb'); if (cb) cb.setAttribute('aria-expanded', 'false');
    document.querySelectorAll('#pta-grid .pta-it').forEach(function (it) { it.style.display = !pickCat || it.getAttribute('data-c') === pickCat ? '' : 'none'; });
    var g = document.getElementById('pta-grid'); if (g) g.scrollTop = 0;
  };
  window.ptPickFilter = function () {};
  (function () {
    var st = document.createElement('style');
    st.textContent = '.pta-catw{position:relative;flex:0 0 auto;z-index:5}' +
      '.pta-catb{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;border:1.5px solid var(--border);background:var(--white,#fff);color:var(--text,#1B2230);border-radius:14px;padding:12px 16px;min-height:50px;font:inherit;font-size:1rem;cursor:pointer}' +
      '.pta-catb b{font-weight:900;color:var(--primary)}.pta-catb[aria-expanded=true] svg{transform:rotate(180deg)}' +
      '.pta-catm{display:none;position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--white,#fff);border:1px solid var(--border);border-radius:14px;box-shadow:0 14px 36px rgba(11,37,69,.22);max-height:52vh;overflow-y:auto;padding:6px}.pta-catm.show{display:block}' +
      '.pta-catm button{width:100%;display:flex;justify-content:space-between;align-items:center;border:0;background:none;color:inherit;font:inherit;font-size:1rem;font-weight:700;padding:13px 12px;border-radius:10px;cursor:pointer;min-height:48px;text-align:left}' +
      '.pta-catm button small{color:var(--muted);font-weight:700}.pta-catm button:hover{background:var(--primary-faint,#eff6ff)}.pta-catm button.on{background:var(--primary);color:#fff}.pta-catm button.on small{color:rgba(255,255,255,.8)}';
    document.head.appendChild(st);
  })();
  window.ptPickClose = function () { var ov = document.getElementById('pta-pick'); if (ov) ov.classList.remove('show'); };
  window.ptPickSave = function () {
    var p = patienten[cur.idx]; if (!p) return;
    var lib = DB.get('uebungen') || [], w = plan(p), have = {}, inLib = {};
    var today = new Date().toISOString().split('T')[0];
    lib.forEach(function (u) { inLib[u.name] = u; });
    if (w.on) allDays(p);
    var list = ulist(p).filter(function (u) {
      have[u.name] = 1;
      if (!inLib[u.name]) return true; // nicht mehr in der Bibliothek: bleibt, bis sie von Hand entfernt wird
      if (!w.on) return !!pick[u.name];
      if (pick[u.name]) { if (u.wd[w.day] == null) u.wd[w.day] = u.sets || inLib[u.name].sets || ''; } else delete u.wd[w.day];
      return Object.keys(u.wd).length > 0;
    });
    lib.forEach(function (u) {
      if (!pick[u.name] || have[u.name]) return; have[u.name] = 1;
      var n = { name: u.name, sets: u.sets, datum: today }; if (w.on) { n.wd = {}; n.wd[w.day] = u.sets || ''; }
      list.push(n);
    });
    p.uebungen = list;
    if (w.on && Object.keys(pick).length) w.ruhe = w.ruhe.filter(function (d) { return d !== w.day; });
    ptPickClose(); savePlan(p, w);
  };


  // ── Zugewiesene Übungen: hinzufügen / entfernen ──
  function sw(txt) { var m = String(txt || '').match(/(\d+)\s*(?:[x×]|sätze|saetze|sets?)\D{0,12}?(\d+)/i); return m ? [m[1], m[2]] : ['', '']; }
  window.ptRenderUeb = function (i) {
    var el = document.getElementById('pd-uebungen'), p = patienten[i]; if (!el || !p) return;
    var lib = []; try { lib = DB.get('uebungen') || []; } catch (e) {}
    var w = plan(p), list = ulist(p);
    if (!document.getElementById('pta-ueb-css')) { var st = document.createElement('style'); st.id = 'pta-ueb-css'; st.textContent =
      '.pta-ul{display:grid;gap:8px}.pta-ur{display:flex;align-items:center;gap:10px;background:var(--card,#fff);border:1px solid var(--border,#E3E8F0);border-radius:14px;padding:8px 10px}' +
      '.pta-ur img{width:64px;height:48px;border-radius:10px;object-fit:contain;background:#fff;flex-shrink:0}.pta-un{flex:1;min-width:0;font-weight:700;font-size:.9rem;line-height:1.25;overflow-wrap:anywhere}' +
      '.pta-sw{display:flex;align-items:center;gap:4px;flex-shrink:0}.pta-sw label{display:flex;flex-direction:column;align-items:center;font-size:.62rem;font-weight:700;color:var(--muted,#6B7486);text-transform:uppercase;letter-spacing:.03em}' +
      '.pta-sw input{width:48px;height:34px;border:1.5px solid var(--border,#E3E8F0);border-radius:9px;text-align:center;font:700 .95rem inherit;background:var(--bg,#F7F8FA);color:inherit;padding:0}' +
      '.pta-sw .pta-x{font-weight:800;color:var(--muted,#6B7486);margin-top:12px}' +
      '.pta-ur .pta-del{width:32px;height:32px;border:0;border-radius:9px;background:#FDECEC;color:#C0392B;display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;padding:0}' +
      WCSS +
      '@media(max-width:420px){.pta-ur{flex-wrap:wrap}.pta-un{flex-basis:calc(100% - 100px)}.pta-sw{margin-left:52px}}';
      document.head.appendChild(st); }
    function row(u, k) {
      var l = lib.filter(function (x) { return x.name === u.name; })[0] || {}, v = sw((w.on && u.wd && u.wd[w.day]) || u.sets || l.sets);
      return '<div class="pta-ur">' + (l.foto ? '<img src="' + esc(l.foto) + '" alt="">' : '') + '<span class="pta-un">' + esc(u.name) + '</span>' +
        '<span class="pta-sw"><label>Sätze<input type="number" inputmode="numeric" min="1" max="20" value="' + esc(v[0]) + '" onchange="ptSetSW(' + k + ',this,0)"></label><span class="pta-x">×</span>' +
        '<label>Wdh.<input type="number" inputmode="numeric" min="1" max="200" value="' + esc(v[1]) + '" onchange="ptSetSW(' + k + ',this,1)"></label></span>' +
        '<button type="button" class="pta-del" aria-label="Entfernen" title="Entfernen" onclick="ptRemoveUeb(' + k + ')"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    }
    function rows(d) { return list.map(function (u, k) { return d == null || !u.wd || u.wd[d] != null ? row(u, k) : ''; }).join(''); }
    var h = '<div class="ptw-seg" role="group"><button type="button" aria-pressed="' + !w.on + '" onclick="ptWMode(0)">Jeden Tag gleich</button><button type="button" aria-pressed="' + !!w.on + '" onclick="ptWMode(1)">Nach Wochentagen</button></div>';
    if (!w.on) {
      el.innerHTML = h + (list.length ? '<div class="pta-ul">' + rows(null) + '</div>' : '<p class="pta-mu">Noch keine Übungen zugewiesen.</p>') +
        '<button type="button" class="btn btn-primary btn-sm" style="margin-top:8px" onclick="ptPicker()">+ Übungen hinzufügen / ändern</button>';
      return;
    }
    var cnt7 = [0, 1, 2, 3, 4, 5, 6].map(function (d) { return list.filter(function (u) { return !u.wd || u.wd[d] != null; }).length; });
    var rest = function (d) { return w.ruhe.indexOf(d) >= 0; }, day = w.day, others = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return d !== day; });
    h += '<div class="ptw-days">' + cnt7.map(function (n, d) {
      return '<button type="button" class="' + (rest(d) ? 'r' : n ? 'f' : '') + '" aria-pressed="' + (d === day) + '" aria-label="' + dn(d) + '" onclick="ptWDay(' + d + ')"><b data-notr="1">' + dn(d, 1) + '</b><span>' + (rest(d) ? moon(15) : n || '–') + '</span></button>';
    }).join('') + '</div><div class="ptw-h"><b data-notr="1">' + dn(day) + '</b><button type="button" class="ptw-rest" aria-pressed="' + rest(day) + '" onclick="ptWRest()">' + moon(16) + '<span>Ruhetag</span></button></div>';
    if (rest(day)) {
      h += '<div class="ptw-free">' + moon(26) + '<div><b>Ruhetag</b><small>An diesem Tag sieht der Patient keine Übungen.</small>' + (cnt7[day] ? '<small>Die Übungen dieses Tages bleiben gespeichert.</small>' : '') + '</div></div>';
    } else if (cnt7[day]) {
      h += '<div class="pta-ul">' + rows(day) + '</div><div class="ptw-act"><button type="button" class="btn btn-primary btn-sm" onclick="ptPicker()">+ Übungen hinzufügen / ändern</button>' +
        '<button type="button" class="btn btn-outline btn-sm" aria-expanded="' + !!w.copy + '" onclick="ptWCopy()">Auf andere Tage kopieren</button></div>';
      if (w.copy) h += '<div class="ptw-copy"><b>An welchen Tagen wiederholen?</b><div class="ptw-chips">' + others.map(function (d) {
        return '<button type="button" data-notr="1" aria-pressed="' + !!w.sel[d] + '" onclick="ptWSel(' + d + ')">' + dn(d) + '</button>';
      }).join('') + '</div><small>Die Übungen der gewählten Tage werden ersetzt.</small><button type="button" class="btn btn-primary btn-sm" ' + (others.some(function (d) { return w.sel[d]; }) ? '' : 'disabled ') + 'onclick="ptWCopyGo()">Kopieren</button></div>';
    } else {
      var src = others.filter(function (d) { return cnt7[d] && !rest(d); });
      h += '<p class="pta-mu">Noch keine Übungen für diesen Tag.</p><div class="ptw-act"><button type="button" class="btn btn-primary btn-sm" onclick="ptPicker()">+ Übungen hinzufügen / ändern</button></div>' +
        (src.length ? '<div class="ptw-copy"><b>Übungen eines anderen Tages wiederholen:</b><div class="ptw-chips">' + src.map(function (d) { return '<button type="button" data-notr="1" onclick="ptWFrom(' + d + ')">' + dn(d) + '</button>'; }).join('') + '</div></div>' : '');
    }
    el.innerHTML = h;
  };

  // ── Wochenplan: Tage, Ruhetage, Tag kopieren (Datenform: siehe pp-woche.js) ──
  var WP = { p: null };
  var WCSS = '.ptw-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--silver,#EEF1F6);border-radius:14px;padding:4px;margin-bottom:12px}' +
    '.ptw-seg button{border:0;background:none;color:var(--muted,#6B7486);font:inherit;font-size:.88rem;font-weight:700;border-radius:11px;min-height:44px;padding:4px 8px;cursor:pointer}.ptw-seg button[aria-pressed=true]{background:var(--white,#fff);color:var(--text,#1B2230);box-shadow:0 1px 4px rgba(11,37,69,.16)}' +
    '.ptw-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-bottom:14px}.ptw-days button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:58px;padding:4px 0;border:1.5px solid var(--border,#E3E8F0);border-radius:13px;background:var(--white,#fff);color:var(--muted,#6B7486);font:inherit;cursor:pointer}' +
    '.ptw-days b{font-size:.84rem;color:var(--text,#1B2230)}.ptw-days span{font-size:.82rem;font-weight:700;height:18px;display:flex;align-items:center}.ptw-days .f span{color:var(--primary)}.ptw-days button[aria-pressed=true]{background:var(--primary);border-color:var(--primary)}.ptw-days button[aria-pressed=true] b,.ptw-days button[aria-pressed=true] span{color:#fff}' +
    '.ptw-h{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.ptw-h>b{font-size:1.1rem}.ptw-rest{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 16px;border-radius:99px;border:1.5px solid var(--border,#E3E8F0);background:var(--white,#fff);color:var(--text,#1B2230);font:inherit;font-size:.88rem;font-weight:700;cursor:pointer}.ptw-rest[aria-pressed=true]{background:var(--primary);border-color:var(--primary);color:#fff}' +
    '.ptw-free{display:flex;align-items:center;gap:14px;background:var(--silver,#EEF1F6);border-radius:14px;padding:16px}.ptw-free svg{flex:none;color:var(--primary)}.ptw-free small{display:block;color:var(--muted,#6B7486);font-size:.85rem;line-height:1.4}' +
    '.ptw-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.ptw-copy{display:grid;gap:10px;justify-items:start;border:1.5px solid var(--border,#E3E8F0);border-radius:14px;padding:14px;margin-top:10px}.ptw-copy>b{font-size:.92rem}.ptw-copy small{color:var(--muted,#6B7486);font-size:.82rem}.ptw-copy .btn[disabled]{opacity:.45;cursor:default}' +
    '.ptw-chips{display:flex;flex-wrap:wrap;gap:7px}.ptw-chips button{min-height:44px;padding:0 14px;border-radius:99px;border:1.5px solid var(--border,#E3E8F0);background:var(--white,#fff);color:var(--text,#1B2230);font:inherit;font-size:.88rem;font-weight:700;cursor:pointer}.ptw-chips button[aria-pressed=true]{background:var(--primary);border-color:var(--primary);color:#fff}' +
    '.ptw-seg button:focus-visible,.ptw-days button:focus-visible,.ptw-rest:focus-visible,.ptw-chips button:focus-visible{outline:3px solid var(--primary);outline-offset:2px}';
  function moon(n) { return '<svg width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'; }
  // Name des Wochentags in der Sprache der App (4.1.2027 = Montag)
  function dn(d, short) { var s = new Date(2027, 0, 4 + d, 12).toLocaleDateString((window.ppLang && ppLang.locale) || 'de-DE', { weekday: !short ? 'long' : window.ppLang && ppLang.lang === 'ar' ? 'narrow' : 'short' }).replace('.', ''); return esc(s.charAt(0).toUpperCase() + s.slice(1)); }
  function ulist(p) { return (p.uebungen || []).map(function (u) { return typeof u === 'string' ? { name: u } : u; }).filter(function (u) { return u && u.name; }); }
  function plan(p) {
    var it = ulist(p), sv = p.uebPlan || {};
    if (WP.p !== (p.id || pname(p))) WP = { p: p.id || pname(p), day: 0, copy: false, sel: {} };
    // Mit Übungen steht der Plan in den Übungen selbst (wird auch im Team geteilt), ohne Übungen in p.uebPlan
    WP.on = it.length ? PPWoche.weekly(it) : !!sv.on;
    WP.ruhe = it.length ? PPWoche.ruhe(it) : (sv.ruhe || []);
    return WP;
  }
  // Übungen ohne feste Tage gelten jeden Tag: vor dem Ändern auf alle sieben Tage schreiben
  function allDays(p) {
    var lib = []; try { lib = DB.get('uebungen') || []; } catch (e) {}
    p.uebungen = ulist(p); p.uebungen.forEach(function (u) {
      if (u.wd) return; var l = lib.filter(function (x) { return x.name === u.name; })[0] || {};
      u.wd = {}; for (var d = 0; d < 7; d++) u.wd[d] = u.sets || l.sets || '';
    });
  }
  function savePlan(p, w) {
    p.uebungen = ulist(p); p.uebungen.forEach(function (u) { if (w.on && w.ruhe.length) u.rd = w.ruhe.slice(); else delete u.rd; if (!w.on) delete u.wd; });
    p.uebPlan = { on: !!w.on, ruhe: w.on ? w.ruhe.slice() : [] };
    DB.set('patienten', patienten); ptRenderUeb(cur.idx); sendSoon();
  }
  function dropEmpty(p) { p.uebungen = ulist(p).filter(function (u) { return !u.wd || Object.keys(u.wd).length; }); }
  function copyDay(p, from, to) { ulist(p).forEach(function (u) { if (u.wd[from] != null) u.wd[to] = u.wd[from]; else delete u.wd[to]; }); }
  window.ptWMode = async function (on) {
    var i = cur.idx, p = patienten[i]; if (!p) return; var w = plan(p); if (!!on === !!w.on) return;
    if (!on && ulist(p).length && !await ppAsk('Wochenplan auflösen?\n\nAlle Übungen gelten dann jeden Tag. Die Einteilung nach Tagen und die Ruhetage gehen verloren.', { ok: 'Auflösen', del: 1 })) return;
    if (cur.idx !== i) return; w = plan(p);
    if (on) allDays(p);
    w.on = !!on; w.ruhe = []; w.copy = false; savePlan(p, w);
  };
  window.ptWDay = function (d) { var p = patienten[cur.idx]; if (!p) return; var w = plan(p); w.day = d; w.copy = false; w.sel = {}; ptRenderUeb(cur.idx); };
  window.ptWRest = function () {
    var p = patienten[cur.idx]; if (!p) return; var w = plan(p), k = w.ruhe.indexOf(w.day); allDays(p);
    if (k >= 0) w.ruhe.splice(k, 1); else w.ruhe.push(w.day); w.copy = false; savePlan(p, w);
  };
  window.ptWCopy = function () { var p = patienten[cur.idx]; if (!p) return; var w = plan(p); w.copy = !w.copy; w.sel = {}; ptRenderUeb(cur.idx); };
  window.ptWSel = function (d) { var p = patienten[cur.idx]; if (!p) return; var w = plan(p); w.sel[d] = !w.sel[d]; ptRenderUeb(cur.idx); };
  window.ptWCopyGo = function () {
    var p = patienten[cur.idx]; if (!p) return; var w = plan(p); allDays(p);
    for (var d = 0; d < 7; d++) if (d !== w.day && w.sel[d]) { copyDay(p, w.day, d); w.ruhe = w.ruhe.filter(function (x) { return x !== d; }); }
    dropEmpty(p); w.copy = false; w.sel = {}; savePlan(p, w);
  };
  window.ptWFrom = function (d) { var p = patienten[cur.idx]; if (!p) return; var w = plan(p); allDays(p); copyDay(p, d, w.day); dropEmpty(p); savePlan(p, w); };

  window.ptSetSW = function (k, inp, which) {
    var p = patienten[cur.idx]; if (!p || !p.uebungen || !p.uebungen[k]) return; var w = plan(p);
    if (w.on) allDays(p); else p.uebungen = ulist(p);
    var u = p.uebungen[k], lib = []; try { lib = DB.get('uebungen') || []; } catch (e) {}
    var l = lib.filter(function (x) { return x.name === u.name; })[0] || {}, v = sw((w.on && u.wd[w.day]) || u.sets || l.sets);
    v[which] = String(parseInt(inp.value, 10) || '');
    var tx = (v[0] || '?') + ' × ' + (v[1] || '?');
    if (w.on) u.wd[w.day] = tx; else u.sets = tx; // im Wochenplan nur dieser Tag
    DB.set('patienten', patienten); sendSoon();
  };
  window.ptRemoveUeb = function (k) {
    var p = patienten[cur.idx]; if (!p || !p.uebungen) return; var w = plan(p);
    if (w.on) { allDays(p); if (p.uebungen[k]) delete p.uebungen[k].wd[w.day]; dropEmpty(p); } else { p.uebungen = ulist(p); p.uebungen.splice(k, 1); }
    savePlan(p, w);
  };


  function linkify(h) { return h.replace(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9\-]+/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener" style="color:inherit;font-weight:800;text-decoration:underline">Videoanruf beitreten</a>'; }); }
  function roomFor(l) { return 'PhysioPro-' + String(l.id).replace(/-/g, '').slice(0, 20); }
  window.ptVideo = function () {
    var l = cur.link, c = sb(); if (!l || !hasVid(l)) return;
    var url = VIDEO_BASE + roomFor(l);
    if (window.ppVideo) ppVideo(url, l.patient_name || ''); else window.open(url, '_blank', 'noopener');
    c.from('pt_messages').insert({ link_id: l.id, from_physio: true, body: '📹 Videoanruf: ' + url }).select('id').single().then(function (r) {
      if (r.data) c.functions.invoke('push', { body: { message_id: r.data.id } }).catch(function () {});
      loadChat();
    });
  };

  // ── Therapie vom Patienten beendet: kommende Termine automatisch aus dem Kalender löschen ──
  function ptAutoCancel() {
    var c = sb(); if (!c || typeof termine === 'undefined') return;
    c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) return;
      c.from('pt_links').select('id, patient_key, patient_name, ended_at').eq('physio_id', (window.ppPraxisOwner && ppPraxisOwner()) || s.data.session.user.id).eq('active', false).not('ended_at', 'is', null).then(function (r) {
        if (!r.data || !r.data.length) return;
        var now = new Date(), today = dkey(now), hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2), removed = [];
        r.data.forEach(function (l) {
          var names = [l.patient_key, l.patient_name].filter(Boolean).map(function (x) { return String(x).trim().toLowerCase(); });
          var from = dkey(new Date(l.ended_at));
          for (var i = termine.length - 1; i >= 0; i--) {
            var t = termine[i]; if (!t || !t.datum) continue;
            if (names.indexOf(String(t.patient || '').trim().toLowerCase()) < 0) continue;
            var future = t.datum > today || (t.datum === today && String(t.uhrzeit || '') >= hm);
            if (!future || t.datum < from || t.status === 'abgeschlossen') continue;
            removed.push(t.patient + ' (' + t.datum.split('-').reverse().join('.') + ' ' + (t.uhrzeit || '') + ')');
            termine.splice(i, 1);
          }
        });
        if (!removed.length) return;
        DB.set('termine', termine);
        try { updateDashboard(); } catch (e) {}
        try { renderDashWeek(); } catch (e) {}
        try { renderCalendar(); } catch (e) {}
        try { if (window.renderStart) renderStart(); } catch (e) {}
        var n = document.createElement('div');
        n.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:99999;background:#B42318;color:#fff;border-radius:14px;padding:12px 16px;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:92vw;font-size:.9rem;line-height:1.4';
        n.textContent = '🛑 Therapie beendet – ' + removed.length + ' Termin' + (removed.length > 1 ? 'e' : '') + ' gelöscht: ' + removed.slice(0, 3).join(', ') + (removed.length > 3 ? ' …' : '');
        n.onclick = function () { n.remove(); }; document.body.appendChild(n); setTimeout(function () { n.remove(); }, 12000);
      });
    });
  }
  setTimeout(ptAutoCancel, 6000); setInterval(ptAutoCancel, 60000);

  // ── Termine automatisch an die Patienten-App senden ──
  var syncT = null, dbset = null;
  function pad(t) { var p = String(t || '').split(':'); return ('0' + (p[0] || '0')).slice(-2) + ':' + ('0' + (p[1] || '0')).slice(-2); }
  window.ptSyncAppts = function () {
    var c = sb(); if (!c) return;
    c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) return;
      c.from('pt_links').select('id, patient_key').eq('physio_id', (window.ppPraxisOwner && ppPraxisOwner()) || s.data.session.user.id).eq('active', true).then(function (lr) {
        if (lr.error || !lr.data || !lr.data.length) return;
        var today = new Date(); var d0 = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
        var all = []; try { all = DB.get('termine') || []; } catch (e) {}
        // Im Kalender angelegter Video-Termin: Raum vergeben, damit beide beitreten können
        var nr = false; all.forEach(function (t) { if (t && !t.video_room && t.datum >= d0 && window.ppIsVideo && ppIsVideo(t)) { var a = new Uint8Array(12); crypto.getRandomValues(a); t.video_room = 'PhysioPro-' + [].map.call(a, function (x) { return ('0' + x.toString(36)).slice(-2); }).join('').slice(0, 20); nr = true; } });
        if (nr) { try { termine = all; } catch (e) {} dbset.call(DB, 'termine', all); }
        var ids = lr.data.map(function (l) { return l.id; });
        var rows = [];
        lr.data.forEach(function (l) {
          all.forEach(function (t) {
            if (!t || (t.link_id ? t.link_id !== l.id : t.patient !== l.patient_key) || !t.datum || t.datum < d0 || t.status === 'abgesagt') return;
            rows.push({ link_id: l.id, datum: t.datum, zeit: pad(t.uhrzeit), dauer: parseInt(t.dauer, 10) || 30, art: t.art || 'Termin', hausbesuch: !!t.hausbesuch, video: !!(t.video_room && window.ppIsVideo && ppIsVideo(t)), room: (window.ppIsVideo && ppIsVideo(t) && t.video_room) || null, source: 'praxis' });
          });
        });
        c.from('pt_appts').delete().in('link_id', ids).eq('source', 'praxis').then(function () {
          // vom Patienten gebuchte Termine löschen, sobald sie in PhysioPro übernommen sind (oder vorbei)
          Promise.all([
            c.from('pt_appts').select('id, link_id, datum, zeit, created_at').in('link_id', ids).eq('source', 'app'),
            c.from('buchungen').select('link_id, datum, zeit').eq('imported', false)
          ]).then(function (rr) {
            var ar = rr[0], open = (rr[1] && rr[1].data) || [], old = Date.now() - 3 * 60000;
            // Vom Patienten gebuchte Termine aus der App nehmen, wenn sie vorbei sind, in PhysioPro übernommen wurden
            // oder in PhysioPro abgesagt/gelöscht wurden (keine offene Buchung und kein aktiver Termin mehr zu dieser Zeit)
            var drop = (ar.data || []).filter(function (a) {
              if (a.datum < d0) return true;
              if (rows.some(function (r) { return r.link_id === a.link_id && r.datum === a.datum && r.zeit === pad(a.zeit); })) return true;
              if (new Date(a.created_at).getTime() > old) return false;
              if (open.some(function (b) { return b.datum === a.datum && pad(b.zeit) === pad(a.zeit) && (!b.link_id || b.link_id === a.link_id); })) return false;
              return !all.some(function (t) { return t && t.datum === a.datum && pad(t.uhrzeit) === pad(a.zeit) && t.status !== 'abgesagt'; });
            }).map(function (a) { return a.id; });
            var next = function () { if (rows.length) c.from('pt_appts').insert(rows).then(function () {}); };
            if (drop.length) c.from('pt_appts').delete().in('id', drop).then(next); else next();
          });
        });
      });
    });
  };
  if (typeof DB !== 'undefined' && DB.set) {
    dbset = DB.set;
    DB.set = function (k) { var r = dbset.apply(this, arguments); if (k === 'termine') { clearTimeout(syncT); syncT = setTimeout(ptSyncAppts, 2500); } return r; };
  }
  setTimeout(ptSyncAppts, 5000);


  // ── Absagen / Verschieben aus der Patienten-App automatisch in den Kalender übernehmen ──
  function apDone() { try { return JSON.parse(localStorage.getItem('pp_appt_done') || '[]'); } catch (e) { return []; } }
  function apToast(txt, bad) {
    var n = document.createElement('div');
    n.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:99999;background:' + (bad ? '#B45309' : '#1B2230') + ';color:#fff;border-radius:16px;padding:12px 16px;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:92vw;font-size:.9rem;line-height:1.4;cursor:pointer';
    n.textContent = txt; n.onclick = function () { n.remove(); }; document.body.appendChild(n); setTimeout(function () { n.remove(); }, 9000);
  }
  function apMin(t) { var p = String(t || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  window.ptApptInbox = function () {
    var c = sb(); if (!c || typeof termine === 'undefined') return;
    c.auth.getSession().then(function (ss) {
      if (!ss.data || !ss.data.session) return;
      var uid = (window.ppPraxisOwner && ppPraxisOwner()) || ss.data.session.user.id;
      c.from('pt_links').select('id, patient_key').eq('physio_id', uid).then(function (lr) {
        var L = lr.data || []; if (!L.length) return;
        var names = {}; L.forEach(function (l) { names[l.id] = l.patient_key; });
        var since = new Date(Date.now() - 14 * 864e5).toISOString();
        c.from('pt_messages').select('id, link_id, file_name, created_at').eq('file_type', 'appt').eq('from_physio', false).gte('created_at', since).in('link_id', L.map(function (l) { return l.id; })).order('created_at').then(function (r) {
          var done = apDone(), changed = false;
          (r.data || []).forEach(function (m) {
            if (done.indexOf(String(m.id)) >= 0) return;
            done.push(String(m.id));
            var info = {}; try { info = JSON.parse(m.file_name || '{}'); } catch (e) { return; }
            var who = names[m.link_id] || '', idx = -1;
            termine.forEach(function (t, i) { if (idx < 0 && t && t.patient === who && t.datum === info.datum && pad(t.uhrzeit) === pad(info.zeit) && t.status !== 'abgesagt') idx = i; });
            if (idx < 0) return;
            var t = termine[idx], d = info.datum.split('-').reverse().join('.');
            if (info.act === 'cancel') {
              t.status = 'abgesagt'; changed = true;
              apToast('❌ ' + who + ' hat den Termin am ' + d + ' um ' + pad(info.zeit) + ' abgesagt – im Kalender eingetragen.');
              try { if (window.ppMailTermin) ppMailTermin('abgesagt', [t]); } catch (e) {}
            } else if (info.act === 'move' && info.neu_datum && info.neu_zeit) {
              var s0 = apMin(info.neu_zeit), e0 = s0 + (parseInt(t.dauer, 10) || 30);
              var clash = termine.some(function (o, j) { if (j === idx || !o || o.datum !== info.neu_datum || o.status === 'abgesagt') return false; var s1 = apMin(o.uhrzeit), e1 = s1 + (parseInt(o.dauer, 10) || 30); return s0 < e1 && s1 < e0; });
              var nd = info.neu_datum.split('-').reverse().join('.');
              if (clash) { apToast('🔁 ' + who + ' möchte den Termin vom ' + d + ' auf ' + nd + ' ' + info.neu_zeit + ' verschieben – dort ist schon etwas eingetragen. Bitte im Chat klären.', true); return; }
              t.datum = info.neu_datum; t.uhrzeit = pad(info.neu_zeit); changed = true;
              apToast('🔁 ' + who + ': Termin vom ' + d + ' auf ' + nd + ' um ' + pad(info.neu_zeit) + ' verschoben – im Kalender eingetragen.');
              try { if (window.ppMailTermin) ppMailTermin('geaendert', [t]); } catch (e) {}
            }
          });
          try { localStorage.setItem('pp_appt_done', JSON.stringify(done.slice(-300))); } catch (e) {}
          if (changed) {
            DB.set('termine', termine);
            try { renderCalendar(); } catch (e) {} try { renderDashWeek(); } catch (e) {} try { if (window.renderStart) renderStart(); } catch (e) {} try { updateDashboard(); } catch (e) {}
          }
        });
      });
    });
  };
  setTimeout(ptApptInbox, 7000); setInterval(ptApptInbox, 30000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(ptApptInbox, 800); });

  // ── Eingehender Videoanruf vom Patienten ──
  var seenCalls = {}, linkIds = null, linkNames = {};
  function callPoll() {
    var c = sb(); if (!c || document.visibilityState !== 'visible') return;
    var since = new Date(Date.now() - 90000).toISOString();
    var go = function () {
      if (!linkIds || !linkIds.length) return;
      c.from('pt_messages').select('id, link_id, body, created_at').eq('from_physio', false).like('body', '📹%').gte('created_at', since).in('link_id', linkIds).order('created_at', { ascending: false }).limit(1).then(function (r) {
        var m = r.data && r.data[0]; if (!m || seenCalls[m.id]) return; seenCalls[m.id] = 1;
        var u = (String(m.body).match(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9-]+/) || [''])[0]; if (!u) return;
        var ov = document.getElementById('pta-call');
        if (!ov) { ov = document.createElement('div'); ov.id = 'pta-call'; ov.className = 'pta-ov'; document.body.appendChild(ov); }
        ov.innerHTML = '<div class="pta-pk" style="max-width:360px;text-align:center;align-items:center;gap:14px;padding:28px"><div style="width:84px;height:84px;border-radius:50%;background:var(--primary);color:#fff;display:flex;align-items:center;justify-content:center;font-size:2.2rem">📞</div>' +
          '<b style="font-size:1.25rem">Videoanruf von ' + esc((linkNames[m.link_id] || 'Patient')) + '</b>' +
          '<a class="btn btn-primary" style="width:100%;justify-content:center" target="_blank" rel="noopener" href="' + esc(u) + '" onclick="document.getElementById(\'pta-call\').classList.remove(\'show\')">Annehmen</a>' +
          '<button class="btn btn-outline" style="width:100%" onclick="document.getElementById(\'pta-call\').classList.remove(\'show\')">Ablehnen</button></div>';
        ov.classList.add('show');
        try { new Notification('📞 Videoanruf von ' + (linkNames[m.link_id] || 'Patient')); } catch (e) {}
      });
    };
    if (linkIds) return go();
    c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) return;
      c.from('pt_links').select('id, patient_name').eq('physio_id', (window.ppPraxisOwner && ppPraxisOwner()) || s.data.session.user.id).then(function (lr) {
        linkIds = (lr.data || []).map(function (l) { linkNames[l.id] = l.patient_name; return l.id; }); go();
      });
    });
  }
  setInterval(callPoll, 8000);

  // Akte: Bereich nach dem Rendern ergänzen
  if (typeof renderPatientDetail === 'function') {
    var rpd = renderPatientDetail;
    renderPatientDetail = function () { var r = rpd.apply(this, arguments); try { ptRenderUeb(currentPatientDetailIdx); ptRender(currentPatientDetailIdx); } catch (e) {} return r; };
  }

  // ── Ungelesene Nachrichten (für die Startseite) ──
  window.ptUnread = [];
  window.ptCheckUnread = function () {
    var c = sb(); if (!c) return;
    c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) return;
      c.from('pt_links').select('id, patient_name, patient_key').eq('physio_id', (window.ppPraxisOwner && ppPraxisOwner()) || s.data.session.user.id).then(function (lr) {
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
    if (i < 0) { alert('Patient „{0}“ nicht gefunden.', [key]); return; }
    openPatientDetail(i);
    setTimeout(function () { var el = document.getElementById('pd-app'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 600);
  };
  setTimeout(ptCheckUnread, 2500);
  setInterval(function () { if (document.visibilityState === 'visible') ptCheckUnread(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ptCheckUnread(); });
  // Aus einer Benachrichtigung geöffnet: /beta/?chat=<id>
  var q = new URLSearchParams(location.search).get('chat');
  if (q) { try { var u = new URL(location.href); u.searchParams.delete('chat'); history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash); } catch (e) {} }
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
      return (location.pathname.indexOf('/beta/') === 0 ? navigator.serviceWorker.register('push-sw.js', { scope: './' }) : navigator.serviceWorker.register('/sw.js')).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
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

  // Gleich nach dem Anmelden fragen, ob Benachrichtigungen an sein sollen (Später = 3 Tage Ruhe)
  (function () {
    var tries = 0;
    function logged() { try { return !!localStorage.getItem('sb-unqodusmfnioetpcexab-auth-token'); } catch (e) { return false; } }
    function blocked() { return !!document.getElementById('pplg') || !!document.querySelector('.modal-overlay.show'); }
    function check() {
      if (++tries > 40) return;
      if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'default') return;
      try { if (Date.now() - Number(localStorage.getItem('pp_push_later') || 0) < 3 * 86400000) return; } catch (e) {}
      if (!logged() || blocked() || !sb()) { setTimeout(check, 3000); return; }
      var o = document.createElement('div'); o.id = 'pp-pushov';
      o.innerHTML = '<div class="pp-psh" role="dialog" aria-modal="true"><div class="pp-pic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg></div>' +
        '<h3>Benachrichtigungen einschalten</h3><p>Damit du sofort siehst, wenn Patienten schreiben, Termine buchen oder absagen.</p><button type="button" class="pp-pgo">Einschalten</button><button type="button" class="pp-plater">Später</button></div>';
      var st = document.createElement('style');
      st.textContent = '#pp-pushov{position:fixed;inset:0;z-index:100001;background:rgba(11,25,55,.55);display:flex;align-items:flex-end;justify-content:center}@media(min-width:600px){#pp-pushov{align-items:center}}' +
        '#pp-pushov .pp-psh{background:#fff;color:#142A45;width:100%;max-width:420px;border-radius:26px 26px 0 0;padding:26px 22px calc(22px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;gap:10px;text-align:center}@media(min-width:600px){#pp-pushov .pp-psh{border-radius:26px}}' +
        '#pp-pushov .pp-pic{width:64px;height:64px;border-radius:20px;background:#EEF4FF;color:#2A6EF2;display:flex;align-items:center;justify-content:center;margin:0 auto}#pp-pushov h3{margin:4px 0 0;font-size:1.25rem}#pp-pushov p{margin:0 0 6px;color:#5A6788;line-height:1.45}' +
        '#pp-pushov button{min-height:50px;border-radius:16px;font:inherit;font-weight:800;font-size:1rem;cursor:pointer}#pp-pushov .pp-pgo{border:0;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff}#pp-pushov .pp-plater{border:1.5px solid #E1E7F2;background:#fff;color:#142A45}' +
        '[data-theme=dark] #pp-pushov .pp-psh{background:#18213A;color:#EAF0FF}[data-theme=dark] #pp-pushov .pp-plater{background:#111A2E;color:#EAF0FF;border-color:#2B3445}';
      document.head.appendChild(st); document.body.appendChild(o);
      o.addEventListener('click', function (e) {
        if (e.target.closest('.pp-pgo')) { o.remove(); window.ptEnablePush(); return; }
        if (e.target === o || e.target.closest('.pp-plater')) { try { localStorage.setItem('pp_push_later', String(Date.now())); } catch (x) {} o.remove(); }
      });
    }
    setTimeout(check, 4000);
  })();
})();
