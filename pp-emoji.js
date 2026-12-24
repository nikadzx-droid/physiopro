// PhysioPro – Emojis & eigene Körper-Sticker für den Chat (Patienten-App und Physio-Chat)
(function () {
  var SK = '#F4C9A6', SKD = '#C98B62';
  function limb(d, w) { return '<path d="' + d + '" stroke="' + SKD + '" stroke-width="' + (w + 4) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" stroke="' + SK + '" stroke-width="' + w + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function blob(d) { return '<path d="' + d + '" fill="' + SK + '" stroke="' + SKD + '" stroke-width="3" stroke-linejoin="round"/>'; }
  function zap(x, y) {
    var p = [], r1 = 11, r2 = 5;
    for (var i = 0; i < 16; i++) { var a = Math.PI * i / 8 - Math.PI / 2, r = i % 2 ? r2 : r1; p.push((x + Math.cos(a) * r).toFixed(1) + ',' + (y + Math.sin(a) * r).toFixed(1)); }
    var rays = '';
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (v) { rays += '<path d="M' + (x + v[0] * 14) + ' ' + (y + v[1] * 14) + ' L' + (x + v[0] * 19) + ' ' + (y + v[1] * 19) + '" stroke="#E5484D" stroke-width="3" stroke-linecap="round"/>'; });
    return '<circle cx="' + x + '" cy="' + y + '" r="15" fill="#E5484D" opacity=".18"/><polygon points="' + p.join(' ') + '" fill="#E5484D"/>' + rays;
  }
  function badge(bg, inner) { return '<svg viewBox="0 0 100 100" width="96" height="96" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="' + bg + '"/>' + inner + '</svg>'; }
  var PAIN = '#FFF0EE', GOOD = '#E8F7EE', BLUE = '#EAF1FF';
  var S = {
    knie: { e: '🦵', de: 'Knieschmerzen', svg: badge(PAIN, limb('M34 16 L52 52 L40 86', 15) + zap(62, 50)) },
    ruecken: { e: '🔙', de: 'Rückenschmerzen', svg: badge(PAIN, blob('M30 22 Q50 13 70 22 Q74 50 66 82 Q50 88 34 82 Q26 50 30 22 Z') + '<path d="M50 26 L50 78" stroke="' + SKD + '" stroke-width="3" stroke-dasharray="4 4"/>' + zap(50, 66)) },
    schulter: { e: '💪', de: 'Schulterschmerzen', svg: badge(PAIN, '<circle cx="36" cy="28" r="12" fill="' + SK + '" stroke="' + SKD + '" stroke-width="3"/>' + blob('M14 88 Q14 52 36 46 Q56 42 70 52 Q78 60 76 70 L64 72 Q60 64 54 62 L52 88 Z') + zap(66, 48)) },
    nacken: { e: '🧣', de: 'Nackenschmerzen', svg: badge(PAIN, '<circle cx="50" cy="30" r="15" fill="' + SK + '" stroke="' + SKD + '" stroke-width="3"/>' + blob('M42 42 L58 42 L60 58 Q80 60 86 80 L14 80 Q20 60 40 58 Z') + zap(62, 50)) },
    huefte: { e: '🦴', de: 'Hüftschmerzen', svg: badge(PAIN, blob('M28 26 L72 26 Q80 44 70 56 L64 84 L54 84 L50 62 L46 84 L36 84 L30 56 Q20 44 28 26 Z') + zap(72, 44)) },
    fuss: { e: '🦶', de: 'Fuß / Sprunggelenk', svg: badge(PAIN, limb('M44 14 L46 62', 15) + blob('M36 58 Q46 52 56 60 L78 72 Q84 78 76 82 L38 82 Q30 76 36 58 Z') + zap(60, 60)) },
    hand: { e: '✋', de: 'Hand / Handgelenk', svg: badge(PAIN, blob('M36 46 Q36 34 40 22 Q44 18 46 24 L48 42 L50 18 Q54 12 57 18 L57 42 L62 22 Q66 18 68 24 L66 46 L72 38 Q78 36 76 44 L66 62 Q60 72 50 72 Q38 70 36 58 Z') + limb('M48 72 L48 90', 14) + zap(62, 74)) },
    ellenbogen: { e: '💪', de: 'Ellenbogen', svg: badge(PAIN, limb('M20 30 L52 64 L84 34', 14) + zap(54, 72)) },
    kopf: { e: '🤕', de: 'Kopfschmerzen', svg: badge(PAIN, '<circle cx="48" cy="52" r="26" fill="' + SK + '" stroke="' + SKD + '" stroke-width="3"/><circle cx="40" cy="50" r="3" fill="#5B3A29"/><circle cx="56" cy="50" r="3" fill="#5B3A29"/><path d="M40 64 Q48 58 56 64" stroke="#5B3A29" stroke-width="3" fill="none" stroke-linecap="round"/>' + zap(72, 30)) },
    besser: { e: '📈', de: 'Es geht mir besser', svg: badge(GOOD, '<circle cx="50" cy="50" r="26" fill="#FFD66B" stroke="#E0A800" stroke-width="3"/><circle cx="41" cy="45" r="3.5" fill="#5B3A29"/><circle cx="59" cy="45" r="3.5" fill="#5B3A29"/><path d="M38 56 Q50 68 62 56" stroke="#5B3A29" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M74 30 L82 20 L90 30 M82 20 L82 40" stroke="#22A06B" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>') },
    schlimmer: { e: '📉', de: 'Es ist schlimmer geworden', svg: badge(PAIN, '<circle cx="50" cy="50" r="26" fill="#FFD66B" stroke="#E0A800" stroke-width="3"/><circle cx="41" cy="46" r="3.5" fill="#5B3A29"/><circle cx="59" cy="46" r="3.5" fill="#5B3A29"/><path d="M38 62 Q50 52 62 62" stroke="#5B3A29" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M74 20 L82 30 L90 20 M82 30 L82 10" stroke="#E5484D" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 12)"/>') },
    geschafft: { e: '🏆', de: 'Übungen geschafft!', svg: badge(GOOD, '<path d="M32 24 L68 24 L66 46 Q62 60 50 62 Q38 60 34 46 Z" fill="#D9B57E" stroke="#C2410C" stroke-width="3" stroke-linejoin="round"/><path d="M32 30 Q20 30 22 40 Q24 48 34 46 M68 30 Q80 30 78 40 Q76 48 66 46" stroke="#C2410C" stroke-width="3" fill="none"/><path d="M50 62 L50 72 M38 80 L62 80 L58 72 L42 72 Z" stroke="#C2410C" stroke-width="3" fill="#D9B57E" stroke-linejoin="round"/><path d="M42 40 L48 46 L58 34" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>') },
    danke: { e: '🙏', de: 'Danke!', svg: badge(BLUE, '<path d="M50 80 C20 60 18 38 32 30 C42 25 48 32 50 38 C52 32 58 25 68 30 C82 38 80 60 50 80 Z" fill="#E5484D"/><path d="M38 40 Q42 34 48 38" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>') }
  };
  var L = {
    fr: { knie: "Douleur au genou", ruecken: "Mal de dos", schulter: "Douleur à l’épaule", nacken: "Douleur à la nuque", huefte: "Douleur à la hanche", fuss: "Pied / cheville", hand: "Main / poignet", ellenbogen: "Coude", kopf: "Mal de tête", besser: "Je vais mieux", schlimmer: "C’est pire", geschafft: "Exercices faits !", danke: "Merci !" },
    it: { knie: "Dolore al ginocchio", ruecken: "Mal di schiena", schulter: "Dolore alla spalla", nacken: "Dolore al collo", huefte: "Dolore all’anca", fuss: "Piede / caviglia", hand: "Mano / polso", ellenbogen: "Gomito", kopf: "Mal di testa", besser: "Sto meglio", schlimmer: "È peggiorato", geschafft: "Esercizi fatti!", danke: "Grazie!" },
    ar: { knie: "ألم في الركبة", ruecken: "ألم في الظهر", schulter: "ألم في الكتف", nacken: "ألم في الرقبة", huefte: "ألم في الورك", fuss: "القدم / الكاحل", hand: "اليد / المعصم", ellenbogen: "المرفق", kopf: "صداع", besser: "أشعر بتحسن", schlimmer: "ازداد الأمر سوءًا", geschafft: "أنجزت التمارين!", danke: "شكرًا!" },
    en: { knie: 'Knee pain', ruecken: 'Back pain', schulter: 'Shoulder pain', nacken: 'Neck pain', huefte: 'Hip pain', fuss: 'Foot / ankle', hand: 'Hand / wrist', ellenbogen: 'Elbow', kopf: 'Headache', besser: 'I feel better', schlimmer: 'It got worse', geschafft: 'Exercises done!', danke: 'Thank you!' },
    es: { knie: 'Dolor de rodilla', ruecken: 'Dolor de espalda', schulter: 'Dolor de hombro', nacken: 'Dolor de cuello', huefte: 'Dolor de cadera', fuss: 'Pie / tobillo', hand: 'Mano / muñeca', ellenbogen: 'Codo', kopf: 'Dolor de cabeza', besser: 'Estoy mejor', schlimmer: 'Ha empeorado', geschafft: '¡Ejercicios hechos!', danke: '¡Gracias!' },
    tr: { knie: 'Diz ağrısı', ruecken: 'Sırt ağrısı', schulter: 'Omuz ağrısı', nacken: 'Boyun ağrısı', huefte: 'Kalça ağrısı', fuss: 'Ayak / bilek', hand: 'El / el bileği', ellenbogen: 'Dirsek', kopf: 'Baş ağrısı', besser: 'Daha iyiyim', schlimmer: 'Daha kötü oldu', geschafft: 'Egzersizler tamam!', danke: 'Teşekkürler!' },
    uk: { knie: 'Біль у коліні', ruecken: 'Біль у спині', schulter: 'Біль у плечі', nacken: 'Біль у шиї', huefte: 'Біль у стегні', fuss: 'Стопа / гомілка', hand: 'Кисть / зап’ястя', ellenbogen: 'Лікоть', kopf: 'Головний біль', besser: 'Мені краще', schlimmer: 'Стало гірше', geschafft: 'Вправи виконано!', danke: 'Дякую!' },
    ru: { knie: 'Боль в колене', ruecken: 'Боль в спине', schulter: 'Боль в плече', nacken: 'Боль в шее', huefte: 'Боль в бедре', fuss: 'Стопа / голеностоп', hand: 'Кисть / запястье', ellenbogen: 'Локоть', kopf: 'Головная боль', besser: 'Мне лучше', schlimmer: 'Стало хуже', geschafft: 'Упражнения сделаны!', danke: 'Спасибо!' },
    ka: { knie: 'მუხლის ტკივილი', ruecken: 'ზურგის ტკივილი', schulter: 'მხრის ტკივილი', nacken: 'კისრის ტკივილი', huefte: 'თეძოს ტკივილი', fuss: 'ტერფი / კოჭი', hand: 'ხელი / მაჯა', ellenbogen: 'იდაყვი', kopf: 'თავის ტკივილი', besser: 'უკეთ ვარ', schlimmer: 'უარესადაა', geschafft: 'ვარჯიშები შესრულებულია!', danke: 'მადლობა!' },
    pl: { knie: 'Ból kolana', ruecken: 'Ból pleców', schulter: 'Ból barku', nacken: 'Ból karku', huefte: 'Ból biodra', fuss: 'Stopa / kostka', hand: 'Dłoń / nadgarstek', ellenbogen: 'Łokieć', kopf: 'Ból głowy', besser: 'Czuję się lepiej', schlimmer: 'Jest gorzej', geschafft: 'Ćwiczenia zrobione!', danke: 'Dziękuję!' }
  };
  var TABS = [
    { k: 'body', ic: '🦵', name: { fr: 'Corps', it: 'Corpo', ar: 'الجسم', de: 'Körper', en: 'Body', es: 'Cuerpo', tr: 'Vücut', uk: 'Тіло', ru: 'Тело', pl: 'Ciało', ka: 'სხეული' } },
    { k: 'feel', ic: '😊', list: '😀 😃 😄 😁 😊 🙂 😉 😍 🥰 😘 😅 😂 🤗 🤔 😐 😕 😟 😢 😭 😣 😖 😫 😩 😴 🥱 😤 😡 🥵 🥶 🤒 🤕 😷 🤢 😮‍💨 🙄 😬 😇 🤩 🥳' },
    { k: 'heart', ic: '❤️', list: '❤️ 🧡 💛 💚 💙 💜 🤍 🖤 🤎 💖 💗 💓 💞 💕 💘 💝 ❣️ ❤️‍🩹 🫶 😻 💐 🌹 🌷 🌸 ✨ ⭐ 🌟 🌈' },
    { k: 'hand', ic: '👍', list: '👍 👎 👌 ✌️ 🤞 🤙 👋 👏 🙌 🙏 💪 🫡 🤝 ☝️ 👆 👇 👉 👈 ✋ 🖐️ 🤚 ✊ 👊' },
    { k: 'health', ic: '🩹', list: '🩹 💊 💉 🩺 🌡️ 🧊 🔥 💧 🦴 🦵 🦶 🦾 🦿 🧠 🫀 🫁 👀 🦷 🛌 🛁 🧘 🧘‍♀️ 🧘‍♂️ 🏃 🏃‍♀️ 🚶 🚶‍♀️ 🏋️ 🏋️‍♀️ 🤸 🚴 🏊 ⚽ 🎾 🥗 🍎 🥤 ☕ ⏰ 📅 ✅ ❌ ⚠️ ❓ ❗' }
  ];
  function label(k, lang) { return (L[lang] && L[lang][k]) || (S[k] && S[k].de) || k; }
  function stickerHtml(k, lang) { var s = S[k]; if (!s) return ''; return '<div class="ppst">' + s.svg + '<small>' + label(k, lang).replace(/[<>&]/g, '') + '</small></div>'; }
  function bodyText(k) { var s = S[k]; return s ? s.e + ' ' + s.de : k; }

  var pop = null;
  function close() { if (pop) { pop.remove(); pop = null; document.removeEventListener('mousedown', outside, true); document.removeEventListener('touchstart', outside, true); } }
  function outside(e) { if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest('[data-emo-btn]'))) close(); }
  // opts: { lang, anchor (Element), onEmoji(str), onSticker(key) }
  function open(opts) {
    if (pop) { close(); return; }
    var lang = opts.lang || 'de', tab = 'body';
    pop = document.createElement('div'); pop.className = 'ppemo';
    function draw() {
      var t = TABS.filter(function (x) { return x.k === tab; })[0];
      pop.innerHTML = '<div class="ppemo-tabs">' + TABS.map(function (x) { return '<button type="button" data-t="' + x.k + '" class="' + (x.k === tab ? 'on' : '') + '" title="' + (x.name ? (x.name[lang] || x.name.de) : '') + '">' + x.ic + '</button>'; }).join('') + '</div>' +
        (tab === 'body' ? '<div class="ppemo-st">' + Object.keys(S).map(function (k) { return '<button type="button" data-s="' + k + '">' + S[k].svg + '<small>' + label(k, lang) + '</small></button>'; }).join('') + '</div>'
          : '<div class="ppemo-grid">' + t.list.split(' ').map(function (e) { return '<button type="button" data-e="' + e + '">' + e + '</button>'; }).join('') + '</div>');
    }
    draw();
    document.body.appendChild(pop);
    var r = opts.anchor.getBoundingClientRect(), W = Math.min(360, window.innerWidth - 16);
    pop.style.width = W + 'px';
    pop.style.left = Math.max(8, Math.min(window.innerWidth - W - 8, r.right - W)) + 'px';
    pop.style.bottom = (window.innerHeight - r.top + 8) + 'px';
    pop.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      if (b.hasAttribute('data-t')) { tab = b.getAttribute('data-t'); draw(); return; }
      if (b.hasAttribute('data-s')) { var k = b.getAttribute('data-s'); close(); opts.onSticker && opts.onSticker(k); return; }
      if (b.hasAttribute('data-e')) { opts.onEmoji && opts.onEmoji(b.getAttribute('data-e')); }
    });
    setTimeout(function () { document.addEventListener('mousedown', outside, true); document.addEventListener('touchstart', outside, true); }, 0);
  }
  function insertAt(ta, str) {
    if (!ta) return; var s = ta.selectionStart != null ? ta.selectionStart : ta.value.length, e = ta.selectionEnd != null ? ta.selectionEnd : s;
    ta.value = ta.value.slice(0, s) + str + ta.value.slice(e); ta.focus(); try { ta.setSelectionRange(s + str.length, s + str.length); } catch (x) {}
  }

  var css = document.createElement('style');
  css.textContent = '.ppemo{position:fixed;z-index:99990;background:var(--white,#fff);color:var(--text,#2459E6);border:1px solid var(--border,#DDE1E7);border-radius:18px;box-shadow:0 16px 40px rgba(11,37,69,.25);overflow:hidden;font-family:inherit}' +
    '.ppemo-tabs{display:flex;border-bottom:1px solid var(--border,#DDE1E7);background:var(--bg,#F3F6FD)}.ppemo-tabs button{flex:1;border:0;background:none;font-size:1.3rem;padding:8px 0;cursor:pointer;border-bottom:3px solid transparent}.ppemo-tabs button.on{border-bottom-color:#0F6B5C;background:var(--white,#fff)}' +
    '.ppemo-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;padding:8px;max-height:230px;overflow:auto}.ppemo-grid button{border:0;background:none;font-size:1.55rem;line-height:1;padding:6px 0;border-radius:10px;cursor:pointer}.ppemo-grid button:hover{background:var(--bg,#F3F6FD)}' +
    '.ppemo-st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px;max-height:280px;overflow:auto}.ppemo-st button{border:0;background:none;border-radius:14px;padding:6px 2px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;color:inherit}.ppemo-st button:hover{background:var(--bg,#F3F6FD)}' +
    '.ppemo-st svg{width:64px;height:64px}.ppemo-st small{font-size:.68rem;font-weight:700;line-height:1.15;text-align:center}' +
    '.ppst{display:flex;flex-direction:column;align-items:center;gap:2px;padding:2px}.ppst svg{width:96px;height:96px}.ppst small{font-weight:800;font-size:.78rem}';
  document.head.appendChild(css);

  window.PP_EMO = { open: open, close: close, insertAt: insertAt, sticker: stickerHtml, bodyText: bodyText, has: function (k) { return !!S[k]; } };
})();
