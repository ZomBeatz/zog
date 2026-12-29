/* Octopool: pool at the bottom of the sea. Eight ball and nine ball against five sea creatures or a friend, and tables to clear in a set number of shots. */
{
const { rng, many } = ZOG;
/* The cloth is 10 by 19, with the first shot played from the bottom. Balls are a little bigger than real ones, so they can be told apart on a phone. */
const W = 10, L = 19, R = .4, D = R * 2, MID = L / 2, HEAD = [5, 14.25], FOOT = [5, 4.75], KITCHEN = 14.25;
/* Speeds are in units a second. SLIDE = how hard a skidding ball is slowed down until it rolls, DRAG = how much a rolling one slows down. */
const SLIDE = 17, DRAG = 2.7, BOUNCE = .955, GRIP = .2, TOP = 62, TICK = 1 / 120, LEAP = .2, TWIST = 1.25;
const speed = u => 1.5 + (TOP - 1.5) * u ** 1.8, push = v => Math.max(0, Math.min(1, ((v - 1.5) / (TOP - 1.5)) ** (1 / 1.8)));

/** The cushions as lines, and the six holes. k = how wide the pockets are. */
const TABLES = new Map();
function table(k) {
  let T = TABLES.get(k); if (T) return T; const c = 1.24 * k, m = 1 * k, S = [], seg = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0); S.push(x0, y0, (x1 - x0) / d, (y1 - y0) / d, d); };
  for (const [sx, X] of [[1, 0], [-1, W]]) for (const [sy, Y] of [[1, 0], [-1, L]]) { const P = (x, y) => [X + sx * x, Y + sy * y]; seg(...P(0, c), ...P(0, MID - m)); seg(...P(c, 0), ...P(W / 2, 0)); seg(...P(0, c), ...P(-.85, c - .66)); seg(...P(c, 0), ...P(c - .66, -.85)); seg(...P(0, MID - m), ...P(-.95, MID - m + .2)); }
  TABLES.set(k, T = { k, c, m, S, H: [[-.3, -.3, .97], [W + .3, -.3, .97], [-.3, L + .3, .97], [W + .3, L + .3, .97], [-.64, MID, .84], [W + .64, MID, .84]], half: [(c * Math.SQRT2 - D) / 2, m - R] }); return T;
}
/** What happens on the table once the white ball is on its way. b = [x, y] for each ball, or 0 for one that's gone. Everything is plain arithmetic in small steps, so the same shot always ends the same way. */
function roll(T, b) {
  const n = b.length, X = new Float64Array(n), Y = new Float64Array(n), U = new Float64Array(n), V = new Float64Array(n), P = new Float64Array(n), Q = new Float64Array(n), E = new Float64Array(n), on = new Uint8Array(n), go = new Uint8Array(n), { S, H } = T;
  for (let i = 0; i < n; i++) if (b[i]) { on[i] = 1; X[i] = b[i][0]; Y[i] = b[i][1]; }
  // U V = speed, P Q = how fast the ball would be rolling given its spin, E = side spin
  const q = { X, Y, U, V, P, Q, E, on, go, t: 0, first: -1, down: [], hits: [], rails: 0,
    strike([dx, dy, v, a = 0, e = 0]) { U[0] = dx * v; V[0] = dy * v; P[0] = dx * v * e * TWIST; Q[0] = dy * v * e * TWIST; E[0] = -a * v * TWIST; go[0] = 1; return q; },
    /** One small step. False once everything has come to rest. */
    step() {
      let top = 0, any = false; for (let i = 0; i < n; i++) if (go[i]) { any = true; const z = U[i] * U[i] + V[i] * V[i]; if (z > top) top = z; } if (!any) return false; top = Math.sqrt(top); const dt = top * TICK > LEAP ? LEAP / top : TICK; q.t += dt;
      for (let i = 0; i < n; i++) if (go[i]) {
        const x = U[i] - P[i], y = V[i] - Q[i], m = Math.sqrt(x * x + y * y), a = SLIDE * dt;
        if (m > 1e-6) { if (a >= m * 2 / 7) { U[i] -= x * 2 / 7; V[i] -= y * 2 / 7; P[i] = U[i]; Q[i] = V[i]; } else { U[i] -= x / m * a; V[i] -= y / m * a; P[i] += x / m * a * 2.5; Q[i] += y / m * a * 2.5; } }
        else { const z = Math.sqrt(U[i] * U[i] + V[i] * V[i]), d = DRAG * dt; if (z <= d) { U[i] = V[i] = P[i] = Q[i] = E[i] = 0; go[i] = 0; continue; } const f = 1 - d / z; U[i] *= f; V[i] *= f; P[i] = U[i]; Q[i] = V[i]; }
        E[i] -= Math.max(-6 * dt, Math.min(6 * dt, E[i])); X[i] += U[i] * dt; Y[i] += V[i] * dt;
      }
      for (let i = 0; i < n; i++) if (go[i]) for (let j = 0; j < n; j++) { if (j === i || !on[j] || go[j] && j < i) continue; const x = X[j] - X[i]; if (x > D || x < -D) continue; const y = Y[j] - Y[i], d2 = x * x + y * y; if (d2 < D * D) hit(i, j, x, y, d2, dt); }
      for (let i = 0; i < n; i++) if (go[i] && (X[i] < R || X[i] > W - R || Y[i] < R || Y[i] > L - R)) edge(i);
      return true;
    },
    end() { while (q.step()); return q; }
  };
  /** Two balls meet. The step may have gone a little too far, so go back to the very moment they touched. */
  function hit(i, j, x, y, d2, dt) {
    const wx = U[j] - U[i], wy = V[j] - V[i], w = x * wx + y * wy; if (w >= 0) { const d = Math.sqrt(d2) || 1e-9, z = (D - d) / 2 / d; if (z > 1e-7) { X[i] -= x * z; Y[i] -= y * z; X[j] += x * z; Y[j] += y * z; } return; }
    const w2 = wx * wx + wy * wy, back = Math.min(dt, (w + Math.sqrt(Math.max(0, w * w - w2 * (d2 - D * D)))) / w2); x -= wx * back; y -= wy * back; const d = Math.sqrt(x * x + y * y), nx = x / d, ny = y / d, p = -(wx * nx + wy * ny) * (1 + BOUNCE) / 2;
    U[i] -= p * nx; V[i] -= p * ny; U[j] += p * nx; V[j] += p * ny; X[i] -= p * nx * back; Y[i] -= p * ny * back; X[j] += p * nx * back; Y[j] += p * ny * back; go[j] = 1;
    if (q.first < 0 && (i === 0 || j === 0)) { q.first = i || j; q.met = [X[i || j], Y[i || j]]; } q.hits.push([q.t, p]);
  }
  /** A ball at the edge: into a pocket, or off a cushion. */
  function edge(i) {
    for (let k = 0; k < 6; k++) { const x = X[i] - H[k][0], y = Y[i] - H[k][1]; if (x * x + y * y < H[k][2] * H[k][2]) return sink(i, k); }
    for (let k = 0; k < S.length; k += 5) {
      const x = X[i] - S[k], y = Y[i] - S[k + 1], u = Math.max(0, Math.min(S[k + 4], x * S[k + 2] + y * S[k + 3])), ex = x - S[k + 2] * u, ey = y - S[k + 3] * u, d2 = ex * ex + ey * ey; if (d2 >= R * R || d2 < 1e-12) continue;
      const d = Math.sqrt(d2), nx = ex / d, ny = ey / d, v = U[i] * nx + V[i] * ny, out = R - d; if (v >= 0) { X[i] += nx * out; Y[i] += ny * out; continue; }
      const c = Math.max(.6, .86 - .004 * -v), tx = -ny, ty = nx, s = U[i] * tx + V[i] * ty - E[i], g = GRIP * (1 + c) * -v, j = Math.max(-g, Math.min(g, -s * 2 / 7)), r = P[i] * nx + Q[i] * ny;
      U[i] += -(1 + c) * v * nx + j * tx; V[i] += -(1 + c) * v * ny + j * ty; E[i] -= 2.5 * j; P[i] -= 1.5 * r * nx; Q[i] -= 1.5 * r * ny; X[i] += nx * out * (1 + c); Y[i] += ny * out * (1 + c); if (q.first >= 0) q.rails++; q.hits.push([q.t, -v / 3, 1]);
    }
    if (X[i] < -1.5 || X[i] > W + 1.5 || Y[i] < -1.5 || Y[i] > L + 1.5) { let k = 0, best = 1e9; H.forEach(([a, e], z) => { const d = (X[i] - a) ** 2 + (Y[i] - e) ** 2; if (d < best) { best = d; k = z; } }); sink(i, k); }
  }
  function sink(i, k) { on[i] = go[i] = 0; q.down.push(i); q.at = q.at || {}; q.at[i] = [k, X[i], Y[i], U[i], V[i], q.t]; }
  return q;
}
const shoot = (T, b, shot) => roll(T, b).strike(shot).end();
const layout = q => Array.from(q.on, (o, i) => o ? [+q.X[i].toFixed(4), +q.Y[i].toFixed(4)] : 0);

/* ---------- The rules ---------- */
const kindOf = i => i === 8 ? 2 : i < 8 ? 0 : 1, left = (b, k) => b.reduce((n, q, i) => n + (i && q && kindOf(i) === k ? 1 : 0), 0), lowest = b => b.findIndex((q, i) => i && q), rest = b => b.reduce((n, q, i) => n + (i && q ? 1 : 0), 0);
/** Whether a ball fits at x y. */
const free = (b, x, y, but = -1) => x >= R && x <= W - R && y >= R && y <= L - R && b.every((q, i) => !q || i === but || (q[0] - x) ** 2 + (q[1] - y) ** 2 >= D * D);
/** The free spot closest to x y. */
function spot(b, x, y, but) { if (free(b, x, y, but)) return [x, y]; for (let d = .1; d < 30; d += .1) for (let i = 0; i < 24; i++) { const a = x + Math.sin(i * Math.PI / 12) * d, e = y - Math.cos(i * Math.PI / 12) * d; if (free(b, a, e, but)) return [+a.toFixed(3), +e.toFixed(3)]; } return [x, y]; }
/** Which balls whoever's turn it is may hit first. */
function legal(p, s) {
  const b = s.b, all = b.map((q, i) => i).filter(i => i && b[i]); if (p.k === 's') return p.order ? [lowest(b)] : all; if (p.k === '9') return [lowest(b)]; if (s.brk) return all;
  if (s.g === null) return all.filter(i => i !== 8); const k = s.g ^ s.t; return left(b, k) ? all.filter(i => kindOf(i) === k) : [8];
}
/** The table after a shot, by the rules. q = the balls once they've come to rest. */
function judge(p, s, q) {
  const b = layout(q), was = s.b, o = { ...s, b, n: s.n + 1, go: null, hand: 0, brk: false, foul: '', got: q.down.filter(i => i) }, white = !b[0], me = s.t; const can = legal(p, s);
  if (p.k === 's') {
    o.left--; if (white) { o.b = was; o.got = []; o.foul = 'white'; } else if (p.order) { const back = []; let next = lowest(was); for (const i of o.got.slice().sort((a, c) => a - c)) if (i === next && q.down.indexOf(i) >= 0 && o.got.slice(0, o.got.indexOf(i)).every(j => j < i)) next = was.findIndex((z, k) => k > i && z); else back.push(i); for (const i of back) o.b[i] = spot(o.b, ...was[i], i); if (back.length) o.foul = 'order'; o.got = o.got.filter(i => !back.includes(i)); }
    if (p.learn) { if (p.goal ? !o.b[p.goal] : !rest(o.b)) o.over = 0; else if (white || o.left <= 0 || !o.got.length || p.goal) Object.assign(o, { b: p.b.map(z => z && z.slice()), left: p.left, got: [], foul: 'again' }); return o; }
    if (!rest(o.b)) o.over = 0; else if (o.left <= 0) o.over = 1; return o;
  }
  o.foul = white ? 'white' : q.first < 0 ? 'air' : can.includes(q.first) ? '' : 'wrong'; let more = false;
  if (p.k === '9') { if (o.got.includes(9)) { if (!o.foul) { o.over = me; return o; } b[9] = spot(b, ...FOOT, 9); o.got = o.got.filter(i => i !== 9); } more = !o.foul && o.got.length > 0; }
  else if (s.brk) { if (o.got.includes(8)) { b[8] = spot(b, ...FOOT, 8); o.got = o.got.filter(i => i !== 8); } more = !o.foul && o.got.length > 0; }
  else {
    if (o.got.includes(8)) { o.over = !o.foul && s.g !== null && !left(was, s.g ^ me) ? me : 1 - me; if (o.over !== me) o.early = 1; return o; }
    if (s.g === null && !o.foul && o.got.length) { o.g = kindOf(o.got[0]) ^ me; o.set = 1; } else o.set = 0;
    more = !o.foul && o.got.some(i => kindOf(i) === (o.g ^ me));
  }
  if (white) b[0] = spot(b, ...HEAD, 0); if (o.foul) o.hand = 1; if (!more) o.t = 1 - me; o.more = more ? 1 : 0; return o;
}

