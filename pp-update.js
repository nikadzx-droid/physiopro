// PhysioPro – merkt, wenn eine neue Version online ist, und bietet das Aktualisieren an
(function () {
  var page = location.pathname.indexOf('/app') === 0 ? '/app/' : (location.pathname.indexOf('/beta') === 0 ? '/beta/' : '/');
  var base = null, shown = false;
  function sig(txt) { var m = txt.match(/\?v=\d+/g); return (m || []).join(',') + '|' + txt.length; }
  function check() {
    if (shown || document.hidden) return;
    fetch(page + '?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (txt) {
      if (!txt) return; var s = sig(txt);
      if (base === null) { base = s; return; }
      if (s !== base) show();
    }).catch(function () {});
  }
  function show() {
    shown = true;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'pp-upd';
    b.innerHTML = '✨ Neue Version verfügbar – <b>tippen zum Aktualisieren</b>';
    b.onclick = function () { location.reload(); };
    document.body.appendChild(b);
  }
  var css = document.createElement('style');
  css.textContent = '#pp-upd{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:99999;border:0;border-radius:999px;background:#22303A;color:#fff;font:inherit;font-size:.88rem;padding:10px 18px;box-shadow:0 8px 24px rgba(11,37,69,.35);cursor:pointer;max-width:calc(100% - 24px)}';
  document.head.appendChild(css);
  check(); setInterval(check, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
