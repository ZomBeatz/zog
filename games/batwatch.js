/* Batwatch: a few bats in a flock glow, then they all look alike and fly around. Keep track of the ones that glowed. */
{
const { rng, int, many } = ZOG, W = 10, H = 12, REST = 1.2, SHOW = 2.2;
/* rounds = [bats that glow, bats in all], speed = board units a second (first round, last round), secs = flying time, cloud = something to fly behind */
const LV = {
  easy:   { rounds: [[2, 5], [2, 6], [3, 7], [3, 7], [3, 8]], speed: [1.2, 1.6], secs: 5, lives: 4 },
  medium: { rounds: [[3, 7], [3, 8], [3, 9], [4, 9], [4, 10]], speed: [1.4, 1.8], secs: 5.5, lives: 5 },
  hard:   { rounds: [[3, 8], [4, 9], [4, 9], [4, 10], [4, 10]], speed: [1.6, 2], secs: 6, lives: 6, cloud: 1 },
  expert: { rounds: [[4, 10], [4, 11], [5, 11], [5, 12], [5, 12]], speed: [1.8, 2.2], secs: 6.5, lives: 8, cloud: 1 }
};
const ENDLESS = 'endless', climb = i => ({ k: Math.min(6, 2 + Math.floor((i + 1) / 3)), n: Math.min(14, 5 + Math.floor(i * .7)), speed: Math.min(3.4, 1.2 + i * .07), secs: Math.min(8, 4.5 + i * .2), cloud: i > 5 && i % 2 === 1 });

/** Where every bat starts. The first k are the ones that glow. */
function flock(q) {
  const r = rng(q.seed), b = [];
  while (b.length < q.n) {
    const x = 1 + r() * (W - 2), y = 1 + r() * (H - 2); if (b.some(o => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 2.3)) continue;
    let dx, dy, m; do { dx = r() * 2 - 1; dy = r() * 2 - 1; m = dx * dx + dy * dy; } while (m > 1 || m < .05); m = Math.sqrt(m); b.push({ x, y, dx: dx / m, dy: dy / m, turn: 0 });
  }
  return { r, b };
}
/** Fly for one 60th of a second. Bats wander, steer around each other and turn back at the edges, so they never overlap. */
function fly(q, f) {
  const { r, b } = f;
  for (const o of b) {
    if (r() < .025) o.turn = (r() * 2 - 1) * 2.4; let ax = -o.dy * o.turn, ay = o.dx * o.turn;
    for (const c of b) if (c !== o) { const x = o.x - c.x, y = o.y - c.y, d = x * x + y * y; if (d < 3 && d > 0) { const m = (3 - d) * 3.4 / Math.sqrt(d); ax += x * m; ay += y * m; } }
    if (o.x < 1.3) ax += (1.3 - o.x) * 16; if (o.x > W - 1.3) ax -= (o.x - W + 1.3) * 16; if (o.y < 1.3) ay += (1.3 - o.y) * 16; if (o.y > H - 1.3) ay -= (o.y - H + 1.3) * 16;
    const k = q.speed / 1.5 / 60; o.dx += ax * k; o.dy += ay * k; const m = Math.sqrt(o.dx * o.dx + o.dy * o.dy) || 1; o.dx /= m; o.dy /= m;
  }
  for (const o of b) { o.x += o.dx * q.speed / 60; o.y += o.dy * q.speed / 60; }
  for (let i = 0; i < b.length; i++) for (let j = 0; j < i; j++) { // bump apart rather than pass through each other
    const x = b[i].x - b[j].x, y = b[i].y - b[j].y, d = x * x + y * y; if (d >= 1.44 || d === 0) continue; const m = Math.sqrt(d), k = (1.2 - m) / m / 2; b[i].x += x * k; b[i].y += y * k; b[j].x -= x * k; b[j].y -= y * k;
  }
  for (const o of b) { o.x = Math.min(W - .9, Math.max(.9, o.x)); o.y = Math.min(H - .7, Math.max(.7, o.y)); }
}
const steps = q => Math.round(q.secs * 60);
function gap(b) { let g = 99; for (let i = 0; i < b.length; i++) for (let j = 0; j < i; j++) { const x = b[i].x - b[j].x, y = b[i].y - b[j].y; g = Math.min(g, x * x + y * y); } return Math.sqrt(g); }
/** A flight that ends with every bat far enough from the others to be tapped. */
function flight(r, q) {
  for (;;) { const z = Object.assign({ seed: int(r, 1e9) }, q), f = flock(z); if (z.cloud) z.cloud = [2.6 + int(r, 5), 3.5 + int(r, 6)]; for (let i = 0; i < steps(z); i++) fly(z, f); if (gap(f.b) > 1.25) return z; }
}
const roundOf = (p, i) => p.endless ? flight(rng(p.seed + i * 7919), climb(i)) : p.rounds[Math.min(i, p.rounds.length - 1)];

/* State: i = round, ph = what's going on (show, fly, pick, rest), t = seconds into it, hit and miss = bats you've tapped, lit = lanterns left, got = bats found. */
const start = p => ({ i: 0, ph: 'show', t: 0, hit: [], miss: [], lit: p.lives, got: 0 });
const done = (p, s) => s.lit <= 0 || !p.endless && s.i >= p.rounds.length;
/** Tap a bat. 1 = it glowed, -1 = it didn't, 0 = nothing to tap. */
function tap(p, s, q, i) {
  if (s.ph !== 'pick' || done(p, s) || i < 0 || s.hit.includes(i) || s.miss.includes(i)) return 0;
  const good = i < q.k; if (good) { s.hit.push(i); s.got++; } else { s.miss.push(i); s.lit--; }
  if (s.hit.length + s.miss.length === q.k) { s.ph = 'rest'; s.t = 0; } return good ? 1 : -1; // one tap for each bat that glowed
}
/** Move time along. Returns true when something new starts. */
function tick(p, s, q, dt) {
  if (done(p, s) || s.ph === 'pick') return false; s.t += dt;
  if (s.ph === 'show' && s.t >= SHOW) { s.ph = 'fly'; s.t = 0; return true; }
  if (s.ph === 'fly' && s.t >= q.secs) { s.ph = 'pick'; s.t = 0; return true; }
  if (s.ph === 'rest' && s.t >= (s.miss.length ? 2 * REST : REST)) { s.i++; s.ph = 'show'; s.t = 0; s.hit = []; s.miss = []; return true; } return false;
}
async function make(r, level, breathe) {
  if (level === ENDLESS) return { endless: 1, seed: int(r, 1e9), lives: 5 };
  const L = LV[level], rounds = [], z = L.rounds.length - 1; for (const [i, [k, n]] of L.rounds.entries()) { rounds.push(flight(r, { k, n, speed: +(L.speed[0] + (L.speed[1] - L.speed[0]) * i / z).toFixed(2), secs: L.secs, cloud: L.cloud && i % 2 ? 1 : 0 })); await breathe(); } return { rounds, lives: L.lives };
}

const BAT = '<path class="w" d="M0-.12C-.2-.36-.5-.44-.86-.26-.7-.12-.7.04-.74.22-.58.1-.46.12-.34.28-.24.16-.1.2 0 .34.1.2.24.16.34.28.46.12.58.1.74.22.7.04.7-.12.86-.26.5-.44.2-.36 0-.12z"/><path class="w" d="M-.2-.2L-.17-.5-.04-.33H.04L.17-.5.2-.2z"/><ellipse class="w" cy="-.02" rx=".22" ry=".34"/><circle cx="-.08" cy="-.12" r=".05" fill="#fff"/><circle cx=".08" cy="-.12" r=".05" fill="#fff"/>';
const LAMP = on => `<path d="M-.2-.3Q0-.62.2-.3" fill="none" stroke="#34122f" stroke-width=".07"/><rect x="-.26" y="-.32" width=".52" height=".1" rx=".04" fill="#34122f"/><rect x="-.21" y="-.22" width=".42" height=".46" fill="${on ? '#ffe14a' : '#7a4a66'}"/><rect x="-.26" y=".24" width=".52" height=".12" rx=".04" fill="#34122f"/>`;

ZOG.add({
  id: 'batwatch', name: 'Batwatch', kind: 'Track the flock', arcade: true, noTime: true, trying: true, rev: 1, unit: 'night',
  goal: 'Some bats glow for a moment. Then they all look the same and take off. When they stop, tap the ones that glowed.',
  theme: { bg: '#f6a5ae', rise: '#ffc8cb', line: '#dc7f8d', text: '#34122f', dim: '#6d3350', hot: '#5b21a6', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#f28b9b"/><circle cx="60" cy="74" r="30" fill="#ffd9a0"/><path d="M0 76q20-14 40-4t40-2 40 2v18H0z" fill="#8c3f63"/><g fill="#3a1745"><g transform="translate(28 26) scale(17)">${BAT}</g><g transform="translate(94 50) scale(15)">${BAT}</g><g transform="translate(92 17) scale(12)">${BAT}</g></g><circle cx="58" cy="46" r="17" fill="#fff6a8"/><g fill="#5b21a6" transform="translate(58 47) scale(18)">${BAT}</g>`,
  rules: ['A few bats glow for two seconds. Remember which ones.', 'Then the glow fades and the whole flock flies around. Keep track of yours.', 'When they stop, tap the ones that glowed. There\'s no rush. You get one tap for each, then you\'ll see which ones they really were.', 'Each wrong tap blows out a lantern. Keep at least one lit through every round.', 'On harder levels there are more bats, they fly faster, and some rounds have a cloud to fly behind.', '<b>All Night</b> never ends. It gets harder each round until your five lanterns are out.', 'Tip: don\'t jump between bats. Look at the middle of your group and watch its shape.', 'If you leave while they\'re flying, that round starts again when you come back.'],
  levels: { easy: { name: 'Easy', info: '2 or 3 slow bats' }, medium: { name: 'Medium', info: '3 or 4 bats' }, hard: { name: 'Hard', info: '4 bats and a cloud' }, expert: { name: 'Expert', info: 'Up to 5 fast bats' }, [ENDLESS]: { name: 'All Night', info: 'Endless, 5 lanterns', best: n => `best: round ${n}` } },
  make, start, won: (p, s) => p.endless ? s.lit <= 0 : s.lit > 0 && s.i >= p.rounds.length, clock: (p, s) => p.endless ? `Round ${s.i + 1}` : `${Math.min(p.rounds.length, s.i + 1)} of ${p.rounds.length}`,
  lost: (p, s) => !p.endless && s.lit <= 0 && `The last lantern went out in round ${s.i + 1} of ${p.rounds.length}. The glowing bats are the ones you were after.`,
  extra: (p, s) => p.endless ? `You made it to round ${s.i + 1} and found ${many(s.got, 'bat')}.` : s.lit === p.lives ? 'You never lost sight of them. Not one wrong tap!' : `You found ${many(s.got, 'bat')}, with ${many(p.lives - s.lit, 'wrong tap')}.`,
  status(p, s) {
    const k = (p.endless ? climb(s.i) : p.rounds[Math.min(s.i, p.rounds.length - 1)]).k, left = k - s.hit.length - s.miss.length;
    return s.ph === 'show' ? `Remember the ${k} that glow.` : s.ph === 'fly' ? 'Keep your eyes on them.' : s.ph === 'rest' ? s.miss.length ? `You found ${s.hit.length} of ${k}.` : 'You found them all!' : s.hit.length + s.miss.length ? `${many(left, 'more tap')}.` : `Tap the ${k} that glowed.`;
  },
  view(G) {
    const { p, el } = G; let q = null, f = null, n = 0, at = -1, of = null, hold = 0, flap = 0, shown = '', bats = [];
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H + 1}"><rect width="${W}" height="${H + 1}" rx=".4" fill="#f28b9b"/><circle cx="5" cy="9.4" r="3" fill="#ffc98f"/><path d="M0 10.6Q1.8 9.2 4 10.3T7.5 10.1 10 10.4V${H + .6}Q10 ${H + 1} 9.6 ${H + 1}H.4Q0 ${H + 1} 0 ${H + .6}z" fill="#c9637e"/><path d="M0 ${H - .2}H10V${H + .6}Q10 ${H + 1} 9.6 ${H + 1}H.4Q0 ${H + 1} 0 ${H + .6}z" fill="#8c3f63"/><g class="flock"></g><g class="cloud" fill="#fff" style="transition:opacity .3s"></g><g class="lamps"></g><g class="veil"></g></svg>`;
    const $ = c => el.querySelector(c), box = $('.flock'), cloud = $('.cloud'), lamps = $('.lamps'), veil = $('.veil');
    /** Set up this round's bats, already landed if you're picking. */
    function load() {
      const s = G.s, i = p.endless ? s.i : Math.min(s.i, p.rounds.length - 1), landed = s.ph === 'pick' || s.ph === 'rest' || done(p, s); if (i !== at || !q) q = roundOf(p, i); at = i; of = s; f = flock(q); n = 0; hold = 0; if (landed) while (n < steps(q)) { fly(q, f); n++; }
      box.innerHTML = f.b.map(() => `<g><circle r=".98" fill="none"/><g class="b">${BAT}</g></g>`).join(''); bats = [...box.children]; shown = '';
      cloud.innerHTML = q.cloud ? `<g transform="translate(${q.cloud.join(' ')})"><ellipse rx="2.2" ry="1"/><circle cx="-.9" cy="-.5" r=".95"/><circle cx=".5" cy="-.7" r="1.15"/><circle cx="1.5" cy="-.1" r=".8"/></g>` : '';
    }
    function look() {
      const s = G.s; if (s !== of || !p.endless && Math.min(s.i, p.rounds.length - 1) !== at || p.endless && s.i !== at) load();
      const k = [s.ph, s.hit, s.miss, s.lit, run.going, G.won, at].join('|');
      bats.forEach((g, i) => { const o = f.b[i]; g.setAttribute('transform', `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`); g.lastChild.setAttribute('transform', `scale(1 ${(.86 + .2 * Math.sin(flap * 15 + i)).toFixed(2)})`); });
      if (k === shown) return; shown = k; const over = done(p, s);
      bats.forEach((g, i) => { const hit = s.hit.includes(i), miss = s.miss.includes(i), glow = i < q.k && (s.ph === 'show' && run.going || (over || s.ph === 'rest') && !hit); g.firstChild.setAttribute('fill', hit ? '#7fe08a' : glow ? '#fff6a8' : miss ? '#34122f' : 'none'); g.lastChild.setAttribute('fill', miss ? '#f28b9b' : glow || hit ? '#5b21a6' : '#3a1745'); });
      cloud.style.opacity = s.ph === 'fly' && !over ? 1 : 0;
      lamps.innerHTML = Array.from({ length: p.lives }, (_, i) => `<g transform="translate(${5 + (i - (p.lives - 1) / 2) * .95} ${H + .45})">${LAMP(i < s.lit)}</g>`).join('');
      veil.innerHTML = run.going || G.won || s.ph === 'pick' || s.ph === 'rest' ? '' : ZOG.veil(W, 4.6, s.i || s.ph === 'fly' ? 'Tap to go on' : 'Tap to start', `${q.k} of ${q.n} bats will glow`, '#34122f', '#fff', '#ffc8cb');
    }
    function step(dt) {
      const s = G.s; if (s !== of) look(); flap += dt; if (s.ph === 'fly') { hold += dt; while (hold >= 1 / 60 && n < steps(q)) { fly(q, f); n++; hold -= 1 / 60; } if (n < steps(q)) s.t = Math.min(s.t, q.secs - dt - .001); }
      if (tick(p, s, q, dt)) { if (s.ph === 'pick') while (n < steps(q)) { fly(q, f); n++; } if (G.g.won(p, s)) return G.check(); G.live(); } look();
    }
    const run = ZOG.live(G, step, () => look());
    function begin() { const s = G.s; if (!run.begin()) return; if (s.ph === 'show' || s.ph === 'fly') { s.ph = 'show'; s.t = 0; load(); } G.live(); }
    return { w: W, h: H + 1, step, draw() { shown = ''; look(); }, bats: () => f.b, q: () => q,
      tap(x, y) {
        if (!run.going) { const was = G.s.ph; begin(); if (was !== 'pick') return; } if (G.s.ph !== 'pick') return;
        let best = -1, d = 1.1; f.b.forEach((o, i) => { const e = (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y); if (e < d) { d = e; best = i; } });
        const v = tap(p, G.s, q, best); if (!v) return; if (v < 0) ZOG.shake(el); if (p.endless && G.s.lit <= 0 && G.rec) G.rec.peak = Math.max(G.rec.peak || 0, G.s.i + 1); if (v < 0 && G.s.lit <= 0) return G.check(); G.live();
      },
      key(k) { if (k !== ' ' && k !== 'Enter' || run.going) return false; begin(); return true; } };
  }
});
ZOG.get('batwatch').parts = { flock, fly, steps, gap, flight, roundOf, tap, tick, done, climb, start, LV, W, H };
}
