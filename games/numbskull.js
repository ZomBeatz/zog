/* Numbskull: plain classic sudoku, 9 by 9, with a small 6 by 6 board for a quick one. */
{
const { int, shuffle, range, bits } = ZOG, { houses, fill, fresh, place, start, repeats, put, twice, options, board } = ZOG.sudoku;
/* clues = stop taking numbers away once this few are left, most = hardest trick you may need, least = hardest trick you do need, cuts = how many times you have to rule something out before the next number shows itself. Tricks are numbered by their place in TRICKS. */
const LV = { easy: { clues: 40, most: 1, least: 0, cuts: 0 }, medium: { clues: 32, most: 2, least: 2, cuts: 0 }, hard: { clues: 26, most: 5, least: 3, cuts: 1 }, expert: { clues: 0, most: 8, least: 4, cuts: 3 }, nightmare: { clues: 0, most: 10, least: 9, cuts: 2 } };
/* Puzzles whose starting numbers make a picture: [what it is, its color, nine rows of nine cells]. */
const PICS = [
  ['a heart', '#ff9fb2', '.XX...XX. XXXX.XXXX XX..X..XX XX.....XX XX.....XX .XX...XX. ..XX.XX.. ...XXX... ....X....'], ['a skull', '#cdbcf5', '..XXXXX.. .X.....X. X.......X X.XX.XX.X X.XX.XX.X X...X...X .XX...XX. ..X.X.X.. ..XXXXX..'],
  ['a fish', '#8fd0f0', '...XX.... ..XXXX..X .XX..XXXX X.X....XX X...X..XX X.X....XX .XX..XXXX ..XXXX..X ...XX....'], ['a house', '#f4b183', '....X.... ...XXX... ..XX.XX.. .XX...XX. XXXXXXXXX X.......X X.XX.XX.X X.XX.X..X XXXXXXXXX'],
  ['a cat', '#f5c078', 'X.......X XX.....XX XXXXXXXXX X.......X X.XX.XX.X X...X...X X..X.X..X .X.....X. ..XXXXX..'], ['a rocket', '#f39a8b', '....X.... ...XXX... ..XX.XX.. ..X.X.X.. ..X...X.. .XX...XX. XXX.X.XXX X.XXXXX.X XX..X..XX'],
  ['a mushroom', '#ef9a9a', '..XXXXX.. .X..X..X. X.XX.X..X X....X.XX XXXXXXXXX ..X...X.. ..X...X.. ..X...X.. ..XXXXX..'], ['a crown', '#f7d060', 'X...X...X XX..X..XX XX.XXX.XX XXXX.XXXX X.X...X.X X...X...X X.......X XXXXXXXXX .XXXXXXX.'],
  ['a ghost', '#b9d3ea', '..XXXXX.. .XX...XX. X.......X X.XX.XX.X X.XX.XX.X X.......X X..XXX..X XXX.X.XXX XX..X..XX'], ['a star', '#f7d060', '....X.... ...XXX... ...X.X... XXXX.XXXX XX.....XX .XX...XX. .X..X..X. XX.XXX.XX XXX...XXX'],
  ['a flower', '#f5a8d0', '...XXX... .XXX.XXX. XX..X..XX X..XXX..X XX.X.X.XX .XXXXXXX. ....X.... .XX.X.XX. ..XXXXX..'], ['a bat', '#b5a4e8', 'X.......X XX.....XX XXX.X.XXX X.XXXXX.X X..X.X..X X.......X XXX.X.XXX .X.XXX.X. ....X....'],
  ['the moon', '#f3dc8a', '...XXXXX. ..XX.XX.. .XX.XX... XX..X.... X...X.... XX..X...X .XX.XX.XX .XX..XXX. ..XXXXX..'], ['lightning', '#f9c846', '....XXXX. ...XXXX.. ..XX.X... .XX.XXXX. XX.....X. XXXX.XX.. ..XX.X... ..XXX.... .XXX.....'], ['a key', '#e8c36a', '..XXXXX.. .XX...XX. .X.....X. .XX...XX. ..XXXXX.. ....X.... ....XXXX. ....X..X. ....XXX..']
].map(([what, color, rows]) => ({ what, color, on: rows.split(' ').join('').split('').map(q => q === 'X') }));
/* The daily sudoku gets harder through the week, starting on Sunday. */
const WEEK = ['easy', 'easy', 'medium', 'medium', 'hard', 'hard', 'expert'], dayLevel = day => WEEK[(day + 4) % 7];
const digits = m => range(9).filter(d => m >> d & 1).map(d => d + 1), few = L => L.length < 3 ? L.join(' and ') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`;
/** All the solving, for a board of N by N. */
const solver = N => {
const CELLS = range(N * N), row = c => Math.floor(c / N), col = c => c % N, { h: HOUSES, peers: PEERS } = houses(N), LINES = HOUSES.slice(0, 2 * N), BOXES = HOUSES.slice(2 * N), name = u => u.name === 'this box' ? 'the box' : u.name;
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
/** k rows where a number fits in the same k columns only, or the other way around. */
const wing = k => S => {
  for (const [A, along, across] of [[HOUSES.slice(0, N), row, col], [HOUSES.slice(N, 2 * N), col, row]]) for (let d = 0; d < N; d++) {
    const L = A.map(u => u.c.filter(c => !S.done[c] && S.m[c] >> d & 1)).filter(a => a.length > 1 && a.length <= k); if (L.length < k) continue;
    for (const F of pickings(L, k)) {
      const at = F.flat(), lanes = [...new Set(at.map(across))], from = F.map(a => along(a[0])), [A1, A2, K] = [across === col ? 'rows' : 'columns', across === col ? 'columns' : 'rows', ['', '', 'two', 'three'][k]]; if (lanes.length !== k) continue;
      const q = strike(S, CELLS.filter(c => lanes.includes(across(c)) && !from.includes(along(c))), 1 << d, without(CELLS.filter(c => from.includes(along(c))), at, 1 << d), at, `In these ${K} ${A1}, ${d + 1} only fits in the same ${K} ${A2}, so it can't be anywhere else in those ${A2}.`); if (q) return q;
    }
  }
  return null;
};
/** Three cells with two numbers each: whichever number goes in the middle one, one of the outer two gets the same number. */
const bend = S => {
  const two = CELLS.filter(c => !S.done[c] && bits(S.m[c]) === 2);
  for (const c of two) for (const [a, b] of pickings(PEERS[c].filter(e => two.includes(e)), 2)) {
    const z = S.m[a] & S.m[b], x = S.m[a] & S.m[c], y = S.m[b] & S.m[c]; if (bits(z) !== 1 || bits(x) !== 1 || bits(y) !== 1 || x === y || z & S.m[c]) continue; const [X, Y, Z] = [x, y, z].map(m => digits(m)[0]);
    const q = strike(S, PEERS[a].filter(e => e !== c && PEERS[b].includes(e)), z, [a, b, c].map(e => [e, ~S.m[e]]), [c, a, b], `One of these three cells is ${X} or ${Y}. Either way, one of the other two has to be ${Z}, so no cell that lines up with both of them can be ${Z}.`); if (q) return q;
  }
  return null;
};
const last = S => { for (const c of CELLS) if (!S.done[c] && bits(S.m[c]) === 1) { const d = digits(S.m[c])[0]; return { c, d, proof: [[c, ~S.m[c]]], look: PEERS[c].filter(e => S.done[e]), text: `Every other number is already in this cell's row, column or box, so it has to be ${d}.`, bare: true }; } return null; };
/* Everything a solver needs to know, easiest first. */
const TRICKS = [only(BOXES), only(LINES), last, cross, share(2), hide(2), share(3), hide(3), wing(2), wing(3), bend];
/** The easiest thing to do next, or null when these tricks aren't enough. */
function next(S, most = 10) { for (let k = 0; k <= most; k++) { const q = TRICKS[k](S); if (q) { q.k = k; return q; } } return null; }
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
/** The first of these tricks that gets anywhere. */
function only1(S, L) { for (const k of L) { const q = TRICKS[k](S); if (q) { q.k = k; return q; } } return null; }
/** The next number to write in, and only the reasoning that leads to it. L = the tricks to use, in that order. */
function reason(v, L) {
  const S = known(v), cuts = [], need = new Set(); let q; while ((q = L ? only1(S, L) : next(S)) && q.cut) { cuts.push(q); use(S, q); } if (!q) return null;
  (function trace(proof) { for (const [c, m] of proof) for (const a of cuts) if (!need.has(a) && a.cut.some(([e, b]) => e === c && b & m)) { need.add(a); trace(a.proof); } })(q.proof); return { q, cuts: cuts.filter(a => need.has(a)) };
}
return { solve, reason, next, use, known, only: only1 };
};
/* One lesson for each trick: [its number in TRICKS, its name, how it works, the board]. Letters are the numbers to find, a = 1. Every board starts at the point where only that trick helps. */
const LESSONS = [
  [0, "One place in a box", "Pick a number and look at one box. The same number in nearby rows and columns rules out cells there. When only one cell is left, that's where it goes.", '5da298f37i7h536a24fbc4715h941236987586i7e431b7c518b946c9g82edf12546137981h6i4g25c'],
  [1, "One place in a line", "Now look along a row or a column. If there's only one cell in it where a number can still go, that's where it goes.", 'ef49c12g8gc284e91f8192fg4ce328154697157396824496728153675412389243589761981673542'],
  [2, "One number left", "Look at one empty cell, and at everything in its row, its column and its box. If eight numbers are there already, it has to be the ninth.", '3564892714125763988793215647219354865638149279487621356ce1ig8421hg2dc6592id6eh713'],
  [3, "Box meets line", "Say a number could go in two or three cells of a box, and they're all in the same line. One of them has it, so you can rub it out of the rest of that line.", '37b6415h9h652394a7a49758fb36ch197245527486391491325876bac96475h9h4573afb756812934'],
  [4, "Pairs", "Two cells in the same row, column or box with the same two notes will use up those two numbers. Rub them out everywhere else in it.", '8541bfgi3f13ig4h5bi723h5f1449f53g281381f42i7552g8i143f7354681bi269713548148259367'],
  [5, "Hidden pairs", "Two numbers that only fit in the same two cells belong there, whatever else is noted. Rub the other notes out of those two cells.", 'hfe37192ddib86e3171372di8e6586i3d271719582463b4c716598fbhde71cii741b368ece16i87d2'],
  [6, "Triples", "Like pairs, with three: three cells that only have three numbers between them. Nothing else in that row, column or box can be one of those.", '2413i6h7587512d6i3639h75adb168d3i5bg457fh2i3a9235agd8f586743219794251368312if8754'],
  [7, "Hidden triples", "Three numbers that only fit in the same three cells. Rub every other note out of those cells.", '716392584329548716548716i2c284i71fc5175fhcb4i693b54h71851467ci2462hci157937125468'],
  [8, "Wings", "A number that only fits in two columns of one row, and in the same two columns of another row, uses up both columns. Rub it out of the rest of them. Rows and columns can swap places.", '2739654188i412753f5af438bgi152394f8g3896721546475819239ba84cgf57f8259c414c571f89b'],
  [9, "Big wings", "Wings with three rows and three columns. Not every row has to use all three.", '1768354295947ab38f832d9fa75617bd9538325681794489357b6a2419f385g953ag8f4b7685bd913'],
  [10, "Bent wings", "Three cells with two notes each, like 1 2, 1 3 and 2 3, where the first one lines up with the other two. One of those two has to be 3, so a cell that lines up with both of them can't be.", '567932148413758ib69821463573258i46g17463b158i1986g5b3427946381585421ig6363158g4ib']
];
const S9 = solver(9), S6 = solver(6), S4 = solver(4), of = n => n === 4 ? S4 : n === 6 ? S6 : S9;
async function make(r, level, breathe, num) {
  if (level === 'tiny') { const v = fill(r, 4), g = v.slice(); let left = 16; for (const c of shuffle(r, range(16))) if (left > 6) { g[c] = 0; if (S4.solve(g, 2)) left--; else g[c] = v[c]; } return { n: 4, v, g }; }
  if (level === 'learn') { const lesson = (num - 1) % LESSONS.length, a = [...LESSONS[lesson][3]]; return { lesson, v: a.map(d => +d || d.charCodeAt() - 96), g: a.map(d => +d || 0) }; }
  if (level === 'quick') { const v = fill(r, 6), g = v.slice(); let left = 36; for (const c of shuffle(r, range(36))) if (left > 11) { g[c] = 0; if (S6.solve(g, 2)) left--; else g[c] = v[c]; } return { n: 6, v, g }; }
  if (level === 'picture') { const pic = (num - 1) % PICS.length; for (let k = 0; k < 40; k++) { const v = fill(r, 9), g = v.map((d, c) => PICS[pic].on[c] ? d : 0); if (S9.solve(g, 5)) return { v, g, pic }; await breathe(); } return null; }
  const L = LV[level === 'daily' ? dayLevel(num) : level], v = fill(r, 9), g = v.slice(); let left = 81, last = null;
  for (const c of shuffle(r, range(41))) { // take numbers away in matching pairs, as long as it can still be worked out
    const e = 80 - c, k = c === e ? 1 : 2; if (left - k < L.clues) continue; g[c] = g[e] = 0; const t = S9.solve(g, L.most); if (!t) { g[c] = v[c]; g[e] = v[e]; } else { left -= k; last = t; } await breathe();
  }
  return last.top >= L.least && last.cuts >= L.cuts ? { v, g } : null;
}

