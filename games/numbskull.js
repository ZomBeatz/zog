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
/** The next number to write in, and only the reasoning that leads to it. */
function reason(v) {
  const S = known(v), cuts = [], need = new Set(); let q; while ((q = next(S)) && q.cut) { cuts.push(q); use(S, q); } if (!q) return null;
  (function trace(proof) { for (const [c, m] of proof) for (const a of cuts) if (!need.has(a) && a.cut.some(([e, b]) => e === c && b & m)) { need.add(a); trace(a.proof); } })(q.proof); return { q, cuts: cuts.filter(a => need.has(a)) };
}
return { solve, reason };
};
const S9 = solver(9), S6 = solver(6);
async function make(r, level, breathe, num) {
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
  { name: 'Lilac', theme: LILAC, board: { paper: '#fffaf0', shade: '#efe8fb', line: '#271a4d', edge: '#271a4d', ink: ['#1d1633', '#1f4fa3', '#3c3358', '#c4160a'] } },
  { name: 'Midnight', theme: { bg: '#14131c', rise: '#25233a', line: '#45416a', text: '#eceaff', dim: '#aeaad0', hot: '#a99bff', ink: '#16122e' }, board: { paper: '#211f33', shade: '#2b2842', line: '#eceaff', edge: '#8d86d0', ink: ['#ffffff', '#9cc2ff', '#c9c5ea', '#ff8f84'], look: '#6d66a8' } },
  { name: 'Newspaper', theme: { bg: '#ece5d6', rise: '#d9cfba', line: '#a99c81', text: '#2a251d', dim: '#5d5445', hot: '#9c2f1f', ink: '#ffffff' }, board: { paper: '#fffdf6', shade: '#f1ebdc', line: '#2a251d', edge: '#2a251d', ink: ['#1c1812', '#21588a', '#4a4336', '#c4160a'] } },
  { name: 'Lagoon', theme: { bg: '#0f4a4c', rise: '#1b6163', line: '#3a8785', text: '#ecfbf5', dim: '#b2ddd3', hot: '#ffd166', ink: '#12302f' }, board: { paper: '#f4fbf7', shade: '#dbefe6', line: '#0d3839', edge: '#0d3839', ink: ['#0d2b2c', '#0b6e99', '#2f5553', '#c4160a'] } }
];
ZOG.add({
  id: 'numbskull', name: 'Numbskull', kind: 'Classic sudoku',
  goal: 'Regular sudoku, just the way you know it. Fill every row, column and box with the numbers 1 to 9.',
  theme: LILAC,
  art: `<rect width="120" height="90" fill="#957fdb"/><path d="M0 30H120M0 60H120M30 0V90M90 0V90" stroke="#a996e6" stroke-width="2"/><path d="M60 5C35 5 22 20 22 39 22 51 27 57 32 60V74Q32 82 40 82H80Q88 82 88 74V60C93 57 98 51 98 39 98 20 85 5 60 5z" fill="#fff8ea" stroke="#271a4d" stroke-width="3"/><ellipse cx="44" cy="37" rx="10.500" ry="11.500" fill="#271a4d"/><ellipse cx="76" cy="37" rx="10.500" ry="11.500" fill="#271a4d"/><circle cx="47" cy="34" r="3.500" fill="#fff"/><circle cx="79" cy="34" r="3.500" fill="#fff"/><path d="M60 47L55 56H65z" fill="#271a4d"/><g font-family="Roboto,system-ui,sans-serif" font-weight="800" fill="#271a4d">${[4, 9, 2, 7].map((d, i) => TOOTH(33 + i * 13.7, 61, d, i === 1)).join('')}</g>`.replace(/(\.\d)00/g, '$1'),
  options, looks: LOOKS, rest: true, stats: true,
  keys: 'Arrow keys move, number keys write, and N turns notes on and off.',
  rules: ['Fill every row, every column and every 3 by 3 box with the numbers 1 to 9, using each number once. The quick puzzles only go up to 6.', 'The dark numbers are given and can\'t be changed.', 'Tap a square, then tap a number. Tap the same number again to take it out.', 'To put one number in many squares, hold that number down, or tap it while no square is picked. Then tap the squares. Tap the number again to put it back.', 'Turn notes on to pencil in numbers you\'re still deciding between. Fill notes pencils in everything that\'s still possible.', 'If the same number is in a row, column or box twice, both turn red. Nothing else is marked as wrong unless you ask for a hint.', 'The game pauses when you leave it, or when you haven\'t touched it for three minutes. You can turn that and the other helpers off in the settings.', 'There\'s a new daily sudoku every day. Tap a day in the calendar to play one you missed.', 'Every puzzle has exactly one answer, and you never have to guess. If you\'re stuck, a hint explains the next step.'],
  levels: {
    easy: { name: 'Easy', info: 'Lots of numbers to start with' }, medium: { name: 'Medium', info: 'Fewer numbers' }, hard: { name: 'Hard', info: 'Notes will help' }, expert: { name: 'Expert', info: 'Every trick in the book' }, nightmare: { name: 'Nightmare', info: 'Tricks the book left out' },
    quick: { name: 'Quick', info: '6 × 6, for a short break' }, picture: { name: 'Picture', info: 'The first numbers make a shape' }, daily: { name: 'Daily sudoku', daily: true, info: day => `The same for everyone. Today's is ${dayLevel(day)}` }
  },
  make, start(p) { const s = start(p.n || 9); s.v = p.g.slice(); return s; }, won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  status: (p, s, G) => (G.opt('clash') || !s.v.includes(0)) && twice(p.n || 9, s) || (p.pic !== undefined && s.v.join() === p.g.join() ? `It's ${PICS[p.pic].what}! ` : '') + `${s.v.filter(Boolean).length} of ${s.v.length} cells filled. Tap a cell, then a number.`,
  hint(p, s) {
    const n = p.n || 9, w = s.v.findIndex((d, c) => d && d !== p.v[c]); if (w >= 0) return { text: "This number isn't right.", aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } };
    const { q, cuts } = (n === 6 ? S6 : S9).reason(s.v), brief = cuts.length > 2 || cuts.map(a => a.text).join('').length > 170, say = brief ? cuts.slice(-1) : cuts, text = !cuts.length ? q.text : `${brief && cuts.length > 1 ? `This one takes ${cuts.length} steps. The last is this: ` : ''}${say.map(a => a.text).join(' ')} That leaves ${q.bare ? `only ${q.d} for the marked cell` : `just the marked cell for ${q.d}`}.`;
    return { aim: q.c, look: [...new Set(cuts.length ? say.flatMap(a => a.look) : q.look)].filter(c => c !== q.c), label: 'Fill it in', act: s => put(n, s, q.c, q.d), text };
  },
  view(G) {
    const { p } = G, n = p.n || 9, bh = n / 3, B = LOOKS[G.look].board, pic = PICS[p.pic], sq = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`; return board(G, n, {
      given: new Set(range(n * n).filter(c => p.g[c])), drop: .72, bad: s => repeats(n, s.v), put: (s, c, d, rub) => put(n, s, c, d, [], rub), marks: k => n === 6 ? [.23 + k % 3 * .27, .42 + Math.floor(k / 3) * .33, .26] : [.22 + k % 3 * .28, .3 + Math.floor(k / 3) * .29, .25], colors: B.ink, look: B.look,
      back: `<rect width="${n}" height="${n}" rx=".08" fill="${B.paper}"/>${pic ? range(81).filter(c => pic.on[c]).map(c => sq(c % 9, Math.floor(c / 9), 1.01, 1.01, pic.color)).join('') : range(n).map(b => [b % (n / 3), Math.floor(b / (n / 3))]).filter(([x, y]) => (x + y) % 2).map(([x, y]) => sq(x * 3, y * bh, 3, bh, B.shade)).join('')}`,
      lines: `<path d="${range(n - 1).map(i => `M${i + 1} 0v${n}M0 ${i + 1}h${n}`).join('')}" stroke="${B.line}" stroke-opacity=".28" stroke-width=".02"/><path d="${range(n / 3 - 1).map(i => `M${i * 3 + 3} 0v${n}`).join('')}${range(n / bh - 1).map(i => `M0 ${(i + 1) * bh}h${n}`).join('')}" stroke="${B.edge}" stroke-width=".065"/><rect width="${n}" height="${n}" rx=".08" fill="none" stroke="${B.edge}" stroke-width=".1"/>`
    });
  }
});
ZOG.get('numbskull').parts = { ...S9, S6, solver, LV };
}