/* ---------- Finding shots. Rivals, hints and the tables to clear all use this. ---------- */
/** Is the way from a to b free for a ball? */
function clear(b, x0, y0, x1, y1, i, j) { const dx = x1 - x0, dy = y1 - y0, d = dx * dx + dy * dy; for (let k = 0; k < b.length; k++) { if (!b[k] || k === i || k === j) continue; const x = b[k][0] - x0, y = b[k][1] - y0, u = Math.max(0, Math.min(1, (x * dx + y * dy) / d)), a = x - dx * u, e = y - dy * u; if (a * a + e * e < D * D * .985) return false; } return true; }
const INTO = [[.3, .3], [W - .3, .3], [.3, L - .3], [W - .3, L - .3], [.02, MID], [W - .02, MID]], AXIS = [[-Math.SQRT1_2, -Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, Math.SQRT1_2], [-1, 0], [1, 0]];
/** How fast the white ball has to set off to push a ball d away into a pocket, from c away. Balls skid before they roll, and that costs speed. */
const force = (d, c, cos) => { const v = Math.sqrt(2 * DRAG * d * 1.2 + 12) * 1.4 / cos / .98; return Math.min(Math.sqrt(v * v + 2 * SLIDE * c), 1.4 * Math.sqrt(v * v + 2 * DRAG * c)); };
/** Every straight way to pot one of the balls in `can`, the easiest first. tol = how far off the aim may be, in radians. */
function pots(T, b, can, x = b[0][0], y = b[0][1]) {
  const out = []; for (const i of can) for (let k = 0; k < 6; k++) {
    const [tx, ty] = b[i], [px, py] = INTO[k], ax = px - tx, ay = py - ty, d = Math.hypot(ax, ay) || 1e-6, ux = ax / d, uy = ay / d, in_ = ux * AXIS[k][0] + uy * AXIS[k][1], wide = k < 4 ? T.half[0] * Math.max(.15, 1.6 * in_ - .6) + .05 : T.half[1] * in_ - R * (1 - in_) * 1.6; if (d > .05 && (k < 4 ? in_ < .5 : in_ < .6) || wide < .06) continue;
    const gx = tx - ux * D, gy = ty - uy * D; if (gx < R - .02 || gx > W - R + .02 || gy < R - .02 || gy > L - R + .02) continue; const cx = gx - x, cy = gy - y, c = Math.hypot(cx, cy) || 1e-6, cos = (cx * ux + cy * uy) / c; if (cos < .22 || !clear(b, tx, ty, px, py, i, 0) || !clear(b, x, y, gx, gy, i, 0)) continue;
    out.push({ i, k, dx: cx / c, dy: cy / c, cos, far: d, off: c, tol: Math.atan(wide / Math.max(.4, d)) * D * cos / Math.max(D, c) * 1.35, need: force(d, c, cos) });
  }
  return out.sort((a, c) => c.tol - a.tol);
}
/** Chance to pot with a hand that shakes by s, for a shot that forgives tol. */
const chance = (tol, s) => { const x = tol / s / Math.SQRT2, t = 1 / (1 + .3275911 * x); return 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); };
const SPINS = [[0, 0], [0, .8], [0, -.8], [.7, 0], [-.7, 0], [.6, .5], [-.6, .5], [.6, -.5], [-.6, -.5]];

/* The rivals. hand = how much their aim shakes, arm = how much their strength does, looks = how many shots they think over, ahead = whether they plan where the white ball ends up, safe = when to rather hide it. */
const RIVALS = [
  { hand: .065, arm: .22, looks: 3, ahead: 0, safe: 0 },
  { hand: .0135, arm: .1, looks: 6, ahead: 0, safe: 0 },
  { hand: .0085, arm: .06, looks: 8, ahead: 1, safe: .18 },
  { hand: .0034, arm: .035, looks: 12, ahead: 1, safe: .35 },
  { hand: .0014, arm: .015, looks: 16, ahead: 2, safe: .5 }
];
const gauss = r => { let x = 0; for (let i = 0; i < 6; i++) x += r(); return (x - 3) * Math.SQRT2; };
const turned = (dx, dy, a) => { const x = dx - dy * a, y = dy + dx * a, d = Math.hypot(x, y); return [x / d, y / d]; };
/** How good a table is for whoever shoots next. */
function worth(p, s, hand) { if (s.over !== undefined) return s.over === s.t ? 1 : 0; const can = legal(p, s), T = table(p.wide); if (s.hand) return .95; const L1 = pots(T, s.b, can); if (!L1.length) return .04; return Math.max(.04, chance(L1[0].tol, hand)); }
/** Thinks of a shot for s.t. Gives back { shot, at } where at = where to put the white ball if it may be moved. Yields now and then, so the screen never freezes. */
function* think(p, s, who, r) {
  const T = table(p.wide), can = legal(p, s); let b = s.b, at = null;
  if (s.brk) { const x = 5 + (r() - .5) * 3, dx = FOOT[0] + (r() - .5) * .16 - x, dy = FOOT[1] - HEAD[1], d = Math.hypot(dx, dy), [ux, uy] = turned(dx / d, dy / d, gauss(r) * who.hand * .5); return { at: [x, HEAD[1]], shot: [ux, uy, TOP * (.82 + r() * .16), 0, 0] }; }
  if (s.hand) { // put the white ball where the next shot is easiest
    let best = -1; for (let i = 0; i < 90; i++) { const x = R + r() * (W - D), y = R + r() * (L - D); if (!free(b, x, y, 0)) continue; const L1 = pots(T, b, can, x, y); if (!L1.length) continue; const v = Math.min(.1, L1[0].tol) + (who.ahead ? Math.min(.03, (L1[1] || { tol: 0 }).tol) : 0) - (L1[0].off < 1.6 ? .05 : 0); if (v > best) { best = v; at = [+x.toFixed(3), +y.toFixed(3)]; } if (i % 12 === 11) yield; }
    if (at) { b = b.slice(); b[0] = at; }
  }
  const S = { ...s, b, hand: 0 }, list = pots(T, b, can).slice(0, who.looks); let top = null, score = -1;
  for (const m of list) {
    const pot = chance(m.tol, who.hand); if (!who.ahead) { const v = pot + r() * .08; if (v > score) { score = v; top = [m.dx, m.dy, Math.min(TOP, m.need * (1.05 + r() * .5)), 0, 0]; } continue; }
    if (pot < score * .6) continue; for (const f of [1, 1.35, 1.9, 2.8]) for (const [a, e] of who.ahead > 1 ? SPINS : SPINS.slice(0, 3)) {
      const v = m.need * f; if (v > TOP * .9) continue; const shot = [m.dx, m.dy, v, a, e], q = shoot(T, b, shot); if (!q.down.includes(m.i) || !q.on[0]) { yield; continue; }
      const o = judge(p, S, q); let z = o.over !== undefined ? o.over === s.t ? 1.5 : -1 : o.t !== s.t ? -.5 : worth(p, o, who.hand); if (who.ahead > 1 && z > .5 && z < 1.2 && o.over === undefined) { const n = pots(T, o.b, legal(p, o)); z += .12 * Math.min(1, n.length / 4); }
      z = pot * (.55 + z) * (1 - .04 * (f - 1) - .03 * (Math.abs(a) + Math.abs(e))); if (z > score) { score = z; top = shot; } yield;
    }
  }
  const good = list.length ? Math.max(...list.map(m => chance(m.tol, who.hand))) : 0;
  if (!top || good < who.safe) { // nothing worth trying: look for any fair shot, and leave the other one as little as possible
    let best = -9; const N = who.safe ? 72 : 36, from = r() * 7; for (let i = 0; i < N; i++) for (const v of who.safe ? [9, 16, 28] : [18]) {
      const a = from + i / N * 6.2832, dx = Math.cos(a), dy = Math.sin(a), q = shoot(T, b, [dx, dy, v, 0, 0]), o = judge(p, S, q); let z = o.foul ? -3 + (q.first < 0 ? -1 : 0) : o.over !== undefined ? o.over === s.t ? 3 : -5 : o.t === s.t ? .7 : 1 - worth(p, o, .006); if (who.hand > .01) z += r() * .4; if (z > best) { best = z; if (!top || z > score * .9 && z > .3) top = [dx, dy, v, 0, 0]; } if (i % 2) yield;
    }
    if (best <= -2 && !list.length && !top) top = [0, -1, 20, 0, 0];
  }
  if (who.sure) return { at, shot: top }; const [dx, dy] = turned(top[0], top[1], gauss(r) * who.hand); return { at, shot: [dx, dy, Math.max(2, Math.min(TOP, top[2] * (1 + gauss(r) * who.arm))), top[3], top[4]] };
}
const run = g => { let q; do q = g.next(); while (!q.done); return q.value; };

/* ---------- Tables to clear in a set number of shots ---------- */
const SWAY = .0055, STRONG = .06, TWINS = 200; // TWINS = how long to look for two balls in one shot before trying another table
/** Does a shot still work when it's a little off? Then a person can make it too. */
function sure(p, T, s, shot, want) { for (const [a, f] of [[SWAY, 1], [-SWAY, 1], [0, 1 + STRONG], [0, 1 - STRONG]]) { const [x, y] = turned(shot[0], shot[1], a), o = judge(p, s, shoot(T, s.b, [x, y, shot[2] * f, shot[3], shot[4]])); if (o.foul || !want.every(i => o.got.includes(i))) return false; } return true; }
/** Every way to hit one of the balls in `can` head on or off to a side, without a cushion first: a shot that a person would think of. */
function aims(b, can) { const [x, y] = b[0], out = []; for (const i of can) { const dx = b[i][0] - x, dy = b[i][1] - y, c = Math.hypot(dx, dy), a = Math.atan2(dy, dx); for (let k = -11; k <= 11; k++) { const off = k / 12 * D, w = Math.asin(off / c), far = c * Math.cos(w) - Math.sqrt(D * D - off * off); if (clear(b, x, y, x + Math.cos(a + w) * far, y + Math.sin(a + w) * far, i, 0)) out.push(a + w); } } return out; }
/** Looks for shots that clear the table in time, playing `spare` shots at the most without potting anything. Null when there's no safe way. */
function* solve(p, s, budget = { n: 900 }) {
  const T = table(p.wide), balls = rest(s.b); if (!balls) return []; if (s.left <= 0 || budget.n <= 0) return null; const can = legal(p, s), L1 = pots(T, s.b, can).filter(m => m.tol > SWAY), next = [];
  if (s.left < balls) { // two have to go in one shot at some point
    const A = budget.all ? Array.from({ length: 360 }, (_, i) => i / 360 * 6.2832) : aims(s.b, can);
    for (let i = 0; i < A.length && budget.n > 0; i++) { for (const v of [14, 24, 38]) { const shot = [Math.cos(A[i]), Math.sin(A[i]), v, 0, 0]; budget.n -= .25; const o = judge(p, s, shoot(T, s.b, shot)); if (!o.foul && o.got.length > 1 && sure(p, T, s, shot, o.got)) next.push({ o, shot, z: 5 + o.got.length }); } if (i % 4 === 3) yield; }
  }
  for (const m of L1.slice(0, 7)) for (const f of [1, 1.5, 2.3]) for (const [a, e] of [[0, 0], [0, .8], [0, -.8]]) {
    const v = m.need * f; if (v > 50 || budget.n <= 0) continue; const shot = [m.dx, m.dy, v, a, e]; budget.n--; const o = judge(p, s, shoot(T, s.b, shot)); yield; if (o.foul || !o.got.includes(m.i)) continue;
    const after = rest(o.b) ? pots(T, o.b, legal(p, o)) : [{ tol: 1 }]; if (!after.length || o.left < rest(o.b) - (p.twin || 0)) continue; next.push({ o, shot, z: Math.min(.08, m.tol) + Math.min(.08, after[0].tol) + after.length * .004 - e * e * .004 });
  }
  next.sort((a, c) => c.z - a.z); let tries = 0; for (const { o, shot } of next) { if (tries >= 4 || budget.n <= 0) break; if (!sure(p, T, s, shot, o.got)) { budget.n -= 2; continue; } tries++; const more = yield* solve(p, o, budget); if (more) return [shot, ...more]; }
  return null;
}

