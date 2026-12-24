// PhysioPro – Rechnungen: in PhysioPro selbst schreiben oder ein Rechnungsprogramm des Landes öffnen
// Auswahl in physio_rechn_einst: { prog: 'app' | 'ext', land, name, url, waehrung, hinweis }
(function () {
  'use strict';
  var KEY = 'physio_rechn_einst';
  var LAND = {
    DE: ['Deutschland', 'EUR', [['Lexware Office', 'https://app.lexware.de/dashboard'], ['sevdesk', 'https://sevdesk.de/']]],
    AT: ['Österreich', 'EUR', [['FreeFinance', 'https://www.freefinance.at/'], ['sevdesk', 'https://sevdesk.at/']]],
    CH: ['Schweiz', 'CHF', [['bexio', 'https://www.bexio.com/'], ['Klara', 'https://www.klara.ch/']]],
    FR: ['Frankreich', 'EUR', [['Indy', 'https://www.indy.fr/'], ['Abby', 'https://abby.fr/'], ['Pennylane', 'https://www.pennylane.com/fr']]],
    IT: ['Italien', 'EUR', [['Fatture in Cloud', 'https://www.fattureincloud.it/'], ['Aruba Fatturazione', 'https://fatturazioneelettronica.aruba.it/']]],
    ES: ['Spanien', 'EUR', [['Holded', 'https://www.holded.com/es'], ['Quipu', 'https://getquipu.com/es']]],
    PL: ['Polen', 'PLN', [['inFakt', 'https://www.infakt.pl/'], ['wFirma', 'https://wfirma.pl/']]],
    TR: ['Türkei', 'TRY', [['Paraşüt', 'https://www.parasut.com/']]],
    UA: ['Ukraine', 'UAH', [['Вчасно', 'https://vchasno.ua/'], ['Taxer', 'https://taxer.ua/']]],
    RU: ['Russland', 'RUB', [['Мой налог', 'https://lknpd.nalog.ru/'], ['Контур.Эльба', 'https://e-kontur.ru/']]],
    GE: ['Georgien', 'GEL', [['RS.ge', 'https://rs.ge/'], ['Balance', 'https://balance.ge/']]],
    GB: ['Großbritannien', 'GBP', [['QuickBooks', 'https://quickbooks.intuit.com/uk/'], ['FreeAgent', 'https://www.freeagent.com/'], ['Xero', 'https://www.xero.com/uk/']]],
    US: ['USA', 'USD', [['QuickBooks', 'https://quickbooks.intuit.com/'], ['FreshBooks', 'https://www.freshbooks.com/']]],
    SA: ['Saudi-Arabien', 'SAR', [['Qoyod', 'https://www.qoyod.com/'], ['Daftra', 'https://www.daftra.com/']]],
    AE: ['Vereinigte Arabische Emirate', 'AED', [['Wafeq', 'https://www.wafeq.com/']]],
    EG: ['Ägypten', 'EGP', [['Daftra', 'https://www.daftra.com/']]],
    XX: ['Anderes Land', 'EUR', []]
  };
  var WAE = ppLand.waehrungen;
  var VON = { de: 'DE', 'de-CH': 'CH', fr: 'FR', it: 'IT', es: 'ES', en: 'US', pl: 'PL', tr: 'TR', uk: 'UA', ru: 'RU', ka: 'GE', ar: 'SA' };
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get() { try { var e = JSON.parse(localStorage.getItem(KEY) || 'null'); return e && e.prog && LAND[e.land] ? e : null; } catch (x) { return null; } }
  function sicher(u) { try { var x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u); return x.protocol === 'https:' && x.hostname.indexOf('.') > 0 ? x.href : ''; } catch (e) { return ''; } }
  function vonProfil() { try { var t = window.ppMyProfile && ppMyProfile(); return t && t.services ? ppLand.von(t) : null; } catch (e) { return null; } }
  function land() { var e = get(), p = e ? null : vonProfil(); return e ? e.land : p ? p.land : 'DE'; }
  var api = window.ppRechn = {
    app: function () { var e = get(); return !!e && e.prog === 'app'; },
    gewaehlt: function () { return !!get(); },
    name: function () { var e = get(); return e && e.prog === 'ext' ? e.name : ''; },
    url: function () { var e = get(); return e && e.prog === 'ext' ? sicher(e.url) : ''; },
    land: land,
    deutsch: function () { return /^(DE|AT|CH)$/.test(land()); },
    waehrung: function () { var e = get(), p; if (e && e.waehrung) return e.waehrung; p = vonProfil(); return p ? p.cur : 'EUR'; },
    // Land oder Währung im Profil geändert → Rechnungen ziehen mit
    profil: function (l, w) { var e = get(); if (!e || (e.pw === w && e.pl === l)) return; if (e.pw && e.pw !== w) e.waehrung = w; if (e.pl && e.pl !== l && e.prog === 'app') e.land = l; e.pw = w; e.pl = l; localStorage.setItem(KEY, JSON.stringify(e)); },
    zeichen: function () { return api.geld(0).replace(/[\d.,\s\u00a0]/g, ''); },
    hinweis: function () { var e = get(); return e && e.hinweis || ''; },
    geld: function (n, w) { w = w || api.waehrung(); if (w === 'GEL') return (+n || 0).toFixed(2).replace('.', ',') + ' ₾'; try { return new Intl.NumberFormat(api.deutsch() ? 'de-DE' : (window.ppLang && ppLang.locale) || 'de-DE', { style: 'currency', currency: w || api.waehrung(), currencyDisplay: 'narrowSymbol' }).format(+n || 0); } catch (e) { return (+n || 0).toFixed(2) + ' ' + (w || api.waehrung()); } }
  };
  function link(u) { var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-ppf-lex', '1'); document.body.appendChild(a); a.click(); a.remove(); }
  // Alle Rechnungs-Knöpfe laufen hier durch. neu = gleich eine neue Rechnung anlegen, patient = Nummer in der Patientenliste
  window.ppRechnung = function (neu, patient) {
    if (!get()) { wahl(function () { window.ppRechnung(neu, patient); }); return; }
    if (!api.app()) { var u = api.url(); if (u) link(u); else wahl(); return; }
    if (typeof patient === 'number') { try { closePatientDetail(); } catch (e) {} createRechnungFromPatient(patient); return; }
    showPage('rechnungen'); if (neu) openRechnungModal();
  };
  var css = '.rwx{position:fixed;inset:0;z-index:9000;background:rgba(11,20,45,.5);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto}.rwx form{background:var(--white,#fff);color:var(--text,#1B2230);border-radius:22px;width:100%;max-width:480px;max-height:92vh;overflow:auto;padding:20px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px}' +
    '.rwx h2{margin:0;font-size:1.25rem}.rwx p{margin:0;color:var(--muted);font-size:.88rem;line-height:1.45}.rwx .f{display:flex;flex-direction:column;gap:5px;font-weight:700;font-size:.88rem}.rwx select,.rwx .f input{min-height:46px;width:100%;box-sizing:border-box;font-size:16px}' +
    '.rwx .o{display:flex;gap:12px;align-items:center;border:1.5px solid var(--border);border-radius:14px;padding:12px 14px;cursor:pointer;min-height:48px;box-sizing:border-box}.rwx .o input{width:20px;height:20px;margin:0;flex:none;accent-color:#2F66F0}.rwx .o:has(input:checked){border-color:#2F66F0}.rwx .o b{display:block}.rwx .o small{color:var(--muted)}' +
    '.rwx .b{display:flex;gap:10px;justify-content:flex-end;margin-top:4px}.rwx .b .btn{min-height:46px}.rwx .e{color:#B42318;font-weight:700;font-size:.88rem}.rwx .e:empty,.rwx [hidden]{display:none}#rwx-leiste{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;font-size:.9rem}';
  function wahl(danach) {
    var alt = document.querySelector('.rwx'); if (alt) alt.remove();
    var vp = vonProfil(), e = get() || (vp ? { land: vp.land, waehrung: vp.cur } : null) || { land: ppLand.hier() || VON[(window.ppLang && ppLang.lang) || 'de'] || 'DE' }, o = document.createElement('div'); o.className = 'rwx';
    var W = { land: e.land, wert: e.prog === 'app' ? 'app' : e.prog === 'ext' ? (LAND[e.land][2].some(function (p) { return p[1] === e.url; }) ? e.url : 'eigen') : 'app', waehrung: e.waehrung || LAND[e.land][1] };
    function opt(v, t, s, notr) { return '<label class="o"><input type="radio" name="rwp" value="' + esc(v) + '"' + (W.wert === v ? ' checked' : '') + '><span><b' + (notr ? ' data-notr="1"' : '') + '>' + esc(t) + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></label>'; }
    function mal() {
      o.innerHTML = '<form novalidate role="dialog" aria-modal="true" aria-labelledby="rwx-t"><h2 id="rwx-t">Wie schreibst du Rechnungen?</h2><p>Du kannst das jederzeit wieder ändern.</p>' +
        '<label class="f"><span>Land</span><select id="rwx-l">' + Object.keys(LAND).map(function (k) { return '<option value="' + k + '"' + (k === W.land ? ' selected' : '') + '>' + LAND[k][0] + '</option>'; }).join('') + '</select></label>' +
        opt('app', 'In PhysioPro', 'Rechnung schreiben, als PDF speichern, bezahlt abhaken') +
        LAND[W.land][2].map(function (p) { return opt(p[1], p[0], 'Öffnet das Programm in einem neuen Fenster', 1); }).join('') +
        opt('eigen', 'Anderes Programm', 'Eigene Internetadresse eintragen') +
        '<div id="rwx-e"' + (W.wert === 'eigen' ? '' : ' hidden') + ' style="display:' + (W.wert === 'eigen' ? 'grid' : 'none') + ';gap:10px"><label class="f"><span>Name des Programms</span><input id="rwx-n" maxlength="40" value="' + esc(W.wert === 'eigen' && e.prog === 'ext' ? e.name : '') + '"></label><label class="f"><span>Internetadresse</span><input id="rwx-u" inputmode="url" placeholder="https://" value="' + esc(W.wert === 'eigen' && e.prog === 'ext' ? e.url : '') + '"></label></div>' +
        '<div id="rwx-a" style="display:' + (W.wert === 'app' ? 'grid' : 'none') + ';gap:10px"><label class="f"><span>Währung</span><select id="rwx-w">' + WAE.map(function (w) { return '<option' + (w === W.waehrung ? ' selected' : '') + '>' + w + '</option>'; }).join('') + '</select></label>' +
        (W.land === 'DE' ? '' : '<label class="f"><span>Steuerhinweis auf der Rechnung (optional)</span><input id="rwx-h" maxlength="200" value="' + esc(e.hinweis || '') + '"></label>') +
        '<p>In manchen Ländern sind elektronische Rechnungen über ein zugelassenes Programm Pflicht. Frag im Zweifel deine Steuerberatung.</p></div>' +
        '<div class="e" id="rwx-x" role="alert"></div><div class="b"><button type="button" class="btn btn-outline" data-x>Abbrechen</button><button type="submit" class="btn btn-primary">Speichern</button></div></form>';
    }
    mal(); document.body.appendChild(o);
    o.addEventListener('change', function (ev) {
      if (ev.target.id === 'rwx-l') { W.land = ev.target.value; W.waehrung = LAND[W.land][1]; W.wert = 'app'; mal(); }
      else if (ev.target.id === 'rwx-w') W.waehrung = ev.target.value;
      else if (ev.target.name === 'rwp') { W.wert = ev.target.value; o.querySelector('#rwx-e').hidden = false; o.querySelector('#rwx-e').style.display = W.wert === 'eigen' ? 'grid' : 'none'; o.querySelector('#rwx-a').style.display = W.wert === 'app' ? 'grid' : 'none'; }
    });
    o.addEventListener('click', function (ev) { if (ev.target === o || ev.target.closest('[data-x]')) o.remove(); });
    o.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') o.remove(); });
    o.addEventListener('submit', function (ev) {
      ev.preventDefault(); var vq = vonProfil(), n = { pl: vq ? vq.land : W.land, pw: vq ? vq.cur : W.waehrung, land: W.land, waehrung: W.waehrung, hinweis: ((o.querySelector('#rwx-h') || {}).value || '').trim() };
      if (W.wert === 'app') n.prog = 'app';
      else if (W.wert === 'eigen') { n.prog = 'ext'; n.name = o.querySelector('#rwx-n').value.trim(); n.url = sicher(o.querySelector('#rwx-u').value.trim()); if (!n.name || !n.url) { o.querySelector('#rwx-x').textContent = 'Bitte Name und eine gültige Internetadresse (https://…) eintragen.'; return; } }
      else { n.prog = 'ext'; n.url = W.wert; n.name = LAND[W.land][2].filter(function (p) { return p[1] === W.wert; })[0][0]; }
      localStorage.setItem(KEY, JSON.stringify(n)); o.remove(); anzeigen(); if (danach) danach();
    });
    var f = o.querySelector('select'); if (f) f.focus();
  }
  window.ppRechnWahl = function () { wahl(function () { if (api.app()) showPage('rechnungen'); }); };
  // Beschriftungen und Seite an die Auswahl anpassen
  function anzeigen() {
    document.documentElement.setAttribute('data-rechn', api.app() ? 'app' : 'ext');
    [].forEach.call(document.querySelectorAll('.pp-rname'), function (x) { x.setAttribute('data-notr', '1'); x.textContent = api.name() || 'Lexware'; });
    var card = document.querySelector('#page-rechnungen .card');
    if (card && !document.getElementById('rwx-leiste')) { var l = document.createElement('div'); l.id = 'rwx-leiste'; l.innerHTML = '<span>Du schreibst Rechnungen in PhysioPro.</span><button type="button" class="btn btn-outline btn-sm" onclick="ppRechnWahl()">Rechnungsprogramm ändern</button>'; card.insertBefore(l, card.firstChild); }
    try { if (api.app()) renderRechnungen(); } catch (e) {}
    try { var d = document.getElementById('patient-detail-overlay'); if (d && d.classList.contains('show')) renderPatientDetail(); } catch (e) {}
  }
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', anzeigen); else anzeigen();
  window.addEventListener('load', function () { setTimeout(anzeigen, 3000); });
})();
