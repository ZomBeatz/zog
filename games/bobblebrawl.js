/* Bobblebrawl: bobbleheads loose on a desk at night. Knock one over and you get the next tool. The last tool is golden. */
{
const { int, pick, shuffle, range, sketch, stamp, svg, oval, caption, live, layer, dot } = ZOG;
/* The desk is W wide and D deep. Bobbleheads are R across the middle and lose hp until they fall over. */
const W = 10, D = 11.7, TOP = 1.4, SEC = 60, R = .36, FULL = 200, DOWN = 130, SAFE = 90, CELL = .5, NX = 20, NY = 23;
/* every = ticks between shots, hit = harm done, v = squares a second, far = reach, near = how close the others like to get, n = pieces at once, wide = how much it scatters. */
const TOOLS = {
  band: { name: 'Rubber band', say: 'A plain shot that reaches a good way.', every: 27, hit: 26, v: 10, far: 6.5, near: 3, n: 1, wide: .03 },
  staple: { name: 'Stapler', say: 'Fast little shots, one after the other.', every: 9, hit: 10, v: 11, far: 4.4, near: 2, n: 1, wide: .1 },
  popper: { name: 'Party popper', say: 'Seven bits at once. Best up close.', every: 50, hit: 12, v: 9.5, far: 3.1, near: 1.2, n: 7, wide: .36 },
  tape: { name: 'Tape roll', say: 'Bounces off walls and things.', every: 36, hit: 30, v: 7.5, far: 11, near: 3, n: 1, wide: .03, hops: 3 },
  plane: { name: 'Paper plane', say: 'Curves after the one you threw it at.', every: 52, hit: 36, v: 5, far: 9, near: 3.5, n: 1, wide: .1, seek: .055 },
  rubber: { name: 'Eraser catapult', say: 'Flies over things and lands with a bang.', every: 62, hit: 55, v: 5.5, far: 6, near: 3, n: 1, wide: .02, lob: 1.15 },
  punch: { name: 'Hole punch', say: 'Three quick shots in a row.', every: 46, hit: 15, v: 11, far: 5.6, near: 2.5, n: 1, wide: .05, burst: 3 },
  spray: { name: 'Air duster', say: 'Pushes people back. Get close.', every: 5, hit: 5.5, v: 8, far: 2.7, near: 1.4, n: 1, wide: .16, push: .05 },
  pencil: { name: 'Pencil launcher', say: 'Slow to load, but it hits hard.', every: 82, hit: 76, v: 17, far: 13, near: 4.5, n: 1, wide: .01 },
  gold: { name: 'Golden plunger', say: 'One knockover wins. Get right up close.', every: 34, hit: 130, v: 0, far: 1.2, near: 0, n: 1, wide: 0 }
};
/* foes = how many others, err = how badly they aim, react = ticks before they shoot at someone they've spotted, lead = how well they aim ahead, pace = how fast they move, fire = how fast they shoot. */
const LV = {
  easy: { name: 'Easy', info: '3 rivals, 6 tools', foes: 3, kit: ['band', 'staple', 'popper', 'tape', 'rubber', 'gold'], err: .5, react: 40, lead: 0, pace: .76, fire: .6, things: 5 },
  medium: { name: 'Medium', info: '4 rivals, 7 tools', foes: 4, kit: ['band', 'staple', 'popper', 'tape', 'plane', 'rubber', 'gold'], err: .42, react: 30, lead: .1, pace: .82, fire: .66, things: 6 },
  hard: { name: 'Hard', info: '4 rivals with better aim, 9 tools', foes: 4, kit: ['staple', 'band', 'popper', 'tape', 'plane', 'rubber', 'punch', 'spray', 'gold'], err: .34, react: 24, lead: .3, pace: .88, fire: .74, things: 7 },
  expert: { name: 'Expert', info: '5 quick rivals, 10 tools', foes: 5, kit: ['staple', 'band', 'popper', 'tape', 'plane', 'rubber', 'punch', 'spray', 'pencil', 'gold'], err: .27, react: 18, lead: .5, pace: .92, fire: .8, things: 7 },
  duo: { name: 'Two players', info: 'One keyboard: arrow keys against W A S D', foes: 3, kit: ['band', 'staple', 'popper', 'tape', 'plane', 'rubber', 'gold'], err: .5, react: 40, lead: 0, pace: .76, fire: .6, things: 5, duo: true, get off() { return !ZOG.mouse(); } }
};
const FOES = ['The cowboy', 'The chef', 'The astronaut', 'The queen', 'The wizard'], PACE = 2.9;
const THINGS = { book: [2.4, 1.6], keys: [3.2, 1.2], mug: [1.1, 1.1], notes: [1.2, 1.2], phone: [1.1, 2], clips: [1.5, 1] };
const rnd = s => (s.z = Math.imul(s.z, 1664525) + 1013904223 >>> 0) / 4294967296;
const len = (x, y) => Math.sqrt(x * x + y * y);

/* ---------- The desk ---------- */
const hits = (T, x, y, r) => T.find(t => { const a = x - Math.max(t.x, Math.min(x, t.x + t.w)), b = y - Math.max(t.y, Math.min(y, t.y + t.h)); return a * a + b * b < r * r; });
const maps = new WeakMap();
/** Which squares of the desk a bobblehead can stand on. */
function ground(p) { let q = maps.get(p); if (!q) maps.set(p, q = { open: range(NX * NY).map(i => !hits(p.T, (i % NX + .5) * CELL, (Math.floor(i / NX) + .5) * CELL, R)), ways: new Map() }); return q; }
const cellOf = (x, y) => Math.max(0, Math.min(NY - 1, Math.floor(y / CELL))) * NX + Math.max(0, Math.min(NX - 1, Math.floor(x / CELL)));
/** Steps from every square to one square, going around things. */
function ways(p, to) {
  const G = ground(p); if (G.ways.has(to)) return G.ways.get(to); const d = Array(NX * NY).fill(999), Q = [to]; d[to] = 0;
  for (let i = 0; i < Q.length; i++) { const c = Q[i], x = c % NX; for (const e of [c - NX, c + NX, x ? c - 1 : -1, x < NX - 1 ? c + 1 : -1]) if (e >= 0 && e < NX * NY && d[e] > 900 && G.open[e]) { d[e] = d[c] + 1; Q.push(e); } }
  if (G.ways.size > 500) G.ways.clear(); G.ways.set(to, d); return d;
}
/** Can a straight throw get from one spot to another? */
function clear(p, x, y, X, Y) {
  for (const t of p.T) { let a = 0, b = 1; const go = (o, d, lo, hi) => { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) b = -1; return; } let m = (lo - o) / d, n = (hi - o) / d; if (m > n) [m, n] = [n, m]; if (m > a) a = m; if (n < b) b = n; }; go(x, X - x, t.x - .06, t.x + t.w + .06); go(y, Y - y, t.y - .06, t.y + t.h + .06); if (a < b) return false; }
  return true;
}
function make(r, level) {
  const L = LV[level], T = []; // things are laid out in pairs, turned halfway around, so no corner of the desk is better than another
  if (int(r, 2)) { const [w, h] = THINGS.keys; T.push({ k: 'keys', x: (W - w) / 2, y: (D - h) / 2, w, h, c: 0 }); } else { const [w, h] = THINGS.mug; T.push({ k: 'mug', x: (W - w) / 2, y: (D - h) / 2, w, h, c: int(r, 4) }); }
  for (let n = 0; n < 200 && T.length < L.things * 2 - 3; n++) {
    const k = pick(r, Object.keys(THINGS)), [w, h] = THINGS[k], x = .9 + int(r, 100) / 100 * (W - 1.8 - w), y = .9 + int(r, 100) / 100 * (D / 2 - 1 - h), c = int(r, 4), two = [{ k, x, y, w, h, c }, { k, x: W - x - w, y: D - y - h, w, h, c: (c + 1) % 4 }];
    if (T.concat(two[1]).every(t => two[0].x > t.x + t.w + .95 || t.x > two[0].x + w + .95 || two[0].y > t.y + t.h + .95 || t.y > two[0].y + h + .95)) T.push(...two);
  }
  const p = { T, z: int(r, 1e9), L: level }, spots = [[.8, .8], [W - .8, .8], [.8, D - .8], [W - .8, D - .8], [.8, D / 2], [W - .8, D / 2]], d = ways(p, cellOf(5, D - .6));
  p.at = spots.filter(q => d[cellOf(...q)] < 900); return T.length >= L.things && p.at.length === 6 && ground(p).open.every((o, i) => !o || d[i] < 900) ? p : null;
}
const body = (x, y) => ({ x, y, hp: FULL, k: 0, cd: 40, out: 0, safe: SAFE, hurt: 0, mx: 0, my: 0, fx: 0, fy: -1, see: 0, side: 1, foe: -1, left: 0, vx: 0, vy: 0, n: 0 });
function start(p) { const L = LV[p.L]; return { A: range(L.foes + 1).map(i => { const q = i ? p.at[[0, 1, 4, 5, 2][i - 1]] : [W - 1.2, D - .9]; return body(...q); }), S: [], z: p.z, t: 0, end: -1, snack: null, fx: [] }; }

