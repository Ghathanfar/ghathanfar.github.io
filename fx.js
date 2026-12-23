// Button magic: decode-on-hover text, magnetic buttons, .
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var S = window.STR, doc = document.documentElement;
  function t(k) { var l = doc.lang === 'ar' ? 'ar' : 'en'; return (S[l] && S[l][k]) || k; }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }


  // ---- decode on hover: the label scrambles, then settles letter by letter behind a blinking cursor ----
  var GL = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&*+=<>', run = new WeakMap();
  function plain(b) { return b.childNodes.length === 1 && b.firstChild.nodeType === 3 && b.textContent.length >= 3 && b.textContent.length <= 40 && !/[\u0600-\u06FF]/.test(b.textContent); }
  function decode(b) {
    if (reduce || !b.matches('#nav button') || !plain(b) || run.has(b)) return;
    var node = b.firstChild, txt = node.nodeValue, n = txt.length, t0 = performance.now(), dur = Math.max(300, Math.min(1200, 220 + n * 65));
    b.style.width = b.getBoundingClientRect().width + 'px'; b.style.whiteSpace = 'nowrap';
    var r = { id: 0, node: node, txt: txt }; run.set(b, r);
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur), done = Math.floor(p * n), rest = '', i, bk = Math.floor((now - t0) / 140);
      function gch(k) { var v = Math.sin(k * 12.9898 + bk * 78.233) * 43758.5453; return GL[Math.floor((v - Math.floor(v)) * GL.length)]; }
      for (i = done + 1; i < n; i++) rest += (i <= done + 2 && txt[i] !== ' ') ? gch(i) : txt[i];
      node.nodeValue = p < 1 ? txt.slice(0, done) + '\u258c' + rest : txt;
      if (p < 1) r.id = requestAnimationFrame(step); else { run.delete(b); b.style.width = ''; b.style.whiteSpace = ''; }
    })(t0);
    blip(660, 880, 0.04, 0.012);
  }
  // leaving the button stops the effect at once and puts the real label back
  function stopDecode(b) { var r = run.get(b); if (!r) return; cancelAnimationFrame(r.id); r.node.nodeValue = r.txt; run.delete(b); b.style.width = ''; b.style.whiteSpace = ''; }
  if (fine) document.addEventListener('pointerout', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return; stopDecode(b);
  });
  if (fine) document.addEventListener('pointerover', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return; decode(b);
  });

  // ---- magnetic: buttons lean toward the pointer when it gets close ----
  if (fine && !reduce) {
    var st = new Map(), px = -999, py = -999, raf = 0;
    document.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    document.addEventListener('pointerleave', function () { px = py = -999; if (!raf) raf = requestAnimationFrame(tick); });
    function tick() {
      raf = 0; var list = document.querySelectorAll('nav#nav button, button.primary, .controls button, .car-nav button, .crumb'), busy = false;
      list.forEach(function (b) {
        var r = b.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) { if (st.has(b)) { b.style.translate = ''; st.delete(b); } return; }
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy), reach = Math.max(r.width, r.height) * 0.5 + 46;
        var s = st.get(b) || { x: 0, y: 0 }, k = d < reach ? 1 - d / reach : 0, tx = dx * 0.16 * k, ty = dy * 0.22 * k;
        s.x += (tx - s.x) * 0.07; s.y += (ty - s.y) * 0.07;
        if (Math.abs(s.x) < 0.05 && Math.abs(s.y) < 0.05 && k === 0) { if (st.has(b)) { b.style.translate = ''; st.delete(b); } return; }
        st.set(b, s); b.style.translate = s.x.toFixed(2) + 'px ' + s.y.toFixed(2) + 'px'; busy = true;
      });
      if (busy) raf = requestAnimationFrame(tick);
    }
  }

  // ---- top bar: slides in, shrinks a little once you scroll, and draws your reading progress along its edge ----
  var top = document.querySelector('.top');
  if (top) {
    var bar = document.createElement('i'); bar.className = 'top-prog'; bar.setAttribute('aria-hidden', 'true'); top.appendChild(bar);
    var tk = 0;
    function topUpd() { tk = 0; var y = window.scrollY, m = Math.max(1, document.documentElement.scrollHeight - innerHeight); top.classList.toggle('small', y > 60); bar.style.transform = 'scaleX(' + Math.min(1, y / m).toFixed(4) + ')'; }
    window.addEventListener('scroll', function () { if (!tk) tk = requestAnimationFrame(topUpd); }, { passive: true }); topUpd();
  }

  // ---- hero writing: appears line by line, again whenever you scroll back up to it ----
  var hero = document.querySelector('.hero');
  if (hero && !reduce && 'IntersectionObserver' in window) {
    var kids = hero.querySelectorAll('.hero-text > *'); kids.forEach(function (k, i) { k.style.setProperty('--i', i); });
    var seen = false;
    function wrapWords(el) {
      if (el.querySelector('.w')) return; var idx = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.nodeValue.split(/(\s+)/).forEach(function (part) {
              if (!part) return; if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
              var w = document.createElement('span'), i = document.createElement('span'); w.className = 'w'; i.className = 'wi'; i.style.setProperty('--wi', idx++); i.textContent = part; w.appendChild(i); frag.appendChild(w);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1) walk(c);
        });
      })(el);
    }
    var hlEl = document.getElementById('headline');
    if (hlEl) hlEl.addEventListener('animationend', function (e) { var w = e.target; if (w.classList && w.classList.contains('wi') && !w.parentNode.nextSibling && !w.parentNode.parentNode.nextSibling) hlEl.classList.add('hl-done'); });
    function play() { var hl = document.getElementById('headline'); if (hl) { hl.classList.remove('hl-done'); wrapWords(hl); } doc.classList.remove('hero-js'); hero.classList.remove('hero-go'); void hero.offsetWidth; hero.classList.add('hero-go'); }
    // the entrance plays once; replaying it made the buttons vanish and pop back when you scrolled home
    new IntersectionObserver(function (l) {
      l.forEach(function (en) {
        if (!seen) { if (en.isIntersecting && en.intersectionRatio > 0.35) { seen = true; play(); } return; }
        // only the statue scans in again; it is hidden while off screen so it does not flash first
        var hw = hero.querySelector('.headwrap');
        if (!en.isIntersecting) hw.classList.add('away');
        else if (en.intersectionRatio > 0.15 && hw.classList.contains('away')) { hw.classList.add('reset'); hw.classList.remove('away'); void hw.offsetWidth; hw.classList.remove('reset'); }
      });
    }, { threshold: [0, 0.15, 0.35] }).observe(hero);
    setTimeout(function () { if (!seen) { seen = true; play(); } }, 600);
  } else doc.classList.remove('hero-js');

  // ---- top bar: your name, then a trail of the sections you have visited, each one sliding in beside the last ----
  var brandBox = document.querySelector('.brand');
  if (brandBox) {
    var trail = document.createElement('nav'), pill = document.createElement('i'); trail.className = 'crumbs'; pill.className = 'crumb-pill'; pill.setAttribute('aria-hidden', 'true'); trail.appendChild(pill); brandBox.appendChild(trail);
    var ids = ['home', 'about', 'skills', 'projects', 'experience', 'contact'], keyOf = { home: 'secHome', about: 'aboutH', skills: 'skillsPlain', projects: 'projectsH', experience: 'expH', contact: 'contactH' };
    var seen2 = {}, cur = '', btns = {}, settle = 0, leafDx = 0, leaf = document.querySelector('.brand .leaf');
    function movePill() {
      var b = btns[cur]; if (!b) return; var tr = trail.getBoundingClientRect(), r = b.getBoundingClientRect(), rtl = getComputedStyle(trail).direction === 'rtl';
      if (leaf && r.width > 0) { var br = brandBox.getBoundingClientRect(), lw = leaf.offsetWidth, home = rtl ? br.right - lw : br.left, want = rtl ? r.right - lw - 8 : r.left + 8; leafDx = want - home; leaf.style.translate = leafDx + 'px 0'; }
      pill.style.width = r.width + 'px'; pill.style.height = r.height + 'px'; pill.style.transform = 'translate(' + (r.left - tr.left) + 'px,' + (r.top - tr.top) + 'px)'; pill.style.opacity = 1;
    }
    function keepPill() { var t0 = performance.now(); cancelAnimationFrame(settle); (function f() { movePill(); if (performance.now() - t0 < 1300) settle = requestAnimationFrame(f); })(); }
    function label(id) { return t(keyOf[id]); }
    function fit() {
      trail.classList.remove('tight'); if (trail.scrollWidth > trail.clientWidth + 2) trail.classList.add('tight');
    }
    function reveal(id) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'crumb'; b.dataset.id = id; b.textContent = label(id);
      b.addEventListener('click', function () { if (id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' }); else { var e = document.getElementById(id); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' }); } });
      btns[id] = b; seen2[id] = 1; trail.appendChild(b);
      if (!reduce) { b.style.transition = 'none'; b.classList.add('on'); var w = b.getBoundingClientRect().width; void b.offsetWidth; b.style.transition = ''; b.style.setProperty('--w', w + 'px'); b.classList.add('enter'); b.addEventListener('animationend', function () { b.classList.remove('enter'); }, { once: true }); }
    }
    function where() {
      var id = 'home', line = innerHeight * 0.4;
      ['about', 'skills', 'projects', 'experience', 'contact'].forEach(function (s) { var e = document.getElementById(s); if (e && e.getBoundingClientRect().top <= line) id = s; });
      if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 6) id = 'contact';
      return id;
    }
    // ---- the leaf: a flip when you reach a new section, gold dust while you scroll, and tiny leaves drifting down when you click it ----
    function leafFlip() {
      if (!leaf || !leaf.animate) return;
      leaf.animate([{ marginTop: '-7px' }, { marginTop: '-24px', offset: 0.4 }, { marginTop: '-7px' }], { duration: 760, easing: 'cubic-bezier(.3,.7,.4,1)' });
      leaf.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(200deg) scale(1.7)', offset: 0.45 }, { transform: 'rotate(360deg) scale(1)' }], { duration: 900, easing: 'cubic-bezier(.34,1.4,.5,1)' });
    }
    function fly(css, kf, opt) { var e = document.createElement('span'); e.className = 'fxbit'; e.style.cssText = css; document.body.appendChild(e); var a = e.animate(kf, opt); a.onfinish = function () { e.remove(); }; return e; }
    var lastDust = 0, lastY = window.scrollY;
    function dust() {
      if (!leaf || reduce) return; var y = window.scrollY, dy = y - lastY; lastY = y; var now = performance.now();
      if (Math.abs(dy) < 3 || now - lastDust < 55) return; lastDust = now;
      var r = leaf.getBoundingClientRect(), x = r.left + r.width / 2 + (Math.random() - 0.5) * 6, yy = r.top + r.height / 2, s = 2 + Math.random() * 2.5, dir = dy > 0 ? 1 : -1;
      fly('left:' + x + 'px;top:' + yy + 'px;width:' + s + 'px;height:' + s + 'px;border-radius:50%;background:#f6dc83;box-shadow:0 0 6px 1px rgba(242,214,117,.85)',
        [{ transform: 'translate(0,0) scale(1)', opacity: 0.95 }, { transform: 'translate(' + ((Math.random() - 0.5) * 26) + 'px,' + (dir * (14 + Math.random() * 22)) + 'px) scale(.2)', opacity: 0 }], { duration: 700 + Math.random() * 400, easing: 'ease-out' });
    }
    window.addEventListener('scroll', dust, { passive: true });
    if (leaf) {
      leaf.style.cursor = 'pointer';
      leaf.addEventListener('click', function () {
        if (reduce) return; var r = leaf.getBoundingClientRect(), n = 9, i;
        leafFlip();
        for (i = 0; i < n; i++) {
          (function (i) {
            var sz = 7 + Math.random() * 6, dx = (Math.random() - 0.3) * 90, dy2 = 120 + Math.random() * 190, rot = (Math.random() - 0.5) * 520, sw = (Math.random() - 0.5) * 50, gold = Math.random() < 0.35;
            fly('left:' + (r.left + r.width / 2 - sz / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;width:' + sz + 'px;height:' + sz + 'px;border-radius:1px ' + sz + 'px 1px ' + sz + 'px;background:' + (gold ? '#f6dc83' : 'var(--accent)') + ';box-shadow:0 0 8px ' + (gold ? 'rgba(242,214,117,.8)' : 'var(--accent)'),
              [{ transform: 'translate(0,0) rotate(0) scale(.3)', opacity: 0 }, { transform: 'translate(' + (dx * 0.3 + sw) + 'px,' + (dy2 * 0.3) + 'px) rotate(' + (rot * 0.3) + 'deg) scale(1)', opacity: 1, offset: 0.2 }, { transform: 'translate(' + (dx - sw) + 'px,' + (dy2 * 0.65) + 'px) rotate(' + (rot * 0.7) + 'deg) scale(1)', opacity: 0.9, offset: 0.6 }, { transform: 'translate(' + dx + 'px,' + dy2 + 'px) rotate(' + rot + 'deg) scale(.8)', opacity: 0 }],
              { duration: 1500 + Math.random() * 1100, delay: i * 45, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' });
          })(i);
        }
      });
    }
    function paintTrail(force) {
      var id = where(); if (id === cur && !force) return;
      if (!seen2[id]) reveal(id);
      if (cur && !reduce) leafFlip();
      cur = id; Object.keys(btns).forEach(function (k) { btns[k].classList.toggle('on', k === id); btns[k].setAttribute('aria-current', k === id ? 'true' : 'false'); });
      fit(); keepPill();
    }
    trail.setAttribute('aria-label', t('secTrail'));
    var lk = 0; window.addEventListener('scroll', function () { if (!lk) lk = requestAnimationFrame(function () { lk = 0; paintTrail(false); }); }, { passive: true });
    window.addEventListener('resize', function () { fit(); keepPill(); });
    new MutationObserver(function () { Object.keys(btns).forEach(function (k) { btns[k].textContent = label(k); }); trail.setAttribute('aria-label', t('secTrail')); fit(); keepPill(); }).observe(doc, { attributes: true, attributeFilter: ['lang'] });
    paintTrail(true);
  }
})();

