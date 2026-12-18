// PhysioPro – einheitliche X-Knöpfe (Schließen / Entfernen)
// Das Zeichen „×“/„✕“ sitzt je nach Schrift nicht in der Mitte des Knopfs.
// Jeder Knopf, der nur ein solches Zeichen enthält, bekommt stattdessen ein gezeichnetes, mittig sitzendes X.
(function () {
  'use strict';
  var CH = /^[×✕✖✗xX]$/;
  var SVG = '<svg class="ppx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var css = document.createElement('style');
  css.textContent = '.ppx{display:inline-flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;text-align:center!important;vertical-align:middle;flex-shrink:0}' +
    '.ppx .ppx-i{width:1em;height:1em;min-width:12px;min-height:12px;max-width:18px;max-height:18px;display:block;margin:0 auto;pointer-events:none}' +
    '.btn-xs.ppx,.btn-sm.ppx{min-width:30px;min-height:30px;padding:0 8px!important}';
  document.head.appendChild(css);

  function fix(root) {
    var els = (root || document).querySelectorAll('button, a.btn, [role="button"], .modal-close, .close, [data-x="close"], [aria-label="Schließen"], [aria-label="Entfernen"]');
    for (var i = 0; i < els.length; i++) {
      var b = els[i];
      if (b.__ppx || b.children.length) continue;
      var t = (b.textContent || '').trim();
      if (!CH.test(t)) continue;
      if ((t === 'x' || t === 'X') && !/schlie|entfern|lösch|close|remove|delete/i.test((b.getAttribute('aria-label') || '') + (b.getAttribute('title') || '') + (b.getAttribute('onclick') || ''))) continue;
      b.__ppx = 1;
      if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', /delete|lösch|remove|entfern/i.test(b.getAttribute('onclick') || '') ? 'Entfernen' : 'Schließen');
      b.classList.add('ppx');
      b.innerHTML = SVG;
    }
  }
  var pend = false;
  function later() { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; fix(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { fix(); }); else fix();
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
})();
