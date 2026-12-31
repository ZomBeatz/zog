/* Baarricade: sheep are after your vegetable garden, and a sheep without wool goes home. Three ways to play:
   the trail (they follow a path, and you put barber gadgets next to it), the maze (an open field, where what you put down is the maze), and the raid (you're the sheep).
   The field is 9 cells wide and 11 long, with the gate at the top and the garden below. A phone on its side shows it lying down. Everything runs sixty steps a second and knows nothing about the screen. */
'use strict';
(() => {
const { range, many, live, sketch, layer, sprite, caption, oval, svg } = ZOG, X = 9, Y = 11, TAU = Math.PI * 2, near = (v, a, b) => Math.max(a, Math.min(b, v)), at = (x, y) => y * X + x, AROUND = [[0, 1], [1, 0], [-1, 0], [0, -1]];
/* Wool = how much has to come off. pay = the wool you get for all of it, and what one costs when you're the sheep. eats = cabbages. armor = taken off every snip. float = it goes straight over everything. */
const SHEEP = {
  lamb: { name: 'Lamb', wool: 9, v: 1.35, pay: 1, eats: 1, r: .26, gap: 26, cost: 3, info: 'Small and cheap' },
  ewe: { name: 'Sheep', wool: 24, v: 1, pay: 2, eats: 1, r: .34, gap: 46, cost: 6, info: 'An ordinary sheep' },
  goat: { name: 'Goat', wool: 17, v: 2.1, pay: 2, eats: 1, r: .32, gap: 34, cost: 7, info: 'Very fast' },
  ram: { name: 'Ram', wool: 46, v: .85, pay: 4, eats: 1, r: .4, gap: 64, cost: 12, armor: 3, info: 'Thick wool. Small snips hardly do anything' },
  puff: { name: 'Puff', wool: 30, v: .8, pay: 3, eats: 1, r: .36, gap: 54, cost: 11, float: true, info: 'So light that it floats straight over everything. Soap and combs can\'t reach it' },
  bulky: { name: 'Bulky', wool: 170, v: .58, pay: 10, eats: 3, r: .52, gap: 120, cost: 34, info: 'A mountain of wool. Eats three cabbages' },
  queen: { name: 'Baarbara', wool: 900, v: .4, pay: 40, eats: 6, r: .72, gap: 240, cost: 0, info: 'The queen of the flock. Eats six cabbages' }
};
/* The gadgets. snip = wool taken each time, every = steps between, reach in cells. */
const TOOLS = {
  clip: { name: 'Clippers', cost: 12, snip: 4, every: 30, reach: 1.9, info: 'Quick little snips' },
  soap: { name: 'Soap', cost: 16, snip: 2, every: 76, reach: 2, wide: .95, slow: 110, ground: true, info: 'Slippery: slows a whole bunch down' },
  comb: { name: 'Comb', cost: 24, snip: 6, every: 36, reach: 1.5, all: true, ground: true, info: 'Spins, and gets everybody close by' },
  shears: { name: 'Shears', cost: 36, snip: 26, every: 146, reach: 3.3, info: 'One big snip from far away. Good against thick wool' },
  dryer: { name: 'Dryer', cost: 26, snip: 0, every: 200, reach: 1.9, wide: .9, stop: 62, info: 'Warm air: they stop to enjoy it for a second' },
  mirror: { name: 'Mirror', cost: 28, snip: 0, every: 0, reach: 1.5, info: 'Gadgets next to it work a third faster' },
  hedge: { name: 'Hedge', cost: 4, snip: 0, every: 0, reach: 0, info: 'Only gets in the way, but it\'s cheap' }
}, KEYS = Object.keys(TOOLS), UP = [1, 1.3, 2.2], FORCE = [1, 2.1, 4.4], SLOW = [.55, .45, .35], refund = T => T.fresh ? T.paid : Math.round(T.paid * .7), upCost = T => T.l < 2 && T.k !== 'hedge' ? Math.round(TOOLS[T.k].cost * UP[T.l + 1]) : 0, reachOf = (k, l) => TOOLS[k].reach + (TOOLS[k].reach ? l * .25 : 0);

/* ---------- The gardens ---------- */
/* A path is a list of corners. parts: each piece of path, and which pieces come after it (two when there's a signpost). no = cells with something on them. */
const one = P => [{ P, to: [] }], TRAILS = [
  { parts: one([[2, -1], [2, 2], [6, 2], [6, 5], [2, 5], [2, 8], [6, 8], [6, 11]]), no: [[4, 0], [8, 3], [0, 9]] },
  { parts: one([[7, -1], [7, 1], [1, 1], [1, 4], [7, 4], [7, 7], [1, 7], [1, 9], [4, 9], [4, 11]]), no: [[0, 0], [4, 2], [8, 10], [0, 10]] },
  { parts: one([[4, -1], [4, 7], [1, 7], [1, 3], [7, 3], [7, 9], [4, 9], [4, 11]]), no: [[0, 0], [8, 0], [0, 10], [2, 5], [6, 6]] },
  { parts: one([[1, -1], [1, 4], [4, 4], [4, 1], [7, 1], [7, 7], [2, 7], [2, 9], [5, 9], [5, 11]]), no: [[0, 6], [5, 5], [8, 9], [2, 1]] },
  { parts: [{ P: [[1, -1], [1, 3], [4, 3]], to: [2] }, { P: [[7, -1], [7, 3], [4, 3]], to: [2] }, { P: [[4, 3], [4, 5], [1, 5], [1, 8], [7, 8], [7, 11]], to: [] }], gates: [0, 1], no: [[4, 0], [4, 1], [8, 5], [3, 10], [0, 10]] },
  { parts: one([[4, -1], [4, 3], [2, 3], [2, 7], [6, 7], [6, 11]]), no: [[0, 0], [8, 2], [0, 9], [8, 8], [4, 5]] },
  { parts: [{ P: [[1, -1], [1, 5], [3, 5], [3, 8], [1, 8], [1, 11]], to: [] }, { P: [[7, -1], [7, 3], [5, 3], [5, 7], [7, 7], [7, 11]], to: [] }], gates: [0, 1], no: [[4, 0], [3, 2], [8, 5], [4, 10], [0, 7]] },
  { parts: one([[0, -1], [0, 1], [8, 1], [8, 4], [0, 4], [0, 7], [8, 7], [8, 9], [4, 9], [4, 11]]), no: [[4, 2], [2, 5], [6, 5], [1, 10], [7, 10]] }
], MAZES = [
  { gates: [4], ends: [4], no: [] }, { gates: [1], ends: [7], no: [[4, 3], [2, 6], [6, 8]] }, { gates: [4], ends: [4], no: [[3, 5], [4, 5], [5, 5], [4, 4], [4, 6]] },
  { gates: [1, 7], ends: [4], no: [[4, 2], [4, 3], [0, 7], [8, 7]] }, { gates: [4], ends: [1, 7], no: [[2, 3], [6, 3], [4, 7], [4, 8]] }, { gates: [0, 8], ends: [2, 6], no: [[4, 0], [4, 1], [4, 5], [1, 5], [7, 5]] }
], RAIDS = [
  { parts: TRAILS[0].parts, no: TRAILS[0].no },
  { parts: [{ P: [[4, -1], [4, 2]], to: [1, 2] }, { P: [[4, 2], [1, 2], [1, 6], [4, 6]], to: [3] }, { P: [[4, 2], [7, 2], [7, 6], [4, 6]], to: [3] }, { P: [[4, 6], [4, 11]], to: [] }], no: [[4, 4], [0, 9], [8, 9]] },
  { parts: [{ P: [[1, -1], [1, 3]], to: [1, 2] }, { P: [[1, 3], [6, 3], [6, 6]], to: [4] }, { P: [[1, 3], [1, 8], [3, 8]], to: [3] }, { P: [[3, 8], [3, 11]], to: [] }, { P: [[6, 6], [6, 11]], to: [] }], no: [[4, 0], [8, 1], [3, 5], [8, 8]] },
  { parts: [{ P: [[4, -1], [4, 1]], to: [1, 2] }, { P: [[4, 1], [1, 1], [1, 5]], to: [3, 4] }, { P: [[4, 1], [7, 1], [7, 5], [4, 5]], to: [4] }, { P: [[1, 5], [1, 11]], to: [] }, { P: [[1, 5], [4, 5]], to: [5] }, { P: [[4, 5], [4, 8], [7, 8], [7, 11]], to: [] }], no: [[4, 3], [0, 0], [8, 9], [3, 9]] },
  { parts: TRAILS[2].parts, no: TRAILS[2].no }
];
RAIDS[3].parts[2].to = [5];
/** Lengths and corners of every piece, and how far it still is to the garden from the end of it. sign = which way each signpost points. */
const legs = M => M.legs || (M.legs = M.parts.map(q => { const P = q.P.map(([x, y]) => [x + .5, y + .5]), L = [0]; P.forEach((a, i) => { if (i) L.push(L[i - 1] + Math.abs(a[0] - P[i - 1][0]) + Math.abs(a[1] - P[i - 1][1])); }); return { P, L, n: L[L.length - 1], to: q.to }; }));
const spot = (g, d) => { let i = 1; while (i < g.L.length - 1 && g.L[i] < d) i++; const a = g.P[i - 1], b = g.P[i], f = (d - g.L[i - 1]) / (g.L[i] - g.L[i - 1]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
const rest = (G, i, sign) => { let n = 0, k = i, q = 0; while (G[k].to.length && q++ < 9) { const to = G[k].to; k = to.length > 1 ? to[sign[k] || 0] : to[0]; n += G[k].n; } return n; };
/** The cells a path runs over. */
const trod = M => M.trod || (M.trod = (() => { const S = new Set(); for (const g of legs(M)) for (let d = 0; d <= g.n; d += .5) { const [x, y] = spot(g, d), a = Math.floor(x), b = Math.floor(y); if (b >= 0 && b < Y) S.add(at(a, b)); } return S; })()), solid = M => M.solid || (M.solid = new Set(M.no.map(([x, y]) => at(x, y))));
/** How far every cell of the open field is from the garden with these cells taken (99 = no way). */
const field = (M, taken) => { const D = Array(X * Y).fill(99), Q = []; for (const x of M.ends) { const i = at(x, Y - 1); if (!taken.has(i) && !solid(M).has(i)) { D[i] = 1; Q.push(i); } } for (let q = 0; q < Q.length; q++) { const i = Q[q], x = i % X, y = (i - x) / X; for (const [a, b] of AROUND) { const u = x + a, v = y + b, j = at(u, v); if (u < 0 || v < 0 || u >= X || v >= Y || D[j] < 99 || taken.has(j) || solid(M).has(j)) continue; D[j] = D[i] + 1; Q.push(j); } } return D; };
const taken = s => new Set(s.T.map(t => at(t.x, t.y)));
const mapOf = p => (p.way === 'trail' ? TRAILS : p.way === 'maze' ? MAZES : RAIDS)[p.map];
/** The way from every gate through the open field, for drawing it and for the robots. */
const route = (M, D, x) => { const R = []; let i = at(x, 0), dir = 0; if (D[i] > 98) return R; R.push([x, 0]); while (D[i] > 1) { const a = i % X, b = (i - a) / X; [i, dir] = ahead(D, a, b, dir); R.push([i % X, Math.floor(i / X)]); } return R; };
/** The next cell. Straight on when that's as good as turning. */
function ahead(D, x, y, dir) { let best = 99, b = -1, w = 0; for (const k of [dir, 0, 1, 2, 3]) { const u = x + AROUND[k][0], v = y + AROUND[k][1]; if (u < 0 || v < 0 || u >= X || v >= Y) continue; const j = at(u, v); if (D[j] < best) { best = D[j]; b = j; w = k; } } return [b, w]; }

/* ---------- Waves ---------- */
const dice = n => { let s = (n * 48271 + 11) % 2147483647 || 1; for (let i = 0; i < 3; i++) s = s * 48271 % 2147483647; return () => (s = s * 48271 % 2147483647) / 2147483647; };
const size = i => 96 * (1 + .34 * i + .03 * i * i);
/** Wave i as a list of [kind, how many, which gate, wait before]. It gets bigger every time, and new kinds come in one by one. */
function wave(p, i) {
  const r = dice(p.seed + i * 977), big = size(i), last = !p.endless && i === p.waves - 1, L = []; const n = (k, part) => Math.max(1, Math.round(big * part / SHEEP[k].wool)), can = k => p.kinds.includes(k), gates = p.way === 'maze' ? MAZES[p.map].gates.length : (mapOf(p).gates || [0]).length, add = (k, part, wait = 0) => { if (!can(k)) k = 'ewe'; const c = n(k, part), g = gates > 1 ? Math.floor(r() * gates) : 0; if (gates > 1 && c > 3) { L.push([k, Math.ceil(c / 2), g, wait]); L.push([k, Math.floor(c / 2), 1 - g, 0]); } else L.push([k, c, g, wait]); };
  if (last && can('queen')) { L.push(['queen', 1, Math.floor(r() * gates), 0]); add('ewe', .3, 120); add('goat', .25, 200); return L; }
  const k = i === 0 ? 0 : i === 1 ? 1 : Math.floor(r() * 7); if (k === 0) add('ewe', .9); if (k === 1) add('lamb', .85); if (k === 2) { add('ewe', .5); add('goat', .5, 90); } if (k === 3) { add('ram', .6); add('lamb', .4, 60); } if (k === 4) { add('puff', .55); add('ewe', .45, 40); } if (k === 5) { if (i > 4 && can('bulky')) add('bulky', .7); else add('ram', .7); add('goat', .3, 150); } if (k === 6) { add('lamb', .4); add('ram', .3, 60); add('puff', .3, 60); } return L;
}
/** The wave as a list of [step, kind, gate]. */
const lineup = L => { const Q = [], free = [0, 0, 0]; let t = 0; for (const [k, n, g, wait] of L) { t = Math.max(t + wait, free[g]); for (let i = 0; i < n; i++) Q.push([t + i * SHEEP[k].gap, k, g]); free[g] = t + n * SHEEP[k].gap; } return Q.sort((a, b) => a[0] - b[0]); };

/* ---------- One step ---------- */
const CABBAGES = 10, count = (s, k, n = 1) => { s.c[k] = (s.c[k] || 0) + n; };
const start = p => { const s = { t: 0, wool: p.wool, left: p.left, i: 0, on: 0, q: [], T: [], S: [], fx: [], sign: {}, id: 1, over: 0, c: {} }; if (p.way === 'raid') { s.T = p.T.map(t => ({ ...t, c: 0, a: 0 })); s.on = 1; s.boo = s.next = s.sent = 0; s.line = []; } return s; };
const born = (p, s, k, g = 0) => { const K = SHEEP[k], M = mapOf(p), h = Math.round((k === 'queen' ? size(s.i) * 1.15 : K.wool) * p.hard * (p.way === 'raid' ? 1 : 1 + .07 * s.i) * 10) / 10, q = { id: s.id++, k, h, m: h, slow: 0, stop: 0, im: 0, hit: 0 }; if (p.way === 'maze') { const x = M.gates[g]; q.x = x + .5; q.y = -.5; q.n = at(x, 0); q.dir = 0; if (K.float) { const D = M.ends.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a); q.fx = D + .5; } } else { q.g = (M.gates || [0])[g]; q.d = 0; [q.x, q.y] = legs(M)[q.g].P[0]; if (K.float) { const G = legs(M); let e = q.g, z = 0; while (G[e].to.length && z++ < 9) e = G[e].to[0]; q.fx = G[e].P[G[e].P.length - 1][0]; } } q.rem = 99; s.S.push(q); return q; };
/** Start the next wave. Doing it while sheep are still around earns a little extra. */
function call(p, s) { if (s.over || s.q.length || !p.endless && s.i >= p.waves || p.way === 'raid') return; if (s.S.length) { s.wool += early(p, s); } const Q = lineup(wave(p, s.i)); s.q = Q.map(([t, k, g]) => [t + s.t, k, g]); s.i++; s.on = 1; for (const t of s.T) t.fresh = false; count(s, 'call'); }
const early = (p, s) => s.S.length && s.i ? 3 + Math.floor(s.i / 2) : 0, bonus = i => 9 + i * 2;
/** Whether something can stand there, and if not, why. */
function may(p, s, k, x, y) {
  const M = mapOf(p), i = at(x, y); if (x < 0 || y < 0 || x >= X || y >= Y) return 'off'; if (s.T.some(t => t.x === x && t.y === y)) return 'taken'; if (solid(M).has(i)) return 'Something is already growing there.'; if (p.way !== 'maze') return trod(M).has(i) ? 'That\'s the path. Put it next to it.' : '';
  if (s.S.some(q => !SHEEP[q.k].float && (q.n === i || Math.abs(q.x - x - .5) < .75 && Math.abs(q.y - y - .5) < .75))) return 'A sheep is in the way.'; const N = taken(s); N.add(i); const D = field(M, N); if (M.gates.some(g => D[at(g, 0)] > 98) || s.S.some(q => !SHEEP[q.k].float && q.n >= 0 && D[q.n] > 98)) return 'The sheep need a way through.'; return '';
}
function put(p, s, k, x, y) { const c = TOOLS[k].cost; if (s.wool < c || may(p, s, k, x, y)) return false; s.wool -= c; s.T.push({ k, x, y, l: 0, c: 0, a: 0, paid: c, fresh: !s.on }); s.D = null; count(s, 'put'); return true; }
function raise(p, s, i) { const T = s.T[i], c = upCost(T); if (!c || s.wool < c) return false; s.wool -= c; T.paid += c; T.l++; count(s, 'up'); return true; }
function sell(p, s, i) { const T = s.T[i]; s.wool += refund(T); s.T.splice(i, 1); s.D = null; count(s, 'sell'); }
/** The raid: send one sheep, or shout so that every gadget stops for a while. */
const LINE = 9; function send(p, s, k) { const c = SHEEP[k].cost; if (s.over || s.wool < c || s.line.length >= LINE) return false; s.wool -= c; s.line.push(k); s.sent++; count(s, 'send'); return true; }
const SHOUT = 60 * 22, HUSH = 60 * 3; function shout(p, s) { if (s.over || s.t < s.boo) return false; s.boo = s.t + SHOUT; s.dumb = s.t + HUSH; count(s, 'shout'); return true; }
function tick(p, s) {
  s.t++; const M = mapOf(p), raid = p.way === 'raid'; if (s.over) { s.over++; return; } if (p.way === 'maze' && !s.D) s.D = field(M, taken(s)); while (s.q.length && s.q[0][0] <= s.t) { const [, k, g] = s.q.shift(); born(p, s, k, g); } if (raid && s.line.length && s.t >= s.next) { const k = s.line.shift(); born(p, s, k); s.next = s.t + Math.round(SHEEP[k].gap * .75); }
  for (const q of s.S) { // walking
    const K = SHEEP[q.k]; let v = K.v / 60; if (q.stop) { q.stop--; v = 0; } if (q.im) q.im--; if (q.slow) { q.slow--; v *= q.sl; } if (q.hit) q.hit--; const [ox, oy] = [q.x, q.y];
    if (K.float) { const Z = Y + .4, d = Math.hypot(q.fx - q.x, Z - q.y) || 1; q.x += (q.fx - q.x) / d * v; q.y += (Z - q.y) / d * v; q.rem = d; if (q.y > Y + .1) q.in = 1; }
    else if (p.way === 'maze') { while (v > 0) { const tx = q.n < 0 ? q.x : q.n % X + .5, ty = q.n < 0 ? Y + .6 : Math.floor(q.n / X) + .5, d = Math.abs(tx - q.x) + Math.abs(ty - q.y); if (d > v) { q.x += Math.sign(tx - q.x) * Math.min(v, Math.abs(tx - q.x)); q.y += Math.sign(ty - q.y) * Math.min(v, Math.abs(ty - q.y)); q.rem = (q.n < 0 ? 0 : s.D[q.n]) + d; break; } v -= d; q.x = tx; q.y = ty; if (q.n < 0) { q.in = 1; break; } const x = q.n % X, y = Math.floor(q.n / X); if (s.D[q.n] <= 1) q.n = -1; else [q.n, q.dir] = ahead(s.D, x, y, q.dir); } }
    else { const G = legs(M); q.d += v; while (q.d >= G[q.g].n) { const to = G[q.g].to; if (!to.length) { q.in = 1; break; } q.d -= G[q.g].n; q.g = to.length > 1 ? to[s.sign[q.g] || 0] : to[0]; } if (!q.in) { [q.x, q.y] = spot(G[q.g], q.d); q.rem = G[q.g].n - q.d + rest(G, q.g, s.sign); } }
    if (Math.abs(q.x - ox) > .001) q.f = q.x < ox ? -1 : 1; if (Math.abs(q.y - oy) > .001) q.e = q.y < oy ? -1 : 1; if (q.in && !q.gone) { q.gone = 1; const n = Math.min(s.left, K.eats); s.left -= n; count(s, 'eat', n); s.fx.push({ k: 'eat', x: q.x, a: 0, n, z: q.k }); if (raid) s.wool += 2 * n; }
  }
  const quiet = s.dumb && s.t < s.dumb; if (!quiet) for (const T of s.T) { // snipping
    const H = TOOLS[T.k]; if (!H.every) continue; if (T.c > 0) { T.c -= 1 + (T.b === undefined ? T.b = boost(s, T) : T.b); continue; } const R = reachOf(T.k, T.l), tx = T.x + .5, ty = T.y + .5, sees = q => !q.gone && q.y > -.4 && !(H.ground && SHEEP[q.k].float) && (q.x - tx) ** 2 + (q.y - ty) ** 2 < R * R; let q = null; for (const o of s.S) if (sees(o) && (!q || o.rem < q.rem) && !(H.stop && o.im) && !(H.slow && o.slow > 40 && q)) q = o; if (!q) continue; T.c += H.every; T.a = Math.atan2(q.y - ty, q.x - tx); T.at = s.t; const F = FORCE[T.l], A = H.all ? s.S.filter(sees) : H.wide ? s.S.filter(o => !o.gone && !(H.ground && SHEEP[o.k].float) && (o.x - q.x) ** 2 + (o.y - q.y) ** 2 < H.wide * H.wide) : [q]; T.tx = q.x; T.ty = q.y;
    for (const o of A) { if (H.slow) { o.slow = H.slow; o.sl = SLOW[T.l]; } if (H.stop && !o.im) { o.stop = H.stop + T.l * 22; o.im = 170 + T.l * 22; } if (H.snip) { o.h -= Math.max(1, H.snip * F - (SHEEP[o.k].armor || 0)); o.hit = 8; } } count(s, T.k);
  }
  for (const q of s.S) if (q.h <= 0 && !q.gone) { q.gone = 2; if (!raid) s.wool += SHEEP[q.k].pay; s.fx.push({ k: 'bare', x: q.x, y: q.y, a: 0, r: SHEEP[q.k].r, n: raid ? 0 : SHEEP[q.k].pay, f: q.f, e: q.e }); count(s, 'bare'); } if (s.S.some(q => q.gone)) s.S = s.S.filter(q => !q.gone); for (const f of s.fx) f.a++; s.fx = s.fx.filter(f => f.a < 70);
  if (raid) { if (s.left <= 0) s.over = 1; else if (!s.S.length && !s.line.length && s.wool < Math.min(...p.kinds.map(k => SHEEP[k].cost))) s.over = 1; return; }
  if (s.left <= 0) { s.over = 1; return; } if (s.on && !s.q.length && !s.S.length) { s.on = 0; s.wool += bonus(s.i); count(s, 'clear'); if (!p.endless && s.i >= p.waves) s.over = 1; }
}
/** Mirrors next to a gadget: each makes it a third faster, up to two of them. */
const boost = (s, T) => T.k === 'mirror' ? 0 : Math.min(2, s.T.filter(m => m.k === 'mirror' && Math.hypot(m.x - T.x, m.y - T.y) < reachOf('mirror', m.l)).length) * .34;

/* ---------- Pictures ---------- */
const INK = '#2b2333', DT = 1 / 60, round = (c, col, x, y, a, b = a, turn = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, TAU); c.fill(); }, box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const line = (c, col, wide, P) => { c.strokeStyle = col; c.lineWidth = wide; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const WOOL = { lamb: ['#fffdf6', '#e6dcc9'], ewe: ['#fbf3e2', '#d8caae'], goat: ['#d59a5e', '#a06a38'], ram: ['#b7bccd', '#868ca4'], puff: ['#e4f3ff', '#a9cfee'], bulky: ['#7d5745', '#523527'], queen: ['#f9cfe2', '#dc92b8'] };
/** A sheep from the side, looking right, with its feet at 0 0. full = how much wool it still has, from 3 to 0. leg = which legs are up. */
function flock(k, kind, full, leg) {
  const [A, B] = WOOL[kind], dark = kind === 'goat' ? '#7d4f2b' : kind === 'bulky' ? '#2a1d1a' : kind === 'puff' ? '#5a7796' : '#3b3145', g = [0, .62, .82, 1][full], young = kind === 'lamb' ? 1.18 : 1;
  for (const [x, up] of [[-.27, leg], [-.1, -leg], [.14, leg], [.3, -leg]]) line(k, dark, .1, [[x, -.32], [x + up * .07, up > 0 ? -.09 : -.04]]);
  round(k, '#f3b9aa', 0, -.5, .43, .27); if (!full) { box(k, '#fff', -.4, -.62, .34, .36, .1); for (const [x, y] of [[-.3, -.52], [-.16, -.52], [-.23, -.38]]) round(k, '#e2574c', x, y, .045); }
  else { const P = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; P.push([Math.cos(a) * .4 * g, -.54 + Math.sin(a) * .25 * g]); } for (const [x, y] of P) round(k, B, x, y + .035, .19 * g); round(k, B, 0, -.5, .42 * g, .28 * g); for (const [x, y] of P) round(k, A, x - .01, y - .02, .17 * g); round(k, A, 0, -.56, .42 * g, .27 * g); k.strokeStyle = B; k.lineWidth = .035; for (const [x, y] of [[-.2, -.6], [.06, -.66], [-.05, -.45], [.2, -.5]]) { k.beginPath(); k.arc(x * g, -.54 + (y + .54) * g, .075, .3, Math.PI - .1); k.stroke(); } }
  k.save(); k.translate(.45, -.74); k.scale(young, young); if (kind === 'goat') { line(k, '#efe0bd', .07, [[-.02, -.12], [-.14, -.34]]); line(k, dark, .06, [[.12, .14], [.1, .3]]); } round(k, dark, -.13, .01, .12, .06, .5); round(k, '#d98f8f', -.13, .015, .07, .03, .5); round(k, dark, .04, .02, .19, .16, .2); if (full && kind !== 'goat') for (const [x, y] of [[-.06, -.11], [.03, -.15], [.12, -.1]]) round(k, A, x, y, .075);
  if (kind === 'ram') { k.strokeStyle = '#e9cf9a'; k.lineWidth = .1; k.beginPath(); k.arc(-.07, .02, .14, -1.9, 2.6); k.stroke(); k.strokeStyle = '#b8955a'; k.lineWidth = .025; for (const a of [-1.2, -.3, .7, 1.7]) line(k, '#b8955a', .025, [[-.07 + Math.cos(a) * .1, .02 + Math.sin(a) * .1], [-.07 + Math.cos(a) * .19, .02 + Math.sin(a) * .19]]); }
  if (kind === 'puff') { k.strokeStyle = '#fff'; k.lineWidth = .03; k.beginPath(); k.arc(.1, .01, .05, .2, Math.PI - .2); k.stroke(); } else { round(k, '#fff', .1, -.01, .055); round(k, '#15151d', .115, 0, .03); }
  if (kind === 'queen') { k.fillStyle = '#ffcf40'; k.strokeStyle = '#a86f00'; k.lineWidth = .025; k.beginPath(); k.moveTo(-.12, -.14); k.lineTo(-.16, -.38); k.lineTo(-.05, -.27); k.lineTo(.03, -.42); k.lineTo(.11, -.27); k.lineTo(.22, -.38); k.lineTo(.18, -.14); k.closePath(); k.fill(); k.stroke(); round(k, '#e2574c', .03, -.21, .035); } if (!full) round(k, '#ff9d8a', .06, .07, .05, .03); k.restore();
}
const sheep = (c, kind, x, y, z, full = 3, leg = 0, flip = false, turn = 0) => sprite(c, `baa${kind}${full}${leg}`, [-.75, -1.3, 1.55, 1.36], x, y, z, k => flock(k, kind, full, leg), flip, turn);
const RIM = [['#c99a5e', '#8a6134'], ['#c4ccd8', '#7d8899'], ['#ffd257', '#b07a00']];
/** A gadget, with the middle of its square at 0 0. The ones that aim look right. */
const GADGET = {
  clip(k) { box(k, '#21507f', -.33, -.13, .46, .28, .1); box(k, '#3f8fd8', -.33, -.16, .46, .27, .1); box(k, '#e8edf4', .1, -.15, .13, .27, .03); for (let i = 0; i < 5; i++) line(k, '#8b96a8', .025, [[.22, -.125 + i * .055], [.31, -.125 + i * .055]]); round(k, '#ffcf40', -.2, -.03, .05); },
  soap(k) { round(k, '#1f6f86', 0, .02, .31); round(k, '#39b3cc', 0, -.01, .29); round(k, '#c9f1fa', 0, -.01, .235); for (const [x, y, r] of [[-.09, -.06, .11], [.08, -.09, .09], [.1, .06, .1], [-.05, .09, .08]]) { round(k, '#fff', x, y, r); round(k, '#a7dfee', x + r * .2, y + r * .25, r * .55); round(k, '#fff', x - r * .1, y - r * .1, r * .6); } },
  comb(k) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(k, i % 2 ? '#7a45b8' : '#a26be0', .055, [[Math.cos(a) * .12, Math.sin(a) * .12], [Math.cos(a + .25) * .36, Math.sin(a + .25) * .36]]); } round(k, '#59309a', 0, 0, .17); round(k, '#c9a3f2', 0, -.01, .11); },
  shears(k, open) { for (const s of [-1, 1]) { k.save(); k.rotate(s * (open ? .32 : .08)); k.fillStyle = s > 0 ? '#dfe6ef' : '#b6c1d0'; k.beginPath(); k.moveTo(-.02, -.05); k.lineTo(.4, -s * .01); k.lineTo(-.02, .05); k.fill(); k.strokeStyle = '#d8433b'; k.lineWidth = .06; k.beginPath(); k.ellipse(-.22, s * .09, .1, .075, 0, 0, TAU); k.stroke(); k.restore(); } round(k, '#5a6577', 0, 0, .045); },
  dryer(k) { box(k, '#9b2f5f', -.18, .02, .13, .32, .05); round(k, '#c93f7c', -.1, -.03, .2); round(k, '#f06ea4', -.1, -.06, .18); box(k, '#f06ea4', -.05, -.17, .27, .22, .03); box(k, '#5a2440', .19, -.18, .08, .24, .02); round(k, '#5a2440', -.12, -.06, .08); for (const y of [-.09, -.06, -.03]) line(k, '#f9b7d2', .015, [[-.17, y], [-.07, y]]); },
  mirror(k) { line(k, '#8a5f1c', .07, [[-.2, .33], [0, .18], [.2, .33]]); round(k, '#b07a1c', 0, -.05, .25, .31); round(k, '#ffd257', 0, -.07, .24, .3); round(k, '#8fd0ea', 0, -.07, .18, .24); k.fillStyle = 'rgba(255,255,255,.75)'; k.beginPath(); k.moveTo(-.12, .02); k.lineTo(.04, -.26); k.lineTo(.1, -.22); k.lineTo(-.07, .09); k.fill(); round(k, '#e2574c', 0, -.37, .045); },
  hedge(k) { round(k, 'rgba(30,60,20,.35)', 0, .3, .42, .14); for (const [x, y, r] of [[-.22, .1, .24], [.22, .1, .24], [0, .14, .26], [-.2, -.14, .24], [.2, -.14, .24], [0, -.2, .24]]) round(k, '#2f7a3a', x, y + .03, r); for (const [x, y, r] of [[-.22, .05, .2], [.22, .04, .2], [0, .08, .2], [-.19, -.18, .2], [.19, -.18, .2], [0, -.24, .2]]) round(k, '#4aa352', x, y, r); for (const [x, y] of [[-.2, -.12], [.16, -.24], [.22, .06], [-.06, .12]]) { round(k, '#ffe1ee', x, y, .055); round(k, '#f0a43a', x, y, .022); } }
};
const AIMS = new Set(['clip', 'shears', 'dryer']);
/** o = { l: how good it is, a: where it looks, open: scissors that are open, spin } */
function gadget(c, k, x, y, z = 1, o = {}) {
  const l = o.l || 0; if (k !== 'hedge') sprite(c, 'baabase' + l, [-.5, -.5, 1, 1.05], x, y, z, q => { round(q, 'rgba(30,50,20,.3)', 0, .1, .45, .42); round(q, RIM[l][1], 0, .04, .43); round(q, RIM[l][0], 0, 0, .42); round(q, 'rgba(255,255,255,.28)', 0, 0, .34); });
  sprite(c, 'baag' + k + (o.open ? 1 : 0), [-.5, -.5, 1, 1], x, y, z * (l ? 1.06 : 1), q => GADGET[k](q, o.open), AIMS.has(k) && Math.cos(o.a || 0) < 0 && !(o.v), AIMS.has(k) ? Math.cos(o.a || 0) < 0 ? (o.a || 0) - Math.PI : o.a || 0 : o.spin || 0);
  for (let i = 0; i < l; i++) sprite(c, 'baastar', [-.12, -.12, .24, .24], x + (i - (l - 1) / 2) * .2 * z, y + .39 * z, z, q => { q.fillStyle = '#fff3b0'; q.strokeStyle = '#7a5200'; q.lineWidth = .025; q.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, e = j % 2 ? .045 : .1; q.lineTo(Math.cos(a) * e, Math.sin(a) * e); } q.closePath(); q.fill(); q.stroke(); });
}
const cabbage = (c, x, y, z) => sprite(c, 'baacab', [-.5, -.5, 1, 1], x, y, z, k => { round(k, 'rgba(50,25,10,.35)', 0, .2, .42, .22); for (const [a, col] of [[0, '#4f9a3f'], [1.25, '#5cab49'], [2.5, '#4f9a3f'], [3.75, '#5cab49'], [5, '#569f45']]) round(k, col, Math.cos(a) * .2, Math.sin(a) * .16, .26, .22, a); round(k, '#8fd46b', 0, -.02, .25, .23); round(k, '#b7e892', -.03, -.05, .17, .15); k.strokeStyle = '#5fa84a'; k.lineWidth = .03; k.beginPath(); k.arc(.02, .02, .14, 3.4, 5.6); k.stroke(); k.beginPath(); k.arc(-.02, .05, .19, 3.8, 5.2); k.stroke(); });
/** What grows or lies in the squares where nothing fits. */
const THINGS = [k => { round(k, 'rgba(30,60,20,.3)', 0, .2, .42, .16); round(k, '#8d93a3', -.08, .04, .3, .24); round(k, '#a9afbe', -.12, -.03, .22, .16); round(k, '#7c8292', .2, .13, .16, .13); }, k => { round(k, 'rgba(30,60,20,.3)', 0, .22, .4, .14); box(k, '#8a5f38', -.28, -.1, .56, .32, .1); round(k, '#d9b07a', 0, -.1, .29, .17); for (const r of [.19, .1]) { k.strokeStyle = '#a97d49'; k.lineWidth = .025; k.beginPath(); k.ellipse(0, -.1, r, r * .58, 0, 0, TAU); k.stroke(); } }, k => { round(k, '#5a9a48', 0, .02, .46, .38); round(k, '#4fb0d8', 0, .02, .4, .32); round(k, '#7fd0ee', -.08, -.05, .22, .13); round(k, '#3f9a48', .14, .1, .13, .09); round(k, '#ffb3cf', .16, .06, .05); }, k => { for (const [x, y, z] of [[-.16, .1, 1], [.17, .16, .8], [.06, -.12, .7]]) { box(k, '#fff3df', x - .05 * z, y - .02, .1 * z, .2 * z, .04); k.fillStyle = '#e2574c'; k.beginPath(); k.arc(x, y, .16 * z, Math.PI, TAU); k.closePath(); k.fill(); round(k, '#fff', x - .06 * z, y - .07 * z, .03 * z); round(k, '#fff', x + .05 * z, y - .1 * z, .025 * z); } }];

