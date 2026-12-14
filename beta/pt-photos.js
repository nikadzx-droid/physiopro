// PhysioPro – Übungsfotos in die Cloud (Supabase Storage) statt in den Gerätespeicher
(function () {
  function sb() { return window.PhysioSB || null; }
  function getDB() { try { return typeof DB !== 'undefined' ? DB : null; } catch (e) { return null; } }

  function toBlob(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1000 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { rej(new Error('img')); };
      img.src = src;
    });
  }

  function upload(dataUrl, id) {
    var c = sb(); if (!c) return Promise.reject(new Error('offline'));
    return c.auth.getSession().then(function (s) {
      var u = s.data && s.data.session && s.data.session.user; if (!u) throw new Error('login');
      return toBlob(dataUrl).then(function (blob) {
        var path = u.id + '/uebungen/' + (id || Date.now()) + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
        return c.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true }).then(function (r) {
          if (r.error) throw r.error;
          return c.storage.from('avatars').getPublicUrl(path).data.publicUrl;
        });
      });
    });
  }
  window.ppUploadPhoto = upload;

  // Speichern: Foto erst hochladen, dann nur den Link speichern
  function wrap() {
    if (typeof window.saveUebung !== 'function' || window.saveUebung.__pp) return;
    var orig = window.saveUebung;
    var fn = function () {
      var img = document.getElementById('um-foto-img'), src = img ? img.src || '' : '';
      if (src.indexOf('data:') !== 0) return orig.apply(this, arguments);
      var btn = document.activeElement, self = this, args = arguments;
      if (btn && btn.tagName === 'BUTTON') { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Foto wird hochgeladen…'; }
      upload(src).then(function (url) {
        img.src = url; orig.apply(self, args);
      }).catch(function (e) {
        alert('Foto konnte nicht hochgeladen werden (' + (e.message || e) + '). Bitte Internetverbindung prüfen und angemeldet sein.');
      }).then(function () { if (btn && btn.dataset.t) { btn.disabled = false; btn.textContent = btn.dataset.t; } });
    };
    fn.__pp = 1; window.saveUebung = fn;
  }

  // Einmalig: vorhandene Fotos aus dem Gerätespeicher in die Cloud verschieben
  var busy = false;
  function migrate() {
    var D = getDB(); if (busy || !D || !sb()) return;
    var list; try { list = D.get('uebungen') || []; } catch (e) { return; }
    var todo = list.filter(function (u) { return u && typeof u.foto === 'string' && u.foto.indexOf('data:') === 0; });
    if (!todo.length) return;
    busy = true;
    var chain = Promise.resolve(), n = 0;
    todo.forEach(function (u) {
      chain = chain.then(function () {
        return upload(u.foto, u.id).then(function (url) { u.foto = url; n++; }).catch(function () {});
      });
    });
    chain.then(function () {
      if (n) {
        try { D.set('uebungen', list); } catch (e) {}
        try { if (typeof uebungen !== 'undefined' && Array.isArray(uebungen)) { uebungen.length = 0; Array.prototype.push.apply(uebungen, list); } } catch (e) {}
        try { if (window.renderUebungen) renderUebungen(); } catch (e) {}
      }
      busy = false;
    });
  }

  function start() {
    wrap();
    var c = sb();
    if (!c) return setTimeout(start, 800);
    c.auth.getSession().then(function (s) { if (s.data && s.data.session) setTimeout(migrate, 3000); });
    try { c.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_IN') setTimeout(migrate, 3000); }); } catch (e) {}
  }
  start();
})();
