// Bewegungsanalyse ↔ Übungsbibliothek
// Es werden nur Übungen erkannt, die in der Bibliothek stehen (Physio: eigene Übungsbibliothek,
// Patient:in: der eigene Übungsplan). Neue Übungen in der Bibliothek sind automatisch dabei.
(function () {
  var RX = [
    ['lunge', /ausfallschritt|lunge|split[- ]?(squat|jump)|step[- ]?up|aufsteigen|stufe/i],
    ['squat', /kniebeug|squat|hocke|wandsitz|wall ?sit|goblet|sit[- ]?to[- ]?stand|aufstehen|sumo/i],
    ['hinge', /kreuzheben|deadlift|hüftbeug|hip ?hinge|good ?morning|rdl|einbeinig.*heben/i],
    ['pushup', /liegestütz|push[- ]?up|wand-?liegestütz/i],
    ['bridge', /brücke|bridge|beckenheb|glute/i],
    ['plank', /plank|unterarmstütz|seitstütz|hollow|hohlkörper/i],
    ['curl', /bizeps|curl/i],
    ['lateral', /seitheb|lateral ?raise|arme? seitlich/i],
    ['frontal', /frontheb|front ?raise|schulterflexion|arme? nach vorn/i],
    ['press', /schulterdrück|schulterpresse|überkopf|shoulder ?press|overhead|drücken über/i],
    ['kneeext', /knie.*(streck|extension|beug.*sitz)|beinstreck|knee ?ext|quadrizeps anspann|quad ?set/i]
  ];
  function pattern(u) { var s = (u.name || '') + ' ' + (u.cat || ''); for (var i = 0; i < RX.length; i++) if (RX[i][1].test(u.name || '')) return RX[i][0]; for (i = 0; i < RX.length; i++) if (RX[i][1].test(s)) return RX[i][0]; return 'generic'; }
  function read() {
    var src = [];
    try {
      var role = document.documentElement.getAttribute('data-role');
      // Physio: ganze Übungsbibliothek · Patient:in: NUR die Übungen aus dem eigenen Plan
      if (role === 'physio') { src = JSON.parse(localStorage.getItem('physio_uebungen') || '[]'); if (!src.length) src = JSON.parse(localStorage.getItem('pp_ba_ex') || '[]'); }
      else src = JSON.parse(localStorage.getItem('pp_ba_ex') || '[]');
    } catch (e) { src = []; }
    var seen = {}, out = [];
    (src || []).forEach(function (u) { var n = u && String(u.name || '').trim(); if (!n || seen[n.toLowerCase()]) return; seen[n.toLowerCase()] = 1; out.push({ name: n, cat: u.cat || '', pattern: pattern(u) }); });
    out.sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
    return out;
  }
  var L = window.BALIB = {
    items: [], chosen: {},
    refresh: function () { L.items = read(); L.allowed = {}; L.items.forEach(function (x) { L.allowed[x.pattern] = 1; }); L.allowed.generic = 1; return L.items; },
    has: function () { return L.items.length > 0; },
    // Patient:in ohne Übungsplan → keine Analyse möglich
    locked: function () { return document.documentElement.getAttribute('data-role') !== 'physio' && !L.items.length; },
    // Erkannte Bewegung → nur zulassen, wenn eine passende Übung in der Bibliothek steht
    filter: function (p) { if (!p || !L.has()) return p; return L.allowed[p] ? p : 'generic'; },
    // Anzeigename: gewählte oder erste passende Übung aus der Bibliothek
    nameFor: function (p) { if (!L.has() || !p || p === 'generic') return null; if (L.chosen[p]) return L.chosen[p]; var m = L.items.filter(function (x) { return x.pattern === p; }); return m.length === 1 ? m[0].name : null; }
  };
  L.refresh();
})();
