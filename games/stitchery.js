/* Stitchery: number clues reveal a cross-stitch picture. The pictures are drawn by code, a little different each time. */
{
const { rng, pick, shuffle, range } = ZOG;
const LV = { easy: { w: 8, h: 8 }, medium: { w: 10, h: 10 }, hard: { w: 15, h: 15 }, expert: { w: 15, h: 20 } };
const C = { red: '#d1344b', pink: '#ef7fa6', orange: '#ee8a2c', gold: '#e8b423', green: '#4a9a4b', dark: '#2f6b46', teal: '#1f9490', blue: '#3b74c4', navy: '#33407c', purple: '#8453b0', brown: '#8a5733', gray: '#7f8794', black: '#3b3340', tan: '#cf9f63' }, KEYS = Object.keys(C);

/* Drawing on a 100 × 100 sheet. d.e = ellipse, d.r = box, d.p = polygon, d.l = thick line; color 0 cuts a hole. */
const ART = {
  mushroom(d, j) { d.e(50, 46, j(38, 49), j(32, 44), 'red'); d.r(0, 50, 100, 100, 0); d.r(j(34, 40), 50, j(60, 66), j(88, 100), 'tan'); d.e(j(28, 40), j(26, 36), 7, 7, 0); d.e(j(60, 72), j(26, 40), 7, 7, 0); },
  house(d, j) { d.p([[50, j(0, 10)], [100, 48], [0, 48]], 'red'); d.r(12, 48, 88, 100, 'tan'); d.r(j(40, 58), 68, j(62, 74), 100, 0); d.r(22, 58, j(32, 38), 72, 0); if (j(0, 1) > .4) d.r(72, 4, 84, 34, 'brown'); },
  'pine tree'(d, j) { const a = j(24, 32), b = j(34, 42); d.p([[50, 0], [50 + a, 36], [50 - a, 36]], 'green'); d.p([[50, 16], [50 + b, 60], [50 - b, 60]], 'green'); d.p([[50, 36], [98, 86], [2, 86]], 'dark'); d.r(42, 86, 58, 100, 'brown'); },
  heart(d, j) { const y = j(26, 34); d.e(28, y, 27, 25, 'red'); d.e(72, y, 27, 25, 'red'); d.p([[2, y + 6], [98, y + 6], [50, 100]], 'red'); if (j(0, 1) > .4) d.e(26, y - 2, 8, 8, 0); },
  fish(d, j) { d.e(42, 50, j(38, 42), j(26, 36), 'orange'); d.p([[70, 50], [100, j(14, 26)], [100, j(74, 86)]], 'gold'); d.e(22, 42, 6, 6, 0); if (j(0, 1) > .5) d.r(44, 28, 51, 72, 0); },
  cat(d, j) { const c = pick(d.R, ['orange', 'gray', 'black']); d.p([[8, j(0, 8)], [42, 28], [10, 52]], c); d.p([[92, 4], [58, 28], [90, 52]], c); d.e(50, 58, 45, j(36, 42), c); d.e(32, 52, 7, j(6, 9), 0); d.e(68, 52, 7, 8, 0); d.r(44, 68, 56, 75, 'pink'); },
  ghost(d, j) { d.e(50, 40, j(36, 44), 39, 'purple'); d.r(12, 42, 88, 100, 'purple'); d.e(36, 38, 7, j(7, 11), 0); d.e(64, 38, 7, 9, 0); d.p([[22, 100], [33, 82], [43, 100]], 0); d.p([[57, 100], [67, 82], [78, 100]], 0); if (j(0, 1) > .5) d.e(50, 62, 7, 8, 0); },
  skull(d, j) { d.e(50, 42, j(42, 48), 41, 'gray'); d.r(26, 66, 74, 100, 'gray'); d.e(30, 46, j(9, 13), 12, 0); d.e(70, 46, 11, 12, 0); d.p([[50, 58], [58, 72], [42, 72]], 0); d.r(38, 86, 44, 100, 0); d.r(56, 86, 62, 100, 0); },
  sailboat(d, j) { d.r(46, 0, 54, 72, 'brown'); d.p([[56, 4], [j(88, 98), 60], [56, 60]], 'gold'); d.p([[42, 16], [42, 60], [j(6, 18), 60]], 'orange'); d.p([[2, 70], [98, 70], [80, j(88, 98)], [20, 94]], 'red'); },
  rocket(d, j) { d.e(50, 42, j(19, 25), 43, 'gray'); d.p([[30, 46], [6, 84], [30, 76]], 'red'); d.p([[70, 46], [94, 84], [70, 76]], 'red'); d.e(50, 34, 9, 9, 0); d.p([[36, 80], [64, 80], [50, 102]], 'orange'); },
  flower(d, j) { const n = pick(d.R, [5, 6]), t = j(0, 1); d.r(46, 50, 54, 100, 'green'); d.e(j(66, 72), 82, 16, 8, 'green'); if (j(0, 1) > .5) d.e(30, 88, 15, 7, 'green'); for (let i = 0; i < n; i++) d.e(50 + 22 * Math.cos(t + i * 6.283 / n), 32 + 21 * Math.sin(t + i * 6.283 / n), 14, 13, 'pink'); d.e(50, 32, 10, 10, 'gold'); },
  cactus(d, j) { const a = j(38, 50), b = j(28, 40); d.r(38, 6, 62, 100, 'green'); d.e(50, 10, 12, 10, 'green'); d.r(10, a - 20, 24, a + 14, 'green'); d.r(10, a + 6, 40, a + 20, 'green'); d.r(76, b - 14, 90, b + 24, 'green'); d.r(60, b + 14, 90, b + 28, 'green'); if (j(0, 1) > .5) d.r(0, 92, 100, 100, 'tan'); },
  umbrella(d, j) { d.e(50, 50, 48, j(40, 48), 'teal'); d.r(0, 50, 100, 100, 0); d.r(46, 50, 54, 92, 'brown'); d.r(28, 88, 54, 97, 'brown'); d.r(28, j(76, 84), 36, 96, 'brown'); d.e(26, 52, 9, 8, 0); d.e(74, 52, 9, 8, 0); },
  mug(d, j) { d.e(74, 62, 24, j(19, 24), 'blue'); d.e(74, 62, 12, 11, 0); d.r(8, 34, 74, 98, 'blue'); d.r(j(18, 26), 4, 32, 24, 'gray'); d.r(50, j(4, 12), 58, 24, 'gray'); },
  key(d, j) { d.e(28, 28, 27, 27, 'gold'); d.e(28, 28, 11, 11, 0); d.l(42, 42, 94, 94, 13, 'gold'); const a = j(66, 72); d.l(a, a, a + 14, a - 14, 11, 'gold'); d.l(88, 88, 100, 76, 11, 'gold'); },
  'moon and stars'(d, j) { d.e(44, 50, 43, 48, 'gold'); d.e(j(64, 70), j(38, 46), 38, 40, 0); d.e(76, 30, 8, 8, 'blue'); d.e(j(82, 92), 62, 7, 7, 'blue'); },
  apple(d, j) { d.e(33, 60, 30, j(32, 38), 'red'); d.e(67, 60, 30, 36, 'red'); d.r(46, 6, 54, 34, 'brown'); d.e(j(66, 74), 14, 17, 9, 'green'); if (j(0, 1) > .4) d.e(26, 50, 7, 9, 0); },
  butterfly(d, j) { const a = j(24, 34), b = j(66, 78); d.e(24, a, 24, 25, 'purple'); d.e(76, a, 24, 25, 'purple'); d.e(28, b, 19, 20, 'pink'); d.e(72, b, 19, 20, 'pink'); d.r(44, 14, 56, 94, 'black'); d.e(24, a, 8, 8, 0); d.e(76, a, 8, 8, 0); },
  duck(d, j) { d.e(56, 70, 42, j(25, 30), 'gold'); d.e(30, 28, 22, 23, 'gold'); d.r(22, 40, 44, 64, 'gold'); d.r(0, 28, 14, 38, 'orange'); d.e(26, 22, 6, 6, 0); d.p([[82, 62], [100, j(36, 48)], [96, 74]], 'gold'); },
  snowman(d, j) { d.e(50, 74, j(32, 38), 27, 'blue'); d.e(50, 36, 22, 20, 'blue'); d.r(32, 2, 68, 20, 'black'); d.r(20, 18, 80, 26, 'black'); d.e(42, 34, 4, 4, 0); d.e(58, 34, 4, 4, 0); d.e(50, 68, 5, 5, 0); d.l(18, 66, 2, j(44, 54), 7, 'brown'); d.l(82, 66, 98, 50, 7, 'brown'); },
  bat(d, j) { const t = j(14, 26); d.p([[50, 40], [4, t], [0, 78], [18, 62], [32, 78], [50, 66]], 'black'); d.p([[50, 40], [96, t], [100, 78], [82, 62], [68, 78], [50, 66]], 'black'); d.e(50, 52, 15, j(26, 32), 'black'); d.p([[36, 14], [48, 32], [36, 44]], 'black'); d.p([[64, 14], [52, 32], [64, 44]], 'black'); d.e(44, 44, 4, 4, 0); d.e(56, 44, 4, 4, 0); },
  pumpkin(d, j) { d.e(50, 60, 48, j(35, 39), 'orange'); d.r(43, 4, 58, 26, 'green'); d.p([[30, 40], [42, 56], [18, 56]], 0); d.p([[70, 40], [82, 56], [58, 56]], 0); d.r(j(22, 30), 70, 74, 80, 0); d.r(44, 70, 54, 75, 'orange'); },
  candle(d, j) { d.r(34, j(34, 44), 66, 88, 'pink'); d.e(50, 16, 11, 17, 'orange'); d.r(46, 28, 54, 44, 'black'); d.r(12, 86, 88, 100, 'gold'); d.r(56, 40, 66, j(52, 64), 0); },
  crown(d, j) { const m = j(6, 16); d.p([[2, 24], [28, 56], [50, m], [72, 56], [98, 24], [90, 96], [10, 96]], 'gold'); d.r(12, 74, 88, 82, 'red'); d.e(50, 62, 7, 7, 0); d.e(4, 18, 6, 6, 'red'); d.e(96, 18, 6, 6, 'red'); },
  anchor(d, j) { d.e(50, 14, 14, 14, 'navy'); d.e(50, 14, 5, 5, 0); d.r(43, 26, 57, 94, 'navy'); d.r(24, 32, 76, j(42, 46), 'navy'); d.e(50, 60, 47, 38, 'navy'); d.e(50, 52, 34, 32, 0); d.r(0, 20, 22, 56, 0); d.r(78, 20, 100, 56, 0); d.r(43, 26, 57, 94, 'navy'); d.r(24, 32, 76, 43, 'navy'); },
  'hot air balloon'(d, j) { d.e(50, 36, j(38, 46), 36, 'red'); d.r(44, 0, 56, 72, 'gold'); d.l(30, 64, 38, 84, 6, 'brown'); d.l(70, 64, 62, 84, 6, 'brown'); d.r(34, 82, 66, 100, 'brown'); },
  gravestone(d, j) { d.e(50, 38, 36, j(32, 38), 'gray'); d.r(14, 38, 86, 90, 'gray'); d.r(46, 20, 54, 62, 0); d.r(34, 30, 66, 39, 0); d.r(0, 88, 100, 100, 'green'); d.r(j(2, 6), 78, 12, 90, 'green'); },
  car(d, j) { d.p([[j(20, 28), 20], [70, 20], [84, 48], [12, 48]], 'teal'); d.r(0, 46, 100, 76, 'teal'); d.r(30, 28, 44, 46, 0); d.r(54, 28, 68, 46, 0); d.e(24, 78, 14, 14, 'black'); d.e(76, 78, 14, 14, 'black'); },
  'ice cream'(d, j) { d.p([[24, 52], [76, 52], [50, 102]], 'tan'); d.e(50, 38, j(32, 38), 22, 'pink'); d.e(50, 18, 22, 18, 'purple'); if (j(0, 1) > .5) d.e(50, 2, 7, 7, 'red'); d.e(j(34, 42), 36, 5, 5, 0); },
  spider(d, j) { d.e(50, 58, j(20, 25), 24, 'black'); d.e(50, 32, 14, 13, 'black'); d.r(47, 0, 53, 24, 'gray'); for (const s of [-1, 1]) { d.l(50, 48, 50 + s * 46, 26, 7, 'black'); d.l(50, 58, 50 + s * 48, 58, 7, 'black'); d.l(50, 66, 50 + s * 44, 94, 7, 'black'); } d.e(50, 62, 6, 6, 0); }
};
function sketch(r, name, w, h) {
  const g = Array(w * h).fill(0), j = (a, b) => a + r() * (b - a), flip = r() < .5;
  const paint = (col, inside) => { const k = col ? KEYS.indexOf(col) + 1 : 0; for (let c = 0; c < w * h; c++) { const x = (c % w + .5) / w * 100, y = (Math.floor(c / w) + .5) / h * 100; if (inside(flip ? 100 - x : x, y)) g[c] = k; } };
  const d = {
    R: r,
    e: (cx, cy, rx, ry, col) => paint(col, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1),
    r: (a, b, c, e, col) => paint(col, (x, y) => x >= a && x <= c && y >= b && y <= e),
    p: (P, col) => paint(col, (x, y) => { let on = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const [a, b] = P[i], [c, e] = P[k]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) on = !on; } return on; }),
    l: (a, b, c, e, t, col) => paint(col, (x, y) => { const q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); return Math.hypot(x - a - q * (c - a), y - b - q * (e - b)) <= t / 2; })
  };
  ART[name](d, j); return g;
}

