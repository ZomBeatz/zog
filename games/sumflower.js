/* Sumflower: a crossword of sums. The white squares in a row or column add up to the number on the sunflower at its start, without using a number twice. */
{
const { int, pick, shuffle, range, bits } = ZOG;
/* w, h = squares across and down, dark = share of sunflowers inside, most = longest run, clever = how often you have to work one run out exactly. At 0, comparing the numbers that the sums across and down could take is always enough. */
const LV = {
  tiny: { sizes: [[4, 4], [5, 4], [4, 5]], most: 3, clever: 0, top: 5 },
  easy: { sizes: [[4, 4], [4, 4], [5, 4], [4, 5]], w: 4, h: 4, dark: .28, most: 3, clever: 0 }, medium: { w: 6, h: 6, dark: .33, most: 4, clever: 0 }, hard: { w: 7, h: 8, dark: .33, most: 5, clever: 3 }, expert: { w: 8, h: 10, dark: .31, most: 7, clever: 7 }, master: { w: 9, h: 12, dark: .29, most: 9, clever: 12 }
};
/* The daily garden gets harder through the week, starting on Sunday. */
const WEEK = ['easy', 'easy', 'medium', 'medium', 'hard', 'hard', 'expert'], dayLevel = day => WEEK[(day + 4) % 7];
const ALL = 511, any = p => (1 << (p.top || 9)) - 1 /* the numbers this garden uses, a bit for each */, SUMS = range(512).map(m => range(9).reduce((a, i) => a + (m >> i & 1 ? i + 1 : 0), 0)), SETS = {};
for (let m = 1; m < 512; m++) (SETS[bits(m) + ',' + SUMS[m]] = SETS[bits(m) + ',' + SUMS[m]] || []).push(m);
/** Every set of different numbers that adds up to t with k of them, one bit for each number. */
const sets = (k, t) => SETS[k + ',' + t] || [], top = m => 32 - Math.clz32(m);
/* ---------- The shape ---------- */
/** The runs of a shape: g has 1 for white squares. A run is the squares, whether it goes down, and the square just before it, where its clue goes: [x, y], which can be -1. */
function runsOf(w, h, g) {
  const R = []; for (const down of [0, 1]) for (let a = 0; a < (down ? w : h); a++) for (let b = 0, c = []; b <= (down ? h : w); b++) { const i = down ? b * w + a : a * w + b; if (b < (down ? h : w) && g[i]) c.push(i); else { if (c.length) R.push({ c, down, at: down ? [a, b - c.length - 1] : [b - c.length - 1, a] }); c = []; } } return R;
}
/** Sunflowers in the garden, the same when it's turned upside down. No square is alone in its row or column, and the whole garden hangs together. */
function shape(r, L) {
  const { w, h, most } = L, N = w * h, g = Array(N).fill(1), want = N * L.dark;
  const cost = () => { let q = Math.abs(g.reduce((n, v) => n + !v, 0) - want) * .6; for (const k of runsOf(w, h, g)) q += k.c.length < 2 ? 3 : Math.max(0, k.c.length - most) * 2; const seen = new Set(); let parts = 0; for (let s = 0; s < N; s++) if (g[s] && !seen.has(s)) { parts++; const T = [s]; seen.add(s); for (const c of T) for (const e of [c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w]) if (g[e] && !seen.has(e)) { seen.add(e); T.push(e); } } return q + (parts - 1) * 4; };
  for (let i = 0; i < N / 2; i++) if (r() < L.dark) g[i] = g[N - 1 - i] = 0; let now = cost(); const end = N * 14;
  for (let t = 0; t < end; t++) { const i = int(r, N), j = N - 1 - i; g[i] ^= 1; if (j !== i) g[j] ^= 1; const q = cost(); if (q <= now || r() < Math.exp((now - q) / (1.6 * (1 - t / end) + .01))) now = q; else { g[i] ^= 1; if (j !== i) g[j] ^= 1; } if (now < 1.3 && t > end / 3) break; }
  return now < 1.9 ? g : null;
}
/** A little garden, in any shape at all: scatter some sunflowers, dig out squares that ended up alone, and keep it if it hangs together and fills its corner of the field. */
function patch(r, { sizes, most }) {
  for (let k = 0; k < 500; k++) {
    const [w, h] = pick(r, sizes), g = range(w * h).map(() => r() < .22 ? 0 : 1); let R, one; while ((one = (R = runsOf(w, h, g)).filter(q => q.c.length < 2)).length) one.forEach(q => { g[q.c[0]] = 0; });
    const n = g.reduce((a, b) => a + b, 0); if (n < w * h * .55 || R.some(q => q.c.length > most) || range(w).some(x => !range(h).some(y => g[y * w + x])) || range(h).some(y => !g.slice(y * w, y * w + w).includes(1))) continue;
    const T = [g.indexOf(1)], seen = new Set(T); for (const c of T) for (const e of [c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w]) if (g[e] && !seen.has(e)) { seen.add(e); T.push(e); } if (T.length === n) return { w, h, g };
  } return null;
}
/* ---------- Logic: S = { m: numbers each square could still hold, done: settled squares } ---------- */
const links = new WeakMap(), linked = p => { let q = links.get(p); if (!q) { q = p.g.map(() => []); p.runs.forEach((k, i) => k.c.forEach(c => q[c].push(i))); links.set(p, q); } return q; };
const fresh = p => ({ m: p.g.map(v => v ? any(p) : 0), done: p.g.map(v => !v) });
function place(p, S, c, d) { S.m[c] = 1 << d - 1; S.done[c] = true; for (const i of linked(p)[c]) for (const e of p.runs[i].c) if (e !== c) S.m[e] &= ~S.m[c]; }
/** The sets a run could still be: every square has to be able to hold one of its numbers, and what's settled has to be in it. */
const could = (k, m, done) => { let must = 0, any = 0; for (const c of k.c) { if (done[c]) must |= m[c]; any |= m[c]; } return sets(k.c.length, k.t).filter(q => (q & must) === must && !(q & ~any) && k.c.every(c => m[c] & q)); };
const REACH = new Uint8Array(512), GOOD = new Uint8Array(512), SIZE = range(512).map(bits);
/** For every square of a run, the numbers it holds in at least one way to fill the run. u = the numbers used so far, which also says how many squares have been filled. */
function exact(k, m) {
  const n = k.c.length, got = Array(n).fill(0); REACH.fill(0); GOOD.fill(0); REACH[0] = 1;
  for (let u = 0; u < 512; u++) if (REACH[u] && SIZE[u] < n) for (let a = m[k.c[SIZE[u]]] & ~u; a; a &= a - 1) REACH[u | a & -a] = 1;
  for (let u = 511; u >= 0; u--) if (REACH[u]) { const i = SIZE[u]; if (i === n) GOOD[u] = SUMS[u] === k.t ? 1 : 0; else for (let a = m[k.c[i]] & ~u; a; a &= a - 1) { const b = a & -a; if (GOOD[u | b]) { GOOD[u] = 1; got[i] |= b; } } } return got;
}
/** Everything that can be worked out, quickly: only used to make puzzles. */
function flow(p, S, clever) {
  const { m, done } = S, L = linked(p), Q = new Set(p.runs.keys());
  for (const i of Q) { Q.delete(i); const k = p.runs[i]; if (k.c.every(c => done[c])) continue; let any = 0, must = ALL; for (const q of could(k, m, done)) { any |= q; must &= q; } const got = clever ? exact(k, m) : null, near = (c, e) => { for (const j of L[c]) if (j !== e) Q.add(j); };
    k.c.forEach((c, j) => { const v = m[c] & any & (got ? got[j] : ALL); if (v !== m[c]) { m[c] = v; Q.add(i); near(c, i); } }); if (any) for (let a = must; a; a &= a - 1) { const b = a & -a, at = k.c.filter(c => m[c] & b); if (at.length === 1 && m[at[0]] !== b) { m[at[0]] = b; Q.add(i); near(at[0], i); } }
    for (const c of k.c) if (!done[c] && SIZE[m[c]] === 1) { place(p, S, c, top(m[c])); for (const j of L[c]) { Q.add(j); for (const e of p.runs[j].c) if (!done[e]) near(e, j); } } }
  return S;
}
/** One step of reasoning. Gives { c, d, why, look } for a number that can be written in, true for progress, false when these tricks aren't enough. */
function step(p, S, tricks) {
  const { m, done } = S;
  for (let c = 0; c < m.length; c++) if (!done[c] && bits(m[c]) === 1) { const d = top(m[c]); place(p, S, c, d); return { c, d, why: 'only' }; }
  let hit = false; for (const k of p.runs) { const Q = could(k, m, done), any = Q.reduce((a, b) => a | b, 0), must = Q.reduce((a, b) => a & b, ALL); for (const c of k.c) if (!done[c] && m[c] & ~any) { m[c] &= any; hit = true; }
    if (Q.length) for (let a = must; a; a &= a - 1) { const b = a & -a, at = k.c.filter(c => m[c] & b); if (at.length === 1 && !done[at[0]]) { place(p, S, at[0], top(b)); return { c: at[0], d: top(b), why: 'must', run: k }; } } } if (hit) return true; // a number the run has to have, with one place left to go
  if (tricks > 0) for (const k of p.runs) { if (k.c.every(c => done[c])) continue; const got = exact(k, m); k.c.forEach((c, i) => { if (m[c] & ~got[i]) { m[c] &= got[i]; hit = true; } }); if (hit) return true; }
  return false;
}
/** Work it out like a person would. Gives how many times it took working a run out exactly, or -1 when it can't be done. */
function run(p, tricks) { const S = fresh(p); let hard = 0; for (;;) { let q = false, t = 0; while (t <= tricks && !(q = step(p, S, t))) t++; if (!q) return -1; if (t) hard++; if (S.done.every(Boolean)) return hard; } }
/** Numbers for the squares in list, leaving the others as they are. Low or high ones on purpose, because those sums can be made in the fewest ways. */
function sow(r, p, v, list) {
  const L = linked(p), left = new Set(list); for (const c of list) v[c] = 0; const lean = p.runs.map(() => r());
  return (function go(n) {
    if (!left.size) return true; if (n.k++ > 400) return false; let best = -1, bm = 0, bk = 99; for (const c of left) { let m = any(p); for (const i of L[c]) for (const e of p.runs[i].c) if (v[e]) m &= ~(1 << v[e] - 1); const k = bits(m); if (k < bk) { best = c; bm = m; bk = k; } } if (!bk) return false;
    const w = L[best].reduce((a, i) => a + lean[i], 0) / 2, D = range(9).filter(d => bm >> d & 1).map(d => [d, Math.abs(d - (w < .5 ? 0 : (p.top || 9) - 1)) + r() * 5]).sort((a, b) => a[1] - b[1]); left.delete(best); for (const [d] of D) { v[best] = d + 1; if (go(n)) return true; } v[best] = 0; left.add(best); return false;
  })({ k: 0 });
}
async function make(r, level, breathe, num) {
  const L = { ...LV[level === 'daily' ? dayLevel(num) : level] }; let g; if (L.sizes && !(num >= 1e6 && num < 1020850)) { const q = patch(r, L); if (!q) return null; ({ w: L.w, h: L.h, g } = q); } else g = shape(r, L); if (!g) return null; const p = { w: L.w, h: L.h, g, runs: runsOf(L.w, L.h, g) }; if (L.top) p.top = L.top; const whites = range(g.length).filter(i => g[i]), v = g.map(() => 0), near = linked(p); if (!sow(r, p, v, whites)) return null;
  const look = () => { p.runs.forEach(k => { k.t = k.c.reduce((a, c) => a + v[c], 0); }); const S = flow(p, fresh(p), L.clever); return whites.filter(c => !S.done[c]); };
  let open = look(); for (let t = 0; t < 260 && open.length; t++) { if (breathe) await breathe(); // change a few of the numbers that can't be worked out, and keep the change when that helps
    const left = new Set(open), c = pick(r, open), some = new Set([c]); for (const i of near[c]) for (const e of p.runs[i].c) if (left.has(e) ? r() < .6 : r() < .15) some.add(e); const was = v.slice(); if (!sow(r, p, v, [...some])) { was.forEach((d, i) => { v[i] = d; }); continue; }
    const now = look(); if (now.length <= open.length + (r() < .12 ? 2 : 0)) open = now; else was.forEach((d, i) => { v[i] = d; });
  }
  if (open.length) return null; look(); return run(p, L.clever ? 1 : 0) >= L.clever ? { ...p, v } : null;
}
const start = p => ({ v: p.g.map(() => 0), m: p.g.map(() => 0) }), sum = (s, k) => k.c.reduce((a, c) => a + s.v[c], 0), full = (s, k) => k.c.every(c => s.v[c]);
/** Numbers that are there twice in a run, and runs that are full: right ones and wrong ones. */
function check(p, s) {
  const bad = new Set(), over = new Set(), right = new Set(); p.runs.forEach((k, i) => { let twin = false; for (const c of k.c) if (s.v[c] && k.c.some(e => e !== c && s.v[e] === s.v[c])) { bad.add(c); twin = true; } if (full(s, k)) (!twin && sum(s, k) === k.t ? right : over).add(i); else if (sum(s, k) >= k.t) over.add(i); }); return { bad, over, right };
}
/** Write a number in, and erase it from the notes along its two runs. */
function write(p, s, c, d, rub = true) { s.v[c] = d; s.m[c] = 0; if (rub) for (const i of linked(p)[c]) for (const e of p.runs[i].c) s.m[e] &= ~(1 << d - 1); }
const nums = m => range(9).filter(d => m >> d & 1).map(d => d + 1), way = k => k.down ? 'down' : 'across', plus = q => nums(q).join('+');
/** The sets a run could still be, going only by what's been written in it. */
const left = (p, s, k) => { const has = k.c.reduce((a, c) => s.v[c] ? a | 1 << s.v[c] - 1 : a, 0); return sets(k.c.length, k.t).filter(q => (q & has) === has && !(q & ~any(p))); };
const ways = (p, s, k, most = 4) => { const Q = left(p, s, k); return `${k.t} ${way(k)}: ${!Q.length ? 'no way to do that with what\'s in it' : Q.length > most ? `${k.c.length} squares, ${Q.length} ways` : Q.map(plus).join(' or ')}.`; };
/** Sums of k numbers that can only be made one way, for the card. */
const oneWay = (p, k) => range(46).map(t => sets(k, t).filter(q => !(q & ~any(p)))).filter(Q => Q.length === 1).map(Q => [SUMS[Q[0]], plus(Q[0])]);
/** What a square could be when only its two sums are looked at. */
const fits = (p, s, c) => linked(p)[c].reduce((m, i) => { const k = p.runs[i]; return m & left(p, s, k).reduce((a, q) => a | q, 0) & ~k.c.reduce((a, e) => e !== c && s.v[e] ? a | 1 << s.v[e] - 1 : a, 0); }, any(p));
function next(p, s) {
  for (let c = 0; c < p.g.length; c++) if (p.g[c] && !s.v[c]) for (const i of linked(p)[c]) { const k = p.runs[i]; if (k.c.every(e => e === c || s.v[e])) { const d = k.t - sum(s, k); return { c, d, look: k.c, text: `This is the last square of the ${k.t} ${way(k)}. The others add up to ${k.t - d}, so it's ${d}.` }; } }
  for (let c = 0; c < p.g.length; c++) if (p.g[c] && !s.v[c]) { const m = fits(p, s, c); if (bits(m) !== 1) continue; const d = top(m), K = linked(p)[c].map(i => p.runs[i]), say = k => { const Q = left(p, s, k); return Q.length > 3 ? `The ${k.t} ${way(k)} can be made in ${Q.length} ways` : `The ${k.t} ${way(k)} has to be ${Q.map(plus).join(' or ')}`; }; return { c, d, look: K.flatMap(k => k.c), text: `${say(K[0])}. ${say(K[1])}. Only ${d} fits both.` }; }
  const S = fresh(p); s.v.forEach((d, c) => { if (d) place(p, S, c, d); }); let q; do q = step(p, S, 1); while (q === true); if (!q) { const c = s.v.findIndex((d, i) => !d && p.g[i]); q = { c, d: p.v[c], why: 'only' }; } const K = linked(p)[q.c].map(i => p.runs[i]);
  return q.why === 'must' ? { ...q, look: q.run.c, text: `The ${q.run.t} ${way(q.run)} needs a ${q.d} somewhere, and this is the only square left that can take it.` } : { ...q, look: K.flatMap(k => k.c), text: `Look at the ${K[0].t} ${way(K[0])} and the ${K[1].t} ${way(K[1])}, and at what the squares next to this one could be. Only ${q.d} works here.` };
}
const T = 'font-family="Roboto,system-ui,sans-serif" font-weight="800"', PETAL = '#ffc52e', SEED = '#5a3417';
/** A sunflower that fills a box: petals all round, with room for sums in the middle. */
const flower = (x, y, w, h, on = 1) => { let q = ''; for (const [n, len, side] of [[w > .8 ? 4 : 3, w, 0], [h > .8 ? 4 : 3, h, 1]]) for (let i = 0; i < n; i++) { const e = (i + .5) * len / n, a = side ? [x + .07, y + e, .085, len / n * .52] : [x + e, y + .07, len / n * .52, .085], b = side ? [x + w - .07, y + e, .085, len / n * .52] : [x + e, y + h - .07, len / n * .52, .085]; for (const [cx, cy, rx, ry] of [a, b]) q += `<ellipse cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" rx="${rx.toFixed(3)}" ry="${ry.toFixed(3)}"/>`; } return `<g fill="${PETAL}" opacity="${on}">${q}</g><rect x="${x + .09}" y="${y + .09}" width="${w - .18}" height="${h - .18}" rx=".2" fill="${SEED}"/>`; };

ZOG.add({
  id: 'sumflower', name: 'Sumflower', kind: 'A crossword of sums',
  goal: 'Fill in the garden with numbers. The squares next to a sunflower add up to its number, and no sum uses the same number twice.',
  theme: { bg: '#24512b', rise: '#33673a', line: '#5a9259', text: '#f8fbe6', dim: '#c9dfb6', hot: '#ffc93a', ink: '#3a2206' },
  art: `<rect width="120" height="90" fill="#9fd4ea"/><path d="M0 60q30-12 60-5t60-5v40H0z" fill="#4f9a45"/><path d="M34 52v38M34 74q-14-2-17-13 15 0 17 13z" stroke="#2f6b2b" stroke-width="4" fill="#3f8a38" stroke-linejoin="round"/><g transform="translate(34 38)"><g fill="#ffc52e" stroke="#d98a12" stroke-width="1.5">${range(12).map(i => `<ellipse cx="0" cy="-24" rx="7" ry="11" transform="rotate(${i * 30})"/>`).join('')}</g><circle r="19" fill="#5a3417"/><text y="7.500" font-size="21" text-anchor="middle" fill="#fff" ${T}>17</text></g><g fill="#fffbe6" stroke="#3a2206" stroke-width="2.5"><rect x="66" y="24" width="24" height="27" rx="5"/><rect x="90" y="24" width="24" height="27" rx="5"/></g><g font-size="21" text-anchor="middle" fill="#24512b" ${T}><text x="78" y="45">8</text><text x="102" y="45">9</text></g>`.replace(/\.500/g, '.5'),
  options: [{ key: 'list', label: 'Always list the ways a sum can be made', def: false }, { key: 'clash', label: 'Point out repeats and sums that are off', def: true }, { key: 'near', label: 'Shade the two sums a square is in', def: true }, { key: 'rub', label: 'Erase notes that stop being possible', def: true }, { key: 'rest', label: 'Pause by itself', def: true }, { key: 'time', label: 'Show the timer', def: true }], rest: true, stats: true, unit: 'garden',
  keys: 'Arrow keys move, number keys write, and N turns notes on and off. W lists the ways to make the sum across, then the one down.',
  rules: ["Put a number from 1 to 9 in every white square. The tiny gardens only use 1 to 5.", "The little <b>arrow</b> next to a number shows which white squares it adds up: the ones to its right, or the ones below it. Some sunflowers have one of each.", "A sum can't use the same number twice. So 4 in two squares is 1 and 3, never 2 and 2.", "Start with the sums that can only be made one way: 3 is 1+2, 4 is 1+3, 16 is 7+9 and 17 is 8+9. The <b>Sums</b> button shows them all.", "Tap a square and then a number, or <b>drag</b> the number there.", "<b>Tap a sunflower</b> to see every way to make its sum. In the tiny and easy gardens that shows by itself.", "Where two sums cross, the number has to fit both of them.", "Turn notes on to pencil in numbers you're still deciding between.", "Every garden has exactly one answer, and you never have to guess."],
  levels: { tiny: { name: 'Tiny', info: 'Only the numbers 1 to 5', little: true }, easy: { name: 'Easy', info: 'A little garden, with short sums' }, medium: { name: 'Medium', info: '6 × 6' }, hard: { name: 'Hard', info: '7 × 8, and sums of up to five numbers' }, expert: { name: 'Expert', info: '8 × 10, and sums of up to seven' }, master: { name: 'Master', info: '9 × 12, and sums of up to nine' }, daily: { name: 'Daily garden', daily: true, info: day => `The same for everyone. Today's is ${dayLevel(day)}` } },
  make, start, won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  status(p, s, G) {
    const whites = p.g.filter(Boolean).length, done = s.v.filter(Boolean).length, { bad, over } = check(p, s), show = G.opt('clash') || done === whites;
    if (show && bad.size) { const at = bad.has(s.at) ? s.at : [...bad][0], k = p.runs[linked(p)[at].find(i => p.runs[i].c.some(e => e !== at && s.v[e] === s.v[at]))]; return `There are two ${s.v[at]}s in the ${k.t} ${way(k)}. A sum can't use a number twice.`; }
    if (show && over.size) { const k = p.runs[[...over].find(i => p.runs[i].c.includes(s.at)) ?? [...over][0]], n = sum(s, k); return full(s, k) ? `The ${k.t} ${way(k)} adds up to ${n} right now.` : `The ${k.t} ${way(k)} is already at ${n}, with squares still to fill.`; }
    if (G.sum >= 0) return ways(p, s, p.runs[G.sum], 8); const small = p.w * p.h <= 20;
    if (G.at >= 0 && !s.v[G.at] && (small || G.opt('list'))) return linked(p)[G.at].map(i => ways(p, s, p.runs[i])).join(' '); return done ? `${done} of ${whites} squares filled.` : small ? 'Tap a white square to see how its two sums can be made.' : 'Tap a white square to fill it in. Tap a sunflower to see how its sum can be made.';
  },
  print(p, G) {
    const { w, h } = p, F = 'font-family="Roboto,Arial,sans-serif" text-anchor="middle"', clues = new Map(); p.runs.forEach(k => { const id = k.at.join(); clues.set(id, Object.assign(clues.get(id) || { x: k.at[0], y: k.at[1] }, { [k.down]: k.t })); }); const arrow = (x, y, down) => `<path d="${down ? `M${x - .07} ${y}h.14L${x} ${y + .11}z` : `M${x} ${y - .07}v.14L${x + .11} ${y}z`}"/>`;
    return ZOG.sheet(G, { ask: `Fill in the garden with the numbers 1 to ${p.top || 9}.`, how: 'The squares to the right of a number, or below it, add up to that number. An arrow shows which way it goes. No sum uses the same number twice.', box: [-1, -1, w + 1, h + 1], draw: key => p.g.map((v, c) => v ? `<rect x="${c % w}" y="${Math.floor(c / w)}" width="1" height="1" fill="#fff" stroke="#000" stroke-width=".03"/>${key ? `<text x="${c % w + .5}" y="${Math.floor(c / w) + .72}" font-size=".62" ${F}>${p.v[c]}</text>` : ''}` : '').join('') + [...clues.values()].map(q => { const two = q[0] !== undefined && q[1] !== undefined, t = (n, x, y) => `<text x="${q.x + x}" y="${q.y + y}" font-size="${two ? .34 : .42}" font-weight="700" ${F}>${n}</text>`; return `<rect x="${q.x + .02}" y="${q.y + .02}" width=".96" height=".96" fill="#e4e4e4" stroke="#000" stroke-width=".03"/>` + (two ? `<path d="M${q.x} ${q.y}l1 1" stroke="#000" stroke-width=".025"/>${t(q[0], .63, .4)}${arrow(q.x + .85, q.y + .28, 0)}${t(q[1], .3, .82)}${arrow(q.x + .57, q.y + .8, 1)}` : q[0] !== undefined ? t(q[0], .43, .65) + arrow(q.x + .78, q.y + .5, 0) : t(q[1], .5, .58) + arrow(q.x + .5, q.y + .72, 1)); }).join('') });
  },
  hint(p, s) { const w = s.v.findIndex((d, c) => d && d !== p.v[c]); if (w >= 0) return { text: "This number isn't right.", aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } }; const q = next(p, s), r = p.runs.find(k => k.c.includes(q.c) && k.c.every(c => q.look.includes(c))); return { nudge: r && { aim: -1, look: r.c, text: `Look at the ${r.t} ${way(r)}. ${q.why === 'must' ? 'There\'s a number it needs, and only one square left for it.' : r.c.filter(c => !s.v[c]).length < 2 ? 'It has only one square left.' : 'One of its squares can only hold one number.'}` }, text: q.text, aim: q.c, look: q.look, label: 'Fill it in', act: s => write(p, s, q.c, q.d) }; },
  view(G) {
    const { p, el, pad } = G, { w, h } = p, OX = .74, OY = .7, W = w + OX + .04, H = h + OY + .04, X = c => c % w + OX, Y = c => Math.floor(c / w) + OY, clues = new Map(), L = linked(p); let sel = -1, notes = false, flow = -1; const N = p.top || 9; /* flow = the sum whose ways are listed */ const DARK = '#1d3f22';
    p.runs.forEach((k, i) => { const id = k.at.join(); clues.set(id, Object.assign(clues.get(id) || { x: k.at[0], y: k.at[1] }, { [k.down]: i })); });
    const box = q => [q.x < 0 ? 0 : q.x + OX, q.y < 0 ? 0 : q.y + OY, q.x < 0 ? OX : 1, q.y < 0 ? OY : 1], sprig = c => `<path d="M${X(c) + .5} ${Y(c) + .72}v-.26m0 .1q-.2 0-.22-.2 .2 0 .22.2zm0-.06q.18-.02.2-.2-.18 0-.2.2z" stroke="#4d8a49" stroke-width=".05" fill="#4d8a49" stroke-linejoin="round"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><rect x="${OX - .04}" y="${OY - .04}" width="${w + .08}" height="${h + .08}" rx=".1" fill="${DARK}"/>${p.g.map((v, c) => v ? `<rect x="${X(c) + .025}" y="${Y(c) + .025}" width=".95" height=".95" rx=".07" fill="#fffbe9"/>` : clues.has(`${c % w},${Math.floor(c / w)}`) ? '' : sprig(c)).join('')}${[...clues.values()].map(q => flower(...box(q))).join('')}<g class="under"></g><g class="top"></g></svg>`; const [under, over] = ['.under', '.top'].map(q => el.querySelector(q));
    pad.innerHTML = `<div class="pens" style="grid-template-columns:repeat(5,1fr)">${[['u', 'Undo'], ['0', 'Erase'], ['n', 'Notes'], ['w', 'Sums'], ['h', 'Hint']].map(([d, t]) => `<button data-d="${d}"><svg viewBox="0 0 24 24">${ZOG.latin.PENS[d] || '<path d="M7 4v8M3 8h8M13.5 8h7M13.5 16.5h7M13.5 19.8h7M4 15.2l6 6M10 15.2l-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg><span>${t}</span>${d === 'n' ? '<em></em>' : d === 'h' ? '<em class="cost"></em>' : d === 'u' ? '<em class="cost undoes"></em>' : ''}</button>`).join('')}</div><div class="digits" style="grid-template-columns:repeat(${N},1fr)">${range(N).map(i => `<button class="key" data-d="${i + 1}"><b>${i + 1}</b></button>`).join('')}</div>`; pad.style.position = 'relative';
    /** A card over the number pad with the sums that can only be made one way. A tap puts it away. */
    const know = () => { const old = pad.querySelector('.know'); if (old) { old.remove(); return; } const b = document.createElement('button'), list = k => oneWay(p, k).map(([t, q]) => `<span><i>${t}</i> ${q}</span>`), A = list(2), B = list(3); b.className = 'know'; b.innerHTML = `<b>Two squares</b><b>Three squares</b>${A.map((q, i) => q + (B[i] || '<span></span>')).join('')}<small>These can only be made one way. Tap to close.</small>`; b.setAttribute('aria-label', 'Sums to know. Tap to close.'); pad.append(b); };
    const press = d => {
      if (d === 'u') return G.undo(); if (d === 'h') return G.tip(); if (d === 'w') return know(); if (d === 'n') { notes = !notes; G.draw(); return; } if (sel < 0) return; const c = sel;
      G.commit(s => { s.at = c; if (!d) { if (s.v[c]) s.v[c] = 0; else s.m[c] = 0; } else if (notes) { if (!s.v[c]) s.m[c] ^= 1 << d - 1; } else if (s.v[c] === d) s.v[c] = 0; else write(p, s, c, d, G.opt('rub')); });
    };
    pad.onclick = e => { const b = e.target.closest('button'); if (b && b.className === 'know') return b.remove(); if (b && !G.won) press(/\d/.test(b.dataset.d) ? +b.dataset.d : b.dataset.d); };
    return {
      w: W, h: H,
      draw() {
        G.at = sel; if (G.won) { flow = -1; const b = pad.querySelector('.know'); if (b) b.remove(); } G.sum = flow; const { s, hint: q } = G, { bad, over: off, right } = check(p, s), show = G.opt('clash') || p.g.every((v, c) => !v || s.v[c]), tint = (c, f, a) => `<rect x="${X(c) + .025}" y="${Y(c) + .025}" width=".95" height=".95" rx=".07" fill="${f}" opacity="${a}"/>`; let u = '', t = '';
        if (q) u = [...new Set(q.look)].filter(c => c !== q.aim).map(c => tint(c, '#ffc52e', q.aim < 0 ? .5 : .3)).join('') + (q.aim >= 0 ? tint(q.aim, '#f0a500', .85) : ''); else if (!G.won) u = (flow >= 0 ? p.runs[flow].c.filter(c => c !== sel).map(c => tint(c, '#ffc52e', .3)).join('') : sel >= 0 && G.opt('near') ? [...new Set(L[sel].flatMap(i => p.runs[i].c))].filter(c => c !== sel).map(c => tint(c, '#ffc52e', .24)).join('') : '') + (sel >= 0 ? tint(sel, '#f0a500', .75) : '') + (show ? [...bad].filter(c => c !== sel).map(c => tint(c, '#ff3b2a', .28)).join('') : '');
        for (const k of clues.values()) { const [x, y, bw, bh] = box(k), two = k[0] !== undefined && k[1] !== undefined; for (const down of [0, 1]) { const i = k[down]; if (i === undefined) continue; const n = p.runs[i].t, lit = !G.won && (q ? q.look.length && p.runs[i].c.every(c => q.look.includes(c)) : flow >= 0 ? flow === i : sel >= 0 && L[sel].includes(i)), red = show && off.has(i), col = red ? '#ff9a86' : lit ? '#ffd75e' : '#fff', slim = !down && !two && bw < 1, size = two ? .32 : slim && n > 9 ? .32 : .4, cx = two ? down ? x + .33 : x + (n > 9 ? .57 : .64) : x + bw / 2 - (down ? 0 : slim ? .055 : .06), cy = two ? down ? y + .75 : y + .4 : y + bh / 2 + (down ? .06 : slim && n > 9 ? .115 : .13), [ax, ay] = down ? [cx, y + bh - (two ? .165 : .17)] : [x + bw - (two ? .165 : slim ? .13 : .17), cy - size * .36], z = two || slim ? .055 : .07;
          t += `<text x="${cx}" y="${cy}" font-size="${size}" text-anchor="middle" ${T} fill="${col}" ${show && right.has(i) && !lit ? 'opacity=".45"' : ''}>${n}</text><path d="${down ? `M${ax - z * 1.25} ${ay - z}h${z * 2.5}L${ax} ${ay + z}z` : `M${ax - z} ${ay - z * 1.25}v${z * 2.5}L${ax + z} ${ay}z`}" fill="${col}" ${show && right.has(i) && !lit ? 'opacity=".45"' : ''}/>`; } if (two) t += `<path d="M${x + .2} ${y + .2}L${x + .8} ${y + .8}" stroke="${PETAL}" stroke-width=".03" stroke-linecap="round" opacity=".6"/>`; }
        s.v.forEach((d, c) => { if (!p.g[c]) return; if (d) t += `<text x="${X(c) + .5}" y="${Y(c) + .735}" font-size=".66" text-anchor="middle" font-weight="600" fill="${show && bad.has(c) ? '#c4160a' : '#1f4d27'}">${d}</text>`; else if (s.m[c]) for (const k of nums(s.m[c])) t += `<text x="${(X(c) + .22 + (k - 1) % 3 * .28).toFixed(2)}" y="${(Y(c) + .32 + Math.floor((k - 1) / 3) * .28).toFixed(2)}" font-size=".26" text-anchor="middle" font-weight="600" fill="#4a5a3a">${k}</text>`; });
        under.innerHTML = u; over.innerHTML = t; pad.querySelectorAll('button').forEach(b => { const d = b.dataset.d; if (d === 'n') { b.classList.toggle('on', notes); b.lastChild.textContent = notes ? 'ON' : 'OFF'; b.disabled = G.won; } else b.disabled = G.won || d === 'u' && !G.hist.length || d === '0' && (sel < 0 || !s.v[sel] && !s.m[sel]); });
      },
      lifts: b => +b.dataset.d > 0, place(d, x, y) { const a = Math.floor(x - OX), b = Math.floor(y - OY), c = b * w + a; if (a < 0 || b < 0 || a >= w || b >= h || !p.g[c] || notes && G.s.v[c]) return null; return { at: [X(c), Y(c), 1, 1], go() { sel = c; if (flow >= 0 && !p.runs[flow].c.includes(c)) flow = -1; if (notes || G.s.v[c] !== +d) press(+d); if (!G.won) G.draw(); } }; },
      tap(x, y) { const a = Math.max(-1, Math.floor(x - OX)), b = Math.max(-1, Math.floor(y - OY)), c = b * w + a; if (a >= w || b >= h) return; const k = clues.get(`${a},${b}`);
        if (k) { const two = k[0] !== undefined && k[1] !== undefined, i = two ? k[y - OY - b > x - OX - a ? 1 : 0] : k[0] ?? k[1]; flow = flow === i && !G.hint ? -1 : i; if (sel >= 0 && !p.runs[i].c.includes(sel)) sel = -1; G.hint = null; G.draw(); return; }
        if (a < 0 || b < 0 || !p.g[c]) return; sel = c === sel && !G.hint ? -1 : c; if (flow >= 0 && !p.runs[flow].c.includes(sel)) flow = -1; G.hint = null; G.draw(); },
      key(k) {
        if (/^[1-9]$/.test(k)) { if (+k <= N) press(+k); } else if (/^w$/i.test(k)) { if (sel >= 0) { flow = flow === L[sel][0] ? L[sel][1] ?? -1 : flow === L[sel][1] ? -1 : L[sel][0]; G.hint = null; G.draw(); } } else if (k === '0' || k === 'Backspace' || k === 'Delete') press(0); else if (/^[nuh]$/i.test(k)) press(k.toLowerCase()); else if (/^Arrow/.test(k)) { const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; let x = sel < 0 ? w - 1 : sel % w, y = sel < 0 ? h - 1 : Math.floor(sel / w); if (sel < 0) { sel = p.g.indexOf(1); G.draw(); return true; } do { x = (x + dx + w) % w; y = (y + dy + h) % h; } while (!p.g[y * w + x]); sel = y * w + x; if (flow >= 0 && !p.runs[flow].c.includes(sel)) flow = -1; G.hint = null; G.draw(); } else return false; return true;
      }
    };
  }
});
ZOG.get('sumflower').parts = { LV, sets, run };
if (typeof module !== 'undefined') module.exports = { LV, make, run, sets };
}
