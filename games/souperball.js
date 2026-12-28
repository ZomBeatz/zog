/* Souperball: tomatoes, peas, lemons and blueberries hang from strings of sausages. Snip them so everything rolls into its own soup. */
{
const { rng, int, pick, many, range, shuffle } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v)), SEC = 60, TAU = Math.PI * 2, n3 = v => +v.toFixed(3);
/* The kitchen is W by H. R = how big the food is, LINE = how high the pots' rims are, POT = half a pot's width, TH = half a shelf's thickness */
const W = 10, H = 15, R = .42, G9 = 13 / 3600, LINE = 12.5, POT = 1, TH = .13, CHEER = 80, SAD = 45, FLIP = 26, TOAST = 36, NAB = .82;
/* A kitchen: foods [x, y, color], links = the sausage strings { a: [x, y], to: 'b' (food i) or 'f' (flap i), i, l, j } (j = hanging from food j in place of a hook), boards [x, y, x, y, kind], flaps [hinge x, y, length, angle, angle once it's down], toast = toasters [x, y, vx, vy], pots [x, color], plan = [tick, link], stars = what to pick up on the way [x, y] */
const WOOD = 0, JELLY = 1, RIGHT = 2, LEFT = 3;
const FOODS = ['tomato', 'pea', 'lemon', 'blueberry'], PLANTS = ['apple', 'pear', 'orange', 'plum', 'carrot', 'potato', 'beet', 'radish'], called = (p, i) => p.who ? PLANTS[p.who[i]] : FOODS[p.foods[i][2]]; // the first four plants grow on trees

