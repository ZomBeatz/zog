/* Numbskull: plain classic sudoku, 9 by 9. */
{
const { int, shuffle, range, bits } = ZOG, { houses, fill, fresh, place, start, repeats, put, board } = ZOG.sudoku, N = 9, CELLS = range(81);
/* clues = stop taking numbers away once this few are left, most = hardest trick you may need, least = hardest trick you do need, cuts = how many times you have to rule something out before the next number shows itself. Tricks are numbered by their place in TRICKS. */
const LV = { easy: { clues: 40, most: 1, least: 0, cuts: 0 }, medium: { clues: 32, most: 2, least: 2, cuts: 0 }, hard: { clues: 26, most: 5, least: 3, cuts: 1 }, expert: { clues: 0, most: 8, least: 4, cuts: 3 } };
const digits = m => range(N).filter(d => m >> d & 1).map(d => d + 1), few = L => L.length < 3 ? L.join(' and ') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`;
const row = c => Math.floor(c / N), col = c => c % N, { h: HOUSES, peers: PEERS } = houses(N), LINES = HOUSES.slice(0, 18), BOXES = HOUSES.slice(18), name = u => u.name === 'this box' ? 'the box' : u.name;
/** Every way to pick k things from a list. */
const pickings = (a, k) => k ? a.flatMap((x, i) => pickings(a.slice(i + 1), k - 1).map(q => [x, ...q])) : [[]];
/* A finding is either a number to write in, or a cut: numbers to rule out of some cells. proof lists what it relies on, as [cell, numbers that cell can't hold]. */
const without = (cells, gone, m) => cells.filter(c => !gone.includes(c)).map(c => [c, m]);
/** Rule numbers out of cells. Gives null if they were already ruled out. */
const strike = (S, cells, m, proof, look, text) => { const cut = cells.filter(c => !S.done[c] && S.m[c] & m).map(c => [c, S.m[c] & m]); return cut.length ? { cut, proof, look, text } : null; };
const only = L => S => { for (const u of L) for (let d = 1; d <= N; d++) { const at = u.c.filter(c => S.m[c] >> (d - 1) & 1); if (at.length === 1 && !S.done[at[0]]) return { c: at[0], d, proof: without(u.c, at, 1 << d - 1), look: u.c, text: `${u.name === 'this box' ? 'In this box' : 'In ' + u.name}, this is the only cell that can hold ${d}.` }; } return null; };
/** k cells with only k numbers between them: those numbers can't go anywhere else in the same row, column or box. */
const share = k => S => { for (const u of HOUSES) { const L = u.c.filter(c => !S.done[c] && bits(S.m[c]) <= k); if (L.length >= k) for (const a of pickings(L, k)) { const m = a.reduce((t, c) => t | S.m[c], 0); if (bits(m) !== k) continue; const q = strike(S, u.c.filter(c => !a.includes(c)), m, a.map(c => [c, ~m]), a, `${few(digits(m))} have to fill these ${['', '', 'two', 'three'][k]} cells of ${name(u)}, so they can't go anywhere else there.`); if (q) return q; } } return null; };
/** k numbers that only fit in k cells: nothing else can go in those cells. */
const hide = k => S => { for (const u of HOUSES) { const spots = range(N).map(d => u.c.filter(c => !S.done[c] && S.m[c] >> d & 1)), L = range(N).filter(d => spots[d].length > 0 && spots[d].length <= k); if (L.length >= k) for (const ds of pickings(L, k)) { const a = [...new Set(ds.flatMap(d => spots[d]))]; if (a.length !== k) continue; const m = ds.reduce((t, d) => t | 1 << d, 0), q = strike(S, a, ~m, without(u.c, a, m), a, `In ${name(u)}, ${few(digits(m))} only fit in these ${['', '', 'two', 'three'][k]} cells, so nothing else can go in them.`); if (q) return q; } } return null; };
/** A number that has to be where a box and a line cross can't be in the rest of either. */
const cross = S => { for (const [A, B] of [[BOXES, LINES], [LINES, BOXES]]) for (const u of A) for (let d = 0; d < N; d++) { const at = u.c.filter(c => !S.done[c] && S.m[c] >> d & 1); if (at.length < 2 || at.length > 3) continue; for (const w of B) if (at.every(c => w.c.includes(c))) { const q = strike(S, w.c.filter(c => !at.includes(c)), 1 << d, without(u.c, at, 1 << d), at, `In ${name(u)}, ${d + 1} can only go in these cells. They're all in ${w.name === 'this box' ? 'the same box' : w.name}, so ${d + 1} can't be anywhere else in it.`); if (q) return q; } } return null; };
/** Two rows where a number fits in the same two columns only, or the other way around. */
const wing = S => { for (const [A, along, across] of [[HOUSES.slice(0, 9), row, col], [HOUSES.slice(9, 18), col, row]]) for (let d = 0; d < N; d++) { const L = A.map(u => u.c.filter(c => !S.done[c] && S.m[c] >> d & 1)).filter(a => a.length === 2); for (const [a, b] of pickings(L, 2)) { if (across(a[0]) !== across(b[0]) || across(a[1]) !== across(b[1])) continue; const at = [...a, ...b], lanes = [across(a[0]), across(a[1])], q = strike(S, CELLS.filter(c => lanes.includes(across(c)) && !at.includes(c)), 1 << d, without(CELLS.filter(c => along(c) === along(a[0]) || along(c) === along(b[0])), at, 1 << d), at, `In these two ${across === col ? 'rows' : 'columns'}, ${d + 1} only fits in the same two ${across === col ? 'columns' : 'rows'}, so it can't be anywhere else in those ${across === col ? 'columns' : 'rows'}.`); if (q) return q; } } return null; };
const last = S => { for (const c of CELLS) if (!S.done[c] && bits(S.m[c]) === 1) { const d = digits(S.m[c])[0]; return { c, d, proof: [[c, ~S.m[c]]], look: PEERS[c].filter(e => S.done[e]), text: `Every other number is already in this cell's row, column or box, so it has to be ${d}.`, bare: true }; } return null; };
/* Everything a solver needs to know, easiest first. */
const TRICKS = [only(BOXES), only(LINES), last, cross, share(2), hide(2), share(3), hide(3), wing];
/** The easiest thing to do next, or null when these tricks aren't enough. */
function next(S, most = 8) { for (let k = 0; k <= most; k++) { const q = TRICKS[k](S); if (q) { q.k = k; return q; } } return null; }
const use = (S, q) => { if (q.cut) q.cut.forEach(([c, m]) => { S.m[c] &= ~m; }); else place(N, S, q.c, q.d); };
const known = v => { const S = fresh(N); v.forEach((d, c) => { if (d) place(N, S, c, d); }); return S; };
/** Write in everything the first three tricks can find, all in one go. */
function rush(S) {
  for (let hit = true; hit;) {
    hit = false; const set = (c, m) => { place(N, S, c, digits(m)[0]); hit = true; }; for (const c of CELLS) if (!S.done[c] && !(S.m[c] & S.m[c] - 1)) set(c, S.m[c]);
    for (const u of HOUSES) { let one = 0, two = 0; for (const c of u.c) { two |= one & S.m[c]; one |= S.m[c]; } const m = one & ~two; if (m) for (const c of u.c) if (!S.done[c] && S.m[c] & m) set(c, S.m[c] & m); }
  }
}
/** Solve with these tricks only. Gives the hardest one it took and how many cuts, or null if they weren't enough. */
function solve(v, most) {
  const S = known(v); let top = 0, cuts = 0;
  for (;;) { if (most > 2) rush(S); if (S.done.every(Boolean)) return { top, cuts }; const q = next(S, most); if (!q) return null; top = Math.max(top, q.k); if (q.cut) cuts++; use(S, q); }
}
async function make(r, level, breathe) {
  const L = LV[level], v = fill(r, N), g = v.slice(); let left = 81, last = null;
  for (const c of shuffle(r, range(41))) { // take numbers away in matching pairs, as long as it can still be worked out
    const e = 80 - c, k = c === e ? 1 : 2; if (left - k < L.clues) continue; g[c] = g[e] = 0; const t = solve(g, L.most); if (!t) { g[c] = v[c]; g[e] = v[e]; } else { left -= k; last = t; } await breathe();
  }
  return last.top >= L.least && last.cuts >= L.cuts ? { v, g } : null;
}
/** The next number to write in, and only the reasoning that leads to it. */
function reason(v) {
  const S = known(v), cuts = [], need = new Set(); let q; while ((q = next(S)) && q.cut) { cuts.push(q); use(S, q); } if (!q) return null;
  (function trace(proof) { for (const [c, m] of proof) for (const a of cuts) if (!need.has(a) && a.cut.some(([e, b]) => e === c && b & m)) { need.add(a); trace(a.proof); } })(q.proof); return { q, cuts: cuts.filter(a => need.has(a)) };
}

const TOOTH = (x, y, d, hot) => `<rect x="${x}" y="${y}" width="13" height="15" rx="3.500" fill="${hot ? '#ffc62e' : '#fff'}" stroke="#271a4d" stroke-width="2"/><text x="${x + 6.5}" y="${y + 11.600}" font-size="11" text-anchor="middle">${d}</text>`.replace(/(\.\d)00/g, '$1');

ZOG.add({
  id: 'numbskull', name: 'Numbskull', kind: 'Classic sudoku', trying: true,
  goal: 'Regular sudoku, just the way you know it. Fill every row, column and box with the numbers 1 to 9.',
  theme: { bg: '#d6cbf7', rise: '#beaff0', line: '#957fdb', text: '#271a4d', dim: '#4e3f7e', hot: '#5b2fc9', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#957fdb"/><path d="M0 30H120M0 60H120M30 0V90M90 0V90" stroke="#a996e6" stroke-width="2"/><path d="M60 5C35 5 22 20 22 39 22 51 27 57 32 60V74Q32 82 40 82H80Q88 82 88 74V60C93 57 98 51 98 39 98 20 85 5 60 5z" fill="#fff8ea" stroke="#271a4d" stroke-width="3"/><ellipse cx="44" cy="37" rx="10.500" ry="11.500" fill="#271a4d"/><ellipse cx="76" cy="37" rx="10.500" ry="11.500" fill="#271a4d"/><circle cx="47" cy="34" r="3.500" fill="#fff"/><circle cx="79" cy="34" r="3.500" fill="#fff"/><path d="M60 47L55 56H65z" fill="#271a4d"/><g font-family="Roboto,system-ui,sans-serif" font-weight="800" fill="#271a4d">${[4, 9, 2, 7].map((d, i) => TOOTH(33 + i * 13.7, 61, d, i === 1)).join('')}</g>`.replace(/(\.\d)00/g, '$1'),
  rules: ['Fill every row, every column and every 3 by 3 box with the numbers 1 to 9, using each number once.', 'The dark numbers are given and can\'t be changed.', 'Tap a square, then tap a number. Tap the same number again to take it out.', 'Use notes to pencil in numbers you\'re still deciding between. They\'re rubbed out by themselves when they stop being possible.', 'Every puzzle has exactly one answer, and you never have to guess. If you\'re stuck, a hint explains the next step.'],
  levels: { easy: { name: 'Easy', info: 'Lots of numbers to start with' }, medium: { name: 'Medium', info: 'Fewer numbers' }, hard: { name: 'Hard', info: 'Notes will help' }, expert: { name: 'Expert', info: 'Every trick in the book' } },
  make, start(p) { const s = start(N); s.v = p.g.slice(); return s; }, won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  status: (p, s) => repeats(N, s.v).size ? 'Those numbers repeat.' : `${s.v.filter(Boolean).length} of 81 cells filled. Tap a cell, then a number.`,
  hint(p, s) {
    const w = s.v.findIndex((d, c) => d && d !== p.v[c]); if (w >= 0) return { text: "This number isn't right.", aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } };
    const { q, cuts } = reason(s.v), say = cuts.length > 2 ? cuts.slice(-1) : cuts, text = !cuts.length ? q.text : `${cuts.length > 2 ? `This one takes ${cuts.length} steps. The last is this: ` : ''}${say.map(a => a.text).join(' ')} That leaves ${q.bare ? `only ${q.d} for the marked cell` : `just the marked cell for ${q.d}`}.`;
    return { aim: q.c, look: [...new Set(cuts.length ? say.flatMap(a => a.look) : q.look)].filter(c => c !== q.c), label: 'Fill it in', act: s => put(N, s, q.c, q.d), text };
  },
  view(G) {
    const { p } = G; return board(G, N, {
      given: new Set(CELLS.filter(c => p.g[c])), near: true, drop: .72, bad: s => repeats(N, s.v), put: (s, c, d) => put(N, s, c, d), marks: k => [.22 + k % 3 * .28, .3 + Math.floor(k / 3) * .29, .25],
      back: `<rect width="9" height="9" rx=".08" fill="#fffaf0"/>${range(9).filter(b => b % 2).map(b => `<rect x="${b % 3 * 3}" y="${Math.floor(b / 3) * 3}" width="3" height="3" fill="#efe8fb"/>`).join('')}`,
      lines: `<path d="${range(8).map(i => `M${i + 1} 0v9M0 ${i + 1}h9`).join('')}" stroke="#271a4d" stroke-opacity=".28" stroke-width=".02"/><path d="M3 0v9M6 0v9M0 3h9M0 6h9" stroke="#271a4d" stroke-width=".065"/><rect width="9" height="9" rx=".08" fill="none" stroke="#271a4d" stroke-width=".1"/>`
    });
  }
});
ZOG.get('numbskull').parts = { solve, reason, LV };
}
