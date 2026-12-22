/* PhysioPro – gemeinsame Fenster im Stil der App:
   ppDialog({title,text,html,ok,cancel,link}) → Promise 'ok' | 'cancel' | 'link'
   ppPick(anker, {title,value,options:[{v,label,color}]}) → Promise Wert | null
   Handy: Auswahl von unten · Tablet/PC: Auswahl direkt am Feld */
(function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var css = document.createElement('style'); css.id = 'ppu-css';
  css.textContent =
    '.ppu-ov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;background:rgba(15,23,42,.45);opacity:0;transition:opacity .18s;font-family:inherit}.ppu-ov.show{opacity:1}' +
    '.ppu-dlg{width:min(420px,100%);max-height:100%;overflow:auto;box-sizing:border-box;background:var(--white,#fff);color:var(--text,#1f2a44);border-radius:24px;padding:26px 22px 20px;box-shadow:0 28px 70px rgba(15,35,90,.3);text-align:center;transform:translateY(14px) scale(.98);transition:transform .2s}.ppu-ov.show .ppu-dlg{transform:none}' +
    '.ppu-ic{width:62px;height:62px;border-radius:20px;margin:0 auto 14px;display:grid;place-items:center;background:var(--primary-faint,#EEF3FF);color:var(--primary,#2F66F0)}.ppu-ic svg{width:32px;height:32px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.ppu-dlg h2{margin:0 0 8px;font-size:1.25rem;font-weight:800;line-height:1.25;color:var(--navy,#16223B)}.ppu-dlg p{margin:0;font-size:.95rem;line-height:1.5;color:var(--muted,#5B6578)}' +
    '.ppu-cmp{margin:16px 0 0;border:1px solid var(--border,#E3E9F5);border-radius:16px;overflow:hidden;text-align:left;font-size:.88rem}.ppu-cmp div{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:8px;padding:9px 12px;border-top:1px solid var(--border,#E3E9F5)}.ppu-cmp div:first-child{border-top:0;background:var(--primary-faint,#EEF3FF);font-weight:800;font-size:.78rem;color:var(--navy,#16223B)}.ppu-cmp span+span{text-align:right;font-variant-numeric:tabular-nums}' +
    '.ppu-bt{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}.ppu-bt button{min-height:50px;border-radius:15px;font:inherit;font-weight:800;font-size:.98rem;cursor:pointer;padding:10px 12px}.ppu-no{border:1.5px solid var(--border-strong,#C9D3E6);background:var(--white,#fff);color:var(--navy,#16223B)}.ppu-no:hover{background:var(--primary-faint,#EEF3FF)}.ppu-ok{border:0;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;box-shadow:0 10px 22px rgba(47,102,240,.3)}.ppu-ok:hover{filter:brightness(1.05)}' +
    '.ppu-bt.one{grid-template-columns:1fr}.ppu-dlg p{white-space:pre-line;overflow-wrap:anywhere}.ppu-dlg p.big{font-size:1.02rem;font-weight:600;color:var(--navy,#16223B)}.ppu-dlg.del .ppu-ic{background:#FDECEC;color:#C62F3B}.ppu-dlg.del .ppu-ok{background:#C62F3B;box-shadow:0 10px 22px rgba(198,47,59,.25)}[data-theme="dark"] .ppu-dlg.del .ppu-ic{background:#44232B;color:#FF9AA2}.ppu-in{width:100%;box-sizing:border-box;margin-top:14px;border:1.5px solid var(--border-strong,#C9D3E6);border-radius:14px;padding:10px 12px;font:inherit;color:inherit;background:var(--white,#fff)}' +
    '.ppu-ln{border:0;background:none;font:inherit;font-size:.85rem;font-weight:700;color:var(--muted,#5B6578);text-decoration:underline;text-underline-offset:3px;cursor:pointer;margin-top:10px;min-height:40px;padding:6px 10px}' +
    '.ppu-ov button:focus-visible{outline:3px solid rgba(47,102,240,.45);outline-offset:2px}' +
    '.ppu-pk{align-items:flex-end;padding:0}.ppu-sh{width:100%;max-width:560px;max-height:80vh;box-sizing:border-box;display:flex;flex-direction:column;background:var(--white,#fff);color:var(--text,#1f2a44);border-radius:24px 24px 0 0;padding:16px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -14px 50px rgba(15,35,90,.25);transform:translateY(30px);transition:transform .2s}.ppu-ov.show .ppu-sh{transform:none}' +
    '.ppu-hd{display:flex;align-items:center;justify-content:space-between;padding:0 4px 8px 10px;flex:none}.ppu-hd b{font-size:1.08rem;font-weight:800;color:var(--navy,#16223B)}.ppu-hd button{width:42px;height:42px;border:0;border-radius:12px;background:none;color:var(--muted,#5B6578);display:grid;place-items:center;cursor:pointer}.ppu-hd svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}' +
    '.ppu-ls{overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:2px;min-height:0;padding:3px}' +
    '.ppu-op{display:flex;align-items:center;gap:12px;width:100%;flex:none;min-height:50px;box-sizing:border-box;border:0;background:none;border-radius:14px;padding:8px 12px;font:inherit;font-size:1rem;font-weight:600;text-align:left;color:inherit;cursor:pointer}.ppu-op:hover{background:var(--primary-faint,#EEF3FF)}.ppu-op i{width:12px;height:12px;border-radius:4px;flex:none}.ppu-op span{flex:1;min-width:0;overflow-wrap:anywhere}.ppu-op svg{display:none;width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.ppu-op.on{background:var(--primary-faint,#EEF3FF);color:var(--primary,#2F66F0);font-weight:800}.ppu-op.on svg{display:block}' +
    '@media(min-width:761px){.ppu-pk{background:transparent}.ppu-sh{position:fixed;max-width:none;border-radius:18px;padding:6px;border:1px solid var(--border,#E3E9F5);box-shadow:0 20px 50px rgba(15,35,90,.22);transform:translateY(-6px)}.ppu-hd{display:none}.ppu-op{min-height:44px;font-size:.95rem;border-radius:12px}}' +
    '@media(prefers-reduced-motion:reduce){.ppu-ov,.ppu-dlg,.ppu-sh{transition:none}}';
  document.head.appendChild(css);

  // Texte in der Sprache der App; {0},{1} … werden erst nach dem Übersetzen eingesetzt (Namen bleiben unverändert)
  function tr(s, args) {
    s = String(s == null ? '' : s); try { if (window.ppLang) s = ppLang.t(s); } catch (e) {}
    return args ? s.replace(/\{(\d)\}/g, function (m, i) { return args[i] == null ? m : args[i]; }) : s;
  }

  function mount(ov, onEsc) {
    var back = document.activeElement;
    // Wer direkt nach einer Meldung ein Feld fokussiert, bekommt den Fokus nach dem Schließen dorthin
    setTimeout(function () { var a = document.activeElement; if (ov.isConnected && a && !ov.contains(a)) { back = a; var k = ov.querySelector('.ppu-in,.ppu-ok,.ppu-op'); if (k && a !== document.body) k.focus({ preventScroll: true }); } }, 0);
    // Escape schließt nur dieses Fenster, nicht das darunter
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onEsc(); return; }
      if (e.target.nodeName === 'TEXTAREA' && e.key !== 'Tab' || e.key !== 'Tab' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var f = [].slice.call(ov.querySelectorAll('button,textarea')).filter(function (b) { return b.offsetParent !== null || b.getClientRects().length; }); if (!f.length) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var d = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 1, i = f.indexOf(document.activeElement);
      f[(i + d + f.length) % f.length].focus();
    }
    window.addEventListener('keydown', key, true);
    document.body.appendChild(ov); void ov.offsetWidth; ov.classList.add('show');
    return function () {
      window.removeEventListener('keydown', key, true); ov.classList.remove('show'); ov.style.pointerEvents = 'none';
      setTimeout(function () { ov.remove(); }, 190);
      try { if (back && back.isConnected) back.focus({ preventScroll: true }); } catch (e) {}
    };
  }

  var ICONS = {
    cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 11a3.8 3.8 0 0 1-.5 7.5z"/><path d="M12 11.5v5M9.8 14.4L12 16.6l2.2-2.2"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.5"/>',
    del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    ask: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.01"/>'
  };
  window.ppDialog = function (o) {
    return new Promise(function (res) {
      var ov = document.createElement('div'); ov.className = 'ppu-ov'; ov.setAttribute('data-notr', '1');
      var T = function (s) { return esc(tr(s, o.args)); }, one = o.cancel === false;
      ov.innerHTML = '<div class="ppu-dlg' + (o.del ? ' del' : '') + '" role="alertdialog" aria-modal="true" aria-label="' + T(o.title || o.text) + '"><div class="ppu-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[o.icon] || ICONS.ask) + '</svg></div>' + (o.title ? '<h2>' + T(o.title) + '</h2>' : '') + (o.text ? '<p' + (o.title ? '' : ' class="big"') + '>' + T(o.text) + '</p>' : '') + (o.html || '') +
        (o.input != null ? '<textarea class="ppu-in" rows="3" aria-label="' + T(o.title) + '">' + esc(o.input) + '</textarea>' : '') +
        '<div class="ppu-bt' + (one ? ' one' : '') + '">' + (one ? '' : '<button type="button" class="ppu-no" data-r="cancel">' + T(o.cancel || 'Abbrechen') + '</button>') + '<button type="button" class="ppu-ok" data-r="ok">' + T(o.ok || 'Okay') + '</button></div>' +
        (o.link ? '<button type="button" class="ppu-ln" data-r="link">' + T(o.link) + '</button>' : '') + '</div>';
      var done = function (r) { var inp = ov.querySelector('.ppu-in'); un(); res(inp && r === 'ok' ? { value: inp.value.trim() } : r); }, un = mount(ov, function () { done('cancel'); });
      ov.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) done(b.getAttribute('data-r')); });
      ov.querySelector(o.del ? '.ppu-no' : '.ppu-ok').focus({ preventScroll: true });
    });
  };
  // Text „Überschrift\n\nErklärung“
  function parts(t) { t = String(t == null ? '' : t); var i = t.indexOf('\n\n'); return i < 0 ? [t, ''] : [t.slice(0, i), t.slice(i + 2)]; }
  // Rückfrage statt confirm(): Promise true/false
  window.ppAsk = function (text, o) {
    o = o || {}; var p = parts(text);
    return ppDialog({ title: p[0], text: p[1], args: o.args, del: o.del, icon: o.icon || (o.del ? 'del' : 'ask'), ok: o.ok || (o.del ? 'Löschen' : 'Okay'), cancel: o.cancel }).then(function (r) { return r === 'ok'; });
  };
  // Meldungen statt alert(): gleiches Aussehen, blockiert die Seite nicht
  window.alert = function (msg, args) {
    var m = tr(msg, args), good = /^✓|✓\s*$|gespeichert!|erfolgreich|hinzugefügt!|kopiert|erstellt!|Danke!/i.test(String(msg)), p = parts(m.replace(/^✓\s*|\s*✓\s*$/g, ''));
    ppDialog({ title: p[1] ? p[0] : '', text: p[1] || p[0], icon: good ? 'ok' : 'ask', cancel: false });
  };

  window.ppPick = function (anchor, o) {
    return new Promise(function (res) {
      var ov = document.createElement('div'); ov.className = 'ppu-ov ppu-pk';
      ov.innerHTML = '<div class="ppu-sh" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '"><div class="ppu-hd"><b>' + esc(o.title) + '</b><button type="button" data-c="1" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="ppu-ls">' +
        o.options.map(function (x, i) { var on = String(x.v) === String(o.value); return '<button type="button" class="ppu-op' + (on ? ' on' : '') + '" data-i="' + i + '" aria-pressed="' + on + '">' + (x.color ? '<i style="background:' + esc(x.color) + '"></i>' : '') + '<span>' + esc(x.label) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>'; }).join('') + '</div></div>';
      var done = function (r) { un(); res(r); }, un = mount(ov, function () { done(null); });
      var sh = ov.querySelector('.ppu-sh'), ls = ov.querySelector('.ppu-ls');
      if (window.innerWidth > 760) {
        var r = anchor.getBoundingClientRect(), vh = window.innerHeight, w = Math.max(r.width, 210), below = vh - r.bottom - 18, above = r.top - 18;
        var need = Math.min(sh.scrollHeight + 4, 380), up = below < need && above > below;
        sh.style.width = w + 'px'; sh.style.left = Math.max(10, Math.min(r.left, window.innerWidth - w - 10)) + 'px'; sh.style.maxHeight = Math.min(380, up ? above : below) + 'px';
        if (up) sh.style.bottom = (vh - r.top + 6) + 'px'; else sh.style.top = (r.bottom + 6) + 'px';
      }
      ov.addEventListener('click', function (e) {
        if (e.target === ov || e.target.closest('[data-c]')) { done(null); return; }
        var b = e.target.closest('.ppu-op'); if (b) done(o.options[+b.getAttribute('data-i')].v);
      });
      var cur = ls.querySelector('.on'); if (cur) ls.scrollTop = cur.offsetTop - ls.offsetTop - ls.clientHeight / 2 + 24;
      (cur || ls.querySelector('.ppu-op')).focus({ preventScroll: true });
    });
  };
})();
