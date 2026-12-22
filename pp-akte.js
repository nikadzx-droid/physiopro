// PhysioPro – Patientenakte übersichtlich: Kopf mit Schnellaktionen + Reiter (Übersicht, Übungen, Befund, App & Chat, Dokumente, Rechnungen)
(function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ic = function (p, s) { return '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var I = {
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    msg: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
  };
  var TABS = [['ueb', 'Übersicht'], ['prot', 'Protokoll'], ['ex', 'Übungen'], ['fort', 'Fortschritt'], ['app', 'App & Chat'], ['dok', 'Dokumente'], ['rech', 'Rechnungen']];
  var cur = 'ueb', lastIdx = null, built = false, panes = {};

  var css = document.createElement('style');
  css.textContent = [
    '#patient-detail-overlay .modal{padding:0!important;max-width:720px!important}',
    '#patient-detail-overlay .modal-header{position:sticky;top:0;z-index:3;background:var(--white,#fff);margin:0!important;padding:16px 18px 0!important;border:0!important;display:block!important}',
    '#patient-detail-overlay .modal-header>div:not(#pda-hero):not(.pda-tabs){display:none!important}',
    '#patient-detail-overlay .modal-header>h3{display:none}',
    '.pda-top{display:flex;align-items:center;gap:12px}',
    '.pda-av{width:52px;height:52px;border-radius:16px;background:#E6EEFF;color:#2F66F0;font-weight:800;font-size:1.15rem;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
    '.pda-nm{flex:1;min-width:0}.pda-nm b{display:block;font-size:1.25rem;font-weight:800;color:var(--navy,#1B2230);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pda-nm span{display:block;color:var(--muted);font-size:.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pda-x{width:40px;height:40px;border-radius:12px;border:1px solid var(--border);background:var(--white,#fff);font-size:1.3rem;cursor:pointer;color:inherit;flex-shrink:0}',
    '.pda-acts{display:flex;gap:8px;margin:12px 0 10px;overflow-x:auto;scrollbar-width:none}.pda-acts::-webkit-scrollbar{display:none}',
    '.pda-acts a,.pda-acts button{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--border);background:var(--white,#fff);color:var(--navy,#1B2230);font:inherit;font-size:.85rem;font-weight:700;cursor:pointer;text-decoration:none;white-space:nowrap}',
    '.pda-acts .pri{background:#2F66F0;border-color:#2F66F0;color:#fff}',
    '.pda-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--border);margin:0 -18px;padding:0 14px}.pda-tabs::-webkit-scrollbar{display:none}',
    '.pda-tabs button{flex:none;border:0;background:none;font:inherit;font-size:.9rem;font-weight:700;color:var(--muted);padding:10px 10px 12px;border-bottom:3px solid transparent;cursor:pointer;white-space:nowrap}',
    '.pda-tabs button.on{color:#2F66F0;border-bottom-color:#2F66F0}.pda-tabs i{font-style:normal;font-size:.72rem;background:#E6EEFF;color:#2F66F0;border-radius:999px;padding:1px 7px;margin-left:5px}',
    '.pda-pane{display:none;padding:18px;min-height:300px}.pda-pane.on{display:block}',
    '.pda-pane>div{margin-bottom:18px}',
    '#pd-info>div{background:var(--white,#fff)!important;border:1px solid var(--border);border-radius:16px!important;gap:12px 16px!important}',
    '.pda-empty{color:var(--muted);font-size:.9rem}',
    '[data-theme="dark"] #patient-detail-overlay .modal-header{background:var(--pd-card,#1E2438)}[data-theme="dark"] .pda-av{background:#1B2B47;color:#3F6FE8}[data-theme="dark"] .pda-acts .pri{background:#3F6FE8;color:#FFFFFF}'
  ].join('\n');
  document.head.appendChild(css);

  function build() {
    if (built) return true;
    var ov = document.getElementById('patient-detail-overlay'); if (!ov) return false;
    var modal = ov.querySelector('.modal'), head = modal && modal.querySelector('.modal-header');
    var info = document.getElementById('pd-info'), rez = document.getElementById('pd-rezepte'), ueb = document.getElementById('pd-uebungen'),
      app = document.getElementById('pd-app'), rech = document.getElementById('pd-rechnungen'), dok = document.getElementById('pd-dokumente');
    if (!modal || !head || !info || !rez || !ueb || !rech || !dok) return false;
    var hero = document.createElement('div'); hero.id = 'pda-hero'; head.appendChild(hero);
    var tabs = document.createElement('div'); tabs.className = 'pda-tabs'; tabs.setAttribute('role', 'tablist'); head.appendChild(tabs);
    TABS.forEach(function (t) { var p = document.createElement('div'); p.className = 'pda-pane'; p.setAttribute('data-pane', t[0]); p.setAttribute('role', 'tabpanel'); modal.appendChild(p); panes[t[0]] = p; });
    var ther = document.getElementById('pd-ther'); if (ther) panes.ueb.appendChild(ther);
    panes.ueb.appendChild(info); panes.ueb.appendChild(rez.parentNode);
    panes.ex.appendChild(ueb.parentNode);
    if (app) panes.app.appendChild(app);
    panes.dok.appendChild(dok.parentNode);
    panes.rech.appendChild(rech.parentNode);
    // Was sonst noch im Fenster steht (ältere Bereiche) kommt in die Übersicht
    [].slice.call(modal.children).forEach(function (el) { if (el !== head && !el.classList.contains('pda-pane') && !/^(SCRIPT|STYLE)$/.test(el.tagName)) panes.ueb.appendChild(el); });
    tabs.addEventListener('click', function (e) { var b = e.target.closest('button[data-t]'); if (b) show(b.getAttribute('data-t')); });
    built = true; return true;
  }
  function show(t) {
    cur = t;
    Object.keys(panes).forEach(function (k) { panes[k].classList.toggle('on', k === t); });
    [].forEach.call(document.querySelectorAll('.pda-tabs button'), function (b) { var on = b.getAttribute('data-t') === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var m = document.querySelector('#patient-detail-overlay .modal'); if (m) m.scrollTop = 0;
  }
  window.pdaShow = function (t) { if (t === 'bef') t = 'prot'; show(t); };
  // Chat mit dem Patienten in der App öffnen
  window.pdaChat = function () {
    var p; try { p = patienten[currentPatientDetailIdx]; } catch (e) { return; }
    var name = ((p && p.vorname || '') + ' ' + (p && p.nachname || '')).trim(), c = window.PhysioSB;
    var notYet = function () { show('app'); alert('{0} nutzt die Patienten-App noch nicht. Lade sie oder ihn hier unter „Patienten-App“ ein – danach könnt ihr chatten.', [name]); };
    if (!c || typeof window.ppChatFor !== 'function') return notYet();
    c.auth.getSession().then(function (ss) {
    var uid = (window.ppPraxisOwner && ppPraxisOwner()) || (ss.data && ss.data.session && ss.data.session.user.id);
    c.from('pt_links').select('id, patient_key, patient_name, active').eq('physio_id', uid).or('patient_key.eq."' + name.replace(/"/g, '') + '",patient_name.eq."' + name.replace(/"/g, '') + '"').then(function (r) {
      var l = (r.data || []).filter(function (x) { return x.active !== false; })[0];
      if (!l) return notYet();
      try { closePatientDetail(); } catch (e) {}
      window.ppChat ? ppChat(l.id) : ppChatFor(name);
    });
    });
  };
  function wa(tel) { var d = String(tel || '').replace(/[^\d+]/g, ''); if (!d) return ''; if (d.indexOf('+') === 0) d = d.slice(1); else if (d.indexOf('00') === 0) d = d.slice(2); else if (d.indexOf('0') === 0) d = '49' + d.slice(1); return 'https://wa.me/' + d; }
  function age(geb) { if (!geb) return ''; var b = new Date(geb + 'T00:00:00'), n = new Date(); var a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return isNaN(a) ? '' : a + ' J.'; }
  function after() {
    if (!build()) return;
    var i; try { i = currentPatientDetailIdx; } catch (e) { return; }
    var p; try { p = patienten[i]; } catch (e) { return; }
    if (!p) return;
    if (i !== lastIdx) { cur = 'ueb'; lastIdx = i; }
    var name = ((p.vorname || '') + ' ' + (p.nachname || '')).trim() || 'Patient';
    var ini = name.split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase();
    var sub = [p.diagnose, age(p.geb)].filter(Boolean).join(' · ') || 'Keine Diagnose eingetragen';
    var w = wa(p.telefon);
    document.getElementById('pda-hero').innerHTML = '<div class="pda-top"><div class="pda-av">' + esc(ini) + '</div><div class="pda-nm"><b>' + esc(name) + '</b><span>' + esc(sub) + '</span></div>' +
      '<button type="button" class="pda-x" onclick="closePatientDetail()" aria-label="Schließen">×</button></div>' +
      '<div class="pda-acts"><button type="button" class="pri" onclick="terminFromDetail()">' + ic(I.cal) + 'Termin</button>' +
      '<button type="button" onclick="editPatientFromDetail()">' + ic(I.pen) + 'Bearbeiten</button>' +
      (window.ppPatAdresse && ppPatAdresse(p) ? '<button type="button" onclick="ppRoute(ppPatAdresse(patienten[' + i + ']))">' + ic('<path d="M3 11l19-9-9 19-2-8z"/>') + 'Route</button>' : '') +
      '<button type="button" onclick="pdaChat()">' + ic(I.chat) + 'Chat</button>' +
      (p.telefon ? '<a href="tel:' + esc(String(p.telefon).replace(/\s/g, '')) + '">' + ic(I.tel) + 'Anrufen</a>' : '') +
      (w ? '<a href="' + esc(w) + '" target="_blank" rel="noopener">' + ic(I.msg) + 'WhatsApp</a>' : '') +
      (p.email ? '<a href="mailto:' + esc(p.email) + '">' + ic(I.mail) + 'E-Mail</a>' : '') +
      '</div>';
    // Befund-Bereich (von pp-befund.js) in seinen Reiter
    var bild = document.getElementById('pd-bild'); if (bild && bild.parentNode !== panes.prot) panes.prot.appendChild(bild);
    try { if (window.ppAkteProt) ppAkteProt(panes.prot, i); if (window.ppAkteFort) ppAkteFort(panes.fort, i); } catch (e) { console.warn(e); }
    var ex = (p.uebungen || []).length, dk = (p.dokumente || []).length, rz = (p.rezepte || []).length, bf = (p.bildgebung || []).length;
    var np = 0; try { var nmK = ((p.vorname || '') + ' ' + (p.nachname || '')).trim().toLowerCase(); np = (DB.get('protokolle') || []).filter(function (x) { return ((x.vorname || '') + ' ' + (x.nachname || '')).trim().toLowerCase() === nmK; }).length; } catch (e) {}
    var cnt = { ex: ex, dok: dk, prot: np + bf };
    document.querySelector('.pda-tabs').innerHTML = TABS.map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '">' + t[1] + (cnt[t[0]] ? '<i>' + cnt[t[0]] + '</i>' : '') + '</button>'; }).join('');
    show(cur);
  }

  // Unterschriebene Dokumente aus der Patienten-App automatisch im Reiter „Dokumente“
  (function hookDok() {
    if (typeof window.renderPatientDokumente !== 'function') return setTimeout(hookDok, 400);
    var orig = window.renderPatientDokumente;
    window.renderPatientDokumente = function () {
      var r = orig.apply(this, arguments);
      try { signedDocs(); } catch (e) {}
      return r;
    };
    try { renderPatientDokumente = window.renderPatientDokumente; } catch (e) {}
  })();
  function signedDocs() {
    var el = document.getElementById('pd-dokumente'); if (!el) return;
    var p; try { p = patienten[currentPatientDetailIdx]; } catch (e) { return; }
    var c = window.PhysioSB; if (!p || !c) return;
    var name = ((p.vorname || '') + ' ' + (p.nachname || '')).trim().replace(/"/g, ''), key = currentPatientDetailIdx;
    var box = document.getElementById('pda-signed'); if (!box) { box = document.createElement('div'); box.id = 'pda-signed'; el.parentNode.insertBefore(box, el); }
    c.auth.getSession().then(function (ss) {
      var uid = (window.ppPraxisOwner && ppPraxisOwner()) || (ss.data && ss.data.session && ss.data.session.user.id); if (!uid) return;
      c.from('pt_links').select('id').eq('physio_id', uid).or('patient_key.eq."' + name + '",patient_name.eq."' + name + '"').then(function (r) {
        var ids = (r.data || []).map(function (x) { return x.id; });
        if (!ids.length) { box.innerHTML = ''; return; }
        c.from('pt_consents').select('id, link_id, title, kind, signed_name, accepted_at').in('link_id', ids).order('accepted_at', { ascending: false }).then(function (q) {
          if (key !== currentPatientDetailIdx) return;
          var rows = q.data || [];
          box.innerHTML = rows.length ? '<div style="background:#E6EEFF;border-radius:16px;padding:12px 14px;margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><b>In der App unterschrieben</b><button class="btn btn-primary btn-sm" onclick="ppConsentPrint(\'' + rows[0].link_id + '\',\'all\')">Alle drucken</button></div>' +
            rows.map(function (x) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-top:1px solid rgba(47,102,240,.15)"><span>✍️ <b>' + String(x.title || x.kind).replace(/</g, '&lt;') + '</b> <small style="color:var(--muted)">· ' + new Date(x.accepted_at).toLocaleDateString('de-DE') + '</small></span><button class="btn btn-outline btn-xs" onclick="ppConsentPrint(\'' + x.link_id + '\',\'' + x.id + '\')">Öffnen / Drucken</button></div>'; }).join('') + '</div>' : '';
        });
      });
    });
  }
  (function hook() {
    if (typeof window.renderPatientDetail !== 'function' || !document.getElementById('pd-info')) return setTimeout(hook, 300);
    var orig = window.renderPatientDetail;
    window.renderPatientDetail = function () { var r = orig.apply(this, arguments); try { after(); } catch (e) { console.warn(e); } return r; };
    try { renderPatientDetail = window.renderPatientDetail; } catch (e) {}
    // Aus dem Chat / einer Benachrichtigung: direkt den Reiter „App & Chat“
    var ob = window.ptOpenByKey;
    if (typeof ob === 'function') window.ptOpenByKey = function () { var r = ob.apply(this, arguments); setTimeout(function () { show('app'); }, 50); return r; };
  })();
})();