/* ---------- The levels ---------- */
/* wide = pocket size, line = how much the aiming line gives away, set = [balls, shots], order = in the order of their numbers, twin = how many have to go in together with another */
const LV = {
  m1: { name: 'Easy', info: 'Against a sleepy clam', head: 'Eight ball', k: '8', wit: 1, wide: 1.1, line: 3 },
  m2: { name: 'Medium', info: 'Against a crab, no planner', k: '8', wit: 2, wide: 1.04, line: 3 },
  m3: { name: 'Hard', info: 'Against a pufferfish that thinks ahead', k: '8', wit: 3, wide: 1, line: 2 },
  m4: { name: 'Expert', info: 'Against an octopus, narrower pockets', k: '8', wit: 4, wide: .95, line: 2 },
  m5: { name: 'Master', info: 'Against the pool shark, hardly any line', k: '8', wit: 5, wide: .92, line: 1 },
  n1: { name: 'Easy', info: 'Lowest number first, against the clam', head: 'Nine ball', k: '9', wit: 1, wide: 1.1, line: 3 },
  n2: { name: 'Medium', info: 'Against the crab', k: '9', wit: 2, wide: 1.04, line: 3 },
  n3: { name: 'Hard', info: 'Against the pufferfish', k: '9', wit: 3, wide: 1, line: 2 },
  n4: { name: 'Expert', info: 'Against the octopus', k: '9', wit: 4, wide: .95, line: 2 },
  s1: { name: 'Easy', info: '3 balls, 4 shots', head: 'Clear the table in a set number of shots', k: 's', set: [3, 4], wide: 1.08, line: 3 },
  s2: { name: 'Medium', info: '4 balls, 4 shots', k: 's', set: [4, 4], wide: 1.02, line: 3 },
  s3: { name: 'Hard', info: '4 balls, 3 shots, so two go in together', k: 's', set: [4, 3], twin: 1, wide: 1, line: 3 },
  s4: { name: 'Expert', info: '6 balls, 6 shots, in order', k: 's', set: [6, 6], order: true, wide: .97, line: 2 },
  s5: { name: 'Master', info: '8 balls, 8 shots, in order, narrow pockets', k: 's', set: [8, 8], order: true, wide: .92, line: 1 },
  d8: { name: 'Eight ball', info: 'Take turns on one phone', head: 'Two players', k: '8', wit: 0, wide: 1.04, line: 3 },
  d9: { name: 'Nine ball', info: 'Take turns on one phone', k: '9', wit: 0, wide: 1.04, line: 3 }
};
/* Lessons: b = where the balls lie, way = a shot that works for each step, say = what to do at each step, good = what you just learned, goal = the one ball that counts.
   While a lesson runs, a ghost shows where the white ball has to be when it hits. A miss puts everything back. */
const LESSONS = [
  { name: 'Aim at the ghost', b: [[5.9, 9.2], [2.5, 3.8]], way: [[0, 0, .42, 0, 0]], say: ['The dotted ring is a ghost of the white ball. Turn the line until your ring sits right on it, then pull the cue to the yellow mark.'], good: 'Get the white ball to where the ghost is, and the other ball goes in. That works for every shot.' },
  { name: 'From the side', b: [[7.6, 8.2], [2.6, 4.4]], way: [[0, 0, .46, 0, 0]], say: ['From an angle you don\'t aim at the ball itself. Aim at the ghost next to it.'], good: 'The more you come from the side, the further off the ball you have to aim.' },
  { name: 'A thin one', b: [[6.6, 7.6], [7.6, 2.1]], way: [[0, 0, .5, 0, 0]], say: ['This time you only just touch the ball. Trust the ghost, and hit it a bit harder.'], good: 'A thin hit passes on less speed, so thin shots need more of a push.' },
  { name: 'Keep it rolling', b: [[2.5, 5.1], [1.2, 3.2], [6.6, 1.3]], way: [[-.657918, -.75309, 13.126885, 0, .8]], say: ['Tap the white ball at the top and move the red dot up high. Then the white ball rolls on after the hit, over to the next one.', 'One left. If it\'s an easy shot now, the spin did its job.'], good: 'Hitting the white ball high makes it follow on after a hit.' },
  { name: 'Bring it back', b: [[3.8, 6.5], [2.6, 4.6], [8.8, 17.3]], way: [[-.564903, -.825157, 18.874063, 0, -.8]], say: ['Tap the white ball at the top and move the red dot down low. Then the white ball comes back to you after the hit.', 'One left. Did the white ball come back far enough for an easy shot?'], good: 'Hitting the white ball low brings it back after a hit.' },
  { name: 'Off the cushion', goal: 1, b: [[6.3, 9.6], [.7, .7], [3.12, 5.39], [3.88, 4.91]], way: [[.825336, -.564642, 15.872685, 0, 0]], say: ['The way to the 1 is blocked, so go around. The white ball leaves the cushion the way it came, like light off a mirror.'], good: 'Off a cushion, the way out mirrors the way in. That gets you out of many tight spots.' },
  { name: 'One pushes the other', goal: 2, b: [[4, 9.6], [2.6, 4.6], [2.05, 3.3]], way: [[-.264035, -.964513, 22.125677, 0, 0]], say: ['Hit the 1 so that it knocks the 2 in. Only the 2 counts here.'], good: 'Balls that nearly touch and point at a pocket are a gift. Just hit the first one full on.' },
  { name: 'Two in one shot', b: [[3.1, 7.3], [1.9, 2], [3.3, 2.2]], way: [[-.126323, -.991989, 22.125677, 0, 0]], say: ['Send the white ball between these two, and both go in. Aim carefully: the wheel on the left turns the line a tiny bit at a time.'], good: 'Two balls next to each other can go in with one shot, one to each side.' },
  { name: 'On your own', bare: 1, b: [[5, 10], [1.8, 3.4], [7.6, 2]], way: [[0, 0, .46, 0, 0]], say: ['No ghost this time. Two balls, two shots. You know how it works now!', 'One down. Picture the ghost and pot the other one.'], good: 'You\'re ready for the clam!' }
];
const LEARN = ZOG.lessons(LESSONS.map(q => q.name));
/** A lesson's table. Shots that are given as 0 0 are straight pots of the first ball, worked out here. */
function lesson(i, seed) { const { b, way, goal } = LESSONS[i], wide = 1.08, L = b.map(q => q.slice()), shots = way.map(q => { if (q[0] || q[1]) return q; const m = pots(table(wide), L, [1])[0]; return [m.dx, m.dy, speed(q[2]), q[3], q[4]].map(v => +v.toFixed(6)); }); return { k: 's', wit: 0, wide, line: 3, seed, learn: i + 1, goal: goal || 0, b: L, left: LESSONS[i].say.length, order: false, twin: 0, way: shots }; }
/** Where the white ball should be when it hits, and the corners it takes on the way there: { x, y, bends, i: the ball it hits, k: the pocket that one goes to }. */
function ghost(p, s) {
  const T = table(p.wide), step = p.left - s.left, at = step === 0 && p.way[0]; if (!at) { const m = pots(T, s.b, legal(p, s))[0]; if (!m) return null; const [x, y] = s.b[m.i], [px, py] = INTO[m.k], d = Math.hypot(px - x, py - y) || 1; return { x: x - (px - x) / d * D, y: y - (py - y) / d * D, bends: [], i: m.i, k: m.k }; }
  const q = roll(T, s.b).strike(at), bends = []; let n = 0; while (q.first < 0) { if (!q.step()) return null; if (q.hits.length > n && q.first < 0) bends.push([q.X[0], q.Y[0]]); n = q.hits.length; } const x = q.X[0], y = q.Y[0], i = q.first; q.end(); return { x, y, bends, i, k: q.at && q.at[i] ? q.at[i][0] : -1 };
}
/** The balls set up for the first shot. They never sit quite the same, so no two frames open alike. */
function rack(k, r) {
  const g = D + .006, at = (row, i, n) => [+(FOOT[0] + (i - (n - 1) / 2) * g + (r() - .5) * .004).toFixed(4), +(FOOT[1] - row * g * .8661 + (r() - .5) * .003).toFixed(4)], b = [HEAD.slice()];
  if (k === '9') { const S = []; [1, 2, 3, 2, 1].forEach((n, row) => { for (let i = 0; i < n; i++) S.push(at(row, i, n)); }); const mid = ZOG.shuffle(r, [2, 3, 4, 5, 6, 7, 8]); b[1] = S[0]; b[9] = S[4]; S.filter((q, i) => i && i !== 4).forEach((q, i) => { b[mid[i]] = q; }); return b; }
  const S = []; for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) S.push(at(row, i, row + 1)); const a = ZOG.shuffle(r, [1, 2, 3, 4, 5, 6, 7]), c = ZOG.shuffle(r, [9, 10, 11, 12, 13, 14, 15]); b[8] = S[4]; b[a.pop()] = S[10]; b[c.pop()] = S[14]; const more = ZOG.shuffle(r, [...a, ...c]); S.forEach((q, i) => { if (i !== 4 && i !== 10 && i !== 14) b[more.pop()] = q; }); return b;
}
async function make(r, lv, breathe, num) {
  if (lv === 'learn') return lesson((num - 1) % LESSONS.length, Math.floor(r() * 1e9));
  const v = LV[lv], p = { k: v.k, wit: v.wit || 0, wide: v.wide, line: v.line, seed: Math.floor(r() * 1e9) }; if (v.k !== 's') { p.b = rack(v.k, r); p.first = num % 2 ? 0 : 1; return p; }
  const [n, shots] = v.set, b = [0]; Object.assign(p, { left: shots, order: v.order, twin: v.twin || 0 }); for (let i = 0; i <= n; i++) { let x, y, t = 0; do { x = +(R + .15 + r() * (W - D - .3)).toFixed(2); y = +(R + .15 + r() * (L - D - .3)).toFixed(2); if (v.twin && i > 1 && r() < .5) { const q = b[1 + Math.floor(r() * (i - 1))]; x = +(q[0] + (r() - .5) * 3).toFixed(2); y = +(q[1] + (r() - .5) * 3).toFixed(2); } } while (!free(b, x, y) && t++ < 200); if (t >= 200) return null; b[i] = [x, y]; }
  p.b = b; const T = table(p.wide); if (n < 5 && !v.twin && b.slice(1).some((q, i) => pots(T, b, [i + 1])[0] && pots(T, b, [i + 1])[0].tol > .09)) return null; // no balls that fall in by themselves
  const g = solve(p, start(p), { n: v.twin ? TWINS : 900 }); for (;;) { const q = g.next(); if (q.done) { if (!q.value) return null; p.way = q.value.map(z => z.map(u => +u.toFixed(6))); return p; } await breathe(); }
}
const start = p => ({ b: p.b.map(q => q && q.slice()), n: 0, t: p.first || 0, g: null, brk: p.k !== 's', hand: 0, go: null, left: p.left, foul: '', got: [] });

