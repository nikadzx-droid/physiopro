/* Kategorie-Auswahl: Knopf + eigenes Auswahlfenster (Raster, alles auf einen Blick) statt Android-Dropdown */
(function () {
  var IDS = ['uebung-cat-filter', 'up-cat-filter'];
  var css = ''
    + '.cat-trig{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:8px 14px;border:1px solid var(--border,#dfe3ea);background:var(--white,#fff);color:var(--navy,#1B2230);border-radius:12px;font:inherit;font-size:.88rem;font-weight:700;cursor:pointer;white-space:nowrap;max-width:100%}'
    + '.cat-trig .l{color:var(--muted,#64748b);font-weight:600}'
    + '.cat-trig .v{overflow:hidden;text-overflow:ellipsis}'
    + '.cat-trig svg{flex:0 0 auto;color:var(--muted,#64748b)}'
    + '.cat-trig.act{background:var(--navy,#1B2230);border-color:var(--navy,#1B2230);color:#fff}.cat-trig.act .l,.cat-trig.act svg{color:#D6E0E5}'
    + 'html.cat-lock,html.cat-lock body{overflow:hidden !important;overscroll-behavior:none}'
    + 'select.cat-hidden{display:none !important}'
    + '.cat-ov{position:fixed;inset:0;overscroll-behavior:contain;touch-action:none;background:rgba(10,20,40,.45);z-index:100000;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .18s}'
    + '.cat-ov.show{opacity:1}'
    + '.cat-sh{background:var(--white,#fff);width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:10px 16px calc(18px + env(safe-area-inset-bottom));transform:translateY(30px);transition:transform .2s;max-height:85vh;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}'
    + '.cat-ov.show .cat-sh{transform:none}'
    + '@media(min-width:761px){.cat-ov{align-items:center}.cat-sh{border-radius:20px}}'
    + '.cat-grab{width:40px;height:4px;border-radius:4px;background:#d5dbe5;margin:2px auto 12px}'
    + '.cat-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}'
    + '.cat-hd b{font-size:1.05rem;color:var(--navy,#1B2230)}'
    + '.cat-x{border:0;background:none;color:var(--muted,#64748b);font:inherit;font-weight:700;font-size:.9rem;padding:8px;cursor:pointer}'
    + '.cat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}'
    + '.cat-opt{min-height:50px;padding:10px 12px;border:1px solid var(--border,#dfe3ea);background:var(--white,#fff);color:var(--navy,#1B2230);border-radius:14px;font:inherit;font-size:.86rem;font-weight:700;text-align:left;cursor:pointer;line-height:1.2}'
    + '.cat-opt.all{grid-column:1/-1}'
    + '.cat-opt.on{background:var(--navy,#1B2230);border-color:var(--navy,#1B2230);color:#fff}'
    + '.cat-opt:focus-visible,.cat-trig:focus-visible{outline:2px solid var(--primary,#1e3a6e);outline-offset:2px}'
    + 'html[data-theme="dark"] .cat-trig,html[data-theme="dark"] .cat-opt{background:var(--pd-card,#1E2438);border-color:var(--pd-line,#2D3348);color:var(--pd-text,#E8EAF0)}'
    + 'html[data-theme="dark"] .cat-sh{background:#161b2b}html[data-theme="dark"] .cat-hd b{color:#E8EAF0}'
    + 'html[data-theme="dark"] .cat-trig.act,html[data-theme="dark"] .cat-opt.on{background:var(--pd-acc,#3F6FE8);border-color:var(--pd-acc,#3F6FE8);color:#0f1626}';
  var st = document.createElement('style'); st.id = 'cat-chips-css'; st.textContent = css; document.head.appendChild(st);

  var CARET = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function label(sel) { var o = sel.options[sel.selectedIndex]; return (!o || o.value === '') ? 'Alle' : o.text; }

  function paint(sel, btn) {
    btn.innerHTML = '<span class="l">Kategorie:</span><span class="v">' + esc(label(sel)) + '</span>' + CARET;
    btn.classList.toggle('act', sel.value !== '');
  }

  var sy = 0;
  function lock() { sy = window.scrollY; var b = document.body.style; document.documentElement.classList.add('cat-lock'); b.position = 'fixed'; b.top = (-sy) + 'px'; b.left = '0'; b.right = '0'; }
  function unlock() { var b = document.body.style; document.documentElement.classList.remove('cat-lock'); b.position = ''; b.top = ''; b.left = ''; b.right = ''; window.scrollTo(0, sy); }

  function open(sel, btn) {
    var ov = document.createElement('div'); ov.className = 'cat-ov';
    var h = '<div class="cat-sh" role="dialog" aria-modal="true" aria-label="Kategorie wählen"><div class="cat-grab"></div>'
      + '<div class="cat-hd"><b>Kategorie</b><button type="button" class="cat-x">Schließen</button></div><div class="cat-grid">';
    Array.prototype.forEach.call(sel.options, function (o, i) {
      h += '<button type="button" data-i="' + i + '" class="cat-opt' + (o.value === '' ? ' all' : '') + (o.value === sel.value ? ' on' : '') + '">'
        + esc(o.value === '' ? 'Alle Kategorien' : o.text) + '</button>';
    });
    ov.innerHTML = h + '</div></div>';
    function close() { unlock(); ov.classList.remove('show'); document.removeEventListener('keydown', key); setTimeout(function () { ov.remove(); }, 180); btn.focus(); }
    function key(e) { if (e.key === 'Escape') close(); }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.cat-x')) return close();
      var b = e.target.closest('.cat-opt'); if (!b) return;
      sel.selectedIndex = +b.dataset.i;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      close();
    });
    document.addEventListener('keydown', key);
    lock();
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('show'); });
  }

  function init(sel) {
    if (sel.dataset.chips) return; sel.dataset.chips = '1';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'cat-trig'; btn.setAttribute('aria-haspopup', 'dialog');
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    sel.classList.add('cat-hidden');
    paint(sel, btn);
    btn.onclick = function () { open(sel, btn); };
    sel.addEventListener('change', function () { paint(sel, btn); });
  }
  function run() { IDS.forEach(function (id) { var s = document.getElementById(id); if (s) init(s); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
