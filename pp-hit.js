// PhysioPro – zählt Seitenaufrufe (ohne Cookies, ohne IP, ohne Personenbezug)
(function () {
  try {
    if (navigator.webdriver || /bot|crawl|spider|preview/i.test(navigator.userAgent)) return;
    var path = location.pathname, p = path.indexOf('/app') === 0 ? 'app' : path.indexOf('/termin') === 0 ? 'termin' : path.indexOf('/beta') === 0 ? '' : 'start';
    if (!p) return;
    fetch('https://unqodusmfnioetpcexab.supabase.co/rest/v1/rpc/pp_hit', {
      method: 'POST', keepalive: true,
      headers: { apikey: 'sb_publishable_RFxVfL9WzzbMAZgmI15FZw_7rrAI1B8', 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: p })
    }).catch(function () {});
  } catch (e) {}
})();
