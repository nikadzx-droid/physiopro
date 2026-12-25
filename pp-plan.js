// PhysioPro – Mitgliedschaft (Start / Pro / Praxis), Limit-Hinweis und Gratis-Zugänge für Admins
(function () {
  'use strict';
  function sb() { return window.PhysioSB || null; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var PLAN = null, isAdmin = false, yearly = false;
  var NAMES = { start: 'Start', pro: 'Pro', praxis: 'Praxis' };
  var RANK = { start: 0, pro: 1, praxis: 2 };
  // Was braucht welchen Plan
  var NEEDS = { patientenapp: 'pro', chat: 'pro', dokumente: 'pro', video: 'pro', ki_befund: 'pro', ki_rezept: 'pro', team: 'praxis' };
  var CHECK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
  var ic = function (p) { return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };

  var css = document.createElement('style');
  css.textContent = [
    '.ppl-in{max-width:560px;margin:0 auto;padding:22px 18px 60px;display:flex;flex-direction:column;gap:16px}',
    '.ppl-in h2{font-size:1.7rem;font-weight:800;margin:0;color:var(--navy,#1B2230);letter-spacing:-.3px}',
    '.ppl-sub{margin:0;color:var(--muted);line-height:1.45}',
    '.ppl-beta{background:#2F66F0;color:#fff;border-radius:20px;padding:16px;display:flex;gap:12px;align-items:center}',
    '.ppl-beta .i{width:44px;height:44px;flex-shrink:0;border-radius:14px;background:#FFC857;color:#2F66F0;display:flex;align-items:center;justify-content:center}',
    '.ppl-beta b{display:block}.ppl-beta span{font-size:.88rem;color:#C9D6E8}',
    '.ppl-note svg{flex-shrink:0;width:20px;height:20px}.ppl-note{background:var(--white,#fff);border:1px solid var(--border);border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;font-size:.9rem}',
    '.ppl-tog{background:#E6E9EE;border-radius:14px;padding:4px;display:flex}.ppl-tog button{flex:1;min-height:44px;border:0;border-radius:11px;background:transparent;font:inherit;font-weight:700;cursor:pointer;color:var(--text)}.ppl-tog button.on{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.08)}',
    '.ppl-card{background:var(--white,#fff);border:1px solid var(--border);border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:12px;position:relative}',
    '.ppl-card.rec{border:2px solid #2F66F0}.ppl-card .tag{position:absolute;top:-12px;left:18px;font-size:.75rem;font-weight:800;color:#2F66F0;background:#FFC857;border-radius:999px;padding:4px 12px}',
    '.ppl-card .hd{display:flex;align-items:center;justify-content:space-between;gap:10px}.ppl-card .nm{display:flex;align-items:center;gap:10px;font-size:1.2rem;font-weight:800}',
    '.ppl-card .ico{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center}',
    '.ppl-card .cur{font-size:.75rem;font-weight:700;background:#E6E9EE;border-radius:999px;padding:5px 10px;color:#3A4556}',
    '.ppl-card .pr{font-size:2rem;font-weight:800}.ppl-card .pr small{font-size:.9rem;font-weight:500;color:var(--muted);margin-left:6px}',
    '.ppl-card ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.ppl-card li{display:flex;gap:10px;line-height:1.35}.ppl-card li svg{flex-shrink:0;margin-top:1px;color:#2F66F0}',
    '.ppl-card .btn{min-height:50px;font-size:1rem;justify-content:center}',
    '.ppl-foot{text-align:center;color:var(--muted);font-size:.85rem;line-height:1.5}',
    '.ppl-sheet{position:fixed;inset:0;z-index:700;background:rgba(27,34,48,.45);display:flex;align-items:flex-end;justify-content:center}',
    '.ppl-sheet>div{background:var(--white,#fff);width:100%;max-width:460px;border-radius:28px 28px 0 0;padding:22px 22px calc(26px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px;text-align:center}',
    '@media(min-width:700px){.ppl-sheet{align-items:center}.ppl-sheet>div{border-radius:28px}}',
    '.ppl-badge{display:inline-block;font-size:.8rem;font-weight:800;background:#FFC857;color:#2F66F0;border-radius:999px;padding:4px 10px}',
    '.ppl-row{display:flex;gap:10px;align-items:center;background:var(--white,#fff);border:1px solid var(--border);border-radius:16px;padding:12px 14px;flex-wrap:wrap}',
    '.ppl-form{display:grid;grid-template-columns:1fr 130px;gap:8px}.ppl-form input,.ppl-form select{width:100%;box-sizing:border-box;min-height:44px}',
    '[data-theme="dark"] .ppl-tog{background:#1E2438}[data-theme="dark"] .ppl-tog button.on{background:#2D3348}'
  ].join('\n');
  document.head.appendChild(css);

  function ov() {
    var o = document.getElementById('ppl'); if (!o) { o = document.createElement('div'); o.id = 'ppl'; o.className = 'ppw'; document.body.appendChild(o); }
    o.classList.add('show'); o.scrollTop = 0; return o;
  }
  window.pplClose = function () { var o = document.getElementById('ppl'); if (o) o.classList.remove('show'); };
  var TOP = '<div class="ppw-top"><button class="btn btn-outline btn-sm" onclick="pplClose()">Schließen</button></div>';

  // ── Plan laden ──
  function load() {
    var c = sb(); if (!c) return Promise.resolve(null);
    return c.auth.getSession().then(function (s) {
      if (!s.data || !s.data.session) return null;
      return Promise.all([c.rpc('my_plan'), c.rpc('is_admin')]).then(function (r) {
        // Ohne eingerichtete Datenbank-Funktion: nichts sperren
        PLAN = (r[0] && !r[0].error && r[0].data) || { plan: 'pro', source: 'beta', limit: null, missing: true };
        isAdmin = !!(r[1] && r[1].data);
        menu();
        return PLAN;
      });
    });
  }
  window.ppPlan = function () { return PLAN; };
  window.ppPlanHas = function (f) { var need = NEEDS[f] || 'start'; return !PLAN || RANK[PLAN.plan] >= RANK[need]; };

  function menu() {
    var set = document.getElementById('dd-settings');
    if (!set || document.getElementById('ppl-menu')) return;
    var box = document.createElement('div'); box.id = 'ppl-menu';
    box.innerHTML = '<button class="dropdown-item" onclick="ppPlans();closeDropdown()">' + ic('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>') + 'Mitgliedschaft <span data-notr="1" class="ppl-badge" style="margin-left:auto">' + esc(NAMES[PLAN.plan] || 'Start') + '</span></button>' +
      (isAdmin ? '<button class="dropdown-item" onclick="ppGrants();closeDropdown()">' + ic('<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 21V7"/>') + 'Gratis-Zugänge vergeben</button>' : '');
    set.insertBefore(box, set.firstChild);
  }

  // ── Pläne ansehen ──
  function card(key, o) {
    var cur = PLAN && PLAN.plan === key;
    return '<div class="ppl-card' + (o.rec ? ' rec' : '') + '">' + (o.rec ? '<span class="tag">Empfohlen</span>' : '') +
      '<div class="hd"><div class="nm"><span class="ico" style="background:' + o.bg + ';color:' + o.fg + '">' + o.icon + '</span><span data-notr="1">' + NAMES[key] + '</span>' + '</div>' + (cur ? '<span class="cur">Dein Plan</span>' : '') + '</div>' +
      '<div class="pr">' + o.price + '<small>' + o.per + '</small></div>' +
      '<ul>' + o.items.map(function (x) { return '<li>' + CHECK + '<span>' + x + '</span></li>'; }).join('') + '</ul>' + (o.btn || '') + '</div>';
  }
  window.ppPlans = function () {
    var p = PLAN || { plan: 'start', source: 'free' };
    var dd = function (x) { return x ? new Date(x).toLocaleDateString('de-DE') : ''; };
    var src = { owner: 'Du bist Inhaberin der Plattform – alles ist freigeschaltet.', grant: 'Du hast einen geschenkten Zugang' + (p.until ? ' bis ' + new Date(p.until).toLocaleDateString('de-DE') : '') + '.', team: 'Du nutzt den Praxis-Plan deiner Praxis.', paid: (p.status === 'past_due' ? 'Die letzte Zahlung hat nicht geklappt – bitte Zahlungsart prüfen.' : p.cancel_at_end ? 'Gekündigt, läuft noch bis ' + dd(p.until) + '.' : 'Danke für dein Abo! Nächste Abbuchung am ' + dd(p.until) + '.'), beta: '', free: '' }[p.source] || '';
    var y = yearly;
    var per = y ? 'pro Jahr' : 'pro Monat';
    var cta = function (k) {
      if (p.source === 'paid') return p.plan === k ? '<button class="btn btn-primary" onclick="ppPortal()">Abo verwalten</button>' : '';
      if (isAdmin) return '';
      if (RANK[p.plan] >= RANK[k] && p.source !== 'beta') return '';
      if (p.source === 'beta') return k === 'pro' ? '' : '<button class="btn btn-outline" onclick="ppCheckout(\'praxis\')">Praxis buchen</button>';
      return '<button class="btn ' + (k === 'pro' ? 'btn-primary' : 'btn-outline') + '" onclick="ppCheckout(\'' + k + '\')">' + NAMES[k] + ' buchen</button>';
    };
    var h = '<div class="ppl-in">' + TOP + '<h2>Wähle deinen Plan</h2><p class="ppl-sub">Patient:innen finden dich in jedem Plan. Mehr Werkzeuge für die Behandlung gibt es mit Pro und Praxis.</p>';
    if (p.source === 'beta') h += '<div class="ppl-beta"><div class="i">' + ic('<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 21V7"/>') + '</div><div><b>Beta: Pro ist gerade gratis</b><span>Du zahlst erst, wenn die Beta endet. Wir sagen dir vorher Bescheid.</span></div></div>';
    else if (src) h += '<div class="ppl-beta"><div class="i">' + ic('<path d="M5 12l5 5L20 7"/>') + '</div><div><b><span data-notr="1">' + esc(NAMES[p.plan]) + '</span> ist aktiv</b><span>' + esc(src) + '</span></div></div>';
    h += '<div class="ppl-note">' + ic('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>') + '<span><b>In allen Plänen:</b> dein Profil in der Physio-Suche – Patient:innen in der Nähe finden dich und buchen direkt.</span></div>';
    h += '<div class="ppl-tog" role="group" aria-label="Abrechnung"><button class="' + (y ? '' : 'on') + '" onclick="ppPlanYear(false)">Monatlich</button><button class="' + (y ? 'on' : '') + '" onclick="ppPlanYear(true)">Jährlich · 2 Monate gratis</button></div>';
    h += card('start', { bg: '#E6EEFF', fg: '#2F66F0', icon: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'), price: ppGeldHtml(0), per: 'für immer',
      items: ['Profil in der Physio-Suche', 'Kalender und Online-Buchung', 'Patientenakte für bis zu ' + ((p.limit) || 15) + ' Patient:innen'] });
    h += card('pro', { rec: true, bg: '#FFF1D1', fg: '#8A5A00', icon: ic('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'), price: ppGeldHtml(y ? 190 : 19), per: per,
      items: ['Alles aus Start, unbegrenzt viele Patient:innen', 'Patienten-App mit Heimübungen und Fotos', 'Chat mit Push-Benachrichtigungen', 'Dokumente digital unterschreiben lassen', 'Termin-E-Mails und Videoanruf', 'KI-Vorschlag aus Befund und Bildgebung'], btn: cta('pro') });
    h += card('praxis', { bg: '#DDF3EE', fg: '#0F6B5C', icon: ic('<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M10 21v-5h4v5"/>'), price: ppGeldHtml(y ? 490 : 49), per: per,
      items: ['Alles aus Pro', 'Mehrere Therapeut:innen, Beitritt per Praxis-Code', 'Rollen: Chef:in und Therapeut:in', 'Statistiken für die ganze Praxis'], btn: cta('praxis') });
    h += '' + (ppGeldNote('x') ? '<p class="ppl-foot">' + ppGeldNote(y ? '190 € (Pro), 490 € (Praxis)' : '19 € (Pro), 49 € (Praxis)') + '</p>' : '') + '<p class="ppl-foot">Monatlich kündbar. Preise zzgl. MwSt.<br>Deine Patient:innen sehen keine Preise.</p></div>';
    ov().innerHTML = h;
  };
  window.ppPlanYear = function (v) { yearly = !!v; var o = document.getElementById('ppl'), st = o ? o.scrollTop : 0; ppPlans(); if (o) o.scrollTop = st; };

  function goStripe(action, extra, btnText) {
    var c = sb(); if (!c) return;
    var o = document.getElementById('ppl');
    if (o) o.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    c.functions.invoke('plattform', { body: Object.assign({ action: action }, extra || {}) }).then(function (r) {
      var d = r && r.data;
      if (d && d.ok && d.url) { location.href = d.url; return; }
      var er = (d && d.error) || 'Das hat nicht geklappt. Bitte später erneut versuchen.';
      if (/no such (price|customer)/i.test(er)) er = 'Die Bezahlung ist gerade nicht verfügbar. Bitte versuche es später noch einmal.';
      alert(er);
      if (o) o.querySelectorAll('button').forEach(function (b) { b.disabled = false; });
    });
  }
  window.ppCheckout = function (plan) { goStripe('plan_checkout', { plan: plan, yearly: yearly }); };
  window.ppPortal = function () { goStripe('plan_portal'); };
  // Rückkehr von Stripe
  (function () {
    var m = location.search.match(/[?&]abo=(ok|abbruch)/); if (!m) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    setTimeout(function () {
      if (m[1] === 'ok') { alert('Danke! Dein Abo ist gebucht. Es kann ein paar Sekunden dauern, bis es freigeschaltet ist.'); setTimeout(function () { load(); }, 4000); }
    }, 1500);
  })();

  // ── Hinweis-Fenster (Limit erreicht / Funktion gesperrt) ──
  window.ppUpgrade = function (title, text) {
    var s = document.createElement('div'); s.className = 'ppl-sheet';
    s.onclick = function (e) { if (e.target === s) s.remove(); };
    s.innerHTML = '<div><div style="margin:0 auto;width:64px;height:64px;border-radius:20px;background:#2F66F0;color:#fff;display:flex;align-items:center;justify-content:center">' +
      '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg></div>' +
      '<b style="font-size:1.35rem">' + esc(title) + '</b><p style="margin:0;color:var(--muted);line-height:1.45">' + esc(text) + '</p>' +
      '<button class="btn btn-primary" style="min-height:52px;justify-content:center" onclick="this.closest(\'.ppl-sheet\').remove();ppPlans()">Pläne ansehen</button>' +
      '<button class="btn btn-outline" style="min-height:46px;justify-content:center" onclick="this.closest(\'.ppl-sheet\').remove()">Später</button></div>';
    document.body.appendChild(s);
  };
  window.ppPlanGate = function (f, what) {
    if (ppPlanHas(f)) return true;
    ppUpgrade('Das gibt es ab ' + NAMES[NEEDS[f]], (what || 'Diese Funktion') + ' ist im ' + NAMES[NEEDS[f]] + '-Plan enthalten.');
    return false;
  };
  function atLimit() {
    if (!PLAN || PLAN.plan !== 'start' || !PLAN.limit) return false;
    var n = 0; try { n = (patienten || []).length; } catch (e) {}
    return n >= PLAN.limit;
  }
  window.ppPlanAtLimit = function () { if (atLimit()) { limitSheet(); return true; } return false; };
  function limitSheet() { ppUpgrade('Deine Praxis wächst!', 'Du betreust schon ' + PLAN.limit + ' Patient:innen – das Maximum im Start-Plan. Mit Pro legst du so viele an, wie du willst.'); }
  function wrap(name, isNew) {
    var f = window[name]; if (typeof f !== 'function' || f.__ppl) return;
    var w = function () { if (isNew.apply(this, arguments) && atLimit()) { limitSheet(); return; } return f.apply(this, arguments); };
    w.__ppl = 1; window[name] = w;
  }
  function gate(name, f, what) {
    var g = window[name]; if (typeof g !== 'function' || g.__ppl) return;
    var w = function () { if (!ppPlanGate(f, what)) return; return g.apply(this, arguments); };
    w.__ppl = 1; window[name] = w;
  }
  function wrapAll() {
    wrap('savePatient', function () { var e = document.getElementById('pm-edit-idx'); return !e || parseInt(e.value) < 0; });
    wrap('ppAddPatient', function () { return true; });
    gate('ptInvite', 'patientenapp', 'Die Patienten-App');
    gate('ptVideo', 'video', 'Der Videoanruf');
    gate('ppDocs', 'dokumente', 'Digitale Unterschriften');
  }

  // ── Admin: Gratis-Zugänge ──
  window.ppGrants = function () {
    var c = sb(); var o = ov();
    o.innerHTML = '<div class="ppl-in">' + TOP + '<h2>Gratis-Zugänge</h2><p class="ppl-sub">Lädt …</p></div>';
    c.from('plan_grants').select('*').order('created_at', { ascending: false }).then(function (r) {
      if (r.error) { o.innerHTML = '<div class="ppl-in">' + TOP + '<h2>Gratis-Zugänge</h2><p class="ppl-sub">Noch nicht eingerichtet: Bitte <b>supabase/mitgliedschaft.sql</b> einmal im Supabase SQL-Editor ausführen.</p></div>'; return; }
      var list = r.data || [];
      var h = '<div class="ppl-in">' + TOP + '<h2>Gratis-Zugänge</h2><p class="ppl-sub">Wer mit dieser E-Mail-Adresse angemeldet ist, bekommt den Plan geschenkt – sofort und solange du ihn nicht entfernst.</p>' +
        '<div class="ppl-card"><div class="ppl-form"><input type="email" id="ppl-g-mail" placeholder="E-Mail-Adresse" autocomplete="off"><select id="ppl-g-plan"><option value="praxis">Praxis (alles)</option><option value="pro">Pro</option></select>' +
        '<input type="text" id="ppl-g-note" placeholder="Notiz (z. B. Kollegin)" style="grid-column:1/-1"><label style="grid-column:1/-1;font-size:.85rem;color:var(--muted);font-weight:700">Gültig bis (leer = unbefristet)<input type="date" id="ppl-g-until" style="margin-top:6px"></label></div>' +
        '<button class="btn btn-primary" onclick="ppGrantAdd()">Zugang schenken</button><div id="ppl-g-err" style="color:#B42318;font-weight:700;min-height:18px"></div></div>';
      h += list.length ? list.map(function (g) {
        return '<div class="ppl-row"><div style="flex:1;min-width:180px"><b>' + esc(g.email) + '</b> <span data-notr="1" class="ppl-badge">' + esc(NAMES[g.plan]) + '</span><div style="color:var(--muted);font-size:.85rem">' + esc(g.note || '') + (g.until ? (g.note ? ' · ' : '') + 'bis ' + new Date(g.until).toLocaleDateString('de-DE') : '') + '</div></div>' +
          '<button class="btn btn-outline btn-sm" data-m="' + esc(g.email) + '" onclick="ppGrantDel(this.getAttribute(\'data-m\'))">Entfernen</button></div>';
      }).join('') : '<p class="ppl-sub">Noch keine Gratis-Zugänge.</p>';
      h += '<h2 style="font-size:1.3rem;margin-top:10px">Bezahlte Abos (Stripe)</h2><p class="ppl-sub">Einmal einrichten: legt in Stripe die Preise (19 € / 49 € pro Monat, 190 € / 490 € pro Jahr), das Kundenportal und die Benachrichtigung an PhysioPro an.</p>' +
        '<button class="btn btn-outline" id="ppl-bs" onclick="ppBillingSetup()">Stripe-Abos einrichten / prüfen</button><div id="ppl-bs-out" class="ppl-sub"></div><div id="ppl-subs"></div>';
      o.innerHTML = h + '</div>';
      c.from('plan_subs').select('*').order('updated_at', { ascending: false }).then(function (sr) {
        var el = document.getElementById('ppl-subs'); if (!el || sr.error) return;
        el.innerHTML = (sr.data || []).length ? sr.data.map(function (x) {
          return '<div class="ppl-row"><div style="flex:1;min-width:180px"><b>' + esc(x.email || x.user_id) + '</b> <span data-notr="1" class="ppl-badge">' + esc(NAMES[x.plan]) + '</span><div style="color:var(--muted);font-size:.85rem">' + esc(x.status) + (x.billing ? ' · ' + (x.billing === 'year' ? 'jährlich' : 'monatlich') : '') + (x.until ? ' · bis ' + new Date(x.until).toLocaleDateString('de-DE') : '') + (x.cancel_at_end ? ' · gekündigt' : '') + '</div></div></div>';
        }).join('') : '<p class="ppl-sub">Noch keine Abos.</p>';
      });
    });
  };
  window.ppBillingSetup = function () {
    var b = document.getElementById('ppl-bs'), out = document.getElementById('ppl-bs-out'); b.disabled = true; out.textContent = 'Wird eingerichtet …';
    sb().functions.invoke('plattform', { body: { action: 'billing_setup' } }).then(function (r) {
      var d = r && r.data; b.disabled = false;
      out.textContent = d && d.ok ? 'Fertig: ' + d.prices + ' Preise angelegt, Benachrichtigung aktiv. Modus: ' + (d.livemode ? 'LIVE – echte Zahlungen!' : 'Test (keine echten Zahlungen).') : ((d && d.error) || 'Fehler beim Einrichten.');
    });
  };
  window.ppGrantAdd = function () {
    var em = (document.getElementById('ppl-g-mail').value || '').trim().toLowerCase(), err = document.getElementById('ppl-g-err');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { err.textContent = 'Bitte eine gültige E-Mail-Adresse eingeben.'; return; }
    var u = document.getElementById('ppl-g-until').value;
    sb().from('plan_grants').upsert({ email: em, plan: document.getElementById('ppl-g-plan').value, note: document.getElementById('ppl-g-note').value.trim() || null, until: u ? new Date(u + 'T23:59:59').toISOString() : null })
      .then(function (r) { if (r.error) err.textContent = r.error.message; else ppGrants(); });
  };
  window.ppGrantDel = async function (em) {
    if (!await ppAsk('Gratis-Zugang für {0} entfernen?', { args: [em] })) return;
    sb().from('plan_grants').delete().eq('email', em).then(function (r) { if (r.error) alert(r.error.message); ppGrants(); });
  };

  // ── Start: warten bis Anmeldung bereit ist ──
  var tries = 0, hooked = false;
  (function boot() {
    wrapAll();
    var c = sb();
    if (c && !hooked) { hooked = true; try { c.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_IN') setTimeout(load, 300); }); } catch (e) {} }
    if (c) { load().then(function (p) { if (!p && tries++ < 40) setTimeout(boot, 1500); }); }
    else if (tries++ < 40) setTimeout(boot, 500);
  })();
  window.ppPlanReload = load;
})();
