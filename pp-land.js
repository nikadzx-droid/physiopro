// PhysioPro – Länder für Physio- und Patienten-App: Währung, Postleitzahl, Adresssuche
// Land, Währung und Zeitzone stehen bei jeder Leistung im Profil (services: { …, land, cur, tz }), fehlen sie, gilt Deutschland/Euro
(function () {
  'use strict';
  // Name, Währung, Muster der Postleitzahl (null = keine nötig), Beispiel
  var L = {
    DE: ['Deutschland', 'EUR', /^\d{5}$/, '47798'], AT: ['Österreich', 'EUR', /^\d{4}$/, '1010'], CH: ['Schweiz', 'CHF', /^\d{4}$/, '8001'],
    FR: ['Frankreich', 'EUR', /^\d{5}$/, '75001'], IT: ['Italien', 'EUR', /^\d{5}$/, '00184'], ES: ['Spanien', 'EUR', /^\d{5}$/, '28001'],
    PL: ['Polen', 'PLN', /^\d{2}-\d{3}$/, '00-001'], TR: ['Türkei', 'TRY', /^\d{5}$/, '34000'], UA: ['Ukraine', 'UAH', /^\d{5}$/, '01001'],
    RU: ['Russland', 'RUB', /^\d{6}$/, '101000'], GE: ['Georgien', 'GEL', /^\d{4}$/, '0105'],
    GB: ['Großbritannien', 'GBP', /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/, 'SW1A 1AA'], US: ['USA', 'USD', /^\d{5}(-\d{4})?$/, '10001'],
    SA: ['Saudi-Arabien', 'SAR', /^\d{5}(-\d{4})?$/, '11564'], AE: ['Vereinigte Arabische Emirate', 'AED', null, ''], EG: ['Ägypten', 'EGP', /^\d{5}(\d{2})?$/, '11511'],
    XX: ['Anderes Land', 'EUR', null, '']
  };
  var W = ['EUR', 'CHF', 'USD', 'GBP', 'PLN', 'TRY', 'UAH', 'RUB', 'GEL', 'SAR', 'AED', 'EGP', 'MAD', 'TND', 'DZD', 'JOD', 'QAR', 'KWD', 'BHD', 'OMR', 'IQD', 'SEK', 'NOK', 'DKK', 'CZK', 'HUF', 'RON', 'AMD', 'AZN', 'KZT', 'CAD', 'AUD'];
  var ZONE = { Berlin: 'DE', Busingen: 'DE', Vienna: 'AT', Zurich: 'CH', Paris: 'FR', Rome: 'IT', Madrid: 'ES', Canary: 'ES', Ceuta: 'ES', Warsaw: 'PL', Istanbul: 'TR', Kiev: 'UA', Kyiv: 'UA', Moscow: 'RU', Kaliningrad: 'RU', Samara: 'RU', Yekaterinburg: 'RU', Novosibirsk: 'RU', Krasnoyarsk: 'RU', Vladivostok: 'RU', Tbilisi: 'GE', London: 'GB', New_York: 'US', Chicago: 'US', Denver: 'US', Los_Angeles: 'US', Phoenix: 'US', Riyadh: 'SA', Dubai: 'AE', Cairo: 'EG' };
  function zone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } }
  window.ppLand = {
    L: L, waehrungen: W, zone: zone,
    hier: function () { return ZONE[zone().split('/').pop()] || ''; },
    // Schreibweise angleichen (Großbuchstaben, polnischer Bindestrich, britisches Leerzeichen, arabische Ziffern)
    plz: function (land, z) {
      z = String(z || '').replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; }).trim().toUpperCase();
      if (land === 'PL') z = z.replace(/^(\d{2})\s?(\d{3})$/, '$1-$2');
      if (land === 'GB') z = z.replace(/\s+/g, '').replace(/^(.+)(\d[A-Z]{2})$/, '$1 $2');
      return z;
    },
    plzOk: function (land, z) { var m = (L[land] || L.XX)[2]; return m ? m.test(z) : String(z).length <= 12; },
    von: function (x) { var s = ((x && x.services) || []).filter(function (y) { return y && (y.land || y.cur); })[0] || {}; return { land: L[s.land] ? s.land : 'DE', cur: /^[A-Z]{3}$/.test(s.cur || '') ? s.cur : 'EUR', tz: /^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(s.tz || '') ? s.tz : 'Europe/Berlin' }; },
    geld: function (n, cur, loc) {
      n = +n || 0; cur = cur || 'EUR'; var d = n % 1 ? 2 : 0;
      if (cur === 'GEL') return n.toFixed(d).replace('.', ',') + ' ₾';
      try { return new Intl.NumberFormat(loc || 'de-DE', { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d }).format(n); } catch (e) { return n.toFixed(d) + ' ' + cur; }
    },
    // Ort suchen: erst im passenden Land, dann überall
    suche: function (q, laender, lang) {
      var u = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q), H = { headers: { 'Accept-Language': lang || 'de' } };
      var cc = (laender || []).filter(function (l) { return l && l !== 'XX' && L[l]; }).join(',').toLowerCase();
      function hol(x) { return fetch(x, H).then(function (r) { return r.json(); }).catch(function () { return []; }); }
      return (cc ? hol(u + '&countrycodes=' + cc) : Promise.resolve([])).then(function (j) { return j && j[0] ? j : hol(u); }).then(function (j) { return j && j[0] ? { lat: parseFloat(j[0].lat), lng: parseFloat(j[0].lon) } : null; });
    }
  };
})();