/* ---------- What happens ---------- */
/* x y vx vy = the foods, z = 1 while one hasn't moved yet, o = where each ended up: 0 on its way, k + 1 = in pot k, -1 = on the floor. on = which strings still hold, f = how far each flap has dropped, h = which toaster holds each food, c = for how much longer, k = snips, n = for how long nothing has moved, e = 1 all done, 2 in the wrong soup, 3 on the floor */
const start = p => ({ t: 0, x: p.foods.map(o => o[0]), y: p.foods.map(o => o[1]), vx: p.foods.map(() => 0), vy: p.foods.map(() => 0), z: p.foods.map(() => 1), o: p.foods.map(() => 0), q: p.foods.map(() => 0), r: p.foods.map(() => 0), h: p.foods.map(() => 0), c: p.foods.map(() => 0), on: p.links.map(() => 1), f: p.flaps.map(() => 0), k: 0, e: 0, l: 0, w: -1, j: 0, n: 0, g: (p.stars || []).map(() => 0) });
const copy = s => { const n = { ...s }; for (const k in n) if (Array.isArray(n[k])) n[k] = n[k].slice(); return n; };
const ease = u => u * u * (3 - 2 * u), flapAt = (o, f) => { const a = o[3] + (o[4] - o[3]) * ease(Math.min(1, f / FLIP)); return [o[0], o[1], o[0] + Math.cos(a) * o[2], o[1] + Math.sin(a) * o[2]]; };
const HUNG = new WeakMap(), hung = (o, f) => { if (f && f < FLIP) return flapAt(o, f); let q = HUNG.get(o); if (!q) HUNG.set(o, q = [flapAt(o, 0), flapAt(o, FLIP)]); return q[f ? 1 : 0]; }; // a flap hardly ever moves
/** Where the two ends of a string are */
const ends = (p, s, c) => { const a = c.j === undefined ? c.a : [s.x[c.j], s.y[c.j]]; if (c.to === 'b') return [a, [s.x[c.i], s.y[c.i]]]; const F = flapAt(p.flaps[c.i], s.f[c.i]); return [a, [F[2], F[3]]]; };
function wake(p, s, i) { if (!s.z[i]) return; s.z[i] = 0; p.links.forEach((c, k) => { if (s.on[k] && c.j !== undefined) { if (c.j === i) wake(p, s, c.i); if (c.i === i) wake(p, s, c.j); } }); }
function snip(p, s, k) { if (s.e || !s.on[k]) return false; s.on[k] = 0; s.k++; s.did = (s.did || '') + k + ' '; s.at = s.t; const c = p.links[k]; if (c.to === 'b') { wake(p, s, c.i); if (c.j !== undefined) wake(p, s, c.j); } else { s.f[c.i] = 1; for (let i = 0; i < s.x.length; i++) { const F = flapAt(p.flaps[c.i], 0); if (s.z[i] && gap(F, s.x[i], s.y[i]) < R + TH + .1) wake(p, s, i); } } return true; }
function gap(b, x, y) { const dx = b[2] - b[0], dy = b[3] - b[1], u = near(((x - b[0]) * dx + (y - b[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - b[0] - u * dx, y - b[1] - u * dy); }
function bump(s, i, b, kind) {
  const X = s.x[i], Y = s.y[i], m0 = R + TH; if (X < (b[0] < b[2] ? b[0] : b[2]) - m0 || X > (b[0] > b[2] ? b[0] : b[2]) + m0 || Y < (b[1] < b[3] ? b[1] : b[3]) - m0 || Y > (b[1] > b[3] ? b[1] : b[3]) + m0) return false; const dx = b[2] - b[0], dy = b[3] - b[1], u = near(((s.x[i] - b[0]) * dx + (s.y[i] - b[1]) * dy) / (dx * dx + dy * dy), 0, 1), nx = s.x[i] - b[0] - u * dx, ny = s.y[i] - b[1] - u * dy, d2 = nx * nx + ny * ny, m = R + TH; if (d2 >= m * m || d2 === 0) return false;
  const d = Math.sqrt(d2), ax = nx / d, ay = ny / d; s.x[i] += ax * (m - d); s.y[i] += ay * (m - d); const v = s.vx[i] * ax + s.vy[i] * ay; if (v < 0) { const k = kind === JELLY && v < -.02 ? -v + Math.max(.115, -v * .72) : -v * (v < -.03 ? 1.22 : 1); s.vx[i] += ax * k; s.vy[i] += ay * k; } if (kind > 1 && ay < -.3) s.vx[i] += ((kind === RIGHT ? .042 : -.042) - s.vx[i]) * .12; return true;
}
/** Food that isn't going to land in a pot bounces off its rim and its side. If it comes to rest between two pots, it drops down in front of them. */
function rims(p, s, i) {
  const at = s.x[i] + s.vx[i] * near((LINE - s.y[i]) / Math.max(s.vy[i], .02), 0, 4); if (s.r[i] > 24 || p.pots.some(o => Math.abs(o[0] - at) < POT)) return; let hit = false;
  for (const [x] of p.pots) for (const q of [-1, 1]) if (bump(s, i, [x + q * 1.13, LINE + .36, x + q * 1.2, LINE + .4], WOOD) || bump(s, i, [x + q * .95, LINE + .6, x + q * .86, LINE + 1.9], WOOD)) hit = true; if (hit) s.r[i]++;
}
/** The sides of a toaster, and its lid while there's something in it */
const SIDES = new WeakMap(), sides = o => { let q = SIDES.get(o); if (!q) SIDES.set(o, q = [[o[0] - .82, o[1] + .3, o[0] - .82, o[1] + 1.2], [o[0] + .82, o[1] + .3, o[0] + .82, o[1] + 1.2], [o[0] - .6, o[1] + .2, o[0] + .6, o[1] + .2]]); return q; };
function toasters(p, s) {
  for (let i = 0; i < s.x.length; i++) if (s.h[i]) { if (--s.c[i] <= 0) { const o = p.toast[s.h[i] - 1]; s.h[i] = 0; s.x[i] = o[0]; s.y[i] = o[1] - .35; s.vx[i] = o[2]; s.vy[i] = o[3]; s.j++; s.pop = p.toast.indexOf(o) + 1; s.pt = s.t; } } else if (!s.o[i]) for (let k = 0; k < p.toast.length; k++) {
    const o = p.toast[k], full = s.h.includes(k + 1); if (Math.abs(s.x[i] - o[0]) > 1.5 || Math.abs(s.y[i] - o[1]) > 2) continue;
    if (!full && !s.z[i] && s.vy[i] > 0 && Math.abs(s.x[i] - o[0]) < .66 && s.y[i] > o[1] - .25 && s.y[i] < o[1] + .5) { s.h[i] = k + 1; s.c[i] = TOAST; s.x[i] = o[0]; s.y[i] = o[1] + .25; s.vx[i] = s.vy[i] = 0; break; }
    const S = sides(o); bump(s, i, S[0], WOOD); bump(s, i, S[1], WOOD); if (full) bump(s, i, S[2], WOOD);
  }
}
const NONE = [], NEAR = [], PAIR = [], TIES = [];
/** One sixtieth of a second */
function tick(p, s, land) {
  s.t++; s.n = calm(p, s) ? s.n + 1 : 0; const n = s.x.length; for (let i = 0; i < s.f.length; i++) if (s.f[i] && s.f[i] < FLIP) s.f[i]++; if (s.e) s.l++; let busy = false; for (let i = 0; i < n; i++) if (!s.z[i] && !s.o[i]) busy = true; if (!busy) return;
  // only what's close by this tick needs a closer look
  const F = p.flaps.length ? p.flaps.map((o, i) => hung(o, s.f[i])) : NONE, X = s.x, Y = s.y, nb = p.boards.length, L = NEAR, P = PAIR, K = TIES; let nl = 0, np = 0, nk = 0; for (let k = 0; k < p.links.length; k++) { const c = p.links[k]; if (s.on[k] && c.to === 'b' && !s.z[c.i] && !s.o[c.i]) K[nk++] = k; }
  for (let i = 0; i < n; i++) if (!s.o[i] && !s.h[i]) { const x = X[i], y = Y[i]; for (let j = i + 1; j < n; j++) if (!s.o[j] && !s.h[j] && !(s.z[i] && s.z[j]) && Math.abs(X[j] - x) < 1.4 && Math.abs(Y[j] - y) < 1.4) { P[np++] = i; P[np++] = j; } if (s.z[i]) continue; for (let k = 0; k < nb + F.length; k++) { const b = k < nb ? p.boards[k] : F[k - nb]; if (x > (b[0] < b[2] ? b[0] : b[2]) - 1 && x < (b[0] > b[2] ? b[0] : b[2]) + 1 && y > (b[1] < b[3] ? b[1] : b[3]) - 1 && y < (b[1] > b[3] ? b[1] : b[3]) + 1) { L[nl++] = i; L[nl++] = k; } } }
  for (let h = 0; h < 2; h++) {
    for (let i = 0; i < n; i++) if (!s.z[i] && !s.o[i] && !s.h[i]) { s.vy[i] += G9 / 2; s.vx[i] *= .9997; s.x[i] += s.vx[i] / 2; s.y[i] += s.vy[i] / 2; }
    for (let q = 0; q < 3; q++) {
      for (let u = 0; u < nk; u++) { const c = p.links[K[u]], i = c.i, j = c.j, x = j === undefined ? c.a[0] : s.x[j], y = j === undefined ? c.a[1] : s.y[j], dx = s.x[i] - x, dy = s.y[i] - y, d = Math.sqrt(dx * dx + dy * dy); if (d <= c.l) continue; const ax = dx / d, ay = dy / d; if (j === undefined) { s.x[i] = x + ax * c.l; s.y[i] = y + ay * c.l; const v = s.vx[i] * ax + s.vy[i] * ay; if (v > 0) { s.vx[i] -= v * ax; s.vy[i] -= v * ay; } } else { const m = (d - c.l) / 2; s.x[i] -= ax * m; s.y[i] -= ay * m; s.x[j] += ax * m; s.y[j] += ay * m; const v = ((s.vx[i] - s.vx[j]) * ax + (s.vy[i] - s.vy[j]) * ay) / 2; if (v > 0) { s.vx[i] -= v * ax; s.vy[i] -= v * ay; s.vx[j] += v * ax; s.vy[j] += v * ay; } } }
      for (let u = 0; u < np; u += 2) { const i = P[u], j = P[u + 1], dx = s.x[j] - s.x[i], dy = s.y[j] - s.y[i], d2 = dx * dx + dy * dy; if (d2 >= 4 * R * R || !d2) continue; wake(p, s, i); wake(p, s, j); const d = Math.sqrt(d2), ax = dx / d, ay = dy / d, m = R - d / 2; s.x[i] -= ax * m; s.y[i] -= ay * m; s.x[j] += ax * m; s.y[j] += ay * m; const v = (s.vx[j] - s.vx[i]) * ax + (s.vy[j] - s.vy[i]) * ay; if (v < 0) { const k = v * .9; s.vx[i] += k * ax; s.vy[i] += k * ay; s.vx[j] -= k * ax; s.vy[j] -= k * ay; if (v < -.02) s.bang = s.t; } }
      for (let u = 0; u < nl; u += 2) { const i = L[u], k = L[u + 1]; if (k >= nb) { if (bump(s, i, F[k - nb], WOOD) && s.hit) s.hit[k]++; } else { const b = p.boards[k]; if (bump(s, i, b, b[4])) { if (s.hit) s.hit[k]++; if (b[4] === JELLY) { s.jig = k + 1; s.jt = s.t; } } } }
    }
  }
  if (p.toast.length) toasters(p, s);
  if (!land) for (let i = 0; i < n; i++) if (!s.o[i] && !s.z[i] && s.y[i] > LINE - .3) rims(p, s, i);
  for (let i = 0; i < n; i++) if (!s.o[i]) {
    if (s.y[i] > LINE) { if (land) { s.o[i] = -1; land[i] = s.x[i]; continue; } let k = -1; for (let j = 0; j < p.pots.length; j++) if (Math.abs(p.pots[j][0] - s.x[i]) < POT) k = j; if (k >= 0) { s.o[i] = k + 1; s.q[i] = s.t; if (p.pots[k][1] !== p.foods[i][2]) { s.e = s.e || 2; s.w = k; } } else if (s.y[i] > H - .7) { s.o[i] = -1; s.q[i] = s.t; s.y[i] = H - .7; s.e = s.e || 3; } }
    if (s.x[i] < -R || s.x[i] > W + R) { s.o[i] = -1; s.q[i] = s.t; if (land) { land[i] = NaN; } else s.e = s.e || 3; }
  }
  if (p.stars && !s.e) for (let k = 0; k < p.stars.length; k++) if (!s.g[k]) { const [a, b] = p.stars[k]; for (let i = 0; i < n; i++) if (!s.z[i] && !s.o[i] && !s.h[i] && Math.abs(s.x[i] - a) < NAB && Math.abs(s.y[i] - b) < NAB && Math.hypot(s.x[i] - a, s.y[i] - b) < NAB) { s.g[k] = s.t; break; } }
  if (!s.e && !land && s.o.every(v => v > 0)) s.e = 1;
}
/** Is there nothing left to wait for? */
const calm = (p, s) => { for (let i = 0; i < s.x.length; i++) if (!s.z[i] && !s.o[i] && (s.h[i] || Math.abs(s.vx[i]) + Math.abs(s.vy[i]) > .004)) return false; return true; };
/** Plays a plan, each snip a little late when `late` says so. */
function follow(p, plan, late, hit) { const s = start(p); let k = 0; if (hit) s.hit = hit; const last = plan.length ? plan[plan.length - 1][0] : 0; while (s.t < last + 900 && !s.e) { while (k < plan.length && s.t >= plan[k][0] + (late ? late[k] : 0)) { snip(p, s, plan[k][1]); k++; } tick(p, s); } return s; }
const SLIPS = (() => { const r = rng(91); return range(12).map(() => range(14).map(() => Math.round((r() + r() + r() - 1.5) * 9))); })(), sure = (p, plan, need = 0) => { let n = 0, bad = 0; for (const L of SLIPS) { if (follow(p, plan, L).e === 1) n++; else if (++bad > 12 - need) break; } return n; };
/** Someone who snips whatever, whenever. Gives what they did if it worked. */
function monkey(p, r, s = start(p), max = p.most || 99) { const way = []; let next = s.t + (s.k ? int(r, 60) : 6); const end = s.t + 1500; while (s.t < end && !s.e) { if (s.t >= next) { const L = []; if (s.k < max) for (let i = 0; i < s.on.length; i++) if (s.on[i] && !(p.links[i].to === 'b' && s.o[p.links[i].i])) L.push(i); if (L.length) { const i = pick(r, L); way.push([s.t, i]); snip(p, s, i); } else if (calm(p, s)) return null; next = s.t + 5 + (r() < .4 ? int(r, 45) : int(r, 220)); } tick(p, s); } return s.e === 1 ? way : null; }

/* ---------- Setting up the kitchen ---------- */
/* A kitchen grows around the food: each bit of food is hung up, followed on its way down, and led to its own pot by whatever is put in its way. So nothing hangs about without a purpose, and everything sits on a grid of half steps. */
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), snap = v => Math.round(v * 2) / 2, SPOTS = [0, [[5], [2.5], [7.5], [3.5], [6.5]], [[2.5, 7.5], [1.5, 8.5], [2.5, 7.5], [3, 7], [1.5, 5.5], [4.5, 8.5]], [[1.5, 5, 8.5], [1.5, 5, 8.5], [2, 5, 8]], [[1.25, 3.75, 6.25, 8.75]]];
const solid = p => [...p.boards, ...p.flaps.map(o => flapAt(o, 0)), ...p.flaps.map(o => flapAt(o, FLIP))], hooks = p => p.links.filter(c => c.a).map(c => c.a);
/** The straight line of a string, before anything moves, and is a spot clear of all of them? */
const seg = (p, c) => { const a = c.a || p.foods[c.j], F = c.to === 'f' && flapAt(p.flaps[c.i], 0), b = F ? [F[2], F[3]] : p.foods[c.i]; return [a[0], a[1], b[0], b[1]]; }, aloof = (p, x, y, d) => p.links.every(c => gap(seg(p, c), x, y) > d);
/** Is there room for a bit of food here? own = the shelf it sits on */
const roomy = (p, x, y, own) => x >= .75 && x <= W - .75 && y >= 1.4 && y <= 10.5 && p.foods.every(o => far(o, [x, y]) > 1.35) && hooks(p).every(o => far(o, [x, y]) > .95) && solid(p).every(b => b === own || gap(b, x, y) > .98) && p.toast.every(o => far([o[0], o[1] + .4], [x, y]) > 1.9) && aloof(p, x, y, .62);
const hookable = (p, x, y) => x >= .5 && x <= W - .5 && y >= .5 && y <= 9 && hooks(p).every(o => far(o, [x, y]) >= 1) && p.foods.every(o => far(o, [x, y]) > .95) && solid(p).every(b => gap(b, x, y) > .55) && p.toast.every(o => far([o[0], o[1] + .4], [x, y]) > 1.5) && aloof(p, x, y, .5);
const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const near2 = (f, a, b) => gap([a[0], a[1], b[0], b[1]], f[0], f[1]);
const free = (p, a, b) => solid(p).every(k => !cross(a, b, [k[0], k[1]], [k[2], k[3]]) && [.2, .5, .8].every(u => gap(k, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) > .45)) && p.foods.every(f => near2(f, a, b) > .62 || far(f, a) < .1 || far(f, b) < .1) && p.links.every(c => { const [x, y] = ends(p, start(p), c); return !cross(a, b, x, y) && [.3, .6].every(u => far([x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u], [a[0] + (b[0] - a[0]) * .5, a[1] + (b[1] - a[1]) * .5]) > .5); });
/** Is there room for a shelf? It stays clear of the others, or a bit of food would get stuck in between */
const shelfable = (p, b, but) => b.every((v, i) => i > 3 || (i % 2 ? v >= 2.5 && v <= 11 : v >= 0 && v <= W)) && Math.hypot(b[2] - b[0], b[3] - b[1]) >= 1.4 && [0, .2, .4, .6, .8, 1].every(u => { const o = [b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * u]; return p.foods.every((f, i) => i === but || far(f, o) > .98) && hooks(p).every(h => far(h, o) > .6) && solid(p).every(k => gap(k, ...o) > 1.12) && p.toast.every(t => far([t[0], t[1] + .5], o) > 1.75); }) && p.links.every(c => { const [x, y] = ends(p, start(p), c); return !cross(x, y, [b[0], b[1]], [b[2], b[3]]); });
const tie = (p, i, a, j) => { p.links.push({ a, to: 'b', i, l: n3(far(j === undefined ? a : p.foods[j], p.foods[i])) + .0006, ...(j === undefined ? {} : { j, a: null }) }); return p.links.length - 1; };
/** Everything as it is just before tick T, so that what comes after can be tried again and again */
function eve(p, plan, T) { const s = start(p), land = p.foods.map(() => NaN); let k = 0; while (s.t < T) { while (k < plan.length && s.t >= plan[k][0]) snip(p, s, plan[k++][1]); tick(p, s, land); } return { s, land, k }; }
/** The same moment in a kitchen that has got a few more things in it since */
const again = (p, b) => { const s = copy(b.s), land = b.land.slice(); for (let i = s.x.length; i < p.foods.length; i++) { s.x.push(p.foods[i][0]); s.y.push(p.foods[i][1]); s.z.push(1); land.push(NaN); for (const k of ['vx', 'vy', 'o', 'q', 'r', 'h', 'c']) s[k].push(0); } while (s.on.length < p.links.length) s.on.push(1); while (s.f.length < p.flaps.length) s.f.push(0); return { s, land, k: b.k }; };
/** Plays the plan so far, and gives the way food i takes from tick T on, every third tick: [x, y, vx, vy, tick, toaster] */
function way(p, plan, i, T, from) { const { s, land, k: k0 } = from ? again(p, from) : { s: start(p), land: p.foods.map(() => NaN), k: 0 }, L = [], end = T + 900; let k = k0; while (s.t < end && !s.o[i]) { while (k < plan.length && s.t >= plan[k][0]) snip(p, s, plan[k++][1]); if (s.t >= T && s.t % 3 === 0) L.push([s.x[i], s.y[i], s.vx[i], s.vy[i], s.t, s.h[i]]); tick(p, s, land); if (s.t > T + 240 && calm(p, s)) break; } return { L, x: land[i], s, all: land, k, end: s.t }; }
const HANG = {
  one(r, p, i) { const x = snap(1 + r() * 8), l = snap(1 + r() * 1.5), y = snap(1 + r() * 2.5) + l; if (!roomy(p, x, y) || !hookable(p, x, y - l)) return null; p.foods.push([x, y, 0]); return [[0, tie(p, i, [x, y - l])]]; },
  vee(r, p, i) { const x = snap(2 + r() * 6), w = snap(1 + r() * 2), h = snap(1 + r() * 1.5), y = snap(1 + r() * 2.5) + h, A = [x - w, y - h], B = [x + w, y - h]; if (!roomy(p, x, y) || !hookable(p, ...A) || !hookable(p, ...B) || !free(p, A, [x, y]) || !free(p, B, [x, y])) return null; p.foods.push([x, y, 0]); const a = tie(p, i, A), b = tie(p, i, B); return ZOG.shuffle(r, [a, b]).map((k, n) => [n * (12 + int(r, 60)), k]); },
  side(r, p, i) { const x = snap(2 + r() * 6), l = snap(1.5 + r() * 1.5), y = snap(1 + r() * 2) + l, d = r() < .5 ? -1 : 1, A = [x, y - l], B = [x + d * snap(1.5 + r() * 1.5), y - (r() < .5 ? 0 : .5)]; if (!roomy(p, x, y) || !hookable(p, ...A) || !hookable(p, ...B) || !free(p, A, [x, y]) || !free(p, B, [x, y])) return null; p.foods.push([x, y, 0]); const a = tie(p, i, A), b = tie(p, i, B); return [[0, a], [12 + int(r, 70), b]]; }, // swings away from the wall
  trap(r, p, i) { const x = snap(1.5 + r() * 7), y = snap(3 + r() * 3), d = r() < .5 ? -1 : 1, l = 2, o = [x - d, y, l, d > 0 ? 0 : Math.PI, d > 0 ? 1.15 : Math.PI - 1.15], h = [x + d, y - snap(1.5 + r())], b = flapAt(o, 0); if (!shelfable(p, b) || !shelfable(p, flapAt(o, FLIP)) || !hookable(p, ...h) || !roomy(p, x, y - R - TH)) return null; p.flaps.push(o); p.foods.push([x, n3(y - R - TH), 0]); p.links.push({ a: h, to: 'f', i: p.flaps.length - 1, l: far(h, [x + d, y]) }); return [[0, p.links.length - 1]]; }, // sits on a trapdoor
  gate(r, p, i, j, L) { const o = pick(r, L), x = snap(o[0]), y = snap(o[1]), l = snap(1 + r()); if (!roomy(p, x, y) || !hookable(p, x, y - l) || !free(p, [x, y - l], [x, y])) return null; p.foods.push([x, y, 0]); return [[0, tie(p, i, [x, y - l])]]; }, // hangs in the way of another one, so it has to go first
  under(r, p, i, j) { const [x, y] = p.foods[j], Y = y + 1.5; if (!roomy(p, x, Y) || !free(p, [x, y + .5], [x, Y])) return null; p.foods.push([x, Y, 0]); return [[0, tie(p, i, null, j)]]; },
  ramp(r, p, i) { const d = r() < .5 ? 1 : -1, l = snap(3 + r() * 2), x = d > 0 ? snap(r() * 2.5) : W - snap(r() * 2.5), y = snap(3 + r() * 2.5), b = [x, y, x + d * l, y + pick(r, [.5, 1, 1]), WOOD]; if (!shelfable(p, b)) return null; const a = Math.atan2(b[3] - b[1], b[2] - b[0]), u = .9 / l, X = b[0] + (b[2] - b[0]) * u, Y = b[1] + (b[3] - b[1]) * u, n = [Math.sin(a) * (d > 0 ? 1 : -1) * (R + TH), -Math.abs(Math.cos(a)) * (R + TH)], f = [n3(X + n[0]), n3(Y + n[1])], h = [near(snap(f[0] - d * .5), .5, W - .5), snap(f[1] - 1.5)]; if (!roomy(p, ...f, b) || !hookable(p, ...h)) return null; p.boards.push(b); p.foods.push([...f, 0]); return [[0, tie(p, i, h)]]; } // waits at the top of a ramp
};
/* What can be put in the way of food that comes by at [x, y, vx, vy]. X = where it should end up. Each gives true if it fits. */
const lead = (r, x, X) => (Math.abs(X - x) < 1 ? r() < .5 : (r() < .82) === X > x) ? 1 : -1;
const PUT = {
  shelf(r, p, [x, y, vx], X) { const d = lead(r, x, X), l = snap(2 + r() * 4), up = pick(r, [.5, 1, 1, 1.5]), b = [snap(x - d * (.5 + r() * .5)), 0, 0, 0, WOOD]; b[2] = b[0] + d * l; const k = up / l, y0 = snap(y + R + TH + .1 - Math.abs(x - b[0]) * k); b[1] = y0; b[3] = y0 + up; if (k > .62) return false; const wall = d > 0 ? 0 : W; if (Math.abs(b[0] - wall) <= 1.5) b[0] = wall; if (b[2] < .5 || b[2] > W - .5) return false; if (!shelfable(p, b)) return false; p.boards.push(b); return true; },
  jelly(r, p, [x, y, vx, vy], X) { if (vy < .05) return false; const a = pick(r, [0, 15, 15, 30, 30]) * lead(r, x, X) / 180 * Math.PI, cx = snap(x), cy = snap(y + .75), b = [cx - Math.cos(a), cy - Math.sin(a), cx + Math.cos(a), cy + Math.sin(a), JELLY].map(n3); if (!shelfable(p, b)) return false; p.boards.push(b); return true; },
  belt(r, p, [x, y, vx, vy], X) { const d = lead(r, x, X), l = snap(2.5 + r() * 2.5), x0 = snap(x - d * (.5 + r() * .5)), Y = snap(y + R + TH + .1), b = [Math.min(x0, x0 + d * l), Y, Math.max(x0, x0 + d * l), Y, d > 0 ? RIGHT : LEFT]; if (b[0] < .3 || b[2] > W - .3 || !shelfable(p, b)) return false; p.boards.push(b); return true; },
  toast(r, p, [x, y, vx, vy], X) { if (vy < .06) return false; const cx = snap(x), cy = snap(y + .3), v = n3(Math.sqrt(2 * G9 * Math.max(.5, (cy - 1.4) * (.45 + r() * .5)))); if (cy > 10 || cy < 4 || Math.abs(cx - x) > .5) return false; const t = (v + Math.sqrt(v * v + 2 * G9 * Math.max(.1, LINE - cy))) / G9, u = near((X - cx) / t, -.09, .09), k = r() < .55 ? u : (r() < .5 ? -1 : 1) * (.03 + r() * .05); const o = [cx, cy, n3(k), -v]; if (cx < 1.2 || cx > W - 1.2 || !p.foods.every(f => far(f, [cx, cy + .4]) > 1.8) || !hooks(p).every(h => far(h, [cx, cy + .4]) > 1.5) || !p.toast.every(t => far(t, o) > 2.5) || !solid(p).every(b => gap(b, cx, cy + .5) > 1.75)) return false; p.toast.push(o); return true; },
  flap(r, p, [x, y, vx], X) { if (Math.abs(vx) < .02) return false; const d = vx > 0 ? 1 : -1, l = 2, Y = snap(y + R + TH + .1), x0 = snap(x - d * .5), hinge = r() < .5 ? x0 : x0 + d * l, k = hinge === x0 ? d : -d, o = [hinge, Y, l, k > 0 ? 0 : Math.PI, k > 0 ? 1.15 : Math.PI - 1.15], h = [hinge + k * l, Y - snap(1.5 + r() * 1.5)]; if (!shelfable(p, flapAt(o, 0)) || !shelfable(p, flapAt(o, FLIP)) || !hookable(p, ...h) || !free(p, h, [h[0], Y - .4])) return false; p.flaps.push(o); p.links.push({ a: h, to: 'f', i: p.flaps.length - 1, l: Y - h[1] }); return true; },
  knock(r, p, [x, y, vx, vy]) { const v = Math.hypot(vx, vy); if (v < .05 || Math.abs(vx) < .03) return false; const n = p.foods.length, u = 1.2 + r(), X = snap(x + vx / v * u), Y = snap(y + vy / v * u + R + TH), l = pick(r, [1, 1.5]), b = [X - l, Y, X + l, Y, WOOD]; if (!roomy(p, X, Y - R - TH) || !shelfable(p, b)) return false; p.boards.push(b); p.foods.push([X, n3(Y - R - TH), 0]); return true; }
};
/** Does what was added since `old` stay out of the way that food took before? */
const aside = (p, old, paths) => { const B = [...p.boards.slice(old.boards.length), ...p.flaps.slice(old.flaps.length).flatMap(o => [flapAt(o, 0), flapAt(o, FLIP)])], F = p.foods.slice(old.foods.length), O = p.toast.slice(old.toast.length); return paths.every(P => P.every(([x, y]) => B.every(b => gap(b, x, y) > R + TH + .04) && F.every(f => Math.hypot(f[0] - x, f[1] - y) > 2 * R + .08) && O.every(o => Math.abs(o[0] - x) > 1.35 || Math.abs(o[1] + .5 - y) > 1.2))); };
const trace = L => L.filter(o => !o[5]);
const SCALE = p => ({ ...p, boards: p.boards.slice(), flaps: p.flaps.slice(), links: p.links.slice(), foods: p.foods.slice(), toast: p.toast.slice() });
/** Grows a kitchen. q: pots, foods = how each hangs ('one/under' = with another one below it), use = what's put in each one's way, before plain shelves */
function grow(r, q) {
  let p = { foods: [], links: [], boards: [], flaps: [], toast: [], pots: pick(r, SPOTS[q.pots]).map((x, i) => [x, i]) }, plan = [], goal = [], T = 6, seen = [], paths = []; const all = q.foods.length + q.foods.filter(k => k.includes('/')).length + q.use.flat().filter(k => k === 'knock').length;
  const can = () => { const got = goal.filter(k => k !== undefined), bare = range(q.pots).filter(k => !got.includes(k)); return bare.length >= all - got.length ? bare : range(q.pots); }; // the pots a bit of food may still go to, so that none stays empty
  const right = v => { const s = v.s, end = s.t + 700; let k = v.k; while (s.t < end && seen.some(j => !s.o[j])) { while (k < plan.length && s.t >= plan[k][0]) snip(p, s, plan[k++][1]); tick(p, s, v.all); } return seen.every(j => s.o[j] && Math.abs(v.all[j] - p.pots[goal[j]][0]) < .7); }; // do the ones before still get home?
  const one = n => { // one more bit of food, from its hook to its pot
    const [kind, under] = q.foods[n].split('/'), i = p.foods.length, gate = kind === 'gate', then = plan, T1 = T; let L = null; if (gate) { if (!seen.length) return false; L = way(p, plan, pick(r, seen), 0).L.filter(o => !o[5] && Math.hypot(o[2], o[3]) > .02 && o[1] > 2.5 && o[1] < 9); if (L.length < 3) return false; plan = []; T = 6; }
    let rel = null, low = null; for (let t = 0, old = SCALE(p); t < 60 && !rel; t++) { rel = HANG[kind](r, p, i, 0, L); if (rel && under) low = HANG.under(r, p, i + 1, i); if (rel && (under && !low || !gate && !aside(p, old, paths))) { rel = null; p = SCALE(old); } } if (!rel) return false; const jobs = [[i, rel, (q.use[n] || []).slice()]];
    if (under) { jobs.unshift([i + 1, low, (q.low && q.low[n] || []).slice()]); }
    if (q.open && q.open[n]) { const f = p.links.findIndex((c, k) => c.to === 'f' && !plan.some(m => m[1] === k)); if (f < 0) return false; plan.push([T, f]); T += FLIP + 6; }
    if (seen.length && !gate && !right(way(p, plan, seen[seen.length - 1], 0))) return false;
    for (const [i, rel, first] of jobs) {
      const dawn = eve(p, plan, T);
      for (const [t, k] of rel) plan.push([T + t, k]); const T0 = T + rel[rel.length - 1][0], todo = [[i, first, T0]]; let end = T0;
      while (todo.length) {
        const [j, use, t0] = todo.shift(); let from = t0, done = false; for (let g = 0; g < 7 && !done; g++) {
          const w = way(p, plan, j, from, dawn), C = can(); if (!w.L.length) return false; const hit = x => C.find(k => Math.abs(x - p.pots[k][0]) < .62); if (!use.length && hit(w.x) !== undefined) { goal[j] = hit(w.x); paths.push(trace(way(p, plan, j, T, dawn).L)); end = Math.max(end, w.end); done = true; break; }
          const k = use.length ? use[0] : 'shelf', slide = k === 'flap' || k === 'knock', L = w.L.filter((o, n) => n > 4 && !o[5] && o[1] < 10.4 && o[1] > 2 && (slide || o[3] > .02)); if (L.length < 2) return false; let ok = false; // somewhere along the way, once it has got going
          for (let t = 0, c = 0; t < (use.length ? 24 : 70) && c < 700 && !ok; t++, c++) {
            const X = p.pots[pick(r, C)][0], at = L[int(r, use.length || r() < .7 ? L.length : Math.ceil(L.length / 2))], old = SCALE(p), had = p.foods.length; if (!PUT[k](r, p, at, X)) { t -= .9; continue; } if (!aside(p, old, paths)) { p = old; t -= .9; continue; } const v = way(p, plan, j, from, dawn), last = !use.length && r() < .75;
            if (k !== 'knock' && !v.L.length || k !== 'knock' && v.x !== v.x || last && hit(v.x) === undefined && t < 60 || !slide && Math.abs(v.x - w.x) < .3 || !gate && !right(v)) { p = old; continue; } ok = true; from = at[4]; if (k === 'knock') todo.push([had, [], from + 4]);
          }
          if (!ok) return false; if (use.length) use.shift();
        } if (!done) return false; seen.push(j);
      } T = end + 10 + int(r, 20);
    }
    if (gate) { const D = T - 6; plan = [...plan, ...then.map(([t, k]) => [t + D, k])]; T = T1 + D; if (!right(way(p, plan, seen[0], 0))) return false; }
    return true;
  };
  const was = []; let lost = 0; for (let n = 0; n < q.foods.length;) { // no luck with this one? Then the one before goes somewhere else, too
    const keep = was[n] = [p, plan, goal, T, seen, paths], back = k => { p = SCALE(k[0]); plan = k[1].slice(); goal = k[2].slice(); T = k[3]; seen = k[4].slice(); paths = k[5].slice(); }; let ok = false; for (let t = 0; t < 6 && !ok; t++) { back(keep); ok = one(n); } if (ok) n++; else if (++lost > 5) return null; else { n = Math.max(0, n - 1); back(was[n]); }
  }
  p.foods = p.foods.map((o, i) => [o[0], o[1], goal[i]]); p.plan = plan.sort((a, b) => a[0] - b[0]); return p;
}
/** Is the kitchen any good? Everything in it has to matter, and the way through has to forgive a hand that's a bit early or late. */
function check(p, need) {
  const hit = [...p.boards, ...p.flaps].map(() => 0), s = follow(p, p.plan, null, hit); if (s.e !== 1 || s.j < p.toast.length) return false; if (p.boards.some((b, k) => !hit[k])) return false; if (p.pots.some(o => !p.foods.some(f => f[2] === o[1]))) return false; return sure(p, p.plan, need) >= need;
}
const luck = (p, r, n) => { let a = 0; for (let i = 0; i < n; i++) if (monkey(p, r)) a++; return a * 1000 / n; };

/* ---------- Carrot stars ---------- */
/* Three stars cut from a carrot hang where only some of the ways home come by, so a kitchen that's easy to get through still takes thought to do well. */
const CW = 20, CH = 24, PASS = .68, had = s => s.g.filter(v => v).length;
/** Plays a plan and marks each half step of the kitchen that some food comes by. */
function sweep(p, plan, late) { const s = start(p), M = new Uint8Array(CW * CH), last = plan.length ? plan[plan.length - 1][0] : 0; let k = 0; while (s.t < last + 900 && !s.e) { while (k < plan.length && s.t >= plan[k][0] + (late ? late[k] : 0)) snip(p, s, plan[k++][1]); if (s.t & 1) for (let i = 0; i < s.x.length; i++) if (!s.z[i] && !s.o[i] && !s.h[i]) { const x = s.x[i] * 2, y = s.y[i] * 2; for (let a = Math.ceil(x - 1.36); a <= x + 1.36; a++) for (let b = Math.ceil(y - 1.36); b <= y + 1.36; b++) if (a > 0 && b > 0 && a < CW && b < CH && (a - x) * (a - x) + (b - y) * (b - y) < 4 * PASS * PASS) M[a + b * CW] = 1; } tick(p, s); } return s.e === 1 ? M : null; }
/** The same snips with other gaps in between, and now and then in another order */
const vary = (r, plan) => { const L = plan.map(m => m[1]), swaps = r() < .35 ? 0 : 1 + int(r, 2); for (let i = 0; i < swaps && L.length > 1; i++) { const j = int(r, L.length - 1); [L[j], L[j + 1]] = [L[j + 1], L[j]]; } let t = 6; return L.map((k, i) => { if (i) t += r() < .45 ? 14 + int(r, 50) : 24 + int(r, 190); return [t, k]; }); };
/** Does this way through leave a shelf, a belt, or a toaster standing about for nothing? */
const idle = (p, w) => { const hit = [...p.boards, ...p.flaps].map(() => 0), s = follow(p, w, null, hit); let n = 0; p.boards.forEach((b, k) => { if (!hit[k]) n += b[4] === WOOD ? .15 : .6; }); return n + (s.j < p.toast.length ? .6 : 0); };
function garnish(p, r, n = 90) {
  const all = [[p.plan, sweep(p, p.plan)]]; for (let i = 0; i < n; i++) { const w = vary(r, p.plan), m = sweep(p, w); if (m) all.push([w, m]); } const share = new Float64Array(CW * CH); for (const [, m] of all) for (let c = 0; c < m.length; c++) share[c] += m[c] / all.length;
  const s0 = start(p), S = p.links.map(c => ends(p, s0, c)), clear = c => { const x = c % CW / 2, y = Math.floor(c / CW) / 2; return x >= .75 && x <= W - .75 && y >= 1.5 && y <= 10.75 && p.foods.every(f => far(f, [x, y]) > 1.15) && hooks(p).every(h => far(h, [x, y]) > .75) && solid(p).every(b => gap(b, x, y) > .6) && p.toast.every(o => Math.abs(o[0] - x) > 1.3 || y < o[1] - .4 || y > o[1] + 1.7) && S.every(([a, b]) => gap([a[0], a[1], b[0], b[1]], x, y) > .55); }, open = range(CW * CH).filter(c => share[c] && clear(c)); if (open.length < 3) return null;
  const worth = m => { const L = open.filter(c => m[c]).sort((a, b) => share[a] - share[b]); return L.length < 3 ? 9 : L.slice(0, 12).reduce((a, c) => a + share[c], 0) / Math.min(12, L.length); }; let best = null;
  for (const [w] of all.map(([w, m]) => [w, worth(m) + idle(p, w)]).sort((a, b) => a[1] - b[1]).slice(0, 7)) {
    const N = new Uint8Array(CW * CH); let won = 0, lost = 0; for (const L of SLIPS) { const m = sweep(p, w, L); if (!m) { if (++lost > 2) break; continue; } won++; for (const c of open) N[c] += m[c]; } if (lost > 2) continue;
    const ok = open.filter(c => N[c] >= won - 1).sort((a, b) => share[a] - share[b] || a - b), got = []; for (const c of ok) if (got.length < 3 && got.every(o => far([o % CW, Math.floor(o / CW)], [c % CW, Math.floor(c / CW)]) > 4)) got.push(c); if (got.length < 3) continue;
    const q = { ...p, plan: w, stars: got.map(c => [c % CW / 2, Math.floor(c / CW) / 2]) }; const s0 = follow(q, w); if (s0.e !== 1 || had(s0) < 3) continue; let n = 0; for (const L of SLIPS) { const s = follow(q, w, L); if (s.e === 1 && had(s) === 3) n++; } if (n < 9) continue; const v = got.reduce((a, c) => a + share[c], 0) / 3, all = v + idle(p, w); if (!best || all < best[0]) best = [all, q, v];
  } return best && { ...best[1], share: +best[2].toFixed(2), idle: +(best[0] - best[2]).toFixed(2) };
}

/* ---------- Levels ---------- */
/* The seventy picked kitchens, ten to a place. A line holds pots, foods, strings, shelves, flaps, toasters, the way through, and stars. */
const TOUR_ = 'tour', TOUR = `
2.5 0;7.5 1|7.5 2.5 1;2.5 2.5 0|b 0 7.5 1;b 1 2.5 1||||6 0;103 1|2 4;7 4;2.5 6
3 0;7 1|1.5 3.5 1;7.5 2.5 0|b 0 1.5 2;b 1 7.5 1|0 5 3.5 6 0;10 4 6 4.5 0|||6 0;163 1|5.5 3.5;2.5 4.5;4.5 5.5
1.5 0;8.5 1|7 5 0;4.5 8 1|b 0 7 3.5;b 1 4.5 7|8 7 5.5 8 0;4 10 7 10.5 0|||6 1;162 0|6 6.5;3 9;5 9.5
2.5 0;7.5 1|6 3.5 0;1.5 2 1|b 0 4.5 1;b 0 7.5 1;b 1 1.5 1|10 6 6.5 7.5 0;0 5.5 3 6.5 0|||6 0;204 1;236 2|6.5 5;5 9.5;8.5 3
1.5 0;5.5 1|2.5 5.5 1;7 3.5 0|b 0 1.5 3;b 0 3.5 3;b 1 7 2|8 5 5.5 6.5 0|||6 0;49 2;210 1|4.5 5;4 8.5;4.5 10.5
2 0;5 1;8 2|7 4 0;3.5 7 2;1.5 3 1|b 0 7 2;b 1 3.5 6;b 2 1.5 1.5|8 6.5 4.5 7 0;3 10 5.5 11 0;0 4.5 4.5 5.5 0;10 9.5 7.5 11 0|||6 1;125 0;309 2|2 9;2.5 4;4.5 4.5
2.5 0;7.5 1|3.5 3 1;4.5 4.5 0|b 0 2 1;b 0 5 1;b 1 4.5 3|0 7 3.5 8 0;3.5 5.5 6 6.5 0;8 7 6 8 0|||6 1;116 0;163 2|3 6.5;6.5 9.5;1 3
1.5 0;5.5 1|7.5 4.5 0;3.5 3.5 1|b 0 6 2;b 0 9 2;b 1 2 2.5;b 1 5 2.5|10 6.5 5 7.5 0;0 5.5 2 6.5 0|||6 1;183 0;225 3;310 2|5 4;1 3.5;5 8.5
1.5 0;5 1;8.5 2|1.468 3.567 2;5.5 5 1;6 2 0|b 0 1 2;b 1 5.5 3;b 2 4.5 1;b 2 7.5 1|.5 4 4.5 4.5 0;10 4 6.5 5 0|||6 1;69 0;239 2;340 3|2 9.5;7 3.5;3.5 6.5
2 0;5 1;8 2|1.051 3.228 2;5 5 1;7 4.5 0|b 0 .5 1.5;b 1 5 4;b 2 5.5 2.5;b 2 8.5 2.5|0 3.5 3.5 4.5 0|||6 0;65 1;96 3;155 2|3 5.5;2.5 7.5;2 9.5
3 0;7 1|2.5 5.5 1;8 4 0|b 0 2.5 3;b 1 8 1.5|1.534 6.741 3.466 7.259 1;10 6 6.5 7 0|||6 0;56 1|3.5 4.5;5.5 5.5;8 5.5
3 0;7 1|7.5 3.5 0;2 3.5 1|b 0 7.5 2.5;b 1 2 2|6.534 5.259 8.466 4.741 1;0 5.5 3 6.5 0|||6 0;59 1|5.5 2.5;4 4.5;1.5 5
2.5 0;7.5 1|3.5 5.5 1;5 5 0|b 0 3.5 3;b 1 5 3|2.534 6.741 4.466 7.259 1;6 10 4 11 0|||6 1;108 0|6.5 5.5;4.5 6.5;7 7.5
1.5 0;5.5 1|2.5 6 0;3.5 7.5 1|b 0 2.5 3.5;b 1 3.5 6|1.634 8 3.366 9 1;7.5 8 5 9.5 0;10 9 7.5 10 0|||6 0;49 1|4.5 6.5;9 8.5;7 10.5
2.5 0;7.5 1|5.5 5 0;2 3 1|b 0 4.5 3.5;b 0 6.5 3.5;b 1 2 1.5|6.634 7 8.366 6 1;1.034 4.241 2.966 4.759 1|||6 0;51 1;183 2|3.5 10.5;4 8.5;7 4.5
2 0;5 1;8 2|7.5 3.5 0;6 5 1;1.5 3.5 2|b 0 7.5 1.5;b 1 6 3;b 2 1.5 2.5|6.534 7.259 8.466 6.741 1;.534 7.241 2.466 7.759 1|||6 1;83 0;230 2|2.5 8.5;1.5 10.5;1 5
1.5 0;5.5 1|6.5 5.5 0;2 3 1|b 0 5.5 3;b 0 7.5 3;b 1 2 1.5|3 8.5 5 8.5 1;1.034 4.741 2.966 5.259 1;7.5 9.5 3 10 0;10 10.5 6.5 11 0|||6 1;56 0;120 2|1 10;1.5 8;3.5 7.5
3 0;7 1|3.5 4.5 0;5 3 1|b 0 3.5 2.5;b 0 5.5 4.5;b 1 3.5 1;b 1 6.5 1|6.534 7.759 8.466 7.241 1;0 5 3 6 0|||6 0;85 1;242 3;296 2|1.5 4;6.5 5;8 6.5
1.5 0;5 1;8.5 2|2.5 4.5 2;6.5 2.5 0;9 3 1|b 0 .5 2;b 0 4.5 2;b 1 5.5 1;b 1 7.5 1;b 2 9 1.5|.134 9.5 1.866 10.5 1;10 9 8 10 0|||6 1;22 0;156 3;201 2;302 4|1.5 5.5;3.5 6;1.5 8
1.5 0;5 1;8.5 2|7 5 0;3 3.5 2;9 4 1|b 0 6 3;b 0 8 3;b 1 2 1;b 1 4 1;b 2 9 2|3.5 7.5 5.5 7.5 1;0 4.5 2.5 5 0;10 5.5 8 6 0|||6 1;50 0;69 3;178 4;308 2|8.5 9.5;2 6.5;1.5 8.5
1.5 0;8.5 1|7.5 4.5 0;9 4.5 1|b 0 7.5 2.5;b 1 9 2|4.5 6 8 6 3|||6 1;81 0|4 5;9 6;3 7
2.5 0;7.5 1|5.5 4 0;3.5 5.5 1|b 0 5.5 2.5;b 1 3.5 3|3.5 10.5 6.5 10.5 3;2.5 6.5 4.5 7.5 0|||6 0;200 1|5 5.5;5.5 7.5;7 9
1.5 0;8.5 1|9 4 1;6 5.5 0|b 0 9 2.5;b 1 6 4|7 5.5 9.5 5.5 3;5.5 6.5 8.5 7 0;3.5 8.5 6 9.5 0;10 8 8 9 0;7 10.5 4 11 0|||6 1;34 0|7 4.5;4.5 6;9 6.5
1.5 0;5.5 1|7 3.5 0;4 3 1|b 0 7 1.5;b 1 3 1;b 1 5 1|4.5 5.5 8 5.5 3;0 5.5 2.5 6.5 0|||6 2;30 1;68 0|3 5;3.5 8;4.5 10.5
3 0;7 1|5.5 2.5 1;7.5 3.5 0|b 0 5.5 1.5;b 1 6.5 1.5;b 1 8.5 1.5|3.5 3.5 6.5 3.5 3;0 7.5 4 8.5 0;10 5 7.5 6 0|||6 0;39 1;225 2|5 10.5;6 8;9 3
1.5 0;5.5 1|5 3 0;6.5 5.5 1|b 0 5 1.5;b 1 4 3;b 1 9 3|4 7.5 7.5 7.5 2;10 8.5 5 9.5 0;0 7.5 2.5 8.5 0|||6 0;68 2;143 1|5.5 10.5;1 6;3.5 6
3 0;7 1|4.5 4 0;2.5 4 1|b 0 3 2;b 0 6 2;b 1 2.5 3|5.5 8.5 9.5 8.5 3;1.5 5.5 5.5 5.5 2;7 6.5 3.5 7.5 0;0 8 3.5 9 0|||6 0;25 2;66 1|8.5 5.5;7 4;9 7.5
1.5 0;5 1;8.5 2|3 2 2;6 3.5 1;1 2.5 0|b 0 3 1;b 1 4.5 1.5;b 1 7.5 1.5;b 2 1 1.5|2.5 5 5.5 5 2;10 5.5 8.5 6.5 0;.134 6 1.866 7 1;4.5 7.5 .5 8.5 0;6 8 4 9 0|||6 1;34 0;207 2;329 3|8 5;9 3;7 9.5
3 0;7 1|6.5 3 0;3.5 4.5 1;2.5 2 1|b 0 3.5 1.5;b 0 9.5 1.5;b 1 1.5 3;b 1 5.5 3;b 2 2.5 1|6 7 9 7 3;0 6.5 4 7.5 0|||6 0;23 1;64 3;232 2;279 4|7 5.5;1 5;4 6
3 0;7 1|3.5 5 1;3 3 1;7.5 3.5 0|b 0 1 3;b 0 6 3;b 1 1.5 1.5;b 1 4.5 1.5;b 2 7.5 2|3.5 8.5 6.5 8.5 3;2 9 5 10.5 0;0 3.5 1.5 5 0;8 4.5 5.5 5 0;0 10.5 2 11 0|||6 0;118 1;296 3;411 2;458 4|8 6.5;7.5 8.5;6 6
2.5 0;7.5 1|4.5 3.95 0;7 4 1|f 0 3.5 2.5;b 1 7 2||5.5 4.5 2 -1||6 0;98 1|4 5.5;6.5 5.5;3 7.5
1.5 0;5.5 1|8.5 4.95 1;6.5 4 0|f 0 9.5 3.5;b 1 6.5 2.5|10 10.5 7 11 0;7.5 9.5 4 10.5 0|7.5 5.5 2 1||6 0;250 1|6 5.5;9 6.5;6.5 7.5
4.5 0;8.5 1|8.5 5.5 0;2 3.5 1|b 0 8.5 3;f 0 3.5 6;b 1 2 2.5|10 6.5 6.5 7.5 0;0 10.5 2.5 11 0;0 4.5 4 5 0|5.5 8.5 2 -1||6 0;41 2;91 1|3.5 9.5;3.5 4;5.5 5
2.5 0;7.5 1|2.5 3.5 1;7.5 4.5 0|b 0 2.5 1;f 0 4 5.5;b 1 7.5 3.5|0 5.5 3.5 6 0;10 5.5 6.5 6 0|6 7.5 2 -1||6 0;53 2|5 6;3 10.5;7 10
1.5 0;8.5 1|1.5 4.5 1;7 4 0|b 0 1.5 3;f 0 6.5 7;b 1 7 2.5|0 6.5 3.5 7 0;7.5 5.5 5 7 0|4.5 9 2 1||6 0;223 1;255 2|8 9;5.5 8;3 8.5
1.5 0;8.5 1|7.5 2.5 0;5.5 3 1|b 0 7.5 1;f 0 4 4.5;b 1 5.5 1|10 4.5 6.5 5 0;3.5 10 6 11 0|6 7 2 -1||6 2;43 0;202 1|2 8.5;1.5 10.5;3 6.5
4.5 0;8.5 1|8.426 5.278 0;4 3.5 1|b 0 9 4;f 0 5.5 6;b 1 3 1.5;b 1 5 1.5|9.5 5.5 6.5 6.5 0;0 10.5 2.5 11 0;0 5 5 5.5 0;4 10.5 6.5 11 0|3.5 7.5 2 1||6 0;187 3;239 2;290 1|1 4;6 9;3 4.5
1.5 0;5 1;8.5 2|7.5 4 0;3.5 4.5 2;9 4.5 1|b 0 7.5 2;f 0 5 5.5;b 1 2 2.5;b 1 5 2.5;b 2 9 2|10 5.5 6 6 0;0 5.5 3.5 7 0|3 8.5 2 1||6 0;242 1;274 3;338 2;501 4|7 9;1 10;1 4.5
4.5 0;8.5 1|8.926 4.778 0;7.5 3 1|b 0 9.5 3.5;f 0 5.5 5.5;b 1 6.5 1;b 1 8.5 1|10 5 7 6 0;0 9.5 3 10.5 0;7 4.5 4.5 5 0;2 6 4.5 7 0|3.5 8.5 2 1||6 0;109 3;140 1;290 2|5.5 2.5;2.5 5;7 8
1.5 0;8.5 1|8.5 4 0;5.5 3 1;3 3 0|b 0 8.5 3;f 0 6.5 5;b 1 4 1;b 1 7 1;b 2 2 2;b 2 4 2|10 5 7 5.5 0;2.5 4 5 5 0|4.5 7 2 1||6 0;225 1;257 3;292 2;468 5;535 4|1 4;1 6.5;7.5 7.5
2.5 0;7.5 1|2 4.5 1;8.5 3 0|b 0 2 3;b 1 8.5 1|10 5 7 6 0||2 6.5 .049 -.15|6 0;201 1|3.5 2.5;5.5 3.5;8 4.5
2.5 0;7.5 1|7.5 5 0;1.5 5 1|b 0 7.5 3;b 1 1.5 3|0 6 2.5 6.5 0;3.5 10 6 11 0||7.5 9 -.045 -.192|6 0;233 1|2.5 7.5;4.5 8;2 10
1.5 0;5 1;8.5 2|8.5 4 0;5 3.5 1;1.5 3 2|b 0 8.5 2;b 1 5 2;b 2 1.5 1.5|||8.5 6.5 -.061 -.157;1.5 6 .067 -.127|6 1;42 0;147 2|5.5 8.5;1.5 10.5;6 2.5
1.5 0;5.5 1|5.5 4.5 0;8 5 1|b 0 5.5 2.5;b 1 7 3;b 1 9 3|10 5.5 9 6.5 0||5.5 6 -.036 -.145|6 0;68 1;238 2|8.5 7.5;7.5 10;3.5 2.5
1.5 0;8.5 1|6 3 1;3 3.5 0|b 0 6 1.5;b 1 1.5 1;b 1 4.5 1|5 9.5 3 10 0||6 7.5 .021 -.171|6 0;47 2;214 1|1 3.5;3.5 7.5;3.5 5
2.5 0;7.5 1|8 3 0;3.5 3 1|b 0 8 1.5;b 1 2 2;b 1 5 2|0 4.5 3.5 5 0||8 4.5 -.053 -.109|6 0;56 2;164 1|7.5 8.5;8 10.5;6.5 6.5
2.5 0;7.5 1|3 5.5 1;8.5 5.5 0|b 0 1 3.5;b 0 5 3.5;b 1 8.5 3.5|||1.5 9 .056 -.161;8.5 9.5 -.049 -.198|6 0;31 2;153 1|3 7;6 5.5;5.5 7.5
4.5 0;8.5 1|4.5 3 1;8.5 4 0|b 0 3 1.5;b 0 6 1.5;b 1 8.5 2|||1.5 6 .063 -.141;8.5 5.5 -.038 -.122|6 1;193 0;283 2|1.5 2.5;3 4.5;5.5 4
2.5 0;7.5 1|7.5 5 0;2.5 5.5 1|b 0 6 3;b 0 9 3;b 1 1.5 3.5;b 1 3.5 3.5|4.5 11 6.5 11 1||8.5 6.5 -.054 -.148|6 0;22 1;209 2;269 3|5 6;6.5 9.5;7 3
2.5 0;7.5 1|7.5 3.5 1;4 6 0|b 0 5.5 2;b 0 9.5 2;b 1 1.5 3.5;b 1 6.5 3.5|8.134 10 9.866 9 1;7 10.5 5 11 0||2 6 .054 -.152|6 1;68 0;282 2;334 3|8.5 7.5;6.5 9;4.5 10.5
1.5 0;8.5 1|9 3 1;5.5 7.95 0|b 0 9 1|10 5.5 7.5 6 0;4.5 8.5 6.5 8.5 0|||6 0|8.5 4.5;6.5 5.5;4 7.5
4.5 0;8.5 1|8 3 1;3 8.45 0|b 0 8 1.5|10 7 5 7.5 0;1.5 9 4.5 9 0;4.5 10.5 7 11 0;0 9.5 2 10.5 0|||6 0|7.5 4.5;4.5 6.5;7 6.5
1.5 0;8.5 1|4 4.5 0;4.5 7.95 1|b 0 3 2.5;b 0 5 2.5|0 6 3 6.5 0;3 8.5 6 8.5 0|||6 1;67 0|1.5 5;7 10.5;2.5 10.5
3 0;7 1|8.967 4.691 1;3.5 7.45 0;8.5 3 0|b 0 9.5 3;b 2 8.5 1.5|10 5 6 6 0;2 8 5 8 0;0 8.5 1 9.5 0|||6 0;41 1|7 10;7 4.5;5 5.5
4.5 0;8.5 1|5 3 1;5 8.95 0|b 0 3.5 1.5;b 0 6.5 1.5|10 6 7.5 6.5 0;3.5 9.5 6.5 9.5 0;0 10 3 11 0|||6 0;68 1|8.5 3.5;2 9;7.5 5.5
3 0;7 1|5 3 1;4 8.45 0;1.5 3 0|b 0 3.5 1.5;b 0 6.5 1.5;b 2 1.5 1|10 5.5 6.5 7 0;2.5 9 5.5 9 0;0 9.5 1.5 11 0;.634 4.5 2.366 5.5 1|||6 0;81 1;184 2|8 2.5;8.5 4.5;6 10.5
1.5 0;8.5 1|7.5 3.5 1;5 6.95 0;4 5.5 0|b 0 7.5 2;b 2 2.5 3.5;b 2 5.5 3.5|3.5 7.5 6.5 7.5 0||7.5 5 -.032 -.114|6 2;34 0;97 1|1 7;1 9.5;2.5 5.5
1.5 0;5.5 1|5.5 2.5 0;7 8.45 1;9 2.5 1|b 0 4 1;b 0 7 1;b 2 9 1.5|0 6 4.5 7 0;6 9 8 9 0;6 10.5 3.5 11 0;10 9.5 8 11 0;8.134 4.5 9.866 3.5 1|||6 1;59 0;213 2|1 4.5;6 6.5;3 2.5
4.5 0;8.5 1|2.5 2.5 1;6.5 5.45 0;7.5 4.5 1|b 0 2.5 1.5;b 2 5.5 3;b 2 9.5 3|5.5 6 7.5 6 0;10 7.5 5 8.5 0;2.5 9.5 6 11 0;0 10.5 3 11 0||2.5 4 .058 -.106|6 0;567 2;627 1|4 5;4 7.5;4 1.5
2.5 0;7.5 1|4.5 5 1;5.5 9.95 0;1.5 4.5 1;8 3.5 0|b 0 3 3.5;b 0 6 3.5;b 2 1.5 3;b 3 7 2;b 3 9 2|10 8.5 7.5 9.5 0;4.5 10.5 6.5 10.5 0;0 5.5 4 6.5 0|||6 0;65 1;319 2;476 4;499 3|9 7.5;2.5 10.5;8 5.5
1.25 0;3.75 1;6.25 2;8.75 3|8 4.5 0;4 3.5 1;1.5 3.5 2;3 2 3|b 0 8 2;b 1 4 1.5;b 2 1.5 2;b 3 3 1|.534 4.741 2.466 5.259 1||8 7.5 -.055 -.182|6 1;197 0;382 2;454 3|5 4.5;6 7.5;7.5 10
1.25 0;3.75 1;6.25 2;8.75 3|5 5 3;6.5 3.5 2;9 3.5 0;3.5 3.5 1|b 0 5 2.5;b 1 6.5 2;b 2 9 1.5;b 3 3.5 1|8.134 5.5 9.866 4.5 1||5 6.5 .035 -.139|6 1;91 2;266 0;297 3|2 6;1 8.5;1.5 10.5
1.25 0;3.75 1;6.25 2;8.75 3|6.5 5 3;5.5 4 0;9 4 1;1 4 2|b 0 6.5 3.5;b 1 5.5 2;b 2 9 2.5;b 3 1 2|2.5 3 4.5 4 0;8.034 6.259 9.966 5.741 1;0 5 2.5 6 0||6.5 7.5 -.05 -.189|6 1;162 2;292 3;343 0|5 10.5;3 2;7.5 3.5
1.5 0;8.5 1|8.5 4.5 0;5.5 4.5 1;2 4.5 1|b 0 8.5 2.5;f 0 4 5.5;b 1 4.5 3;b 1 6.5 3;b 2 2 2.5|10 5 7.5 6 0|6 8.5 2 -1|2 6.5 .057 -.155|6 0;159 2;211 3;257 1;357 4|6.5 9.5;7 4.5;2.5 8.5
2.5 0;7.5 1|1.5 4 1;4.5 2.5 0;8.5 4 0|b 0 1.5 2.5;f 0 3.5 6;b 1 3.5 1.5;b 1 5.5 1.5;b 2 8.5 1.5|0 6 3 6.5 0;7.5 4 5 4.5 0|5.5 8 2 -1|8.5 5.5 -.048 -.167|6 0;189 1;239 3;410 2;538 4|2.5 2;4 9.5;7.5 9
1.5 0;8.5 1|7.5 3.5 0;3.5 4 1|b 0 6.5 1.5;b 0 8.5 1.5;f 0 3 7;b 1 2.5 1.5;b 1 4.5 1.5|.134 6 1.866 7 1|5 9 2 -1||6 1;218 0;276 4;336 3|1 4.5;5.5 3;7 10.5
2 0;5 1;8 2|1 5 2;8 5 1;2.5 2.5 0|b 0 1 3;f 0 5.5 6.5;b 1 7 2.5;b 1 9 2.5;b 2 1.5 1.5;b 2 3.5 1.5|0 6.5 2.5 7 0;6.134 8 7.866 7 1;2.5 4 5 4.5 0|3.5 9 2 1||6 0;140 1;325 3;377 2;414 4;560 5|4.5 2;2 9;5.5 10
1.5 0;5 1;8.5 2|3 5 2;7 4 0;2.5 3 1|b 0 1.5 2.5;b 0 4.5 2.5;b 1 5.5 2.5;b 1 8.5 2.5;b 2 1.5 1.5;b 2 3.5 1.5||||6 0;55 1;138 3;185 2;276 4;344 5|1 10.5;5 3.5;2 8
1.5 0;5 1;8.5 2|2.5 3.5 2;6.5 2.5 1;5.5 4.5 0|b 0 2.5 2.5;f 0 5 5.5;b 1 5.5 1;b 1 7.5 1;b 2 3.5 2.5;b 2 7.5 2.5|0 4.5 4 5 0;7.534 4.759 9.466 4.241 1;3 9.5 5 10 0;10 5.5 7 7 0|7 8.5 2 -1||6 0;246 1;278 2;349 3;589 4;649 5|8.5 2;9 5;7 5.5
1.5 0;8.5 1|5.5 3 1;6.5 7.45 0;2.5 3.5 0;6.5 5 1|b 0 3.5 1.5;b 0 7.5 1.5;b 2 2.5 2;b 3 4.5 3;b 3 8.5 3|10 3.5 8.5 5 0;5.5 8 7.5 8 0;4 10 6 11 0||2.5 5 .032 -.132|6 0;75 1;360 2;595 4;658 3|4 5.5;6 9.5;3.5 2.5
`.trim().split('\n');
/** One line of the tour as a kitchen */
function open(line) {
  const [pots, foods, links, boards, flaps, toast, plan, stars] = line.split('|').map(t => t ? t.split(';').map(o => o.split(' ').map(v => v === 'b' || v === 'f' ? v : +v)) : []);
  const p = { pots, foods, boards, flaps: flaps.map(([x, y, l, d]) => [x, y, l, d > 0 ? 0 : Math.PI, d > 0 ? 1.15 : Math.PI - 1.15]), toast, plan, stars }; p.links = links.map(([to, i, a, b]) => b === undefined ? { a: null, to, i, l: 0, j: a } : { a: [a, b], to, i, l: 0 }); const s = start(p); for (const c of p.links) { const [a, b] = ends(p, s, c); c.l = n3(far(a, b)) + .0006; } return p;
}
/* What a level's kitchens are made of. need = how many slips of the hand (out of 12) a way through has to forgive, luck = how many out of a thousand random goes get everything home, L = [pots, how each food hangs, what's put in its way, flaps to open first] */
const LV = {
  easy: { name: 'Easy', info: 'Room for a mistake or two', need: 10, luck: [250, 1000], L: [[2, ['one', 'gate'], [['jelly'], []]], [2, ['vee', 'one'], [[], []]], [2, ['one', 'gate'], [['toast'], []]], [2, ['one', 'one'], [['belt'], ['jelly']]], [2, ['trap', 'vee'], [['jelly'], ['belt']]], [3, ['one', 'gate', 'one'], [[], [], []]], [4, ['one', 'gate', 'one', 'one'], [[], [], [], []]]] },
  medium: { name: 'Medium', info: 'Watch what bumps into what', need: 10, luck: [100, 400], L: [[2, ['vee', 'one'], [['jelly'], []]], [2, ['one', 'vee'], [['belt'], []]], [2, ['one', 'vee', 'one'], [['toast'], ['belt'], []]], [2, ['one', 'one'], [['shelf', 'flap'], []], [0, 1]], [2, ['vee'], [['shelf', 'knock']]], [3, ['one', 'gate', 'one'], [['jelly'], [], ['jelly']]], [3, ['trap', 'vee', 'one'], [[], [], ['toast']]]] },
  hard: { name: 'Hard', info: 'Trapdoors and good timing', need: 9, luck: [30, 180], L: [[2, ['ramp', 'vee'], [['flap'], []], [0, 1]], [3, ['one', 'one', 'one'], [['shelf', 'flap'], [], []], [0, 1, 0]], [3, ['one', 'gate', 'vee'], [['jelly'], [], []]], [3, ['one', 'gate', 'vee'], [['toast'], [], []]], [2, ['one', 'vee', 'one'], [['toast'], ['belt'], []]], [2, ['vee', 'one'], [['shelf', 'knock'], ['jelly']]]] },
  expert: { name: 'Expert', info: 'Every swing counts', need: 9, luck: [8, 80], L: [[2, ['vee', 'vee', 'one'], [[], [], []]], [3, ['vee', 'vee', 'one'], [[], [], []]], [2, ['one', 'vee', 'vee'], [['shelf', 'flap'], [], []], [0, 1, 0]], [2, ['vee', 'vee'], [['toast'], ['jelly']]], [2, ['vee', 'vee', 'vee'], [['belt'], [], []]], [3, ['ramp', 'gate', 'vee'], [[], [], []]]] },
  master: { name: 'Master', info: 'The dinner rush', need: 9, luck: [0, 30], L: [[2, ['vee', 'vee', 'vee'], [[], [], []]], [3, ['vee', 'vee', 'vee'], [[], [], []]], [3, ['vee', 'vee', 'one'], [[], [], []]], [2, ['vee', 'vee', 'vee'], [['belt'], [], []]], [2, ['one', 'vee', 'vee'], [['shelf', 'flap'], [], []], [0, 1, 0]]] },
  s1: { name: 'Easy', info: 'One string is better left alone', head: 'A set number of snips', need: 10, few: true, luck: [60, 600], L: [[2, ['one', 'one'], [['shelf', 'flap'], []]], [2, ['ramp', 'one'], [['flap'], []]], [2, ['ramp', 'one'], [['flap'], ['jelly']]], [2, ['vee'], [['flap']]]] },
  s2: { name: 'Hard', info: 'Fewer snips than strings', need: 9, few: true, luck: [10, 110], L: [[2, ['ramp', 'vee'], [['flap'], []]], [2, ['vee', 'one'], [['flap'], ['jelly']]], [2, ['vee', 'one'], [['flap'], ['toast']]], [2, ['one', 'vee'], [['shelf', 'flap'], ['belt']]], [2, ['one', 'vee'], [['shelf', 'flap'], []]]] },
  s3: { name: 'Expert', info: 'What can stay, and what has to go?', need: 9, few: true, luck: [0, 25], L: [[2, ['one', 'vee', 'vee'], [['shelf', 'flap'], [], []]], [2, ['vee', 'vee', 'one'], [['flap'], [], []]], [3, ['vee', 'vee', 'one'], [['flap'], [], []]], [2, ['vee', 'vee'], [['flap'], ['flap']]], [2, ['ramp', 'vee', 'vee'], [['flap'], [], []]]] },
  g1: { name: 'Tree or ground', info: 'Sort the food by where it grows', head: 'Where does it grow?', need: 10, sort: true, luck: [250, 1000], L: [[2, ['one', 'gate'], [[], []]], [2, ['vee', 'one'], [[], []]], [2, ['one', 'one'], [['belt'], ['jelly']]], [2, ['one', 'vee'], [['jelly'], []]]] },
  g2: { name: 'Tree or ground, busier', info: 'More food, and more ways to go wrong', need: 10, sort: true, luck: [60, 500], L: [[2, ['one', 'vee', 'one'], [['toast'], ['belt'], []]], [2, ['one', 'vee'], [['belt'], []]], [2, ['vee'], [['shelf', 'knock']]], [2, ['vee', 'one'], [['jelly'], []]], [2, ['one', 'one'], [['shelf', 'flap'], []], [0, 1]]] }
};
const ASK = 'Which of these grow on a tree, and which grow in the ground? Snip each one into the right soup.', group = (p, k) => p.pots[k][1] === p.trees ? 0 : 1; // sorting kitchens: trees = the color of the tree pot, who = which plant each food is
const plants = (p, r) => { p.trees = pick(r, p.pots)[1]; const bag = [0, 1].map(() => shuffle(r, range(4))); p.who = p.foods.map(f => { const g = f[2] === p.trees ? 0 : 1; return g * 4 + bag[g].pop(); }); p.tip = ASK; return p; };
const PLACES = ['The Breakfast Nook', 'The Jelly Larder', 'The Rolling Kitchen', 'The Trapdoor Pantry', 'The Toast Bar', 'The Bump Bistro', 'The Grand Kitchen'];
const TIPS = ['Swipe across a string of sausages to snip it. Every bit of food rolls into the soup of its own color.', 'Pink jelly is bouncy.', 'A belt carries food along.', 'Snip the string of a trapdoor and it swings open. Pick your moment.', 'A toaster catches food and throws it along the dots.', 'Rolling food bumps what\'s waiting on a shelf.', 'A bit of everything. Take a good look first.'];
/** Board number num of a level. The kitchens of the tour are always the same, and every other one is set up here and now. */
async function make(r, lv, breathe, num) {
  if (lv === TOUR_) { const n = near(num, 1, TOUR.length) - 1; return { ...open(TOUR[n]), box: Math.floor(n / 10), tip: n % 10 ? '' : TIPS[n / 10] }; }
  const q = LV[lv], bag = ZOG.shuffle(r, q.L.slice()), hop = r.hop; r.hop = null; let kept = null, way = null; for (let i = hop ? hop[0] : 0; i < 1200; i++) {
    if (hop) { if (kept || i > hop[0]) break; r.to(hop[1]); } const from = [i, r.at()]; await breathe(); const [n, foods, use, wait] = bag[Math.floor(i / 20) % bag.length], p = grow(r, { pots: n, foods, use, open: wait }); if (!p || !hop && !check(p, q.need)) continue; const plain = !p.links.some((c, k) => !p.plan.some(m => m[1] === k)); if (q.few) { if (plain) continue; p.most = p.plan.length; } await breathe();
    const l = hop ? hop[2] : luck(p, r, 100); if (hop) r.to(hop[3]); else if (q.few && fewer(p, r)) continue; from.push(l, r.at()); const off = l < q.luck[0] ? 1 + q.luck[0] - l : l > q.luck[1] ? 1 + l - q.luck[1] : 0; if (off > 400 || kept && off >= kept.off) { if (kept && i > 90) break; continue; } await breathe(); const b = garnish(p, r, 60); if (!b) continue; delete b.share; delete b.idle; b.box = int(r, PLACES.length); if (q.sort) { if (b.foods.some(f => b.foods.filter(g => g[2] === f[2]).length > 4)) continue; plants(b, r); } way = from; if (!off) { r.way = way; return b; } kept = { ...b, off }; if (i > 90) break;
  } if (kept) delete kept.off; r.way = way; return kept; // way = which try it was, so that ahead.js can go right to it
}
/** Can it be done with fewer snips? */
const fewer = (p, r) => { for (let i = 0; i < 80; i++) if (monkey(p, r, start(p), p.most - 1)) return true; return false; };

/* ---------- Hints ---------- */
/* The next move of a plan, put into words. The game stops at that very moment, so nobody has to be quick. */
function tell(p, s, plan) { const [t, k] = plan[0], z = copy(s); while (z.t < t && !z.e) tick(p, z); let m = -1, d0 = .25; z.x.forEach((x, i) => { if (!z.z[i] && !z.o[i] && !z.h[i]) { const d = Math.hypot(x - s.x[i], z.y[i] - s.y[i]); if (d > d0 || m < 0 && !calm(p, z)) { d0 = d; m = i; } } }); return { text: `Snip this string${m >= 0 ? ` when the ${called(p, m)} gets to the pale one` : t - s.t > 50 && !calm(p, s) ? ' when the game stops' : ' now'}.`, k, m, at: m >= 0 ? [z.x[m], z.y[m]] : null, t, then: plan.slice(1) }; }
function hint(p, s) {
  if (s.e) return null; const r = rng(s.t * 31 + s.k), all = (p.stars || []).length, did = (s.did || '').trim().split(' ').filter(Boolean), WAIT = { text: 'Just wait and see!' };
  const ends = way => { if (p.most && s.k + way.length > p.most) return null; const z = copy(s), end = (way.length ? way[way.length - 1][0] : s.t) + 900; let k = 0; while (!z.e && z.t < end) { while (k < way.length && z.t >= way[k][0]) if (!snip(p, z, way[k++][1])) return null; tick(p, z); if (k === way.length && z.n > 40) break; } return z.e === 1 ? z : null; };
  const rest = s.k ? ends([]) : null; if (rest && had(rest) === all) return WAIT;
  let best = ZOG.resume(r, p.plan, did, s.at, s.t, m => String(m[1]), w => { const z = ends(w); return !!z && had(z) === all; }); if (!best && rest) return WAIT;
  if (!best) best = ZOG.resume(r, p.plan, did, s.at, s.t, m => String(m[1]), w => !!ends(w)); // a star is out of reach, or the known way is. Then look for any other
  if (!best) { let top = -1; for (let n = 0; n < 260; n++) { const z = copy(s), w = monkey(p, r, z); if (w && had(z) > top) { best = w; top = had(z); if (top === all) break; } } } return best ? best.length ? tell(p, s, best) : WAIT : { text: 'There\'s no good way on from here. Start over and ask again.' };
}

/* ---------- Looks ---------- */
const { sketch, layer, stamp, caption, oval, live, sprite, dot, settle, crosses } = ZOG, INK = '#33202c';
const box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); }, fill = (c, col, d) => { c.fillStyle = col; c.fill(new Path2D(d)); };
const HUE = [['#ee4b3c', '#b92c22', '#ff9384'], ['#6cc04a', '#418a2a', '#b4ec95'], ['#ffd23f', '#d79b12', '#fff0a8'], ['#5a7be8', '#344fb5', '#a9bdff']];
/** Each food's own mark, for anyone who can't tell tomatoes and peas apart by color: a circle, a triangle, a square or a diamond, the same as on its soup pot. */
const sign = (c, col, x, y, z) => { c.save(); c.translate(x, y); c.scale(z, z); c.fillStyle = col === 2 ? 'rgba(51,32,44,.6)' : 'rgba(255,255,255,.88)'; c.fill(ZOG.path(ZOG.MARKS[col])); c.restore(); };
/* The foods, each about 1 in size */
const FOOD = HUE.map(([a, b, l], k) => [[INK, k === 2 ? 'M-1.16 0Q-1.08-.22-.96-.34Q-.72-1 0-1T.96-.34Q1.08-.22 1.16 0Q1.08.22.96.34Q.72 1 0 1T-.96.34Q-1.08.22-1.16 0z' : oval(0, 0, 1)], [b, k === 2 ? 'M-1 0Q-.9-.88 0-.88T1 0Q.9.88 0 .88T-1 0z' : oval(0, 0, .87)], [a, oval(-.03, -.07, .8, .77)], [l, oval(-.34, -.42, .24, .15)], ...(k === 0 ? [['#3f8a35', 'M0-.62L-.14-.86-.52-.8-.24-1-.3-1.24-.03-1.06.12-1.3.2-1.03.5-1.02.22-.84z']] : k === 1 ? [['#418a2a', 'M-.05-.86Q-.1-1.26.24-1.34Q.5-1.36.5-1.2Q.2-1.2.08-.86z']] : k === 3 ? [[INK, 'M-.34-.98L-.2-.72 0-.9.2-.72.34-.98.3-.6H-.3z'], ['#a9bdff', 'M-.24-.8L-.16-.64 0-.78.16-.64.24-.8.2-.6H-.2z']] : [])]);
{ // the plants of the sorting kitchens, and the colors of their two soups
  const ball = (a, b, l, ...more) => [[INK, oval(0, 0, 1)], [b, oval(0, 0, .87)], [a, oval(-.03, -.07, .8, .77)], [l, oval(-.34, -.42, .24, .15)], ...more], stem = [INK, 'M-.09-.72L-.02-1.32.16-1.32.1-.72z'], leaf = [['#2f6f2a', 'M.06-.98Q.3-1.5.86-1.3Q.66-.82.06-.98z'], ['#6cc04a', 'M.18-1.03Q.36-1.36.7-1.24Q.54-.94.18-1.03z']], tuft = [[INK, 'M-.62-1.5Q-.2-1.3-.1-.86Q-.12-1.3.02-1.66Q.2-1.3.12-.86Q.26-1.3.66-1.46Q.56-.9.2-.66H-.2Q-.56-.9-.62-1.5z'], ['#5aa83c', 'M-.46-1.3Q-.16-1.08-.06-.78Q-.06-1.2.02-1.46Q.12-1.2.1-.78Q.24-1.12.5-1.28Q.42-.92.14-.74H-.16Q-.42-.92-.46-1.3z']];
  FOOD.push(ball('#e2453a', '#a92320', '#ffa598', stem, ...leaf),
    [[INK, 'M0-1.24Q.5-1.24.56-.62Q1.06-.24 1 .3Q.92 1 0 1T-1 .3Q-1.06-.24-.56-.62Q-.5-1.24 0-1.24z'], ['#93a628', 'M0-1.11Q.4-1.1.45-.55Q.92-.2.87.28Q.8.87 0 .87T-.87.28Q-.92-.2-.45-.55Q-.4-1.1 0-1.11z'], ['#c8d84a', 'M-.03-1.02Q.3-1 .34-.5Q.76-.16.72.24Q.64.7-.03.72T-.8.22Q-.84-.18-.4-.52Q-.36-1-.03-1.02z'], ['#eff6a8', oval(-.4, -.16, .16, .24)], [INK, 'M-.08-1.1L.02-1.6.18-1.56.1-1.1z']],
    ball('#ff9a2e', '#d86f10', '#ffd09a', ['#c8620c', oval(.4, .42, .05) + oval(.56, .1, .05) + oval(.1, .56, .05) + oval(-.5, .36, .05)], ['#418a2a', 'M-.34-.92Q0-1.16.36-.92Q0-.66-.34-.92z']),
    ball('#8a56b8', '#5a3185', '#c9a3ea', ['rgba(60,25,95,.45)', 'M.04-.84Q.34-.2.1.66Q.18-.2-.06-.84z'], stem),
    [...tuft, [INK, 'M-.84-.5Q-.8-.94 0-.96T.84-.5Q.86.5.24 1.2Q0 1.42-.24 1.2Q-.86.5-.84-.5z'], ['#d8611a', 'M-.71-.48Q-.68-.82 0-.83T.71-.48Q.72.44.16 1.1Q0 1.26-.16 1.1Q-.72.44-.71-.48z'], ['#ff8d3a', 'M-.66-.48Q-.62-.74-.04-.75T.52-.46Q.5.34.02.96Q-.6.4-.66-.48z'], ['#c4530f', 'M.3-.36H.66V-.28H.34zM-.64.18H-.3V.26H-.6zM.16.5H.5L.46.58H.2z']],
    [[INK, 'M-1-.08Q-1.04-.84-.34-.94Q.42-1.08.88-.56Q1.2.08.84.68Q.34 1.12-.36.94Q-.94.74-1-.08z'], ['#a4733c', 'M-.87-.08Q-.9-.73-.3-.81Q.36-.94.77-.49Q1.04.06.74.59Q.3.98-.31.82Q-.82.65-.87-.08z'], ['#cfa066', 'M-.8-.12Q-.8-.68-.28-.74Q.3-.86.62-.46Q.86.02.58.42Q.18.72-.32.6Q-.78.46-.8-.12z'], ['#8a5c2a', oval(.52, -.5, .08, .05) + oval(-.62, .1, .08, .05) + oval(.62, .3, .07, .05) + oval(-.1, .66, .08, .05)]],
    [[INK, 'M-.2.8Q0 1.2-.06 1.6L.08 1.6Q.16 1.2.24.8z'], ...tuft, ...ball('#b0305e', '#7a173c', '#e88aa8')],
    [[INK, 'M-.2.8Q0 1.2-.06 1.6L.08 1.6Q.16 1.2.24.8z'], ...tuft, ...ball('#f0507e', '#c02a58', '#ffb3c8'), ['#fff6f8', 'M-.78.34Q0 .14.78.34Q.62.84 0 .86T-.78.34z']]);
  HUE.push(['#5fae4a', '#3a7a2c', '#a9df92'], ['#a5714a', '#744a2b', '#d9ab84']);
}
const BADGE = [[['#8a5a34', 'M-.05.02H.05V.26H-.05z'], ['#3f8a35', oval(0, -.1, .22, .2)], ['#6cc04a', oval(-.05, -.14, .12, .1)]], [['#6cc04a', 'M-.16-.2Q-.04-.2 0-.04Q.04-.2.16-.2Q.12-.06.03-.02H-.03Q-.12-.06-.16-.2z'], ['#744a2b', 'M-.28 0H.28Q.24.28 0 .29T-.28 0z'], ['#ff8d3a', 'M-.07 0H.07L0 .22z']]];
const face = (c, mood, t) => { const wink = t % 190 < 6; sprite(c, 'soface' + mood + wink, [-.6, -.3, 1.2, .95], 0, 0, 1, c => { for (const q of [-.3, .3]) { if (wink) line(c, INK, .1, `M${q - .12}-.02H${q + .12}`); else { dot(c, INK, q, -.02, mood === 'eek' ? .17 : .13); dot(c, '#fff', q + .04, -.07, .05); } } if (mood === 'eek') dot(c, INK, 0, .38, .13); else line(c, INK, .09, 'M-.17 .3Q0 .46.17 .3'); }); };
/** A pot of soup: how it looks when it's waiting, happy, or disgusted */
const potArt = (c, col, bad, got) => {
  const [a, b, l] = HUE[col]; fill(c, INK, 'M-1.34.44Q-1.4.24-1.14.24H1.14Q1.4.24 1.34.44Q1.3.66 1.06.62L.98 1.72Q.94 1.98.66 1.98H-.66Q-.94 1.98-.98 1.72L-1.06.62Q-1.3.66-1.34.44z'); fill(c, b, 'M-1.24.4Q-1.26.34-1.14.34H1.14Q1.26.34 1.24.4Q1.18.54.96.5L.88 1.68Q.84 1.88.64 1.88H-.64Q-.84 1.88-.88 1.68L-.96.5Q-1.18.54-1.24.4z'); fill(c, a, 'M-.94.34H.94L.84 1.6Q.8 1.76.6 1.76H-.6Q-.8 1.76-.84 1.6z'); fill(c, l, 'M-.78.62H-.6L-.56 1.4H-.7z');
  c.fillStyle = INK; c.beginPath(); c.ellipse(0, .2, 1.1, .3, 0, 0, 7); c.fill(); c.fillStyle = bad ? '#8a9a3c' : b; c.beginPath(); c.ellipse(0, .2, .99, .22, 0, 0, 7); c.fill(); c.fillStyle = bad ? '#b9c95c' : l; c.globalAlpha = .75; c.beginPath(); c.ellipse(0, .23, .84, .15, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  // its face, and what belongs in it
  dot(c, INK, 0, 1.48, .37); dot(c, '#fff8ea', 0, 1.48, .3); if (col > 3) stamp(c, BADGE[col - 4], 0, 1.48, 1); else { stamp(c, FOOD[col], 0, col === 0 ? 1.51 : 1.48, .2); sign(c, col, 0, 1.48, .26); } const y = .84; for (const q of [-.42, .42]) { if (bad) line(c, INK, .1, `M${q - .13} ${y - .1}L${q + .11} ${y}L${q - .13} ${y + .1}`.replace(/.*/, m => q > 0 ? `M${q + .13} ${y - .1}L${q - .11} ${y}L${q + .13} ${y + .1}` : m)); else if (got) line(c, INK, .09, `M${q - .14} ${y + .04}Q${q} ${y - .16} ${q + .14} ${y + .04}`); else { dot(c, INK, q, y, .13); dot(c, '#fff', q + .04, y - .05, .05); } } if (bad) { fill(c, INK, `M-.2 ${y + .24}Q0 ${y + .1}.2 ${y + .24}V${y + .3}H-.2z`); fill(c, '#d85a6a', `M-.1 ${y + .25}h.2v.12q-.1.1-.2 0z`); } else if (got) fill(c, INK, `M-.18 ${y + .1}H.18Q.15 ${y + .3} 0 ${y + .3}T-.18 ${y + .1}z`); else line(c, INK, .08, `M-.13 ${y + .15}Q0 ${y + .26}.13 ${y + .15}`);
};
const pot = (c, s, k, col, x, t, slim, look) => {
  const a = HUE[col][0], got = s.o.filter(v => v === k + 1).length, bad = s.w === k, last = Math.max(0, ...s.q.map((v, i) => s.o[i] === k + 1 ? v : 0)), u = last ? Math.min(1, (t - last) / 26) : 1; c.save(); c.translate(x, LINE); if (slim) c.scale(.9, 1); if (u < 1) c.translate(0, Math.sin(u * Math.PI) * .12);
  sprite(c, `sopot${col}${bad ? 'x' : got ? 'y' : ''}`, [-1.45, -.2, 2.9, 2.3], 0, 0, 1, c => potArt(c, col, bad, got));
  for (let i = 0; i < 3; i++) { const q = ((t / 70 + i * .37) % 1); dot(c, a, -.5 + i * .48, .22, .1 * Math.sin(q * Math.PI)); }
  if (u < 1) for (let i = 0; i < 7; i++) dot(c, bad ? '#b9c95c' : a, (i - 3) * .3 * (.5 + u), .1 - Math.sin(u * Math.PI) * (1.1 - Math.abs(i - 3) * .22), .11); s.o.map((v, i) => v === k + 1 ? i : -1).filter(i => i >= 0).forEach((q, i) => stamp(c, FOOD[look(q)], -.36 * (got - 1) / 2 + i * .36, .16, .2));
  c.restore();
};
/* A star cut from a carrot, and the toaster */
const ray = (R1, R2, y = 0) => range(10).map(i => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? R2 : R1; return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(2)} ${(Math.sin(a) * q + y).toFixed(2)}`; }).join('') + 'z';
const STAR = c => { c.lineJoin = 'round'; line(c, INK, .5, ray(.86, .46)); fill(c, INK, ray(.86, .46)); line(c, '#e8641b', .26, ray(.84, .44, .03)); fill(c, '#e8641b', ray(.84, .44, .03)); line(c, '#ff9a3d', .2, ray(.76, .38, -.03)); fill(c, '#ff9a3d', ray(.76, .38, -.03)); dot(c, '#ffc27a', 0, 0, .27); dot(c, '#f07c25', 0, 0, .13); }, star = (c, x, y, z, a) => sprite(c, 'socarrot', [-1.2, -1.2, 2.4, 2.4], x, y, z, STAR, false, a || 0);
const toaster = c => { box(c, INK, -.98, .14, 1.96, 1.2, .3); for (const q of [-.6, .6]) box(c, INK, q - .17, 1.26, .34, .2, .08); box(c, '#e8573f', -.88, .24, 1.76, 1, .22); box(c, '#ff927a', -.74, .32, 1.2, .13, .07); box(c, '#b93a26', -.88, 1.04, 1.76, .2, .1); box(c, INK, -.66, .12, 1.32, .16, .08); dot(c, INK, -.42, .72, .1); dot(c, INK, .3, .72, .1); dot(c, '#fff', -.39, .68, .04); dot(c, '#fff', .33, .68, .04); };
/* The seven places: wall, tiles, a tile here and there, what's under the pots, and its light edge */
const ROOMS = [['#cfe9e4', '#dbf0ec', '#c0e2db', '#59616f', '#7a8494'], ['#f4d3e0', '#fbe3ec', '#f0c4d6', '#7a4a62', '#a06a85'], ['#cddcec', '#dde9f5', '#bdd0e6', '#4a5670', '#6d7c9a'], ['#ecd9bd', '#f6e8d2', '#e4cba6', '#6e4a33', '#946a4d'], ['#f6e3a6', '#fcf0c6', '#f1d889', '#6d5a35', '#957f50'], ['#ddd3ef', '#eae2f7', '#cfc1e8', '#554a72', '#7a6d9c'], ['#c8e3c4', '#d9efd5', '#b7d8b2', '#45604a', '#668a6c']];
const SAUSAGE = [[INK, 'M-.34-.2Q-.62-.18-.62 0T-.34.2H.34Q.62.18.62 0T.34-.2z'], ['#c4553c', 'M-.32-.12Q-.52-.1-.52 0T-.32.12H.32Q.52.1.52 0T.32-.12z'], ['#ef9a78', 'M-.32-.08H.1Q.16-.03.1-.01H-.32Q-.42-.04-.32-.08z']];
function view(G) {
  const { p } = G, room = ROOMS[(p.box || 0) % ROOMS.length], stars = p.stars || [], toast = p.toast || []; let clock = 0, said = '', strands = [], loose = [], seen = null, trail = [], mark = null, halt = false, told = false, pops = [], hushed = false, t = 0; const look = i => p.who ? 4 + p.who[i] : p.foods[i][2]; const quiet = ZOG.still(), bits = c => Math.max(2, Math.round(c.l / .52));
  const fresh = s => { seen = s; loose = []; pops = []; mark = null; strands = p.links.map((c, k) => { if (!s.on[k]) return null; const [a, z] = ends(p, s, c), n = bits(c); return range(n + 1).map(i => { const x = a[0] + (z[0] - a[0]) * i / n, y = a[1] + (z[1] - a[1]) * i / n; return [x, y, x, y]; }); }); };
  const beads = () => { const s = G.s; p.links.forEach((c, k) => { if (strands[k] && s.on[k]) { if (asleep(s, k)) return; const [a, z] = ends(p, s, c); settle(strands[k], c.l / bits(c), a, z); } else if (strands[k]) { loose.push({ b: strands[k], a: null, l: c.l / bits(c), t: 0 }); strands[k] = null; } }); loose = loose.filter(o => { settle(o.b, o.l, o.a, null, 5); return ++o.t < 50; }); };
  const letGo = () => { mark = G.hint = null; halt = false; G.live(); }, did = () => { const s = G.s, next = halt && mark && mark.then.length && mark.then[0][0] < s.t + 160 && s.did.trim().split(' ').pop() === String(mark.k) ? tell(p, s, mark.then) : null; mark = null; halt = false; G.hint = next; if (navigator.vibrate) navigator.vibrate(8); go.begin(); G.live(); };
  const swipe = (x0, y0, x1, y1) => { const s = G.s; let any = false; if (s.e) return false; p.links.forEach((c, k) => { const b = strands[k]; if (!b || !s.on[k]) return; const i = crosses(b, x0, y0, x1, y1); if (i && chop(k, i)) any = true; }); return any; };
  /** Cuts string k at bead i. */
  const chop = (k, i) => { const s = G.s, b = strands[k], c = p.links[k], m = b[i]; if (p.most && s.k >= p.most) { pops.push({ x: m[0], y: m[1], t: 0, k: 'none' }); return false; } const l = c.l / bits(c), [a] = ends(p, s, c); snip(p, s, k); strands[k] = null; if (i > 1) loose.push({ b: b.slice(0, i), a: c.j === undefined ? a : null, l, t: 0 }); if (i < b.length - 1) loose.push({ b: b.slice(i).map(o => o.slice()), a: null, l, t: 0 }); pops.push({ x: m[0], y: m[1], t: 0, k: 'snip' }); did(); return true; };
  const asleep = (s, i) => { const c = p.links[i]; return !!s.on[i] && (c.to === 'f' || !!s.z[c.i] && (c.j === undefined || !!s.z[c.j])); };
  /* The wall, the boards, and every string that hangs still: drawn once, until something changes. */
  const back = layer(W, H, c => {
    c.fillStyle = room[0]; c.fillRect(0, 0, W, H); for (let y = 0; y < 13; y++) for (let x = -1; x < 8; x++) box(c, room[(x * 7 + y * 5) % 9 === 0 ? 2 : 1], x * 1.45 + (y % 2) * .72 + .04, y * 1.12 + .04, 1.37, 1.04, .08);
    const g = c.createRadialGradient(W / 2, H * .42, 4, W / 2, H * .5, 10.5); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(51,32,44,.16)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    box(c, INK, -.2, H - .92, W + .4, 1.4); box(c, room[3], -.2, H - .82, W + .4, 1.4); box(c, room[4], -.2, H - .82, W + .4, .16); for (const [x] of p.pots) { box(c, INK, x - .95, H - .86, 1.9, .24, .1); for (let i = -2; i < 3; i++) fill(c, i % 2 ? '#ff9d2e' : '#4aa8ff', `M${x + i * .32 - .13} ${H - .62}Q${x + i * .32 - .16} ${H - .82} ${x + i * .32} ${H - .98}Q${x + i * .32 + .16} ${H - .82} ${x + i * .32 + .13} ${H - .62}z`); }
    // where a toaster throws things, as far as it goes up and a bit beyond
    for (const o of toast) { let x = o[0], y = o[1] - .35, v = o[3]; for (let k = 1; k < 200 && y < o[1] + 1.2; k++) { v += G9; x += o[2]; y += v; if (k % 5 === 0 && y > .2) { const u = near(1 - (v + .1) / .25, .25, 1); c.globalAlpha = .75 * u; dot(c, INK, x, y, .1); c.globalAlpha = u; dot(c, '#fff', x, y, .065); } } c.globalAlpha = 1; }
    // soft shadows on the wall
    for (const b of p.boards) line(c, 'rgba(51,32,44,.13)', TH * 2 + .16, `M${b[0] + .06} ${b[1] + .24}L${b[2] + .06} ${b[3] + .24}`); for (const o of toast) box(c, 'rgba(51,32,44,.13)', o[0] - .9, o[1] + .36, 1.96, 1.24, .3);
    for (const b of p.boards) if (b[4] !== JELLY) plank(c, b, b[4]); const s = G.s; p.links.forEach((k, i) => { if (strands[i] && asleep(s, i)) strand(c, strands[i], 1); if (k.a) hook(c, ...k.a); });
  });
  const plank = (c, b, kind) => { const d = `M${b[0]} ${b[1]}L${b[2]} ${b[3]}`; line(c, INK, TH * 2 + .16, d); if (kind > 1) { line(c, '#4b5566', TH * 2, d); return; } line(c, '#c98a4a', TH * 2, d); const a = Math.atan2(b[3] - b[1], b[2] - b[0]); c.save(); c.translate(b[0], b[1]); c.rotate(a); const l = Math.hypot(b[2] - b[0], b[3] - b[1]); line(c, '#e5b377', .06, `M.02-.07H${l - .05}`); line(c, '#a36a32', .04, `M.4 .05H${l * .45}M${l * .55} .03H${l - .4}`); for (const x of [.16, l - .16]) { dot(c, '#7a4a22', x, 0, .075); dot(c, '#e8edf5', x, 0, .045); } c.restore(); };
  const strand = (c, b, al) => { c.globalAlpha = al; for (let i = 1; i < b.length; i++) { const [x0, y0] = b[i - 1], [x1, y1] = b[i], l = Math.hypot(x1 - x0, y1 - y0); sprite(c, 'sosage', [-.66, -.24, 1.32, .48], (x0 + x1) / 2, (y0 + y1) / 2, near(l, .3, .7) * .92, k => { for (const [col, d] of SAUSAGE) fill(k, col, d); }, false, Math.atan2(y1 - y0, x1 - x0) || 1e-6); } c.globalAlpha = 1; };
  const hook = (c, x, y) => sprite(c, 'sohook', [-.35, -.35, .7, .7], x, y, 1, k => { dot(k, INK, 0, 0, .3); dot(k, '#c9d2de', 0, 0, .22); dot(k, '#7d8899', 0, 0, .1); dot(k, '#fff', -.09, -.1, .06); });
  const scissors = (c, x, y, a, o) => { c.save(); c.translate(x, y); c.rotate(a); for (const q of [-1, 1]) { c.save(); c.rotate(q * o); line(c, INK, .2, 'M-.1 0L.62 0'); line(c, '#e8edf5', .11, 'M-.1 0L.62 0'); c.strokeStyle = INK; c.lineWidth = .17; c.beginPath(); c.arc(-.3, q * .1, .15, 0, 7); c.stroke(); c.strokeStyle = '#e8453c'; c.lineWidth = .09; c.stroke(); c.restore(); } dot(c, INK, 0, 0, .06); c.restore(); };
  const food = (c, x, y, col, turn, mood) => { c.save(); c.translate(x, y); if (turn) c.rotate(turn); stamp(c, FOOD[col], 0, 0, R); c.scale(R, R); if (col < 4) sign(c, col, 0, -.52, .3); if (mood) face(c, mood, t + col * 47); c.restore(); }, turns = [];
  const paint = sketch(G, W, H, c => {
    const s = G.s; if (s !== seen) fresh(s); back(c, s.on.join('') + s.z.join('')); if (G.hint && G.hint.k !== undefined) mark = G.hint; const glow = (x, y, r) => { c.globalAlpha = .55 + .3 * Math.sin(Date.now() / 160); c.strokeStyle = '#ff7a1f'; c.lineWidth = .14; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = 1; };
    for (const b of p.boards) if (b[4] > 1) { const l = b[2] - b[0], d = b[4] === RIGHT ? 1 : -1; for (let x = ((quiet ? 0 : t * .042 * d) % .5 + .5) % .5; x < l; x += .5) line(c, '#ffd23f', .07, `M${b[0] + x - d * .07} ${b[1] - .08}L${b[0] + x + d * .06} ${b[1]}L${b[0] + x - d * .07} ${b[1] + .08}`); for (const x of [b[0], b[2]]) { dot(c, INK, x, b[1], .17); dot(c, '#aab4c4', x, b[1], .09); } }
    p.boards.forEach((b, k) => { if (b[4] !== JELLY) return; const l = Math.hypot(b[2] - b[0], b[3] - b[1]), u = s.jig === k + 1 ? Math.min(1, (s.t - s.jt) / 24) : 1, q = u < 1 ? Math.sin(u * 14) * (1 - u) * .22 : 0; c.save(); c.translate((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); c.rotate(Math.atan2(b[3] - b[1], b[2] - b[0])); c.scale(1 + q * .3, 1 - q); box(c, INK, -l / 2 - .2, -TH - .09, l + .4, TH * 2 + .34, .2); box(c, '#e85fa4', -l / 2 - .12, -TH - .01, l + .24, TH * 2 + .18, .15); box(c, '#ffa9d2', -l / 2, -TH + .03, l * .7, .08, .04); for (let x = -l / 2 + .15; x < l / 2; x += .42) dot(c, '#ffc9e2', x, .1, .07); c.restore(); });
    p.flaps.forEach((o, i) => { plank(c, flapAt(o, s.f[i]), WOOD); dot(c, INK, o[0], o[1], .2); dot(c, '#aab4c4', o[0], o[1], .12); });
    p.links.forEach((k, i) => { if (strands[i] && !asleep(s, i)) { strand(c, strands[i], 1); if (k.a) hook(c, ...k.a); } }); for (const o of loose) strand(c, o.b, 1 - o.t / 50);
    stars.forEach((o, i) => { if (!s.g[i]) star(c, o[0], o[1] + (quiet ? 0 : Math.sin(t * .045 + i * 2) * .06), .4, quiet ? 0 : Math.sin(t * .03 + i) * .14); });
    p.pots.forEach(([x, col], k) => pot(c, s, k, p.who ? 4 + group(p, k) : col, x, s.t, p.pots.length > 3, look)); if (p.who) p.pots.forEach(([x], k) => { box(c, INK, x - 1.62, H - .56, 3.24, .56, .1); caption(c, group(p, k) ? 'In the ground' : 'On a tree', x, H - .27, .42, '#fff', null); }); if (p.pots.length) for (let i = 0; i < s.x.length; i++) { if (s.o[i] > 0) { const u = (s.t - s.q[i]) / 8; if (u < 1) { c.save(); c.beginPath(); c.rect(0, 0, W, LINE + .25); c.clip(); food(c, s.x[i], s.y[i] + u * .9, look(i), turns[i]); c.restore(); } continue; } const fast = Math.hypot(s.vx[i], s.vy[i]); food(c, s.x[i], s.y[i], look(i), turns[i] || 0, s.o[i] < 0 || fast > .13 ? 'eek' : 'ok'); if (s.o[i] < 0 && s.x[i] > 0 && s.x[i] < W) for (let k = 0; k < 5; k++) dot(c, HUE[p.foods[i][2]][0], s.x[i] + (k - 2) * .34, H - .42 + (k % 2) * .1, .13); }
    toast.forEach((o, i) => { const u = s.pop === i + 1 ? near((s.t - s.pt) / 14, 0, 1) : 1, on = s.h.indexOf(i + 1), wait = on >= 0 ? s.c[on] / TOAST : 0; c.save(); c.translate(o[0], o[1] + (u < 1 ? -Math.sin(u * Math.PI) * .16 : 0) + (wait && !quiet ? Math.sin(s.t * 1.3) * .025 : 0)); sprite(c, 'sotoast', [-1.05, .05, 2.1, 1.5], 0, 0, 1, toaster); box(c, INK, .93, .4 + wait * .4, .22, .2, .07); if (wait) { c.globalAlpha = .5 + .3 * Math.sin(s.t * .5); box(c, '#ffb03a', -.6, .14, 1.2, .1, .05); c.globalAlpha = 1; } c.restore(); });
    if (mark) { const b = strands[mark.k]; if (mark.at) { c.globalAlpha = .5; food(c, ...mark.at, look(mark.m), 0); c.globalAlpha = 1; glow(...mark.at, .62); } if (b) { const [x, y] = mark.spot = ZOG.clear(b, strands); glow(x, y, .5); } }
    for (const o of pops) { const u = o.t / 24; c.globalAlpha = 1 - u; if (o.k === 'snip') scissors(c, o.x, o.y, -.6, .5 * (1 - u)); else if (o.k === 'star') for (let i = 0; i < 8; i++) dot(c, i % 2 ? '#ff9a3d' : '#fff', o.x + Math.cos(i * .785) * (.4 + u * .8), o.y + Math.sin(i * .785) * (.4 + u * .8), .1); else caption(c, 'No snips left!', near(o.x, 2.6, W - 2.6), o.y - u * .5, .6, '#fff', INK); c.globalAlpha = 1; }
    if (halt && !told) caption(c, 'Now!', W / 2, 1.5, 1.1, '#fff', INK);
    if (trail.length > 1) { c.strokeStyle = 'rgba(255,255,255,.85)'; for (let i = 1; i < trail.length; i++) { c.lineWidth = .16 * i / trail.length; c.beginPath(); c.moveTo(...trail[i - 1]); c.lineTo(...trail[i]); c.stroke(); } const [a, b] = trail.slice(-2); scissors(c, b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), .35); }
    stars.forEach((o, i) => { const x = .55 + i * .64; dot(c, 'rgba(51,32,44,.32)', x, .5, .29); if (i < had(s)) star(c, x, .5, .3); });
    if (p.most) { const n = p.most - s.k; box(c, 'rgba(255,255,255,.88)', W - 3.1, .16, 2.9, .72, .36); caption(c, `${many(n, 'snip')} left`, W - 1.65, .53, .46, n ? INK : '#b92c22', null); }
    if (s.e === 1 && s.l > 18) caption(c, ['Dinner is served!', 'Tasty!', 'Souper!', 'Soup-erb!'][had(s)], W / 2, 2.2, 1, '#fff', INK); else if (s.e > 1 && s.l > 8) caption(c, s.e === 2 ? 'Yuck, wrong soup!' : s.o.some((v, i) => v < 0 && (s.x[i] < 0 || s.x[i] > W)) ? 'It rolled away!' : 'Splat!', W / 2, 2.2, .9, '#fff', INK);
    if (hushed && !go.going && !G.won && !s.e) { c.fillStyle = 'rgba(51,32,44,.86)'; c.fillRect(0, 6.4, W, 2); caption(c, 'Paused', W / 2, 7, .8, '#fff', null); caption(c, 'Tap to go on', W / 2, 7.85, .52, '#ffd7c2', null); }
  }, 2);
  function step(dt) {
    const due = () => mark && !G.s.e && G.s.t >= mark.t; if (halt = !!due()) { clock = .5 / SEC; return paint(); } clock += mark ? dt * .6 : dt; while (clock > 1 / SEC && !due()) { clock -= 1 / SEC; go.mark(); t++; const s = G.s; if (s !== seen) fresh(s); const end = s.e, g = s.g.slice(); tick(p, s); beads(); s.g.forEach((v, i) => { if (v && !g[i]) pops.push({ x: stars[i][0], y: stars[i][1], t: 0, k: 'star' }); }); for (let i = 0; i < s.x.length; i++) if (!s.z[i] && !s.o[i]) turns[i] = (turns[i] || 0) + s.vx[i] / R * .8; else if (s.z[i]) turns[i] = 0; pops = pops.filter(o => ++o.t < 24); if (s.e && !end) { mark = G.hint = null; G.live(); } if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    const s = G.s, q = [s.e, s.k, had(s), s.o.join('')].join(); if (q !== said) { said = q; const h = G.hint; G.live(); G.hint = h; } go.show(paint, clock); G.aim();
  }
  const go = live(G, step, () => { hushed = true; paint(); }, s => [[s.x, ...s.x.keys()], [s.y, ...s.y.keys()], [s.f, ...s.f.keys()], [turns, ...s.x.keys()], ...[...strands, ...loose.map(o => o.b)].flatMap(b => b ? b.map(o => [o, 0, 1]) : [])]), wakeUp = () => { if (go.going) return false; const was = hushed; hushed = false; go.begin(); return was; };
  return { w: W, h: H, step, spot: () => mark && mark.spot,
    spots: () => G.s.e || G.s !== seen ? [] : p.links.map((c, k) => k).filter(k => strands[k] && G.s.on[k]).map(k => { const c = p.links[k], [x, y] = ZOG.clear(strands[k], strands); return { id: k, x: x - .5, y: y - .5, w: 1, h: 1, round: true, say: c.to === 'f' ? 'The string of a trapdoor' : `The string of the ${called(p, c.i)}`, go() { if (wakeUp()) return; const b = strands[k]; if (!b) return; let i = 1, d = 9; b.forEach((o, j) => { const q = Math.hypot(o[0] - x, o[1] - y); if (j && q < d) { d = q; i = j; } }); chop(k, i); } }; }).sort((a, b) => a.x - b.x),
    draw() { const h = G.hint; if (h && h.k !== undefined && h !== mark) { mark = h; told = !h.at; hushed = false; G.pick(h.k); } else if (!h && halt) mark = null; halt = false; if (!hushed) go.begin(); paint(); }, tap(x, y) { if (wakeUp()) return; swipe(x - .35, y - .02, x + .35, y + .02) || swipe(x - .02, y - .35, x + .02, y + .35) || halt && letGo(); },
    drag(x, y, x0, y0, first) { if (first) { wakeUp(); trail = [[x0, y0]]; } if (G.s.e) { trail = []; return true; } const [a, b] = trail[trail.length - 1] || [x0, y0]; swipe(a, b, x, y); trail.push([x, y]); if (trail.length > 9) trail.shift(); return true; }, drop() { trail = []; } };
}
const stuck = (p, s) => !s.e && s.k && s.n > 40 && s.o.some(v => !v) && (p.most ? s.k >= p.most : !s.on.some(v => v)) && s.f.every(v => !v || v >= FLIP);
/** The one that spoiled dinner */
const wrong = (p, s) => { const i = s.o.findIndex((v, i) => v === s.w + 1 && p.foods[i][2] !== p.pots[s.w][1]), n = called(p, i); return p.who ? `${/^[aeiou]/.test(n) ? 'An' : 'A'} ${n} grows ${p.who[i] < 4 ? 'on a tree, not in the ground' : 'in the ground, not on a tree'}.` : `The ${n} went into the ${FOODS[p.pots[s.w][1]]} soup. Yuck!`; };
const won = (p, s) => s.e === 1 && s.l >= CHEER, lost = (p, s) => s.e > 1 && s.l >= SAD ? s.e === 2 ? wrong(p, s) : `The ${called(p, s.o.findIndex(v => v < 0))} missed the pots.` : stuck(p, s) ? p.most && s.on.some(v => v) ? 'No snips left, and dinner isn\'t ready.' : 'Something got stuck up there.' : false;
ZOG.add({
  id: 'souperball', main: 'tour', name: 'Souperball', kind: 'Snip and roll', noTime: true, noBack: true, retry: true, quick: true, unit: 'soup', like: 'snipmunk', tags: ['Limited'],
  goal: 'Dinner hangs from strings of sausages. Snip them so every bit of food rolls into the soup of its own color.',
  theme: { bg: '#e6f5f1', rise: '#c4e4dd', line: '#86bdb2', text: '#33202c', dim: '#5b4a57', hot: '#a8321f', ink: '#ffffff' }, art: '',
  rules: ['Swipe across a string of sausages to <b>snip</b> it.', 'Every bit of food has to land in the pot of its own color: tomato in the red one, pea in the green one, lemon in the yellow one, blueberry in the blue one.', 'Food rolls down boards, bounces off pink jelly, and rides along the belts. A board that hangs from a string swings down once you snip it.', 'Food bumps into other food, so <b>which string goes first</b>, and when, makes all the difference.', 'A <b>toaster</b> catches food and throws it out again, along the dots. Three <b>carrot stars</b> hang along the way. Whatever food you like can pick them up.', 'One bit in the wrong soup or on the floor, and dinner is ruined. Tap to try again.', '<b>The Seven Kitchens</b><br>Seventy picked kitchens in seven places, and each place has something new. Stuck? You can go up to two levels ahead. Every other level never runs out: there\'s always a new kitchen.', 'In <b>Where does it grow?</b> one soup is for food that grows on trees, and the other for food that grows in the ground.', 'In the levels with a set number of snips, some strings are better left alone. A hint shows the next snip, and where the food should be when you do it.', 'Each food and its soup wear the same mark: a circle, a triangle, a square or a diamond. Match those if the colors are hard to tell apart.'],
  levels: { [TOUR_]: { name: 'The Seven Kitchens', info: 'Seventy levels in seven places', stages: true, last: 70, ahead: 2 }, ...Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head }])) }, make, start, won, lost, view, hint, rev: 2,
  land: c => PLACES[c], stars: (p, s) => had(s), clock: () => '',
  rate: (p, s) => [had(s), 'Every carrot star counts.'],
  extra: (p, s) => `${['No carrot stars', 'One carrot star', 'Two carrot stars', 'All three carrot stars'][had(s)]}, in ${many(s.k, 'snip')}.`,
  keys: 'Tab or the arrow keys go from string to string, and Enter snips.',
  status: (p, s) => s.e === 1 ? 'Everything is in the right soup!' : s.e === 2 ? 'Yuck! That was the wrong soup.' : s.e ? 'Oh no, dinner is on the floor!' : p.most ? `${many(Math.max(0, p.most - s.k), 'snip')} left.` : !s.k ? p.tip || 'Swipe across the sausages to snip them.' : `${s.o.filter(v => v > 0).length} of ${p.foods.length} in the soup.`
});
const S_ = ZOG.get('souperball'); S_.parts = { LV, TOUR, open, make, start, copy, tick, snip, follow, sure, monkey, hint, ends, calm, flapAt, had, grow, check, luck, garnish };
{ const F = (k, x, y, z) => `<g transform="translate(${x} ${y}) scale(${z})">${ZOG.svg(FOOD[k])}<circle cx="-.3" cy="0" r=".14" fill="${INK}"/><circle cx=".3" cy="0" r=".14" fill="${INK}"/><path d="M-.17.3Q0 .46.17.3" stroke="${INK}" stroke-width=".1" fill="none" stroke-linecap="round"/></g>`, L = (x, y, a, z) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})">${ZOG.svg(SAUSAGE)}</g>`, P = (x, k) => `<g transform="translate(${x} 66)"><path d="M-20 0H20L17 21Q16 25 12 25H-12Q-16 25-17 21z" fill="${INK}"/><path d="M-17.500 2H17.500L15 20Q14 23 11 23H-11Q-14 23-15 20z" fill="${HUE[k][0]}"/><ellipse rx="21" ry="5.500" fill="${INK}"/><ellipse rx="18.500" ry="4" fill="${HUE[k][1]}"/><ellipse cy=".6" rx="15.500" ry="2.600" fill="${HUE[k][2]}"/><circle cx="-6" cy="12" r="2.200" fill="${INK}"/><circle cx="6" cy="12" r="2.200" fill="${INK}"/><path d="M-3 16q3 3 6 0" stroke="${INK}" stroke-width="1.600" fill="none" stroke-linecap="round"/></g>`; S_.art = '<rect width="120" height="90" fill="#d9efeb"/><path d="M0 18H120M0 36H120M0 54H120M20 0V18M50 0V18M80 0V18M110 0V18M5 18V36M35 18V36M65 18V36M95 18V36M20 36V54M50 36V54M80 36V54M110 36V54" stroke="#bfe0da" stroke-width="1.500"/><rect y="84" width="120" height="6" fill="#59616f"/>' + P(31, 0) + P(89, 1) + L(31, 5, 90, 10) + L(31, 16, 90, 10) + F(0, 31, 32, 11.5) + L(98, 3, 100, 10) + L(95, 13.5, 105, 10) + F(1, 89, 30, 11.5) + `<path d="M50 44L74 50" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M50 44L74 50" stroke="#c98a4a" stroke-width="3.600" stroke-linecap="round"/>`; }
}
