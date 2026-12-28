/* Snipmunk: a chipmunk with a pair of scissors and very roomy cheeks. Snip the ropes so the acorn drops, swings and floats into its mouth. */
{
const { rng, int, pick, many, range } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v)), SEC = 60, TAU = Math.PI * 2;
/* The world is W by H. AR = how big the acorn is, MOUTH = how close it has to come, BERRY = how close to pick one up. Speeds are for a sixtieth of a second. */
const TOUR_ = 'tour';
const W = 10, H = 15, AR = .46, FALL = 19 / 3600, MOUTH = .95, BERRY = .9, POOF = 4.2, HOP = 8.8 / 60, UP = 2.8 / 60, GUST = 6.4 / 60, STING = .3 + AR * .75, CRAWL = 1.25 / 60, SLIDE = 13 / 60, CHEER = 75, SAD = 35;
/* A board: a = the acorn, m = the mouth, ropes [x, y, length], hooks [x, y, reach] throw a rope when the acorn comes near, bubbles [x, y], caps [x, y, nx, ny] = springy mushrooms, puffs [x, y, dx, dy] = bellows,
   thorns [x, y, dx, dy, half] = a prickly twig, spins [x, y, half, speed, start] = one that turns, wasps [x, y, x, y, period, start], slides [rope, x, y, x, y] = a peg on a rail, holes [x, y, nx, ny] in pairs, bugs [peg] = a weevil on that rope,
   berries [x, y, seconds], plan = [tick, what, which, where to] */

/* ---------- What happens ---------- */
/* r = each rope: 1 holds, 0 is cut. h = each hook: 0 is waiting, a length = holding, -1 = cut. b = bubbles left, u = in a bubble, c = how long until each bellows can puff again, g = berries picked, z = where each peg is on its rail (0 to 1), y_ = where it's headed,
   d = how far down each weevil is, f = ticks since the first move, still = nothing has moved yet, e = 1 eaten, 2 stung, 3 thorns, 4 gone, 5 weevil */
const LISTS = ['ropes', 'hooks', 'bubbles', 'caps', 'puffs', 'thorns', 'spins', 'wasps', 'slides', 'holes', 'bugs', 'berries'];
const start = p => ({ t: 0, f: 0, x: p.a[0], y: p.a[1], vx: 0, vy: 0, r: p.ropes.map(() => 1), h: p.hooks.map(() => 0), b: p.bubbles.map(() => 1), u: 0, c: p.puffs.map(() => 0), g: p.berries.map(() => 0), z: p.slides.map(o => spotOn(o, p.ropes[o[0]])), go: p.slides.map(o => spotOn(o, p.ropes[o[0]])), d: p.bugs.map(() => 0), still: 1, e: 0, k: 0, l: 0 });
const spotOn = (o, q) => { const dx = o[3] - o[1], dy = o[4] - o[2]; return +(((q[0] - o[1]) * dx + (q[1] - o[2]) * dy) / (dx * dx + dy * dy)).toFixed(4); };
const copy = s => ({ ...s, r: s.r.slice(), h: s.h.slice(), b: s.b.slice(), c: s.c.slice(), g: s.g.slice(), z: s.z.slice(), go: s.go.slice(), d: s.d.slice() });
const wasp = (o, t) => { const u = ((t + o[5]) / o[4]) % 2, k = u > 1 ? 2 - u : u, e = k * k * (3 - 2 * k); return [o[0] + (o[2] - o[0]) * e, o[1] + (o[3] - o[1]) * e]; };
/** Where the peg of rope i is right now. */
const pegAt = (p, s, i) => { for (let k = 0; k < p.slides.length; k++) { const o = p.slides[k]; if (o[0] === i) return [o[1] + (o[3] - o[1]) * s.z[k], o[2] + (o[4] - o[2]) * s.z[k]]; } return p.ropes[i]; };
/** Snip rope i, snip hook i's rope, pop the bubble, squeeze bellows i, or slide peg i to v. Says whether anything happened. */
function act(p, s, what, i, v) {
  const k = s.k, ok = does(p, s, what, i, v); if (s.k > k) { s.did = (s.did || '') + what + i + ' '; s.at = s.t; } return ok;
}
function does(p, s, what, i, v) {
  if (s.e) return false; const cut = () => { s.still = 0; s.k++; return true; };
  if (what === 'r') { if (!s.r[i]) return false; s.r[i] = 0; return cut(); } if (what === 'h') { if (!(s.h[i] > 0)) return false; s.h[i] = -1; return cut(); } if (what === 'b') { if (!s.u) return false; s.u = 0; s.k++; return true; }
  if (what === 'z') { if (!s.r[p.slides[i][0]]) return false; s.go[i] = near(v, 0, 1); s.still = 0; if (s.zz !== i + 1 || s.t - (s.zt || 0) > 20) s.k++; s.zz = i + 1; s.zt = s.t; return true; }
  if (s.c[i]) return false; s.c[i] = 24; s.k++; const o = p.puffs[i], dx = s.x - o[0], dy = s.y - o[1], a = dx * o[2] + dy * o[3], b = Math.abs(dx * o[3] - dy * o[2]); if (a > 0 && a < POOF && b < 1.05) { const f = GUST * (1.15 - a / POOF * .55); s.vx += o[2] * f; s.vy += o[3] * f; s.still = 0; } return true;
}
/** A rope is a little stretchy: past its length it pulls back, and that dies down quickly. */
function hold(s, x, y, l, q) { const dx = s.x - x, dy = s.y - y, d = Math.sqrt(dx * dx + dy * dy), e = d - l; if (e <= 0) return; const nx = dx / d, ny = dy / d, f = e > .5 ? e - .5 + .5 * .16 : e * .16; s.x -= nx * f; s.y -= ny * f; s.vx -= nx * f / q; s.vy -= ny * f / q; const v = s.vx * nx + s.vy * ny; if (v > 0) { s.vx -= v * nx * .14; s.vy -= v * ny * .14; } else { s.vx -= v * nx * .1; s.vy -= v * ny * .1; } }
const BITS = 4; // how finely a tick is cut
/** One sixtieth of a second */
function tick(p, s) {
  s.t++; if (s.e) { s.l++; if (s.e > 1) { s.vy += FALL; s.x += s.vx; s.y += s.vy; } return; } for (let i = 0; i < s.c.length; i++) if (s.c[i]) s.c[i]--;
  for (let i = 0; i < s.z.length; i++) if (s.z[i] !== s.go[i]) { const o = p.slides[i], l = Math.sqrt((o[3] - o[1]) ** 2 + (o[4] - o[2]) ** 2), m = SLIDE / l; s.z[i] += near(s.go[i] - s.z[i], -m, m); if (Math.abs(s.go[i] - s.z[i]) < 1e-6) s.z[i] = s.go[i]; }
  if (!s.still) {
    s.f++; if (s.u) { s.vy += (-UP - s.vy) * .06; s.vx *= .98; } else { s.vx *= .9993; s.vy *= .9993; }
    for (let k = 0; k < BITS; k++) {
      if (!s.u) s.vy += FALL / BITS; s.x += s.vx / BITS; s.y += s.vy / BITS;
      for (let i = 0; i < s.r.length; i++) if (s.r[i]) { const o = s.z.length ? pegAt(p, s, i) : p.ropes[i]; hold(s, o[0], o[1], p.ropes[i][2], 1 / BITS); } for (let i = 0; i < s.h.length; i++) if (s.h[i] > 0) hold(s, p.hooks[i][0], p.hooks[i][1], s.h[i], 1 / BITS);
    }
  }
  for (let i = 0; i < s.d.length; i++) { const k = p.bugs[i], n = p.ropes.length, on = k < n ? s.r[k] : s.h[k - n] > 0; if (!on || s.still) continue; const l = k < n ? p.ropes[k][2] : s.h[k - n]; s.d[i] += CRAWL / l; if (s.d[i] >= 1) { s.e = 5; return; } }
  const { x, y } = s; for (let i = 0; i < s.h.length; i++) if (!s.h[i]) { const o = p.hooks[i], d = (x - o[0]) ** 2 + (y - o[1]) ** 2; if (d < o[2] * o[2]) { s.h[i] = Math.max(.9, Math.sqrt(d)); s.still = 0; } }
  for (let i = 0; i < s.b.length; i++) if (s.b[i] && !s.u) { const o = p.bubbles[i]; if ((x - o[0]) ** 2 + (y - o[1]) ** 2 < .75) { s.b[i] = 0; s.u = 1; s.vx *= .6; s.vy *= .35; s.still = 0; } }
  for (let i = 0; i < p.caps.length; i++) { const o = p.caps[i], dx = x - o[0], dy = y - o[1], a = dx * o[2] + dy * o[3], v = s.vx * o[2] + s.vy * o[3]; if (a > -.25 && a < AR + .14 && Math.abs(dx * o[3] - dy * o[2]) < 1.12 && v < -.004) { const f = near(-v * .94, HOP, 17 / 60); s.vx += (f - v) * o[2]; s.vy += (f - v) * o[3]; s.x += o[2] * (AR + .15 - a); s.y += o[3] * (AR + .15 - a); s.u = 0; s.o = i + 1; s.w = s.t; } }
  for (let i = 0; i < p.holes.length; i++) if (!s.j || s.t - s.j > 14) { const o = p.holes[i]; if ((x - o[0]) ** 2 + (y - o[1]) ** 2 < .5 && s.vx * o[2] + s.vy * o[3] < -.004) { const q = p.holes[i ^ 1], v = near(Math.sqrt(s.vx * s.vx + s.vy * s.vy), .07, .3); s.x = q[0] + q[2] * .5; s.y = q[1] + q[3] * .5; s.vx = q[2] * v; s.vy = q[3] * v; s.j = s.t; s.J = i + 1; s.r.fill(0); for (let k = 0; k < s.h.length; k++) if (s.h[k] > 0) s.h[k] = -1; return; } }
  for (let i = 0; i < s.g.length; i++) if (!s.g[i]) { const o = p.berries[i]; if ((x - o[0]) ** 2 + (y - o[1]) ** 2 < BERRY * BERRY && !(o[2] && s.f > o[2] * SEC)) s.g[i] = 1; }
  if ((x - p.m[0]) ** 2 + (y - p.m[1]) ** 2 < MOUTH * MOUTH) { s.e = 1; return; }
  for (const o of p.thorns) if (barbed(x, y, o[0], o[1], o[2], o[3], o[4])) { s.e = 3; return; } for (const o of p.spins) { const u = o[4] + o[3] * s.t; if (barbed(x, y, o[0], o[1], Math.cos(u), Math.sin(u), o[2])) { s.e = 3; return; } }
  for (const o of p.wasps) { const q = wasp(o, s.t); if ((x - q[0]) ** 2 + (y - q[1]) ** 2 < .75) { s.e = 2; return; } }
  if (y > H + 1 || y < -1.3 || x < -1 || x > W + 1) s.e = 4;
}
const barbed = (x, y, a, b, dx, dy, l) => { const u = near((x - a) * dx + (y - b) * dy, -l, l); return (x - a - dx * u) ** 2 + (y - b - dy * u) ** 2 < STING * STING; };
const picked = s => s.g.filter(v => v).length, good = (p, s) => s.e === 1 && (!p.all || picked(s) === s.g.length);
/** Play a plan from the start. late = how many ticks off each move is. Gives the end, or the path if it's asked for. */
function follow(p, plan, late, path) { const s = start(p); let k = 0; const last = plan.length ? plan[plan.length - 1][0] : 0; while (!s.e && s.t < last + 700) { while (k < plan.length && s.t >= plan[k][0] + (late ? late[k] : 0)) { act(p, s, plan[k][1], plan[k][2], plan[k][3]); k++; } tick(p, s); if (path) path.push([s.x, s.y]); if (k === plan.length && s.t > last + 420) break; } return s; }
/** How many of 16 slightly mistimed tries work */
const SLIPS = (() => { const r = rng(77); return range(16).map(() => range(24).map(() => Math.round((r() + r() + r() - 1.5) * 7.5))); })();
const sure = (p, plan) => { let n = 0; for (const L of SLIPS) if (good(p, follow(p, plan, L))) n++; return n; };
/** Everything that could be done right now */
function moves(p, s) { const L = []; s.r.forEach((v, i) => { if (v) L.push(['r', i]); }); s.h.forEach((v, i) => { if (v > 0) L.push(['h', i]); }); if (s.u) L.push(['b', 0]); s.c.forEach((v, i) => { if (!v) { const o = p.puffs[i], dx = s.x - o[0], dy = s.y - o[1], a = dx * o[2] + dy * o[3]; if (a > -.5 && a < POOF + .5 && Math.abs(dx * o[3] - dy * o[2]) < 2) L.push(['p', i]); } }); p.slides.forEach((o, i) => { if (s.r[o[0]]) for (const v of [0, .5, 1]) if (Math.abs(s.go[i] - v) > .1) L.push(['z', i, v]); }); return L; }
/** Someone who does whatever, whenever. Gives the moves that worked out, or null. */
function monkey(p, s, r, most = 700) { const way = []; let next = s.t + (s.still ? int(r, 20) : int(r, 80)); const end = s.t + most; while (!s.e && s.t < end) { if (s.t >= next) { const L = moves(p, s); if (L.length) { const m = pick(r, L); act(p, s, ...m); way.push([s.t, ...m]); } else if (s.still) break; next = s.t + 6 + int(r, 90); } tick(p, s); } return good(p, s) ? way : null; }

