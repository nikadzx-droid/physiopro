// PhysioPro – Preise der Mitgliedschaft in der Währung der eingestellten Sprache anzeigen
// EU-Sprachen: Euro. Kurse: /kurse.json (täglich mit wissen/build.mjs aktualisiert). Ohne Kurs bleibt der Preis in Euro.
(function () {
  'use strict';
  var NACH = { 'de-CH': 'CHF', en: 'USD', tr: 'TRY', uk: 'UAH', ru: 'RUB', ka: 'GEL', ar: 'USD' };
  // Arabisch und Englisch gehören zu vielen Ländern: Zeitzone des Geräts entscheidet mit
  var ZONE = { ar: { Dubai: 'AED', Riyadh: 'SAR', Cairo: 'EGP', Casablanca: 'MAD', Tunis: 'TND', Algiers: 'DZD', Amman: 'JOD', Qatar: 'QAR', Kuwait: 'KWD', Bahrain: 'BHD', Muscat: 'OMR', Baghdad: 'IQD' }, en: { London: 'GBP' } };
  var K = null, l = (window.ppLang && ppLang.lang) || 'de', loc = (window.ppLang && ppLang.locale) || 'de-DE', w = NACH[l] || 'EUR';
  try { var z = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').split('/').pop(); if (ZONE[l] && ZONE[l][z]) w = ZONE[l][z]; } catch (e) {}
  if (w !== 'EUR') {
    try { K = JSON.parse(localStorage.getItem('pp_kurse') || 'null'); } catch (e) {}
    fetch('/kurse.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { if (d && d.kurse) { K = d; try { localStorage.setItem('pp_kurse', JSON.stringify(d)); } catch (e) {} } }).catch(function () {});
  }
  function kurs() { return w !== 'EUR' && K && K.kurse && K.kurse[w] > 0 ? K.kurse[w] : 0; }
  function euro(e) { return String(e).replace('.', ',') + ' €'; }
  // ppGeld(19) → „19 €“ oder „≈ 52 ₾“
  window.ppGeld = function (e) {
    var k = kurs(); if (!k) return euro(e);
    var v = e * k, n = v === 0 || v >= 20 ? 0 : 2;
    try { if (w === 'GEL') return (e ? '≈ ' : '') + v.toFixed(n).replace('.', ',') + ' ₾'; return (e ? '≈ ' : '') + new Intl.NumberFormat(loc, { style: 'currency', currency: w, currencyDisplay: 'narrowSymbol', minimumFractionDigits: n, maximumFractionDigits: n }).format(v); } catch (x) { return euro(e); }
  };
  window.ppGeldHtml = function (e) { return '<span data-notr="1" dir="auto">' + window.ppGeld(e) + '</span>'; };
  // Hinweis unter umgerechneten Preisen, sonst leer
  window.ppGeldNote = function (grund) { return kurs() ? 'Umgerechnet zum Tageskurs. Grundpreis: ' + grund + '. Den genauen Betrag siehst du vor dem Bezahlen bei Stripe.' : ''; };
})();