/* ---------- One tick ---------- */
const up = a => a.out <= 0, tool = (L, a) => TOOLS[L.kit[Math.min(a.k, L.kit.length - 1)]];
/** The best target: someone in the open, the nearer the better. */
function spot(p, s, i, far) { const a = s.A[i]; let best = -1, bd = 1e9; s.A.forEach((b, j) => { if (j === i || !up(b) || b.safe) return; const d = len(b.x - a.x, b.y - a.y); if (d < bd && d <= far && clear(p, a.x, a.y, b.x, b.y)) { bd = d; best = j; } }); return best; }
function harm(p, s, j, by, n, k) {
  const L = LV[p.L], b = s.A[j], a = s.A[by]; if (!up(b) || b.safe || s.end >= 0) return; b.hp -= n; b.hurt = s.t; s.fx.push({ k: 'hit', x: b.x, y: b.y, t: s.t });
  if (b.hp > 0) return; a.got = (a.got || 0) + 1; b.out = DOWN; b.mx = b.my = 0; b.n++; s.fx.push({ k: 'down', x: b.x, y: b.y, t: s.t });
  if (k === 'gold') { s.end = by; return; } if (a.k < L.kit.length - 1) { a.k++; a.cd = 24; a.up = s.t; a.left = 0; }
}
function shoot(p, s, i, j, err, lead, slow) {
  const L = LV[p.L], a = s.A[i], b = s.A[j], T = tool(L, a), k = L.kit[Math.min(a.k, L.kit.length - 1)], d = len(b.x - a.x, b.y - a.y) || 1, late = T.v ? d / T.v * lead : 0; let dx = b.x + b.vx * late - a.x, dy = b.y + b.vy * late - a.y; const m = len(dx, dy) || 1; dx /= m; dy /= m; a.fx = dx; a.fy = dy;
  if (k === 'gold') { s.fx.push({ k: 'swing', x: a.x, y: a.y, dx, dy, t: s.t }); harm(p, s, j, i, T.hit, k); a.cd = T.every * slow; return; }
  for (let n = 0; n < T.n; n++) {
    const e = (rnd(s) - .5) * err + (T.n > 1 ? (n / (T.n - 1) - .5) * 2 * T.wide : (rnd(s) - .5) * 2 * T.wide), x = dx - dy * e, y = dy + dx * e, q = len(x, y), sh = { x: a.x + dx * .3, y: a.y + dy * .3, vx: x / q * T.v, vy: y / q * T.v, o: i, k, t: Math.round(T.far / T.v * SEC) };
    if (T.hops) sh.b = T.hops; if (T.seek) sh.to = j; if (T.lob) { sh.t = sh.all = Math.max(24, Math.round(m / T.v * SEC)); sh.vx = (dx * m - dy * e * m) / sh.t * SEC; sh.vy = (dy * m + dx * e * m) / sh.t * SEC; } s.S.push(sh);
  }
  if (T.burst) { if (a.left > 1) a.left--; else a.left = a.left === 1 ? 0 : T.burst - 1; a.cd = a.left ? 5 : T.every * slow; } else a.cd = T.every * slow;
}
function walk(p, a, v) {
  const x = a.x, y = a.y; a.x = Math.max(R, Math.min(W - R, a.x + a.mx * v / SEC)); a.y = Math.max(R, Math.min(D - R, a.y + a.my * v / SEC));
  for (let n = 0; n < 2; n++) { const t = hits(p.T, a.x, a.y, R); if (!t) break; const X = Math.max(t.x, Math.min(a.x, t.x + t.w)), Y = Math.max(t.y, Math.min(a.y, t.y + t.h)), d = len(a.x - X, a.y - Y); if (d > 1e-6) { a.x = X + (a.x - X) / d * R; a.y = Y + (a.y - Y) / d * R; } else { a.x = x; a.y = y; } }
  a.vx = (a.x - x) * SEC; a.vy = (a.y - y) * SEC;
}
/** How one of the others decides where to go. Z has err, react, lead, pace and fire. */
function think(p, s, i, Z) {
  const L = LV[p.L], a = s.A[i], T = tool(L, a), eye = spot(p, s, i, 99), low = a.hp < 80; let to = null, X = 0, Y = 0;
  if (s.snack && (low || a.hp < 160 && len(s.snack.x - a.x, s.snack.y - a.y) < 2.5)) to = s.snack;
  else if (eye >= 0) {
    const b = s.A[eye], dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy) || 1, reach = T.far * .86; if (rnd(s) < .16) a.side = -a.side;
    if (d > reach) to = b; else { const back = d < T.near || low ? -1 : d > (T.near + reach) / 2 ? .6 : 0; X = dx / d * back - dy / d * a.side; Y = dy / d * back + dx / d * a.side; if (!T.near) { X = dx / d; Y = dy / d; } }
  } else { let best = 1e9; s.A.forEach((b, j) => { if (j !== i && up(b)) { const d = len(b.x - a.x, b.y - a.y) + (j === a.foe ? -1 : 0); if (d < best) { best = d; to = b; a.foe = j; } } }); }
  if (to) { const d = ways(p, cellOf(to.x, to.y)), c = cellOf(a.x, a.y); let best = d[c], at = -1; for (const e of [c - NX, c + NX, c - 1, c + 1, c - NX - 1, c - NX + 1, c + NX - 1, c + NX + 1]) if (e >= 0 && e < NX * NY && Math.abs(e % NX - c % NX) < 2 && d[e] < best) { best = d[e]; at = e; } if (at >= 0) { X = (at % NX + .5) * CELL - a.x; Y = (Math.floor(at / NX) + .5) * CELL - a.y; } else { X = to.x - a.x; Y = to.y - a.y; } }
  for (const q of s.S) if (q.o !== i && !q.all && rnd(s) < 1 - Z.err * 1.6) { const x = a.x - q.x, y = a.y - q.y, m = len(q.vx, q.vy), on = (x * q.vx + y * q.vy) / m, off = (x * q.vy - y * q.vx) / m; if (on > 0 && on < 2.4 && Math.abs(off) < .5) { const g = off > 0 ? 1 : -1; X += q.vy / m * g * 1.4; Y -= q.vx / m * g * 1.4; } } // step out of the way
  const m = len(X, Y); a.mx = m > .05 ? X / m : 0; a.my = m > .05 ? Y / m : 0;
}
function tick(p, s, me) {
  const L = LV[p.L]; if (s.end >= 0) return; s.t++; { let k = -1, one = -1; s.A.forEach((a, i) => { if (a.k > k) { k = a.k; one = i; } else if (a.k === k) one = -1; }); if (one >= 0) s.A[one].led = (s.A[one].led || 0) + 1; } s.fx = s.fx.filter(f => s.t - f.t < 40);
  s.A.forEach((a, i) => {
    if (a.out > 0) { if (--a.out <= 0) { let best = 0, bd = -1; p.at.forEach((q, n) => { const d = Math.min(...s.A.filter((b, j) => j !== i && up(b)).map(b => len(b.x - q[0], b.y - q[1])), 99) + rnd(s); if (d > bd) { bd = d; best = n; } }); a.x = p.at[best][0]; a.y = p.at[best][1]; a.hp = FULL; a.safe = SAFE; a.cd = 20; a.see = 0; } return; }
    const own = !i || L.duo && i === 1, Z = !own ? L : me || { err: .04, react: 0, lead: .8, pace: 1, fire: 1 }, T = tool(L, a); if (a.safe) a.safe--; if (a.cd > 0) a.cd--; if (a.hp < FULL && s.t - a.hurt > 210) a.hp = Math.min(FULL, a.hp + .5);
    if ((!own || me) && (s.t + i * 5) % 14 === 0) think(p, s, i, Z); walk(p, a, PACE * Z.pace * (T.near || T.v ? 1 : 1.22)); if (len(a.mx, a.my) > .1 && a.cd > 8) { a.fx = a.mx; a.fy = a.my; }
    const j = spot(p, s, i, T.far); a.see = j < 0 ? 0 : a.see + 1; if (j >= 0 && a.see > Z.react && a.cd <= 0 && a.safe < 30) shoot(p, s, i, j, Z.err, Z.lead, 1 / Z.fire);
    if (s.snack && len(s.snack.x - a.x, s.snack.y - a.y) < .7) { a.hp = Math.min(FULL, a.hp + 110); s.fx.push({ k: 'yum', x: a.x, y: a.y, t: s.t }); s.snack = null; }
  });
  for (let i = 0; i < s.A.length; i++) for (let j = 0; j < i; j++) { const a = s.A[i], b = s.A[j], x = a.x - b.x, y = a.y - b.y, d = len(x, y); if (up(a) && up(b) && d < R * 1.7 && d > 1e-6) { const m = (R * 1.7 - d) / 2 / d; for (const [q, g] of [[a, 1], [b, -1]]) { const X = q.x + x * m * g, Y = q.y + y * m * g; if (X > R && X < W - R && Y > R && Y < D - R && !hits(p.T, X, Y, R)) { q.x = X; q.y = Y; } } } }
  s.S = s.S.filter(q => {
    const T = TOOLS[q.k]; if (--q.t <= 0) { if (T.lob) { s.fx.push({ k: 'boom', x: q.x, y: q.y, t: s.t }); s.A.forEach((b, j) => { const d = len(b.x - q.x, b.y - q.y); if (j !== q.o && d < T.lob + R * .5) harm(p, s, j, q.o, T.hit * (d < T.lob * .6 ? 1 : .6), q.k); }); } return false; }
    if (T.seek && s.A[q.to] && up(s.A[q.to])) { const b = s.A[q.to], x = b.x - q.x, y = b.y - q.y, m = len(x, y) || 1; q.vx += (x / m * T.v - q.vx) * T.seek; q.vy += (y / m * T.v - q.vy) * T.seek; const v = len(q.vx, q.vy) || 1; q.vx *= T.v / v; q.vy *= T.v / v; }
    for (let n = 0; n < 2; n++) {
      const x = q.x, y = q.y; q.x += q.vx / SEC / 2; q.y += q.vy / SEC / 2; if (T.lob) continue;
      const wall = q.x < 0 || q.x > W || q.y < 0 || q.y > D, t = wall || hits(p.T, q.x, q.y, .05);
      if (t) { if (!q.b) { s.fx.push({ k: 'tick', x, y, t: s.t }); return false; } q.b--; const side = wall ? q.x < 0 || q.x > W : hits(p.T, q.x, y, .05); q.x = x; q.y = y; if (side) q.vx = -q.vx; else q.vy = -q.vy; }
      for (let j = 0; j < s.A.length; j++) { const b = s.A[j]; if (j !== q.o && up(b) && len(b.x - q.x, b.y - q.y) < R + .08) { if (b.safe) return false; harm(p, s, j, q.o, T.hit, q.k); if (T.push) { const X = b.x + q.vx / T.v * T.push, Y = b.y + q.vy / T.v * T.push; if (X > R && X < W - R && Y > R && Y < D - R && !hits(p.T, X, Y, R)) { b.x = X; b.y = Y; } } return false; } }
    }
    return true;
  });
  if (!s.snack && s.t % 660 === 0) for (let n = 0; n < 30 && !s.snack; n++) { const x = .8 + rnd(s) * (W - 1.6), y = .8 + rnd(s) * (D - 1.6); if (!hits(p.T, x, y, .5)) s.snack = { x, y }; }
}
const duo = p => !!LV[p.L].duo, called = (p, i) => duo(p) ? ['Arrow keys', 'W A S D'][i] || FOES[i - 1] : i ? FOES[i - 1] : 'You';
/** Who knocked over how many, and who led for how long. */
const tally = (p, s) => `<table class="tally"><tr><th></th><th>Knocked over</th><th>In the lead</th></tr>${s.A.map((a, i) => [a, i]).sort((x, y) => (y[1] === s.end) - (x[1] === s.end) || y[0].k - x[0].k || (y[0].got || 0) - (x[0].got || 0)).map(([a, i]) => `<tr><td>${called(p, i)}</td><td>${a.got || 0}</td><td>${Math.round((a.led || 0) / SEC)} s</td></tr>`).join('')}</table>`;
const won = (p, s) => s.end === 0 || duo(p) && s.end === 1, lost = (p, s) => s.end > 0 && !won(p, s) ? `${FOES[s.end - 1]} got there first with the golden plunger.` : '';

