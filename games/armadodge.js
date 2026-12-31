/* Armadodge: a baby armadillo runs home across the desert, past burrs that roll about in patterns, and picks up every fig on the way. */
{
const { rng, int, pick, shuffle, many } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v));
/* A room is 10 wide and 15 high. The first two rows (home) and the last two (where you start) are grass, and safe. Everything repeats every LAP ticks, sixty to a second. */
const W = 10, H = 15, LAP = 480, RUN = 1 / 12, ME = .27, BURR = .27, HALF = .3, OPEN = 0, WALL = 1, TAU = Math.PI * 2, BUMP = 42, HOME = 60;
/* What burrs do. line: there and back. loop: round a rectangle. spin: round a point. beat: out from a point and back in. flow: across the room and in again on the other side. eight: along a figure of eight. wave: across the room like flow, winding up and down. d = where in its lap it starts. */
function spot(f, t) {
  const u = ((t + f.d) % f.T + f.T) % f.T / f.T; if (f.k === 'line') { const v = u < .5 ? u * 2 : 2 - u * 2; return [f.x + (f.X - f.x) * v, f.y + (f.Y - f.y) * v]; }
  if (f.k === 'spin') { const a = f.a + u * TAU * f.w; return [f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r]; } if (f.k === 'beat') { const r = f.r + (f.R - f.r) * (.5 - .5 * Math.cos(u * TAU)), a = f.a + (f.w || 0) * u * TAU; return [f.x + Math.cos(a) * r, f.y + Math.sin(a) * r]; }
  if (f.k === 'eight') { const a = f.w * u * TAU; return [f.x + Math.sin(2 * a) * f.r, f.y + Math.sin(a) * f.R]; }
  if (f.k === 'flow' || f.k === 'wave') { const v = u * 12; return [f.w > 0 ? v - 1 : 11 - v, f.k === 'wave' ? f.y + Math.sin(u * TAU * f.F + f.a) * f.A : f.y]; }
  const a = f.X - f.x, b = f.Y - f.y; let v = (f.w > 0 ? u : 1 - u) * 2 * (a + b); if (v < a) return [f.x + v, f.y]; v -= a; if (v < b) return [f.X, f.y + v]; v -= b; if (v < a) return [f.X - v, f.Y]; return [f.x, f.Y - (v - a)];
}
const solid = (m, x, y) => x < 0 || y < 0 || x >= W || y >= H || m.wall[Math.floor(y) * W + Math.floor(x)] === WALL;
/** Can an armadillo be at x y, as far as the walls go? */
const fits = (m, x, y) => { const e = HALF - 1e-6; return !solid(m, x - e, y - e) && !solid(m, x + e, y - e) && !solid(m, x - e, y + e) && !solid(m, x + e, y + e); };
const safe = (y, m) => y < 2 || y > H - 2 || !!m && !!m.mid && y >= 7 && y <= 8; // a mixed room has a strip of grass in the middle

