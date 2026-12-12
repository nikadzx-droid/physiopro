// PhysioPro – Sprachumschaltung (Deutsch / Español / English)
// Übersetzt die Oberfläche zur Laufzeit. Gedruckte Dokumente (Rechnung, DSGVO, Vereinbarungen)
// und Patientendaten bleiben unverändert auf Deutsch.
(function () {
  var KEY = 'physio_lang', IDX = { es: 0, en: 1 };
  var lang = 'de';
  try { lang = localStorage.getItem(KEY) || 'de'; } catch (e) {}
  if (lang !== 'de' && !(lang in IDX)) lang = 'de';
  var SKIP = 'script,style,textarea,code,pre,[contenteditable="true"],[data-noi18n],#dsgvo-preview,#honorar-doc,#honorar-preview-content,#preise-preview,#rechnung-doc,#rechnung-preview-content,#terminbed-preview,#address-label-preview,#address-sender-preview';
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  var txtOrig = new WeakMap(), txtSet = new WeakMap(), attrOrig = new WeakMap();
  var PREF = Object.keys(window.PP_PREFIX || {});
  var MRE = new RegExp('\\b(' + Object.keys(window.PP_MONTHS || {}).join('|') + ')\\b', 'g');

  function tr(s) {
    if (lang === 'de' || !s) return null;
    var i = IDX[lang], core = s.trim();
    if (!core || !/[A-Za-zÄÖÜäöüß]/.test(core)) return null;
    var D = window.PP_DICT || {}, d = D[core], tail = '';
    if (!d) { var m = core.match(/^(.*?)(\s*[:*]\s*)$/); if (m && m[1]) { d = D[m[1]]; tail = m[2]; } }
    if (d) return s.replace(s.trim(), d[i] + tail);
    // Datumsangaben wie „Dezember 2026“ oder „7. – 13. Dezember 2026“
    if (core.length < 40 && window.PP_MONTHS && new RegExp(MRE.source).test(core)) return s.replace(MRE, function (x) { return window.PP_MONTHS[x][i]; });
    for (var k = 0; k < PREF.length; k++) {
      if (s.trim().indexOf(PREF[k]) === 0) return s.replace(PREF[k], window.PP_PREFIX[PREF[k]][i]);
    }
    return null;
  }
  window.ppT = function (s) { var r = tr(String(s)); return r == null ? s : r; };

  function skip(el) { return !el || (el.closest && el.closest(SKIP)); }
  function doText(n) {
    if (skip(n.parentElement)) return;
    var cur = n.data;
    if (!txtOrig.has(n) || txtSet.get(n) !== cur) txtOrig.set(n, cur);
    var o = txtOrig.get(n), t = tr(o), v = t == null ? o : t;
    if (v !== cur) { txtSet.set(n, v); n.data = v; } else txtSet.set(n, cur);
  }
  function doAttrs(el) {
    if (skip(el)) return;
    var store = attrOrig.get(el) || {};
    for (var a = 0; a < ATTRS.length; a++) {
      var name = ATTRS[a];
      if (!el.hasAttribute(name)) continue;
      var cur = el.getAttribute(name), rec = store[name];
      if (!rec || rec.set !== cur) rec = store[name] = { orig: cur };
      var t = tr(rec.orig), v = t == null ? rec.orig : t;
      rec.set = v;
      if (v !== cur) el.setAttribute(name, v);
    }
    attrOrig.set(el, store);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }

  var busy = false;
  var mo = new MutationObserver(function (list) {
    if (busy) return; busy = true;
    try {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes') doAttrs(r.target);
        else for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
      }
    } finally { busy = false; }
  });

  // Meldungen (alert / confirm / prompt) übersetzen
  ['alert', 'confirm', 'prompt'].forEach(function (fn) {
    var orig = window[fn];
    if (!orig) return;
    window[fn] = function (msg) { var a = [].slice.call(arguments); if (typeof msg === 'string') a[0] = window.ppT(msg); return orig.apply(window, a); };
  });

  function setLang(l) {
    lang = (l === 'es' || l === 'en') ? l : 'de';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.documentElement.lang = lang;
    busy = true; try { walk(document.body); } finally { busy = false; }
    var sel = document.getElementById('lang-select'); if (sel) sel.value = lang;
  }
  window.ppSetLang = setLang;

  function init() {
    document.documentElement.lang = lang;
    var sel = document.getElementById('lang-select');
    if (sel) { sel.value = lang; sel.addEventListener('change', function () { setLang(sel.value); }); }
    if (lang !== 'de') { busy = true; try { walk(document.body); } finally { busy = false; } }
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
