/* Javalanche: a coffee bean, a cup to bounce it off, and shelves of sugar cubes. What isn't held up by anything comes tumbling down. */
{
const { rng, int, pick, many, range } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v)), SEC = 60, TAU = Math.PI * 2;
/* The field: C columns of cubes. TOP = where the first row starts, CUP = how high the rim is, R = how big the bean is. */
const C = 11, W = 11, H = 15.4, CH = .64, TOP = 1.5, CUP = 13.6, R = .23, ROWS = 17, STEEP = Math.PI / 3, CHEER = 100, CRASH = 40;
/* A cube is a number: 1 to 3 = hits it still takes, TIN never breaks, FIZZ blows up, and from GIFT on there's something wrapped inside. */
const TIN = 9, FIZZ = 8, GIFT = 20, BOONS = ['wide', 'multi', 'decaf', 'espresso', 'honey', 'napkin', 'lemon'], LAST = { wide: 900, decaf: 660, espresso: 420, honey: 780, lemon: 660 };
const NAMES = { wide: 'Big cup', multi: 'More beans', decaf: 'Decaf', espresso: 'Espresso', honey: 'Honey', napkin: 'Napkin', lemon: 'Lemon' };
/* rows = how many rows, w = how wide the cup is, v = speed at first and at most, tough = how many cubes take two and three hits, gifts, tins, spoons = sliding spoons in the way */
const LV = {
  easy: { name: 'Easy', info: 'A big cup and a slow bean', rows: 5, w: 2.9, v: [7, 9], tough: [.08, 0], gifts: 5, tins: 0, fizz: 1, spoons: 0 },
  medium: { name: 'Medium', info: 'Some cubes take two hits', rows: 6, w: 2.5, v: [8, 10.5], tough: [.25, 0], gifts: 5, tins: 0, fizz: 2, spoons: 0 },
  hard: { name: 'Hard', info: 'Tins that never break, and a sliding spoon', rows: 7, w: 2.2, v: [9, 12], tough: [.3, .1], gifts: 5, tins: 2, fizz: 2, spoons: 1, lemon: 1 },
  expert: { name: 'Expert', info: 'A smaller cup and a faster bean', rows: 8, w: 1.95, v: [10, 13.5], tough: [.32, .2], gifts: 5, tins: 4, fizz: 2, spoons: 1, lemon: 1 },
  master: { name: 'Master', info: 'Tiny cup, two spoons, no mercy', rows: 9, w: 1.74, v: [11.3, 14.8], tough: [.35, .3], gifts: 5, tins: 4, fizz: 3, spoons: 2, lemon: 2 },
  endless: { name: 'Endless', info: 'New rows keep coming down', endless: true, rows: 5, w: 2.4, v: [8.5, 13], tough: [.2, .05], gifts: 3, tins: 0, fizz: 1, spoons: 0 },
  b1: { name: 'Medium', info: 'Plenty to spare', head: 'A set number of bounces', rows: 5, w: 2.8, v: [8, 10], tough: [.15, 0], gifts: 5, tins: 0, fizz: 2, spoons: 0, spare: 1.7 },
  b2: { name: 'Hard', info: 'A few to spare', rows: 6, w: 2.5, v: [8.5, 11], tough: [.25, .05], gifts: 5, tins: 2, fizz: 2, spoons: 0, spare: 1.4 },
  b3: { name: 'Expert', info: 'Almost none to spare', rows: 7, w: 2.3, v: [9, 12], tough: [.3, .1], gifts: 5, tins: 2, fizz: 3, spoons: 1, spare: 1.15 }
};
const BEANS = 3, SWEET = 12, at = (x, y) => y * C + x;

