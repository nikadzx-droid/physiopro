/* PhysioPro – Termin-Fenster: Dauer als Knöpfe, Akte öffnen, E-Mail an den Patienten. */
(function () {
  var OPTS = [20, 30, 40, 45, 60, 90];
  function el(id) { return document.getElementById(id); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function arr(k) { try { var a = DB.get(k); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function patIdx(name) { try { return msgPatientByName(name); } catch (e) { return -1; } }

  // ── Dauer ──
  window.qmDurRender = function () {
    var h = el('qm-dauer'), box = el('qm-dur'); if (!h || !box) return;
    var v = parseInt(h.value, 10) || 40, custom = OPTS.indexOf(v) < 0;
    box.innerHTML = OPTS.map(function (o) {
      return '<button type="button" class="qd' + (o === v ? ' on' : '') + '" data-v="' + o + '" aria-pressed="' + (o === v) + '">' + o + '<small>Min</small></button>';
    }).join('') +
      '<label class="qd qd-c' + (custom ? ' on' : '') + '"><span>Andere</span><input type="number" inputmode="numeric" min="5" max="480" step="5" id="qm-dur-c" value="' + (custom ? v : '') + '" placeholder="–" aria-label="Andere Dauer in Minuten"><small>Min</small></label>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#qm-dur .qd[data-v]'); if (!b) return;
    el('qm-dauer').value = b.getAttribute('data-v'); qmDurRender();
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'qm-dur-c') return;
    var n = parseInt(e.target.value, 10);
    if (n >= 5 && n <= 480) {
      el('qm-dauer').value = String(n);
      document.querySelectorAll('#qm-dur .qd').forEach(function (x) { var on = x.classList.contains('qd-c'); x.classList.toggle('on', on); if (x.hasAttribute('aria-pressed')) x.setAttribute('aria-pressed', 'false'); });
    }
  });

  // ── Hinweis: an welche Adresse geht die E-Mail? ──
  window.qmNotifyHint = function () {
    var h = el('qm-notify-hint'), n = el('qm-notify'); if (!h) return;
    var name = (el('qm-patient') || {}).value || '', i = patIdx(name.trim()), p = i >= 0 ? arr('patienten')[i] : null;
    var mail = p && p.email ? String(p.email).trim() : '';
    if (!name.trim()) { h.textContent = ''; return; }
    h.textContent = mail ? 'an ' + mail : 'Keine E-Mail-Adresse beim Patienten hinterlegt – in der Akte unter „Bearbeiten“ eintragen.';
    h.classList.toggle('warn', !mail);
    if (n) n.checked = !!mail;
  };
  document.addEventListener('input', function (e) { if (e.target.id === 'qm-patient') qmNotifyHint(); });
  document.addEventListener('change', function (e) { if (e.target.id === 'qm-patient') qmNotifyHint(); });

  // ── Akte aus dem Termin öffnen ──
  window.qmOpenAkte = function () {
    var name = ((el('qm-patient') || {}).value || '').trim(), i = patIdx(name);
    if (i < 0) { alert('„' + name + '“ ist noch nicht in deiner Patientenliste.'); return; }
    try { closeQuickModal(); } catch (e) {}
    openPatientDetail(i);
  };
  function aktBtn() {
    var b = el('qm-akte-btn'); if (!b) return;
    var name = ((el('qm-patient') || {}).value || '').trim();
    b.style.display = name && patIdx(name) >= 0 ? '' : 'none';
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'qm-patient') aktBtn(); });

  (function moveAkte() {
    var b = el('qm-akte-btn'), inp = el('qm-patient'); if (!b || !inp) return;
    var lab = inp.parentNode.querySelector('label'); if (!lab) return;
    var row = document.createElement('div'); row.className = 'qm-prow';
    lab.parentNode.insertBefore(row, lab); row.appendChild(lab); row.appendChild(b);
    b.className = 'qm-akte'; b.textContent = '📋 Akte öffnen';
  })();
  function after() { qmDurRender(); qmNotifyHint(); aktBtn(); }
  ['openQuickModal', 'openEditTermin'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () { var r = o.apply(this, arguments); try { after(); } catch (e) {} return r; };
  });
  var oc = window.qmPatientChanged;
  if (typeof oc === 'function') window.qmPatientChanged = function () { var r = oc.apply(this, arguments); try { qmNotifyHint(); aktBtn(); } catch (e) {} return r; };

  // ── E-Mail an den Patienten (neu / geändert / abgesagt) ──
  function toast(msg, bad) {
    var t = el('pp-mailtoast');
    if (!t) { t = document.createElement('div'); t.id = 'pp-mailtoast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = bad ? 'bad show' : 'show';
    clearTimeout(t._h); t._h = setTimeout(function () { t.className = bad ? 'bad' : ''; }, 4500);
  }
  window.ppMailTermin = function (kind, list) {
    if (!list || !list.length || !window.PhysioSB) return;
    var name = list[0].patient, i = patIdx(name), p = i >= 0 ? arr('patienten')[i] : null;
    var to = p && p.email ? String(p.email).trim() : '';
    if (!to) { toast('Keine E-Mail an ' + name + ' – keine Adresse hinterlegt.', true); return; }
    var pr = {}; try { pr = getPraxisData() || {}; } catch (e) {}
    var body = {
      mail: {
        kind: kind, to: to, patient: name,
        anrede: p && p.vorname ? p.vorname : '',
        termine: list.map(function (t) { return { id: String(t.id || ''), datum: t.datum, uhrzeit: t.uhrzeit, dauer: parseInt(t.dauer, 10) || 40, art: t.art || '', hausbesuch: !!t.hausbesuch, online: !!(window.ppIsVideo && ppIsVideo(t)) }; }),
        praxis: { name: pr.name || '', telefon: pr.telefon || '', email: pr.email || '', adresse: pr.adresse || '' }
      }
    };
    window.PhysioSB.functions.invoke('notify-termin', { body: body }).then(function (r) {
      var m = r.data && r.data.mail;
      if (m && m.ok) toast('📧 E-Mail an ' + name + ' gesendet.');
      else if (m && m.error === 'not_configured') toast('E-Mail-Versand ist noch nicht eingerichtet – keine E-Mail gesendet.', true);
      else toast('E-Mail an ' + name + ' konnte nicht gesendet werden.', true);
    }, function () { toast('E-Mail an ' + name + ' konnte nicht gesendet werden.', true); });
  };
  // Serien, neue Patienten usw. benutzen weiterhin offerPatientMessage → jetzt E-Mail statt SMS-Fenster
  window.offerPatientMessage = function (list) { if (list && list.length) window.ppMailTermin('neu', list); };

  var st = document.createElement('style');
  st.textContent =
    '.qm-dur{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}' +
    '.qd{min-height:42px;border:1px solid var(--border);border-radius:11px;background:var(--white);font:inherit;font-weight:800;font-size:.95rem;color:var(--text);cursor:pointer;display:flex;align-items:baseline;justify-content:center;gap:3px;padding:10px 4px;line-height:1}' +
    '.qd small{font-weight:700;color:var(--muted);font-size:.68rem}' +
    '.qd:hover{border-color:var(--primary)}' +
    '.qd.on{background:var(--primary);border-color:var(--primary);color:#fff}.qd.on small,.qd.on span{color:rgba(255,255,255,.85)}' +
    '.qd-c{grid-column:span 2;justify-content:space-between;padding:0 10px;align-items:center;margin:0;text-transform:none;letter-spacing:0}' +
    '.qd-c span{font-size:.78rem;font-weight:700;color:var(--muted)}' +
    '.qd-c input{width:46px!important;min-height:0!important;height:30px;border:0!important;background:transparent!important;font:inherit;font-weight:800;text-align:right;color:inherit!important;padding:0!important;box-shadow:none!important}' +
    '.qm-prow{display:flex;justify-content:space-between;align-items:center;gap:8px}.qm-prow label{margin:0}' +
    '.qm-akte{border:1px solid var(--border);background:var(--white);color:var(--primary);border-radius:999px;padding:4px 10px;font:inherit;font-size:.74rem;font-weight:800;cursor:pointer;min-height:28px;margin-bottom:4px}.qm-akte:hover{border-color:var(--primary)}' +
    'html[data-theme="dark"] .qm-akte{background:#252D42;border-color:#2D3348;color:#3F6FE8}' +
    '.qm-nh{font-size:.74rem;color:var(--muted);margin:-2px 0 2px 24px;line-height:1.35}.qm-nh.warn{color:#B45309}' +
    '#pp-mailtoast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);opacity:0;pointer-events:none;z-index:100002;background:#1B2230;color:#fff;padding:12px 18px;border-radius:14px;font-weight:700;font-size:.9rem;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:all .25s;max-width:min(92vw,460px);text-align:center}' +
    '#pp-mailtoast.show{opacity:1;transform:translate(-50%,0)}#pp-mailtoast.bad{background:#9A3412}' +
    'html[data-theme="dark"] .qd.on{background:#3F6FE8;border-color:#3F6FE8;color:#FFFFFF}html[data-theme="dark"] .qd.on small,html[data-theme="dark"] .qd.on span{color:#FFFFFF}' +
    'html[data-theme="dark"] .qd{background:#252D42;border-color:#2D3348;color:#E8EAF0}html[data-theme="dark"] .qd small,html[data-theme="dark"] .qd-c span{color:#9AA5B5}' +
    'html[data-theme="dark"] .qm-nh{color:#9AA5B5}html[data-theme="dark"] .qm-nh.warn{color:#FDBA74}';
  document.head.appendChild(st);
})();