/* ---------- Laying out a level ---------- */
const { shuffle } = ZOG, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), snap = (v, k = 2) => Math.round(v * k) / k, inside = (x, y, m = 1) => x >= m && x <= W - m && y >= m + .2 && y <= H - 1.2, CALM = [0, 13, 13, 12, 11, 10, 10, 10, 9, 8, 7, 8];
/** Plays a plan up to tick T */
function upto(p, plan, T) { const s = start(p); let k = 0; for (;;) { while (k < plan.length && s.t >= plan[k][0]) { act(p, s, plan[k][1], plan[k][2], plan[k][3]); k++; } if (s.t >= T || s.e) return s; tick(p, s); } }
const things = p => [p.a, p.m, ...p.ropes, ...p.hooks, ...p.bubbles, ...p.caps, ...p.puffs, ...p.holes, ...p.spins, ...p.slides.flatMap(o => [[o[1], o[2]], [o[3], o[4]]])];
/* What a chapter's level j (0 to 9) is made of: start = how the acorn hangs, use = the gadgets on the way, in any order, twigs = thorns off the way, rare = how often (in a thousand) luck may bring in all three */
const V = 'vee', O = 'one', S = 'slack', B = 'both', T3 = 'three';
const PLAN = {
  1: j => ({ hang: [O, V, S, S, V + S, B, S, T3, B, T3][j], use: [], rare: [[80, 1001], [60, 900], [30, 500], [20, 300], [15, 250], [10, 200], [8, 150], [5, 120], [4, 80], [2, 50]][j], hi: j > 2 }),
  2: j => ({ hang: [O, V, O, S, O, S, V, B, O, B][j], use: [['h'], ['h'], ['h'], ['h'], ['h', 'h'], ['h'], ['h', 'h'], ['h'], ['h', 'h', 'h'], ['h', 'h']][j], rare: [[40, 1001], [30, 500], [20, 300], [15, 250], [10, 180], [8, 150], [5, 120], [4, 90], [2, 60], [1, 40]][j], hi: j > 1 }),
  3: j => ({ hang: [O, V, V, S, V, O, S, V, B, S][j], use: [['b'], ['b'], ['b'], ['b'], ['b', 'h'], ['h', 'b'], ['b', 'h'], ['b', 'b'], ['b', 'h'], ['h', 'b', 'h']][j], twigs: [0, 0, 1, 1, 1, 2, 2, 2, 2, 2][j], rare: [[40, 1001], [30, 500], [20, 350], [12, 250], [8, 200], [6, 150], [4, 120], [3, 90], [2, 60], [1, 30]][j], hi: 1 }),
  4: j => ({ hang: [O, V, S, O, S, V, O, S, V, B][j], use: [['q'], ['q'], ['q'], ['q', 'q'], ['q'], ['b', 'q'], ['q', 'h'], ['q', 'b'], ['b', 'q', 'q'], ['h', 'q', 'b']][j], twigs: [0, 1, 1, 1, 2, 2, 2, 2, 2, 3][j], rare: [[30, 1001], [25, 450], [15, 300], [10, 220], [8, 180], [5, 140], [3, 100], [2, 70], [1.5, 45], [.7, 25]][j], hi: 1 }),
  5: j => ({ hang: [O, V, S, O, V, S, V, O, B, S][j], use: [['c'], ['c'], ['c'], ['c', 'c'], ['c', 'h'], ['c', 'b'], ['c', 'c'], ['c', 'q', 'c'], ['c', 'h', 'c'], ['c', 'b', 'q', 'c']][j], twigs: [0, 1, 1, 1, 2, 2, 2, 2, 3, 3][j], rare: [[30, 1001], [25, 450], [15, 350], [10, 220], [7, 180], [5, 140], [3, 100], [1.5, 70], [1, 45], [.5, 25]][j], hi: 1 }),
  6: j => ({ hang: [V, S, V, S, B, O, V, S, B, S][j], use: [[], [], ['h'], ['b'], ['c'], ['h', 'h'], ['h', 'b'], ['q', 'h'], ['h', 'c'], ['h', 'b', 'h']][j], bugs: [1, 1, 1, 1, 2, 1, 2, 2, 2, 3][j], hurry: [0, 1, 1, 1, 2, 2, 2, 2, 3, 3][j], twigs: [0, 0, 1, 1, 1, 2, 2, 2, 2, 2][j], rare: [[20, 900], [15, 450], [10, 300], [8, 220], [5, 160], [4, 130], [3, 90], [1.5, 60], [1, 40], [.5, 25]][j], hi: 1 }),
  7: j => ({ hang: ['rail', 'rail', 'rail', 'rail', 'rail2', 'rail', 'rail2', 'rail', 'rail2', 'rail2'][j], use: [[], ['b'], ['h'], ['c'], [], ['q', 'h'], ['b'], ['h', 'c'], ['h', 'b'], ['c', 'h']][j], twigs: [0, 1, 1, 2, 1, 2, 2, 2, 2, 3][j], rare: [[20, 1001], [15, 450], [10, 300], [8, 220], [5, 180], [4, 130], [3, 90], [1.5, 60], [1, 40], [.5, 25]][j], hi: 1 }),
  8: j => ({ hang: [O, V, S, O, V, S, O, V, B, S][j], use: [['o'], ['o'], ['o'], ['o', 'h'], ['o', 'c'], ['b', 'o'], ['o', 'q'], ['o', 'o'], ['h', 'o', 'c'], ['o', 'b', 'o']][j], twigs: [0, 1, 1, 1, 2, 2, 2, 2, 3, 3][j], rare: [[30, 1001], [25, 450], [15, 300], [10, 220], [7, 180], [5, 140], [3, 100], [1.5, 60], [1, 45], [.5, 25]][j], hi: 1 }),
  9: j => ({ hang: [V, O, S, V, O, S, B, V, S, B][j], use: [[], ['h'], ['b'], ['c'], ['q', 'h'], ['h'], ['b'], ['c', 'h'], ['h', 'b'], ['h', 'q', 'c']][j], wasps: [1, 1, 1, 0, 1, 0, 1, 1, 1, 1][j], spins: [0, 0, 0, 1, 0, 1, 1, 1, 1, 1][j], twigs: [0, 0, 1, 0, 1, 1, 1, 1, 1, 2][j], rare: [[15, 900], [12, 400], [8, 250], [6, 200], [4, 150], [3, 110], [2, 80], [1, 50], [.7, 35], [.4, 20]][j], hi: 1 }),
  10: j => ({ hang: [B, S, 'rail', B, S, 'rail2', B, S, 'rail2', B][j], use: [['h', 'b', 'q'], ['c', 'o', 'h'], ['h', 'c'], ['b', 'h', 'c'], ['o', 'q', 'h'], ['h', 'b'], ['h', 'c', 'h'], ['q', 'b', 'o', 'h'], ['c', 'h', 'b'], ['h', 'b', 'c', 'h']][j], bugs: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1][j], hurry: [0, 1, 1, 0, 1, 1, 1, 1, 2, 2][j], wasps: [0, 1, 0, 1, 0, 0, 1, 1, 0, 1][j], spins: [1, 0, 1, 0, 1, 1, 0, 1, 1, 1][j], twigs: 2, rare: [[.6, 30], [.5, 25], [.4, 22], [.3, 18], [.3, 15], [.2, 12], [.2, 10], [.1, 8], [.05, 7], [0, 5]][j], hi: 1 }),
  11: j => [{ hang: V, use: ['h', 'b'], bugs: 1, spins: 1, twigs: 1 }, { hang: S, use: ['c', 'h'], wasps: 1, twigs: 1 }, { hang: 'rail', use: ['h', 'b'], spins: 1, twigs: 1 }, { hang: O, use: ['o', 'h'], wasps: 1, twigs: 1 }, { hang: V, use: ['b', 'h', 'b'], wasps: 1, twigs: 1 }, { hang: O, use: ['h', 'q', 'h'], spins: 1, hurry: 1, twigs: 1 }, { hang: S, use: ['h', 'b'], bugs: 1, hurry: 1, wasps: 1 }, { hang: 'rail', use: ['c', 'h'], wasps: 1, hurry: 1 }, { hang: V, use: ['o', 'b'], spins: 1, twigs: 1 }, { hang: O, use: ['h', 'h', 'b'], wasps: 1, twigs: 1 }].map(q => ({ ...q, rare: [1, 100], hi: 1 }))[j]
};
function hang(r, kind) {
  const x = snap(2 + r() * 6), y = snap(1.5 + r() * 2), l = snap(2 + r() * 2.5), p = { a: [x, y + l], m: [-9, -9], ...Object.fromEntries(LISTS.map(k => [k, []])), all: false }, far1 = (s, k) => { const X = snap(x + s * (2.5 + r() * 3)), Y = snap(y - 1 + r() * (l + .5)); if (!inside(X, Y) || far([X, Y], [x, y]) < 2) return false; p.ropes.push([X, Y, n4(far([X, Y], p.a) + [0, .25, .5, 1, 1.5][int(r, k ? 5 : 3)])]); return true; }, vee = () => { const w = snap(1.5 + r() * 2.5); if (x - w < 1 || x + w > W - 1) return false; for (const s of [-1, 1]) p.ropes.push([x + s * w, y, n4(Math.hypot(w, l))]); return true; }, d = r() < .5 ? -1 : 1;
  if (kind === 'one') p.ropes.push([x, y, l]); else if (kind === 'vee') { if (!vee()) return null; } else if (kind === 'slack') { p.ropes.push([x, y, l]); if (!far1(d, 1)) return null; } else if (kind === 'veeslack') { if (!vee() || !far1(d, 1)) return null; if (far(p.ropes[2], p.ropes[0]) < 1.5 || far(p.ropes[2], p.ropes[1]) < 1.5) return null; } else if (kind === 'both') { p.ropes.push([x, y, l]); if (!far1(-1, 1) || !far1(1, 1)) return null; } else if (kind === 'three') { p.ropes.push([x, y, l]); if (!far1(d, 1) || !far1(d, 1)) return null; if (far(p.ropes[1], p.ropes[2]) < 2) return null; }
  else { p.ropes.push([x, y, l]); if (kind === 'rail2' && !far1(d, 1)) return null; const L = Math.max(1, snap(x - 2 - r() * 4)), R = Math.min(W - 1, snap(x + 2 + r() * 4)), one = r() < .5 ? [0, L, y, x, y] : r() < .5 ? [0, x, y, R, y] : [0, L, y, R, y]; if (Math.abs(one[3] - one[1]) < 2) return null; if (kind === 'rail2' && p.ropes.length > 1 && Math.abs(p.ropes[1][1] - y) < 1.2 && p.ropes[1][0] > one[1] - 1 && p.ropes[1][0] < one[3] + 1) return null; p.slides.push(one); }
  return p.a[1] < 8.5 ? p : null;
}
/** Grows one level along the way of the acorn. */
function grow(r, q) {
  const p = hang(r, q.hang); if (!p) return null; const plan = []; let T = 6, s = upto(p, plan, T); const clear = (x, y, d) => things(p).every(o => far(o, [x, y]) >= d), look = t => { T = t; s = upto(p, plan, T); return !s.e; };
  const go = k => look(T + k), move = (w, i, v) => { plan.push(v === undefined ? [T, w, i] : [T, w, i, v]); return look(T + 1); };
  if (p.slides.length) { const v = pick(r, [0, 1].filter(v => Math.abs(v - s.z[0]) > .3).concat(pick(r, [.25, .5, .75])).filter(v => Math.abs(v - s.z[0]) > .2)); if (!move('z', 0, v) || !go(20 + int(r, 90))) return null; }
  const held = () => moves(p, s).filter(m => m[0] === 'r' || m[0] === 'h'), free = () => { for (let g = 0; g < 6; g++) { const L = held(); if (!L.length && !s.u) return true; if (s.u && !L.length) { if (r() < .12) return true; if (!go(10 + int(r, 90)) || !s.u) return !s.e; if (!move('b', 0)) return false; return true; } const m = pick(r, L); if (!move(...m)) return false; if (!go(L.length > 1 ? 12 + int(r, 75) : 0)) return false; } return true; };
  const add = { h() { if (!free() || !go(12 + int(r, 38))) return false; const u = (r() - .5) * 2.4, R = pick(r, [1.5, 2, 2, 2.5]), x = snap(s.x + Math.sin(u) * R * .95), y = snap(s.y - Math.cos(u) * R * .95); if (!inside(x, y) || !clear(x, y, 1.6)) return false; p.hooks.push([x, y, R]); if (!look(T + 6) || !(s.h[s.h.length - 1] > 0)) return false; return go(14 + int(r, 60)); },
    b() { if (!free() || !go(10 + int(r, 38))) return false; const x = snap(s.x), y = snap(s.y); if (!inside(x, y) || !clear(x, y, 1.5)) return false; p.bubbles.push([x, y]); if (!look(T + 5) || s.b[s.b.length - 1]) return false; return go(24 + int(r, 80)); },
    c() { if (!free() || !go(16 + int(r, 38)) || s.vy < .06) return false; const g = pick(r, [0, 15, 30, 45, -15, -30, -45]), u = g / 180 * Math.PI, nx = n4(Math.sin(u)), ny = n4(-Math.cos(u)), x = snap(s.x - nx * .5), y = snap(s.y - ny * .5); if (!inside(x, y) || !clear(x, y, 1.7)) return false; p.caps.push([x, y, nx, ny]); if (!look(T + 9) || s.o !== p.caps.length) return false; return go(6 + int(r, 30)); },
    q() { if (r() < .5 && (!free() || !go(6 + int(r, 25)))) return false; const g = pick(r, [0, 180, 0, 180, -90, -45, -135]), u = g / 180 * Math.PI, dx = n4(Math.cos(u)), dy = n4(Math.sin(u)), d = 1.5 + r() * 1.4, x = snap(s.x - dx * d), y = snap(s.y - dy * d); if (!inside(x, y) || !clear(x, y, 1.6)) return false; p.puffs.push([x, y, dx, dy]); s = upto(p, plan, T); if (s.e) return false; const v = [s.vx, s.vy]; if (!move('p', p.puffs.length - 1) || Math.abs(s.vx - v[0]) + Math.abs(s.vy - v[1]) < .05) return false; return go(8 + int(r, 40)); },
    o() { if (!free() || !go(12 + int(r, 34))) return false; const v = Math.hypot(s.vx, s.vy) || 1, a = Math.round(Math.atan2(-s.vy, -s.vx) / (Math.PI / 4)) * Math.PI / 4, n = [n4(Math.cos(a)), n4(Math.sin(a))], x = snap(s.x + s.vx * 2), y = snap(s.y + s.vy * 2); if (!inside(x, y) || !clear(x, y, 1.7)) return false; const b = pick(r, [0, 45, 90, 135, 180, 270]) / 180 * Math.PI, X = snap(1.5 + r() * 7), Y = snap(1.7 + r() * 9); if (!inside(X, Y) || !clear(X, Y, 2) || far([X, Y], [x, y]) < 3) return false; const m = [n4(Math.cos(b)), n4(Math.sin(b))]; if (X + m[0] * 2 < 0 || X + m[0] * 2 > W) return false; p.holes.push([x, y, ...n], [X, Y, ...m]); if (!look(T + 10) || s.J !== p.holes.length - 1) return false; return go(6 + int(r, 20)); } };
  for (const k of q.use) if (!add[k]()) return null;
  if (!free() || !go(12 + int(r, 60))) return null; const x = snap(s.x), y = snap(s.y); if (!inside(x, y, 1.2) || y < (q.hi ? 6 : 10) || y > 12.5 || !things(p).slice(2).every(o => far(o, [x, y]) >= 1.9 && !(Math.abs(o[0] - x) < 1.5 && o[1] > y - 1 && o[1] < y + 2.4))) return null; p.m = [x, y]; p.plan = plan; return p;
}
const HAND = SLIPS.map(L => L.map(v => v * 2)), calm = p => { let n = 0; for (const L of HAND) if (good(p, follow(p, p.plan, L))) n++; return n; };
const paths = (p, plan) => SLIPS.slice(0, 8).map(L => { const P = []; follow(p, plan, L, P); return P; });
function used(p, plan) { const s = start(p); let k = 0; const R = p.ropes.map(() => 0); while (!s.e && s.t < 2400) { while (k < plan.length && s.t >= plan[k][0]) { act(p, s, plan[k][1], plan[k][2], plan[k][3]); k++; } tick(p, s); if (s.f > 3) s.r.forEach((v, i) => { const o = pegAt(p, s, i); if (v && far([s.x, s.y], o) > p.ropes[i][2] - .03) R[i] = 1; }); } return { s, R }; }
/** Is every mushroom, log and bellows of some use on the way? */
function useful(p) { const s = start(p), caps = new Set(), logs = new Set(); let k = 0, puffs = 0; while (!s.e && s.t < 1500) { while (k < p.plan.length && s.t >= p.plan[k][0]) { const m = p.plan[k++], a = s.vx + s.vy * 7; act(p, s, m[1], m[2], m[3]); if (m[1] === 'p' && Math.abs(s.vx + s.vy * 7 - a) > .02) puffs++; } const j = s.j; tick(p, s); if (s.o) caps.add(s.o); if (s.j !== j) logs.add((s.J - 1) >> 1); } return caps.size === p.caps.length && logs.size === p.holes.length / 2 && puffs >= p.puffs.length; }
function finish(r, p, q) {
  const e = follow(p, p.plan); if (e.e !== 1 || e.t > 1100) return null; if (p.plan.some((m, i) => i && m[0] - p.plan[i - 1][0] < 14)) return null; const U = used(p, p.plan); if (U.s.h.some(v => !v) || U.s.b.some(v => v) || (q.hang !== 'one' && q.hang !== 'vee' && U.R.slice(1).some(v => !v))) return null; if (!useful(p) || sure(p, p.plan) < 13) return null;
  const path = []; follow(p, p.plan, null, path); { const X = path.map(v => v[0]); if (q.wide && Math.max(...X) - Math.min(...X) < q.wide) return null; } if (path.some(([x, y]) => x < .3 || x > W - .3 || y < .3)) return null; // stays in the picture
  if (path.slice(0, -1).some(([x, y]) => Math.abs(x - p.m[0]) < .9 && y > p.m[1] + .5 && y < p.m[1] + 2)) return null;
  let W_ = paths(p, p.plan); const near1 = (x, y) => W_.map(P => { let m = 99; for (let i = 0; i < P.length; i += 2) { const d = (P[i][0] - x) ** 2 + (P[i][1] - y) ** 2; if (d < m) m = d; } return Math.sqrt(m); }), off = (x, y) => Math.min(...near1(x, y));
  // twigs, wasps and spinners close to the way
  const all = () => [...things(p), ...p.thorns, ...p.berries];
  for (let k = 0, t = 0; k < (q.spins || 0); t++) { if (t > 60) return null; const x = snap(1.5 + r() * 7), y = snap(2.5 + r() * 9), l = pick(r, [.9, 1.1]), o = off(x, y); if (o < l + .75 || o > l + 2 || all().some(o => far(o, [x, y]) < l + 1.3) || far(p.m, [x, y]) < l + 2) continue; p.spins.push([x, y, l, pick(r, [-1, 1]) * pick(r, [.025, .035]), n4(r() * 6)]); k++; }
  for (let k = 0, t = 0; k < (q.wasps || 0); t++) { if (t > 80) return null; const x = snap(1 + r() * 8), y = snap(2.5 + r() * 9), u = pick(r, [0, 0, Math.PI / 2]), l = snap(2.5 + r() * 3), X = x + (u ? 0 : l), Y = y + (u ? l : 0); if (!inside(X, Y) || [[x, y], [X, Y]].some(c => far(c, p.a) < 2 || far(c, p.m) < 1.8)) continue; const o = [x, y, X, Y, 80 + int(r, 6) * 10, int(r, 12) * 10]; let hit = 0, close = 0; for (let t = 0; t < 260; t += 4) { const c = wasp(o, t); if (far(c, p.a) < 1.4 || Math.abs(c[0] - p.m[0]) < 1.5 && c[1] > p.m[1] - 1.2 && c[1] < p.m[1] + 2) hit = 1; if (off(...c) < 1.4) close = 1; if ([...p.caps, ...p.puffs, ...p.holes, ...p.hooks, ...p.ropes].some(g => far(g, c) < 1)) hit = 1; } if (hit || !close) continue; p.wasps.push(o); if (sure(p, p.plan) < 12) { p.wasps.pop(); continue; } k++; }
  // weevils on ropes that are let go in time
  if (q.bugs) { const H = [...p.ropes.map((o, i) => i), ...p.hooks.map((o, i) => i + p.ropes.length)], L = []; for (const i of shuffle(r, H)) { if (L.length >= q.bugs) break; p.bugs.push(i); const s = follow(p, p.plan); if (s.e !== 1 || s.d[p.bugs.length - 1] > .86 || s.d[p.bugs.length - 1] < .18) { p.bugs.pop(); continue; } L.push(i); } if (L.length < q.bugs) return null; }
  if (sure(p, p.plan) < 12) return null;
  // berries, along the way and well apart
  W_ = paths(p, p.plan); const P0 = path, spots = []; for (let i = 0; i < P0.length; i += 3) { const x = snap(P0[i][0]), y = snap(P0[i][1]); if (!inside(x, y, .7) || y < 1.2 || spots.some(o => o[0] === x && o[1] === y)) continue; const N = near1(x, y); if (N.filter(d => d < .75).length < 7 || far([x, y], p.a) < 1.4 || far([x, y], p.m) < 1.7 || Math.abs(x - p.m[0]) < 1.2 && y > p.m[1] - 1 && y < p.m[1] + 2) continue; if ([...p.ropes, ...p.hooks, ...p.puffs, ...p.caps, ...p.holes, ...p.bubbles].some(o => far(o, [x, y]) < 1.15) || p.spins.some(o => far(o, [x, y]) < o[2] + .8)) continue; spots.push([x, y, i]); } if (spots.length < 3) return null;
  const luck = []; for (let i = 0; i < 260 && luck.length < 60; i++) { const P = [], z = start(p); const w = monkey(p, z, r); if (w) { follow(p, w, null, P); luck.push(P); } } const hits = o => luck.filter(P => P.some(v => far(v, o) < .85)).length / Math.max(1, luck.length);
  let best = null; const h = spots.map(hits); for (let t = 0; t < 400; t++) { const [a, b, c] = [int(r, spots.length), int(r, spots.length), int(r, spots.length)].sort((x, y) => x - y); if (a === b || b === c) continue; const A = spots[a], B = spots[b], C = spots[c], d = Math.min(far(A, B), far(B, C), far(A, C)); if (d < 1.5) continue; const v = Math.min(d, 3.5) * .5 - (h[a] + h[b] + h[c]) * .8 + (C[2] - A[2]) / P0.length * 1.2 + (A[0] === B[0] && B[0] === C[0] || A[1] === B[1] && B[1] === C[1] ? .5 : 0); if (!best || v > best[0]) best = [v, [A, B, C]]; } if (!best) return null; p.berries = best[1].map(([x, y]) => [x, y, 0]);
  p.all = true; const all3 = sure(p, p.plan); if (all3 < 11) return null;
  if (q.hurry) { const t = []; follow(p, p.plan, null, t); const s = start(p); let k = 0; const at = [0, 0, 0]; while (!s.e) { while (k < p.plan.length && s.t >= p.plan[k][0]) { act(p, s, p.plan[k][1], p.plan[k][2], p.plan[k][3]); k++; } tick(p, s); s.g.forEach((v, i) => { if (v && !at[i]) at[i] = s.f; }); if (s.t > 3000) return null; } const O = range(3).sort((a, b) => at[b] - at[a]).slice(0, q.hurry); for (const i of O) p.berries[i][2] = Math.max(2, Math.ceil(at[i] / 60 + 1.2)); if (sure(p, p.plan) < 11) return null; }
  W_ = paths(p, p.plan);
  for (let k = 0; k < (q.twigs || 0); k++) { let top = null; for (let t = 0; t < 260; t++) { const g = pick(r, [0, 0, 0, 90, 90, 90, 45, -45]), u = g / 180 * Math.PI, dx = n4(Math.cos(u)), dy = n4(Math.sin(u)), l = pick(r, [.75, 1, 1, 1.5]), x = snap(1 + r() * 8), y = snap(2.5 + r() * 10.5); if (!inside(x + dx * l, y + dy * l, .4) || !inside(x - dx * l, y - dy * l, .4)) continue; if (all().some(o => [-l, 0, l].some(v => far(o, [x + dx * v, y + dy * v]) < 1.3)) || Math.abs(x - p.m[0]) < 1.3 + l && y > p.m[1] - 1.4 && y < p.m[1] + 2.3 || p.ropes.some(o => [0, .3, .6].some(v => far([o[0] + (p.a[0] - o[0]) * v, o[1] + (p.a[1] - o[1]) * v], [x, y]) < .8))) continue; const N = Math.min(...[-l, 0, l].map(v => off(x + dx * v, y + dy * v))); if (N < 1.15) continue; const stops = luck.filter(P => P.some(v => barbed(v[0], v[1], x, y, dx, dy, l))).length / Math.max(1, luck.length), v = stops + (g % 90 ? -.04 : 0) + (things(p).some(o => o[0] === x || o[1] === y) ? .03 : 0); if (stops > .05 && (!top || v > top[0])) top = [v, [x, y, dx, dy, l]]; } if (!top) { if (k + 1 < q.twigs) return null; break; } p.thorns.push(top[1]); for (let i = luck.length - 1; i >= 0; i--) if (luck.length > 6 && luck[i].some(v => barbed(v[0], v[1], ...top[1]))) luck.splice(i, 1); }
  if (sure(p, p.plan) < 11) return null; p.calm = calm(p); if (p.calm < q.calm) return null; p.win = 0; return p;
}
function tidy(p) { const L = [p.a, p.m, ...p.ropes, ...p.hooks, ...p.bubbles, ...p.caps, ...p.puffs, ...p.holes, ...p.berries]; let n = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { if (L[i][0] === L[j][0]) n++; if (L[i][1] === L[j][1]) n++; if (L[i][1] === L[j][1] && L[i][0] + L[j][0] === W) n++; } return n / L.length; }

