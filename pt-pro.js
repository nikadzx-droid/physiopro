// PhysioPro – Plattform-Teil für Physios: Registrierung/Profil, Patienten-Dokumente, Freigaben (Admin), App-Patienten, Abmelden
(function () {
  'use strict';
  function sb() { return window.PhysioSB || null; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var me = null, prof = null, isAdmin = false, appPatients = [], profLoaded = false;
  var DAYS = [['1', 'Montag'], ['2', 'Dienstag'], ['3', 'Mittwoch'], ['4', 'Donnerstag'], ['5', 'Freitag'], ['6', 'Samstag'], ['0', 'Sonntag']];
  var LANGS = [['de', 'Deutsch'], ['en', 'Englisch'], ['es', 'Spanisch'], ['tr', 'Türkisch'], ['ru', 'Russisch'], ['uk', 'Ukrainisch'], ['pl', 'Polnisch'], ['ka', 'Georgisch'], ['ar', 'Arabisch'], ['fr', 'Französisch'], ['it', 'Italienisch']];
  var SUGGEST = [['Krankengymnastik (KG)', 30], ['Krankengymnastik am Gerät (KGG)', 45], ['Manuelle Therapie (MT)', 30], ['Klassische Massage', 30], ['Manuelle Lymphdrainage', 45], ['Wärmetherapie', 20], ['Elektrotherapie', 20], ['Online-Therapie (Video)', 30]];
  var TITLES = ['Physiotherapeut/in', 'Physiotherapeut/in (B.Sc.)', 'Physiotherapeut/in mit sektoraler Heilpraktiker-Erlaubnis', 'Masseur/in und med. Bademeister/in', 'Masseur/in', 'Osteopath/in', 'Personal Trainer/in', 'Pilates-Trainer/in', 'Yogalehrer/in', 'Ergotherapeut/in', 'Ernährungsberater/in'];
  // Berufsgruppe aus der Berufsbezeichnung: bestimmt Nachweis und Leistungs-Vorschläge
  function beruf(t) { return /Pilates/.test(t) ? 'pilates' : /Yoga/.test(t) ? 'yoga' : /Ergo/.test(t) ? 'ergo' : /Ernährung/.test(t) ? 'ernaehrung' : /Trainer/.test(t) ? 'trainer' : /Osteopath/.test(t) ? 'osteo' : /Masseur/.test(t) ? 'massage' : 'physio'; }
  var NACHWEIS = {
    physio: 'Berufsurkunde (Erlaubnis zum Führen der Berufsbezeichnung)', massage: 'Berufsurkunde oder Ausbildungszertifikat Massage',
    osteo: 'Ausbildungsnachweis Osteopathie und Erlaubnis zur Ausübung der Heilkunde (zusammen als eine PDF)', trainer: 'Trainerlizenz oder Zertifikat', pilates: 'Trainerlizenz oder Zertifikat', yoga: 'Trainerlizenz oder Zertifikat',
    ergo: 'Berufsurkunde (Erlaubnis zum Führen der Berufsbezeichnung)', ernaehrung: 'Ausbildungsnachweis oder Zertifikat Ernährung'
  };
  var START_LEIST = {
    physio: [{ name: 'Krankengymnastik (KG)', min: 30, price: 45, online: false }, { name: 'Manuelle Therapie (MT)', min: 30, price: 55, online: false }, { name: 'Klassische Massage', min: 30, price: 40, online: false }],
    massage: [{ name: 'Klassische Massage', min: 30, price: 40, online: false }, { name: 'Ganzkörpermassage', min: 60, price: 75, online: false }],
    osteo: [{ name: 'Osteopathische Behandlung', min: 50, price: 95, online: false }],
    trainer: [{ name: 'Personal Training', min: 60, price: 75, online: false }, { name: 'Online-Training', min: 45, price: 50, online: true }],
    pilates: [{ name: 'Pilates-Einzelstunde', min: 60, price: 70, online: false }, { name: 'Pilates-Gruppenkurs', min: 60, price: 20, online: false }],
    yoga: [{ name: 'Yoga-Einzelstunde', min: 60, price: 65, online: false }, { name: 'Yoga-Gruppenkurs', min: 75, price: 18, online: false }],
    ergo: [{ name: 'Ergotherapeutische Behandlung', min: 45, price: 60, online: false }],
    ernaehrung: [{ name: 'Ernährungsberatung', min: 60, price: 80, online: false }]
  };

  // ── Stil ──
  var css = document.createElement('style');
  css.textContent = [
    '.ppw{position:fixed;inset:0;z-index:600;background:var(--silver,#EEF2FB);overflow-y:auto;display:none}',
    '.ppw.show{display:block}',
    '.ppw-in{max-width:640px;margin:0 auto;padding:24px 18px 120px}',
    '.ppw-top{display:flex;align-items:center;gap:12px;margin-bottom:18px}',
    '.ppw-bar{flex:1;height:8px;background:var(--border,#DDE1E7);border-radius:99px;overflow:hidden}.ppw-bar i{display:block;height:100%;background:var(--primary,#2F66F0);border-radius:99px;transition:width .3s}',
    '.ppw h2{font-size:1.6rem;font-weight:900;color:var(--navy,#1B2230);margin:0 0 4px}.ppw .sub{color:var(--muted);margin:0 0 18px;font-weight:600}',
    '.ppw label.f{display:block;font-weight:800;font-size:.85rem;margin:12px 0 6px;color:var(--muted)}',
    '.ppw input[type=text],.ppw input[type=email],.ppw input[type=tel],.ppw input[type=number],.ppw select,.ppw textarea{width:100%;box-sizing:border-box}',
    '.ppw-photo{display:flex;align-items:center;gap:16px}.ppw-photo .ph{width:96px;height:96px;border-radius:50%;background:var(--primary-light,#E6EEFF);overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--primary);font-size:2rem;font-weight:900;flex-shrink:0}.ppw-photo img{width:100%;height:100%;object-fit:cover}',
    '.ppw-ban{width:100%;max-width:520px;aspect-ratio:13/6;border-radius:18px;overflow:hidden;background:var(--primary-light,#E6EEFF)}.ppw-ban img{width:100%;height:100%;object-fit:cover;display:block}.ppw-banb{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}',
    '.ppw-chips{display:flex;flex-wrap:wrap;gap:8px}.ppw-chip{border:1.5px solid var(--border-strong,#C9CFD8);background:var(--white,#fff);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;font:inherit;color:inherit}.ppw-chip.on{background:var(--primary);border-color:var(--primary);color:#fff}',
    '.ppw-tog{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--white,#fff);border-radius:16px;padding:14px 16px;margin-top:10px;font-weight:800}',
    '.ppw-tog input{width:22px;height:22px;accent-color:var(--primary)}',
    '.ppw-lb{display:block;margin:18px 0 10px}.ppw-tage{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.ppw-tage button{min-height:52px;border-radius:14px;border:1.5px solid var(--border-strong,#C9CFD8);background:var(--white,#fff);color:inherit;font:inherit;font-weight:800;cursor:pointer;padding:0}.ppw-tage button.on{background:var(--primary);border-color:var(--primary);color:#fff}.ppw-vb{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}.ppw-vb label{font-weight:800;display:flex;flex-direction:column;gap:6px;min-width:0}.ppw-vb input{min-height:52px;font-size:1.05rem;width:100%;box-sizing:border-box}',
    '.ppw-day{display:flex;flex-direction:column;gap:8px;background:var(--white,#fff);border-radius:14px;padding:10px 14px;margin-bottom:8px}',
    '.ppw-day .rg{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ppw-day input[type=time]{width:128px;padding:6px 8px}',
    '.ppw-svc{display:grid;grid-template-columns:1fr 84px 88px auto auto;gap:6px;align-items:center;background:var(--white,#fff);border-radius:14px;padding:8px;margin-bottom:8px}',
    '@media(max-width:560px){.ppw-svc{grid-template-columns:1fr 1fr;}.ppw-svc input[data-k=name]{grid-column:1/-1}}',
    '.ppw-foot{position:fixed;left:0;right:0;bottom:0;background:var(--white,#fff);border-top:1px solid var(--border);padding:12px 18px calc(12px + env(safe-area-inset-bottom))}.ppw-foot>div{max-width:640px;margin:0 auto;display:flex;gap:10px}',
    '.ppw-foot .btn{justify-content:center;flex:1;min-height:52px;font-size:1rem}',
    '.ppw-drop{border:2px dashed var(--border-strong,#C9CFD8);border-radius:18px;padding:22px;text-align:center;background:var(--white,#fff);cursor:pointer;font-weight:700;color:var(--muted)}',
    '.ppw-tr{display:flex;gap:12px;align-items:flex-start;background:#E9F6EF;color:#134B31;border-radius:16px;padding:12px 14px;margin-top:14px;font-size:.88rem;line-height:1.5}.ppw-tr svg{flex:none;margin-top:1px}.ppw-tr b{display:block;margin-bottom:2px}.ppw-tr a{color:inherit;font-weight:800}[data-theme="dark"] .ppw-tr{background:#123A2A;color:#C9F5DD}',
    '.ppw-pl{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1.5px solid var(--border,#DDE1E7);background:var(--white,#fff);color:inherit;border-radius:20px;padding:16px;margin-bottom:10px;font:inherit;cursor:pointer}.ppw-pl i{width:24px;height:24px;border-radius:50%;border:2px solid var(--border-strong,#C9CFD8);flex:none;box-sizing:border-box}.ppw-pl.on{border-color:#2F66F0;box-shadow:0 0 0 3px rgba(47,102,240,.15)}.ppw-pl.on i{border:7px solid #2F66F0}.ppw-pl span{flex:1;min-width:0}.ppw-pl b{display:block;font-size:1.1rem;font-weight:800}.ppw-pl em{font-style:normal;font-size:.72rem;font-weight:800;background:#FFC857;color:#1B2230;border-radius:99px;padding:3px 9px;margin-left:8px;white-space:nowrap}.ppw-pl small{display:block;font-size:.84rem;color:var(--muted);font-weight:600;line-height:1.4;margin-top:2px}.ppw-pl strong{font-size:1.25rem;font-weight:800;text-align:right;flex:none;max-width:110px}',
    '.ppw-tt{flex:1;font-size:1.02rem;font-weight:800;color:var(--navy,#1B2230)}.ppw-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 22px}.ppw-tabs button{display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:52px;padding:8px 10px;border:1.5px solid var(--border,#DDE1E7);border-radius:16px;background:var(--white,#fff);color:var(--navy,#1B2230);font:inherit;font-size:.92rem;font-weight:800;cursor:pointer}.ppw-tabs svg{width:19px;height:19px;flex:none;color:var(--primary,#2F66F0)}.ppw-tabs button:hover{border-color:var(--primary,#2F66F0)}.ppw-tabs button.on{background:var(--primary,#2F66F0);border-color:var(--primary,#2F66F0);color:#fff}.ppw-tabs button.on svg{color:#fff}.ppw-tabs button:focus-visible{outline:3px solid rgba(47,102,240,.45);outline-offset:2px}@media(max-width:560px){.ppw-tabs button{flex-direction:column;gap:4px;min-height:66px;font-size:.8rem;padding:8px 4px}}',
    '.ppw-err{color:#B42318;font-weight:700;min-height:20px;margin-top:10px}',
    '.ppw-done{text-align:center;padding-top:40px}.ppw-done .big{width:110px;height:110px;border-radius:50%;background:var(--primary);color:#fff;font-size:3rem;display:flex;align-items:center;justify-content:center;margin:0 auto 18px}',
    '.pp-banner{grid-column:1/-1;background:linear-gradient(135deg,#2F66F0,#0F6B5C);color:#fff;border-radius:22px;padding:18px 20px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}',
    '.pp-banner b{font-size:1.1rem;display:block}.pp-banner span{opacity:.85;font-size:.9rem}.pp-banner .btn{background:#fff;color:#2F66F0;margin-left:auto;font-weight:900}',
    '.pp-card{background:var(--white,#fff);border-radius:18px;padding:14px 16px;box-shadow:var(--shadow);display:flex;gap:12px;align-items:center;margin-bottom:10px;flex-wrap:wrap;min-width:0}.pp-card>div{min-width:0}#pp-start-extra{min-width:0}.pp-banner>div{min-width:0;flex:1 1 200px}',
    '.pp-card img,.pp-card .av{width:52px;height:52px;border-radius:50%;object-fit:cover;background:var(--primary-light);display:flex;align-items:center;justify-content:center;font-weight:900;color:var(--primary);flex-shrink:0}',
    '.pp-ai{font-size:.85rem;border-radius:12px;padding:8px 10px;margin-top:6px}',
    '[data-theme="dark"] .ppw-photo .ph,[data-theme="dark"] .pp-card img{background:#1B2B47}'
  ].join('\n');
  document.head.appendChild(css);

  // ── Daten laden ──
  var idOk = true;
  function loadMe() {
    var c = sb(); if (!c) return Promise.resolve(null);
    return c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) return null;
      me = s.data.session.user;
      return Promise.all([
        c.from('therapists').select('*').eq('id', me.id).maybeSingle(),
        c.rpc('is_admin'),
        c.from('pt_links').select('id, patient_key, patient_name, email, phone, created_at').eq('physio_id', me.id).eq('self_signup', true).eq('active', true).eq('anfrage', false),
        c.from('therapists').select('id_path').limit(1)   // gibt es die Ausweis-Spalte schon?
      ]).then(function (r) {
        idOk = !(r[3] && r[3].error); prof = (r[0] && r[0].data) || null; isAdmin = !!(r[1] && r[1].data); profLoaded = !r[0] || !r[0].error;
        var names = {}; try { (DB.get('patienten') || []).forEach(function (p) { names[((p.vorname || '') + ' ' + (p.nachname || '')).trim()] = 1; }); } catch (e) {}
        appPatients = ((r[2] && r[2].data) || []).filter(function (l) { return !names[l.patient_key]; });
        menu(); banner();
        return prof;
      });
    });
  }

  // ── Menü „Mehr“ ergänzen ──
  function menu() {
    var set = document.getElementById('dd-settings'), bottom = document.getElementById('dd-bottom');
    if (!set || document.getElementById('pp-menu')) return;
    var ic = function (p) { return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
    var box = document.createElement('div'); box.id = 'pp-menu';
    box.innerHTML =
      '<button class="dropdown-item" onclick="ppWizard();closeDropdown()">' + ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>') + 'Mein Profil (für Patienten)</button>' +
      '<button class="dropdown-item" onclick="ppPayments();closeDropdown()">' + ic('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>') + 'Trinkgeld & Stripe</button>' +
      '<button class="dropdown-item" onclick="ppDocs();closeDropdown()">' + ic('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>') + 'Patienten-Dokumente (Unterschrift)</button>' +
      (isAdmin ? '<button class="dropdown-item" onclick="ppAdmin();closeDropdown()">' + ic('<path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>') + 'Freigaben neuer Physios</button>' : '');
    set.insertBefore(box, set.firstChild);
    if (bottom) bottom.innerHTML = '<div class="dropdown-divider"></div><button class="dropdown-item" onclick="ppLogout();closeDropdown()" style="color:#B42318;font-weight:800">' + ic('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>') + 'Abmelden</button>';
  }

  // ── Hinweise auf der Startseite ──
  function banner() {
    var root = document.getElementById('start-root'); if (!root || !me || !profLoaded) return;
    var old = document.getElementById('pp-start-extra'); if (old) old.remove();
    var h = '';
    if (!prof && window.ppStartSchritte && ppStartSchritte()) h += '';
    else if (!prof) h += '<div class="pp-banner"><div><b>Mach dein Profil fertig</b><span>Damit Patienten dich in der App finden, dir schreiben und Termine buchen.</span></div><button class="btn" onclick="ppWizard()">Profil anlegen</button></div>';
    else if (prof.status === 'pending') h += '<div class="pp-banner" style="background:linear-gradient(135deg,#8A5A00,#B45309)"><div><b>Dein Profil wird geprüft</b><span>Sobald es freigegeben ist, sehen dich Patienten in der App.</span></div><button class="btn" onclick="ppWizard()">Profil ansehen</button></div>';
    else if (prof.status === 'rejected') h += '<div class="pp-banner" style="background:linear-gradient(135deg,#7A1F16,#B42318)"><div><b>Profil nicht freigegeben</b><span>' + esc(prof.review_note || 'Bitte Urkunde und Angaben prüfen.') + '</span></div><button class="btn" onclick="ppWizard()">Bearbeiten</button></div>';
    if (appPatients.length) {
      h += '<div style="grid-column:1/-1"><div class="st-h"><h3>Neue Patienten aus der App</h3></div>' + appPatients.map(function (l) {
        return '<div class="pp-card pp-newpat"><div class="pp-np-top"><div class="av">' + esc((l.patient_name || '?').charAt(0).toUpperCase()) + '</div><div class="pp-np-tx"><b>' + esc(l.patient_name) + '</b><span>' + esc(l.email) + '</span>' + (l.phone ? '<span>' + esc(l.phone) + '</span>' : '') + '</div></div>' +
          '<button class="btn btn-primary" data-id="' + esc(l.id) + '" onclick="ppAddPatient(this.getAttribute(\'data-id\'))">Als Patient anlegen</button></div>';
      }).join('') + '</div>';
    }
    if (!h) return;
    var el = document.createElement('div'); el.id = 'pp-start-extra'; el.style.cssText = 'grid-column:1/-1;display:flex;flex-direction:column;gap:12px';
    el.innerHTML = h;
    var hello = root.querySelector('.st-hello');
    if (hello && hello.nextSibling) root.insertBefore(el, hello.nextSibling); else root.insertBefore(el, root.firstChild);
  }
  if (typeof renderStart === 'function') {
    var rs = renderStart;
    renderStart = window.renderStart = function () { var r = rs.apply(this, arguments); try { banner(); } catch (e) {} return r; };
  }
  window.ppAddPatient = function (id) {
    var l = appPatients.filter(function (x) { return x.id === id; })[0]; if (!l) return;
    var parts = String(l.patient_name || '').trim().split(/\s+/);
    var p = { vorname: parts.slice(0, -1).join(' ') || parts[0], nachname: parts.length > 1 ? parts[parts.length - 1] : '', email: l.email, telefon: l.phone || '', diagnose: '', id: Date.now(), rezepte: [], uebungen: [] };
    // Schlüssel muss exakt dem Namen in der App entsprechen
    if ((p.vorname + ' ' + p.nachname).trim() !== l.patient_key) { p.vorname = l.patient_key; p.nachname = ''; }
    patienten.push(p); DB.set('patienten', patienten);
    appPatients = appPatients.filter(function (x) { return x.id !== id; });
    try { renderStart(); } catch (e) {}
    try { openPatientDetail(patienten.length - 1); } catch (e) {}
  };

  // ── Registrierung / Profil-Assistent ──
  var W = null, step = 0, edit = false, base = '', files = { photo: null, banner: null, diploma: null, ausweis: null };
  function defaults() {
    var em = me && me.email || '';
    return {
      name: (me && me.user_metadata && me.user_metadata.name) || '', title: TITLES[0], phone: '', email: em, street: '', zip: '', city: '', home_visits: false, in_praxis: true, gkv: false, online: false, languages: ['de'], bio: '',
      hours: zeitenLokal() || { '1': [['17:00', '19:00']], '2': [['17:00', '19:00']], '3': [['17:00', '19:00']], '4': [['17:00', '19:00']], '5': [['17:00', '19:00']] },
      services: START_LEIST.physio,
      photo_url: null, diploma_path: null
    };
  }
  // Vorschlagspreise gelten nur in Euro; in anderen Währungen trägt jede:r den Preis selbst ein
  function vorschlag(b) { return START_LEIST[b].map(function (s) { return { name: s.name, min: s.min, price: W.cur === 'EUR' ? s.price : 0, online: s.online }; }); }
  window.ppWizard = function (startStep) {
    var go = function () {
      W = JSON.parse(JSON.stringify(prof || defaults()));
      if (!W.hours || !Object.keys(W.hours).length) W.hours = defaults().hours;
      if (!Array.isArray(W.services) || !W.services.length) W.services = defaults().services;
      if (!Array.isArray(W.languages)) W.languages = ['de'];
      var ld = prof ? ppLand.von(prof) : { land: ppLand.hier() || 'DE' }; W.land = ld.land; W.cur = ld.cur || ppLand.L[ld.land][1]; if (!prof) W.services = vorschlag(beruf(W.title));
      files = { photo: null, banner: null, diploma: null, ausweis: null }; W.plan_w = 'start'; edit = !!prof; step = (typeof startStep === 'number' && prof) ? startStep : 0; draw(); if (edit) { collect(); base = JSON.stringify(W); }
    };
    if (!me) loadMe().then(function () { if (me) go(); else alert('Bitte zuerst anmelden.'); }); else go();
  };
  var STEPS = ['Über dich', 'Wo behandelst du?', 'Nachweise', 'Sprechzeiten', 'Leistungen', 'Über mich', 'Dein Plan'];
  // Fertiges Profil: Bereiche direkt über Knöpfe öffnen (Reihenfolge wie angezeigt; Nummer = Schritt)
  var TABS = [[0, 'Profil', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'], [5, 'Über mich', '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'], [1, 'Standort', '<path d="M12 21c5-5.5 7-8.7 7-12a7 7 0 0 0-14 0c0 3.3 2 6.5 7 12z"/><circle cx="12" cy="9" r="2.5"/>'],
    [3, 'Sprechzeiten', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'], [4, 'Leistungen', '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'], [2, 'Nachweise', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>']];
  function tabs() {
    return '<nav class="ppw-tabs" aria-label="Bereiche deines Profils">' + TABS.map(function (t) {
      return '<button type="button" class="' + (step === t[0] ? 'on' : '') + '"' + (step === t[0] ? ' aria-current="true"' : '') + ' onclick="ppWTab(' + t[0] + ')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t[2] + '</svg><span>' + t[1] + '</span></button>';
    }).join('') + '</nav>';
  }
  window.ppWTab = function (n) { if (n === step) return; collect(); step = n; draw(); };
  function changed() { return !!(files.photo || files.banner || files.diploma || files.ausweis) || JSON.stringify(W) !== base; }
  function needId() { return idOk && (!prof || prof.status !== 'approved'); }
  function ov() {
    var o = document.getElementById('ppw'); if (!o) { o = document.createElement('div'); o.id = 'ppw'; o.className = 'ppw'; document.body.appendChild(o); }
    return o;
  }
  function v(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  function collect() {
    if (step === 0) { W.name = v('w-name').trim(); var alt = beruf(W.title); W.title = v('w-title'); if (!edit && beruf(W.title) !== alt && JSON.stringify(W.services) === JSON.stringify(vorschlag(alt))) { W.services = vorschlag(beruf(W.title)); if (/trainer|osteo|pilates|yoga|ernaehrung/.test(beruf(W.title))) W.gkv = false; } W.phone = v('w-phone').trim(); W.email = v('w-email').trim(); }
    if (step === 1) { W.street = v('w-street').trim(); W.land = v('w-land') || W.land; W.zip = ppLand.plz(W.land, v('w-zip')); W.city = v('w-city').trim(); W.home_visits = document.getElementById('w-home').checked; W.in_praxis = document.getElementById('w-praxis').checked; var gk = document.getElementById('w-gkv'); W.gkv = !!(gk && gk.checked); W.online = document.getElementById('w-online').checked; }
    if (step === 3) {
      var h = {}; DAYS.forEach(function (d) {
        if (!document.getElementById('w-d' + d[0]).checked) return;
        var r = [[v('w-a' + d[0]), v('w-b' + d[0])]]; if (v('w-c' + d[0]) && v('w-e' + d[0])) r.push([v('w-c' + d[0]), v('w-e' + d[0])]);
        h[d[0]] = r.filter(function (x) { return x[0] && x[1] && x[0] < x[1]; });
        if (!h[d[0]].length) delete h[d[0]];
      }); W.hours = h;
    }
    if (step === 4) {
      W.cur = v('w-cur') || W.cur;
      W.services = [].slice.call(document.querySelectorAll('.ppw-svc')).map(function (row) {
        var g = function (k) { return row.querySelector('[data-k=' + k + ']'); };
        return { name: g('name').value.trim(), min: parseInt(g('min').value, 10) || 30, price: parseFloat(String(g('price').value).replace(',', '.')) || 0, online: g('online').checked };
      }).filter(function (s) { return s.name; });
    }
    if (step === 5) W.bio = v('w-bio').trim();
  }
  function check() {
    if (step === 0 && (W.name.length < 3 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(W.email) || W.phone.replace(/\D/g, '').length < 6)) return 'Bitte Name, E-Mail und Telefon angeben.';
    if (step === 1 && (!W.street || !W.city)) return 'Bitte Straße und Ort angeben.';
    if (step === 1 && !ppLand.plzOk(W.land, W.zip)) return 'Bitte die Postleitzahl prüfen. Beispiel für dieses Land: ' + ppLand.L[W.land][3];
    if (step === 2 && !W.diploma_path && !files.diploma) return 'Bitte deinen Nachweis hochladen (Foto oder PDF).';
    if (step === 2 && needId() && !W.id_path && !files.ausweis) return 'Bitte noch deinen Reisepass oder Personalausweis hochladen (Foto oder PDF).';
    if (step === 3 && !Object.keys(W.hours).length) return 'Bitte mindestens einen Tag mit Sprechzeiten wählen.';
    if (step === 4 && !W.services.length) return 'Bitte mindestens eine Leistung angeben.';
    return '';
  }
  function draw() {
    var o = ov(), h = '<div class="ppw-in"><div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="ppWExit()">Schließen</button>' + (edit ? '<b class="ppw-tt">Mein Profil für Patienten</b></div>' + tabs() : '<div class="ppw-bar"><i style="width:' + Math.round((step + 1) / STEPS.length * 100) + '%"></i></div><b style="color:var(--muted)">' + (step + 1) + '/' + STEPS.length + '</b></div>');
    if (step === 0) {
      h += '<h2>Über dich</h2><p class="sub">So sehen dich Patienten in der PhysioPro-App.</p>' +
        '<div class="ppw-photo"><div class="ph" id="w-ph">' + (files.photo ? '<img src="' + esc(files.photo.url) + '" alt="">' : W.photo_url ? '<img src="' + esc(W.photo_url) + '" alt="">' : esc((W.name || '?').charAt(0))) + '</div>' +
        '<div><label class="btn btn-outline" style="cursor:pointer">Profilfoto wählen<input type="file" accept="image/*" style="display:none" onchange="ppWPhoto(this)"></label><div style="color:var(--muted);font-size:.8rem;margin-top:6px">Freundliches Foto, gut beleuchtet</div></div></div>' +
        '<label class="f">Titelbild</label><div class="ppw-ban" id="w-ban">' + (files.banner ? (files.banner.url ? '<img src="' + esc(files.banner.url) + '" alt="">' : '') : '<img src="' + 'https://unqodusmfnioetpcexab.supabase.co/storage/v1/object/public/avatars/' + me.id + '/banner?v=' + Date.now() + '" alt="" onload="if(this.naturalWidth<50)this.remove()" onerror="this.remove()">') + '</div>' +
        '<div class="ppw-banb"><label class="btn btn-outline" style="cursor:pointer">Titelbild wählen<input type="file" accept="image/*" style="display:none" onchange="ppWBanner(this)"></label><button type="button" class="btn btn-outline" onclick="ppWBannerX()">Titelbild entfernen</button></div><div style="color:var(--muted);font-size:.8rem;margin-top:6px">Querformat. Das Wichtige in die Mitte, unten liegt deine Karte darüber.</div>' +
        '<label class="f" for="w-name">Vor- und Nachname</label><input type="text" id="w-name" value="' + esc(W.name) + '" autocomplete="name">' +
        '<label class="f" for="w-title">Berufsbezeichnung</label><select id="w-title">' + TITLES.map(function (t) { return '<option' + (t === W.title ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>' +
        '<label class="f" for="w-phone">Telefon</label><input type="tel" id="w-phone" value="' + esc(W.phone) + '" autocomplete="tel">' +
        '<label class="f" for="w-email">E-Mail</label><input type="email" id="w-email" value="' + esc(W.email) + '" autocomplete="email">' +
        '<label class="f">Sprachen, in denen du behandelst</label><div class="ppw-chips">' + LANGS.map(function (l) { return '<button type="button" class="ppw-chip' + (W.languages.indexOf(l[0]) >= 0 ? ' on' : '') + '" onclick="ppWLang(\'' + l[0] + '\',this)">' + esc(l[1]) + '</button>'; }).join('') + '</div>';
    } else if (step === 1) {
      h += '<h2>Wo behandelst du?</h2><p class="sub">Damit Patienten in deiner Nähe dich finden. Die genaue Adresse sehen sie erst nach der Buchung.</p>' +
        '<label class="f" for="w-land">Land</label><select id="w-land" onchange="ppWLand(this.value)">' + Object.keys(ppLand.L).map(function (k) { return '<option value="' + k + '"' + (k === W.land ? ' selected' : '') + '>' + ppLand.L[k][0] + '</option>'; }).join('') + '</select>' +
        '<label class="f" for="w-street">Straße und Hausnummer</label><input type="text" id="w-street" value="' + esc(W.street) + '" autocomplete="street-address">' +
        '<div style="display:grid;grid-template-columns:120px 1fr;gap:10px"><div><label class="f" for="w-zip">PLZ</label><input type="text" id="w-zip" maxlength="12" autocomplete="postal-code" placeholder="' + ppLand.L[W.land][3] + '" value="' + esc(W.zip || '') + '"></div><div><label class="f" for="w-city">Ort</label><input type="text" id="w-city" value="' + esc(W.city) + '"></div></div>' +
        '<label class="ppw-tog" for="w-praxis"><span>Patienten können in meine Praxis kommen</span><input type="checkbox" id="w-praxis"' + (W.in_praxis !== false ? ' checked' : '') + '></label>' +
        (W.land !== 'DE' || /trainer|osteo|pilates|yoga|ernaehrung/.test(beruf(W.title)) ? '' : '<label class="ppw-tog" for="w-gkv"><span>Ich behandle auch gesetzlich Versicherte (GKV)</span><input type="checkbox" id="w-gkv"' + (W.gkv ? ' checked' : '') + '></label>') +
        '<label class="ppw-tog" for="w-home"><span>Ich mache Hausbesuche</span><input type="checkbox" id="w-home"' + (W.home_visits ? ' checked' : '') + '></label>' +
        '<label class="ppw-tog" for="w-online"><span>Ich biete Online-Therapie per Video an</span><input type="checkbox" id="w-online"' + (W.online ? ' checked' : '') + '></label>';
    } else if (step === 2) {
      h += '<h2>Nachweise</h2><p class="sub">Damit Patienten sicher sein können, dass du deinen Beruf wirklich gelernt hast. Beides sehen nur du und das Prüf-Team von PhysioPro.</p>' +
        '<label class="f" for="w-dip"><span>1. </span><span>' + NACHWEIS[beruf(W.title)] + '</span></label><label class="ppw-drop" for="w-dip">' + (files.diploma ? '✓ ' + esc(files.diploma.file.name) : W.diploma_path ? '✓ Urkunde bereits hochgeladen – tippen zum Ersetzen' : 'Foto oder PDF der Urkunde wählen') + '</label><input type="file" id="w-dip" accept="image/*,application/pdf" style="display:none" onchange="ppWDip(this)">' +
        (prof && prof.ai_check ? '<div class="pp-ai" style="background:var(--primary-light)"><b>KI-Vorprüfung:</b> ' + esc(prof.ai_check.zusammenfassung || '') + '</div>' : '') +
        (needId() ? '<label class="f" for="w-aus" style="margin-top:20px">2. Reisepass oder Personalausweis</label><label class="ppw-drop" for="w-aus">' + (files.ausweis ? '✓ ' + esc(files.ausweis.file.name) : W.id_path ? '✓ Ausweis bereits hochgeladen – tippen zum Ersetzen' : 'Foto oder PDF des Ausweises wählen') + '</label><input type="file" id="w-aus" accept="image/*,application/pdf" style="display:none" onchange="ppWDip(this,1)">' +
          '<div class="ppw-tr"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg><div><b>So gehen wir mit deinem Ausweis um</b>Wir vergleichen nur Name und Foto. Ausweisnummer, Zugangsnummer (CAN) und Unterschrift darfst du abdecken. Der Ausweis wird nicht an eine KI geschickt und nach der Prüfung gelöscht. ' + (beruf(W.title) === 'physio' ? 'Die Urkunde prüft eine KI vor, entschieden wird immer von einem Menschen.' : 'Deinen Nachweis prüft ein Mensch.') + ' <a href="/datenschutz/#physio" target="_blank" rel="noopener">Datenschutz</a></div></div>' : '') +
        '<p style="color:var(--muted);font-size:.85rem;margin-top:12px">Tipp: ganzes Dokument, gerade fotografiert, ohne Spiegelungen.</p>';
    } else if (step === 3) {
      h += '<h2>Sprechzeiten</h2><p class="sub">In diesen Zeiten können Patienten online buchen. Du kannst sie später jederzeit ändern. Termine und Abwesenheiten in deinem Kalender werden automatisch freigehalten.</p>';
      DAYS.forEach(function (d) {
        var r = W.hours[d[0]] || []; var a = r[0] || ['17:00', '19:00'], b = r[1] || ['', ''];
        h += '<div class="ppw-day"><label style="display:flex;gap:8px;align-items:center;font-weight:800;min-width:120px"><input type="checkbox" id="w-d' + d[0] + '"' + (r.length ? ' checked' : '') + ' style="width:20px;height:20px;accent-color:var(--primary)">' + d[1] + '</label>' +
          '<div class="rg"><input type="time" id="w-a' + d[0] + '" value="' + a[0] + '" aria-label="' + d[1] + ' von"> – <input type="time" id="w-b' + d[0] + '" value="' + a[1] + '" aria-label="' + d[1] + ' bis">' +
          '<span style="color:var(--muted);font-size:.8rem">und</span><input type="time" id="w-c' + d[0] + '" value="' + b[0] + '" aria-label="' + d[1] + ' zweiter Block von"> – <input type="time" id="w-e' + d[0] + '" value="' + b[1] + '" aria-label="' + d[1] + ' zweiter Block bis"></div></div>';
      });
    } else if (step === 4) {
      h += '<h2>Leistungen</h2><p class="sub">Was bietest du an, wie lange dauert es und was kostet es? Leistungen mit „Video“ können Patienten online buchen.</p>' +
        '<label class="f" for="w-cur">Währung deiner Preise</label><select id="w-cur" style="margin-bottom:14px">' + (ppLand.waehrungen.indexOf(W.cur) < 0 ? [W.cur] : []).concat(ppLand.waehrungen).map(function (w) { return '<option' + (w === W.cur ? ' selected' : '') + '>' + w + '</option>'; }).join('') + '</select>' +
        '<div style="display:grid;grid-template-columns:1fr 84px 88px auto auto;gap:6px;font-size:.75rem;font-weight:800;color:var(--muted);padding:0 8px 4px"><span>Leistung</span><span>Minuten</span><span>Preis</span><span>Video</span><span></span></div>' +
        '<div id="w-svcs">' + W.services.map(svcRow).join('') + '</div>' +
        '<button class="btn btn-outline btn-sm" onclick="ppWSvcAdd()">+ Leistung</button><div class="ppw-chips" style="margin-top:12px">' + SUGGEST.map(function (s, i) { return '<button type="button" class="ppw-chip" onclick="ppWSvcAdd(' + i + ')">+ ' + esc(s[0]) + '</button>'; }).join('') + '</div>';
    } else if (step === 5) {
      h += '<h2>' + (edit ? 'Über mich' : 'Fast fertig!') + '</h2><p class="sub">Ein paar Sätze über dich – Schwerpunkte, Erfahrung, was Patienten erwartet.</p>' +
        '<label class="f" for="w-bio">Über mich</label><textarea id="w-bio" rows="5" maxlength="800" placeholder="z. B. Schwerpunkt Rücken und Knie, 8 Jahre Klinikerfahrung …">' + esc(W.bio || '') + '</textarea>' +
        '<div class="pp-card" style="margin-top:16px"><div class="av">' + (files.photo ? '<img src="' + esc(files.photo.url) + '" alt="" style="width:52px;height:52px;border-radius:50%;object-fit:cover">' : W.photo_url ? '<img src="' + esc(W.photo_url) + '" alt="">' : esc((W.name || '?').charAt(0))) + '</div><div><b>' + esc(W.name) + '</b><div style="color:var(--muted);font-size:.85rem">' + esc(W.title) + ' · ' + esc(W.city) + '</div><div style="color:var(--muted);font-size:.85rem">' + W.services.length + ' Leistungen · ' + Object.keys(W.hours).length + ' Tage' + (W.online ? ' · Online' : '') + (W.home_visits ? ' · Hausbesuche' : '') + (W.in_praxis !== false ? ' · Praxis' : '') + (W.gkv ? ' · GKV' : '') + '</div></div></div>';
    } else {
      var pl = window.ppPlan ? ppPlan() : null, beta = !pl || pl.source === 'beta', own = pl && /^(paid|grant|owner|team)$/.test(pl.source);
      if (own) W.plan_w = pl.plan;
      var pc = function (k, nm, pr, per, tx, tag) { return '<button type="button" class="ppw-pl' + (W.plan_w === k ? ' on' : '') + '" onclick="ppWPlan(\'' + k + '\')" aria-pressed="' + (W.plan_w === k) + '"><i></i><span><b>' + nm + (tag ? '<em>' + tag + '</em>' : '') + '</b><small>' + tx + '</small></span><strong>' + pr + '<small>' + per + '</small></strong></button>'; };
      h += '<h2>Wähle deinen Plan</h2><p class="sub">Patienten finden dich in jedem Plan. Du kannst jederzeit wechseln.</p>' +
        (own ? '<div class="ppw-tr"><div><b>Dein Plan ist schon aktiv</b>Du musst hier nichts auswählen.</div></div>' :
        pc('start', '<span data-notr="1">Start</span>', ppGeldHtml(0), 'für immer', 'Profil in der Suche, Kalender, Online-Buchung, Akte für bis zu ' + ((pl && pl.limit) || 15) + ' Patienten') +
        pc('pro', 'Pro', ppGeldHtml(beta ? 0 : 19), beta ? '<span>in der Beta, danach pro Monat:</span> ' + ppGeldHtml(19) : 'pro Monat', 'Unbegrenzt Patienten, Patienten-App, Chat, digitale Unterschriften, Video, KI', beta ? 'Gerade gratis' : 'Empfohlen') +
        pc('praxis', 'Praxis', ppGeldHtml(49), 'pro Monat', 'Alles aus Pro für mehrere Therapeut:innen mit eigenen Zugängen') +
        (ppGeldNote('x') ? '<p style="color:var(--muted);font-size:.85rem;margin-top:12px">' + ppGeldNote('19 € (Pro), 49 € (Praxis)') + '</p>' : '') +
        '<p style="color:var(--muted);font-size:.85rem;margin-top:12px">Monatlich kündbar, Preise zzgl. MwSt. Bezahlt wird erst im nächsten Schritt über Stripe – bei „Start“ und während der Beta bei „Pro“ zahlst du nichts.</p>');
    }
    h += '<div class="ppw-err" id="w-err"></div></div><div class="ppw-foot"><div>' + (step && !edit ? '<button class="btn btn-outline" onclick="ppWNav(-1)">Zurück</button>' : '') +
      '<button class="btn btn-primary" id="w-next" onclick="ppWNav(1)">' + (edit ? 'Speichern' : step === STEPS.length - 1 ? (prof && prof.status === 'approved' ? 'Profil speichern' : 'Fertig – zur Prüfung senden') : 'Weiter') + '</button></div></div>';
    o.innerHTML = h; o.classList.add('show'); o.scrollTop = 0;
  }
  function svcRow(s) {
    var mins = [15, 20, 25, 30, 40, 45, 50, 60, 75, 90];
    if (mins.indexOf(s.min) < 0) mins.push(s.min);
    return '<div class="ppw-svc"><input type="text" data-k="name" value="' + esc(s.name) + '" placeholder="Leistung" aria-label="Leistung">' +
      '<select data-k="min" aria-label="Minuten">' + mins.sort(function (a, b) { return a - b; }).map(function (m) { return '<option value="' + m + '"' + (m === s.min ? ' selected' : '') + '>' + m + ' min</option>'; }).join('') + '</select>' +
      '<input type="text" data-k="price" inputmode="decimal" value="' + (s.price ? String(s.price).replace('.', ',') : '') + '" placeholder="0,00" aria-label="Preis">' +
      '<label style="display:flex;align-items:center;gap:4px;font-size:.8rem;font-weight:700"><input type="checkbox" data-k="online"' + (s.online ? ' checked' : '') + ' style="accent-color:var(--primary)">Video</label>' +
      '<button type="button" class="btn btn-outline btn-xs" aria-label="Entfernen" onclick="this.parentNode.remove()">×</button></div>';
  }
  window.ppWSvcAdd = function (i) {
    var s = i == null ? { name: '', min: 30, price: 0, online: false } : { name: SUGGEST[i][0], min: SUGGEST[i][1], price: 0, online: /Video/.test(SUGGEST[i][0]) };
    var d = document.createElement('div'); d.innerHTML = svcRow(s); document.getElementById('w-svcs').appendChild(d.firstChild);
  };
  window.ppWLang = function (k, el) { var i = W.languages.indexOf(k); if (i >= 0) W.languages.splice(i, 1); else W.languages.push(k); el.classList.toggle('on'); };
  window.ppWExit = function () {
    if (!edit) { ppWClose(); return; }
    collect(); if (!changed()) { ppWClose(); return; }
    ppDialog({ title: 'Änderungen verwerfen?', text: 'Du hast dein Profil geändert, aber noch nicht gespeichert.', ok: 'Verwerfen' }).then(function (r) { if (r === 'ok') ppWClose(); });
  };
  window.ppWClose = function () { ov().classList.remove('show'); };
  function shrink(file, max) {
    return new Promise(function (res) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { res(b); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { res(file); };
      img.src = url;
    });
  }
  window.ppWPhoto = function (inp) {
    var f = inp.files && inp.files[0]; if (!f) return;
    shrink(f, 640).then(function (b) { files.photo = { blob: b, url: URL.createObjectURL(b) }; collect(); draw(); });
  };
  // Titelbild im Patienten-Profil: fester Speicherort, 1×1-Bild = entfernt (dann zeigt die App ihre Zeichnung)
  window.ppWBanner = function (inp) {
    var f = inp.files && inp.files[0]; if (!f) return;
    shrink(f, 1600).then(function (b) { files.banner = { blob: b, url: URL.createObjectURL(b) }; collect(); var o = ov(), y = o.scrollTop; draw(); o.scrollTop = y; });
  };
  window.ppWBannerX = function () {
    var c = document.createElement('canvas'); c.width = c.height = 1;
    c.toBlob(function (b) { files.banner = { blob: b, url: '' }; collect(); var o = ov(), y = o.scrollTop; draw(); o.scrollTop = y; }, 'image/jpeg');
  };
  window.ppWPlan = function (k) { W.plan_w = k; var o = ov(), y = o.scrollTop; draw(); o.scrollTop = y; };
  window.ppWDip = function (inp, id) {
    var f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 8 * 1024 * 1024) { document.getElementById('w-err').textContent = 'Datei zu groß (max. 8 MB).'; return; }
    var done = function (blob, name) { files[id ? 'ausweis' : 'diploma'] = { file: { name: name }, blob: blob, ext: f.type === 'application/pdf' || /pdf$/i.test(name) ? 'pdf' : 'jpg' }; var o = ov(), y = o.scrollTop; draw(); o.scrollTop = y; };
    if (/^image\//.test(f.type)) shrink(f, 2200).then(function (b) { done(b, f.name); }); else done(f, f.name);
  };
  window.ppWNav = function (d) {
    collect();
    if (edit) {
      var cur = step, bad = ''; [0, 1, 3, 4].concat(cur === 2 ? [2] : []).some(function (n) { step = n; bad = check(); return !!bad; });
      if (bad) { if (step !== cur) draw(); document.getElementById('w-err').textContent = bad; return; }
      step = cur; save(); return;
    }
    if (d < 0) { step = Math.max(0, step - 1); draw(); return; }
    var err = check(); if (err) { document.getElementById('w-err').textContent = err; return; }
    if (step < STEPS.length - 1) { step++; draw(); return; }
    save();
  };
  // Anderes Land: Währung und Postleitzahl-Beispiel wechseln mit
  window.ppWLand = function (l) { collect(); W.land = l; W.cur = ppLand.L[l][1]; if (!edit && W.cur !== 'EUR') W.services.forEach(function (x) { if (START_LEIST[beruf(W.title)].some(function (y) { return y.name === x.name && y.price === x.price; })) x.price = 0; }); draw(); };
  function geocode() {
    if (prof && prof.lat && prof.street === W.street && (prof.zip || '') === W.zip && prof.city === W.city && ppLand.von(prof).land === W.land) return Promise.resolve();
    W.lat = W.lng = null; var land = W.land === 'XX' ? '' : ', ' + ppLand.L[W.land][0], ort = [W.zip, W.city].filter(Boolean).join(' ');
    function setz(g) { if (g) { W.lat = g.lat; W.lng = g.lng; } return g; }
    return ppLand.suche(W.street + ', ' + ort + land, [W.land], 'de').then(setz).then(function (g) { if (!g) return ppLand.suche(ort + land, [W.land], 'de').then(setz); }).catch(function () {});
  }
  function save() {
    var c = sb(), btn = document.getElementById('w-next'), err = document.getElementById('w-err');
    btn.disabled = true; btn.textContent = 'Wird gespeichert …';
    var ts = Date.now(), newDip = !!files.diploma;
    var up = [];
    if (files.photo) up.push(c.storage.from('avatars').upload(me.id + '/foto-' + ts + '.jpg', files.photo.blob, { contentType: 'image/jpeg', upsert: true }).then(function (r) {
      if (r.error) throw r.error; W.photo_url = c.storage.from('avatars').getPublicUrl(me.id + '/foto-' + ts + '.jpg').data.publicUrl;
    }));
    if (files.banner) up.push(c.storage.from('avatars').upload(me.id + '/banner', files.banner.blob, { contentType: 'image/jpeg', upsert: true, cacheControl: '60' }).then(function (r) { if (r.error) throw r.error; }));
    if (files.diploma) up.push(c.storage.from('diplomas').upload(me.id + '/urkunde-' + ts + '.' + files.diploma.ext, files.diploma.blob, { contentType: files.diploma.ext === 'pdf' ? 'application/pdf' : 'image/jpeg', upsert: true }).then(function (r) {
      if (r.error) throw r.error; W.diploma_path = me.id + '/urkunde-' + ts + '.' + files.diploma.ext;
    }));
    if (files.ausweis) up.push(c.storage.from('diplomas').upload(me.id + '/ausweis-' + ts + '.' + files.ausweis.ext, files.ausweis.blob, { contentType: files.ausweis.ext === 'pdf' ? 'application/pdf' : 'image/jpeg', upsert: true }).then(function (r) {
      if (r.error) throw r.error; var oldId = W.id_path; W.id_path = me.id + '/ausweis-' + ts + '.' + files.ausweis.ext; if (oldId) c.storage.from('diplomas').remove([oldId]).then(function () {}, function () {});
    }));
    up.push(geocode());
    Promise.all(up).then(function () {
      var row = { id: me.id, name: W.name, title: W.title, photo_url: W.photo_url || null, bio: W.bio || null, phone: W.phone, email: W.email, street: W.street, zip: W.zip, city: W.city, lat: W.lat || null, lng: W.lng || null,
        home_visits: !!W.home_visits, in_praxis: W.in_praxis !== false, gkv: !!W.gkv, online: !!W.online, languages: W.languages, services: W.services.map(function (x) { return Object.assign({}, x, { cur: W.cur, land: W.land, tz: W.land === 'DE' ? 'Europe/Berlin' : W.land === ppLand.hier() || !prof ? ppLand.zone() || 'Europe/Berlin' : ppLand.von(prof).tz }); }), hours: W.hours, diploma_path: W.diploma_path, updated_at: new Date().toISOString() };
      if (idOk) row.id_path = W.id_path || null;
      if (prof) delete row.id;
      return (prof ? c.from('therapists').update(row).eq('id', me.id) : c.from('therapists').insert(row)).then(function (r) { if (r.error) throw r.error; });
    }).then(function () {
      if (newDip && beruf(W.title) === 'physio') c.functions.invoke('plattform', { body: { action: 'verify_diploma' } }).catch(function () {});
      return loadMe();
    }).then(function () {
      if (edit) {
        if (prof) { W = Object.assign(W, JSON.parse(JSON.stringify(prof))); if (window.ppRechn) ppRechn.profil(W.land, W.cur); }
        files = { photo: null, banner: null, diploma: null, ausweis: null }; var y = ov().scrollTop; draw(); ov().scrollTop = y; collect(); base = JSON.stringify(W);
        var b = document.getElementById('w-next'); b.textContent = '✓ Gespeichert'; setTimeout(function () { if (b.isConnected) b.textContent = 'Speichern'; }, 2200);
        try { renderStart(); } catch (e) {}
        return;
      }
      var pl = window.ppPlan ? ppPlan() : null, pay = '';
      if (!(pl && /^(paid|grant|owner|team)$/.test(pl.source)) && window.ppCheckout) { if (W.plan_w === 'praxis') pay = 'praxis'; else if (W.plan_w === 'pro' && pl && pl.source !== 'beta') pay = 'pro'; }
      ov().innerHTML = '<div class="ppw-in ppw-done"><div class="big">✓</div><h2>' + (prof && prof.status === 'approved' ? 'Profil gespeichert' : 'Danke! Dein Profil wird geprüft') + '</h2><p class="sub">' +
        (prof && prof.status === 'approved' ? 'Patienten sehen deine Änderungen sofort.' : 'Wir prüfen deine Nachweise und schalten dich dann für die Suche frei. PhysioPro kannst du schon jetzt nutzen.') +
        '</p>' + (pay ? '<p class="sub"><b>Noch ein Schritt:</b> Du hast den Plan ' + (pay === 'praxis' ? 'Praxis' : 'Pro') + ' gewählt.</p><button class="btn btn-primary" style="min-height:52px;padding:0 28px;margin-bottom:10px" onclick="ppWClose();ppPlans();ppCheckout(\'' + pay + '\')">Weiter zur Bezahlung</button><br><button class="btn btn-outline" style="min-height:48px;padding:0 24px" onclick="ppWClose();showPage(\'start\')">Später</button>' :
          '<button class="btn btn-primary" style="min-height:52px;padding:0 28px" onclick="ppWClose();showPage(\'start\')">Zu meinem Dashboard</button>') + '</div>';
      try { renderStart(); } catch (e) {}
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = edit ? 'Speichern' : 'Profil speichern';
      err.textContent = 'Speichern fehlgeschlagen: ' + (e && e.message || e);
    });
  }

  // ── Online-Zahlungen (Stripe Connect) ──
  window.ppPayments = function () {
    var c = sb(); if (!c) return;
    if (!prof) { alert('Bitte zuerst dein Profil anlegen.'); ppWizard(); return; }
    var o = ov(); o.innerHTML = '<div class="ppw-in"><div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="ppWClose()">Schließen</button></div><h2>Trinkgeld über Stripe</h2><p class="sub">Lädt …</p></div>'; o.classList.add('show');
    c.functions.invoke('plattform', { body: { action: 'stripe_status' } }).then(function (r) {
      var d = r.data || {}, h = '<div class="ppw-in"><div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="ppWClose()">Schließen</button></div><h2>Trinkgeld über Stripe</h2>';
      if (d.ready) h += '<p class="sub">✓ Dein Stripe-Konto ist verbunden. Patienten sehen im Chat den Knopf „Trinkgeld“ und zahlen mit Apple Pay, Google Pay oder Karte. Das Geld geht direkt auf dein Stripe-Konto und wird automatisch auf dein Bankkonto ausgezahlt.</p>';
      else h += '<p class="sub">Verbinde ein kostenloses Stripe-Konto, damit Patienten dir im Chat ein Trinkgeld geben können (Apple Pay, Google Pay, Karte). Stripe fragt nach deinen Daten und deinem Bankkonto – das dauert etwa 5 Minuten.</p>' +
        (d.connected ? '<p class="sub">Die Einrichtung ist noch nicht abgeschlossen.</p>' : '') +
        '<button class="btn btn-primary" style="min-height:52px;padding:0 24px" onclick="ppStripeGo(this)">' + (d.connected ? 'Einrichtung fortsetzen' : 'Mit Stripe verbinden') + '</button><div class="ppw-err" id="w-err">' + esc(d.error || '') + '</div>';
      o.innerHTML = h + '</div>';
    });
  };
  window.ppStripeGo = function (b) {
    b.disabled = true; b.textContent = 'Weiterleitung …';
    sb().functions.invoke('plattform', { body: { action: 'stripe_onboard', return_url: location.origin + location.pathname } }).then(function (r) {
      if (r.data && r.data.url) location.href = r.data.url;
      else { b.disabled = false; b.textContent = 'Mit Stripe verbinden'; document.getElementById('w-err').textContent = (r.data && r.data.error) || 'Fehler'; }
    });
  };

  // ── Sprechzeiten direkt ändern (ohne Profil-Assistent) ──
  // Sprechzeiten: erst Tage + eine Uhrzeit für alle, auf Wunsch jeder Tag einzeln. Ohne Profil merkt sich das Gerät die Zeiten bis zum Profil.
  function zeitenLokal() { try { var h = JSON.parse(localStorage.getItem('physio_zeiten_neu') || 'null'); return h && Object.keys(h).length ? h : null; } catch (e) { return null; } }
  window.ppZeiten = function () { return (prof && prof.hours && Object.keys(prof.hours).length ? prof.hours : null) || zeitenLokal(); };
  window.ppProfBereit = function () { return profLoaded; };
  var HM = 'einfach', HT = {}, HZ = ['09:00', '17:00'];
  function gleich(H) { var k = Object.keys(H || {}), e = k.length && JSON.stringify(H[k[0]]); return k.every(function (d) { return H[d].length === 1 && JSON.stringify(H[d]) === e; }); }
  function hLesen() { // aktuelle Eingaben als Zeiten
    var H = {};
    if (HM === 'einfach') { if (document.getElementById('h-von')) HZ = [v('h-von'), v('h-bis')]; if (HZ[0] && HZ[1] && HZ[0] < HZ[1]) DAYS.forEach(function (d) { if (HT[d[0]]) H[d[0]] = [[HZ[0], HZ[1]]]; }); return H; }
    DAYS.forEach(function (d) {
      if (!document.getElementById('h-d' + d[0]).checked) return;
      var r = [[v('h-a' + d[0]), v('h-b' + d[0])]]; if (v('h-c' + d[0]) && v('h-e' + d[0])) r.push([v('h-c' + d[0]), v('h-e' + d[0])]);
      r = r.filter(function (x) { return x[0] && x[1] && x[0] < x[1]; }); if (r.length) H[d[0]] = r;
    });
    return H;
  }
  function hZeichnen(H, back) {
    var o = ov(), h = '<div class="ppw-in"><div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="ppHoursClose()">‹ Zurück' + (back === 'kalender' ? ' zum Kalender' : '') + '</button></div>' +
      '<h2>Sprechzeiten</h2><p class="sub">In diesen Zeiten können Patienten online buchen. Im Kalender sind sie hell, der Rest grau.</p>';
    if (HM === 'einfach') {
      h += '<b class="ppw-lb">An welchen Tagen arbeitest du?</b><div class="ppw-tage">' + DAYS.map(function (d) { return '<button type="button" class="' + (HT[d[0]] ? 'on' : '') + '" aria-pressed="' + !!HT[d[0]] + '" aria-label="' + d[1] + '" data-d="' + d[0] + '" onclick="ppHoursTag(this)">' + d[1].slice(0, 2) + '</button>'; }).join('') + '</div>' +
        '<div class="ppw-vb"><label>Von<input type="time" id="h-von" value="' + HZ[0] + '"></label><label>Bis<input type="time" id="h-bis" value="' + HZ[1] + '"></label></div>' +
        '<button type="button" class="btn btn-outline" style="margin-top:16px" onclick="ppHoursModus(\'einzeln\')">Pausen oder jeden Tag anders</button>';
    } else {
      DAYS.forEach(function (d) {
        var r = H[d[0]] || []; var a = r[0] || HZ, b = r[1] || ['', ''];
        h += '<div class="ppw-day"><label style="display:flex;gap:8px;align-items:center;font-weight:800;min-width:120px"><input type="checkbox" id="h-d' + d[0] + '"' + (r.length ? ' checked' : '') + ' style="width:20px;height:20px;accent-color:var(--primary)">' + d[1] + '</label>' +
          '<div class="rg"><input type="time" id="h-a' + d[0] + '" value="' + a[0] + '" aria-label="' + d[1] + ' von"> – <input type="time" id="h-b' + d[0] + '" value="' + a[1] + '" aria-label="' + d[1] + ' bis">' +
          '<span style="color:var(--muted);font-size:.8rem">und</span><input type="time" id="h-c' + d[0] + '" value="' + b[0] + '" aria-label="' + d[1] + ' zweiter Block von"> – <input type="time" id="h-e' + d[0] + '" value="' + b[1] + '" aria-label="' + d[1] + ' zweiter Block bis"></div></div>';
      });
    }
    h += '<div class="ppw-err" id="h-err"></div></div><div class="ppw-foot"><div><button class="btn btn-outline" onclick="ppHoursClose()">Abbrechen</button><button class="btn btn-primary" id="h-save" onclick="ppHoursSave()">Speichern</button></div></div>';
    o.innerHTML = h; o.classList.add('show'); o.scrollTop = 0; hoursBack = back;
  }
  window.ppHoursTag = function (b) { var k = b.getAttribute('data-d'); HT[k] = !HT[k]; b.classList.toggle('on', !!HT[k]); b.setAttribute('aria-pressed', !!HT[k]); };
  window.ppHoursModus = function (m) { var H = hLesen(); HM = m; hZeichnen(H, hoursBack); };
  window.ppHours = function (back) {
    var go = function () {
      var H = window.ppZeiten() || {}, k = Object.keys(H); HT = {}; k.forEach(function (d) { HT[d] = true; });
      if (!k.length) ['1', '2', '3', '4', '5'].forEach(function (d) { HT[d] = true; });
      HM = gleich(H) ? 'einfach' : 'einzeln'; HZ = k.length && H[k[0]][0] ? H[k[0]][0].slice() : ['09:00', '17:00'];
      hZeichnen(H, back);
    };
    if (!me) loadMe().then(go, go); else go();
  };
  var hoursBack = null;
  window.ppHoursClose = function () {
    ppWClose();
    if (hoursBack === 'kalender') { try { showPage('dashboard'); renderDashWeek(); } catch (e) {} }
  };
  window.ppHoursSave = function () {
    var H = hLesen(), err = document.getElementById('h-err'), b = document.getElementById('h-save');
    if (!Object.keys(H).length) { err.textContent = 'Bitte mindestens einen Tag mit gültigen Zeiten wählen.'; return; }
    var fertig = function () { b.textContent = '✓ Gespeichert'; try { renderStart(); } catch (e) {} setTimeout(ppHoursClose, 500); };
    b.disabled = true; b.textContent = 'Speichert …';
    if (!prof) { try { localStorage.setItem('physio_zeiten_neu', JSON.stringify(H)); } catch (e) {} fertig(); return; }
    sb().from('therapists').update({ hours: H, updated_at: new Date().toISOString() }).eq('id', me.id).then(function (r) {
      if (r.error) { b.disabled = false; b.textContent = 'Speichern'; err.textContent = 'Speichern fehlgeschlagen: ' + r.error.message; return; }
      prof.hours = H; fertig();
    });
  };

  // ── Patienten-Dokumente (Patient unterschreibt mit dem Finger in der App) ──
  var DOCS = null;
  window.ppDocs = function () {
    if (!prof) { alert('Bitte zuerst dein Profil anlegen (Mein Profil).'); ppWizard(); return; }
    if (!window.PP_DOCS) { alert('Bitte Seite neu laden.'); return; }
    DOCS = PP_DOCS.raw(prof).map(function (d) { return { key: d.key, title: d.title, body: d.body, on: d.on }; });
    drawDocs();
  };
  function drawDocs(msg) {
    var o = ov();
    o.innerHTML = '<div class="ppw-in"><div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="ppWClose()">Schließen</button></div>' +
      '<h2>Patienten-Dokumente</h2><p class="sub">Diese Dokumente unterschreibt jeder Patient in der App <b>mit dem Finger</b>, bevor er den ersten Termin bucht. Die App führt ihn Schritt für Schritt durch. Unterschriebene Dokumente findest du in der Akte des Patienten unter „Patienten-App“.</p>' +
      '<p class="sub" style="background:#FFF7EE;border-radius:12px;padding:10px 12px">Platzhalter: <b>{PHYSIO}</b> = dein Name, <b>{PATIENT}</b> = Name des Patienten, <b>{DATUM}</b> = heutiges Datum. Die Vorlagen sind ein Entwurf – bitte rechtlich prüfen lassen. Wenn du einen Text änderst, unterschreiben Patienten die neue Fassung beim nächsten Öffnen der App erneut.</p>' +
      DOCS.map(function (d, i) {
        return '<div class="pp-card" style="display:block;margin-top:14px">' +
          '<label class="ppw-tog" style="margin:0 0 10px"><span><b>' + esc(d.title) + '</b><br><small style="font-weight:600">Patienten unterschreiben dieses Dokument</small></span><input type="checkbox" onchange="ppDocSet(' + i + ',\'on\',this.checked)"' + (d.on ? ' checked' : '') + '></label>' +
          '<label class="f">Titel</label><input type="text" value="' + esc(d.title) + '" oninput="ppDocSet(' + i + ',\'title\',this.value)">' +
          '<label class="f">Text</label><textarea rows="10" style="width:100%;font:inherit;line-height:1.45;margin-bottom:10px" oninput="ppDocSet(' + i + ',\'body\',this.value)">' + esc(d.body) + '</textarea>' +
          '<button class="btn btn-outline btn-sm" onclick="ppDocReset(' + i + ')">Auf Vorlage zurücksetzen</button></div>';
      }).join('') +
      '<div class="ppw-nav" style="margin-top:18px"><button class="btn btn-primary" style="min-height:52px;padding:0 28px" onclick="ppDocsSave(this)">Speichern</button></div><div class="ppw-err" id="d-err">' + esc(msg || '') + '</div></div>';
    o.classList.add('show');
  }
  window.ppMyProfile = function () { return prof; };
  window.ppDocSet = function (i, k, v) { if (DOCS && DOCS[i]) DOCS[i][k] = v; };
  window.ppDocReset = async function (i) {
    var def = PP_DOCS.defaults().filter(function (x) { return x.key === DOCS[i].key; })[0];
    if (def && await ppAsk('Text auf die Vorlage zurücksetzen?')) { DOCS[i].title = def.title; DOCS[i].body = def.body; drawDocs(); }
  };
  window.ppDocsSave = function (b) {
    b.disabled = true; b.textContent = 'Speichert …';
    sb().from('therapists').update({ docs: DOCS, updated_at: new Date().toISOString() }).eq('id', me.id).then(function (r) {
      if (r.error) { b.disabled = false; b.textContent = 'Speichern'; var e = document.getElementById('d-err'); if (e) e.textContent = 'Speichern fehlgeschlagen: ' + r.error.message; return; }
      prof.docs = DOCS; b.textContent = '✓ Gespeichert'; setTimeout(function () { ppWClose(); }, 700);
    });
  };

  // ── Freigaben (Admin) ──
  window.ppAdmin = function () {
    var c = sb(); var o = ov();
    o.innerHTML = '<div class="ppw-in"><div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="ppWClose()">Schließen</button></div><h2>Freigaben</h2><p class="sub">Lädt …</p></div>'; o.classList.add('show');
    c.from('therapists').select('*').order('created_at', { ascending: false }).then(function (r) {
      var list = r.data || [];
      var h = '<div class="ppw-in"><div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="ppWClose()">Schließen</button></div><h2>Freigaben</h2><p class="sub">' + list.filter(function (t) { return t.status === 'pending'; }).length + ' warten auf Prüfung.</p>';
      h += list.length ? list.map(function (t) {
        var ai = t.ai_check || null, col = ai && ai.empfehlung === 'freigeben' ? '#E3F4EC' : ai && ai.empfehlung === 'ablehnen' ? '#FBE0DD' : '#FFF1D1';
        return '<div class="pp-card" style="align-items:flex-start;flex-wrap:wrap">' + (t.photo_url ? '<img src="' + esc(t.photo_url) + '" alt="">' : '<div class="av">' + esc(t.name.charAt(0)) + '</div>') +
          '<div style="flex:1;min-width:200px"><b>' + esc(t.name) + '</b> <span class="badge ' + (t.status === 'approved' ? 'badge-green' : t.status === 'rejected' ? 'badge-red' : 'badge-yellow') + '">' + ({ pending: 'wartet', approved: 'freigegeben', rejected: 'abgelehnt' }[t.status]) + '</span>' +
          '<div style="color:var(--muted);font-size:.85rem">' + esc(t.title) + ' · ' + esc(t.zip || '') + ' ' + esc(t.city || '') + '<br>' + esc(t.email || '') + ' · ' + esc(t.phone || '') + '</div>' +
          '<div class="pp-ai" style="background:' + col + ';color:#1B2230">' + (ai ? '<b>KI: ' + esc(ai.empfehlung || '?') + '</b> (' + esc(ai.vertrauen != null ? ai.vertrauen : '?') + ') – ' + esc(ai.zusammenfassung || '') + (ai.name_auf_dokument ? '<br>Name auf Dokument: ' + esc(ai.name_auf_dokument) : '') + (ai.auffaelligkeiten && ai.auffaelligkeiten.length ? '<br>Auffällig: ' + esc(ai.auffaelligkeiten.join('; ')) : '') : 'Noch keine KI-Prüfung') + '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' + (t.diploma_path ? '<button class="btn btn-outline btn-sm" data-p="' + esc(t.diploma_path) + '" onclick="ppDip(this.getAttribute(\'data-p\'))">Urkunde ansehen</button>' : '') +
            (t.id_path ? '<button class="btn btn-outline btn-sm" data-p="' + esc(t.id_path) + '" onclick="ppDip(this.getAttribute(\'data-p\'))">Ausweis ansehen</button>' : '<span style="align-self:center;font-size:.82rem;font-weight:700;color:var(--muted)">' + (t.id_checked_at ? 'Ausweis geprüft am ' + new Date(t.id_checked_at).toLocaleDateString('de-DE') + ' und gelöscht' : 'Kein Ausweis hochgeladen') + '</span>') +
            (t.diploma_path ? '<button class="btn btn-outline btn-sm" data-id="' + esc(t.id) + '" onclick="ppAiCheck(this)">' + (ai ? 'KI erneut prüfen' : 'KI-Prüfung starten') + '</button>' : '') +
          '<button class="btn btn-primary btn-sm" data-id="' + t.id + '" data-f="' + esc(t.id_path || '') + '" onclick="ppReview(this.getAttribute(\'data-id\'),true,this.getAttribute(\'data-f\'))">Freigeben</button><button class="btn btn-danger btn-sm" data-id="' + t.id + '" data-f="' + esc(t.id_path || '') + '" onclick="ppReview(this.getAttribute(\'data-id\'),false,this.getAttribute(\'data-f\'))">Ablehnen</button></div></div></div>';
      }).join('') : '<p class="sub">Noch keine Registrierungen.</p>';
      o.innerHTML = h + '</div>';
    });
  };
  window.ppAiCheck = function (b) {
    b.disabled = true; b.textContent = 'KI prüft … (ca. 20 s)';
    sb().functions.invoke('plattform', { body: { action: 'verify_diploma', therapist_id: b.getAttribute('data-id') } }).then(function (r) {
      var d = r.data || {};
      if (d.ok) { ppAdmin(); return; }
      b.disabled = false; b.textContent = 'KI-Prüfung starten';
      alert(d.error || (r.error && r.error.message) || 'Fehler bei der KI-Prüfung');
    });
  };
  window.ppDip = function (p) { sb().storage.from('diplomas').createSignedUrl(p, 300).then(function (r) { if (r.data) window.open(r.data.signedUrl, '_blank', 'noopener'); }); };
  // Nach der Entscheidung wird das Ausweisbild gelöscht (es bleibt nur der Vermerk „geprüft am“)
  window.ppReview = async function (id, ok, idFile) {
    var note = null;
    if (!ok) { var q = await ppDialog({ title: 'Grund für die Ablehnung', text: 'Die Physio sieht diesen Text.', input: 'Urkunde nicht lesbar oder nicht passend.', ok: 'Ablehnen' }); if (q === 'cancel') return; note = q.value; }
    var go = function () { sb().rpc('admin_review', { t: id, approve: ok, note: note }).then(function (r) { if (r.error) alert(r.error.message); ppAdmin(); }); };
    if (!idFile) { go(); return; }
    sb().storage.from('diplomas').remove([idFile]).then(function (r) { if (r && r.error) alert('Der Ausweis konnte nicht gelöscht werden: ' + r.error.message); go(); });
  };

  // ── Start: nach Anmeldung Profil prüfen; ?register=1 öffnet den Assistenten ──
  var tries = 0, q = new URLSearchParams(location.search);
  (function wait() {
    var c = sb();
    if (!c) { if (tries++ < 60) setTimeout(wait, 500); return; }
    c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) { if (tries++ < 600) setTimeout(wait, 1500); return; }
      loadMe().then(function () {
        var auto = false; try { auto = !prof && profLoaded && me && me.user_metadata && me.user_metadata.role === 'physio' && !sessionStorage.getItem('ppw_auto'); } catch (e) {}
        if (!prof && profLoaded && (q.get('register') === '1' || auto)) { try { sessionStorage.setItem('ppw_auto', '1'); } catch (e) {} ppWizard(); }
        if (q.get('stripe') === 'done') ppPayments();
        if (q.get('register') || q.get('stripe')) history.replaceState(null, '', location.pathname);
      });
    });
  })();
})();
