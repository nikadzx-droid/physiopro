// PhysioPro – Dokument-Scanner mit der Kamera (Handy, Tablet oder Webcam):
// Live-Bild → Aufnahme → Blattränder automatisch finden (verschiebbar) → gerade ziehen → aufhellen wie ein Scan.
// Mehrere Seiten möglich. Aufruf: ppDocScan(function (files) { … }), files = [{ data, type, name }]
(function () {
  var st = null;
  var css = document.createElement('style');
  css.textContent = [
    '#pps{position:fixed;inset:0;z-index:10060;background:#0B1226;color:#fff;display:flex;flex-direction:column;font-family:inherit}',
    '#pps .pps-top{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px}',
    '#pps .pps-top b{flex:1;font-size:1.05rem}#pps .pps-x{width:42px;height:42px;border-radius:14px;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:1.2rem;cursor:pointer}',
    '#pps .pps-st{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}',
    '#pps video,#pps .pps-img{max-width:100%;max-height:100%;display:block}',
    '#pps .pps-guide{position:absolute;border:3px solid #fff;border-radius:12px;box-shadow:0 0 0 9999px rgba(11,18,38,.45);pointer-events:none}',
    '#pps .pps-hint{position:absolute;left:0;right:0;bottom:14px;text-align:center;font-weight:700;font-size:.9rem;text-shadow:0 1px 4px rgba(0,0,0,.6);padding:0 14px}',
    '#pps .pps-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px calc(18px + env(safe-area-inset-bottom))}',
    '#pps .pps-shot{width:74px;height:74px;border-radius:50%;border:5px solid #fff;background:#2F66F0;cursor:pointer;box-shadow:0 0 0 4px rgba(47,102,240,.4)}',
    '#pps .pps-b{min-height:48px;padding:0 18px;border-radius:16px;border:0;font:inherit;font-weight:800;cursor:pointer;background:rgba(255,255,255,.14);color:#fff}',
    '#pps .pps-b.pri{background:linear-gradient(135deg,#4A86FF,#2652D9);box-shadow:0 8px 18px rgba(47,102,240,.45)}#pps .pps-b:disabled{opacity:.4}',
    '#pps .pps-pages{display:flex;gap:6px;align-items:center;min-width:90px}#pps .pps-pages img{height:54px;border-radius:6px;border:2px solid #fff}',
    '#pps .pps-wrap{position:relative;display:inline-block;max-width:100%;max-height:100%}',
    '#pps svg.pps-q{position:absolute;inset:0;width:100%;height:100%;overflow:visible}',
    '#pps .pps-h{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(47,102,240,.35);border:3px solid #fff;touch-action:none;cursor:grab}',
    '#pps .pps-err{padding:30px 20px;text-align:center;line-height:1.5;max-width:460px}',
    '#pps .pps-busy{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(11,18,38,.6);font-weight:800}'
  ].join('\n');
  document.head.appendChild(css);

  function el() { var o = document.getElementById('pps'); if (!o) { o = document.createElement('div'); o.id = 'pps'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Dokument scannen'); document.body.appendChild(o); } return o; }
  function stop() { if (st && st.stream) st.stream.getTracks().forEach(function (t) { t.stop(); }); }
  function close(send) { stop(); var o = document.getElementById('pps'); if (o) o.remove(); var s = st; st = null; if (send && s && s.pages.length && s.cb) s.cb(s.pages); }
  function pagesHtml() { return '<div class="pps-pages">' + st.pages.slice(-3).map(function (p) { return '<img src="' + p.data + '" alt="">'; }).join('') + (st.pages.length ? '<span>' + st.pages.length + ' S.</span>' : '') + '</div>'; }

  window.ppDocScan = function (cb) {
    st = { cb: cb, pages: [], stream: null };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fail('Dein Browser kann die Kamera hier nicht öffnen. Bitte „Scan / Datei hochladen“ benutzen.');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false }).then(function (s) { st.stream = s; live(); })
      .catch(function () { fail('Die Kamera ist nicht freigegeben. Erlaube den Kamerazugriff im Browser (Schloss-Symbol neben der Adresse) und versuch es noch einmal.'); });
  };
  function fail(m) {
    el().innerHTML = '<div class="pps-top"><b>Dokument scannen</b><button class="pps-x" data-ps="x" aria-label="Schließen">✕</button></div><div class="pps-st"><div class="pps-err">' + m + '</div></div>';
    bind();
  }
  function live() {
    var o = el();
    o.innerHTML = '<div class="pps-top"><b>Rezept scannen</b><button class="pps-x" data-ps="x" aria-label="Schließen">✕</button></div>' +
      '<div class="pps-st"><video playsinline autoplay muted></video><div class="pps-guide"></div><div class="pps-hint">Blatt flach hinlegen, ganz ins Bild – gutes Licht, kein Schatten</div></div>' +
      '<div class="pps-bar">' + pagesHtml() + '<button class="pps-shot" data-ps="shot" aria-label="Seite aufnehmen"></button><button class="pps-b pri" data-ps="done"' + (st.pages.length ? '' : ' disabled') + '>Fertig</button></div>';
    var v = o.querySelector('video'); v.srcObject = st.stream; v.play().catch(function () {});
    var g = o.querySelector('.pps-guide');
    function fit() { var r = v.getBoundingClientRect(), stg = o.querySelector('.pps-st').getBoundingClientRect(); if (!r.width) return; var h = r.height * 0.86, w = Math.min(r.width * 0.86, h / 1.414); g.style.width = w + 'px'; g.style.height = (w * 1.414) + 'px'; g.style.left = (r.left - stg.left + (r.width - w) / 2) + 'px'; g.style.top = (r.top - stg.top + (r.height - w * 1.414) / 2) + 'px'; }
    v.addEventListener('loadedmetadata', fit); window.addEventListener('resize', fit); setTimeout(fit, 400);
    bind();
  }
  function bind() { var o = el(); o.onclick = function (e) { var b = e.target.closest('[data-ps]'); if (!b) return; var a = b.getAttribute('data-ps'); if (a === 'x') close(false); else if (a === 'shot') shot(); else if (a === 'done') close(true); else if (a === 'again') live(); else if (a === 'use') use(); }; }

  function shot() {
    var v = el().querySelector('video'); if (!v || !v.videoWidth) return;
    var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    st.shot = c; st.quad = detect(c); adjust();
  }
  // ── Blattränder finden: helles Blatt vor dunklerem Hintergrund ──
  function detect(c) {
    var S = 220, k = S / Math.max(c.width, c.height), w = Math.round(c.width * k), h = Math.round(c.height * k);
    var t = document.createElement('canvas'); t.width = w; t.height = h; var g = t.getContext('2d'); g.drawImage(c, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, gray = new Uint8Array(w * h), hist = new Array(256).fill(0);
    for (var i = 0; i < w * h; i++) { var y = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000 | 0; gray[i] = y; hist[y]++; }
    var tot = w * h, sum = 0, sB = 0, wB = 0, best = 0, th = 128; for (i = 0; i < 256; i++) sum += i * hist[i];
    for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = tot - wB; if (!wF) break; sB += i * hist[i]; var mB = sB / wB, mF = (sum - sB) / wF, bv = wB * wF * (mB - mF) * (mB - mF); if (bv > best) { best = bv; th = i; } }
    var lab = new Int32Array(w * h), cur = 0, bestN = 0, bestL = 0, stack = [];
    for (i = 0; i < w * h; i++) {
      if (gray[i] <= th || lab[i]) continue; cur++; var n = 0; stack.push(i); lab[i] = cur;
      while (stack.length) { var p = stack.pop(); n++; var x = p % w, yy = (p / w) | 0;
        if (x > 0 && !lab[p - 1] && gray[p - 1] > th) { lab[p - 1] = cur; stack.push(p - 1); }
        if (x < w - 1 && !lab[p + 1] && gray[p + 1] > th) { lab[p + 1] = cur; stack.push(p + 1); }
        if (yy > 0 && !lab[p - w] && gray[p - w] > th) { lab[p - w] = cur; stack.push(p - w); }
        if (yy < h - 1 && !lab[p + w] && gray[p + w] > th) { lab[p + w] = cur; stack.push(p + w); } }
      if (n > bestN) { bestN = n; bestL = cur; }
    }
    var fb = function () { var mw = c.width * 0.08, mh = c.height * 0.06; return [[mw, mh], [c.width - mw, mh], [c.width - mw, c.height - mh], [mw, c.height - mh]]; };
    if (bestN < tot * 0.15 || bestN > tot * 0.97) return fb();
    var tl = [0, 0, 1e9], tr = [0, 0, -1e9], br = [0, 0, -1e9], bl = [0, 0, 1e9];
    for (i = 0; i < w * h; i++) { if (lab[i] !== bestL) continue; var X = i % w, Y = (i / w) | 0, s1 = X + Y, s2 = X - Y;
      if (s1 < tl[2]) tl = [X, Y, s1]; if (s1 > br[2]) br = [X, Y, s1]; if (s2 > tr[2]) tr = [X, Y, s2]; if (s2 < bl[2]) bl = [X, Y, s2]; }
    return [tl, tr, br, bl].map(function (q) { return [q[0] / k, q[1] / k]; });
  }
  function adjust() {
    stop();
    var o = el(), c = st.shot;
    o.innerHTML = '<div class="pps-top"><b>Ecken prüfen</b><button class="pps-x" data-ps="x" aria-label="Schließen">✕</button></div>' +
      '<div class="pps-st"><div class="pps-wrap"><img class="pps-img" alt="Aufnahme"><svg class="pps-q"><polygon fill="rgba(47,102,240,.18)" stroke="#4A86FF" stroke-width="3"></polygon></svg>' +
      [0, 1, 2, 3].map(function (i) { return '<span class="pps-h" data-i="' + i + '" role="slider" aria-label="Ecke ' + (i + 1) + '"></span>'; }).join('') + '</div><div class="pps-hint">Zieh die Punkte auf die Ecken des Rezepts</div></div>' +
      '<div class="pps-bar"><button class="pps-b" data-ps="again">Neu aufnehmen</button><button class="pps-b pri" data-ps="use">Seite übernehmen</button></div>';
    var img = o.querySelector('.pps-img'); img.src = c.toDataURL('image/jpeg', 0.85);
    var wrap = o.querySelector('.pps-wrap'), poly = o.querySelector('polygon'), hs = o.querySelectorAll('.pps-h');
    function draw() { var sc = img.clientWidth / c.width; hs.forEach(function (h, i) { h.style.left = st.quad[i][0] * sc + 'px'; h.style.top = st.quad[i][1] * sc + 'px'; }); poly.setAttribute('points', st.quad.map(function (q) { return q[0] * sc + ',' + q[1] * sc; }).join(' ')); }
    img.onload = draw; window.addEventListener('resize', draw);
    hs.forEach(function (h) {
      h.addEventListener('pointerdown', function (e) {
        e.preventDefault(); h.setPointerCapture(e.pointerId); var i = +h.getAttribute('data-i');
        function mv(ev) { var r = wrap.getBoundingClientRect(), sc = img.clientWidth / c.width; st.quad[i] = [Math.max(0, Math.min(c.width, (ev.clientX - r.left) / sc)), Math.max(0, Math.min(c.height, (ev.clientY - r.top) / sc))]; draw(); }
        function up() { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); }
        h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
      });
    });
    bind();
  }
  function use() {
    var o = el(); o.querySelector('.pps-st').insertAdjacentHTML('beforeend', '<div class="pps-busy">Wird gerade gezogen …</div>');
    setTimeout(function () {
      var out = warp(st.shot, st.quad); enhance(out);
      st.pages.push({ data: out.toDataURL('image/jpeg', 0.86), type: 'image/jpeg', name: 'scan-' + (st.pages.length + 1) + '.jpg' });
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false })
        .then(function (s) { st.stream = s; live(); }).catch(function () { close(true); });
    }, 30);
  }
  window.__ppScanT = function () { return { detect: detect, warp: warp, enhance: enhance }; };
  // ── Perspektive gerade ziehen (Homographie) ──
  function homog(src, dst) {
    var A = [], b = [];
    for (var i = 0; i < 4; i++) { var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    for (var c = 0; c < 8; c++) { var p = c; for (var r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; var t = A[c]; A[c] = A[p]; A[p] = t; t = b[c]; b[c] = b[p]; b[p] = t;
      for (r = 0; r < 8; r++) { if (r === c) continue; var f = A[r][c] / A[c][c]; for (var k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; } }
    return b.map(function (v, i) { return v / A[i][i]; }).concat([1]);
  }
  function warp(c, q) {
    var dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    var W = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), H = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
    var k = Math.min(1, 1800 / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k);
    var m = homog([[0, 0], [W, 0], [W, H], [0, H]], q);
    var sd = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, sw = c.width, sh = c.height;
    var o = document.createElement('canvas'); o.width = W; o.height = H; var og = o.getContext('2d'), od = og.createImageData(W, H), dd = od.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var z = m[6] * x + m[7] * y + 1, sx = (m[0] * x + m[1] * y + m[2]) / z, sy = (m[3] * x + m[4] * y + m[5]) / z;
      var ix = sx | 0, iy = sy | 0, o4 = (y * W + x) * 4; if (ix < 0 || iy < 0 || ix >= sw - 1 || iy >= sh - 1) { dd[o4] = dd[o4 + 1] = dd[o4 + 2] = 255; dd[o4 + 3] = 255; continue; }
      var fx = sx - ix, fy = sy - iy, i0 = (iy * sw + ix) * 4, i1 = i0 + 4, i2 = i0 + sw * 4, i3 = i2 + 4;
      for (var ch = 0; ch < 3; ch++) dd[o4 + ch] = (sd[i0 + ch] * (1 - fx) + sd[i1 + ch] * fx) * (1 - fy) + (sd[i2 + ch] * (1 - fx) + sd[i3 + ch] * fx) * fy;
      dd[o4 + 3] = 255;
    }
    og.putImageData(od, 0, 0); return o;
  }
  // ── Aufhellen wie ein Scan: Hintergrund (Papier) auf Weiß bringen, Schrift bleibt kräftig, Farbe bleibt erhalten ──
  function enhance(o) {
    var W = o.width, H = o.height, s = document.createElement('canvas'), sw = Math.max(8, Math.round(W / 24)), sh = Math.max(8, Math.round(H / 24));
    s.width = sw; s.height = sh; var sg = s.getContext('2d'); sg.drawImage(o, 0, 0, sw, sh);
    var sm = sg.getImageData(0, 0, sw, sh), sd = sm.data, mx = new Uint8ClampedArray(sd.length);
    for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++) { var best = [0, 0, 0];
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var xx = Math.min(sw - 1, Math.max(0, x + dx)), yy = Math.min(sh - 1, Math.max(0, y + dy)), j = (yy * sw + xx) * 4; for (var c = 0; c < 3; c++) if (sd[j + c] > best[c]) best[c] = sd[j + c]; }
      var i = (y * sw + x) * 4; mx[i] = best[0]; mx[i + 1] = best[1]; mx[i + 2] = best[2]; mx[i + 3] = 255; }
    sm.data.set(mx); sg.putImageData(sm, 0, 0);
    var bg = document.createElement('canvas'); bg.width = W; bg.height = H; var bgg = bg.getContext('2d'); bgg.imageSmoothingQuality = 'high'; bgg.drawImage(s, 0, 0, W, H);
    var bd = bgg.getImageData(0, 0, W, H).data, og = o.getContext('2d'), od = og.getImageData(0, 0, W, H), d = od.data;
    for (var p = 0; p < d.length; p += 4) for (var ch = 0; ch < 3; ch++) { var v = d[p + ch] / Math.max(40, bd[p + ch]); v = v >= 0.92 ? 1 : Math.pow(v / 0.92, 1.6); d[p + ch] = v * 255; }
    og.putImageData(od, 0, 0);
  }
})();