/* ---------- The levels ---------- */
/* One line each, parts split by a slash in the order below: spots and sizes, with angles in degrees and the slack of a rope instead of its length. Last comes a way to get all three berries: tick, what, which. */
const WAY = ['a', 'm', ...LISTS], n4 = v => +v.toFixed(4), way2 = g => [n4(Math.cos(g / 180 * Math.PI)), n4(Math.sin(g / 180 * Math.PI))];
const TOUR = `
5.5,3.5/5.5,12.5/5.5,1.5///////////5.5,5;5.5,7.5;5.5,10.5/6r0
5,5.5/1.5,12/3.5,1.5;6.5,1.5///////////3.5,6;1.5,7.5;1.5,10/6r1 85r0
2,6.5/8.5,10/2,2.5;4.5,3,1///////////2.5,8;5.5,8;7.5,8/6r0 91r1
7,5.5/1.5,7.5/7,2;4.5,2,1.5///////////7,7.5;5.5,7.5;3.5,7.5/6r0 87r1
5.5,5/8.5,12.5/4,2.5;7,2.5;8.5,2///////////8.5,5;8.5,7.5;8.5,10.5/6r0 89r1 135r2
6,6/2.5,9.5/6,3;3.5,3,0.25;9,5.5,1.5///////////5,7;3.5,7;2,7/6r0 73r2 158r1
2.5,8/8,10.5/2.5,3.5;5,2.5,1.5///////////2.5,9.5;4,10;6,10/6r0 92r1
7,6/2,12.5/7,3.5;4.5,3;2,4,0.25///////////5.5,7;2,6;2,10/6r0 89r1 165r2
6.5,6.5/1.5,11.5/6.5,3;3.5,2.5;9,5.5,1.5///////////5,7;2,7.5;1.5,9.5/6r0 72r2 159r1
7.5,5/3.5,11.5/7.5,3;5,4,1;2.5,3,1.5///////////5,7.5;2,6;2.5,10/6r0 86r1 167r2
5.5,4/5.5,12.5/5.5,2/5.5,7.5,1.5//////////5.5,5.5;5.5,9;5.5,10.5/6r0 90h0
7,5.5/3,12/5,3;9,3/3,4,2.5//////////3,5.5;3,7.5;3,9/6r1 81r0 137h0
2.5,4.5/6.5,12/2.5,2/4,9,2.5//////////2.5,6;2.5,9.5;6.5,9/6r0 110h0
6,4/2,12.5/6,1.5;8.5,1.5/4,5,2.5//////////6,5.5;2,5;2,8.5/6r1 60r0 155h0
4,4/8,12/4,2/4,9,1.5;5.5,10,2//////////4,5.5;4,7.5;4,11/6r0 97h0 152h1
2.5,5.5/6.5,11.5/2.5,3;7.5,3/4.5,6.5,2.5//////////2.5,7.5;6.5,6.5;6.5,9.5/6r1 63r0 160h0
5,4/8.5,10.5/3,2;7,2/7.5,4.5,2.5;9,7,2.5//////////9,4;6.5,7;9,8.5/6r0 87r1 188h0 282h1
4.5,4.5/8.5,11.5/4.5,2.5;1,2.5,0.5;7,1.5,0.25/9,4.5,1.5//////////5.5,5.5;9,6;8.5,9.5/6r0 81r1 164r2 230h0
6.5,4/4,8.5/6.5,1.5/8,5,2;6.5,7,2;4,5.5,2//////////6.5,5.5;8.5,7.5;6,9/6r0 111h0 169h1 239h2
5.5,4/5,12.5/5.5,2;1,3.5,1.5;9,2.5,0.25/5,9.5,1.5;7,8,2//////////6.5,5.5;5,8;8,9.5/6r0 57r2 88r1 134h0 239h1
5,4.5/5,12.5/5,1.5//5,6.5/////////5,3;5,8;5,10.5/6r0 118b0
5,4.5/1.5,10/3.5,1.5;6.5,1.5//2.5,5.5/////////1.5,1.5;1.5,4.5;1.5,8/6r1 47r0 140b0
4,5.5/8,11/2,2.5;6,2.5//6.5,6.5///5.5,10.5,0,1//////8,2.5;8,5.5;8,8/6r0 42r1 148b0
2.5,4/8.5,8.5/2.5,1.5;5,3,0.5//8,5///5,7.5,0,1//////4,6;8.5,1.5;8.5,6.5/6r0 84r1 172b0
3.5,6/8.5,11/1,2.5;6,2.5/9,2.5,1.5/8.5,6.5///7,9.5,90,1//////5,6.5;9,4;8.5,9/6r0 93r1 226b0 309h0
5.5,5/2,11/5.5,1.5/4,7,2/2,7.5///5,10.5,0,1.5//////2,5.5;2,2;2,9/6r0 89h0 192b0
7,6.5/3.5,11.5/7,3/5.5,7.5,2.5/3.5,8///6,11,0,1//////3.5,6.5;3.5,3;3.5,9.5/6r0 77h0 186b0
7,7/3.5,12.5/5.5,3;8.5,3//3.5,9;3.5,7.5///6.5,9,0,1.5;5,9.5,90,1//////3.5,5;3.5,1.5;3.5,10.5/6r1 86r0 221b0 380b0
3.5,6/7,10.5/2,3.5;5,3.5//7,8.5;7,6.5///5.5,9,90,1//////7,3.5;7,2;7,5/6r0 75r1 168b0 337b0
5,5.5/5,12/2.5,3;7.5,3/1,5.5,1.5;3,6.5,2/5,9/////////1,7.5;3,8.5;5,7/6r1 91r0 161h0 229h1 321b0
6.5,6/3,10/6.5,1.5////9,6,180///////5,6;3.5,6;3,8/6p0 38r0
6,5/3.5,11/4.5,1.5;7.5,1.5////8.5,5,180/5.5,8.5,45,1//////4.5,5;3.5,7;3.5,9/6p0 26r1 84r0
5.5,5/8.5,11.5/5.5,1.5;8.5,3,1////8,5,180/5.5,7.5,0,0.75//////4,5;7.5,6.5;8,9/6p0 42r1 87r0
6.5,4/8.5,11.5/6.5,2////8.5,4,180;3,3.5,0/6.5,7,90,1//////8.5,2.5;8.5,6;8.5,9.5/6p0 50p1 98r0
3,7/5.5,11.5/3,3;5.5,2.5,1////1,7,0/2,8.5,0,1.5;7,8,90,0.75//////5.5,6;5.5,7.5;5.5,9.5/6p0 52r0 119r1
3.5,6.5/7,11.5/2,2.5;5,2.5//6.5,7//7,4,-90/5,8.5,0,0.75//////7,2;7,5.5;7,9/6r0 73r1 209b0 231p0
6.5,7/2.5,11.5/6.5,2.5/3.5,4.5,2.5///9,7,180/4,10,90,1.5//////5,7;2.5,7;2.5,9.5/6p0 38r0 96h0
8,4/2,10.5/8,2;5,1.5,0.5//2,6//6.5,5.5,-45/5.5,7.5,0,1;4,8.5,90,1.5//////2,4.5;2,2;2,8/6p0 49r0 135r1 256b0
5.5,7/1.5,10.5/5.5,3.5//2.5,7//7.5,7,180/4,9,0,1//////1.5,2;1.5,5;1.5,8.5/6p0 26r0 173b0
5,4/2.5,12/5,1.5/5,6.5,2;5,9,2///2.5,8,0/7.5,6.5,0,0.75//////6.5,9;5,11;2.5,10/6r0 68p0 94h0 161h1
3,6/8.5,8.5/3,3///3,11.5,15////////3,7.5;3,10;7,7.5/6r0
5,4.5/4.5,8/3.5,2.5;6.5,2.5///6.5,11,0//1.5,4.5,90,1//////6.5,5;6.5,9.5;6.5,7.5/6r0 87r1
4,7.5/1.5,12.5/4,3;6.5,2.5,1.5///7.5,11,-45//7,8,0,1//////4,9;6.5,10;2.5,11/6r0 60r1
5,8/7,11/3.5,3.5;6.5,3.5///1.5,10,30//8,8,0,1.5//////3.5,8;2,8;6,9.5/6r1 80r0
5,7/8.5,12.5/3.5,3.5;6.5,3.5/7.5,9.5,2//1,10.5,30//7,8,0,1//////2,7;5.5,9.5;9,10.5/6r1 80r0 196h0
5,6.5/2,10/5,2.5///9,10,-30/2,6.5,0/3.5,6,90,0.75;7.5,11,90,0.75//////6.5,6.5;8,9;3.5,9/6p0 23r0
3.5,5.5/5,11.5/2,2;5,2///8,12,-15/2,7,0/2.5,10,0,1//////7,7;7.5,10.5;5,9.5/6r0 64r1 153p0
6,5/2,12/6,2.5///6,13,0;8.5,8,-30/4,8,-45/3.5,5.5,90,1;8.5,9.5,0,1//////6,7.5;6,11.5;3,10/6r0 107p0
3,4.5/6.5,9.5/3,2/2.5,6.5,2//3.5,10,0//1.5,11,-45,1//////3,8;1.5,8;5.5,8/6r0 115h0
7,4.5/1.5,11/5.5,1.5;8.5,1.5/4,4.5,1.5;2,7.5,2.5//4,7.5,0//2.5,3.5,90,1//////5.5,5;2.5,6;3.5,9.5/6r1 74r0 165h0 319h1
3.5,4.5/6.5,10/2,2;5,2//////////1/6.5,4.5;6.5,6;6.5,8/6r0 79r1
2.5,4.5/8.5,6/2.5,2;5,3,0.25//////////1/3.5,6;5,6;6.5,6,2/6r0 76r1
3.5,4.5/6.5,12/2,2;5,2/6.5,4.5,1.5////5,9,90,1.5/////1/6.5,6;6.5,8;6.5,10,5/6r0 80r1 150h0
7,7.5/1.5,11/7,3;4.5,2,0.25//2.5,8.5///4,10,45,0.75/////1/4.5,8.5;1.5,4;1.5,7.5,5/6r0 80r1 182b0
3.5,4/4.5,7.5/3.5,2;1,2,1.5;6,2,1///9,7.5,-30//8,4.5,0,1/////1;2/3.5,5.5;6,6,3;8,6.5,4/6r0 55r1 130r2
6.5,4/2.5,11/6.5,1.5/4.5,4.5,2.5;2.5,4,2////5,8,0,1/////1/5.5,6.5;2.5,5.5,3;2.5,9,5/6r0 77h0 177h1
3.5,7/7,11/2,3.5;5,3.5/6.5,5.5,2/7,8.5///5.5,9.5,90,0.75/////1;2/7,7;7,4,5;7,2,6/6r0 74r1 116h0 259b0
6,7/3.5,12/6,3;3,4,1.5/2.5,10,2///4,7,0/5,9,0,1/////2/7.5,7;3,8,4;1.5,12,4/6p0 45r1 110r0 199h0
6.5,6/5.5,11/6.5,2.5;4,4,0.5;9,5.5,0.5/1.5,7,2//1.5,13,15//6,9,0,1/////2;3/5.5,7.5,3;1.5,8.5,5;1.5,11.5,6/6r0 92r2 171r1 222h0
7,5/4.5,12/7,2/5,6,2.5;4.5,10,1.5///4.5,8,-135/4,4.5,0,1/////2/7,6.5;3,7.5;3,6,3/6r0 101p0 124h0 201h1
6.5,4.5/8,12.5/6.5,2////////0,6.5,2,9,2///8,4.5;8,7.5;8,10/6z0:0.25 71r0
5.5,6/2.5,12.5/5.5,3//2.5,7.5///7,3,90,1.5///0,2,3,5.5,3///2.5,6;2.5,3.5;2.5,9/6z0:0.5 78r0 182b0
5.5,7/5.5,11/5.5,3.5/3.5,8.5,2.5////5.5,9.5,0,1///0,3,3.5,5.5,3.5///4.5,5.5;2,8;3.5,11/6z0:0 56r0 151h0
7,5/1.5,10/7,1.5///9,9,-30//8.5,3.5,0,1;4,6.5,0,1.5///0,7,1.5,9,1.5///9,5;7,8;3,8.5/6z0:0.5 100r0
5,6.5/1.5,11.5/5,3;7.5,5.5,1/////4,8.5,0,0.75///0,2,3,5,3///4,5;1.5,6.5;1.5,9.5/6z0:0.25 111r1 191r0
3,5.5/4.5,9/3,2/7,7,2.5///1,5.5,0/3,7.5,0,1.5;4.5,3,90,1///0,3,2,6.5,2///4.5,5.5;7.5,5.5;7.5,9.5/6z0:0.25 47p0 74r0 149h0
6,6/3.5,10/6,2;8.5,4,1.5//3.5,6.5///6,9.5,0,1;6,8,0,1///0,3,2,6,2///5,4.5;3.5,1.5;3.5,4/6z0:0 74r1 94r0 219b0
5,6/2,12/5,3.5/7.5,7.5,2//7.5,12,-30//9,6,90,0.75;2,5.5,0,1.5///0,5,3.5,7.5,3.5///6.5,6;7.5,10.5;4,11/6z0:0.5 67r0 139h0
3,4.5/5.5,12/3,1.5;6,2.5,0.5/3.5,8,1.5/5,8.5///1,5.5,90,1;2,3,0,1///0,1,1.5,3,1.5///2.5,6.5;5.5,4.5;5.5,10/6z0:0.75 93r1 116r0 190h0 292b0
7,5/1.5,12/7,2;2,2.5,1/2.5,9.5,2//9,9,-30//2,7.5,-45,1.5;3.5,5,0,1;6,9,0,1///0,4.5,2,9,2///8,3.5;9,7;3.5,8/6z0:1 66r1 82r0 246h0
6,6.5/2,10.5/6,3/////////6,10.5,-90;2,1.5,90//6,8;2,3;2,8.5/6r0
4.5,6/4.5,11/3,1.5;6,1.5/////2.5,9.5,0,0.75////1,8,-90;8.5,2,135//3,6;7.5,3;5,9/6r1 91r0
4,6/8,12.5/4,3.5////6.5,6,180/6.5,8.5,90,1////2,6.5,-90;8,2,90//8,3.5;8,7;8,10/6p0 37r0
2,6.5/8.5,6/2,3.5/7,3,2.5////////2,11.5,-90;6.5,6.5,-90//2,8;2,10;7,5/6r0 152h0
5,7/1.5,12.5/3.5,3.5;6.5,3.5/1.5,7.5,2.5////3.5,8.5,90,1////9,10,-90;5,2,135//6.5,7.5;2.5,5.5;1.5,10.5/6r0 70r1 204h0
2.5,5.5/7.5,10.5/2.5,2//2.5,11.5///////2.5,8.5,90;7.5,4,90//2.5,7;7.5,5.5;7.5,8.5/6r0 251b0
5.5,6/2,9.5/5.5,3.5//5.5,12///////5.5,9,90;2,4.5,90//5.5,7.5;5.5,10.5;2,7.5/6r0 198b0
2.5,6/7.5,10/2.5,2/4.5,3.5,2.5;6.5,6,2////////2.5,10,-90;5.5,9,-90//2.5,8.5;4.5,6;8,8/6r0 139h0 222h1
2,7/5.5,8/2,3/7,4,2.5////3,5.5,0,1///0,2,3,4.5,3/2.5,12,-90;8,10.5,-90//3,8.5;8,9;8,5.5/6z0:0.25 114r0 252h0
6.5,4.5/3.5,6.5/6.5,2/2.5,3.5,2////5,3.5,90,0.75///0,6.5,2,9,2/8,10.5,-90;2,10.5,-90//8,5.5;8,9;2,5.5/6z0:0.25 74r0 203h0
3.5,6.5/8,12/1.5,2.5;5.5,2.5///////4,8.5,8,8.5,120,80////5,7;7.5,6.5;8,9.5/6r0 91r1
4,3.5/7.5,11/4,1.5/5.5,4.5,2//////6,8,6,13.5,130,30////4,5.5;7.5,4.5;7.5,8/6r0 79h0
2,4.5/4,10/2,2.5;5,2.5,1.5/8,6,2;5.5,7,1.5/////8.5,9.5,1.1,0.035,1.8121/1,8,4,8,80,110////2,6;7,7;4,8/6r0 90r1 169h0 224h1
6.5,6.5/7.5,8.5/5,3;8,3///2.5,12.5,15///1.5,6,0.9,-0.035,4.9555/////3.5,6.5;3,10;5.5,8.5/6r1 81r0
7,4.5/8.5,11/7,1.5/9,2.5,2.5///5,4.5,0/7,8,90,0.75//4,7,8.5,7,90,10////9,4;9,6.5;9,9/6p0 43r0 91h0
6,4.5/4.5,11.5/6,2;1,2.5,1/3,9,2.5/////7,8.5,1.1,-0.025,2.5656/////6,6;4,8;2.5,11.5/6r0 54r1 134h0
3,6/6,9.5/3,3/7.5,5.5,2.5/////5.5,3.5,1.1,-0.025,4.611/2,8,7,8,130,70//3,10.5,-90;8,8.5,-90//3,7.5;3,9;7,7.5/6r0 137h0
5,6/6,12/3.5,2.5;6.5,2.5/4,9.5,2.5//8.5,9.5,-30///2.5,5.5,0.9,-0.025,2.8792/1,4,1,8.5,130,90////8,8;4.5,8;2,10.5/6r0 48r1 206h0
7,5.5/4.5,11/7,2.5;4.5,2,1/3.5,7.5,1.5/3,9.5////8.5,8.5,0.9,-0.025,0.9002/3.5,8.5,8,8.5,120,10////4.5,6;4.5,3.5;4.5,8.5/6r0 60r1 150h0 288b0
6.5,6/4.5,12.5/4.5,3;8.5,3/2.5,6,2/3.5,10///6.5,10,0,0.75/6.5,8.5,0.9,-0.025,2.5807;7.5,11.5,1.1,-0.035,1.7465/////4.5,6.5;4.5,5;4.5,8/6r1 65r0 133h0 305b0
5.5,5.5/8.5,12/5.5,1.5/7,8,2/8.5,8////2.5,5.5,1.1,0.025,4.6549/2.5,9,7.5,9,80,90////8.5,5.5;8.5,2;8.5,10/6r0 91h0 210b0
2,7/8.5,8/2,2.5/8,5.5,2/6,8.5///5,4.5,-45,1//3.5,5.5,3.5,8.5,110,40/0,1,2.5,5,2.5//0/3.5,7;6.5,7;7.5,4/6z0:0.75 78r0 209b0 275h0
6,7.5/2,11.5/6,3.5/3.5,2.5,2/2.5,7.5/////4.5,5.5,8,5.5,130,0//6,10,-90;4,6.5,-90//2,5.5;2,2.5;2,9/6r0 94h0 246b0
6.5,5.5/8.5,10.5/6.5,2.5/4,6.5,1.5;6.5,8,2.5///1,7.5,0/8,5,90,1.5;4,10.5,90,1//4,10.5,4,13.5,120,100/0,4,2.5,9,2.5///5.5,3.5;5.5,7;5.5,10.5/6z0:0 77r0 183p0 205h0 273h1
4,5/7,11/2.5,1.5;5.5,1.5/7,3,2.5/7,6.5///5,9,90,1;4,6.5,0,1.5/1.5,4.5,1.1,-0.025,5.8995////1/7,5;7,1.5;7,9/6r0 90r1 153h0 269b0
6.5,5/3.5,12.5/6.5,1.5;4,2,0.25/2,5.5,1.5/3.5,8///6,8,0,1;8.5,4,0,0.75/8.5,7,1.1,0.025,1.4721//0,6.5,1.5,9,1.5//0/1.5,7;3.5,4;3.5,10.5,8/6z0:0.25 79r0 155r1 223h0 346b0
6,4.5/3.5,11.5/6,2;3.5,3.5,0.25/2,4.5,2;3.5,6.5,2/2.5,9///6.5,7.5,0,1//5.5,7,9,7,100,60////1.5,6;3.5,8;4,5/6r0 85r1 165h0 300b0 381h1
5,6.5/8,10.5/5,3////7.5,6.5,180/5,10.5,0,1.5//8.5,5,8.5,8.5,130,50//2,7.5,-90;2,3,0//3.5,6.5;3.5,3;7.5,8/6p0 35r0
4,5.5/6,11/4,2.5;1,2.5,1;7.5,2.5/7.5,6,2.5//////2,8,5,8,100,50///2;1/6.5,7;8.5,8.5;6,9,4/6r0 53r1 103r2 193h0
6.5,6/1.5,12.5/6.5,3.5/5,8.5,2;4,10,2.5///7.5,12.5,180/1.5,8,90,1.5/4,5,1.1,-0.025,2.1722/////6.5,7.5;3,9;5,12.5/6r0 94h0 187p0 224h1
`.trim().split('\n');
function open(line) {
  const F = line.split('/'), p = { all: false, plan: F.pop().split(' ').map(t => { const m = /^(\d+)([rhbpz])(\d+)(?::(.+))?$/.exec(t); return m[4] ? [+m[1], m[2], +m[3], +m[4]] : [+m[1], m[2], +m[3]]; }) }; WAY.forEach((k, i) => { p[k] = (F[i] ? F[i].split(';') : []).map(t => t.split(',').map(Number)); });
  p.a = p.a[0]; p.m = p.m[0]; p.bugs = p.bugs.map(o => o[0]); p.ropes = p.ropes.map(([x, y, q = 0]) => [x, y, n4(Math.hypot(x - p.a[0], y - p.a[1]) + q)]); p.caps = p.caps.map(([x, y, g]) => { const u = g / 180 * Math.PI; return [x, y, n4(Math.sin(u)), n4(-Math.cos(u))]; }); for (const k of ['puffs', 'holes']) p[k] = p[k].map(([x, y, g]) => [x, y, ...way2(g)]); p.thorns = p.thorns.map(([x, y, g, l]) => [x, y, ...way2(g), l]); return p;
}
const LV = { easy: { name: 'Easy', info: 'Ropes, and a gadget or two' }, medium: { name: 'Medium', info: 'Bubbles, bellows and mushrooms' }, hard: { name: 'Hard', info: 'Weevils, sliding pegs and logs' }, expert: { name: 'Expert', info: 'Wasps, and good timing' }, master: { name: 'Master', info: 'A whole pantry full of gadgets' } };
const PLACES = ['The Treehouse', 'Creeper Porch', 'Bubble Bath', 'Bellows Shed', 'Mushroom Cellar', 'Weevil Attic', 'Sliding Doors', 'Hollow Logs', 'Wasp Loft', 'The Grand Pantry'];
const TIPS = ['Swipe across the rope to snip it. The acorn does the rest.', 'The green curl throws out a new rope when the acorn comes inside its ring.', 'A bubble carries the acorn up. Tap it to pop it.', 'Tap the bellows for a puff of wind.', 'Springy mushrooms send the acorn off the way they\'re pointing.', 'A weevil crawls down its rope to steal the acorn. Snip that rope in time!', 'Slide the red peg along its rail, then snip.', 'What drops into a hollow log pops out of the other one with the same color.', 'The wasp stings! Wait for a good moment.', 'Everything at once. Take your time and look first.'];
/** Board number num of a level. The hundred levels of the tour are always the same, and every other level is laid out here and now. */
function make(r, lv, breathe, num) {
  if (lv !== TOUR_) return fresh(r, lv, breathe, num); const n = Math.max(1, Math.min(TOUR.length, num)) - 1; return { ...open(TOUR[n]), box: Math.floor(n / 10), tip: n % 10 ? '' : TIPS[n / 10] };
}