/* ---------- Rooms ---------- */
const line = (x, y, X, Y, T, d) => ({ k: 'line', x, y, X, Y, T, d: Math.round(d) }), at = (x, y) => y * W + x, blank = () => ({ wall: new Array(W * H).fill(OPEN), foes: [], figs: [] }), block = (m, x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m.wall[at(i, j)] = WALL; };
/* Each makes a room. g = how hard it is, from 0 to 5. q = dice for everything that can be different about it, or nothing for a room the way they all were at first. */
const odds = (q, p) => !!q && q() < p, jit = (q, a) => q ? (q() * 2 - 1) * a : 0;
const KINDS = {
  sweep(r, g, q) { // rows that roll from side to side
    const m = blank(), gap = [2, 1.5, 1.5, 1.25, 1.25, 1][g], T = [240, 240, 160, 160, 120, 160][g], n = Math.floor(10 / gap) + 1, y0 = 7.5 - (n - 1) * gap / 2, way = int(r, 3), rest = odds(q, .6) ? 1 + int(q, n - 2) : -1; for (let i = 0; i < n; i++) { const y = y0 + i * gap, d = way === 0 ? i % 2 * T / 2 : way === 1 ? i * T / n : i * T / 4, t = odds(q, .25) ? T === 160 ? 240 : 160 : T; if (i === rest) continue; if (odds(q, .35)) { const x = 3 + int(q, 5), s = q() < .5; m.foes.push(line(.5, y, x - .4, y, t, d), line(s ? 9.5 : x + .4, y, s ? x + .4 : 9.5, y, t, d)); } else m.foes.push(line(.5, y, 9.5, y, t, d)); }
    for (let i = 0; i < [1, 1, 2, 2, 2, 3][g]; i++) m.figs.push([i % 2 ? 9 : 1, 11 - i * 3.5 - int(r, 3)]); return m;
  },
  zigzag(r, g, q) { // a corridor that turns back and forth, with burrs crossing it
    const m = blank(), side = int(r, 2), gap = [2, 1.5, 1.5, 1.5, 1.5, 1.5][g], T = [160, 120, 96, 120, 96, 80][g], wave0 = g < 3 && r() < .5, tall_ = q ? pick(q, [[3, 3, 3], [4, 3, 2], [2, 3, 4], [3, 4, 2], [2, 4, 3], [4, 2, 3]]) : [3, 3, 3]; [2, 3 + tall_[0], 4 + tall_[0] + tall_[1]].forEach((y, k) => {
      const tall = tall_[k], wave = q ? q() < .4 : wave0;
      if (k) block(m, (side + k) % 2 ? 0 : 1, y - 1, 9, 1); for (let x = 1.6 + (q ? q() * .5 : 0), i = 0; x < 8.6; x += gap, i++) { if (odds(q, .12)) continue; const d = wave ? i * T / 5 : i % 2 * T / (g > 2 ? 4 : 2); m.foes.push(line(x, y + .5, x, y + tall - .5, T, d)); if (g > 2) m.foes.push(line(x, y + .5, x, y + tall - .5, T, d + T / 2)); } if (g || k === 1) m.figs.push([(side + k) % 2 ? .5 : 9.5, y + (k % 2 ? .5 : tall - .5)]);
    }); return m;
  },
  stream(r, g) { // lanes of traffic, with a strip to stand on here and there
    const m = blank(), busy = [1, 2, 2, 3, 2, 5][g]; let y = 2.5, w = r() < .5 ? 1 : -1; while (y < 13) { for (let i = 0; i < busy && y < 13; i++) { const t = pick(r, [[240], [240, 160], [160], [160], [160, 120], [160]][g]), off = int(r, 12) * 20, L = pick(r, g < 2 ? [[0, 1, 6], [0, 4, 8]] : g < 5 ? [[0, 1, 6, 7], [0, 1, 2, 7], [0, 3, 6, 9]] : [[0, 1, 2, 6, 7], [0, 1, 4, 5, 8], [0, 2, 5, 7, 9.5]]); for (const e of L) m.foes.push({ k: 'flow', y, w, T: t, d: Math.round(e * t / 12 + off) }); w = -w; y++; } y++; }
    for (let i = 0; i < [1, 1, 2, 2, 3, 3][g]; i++) m.figs.push([i % 2 ? 9 : 1, 11.5 - i * 3.5 - int(r, 3)]); return m;
  },
  loops(r, g, q) { // blocks with burrs running round them, like cogs
    const m = blank(), T = [240, 160, 240, 160, 160, 160][g], n = [1, 1, 2, 2, 3, 3][g], none = q ? shuffle(q, range_(9)).slice(0, 1 + int(q, 3)) : [], ghost = odds(q, .5); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const out = none.includes(j * 3 + i); if (out && !ghost) continue; const x = 1 + i * 3, y = 3 + j * 3 + (j ? 1 : 0), w = (i + j) % 2 ? 1 : -1, d = int(r, 4) * T / 4; if (!out) block(m, x, y, 2, 2); for (let e = 0; e < n; e++) m.foes.push({ k: 'loop', x: x - .5, y: y - .5, X: x + 2.5, Y: y + 2.5, w, T, d: Math.round(d + e * T / (n === 3 ? 4 : n)) }); }
    for (const e of shuffle(r, [[.5, 5.5], [9.5, 5.5], [.5, 9.5], [9.5, 9.5], [3.5, 9.5], [6.5, 5.5]]).slice(0, [1, 2, 2, 2, 2, 4][g])) m.figs.push(e); return m;
  },
  train(r, g, q) { // a ring with a long line of burrs going round. Run along in the gap
    const m = blank(), L = 30, w = r() < .5 ? 1 : -1, n = Math.floor((L - [15, 11, 10, 8, 6.5, 5][g]) / 1.25); for (const y of [2, 12]) { const x = q ? 1 + int(q, 7) : 4; block(m, 0, y, x, 1); block(m, x + 2, y, 8 - x, 1); } block(m, 0, 3, 1, 9); block(m, 9, 3, 1, 9); if (odds(q, .5)) { const y = 6 + int(q, 3); block(m, 2, 4, 6, y - 4); block(m, 2, y + 1, 6, 10 - y); } else block(m, 2, 4, 6, 7);
    for (let i = 0; i < n; i++) m.foes.push({ k: 'loop', x: 1.5, y: 3.5, X: 8.5, Y: 11.5, w, T: LAP, d: Math.round(i * 1.25 / L * LAP) }); m.figs = (q ? shuffle(q, [[1.5, 7.5], [8.5, 7.5], [1.5, 3.5], [8.5, 11.5], [8.5, 3.5], [1.5, 11.5], [5, 3.5], [5, 11.5]]) : [[1.5, 7.5], [8.5, 7.5], [1.5, 3.5], [8.5, 11.5]]).slice(0, g < 2 ? 2 : 4); return m;
  },
  beat(r, g, q) { // rings that breathe in and out
    const m = blank(), T = [240, 240, 160, 160, 120, 160][g], C = (g < 1 ? [[5, 7.5]] : g < 3 ? [[3, 5.3], [7, 9.7]] : [[2.7, 4.9], [7.3, 7.5], [2.7, 10.1]]).map(([x, y]) => [x + jit(q, .4), y + jit(q, .25)]), R = g < 1 ? 4.4 : g < 3 ? 2.7 : 2.3, n = [10, 8, 9, 9, 9, 10][g] - (q ? int(q, 3) : 0), w = g > 1 && r() < .6 ? 1 / n : 0; C.forEach(([x, y], j) => { for (let i = 0; i < n; i++) m.foes.push({ k: 'beat', x, y, r: g < 1 ? 1.1 : .95, R, a: i / n * TAU, w: j % 2 ? -w : w, T, d: Math.round(j * T / C.length) }); m.figs.push([x, y]); });
    if (g > 1) for (const y of [2.5, 12.5]) m.foes.push(line(.5, y, 9.5, y, g > 3 ? 160 : 240, y > 9 ? 0 : 80)); return m;
  },
  spin(r, g, q) { // long arms turning round
    const m = blank(), two = g > 1, w = r() < .5 ? 1 : -1, arms = [3, 4, 4, 5, 5, 4][g] - (odds(q, .4) ? 1 : 0), T = [480, 480, 240, 240, 240, 160][g], C = (two ? [[3, 5], [7, 10]] : [[5, 7.5]]).map(([x, y]) => [x + jit(q, .4), y + jit(q, .25)]), len = two ? 2.5 : 4.7; C.forEach(([x, y], j) => { m.foes.push({ k: 'spin', x, y, r: 0, a: 0, w: 1, T, d: 0 }); for (let i = 0; i < arms; i++) for (let e = g > 3 ? 1 : .8; e <= len; e += .75) m.foes.push({ k: 'spin', x, y, r: e, a: i / arms * TAU + j * .4, w: j ? -w : w, T, d: 0 }); });
    const f = two ? [[3, 6.9], [7, 8.1], [1.2, 5], [8.8, 10]] : [[5, 4.6], [2.4, 7.5], [7.6, 7.5]]; m.figs = f.slice(0, [1, 2, 3, 3, 4, 4][g]); if (two) { const t = [0, 0, 240, 240, 160, 160][g]; m.foes.push(line(6.4, 3, 9.4, 3, t, 0), line(6.4, 6, 9.4, 6, t, t / 2), line(.6, 9, 3.6, 9, t, 0), line(.6, 12, 3.6, 12, t, t / 2)); } return m;
  },
  calm(r) { // the very first room: three slow burrs, and lots of space
    const m = blank(), w = int(r, 2); [4.5, 7.5, 10.5].forEach((y, i) => m.foes.push(line(.6, y, 9.4, y, 480, ((i + w) % 2) * 240))); m.figs = [[w ? 2 : 8, 6]]; return m;
  },
  gates(r, g, q) { // walls with a gap in each, and somebody pacing between them
    const m = blank(), w = [3, 3, 2, 2, 2, 2][g], T = [240, 240, 160, 160, 120, 96][g], n = [1, 1, 2, 2, 3, 3][g], side = int(r, 2), hole = [3, 7, 11].map((y, k) => { const x = (side + k) % 2 ? int(r, 3) : 10 - w - int(r, 3); block(m, 0, y, x, 1); block(m, x + w, y, 10 - w - x, 1); if (odds(q, .35)) { const e = (x + 3 + w + int(q, 3)) % 9; if (e < x - 1 || e > x + w) m.wall[at(e, y)] = OPEN; } if (g > 1 && k < 2) m.foes.push(line(Math.max(.5, x - 1.6), y + 1.55, Math.min(9.5, x + w + 1.6), y + 1.55, g > 3 ? 120 : 160, k * 40)); return x; });
    [5, 9].forEach((y, k) => { for (let i = 0; i < n; i++) { const e = y + (n < 2 ? .8 : q && n > 2 ? .1 + i * .8 : .2 + i * 1.2); m.foes.push(line(.6, e, 9.4, e, T, i * T / (q && n > 2 ? 3 : 2) + k * T / 4)); } }); m.figs = [[hole[1] < 5 ? 9.4 : .6, 4.6], [hole[1] < 5 ? 9.4 : .6, 8.6], [hole[2] < 5 ? 9.4 : .6, 10.4], [hole[0] < 5 ? 9.4 : .6, 6.4]].slice(0, [1, 2, 2, 3, 3, 4][g]); return m;
  },
  cross(r, g, q) { // two slanting roads that meet in the middle
    const m = blank(), n = [3, 4, 5, 7, 8, 9][g], T = [480, 480, 240, 240, 240, 240][g], more = g > 2, a = q ? 2.6 + q() * 2.5 : 3, b = q ? 12.4 - q() * 2.5 : 12, c = q ? 2.6 + q() * 2.5 : 3, e = q ? 12.4 - q() * 2.5 : 12; for (let i = 0; i < n; i++) { const d = i * T / n; m.foes.push(line(.6, a, 9.4, b, T, d), line(9.4, c, .6, e, T, d + T / n / 2)); if (more && i % 2) m.foes.push(line(5, 2.6, 5, 12.4, T, d)); }
    m.figs = shuffle(r, [[1, 7.5], [9, 7.5], [5, 4], [5, 11]]).slice(0, [1, 2, 2, 3, 3, 4][g]); return m;
  },
  piano(r, g, q) { // columns that go up and down like the keys of a piano
    const m = blank(), n = [4, 5, 6, 7, 8, 8][g], T = [480, 240, 240, 240, 240, 160][g], two = g > 2, three = g > 3, wave = int(r, 3); for (let i = 0; i < n; i++) { const x = .8 + i * 8.4 / (n - 1), d = wave === 0 ? i % 2 * T / 2 : wave === 1 ? i * T / n : i * T / 3, half = odds(q, .3) ? 1 + int(q, 2) : 0, a = half === 1 ? 7.6 : 2.7, b = half === 2 ? 7.4 : 12.3; if (odds(q, .1)) continue; m.foes.push(line(x, a, x, b, T, d)); if (two) m.foes.push(line(x, a, x, b, T, d + T / 3)); if (three) m.foes.push(line(x, a, x, b, T, d + T * 2 / 3)); }
    m.figs = [[.6, 5], [9.4, 9.5], [9.4, 4], [.6, 10.5]].slice(0, [1, 2, 2, 2, 3, 4][g]); return m;
  },
  squeeze(r, g, q) { // rows that close in the middle and open again
    const m = blank(), n = [3, 3, 4, 5, 6, 6][g], T = [240, 240, 240, 160, 120, 96][g], gap = 9 / (n - 1), way = int(r, 2); for (let i = 0; i < n; i++) { const y = 3 + i * gap, d = way ? i * T / n : i % 2 * T / 2, c = q ? 3.5 + int(q, 7) * .5 : 5; if (q) { for (let k = 0; k < Math.ceil(c); k++) m.foes.push(line(c - 4.6 - k * 1.05, y, c - .65 - k * 1.05, y, T, d)); for (let k = 0; k < Math.ceil(10 - c); k++) m.foes.push(line(c + 4.6 + k * 1.05, y, c + .65 + k * 1.05, y, T, d)); } else for (let k = 0; k < 4; k++) m.foes.push(line(.6 - k * 1.05 - .2, y, 4.35 - k * 1.05, y, T, d), line(9.6 + k * 1.05, y, 5.65 + k * 1.05, y, T, d)); }
    for (let i = 0; i < [1, 2, 2, 3, 3, 4][g]; i++) m.figs.push([i % 2 ? 8.6 : 1.4, 3 + (i % (n - 1) + .5) * gap]); return m;
  },
  round(r, g, q) { // rings that turn, each with a gap to slip through
    const m = blank(), two = g > 1, T = [480, 480, 480, 240, 240, 240][g], w = r() < .5 ? 1 : -1, cx = 5 + jit(q, .7), cy = 7.4 + jit(q, .5), ring = (R, holes, wide, dir) => { const n = Math.floor(R * TAU / .72); for (let i = 0; i < n; i++) { if (range_(holes).some(h => { const c = h * n / holes, q = ((i - c) % n + n) % n; return q < wide; })) continue; m.foes.push({ k: 'spin', x: cx, y: cy, r: R, a: i / n * TAU, w: dir, T, d: 0 }); } };
    ring(two ? 3.9 : 3.2, g < 4 ? 2 : 1, [7, 6, 5, 4, 4, 4][g], w); if (two) ring(2, 1, [0, 0, 5, 4, 4, 3][g], -w); if (g > 3) for (const y of [2.6, 12.3]) m.foes.push(line(.5, y, 9.5, y, 240, y > 9 ? 0 : 120)); m.figs = [[cx, cy], [.7, 2.7], [9.3, 12.2], [9.3, 2.7]].slice(0, [1, 1, 2, 3, 3, 4][g]); return m;
  },
  whirls(r, g, q) { // lots of little whirls, and quiet spots in between
    const m = blank(), n = [1, 2, 2, 3, 3, 4][g], T = [240, 240, 160, 240, 160, 160][g], C = [[2, 4], [5, 4], [8, 4], [3.5, 6.4], [6.5, 6.4], [2, 8.8], [5, 8.8], [8, 8.8], [3.5, 11.2], [6.5, 11.2]].map(([x, y]) => [x + jit(q, .15), y + jit(q, .15)]); if (q) for (let k = int(q, 3); k > 0; k--) C.splice(int(q, C.length), 1); C.forEach(([x, y], j) => { const a = r() * TAU; for (let i = 0; i < n; i++) m.foes.push({ k: 'spin', x, y, r: .85, a: a + i / n * TAU, w: j % 2 ? 1 : -1, T, d: 0 }); });
    m.figs = shuffle(r, [[.6, 6.4], [9.4, 6.4], [.6, 11.2], [9.4, 11.2], [5, 7.6]]).slice(0, [1, 2, 2, 3, 3, 4][g]); return m;
  },
  snake(r, g, q) { // a long caterpillar of burrs on a figure of eight
    const m = blank(), two = g > 2, T = [480, 480, 480, 480, 480, 240][g], n = [10, 14, 20, 16, 14, 18][g], w = r() < .5 ? 1 : -1; const pair = odds(q, .4); if (pair) for (const y of [4.85, 10.15]) for (let i = 0; i < Math.ceil(n * .55); i++) m.foes.push({ k: 'eight', x: 5, y, r: 4.1, R: 2.2, w: y > 9 ? w : -w, T: T === 240 ? 240 : 320, d: Math.round(i * 9) }); else for (let k = 0; k < (two ? 2 : 1); k++) for (let i = 0; i < n; i++) m.foes.push({ k: 'eight', x: 5, y: 7.5 + jit(q, .3), r: 3.9, R: 4.6 - (q ? .3 : 0), w, T, d: Math.round(k * T / 2 + i * T / 480 * 9) }); if (g > 1) m.foes.push(line(.6, 7.5, 3.4, 7.5, 240, 0), line(9.4, 7.5, 6.6, 7.5, 240, 0));
    m.figs = shuffle(r, [[5, 4.6], [5, 10.4], [.7, 7.5], [9.3, 7.5]]).slice(0, [1, 2, 2, 3, 3, 4][g]); return m;
  },
  dunes(r, g) { // lanes that wind like a road over the hills
    const m = blank(), n = [2, 3, 3, 4, 4, 5][g], T = [240, 240, 240, 160, 160, 160][g], F = 1 + int(r, 2), A = [.7, .8, 1, .9, .9, .8][g], gap = 10 / n, a = r() * TAU, alike = r() < .5, w = r() < .5 ? 1 : -1; for (let i = 0; i < n; i++) { const L = pick(r, g < 2 ? [[0, 1, 6], [0, 4, 8]] : g < 4 ? [[0, 1, 6, 7], [0, 1, 2, 7], [0, 3, 6, 9]] : [[0, 1, 2, 6, 7], [0, 1, 4, 5, 8], [0, 2, 5, 7, 9.5]]), o = int(r, 12) * 20; for (const e of L) m.foes.push({ k: 'wave', y: 2.5 + (i + .5) * gap, A, F, a: a + (alike ? 0 : i * 1.3), w: i % 2 ? -w : w, T, d: Math.round(e * T / 12 + o) }); }
    for (let i = 0; i < [1, 1, 2, 2, 3, 3][g]; i++) m.figs.push([i % 2 ? 9 : 1, 11.5 - i * 3.5 - int(r, 3)]); return m;
  }
}, range_ = n => Array.from({ length: n }, (_, i) => i), FIRST = ['sweep', 'zigzag', 'stream', 'loops', 'train', 'beat', 'spin'], ALL = Object.keys(KINDS).filter(k => k !== 'calm'), THEN = ALL.filter(k => k !== 'dunes'); // FIRST = the rooms there were at first, THEN = the ones after that. Journeys from back then still need them
const NAMES = { sweep: 'The sweepers', zigzag: 'The zigzag', stream: 'Rush hour', loops: 'Cogs', train: 'The burr train', beat: 'Deep breaths', spin: 'Windmills', calm: 'A quiet morning', gates: 'The gates', cross: 'The crossroads', piano: 'Piano keys', squeeze: 'The big squeeze', round: 'The merry-go-round', whirls: 'Little whirls', snake: 'The caterpillar', dunes: 'The winding road' };
/* Half a room, five rows high from y on, for rooms with two kinds in them and a strip of grass in between. */
const HALVES = {
  sweep(m, r, g, y) { const n = [2, 2, 3, 3, 3, 4][g], T = [240, 240, 160, 160, 120, 160][g], way = int(r, 2); for (let i = 0; i < n; i++) m.foes.push(line(.5, y + (i + .5) * 5 / n, 9.5, y + (i + .5) * 5 / n, T, way ? i * T / n : i % 2 * T / 2)); },
  stream(m, r, g, y) { const free = g < 4 ? 1 + int(r, 3) : -1, T = [240, 240, 160, 160, 160, 160][g]; let w = r() < .5 ? 1 : -1; for (let i = 0; i < 5; i++) { if (i === free) continue; const L = pick(r, g < 2 ? [[0, 1, 6], [0, 4, 8]] : [[0, 1, 6, 7], [0, 1, 2, 7], [0, 3, 6, 9]]), o = int(r, 12) * 20; for (const e of L) m.foes.push({ k: 'flow', y: y + i + .5, w, T, d: Math.round(e * T / 12 + o) }); w = -w; } },
  gates(m, r, g, y) { const w = g < 2 ? 3 : 2, x = int(r, 11 - w), T = [240, 240, 160, 160, 120, 96][g]; block(m, 0, y + 2, x, 1); block(m, x + w, y + 2, 10 - w - x, 1); for (const [e, d] of g < 2 ? [[1, 0], [4, .5]] : [[.6, 0], [1.5, .5], [3.5, .25], [4.4, .75]]) m.foes.push(line(.6, y + e, 9.4, y + e, T, d * T)); },
  squeeze(m, r, g, y) { const n = g < 2 ? 2 : 3, T = [240, 240, 240, 160, 120, 96][g]; for (let i = 0; i < n; i++) { const c = 3.5 + int(r, 7) * .5, d = i * T / n, e = y + (i + .5) * 5 / n; for (let k = 0; k < Math.ceil(c); k++) m.foes.push(line(c - 4.6 - k * 1.05, e, c - .65 - k * 1.05, e, T, d)); for (let k = 0; k < Math.ceil(10 - c); k++) m.foes.push(line(c + 4.6 + k * 1.05, e, c + .65 + k * 1.05, e, T, d)); } },
  piano(m, r, g, y) { const n = [4, 5, 6, 7, 8, 9][g], T = [240, 160, 160, 120, 160, 120][g], way = int(r, 3); for (let i = 0; i < n; i++) { const x = .8 + i * 8.4 / (n - 1), d = way === 0 ? i % 2 * T / 2 : way === 1 ? i * T / n : i * T / 3; m.foes.push(line(x, y + .5, x, y + 4.5, T, d)); if (g > 3 && i % 2) m.foes.push(line(x, y + .5, x, y + 4.5, T, d + T / 2)); } },
  whirls(m, r, g, y) { const n = [1, 2, 2, 3, 3, 4][g], T = [240, 240, 160, 240, 160, 160][g]; [[2, 1.3], [5, 1.3], [8, 1.3], [3.5, 3.7], [6.5, 3.7]].forEach(([x, e], j) => { const a = r() * TAU; for (let i = 0; i < n; i++) m.foes.push({ k: 'spin', x, y: y + e, r: .85, a: a + i / n * TAU, w: j % 2 ? 1 : -1, T, d: 0 }); }); },
  loops(m, r, g, y) { const T = [240, 160, 240, 160, 160, 160][g], n = [1, 1, 2, 2, 3, 3][g]; for (let i = 0; i < 3; i++) { const x = 1 + i * 3, w = r() < .5 ? 1 : -1, d = int(r, 4) * T / 4; block(m, x, y + 1, 2, 2); for (let e = 0; e < n; e++) m.foes.push({ k: 'loop', x: x - .5, y: y + .5, X: x + 2.5, Y: y + 3.5, w, T, d: Math.round(d + e * T / (n === 3 ? 4 : n)) }); } },
  beat(m, r, g, y) { const T = [240, 240, 160, 160, 120, 160][g], n = [6, 6, 7, 7, 7, 8][g]; [2.6, 7.4].forEach((x, j) => { for (let i = 0; i < n; i++) m.foes.push({ k: 'beat', x, y: y + 2.5, r: .8, R: 1.95, a: i / n * TAU, w: 0, T, d: j * T / 2 }); m.figs.push([x, y + 2.5]); }); },
  spin(m, r, g, y) { const T = [480, 480, 240, 240, 240, 160][g], arms = [2, 3, 3, 4, 4, 4][g], w = r() < .5 ? 1 : -1; [2.6, 7.4].forEach((x, j) => { m.foes.push({ k: 'spin', x, y: y + 2.5, r: 0, a: 0, w: 1, T, d: 0 }); for (let i = 0; i < arms; i++) for (const e of [.75, 1.45, 2.1]) m.foes.push({ k: 'spin', x, y: y + 2.5, r: e, a: i / arms * TAU + j * .4, w: j ? -w : w, T, d: 0 }); }); },
  cross(m, r, g, y) { const n = [2, 3, 3, 4, 5, 6][g], T = [480, 480, 240, 240, 240, 240][g]; for (let i = 0; i < n; i++) { const d = i * T / n; m.foes.push(line(.6, y + .5, 9.4, y + 4.5, T, d), line(9.4, y + .5, .6, y + 4.5, T, d + T / n / 2)); } },
  dunes(m, r, g, y) { const T = [240, 240, 240, 160, 160, 160][g], F = 1 + int(r, 2), a = r() * TAU, w = r() < .5 ? 1 : -1; for (const [e, k] of [[1.35, w], [3.65, -w]]) { const o = int(r, 12) * 20; for (const v of pick(r, g < 2 ? [[0, 1, 6], [0, 4, 8]] : g < 4 ? [[0, 1, 6, 7], [0, 1, 2, 7]] : [[0, 1, 2, 6, 7], [0, 1, 4, 5, 8]])) m.foes.push({ k: 'wave', y: y + e, A: .8, F, a, w: k, T, d: Math.round(v * T / 12 + o) }); } }
}, HALF_ = Object.keys(HALVES), kinds_ = k => k.split('+'), label = k => kinds_(k).map((e, i) => i ? 'then ' + NAMES[e][0].toLowerCase() + NAMES[e].slice(1) : NAMES[e]).join(', ');
/** The same room seen in a mirror, from side to side or from top to bottom. */
function mirror(m, up) {
  const X = x => up ? x : W - x, Y = y => up ? H - y : y; m.wall = m.wall.map((_, i) => m.wall[up ? at(i % W, H - 1 - (i / W | 0)) : at(W - 1 - i % W, i / W | 0)]); m.figs = m.figs.map(([x, y]) => [X(x), Y(y)]);
  m.foes = m.foes.map(f => { const e = { ...f }; if (f.x !== undefined) e.x = X(f.x); if (f.y !== undefined) e.y = Y(f.y); if (f.k === 'line') { e.X = X(f.X); e.Y = Y(f.Y); } else if (f.k === 'loop') { if (up) { e.y = H - f.Y; e.Y = H - f.y; } else { e.x = W - f.X; e.X = W - f.x; } const a = f.X - f.x, b = f.Y - f.y; e.w = -f.w; e.d = Math.round(f.d + (up ? b : -a) / (2 * (a + b)) * f.T * f.w); } else if (f.k === 'spin' || f.k === 'beat') { e.a = up ? -f.a : Math.PI - f.a; e.w = -(f.w || 0); } else if (f.k === 'eight') { if (up) e.R = -f.R; else e.r = -f.r; } else if (up) { if (f.k === 'wave') e.A = -f.A; } else e.w = -f.w; return e; }); return m;
}
/** What makes this room different from the last one of its kind: seen in a mirror, figs in other places, and a rock here and there where no burr ever comes. */
function dress(m, q, g) {
  if (m.kind !== 'calm') { if (q() < .5) mirror(m, false); if (!m.mid && q() < .5) mirror(m, true); } const N = NX * NY, near_ = new Uint8Array(W * H), hot = new Uint16Array(N);
  for (let t = 0; t < LAP; t += 6) for (const f of m.foes) { const [x, y] = spot(f, t); for (const a of [-.32, .32]) for (const b of [-.32, .32]) { const i = Math.floor(x + a), j = Math.floor(y + b); if (i >= 0 && j >= 0 && i < W && j < H) near_[at(i, j)] = 1; } const i0 = Math.max(0, Math.ceil((x - 1.1) * 2)), j0 = Math.max(0, Math.ceil((y - 1.1) * 2)); for (let j = j0; j < NY && .5 + j * .5 < y + .6; j++) for (let i = i0; i < NX && .5 + i * .5 < x + .6; i++) if ((.5 + i * .5 - x) ** 2 + (.5 + j * .5 - y) ** 2 < .34) hot[j * NX + i]++; }
  const row = m.mid ? y => y !== 7 : () => true, free = i => near_[i] || m.wall[i] ? 0 : 1, rocks = m.kind === 'calm' ? 0 : int(q, 5); let C = shuffle(q, range_(W * H).filter(i => { const y = i / W | 0; return y > 1 && y < H - 2 && row(y) && free(i); }).filter(i => { const x = i % W, y = i / W | 0; return [-1, 0, 1].every(a => [-1, 0, 1].every(b => x + a < 0 || x + a >= W || m.wall[at(x + a, y + b)] !== WALL)); })); for (const i of C.slice(0, rocks)) m.wall[i] = WALL;
  const want = m.mid ? [2, 2, 2, 3, 3, 4][g] : Math.max(1, Math.min(4, m.figs.length + (q() < .25 ? 1 : 0) - (q() < .15 ? 1 : 0))), keep = m.mid ? m.figs.filter(() => q() < .5) : m.figs.filter(([x, y]) => fits(m, x, y) && q() < .45); m.figs = shuffle(q, keep).slice(0, want);
  for (const i of shuffle(q, range_(N))) { if (m.figs.length >= want) break; const x = .5 + (i % NX) * .5, y = .5 + (i / NX | 0) * .5; if (y < 2.5 || y > 12.5 || m.mid && y > 6.5 && y < 8.5 || !fits(m, x, y) || hot[i] > 48 || Math.abs(x - 5) < 1.5 && q() < .7 || m.figs.some(([a, b]) => Math.hypot(a - x, b - y) < 2.6)) continue; if (m.mid && m.figs.length === want - 1 && !m.figs.some(e => e[1] > 7 !== y > 7)) continue; m.figs.push([x, y]); }
  return m;
}