/* ---------- Pictures. Heads are 1 across the middle, tools point right. ---------- */
const FACE = (skin, more) => [['#2a1712', oval(0, 0, 1.06)], [skin, oval(0, 0, .98)], ...more, ['#2a1712', oval(-.34, .12, .12, .17)], ['#2a1712', oval(.34, .12, .12, .17)], ['#ffffff', oval(-.3, .06, .045)], ['#ffffff', oval(.38, .06, .045)]], GRIN = ['#2a1712', 'M-.34 .44Q0 .56 .34 .44Q.26 .82 0 .82Q-.26 .82-.34 .44z'], SMILE = ['#2a1712', 'M-.3 .5Q0 .76 .3 .5L.34 .57Q0 .9-.34 .57z'];
const HEADS = [
  FACE('#ffd2a6', [GRIN, ['#2f8f3a', 'M-1.06-.14Q-1.02-1.1 0-1.1Q1.02-1.1 1.06-.14Q0-.42-1.06-.14z'], ['#4fc05a', 'M-.62-.3Q-.6-1.04 0-1.04Q.6-1.04 .62-.3Q0-.42-.62-.3z'], ['#1f6b2a', 'M-1.16-.06Q0-.56 1.16-.06Q1.1-.3 .9-.32Q0-.62-.9-.32Q-1.1-.3-1.16-.06z']]),
  FACE('#eab98a', [SMILE, ['#7a4522', 'M-1.5-.22Q-1.3-.62-.74-.58Q-.72-1.34 0-1.26Q.72-1.34 .74-.58Q1.3-.62 1.5-.22Q0-.6-1.5-.22z'], ['#c8372f', 'M-.76-.58Q0-.78 .76-.58L.78-.42Q0-.62-.78-.42z']]),
  FACE('#ffdcc0', [SMILE, ['#ffffff', 'M-.8-.36L-.84-.82Q-1.22-1.1-.86-1.42Q-.5-1.66-.2-1.44Q.1-1.72 .44-1.46Q.94-1.6 1.04-1.18Q1.08-.9 .84-.8L.8-.36Q0-.6-.8-.36z'], ['#d9d4ea', 'M-.8-.36L-.82-.58Q0-.84 .82-.58L.8-.36Q0-.6-.8-.36z'], ['#5a3320', 'M0 .32Q.24 .2 .52 .36Q.3 .52 0 .4Q-.3 .52-.52 .36Q-.24 .2 0 .32z']]),
  [['#2a1712', oval(0, 0, 1.2)], ['#eef2f7', oval(0, 0, 1.12)], ['#b9c6d6', oval(-1.02, .1, .2, .32)], ['#b9c6d6', oval(1.02, .1, .2, .32)], ['#35506e', oval(0, .06, .88, .78)], ['#8a5a3c', oval(0, .1, .7, .62)], ['#2a1712', oval(-.26, .08, .11, .15)], ['#2a1712', oval(.26, .08, .11, .15)], ['#2a1712', 'M-.22 .38Q0 .58 .22 .38L.25 .44Q0 .7-.25 .44z'], ['#a9c7e6', 'M-.62-.3Q-.46-.6-.14-.62L-.18-.5Q-.42-.46-.54-.24z']],
  FACE('#a8703f', [SMILE, ['#3a1d2e', 'M-1.02-.02Q-1.14-.98 0-1.02Q1.14-.98 1.02-.02Q.8-.5 0-.52Q-.8-.5-1.02-.02z'], ['#ffc62e', 'M-.72-.66L-.84-1.42L-.4-1.06L0-1.58L.4-1.06L.84-1.42L.72-.66Q0-.86-.72-.66z'], ['#e8453c', oval(0, -1.02, .13)]]),
  FACE('#f3c9a0', [['#f4f1ff', 'M-.86 .3Q-.4 .42 0 .4Q.4 .42 .86 .3Q.72 1.5 0 1.72Q-.72 1.5-.86 .3z'], ['#2a1712', 'M-.2 .56Q0 .72 .2 .56L.2 .62Q0 .8-.2 .62z'], ['#5b3fb5', 'M-1.34-.24Q-.7-.62-.62-.72L.26-1.98L.62-.72Q.7-.62 1.34-.24Q0-.66-1.34-.24z'], ['#ffd84a', 'M0-1.24L.08-1.06L.28-1.04L.12-.92L.18-.72L0-.84L-.18-.72L-.12-.92L-.28-1.04L-.08-1.06z']])
];
const COATS = ['#4fc05a', '#c8372f', '#f4f1ff', '#ff8a2a', '#c04aa8', '#5b3fb5'], BODIES = COATS.map(q => [['#2a1712', 'M-.66 1.2Q-.62 .5 0 .5Q.62 .5 .66 1.2z'], [q, 'M-.56 1.14Q-.52 .58 0 .58Q.52 .58 .56 1.14z'], ['#2a1712', oval(0, 1.24, .8, .28)], [q, oval(0, 1.2, .7, .2)]]);
const ART = {
  band: [['#b06a34', 'M-.5-.1H.2V.1H-.5z'], ['#b06a34', 'M.16-.5H.32V.5H.16z'], ['#e8453c', 'M.24-.46L-.14-.02L-.14 .06L.24 .46L.3 .4L-.02 .02L.3-.4z']],
  staple: [['#2a3550', 'M-.56 .08H.56Q.62 .3 .46 .3H-.5Q-.62 .3-.56 .08z'], ['#e8453c', 'M-.6-.1Q-.5-.34 0-.34L.56-.16Q.66-.1 .6 .06L-.56 .06z'], ['#ff8f86', 'M-.44-.12Q-.3-.26 0-.26L.2-.2L.1-.14z']],
  popper: [['#ffc62e', 'M-.56-.08L.36-.34V.34L-.56 .08z'], ['#3d84e0', 'M-.3-.15L-.08-.21V.21L-.3 .15z'], ['#e8453c', oval(.38, 0, .12, .36)], ['#fff3b0', oval(.38, 0, .06, .24)]],
  tape: [['#8fb7cf', oval(0, 0, .46)], ['#d9f0fb', oval(0, 0, .38)], ['#c98f5c', oval(0, 0, .24)], ['#6b4426', oval(0, 0, .15)]],
  plane: [['#ffffff', 'M.62 0L-.5-.42L-.3 0L-.5 .42z'], ['#b9cbe6', 'M.62 0L-.3 0L-.5 .42z'], ['#7f9ac4', 'M.62 0L-.3-.03L-.36 .12z']],
  rubber: [['#ff8fbd', 'M-.5-.22Q-.5-.3-.42-.3H.18V.3H-.42Q-.5 .3-.5 .22z'], ['#3d84e0', 'M.14-.3H.44Q.54-.3 .54-.2V.2Q.54 .3 .44 .3H.14z'], ['#ffc4dc', 'M-.42-.22H.1V-.12H-.42z']],
  punch: [['#47527a', 'M-.54 .1H.54V.3H-.54z'], ['#25b8c4', 'M-.5-.04Q-.4-.34 .1-.34H.5V.06H-.5z'], ['#8ce4ea', 'M-.3-.12Q-.2-.26 .1-.26H.4V-.18H.1Q-.1-.18-.2-.1z']],
  spray: [['#f4f7fb', 'M-.5-.24H.2V.24H-.5z'], ['#3d84e0', 'M-.36-.24H.04V.24H-.36z'], ['#e8453c', 'M.2-.14H.4V.14H.2z'], ['#ffb020', 'M.4-.05H.7V.05H.4z']],
  pencil: [['#ff8fbd', 'M-.62-.13H-.46V.13H-.62z'], ['#c9d2dc', 'M-.47-.13H-.36V.13H-.47z'], ['#ffc62e', 'M-.37-.13H.4V.13H-.37z'], ['#e09a12', 'M-.37 .04H.4V.13H-.37z'], ['#f3d3a4', 'M.4-.13L.68 0L.4 .13z'], ['#2a1712', 'M.58-.05L.7 0L.58 .05z']],
  gold: [['#c98a12', 'M-.62-.08H.2V.08H-.62z'], ['#ffe27a', 'M-.62-.06H.2V0H-.62z'], ['#e0a11a', 'M.12-.2Q.3-.44 .56-.46V.46Q.3 .44 .12 .2z'], ['#ffd84a', 'M.18-.14Q.32-.34 .5-.36V.1Q.3 .1 .18 .06z']]
};
const DONUT = [['#c98a4a', oval(0, 0, .42)], ['#ff8fbd', oval(0, -.03, .37)], ['#f0c9a0', oval(0, -.02, .13)], ['#ffffff', 'M-.24-.16L-.14-.2L-.12-.15L-.22-.11zM.12-.26L.22-.22L.2-.17L.1-.21z'], ['#3d84e0', 'M.2 .06L.28 .0L.31 .04L.23 .1zM-.26 .1L-.18 .14L-.2 .19L-.28 .15z']], STAR = [['#ffe27a', 'M0-.2L.06-.06L.2 0L.06 .06L0 .2L-.06 .06L-.2 0L-.06-.06z']];
const LIT = ['#e8453c', '#ffc62e', '#3d84e0', '#3fae5a', '#ff8fbd', '#9a5bd0'], COVERS = [['#b8433a', '#d8625a'], ['#2f6f9e', '#4b90c2'], ['#3f8a55', '#5fae76'], ['#7a4fa3', '#9b72c4']];
/** Everything lying on the desk. */
function lay(c, t) {
  const { x, y, w, h } = t, box = (X, Y, a, b, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(X, Y, a, b, r); c.fill(); }, [A, B] = COVERS[t.c]; box(x + .08, y + .16, w, h, .2, 'rgba(60,25,10,.32)');
  if (t.k === 'book') { box(x, y, w, h, .12, A); box(x + .1, y + h - .2, w - .16, .13, .03, '#fff6df'); box(x + .28, y, w - .28, h - .24, .1, B); box(x + .7, y + .3, w - 1.2, .2, .06, 'rgba(255,255,255,.75)'); box(x + .7, y + .62, w - 1.6, .13, .05, 'rgba(255,255,255,.45)'); }
  if (t.k === 'keys') { box(x, y, w, h, .16, '#3b4258'); for (let r = 0; r < 3; r++) for (let q = 0; q < 9; q++) if (r < 2 || q < 2 || q > 6) box(x + .13 + q * .33, y + .13 + r * .33, .28, .28, .06, (r * 7 + q) % 11 === 3 ? '#ff9d7a' : '#eef0f6'); box(x + .13 + .66, y + .79, 1.6, .28, .06, '#eef0f6'); }
  if (t.k === 'mug') { const X = x + w / 2, Y = y + h / 2; c.strokeStyle = B; c.lineWidth = .16; c.beginPath(); c.arc(X + .56, Y, .22, 0, 7); c.stroke(); dot(c, B, X, Y, .55); dot(c, '#fff6df', X, Y, .44); dot(c, '#5a3320', X, Y, .39); dot(c, '#8a5a3c', X - .1, Y - .1, .14); }
  if (t.k === 'notes') { box(x + .05, y + .05, w - .05, h - .05, .04, '#dba92a'); box(x, y, w - .06, h - .06, .04, '#ffdf6b'); c.strokeStyle = '#a57a1c'; c.lineWidth = .06; c.beginPath(); for (const q of [.35, .6, .85]) { c.moveTo(x + .2, y + q); c.lineTo(x + w - (q > .7 ? .6 : .28), y + q); } c.stroke(); }
  if (t.k === 'phone') { box(x, y, w, h, .2, '#20242f'); box(x + .09, y + .22, w - .18, h - .44, .06, '#7fc4f2'); box(x + .2, y + .4, w - .4, .32, .06, 'rgba(255,255,255,.8)'); for (let q = 0; q < 4; q++) box(x + .2 + q % 2 * .38, y + .88 + (q >> 1) * .38, .31, .31, .08, COVERS[q][1]); }
  if (t.k === 'clips') { box(x, y, w, h, .1, '#3f8a55'); box(x + .1, y + .1, w - .2, h - .2, .06, '#24553a'); c.strokeStyle = '#dfe6ee'; c.lineWidth = .05; for (let q = 0; q < 6; q++) { const X = x + .32 + q % 3 * .42, Y = y + .34 + (q > 2 ? .34 : 0); c.beginPath(); c.roundRect(X - .16, Y - .07, .34, .14, .07); c.stroke(); } }
}