/* ---------- Hints ---------- */
/** With a wasp or a turning twig about, it matters when you begin. Gives the next good moment after tick t. */
const alive = p => p.wasps.length + p.spins.length > 0, begun = (p, d) => good(p, follow(p, p.plan, p.plan.map(() => d)));
const nextGood = (p, t) => { const from = Math.max(0, t - p.plan[0][0]); if (!alive(p)) return from; for (let d = from; d < from + 900; d += 3) if (begun(p, d) && begun(p, d + 4) && begun(p, d + 8)) return d + 4; return -1; };
/** The next move of a plan, put into words. The game stops at that very moment, so nobody has to be quick. */
function tell(p, s, plan) {
  const [t, w, i, v] = plan[0], z = copy(s); while (z.t < t && !z.e) tick(p, z); const back = !s.still && t > s.t + 12, moved = Math.hypot(z.x - s.x, z.y - s.y), wait = back || moved > .25, buzz = !wait && s.still && p.wasps.length && t > s.t + 12 ? wasp(p.wasps[0], t) : null, stop = !wait && !buzz && t > s.t + 12, what = { r: 'Snip this rope', h: 'Snip this rope', b: 'Pop the bubble', p: 'Squeeze these bellows', z: 'Slide this peg to the ring' }[w];
  return { text: what + (buzz ? ' when the wasp gets to the pale one.' : wait ? ` when the acorn ${back && moved < .6 ? 'comes back' : 'gets'} to the pale one.` : stop ? ' when everything stops for you.' : ' now.'), m: [w, i], v, to: w === 'z' ? railAt(p.slides[i], v) : null, at: wait ? [z.x, z.y] : null, buzz, left: buzz && wasp(p.wasps[0], t + 1)[0] > buzz[0], t, then: plan.slice(1) };
}
const railAt = (o, v) => [o[1] + (o[3] - o[1]) * v, o[2] + (o[4] - o[2]) * v];
function seek(p, s) {
  if (!s.k && s.still) { const d = nextGood(p, s.t + (alive(p) ? 40 : 0)); if (d >= 0) return tell(p, s, p.plan.map(m => [m[0] + d, ...m.slice(1)])); } const r = rng(s.t * 31 + s.k), did = (s.did || '').trim().split(' ').filter(Boolean);
  const works = way => { const z = copy(s), end = (way.length ? way[way.length - 1][0] : s.t) + 420; let k = 0; while (!z.e && z.t < end) { while (k < way.length && z.t >= way[k][0]) { if (!act(p, z, way[k][1], way[k][2], way[k][3])) return false; k++; } tick(p, z); } return good(p, z); }; if (works([])) return { text: 'Just wait and see!' };
  let best = ZOG.resume(r, p.plan, did, s.at, s.t, m => m[1] + m[2], works); if (best && !best.length) return { text: 'Just wait and see!' }; const began = Date.now(); if (!best) for (let k = 0; k < 400 && !(best && k > 150) && Date.now() - began < 350; k++) { const way = monkey(p, copy(s), r); if (way && way.length && (!best || way.length < best.length)) best = way; if (way && !way.length) return { text: 'Just wait and see!' }; }
  if (best && best[0][0] > s.t + 12) { const soon = [[s.t + 5, ...best[0].slice(1)], ...best.slice(1)]; if (works(soon) && works(soon.map(([t, ...q], i) => [t + (i ? 0 : 5), ...q]))) best = soon; } return best ? tell(p, s, best) : null;
}
function hint(p, s) {
  if (s.e) return null; const late = p.berries.some((o, i) => o[2] && !s.g[i] && s.f > o[2] * SEC), h = late ? null : seek({ ...p, all: true }, s); if (h) return h; const q = seek({ ...p, all: false }, s); if (q) return { ...q, text: 'Not every berry can be had now, but lunch can. ' + q.text };
  return { text: 'There\'s no good way on from here.', label: 'Start over', act: o => { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, start(p)); } };
}