const runs = a => { const o = []; let n = 0; for (const v of [...a, 0]) if (v === 1) n++; else if (n) { o.push(n); n = 0; } return o; };
const linesOf = p => [...range(p.h).map(y => ({ row: true, i: y, clue: p.rows[y], cells: range(p.w).map(x => y * p.w + x) })), ...range(p.w).map(x => ({ row: false, i: x, clue: p.cols[x], cells: range(p.h).map(y => y * p.w + x) }))];
/** What every possible layout of one line agrees on. v: 0 unknown, 1 stitched, 2 empty. Null if nothing fits. */
function settle(clue, v) {
  const n = v.length, k = clue.length;
  const reach = (clue, v) => { // F[j][i]: the first j groups fit in the first i squares
    const F = range(k + 1).map(() => Array(n + 1).fill(false)); F[0][0] = true;
    for (let j = 0; j <= k; j++) for (let i = 1; i <= n; i++) {
      if (v[i - 1] !== 1 && F[j][i - 1]) F[j][i] = true;
      else if (j) { const L = clue[j - 1], a = i - L; if (a >= 0 && !v.slice(a, i).includes(2) && (a === 0 ? j === 1 : v[a - 1] !== 1 && F[j - 1][a - 1])) F[j][i] = true; }
    }
    return F;
  };
  const F = reach(clue, v), B = reach(clue.slice().reverse(), v.slice().reverse());
  if (!F[k][n]) return null;
  const on = Array(n).fill(false), off = Array(n).fill(false);
  for (let i = 0; i < n; i++) if (v[i] !== 1) for (let j = 0; j <= k; j++) if (F[j][i] && B[k - j][n - i - 1]) { off[i] = true; break; }
  for (let j = 0; j < k; j++) for (let a = 0; a + clue[j] <= n; a++) {
    const b = a + clue[j]; if (v.slice(a, b).includes(2)) continue;
    const left = a === 0 ? j === 0 : v[a - 1] !== 1 && F[j][a - 1], right = b === n ? j === k - 1 : v[b] !== 1 && B[k - j - 1][n - b - 1];
    if (left && right) for (let i = a; i < b; i++) on[i] = true;
  }
  return v.map((_, i) => on[i] && off[i] ? 0 : on[i] ? 1 : 2);
}
/** The line that settles the most squares right now. */
function step(p, s) {
  let best = null;
  for (const L of linesOf(p)) {
    const v = L.cells.map(c => s[c]); if (!v.includes(0)) continue;
    const t = settle(L.clue, v), set = t ? L.cells.map((c, i) => [c, t[i]]).filter(([c, x]) => x && !s[c]) : [];
    if (set.length && (!best || set.length > best.set.length)) best = { L, set };
  }
  return best;
}
/** Work the whole board out, every line at once, round after round. */
function solve(p) {
  const s = Array(p.w * p.h).fill(0), L = linesOf(p);
  for (let rounds = 0; ; rounds++) {
    const t = s.slice(); let hit = false;
    for (const l of L) settle(l.clue, l.cells.map(c => s[c])).forEach((x, i) => { if (x && !s[l.cells[i]]) { t[l.cells[i]] = x; hit = true; } });
    if (!hit) return { s, rounds }; t.forEach((x, c) => { s[c] = x; });
  }
}
const sheet = (w, h, name, pic) => ({ w, h, name, pic, rows: range(h).map(y => runs(range(w).map(x => pic[y * w + x] ? 1 : 0))), cols: range(w).map(x => runs(range(h).map(y => pic[y * w + x] ? 1 : 0))) });
async function make(r, level, breathe, num) { // goes through every picture before repeating one
  const { w, h } = LV[level], names = Object.keys(ART), lap = Math.floor((num - 1) / names.length), order = shuffle(rng(lap * 7331 + w * h), names.slice()), at = (num - 1) % names.length;
  for (let k = 0; k < names.length; k++) for (let t = 0; t < 30; t++) {
    await breathe();
    const name = order[(at + k * 11) % names.length], pic = sketch(r, name, w, h), most = Math.ceil(w * h * .025);
    for (let fix = 0; fix <= most; fix++) {
      const p = sheet(w, h, name, pic), q = solve(p);
      if (!q.s.includes(0)) { const fill = pic.filter(Boolean).length / (w * h); if (fill < .22 || fill > .9 || p.rows.filter(a => !a.length).length + p.cols.filter(a => !a.length).length > w / 4) break; return Object.assign(p, { rounds: q.rounds }); }
      // Nearly there: change one unsettled stitch on the picture's edge to match its neighbor.
      const c = pick(r, range(w * h).filter(c => !q.s[c])), n = [c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w < w * h ? c + w : -1].filter(d => d >= 0 && !!pic[d] !== !!pic[c]);
      if (n.length) pic[c] = pic[pick(r, n)];
    }
  }
  return null;
}
const stitch = (x, y, col) => `<rect x="${x + .05}" y="${y + .05}" width=".9" height=".9" rx=".16" fill="${col}"/><path d="M${x + .25} ${y + .25}l.5.5m0-.5l-.5.5" stroke="#fff" stroke-opacity=".5" stroke-width=".13" stroke-linecap="round"/>`;
const TILE = ['..rr.rr.', '.rrrrrrr', '.rrrrrrr', '..rrrrr.', '...rrr..', '....r...'];

