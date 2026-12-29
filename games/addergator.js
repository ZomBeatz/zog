/* Addergator: put two numbers together, again and again, until one of them is the number the gator wants. */
{
const { int, pick, shuffle, range } = ZOG;
/* n = how many numbers, small = the biggest of the small ones, big = how many come from BIG, want = the gator's number, least = the fewest numbers it takes, all = they all have to be used */
const LV = {
  easy: { n: 4, small: 10, big: 0, want: [8, 30], least: 3, ops: '+-', only: true }, medium: { n: 5, small: 12, big: 0, want: [30, 120], least: 3, ops: '+-*/' }, hard: { n: 6, small: 10, big: 1, want: [100, 400], least: 4, ops: '+-*/' }, expert: { n: 6, small: 10, big: 2, want: [300, 999], least: 5, ops: '+-*/' }, master: { n: 6, small: 12, big: 1, want: [500, 2500], least: 6, ops: '+-*/' },
  old: { n: 4, small: 10, big: 0, want: [10, 40], least: 3, ops: '+-*' }, amedium: { n: 4, small: 10, big: 0, want: [24, 24], least: 4, all: true, ops: '+-*/' }, ahard: { n: 5, small: 12, big: 0, want: [24, 100], least: 4, all: true, ops: '+-*/' }, aexpert: { n: 6, small: 13, big: 1, want: [100, 999], least: 5, all: true, ops: '+-*/' }
};
/* Only plus and minus don't get as far, so the numbers to make are smaller then. */
const LOW = { medium: [20, 60], hard: [30, 110], expert: [60, 220], master: [60, 220], ahard: [24, 60], aexpert: [30, 130] }, NEAR = ['hard', 'expert', 'master'];
const BIG = [15, 20, 25, 50, 75, 100], SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' };
/** Two numbers together. The big one always goes first, so there's nothing below zero, and dividing has to come out even. */
const mix = (a, o, b) => { if (a < b) [a, b] = [b, a]; return o === '+' ? a + b : o === '-' ? a - b || NaN : o === '*' ? a * b : a % b ? NaN : a / b; };
/* ---------- Logic ---------- */
/** For every group of these numbers, everything they can make when they're all used: result → [a, sign, b, the group a came from]. Groups are bits. Stops at groups of `most`. */
function brew(N, most = N.length, signs = '+-*/') {
  const full = 1 << N.length, V = Array(full); for (let g = 1; g < full; g++) {
    const M = V[g] = new Map(), k = ZOG.bits(g); if (k > most) continue; if (k === 1) { M.set(N[31 - Math.clz32(g)], null); continue; }
    for (let a = (g - 1) & g; a; a = (a - 1) & g) { const b = g ^ a; if (a < b) continue; for (const x of V[a].keys()) for (const y of V[b].keys()) for (const o of signs) { const v = mix(x, o, y); if (v === v && v <= 9999 && !M.has(v)) M.set(v, [x, o, y, a, b]); } }
  } return V;
}
/** How to make a number out of these, with as few of them as can be, or all of them: a list of [a, sign, b], or null. */
function way(N, want, all, signs = '+-*/') {
  const n = N.length, full = (1 << n) - 1, V = brew(N, Math.max(1, n - 1), signs), out = [], build = (g, v) => { const q = V[g].get(v); if (q) { build(q[3], q[0]); build(q[4], q[2]); out.push([q[0], q[1], q[2]]); } };
  if (!all || n === 1) { const G = range(full + 1).slice(1).filter(g => g !== full || n === 1).sort((a, b) => ZOG.bits(a) - ZOG.bits(b)); for (const g of G) if (V[g].has(want)) { build(g, want); return out; } } if (n === 1) return null;
  for (let a = (full - 1) & full; a; a = (a - 1) & full) { const b = full ^ a; if (a < b) continue; for (const x of V[a].keys()) { const T = V[b]; for (const [y, o] of [[want - x, '+'], [x - want, '-'], [x + want, '-'], [want / x, '*'], [x / want, '/'], [x * want, '/']]) if (signs.includes(o) && y > 0 && Number.isInteger(y) && T.has(y) && mix(x, o, y) === want) { build(a, x); build(b, y); out.push([x, o, y]); return out; } } }
  return null;
}
function make(r, level, breathe, num, own) {
  const L = { ...LV[level === 'daily' ? 'amedium' : level === 'easy' && num >= 1e6 && num < 1020850 ? 'old' : level] }; if (own) { L.ops = own; L.only = true; if (own === '+-' && LOW[level]) L.want = LOW[level]; } const signs = L.only ? L.ops : undefined, // the daily trials that were already set stay as they were
     N = shuffle(r, [...shuffle(r, BIG.slice()).slice(0, L.big), ...range(L.n - L.big).map(() => 1 + int(r, L.small))]); if (N.filter(v => v === 1).length > 1 || range(L.small + 1).some(v => N.filter(q => q === v).length > 2)) return null;
  const V = brew(N, Math.min(L.n - 1, 5), signs), full = (1 << L.n) - 1, few = new Set(), ok = v => v >= L.want[0] && v <= L.want[1] && !N.includes(v); for (let g = 1; g <= full; g++) if (ZOG.bits(g) < L.least) for (const v of V[g].keys()) few.add(v);
  const uses = L.all || L.least === L.n ? L.n : L.least; let pool = []; if (uses < L.n) { for (let g = 1; g <= full; g++) if (ZOG.bits(g) === uses) for (const v of V[g].keys()) if (ok(v) && !few.has(v)) pool.push(v); }
  else for (let i = 0; i < 4000 && pool.length < 40; i++) { let a = 1 + int(r, full - 1), b = full ^ a; const A = [...V[a].keys()], B = [...V[b].keys()]; if (!A.length || !B.length) continue; const v = mix(pick(r, A), pick(r, L.ops), pick(r, B)); if (v === v && ok(v) && !few.has(v)) pool.push(v); }
  if (!pool.length) return null; const want = pick(r, pool); if (!L.only && !L.ops.includes('/')) { const w = way(N, want, L.all); if (!w || w.some(q => q[1] === '/')) return null; } const p = { n: N, want, all: !!L.all, least: L.least }; if (signs) p.ops = signs; if (NEAR.includes(level) && !(num >= 1e6)) p.near = true; return p;
}
/* s.n = the numbers on the pads, or 0 where there's none left, s.a = the one that's picked up, s.o = the sign, s.log = what's been done */
const start = (p, R) => { const s = { n: p.n.slice(), log: [] }, q = R && R.again; if (q && q.k === keyOf(p)) { s.was = q.was; s.way = q.way; } return s; }, keyOf = p => `${p.num}:${p.n}:${p.want}`, rest = s => s.n.filter(Boolean), made = (p, s) => s.n.includes(p.want) && (!p.all || rest(s).length === 1), won = (p, s) => s.fed !== undefined || made(p, s) && !(s.was && s.was.includes(canon(tree(p, s))));
function join(s, a, o, b) { const v = mix(s.n[a], o, s.n[b]); if (v !== v) return false; const [i, j] = s.n[a] < s.n[b] ? [b, a] : [a, b]; s.log.push([s.n[i], o, s.n[j], v, i, j, b]); s.n[a] = 0; s.n[b] = v; return true; }
const look = (s, x, not = -1) => s.n.findIndex((v, i) => v === x && i !== not), play = (p, s, [x, o, y]) => { const a = look(s, x); join(s, a, o, look(s, y, a)); }, G_ = ZOG.guide((p, s) => won(p, s) ? [] : way(rest(s), p.want, p.all, p.ops), play, start);
/* ---------- The whole working, as one sum ---------- */
/** What was put together with what, from the steps: a number is { v }, and a sum is { v, o, l, r }. at = the pad to look at, if it isn't the one with the right number. */
function tree(p, s, at) {
  const T = p.n.map(v => ({ v })); for (const [x, o, y, v, i, j, b] of s.log) { const q = i === undefined ? T.findIndex(t => t && t.v === x) : i, k = i === undefined ? T.findIndex((t, e) => t && t.v === y && e !== q) : j, n = { v, o, l: T[q], r: T[k] }; T[q] = T[k] = null; T[i === undefined ? k : b] = n; }
  return at === undefined ? T.find(t => t && t.v === p.want) : T[at];
}
const plain = q => q.o === '+' || q.o === '-', line = q => { if (!q.o) return String(q.v); const side = (e, right) => e.o && (plain(q) ? right && q.o === '-' && plain(e) : true) ? `(${line(e)})` : line(e); return `${side(q.l)} ${SIGN[q.o]} ${side(q.r, true)}`; };
/** The same for every order that comes down to the same sum, so 2 + 3 + 4 and 4 + 3 + 2 count as one way. */
function canon(q) {
  if (!q.o) return String(q.v); const L = [];
  if (plain(q)) { (function go(e, k) { if (e.o && plain(e)) { go(e.l, k); go(e.r, e.o === '-' ? -k : k); } else L.push((k < 0 ? '-' : '+') + canon(e)); })(q, 1); return `(${L.sort().join('')})`; }
  (function go(e, k) { if (e.o && !plain(e)) { go(e.l, k); go(e.r, e.o === '/' ? -k : k); } else if (e.v !== 1) L.push((k < 0 ? '/' : '*') + canon(e)); })(q, 1); return L.length === 1 && L[0][0] === '*' ? L[0].slice(1) : `[${L.sort().join('')}]`;
}
/** Another way to get there that isn't in `was`, from where s is now: the steps, as [a, sign, b, the pads they're on], or null when none turns up in time. */
function other(p, s0, was, ms = 160) {
  const end = Date.now() + ms, seen = new Set(), signs = p.ops || '+-*/', T = p.n.map((v, k) => ({ v, k })); for (const [, o, , v, i, j, b] of s0.log) { if (i === undefined) return null; const n = { v, o, l: T[i], r: T[j], k: b }; T[i] = T[j] = null; T[b] = n; }
  return (function go(L, path) {
    if (path.length) { const e = L[L.length - 1]; if (e.v === p.want && (!p.all || L.length === 1)) return was.includes(canon(e)) ? null : path; } if (L.length < 2 || Date.now() > end) return null; const k = L.map(canon).sort().join('|'); if (seen.has(k)) return null; seen.add(k);
    for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) { if (i === j || L[i].v < L[j].v || L[i].v === L[j].v && i > j) continue; for (const o of signs) { const v = mix(L[i].v, o, L[j].v); if (!(v <= 9999) || v === L[i].v && o !== '+' && !p.all) continue; const q = go([...L.filter((_, e) => e !== i && e !== j), { v, o, l: L[i], r: L[j], k: L[j].k }], [...path, [L[i].v, o, L[j].v, L[i].k, L[j].k]]); if (q) return q; } } return null;
  })(T.filter(Boolean), []);
}
/** The number that comes closest, when it's close enough to feed to the gator: [which pad, how far off]. */
const closest = (p, s) => { let b = null; if (p.near && s.log.length) s.n.forEach((v, i) => { const d = Math.abs(v - p.want); if (v && d && d <= 10 && (!b || d < b[1])) b = [i, d]; }); return b; };
const F = 'font-family="Roboto,system-ui,sans-serif" font-weight="800" text-anchor="middle"', E = 'stroke="#173b2a" stroke-width=".09" stroke-linejoin="round" stroke-linecap="round"';
/** A lily pad, with the slit they have. */
const lily = (x, y, a, b) => { const at = (t, k) => `${(x + Math.cos(t) * a * k).toFixed(2)} ${(y + Math.sin(t) * b * k).toFixed(2)}`; return `M${at(-.62, .62)}L${at(-.42, 1)}A${a} ${b} 0 1 1 ${at(-.82, 1)}z`; };
/** The gator, from the front, holding up its sign. open = how wide its mouth is. */
const gator = open => `<path d="${open ? 'M-3.150 1' : 'M-3.300 1.500'}Q-3.900-.2-2.500-.5L-1.900-1.150Q-1.500-1.700-1-1.250L-.8-.8H.8L1-1.250Q1.500-1.700 1.900-1.150L2.500-.5${open ? 'Q3.900-.2 3.150 1 2.800 2.250 0 2.250-2.800 2.250-3.150 1z' : 'Q3.900-.2 3.300 1.500z'}" fill="#6cb24a" ${E}/><circle cx="-1.450" cy="-.95" r=".42" fill="#fff" ${E}/><circle cx="1.450" cy="-.95" r=".42" fill="#fff" ${E}/><circle cx="-1.380" cy="-.9" r=".2" fill="#173b2a"/><circle cx="1.380" cy="-.9" r=".2" fill="#173b2a"/>${open ? `<path d="M-2.650.55Q0 .15 2.650.55 2.750 1.850 0 1.880-2.750 1.850-2.650.55z" fill="#7a2434" ${E}/><path d="M-1.350 1.780Q-1.100 1.520 0 1.520T1.350 1.780Q.7 1.860 0 1.860T-1.350 1.780z" fill="#e8697a"/><path d="M-2.35 .51L-1.85 .45L-2.1 .88zM-1.65 .43L-1.15 .39L-1.4 .81zM-.95 .38L-.45 .36L-.7 .76zM-.25 .35L.25 .35L0 .75zM.45 .36L.95 .38L.7 .76zM1.15 .39L1.65 .43L1.4 .81zM1.85 .45L2.35 .51L2.1 .88zM-2.12 1.41L-1.66 1.62L-1.78 1.14zM2.12 1.41L1.66 1.62L1.78 1.14z" fill="#fff" stroke="#173b2a" stroke-width=".045" stroke-linejoin="round"/>` : `<path d="M-2.900.8Q0 1.500 2.900.8" fill="none" ${E}/><path d="M-2.200.98l.2.36.26-.26M2.200.98l-.2.36-.26-.26M-1 1.130l.2.34.26-.3M1 1.130l-.2.34-.26-.3" fill="#fff" ${E}/>`}<circle cx="-.4" cy="-.1" r=".11" fill="#173b2a"/><circle cx=".4" cy="-.1" r=".11" fill="#173b2a"/>`.replace(/(\d)00\b/g, '$1').replace(/(\.\d\d)0\b/g, '$1');