ZOG.add({
  id: 'bobblebrawl', name: 'Bobblebrawl', kind: 'Desk toy battle', arcade: true, noTime: true, unit: 'desk',
  goal: 'It\'s after closing time and the bobbleheads are loose on the desk. Every one you knock over gets you the next tool. Be first to knock someone over with the golden plunger.',
  theme: { bg: '#ff9d7a', rise: '#ffb89d', line: '#d96a45', text: '#43150c', dim: '#74301f', hot: '#8c1f3c', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#c98a5a"/><path d="M0 18H120M0 45H120M0 72H120" stroke="#b87846" stroke-width="2"/><rect x="38" y="58" width="50" height="34" rx="4" fill="#3b4258"/>${range(8).map(i => `<rect x="${43 + i % 4 * 10.5}" y="${63 + (i >> 2) * 11}" width="8" height="8" rx="2" fill="#eef0f6"/>`).join('')}<g transform="translate(29 36) scale(15)">${svg(BODIES[0])}${svg(HEADS[0])}</g><g transform="translate(94 34) scale(-13 13)">${svg(BODIES[5])}${svg(HEADS[5])}</g><g transform="translate(47 47) scale(19)">${svg(ART.staple)}</g><g transform="translate(76 46) rotate(180) scale(16)">${svg(ART.popper)}</g><path d="M58 34h6v3h-6zM60 27h6v3h-6z" fill="#dfe6ee"/><circle cx="66" cy="38" r="2.500" fill="#e8453c"/><circle cx="61" cy="43" r="2" fill="#3d84e0"/><g transform="translate(61 13) scale(16)">${svg(ART.gold)}</g>`.replace('2.500', '2.5'),
  keys: 'Arrow keys or WASD move.',
  rules: ['Drag anywhere to move. You aim and throw by yourself whenever someone is in the open and close enough.', 'Everyone starts with the same tool. Each time you knock someone over, you get the next one in the row at the top.', 'Every tool works differently. Some need you up close, some bounce, and the eraser flies over things.', 'Hide behind the things on the desk. If nobody hits you for a while you get better by yourself, and a donut helps right away.', 'If you fall over you\'re back on your feet in a moment, and you keep your tool.', 'The last tool is the golden plunger. It only works up close, and the first to knock someone over with it wins.'],
  levels: LV, make, start, won, lost,
  status(p, s) { const L = LV[p.L], a = s.A[0], T = tool(L, a), best = Math.max(...s.A.slice(1).map(b => b.k)), who = s.A.findIndex((b, i) => i && b.k === best); if (a.out > 0) return 'Down you go! Back up in a moment.'; if (!s.t) return duo(p) ? 'Arrow keys against W A S D. You both throw by yourselves when someone is in the open.' : `${ZOG.mouse() ? 'Drag, or use the arrow keys,' : 'Drag'} to move. You throw by yourself when someone is in the open.`; if (s.t - (a.up || 0) < 260) return `${T.name}: ${T.say}`; return a.k === L.kit.length - 1 ? 'The golden plunger! Get right up close to someone.' : `${T.name}, tool ${a.k + 1} of ${L.kit.length}. ${best > a.k ? `${FOES[who - 1]} is ahead.` : best === a.k ? `${FOES[who - 1]} is level with you.` : 'You\'re in the lead!'}`; },
  clock: (p, s) => `${Math.min(s.A[0].k + 1, LV[p.L].kit.length)}/${LV[p.L].kit.length}`,
  aside: tally,
  rate: (p, s) => duo(p) ? 0 : [s.A[0].n ? s.A[0].n < 2 ? 2 : 1 : 3, 'Stay on your feet the whole time for all three stars.'],
  extra: (p, s) => duo(p) ? `${s.end ? 'W A S D wins' : 'The arrow keys win'} the desk!` : s.A[0].n ? `You're the boss of this desk, and you only fell over ${s.A[0].n === 1 ? 'once' : s.A[0].n + ' times'}.` : 'You\'re the boss of this desk, and you never fell over!',
  view(G) {
    const { p } = G, L = LV[p.L], H = TOP + D, N = L.kit.length, slot = i => .75 + (W - 1.5) * i / (N - 1); let said = '', clock = 0, tip = 0, held = [0, 0, 0, 0], from = null, at = null, seen = null;
    const desk = layer(W, H, c => {
      c.fillStyle = '#d99a66'; c.fillRect(0, TOP, W, D); c.fillStyle = 'rgba(150,85,40,.2)'; for (let y = 0; y < D; y += 1.95) c.fillRect(0, TOP + y, W, .06); c.strokeStyle = 'rgba(150,85,40,.17)'; c.lineWidth = .05; c.beginPath(); for (let i = 0; i < 16; i++) { const x = i * 3.7 % 10, y = TOP + .5 + i * .72; c.moveTo(x, y); c.quadraticCurveTo(x + .9, y + .16, x + 1.9, y); } c.stroke();
      const g = c.createRadialGradient(5, TOP + D / 2, 1, 5, TOP + D / 2, 7.6); g.addColorStop(0, 'rgba(255,240,190,.42)'); g.addColorStop(.6, 'rgba(255,220,150,.08)'); g.addColorStop(1, 'rgba(60,15,30,.34)'); c.fillStyle = g; c.fillRect(0, TOP, W, D);
      c.save(); c.translate(0, TOP); for (const t of p.T) lay(c, t); c.restore(); c.fillStyle = '#5a1f2a'; c.fillRect(0, 0, W, TOP); c.strokeStyle = '#8c4a4a'; c.lineWidth = .09; c.beginPath(); c.moveTo(slot(0), .96); c.lineTo(slot(N - 1), .96); c.stroke(); for (let i = 0; i < N; i++) dot(c, '#7a333a', slot(i), .96, .37);
    });
    const guy = (c, s, i, x, y, z) => { const a = s.A[i], sway = Math.sin(s.t * (len(a.mx, a.my) > .1 ? .32 : .08) + i * 2), hit = s.t - a.hurt < 8 && a.hurt; stamp(c, BODIES[i], x, y, z); stamp(c, HEADS[i], x + sway * .035 + (hit ? Math.sin(s.t * 2) * .06 : 0), y - Math.abs(sway) * .02, z, a.fx < 0, sway * .07); };
    const ring = (c, x, y, r, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
    const paint = sketch(G, W, H, c => {
      const s = G.s; desk(c); c.save(); c.beginPath(); c.rect(0, TOP, W, D); c.clip(); c.translate(0, TOP);
      if (s.snack) { const q = Math.sin(s.t * .1) * .05; dot(c, 'rgba(60,25,10,.25)', s.snack.x + .04, s.snack.y + .3, .3); stamp(c, DONUT, s.snack.x, s.snack.y - q, .85 + q); }
      for (const q of s.S) if (q.all) { const f = 1 - q.t / q.all, X = q.x + q.vx * q.t / SEC, Y = q.y + q.vy * q.t / SEC, mine = q.o === 0; ring(c, X, Y, TOOLS.rubber.lob, mine ? 'rgba(47,143,58,.75)' : 'rgba(200,30,40,.75)', .07); c.fillStyle = mine ? 'rgba(47,143,58,.14)' : 'rgba(200,30,40,.16)'; c.beginPath(); c.arc(X, Y, TOOLS.rubber.lob * f, 0, 7); c.fill(); }
      const order = s.A.map((a, i) => i).sort((a, b) => s.A[a].y - s.A[b].y), T0 = tool(L, s.A[0]);
      for (const i of order) {
        const a = s.A[i], me = !i; if (a.out > 0) { if (a.out > DOWN - 55) { const f = Math.min(1, (DOWN - a.out) / 12), g = a.out < DOWN - 40 ? (a.out - DOWN + 55) / 15 : 1; c.globalAlpha = g; dot(c, 'rgba(60,25,10,.3)', a.x, a.y + .2, .4); stamp(c, BODIES[i], a.x, a.y, .34, false, f * 1.4); stamp(c, HEADS[i], a.x + f * .3, a.y + f * .1, .38, false, f * 1.9); for (let q = 0; q < 3; q++) { const u = s.t * .12 + q * 2.1; stamp(c, STAR, a.x + .3 + Math.cos(u) * .5, a.y - .35 + Math.sin(u) * .16, .7); } c.globalAlpha = 1; } continue; }
        if (a.safe && Math.floor(s.t / 5) % 2) c.globalAlpha = .45; c.fillStyle = 'rgba(60,25,10,.28)'; c.beginPath(); c.ellipse(a.x, a.y + .3, .36, .15, 0, 0, 7); c.fill(); if (me || L.duo && i === 1) { ring(c, a.x, a.y + .28, .46, '#fff', .13); ring(c, a.x, a.y + .28, .46, me ? '#2f8f3a' : '#2b62c9', .07); }
        const k = L.kit[a.k], behind = a.fy < -.2, turn = Math.atan2(a.fy, a.fx), flip = a.fx < 0, kick = a.cd > 0 && s.t > 45 && k !== 'spray' ? Math.max(0, a.cd / TOOLS[k].every - .7) * .35 : 0, hold = () => stamp(c, ART[k], a.x + a.fx * (.46 - kick), a.y + .12 + a.fy * (.4 - kick), k === 'gold' ? .78 : .62, flip, flip ? turn - Math.PI : turn);
        if (behind) hold(); guy(c, s, i, a.x, a.y - .14, .37); if (!behind) hold(); if (k === 'gold' && s.t % 24 < 12) stamp(c, STAR, a.x + Math.sin(s.t) * .4, a.y - .4, 1); c.globalAlpha = 1;
        if (a.hp < FULL) { c.fillStyle = 'rgba(42,23,18,.65)'; c.fillRect(a.x - .4, a.y - .82, .8, .14); c.fillStyle = me ? '#7ee06a' : '#ff6a55'; c.fillRect(a.x - .37, a.y - .79, .74 * Math.max(0, a.hp / FULL), .08); }
        if (me && T0.far < 5 && go.going) { c.setLineDash([.16, .2]); ring(c, a.x, a.y, T0.far, 'rgba(255,255,255,.35)', .05); c.setLineDash([]); }
      }
      for (const q of s.S) { const turn = Math.atan2(q.vy, q.vx), spin = s.t * .3; if (q.k === 'band') { c.save(); c.translate(q.x, q.y); c.rotate(turn); c.strokeStyle = '#e8453c'; c.lineWidth = .07; c.beginPath(); c.ellipse(0, 0, .2, .09, 0, 0, 7); c.stroke(); c.restore(); } else if (q.k === 'staple') { c.save(); c.translate(q.x, q.y); c.rotate(turn); c.fillStyle = '#4b5570'; c.fillRect(-.12, -.055, .24, .11); c.fillStyle = '#eef2f7'; c.fillRect(-.1, -.035, .2, .07); c.restore(); } else if (q.k === 'popper') { const u = Math.round((q.vx + q.vy) * 7) % 6; dot(c, LIT[(u + 6) % 6], q.x, q.y, .085); } else if (q.k === 'tape') stamp(c, ART.tape, q.x, q.y, .42, false, spin); else if (q.k === 'plane') stamp(c, ART.plane, q.x, q.y, .5, false, turn); else if (q.k === 'punch') { dot(c, '#47527a', q.x, q.y, .12); dot(c, '#fff', q.x, q.y, .095); } else if (q.k === 'spray') { c.globalAlpha = .4; dot(c, '#ffffff', q.x, q.y, .13 + (20 - q.t) * .008); c.globalAlpha = 1; } else if (q.k === 'pencil') stamp(c, ART.pencil, q.x, q.y, .6, false, turn); else { const f = 1 - q.t / q.all, up = f * (1 - f) * 4; dot(c, 'rgba(60,25,10,.28)', q.x, q.y, .16); stamp(c, ART.rubber, q.x, q.y - up * 1.5, .5 + up * .25, false, spin); } }
      for (const f of s.fx) { const a = (s.t - f.t) / 40; c.globalAlpha = 1 - a; if (f.k === 'hit') { if (a < .4) for (let q = 0; q < 4; q++) { const u = q * 1.6 + f.t; dot(c, '#fff3b0', f.x + Math.cos(u) * (.2 + a), f.y - .1 + Math.sin(u) * (.2 + a), .07); } } else if (f.k === 'boom') { ring(c, f.x, f.y, TOOLS.rubber.lob * Math.min(1, .4 + a * 1.4), '#ff8fbd', .16 * (1 - a)); for (let q = 0; q < 9; q++) dot(c, q % 2 ? '#ffc4dc' : '#ff8fbd', f.x + Math.cos(q * .7) * a * 1.5, f.y + Math.sin(q * .7) * a * 1.5, .12); } else if (f.k === 'swing') { c.save(); c.translate(f.x, f.y); c.rotate(Math.atan2(f.dy, f.dx)); c.strokeStyle = '#ffe27a'; c.lineWidth = .2 * (1 - a); c.beginPath(); c.arc(0, 0, 1, -.9, .9); c.stroke(); c.restore(); } else if (f.k === 'yum') caption(c, 'Yum!', f.x, f.y - .7 - a, .55, '#ffe27a'); else if (f.k === 'tick' && a < .3) dot(c, '#fff', f.x, f.y, .07); } c.globalAlpha = 1;
      for (const me of L.duo ? [s.A[0], s.A[1]] : [s.A[0]]) if (me.up && s.t - me.up < (tip ? 190 : 70)) { const a = (s.t - me.up) / (tip ? 190 : 70), T0 = tool(L, me); c.globalAlpha = a > .7 ? (1 - a) / .3 : 1; if (tip && me === s.A[0]) caption(c, T0.say, W / 2, Math.max(1.6, me.y - .5 - a * .3) + (me.y < 3 ? 2 : -.05), .5, '#fff'); caption(c, T0.name + '!', Math.max(3, Math.min(W - 3, me.x)), Math.max(.8, me.y - 1.2 - a * .3), .72, '#ffe27a'); c.globalAlpha = 1; }
      if (from && at) { const x = from[0], y = from[1] - TOP; ring(c, x, y, .95, 'rgba(255,255,255,.5)', .08); const m = Math.min(.95, len(at[0] - from[0], at[1] - from[1])), q = len(at[0] - from[0], at[1] - from[1]) || 1; c.globalAlpha = .6; dot(c, '#ffffff', x + (at[0] - from[0]) / q * m, y + (at[1] - from[1]) / q * m, .4); c.globalAlpha = 1; }
      c.restore(); const here = {}; for (let i = 0; i < N; i++) { const on = s.A[0].k === i; if (on) { dot(c, '#ffe27a', slot(i), .96, .41); } if (!on && i > s.A[0].k) c.globalAlpha = .55; stamp(c, ART[L.kit[i]], slot(i), .96, .5); c.globalAlpha = 1; }
      s.A.forEach((a, i) => { (here[a.k] = here[a.k] || []).push(i); }); for (const k in here) here[k].slice().reverse().forEach((i, n, all) => stamp(c, HEADS[i], slot(+k) + (n - (all.length - 1) / 2) * Math.min(.3, .9 / all.length), .33, i ? .16 : .2));
      if (!go.going && !G.won && s.end < 0) { c.fillStyle = 'rgba(67,21,12,.87)'; c.fillRect(0, 5.9, W, 2); caption(c, s.t ? 'Paused. Drag to go on' : 'Drag to start', W / 2, 6.9, .85, '#fff', null); }
    });
    function step(dt) { clock += dt; const s = G.s; while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); tick(p, s); if (s.A[0].up === s.t) tip = ZOG.first('bob.' + L.kit[s.A[0].k]); if (s.end >= 0) { from = at = null; paint(); return G.check(); } } const n = [s.A.map(a => a.k), s.A[0].out > 0, s.t > 60, s.t - (s.A[0].up || 0) < 260].join(); if (n !== said) { said = n; G.live(); } go.show(paint, clock); }
    const go = live(G, step, () => { from = at = null; paint(); }, s => [...s.A, ...s.S].map(o => [o, 'x', 'y'])), steer = (x, y) => { const a = G.s.A[0], q = len(x, y); if (q < .12) { a.mx = a.my = 0; return; } const m = Math.min(1, q / .55); a.mx = x / q * m; a.my = y / q * m; };
    const walkTwo = () => { const b = G.s.A[1], x = held[3] - held[1], y = held[2] - held[0], q = len(x, y) || 1; b.mx = x / q; b.my = y / q; };
    return {
      w: W, h: H, step, draw() { if (G.s !== seen) { seen = G.s; from = at = null; G.s.A[0].mx = G.s.A[0].my = 0; } paint(); },
      drag(x, y, x0, y0, first) { go.begin(); if (first || !from) from = first ? [x0, y0] : [x, y]; at = [x, y]; const X = x - from[0], Y = y - from[1], q = len(X, Y); if (q > 1.25) from = [x - X / q * 1.25, y - Y / q * 1.25]; steer(X, Y); return true; }, // the circle follows a thumb that wanders off
      drop() { from = at = null; steer(0, 0); }, tap() { go.begin(); },
      two: !!L.duo, steer(x, y) { if (x || y) go.begin(); steer(x, y); },
      key(k) { const j = L.duo ? 'wasd'.indexOf(k.toLowerCase()) : -1; if (j >= 0) { go.begin(); held[j] = 1; walkTwo(); return true; } if (k !== ' ') return false; go.begin(); return true; }, up(k) { const j = L.duo && k ? 'wasd'.indexOf(k.toLowerCase()) : -1; if (j >= 0) { held[j] = 0; walkTwo(); } }
    };
  }
});
ZOG.get('bobblebrawl').parts = { LV, TOOLS, tick, ways, clear, hits, W, D };
}
