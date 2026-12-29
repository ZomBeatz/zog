'use strict';
/* Tiltapia: old-school pinball on a coral reef. Three balls, a spring to pull, two fish for flippers, score reels and chimes. */
{
const { range, live, sketch, sprite, dot, caption } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v)), SHOW = n => Math.round(n).toLocaleString('en-US');
/* The table is 10 wide and 14.8 tall, and y goes down. About 5 centimeters of a real table to a unit, so everything rolls the way it does there. */
const R = .25, SUB = 16, SEC = 60, DT = 1 / SEC / SUB, LANE = 9.425, LIFT = 28 * Math.PI / 180, END = 15.2;
const PIVOT = [[2.85, 13.05], [6.4, 13.05]], ARCH = { x: 5, y: 5, r: 4.8 };
/* What the ball bounces off: a line from one end to the other, with a thickness. e = how lively it is, k = a name for what happens on a hit, one = only solid for a ball that goes this way. */
const LINES = [];
const wall = (P, e = .42, more = {}) => { for (let i = 1; i < P.length; i++) LINES.push({ a: P[i - 1], b: P[i], w: .07, e, ...more }); };
wall([[.13, 4.9], [.13, 6.6], [.7, 7.15], [.27, 9.65], [.13, 9.95], [.13, END]]); // the left side
wall([[9.05, 8.95], [8.62, 9.5], [9.05, 9.95]], .5); wall([[9.87, 4.9], [9.87, END]]); wall([[9.05, 4.25], [9.05, END]]); // the lane of the spring
wall([[1.42, 3.95], [1.42, 6.5], [1.82, 6.56], [1.86, 6.05], [2.08, 5.72], [2.62, 5.72], [2.86, 6.05], [2.9, 6.5]]); wall([[2.9, 6.5], [2.86, 5.8], [2.14, 5.2], [1.74, 3.95], [1.42, 3.95]], .55); // the rock with the clam in it
wall([[7.95, 4.1], [7.95, 6.3]]); // the rail of the right orbit
for (const x of [3.35, 4.45, 5.55, 6.65]) wall([[x, 1.8], [x, 2.6]], .35); // the three lanes at the top
wall([[.95, 10.6], [.95, 11.89], [2.9, 12.93]], .3); wall([[8.3, 10.6], [8.3, 11.89], [6.35, 12.93]], .3); // the rails to the flippers
wall([[1.75, 11.5], [1.75, 10.2]], .5); wall([[1.75, 11.5], [2.7, 11.95]], .5); wall([[7.5, 11.5], [7.5, 10.2]], .5); wall([[7.5, 11.5], [6.55, 11.95]], .5);
wall([[1.75, 10.2], [2.7, 11.95]], .6, { k: 'sling', i: 0 }); wall([[7.5, 10.2], [6.55, 11.95]], .6, { k: 'sling', i: 1 });
wall([[9.1, 4.2], [9.74, 3.5]], .3, { one: [-.74, -.68] }); // a flap: out of the lane, but not back in
wall([[2.3, .9], [2.3, 1.6]], .3, { one: [1, 0], k: 'flap' }); // and one at the top, from left to right only
const DROPS = range(4).map(i => { const y0 = 7.28 + i * .6, x = y => .86 - (y - 7.15) * .172; return { a: [x(y0), y0], b: [x(y0 + .52), y0 + .52], w: .07, e: .3, k: 'drop', i }; });
const STANDS = range(3).map(i => ({ a: [8.96, 6.75 + i * .74], b: [8.96, 7.32 + i * .74], w: .07, e: .5, k: 'stand', i }));
/* Posts with a rubber ring, and the bumpers. */
const POSTS = [[.95, 10.55, .11], [8.3, 10.55, .11], [1.75, 10.15, .13], [7.5, 10.15, .13], [2.7, 11.97, .1], [6.55, 11.97, .1], [1.58, 3.92, .2], [7.95, 4.05, .12], ...[3.35, 4.45, 5.55, 6.65].flatMap(x => [[x, 1.75, .09], [x, 2.65, .09]])].map(([x, y, r]) => ({ x, y, r, e: .62 }));
const BUMPS = [[3.6, 4.6], [6.3, 4.6], [4.95, 6.3]].map(([x, y], i) => ({ x, y, r: .6, e: .5, k: 'bump', i }));
const TOPS = [3.9, 5, 6.1], CLAM = [2.35, 6.32], SPIN = [.775, 5.4], RIGHT = [8.5, 5.3], EEL = [.54, 13.7];
/* tilt = how steep, long = the flippers, save = seconds in which a lost ball comes back, goal = points to win, balls. */
const LV = {
  easy: { name: 'Easy', g: 10.5, long: 1.52, save: 12, goal: 20000, info: '20,000 points, on a gentle slope with long flippers' },
  medium: { name: 'Medium', g: 12, long: 1.45, save: 8, goal: 30000, info: '30,000 points, on the slope a table should have' },
  hard: { name: 'Hard', g: 14, long: 1.41, save: 5, goal: 35000, info: '35,000 points. It\'s steeper, and there\'s more room between the flippers' },
  expert: { name: 'Expert', g: 16, long: 1.36, save: 0, goal: 40000, info: '40,000 points, steep, and nothing brings a lost ball back' },
  classic: { name: 'High score', g: 12, long: 1.45, save: 8, endless: true, head: 'As far as you get', info: 'Three balls, and as many points as you can' },
  duo: { name: 'Two players', g: 12, long: 1.45, save: 8, endless: true, turns: true, head: 'With a friend', info: 'Three balls each, on the same table' }
};
const make = (r, level) => { const L = LV[level]; return { seed: Math.floor(r() * 1e9), g: L.g, long: L.long, save: L.save, balls: 3, ...(L.endless ? { endless: 1 } : { goal: L.goal }) }; };
const start = (p, rec) => ({ best: p.endless && rec && rec.peak || 0, t: 0, n: 1, q: 0, x: 0, b: [spot()], f: [LIFT, LIFT], w: [0, 0], up: [0, 0], pull: 0, shot: 0, top: [0, 0, 0], drop: [0, 0, 0, 0], stand: [0, 0, 0], eel: 1, open: 0, held: 0, wait: 0, mult: 1, fish: 0, spin: [0, 0], lit: 0, orb: 0, both: 0, again: 0, given: 0, shake: 0, tilt: 0, count: 0, over: 0, rest: 0, saved: 0, puffs: 0, hot: [0, 0, 0], fx: [], c: {}, idle: 0, r: p.seed });
/** A ball waiting on the spring. */
const spot = () => ({ x: LANE, y: 13.6, vx: 0, vy: 0, in: 1 });
const chance = s => { s.r = (s.r * 16807 + 11) % 2147483647; return s.r / 2147483647; };
const won = (p, s) => p.endless ? s.over > 0 : s.q >= p.goal, lost = (p, s) => !p.endless && s.over > 0 && s.q < p.goal && `${SHOW(s.q)} of the ${SHOW(p.goal)} points. ${s.q > p.goal * .8 ? 'So close!' : 'Catch the ball on a raised fish, then let it roll and take aim.'}`;
/** Counts how often something happened, for the sounds. */
const say = (s, k) => { s.c[k] = (s.c[k] || 0) + 1; };
/** Points, and twice as many while two balls are in play. */
function pay(s, n, x, y) { if (s.tilt) return; n *= s.both && s.b.length > 1 ? 2 : 1; s.q += n; if (x !== undefined && n >= 500) s.fx.push({ k: 'pts', x, y, n, a: 0 }); say(s, n >= 1000 ? 'thousand' : n >= 100 ? 'hundred' : 'ten'); }
const word = (s, t) => { s.fx = s.fx.filter(f => f.k !== 'word'); s.fx.push({ k: 'word', t, a: 0 }); };

