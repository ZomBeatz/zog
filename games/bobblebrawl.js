/* Bobblebrawl: bobbleheads on a spinning record. Bump the others off the edge and stay on yourself. First to win three rounds. */
{
const { int, range, sketch, stamp, svg, oval, caption, live, layer, dot, rng } = ZOG;
/* The record has its middle at MX, MY and is RR across the middle. Everything below is in squares and seconds. */
const W = 10, TOP = 1.5, D = 10.9, SEC = 60, MX = 5, MY = 5, RR = 4.62, R = .52, RUN = 3.3, GRIP = 5.5, DASH = 7.4, WAIT = 1.05, ROUNDS = 3, LONG = 22, REST = 105;
/* foes = how many others, spin = how fast the record turns, arm = is the needle down, turn = seconds until it turns the other way, sharp = how well they fight, eye = ticks between two thoughts, soft = how much they'd rather go for somebody else than you. */
const LV = {
  easy: { name: 'Easy', info: '2 rivals, and the record stands still', foes: 2, spin: 0, sharp: .25, eye: 26, soft: 1.5, pace: .78 },
  medium: { name: 'Medium', info: '3 rivals on a slow record', foes: 3, spin: .32, sharp: .45, eye: 18, soft: .7, pace: .88 },
  hard: { name: 'Hard', info: '3 good rivals, and the needle is down', foes: 3, spin: .5, arm: true, sharp: .72, eye: 12, soft: 0, pace: .95 },
  expert: { name: 'Expert', info: '4 sharp rivals, and the record turns both ways', foes: 4, spin: .68, arm: true, turn: 7, sharp: .92, eye: 7, soft: 0, pace: 1 },
  duo: { name: 'Two players', info: 'One keyboard: arrow keys against W A S D', foes: 3, spin: .3, sharp: .4, eye: 20, soft: .4, pace: .85, duo: true, get off() { return !ZOG.mouse(); } }
};
const FOES = ['The cowboy', 'The chef', 'The astronaut', 'The queen', 'The wizard'];
const rnd = s => (s.z = Math.imul(s.z, 1664525) + 1013904223 >>> 0) / 4294967296, len = (x, y) => Math.sqrt(x * x + y * y), up = a => !a.out;
const make = (r, level) => ({ L: level, z: int(r, 1e9), way: int(r, 2) ? 1 : -1 });
/** Everybody back on the record, in a circle, you at the bottom. */
function line(p, s) { const n = s.A.length; s.A.forEach((a, i) => { const q = Math.PI / 2 + i * 2 * Math.PI / n; Object.assign(a, { x: MX + Math.cos(q) * 2.9, y: MY + Math.sin(q) * 2.9, vx: 0, vy: 0, mx: 0, my: 0, fx: -Math.cos(q), fy: -Math.sin(q), cd: .4 + rnd(s) * .5, dash: 0, stun: 0, big: 0, out: 0, by: -1, go: 0 }); }); s.at = 0; s.snack = null; }
function start(p) { const s = { A: range(LV[p.L].foes + 1).map(() => ({ w: 0, k: 0 })), z: p.z, t: 0, at: 0, rest: 0, end: -1, turn: 0, snack: null, fx: [], lost: 0, n: 1, last: -1 }; line(p, s); return s; }
/** How fast the record turns now. It speeds up when a round takes long, so every round ends. */
function spin(p, s) { const L = LV[p.L], t = s.at / SEC, more = Math.min(1.1, Math.max(0, t - LONG) * .06); let v = (L.spin + more) * p.way; if (L.turn) { const q = t / L.turn % 2, u = q % 1, f = u < .12 ? u / .12 : 1; v *= (q < 1 ? 1 : -1) * f; } return v; }
/** The needle's arm: from the corner to a place on the record that slowly moves in and out. */
function arm(p, s) { if (!LV[p.L].arm) return null; const q = 2.5 + Math.sin(s.at / SEC * .5) * .9; return { x: W - .55, y: .5, X: MX + q * .72, Y: MY - q * .69 }; }

/* ---------- One tick ---------- */
function think(p, s, i, sharp, soft) {
  const a = s.A[i], r = len(a.x - MX, a.y - MY), ox = (a.x - MX) / (r || 1), oy = (a.y - MY) / (r || 1), w = spin(p, s); let X, Y, best = null, bd = 1e9; a.hit = false;
  s.A.forEach((b, j) => { if (j === i || !up(b)) return; const d = len(b.x - a.x, b.y - a.y) - len(b.x - MX, b.y - MY) * .45 * sharp + (j ? 0 : soft) + (b.big ? 2 * sharp : 0) + rnd(s) * (1 - sharp) * 2; if (d < bd) { bd = d; best = b; } });
  const edge = RR * (.66 + .1 * sharp); if (s.snack && len(s.snack.x - a.x, s.snack.y - a.y) < 2.4 + sharp && !a.big) { X = s.snack.x - a.x; Y = s.snack.y - a.y; }
  else if (!best || r > edge && a.vx * ox + a.vy * oy > -.6 && rnd(s) < .5 + sharp * .5) { X = -ox; Y = -oy; if (best && sharp > .6) { X += (best.x - a.x) * .12; Y += (best.y - a.y) * .12; } }
  else {
    const q = len(best.x - MX, best.y - MY) || 1, px = (best.x - MX) / q, py = (best.y - MY) / q, lead = .22 * sharp, bx = best.x + best.vx * lead, by = best.y + best.vy * lead, dx = bx - a.x, dy = by - a.y, d = len(dx, dy) || 1, good = (dx * px + dy * py) / d;
    if (good < .15 * sharp && q > 1.2 && rnd(s) < sharp) { X = best.x - px * 1.5 - a.x; Y = best.y - py * 1.5 - a.y; } else { X = dx; Y = dy; const over = len(a.x + dx / d * 2.1 - MX, a.y + dy / d * 2.1 - MY) > RR; if (d < 2.3 && a.cd <= 0 && rnd(s) < .25 + sharp * .6 && (!over || d < 1.5 || rnd(s) > sharp)) a.hit = true; }
  }
  const m = len(X, Y) || 1, e = (1 - sharp) * .5; X /= m; Y /= m; const t = (rnd(s) - .5) * e * 2, cx = X - Y * t, cy = Y + X * t; X = cx - (a.y - MY) * -w / RUN * sharp; Y = cy - (a.x - MX) * w / RUN * sharp; const n = Math.max(1, len(X, Y)); a.mx = X / n; a.my = Y / n; if (a.hit) { const h = len(cx, cy); a.fx = cx / h; a.fy = cy / h; a.go = 1; }
}
const heft = a => a.big > 0 ? 2.1 : 1, size = a => a.big > 0 ? R * 1.32 : R;
function tick(p, s, me) {
  const L = LV[p.L], dt = 1 / SEC; if (s.end >= 0) return; s.t++; s.fx = s.fx.filter(f => s.t - f.t < 45);
  if (s.rest > 0) { if (--s.rest <= 0) { if (s.last >= 0 && s.A[s.last].w >= ROUNDS) { s.end = s.last; return; } s.n++; line(p, s); } return; }
  s.at++; const w = spin(p, s), bar = arm(p, s); s.turn += w * dt;
  s.A.forEach((a, i) => {
    if (a.out) { a.vx *= .93; a.vy *= .93; a.x += a.vx * dt; a.y += a.vy * dt; const ex = a.x - MX, ey = a.y - MY, d = len(ex, ey) || 1, far = Math.max(d, RR + .42); a.x = Math.max(.5, Math.min(W - .5, MX + ex / d * far)); a.y = Math.max(1.02, Math.min(D - .6, MY + ey / d * far)); return; }
    const own = !i || L.duo && i === 1, bot = !own || me && !i; if (bot && (s.at + i * 5) % (own ? me.eye : L.eye) === 0) think(p, s, i, own ? me.sharp : L.sharp, own ? 0 : L.soft);
    if (a.cd > 0) a.cd -= dt; if (a.stun > 0) a.stun -= dt; if (a.dash > 0) a.dash -= dt; if (a.big > 0) a.big -= dt;
    if (len(a.mx, a.my) > .1) { if (own && !bot || a.dash <= 0 && !a.go) { const m = len(a.mx, a.my); a.fx = a.mx / m; a.fy = a.my / m; } }
    if (a.go) { a.go = 0; if (a.cd <= 0 && a.stun <= .1) { a.vx += a.fx * DASH; a.vy += a.fy * DASH; const v = len(a.vx, a.vy), top = DASH + 1.6; if (v > top) { a.vx *= top / v; a.vy *= top / v; } a.dash = .24; a.cd = WAIT; s.fx.push({ k: 'dash', x: a.x, y: a.y, t: s.t, dx: a.fx, dy: a.fy, i }); } }
    const run = RUN * (own && !bot ? 1 : own ? 1 : L.pace), tx = -(a.y - MY) * w + a.mx * run, ty = (a.x - MX) * w + a.my * run, k = (a.dash > 0 ? 1.4 : a.stun > 0 ? 1.7 : GRIP) * dt; a.vx += (tx - a.vx) * k; a.vy += (ty - a.vy) * k; a.x += a.vx * dt; a.y += a.vy * dt;
    if (bar) { const X = bar.X - bar.x, Y = bar.Y - bar.y, q = Math.max(0, Math.min(1, ((a.x - bar.x) * X + (a.y - bar.y) * Y) / (X * X + Y * Y))), nx = a.x - bar.x - X * q, ny = a.y - bar.y - Y * q, d = len(nx, ny) || 1e-6, r = size(a) * .8 + .16; if (d < r) { a.x += nx / d * (r - d); a.y += ny / d * (r - d); const v = (a.vx * nx + a.vy * ny) / d; if (v < 0) { a.vx -= nx / d * v * 1.5; a.vy -= ny / d * v * 1.5; } } }
    if (s.snack && len(s.snack.x - a.x, s.snack.y - a.y) < size(a) + .3) { a.big = 6; s.fx.push({ k: 'yum', x: a.x, y: a.y, t: s.t }); s.snack = null; }
  });
  for (let i = 0; i < s.A.length; i++) for (let j = 0; j < i; j++) {
    const a = s.A[i], b = s.A[j]; if (!up(a) || !up(b)) continue; const x = b.x - a.x, y = b.y - a.y, d = len(x, y) || 1e-6, r = size(a) + size(b); if (d >= r) continue; const nx = x / d, ny = y / d, A = heft(a), B = heft(b), sum = A + B, over = r - d;
    a.x -= nx * over * B / sum; a.y -= ny * over * B / sum; b.x += nx * over * A / sum; b.y += ny * over * A / sum; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) continue;
    const hard = v > 3.2, e = hard ? 1.05 : .5, J = v * (1 + e); a.vx -= nx * J * B / sum; a.vy -= ny * J * B / sum; b.vx += nx * J * A / sum; b.vy += ny * J * A / sum;
    if (!hard) continue; s.fx.push({ k: 'hit', x: a.x + nx * size(a), y: a.y + ny * size(a), t: s.t }); for (const [q, o, g] of [[a, b, -1], [b, a, 1]]) { const dashed = o.dash > 0 && q.dash <= 0; if (dashed) { q.vx += nx * g * 1.6 * heft(o) / heft(q); q.vy += ny * g * 1.6 * heft(o) / heft(q); q.stun = .42; } else q.stun = Math.max(q.stun, .16); q.by = s.A.indexOf(o); } a.dash = b.dash = 0;
  }
  s.A.forEach((a, i) => { if (up(a) && len(a.x - MX, a.y - MY) > RR + .1) { a.out = s.t; a.big = 0; if (a.by >= 0) s.A[a.by].k++; s.fx.push({ k: 'down', x: a.x, y: a.y, t: s.t }); } });
  const on = s.A.map((a, i) => i).filter(i => up(s.A[i])); if (on.length < 2) { const i = on.length ? on[0] : s.A.reduce((m, a, j) => a.out > s.A[m].out ? j : m, 0); s.A[i].w++; s.last = i; s.rest = REST; if (i) s.lost++; s.fx.push({ k: 'ring', x: MX, y: MY, t: s.t }); }
  if (!s.snack && s.at % 540 === 300) { const q = rnd(s) * 6.28, r = rnd(s) * 2.6; s.snack = { x: MX + Math.cos(q) * r, y: MY + Math.sin(q) * r }; }
}
const duo = p => !!LV[p.L].duo, called = (p, i) => duo(p) ? ['Arrow keys', 'W A S D'][i] || FOES[i - 1] : i ? FOES[i - 1] : 'You';
/** Who won how many rounds, and who bumped how many. */
const tally = (p, s) => `<table class="tally"><tr><th></th><th>Rounds won</th><th>Bumped off</th></tr>${s.A.map((a, i) => [a, i]).sort((x, y) => y[0].w - x[0].w || y[0].k - x[0].k).map(([a, i]) => `<tr><td>${called(p, i)}</td><td>${a.w}</td><td>${a.k}</td></tr>`).join('')}</table>`;
const won = (p, s) => s.end === 0 || duo(p) && s.end === 1, lost = (p, s) => s.end > 0 && !won(p, s) ? `${FOES[s.end - 1]} won three rounds first.` : '';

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
const DONUT = [['#c98a4a', oval(0, 0, .42)], ['#ff8fbd', oval(0, -.03, .37)], ['#f0c9a0', oval(0, -.02, .13)], ['#ffffff', 'M-.24-.16L-.14-.2L-.12-.15L-.22-.11zM.12-.26L.22-.22L.2-.17L.1-.21z'], ['#3d84e0', 'M.2 .06L.28 .0L.31 .04L.23 .1zM-.26 .1L-.18 .14L-.2 .19L-.28 .15z']], STAR = [['#ffe27a', 'M0-.2L.06-.06L.2 0L.06 .06L0 .2L-.06 .06L-.2 0L-.06-.06z']];