/* ---------- Checking that a room can be done ---------- */
/* Squares half a unit apart, and moments six ticks apart: in one moment you run half a unit, or stand still. */
const NX = 19, NY = 29, LAPS = LAP / 6, px = i => .5 + (i % NX) * .5, py = i => .5 + (i / NX | 0) * .5;
/** Where it's safe to be. bad[moment][square] when a burr, made `room` bigger, gets there around that moment. */
function chart(m, room) {
  const bad = new Uint8Array(LAPS * NX * NY), R = ME + BURR + room, wall = new Uint8Array(NX * NY); for (let i = 0; i < NX * NY; i++) wall[i] = fits(m, px(i), py(i)) ? 0 : 1;
  for (let k = 0; k < LAPS; k++) for (const f of m.foes) for (const e of [-2, 0, 2]) { const [x, y] = spot(f, k * 6 + e + LAP), i0 = Math.max(0, Math.ceil((x - R - .5) * 2)), i1 = Math.min(NX - 1, Math.floor((x + R - .5) * 2)), j0 = Math.max(0, Math.ceil((y - R - .5) * 2)), j1 = Math.min(NY - 1, Math.floor((y + R - .5) * 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = .5 + i * .5 - x, b = .5 + j * .5 - y; if (a * a + b * b < R * R) bad[k * NX * NY + j * NX + i] = 1; } }
  return { bad, wall };
}
/** How many moments the quickest run takes with burrs that much bigger, or 0 if there's no way. */
function route(m, room) {
  const N = NX * NY, F = m.figs.length, full = (1 << F) - 1, { bad, wall } = chart(m, room), fig = new Uint8Array(N), dir = [0, 1, -1, NX, -NX]; for (let i = 0; i < N; i++) m.figs.forEach(([x, y], k) => { if ((px(i) - x) ** 2 + (py(i) - y) ** 2 < .3) fig[i] |= 1 << k; });
  const seen = new Uint8Array(N * LAPS << F), at0 = (H - 1.5) * 2 * NX + 9; let edge = []; for (let k = 0; k < LAPS; k++) { const id = (k * N + at0) << F; seen[id] = 1; edge.push(id); }
  for (let n = 1; edge.length && n < 900; n++) { const next = []; for (const id of edge) { const mask = id & full, e = id >> F, k = e / N | 0, i = e % N, K = (k + 1) % LAPS, x = i % NX; for (const d of dir) { if (d === 1 && x === NX - 1 || d === -1 && x === 0) continue; const j = i + d; if (j < 0 || j >= N || wall[j] || bad[K * N + j] || d && bad[K * N + i] && bad[k * N + j]) continue; const M = mask | fig[j], to = (K * N + j) << F | M; if (seen[to]) continue; if (M === full && j < NX * 3) return n; seen[to] = 1; next.push(to); } } edge = next; }
  return 0;
}
/* q = how hard each room is, room = how much bigger the burrs could be and it could still be done, most = how many bumps you can take */
const LV = {
  trek: { name: 'The Four Deserts', info: '32 journeys, a little harder each time', stages: 32 },
  easy: { name: 'Easy', info: '4 gentle rooms', keep: true, q: [0, 0, 0, 1], room: .16, old: [0, 0, 1] },
  medium: { name: 'Medium', info: '5 rooms', keep: true, q: [1, 1, 1, 2, 2], room: .14, old: [1, 1, 2, 2] },
  hard: { name: 'Hard', info: '6 rooms, quicker burrs', q: [2, 2, 2, 3, 3, 3], room: .1, old: [2, 2, 3, 3, 3] },
  expert: { name: 'Expert', info: '8 rooms, no time to think', q: [3, 3, 4, 4, 4, 4, 4, 4], room: .08 },
  master: { name: 'Master', info: '10 rooms, barely possible', q: [4, 4, 4, 5, 5, 5, 5, 5, 5, 5], room: .05 },
  endless: { name: 'Endless', info: 'Harder and harder, 5 hearts', most: 5, endless: true },
  h1: { name: 'Medium', info: '5 rooms, 5 hearts', head: 'A set number of hearts', keep: true, q: [1, 1, 1, 2, 2], room: .14, most: 5 },
  h2: { name: 'Hard', info: '6 rooms, 5 hearts', q: [2, 2, 2, 3, 3, 3], room: .1, most: 5 },
  h3: { name: 'Expert', info: '7 rooms, 4 hearts', q: [3, 3, 4, 4, 4, 4, 4], room: .08, most: 4 }
};
/* A room is kept as [kind, number, how hard, 1 when it's dressed up differently every time, the fewest moments it takes], and built again when it's needed. Two kinds with a + are half a room each, the lower one first. */
function raw([k, n, g, v]) { const r = rng(n), q = v ? rng(n + 77777) : null; if (!v) return KINDS[k](r, g); let m; if (k.includes('+')) { m = blank(); m.mid = true; const [a, b] = kinds_(k); HALVES[a](m, r, g, 8); HALVES[b](m, r, g, 2); } else m = KINDS[k](r, g, q); m.kind = k; return dress(m, q, g); }
const built = new Map(), build = e => { const id = e.slice(0, 4).join('|'); let m = built.get(id); if (!m) { if (built.size > 40) built.clear(); m = raw(e); m.kind = e[0]; built.set(id, m); } return m; };
/** A room of one of those kinds that can be done with that much to spare. v = the kind that's different every time. */
function find(r, kinds, g, spare, v) { for (const e of tries(r, kinds, g, spare, v)) if (e) return e; }
function* tries(r, kinds, g, spare, v) { for (let i = 0; i < 80; i++) { const e = [kinds[i % kinds.length], int(r, 1e6), g]; if (v) e.push(1); const n = route(raw(e), spare); if (n) { if (v) e.push(n); return yield e; } yield null; } yield v ? ['sweep', 1, 0, 1, 32] : ['sweep', 1, 0]; }
/* The Four Deserts: which kinds of rooms are new in each, on top of the ones before. */
const LANDS = ['Buttermilk Dunes', 'Red Rock Flats', 'The Salt Pan', 'Moonlit Sands'], NEWS = [['sweep', 'stream', 'gates', 'loops', 'beat'], ['zigzag', 'spin', 'piano', 'squeeze'], ['whirls', 'snake', 'cross', 'train'], ['round', 'dunes']], SPARE = [.16, .14, .11, .1, .08, .05];
const mixes = (r, n) => range_(n).map(() => shuffle(r, HALF_.slice()).slice(0, 2).join('+'));
/** The rooms of a journey, before they're looked for: [the kinds it can be, how hard, how much to spare]. */
function plan(r, lv, num) {
  if (lv === 'trek') { const c = Math.min(3, (num - 1) >> 3), k = (num - 1) & 7, n = [3, 3, 3, 4, 4, 4, 5, 5][k], g = j => near(Math.round([0, 1.2, 2.3, 3.4][c] + k * .16 + j / (n - 1) * .9 - .25), 0, 5), now = shuffle(r, NEWS[c].slice()), old = shuffle(r, NEWS.slice(0, c).flat()), L = []; for (let j = 0; j < n; j++) { const from = j % 2 && old.length || !now.length ? old.length ? old : NEWS[c] : now, e = from.shift(); L.push([[e, ...from], g(j), SPARE[g(j)]]); } if (c === 3 || c && k % 2) L[int(r, n)][0] = mixes(r, 40); if (num === 1) L[0] = null; return L; }
  const v = LV[lv], K = shuffle(r, ALL.slice()), L = v.q.map((g, i) => [[K[i % K.length], ...K.slice(i + 1)], g, v.room]); if (lv === 'easy') { if (num < 3) L[0] = null; else if (r() < .4) L[1 + int(r, L.length - 1)][0] = mixes(r, 40); } else { L[int(r, L.length)][0] = mixes(r, 40); if (L.length > 6) L[int(r, L.length)][0] = mixes(r, 40); } return L;
}
async function make(r, lv, breathe, num) { const v = LV[lv], was = num >= 1e6 && num < 1020850 && v.old; if (v.endless) return { endless: true, most: v.most, seed: int(r, 1e6), all: 2 }; const rooms = [], keep = v.keep || lv === 'trek' && num < 17;
  if (was) { const L = shuffle(r, FIRST.slice()); for (const g of was) { await breathe(); const e = find(r, L, g, v.room); L.splice(L.indexOf(e[0]), 1); rooms.push(e); } return { rooms, most: v.most }; } // the daily trials until February 2027 stay what they were
  for (const L of plan(r, lv, num)) { if (!L) { rooms.push(['calm', num, 0, 1, 32]); continue; } for (const e of tries(r, L[0], L[1], L[2], 1)) { await breathe(); if (e) { rooms.push(e); break; } } } const p = { rooms, most: v.most }; if (keep) p.keep = 1; if (lv === 'trek') p.land = Math.min(3, (num - 1) >> 3); return p; }
/** Room i. Endless rooms are found when you get there. */
const plans = new Map(), roomOf = (p, i) => { if (!p.endless) return build(p.rooms[Math.min(i, p.rooms.length - 1)]); const id = p.seed + '|' + i; let e = plans.get(id); if (!e) { const r = rng(p.seed + i * 7919), all = p.all === 2 ? ALL : p.all ? THEN : FIRST, k = shuffle(rng(p.seed + (i / all.length | 0)), all.slice())[i % all.length], g = Math.min(5, i < 2 ? 0 : i < 5 ? 1 : i < 9 ? 2 : i < 14 ? 3 : i < 20 ? 4 : 5); const kinds = p.all === 2 && i > 3 && i % 4 === 1 ? mixes(r, 40) : [k]; plans.set(id, e = find(r, kinds, g, .16 - g * .02, p.all === 2)); } return build(e); };

/* ---------- Playing ---------- */
const start = () => ({ t: 0, i: 0, x: 5, y: H - 1.2, face: -Math.PI / 2, got: [], n: 0, out: 0, done: 0, back: 0, fx: [] });
const won = (p, s) => p.endless ? s.n >= p.most + s.back : s.i >= p.rooms.length, lost = (p, s) => !p.endless && p.most > 0 && s.n >= p.most && `That was your last heart. You made it to room ${s.i + 1} of ${p.rooms.length}.`;
/* The time to beat in a room, in seconds: longer than the quickest run there is, by a lot in the easy ones. */
const target = e => e && e[4] ? Math.ceil(e[4] / 10 * [2.4, 2.1, 1.9, 1.75, 1.65, 1.6][e[2]] + 2) : 0, goal = p => p.rooms ? p.rooms.reduce((a, e) => a + target(e), 0) : 0, mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const rated = (p, s) => { const T = goal(p), t = (s.sum || 0) / 60; return s.n <= (s.back || 0) || T && t <= T ? 3 : s.n < 4 || T && t <= T * 1.5 ? 2 : 1; };
const hearts = (p, s) => Math.max(0, p.most + s.back - s.n), fx = (s, k, x, y) => s.fx.push({ k, x, y, a: 0 });
/** One step, with help around corners: if you just miss a gap, you slide into it. */
function run(m, s, ax, ay) {
  const slip = (dx, dy) => { for (const e of [.12, .24, .36, .45]) for (const w of [1, -1]) if (fits(m, s.x + (dy ? e * w : dx), s.y + (dx ? e * w : dy))) { const v = Math.min(e, RUN * .8) * w; if (dx) { if (fits(m, s.x, s.y + v)) s.y += v; } else if (fits(m, s.x + v, s.y)) s.x += v; return; } };
  const X = near(s.x + ax, HALF, W - HALF), Y = near(s.y + ay, HALF, H - HALF); if (ax) { if (fits(m, X, s.y)) s.x = X; else { const e = ax > 0 ? Math.floor(s.x + HALF - 1e-6) + 1 - HALF : Math.floor(s.x - HALF + 1e-6) + HALF; if (fits(m, e, s.y) && Math.abs(e - s.x) <= RUN) s.x = e; if (Math.abs(ay) < RUN * .25) slip(Math.sign(ax) * .1, 0); } }
  if (ay) { if (fits(m, s.x, Y)) s.y = Y; else { const e = ay > 0 ? Math.floor(s.y + HALF - 1e-6) + 1 - HALF : Math.floor(s.y - HALF + 1e-6) + HALF; if (fits(m, s.x, e) && Math.abs(e - s.y) <= RUN) s.y = e; if (Math.abs(ax) < RUN * .25) slip(0, Math.sign(ay) * .1); } }
}
const struck = (m, t, x, y) => { const q = (ME + BURR) ** 2; return !safe(y, m) && m.foes.some(f => { const [a, b] = spot(f, t); return (a - x) ** 2 + (b - y) ** 2 < q; }); };
/** One sixtieth of a second. hand = { ax, ay } says which way you're running, from -1 to 1. */
function tick(p, s, hand) {
  s.t++; if (s.fx.length) s.fx = s.fx.filter(e => ++e.a < 40); const m = roomOf(p, s.i);
  if (s.done) { if (++s.done > HOME) { s.i++; s.done = 0; s.late = 0; if (p.endless && s.i % 3 === 0 && s.back < s.n) s.back++; if (p.endless || s.i < p.rooms.length) { s.got = []; s.x = 5; s.y = H - 1.2; s.face = -Math.PI / 2; s.t = 0; } } return; }
  s.sum = (s.sum || 0) + 1; if (s.out) { if (!--s.out) { s.x = 5; s.y = H - 1.2; s.face = -Math.PI / 2; if (!p.keep) s.got = []; } return; }
  const { ax, ay } = hand, v = Math.hypot(ax, ay); if (v > .05) { const k = Math.min(1, v) / v * RUN; run(m, s, ax * k, ay * k); const a = Math.atan2(ay, ax); let d = ((a - s.face) % TAU + TAU * 1.5) % TAU - Math.PI; s.face += d * .3; }
  m.figs.forEach(([x, y], i) => { if (!s.got.includes(i) && (x - s.x) ** 2 + (y - s.y) ** 2 < .42) { s.got.push(i); fx(s, 'fig', x, y); if (s.got.length === m.figs.length) fx(s, 'open', 5, 1); } });
  if (struck(m, s.t, s.x, s.y)) { s.n++; s.out = BUMP; fx(s, 'ow', s.x, s.y); return; }
  if (s.got.length === m.figs.length && s.y < 1.75) { const T = p.rooms ? target(p.rooms[s.i]) : 0; s.done = 1; if (T) { s.took = s.t / 60; if (s.took <= T) s.quick = (s.quick || 0) + 1; else s.late = 1; } fx(s, 'home', 5, 1); }
}

/* ---------- Looks ---------- */
const { sketch, layer, stamp, caption, oval, live } = ZOG;
const thorns = (n, a, b) => { let d = ''; for (let i = 0; i < n * 2; i++) { const u = i / n * Math.PI, q = i % 2 ? b : a; d += (i ? 'L' : 'M') + (Math.cos(u) * q).toFixed(3) + ' ' + (Math.sin(u) * q).toFixed(3); } return d + 'z'; };
const THORN = [['#2b1c4f', thorns(11, .43, .27)], ['#4b3488', oval(0, 0, .29)], ['#6a4fb3', oval(-.04, -.05, .21)], ['#8b70d2', oval(-.09, -.11, .08, .06)]], GRUMP = [['#ffffff', oval(-.09, -.01, .075, .085) + oval(.1, -.01, .075, .085)], ['#1a1033', oval(-.075, .015, .037, .045) + oval(.085, .015, .037, .045) + 'M-.2-.15L-.02-.07 -.03-.03-.2-.1zM.21-.15L.03-.07 .04-.03.21-.1z']];
const FEET = [0, 1].map(k => [['#d99a7c', oval(k ? .28 : .2, -.31, .09, .07) + oval(k ? -.24 : -.32, -.29, .09, .07) + oval(k ? .2 : .28, .31, .09, .07) + oval(k ? -.32 : -.24, .29, .09, .07)]]);
const DILLO = [['#a9694c', 'M-.36-.07Q-.62-.05-.8.03-.6.1-.36.07z'], ['#5f3422', oval(-.03, 0, .43, .36)], ['#5f3422', oval(.42, 0, .2, .18) + 'M.5-.1L.79-.05V.05L.5.1z'], ['#f0b99c', oval(.42, 0, .165, .145) + 'M.5-.075L.75-.025V.025L.5.075z'], ['#f59a9a', oval(.33, -.18, .1, .065) + oval(.33, .18, .1, .065)], ['#c07a58', oval(-.03, 0, .385, .315)], ['#e3a784', 'M-.2-.28Q-.1 0-.2.28L-.12.3Q-.02 0-.12-.3zM-.03-.31Q.07 0-.03.31L.05.31Q.15 0 .05-.31zM.13-.28Q.23 0 .13.28L.2.25Q.29 0 .2-.25z'], ['#d9946f', oval(-.13, -.1, .1, .05)], ['#23120b', oval(.5, -.075, .032) + oval(.5, .075, .032) + oval(.755, 0, .035, .03)]];
const BALL = [['#5f3422', oval(0, 0, .4)], ['#c07a58', oval(0, 0, .355)], ['#e3a784', 'M-.2-.28Q-.1 0-.2.28L-.12.33Q-.02 0-.12-.33zM-.03-.35Q.07 0-.03.35L.05.35Q.15 0 .05-.35zM.13-.32Q.23 0 .13.32L.2.28Q.29 0 .2-.28z']];
const FIG = [['#2f6b1f', 'M0-.22Q.33-.1.3.13T0 .37-.3.13 0-.22z' + 'M-.05-.38H.05V-.16H-.05z'], ['#8fd14a', 'M0-.17Q.27-.07.25.13T0 .32-.25.13 0-.17z'], ['#c6f083', oval(-.09, .06, .06, .1)], ['#3f8f2b', 'M.02-.27Q.12-.44.32-.38 .22-.22.02-.27z']];
const HEART = [['#e0315a', 'M0 .42L-.4 0A.22.22 0 0 1 0-.24 .22.22 0 0 1 .4 0z']];
/* Each desert has its own colors: sand twice, grass twice, blades, specks twice, and rock (side, top, top). */
const LOOKS = [['#f9e2b4', '#f3d59b', '#9ad97a', '#8ccf6b', '#64ab48', '#e6c07f', '#d8ad68', '#93482a', '#c9693f', '#d27749'], ['#f3b48a', '#eaa577', '#b9cf6a', '#aac25b', '#7d9636', '#d98d5c', '#c67a4b', '#7a2f2a', '#b34a3a', '#bf5744'], ['#f4f1ea', '#e6e3dc', '#a6dccb', '#95d0be', '#5fa890', '#cfcac0', '#d9b7a8', '#5c6b7a', '#8797a8', '#94a4b5'], ['#a9b4e0', '#9ba7d6', '#7cc4a2', '#6cb593', '#468a6b', '#8791c4', '#c3cbee', '#3b3a6b', '#5d5c9c', '#6867a8']];
const box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
function view(G) {
  const { p } = G, wide = G.tall && G.tall < 1, BW = wide ? H : W, BH = (wide ? W : H) + 1, TOP = 1; let clock = 0, said = '', stick = null, seen = null, begun = false, rest = null, low = false; const held = {}, thumbs = !ZOG.mouse(), stale = {}, hand = { ax: 0, ay: 0 };
  const X = (x, y) => wide ? H - y : x, Y = (x, y) => TOP + (wide ? x : y); // sideways, you run from left to right
  const ground = layer(BW, BH, c => {
    const [S1, S2, L1, L2, BL, P1, P2, R1, R2, R3] = LOOKS[p.land || 0], m = roomOf(p, G.s.i), cell = (x, y) => [X(x, y) - (wide ? 1 : 0), Y(x, y)]; box(c, '#4a2413', 0, 0, BW, BH); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [a, b] = cell(x, y), lawn = y < 2 || y >= H - 2 || m.mid && y === 7, odd = x + y & 1; box(c, lawn ? odd ? L2 : L1 : odd ? S2 : S1, a, b, 1.02, 1.02); }
    const r = rng(G.s.i * 31 + 7); for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, lawn = safe(y, m), a = X(x, y), b = Y(x, y); if (lawn) { c.strokeStyle = BL; c.lineWidth = .05; c.beginPath(); c.moveTo(a - .1, b); c.lineTo(a - .06, b - .14); c.moveTo(a, b); c.lineTo(a, b - .18); c.moveTo(a + .1, b); c.lineTo(a + .06, b - .14); c.stroke(); } else { c.fillStyle = i % 3 ? P1 : P2; c.beginPath(); c.ellipse(a, b, .07 + r() * .05, .05, 0, 0, 7); c.fill(); } }
    m.wall.forEach((w, i) => { if (w) { const [a, b] = cell(i % W, i / W | 0); box(c, 'rgba(90,45,20,.28)', a + .06, b + .1, 1, 1.05, .1); } }); m.wall.forEach((w, i) => { if (w) { const [a, b] = cell(i % W, i / W | 0); box(c, R1, a - .01, b + .1, 1.02, .92, .06); } }); m.wall.forEach((w, i) => { if (w) { const x = i % W, y = i / W | 0, [a, b] = cell(x, y); box(c, (x * 7 + y * 3) % 4 ? R2 : R3, a - .01, b - .06, 1.02, 1.02, .06); c.strokeStyle = 'rgba(60,25,20,.3)'; c.lineWidth = .04; c.beginPath(); c.moveTo(a + .2, b + .3 + (x % 3) * .12); c.lineTo(a + .55, b + .3 + (x % 3) * .12); c.stroke(); } });
  });
  const burrow = (c, s, m) => { const open = s.got.length === m.figs.length, a = X(5, .95), b = Y(5, .95), f = s.fx.find(e => e.k === 'open'), z = f ? 1 + Math.sin(f.a / 40 * Math.PI) * .12 : 1; c.save(); c.translate(a, b); c.scale(z, z); c.fillStyle = '#7a4a2a'; c.beginPath(); c.ellipse(0, .05, .95, .74, 0, 0, 7); c.fill(); c.fillStyle = '#9c6238'; c.beginPath(); c.ellipse(0, -.02, .88, .66, 0, 0, 7); c.fill(); c.fillStyle = open ? '#2a140a' : '#5f3422'; c.beginPath(); c.ellipse(0, .02, .62, .46, 0, 0, 7); c.fill(); if (open) { c.strokeStyle = `rgba(255,232,120,${.65 + Math.sin(s.t * .12) * .3})`; c.lineWidth = .1; c.beginPath(); c.ellipse(0, .02, .7, .54, 0, 0, 7); c.stroke(); } else { stamp(c, FIG, -.17, .02, .7); caption(c, String(m.figs.length - s.got.length), .24, .03, .55, '#fff', '#3a1d0e'); } c.restore(); };
  const paint = sketch(G, BW, BH, c => {
    const s = G.s, i = Math.min(s.i, p.endless ? 1e9 : p.rooms.length - 1), m = roomOf(p, i); ground(c, i + '|' + p.seed); burrow(c, s, m);
    m.figs.forEach(([x, y], k) => { if (s.got.includes(k)) return; const a = X(x, y), b = Y(x, y), z = 1 + Math.sin(s.t * .08 + k * 2) * .06; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(a, b, .43, 0, 7); c.fill(); stamp(c, FIG, a, b, .92 * z); });
    const me = () => { let x = s.x, y = s.y, z = 1; if (s.done) { const u = Math.min(1, s.done / 34); x += (5 - x) * u; y += (1 - y) * u; z = 1 - Math.max(0, u - .5) * 1.7; } if (z <= .16) return; if (s.out) { const u = 1 - s.out / BUMP, e = Math.max(0, u - .3) / .7, w = e * e * (3 - 2 * e); x += (5 - x) * w; y += (H - 1.2 - y) * w; stamp(c, BALL, X(x, y), Y(x, y) - Math.sin(u * Math.PI) * .5, 1, false, u * 14); return; } const a = X(x, y), b = Y(x, y), on = Math.hypot(hand.ax, hand.ay) > .05 || s.done, f = s.face + (wide ? Math.PI / 2 : 0); c.fillStyle = 'rgba(70,35,15,.22)'; c.beginPath(); c.ellipse(a + .04, b + .1, .4 * z, .34 * z, 0, 0, 7); c.fill(); stamp(c, FEET[on ? Math.floor(s.t / 5) % 2 : 0], a, b, z, false, f); stamp(c, DILLO, a, b, z * .98, false, f); };
    if (!s.out) me(); const moving = m.foes; for (const f of moving) { const [x, y] = spot(f, s.t), a = X(x, y), b = Y(x, y); if (a < -.5 || a > BW + .5 || b < TOP - .5 || b > BH + .5) continue; stamp(c, THORN, a, b, 1, false, s.t * .05 * (f.w < 0 ? -1 : 1) + f.d); stamp(c, GRUMP, a, b, 1); } if (s.out) me();
    for (const f of s.fx) { const u = f.a / 40, a = X(f.x, f.y), b = Y(f.x, f.y); if (f.k === 'fig') { for (let n = 0; n < 7; n++) ZOG.dot(c, n % 2 ? '#8fd14a' : '#fff6c8', a + Math.cos(n * .9) * u * .9, b + Math.sin(n * .9) * u * .9, .09 * (1 - u)); } else if (f.k === 'ow') { c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = .1; c.beginPath(); for (let n = 0; n < 8; n++) { const v = n * Math.PI / 4; c.moveTo(a + Math.cos(v) * (.3 + u * .3), b + Math.sin(v) * (.3 + u * .3)); c.lineTo(a + Math.cos(v) * (.5 + u * .7), b + Math.sin(v) * (.5 + u * .7)); } c.stroke(); caption(c, ['Ouch!', 'Prickly!', 'Oof!', 'Yikes!'][s.n % 4], near(a, 1.2, BW - 1.2), near(b - .7 - u * .4, 1.6, BH), .6, '#fff'); c.globalAlpha = 1; } else if (f.k === 'home') { c.globalAlpha = 1 - u; { const T = p.rooms ? target(p.rooms[Math.min(s.i, p.rooms.length - 1)]) : 0, t = T && s.took ? `Home in ${s.took.toFixed(1)}!` : 'Home!'; caption(c, t, near(a, 1.2 + (t.length > 5 ? 1.3 : 0), BW - 1.2 - (t.length > 5 ? 1.3 : 0)), b + 1.3, .7, T && !s.late ? '#ffe45c' : '#fff'); } c.globalAlpha = 1; } }
    // the strip at the top: which room it is, and your hearts or bumps
    box(c, '#4a2413', 0, 0, BW, TOP); if (p.endless) caption(c, `Room ${s.i + 1}`, .3, .5, .55, '#ffe6bd', null, 'left'); else p.rooms.forEach((_, n) => ZOG.dot(c, n < s.i ? '#8fd14a' : n === i ? '#ffd23f' : '#7d4a2c', .5 + n * .46, .5, n === i ? .17 : .13)); { const T = p.rooms ? target(p.rooms[i]) : 0, t = Math.floor((s.done ? s.took || 0 : s.t / 60)); if (T) caption(c, `${t} / ${T} s`, .5 + p.rooms.length * .46 + .1, .5, .5, s.t / 60 <= T ? '#ffe45c' : '#c9a07c', null, 'left'); } if (p.most) { const n = hearts(p, s); for (let k = 0; k < p.most; k++) { c.globalAlpha = k < n ? 1 : .22; stamp(c, HEART, BW - .5 - k * .62, .48, .62); } c.globalAlpha = 1; } else caption(c, many(s.n, 'bump'), BW - .3 - ZOG.girth(many(s.n, 'bump')) * .52, .5, .52, '#ffe6bd', null, 'left');
    if (go.going && s.t < 80 && !s.out) { c.globalAlpha = Math.min(1, (80 - s.t) / 25); const t = label(m.kind), z = +ZOG.fitted(t, BW - 1, .95); caption(c, t, BW / 2, BH / 2 + .5, z, '#fff', '#4a2413'); c.globalAlpha = 1; }
    if (stick && go.going && !low) { c.globalAlpha = .5; c.strokeStyle = '#fff'; c.lineWidth = .07; c.beginPath(); c.arc(stick.x, stick.y, .75, 0, 7); c.stroke(); c.globalAlpha = .7; ZOG.dot(c, '#fff', stick.fx, stick.fy, .24); c.globalAlpha = 1; }
    if (!go.going && !G.won && !(p.most && hearts(p, s) <= 0)) { const y = BH / 2 - .6; c.fillStyle = 'rgba(74,36,19,.9)'; c.fillRect(0, y, BW, 2.3); caption(c, begun ? 'Paused' : label(m.kind), BW / 2, y + .75, Math.min(.85, +ZOG.fitted(begun ? 'Paused' : label(m.kind), BW - .8, .85)), '#fff', null); const how = begun ? thumbs ? 'Touch the stick to go on' : 'Click, or press an arrow key' : thumbs ? 'Push the stick and hold to run' : 'Hold the arrow keys to run'; caption(c, how, BW / 2, y + 1.65, Math.min(.6, +ZOG.fitted(how, BW - .6, .6)), '#ffe6bd', null); }
    lean();
  });
  /* The stick under the board, so a thumb never covers a burr. It sits wherever you put your thumb down. PX = how many pixels count as one square of the board. */
  const PX = 38; let ring = null, knob = null, shown = '', grip = null;
  const lean = () => { if (!ring) return; const r = ring.parentNode, at = low && (stick || rest && { x: rest[0], y: rest[1], fx: rest[0], fy: rest[1] }), mx = r.clientWidth / 2, my = +r.dataset.y, q = at ? [at.x * PX - mx, at.y * PX - my, (at.fx - at.x) * PX, (at.fy - at.y) * PX].map(Math.round) : [0, 0, 0, 0]; if (q.join() === shown) return; shown = q.join(); ring.style.transform = `translate(${q[0]}px,${q[1]}px)`; knob.style.transform = `translate(${q[2]}px,${q[3]}px)`; };
  const steer = (vx, vy) => { if (wide) { hand.ay = -vx; hand.ax = vy; } else { hand.ax = vx; hand.ay = vy; } }, keys = () => steer((held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0)), still = () => { /* a key or a thumb that's still down after a bump doesn't send you straight back in */ for (const k in held) { stale[k] = true; delete held[k]; } if (stick) rest = [stick.fx, stick.fy]; stick = null; hand.ax = hand.ay = 0; }, halt = () => { stick = rest = null; for (const k in held) delete held[k]; hand.ax = hand.ay = 0; };
  function step(dt) {
    clock += dt; if (G.s !== seen) { if (seen) halt(); seen = G.s; } while (clock > 1 / 60) { clock -= 1 / 60; go.mark(); const s = G.s, i = s.i, n = s.n; tick(p, s, hand); if (s.n > n || s.i !== i) still(); if (p.endless && G.rec && s.i !== i) G.rec.peak = Math.max(G.rec.peak || 0, s.i + 1); if (won(p, s) || lost(p, s)) { halt(); if (p.endless && G.rec) G.rec.peak = Math.max(G.rec.peak || 0, s.i + 1); if (!p.endless && !p.most && G.rec) { const L = G.rec.top = G.rec.top || {}; L[G.lv] = Math.min(L[G.lv] ?? 1e9, s.n); } paint(); return G.check(); } }
    const s = G.s, t = [s.i, s.n, s.got.length, s.done > 0, s.out > 0, s.t > 0].join(); if (t !== said) { said = t; G.live(); } go.show(paint, clock);
  }
  const go = live(G, step, () => { halt(); paint(); }, s => [[s, 't', 'x', 'y', 'face', 'out', { tag: s.i }], ...s.fx.map(f => [f, 'a'])]), begin = () => { if (go.begin()) begun = true; }, cv = G.el.firstChild; begun = G.s.t > 0;
  if (thumbs && !G.won) {
    G.pad.innerHTML = '<div class="stick" aria-hidden="true"><i><b></b></i></div>'; const zone = G.pad.firstChild; ring = zone.firstChild; knob = ring.firstChild; const c = ring.getBoundingClientRect(), z = zone.getBoundingClientRect(); zone.dataset.y = c.top + c.height / 2 - z.top;
    const to = (e, first) => { const b = zone.getBoundingClientRect(), x = (e.clientX - b.left) / PX, y = (e.clientY - b.top) / PX; if (first) grip = { id: e.pointerId, x, y }; low = true; api.drag(x, y, grip.x, grip.y, first); lean(); };
    zone.onpointerdown = e => { if (e.button || G.won || grip) return; e.preventDefault(); try { zone.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } zone.classList.add('on'); to(e, true); };
    zone.onpointermove = e => { if (grip && e.pointerId === grip.id && !G.won) to(e); }; zone.oncontextmenu = e => e.preventDefault();
    zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = e => { if (!grip || e.pointerId !== grip.id) return; grip = null; zone.classList.remove('on'); api.drop(); low = false; lean(); };
  }
  const up = e => { if (!G.el.contains(cv)) return removeEventListener('keyup', up); delete stale[e.key]; if (held[e.key]) { delete held[e.key]; keys(); } }; addEventListener('keyup', up);
  const api = {
    w: BW, h: BH, step, draw() { if (G.won && ring) { G.pad.innerHTML = ''; ring = knob = grip = null; } paint(); }, tap() { begin(); },
    drag(x, y, x0, y0, first) { // a joystick that appears under your thumb, and comes along if you go too far. It works on the board too
      if (first && !grip) low = false; begin(); if (first) rest = null; if (rest) { if (G.s.out) rest = [x, y]; if (Math.hypot(x - rest[0], y - rest[1]) < .45) return true; stick = { x: rest[0], y: rest[1] }; rest = null; } if (first || !stick) stick = { x: x0, y: y0 }; stick.fx = x; stick.fy = y; let vx = x - stick.x, vy = y - stick.y, d = Math.hypot(vx, vy); if (d > .75) { stick.x = x - vx / d * .75; stick.y = y - vy / d * .75; } if (d < .12) { steer(0, 0); return true; } const k = Math.min(1, d / .42) / d; vx *= k; vy *= k; if (Math.abs(vx) < Math.abs(vy) * .27) vx = 0; else if (Math.abs(vy) < Math.abs(vx) * .27) vy = 0; steer(vx, vy); return true;
    },
    drop() { stick = rest = null; hand.ax = hand.ay = 0; }, key(k) { if (!/^Arrow/.test(k)) return false; begin(); if (stale[k]) return true; held[k] = true; keys(); return true; }
  }; return api;
}
ZOG.add({
  id: 'armadodge', name: 'Armadodge', kind: 'Dodge and dash', arcade: true, noTime: true, room: true, unit: 'journey', tags: ['Limited'],
  goal: 'A baby armadillo wants to go home. Run past the burrs, pick up every fig, and get to the burrow without being pricked.',
  theme: { bg: '#fbe6bf', rise: '#f3d59b', line: '#d3a262', text: '#42200f', dim: '#754323', hot: '#a5361a', ink: '#ffffff' },
  art: '<rect width="120" height="90" fill="#f9e2b4"/><path d="M0 0h20v20H0zM40 0h20v20H40zM80 0h20v20H80zM20 20h20v20H20zM60 20h20v20H60zM100 20h20v20h-20zM0 40h20v20H0zM40 40h20v20H40zM80 40h20v20H80zM20 60h20v20H20zM60 60h20v20H60zM100 60h20v20h-20zM0 80h20v10H0zM40 80h20v10H40zM80 80h20v10H80z" fill="#f3d59b"/><path d="M96 0h24v90H96z" fill="#9ad97a"/><ellipse cx="108" cy="45" rx="13" ry="16" fill="#9c6238"/><ellipse cx="108" cy="46" rx="8" ry="11" fill="#2a140a"/><g transform="translate(30 47) scale(37)"><path d="M-.36-.07Q-.62-.05-.8.03-.6.1-.36.07z" fill="#a9694c"/><path d="' + FEET[0][0][1] + '" fill="#d99a7c"/>' + ZOG.svg(DILLO.slice(1)) + '</g>' + [[62, 16, 0], [70, 71, .3], [86, 42, .6]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) scale(${27})"><g transform="rotate(${a * 57})">${ZOG.svg(THORN)}</g>${ZOG.svg(GRUMP)}</g>`).join('') + '<g transform="translate(60 45) scale(19)">' + ZOG.svg(FIG) + '</g><path d="M50 8q-8 1-12 8M58 78q-8-1-12-7" fill="none" stroke="#c99a5a" stroke-width="2" stroke-linecap="round"/>',
  keys: 'Arrow keys or WASD run.',
  rules: ['Push the <b>stick</b> under the board the way you want to go, and hold. Let go to stop. You can also drag on the board itself. On a keyboard, hold the arrow keys.', 'Pick up every <b>fig</b> in the room and the burrow at the end opens.', 'One touch of a <b>burr</b> and you roll all the way back to the start of the room. On Easy and Medium, and in the first two deserts, you hold on to your figs. After that they go back too.', 'The <b>grass</b> is safe. Wait there and watch: every room moves in a pattern that repeats. Some rooms have a strip of it in the middle too.', 'Every room has a <b>target time</b>, at the top. Get home without a bump, or beat all the targets put together, and you get three stars.', 'Bumps are free from Easy to Master and in The Four Deserts, so keep trying. In the levels with hearts, each bump costs one.', 'In Endless you win a heart back every three rooms.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, ...(v.stages ? { stages: true, last: v.stages, ahead: 2, per: 8, step: 'Journey' } : {}), counted: !v.endless && !v.stages, best: v.stages ? undefined : v.endless ? n => n ? `best: room ${n}` : '' : v.most ? undefined : (n, R) => R.top && R.top[k] !== undefined ? `fewest bumps: ${R.top[k]}` : '' }])), make, start, won, lost, view, rev: 1,
  clock: (p, s) => p.most ? '♥ ' + hearts(p, s) : many(s.n, 'bump'),
  rate: (p, s) => p.endless ? 0 : [rated(p, s), `Get home without a bump${goal(p) ? `, or within ${mmss(goal(p))},` : ''} for all three stars.`], stars: rated, land: c => LANDS[c], shades: c => [LOOKS[c][1], '#42200f'],
  miles: (p, s) => p.endless && [s.i, [2, 4, 6, 9, 12, 15], n => `after ${n} rooms`],
  extra: (p, s) => p.endless ? `You made it to room ${s.i + 1}.` : (!s.n ? 'All the way home without a single bump!' : p.most ? `Home with ${many(hearts(p, s), 'heart')} left!` : `Home at last, after ${many(s.n, 'bump')}.`) + (goal(p) && s.sum ? ` ${mmss(s.sum / 60)}, and the target was ${mmss(goal(p))}. ${s.quick ? `${s.quick === p.rooms.length ? 'Every room' : many(s.quick, 'room')} on time!` : ''}` : ''),
  status(p, s) { const m = roomOf(p, p.endless ? s.i : Math.min(s.i, p.rooms.length - 1)), left = m.figs.length - s.got.length; if (s.done) return 'Home, safe and sound!'; if (s.out) return 'Pricked! Back to the start.'; return `${label(m.kind)}. ${left ? `${many(left, 'fig')} to pick up.` : 'The burrow is open. Run home!'}`; }
});
ZOG.get('armadodge').parts = { KINDS, NAMES, LV, route, spot, tick, run, roomOf, struck, fits, build, find, raw, dress, mirror, plan, target, goal, label, HALVES, ALL, THEN, FIRST, make, start, won, lost, W, H, RUN };
}
