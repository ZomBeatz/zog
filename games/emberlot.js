/* Emberlot: one campfire per row, column and lot, never touching. */
{
/* Puzzle engine: generates, solves and grades boards. No network, no stored levels.
   Rules: one fire per row, per column and per lot; fires never touch, even diagonally. */
const Engine = (function () {
  'use strict';

  // tier = hardest deduction needed: 1 last cell, 2 confinement/blocking, 3 to 3.4 groups of two to four, 4 what-if
  // Only Impossible asks for a what-if: lighting a fire in your head to see where it leads. groups = how many group steps a board needs at least.
  const LEVELS = {
    easy:   { name: 'Easy',   n: 6,  min: 1, max: 2 },
    medium: { name: 'Medium', n: 8,  min: 2, max: 2 },
    hard:   { name: 'Hard',   n: 9,  min: 3, max: 3.3 },
    expert: { name: 'Expert', n: 10, min: 3.3, max: 3.4, groups: 2 },
    impossible: { name: 'Impossible', n: 10, min: 4, max: 4, info: 'try fires in your head' }
  };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function shuffle(r, a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function orth(n, c) {
    const y = Math.floor(c / n), x = c % n, o = [];
    if (y) o.push(c - n); if (y < n - 1) o.push(c + n);
    if (x) o.push(c - 1); if (x < n - 1) o.push(c + 1);
    return o;
  }

  function randomFires(r, n) {
    const cols = [];
    (function go(y) {
      if (y === n) return true;
      for (const x of shuffle(r, [...Array(n).keys()])) {
        if (cols.includes(x) || (y && Math.abs(cols[y - 1] - x) < 2)) continue;
        cols.push(x);
        if (go(y + 1)) return true;
        cols.pop();
      }
      return false;
    })(0);
    return cols;
  }

  function growLots(r, n, cols) {
    const reg = new Array(n * n).fill(-1);
    cols.forEach((x, y) => { reg[y * n + x] = y; });
    // Uneven growth rates give a mix of tiny and sprawling lots.
    const weight = cols.map(() => 0.2 + r());
    let left = n * n - n;
    while (left) {
      const edge = [];
      let total = 0;
      for (let c = 0; c < n * n; c++) if (reg[c] < 0) {
        for (const d of orth(n, c)) if (reg[d] >= 0) { total += weight[reg[d]]; edge.push([c, reg[d], total]); }
      }
      const t = r() * total;
      const e = edge.find(q => q[2] >= t) || edge[edge.length - 1];
      reg[e[0]] = e[1]; left--;
    }
    return reg;
  }

  /** All solutions up to `limit`, each an array of columns by row. */
  function solve(n, reg, limit) {
    const out = [], cols = [], ended = new Array(n + 1).fill(0);
    // ended[y]: lots lying wholly above row y, which must already have their fire.
    for (let g = 0; g < n; g++) {
      const last = Math.floor(reg.lastIndexOf(g) / n);
      for (let y = last + 1; y <= n; y++) ended[y] |= 1 << g;
    }
    (function go(y, cm, rm) {
      if (ended[y] & ~rm) return;
      if (y === n) { out.push(cols.slice(0, n)); return; }
      const p = y ? cols[y - 1] : -9, row = y * n;
      for (let x = 0; x < n && out.length < limit; x++) {
        if ((cm >> x) & 1 || (x - p < 2 && p - x < 2)) continue;
        const g = 1 << reg[row + x];
        if (rm & g) continue;
        cols[y] = x;
        go(y + 1, cm | (1 << x), rm | g);
      }
    })(0, 0, 0);
    return out;
  }

  function staysConnected(n, reg, c) {
    const g = reg[c], cells = [];
    for (let i = 0; i < n * n; i++) if (reg[i] === g && i !== c) cells.push(i);
    if (!cells.length) return false;
    const seen = new Set([cells[0]]), stack = [cells[0]];
    while (stack.length) for (const d of orth(n, stack.pop()))
      if (d !== c && reg[d] === g && !seen.has(d)) { seen.add(d); stack.push(d); }
    return seen.size === cells.length;
  }

  /** Redraw lot borders to break each unwanted solution until only ours is left. */
  function makeUnique(r, n, reg, cols) {
    for (let k = 0; k < 150; k++) {
      const alt = solve(n, reg, 2).find(s => s.some((x, y) => x !== cols[y]));
      if (!alt) return true;
      const moves = [];
      alt.forEach((x, y) => {
        const c = y * n + x;
        if (x === cols[y] || !staysConnected(n, reg, c)) return;
        for (const d of orth(n, c)) if (reg[d] !== reg[c]) moves.push([c, reg[d]]);
      });
      if (!moves.length) return false;
      const m = pick(r, moves);
      reg[m[0]] = m[1];
    }
    return false;
  }

  /* ---------- Human-style logic, used for both grading and hints ---------- */

  function geometry(n, reg) {
    const units = [];
    for (let i = 0; i < n; i++) units.push({ type: 'row', i, cells: [] });
    for (let i = 0; i < n; i++) units.push({ type: 'col', i, cells: [] });
    for (let i = 0; i < n; i++) units.push({ type: 'lot', i, cells: [] });
    const sees = [];
    for (let c = 0; c < n * n; c++) {
      const y = Math.floor(c / n), x = c % n, s = new Set();
      units[y].cells.push(c); units[n + x].cells.push(c); units[2 * n + reg[c]].cells.push(c);
      for (let d = 0; d < n * n; d++) {
        const v = Math.floor(d / n), u = d % n;
        if (d !== c && (v === y || u === x || reg[d] === reg[c] ||
          (Math.abs(v - y) < 2 && Math.abs(u - x) < 2))) s.add(d);
      }
      sees.push(s);
    }
    return { n, reg, units, sees };
  }

  // Cell state: 1 possible, 0 ruled out, 2 fire
  function put(g, s, c) { s[c] = 2; for (const d of g.sees[c]) if (s[d] === 1) s[d] = 0; }
  const open = (u, s) => u.cells.filter(c => s[c] === 1);
  const done = (u, s) => u.cells.some(c => s[c] === 2);

  function bits(m) { let k = 0; for (; m; m &= m - 1) k++; return k; }
  function combos(a, k) {
    if (!k) return [[]];
    const o = [];
    a.forEach((v, i) => combos(a.slice(i + 1), k - 1).forEach(t => o.push([v, ...t])));
    return o;
  }

  function contradicts(g, s, c) {
    const t = s.slice(); put(g, t, c);
    for (;;) {
      let moved = false;
      for (const u of g.units) {
        if (done(u, t)) continue;
        const o = open(u, t);
        if (!o.length) return u;
        if (o.length === 1) { put(g, t, o[0]); moved = true; }
      }
      if (!moved) return null;
    }
  }

  /** The simplest next deduction, or null: {tier, kind, place?|remove?, units, target?} */
  function nextStep(g, s, maxTier) {
    const { n, units } = g;
    const live = units.filter(u => !done(u, s)).map(u => ({ u, o: open(u, s) }));
    for (const { u, o } of live) if (o.length === 1) return { tier: 1, kind: 'last', place: o[0], units: [u] };
    if (maxTier < 2) return null;

    const lineOf = (c, t) => t === 'row' ? Math.floor(c / n) : t === 'col' ? c % n : g.reg[c];
    const unitAt = (t, i) => units[(t === 'row' ? 0 : t === 'col' ? n : 2 * n) + i];
    const pairs = [['lot', 'row'], ['lot', 'col'], ['row', 'lot'], ['col', 'lot']];

    const TIER = [0, 2, 3, 3.3, 3.4];
    // k units whose options all fall in k crossing units claim those units entirely.
    function group(k) {
      for (const [a, b] of pairs) {
        const from = live.filter(q => q.u.type === a);
        if (from.length <= k) continue;
        for (const q of from) { q.m = 0; for (const c of q.o) q.m |= 1 << lineOf(c, b); }
        for (const set of combos(from.filter(q => bits(q.m) <= k), k)) {
          const m = set.reduce((v, q) => v | q.m, 0);
          if (bits(m) !== k) continue;
          const into = [];
          for (let i = 0; i < n; i++) if ((m >> i) & 1) into.push(i);
          const own = new Set(set.map(q => q.u.i)), remove = [];
          into.forEach(i => open(unitAt(b, i), s).forEach(c => { if (!own.has(lineOf(c, a))) remove.push(c); }));
          if (remove.length) return { tier: TIER[k], kind: 'group', remove,
            units: set.map(q => q.u), target: into.map(i => unitAt(b, i)) };
        }
      }
      return null;
    }

    let st = group(1);
    if (st) return st;
    for (const { u, o } of live) {
      const remove = [];
      for (let c = 0; c < n * n; c++)
        if (s[c] === 1 && !u.cells.includes(c) && o.every(d => g.sees[c].has(d))) remove.push(c);
      if (remove.length) return { tier: 2, kind: 'block', remove, units: [u] };
    }
    if (maxTier < 3) return null;
    for (const k of [2, 3, 4]) if (TIER[k] <= maxTier && (st = group(k))) return st;
    if (maxTier < 4) return null;
    for (let c = 0; c < n * n; c++) if (s[c] === 1) {
      const u = contradicts(g, s, c);
      if (u) return { tier: 4, kind: 'whatif', remove: [c], units: [u] };
    }
    return null;
  }

  function apply(g, s, st) {
    if (st.place !== undefined) put(g, s, st.place); else st.remove.forEach(c => { s[c] = 0; });
  }

  /** Hardest tier needed, or 0 if it cannot be solved by logic up to maxTier, or takes fewer group steps than asked. */
  function grade(n, reg, maxTier, groups = 0) {
    const g = geometry(n, reg), s = new Array(n * n).fill(1);
    let top = 1, fires = 0, deep = 0;
    while (fires < n) {
      const st = nextStep(g, s, maxTier);
      if (!st) return 0;
      if (st.place !== undefined) fires++;
      if (st.tier >= 3) deep++;
      top = Math.max(top, st.tier);
      apply(g, s, st);
    }
    return deep < groups ? 0 : top;
  }

  /** Avoid dull boards: one lot swallowing the map, or many one-spot giveaways. */
  function wellShaped(n, reg, level) {
    const size = new Array(n).fill(0);
    reg.forEach(g => size[g]++);
    return Math.max(...size) <= n * n * 0.3 && size.filter(k => k === 1).length <= (level === 'easy' ? 2 : 1);
  }

  /** One try at a puzzle. Returns null when the result misses the wanted difficulty. */
  function attempt(r, level) {
    const { n, min, max, groups } = LEVELS[level];
    const cols = randomFires(r, n), reg = growLots(r, n, cols);
    if (!makeUnique(r, n, reg, cols) || !wellShaped(n, reg, level)) return null;
    const tier = grade(n, reg, max, groups);
    return tier >= min ? { n, reg, cols, tier } : null;
  }

  const seedFor = (level, num) => Math.imul(num + 1, 2654435761) ^ (Object.keys(LEVELS).indexOf(level) * 40503 + 77);

  /** The same level and number always give the same board, on any device. */
  function generate(level, num) {
    const r = rng(seedFor(level, num));
    for (let tries = 1; ; tries++) {
      const p = attempt(r, level);
      if (p) return Object.assign(p, { level, num, tries });
    }
  }
  /** Same as generate, but yields between tries so the screen never freezes. */
  async function generateAsync(level, num) {
    const r = rng(seedFor(level, num));
    let t = Date.now();
    for (;;) {
      const p = attempt(r, level);
      if (p) return Object.assign(p, { level, num });
      if (Date.now() - t > 24) { await new Promise(f => setTimeout(f, 0)); t = Date.now(); }
    }
  }

  return { LEVELS, rng, attempt, seedFor, solve, geometry, nextStep, put };
})();

const FIRE = '<circle cx="16" cy="16" r="15" fill="#1b2026"/><path d="M8 25l16-4M8 21l16 4" stroke="#8a5a3a" stroke-width="2.6" stroke-linecap="round"/><path d="M16 4c1 5 7 7 7 13a7 6.500 0 0 1-14 0c0-3 2-4 2.500-7 1.500 1 2 2 2.300 3C15.500 10.500 16.500 8 16 4z" fill="#ff9a3d"/><path d="M16 13c.5 3 3.200 3.500 3.200 6.300a3.200 3.200 0 0 1-6.400 0C12.800 17 15.500 16 16 13z" fill="#ffe08a"/>';

const svg = b => `<svg viewBox="0 0 32 32" aria-hidden="true">${b}</svg>`;
const cross = ink => svg(`<path d="M5 5l22 22M27 5L5 27" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`);
const D = '#10161b', L = '#f4eee0';
const LOTS = [['teal', '#3f9c93', D], ['rust', '#b5553a', L], ['gold', '#dba93b', D], ['plum', '#7b4a88', L], ['sky', '#86bbe0', D],
  ['moss', '#6d8f35', D], ['sand', '#e0d1ad', D], ['navy', '#365591', L], ['pink', '#e08fa4', D], ['gray', '#707a85', D]];
const lot = (p, r) => LOTS[(r * 3 + p.num) % 10];
const geos = new WeakMap();
const geo = p => { if (!geos.has(p)) geos.set(p, Engine.geometry(p.n, p.reg)); return geos.get(p); };
function clashes(p, s) {
  const f = s.map((v, c) => v === 2 ? c : -1).filter(c => c >= 0);
  return new Set(f.filter(c => f.some(d => geo(p).sees[c].has(d))));
}
const CAP = s => s[0].toUpperCase() + s.slice(1);
const nameOf = (p, u) => u.type === 'lot' ? `the ${lot(p, u.i)[0]} lot` : `${u.type === 'row' ? 'row' : 'column'} ${u.i + 1}`;
function names(p, us) {
  if (us.length === 1) return nameOf(p, us[0]);
  const t = us[0].type, a = us.map(u => t === 'lot' ? lot(p, u.i)[0] : u.i + 1), end = a.pop(), list = a.join(', ') + ' and ' + end;
  return t === 'lot' ? `the ${list} lots` : `${t === 'row' ? 'rows' : 'columns'} ${list}`;
}
const L4 = Engine.LEVELS;
/* Lessons: what each one teaches, its lots and where the fires go (row by row), what to say, and a spot that's lit from the start. */
const LESSONS = [
  ['No touching, even at the corners', '0001021122312333', '1302', () => "One fire is already lit. Fires never touch, not even at the corners, so the dotted spots around it are out. So is the rest of its row and column. That leaves one spot in the second row."  , 1],
  ['Only one spot left', '0000012203222032444344443', '30241', p => `The ${lot(p, 1)[0]} lot is a single spot, so its fire has to go there. Then see which row, column or lot has only one spot left.`],
  ['A lot that sits in one column', '1000012000222243342434444', '20314', p => `Wherever the fire of the ${lot(p, 1)[0]} lot goes, it's in the first column. So the other lots can't have theirs in that column: rule those spots out.`]
];
const LEARN = ZOG.lessons(LESSONS.map(q => q[0]));
const lesson = num => { const i = (num - 1) % LESSONS.length, [, reg, cols, , lit] = LESSONS[i]; return { n: cols.length, reg: [...reg].map(Number), cols: [...cols].map(Number), tier: 1, lesson: i, ...(lit === undefined ? {} : { lit }) }; };

ZOG.add({
  id: 'emberlot', name: 'Emberlot', kind: 'Campfire logic',
  keys: 'Arrow keys pick a square, and Enter or Space changes it. F, or Shift and Enter, lights a fire there right away.',
  goal: 'One campfire for every row, column and colored lot. Fires never touch.',
  theme: { bg: '#141b22', rise: '#1f2a33', line: '#33424d', text: '#ece6d8', dim: '#9fb0b8', hot: '#ff9a3d', ink: '#10161b' },
  art: `<rect width="120" height="90" fill="#141b22"/><g><path fill="#3f9c93" d="M15 0h30v30H15zM45 0h30v30H45zM75 30h30v30H75z"/><path fill="#365591" d="M75 0h30v30H75zM105 0h15v90h-15z"/><path fill="#dba93b" d="M0 0h15v60H0zM15 30h30v30H15z"/><path fill="#b5553a" d="M45 30h30v60H45zM75 60h30v30H75z"/><path fill="#7b4a88" d="M0 60h45v30H0z"/></g><path d="M15 0v30M75 0v30h30v60M105 0v30M15 30h60M45 30v60M0 60h45M75 30v30h30" stroke="#10161b" stroke-width="2.5" fill="none"/><g transform="translate(46.5 1.5) scale(.84)">${FIRE}</g><g transform="translate(16.5 31.5) scale(.84)">${FIRE}</g><g transform="translate(76.5 61.5) scale(.84)">${FIRE}</g>`,
  levels: Object.fromEntries(Object.entries(L4).map(([k, v]) => [k, { name: v.name, info: `${v.n} × ${v.n}${v.info ? ', ' + v.info : ''}` }]).concat([['daily', ZOG.daily('Daily lot')], ['learn', LEARN.level]])),
  options: [{ key: 'dots', label: 'Dots around a fire', def: '', list: [['', 'Fewer on Easy'], ['near', 'Only the spots that touch it'], ['all', 'Every spot it rules out'], ['no', 'None']] }],
  log: LEARN.log, page: LEARN.page,
  rules: ['Light one campfire in every row, every column and every colored lot.', "Fires can't touch each other, not even at the corners.",
    'Tap a spot once to rule it out, again to light a fire, and a third time to empty it.', 'Drag across spots to rule out several at once.',
    'Every board has exactly one solution, and you never need to guess.', 'Only Impossible boards need you to light a fire in your head and see where it leads.'],
  /** Expert used to need what-ifs. Those boards are Impossible now, so everything done on them moves there. */
  adopt(R, db) {
    if (db.opt['emberlot.dim'] === false && db.opt['emberlot.dots'] === undefined) db.opt['emberlot.dots'] = 'no'; delete db.opt['emberlot.dim'];
    const b = R.boards.expert; if (!b) { delete R.games.expert; return; } if (b.tier !== 4 || R.boards.impossible) return;
    for (const k of ['num', 'best', 'games', 'boards']) if (R[k].expert !== undefined) { R[k].impossible = R[k].expert; delete R[k].expert; }
  },
  seed: Engine.seedFor,
  make: (r, lv, breathe, num) => lv === 'learn' ? lesson(num) : Engine.attempt(r, lv === 'daily' ? ZOG.dayLevel(num) : lv),
  start: p => Array(p.n * p.n).fill(0).map((v, c) => c === p.lit ? 2 : 0), // 0 empty, 1 ruled out, 2 fire
  won: (p, s) => s.filter(v => v === 2).length === p.n && !clashes(p, s).size,
  status: (p, s) => clashes(p, s).size ? 'Those fires clash.' : p.lesson !== undefined ? LESSONS[p.lesson][3](p) : `${s.filter(v => v === 2).length} of ${p.n} fires lit`,
  hint(p, st) {
    const g = geo(p), isFire = c => p.cols[Math.floor(c / p.n)] === c % p.n, cellsOf = us => us.flatMap(u => u.cells);
    const wrong = st.findIndex((v, c) => v === 2 && !isFire(c)), miss = st.findIndex((v, c) => v === 1 && isFire(c));
    if (wrong >= 0) return { text: "This fire isn't in the right place.", look: [], aim: [wrong], label: 'Put it out', act: s => { s[wrong] = 0; } };
    if (miss >= 0) return { text: "This spot shouldn't be ruled out.", look: [], aim: [miss], label: 'Remove the mark', act: s => { s[miss] = 0; } };
    const s = Array(st.length).fill(1);
    st.forEach((v, c) => { if (v === 2) Engine.put(g, s, c); });
    st.forEach((v, c) => { if (v === 1) s[c] = 0; });
    const k = Engine.nextStep(g, s, 4), u = k.units, who = names(p, u), left = cellsOf(u).filter(c => s[c] === 1);
    /** Where the spots this unit has left lie, seen from the spot at c. */
    const ties = c => {
      const n = { lot: 0, row: 0, col: 0, touch: 0 }, y = Math.floor(c / p.n), x = c % p.n;
      left.forEach(d => { n[p.reg[d] === p.reg[c] ? 'lot' : Math.floor(d / p.n) === y ? 'row' : d % p.n === x ? 'col' : 'touch']++; });
      const say = [n.lot && `${n.lot} in its lot`, n.row && `${n.row} in its row`, n.col && `${n.col} in its column`, n.touch && `${n.touch} touching it`].filter(Boolean), end = say.pop();
      return say.length ? say.join(', ') + ' and ' + end : end;
    }, all = left.length === 2 ? 'both' : `all ${left.length}`;
    /** Follow a trial fire: every fire it forces, in order, until some unit has no spot. */
    const follow = c => {
      const t = s.slice(), chain = [c]; Engine.put(g, t, c);
      for (;;) {
        let next = -1;
        for (const v of g.units) if (!v.cells.some(d => t[d] === 2)) { const o = v.cells.filter(d => t[d] === 1); if (!o.length) return { chain, v }; if (o.length === 1 && next < 0) next = o[0]; }
        if (next < 0) return { chain, v: u[0] }; chain.push(next); Engine.put(g, t, next);
      }
    };
    const trial = k.kind === 'whatif' ? follow(k.remove[0]) : null;
    const text = {
      last: () => `${CAP(who)} has only one open spot left.`,
      group: () => u.length === 1
        ? `Every open spot in ${who} is also in ${names(p, k.target)}, so the rest of ${names(p, k.target)} is ruled out.`
        : `The fires for ${who} must fill ${names(p, k.target)}, so other spots there are ruled out.`,
      block: () => `${CAP(who)} has ${left.length} spots left, outlined in white. ${k.remove.length > 1 ? `Every orange spot clashes with ${all}, so they're ruled out.` : `The orange spot clashes with ${all}, so it's ruled out: ${ties(k.remove[0])}.`}`,
      whatif: () => trial.chain.length === 1 ? `A fire here would leave ${nameOf(p, trial.v)} with no open spot.`
        : `Say you lit a fire at 1. That forces ${trial.chain.length === 2 ? 'a fire at 2' : `fires at 2 to ${trial.chain.length}`}, and then ${nameOf(p, trial.v)} has no open spot. So 1 is ruled out.`
    }[k.kind]();
    /* The first push is free: only where to look, not what's there. */
    const nudge = k.kind === 'whatif' ? { look: trial.v.cells, aim: [], text: `Look at ${nameOf(p, trial.v)}. There's a spot somewhere, in it or near it, where a fire would leave it with nowhere to go.` }
      : { look: cellsOf(u), aim: [], text: `Look at ${who}. ${k.kind === 'last' ? `Count the spots ${u.length > 1 ? 'they' : 'it'} still ${u.length > 1 ? 'have' : 'has'} open.` : `Wherever ${u.length > 1 ? 'their fires go' : 'its fire goes'}, it rules out something else.`}` };
    return k.place !== undefined
      ? { nudge, text, look: cellsOf(u), aim: [k.place], label: 'Light it', act: s => { s[k.place] = 2; } }
      : { nudge, text, look: trial ? trial.v.cells.filter(c => s[c] === 1) : left, steps: trial && trial.chain.length > 1 ? trial.chain : [], aim: k.remove, label: 'Rule out', act: s => { k.remove.forEach(c => { s[c] = 1; }); } };
  },
  view(G) {
    const { p, el } = G, n = p.n, g = geo(p);
    el.style.setProperty('--n', n);
    const cells = p.reg.map((r, c) => {
      const d = document.createElement('div'), x = c % n;
      d.style.background = lot(p, r)[1]; d.style.color = lot(p, r)[2];
      d.style.setProperty('--w', Math.floor(c / n) * 60 + 'ms'); // win cheer runs down the board
      d.style.borderWidth = `${c >= n && p.reg[c - n] !== r ? 3 : 0}px 0 0 ${x && p.reg[c - 1] !== r ? 3 : 0}px`;
      el.append(d); return d;
    });
    const at = (x, y) => x < 0 || y < 0 || x >= n || y >= n ? -1 : Math.floor(y) * n + Math.floor(x);
    let last = -1, to = 1;
    return {
      w: n, h: n, cursor: () => ({ cols: n, rows: n }),
      draw() {
        const st = G.s, bad = clashes(p, st), out = new Set(), h = G.hint, dots = p.lesson === 0 ? 'near' : G.opt('dots') || (n < 7 ? 'near' : 'all'), next = (c, d) => Math.max(Math.abs(Math.floor(c / n) - Math.floor(d / n)), Math.abs(c % n - d % n)) < 2;
        if (dots !== 'no') st.forEach((v, c) => {
          if (v !== 2) return;
          g.sees[c].forEach(d => {
            if (dots === 'near' && !next(c, d)) return;
            // Dots spread outward from the fire that was just lit.
            if (!out.has(d) && !cells[d].classList.contains('out')) {
              const far = Math.max(Math.abs(Math.floor(c / n) - Math.floor(d / n)), Math.abs(c % n - d % n));
              cells[d].style.setProperty('--d', far * 35 + 'ms');
            }
            out.add(d);
          });
        });
        const look = new Set(h ? h.look : []), aim = new Set(h ? h.aim : []);
        cells.forEach((d, c) => {
          const cls = 'c' + (st[c] === 2 ? ' f' : st[c] === 1 ? ' x' : '') + (bad.has(c) ? ' bad' : '') +
            (out.has(c) && st[c] !== 2 ? ' out' : '') + (aim.has(c) ? ' aim' : look.has(c) ? ' look' : '');
          if (d.className !== cls) d.className = cls;
          const step = h && h.steps ? h.steps.indexOf(c) + 1 : 0, v = st[c] + '/' + step;
          if (d.v !== v) { d.v = v; d.innerHTML = step ? `<b>${step}</b>` : st[c] === 2 ? svg(FIRE) : st[c] ? cross(lot(p, p.reg[c])[2]) : ''; }
        });
      },
      tap(x, y) { const c = at(x, y); if (c >= 0) G.commit(s => { s[c] = (s[c] + 1) % 3; }); },
      altKey: 'f', alt(x, y) { const c = at(x, y); if (c >= 0) G.commit(s => { s[c] = s[c] === 2 ? 0 : 2; }); },
      drag(x, y, x0, y0, first) {
        const c = at(x, y), c0 = at(x0, y0);
        if (c < 0 || (first && c === c0)) return !first;
        const paint = d => { if (G.s[d] !== 2) G.s[d] = to; };
        if (first) { G.snap(); to = G.s[c0] === 1 ? 0 : 1; paint(c0); last = c0; }
        const xa = last % n, ya = Math.floor(last / n), xb = c % n, yb = Math.floor(c / n), k = Math.max(Math.abs(xb - xa), Math.abs(yb - ya));
        for (let i = 1; i <= k; i++) paint(Math.round(ya + (yb - ya) * i / k) * n + Math.round(xa + (xb - xa) * i / k));
        last = c; G.live(); return true;
      }
    };
  }
});
}
