// PhysioPro – Übungsfotos wiederfinden
// Fotos liegen dauerhaft in der Cloud (Supabase Storage). Ist ein Foto keiner Übung mehr zugeordnet
// (z. B. nach dem Laden einer älteren Übungsliste), kann es hier mit einem Tipp wieder zugeordnet werden.
(function () {
  'use strict';
  var orphans = [], uid = null, busy = false;
  function sb() { return window.PhysioSB || null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function list() { try { return DB.get('uebungen') || []; } catch (e) { return []; } }
  function skipped() { try { return JSON.parse(localStorage.getItem('pp_foto_skip') || '[]'); } catch (e) { return []; } }

  var css = document.createElement('style');
  css.textContent =
    '#ppr-ban{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#FFF8E6;border:1px solid #F3D58A;border-radius:16px;padding:12px 14px;margin:0 0 14px}' +
    '#ppr-ban b{flex:1;min-width:200px;font-size:.92rem;color:#6B4E00}' +
    '#ppr-ov{position:fixed;inset:0;z-index:9000;background:rgba(15,27,61,.5);display:flex;align-items:flex-end;justify-content:center}' +
    '#ppr-ov .ppr-s{background:var(--card,#fff);width:100%;max-width:980px;max-height:92vh;border-radius:24px 24px 0 0;display:flex;flex-direction:column;overflow:hidden}' +
    '@media(min-width:760px){#ppr-ov{align-items:center}#ppr-ov .ppr-s{border-radius:24px;max-height:88vh}}' +
    '#ppr-ov .ppr-h{display:flex;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid var(--border,#E3E8F0)}' +
    '#ppr-ov .ppr-h h3{margin:0;flex:1;font-size:1.1rem}#ppr-ov .ppr-h small{display:block;color:var(--muted,#6B7486);font-weight:500;font-size:.82rem;margin-top:2px}' +
    '#ppr-ov .ppr-g{flex:1 1 auto;min-height:0;overflow:auto;padding:16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));grid-auto-rows:max-content;align-content:start;gap:14px}' +
    '#ppr-ov .ppr-c{flex:none;min-height:max-content;border:1px solid var(--border,#E3E8F0);border-radius:16px;overflow:hidden;background:var(--bg,#F7F8FA);display:flex;flex-direction:column}' +
    '#ppr-ov .ppr-c img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#fff}' +
    '#ppr-ov .ppr-c .ppr-b{padding:10px;display:grid;gap:8px}' +
    '#ppr-ov .ppr-c select{width:100%;height:40px;border:1.5px solid var(--border,#D5E0FA);border-radius:10px;font:600 .85rem inherit;padding:0 8px;background:#fff;color:inherit}' +
    '#ppr-ov .ppr-c .ppr-skip{border:0;background:none;color:var(--muted,#6B7486);font:600 .8rem inherit;cursor:pointer;padding:4px}' +
    '#ppr-ov .ppr-x{width:38px;height:38px;border-radius:12px;border:0;background:var(--bg,#F1F4F9);cursor:pointer;display:flex;align-items:center;justify-content:center}';
  document.head.appendChild(css);

  function banner() {
    var grid = document.getElementById('uebungen-grid'); if (!grid) return;
    var b = document.getElementById('ppr-ban');
    var n = orphans.filter(function (o) { return skipped().indexOf(o.name) < 0; }).length;
    if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'ppr-ban'; grid.parentNode.insertBefore(b, grid); }
    b.innerHTML = '<b>' + n + (n === 1 ? ' Übungsfoto ist' : ' Übungsfotos sind') + ' noch in der Cloud gespeichert, aber keiner Übung zugeordnet.</b><button type="button" class="btn btn-primary btn-sm" onclick="ppPhotoRescue()">Fotos zuordnen</button>';
  }

  window.ppPhotoRescueCheck = function () {
    var c = sb(); if (!c || busy) return;
    busy = true;
    c.auth.getSession().then(function (s) {
      var u = s.data && s.data.session && s.data.session.user; if (!u) throw 0; uid = u.id;
      return c.storage.from('avatars').list(uid + '/uebungen', { limit: 1000, sortBy: { column: 'created_at', order: 'asc' } });
    }).then(function (r) {
      var used = list().map(function (x) { return String(x.foto || ''); }).join('\n');
      orphans = ((r && r.data) || []).filter(function (f) { return f.name && /\.(jpe?g|png|webp)$/i.test(f.name) && used.indexOf(f.name) < 0; })
        .map(function (f) { return { name: f.name, url: c.storage.from('avatars').getPublicUrl(uid + '/uebungen/' + f.name).data.publicUrl }; });
      banner();
    }).catch(function () {}).then(function () { busy = false; });
  };

  function options() {
    var L = list(), cats = {};
    L.forEach(function (u, i) { var k = u.cat || 'Sonstige'; (cats[k] = cats[k] || []).push({ u: u, i: i }); });
    return '<option value="">Übung wählen …</option>' + Object.keys(cats).sort(function (a, b) { return a.localeCompare(b, 'de'); }).map(function (k) {
      return '<optgroup label="' + esc(k) + '">' + cats[k].sort(function (a, b) { return (a.u.foto ? 1 : 0) - (b.u.foto ? 1 : 0) || a.u.name.localeCompare(b.u.name, 'de'); })
        .map(function (x) { return '<option value="' + x.i + '">' + esc(x.u.name) + (x.u.foto ? ' (hat schon ein Foto)' : '') + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }

  window.ppPhotoRescue = function () {
    var old = document.getElementById('ppr-ov'); if (old) old.remove();
    var sk = skipped(), items = orphans.filter(function (o) { return sk.indexOf(o.name) < 0; });
    var ov = document.createElement('div'); ov.id = 'ppr-ov';
    var opts = options();
    ov.innerHTML = '<div class="ppr-s" role="dialog" aria-label="Fotos zuordnen"><div class="ppr-h"><div style="flex:1"><h3>Fotos den Übungen zuordnen</h3><small>Bei jedem Foto die passende Übung wählen – es wird sofort gespeichert.</small></div>' +
      '<button type="button" class="ppr-x" aria-label="Schließen" onclick="document.getElementById(\'ppr-ov\').remove()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="ppr-g">' + items.map(function (o) {
        return '<div class="ppr-c" data-n="' + esc(o.name) + '"><img src="' + esc(o.url) + '" alt="" loading="lazy"><div class="ppr-b"><select aria-label="Übung für dieses Foto">' + opts + '</select><button type="button" class="ppr-skip">Foto nicht benötigt</button></div></div>';
      }).join('') + '</div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    ov.addEventListener('change', function (e) {
      var sel = e.target; if (sel.tagName !== 'SELECT' || sel.value === '') return;
      var card = sel.closest('.ppr-c'), name = card.getAttribute('data-n'), o = orphans.filter(function (x) { return x.name === name; })[0]; if (!o) return;
      var L = list(), i = +sel.value; if (!L[i]) return;
      if (L[i].foto && !confirm('„' + L[i].name + '“ hat schon ein Foto. Ersetzen?')) { sel.value = ''; return; }
      L[i].foto = o.url; DB.set('uebungen', L); try { uebungen = L; } catch (x) {}
      orphans = orphans.filter(function (x) { return x !== o; });
      card.remove(); try { renderUebungen(); } catch (x) {} banner();
      if (!ov.querySelector('.ppr-c')) ov.remove();
      else ov.querySelectorAll('select').forEach(function (s) { var v = s.value; s.innerHTML = options(); s.value = v; });
    });
    ov.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.ppr-skip'); if (!b) return;
      var card = b.closest('.ppr-c'), name = card.getAttribute('data-n'), s = skipped(); s.push(name);
      try { localStorage.setItem('pp_foto_skip', JSON.stringify(s)); } catch (x) {}
      card.remove(); banner(); if (!ov.querySelector('.ppr-c')) ov.remove();
    });
    document.body.appendChild(ov);
  };

  // Beim Öffnen der Übungsseite prüfen
  var t = 0;
  function tick() { if (document.getElementById('uebungen-grid') && document.querySelector('#page-uebungen.active')) { if (!t) { t = 1; window.ppPhotoRescueCheck(); } else banner(); } else t = 0; }
  setInterval(tick, 1500);
})();