/* ---------- Pictures ---------- */
const { oval, caption, stamp, sprite, dot, girth } = ZOG, TAU = Math.PI * 2, eye = (x, y, z = .2, a = 0, b = .04) => [['#fff', oval(x, y, z)], ['#1b1430', oval(x + a, y + b, z * .52)], ['#fff', oval(x + a - z * .16, y + b - z * .2, z * .17)]];
const STAR = [['#d9561f', 'M0-1Q.16-.98.3-.42Q.9-.5.98-.3.98-.1.5.16.72.78.56.92.36 1 0 .62-.36 1-.56.92-.72.78-.5.16-.98-.1-.98-.3-.9-.5-.3-.42-.16-.98 0-1z'], ['#ff8a3d', 'M0-.92Q.12-.9.24-.36.84-.42.9-.28.88-.12.42.14.62.72.5.84.34.9 0 .52-.34.9-.5.84-.62.72-.42.14-.88-.12-.9-.28-.84-.42-.24-.36-.12-.9 0-.92z'], ['#ffc08a', oval(0, -.7, .07) + oval(.68, -.25, .06) + oval(-.68, -.25, .06) + oval(.44, .68, .06) + oval(-.44, .68, .06)], ...eye(-.18, -.14, .17, .03), ...eye(.18, -.14, .17, -.03), ['#7a2410', 'M-.2.12Q0 .2.2.12.16.38 0 .38-.16.38-.2.12z']];
const FACES = [
  { name: 'Clam', art: [['#b4557a', 'M-.94.02Q-.86.88 0 .9T.94.02z'], ['#e58bab', 'M-.86.1Q-.76.76 0 .78T.86.1z'], ['#5d2340', 'M-.9-.02Q0 .5.9-.02 0-.3-.9-.02z'], ['#f7dfe8', oval(0, .16, .15)], ['#c4658a', 'M-.96.04Q-1.06-.62-.64-.66-.56-.94-.24-.86 0-1.06.24-.86.56-.94.64-.66 1.06-.62.96.04 0-.36-.96.04z'], ['#f3a5c0', 'M-.84-.12Q-.9-.52-.6-.54-.5-.8-.22-.74 0-.9.22-.74.5-.8.6-.54.9-.52.84-.12 0-.46-.84-.12z'], ['#c4658a', 'M-.04-.8H.04L.03-.44H-.03zM-.5-.66L-.42-.7-.2-.42-.26-.4zM.5-.66L.42-.7.2-.42.26-.4z'], ...eye(-.3, -.24, .2), ...eye(.3, -.24, .2), ['#e58bab', 'M-.52-.26A.22.22 0 0 1-.08-.26zM.08-.26A.22.22 0 0 1 .52-.26z']] },
  { name: 'Crab', art: [['#a92b22', 'M-.62.1L-1 .5-.92.56-.54.26zM.62.1L1 .5.92.56.54.26zM-.5.36L-.76.82-.66.84-.36.5zM.5.36L.76.82.66.84.36.5z'], ['#c9372b', 'M-.6.1Q-.96-.06-.9-.42L-.76-.38Q-.76-.16-.44-.02zM.6.1Q.96-.06.9-.42L.76-.38Q.76-.16.44-.02z'], ['#e8503f', 'M-.98-.4Q-1.1-.86-.72-.98L-.76-.66-.54-.86Q-.42-.46-.74-.32-.9-.28-.98-.4zM.98-.4Q1.1-.86.72-.98L.76-.66.54-.86Q.42-.46.74-.32.9-.28.98-.4z'], ['#c9372b', 'M-.24-.1L-.3-.6H-.18L-.12-.1zM.24-.1L.3-.6H.18L.12-.1z'], ['#e8503f', 'M-.74.22Q-.7-.26 0-.26T.74.22Q.6.68 0 .68T-.74.22z'], ['#ff8a75', 'M-.5.04Q-.34-.16 0-.16-.3-.06-.4.1z'], ...eye(-.24, -.6, .17, .03), ...eye(.24, -.6, .17, -.03), ['#6a130e', 'M-.26.2Q0 .32.26.2.2.46 0 .46-.2.46-.26.2z']] },
  { name: 'Pufferfish', art: [['#c98a14', 'M0-1L.12-.78.36-.92.38-.68.66-.7.6-.46.88-.36.72-.14.98.04.74.2.88.46.6.48.64.74.38.68.34.92.12.78 0 1-.12.78-.34.92-.38.68-.64.74-.6.48-.88.46-.74.2-.98.04-.72-.14-.88-.36-.6-.46-.66-.7-.38-.68-.36-.92-.12-.78z'], ['#f6c22e', oval(0, 0, .76)], ['#fff3cf', 'M-.72.2Q0 .5.72.2.6.76 0 .76T-.72.2z'], ['#e39a1b', 'M-.98-.1Q-.7-.2-.66.06-.74.26-1 .22-.86.06-.98-.1zM.98-.1Q.7-.2.66.06.74.26 1 .22.86.06.98-.1z' + oval(-.3, -.56, .06) + oval(0, -.62, .07) + oval(.3, -.56, .06)], ...eye(-.32, -.14, .24, .04), ...eye(.32, -.14, .24, -.04), ['#c2571f', oval(0, .24, .15, .11)], ['#5c1f0a', oval(0, .24, .08, .05)]] },
  { name: 'Octopus', art: [['#6b35a0', 'M-.62.1Q-1 .3-.94.72-.9.94-.68.86-.8.6-.5.5zM.62.1Q1 .3.94.72.9.94.68.86.8.6.5.5zM-.5.3Q-.66.9-.36.98-.14.98-.22.76-.36.7-.16.4zM.5.3Q.66.9.36.98.14.98.22.76.36.7.16.4z'], ['#8f4fd0', 'M-.7-.2Q-.7-.96 0-.96T.7-.2Q.72.2.56.42.44.58.3.44.16.58 0 .44-.16.58-.3.44-.44.58-.56.42-.72.2-.7-.2z'], ['#b683ee', 'M-.52-.4Q-.4-.82-.02-.84-.34-.7-.4-.36z' + oval(.46, .16, .06) + oval(-.46, .16, .06)], ...eye(-.24, -.2, .2, .02), ...eye(.24, -.2, .2, -.02), ['#4a1f74', 'M-.5-.46L-.1-.36-.12-.3-.5-.38zM.5-.46L.1-.36.12-.3.5-.38zM-.14.12Q0 .06.2.1.12.24-.14.12z']] },
  { name: 'Pool shark', art: [['#4f6a86', 'M-.96.36L-.62.02-.5.5zM.96.36L.62.02.5.5z'], ['#6f8dab', 'M0-1Q.26-.76.34-.52.74-.3.72.24.6.84 0 .92-.6.84-.72.24-.74-.3-.34-.52-.26-.76 0-1z'], ['#e9f1f7', 'M-.66.26Q-.4.02 0 .04T.66.26Q.54.8 0 .86T-.66.26z'], ['#6d1326', 'M-.52.28Q0 .16.52.28.44.68 0 .7T-.52.28z'], ['#fff', 'M-.5.28L-.42.44-.34.25-.24.42-.16.23-.08.41 0 .22.08.41.16.23.24.42.34.25.42.44.5.28 0 .18zM-.34.64L-.26.5-.16.68-.06.53.04.7.14.53.24.66.32.52.36.62 0 .72z'], ['#15202e', 'M-.66-.3H.66L.6-.1Q.5.08.32.08.12.08.06-.16H-.06Q-.12.08-.32.08-.5.08-.6-.1z'], ['#5f86ad', 'M-.52-.22H-.34L-.46-.04-.54-.1zM.14-.22H.32L.2-.04.12-.14z']] }
];
const HUE = ['#f8f5ea', '#f5c518', '#2465d6', '#dc3022', '#6d3bb0', '#f07a1a', '#1c8a4b', '#8e2436', '#1c1b22'], hue = i => HUE[i > 8 ? i - 8 : i];
/** A small flat ball, for the strip at the top. */
const mini = (c, i, x, y, r) => sprite(c, 'poolball' + i, [-1.1, -1.1, 2.2, 2.2], x, y, r, k => { k.fillStyle = i > 8 ? '#f8f5ea' : hue(i); k.beginPath(); k.arc(0, 0, 1, 0, TAU); k.fill(); if (i > 8) { k.save(); k.clip(); k.fillStyle = hue(i); k.fillRect(-1, -.56, 2, 1.12); k.restore(); } if (i) { k.fillStyle = '#f8f5ea'; k.beginPath(); k.arc(0, 0, .54, 0, TAU); k.fill(); k.scale(.01, .01); k.fillStyle = '#17151d'; k.font = '800 78px Roboto,system-ui,sans-serif'; k.textAlign = 'center'; k.fillText(i, 0, 28, 100); k.scale(100, 100); } k.strokeStyle = 'rgba(0,0,0,.35)'; k.lineWidth = .08; k.beginPath(); k.arc(0, 0, .97, 0, TAU); k.stroke(); });

/* The balls really roll: each one is a little globe, colored in dot by dot from how it's turned. */
const NUM = 40, digits = new Map(), lamps = new Map();
function digit(i) { let q = digits.get(i); if (!q) { const e = document.createElement('canvas'); e.width = e.height = NUM; const k = e.getContext('2d', { willReadFrequently: true }); k.font = `800 ${i > 9 ? 27 : 31}px Roboto,system-ui,sans-serif`; k.textAlign = 'center'; k.fillText(i, NUM / 2, NUM / 2 + (i > 9 ? 10 : 11)); const d = k.getImageData(0, 0, NUM, NUM).data; q = new Uint8Array(NUM * NUM); for (let j = 0; j < q.length; j++) q[j] = d[j * 4 + 3]; digits.set(i, q); } return q; }
/** For a ball n dots across: which way each dot faces, how light it is, and how much of it is covered. */
function lamp(n) { let q = lamps.get(n); if (q) return q; const r = n / 2 - 1, X = [], Y = [], Z = [], S = [], G = [], A = [], at = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) / r, y = (j + .5 - n / 2) / r, d = Math.hypot(x, y), a = Math.min(1, Math.max(0, (1 - d) * r + .5)); if (!a) continue; const m = Math.min(1, .999 / Math.max(d, .001)), u = x * m, v = y * m, z = Math.sqrt(Math.max(0, 1 - u * u - v * v)), l = Math.max(0, -.42 * u - .5 * v + .757 * z); X.push(u); Y.push(v); Z.push(z); S.push(.42 + .62 * l); G.push(Math.max(0, l - .93) ** 1.5 * 9000); A.push(a * 255); at.push((j * n + i) * 4); } lamps.set(n, q = { X, Y, Z, S, G, A, at }); return q; }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), CREAM = rgb('#fbf8ee'), INK = rgb('#17151d');
/** Paints ball i, turned by m (where its own three axes point), into the picture q. */
function globe(q, i, m) {
  const n = q.width, k = q.k || (q.k = q.getContext('2d')), I = q.I && q.I.width === n ? q.I : q.I = k.createImageData(n, n), d = I.data, l = lamp(n), col = rgb(hue(i)), num = i && digit(i), [a, b, c, e, f, g, h, o, w] = m;
  for (let j = 0; j < l.at.length; j++) {
    const x = l.X[j], y = l.Y[j], z = l.Z[j], u = a * x + b * y + c * z, v = e * x + f * y + g * z, t = h * x + o * y + w * z, s = t < 0 ? -1 : 1; let r = i > 8 && (v > .58 || v < -.58) ? CREAM : col;
    if (i && t * s > .84) { r = CREAM; const nx = ((u * s / .54 + 1) / 2 * NUM) | 0, ny = ((v / .54 + 1) / 2 * NUM) | 0; if (nx >= 0 && ny >= 0 && nx < NUM && ny < NUM) { const z1 = num[ny * NUM + nx] / 255; if (z1) r = z1 > .5 ? INK : CREAM; } } else if (!i && (t * s > .965 || u > .965 || u < -.965 || v > .965 || v < -.965)) r = [214, 52, 40];
    const p = l.at[j], sh = l.S[j], gl = l.G[j]; d[p] = r[0] * sh + gl; d[p + 1] = r[1] * sh + gl; d[p + 2] = r[2] * sh + gl; d[p + 3] = l.A[j];
  }
  k.putImageData(I, 0, 0);
}
/** Rolls a ball by x y, and turns it on the spot by w. */
function turn(m, x, y, w) { const d = Math.hypot(x, y); if (d > 1e-9) { const ux = x / d, uy = y / d, cs = Math.cos(d), sn = Math.sin(d); for (let i = 0; i < 9; i += 3) { const a = m[i] * ux + m[i + 1] * uy, b = m[i + 2], a2 = a * cs + b * sn; m[i + 2] = b * cs - a * sn; m[i] += (a2 - a) * ux; m[i + 1] += (a2 - a) * uy; } } if (w) { const cs = Math.cos(w), sn = Math.sin(w); for (let i = 0; i < 9; i += 3) { const a = m[i], b = m[i + 1]; m[i] = a * cs - b * sn; m[i + 1] = a * sn + b * cs; } } }
/** Brings the number of a resting ball to the top, a bit at a time. False once it's there. */
function face(m, f) { const s = m[8] < 0 ? -1 : 1, x = -m[6] * s, y = -m[7] * s, off = Math.hypot(x, y), t = Math.atan2(m[1] * s, m[0] * s); if (off < .02 && Math.abs(t) < .02) return false; const a = Math.asin(Math.min(1, off)) * f; if (off > 1e-6) turn(m, x / off * a, y / off * a, 0); turn(m, 0, 0, -t * f); return true; }