ZOG.add({
  id: 'stitchery', name: 'Stitchery', kind: 'Picture logic',
  goal: 'The numbers tell how many stitches sit side by side in each row and column, in order. Follow them to reveal a picture.',
  theme: { bg: '#f4e8d2', rise: '#e6d4b4', line: '#cdb68d', text: '#3a2740', dim: '#6d5868', hot: '#b3245a', ink: '#fff8ea' },
  art: `<rect width="120" height="90" fill="#efe0c4"/><path d="${range(10).map(i => `M${10 + i * 11} 0V90`).join('')}${range(8).map(i => `M0 ${8 + i * 11}H120`).join('')}" stroke="#d9c39b" stroke-width="1"/><circle cx="58" cy="44" r="43" fill="none" stroke="#a8763f" stroke-width="5"/><g transform="translate(10 8) scale(11)">${TILE.map((t, y) => [...t].map((c, x) => c === 'r' ? stitch(x, y + .5, C.red) : '').join('')).join('')}</g><path d="M66 76L104 34" stroke="#8b93a3" stroke-width="3.500" stroke-linecap="round"/><path d="M104 34q14-14 4-24t-20 4" fill="none" stroke="#d1344b" stroke-width="2.500"/>`.replace(/\.500/g, '.5'),
  rules: ["The numbers beside a row or above a column are its groups of stitches, in order.", "A clue of 3 2 means three stitches in a row, a gap of at least one, then two more.", "Tap a square to stitch it, or drag to sew a whole line.", "Hold a square, or switch to Mark empty, to mark a square you know is empty.", "You never have to guess. Finish to see the picture in color."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.w} × ${v.h} stitches` }])),
  make,
  start: p => Array(p.w * p.h).fill(0), // 0 blank, 1 stitched, 2 marked empty
  won: (p, s) => p.pic.every((v, c) => !!v === (s[c] === 1)),
  extra: p => /^moon/.test(p.name) ? 'The moon and stars!' : `It's ${/^[aeiou]/.test(p.name) ? 'an' : 'a'} ${p.name}!`,
  status: (p, s) => `${s.filter(v => v === 1).length} of ${p.pic.filter(Boolean).length} stitches. Tap or drag to sew.`,
  hint(p, s) {
    const bad = range(s.length).filter(c => s[c] && (s[c] === 1) !== !!p.pic[c]);
    if (bad.length) return { text: bad.length === 1 ? "This square isn't right." : "These squares aren't right.", aim: bad, look: null, label: 'Clear', act: s => { bad.forEach(c => { s[c] = 0; }); } };
    const k = step(p, s), q = k.L.clue, on = k.set.filter(e => e[1] === 1).length, off = k.set.length - on, who = `${k.L.row ? 'Row' : 'Column'} ${k.L.i + 1}`;
    const need = !q.length ? 'has no stitches' : `needs ${q.length === 1 ? q[0] : q.slice(0, -1).join(', ') + ' and ' + q[q.length - 1]}`;
    const say = !q.length ? 'so all of it stays empty.' : !on && k.L.cells.filter(c => s[c] === 1).length === q.reduce((a, b) => a + b) ? 'and has them all, so the rest is empty.'
      : `and every way to fit ${q.length === 1 ? 'that' : 'them'} ${on && off ? 'agrees on the outlined squares.' : on ? 'stitches the outlined squares.' : 'leaves the outlined squares empty.'}`;
    return { text: `${who} ${need}, ${say}`, aim: k.set.map(e => e[0]), look: k.L, label: 'Fill in', act: s => { k.set.forEach(([c, x]) => { s[c] = x; }); } };
  },
  view(G) {
    const { p, el, pad } = G, { w, h } = p, U = .66, mx = Math.max(...p.rows.map(q => q.length)) * U + .25, my = Math.max(...p.cols.map(q => q.length)) * .82 + .2;
    let marks = false, base = null;
    el.innerHTML = `<svg viewBox="${-mx} ${-my} ${w + mx + .1} ${h + my + .1}"><rect width="${w}" height="${h}" fill="#fffaf0"/><g></g></svg>`;
    const g = el.querySelector('g'), cell = (x, y) => { const a = Math.floor(x - mx), b = Math.floor(y - my); return a < 0 || b < 0 || a >= w || b >= h ? -1 : b * w + a; };
    pad.style.gridTemplateColumns = '1fr 1fr'; pad.innerHTML = '<button class="key">Stitch</button><button class="key">Mark empty</button>';
    pad.onclick = e => { const i = [...pad.children].indexOf(e.target.closest('button')); if (i >= 0) { marks = i === 1; G.draw(); } };
    const put = (c, m) => G.commit(s => { const v = m ? 2 : 1; s[c] = s[c] === v ? 0 : v; });
    let grid = ''; for (let x = 0; x <= w; x++) grid += `<path d="M${x} 0V${h}" stroke="#a98d62" stroke-width="${x % 5 ? .035 : .09}"/>`; for (let y = 0; y <= h; y++) grid += `<path d="M0 ${y}H${w}" stroke="#a98d62" stroke-width="${y % 5 ? .035 : .09}"/>`;
    return {
      w: w + mx + .1, h: h + my + .1,
      draw() {
        const s = G.s, H = G.hint; let o = '', L = H && H.look;
        if (L) o += `<rect x="${L.row ? -mx : L.i}" y="${L.row ? L.i : -my}" width="${L.row ? w + mx : 1}" height="${L.row ? 1 : h + my}" fill="#f6c667" opacity=".55"/>`;
        s.forEach((v, c) => { const x = c % w, y = Math.floor(c / w); if (v === 1) o += G.won ? `<g class="pop" style="animation-delay:${(x + y) * 25}ms;animation-fill-mode:backwards">${stitch(x, y, C[KEYS[p.pic[c] - 1]])}</g>` : stitch(x, y, '#5b3a6b'); else if (v === 2 && !G.won) o += `<circle cx="${x + .5}" cy="${y + .5}" r=".11" fill="#a98d62"/>`; });
        if (!G.won) o += grid;
        const num = (x, y, n, done) => `<text x="${x}" y="${y}" fill="${done ? '#b7a382' : '#3a2740'}">${n}</text>`;
        o += '<g font-size=".74" font-weight="700" text-anchor="middle">';
        for (const l of linesOf(p)) { const q = l.clue.length ? l.clue : [0], done = runs(l.cells.map(c => s[c])).join() === l.clue.join(); q.forEach((n, i) => { const back = q.length - i - .5; o += l.row ? num(-.12 - back * U, l.i + .77, n, done) : num(l.i + .5, -.1 - (back - .5) * .82, n, done); }); }
        o += '</g>';
        if (H) o += H.aim.map(c => `<rect x="${c % w + .07}" y="${Math.floor(c / w) + .07}" width=".86" height=".86" rx=".14" fill="none" stroke="#b3245a" stroke-width=".13"/>`).join('');
        g.innerHTML = o; [...pad.children].forEach((b, i) => { b.classList.toggle('on', marks === (i === 1)); b.disabled = G.won; });
      },
      tap(x, y) { const c = cell(x, y); if (c >= 0) put(c, marks); },
      hold(x, y) { const c = cell(x, y); if (c >= 0) put(c, !marks); },
      drag(x, y, x0, y0, first) { // a straight run from where the finger went down; only squares like the first one change
        const c = cell(x0, y0); if (c < 0) return false;
        if (first) { G.snap(); base = G.s.slice(); }
        const a = c % w, b = Math.floor(c / w), X = Math.max(0, Math.min(w - 1, Math.floor(x - mx))), Y = Math.max(0, Math.min(h - 1, Math.floor(y - my))), v = marks ? 2 : 1, to = base[c] === v ? 0 : v, s = base.slice();
        const run = Math.abs(X - a) >= Math.abs(Y - b) ? range(Math.abs(X - a) + 1).map(i => b * w + a + i * Math.sign(X - a)) : range(Math.abs(Y - b) + 1).map(i => (b + i * Math.sign(Y - b)) * w + a);
        run.forEach(d => { if (base[d] === base[c]) s[d] = to; }); G.s = s; G.live(); return true;
      }
    };
  }
});
}
