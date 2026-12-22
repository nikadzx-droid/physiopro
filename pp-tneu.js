/* PhysioPro – „Neuer Termin“: kompaktes Fenster (Termin · Abwesenheit), Patientensuche,
   „Neue:n Patient:in erstellen“ direkt im Fenster, Hinweise (Vergangenheit, Sprechzeiten,
   Überschneidung, Abwesenheit). Bearbeiten bestehender Termine bleibt in der Terminkarte. */
(function () {
  function el(id) { return document.getElementById(id); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function PAT() { try { return patienten; } catch (e) { return []; } }
  function TER() { try { return termine; } catch (e) { return []; } }
  function ABW() { try { return abwesenheit; } catch (e) { return []; } }
  function pad(n) { return ('0' + n).slice(-2); }
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function mins(s) { var p = String(s || '0:0').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
  function hm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function pname(p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim(); }
  function fmtD(d) { if (!d) return ''; var x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('de-DE'); }
  function colorOf(a) { try { return artColor(a); } catch (e) { return '#2F66F0'; } }
  function arts() { try { return ppArtList(); } catch (e) { return ['Krankengymnastik', 'Manuelle Therapie', 'Massage', 'MLD', 'KGG']; } }
  var VERS = [['gkv', 'Gesetzlich versichert'], ['privat', 'Privat versichert'], ['selbst', 'Selbstzahler:in']];
  var DUR = [10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120];
  var WARN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="#E0A100"/><path d="M12 10v5M12 18v.01" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var IC = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>',
    add: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 20c1-4 4-6 7-6s6 2 7 6M19 8v6M16 11h6"/></svg>',
    info: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" stroke="none"/><path d="M12 11v6M12 7.5v.01" stroke="#fff"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'
  };

  var S = null; // Zustand des Fensters
  var ov = document.createElement('div'); ov.id = 'tn-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Neuer Termin');
  ov.innerHTML = '<div class="tn-card" id="tn-card"></div>';
  document.body.appendChild(ov);
  ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('show')) { if (S && S.view === 'pat') { S.view = 'termin'; draw(); } else close(); } });

  function toast(msg) {
    var t = el('tn-toast'); if (!t) { t = document.createElement('div'); t.id = 'tn-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show'; clearTimeout(t._h); t._h = setTimeout(function () { t.className = ''; }, 3200);
  }
  function close() { ov.classList.remove('show'); document.body.classList.remove('tn-open'); S = null; }

  window.ppTNeu = function (datum, zeit, pre) {
    pre = pre || {};
    var now = new Date();
    S = {
      tab: 'termin', view: 'termin', q: pre.patient || '', pi: -1, open: false, hi: 0, more: false,
      datum: datum || dkey(now), zeit: zeit || (pad(Math.min(19, Math.max(8, now.getHours() + 1))) + ':00'),
      dauer: String(pre.dauer || 40), art: ppArtMatch(pre.art) || pre.art || '', haus: !!pre.hausbesuch, vers: '', notiz: '', notify: true, serie: false, sN: 6, sI: 7, ther: '',
      np: { anrede: '', nachname: '', vorname: '', geb: '', vers: 'gkv', kasse: '', mobil: '', fest: '', email: '', benach: true, strasse: '', plz: '', ort: '', err: {} },
      abw: { von: datum || dkey(now), bis: datum || dkey(now), ganz: true, start: '08:00', ende: '12:00', grund: '' }
    };
    var m = String(S.zeit).split(':'); S.zeit = pad(+m[0] || 0) + ':' + pad(Math.round((+m[1] || 0) / 5) * 5 % 60);
    if (pre.patient) { var i = idxByName(pre.patient); if (i >= 0) pick(i, true); }
    ov.classList.add('show'); document.body.classList.add('tn-open');
    draw();
    setTimeout(function () { var f = el('tn-q'); if (f && S && S.pi < 0) f.focus(); }, 60);
  };
  function idxByName(n) { try { return msgPatientByName(n); } catch (e) { n = String(n || '').trim().toLowerCase(); return PAT().findIndex(function (p) { return pname(p).toLowerCase() === n; }); } }
  function pick(i, silent) {
    var p = PAT()[i]; if (!p) return;
    S.pi = i; S.q = pname(p); S.open = false;
    if (!S.art && p.art) S.art = ppArtMatch(p.art);
    if (p.hausbesuch) S.haus = true;
    S.vers = p.versicherung || (p.kasse && /privat|pkv|debeka|allianz|axa|signal|hallesche|barmenia|continentale|dkv|gothaer|huk|central|inter |lkh|mecklenburg|münchener|nürnberger|r\+v|universa|württembergische/i.test(p.kasse) ? 'privat' : '') || S.vers || 'gkv';
    if (!silent) draw();
  }

  // ── Hinweise wie Sprechzeiten, Vergangenheit, Überschneidungen ──
  function warnings() {
    var w = [], s = mins(S.zeit), e = s + (parseInt(S.dauer, 10) || 30), d = S.datum;
    if (!d) return w;
    var start = new Date(d + 'T' + S.zeit + ':00');
    if (!isNaN(start) && start < new Date()) w.push('Dieser Termin liegt in der Vergangenheit');
    try {
      var prof = window.ppMyProfile && window.ppMyProfile(), H = prof && prof.hours;
      if (H && Object.keys(H).some(function (k) { return (H[k] || []).length; })) {
        var bl = H[String(new Date(d + 'T12:00:00').getDay())] || [];
        var inside = bl.some(function (b) { return b && b[0] && b[1] && mins(b[0]) <= s && e <= mins(b[1]); });
        if (!inside) w.push('Dieser Termin liegt außerhalb deiner Sprechzeiten');
      }
    } catch (x) {}
    var me = S.pi >= 0 ? pname(PAT()[S.pi]).toLowerCase() : '';
    TER().forEach(function (t) {
      if (!t || t.datum !== d || t.status === 'abgesagt') return;
      var ts = mins(t.uhrzeit), te = ts + (parseInt(t.dauer, 10) || 30);
      if (ts < e && s < te) w.push('Überschneidung mit ' + (String(t.patient || '').toLowerCase() === me && me ? 'einem anderen Termin dieser Person' : (t.patient || 'einem Termin')) + ' um ' + (t.uhrzeit || '') + ' Uhr');
    });
    ABW().forEach(function (a) {
      if (!a || a.von > d || (a.bis || a.von) < d) return;
      if (a.ganztag || (mins(a.start) < e && s < mins(a.ende))) w.push('Du bist zu dieser Zeit abwesend' + (a.grund ? ' (' + a.grund + ')' : ''));
    });
    return w.slice(0, 4);
  }
  function warnHtml() { var w = warnings(); return w.length ? '<div class="tn-warns" aria-live="polite">' + w.map(function (x) { return '<div class="tn-warn">' + WARN + '<span>' + esc(x) + '</span></div>'; }).join('') + '</div>' : ''; }

  // ── Bausteine ──
  function fld(id, label, inner, cls) { return '<div class="tn-f' + (cls ? ' ' + cls : '') + '"><label for="' + id + '">' + label + '</label>' + inner + '</div>'; }
  // Auswahlfeld: eigenes Auswahlfenster (ppPick) statt der Geräte-Liste; das <select> bleibt unsichtbar als Wertspeicher
  function selBox(id, label, opts, val, cls, style) {
    var cur = opts.filter(function (o) { return String(o[0]) === String(val); })[0] || opts[0] || ['', ''];
    return '<div class="tn-f tn-sel' + (cls ? ' ' + cls : '') + '"' + (style ? ' style="' + style + '"' : '') + '><label for="' + id + '-b">' + label + '</label><select id="' + id + '" hidden tabindex="-1" aria-hidden="true">' +
      opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="tn-pk' + (cur[0] === '' && id === 'tn-art' ? ' ph' : '') + '" id="' + id + '-b" data-pk="' + id + '" aria-haspopup="dialog" aria-label="' + label + ': ' + esc(cur[1]) + '">' + esc(cur[1]) + '</button>' + IC.chev + '</div>';
  }
  function openPick(id) {
    var s = el(id), b = el(id + '-b'); if (!s || !b) return;
    var box = b.closest('.tn-sel'), lab = box.querySelector('label').textContent;
    var o = [].slice.call(s.options).filter(function (x) { return id !== 'tn-art' || x.value !== ''; }).map(function (x) { return { v: x.value, label: x.text, color: id === 'tn-art' ? colorOf(x.value) : '' }; });
    ppPick(box, { title: lab, value: s.value, options: o }).then(function (v) {
      if (v == null || !S || !s.isConnected) return;
      s.value = v; b.textContent = s.options[s.selectedIndex].text; b.classList.remove('ph'); box.classList.remove('bad'); b.setAttribute('aria-label', lab + ': ' + b.textContent);
      s.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  function timeOpts() { var r = [], seen = {}; for (var m = 6 * 60; m < 22 * 60; m += 5) { r.push([hm(m), hm(m)]); seen[hm(m)] = 1; } if (!seen[S.zeit]) r.unshift([S.zeit, S.zeit]); return r; }
  function durOpts() { var l = DUR.slice(); var d = parseInt(S.dauer, 10); if (d && l.indexOf(d) < 0) { l.push(d); l.sort(function (a, b) { return a - b; }); } return l.map(function (x) { return [String(x), x + ' min']; }); }

  function head(tabs) {
    if (!tabs) return '';
    return '<header class="tn-head"><div class="tn-tabs" role="tablist">' + [['termin', 'Termin'], ['abw', 'Abwesenheit']].map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (S.tab === t[0]) + '" class="' + (S.tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div><button type="button" class="tn-x" data-a="close" aria-label="Schließen">' + IC.x + '</button></header>';
  }

  function viewTermin() {
    var h = head(true) + '<div class="tn-body">';
    if (S.pi >= 0) {
      var p = PAT()[S.pi], sub = [p.geb ? fmtD(p.geb) : '', p.telefon || p.mobil || '', p.email || ''].filter(Boolean).join(' · ');
      h += '<div class="tn-pchip"><span class="tn-av">' + esc(((p.vorname || ' ')[0] + (p.nachname || ' ')[0]).toUpperCase()) + '</span><div><b>' + esc(pname(p)) + '</b><small>' + esc(sub || 'Keine Kontaktdaten') + '</small></div>' +
        '<button type="button" class="tn-link" data-a="unpick">Ändern</button></div>';
    } else {
      h += '<div class="tn-search"><div class="tn-f tn-sf">' + IC.search + '<input id="tn-q" type="text" autocomplete="off" placeholder="Patient:in suchen (Name, Telefon, Geburtsdatum)" aria-label="Patient:in suchen" value="' + esc(S.q) + '" role="combobox" aria-expanded="' + !!S.open + '" aria-controls="tn-res"></div>' +
        '<div class="tn-res" id="tn-res" role="listbox"' + (S.open ? '' : ' hidden') + '>' + results() + '</div></div>' +
        '<button type="button" class="tn-new" data-a="newpat">' + IC.add + 'Neue:n Patient:in erstellen</button>';
    }
    h += '<div class="tn-row3">' + fld('tn-d', 'Datum', '<input id="tn-d" type="date" value="' + esc(S.datum) + '">') +
      selBox('tn-t', 'Uhrzeit', timeOpts(), S.zeit) + selBox('tn-du', 'Dauer', durOpts(), S.dauer) + '</div>' + warnHtml();
    var team = (window.ppPraxisTeam || []).filter(function (m) { return m && (m.user_id || m.email); });
    if (team.length > 1) h += selBox('tn-th', 'Behandler:in', [['', 'Ich']].concat(team.map(function (m) { return [m.user_id || m.email, m.name || m.email]; })), S.ther);
    var al = arts(); if (S.art && al.indexOf(S.art) < 0) al.unshift(S.art);
    h += selBox('tn-art', 'Terminart', [['', 'Terminart wählen …']].concat(al.map(function (a) { return [a, a]; })), S.art, 'tn-art', '--ac:' + (S.art ? colorOf(S.art) : '#C9D3E6'));
    h += '<div class="tn-seg" role="radiogroup" aria-label="Ort">' + [[false, 'In der Praxis'], [true, 'Hausbesuch']].map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (S.haus === o[0]) + '" class="' + (S.haus === o[0] ? 'on' : '') + '" data-haus="' + (o[0] ? 1 : 0) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    h += selBox('tn-v', 'Versicherungsart', VERS, S.vers || 'gkv');
    h += fld('tn-n', 'Notizen', '<textarea id="tn-n" rows="3" placeholder="z. B. Befund mitbringen">' + esc(S.notiz) + '</textarea>', 'tn-ta');
    var pm = S.pi >= 0 ? PAT()[S.pi] : null, mail = pm && pm.email;
    h += '<div class="tn-more"' + (S.more ? '' : ' hidden') + '>' +
      '<label class="tn-ck"><input type="checkbox" id="tn-notify"' + (S.notify && mail ? ' checked' : '') + (mail ? '' : ' disabled') + '> Patient:in per E-Mail benachrichtigen' + (mail ? '' : ' <small>(keine E-Mail hinterlegt)</small>') + '</label>' +
      '<label class="tn-ck"><input type="checkbox" id="tn-serie"' + (S.serie ? ' checked' : '') + '> Als Serie wiederholen</label>' +
      '<div class="tn-row2"' + (S.serie ? '' : ' hidden') + '>' + fld('tn-sn', 'Anzahl Termine', '<input id="tn-sn" type="number" min="2" max="52" value="' + S.sN + '">') + fld('tn-si', 'Alle … Tage', '<input id="tn-si" type="number" min="1" max="60" value="' + S.sI + '">') + '</div>' +
      '</div></div>';
    h += '<footer class="tn-foot"><button type="button" class="tn-ghost" data-a="more" aria-expanded="' + S.more + '">' + (S.more ? 'Weniger Optionen' : 'Weitere Optionen') + '</button><button type="button" class="tn-pri" data-a="save">Termin erstellen</button></footer>';
    return h;
  }
  function results() {
    var q = String(S.q || '').trim().toLowerCase(), L = PAT();
    if (!q) return '<div class="tn-rh">Tippe einen Namen, eine Telefonnummer oder ein Geburtsdatum.</div>';
    var qd = q.replace(/[^0-9]/g, '');
    var r = [];
    L.forEach(function (p, i) {
      var n = pname(p).toLowerCase(), rn = ((p.nachname || '') + ' ' + (p.vorname || '')).toLowerCase(), tel = String(p.telefon || '').replace(/[^0-9]/g, ''), geb = fmtD(p.geb);
      var ok = q.split(/\s+/).every(function (w) { return n.indexOf(w) >= 0 || rn.indexOf(w) >= 0; }) || (qd.length >= 3 && (tel.indexOf(qd) >= 0 || geb.replace(/[^0-9]/g, '').indexOf(qd) >= 0));
      if (ok) r.push(i);
    });
    r = r.slice(0, 8); S.res = r; if (S.hi >= r.length) S.hi = 0;
    if (!r.length) return '<div class="tn-rh">Keine Patient:in gefunden.</div><button type="button" class="tn-ropt add" data-a="newpat">' + IC.add + '„' + esc(S.q) + '“ neu anlegen</button>';
    return r.map(function (i, k) {
      var p = L[i];
      return '<button type="button" role="option" aria-selected="' + (k === S.hi) + '" class="tn-ropt' + (k === S.hi ? ' hi' : '') + '" data-pi="' + i + '"><span class="tn-av sm">' + esc(((p.vorname || ' ')[0] + (p.nachname || ' ')[0]).toUpperCase()) + '</span><span><b>' + esc(pname(p)) + '</b><small>' + esc([p.geb ? fmtD(p.geb) : '', p.telefon || ''].filter(Boolean).join(' · ')) + '</small></span></button>';
    }).join('');
  }

  function viewPat() {
    var n = S.np, E = n.err || {};
    function inp(id, label, key, type, extra) { return '<div class="tn-f' + (E[key] ? ' bad' : '') + '"><label for="' + id + '">' + label + '</label><input id="' + id + '" data-np="' + key + '" type="' + (type || 'text') + '" value="' + esc(n[key]) + '"' + (extra || '') + '></div>' + (E[key] ? '<div class="tn-err">' + esc(E[key]) + '</div>' : ''); }
    var h = '<header class="tn-head tn-ph"><button type="button" class="tn-x" data-a="pback" aria-label="Zurück zum Termin">' + IC.back + '</button><h2>Neue:n Patient:in erstellen</h2><button type="button" class="tn-x" data-a="close" aria-label="Schließen">' + IC.x + '</button></header><div class="tn-body">';
    h += '<button type="button" class="gk-kbtn" data-a="kscan"' + (n.scan ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/></svg><span><b>Krankenkassenkarte scannen</b><small>' + esc(n.scan ? 'Karte wird gelesen …' : n.kmsg || 'Antippen, Karte fotografieren – Daten füllen sich von selbst') + '</small></span></button><input type="file" accept="image/*" capture="environment" id="tn-kf" style="display:none">';
    h += '<div class="tn-radio" role="radiogroup" aria-label="Anrede">' + [['Herr', 'Herr'], ['Frau', 'Frau'], ['', 'Keine Angabe']].map(function (o) {
      return '<label><input type="radio" name="tn-anr" value="' + o[0] + '"' + (n.anrede === o[0] ? ' checked' : '') + '> ' + o[1] + '</label>';
    }).join('') + '</div>';
    h += '<div class="tn-row2"><div>' + inp('tn-nn', 'Nachname *', 'nachname', 'text', ' autocomplete="off"') + '</div><div>' + inp('tn-vn', 'Vorname *', 'vorname', 'text', ' autocomplete="off"') + '</div></div>';
    h += '<div class="tn-row2"><div>' + inp('tn-gb', 'Geburtsdatum', 'geb', 'date') + '</div><div>' + selBox('tn-pv', 'Versicherungsart', VERS, n.vers) + '</div></div>';
    if (n.vers !== 'selbst') h += inp('tn-kk', n.vers === 'privat' ? 'Private Versicherung' : 'Krankenkasse', 'kasse');
    h += '<div class="tn-infob">' + IC.info + '<span>Trag eine Handynummer oder E-Mail ein, damit die Patient:in Terminbestätigungen und Erinnerungen bekommt und über die PhysioPro-App mit dir in Kontakt bleiben kann.</span></div>';
    h += inp('tn-mo', 'Mobiltelefon', 'mobil', 'tel', ' inputmode="tel" autocomplete="off"') + inp('tn-fe', 'Festnetz', 'fest', 'tel', ' inputmode="tel" autocomplete="off"') + inp('tn-em', 'E-Mail-Adresse', 'email', 'email', ' autocomplete="off"');
    h += '<div class="tn-sec">Kommunikation</div><div class="tn-box"><label class="tn-ck"><input type="checkbox" id="tn-ben"' + (n.benach ? ' checked' : '') + '> Terminbenachrichtigungen (Bestätigungen, Erinnerungen)</label></div>';
    h += inp('tn-st', 'Adresse', 'strasse') + '<div class="tn-row2 plz"><div>' + inp('tn-pz', 'PLZ', 'plz', 'text', ' inputmode="numeric" maxlength="5"') + '</div><div>' + inp('tn-or', 'Ort', 'ort') + '</div></div>';
    h += '</div><footer class="tn-foot"><button type="button" class="tn-ghost" data-a="pback">Abbrechen</button><button type="button" class="tn-pri" data-a="psave">Patient:in erstellen</button></footer>';
    return h;
  }

  function viewAbw() {
    var a = S.abw;
    var h = head(true) + '<div class="tn-body"><p class="tn-hint">In dieser Zeit sind keine Online-Buchungen möglich. Bestehende Termine bleiben bestehen.</p>' +
      '<div class="tn-row2">' + fld('tn-av', 'Von', '<input id="tn-av" type="date" value="' + esc(a.von) + '">') + fld('tn-ab', 'Bis', '<input id="tn-ab" type="date" value="' + esc(a.bis) + '">') + '</div>' +
      '<label class="tn-ck"><input type="checkbox" id="tn-ag"' + (a.ganz ? ' checked' : '') + '> Ganztägig</label>' +
      '<div class="tn-row2"' + (a.ganz ? ' hidden' : '') + '>' + fld('tn-as', 'Von (Uhrzeit)', '<input id="tn-as" type="time" step="300" value="' + esc(a.start) + '">') + fld('tn-ae', 'Bis (Uhrzeit)', '<input id="tn-ae" type="time" step="300" value="' + esc(a.ende) + '">') + '</div>' +
      fld('tn-ag2', 'Grund (optional)', '<input id="tn-ag2" type="text" placeholder="z. B. Urlaub, Fortbildung" value="' + esc(a.grund) + '">') +
      '</div><footer class="tn-foot"><span></span><button type="button" class="tn-pri" data-a="abwsave">Abwesenheit eintragen</button></footer>';
    return h;
  }

  function draw(keepFocus) {
    if (!S) return;
    var card = el('tn-card'), act = document.activeElement, fid = act && act.id, ss = act && act.selectionStart;
    var sb = card.querySelector('.tn-body'), st = sb ? sb.scrollTop : 0;
    card.innerHTML = S.view === 'pat' ? viewPat() : S.tab === 'abw' ? viewAbw() : viewTermin();
    var nb = card.querySelector('.tn-body'); if (nb && keepFocus) nb.scrollTop = st;
    if (keepFocus && fid && el(fid)) { var f = el(fid); f.focus(); try { if (ss != null && f.setSelectionRange) f.setSelectionRange(ss, ss); } catch (e) {} }
  }
  function drawRes() { var r = el('tn-res'), q = el('tn-q'); if (!r) return; r.innerHTML = results(); r.hidden = !S.open; if (q) q.setAttribute('aria-expanded', String(!!S.open)); }
  function drawWarn() { var c = el('tn-card'), w = c.querySelector('.tn-warns'), nh = warnHtml(), row = c.querySelector('.tn-row3'); if (w) w.remove(); if (nh && row) row.insertAdjacentHTML('afterend', nh); }

  // ── Eingaben ──
  ov.addEventListener('input', function (e) {
    if (!S) return; var t = e.target, id = t.id;
    if (id === 'tn-q') { S.q = t.value; S.open = true; S.hi = 0; drawRes(); return; }
    if (t.getAttribute('data-np')) { S.np[t.getAttribute('data-np')] = t.value; if (S.np.err[t.getAttribute('data-np')]) { delete S.np.err[t.getAttribute('data-np')]; var b = t.closest('.tn-f'); if (b) b.classList.remove('bad'); var er = b && b.nextElementSibling; if (er && er.classList.contains('tn-err')) er.remove(); } return; }
    if (id === 'tn-n') S.notiz = t.value;
    else if (id === 'tn-sn') S.sN = parseInt(t.value, 10) || 2;
    else if (id === 'tn-si') S.sI = parseInt(t.value, 10) || 7;
    else if (id === 'tn-ag2') S.abw.grund = t.value;
  });
  ov.addEventListener('change', function (e) {
    if (!S) return; var t = e.target, id = t.id;
    if (id === 'tn-kf') {
      var fs = [].slice.call(t.files || []); if (!fs.length || !window.ppCardRead) return; var np = S.np; np.scan = true; np.kmsg = ''; draw(true);
      ppCardRead(fs).then(function (x) {
        if (x.vorname) np.vorname = x.vorname; if (x.nachname) np.nachname = x.nachname; if (/^\d{4}-\d{2}-\d{2}$/.test(x.geb || '')) np.geb = x.geb; if (x.kasse) np.kasse = x.kasse; np.vers = 'gkv'; np.err = {};
        np.kassen_ik = String(x.kassen_nr || '').replace(/\D/g, '').slice(0, 9); np.versichertennr = String(x.versichertennr || '').toUpperCase().replace(/\s/g, '');
        np.kmsg = 'Daten übernommen – bitte kurz prüfen.';
      }).catch(function (er) { np.kmsg = String(er && er.message || er); }).then(function () { np.scan = false; if (S && S.view === 'pat') draw(true); });
      return;
    }
    if (id === 'tn-d') { S.datum = t.value; drawWarn(); }
    else if (id === 'tn-t') { S.zeit = t.value; drawWarn(); }
    else if (id === 'tn-du') { S.dauer = t.value; drawWarn(); }
    else if (id === 'tn-art') { S.art = t.value; var b = t.closest('.tn-art'); if (b) b.style.setProperty('--ac', S.art ? colorOf(S.art) : '#C9D3E6'); }
    else if (id === 'tn-v') S.vers = t.value;
    else if (id === 'tn-th') S.ther = t.value;
    else if (id === 'tn-notify') S.notify = t.checked;
    else if (id === 'tn-serie') { S.serie = t.checked; draw(true); }
    else if (id === 'tn-pv') { S.np.vers = t.value; draw(true); }
    else if (id === 'tn-ben') S.np.benach = t.checked;
    else if (t.name === 'tn-anr') S.np.anrede = t.value;
    else if (id === 'tn-av') { S.abw.von = t.value; if (!S.abw.bis || S.abw.bis < t.value) { S.abw.bis = t.value; draw(true); } }
    else if (id === 'tn-ab') S.abw.bis = t.value;
    else if (id === 'tn-ag') { S.abw.ganz = t.checked; draw(true); }
    else if (id === 'tn-as') S.abw.start = t.value;
    else if (id === 'tn-ae') S.abw.ende = t.value;
  });
  ov.addEventListener('keydown', function (e) {
    if (!S || e.target.id !== 'tn-q') return;
    var r = S.res || [];
    if (e.key === 'ArrowDown') { e.preventDefault(); S.open = true; S.hi = Math.min(r.length - 1, S.hi + 1); drawRes(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); S.hi = Math.max(0, S.hi - 1); drawRes(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (S.open && r[S.hi] != null) pick(r[S.hi]); }
    else if (e.key === 'Escape' && S.open) { e.stopPropagation(); S.open = false; drawRes(); }
  });
  ov.addEventListener('focusin', function (e) { if (S && e.target.id === 'tn-q' && S.q) { S.open = true; drawRes(); } });
  document.addEventListener('mousedown', function (e) { if (S && S.open && !e.target.closest('.tn-search')) { S.open = false; drawRes(); } });

  ov.addEventListener('click', function (e) {
    if (!S) return;
    var pk = e.target.closest('.tn-sel'); if (pk) { e.preventDefault(); openPick(pk.querySelector('select').id); return; }
    var tb = e.target.closest('[data-tab]'); if (tb) { S.tab = tb.getAttribute('data-tab'); draw(); return; }
    var hb = e.target.closest('[data-haus]'); if (hb) { S.haus = hb.getAttribute('data-haus') === '1'; draw(true); return; }
    var po = e.target.closest('[data-pi]'); if (po) { pick(parseInt(po.getAttribute('data-pi'), 10)); return; }
    var a = e.target.closest('[data-a]'); if (!a) return;
    var w = a.getAttribute('data-a');
    if (w === 'close') close();
    else if (w === 'unpick') { S.pi = -1; S.q = ''; draw(); setTimeout(function () { var f = el('tn-q'); if (f) f.focus(); }, 30); }
    else if (w === 'newpat') {
      var q = String(S.q || '').trim(), parts = q.split(/\s+/).filter(Boolean);
      if (parts.length && !/\d/.test(q)) { if (parts.length > 1) { S.np.vorname = parts.slice(0, -1).join(' '); S.np.nachname = parts[parts.length - 1]; } else S.np.nachname = parts[0]; }
      S.view = 'pat'; S.np.err = {}; draw(); setTimeout(function () { var f = el(S.np.nachname ? 'tn-gb' : 'tn-nn'); if (f) f.focus(); }, 40);
    }
    else if (w === 'kscan') { var kf = el('tn-kf'); if (kf) kf.click(); }
    else if (w === 'pback') { S.view = 'termin'; draw(); }
    else if (w === 'psave') savePat();
    else if (w === 'more') { S.more = !S.more; draw(true); }
    else if (w === 'save') saveTermin();
    else if (w === 'abwsave') saveAbw();
  });

  // ── Speichern ──
  async function savePat() {
    var n = S.np, err = {};
    ['nachname', 'vorname', 'mobil', 'fest', 'email', 'plz', 'strasse', 'ort', 'kasse'].forEach(function (k) { n[k] = String(n[k] || '').trim(); });
    if (!n.nachname) err.nachname = 'Gib einen gültigen Nachnamen ein';
    if (!n.vorname) err.vorname = 'Gib einen gültigen Vornamen ein';
    if (n.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(n.email)) err.email = 'Diese E-Mail-Adresse ist ungültig';
    if (n.mobil && n.mobil.replace(/[^0-9]/g, '').length < 6) err.mobil = 'Diese Nummer ist zu kurz';
    if (n.plz && !/^\d{4,5}$/.test(n.plz)) err.plz = 'PLZ prüfen';
    n.err = err;
    if (Object.keys(err).length) { draw(true); var b = el('tn-card').querySelector('.tn-f.bad input'); if (b) b.focus(); return; }
    var dup = idxByName(n.vorname + ' ' + n.nachname);
    if (dup >= 0 && !await ppAsk('{0} gibt es schon\n\nTrotzdem neu anlegen?', { args: [n.vorname + ' ' + n.nachname], ok: 'Neu anlegen' })) { if (S) pick(dup); if (S) { S.view = 'termin'; draw(); } return; }
    if (!S) return;
    var p = {
      vorname: n.vorname, nachname: n.nachname, geb: n.geb || '', geschlecht: n.anrede === 'Herr' ? 'männlich' : n.anrede === 'Frau' ? 'weiblich' : '–', anrede: n.anrede,
      telefon: n.mobil || n.fest, festnetz: n.fest, email: n.email, strasse: n.strasse, plz: n.plz, ort: n.ort,
      versicherung: n.vers, kasse: n.vers === 'selbst' ? 'Selbstzahler' : n.kasse, benachrichtigen: !!n.benach, kassen_ik: n.kassen_ik || '', versichertennr: n.versichertennr || '',
      therapeut: '', betreuer: '', betreuerTel: '', arzt: '', diagnose: '', art: S.art || '', hausbesuch: !!S.haus, notizen: '', rezepte: [], uebungen: [], dokumente: [], id: Date.now()
    };
    try { patienten.push(p); DB.set('patienten', patienten); } catch (e) { alert('Speichern hat nicht geklappt.'); return; }
    try { renderPatienten(); } catch (e) {} try { updateDashboard(); } catch (e) {}
    S.view = 'termin'; S.notify = !!(n.email && n.benach); S.vers = n.vers; pick(PAT().length - 1, true); draw();
    toast(pname(p) + ' wurde angelegt.');
  }

  function saveTermin() {
    var name = S.pi >= 0 ? pname(PAT()[S.pi]) : String(S.q || '').trim();
    if (!name) { S.open = true; draw(); var f = el('tn-q'); if (f) { f.focus(); f.closest('.tn-f').classList.add('bad'); } toast('Bitte eine Patient:in wählen oder neu anlegen.'); return; }
    if (!S.datum) { toast('Bitte ein Datum wählen.'); return; }
    if (!S.art) { var ab = el('tn-art'); if (ab) { ab.closest('.tn-f').classList.add('bad'); el('tn-art-b').focus(); } toast('Bitte eine Terminart wählen.'); return; }
    var pm = S.pi >= 0 ? PAT()[S.pi] : null, ne = el('tn-notify');
    var notify = !!(pm && pm.email) && (S.more && ne ? ne.checked : (S.notify && pm.benachrichtigen !== false));
    var team = window.ppPraxisTeam || [], th = S.ther ? team.filter(function (m) { return (m.user_id || m.email) === S.ther; })[0] : null;
    var n = S.serie ? Math.max(2, Math.min(52, S.sN || 2)) : 1, iv = Math.max(1, S.sI || 7), list = [], base = new Date(S.datum + 'T12:00:00'), id0 = Date.now();
    for (var k = 0; k < n; k++) {
      var d = new Date(base); d.setDate(d.getDate() + k * iv);
      var t = { patient: name, datum: dkey(d), uhrzeit: S.zeit, dauer: String(S.dauer), art: S.art, status: 'geplant', hausbesuch: !!S.haus, notizen: S.notiz || '', versicherung: S.vers || 'gkv', id: id0 + k };
      if (th) { t.therapeut_id = th.user_id || null; t.therapeut = th.name || th.email || ''; }
      list.push(t);
    }
    try { list.forEach(function (t) { termine.push(t); }); DB.set('termine', termine); } catch (e) { alert('Speichern hat nicht geklappt.'); return; }
    if (pm && S.vers && pm.versicherung !== S.vers) { pm.versicherung = S.vers; try { DB.set('patienten', patienten); } catch (e) {} }
    close();
    try { updateDashboard(); } catch (e) {} try { updateStats(); } catch (e) {} try { renderCalendar(); } catch (e) {} try { renderDashWeek(); } catch (e) {}
    if (notify && window.ppMailTermin) { try { ppMailTermin('neu', list); } catch (e) {} }
    toast(n > 1 ? n + ' Termine für ' + name + ' erstellt.' : 'Termin für ' + name + ' am ' + fmtD(list[0].datum) + ' um ' + S0(list[0].uhrzeit) + ' Uhr erstellt.');
  }
  function S0(x) { return x || ''; }

  function saveAbw() {
    var a = S.abw;
    if (!a.von) { toast('Bitte ein Datum wählen.'); return; }
    var bis = a.bis || a.von; if (bis < a.von) { toast('„Bis“ liegt vor „Von“.'); return; }
    if (!a.ganz && (!a.start || !a.ende || a.ende <= a.start)) { toast('Bitte gültige Uhrzeiten angeben.'); return; }
    try {
      abwesenheit.push({ id: Date.now(), von: a.von, bis: bis, ganztag: !!a.ganz, start: a.ganz ? '00:00' : a.start, ende: a.ganz ? '24:00' : a.ende, grund: (a.grund || '').trim() });
      DB.set('abwesenheit', abwesenheit);
    } catch (e) { alert('Speichern hat nicht geklappt.'); return; }
    close(); try { renderDashWeek(); } catch (e) {} try { abwRenderList(); } catch (e) {}
    toast('Abwesenheit eingetragen.');
  }

  // ── Neue Termine laufen über dieses Fenster; Bearbeiten bleibt in der Terminkarte ──
  if (typeof window.openQuickModal === 'function') {
    var prevOpen = window.openQuickModal;
    window.ppOpenQuickClassic = prevOpen;
    window.openQuickModal = function (d, tm, ev) { window.ppTNeu(d, tm); };
  }

  var css = document.createElement('style'); css.id = 'tn-css';
  css.textContent =
    '#tn-ov{display:none;position:fixed;inset:0;z-index:960;background:rgba(15,23,42,.42);backdrop-filter:blur(2px);align-items:center;justify-content:center;padding:16px;box-sizing:border-box}#tn-ov.show{display:flex}body.tn-open{overflow:hidden}' +
    '.tn-card{width:min(480px,100%);max-height:min(860px,100%);background:var(--white,#fff);color:var(--text,#1f2a44);border-radius:22px;box-shadow:0 28px 70px rgba(15,35,90,.28);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--border,#E3E9F5);font-family:inherit}' +
    '.tn-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 8px;flex:none}.tn-ph{padding-bottom:12px;border-bottom:1px solid var(--border,#E3E9F5)}.tn-ph h2{flex:1;text-align:center;margin:0;font-size:1.08rem;font-weight:800;color:var(--navy,#16223B)}' +
    '.tn-tabs{display:flex;gap:6px;background:var(--primary-faint,#EEF3FF);padding:4px;border-radius:14px}.tn-tabs button{border:0;background:none;padding:9px 16px;border-radius:11px;font:inherit;font-weight:700;font-size:.9rem;color:var(--muted,#5B6578);cursor:pointer;min-height:40px}.tn-tabs button.on{background:var(--white,#fff);color:var(--primary,#2F66F0);box-shadow:0 3px 10px rgba(31,64,140,.12)}' +
    '.tn-x{width:42px;height:42px;border-radius:12px;border:0;background:none;color:var(--muted,#5B6578);display:grid;place-items:center;cursor:pointer;flex:none}.tn-x:hover{background:var(--primary-faint,#EEF3FF);color:var(--primary,#2F66F0)}.tn-x svg,.tn-sf svg,.tn-sel>svg,.tn-new svg,.tn-ropt.add svg{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.tn-x svg{width:20px;height:20px}' +
    '.tn-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px 18px 14px;display:flex;flex-direction:column;gap:10px}' +
    '.tn-f{position:relative;border:1.5px solid var(--border,#D7DFEE);border-radius:14px;background:var(--white,#fff);padding:7px 12px 6px;transition:border-color .15s,box-shadow .15s}.tn-f:focus-within{border-color:var(--primary,#2F66F0);box-shadow:0 0 0 3px rgba(47,102,240,.15)}' +
    '.tn-f label{display:block;font-size:.74rem;font-weight:800;color:var(--navy,#16223B);margin:0 0 1px;letter-spacing:0;text-transform:none}.tn-f input,.tn-f select,.tn-f textarea{width:100%;border:0!important;outline:0;background:transparent!important;font:inherit;font-size:.97rem;color:var(--text,#1f2a44);padding:2px 0!important;min-height:26px;box-shadow:none!important;outline:none!important;border-radius:0!important;box-sizing:border-box;-webkit-appearance:none;appearance:none}' +
    '.tn-f textarea{resize:vertical;min-height:62px}.tn-f.bad{border-color:#D9304A}.tn-f.bad:focus-within{box-shadow:0 0 0 3px rgba(217,48,74,.15)}.tn-err{color:#D9304A;font-size:.8rem;font-weight:600;margin:-4px 2px 0}' +
    '.tn-sel>svg{position:absolute;right:12px;top:50%;width:18px;height:18px;transform:translateY(-50%);color:var(--muted,#5B6578);pointer-events:none}.tn-sel select{padding-right:22px!important;cursor:pointer}' +
    '.tn-sel{cursor:pointer}.tn-sel select{display:none!important}.tn-pk{display:block;width:100%;border:0;background:none;font:inherit;font-size:.97rem;color:var(--text,#1f2a44);text-align:left;padding:2px 22px 2px 0;min-height:26px;cursor:pointer;outline:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tn-pk.ph{color:var(--muted,#5B6578)}' +
    '.tn-art{border-left:6px solid var(--ac,#C9D3E6)}' +
    '.tn-search{position:relative}.tn-sf{display:flex;align-items:center;gap:10px;padding:12px 14px}.tn-sf svg{width:20px;height:20px;color:var(--muted,#5B6578);flex:none}.tn-sf input{min-height:28px}' +
    '.tn-res{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:5;background:var(--white,#fff);border:1px solid var(--border,#E3E9F5);border-radius:14px;box-shadow:0 18px 40px rgba(31,64,140,.18);padding:6px;max-height:300px;overflow:auto}.tn-res[hidden]{display:none}' +
    '.tn-ropt{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;text-align:left;padding:9px 10px;border-radius:10px;font:inherit;color:inherit;cursor:pointer}.tn-ropt.hi,.tn-ropt:hover{background:var(--primary-faint,#EEF3FF)}.tn-ropt b{display:block;font-size:.95rem}.tn-ropt small{display:block;color:var(--muted,#5B6578);font-size:.8rem}.tn-ropt.add{color:var(--primary,#2F66F0);font-weight:700}.tn-ropt.add svg{width:20px;height:20px}.tn-rh{padding:10px;color:var(--muted,#5B6578);font-size:.86rem}' +
    '.tn-av{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;display:grid;place-items:center;font-weight:800;font-size:.9rem;flex:none}.tn-av.sm{width:32px;height:32px;font-size:.78rem}' +
    '.tn-pchip{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;background:var(--primary-faint,#EEF3FF);border:1.5px solid rgba(47,102,240,.25)}.tn-pchip>div{flex:1;min-width:0}.tn-pchip b{display:block;font-size:1rem;color:var(--navy,#16223B)}.tn-pchip small{display:block;color:var(--muted,#5B6578);font-size:.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tn-link{border:0;background:none;color:var(--primary,#2F66F0);font:inherit;font-weight:800;cursor:pointer;padding:8px;border-radius:10px;min-height:40px}.tn-link:hover{background:var(--white,#fff)}' +
    '.tn-new{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:0;background:none;color:var(--primary,#2F66F0);font:inherit;font-weight:800;font-size:.95rem;cursor:pointer;padding:4px 2px;min-height:36px}.tn-new svg{width:20px;height:20px}.tn-new:hover{text-decoration:underline}' +
    '.tn-row3{display:grid;grid-template-columns:1.35fr 1fr 1fr;gap:8px}.tn-row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tn-row2>div{display:flex;flex-direction:column;gap:6px}.tn-row2[hidden]{display:none}.tn-row2.plz{grid-template-columns:.8fr 1.6fr}' +
    '.tn-warns{display:flex;flex-direction:column;gap:3px;margin-top:-4px}.tn-warn{display:flex;align-items:flex-start;gap:6px;font-size:.8rem;color:#8A5A00;line-height:1.3}.tn-warn svg{width:14px;height:14px;flex:none;margin-top:1px}' +
    '.tn-seg{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--primary-faint,#EEF3FF);padding:4px;border-radius:14px}.tn-seg button{border:0;background:none;border-radius:11px;padding:9px;font:inherit;font-weight:700;font-size:.9rem;color:var(--muted,#5B6578);cursor:pointer;min-height:40px}.tn-seg button.on{background:var(--white,#fff);color:var(--primary,#2F66F0);box-shadow:0 3px 10px rgba(31,64,140,.12)}' +
    '.tn-more{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:14px;background:var(--primary-faint,#EEF3FF)}.tn-more[hidden]{display:none}' +
    '.tn-ck{display:flex;align-items:center;gap:10px;font-size:.92rem;font-weight:600;cursor:pointer;text-transform:none;letter-spacing:0;color:var(--text,#1f2a44)}.tn-ck input{width:20px;height:20px;accent-color:var(--primary,#2F66F0);flex:none;margin:0}.tn-ck small{color:var(--muted,#5B6578);font-weight:500}' +
    '.tn-radio{display:flex;gap:18px;flex-wrap:wrap;padding:2px 2px 4px}.tn-radio label{display:flex;align-items:center;gap:7px;font-weight:600;cursor:pointer;text-transform:none;letter-spacing:0;font-size:.95rem}.tn-radio input{width:19px;height:19px;accent-color:var(--primary,#2F66F0);margin:0}' +
    '.tn-infob{display:flex;gap:10px;align-items:flex-start;color:var(--primary,#2F66F0);font-size:.86rem;line-height:1.45;font-weight:600}.tn-infob svg{width:18px;height:18px;flex:none;margin-top:2px;fill:none;stroke-width:2.2;stroke-linecap:round}' +
    '.tn-sec{font-size:.8rem;font-weight:800;color:var(--navy,#16223B);margin-top:4px}.tn-box{border:1.5px solid var(--border,#D7DFEE);border-radius:14px;padding:12px}' +
    '.tn-hint{margin:0;color:var(--muted,#5B6578);font-size:.88rem;line-height:1.45}' +
    '.tn-foot{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:12px 18px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--border,#E3E9F5);flex:none;background:var(--white,#fff)}' +
    '.tn-ghost{border:0;background:none;font:inherit;font-weight:800;font-size:.9rem;color:var(--navy,#16223B);cursor:pointer;padding:11px 14px;border-radius:12px;min-height:46px;text-transform:uppercase;letter-spacing:.03em}.tn-ghost:hover{background:var(--primary-faint,#EEF3FF)}' +
    '.tn-pri{border:0;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;font:inherit;font-weight:800;font-size:.9rem;padding:12px 20px;border-radius:14px;cursor:pointer;min-height:46px;text-transform:uppercase;letter-spacing:.03em;box-shadow:0 10px 22px rgba(47,102,240,.32)}.tn-pri:hover{filter:brightness(1.05)}.tn-pri:focus-visible,.tn-ghost:focus-visible,.tn-x:focus-visible,.tn-new:focus-visible{outline:3px solid rgba(47,102,240,.45);outline-offset:2px}' +
    '#tn-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);background:#16223B;color:#fff;padding:12px 18px;border-radius:14px;font-weight:700;font-size:.92rem;z-index:99999;opacity:0;pointer-events:none;transition:all .25s;max-width:calc(100% - 32px);text-align:center}#tn-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}' +
    '@media (max-width:600px){#tn-ov{padding:0;align-items:flex-end}.tn-card{width:100%;max-height:94vh;border-radius:22px 22px 0 0}.tn-row3{grid-template-columns:1fr 1fr}.tn-row3>.tn-f:first-child{grid-column:1/-1}.tn-foot .tn-ghost{padding:11px 8px;font-size:.8rem}}' +
    '[data-theme="dark"] .tn-warn{color:#F5C451}';
  document.head.appendChild(css);
})();
