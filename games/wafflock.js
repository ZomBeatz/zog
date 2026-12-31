/* Wafflock: drop fillings into a waffle. A full row or column gets eaten, and the strawberries on it with it. */
{
const { int, range, bits, shuffle, rng, many } = ZOG, N = 8, FULL = 255;
/* berries = strawberries to eat, toffee = how many squares take two bites, fill = squares filled at the start, big = how large the pieces lean,
   wits = how often someone who only thinks about the three pieces they can see gets there without undoing. */
const LV = {
  easy: { name: 'Easy', info: '8 strawberries, smaller pieces', berries: 8, toffee: 0, fill: 6, big: 0, wits: [.8, 1] },
  medium: { name: 'Medium', info: '14 strawberries', berries: 14, toffee: 0, fill: 8, big: 1, wits: [.45, .8] },
  hard: { name: 'Hard', info: '18 strawberries, bigger pieces', berries: 18, toffee: 0, fill: 8, big: 2, wits: [.2, .45] },
  expert: { name: 'Expert', info: '16 strawberries and chewy toffee', berries: 16, toffee: 9, fill: 8, big: 2, wits: [.03, .2] },
  endless: { name: 'Endless', info: 'Keep going as long as you can', endless: true, best: n => n ? `best ${n}` : '' }
};
/* Every piece, as rows of bits with the first square lowest. Pieces can't be turned, so each way round is its own piece. */
const SHAPES = ['1', '11', '1/1', '111', '1/1/1', '11/11', '11/10', '11/01', '10/11', '01/11', '1111', '1/1/1/1', '111/010', '010/111', '10/11/10', '01/11/01', '110/011', '011/110', '10/11/01', '01/11/10', '111/100', '111/001', '100/111', '001/111', '10/10/11', '01/01/11', '11/10/10', '11/01/01',
  '111/111', '11/11/11', '11111', '1/1/1/1/1', '111/100/100', '111/001/001', '100/100/111', '001/001/111', '111/111/111'].map(t => { const R = t.split('/'); return { r: R.map(q => [...q].reduce((m, c, i) => m | +c << i, 0)), w: R[0].length, h: R.length, n: [...t].filter(c => c === '1').length }; });
/** Picks a piece. Bigger ones come up more often on harder levels. */
const LEAN = [[3, 5, 5, 3, 1, 0, 0, 0, 0], [1, 3, 4, 5, 3, 2, 0, 0, 1], [1, 2, 3, 5, 4, 3, 0, 0, 2]], CHEST = LEAN.map(L => SHAPES.flatMap((q, i) => Array(Math.max(0, L[q.n - 1])).fill(i)));
const pickShape = (r, big) => CHEST[big][int(r, CHEST[big].length)], COLORS = 7;

/* For thinking ahead, a waffle is eight rows of bits: g = filled, b = strawberries, t = toffee that needs one more bite. */
const cols = g => g[0] & g[1] & g[2] & g[3] & g[4] & g[5] & g[6] & g[7];
const fitsAt = (g, S, x, y) => { for (let i = 0; i < S.h; i++) if (g[y + i] & S.r[i] << x) return false; return true; };
const fitsAny = (g, S) => { for (let y = 0; y <= N - S.h; y++) for (let x = 0; x <= N - S.w; x++) if (fitsAt(g, S, x, y)) return true; return false; };
/** Puts a piece in and eats full lines. Gives a new waffle, with n = lines eaten. */
function press(q, S, x, y) {
  const g = q.g.slice(), b = q.b.slice(), t = q.t.slice(); for (let i = 0; i < S.h; i++) g[y + i] |= S.r[i] << x; const C = cols(g); let n = bits(C);
  for (let i = 0; i < N; i++) { const row = g[i] === FULL; if (row) n++; const eat = row ? FULL : C; if (!eat) continue; const stay = eat & t[i]; t[i] &= ~eat; g[i] = g[i] & ~eat | stay; b[i] &= ~eat | stay; } return { g, b, t, n };
}
const count = R => R.reduce((n, m) => n + bits(m), 0);
/** How good a waffle looks: strawberries gone, not much filled, and no ragged edges. */
function rate(q) {
  let edge = 0, near = 0; const C = Array(N).fill(0); for (let i = 0; i < N; i++) { const m = q.g[i], up = i ? q.g[i - 1] : FULL; edge += bits((m ^ m << 1 | (m & 1 ^ 1)) & FULL) + (m >> 7 ? 0 : 1) + bits(m ^ up); if (q.b[i]) near += bits(m); for (let x = 0; x < N; x++) if (m >> x & 1) C[x]++; }
  edge += bits(q.g[7] ^ FULL); const bc = q.b.reduce((m, v) => m | v, 0); for (let x = 0; x < N; x++) if (bc >> x & 1) near += C[x]; return -34 * count(q.b) - 12 * count(q.t) - 2.1 * edge - 1.2 * count(q.g) + 1.1 * near + (fitsAny(q.g, SHAPES[36]) ? 9 : 0) + (fitsAny(q.g, SHAPES[30]) ? 5 : 0) + (fitsAny(q.g, SHAPES[31]) ? 5 : 0);
}
/** Looks for good ways to put down these pieces, keeping the best few each time. Each result has the moves that led to it: [which, x, y]. */
function search(q0, tray, width) {
  let L = [{ q: q0, left: tray, way: [] }]; const left = tray.filter(k => k >= 0).length;
  for (let d = 0; d < left; d++) {
    const M = new Map(); for (const o of L) { const used = new Set(); for (let k = 0; k < o.left.length; k++) { const id = o.left[k]; if (id < 0 || used.has(id)) continue; used.add(id); const S = SHAPES[id]; for (let y = 0; y <= N - S.h; y++) for (let x = 0; x <= N - S.w; x++) if (fitsAt(o.q.g, S, x, y)) { const q = press(o.q, S, x, y), rest = o.left.map((v, i) => i === k ? -1 : v), key = q.g.join() + q.t.join() + rest.join(); if (!M.has(key)) M.set(key, { q, left: rest, way: o.way, m: [k, x, y], v: rate(q) }); } } }
    L = [...M.values()].sort((a, b) => b.v - a.v).slice(0, width).map(o => ({ q: o.q, left: o.left, way: [...o.way, o.m] })); if (!L.length) return L; const won = L.find(o => !o.q.b.some(m => m)); if (won) return [won];
  } return L;
}
/** The next three pieces. On the levels they're the same every time. In endless they're picked to fit while the score is low, and less and less after that. */
function trayFor(p, s) {
  const at = s.n / 3, r = rng(p.seed + at * 7919); if (!p.endless) return range(3).map(() => pickShape(r, p.big)); const kind = Math.max(1, 14 - Math.floor(s.score / 250)), big = s.score < 400 ? 1 : 2, g = masks(p, s).g; let T;
  for (let k = 0; k < kind; k++) { T = range(3).map(() => pickShape(r, big)); if (search({ g, b: Array(N).fill(1), t: Array(N).fill(0) }, T, 12).length) return T; } return T;
}
/* State: c = each square, 0 or its filling's number, b = strawberries, t = toffee, k = the three pieces (or -1), n = pieces dealt, score, eaten = lines, run = turns in a row that ate something. */
const masks = (p, s) => { const m = f => range(N).map(y => range(N).reduce((v, x) => v | (f(y * N + x) ? 1 << x : 0), 0)); return { g: m(i => s.c[i]), b: m(i => s.b[i]), t: m(i => s.t[i]) }; };
function start(p) { const s = { c: p.c.slice(), b: p.b.slice(), t: p.t.slice(), k: [], n: 0, score: 0, eaten: 0, run: 0 }; s.k = trayFor(p, s); s.n = 3; return s; }
const flavor = (p, s, k) => (p.seed + (s.n - 3 + k) * 5 + (s.n / 3 | 0)) % COLORS + 1;
/** Plays a piece for real. Gives the squares that were eaten. */
function lay(p, s, [k, x, y]) {
  const S = SHAPES[s.k[k]], col = flavor(p, s, k), gone = []; S.r.forEach((m, i) => range(S.w).forEach(j => { if (m >> j & 1) s.c[(y + i) * N + x + j] = col; })); s.k[k] = -1;
  const row = range(N).filter(y => range(N).every(x => s.c[y * N + x])), col2 = range(N).filter(x => range(N).every(y => s.c[y * N + x])), n = row.length + col2.length; for (let i = 0; i < N * N; i++) if (row.includes(i / N | 0) || col2.includes(i % N)) gone.push([i, s.c[i], s.b[i]]);
  for (const [i] of gone) if (s.t[i]) s.t[i] = 0; else { s.c[i] = 0; s.b[i] = 0; }
  s.run = n ? s.run + 1 : 0; s.eaten += n; s.score += S.n + (n ? 10 * n * (n + 1) / 2 * Math.min(5, s.run) : 0); if (s.k.every(k => k < 0)) { s.k = trayFor(p, s); s.n += 3; } return gone;
}
const left = s => s.b.filter(b => b).length;
const stuck = (p, s) => { const { g } = masks(p, s); return !s.k.some(k => k >= 0 && fitsAny(g, SHAPES[k])); };
/** Plays like someone who thinks about the pieces they can see. width 1 is hasty, and more is careful. Gives the moves, or null if it got stuck. */
function sit(p, s0, width, most, fog, r) {
  const s = JSON.parse(JSON.stringify(s0)), W = []; while (s.b.some(b => b) && W.length < most) { const L = search(masks(p, s), s.k, width); if (!L.length) return null; const o = fog ? L[Math.min(L.length - 1, int(r, fog))] : L[0]; for (const m of o.way) { W.push(m); lay(p, s, m); if (!s.b.some(b => b)) return W; } } return s.b.some(b => b) ? null : W;
}
/** Knows every piece to come, and keeps many plans going at once. */
function plot(p, s, width, trays) {
  let L = [{ q: masks(p, s), way: [], k: s.k }], n = s.n; for (let d = 0; d < trays; d++) {
    const next = []; for (const o of L) for (const w of search(o.q, o.k, 8)) { const way = [...o.way, ...w.way]; if (!w.q.b.some(m => m)) return way; next.push({ q: w.q, way, v: rate(w.q) }); } if (!next.length) return null; const seen = new Set(), T = trayFor(p, { n }); n += 3;
    L = next.sort((a, b) => b.v - a.v).filter(o => { const k = o.q.g.join() + o.q.t.join(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, width).map(o => ({ ...o, k: T }));
  } return null;
}
async function make(r, level, breathe) {
  const V = LV[level], seed = int(r, 1e9), none = Array(N * N).fill(0); if (V.endless) return { seed, endless: true, c: none, b: none, t: none }; const p = { seed, big: V.big, c: none.slice(), b: none.slice(), t: none.slice() };
  const spots = shuffle(r, range(N * N)); let k = 0; const take = () => spots[k++]; for (let i = 0; i < V.berries; i++) { const c = take(); p.b[c] = 1; p.c[c] = 1 + int(r, COLORS); if (i < V.toffee) p.t[c] = 1; } for (let i = 0; i < V.fill; i++) p.c[take()] = 1 + int(r, COLORS);
  if (range(N).some(y => range(N).every(x => p.c[y * N + x])) || range(N).some(x => range(N).every(y => p.c[y * N + x]))) return null; const s = start(p), T = 24; let won = 0;
  for (let i = 0; i < T; i++) { if (sit(p, s, 1 + i % 4, 75, 1 + i % 3, r)) won++; await breathe(); if (won / T > V.wits[1] || (won + T - i - 1) / T < V.wits[0]) return null; } const way = plot(p, s, 24, 26); return way ? { ...p, way } : null;
}
/* The way to win that's already known, so that one hint follows on from the last. */
let trail = { p: null, at: new Map() }; const keyOf = s => JSON.stringify([s.c, s.t, s.k]);
function follow(p, s, L) { const q = JSON.parse(JSON.stringify(s)); for (const m of L) { trail.at.set(keyOf(q), m); lay(p, q, m); } }
function plan(p, s) {
  if (p.endless) { const L = search(masks(p, s), s.k, 60); if (L.length) return L[0].way[0]; const { g } = masks(p, s), k = s.k.findIndex(k => k >= 0 && fitsAny(g, SHAPES[k])); if (k < 0) return null; const S = SHAPES[s.k[k]]; for (let y = 0; y <= N - S.h; y++) for (let x = 0; x <= N - S.w; x++) if (fitsAt(g, S, x, y)) return [k, x, y]; }
  if (trail.p !== p) { trail = { p, at: new Map() }; follow(p, start(p), p.way); } let m = trail.at.get(keyOf(s)); if (!m) { const w = plot(p, s, 14, 26) || plot(p, s, 40, 26); if (!w) return null; follow(p, s, w); m = w[0]; } return m;
}

/* The fillings: a color, a lighter shine and a darker edge for each, and a small mark so they don't go by color alone. */
const JAM = [['#d63447', '#f27483', '#a11d2f'], ['#4a5fd0', '#8b9bf2', '#2f3f9e'], ['#f0a92b', '#ffd67a', '#b8770e'], ['#3fb68b', '#8be0c0', '#23805e'], ['#7a4a2e', '#b07b56', '#4f2c18'], ['#c65bc0', '#ea9be5', '#8d358a'], ['#fff1d8', '#ffffff', '#d3b98d']];
const berry = (c, x, y, z) => ZOG.sprite(c, 'wfberry', [-.5, -.55, 1, 1.1], x, y, z, k => { k.fillStyle = '#e0263b'; k.beginPath(); k.moveTo(0, .42); k.bezierCurveTo(-.42, .16, -.46, -.26, -.18, -.28); k.quadraticCurveTo(0, -.24, .18, -.28); k.bezierCurveTo(.46, -.26, .42, .16, 0, .42); k.fill(); k.strokeStyle = '#fff'; k.lineWidth = .05; k.stroke(); k.fillStyle = '#ffe08a'; for (const [a, b] of [[-.17, -.08], [.05, -.1], [.2, .02], [-.06, .1], [.09, .2], [-.18, .08]]) { k.beginPath(); k.ellipse(a, b, .025, .042, 0, 0, 7); k.fill(); } k.fillStyle = '#3f9b3a'; k.beginPath(); k.moveTo(-.24, -.3); k.quadraticCurveTo(-.08, -.2, 0, -.18); k.quadraticCurveTo(.08, -.2, .24, -.3); k.quadraticCurveTo(.1, -.36, .05, -.35); k.lineTo(.03, -.48); k.lineTo(-.04, -.48); k.lineTo(-.05, -.35); k.quadraticCurveTo(-.1, -.36, -.24, -.3); k.fill(); });
const blob = (c, col, x, y, z = 1) => ZOG.sprite(c, 'wfjam' + col, [0, 0, 1, 1], x, y, z, k => { const [a, b, e] = JAM[col - 1], box = (i, r) => { k.beginPath(); k.roundRect(i, i, 1 - 2 * i, 1 - 2 * i, r); k.fill(); }; k.fillStyle = e; box(.04, .22); k.fillStyle = a; box(.08, .19); k.fillStyle = b; k.beginPath(); k.ellipse(.33, .27, .15, .075, -.5, 0, 7); k.fill(); k.beginPath(); k.arc(.55, .2, .035, 0, 7); k.fill(); k.save(); k.globalAlpha = .5; k.translate(.56, .58); k.scale(.36, .36); k.fillStyle = e; k.fill(new Path2D(ZOG.MARKS[col - 1])); k.restore(); });
const TOFFEE = (c, x, y, z = 1) => ZOG.sprite(c, 'wftoffee', [0, 0, 1, 1], x, y, z, k => { k.strokeStyle = '#ffce6b'; k.lineWidth = .1; k.beginPath(); k.roundRect(.1, .1, .8, .8, .2); k.stroke(); k.strokeStyle = '#8f5a14'; k.lineWidth = .035; k.beginPath(); k.roundRect(.04, .04, .92, .92, .23); k.stroke(); k.beginPath(); k.roundRect(.16, .16, .68, .68, .15); k.stroke(); });

ZOG.add({
  id: 'wafflock', name: 'Wafflock', kind: 'Block fitting', unit: 'waffle',
  goal: 'A giant waffle, and all the fillings in funny shapes. Fill a whole row or column and somebody eats it. Get every strawberry eaten!',
  theme: { bg: '#fff3dc', rise: '#ffe0a8', line: '#dba650', text: '#43260f', dim: '#75502b', hot: '#c8243b', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#ffd9e0"/><rect x="14" y="5" width="92" height="92" rx="14" fill="#c98635"/><rect x="18" y="9" width="84" height="84" rx="10" fill="#eab15c"/>${range(20).map(i => `<rect x="${22 + i % 5 * 15.6}" y="${13 + (i / 5 | 0) * 15.6}" width="13" height="13" rx="3" fill="${{ 1: '#4a5fd0', 2: '#4a5fd0', 7: '#4a5fd0', 10: '#d63447', 11: '#d63447', 12: '#d63447', 13: '#f0a92b', 14: '#f0a92b', 15: '#3fb68b' }[i] || '#c98635'}"/>`).join('')}<g transform="translate(84 32) scale(27)"><path d="M0 .42C-.42.16-.46-.26-.18-.28Q0-.24.18-.28C.46-.26.42.16 0 .42z" fill="#e0263b" stroke="#fff" stroke-width=".06"/><path d="M-.24-.3Q-.08-.2 0-.18.08-.2.24-.3.1-.36.05-.35L.03-.48H-.04L-.05-.35Q-.1-.36-.24-.3z" fill="#3f9b3a"/><path d="M-.17-.12v.08M.05-.14v.08M.2-.02v.08M-.06.06v.08M.09.16v.08M-.18.04v.08" stroke="#ffe08a" stroke-width=".05" stroke-linecap="round"/></g>`,
  rules: ['Drag a piece onto the waffle. Pieces can\'t be turned. You can also tap a piece and then tap a square.', 'A <b>full row or column</b> gets eaten, and that makes room again.', 'Get every strawberry eaten to finish the waffle.', 'Squares with a toffee rim are chewy, so they take <b>two bites</b>.', 'Three new pieces come once you\'ve used all three.', 'Every waffle can be finished. If nothing fits any more, undo a few and try something else.', 'In Endless there are no strawberries and no undo. Eating several lines at once, or a few turns in a row, scores a lot more.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, best: v.best, noUndo: !!v.endless }])),
  make, start, won: (p, s) => !p.endless && !s.b.some(b => b), extra: (p, s) => `Every strawberry gone, with ${many(s.eaten, 'line')} eaten.`,
  miles: (p, s) => p.endless && [s.score, [100, 250, 500, 800, 1200, 1700, 2300, 3000], n => `at ${n.toLocaleString('en-US')} points`],
  lost: (p, s) => p.endless && stuck(p, s) ? `Nothing fits any more. You scored ${s.score}, with ${many(s.eaten, 'line')} eaten.` : '',
  clock: (p, s) => p.endless ? String(s.score) : null,
  status: (p, s, G) => G && G.say || (p.endless ? s.eaten ? `${many(s.eaten, 'line')} eaten${s.run > 1 ? `, ${s.run} turns in a row` : ''}. Best score: ${G.rec.peak || 0}.` : 'Fill a whole row or column to get it eaten.' : stuck(p, s) ? 'Nothing fits any more. Undo a few and try another way.' : `${left(s) === 1 ? 'One strawberry left!' : `${left(s)} strawberries left.`}${G && G.about ? ' ' + G.about : ''}`),
  keys: 'Keys 1 to 3 pick a piece, the arrow keys move it over the waffle, and Enter puts it down.',
  hint(p, s) { const m = plan(p, s); return m ? { m, text: 'This piece fits well here.', label: 'Put it there', act: s => { lay(p, s, m); } } : { text: stuck(p, s) ? 'Nothing fits any more. Undo a few and try another way.' : 'There doesn\'t seem to be a way to finish from here. Undo a few and try another way.', lost: true }; },
  view(G) {
    const { p, el } = G, W = 10, H = 14.1, Z = 1.18, X0 = (W - N * Z) / 2, Y0 = .28, TY = 10.35, TH = 3.6, small = .66; let held = null, sel = -1, spotAt = null, fresh = false, last = '', crumbs = [], pops = new Map(), raf = 0, shown = [];
    const slot = k => 1.75 + k * 3.25, size = S => Math.min(small, 2.62 / S.w, 3 / S.h), now = () => performance.now();
    const back = ZOG.layer(W, H, c => { const box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }; box(X0 - .2, Y0 - .1, N * Z + .4, N * Z + .42, .6, '#b06d20'); box(X0 - .2, Y0 - .2, N * Z + .4, N * Z + .4, .6, '#eab15c'); box(X0 - .1, Y0 - .12, N * Z + .2, .3, .15, '#f8d28e'); for (let i = 0; i < N * N; i++) { const x = X0 + i % N * Z, y = Y0 + (i / N | 0) * Z; box(x + .05, y + .05, Z - .1, Z - .1, .2, '#a9661c'); box(x + .05, y + .12, Z - .1, Z - .17, .18, '#cf8f3e'); } for (let k = 0; k < 3; k++) { box(slot(k) - 1.55, TY + .08, 3.1, TH, .5, '#e3b7a0'); box(slot(k) - 1.55, TY, 3.1, TH, .5, '#fffdf8'); c.strokeStyle = '#f2c6ad'; c.lineWidth = .06; c.beginPath(); c.roundRect(slot(k) - 1.4, TY + .15, 2.8, TH - .3, .4); c.stroke(); } });
    const piece = (c, S, col, x, y, z, a = 1) => { c.globalAlpha = a; S.r.forEach((m, i) => { for (let j = 0; j < S.w; j++) if (m >> j & 1) blob(c, col, x + j * z, y + i * z, z); }); c.globalAlpha = 1; };
    /** Where the piece in hand would land: [x, y], or null if it doesn't fit there. */
    const under = () => { if (!held) return null; const S = SHAPES[G.s.k[held.k]], x = Math.round((held.x - X0) / Z), y = Math.round((held.y - Y0) / Z), { g } = masks(p, G.s); let best = null, d0 = .9; for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) { if (a < 0 || b < 0 || a > N - S.w || b > N - S.h || !fitsAt(g, S, a, b)) continue; const d = Math.hypot(held.x - X0 - a * Z, held.y - Y0 - b * Z) / Z; if (d < d0) { d0 = d; best = [a, b]; } } return best; };
    const paint = ZOG.sketch(G, W, H, c => {
      c.clearRect(0, 0, W, H); back(c); const s = G.s, t = now(), h = G.hint && G.hint.m, mine = spotAt && sel >= 0 ? SHAPES[s.k[sel]] : null, ok = mine && fitsAt(masks(p, s).g, mine, ...spotAt), spot = under() || (ok ? spotAt : null); let glow = null;
      if (spot || h) { const [k, x, y] = spot ? [held ? held.k : sel, ...spot] : h, S = SHAPES[s.k[k]], g = masks(p, s).g; S.r.forEach((m, i) => { g[y + i] |= m << x; }); const C = cols(g); glow = i => g[i / N | 0] === FULL || C >> i % N & 1; if (h && !spot) { c.fillStyle = '#ffffff'; } S.r.forEach((m, i) => { for (let j = 0; j < S.w; j++) if (m >> j & 1) blobGhost(c, flavor(p, s, k), X0 + (x + j) * Z, Y0 + (y + i) * Z); }); }
      for (let i = 0; i < N * N; i++) if (s.c[i]) { const x = X0 + i % N * Z, y = Y0 + (i / N | 0) * Z, q = pops.get(i), u = q ? Math.min(1, (t - q) / 170) : 1, z = Z * (.7 + .3 * u); blob(c, s.c[i], x + (Z - z) / 2, y + (Z - z) / 2, z); if (s.t[i]) TOFFEE(c, x, y, Z); if (s.b[i]) berry(c, x + Z / 2, y + Z / 2 + .02, Z * .84); }
      if (glow) { c.fillStyle = 'rgba(255,255,255,.42)'; for (let i = 0; i < N * N; i++) if (glow(i)) { c.beginPath(); c.roundRect(X0 + i % N * Z + .04, Y0 + (i / N | 0) * Z + .04, Z - .08, Z - .08, .2); c.fill(); } }
      if (mine) { if (!ok) piece(c, mine, flavor(p, s, sel), X0 + spotAt[0] * Z, Y0 + spotAt[1] * Z, Z, .5); const w = Z * .97; c.strokeStyle = ok ? '#43260f' : '#c8243b'; c.lineWidth = .1; mine.r.forEach((m, i) => { for (let j = 0; j < mine.w; j++) if (m >> j & 1) { c.beginPath(); c.roundRect(X0 + (spotAt[0] + j) * Z + .05, Y0 + (spotAt[1] + i) * Z + .05, w - .06, w - .06, .2); c.stroke(); } }); }
      const { g } = masks(p, s); s.k.forEach((id, k) => { if (id < 0 || held && held.k === k) return; const S = SHAPES[id], z = size(S), x = slot(k) - S.w * z / 2, y = TY + TH / 2 - S.h * z / 2; if (sel === k || h && h[0] === k) { c.strokeStyle = '#c8243b'; c.lineWidth = .13; c.beginPath(); c.roundRect(slot(k) - 1.5, TY + .05, 3, TH - .1, .45); c.stroke(); } piece(c, S, flavor(p, s, k), x, y, z, fitsAny(g, S) ? 1 : .3); });
      crumbs = crumbs.filter(q => t - q.t < 620); for (const q of crumbs) { const u = Math.max(0, (t - q.t) / 620); if (t < q.t) { blob(c, q.col, q.x - Z / 2, q.y - Z / 2, Z); continue; } const z = Z * (1 - u); c.globalAlpha = 1 - u * u; if (q.b) berry(c, q.x, q.y - u * 1.6, Z * (.84 + u * .5)); else blob(c, q.col, q.x - z / 2 + q.vx * u, q.y - z / 2 + q.vy * u + u * u * 1.4, z); c.globalAlpha = 1; }
      if (held) piece(c, SHAPES[s.k[held.k]], flavor(p, s, held.k), held.x, held.y, Z * .97); for (const q of shown) { const u = (t - q.t) / 1100; if (u < 1) ZOG.caption(c, q.text, W / 2, Y0 + 4.6 - u * 1.2, 1.15, '#fff', '#8d1d30'); } shown = shown.filter(q => t - q.t < 1100);
    });
    const blobGhost = (c, col, x, y) => { c.globalAlpha = .5; blob(c, col, x, y, Z); c.globalAlpha = 1; };
    const run = () => { cancelAnimationFrame(raf); const step = () => { paint(); if (G.alive() && (crumbs.length || shown.length || [...pops.values()].some(t => now() - t < 200))) raf = requestAnimationFrame(step); else pops.clear(); }; step(); };
    function put(m) {
      let gone, before = G.s.score; const S = SHAPES[G.s.k[m[0]]], t = now(); sel = -1; pops = new Map(S.r.flatMap((b, i) => range(S.w).filter(j => b >> j & 1).map(j => [(m[2] + i) * N + m[1] + j, t]))); spotAt = null; fresh = true; G.commit(s => { gone = lay(p, s, m); const free = s.c.filter(v => !v).length; G.about = `That piece used ${many(S.n, 'square')}, and ${many(free, 'square')} ${free === 1 ? 'is' : 'are'} free now.`; if (p.endless) G.rec.peak = Math.max(G.rec.peak || 0, s.score); }); if (!ZOG.still()) gone.forEach(([i, col, b]) => crumbs.push({ x: X0 + (i % N + .5) * Z, y: Y0 + ((i / N | 0) + .5) * Z, col, b: b && !G.s.b[i], t: t + 60 + (i % N + (i / N | 0)) * 14, vx: Math.sin(i * 7) * .8, vy: Math.cos(i * 5) * .5 })); if (gone.length > N + 1 || p.endless && gone.length) shown = [{ text: p.endless ? `+${G.s.score - before}` : ['Two at once!', 'Three at once!', 'What a bite!'][gone.length > 21 ? 2 : gone.length > 16 ? 1 : 0], t }]; run();
    }
    const trayAt = (x, y) => y > TY - .3 ? Math.max(0, Math.min(2, Math.floor((x - .1) / 3.27))) : -1, over = (x, y) => { const S = SHAPES[G.s.k[held.k]]; held.x = x - S.w * Z / 2; held.y = y - S.h * Z - .9; };
    return {
      w: W, h: H, draw() { const k = keyOf(G.s); if (k !== last || G.hint) { last = k; sel = -1; spotAt = null; G.say = ''; if (!fresh && !G.hint) G.about = ''; fresh = false; } held = null; paint(); },
      key(k) {
        const s = G.s, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], S = sel >= 0 && SHAPES[s.k[sel]], keep = () => { const a = sel, b = spotAt; G.draw(); sel = a; spotAt = b; paint(); }; if (k >= '1' && k <= '3') { if (s.k[k - 1] < 0) return true; G.hint = null; G.say = ''; sel = k - 1; const Q = SHAPES[s.k[sel]]; spotAt = spotAt || [3, 3]; spotAt = [Math.min(spotAt[0], N - Q.w), Math.min(spotAt[1], N - Q.h)]; keep(); return true; }
        if (!S || !spotAt) return false; if (d) { spotAt = [Math.max(0, Math.min(N - S.w, spotAt[0] + d[0])), Math.max(0, Math.min(N - S.h, spotAt[1] + d[1]))]; if (G.say) { G.say = ''; keep(); } paint(); return true; } if (k !== 'Enter' && k !== ' ') return false; if (fitsAt(masks(p, s).g, S, ...spotAt)) put([sel, ...spotAt]); else { G.say = 'It doesn\'t fit there.'; keep(); ZOG.shake(el); } return true;
      },
      drag(x, y, x0, y0, first) { spotAt = null; if (first) { const k = trayAt(x0, y0); if (k < 0 || G.s.k[k] < 0) return false; G.hint = null; sel = -1; held = { k, x: 0, y: 0 }; } if (!held) return false; over(x, y); paint(); return true; },
      drop(x, y) { if (!held) return; over(x, y); const at = under(), k = held.k; held = null; if (at) put([k, ...at]); else paint(); },
      tap(x, y) {
        spotAt = null; const k = trayAt(x, y); if (k >= 0) { if (G.s.k[k] >= 0) { if (!G.hint || !G.hint.m || G.hint.m[0] !== k) G.hint = null; sel = sel === k ? -1 : k; G.say = sel < 0 ? '' : 'Now tap a square on the waffle.'; const keep = sel; G.draw(); sel = keep; paint(); } return; } if (sel < 0) return;
        const S = SHAPES[G.s.k[sel]]; held = { k: sel, x: x - S.w * Z / 2, y: y - S.h * Z / 2 }; const at = under(); held = null; if (at) put([sel, ...at]); else { G.say = 'It doesn\'t fit there.'; G.draw(); ZOG.shake(el); }
      }
    };
  }
});
ZOG.get('wafflock').parts = { SHAPES, masks, search, press, rate, lay, sit, plot, plan, stuck, trayFor, LV };
}
