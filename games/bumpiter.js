/* Bumpiter: drop planets into a jar. Two of a kind bump together into the next bigger one, from Pluto all the way up to the Sun. */
{
const { range, rng, sprite, caption, many } = ZOG;
/* goal = the planet to make, wide = how wide the jar is, rocks = a space rock comes after this many drops, max = planets you get (0 is as many as you like). */
const LV = {
  easy: { name: 'Easy', info: 'Make Uranus', goal: 7, wide: 8.8 },
  medium: { name: 'Medium', info: 'Make Saturn, in a narrower jar', goal: 8, wide: 7.6 },
  hard: { name: 'Hard', info: 'Make Jupiter, with space rocks', goal: 9, wide: 8.8, rocks: 14 },
  expert: { name: 'Expert', info: 'Make the Sun', goal: 10, wide: 8.8 },
  master: { name: 'Master', info: 'Make the Sun, narrower and with more rocks', goal: 10, wide: 8.3, rocks: 9 },
  counted1: { name: 'Medium', info: 'Make Neptune with 26 planets', head: 'Set number of planets', goal: 6, wide: 8.8, max: 26 },
  counted2: { name: 'Hard', info: 'Make Saturn with 72 planets', goal: 8, wide: 8.8, max: 72 },
  counted3: { name: 'Expert', info: 'Make Jupiter with 125 planets', goal: 9, wide: 8.8, max: 125 },
  endless: { name: 'Endless', info: 'Score as much as you can', wide: 8.8, best: n => n ? `best ${n}` : '' }
};
const NAMES = ['Pluto', 'the Moon', 'Mercury', 'Mars', 'Venus', 'Earth', 'Neptune', 'Uranus', 'Saturn', 'Jupiter', 'the Sun'], SIZE = [.34, .46, .6, .74, .9, 1.08, 1.26, 1.46, 1.7, 1.96, 2.25], ROCK = 11, ROCKY = .52, SUN = 10;
const W = 10, TOP = 3.1, FLOOR = 13.3, H = 14.6, STEP = 1 / 60, SUB = 6, PULL = 34, radius = k => k === ROCK ? ROCKY : SIZE[k];
/* State: b = everything in the jar, as [kind, x, y, vx, vy, turn, spin, age in ticks, ticks above the line], z = the random number to use next, n = dropped, k = in hand, q = next, score, big = biggest made, t = ticks, w = ticks until the saucer is ready, i = where the saucer is. */
const rnd = s => (s.z = Math.imul(s.z, 1664525) + 1013904223 >>> 0) / 4294967296, draw = s => { const v = rnd(s); return v < .24 ? 0 : v < .48 ? 1 : v < .7 ? 2 : v < .87 ? 3 : 4; };
const start = (p, R) => { if (R) R.goes = (R.goes || 0) + 1; const s = { b: [], z: p.seed + (R ? R.goes * 7919 : 0) >>> 0, n: 0, k: 0, q: 0, score: 0, big: -1, t: 0, w: 0, x: W / 2 }; s.k = draw(s) % 3; s.q = draw(s); return s; };
const walls = p => [(W - p.wide) / 2, (W + p.wide) / 2], edge = (p, k, x) => { const [a, b] = walls(p), r = radius(k); return Math.max(a + r + .01, Math.min(b - r - .01, x)); };
/** Lets go of the planet in hand. */
function drop(p, s, x) {
  if (s.w > 0 || p.max && s.n >= p.max) return false; x = edge(p, s.k, x); s.b.push([s.k, x, TOP - 1.15, 0, 2, 0, 0, 0, 0]); s.x = x; s.n++; s.w = 30; s.k = s.q; s.q = p.rocks && (s.n + 2) % p.rocks === 0 ? ROCK : draw(s); return true;
}
/** One sixtieth of a second. Everything is a ball, moved in small steps and then pushed apart. Gives what happened, for the eye: ['merge', kind, x, y] or ['crack', x, y]. */
function tick(p, s) {
  const B = s.b, [L, R] = walls(p), h = STEP / SUB, out = []; s.t++; if (s.w) s.w--; const X = new Float64Array(B.length), Y = new Float64Array(B.length), A = new Float64Array(B.length), rad = B.map(b => radius(b[0]) * (b[7] < 10 && b[0] > 0 && b[8] < 0 ? .72 + .028 * b[7] : 1));
  for (let q = 0; q < SUB; q++) {
    for (let i = 0; i < B.length; i++) { const b = B[i]; b[4] += PULL * h; X[i] = b[1]; Y[i] = b[2]; A[i] = b[5]; b[1] += b[3] * h; b[2] += b[4] * h; b[5] += b[6] * h; }
    /* Friction: what the two touching surfaces moved past each other in this step gets held back, up to a share of how hard they press. */
    const rub = (i, j, nx, ny, press) => { const a = B[i], b = j < 0 ? null : B[j], ra = rad[i], tx = -ny, ty = nx, da = (a[1] - X[i]) * tx + (a[2] - Y[i]) * ty + (a[5] - A[i]) * ra; let db = 0, wb = 0, rb = 0; if (b) { rb = rad[j]; db = (b[1] - X[j]) * tx + (b[2] - Y[j]) * ty - (b[5] - A[j]) * rb; wb = 1 / (rb * rb); } const wa = 1 / (ra * ra), slip = da - db, most = .32 * press, f = Math.max(-most, Math.min(most, slip / 3 / (wa + wb) * wa)); if (!f) return; const fa = f, fb = f * wb / wa; a[1] -= tx * fa; a[2] -= ty * fa; a[5] -= 2 * fa / ra; if (b) { b[1] += tx * fb; b[2] += ty * fb; b[5] -= 2 * fb / rb; } };
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], rr = rad[i] + rad[j], dx = b[1] - a[1], dy = b[2] - a[2]; if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue; const d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue; const d = Math.sqrt(d2) || .001, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : 1, wa = 1 / (rad[i] * rad[i]), wb = 1 / (rad[j] * rad[j]), c = (rr - d) * .8, pa = c * wa / (wa + wb), pb = c * wb / (wa + wb); a[1] -= nx * pa; a[2] -= ny * pa; b[1] += nx * pb; b[2] += ny * pb; rub(i, j, nx, ny, pa); }
    for (let i = 0; i < B.length; i++) { const b = B[i], r = rad[i]; if (b[2] > FLOOR - r) { const c = b[2] - FLOOR + r; b[2] = FLOOR - r; rub(i, -1, 0, 1, c * 1.6); } if (b[1] < L + r) { const c = L + r - b[1]; b[1] = L + r; rub(i, -1, -1, 0, c); } if (b[1] > R - r) { const c = b[1] - R + r; b[1] = R - r; rub(i, -1, 1, 0, c); } b[3] = (b[1] - X[i]) / h * .9992; b[4] = (b[2] - Y[i]) / h * .9992; b[6] = (b[5] - A[i]) / h * .998; const v = Math.hypot(b[3], b[4]); if (v > 26) { b[3] *= 26 / v; b[4] *= 26 / v; } }
  }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (!a || !b || a[0] !== b[0] || a[0] === ROCK || Math.hypot(a[1] - b[1], a[2] - b[2]) > rad[i] + rad[j] + .035) continue;
    const k = a[0], x = (a[1] + b[1]) / 2, y = (a[2] + b[2]) / 2; B[i] = B[j] = null; s.score += (k + 1) * (k + 2) / 2; out.push(['merge', k + 1, x, y]); if (k < SUN) { s.big = Math.max(s.big, k + 1); B[i] = [k + 1, edge(p, k + 1, x), Math.min(y, FLOOR - radius(k + 1)), (a[3] + b[3]) / 2, (a[4] + b[4]) / 2, (a[5] + b[5]) / 2, 0, 0, -10]; } else s.score += 100;
    for (let q = 0; q < B.length; q++) { const o = B[q]; if (o && o[0] === ROCK && Math.hypot(o[1] - x, o[2] - y) < radius(Math.min(k + 1, SUN)) + ROCKY + .25) { B[q] = null; s.score += 10; out.push(['crack', o[1], o[2]]); } } }
  if (out.length) s.b = B.filter(Boolean); for (const b of s.b) { b[7]++; if (b[8] < 0) b[8]++; else b[8] = b[2] - radius(b[0]) < TOP && b[7] > 70 ? b[8] + 1 : Math.max(0, b[8] - 3); } return out;
}
const PATIENCE = 130, over = s => s.b.some(b => b[8] > PATIENCE), quiet = s => s.b.every(b => Math.hypot(b[3], b[4]) < .25 && b[7] > 20 && b[8] === 0), calm = s => s.b.every(b => Math.hypot(b[3], b[4]) < .6);
const won = (p, s) => p.goal !== undefined && s.big >= p.goal, spent = (p, s) => p.max > 0 && s.n >= p.max && s.w === 0 && calm(s), copy = s => ({ ...s, b: s.b.map(b => b.slice()) });
/** Where the top of the pile is under a spot, for a ball of this size: [height, what it lands on]. */
function under(p, s, k, x) { const r = radius(k); let y = FLOOR - r, on = -1; s.b.forEach((b, i) => { const rr = r + radius(b[0]), dx = Math.abs(b[1] - x); if (dx < rr) { const v = b[2] - Math.sqrt(rr * rr - dx * dx); if (v < y) { y = v; on = i; } } }); return [y, on]; }
/** Picks a spot like a player: onto one of the same kind if there's a clear way down, else beside something a bit bigger, and never on the smallest ones. care = 0 to 1. */
function aim(p, s, r, care) {
  let best = 0, top = -1e9; const k = s.k, [a, b] = walls(p); for (let i = 0; i < 34; i++) { const x = edge(p, k, a + (b - a) * (i + r()) / 34), [y, on] = under(p, s, k, x); let v = y * 1.1; if (on >= 0) { const o = s.b[on][0]; if (o === k) v += 9; else if (o === k + 1) v += 3.4; else if (o < k) v -= 4 + (k - o); else if (o !== ROCK) v -= (o - k) * .35; } for (const q of s.b) if (q[0] === k && Math.hypot(q[1] - x, q[2] - y) < radius(k) * 2.5) v += 2; v -= Math.abs(x - (k > 2 ? a : b)) * .18; v += (r() - .5) * 14 * (1 - care); if (v > top) { top = v; best = x; } } return best;
}

