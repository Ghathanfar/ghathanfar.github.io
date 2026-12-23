(function (root) {
  const L = {};

  L.newGame = function (cards) {
    return { cards: cards, index: 0, score: 0, streak: 0, best: 0, done: cards.length === 0, last: null };
  };

  L.answer = function (state, choice) {
    if (state.done || (choice !== 'real' && choice !== 'scam')) return state;
    const card = state.cards[state.index];
    const correct = card.answer === choice;
    const streak = correct ? state.streak + 1 : 0;
    const index = state.index + 1;
    return {
      cards: state.cards, index: index,
      score: state.score + (correct ? 1 : 0),
      streak: streak, best: Math.max(state.best, streak),
      done: index >= state.cards.length,
      last: { correct: correct, card: card },
    };
  };

  L.verdict = function (score, total) {
    if (score === total) return 'Perfect score. Scammers would struggle with you.';
    if (score >= total * 0.75) return 'Sharp eyes. Just a few tricky ones got through.';
    if (score >= total * 0.5) return 'About half right. Read the "why" notes and try again.';
    return 'Scammers rely on this. Read the notes and give it another go.';
  };

  L.shuffle = function (list, random) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  };

  L.projectsFor = function (skill, projects) {
    const s = String(skill).toLowerCase();
    return projects
      .filter(function (p) { return p.skills.some(function (k) { return k.toLowerCase() === s; }); })
      .map(function (p) { return p.id; });
  };

  const STAR = 'portfolio-star-found';
  L.hasStar = function (store) {
    try { return store.getItem(STAR) === '1'; } catch (e) { return false; }
  };
  L.saveStar = function (store) {
    try { store.setItem(STAR, '1'); } catch (e) { /* storage blocked: the badge just won't persist */ }
  };

  L.addEnergy = function (energy, distance) { return Math.min(1, energy + distance * 0.015); };
  L.decay = function (energy, reducedMotion) { return reducedMotion ? 0 : energy * 0.965; };
  L.isMoving = function (energy) { return energy > 0.12; };

  L.power = function (selected, project, allSkills) {
    const low = function (a) { return a.map(function (s) { return String(s).toLowerCase(); }); };
    const sel = low(selected), pool = low(allSkills);
    const need = low(project.skills).filter(function (s) { return pool.indexOf(s) >= 0; });
    const have = need.filter(function (s) { return sel.indexOf(s) >= 0; }).length;
    return { have: have, need: need.length, full: need.length > 0 && have === need.length };
  };

  L.matches = function (selected, projects) {
    const sel = selected.map(function (s) { return String(s).toLowerCase(); });
    return projects
      .map(function (p) { return { id: p.id, used: p.skills.filter(function (k) { return sel.indexOf(k.toLowerCase()) >= 0; }) }; })
      .filter(function (m) { return m.used.length; })
      .sort(function (a, b) { return b.used.length - a.used.length; });
  };

  L.edges = function (skills, projects) {
    const out = [];
    skills.forEach(function (skill) {
      L.projectsFor(skill, projects).forEach(function (project) { out.push({ skill: skill, project: project }); });
    });
    return out;
  };

  L.pick = function (value, lang) {
    if (value === undefined || value === null) return '';
    if (typeof value === 'string') return value;
    return value[lang] || value.en || '';
  };

  L.dir = function (lang) { return lang === 'ar' ? 'rtl' : 'ltr'; };

  // neon is the look a first-time visitor gets
  L.theme = function (stored) {
    if (stored === 'day' || stored === 'night' || stored === 'neon') return stored;
    return 'neon';
  };

  // Spread n stars over a w by h box on a fixed spiral, so the layout never jumps.
  L.constellation = function (n, w, h) {
    const pts = [], m = 30, golden = 2.399963;
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt((i + 0.5) / n), a = i * golden;
      pts.push({
        x: Math.round(w / 2 + Math.cos(a) * r * (w / 2 - m)),
        y: Math.round(h / 2 + Math.sin(a) * r * (h / 2 - m)),
      });
    }
    return pts;
  };

  L.tilt = function (x, y, max) {
    const c = function (v) { return Math.max(-1, Math.min(1, v)); };
    return { rx: Math.round(-c((y - 0.5) * 2) * max * 100) / 100 + 0, ry: Math.round(c((x - 0.5) * 2) * max * 100) / 100 + 0 };
  };

  const GLYPHS = '!<>-_\\/[]{}=+*^?#0123456789';
  L.decode = function (target, progress, random) {
    const n = target.length, shown = Math.floor(Math.max(0, progress) * n);
    if (progress >= 1) return target;
    let out = '';
    for (let i = 0; i < n; i++) {
      const ch = target[i];
      out += (i < shown || ch === ' ') ? ch : GLYPHS[Math.floor(random() * GLYPHS.length)];
    }
    return out;
  };

  L.digits = function (n) {
    const v = Math.max(0, Math.floor(n));
    return String(v).split('').map(Number);
  };

  L.count = function (to, p) {
    const x = Math.max(0, Math.min(1, p));
    return Math.round(to * (1 - Math.pow(1 - x, 3)));
  };

  L.toggle = function (list, id) {
    return list.indexOf(id) >= 0 ? list.filter(function (x) { return x !== id; }) : list.concat([id]);
  };

  L.loadList = function (store, key) {
    try {
      const v = JSON.parse(store.getItem(key));
      return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : [];
    } catch (e) { return []; }
  };
  L.saveList = function (store, key, list) {
    try { store.setItem(key, JSON.stringify(list)); } catch (e) { /* storage blocked: it just won't persist */ }
  };

  // Where card i sits in a ring of n cards when card `active` is in front.
  L.carousel = function (i, active, n) {
    if (!n) return { offset: 0, scale: 1, blur: 0, opacity: 1, z: 0 };
    let d = ((i - active) % n + n) % n;
    if (d > n / 2) d -= n;
    const a = Math.abs(d);
    return { offset: d, scale: Math.max(0.5, 1 - a * 0.16), blur: a === 0 ? 0 : Math.min(6, 1.5 + a * 1.5), opacity: Math.max(0, 1 - a * 0.3), z: 100 - a };
  };

  L.swipe = function (dx, threshold) {
    if (dx >= threshold) return 'right';
    if (dx <= -threshold) return 'left';
    return null;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.Logic = L;
})(this);