const TOOTH = (x, y, d, hot) => `<rect x="${x}" y="${y}" width="13" height="15" rx="3.500" fill="${hot ? '#ffc62e' : '#fff'}" stroke="#271a4d" stroke-width="2"/><text x="${x + 6.5}" y="${y + 11.600}" font-size="11" text-anchor="middle">${d}</text>`.replace(/(\.\d)00/g, '$1');

/* Colors to choose from. ink = [starting numbers, your numbers, notes, numbers that repeat], look = the cells a hint points at. */
const LILAC = { bg: '#d6cbf7', rise: '#beaff0', line: '#957fdb', text: '#271a4d', dim: '#4e3f7e', hot: '#5b2fc9', ink: '#ffffff' }, LOOKS = [
  { name: 'Lilac', theme: LILAC, board: { paper: '#fffaf0', shade: '#efe8fb', line: '#271a4d', edge: '#271a4d', ink: ['#1d1633', '#1f4fa3', '#3c3358', '#c4160a'], look: '#ffdf85' } },
  { name: 'Midnight', theme: { bg: '#14131c', rise: '#25233a', line: '#45416a', text: '#eceaff', dim: '#aeaad0', hot: '#a99bff', ink: '#16122e' }, board: { paper: '#211f33', shade: '#2b2842', line: '#eceaff', edge: '#8d86d0', ink: ['#ffffff', '#9cc2ff', '#c9c5ea', '#ff8f84'], look: '#6d66a8' } },
  { name: 'Newspaper', theme: { bg: '#ece5d6', rise: '#d9cfba', line: '#a99c81', text: '#2a251d', dim: '#5d5445', hot: '#9c2f1f', ink: '#ffffff' }, board: { paper: '#fffdf6', shade: '#f1ebdc', line: '#2a251d', edge: '#2a251d', ink: ['#1c1812', '#21588a', '#4a4336', '#c4160a'], look: '#ffdf85' } },
  { name: 'Lagoon', theme: { bg: '#0f4a4c', rise: '#1b6163', line: '#3a8785', text: '#ecfbf5', dim: '#b2ddd3', hot: '#ffd166', ink: '#12302f' }, board: { paper: '#f4fbf7', shade: '#dbefe6', line: '#0d3839', edge: '#0d3839', ink: ['#0d2b2c', '#0b6e99', '#2f5553', '#c4160a'], look: '#ffdf85' } }
];
/* Pictures for the 4 by 4 board, in a square of 1 by 1. */
const FACES = [['heart', '<path d="M.5.9C.2.7.06.52.06.34.06.18.17.08.3.08.39.08.46.13.5.21.54.13.61.08.7.08.83.08.94.18.94.34.94.52.8.7.5.9z" fill="#e0435c"/>'], ['star', '<path d="M.5.04L.64.35.97.38.72.61.8.95.5.77.2.95.28.61.03.38.36.35z" fill="#f2a900"/>'], ['moon', '<path d="M.62.05A.46.46 0 1 0 .94.68.38.38 0 0 1 .62.05z" fill="#4a7fe0"/>'], ['leaf', '<path d="M.12.9C.02.4.3.08.92.08.95.68.66.98.22.8.32.58.48.42.66.3.42.38.24.6.12.9z" fill="#2f9e55"/>']];
const boxOf = (n, c) => houses(n).h.slice(2 * n).find(u => u.c.includes(c)).c;
/** Why number d can't be in the other cells of this row, column or box: the ones already there that see them, and lines from each to what it rules out. */
function rulers(n, v, cells, c, d) {
  let open = cells.filter(e => e !== c && !v[e]); const why = [], rays = [], { peers } = houses(n);
  while (open.length) { const L = range(n * n).filter(x => v[x] === d && open.some(e => peers[x].includes(e))).map(x => { const same = open.filter(e => peers[x].includes(e)); return [x, same, same.filter(e => e % n === x % n || Math.floor(e / n) === Math.floor(x / n))]; }).sort((a, b) => b[1].length - a[1].length || b[2].length - a[2].length); if (!L.length) break; const [x, hit, line] = L[0]; why.push(x); for (const f of [e => e % n === x % n, e => Math.floor(e / n) === Math.floor(x / n)]) { const M = line.filter(f); if (M.length) rays.push([x, M.reduce((a, b) => Math.abs(b - x) > Math.abs(a - x) ? b : a)]); } open = open.filter(e => !hit.includes(e)); }
  return { why, rays };
}
ZOG.add({
  id: 'numbskull', name: 'Numbskull', kind: 'Classic sudoku',
  goal: 'Regular sudoku, just the way you know it. Fill every row, column and box with the numbers 1 to 9.',
  theme: LILAC,
  art: `<rect width="120" height="90" fill="#957fdb"/><path d="M0 30H120M0 60H120M30 0V90M90 0V90" stroke="#a996e6" stroke-width="2"/><path d="M60 5C35 5 22 20 22 39 22 51 27 57 32 60V74Q32 82 40 82H80Q88 82 88 74V60C93 57 98 51 98 39 98 20 85 5 60 5z" fill="#fff8ea" stroke="#271a4d" stroke-width="3"/><ellipse cx="44" cy="37" rx="10.500" ry="11.500" fill="#271a4d"/><ellipse cx="76" cy="37" rx="10.500" ry="11.500" fill="#271a4d"/><circle cx="47" cy="34" r="3.500" fill="#fff"/><circle cx="79" cy="34" r="3.500" fill="#fff"/><path d="M60 47L55 56H65z" fill="#271a4d"/><g font-family="Roboto,system-ui,sans-serif" font-weight="800" fill="#271a4d">${[4, 9, 2, 7].map((d, i) => TOOTH(33 + i * 13.7, 61, d, i === 1)).join('')}</g>`.replace(/(\.\d)00/g, '$1'),
  options: options.concat({ key: 'pics', label: 'Pictures on the 4 × 4 board', def: false }), looks: LOOKS, rest: true, stats: true,
  keys: 'Arrow keys move, number keys write, and N turns notes on and off.',
  rules: ['Fill every row, every column and every 3 by 3 box with the numbers 1 to 9, using each number once. The quick puzzles only go up to 6, and the tiny ones up to 4, or four pictures if you turn that on in the settings.', 'The dark numbers are given and can\'t be changed.', 'Tap a square, then tap a number. Tap the same number again to take it out.', 'To put one number in many squares, hold that number down, or tap it while no square is picked. Then tap the squares. Tap the number again to put it back.', 'Turn notes on to pencil in numbers you\'re still deciding between. Fill notes pencils in everything that\'s still possible.', 'If the same number is in a row, column or box twice, both turn red. Nothing else is marked as wrong unless you ask for a hint.', 'The game pauses when you leave it, or when you haven\'t touched it for three minutes. You can turn that and the other helpers off in the settings.', 'There\'s a new daily sudoku every day. Tap a day in the calendar to play one you missed.', 'Every puzzle has exactly one answer, and you never have to guess. If you\'re stuck, a hint first says which box to look at, for free, and then explains the next step.', '<b>Learn the tricks</b>, further down the game\'s page, has a short lesson for each one, with free hints.'],
  levels: {
    tiny: { name: 'Tiny', info: '4 × 4, to learn how it works', little: true }, easy: { name: 'Easy', info: 'Lots of numbers to start with' }, medium: { name: 'Medium', info: 'Fewer numbers' }, hard: { name: 'Hard', info: 'Notes will help' }, expert: { name: 'Expert', info: 'Every trick in the book' }, nightmare: { name: 'Nightmare', info: 'Tricks the book left out' },
    quick: { name: 'Quick', info: '6 × 6, for a short break' }, picture: { name: 'Picture', info: 'The first numbers make a shape' }, daily: { name: 'Daily sudoku', daily: true, info: day => `The same for everyone. Today's is ${dayLevel(day)}` },
    learn: { name: 'Lesson', info: 'One trick at a time', track: true, off: true, last: LESSONS.length, called: n => `Lesson ${n}: ${LESSONS[(n - 1) % LESSONS.length][1]}` }
  },
  make, start(p) { const s = start(p.n || 9); s.v = p.g.slice(); if (p.lesson > 1) s.m = S9.known(p.g).m.map((m, c) => p.g[c] ? 0 : m); return s; }, won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  log(R, { lv, num, good }) { if (lv === 'learn' && good) (R.learned = R.learned || {})[(num - 1) % LESSONS.length] = 1; },
  page(R, box, { go }) {
    const had = R.learned || {}, n = Object.keys(had).length, d = document.createElement('details'); d.className = 'ways track'; d.innerHTML = `<summary>Learn the tricks<small>${n ? `${n} of ${LESSONS.length}` : `${LESSONS.length} short lessons`}</small></summary>${LESSONS.map((L, i) => `<button><i>${i + 1}</i>${L[1]}${had[i] ? '<svg viewBox="0 0 20 20" role="img" aria-label="Done"><path d="M3 10.5l5 5L17.500 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'.replace('.500', '.5') : ''}</button>`).join('')}`;
    d.querySelectorAll('button').forEach((b, i) => { b.onclick = () => go('learn', i + 1); }); box.append(d);
  },
  status: (p, s, G) => (G.opt('clash') || !s.v.includes(0)) && (p.n === 4 && G.opt('pics') ? repeats(4, s.v).size && 'The same picture is there twice. Every row, column and box has each one once.' : twice(p.n || 9, s)) || p.lesson !== undefined && (s.v.join() === p.g.join() ? LESSONS[p.lesson][2] : s.v.every((d, c) => !d || d === p.v[c]) && s.v.filter((d, c) => d && !p.g[c]).length < 3 && 'That\'s it! Now the rest falls into place.') || p.n === 4 && s.v.join() === p.g.join() && `Every row, column and small box gets ${G.opt('pics') ? 'each picture once' : 'the numbers 1 to 4, once each'}.` || (p.pic !== undefined && s.v.join() === p.g.join() ? `It's ${PICS[p.pic].what}! ` : '') + `${s.v.filter(Boolean).length} of ${s.v.length} cells filled. Tap a cell, then a ${p.n === 4 && G.opt('pics') ? 'picture' : 'number'}.`,
  hint(p, s, G) {
    const n = p.n || 9, pics = n === 4 && G && G.opt && G.opt('pics'), it = pics ? 'picture' : 'number', w = s.v.findIndex((d, c) => d && d !== p.v[c]); if (w >= 0) return { text: `This ${it} isn't right.`, aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } };
    const { q, cuts } = of(n).reason(s.v, p.lesson === undefined ? undefined : [0, 1, 2].filter(k => k < LESSONS[p.lesson][0]).concat(LESSONS[p.lesson][0]));
    const seen = cuts.length ? {} : q.k < 2 ? rulers(n, s.v, q.look, q.c, q.d) : { why: range(n).map(d => d + 1).filter(d => d !== q.d).map(d => houses(n).peers[q.c].find(e => s.v[e] === d)) };
    const D = pics ? `the ${FACES[q.d - 1][0]}` : q.d, tricks = [...new Set(cuts.map(a => LESSONS[a.k][1].toLowerCase()))], brief = cuts.length > 2 || cuts.map(a => a.text).join('').length > 170, say = brief ? cuts.slice(-1) : cuts, text = !cuts.length ? pics ? q.k < 2 ? `${['This box', 'This row', 'This column'][q.k ? q.look[1] - q.look[0] === 1 ? 1 : 2 : 0]} still needs ${D}, and only one cell can hold it.` : `Every other picture is already in this cell's row, column or box, so it has to be ${D}.` : q.text + (q.k < 2 && seen.why.length ? ` The other${seen.why.length > 1 ? ` ${q.d}s rule` : ` ${q.d} rules`} the rest out.` : '') : `${brief && cuts.length > 1 ? `This one takes ${cuts.length} steps. The last is this: ` : ''}${say.map(a => a.text).join(' ')} That leaves ${q.bare ? `only ${q.d} for the marked cell` : `just the marked cell for ${q.d}`}.`;
    const nudge = { aim: -1, look: boxOf(n, q.c), text: `Look at this box. ${cuts.length ? `There's a ${it} to find here, but it takes a trick first: ${few(tricks)}.` : q.k === 0 ? `One ${it} only has one place left to go.` : q.k === 1 ? `Along one of its rows or columns, a ${it} only has one place left to go.` : `One of its cells can only hold one ${it}.`}` };
    return { ...seen, nudge, aim: q.c, look: cuts.length ? [...new Set(say.flatMap(a => a.look))].filter(c => c !== q.c) : q.k < 2 ? q.look.filter(c => c !== q.c) : [], label: 'Fill it in', act: s => put(n, s, q.c, q.d), text };
  },
  view(G) {
    const { p } = G, n = p.n || 9, bw = n === 4 ? 2 : 3, bh = n === 9 ? 3 : 2, B = LOOKS[G.look].board, pic = PICS[p.pic], sq = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`; return board(G, n, {
      given: new Set(range(n * n).filter(c => p.g[c])), drop: .72, bad: s => repeats(n, s.v), put: (s, c, d, rub) => put(n, s, c, d, [], rub), face: n === 4 ? Object.assign(d => FACES[d - 1][1], { on: () => G.opt('pics') }) : null, marks: k => n === 4 ? [.3 + k % 2 * .4, .42 + Math.floor(k / 2) * .4, .3] : n === 6 ? [.23 + k % 3 * .27, .42 + Math.floor(k / 3) * .33, .26] : [.22 + k % 3 * .28, .3 + Math.floor(k / 3) * .29, .25], colors: B.ink, look: B.look,
      back: `<rect width="${n}" height="${n}" rx=".08" fill="${B.paper}"/>${pic ? range(81).filter(c => pic.on[c]).map(c => sq(c % 9, Math.floor(c / 9), 1.01, 1.01, pic.color)).join('') : range(n).map(b => [b % (n / bw), Math.floor(b / (n / bw))]).filter(([x, y]) => (x + y) % 2).map(([x, y]) => sq(x * bw, y * bh, bw, bh, B.shade)).join('')}`,
      lines: `<path d="${range(n - 1).map(i => `M${i + 1} 0v${n}M0 ${i + 1}h${n}`).join('')}" stroke="${B.line}" stroke-opacity=".28" stroke-width=".02"/><path d="${range(n / bw - 1).map(i => `M${i * bw + bw} 0v${n}`).join('')}${range(n / bh - 1).map(i => `M0 ${(i + 1) * bh}h${n}`).join('')}" stroke="${B.edge}" stroke-width=".065"/><rect width="${n}" height="${n}" rx=".08" fill="none" stroke="${B.edge}" stroke-width=".1"/>`
    });
  }
});
ZOG.get('numbskull').parts = { ...S9, S6, solver, LV };
}