/** Sunlight on the cloth, as it comes down through the water: bright lines between scattered dots. */
let light = null;
function ripples() {
  if (light) return light; const n = 12, w = W * n, h = L * n, q = rng(11), P = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) P.push([(j - .4 + q() * .8) * 2.4 * n, (i - .4 + q() * .8) * 2.5 * n]); light = document.createElement('canvas'); light.width = w; light.height = h; const k = light.getContext('2d'), I = k.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = Math.round(x / 2.4 / n), i = Math.round(y / 2.5 / n), u = x + Math.sin(y / 9) * 3, v = y + Math.sin(x / 8) * 3; let a = 1e9, e = 1e9; for (let r = Math.max(0, i - 1); r <= Math.min(8, i + 1); r++) for (let c = Math.max(0, j - 1); c <= Math.min(5, j + 1); c++) { const d = Math.hypot(P[r * 6 + c][0] - u, P[r * 6 + c][1] - v); if (d < a) { e = a; a = d; } else if (d < e) e = d; } const z = Math.max(0, 1 - (e - a) / 6), o = (y * w + x) * 4; I.data[o] = 200; I.data[o + 1] = 255; I.data[o + 2] = 240; I.data[o + 3] = z * z * 34; }
  k.putImageData(I, 0, 0); return light;
}

/* ---------- Words ---------- */
const SIDE = ['plain', 'striped'], who = p => FACES[p.wit - 1].name.toLowerCase(), team = (p, t) => p.wit ? t ? 'the ' + who(p) : 'you' : t ? 'the crab' : 'the starfish', Cap = t => t[0].toUpperCase() + t.slice(1);
const why = (p, s) => { const t = 1 - s.t, you = p.wit && !t, a = Cap(team(p, t)); return { white: `${a} potted the white ball.`, air: `${a} didn't hit anything.`, wrong: `${a} hit the wrong ball first.` }[s.foul] || ''; };
function status(p, s, G) {
  if (s.over !== undefined) return ''; const n = rest(s.b); if (G && G.say) return G.say;
  if (p.learn) return s.go ? '' : (s.foul === 'again' ? 'Not quite, so everything goes back. ' : '') + LESSONS[p.learn - 1].say[p.left - s.left];
  if (p.k === 's') { const L1 = `${many(n, 'ball')}, ${many(s.left, 'shot')} left.`; if (s.go) return ''; return (s.foul === 'white' ? 'The white ball fell in, so everything goes back. ' : s.foul === 'order' ? 'Out of order, so that one goes back. ' : s.n && s.got.length > 1 ? `${s.got.length} in one shot! ` : '') + L1 + (p.order ? ` Next is the ${lowest(s.b)}.` : !s.n ? ' Drag to aim, then pull the cue and let go.' : ''); }
  if (s.go) return p.wit && s.t ? `The ${who(p)} takes a shot.` : ''; const me = p.wit ? s.t === 0 : true, mine = s.g === null ? null : s.g ^ s.t, to = mine === null ? 0 : left(s.b, mine), turn = p.wit ? 'Your turn.' : `${Cap(team(p, s.t))}'s turn.`;
  if (!me) return `${s.foul ? why(p, s) + ` The ${who(p)} may put it anywhere.` : s.brk ? `The ${who(p)} breaks.` : s.more ? `The ${who(p)} goes again.` : `The ${who(p)} is lining up a shot.`}`;
  if (s.brk) return `${p.wit ? 'You break' : Cap(team(p, s.t)) + ' breaks'}! Drag to aim, pull the cue down and let go.`;
  const goal = p.k === '9' ? `Hit the ${lowest(s.b)} first.` : mine === null ? 'Pot any ball but the 8 to pick your side.' : to ? `${p.wit ? 'You have' : 'They have'} the ${SIDE[mine]} balls, ${to} to go.` : 'Now the 8 ball, to win!';
  return s.hand ? `${why(p, s)} Drag the white ball anywhere. ${goal}` : `${s.more ? 'Go again!' : turn} ${goal}`;
}
const LOSS = p => ({ 8: `The ${who(p)} wins this frame.`, 9: `The ${who(p)} pots the 9 and wins.` }[p.k]);
function lost(p, s) { if (p.k === 's') return s.over === 1 ? `Out of shots, with ${many(rest(s.b), 'ball')} still on the table.` : ''; if (!p.wit || s.over !== 1) return ''; return (s.early && s.t === 0 ? s.foul === 'white' ? 'The white ball followed the 8 in, and that loses the frame.' : 'The 8 went in too early, and that loses the frame.' : LOSS(p)) + tally(p); }
let book = null; const tally = p => book ? ` That's ${book[0]} for you, ${book[1]} for the ${who(p)}.` : '';

const ME = { hand: .004, arm: 0, looks: 10, ahead: 1, safe: .06, sure: 1 };
/** The next shot of the way that the table was checked with, as long as it's still followed. */
function onWay(p, s) { if (p.k !== 's' || !p.way) return null; let z = start(p); for (const w of p.way) { if (z.left === s.left && JSON.stringify(z.b) === JSON.stringify(s.b)) return w; if (z.left <= s.left || z.over !== undefined) return null; z = judge(p, z, shoot(table(p.wide), z.b, w)); } return null; }
function hint(p, s) {
  if (s.go) return { text: 'Wait until the balls stop.', label: '' }; if (p.wit && s.t) return { text: `It's the ${who(p)}'s turn. Watch where the white ball ends up.`, label: '' };
  let shot = null, at = null, good = false, known; if (known = onWay(p, s)) { shot = known; good = true; } else if (p.k === 's') { const w = run(solve(p, s, { n: 500 })) || s.left < rest(s.b) && run(solve(p, s, { n: 500, all: 1 })); if (w && w.length) { shot = w[0]; good = true; } else { const L1 = pots(table(p.wide), s.b, legal(p, s)); if (L1.length) shot = [L1[0].dx, L1[0].dy, Math.min(TOP, L1[0].need * 1.2), 0, 0]; } }
  if (!shot) { const q = run(think(p, s, ME, rng(p.seed + s.n * 31 >>> 0))); shot = q.shot; at = q.at; }
  const b = s.b.slice(); if (at) b[0] = at; const q = shoot(table(p.wide), b, shot), got = q.down.filter(i => i), u = push(shot[2]), how = s.brk ? 'Hit it hard.' : `${u < .3 ? 'Softly' : u < .5 ? 'At medium strength' : u < .75 ? 'Firmly' : 'Hard'}${shot[4] > .3 ? ', hitting the white ball high' : shot[4] < -.3 ? ', hitting the white ball low' : ''}${Math.abs(shot[3]) > .3 ? `, ${shot[3] > 0 ? 'right' : 'left'} of the middle` : ''}.`;
  const text = s.brk ? 'Break them up from here. ' + how : got.length ? `${got.length > 1 ? `The ${got.join(' and the ')} can go in together.` : `The ${got[0]} can go in here.`} ${how}` : q.first > 0 ? `There's no good pot. Just hit the ${q.first} and leave nothing easy.` : 'Tricky! Try it off a cushion.';
  return { text: (p.k === 's' && !good && got.length ? 'I can\'t see a sure way to clear it anymore, but: ' : '') + text, label: 'Aim it for me', m: { got, at: q.at }, act: z => { z.aim = [...shot.map(v => +v.toFixed(6))]; if (at) z.b[0] = at; } };
}