/* ---------- Endless levels ---------- */
/* The game lays these out itself, by the same rules as the hundred of the tour: it follows the acorn on its way and puts everything where it does some good. */
const ROWS = {easy: [[1,1],[2,1],[3,1],[1,3],[4,1],[2,2],[5,1],[1,4],[2,3]], medium: [[3,2],[4,2],[2,4],[5,2],[3,3],[4,4],[5,4],[3,4],[4,3]], hard: [[6,2],[7,1],[8,3],[7,2],[8,1],[7,5],[7,3]], expert: [[9,1],[11,3],[9,3],[11,5],[9,4],[11,1],[9,0]], master: [[11,0],[11,7],[11,5],[11,1],[11,3]]};
/** How nice a level looks and plays */
function worth(p, q) { const P = []; follow(p, p.plan, null, P); let a = W, b = 0, c = H, d = 0; for (const [x, y] of P) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } return p.calm * .1 + tidy(p) * 1.6 + Math.min(b - a, 7) * .14 + Math.min(d - c, 9) * .06 + Math.min(1.2, far(p.berries[0], p.berries[1]) * .2 + far(p.berries[1], p.berries[2]) * .2) - P.length / 1200; }
async function fresh(r, lv, breathe, num) {
  const rows = ROWS[lv], [c, j] = rows[(num - 1) % rows.length], q = { ...PLAN[c](j), wide: 2, calm: CALM[c] }, hop = r.hop; r.hop = null; let best = null, n = 0; if (hop) r.to(hop[0]);
  for (let i = 0; i < (hop ? 1 : 60000) && n < (i > 2500 ? 1 : 3); i++) { if (i % 40 === 0) await breathe(); const from = r.at(), p = grow(r, q); if (!p) continue; await breathe(); const L = finish(r, p, q); if (!L) continue; n++; const v = worth(L, q); if (!best || v > best[0]) best = [v, L, from]; } r.way = best && [best[2]]; // which try it was, so that ahead.js can go right to it
  if (!best) return null; const p = best[1]; delete p.calm; delete p.win; p.all = false; return { ...p, box: c > 10 ? (num * 3 + j) % 10 : c - 1 };
}

/* ---------- Looks ---------- */
const { sketch, layer, stamp, caption, oval, live, sprite, dot, settle, crosses } = ZOG, INK = '#3b2314';
const box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); }, fill = (c, col, d) => { c.fillStyle = col; c.fill(new Path2D(d)); };
/* An acorn of size 1: a nut with a cap and a stalk. */
const ACORN = [[INK, 'M-.1-1.25Q0-1.5.16-1.42L.2-1.25Q.1-1.2.12-1H-.1zM-1.08-.3Q-1.05-1.12 0-1.12T1.08-.3Q1.1-.02.9.05Q.8.8 0 1.18Q-.8.8-.9.05-1.1-.02-1.08-.3z'], ['#d98b3d', 'M-.76-.02H.76Q.72.66 0 1Q-.72.66-.76-.02z'], ['#f2b46b', 'M-.52.08Q-.56.5-.22.72Q-.34.4-.28.08z'], ['#8a5a2c', 'M-.94-.28Q-.92-.98 0-.98T.94-.28Q.96-.08.8-.08H-.8Q-.96-.08-.94-.28z'], ['#a9733c', oval(-.45, -.5, .13) + oval(0, -.68, .13) + oval(.45, -.5, .13) + oval(-.22, -.3, .12) + oval(.24, -.3, .12)]];
/* The chipmunk, about 2 wide, with its mouth at 0 0. */
const BODY = [[INK, 'M.5.9Q1.7 1.1 1.62-.1Q1.56-1 .98-1.2Q1.86-1.42 2.06-.3Q2.2 1.3.9 1.75H.3z'], ['#a8622b', 'M.6 1.02Q1.78 1.16 1.72-.1Q1.68-.72 1.32-1.08Q1.86-1.02 1.96-.28Q2.06 1.16.86 1.64H.4z'], ['#6d3b18', 'M.9 1.3Q1.9 1.1 1.84-.2Q1.94.98.98 1.5z'],
  [INK, 'M-.92 1.8Q-1.06.5-.5.2H.5Q1.06.5.92 1.8Q.9 1.96.7 1.96H-.7Q-.9 1.96-.92 1.8z'], ['#c4783a', 'M-.8 1.76Q-.92.56-.42.3H.42Q.92.56.8 1.76Q.78 1.85.68 1.85H-.68Q-.78 1.85-.8 1.76z'], ['#ffe9c7', 'M-.44 1.85Q-.6.8 0 .7T.44 1.85z']];