/* ---------- Setting the shelves ---------- */
const PICS = [
  ['###########', '..#.....#..', '.###...###.', '###########', '###########', '.#########.', '..#######..', '....###....', '.....#.....'],
  ['###########', '.....#.....', '.#...#...#.', '.##.###.##.', '.#########.', '.##.###.##.', '.#########.', '..#######..', '...#####...'],
  ['###########', '..#.....#..', '..#.....#..', '.########..', '.##########', '.########.#', '.##########', '..######...', '...####....'],
  ['###########', '.....#.....', '....###....', '.#########.', '..#######..', '...#####...', '..#######..', '.###...###.', '.#.......#.'],
  ['###########', '#....#....#', '##..###..##', '###.###.###', '##..###..##', '#....#....#', '#...###...#', '...#####...', '....###....'],
  ['###########', '.#.......#.', '.##.....##.', '.#########.', '.#..###..#.', '.#########.', '.####.####.', '..#######..', '...#####...']
];
/** Which cells have a cube. Everything hangs from the top row. */
function shape(r, n) {
  const g = Array(C * ROWS).fill(0), set = (x, y) => { if (y < n && x >= 0 && x < C) g[at(x, y)] = g[at(C - 1 - x, y)] = 1; }, k = int(r, n >= 7 ? 6 : 5); for (let x = 0; x < C; x++) g[x] = 1;
  if (k === 0) { const step = 2 + int(r, 2), from = int(r, 2); for (let x = from; x < 6; x += step) { const neck = 1 + int(r, 2); for (let y = 1; y <= neck; y++) set(x, y); for (let y = neck + 1; y < n; y++) for (let q = -1; q < 2; q++) if (step > 2 || !q || r() < .5) set(x + q, y); } } // lumps on threads
  else if (k === 1) { for (let x = int(r, 2); x < 6; x += 2) { const l = 2 + int(r, n - 1); for (let y = 1; y < l; y++) { set(x, y); if (r() < .35) set(x + 1, y); } } } // icicles
  else if (k === 2) { const gap = pick(r, [[2, 4], [3], [1, 4], [5]]); for (let y = 1; y < n; y++) for (let x = 0; x < 6; x++) if (y % 3 === 2 || !gap.includes(x)) set(x, y); } // shelves and walls
  else if (k === 3) { const top = 5; for (let y = 1; y < n; y++) for (let x = 0; x < 6; x++) if (x >= top - (n - y) * .9 && (x + y) % 4 !== 1 || y % 4 === 1 && x > 1) set(x, y); } // a point hanging down
  else if (k === 4) { for (let y = 1; y < n; y++) for (let x = 0; x < 6; x++) if (r() < .74) set(x, y); } // a crumbly block
  else pick(r, PICS).forEach((row, y) => { if (y < n) for (let x = 0; x < C; x++) g[at(x, y)] = row[x] === '#' ? 1 : 0; });
  return g;
}
/** What nothing holds up. Things hang from the top row or from tins. */
function loose(c) { const seen = new Uint8Array(c.length), Q = []; for (let i = 0; i < c.length; i++) if (c[i] && (i < C || c[i] === TIN)) { seen[i] = 1; Q.push(i); } while (Q.length) { const i = Q.pop(), x = i % C; for (const j of [i - C, i + C, x ? i - 1 : -1, x < C - 1 ? i + 1 : -1]) if (j >= 0 && j < c.length && c[j] && !seen[j]) { seen[j] = 1; Q.push(j); } } const L = []; for (let i = 0; i < c.length; i++) if (c[i] && !seen[i]) L.push(i); return L; }
function fill(r, g, q, from = 0) {
  const c = g.map(v => v ? 1 : 0), L = range(c.length).filter(i => c[i]), any = () => pick(r, L.filter(i => c[i] === 1)), twin = i => at(C - 1 - i % C, i / C | 0); for (const i of L) if (i % C < 6) { const u = r(); c[i] = c[twin(i)] = u < q.tough[1] ? 3 : u < q.tough[1] + q.tough[0] ? 2 : 1; }
  for (let k = 0; k < q.tins; k += 2) { const i = pick(r, L.filter(i => i >= C && c[i] < 4)); if (i !== undefined) c[i] = c[twin(i)] = TIN; } for (let k = 0; k < q.fizz; k++) { const i = any(); if (i !== undefined) c[i] = FIZZ; }
  const deck = ZOG.shuffle(r, ['wide', 'multi', 'decaf', 'espresso', 'honey', 'napkin', 'multi', 'espresso']); for (let k = 0; k < q.gifts; k++) { const i = any(); if (i !== undefined) c[i] = GIFT + BOONS.indexOf(k < (q.lemon || 0) ? 'lemon' : deck[k]); } return c;
}
const left = c => { let n = 0; for (const v of c) if (v && v !== TIN) n++; return n; };
async function make(r, lv, breathe) {
  const q = LV[lv]; for (let i = 0; i < 60; i++) {
    const c = fill(r, shape(r, q.rows), q); for (const j of loose(c)) c[j] = 0; const n = left(c); if (n < q.rows * 5.4 || n > q.rows * 9.5) continue;
    const p = { c, w: q.w, v: q.v, seed: int(r, 1e6), spoons: range(q.spoons).map(k => ({ y: TOP + (q.rows + 1.6 + k * 1.7) * CH, w: 2.4, t: Math.round((k ? 330 : 420) * 9 / q.v[0]), d: int(r, 300) })), most: 0 }; if (q.endless) return { ...p, endless: true };
    await breathe(); const N = []; for (let k = 0; k < (q.spare ? 5 : 1); k++) { const s = start(p); if (await play(p, s, rng(p.seed + k), .12, breathe)) N.push(s.n); } if (!N.length) continue; N.sort((a, b) => a - b); const best = N[N.length >> 1]; if (q.spare && best < q.rows * 2.4) continue; // a practice player has to be able to do it
    return { ...p, most: q.spare ? Math.ceil(best * q.spare) + 1 : 0 };
  } return null;
}

