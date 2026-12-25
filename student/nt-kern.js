/* PhysioPro Student – Notizen, Grundlage: Objekte zeichnen, treffen, verändern; Vorlagen, Sticker, Formerkennung, PDF.
   Alle Objekte sind unveränderlich: wer etwas ändert, legt eine Kopie an (so sind Rückgängig und gemeinsames Schreiben einfach). */
(function () {
  'use strict';
  var K = window.NTK = {}, PI2 = Math.PI * 2;
  K.PW = 1000; K.PH = 1414;
  K.rid = function () { return Math.random().toString(36).slice(2, 10); };
  function T(x) { return window.ppLang && ppLang.t ? ppLang.t(x) : x; }
  function lg() { var l = window.ppLang && ppLang.lang || 'de'; return l === 'ar' ? 'ar-u-nu-latn' : l; }
  K.kopie = function (o, x) { return Object.assign({}, o, x); };

  // ── Farben ──
  function rgb(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hell(h) { var c = rgb(h); return (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255; }
  K.hell = hell;
  // Dunkles Papier: dunkle Tinte wird hell gezeigt
  function farbe(c, dunkel) { return dunkel && hell(c) < .3 ? '#F2F5FF' : c; }
  K.PAPIER = { weiss: ['#FFFFFF', '#D9E2F2', '#C3CEE3'], creme: ['#FFFBEF', '#E7DDC2', '#D3C7A6'], blau: ['#F1F6FF', '#CBDAF3', '#AFC4EA'], dunkel: ['#1C2333', '#38435C', '#56637F'] };
  K.pc = function (pg, nb) { return K.PAPIER[pg.pc || nb && nb.m && nb.m.pc || 'weiss'] || K.PAPIER.weiss; };
  K.dunkel = function (pg, nb) { return (pg.pc || nb && nb.m && nb.m.pc) === 'dunkel'; };

  // ── Papier und Vorlagen ──
  K.VORLAGEN = [
    ['Papier', [['liniert', 'Liniert'], ['eng', 'Eng liniert'], ['weit', 'Weit liniert'], ['kariert', 'Kariert'], ['klein', 'Klein kariert'], ['punkte', 'Punkte'], ['iso', 'Isometrisch'], ['blanko', 'Blanko']]],
    ['Lernen', [['cornell', 'Cornell'], ['zweispaltig', 'Zwei Spalten'], ['karten', 'Karteikarten'], ['mindmap', 'Mindmap'], ['vokabeln', 'Fachbegriffe'], ['zusammen', 'Zusammenfassung']]],
    ['Physiotherapie', [['koerper', 'Körperschema'], ['befund', 'Befund'], ['rom', 'Gelenkmessung'], ['muskel', 'Muskeltabelle'], ['uebplan', 'Übungsplan']]],
    ['Planen', [['aufgaben', 'Aufgabenliste'], ['tag', 'Tagesplan'], ['woche', 'Wochenplan'], ['monat', 'Monatsplan'], ['stunden', 'Stundenplan'], ['gewohn', 'Gewohnheiten']]],
    ['Mehr', [['tabelle', 'Tabelle'], ['noten', 'Notenlinien'], ['besprech', 'Besprechung']]]
  ];
  K.vorlage = function (k) { var r = k; K.VORLAGEN.forEach(function (g) { g[1].forEach(function (x) { if (x[0] === k) r = x[1]; }); }); return r; };
  function ln(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function tx(c, s, x, y, z, al, f) { c.font = (f || 700) + ' ' + z + 'px "Plus Jakarta Sans",system-ui,sans-serif'; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.fillText(T(s), x, y); c.textAlign = 'left'; }
  function zeilen(c, x0, x1, y0, y1, g) { for (var y = y0; y <= y1; y += g) ln(c, x0, y, x1, y); }
  function kopf(c, W, s, col) { c.fillStyle = col; tx(c, s, 70, 84, 34, 'left', 800); }
  function koerper(c, cx, y, s) { // Umriss, rechte Hälfte gespiegelt
    var P = [[0, 0, 26, 0, 34, 22, 32, 44], [30, 62, 20, 70, 17, 78], [17, 90, 20, 94, 34, 98], [58, 104, 72, 112, 76, 140], [80, 176, 88, 214, 92, 250], [98, 290, 108, 330, 112, 356], [118, 372, 120, 392, 112, 398], [102, 400, 98, 386, 96, 366], [84, 330, 72, 290, 66, 246], [62, 220, 58, 200, 54, 178], [50, 210, 46, 236, 50, 268], [58, 300, 60, 340, 56, 390], [54, 420, 52, 440, 52, 470], [52, 510, 46, 560, 40, 600], [40, 616, 48, 626, 52, 636], [48, 644, 20, 644, 16, 636], [16, 610, 14, 580, 14, 540], [10, 500, 12, 460, 8, 420], [6, 390, 4, 360, 0, 330]];
    [1, -1].forEach(function (m) { c.beginPath(); c.moveTo(cx, y); P.forEach(function (q) { var o = q.length === 8 ? 2 : 0; c.bezierCurveTo(cx + m * q[o] * s, y + q[o + 1] * s, cx + m * q[o + 2] * s, y + q[o + 3] * s, cx + m * q[o + 4] * s, y + q[o + 5] * s); }); c.stroke(); });
  }
  K.papier = function (c, pg, nb, W, H) {
    var F = K.pc(pg, nb), p = pg.paper || nb && nb.paper || 'liniert', dk = K.dunkel(pg, nb), ink = dk ? '#AEBBD6' : '#4A5A7C', i, x, y;
    c.fillStyle = F[0]; c.fillRect(0, 0, W, H); if (pg.img) return;
    c.strokeStyle = F[1]; c.fillStyle = F[2]; c.lineWidth = 1.3; c.setLineDash([]);
    function rand() { c.strokeStyle = dk ? '#6B4450' : '#F3C4C4'; ln(c, 110, 40, 110, H - 40); c.strokeStyle = F[1]; }
    function tab(x0, y0, x1, y1, sp, rows, kopfz) { var yy = y0, h = (y1 - y0) / rows; for (i = 0; i <= rows; i++) ln(c, x0, y0 + i * h, x1, y0 + i * h); sp.forEach(function (a) { ln(c, x0 + (x1 - x0) * a, y0, x0 + (x1 - x0) * a, y1); }); if (kopfz) { c.fillStyle = ink; var S = sp; kopfz.forEach(function (t, k) { tx(c, t, x0 + (x1 - x0) * S[k] + 12, yy + h / 2, 19); }); } }
    if (p === 'liniert') { zeilen(c, 60, W - 60, 120, H - 40, 48); rand(); }
    else if (p === 'eng') { zeilen(c, 60, W - 60, 120, H - 40, 34); rand(); }
    else if (p === 'weit') { zeilen(c, 60, W - 60, 130, H - 40, 66); rand(); }
    else if (p === 'kariert' || p === 'klein') { var g = p === 'klein' ? 24 : 40; for (x = 0; x <= W; x += g) ln(c, x, 0, x, H); for (y = 0; y <= H; y += g) ln(c, 0, y, W, y); }
    else if (p === 'punkte') { for (x = 40; x < W; x += 40) for (y = 40; y < H; y += 40) { c.beginPath(); c.arc(x, y, 1.9, 0, PI2); c.fill(); } }
    else if (p === 'iso') { var d = 48, hh = d * .577; for (x = 0; x <= W; x += d / 2) ln(c, x, 0, x, H); for (y = -W; y < H + W; y += hh * 2) { ln(c, 0, y, W, y + W * .577); ln(c, 0, y, W, y - W * .577); } }
    else if (p === 'cornell') { c.fillStyle = ink; tx(c, 'Thema', 60, 64, 20); tx(c, 'Datum', W - 300, 64, 20); ln(c, 40, 110, W - 40, 110); ln(c, 320, 110, 320, H - 300); ln(c, 40, H - 300, W - 40, H - 300); tx(c, 'Stichworte', 60, 140, 20); tx(c, 'Notizen', 344, 140, 20); tx(c, 'Zusammenfassung', 60, H - 268, 20); zeilen(c, 344, W - 60, 208, H - 320, 48); zeilen(c, 60, W - 60, H - 210, H - 50, 48); }
    else if (p === 'zweispaltig') { ln(c, W / 2, 60, W / 2, H - 50); zeilen(c, 50, W / 2 - 24, 110, H - 50, 48); zeilen(c, W / 2 + 24, W - 50, 110, H - 50, 48); }
    else if (p === 'karten') { for (i = 0; i < 4; i++) { y = 60 + i * (H - 100) / 4; K.rr(c, 60, y, W - 120, (H - 100) / 4 - 26, 24); c.stroke(); c.setLineDash([10, 10]); ln(c, W / 2, y + 16, W / 2, y + (H - 100) / 4 - 42); c.setLineDash([]); c.fillStyle = ink; tx(c, 'Frage', 84, y + 30, 18); tx(c, 'Antwort', W / 2 + 22, y + 30, 18); } }
    else if (p === 'mindmap') { var cx = W / 2, cy = H / 2; c.beginPath(); c.ellipse(cx, cy, 170, 90, 0, 0, PI2); c.stroke(); for (i = 0; i < 6; i++) { var a = -Math.PI / 2 + i * Math.PI / 3, ex = cx + Math.cos(a) * 320, ey = cy + Math.sin(a) * 470; ln(c, cx + Math.cos(a) * 170, cy + Math.sin(a) * 90, ex, ey); c.save(); c.fillStyle = F[0]; c.beginPath(); c.ellipse(ex, ey, 130, 62, 0, 0, PI2); c.fill(); c.stroke(); c.restore(); } c.fillStyle = ink; tx(c, 'Thema', cx, cy, 24, 'center'); }
    else if (p === 'vokabeln') { kopf(c, W, 'Fachbegriffe', ink); tab(60, 130, W - 60, H - 50, [0, .34, .7], 22, ['Begriff', 'Bedeutung', 'Merkhilfe']); }
    else if (p === 'zusammen') { kopf(c, W, 'Zusammenfassung', ink); [['Das Wichtigste', 130, .28], ['Beispiele', .30, .56], ['Offene Fragen', .58, .76], ['Merksatz', .78, .955]].forEach(function (b) { var y0 = b[1] < 1 ? H * b[1] : b[1], y1 = H * b[2]; K.rr(c, 60, y0, W - 120, y1 - y0, 22); c.stroke(); c.fillStyle = ink; tx(c, b[0], 84, y0 + 32, 21); }); }
    else if (p === 'koerper') { kopf(c, W, 'Körperschema', ink); c.lineWidth = 2.4; c.strokeStyle = ink; koerper(c, W * .27, 170, 1.36); koerper(c, W * .73, 170, 1.36); c.lineWidth = 1.3; c.fillStyle = ink; tx(c, 'Vorne', W * .27, 1080, 22, 'center'); tx(c, 'Hinten', W * .73, 1080, 22, 'center'); tx(c, 'rechts', W * .27 - 190, 200, 17); tx(c, 'links', W * .27 + 140, 200, 17); tx(c, 'links', W * .73 - 190, 200, 17); tx(c, 'rechts', W * .73 + 130, 200, 17); c.strokeStyle = F[1]; tx(c, 'Schmerz 0–10', 60, 1150, 20); for (i = 0; i <= 10; i++) { c.beginPath(); c.arc(270 + i * 62, 1150, 22, 0, PI2); c.stroke(); tx(c, String(i), 270 + i * 62, 1151, 18, 'center'); } zeilen(c, 60, W - 60, 1230, H - 50, 46); }
    else if (p === 'befund') { kopf(c, W, 'Befund', ink); [['Anamnese', 130, .27], ['Inspektion und Palpation', .285, .44], ['Bewegung und Kraft', .455, .61], ['Hypothese', .625, .73], ['Ziele', .745, .85], ['Behandlung', .865, .965]].forEach(function (b) { var y0 = b[1] < 1 ? H * b[1] : b[1], y1 = H * b[2]; c.fillStyle = ink; tx(c, b[0], 60, y0 + 18, 21); zeilen(c, 60, W - 60, y0 + 62, y1, 40); }); }
    else if (p === 'rom') { kopf(c, W, 'Gelenkmessung', ink); tab(60, 130, W - 60, H - 50, [0, .28, .52, .64, .76, .88], 22, ['Gelenk', 'Bewegung', 'li. aktiv', 'li. passiv', 're. aktiv', 're. passiv']); }
    else if (p === 'muskel') { kopf(c, W, 'Muskeltabelle', ink); tab(60, 130, W - 60, H - 50, [0, .22, .42, .62, .82], 14, ['Muskel', 'Ursprung', 'Ansatz', 'Funktion', 'Innervation']); }
    else if (p === 'uebplan') { kopf(c, W, 'Übungsplan', ink); tab(60, 130, W - 60, H - 50, [0, .4, .54, .68, .8], 14, ['Übung', 'Sätze', 'Wdh.', 'Pause', 'Hinweis']); }
    else if (p === 'aufgaben') { kopf(c, W, 'Aufgaben', ink); for (y = 150; y < H - 50; y += 56) { K.rr(c, 70, y - 15, 30, 30, 8); c.stroke(); ln(c, 124, y + 18, W - 60, y + 18); } }
    else if (p === 'tag') { kopf(c, W, 'Tagesplan', ink); for (i = 0; i < 16; i++) { y = 150 + i * 74; c.fillStyle = ink; tx(c, ('0' + (7 + i)).slice(-2) + ':00', 60, y, 19); ln(c, 150, y, W * .62, y); } K.rr(c, W * .66, 130, W * .28, 420, 22); c.stroke(); tx(c, 'Wichtig heute', W * .66 + 22, 164, 20); K.rr(c, W * .66, 580, W * .28, 740, 22); c.stroke(); tx(c, 'Notizen', W * .66 + 22, 614, 20); }
    else if (p === 'woche') { kopf(c, W, 'Wochenplan', ink); ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Notizen'].forEach(function (t, k) { x = 60 + (k % 2) * (W - 120) / 2; y = 130 + (k >> 1) * (H - 180) / 4; K.rr(c, x + 4, y + 4, (W - 120) / 2 - 8, (H - 180) / 4 - 8, 20); c.stroke(); c.fillStyle = ink; tx(c, t, x + 26, y + 34, 21); }); }
    else if (p === 'monat') { var dt = pg.dt ? new Date(pg.dt + 'T12:00:00') : new Date(), yy = dt.getFullYear(), mo = dt.getMonth(), off = (new Date(yy, mo, 1).getDay() + 6) % 7, n = new Date(yy, mo + 1, 0).getDate(), cw = (W - 120) / 7, ch = (H - 260) / 6; c.fillStyle = ink; c.font = '800 34px "Plus Jakarta Sans",sans-serif'; c.textBaseline = 'middle'; c.fillText(new Date(yy, mo, 1).toLocaleDateString(lg(), { month: 'long', year: 'numeric' }), 70, 84); for (i = 0; i < 7; i++) { c.font = '700 19px "Plus Jakarta Sans",sans-serif'; c.fillText(new Date(2024, 0, 1 + i).toLocaleDateString(lg(), { weekday: 'short' }), 60 + i * cw + 12, 146); } for (i = 0; i <= 6; i++) ln(c, 60, 170 + i * ch, W - 60, 170 + i * ch); for (i = 0; i <= 7; i++) ln(c, 60 + i * cw, 170, 60 + i * cw, 170 + 6 * ch); for (i = 1; i <= n; i++) { var z = off + i - 1; c.fillText(String(i), 60 + (z % 7) * cw + 12, 170 + Math.floor(z / 7) * ch + 24); } }
    else if (p === 'stunden') { kopf(c, W, 'Stundenplan', ink); tab(60, 130, W - 60, H - 50, [0, .15, .32, .49, .66, .83], 11, ['Zeit', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag']); }
    else if (p === 'gewohn') { kopf(c, W, 'Gewohnheiten', ink); var sp = [0]; for (i = 0; i < 31; i++) sp.push(.26 + i * .74 / 31); tab(40, 130, W - 40, 130 + 25 * 46, sp, 25); c.fillStyle = ink; c.font = '700 12px "Plus Jakarta Sans",sans-serif'; c.textAlign = 'center'; for (i = 0; i < 31; i++) c.fillText(String(i + 1), 40 + (W - 80) * (.26 + (i + .5) * .74 / 31), 153); c.textAlign = 'left'; }
    else if (p === 'tabelle') tab(60, 80, W - 60, H - 60, [0, .25, .5, .75], 24);
    else if (p === 'noten') { for (y = 130; y < H - 120; y += 150) zeilen(c, 60, W - 60, y, y + 64, 16); }
    else if (p === 'besprech') { kopf(c, W, 'Besprechung', ink); c.fillStyle = ink; tx(c, 'Datum', 60, 150, 20); tx(c, 'Dabei', 420, 150, 20); ln(c, 60, 176, W - 60, 176); [['Themen', 210, .4], ['Notizen', .41, .72], ['Nächste Schritte', .73, .96]].forEach(function (b) { var y0 = b[1] < 1 ? H * b[1] : b[1]; tx(c, b[0], 60, y0 + 18, 21); zeilen(c, 60, W - 60, y0 + 64, H * b[2], 44); }); }
  };
  K.rr = function (c, x, y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  // ── Sticker (eigene Zeichnungen, 100 × 100) ──
  var ST = K.STICKER = {
    haken: '<circle cx="50" cy="50" r="42" fill="#1E9E6A"/><path d="M30 52l14 14 27-31" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>',
    kreuz: '<circle cx="50" cy="50" r="42" fill="#D64545"/><path d="M35 35l30 30M65 35L35 65" stroke="#fff" stroke-width="9" stroke-linecap="round"/>',
    stern: '<path d="M50 8l12.5 27 29.5 3.5-22 20 6 29.5L50 73 24 88l6-29.5-22-20L37.5 35z" fill="#FFC93C" stroke="#E0A106" stroke-width="3" stroke-linejoin="round"/>',
    herz: '<path d="M50 86C18 62 8 46 8 32a21 21 0 0 1 42-6 21 21 0 0 1 42 6c0 14-10 30-42 54z" fill="#EF5DA8"/>',
    wichtig: '<path d="M50 8L95 88H5z" fill="#F2A93B" stroke="#C97F12" stroke-width="3" stroke-linejoin="round"/><path d="M50 36v24" stroke="#fff" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="74" r="5.5" fill="#fff"/>',
    frage: '<circle cx="50" cy="50" r="42" fill="#8A4FD8"/><path d="M37 39c1-9 7-13 14-13 8 0 14 5 14 12 0 9-14 10-14 20" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="51" cy="73" r="5.5" fill="#fff"/>',
    idee: '<path d="M50 8a29 29 0 0 0-17 52c4 3 5 7 5 12h24c0-5 1-9 5-12A29 29 0 0 0 50 8z" fill="#FFE27A" stroke="#E0A106" stroke-width="3"/><path d="M39 80h22M42 90h16" stroke="#5B6B82" stroke-width="6" stroke-linecap="round"/>',
    pruefung: '<rect x="18" y="10" width="64" height="80" rx="9" fill="#fff" stroke="#2F66F0" stroke-width="5"/><path d="M32 34h36M32 50h36M32 66h20" stroke="#9DB6F2" stroke-width="6" stroke-linecap="round"/><path d="M60 72l8 8 16-19" fill="none" stroke="#1E9E6A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    ziel: '<circle cx="50" cy="50" r="42" fill="#fff" stroke="#D64545" stroke-width="9"/><circle cx="50" cy="50" r="23" fill="none" stroke="#D64545" stroke-width="9"/><circle cx="50" cy="50" r="7" fill="#D64545"/>',
    uhr: '<circle cx="50" cy="50" r="41" fill="#fff" stroke="#0E7C86" stroke-width="7"/><path d="M50 26v25l17 11" fill="none" stroke="#0E7C86" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    flagge: '<path d="M22 8v84" stroke="#5B6B82" stroke-width="7" stroke-linecap="round"/><path d="M26 14c18-9 30 9 52 0v38c-22 9-34-9-52 0z" fill="#D64545"/>',
    pfeil: '<path d="M10 40h44V18l38 32-38 32V60H10z" fill="#2F66F0"/>',
    knochen: '<path d="M27 38a13 13 0 1 0-16 14 13 13 0 1 0 17 17l44-31a13 13 0 1 0 17-15 13 13 0 1 0-20-13z" transform="translate(0 8)" fill="#FFF8E7" stroke="#B9A77A" stroke-width="4" stroke-linejoin="round"/>',
    muskel: '<path d="M14 70c4-34 18-50 36-52l5 13-9 8c14-5 32 2 38 18 5 16-6 29-24 29-20 0-34-4-46-16z" fill="#F0887B" stroke="#C2514A" stroke-width="4" stroke-linejoin="round"/><path d="M42 58c8-7 20-7 27 1" fill="none" stroke="#C2514A" stroke-width="4" stroke-linecap="round"/>',
    wirbel: '<g fill="#FFF8E7" stroke="#B9A77A" stroke-width="3.5"><rect x="34" y="6" width="32" height="15" rx="6"/><rect x="32" y="29" width="36" height="16" rx="6"/><rect x="30" y="53" width="40" height="17" rx="6"/><rect x="28" y="78" width="44" height="17" rx="6"/></g><g fill="#8FC1F5"><rect x="37" y="22" width="26" height="6" rx="3"/><rect x="35" y="46" width="30" height="6" rx="3"/><rect x="33" y="71" width="34" height="6" rx="3"/></g>',
    gelenk: '<path d="M36 6h28v26c0 9 8 10 8 18H28c0-8 8-9 8-18z" fill="#FFF8E7" stroke="#B9A77A" stroke-width="4"/><path d="M28 58h44c0 9-9 10-9 20v16H37V78c0-10-9-11-9-20z" fill="#FFF8E7" stroke="#B9A77A" stroke-width="4"/><path d="M28 54h44" stroke="#8FC1F5" stroke-width="7" stroke-linecap="round"/>',
    herzschlag: '<path d="M4 54h22l9-24 15 46 13-34 7 12h26" fill="none" stroke="#D64545" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    gehirn: '<path d="M48 14c-12-7-26 2-26 14-12 5-14 20-5 28-4 14 8 24 20 21 3 8 11 8 11 0z" fill="#F7B6C6" stroke="#C96F89" stroke-width="4"/><path d="M52 14c12-7 26 2 26 14 12 5 14 20 5 28 4 14-8 24-20 21-3 8-11 8-11 0z" fill="#F7B6C6" stroke="#C96F89" stroke-width="4"/>',
    lunge: '<path d="M50 8v34" stroke="#7E93B8" stroke-width="7" stroke-linecap="round"/><path d="M43 34C24 40 10 62 10 84c14 8 28 2 34-6zM57 34c19 6 33 28 33 50-14 8-28 2-34-6z" fill="#F5A9A2" stroke="#C2514A" stroke-width="4" stroke-linejoin="round"/>',
    fuss: '<path d="M34 8h26v38c0 12 28 18 30 34 1 9-4 12-12 12H32c-8 0-10-6-8-16 4-18 10-30 10-68z" fill="#FCE0CB" stroke="#C99A78" stroke-width="4" stroke-linejoin="round"/>',
    hantel: '<path d="M30 50h40" stroke="#3D4A66" stroke-width="9"/><rect x="18" y="26" width="14" height="48" rx="6" fill="#2F66F0"/><rect x="68" y="26" width="14" height="48" rx="6" fill="#2F66F0"/><rect x="6" y="36" width="11" height="28" rx="5" fill="#7FA4F8"/><rect x="83" y="36" width="11" height="28" rx="5" fill="#7FA4F8"/>',
    band: '<path d="M8 62c14-40 32 34 44-4s28-20 40-20" fill="none" stroke="#1E9E6A" stroke-width="10" stroke-linecap="round"/>',
    ball: '<circle cx="50" cy="50" r="41" fill="#5AC8D8" stroke="#0E7C86" stroke-width="4"/><path d="M14 38c24 14 48 14 72 0M14 62c24-14 48-14 72 0" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/>',
    pille: '<g transform="rotate(-40 50 50)"><rect x="12" y="33" width="76" height="34" rx="17" fill="#fff" stroke="#5B6B82" stroke-width="4"/><path d="M50 33h21a17 17 0 0 1 0 34H50z" fill="#D64545" stroke="#5B6B82" stroke-width="4"/></g>',
    steth: '<path d="M24 10v24a18 18 0 0 0 36 0V10M42 52v14a19 19 0 0 0 38 0v-8" fill="none" stroke="#3D4A66" stroke-width="7" stroke-linecap="round"/><circle cx="80" cy="47" r="10" fill="#2F66F0"/>',
    buch: '<path d="M50 24C38 14 22 12 8 16v62c14-4 30-2 42 8 12-10 28-12 42-8V16c-14-4-30-2-42 8z" fill="#EAF1FF" stroke="#2F66F0" stroke-width="5" stroke-linejoin="round"/><path d="M50 24v62" stroke="#2F66F0" stroke-width="5"/>',
    sprech: '<path d="M10 14h80a6 6 0 0 1 6 6v44a6 6 0 0 1-6 6H46L26 90V70H10a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" fill="#fff" stroke="#3D4A66" stroke-width="5" stroke-linejoin="round"/>',
    klammer: '<path d="M66 6c-20 0-12 38-30 44 18 6 10 44 30 44" fill="none" stroke="#3D4A66" stroke-width="7" stroke-linecap="round"/>',
    eins: '<circle cx="50" cy="50" r="42" fill="#2F66F0"/><path d="M41 36l12-9v47" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>',
    zwei: '<circle cx="50" cy="50" r="42" fill="#2F66F0"/><path d="M36 38c1-15 29-15 28 2-1 12-20 18-28 32h30" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>',
    drei: '<circle cx="50" cy="50" r="42" fill="#2F66F0"/><path d="M37 32c10-9 27-4 26 7 0 8-8 10-15 10 8 0 17 3 17 12 0 13-19 16-29 7" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  K.STGRUPPEN = [['Lernen', ['haken', 'kreuz', 'stern', 'herz', 'wichtig', 'frage', 'idee', 'pruefung', 'ziel', 'uhr', 'flagge', 'pfeil', 'buch', 'sprech', 'klammer', 'eins', 'zwei', 'drei']], ['Körper', ['knochen', 'muskel', 'wirbel', 'gelenk', 'herzschlag', 'gehirn', 'lunge', 'fuss']], ['Therapie', ['hantel', 'band', 'ball', 'steth', 'pille']]];
  K.stSvg = function (k) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">' + (ST[k] || '') + '</svg>'; };

  // ── Bilder (Dateien liegen außerhalb, hier nur der fertige Vorrat) ──
  var bilder = {}, warten = {};
  K.ladeBild = function (key) { return Promise.resolve(null); }; // setzt notizen.js
  K.bild = function (key, fertig) {
    var b = bilder[key]; if (b) return b.ok ? b.im : null;
    if (warten[key]) { if (fertig) warten[key].push(fertig); return null; }
    warten[key] = fertig ? [fertig] : [];
    var im = new Image(); im.onload = function () { bilder[key] = { ok: true, im: im }; var w = warten[key] || []; delete warten[key]; w.forEach(function (f) { f(); }); }; im.onerror = function () { bilder[key] = { ok: false }; delete warten[key]; };
    if (/^st:/.test(key)) im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(K.stSvg(key.slice(3)).replace('width="100" height="100"', 'width="400" height="400"'));
    else if (/^data:/.test(key)) im.src = key;
    else K.ladeBild(key).then(function (d) { if (d) im.src = d; else delete warten[key]; }, function () { delete warten[key]; });
    return null;
  };
  K.vergiss = function (key) { delete bilder[key]; };
  K.bildP = function (key) { return new Promise(function (res) { var b = K.bild(key, function () { res(K.bild(key)); }); if (b) res(b); setTimeout(function () { res(K.bild(key)); }, 12000); }); };

  // ── Zeichnen ──
  var korn = {};
  function bleistift(c, col) { // körnige Füllung für den Bleistift
    if (korn[col]) return korn[col];
    var n = document.createElement('canvas'); n.width = n.height = 96; var x = n.getContext('2d'), d = x.createImageData(96, 96), f = rgb(col), z = 7;
    for (var i = 0; i < 96 * 96; i++) { z = (z * 16807) % 2147483647; var r = z / 2147483647; d.data[i * 4] = f[0]; d.data[i * 4 + 1] = f[1]; d.data[i * 4 + 2] = f[2]; d.data[i * 4 + 3] = r < .3 ? 40 : r < .62 ? 150 : 225; }
    x.putImageData(d, 0, 0); return korn[col] = c.createPattern(n, 'repeat');
  }
  function breite(st, a, b) { // Druck → Strichbreite
    var pr = (a + b) / 200, k = st.k;
    if (k === 'kuli' || !st.pr && k !== 'pinsel') return st.w;
    if (k === 'pinsel') return Math.max(.5, st.w * (.12 + Math.pow(pr, 1.5) * 2.6));
    if (k === 'blei') return Math.max(.6, st.w * (.55 + pr * .8));
    return Math.max(.6, st.w * (.35 + pr * 1.1));
  }
  K.strich = function (c, st, dk, ab) {
    var p = st.p; if (!p || p.length < 3) return; var col = farbe(st.c, dk), j;
    c.lineCap = st.cap || 'round'; c.lineJoin = 'round'; c.setLineDash([]);
    if (st.t === 'hl') { c.save(); c.globalAlpha = dk ? .45 : .38; c.strokeStyle = st.c; c.lineWidth = st.w; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 3) c.lineTo(p[0] + .1, p[1]); for (j = 3; j < p.length; j += 3) c.lineTo(p[j], p[j + 1]); c.stroke(); c.restore(); return; }
    var fill = st.k === 'blei' ? bleistift(c, col) : col; c.strokeStyle = fill; c.fillStyle = fill;
    if (p.length === 3) { c.beginPath(); c.arc(p[0], p[1], Math.max(.6, st.w * .6), 0, PI2); c.fill(); return; }
    if (st.d) { c.lineWidth = st.w; c.setLineDash(st.d === 2 ? [.1, st.w * 2.2] : [st.w * 3.2, st.w * 2.6]); c.beginPath(); c.moveTo(p[0], p[1]); for (j = 3; j < p.length - 3; j += 3) c.quadraticCurveTo(p[j], p[j + 1], (p[j] + p[j + 3]) / 2, (p[j + 1] + p[j + 4]) / 2); c.lineTo(p[p.length - 3], p[p.length - 2]); c.stroke(); c.setLineDash([]); return; }
    for (j = Math.max(3, ab || 3); j < p.length; j += 3) {
      var x0 = p[j - 3], y0 = p[j - 2], x1 = p[j], y1 = p[j + 1]; c.lineWidth = breite(st, p[j - 1], p[j + 2]); c.beginPath();
      if (j >= 6) { c.moveTo((p[j - 6] + x0) / 2, (p[j - 5] + y0) / 2); c.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); } else { c.moveTo(x0, y0); c.lineTo((x0 + x1) / 2, (y0 + y1) / 2); }
      c.stroke();
    }
    if (!ab) { var n = p.length; c.lineWidth = breite(st, p[n - 4], p[n - 1]); c.beginPath(); c.moveTo((p[n - 6] + p[n - 3]) / 2, (p[n - 5] + p[n - 2]) / 2); c.lineTo(p[n - 3], p[n - 2]); c.stroke(); }
  };
  K.SCHRIFT = { std: ['Standard', '"Plus Jakarta Sans",system-ui,sans-serif'], serif: ['Serifen', 'Georgia,"Times New Roman",serif'], mono: ['Schreibmaschine', 'ui-monospace,Menlo,Consolas,monospace'], hand: ['Handschrift', '"Bradley Hand","Segoe Print","Comic Sans MS",cursive'] };
  K.ff = function (o) { return (K.SCHRIFT[o.ff] || [0, /^eig:/.test(o.ff || '') ? '"' + o.ff + '"' : K.SCHRIFT.std[1]])[1]; };
  function font(o) { return (o.it ? 'italic ' : '') + (o.b ? 800 : 500) + ' ' + o.z + 'px ' + K.ff(o); }
  K.umbruch = function (c, o) { // Zeilen eines Textfelds
    c.font = font(o); var max = o.w ? o.w - (o.t === 'note' ? 32 : 12) : 1e6, out = [];
    String(o.x_ || '').split('\n').forEach(function (abs) {
      var w = abs.split(/(\s+)/), z = ''; w.forEach(function (x) { if (z && c.measureText(z + x).width > max) { out.push(z); z = x.trim() ? x : ''; while (z && c.measureText(z).width > max && z.length > 1) { var n = z.length; while (n > 1 && c.measureText(z.slice(0, n)).width > max) n--; out.push(z.slice(0, n)); z = z.slice(n); } } else z += x; }); out.push(z);
    });
    return out;
  };
  var mc = null; function messC() { return mc || (mc = document.createElement('canvas').getContext('2d')); }
  K.textMass = function (o) { var L = K.umbruch(messC(), o), w = 20; if (!o.w) { L.forEach(function (l) { w = Math.max(w, messC().measureText(l).width); }); w += 12; } else w = o.w; return { w: w, h: L.length * o.z * 1.3 + 8, L: L }; };
  function text(c, o, dk, x, y, w) {
    var L = K.umbruch(c, o), lh = o.z * 1.3, pad = o.t === 'note' ? 16 : 6; c.fillStyle = farbe(o.c || '#1B2340', dk && o.t !== 'note' && !o.bg); c.textBaseline = 'top'; c.direction = /[\u0590-\u08ff]/.test(o.x_ || '') ? 'rtl' : 'ltr';
    var al = o.al || (c.direction === 'rtl' ? 'right' : 'left'); c.textAlign = al;
    var X = al === 'center' ? x + w / 2 : al === 'right' ? x + w - pad : x + pad;
    L.forEach(function (l, i) { var yy = y + (o.t === 'note' ? 16 : 4) + i * lh; c.fillText(l, X, yy); if (o.u || o.st || o.lnk) { var m = c.measureText(l).width, xs = al === 'center' ? X - m / 2 : al === 'right' ? X - m : X; c.save(); c.strokeStyle = c.fillStyle; c.lineWidth = Math.max(1, o.z / 16); c.setLineDash([]); if (o.u || o.lnk) ln(c, xs, yy + o.z * 1.05, xs + m, yy + o.z * 1.05); if (o.st) ln(c, xs, yy + o.z * .52, xs + m, yy + o.z * .52); c.restore(); } });
    c.textAlign = 'left'; c.direction = 'ltr';
  }
  // Formen: Umriss als Pfad im Kasten 0..w, 0..h
  K.FORMEN = [['linie', 'Linie'], ['pfeil', 'Pfeil'], ['doppel', 'Doppelpfeil'], ['kurve', 'Kurve'], ['rect', 'Rechteck'], ['rund', 'Abgerundet'], ['ell', 'Kreis'], ['drei', 'Dreieck'], ['raute', 'Raute'], ['para', 'Parallelogramm'], ['fuenf', 'Fünfeck'], ['sechs', 'Sechseck'], ['stern', 'Stern'], ['sprech', 'Sprechblase'], ['klammer', 'Klammer'], ['achsen', 'Achsenkreuz']];
  K.istLinie = function (o) { return o.t === 'shp' && !!o.q; };
  function formPfad(c, k, w, h) {
    var P = { rect: [0, 0, 1, 0, 1, 1, 0, 1], drei: [.5, 0, 1, 1, 0, 1], raute: [.5, 0, 1, .5, .5, 1, 0, .5], para: [.22, 0, 1, 0, .78, 1, 0, 1], sechs: [.25, 0, .75, 0, 1, .5, .75, 1, .25, 1, 0, .5] }[k], i;
    if (k === 'fuenf') { P = []; for (i = 0; i < 5; i++) P.push(.5 + .5 * Math.sin(i * PI2 / 5), .5 - .5 * Math.cos(i * PI2 / 5)); }
    if (k === 'stern') { P = []; for (i = 0; i < 10; i++) { var r = i % 2 ? .21 : .5; P.push(.5 + r * Math.sin(i * PI2 / 10), .5 - r * Math.cos(i * PI2 / 10)); } }
    if (k === 'sprech') P = [0, 0, 1, 0, 1, .74, .46, .74, .24, 1, .24, .74, 0, .74];
    c.beginPath();
    if (P) { for (i = 0; i < P.length; i += 2) c[i ? 'lineTo' : 'moveTo'](P[i] * w, P[i + 1] * h); c.closePath(); return true; }
    if (k === 'rund') { K.rr(c, 0, 0, w, h, Math.min(w, h) * .22); return true; }
    if (k === 'ell') { c.ellipse(w / 2, h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, PI2); return true; }
    if (k === 'klammer') { c.moveTo(w, 0); c.bezierCurveTo(w * .2, 0, w * .8, h / 2, 0, h / 2); c.bezierCurveTo(w * .8, h / 2, w * .2, h, w, h); return false; }
    if (k === 'achsen') { var a = Math.min(18, w * .1); c.moveTo(0, h); c.lineTo(w, h); c.moveTo(w - a, h - a * .6); c.lineTo(w, h); c.lineTo(w - a, h + a * .6); c.moveTo(0, h); c.lineTo(0, 0); c.moveTo(-a * .6, a); c.lineTo(0, 0); c.lineTo(a * .6, a); return false; }
    return false;
  }
  function spitze(c, x0, y0, x1, y1, w) { var a = Math.atan2(y1 - y0, x1 - x0), l = 9 + w * 3.2; c.beginPath(); c.moveTo(x1 - l * Math.cos(a - .46), y1 - l * Math.sin(a - .46)); c.lineTo(x1, y1); c.lineTo(x1 - l * Math.cos(a + .46), y1 - l * Math.sin(a + .46)); c.stroke(); }
  function dash(c, o) { c.setLineDash(o.d === 2 ? [.1, o.lw * 2.2] : o.d ? [o.lw * 3.2, o.lw * 2.6] : []); }
  function form(c, o, dk) {
    c.strokeStyle = farbe(o.c, dk); c.lineWidth = o.lw || 3; c.lineCap = 'round'; c.lineJoin = 'round'; dash(c, o);
    if (o.q) {
      var q = o.q, n = q.length; c.beginPath(); c.moveTo(q[0], q[1]);
      if (o.k === 'kurve' && n === 6) c.quadraticCurveTo(q[2], q[3], q[4], q[5]); else for (var i = 2; i < n; i += 2) c.lineTo(q[i], q[i + 1]);
      if (o.z_) c.closePath(); if (o.f) { c.save(); c.globalAlpha = o.fa || 1; c.fillStyle = o.f; c.fill(); c.restore(); } c.stroke(); c.setLineDash([]);
      if (o.k === 'pfeil' || o.k === 'doppel') spitze(c, q[n - 4], q[n - 3], q[n - 2], q[n - 1], c.lineWidth);
      if (o.k === 'doppel') spitze(c, q[2], q[3], q[0], q[1], c.lineWidth); return;
    }
    c.save(); c.translate(o.x, o.y); var zu = formPfad(c, o.k, o.w, o.h); if (zu && o.f) { c.save(); c.globalAlpha = o.fa || 1; c.fillStyle = o.f; c.fill(); c.restore(); } c.stroke(); c.restore(); c.setLineDash([]);
    if (o.x_) { var m = K.textMass({ x_: o.x_, z: o.z || 24, w: o.w, b: o.b, ff: o.ff }); text(c, { x_: o.x_, z: o.z || 24, w: o.w, al: 'center', c: o.tc || '#1B2340', b: o.b, ff: o.ff, bg: o.f }, dk, o.x, o.y + (o.h - m.h) / 2, o.w); }
  }
  function tape(c, o, dk) {
    var q = o.q, a = Math.atan2(q[3] - q[1], q[2] - q[0]), l = Math.hypot(q[2] - q[0], q[3] - q[1]), w = o.w, i; c.save(); c.translate(q[0], q[1]); c.rotate(a);
    c.beginPath(); c.rect(0, -w / 2, l, w);
    if (o.o) { c.setLineDash([8, 7]); c.strokeStyle = o.c; c.lineWidth = 2; c.globalAlpha = .75; c.stroke(); c.restore(); return; }
    c.fillStyle = o.c; c.fill(); c.clip(); c.fillStyle = c.strokeStyle = 'rgba(255,255,255,.55)';
    if (o.k === 1) { c.lineWidth = 6; for (i = -w; i < l + w; i += 22) ln(c, i, w / 2, i + w, -w / 2); }
    if (o.k === 2) for (i = 12; i < l; i += 24) for (var j = -w / 2 + 10; j < w / 2; j += 20) { c.beginPath(); c.arc(i, j, 4, 0, PI2); c.fill(); }
    if (o.k === 3) { c.lineWidth = 2; for (i = 14; i < l; i += 18) ln(c, i, -w / 2, i, w / 2); for (i = -w / 2 + 9; i < w / 2; i += 18) ln(c, 0, i, l, i); }
    c.restore();
  }
  K.zeichne = function (c, o, dk, neu) {
    if (o.t === 'pen' || o.t === 'hl') { K.strich(c, o, dk); return; }
    if (o.t === 'tape') { tape(c, o, dk); return; }
    c.save(); c.setLineDash([]);
    if (o.r && !o.q) { var B = K.kasten(o), cx = B[0] + B[2] / 2, cy = B[1] + B[3] / 2; c.translate(cx, cy); c.rotate(o.r); c.translate(-cx, -cy); }
    if (o.t === 'shp') form(c, o, dk);
    else if (o.t === 'txt') { var m = K.textMass(o); if (o.bg) { c.fillStyle = o.bg; K.rr(c, o.x, o.y, m.w, m.h, 8); c.fill(); } if (o.bo) { c.strokeStyle = o.bo; c.lineWidth = 2; K.rr(c, o.x, o.y, m.w, m.h, 8); c.stroke(); } text(c, o, dk, o.x, o.y, m.w); }
    else if (o.t === 'note') { c.shadowColor = 'rgba(15,27,61,.22)'; c.shadowBlur = 14; c.shadowOffsetY = 5; c.fillStyle = o.bg || '#FFE88A'; K.rr(c, o.x, o.y, o.w, o.h, 10); c.fill(); c.shadowColor = 'transparent'; c.beginPath(); c.rect(o.x, o.y, o.w, o.h); c.clip(); text(c, o, dk, o.x, o.y, o.w); }
    else if (o.t === 'img' || o.t === 'stk') { var im = K.bild(o.t === 'stk' ? 'st:' + o.k : o.src, neu); if (im) { var cr = o.cr || [0, 0, 1, 1], iw = im.naturalWidth || 400, ih = im.naturalHeight || 400; c.drawImage(im, cr[0] * iw, cr[1] * ih, cr[2] * iw, cr[3] * ih, o.x, o.y, o.w, o.h); } else if (o.t === 'img') { c.fillStyle = 'rgba(140,155,185,.18)'; K.rr(c, o.x, o.y, o.w, o.h, 8); c.fill(); } }
    else if (o.t === 'cmt') { c.fillStyle = o.ok ? '#9AA7BF' : '#F2A93B'; c.shadowColor = 'rgba(15,27,61,.25)'; c.shadowBlur = 8; K.rr(c, o.x, o.y, 40, 34, 11); c.fill(); c.beginPath(); c.moveTo(o.x + 9, o.y + 30); c.lineTo(o.x + 9, o.y + 45); c.lineTo(o.x + 24, o.y + 32); c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; ln(c, o.x + 11, o.y + 13, o.x + 29, o.y + 13); ln(c, o.x + 11, o.y + 21, o.x + 23, o.y + 21); }
    c.restore();
    if (o.lnk && o.t !== 'txt') { var b = K.box(o); c.fillStyle = '#2F66F0'; c.beginPath(); c.arc(b[2], b[1], 11, 0, PI2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; ln(c, b[2] - 4, b[1] + 4, b[2] + 4, b[1] - 4); ln(c, b[2] - 1, b[1] - 4, b[2] + 4, b[1] - 4); ln(c, b[2] + 4, b[1] - 4, b[2] + 4, b[1] + 1); }
  };
  // Reihenfolge: Textmarker unter allem anderen, sonst wie angelegt; Ebenen von unten nach oben
  K.ordnen = function (s) { return s.filter(function (o) { return o.t === 'hl'; }).concat(s.filter(function (o) { return o.t !== 'hl'; })); };
  K.sichtbar = function (pg) { var E = pg.eb; if (!E) return pg.s || []; var out = []; E.forEach(function (e, i) { if (!e.aus) out = out.concat((pg.s || []).filter(function (o) { return Math.min(o.l || 0, E.length - 1) === i; })); }); return out; };

  // ── Maße ──
  K.kasten = function (o) { // x, y, w, h ohne Drehung
    if (o.t === 'txt') { var m = K.textMass(o); return [o.x, o.y, m.w, m.h]; } if (o.t === 'cmt') return [o.x, o.y, 40, 45]; return [o.x, o.y, o.w, o.h];
  };
  K.punkte = function (o) { return o.t === 'pen' || o.t === 'hl' ? o.p : null; };
  K.box = function (o) { // umschließendes Rechteck x0,y0,x1,y1
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, p; function f(x, y) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if ((p = K.punkte(o))) { for (i = 0; i < p.length; i += 3) f(p[i], p[i + 1]); var w = o.w / 2; return [x0 - w, y0 - w, x1 + w, y1 + w]; }
    if (o.q) { for (i = 0; i < o.q.length; i += 2) f(o.q[i], o.q[i + 1]); var v = (o.t === 'tape' ? o.w : o.lw || 3) / 2 + 2; return [x0 - v, y0 - v, x1 + v, y1 + v]; }
    var b = K.kasten(o), cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, s = Math.sin(o.r || 0), c = Math.cos(o.r || 0); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { var dx = e[0] * b[2] / 2, dy = e[1] * b[3] / 2; f(cx + dx * c - dy * s, cy + dx * s + dy * c); }); return [x0, y0, x1, y1];
  };
  K.boxen = function (L) { var r = [1e9, 1e9, -1e9, -1e9]; L.forEach(function (o) { var b = K.box(o); r = [Math.min(r[0], b[0]), Math.min(r[1], b[1]), Math.max(r[2], b[2]), Math.max(r[3], b[3])]; }); return r; };
  function segD(x, y, x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0; return Math.hypot(x - x1 - t * dx, y - y1 - t * dy); }
  K.segD = segD;
  K.trifft = function (o, x, y, r) {
    var i, p; if ((p = K.punkte(o))) { var R = r + o.w / 2; if (p.length === 3) return Math.hypot(p[0] - x, p[1] - y) < R; for (i = 3; i < p.length; i += 3) if (segD(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) < R) return true; return false; }
    if (o.t === 'tape') return segD(x, y, o.q[0], o.q[1], o.q[2], o.q[3]) < r + o.w / 2;
    if (o.q) { var q = o.q, W = r + (o.lw || 3) / 2; if (o.k === 'kurve' && q.length === 6) { var P = K.linienzug(o); for (i = 2; i < P.length; i += 2) if (segD(x, y, P[i - 2], P[i - 1], P[i], P[i + 1]) < W) return true; return false; } for (i = 2; i < q.length; i += 2) if (segD(x, y, q[i - 2], q[i - 1], q[i], q[i + 1]) < W) return true; if (o.z_ && (segD(x, y, q[q.length - 2], q[q.length - 1], q[0], q[1]) < W || o.f && K.innen(x, y, q))) return true; return false; }
    var b = K.kasten(o), cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, s = Math.sin(-(o.r || 0)), c = Math.cos(-(o.r || 0)), dx = x - cx, dy = y - cy, u = dx * c - dy * s, v = dx * s + dy * c, a = b[2] / 2, h = b[3] / 2;
    if (Math.abs(u) > a + r || Math.abs(v) > h + r) return false;
    if (o.t === 'shp' && !o.f && !o.x_ && o.k !== 'achsen' && o.k !== 'klammer') { if (o.k === 'ell') { var e = Math.hypot(u / a, v / h), t = (r + 5) / Math.min(a, h); return Math.abs(e - 1) < Math.max(.12, t); } if (o.k === 'rect' || o.k === 'rund') return Math.abs(Math.abs(u) - a) < r + 6 || Math.abs(Math.abs(v) - h) < r + 6; }
    return true;
  };
  K.linienzug = function (o) { // Umriss einer Form als x,y,x,y …
    var i, P = [];
    if (o.q) { if (o.k === 'kurve' && o.q.length === 6) { for (i = 0; i <= 24; i++) { var t = i / 24, q = o.q; P.push((1 - t) * (1 - t) * q[0] + 2 * t * (1 - t) * q[2] + t * t * q[4], (1 - t) * (1 - t) * q[1] + 2 * t * (1 - t) * q[3] + t * t * q[5]); } return P; } P = o.q.slice(); if (o.z_) P.push(o.q[0], o.q[1]); return P; }
    var cx = o.x + o.w / 2, cy = o.y + o.h / 2, s = Math.sin(o.r || 0), c = Math.cos(o.r || 0), E = [], fake = { beginPath: function () {}, moveTo: function (x, y) { E.push([x, y, 1]); }, lineTo: function (x, y) { E.push([x, y]); }, closePath: function () { if (E.length) E.push([E[0][0], E[0][1]]); }, ellipse: function (x, y, a, b) { for (var k = 0; k <= 40; k++) E.push([x + a * Math.cos(k * PI2 / 40), y + b * Math.sin(k * PI2 / 40)]); }, arcTo: function (x, y) { E.push([x, y]); }, bezierCurveTo: function (a, b, d, e, x, y) { E.push([x, y]); } };
    formPfad(fake, o.k, o.w, o.h); E.forEach(function (e) { var dx = o.x + e[0] - cx, dy = o.y + e[1] - cy; P.push(cx + dx * c - dy * s, cy + dx * s + dy * c); }); return P;
  };
  K.innen = function (x, y, q) { var d = false; for (var i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > y) !== (q[j + 1] > y) && x < (q[j] - q[i]) * (y - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) d = !d; return d; };
  K.inLasso = function (o, q) { // mindestens die Hälfte liegt im Lasso
    var p = K.punkte(o), n = 0, k = 0, i; if (p) { var st = Math.max(3, Math.floor(p.length / 3 / 40) * 3); for (i = 0; i < p.length; i += st) { n++; if (K.innen(p[i], p[i + 1], q)) k++; } return k / n >= .5; }
    var b = K.box(o), x, y; for (x = 0; x <= 4; x++) for (y = 0; y <= 4; y++) { n++; if (K.innen(b[0] + (b[2] - b[0]) * x / 4, b[1] + (b[3] - b[1]) * y / 4, q)) k++; } return k / n >= .45;
  };

  // ── Verändern (liefert immer eine Kopie) ──
  function rnd(v) { return Math.round(v * 10) / 10; }
  K.schieb = function (o, dx, dy) { return K.aendere(o, function (x, y) { return [x + dx, y + dy]; }, 1, 0); };
  K.skaliere = function (o, s, ax, ay) { return K.aendere(o, function (x, y) { return [ax + (x - ax) * s, ay + (y - ay) * s]; }, s, 0); };
  K.drehe = function (o, w, cx, cy) { var s = Math.sin(w), c = Math.cos(w); return K.aendere(o, function (x, y) { var dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; }, 1, w); };
  K.aendere = function (o, f, s, w) {
    var n = K.kopie(o), i, a, p = K.punkte(o);
    if (p) { n.p = new Array(p.length); for (i = 0; i < p.length; i += 3) { a = f(p[i], p[i + 1]); n.p[i] = rnd(a[0]); n.p[i + 1] = rnd(a[1]); n.p[i + 2] = p[i + 2]; } if (s !== 1) n.w = rnd(o.w * s); return n; }
    if (o.q) { n.q = []; for (i = 0; i < o.q.length; i += 2) { a = f(o.q[i], o.q[i + 1]); n.q.push(rnd(a[0]), rnd(a[1])); } if (s !== 1) { if (o.t === 'tape') n.w = rnd(o.w * s); else n.lw = rnd((o.lw || 3) * s); } return n; }
    var b = K.kasten(o); a = f(b[0] + b[2] / 2, b[1] + b[3] / 2); var W = b[2] * s, H = b[3] * s;
    if (o.t === 'cmt') { n.x = rnd(a[0] - 20); n.y = rnd(a[1] - 22); return n; }
    if (o.z) n.z = rnd(o.z * s); if (o.w) n.w = rnd(o.w * s); if (o.h) n.h = rnd(o.h * s); if (o.lw && s !== 1) n.lw = rnd(o.lw * s);
    n.x = rnd(a[0] - W / 2); n.y = rnd(a[1] - H / 2); if (w) n.r = (o.r || 0) + w; return n;
  };

  // ── Präziser Radierer: Strich an der berührten Stelle teilen ──
  K.dicht = function (p) { var o = [p[0], p[1], p[2]]; for (var i = 3; i < p.length; i += 3) { var x0 = p[i - 3], y0 = p[i - 2], d = Math.hypot(p[i] - x0, p[i + 1] - y0), n = Math.min(400, Math.ceil(d / 5)); for (var k = 1; k <= n; k++) o.push(rnd(x0 + (p[i] - x0) * k / n), rnd(y0 + (p[i + 1] - y0) * k / n), Math.round(p[i - 1] + (p[i + 2] - p[i - 1]) * k / n)); } return o; };
  K.teile = function (o, x, y, r) { // null = nicht getroffen, sonst Liste der Reste
    if (!K.trifft(o, x, y, r)) return null;
    if (o.t === 'shp') { var z = K.linienzug(o), pp = []; for (var k = 0; k < z.length; k += 2) pp.push(z[k], z[k + 1], 50); o = { t: 'pen', k: 'kuli', c: o.c, w: o.lw || 3, d: o.d, p: pp, i: o.i, l: o.l }; }
    if (!K.punkte(o)) return null;
    var p = K.dicht(o.p), out = [], cur = [], R = r + o.w * .25;
    for (var i = 0; i < p.length; i += 3) { if (Math.hypot(p[i] - x, p[i + 1] - y) < R) { if (cur.length > 3) out.push(cur); cur = []; } else cur.push(p[i], p[i + 1], p[i + 2]); }
    if (cur.length > 3) out.push(cur); if (out.length === 1 && out[0].length === p.length) return null;
    return out.map(function (q) { return K.kopie(o, { p: q, i: K.rid() }); });
  };
  // ── Formerkennung ──
  function rdp(P, e) { if (P.length < 3) return P; var a = P[0], b = P[P.length - 1], m = 0, k = 0; for (var i = 1; i < P.length - 1; i++) { var d = segD(P[i][0], P[i][1], a[0], a[1], b[0], b[1]); if (d > m) { m = d; k = i; } } return m > e ? rdp(P.slice(0, k + 1), e).slice(0, -1).concat(rdp(P.slice(k), e)) : [a, b]; }
  function abw(P, q) { var s = 0; P.forEach(function (a) { var m = 1e9; for (var i = 2; i < q.length; i += 2) m = Math.min(m, segD(a[0], a[1], q[i - 2], q[i - 1], q[i], q[i + 1])); s += m; }); return s / P.length; }
  K.erkenne = function (p) {
    var P = [], i, len = 0; for (i = 0; i < p.length; i += 3) { P.push([p[i], p[i + 1]]); if (i) len += Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]); }
    if (P.length < 4 || len < 40) return null; var xs = P.map(function (a) { return a[0]; }), ys = P.map(function (a) { return a[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), w = x1 - x0, h = y1 - y0, D = Math.hypot(w, h), a = P[0], b = P[P.length - 1], gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (gap > len * .22) { // offen: Linie, Pfeil oder Bogen
      var R = rdp(P, D * .07); if (R.length === 2 || len / gap < 1.06) { var X = b[0], Y = b[1]; if (Math.abs(Y - a[1]) < D * .05) Y = a[1]; if (Math.abs(X - a[0]) < D * .05) X = a[0]; return { k: 'linie', q: [a[0], a[1], X, Y] }; }
      if (R.length >= 4 && R.length <= 6) { var far = 0, fi = 0; R.forEach(function (r, k) { var d = Math.hypot(r[0] - a[0], r[1] - a[1]); if (d > far) { far = d; fi = k; } }); if (fi === 1 && far > D * .75 && Math.hypot(b[0] - R[1][0], b[1] - R[1][1]) < far * .45) return { k: 'pfeil', q: [a[0], a[1], R[1][0], R[1][1]] }; }
      if (len / gap < 2.4) { var mi = P[P.length >> 1], ku = { t: 'shp', k: 'kurve', q: [a[0], a[1], 2 * mi[0] - (a[0] + b[0]) / 2, 2 * mi[1] - (a[1] + b[1]) / 2, b[0], b[1]] }, KE = abw(P, K.linienzug(ku)), RE = abw(P, R.reduce(function (o, r) { o.push(r[0], r[1]); return o; }, [])); if (KE < D * .035 && KE < RE * 1.6) return { k: 'kurve', q: ku.q }; }
      var L = R.reduce(function (o, r) { o.push(r[0], r[1]); return o; }, []); return R.length <= 7 ? { k: 'zug', q: L } : null;
    }
    if (w < 12 || h < 12) return null;
    var err = 0; P.forEach(function (q) { err += Math.abs(Math.hypot((q[0] - x0 - w / 2) / (w / 2), (q[1] - y0 - h / 2) / (h / 2)) - 1); }); err /= P.length;
    var mitte = Math.floor(P.length / 2), C = rdp(P.slice(0, mitte + 1), D * .085).slice(0, -1).concat(rdp(P.slice(mitte), D * .085)); C.pop();
    var E = C.filter(function (c, k) { var v = C[(k + C.length - 1) % C.length], n = C[(k + 1) % C.length], g = Math.abs(Math.atan2(c[1] - v[1], c[0] - v[0]) - Math.atan2(n[1] - c[1], n[0] - c[0])); if (g > Math.PI) g = PI2 - g; return g > .45; });
    var EQ = E.reduce(function (o, r) { o.push(r[0], r[1]); return o; }, []); EQ.push(EQ[0], EQ[1]); var eckig = E.length >= 3 && E.length <= 6 && abw(P, EQ) < err * Math.min(w, h) / 2 * .8 && abw(P, EQ) < D * .022;
    if (!eckig && (err < .085 || err < .13 && E.length > 4)) { if (Math.abs(w - h) < D * .11) { var d = (w + h) / 2; return { k: 'ell', x: x0 + (w - d) / 2, y: y0 + (h - d) / 2, w: d, h: d }; } return { k: 'ell', x: x0, y: y0, w: w, h: h }; }
    if (E.length === 4) { var ax = E.every(function (e, k) { var n = E[(k + 1) % 4], g = Math.abs(Math.atan2(n[1] - e[1], n[0] - e[0])) % (Math.PI / 2); return Math.min(g, Math.PI / 2 - g) < .24; }); if (ax) return { k: 'rect', x: x0, y: y0, w: Math.abs(w - h) < D * .07 ? (w + h) / 2 : w, h: Math.abs(w - h) < D * .07 ? (w + h) / 2 : h }; }
    if (E.length >= 3 && E.length <= 8) return { k: 'viel', z_: 1, q: E.reduce(function (o, r) { o.push(r[0], r[1]); return o; }, []) };
    return err < .2 ? { k: 'ell', x: x0, y: y0, w: w, h: h } : null;
  };
  // Durchkritzeln = löschen
  K.gekritzelt = function (p) { var n = p.length / 3; if (n < 14) return false; var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, len = 0, w = 0, lx = 0, ly = 0, dir = 0, i; for (i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); if (i) len += Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]); } var W = x1 - x0, H = y1 - y0, u = W >= H ? 0 : 1, mind = Math.max(W, H) * .3; lx = p[u]; for (i = 3; i < p.length; i += 3) { var d = p[i + u] - lx; if (Math.abs(d) > mind) { var s = d > 0 ? 1 : -1; if (s !== dir) { if (dir) w++; dir = s; } lx = p[i + u]; } else if (dir > 0 && d > 0 || dir < 0 && d < 0) lx = p[i + u]; } return w >= 5 && len > Math.max(W, H) * 4.2 && Math.max(W, H) > 24; };

  // Schrift begradigen: Striche zu Zeilen bündeln, jede Zeile waagerecht legen
  K.begradige = function (L) {
    var S = L.filter(function (o) { return o.t === 'pen'; }).map(function (o) { return { o: o, b: K.box(o) }; }); if (!S.length) return L;
    var hs = S.map(function (s) { return s.b[3] - s.b[1]; }).sort(function (a, b) { return a - b; }), mh = Math.max(12, hs[Math.floor(hs.length * .6)]), Z = [];
    S.sort(function (a, b) { return a.b[0] - b.b[0]; }).forEach(function (s) { var cy = (s.b[1] + s.b[3]) / 2, best = null, bd = mh * .95; Z.forEach(function (z) { var l = z[z.length - 1], d = Math.abs(cy - (l.b[1] + l.b[3]) / 2); if (s.b[0] - l.b[2] < mh * 9 && d < bd) { bd = d; best = z; } }); if (best) best.push(s); else Z.push([s]); });
    var neu = {}; Z.forEach(function (z) { if (z.length < 2) return; var n = z.length, mx = 0, my = 0; z.forEach(function (s) { mx += (s.b[0] + s.b[2]) / 2; my += s.b[3]; }); mx /= n; my /= n; var a = 0, q = 0; z.forEach(function (s) { var x = (s.b[0] + s.b[2]) / 2 - mx; a += x * (s.b[3] - my); q += x * x; }); var k = q ? a / q : 0; if (Math.abs(k) > .6) return; z.forEach(function (s) { var x = (s.b[0] + s.b[2]) / 2 - mx; neu[s.o.i] = K.schieb(s.o, 0, -k * x); }); });
    return L.map(function (o) { return neu[o.i] || o; });
  };
  // Schrift neu umbrechen: Wörter an neue Breite anpassen
  K.umfliesse = function (L, breiteNeu) {
    var S = L.filter(function (o) { return o.t === 'pen' || o.t === 'hl'; }).map(function (o) { return { o: o, b: K.box(o) }; }); if (S.length < 2) return L; var B = K.boxen(S.map(function (s) { return s.o; })), hs = S.map(function (s) { return s.b[3] - s.b[1]; }).sort(function (a, b) { return a - b; }), mh = Math.max(14, hs[Math.floor(hs.length * .7)]), Z = [];
    S.sort(function (a, b) { return a.b[1] + a.b[3] - b.b[1] - b.b[3]; }).forEach(function (s) { var cy = (s.b[1] + s.b[3]) / 2, z = Z.filter(function (q) { return Math.abs(q.cy - cy) < mh * .8; })[0]; if (z) { z.L.push(s); z.cy = (z.cy * (z.L.length - 1) + cy) / z.L.length; } else Z.push({ cy: cy, L: [s] }); }); Z.sort(function (a, b) { return a.cy - b.cy; });
    var W = [], lh = Z.length > 1 ? (Z[Z.length - 1].cy - Z[0].cy) / (Z.length - 1) : mh * 1.8; Z.forEach(function (z) { var cur = null; z.L.sort(function (a, b) { return a.b[0] - b.b[0]; }).forEach(function (s) { if (cur && s.b[0] - cur.x1 < mh * .42) { cur.L.push(s); cur.x1 = Math.max(cur.x1, s.b[2]); } else { cur = { L: [s], x0: s.b[0], x1: s.b[2], cy: z.cy }; W.push(cur); } }); });
    var x = B[0], y = Z[0].cy, gap = mh * .7, neu = {}; W.forEach(function (w) { var b = w.x1 - w.x0; if (x > B[0] && x + b > B[0] + breiteNeu) { x = B[0]; y += lh; } w.L.forEach(function (s) { neu[s.o.i] = K.schieb(s.o, x - w.x0, y - w.cy); }); x += b + gap; });
    return L.map(function (o) { return neu[o.i] || o; });
  };

  // ── PDF schreiben (Seiten als Bild, dazu unsichtbar nichts – klein und überall lesbar) ──
  K.pdf = function (S) { // [{jpg:Uint8Array,w,h (px),pw,ph (pt)}]
    var te = new TextEncoder(), parts = [], len = 0, off = []; function w(x) { var b = typeof x === 'string' ? te.encode(x) : x; parts.push(b); len += b.length; } function obj(n, f) { off[n] = len; w(n + ' 0 obj\n'); f(); w('\nendobj\n'); }
    w('%PDF-1.4\n%\u00e2\u00e3\n'); var N = S.length; obj(1, function () { w('<</Type/Catalog/Pages 2 0 R>>'); }); obj(2, function () { w('<</Type/Pages/Count ' + N + '/Kids[' + S.map(function (_, i) { return 3 + i * 3 + ' 0 R'; }).join(' ') + ']>>'); });
    S.forEach(function (s, i) { var a = 3 + i * 3; obj(a, function () { w('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + s.pw + ' ' + s.ph + ']/Resources<</XObject<</I ' + (a + 1) + ' 0 R>>>>/Contents ' + (a + 2) + ' 0 R>>'); }); obj(a + 1, function () { w('<</Type/XObject/Subtype/Image/Width ' + s.w + '/Height ' + s.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + s.jpg.length + '>>stream\n'); w(s.jpg); w('\nendstream'); }); obj(a + 2, function () { var t = 'q ' + s.pw + ' 0 0 ' + s.ph + ' 0 0 cm /I Do Q'; w('<</Length ' + t.length + '>>stream\n' + t + '\nendstream'); }); });
    var x = len, n = 3 + N * 3; w('xref\n0 ' + n + '\n0000000000 65535 f \n'); for (var i = 1; i < n; i++) w(('0000000000' + off[i]).slice(-10) + ' 00000 n \n'); w('trailer<</Size ' + n + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF'); return new Blob(parts, { type: 'application/pdf' });
  };

  // ── Änderungen als kleine Pakete (Rückgängig, gemeinsames Schreiben) ──
  K.META = ['paper', 'pc', 'bm', 'eb', 'w', 'h', 'tx', 'img', 'dt', 'doc', 'inf'];
  K.unterschied = function (A, B) {
    var P = {}, a = {}, leer = true; A.forEach(function (p) { a[p.i] = p; }); var oa = A.map(function (p) { return p.i; }).join(), ob = B.map(function (p) { return p.i; }).join(); if (oa !== ob) { P.ord = ob.split(','); P.add = {}; B.forEach(function (p) { if (!a[p.i]) P.add[p.i] = p; }); leer = false; }
    B.forEach(function (p) { var v = a[p.i]; if (!v || v === p) return; if (v.s !== p.s) { var m = {}, up = [], del = []; (v.s || []).forEach(function (o) { m[o.i] = o; }); (p.s || []).forEach(function (o, i) { if (m[o.i] !== o) up.push([i, o]); delete m[o.i]; }); del = Object.keys(m); var ra = (v.s || []).map(function (o) { return o.i; }).filter(function (i) { return !m[i]; }).join(), rb = (p.s || []).map(function (o) { return o.i; }).filter(function (i) { return ra.indexOf(i) >= 0; }).join(); (P.o = P.o || {})[p.i] = { up: up, del: del }; if (ra !== rb) P.o[p.i].seq = (p.s || []).map(function (o) { return o.i; }); leer = false; }
      K.META.forEach(function (k) { if (JSON.stringify(v[k]) !== JSON.stringify(p[k])) { P.pm = P.pm || {}; (P.pm[p.i] = P.pm[p.i] || {})[k] = p[k] === undefined ? null : p[k]; leer = false; } }); });
    return leer ? null : P;
  };
  K.wende = function (S, P) {
    var m = {}; S.forEach(function (p) { m[p.i] = p; }); if (P.add) Object.keys(P.add).forEach(function (k) { if (!m[k]) m[k] = P.add[k]; });
    if (P.ord) { var ord = P.ord.filter(function (k) { return m[k]; }); S = ord.map(function (k) { return m[k]; }); }
    return S.map(function (p) { var o = P.o && P.o[p.i], q = P.pm && P.pm[p.i]; if (!o && !q) return p; var n = K.kopie(p); if (q) Object.keys(q).forEach(function (k) { if (q[k] === null) delete n[k]; else n[k] = q[k]; });
      if (o) { var d = {}, up = {}, da = {}; o.del.forEach(function (i) { d[i] = 1; }); o.up.forEach(function (u) { up[u[1].i] = u[1]; }); var s = (p.s || []).filter(function (x) { return !d[x.i]; }).map(function (x) { da[x.i] = 1; return up[x.i] || x; }); o.up.forEach(function (u) { if (!da[u[1].i]) s.splice(Math.min(u[0], s.length), 0, u[1]); }); if (o.seq) { var ix = {}; o.seq.forEach(function (i, k) { ix[i] = k; }); s = s.map(function (x, k) { return [ix[x.i] == null ? 1e6 + k : ix[x.i], x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); } n.s = s; } return n; });
  };

  // ── Textdokument säubern (auch Inhalte von anderen): nur erlaubte Elemente, keine Skripte ──
  var OK = { P: 1, H1: 1, H2: 1, H3: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, UL: 1, OL: 1, LI: 1, BR: 1, DIV: 1, SPAN: 1, TABLE: 1, TBODY: 1, THEAD: 1, TR: 1, TD: 1, TH: 1, IMG: 1, A: 1, BLOCKQUOTE: 1, HR: 1, MARK: 1, FONT: 1, SUB: 1, SUP: 1 };
  K.saubere = function (html) {
    var d = new DOMParser().parseFromString('<body>' + String(html || '') + '</body>', 'text/html');
    (function geh(n) { [].slice.call(n.childNodes).forEach(function (k) {
      if (k.nodeType === 3) return; if (k.nodeType !== 1) { k.remove(); return; }
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META|SVG|MATH|TEMPLATE|FORM|INPUT|BUTTON|TEXTAREA|SELECT)$/i.test(k.nodeName)) { k.remove(); return; }
      geh(k); if (!OK[k.nodeName]) { while (k.firstChild) n.insertBefore(k.firstChild, k); k.remove(); return; }
      [].slice.call(k.attributes).forEach(function (a) { var ok = a.name === 'data-k' && /^[\w\/.-]+$/.test(a.value) || a.name === 'data-h' && /^[01]$/.test(a.value) || a.name === 'href' && /^https?:\/\//i.test(a.value) || /^(colspan|rowspan|size)$/.test(a.name) && /^\d+$/.test(a.value) || a.name === 'color' && /^#?[\w]+$/.test(a.value) || a.name === 'class' && /^(cl|zz)$/.test(a.value); if (a.name === 'style') { var st = a.value.split(';').filter(function (s) { return /^\s*(text-align|color|background-color|font-weight|font-style|text-decoration|text-decoration-line|font-size)\s*:\s*[\w\s#%.,()-]+$/i.test(s) && !/url|expression/i.test(s); }).join(';'); if (st) k.setAttribute('style', st); else k.removeAttribute('style'); return; } if (!ok) k.removeAttribute(a.name); });
      if (k.nodeName === 'A') { k.setAttribute('target', '_blank'); k.setAttribute('rel', 'noopener'); } if (k.nodeName === 'IMG' && !k.getAttribute('data-k')) k.remove();
    }); })(d.body); return d.body.innerHTML;
  };
})();
