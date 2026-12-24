// PhysioPro – gemeinsame Bausteine für die Anmeldung: Passwort-Link aus der E-Mail, Google/Apple, Angaben nach der ersten Anmeldung
(function () {
  'use strict';
  var URL0 = 'https://unqodusmfnioetpcexab.supabase.co', KEY = 'sb_publishable_RFxVfL9WzzbMAZgmI15FZw_7rrAI1B8';
  var T = {
    fr: { or: "ou", google: "Continuer avec Google", apple: "Continuer avec Apple", same: "C’est ton mot de passe actuel. Choisis-en un nouveau.", old: "Ce lien a expiré ou a déjà été utilisé. Touche « Mot de passe oublié ? » pour en recevoir un nouveau.", finT: "Presque fini", finS: "Encore quelques informations et c’est parti.", go: "Continuer", wait: "Un instant …", wrong: "E-mail ou mot de passe incorrect. Réessaie ou touche « Mot de passe oublié ? ».", oErr: "Ça n’a pas marché. Réessaie ou utilise ton e-mail." },
    it: { or: "o", google: "Continua con Google", apple: "Continua con Apple", same: "Questa è la tua password attuale. Scegline una nuova.", old: "Questo link è scaduto o è già stato usato. Tocca «Password dimenticata?» per riceverne uno nuovo.", finT: "Quasi finito", finS: "Ancora qualche dato e si parte.", go: "Continua", wait: "Un momento …", wrong: "E-mail o password non corretti. Riprova o tocca «Password dimenticata?».", oErr: "Non ha funzionato. Riprova o usa la tua e-mail." },
    ar: { or: "أو", google: "المتابعة باستخدام Google", apple: "المتابعة باستخدام Apple", same: "هذه كلمة مرورك الحالية. اختر كلمة جديدة.", old: "انتهت صلاحية هذا الرابط أو استُخدم من قبل. المس «هل نسيت كلمة المرور؟» للحصول على رابط جديد.", finT: "أوشكنا على الانتهاء", finS: "بضع معلومات أخرى ثم نبدأ.", go: "متابعة", wait: "لحظة …", wrong: "البريد الإلكتروني أو كلمة المرور غير صحيحة. حاول مرة أخرى أو المس «هل نسيت كلمة المرور؟».", oErr: "لم ينجح ذلك. حاول مرة أخرى أو استخدم بريدك الإلكتروني." },
    de: { or: 'oder', google: 'Mit Google fortfahren', apple: 'Mit Apple fortfahren', same: 'Das ist dein bisheriges Passwort. Bitte wähle ein neues.', old: 'Dieser Link ist abgelaufen oder wurde schon benutzt. Tippe auf „Passwort vergessen?“ für einen neuen.', finT: 'Fast fertig', finS: 'Noch ein paar Angaben, dann geht es los.', go: 'Weiter', wait: 'Einen Moment …', wrong: 'E-Mail oder Passwort stimmt nicht. Versuch es noch einmal oder tippe auf „Passwort vergessen?“.', oErr: 'Das hat nicht geklappt. Bitte versuche es erneut oder nutze deine E-Mail.' },
    en: { or: 'or', google: 'Continue with Google', apple: 'Continue with Apple', same: 'That is your current password. Please choose a new one.', old: 'This link has expired or was already used. Tap “Forgot password?” to get a new one.', finT: 'Almost done', finS: 'Just a few details and you are ready.', go: 'Continue', wait: 'One moment …', wrong: 'Email or password is incorrect. Try again or tap “Forgot password?”.', oErr: 'That did not work. Please try again or use your email.' },
    es: { or: 'o', google: 'Continuar con Google', apple: 'Continuar con Apple', same: 'Esa es tu contraseña actual. Elige una nueva.', old: 'Este enlace ha caducado o ya se usó. Pulsa «¿Olvidaste la contraseña?» para recibir otro.', finT: 'Casi listo', finS: 'Solo faltan unos datos.', go: 'Continuar', wait: 'Un momento …', wrong: 'El correo o la contraseña no son correctos. Inténtalo otra vez o pulsa «¿Olvidaste la contraseña?».', oErr: 'No ha funcionado. Inténtalo otra vez o usa tu correo.' },
    tr: { or: 'veya', google: 'Google ile devam et', apple: 'Apple ile devam et', same: 'Bu zaten mevcut şifren. Lütfen yeni bir şifre seç.', old: 'Bu bağlantının süresi dolmuş veya bağlantı daha önce kullanılmış. Yenisi için şifremi unuttum bağlantısına dokun.', finT: 'Neredeyse bitti', finS: 'Birkaç bilgi daha, sonra hazırsın.', go: 'Devam', wait: 'Bir dakika …', wrong: 'E-posta veya şifre yanlış. Tekrar dene ya da yeni bir şifre iste.', oErr: 'Olmadı. Lütfen tekrar dene veya e-postanı kullan.' },
    uk: { or: 'або', google: 'Продовжити з Google', apple: 'Продовжити з Apple', same: 'Це твій поточний пароль. Обери новий.', old: 'Посилання застаріло або вже використане. Запроси нове через відновлення пароля.', finT: 'Майже готово', finS: 'Ще кілька даних – і можна починати.', go: 'Далі', wait: 'Хвилинку …', wrong: 'Неправильна пошта або пароль. Спробуй ще раз або віднови пароль.', oErr: 'Не вдалося. Спробуй ще раз або скористайся поштою.' },
    ru: { or: 'или', google: 'Продолжить с Google', apple: 'Продолжить с Apple', same: 'Это твой текущий пароль. Выбери новый.', old: 'Ссылка устарела или уже использована. Запроси новую через восстановление пароля.', finT: 'Почти готово', finS: 'Ещё несколько данных – и можно начинать.', go: 'Далее', wait: 'Минутку …', wrong: 'Неверная почта или пароль. Попробуй ещё раз или восстанови пароль.', oErr: 'Не получилось. Попробуй ещё раз или используй почту.' },
    pl: { or: 'lub', google: 'Kontynuuj z Google', apple: 'Kontynuuj z Apple', same: 'To jest twoje obecne hasło. Wybierz nowe.', old: 'Ten link wygasł lub został już użyty. Poproś o nowy przez odzyskiwanie hasła.', finT: 'Prawie gotowe', finS: 'Jeszcze kilka danych i gotowe.', go: 'Dalej', wait: 'Chwileczkę …', wrong: 'Nieprawidłowy e-mail lub hasło. Spróbuj ponownie albo odzyskaj hasło.', oErr: 'Nie udało się. Spróbuj ponownie lub użyj e-maila.' },
    ka: { or: 'ან', google: 'Google-ით გაგრძელება', apple: 'Apple-ით გაგრძელება', same: 'ეს შენი ამჟამინდელი პაროლია. აირჩიე ახალი.', old: 'ბმულს ვადა გაუვიდა ან უკვე გამოყენებულია. მოითხოვე ახალი პაროლის აღდგენით.', finT: 'თითქმის მზადაა', finS: 'კიდევ რამდენიმე მონაცემი და მზად ხარ.', go: 'გაგრძელება', wait: 'ერთი წუთით …', wrong: 'ელფოსტა ან პაროლი არასწორია. სცადე თავიდან ან აღადგინე პაროლი.', oErr: 'ვერ მოხერხდა. სცადე თავიდან ან გამოიყენე ელფოსტა.' }
  };
  function tx(lang, k) { return (T[lang] || T.de)[k] || T.de[k]; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ── Link aus der E-Mail erkennen ──
  // Neu: #recovery=<Code> (wird erst beim Speichern eingelöst, damit Mail-Virenscanner ihn nicht verbrauchen). Alt: #access_token=…&type=recovery
  var link = null, hs = location.hash || '';
  try {
    var m = hs.match(/^#recovery=([A-Za-z0-9_-]+)/);
    if (m) link = { kind: 'reset', token: m[1] };
    else if (/type=recovery/.test(hs)) link = { kind: 'reset' };
    else if (/^#(.*&)?error(_code|_description)?=/.test(hs)) link = { kind: /otp_expired|expired|invalid/.test(hs) ? 'old' : 'fail' };
    else { var q = new URLSearchParams(location.search); if (q.get('error') && (q.get('error_code') || q.get('error_description'))) link = { kind: /expired/.test(location.search) ? 'old' : 'fail' }; }
    if (link && (link.token || link.kind !== 'reset')) history.replaceState(null, '', location.pathname + (link.token ? location.search : ''));
  } catch (e) {}

  function limit(p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error('network timeout')); }, ms || 20000); p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); }); }); }

  // Neues Passwort speichern → { ok } | { error, old }
  function setPw(sb, pw) {
    var first = link && link.token && !link.used ? limit(sb.auth.verifyOtp({ token_hash: link.token, type: 'recovery' })) : Promise.resolve({});
    return first.then(function (r) {
      if (r && r.error) return { error: r.error, old: !/fetch|network|rate/i.test(r.error.message || '') };
      if (link) link.used = true;
      return limit(sb.auth.updateUser({ password: pw })).then(function (u) {
        if (!u.error) { link = window.ppAuth.link = null; return { ok: true }; }
        return { error: u.error, old: /session.*missing|session_not_found/i.test(u.error.message + ' ' + u.error.code), same: /same_password|different from the old/i.test(u.error.message + ' ' + u.error.code) };
      });
    }).catch(function (e) { return { error: e }; });
  }

  // ── Google / Apple: Knöpfe erscheinen von selbst, sobald der Anbieter in Supabase eingeschaltet ist ──
  var prov = null, cfg = null;
  try { prov = JSON.parse(sessionStorage.getItem('pp_prov') || 'null'); } catch (e) {}
  var LG = {
    google: '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6a14.500 14.500 0 0 1 0-9.200l-7.900-6.200a24 24 0 0 0 0 21.600l7.900-6.200z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.400-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.200C6.500 42.600 14.600 48 24 48z"/></svg>',
    apple: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.400 12.700c0-2.500 2-3.700 2.100-3.800-1.200-1.700-3-1.900-3.600-2-1.500-.2-3 .9-3.700.9-.8 0-2-.9-3.200-.8-1.700 0-3.200 1-4.100 2.400-1.700 3-.4 7.500 1.300 9.900.8 1.200 1.800 2.500 3.100 2.500 1.200-.1 1.700-.8 3.200-.8s1.900.8 3.200.8c1.300 0 2.200-1.200 3-2.400.9-1.400 1.300-2.700 1.300-2.800 0 0-2.600-1-2.600-3.900zM14 5.400c.7-.8 1.100-2 1-3.100-1 0-2.200.7-2.900 1.500-.6.7-1.200 1.900-1 3 1.100.1 2.200-.6 2.900-1.400z"/></svg>'
  };
  function html(lang, top) {
    var L = ['google', 'apple'].filter(function (k) { return prov && prov[k]; }); if (!L.length) return '';
    var d = '<div class="g-div"><i></i>' + esc(tx(lang, 'or')) + '<i></i></div>', b = L.map(function (k) { return '<button type="button" class="g-soc" data-oauth="' + k + '">' + LG[k] + '<span>' + esc(tx(lang, k)) + '</span></button>'; }).join('');
    return top ? b + d : d + b;
  }
  function slot(lang) { return '<div class="g-socs" data-oslot="' + esc(lang) + '">' + (cfg ? html(lang) : '') + '</div>'; }
  function init(o) {
    cfg = o;
    var st = document.createElement('style');
    st.textContent = '.g-socs:empty{display:none}.g-socs{display:flex;flex-direction:column;gap:10px}.g-soc{height:56px;border-radius:20px;border:1px solid #D5DFF3;background:#fff;color:#0F1B3D;font:700 16px "Plus Jakarta Sans",system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:12px;cursor:pointer;width:100%}.g-soc:disabled{opacity:.6}.g-soc:focus-visible{outline:3px solid #2F66F0;outline-offset:2px}';
    document.head.appendChild(st);
    fetch(URL0 + '/auth/v1/settings', { headers: { apikey: KEY } }).then(function (r) { return r.json(); }).then(function (j) {
      prov = { google: !!(j.external && j.external.google), apple: !!(j.external && j.external.apple) }; try { sessionStorage.setItem('pp_prov', JSON.stringify(prov)); } catch (e) {}
      [].forEach.call(document.querySelectorAll('[data-oslot]'), function (e) { e.innerHTML = html(e.getAttribute('data-oslot')); });
    }).catch(function () {});
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-oauth]'); if (!b) return; e.preventDefault(); e.stopPropagation();
      b.disabled = true; if (cfg.before) cfg.before();
      limit(cfg.sb().auth.signInWithOAuth({ provider: b.getAttribute('data-oauth'), options: { redirectTo: cfg.redirect } })).then(function (r) { if (r.error) throw r.error; setTimeout(function () { b.disabled = false; }, 8000); })
        .catch(function () { b.disabled = false; cfg.fail(tx(cfg.lang(), 'oErr')); });
    }, true);
    window.addEventListener('pageshow', function () { [].forEach.call(document.querySelectorAll('[data-oauth]'), function (b) { b.disabled = false; }); });
  }

  // Erste Anmeldung mit Google/Apple: Einwilligung und fehlende Angaben nachholen
  function needs(u) {
    if (!u) return false; var a = u.app_metadata || {}, p = a.providers || (a.provider ? [a.provider] : []);
    return (p.indexOf('google') >= 0 || p.indexOf('apple') >= 0) && !(u.user_metadata || {}).datenschutz_ok;
  }
  function profile(o) {
    if (document.getElementById('ppfin')) return;
    var u = o.user, md = u.user_metadata || {}, lang = o.lang, w = document.createElement('div'); w.id = 'ppfin'; w.className = 'pplg'; w.style.cssText = 'position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#EEF3FF';
    function f(id, type, ac, ph, v) { return '<label class="g-in"><input id="' + id + '" type="' + type + '" autocomplete="' + ac + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" value="' + esc(v || '') + '"></label>'; }
    w.innerHTML = '<div class="g-wrap"><div class="g-head"><div class="g-tile"><div class="g-logo"><img src="/logo-glyph.png" alt="" style="width:100%;height:100%"></div></div><h1>' + esc(tx(lang, 'finT')) + '</h1><p>' + esc(tx(lang, 'finS')) + '</p></div><form class="g-form" novalidate>' +
      f('fi-nm', 'text', 'name', o.t.name, md.name || md.full_name) + (o.t.phone ? f('fi-ph', 'tel', 'tel', o.t.phone, md.phone) : '') + (o.t.school ? f('fi-sc', 'text', 'organization', o.t.school, md.schule) : '') +
      '<label class="g-ok"><input type="checkbox" id="fi-ok"><span>' + esc(o.t.ok).replace('{a}', '<a href="/datenschutz/#' + o.role + '" target="_blank" rel="noopener">').replace('{/a}', '</a>') + '</span></label><div class="msg g-msg" role="alert"></div>' +
      '<button class="g-btn">' + esc(tx(lang, 'go')) + '</button><button type="button" class="g-ghost" data-out>' + esc(o.t.out) + '</button></form></div>';
    document.body.appendChild(w);
    function v(i) { return ((document.getElementById(i) || {}).value || '').trim(); }
    function say(m) { w.querySelector('.msg').textContent = m; }
    w.querySelector('[data-out]').addEventListener('click', function () { w.remove(); o.leave(); });
    w.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault(); var b = w.querySelector('.g-btn'); if (b.disabled) return;
      if (v('fi-nm').length < 3) return say(o.t.nameBad); if (o.t.phone && v('fi-ph').replace(/\D/g, '').length < 6) return say(o.t.phoneBad);
      if (!document.getElementById('fi-ok').checked) return say(o.t.okNeed);
      var d = { name: v('fi-nm'), role: md.role || o.role, lang: lang, datenschutz_ok: new Date().toISOString() }; if (o.t.phone) d.phone = o.phone(v('fi-ph')); if (o.t.school) d.schule = v('fi-sc');
      say(''); b.disabled = true;
      limit(o.sb.auth.updateUser({ data: d })).then(function (r) { if (r.error) throw r.error; w.remove(); o.done(r.data.user, d); }).catch(function () { b.disabled = false; say(tx(lang, 'oErr')); });
    });
  }
  // ── Wolke antippen: Sie reagiert jedes Mal anders und kehrt dann zu ihrer Stimmung zurück ──
  var TAPP = ['frech', 'scheu', 'liebe', 'wow', 'wut', 'schwindel'], tapN = 0, tapAt = 0;
  window.ppCloudTap = function (el) {
    var now = Date.now(); tapN = now - tapAt > 4000 ? 0 : tapN + 1; tapAt = now; var pose = TAPP[tapN % TAPP.length];
    if (!el.__src) { el.__src = el.getAttribute('src'); el.__h = el.style.objectFit; }
    var im = new Image(); im.onload = function () { if (!el.isConnected) return; el.style.objectFit = 'contain'; el.src = im.src; el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); clearTimeout(el.__t); el.__t = setTimeout(function () { el.src = el.__src; el.style.objectFit = el.__h; el.__src = null; el.classList.remove('hop'); }, 1900); };
    im.src = '/app/img/n_' + pose + '.webp'; return pose;
  };
  window.ppAuth = { link: link, t: tx, limit: limit, setPw: setPw, init: init, slot: slot, needs: needs, profile: profile };
})();