/* ---------- How it looks ---------- */
const TAU = Math.PI * 2, ball = (k, x, y, r, c) => { k.fillStyle = c; k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); }, egg = (k, x, y, a, b, c, t = 0) => { k.fillStyle = c; k.beginPath(); k.ellipse(x, y, a, b, t, 0, TAU); k.fill(); };
const SKIN = [['#c9a68a', '#9c765c'], ['#d9dbe3', '#a4a8b8'], ['#a89a91', '#77695f'], ['#e2673f', '#a93f20'], ['#f0c66b', '#c0913a'], ['#3f8fe0', '#2361a8'], ['#4a63d8', '#2e3f9c'], ['#8fe0e0', '#54aab0'], ['#ecd194', '#b8964f'], ['#e0a878', '#a96d42'], ['#ffc93c', '#f08c1e'], ['#6d6478', '#463f52']];
/** One planet, 1 in radius, with a face. */
const planet = (c, k, x, y, r, turn = 0) => sprite(c, 'bp' + k, [-1.3, -1.3, 2.6, 2.6], x, y, r, q => {
  const [a, d] = SKIN[k]; if (k === ROCK) { q.fillStyle = d; q.beginPath(); range(9).forEach(i => { const t = i / 9 * TAU, v = [1, .9, 1, .86, .98, .92, 1, .88, .96][i]; q.lineTo(Math.cos(t) * v, Math.sin(t) * v); }); q.closePath(); q.fill(); q.save(); q.scale(.86, .86); q.fillStyle = a; q.fill(); q.restore(); for (const [u, v, w] of [[-.35, -.35, .2], [.4, .1, .24], [-.2, .42, .16]]) ball(q, u, v, w, d); return; }
  if (k === SUN) { q.fillStyle = d; q.beginPath(); range(32).forEach(i => { const t = i / 32 * TAU, v = i % 2 ? .93 : 1.09; q.lineTo(Math.cos(t) * v, Math.sin(t) * v); }); q.fill(); } if (k === 8) { q.save(); q.rotate(-.35); q.strokeStyle = '#9c7a3c'; q.lineWidth = .13; q.beginPath(); q.ellipse(0, .08, 1.18, .34, 0, Math.PI, TAU); q.stroke(); q.restore(); }
  q.save(); q.beginPath(); q.arc(0, 0, 1, 0, TAU); q.clip(); ball(q, 0, 0, 1, d); ball(q, -.06, -.08, .95, a);
  if (k === 0) egg(q, .45, .45, .42, .34, '#e8cdb4', -.6); if (k === 1) for (const [u, v, w] of [[-.55, -.45, .2], [.6, -.35, .14], [.5, .55, .22], [-.4, .62, .13]]) ball(q, u, v, w, '#b9bdcb'); if (k === 2) for (const [u, v, w] of [[-.6, -.3, .16], [.62, -.45, .18], [.3, .66, .16], [-.62, .45, .12], [.1, -.75, .1]]) ball(q, u, v, w, '#8b7d73');
  if (k === 3) { egg(q, 0, -.95, .5, .22, '#fff0e6'); egg(q, -.5, .55, .45, .14, '#b9482a', .3); egg(q, .62, .25, .32, .1, '#b9482a', -.2); } if (k === 4) for (const [v, w] of [[-.6, .1], [-.2, -.08], [.5, .12], [.8, 0]]) egg(q, w, v, 1, .1, '#f8dd9c', w); if (k === 5) { q.fillStyle = '#4db85a'; q.beginPath(); q.moveTo(-.95, -.4); q.quadraticCurveTo(-.5, -.85, -.2, -.6); q.quadraticCurveTo(-.4, -.4, -.5, -.05); q.quadraticCurveTo(-.7, .2, -.95, .1); q.fill(); q.beginPath(); q.moveTo(.35, -.85); q.quadraticCurveTo(.8, -.7, .95, -.2); q.quadraticCurveTo(.75, -.1, .6, -.35); q.quadraticCurveTo(.3, -.5, .35, -.85); q.fill(); egg(q, .3, .72, .4, .2, '#4db85a', -.3); egg(q, 0, -.98, .4, .14, '#fff'); }
  if (k === 6) { egg(q, 0, -.55, 1, .08, '#7f93f2', .12); egg(q, .2, .6, .8, .07, '#7f93f2', .1); egg(q, .6, .25, .2, .12, '#33449f'); } if (k === 7) { egg(q, 0, -.6, 1, .12, '#c3f3f0', -.1); egg(q, 0, .62, 1, .1, '#74c9cc', -.1); } if (k === 8) for (const [v, w, z] of [[-.7, '#d9b56c', .1], [-.35, '#f6e4b6', .09], [.62, '#d9b56c', .13], [.88, '#c79f55', .1]]) egg(q, 0, v, 1.1, z, w); if (k === 9) { for (const [v, w, z] of [[-.75, '#c98a58', .13], [-.38, '#f0c9a0', .1], [.58, '#c98a58', .12], [.84, '#f0c9a0', .08]]) egg(q, 0, v, 1.1, z, w); egg(q, .52, .55, .24, .14, '#c2442a'); } if (k === SUN) { ball(q, -.1, -.14, .82, '#ffdd63'); egg(q, -.55, .62, .2, .1, '#f7a72c'); egg(q, .6, -.6, .16, .1, '#f7a72c'); }
  egg(q, -.45, -.55, .2, .11, 'rgba(255,255,255,.4)', -.7); q.restore();
  if (k === 8) { q.save(); q.rotate(-.35); q.strokeStyle = '#c9a052'; q.lineWidth = .13; q.beginPath(); q.ellipse(0, .08, 1.18, .34, 0, 0, Math.PI); q.stroke(); q.strokeStyle = '#8c6b32'; q.lineWidth = .03; q.beginPath(); q.ellipse(0, .08, 1.1, .29, 0, 0, Math.PI); q.stroke(); q.restore(); }
  const f = k === 8 ? -.2 : 0; for (const e of [-1, 1]) { egg(q, e * .3, -.06 + f, .09, .125, '#241a33'); ball(q, e * .3 + .03, -.11 + f, .035, '#fff'); egg(q, e * .5, .14 + f, .1, .06, 'rgba(235,70,90,.35)'); } q.strokeStyle = '#241a33'; q.lineWidth = .05; q.beginPath(); q.arc(0, .06 + f, k > 6 ? .16 : .12, .12 * Math.PI, .88 * Math.PI); q.stroke();
}, false, turn);
const saucer = (c, x, y) => sprite(c, 'bpsaucer', [-1.5, -1, 3, 1.6], x, y, 1, q => { egg(q, 0, -.28, .62, .6, 'rgba(170,235,255,.55)'); ball(q, 0, -.22, .3, '#7ed957'); ball(q, -.11, -.28, .07, '#1c1430'); ball(q, .11, -.28, .07, '#1c1430'); q.strokeStyle = '#1c1430'; q.lineWidth = .035; q.beginPath(); q.arc(0, -.18, .1, .2, 2.94); q.stroke(); egg(q, 0, .1, 1.35, .3, '#7b6bd6'); egg(q, 0, .02, 1.35, .25, '#a99bf5'); for (const u of [-.95, -.48, 0, .48, .95]) ball(q, u, .06 + (.95 - Math.abs(u)) * .09, .075, '#ffe066'); egg(q, 0, .34, .42, .1, '#5a4bb0'); });