function view(G) {
  const { p, lv, el } = G, T = table(p.wide), tall = !G.tall || Math.min(1 / 15.6, G.tall / 24.3) >= Math.min(1 / 24.6, G.tall / 15.3), BW = tall ? 15.6 : 24.6, BH = tall ? 24.3 : 15.3, OX = 2.75, OY = 3.95, TW = tall ? W : L, TH = tall ? L : W, BAR = OX + TW + 1.28, S = () => G.s;
  const FULL = TH - 3.2, TOPY = OY + 1.6; // how far the cue is pulled for a full shot
  if (p.k !== 's' && p.wit) book = (G.rec.duels = G.rec.duels || {})[lv] = G.rec.duels[lv] || [0, 0]; else book = null;
  const put = (x, y) => tall ? [OX + x, OY + y] : [OX + L - y, OY + x], take = (x, y) => tall ? [x - OX, y - OY] : [y - OY, L - (x - OX)], way = (x, y) => tall ? [x, y] : [-y, x];
  let aim = null, power = 0, spin = [0, 0], mark = null, mode = null, open = false, last = null, sim = null, t0 = 0, shown = 0, raf = 0, before = 0, job = null, plan = null, slide = null, given = null, seen = null, keyed = false, last1 = null, spook = null; /* last1 = the last shot, to play it again */ const M = [], pics = [], drops = [];
  const mine = () => !G.won && !S().go && !sim && !slide && (!p.wit || S().t === 0) && S().over === undefined, now = () => performance.now(), still = ZOG.still();
  const r0 = rng(p.seed >>> 0 || 7); for (let i = 0; i < 16; i++) { M[i] = [1, 0, 0, 0, 1, 0, 0, 0, 1]; pics[i] = null; }
  /** Point at the easiest ball to begin with, so the line is never off somewhere silly. */
  function settleAim() { const s = S(), b = s.b; if (s.aim && s.aim !== given) { given = s.aim; const [x, y, v, a, e] = given; aim = [x, y]; spin = [a, e]; mark = push(v); last = s.n; G.say = 'All lined up. Pull the cue down to the yellow mark and let go.'; return; } if (aim && (last === s.n || p.learn && s.foul === 'again')) { last = s.n; return; } if (last !== s.n) G.say = ''; last = s.n; mark = null; if (!s.aim) spin = [0, 0]; if (s.brk) { aim = [0, -1]; return; } const can = legal(p, s).map(i => b[i]), c = b[0]; can.sort((a, e) => (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 - (e[0] - c[0]) ** 2 - (e[1] - c[1]) ** 2); const q = can.find(q => clear(b, c[0], c[1], q[0], q[1], b.indexOf(q), 0)) || can[0]; if (q) { const x = q[0] - c[0], y = q[1] - c[1], d = Math.hypot(x, y); aim = [x / d, y / d]; } else aim = [0, -1]; }

  const holeAt = k => [T.H[k][0] + (k < 4 ? 0 : k === 4 ? .15 : -.15), T.H[k][1]];
  /* The table, with everything on it that doesn't move. */
  const block = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const scene = ZOG.layer(BW, BH, c => {
    const box = (...a) => block(c, ...a), X = OX - 1.1, Y = OY - 1.1, ww = TW + 2.2, hh = TH + 2.2;
    box(X - .06, Y + .08, ww + .12, hh + .1, 1.1, 'rgba(3,20,28,.45)'); const wood = c.createLinearGradient(0, Y, 0, Y + hh); wood.addColorStop(0, '#a8734a'); wood.addColorStop(1, '#7d4f33'); box(X, Y, ww, hh, 1, wood); c.save(); c.beginPath(); c.roundRect(X, Y, ww, hh, 1); c.clip(); c.strokeStyle = 'rgba(60,30,16,.35)'; c.lineWidth = .05; const r = rng(4); for (let i = 0; i < 46; i++) { const u = r() * hh, a = r() * 6, w = 2 + r() * 9, x = X + r() * ww; c.beginPath(); c.moveTo(x, Y + u); c.bezierCurveTo(x + w / 3, Y + u + .1, x + w / 2, Y + u - .12, x + w, Y + u + Math.sin(a) * .1); c.stroke(); } c.restore(); c.strokeStyle = 'rgba(255,226,180,.35)'; c.lineWidth = .07; c.beginPath(); c.roundRect(X + .1, Y + .1, ww - .2, hh - .2, .92); c.stroke();
    c.save(); if (tall) c.translate(OX, OY); else { c.translate(OX + L, OY); c.rotate(Math.PI / 2); }
    const cloth = c.createRadialGradient(5, 9.5, 1, 5, 9.5, 12); cloth.addColorStop(0, '#24a39a'); cloth.addColorStop(1, '#137a7c'); c.fillStyle = '#0c5358'; c.fillRect(-.42, -.42, W + .84, L + .84); c.fillStyle = cloth; c.fillRect(0, 0, W, L);
    c.save(); c.beginPath(); c.rect(0, 0, W, L); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(ripples(), 0, 0, W, L); c.restore();
    c.strokeStyle = 'rgba(235,255,250,.28)'; c.lineWidth = .06; c.beginPath(); c.moveTo(0, KITCHEN); c.lineTo(W, KITCHEN); c.stroke(); c.fillStyle = 'rgba(235,255,250,.4)'; for (const [x, y] of [HEAD, FOOT]) { c.beginPath(); c.arc(x, y, .1, 0, TAU); c.fill(); }
    for (let k = 0; k < 6; k++) { const [x, y] = holeAt(k), z = k < 4 ? .88 : .74; c.fillStyle = '#f2b6a0'; c.beginPath(); c.arc(x, y, z + .13, 0, TAU); c.fill(); c.fillStyle = '#d98c78'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * (z + .07), y + Math.sin(a) * (z + .07), .045, 0, TAU); c.fill(); } const g = c.createRadialGradient(x, y - .1, .1, x, y, z); g.addColorStop(0, '#02090d'); g.addColorStop(1, '#0a2028'); c.fillStyle = g; c.beginPath(); c.arc(x, y, z, 0, TAU); c.fill(); }
    // cushions, each with a light edge where the balls bounce
    const { c: a, m } = T, rail = P => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }; for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const at = (x, y) => [fx ? W - x : x, fy ? L - y : y]; for (const [col, w] of [['#0f686b', .5], ['#2fbcae', .13]]) { c.fillStyle = col; const e = w * .77; rail([at(0, a), at(0, MID - m), at(-w, MID - m + w * .21), at(-w, a - e)]); rail([at(a, 0), at(W / 2 + .01, 0), at(W / 2 + .01, -w), at(a - e, -w)]); } }
    c.fillStyle = '#fbe9cf'; for (const u of [1, 2, 3, 5, 6, 7]) for (const x of [-.8, W + .8]) { c.beginPath(); c.arc(x, L * u / 8, .1, 0, TAU); c.fill(); } for (const u of [1, 2, 3]) for (const y of [-.8, L + .8]) { c.beginPath(); c.arc(W * u / 4, y, .1, 0, TAU); c.fill(); } c.restore();
    // the wheel for fine aiming, and the slot for the cue
    box(.35, OY + 1.2, 1.05, TH - 2.4, .5, '#0a2c3b'); box(BAR + .1, OY + .1, 1.25, TH - .2, .6, '#0a2c3b'); for (let i = 1; i < 10; i++) { c.fillStyle = i > 7 ? '#ff8a5c' : i > 4 ? '#ffc75a' : '#6fd3c4'; c.globalAlpha = .55; c.fillRect(BAR + .22, TOPY + FULL * i / 10, .2, .07); c.globalAlpha = 1; }
  });
  /* Who's playing, and what's left. */
  const strip = ZOG.layer(BW, BH, c => {
    c.clearRect(0, 0, BW, BH); const s = S(), box = (...a) => block(c, ...a);
    const seat = (t, x, w) => { const on = s.over === undefined ? s.t === t : s.over === t, right = t === 1; box(x, .25, w, 2.2, .55, on ? '#fff3d6' : '#17536a'); const ink = on ? '#3b2410' : '#d7eef2', fx = right ? x + w - 1 : x + 1; stamp(c, p.wit ? t ? FACES[p.wit - 1].art : STAR : t ? FACES[1].art : STAR, fx, 1.36, .84); const name = p.wit ? t ? FACES[p.wit - 1].name : 'You' : t ? 'Crab' : 'Starfish', size = Math.min(.8, (w - 2.3) / girth(name)); caption(c, name, right ? fx - 1.05 - girth(name) * size : fx + 1.05, .88, size, ink, null, 'left');
      const k = s.g === null ? null : s.g ^ t; let L1 = []; if (p.k === '8') L1 = k === null ? [] : Array.from({ length: 7 }, (_, i) => i + 1 + k * 8).filter(i => s.b[i]); if (p.k === '8' && k !== null && !L1.length) L1 = [8]; const step = Math.min(.74, (w - 2.15) / 7); if (p.k === '8' && k === null) caption(c, s.brk ? '' : 'open table', right ? fx - 1.05 - girth('open table') * .56 : fx + 1.05, 1.82, .56, ink, null, 'left'); if (p.k === '9') { const t9 = 'to 9'; if (on) L1 = [lowest(s.b)].filter(i => i > 0); if (on && L1.length && t9) { mini(c, L1[0], right ? fx - 1.42 : fx + 1.42, 1.79, .42); caption(c, 'first', right ? fx - 2 - girth('first') * .56 : fx + 2, 1.82, .56, ink, null, 'left'); } } else L1.forEach((i, j) => mini(c, i, right ? fx - 1.35 - j * step : fx + 1.35 + j * step, 1.79, step * .49)); };
    const mid = BW / 2; if (p.k === 's') { box(.35, .25, mid - 1.75, 2.2, .55, '#17536a'); caption(c, 'Shots', 2.15, .86, .62, '#a9d6de', null); for (let i = 0; i < p.left; i++) { const u = .95 + (i % 4) * .8 - 0, z = p.left > 4 ? 1.55 + (i >> 2) * .56 : 1.75; c.fillStyle = i < s.left ? '#ffc75a' : 'rgba(255,255,255,.14)'; c.beginPath(); c.roundRect(u - .18, z - (p.left > 4 ? .2 : .3), .42, p.left > 4 ? .4 : .6, .1); c.fill(); }
      caption(c, String(Math.max(0, s.left)), mid - 2.4, 1.38, 1.2, '#fff', null); box(mid + 1.4, .25, BW - mid - 1.75, 2.2, .55, '#17536a'); const N = p.b.length - 1, st = Math.min(.86, (BW - mid - 2.3) / Math.min(N, 5)); for (let i = 1; i <= N; i++) { const row = N > 5 ? (i - 1) / 4 | 0 : 0, col = N > 5 ? (i - 1) % 4 : i - 1, cols = N > 5 ? Math.min(4, N - row * 4) : N, x = mid + 1.4 + (BW - mid - 1.75) / 2 + (col - (cols - 1) / 2) * st * (N > 5 ? 1.15 : 1), y = N > 5 ? .86 + row : 1.36; c.globalAlpha = s.b[i] ? 1 : .18; mini(c, i, x, y, N > 5 ? .4 : .42); c.globalAlpha = 1; } }
    else { const w = mid - 1.5; seat(0, .3, w); seat(1, mid + 1.2, w); }
  });
  const ring = (c, x, y, r, col, w = .08) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }, line = (c, x0, y0, x1, y1, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  /** Follows the white ball until it meets something. */
  function trace(b, x, y, dx, dy) {
    let best = 99, i = -1; for (let k = 1; k < b.length; k++) if (b[k]) { const ex = b[k][0] - x, ey = b[k][1] - y, u = ex * dx + ey * dy, h = ex * ex + ey * ey - u * u; if (u > 0 && h < D * D) { const d = u - Math.sqrt(D * D - h); if (d > -.01 && d < best) { best = Math.max(0, d); i = k; } } }
    const tx = dx > 1e-9 ? (W - R - x) / dx : dx < -1e-9 ? (R - x) / dx : 99, ty = dy > 1e-9 ? (L - R - y) / dy : dy < -1e-9 ? (R - y) / dy : 99, e = Math.min(tx, ty); return e < best ? { d: Math.max(0, e), i: -1, flip: tx < ty ? 0 : 1 } : { d: best, i };
  }
  function guide(c, b, [dx, dy], can, dim) {
    let [x, y] = b[0], q = trace(b, x, y, dx, dy); const P = (u, v) => put(u, v), draw = (x0, y0, x1, y1, col, w) => line(c, ...P(x0, y0), ...P(x1, y1), col, w); let ex = x + dx * q.d, ey = y + dy * q.d; if (q.d > R) draw(x + dx * R, y + dy * R, ex, ey, dim ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.8)', .07);
    if (q.i < 0) { if (p.line > 2 && !dim) { const nx = q.flip ? dx : -dx, ny = q.flip ? -dy : dy, z = trace(b, ex, ey, nx, ny); ring(c, ...P(ex, ey), R, 'rgba(255,255,255,.5)', .06); draw(ex, ey, ex + nx * Math.min(z.d, 5), ey + ny * Math.min(z.d, 5), 'rgba(255,255,255,.4)', .06); } else ring(c, ...P(ex, ey), R, 'rgba(255,255,255,.6)', .06); return; }
    const ok = can.includes(q.i), [bx, by] = b[q.i], ux = (bx - ex) / D, uy = (by - ey) / D; ring(c, ...P(ex, ey), R - .03, ok ? '#fff' : '#ff6a5c', .08); if (!ok) { const [a, e] = P(ex, ey); line(c, a - .2, e - .2, a + .2, e + .2, '#ff6a5c', .1); line(c, a - .2, e + .2, a + .2, e - .2, '#ff6a5c', .1); } if (dim) return;
    const far = [0, 0, 1.5, 5][p.line], z = far ? Math.min(far, trace(b.map((v, i) => i === q.i || !i ? 0 : v), bx, by, ux, uy).d) : 0; if (z > 0) draw(bx + ux * R, by + uy * R, bx + ux * (R + z), by + uy * (R + z), ok ? '#ffe27a' : 'rgba(255,255,255,.4)', .09); if (p.line > 2) { const k = dx * ux + dy * uy, tx = dx - ux * k, ty = dy - uy * k, d = Math.hypot(tx, ty); if (d > .12) draw(ex + tx / d * R, ey + ty / d * R, ex + tx / d * (R + 2.2 * d), ey + ty / d * (R + 2.2 * d), 'rgba(255,255,255,.55)', .06); }
  }
  /** In a lesson: a dotted white ball where yours has to end up, the way there if it's not straight, and where the other ball goes. */
  function haunt(c, b, q) {
    const P = put, dots = L => { c.save(); c.setLineDash([.02, .3]); c.lineCap = 'round'; c.strokeStyle = '#ffe27a'; c.lineWidth = .12; c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(...P(x, y)) : c.moveTo(...P(x, y))); c.stroke(); c.restore(); };
    if (q.bends.length) dots([b[0], ...q.bends, [q.x, q.y]]); if (q.k >= 0) dots([b[q.i], holeAt(q.k)]); const [x, y] = P(q.x, q.y); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.save(); c.setLineDash([.16, .12]); ring(c, x, y, R + .02, '#ffe27a', .1); c.restore();
  }
  /** The cue, from where its tip is. */
  const cue = (c, x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(0,20,28,.25)'; c.beginPath(); c.moveTo(0, .16); c.lineTo(9.6, .42); c.lineTo(9.6, .02); c.lineTo(0, .04); c.fill(); for (const [col, x0, x1] of [['#7fd6e8', 0, .16], ['#fdf3dc', .16, .5], ['#e9b872', .5, 6.2], ['#6b35a0', 6.2, 9.3], ['#fdf3dc', 6.1, 6.35], ['#3b1d5c', 9.3, 9.6]]) { const h = u => .085 + u * .017; c.fillStyle = col; c.beginPath(); c.moveTo(x0, -h(x0)); c.lineTo(x1, -h(x1)); c.lineTo(x1, h(x1)); c.lineTo(x0, h(x0)); c.fill(); } c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(.5, -.06); c.lineTo(9.3, -.17); c.lineTo(9.3, -.09); c.lineTo(.5, -.02); c.fill(); c.restore(); };
  const ball = (c, i, x, y, z = 1, dark = 0) => { const n = Math.min(72, Math.max(12, Math.ceil(c.getTransform().a * D) + 2)); let q = pics[i]; if (!q || q.width !== n) { q = pics[i] = document.createElement('canvas'); q.width = q.height = n; q.new = true; } if (q.new) { globe(q, i, M[i]); q.new = false; } const e = R * z * n / (n - 2); if (dark) c.globalAlpha = 1 - dark; c.drawImage(q, x - e, y - e, e * 2, e * 2); c.globalAlpha = 1; };

  const paint = ZOG.sketch(G, BW, BH, c => {
    const s = S(), t = now(), b = s.b; c.clearRect(0, 0, BW, BH); scene(c); strip(c, [s.n, s.t, s.left, s.over, s.g, s.brk ? 1 : 0].join()); const at = i => { if (sim) { const q = sim, k = Math.max(0, q.t - shown); return q.on[i] ? put(q.X[i] - q.U[i] * k, q.Y[i] - q.V[i] * k) : null; } if (!i && slide) { const u = Math.min(1, (t - slide.t) / 450), e = u * u * (3 - 2 * u); return put(slide.a[0] + (slide.b[0] - slide.a[0]) * e, slide.a[1] + (slide.b[1] - slide.a[1]) * e); } return b[i] ? put(...b[i]) : null; };
    for (const d of drops) { const u = (t - d.t) / 260; if (u < 1) { const [x0, y0] = put(d.x, d.y), [x1, y1] = put(...holeAt(d.k)), e = Math.min(1, u * 1.6); ball(c, d.i, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, 1 - u * .45, Math.max(0, u * 1.1 - .3)); } }
    const me = mine(), can = !sim && !s.go && s.over === undefined ? legal(p, s) : []; if (me && (p.k === '9' || p.order)) for (const i of can) if (b[i]) ring(c, ...at(i), R + .14, 'rgba(255,226,122,.9)', .09);
    const h = me && G.hint && G.hint.m; if (h) { for (const i of h.got) if (b[i]) { ring(c, ...at(i), R + .22, '#ffe27a', .13); const k = h.at && h.at[i]; if (k) ring(c, ...put(...holeAt(k[0])), k[0] < 4 ? .96 : .82, '#ffe27a', .18); } }
    if (me && p.learn && b[0] && !LESSONS[p.learn - 1].bare) { if (!spook || spook.n !== s.n) spook = { n: s.n, q: ghost(p, s) }; if (spook.q) haunt(c, b, spook.q); }
    if (me && b[0] && aim) guide(c, b, aim, can); else if (plan && !slide && !sim) guide(c, b, plan.shot, can, true);
    for (let i = 0; i < b.length; i++) { const q = at(i); if (q) sprite(c, 'poolshade', [-1.3, -1.3, 2.6, 2.6], q[0] + .1, q[1] + .16, R, k => { const g = k.createRadialGradient(0, 0, .5, 0, 0, 1.25); g.addColorStop(0, 'rgba(0,25,30,.5)'); g.addColorStop(1, 'rgba(0,25,30,0)'); k.fillStyle = g; k.fillRect(-1.3, -1.3, 2.6, 2.6); }); }
    for (let i = b.length - 1; i >= 0; i--) { const q = at(i); if (q) ball(c, i, ...q); }
    if (me && s.hand && b[0]) { const [x, y] = at(0), u = still ? 0 : Math.sin(t / 260) * .06; ring(c, x, y, R + .28 + u, '#fff', .07); for (let i = 0; i < 4; i++) { const a = i * TAU / 4, d = R + .5 + u; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + Math.cos(a) * (d + .26), y + Math.sin(a) * (d + .26)); c.lineTo(x + Math.cos(a + .42) * d, y + Math.sin(a + .42) * d); c.lineTo(x + Math.cos(a - .42) * d, y + Math.sin(a - .42) * d); c.fill(); } }
    const D0 = me ? aim : plan && !slide && !sim ? plan.shot : null; if (D0 && b[0] && mode !== 'white') { const [x, y] = at(0), [dx, dy] = way(D0[0], D0[1]), back = R + .22 + (me ? power * 3.2 : plan.pull * 3.2); cue(c, x - dx * back, y - dy * back, Math.atan2(-dy, -dx)); }
    // the slot on the right with its cue, the wheel on the left and the ball in the middle
    const X = BAR + .72, y0 = TOPY + power * FULL; if (power > 0) { c.fillStyle = power > .75 ? '#ff7a4d' : power > .4 ? '#ffc04a' : '#55c9b8'; c.globalAlpha = .55; c.beginPath(); c.roundRect(BAR + .1, OY + .1, 1.25, y0 - OY - .1, .6); c.fill(); c.globalAlpha = 1; } c.save(); c.beginPath(); c.roundRect(BAR + .1, OY + .1, 1.25, TH - .2, .6); c.clip(); c.globalAlpha = me ? 1 : .35; c.save(); c.translate(X, y0 - .9); c.scale(1.5, 1.5); cue(c, 0, 0, Math.PI / 2); c.restore(); c.restore();
    const pull = me && p.learn && !LESSONS[p.learn - 1].bare && spook && spook.q ? push(s.left === p.left ? p.way[0][2] : 14) : mark; if (me && pull !== null) { const y = TOPY + pull * FULL; c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(BAR - .12, y - .3); c.lineTo(BAR + .4, y); c.lineTo(BAR - .12, y + .3); c.fill(); }
    if (power > 0) caption(c, Math.round(power * 100), OX + TW / 2, OY + TH / 2, 1.5, 'rgba(255,255,255,.9)', 'rgba(4,40,48,.55)');
    c.save(); c.beginPath(); c.roundRect(.35, OY + 1.2, 1.05, TH - 2.4, .5); c.clip(); c.globalAlpha = me ? 1 : .35; const an = aim ? Math.atan2(aim[1], aim[0]) * 50 : 0; for (let i = -1; i < TH; i++) { const y = OY + 1.2 + i + ((an % 1) + 1) % 1; c.fillStyle = '#3e8ea3'; c.fillRect(.35, y, 1.05, .12); } const g = c.createLinearGradient(0, OY + 1.2, 0, OY + TH - 1.2); g.addColorStop(0, 'rgba(4,22,31,.85)'); g.addColorStop(.5, 'rgba(4,22,31,0)'); g.addColorStop(1, 'rgba(4,22,31,.85)'); c.fillStyle = g; c.fillRect(.35, OY + 1.2, 1.05, TH - 2.4); c.restore();
    const bx = BW / 2, orb = (x, y, r) => { dot(c, '#d9d2bd', x, y, r); dot(c, '#fbf8ee', x - r * .06, y - r * .08, r * .9); dot(c, '#d63428', x + spin[0] * r * .62, y - spin[1] * r * .62, r * .2); }; c.globalAlpha = me ? 1 : .45; orb(bx, 1.35, 1); c.globalAlpha = 1;
    if (open) { c.fillStyle = 'rgba(4,30,40,.72)'; c.fillRect(0, 2.7, BW, BH - 2.7); const y = OY + TH / 2; orb(bx, y, 3.6); ring(c, bx, y, 3.6 * .62, 'rgba(20,60,70,.25)', .06); line(c, bx - 2.2, y, bx + 2.2, y, 'rgba(20,60,70,.2)', .05); line(c, bx, y - 2.2, bx, y + 2.2, 'rgba(20,60,70,.2)', .05); caption(c, 'Where the cue hits the white ball', bx, y - 4.5, +ZOG.fitted('Where the cue hits the white ball', 12.5, .85)); caption(c, 'High: keeps rolling. Low: comes back.', bx, y + 4.5, +ZOG.fitted('High: keeps rolling. Low: comes back.', 12.5, .75), '#bfeaf0'); }
  });

  /* Everything that moves: the shot, the white ball being placed, and numbers turning to the top. */
  function loop(t) {
    raf = 0; if (!el.contains(cv)) return; if (!G.alive()) { before = 0; if (sim || slide || plan || job) raf = requestAnimationFrame(loop); return; } const dt = before ? Math.min(.05, (t - before) / 1000) : 1 / 60; before = t; let busy = false;
    if (slide) { busy = true; if (now() - slide.t >= 450) { S().b[0] = slide.b.slice(); slide = null; if (plan) plan.t = now(); } }
    if (plan && !slide && !sim) { busy = true; const u = (now() - plan.t) / plan.ms; plan.pull = u < .45 ? 0 : Math.min(1, (u - .45) / .4) * push(plan.shot[2]); if (u >= 1) { const { shot } = plan; plan = null; G.commit(s => { s.go = shot; }); return; } }
    if (sim) { busy = true; const q = sim; let fast = 0; for (let i = 0; i < q.U.length; i++) if (q.go[i]) fast = Math.max(fast, Math.abs(q.U[i]) + Math.abs(q.V[i])); shown += dt * (1.9 - .8 * Math.min(1, fast / 12)); // slow balls are hurried along a little, without ever seeming to speed up
      let more = true; const x0 = Array.from(q.X), y0 = Array.from(q.Y); while (more && q.t < shown) more = q.step(); for (q.ears = q.ears || 0; q.ears < q.hits.length; q.ears++) { const [, v, rail] = q.hits[q.ears], n = Math.min(1.2, v / 22); if (n > .02) ZOG.noise(rail ? 'cushion' : 'clack', .12 + n, 1); } for (let i = 0; i < q.X.length; i++) if (q.X[i] !== x0[i] || q.Y[i] !== y0[i]) { const [a, e] = way(q.X[i] - x0[i], q.Y[i] - y0[i]); let d = 1; const go = Math.hypot(q.U[i], q.V[i]), roll1 = Math.hypot(q.P[i], q.Q[i]); if (go > .5) { const f = (q.P[i] * q.U[i] + q.Q[i] * q.V[i]) / (go * go); d = Math.max(-2, Math.min(2, f)); } if (roll1 || d === 1) turn(M[i], a / R * d, e / R * d, q.E[i] / R * dt); if (pics[i]) pics[i].new = true; }
      while (drops.n < q.down.length) { const i = q.down[drops.n++], [k, x, y] = q.at[i]; drops.push({ i, k, x, y, t: now() }); ZOG.noise('pocket'); }
      if (!more && q.film) return stop();
      if (!more) { sim = null; const o = judge(p, S(), q); o.aim = null; for (let i = 0; i < o.b.length; i++) if (o.b[i] && !q.on[i]) { M[i] = [1, 0, 0, 0, 1, 0, 0, 0, 1]; if (pics[i]) pics[i].new = true; } if (o.over !== undefined && book) book[o.over]++; if (o.foul !== 'again') aim = null; G.commit(s => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, o); }); if (!raf) go(); return; } }
    else { let any = false; for (let i = 0; i < S().b.length; i++) if (S().b[i] && face(M[i], still ? 1 : 1 - .0001 ** dt)) { any = true; if (pics[i]) pics[i].new = true; } if (any) busy = true; }
    if (drops.length && now() - drops[drops.length - 1].t < 300) busy = true; if (mine() && S().hand && !still) busy = true; if (job) busy = true; paint(); if (busy) raf = requestAnimationFrame(loop); else before = 0;
  }
  /** The last shot once more, whoever played it. A tap stops it. */
  function rerun() { sim = roll(T, last1.b).strike(last1.shot); sim.film = 1; shown = 0; before = 0; drops.length = 0; drops.n = 0; ZOG.noise('knock', .4 + Math.min(1, last1.shot[2] / TOP), 1.3); G.draw(); }
  function stop() { sim = null; drops.length = 0; for (let i = 0; i < pics.length; i++) if (pics[i]) pics[i].new = true; G.draw(); go(); }
  const cv = el.firstChild, go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  /** The rival thinks a little at a time, so nothing freezes. */
  function ponder() {
    const s = S(); if (!p.wit || s.t !== 1 || s.go || s.over !== undefined || G.won || plan || job && job.n === s.n) return; const J = job = { n: s.n }, t = now(), q = think(p, s, RIVALS[p.wit - 1], rng(p.seed + s.n * 7919 >>> 0));
    const step = () => { if (job !== J || !el.contains(cv) || G.won) return; if (!G.alive()) return void setTimeout(step, 300); const end = now() + 8; let v; do v = q.next(); while (!v.done && now() < end); if (!v.done) return void setTimeout(step, 0); const wait = 500 - (now() - t); setTimeout(() => { if (job !== J || !el.contains(cv) || G.won) return; job = null; const { shot, at } = v.value; if (at) slide = { a: S().b[0].slice(), b: at, t: now() }; plan = { shot, t: now(), ms: 1150, pull: 0 }; go(); }, Math.max(0, wait)); }; setTimeout(step, 30);
  }
  const fire = () => { const u = power, s = S(); power = 0; if (!mine() || u < .02 || !aim) { paint(); return; } const shot = [+aim[0].toFixed(7), +aim[1].toFixed(7), +speed(u).toFixed(3), +spin[0].toFixed(3), +spin[1].toFixed(3)]; G.hint = null; mark = null; G.say = ''; G.commit(z => { z.go = shot; z.aim = null; }); void s; };
  const nudge = a => { const [x, y] = turned(aim[0], aim[1], Math.tan(a)); aim = [x, y]; G.say = ''; }, zone = (x, y) => open ? 'spin' : x > BAR - .35 && y > OY - 1 ? 'power' : x < 1.65 && y > OY - 1 ? 'wheel' : Math.hypot(x - BW / 2, y - 1.35) < 1.25 ? 'orb' : y > OY - 1 ? 'table' : '', near = (x, y) => { const [a, e] = take(x, y), w = S().b[0]; return S().hand && w && Math.hypot(a - w[0], e - w[1]) < 1.7; };
  const setSpin = (x, y) => { let a = (x - BW / 2) / (3.6 * .62), e = -(y - OY - TH / 2) / (3.6 * .62); const d = Math.hypot(a, e); if (d > 1) { a /= d; e /= d; } if (d < .12) a = e = 0; spin = [a, e]; };
  const say = t => { G.say = t; const h = G.hint; G.live(); G.hint = h; };
  return {
    w: BW, h: BH, again: { on: () => !!last1 && !sim && !slide && !plan && !job && !S().go, go: rerun },
    draw() { const s = S(); if (s !== seen) { seen = s; sim = plan = job = slide = aim = null; drops.length = 0; power = 0; open = false; last = null; M.forEach((m, i) => { M[i] = [1, 0, 0, 0, 1, 0, 0, 0, 1]; if (pics[i]) pics[i].new = true; }); } if (s.go) { if (!sim) { plan = null; job = null; last1 = { b: s.b.map(q => q && q.slice()), shot: s.go }; sim = roll(T, s.b).strike(s.go); ZOG.noise('knock', .4 + Math.min(1, s.go[2] / TOP), 1.3); shown = 0; drops.length = 0; drops.n = 0; } } else if (s.over === undefined) { if (mine()) settleAim(); else if (s.t !== 1 || !p.wit) settleAim(); } paint(); go(); ponder(); },
    tap(x, y) {
      if (sim && sim.film) return stop(); if (!mine()) return; const z = zone(x, y); if (z === 'spin') { if (Math.hypot(x - BW / 2, y - OY - TH / 2) < 3.7) setSpin(x, y); else open = false; return paint(); } if (z === 'orb') { open = true; return paint(); } if (z === 'power') return say('Pull the cue down, then let go to shoot. Push it back up if you change your mind.'); if (z === 'wheel') return say('Slide up or down here to aim very precisely.'); if (z !== 'table' || near(x, y)) return;
      const [a, e] = take(x, y), b = S().b, w = b[0]; let to = [a, e]; for (let i = 1; i < b.length; i++) if (b[i] && Math.hypot(b[i][0] - a, b[i][1] - e) < .75) to = b[i]; const dx = to[0] - w[0], dy = to[1] - w[1], d = Math.hypot(dx, dy); if (d > R) { aim = [dx / d, dy / d]; G.say = ''; paint(); }
    },
    drag(x, y, x0, y0, first) {
      if (!mine()) return false; if (first) { mode = zone(x0, y0); if (mode === 'table' && near(x0, y0)) mode = 'white'; last = S().n; this.at = [x0, y0]; if (mode === 'orb') { open = true; mode = ''; } } if (!mode) { paint(); return true; } const [px, py] = this.at; this.at = [x, y];
      if (mode === 'power') { power = Math.max(0, Math.min(1, (y - y0) / FULL)); keyed = false; } else if (mode === 'wheel') nudge((y - py) * -.018); else if (mode === 'spin') setSpin(x, y);
      else if (mode === 'white') { const [a, e] = take(x, y), s = S(), q = spot(s.b, Math.max(R, Math.min(W - R, a)), Math.max(R, Math.min(L - R, e)), 0); s.b[0] = q; } else { const [wx, wy] = put(...S().b[0]), ax = px - wx, ay = py - wy, bx = x - wx, by = y - wy, d = Math.max(3, Math.hypot(ax, ay)) * Math.max(3, Math.hypot(bx, by)); nudge(Math.asin(Math.max(-1, Math.min(1, (ax * by - ay * bx) / d)))); }
      paint(); return true;
    },
    drop() { const m = mode; mode = null; if (m === 'power') return fire(); if (m === 'white') { aim = null; last = -1; settleAim(); } paint(); },
    key(k) {
      if (sim && sim.film && (k === ' ' || k === 'Enter')) { stop(); return true; } if (!mine() || !aim) return false; const move = S().hand && { w: [0, -.25], s: [0, .25], a: [-.25, 0], d: [.25, 0] }[k.toLowerCase()];
      if (move) { const s = S(), [x, y] = s.b[0], [a, e] = tall ? move : [move[1], -move[0]]; s.b[0] = spot(s.b, Math.max(R, Math.min(W - R, x + a)), Math.max(R, Math.min(L - R, y + e)), 0); paint(); return true; }
      if (k === 'Tab' || /^[eq]$/i.test(k)) { const s = S(), [x, y] = s.b[0], at = Math.atan2(aim[1], aim[0]), way1 = /^q$/i.test(k) ? -1 : 1, O = legal(p, s).filter(i => s.b[i]).map(i => { const a = Math.atan2(s.b[i][1] - y, s.b[i][0] - x), d = ((a - at) * way1 % TAU + TAU) % TAU; return [d < .002 || d > TAU - .002 ? TAU : d, a]; }).sort((q, z) => q[0] - z[0])[0]; if (O) { aim = [Math.cos(O[1]), Math.sin(O[1])]; G.say = ''; } paint(); return true; } // on to the next ball, going round
      const turns = { ArrowLeft: ZOG.shift ? -.12 : -.012, ArrowRight: ZOG.shift ? .12 : .012, ',': -.002, '.': .002 }[k]; if (turns) nudge(turns); else if (k === 'ArrowUp' || k === 'ArrowDown') { power = Math.max(0, Math.min(1, power + (k === 'ArrowDown' ? .04 : -.04))); keyed = true; } else if (k === 'Enter' || k === ' ') { if (keyed && power) { keyed = false; fire(); } return true; } else return false; paint(); return true;
    }
  };
}
const drawing = `<rect width="120" height="90" fill="#0f5266"/><path d="M0 0H120V20Q92 30 60 22T0 26z" fill="#17677c"/><path d="M8 90Q6 74 12 64 16 76 13 90zM104 90Q100 70 108 58 114 74 110 90z" fill="#2f9a77"/><path d="M0 58H120V90H0z" fill="#8a5a3a"/><path d="M0 63H120V90H0z" fill="#1c948d"/><path d="M0 63H120V65.5H0z" fill="#37c4b4"/><ellipse cx="60" cy="92" rx="70" ry="16" fill="#24a79c"/><g transform="translate(78 41) scale(25)">${ZOG.svg(FACES[3].art)}</g><path d="M26 85L101 51l2 3.4L27 87z" fill="#e9b872"/><path d="M78 61.500L101 51l2 3.400-24 10.600z" fill="#6b35a0"/><path d="M26 85l1 2 3-1.300-.9-2z" fill="#7fd6e8"/><path d="M84 55q6-3 9 1 2 5-3 6-6 1-8-2z" fill="#8f4fd0"/><circle cx="17" cy="80" r="8.500" fill="#f8f5ea"/><circle cx="14.500" cy="77" r="2.600" fill="#fff"/><g transform="translate(37 68)"><circle r="9" fill="#1c1b22"/><circle cx="-1" cy="-1" r="4.800" fill="#f8f5ea"/><text x="-1" y="1.700" font-size="7.600" font-weight="800" text-anchor="middle" fill="#17151d">8</text><circle cx="-4.500" cy="-5" r="1.500" fill="#fff" opacity=".6"/></g><g fill="none" stroke="#9fe0ec" stroke-width="1.200"><circle cx="20" cy="38" r="4"/><circle cx="30" cy="24" r="2.500"/><circle cx="14" cy="18" r="3"/><circle cx="108" cy="30" r="3"/></g>`;
ZOG.add({
  id: 'pocketopus', sets: ['Eight ball', 'Nine ball', 'Clear the table', 'Two players'], name: 'Octopool', kind: 'Pool', noTime: true, noBack: true, retry: true, room: true, unit: 'frame', trial: { easy: ['s1', 'Clear the table'], medium: ['m2', 'Eight ball'], hard: ['s4', 'Clear the table'] }, tags: ['', 'Nine ball', 'Limited', ''],
  goal: 'There\'s a pool table at the bottom of the sea. Beat the clam, the crab, the pufferfish and the octopus, and then the pool shark is waiting.',
  theme: { bg: '#0e3a4c', rise: '#17536a', line: '#2f7f99', text: '#eafaff', dim: '#a9d6de', hot: '#ffc75a', ink: '#2b1a00' }, art: drawing,
  keys: 'Left and right turn the line, with Shift for big turns and the comma and period for tiny ones. Tab jumps to the next ball. Up and down set the power, and Enter shoots. When you may move the white ball, W, A, S and D do that.', again: 'Last shot', log: LEARN.log, page: LEARN.page,
  rules: ['<b>Aim:</b> tap a spot to point there, then drag anywhere on the table to turn the line. For the last little bit, slide the wheel on the left.', '<b>Shoot:</b> pull the cue on the right down and let go. The further you pull, the harder the shot. Push it back up to call it off.', '<b>Spin:</b> tap the white ball at the top to choose where the cue hits it. High keeps it rolling, low brings it back, and the sides change how it leaves a cushion.', '<b>Eight ball:</b> the first ball you pot decides whether you have the plain or the striped ones. Pot all of yours, then the 8. Potting the 8 too early, or together with the white ball, loses the frame.', '<b>Nine ball:</b> always hit the lowest number first. Whoever pots the 9 wins, even if other balls are still on the table.', '<b>Mistakes:</b> if the white ball falls in, or you hit nothing or the wrong ball first, the other side may put the white ball anywhere.', '<b>Clear the table:</b> pot every ball before you run out of shots. If the white ball falls in, everything goes back but the shot is gone. In order means lowest number first.', '<b>Learn the tricks</b> has short lessons with a ghost ball that shows where to aim. <b>Last shot</b> plays the last one again, whoever took it.', 'The harder levels have narrower pockets and a shorter aiming line. You and your rival take turns breaking.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head }]).concat([['learn', LEARN.level]])),
  make, start, won: (p, s) => p.k === 's' || p.wit ? s.over === 0 : s.over !== undefined, lost, status, hint, view, rev: 1,
  clock: () => '',
  rate: (p, s) => { if (p.k !== 's' || !p.way || p.learn) return 0; const most = p.left - p.way.length; return [s.left >= most ? 3 : s.left * 2 >= most ? 2 : 1, `Have ${many(most, 'shot')} to spare for all three stars.`]; },
  extra: (p, s) => p.learn ? LESSONS[p.learn - 1].good : p.k === 's' ? s.left ? `All clear, with ${many(s.left, 'shot')} to spare!` : 'All clear, with your very last shot!' : p.wit ? `You beat the ${who(p)}!${tally(p)}` : `${Cap(team(p, s.over))} wins the frame!`
});
ZOG.get('pocketopus').parts = { LESSONS, lesson, ghost, LV, RIVALS, FACES, STAR, table, roll, shoot, judge, pots, think, run, legal, solve, rest, free, rack, make, start, push, speed, hint };
}
