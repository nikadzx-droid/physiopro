// PhysioPro – Videoanruf direkt in der App (Physio- und Patienten-App)
// Der Anruf läuft in einem Fenster in der App. Nach dem Auflegen ist man sofort wieder in der App –
// statt auf der Seite von meet.ffmuc.net hängen zu bleiben.
(function () {
  'use strict';
  var HOST = 'meet.ffmuc.net', api = null, ov = null, loading = null;
  var de = !/^(es|en|tr|uk|ru|pl)/.test((document.documentElement.lang || navigator.language || 'de').toLowerCase());
  var L = de ? { back: 'Zurück zur App', end: 'Auflegen', load: 'Videoanruf wird geöffnet …', fail: 'Der Videoanruf konnte in der App nicht geladen werden. Er öffnet sich jetzt im Browser.' }
    : { back: 'Back to the app', end: 'Hang up', load: 'Opening video call …', fail: 'The call could not load inside the app. It will open in the browser.' };

  var css = document.createElement('style');
  css.textContent = [
    '#ppv{position:fixed;inset:0;z-index:2147483600;background:#0B1226;display:none;flex-direction:column}#ppv.show{display:flex}',
    '#ppv .ppv-hd{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;color:#fff;font:700 15px "Plus Jakarta Sans",system-ui,sans-serif}',
    '#ppv .ppv-hd b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ppv .ppv-b{height:44px;min-width:44px;padding:0 14px;border-radius:14px;border:0;background:rgba(255,255,255,.14);color:#fff;font:inherit;font-weight:800;display:inline-flex;align-items:center;gap:8px;cursor:pointer}',
    '#ppv .ppv-b.end{background:#E5484D}',
    '#ppv .ppv-st{flex:1;min-height:0;position:relative}#ppv .ppv-st iframe{position:absolute;inset:0;width:100%!important;height:100%!important;border:0}',
    '#ppv .ppv-ld{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#C9D3E3;font:600 15px "Plus Jakarta Sans",system-ui,sans-serif}',
    'html.ppv-on,html.ppv-on body{overflow:hidden!important}'
  ].join('\n');
  document.head.appendChild(css);

  function room(url) { var m = String(url || '').match(/meet\.ffmuc\.net\/([A-Za-z0-9\-_]+)/); return m ? m[1] : String(url || '').replace(/[^A-Za-z0-9\-_]/g, ''); }
  function loadApi() {
    if (window.JitsiMeetExternalAPI) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'https://' + HOST + '/external_api.js'; s.async = true;
      s.onload = function () { window.JitsiMeetExternalAPI ? res() : rej(); }; s.onerror = rej;
      setTimeout(rej, 12000);
      document.head.appendChild(s);
    });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function close() {
    try { if (api) api.dispose(); } catch (e) {}
    api = null;
    if (ov) { ov.classList.remove('show'); ov.querySelector('.ppv-st').innerHTML = ''; }
    document.documentElement.classList.remove('ppv-on');
  }
  window.ppVideoClose = close;
  window.ppVideo = function (url, title) {
    var r = room(url); if (!r) return;
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'ppv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Videoanruf');
      ov.innerHTML = '<div class="ppv-hd"><button type="button" class="ppv-b" data-v="back" aria-label="' + L.back + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button><b></b>' +
        '<button type="button" class="ppv-b end" data-v="end"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" transform="rotate(135 12 12)"/></svg>' + L.end + '</button></div><div class="ppv-st"></div>';
      ov.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; try { if (api && b.getAttribute('data-v') === 'end') api.executeCommand('hangup'); } catch (x) {} close(); });
      document.body.appendChild(ov);
    }
    ov.querySelector('b').textContent = title || 'Videoanruf';
    var st = ov.querySelector('.ppv-st'); st.innerHTML = '<div class="ppv-ld">' + L.load + '</div>';
    ov.classList.add('show'); document.documentElement.classList.add('ppv-on');
    loadApi().then(function () {
      st.innerHTML = '';
      api = new window.JitsiMeetExternalAPI(HOST, {
        roomName: r, parentNode: st, width: '100%', height: '100%',
        configOverwrite: { disableDeepLinking: true, prejoinPageEnabled: true, enableClosePage: false, disableInviteFunctions: true },
        interfaceConfigOverwrite: { MOBILE_APP_PROMO: false, SHOW_PROMOTIONAL_CLOSE_PAGE: false }
      });
      try { var f = st.querySelector('iframe'); if (f) f.setAttribute('allow', 'camera; microphone; display-capture; autoplay; clipboard-write; fullscreen'); } catch (e) {}
      api.on('readyToClose', close);
      api.on('videoConferenceLeft', function () { setTimeout(close, 300); });
    }).catch(function () {
      close(); alert(L.fail); window.open('https://' + HOST + '/' + r, '_blank', 'noopener');
    });
  };

  // Alle Links zu meet.ffmuc.net (Chat, Termine, Startseite) öffnen den Anruf in der App
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="meet.ffmuc.net/"]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    window.ppVideo(a.getAttribute('href'));
  }, true);

  // Aus einer Benachrichtigung („Annehmen“): ?video=… in der Adresse
  try {
    var q = new URLSearchParams(location.search).get('video');
    if (q) {
      history.replaceState(null, '', location.pathname + location.hash);
      var go = function () { window.ppVideo(q); };
      if (document.readyState === 'complete') setTimeout(go, 400); else window.addEventListener('load', function () { setTimeout(go, 400); });
    }
  } catch (e) {}
})();