ZOG.add({
  id: 'bumpiter', main: 'endless', name: 'Bumpiter', kind: 'Drop and merge', arcade: true, noTime: true, unit: 'jar',
  goal: 'Drop planets into the jar. When two of a kind bump, they become the next bigger one. Can you work your way up to the Sun?',
  theme: { bg: '#1a1433', rise: '#2c2356', line: '#5b4aa0', text: '#f4efff', dim: '#bdb0ea', hot: '#ffd23f', ink: '#241a44' },
  art: `<rect width="120" height="90" fill="#241a4a"/>${[[12, 20], [104, 24], [95, 68], [16, 62], [60, 17], [110, 50], [7, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#fff"/>`).join('')}<circle cx="37" cy="50" r="22" fill="#e0a878"/><path d="M17 40q20 6 40 0M16 58q21 7 42 0" stroke="#c98a58" stroke-width="4.5" fill="none"/><ellipse cx="50" cy="58" rx="5" ry="3" fill="#c2442a"/><circle cx="81" cy="50" r="22" fill="#e0a878"/><path d="M61 40q20 6 40 0M60 58q21 7 42 0" stroke="#c98a58" stroke-width="4.5" fill="none"/><ellipse cx="70" cy="60" rx="5" ry="3" fill="#c2442a"/>${[37, 81].map(x => `<ellipse cx="${x - 7}" cy="48" rx="2.2" ry="3" fill="#241a33"/><ellipse cx="${x + 7}" cy="48" rx="2.2" ry="3" fill="#241a33"/><path d="M${x - 4} 53q4 3.5 8 0" stroke="#241a33" stroke-width="1.5" fill="none"/>`).join('')}<path d="M59 24l2 6 2-6zM59 76l2-6 2 6z" fill="#ffd23f"/>`,
  keys: 'The mouse aims, and a click drops.',
  rules: ['Slide your finger to aim, and let go to drop the planet. You can also just tap a spot.', 'When <b>two of the same</b> planet touch, they become the next bigger one. The order is shown at the bottom.', 'If anything stays above the dashed line for a moment, the jar is full and it\'s over.', 'Keep big ones together and small ones on top, so nothing gets trapped.', '<b>Space rocks</b> never merge. A bump right beside one cracks it.', 'In Endless, bigger bumps score more. Two Suns make each other vanish, and that\'s worth the most.'],
  tags: ['Limited'], levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, best: v.best, tag: k === 'endless' ? '' : undefined }])),
  make: async (r, level) => { const V = LV[level], p = { seed: ZOG.int(r, 1e9), wide: V.wide }; for (const k of ['goal', 'rocks', 'max']) if (V[k] !== undefined) p[k] = V[k]; return p; }, start, won,
  lost: (p, s) => over(s) ? p.goal === undefined ? `The jar is full. You scored ${s.score}${s.big >= 0 ? `, and the biggest you made was ${NAMES[s.big]}` : ''}.` : `The jar is full.${s.big >= 0 ? ` The biggest you made was ${NAMES[s.big]}.` : ''}` : spent(p, s) ? `That was the last planet.${s.big >= 0 ? ` The biggest you made was ${NAMES[s.big]}.` : ''}` : '',
  rate: (p, s) => { if (p.goal === undefined) return 0; const most = Math.floor(p.max ? p.max * .8 : 2 ** p.goal / 3.5); return [s.n <= most ? 3 : s.n <= (p.max ? p.max * .9 : most * 1.4) ? 2 : 1, `Use at most ${many(most, 'planet')} for all three stars.`]; },
  extra: (p, s) => `You made ${NAMES[p.goal]}! It took ${many(s.n, 'planet')}.`, clock: (p, s) => String(s.score),
  status: (p, s, G) => p.max ? `Make ${NAMES[p.goal]}. ${many(p.max - s.n, 'planet')} left.` : p.goal !== undefined ? s.n ? `Make ${NAMES[p.goal]}.${s.big >= 0 ? ` Your biggest so far is ${NAMES[s.big]}.` : ''}` : `Make ${NAMES[p.goal]}. Slide to aim, let go to drop.` : `Best score: ${G ? G.rec.peak || 0 : 0}.${s.big >= 0 ? ` Your biggest is ${NAMES[s.big]}.` : ''}`,
  view(G) {
    const { p } = G, [L, R] = walls(p), now = () => performance.now(); let aimX = null, last = 0, owed = 0, bits = [], pops = [], asleep = 0, dirty = true, shown = -1;
    const back = ZOG.layer(W, H, c => {
      const r = rng(p.seed); for (let i = 0; i < 46; i++) ball(c, r() * W, r() * H, .02 + r() * .035, `rgba(255,255,255,${(.25 + r() * .5).toFixed(2)})`); c.fillStyle = 'rgba(150,190,255,.10)'; c.beginPath(); c.roundRect(L - .02, TOP - .35, R - L + .04, FLOOR - TOP + .37, [.1, .1, .5, .5]); c.fill(); c.strokeStyle = '#b9c8ff'; c.lineWidth = .16; c.beginPath(); c.moveTo(L - .3, TOP - .5); c.quadraticCurveTo(L - .1, TOP - .45, L - .09, TOP - .1); c.lineTo(L - .09, FLOOR - .32); c.quadraticCurveTo(L - .09, FLOOR + .09, L + .3, FLOOR + .09); c.lineTo(R - .3, FLOOR + .09); c.quadraticCurveTo(R + .09, FLOOR + .09, R + .09, FLOOR - .32); c.lineTo(R + .09, TOP - .1); c.quadraticCurveTo(R + .1, TOP - .45, R + .3, TOP - .5); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .1; c.beginPath(); c.moveTo(L + .16, TOP + .5); c.lineTo(L + .16, FLOOR - 2.4); c.stroke();
      const n = 11, z = .36, w = (W - .5) / n; for (let k = 0; k < n; k++) { const x = .25 + w * (k + .5); if (k === p.goal) { c.strokeStyle = '#ffd23f'; c.lineWidth = .07; c.beginPath(); c.arc(x, H - .53, .45, 0, TAU); c.stroke(); } planet(c, k, x, H - .53, (.2 + k * .013) * (k === SUN ? .95 : 1)); if (k) { c.fillStyle = '#8d7ccf'; c.beginPath(); c.moveTo(x - w / 2 - .05, H - .6); c.lineTo(x - w / 2 + .05, H - .53); c.lineTo(x - w / 2 - .05, H - .46); c.fill(); } }
    });
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(), hold = s.w === 0 && !G.won && !(p.max && s.n >= p.max), x = edge(p, s.k, aimX === null ? s.x : aimX), high = s.b.some(b => b[8] > 12); c.clearRect(0, 0, W, H); back(c);
      c.strokeStyle = high ? `rgba(255,95,95,${(.6 + .4 * Math.sin(t / 90)).toFixed(2)})` : 'rgba(255,255,255,.3)'; c.lineWidth = high ? .09 : .05; c.setLineDash([.22, .2]); c.beginPath(); c.moveTo(L, TOP); c.lineTo(R, TOP); c.stroke(); c.setLineDash([]);
      if (hold) { const y = under(p, s, s.k, x)[0]; c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .06; c.setLineDash([.12, .2]); c.beginPath(); c.moveTo(x, TOP - 1); c.lineTo(x, y); c.stroke(); c.setLineDash([]); if (aimX !== null) { c.globalAlpha = .28; planet(c, s.k, x, y, radius(s.k)); c.globalAlpha = 1; } }
      for (const b of s.b) planet(c, b[0], b[1], b[2], radius(b[0]) * (b[8] < 0 ? .72 + .028 * b[7] : 1), b[5]);
      for (const q of pops) { const u = (t - q.t) / 320; if (u >= 1) continue; c.strokeStyle = `rgba(255,240,170,${(1 - u).toFixed(2)})`; c.lineWidth = .16 * (1 - u) + .02; c.beginPath(); c.arc(q.x, q.y, q.r * (1 + u * .5), 0, TAU); c.stroke(); } for (const q of bits) { const u = (t - q.t) / 520; if (u < 1) ball(c, q.x + q.vx * u, q.y + q.vy * u + 1.6 * u * u, q.r * (1 - u), q.c); }
      for (const q of pops) if (q.pts) { const u = (t - q.t) / 800; if (u < 1) { c.globalAlpha = 1 - u * u; caption(c, '+' + q.pts, q.x, q.y - u * .9, .42 + q.k * .035, '#fff', '#2c1d5c'); c.globalAlpha = 1; } }
      if (hold) planet(c, s.k, x, TOP - 1.15, radius(s.k)); saucer(c, hold ? x : edge(p, 2, s.x), TOP - 1.15 - Math.min(1.12, radius(hold ? s.k : 1) + .42)); if (!p.max || s.n < p.max - 1) { const u = (hold ? x : s.x) > 6.4 ? .95 : W - .95; caption(c, 'Next', u, .36, .36, '#d8ccff', null); planet(c, s.q, u, 1.12, Math.min(.44, radius(s.q))); }
    });
    G.el.firstChild.style.borderRadius = 0; const node = G.el.firstChild;
    function step() {
      const s = G.s, was = s.big, E = tick(p, s), t = now(); for (const e of E) { if (e[0] === 'merge') { const k = e[1], c = SKIN[Math.min(k, SUN)][0]; pops.push({ x: e[2], y: e[3], r: radius(Math.min(k, SUN)), k, t, pts: k * (k + 1) / 2 + (k > SUN ? 100 : 0) }); if (!ZOG.still()) for (let i = 0; i < 5 + k; i++) { const a = i / (5 + k) * TAU + k, v = radius(Math.min(k, SUN)) * (1.2 + i % 3 * .3); bits.push({ x: e[2], y: e[3], vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: .07 + k * .012, c: i % 2 ? c : '#fff3b0', t }); } } else for (let i = 0; i < 8; i++) bits.push({ x: e[1], y: e[2], vx: Math.cos(i * .8) * 1.1, vy: Math.sin(i * .8) * 1.1, r: .13, c: i % 2 ? '#6d6478' : '#463f52', t }); }
      if (E.length) { asleep = 0; if (p.goal === undefined) G.rec.peak = Math.max(G.rec.peak || 0, s.score); } if (s.big !== was || E.length) dirty = true; if (won(p, s) || over(s) || spent(p, s)) return G.check(); if (s.t % 60 === 0 && dirty) { dirty = false; const m = aimX; G.check(); aimX = m; }
    }
    (function loop(t) {
      if (!G.el.contains(node) || node !== G.el.firstChild) return; requestAnimationFrame(loop); if (!node.offsetParent || document.hidden) { last = 0; return; } const dt = last ? Math.min(.06, (t - last) / 1000) : 0; last = t; pops = pops.filter(q => t - q.t < 850); bits = bits.filter(q => t - q.t < 550);
      if (!G.won) { owed += dt; for (let n = 0; owed >= STEP && n < 4 && !G.won; n++) { owed -= STEP; if (asleep > 40 && G.s.w === 0) { owed = 0; break; } step(); asleep = quiet(G.s) && G.s.w === 0 ? asleep + 1 : 0; } if (owed > STEP) owed = 0; } if (asleep < 42 || pops.length || bits.length || shown !== aimX) { shown = aimX; paint(); }
    })(0);
    const let_go = x => { G.hint = null; if (!drop(p, G.s, x)) return; asleep = 0; aimX = null; dirty = true; G.check(); };
    return { w: W, h: H, draw() { asleep = Math.min(asleep, 38); paint(); }, tap(x) { let_go(x); }, hover(x) { aimX = x; }, drag(x) { aimX = x; return true; }, drop(x) { const a = x; aimX = null; let_go(a); } };
  }
});
ZOG.get('bumpiter').parts = { LV, start, drop, tick, aim, over, won, spent, calm, quiet, copy, under, SIZE, NAMES, radius };
}
