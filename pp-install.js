// PhysioPro (Physio): „App installieren“ – zeigt, wie man die App auf dem Handy installiert
(function () {
  var bip = null;
  var TX = {
    de: { btn: 'App installieren', one: 'Ein Tipp – PhysioPro landet auf deinem Startbildschirm', ios: 'In 3 Schritten auf den Home-Bildschirm', pc: 'Als eigenes Programm auf diesem Gerät', done: 'PhysioPro ist installiert.', t: 'PhysioPro installieren',
      i: ['Unten in Safari auf „Teilen“ tippen', '„Zum Home-Bildschirm“ wählen', 'Oben rechts auf „Hinzufügen“ tippen'], a: ['Oben rechts auf ⋮ (Menü) tippen', '„App installieren“ bzw. „Zum Startbildschirm hinzufügen“ wählen', 'Mit „Installieren“ bestätigen'], ok: 'Verstanden', safari: 'Auf dem iPhone geht das nur in Safari. Bitte diese Seite in Safari öffnen.' },
    es: { btn: 'Instalar la app', one: 'Un toque – PhysioPro aparece en tu pantalla de inicio', ios: 'A la pantalla de inicio en 3 pasos', pc: 'Como programa propio en este dispositivo', done: 'PhysioPro está instalada.', t: 'Instalar PhysioPro',
      i: ['Toca «Compartir» abajo en Safari', 'Elige «Añadir a pantalla de inicio»', 'Toca «Añadir» arriba a la derecha'], a: ['Toca ⋮ (menú) arriba a la derecha', 'Elige «Instalar app» o «Añadir a pantalla de inicio»', 'Confirma con «Instalar»'], ok: 'Entendido', safari: 'En iPhone solo funciona en Safari. Abre esta página en Safari.' },
    en: { btn: 'Install app', one: 'One tap – PhysioPro lands on your home screen', ios: 'Add to your home screen in 3 steps', pc: 'As its own program on this device', done: 'PhysioPro is installed.', t: 'Install PhysioPro',
      i: ['Tap “Share” at the bottom of Safari', 'Choose “Add to Home Screen”', 'Tap “Add” at the top right'], a: ['Tap ⋮ (menu) at the top right', 'Choose “Install app” or “Add to Home screen”', 'Confirm with “Install”'], ok: 'Got it', safari: 'On iPhone this only works in Safari. Please open this page in Safari.' }
  };
  function T() { var l = 'de'; try { l = localStorage.getItem('physio_lang') || document.documentElement.lang || 'de'; } catch (e) {} return TX[l] || TX.de; }
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function ios() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); }
  function mobile() { return ios() || /android|mobile/i.test(navigator.userAgent); }
  var DL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>';

  var st = document.createElement('style');
  st.textContent = '.ppi-btn{position:relative;padding-right:52px!important}.ppi-x{position:absolute;right:10px;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;background:rgba(15,27,61,.07);display:flex;align-items:center;justify-content:center;color:#0F1B3D}.ppi-btn{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;margin:16px auto 0;padding:12px 14px;border-radius:18px;border:1.5px dashed #9DB6F2;background:#F3F7FF;color:#1F4FB0;font:inherit;text-align:left;cursor:pointer}' +
    '.ppi-btn>svg{flex:none;width:40px;height:40px;padding:9px;border-radius:12px;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;box-sizing:border-box}.ppi-btn b{display:block;font-weight:800;font-size:1rem}.ppi-btn small{display:block;color:#5B6B86;font-weight:600;font-size:.82rem;margin-top:1px}' +
    '[data-theme=dark] .ppi-btn{background:#18213A;border-color:#34477A;color:#AFC6FF}[data-theme=dark] .ppi-btn small{color:#A3AEC6}' +
    '#ppi-ov{position:fixed;inset:0;z-index:100000;background:rgba(11,25,55,.55);display:flex;align-items:flex-end;justify-content:center}@media(min-width:600px){#ppi-ov{align-items:center}}' +
    '#ppi-ov .ppi-sh{background:#fff;color:#142A45;width:100%;max-width:460px;border-radius:26px 26px 0 0;padding:24px 22px calc(22px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;gap:12px;text-align:center}@media(min-width:600px){#ppi-ov .ppi-sh{border-radius:26px}}' +
    '#ppi-ov img{width:76px;height:76px;border-radius:20px;margin:0 auto;box-shadow:0 8px 24px rgba(19,49,92,.25)}#ppi-ov h3{margin:0;font-size:1.3rem}#ppi-ov ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;text-align:left}' +
    '#ppi-ov li{display:flex;gap:12px;align-items:center;background:#F4F7FC;border-radius:14px;padding:12px 14px;font-weight:700;line-height:1.35}#ppi-ov li b{flex:none;width:28px;height:28px;border-radius:50%;background:#2652D9;color:#fff;display:flex;align-items:center;justify-content:center}' +
    '#ppi-ov .ppi-ok{min-height:50px;border:0;border-radius:16px;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;font:inherit;font-weight:800;font-size:1rem;cursor:pointer}#ppi-ov .ppi-n{background:#FFF4E5;color:#8A5A00;border-radius:12px;padding:10px 12px;font-weight:600;font-size:.9rem}' +
    '[data-theme=dark] #ppi-ov .ppi-sh{background:#18213A;color:#EAF0FF}[data-theme=dark] #ppi-ov li{background:#111A2E}';
  document.head.appendChild(st);

  function sheet() {
    var x = T(), o = document.createElement('div'); o.id = 'ppi-ov';
    var safari = !ios() || /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios|gsa/i.test(navigator.userAgent);
    var steps = ios() ? x.i : x.a;
    o.innerHTML = '<div class="ppi-sh" role="dialog" aria-modal="true"><img src="/icon-192.png" alt=""><h3>' + x.t + '</h3>' +
      (ios() && !safari ? '<p class="ppi-n">' + x.safari + '</p>' : '') +
      '<ol>' + steps.map(function (s, i) { return '<li><b>' + (i + 1) + '</b><span>' + s + '</span></li>'; }).join('') + '</ol><button type="button" class="ppi-ok">' + x.ok + '</button></div>';
    o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('.ppi-ok')) o.remove(); });
    document.body.appendChild(o);
  }
  function install() {
    sheet();
  }
  window.ppInstall = install;
  function btn(cls) {
    var x = T(), b = document.createElement('button'); b.type = 'button'; b.className = 'ppi-btn ' + (cls || '');
    b.innerHTML = DL + '<span><b>' + x.btn + '</b><small>' + x.ios + '</small></span><i class="ppi-x" role="button" aria-label="Schließen"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></i>';
    b.onclick = function (e) { if (e.target.closest('.ppi-x')) { e.stopPropagation(); try { localStorage.setItem('pp_inst_hide', '1'); } catch (x) {} b.remove(); return; } install(); }; return b;
  }
  function canShow() { return !standalone() && mobile(); }
  function paint() {
    // Login-/Startseite
    var card = document.querySelector('#sy-ov .sycard');
    var old = document.querySelector('#sy-ov .ppi-btn');
    if (old) old.remove();
    if (card && canShow() && localStorage.getItem('pp_inst_hide') !== '1') card.appendChild(btn('ppi-login'));
    // Menü „Mehr“
    var m = document.getElementById('nav-ppi'), anchor = document.getElementById('nav-empfang');
    if (anchor && canShow() && !m) {
      m = document.createElement('button'); m.type = 'button'; m.id = 'nav-ppi'; m.className = 'dropdown-item';
      m.innerHTML = DL.replace(/width="22" height="22"/, 'width="16" height="16"') + ' ' + T().btn;
      m.onclick = function () { try { closeDropdown(); } catch (e) {} install(); };
      anchor.parentNode.insertBefore(m, anchor);
    } else if (m && !canShow()) m.remove();
  }
    window.addEventListener('appinstalled', function () { bip = null; paint(); });
  new MutationObserver(function () { if (document.querySelector('#sy-ov .sycard') && !document.querySelector('#sy-ov .ppi-btn') && canShow()) paint(); }).observe(document.body, { childList: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
})();