/* ---------- What happens when something is hit ---------- */
function hit(p, s, o, b, v) {
  if (o.k === 'bump') { if (v < .6) return; s.hot[o.i] = 12; s.puffs++; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, k = s.tilt ? 0 : 12 + chance(s) * 1.5, vn = (b.vx * dx + b.vy * dy) / d; if (vn < k) { b.vx += dx / d * (k - vn); b.vy += dy / d * (k - vn); } if (!s.tilt) { pay(s, s.lit ? 300 : 100, o.x, o.y - .7); say(s, 'bump'); if (s.puffs % 10 === 0) fish(s); } }
  else if (o.k === 'sling') { if (v < 2.2 || s.tilt) return; const L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), nx = (o.b[1] - o.a[1]) / L, ny = -(o.b[0] - o.a[0]) / L, q = nx * (o.i ? -1 : 1) > 0 ? 1 : -1, vn = b.vx * nx * q + b.vy * ny * q, k = 9.5 + chance(s) * 1.5; if (vn < k) { b.vx += nx * q * (k - vn); b.vy += ny * q * (k - vn); } pay(s, 10); say(s, 'sling'); s.fx.push({ k: 'sling', i: o.i, a: 0 }); }
  else if (o.k === 'drop') { if (s.drop[o.i] || v < 1.2 || s.tilt) return; s.drop[o.i] = 1; pay(s, 500, 1.5, o.a[1]); say(s, 'drop'); if (s.drop.every(Boolean)) { pay(s, 3000, 1.6, 8.4); fish(s); s.wait = 45; if (!s.open) { s.open = 1; word(s, 'The clam is open!'); } } }
  else if (o.k === 'stand') { if (v < 2 || s.tilt) return; if (!s.stand[o.i]) { s.stand[o.i] = 1; pay(s, 500, 8.2, o.a[1]); } else pay(s, 100); say(s, 'stand'); if (s.stand.every(Boolean)) { s.stand = [0, 0, 0]; pay(s, 2000, 8, 8.5); fish(s); if (!s.eel) { s.eel = 1; word(s, 'The eel is back!'); } } }
}
/** One more fish in the net. They count at the end of each ball. */
function fish(s) { if (s.fish < 20) s.fish++; }
/** The places that notice a ball rolling over them. */
function over(p, s, b, y0) {
  if (s.tilt) return; const cross = (y, x, w) => (b.y - y) * (y0 - y) <= 0 && b.y !== y0 && Math.abs(b.x - x) < w;
  TOPS.forEach((x, i) => { if (cross(2.2, x, .5) && b.vy > 0) { if (s.top[i]) pay(s, 100); else { s.top[i] = 1; pay(s, 500, x, 3); } if (s.top.every(Boolean)) { s.top = [0, 0, 0]; s.lit = 1; fish(s); pay(s, 2000, 5, 3.3); if (s.mult < 5) { s.mult = [0, 2, 3, 5, 5, 5][s.mult]; word(s, `Bonus times ${s.mult}`); } else if (!s.given) { s.given = 1; s.again++; word(s, 'Extra ball!'); say(s, 'extra'); } } } });
  if (cross(SPIN[1], SPIN[0], .7)) { s.spin[1] = near(s.spin[1] + b.vy * 1.15, -42, 42); say(s, 'spin'); if (b.vy < 0) s.orb = 0; }
  if (cross(RIGHT[1], RIGHT[0], .6) && b.vy < 0) { pay(s, 1000, 8.4, 5.6); fish(s); s.orb = 600; }
}
/** The next ball, or the end. */
function drained(p, s) {
  if (s.b.length) { if (s.both && s.b.length === 1) { s.both = 0; } return; }
  if (s.wake) return; if (!s.tilt && s.saved > 0) { s.b.push(spot()); s.saved = 0; s.shot = 0; word(s, 'Saved! Try again'); say(s, 'save'); return; }
  s.count = s.tilt ? 0 : s.fish; s.rest = 40; s.both = 0; say(s, 'drain');
}
/** After the last ball of a turn: the fish are counted, one by one, times the bonus. */
function counting(p, s) {
  if (s.rest > 0) { s.rest--; return; } if (s.count > 0) { s.count--; s.fish = s.count; s.q += 1000 * s.mult; say(s, 'thousand'); s.rest = 7; return; }
  const more = s.again > 0; if (more) s.again--; else s.n++; if (s.n > p.balls && !more) { s.n = p.balls; s.over = 1; say(s, 'over'); return; }
  Object.assign(s, { b: [spot()], fish: 0, mult: 1, tilt: 0, shake: 0, shot: 0, saved: 0, pull: 0, given: 0, lit: 0, top: [0, 0, 0], eel: 1, drop: [0, 0, 0, 0] }); if (more) word(s, 'Same player shoots again');
}