/* ---------- Playing ---------- */
/* b = the beans (on = resting on the cup, that far from its middle), f = falling lumps, g = falling gifts, T = how long each boon still lasts, m = lumps caught, n = bounces, q = how many cubes broke, i = time since a bean last hit a cube */
const start = p => ({ c: p.c.slice(), x: W / 2, b: [{ x: W / 2, y: CUP - R, vx: 0, vy: 0, on: .25 }], f: [], g: [], T: {}, m: 0, n: 0, q: 0, i: 0, life: BEANS, net: 0, t: 0, k: 0, over: 0, done: 0, row: 0, fx: [] });
const beans = s => s.life === 1 ? 'last bean' : `${s.life} beans`;
const width = (p, s) => p.w * (s.T.wide ? 1.45 : 1) * (s.T.lemon ? .68 : 1), pace = (p, s) => Math.min(p.v[1], p.v[0] + s.n * .035 + (p.endless ? s.t / 9000 : 0)) * (s.T.decaf ? .68 : 1) / SEC, spoon = (o, t) => { const u = ((t + o.d) / o.t) % 2, k = u > 1 ? 2 - u : u; return .2 + o.w / 2 + k * k * (3 - 2 * k) * (W - .4 - o.w); };
const won = (p, s) => p.endless ? s.over >= CRASH : s.done >= CHEER;
const lost = (p, s) => !p.endless && s.over >= CRASH && (s.life ? `Out of bounces, with ${many(left(s.c), 'cube')} to go.` : `Out of beans, with ${many(left(s.c), 'cube')} to go.`);
const fly = (b, a, v) => { b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; };
/** Let go of every bean that's resting on the cup. */
function serve(p, s) { const v = pace(p, s); let any = false; for (const b of s.b) if (b.on !== null) { fly(b, near(b.on / (width(p, s) / 2), -1, 1) * STEEP, v); b.on = null; any = true; s.free = 300; } return any; }
function gift(s, v, x, y) { if (v >= GIFT) s.g.push({ k: v - GIFT, x, y, t: 0 }); }
/** A cube is hit, or blown up with force */
function crack(s, i, force) {
  const v = s.c[i], x = i % C + .5, y = TOP + ((i / C | 0) + .5) * CH; if (!v || v === TIN) return; s.i = 0; if (v > 1 && v < 4 && !force) { s.c[i]--; s.fx.push({ k: 'chip', x, y, v, a: 0 }); return; }
  s.c[i] = 0; s.q++; s.fx.push({ k: v === FIZZ ? 'boom' : 'bits', x, y, v, a: 0 }); gift(s, v, x, y); if (v === FIZZ) { const cx = i % C, cy = i / C | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (cx + a >= 0 && cx + a < C && cy + b >= 0 && cy + b < ROWS) crack(s, at(cx + a, cy + b), true); }
}
/** Everything that has lost its hold comes down. */
function slide(s) { const L = loose(s.c); if (!L.length) return; for (const i of L) { const v = s.c[i], x = i % C + .5, y = TOP + ((i / C | 0) + .5) * CH; s.c[i] = 0; s.q++; gift(s, v, x, y); s.f.push({ v, x, y, vx: ((i * 7) % 5 - 2) * .006, vy: -.02 - (i % 3) * .012, a: 0, w: ((i * 5) % 7 - 3) * .03 }); } s.i = 0; if (L.length >= 5) s.fx.push({ k: 'slide', n: L.length, x: W / 2, y: 0, a: 0 }); }
const solid = (s, x, y) => { const cy = Math.floor((y - TOP) / CH), cx = Math.floor(x); return cx >= 0 && cx < C && cy >= 0 && cy < ROWS && s.c[at(cx, cy)] ? at(cx, cy) : -1; };
/** Never let a bean fly nearly level: it would take forever to come down. */
const lift = b => { const v = Math.hypot(b.vx, b.vy), least = v * .26; if (Math.abs(b.vy) < least) { b.vy = b.vy < 0 ? -least : least; b.vx = Math.sign(b.vx || 1) * Math.sqrt(v * v - least * least); } };
function roll(p, s, b, v) {
  const n = Math.ceil(v / .11), now = Math.hypot(b.vx, b.vy) || v; b.vx *= v / now; b.vy *= v / now; const hot = s.T.espresso; for (let k = 0; k < n; k++) {
    b.x += b.vx / n; b.y += b.vy / n; if (b.x < R) { b.x = 2 * R - b.x; b.vx = Math.abs(b.vx); } else if (b.x > W - R) { b.x = 2 * (W - R) - b.x; b.vx = -Math.abs(b.vx); } if (b.y < R) { b.y = 2 * R - b.y; b.vy = Math.abs(b.vy); }
    let i = solid(s, b.x, b.y - R), j = solid(s, b.x, b.y + R), hit = -1; const up = i >= 0 && b.vy < 0 ? i : j >= 0 && b.vy > 0 ? j : -1; if (up >= 0) { hit = up; if (!hot || s.c[up] === TIN) { b.vy = -b.vy; b.y += 2 * b.vy / n; } }
    i = solid(s, b.x - R, b.y); j = solid(s, b.x + R, b.y); const side = i >= 0 && b.vx < 0 ? i : j >= 0 && b.vx > 0 ? j : -1; if (side >= 0) { if (hit >= 0 && hit !== side) crack(s, hit, hot); hit = side; if (!hot || s.c[side] === TIN) { b.vx = -b.vx; b.x += 2 * b.vx / n; } }
    if (hit < 0) for (const [a, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const i = solid(s, b.x + a * R * .72, b.y + q * R * .72); if (i < 0) continue; hit = i; if (!hot || s.c[i] === TIN) { const cx = i % C + (a < 0 ? 1 : 0), cy = TOP + ((i / C | 0) + (q < 0 ? 1 : 0)) * CH; if (Math.abs(b.x - cx) > Math.abs(b.y - cy) ? b.vx * a > 0 : b.vy * q <= 0 && b.vx * a > 0) b.vx = -b.vx; else if (b.vy * q > 0) b.vy = -b.vy; } break; }
    if (hit >= 0) { crack(s, hit, hot); lift(b); }
    for (const o of p.spoons) { const x = spoon(o, s.t), dx = b.x - near(b.x, x - o.w / 2, x + o.w / 2), dy = b.y - o.y; if (Math.abs(dy) < R + .12 && Math.abs(dx) < R) { if (Math.abs(dx) > .05) b.vx = Math.abs(b.vx) * Math.sign(dx); else b.vy = Math.abs(b.vy) * Math.sign(dy || -b.vy); b.y += dx ? 0 : Math.sign(dy || -1) * .02; lift(b); } }
  }
}
/** The angle towards a cube that's still there, for a bean that hasn't found one in a while */
function lead(p, s, b, a) { let best = null; for (let i = 0; i < s.c.length; i++) { const v = s.c[i]; if (!v || v === TIN) continue; const x = i % C + .5 - b.x, y = b.y - (TOP + ((i / C | 0) + .5) * CH), q = Math.atan2(x, y), far = Math.abs(q - a); if (Math.abs(q) < STEEP * 1.08 && (!best || far < best[0])) best = [far, q]; } return best && best[0] < .6 ? best[1] : a; }
/** One sixtieth of a second. hand = where the player wants the cup. */
function tick(p, s, hand) {
  s.t++; if (s.fx.length) s.fx = s.fx.filter(e => ++e.a < (e.k === 'slide' ? 80 : 32)); const w = width(p, s), half = w / 2; s.x = near(hand, half, W - half);
  for (const k of ['f', 'g']) if (s[k].length) s[k] = s[k].filter(o => { if (k === 'g') o.y += .07; else { o.vy += .007; o.x += o.vx; o.y += o.vy; o.a += o.w; } if (o.y > CUP - .1 && o.y < CUP + .8 && Math.abs(o.x - s.x) < half + .25 && !s.over && !s.done) { if (k === 'g') boon(p, s, BOONS[o.k]); else { s.m++; s.fx.push({ k: 'yum', x: o.x, y: CUP - .2, a: 0 }); if (s.m >= SWEET) { s.m -= SWEET; s.life = Math.min(6, s.life + 1); s.fx.push({ k: 'word', t: 'Extra bean!', x: s.x, y: CUP - 1.2, a: 0 }); } } return false; } return o.y < H + 1; });
  if (s.over) { s.over++; return; } if (s.done) { s.done++; return; } for (const k in s.T) if (!--s.T[k]) delete s.T[k]; s.i++; if (s.free) s.free--;
  const v = pace(p, s); for (const b of s.b) {
    if (b.on !== null) { b.on = near(b.on, -half * .8, half * .8); b.x = s.x + b.on; b.y = CUP - R; continue; } const was = b.y; roll(p, s, b, v);
    if (b.vy > 0 && b.y + R >= CUP && was + R < CUP + .35 && Math.abs(b.x - s.x) < half + R * .7) { s.n++; b.y = CUP - R; const u = near((b.x - s.x) / half, -1, 1); if (s.T.honey) { b.on = b.x - s.x; continue; } let a = u * STEEP; if (s.i > 480) a = lead(p, s, b, a); fly(b, a, v); s.fx.push({ k: 'hop', x: b.x, y: CUP, a: 0 }); }
    else if (s.net && b.vy > 0 && b.y > H - .5) { b.vy = -Math.abs(b.vy); s.net = 0; s.fx.push({ k: 'word', t: 'Saved!', x: near(b.x, 2, W - 2), y: H - 1.2, a: 0 }); }
  }
  if (!s.T.honey && s.stuck) { serve(p, s); } s.stuck = s.T.honey ? 1 : 0; slide(s); s.b = s.b.filter(b => b.y < H + .4);
  if (!left(s.c) && !p.endless) { s.done = 1; s.T = {}; return; } if (p.most && s.n >= p.most && !s.b.some(b => b.vy < 0 || b.on !== null) && s.b.some(b => b.y > CUP - .4)) { s.over = 1; return; }
  if (!s.b.length) { if (!s.free || p.most) s.life--; s.T = {}; s.g = []; if (!s.life) { s.over = 1; return; } s.k++; s.b = [{ x: s.x, y: CUP - R, vx: 0, vy: 0, on: s.k % 2 ? -.25 : .25 }]; s.fx.push({ k: 'word', t: s.free && !p.most ? 'Free try!' : s.life === 1 ? 'Last bean!' : `${s.life} beans left`, x: W / 2, y: CUP - 2, a: 0 }); }
  if (p.endless) more(p, s);
}
/** Endless: every so often everything moves down a row, and a new one comes in at the top. */
const wait = s => Math.round(Math.max(330, 840 - s.row * 14)), LOW = ROWS - 1;
function more(p, s) {
  if (s.t % 60) return; s.w = (s.w || 0) + 60; if (s.w < wait(s) && left(s.c) > 8) return; s.w = 0; s.row++; const r = rng(p.seed * 31 + s.row), k = Math.min(.3, .05 + s.row * .006); s.c = [...Array(C).fill(0), ...s.c.slice(0, -C)]; const q = { tough: [.15 + k, k / 2], tins: 0, fizz: r() < .3 ? 1 : 0, gifts: r() < .55 ? 1 : 0, lemon: s.row > 12 && r() < .15 ? 1 : 0 }, g = Array(C).fill(0); for (let x = 0; x < 6; x++) g[x] = g[C - 1 - x] = r() < .82 || s.c[C + x] || s.c[C + C - 1 - x] ? 1 : 0; fill(r, g, q).forEach((v, x) => { s.c[x] = v; });
  for (const b of s.b) for (let i = 0; i < 40 && [solid(s, b.x, b.y - R), solid(s, b.x, b.y + R)].some(i => i >= 0); i++) b.y += .05; if (s.c.slice(LOW * C).some(v => v)) { s.over = 1; s.full = 1; }
}
function boon(p, s, k) {
  s.fx.push({ k: 'word', t: NAMES[k] + '!', x: s.x, y: CUP - 1.2, a: 0, bad: k === 'lemon' ? 1 : 0 }); if (LAST[k]) { s.T[k] = LAST[k]; if (k === 'wide') delete s.T.lemon; if (k === 'lemon') delete s.T.wide; } if (k === 'napkin') s.net = 1;
  if (k === 'multi') { const b = s.b.find(b => b.on === null) || s.b[0], v = pace(p, s), a = b.on === null ? Math.atan2(b.vx, -b.vy) : 0; for (const d of [-.5, .5]) if (s.b.length < 6) { const q = { x: b.x, y: b.y, vx: 0, vy: 0, on: null }; fly(q, b.on === null && b.vy > 0 ? near(a + d, -9, 9) : near(a + d, -1.1, 1.1), v); lift(q); s.b.push(q); } }
}
/* A practice player. sd = how far it's off, in cups. It aims for what's left, and goes after gifts and lumps when there's time. */
function brain(p, r, sd) { let hand = W / 2, plan = 0, seen = -1; return s => {
  const w = width(p, s) / 2; let b = null, far = 1e9; for (const q of s.b) { if (q.on !== null) { b = q; far = 0; break; } const t = q.vy > 0 ? (CUP - R - q.y) / q.vy : 400 - q.vy + q.y; if (t < far) { far = t; b = q; } } if (!b) return hand;
  if (b.on !== null) { if (s.t % 45 === 44) serve(p, s); return hand; } if (s.n !== seen) { seen = s.n; let L = []; for (let i = 0; i < s.c.length; i++) if (s.c[i] && s.c[i] !== TIN) L.push(i); const i = L.length ? L[Math.floor(r() * L.length)] : 5; plan = [i % C + .5, TOP + (i / C | 0) * CH]; plan.off = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r()) * sd * 2; }
  let x = b.x; if (b.vy > 0) { x = b.x + b.vx * far; const q = W - 2 * R; x = ((x - R) % (2 * q) + 2 * q) % (2 * q); x = R + (x > q ? 2 * q - x : x); } const u = near(Math.atan2(plan[0] - x, CUP - plan[1]) / STEEP, -.75, .75) + plan.off; let to = x - u * w;
  if (b.vy < 0 || far > 45) { const g = s.g.find(o => o.k !== 6) || s.f.find(o => o.y > 6); if (g) to = g.x; } hand += near(to - hand, -.3, .3); return hand; }; }