// ---- the background: a live "network scan" (same idea as Sentinel): drifting nodes joined by faint lines, scan pulses that spread out from a node, and lines from your pointer that probe the nodes near it ----
(function () {
  var cv = document.getElementById('stars'); if (!cv) return;
  var ctx = cv.getContext('2d'), doc = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, nodes = [], pulses = [], pt = { x: -9999, y: -9999 }, last = 0, raf = 0, sy = 0;
  function size() {
    W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.max(22, Math.min(64, Math.round(W * H / 30000))); nodes = [];
    for (var i = 0; i < n; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.09, vy: (Math.random() - 0.5) * 0.09, r: 1.1 + Math.random() * 1.8, hot: Math.random() < 0.09, z: 0.3 + Math.random() * 0.7 });
  }
  function frame(t) {
    var dt = Math.min((t - last) / 16.7 || 1, 3), day = doc.dataset.theme === 'day', i, j, a, b, d; last = t;
    var C = day ? { node: '83,66,255', hot: '255,106,61', probe: '255,106,61', link: '83,66,255' } : doc.dataset.skin === 'neon' ? { node: '56,232,255', hot: '255,79,216', probe: '180,255,57', link: '255,79,216' } : { node: '61,252,156', hot: '242,214,117', probe: '242,214,117', link: '61,252,156' };
    ctx.clearRect(0, 0, W, H);
    var LINK = 150, PROBE = 200;
    for (i = 0; i < nodes.length; i++) { a = nodes[i]; if (!reduce) { a.x += a.vx * dt; a.y += a.vy * dt; } if (a.x < -10) a.x = W + 10; else if (a.x > W + 10) a.x = -10; if (a.y < -10) a.y = H + 10; else if (a.y > H + 10) a.y = -10; }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i]; var ay = a.y;
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j]; d = Math.hypot(a.x - b.x, ay - b.y);
        if (d < LINK) { ctx.strokeStyle = 'rgba(' + C.link + ',' + ((1 - d / LINK) * 0.16).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, ay); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      d = Math.hypot(a.x - pt.x, ay - pt.y);
      if (d < PROBE) { ctx.strokeStyle = 'rgba(' + C.probe + ',' + ((1 - d / PROBE) * 0.35).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, ay); ctx.lineTo(pt.x, pt.y); ctx.stroke(); }
    }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i]; var y = a.y, near = Math.max(0, 1 - Math.hypot(a.x - pt.x, y - pt.y) / PROBE);
      ctx.fillStyle = 'rgba(' + (a.hot ? C.hot : C.node) + ',' + Math.min(1, (a.hot ? 0.6 : 0.4) + near * 0.15).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(a.x, y, (a.hot ? a.r + 0.9 : a.r) * (1 + near * 0.7), 0, 6.283); ctx.fill();
      if (a.hot) { ctx.fillStyle = 'rgba(' + C.hot + ',0.14)'; ctx.beginPath(); ctx.arc(a.x, y, a.r * 5, 0, 6.283); ctx.fill(); }
    }
    // scan pulses: a ring spreads out from a random node and fades
    if (!reduce) {
      if (pulses.length < 1 && Math.random() < 0.0018 * dt) { a = nodes[(Math.random() * nodes.length) | 0]; pulses.push({ x: a.x, y: a.y, r: 0, hot: a.hot }); }
      pulses = pulses.filter(function (p) { return p.r < 280; });
      for (i = 0; i < pulses.length; i++) { var p = pulses[i]; p.r += 0.7 * dt; ctx.strokeStyle = 'rgba(' + (p.hot ? C.hot : C.node) + ',' + ((1 - p.r / 280) * 0.3).toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.stroke(); }
    }
    if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);
  }
  addEventListener('resize', function () { cancelAnimationFrame(raf); size(); raf = requestAnimationFrame(frame); });
  addEventListener('pointermove', function (e) { pt.x = e.clientX; pt.y = e.clientY; }, { passive: true });
  addEventListener('scroll', function () { sy = scrollY; }, { passive: true });
  document.addEventListener('pointerleave', function () { pt.x = pt.y = -9999; });
  document.addEventListener('visibilitychange', function () { cancelAnimationFrame(raf); if (!document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } });
  size(); raf = requestAnimationFrame(frame);
})();

// the pointer glitches for a moment every few seconds (not for people who ask for reduced motion)
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement, frames = ['1', '2', '1', '2', ''];
  setInterval(function () {
    if (document.hidden) return;
    frames.forEach(function (f, i) { setTimeout(function () { if (f) root.setAttribute('data-curg', f); else root.removeAttribute('data-curg'); }, i * 70); });
  }, 2600);
})();
