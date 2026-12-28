'use strict';
/* Congaroo: a kangaroo tosses party guests into a conga line. Three alike go home; if the line gets to the cake, the party's over. */
{
/* ---------- The dance floors. Every one is drawn by hand: the way the line dances, and where the kangaroo stands. ---------- */
const W = 10, H = 14, R = .42, D = .84, STEP = .1;
/** A smooth line through the points, as [x, y, direction] every tenth of a square. */
function lay(P) {
  const out = [], Q = [[2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]], ...P, [2 * P[P.length - 1][0] - P[P.length - 2][0], 2 * P[P.length - 1][1] - P[P.length - 2][1]]], raw = [];
  for (let i = 1; i < Q.length - 2; i++) { // centripetal, so tight bends don't make loops
    const [a, b, c, d] = Q.slice(i - 1, i + 3), t = [0]; for (const [m, n] of [[a, b], [b, c], [c, d]]) t.push(t[t.length - 1] + Math.max(1e-4, Math.sqrt(Math.hypot(n[0] - m[0], n[1] - m[1]))));
    for (let k = 0; k < 40; k++) { const u = t[1] + (t[2] - t[1]) * k / 40, mix = (p, q, s, e) => p.map((v, z) => (v * (e - u) + q[z] * (u - s)) / (e - s)), A = mix(a, b, t[0], t[1]), B = mix(b, c, t[1], t[2]), C = mix(c, d, t[2], t[3]), E = mix(A, B, t[0], t[2]), F = mix(B, C, t[1], t[3]); raw.push(mix(E, F, t[1], t[2])); }
  }
  raw.push(P[P.length - 1]); let left = 0; for (let i = 1; i < raw.length; i++) { const [x, y] = raw[i - 1], [X, Y] = raw[i], l = Math.hypot(X - x, Y - y); let at = left; for (; at < l; at += STEP) out.push([x + (X - x) * at / l, y + (Y - y) * at / l]); left = at - l; }
  return out.map((o, i) => { const a = out[Math.max(0, i - 2)], b = out[Math.min(out.length - 1, i + 2)]; return [+o[0].toFixed(3), +o[1].toFixed(3), +Math.atan2(b[1] - a[1], b[0] - a[0]).toFixed(3)]; });
}
const ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), snail = (turns, a0, a1, b0, b1, from, dir = 1, cx = 5, cy = 7.1) => ring(Math.round(turns * 14), u => { const t = from + dir * u * turns * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), q = 2 / 2.5; return [cx + (a0 + (a1 - a0) * u) * Math.sign(c) * Math.abs(c) ** q, cy + (b0 + (b1 - b0) * u) * Math.sign(s) * Math.abs(s) ** q]; });
const flip = L => L.map(([x, y]) => [W - x, y]);
/* k = where the kangaroo can stand, ways = the lines, dark = where a line goes out of sight, as [line, from, to] in squares, cups = good places for a cupcake */
const FLOORS = {
  bend: { k: [[5, 7.9]], ways: [[[-.8, 1.7], [2, 1.35], [5, 1.2], [7.8, 1.6], [9, 3.6], [9.1, 7], [8.9, 10.4], [7.5, 12.6], [4.8, 13.1], [2.2, 12.5], [1, 10.3], [.95, 7.4], [1.5, 5], [3.2, 3.8], [5.2, 3.6], [6.7, 4.3]]], cups: [[7.4, 10.6], [2.6, 10.6], [7.3, 6.2]] },
  snail: { k: [[5, 7.1]], ways: [[[-.8, 13], ...snail(1.92, 4.3, 2.2, 6.1, 3.3, 2.45)]], cups: [[3.7, 9.2], [6, 9.05], [6.3, 5]] },
  rows: { k: [[5, 7]], ways: [[[-.8, 1.1], [2, 1.2], [5, 1], [7.8, 1.2], [9, 2.15], [7.8, 3.1], [5, 3], [2.4, 3.1], [1.1, 4.3], [.95, 7], [1.1, 9.7], [2.4, 10.9], [5, 11], [7.8, 10.9], [9, 11.85], [7.8, 12.8], [5, 13], [2.6, 12.8]]], cups: [[8.9, 7], [8.9, 4.7], [8.9, 9.3]] },
  heart: { k: [[5, 7.6]], ways: [[[-.8, 13.1], [.95, 12.1], [1.1, 9.5], [.9, 6.4], [1.1, 3.4], [2.5, 1.5], [4, 2.1], [4.4, 3.4], [5, 4.1], [5.6, 3.4], [6, 2.1], [7.5, 1.5], [8.9, 3.4], [9.1, 6.4], [8.5, 9.2], [7, 11.4], [5, 12.8], [3.2, 11.5], [2.4, 9.3], [2.3, 7], [2.7, 5.1]]], cups: [[5, 1.6], [2.8, 3.3], [7.3, 4.4]] },
  pipes: { k: [[5, 8.2]], ways: [[[1, -.8], [1, 3], [.95, 7], [1, 11.4], [1.9, 12.8], [2.8, 11.4], [2.75, 7], [2.8, 3.4], [3.5, 1.7], [5, 1.1], [6.5, 1.7], [7.2, 3.4], [7.25, 7], [7.2, 11.4], [8.1, 12.8], [9, 11.4], [9.05, 7], [9, 3.4]]], cups: [[5, 12.6], [5, 3], [9, 1]] },
  clover: { k: [[5, 7.3]], ways: [[[10.8, .9], [8.8, 1], ...ring(38, u => { const t = -1.02 - u * 2 * Math.PI * .87, q = 1 + .11 * Math.cos(4 * (t + .79)); return [5 + 3.75 * q * Math.cos(t), 7.2 + 5.2 * q * Math.sin(t)]; }), [8.2, 4.9], [7.1, 4.4], [5.6, 4.4], [4.1, 4.7]]], cups: [[2.9, 10.2], [7.1, 10.2], [2.7, 6.6]] },
  eight: { k: [[5, 10.5]], ways: [[[10.8, 1.3], [7.5, 1.1], [4, 1.1], [1.5, 2.2], [1.2, 4.4], [2.8, 6.2], [5, 7.3], [7.3, 8.3], [9, 10], [8.5, 12.4], [5.8, 13.2], [2.7, 13], [1, 11.2], [1.4, 9.2], [3, 8.2], [5, 7.3], [7.2, 6.2], [8.8, 4.7], [8.4, 3], [6.5, 2.6], [4.5, 2.9], [3.3, 4]]], dark: [[0, 15.9, 18.1]], cups: [[5.4, 4.6], [.9, 7.2], [9.1, 7.2]] },
  crown: { k: [[5, 8.9]], ways: [[[-.8, 1.3], [.7, 1.3], [1.6, 2.3], [1.75, 3.7], [2.6, 4.7], [3.45, 3.7], [3.5, 2.2], [4.3, 1.2], [5.1, 2.2], [5.2, 3.7], [6.05, 4.7], [6.9, 3.7], [7, 2.2], [7.95, 1.2], [8.9, 2.2], [9.1, 5.6], [9, 9.6], [7.7, 12.5], [4.8, 13.1], [2.1, 12.3], [1, 9.7], [1.3, 7.3], [2.7, 6.4]]], cups: [[4.3, 3.2], [7.95, 3.4], [.75, 4.4]] },
  swan: { k: [[4.9, 4], [5.1, 10.2]], ways: [[[10.8, 1.5], [8, 1.2], [4.8, 1.1], [1.9, 1.6], [.95, 3.8], [1.7, 6], [4, 6.9], [6.4, 7.3], [8.5, 8.3], [9.1, 10.4], [8, 12.5], [5.2, 13.1], [2.4, 12.6], [1.5, 11]]], cups: [[8.5, 5.4], [1.4, 8.5], [8.6, 3]] },
  doors: { k: [[5, 8.3]], ways: (L => [L, flip(L)])([[-.8, 1.1], [2.2, 1.1], [4.1, 1.9], [4.1, 3.7], [2.2, 4.5], [1, 5.9], [1.6, 7.6], [2.2, 9], [1.4, 10.4], [1.1, 12], [2.4, 13.1], [3.6, 13.1]]), cups: [[5, 5.2], [5, 11.8], [3.3, 6.4]] },
  swirl: { k: [[5, 7.1]], ways: [[[-.8, 1], ...snail(1.15, 4.3, 1.95, 6.1, 3, 3.95, 1)], [[10.8, 13.2], ...snail(1.15, 4.3, 1.95, 6.1, 3, .81, 1)]], cups: [[3.75, 9], [6, 8.95], [6.35, 5.1]] },
  valley: { k: [[5, 3.6], [5, 10.4]], ways: (L => [L, L.map(([x, y]) => [W - x, H - y])])([[-.8, 1.1], [2, 1.1], [5, 1], [8, 1.2], [9.1, 3], [8.4, 5.1], [6, 5.9], [3.6, 6], [1.8, 5.2], [1.8, 3.6]]), cups: [[.8, 7.1], [9.2, 6.9], [5, 7]] }
};
/* The same floors with a tent across the line: nobody in there can be reached. */
for (const [k, d] of Object.entries({ bend: [18, 23], snail: [18, 23], rows: [17, 21.5], heart: [24, 28.5], clover: [16, 20.5], swan: [14, 18.5] })) FLOORS[k + 'T'] = { ...FLOORS[k], dark: [[0, ...d, 1]] };
/* ---------- The line. Critters are kept from the front, closest to the cake, to the back: c color, x how far along, g how much room they take up yet (one that was just tossed in grows into its place),
   k what they wear on their head, w how fast they're being called back, b how long the chain is so far, o where a tossed one comes from, d which one it is. ---------- */
