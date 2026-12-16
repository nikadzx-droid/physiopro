/* Kategorie-Auswahl als Chips statt Dropdown (Übungen + Übungsplan) */
(function () {
  var IDS = ['uebung-cat-filter', 'up-cat-filter'];
  var css = '.cat-chips{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px;margin:2px 0 4px;width:100%;flex-basis:100%;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity}'
    + '.cat-chips::-webkit-scrollbar{display:none}'
    + '.cat-chip{flex:0 0 auto;scroll-snap-align:start;border:1px solid var(--border,#dfe3ea);background:var(--white,#fff);color:var(--navy,#13315C);border-radius:999px;padding:7px 13px;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer;white-space:nowrap;min-height:36px;transition:background .15s,color .15s,border-color .15s}'
    + '.cat-chip:hover{border-color:var(--primary,#1e3a6e)}'
    + '.cat-chip.on{background:var(--navy,#13315C);border-color:var(--navy,#13315C);color:#fff}'
    + '.cat-chip:focus-visible{outline:2px solid var(--primary,#1e3a6e);outline-offset:2px}'
    + 'select.cat-hidden{display:none !important}'
    + 'html[data-theme="dark"] .cat-chip{background:var(--pd-card,#1E2438);border-color:var(--pd-line,#2D3348);color:var(--pd-text,#E8EAF0)}'
    + 'html[data-theme="dark"] .cat-chip.on{background:var(--pd-acc,#8DB0F0);border-color:var(--pd-acc,#8DB0F0);color:#0f1626}';
  var st = document.createElement('style'); st.id = 'cat-chips-css'; st.textContent = css; document.head.appendChild(st);

  function build(sel, box) {
    box.innerHTML = '';
    Array.prototype.forEach.call(sel.options, function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat-chip' + (o.value === sel.value ? ' on' : '');
      b.textContent = o.value === '' ? 'Alle' : o.text;
      b.setAttribute('aria-pressed', o.value === sel.value ? 'true' : 'false');
      b.onclick = function () {
        sel.value = o.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        mark(sel, box);
        b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      };
      box.appendChild(b);
    });
  }
  function mark(sel, box) {
    Array.prototype.forEach.call(box.children, function (b, i) {
      var on = sel.options[i] && sel.options[i].value === sel.value;
      b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function init(sel) {
    if (sel.dataset.chips) return; sel.dataset.chips = '1';
    var box = document.createElement('div');
    box.className = 'cat-chips'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Kategorie');
    sel.parentNode.insertBefore(box, sel.nextSibling);
    sel.classList.add('cat-hidden');
    build(sel, box);
    sel.addEventListener('change', function () { mark(sel, box); });
    new MutationObserver(function () { build(sel, box); }).observe(sel, { childList: true, subtree: true, characterData: true });
  }
  function run() { IDS.forEach(function (id) { var s = document.getElementById(id); if (s) init(s); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
