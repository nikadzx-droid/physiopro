// PhysioPro – Wochenplan der Übungen (gemeinsam für Physio- und Patienten-App)
// Jede Übung kann ein Feld „wd“ haben: { "0": "3 × 12", "3": "3 × 10" } = Wochentag (0 = Montag … 6 = Sonntag) → Sätze an diesem Tag.
// Ohne „wd“ gilt eine Übung jeden Tag (alte Pläne bleiben dadurch unverändert). „rd“ = Ruhetage des Plans, z. B. [6].
(function () {
  'use strict';
  function idx(d) { return ((d || new Date()).getDay() + 6) % 7; }
  function L(items) { return Array.isArray(items) ? items.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function ruhe(items) { var o = {}; L(items).forEach(function (x) { (Array.isArray(x.rd) ? x.rd : []).forEach(function (d) { o[d] = 1; }); }); return Object.keys(o).map(Number).sort(); }
  function weekly(items) { return L(items).some(function (x) { return !!x.wd; }) || ruhe(items).length > 0; }
  function on(x, i) { return !x.wd || x.wd[i] != null; }
  function forDay(items, i) {
    if (ruhe(items).indexOf(i) >= 0) return [];
    return L(items).filter(function (x) { return on(x, i); }).map(function (x) { return x.wd && x.wd[i] ? Object.assign({}, x, { sets: x.wd[i] }) : x; });
  }
  function free(items, i) { return L(items).length > 0 && weekly(items) && !forDay(items, i).length; }
  // Wochentage, an denen eine Übung wirklich dran ist
  function daysOf(items, x) { var r = ruhe(items), o = []; for (var i = 0; i < 7; i++) if (on(x, i) && r.indexOf(i) < 0) o.push(i); return o; }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  // Tage-Serie: Ruhetage unterbrechen die Serie nicht (zählen aber auch nicht mit)
  function streak(days, items) {
    var n = 0, d = new Date(); d.setHours(12, 0, 0, 0);
    for (var k = 0; k < 400; k++) {
      if (days[key(d)]) n++; else if (k > 0 && !free(items, idx(d))) break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function best(days, items) {
    var b = 0, run = 0, prev = null;
    Object.keys(days).sort().forEach(function (s) {
      var x = new Date(s + 'T12:00:00'), ok = !!prev;
      if (prev) { var c = new Date(prev); c.setDate(c.getDate() + 1); while (key(c) < s) { if (!free(items, idx(c))) { ok = false; break; } c.setDate(c.getDate() + 1); } }
      run = ok ? run + 1 : 1; prev = x; if (run > b) b = run;
    });
    return b;
  }
  window.PPWoche = { idx: idx, ruhe: ruhe, weekly: weekly, forDay: forDay, free: free, daysOf: daysOf, streak: streak, best: best };
})();