/* ---------- How it rolls ---------- */
/** Push a ball out of something and bounce it. (nx, ny) points at the ball, (cx, cy) is how fast the thing itself moves there. Gives the speed of the hit. */
function bounce(b, nx, ny, deep, e, cx = 0, cy = 0) {
  b.x += nx * deep; b.y += ny * deep; const vx = b.vx - cx, vy = b.vy - cy, vn = vx * nx + vy * ny; if (vn >= 0) return 0;
  const q = -vn < .5 ? 0 : e * (1 - Math.min(.35, -vn * .008)), tx = vx - vn * nx, ty = vy - vn * ny, slow = 1 - Math.min(.03, -vn * .004); b.vx = cx + tx * slow - vn * q * nx; b.vy = cy + ty * slow - vn * q * ny; return -vn;
}
const LOOK = { hx: 0, hy: 0, u: 0 };
/** The nearest point of a line. */
function nearest(x, y, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, u = near(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); LOOK.hx = ax + dx * u; LOOK.hy = ay + dy * u; LOOK.u = u; return LOOK; }
function line(p, s, b, o) {
  const m = R + o.w; if (b.y < o.lo - m || b.y > o.hi + m || b.x < o.le - m || b.x > o.ri + m) return; const h = nearest(b.x, b.y, o.a[0], o.a[1], o.b[0], o.b[1]), dx = b.x - h.hx, dy = b.y - h.hy, d = Math.hypot(dx, dy); if (d >= m || d < 1e-9) return;
  if (o.one && (b.vx * o.one[0] + b.vy * o.one[1] > 0 || dx * o.one[0] + dy * o.one[1] < 0)) return; const v = bounce(b, dx / d, dy / d, m - d, o.e); if (v && o.k) hit(p, s, o, b, v); else if (v > 5) say(s, 'wall');
}
for (const o of [...LINES, ...DROPS, ...STANDS]) { o.lo = Math.min(o.a[1], o.b[1]); o.hi = Math.max(o.a[1], o.b[1]); o.le = Math.min(o.a[0], o.b[0]); o.ri = Math.max(o.a[0], o.b[0]); }
function round(p, s, b, o) { const dx = b.x - o.x, dy = b.y - o.y, m = R + o.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || !d2) return; const d = Math.sqrt(d2), v = bounce(b, dx / d, dy / d, m - d, o.e); if (v && o.k) hit(p, s, o, b, v); else if (v > 5) say(s, 'wall'); }
/** Where a flipper's tip is, for an angle: down is positive. */
const tip = (p, i, a) => [PIVOT[i][0] + (i ? -1 : 1) * Math.cos(a) * p.long, PIVOT[i][1] + Math.sin(a) * p.long];
function flipper(p, s, b, i) {
  const [ax, ay] = PIVOT[i]; if (Math.abs(b.x - ax) > p.long + .6 || Math.abs(b.y - ay) > p.long + .4) return; const [bx, by] = tip(p, i, s.f[i]), h = nearest(b.x, b.y, ax, ay, bx, by), w = .2 - .07 * h.u, dx = b.x - h.hx, dy = b.y - h.hy, d = Math.hypot(dx, dy), m = R + w; if (d >= m || d < 1e-9) return;
  const nx = dx / d, ny = dy / d, q = s.w[i] * (i ? -1 : 1), cx = -q * (h.hy + ny * w - ay), cy = q * (h.hx + nx * w - ax); const v = bounce(b, nx, ny, m - d, .32, cx, cy); if (v > 4) say(s, 'rubber');
}
const UP = 15, DOWN = 10;
/** A sixtieth of a second. hands = [left, right, pulling the spring, a push to the side: -1, 1 or 0]. */
function tick(p, s, hands) {
  s.t++; for (const f of s.fx) f.a++; if (s.fx.length) s.fx = s.fx.filter(f => f.a < (f.k === 'word' ? 110 : f.k === 'pts' ? 45 : 10)); for (let i = 0; i < 3; i++) if (s.hot[i]) s.hot[i]--; if (s.over) return;
  if (s.wait && !--s.wait) { s.drop = [0, 0, 0, 0]; say(s, 'reset'); } if (s.orb) s.orb--; if (s.saved > 0 && s.b.some(b => !b.in)) s.saved--; s.shake = Math.max(0, s.shake - .006);
  if (hands[3] && !s.tilt && s.b.some(b => !b.in)) { for (const b of s.b) if (!b.in) { b.vx += hands[3] * 2.4; b.vy -= 1.3; } s.shake += 1; s.fx.push({ k: 'nudge', d: hands[3], a: 0 }); say(s, 'nudge'); if (s.shake > 2.6) { s.tilt = 1; s.both = 0; word(s, 'TILT'); say(s, 'tilt'); } }
  const waiting = s.b.find(b => b.in); // the spring
  if (waiting) { if (hands[2]) s.pull = Math.min(1, s.pull + 1 / 55); else if (s.pull > 0) { if (s.pull > .06 && waiting.y > 13) { waiting.vy = -(7 + 17.5 * s.pull + chance(s) * .25); waiting.in = 0; waiting.up = 1; say(s, 'plunge'); if (!s.shot) { s.shot = 1; s.saved = Math.max(s.saved, p.save * SEC); } } s.pull = 0; } }
  for (let i = 0; i < 2; i++) { if (hands[i] && !s.up[i] && !s.tilt) say(s, 'flip'); s.up[i] = hands[i] ? 1 : 0; }
  for (let k = 0; k < SUB; k++) {
    for (let i = 0; i < 2; i++) { const to = hands[i] && !s.tilt ? -LIFT : LIFT, a = s.f[i], step = (to < a ? UP : DOWN) * DT; s.w[i] = 0; if (Math.abs(to - a) <= step) { s.w[i] = (to - a) / DT; s.f[i] = to; } else { s.w[i] = to < a ? -UP : DOWN; s.f[i] += s.w[i] * DT; } }
    for (const b of s.b) {
      if (b.in) { b.y = 13.6 + s.pull * .55; continue; } if (b.stay) continue;
      const y0 = b.y; b.vy += p.g * DT; const slow = 1 - .1 * DT, v = Math.hypot(b.vx, b.vy); b.vx *= slow; b.vy *= slow; if (v > 34) { b.vx *= 34 / v; b.vy *= 34 / v; } b.x += b.vx * DT; b.y += b.vy * DT;
      if (b.y < ARCH.y) { const dx = b.x - ARCH.x, dy = b.y - ARCH.y, d = Math.hypot(dx, dy), m = ARCH.r - R; if (d > m) bounce(b, -dx / d, -dy / d, d - m, .3); }
      if (b.x > 8.9 && b.y > 4.3) { for (let i = 0; i < LINES.length; i++) if (LINES[i].ri > 8.9) line(p, s, b, LINES[i]); if (b.y > 13.6 && b.vy > 0) { b.in = 1; b.x = LANE; b.vx = b.vy = 0; b.y = 13.6; } if (b.x > 9.1) continue; }
      for (let i = 0; i < LINES.length; i++) line(p, s, b, LINES[i]); for (let i = 0; i < 4; i++) if (!s.drop[i]) line(p, s, b, DROPS[i]); for (let i = 0; i < 3; i++) { line(p, s, b, STANDS[i]); round(p, s, b, BUMPS[i]); } for (let i = 0; i < POSTS.length; i++) round(p, s, b, POSTS[i]);
      flipper(p, s, b, 0); flipper(p, s, b, 1); over(p, s, b, y0);
      const cx = b.x - CLAM[0], cy = b.y - CLAM[1]; if (b.free) b.free--; if (!s.tilt && !s.held && !b.free && cx * cx + cy * cy < .035 && Math.hypot(b.vx, b.vy) < 16) { b.stay = 1; b.x = CLAM[0]; b.y = CLAM[1]; b.vx = b.vy = 0; s.held = 60; clam(p, s); break; }
      if (s.eel && !s.tilt && b.y > EEL[1] && b.x < .95 && b.vy > 0) { b.vy = -21 - chance(s); b.vx = 0; s.eel = 0; pay(s, 100); say(s, 'eel'); word(s, 'Zap! The eel sends it back'); }
    }
    if (s.b.length > 1) for (let i = 1; i < s.b.length; i++) for (let j = 0; j < i; j++) { const a = s.b[i], b = s.b[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (d >= 2 * R || d < 1e-9 || a.in || b.in) continue; const nx = dx / d, ny = dy / d, over = (2 * R - d) / 2, vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (!a.stay) { a.x += nx * over; a.y += ny * over; } if (!b.stay) { b.x -= nx * over; b.y -= ny * over; } if (vn < 0) { const q = -vn * .92; if (!a.stay) { a.vx += nx * q; a.vy += ny * q; } if (!b.stay) { b.vx -= nx * q; b.vy -= ny * q; } } }
  }
  if (s.held && !--s.held) for (const b of s.b) if (b.stay) { b.stay = 0; b.free = 40 * SUB; b.y += .1; b.vx = 3.4 + chance(s) * 1.6; b.vy = 7 + chance(s) * 1.5; say(s, 'kick'); }
  if (s.spin[1]) { const was = Math.floor(s.spin[0]); s.spin[0] += s.spin[1] / SEC; const n = Math.abs(Math.floor(s.spin[0]) - was); if (n) { pay(s, n * (s.orb ? 300 : 100)); } s.spin[1] *= .978; if (Math.abs(s.spin[1]) < .8) s.spin[1] = 0; }
  const b = s.b[0]; if (b && !b.in && !b.stay && !s.held && !hands[0] && !hands[1] && Math.hypot(b.vx, b.vy) < .6) { if (++s.idle > 240) { s.idle = 0; b.vx += b.x < 4.6 ? 4 : -4; b.vy -= 5; say(s, 'nudge'); } } else s.idle = 0; // a ball that lies still gets a push
  const n = s.b.length; if (n) { s.b = s.b.filter(b => b.y < 14.85 || b.in || b.x > 9.05); if (s.b.length < n) drained(p, s); } else counting(p, s);
}
/** A ball in the clam. When it's open, it keeps the first one, and the next one sets both free. */
function clam(p, s) {
  pay(s, 1000, 2.4, 5.4); say(s, 'clam'); fish(s);
  if (s.open === 1) { s.open = 2; s.b = s.b.filter(b => !b.stay); s.held = 0; s.b.push(spot()); s.pearl = 1; word(s, 'The clam keeps this one'); }
  else if (s.open === 2) { s.open = 0; s.pearl = 0; s.both = 1; s.b.push({ x: CLAM[0] + .1, y: CLAM[1] + .55, vx: 5, vy: 5, free: 40 * SUB }); word(s, 'Two balls, double points!'); say(s, 'both'); }
}
/* ---------- The table, as a picture ---------- */
const ORANGE = '#ff8b4f', CREAM = '#fff4dc', NIGHT = '#0b2230', GOLD = '#ffcf4a', PINK = '#ff7f95';
const trail = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); }, disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); }, bar = (c, col, x, y, w, h, r) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
/** A branch of coral that forks. */
function coral(c, x, y, a, long, wide, col, n = 4) { const X = x + Math.cos(a) * long, Y = y + Math.sin(a) * long; c.strokeStyle = col; c.lineWidth = wide; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (n) for (const q of [-.5, .42]) coral(c, X, Y, a + q, long * .76, wide * .74, col, n - 1); }
/** A little tilapia looking to the right, one unit long. */
function fishy(c, a, b, eye = NIGHT) { c.fillStyle = b; c.beginPath(); c.moveTo(-.3, 0); c.quadraticCurveTo(-.5, -.3, -.56, -.27); c.quadraticCurveTo(-.46, 0, -.56, .27); c.quadraticCurveTo(-.5, .3, -.3, 0); c.fill(); c.beginPath(); c.moveTo(-.18, -.2); c.quadraticCurveTo(0, -.46, .2, -.18); c.fill(); c.fillStyle = a; c.beginPath(); c.ellipse(.05, 0, .42, .25, 0, 0, 7); c.fill(); c.strokeStyle = b; c.lineWidth = .05; for (const x of [-.12, .02]) { c.beginPath(); c.moveTo(x, -.19); c.quadraticCurveTo(x + .07, 0, x, .19); c.stroke(); } c.fillStyle = '#fff'; disc(c, .28, -.05, .075); c.fill(); c.fillStyle = eye; disc(c, .3, -.05, .042); c.fill(); }
/** Everything on the table that never changes. */
function table(c) {
  const inside = () => { c.beginPath(); c.moveTo(.13, 15); c.lineTo(.13, 5); c.arc(5, 5, 4.87, Math.PI, 0); c.lineTo(9.87, 15); c.closePath(); };
  c.save(); inside(); const g = c.createLinearGradient(0, 0, 0, 15); g.addColorStop(0, '#2fa3a8'); g.addColorStop(.35, '#1b7a8c'); g.addColorStop(.75, '#125069'); g.addColorStop(1, '#0d3650'); c.fillStyle = g; c.fill(); c.clip();
  c.fillStyle = 'rgba(255,255,255,.06)'; for (const [x, w] of [[2.2, .9], [4.4, 1.5], [7.2, .8]]) { trail(c, [[x, 0], [x + w, 0], [x + w + 2.6, 11], [x + 1.2, 11]]); c.fill(); } // light from above
  c.globalAlpha = .32; coral(c, 3.1, 11.4, -1.9, .95, .24, '#ff8a76'); coral(c, 6.5, 11.4, -1.35, .9, .22, '#f4a14c'); coral(c, 7.9, 10.4, -1.7, .7, .18, '#ff8a76', 3); c.globalAlpha = .3; for (const [x, h] of [[1.25, 2.4], [7.3, 3], [1.6, 1.7]]) { c.strokeStyle = '#3fbf8a'; c.lineWidth = .16; c.beginPath(); c.moveTo(x, 10); c.bezierCurveTo(x - .6, 10 - h * .3, x + .6, 10 - h * .7, x - .1, 10 - h); c.stroke(); } c.globalAlpha = 1;
  c.save(); c.translate(4.65, 8.75); c.scale(3.7, 3.7); c.globalAlpha = .95; fishy(c, '#f2a24b', '#d9663a'); c.restore(); c.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, y, r] of [[6.75, 8.15, .1], [7, 7.75, .14], [6.8, 7.3, .08]]) { disc(c, x, y, r); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(9.05, 3.6, .82, 12); c.restore();
  // the rock with the clam in it
  c.fillStyle = '#a4506a'; trail(c, [[1.42, 3.95], [1.42, 6.5], [1.82, 6.56], [1.86, 6.05], [2.08, 5.72], [2.62, 5.72], [2.86, 6.05], [2.9, 6.5], [2.86, 5.8], [2.14, 5.2], [1.74, 3.95]]); c.closePath(); c.fill(); c.fillStyle = '#d3728a'; for (const [x, y, r] of [[1.6, 4.6, .09], [1.7, 5.2, .11], [1.6, 5.8, .09], [2.15, 5.5, .08], [2.6, 5.62, .07]]) { disc(c, x, y, r); c.fill(); }
  c.fillStyle = '#a4506a'; trail(c, [[.13, 6.6], [.7, 7.15], [.27, 9.65], [.13, 9.95]]); c.closePath(); c.fill();
  // the triangles over the flippers
  for (const m of [0, 1]) { c.save(); if (m) { c.translate(9.25, 0); c.scale(-1, 1); } c.fillStyle = '#e4566f'; trail(c, [[1.75, 10.2], [1.75, 11.5], [2.7, 11.95]]); c.closePath(); c.fill(); c.translate(2.02, 11.25); c.rotate(.5); c.scale(.62, .62); fishy(c, '#ffd977', '#ff9d3c'); c.restore(); }
  // rubber and rails
  c.lineCap = c.lineJoin = 'round'; for (const dark of [1, 0]) for (const o of LINES) { if (o.one) continue; trail(c, [o.a, o.b]); c.lineWidth = dark ? .22 : .13; c.strokeStyle = dark ? 'rgba(6,24,36,.55)' : o.k === 'sling' ? CREAM : o.a[1] < 2 ? GOLD : '#bfe3e6'; c.stroke(); }
  c.fillStyle = '#a4506a'; trail(c, [[9.05, 8.95], [8.62, 9.5], [9.05, 9.95]]); c.closePath(); c.fill();
  for (const o of LINES) if (o.one) { trail(c, [o.a, o.b]); c.lineWidth = .08; c.strokeStyle = '#ffb35c'; c.stroke(); }
  c.lineWidth = .22; c.strokeStyle = '#7a4a2a'; inside(); c.stroke(); c.lineWidth = .08; c.strokeStyle = '#c98a4e'; inside(); c.stroke();
  for (const o of POSTS) { c.fillStyle = 'rgba(6,24,36,.5)'; disc(c, o.x + .03, o.y + .05, o.r + .03); c.fill(); c.fillStyle = CREAM; disc(c, o.x, o.y, o.r); c.fill(); c.fillStyle = '#e4566f'; disc(c, o.x, o.y, o.r * .5); c.fill(); }
}
/** What covers the bottom: the ball rolls away under it. */
function apron(c) { c.fillStyle = '#7a4a2a'; trail(c, [[.05, 14.05], [2.9, 14.3], [6.35, 14.3], [9, 14.05], [9, 15], [.05, 15]]); c.closePath(); c.fill(); c.strokeStyle = '#c98a4e'; c.lineWidth = .07; trail(c, [[.1, 14.08], [2.9, 14.33], [6.35, 14.33], [8.95, 14.08]]); c.stroke(); }
const urchin = (c, hot) => { c.fillStyle = 'rgba(6,24,36,.45)'; disc(c, .05, .09, .66); c.fill(); c.fillStyle = hot ? '#fff0a8' : '#5b3a86'; c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, r = i % 2 ? .47 : .66; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = CREAM; disc(c, 0, 0, .46); c.fill(); c.fillStyle = hot ? '#ffb347' : '#a874d6'; disc(c, 0, 0, .39); c.fill(); c.fillStyle = NIGHT; for (const x of [-.13, .13]) { disc(c, x, -.05, .055); c.fill(); } c.strokeStyle = NIGHT; c.lineWidth = .05; c.beginPath(); if (hot) { disc(c, 0, .14, .07); } else c.arc(0, .04, .13, .4, 2.74); c.stroke(); };
const pearl = c => { c.fillStyle = 'rgba(4,16,26,.5)'; disc(c, .22, .34, 1); c.fill(); const g = c.createRadialGradient(-.35, -.4, .05, 0, 0, 1.05); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#f3f6fa'); g.addColorStop(.8, '#b9c4d2'); g.addColorStop(1, '#7f8da0'); c.fillStyle = g; disc(c, 0, 0, 1); c.fill(); };
/** A lamp in the table, on or off, with a letter if it has one. */
const lamp = (c, on, x, y, r, t, col = GOLD) => { sprite(c, `tilamp${on ? col : ''}`, [-1.5, -1.5, 3, 3], x, y, r, k => { if (on) { const g = k.createRadialGradient(0, 0, .3, 0, 0, 1.45); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,210,90,0)'); k.globalAlpha = .55; k.fillStyle = g; disc(k, 0, 0, 1.45); k.fill(); k.globalAlpha = 1; } k.fillStyle = 'rgba(6,24,36,.6)'; disc(k, 0, 0, 1); k.fill(); k.fillStyle = on ? col : '#2d6577'; disc(k, 0, 0, .84); k.fill(); }); if (t) caption(c, t, x, y, r * 1.25, on ? NIGHT : '#9cc7cf', null); };

/* ---------- Playing it ---------- */
function view(G) {
  const { p } = G, wide = (G.tall || 1.5) < 1.05, low = wide && innerHeight < 520, PANEL = 1.42, H = wide ? low ? 10.6 : 14.8 : 14.8 + PANEL, W = wide ? near(H / (G.tall || .6), 16, 30) : 10, X0 = wide ? W / 2 - 5 : 0;
  let clock = 0, said = '', begun = G.s.t > 0, seen = null, cam = low ? 14.8 - H : 0, wheel = [], shook = 0; const hands = [0, 0, 0, 0], down = new Map(), held = {};
  /** The score wheels: every digit rolls to where it should be. */
  function wheels(c, x, y, z, q) {
    const n = 6; bar(c, NIGHT, x - .12 * z, y - .12 * z, (n * .8 + .24) * z, 1.24 * z, .16 * z); if (seen !== G.s) { seen = G.s; wheel = []; }
    for (let i = 0; i < n; i++) { const to = Math.floor(q / 10 ** (n - 1 - i)), at = wheel[i] === undefined || G.won || G.s.over || to < wheel[i] - .01 ? wheel[i] = to : wheel[i] = to - wheel[i] > 4 ? to - 4 : to - wheel[i] < .02 ? to : wheel[i] + Math.max(.02, (to - wheel[i]) * .16), a = Math.floor(at), f = at - a, X = x + i * .8 * z; c.save(); c.beginPath(); c.rect(X + .03 * z, y, .74 * z, z); c.clip(); c.fillStyle = CREAM; c.fillRect(X, y, .8 * z, z); for (const [d, off] of f ? [[a, -f], [a + 1, 1 - f]] : [[a, 0]]) caption(c, d % 10, X + .4 * z, y + (.5 + off) * z, .86 * z, '#1c2a33', null); c.restore(); }
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, y, n * .8 * z, .13 * z); c.fillRect(x, y + .87 * z, n * .8 * z, .13 * z);
  }
  const best = () => p.endless && G.rec && G.rec.peak, sign = () => p.endless ? G.pair || (best() ? `Best ${SHOW(best())}` : 'High score') : `Goal ${SHOW(p.goal)}`;
  function flipper(c, i, a) { c.save(); c.translate(PIVOT[i][0], PIVOT[i][1]); if (i) c.scale(-1, 1); c.rotate(a); sprite(c, 'tilflip' + p.long, [-.5, -.45, p.long + .9, .95], 0, 0, 1, k => { const L = p.long; k.fillStyle = 'rgba(6,24,36,.45)'; k.beginPath(); k.ellipse(L / 2, .12, L / 2 + .2, .2, 0, 0, 7); k.fill(); k.fillStyle = '#d9562f'; k.beginPath(); k.moveTo(-.08, 0); k.quadraticCurveTo(-.4, -.36, -.42, -.3); k.quadraticCurveTo(-.3, 0, -.42, .3); k.quadraticCurveTo(-.4, .36, -.08, 0); k.fill(); k.fillStyle = ORANGE; k.beginPath(); k.arc(0, 0, .2, Math.PI / 2, Math.PI * 1.5); k.lineTo(L, -.13); k.arc(L, 0, .13, -Math.PI / 2, Math.PI / 2); k.closePath(); k.fill(); k.strokeStyle = '#ffd9b0'; k.lineWidth = .06; for (const x of [.3, .55, .8]) { k.beginPath(); k.moveTo(x, -.15); k.quadraticCurveTo(x + .06, 0, x, .15); k.stroke(); } k.fillStyle = '#fff'; disc(k, L - .12, -.03, .075); k.fill(); k.fillStyle = NIGHT; disc(k, L - .1, -.03, .042); k.fill(); k.fillStyle = '#c9d6de'; disc(k, 0, 0, .1); k.fill(); }); c.restore(); }
  /** The part of the table that changes: lamps, targets, what moves. */
  function moving(c, s) {
    const on = !s.tilt, blink = Math.floor(s.t / 18) % 2, tw = Math.floor(s.t / 9) % 2;
    TOPS.forEach((x, i) => lamp(c, on && s.top[i], x, 2.2, .3, 'SEA'[i])); [2, 3, 5].forEach((n, i) => lamp(c, on && s.mult >= n, 3.65 + i, 10.25, .33, n + 'x', '#ff9d5c'));
    lamp(c, on && s.orb > 0 && tw, .77, 4.75, .22, '', '#8ff0c4'); lamp(c, on && s.eel, EEL[0], 12.6, .26, '', '#8fe3ff'); lamp(c, on && s.open > 0 && blink, 2.36, 7.1, .27, '', PINK);
    // fish in the net
    const net = c2 => { c2.fillStyle = 'rgba(6,24,36,.62)'; c2.beginPath(); c2.roundRect(-1.35, -.42, 2.7, .84, .42); c2.fill(); }; sprite(c, 'tilnet', [-1.4, -.5, 2.8, 1], 4.65, 11.2, 1, net); sprite(c, 'tilbonus', [-.62, -.5, 1.24, 1], 3.87, 11.2, .85, k => fishy(k, '#ffd977', '#ff9d3c')); caption(c, `${s.fish}${s.mult > 1 ? ' x ' + s.mult : ''}`, 5.15, 11.2, .52, CREAM, null);
    DROPS.forEach((o, i) => { const up = !s.drop[i], [x, y] = o.a, [u, v] = o.b, mx = (x + u) / 2, my = (y + v) / 2, a = Math.atan2(v - y, u - x); c.save(); c.translate(mx, my); c.rotate(a); bar(c, up ? NIGHT : 'rgba(6,24,36,.5)', -.27, -.1, .54, .2, .05); if (up) bar(c, on ? GOLD : '#8a8060', -.24, -.08, .48, .14, .04); c.restore(); caption(c, 'FISH'[i], mx + .42, my, .4, up ? '#9cc7cf' : GOLD, null); });
    STANDS.forEach((o, i) => { const y = (o.a[1] + o.b[1]) / 2; bar(c, NIGHT, 8.88, o.a[1], .16, o.b[1] - o.a[1], .05); bar(c, s.stand[i] ? GOLD : PINK, 8.87, o.a[1] + .04, .12, o.b[1] - o.a[1] - .08, .04); sprite(c, 'tilstar' + (s.stand[i] ? 1 : 0), [-1.1, -1.1, 2.2, 2.2], 8.5, y, .2, k => { k.fillStyle = s.stand[i] ? GOLD : '#2d6577'; k.beginPath(); for (let n = 0; n < 10; n++) { const a = n * Math.PI / 5 - Math.PI / 2, r = n % 2 ? .5 : 1; k.lineTo(Math.cos(a) * r, Math.sin(a) * r); } k.closePath(); k.lineJoin = 'round'; k.fill(); }); });
    BUMPS.forEach((o, i) => { const hot = s.hot[i] > 0; if (s.lit && on) { c.globalAlpha = .35 + .15 * Math.sin(s.t * .12); dot(c, GOLD, o.x, o.y, .82); c.globalAlpha = 1; } sprite(c, 'tilurch' + (hot ? 1 : 0), [-.75, -.75, 1.6, 1.6], o.x, o.y, hot ? 1.07 : 1, k => urchin(k, hot)); });
    { const a = Math.abs(Math.cos(s.spin[0] * Math.PI)), [x, y] = SPIN; bar(c, NIGHT, x - .55, y - .03, 1.1, .06, .03); bar(c, Math.floor(s.spin[0] + .5) % 2 ? CREAM : ORANGE, x - .42, y - .3 * a - .02, .84, .6 * a + .04, .05); }
    for (const f of s.fx) if (f.k === 'sling') { const m = f.i, k = Math.sin(Math.min(1, f.a / 8) * Math.PI) * .22, P = m ? [[7.5, 10.2], [7.02 - k, 11.05], [6.55, 11.95]] : [[1.75, 10.2], [2.22 + k, 11.05], [2.7, 11.95]]; c.strokeStyle = CREAM; c.lineWidth = .14; trail(c, P); c.stroke(); }
    // the eel at the side, the clam, the spring
    sprite(c, 'tileel' + (s.eel && on ? 1 : 0), [-.35, -.3, .7, .9], EEL[0], EEL[1] + .15, 1, k => { k.strokeStyle = s.eel && on ? '#7fe0ff' : '#33586a'; k.lineWidth = .2; k.beginPath(); k.moveTo(-.2, .5); k.quadraticCurveTo(-.3, .1, 0, .05); k.quadraticCurveTo(.25, 0, .12, -.15); k.stroke(); k.fillStyle = NIGHT; disc(k, .15, -.14, .035); k.fill(); });
    { const lift = s.open ? .55 : .12, [x, y] = CLAM, gem = s.pearl; c.save(); c.translate(x, y - .1); for (const q of [1, 0]) { c.save(); if (q) { c.translate(0, -.12); c.rotate(-lift); } c.fillStyle = q ? '#e889a6' : '#c9607f'; c.beginPath(); c.moveTo(-.42, 0); c.quadraticCurveTo(-.36, q ? -.42 : .3, 0, q ? -.42 : .3); c.quadraticCurveTo(.36, q ? -.42 : .3, .42, 0); c.closePath(); c.fill(); c.restore(); } if (gem) dot(c, '#fff', 0, -.12, .15); c.restore(); }
    { const y = 13.6 + R + s.pull * .55; c.strokeStyle = '#d6dfe6'; c.lineWidth = .07; c.beginPath(); const n = 6, bottom = 14.75; for (let i = 0; i <= n * 2; i++) c.lineTo(LANE + (i % 2 ? .2 : -.2), y + .1 + (bottom - y - .1) * i / (n * 2)); c.stroke(); bar(c, '#e4566f', LANE - .28, y, .56, .14, .06); }
    for (const b of s.b) if (!b.stay || !s.pearl) sprite(c, 'tilball', [-1.05, -1.05, 2.5, 2.6], b.x, b.y, R, pearl); flipper(c, 0, s.f[0]); flipper(c, 1, s.f[1]); sprite(c, 'tilapron', [0, 13.9, 9.1, 1.1], 0, 0, 1, apron);
    for (const f of s.fx) if (f.k === 'pts') { c.globalAlpha = Math.min(1, (45 - f.a) / 15); caption(c, SHOW(f.n), near(f.x, 1.2, 8.2), f.y - f.a * .012, .5, GOLD, NIGHT); c.globalAlpha = 1; }
  }
  const words = (c, a, b) => { const y = low ? H * .45 : 8.5 + (wide ? 0 : PANEL); bar(c, 'rgba(8,26,38,.88)', X0 + .5, y - .65, 8.3, b ? 2.05 : 1.3, .3); caption(c, a, X0 + 4.65, y, Math.min(.74, 7.6 / ZOG.girth(a)), GOLD, null); if (b) caption(c, b, X0 + 4.65, y + .82, Math.min(.5, 7.6 / ZOG.girth(b)), CREAM, null); };
  const paint = sketch(G, W, H, c => {
    const s = G.s, b = s.b[0], ty = wide ? 0 : PANEL; c.fillStyle = '#0b2433'; c.fillRect(0, 0, W, H); if (low) { let y = 0; for (const q of s.b) y = Math.max(y, q.in ? 13.6 : q.y + q.vy * .12); const to = near((b ? y : 14.8) - H * .55, 0, 14.8 - H); cam += (to - cam) * (go.going ? .09 : 1); }
    if (wide) for (const m of [0, 1]) { c.save(); if (m) { c.translate(W, 0); c.scale(-1, 1); } c.globalAlpha = .28; coral(c, X0 * .35, H + .4, -1.75, H * .14, .4, '#1f6d84'); coral(c, X0 * .7, H + .4, -1.4, H * .1, .3, '#1b5a70'); c.restore(); }
    const push = s.fx.find(f => f.k === 'nudge'), dx = push ? Math.sin(push.a / 10 * Math.PI) * .13 * push.d : 0; c.save(); c.translate(X0 + dx, ty - cam); sprite(c, 'tiltable', [0, 0, 10, 14.8], 0, 0, 1, table); moving(c, s); c.restore();
    if (wide) { const z = Math.min(1.3, (X0 - .8) / 5.1); caption(c, 'TILTAPIA', X0 / 2, H * .22, Math.min(1, (X0 - .8) / ZOG.girth('TILTAPIA')), ORANGE, NIGHT); wheels(c, X0 / 2 - 2.4 * z, H * .34, z, s.q); caption(c, sign(), X0 / 2, H * .34 + z * 1.75, Math.min(.62, (X0 - .8) / ZOG.girth(sign())), CREAM, null); const x = W - X0 / 2, ball = `Ball ${Math.min(s.n, p.balls)} of ${p.balls}`; caption(c, ball, x, H * .3, Math.min(.72, (X0 - .7) / ZOG.girth(ball)), CREAM, null); for (let i = 0; i < p.balls; i++) sprite(c, 'tilball', [-1.05, -1.05, 2.5, 2.6], x - .65 + i * .65, H * .3 + 1.05, i < p.balls - s.n + (s.over ? 0 : 1) ? .25 : .08, pearl); }
    else { bar(c, '#5a3320', 0, 0, W, PANEL + .1, 0); bar(c, '#c98a4e', 0, PANEL, W, .07, 0); wheels(c, .3, .24, .95, s.q); caption(c, sign(), 7.45, .45, Math.min(.5, 4.3 / ZOG.girth(sign())), CREAM, null); caption(c, `Ball ${Math.min(s.n, p.balls)} of ${p.balls}`, 7.45, 1.0, .5, GOLD, null); }
    const w = s.fx.find(f => f.k === 'word'); if (s.over) words(c, 'Game over', `${SHOW(s.q)} points`); else if (G.won) words(c, 'You made it!', `${SHOW(s.q)} points`); else if (!go.going && begun) words(c, 'Paused', 'Tap to go on'); else if (s.count > 0 || s.rest > 0 && !s.b.length) words(c, `${s.count} fish in the net`, `1,000 points each${s.mult > 1 ? `, times ${s.mult}` : ''}`); else if (w) { c.globalAlpha = Math.min(1, (110 - w.a) / 20); words(c, w.t); c.globalAlpha = 1; } else if (s.b.length === 1 && s.b[0].in && !s.pull && s.n === 1 && !s.shot) words(c, 'Hold to pull the spring', 'Let go to shoot');
  }, 2);
  const tell = () => { const s = G.s; return [s.n, s.over, s.open, s.both, s.tilt, s.b.length ? s.b[0].in || 0 : 9, s.t > 0, s.again].join(); };
  function step(dt) {
    clock += dt; while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); const s = G.s, spring = s.b.length === 1 && s.b[0].in; hands[2] = spring && (hands[0] || hands[1] || held[' '] || held.ArrowDown) ? 1 : 0; tick(p, s, hands); hands[3] = 0; if (p.endless && G.rec && !G.pair && s.q > (G.rec.peak || 0)) G.rec.peak = s.q; if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    const t = tell(); if (t !== said) { said = t; G.live(); } go.show(paint, clock);
  }
  const go = live(G, step, () => { down.clear(); hands[0] = hands[1] = 0; paint(); }, s => [[s, 'pull'], [s.f, 0, 1], ...s.b.map(b => [b, 'x', 'y', { tag: `${b.in || 0}${b.stay || 0}` }]), ...s.fx.map(f => [f, 'a'])]);
  const wake = () => { if (!go.going && !G.won && !G.s.over) { go.begin(); begun = true; } }, set = () => { hands[0] = [...down.values()].includes(0) || held.ArrowLeft || held.both ? 1 : 0; hands[1] = [...down.values()].includes(1) || held.ArrowRight || held.both ? 1 : 0; };
  const shove = () => { wake(); const b = G.s.b.find(b => !b.in); if (b) hands[3] = b.x < 4.63 ? 1 : -1; };
  const press = (el, side) => { el.addEventListener('pointerdown', e => { if (e.button || G.won) return; e.preventDefault(); e.stopPropagation(); /* or the board takes the finger over */ try { el.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } wake(); down.set(e.pointerId, typeof side === 'number' ? side : side(e)); set(); el.classList.add('on'); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, e => { if (down.delete(e.pointerId)) set(); el.classList.remove('on'); }); el.addEventListener('contextmenu', e => e.preventDefault()); };
  const cv = G.el.firstChild; cv.style.touchAction = 'none'; press(cv, e => { const r = cv.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? 0 : 1; });
  G.pad.innerHTML = '<div class="flips"><button class="key">Left</button><button class="key">Nudge</button><button class="key">Right</button></div>'; const [L, N, Q] = G.pad.firstChild.children; press(L, 0); press(Q, 1); N.onpointerdown = e => { e.preventDefault(); shove(); }; for (const b of [L, Q]) b.onclick = e => { if (!e.detail) { const i = b === L ? 0 : 1; wake(); down.set('k', i); set(); setTimeout(() => { down.delete('k'); set(); }, 160); } }; N.onclick = e => { if (!e.detail) shove(); };
  return { w: W, h: H, step, draw() { if (!G.s.t) begun = go.going; paint(); },
    key(k) { if (k === 'ArrowUp') { shove(); return true; } if (!/^(ArrowLeft|ArrowRight|ArrowDown| |Enter)$/.test(k)) return false; wake(); const q = k === 'Enter' ? ' ' : k; held[q] = 1; if (q === ' ' || q === 'ArrowDown') held.both = !(G.s.b.length === 1 && G.s.b[0].in); set(); return true; },
    up(k) { const q = k === 'Enter' ? ' ' : k; delete held[q]; if (q === ' ' || q === 'ArrowDown') held.both = false; set(); } };
}

ZOG.add({
  id: 'tiltapia', name: 'Tiltapia', kind: 'Old-school pinball', arcade: true, noTime: true, quick: true, unit: 'game',
  goal: 'Old-school pinball on a coral reef: two fish for flippers, grumpy sea urchins, score wheels that roll, and an eel that sends lost balls back.',
  theme: { bg: '#0d2b3a', rise: '#1a4a60', line: '#3b7a92', text: '#fff4dc', dim: '#b9d6da', hot: '#ffcf4a', ink: '#0b2230' },
  art: '', // drawn below, once the shapes are ready
  keys: 'Left and Right flip the fish, and the space bar flips both. While a ball is on the spring, hold the space bar to pull it, and let go to shoot. Up gives the table a nudge.',
  rules: ['<b>Hold</b> anywhere to pull the spring, and let go to shoot. The longer you hold, the harder it goes.', 'Tap the <b>left half</b> or the <b>right half</b> of the screen to flip that fish. Hold it up to catch the ball, and let it roll down before you flip again. That\'s how you aim.', 'Sea urchins give 100 points a bump. Roll through all of <b>S E A</b> at the top and they give 300, and your bonus grows to 2, 3 and then 5 times.', 'Every tenth bump, the lane up the right side, and every finished set of letters or stars puts a <b>fish</b> in your net. When the ball is lost, each fish counts for 1,000 points, times your bonus.', 'Hit all four letters of <b>F I S H</b> on the left and the clam opens. It keeps the first ball you put in it. Put in the next one and you play with <b>two balls</b>, for double points.', 'The <b>eel</b> in the left corner sends one ball back up, each turn. Hit the three stars on the right to wake it again.', 'The lane on the left spins the paddle: 100 points a turn, or 300 when you\'ve just gone up the right side.', '<b>Nudge</b> the table when the ball is about to slip away. Do it too often and it <b>tilts</b>: the fish go limp, and the net is empty.', 'On Expert, no lost ball comes back. On the other levels, one that\'s gone within a few seconds does.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, noTime: true, turns: v.turns, noUndo: v.turns, best: v.endless && !v.turns ? n => n ? `best: ${SHOW(n)}` : '' : undefined }])), make, start, won, lost, view, rev: 1,
  rate: (p, s) => p.endless ? 0 : [s.n < p.balls ? 3 : 2, 'Get there with a ball to spare for all three stars.'],
  miles: (p, s) => p.endless && [s.q, [5000, 10000, 20000, 35000, 50000, 75000, 100000], n => `at ${SHOW(n)} points`],
  extra: (p, s) => p.endless ? `${SHOW(s.q)} points with three balls.${s.best && s.q > s.best ? ' That\'s your best game yet!' : s.best ? ` Your best is ${SHOW(s.best)}.` : ''}` : `${SHOW(s.q)} points, on ball ${s.n} of ${p.balls}.`,
  points: (p, s) => s.q, tell: n => `${SHOW(n)} points`,
  status: (p, s) => s.over ? `That was the last ball. ${SHOW(s.q)} points.` : !s.b.length ? 'The fish in the net are counted.' : s.tilt ? 'Tilt! The fish sleep until the next ball.' : s.b.length === 1 && s.b[0].in ? s.again && s.t ? 'Same player shoots again.' : 'Hold to pull the spring, and let go to shoot.' : s.both ? 'Two balls! Everything counts double.' : s.open === 2 ? 'Put this ball in the clam too, and you get both.' : s.open ? 'The clam is open. Shoot the ball into it!' : 'Hit F I S H on the left to open the clam.'
});
const T = ZOG.get('tiltapia'); T.parts = { R, LV, LINES, DROPS, STANDS, POSTS, BUMPS, PIVOT, ARCH, TOPS, CLAM, SPIN, RIGHT, EEL, LANE, LIFT, make, start, tick, tip, won, lost };
T.art = '<rect width="120" height="90" fill="#1b7a8c"/><path d="M0 0H120V26Q90 14 60 18T0 26z" fill="#2fa3a8"/><path d="M18 90V74M18 80L10 70M18 78L26 68M104 90V72M104 82L112 72M104 80L96 70" stroke="#ff8a76" stroke-width="5" stroke-linecap="round" opacity=".55"/>' +
  [[34, 26, 1], [88, 26, 0], [62, 32, 0]].map(([x, y, hot]) => `<g transform="translate(${x} ${y}) scale(17)"><path d="M${Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, r = i % 2 ? .47 : .68; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; }).join('L')}z" fill="${hot ? '#fff0a8' : '#5b3a86'}"/><circle r=".46" fill="#fff4dc"/><circle r=".39" fill="${hot ? '#ffb347' : '#a874d6'}"/><circle cx="-.13" cy="-.05" r=".06" fill="#0b2230"/><circle cx=".13" cy="-.05" r=".06" fill="#0b2230"/><path d="M-.12 .1Q0 .22 .12 .1" fill="none" stroke="#0b2230" stroke-width=".06" stroke-linecap="round"/></g>`).join('') +
  [0, 1].map(m => `<g transform="${m ? 'translate(120 0) scale(-1 1) ' : ''}translate(${m ? 20 : 22} ${m ? 56 : 62}) rotate(${m ? 24 : -20})"><path d="M-2 0Q-11-10-12-8Q-8 0-12 8Q-11 10-2 0" fill="#d9562f"/><path d="M0-6L30-4A4 4 0 0 1 30 4L0 6A6 6 0 0 1 0-6z" fill="#ff8b4f"/><path d="M9-4.500Q11 0 9 4.500M16-4.500Q18 0 16 4.500" stroke="#ffd9b0" stroke-width="1.800" fill="none"/><circle cx="27" cy="-1" r="2.300" fill="#fff"/><circle cx="27.600" cy="-1" r="1.300" fill="#0b2230"/></g>`).join('') + '<circle cx="54" cy="52" r="6.500" fill="#b9c4d2"/><circle cx="53" cy="51" r="5" fill="#eef2f7"/><circle cx="51.500" cy="49" r="1.800" fill="#fff"/>';
}