async function play(p, s, r, sd, breathe, most = 60 * 240) { const f = brain(p, r, sd); while (s.t < most && !s.over && !s.done) { tick(p, s, f(s)); if (breathe && s.t % 3000 === 0) await breathe(); } return s.done > 0; }

/* ---------- Looks ---------- */
const { sketch, layer, stamp, caption, oval, live, sprite, dot } = ZOG;
const box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); };
const SUGAR = [['#fffaf0', '#e3d7c4'], ['#ffd3de', '#e9a5b8'], ['#cdeed9', '#97cfae'], ['#ffeaa8', '#e6c667'], ['#cfe3fb', '#9bbde6']], HARD = [['#d89a5b', '#a96c33', '#f0bd84'], ['#a75a2a', '#743a17', '#cf8450']];
const BOON = { wide: '#3fae5a', multi: '#7a4a2b', decaf: '#3d84e0', espresso: '#e8453c', honey: '#f0a500', napkin: '#9a5bd0', lemon: '#a8b400' };
const cube = (c, v, y) => { // one cube, with its middle at 0 0
  const h = CH, B = (a, b, t) => { box(c, b, -.48, -h / 2 + .02, .96, h - .04, .12); box(c, a, -.48, -h / 2 + .02, .96, h - .13, .11); if (t) box(c, t, -.38, -h / 2 + .07, .76, .09, .045); }, grain = (col, n) => { const r = rng(v * 7 + y); for (let i = 0; i < n; i++) box(c, col, -.4 + r() * .76, -h / 2 + .1 + r() * (h - .3), .05, .05, .01); };
  if (v === TIN) { B('#8f9bb0', '#5d6880', '#c7d0de'); for (const x of [-.36, .36]) dot(c, '#5d6880', x, .02, .055); return; } if (v === FIZZ) { B('#ff8a2a', '#c95f10', '#ffc08a'); dot(c, '#fff3c4', 0, -.02, .2); line(c, '#c95f10', .06, 'M-.09-.12L.02-.02-.05 .02.08 .1'); return; }
  if (v >= GIFT) { B('#8d3fd1', '#5e2494', '#b97be8'); box(c, '#ffd23f', -.07, -h / 2 + .02, .14, h - .04); box(c, '#ffd23f', -.48, -.06, .96, .11); c.fillStyle = '#ffe58a'; c.beginPath(); c.ellipse(-.13, -.09, .14, .08, .5, 0, 7); c.ellipse(.13, -.09, .14, .08, -.5, 0, 7); c.fill(); return; }
  if (v > 1) { const [a, b, t] = HARD[v - 2]; B(a, b, t); grain(t, 7); if (v === 3) line(c, b, .05, 'M-.3-.02H.3'); return; } const [a, b] = SUGAR[y % 5]; B(a, b, '#ffffff'); grain(b, 5);
};
const BEAN = [['#2a150a', oval(0, 0, 1.08, .92)], ['#8a4f2a', oval(0, 0, .94, .78)], ['#b87345', oval(-.3, -.32, .4, .22)], ['#2a150a', 'M-.8-.08Q-.35.3 0 0T.8.08Q.4-.1.05.16T-.8-.08z']], HOT = BEAN.map(([a, d]) => [{ '#8a4f2a': '#e8453c', '#b87345': '#ffb347' }[a] || a, d]);
const ICON = { wide: 'M-.3 0H.3M-.18-.13L-.32 0-.18.13M.18-.13L.32 0 .18.13', multi: 'M-.2.08h.01M.2.08h.01M0-.16h.01', decaf: 'M-.2-.17H.2L-.2.17H.2', espresso: 'M.06-.24L-.13.03H.12L-.05.24', honey: 'M0-.24Q.2.02 0 .2Q-.2.02 0-.24', napkin: 'M-.26.1H.26M-.18-.08L0-.24.18-.08', lemon: 'M.3 0H.1M-.3 0H-.1M.2-.1L.1 0 .2.1M-.2-.1L-.1 0-.2.1' };
const pill = (c, k) => { box(c, '#2a150a', -.5, -.32, 1, .64, .32); box(c, BOON[k], -.45, -.27, .9, .54, .27); line(c, '#fff', k === 'multi' ? .2 : .085, ICON[k]); };
function view(G) {
  const { p } = G; let clock = 0, said = '', begun = G.s.t > 0, hand = G.s.x, from = null, seen = null; const held = {};
  const back = layer(W, H, c => {
    c.fillStyle = '#4a2c1c'; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,190,120,.2)'); g.addColorStop(.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = g; c.fillRect(0, 0, W, H); const r = rng(4); c.fillStyle = 'rgba(255,220,180,.05)'; for (let i = 0; i < 26; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * 6); c.beginPath(); c.ellipse(0, 0, .42, .28, 0, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#2f1a10'; c.fillRect(0, 0, W, TOP - .16); box(c, '#8a5a35', -.2, TOP - .3, W + .4, .28, .06); box(c, '#b57e4e', -.2, TOP - .3, W + .4, .1, .05);
  });
  // the shelves only change when a cube does, so they're drawn on a layer of their own
  const shelves = layer(W, H, c => { back(c); const s = G.s; for (let i = 0; i < s.c.length; i++) { const v = s.c[i], y = i / C | 0, q = v === 1 ? (y + (p.endless ? 500 - s.row : 0)) % 5 : 0; if (v) sprite(c, 'jv' + v + (v === 1 ? 'c' + q : ''), [-.5, -CH / 2, 1, CH], i % C + .5, TOP + (y + .5) * CH, 1, k => cube(k, v, q)); } });
  const cup = (c, s) => {
    const w = width(p, s), x = s.x, y = CUP, b = w * .3, h = 1.18, sad = s.over > 0, joy = s.done > 0, hop = joy ? Math.abs(Math.sin(s.done * .15)) * .4 : 0; c.save(); c.translate(x, y - hop); box(c, 'rgba(0,0,0,.25)', -w * .42, h + .02 + hop, w * .84, .14, .07);
    const X = w / 2; line(c, '#2a150a', .34, `M${X * .72} .3Q${X * .72 + .75} .25 ${X * .72 + .5} .62Q${X * .72 + .3} .86 ${X * .5} .82`); line(c, '#f6e6cf', .17, `M${X * .72} .3Q${X * .72 + .75} .25 ${X * .72 + .5} .62Q${X * .72 + .3} .86 ${X * .5} .82`);
    c.fillStyle = '#2a150a'; c.fill(new Path2D(`M${-X - .06}-.06H${X + .06}Q${X} ${h * .8} ${b} ${h + .06}H${-b}Q${-X} ${h * .8} ${-X - .06}-.06z`)); c.fillStyle = '#f6e6cf'; c.fill(new Path2D(`M${-X + .04} .1H${X - .04}Q${X - .14} ${h * .78} ${b - .04} ${h - .03}H${-b + .04}Q${-X + .14} ${h * .78} ${-X + .04} .1z`)); box(c, s.T.honey ? '#f0a500' : '#7a4524', -X + .03, 0, w - .06, .17, .08); box(c, s.T.honey ? '#ffd05c' : '#b98a5e', -X + .16, .02, w * .55, .06, .03);
    const e = Math.min(.32, w * .13); for (const q of [-e, e]) if (joy) line(c, '#2a150a', .07, `M${q - .09} .52Q${q} .38 ${q + .09} .52`); else dot(c, '#2a150a', q, .48, sad ? .06 : .085); if (!sad && !joy) for (const q of [-e, e]) dot(c, '#fff', q + .025, .45, .03); line(c, '#2a150a', .06, sad ? 'M-.1 .78Q0 .68.1 .78' : 'M-.1 .68Q0 .8.1 .68'); for (const q of [-1, 1]) dot(c, '#f2a58c', q * (e + .19), .62, .08); c.restore();
  };
  /** On Easy: dots where the bean will fly from the cup, if the cup stays where it is. */
  const easy = G.lv === 'easy', way = (c, s, b) => {
    const half = width(p, s) / 2; let x = b.x; if (b.on === null) { if (b.vy <= 0 || b.y < CUP - 5.5 || b.y > CUP) return; x += b.vx * (CUP - R - b.y) / b.vy; const w = W - 2 * R, u = Math.abs((x - R) % (2 * w)); x = R + (u > w ? 2 * w - u : u); if (Math.abs(x - s.x) > half + R * .7) return; }
    const a = near((x - s.x) / half, -1, 1) * STEEP; for (let i = 1; i < 9; i++) { let X = x + Math.sin(a) * i * .42, Y = CUP - R - Math.cos(a) * i * .42; if (X < R) X = 2 * R - X; if (X > W - R) X = 2 * (W - R) - X; c.globalAlpha = .85 - i * .07; dot(c, '#ffd98a', X, Y, .075); } c.globalAlpha = 1;
  };
  const paint = sketch(G, W, H, (c, z) => {
    const s = G.s; if (s !== seen) { seen = s; hand = s.x; from = null; } shelves(c, s.row + '|' + s.c.join(''));    for (const o of p.spoons) sprite(c, 'jvspoon', [-1.3, -.3, 2.6, .6], spoon(o, s.t), o.y, 1, k => { box(k, '#2a150a', -1.24, -.13, 2.3, .26, .13); k.fillStyle = '#2a150a'; k.beginPath(); k.ellipse(.82, 0, .46, .26, 0, 0, 7); k.fill(); box(k, '#c7d0de', -1.19, -.08, 2.1, .16, .08); k.fillStyle = '#c7d0de'; k.beginPath(); k.ellipse(.82, 0, .4, .2, 0, 0, 7); k.fill(); k.fillStyle = '#93a0b5'; k.beginPath(); k.ellipse(.84, .02, .28, .12, 0, 0, 7); k.fill(); });
    for (const o of s.f) sprite(c, 'jv' + o.v + (o.v === 1 ? 'c0' : ''), [-.5, -CH / 2, 1, CH], o.x, o.y, .8, k => cube(k, o.v, 0), false, o.a || 1e-6);
    for (const o of s.g) { const bob = Math.sin((s.t + o.y * 9) * .12) * .05; sprite(c, 'jvp' + o.k, [-.55, -.36, 1.1, .72], o.x + bob, o.y, 1.12, k => pill(k, BOONS[o.k])); }
    if (s.net) { line(c, '#fff', .16, `M.2 ${H - .3}H${W - .2}`); line(c, '#ff8fbd', .06, `M.3 ${H - .3}H${W - .3}`); } cup(c, s);
    if (easy && !s.over && !s.done) for (const b of s.b) way(c, s, b);
    for (const b of s.b) { const a = b.on === null ? s.t * .13 * (b.vx < 0 ? -1 : 1) : 0; if (s.T.espresso && b.on === null) for (let i = 3; i > 0; i--) { c.globalAlpha = .5 - i * .12; dot(c, '#ff8a2a', b.x - b.vx * i * 1.5, b.y - b.vy * i * 1.5, R * (1.15 - i * .15)); c.globalAlpha = 1; } stamp(c, s.T.espresso ? HOT : BEAN, b.x, b.y, R, false, a || 1e-6); }
    for (const f of s.fx) { const u = f.a / 32; if (f.k === 'bits' || f.k === 'chip') { c.globalAlpha = 1 - u; const n = f.k === 'bits' ? 7 : 3, col = f.v === 1 ? '#fffaf0' : f.v >= GIFT ? '#ffd23f' : f.v === 3 ? '#a75a2a' : '#d89a5b'; for (let i = 0; i < n; i++) box(c, col, f.x + Math.cos(i * 2.1 + f.x) * (.2 + u * .8), f.y + Math.sin(i * 2.1 + f.x) * (.12 + u * .5) + u * u * 1.2, .13, .13, .03); c.globalAlpha = 1; } else if (f.k === 'boom') { c.globalAlpha = 1 - u; dot(c, '#ffd23f', f.x, f.y, .5 + u * 1.6); dot(c, '#fff', f.x, f.y, .3 + u * .9); c.globalAlpha = 1; } else if (f.k === 'hop' || f.k === 'yum') { c.globalAlpha = .8 * (1 - u); for (let i = -1; i < 2; i++) dot(c, f.k === 'yum' ? '#fff' : '#b98a5e', f.x + i * (.15 + u * .5), f.y - .1 - u * (.6 - Math.abs(i) * .2), .08); c.globalAlpha = 1; } else if (f.k === 'word') { c.globalAlpha = 1 - u * u; caption(c, f.t, near(f.x, 2.4, W - 2.4), f.y - u * .6, .72, f.bad ? '#e4ee5a' : '#fff'); c.globalAlpha = 1; } else if (f.k === 'slide') { const k = f.a / 80; c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; caption(c, 'Javalanche!', W / 2, 9.2 - k * .5, Math.min(1.35, .6 + f.a * .09), '#ffd23f'); caption(c, `${f.n} at once`, W / 2, 10.4 - k * .5, .68, '#fff'); c.globalAlpha = 1; } }
    for (let i = 0; i < s.life; i++) stamp(c, BEAN, .5 + i * .56, .66, .24, false, -.5); const mid = p.endless ? many(s.q, 'cube') : p.most ? `${many(Math.max(0, p.most - s.n), 'bounce')} left` : `${left(s.c)} left`; caption(c, mid, W / 2 + (p.most ? 0 : .2), .64, p.most ? .58 : .7, p.most && p.most - s.n < 5 ? '#ff9b8a' : '#fff', null);
    box(c, 'rgba(255,255,255,.16)', W - 1.9, .5, 1.6, .3, .15); if (s.m) box(c, '#fff', W - 1.9, .5, Math.max(.3, 1.6 * s.m / SWEET), .3, .15); sprite(c, 'jv1c0', [-.5, -CH / 2, 1, CH], W - 2.12, .65, .5, k => cube(k, 1, 0));
    let i = 0; for (const k in s.T) { const u = s.T[k] / LAST[k]; if (u > .2 || Math.floor(s.t / 8) % 2) { sprite(c, 'jvp' + BOONS.indexOf(k), [-.55, -.36, 1.1, .72], .68, H - .5 - i * .85, .9, q => pill(q, k)); box(c, 'rgba(255,255,255,.25)', 1.25, H - .56 - i * .85, 1.1, .13, .06); box(c, '#fff', 1.25, H - .56 - i * .85, 1.1 * u, .13, .06); } i++; }
    if (s.done > 10) caption(c, 'All cleared!', W / 2, 7, 1.2, '#ffd23f');
    if (!go.going && !G.won && !s.over && !s.done) { c.fillStyle = 'rgba(30,14,6,.88)'; c.fillRect(0, 8.4, W, 2.3); caption(c, begun ? 'Paused' : 'Slide to move the cup', W / 2, 9.15, .8, '#fff', null); caption(c, begun ? 'Tap to go on' : 'Tap to let the bean go', W / 2, 10.05, .58, '#ffd9a8', null); } else if (go.going && !s.over && s.b.some(b => b.on !== null) && s.t % 60 < 40 && !s.fx.some(f => f.k === 'word')) caption(c, 'Tap to let go', W / 2, 11.4, .62, '#ffe9c9');
  }, 2);
  function step(dt) {
    clock += dt; while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); const s = G.s; if (held.ArrowLeft) hand -= .21; if (held.ArrowRight) hand += .21; const half = width(p, s) / 2; hand = near(hand, half, W - half); tick(p, s, hand); if (p.endless && G.rec && s.q > (G.rec.peak || 0)) G.rec.peak = s.q; if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    const s = G.s, t = [left(s.c), s.life, s.over > 0, s.done > 0, s.n, s.t > 0].join(); if (t !== said) { said = t; G.live(); } follow(); go.show(paint, clock);
  }
  const go = live(G, step, () => { from = null; paint(); }, s => [[s, 'x', 't'], ...[...s.b, ...s.g, ...s.f].map(b => [b, 'x', 'y', 'a']), ...s.fx.map(f => [f, 'a'])]), tapped = () => { if (!go.going) { if (go.begin()) { if (!begun) serve(p, G.s); begun = true; } return; } serve(p, G.s); };
  /* The slider under the game: the thumb stays off the board, and the cup is wherever the knob is. Letting go of it lets a waiting bean go too, as on the board. */
  G.pad.innerHTML = '<div class="slider" role="slider" aria-label="Cup" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i><b></b></i></div>'; const bar = G.pad.firstChild, knob = bar.firstChild; let grip = null, shown = '';
  const share = () => { const half = width(p, G.s) / 2; return near((hand - half) / (W - 2 * half), 0, 1); }, follow = () => { const q = `translateX(${(share() * 100).toFixed(2)}%)`; if (q !== shown) knob.style.transform = shown = q; };
  const put = () => { const half = width(p, G.s) / 2; G.s.x = hand = near(hand, half, W - half); for (const b of G.s.b) if (b.on !== null) b.x = G.s.x + b.on; paint(); }; // while nothing moves yet, the cup is simply put there
  const pull = e => { const r = bar.getBoundingClientRect(), half = width(p, G.s) / 2; hand = half + near((e.clientX - grip.off - r.left - grip.w / 2) / (r.width - grip.w), 0, 1) * (W - 2 * half); if (!go.going) put(); follow(); };
  bar.onpointerdown = e => { if (e.button || G.won) return; e.preventDefault(); try { bar.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } const k = knob.firstChild.getBoundingClientRect(), off = e.clientX - k.left - k.width / 2; from = null; grip = { id: e.pointerId, w: k.width, off: Math.abs(off) < k.width * .6 ? off : 0 }; bar.classList.add('on'); if (!go.going && begun) go.begin(); pull(e); };
  bar.onpointermove = e => { if (grip && e.pointerId === grip.id && !G.won) pull(e); }; bar.oncontextmenu = e => e.preventDefault();
  bar.onpointerup = bar.onpointercancel = e => { if (!grip || e.pointerId !== grip.id) return; grip = null; bar.classList.remove('on'); if (e.type === 'pointerup' && !G.won && (!begun || G.s.b.every(b => b.on !== null))) tapped(); };
  const cv = G.el.firstChild, up = e => { if (!G.el.contains(cv)) return removeEventListener('keyup', up); delete held[e.key]; }; addEventListener('keyup', up);
  return { w: W, h: H, step, draw() { if (!G.s.t) begun = go.going; follow(); paint(); }, tap: tapped, drag(x, y, x0, y0, first) { if (first || from === null) { from = hand - x0 * 1.3; if (!go.going && begun) go.begin(); } hand = from + x * 1.3; if (!go.going) put(); follow(); return true; }, hover(x) { if (x === null) return; from = null; hand = x; if (!go.going && !begun) put(); follow(); }, drop() { from = null; if (!begun || G.s.b.every(b => b.on !== null)) tapped(); },
    key(k) { if (k === 'ArrowLeft' || k === 'ArrowRight') { held[k] = 1; return true; } if (k === ' ' || k === 'ArrowUp' || k === 'Enter') { tapped(); return true; } return false; } };
}
ZOG.add({
  id: 'javalanche', name: 'Javalanche', kind: 'Brick breaker', arcade: true, noTime: true, quick: true, unit: 'round', tags: ['Limited'],
  goal: 'Bounce the coffee bean off your cup to smash the sugar cubes. Whatever nothing holds up comes tumbling down. Javalanche!',
  theme: { bg: '#3a2115', rise: '#54331f', line: '#85583a', text: '#fff3e2', dim: '#e2c3a0', hot: '#ffc65c', ink: '#2a150a' },
  art: '', // drawn below, once the shapes are ready
  keys: 'The cup follows the mouse, and a click lets the bean go. Arrow keys and space work too.',
  rules: ['Slide your finger over the board or along the <b>slider</b> under it to move the cup, and lift it or tap to let the bean go. Where the bean lands on the cup decides which way it flies: in the middle it goes straight up, and the closer to the edge, the more it flies off to that side. On Easy, a dotted line shows you.', 'White and colored cubes break in one hit. Brown ones take two, dark ones three, and tins never break. Orange ones fizz, and blow up everything around them.', 'Cubes hang from the shelf at the top, or from a tin. Break what holds them up, and the rest <b>comes tumbling down</b>.', `Catch falling cubes in your cup: every ${SWEET} is an extra bean.`, 'Wrapped cubes drop a surprise. Big cup, more beans, slow decaf, a red-hot espresso that burns straight through, honey the bean sticks to, or a napkin that saves you once. Leave the lemon alone: it shrinks your cup.', 'In the levels with a set number of bounces, every time the bean lands on the cup counts. On a keyboard, use the left and right arrows and the space bar.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, best: v.endless ? n => n ? `best: ${n}` : '' : undefined }])), make, start, won, lost, view, rev: 1,
  rate: (p, s) => p.endless ? 0 : p.most ? [s.n <= p.most * .85 ? 3 : s.n <= p.most * .94 ? 2 : 1, `Have ${many(Math.ceil(p.most * .15), 'bounce')} to spare for all three stars.`] : [Math.max(1, Math.min(3, s.life - BEANS + 3)), 'Finish with every bean for all three stars.'],
  miles: (p, s) => p.endless && [s.q, [25, 50, 90, 140, 200, 270], n => `at ${n} cubes`],
  extra: (p, s) => p.endless ? `${s.full ? 'The cubes reached your cup' : 'Out of beans'} after ${many(s.q, 'cube')}.` : p.most ? `Every cube gone, with ${many(Math.max(0, p.most - s.n), 'bounce')} to spare.` : `Every cube gone, with ${many(s.life, 'bean')} left.`,
  status: (p, s) => s.over ? s.full ? 'The cubes reached your cup!' : s.life ? 'Out of bounces!' : 'Out of beans!' : s.done ? 'Every last cube!' : !s.t ? 'Slide to move the cup, tap to let the bean go.' : p.most ? `${many(left(s.c), 'cube')} to go, ${many(Math.max(0, p.most - s.n), 'bounce')} left, ${beans(s)}.` : p.endless ? `${many(s.q, 'cube')} so far, ${beans(s)}.` : `${many(left(s.c), 'cube')} to go, ${beans(s)}.`
});
const J = ZOG.get('javalanche'); J.parts = { LV, C, W, H, TOP, CH, CUP, R, TIN, SWEET, STEEP, make, start, tick, serve, brain, play, left, loose, width, pace, spoon, shape, won, lost };
{ const q = (x, y, a, b) => `<rect x="${x}" y="${y}" width="17" height="10.500" rx="2" fill="${b}"/><rect x="${x}" y="${y}" width="17" height="9" rx="2" fill="${a}"/>`, S = SUGAR; J.art = '<rect width="120" height="90" fill="#4a2c1c"/><rect y="0" width="120" height="8" fill="#2f1a10"/><rect y="6" width="120" height="4" fill="#b57e4e"/>' + [0, 1, 2, 3, 4, 5].map(i => q(6 + i * 18, 11, ...S[0])).join('') + [0, 1, 4, 5].map(i => q(6 + i * 18, 22.5, ...S[1])).join('') + q(24, 34, ...HARD[0]) + q(78, 34, ...S[2]) + `<g transform="rotate(24 58 38)">${q(50, 33, ...S[3])}</g><g transform="rotate(-20 98 45)">${q(90, 41, ...S[4])}</g>` + `<g transform="translate(38 53) scale(6) rotate(-25)">${ZOG.svg(BEAN)}</g><path d="M42 47L48 40" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/><path d="M80 68q13-1 9 6q-3 5-12 5" fill="none" stroke="#2a150a" stroke-width="7"/><path d="M80 68q13-1 9 6q-3 5-12 5" fill="none" stroke="#f6e6cf" stroke-width="3.500"/><path d="M32 62H86Q84 80 72 87H46Q34 80 32 62z" fill="#2a150a"/><path d="M35 65.500H83Q80 78 71 84.500H47Q38 78 35 65.500z" fill="#f6e6cf"/><rect x="34.500" y="63.500" width="49" height="4" rx="2" fill="#7a4524"/><circle cx="53" cy="74" r="2" fill="#2a150a"/><circle cx="65" cy="74" r="2" fill="#2a150a"/><path d="M56 77.500q3 3 6 0" fill="none" stroke="#2a150a" stroke-width="1.500" stroke-linecap="round"/><circle cx="49" cy="78" r="2" fill="#f2a58c"/><circle cx="69" cy="78" r="2" fill="#f2a58c"/>`; }
}
