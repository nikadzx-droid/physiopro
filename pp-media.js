// PhysioPro – Fotos & Videos im Chat (privater Speicher "chat", Zugriff nur Physio + Patient)
(function () {
  var MAX = 50 * 1024 * 1024, cache = {};
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function shrink(file) {
    return new Promise(function (res) {
      if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type)) return res(file);
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1800 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b && b.size < file.size ? new File([b], (file.name || 'foto').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  }

  // Lädt die Datei hoch und gibt {path, type, name} zurück
  function upload(sb, linkId, file) {
    if (!file) return Promise.reject(new Error('Keine Datei'));
    var kind = /^video\//.test(file.type) ? 'video' : /^image\//.test(file.type) ? 'image' : 'file';
    return shrink(file).then(function (f) {
      if (f.size > MAX) throw new Error('too_big');
      var ext = ((f.name || '').match(/\.(\w{2,5})$/) || [, kind === 'video' ? 'mp4' : 'jpg'])[1].toLowerCase();
      var path = linkId + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      return sb.storage.from('chat').upload(path, f, { contentType: f.type || 'application/octet-stream', upsert: false }).then(function (r) {
        if (r.error) throw r.error;
        return { path: path, type: kind, name: f.name || ('datei.' + ext) };
      });
    });
  }

  function html(m, dl) {
    if (!m || !m.file_path) return '';
    return '<div class="ppm" data-p="' + esc(m.file_path) + '" data-t="' + esc(m.file_type || '') + '" data-n="' + esc(m.file_name || '') + '">' +
      (m.file_type === 'video' ? '<video controls playsinline preload="metadata"></video>' : m.file_type === 'image' ? '<img alt="">' : '<span>📎 ' + esc(m.file_name || 'Datei') + '</span>') +
      '<a class="ppm-dl" target="_blank" rel="noopener" download>' + esc(dl || '⬇ Herunterladen') + '</a></div>';
  }

  function urls(sb, p, n) {
    if (cache[p] && cache[p].exp > Date.now()) return Promise.resolve(cache[p]);
    var s = sb.storage.from('chat');
    return Promise.all([s.createSignedUrl(p, 3600), s.createSignedUrl(p, 3600, { download: n || true })]).then(function (r) {
      var o = { view: r[0].data && r[0].data.signedUrl, dl: r[1].data && r[1].data.signedUrl, exp: Date.now() + 50 * 60 * 1000 };
      if (o.view) cache[p] = o; return o;
    });
  }

  function hydrate(sb, root) {
    if (!sb || !root) return;
    root.querySelectorAll('.ppm:not([data-ok])').forEach(function (el) {
      el.setAttribute('data-ok', '1');
      var p = el.getAttribute('data-p'), n = el.getAttribute('data-n');
      urls(sb, p, n).then(function (u) {
        if (!u.view) return;
        var m = el.querySelector('img,video'); if (m) m.src = u.view;
        var img = el.querySelector('img'); if (img) { img.style.cursor = 'zoom-in'; img.onclick = function () { window.open(u.view, '_blank', 'noopener'); }; }
        var a = el.querySelector('.ppm-dl'); if (a) a.href = u.dl || u.view;
      }).catch(function () {});
    });
  }

  var css = document.createElement('style');
  css.textContent = '.ppm{margin:2px 0 4px}.ppm img,.ppm video{display:block;max-width:100%;width:240px;max-height:320px;object-fit:cover;border-radius:12px;background:rgba(0,0,0,.08);min-height:120px}' +
    '.ppm-dl{display:inline-block;margin-top:6px;font-weight:800;font-size:.85rem;color:inherit!important;text-decoration:underline}';
  document.head.appendChild(css);

  window.PP_MEDIA = { upload: upload, html: html, hydrate: hydrate, MAX: MAX };
})();
