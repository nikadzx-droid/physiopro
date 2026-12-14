// PhysioPro – Hintergrund festhalten, solange ein Fenster/Blatt offen ist (vor allem am Handy/iPhone).
// Das Fenster selbst darf scrollen, die Seite dahinter bleibt stehen.
(function () {
  var SEL = [
    '.modal-overlay.show', '[id$="-overlay"].show', '#quick-modal.show', '#ppw.show', '#dc-sheet.show', '#dc-range.show', '#pph.show',
    '#pta-pick.show', '#sigov', '#app .ov', '.ov'
  ].join(',');
  var MOB = '#ppc.show, #main-dropdown.show';
  var locked = false, y = 0, b = document.body, pend = false;

  function open() {
    try { if (document.querySelector(SEL)) return true; if (window.innerWidth <= 760 && document.querySelector(MOB)) return true; } catch (e) {}
    return false;
  }
  function lock() {
    if (locked) return; locked = true; y = window.scrollY || 0;
    b.style.position = 'fixed'; b.style.top = -y + 'px'; b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
  }
  function unlock() {
    if (!locked) return; locked = false;
    b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = '';
    window.scrollTo(0, y);
  }
  function check() { pend = false; if (open()) lock(); else unlock(); }
  new MutationObserver(function () { if (!pend) { pend = true; requestAnimationFrame(check); } })
    .observe(b, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

  var css = document.createElement('style');
  css.textContent = '.modal-overlay,[id$="-overlay"],#quick-modal,#ppw,#dc-sheet,#pph,#ppc,#pta-pick,#sigov,.ov,.dc-sh,.sheet,.modal{overscroll-behavior:contain}' +
    '.modal-overlay,[id$="-overlay"],#ppw,#dc-sheet,#pph,#sigov,.ov{-webkit-overflow-scrolling:touch}';
  document.head.appendChild(css);
})();
