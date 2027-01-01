/* Paddlepus: a ball goes back and forth across a pond, from one platypus bill to the other. First to five. Or keep it going as long as you can. */
{
const { range, oval, svg, stamp, dot, caption, layer, rnd, sparks } = ZOG, SEC = 60, W = 10, D = 13, R = .3, WIDE = 1.15, ME = D - .95, IT = .95, GOAL = 5;
/* v = the speed of the ball, run = how fast the other one gets along, off = how far beside the ball it aims, ducks = how many swim across the middle. */
const LV = {
  easy: { name: 'Easy', info: 'A slow ball, and a sleepy platypus', v: 6.6, run: 2.6, off: 1.25 },
  medium: { name: 'Medium', info: 'A livelier ball', v: 8, run: 3.9, off: 1.12 },
  hard: { name: 'Hard', info: 'A fast ball, and a duck in the way', v: 9.2, run: 5.6, off: 1.04, ducks: 1 },
  expert: { name: 'Expert', info: 'Faster still, with two ducks', v: 10.4, run: 7.6, off: .96, ducks: 2 },
  endless: { name: 'Endless', info: 'One ball. How often can you hit it back?', v: 6.8, run: 30, off: .8, endless: true }
};
/** Put the ball down in front of whoever gets to serve: 1 = it comes down to you. */
function serve(s, L, way) { const a = (rnd(s) - .5) * .9; s.b = { x: W / 2, y: D / 2, vx: Math.sin(a) * L.v * .8, vy: Math.cos(a) * L.v * .8 * way }; s.hold = 55; s.v = L.v * .8; s.n = 0; aim(s, L); }
/** Where the ball will cross a line, with the sides of the pond counted in. */
function land(b, y) { let x = b.x + b.vx * (y - b.y) / b.vy; const a = R, w = W - 2 * R; x = ((x - a) % (2 * w) + 2 * w) % (2 * w); return a + (x > w ? 2 * w - x : x); }
function aim(s, L) { s.to = s.b.vy < 0 ? Math.max(.9, Math.min(W - .9, land(s.b, IT) + (rnd(s) - .5) * 2 * WIDE * L.off)) : W / 2 + (s.it.x - W / 2) * .5; }
function tick(s, L, C) {
  const b = s.b, m = s.me, was = m.x; m.x = Math.max(.8, Math.min(W - .8, m.x + C.dx + C.x * 9.5 / SEC)); m.v = m.v * .7 + (m.x - was) * SEC * .3; const d = s.to - s.it.x, go = L.run / SEC; s.it.x += Math.max(-go, Math.min(go, d));
  for (const k of s.ducks) { k.x += k.v / SEC; if (k.x < .9 || k.x > W - .9) { k.v = -k.v; k.x = Math.max(.9, Math.min(W - .9, k.x)); } }
  if (s.hold > 0) { s.hold--; return; }
  for (let i = 0; i < 2; i++) {
    b.x += b.vx / SEC / 2; b.y += b.vy / SEC / 2; if (b.x < R && b.vx < 0 || b.x > W - R && b.vx > 0) { b.vx = -b.vx; s.fx.push({ k: 'wall', x: b.x, y: b.y, t: s.t }); }
    for (const [q, y, way] of [[m, ME, -1], [s.it, IT, 1]]) if (b.vy * way < 0 && Math.abs(b.y - y) < R + .2 && Math.abs(b.x - q.x) < WIDE + R * .7) {
      s.v = Math.min(s.v < L.v ? L.v : s.v * 1.06, L.v * 2.1); let a = (b.x - q.x) / WIDE * .95 + (way < 0 ? Math.max(-.35, Math.min(.35, m.v * .04)) : (rnd(s) - .5) * .5); a = Math.max(-1.05, Math.min(1.05, a)); b.vx = Math.sin(a) * s.v; b.vy = Math.cos(a) * s.v * way; b.y = y + way * (R + .21); s.n++; q.hit = s.t; s.fx.push({ k: 'hit', x: b.x, y: b.y, t: s.t }); if (way < 0 && L.endless) { s.score++; if (s.score % 10 === 0) s.word = [`${s.score}!`, s.t]; } aim(s, L);
    }
    for (const k of s.ducks) { const x = b.x - k.x, y = b.y - D / 2, q = Math.hypot(x, y), r = R + .62; if (q < r && b.vx * x + b.vy * y < 0) { const nx = x / q, ny = y / q, v = 2 * (b.vx * nx + b.vy * ny); b.vx -= v * nx; b.vy -= v * ny; if (Math.abs(b.vy) < s.v * .35) { b.vy = Math.sign(b.vy || 1) * s.v * .35; } const n = s.v / Math.hypot(b.vx, b.vy); b.vx *= n; b.vy *= n; k.hit = s.t; s.fx.push({ k: 'duck', x: b.x, y: b.y, t: s.t }); aim(s, L); } }
  }
  if (b.y > -.7 && b.y < D + .7) return; const mine = b.y < 0; s.fx.push({ k: 'splash', x: b.x, y: mine ? .2 : D - .2, t: s.t });
  if (L.endless) { s.over = 1; return; } s.pt[+!mine]++; s.score = s.pt[0]; if (s.pt[0] >= GOAL) s.done = 1; else if (s.pt[1] >= GOAL) s.over = 1; else { s.word = [mine ? 'Your point!' : 'Their point', s.t]; serve(s, L, mine ? -1 : 1); }
}
/* A platypus from above, looking up: its wide bill is the paddle. */
const PLATY = [['#3a2419', oval(0, 1.5, .98, .9)], ['#7d5238', oval(0, 1.5, .88, .8)], ['#e08a3a', 'M-.8 1.1L-1.3 .78L-1.22 1.3L-.84 1.42z'], ['#e08a3a', 'M.8 1.1L1.3 .78L1.22 1.3L.84 1.42z'], ['#3a2419', oval(0, .68, .8, .66)], ['#8f6044', oval(0, .68, .71, .57)], ['#a97a58', oval(0, .9, .42, .26)], ['#fff', oval(-.37, .48, .17)], ['#fff', oval(.37, .48, .17)], ['#15151d', oval(-.35, .43, .095)], ['#15151d', oval(.35, .43, .095)]];
const BILL = [['#2b2233', 'M-1.16-.02Q-1.16-.3-.86-.3H.86Q1.16-.3 1.16-.02Q1.1 .22 .6 .34Q0 .42-.6 .34Q-1.1 .22-1.16-.02z'], ['#6d5a80', 'M-1.06-.02Q-1.05-.21-.84-.21H.84Q1.05-.21 1.06-.02Q1 .14 .56 .25Q0 .32-.56 .25Q-1 .14-1.06-.02z'], ['#9a86ae', 'M-.92-.06Q-.9-.15-.78-.15H.78Q.9-.15 .92-.06Q0-.01-.92-.06z'], ['#2b2233', oval(-.16, .12, .05, .035)], ['#2b2233', oval(.16, .12, .05, .035)]];
const DUCK = [['#8a5a10', oval(0, 0, .66, .56)], ['#ffd23f', oval(0, 0, .6, .5)], ['#ffe98a', oval(-.1, -.1, .34, .24)], ['#8a5a10', oval(.42, -.12, .31)], ['#ffd23f', oval(.42, -.12, .26)], ['#ff8a2a', 'M.62-.2L.94-.1L.62 .02z'], ['#15151d', oval(.48, -.18, .05)]];
const pond = layer(W, D, c => {
  c.fillStyle = '#1f7f93'; c.fillRect(0, 0, W, D); const g = c.createRadialGradient(W / 2, D / 2, 1, W / 2, D / 2, 8); g.addColorStop(0, 'rgba(120,225,225,.5)'); g.addColorStop(1, 'rgba(8,50,80,.45)'); c.fillStyle = g; c.fillRect(0, 0, W, D); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = .06; for (let i = 0; i < 16; i++) { const x = i * 3.7 % 9, y = .8 + i * .77; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .5, y - .22, x + 1, y); c.quadraticCurveTo(x + 1.4, y + .2, x + 1.8, y); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = .08; c.setLineDash([.35, .3]); c.beginPath(); c.moveTo(0, D / 2); c.lineTo(W, D / 2); c.stroke(); c.setLineDash([]); for (const [x, y, r] of [[.5, 4.4, .62], [9.6, 8.7, .7], [9.4, 3.1, .42], [.35, 9.9, .48]]) { dot(c, 'rgba(0,30,40,.25)', x + .06, y + .1, r); dot(c, '#3fae5a', x, y, r); c.fillStyle = '#1f7f93'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r + .03, -.5, .1); c.fill(); }
});
ZOG.cabinet({
  id: 'paddlepus', name: 'Paddlepus', kind: 'Ball across the pond', W, D, levels: LV, unit: 'match', noHearts: true, onBoard: 'slide', pads: { track: 'Slide here to move' },
  goal: 'Two platypuses, one ball. Hit it back with your bill, and get it past the other one. First to five points.',
  theme: { bg: '#0f4a5c', rise: '#17627a', line: '#3d97ad', text: '#f2fdff', dim: '#b5dde6', hot: '#ffd23f', ink: '#2b2208' },
  art: `<rect width="120" height="90" fill="#2a98ab"/><path d="M6 20q8-6 16 0t16 0M78 12q8-6 16 0t16 0M70 50q8-6 16 0t16 0" fill="none" stroke="#9be3e8" stroke-width="2.500" stroke-linecap="round"/><path d="M78 20L52 44" stroke="#fff" stroke-width="2.500" stroke-dasharray="1 7" stroke-linecap="round"/><g transform="translate(46 52) scale(24) rotate(-8)">${svg(PLATY)}${svg(BILL)}</g><circle cx="84" cy="14" r="8.500" fill="#fff" stroke="#123" stroke-width="2"/><path d="M79 10q4-4 8-2" stroke="#ee4b43" stroke-width="3" fill="none" stroke-linecap="round"/><g transform="translate(100 66) scale(15)">${svg(DUCK)}</g>`.replace(/(\.\d)00/g, '$1'),
  rules: ['Slide your finger on the strip under the pond, or on the pond itself, to move. On a keyboard, use the arrow keys.', 'The ball bounces off the sides. Get it past the other platypus and the point is yours. First to <b>five</b> wins.', 'Hit the ball with the edge of your bill to send it off at a sharp angle. Move while you hit it, and it goes along with you.', 'The longer a point takes, the faster the ball gets.', 'On Hard and Expert there are <b>ducks</b> in the way. The ball bounces right off them.', 'In <b>Endless</b> the other one never misses. Count how often you can hit the ball back.'],
  how: ['Slide on the strip under the pond to move.', 'Move with the arrow keys, or drag.'],
  start(s, L) { s.me = { x: W / 2, v: 0 }; s.it = { x: W / 2 }; s.pt = [0, 0]; s.ducks = range(L.ducks || 0).map(i => ({ x: 2.5 + i * 5, v: i ? -1.7 : 1.5 })); s.to = W / 2; serve(s, L, 1); },
  tick, glides: s => [[s.b, 'x', 'y'], [s.me, 'x'], [s.it, 'x'], ...s.ducks.map(k => [k, 'x'])],
  tell: n => ZOG.many(n, 'hit'), miles: [[10, 20, 35, 50, 70, 100], n => `at ${n} hits`], right: (s, L) => L.endless ? String(s.score) : `${s.pt[0]} : ${s.pt[1]}`, middle: (s, L) => L.endless ? s.best ? `Best: ${s.best}` : 'Keep it going' : `First to ${GOAL}`,
  rate: s => [s.pt[1] < 2 ? 3 : s.pt[1] < 4 ? 2 : 1, 'Give away no more than one point for all three stars.'], lose: s => `The other one got to ${GOAL} first. It was ${s.pt[0]} to ${s.pt[1]}.`, fell: (s, L) => L.endless ? 'Splash! It got past you.' : 'The match is over.', cheer: s => `You win it ${s.pt[0]} to ${s.pt[1]}!`,
  say: (s, L) => L.endless ? s.score ? `${ZOG.many(s.score, 'hit')} in a row.` : 'Don\'t let it get past you.' : s.pt[0] === s.pt[1] ? s.pt[0] ? `${s.pt[0]} all.` : 'Get the ball past the other platypus.' : s.pt[0] > s.pt[1] ? 'You\'re ahead!' : 'They\'re ahead. Hit it with the edge of your bill for a sharp angle.',
  paint(c, s) {
    pond(c); const b = s.b; for (const k of s.ducks) { dot(c, 'rgba(0,30,40,.25)', k.x, D / 2 + .22, .6); stamp(c, DUCK, k.x, D / 2, s.t - k.hit < 10 ? 1.15 : 1, k.v < 0); }
    for (const [q, y, way] of [[s.it, IT, -1], [s.me, ME, 1]]) { const k = s.t - q.hit < 9 ? .16 : 0; c.save(); c.translate(q.x, y); if (way < 0) c.rotate(Math.PI); stamp(c, PLATY, 0, k * .6, 1, false, Math.sin(s.t * .08) * .04); stamp(c, BILL, 0, -k, 1); c.restore(); }
    if (!s.over && !s.done) { dot(c, 'rgba(0,30,40,.28)', b.x + .1, b.y + .2, R); if (!s.hold || s.t % 16 < 11) { dot(c, '#1b2a3a', b.x, b.y, R + .05); dot(c, '#fff', b.x, b.y, R); c.strokeStyle = '#ee4b43'; c.lineWidth = .1; c.beginPath(); c.arc(b.x, b.y, R * .55, s.t * .12, s.t * .12 + 2.2); c.stroke(); } }
    sparks(c, s, { hit: ['#fff', 6, .8, .1], duck: ['#ffe27a', 6, .9, .12], wall: ['#bff', 4, .5, .08], splash: [['#fff', '#9be3e8'], 12, 1.5, .2] });
  }
});
}