const names = L => { const n = {}; for (const [k, c] of L) n[k] = (n[k] || 0) + c; return Object.entries(n).map(([k, c]) => k === 'queen' ? c > 1 ? `${c} queens` : 'the queen herself' : `${c} ${plural(k, c)}`); }, plural = (k, n) => { const t = SHEEP[k].name.toLowerCase(); return n === 1 || k === 'ewe' ? t : k === 'bulky' ? 'bulkies' : t + 's'; }, and = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`;
let fast = 1; // how quickly it goes, for as long as the page is open
function view(G) {
  const { p, el, pad } = G, raid = p.way === 'raid', M = mapOf(p), kit = raid ? p.kinds : p.tools; pad.innerHTML = '<div class="baabar"></div><div class="baashop"></div>'; const [bar, shop] = pad.children; bar.innerHTML = shop.innerHTML = '<button class="key">0</button>'; // first, because the board gets what's left
  const q0 = el.parentNode, k0 = q0 && q0.clientWidth ? q0.clientHeight / q0.clientWidth : G.tall || 1.3, wide = k0 < .95, SX = wide ? 12.95 : 9.36, SY = wide ? 9.36 : 12.9, W = Math.max(SX, SY / k0), H = Math.max(SY, Math.min(k0 * W, SY + 3)), FX = wide ? .7 + (W - SX) * .45 : (W - 9) / 2, FY = wide ? (H - 9) / 2 : .7 + (H - SY) * .45, pt = (x, y) => wide ? [FX + y, FY + x] : [FX + x, FY + y], look = a => wide ? Math.PI / 2 - a : a;
  let arm = null, cell = null, pick = -1, ghost = null, drag = null, cur = null, clock = 0, said = '', was = '', msg = '', way = null, wayOf = null, beat = 0;
  const s0 = G.s, fork = raid ? M.parts.map((q, i) => q.to.length > 1 ? i : -1).filter(i => i >= 0) : [], free = () => { const S = new Set(range(X * Y)); for (const i of solid(M)) S.delete(i); if (p.way !== 'maze') for (const i of trod(M)) S.delete(i); return S; }, open = free();
  /* ---------- The garden, which hardly ever changes ---------- */
  const back = layer(W, H, c => {
    c.fillStyle = '#5f9f48'; c.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { const x = (i * .7549 % 1) * W, y = (i * .5698 % 1) * H; round(c, i % 3 ? 'rgba(130,190,95,.5)' : 'rgba(50,100,40,.25)', x, y, .3 + i % 4 * .1, .12); if (i % 5 === 0) { round(c, ['#fff', '#ffd9e8', '#ffe98a'][i % 3], x, y, .07); round(c, '#f0a43a', x, y, .03); } }
    const [ax, ay] = pt(0, 0), [bx, by] = pt(9, 11), w = bx - ax, h = by - ay; box(c, '#4b8638', ax - .12, ay - .12, w + .24, h + .24, .3); box(c, '#8dcb69', ax, ay, w, h, .2); for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) if ((x + y) % 2) { const [u, v] = pt(x + .5, y + .5); box(c, 'rgba(60,130,50,.13)', u - .5, v - .5, 1, 1, .06); } for (let i = 0; i < 60; i++) { const [u, v] = pt((i * .618 % 1) * 9, (i * .271 % 1) * 11); line(c, 'rgba(60,120,45,.35)', .03, [[u - .05, v - .08], [u, v], [u + .06, v - .09]]); }
    // the garden bed
    const g = wide ? [bx + .16, ay - .1, W - bx - .3, h + .2] : [ax - .1, by + .16, w + .2, H - by - .3]; box(c, '#4a2c18', g[0], g[1] + .05, g[2], g[3], .25); box(c, '#7a4a2a', g[0], g[1], g[2], g[3], .25); for (let i = 0; i < 40; i++) round(c, i % 2 ? 'rgba(40,20,8,.35)' : 'rgba(180,120,75,.35)', g[0] + .2 + (i * .7549 % 1) * (g[2] - .4), g[1] + .15 + (i * .5698 % 1) * (g[3] - .3), .07, .045);
    const P = p.way === 'maze' ? [] : M.parts.map(q => q.P.map(([x, y]) => pt(x + .5, y + .5))); for (const [col, wd] of [['#b98d56', .98], ['#e8c993', .84]]) for (const L of P) line(c, col, wd, L); if (P.length) for (const L of P) for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [d, e] = L[i], n = Math.round(Math.hypot(d - a, e - b) * 1.6); for (let j = 0; j < n; j++) { const t = (j + .5) / n, s = j % 2 ? .22 : -.2; round(c, 'rgba(150,105,55,.4)', a + (d - a) * t + (e === b ? 0 : s), b + (e - b) * t + (d === a ? 0 : s), .06, .045); } }
    // fences, with openings where the sheep come in and go out
    const inn = p.way === 'maze' ? M.gates : P.length ? M.parts.filter((q, i) => (M.gates || [0]).includes(i)).map(q => q.P[0][0]) : [], out = p.way === 'maze' ? M.ends : M.parts.filter(q => !q.to.length).map(q => q.P[q.P.length - 1][0]); for (const [y, L] of [[-.12, inn], [11.12, out]]) { const post = (x, z = 1) => { const [u, v] = pt(x, y); box(c, '#6b4423', u - .07 * z, v - .2 * z, .14 * z, .36 * z, .04); box(c, '#c48b52', u - .06 * z, v - .22 * z, .12 * z, .34 * z, .04); }; for (let x = 0; x < X; x++) if (!L.includes(x)) { line(c, '#8a5a30', .1, [pt(x, y), pt(x + 1, y)]); line(c, '#c48b52', .06, [pt(x, y), pt(x + 1, y)]); } for (let x = 0; x <= X; x++) post(x, L.includes(x) || L.includes(x - 1) ? 1.35 : 1); if (p.way === 'maze') for (const x of L) { const [u, v] = pt(x + .5, y); box(c, '#e8c993', u - (wide ? .28 : .4), v - (wide ? .4 : .28), wide ? .56 : .8, wide ? .8 : .56, .12); } }
    M.no.forEach(([x, y], i) => { const [u, v] = pt(x + .5, y + .5); c.save(); c.translate(u, v); THINGS[(x * 3 + y + i) % 4](c); c.restore(); });
  });
  /** Where every cabbage grows. */
  const bed = range(CABBAGES + 10).map(i => { const n = p.left > 10 ? 10 : p.left, r = Math.floor(i / 10), t = ((i % 10) + .5) / n; return wide ? [W - .62 - r * .5, FY + .1 + t * 8.8] : [FX + .1 + t * 8.8, Math.min(H - .55, FY + 11.85) - r * .5]; }), bump = p.left > 10 ? .72 : .86;
  const walks = () => { const s = G.s, N = taken(s); if (ghost && ghost.ok && !raid) N.add(at(ghost.x, ghost.y)); const key = [...N].join(); if (key !== wayOf) { wayOf = key; const D = field(M, N); way = M.gates.map(g => route(M, D, g)); } return way; };
  function paint() {
    const s = G.s, c = paint.c, busy = go.going || s.over, t = s.t; back(c); beat++;
    if (p.way === 'maze' && (!s.on || arm || ghost || !go.going)) for (const R of walks()) R.forEach(([x, y], i) => { const [u, v] = pt(x + .5, y + .5), n = R[i + 1] || [x, y + 1], [a, b] = pt(n[0] + .5, n[1] + .5); for (const f of [0, .5]) round(c, 'rgba(255,255,255,.62)', u + (a - u) * f, v + (b - v) * f, .075); });
    if (arm && !raid || cell) for (const i of open) { const x = i % X, y = (i - x) / X; if (cell ? cell[0] !== x || cell[1] !== y : s.T.some(o => o.x === x && o.y === y)) continue; const [u, v] = pt(x + .5, y + .5); if (cell) { c.strokeStyle = '#fff'; c.lineWidth = .08; c.beginPath(); c.roundRect(u - .45, v - .45, .9, .9, .15); c.stroke(); } else round(c, 'rgba(255,255,255,.3)', u, v, .13); }
    const ring = (x, y, R, ok = true) => { const [u, v] = pt(x + .5, y + .5); round(c, ok ? 'rgba(255,255,255,.2)' : 'rgba(226,60,50,.2)', u, v, R); c.strokeStyle = ok ? 'rgba(255,255,255,.85)' : 'rgba(226,60,50,.9)'; c.lineWidth = .05; c.beginPath(); c.arc(u, v, R, 0, TAU); c.stroke(); }; if (pick >= 0 && s.T[pick]) { const T = s.T[pick], R = reachOf(T.k, T.l); if (R) ring(T.x, T.y, R); } const h = G.hint; if (h && h.x !== undefined) { if (h.k && TOOLS[h.k].reach) ring(h.x, h.y, TOOLS[h.k].reach); else ring(h.x, h.y, .5); }
    const quiet = s.dumb && t < s.dumb; for (const T of s.T) { const [u, v] = pt(T.x + .5, T.y + .5), ago = T.at === undefined ? 99 : t - T.at, kick = ago < 6 ? .06 * (6 - ago) / 6 : 0, a = look(T.a); gadget(c, T.k, u - (AIMS.has(T.k) ? Math.cos(a) * kick : 0), v - (AIMS.has(T.k) ? Math.sin(a) * kick : 0), 1, { l: T.l, a, open: T.k === 'shears' && ago > 9, spin: T.k === 'comb' ? ago < 24 ? ago * .28 : 0 : 0 }); if (quiet) caption(c, '?', u + .28, v - .3 + Math.sin(t * .1 + T.x) * .05, .5, '#fff', INK); }
    for (const T of s.T) { const ago = T.at === undefined ? 99 : t - T.at; if (T.k === 'comb' && ago < 14) { const [u, v] = pt(T.x + .5, T.y + .5); c.strokeStyle = `rgba(190,140,245,${.7 * (1 - ago / 14)})`; c.lineWidth = .09; c.beginPath(); c.arc(u, v, .4 + (reachOf('comb', T.l) - .4) * ago / 14, 0, TAU); c.stroke(); } if (T.k === 'soap' && ago < 40) { const [u, v] = pt(T.tx, T.ty); round(c, `rgba(190,238,250,${.55 * (1 - ago / 40)})`, u, v, .95 * Math.min(1, .4 + ago / 10)); for (let i = 0; i < 7; i++) { const a = i * .9, d = .2 + (i * .37 % .6); round(c, `rgba(255,255,255,${.85 * (1 - ago / 40)})`, u + Math.cos(a) * d, v + Math.sin(a) * d, .1 + i % 3 * .03); } } }
    if (raid && s.line.length) { const g = legs(M)[0].P[0], [u, v] = pt(g[0], -.42); s.line.forEach((k, i) => { const r = SHEEP[k].r * 1.05; sheep(c, k, wide ? .42 : u - .1 - i * .5, wide ? v + .15 - i * .5 : FY - .04, Math.max(.32, r)); }); }
    const D = s.S.map(q => { const [u, v] = pt(q.x, q.y); return [v, u, q]; }).sort((a, b) => a[0] - b[0]); for (const [v, u, q] of D) {
      const K = SHEEP[q.k], z = K.r / .42, f = q.h / q.m, fl = K.float, hop = q.stop ? 0 : Math.abs(Math.sin((t + q.id * 9) * .16 * Math.sqrt(K.v))) * .05, up = fl ? .42 + Math.sin((t + q.id * 20) * .05) * .07 : 0, full = f > .75 ? 3 : f > .45 ? 2 : 1, leg = q.stop || fl ? 0 : Math.floor((t + q.id * 5) * K.v / 11) % 2 ? 1 : -1, left = (wide ? q.e : q.f) < 0; round(c, 'rgba(40,60,25,.3)', u, v + .3 * z, .36 * z, .1 * z); sheep(c, q.k, u, v + .32 * z - hop - up, z, full, leg, left, q.hit && !fl ? Math.sin(q.hit) * .06 : 0);
      if (q.slow) for (let i = 0; i < 3; i++) round(c, 'rgba(235,250,255,.85)', u + (i - 1) * .16 * z, v + .3 * z - (i % 2) * .06, .075); if (q.stop) { const a = t * .12; for (let i = 0; i < 2; i++) { c.strokeStyle = 'rgba(255,170,90,.9)'; c.lineWidth = .05; c.beginPath(); for (let j = 0; j < 6; j++) c.lineTo(u - .16 + i * .32 + Math.sin(a + j) * .05, v - .5 * z - j * .06); c.stroke(); } } if (q.hit > 4) for (let i = 0; i < 3; i++) round(c, WOOL[q.k][0], u + Math.cos(q.id + i * 2.1) * (.45 + (8 - q.hit) * .05) * z, v - .2 * z + Math.sin(q.id + i * 2.1) * .35 * z, .07); if (f < 1) { const wd = .62 * Math.min(1.6, z), y = v - .74 * z - up; box(c, 'rgba(30,20,40,.65)', u - wd / 2 - .03, y - .03, wd + .06, .13, .06); box(c, f > .5 ? '#fff' : '#ffd257', u - wd / 2, y, wd * f, .07, .03); }
    }
    for (const T of s.T) { const ago = T.at === undefined ? 99 : t - T.at; if (T.k === 'shears' && ago < 13) { const [u, v] = pt(T.tx, T.ty); c.globalAlpha = 1 - ago / 13; sprite(c, 'baasnip' + (ago < 5 ? 1 : 0), [-.5, -.5, 1, 1], u, v - .05, 1.15, q => GADGET.shears(q, ago < 5), false, look(T.a)); c.globalAlpha = 1; } if (T.k === 'dryer' && ago < 30) { const [u, v] = pt(T.x + .5, T.y + .5), [a, b] = pt(T.tx, T.ty); c.strokeStyle = `rgba(255,190,110,${.8 * (1 - ago / 30)})`; c.lineWidth = .07; const d = Math.hypot(a - u, b - v), n = look(T.a); for (const o of [-.14, 0, .14]) { c.beginPath(); for (let j = 0; j <= 8; j++) { const r = .35 + (d - .35) * j / 8, w = Math.sin(j * 1.4 - ago * .5) * .07 + o * (1 + j * .15); c.lineTo(u + Math.cos(n) * r - Math.sin(n) * w, v + Math.sin(n) * r + Math.cos(n) * w); } c.stroke(); } } }
    for (const f of s.fx) { const a = f.a / 70; if (f.k === 'bare') { const [u, v] = pt(f.x, f.y), left = (wide ? f.e : f.f) < 0, z = f.r / .42; c.globalAlpha = Math.min(1, 2.4 - a * 2.4); if (f.a < 26) for (let i = 0; i < 7; i++) round(c, 'rgba(255,252,242,.9)', u + Math.cos(i * .9) * (.2 + f.a * .03) * z, v - .1 + Math.sin(i * .9) * (.15 + f.a * .02) * z - f.a * .008, .11 * z * (1 - f.a / 30)); sheep(c, 'ewe', u + (left ? 1 : -1) * a * 1.6, v + .32 * z - Math.abs(Math.sin(a * 9)) * .3, z * .92, 0, Math.floor(f.a / 5) % 2 ? 1 : -1, !left); c.globalAlpha = 1; if (f.n) caption(c, `+${f.n}`, u, v - .55 - a * .7, .42, '#fff8d8', INK); } }
    range(Math.max(s.left, 0)).slice(0, 20).forEach(i => cabbage(c, ...bed[i], bump)); const eats = s.fx.filter(f => f.k === 'eat'); eats.forEach((f, i) => { const a = f.a / 70, [u, v] = pt(f.x, 11.7); sheep(c, f.z, u, v + .2 - Math.abs(Math.sin(a * 12)) * .15, Math.min(1, SHEEP[f.z].r / .42), 3, 0, i % 2 > 0); if (f.n) caption(c, raid ? `${f.n} eaten` : `-${f.n}`, u, v - .7 - a * .5, .5, raid ? '#d8ff9a' : '#ffb0a0', INK); });
    for (const i of fork) { const g = legs(M)[i], to = legs(M)[g.to[s.sign[i] || 0]], [a, b] = g.P[g.P.length - 1], [d, e] = to.P[1], [u, v] = pt(a, b), [m, n] = pt(d, e), ang = Math.atan2(n - v, m - u), z = 1 + (s.sent ? 0 : Math.sin(performance.now() / 220) * .06); round(c, '#7a5200', u, v + .05, .47 * z); round(c, '#ffd257', u, v, .46 * z); c.save(); c.translate(u, v); c.rotate(ang); line(c, INK, .12, [[-.24, 0], [.22, 0]]); line(c, INK, .12, [[.04, -.19], [.23, 0], [.04, .19]]); c.restore(); if (cur && raid && cur[2] === i) { c.strokeStyle = '#fff'; c.lineWidth = .08; c.beginPath(); c.arc(u, v, .58, 0, TAU); c.stroke(); } }
    if (quiet) { const [u, v] = pt(legs(M)[0].P[0][0], .2), a = (SHOUT - (s.boo - t)); if (a < 50) for (const o of [0, 12]) if (a > o) { c.strokeStyle = `rgba(255,255,255,${.8 * (1 - (a - o) / 50)})`; c.lineWidth = .14; c.beginPath(); c.arc(u, v, (a - o) * .24, 0, TAU); c.stroke(); } if (a < 70) caption(c, 'BAA!', near(u, 1.6, W - 1.6), v + 1, 1.1, '#fff', INK); }
    if (!raid && !s.on && !s.over) { const L = wave(p, s.i), S = new Set(L.map(w => w[2])); const E = p.way === 'maze' ? M.gates : (M.gates || [0]).map(i => M.parts[i].P[0][0]); E.forEach((x, i) => { if (!S.has(i)) return; const [u, v] = pt(x + .5, -.28); c.save(); c.translate(u, v); if (wide) c.rotate(-Math.PI / 2); c.fillStyle = '#ffd257'; c.strokeStyle = INK; c.lineWidth = .06; c.beginPath(); c.moveTo(-.26, -.2); c.lineTo(.26, -.2); c.lineTo(0, .2); c.closePath(); c.fill(); c.stroke(); c.restore(); }); }
    if (cur && !raid) { const [u, v] = pt(cur[0] + .5, cur[1] + .5); c.strokeStyle = '#ffd257'; c.lineWidth = .09; c.beginPath(); c.roundRect(u - .47, v - .47, .94, .94, .15); c.stroke(); }
    if (ghost) { const R = TOOLS[ghost.k].reach, [u, v] = pt(ghost.x + .5, ghost.y + .5); if (R) ring(ghost.x, ghost.y, R, ghost.ok); else if (!ghost.ok) ring(ghost.x, ghost.y, .5, false); c.globalAlpha = .85; gadget(c, ghost.k, u, v); c.globalAlpha = 1; }
    if (s.on && !go.going && !s.over && !raid && s.t) { box(c, 'rgba(30,20,40,.7)', W / 2 - 2.6, H / 2 - .75, 5.2, 1.5, .4); caption(c, 'Paused', W / 2, H / 2, .8, '#fff', null); }
  }
  /* ---------- Buttons ---------- */
  const icon = (f, z = 1) => { const q = document.createElement('canvas'), d = Math.min(3, window.devicePixelRatio || 1); q.width = q.height = Math.round(34 * d); const k = q.getContext('2d'); k.lineCap = k.lineJoin = 'round'; k.setTransform(q.width * z, 0, 0, q.width * z, q.width / 2, q.width / 2); f(k); return q; }, B = (html, f, on = true, more = '', name) => { const b = document.createElement('button'); b.className = 'key ' + more; b.innerHTML = html; b.disabled = !on; if (name) b.setAttribute('aria-label', name); b.onclick = f; return b; };
  const PURSE = raid ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21Q4 12 1.500 6 8 10 8.500 21zM8 21Q8 9 12 2 15 10 14 21zM14 21Q15 12 22 7 19 13 20 21z" fill="#7fd05a"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fbf3e2"/><path d="M4 9q8-5 16 1M3 14q9-7 18 0M6 19q6-6 13-1M9 3q-4 9 1 18M16 3q5 9-1 18" fill="none" stroke="#c9b48c" stroke-width="1.600" stroke-linecap="round"/></svg>';
  const act = f => { G.hint = null; msg = ''; G.commit(f); }, tell = t => { msg = t; G.live(); }, stopAll = () => { arm = cell = null; pick = -1; ghost = null; };
  const idle = () => raid ? !G.s.S.length && !G.s.line.length : !G.s.on, keep = () => { const R = G.rec, s = G.s; if (!p.endless || !R || G.pair) return; const T = R.far = R.far || {}; if (s.i > (T[G.lv] || 0)) { T[G.lv] = s.i; R.peak = Math.max(R.peak || 0, s.i); } };
  const place = (k, x, y) => { const s = G.s, why = may(p, s, k, x, y), need = TOOLS[k].cost - s.wool; if (why) { if (why !== 'off') { if (why !== 'taken') ZOG.shake(el); tell(why === 'taken' ? 'There\'s something there already.' : why); } return false; } if (need > 0) { ZOG.shake(shop); tell(`That costs ${TOOLS[k].cost}, so you need ${need} more wool.`); return false; } act(s => { put(p, s, k, x, y); }); if (k !== 'hedge' || G.s.wool < TOOLS.hedge.cost) arm = null; cell = null; ghost = null; G.draw(); return true; };
  const next = () => { const s = G.s; if (s.over) return; if (s.on && !go.going) { go.begin(); return G.draw(); } if (s.q.length || !p.endless && s.i >= p.waves) return; stopAll(); act(s => call(p, s)); go.begin(); G.draw(); }, pause = () => { if (go.going) go.going = false; else if (G.s.on) go.begin(); G.draw(); }, gear = () => { fast = fast % 3 + 1; G.draw(); };
  const buy = k => { const s = G.s; if (raid) { if (s.wool < SHEEP[k].cost) { tell(`A ${SHEEP[k].name.toLowerCase()} costs ${SHEEP[k].cost} grass.`); return ZOG.shake(shop); } if (s.line.length >= LINE) return tell('The gate is full. Wait a moment.'); act(s => { send(p, s, k); }); if (!go.going) go.begin(); return G.draw(); } if (cell) { place(k, ...cell); return; } pick = -1; arm = arm === k ? null : k; msg = ''; G.hint = null; ZOG.noise('tap', .6); G.draw(); G.live(); };
  const baa = () => { const s = G.s; if (s.over || s.t < s.boo) return; act(s => { shout(p, s); }); if (!go.going) go.begin(); G.draw(); }, better = () => { const T = G.s.T[pick], c = T && upCost(T); if (!c) return; if (G.s.wool < c) return tell(`That costs ${c}, so you need ${c - G.s.wool} more wool.`); act(s => { raise(p, s, pick); }); G.draw(); }, away = () => { if (!G.s.T[pick]) return; act(s => { sell(p, s, pick); }); pick = -1; G.draw(); };
  const tip = B('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4zM10 21h4"/></svg><small class="cost"></small>', () => { stopAll(); msg = ''; G.tip(); }, true, 'baafast baatip', 'Hint'); // one and the same button, so that its price stays on it
  function buttons() {
    const s = G.s, wait = raid ? Math.max(0, Math.ceil((s.boo - s.t) / 60)) : 0, T = s.T[pick], key = [s.wool, s.on, s.i, s.q.length > 0, s.S.length > 0, go.going, fast, arm, cell, pick, T && T.l, T && T.fresh, wait, s.over, raid && s.line.length].join(); if (key === was) return; was = key;
    const more = early(p, s), last = !p.endless && s.i >= p.waves, purse = document.createElement('b'); purse.className = 'baawool'; purse.innerHTML = PURSE + s.wool; purse.setAttribute('aria-label', `${s.wool} ${raid ? 'grass' : 'wool'}`);
    bar.replaceChildren(purse, raid ? B(wait ? `Baa! in ${wait}` : 'Baa!', baa, !wait && !s.over, wait ? '' : 'main') : s.on && !go.going && !s.over ? B('Go on', next, true, 'main') : B(!s.i ? 'First wave' : last ? 'Last wave' : `Next wave${more ? ` +${more}` : ''}`, next, !s.over && !s.q.length && !last, !s.on ? 'main' : ''), B(`${fast}×`, gear, true, 'baafast', `Speed ${fast}`), idle() && !s.over ? tip : B(go.going ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3l14 9-14 9z"/></svg>', pause, !!s.on && !s.over, 'baafast', go.going ? 'Pause' : 'Go on'));
    if (T && !raid) { const c = upCost(T); shop.className = 'baashop one'; shop.replaceChildren(B(c ? `Better <i>${c}</i>` : T.k === 'hedge' ? 'Just a hedge' : 'The best there is', better, c > 0, c && s.wool >= c ? 'main' : 'low'), B(`Take away <i>+${refund(T)}</i>`, away), B('✕', () => { pick = -1; G.draw(); G.live(); }, true, 'baafast', 'Close')); return; }
    shop.className = 'baashop'; shop.style.setProperty('--n', kit.length); shop.replaceChildren(...kit.map((k, i) => { const K = raid ? SHEEP[k] : TOOLS[k], b = B('', null, !s.over, (arm === k ? 'on ' : '') + (s.wool < K.cost ? 'low' : ''), `${K.name}, ${K.cost}`); b.append(raid ? icon(c => { c.translate(-.03, .47); c.scale(.9, .9); flock(c, k, 3, 0); }) : icon(c => gadget(c, k, 0, 0, 1.05, { open: true, a: -.5 })), Object.assign(document.createElement('i'), { textContent: K.cost })); grab(b, k); return b; }));
  }
  /** Tap a card to pick it, or drag it out onto the garden. */
  function grab(b, k) { b.onclick = e => { if (e.detail === 0) buy(k); }; b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); drag = { id: e.pointerId, k, x: e.clientX, y: e.clientY, out: false, touch: e.pointerType !== 'mouse' }; addEventListener('pointermove', carry); addEventListener('pointerup', drop); addEventListener('pointercancel', drop); }); }
  const spotAt = (e, lift = 0) => { const r = cv.getBoundingClientRect(), u = (e.clientX - r.left) / r.width * W - FX, v = (e.clientY - r.top) / r.height * H - FY - lift; return wide ? [Math.floor(v), Math.floor(u)] : [Math.floor(u), Math.floor(v)]; }, inside = (x, y) => x >= 0 && y >= 0 && x < X && y < Y, shade = (k, x, y) => { if (!inside(x, y)) { if (ghost) { ghost = null; G.draw(); } return; } if (ghost && ghost.x === x && ghost.y === y && ghost.k === k) return; ghost = { k, x, y, ok: !may(p, G.s, k, x, y) }; G.draw(); };
  function carry(e) { if (!drag || drag.id !== e.pointerId) return; if (!drag.out && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12 && !raid) { drag.out = true; arm = drag.k; pick = -1; cell = null; } if (drag.out) shade(drag.k, ...spotAt(e, drag.touch ? 1.1 : 0)); }
  function drop(e) { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; for (const [n, f] of [['pointermove', carry], ['pointerup', drop], ['pointercancel', drop]]) removeEventListener(n, f); if (!G.alive()) return; if (!d.out) { if (e.type === 'pointerup') buy(d.k); return; } const g = ghost; ghost = null; arm = null; if (g && e.type === 'pointerup') place(d.k, g.x, g.y); G.draw(); G.live(); }
  /* ---------- Everything moving ---------- */
  const goes = sketch(G, W, H, c => { paint.c = c; paint(); }, 2.5), go = live(G, step, () => G.draw(), s => [...s.S.map(q => [q, 'x', 'y']), ...s.fx.map(f => [f, 'a'])]), cv = G.el.firstChild; cv.style.touchAction = 'none';
  function step(dt) { clock += dt * fast; const s = G.s; while (clock > DT) { clock -= DT; const on = s.on; go.mark(); tick(p, s); if (s.over > 45) { keep(); stopAll(); goes(); buttons(); return G.check(); } if (on && !s.on && !raid && !s.over) G.commit(() => {}); } if (pick >= s.T.length) pick = -1; buttons(); const n = `${G.g.status(p, s, G)}`; if (n !== said) { said = n; G.live(); } go.show(goes, clock); if (!s.on && !s.S.length && !s.fx.length && !s.over && !s.T.some(T => s.t - T.at < 30)) { go.going = false; goes(); } else if (!s.on) s.t++; }
  const touch = (x, y) => { const s = G.s; if (raid) { let b = -1, d = 1.2; for (const i of fork) { const P = legs(M)[i].P, [a, e] = P[P.length - 1], n = Math.hypot(a - x - .5, e - y - .5); if (n < d) { d = n; b = i; } } if (b >= 0) { act(s => { s.sign[b] = s.sign[b] ? 0 : 1; count(s, 'turn'); }); G.draw(); } return; } if (!inside(x, y)) { stopAll(); G.draw(); return G.live(); } const i = s.T.findIndex(T => T.x === x && T.y === y); if (i >= 0) { arm = cell = null; pick = pick === i ? -1 : i; ZOG.noise('tap', .6); } else if (arm) return void place(arm, x, y); else { pick = -1; const why = may(p, s, 'hedge', x, y); if (why) { cell = null; tell(why); return G.draw(); } cell = cell && cell[0] === x && cell[1] === y ? null : [x, y]; } msg = ''; G.draw(); G.live(); };
  let down = null; cv.addEventListener('pointerdown', e => { if (e.button || G.won) return; e.preventDefault(); e.stopPropagation(); if (down !== null) return; down = e.pointerId; cur = null; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } if (G.s.on && !go.going && !G.s.over && !raid) { go.begin(); down = null; return G.draw(); } const [x, y] = spotAt(e); if (arm && !raid && !G.s.T.some(T => T.x === x && T.y === y)) shade(arm, x, y); });
  cv.addEventListener('pointermove', e => { if (arm && !raid && (down === e.pointerId || down === null && e.pointerType === 'mouse')) shade(arm, ...spotAt(e)); }); cv.addEventListener('pointerleave', () => { if (ghost && !drag && down === null) { ghost = null; G.draw(); } }); cv.addEventListener('contextmenu', e => e.preventDefault());
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => { if (down !== e.pointerId) return; down = null; const [x, y] = spotAt(e); ghost = null; if (k === 'pointerup') touch(x, y); else G.draw(); });
  G.talk = () => msg || (raid ? '' : arm ? `${TOOLS[arm].name}: ${TOOLS[arm].info}. Tap a spot${p.way === 'maze' ? '' : ' next to the path'}.` : G.s.T[pick] ? about(G.s.T[pick]) : cell ? 'Now tap what you want to put there.' : '');
  buttons();
  return { w: W, h: H, step, draw() { if (pick >= G.s.T.length) pick = -1; buttons(); goes(); },
    key(k) {
      const s = G.s, n = +k; if (n >= 1 && n <= kit.length) { buy(kit[n - 1]); return true; } const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k], w = k.toLowerCase();
      if (D) { if (raid) { if (!fork.length) return false; const i = cur ? fork.indexOf(cur[2]) : -1; cur = [0, 0, fork[(i + (D[0] + D[1] > 0 ? 1 : fork.length - 1) + (i < 0 && D[0] + D[1] < 0 ? 1 : 0)) % fork.length]]; } else { const [a, b] = wide ? [D[1], D[0]] : D; cur = cur ? [near(cur[0] + a, 0, X - 1), near(cur[1] + b, 0, Y - 1)] : [4, 5]; if (arm) shade(arm, ...cur); } G.draw(); return true; }
      if (k === 'Enter' && cur) { if (raid) { const P = legs(M)[cur[2]].P, [a, b] = P[P.length - 1]; touch(a - .5, b - .5); } else { ghost = null; touch(...cur); } return true; } if (k === ' ' || w === 'p') { if (s.on) pause(); else next(); return true; } if (w === 'n' && !raid) { next(); return true; } if (w === 'b' && raid) { baa(); return true; } if (w === 'f') { gear(); return true; } if (w === 'h' && idle() && !s.over) { stopAll(); msg = ''; G.tip(); return true; } if (w === 'u' && !raid) { better(); return true; } if (w === 'x' && pick >= 0) { away(); return true; } if (k === 'Escape' && (arm || cell || pick >= 0)) { stopAll(); G.draw(); G.live(); return true; } return false;
    } };
}
/** What a gadget that's standing there does. */
const about = T => { const H = TOOLS[T.k], F = Math.round(H.snip * FORCE[T.l] * 10) / 10; return `${H.name}${T.l ? `, level ${T.l + 1}` : ''}. ${T.k === 'hedge' ? 'Tap Take away to move it somewhere else.' : H.snip && T.k !== 'soap' ? `Takes ${F} wool ${H.all ? 'from everybody close by' : 'a snip'}, ${+(60 / H.every).toFixed(1)} times a second.` : `${H.info}.`}`; };

/* ---------- Levels ---------- */
/* The raids: [map, cabbages, how many kinds of sheep, gadgets, grass, [a way that works, which way the arrows point], grass left for three stars]. */
const RAID = {
  stages: [[0,5,2,'h460',44,[[['lamb',11]],{}],20],
    [1,6,3,'h430',46,[[['lamb',12]],{'0':0}],21],
    [0,6,3,'h470',52,[[['lamb',12]],{}],23],
    [2,7,4,'c220c240s540c270s290c030',78,[[['ram',2],['lamb',13]],{'0':0}],28],
    [1,7,4,'c370c510s570c310s650c630c250',106,[[['lamb',7],['goat',9]],{'0':0}],33],
    [4,8,5,'c520c320s340c540s680c360c260c480',192,[[['ram',12]],{}],57],
    [3,8,5,'c260c240s560c360s220c640c620c570c690',58,[[['lamb',13]],{'0':0,'1':0}],26],
    [2,9,6,'c220c240s540c270s040c290c030d020',156,[[['puff',11]],{'0':0}],48],
    [1,9,6,'c570c370s630c510s310c650c230c250c530s330',166,[[['ram',11]],{'0':0}],48],
    [3,10,6,'h330c240s260h440s360d220c560',80,[[['lamb',24]],{'0':0,'1':0}],32],
    [0,10,6,'c372c532s540h460',614,[[['bulky',11],['ram',19]],{}],100],
    [4,11,6,'c520h340s540h350s320d680h560',592,[[['bulky',8],['ram',26],['puff',5]],{}],108],
    [2,11,6,'c242c222s540h460s270',418,[[['bulky',8],['ram',18]],{'0':1}],40],
    [3,12,6,'c361c620s260c240s220c560h530h330c570s640',256,[[['bulky',5],['ewe',24]],{'0':0,'1':0}],25],
    [1,12,6,'c310c570s510c370s250c630c230c650c530s430h540h340c330',312,[[['bulky',3],['ram',19]],{'0':0}],37],
    [3,11,6,'c240c261s360c220s560h330c570c640d620c300s500',236,[[['bulky',3],['ewe',21]],{'0':0,'1':0}],45],
    [3,13,6,'c560c261s240c220s360c640c570c620c690s320c300c500h330c040s520c060',340,[[['bulky',6],['ram',13]],{'0':1,'1':0}],55],
    [3,13,6,'c240c360s560c261s570c220c620c640c690s300c500c050c040c320s420h440c520',406,[[['ewe',1],['bulky',8],['goat',13]],{'0':0,'1':0}],57],
    [1,13,6,'c510c570s650c370s310c230c250c630c330s430h540h340c530h450',432,[[['ram',30],['goat',6]],{'0':0}],68],
    [3,15,6,'c262c240s360c561s570d640c220h330m370h340c620s500',392,[[['bulky',11]],{'0':0,'1':0}],61]],
  easy: [[1,7,4,'c310c370s510h450',116,[[['ram',6],['lamb',16],['goat',1]],{'0':1}],42],
    [4,7,4,'h350c341s320',318,[[['ewe',3],['ram',15],['ewe',4]],{}],96],
    [2,7,4,'c240c220s540c270s030',90,[[['ewe',9],['lamb',13]],{'0':1}],30],
    [0,7,4,'c530c360s540c370s310c590',168,[[['ram',9]],{}],55],
    [3,7,4,'h330c240s260c360',48,[[['lamb',16]],{'0':0,'1':0}],21],
    [1,7,4,'h340h540',56,[[['lamb',17]],{'0':0}],25],
    [4,7,4,'c320c340s520c540s640',150,[[['ram',9]],{}],42],
    [2,7,4,'c240c220s540c270s290c020',84,[[['ram',7],['lamb',12]],{'0':0}],28],
    [0,7,4,'h340c370s530c360',132,[[['goat',16]],{}],46],
    [3,7,4,'h340h330',66,[[['lamb',18]],{'0':0,'1':0}],28],
    [2,7,4,'c240c220s270c290s540c020',104,[[['ram',3],['goat',7]],{'0':1}],33],
    [0,7,4,'c370c530s360c310s540c590',150,[[['ram',9]],{}],51],
    [3,7,4,'h340h440s240',62,[[['lamb',19]],{'0':0,'1':0}],25],
    [1,7,4,'c370c570s250c310s510c650',132,[[['ram',8]],{'0':1}],46],
    [4,7,4,'c320c540s520c340s640c240',168,[[['ram',10]],{}],55],
    [2,7,4,'c220c240s540c290s270c020',84,[[['ram',7],['lamb',14]],{'0':0}],24],
    [0,7,4,'h330c371s530',152,[[['goat',18]],{}],51],
    [3,7,4,'c260c240s560c220s640c360',54,[[['lamb',16]],{'0':0,'1':0}],26],
    [1,7,4,'c510c370s310c230s570c650',150,[[['ram',8]],{'0':1}],51],
    [4,7,4,'c540c320s340c520s640c240',168,[[['ram',10]],{}],55],
    [0,7,4,'c532c370',224,[[['ram',15]],{}],70],
    [3,7,4,'c240c260s360c560s620',48,[[['ewe',2],['lamb',10]],{'0':0,'1':0}],24],
    [1,7,4,'c510c570s650c370s310c250',98,[[['lamb',1],['goat',13]],{'0':0}],37],
    [4,7,4,'c540c340s520c320s240',180,[[['ram',2],['goat',13]],{}],59],
    [2,7,4,'c242c220s270',100,[[['ewe',1],['lamb',22]],{'0':0}],38],
    [0,7,4,'c540c360s530c370s310',128,[[['lamb',1],['goat',16]],{}],39],
    [3,7,4,'c560c240s260c620s360c220',72,[[['lamb',15]],{'0':1,'1':0}],30],
    [1,7,4,'c570c510s650c310s370c230',112,[[['ram',6],['ewe',9],['lamb',1]],{'0':0}],40],
    [4,7,4,'c520h350s540c340',242,[[['ram',14]],{}],75],
    [2,7,4,'c240c220s540c270s290',78,[[['goat',11]],{'0':0}],27]],
  medium: [[1,9,5,'h540h340s510h430s570',106,[[['lamb',20],['goat',6]],{'0':0}],27],
    [4,9,5,'c540c520s320c340s260c240c360c640c680s480c580',220,[[['puff',19]],{}],46],
    [2,9,5,'c240c220s540c270s290c030c020c040h460',176,[[['ram',12]],{'0':1}],46],
    [0,9,5,'c372c530s360c590s540c310',350,[[['ram',25]],{}],78],
    [1,9,5,'c370c570s510c310s230c630d250c650c330c430',160,[[['ram',11]],{'0':0}],43],
    [4,9,5,'c520c540s340c320s360c240c640c260c680s380c580',192,[[['puff',16]],{}],42],
    [2,9,5,'c241c220s270c540s290c040c020c030',130,[[['ram',6],['goat',8]],{'0':0}],36],
    [0,9,5,'h340c532s370c540s360',450,[[['ram',5],['puff',28]],{}],91],
    [2,9,5,'c242c221s540c270s290',206,[[['ram',16],['ewe',9]],{'0':1}],28],
    [3,9,5,'c262c360s240c560s300d570c640',132,[[['ewe',14],['lamb',6]],{'0':0,'1':0}],36],
    [1,9,5,'c310c570s370c230s510d250c650c630c530',162,[[['puff',13]],{'0':0}],44],
    [4,9,5,'c320c542s340c520s640c260',482,[[['puff',35]],{}],102],
    [0,9,5,'c372c530s540c360s590d310',220,[[['puff',18]],{}],54],
    [3,9,5,'c360c260s240c570s560c220c620c640c300s500c690',138,[[['ram',10]],{'0':0,'1':0}],36],
    [1,9,5,'c370c510s310c570s250h340d230c630',176,[[['ram',9],['ewe',14]],{'0':1}],37],
    [4,9,5,'h340c521s540c320s260d680',250,[[['puff',22]],{}],60],
    [0,9,5,'c532c360s370c540s310d590',286,[[['ram',24]],{}],57],
    [3,9,5,'c240c360s260c620s560c640c220c570c690s300',94,[[['goat',13]],{'0':0,'1':0}],31],
    [1,9,5,'c570c510s370c310s650d250h340c230',176,[[['ram',14]],{'0':1}],46],
    [4,9,5,'h560h350s320h340s540',220,[[['puff',18]],{}],54],
    [2,9,5,'c241c220s270c540s030d290c020',106,[[['ewe',3],['goat',10]],{'0':1}],27],
    [0,9,5,'c372c540s530c310s590c360',270,[[['ram',20]],{}],63],
    [3,9,5,'c240c262s560h330s360',126,[[['ram',7],['lamb',16]],{'0':0,'1':0}],36],
    [1,9,5,'h540h340s370h430s310',114,[[['ewe',4],['lamb',16],['goat',6]],{'0':1}],29],
    [4,9,5,'c520c320s340c542s240d640c260',482,[[['puff',35]],{}],102],
    [2,9,5,'c241c220s270c540s290c040c030c020c750s740',136,[[['ram',9],['goat',6]],{'0':1}],39]],
  hard: [[1,11,6,'c510c250s310c370s570d630h540c230c650h430s330',288,[[['ram',25]],{'0':1}],52],
    [4,11,6,'c320c541s340c520s260c680c640c360c240s480c580d380',520,[[['ram',42]],{}],73],
    [2,11,6,'c222c241s540h460s270d290h360',316,[[['bulky',1],['ram',20]],{'0':1}],48],
    [0,11,6,'c372c362s530h470s540d590c310',776,[[['bulky',21]],{}],114],
    [3,11,6,'c240c262s360c560s620d220c640m370h330',210,[[['bulky',3],['ram',11]],{'0':0,'1':0}],40],
    [1,11,6,'c510c570s650c370s310c230c250c630c330s430h540h340c530',332,[[['ram',25]],{'0':1}],58],
    [2,11,6,'c222c242s270h460s540',378,[[['bulky',9],['goat',6]],{'0':1}],65],
    [0,11,6,'c372c542s530c361s310d590',540,[[['bulky',6],['ram',25],['lamb',4]],{}],78],
    [3,11,6,'c240c360s560c260s570c220c620c640c690s300c500c050c040c320s420',172,[[['bulky',1],['ram',10]],{'0':0,'1':0}],39],
    [2,11,6,'c242h460s220h360s270d540c290',300,[[['bulky',6],['ewe',16]],{'0':0}],45],
    [0,11,6,'c542c362s530c371s590d310',560,[[['bulky',10],['ram',20]],{}],78],
    [1,11,6,'c310c510s250c570s230c370h540h450d650c630',210,[[['ram',8],['goat',19]],{'0':1}],38],
    [4,11,6,'h560h550s320h340s540d520h350',252,[[['puff',22]],{}],48],
    [2,11,6,'c222c242s290c270s540d040c030',408,[[['bulky',12]],{'0':1}],67],
    [3,11,6,'c260c240s360c560s220c620c570c300c690s640h330c500c420',224,[[['ram',7],['bulky',2],['lamb',20]],{'0':0,'1':0}],25],
    [1,11,6,'h340h450s510h430s310d570h550',250,[[['lamb',1],['puff',20]],{'0':0}],45],
    [2,11,6,'c222c241s540c270s020c290c040c030m320',424,[[['bulky',12],['lamb',4]],{'0':1}],70],
    [3,11,6,'h530h330s560h440s260d240h340',90,[[['lamb',19],['goat',6]],{'0':0,'1':0}],9],
    [1,11,6,'c570c310s230c510s370c630c650c250c430s530c330h340c350c450',232,[[['ram',19]],{'0':1}],28],
    [2,11,6,'c222c240s540c270s290c020c040c030c420s070c340c260c250',274,[[['ram',23]],{'0':0}],51]],
  expert: [[1,13,6,'h340h450s510h430s310d570h550h540h330',344,[[['puff',24],['goat',6]],{'0':1}],48],
    [1,13,6,'c570c310s230c510s370c630c650c250c430s530c330h340h540h450s350c550',484,[[['ram',39]],{'0':1}],58],
    [2,13,6,'c222c240s540c270s290c020c040c030c420s070c340c260c250m210c780',378,[[['ram',28]],{'0':0}],51],
    [3,13,6,'c260c360s560c620s240c640d220c570c500c300s690h330c040c050c320s060c420c520',236,[[['ram',19],['ewe',1]],{'0':0,'1':0}],39],
    [3,13,6,'c240c262s360c562s620d220c640m370h330c571',220,[[['bulky',4],['ram',13]],{'0':0,'1':0}],24],
    [1,13,6,'c370c510s570c310s650h540d230c250c630h340s530h450h430',556,[[['bulky',6],['ram',31]],{'0':1}],55],
    [3,13,6,'c240c262s360c220s560h330c570c640d620c300s500m370c690',344,[[['bulky',9],['ram',2]],{'0':0,'1':0}],30],
    [1,13,6,'c310c510s250c570s230c370h540h450d650c630s530h340m350',496,[[['puff',6],['ram',34]],{'0':1}],60],
    [3,13,6,'c240c362s260h330s560d220h440m340h530c620',382,[[['bulky',10]],{'0':0,'1':0}],51],
    [1,13,6,'h450h340s250h350s510d310h540h430m330c570',610,[[['bulky',17]],{'0':1}],69],
    [2,13,6,'c222c242s540c270s290c040d030h460c020m320',914,[[['bulky',24]],{'0':0}],93]]};
const LAST = 20, KN = ['lamb', 'ewe', 'goat', 'ram', 'puff', 'bulky'], TL = ['clip', 'soap', 'comb', 'shears', 'dryer', 'mirror'], TM = [0, 1, 3, 2, 6, 4, 7, 0, 5, 1, 3, 6, 2, 4, 7, 5, 0, 6, 2, 5], MM = [0, 1, 0, 3, 2, 1, 4, 0, 5, 3, 2, 1, 4, 5, 0, 3, 2, 4, 1, 5], WV = [5, 6, 7, 7, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 12, 12, 12, 13, 13, 15];
/* How thick the wool is on every stage and every map, found by letting robots play them. A robot that builds well keeps about eight cabbages at 1. */
const HARD = {"trail": [1.06, 1.08, 1.24, 1.29, 0.73, 1.39, 1.44, 1.17, 1.12, 1.59, 1.64, 0.69, 1.73, 0.6, 0.73, 1.59, 1.63, 1.08, 2.03, 1.8], "maze": [0.85, 0.77, 1.1, 0.56, 0.68, 0.9, 0.52, 0.76, 0.25, 0.4, 0.74, 0.75, 0.67, 0.33, 0.77, 0.57, 1.08, 0.96, 1.08, 0.34]}, MAPS = {"trail": [2.42, 1.99, 3.66, 3.09, 0.65, 2.18, 0.77, 0.77], "maze": [1.64, 0.98, 0.94, 0.87, 1.22, 0.41]};
const kindsAt = n => KN.slice(0, n < 3 ? 2 : n < 4 ? 3 : n < 7 ? 4 : n < 9 ? 5 : 6).concat(n % 5 ? [] : ['queen']), toolsAt = n => n < 2 ? ['clip'] : n < 3 ? ['clip', 'soap'] : n < 4 ? ['clip', 'soap', 'comb'] : TL.slice(0, n < 6 ? 4 : n < 8 ? 5 : 6);
const DIFF = { easy: [7, [...KN.slice(0, 4)], .5], medium: [9, KN.slice(0, 5), .66], hard: [11, KN, .82], expert: [14, [...KN, 'queen'], .97], endless: [0, KN, .6] }, WAYS = { trail: '', maze: 'm', raid: 'r' };
/** Turns "c3,4 sh1,2,1" into gadgets. */
const LETTER = { c: 'clip', s: 'soap', o: 'comb', h: 'shears', d: 'dryer', m: 'mirror' }, gadgets = t => t.match(/[a-z]\d{3,4}/g).map(q => ({ k: LETTER[q[0]], x: +q[1], y: q.length > 4 ? +q.slice(2, 4) : +q[2], l: +q[q.length - 1] }));
function make(r, lv, breathe, num) {
  const seed = 1 + Math.floor(r() * 1e8), n = num || 1, way = /^(maze|m)/.test(lv) && lv !== 'medium' ? 'maze' : /^r/.test(lv) ? 'raid' : 'trail';
  if (way === 'raid') { const L = lv === 'raid' ? RAID.stages : RAID[lv.slice(1)], [map, left, kinds, T, wool, tip, goal] = L[lv === 'raid' ? n - 1 : Math.floor(r() * L.length)]; return { way, map, left, kinds: KN.slice(0, kinds), T: gadgets(T), wool, tip, goal, hard: 1, seed }; }
  if (lv === way) return { way, map: (way === 'maze' ? MM : TM)[n - 1], waves: WV[n - 1], hard: HARD[way][n - 1], wool: way === 'maze' ? 90 : n < 4 ? 50 : 60, left: CABBAGES, kinds: kindsAt(n), tools: way === 'maze' ? [...toolsAt(Math.max(n, 2)), 'hedge'] : toolsAt(n), seed: (way === 'maze' ? 300 : 100) + n };
  const d = way === 'maze' ? lv.slice(1) : lv, [waves, kinds, f] = DIFF[d], F = MAPS[way], map = Math.floor(r() * F.length); return { way, map, waves, hard: Math.round(F[map] * f * 100) / 100, wool: way === 'maze' ? 90 : 60, left: CABBAGES, kinds, tools: way === 'maze' ? [...TL, 'hedge'] : TL, seed, ...(d === 'endless' ? { endless: true } : {}) };
}
const won = (p, s) => s.over > 45 && (p.way === 'raid' ? s.left <= 0 : s.left > 0 && !p.endless), lost = (p, s) => s.over > 45 && !won(p, s) && (p.way === 'raid' ? `The grass ran out, with ${many(s.left, 'cabbage')} still standing.` : p.endless ? `The last cabbage is gone. You made it to wave ${s.i}.` : `The last cabbage is gone, in wave ${s.i} of ${p.waves}.`);
/** The best thing to do with your wool: [gadget, x, y], or the number of one to make better. For hints. */
function advise(p, s) {
  const M = mapOf(p), P = []; if (p.way === 'maze') { const D = field(M, taken(s)); for (const g of M.gates) for (const [x, y] of route(M, D, g)) P.push([x + .5, y + .5], [x + .5, y + .5]); } else for (const g of legs(M)) for (let d = 0; d < g.n; d += .5) { const q = spot(g, d); if (q[1] > 0 && q[1] < Y) P.push(q); }
  const near2 = (x, y, R) => P.filter(q => (q[0] - x - .5) ** 2 + (q[1] - y - .5) ** 2 < R * R).length / 2, W = wave(p, Math.min(s.i, p.endless ? 99 : p.waves - 1)), tot = W.reduce((a, [k, n]) => a + n * SHEEP[k].wool, 0), power = (k, l) => { const T = TOOLS[k]; if (!T.snip || k === 'soap') return 0; return W.reduce((a, [q, n]) => { const S = SHEEP[q], h = S.wool * p.hard; return a + (T.ground && S.float ? 0 : n * S.wool / tot * h / Math.ceil(h / Math.max(1, T.snip * FORCE[l] - (S.armor || 0)))); }, 0) / T.every * 60 * (T.all ? 2 : 1); }, n = k => s.T.filter(t => t.k === k).length, big = s.T.filter(t => t.k !== 'hedge').length; let best = null; const ask = (v, o) => { if (!best || v > best[0]) best = [v, o]; };
  if (p.way === 'maze' && big >= 2 && n('hedge') < big * 7) { const D = field(M, taken(s)), len = E => M.gates.reduce((a, g) => a + E[at(g, 0)], 0), L = len(D); let top = null; for (let i = 0; i < X * Y; i++) { const x = i % X, y = (i - x) / X; if (may(p, s, 'hedge', x, y)) continue; const N = taken(s); N.add(i); const g = len(field(M, N)) - L; if (g > 0 && (!top || g > top[0])) top = [g, x, y]; } if (top && s.wool >= TOOLS.hedge.cost) return { k: 'hedge', x: top[1], y: top[2], far: top[0] }; }
  for (const k of p.tools) { const T = TOOLS[k]; if (k === 'hedge' || k === 'mirror' || k === 'soap' && (n(k) * 4 > big - 2) || k === 'dryer' && n(k) * 6 > big - 5) continue; for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) { if (may(p, s, k, x, y)) continue; const c = near2(x, y, T.reach); if (c) ask(c * (k === 'soap' ? 14 : k === 'dryer' ? 14 : power(k, 0)) / T.cost, { k, x, y, c }); } } s.T.forEach((t, i) => { const c = upCost(t); if (c && t.k !== 'mirror') ask(near2(t.x, t.y, reachOf(t.k, t.l + 1)) * (power(t.k, t.l + 1) - power(t.k, t.l)) / c, { up: i, x: t.x, y: t.y, k: t.k }); }); return best && best[1];
}
function hint(p, s) {
  if (s.over) return { text: 'It\'s over already.' }; if (p.way === 'raid') { const [L, S] = p.tip, F = Object.entries(S), turn = F.find(([i, v]) => (s.sign[i] || 0) !== v), say = and(L.map(([k, n], i) => `${n} ${plural(k, n)}`)).replace(/ and /, ' and then '); return { text: `${turn ? 'Turn the arrow first. ' : ''}One way that works: ${say}. Shout Baa! when most of them are close to the gadgets.`, m: 1, label: turn ? 'Turn the arrow' : undefined, act: turn ? s => { for (const [i, v] of F) s.sign[i] = v; } : undefined }; }
  const A = advise(p, s); if (!A) return { text: 'Everything looks good. Start the next wave.' }; const T = TOOLS[A.k], c = A.up === undefined ? T.cost : upCost(s.T[A.up]), short = c - s.wool, wait = short > 0 ? ` You need ${short} more wool for that, so save up.` : '';
  if (A.up !== undefined) return { x: A.x, y: A.y, text: `Make these ${T.name.toLowerCase()} better, for ${c} wool. They're in a good spot.${wait}`.replace('these comb', 'this comb').replace(/(this comb better.*)They're/, '$1It\'s'), label: 'Make it better', act: short > 0 ? undefined : s => { raise(p, s, A.up); } };
  return { x: A.x, y: A.y, k: A.k, text: A.k === 'hedge' ? `A hedge here makes them walk ${many(A.far, 'step')} more.` : `${T.name} fit well here: ${Math.round(A.c)} steps of the way are close enough.${wait}`.replace(/^(Soap|Comb|Dryer) fit well/, '$1 works well').replace(/^Comb works/, 'A comb works').replace(/^Dryer works/, 'A dryer works'), label: 'Put it there', act: short > 0 ? undefined : s => { put(p, s, A.k, A.x, A.y); } };
}
const LANDS = ['The cabbage patch', 'The pumpkin field', 'The rose garden', 'The royal greenhouse'], SHADES = [['#8dcb69', '#1d3a14'], ['#f0b45e', '#40240a'], ['#f3a6bd', '#451a2a'], ['#8ccbd6', '#12333a']];
const stage = (head, info) => ({ name: 'Journey', head, info, stages: true, noTime: true, noUndo: true, last: LAST, per: 5, ahead: 2, step: 'Stage' }), four = (w, T) => Object.fromEntries(['easy', 'medium', 'hard', 'expert'].map((d, i) => [w + d, { name: d[0].toUpperCase() + d.slice(1), info: T[i], noTime: true, noUndo: true }])), endless = (info, lv) => ({ name: 'Endless', info, endless: true, noTime: true, noUndo: true, best: (n, R) => R.far && R.far[lv] ? `best: wave ${R.far[lv]}` : '' });
const ratings = (p, s) => p.way === 'raid' ? [s.wool >= p.goal ? 3 : s.wool >= p.goal / 2 ? 2 : 1, `Have ${p.goal} grass left for all three stars.`] : [s.left >= 8 ? 3 : s.left >= 4 ? 2 : 1, 'Keep at least eight cabbages for all three stars.'];
ZOG.add({
  id: 'baarricade', name: 'Baarricade', kind: 'Tower defense, with haircuts', arcade: true, room: true, noTime: true, noUndo: true, unit: 'garden', sets: ['The trail', 'The maze', 'The raid'], trial: { easy: ['easy', 'Easy'], medium: ['medium', 'Medium'], hard: ['hard', 'Hard'] },
  goal: 'Sheep are after your cabbages. Give them a haircut before they get there: a sheep without wool is too embarrassed and runs home.',
  theme: { bg: '#24402a', rise: '#33583a', line: '#6fa66a', text: '#fbf7e6', dim: '#c9dcbc', hot: '#ffd257', ink: '#2b2333' }, art: '',
  keys: 'The number keys pick a gadget, the arrow keys move around the garden, and Enter puts it down. Space starts a wave and pauses, F goes faster, H gives a hint, U makes a gadget better, and X takes it away. In the raid, the numbers send sheep and B shouts.',
  rules: ['Sheep walk to your <b>cabbages</b>. Put gadgets where they can reach them, and every snip takes some wool off. All the wool you get is what you pay for more gadgets with.', 'Tap a gadget and then a spot, or drag it there. Tap one that\'s standing there to make it <b>better</b> or to take it away. Until the next wave starts, you get everything back that you paid.', 'Take your time: a wave only starts when you say so. Starting the next one while there are still sheep around gets you a little extra wool.', ...KEYS.map(k => `<b>${TOOLS[k].name}</b>, ${TOOLS[k].cost} wool: ${TOOLS[k].info.charAt(0).toLowerCase()}${TOOLS[k].info.slice(1)}.`), '<b>The maze:</b> there\'s no path. The sheep walk around whatever you put down, so build them a long way. You can\'t shut them out.', '<b>The raid:</b> now you\'re the sheep! Pay for them with grass, choose the order, and tap the arrows to choose which way they go. <b>Baa!</b> confuses all the gadgets for three seconds. Every cabbage they eat gets you 2 grass.', 'Keep eight cabbages for three stars, and four for two. In a raid it\'s about the grass you have left.'],
  levels: { trail: stage('The trail', 'They follow the path, and you put gadgets next to it'), ...four('', ['7 waves', '9 waves, with floating sheep', '11 waves, with every kind of sheep', '14 waves, and the queen herself']), endless: endless('How many waves can you last?', 'endless'), maze: stage('The maze', 'An open field. What you put down is the maze'), ...four('m', ['7 waves', '9 waves, with floating sheep', '11 waves, with every kind of sheep', '14 waves, and the queen herself']), mendless: endless('How many waves can you last?', 'mendless'), raid: stage('The raid', 'You\'re the sheep now. Get to the cabbages'), ...four('r', ['Plenty of grass to spend', 'Not a lot to waste', 'You\'ll need a plan', 'Hardly any grass to spare']) },
  land: c => LANDS[Math.min(c, 3)], shades: c => SHADES[Math.min(c, 3)], make, start, won, lost, view, hint, rev: 1,
  stars: (p, s) => ratings(p, s)[0], split: true, rate: (p, s) => p.endless ? 0 : ratings(p, s),
  miles: (p, s) => p.endless && [s.i || 0, [5, 9, 13, 17, 21, 26, 31], n => `at wave ${n}`],
  extra: (p, s) => p.way === 'raid' ? `It took ${many(s.sent, 'sheep').replace('sheeps', 'sheep')}, and you have ${s.wool} grass left.` : p.endless ? `${many(s.c.bare || 0, 'haircut')} in ${many(s.i, 'wave')}.` : `${many(s.c.bare || 0, 'haircut')}, and ${s.left === CABBAGES ? 'every single cabbage is' : `${s.left} of ${CABBAGES} cabbages are`} still there.`, points: (p, s) => p.endless ? s.i : 0, tell: n => `wave ${n}`,
  status(p, s, G) {
    const t = G && G.talk && G.alive && G.talk(); if (t) return t; if (p.way === 'raid') return s.over ? s.left ? 'No grass, no sheep.' : 'Every cabbage is eaten!' : !s.sent ? `Eat all ${p.left} cabbages. Tap a sheep to send it in.` : s.dumb && s.t < s.dumb ? 'The gadgets are confused. Go, go, go!' : `${many(s.left, 'cabbage')} to go.`; if (s.over) return s.left ? 'They\'ve all gone home!' : 'They got the last one.';
    const cab = `${many(s.left, 'cabbage')} left.`; if (s.on) return `Wave ${s.i}${p.endless ? '' : ` of ${p.waves}`}. ${cab}`; const L = wave(p, s.i), old = new Set(range(s.i).flatMap(i => wave(p, i).map(w => w[0]))), fresh = L.map(w => w[0]).find(k => !old.has(k) && k !== 'ewe'); return !s.i && !s.T.length ? `${and(names(L)).replace(/^./, c => c.toUpperCase())} on the way. ${p.way === 'maze' ? 'Put gadgets along the dots.' : 'Put a gadget next to the path.'}` : `Next: ${and(names(L))}.${fresh ? ` ${SHEEP[fresh].name}: ${SHEEP[fresh].info.charAt(0).toLowerCase()}${SHEEP[fresh].info.slice(1)}.` : ` ${cab}`}`;
  }
});
const G0 = ZOG.get('baarricade'); G0.parts = { SHEEP, TOOLS, KEYS, TRAILS, MAZES, RAIDS, legs, spot, trod, solid, field, taken, mapOf, route, wave, lineup, start, call, early, may, put, raise, sell, send, shout, tick, upCost, reachOf, FORCE, boost, at, X, Y, make, won, lost, advise, hint };
{
  const o = (x, y, a, b, col, t = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${col}"${t}/>`, cab = x => o(x, 84, 9, 6, '#4f9a3f') + o(x - 4, 81, 6, 5, '#5cab49') + o(x + 4, 81, 6, 5, '#569f45') + o(x, 80, 5.5, 5, '#8fd46b') + o(x - .7, 79.3, 3.6, 3.2, '#b7e892'), W = [[36, 34], [46, 27], [57, 26], [67, 31], [71, 41], [68, 51], [57, 56], [45, 56], [35, 51], [31, 43]];
  G0.art = `<rect width="120" height="90" fill="#8dcb69"/><path d="M0 0H120V20Q90 12 60 17T0 15z" fill="#5f9f48"/><path d="M0 62Q30 54 60 60T120 56V90H0z" fill="#e8c993"/><path d="M0 74H120V90H0z" fill="#7a4a2a"/>${o(52, 66, 27, 4, 'rgba(120,80,30,.35)')}<path d="M39 52V65M47 54V66M58 54V66M65 52V65" stroke="#3b3145" stroke-width="4.500" stroke-linecap="round"/>${W.map(([x, y]) => o(x, y + 2, 10.5, 9.500, '#d8caae')).join('')}${o(51, 43, 21, 15, '#d8caae')}${W.map(([x, y]) => o(x, y, 9.500, 8.500, '#fffaf0')).join('')}${o(51, 41, 21, 15, '#fffaf0')}<path d="M42 36q4 5 8 0M55 33q4 5 8 0M46 47q4 5 8 0M58 45q4 5 8 0" fill="none" stroke="#d8caae" stroke-width="2" stroke-linecap="round"/>${o(24, 36, 6.500, 3.400, '#3b3145', ' transform="rotate(-28 24 36)"')}${o(17, 41, 10, 8.500, '#3b3145')}${[[14, 33], [20, 31], [26, 34]].map(([x, y]) => o(x, y, 4.400, 4.200, '#fffaf0')).join('')}<circle cx="13" cy="40" r="3.300" fill="#fff"/><circle cx="14.200" cy="40.800" r="1.700" fill="#15151d"/><path d="M9 46q3 2 6 0" fill="none" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/><g transform="translate(97 36) rotate(-14)"><rect x="-7" y="-9" width="28" height="19" rx="7" fill="#21507f"/><rect x="-7" y="-11" width="28" height="19" rx="7" fill="#3f8fd8"/><rect x="-13" y="-10" width="8" height="18" rx="2" fill="#e8edf4"/><path d="M-13-7.500h-5M-13-3.500h-5M-13 .5h-5M-13 4.500h-5" stroke="#8b96a8" stroke-width="1.800" stroke-linecap="round"/><circle cx="12" cy="-2" r="3" fill="#ffcf40"/></g>${[[80, 22, 2.6], [84, 53, 2.2], [78, 58, 1.7], [88, 16, 1.7]].map(([x, y, r]) => o(x, y, r, r, '#fffaf0')).join('')}${[12, 36, 60, 84, 108].map(cab).join('')}`;
}
})();