const PLANS = new Map(), LISTS = ['c', 'x', 'g', 'k', 'w', 'b', 'o', 'd'], FLY = .36, COOL = 13, SLOW = 480, BACK = 150, AIM = 720, CHEER = 80, SAD = 100, REST = 130, CUPT = 960;
/** A floor, ready to dance on. m: 1 = mirrored, 2 = upside down, 3 = both. */
function floorOf(q) {
  const id = q.f + (q.m || 0); let F = PLANS.get(id); if (F) return F; const { k, ways, dark = [], cups } = FLOORS[q.f], at = ([x, y]) => [q.m & 1 ? W - x : x, q.m & 2 ? H - y : y];
  const L = ways.map(P => lay(P.map(at))), hid = L.map((A, l) => { const out = new Uint8Array(A.length); for (const [n, a, b] of dark) if (n === l) for (let i = Math.round(a / STEP); i <= b / STEP; i++) out[i] = 1; return out; });
  PLANS.set(id, F = { k: k.map(at), ways: L, len: L.map(A => (A.length - 1) * STEP), hid, dark, cups: cups.map(at) }); return F;
}
/** Where on the board is a spot x squares along a line? */
const spot = (A, x) => { const u = x / STEP; if (u <= 0) return [A[0][0] + Math.cos(A[0][2]) * x, A[0][1] + Math.sin(A[0][2]) * x, A[0][2]]; const i = Math.min(A.length - 2, u | 0), e = Math.min(1, u - i), a = A[i], b = A[i + 1]; return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2]]; };
const hidden = (F, l, x) => x < .5 || F.hid[l][Math.min(F.hid[l].length - 1, Math.round(x / STEP))];
const chance = s => { s.r = Math.imul(s.r, 1103515245) + 12345 & 0x7fffffff; return (s.r >>> 8) / 0x800000; };
const need = (L, i) => D * (L.g[i] + L.g[i + 1]) / 2, joined = (L, i) => L.x[i] - L.x[i + 1] < need(L, i) + .02;
const line = () => ({ c: [], x: [], g: [], k: [], w: [], b: [], o: [], d: [], h: 0, v: 0, n: 0 });
/** Every color that's still about. When hardly anyone is there yet, those who come next count too. */
function around(q, s) { const on = new Set(); let n = 0; for (const L of s.L) for (const c of L.c) { on.add(c); n++; } if (n < 8 && q.q) s.L.forEach((L, l) => { for (let i = L.n; i < Math.min(q.q[l].length, L.n + 10); i++) on.add(+q.q[l][i]); }); return [...on].sort(); }
function next(q, s) {
  const on = around(q, s); if (!on.length) return s.q || 1;
  if (chance(s) < q.kind) { const L2 = new Set(); for (const L of s.L) for (let i = 0; i + 1 < L.c.length; i++) if (L.c[i] === L.c[i + 1] && L.x[i + 1] > .5) L2.add(L.c[i]); const L = [...L2].sort(); if (L.length) return L[chance(s) * L.length | 0]; }
  let c = on[chance(s) * on.length | 0]; if (c === s.k && c === s.q && on.length > 1) c = on[chance(s) * on.length | 0]; return c;
}
function open(q, s) {
  const F = floorOf(q); s.L = F.ways.map(line); s.f = []; s.a = 0; s.hop = 0; s.cool = 0; s.want = null; s.slow = s.back = s.aim = 0; s.cup = null; s.nc = 0; s.went = 0; s.e = 0; s.l = 0; s.k = s.q = 0;
  if (q.few) { const L = s.L[0], n = q.few.length, x0 = Math.min(F.len[0] - 3, F.len[0] * (q.at || .5) + n * D / 2); [...q.few].forEach((c, i) => join(s, L, i, { c: +c, x: x0 - i * D, g: 1 })); L.n = n; s.u = 0; s.k = +q.toss[0]; s.q = +q.toss[1] || 0; } else { s.k = next(q, s); s.q = next(q, s); }
}
function join(s, L, i, m) { m = { c: 1, x: 0, g: 1, k: 0, w: 0, b: 0, o: 0, d: s.id = s.id % 9999 + 1, ...m }; for (const k of LISTS) L[k].splice(i, 0, m[k]); L.v++; }
/** Critters i to j leave the party. News of it goes on the board: E = [[what, x, y, more]...] */
function leave(q, s, l, i, j, E, F) {
  const L = s.L[l], gifts = []; for (let n = i; n <= j; n++) { const [x, y] = spot(F.ways[l], L.x[n]); E.push(['pop', x, y, L.c[n], n - i]); if (L.k[n]) gifts.push([L.k[n], x, y]); }
  for (const k of LISTS) L[k].splice(i, j - i + 1); L.v++; s.pops += j - i + 1; s.went += j - i + 1; return gifts;
}
function gift(q, s, [k, x, y], E, F) {
  E.push(['gift', x, y, k]); s.gifts++; if (k === 1) s.slow = SLOW; else if (k === 2) s.back = BACK; else if (k === 4) s.aim = AIM;
  else s.L.forEach((L, l) => { let more = []; for (let i = L.c.length - 1; i >= 0; i--) { if (hidden(F, l, L.x[i])) continue; const [a, b] = spot(F.ways[l], L.x[i]); if (Math.hypot(a - x, b - y) < 1.95) { more.push(...leave(q, s, l, i, i, E, F)); s.score += 10; } } for (const g of more) gift(q, s, g, E, F); });
}
/** Are there three or more alike around critter i? Then off they go. */
function burst(q, s, l, i, chain, E, F) {
  const L = s.L[l], c = L.c[i]; let a = i, b = i; while (a > 0 && L.c[a - 1] === c && L.g[a - 1] >= 1 && joined(L, a - 1)) a--; while (b + 1 < L.c.length && L.c[b + 1] === c && L.g[b + 1] >= 1 && joined(L, b)) b++;
  const n = b - a + 1; if (n < 3) return false; const [x, y] = spot(F.ways[l], (L.x[a] + L.x[b]) / 2), gap = L.o[i] && L.o[i][2] || 0, pts = n * 10 * chain + (gap ? 50 : 0); let far = 0; for (let k = a; k <= b; k++) if (L.o[k]) far = 1; const G = leave(q, s, l, a, b, E, F); if (a > 0) L.b[a - 1] = chain; s.score += pts; s.chain = chain; if (chain > s.top) s.top = chain; s.bursts++; E.push(['burst', x, y, chain, n, pts, gap]); for (const g of G) gift(q, s, g, E, F); return true;
}
/** How fast does a line walk right now? It hurries in, and it slows down a little close to the cake. */
function pace(q, s, l, F) { const L = s.L[l], n = L.c.length; if (q.few) { for (let i = 0; i < n - 1; i++) if (!joined(L, i)) return .07; return 0; } let i = n - 1; while (i > 0 && joined(L, i - 1)) i--; const f = L.x[i], len = F.len[l], rush = Math.max(0, Math.min(1, (q.rush * len - f) / 3)), near = Math.max(0, Math.min(1, (L.x[0] / len - .72) / .15)); return (q.v / 60 * (1 - near * (1 - q.mercy)) + rush * .1) * (s.slow ? .4 : 1) * (q.see === 9 && !rush ? Math.min(1, .45 + Math.max(0, s.t - 600) / 1800) : 1); } // on the easiest floors they only crawl for the first ten seconds, and then warm up
function walk(q, s, l, E, F) {
  const L = s.L[l], x = L.x, n = x.length, Q = q.q ? q.q[l] : '';
  for (let i = 0; i < n; i++) if (L.g[i] < 1) { L.g[i] = Math.min(1, L.g[i] + .125); if (L.o[i][3] && i > 0 && (i === n - 1 || x[i] - x[i + 1] > need(L, i) + .02)) x[i] = Math.min(x[i], x[i - 1] - need(L, i - 1)); if (L.g[i] === 1) s.fit = L.d[i]; }
  if (s.back) for (let i = 0; i < n; i++) x[i] -= .05; else if (L.h) L.h--; else if (n) x[n - 1] += pace(q, s, l, F);
  for (let i = n - 2; i >= 0; i--) { const m = x[i + 1] + need(L, i); if (x[i] < m) x[i] = m; }
  for (let i = 0; i < n - 1; i++) { // two alike on both sides of a gap call each other back together
    const met = joined(L, i); if (L.c[i] !== L.c[i + 1] || L.g[i] < 1 || L.g[i + 1] < 1 || met && !L.w[i] || x[i + 1] < 0) { L.w[i] = 0; continue; } L.w[i] = Math.min(.26, L.w[i] + .012); let j = i; while (j > 0 && joined(L, j - 1)) j--; const gap = Math.max(0, x[i] - x[i + 1] - D), by = Math.min(gap, L.w[i]); for (let k = j; k <= i; k++) x[k] -= by;
    if (met || by === gap) { const chain = L.b[i] + 1; L.w[i] = L.b[i] = 0; L.h = 8; s.clicks++; if (burst(q, s, l, i, chain, E, F)) break; }
  }
  if (s.fit) { const i = L.d.indexOf(s.fit); if (i >= 0) { s.fit = 0; const [x, y] = spot(F.ways[l], L.x[i]); if (burst(q, s, l, i, 1, E, F)) { s.row = (s.row || 0) + 1; if (s.row > 2) { const pts = Math.min(100, (s.row - 2) * 20); s.score += pts; E.push(['row', x, y, s.row, pts]); } } else s.row = 0; if (L.o[i] && L.d[i]) L.o[i] = 0; } }
  while (L.n < Q.length) { const m = x.length, last = m ? x[m - 1] : 99; if (last < D - 1e-9) break; join(s, L, m, { c: +Q[L.n], x: last < D + .2 ? last - D : 0, k: q.hats && +q.hats[l][L.n] || 0 }); L.n++; }
}
/** What would something flying through [x, y] bump into? [line, critter, in front of it?] */
function bump(s, F, x, y) { for (let l = 0; l < s.L.length; l++) { const L = s.L[l]; for (let i = 0; i < L.x.length; i++) { if (hidden(F, l, L.x[i]) || L.g[i] < .3) continue; const [a, b, t] = spot(F.ways[l], L.x[i]); if (Math.abs(a - x) < D && Math.hypot(a - x, b - y) < D * .93) return [l, i, (x - a) * Math.cos(t) + (y - b) * Math.sin(t) > 0]; } } return null; }
/** Did a toss just cross a line where nobody was? Then through which gap? */
function through(s, F, x, y) { for (let l = 0; l < s.L.length; l++) { const L = s.L[l]; if (L.x.length < 2) continue; const A = F.ways[l]; for (let i = 0; i + 1 < L.x.length; i++) { if (joined(L, i)) continue; for (let u = Math.ceil((L.x[i + 1] + .7) / STEP); u < (L.x[i] - .7) / STEP; u += 2) if (u > 0 && Math.abs(A[u][0] - x) < .2 && Math.abs(A[u][1] - y) < .2) return true; } } return false; }
function toss(q, s, a) {
  const F = floorOf(q), [x, y] = F.k[s.a]; s.f.push({ x, y, u: Math.cos(a) * FLY, v: Math.sin(a) * FLY, c: s.k, h: 0, d: s.id = s.id % 9999 + 1 }); s.shots++; s.cool = COOL; s.want = null;
  if (q.few) { s.u++; s.k = +q.toss[s.u] || 0; s.q = +q.toss[s.u + 1] || 0; } else { s.k = s.q; s.q = next(q, s); }
}
/** What the cake has to say at the end: up to 300 points, for keeping the line far away from it all along. */
const safety = s => Math.max(0, Math.round((.95 - (s.far || 0)) * 40)) * 10;
const busy = s => s.f.length > 0 || s.L.some(L => L.g.some(g => g < 1) || L.x.some((x, i) => i + 1 < L.x.length && !joined(L, i)));
function tick(q, s) {
  const E = [], F = floorOf(q); s.t++; if (s.e || s.rest) { s.l++; if (s.e === 2) s.L.forEach((L, l) => { for (let i = L.x.length - 1; i >= 0; i--) { L.x[i] += .3; if (L.x[i] > F.len[l]) { for (const k of LISTS) L[k].splice(i, 1); L.v++; s.eat++; } } }); if (s.rest) s.rest--; return E; }
  if (s.cool) s.cool--; if (s.hop) s.hop--; if (s.want !== null && !s.cool && !s.hop && s.k) toss(q, s, s.want);
  s.L.forEach((L, l) => walk(q, s, l, E, F)); if (s.slow) s.slow--; if (s.back) s.back--; if (s.aim) s.aim--;
  for (let n = s.f.length - 1; n >= 0; n--) { const o = s.f[n]; for (let k = 0; k < 3; k++) { o.x += o.u / 3; o.y += o.v / 3; if (s.cup && Math.hypot(o.x - F.cups[s.cup[0]][0], o.y - F.cups[s.cup[0]][1]) < .85) { E.push(['cup', ...F.cups[s.cup[0]]]); s.got++; s.score += 100; s.cup = null; s.f.splice(n, 1); break; } const h = bump(s, F, o.x, o.y);
      if (h) { const [l, i, ahead] = h, L = s.L[l]; join(s, L, ahead ? i : i + 1, { c: o.c, x: L.x[i] + (ahead ? D : -D) * L.g[i] / 2, g: 0, o: [+o.x.toFixed(2), +o.y.toFixed(2), o.h, ahead ? 0 : 1] }); s.f.splice(n, 1); s.hits++; break; }
      if (!o.h && !q.few && through(s, F, o.x, o.y)) o.h = 1; if (o.x < -.6 || o.x > W + .6 || o.y < -.6 || o.y > H + .6) { s.f.splice(n, 1); break; } } }
  if (!q.few) { const on = around(q, s); if (on.length) { if (!on.includes(s.k)) s.k = next(q, s); if (!on.includes(s.q)) s.q = next(q, s); }
    const total = q.q.reduce((n, L) => n + L.length, 0); if (s.cup) { if (!--s.cup[1]) s.cup = null; } else if (s.nc < q.cups.length && s.went >= total * (s.nc ? .55 : .2)) { s.cup = [q.cups[s.nc++], CUPT]; E.push(['new', ...F.cups[s.cup[0]]]); } }
  s.L.forEach((L, l) => { if (L.x.length) s.far = Math.max(s.far || 0, L.x[0] / F.len[l]); }); if (s.L.some((L, l) => L.x.length && L.x[0] >= F.len[l] - .1)) { s.e = 2; s.l = 0; s.f = []; E.push(['end']); } else if (s.L.every((L, l) => !L.x.length && (q.few || L.n >= q.q[l].length))) { s.e = 1; s.l = 0; if (!q.few) { s.safe = safety(s); s.score += s.safe; } E.push(['win']); } else if (q.few && !s.k && !busy(s)) { s.e = 3; s.l = 0; }
  return E;
}
/* ---------- Who dances in the line, and in what order ---------- */
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, L) => L[Math.floor(r() * L.length)];
/** n critters in q.cols colors. run = how often the next one is like the one before. Now and then a group sits between two others alike, and those are what chain reactions are made of. */
function crew(r, n, cols, run, most = 3) { let s = '', k = 0; for (let i = 0; i < n; i++) { const was = +s[i - 1]; if (i && k < most && r() < run) { s += was; k++; continue; } let c = int(r, 1, cols); while (c === was) c = int(r, 1, cols); if (i > k && r() < .3) c = +s[i - k - 1]; s += c; k = 1; } return s; }
/** Somebody in every `rich` critters or so wears something: 1 slow song, 2 moonwalk, 3 party popper, 4 spotlight. */
function hats(r, n, rich, kinds) { const out = Array(n).fill(0); if (rich) { let bag = []; for (let i = int(r, 6, rich); i < n; i += int(r, rich * .7 | 0, rich * 1.3 | 0)) { if (!bag.length) bag = kinds.slice(); out[i] = bag.splice(int(r, 0, bag.length - 1), 1)[0]; } } return out.join(''); }
function party(r, o) { const F = FLOORS[o.f], two = F.ways.length, n = Math.round(o.n / two), q = Array.from({ length: two }, () => crew(r, n, o.cols, o.run)), c = int(r, 0, 2); return { f: o.f, m: o.m || 0, q, hats: q.map(() => hats(r, n, o.rich, o.kinds || [1, 2, 3, 4])), v: +(o.v * (two > 1 ? .62 : 1)).toFixed(3), rush: o.rush, mercy: o.mercy, kind: o.kind, see: o.see, cups: [c, (c + int(r, 1, 2)) % 3] }; }
const ONE = ['bend', 'snail', 'rows', 'heart', 'pipes', 'clover', 'eight', 'crown', 'swan'], TWO = ['doors', 'swirl', 'valley'];
const LV = {
  first: { name: 'First party', info: 'Three kinds, and the line only crawls', little: true, cols: 3, n: 32, v: .25, run: .5, rich: 10, rush: .26, mercy: .6, kind: .5, see: 9, L: ['bend', 'heart', 'rows'], pace: 110 },
  tour: { name: 'The Grand Conga', info: 'Sixty parties in six places', stages: 60 },
  still: { name: 'Standing still', info: 'Nobody moves until you toss. Can you send them all home?', few: true, toss: 4, cols: 3, two: .15, chain: .25, long: 12, luck: [20, 65] },
  easy: { name: 'Easy', info: 'Four kinds, and a slow start', cols: 4, n: 50, v: .36, run: .42, rich: 12, rush: .3, mercy: .6, kind: .45, see: 9, L: ['bend', 'snail', 'rows', 'heart', 'clover', 'swan'], pace: 95 },
  medium: { name: 'Medium', info: 'Longer lines, livelier feet', cols: 4, n: 70, v: .42, run: .34, rich: 16, rush: .34, mercy: .65, kind: .3, see: 6, L: ONE, pace: 80 },
  hard: { name: 'Hard', info: 'Five kinds, and some floors have two lines', cols: 5, n: 84, v: .46, run: .3, rich: 18, rush: .38, mercy: .75, kind: .22, see: 4.5, L: [...ONE, ...ONE, ...TWO], pace: 65 },
  expert: { name: 'Expert', info: 'Two lines at once', cols: 5, n: 100, v: .44, run: .26, rich: 20, rush: .4, mercy: .85, kind: .15, see: 3.4, L: TWO, pace: 52 },
  master: { name: 'Master', info: 'Six kinds, and they\'re hungry', cols: 6, n: 110, v: .5, run: .22, rich: 22, rush: .42, mercy: 1, kind: .1, see: 2.4, L: [...ONE.slice(1), ...TWO, ...TWO], pace: 44 }
};
const blank = r => ({ t: 0, i: 0, id: 0, r: r | 0, rest: 0, pops: 0, shots: 0, bursts: 0, clicks: 0, hits: 0, gifts: 0, score: 0, got: 0, chain: 0, top: 0, eat: 0, fit: 0 });
/* ---------- A set number of tosses: the line stands still, and every toss counts. S = the line as a string, front first. ---------- */
/** What's left after tossing c into place k? */
function drop(S, k, c) {
  let a = k, b = k; while (a > 0 && S[a - 1] === c) a--; while (b < S.length && S[b] === c) b++; if (b - a < 2) return S.slice(0, k) + c + S.slice(k);
  S = S.slice(0, a) + S.slice(b); while (a > 0 && a < S.length && S[a - 1] === S[a]) { const d = S[a]; let i = a, j = a; while (i > 0 && S[i - 1] === d) i--; while (j < S.length && S[j] === d) j++; if (j - i < 3) break; S = S.slice(0, i) + S.slice(j); a = i; } return S;
}
/** Every place worth trying, best first: where three meet, next to one alike, then anywhere else. */
function places(S, c) { const A = [], B = [], C = []; for (let k = 0; k <= S.length; k++) { if (S[k - 1] === c) continue; if (S[k] === c) (S[k + 1] === c ? A : B).push(k); else C.push(k); } return A.concat(B, C); }
/** A way to send everyone home with these tosses: places to toss to, null if there's none, or undefined if it's too much to work out. */
function solve(S, Q, most = 6e4) {
  const bad = new Set(); let n = 0; const go = (S, i) => { if (!S) return []; if (i >= Q.length || ++n > most) return null; const id = S + i; if (bad.has(id)) return null; const have = {}; for (const c of S) have[c] = (have[c] || 0) + 1; const rest = {}; for (let k = i; k < Q.length; k++) rest[Q[k]] = (rest[Q[k]] || 0) + 1; for (const c in have) if (have[c] + (rest[c] || 0) < 3) return null;
    let runs = 0; for (let k = 0; k < S.length; k++) if (S[k] !== S[k - 1]) runs++; if (runs > (Q.length - i) * 5 + 4) return null; for (const k of places(S, Q[i])) { const w = go(drop(S, k, Q[i]), i + 1); if (w) return [k, ...w]; } bad.add(id); return null; };
  const w = go(S, 0); return w || (n > most ? undefined : null);
}
/** How many of a hundred goes work out for somebody who only ever looks for the next three alike? */
function greedy(r, S, Q, n = 100) { let ok = 0; for (let g = 0; g < n; g++) { let T = S; for (const c of Q) { if (!T) break; const L = places(T, c), A = L.filter(k => T[k] === c && T[k + 1] === c), B = L.filter(k => T[k] === c); T = drop(T, pick(r, A.length ? A : B.length ? B : L), c); } if (!T) ok++; } return ok; }
/** Builds a line backwards, from nobody to everybody: each step puts in a group that one toss sends home, sometimes with others who find each other when they're gone. */
function puzzle(r, V) {
  let best = null; for (let i = 0; i < 260; i++) {
    let S = '', Q = '', dead = 0, way = []; while (Q.length < V.toss && dead < 40) { const c = String(int(r, 1, V.cols)), k = int(r, 0, S.length), u = r(), left = V.toss - Q.length; let g, q = c; if (u < V.two && left > 1) { g = c; q = c + c; } else if (u < V.two + V.chain) { const d = String(1 + (+c + int(r, 0, V.cols - 2)) % V.cols), e = String(1 + (+d + int(r, 0, V.cols - 2)) % V.cols); g = r() < .5 ? d + c + c + d + d : d + d + c + c + d; if (r() < .35 && e !== d) g = r() < .5 ? e + g + e + e : e + e + g + e; } else g = c + c;
      const T = S.slice(0, k) + g + S.slice(k); if (S[k - 1] === g[0] || S[k] === g[g.length - 1] || /(.)\1\1/.test(T) || T.length > V.long) { dead++; continue; } const at = k + g.indexOf(c); let X = T; for (const o of q) X = drop(X, at, o); if (X !== S) { dead++; continue; } S = T; Q = q + Q; way = [...[...q].map(() => at), ...way]; }
    if (Q.length !== V.toss || S.length < V.long * .6) continue; const L = greedy(r, S, Q), off = L < V.luck[0] ? V.luck[0] - L : L > V.luck[1] ? L - V.luck[1] : 0; if (!best || off < best.off) best = { S, Q, off, L, way }; if (!off) break; }
  return best;
}
const FEW = {
  s1: { name: 'Easy', head: 'A set number of tosses', info: 'The line stands still', toss: 5, cols: 3, two: .15, chain: .25, long: 16, luck: [15, 55] },
  s2: { name: 'Hard', info: 'Think about who goes first', toss: 7, cols: 4, two: .2, chain: .35, long: 24, luck: [3, 12] },
  s3: { name: 'Expert', info: 'Every guest is part of a plan', toss: 9, cols: 5, two: .25, chain: .4, long: 30, luck: [0, 2] }
};
for (const [k, v] of Object.entries(FEW)) LV[k] = { ...v, few: true };
LV.endless = { name: 'Endless', head: 'All night long', info: 'Floor after floor, for the best score', endless: true };
function still(r, V) { const q = puzzle(r, V); return { f: pick(r, ['bend', 'heart', 'clover']), m: int(r, 0, 1), few: q.S, toss: q.Q, way: q.way, at: .47, see: 99, place: int(r, 0, 5) }; }