const EARS = [[INK, oval(-.68, -1.02, .3, .34) + oval(.68, -1.02, .3, .34)], ['#c4783a', oval(-.68, -1, .2, .24) + oval(.68, -1, .2, .24)], ['#f5b7a0', oval(-.68, -.96, .1, .14) + oval(.68, -.96, .1, .14)]];
const HEAD = [[INK, 'M0-1.22Q.98-1.2 1.06-.3Q1.1.62 0 .66T-1.06-.3Q-.98-1.2 0-1.22z'], ['#d68a47', 'M0-1.1Q.88-1.08.94-.3Q.98.52 0 .55T-.94-.3Q-.88-1.08 0-1.1z'], ['#6d3b18', 'M-.13-1.09H.13L.07-.5H-.07zM-.62-.94Q-.5-1.02-.4-1.05L-.28-.62Q-.46-.6-.56-.5zM.62-.94Q.5-1.02.4-1.05L.28-.62Q.46-.6.56-.5z'], ['#ffe9c7', 'M0-.32Q.86-.42.86.02Q.7.5 0 .5T-.86.02Q-.86-.42 0-.32z']];
const CAP = [[INK, 'M-.42.02H.42L.5 .86Q.5 1.02.34 1.02H-.34Q-.5 1.02-.5 .86zM-1.06.12Q-1.1-.78 0-.8T1.06.12Q1.04.3.86.3H-.86Q-1.04.3-1.06.12z'], ['#f6e6cf', 'M-.32.2H.32L.39.84Q.39.92.31.92H-.31Q-.39.92-.39.84z'], ['#e8453c', 'M-.95.1Q-.98-.68 0-.69T.95.1Q.94.19.84.19H-.84Q-.94.19-.95.1z'], ['#fff', oval(-.45, -.26, .17, .13) + oval(.16, -.42, .19, .12) + oval(.62, -.08, .13, .1) + oval(-.04, -.02, .11, .08)]];
const WASP = [[INK, 'M-.62 0Q-.6-.42 0-.42T.66 0Q.6.42 0 .42T-.62 0zM.6-.09L.98 0 .6.09z'], ['#ffc62e', 'M-.52 0Q-.5-.32 0-.32T.56 0Q.5.32 0 .32T-.52 0z'], [INK, 'M-.04-.33H.12V.33H-.04zM.26-.3H.4V.3H.26z'], ['#fff', oval(-.3, -.08, .12)], [INK, oval(-.33, -.07, .055) + 'M-.44-.27L-.18-.2-.2-.14-.45-.2z']], WINGS = [['#ffffffcc', oval(.02, -.56, .2, .34) + oval(.26, -.5, .16, .28)]];
const BERRY_ART = [['#3f7a35', 'M-.06-.4Q.05-.92.5-.96Q.5-.6.06-.38z'], [INK, oval(0, .08, .56)], ['#e0315a', oval(0, .08, .46)], ['#ff8fab', oval(-.16, -.08, .14, .11)], [INK, 'M-.18-.42L0-.3.18-.42.1-.22H-.1z']];
/* A prickly twig, half as long as l. */
const twig = l => { const n = Math.round(l * 2 / .3), at = k => -l + (k + .5) * 2 * l / n, tooth = (h, w) => range(n).map(k => { const x = at(k), up = k & 1 ? 1 : -1; return `M${(x - w).toFixed(3)} 0L${(x + .05).toFixed(3)} ${up * h}L${(x + w).toFixed(3)} 0zM${(x + .15 - w).toFixed(3)} 0L${(x + .1).toFixed(3)} ${-up * h * .8}L${(x + .15 + w).toFixed(3)} 0z`; }).join(''), rod = (h, e) => `M${-l - e} 0Q${-l - e} ${-h} ${-l} ${-h}H${l}Q${l + e} ${-h} ${l + e} 0T${l} ${h}H${-l}Q${-l - e} ${h} ${-l - e} 0z`; return [[INK, tooth(.47, .17) + rod(.2, .24)], ['#c04a86', tooth(.35, .1)], ['#7b3f8c', rod(.125, .15)], ['#a565b8', `M${-l} -.06H${l}V-.01H${-l}z`]]; }, TWIGS = {}, twigOf = l => TWIGS[l] = TWIGS[l] || twig(l);
/* A weevil, walking down. */
const WEEVIL = [[INK, 'M-.3-.1Q-.32-.46 0-.48T.3-.1Q.3.2.12.26L.05.5H-.05L-.12.26Q-.3.2-.3-.1zM-.26-.3L-.5-.44-.47-.5-.2-.38zM.26-.3L.5-.44.47-.5.2-.38zM-.28-.06H-.54V0H-.28zM.28-.06H.54V0H.28zM-.22.14L-.46.3-.42.35-.16.22zM.22.14L.46.3.42.35.16.22z'], ['#5d6fb0', 'M-.23-.12Q-.24-.4 0-.41T.23-.12Q.22.06 0 .07T-.23-.12z'], ['#8d9fdc', 'M-.14-.18Q-.14-.33-.02-.35V-.1Q-.12-.09-.14-.18z'], ['#e9b04c', 'M-.15.1Q0 .15.15.1.1.21 0 .22T-.15.1z'], ['#fff', oval(-.09, .13, .055) + oval(.09, .13, .055)], [INK, oval(-.09, .145, .028) + oval(.09, .145, .028) + 'M-.015-.4H.015V.06H-.015z']];
/* The two ends of a pair of hollow logs. What comes out goes to the right. */
const log = col => [[INK, 'M-.95-.6Q-1.1 0-.95.6L.2.76Q.5.7.52 0T.2-.76z'], ['#8a5a35', 'M-.86-.5Q-.98 0-.86.5L.16.64V-.64z'], ['#a9774a', 'M-.84-.42L.12-.54V-.38L-.86-.28zM-.88.02L.1.06V.16L-.88.12z'], [col, 'M-.52-.545L-.24-.585V.585L-.52.545z'], ['#e6c08e', 'M.17-.64Q.42-.58.42 0T.17.64Q-.06.58-.06 0T.17-.64z'], [INK, 'M.18-.5Q.33-.45.33 0T.18.5Q.02.45.02 0T.18-.5z']], LOGS = [log('#f08a2a'), log('#2f9fd0')];
/* Painted planks: the wall, the gaps between them, and the beam above */
const WALLS = [['#f6dfb2', '#d9b579', '#8a5a35'], ['#d3e4b4', '#a9c283', '#6f7a3c'], ['#c2e6ea', '#8fc3cb', '#3f7f8c'], ['#f7d3ac', '#dba774', '#a3552b'], ['#e2d3ec', '#b9a2cc', '#6d4f8a'], ['#ece1a4', '#c9b965', '#7d6a2a'], ['#cfdbe6', '#9fb3c6', '#48617c'], ['#ecd0b0', '#c9a17a', '#7c4a2a'], ['#f8dd92', '#dcb552', '#9a6a1c'], ['#f0cbc6', '#d09a94', '#8c4550']];
const LEAF = ['#e08a2e', '#cf5b2b', '#e6b13a', '#7f9a3a'], L_ = 13, GONE = 80; // how many bits a rope is drawn with, and how long a loose end is there
function wall(c, p) {
  const [col, gap, beam] = WALLS[p.box || 0], r = rng(Math.round(p.m[0] * 50 + p.a[0] * 7 + p.a[1] * 31)), n = 7, w = W / n; box(c, col, 0, 0, W, H);
  for (let i = 0; i < n; i++) { const x = i * w; c.globalAlpha = .05 + r() * .1; box(c, r() < .5 ? '#fff' : gap, x, 0, w, H); c.globalAlpha = .28; for (let k = 0; k < 3; k++) { const a = x + .2 + r() * (w - .4), y = r() * H, l = 1.5 + r() * 4; line(c, gap, .045, `M${a} ${y}q${.1 - r() * .2} ${l / 2} 0 ${l}`); } if (r() < .5) { const a = x + .4 + r() * (w - .8), y = 1.5 + r() * (H - 3); for (const q of [.2, .11]) line(c, gap, .045, oval(a, y, q * .7, q)); } c.globalAlpha = 1; if (i) { box(c, gap, x - .035, 0, .07, H); c.globalAlpha = .55; box(c, '#fff', x + .035, 0, .035, H); c.globalAlpha = 1; } }
  const g = c.createRadialGradient(W / 2, H * .45, 4, W / 2, H * .5, 10.5); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,35,10,.26)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // a beam above, a skirting below, and leaves that blew in
  box(c, INK, -.1, -.3, W + .2, 1.12); box(c, beam, -.1, -.3, W + .2, 1.02); c.globalAlpha = .25; box(c, '#fff', -.1, .04, W + .2, .07); c.globalAlpha = 1; box(c, INK, -.1, H - .5, W + .2, .7); box(c, beam, -.1, H - .4, W + .2, .6); c.globalAlpha = .25; box(c, '#fff', -.1, H - .4, W + .2, .07); c.globalAlpha = 1;
  for (let i = 0; i < 13; i++) { c.fillStyle = LEAF[int(r, 4)]; c.beginPath(); c.ellipse(r() * W, H - .06 - r() * .4, .23, .12, r() * 3, 0, 7); c.fill(); }
  // the chipmunk's shelf
  const [mx, my] = p.m, y = my + 1.84, a = Math.max(.12, mx - 1.6), b = Math.min(W - .12, mx + 1.6); c.globalAlpha = .16; box(c, INK, a + .1, y + .3, b - a - .2, .34, .1); c.globalAlpha = 1; for (const x of [a + .45, b - .45]) { fill(c, INK, `M${x - .17} ${y + .2}H${x + .17}L${x + .1} ${y + .92}Q${x} ${y + 1.02} ${x - .1} ${y + .92}z`); fill(c, beam, `M${x - .08} ${y + .28}H${x + .08}L${x + .03} ${y + .86}H${x - .03}z`); } box(c, INK, a, y - .03, b - a, .42, .12); box(c, '#b87d48', a + .08, y + .05, b - a - .16, .26, .07); box(c, '#dba768', a + .08, y + .05, b - a - .16, .09, .05);
}
function view(G) {
  const { p } = G; let clock = 0, said = '', chains = [], loose = [], seen = null, seenAt = 0, trail = [], mark = null, halt = false, told = false, pops = [], hushed = false, grab = -1, tilt = 0, spin = 0, path = []; const quiet = ZOG.still(), nr = p.ropes.length;
  const pegs = s => [...p.ropes.map((o, i) => { const q = pegAt(p, s, i); return ['r', i, q[0], q[1], o[2]]; }), ...p.hooks.map((o, i) => ['h', i, o[0], o[1], 0])], held = (s, q) => q[0] === 'r' ? s.r[q[1]] > 0 : s.h[q[1]] > 0, long = (s, q) => q[0] === 'r' ? q[4] : s.h[q[1]];
  /* The ropes you see are strings of beads that follow the acorn. What holds the acorn is their length and their stretch. */
  const string = (q, s) => range(L_ + 1).map(i => { const x = q[2] + (s.x - q[2]) * i / L_, y = q[3] + (s.y - q[3]) * i / L_; return [x, y, x, y]; });
  const anew = s => { seen = s; seenAt = s.t; chains = pegs(s).map(q => held(s, q) ? string(q, s) : null); loose = []; pops = []; path = []; mark = null; grab = -1; tilt = spin = 0; for (let i = 0; i < 110; i++) pegs(s).forEach((q, k) => { if (chains[k]) settle(chains[k], long(s, q) / L_, [q[2], q[3]], [s.x, s.y]); }); };
  const beads = () => {
    const s = G.s; pegs(s).forEach((q, k) => { if (held(s, q)) { if (!chains[k]) chains[k] = string(q, s); settle(chains[k], long(s, q) / L_, [q[2], q[3]], [s.x, s.y]); } else if (chains[k]) { loose.push({ b: chains[k], a: [q[2], q[3]], z: null, l: (long(s, q) > 0 ? long(s, q) : 2) / L_, t: 0 }); chains[k] = null; } });
    loose = loose.filter(o => { settle(o.b, o.l, o.a, o.z ? [s.x, s.y] : null, 5); return ++o.t < GONE; });
    // the acorn hangs from its ropes, cap first, and keeps turning a little when it's let go
    let dx = 0, dy = 0; pegs(s).forEach(q => { if (!held(s, q)) return; const x = q[2] - s.x, y = q[3] - s.y, d = Math.hypot(x, y) || 1; if (d > long(s, q) - .12) { dx += x / d; dy += y / d; } }); if (dx || dy) { let e = Math.atan2(dx, -dy) - tilt; e -= Math.round(e / TAU) * TAU; spin = (spin + e * .05) * .86; } else spin = near(spin * .996 + s.vx * .0012, -.12, .12); tilt += spin;
  };
  /** Snip whatever the finger crosses between two spots. */
  const snip = (x0, y0, x1, y1) => { const s = G.s; let any = false; pegs(s).forEach((q, k) => { const b = chains[k]; if (!b || !held(s, q)) return; const i = crosses(b, x0, y0, x1, y1); if (i) { cut(q, k, i); any = true; } }); return any; };
  const cut = (q, k, i) => { const s = G.s, b = chains[k], l = long(s, q) / L_; if (!act(p, s, q[0], q[1])) return; chains[k] = null; const m = b[i].slice(); if (i > 1) loose.push({ b: b.slice(0, i), a: [q[2], q[3]], z: null, l, t: 0 }); if (i < b.length - 1) loose.push({ b: b.slice(i).map(o => o.slice()), a: null, z: 1, l, t: 0 }); pops.push({ x: m[0], y: m[1], t: 0, k: 'snip' }); did(); };
  const letGo = () => { mark = G.hint = null; halt = false; G.live(); }, did = () => { const s = G.s, next = halt && mark && mark.then.length && mark.then[0][0] < s.t + 160 && s.did.trim().split(' ').pop() === mark.m.join('') ? tell(p, s, mark.then) : null; mark = null; halt = false; G.hint = next; if (navigator.vibrate) navigator.vibrate(8); go.begin(); G.live(); };
  const back = layer(W, H, c => wall(c, p));
  const rope = (c, b, al) => { if (b.length < 2) return; const P = new Path2D(); P.moveTo(b[0][0], b[0][1]); for (let i = 1; i < b.length - 1; i++) P.quadraticCurveTo(b[i][0], b[i][1], (b[i][0] + b[i + 1][0]) / 2, (b[i][1] + b[i + 1][1]) / 2); P.lineTo(b[b.length - 1][0], b[b.length - 1][1]); c.globalAlpha = al; c.strokeStyle = INK; c.lineWidth = .23; c.stroke(P); c.strokeStyle = '#d99a4e'; c.lineWidth = .14; c.stroke(P); c.setLineDash([.1, .13]); c.strokeStyle = '#fbe3b4'; c.lineWidth = .12; c.lineCap = 'butt'; c.stroke(P); c.setLineDash([]); c.lineCap = 'round'; c.globalAlpha = 1; };
  const nail = (c, x, y) => sprite(c, 'snnail', [-.4, -.4, .8, .8], x, y, 1, k => { dot(k, INK, 0, 0, .3); dot(k, '#c9973a', 0, 0, .21); dot(k, '#f5d580', -.05, -.06, .1); });
  const knob = (c, x, y, a) => sprite(c, 'snknob', [-.65, -.65, 1.3, 1.3], x, y, 1, k => { dot(k, INK, 0, 0, .55); dot(k, '#e8453c', 0, 0, .44); dot(k, '#ff8a7a', -.12, -.14, .15); fill(k, '#fff', 'M-.36 0L-.16-.17V.17zM.36 0L.16-.17V.17z'); }, false, a || 0);
  /* The tail goes where there's room for it. */
  const tail = (() => { const [mx, my] = p.m, full = q => (mx + q * 2.1 > W - .1 || mx + q * 2.1 < .1 ? 1.5 : 0) + [...p.berries, ...p.caps, ...p.puffs, ...p.holes, ...p.bubbles, ...p.hooks, ...p.spins].filter(o => (o[0] - mx) * q > .3 && (o[0] - mx) * q < 2.7 && o[1] > my - 1.9 && o[1] < my + 2).length; return full(1) > full(-1); })();
  const munk = (c, s) => {
    const [mx, my] = p.m, d = Math.hypot(s.x - mx, s.y - my), full = s.e === 1, sad = s.e > 1 || full && !good(p, s), t = clock2; c.save(); c.translate(mx, my); const bob = quiet ? 0 : Math.sin(t * .05) * .03, hop = full && !sad && s.l > 20 ? Math.abs(Math.sin(s.l * .16)) * .3 : 0; c.translate(0, bob - hop); stamp(c, BODY, 0, 0, 1, tail); stamp(c, EARS, 0, 0, 1); stamp(c, HEAD, 0, 0, 1);
    const puff = full ? .3 + Math.max(0, .1 * Math.sin(s.l * .5)) * (s.l < 50 ? 1 : 0) : 0; if (puff) for (const q of [-1, 1]) { dot(c, INK, q * .72, .08, puff + .13); dot(c, '#ffe9c7', q * .72, .08, puff + .03); dot(c, '#f7b79b', q * .78, .06, .13); } else for (const q of [-.68, .68]) dot(c, '#f7b79b', q, .02, .13);
    const look = [near((s.x - mx) / 6, -1, 1) * .07, near((s.y - my) / 6, -1, 1) * .07]; for (const q of [-.4, .4]) { if (full && !sad) line(c, INK, .08, `M${q - .15}-.38Q${q}-.56 ${q + .15}-.38`); else if (!quiet && t % 210 < 7) line(c, INK, .08, `M${q - .14}-.42H${q + .14}`); else { dot(c, INK, q, -.44, .17); dot(c, '#fff', q + .03 + look[0], -.48 + look[1], .065); } } fill(c, INK, 'M-.1-.22H.1L0-.1z');
    if (sad) line(c, INK, .08, 'M-.2 .22Q0 .06.2 .22'); else if (full) line(c, INK, .07, s.l < 45 && s.l % 12 < 6 ? 'M-.14 .12H.14' : 'M-.16 .08Q0 .24.16 .08'); else { const o = near((3.2 - d) / 2.2, 0, 1); if (o > .02) { c.fillStyle = INK; c.beginPath(); c.ellipse(0, .1 + o * .1, .16 + o * .22, .05 + o * .27, 0, 0, 7); c.fill(); c.fillStyle = '#d9534a'; c.beginPath(); c.ellipse(0, .16 + o * .22, .1 + o * .14, .02 + o * .1, 0, 0, 7); c.fill(); fill(c, '#fff', `M-.09 ${.06 - o * .16}h.18v.12h-.18z`); } else { line(c, INK, .06, 'M-.17 .04Q-.08 .16 0 .04Q.08 .16.17 .04'); fill(c, '#fff', 'M-.07 .08h.14v.13h-.14z'); } }
    for (const q of [-1, 1]) { fill(c, INK, `M${q * .62} .74Q${q * .3} .8 ${q * .22} 1.08Q${q * .3} 1.26 ${q * .5} 1.18Q${q * .78} 1.02 ${q * .78} .84z`); fill(c, '#d68a47', `M${q * .62} .84Q${q * .4} .88 ${q * .33} 1.07Q${q * .38} 1.15 ${q * .48} 1.09Q${q * .68} .98 ${q * .68} .87z`); } c.restore();
  };
  const scissors = (c, x, y, a, o) => { c.save(); c.translate(x, y); c.rotate(a); for (const q of [-1, 1]) { c.save(); c.rotate(q * o); line(c, INK, .2, `M-.1 0L.62 0`); line(c, '#e8edf5', .11, 'M-.1 0L.62 0'); c.strokeStyle = INK; c.lineWidth = .17; c.beginPath(); c.arc(-.3, q * .1, .15, 0, 7); c.stroke(); c.strokeStyle = '#e8453c'; c.lineWidth = .09; c.stroke(); c.restore(); } dot(c, INK, 0, 0, .06); c.restore(); };
  /** A berry. One that won't stay has a ring that runs out. */
  const berry = (c, s, o, i) => { const u = o[2] ? 1 - s.f / (o[2] * SEC) : 1; if (s.g[i] || u <= 0) return; if (o[2]) { c.lineWidth = .2; c.strokeStyle = INK; c.beginPath(); c.arc(o[0], o[1], .6, 0, 7); c.stroke(); c.lineWidth = .11; c.strokeStyle = '#fff3d9'; c.beginPath(); c.arc(o[0], o[1], .6, 0, 7); c.stroke(); c.strokeStyle = u < .3 ? '#e8453c' : '#3fae5a'; c.lineCap = 'butt'; c.beginPath(); c.arc(o[0], o[1], .6, -Math.PI / 2, -Math.PI / 2 + TAU * u); c.stroke(); c.lineCap = 'round'; stamp(c, BERRY_ART, o[0], o[1], .55); } else stamp(c, BERRY_ART, o[0], o[1] + (quiet ? 0 : Math.sin(clock2 * .04 + i * 2) * .07), .66); };
  let clock2 = 0;
  const paint = sketch(G, W, H, c => {
    const s = G.s; if (s !== seen || s.t < seenAt) anew(s); seenAt = s.t; back(c); const h = G.hint && G.hint.m ? G.hint : mark; if (h && h !== mark) mark = h; const P = pegs(s);
    const glow = (x, y, r) => { c.globalAlpha = .55 + .25 * Math.sin(Date.now() / 160); c.strokeStyle = INK; c.lineWidth = .24; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = .14; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = 1; };
    for (const o of p.slides) { const d = `M${o[1]} ${o[2]}L${o[3]} ${o[4]}`; line(c, INK, .4, d); line(c, '#8794a6', .27, d); line(c, '#dfe6ee', .07, `M${o[1]} ${o[2] - .06}L${o[3]} ${o[4] - .06}`); dot(c, INK, o[1], o[2], .3); dot(c, INK, o[3], o[4], .3); dot(c, '#b9c4d2', o[1], o[2], .19); dot(c, '#b9c4d2', o[3], o[4], .19); }
    p.holes.forEach((o, i) => stamp(c, LOGS[i >> 1 & 1], o[0], o[1], .86 * (s.j && s.t - s.j < 9 && (s.J - 1) >> 1 === i >> 1 ? 1.1 : 1), false, Math.atan2(o[3], o[2]) || 1e-6));
    p.puffs.forEach((o, i) => { const u = s.c[i] / 24, f = o[2] < -.01; c.save(); c.translate(o[0], o[1]); c.rotate(Math.atan2(o[3], o[2])); if (f) c.scale(1, -1); const w = 1.05 * (1 - (u ? .45 * (1 - Math.abs(1 - 2 * u)) : 0)); if (u) { c.globalAlpha = .75 * u; for (let k = 0; k < 7; k++) dot(c, '#fff', .8 + (1 - u) * POOF * (.35 + k * .1), Math.sin(k * 2.4) * .35, .16 + k * .025); c.globalAlpha = 1; } fill(c, INK, `M.5-.16H.98V.16H.5zM.6-.2L${.5 - w}-.72Q${.38 - w} 0 ${.5 - w} .72L.6 .2z`); fill(c, '#d9a94f', `M.5-.09H.9V.09H.5z`); fill(c, '#4a9bd8', `M.5-.14L${.6 - w}-.58Q${.5 - w} 0 ${.6 - w} .58L.5 .14z`); fill(c, '#86c5ef', `M.44-.14L${.66 - w}-.5L${.64 - w}-.3z`); line(c, INK, .06, `M${.62 - w * .4}-.3V.3M${.62 - w * .75}-.46V.46`); c.restore(); });
    p.hooks.forEach((o, i) => { if (!s.h[i]) { c.fillStyle = 'rgba(111,174,70,.13)'; c.beginPath(); c.arc(o[0], o[1], o[2], 0, 7); c.fill(); c.strokeStyle = 'rgba(60,95,35,.6)'; c.lineWidth = .08; c.setLineDash([.24, .24]); c.lineDashOffset = quiet ? 0 : -clock2 * .008; c.beginPath(); c.arc(o[0], o[1], o[2], 0, 7); c.stroke(); c.setLineDash([]); } });
    for (const o of p.caps) stamp(c, CAP, o[0], o[1], 1.02 * (s.o && p.caps[s.o - 1] === o && s.t - s.w < 10 ? 1.12 : 1), false, Math.atan2(o[2], -o[3]) || 1e-6); for (const o of p.thorns) stamp(c, twigOf(o[4]), o[0], o[1], 1, false, Math.atan2(o[3], o[2]) || 1e-6);
    for (const o of p.spins) { c.strokeStyle = 'rgba(59,35,20,.22)'; c.lineWidth = .06; c.setLineDash([.12, .2]); c.beginPath(); c.arc(o[0], o[1], o[2] + .3, 0, 7); c.stroke(); c.setLineDash([]); stamp(c, twigOf(o[2]), o[0], o[1], 1, false, (o[4] + o[3] * (s.t + (go && go.over || 0))) % TAU || 1e-6); nail(c, o[0], o[1]); }
    if (path.length) { c.globalAlpha = .8; for (const [x, y] of path) { dot(c, INK, x, y, .1); dot(c, '#fff', x, y, .06); } c.globalAlpha = 1; } if (s.flag) { const [x, y, hit] = s.flag; line(c, INK, .2, `M${x} ${y + .1}V${y - 1.3}`); line(c, '#fff', .09, `M${x} ${y + .05}V${y - 1.25}`); fill(c, INK, `M${x} ${y - 1.42}L${x + 1.14} ${y - .98}L${x} ${y - .54}z`); fill(c, hit ? '#6cc04a' : '#e8453c', `M${x + .08} ${y - 1.24}L${x + .86} ${y - .98}L${x + .08} ${y - .68}z`); dot(c, INK, x, y, .24); dot(c, '#fff', x, y, .15); }
    P.forEach((q, k) => { if (chains[k]) rope(c, chains[k], 1); }); for (const o of loose) rope(c, o.b, Math.min(1, (GONE - o.t) / 40));
    P.forEach((q, k) => { if (q[0] === 'r') { const j = p.slides.findIndex(o => o[0] === q[1]); if (j >= 0) knob(c, q[2], q[3], Math.atan2(p.slides[j][4] - p.slides[j][2], p.slides[j][3] - p.slides[j][1])); else nail(c, q[2], q[3]); } else sprite(c, 'sncurl', [-.5, -.5, 1, 1], q[2], q[3], 1, k => { dot(k, INK, 0, 0, .4); dot(k, '#6fae46', 0, 0, .31); line(k, INK, .07, 'M.02 0Q.1-.1 0-.14Q-.16-.12-.14.04Q-.08.2.1.16Q.24.08.2-.1'); }); });
    munk(c, s); p.berries.forEach((o, i) => berry(c, s, o, i)); if (!s.e || s.e > 1 && s.y < H + 2) stamp(c, ACORN, s.x, s.y, AR, false, tilt || 1e-6);
    p.bugs.forEach((k, i) => { if (s.e === 5 && s.d[i] >= 1) return stamp(c, WEEVIL, s.x, s.y - .62, .95, false, Math.PI); const q = P[k], b = chains[k]; if (k >= nr && !s.h[k - nr]) return stamp(c, WEEVIL, q[2], q[3] - .55, .82); if (!b) { if (s.d[i] < .1) stamp(c, WEEVIL, q[2], q[3] - .55, .82); return; } const u = Math.min(L_ - .01, s.d[i] * L_), j = Math.floor(u), f = u - j, A = b[j], B = b[j + 1]; if (s.still) return stamp(c, WEEVIL, q[2], q[3] - .5, .82); stamp(c, WEEVIL, A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, .82, clock2 % 14 < 7, Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.PI / 2 || 1e-6); });
    const bub = (x, y, z) => { c.globalAlpha = .45; dot(c, '#d5f1ff', x, y, z); c.globalAlpha = 1; c.strokeStyle = 'rgba(40,110,150,.75)'; c.lineWidth = .15; c.beginPath(); c.arc(x, y, z, 0, 7); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = .08; c.beginPath(); c.arc(x, y, z, 0, 7); c.stroke(); c.lineWidth = .11; c.beginPath(); c.arc(x, y, z * .72, -2.6, -1.7); c.stroke(); }; p.bubbles.forEach((o, i) => { if (s.b[i]) bub(o[0], o[1], .74 + (quiet ? 0 : Math.sin(clock2 * .05) * .03)); }); if (s.u) bub(s.x, s.y, .78);
    for (const o of p.wasps) { const [x, y] = wasp(o, s.t), f = wasp(o, s.t + 1)[0] > x; c.strokeStyle = 'rgba(59,35,20,.28)'; c.lineWidth = .06; c.setLineDash([.12, .2]); c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(o[2], o[3]); c.stroke(); c.setLineDash([]); c.globalAlpha = s.t % 6 < 3 ? .9 : .5; stamp(c, WINGS, x, y, .95, f); c.globalAlpha = 1; stamp(c, WASP, x, y, .95, f); }
    if (mark) { const [w, i] = mark.m; if (mark.at) { c.globalAlpha = .5; stamp(c, ACORN, mark.at[0], mark.at[1], AR); c.globalAlpha = 1; glow(...mark.at, .66); } if (mark.buzz) { c.globalAlpha = .5; stamp(c, WASP, ...mark.buzz, .95, mark.left); c.globalAlpha = 1; glow(...mark.buzz, .8); } if (w === 'p') glow(p.puffs[i][0], p.puffs[i][1], .95); else if (w === 'b') glow(s.x, s.y, .98); else if (w === 'z') { const q = P[p.slides[i][0]]; glow(...mark.to, .68); line(c, '#fff', .1, `M${q[2]} ${q[3]}L${mark.to[0]} ${mark.to[1]}`); knob(c, q[2], q[3]); } else { const q = P.findIndex(q => q[0] === w && q[1] === i), b = chains[q]; if (b) { const [x, y] = mark.spot = ZOG.clear(b, chains); glow(x, y, .45); } } }
    for (const o of pops) { const u = o.t / 18; c.globalAlpha = 1 - u; if (o.k === 'snip') scissors(c, o.x, o.y, -.6, .5 * (1 - u)); else for (let i = 0; i < 8; i++) dot(c, o.k === 'berry' ? '#e0315a' : '#fff', o.x + Math.cos(i * .785) * (.4 + u * .8), o.y + Math.sin(i * .785) * (.4 + u * .8), .1); c.globalAlpha = 1; }
    if (halt && !told) caption(c, 'Now!', W / 2, 1.5, 1.1, '#fff', INK);
    if (trail.length > 1 && grab < 0) { c.strokeStyle = 'rgba(255,255,255,.85)'; for (let i = 1; i < trail.length; i++) { c.lineWidth = .18 * i / trail.length; c.beginPath(); c.moveTo(...trail[i - 1]); c.lineTo(...trail[i]); c.stroke(); } const [a, b] = trail.slice(-2); scissors(c, b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), .35); }
    p.berries.forEach((o, i) => { const x = .55 + i * .62; dot(c, 'rgba(40,20,8,.45)', x, .4, .25); if (i < picked(s)) stamp(c, BERRY_ART, x, .4, .44); });
    if (s.e === 1 && s.l > 24) caption(c, ['Lunch!', 'Tasty!', 'Straight in the cheek!', 'All three! Yum!'][picked(s)], W / 2, 2.1, .95, '#fff', INK); else if (s.e > 1 && s.l > 8) caption(c, { 2: 'Stung!', 3: 'Ouch, thorns!', 4: 'All gone!', 5: 'Stolen!' }[s.e], W / 2, 2.1, .95, '#fff', INK);
    if (go && !go.going && hushed && !G.won && !s.e) { c.fillStyle = 'rgba(59,35,20,.85)'; c.fillRect(0, 6.4, W, 2); caption(c, 'Paused', W / 2, 7, .8, '#fff', null); caption(c, 'Tap to go on', W / 2, 7.85, .52, '#ffe2ad', null); }
  });
  function step(dt) {
    const due = () => mark && !G.s.e && G.s.t >= mark.t; if (halt = !!due()) { clock = .5 / SEC; return paint(); } clock += mark ? dt * .6 : dt;
    while (clock > 1 / SEC && !due()) { clock -= 1 / SEC; go.mark(); clock2++; const s = G.s; if (s !== seen || s.t < seenAt) anew(s); const u = s.u, n = picked(s), ber = s.g.slice(), end = s.e, j = s.j, f = s.f; tick(p, s); seenAt = s.t; if (s.flag && !s.still && !s.e) { const d = Math.hypot(s.x - s.flag[0], s.y - s.flag[1]); if (d < s.flag[3]) s.flag[3] = d; if (d < .85 && !s.flag[2]) { s.flag[2] = 1; G.live(); pops.push({ x: s.flag[0], y: s.flag[1], t: 0, k: 'pop' }); } if (s.t % 5 === 0) path.push([s.x, s.y]); } beads(); pops = pops.filter(o => ++o.t < 18); if (s.u && !u) pops.push({ x: s.x, y: s.y, t: 6, k: 'pop' }); if (s.j !== j) { const o = p.holes[s.J - 1]; pops.push({ x: o[0], y: o[1], t: 0, k: 'pop' }, { x: s.x, y: s.y, t: 0, k: 'pop' }); } if (picked(s) > n) s.g.forEach((v, i) => { if (v && !ber[i]) pops.push({ x: p.berries[i][0], y: p.berries[i][1], t: 0, k: 'berry' }); }); for (let i = 0; i < p.berries.length; i++) { const o = p.berries[i]; if (o[2] && !s.g[i] && s.f > o[2] * SEC && f <= o[2] * SEC) pops.push({ x: o[0], y: o[1], t: 0, k: 'pop' }); } if (s.e && !end) { mark = G.hint = null; grab = -1; G.live(); } if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    const s = G.s, t = [picked(s), s.e, s.still].join(); if (t !== said) { said = t; const h = G.hint; G.live(); G.hint = h; } go.show(paint, clock); G.aim();
  }
  const go = live(G, step, () => { hushed = true; paint(); }, s => [[s, 't', 'x', 'y', 'vx', 'vy'], [s.z, ...s.z.keys()], [s.d, ...s.d.keys()], ...[...chains, ...loose.map(o => o.b)].flatMap(b => b ? b.map(o => [o, 0, 1]) : [])]), wake = () => { if (go.going) return false; const was = hushed; hushed = false; go.begin(); return was; };
  /** Slides a peg where the finger is. When a hint has stopped the game, going the right way is enough. */
  const push = (i, x, y) => { const o = p.slides[i], v = near(spotOn(o, [x, y]), 0, 1), s = G.s; if (halt && mark && mark.m[0] === 'z' && mark.m[1] === i) { const a = s.z[i], b = mark.v; if ((v - a) * (b - a) > 0 && Math.abs(v - a) * Math.hypot(o[3] - o[1], o[4] - o[2]) > .3) { act(p, s, 'z', i, b); grab = -2; did(); } return; } if (Math.abs(v - s.go[i]) < .005) return; if (mark) { mark = G.hint = null; halt = false; } act(p, s, 'z', i, v); go.begin(); };
  /** What the keyboard can pick: every rope, the bellows, a bubble with the acorn in it, and the pegs that slide. */
  const spots = () => {
    const s = G.s, at = (id, x, y, z, say, go) => ({ id, x: x - z, y: y - z, w: z * 2, h: z * 2, round: true, say, go() { if (!wake() && !G.s.e) go(); } }); if (s.e || s !== seen) return [];
    return [...pegs(s).flatMap((q, k) => { const b = chains[k]; if (!b || !held(s, q)) return []; const [x, y] = ZOG.clear(b, chains); return [at(q[0] + q[1], x, y, .5, 'A rope', () => { let i = 1, d = 9; b.forEach((o, j) => { const e = Math.hypot(o[0] - x, o[1] - y); if (j && e < d) { d = e; i = j; } }); if (chains[k] === b) cut(q, k, i); })]; }),
      ...p.puffs.map((o, i) => at('p' + i, o[0], o[1], .95, 'Bellows', () => { if (act(p, G.s, 'p', i)) did(); })), ...(s.u ? [at('b0', s.x, s.y, .95, 'The bubble', () => { const s = G.s; if (act(p, s, 'b', 0)) { pops.push({ x: s.x, y: s.y, t: 0, k: 'pop' }); did(); } })] : []),
      ...p.slides.flatMap((o, i) => { if (!s.r[o[0]]) return []; const q = pegAt(p, s, o[0]); return [at('z' + i, q[0], q[1], .55, 'A sliding peg', () => { const s = G.s, m = mark && mark.m[0] === 'z' && mark.m[1] === i; if (act(p, s, 'z', i, m ? mark.v : Math.abs(s.go[i] - s.z[i]) > .02 ? s.z[i] : s.z[i] < .5 ? 1 : 0)) did(); })]; })].sort((a, b) => a.x - b.x);
  };
  return { w: W, h: H, step, spots, spot: () => mark && mark.spot, draw() { const h = G.hint; if (h && h.m && h !== mark) { mark = h; G.pick(h.m.slice(0, 2).join('')); told = !h.at && !h.buzz; hushed = false; } else if (!h && halt) mark = null; halt = false; if (!hushed) go.begin(); paint(); },
    tap(x, y) {
      if (wake()) return; const s = G.s; if (s.e) return; if (G.opt('guess') && !s.k && s.still && !G.hint && !s.flag) { s.flag = [x, y, 0, 99]; G.live(); return paint(); } if (s.u && Math.hypot(x - s.x, y - s.y) < 1.25) { act(p, s, 'b', 0); pops.push({ x: s.x, y: s.y, t: 0, k: 'pop' }); return did(); } if (halt && mark.to && Math.hypot(x - mark.to[0], y - mark.to[1]) < 1.1) { act(p, s, 'z', mark.m[1], mark.v); return did(); }
      let best = -1, d = 1.25; p.puffs.forEach((o, i) => { const q = Math.hypot(x - o[0], y - o[1]); if (q < d) { d = q; best = i; } }); if (best >= 0) { if (act(p, s, 'p', best)) did(); return; } snip(x - .35, y - .02, x + .35, y + .02) || snip(x - .02, y - .35, x + .02, y + .35) || (s.flag && !s.k && s.still && !halt ? (s.flag = [x, y, 0, 99], paint()) : halt && letGo());
    },
    drag(x, y, x0, y0, first) {
      if (first) { wake(); trail = [[x0, y0]]; const s = G.s; grab = s.e ? -1 : p.slides.findIndex(o => { const q = pegAt(p, s, o[0]); return s.r[o[0]] && Math.hypot(q[0] - x0, q[1] - y0) < 1; }); } if (G.s.e) { trail = []; return true; } if (grab === -2) return true; if (grab >= 0) { push(grab, x, y); return true; }
      const [a, b] = trail[trail.length - 1] || [x0, y0]; snip(a, b, x, y); trail.push([x, y]); if (trail.length > 9) trail.shift(); return true;
    }, drop() { trail = []; if (grab !== -1) { grab = -1; const h = G.hint; G.live(); G.hint = h; } } };
}
const flown = s => !s.flag ? '' : s.flag[2] ? ' It flew right through your flag.' : ` It missed your flag by ${s.flag[3] < 1.6 ? 'a whisker' : s.flag[3] < 3 ? 'a bit' : 'a lot'}.`;
const won = (p, s) => good(p, s) && s.l >= CHEER, lost = (p, s) => s.e > 1 && s.l >= SAD && { 2: 'The wasp got to the acorn first.', 3: 'The acorn got stuck in the thorns.', 4: 'The acorn is gone. The chipmunk is still hungry.', 5: 'The weevil ran off with the acorn.' }[s.e] + flown(s);
const HAD = ['No berries', 'One berry', 'Two berries', 'All three berries'];
ZOG.add({
  id: 'snipmunk', main: 'tour', name: 'Snipmunk', kind: 'Snip the ropes', noTime: true, noBack: true, retry: true, quick: true, unit: 'snack', like: 'souperball', options: [{ key: 'guess', label: 'Guess where the acorn will go', def: false, school: true }],
  keys: 'Tab or the arrow keys go from rope to rope and to the gadgets, and Enter snips or uses one.',
  goal: 'Snip the ropes so the acorn drops, swings, and floats right into the chipmunk\'s cheeks. Grab the three berries on the way.',
  theme: { bg: '#fff0d6', rise: '#ffdca6', line: '#d99f5c', text: '#3b2314', dim: '#74502f', hot: '#a8391f', ink: '#ffffff' },
  art: '',
  rules: ['Swipe across a rope to <b>snip</b> it. Get the acorn into the chipmunk\'s mouth. Every berry on the way is a star.', 'A <b>green curl</b> throws out a new rope when the acorn comes inside its ring. A <b>bubble</b> carries the acorn up. Tap it to pop it.', 'Tap the <b>bellows</b> for a puff of wind. <b>Springy mushrooms</b> send the acorn off the way they\'re pointing. A <b>red peg</b> slides along its rail.', 'What drops into a <b>hollow log</b> comes out of the other one with the same color, and any rope on it snaps.', 'Keep away from thorns and wasps. A <b>weevil</b> crawls down its rope to steal the acorn, so snip that rope in time. A berry with a ring around it won\'t stay for long.', '<b>The Long Lunch</b><br>A hundred levels in ten places, and each place has something new. Stuck? You can go up to two levels ahead, and come back for the berries you missed.', 'Ask for a hint and it shows what to do, and where the acorn should be when you do it.'],
  levels: { [TOUR_]: { name: 'The Long Lunch', info: 'A hundred levels in ten places', stages: true, last: 100, ahead: 2 }, ...Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { ...v, ...(k === 'easy' ? { head: 'Quick snacks' } : {}) }])) }, make, start, won, lost, view, hint, rev: 2,
  land: c => PLACES[c], shades: c => [WALLS[c % WALLS.length][0], '#3f2412'], stars: (p, s) => picked(s), rate: (p, s) => [picked(s), 'Every berry is a star.'],
  clock: () => '', extra: (p, s) => `${HAD[picked(s)]}, in ${many(s.k, 'move')}.${flown(s)}`,
  status: (p, s, G) => s.e === 1 ? 'Straight into the cheeks!' : s.e ? 'Oh no, the acorn!' : G && s.still && !s.k && G.opt('guess') ? s.flag ? 'Now snip, and see if the acorn flies through your flag.' : 'Where will the acorn go? Tap a spot to put your flag there.' : s.flag && s.flag[2] ? 'Right through your flag!' : s.still ? p.tip || 'Get the acorn to the chipmunk. Swipe across a rope to snip it.' : `${picked(s)} of ${p.berries.length} berries.`
});
const S_ = ZOG.get('snipmunk'); S_.parts = { make, open, start, copy, tick, act, follow, sure, monkey, moves, good, hint, picked, nextGood, pegAt, railAt, TOUR };
S_.art = '<rect width="120" height="90" fill="#f6dfb2"/><path d="M20 0V90M40 0V90M60 0V90M80 0V90M100 0V90" stroke="#d9b579" stroke-width="1.200"/><path d="M0 0H120V7Q110 14 100 8T80 9 60 8 40 9 20 8 0 9z" fill="#cf5b2b"/><path d="M0 0H120V3Q105 9 92 4T64 4 36 4 0 5z" fill="#e6a13a"/><path d="M0 80Q30 73 60 78T120 77V90H0z" fill="#8f4e25"/><path d="M30 12Q48 22 62 34M94 14Q80 22 62 34" stroke="#3b2314" stroke-width="3.400" fill="none"/><path d="M30 12Q48 22 62 34M94 14Q80 22 62 34" stroke="#e9c993" stroke-width="1.900" fill="none"/><circle cx="30" cy="12" r="4" fill="#3b2314"/><circle cx="30" cy="12" r="2.800" fill="#a9774a"/><circle cx="94" cy="14" r="4" fill="#3b2314"/><circle cx="94" cy="14" r="2.800" fill="#a9774a"/><g transform="translate(62 40) scale(7)">' + ZOG.svg(ACORN) + '</g><g transform="translate(58 63) scale(10.500)">' + ZOG.svg(BODY) + ZOG.svg(EARS) + ZOG.svg(HEAD) + '<circle cx="-.4" cy="-.46" r=".18" fill="#3b2314"/><circle cx=".4" cy="-.46" r=".18" fill="#3b2314"/><circle cx="-.36" cy="-.54" r=".07" fill="#fff"/><circle cx=".44" cy="-.54" r=".07" fill="#fff"/><path d="M-.1-.24H.1L0-.12z" fill="#3b2314"/><ellipse cx="0" cy=".18" rx=".34" ry=".27" fill="#3b2314"/><ellipse cx="0" cy=".32" rx=".2" ry=".1" fill="#d9534a"/><path d="M-.09-.08h.18v.13h-.18z" fill="#fff"/></g><g transform="translate(92 58) scale(6)">' + ZOG.svg(BERRY_ART) + '</g><g transform="translate(26 56) scale(6)">' + ZOG.svg(BERRY_ART) + '</g>';
}
