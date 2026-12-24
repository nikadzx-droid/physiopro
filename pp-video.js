// PhysioPro – Videoanruf direkt in der App (Physio- und Patienten-App)
// Der Anruf läuft in einem Fenster in der App. Nach dem Auflegen ist man sofort wieder in der App –
// statt auf der Seite von meet.ffmuc.net hängen zu bleiben.
(function () {
  'use strict';
  var HOST = 'meet.ffmuc.net', api = null, ov = null, loading = null;
  var TX = {
    de: ['Zurück zur App', 'Auflegen', 'Videoanruf wird geöffnet …', 'Der Videoanruf konnte in der App nicht geladen werden. Er öffnet sich jetzt im Browser.'],
    en: ['Back to the app', 'Hang up', 'Opening video call …', 'The call could not load inside the app. It will open in the browser.'],
    es: ['Volver a la app', 'Colgar', 'Abriendo la videollamada …', 'La videollamada no se pudo cargar en la app. Ahora se abre en el navegador.'],
    fr: ['Retour à l’app', 'Raccrocher', 'Ouverture de l’appel vidéo …', 'L’appel vidéo n’a pas pu se charger dans l’app. Il s’ouvre dans le navigateur.'],
    it: ['Torna all’app', 'Riaggancia', 'Apertura della videochiamata …', 'La videochiamata non si è caricata nell’app. Ora si apre nel browser.'],
    tr: ['Uygulamaya dön', 'Kapat', 'Görüntülü arama açılıyor …', 'Görüntülü arama uygulamada açılamadı. Şimdi tarayıcıda açılıyor.'],
    uk: ['Назад до застосунку', 'Завершити', 'Відеодзвінок відкривається …', 'Відеодзвінок не завантажився в застосунку. Він відкриється в браузері.'],
    ru: ['Назад в приложение', 'Завершить', 'Видеозвонок открывается …', 'Видеозвонок не загрузился в приложении. Он откроется в браузере.'],
    pl: ['Wróć do aplikacji', 'Rozłącz', 'Otwieranie rozmowy wideo …', 'Nie udało się wczytać rozmowy w aplikacji. Otworzy się w przeglądarce.'],
    ka: ['აპში დაბრუნება', 'გათიშვა', 'ვიდეოზარი იხსნება …', 'ვიდეოზარი აპში ვერ ჩაიტვირთა. ახლა ბრაუზერში გაიხსნება.'],
    ar: ['العودة إلى التطبيق', 'إنهاء المكالمة', 'جارٍ فتح مكالمة الفيديو …', 'تعذّر تحميل مكالمة الفيديو داخل التطبيق. ستُفتح الآن في المتصفح.']
  };
  // Sprache erst beim Benutzen lesen: Die Patienten-App setzt sie nach dem Laden
  var L = { get back() { return tx(0); }, get end() { return tx(1); }, get load() { return tx(2); }, get fail() { return tx(3); } };
  function tx(i) { var l = (document.documentElement.lang || 'de').toLowerCase().slice(0, 2); return (TX[l] || TX.en)[i]; }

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
  // Videoanruf gibt es nur für Termine der Leistung „Videoanruf“ – nie für Krankengymnastik, Massage usw.
  window.ppIsVideo = function (t) { return !!t && /video|online/i.test(String(t.art || '')) && t.status !== 'abgesagt'; };
  window.ppVideoClose = close;
  // Der Videodienst erlaubt keine Einbettung mehr (Fenster in der App blieb leer).
  // Darum öffnet der Anruf direkt in einem neuen Tab – ohne Vorschaltseite („Join meeting“).
  function callUrl(r) { return 'https://' + HOST + '/' + r + '#config.prejoinConfig.enabled=false&config.prejoinPageEnabled=false&config.disableDeepLinking=true'; }
  window.ppVideo = function (url, title, sameTab) {
    var r = room(url); if (!r) return;
    var u = callUrl(r);
    if (sameTab) { location.href = u; return; }
    var w = null; try { w = window.open(u, '_blank'); } catch (e) {}
    if (w) { try { w.opener = null; } catch (e) {} } else location.href = u;
  };

  // Alle Links zu meet.ffmuc.net (Chat, Termine, Startseite) öffnen den Anruf in der App
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="meet.ffmuc.net/"]');
    if (!a) return;
    e.preventDefault();
    window.ppVideo(a.getAttribute('href'));
  }, true);

  // Aus einer Benachrichtigung („Annehmen“): ?video=… in der Adresse
  try {
    var q = new URLSearchParams(location.search).get('video');
    if (q) {
      history.replaceState(null, '', location.pathname + location.hash);
      var go = function () { window.ppVideo(q, '', true); };
      if (document.readyState === 'complete') setTimeout(go, 400); else window.addEventListener('load', function () { setTimeout(go, 400); });
    }
  } catch (e) {}
})();
