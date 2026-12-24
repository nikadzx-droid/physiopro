/* PhysioPro – Praxis mit mehreren Therapeut:innen.
   Chef:in: legt die Praxis an, gibt Therapeut:innen frei, weist Patient:innen zu.
   Therapeut:in: sieht nur zugewiesene Patient:innen (Server-Regeln in supabase/praxis.sql),
   dokumentiert Protokolle, gibt Übungen, chattet – keine Termine, Rechnungen, Praxisdaten usw. */
(function () {
  var KINDS = { patient: 'patienten', termin: 'termine', protokoll: 'protokolle' };
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sb() { return window.PhysioSB; }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function arr(k) { try { var a = JSON.parse(localStorage.getItem('physio_' + k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  var rawSet = Storage.prototype.setItem.bind(localStorage); // ohne Cloud-Sync (für Therapeut:innen)
  function hash(o) { var s = JSON.stringify(o) || '', h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return h + ':' + s.length; }
  function keyOf(kind, x) {
    if (!x) return '';
    if (kind === 'termin') return String(x.patient || '').trim();
    if (kind === 'protokoll' && x.patient) return String(x.patient).trim();
    return ((x.vorname || '') + ' ' + (x.nachname || '')).trim();
  }
  function toast(msg, bad) {
    var t = document.getElementById('pp-prxtoast');
    if (!t) { t = document.createElement('div'); t.id = 'pp-prxtoast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = (bad ? 'bad ' : '') + 'show';
    clearTimeout(t._h); t._h = setTimeout(function () { t.className = bad ? 'bad' : ''; }, 4500);
  }

  var P = ls('pp_praxis') || null; // { role: 'chef'|'therapeut'|'offen', praxis_id, owner, name, code }
  window.ppPraxis = function () { return P; };
  window.ppPraxisOwner = function () { return P && P.role === 'therapeut' ? P.owner : null; };
  var isTher = !!(P && P.role === 'therapeut');
  if (isTher) document.documentElement.classList.add('pp-ther');

  // ── Rolle vom Server holen ──
  function loadRole() {
    var c = sb(); if (!c) return Promise.resolve();
    return c.auth.getSession().then(function (s) {
      var u = s.data && s.data.session && s.data.session.user; if (!u) return;
      return Promise.all([
        c.from('praxen').select('id, owner, name, code').eq('owner', u.id).maybeSingle(),
        c.from('praxis_mitglieder').select('praxis_id, status, praxen(id, owner, name)').eq('user_id', u.id).maybeSingle()
      ]).then(function (r) {
        var own = r[0] && r[0].data, mem = r[1] && r[1].data, np = null;
        if (own) np = { role: 'chef', praxis_id: own.id, owner: own.owner, name: own.name, code: own.code, uid: u.id };
        else if (mem && mem.praxen) np = { role: mem.status === 'aktiv' ? 'therapeut' : 'offen', praxis_id: mem.praxis_id, owner: mem.praxen.owner, name: mem.praxen.name, uid: u.id };
        var was = P ? P.role : null, now = np ? np.role : null;
        P = np; ls('pp_praxis', np);
        if ((was === 'therapeut') !== (now === 'therapeut')) {
          // Moduswechsel (freigegeben / entfernt): neu laden, damit alles passt
          if (now !== 'therapeut') { ['patienten', 'termine', 'protokolle'].forEach(function (k) { try { localStorage.removeItem('physio_' + k); } catch (e) {} }); ls('pp_praxis_h', null); }
          location.reload(); return;
        }
        menuLabel();
        if (now === 'chef') chefStart();
        if (now === 'therapeut') therStart();
      });
    }).catch(function (e) { console.warn('praxis', e); });
  }

  // ── Abgleich: Chef:in ⇄ Server ──
  var H = ls('pp_praxis_h') || {}, busy = false, timer = null;
  function saveH() { ls('pp_praxis_h', H); }
  function rowsFor(kind, onlyChanged) {
    var list = arr(KINDS[kind]), seen = {}, rows = [];
    list.forEach(function (x) {
      if (!x || x.id == null) return;
      var id = String(x.id), k = keyOf(kind, x); if (!k) return;
      seen[kind + ':' + id] = 1;
      var h = hash(x);
      if (!onlyChanged || H[kind + ':' + id] !== h) rows.push({ praxis_id: P.praxis_id, kind: kind, id: id, patient_key: k, therapeut_id: kind === 'patient' ? (x.therapeut_id || null) : null, daten: x, deleted: false, _h: h });
    });
    Object.keys(H).forEach(function (hk) {
      if (hk.indexOf(kind + ':') !== 0 || seen[hk]) return;
      rows.push({ praxis_id: P.praxis_id, kind: kind, id: hk.slice(kind.length + 1), patient_key: H[hk + '#k'] || '-', therapeut_id: null, daten: {}, deleted: true, _h: null });
    });
    return rows.filter(function (r) { return !/#k$/.test(r.id); });
  }
  function upsert(rows) {
    var c = sb(), chunks = [];
    for (var i = 0; i < rows.length; i += 200) chunks.push(rows.slice(i, i + 200));
    return chunks.reduce(function (pr, ch) {
      return pr.then(function () {
        var send = ch.map(function (r) { var o = {}; for (var k in r) if (k !== '_h') o[k] = r[k]; return o; });
        return c.from('praxis_items').upsert(send, { onConflict: 'praxis_id,kind,id' }).then(function (res) {
          if (res.error) throw res.error;
          ch.forEach(function (r) { var hk = r.kind + ':' + r.id; if (r.deleted) { delete H[hk]; delete H[hk + '#k']; } else { H[hk] = r._h; H[hk + '#k'] = r.patient_key; } });
          saveH();
        });
      });
    }, Promise.resolve());
  }
  function chefPush() {
    if (!P || P.role !== 'chef' || busy) return Promise.resolve();
    var rows = [].concat(rowsFor('patient', true), rowsFor('termin', true), rowsFor('protokoll', true));
    if (!rows.length) return Promise.resolve();
    busy = true;
    return upsert(rows).catch(function (e) { console.warn('praxis push', e); }).then(function () { busy = false; });
  }
  function chefPull() {
    if (!P || P.role !== 'chef') return Promise.resolve();
    var since = ls('pp_praxis_pull') || '1970-01-01T00:00:00Z';
    return sb().from('praxis_items').select('kind,id,patient_key,daten,deleted,updated_at,updated_by').eq('praxis_id', P.praxis_id).gt('updated_at', since).neq('updated_by', P.uid).order('updated_at').limit(1000).then(function (r) {
      if (r.error || !r.data || !r.data.length) return;
      var pro = arr('protokolle'), pat = arr('patienten'), ch = false, last = since;
      r.data.forEach(function (it) {
        last = it.updated_at > last ? it.updated_at : last;
        if (it.kind === 'protokoll') {
          var i = pro.findIndex(function (x) { return String(x.id) === it.id; });
          if (it.deleted) { if (i >= 0) { pro.splice(i, 1); ch = true; } delete H['protokoll:' + it.id]; }
          else { if (i >= 0) pro[i] = it.daten; else pro.push(it.daten); H['protokoll:' + it.id] = hash(it.daten); H['protokoll:' + it.id + '#k'] = it.patient_key; ch = true; }
        } else if (it.kind === 'patient' && !it.deleted) {
          var j = pat.findIndex(function (x) { return String(x.id) === it.id; });
          if (j >= 0 && JSON.stringify(pat[j].uebungen || []) !== JSON.stringify(it.daten.uebungen || [])) { pat[j].uebungen = it.daten.uebungen || []; H['patient:' + it.id] = hash(pat[j]); ch = true; }
        }
      });
      ls('pp_praxis_pull', last); saveH();
      if (ch) { DB.set('protokolle', pro); DB.set('patienten', pat); try { ppSoftRefresh(); } catch (e) {} }
    });
  }
  function chefStart() {
    if (chefStart.on) return; chefStart.on = true;
    chefPull().then(chefPush);
    setInterval(function () { if (document.visibilityState === 'visible') chefPull().then(chefPush); }, 45000);
  }

  // ── Abgleich: Therapeut:in ⇄ Server ──
  function therPull() {
    if (!P || P.role !== 'therapeut') return Promise.resolve();
    return sb().from('praxis_items').select('kind,id,patient_key,daten').eq('praxis_id', P.praxis_id).eq('deleted', false).limit(5000).then(function (r) {
      if (r.error) { console.warn('praxis pull', r.error); return; }
      var out = { patient: [], termin: [], protokoll: [] };
      (r.data || []).forEach(function (it) { if (out[it.kind]) out[it.kind].push(it.daten); });
      H = {};
      Object.keys(out).forEach(function (k) {
        out[k].forEach(function (x) { H[k + ':' + x.id] = hash(x); H[k + ':' + x.id + '#k'] = keyOf(k, x); });
        rawSet('physio_' + KINDS[k], JSON.stringify(out[k]));
      });
      saveH();
      try { ppSoftRefresh(); } catch (e) {}
    });
  }
  function therPush() {
    if (!P || P.role !== 'therapeut' || busy) return Promise.resolve();
    var c = sb(), jobs = [];
    // Protokolle (neu / geändert / gelöscht)
    var rows = rowsFor('protokoll', true);
    if (rows.length) jobs.push(upsert(rows).catch(function () { toast('Protokoll konnte nicht gespeichert werden – nur für deine eigenen Patient:innen.', true); }));
    // Übungen an eigene Patient:innen
    arr('patienten').forEach(function (p) {
      var hk = 'patient:' + p.id, k = keyOf('patient', p); if (!H[hk]) return;
      var h = hash(p); if (h === H[hk]) return;
      jobs.push(c.rpc('praxis_uebungen', { p: P.praxis_id, k: k, u: p.uebungen || [] }).then(function (res) {
        if (res.error) toast('Übungen für ' + k + ' konnten nicht gespeichert werden.', true); else { H[hk] = h; saveH(); }
      }));
    });
    if (!jobs.length) return Promise.resolve();
    busy = true;
    return Promise.all(jobs).then(function () { busy = false; }, function () { busy = false; });
  }
  function therStart() {
    if (therStart.on) return; therStart.on = true;
    therPull();
    setInterval(function () { if (document.visibilityState === 'visible') therPush().then(therPull); }, 45000);
  }

  // Änderungen sofort hochladen (kurz verzögert)
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    origSet.call(this, k, v);
    if (this !== localStorage || !P || (k !== 'physio_patienten' && k !== 'physio_termine' && k !== 'physio_protokolle')) return;
    clearTimeout(timer);
    timer = setTimeout(function () { if (P.role === 'chef') chefPush(); else if (P.role === 'therapeut') therPush(); }, 1500);
  };

  // ── Fenster „Meine Praxis“ ──
  function modal(html) {
    var o = document.getElementById('pp-prx');
    if (!o) {
      o = document.createElement('div'); o.id = 'pp-prx'; document.body.appendChild(o);
      o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('.prx-x')) o.classList.remove('show'); });
    }
    o.innerHTML = '<div class="prx-box" role="dialog" aria-label="Meine Praxis"><div class="prx-h"><b>👥 Meine Praxis</b><button type="button" class="prx-x" aria-label="Schließen">✕</button></div>' + html + '</div>';
    o.classList.add('show');
    return o;
  }
  function members() {
    return sb().from('praxis_mitglieder').select('user_id, name, email, status, created_at').eq('praxis_id', P.praxis_id).order('created_at');
  }
  window.ppPraxisOpen = function () {
    var c = sb(); if (!c) return;
    if (!P) {
      var o = modal('<p class="prx-p">Arbeitest du mit mehreren Therapeut:innen? Lege deine Praxis an – du bekommst einen Code, mit dem dein Team beitritt. Oder tritt mit dem Code deiner Praxisleitung bei.</p>' +
        '<div class="prx-card"><b>Ich leite eine Praxis</b><label>Name der Praxis<input id="prx-n" placeholder="z. B. Physio am Markt"></label><button type="button" class="prx-btn" id="prx-new">Praxis anlegen</button></div>' +
        '<div class="prx-card"><b>Ich arbeite in einer Praxis</b><label>Code von der Praxisleitung<input id="prx-c" placeholder="ABC123" autocapitalize="characters" maxlength="8" style="text-transform:uppercase;letter-spacing:.15em"></label><label>Dein Name<input id="prx-me" autocomplete="name"></label><button type="button" class="prx-btn ghost" id="prx-join">Beitreten</button></div>' +
        '<div class="prx-err" id="prx-err"></div>');
      o.querySelector('#prx-new').onclick = function () {
        var n = o.querySelector('#prx-n').value.trim(); if (!n) { o.querySelector('#prx-err').textContent = 'Bitte einen Namen eingeben.'; return; }
        this.disabled = true;
        c.rpc('praxis_anlegen', { n: n }).then(function (r) { if (r.error) { o.querySelector('#prx-err').textContent = r.error.message; return; } loadRole().then(window.ppPraxisOpen); });
      };
      o.querySelector('#prx-join').onclick = function () {
        var code = o.querySelector('#prx-c').value.trim(), me = o.querySelector('#prx-me').value.trim();
        if (code.length < 6 || me.length < 3) { o.querySelector('#prx-err').textContent = 'Bitte Code und deinen Namen eingeben.'; return; }
        this.disabled = true;
        c.rpc('praxis_beitreten', { c: code, n: me }).then(function (r) {
          if (r.error) { o.querySelector('#prx-err').textContent = r.error.message; o.querySelector('#prx-join').disabled = false; return; }
          loadRole().then(window.ppPraxisOpen);
        });
      };
      return;
    }
    if (P.role === 'offen') { modal('<p class="prx-p">Du hast bei <b>' + esc(P.name) + '</b> angefragt. Sobald die Praxisleitung dich freigibt, siehst du hier deine Patient:innen.</p><button type="button" class="prx-btn ghost" id="prx-chk">Erneut prüfen</button>').querySelector('#prx-chk').onclick = function () { loadRole().then(window.ppPraxisOpen); }; return; }
    if (P.role === 'therapeut') {
      var t = modal('<p class="prx-p">Du arbeitest in <b>' + esc(P.name) + '</b>. Du siehst die Patient:innen, die dir zugewiesen sind, und ihre Termine. Du kannst dokumentieren, Übungen geben und mit ihnen schreiben.</p><button type="button" class="prx-btn danger" id="prx-leave">Praxis verlassen</button>');
      t.querySelector('#prx-leave').onclick = async function () {
        if (!await ppAsk('Praxis wirklich verlassen?\n\nDu siehst danach keine Patient:innen der Praxis mehr.', { ok: 'Verlassen', del: 1 })) return;
        c.from('praxis_mitglieder').delete().eq('user_id', P.uid).then(function () { loadRole(); });
      };
      return;
    }
    // Chef:in
    var o2 = modal('<div class="prx-code"><small>Code für dein Team</small><b>' + esc(P.code) + '</b><span>Therapeut:innen: „Konto erstellen“ → ⚙ → „Meine Praxis“ → Code eingeben. Danach gibst du sie hier frei.</span></div>' +
      '<h4>Team</h4><div id="prx-list" class="prx-list"><p class="prx-p">Wird geladen …</p></div>' +
      '<p class="prx-hint">Patient:innen weist du in der Akte zu (Feld „Therapeut:in“). Therapeut:innen sehen nur ihre Patient:innen, deren Termine (ohne Ändern), Rezepte (nur lesen) und Protokolle. Rechnungen, Umsatz, Termine anlegen, Praxisdaten, Vorlagen und externe Links bleiben bei dir.</p>');
    members().then(function (r) {
      var L = r.data || [], box = o2.querySelector('#prx-list');
      window.ppPraxisTeam = L.filter(function (m) { return m.status === 'aktiv'; });
      box.innerHTML = L.length ? L.map(function (m) {
        return '<div class="prx-m"><span class="av">' + esc((m.name || m.email || '?').charAt(0).toUpperCase()) + '</span><span class="tx"><b>' + esc(m.name || '–') + '</b><small>' + esc(m.email || '') + '</small></span>' +
          (m.status === 'offen' ? '<button type="button" class="prx-btn sm" data-ok="' + m.user_id + '">Freigeben</button><button type="button" class="prx-btn sm ghost" data-del="' + m.user_id + '">Ablehnen</button>'
            : '<span class="prx-tag">aktiv</span><button type="button" class="prx-btn sm ghost" data-del="' + m.user_id + '">Entfernen</button>') + '</div>';
      }).join('') : '<p class="prx-p">Noch niemand. Gib deinem Team den Code oben.</p>';
      box.onclick = async function (e) {
        var ok = e.target.getAttribute('data-ok'), del = e.target.getAttribute('data-del');
        if (ok) c.from('praxis_mitglieder').update({ status: 'aktiv' }).eq('praxis_id', P.praxis_id).eq('user_id', ok).then(function () { chefPush(); window.ppPraxisOpen(); });
        if (del && await ppAsk('Wirklich entfernen?\n\nDie Person sieht danach keine Patient:innen mehr.', { ok: 'Entfernen', del: 1 })) {
          // Zugewiesene Patient:innen wieder freigeben
          var pat = arr('patienten'), ch = false;
          pat.forEach(function (p) { if (p.therapeut_id === del) { p.therapeut_id = null; p.therapeut = ''; ch = true; } });
          if (ch) { DB.set('patienten', pat); try { ppSoftRefresh(); } catch (x) {} }
          c.from('praxis_mitglieder').delete().eq('praxis_id', P.praxis_id).eq('user_id', del).then(function () { chefPush(); window.ppPraxisOpen(); });
        }
      };
    });
  };

  // Menüeintrag
  function menuLabel() {
    var b = document.getElementById('dd-praxis'); if (!b) return;
    b.textContent = '👥 Meine Praxis' + (P && P.role === 'chef' ? ' · Code ' + P.code : P && P.role === 'therapeut' ? ' · ' + P.name : '');
  }
  function addMenu() {
    var dd = document.getElementById('dd-settings');
    if (dd && !document.getElementById('dd-praxis')) {
      var b = document.createElement('button'); b.type = 'button'; b.id = 'dd-praxis'; b.className = 'dropdown-item'; b.setAttribute('data-notr', '1');
      b.setAttribute('onclick', 'try{closeDropdown()}catch(e){}ppPraxisOpen()');
      dd.insertBefore(b, dd.firstChild); menuLabel();
    }
  }

  // ── Akte: Therapeut:in zuweisen (Chef:in) / anzeigen (Therapeut:in) ──
  function akteField() {
    var info = document.getElementById('pd-info'); if (!info || !P || P.role === 'offen') return;
    var i = typeof currentPatientDetailIdx !== 'undefined' ? currentPatientDetailIdx : null; if (i == null) return;
    var p = arr('patienten')[i]; if (!p) return;
    var box = document.getElementById('pd-ther');
    if (!box) { box = document.createElement('div'); box.id = 'pd-ther'; box.className = 'pd-ther'; info.parentNode.insertBefore(box, info); }
    if (P.role === 'therapeut') { box.innerHTML = '<span>Therapeut:in</span><b>' + esc(p.therapeut || 'du') + '</b>'; return; }
    var team = window.ppPraxisTeam || [];
    function draw() {
      box.innerHTML = '<label for="pd-ther-s">Therapeut:in</label><select id="pd-ther-s"><option value="">Ich selbst (Praxisleitung)</option>' +
        team.map(function (m) { return '<option value="' + m.user_id + '"' + (p.therapeut_id === m.user_id ? ' selected' : '') + '>' + esc(m.name || m.email) + '</option>'; }).join('') + '</select>' +
        (team.length ? '' : '<small>Noch kein Team – unter ⚙ „Meine Praxis“ einladen.</small>');
      box.querySelector('select').onchange = function () {
        var v = this.value, m = team.filter(function (x) { return x.user_id === v; })[0], pat = arr('patienten');
        if (!pat[i]) return;
        pat[i].therapeut_id = v || null; pat[i].therapeut = m ? (m.name || m.email) : '';
        DB.set('patienten', pat); try { patienten = pat; } catch (e) {}
        toast(m ? (pat[i].vorname || 'Patient:in') + ' ist jetzt bei ' + (m.name || m.email) + '.' : 'Zuweisung entfernt.');
      };
    }
    draw();
    if (!window.ppPraxisTeam) members().then(function (r) { team = window.ppPraxisTeam = (r.data || []).filter(function (m) { return m.status === 'aktiv'; }); draw(); });
  }
  if (typeof window.renderPatientDetail === 'function') {
    var orpd = window.renderPatientDetail;
    window.renderPatientDetail = function () { var r = orpd.apply(this, arguments); try { akteField(); } catch (e) {} return r; };
  }

  // ── Therapeut:in: nur erlaubte Bereiche ──
  if (isTher) {
    var NOPAGE = ['rechnungen', 'rverwaltung', 'adressetiketten', 'honorar', 'preise', 'dsgvo', 'terminbed', 'rezepte'];
    var MSG = 'Das macht die Praxisleitung.';
    var os = window.showPage;
    window.showPage = function (id) { if (NOPAGE.indexOf(id) >= 0) { toast(MSG, true); id = 'start'; } return os.apply(this, [id].concat([].slice.call(arguments, 1))); };
    ['openQuickModal', 'dwNew', 'openPatientModal', 'editPatientFromDetail', 'terminFromDetail', 'createRechnungFromDetail', 'addRezeptToPatient', 'openPraxisModal', 'ppPayments', 'ppDocs', 'abwOpen', 'ppHours', 'deleteEditTermin', 'saveQuickTermin', 'openRechnungModal', 'ppWizard'].forEach(function (fn) {
      if (typeof window[fn] === 'function') window[fn] = function () { toast(MSG, true); };
    });
    // Termin anklicken → Akte der Patient:in
    window.openEditTermin = function (i) {
      var t = arr('termine')[i]; if (!t) return;
      var j = -1; try { j = msgPatientByName(t.patient); } catch (e) {}
      if (j >= 0) openPatientDetail(j); else toast(t.patient + ' · ' + t.datum + ' ' + t.uhrzeit);
    };
    // Verbotene Menüpunkte entfernen (auch die, die später dazukommen)
    var BAD = /showPage\(['"](rechnungen|rverwaltung|adressetiketten|honorar|preise|dsgvo|terminbed|rezepte)['"]\)|openPraxisModal|ppRechnung|ppRechnWahl|ppPayments|ppDocs|ppAdmin|ppApprove|ppWizard|apikey|api-key|openApiKey|lexware|elster|exportBackup|backup/i;
    var clean = function () {
      document.querySelectorAll('#main-dropdown .dropdown-item, #main-dropdown button, #main-dropdown a').forEach(function (b) {
        var s = (b.getAttribute('onclick') || '') + ' ' + (b.getAttribute('href') || '') + ' ' + b.textContent;
        if (BAD.test(s) || /API-Key|Freigaben|Trinkgeld|Mein Profil|Patienten-Dokumente|Praxisdaten|Lexware|ELSTER|Backup/i.test(b.textContent)) b.remove();
      });
      document.querySelectorAll('#main-dropdown .dd-group').forEach(function (g) { if (!g.querySelector('.dropdown-item')) g.remove(); });
    };
    var dd = document.getElementById('main-dropdown');
    if (dd) { clean(); new MutationObserver(clean).observe(dd, { childList: true, subtree: true }); }
  }

  // ── Stile ──
  var st = document.createElement('style');
  st.textContent =
    '#pp-prx{position:fixed;inset:0;z-index:100001;background:rgba(11,37,69,.5);display:none;align-items:center;justify-content:center;padding:16px}#pp-prx.show{display:flex}' +
    '.prx-box{background:var(--white,#fff);color:var(--text,#2459E6);border-radius:20px;width:100%;max-width:520px;max-height:90vh;overflow:auto;padding:18px 20px;display:flex;flex-direction:column;gap:12px}' +
    '.prx-h{display:flex;justify-content:space-between;align-items:center}.prx-h b{font-size:1.15rem}.prx-x{width:40px;height:40px;border:0;background:none;font-size:1.1rem;cursor:pointer;color:inherit}' +
    '.prx-p{margin:0;color:var(--muted);line-height:1.5}.prx-hint{margin:0;font-size:.82rem;color:var(--muted);line-height:1.5;background:var(--silver,#F3F6FD);border-radius:12px;padding:10px 12px}' +
    '.prx-card{border:1px solid var(--border);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px}.prx-card label{display:flex;flex-direction:column;gap:4px;font-size:.8rem;font-weight:800}' +
    '.prx-btn{min-height:44px;border:0;border-radius:12px;background:#1B2230;color:#fff;font:inherit;font-weight:900;cursor:pointer;padding:0 16px}.prx-btn.ghost{background:transparent;color:inherit;border:1px solid var(--border)}.prx-btn.danger{background:#B42318}.prx-btn.sm{min-height:36px;padding:0 12px;font-size:.82rem}' +
    '.prx-err{color:#B42318;font-weight:800;font-size:.85rem}.prx-err:empty{display:none}' +
    '.prx-code{background:#1B2230;color:#fff;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:4px;text-align:center}.prx-code small{opacity:.8;font-weight:700}.prx-code b{font-size:2rem;letter-spacing:.25em;font-family:monospace}.prx-code span{font-size:.8rem;opacity:.85;line-height:1.4}' +
    '.prx-box h4{margin:4px 0 0;font-size:.95rem}.prx-list{display:flex;flex-direction:column;gap:8px}' +
    '.prx-m{display:flex;align-items:center;gap:10px;border:1px solid var(--border);border-radius:12px;padding:8px 10px}.prx-m .av{width:36px;height:36px;border-radius:50%;background:#E6EEFF;color:#1B2230;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none}' +
    '.prx-m .tx{flex:1;min-width:0}.prx-m .tx small{display:block;color:var(--muted);font-size:.78rem;overflow:hidden;text-overflow:ellipsis}.prx-tag{font-size:.72rem;font-weight:900;background:#E8F7EE;color:#17663A;border-radius:999px;padding:3px 9px}' +
    '.pd-ther{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px;padding:10px 12px;border:1px solid var(--border);border-radius:12px;font-size:.88rem}.pd-ther label,.pd-ther span{font-weight:800;color:var(--muted);margin:0}.pd-ther select{flex:1;min-width:180px;min-height:40px}.pd-ther small{width:100%;color:var(--muted)}' +
    '#pp-prxtoast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);opacity:0;pointer-events:none;z-index:100003;background:#1B2230;color:#fff;padding:12px 18px;border-radius:14px;font-weight:700;font-size:.9rem;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:all .25s;max-width:min(92vw,460px);text-align:center}#pp-prxtoast.show{opacity:1;transform:translate(-50%,0)}#pp-prxtoast.bad{background:#9A3412}' +
    // Therapeut:in: was nicht erlaubt ist, ausblenden
    'html.pp-ther #pph-tip,html.pp-ther #pp-start-extra,html.pp-ther .dc-new,html.pp-ther .dc-fc,html.pp-ther .dc-btn.dc-pri,html.pp-ther [onclick*="abwOpen"],html.pp-ther [onclick*="dcHours"],html.pp-ther .dc-sbtn[data-a="abw"],html.pp-ther .dc-sbtn[data-a="hrs"],' +
    'html.pp-ther [onclick*="dwNew"],html.pp-ther [onclick*="openPatientModal"],html.pp-ther [onclick*="lexware"],html.pp-ther [onclick*="ppRechn"],html.pp-ther [onclick*="showPage(\'rechnungen\')"],html.pp-ther [onclick*="showPage(\'rverwaltung\')"],' +
    'html.pp-ther [onclick*="terminFromDetail"],html.pp-ther [onclick*="editPatientFromDetail"],html.pp-ther [onclick*="addRezeptToPatient"],html.pp-ther [onclick*="createRechnungFromDetail"],html.pp-ther #pd-rechnungen,' +
    'html.pp-ther #pd-rezepte button,html.pp-ther [onclick*="createRechnungFromPatient"],html.pp-ther [onclick*="openAddressLabelForPatient"],html.pp-ther [onclick*="deletePatient"],html.pp-ther #patient-detail-overlay .card:has(.card-title),html.pp-ther .topext,html.pp-ther #qm-delete-btn{display:none!important}' +
    'html.pp-ther #patient-detail-overlay div:has(> button[onclick*="createRechnungFromDetail"]){display:none!important}' +
    'html.pp-ther #patient-detail-overlay div:has(> #pd-rechnungen){display:none!important}' +
    'html[data-theme="dark"] .prx-box{background:#1E2438;color:#E8EAF0}html[data-theme="dark"] .prx-btn{background:#3F6FE8;color:#FFFFFF}html[data-theme="dark"] .prx-btn.ghost{background:transparent;color:#E8EAF0;border-color:#2D3348}html[data-theme="dark"] .prx-btn.danger{background:#B42318;color:#fff}' +
    'html[data-theme="dark"] .prx-code{background:#2A3A5C}html[data-theme="dark"] .prx-hint{background:#252D42;color:#C9D3E3}html[data-theme="dark"] .prx-p,html[data-theme="dark"] .prx-m .tx small{color:#9AA5B5}html[data-theme="dark"] .prx-m .av{background:#2A3A5C;color:#C9D8F5}' +
    'html[data-theme="dark"] .prx-tag{background:#0F2E22;color:#6EE7A8}html[data-theme="dark"] .pd-ther label,html[data-theme="dark"] .pd-ther span{color:#9AA5B5}html[data-theme="dark"] .prx-err{color:#FF8A80}';
  document.head.appendChild(st);

  function boot() { addMenu(); setTimeout(addMenu, 1500); setTimeout(loadRole, 1200); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  if (isTher) therStart.on || setTimeout(function () { if (window.PhysioSB) therStart(); }, 1800);
})();