const LABEL = ['#ffc62e', '#e8453c', '#25b8c4', '#8a4fd0'], SPECKS = range(26).map(i => { const r = rng(i * 31 + 7); return [1.75 + int(r, 270) / 100, int(r, 628) / 100, .03 + int(r, 4) / 100]; });

ZOG.add({
  id: 'bobblebrawl', name: 'Bobblebrawl', kind: 'Bump them off the record', arcade: true, noTime: true, unit: 'record', rev: 1,
  goal: 'Bobbleheads on a spinning record. Bump the others over the edge, stay on yourself, and be the first to win three rounds.',
  theme: { bg: '#3a1f4d', rise: '#54306e', line: '#8a62a8', text: '#fff4ff', dim: '#d9c3e8', hot: '#ffc62e', ink: '#33133f' },
  art: `<rect width="120" height="90" fill="#c9824c"/><path d="M0 12H120M0 82H120" stroke="#b06d3a" stroke-width="3"/><circle cx="60" cy="52" r="56" fill="#1d1a26"/>${[50, 43, 36, 29].map(r => `<circle cx="60" cy="52" r="${r}" fill="none" stroke="#3c364d" stroke-width="1.5"/>`).join('')}<circle cx="60" cy="52" r="17" fill="#ffc62e"/><circle cx="60" cy="52" r="17" fill="none" stroke="#e8453c" stroke-width="4"/><circle cx="60" cy="52" r="3" fill="#1d1a26"/><g transform="translate(36 44) scale(21) rotate(12)">${svg(BODIES[0])}${svg(HEADS[0])}</g><g transform="translate(88 42) scale(-20 20) rotate(-24)">${svg(BODIES[4])}${svg(HEADS[4])}</g><path d="M62 20L64 31L74 27L67 36L77 42L66 43L66 54L60 45L51 50L55 41L46 35L57 34z" fill="#fff" stroke="#e8453c" stroke-width="2.5" stroke-linejoin="round"/>`,
  keys: 'Arrow keys or WASD move. Space bumps.',
  rules: ['Push the <b>stick</b> to run, and press <b>Bump</b> to shoot forward. Whoever you hit goes flying.', 'Anyone who goes over the edge of the record is out for that round. The last one on it wins the round.', 'Three rounds won and the match is yours.', 'The best place to hit someone from is the middle of the record. And don\'t bump toward the edge yourself, or you slide right off.', 'The record turns and carries you along. When a round takes long it goes faster and faster.', 'A <b>donut</b> makes you big and heavy for a while. On Hard and Expert the needle is down, and nobody gets past its arm.'],
  levels: LV, make, start, won, lost,
  status(p, s) { const a = s.A[0], L = LV[p.L]; if (s.rest > 0) return s.last ? `${called(p, s.last)} ${duo(p) && s.last === 1 ? 'win' : 'wins'} round ${s.n}.` : `Round ${s.n} is yours!`; if (a.out && !L.duo) return 'Over the edge! You\'re back next round.'; if (!s.t) return duo(p) ? 'Arrow keys and Enter against W A S D and space.' : ZOG.mouse() ? 'Arrow keys to run, space to bump.' : 'Push the stick to run. Press Bump to shoot forward.'; if (a.big > 0) return 'You\'re big and heavy! Go and bump someone.'; if (s.at / SEC > LONG) return 'The record is speeding up!'; return `Round ${s.n}. ${s.A.filter(up).length} still on the record.`; },
  clock: (p, s) => `${s.A[0].w}/${ROUNDS}`,
  aside: tally,
  rate: (p, s) => duo(p) ? 0 : [s.lost < 2 ? 3 : s.lost < 4 ? 2 : 1, 'Lose no more than one round for all three stars.'],
  extra: (p, s) => duo(p) ? `${s.end ? 'W A S D wins' : 'The arrow keys win'} the match!` : s.lost ? `You win the match, and only lost ${ZOG.many(s.lost, 'round')}.` : 'Three rounds in a row. Nobody can touch you!',
  view(G) {
    const { p } = G, L = LV[p.L], H = TOP + D; let said = '', clock = 0, held = [0, 0, 0, 0], from = null, at = null, seen = null, knob = null, bump = null, shown = -1, far = [0, 0];
    const ring = (c, x, y, r, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
    const deck = layer(W, H, c => {
      c.fillStyle = '#c9824c'; c.beginPath(); c.roundRect(0, TOP, W, D, .5); c.fill(); c.strokeStyle = 'rgba(122,66,26,.28)'; c.lineWidth = .05; c.beginPath(); for (let i = 0; i < 20; i++) { const y = TOP + .3 + i * .55; c.moveTo(.2, y); c.bezierCurveTo(3, y + .2, 6, y - .2, 9.8, y + .08); } c.stroke(); c.save(); c.translate(0, TOP);
      dot(c, 'rgba(50,20,10,.35)', MX + .08, MY + .22, RR + .16); dot(c, '#8f98a8', MX, MY, RR + .12); dot(c, '#1d1a26', MX, MY, RR); for (let r = 1.75; r < RR - .1; r += .17) ring(c, MX, MY, r, Math.round(r * 100 / 17) % 5 ? '#2a2636' : '#3c364d', .035); ring(c, MX, MY, RR - .2, 'rgba(255,90,70,.55)', .07);
      c.save(); c.beginPath(); c.arc(MX, MY, RR, 0, 7); c.clip(); for (const q of [-.9, 2.24]) { const g = c.createConicGradient ? c.createConicGradient(q - .35, MX, MY) : null; if (g) { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.055, 'rgba(255,255,255,.16)'); g.addColorStop(.11, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(MX, MY, RR, 0, 7); c.fill(); } } c.restore(); dot(c, '#5c6475', W - .55, .5, .48); dot(c, '#aab3c4', W - .55, .47, .36); c.restore();
      c.fillStyle = '#26132f'; c.beginPath(); c.roundRect(0, 0, W, TOP - .18, .4); c.fill();
    });
    const guy = (c, i, a, k, lean) => { const s = G.s, sway = a.out ? 0 : Math.sin(s.t * (len(a.mx, a.my) > .1 ? .34 : .09) + i * 2), wob = a.stun > 0 ? Math.sin(s.t * .9) * .3 : 0; stamp(c, BODIES[i], a.x, a.y, k * .92, false, lean * .6); stamp(c, HEADS[i], a.x + sway * .04 + wob * .2, a.y - Math.abs(sway) * .03, k, a.fx < 0, sway * .07 + wob + lean); };
    const paint = sketch(G, W, H, c => {
      const s = G.s, v = spin(p, s); deck(c); c.save(); c.translate(0, TOP);
      c.save(); c.translate(MX, MY); c.rotate(s.turn); for (const [r, q, z] of SPECKS) { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(0, 0, r + z, q, q + .16); c.arc(0, 0, r - z * .2, q + .16, q, true); c.fill(); } LABEL.forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1.5, i * Math.PI / 2, (i + 1) * Math.PI / 2); c.fill(); }); dot(c, '#fff6df', 0, 0, .92); caption(c, 'ZOG', 0, -.42, .5, '#33133f', null); caption(c, 'BOP', 0, .46, .42, '#e8453c', null); dot(c, '#33133f', 0, 0, .12); c.restore();
      if (s.snack) { const q = Math.sin(s.t * .1) * .05; dot(c, 'rgba(0,0,0,.35)', s.snack.x + .04, s.snack.y + .3, .36); stamp(c, DONUT, s.snack.x, s.snack.y - q, 1.05 + q); }
      const fallen = a => { const f = Math.min(1, (s.t - a.out) / 22); c.fillStyle = 'rgba(50,20,10,.3)'; c.beginPath(); c.ellipse(a.x, a.y + .28, .4, .15, 0, 0, 7); c.fill(); guy(c, s.A.indexOf(a), a, .56 - .16 * f, f * 1.35 * (a.x < MX ? -1 : 1)); for (let q = 0; q < 3; q++) { const u = s.t * .1 + q * 2.1; stamp(c, STAR, a.x + Math.cos(u) * .46, a.y - .5 + Math.sin(u) * .14, .7); } };
      for (const a of s.A) if (a.out) fallen(a);
      for (const a of s.A.filter(up).sort((a, b) => a.y - b.y)) {
        const i = s.A.indexOf(a), me = !i, k = a.big > 0 ? .74 * (a.big < 1 && Math.floor(s.t / 6) % 2 ? .85 : 1) : .56; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(a.x, a.y + k * .84, k * .95, k * .36, 0, 0, 7); c.fill();
        if (me || L.duo && i === 1) { ring(c, a.x, a.y + k * .8, k * 1.02, '#fff', .14); ring(c, a.x, a.y + k * .8, k * 1.02, me ? '#3fae5a' : '#3d84e0', .08); const ready = a.cd <= 0, X = a.x + a.fx * (k + .5), Y = a.y + k * .3 + a.fy * (k + .5), q = Math.atan2(a.fy, a.fx); c.save(); c.translate(X, Y); c.rotate(q); c.fillStyle = ready ? '#ffe27a' : 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(.26, 0); c.lineTo(-.14, -.24); c.lineTo(-.02, 0); c.lineTo(-.14, .24); c.fill(); c.restore(); }
        if (a.dash > 0) for (let q = 1; q < 4; q++) { c.globalAlpha = .28 / q; dot(c, COATS[i], a.x - a.vx * .035 * q, a.y - a.vy * .035 * q, k * .9); } c.globalAlpha = 1; guy(c, i, a, k, Math.max(-.3, Math.min(.3, a.vx * .045)));
      }
      const b = arm(p, s); if (b) { c.lineCap = 'round'; for (const [q, col, dx, dy] of [[.3, 'rgba(0,0,0,.35)', .08, .22], [.28, '#5c6475', 0, 0], [.16, '#c8d0de', 0, -.02]]) { c.strokeStyle = col; c.lineWidth = q; c.beginPath(); c.moveTo(b.x + dx, b.y + dy); c.lineTo(b.X + dx, b.Y + dy); c.stroke(); } const q = Math.atan2(b.Y - b.y, b.X - b.x); c.save(); c.translate(b.X, b.Y); c.rotate(q); c.fillStyle = '#33133f'; c.beginPath(); c.roundRect(-.45, -.2, .62, .4, .1); c.fill(); c.fillStyle = '#ffc62e'; c.fillRect(-.3, -.08, .32, .16); c.restore(); c.lineCap = 'butt'; }
      for (const f of s.fx) { const a = (s.t - f.t) / 45; if (f.k === 'hit' && a < .4) { const q = a / .4; c.globalAlpha = 1 - q; ring(c, f.x, f.y, .2 + q * .75, '#fff3b0', .16 * (1 - q) + .02); for (let n = 0; n < 6; n++) dot(c, '#ffe27a', f.x + Math.cos(n * 1.05) * (.25 + q * .8), f.y + Math.sin(n * 1.05) * (.25 + q * .8), .09 * (1 - q) + .02); } else if (f.k === 'down' && a < .7) { c.globalAlpha = 1 - a / .7; for (let n = 0; n < 7; n++) dot(c, '#f4e3cf', f.x + Math.cos(n * .9) * a * 1.3, f.y + Math.sin(n * .9) * a * 1.3, .2 * (1 - a)); } else if (f.k === 'yum') { c.globalAlpha = 1 - a; caption(c, 'Yum!', f.x, f.y - .9 - a, .6, '#ffe27a'); } c.globalAlpha = 1; }
      if (s.rest > 0 && s.last >= 0) { const q = 1 - s.rest / REST, k = Math.min(1, q * 6); caption(c, s.last ? duo(p) && s.last === 1 ? 'W A S D!' : `${FOES[s.last - 1]}!` : duo(p) ? 'Arrow keys!' : 'You win it!', MX, MY - 2.4, .5 + .55 * k, s.last ? '#fff' : '#ffe27a'); }
      if (from && at) { const q = len(at[0] - from[0], at[1] - from[1]) || 1, m = Math.min(.95, q); ring(c, from[0], from[1] - TOP, .95, 'rgba(255,255,255,.5)', .08); c.globalAlpha = .6; dot(c, '#fff', from[0] + (at[0] - from[0]) / q * m, from[1] - TOP + (at[1] - from[1]) / q * m, .4); c.globalAlpha = 1; }
      for (const [q, n] of [['33', .34], ['45', .62], ['78', 9]].map((q, i, all) => [q[0], i])) { const a = Math.abs(v), on = a < .05 ? -1 : a < .42 ? 0 : a < .9 ? 1 : 2; c.fillStyle = on === n ? '#ffc62e' : 'rgba(60,25,10,.35)'; c.beginPath(); c.roundRect(3.4 + n * 1.1, D - .74, 1, .56, .2); c.fill(); caption(c, q, 3.9 + n * 1.1, D - .45, .38, on === n ? '#33133f' : 'rgba(255,240,220,.8)', null); } c.restore();
      const n = s.A.length, wide = W / n; s.A.forEach((a, i) => { const x = wide * (i + .5), y = (TOP - .18) / 2, lead = a.w === Math.max(...s.A.map(q => q.w)) && a.w; if (!i) { c.fillStyle = 'rgba(95,214,122,.22)'; c.beginPath(); c.roundRect(.08, .08, wide - .16, TOP - .34, .34); c.fill(); } c.globalAlpha = a.out && !s.rest ? .4 : 1; stamp(c, HEADS[i], x - .58, y + .08, .34); c.globalAlpha = 1; for (let q = 0; q < ROUNDS; q++) { dot(c, q < a.w ? lead ? '#ffc62e' : '#fff' : 'rgba(255,255,255,.2)', x + .06 + q * .34, y, .13); } });
      if (!go.going && !G.won && s.end < 0) { c.fillStyle = 'rgba(38,19,47,.9)'; c.fillRect(0, TOP + 4, W, 2); caption(c, s.t ? 'Paused' : 'Ready?', W / 2, TOP + 4.68, .85, '#fff', null); caption(c, ZOG.mouse() ? 'Press an arrow key' : s.t ? 'Push the stick to go on' : 'Push the stick to start', W / 2, TOP + 5.5, .55, '#ffe27a', null); }
    });
    const face = () => { if (!bump) return; const a = G.s.A[0], q = a.out ? 0 : Math.round(Math.max(0, Math.min(1, 1 - a.cd / WAIT)) * 20) * 5; if (q !== shown) { shown = q; bump.style.setProperty('--f', q + '%'); bump.classList.toggle('on', q === 100); } };
    function step(dt) {
      const s = G.s, me = s.A[0]; clock += dt * (me.out && !L.duo && !s.rest ? 2.5 : 1); if (clock > .2) clock = .2;
      while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); tick(p, s); if (s.end >= 0) { from = at = null; paint(); return G.check(); } }
      const n = [s.rest > 0, s.n, !!me.out, me.big > 0, s.A.filter(up).length, s.at > LONG * SEC, s.t > 0].join(); if (n !== said) { said = n; G.live(); } face(); go.show(paint, clock);
    }
    const go = live(G, step, () => { from = at = null; paint(); }, s => s.A.map(o => [o, 'x', 'y'])), steer = (x, y) => { const a = G.s.A[0], q = len(x, y); if (q < .12) { a.mx = a.my = 0; return; } const m = Math.min(1, q / .6); a.mx = x / q * m; a.my = y / q * m; }, push = (i = 0) => { if (G.won) return; if (!go.going) { go.begin(); return; } const a = G.s.A[i]; if (up(a) && !G.s.rest) a.go = 1; };
    const walkTwo = () => { const b = G.s.A[1], x = held[3] - held[1], y = held[2] - held[0], q = len(x, y) || 1; b.mx = x / q; b.my = y / q; };
    if (!ZOG.mouse()) {
      G.pad.innerHTML = '<div class="bobpad"><div class="bobzone"><i><b></b></i></div><button class="key bump">Bump</button></div>'; const zone = G.pad.querySelector('.bobzone'), base = zone.firstChild; knob = base.firstChild; bump = G.pad.querySelector('.bump'); let id = null, x0 = 0, y0 = 0; const PX = 34;
      const pull = e => { let x = (e.clientX - x0) / PX, y = (e.clientY - y0) / PX; const q = len(x, y); if (q > 1.15) { x0 = e.clientX - x / q * 1.15 * PX; y0 = e.clientY - y / q * 1.15 * PX; x /= q; y /= q; } knob.style.transform = `translate(${Math.round(Math.max(-1, Math.min(1, x)) * 24)}px,${Math.round(Math.max(-1, Math.min(1, y)) * 24)}px)`; steer(x, y); };
      const drop = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; steer(0, 0); };
      zone.onpointerdown = e => { if (G.won) return; e.preventDefault(); id = e.pointerId; try { zone.setPointerCapture(id); } catch (x) { /* gone already */ } const r = base.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; if (len(e.clientX - x0, e.clientY - y0) > r.width * .62) { x0 = e.clientX; y0 = e.clientY; } go.begin(); pull(e); }; zone.onpointermove = e => { if (e.pointerId === id) pull(e); }; zone.onpointerup = zone.onpointercancel = drop; bump.onpointerdown = e => { e.preventDefault(); push(); }; bump.onclick = e => { if (!e.detail) push(); };
    }
    return {
      w: W, h: H, step, draw() { if (G.s !== seen) { seen = G.s; from = at = null; G.s.A[0].mx = G.s.A[0].my = 0; } if (G.won && bump) { G.pad.innerHTML = ''; bump = knob = null; } face(); paint(); },
      drag(x, y, x0, y0, first) { go.begin(); if (first || !from) from = first ? [x0, y0] : [x, y]; at = [x, y]; const X = x - from[0], Y = y - from[1], q = len(X, Y); if (q > 1.25) from = [x - X / q * 1.25, y - Y / q * 1.25]; steer(X, Y); return true; }, // the board works as a stick too
      drop() { from = at = null; steer(0, 0); }, tap() { push(); },
      two: !!L.duo, steer(x, y) { if (x || y) go.begin(); steer(x, y); },
      key(k) { const j = L.duo ? 'wasd'.indexOf(k.toLowerCase()) : -1; if (j >= 0) { go.begin(); held[j] = 1; walkTwo(); return true; } if (k === 'Enter' && L.duo) { push(0); return true; } if (k !== ' ') return false; push(L.duo ? 1 : 0); return true; }, up(k) { const j = L.duo && k ? 'wasd'.indexOf(k.toLowerCase()) : -1; if (j >= 0) { held[j] = 0; walkTwo(); } }
    };
  }
});
ZOG.get('bobblebrawl').parts = { LV, tick, start, make, spin, W, D, RR, MX, MY, SEC };
}
