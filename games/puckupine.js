/* Puckupine: air hockey on ice, against a walrus. First to five goals. */
{
const { oval, svg, stamp, dot, layer, rnd, sparks } = ZOG, SEC = 60, W = 10, D = 14, R = .46, M = .84, GOAL = 5, HOLE = 2.55, MID = D / 2;
/* run = how fast the walrus moves, hit = how hard it strikes, slow = ticks before it sees what the puck does, miss = how far off it is. */
const LV = {
  easy: { name: 'Easy', info: 'A walrus that would rather nap', run: 3.3, hit: 6, slow: 26, miss: 1.5 },
  medium: { name: 'Medium', info: 'It plays along now', run: 4, hit: 8, slow: 19, miss: 1.4 },
  hard: { name: 'Hard', info: 'Quick, and it aims', run: 4.7, hit: 10, slow: 15, miss: 1.25 },
  expert: { name: 'Expert', info: 'It hardly lets anything in', run: 5.6, hit: 12.5, slow: 11, miss: 1.05 },
  endless: { name: 'Endless', info: 'One goal against you ends it, and the walrus gets better', run: 3.4, hit: 6.5, slow: 24, miss: 1.4, endless: true }
};
const keen = (s, L) => { if (!L.endless) return L; const k = Math.min(1, s.score / 14); return { run: 3.4 + 2.6 * k, hit: 6.5 + 6 * k, slow: 24 - 16 * k, miss: 1.4 - .5 * k }; };
function face(s, way) { s.b = { x: W / 2, y: MID + way * 1.9, vx: 0, vy: 0 }; s.it.x = W / 2; s.it.y = 2; s.it.vx = s.it.vy = 0; s.hold = 45; s.see = null; s.slow = 0; }
function bounce(s, q, quick) {
  const b = s.b, x = b.x - q.x, y = b.y - q.y, d = Math.hypot(x, y) || 1e-6, r = R + M; if (d >= r) return; const nx = x / d, ny = y / d; b.x = q.x + nx * r; b.y = q.y + ny * r; const v = (b.vx - q.vx) * nx + (b.vy - q.vy) * ny; if (v < 0) { b.vx -= 1.95 * v * nx; b.vy -= 1.95 * v * ny; if (v < -2) s.fx.push({ k: 'hit', x: b.x - nx * R, y: b.y - ny * R, t: s.t }); } const w = Math.hypot(b.vx, b.vy); if (w > quick) { b.vx *= quick / w; b.vy *= quick / w; }
}
/** What the walrus does: wait in front of its goal, go to where the puck comes down, and hit it back when it's slow enough to catch. */
function think(s, K) {
  const q = s.it, b = s.b; if (!s.see || s.t % Math.max(1, Math.round(K.slow)) === 0) s.see = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, e: (rnd(s) - .5) * 2 * K.miss }; const o = s.see; let X = W / 2 + (o.x - W / 2) * .42, Y = 1.7, v = K.run;
  if (o.y < MID + .2) { if (o.vy > 3 || o.y < q.y + .2) { X = o.x < W / 2 ? o.x + (o.y < q.y ? 1.5 : 0) : o.x - (o.y < q.y ? 1.5 : 0); Y = o.y < q.y ? .95 : 1.9; } else if (Math.hypot(o.vx, o.vy) < 7.5 || o.y > 3) { X = o.x + o.vx * .1 + o.e * .5; Y = o.y + o.vy * .1 - .2; v = o.y - q.y < 2.4 ? K.hit : K.run; } else { X = o.x + o.vx * .25 + o.e; Y = 1.5; } } else if (o.vy < -2) { const t = (1.7 - o.y) / o.vy; let x = o.x + o.vx * t; const w = W - 2 * R; x = ((x - R) % (2 * w) + 2 * w) % (2 * w); x = R + (x > w ? 2 * w - x : x); X = W / 2 + Math.max(-2.3, Math.min(2.3, x - W / 2 + o.e)); }
  const dx = X - q.x, dy = Y - q.y, d = Math.hypot(dx, dy) || 1, m = Math.min(v, d * 9); q.vx += (dx / d * m - q.vx) * .22; q.vy += (dy / d * m - q.vy) * .22; q.x = Math.max(M, Math.min(W - M, q.x + q.vx / SEC)); q.y = Math.max(M, Math.min(MID - M, q.y + q.vy / SEC));
}
function tick(s, L, C) {
  const K = keen(s, L), b = s.b, m = s.me; s.to.x = Math.max(M, Math.min(W - M, s.to.x + C.dx + C.x * 9 / SEC)); s.to.y = Math.max(MID + M, Math.min(D - M, s.to.y + C.dy + C.y * 9 / SEC)); const ox = m.x, oy = m.y, dx = s.to.x - m.x, dy = s.to.y - m.y, d = Math.hypot(dx, dy), far = 19 / SEC, k = d > far ? far / d : 1; m.x += dx * k; m.y += dy * k; m.vx = m.vx * .5 + (m.x - ox) * SEC * .5; m.vy = m.vy * .5 + (m.y - oy) * SEC * .5;
  if (s.hold > 0) { s.hold--; return; } think(s, K);
  for (let i = 0; i < 2; i++) {
    b.x += b.vx / SEC / 2; b.y += b.vy / SEC / 2; const hole = Math.abs(b.x - W / 2) < HOLE - R * .6; if (b.x < R) { b.x = R; if (b.vx < 0) { b.vx *= -.9; s.fx.push({ k: 'wall', x: 0, y: b.y, t: s.t }); } } if (b.x > W - R) { b.x = W - R; if (b.vx > 0) { b.vx *= -.9; s.fx.push({ k: 'wall', x: W, y: b.y, t: s.t }); } }
    if (!hole || b.y > -R && b.y < D + R && Math.abs(b.x - W / 2) > HOLE - R) { if (b.y < R && b.vy < 0 && !hole) { b.y = R; b.vy *= -.9; } if (b.y > D - R && b.vy > 0 && !hole) { b.y = D - R; b.vy *= -.9; } } bounce(s, m, 17); bounce(s, s.it, 17);
  }
  b.vx *= .9975; b.vy *= .9975; if (b.y < MID - 1 && Math.hypot(b.vx, b.vy) < 1.5) { if (++s.slow > 40) { b.vy += .07; b.vx += (b.x < s.it.x ? -.02 : .02) * (b.y < s.it.y ? 1 : 0); } } else s.slow = 0; /* a puck that's left lying behind the walrus slides back toward the middle */ if (Math.hypot(b.vx, b.vy) < .5 && Math.abs(b.y - MID) < .9) { b.vy += (b.y > MID ? 1 : -1) * .03; if (b.y > MID && b.y < MID + M) b.vy += .03; }
  const up = b.y < -R * 1.2, low = b.y > D + R * 1.2; if (!up && !low) return; s.fx.push({ k: up ? 'goal' : 'ow', x: W / 2, y: up ? .5 : D - .5, t: s.t }); if (L.endless) { if (low) { s.over = 1; return; } s.score++; s.word = [`Goal ${s.score}!`, s.t]; face(s, -1); return; }
  s.pt[+low]++; s.score = s.pt[0]; if (s.pt[0] >= GOAL) s.done = 1; else if (s.pt[1] >= GOAL) s.over = 1; else { s.word = [up ? 'Goal!' : 'They score', s.t]; face(s, up ? -1 : 1); }
}
const QUILL = (() => { let d = ''; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = a + .175, e = a - .175, f = (q, r) => `${(Math.cos(q) * r).toFixed(3)} ${(Math.sin(q) * r).toFixed(3)}`; d += `M${f(e, .78)}L${f(a, 1.06)}L${f(b, .78)}z`; } return d; })();
const PORKY = [['#3a2a24', QUILL], ['#5a4136', oval(0, 0, .84)], ['#8a6650', oval(0, 0, .66)], ['#e9c9a4', oval(0, -.12, .46, .4)], ['#15151d', oval(-.17, -.18, .07)], ['#15151d', oval(.17, -.18, .07)], ['#15151d', oval(0, -.02, .09, .065)], ['#3a2a24', 'M-.14 .1Q0 .2 .14 .1L.12 .14Q0 .25-.12 .14z'], ['#f3a9b5', oval(-.3, .02, .07, .05)], ['#f3a9b5', oval(.3, .02, .07, .05)]];
const WALRUS = [['#33202a', oval(0, 0, .86)], ['#8d5a5f', oval(0, 0, .78)], ['#a87277', oval(0, -.12, .6, .5)], ['#15151d', oval(-.24, -.2, .07)], ['#15151d', oval(.24, -.2, .07)], ['#fffdf4', 'M-.24 .2L-.12 .2L-.17 .74zM.12 .2L.24 .2L.17 .74z'], ['#e6c3b4', oval(-.17, .12, .22, .17)], ['#e6c3b4', oval(.17, .12, .22, .17)], ['#33202a', oval(0, .02, .1, .07)]];
const rink = layer(W, D, c => {
  c.fillStyle = '#eaf7ff'; c.fillRect(0, 0, W, D); const g = c.createLinearGradient(0, 0, W, D); g.addColorStop(0, 'rgba(160,215,245,.55)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(160,215,245,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, D); c.strokeStyle = 'rgba(120,180,215,.35)'; c.lineWidth = .04; for (let i = 0; i < 22; i++) { const x = i * 4.3 % 9.4, y = i * 2.9 % 13.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + .9, y + .35 - i % 3 * .3); c.stroke(); }
  c.strokeStyle = '#e8544c'; c.lineWidth = .1; c.beginPath(); c.moveTo(0, MID); c.lineTo(W, MID); c.stroke(); c.strokeStyle = '#3d84e0'; c.beginPath(); c.arc(W / 2, MID, 1.6, 0, 7); c.stroke(); dot(c, '#3d84e0', W / 2, MID, .16); for (const y of [0, D]) { c.fillStyle = 'rgba(61,132,224,.16)'; c.beginPath(); c.arc(W / 2, y, 2.6, 0, 7); c.fill(); c.strokeStyle = '#3d84e0'; c.beginPath(); c.arc(W / 2, y, 2.6, 0, 7); c.stroke(); c.fillStyle = y ? '#3fae5a' : '#e8544c'; c.fillRect(W / 2 - HOLE, y ? D - .2 : 0, HOLE * 2, .2); }
});
ZOG.cabinet({
  id: 'puckupine', name: 'Puckupine', kind: 'Air hockey', W, D, levels: LV, unit: 'match', noHearts: true, onBoard: 'slide', pads: { track: 'Slide here to move', fast: 1.5 },
  goal: 'A porcupine, a walrus and a slippery puck. Shoot it into the far goal, and keep it out of yours. First to five goals.',
  theme: { bg: '#1b4a78', rise: '#265f97', line: '#5b97cc', text: '#f4fbff', dim: '#c0dbf0', hot: '#ffcf40', ink: '#2b2208' },
  art: `<rect width="120" height="90" fill="#dff2fd"/><path d="M0 46H120" stroke="#e8544c" stroke-width="3"/><circle cx="60" cy="46" r="24" fill="none" stroke="#3d84e0" stroke-width="3"/><path d="M8 20l14 5M96 76l14-6M14 70l10 3" stroke="#9fd0ea" stroke-width="2" stroke-linecap="round"/><g transform="translate(34 58) scale(24)">${svg(PORKY)}</g><g transform="translate(92 28) scale(23)">${svg(WALRUS)}</g><path d="M54 50L46 54M57 56L50 61" stroke="#1b2a3a" stroke-width="2.500" stroke-linecap="round"/><circle cx="68" cy="45" r="9" fill="#15151d"/><circle cx="68" cy="43" r="8" fill="#3a3c4c"/><circle cx="68" cy="43" r="4.500" fill="none" stroke="#8e93a5" stroke-width="1.500"/>`.replace(/(\.\d)00/g, '$1'),
  rules: ['Slide your finger on the strip under the ice, or on the ice itself. Your porcupine goes along. On a keyboard, use the arrow keys.', 'Hit the puck into the red goal at the top. First to <b>five</b> goals wins.', 'You stay on your own half, and so does the walrus.', 'The faster you move when you hit the puck, the harder it goes. Bounce it off the sides to get around the walrus.', 'Hang back a little when the walrus has the puck. It\'s easier to hit it forward than to chase it backward.', 'In <b>Endless</b> the walrus gets better with every goal, and its first goal ends the run.'],
  how: ['Slide on the strip under the ice to move.', 'Move with the arrow keys, or drag.'],
  start(s) { s.me = { x: W / 2, y: D - 2.4, vx: 0, vy: 0 }; s.to = { x: W / 2, y: D - 2.4 }; s.it = { x: W / 2, y: 2, vx: 0, vy: 0 }; s.pt = [0, 0]; face(s, 1); },
  tick, glides: s => [[s.b, 'x', 'y'], [s.me, 'x', 'y'], [s.it, 'x', 'y']],
  tell: n => ZOG.many(n, 'goal'), miles: [[2, 4, 7, 10, 14, 20], n => `at ${n} goals`], right: (s, L) => L.endless ? String(s.score) : `${s.pt[0]} : ${s.pt[1]}`, middle: (s, L) => L.endless ? s.best ? `Best: ${s.best}` : 'Let nothing in' : `First to ${GOAL}`,
  rate: s => [s.pt[1] < 2 ? 3 : s.pt[1] < 4 ? 2 : 1, 'Let in no more than one goal for all three stars.'], lose: s => `The walrus got to ${GOAL} first. It was ${s.pt[0]} to ${s.pt[1]}.`, fell: () => 'The walrus scores!', cheer: s => `You win it ${s.pt[0]} to ${s.pt[1]}!`,
  say: (s, L) => L.endless ? 'One goal against you and it\'s over.' : s.pt[0] === s.pt[1] ? s.pt[0] ? `${s.pt[0]} all.` : 'Shoot the puck into the red goal.' : s.pt[0] > s.pt[1] ? 'You\'re ahead!' : 'They\'re ahead. Try one off the side.',
  paint(c, s) {
    rink(c); const b = s.b; dot(c, 'rgba(30,70,110,.25)', b.x + .06, b.y + .14, R); for (const [q, art, n] of [[s.it, WALRUS, 1], [s.me, PORKY, 0]]) { dot(c, 'rgba(30,70,110,.25)', q.x + .06, q.y + .2, M); stamp(c, art, q.x, q.y, n ? .98 : 1.02, false, Math.max(-.25, Math.min(.25, q.vx * .03))); }
    if (!s.hold || s.t % 14 < 9) { dot(c, '#15151d', b.x, b.y, R); dot(c, '#3a3c4c', b.x, b.y - .05, R * .88); c.strokeStyle = '#8e93a5'; c.lineWidth = .07; c.beginPath(); c.arc(b.x, b.y - .05, R * .5, 0, 7); c.stroke(); }
    sparks(c, s, { hit: ['#3d84e0', 6, .7, .09], wall: ['#7fb6d8', 4, .5, .08], goal: [['#ffcf40', '#3fae5a', '#3d84e0', '#e8544c'], 16, 2.6, .17], ow: ['#e8544c', 10, 1.8, .14] });
  }
});
}
