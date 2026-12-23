// Page behaviour: language, theme, sections, panels, video and game.
(function () {
  var C = window.CONTENT, S = window.STR, L = window.Logic;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = matchMedia('(pointer: coarse)').matches;
  var store; try { store = window.localStorage; } catch (e) { store = null; }
  function get(k) { try { return store && store.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { store && store.setItem(k, v); } catch (e) {} }
  var $ = function (id) { return document.getElementById(id); };
  var lang = get('portfolio-lang') === 'ar' || (!get('portfolio-lang') && /^ar/i.test(navigator.language || '')) ? 'ar' : 'en';
  var game = null, phase = 'ask', openId = null;
  var UI = window.UI = { starSaved: L.hasStar(store || { getItem: function () { return null; } }) };

  function t(k, vars) {
    var s = S[lang][k]; if (s === undefined) s = S.en[k] || k;
    if (vars) Object.keys(vars).forEach(function (v) { s = s.replace('{' + v + '}', vars[v]); });
    return s;
  }
  function p(v) { return L.pick(v, lang); }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    });
    (function add(list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i]; if (c === null || c === undefined || c === false) continue;
        if (Array.isArray(c)) add(c); else el.append(c.nodeType ? c : document.createTextNode(String(c)));
      }
    })(Array.prototype.slice.call(arguments, 2));
    return el;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) el.append(arguments[i].nodeType ? arguments[i] : document.createTextNode(arguments[i]));
    return el;
  }
  function toast(msg) { var el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 2800); }

  var NAV = [['projects', 'nav_projects', 'primary'], ['contact', 'nav_contact', 'primary alt'], ['game', 'nav_game', 'quiet']];
  function goTo(id) {
    var map = { projects: 'projects', experience: 'experience', contact: 'contact' };
    if (map[id]) { var el = $(map[id]); el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); el.focus({ preventScroll: true }); el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); }
    else openPanel(id);
  }
  UI.open = goTo;
  UI.refreshPill = function () {};
  UI.starFound = function () {
    if (UI.starSaved) { toast(t('starAgain')); return; }
    UI.starSaved = true; L.saveStar(store || { setItem: function () {} }); showBadge(); toast(t('starToast'));
  };
  function showBadge() { var b = $('starbadge'); b.hidden = !UI.starSaved; b.textContent = t('starBadge'); }

  // ---------- effects: text decode and odometer ----------
  var decObs = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { decodeEl(e.target, e.target.dataset.text); decObs.unobserve(e.target); } });
  }, { threshold: 0.6 }) : null;
  function decodeEl(el, text) {
    el.setAttribute('aria-label', text);
    if (reduce || lang === 'ar') { el.textContent = text; return; }
    var t0 = null, dur = 850;
    (function step(ts) {
      if (t0 === null) t0 = ts;
      var pr = Math.min(1, (ts - t0) / dur);
      el.textContent = L.decode(text, pr, Math.random);
      if (pr < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  function title(text) {
    var el = h('h2', { class: 'dec', 'data-text': text, 'aria-label': text }, text);
    if (decObs && !reduce && lang !== 'ar') decObs.observe(el);
    return el;
  }
  var odoObs = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.isIntersecting) { e.target.querySelectorAll('.strip').forEach(function (s) { s.style.transform = 'translateY(-' + s.dataset.d + 'em)'; }); odoObs.unobserve(e.target); } });
  }, { threshold: 0.5 }) : null;
  function odo(n, prefix, suffix) {
    var box = h('span', { class: 'odo', role: 'img', 'aria-label': (prefix || '') + n + (suffix || '') });
    if (prefix) box.append(h('span', { class: 'fix', 'aria-hidden': 'true' }, prefix));
    L.digits(n).forEach(function (d, i) {
      var strip = h('span', { class: 'strip', 'data-d': d, style: '--d:' + (i * 0.14) + 's', 'aria-hidden': 'true' });
      for (var k = 0; k < 10; k++) strip.append(h('span', null, k));
      box.append(h('span', { class: 'col' }, strip));
    });
    if (suffix) box.append(h('span', { class: 'fix', 'aria-hidden': 'true' }, suffix));
    if (odoObs && !reduce) odoObs.observe(box); else box.querySelectorAll('.strip').forEach(function (s) { s.style.transform = 'translateY(-' + s.dataset.d + 'em)'; });
    return box;
  }

  // ---------- sections ----------
  function renderTop(first) {
    document.documentElement.lang = lang; document.documentElement.dir = L.dir(lang);
    var cut = C.name.indexOf(' '); clear($('brand')).append(C.name.slice(0, cut), h('span', { class: 'brand-rest' }, C.name.slice(cut)));
    var hl = $('headline'); hl.textContent = ''; hl.append(t('heroA') + ' ', h('em', null, t('heroB')));
    $('eyebrow').textContent = t('eyebrow'); var fl = $('fields'), names = t('fields'); fl.lang = lang; fl.dir = L.dir(lang); fl.textContent = '';
    fl.append(h('span', { class: 'glitch', 'data-text': names[0] }, names[0]), ' · ' + names.slice(1).join(' · ')); var tl = $('tagline'), most = t('most'), cyber = t('cyber'); tl.textContent = '';
    t('tagline').split(new RegExp('(' + cyber + '|' + most + ')')).forEach(function (part) {
      if (part === most) tl.append(h('span', { class: 'most' }, part));
      else if (part === cyber && lang !== 'en') tl.append(h('span', { class: 'glitch', 'data-text': part }, part));
      else if (part === cyber || part.indexOf('. ') < 0) { if (part) tl.append(part); }
      else tl.append(part.slice(0, part.indexOf('. ') + 1), h('br'), part.slice(part.indexOf('. ') + 2));
    });
    document.title = C.name + ' | ' + p(C.title);
    drawModes(); $('lang').textContent = t('otherLang');
    $('lang').lang = lang === 'ar' ? 'en' : 'ar';
    showBadge(); countLabels();
    clear($('nav')); NAV.forEach(function (n) { $('nav').append(h('button', { type: 'button', class: n[2], onclick: function () { goTo(n[0]); } }, t(n[1]))); });
    $('drawer-close').setAttribute('aria-label', t('close')); $('drawer-title').textContent = t('savedH'); $('drawer-empty').textContent = t('savedEmpty');
  }
  function renderAbout() {
    var s = clear($('about')), lead = h('p', { class: 'lead about-lead' });
    var keys = p(C.aboutKey).slice().sort(function (x, y) { return y.length - x.length; });
    // the words that matter are picked out inside the sentence
    p(C.about).split(new RegExp('(' + keys.join('|') + ')')).forEach(function (bit) { if (bit) lead.append(keys.indexOf(bit) < 0 ? bit : h('strong', null, bit)); });
    function chips(list) { return h('div', { class: 'chips' }, list.map(function (k) { return h('span', { class: 'chip warm' }, k); })); }
    // phones fold the long list behind this button; wider screens never show it
    var more = h('button', { type: 'button', class: 'skills-more', 'aria-expanded': 'false', onclick: function () {
      var on = more.closest('.skills-card').classList.toggle('open');
      more.setAttribute('aria-expanded', String(on)); more.textContent = t(on ? 'fewSkills' : 'allSkills');
      if (UI.upd) UI.upd();
    } }, t('allSkills'));
    s.append(title(t('aboutH')), lead,
      h('div', { class: 'about-grid two' },
        h('div', { class: 'glass' }, h('h3', null, t('education')), h('p', null, p(C.education))),
        h('div', { class: 'glass' }, h('h3', null, t('languages')), h('div', { class: 'lang-tiles' }, p(C.languages).split(/[,،] /).map(function (item) {
          var m = item.match(/^(.*?) \((.*)\)$/) || [item, item, ''];
          return h('div', { class: 'lang-tile' }, h('b', null, m[1]), h('small', null, m[2]));
        })))),
      h('div', { class: 'glass skills-card' }, h('h3', null, t('skillsPlain')), more,
        C.aboutGroups.map(function (g, i) { return h('div', { class: 'block ' + (i === C.aboutGroups.length - 1 ? 'also' : 'tech') }, h('h4', null, p(g.name)), chips(g.skills.map(p))); })));
  }
  var cons = null;
  // the skill board shows the courses next to the projects; the project deck does not
  function boardItems() { return C.projects.concat(C.courses); }
  // ---------- skills board: switch skills on, boot a project ----------
  var sels = [];
  function linkedNow() { return sels.length ? L.matches(sels, C.projects).map(function (m) { return m.id; }) : null; }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, cls) { var e = document.createElementNS(SVGNS, tag); if (cls) e.setAttribute('class', cls); return e; }
  function renderSkills() {
    var s = clear($('skills')), ps = boardItems(), nodes = {}, hubs = {}, zones = [], also = [], first = null, most = 0;
    function keyOf(k) { return typeof k === 'string' ? k : k.en; }
    C.skillGroups.forEach(function (g, gi) {
      var stars = [];
      g.skills.forEach(function (k) {
        var key = keyOf(k), used = L.projectsFor(key, ps).length;
        if (!used) { also.push(p(k)); return; }
        var b = h('button', { type: 'button', class: 'star', 'aria-pressed': 'false', onclick: function () { toggleSkill(key); } },
          h('i', { 'aria-hidden': 'true' }, String(used)), h('span', null, p(k)));
        nodes[key] = { el: b, dot: b.firstChild, label: p(k), group: gi }; stars.push(b);
        if (used > most) { most = used; first = b; }
      });
      zones.push(h('div', { class: 'zone g' + gi }, stars.length ? [h('h3', null, p(g.name)), h('div', { class: 'nodes' }, stars)] : null));
    });
    if (first) { first.classList.add('start'); first.append(h('em', null, t('tapMe'))); }
    var rail = h('div', { class: 'hubs' }, ps.map(function (pr) {
      var b = h('button', { type: 'button', class: 'hub', onclick: function () { if (pr === C.courses) cons.status.textContent = p(pr.note); else openProject(pr.id); } }, p(pr.short)); hubs[pr.id] = b; return b;
    }));
    var svg = svgEl('svg', 'wires'); svg.setAttribute('aria-hidden', 'true');
    var beams = svgEl('g'); svg.appendChild(beams);
    var sky = h('div', { class: 'sky', 'data-tab': '0' }, svg, zones.slice(0, 2), rail, zones.slice(2));
    // phones show one group at a time; wider screens never show these
    var tabs = ['tabSec', 'tabCode', 'tabAi'].map(function (k, i) {
      return h('button', { type: 'button', class: 'fk', 'aria-pressed': String(i === 0), onclick: function () { showGroup(i); clearAll(); } }, t(k));
    });
    var status = h('p', { class: 'status', role: 'status' });
    var surprise = h('button', { type: 'button', class: 'fk surprise', onclick: surpriseMe }, t('surprise'));
    var reset = h('button', { type: 'button', class: 'fk reset', onclick: clearAll }, t('clearAll'));
    s.append(title(t('skillsH')), h('p', { class: 'muted' }, t('skillsHint')), h('div', { class: 'map-bar' }, h('div', { class: 'row' }, surprise, reset), status), h('div', { class: 'sk-tabs' }, tabs), sky);
    cons = { map: sky, tabs: tabs, svg: svg, beams: beams, nodes: nodes, hubs: hubs, status: status, reset: reset };
    paintSel();
    if (window.ResizeObserver) { if (wireWatch) wireWatch.disconnect(); wireWatch = new ResizeObserver(drawWires); wireWatch.observe(sky); }
  }
  var wireWatch = null;
  function showGroup(i) {
    cons.map.setAttribute('data-tab', String(i));
    cons.tabs.forEach(function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
  }
  // positions come from layout offsets, so floating stars do not drag the line ends about
  function drawWires() {
    if (!cons || !cons.map.offsetWidth) return;
    function at(el) { var x = el.offsetWidth / 2, y = el.offsetHeight / 2; for (var e = el; e && e !== cons.map; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x: x, y: y }; }
    cons.svg.setAttribute('viewBox', '0 0 ' + cons.map.offsetWidth + ' ' + cons.map.offsetHeight);
    clear(cons.beams);
    sels.forEach(function (k) {
      var node = cons.nodes[k], a = at(node.dot);
      L.projectsFor(k, boardItems()).forEach(function (id, i) {
        var b = at(cons.hubs[id]), mid = (a.y + b.y) / 2, d = 'M' + a.x + ' ' + a.y + 'C' + a.x + ' ' + mid + ' ' + b.x + ' ' + mid + ' ' + b.x + ' ' + b.y;
        var path = svgEl('path', 'beam g' + node.group); path.setAttribute('d', d); path.setAttribute('pathLength', '1'); cons.beams.appendChild(path);
        if (reduce) return;
        var spark = svgEl('circle', 'spark g' + node.group); spark.setAttribute('r', '4');
        var move = svgEl('animateMotion'); move.setAttribute('path', d); move.setAttribute('dur', '1.4s'); move.setAttribute('begin', (i * 0.2) + 's'); move.setAttribute('repeatCount', 'indefinite');
        spark.appendChild(move); cons.beams.appendChild(spark);
      });
    });
  }
  function toggleSkill(k) {
    var i = sels.indexOf(k); sels = i >= 0 ? [] : [k];
    if (i < 0) { var ids = linkedNow() || [], list = visible(); for (var j = 0; j < list.length; j++) if (ids.indexOf(list[j].id) >= 0) { active = j; break; } }
    paintSel();
  }
  function choose(k) { toggleSkill(k); }
  function clearAll() { sels = []; paintSel(); }
  function surpriseMe() {
    var pool = Object.keys(cons.nodes).filter(function (k) { return sels.indexOf(k) < 0 && L.projectsFor(k, boardItems()).length; });
    if (!pool.length) return;
    sels = []; toggleSkill(pool[Math.floor(Math.random() * pool.length)]);
  }
  function paintSel() {
    if (!cons) return;
    var ids = L.matches(sels, boardItems()).map(function (m) { return m.id; });
    Object.keys(cons.nodes).forEach(function (k) { cons.nodes[k].el.setAttribute('aria-pressed', String(sels.indexOf(k) >= 0)); });
    boardItems().forEach(function (pr) { var on = ids.indexOf(pr.id) >= 0; cons.hubs[pr.id].classList.toggle('hit', on); cons.hubs[pr.id].classList.toggle('dim', !!sels.length && !on); });
    cons.map.classList.toggle('picked', !!sels.length);
    if (sels.length) showGroup(cons.nodes[sels[0]].group);
    cons.reset.hidden = !sels.length;
    cons.status.textContent = !sels.length ? '' : ids.length ? t('skillsUsed', { s: sels.map(function (k) { return cons.nodes[k].label; }).join(' + '), p: ids.map(function (id) { return p((id === C.courses.id ? C.courses : byId(id)).short); }).join(', ') }) : t('skillsNone');
    drawWires();
    layoutCar();
  }

  // ---------- projects carousel, drag, swipe, collapse ----------
  var saved = L.loadList(store || { getItem: function () { return null; } }, 'portfolio-saved'), active = 0, car = null;
  function visible() { return C.projects; }
  function byId(id) { return C.projects.filter(function (x) { return x.id === id; })[0]; }
  function persist() { L.saveList(store || { setItem: function () {} }, 'portfolio-saved', saved); }
  function countLabels() { var txt = t('saved') + ' (' + saved.length + ')'; $('tab').textContent = txt; $('saved-btn').textContent = txt; }
  function setSaved(id, on, quiet) {
    var has = saved.indexOf(id) >= 0; if (has === on) return;
    saved = L.toggle(saved, id); persist(); countLabels(); renderFan(false); paintSaveButtons();
    if (!quiet) toast(on ? t('savedToast') : t('removedToast'));
  }
  function paintSaveButtons() {
    if (!car || !car.save) return;
    var on = saved.indexOf(car.saveId) >= 0; car.save.setAttribute('aria-pressed', String(on)); car.save.textContent = on ? '\u2605' : '\u2606';
    car.save.setAttribute('aria-label', on ? t('unsave') : t('save')); car.save.title = on ? t('unsave') : t('save');
  }
  // ---------- projects showcase: one big screen, a strip of thumbnails ----------
  var stageSeen = false, stageObs = null;
  function draw(tag, attrs) { var e = svgEl(tag); Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }
  // simple drawn covers for the projects without a video
  function cover(id) {
    var s = draw('svg', { viewBox: '0 0 320 180', class: 'cover', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' });
    function add(tag, a) { s.appendChild(draw(tag, a)); }
    if (id === 'ai') {
      add('path', { class: 'ln', d: 'M75 90H135M185 90C215 90 215 50 245 50M185 90C215 90 215 130 245 130' });
      [[50, 90, 25], [160, 90, 25], [265, 50, 20], [265, 130, 20]].forEach(function (c) { add('circle', { class: 'sh', cx: c[0], cy: c[1], r: c[2] }); });
      add('path', { class: 'fl', d: 'M160 74l5 11 11 5-11 5-5 11-5-11-11-5 11-5z' });
    } else if (id === 'db') {
      [50, 88, 126].forEach(function (y) { add('path', { class: 'sh', d: 'M95 ' + y + 'v24c0 9 29 16 65 16s65-7 65-16v-24' }); add('ellipse', { class: 'sh', cx: 160, cy: y, rx: 65, ry: 16 }); });
    } else {
      [45, 90, 135].forEach(function (y, i) { add('rect', { class: 'sh', x: 70, y: y - 16, width: 180, height: 32, rx: 9 }); add('circle', { class: 'ln', cx: 90, cy: y, r: 8 }); if (i < 2) add('path', { class: 'ln', d: 'M86 ' + y + 'l3 3 6-7' }); add('path', { class: 'ln', d: 'M110 ' + y + 'h' + (110 - i * 25) }); });
    }
    return s;
  }
  function picture(pr) { return pr.video ? h('img', { src: 'assets/' + pr.video + '-poster.jpg', alt: '', loading: 'lazy' }) : cover(pr.id); }
  // the silent preview only loads and plays while the screen is in view
  function playPreview() {
    if (!car || !car.preview) return;
    if (!stageSeen || reduce || dlg.open) { car.preview.pause(); return; }
    if (!car.preview.getAttribute('src')) car.preview.src = car.preview.dataset.src;
    var run = car.preview.play(); if (run) run.catch(function () {});
  }
  function watch(id) { openId = null; clear(body); openProjectVideo(id); show(); var v = body.querySelector('video'); if (v) { var run = v.play(); if (run) run.catch(function () {}); } }
  function layoutCar() {
    if (!car) return;
    var list = visible(); if (active >= list.length) active = 0;
    var pr = list[active], linked = linkedNow();
    car.thumbs.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === active)); b.classList.toggle('dim', !!(linked && linked.indexOf(list[i].id) < 0)); });
    if (car.shown === pr.id) return;
    car.shown = pr.id;
    var v = null;
    if (pr.video) { v = h('video', { class: 'preview', poster: 'assets/' + pr.video + '-poster.jpg', 'data-src': 'assets/' + pr.video + '-demo.mp4', preload: 'none', 'aria-label': p(pr.title) }); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); }
    car.preview = v;
    var save = h('button', { type: 'button', class: 'save-star', onclick: function () { setSaved(pr.id, saved.indexOf(pr.id) < 0); } });
    car.save = save; car.saveId = pr.id;
    clear(car.stage).append(
      h('div', { class: 'screen' }, v || cover(pr.id)),
      h('div', { class: 'info' }, h('div', { class: 'info-top' }, h('h3', null, p(pr.title)), save), h('p', { class: 'line' }, p(pr.line)),
        h('ul', { class: 'facts' }, pr.facts.map(function (f) { return h('li', null, p(f)); })),
        h('div', { class: 'acts' }, pr.video ? h('button', { type: 'button', class: 'primary', onclick: function () { watch(pr.id); } }, t('watchSound')) : null,
          h('button', { type: 'button', class: pr.video ? '' : 'primary', onclick: function () { openProject(pr.id); } }, t('readMore')))));
    paintSaveButtons(); playPreview();
  }
  function go(delta) { var n = visible().length; active = ((active + delta) % n + n) % n; layoutCar(); }
  function renderProjects() {
    var s = clear($('projects')), stage = h('div', { class: 'stage' });
    var thumbs = C.projects.map(function (pr, i) { return h('button', { type: 'button', class: 'pthumb', 'aria-pressed': 'false', onclick: function () { active = i; layoutCar(); } }, picture(pr), h('span', null, p(pr.short))); });
    var strip = h('div', { class: 'strip-row', role: 'group', 'aria-label': t('projectsH') }, thumbs);
    strip.addEventListener('keydown', function (e) {
      var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!step) return;
      if (document.documentElement.dir === 'rtl') step = -step;
      e.preventDefault(); go(step); thumbs[active].focus();
    });
    s.append(title(t('projectsH')), h('p', { class: 'muted' }, t('dragHint')), stage, strip);
    car = { stage: stage, thumbs: thumbs, shown: null, preview: null };
    layoutCar();
    if (stageObs) stageObs.disconnect();
    if ('IntersectionObserver' in window) { stageObs = new IntersectionObserver(function (en) { stageSeen = en[0].isIntersecting; playPreview(); }, { threshold: 0.35 }); stageObs.observe(stage); }
  }

  function renderFan(rebuild) {
    var fan = $('fan'); if (rebuild) { clear(fan); fanEls = {}; }
    saved.forEach(function (id) {
      if (fanEls[id]) return; var pr = byId(id); if (!pr) return;
      var li = h('li', null, h('button', { type: 'button', class: 'fan-card', onclick: function () { openProject(id); } }, h('b', null, p(pr.title)), h('small', null, p(pr.text).split('. ')[0].slice(0, 90))),
        h('button', { type: 'button', class: 'x ghost', 'aria-label': t('unsave'), onclick: function () { setSaved(id, false); } }, '\u00d7'));
      fan.append(li); fanEls[id] = li;
    });
    Object.keys(fanEls).forEach(function (id) {
      if (saved.indexOf(id) < 0) { var li = fanEls[id]; delete fanEls[id]; li.classList.add('gone'); setTimeout(function () { li.remove(); }, 400); }
    });
    var n = saved.length; saved.forEach(function (id, i) { if (fanEls[id]) fanEls[id].style.setProperty('--k', String(i - (n - 1) / 2)); });
    $('drawer-empty').hidden = n > 0;
  }
  var drawerEl = $('drawer');
  function drawer(open) {
    drawerEl.classList.toggle('open', open); if (open) drawerEl.removeAttribute('inert'); else drawerEl.setAttribute('inert', '');
    $('tab').hidden = open; $('saved-btn').setAttribute('aria-expanded', String(open));
    if (open) $('drawer-close').focus(); else if (document.activeElement && drawerEl.contains(document.activeElement)) $('saved-btn').focus();
  }
  $('tab').addEventListener('click', function () { drawer(true); });
  $('saved-btn').addEventListener('click', function () { drawer(!drawerEl.classList.contains('open')); });
  $('drawer-close').addEventListener('click', function () { drawer(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawerEl.classList.contains('open') && !dlg.open) drawer(false); });
  document.addEventListener('pointerdown', function (e) { if (drawerEl.classList.contains('open') && !drawerEl.contains(e.target) && e.target !== $('saved-btn') && !dlg.contains(e.target)) drawer(false); });

  var tlObs = null;
  function renderExperience() {
    var s = clear($('experience')), ul = h('ol', { class: 'tl' });
    var ICONS = {
      cap: 'M2 9l10-5 10 5-10 5zM6 11.500V16c3 2.500 9 2.500 12 0v-4.500M22 9v6',
      shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5',
      chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6',
      car: 'M3 16v-4l2-5h14l2 5v4zM3 12h18M7 16v2M17 16v2M6.500 14h1M16.500 14h1',
      team: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 5.500a3 3 0 0 1 0 5.500M17 14c2.500.500 4 2.500 4 6',
    };
    var rows = C.experience.map(function (x, i) {
      var icon = svgEl('svg'); icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true'); var path = svgEl('path'); path.setAttribute('d', ICONS[x.icon]); icon.appendChild(path);
      var more = h('div', { class: 'tl-more', id: 'xp-' + i }, h('ul', null, x.points.map(function (pt) { return h('li', null, p(pt)); })));
      var head = h('button', { type: 'button', class: 'tl-head', 'aria-controls': 'xp-' + i, onclick: function () { open(i, more.hidden); } },
        h('span', { class: 'tl-ic' }, icon),
        h('span', { class: 'tl-txt' }, h('strong', null, p(x.role)), x.org ? h('span', null, p(x.org)) : null, x.dates ? h('span', { class: 'dates' }, p(x.dates)) : null, h('span', { class: 'peek' }, p(x.peek))),
        h('span', { class: 'tl-plus', 'aria-hidden': 'true' }, h('em', { class: 'show' }, t('showD')), h('em', { class: 'hide' }, t('hideD')), h('b', null, '\u2304')));
      var li = h('li', { class: x.kind + ' c-' + x.icon }, head, more); ul.append(li);
      return { li: li, head: head, more: more, kind: x.kind };
    });
    function open(i, on) { rows[i].more.hidden = !on; rows[i].head.setAttribute('aria-expanded', String(on)); rows[i].li.classList.toggle('open', on); if (UI.upd) UI.upd(); }
    var tabs = [['all', t('allH')], ['work', t('workH')], ['study', t('education')]].map(function (f) {
      return h('button', { type: 'button', class: 'fk', 'data-f': f[0], 'aria-pressed': String(f[0] === 'all'), onclick: function () {
        tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === f[0])); });
        rows.forEach(function (r) { r.li.hidden = f[0] !== 'all' && r.kind !== f[0]; r.li.classList.add('in'); });
        if (UI.upd) UI.upd();
      } }, f[1]);
    });
    s.append(title(t('expH')), h('p', { class: 'muted' }, t('tlHint')), h('div', { class: 'tl-tabs' }, tabs), ul);
    rows.forEach(function (r, i) { open(i, false); });
    var items = Array.prototype.slice.call(ul.children);
    function upd() {
      var r = ul.getBoundingClientRect(), vh = window.innerHeight, prog = Math.max(0, Math.min(1, (vh * 0.65 - r.top) / r.height));
      ul.style.setProperty('--p', reduce ? 1 : prog);
      items.forEach(function (li) { if (reduce || li.getBoundingClientRect().top < vh * 0.8) li.classList.add('in'); });
    }
    if (!UI.scrollBound) { UI.scrollBound = true; window.addEventListener('scroll', function () { if (UI.upd) UI.upd(); }, { passive: true }); window.addEventListener('resize', function () { if (UI.upd) UI.upd(); layoutCar(); }); }
    UI.upd = upd; upd();
  }
  function renderContact() {
    $('foot').textContent = t('footer');
    var s = clear($('contact')), parts = C.contact.emailParts;
    // the address is only put together when asked for, so it is not sitting in the page for scrapers
    function address() { return parts[0] + '@' + parts[1] + '.' + parts[2]; }
    function mail(subject) { location.href = 'mailto:' + address() + (subject ? '?subject=' + encodeURIComponent(subject) : ''); }
    var ICONS = {
      mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
      linkedin: 'M4 4h16v16H4zM8 10v7M8 7v.01M12 17v-7M12 13c0-4 5-4 5 0v4',
      github: 'M9 19c-4 1.500-4-2-6-2.500M15 21v-3.500c0-1 .1-1.400-.500-2 2.800-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1.100-.3-3.500 1.300a12 12 0 0 0-6.200 0C6.500 2.800 5.400 3.100 5.400 3.100a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 9.500c0 4.600 2.700 5.700 5.500 6-.6.600-.6 1.200-.500 2V21',
    };
    function inner(icon, name, what) {
      var svg = svgEl('svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); var path = svgEl('path'); path.setAttribute('d', ICONS[icon]); svg.appendChild(path);
      return [h('span', { class: 'say-ic' }, svg), h('strong', null, name), h('span', { class: 'say-what' }, what), h('span', { class: 'say-go', 'aria-hidden': 'true' }, '\u2197')];
    }
    var cards = h('div', { class: 'say-cards' },
      h('button', { type: 'button', class: 'say-card', onclick: function () { mail(); } }, inner('mail', t('email'), t('emailWhat'))),
      h('a', { class: 'say-card', href: C.contact.linkedin, target: '_blank', rel: 'noopener noreferrer' }, inner('linkedin', 'LinkedIn', t('linkedinWhat'))),
      h('a', { class: 'say-card', href: C.contact.github, target: '_blank', rel: 'noopener noreferrer' }, inner('github', 'GitHub', t('githubWhat'))));
    var shown = h('p', { class: 'say-address', role: 'status' });
    var copy = h('button', { type: 'button', class: 'say-copy', onclick: function () {
      // if the browser will not copy, the address is shown so it can be selected by hand
      function fallback() { shown.textContent = address(); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(address()).then(function () { toast(t('copied')); }, fallback); else fallback();
    } }, t('copyEmail'));
    var starters = h('div', { class: 'say-starters' }, h('span', null, t('startWith')), [['internship', 'subjInternship'], ['job', 'subjJob'], ['idea', 'subjIdea']].map(function (k) {
      return h('button', { type: 'button', class: 'fk', onclick: function () { mail(t(k[1])); } }, t(k[0]));
    }));
    s.append(title(t('contactH')), h('p', { class: 'say-line' }, h('em', null, t('contactLine').split(' ').slice(0, 2).join(' ')), ' ' + t('contactLine').split(' ').slice(2).join(' ')), h('p', { class: 'muted' }, t('contactText')), cards, starters, h('div', { class: 'row' }, copy), shown);
  }

  // ---------- panels ----------
  var dlg = $('panel'), body = $('panel-body');
  function show() { if (!dlg.open) dlg.showModal(); if (car && car.preview) car.preview.pause(); }
  $('close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { openId = null; document.removeEventListener('keydown', gameKey); var v = body.querySelector('video'); if (v) v.pause(); playPreview(); });
  function openProject(id) {
    var pr = C.projects.filter(function (x) { return x.id === id; })[0]; if (!pr) return;
    openId = 'project:' + id; clear(body);
    [h('h2', { id: 'panel-title' }, p(pr.title)), pr.video ? demoVideo(pr.video, p(pr.title)) : null, h('p', null, p(pr.text)),
      pr.highlights && pr.highlights.length ? h('ul', { class: 'hl-list' }, pr.highlights.map(function (x) { return h('li', null, p(x)); })) : null,
      h('h3', null, t('projSkills')), h('div', { class: 'chips' }, pr.skills.map(function (k) { return h('span', { class: 'chip warm' }, k); }))].forEach(function (n) { if (n) body.append(n); });
    show();
  }
  function openPanel(id) {
    openId = id; clear(body);
    if (id === 'video') renderVideo(); else if (id === 'video2') openProjectVideo('inventory'); else if (id === 'video3') openProjectVideo('wifi'); else if (id === 'video4') openProjectVideo('darksite'); else if (id === 'game') startGame();
    show();
  }
  function demoVideo(name, label) {
    var v = h('video', { class: 'demo-video', src: 'assets/' + name + '-demo.mp4', poster: 'assets/' + name + '-poster.jpg', preload: 'metadata' });
    v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('aria-label', label);
    return v;
  }
  function openProjectVideo(id) {
    var pr = C.projects.filter(function (x) { return x.id === id; })[0];
    body.append(h('h2', { id: 'panel-title' }, p(pr.title)), demoVideo(pr.video, p(pr.title)), h('p', null, p(pr.text)));
  }
  function renderVideo() {
    var v = demoVideo('sentinel', t('videoH'));
    body.append(h('h2', { id: 'panel-title' }, t('videoH')), h('p', null, t('videoText')), v, h('p', { class: 'sim' }, t('videoNote')));
  }
  function key(k) { return k === 'real' ? t('real') : t('scam'); }
  var marks = [], flying = false;
  function startGame() { game = L.newGame(L.shuffle(C.cards, Math.random)); phase = 'ask'; marks = []; flying = false; document.addEventListener('keydown', gameKey); drawGame(); }
  function gameKey(e) { if (openId !== 'game' || phase !== 'ask' || !game || game.done) return; if (e.key === 'ArrowLeft') pick('scam'); else if (e.key === 'ArrowRight') pick('real'); }
  function pick(choice) {
    if (phase !== 'ask' || flying) return;
    var m = body.querySelector('.phone');
    function done() { flying = false; if (openId !== 'game') return; game = L.answer(game, choice); marks.push(game.last.correct); phase = 'fb'; drawGame(); }
    if (!m || reduce) { done(); return; }
    flying = true; m.style.transform = ''; m.classList.add(choice === 'real' ? 'fly-r' : 'fly-l'); setTimeout(done, 300);
  }
  function dots() {
    return h('div', { class: 'dots', 'aria-hidden': 'true' }, game.cards.map(function (c, i) { return h('i', { class: i < marks.length ? (marks[i] ? 'ok' : 'no') : i === marks.length ? 'now' : '' }); }));
  }
  function drawGame() {
    clear(body);
    var head = h('div', { class: 'score' }, h('span', null, t('score') + ': ' + game.score), h('span', null, t('streak') + ': ' + game.streak), h('span', null, t('best') + ': ' + game.best));
    body.append(h('h2', { id: 'panel-title' }, t('gameH')), head, dots());
    if (phase === 'fb' && game.last) {
      var c = game.last.card, ok = game.last.correct, scam = c.answer === 'scam';
      body.append(phone(c, true),
        h('div', { class: 'fb ' + (ok ? 'good' : 'bad'), role: 'status' }, h('strong', null, (ok ? t('correct') : t('notQuite')) + (scam ? t('wasScam') : t('wasReal'))), h('p', null, p(c.why))),
        h('h3', { class: 'clue-h' }, t(scam ? 'clues_scam' : 'clues_real')),
        h('ol', { class: 'clues ' + (scam ? 'scam' : 'real') }, c.clues.map(function (k) { return h('li', null, h('strong', null, p(k.mark)), ' ', p(k.note)); })),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', id: 'next', onclick: function () { if (game.done) final(); else { phase = 'ask'; drawGame(); } } }, game.done ? t('seeScore') : t('next'))));
      setTimeout(function () { var b = $('next'); if (b) b.focus({ preventScroll: true }); }, 0);
      return;
    }
    var m = phone(game.cards[game.index], false), sx = null;
    function drag(dx) { m.style.transform = dx && !reduce ? 'translateX(' + dx + 'px) rotate(' + dx / 30 + 'deg)' : ''; m.classList.toggle('lean-r', dx > 40); m.classList.toggle('lean-l', dx < -40); }
    m.addEventListener('pointerdown', function (e) { sx = e.clientX; try { m.setPointerCapture(e.pointerId); } catch (x) {} });
    m.addEventListener('pointermove', function (e) { if (sx !== null) drag(e.clientX - sx); });
    m.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (dx > 70) pick('real'); else if (dx < -70) pick('scam'); else drag(0); });
    m.addEventListener('pointercancel', function () { sx = null; drag(0); });
    body.append(h('p', { class: 'muted' }, t('msgOf', { i: game.index + 1, n: game.cards.length })), m,
      h('div', { class: 'row verdicts' }, h('button', { type: 'button', class: 'v-scam', onclick: function () { pick('scam'); } }, '\u2190 ' + t('scam')), h('button', { type: 'button', class: 'v-real', onclick: function () { pick('real'); } }, t('real') + ' \u2192')));
  }
  // the message drawn as it would look on a phone; after answering, the clue words are lit up and numbered
  function phone(c, show) {
    function lit(field) {
      var parts = [p(c[field])];
      if (show) c.clues.forEach(function (k, n) {
        if (k.in !== field) return;
        var word = p(k.mark);
        for (var i = 0; i < parts.length; i++) {
          if (typeof parts[i] !== 'string') continue;
          var at = parts[i].indexOf(word); if (at < 0) continue;
          parts.splice(i, 1, parts[i].slice(0, at), h('mark', null, word, h('sup', null, String(n + 1))), parts[i].slice(at + word.length)); break;
        }
      });
      return parts.filter(function (x) { return x !== ''; });
    }
    var mail = !/Text|\u0646\u0635\u064a\u0629/.test(p(c.channel)), file = /\.zip$/.test(c.link);
    var link = c.link ? h('div', { class: file ? 'file' : 'url', 'aria-label': file ? t('attach') : null }, lit('link')) : null;
    return h('div', { class: 'phone ' + (mail ? 'mail' : 'sms') + (show ? ' shown ' + c.answer : '') },
      h('div', { class: 'bar', 'aria-hidden': 'true' }, h('span', null, '9:41'), h('b'), h('span', null, '\u25cf\u25cf\u25cf')),
      h('div', { class: 'who-row' }, h('span', { class: 'av', 'aria-hidden': 'true' }, p(c.from).replace(/["\u201c]/g, '').charAt(0)),
        h('div', null, h('div', { class: 'sender' }, lit('from')), h('div', { class: 'meta' }, p(c.channel) + (mail ? ' \u00b7 ' + t('toMe') : '')))),
      h('div', { class: 'bubble' }, h('p', null, lit('body')), link),
      h('span', { class: 'stamp s', 'aria-hidden': 'true' }, t('scam')), h('span', { class: 'stamp r', 'aria-hidden': 'true' }, t('real')));
  }
  function final() {
    var s = game.score, n = game.cards.length, k = s === n ? 'perfect' : s >= n * 0.75 ? 'sharp' : s >= n * 0.5 ? 'half' : 'low';
    var ring = h('div', { class: 'ring' }, h('span', null, s + '/' + n)); ring.style.setProperty('--pct', Math.round(s / n * 100) + '%');
    var missed = game.cards.filter(function (c, i) { return !marks[i]; });
    clear(body).append(h('h2', { id: 'panel-title' }, t('rank_' + k)), dots(), ring, h('p', null, t('finalScore', { s: s, n: n })), h('p', null, t('v_' + k)), h('p', { class: 'muted' }, t('bestStreak', { b: game.best })));
    if (missed.length) body.append(h('h3', { class: 'clue-h' }, t('missed')), h('ul', { class: 'clues' }, missed.map(function (c) { return h('li', null, h('strong', null, p(c.from)), ' ', t(c.answer === 'scam' ? 'wasScam' : 'wasReal'), ' ', p(c.clues[0].note)); })));
    body.append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', onclick: startGame }, t('again'))));
  }

  // ---------- press ripple ----------
  document.addEventListener('pointerdown', function (ev) {
    var b = ev.target.closest && ev.target.closest('button, .btn'); if (!b || b.disabled || reduce) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, sp = document.createElement('span');
    sp.className = 'rip'; sp.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (ev.clientX - r.left - d / 2) + 'px;top:' + (ev.clientY - r.top - d / 2) + 'px';
    b.appendChild(sp); setTimeout(function () { sp.remove(); }, 700);
  });

  // ---------- controls ----------
  function currentTheme() { var d = document.documentElement.dataset; return d.skin === 'neon' ? 'neon' : d.theme === 'day' ? 'day' : 'night'; }
  function applyTheme(next) {
    var d = document.documentElement.dataset; d.theme = next === 'day' ? 'day' : 'night'; if (next === 'neon') d.skin = 'neon'; else delete d.skin;
    set('portfolio-theme', next); if (window.Head) Head.refresh(); renderTop(false);
  }
  var MODES = [].slice.call($('theme').querySelectorAll('button'));
  function drawModes() {
    var now = currentTheme();
    $('theme').setAttribute('aria-label', t('modeH')); $('theme').dataset.at = now;
    MODES.forEach(function (b) {
      var on = b.dataset.mode === now, name = t(b.dataset.mode);
      b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; b.title = name; b.setAttribute('aria-label', name); b.querySelector('span').textContent = name;
    });
  }
  // the new look spreads out in a circle from the button you pressed
  function pickMode(btn) {
    var next = btn.dataset.mode; if (next === currentTheme()) return;
    if (!document.startViewTransition || reduce) { applyTheme(next); return; }
    var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // the transition's snapshots drop the top bar's blur, so make the bar solid while it runs
    var root = document.documentElement; root.classList.add('switching');
    var vt = document.startViewTransition(function () { applyTheme(next); });
    var done = function () { root.classList.remove('switching'); };
    vt.finished.then(done, done);
    vt.ready.then(function () {
      document.documentElement.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(function () {});
  }
  MODES.forEach(function (b, i) {
    b.addEventListener('click', function () { pickMode(b); });
    b.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return;
      e.preventDefault(); var n = MODES[(i + step + MODES.length) % MODES.length]; n.focus(); pickMode(n);
    });
  });
  $('lang').addEventListener('click', function () {
    lang = lang === 'ar' ? 'en' : 'ar'; set('portfolio-lang', lang); renderAll(true);
    if (dlg.open) { var id = openId; dlg.close(); if (id) { if (id.indexOf('project:') === 0) openProject(id.slice(8)); else openPanel(id); } }
  });
  if (!coarse && !reduce) document.addEventListener('pointermove', function (e) { var g = $('glow'); g.style.setProperty('--mx', e.clientX + 'px'); g.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });
  function renderAll(first) { renderTop(first); renderAbout(); renderSkills(); renderProjects(); renderFan(true); renderExperience(); renderContact(); }
  renderAll(true);

  // ---------- section transitions: each section dissolves, glitches or wipes in as you scroll ----------
  (function () {
    if (reduce || !('IntersectionObserver' in window)) return;
    var secs = Array.prototype.slice.call(document.querySelectorAll('main .sec')), fx = ['dissolve', 'glitch', 'wipe'];
    secs.forEach(function (el, i) { el.classList.add('rv', 'fx-' + (el.id === 'skills' ? 'wipe' : el.id === 'contact' ? 'soft' : fx[i % 3])); });
    document.documentElement.classList.add('rv-on');
    var lastY = window.scrollY, goingUp = false;
    window.addEventListener('scroll', function () { var y = window.scrollY; if (y !== lastY) { goingUp = y < lastY; lastY = y; } }, { passive: true });
    // Play once when a section arrives, and reset only when it is well off screen. The animations move the
    // section, so resetting at the edge of the screen made it cross that edge and replay in a loop.
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (en.intersectionRatio < 0.12 || en.target.classList.contains('in')) return;
        en.target.classList.toggle('up', goingUp); en.target.classList.add('in');
      });
    }, { threshold: 0.12 });
    var away = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (!en.isIntersecting) en.target.classList.remove('in'); });
    }, { rootMargin: '300px 0px' });
    secs.forEach(function (el) { io.observe(el); away.observe(el); });
  })();
})();
