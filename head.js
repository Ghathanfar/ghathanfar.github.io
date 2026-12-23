// Alexander the Great as Helios (Capitoline bust) on engineer's graph paper.
// The left half is the photo itself, sharp, with grid lines wrapped over it. The right half breaks into
// grid squares that turn green and drift off. It tilts toward the pointer; WiFi ribbons ripple behind it.
(function () {
  var cv = document.getElementById('head'), ctx = cv.getContext('2d');
  var W = 640, dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
  cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the WiFi waves have their own canvas that spans the whole screen, from edge to edge, just below the statue
  var wv = document.getElementById('waves'), wctx = wv ? wv.getContext('2d') : null, WW = 0, WH = 300, WB = 130, wdpr = Math.min(dpr, 2), wf = 1, wcx = 0, wptr = -999;
  function layoutWaves() {
    if (!wv) return; var r = cv.getBoundingClientRect(), hr = wv.parentNode.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    wf = r.width / W; wcx = r.left + r.width * (mirrored() ? 1 - 260 / W : 260 / W);
    wv.style.left = (-hr.left) + 'px'; wv.style.top = (r.top + (548 / W) * r.height + 32 * wf - WB - hr.top) + 'px'; wv.style.width = vw + 'px'; wv.style.height = WH + 'px';
    if (WW !== vw) { WW = vw; wv.width = Math.round(vw * wdpr); wv.height = Math.round(WH * wdpr); }
  }
  var lastGlT = -9999, act = 0, pxk = 0, runStart = -1, nextRun = 4000, runU = 0, lastCyc = 0, chans = null, ptrX = 320, ptrDy = 0, we = 0, night = true, visible = true, yaw = 0, pitch = 0, vy = 0, vp = 0, ty = 0, tp = 0, energy = 0, lastX = null, lastY = null, wasMoving = false;

  // where the bust sits on the canvas (logical units), where it starts to break up, and the grid size
  var HX = 40, HY = 36, HW = 440, HH = 480, SPLIT = 317, CELL = 4, MINOR = 8, STRIP = 2;
  var CX = HX + HW / 2, SHARDX = SPLIT;
  var STAR = { x: 575, y: 60 }, starOn = false, starFound = false;

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var shards = []; for (var si = 0; si < 40; si++) shards.push({ a: rnd(), b: rnd(), c: rnd(), s: 8 + rnd() * 26, k: rnd() });

  var D = window.BUST, PW = D.w, PH = D.h, bits = atob(D.m);
  HH = Math.round(HW * PH / PW); SPLIT = Math.round(HX + HW * 0.6); SHARDX = SPLIT;
  function inMask(i, j) { if (i < 0 || j < 0 || i >= PW || j >= PH) return false; var n = j * PW + i; return (bits.charCodeAt(n >> 3) >> (n & 7)) & 1; }

  var stat = null, green = null, cells = [], img = new Image(), lay = mk(Math.round(W * dpr), Math.round(W * dpr)), lctx = lay.getContext('2d');
  function build() {
    var sw = Math.round(HW * dpr), sh = Math.round(HH * dpr), sc, mc, m2, gr;
    stat = mk(sw, sh); sc = stat.getContext('2d'); sc.imageSmoothingQuality = 'high';
    sc.drawImage(img, 0, 0, img.width, Math.round(img.height * D.crop), 0, 0, sw, sh);
    // cut the statue out of its background with the outline
    var mcv = mk(PW, PH), mctx = mcv.getContext('2d'), md = mctx.createImageData(PW, PH);
    for (var j = 0; j < PH; j++) for (var i = 0; i < PW; i++) md.data[(j * PW + i) * 4 + 3] = inMask(i, j) ? 255 : 0;
    mctx.putImageData(md, 0, 0);
    var big = mk(sw, sh), bc = big.getContext('2d'); bc.imageSmoothingEnabled = true; bc.imageSmoothingQuality = 'high';
    try { bc.filter = 'blur(' + (3 * dpr) + 'px)'; } catch (e) {}
    bc.drawImage(mcv, 0, 0, sw, sh); bc.filter = 'none';
    var bd = bc.getImageData(0, 0, sw, sh), p = bd.data;
    for (var z = 3; z < p.length; z += 4) { var v = (p[z] / 255 - 0.4) / 0.2; p[z] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(255 * v * v * (3 - 2 * v)); }
    bc.putImageData(bd, 0, 0);
    sc.globalCompositeOperation = 'destination-in'; sc.drawImage(big, 0, 0);
    sc.globalCompositeOperation = 'source-over';
    // neon: recolour the engraved picture violet, keeping its light and shade
    if (isNeon()) {
      var tint = mk(sw, sh), tc = tint.getContext('2d'); tc.drawImage(stat, 0, 0);
      tc.globalCompositeOperation = 'color'; tc.fillStyle = '#b46bff'; tc.fillRect(0, 0, sw, sh);
      tc.globalCompositeOperation = 'destination-in'; tc.drawImage(stat, 0, 0);
      stat = tint;
    }
    // a green copy of the same picture for the pieces that break away
    green = mk(sw, sh); gr = green.getContext('2d'); gr.drawImage(stat, 0, 0);
    gr.globalCompositeOperation = 'source-atop'; gr.fillStyle = document.documentElement.dataset.theme === 'day' ? 'rgba(83,66,255,.92)' : isNeon() ? 'rgba(255,79,216,.88)' : 'rgba(40,232,140,.88)'; gr.fillRect(0, 0, sw, sh);
    gr.globalCompositeOperation = 'source-over';
    // red, green and blue copies of the silhouette, for the glitch fringes
    chans = [['255,30,70'], ['30,255,110'], ['40,120,255']].map(function (c) {
      var cc = mk(sw, sh), cx = cc.getContext('2d'); cx.drawImage(stat, 0, 0); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = 'rgb(' + c[0] + ')'; cx.fillRect(0, 0, sw, sh); return cc;
    });
    // the squares to the right of the split
    cells = [];
    for (var x = Math.floor((SPLIT - 30 - HX) / CELL) * CELL; x < HW; x += CELL) for (var y = 0; y < HH; y += CELL) {
      if (!inMask(Math.round((x + CELL / 2) / HW * PW), Math.round((y + CELL / 2) / HH * PH))) continue;
      cells.push({ x: x, y: y, r1: rnd(), r2: rnd() });
    }
    if (reduce) frame(0);
  }
  function isNeon() { return document.documentElement.dataset.skin === 'neon'; }
  function src() { return document.documentElement.dataset.theme === 'day' ? 'assets/helios-engraved-day.png' : 'assets/helios-engraved.png'; }
  var curSrc = src(); img.onload = build; img.src = curSrc;

  // in Arabic the statue is mirrored (in style.css) so it looks toward the text
  function mirrored() { return document.documentElement.dir === 'rtl'; }
  function local(e) { var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width; return { x: mirrored() ? W - x : x, y: (e.clientY - r.top) * W / r.height }; }
  window.addEventListener('pointermove', function (e) {
    var r = cv.getBoundingClientRect(), cx = r.left + r.width * 0.4, cy = r.top + r.height * 0.4;
    ty = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth * 0.32))) * (mirrored() ? -1 : 1); tp = Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight * 0.32))) * 0.8;
    if (lastX !== null && r.bottom > 0 && r.top < innerHeight) energy = Logic.addEnergy(energy, Math.hypot(e.clientX - lastX, e.clientY - lastY) * 0.5);
    lastX = e.clientX; lastY = e.clientY; wptr = e.clientX;
    var p = local(e); ptrX = p.x; ptrDy = (e.movementY || 0); starOn = Math.hypot(p.x - STAR.x, p.y - STAR.y) < 22; cv.style.cursor = starOn ? 'pointer' : 'default';
  }, { passive: true });
  cv.addEventListener('click', function (e) { var p = local(e); if (Math.hypot(p.x - STAR.x, p.y - STAR.y) < 22) { starFound = true; if (window.UI) UI.starFound(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) requestAnimationFrame(frame); }, { threshold: 0.02 }).observe(cv);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && visible) requestAnimationFrame(frame); });

  // how far a point on the head turns with the pointer (the middle moves most, the edges least)
  function depthAt(x) { var u = Math.max(-1, Math.min(1, (x - CX) / (HW / 2))); return Math.sqrt(Math.max(0, 1 - u * u)); }

  function hash(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function ribbons(t) {
    var day = document.documentElement.dataset.theme === 'day', neon = isNeon(), col = wasMoving ? (day ? '255,106,61' : neon ? '180,255,57' : '242,214,117') : (day ? '83,66,255' : neon ? '255,79,216' : '61,252,156');
    // the wave follows the pointer smoothly: it eases up as you move and eases down as you stop
    we += ((reduce ? 0 : Math.min(1, energy * 1.15)) - we) * (1 - Math.pow(0.965, fn));
    if (!wctx) return;
    layoutWaves();
    var step = Math.floor(t / 80), k2 = we * we, c = wctx;
    c.setTransform(wdpr, 0, 0, wdpr, 0, 0); c.clearRect(0, 0, WW, WH);
    c.save(); c.globalCompositeOperation = night ? 'lighter' : 'source-over'; c.lineCap = 'round'; c.lineJoin = 'round';
    function line(k, ox, style, lw) {
      c.beginPath(); var amp = (9 + k * 4 + we * 20) * wf;
      for (var x = 0; x <= WW + 6; x += 6) {
        var fade = 1 - Math.abs(x - wcx) / (WW * 0.62); if (fade < 0.12) fade = 0.12;
        var y = WB + wf * (k * 30 - fade * 56) + Math.sin(x / ((70 + k * 26) * wf) + (reduce ? k : t / (620 - k * 110))) * amp * fade;
        var d = (x - wptr) / (80 * wf); y -= wf * we * 22 * Math.exp(-d * d) * (1 - k * 0.25) * (ptrDy < 0 ? 1 : 0.6);
        var hh = hash(Math.floor(x / 6) * 1.7 + step * 13.1 + k * 5.3);
        if (hh > 1 - 0.04 * k2) y += (hh - 0.5) * 34 * wf * k2 * fade * (hh > 0.96 ? -1 : 1);
        var px = x + (we > 0.45 && hash(Math.floor(y / 14) + step * 2.1) > 1 - 0.3 * (we - 0.45) ? (hash(step + x) - 0.5) * 5 * (we - 0.45) : 0);
        if (x === 0) c.moveTo(px + ox, y); else c.lineTo(px + ox, y);
      }
      c.strokeStyle = style; c.lineWidth = lw * Math.max(0.8, wf * 0.9); c.stroke();
    }
    for (var k = 0; k < 3; k++) {
      var al = 0.5 - k * 0.12, lw = 3.4 - k * 0.8;
      if (we > 0.1) { var off = 1 + 2.5 * we, ga = al * Math.min(1, (we - 0.1) * 1.4) * 0.7;
        line(k, -off, day ? 'rgba(255,106,61,' + ga + ')' : 'rgba(255,42,109,' + ga + ')', lw);
        line(k, off, day ? 'rgba(0,160,255,' + ga + ')' : (isNeon() ? 'rgba(0,229,255,' : 'rgba(255,216,77,') + ga + ')', lw); }
      line(k, 0, 'rgba(' + col + ',' + al + ')', lw);
    }
    c.restore();
  }
  function drawStatue() {
    if (!stat) return;
    lctx.imageSmoothingEnabled = true; lctx.imageSmoothingQuality = 'high';
    var x0 = HX, sw = stat.width, sh = stat.height;
    for (var x = 0; x < HW; x += STRIP) {
      var d = depthAt(HX + x + STRIP / 2), w = Math.min(STRIP, HW - x);
      lctx.drawImage(stat, Math.round(x * dpr), 0, Math.max(1, Math.round(w * dpr)), sh, x0 + x + vy * d * 34, HY + vp * d * 16, w + 0.6, HH);
    }
  }
  // the statue glitches in short bursts every few seconds, and more when the pointer moves quickly
  function drawGlitch(t) {
    if (!stat || reduce) return;
    var cyc = (t % 17000) / 17000, burst = cyc < 0.026 ? Math.sin(cyc / 0.026 * Math.PI) : 0, gl = Math.max(burst * 0.42, Math.max(0, we - 0.12) * 0.6);
    if (runStart < 0 && t > nextRun && (cyc < lastCyc)) runStart = t;
    lastCyc = cyc;
    if (runStart >= 0) { runU = (t - runStart) / 3000; if (runU >= 1) { runStart = -1; runU = 0; nextRun = t + 1200; } } else runU = 0;
    pxk = runU; act = Math.max(smooth(0.05, 0.4, we), runStart >= 0 ? Math.sin(Math.PI * runU) * 0.8 : 0);
    if (gl < 0.03) return;
    var step = Math.floor(t / 210), sw = stat.width, sh = stat.height, i, n = 1 + Math.round(gl * 3);
    lctx.save(); lctx.imageSmoothingEnabled = false;
    // red, green and blue edges: three offset copies sit behind the statue so only their rims show
    if (!chans) { lctx.restore(); return; }
    var base = 1 + 4 * gl, jx = (hash(step * 1.3) - 0.5) * 2 * gl * 3, jy = (hash(step * 2.7) - 0.5) * 2 * gl * 2, bx0 = HX + vy * 0.5 * 34 + jx, by0 = HY + vp * 8 + jy;
    lctx.globalCompositeOperation = 'destination-over';
    // each colour is drawn in horizontal strips that stutter sideways on their own, so the edges look torn and glitchy
    var SH = 6, ns = Math.ceil(HH / SH), sc = [[-1, -0.35, 0], [0.15, 0.9, 1], [1, 0.35, 2]];
    for (var ci = 0; ci < 3; ci++) {
      var ch = chans[ci === 1 ? 1 : (ci === 0 ? 0 : 2)], cfg = sc[ci];
      lctx.globalAlpha = Math.min(0.62, (ci === 1 ? 0.2 : 0.3) + gl * 0.7);
      for (var si = 0; si < ns; si++) {
        var hv = hash(si * 3.7 + step * 9.3 + ci * 17.1), tear = hv > 0.82 ? (hash(si + step * 4.1 + ci) - 0.5) * 2 * (2 + 8 * gl) : 0;
        var sy0 = si * SH, sh2 = Math.min(SH, HH - sy0);
        lctx.drawImage(ch, 0, Math.round(sy0 * dpr), sw, Math.max(1, Math.round(sh2 * dpr)), bx0 + cfg[0] * base + tear, by0 + sy0 + cfg[1] * base, HW, sh2);
      }
    }
    // the statue itself tears: a few chunky bands of the picture slide sideways with red and blue ghosts on them
    var nb = 2 + Math.round(gl * 4);
    for (var bi = 0; bi < nb; bi++) {
      var r1 = hash(step * 7.7 + bi * 3.1), r2 = hash(step * 2.3 + bi * 5.9), r3 = hash(step * 9.1 + bi * 1.7);
      var byy = Math.floor(HH * (0.04 + r1 * 0.78)), bhh = 4 + Math.floor(r2 * (6 + 8 * gl)), ddx = (r3 < 0.5 ? -1 : 1) * (2 + (hash(step + bi) * 6) * (0.4 + gl)), srcy = Math.round(byy * dpr), srch = Math.max(1, Math.round(bhh * dpr));
      lctx.globalAlpha = 1;
      lctx.globalCompositeOperation = 'source-over'; lctx.drawImage(stat, 0, srcy, sw, srch, bx0 + ddx, by0 + byy, HW, bhh);
      lctx.globalCompositeOperation = 'multiply'; lctx.globalAlpha = Math.min(0.5, 0.22 + gl * 0.5);
      var cc = chans[r1 < 0.5 ? 0 : 2], side = r1 < 0.5 ? -1 : 1;
      lctx.drawImage(cc, 0, srcy, sw, srch, bx0 + ddx + side * (2 + gl * 3), by0 + byy, HW, bhh);
    }
    lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1;
    lctx.restore();
  }
  // a black visor over the eyes, tilted to match the head: it reads ENCRYPTED and flickers to 404 NOT FOUND when the statue glitches
  function drawBar(t) {
    var cx0 = HX + HW * 0.387, d = depthAt(cx0), bw = HW * 0.43, bh = 26;
    var hot = !reduce && act > 0.3, gj = hot ? (hash(Math.floor(t / 90) * 3.3) - 0.5) * 7 : 0;
    var cx = cx0 + vy * d * 34 + gj, cy = HY + HH * 0.328 + vp * d * 16, ang = -0.17 + vy * 0.045 + vp * 0.02, ac = isNeon() ? '56,232,255' : night ? '61,252,156' : '255,106,61';
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.translate(cx, cy); ctx.rotate(ang); if (mirrored()) ctx.scale(-1, 1); // keeps the words readable
    var l = -bw / 2, r = bw / 2, tp = -bh / 2, bt = bh / 2, cut = 9;
    ctx.beginPath(); ctx.moveTo(l + cut, tp); ctx.lineTo(r, tp); ctx.lineTo(r - cut, bt); ctx.lineTo(l, bt); ctx.closePath();
    ctx.shadowColor = 'rgba(' + ac + ',.55)'; ctx.shadowBlur = night ? 14 : 8; ctx.fillStyle = '#020605'; ctx.fill(); ctx.shadowBlur = 0;
    ctx.save(); ctx.clip();
    var sx = l + ((t / 2600) % 1.6 - 0.3) * bw; ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(sx, tp, 22, bh);
    ctx.fillStyle = 'rgba(' + ac + ',.9)'; ctx.fillRect(l, bt - 2, bw, 2);
    for (var k = 0; k < 4; k++) ctx.fillRect(l + 12 + k * 5, tp + 4, 2, 5);
    ctx.fillStyle = 'rgba(205,70,80,.62)'; ctx.font = '600 8px ui-monospace, Menlo, monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; try { ctx.direction = 'ltr'; ctx.letterSpacing = '1px'; } catch (e) {}
    ctx.fillText(hot ? 'ERR 0x194' : 'AES-256', r - 9, tp + 4);
    ctx.restore();
    ctx.font = '700 13px ui-monospace, "SF Mono", Menlo, Consolas, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; try { ctx.letterSpacing = '2px'; } catch (e) {}
    var txt = hot ? '404 NOT FOUND' : 'ENCRYPTED', tx = -7, ty = 1;
    if (hot) { ctx.fillStyle = 'rgba(255,30,70,.85)'; ctx.fillText(txt, tx - 2, ty); ctx.fillStyle = night && !isNeon() ? 'rgba(255,216,77,.85)' : 'rgba(40,120,255,.85)'; ctx.fillText(txt, tx + 2, ty); }
    ctx.fillStyle = isNeon() ? '#38e8ff' : night ? '#3dfc9c' : '#ffffff'; ctx.fillText(txt, tx, ty);
    if (!hot && (t / 520) % 2 < 1) { ctx.textAlign = 'left'; ctx.fillText('_', tx + ctx.measureText(txt).width / 2 + 1, ty); }
    ctx.restore();
  }
  function smooth(e0, e1, x) { var q = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return q * q * (3 - 2 * q); }
  var lastAct = -1e9;
  function drawCells(t) {
    if (act >= 0.02) lastAct = t;
    if (!stat || reduce || t - lastAct > 5600) return;
    var START = SPLIT - 30, span = HX + HW - START + 4;
    lctx.save(); lctx.imageSmoothingEnabled = true; lctx.globalCompositeOperation = 'source-over';
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i], gx = HX + c.x; if (gx < START) continue;
      var ph = (t / 3600) * (0.7 + c.r2 * 0.9) + c.r1 * 7, k = Math.floor(ph), g = ph - k;
      // a piece may only leave at the start of its own cycle, and only if there is energy right then: it always begins on the statue
      if (c.k !== k) {
        c.k = k;
        var a0 = Math.max(0, (gx - START) / span + (c.r1 - 0.5) * 0.1);
        c.on = act >= 0.02 && c.r2 <= (0.3 + a0 * 1.1) * act + 0.1;
        c.amp = Math.min(1, act * 3); c.sc = 0.6 + 0.4 * act;
      }
      if (!c.on) continue;
      var d = depthAt(gx), dist = g * (0.35 + 0.65 * g) * (50 + c.r2 * 300) * c.sc;
      var x = gx + vy * d * 34 + dist * (0.75 + c.r1 * 0.5), y = HY + c.y + vp * d * 16;
      x = Math.round(x / CELL) * CELL; y = Math.round(y / CELL) * CELL;
      var size = CELL * (1 - 0.6 * smooth(0.3, 1, g)), tone = smooth(0.1, 0.7, g);
      var al = smooth(0, 0.03, g) * (1 - smooth(0.6, 1, g)) * (1 - smooth(W - 150, W - 20, x)) * (night ? 0.95 : 0.9) * c.amp; if (al < 0.03) continue;
      if (g < 0.6) { lctx.globalCompositeOperation = 'destination-out'; lctx.globalAlpha = Math.min(1, c.amp * 1.2 * smooth(0, 0.25, g) * (1 - smooth(0.35, 0.6, g))); lctx.fillRect(HX + c.x + vy * d * 34, HY + c.y + vp * d * 16, CELL, CELL); lctx.globalCompositeOperation = 'source-over'; }
      var sx = Math.round(c.x * dpr), sy = Math.round(c.y * dpr), sz = Math.round(CELL * dpr);
      if (tone < 0.98) { lctx.globalAlpha = al * (1 - tone); lctx.drawImage(stat, sx, sy, sz, sz, x, y, size, size); }
      if (tone > 0.02) { lctx.globalAlpha = al * tone; lctx.drawImage(green, sx, sy, sz, sz, x, y, size, size); }
    }
    lctx.restore();
  }
  function drawShards(t) {
    ctx.save(); ctx.lineWidth = 1;
    shards.forEach(function (s) {
      var ph = reduce ? s.a : ((t * 0.000035 * (0.5 + s.b) + s.a) % 1);
      var x = SHARDX + 30 + ph * 190 * (0.5 + s.c), y = 90 + s.b * 420 - ph * 70 * s.k + Math.sin(t / 1200 + s.a * 9) * 6;
      var al = Math.sin(ph * Math.PI) * 0.75; if (al < 0.02) return;
      var rot = reduce ? s.k * 3 : t / 2400 * (s.k - 0.5) * 4 + s.a * 6;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
      if (s.k > 0.55) { ctx.moveTo(0, -s.s * 0.8); ctx.lineTo(s.s * 0.7, s.s * 0.5); ctx.lineTo(-s.s * 0.6, s.s * 0.4); ctx.closePath(); }
      else ctx.rect(-s.s * 0.3, -s.s * 0.3, s.s * 0.6, s.s * 0.6);
      ctx.strokeStyle = 'rgba(' + (isNeon() ? '255,200,240' : night ? '200,255,225' : '83,66,255') + ',' + al + ')'; ctx.fillStyle = (isNeon() ? 'rgba(255,79,216,' : night ? 'rgba(120,255,190,' : 'rgba(83,66,255,') + al * 0.16 + ')'; ctx.fill(); ctx.stroke(); ctx.restore();
    });
    ctx.restore();
  }
  function drawStar(t) {
    var pulse = reduce ? 1 : 0.85 + 0.15 * Math.sin(t / 380), found = starFound || (window.UI && UI.starSaved);
    ctx.save(); ctx.translate(STAR.x, STAR.y); ctx.scale(pulse * (starOn ? 1.3 : 1), pulse * (starOn ? 1.3 : 1));
    ctx.shadowColor = found ? (night ? '#f2d675' : '#ff6a3d') : (night ? '#43f5a4' : '#5342ff'); ctx.shadowBlur = night ? 16 : 5; ctx.fillStyle = found ? '#f2d675' : (starOn ? '#fff' : (night ? '#c8ffe4' : '#ff6a3d'));
    ctx.beginPath(); for (var s = 0; s < 10; s++) { var r = s % 2 ? 3.6 : 9, an = -Math.PI / 2 + s * Math.PI / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fill(); ctx.restore();
  }
  var lastT = 0, fn = 1;
  function frame(t) {
    fn = lastT ? Math.max(1, Math.min(40, Math.round((t - lastT) / 16.7))) : 1; lastT = t;
    if (!visible || document.hidden) return;
    t = t || 0;
    if (reduce) { yaw = 0; pitch = 0; energy = 0; } else { yaw += (ty - yaw) * 0.13; pitch += (tp - pitch) * 0.13; for (var q = 0; q < fn; q++) energy *= 0.987; }
    wasMoving = Logic.isMoving(energy);
    vy = yaw + (reduce ? 0 : Math.sin(t / 1500) * 0.22); vp = pitch + (reduce ? 0 : Math.sin(t / 1900 + 1) * 0.1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, W);
    var halo = ctx.createRadialGradient(SPLIT + 60, 280, 20, SPLIT + 60, 280, 260); halo.addColorStop(0, isNeon() ? 'rgba(255,79,216,.14)' : night ? 'rgba(61,252,156,.12)' : 'rgba(83,66,255,.1)'); halo.addColorStop(1, 'rgba(139,227,174,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, W);
    ribbons(t);
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0); lctx.globalAlpha = 1; lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, W, W);
    drawStatue();
    drawGlitch(t);
    drawCells(t);
    var fg = lctx.createLinearGradient(0, HY + HH * 0.72, 0, HY + HH); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
    lctx.globalCompositeOperation = 'destination-out'; lctx.fillStyle = fg; lctx.fillRect(0, HY + HH * 0.72, W, HH); lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lay, 0, 0, W, W);
    drawBar(t);
    drawShards(t); drawStar(t);
    if (!reduce) requestAnimationFrame(frame);
  }
  function refresh() { night = document.documentElement.dataset.theme !== 'day'; var ns = src() + (isNeon() ? '#neon' : ''); if (ns !== curSrc) { curSrc = ns; img.src = ns; } if (reduce) { visible = true; frame(0); } }
  window.Head = { refresh: refresh };
  night = document.documentElement.dataset.theme !== 'day';
  requestAnimationFrame(frame);
})();