/** The next toss that still gets everyone home: a place, null if there's none left, or undefined if it's hard to say. */
function plan(p, s) { const S = s.L[0].c.join(''); let X = p.few; for (let i = 0; i < s.u; i++) X = drop(X, p.way[i], p.toss[i]); if (X === S) return p.way[s.u]; const w = solve(S, p.toss.slice(s.u), 2e5); return w ? w[0] : w; }
/** The angle that gets a toss to place k, or anywhere that comes to the same thing. */
function toward(q, s, k) { const F = floorOf(q), C = s.L[0].c; let a = k, b = k; while (a > 0 && C[a - 1] === s.k) a--; while (b < C.length && C[b] === s.k) b++; const N = 720, ok = Array.from({ length: N }, (_, i) => { const h = cast(q, s, F, i * 2 * Math.PI / N, s.a); return !!h && h[0] === 0 && h[1] >= a && h[1] <= b; }); let best = -1, top = 0; for (let i = 0; i < N; i++) { let n = 0; while (n < 60 && ok[(i + n) % N] && ok[(i + N - n) % N]) n++; if (n > top) { top = n; best = i; } } return best < 0 ? null : +(best * 2 * Math.PI / N).toFixed(4); }
/* ---------- The Grand Conga: sixty parties in six places. Which floor, and 1 = mirrored, 2 = upside down, 3 = both ---------- */
const TENTS = ['bendT', 'snailT', 'rowsT', 'heartT', 'cloverT', 'swanT'];
/** How fast a line can be on each floor to be about as hard as on the others */
const EASE = { bend: 1, snail: 1.55, rows: 1.05, heart: .98, pipes: 1.05, clover: .85, eight: 1, crown: .72, swan: .74, doors: .35, swirl: 1.02, valley: .44, bendT: .98, snailT: 1.42, rowsT: .75, heartT: .9, cloverT: .76, swanT: .7 };
const TOUR = ['bend snail heart bend1 rows snail1 heart1 clover rows1 snail2', 'swan clover1 rows swan1 bend2 crown swan2 heart2 clover2 swan3', 'bendT snailT rowsT heartT eight cloverT swanT eight1 snailT1 rowsT1', 'pipes crown doors pipes1 eight2 crown1 doors2 swanT1 pipes heartT1', 'valley swirl bendT1 valley1 crown2 swirl1 cloverT1 doors eight3 valley', 'snailT2 swirl pipes1 doors2 swanT2 eight crown1 valley1 snail3 swirl1'].map(L => L.split(' '));
const TIPS = ['Tap where you want to toss. Three alike go home.', 'New: two mats. Tap the empty one to hop over.', 'New: tents. Nobody can be reached in there.', 'New: two lines at once. Watch them both.', 'New: two lines and two mats.', 'New: a sixth kind of guest.'];
function stage(r, num) {
  const i = (num - 1) % 60, P = i / 10 | 0, n = i % 10, u = (P + n / 14) / 5.7, id = TOUR[P][n], m = /\d$/.test(id) ? +id.slice(-1) : 0, f = id.replace(/\d$/, ''), big = n === 9; const cols = i < 3 ? 3 : P < 2 ? 4 : P < 5 || TWO.includes(f) ? 5 : 6;
  return { ...party(r, { f, m, cols, n: Math.round((34 + 50 * u) * (big ? P > 4 ? 1.1 : 1.25 : 1)), v: (.38 + .11 * u) * EASE[f] * (P > 3 && TWO.includes(f) ? big ? .7 : .85 : 1), run: .42 - .13 * u, rich: 12 + Math.round(8 * u), kinds: i < 2 ? [1] : i < 4 ? [1, 3] : i < 7 ? [1, 3, 2] : [1, 2, 3, 4], rush: .3 + .1 * u, mercy: .6 + .25 * u, kind: .45 - .32 * u, see: Math.round((9 - 6 * u) * 10) / 10 }), place: P, r: int(r, 1, 1e9), tip: n || P && !i ? n === 1 && !P ? 'Badges do something special. Send them home and see.' : undefined : TIPS[P] };
}
/* ---------- What's a good toss? For hints, and for trying the levels out ---------- */
/** What happens when a critter flies off at angle a: [line, where it joins] or nothing */
function cast(q, s, F, a, k) { let [x, y] = F.k[k]; const u = Math.cos(a) * .15, v = Math.sin(a) * .15; for (let n = 0; n < 130; n++) { x += u; y += v; if (x < -.5 || y < -.5 || x > W + .5 || y > H + .5) return null; if (s.cup && Math.hypot(x - F.cups[s.cup[0]][0], y - F.cups[s.cup[0]][1]) < .8) return [-1, 0]; const h = bump(s, F, x, y); if (h) return [h[0], h[2] ? h[1] : h[1] + 1]; } return null; }
function worth(q, s, F, h, col) {
  if (!h) return -3; const [l, k] = h; if (l < 0) return 16; const L = s.L[l], C = L.c, n = C.length; let a = k, b = k; while (a > 0 && C[a - 1] === col && (a === k ? true : joined(L, a - 1))) a--; while (b < n && C[b] === col && (b === k ? true : joined(L, b - 1))) b++; if (a < k && b > k && !joined(L, k - 1)) b = k;
  const run = b - a, front = L.x[Math.min(n - 1, k)] / F.len[l]; if (run < 2) return run ? 5 + front * 2 : (k > 0 && k < n && C[k - 1] === C[k] ? -2 : 0) + front;
  let v = 14 + run * 2 + front * 14, i = a - 1, j = b; for (let g = a; g < b; g++) if (L.k[g]) v += 7; while (i >= 0 && j < n && C[i] === C[j]) { const c = C[i]; let w = 0; while (i >= 0 && C[i] === c) { i--; w++; } while (j < n && C[j] === c) { j++; w++; } if (w < 3) { v += 4; break; } v += 12 + w; } return v;
}
/** The best toss right now: { a: angle, swap, hop, v } */
function best(q, s, both = true) {
  const F = floorOf(q); let top = null; F.k.forEach((_, k) => { if (k !== s.a && !both) return; const N = 220, H_ = Array.from({ length: N }, (_, i) => cast(q, s, F, i * 2 * Math.PI / N, k)); for (const swap of q.few ? [0] : [0, 1]) { const col = swap ? s.q : s.k, V = H_.map(h => worth(q, s, F, h, col)); for (let i = 0; i < N; i++) { const p1 = V[(i + N - 1) % N], n1 = V[(i + 1) % N], v = V[i] * .5 + Math.min(p1, V[i]) * .25 + Math.min(n1, V[i]) * .25 - (swap ? .6 : 0) - (k !== s.a ? 4 : 0); if (!top || v > top.v) top = { a: +(i * 2 * Math.PI / N).toFixed(4), swap, hop: k !== s.a, v, l: H_[i] }; } } }); return top;
}
/* ---------- What it looks like ---------- */
const { sprite, stamp, dot, caption, layer, oval, live, many } = ZOG, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); }, TAU = Math.PI * 2, INK = '#2a1726';
const HUE = ['', '#e2334b', '#3d86ea', '#ffcb2b', '#3dad4e', '#9a55d8', '#ff7f1f'], WHO = ['', 'ladybug', 'elephant', 'chick', 'crocodile', 'cat', 'fox'], HATS = ['', 'Slow song', 'Moonwalk', 'Party popper', 'Spotlight'];
const eyes = (x, y, r, px = 0, py = 0) => [['#fff', oval(-x, y, r) + oval(x, y, r)], [INK, oval(-x + px, y + py, r * .58) + oval(x + px, y + py, r * .58)], ['#fff', oval(-x + px - r * .2, y + py - r * .22, r * .2) + oval(x + px - r * .2, y + py - r * .22, r * .2)]];
const base = (col, light) => [[INK, oval(0, 0, 1)], [col, oval(0, 0, .885)], [light, 'M-.7-.28Q-.55-.72-.1-.79Q-.42-.55-.56-.18Q-.68-.14-.7-.28z']];
/* Six guests. Each has a face of its own, not just a color. */
const GUESTS = [null,
  [...base(HUE[1], '#ff8d95'), [INK, 'M-.8-.38A.885.885 0 0 1 .8-.38Q0-.02-.8-.38z'], [INK, oval(-.55, .32, .17) + oval(.55, .32, .17) + oval(0, .66, .15)], ...eyes(.32, -.3, .25), ['#fff', 'M-.24.14Q0 .42.24.14Q0 .24-.24.14z']],
  [...base(HUE[2], '#a5cbff'), ['#8fbdfb', oval(-.62, -.02, .24, .4) + oval(.62, -.02, .24, .4)], ['#ffb7cf', oval(-.63, .02, .13, .25) + oval(.63, .02, .13, .25)], ...eyes(.24, -.26, .2), [INK, 'M-.21.02Q-.25.56-.02.74Q.24.88.42.62L.24.48Q.16.6.1.52Q.18.3.21.02z'], ['#8fbdfb', 'M-.12.06Q-.17.5.02.64Q.2.76.31.63Q.12.68.03.55Q.08.32.12.06z']],
  [...base(HUE[3], '#fff0a8'), ['#e79a10', 'M-.2-.96Q-.12-.7-.02-.62Q-.04-.8.02-1Q.08-.8.06-.62Q.14-.74.24-.92Q.2-.6.04-.5Q-.12-.6-.2-.96z'], ...eyes(.36, -.12, .22), ['#ff9d7a', oval(-.62, .2, .13, .09) + oval(.62, .2, .13, .09)], [INK, 'M-.32.14Q0-.1.32.14Q.16.56 0 .56Q-.16.56-.32.14z'], ['#ff7a1f', 'M-.22.15Q0-.01.22.15Q0 .26-.22.15z'], ['#e05a10', 'M-.16.24Q0 .3.16.24Q.08.47 0 .47Q-.08.47-.16.24z']],
  [...base(HUE[4], '#a4e6a0'), ['#8ddc84', oval(0, .36, .64, .36)], ['#1f6a34', oval(-.18, .16, .07, .05) + oval(.18, .16, .07, .05)], [INK, 'M-.6.36Q0 .66.6.36L.58.45Q0 .76-.58.45z'], ['#fff', 'M-.42.46L-.33.68-.22.54zM.42.46L.33.68.22.54z'], ...eyes(.36, -.34, .26)],
  [...base(HUE[5], '#d3a9f7'), [INK, 'M-.8-.38L-.72-.99-.22-.84zM.8-.38L.72-.99.22-.84z'], ['#ff9fc6', 'M-.68-.5L-.64-.83-.36-.74zM.68-.5L.64-.83.36-.74z'], ['#6d2fa6', 'M-.08-.82H.08L0-.42zM-.32-.72L-.2-.74-.17-.46zM.32-.72L.2-.74.17-.46z'], ...eyes(.34, -.1, .24), ['#ff9fc6', 'M-.12.16H.12L0 .29z'], [INK, 'M-.3.36Q-.14.5 0 .32Q.14.5.3.36L.32.42Q.14.62 0 .44Q-.14.62-.32.42zM-.86.18L-.42.24V.29L-.86.25zM.86.18L.42.24V.29L.86.25zM-.8.48L-.4.38V.43L-.76.55zM.8.48L.4.38V.43L.76.55z']],
  [...base(HUE[6], '#ffc48a'), ['#fff6e6', 'M-.86.1Q-.4-.06-.02.3Q.4-.06.86.1Q.8.88 0 .885Q-.8.88-.86.1z'], [INK, 'M-.84-.32L-.7-.97-.26-.82zM.84-.32L.7-.97.26-.82z'], ['#7a3a1a', 'M-.68-.52L-.6-.8-.4-.72zM.68-.52L.6-.8.4-.72z'], ...eyes(.33, -.14, .2), [INK, oval(0, .28, .17, .12) + 'M-.2.5Q0 .68.2.5L.22.57Q0 .77-.22.57z']]
];
const BADGE = { 1: ['#2f6fd6', 'M-.12.5V-.5L.42-.62V.3A.24.2 0 1 1 .24.12V-.3L.06-.26V.5A.24.2 0 1 1-.12.32z'], 2: ['#8a3fd0', 'M-.1-.5V-.18H.55V.18H-.1V.5L-.62 0z'], 3: ['#e0315a', 'M0-.66L.17-.22.62-.2.27.1.4.56 0 .3-.4.56-.27.1-.62-.2-.17-.22z'], 4: ['#d98a00', oval(0, 0, .26) + 'M-.07-.66H.07V-.38H-.07zM-.07.66H.07V.38H-.07zM-.66-.07V.07H-.38V-.07zM.66-.07V.07H.38V-.07zM-.52-.42L-.42-.52-.22-.32-.32-.22zM.52-.42L.42-.52.22-.32.32-.22zM-.52.42L-.42.52-.22.32-.32.22zM.52.42L.42.52.22.32.32.22z'] };
const BADGES = Object.fromEntries(Object.entries(BADGE).map(([k, [col, d]]) => [k, [[INK, oval(0, 0, 1)], ['#fff', oval(0, 0, .82)], [col, d]]]));
/* The kangaroo, with the pouch in the middle at 0 0 */
const ROO = { back: [[INK, 'M.35.35Q1.02.3 1.3.72Q1.62 1.12 1.86 1Q1.6 1.42 1.12 1.24Q.8 1.12.4.95z'], ['#a8683a', 'M.4.45Q.94.42 1.2.8Q1.38 1.08 1.6 1.12Q1.34 1.22 1.14 1.1Q.84.96.46.85z'], [INK, oval(-.47, 1.02, .5, .21) + oval(.47, 1.02, .5, .21)], ['#c98a58', oval(-.47, 1, .42, .14) + oval(.47, 1, .42, .14)], [INK, 'M0-.92C.8-.9 1.08.1.94.62Q.78 1.08 0 1.08Q-.78 1.08-.94.62C-1.08.1-.8-.9 0-.92z'], ['#b9753f', 'M0-.83C.7-.82.98.1.85.6Q.7.98 0 .98Q-.7.98-.85.6C-.98.1-.7-.82 0-.83z'], ['#f0cfa4', oval(0, .12, .6, .72)]],
  front: [[INK, 'M-.66.02Q0 .34.66.02Q.78.86 0 .9Q-.78.86-.66.02z'], ['#dba772', 'M-.58.13Q0 .42.58.13Q.64.78 0 .81Q-.64.78-.58.13z'], ['#c98a58', 'M-.5.32Q0 .58.5.32L.48.39Q0 .65-.48.39z']],
  head: [[INK, 'M-.2-.32Q-.74-.72-.62-1.3Q-.1-1.1-.05-.34zM.2-.32Q.74-.72.62-1.3Q.1-1.1.05-.34z'], ['#b9753f', 'M-.24-.4Q-.63-.74-.55-1.16Q-.2-.94-.14-.4zM.24-.4Q.63-.74.55-1.16Q.2-.94.14-.4z'], ['#ffb39a', 'M-.28-.48Q-.52-.74-.48-1Q-.28-.8-.24-.48zM.28-.48Q.52-.74.48-1Q.28-.8.24-.48z'], [INK, oval(0, 0, .58, .5)], ['#b9753f', oval(0, 0, .5, .42)], ['#f0cfa4', oval(0, .2, .32, .23)], [INK, oval(0, .08, .13, .09) + 'M-.16.27Q0 .4.16.27L.17.31Q0 .46-.17.31z']] };