ZOG.add({
  id: 'addergator', name: 'Addergator', kind: 'Make the number', unit: 'puzzle', room: true,
  goal: 'The gator is hungry for one number. Put the numbers on the lily pads together, two at a time, until you\'ve made it.',
  theme: { bg: '#dff1e6', rise: '#c2e2cd', line: '#7fb497', text: '#173b2a', dim: '#3f6350', hot: '#d2432f', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#9ad9e0"/><path d="M0 40q15-5 30 0t30 0 30 0 30 0v50H0z" fill="#5fbccb"/><g transform="translate(60 35) scale(12)">${gator(true)}</g><path d="M0 54q15-5 30 0t30 0 30 0 30 0v36H0z" fill="#3fa3b8" opacity=".92"/>${[[24, 66, 6], [60, 68, 4], [96, 66, 1]].map(([x, y, v]) => `<path d="${lily(x, y, 16, 10)}" fill="#79c257" stroke="#173b2a" stroke-width="1.500"/><text x="${x - 1}" y="${y + 6}" font-size="16" fill="#173b2a" ${F}>${v}</text>`).join('')}`.replace(/\.500/g, '.5'),
  keys: 'Number keys pick a lily pad, and + - * / are the signs.',
  options: [{ key: 'signs', label: 'Signs', def: '', list: [['', 'As usual'], ['+-', 'Plus and minus'], ['+-*', 'Plus, minus and times'], ['+-*/', 'All four']] }], own: (lv, q) => lv === 'daily' ? '' : q('signs'),
  rules: ["Tap a number, then a sign, then another number. The two become one. You can also <b>drag</b> one number onto another, and then pick the sign.", "Keep going until you've made the number the gator wants. You can use each number once, and what you make can be used again.", "The big number always goes first: 3 − 8 is 5 too. From Medium up you can multiply and divide too, and dividing only works when it comes out even.", "You don't have to use every number, except in the games that say so.", "Stuck? Take back a step with Undo, or ask for a hint.", "There's always a way to do it, and often more than one. <b>Find another way</b> after you've done it, and you get an extra coin.", "On Hard and up, the gator takes a number that's close too: within 5 for two stars, within 10 for one."],
  levels: {
    easy: { name: 'Easy', info: 'Four small numbers, plus and minus only' }, medium: { name: 'Medium', info: 'Five numbers, with times and divide too' }, hard: { name: 'Hard', info: 'Six numbers, for something over 100' }, expert: { name: 'Expert', info: 'It takes at least five of the six' }, master: { name: 'Master', info: 'Big numbers, and it takes all six' },
    amedium: { head: 'Every number has to be used', name: 'Medium', info: 'Four numbers make 24' }, ahard: { name: 'Hard', info: 'Five numbers' }, aexpert: { name: 'Expert', info: 'Six numbers' },
    daily: { name: 'Daily 24', daily: true, info: () => 'Make 24 with all four numbers, the same for everyone' }
  }, tags: ['Use all'],
  make, start, won, brag: 0, extra: (p, s) => { const q = tree(p, s, s.fed); return `${s.fed !== undefined ? `Close! ${q.v} is only ${Math.abs(q.v - p.want)} off. ` : s.was ? 'Another way! ' : ''}${s.log.map(([a, o, b, v]) => `${a} ${SIGN[o]} ${b} = ${v}`).join(', ')}.${s.log.length > 1 ? ` In one line: ${line(q)} = ${q.v}.` : ''}`; },
  rate: (p, s) => p.near ? s.fed === undefined ? [3, ''] : [Math.abs(s.n[s.fed] - p.want) <= 5 ? 2 : 1, `Make exactly ${p.want} for all three stars.`] : false,
  after(R, { lv, p, s, good }) { if (!good || s.fed !== undefined || s.was || lv === 'daily' || (R.twice || {})[lv] >= p.num) return null; const was = [canon(tree(p, s))], way = other(p, start(p), was); return way ? { text: 'Find another way', lv, n: p.num, go: () => { R.again = { k: keyOf(p), was, way }; } } : null; },
  bonus(R, { lv, p, s }) { if (!s.was || s.fed !== undefined || (R.twice || {})[lv] >= p.num) return false; (R.twice = R.twice || {})[lv] = p.num; return true; },
  log(R, { s }) { if (s.was) delete R.again; },
  status(p, s, G) {
    const v = G && G.view && G.view.say && G.view.say(); if (v) return v; const L = rest(s), l = s.log[s.log.length - 1], t = l ? `${l[0]} ${SIGN[l[1]]} ${l[2]} = ${l[3]}. ` : ''; const x = G && G.view && G.view.picked && G.view.picked(); if (made(p, s)) return `${t}That's ${p.want}, but it's the way you did it before. Undo, and look for another.`; return p.all && s.n.includes(p.want) ? `${t}That's ${p.want}, but every number has to be used.` : L.length === 1 ? `${t}That's all there is, and it isn't ${p.want}. Undo takes you back.` : x ? `${t}${x} is picked. Choose a sign.` : t || `Make ${p.want}${p.all ? ' with all of these numbers' : ''}${s.was ? ' in a different way' : ''}. Tap a number, a sign, and another number.`;
  },
  hint(p, s, G) { let m; if (s.was) { const W = (s.way || []).length > s.log.length && s.log.every((l, i) => [l[0], l[1], l[2], l[4], l[6]].join() === s.way[i].join()) ? s.way.slice(s.log.length) : other(p, s, s.was, 600); if (!W) return { text: 'I don\'t see another way from here. Undo a step or two.' }; m = W[0]; } else m = G_.next(p, s); if (!m) return G_.back(p, s, G); const a = m[3] ?? look(s, m[0]), b = m[4] ?? look(s, m[2], a); return { text: `Try ${m[0]} ${SIGN[m[1]]} ${m[2]}.`, label: 'Do it', a, b, act: s => { join(s, a, m[1], b); } }; },
  /** An Easy sum that was made ahead when it could still need times, and hasn't been started, makes way for a new one. */
  adopt(R) { const b = (R.boards || {}).easy; if (b && !b.ops && !(R.games || {}).easy) delete R.boards.easy; },
  view(G) {
    const { p, el, pad } = G; pad.innerHTML = `<div class="signs">${Object.keys(SIGN).filter(k => !p.ops || p.ops.includes(k)).map(k => `<button class="key" data-k="${k}" aria-label="${{ '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by' }[k]}">${SIGN[k]}</button>`).join('')}</div>${p.near ? '<button class="key feed"></button>' : ''}`; const share = () => { const q = el.parentNode; return q && q.clientWidth ? q.clientHeight / q.clientWidth : 0; }; // what's left above the keys
    const n = p.n.length, W = 10, H = Math.max(9.6, Math.min(12.5, (share() || 1.1) * W)), top = 3.9, cols = n === 4 ? 2 : 3, rows = Math.ceil(n / cols), room = H - top - .3, R = Math.min(1.42, room / rows / 1.75, W / cols / 2.25); let a = -1, o = '', msg = '', pair = -1, auto = false; const was = G.s.n.slice();
    const at = i => { const y = Math.floor(i / cols), k = Math.min(cols, n - y * cols); return [W / 2 + (i % cols - (k - 1) / 2) * W / cols * (cols === 2 ? .82 : .98), top + room * (y + .5) / rows + .15]; };
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx=".5" fill="#5fbccb"/><path d="M0 2.900q1.250-.5 2.500 0t2.500 0 2.500 0 2.500 0V${H - .5}q0 .5-.5.5H.5q-.5 0-.5-.5z" fill="#3fa3b8"/><g class="gator"></g><path d="M0 3.250q1.250-.5 2.500 0t2.500 0 2.500 0 2.500 0V3.900H0z" fill="#3fa3b8" opacity=".9"/><g class="sign"></g><g fill="none" stroke="#8fd6e0" stroke-width=".07" stroke-linecap="round"><path d="M.7 ${H - 1}h.9M8.300 ${H - 1.6}h1M4.600 ${H - .5}h.8M.5 5.100h.6M9 5.400h.5"/></g><g class="pads"></g></svg>`; const [G1, sign_, pads] = ['.gator', '.sign', '.pads'].map(q => el.querySelector(q));
    const box = pad.firstChild, feed = pad.querySelector('.feed'); if (feed) feed.onclick = () => { const q = closest(p, G.s); if (q && !G.won) G.commit(s => { s.fed = q[0]; }); };
    const sign = k => { if (G.won) return; G.hint = null; if (pair >= 0 && a >= 0) { const j = pair; o = k; return tap(j); } msg = a < 0 ? 'Tap a number first.' : ''; if (a >= 0) o = o === k ? '' : k; G.draw(); }, tap = i => {
      if (G.won || i < 0) return; G.hint = null; pair = -1; const s = G.s; if (!s.n[i]) return; msg = ''; if (auto && a === i) { auto = false; return G.draw(); } auto = false; if (a < 0 || !o || a === i) { a = a === i ? -1 : i; o = a < 0 ? '' : o; return G.draw(); }
      const x = s.n[a], y = s.n[i]; if (mix(x, o, y) !== mix(x, o, y)) { msg = o === '-' ? `${x} − ${y} leaves nothing at all.` : `${Math.max(x, y)} ÷ ${Math.min(x, y)} doesn't come out even.`; ZOG.shake(el); return G.draw(); } const from = a, op = o; a = i; o = ''; auto = true; /* the answer is picked already, and tapping it doesn't unpick it */ G.commit(s => { join(s, from, op, i); }); };
    box.onclick = e => { const b = e.target.closest('button'); if (b) sign(b.dataset.k); };
    const near = (x, y) => { let best = -1, d = R * 1.3; range(n).forEach(i => { const [u, v] = at(i), q = Math.hypot(x - u, (y - v) * 1.2); if (q < d && G.s.n[i]) { d = q; best = i; } }); return best; };
    return {
      w: W, h: H, say: () => msg || (a >= 0 && G.s.n[a] ? o ? `${G.s.n[a]} ${SIGN[o]} what?` : '' : ''), picked: () => a >= 0 && !o && G.s.n[a] || 0,
      draw() {
        const s = G.s, h = G.hint; if (a >= 0 && !s.n[a] || pair >= 0 && !s.n[pair]) { a = pair = -1; o = ''; } if (feed) { const q = !G.won && closest(p, s); feed.style.visibility = q ? '' : 'hidden'; if (q) feed.textContent = `Feed it ${s.n[q[0]]}, for ${q[1] <= 5 ? 'two stars' : 'one star'}`; } const full = String(p.want).length > 3;
        G1.innerHTML = `<g transform="${G.won ? 'translate(5 1.600) scale(.950)' : 'translate(5 1.950) scale(1.050)'}">${gator(G.won)}</g>`; sign_.innerHTML = G.won ? `<g class="pop"><text x="5" y="3.020" font-size=".850" fill="#fff" ${F}>${s.fed === undefined ? p.want : s.n[s.fed]}</text></g>` : `<rect x="3.600" y="2.180" width="2.800" height="1.480" rx=".25" fill="#fff6df" stroke="#173b2a" stroke-width=".09"/><text x="5" y="3.360" font-size="${full ? 1.080 : 1.250}" fill="#d2432f" ${F}>${p.want}</text>`;
        pads.innerHTML = s.n.map((v, i) => { const [x, y] = at(i), on = i === a || i === pair || h && (i === h.a || i === h.b), t = String(v).length; return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})" ${v ? '' : 'opacity=".4"'}><path d="${lily(0, 0, R, R * .76)}" fill="${v ? on ? '#ffd257' : '#79c257' : '#3b93a5'}" stroke="#173b2a" stroke-width="${on ? .13 : .07}"/>${v ? `<g ${v !== was[i] ? 'class="pop"' : ''}><text y="${(R * .3).toFixed(2)}" font-size="${(R * (t > 3 ? .62 : t > 2 ? .74 : .95)).toFixed(2)}" fill="${v === p.want ? '#d2432f' : '#173b2a'}" ${F}>${v}</text></g>` : ''}</g>`; }).join(''); s.n.forEach((v, i) => { was[i] = v; });
        box.querySelectorAll('button').forEach(b => { b.disabled = G.won; b.classList.toggle('on', o === b.dataset.k); });
      },
      /** A number can be dragged onto another one, and a sign onto a number. */
      grab(x, y) { const i = near(x, y); return i < 0 ? null : { k: 'n' + i, html: String(G.s.n[i]), from: i }; },
      place(k, x, y, from) {
        const j = near(x, y); if (j < 0 || j === from) return null; const [u, v] = at(j);
        return { at: [u - R, v - R * .78, R * 2, R * 1.56], round: true, go() { G.hint = null; pair = -1; if (from === undefined) { a = j; o = k; msg = ''; return G.draw(); } if (a !== from) a = from; if (o) return tap(j); pair = j; msg = `${G.s.n[from]} and ${G.s.n[j]}. Now pick a sign.`; G.draw(); } };
      },
      tap(x, y) { const best = near(x, y); if (best < 0 && a >= 0) { a = pair = -1; o = ''; msg = ''; G.draw(); } else tap(best); },
      key(k) { if (/^[1-9]$/.test(k)) { if (+k <= n) tap(+k - 1); return true; } const q = { x: '*', X: '*', ':': '/' }[k] || k; if (SIGN[q] && (!p.ops || p.ops.includes(q))) { sign(q); return true; } return false; }
    };
  }
});
ZOG.get('addergator').parts = { brew, way, mix, LV, tree, line, canon, other };
}
