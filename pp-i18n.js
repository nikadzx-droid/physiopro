/* PhysioPro – Sprache der Physio-App (Deutsch + 6 Übersetzungen).
   Läuft früh im <head>: übersetzt jeden Text, bevor er angezeigt wird.
   Nur Oberflächen-Texte aus dem fertigen Übersetzungspaket – keine Patientendaten verlassen das Gerät. */
(function () {
  var LANGS = { de: 'Deutsch', 'de-CH': 'Deutsch (Schweiz)', fr: 'Français', it: 'Italiano', en: 'English', es: 'Español', ar: 'العربية', tr: 'Türkçe', uk: 'Українська', ru: 'Русский', pl: 'Polski', ka: 'ქართული' };
  // Studierenden-App: gleiche Technik, aber die Sprache aus der Anmeldung (lp_lang)
  var STUD = location.pathname.indexOf('/student') === 0;
  var LOC = { de: 'de-DE', en: 'en-GB', es: 'es-ES', tr: 'tr-TR', uk: 'uk-UA', ru: 'ru-RU', pl: 'pl-PL', ka: 'ka-GE', fr: 'fr-FR', it: 'it-IT', ar: 'ar-u-nu-latn', 'de-CH': 'de-CH' };
  var FN = 'https://unqodusmfnioetpcexab.supabase.co/functions/v1/plattform';
  var ANON = 'sb_publishable_RFxVfL9WzzbMAZgmI15FZw_7rrAI1B8';
  function getLang() {
    try { var l = localStorage.getItem('pp_lang') || localStorage.getItem(STUD ? 'lp_lang' : 'physio_uilang') || localStorage.getItem(STUD ? 'physio_uilang' : 'lp_lang') || ''; if (l.charAt(0) === '"') l = JSON.parse(l); return LANGS[l] ? l : 'de'; } catch (e) { return 'de'; }
  }
  var lang = getLang();
  try { var ql = new URLSearchParams(location.search).get('lang'); if (ql && LANGS[ql]) lang = ql; } catch (e) {}
  var api = window.ppLang = {
    lang: lang, names: LANGS, locale: LOC[lang],
    set: function (l) {
      if (!LANGS[l]) return;
      try { localStorage.setItem('pp_lang', l); localStorage.setItem('lp_lang', l); localStorage.setItem('physio_uilang', JSON.stringify(l)); } catch (e) {}
      if (l === 'de' || l === 'de-CH') { location.reload(); return; }
      fetchBundle(l).then(function () { location.reload(); }, function () { location.reload(); });
    },
    t: function (s) { return s; }
  };
  document.documentElement.lang = lang; if (lang === 'ar') document.documentElement.dir = 'rtl';

  var PAKET = 6; // erhöhen, wenn neue Texte im Paket sind: Geräte holen es dann sofort neu
  function fetchBundle(l) {
    return fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON }, body: JSON.stringify({ action: 'ui_bundle', lang: l }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.map) throw new Error('bundle');
        try { localStorage.setItem('pp_i18n_' + l, JSON.stringify({ at: Date.now(), v: PAKET, map: j.map })); } catch (e) {}
        return j.map;
      });
  }

  // ── Datum: Wochentage und Monatsnamen in der gewählten Sprache ──
  if (lang !== 'de') {
    ['toLocaleDateString', 'toLocaleString', 'toLocaleTimeString'].forEach(function (fn) {
      var orig = Date.prototype[fn];
      Date.prototype[fn] = function (loc, opt) {
        if ((loc === 'de-DE' || loc === 'de') && opt && (opt.weekday || opt.month === 'long' || opt.month === 'short' || opt.month === 'narrow' || opt.era)) loc = LOC[lang];
        return orig.call(this, loc, opt);
      };
    });
  }

  // ── Sprachauswahl (Menü + Anmeldung) ──
  function picker() {
    var o = document.getElementById('pp-langpick');
    if (!o) {
      o = document.createElement('div'); o.id = 'pp-langpick'; o.setAttribute('data-notr', '1');
      o.innerHTML = '<div class="plp-box" role="dialog" aria-label="Sprache / Language"><div class="plp-h"><b>Sprache · Language</b><button type="button" class="plp-x" aria-label="Schließen">✕</button></div>' +
        Object.keys(LANGS).map(function (k) { return '<button type="button" class="plp-l' + (k === lang ? ' on' : '') + '" data-l="' + k + '">' + LANGS[k] + (k === lang ? ' ✓' : '') + '</button>'; }).join('') +
        '<p class="plp-n">' + (lang === 'de' && !STUD ? 'Übungen und Nachrichten deiner Patienten kannst du im Chat mit „Übersetzen“ in deine Sprache holen.' : '') + '</p></div>';
      document.body.appendChild(o);
      o.addEventListener('click', function (e) {
        var b = e.target.closest('[data-l]');
        if (b) { b.textContent = '…'; api.set(b.getAttribute('data-l')); return; }
        if (e.target === o || e.target.closest('.plp-x')) o.classList.remove('show');
      });
      var st = document.createElement('style');
      st.textContent = '#pp-langpick{position:fixed;inset:0;z-index:100000;background:rgba(11,37,69,.5);display:none;align-items:center;justify-content:center;padding:16px}#pp-langpick.show{display:flex}' +
        '.plp-box{background:#fff;color:#2459E6;border-radius:20px;width:100%;max-width:360px;padding:18px;display:flex;flex-direction:column;gap:8px;font-family:Plus Jakarta Sans,system-ui,sans-serif}' +
        '.plp-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}.plp-h b{font-size:1.1rem}.plp-x{width:40px;height:40px;border:0;background:none;font-size:1.1rem;cursor:pointer}' +
        '.plp-l{min-height:46px;border:1px solid #D6DEE9;border-radius:12px;background:#fff;font:inherit;font-weight:800;font-size:1rem;text-align:left;padding:0 16px;cursor:pointer;color:#2459E6}.plp-l.on{border-color:#1B2230;background:#F3F1EC}.plp-l:hover{border-color:#1B2230}' +
        '.plp-n{margin:4px 0 0;font-size:.8rem;color:#5B6B82}.plp-n:empty{display:none}' +
        '#pp-langbtn{display:inline-flex;align-items:center;gap:6px;border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:6px 12px;font:700 .85rem Plus Jakarta Sans,system-ui,sans-serif;color:#1B2230;cursor:pointer;margin-bottom:12px}';
      document.head.appendChild(st);
    }
    o.classList.add('show');
  }
  window.ppLangPick = picker;
  function baseCss() {
    if (document.getElementById('pp-langbtn-css')) return;
    var st = document.createElement('style'); st.id = 'pp-langbtn-css';
    st.textContent = '#pp-langbtn{display:inline-flex;align-items:center;gap:6px;border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:6px 12px;font:700 .85rem Plus Jakarta Sans,system-ui,sans-serif;color:#1B2230;cursor:pointer;margin-bottom:12px}' +
      'html[data-theme="dark"] #pp-langbtn{background:#252D42;color:#E8EAF0;border-color:#2D3348}';
    (document.head || document.documentElement).appendChild(st);
  }
  function addMenu() {
    baseCss();
    var dd = document.getElementById('dd-settings');
    if (dd && !document.getElementById('dd-lang')) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'dd-lang'; b.className = 'dropdown-item'; b.setAttribute('data-notr', '1');
      b.textContent = 'Sprache · Language: ' + LANGS[lang];
      b.setAttribute('onclick', 'try{closeDropdown()}catch(e){}ppLangPick()');
      dd.insertBefore(b, dd.firstChild);
    }
    var lg = document.getElementById('sy-login');
    if (lg && !document.getElementById('pp-langbtn')) {
      var card = lg.parentNode, c = document.createElement('button');
      c.type = 'button'; c.id = 'pp-langbtn'; c.setAttribute('data-notr', '1');
      c.textContent = LANGS[lang];
      c.onclick = picker; card.insertBefore(c, card.firstChild);
    }
  }
  document.addEventListener('DOMContentLoaded', function () { addMenu(); setTimeout(addMenu, 1500); setTimeout(addMenu, 4000); });

  // ── Nachrichten von Patienten übersetzen (in die Sprache der Physio-App) ──
  var BTN = { de: ['Übersetzen', 'Original'], en: ['Translate', 'Original'], es: ['Traducir', 'Original'], tr: ['Çevir', 'Orijinal'], uk: ['Перекласти', 'Оригінал'], ru: ['Перевести', 'Оригинал'], pl: ['Przetłumacz', 'Oryginał'], ka: ['თარგმნა', 'ორიგინალი'], fr: ['Traduire', 'Original'], it: ['Traduci', 'Originale'], ar: ['ترجمة', 'النص الأصلي'] }[lang];
  BTN = BTN || ['Übersetzen', 'Original']; BTN = [BTN[0] === 'Übersetzen' ? 'Übersetzung' : BTN[0], BTN[1]];
  var trc = null, shown = {};
  function trcLoad() { if (!trc) { try { trc = JSON.parse(localStorage.getItem('pp_trc_' + lang) || '{}') || {}; } catch (e) { trc = {}; } } return trc; }
  function trcSave() { try { var k = Object.keys(trc); if (k.length > 500) k.slice(0, k.length - 500).forEach(function (x) { delete trc[x]; }); localStorage.setItem('pp_trc_' + lang, JSON.stringify(trc)); } catch (e) {} }
  // Nachrichten der Patienten: automatisch in die Sprache der Physio (Standard Deutsch), mit „Original“-Knopf
  var hidden = {}, bodies = {}, trBusy = false, trAsked = {};
  function trd(c, body) { var x = c[body]; return x != null && String(x).trim() && String(x).trim() !== String(body).trim() ? x : null; }
  window.ppTr = {
    can: function (m) { return m && !m.from_physio && m.body && !m.file_type && !/^(📹|📅|✅|💝|📷|🎬|📎|🛑|✍️)/.test(m.body); },
    text: function (m) { var c = trcLoad(), x = window.ppTr.can(m) ? trd(c, m.body) : null; return x != null && !hidden[m.id] ? x : m.body; },
    btn: function (m) { if (!window.ppTr.can(m) || trd(trcLoad(), m.body) == null) return ''; return '<button type="button" class="pptr" data-notr="1" data-id="' + String(m.id).replace(/"/g, '') + '">🌐 ' + (hidden[m.id] ? BTN[0] : BTN[1]) + '</button>'; },
    wrap: function (m, html) { return '<span class="pptx" data-notr="1" data-id="' + String(m.id).replace(/"/g, '') + '">' + html + '</span>'; },
    remember: function (m) { if (m && m.id != null) bodies[m.id] = m.body; },
    auto: function (list, redraw) {
      if (trBusy) return; var c = trcLoad(), seen = {};
      var need = (list || []).filter(function (m) { if (!window.ppTr.can(m) || c[m.body] != null || trAsked[m.body] || seen[m.body] || !/[A-Za-zÀ-ɏЀ-ӿ\u10A0-\u10FF]{3}/.test(m.body)) return false; seen[m.body] = 1; return true; }).slice(-30).map(function (m) { return m.body; });
      var sb = window.PhysioSB; if (!need.length || !sb) return; trBusy = true; need.forEach(function (b) { trAsked[b] = 1; });
      sb.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: lang === 'de-CH' ? 'de' : lang, texts: need } }).then(function (r) {
        trBusy = false; var out = r.data && r.data.texts; if (!out) return; need.forEach(function (b, k) { if (out[k] != null) c[b] = out[k]; }); trcSave();
        if (need.some(function (b) { return trd(c, b) != null; }) && redraw) redraw();
      }, function () { trBusy = false; });
    }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pptr'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var id = b.getAttribute('data-id'), body = bodies[id]; if (body == null) return;
    var c = trcLoad(), x = trd(c, body); if (x == null) return;
    if (hidden[id]) delete hidden[id]; else hidden[id] = 1;
    document.querySelectorAll('.pptx[data-id="' + id + '"]').forEach(function (sp) { sp.textContent = hidden[id] ? body : x; });
    document.querySelectorAll('.pptr[data-id="' + id + '"]').forEach(function (y) { y.textContent = '🌐 ' + (hidden[id] ? BTN[0] : BTN[1]); });
  }, true);
  (function () { var st = document.createElement('style'); st.textContent = '.pptr{display:block;background:none;border:0;padding:4px 0 0;font:inherit;font-size:.75rem;font-weight:800;color:inherit;opacity:.75;text-decoration:underline;cursor:pointer;min-height:28px;text-align:left}.pptx{white-space:pre-wrap}html:not([lang^=de]) .ub-long{display:none}'; (document.head || document.documentElement).appendChild(st); })();

  if (lang === 'de') return;

  // ── Übersetzungspaket ──
  var cache = null;
  try { cache = JSON.parse(localStorage.getItem('pp_i18n_' + lang) || 'null'); } catch (e) {}
  var MAP = {}, PAT = {}, HAS = false;
  // Eigene oder geänderte Übungen: Text einmal übersetzen lassen und auf dem Gerät merken (die Bibliothek steckt schon im Paket)
  var UEB = null, uebBusy = false, uebAsked = {};
  function uebLoad() { if (!UEB) { try { UEB = JSON.parse(localStorage.getItem('pp_ueb_' + lang) || '{}') || {}; } catch (e) { UEB = {}; } } return UEB; }
  function nochDe(a, y) { function wo(t) { return String(t).toLowerCase().match(/[a-zäöüß]{5,}/g) || []; } var A = wo(a).filter(function (w, i, L) { return L.indexOf(w) === i; }), B = wo(y); if (A.length > 3 && A.filter(function (w) { return B.indexOf(w) >= 0; }).length / A.length > .35) return true; var n = {}; (y.toLowerCase().match(/(^|[^a-zà-ÿ])(der|das|und|nicht|wenn|oder|wird|einen|auf|mit|bei|dem|ist|eine|ein|zu)(?![a-zà-ÿ])/g) || []).forEach(function (w) { n[w.replace(/[^a-z]/g, '')] = 1; }); return !!n.und || Object.keys(n).length > 1; }
  function uebTr() {
    var sb = window.PhysioSB, L; try { if (STUD) { L = window.ppStudUeb && ppStudUeb.liste(); sb = window.ppStudUeb && ppStudUeb.sb; } else L = uebungen; } catch (e) { return; }
    if (lang === 'de-CH' && Array.isArray(L)) { // Schweiz: nur die Schreibweise anpassen
      var ch = 0; L.forEach(function (u) { if (u) ['name', 'cat', 'sets', 'desc', 'kontra'].forEach(function (f) { var x = String(u[f] || '').replace(/\s+/g, ' ').trim(); if (/ß/.test(x) && MAP[x] == null) { MAP[x] = x.replace(/ß/g, 'ss'); ch++; } }); });
      if (ch) { done = new WeakMap(); walk(document.body); } return;
    }
    if (uebBusy || !HAS || (window.ppGast && ppGast.an()) || (cache && cache.v !== PAKET) || !sb || !Array.isArray(L)) return;
    var need = []; L.forEach(function (u) { if (u) ['name', 'cat', 'sets', 'desc', 'kontra'].forEach(function (f) { var x = String(u[f] || '').replace(/\s+/g, ' ').trim(); if (x.length < 2000 && /[A-Za-zÄÖÜäöüß]{3}/.test(x) && (MAP[x] == null || nochDe(x, MAP[x])) && !uebAsked[x]) { uebAsked[x] = 1; need.push(x); } }); });
    if (!need.length) return; uebBusy = true; var i = 0, neu = 0;
    function eins() {
      if (i >= need.length) return Promise.resolve(); var x = need[i++], z = 0;
      // Kommt der Text unübersetzt zurück, erzwingt ein Leerzeichen am Ende einen neuen Versuch
      function hol() { return sb.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: lang, texts: [x + '   '.slice(0, z)] } }).then(function (r) { var y = r.data && r.data.texts && r.data.texts[0]; if (y && z < 3 && nochDe(x, y)) { z++; return hol(); } if (y && y.trim() && y.trim() !== x && !nochDe(x, y)) { MAP[x] = UEB[x] = y.trim(); neu++; } else if (y && /[äöüß]|\s(der|die|das|und|nicht|mit|bei|im|auf|für|pro)\s/i.test(' ' + x + ' ') && z++ < 3) return hol(); }, function () {}); }
      // Lange Texte, die als Ganzes nicht klappen: Satz für Satz
      function saetze() {
        if (MAP[x] != null || x.length < 150) return; var S = x.match(/[^.!?]+[.!?]*\s*/g) || [], O = [], k = 0;
        function satz() {
          if (k >= S.length) { MAP[x] = UEB[x] = O.join(' '); neu++; return; }
          var s = S[k].trim(), v = 0; if (!s) { k++; return satz(); }
          function ein() { return sb.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: lang, texts: [s + '   '.slice(0, v)] } }).then(function (r) { var y = r.data && r.data.texts && r.data.texts[0]; if (y && y.trim() && y.trim() !== s && !nochDe(s, y)) { O.push(y.trim()); k++; return satz(); } if (y && v++ < 3) return ein(); }, function () {}); }
          return ein();
        }
        return satz();
      }
      return hol().then(saetze).then(eins);
    }
    Promise.all([eins(), eins(), eins(), eins()]).then(function () { uebBusy = false; if (!neu) return; try { localStorage.setItem('pp_ueb_' + lang, JSON.stringify(UEB)); } catch (e) {} done = new WeakMap(); walk(document.body); });
  }
  setTimeout(uebTr, 6000); setInterval(uebTr, 20000);
  function setMap(m) {
    MAP = Object.assign({}, uebLoad(), (window.PP_I18N_X || {})[lang], m || {}); PAT = {};
    // Nachbesserungen liegen im Paket unter „Text + Leerzeichen“ und gewinnen
    Object.keys(MAP).filter(function (k) { return k !== k.trim(); }).sort(function (p, q) { return p.length - q.length; }).forEach(function (k) { var x = k.trim(); if (x !== k && MAP[k].trim() !== x) MAP[x] = MAP[k].trim(); }); Object.keys(MAP).forEach(function (k) { if (!String(MAP[k]).trim()) delete MAP[k]; }); Object.assign(MAP, (window.PP_I18N_FIX || {})[lang]); HAS = lang === 'de-CH' || Object.keys(m || {}).length > 0;
    Object.keys(MAP).forEach(function (k) {
      if (/\d/.test(k) && !/\{\d\}/.test(k)) PAT[k.replace(/\d+(?:[.,:]\d+)*/g, '{#}')] = MAP[k].replace(/\d+(?:[.,:]\d+)*/g, '{#}');
    });
  }
  setMap(cache && cache.map);
  var hidden = false;
  if (lang === 'de-CH') { /* nur Schreibweise, kein Paket nötig */ }
  else if (!cache || !cache.map || !Object.keys(cache.map).length) {
    // Erstes Mal: kurz verbergen, bis die Übersetzung da ist
    hidden = true; document.documentElement.style.visibility = 'hidden';
    var reveal = function () { if (hidden) { hidden = false; document.documentElement.style.visibility = ''; } };
    setTimeout(reveal, 5000);
    fetchBundle(lang).then(function (m) { setMap(m); if (document.body) walk(document.body); document.title = tr(document.title); reveal(); }, reveal);
  } else if (cache.v !== PAKET) {
    fetchBundle(lang).then(function (m) { cache.v = PAKET; setMap(m); done = new WeakMap(); if (document.body) walk(document.body); }, function () {});
  } else if (Date.now() - (cache.at || 0) > 864e5) {
    setTimeout(function () { fetchBundle(lang).then(setMap, function () {}); }, 8000);
  }

  var SEP = /(\s*[·•|–—]\s+|\s*[:,]\s+|^\+\s*|\s*\d+(?:[.,:]\d+)*\s*|\s*[()[\]„“"«»]\s*|\s*[✓✕×→←›‹…!?/]\s*)/;
  function look(core) {
    var r = MAP[core]; if (r != null) return r;
    if (/\{\d\}/.test(core)) return null;
    var c = core.replace(/\s+/g, ' ');
    if (c !== core) { r = MAP[c]; if (r != null) return r; }
    if (/\d/.test(c)) {
      var nums = [], pat = c.replace(/\d+(?:[.,:]\d+)*/g, function (x) { nums.push(x); return '{#}'; });
      r = PAT[pat];
      if (r != null) { var i = 0; return r.replace(/\{#\}/g, function () { return nums[i++] || ''; }); }
    }
    // Zusammengesetzte Zeilen „A · B · C“: jedes Stück für sich nachschlagen
    if (c.indexOf(' · ') > 0) { var ja = false, st = c.split(' · ').map(function (p) { var x = p.trim() ? look(p.trim()) : null; if (x != null) { ja = true; return x; } return p; }); if (ja) return st.join(' · '); }
    var parts = c.split(SEP);
    if (parts.length > 1) {
      var any = false;
      var o = parts.map(function (p, i) {
        if (i % 2) return p;
        var t = p.trim(); if (!t) return p;
        var x = MAP[t]; if (x != null) { any = true; return p.replace(t, x); }
        return p;
      }).join('');
      if (any) return o;
    }
    return null;
  }
  function tr(s) {
    if (!s || typeof s !== 'string') return s;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (!core || !/[A-Za-zÄÖÜäöüß]/.test(core)) return s;
    var r = look(core);
    if (r == null && core.indexOf('\n') > -1) {
      var any = false, lines = core.split('\n').map(function (l) { var x = l.trim() ? look(l.trim()) : null; if (x != null) { any = true; return l.replace(l.trim(), x); } return l; });
      if (any) r = lines.join('\n');
    }
    return r == null ? s : m[1] + r + m[3];
  }
  api.t = tr;

  var done = new WeakMap();
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, svg: 1, SVG: 1 };
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP[e.nodeName] || e.isContentEditable || (e.hasAttribute && e.hasAttribute('data-notr'))) return true;
    }
    return false;
  }
  function doText(n) {
    if (!HAS) return;
    var v = n.data; if (done.get(n) === v) return;
    var p = n.parentNode; if (!p || skipEl(p)) return;
    var r = tr(v);
    if (r !== v) n.data = r;
    done.set(n, n.data);
  }
  function doAttrs(el) {
    if (!HAS || el.hasAttribute('data-notr')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i]; if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a), k = '__tr_' + a;
      if (el[k] === v) continue;
      var r = tr(v); if (r !== v) el.setAttribute(a, r);
      el[k] = el.getAttribute(a);
    }
    if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value && el.__trv !== el.value) { var rv = tr(el.value); if (rv !== el.value) el.value = rv; el.__trv = el.value; }
    if (el.nodeName === 'OPTION' && el.label !== el.textContent) { /* Text wird über Textknoten übersetzt */ }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (root.nodeName === 'TEXTAREA') { if (!skipEl(root.parentNode)) doAttrs(root); return; } if (skipEl(root)) return; doAttrs(root); }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { if (n.nodeType === 1 && (SKIP[n.nodeName] || n.isContentEditable || n.hasAttribute('data-notr'))) { if (n.nodeName === 'TEXTAREA') doAttrs(n); return NodeFilter.FILTER_REJECT; } return NodeFilter.FILTER_ACCEPT; }
    });
    var n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { var tg = m.target; if (tg.nodeType === 1 && (tg.nodeName === 'TEXTAREA' ? !skipEl(tg.parentNode) : !skipEl(tg))) doAttrs(tg); }
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value']) });
  document.addEventListener('DOMContentLoaded', function () { walk(document.body); document.title = tr(document.title); });

  // Meldungen und Rückfragen
  ['alert', 'confirm', 'prompt'].forEach(function (fn) {
    var o = window[fn]; if (!o) return;
    window[fn] = function (msg, def) { return fn === 'prompt' ? o.call(window, tr(String(msg == null ? '' : msg)), def) : o.call(window, tr(String(msg == null ? '' : msg))); };
  });
})();