const ARM = [[INK, 'M-.14-.1Q.3-.2.44.24Q.4.46.2.4Q.1.14-.14.16z'], ['#a8683a', 'M-.08-.05Q.24-.12.36.24Q.3.36.22.32Q.12.06-.08.09z']];
const CAKE = [[INK, oval(0, .5, 1.05, .42)], ['#fff', oval(0, .46, .97, .34)], ['#ffd9e6', oval(0, .5, .82, .25)], [INK, 'M-.72-.12V.42Q0 .74.72.42V-.12z'], ['#f7b0c8', 'M-.64-.08V.38Q0 .65.64.38V-.08z'], ['#fff', 'M-.64.1Q0 .37.64.1V.22Q0 .5-.64.22z'], [INK, oval(0, -.12, .72, .3)], ['#fff', oval(0, -.13, .64, .23)], ['#e0315a', oval(-.34, -.13, .08) + oval(.34, -.13, .08) + oval(-.16, -.02, .08) + oval(.18, -.01, .08)], [INK, 'M-.09-.7H.09V-.12H-.09z'], ['#3d86ea', 'M-.045-.66H.045V-.14H-.045z'], ['#ffb03a', 'M0-1.02Q.16-.8 0-.68Q-.16-.8 0-1.02z']];
const PLATE = CAKE.slice(0, 3), SLICE = CAKE.slice(3);
const CUP = [[INK, 'M-.62.02H.62L.44.86H-.44z'], ['#ff8a2a', 'M-.51.1H.51L.36.77H-.36z'], ['#ffc27a', 'M-.3.1H-.16L-.13.77H-.22zM.3.1H.16L.13.77H.22z'], [INK, 'M-.74.12Q-.86-.24-.5-.34Q-.48-.68-.12-.7Q0-.98.12-.7Q.48-.68.5-.34Q.86-.24.74.12Q0 .3-.74.12z'], ['#ff9fc6', 'M-.65.05Q-.72-.2-.41-.26Q-.42-.58-.08-.6Q0-.8.08-.6Q.42-.58.41-.26Q.72-.2.65.05Q0 .2-.65.05z'], ['#ffe0ec', 'M-.5-.05Q-.48-.18-.3-.2Q0-.12.3-.24Q.34-.18.3-.12Q-.1.02-.5-.05z'], ['#e0315a', oval(0, -.8, .15)]];
/* Six places to party. floor, a second tone, the way they dance, its edge, footprints, and what's lying around. */
const PLACES = [
  { name: 'The Backyard', a: '#a5d884', b: '#98cf77', way: '#f2dcae', edge: '#a97c4b', foot: '#e0c48d', bits: ['flower', 'flower', 'tuft'] },
  { name: 'The Beach', a: '#f7e3ab', b: '#f1d997', way: '#d49b61', edge: '#8a5a35', foot: '#c08650', bits: ['shell', 'fish', 'shell'] },
  { name: 'The Barn', a: '#cf9a62', b: '#c48e56', way: '#f6d67f', edge: '#8f5a2a', foot: '#e4be60', bits: ['straw', 'straw', 'shoe'] },
  { name: 'The Roller Disco', a: '#3a2f6b', b: '#473a80', way: '#8f7ae0', edge: '#1f1840', foot: '#7a65cc', bits: ['light', 'light', 'light'], dark: true },
  { name: 'The Street Parade', a: '#8fa3b8', b: '#879bb1', way: '#eceff3', edge: '#526579', foot: '#d3dae2', bits: ['paper', 'paper', 'paper'] },
  { name: 'The Royal Ball', a: '#f3e6d3', b: '#e8d6bd', way: '#c2375a', edge: '#d9a43a', foot: '#a92a4b', bits: ['gem', 'gem', 'gem'] }
];
const BITS = { flower: [['#fff', oval(0, -.5, .32) + oval(.48, -.15, .32) + oval(.3, .4, .32) + oval(-.3, .4, .32) + oval(-.48, -.15, .32)], ['#ffc62e', oval(0, 0, .3)]], tuft: [['#7cb95c', 'M-.6.5Q-.5-.1-.7-.5Q-.2-.2-.1.4Q0-.4.1-.8Q.2-.2.2.4Q.4-.1.7-.4Q.5.1.5.5z']], shell: [['#e39a86', 'M0 .6L-.2.45Q-.8.3-.75-.2Q-.4-.7 0-.7Q.4-.7.75-.2Q.8.3.2.45z'], ['#fff0e6', 'M-.04.4L-.42-.35-.3-.42.04.4zM.04.4L.42-.35.3-.42-.04.4zM-.05.4V-.55H.05V.4z']], fish: [['#ff8a5a', 'M0-.8L.22-.22.8-.2.35.16.5.75 0 .4-.5.75-.35.16-.8-.2-.22-.22z']], straw: [['#e9c56a', 'M-.9.1L.8-.3.82-.2-.88.2zM-.6-.4L.7.4.64.5-.66-.3zM-.1-.7L.1.7 0 .7-.2-.68z']], shoe: [['#6b4a35', 'M-.6-.6Q-.9.6 0 .7Q.9.6.6-.6L.35-.5Q.55.35 0 .4Q-.55.35-.35-.5z']], light: [['rgba(255,255,255,.16)', oval(0, 0, .9)], ['rgba(255,255,255,.35)', oval(0, 0, .4)]], paper: [['#ff8fbd', 'M-.9-.6L-.4-.8-.3-.4-.8-.2z'], ['#ffd04a', 'M.3-.7L.8-.5.6-.1.1-.3z'], ['#5fc2e8', 'M-.3.2L.2.1.3.6-.2.7z']], gem: [['#d9b98c', 'M0-.7L.7 0 0 .7-.7 0z'], ['#f3e6d3', 'M0-.4L.4 0 0 .4-.4 0z']] };
const trace = (c, A, a = 0, b = A.length - 1) => { c.beginPath(); a = Math.max(0, Math.round(a)); b = Math.min(A.length - 1, Math.round(b)); c.moveTo(A[a][0], A[a][1]); for (let i = a + 2; i < b; i += 2) c.lineTo(A[i][0], A[i][1]); c.lineTo(A[b][0], A[b][1]); };
const lane = (c, P, A, a, b) => { for (const [col, w] of [['rgba(40,20,40,.16)', 1.36], [P.edge, 1.2], [P.way, 1]]) { c.strokeStyle = col; c.lineWidth = w; trace(c, A, a, b); c.stroke(); } };
const feet = (c, P, A, a, b) => { c.fillStyle = P.foot; for (let i = Math.max(6, a), n = 0; i < b - 6; i += 6, n++) { const [x, y, t] = A[i], e = n % 2 ? .22 : -.22; c.save(); c.translate(x - Math.sin(t) * e, y + Math.cos(t) * e); c.rotate(t); c.beginPath(); c.ellipse(0, 0, .15, .085, 0, 0, TAU); c.ellipse(-.24, 0, .07, .065, 0, 0, TAU); c.fill(); c.restore(); } };
/** The floor under it all. It only has to be drawn once. */
function ground(c, q, P, F) {
  c.fillStyle = P.a; c.fillRect(0, 0, W, H); c.fillStyle = P.b;
  if (P === PLACES[0]) for (let i = 0; i < 7; i += 2) c.fillRect(0, i * 2, W, 2); else if (P === PLACES[1]) { for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse((i * 3.7) % W, (i * 2.3 + .6) % H, .9, .12, 0, 0, TAU); c.fill(); } } else if (P === PLACES[2]) for (let i = 0; i < 10; i++) { c.fillRect(i, 0, .06, H); c.fillRect(i, (i * 5.3) % H, 1, .06); c.fillRect(i, (i * 5.3 + 6.5) % H, 1, .06); } else if (P === PLACES[4]) { for (let i = 0; i < 14; i += 2) c.fillRect(0, i + .9, W, .08); } else for (let y = 0; y < H; y++) for (let x = y % 2; x < W; x += 2) { if (P.dark) c.fillStyle = ['#473a80', '#5a3f86', '#3b4a8c', '#54357a'][(x * 3 + y * 5) % 4]; c.fillRect(x + .03, y + .03, .94, .94); }
  const free = (x, y, d) => F.ways.every(A => A.every((o, i) => i % 3 || Math.hypot(o[0] - x, o[1] - y) > d)) && F.k.every(k => Math.hypot(k[0] - x, k[1] - y) > 1.7) && F.cups.every(k => Math.hypot(k[0] - x, k[1] - y) > .8), put = []; for (let i = 0; i < 160 && put.length < 16; i++) { const x = .4 + (i * 6.18034) % 9.2, y = .4 + (i * 3.7139 + i * i * .37) % 13.2; if (free(x, y, .85) && put.every(o => Math.hypot(o[0] - x, o[1] - y) > 1.3)) put.push([x, y]); } put.forEach(([x, y], i) => stamp(c, BITS[P.bits[i % 3]], x, y, .2 + (i % 3) * .03, i % 2 > 0, i * 1.3 % .6 - .3));
  c.lineCap = 'butt'; c.lineJoin = 'round'; const over = F.dark.filter(d => !d[3]); F.ways.forEach(A => { lane(c, P, A); feet(c, P, A, 0, A.length); }); for (const [l, a, b] of over) bridge(c, P, F, l, a, b);
  F.k.forEach(([x, y]) => { for (const [col, r] of [['rgba(40,20,40,.18)', 1.32], [INK, 1.2], ['#ffefc9', 1.12], ['#e0315a', .98], ['#ffefc9', .78]]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y + .82 + (r > 1.25 ? .1 : 0), r, r * .5, 0, 0, TAU); c.fill(); } });
}
/** Where a line crosses itself, one part goes over the other on a little bridge. */
function bridge(c, P, F, l, a, b) { const A = F.ways[l], m = A[Math.round((a + b) / 2 / STEP)]; let at = 0, d = 9; for (let i = Math.round(b / STEP) + 30; i < A.length; i++) { const e = Math.hypot(A[i][0] - m[0], A[i][1] - m[1]); if (e < d) { d = e; at = i; } } c.lineCap = 'butt'; for (const [col, w, n] of [['rgba(40,20,40,.22)', 1.62, 12], [INK, 1.34, 12], [P.edge, 1.22, 12], [P.way, .98, 14]]) { c.strokeStyle = col; c.lineWidth = w; trace(c, A, at - n, at + n); c.stroke(); } feet(c, P, A, at - 12, at + 14); }
function tent(c, F, l, a, b) { const A = F.ways[l], i = Math.round(a / STEP), j = Math.round(b / STEP); c.lineCap = 'butt'; for (const [col, w] of [['rgba(40,20,40,.2)', 1.6], [INK, 1.44], ['#fff6e6', 1.3]]) { c.strokeStyle = col; c.lineWidth = w; const n = col === '#fff6e6' ? 1 : 0; trace(c, A, i + n, j - n); c.stroke(); } c.strokeStyle = '#e0315a'; c.lineWidth = 1.3; for (let k = i + 1; k < j - 3; k += 8) { trace(c, A, k, Math.min(j - 1, k + 4)); c.stroke(); } c.strokeStyle = 'rgba(40,20,40,.18)'; c.lineWidth = .1; trace(c, A, i + 1, j - 1); c.stroke(); }
/** A guest, leaning a little. There are up to a hundred at once, so each lean is drawn once and then copied, which is a lot quicker than turning them all every time. */
const guest = (c, k, x, y, z = R, turn = 0) => { if (Math.abs(turn) > .2) return stamp(c, GUESTS[k], x, y, z, false, turn); const n = Math.round(turn / .045); sprite(c, 'cg' + k + '_' + n, [-1.08, -1.08, 2.16, 2.16], x, y, z, q => { q.rotate(n * .045); for (const [col, d] of GUESTS[k]) { q.fillStyle = col; q.fill(ZOG.path(d)); } }); };
function roo(c, x, y, z, s, aim, squash, t, sad) {
  const lean = aim === null ? 0 : Math.cos(aim) * .1, up = aim === null ? 0 : Math.sin(aim); c.save(); c.translate(x, y); c.scale(z * (1 + squash * .1), z * (1 - squash * .12)); stamp(c, ROO.back, 0, 0, 1, aim !== null && Math.cos(aim) > 0);
  const hx = lean * 1.6, hy = -1.12 + Math.sin(t * .05) * .025; stamp(c, ROO.head, hx, hy, 1, false, lean); const ex = aim === null ? 0 : Math.cos(aim) * .05, ey = up * .05; for (const e of [-.23, .23]) { dot(c, '#fff', hx + e, hy - .1, .145); if (sad) dot(c, INK, hx + e, hy - .05, .06); else { dot(c, INK, hx + e + ex, hy - .1 + ey, .09); dot(c, '#fff', hx + e + ex - .03, hy - .13 + ey, .03); } }
  if (s.k) guest(c, s.k, 0, -.02 - squash * .3, .46 / 1, lean); stamp(c, ROO.front, 0, 0, 1); stamp(c, ARM, .62, -.18, 1, false, .2 + lean); stamp(c, ARM, -.62, -.18, 1, true, -.2 + lean); c.restore();
}
const angleOf = (F, s, x, y) => { const [a, b] = F.k[s.a]; return Math.hypot(x - a, y - b) < 1.25 ? null : +Math.atan2(y - b, x - a).toFixed(4); }, ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
const CHEERS = ['', '', 'Nice!', 'Conga!', 'Fiesta!', 'Olé!', 'Bonkers!'];
function view(G) {
  const { p } = G, near = (F, s, x, y) => F.k.findIndex((k, i) => i !== s.a && Math.hypot(x - k[0], y - k[1]) < 1.35); let aim = null, mark = null, halt = false, hushed = G.s.t > 0 && !G.s.e, clock = 0, t = 0, squash = 0, leap = 0, fx = [], words = [], said = '', turning = 0, keyed = false, seen = null, party_ = null, F = null, P = null;
  const back = layer(W, H, c => ground(c, party_, P, F)), fresh = () => { party_ = part(p, G.s); F = floorOf(party_); P = PLACES[party_.place || 0]; seen = G.s; };
  /** Dots from the pouch to where a toss would land, and a pale guest in that place. */
  function sight(c, s, a, far, k) {
    const [x, y] = F.k[k], u = Math.cos(a), v = Math.sin(a); let d = .6, h = null; const end = s.aim || far > 20 ? 30 : far; for (; d < end; d += .12) { const X = x + u * d, Y = y + v * d; if (X < 0 || Y < 0 || X > W || Y > H) break; if (d > 1 && (h = bump(s, F, X, Y))) break; }
    const col = P.dark ? '#fff' : INK; for (let e = 1.35; e < d - .3; e += .42) { c.globalAlpha = h || end > 20 ? .8 : .85 * (1 - e / (end + .6)); dot(c, P.dark ? INK : '#fff', x + u * e, y + v * e, .12); dot(c, col, x + u * e, y + v * e, .08); } c.globalAlpha = 1;
    if (h && s.k) { const L = s.L[h[0]], [X, Y] = spot(F.ways[h[0]], L.x[h[1]] + (h[2] ? D : -D) * .62); c.globalAlpha = .55; guest(c, s.k, X, Y, R * .8); c.globalAlpha = 1; c.strokeStyle = P.dark ? '#fff' : INK; c.lineWidth = .07; c.beginPath(); c.arc(X, Y, R * .92, 0, TAU); c.stroke(); }
  }
  const paint = ZOG.sketch(G, W, H, c => {
    const s = G.s; if (s !== seen || !F) fresh(); back(c, String(s.i)); const step = ZOG.still() ? 0 : 1, over = F.dark.filter(d => !d[3]), tents = F.dark.filter(d => d[3]);
    F.ways.forEach((A, l) => { const e = A[A.length - 1], n = s.e === 2 ? Math.max(0, 1 - s.eat / 14) : 1; c.save(); c.translate(e[0], e[1] - .1); stamp(c, PLATE, 0, 0, .82); if (n > .05) stamp(c, SLICE, 0, .4 * (1 - n), .82 * (.3 + .7 * n)); c.restore(); });
    const row = (l, i) => { const L = s.L[l], [x, y] = spot(F.ways[l], L.x[i]), o = L.o[i], g = ease(L.g[i]), sway = step * Math.sin(t * .13 + L.d[i] * 2.1) * .13, X = o && g < 1 ? o[0] + (x - o[0]) * g : x, Y = o && g < 1 ? o[1] + (y - o[1]) * g : y; guest(c, L.c[i], X, Y - step * Math.abs(Math.sin(t * .13 + L.d[i] * 2.1)) * .05, R * 1.01, sway); if (L.k[i]) stamp(c, BADGES[L.k[i]], X + .24, Y - .27, .26); };
    const under = (l, i) => over.some(d => d[0] === l && s.L[l].x[i] > d[1] - 1 && s.L[l].x[i] < d[2] + 1); s.L.forEach((L, l) => { for (let i = L.c.length - 1; i >= 0; i--) if (under(l, i)) row(l, i); }); for (const [l, a, b] of over) bridge(c, P, F, l, a, b);
    s.L.forEach((L, l) => { for (let i = L.c.length - 1; i >= 0; i--) if (L.x[i] > -.6 && !under(l, i)) row(l, i); }); for (const [l, a, b] of tents) tent(c, F, l, a, b);
    if (s.cup) { const [x, y] = F.cups[s.cup[0]], u = s.cup[1]; if (u > 180 || u % 24 > 7) { c.globalAlpha = .9; dot(c, 'rgba(255,255,255,.55)', x, y + .05, .66 + step * Math.sin(t * .09) * .05); c.globalAlpha = 1; stamp(c, CUP, x, y - .02 + step * Math.sin(t * .07) * .05, .5); } }
    const k = s.a, hop = leap > 0 ? leap / 16 : 0, [x, y] = F.k[k], [ox, oy] = F.k[F.k.length > 1 ? 1 - k : k], show = mark ? mark.a : aim; if (!s.e && s.k && show !== null && !hop) sight(c, s, show, p.see || party_.see || 9, mark && mark.hop ? 1 - k : k);
    if (F.k.length > 1 && !s.e) { c.globalAlpha = .75; caption(c, 'Hop', ox, oy + .84, .5, '#fff', INK); c.globalAlpha = 1; }
    const u = ease(1 - hop); roo(c, ox + (x - ox) * u, oy + (y - oy) * u - Math.sin(u * Math.PI) * (hop ? 1 : 0), .9, s, show, squash / 10, step * t, s.e === 2);
    if (!s.e && s.q && !hop) { if (party_.few) for (let i = 0; i + 1 < party_.toss.length - s.u; i++) guest(c, +party_.toss[s.u + 1 + i], x - 1.24 + (i % 5) * .62, y + 1.62 + (i / 5 | 0) * .6, .28); else guest(c, s.q, x + 1.05, y + .72, .29); }
    for (const o of s.f) guest(c, o.c, o.x, o.y, R, t * .25);
    for (const o of fx) { const u = (o.t - (o.wait || 0)) / o.n; if (u < 0) { guest(c, o.c, o.x, o.y); continue; } c.globalAlpha = 1 - u; if (o.k === 'pop') { c.strokeStyle = HUE[o.c]; c.lineWidth = .16 * (1 - u); c.beginPath(); c.arc(o.x, o.y, R * (1 + u * .9), 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) box(c, i % 2 ? HUE[o.c] : '#fff', o.x + Math.cos(i * 1.047 + o.x) * (.3 + u * .75) - .07, o.y + Math.sin(i * 1.047 + o.x) * (.3 + u * .75) + u * u * .4 - .07, .14, .14, .03); } else for (let i = 0; i < 10; i++) dot(c, ['#ffcb2b', '#fff', '#ff9fc6'][i % 3], o.x + Math.cos(i * .628) * (.4 + u * 1.2), o.y + Math.sin(i * .628) * (.4 + u * 1.2), .13 * (1 - u * .5)); c.globalAlpha = 1; }
    for (const o of words) { const u = o.t / o.n; c.globalAlpha = u > .7 ? (1 - u) / .3 : 1; caption(c, o.text, clamp(o.x, ZOG.girth(o.text) * o.z / 2 + .2, W - ZOG.girth(o.text) * o.z / 2 - .2), clamp(o.y - ease(u) * .8, .7, H - .6), o.z * Math.min(1, .5 + o.t / 8), o.col || '#fff', INK); c.globalAlpha = 1; }
    if (s.rest) { caption(c, `Floor ${s.i + 1}`, W / 2, H / 2 - 1.6, 1.3, '#fff', INK); caption(c, P.name, W / 2, H / 2 - .4, .7, '#ffe08a', INK); } if (s.e === 1 && s.l > 14) caption(c, s.got > 1 ? 'What a party!' : 'Cake\'s safe!', W / 2, 2.4, 1.15, '#fff', INK); else if (s.e === 2 && s.l > 20) caption(c, 'There goes the cake!', W / 2, 2.4, .92, '#fff', INK); else if (s.e === 3) caption(c, 'No tosses left!', W / 2, 2.4, 1, '#fff', INK);
    if (hushed && !go.going && !G.won && !s.e) { c.fillStyle = 'rgba(42,23,38,.86)'; c.fillRect(0, 5.9, W, 2.1); caption(c, 'Paused', W / 2, 6.55, .8, '#fff', null); caption(c, 'Tap to go on', W / 2, 7.45, .52, '#ffd7c2', null); }
  }, 2);
  function news(E) {
    for (const [k, x, y, a, b, pts, gap] of E) if (k === 'pop') fx.push({ k, x, y, c: a, t: 0, wait: b * 2, n: 22 }); else if (k === 'burst') { const say = a > 1 ? `${CHEERS[Math.min(6, a)]} ×${a}` : gap ? 'Through the gap!' : b > 5 ? 'Big one!' : ''; if (say) words.push({ text: say, x, y, z: Math.min(1.05, .62 + a * .1), t: 0, n: 62, col: a > 1 ? '#ffe08a' : '#fff' }); if (!p.few) words.push({ text: '+' + pts, x, y: y + (say ? .8 : 0), z: .5, t: 0, n: 44 }); }
      else if (k === 'row') { if (!p.few) words.push({ text: `${a} in a row! +${b}`, x: Math.max(2.2, Math.min(W - 2.2, x)), y: y - 1, z: .5, t: 0, n: 60, col: '#a6f0c0' }); }
      else if (k === 'gift') { fx.push({ k: 'cup', x, y, t: 0, n: 30 }); words.push({ text: HATS[a] + '!', x, y: y - .7, z: .66, t: 0, n: 80, col: '#ffe08a' }); } else if (k === 'cup') { fx.push({ k, x, y, t: 0, n: 34 }); words.push({ text: 'Cupcake! +100', x: Math.max(2.4, Math.min(W - 2.4, x)), y: y - .3, z: .8, t: 0, n: 70, col: '#ffb3d1' }); } else if (k === 'new') fx.push({ k, x, y, t: 0, n: 26 });
  }
  function step(dt) {
    const s0 = G.s; if (halt = !!mark && !s0.e) { t += 1; return paint(); } if (turning) { keyed = true; aim = (aim === null ? -Math.PI / 2 : aim) + turning * dt * 1.9; }
    clock += dt; while (clock > 1 / 60) { clock -= 1 / 60; go.mark(); t++; const s = G.s; if (s !== seen) fresh(); const n = s.shots; news(tick(party_, s)); if (s.shots > n) squash = 10; if (squash) squash--; if (leap) leap--; fx = fx.filter(o => ++o.t < o.n + (o.wait || 0)); words = words.filter(o => ++o.t < o.n);
      if (p.endless && s.e === 1 && s.l > 70) { s.i++; fresh(); open(party_, s); s.rest = REST; aim = null; G.live(); }
      if (s.e && p.endless) G.rec.peak = Math.max(G.rec.peak || 0, s.score); if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    const s = G.s, sig = [s.e, left(p, s), s.got, s.score, !!s.cup, !!s.slow, !!s.back, !!s.aim, s.u, s.i, close(p, s)].join(); if (sig !== said) { said = sig; const h = G.hint; G.live(); if (h && h.a !== undefined) G.hint = h; } go.show(paint, clock);
  }
  const go = live(G, step, () => { hushed = true; paint(); }, s => [...s.L.map(L => [L.x, ...L.x.keys(), { tag: L.v }]), ...s.f.map(o => [o, 'x', 'y'])]), wake = () => { if (go.going) return false; const was = hushed; hushed = false; go.begin(); return was; };
  const unhint = () => { if (G.hint || mark) { mark = G.hint = null; G.live(); } }, fire = a => { const s = G.s; if (a === null || s.e || s.rest || !s.k) return; unhint(); s.want = a; }, swap = () => { const s = G.s; if (s.e || party_.few || !s.q) return; unhint(); [s.k, s.q] = [s.q, s.k]; s.swaps = (s.swaps || 0) + 1; squash = 6; }, hop = () => { const s = G.s; if (s.e || F.k.length < 2 || leap) return; unhint(); s.a ^= 1; s.hop = 16; leap = 16; s.hops = (s.hops || 0) + 1; aim = null; };
  return {
    w: W, h: H, step, draw() { const h = G.hint; mark = h && h.a !== undefined ? h : null; if (h) hushed = false; if (G.s !== seen) fresh(); if (!hushed) go.begin(); paint(); },
    tap(x, y) { if (wake()) return; const s = G.s; if (s.e) return; if (near(F, s, x, y) >= 0) return hop(); const a = angleOf(F, s, x, y); if (a === null) return swap(); aim = ZOG.mouse() ? a : null; fire(a); },
    drag(x, y, x0, y0, first) { if (first && wake()) return true; if (first) unhint(); aim = angleOf(F, G.s, x, y); keyed = false; if (!go.going) paint(); return true; },
    drop(x, y) { const a = aim; aim = null; if (a !== null) fire(angleOf(F, G.s, x, y)); },
    hover(x, y) { if (keyed && x === null) return; keyed = false; aim = x === null || near(F, G.s, x, y) >= 0 ? null : angleOf(F, G.s, x, y); },
    steer(x, y) { if (x || y) wake(); turning = x; if (y < 0) fire(aim === null ? -Math.PI / 2 : aim); else if (y > 0) swap(); },
    key(k) { if (k === ' ' || k === 'Enter') { if (!wake()) fire(aim === null ? -Math.PI / 2 : aim); return true; } if (k === 'x' || k === 'X' || k === 'Tab') { if (F.k.length > 1) hop(); else swap(); return true; } return false; }
  };
}
const ROUNDS = new Map(), GRAND = 'tour';
/** What's going on right now: in Endless, every floor is a new party. */
function part(p, s) { if (!p.endless) return p; const k = p.seed + ':' + s.i; let q = ROUNDS.get(k); if (!q) { if (ROUNDS.size > 9) ROUNDS.clear(); ROUNDS.set(k, q = nightly(p.seed, s.i)); } return q; }
/** The floors of Endless: faster, longer, and with more kinds of guests as the night goes on. */
function nightly(seed, i) { const r = ZOG.rng(seed + i * 7919), u = Math.min(1, i / 14), two = i > 4 && i % 3 === 2, L = two ? TWO : ONE.concat(i > 3 ? TENTS : []), f = pick(r, L); return { ...party(r, { f, m: int(r, 0, 1), cols: i < 3 ? 4 : i < 9 ? 5 : 6, n: Math.round(40 + 60 * u), v: (.42 + .36 * u) * EASE[f], run: .4 - .18 * u, rich: 13 + Math.round(8 * u), rush: .32 + .1 * u, mercy: .6 + .3 * u, kind: .4 - .28 * u, see: 8 - 5 * u }), place: i % 6 }; }
function make(r, level, breathe, num) {
  const V = LV[level]; if (level === GRAND) return stage(r, num); if (V.few) return still(r, V); if (V.endless) return { endless: true, seed: int(r, 1, 1e9) }; const f = V.L[int(r, 0, V.L.length - 1)]; return { ...party(r, { ...V, f, m: int(r, 0, 1), v: V.v * EASE[f] * (level !== 'expert' && TWO.includes(f) ? .85 : 1) }), place: int(r, 0, 5), r: int(r, 1, 1e9) };
}
const start = p => { const s = blank(p.r || p.seed || 1); open(part(p, s), s); return s; }, left = (p, s) => { const q = part(p, s); return s.L.reduce((n, L, l) => n + L.c.length + (q.q ? q.q[l].length - L.n : 0), 0); }, close = (p, s) => { const F = floorOf(part(p, s)); return s.L.some((L, l) => L.x.length && L.x[0] > F.len[l] * .8); };
const won = (p, s) => !p.endless && s.e === 1 && s.l >= CHEER, lost = (p, s) => s.e > 1 && s.l >= (s.e === 2 ? SAD : 60) ? p.endless ? `They found the cake on floor ${s.i + 1}. You scored ${s.score}.` : s.e === 2 ? 'The line got to the cake, and it was gone in one bite.' : `No tosses left, and ${many(left(p, s), 'guest')} still dancing.` : false;
function hint(p, s) {
  const q = part(p, s); if (s.e || s.rest) return { text: 'Wait for the next floor.' }; if (p.few) { if (busy(s) || !s.k) return { text: 'Wait until everyone stands still.' }; const k = plan(p, s); if (k === null) return { text: 'There\'s no way to send everyone home from here any more.', label: 'Start over', act: s => { const n = start(p); for (const k of Object.keys(s)) delete s[k]; Object.assign(s, n); } }; const a = k === undefined ? null : toward(q, s, k), b = a === null ? best(q, s) : { a }; return { a: b.a, unsure: k === undefined, label: 'Toss', text: k === undefined ? `I\'m not sure there\'s still a way from here, but try the ${WHO[s.k]} here.` : `Toss the ${WHO[s.k]} here.`, act: s => toss(q, s, b.a) }; }
  const b = best(q, s); if (!b || !b.l) return { text: 'Wait until they\'re on the dance floor.' }; const who = WHO[b.swap ? s.q : s.k];
  return { a: b.a, swap: b.swap, hop: b.hop, label: 'Toss', text: b.l[0] < 0 ? 'Get the cupcake while it\'s there.' : `${b.hop ? 'Hop over, then toss' : b.swap ? 'Swap first, then toss' : 'Toss'} the ${who} here.`, act: s => { if (b.hop) s.a ^= 1; if (b.swap) [s.k, s.q] = [s.q, s.k]; toss(q, s, b.a); } };
}
/** The points it takes for two stars, and for three. They go by how many guests there are. */
/** In the still parties, who's left in the pouch, in the order they come: "4 tosses left: ladybug, ladybug, elephant, cat." */
const line_up = (p, s) => { const L = [...p.toss.slice(s.u)].map(c => WHO[c]); return L.length ? `${many(L.length, 'toss', 'tosses')} left: ${L.join(', ')}.` : 'No tosses left.'; };
const marks = p => { const n = p.q.reduce((n, L) => n + L.length, 0) * 10; return [2.2, 3].map(k => Math.round(n * k / 50) * 50); }, rated = (p, s) => p.few ? 3 : 1 + marks(p).filter(m => s.score >= m).length;
ZOG.add({
  id: 'congaroo', name: 'Congaroo', kind: 'Match and toss', noTime: true, noBack: true, retry: true, unit: 'party', tags: ['Limited'],
  goal: 'A conga line is dancing straight for the cake. Toss guests out of your pouch, get three alike together, and send them home before they get there.',
  theme: { bg: '#fff1dc', rise: '#ffdcae', line: '#dba45e', text: '#3a1b2a', dim: '#6d4a50', hot: '#b3204d', ink: '#ffffff' }, art: '',
  keys: 'The mouse aims, a click tosses, and a click on the kangaroo swaps. Or use the left and right arrows to aim, up or space to toss, down to swap, and X to hop.',
  rules: ['Tap where you want to toss. Or slide your finger to aim, and let go.', 'Get <b>three or more</b> alike next to each other, and they go home.', 'When the guests on both sides of a gap are alike, they call each other back together. That can set off one group after another.', 'Tap the kangaroo to <b>swap</b> with the guest waiting next. Slide back onto the kangaroo if you change your mind.', 'Some guests wear a badge. Send them home for a <b>slow song</b>, a <b>moonwalk</b> that takes everyone backwards, a <b>party popper</b> that clears everyone nearby, or a <b>spotlight</b> that shows exactly where you\'re aiming.', 'Two <b>cupcakes</b> show up in every party, but not for long. Each is worth 100 points.', 'Every guest is worth 10 points. The second group in a chain counts double, the third one triple, and so on. There\'s more for tossing through a gap, for getting one group after another without a miss, and for keeping the line far from the cake. Good scores earn two or three stars.', 'On some floors there are two mats. Tap the empty one to <b>hop</b> over.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, little: v.little, ...(v.endless ? { best: n => n ? `best: ${n}` : '' } : {}), ...(v.stages ? { stages: true, last: v.stages, ahead: 2 } : {}) }])),
  make, start, won, lost, view, hint, rev: 1, land: c => PLACES[c].name, stars: (p, s) => rated(p, s), clock: (p, s) => p.few ? '' : `${s.score} pts`,
  rate: (p, s) => p.endless ? 0 : p.few ? [3, ''] : [rated(p, s), `It takes ${marks(p)[1]} points for all three stars.`],
  miles: (p, s) => p.endless && [s.score, [1000, 2500, 4500, 7000, 10000, 13500], n => `at ${n.toLocaleString('en-US')} points`],
  extra: (p, s) => `${p.few ? '' : `${s.score} points${s.safe ? `, ${s.safe} for the safe cake` : ''}. `}${many(s.pops, 'guest')} home in ${many(s.shots, 'toss', 'tosses')}${s.top > 2 ? `, longest chain ${s.top}` : ''}.`,
  status: (p, s, G) => s.e === 1 ? 'Everyone went home happy!' : s.e === 2 ? 'Oh no, they found the cake!' : p.few ? `${many(left(p, s), 'guest')} to go. ${line_up(p, s)}` : s.cup ? 'A cupcake! Hit it before it\'s gone.' : close(p, s) ? 'They can smell the cake!' : s.back ? 'Everybody\'s moonwalking!' : s.slow ? 'A slow song is playing.' : s.aim ? 'The spotlight shows where you\'re aiming.' : !s.shots ? p.tip || 'Tap where you want to toss.' : p.endless ? `Floor ${s.i + 1}. Best score: ${G ? G.rec.peak || 0 : 0}.` : `${left(p, s)} to go. ${s.score < marks(p)[0] ? `Two stars from ${marks(p)[0]} points.` : s.score < marks(p)[1] ? `Three stars from ${marks(p)[1]} points.` : 'Three stars, if the cake makes it!'}`
});
ZOG.get('congaroo').parts = { LV, FLOORS, ONE, TWO, floorOf, spot, open, tick, toss, best, party, blank, part, make, start, bump };
{ const put = (a, x, y, z, t = 0) => `<g transform="translate(${x} ${y}) rotate(${t}) scale(${z})">${ZOG.svg(a)}</g>`, G_ = (k, x, y, t) => put(GUESTS[k], x, y, 8.6, t), eye = (x, y) => ZOG.svg([['#fff', oval(x, y, .145)], [INK, oval(x + .03, y + .02, .09)], ['#fff', oval(x, y - .02, .03)]]);
  ZOG.get('congaroo').art = '<rect width="120" height="90" fill="#a5d884"/><path d="M0 0H120V15H0zM0 30H120V45H0zM0 60H120V75H0z" fill="#98cf77"/>' + [['#a97c4b', 23], ['#f2dcae', 19]].map(([c, w]) => `<path d="M-6 31Q14 18 34 19T74 21 106 38 104 62 90 70" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('') + G_(1, 3, 25.500, -8) + G_(3, 20, 20, 6) + G_(2, 37.500, 19, -5) + G_(2, 55, 20, 7) + G_(4, 72.500, 21, -6) + G_(5, 90, 25.500, 8) + G_(6, 104, 36, -6)
    + put(CAKE, 88, 67, 11) + `<g transform="translate(46 62) scale(15)">${ZOG.svg(ROO.back)}<g transform="translate(.12 -1.12) rotate(5)">${ZOG.svg(ROO.head)}${eye(-.21, -.1)}${eye(.25, -.1)}</g><g transform="translate(0 -.02) scale(.46)">${ZOG.svg(GUESTS[2])}</g>${ZOG.svg(ROO.front)}<g transform="translate(.62 -.18) rotate(15)">${ZOG.svg(ARM)}</g><g transform="translate(-.62 -.18) scale(-1 1) rotate(15)">${ZOG.svg(ARM)}</g></g>` + '<g fill="#fff"><circle cx="66" cy="40" r="1.800"/><circle cx="70" cy="33" r="1.600"/><circle cx="62" cy="47" r="2"/></g>'; }
}
