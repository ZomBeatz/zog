/* Koi Keeper (saved as batwatch, its first name): a few fish glow, then they all look alike and swim around. Keep track of the ones that glowed. */
{
const { rng, int, many } = ZOG, W = 10, H = 12, REST = 1.2, SHOW = 2.2;
/* rounds = [bats that glow, bats in all], speed = board units a second (first round, last round), secs = flying time, cloud = something to fly behind */
const LV = {
  first:  { rounds: [[2, 4], [2, 5], [3, 6]], speed: [1.1, 1.3], secs: 4.5, lives: 4, tint: 1 }, // your fish keep a faint ring while they swim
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
/** Fly for one 60th of a second. Fish wander, steer around each other and turn back at the edges, so they never overlap. */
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
  const L = LV[level], rounds = [], z = L.rounds.length - 1; for (const [i, [k, n]] of L.rounds.entries()) { rounds.push(flight(r, { k, n, speed: +(L.speed[0] + (L.speed[1] - L.speed[0]) * i / z).toFixed(2), secs: L.secs, cloud: L.cloud && i % 2 ? 1 : 0 })); await breathe(); } return Object.assign({ rounds, lives: L.lives }, L.tint ? { tint: 1 } : {});
}

const KOI = '<path class="w" d="M-.42 0L-.88-.3Q-.74 0-.88.3z"/><path class="w" d="M.12-.18L-.1-.52Q-.22-.3-.16-.16zM.12.18L-.1.52Q-.22.3-.16.16z"/><ellipse class="w" rx=".62" ry=".27"/><path d="M.02-.262Q.2 0 .02.262-.18.25-.26.24-.1 0-.26-.24-.18-.25.02-.262z" fill="#fff"/><circle cx=".42" cy="-.13" r=".05" fill="#22331c"/><circle cx=".42" cy=".13" r=".05" fill="#22331c"/>'; // seen from above, facing right
const LAMP = on => `<path d="M0-.5V-.36" stroke="#22331c" stroke-width=".07"/><ellipse cy="0" rx=".34" ry=".34" fill="${on ? '#ff6a3d' : '#5f6d45'}"/><path d="M-.33 0H.33M-.27-.18H.27M-.27.18H.27" stroke="${on ? '#ffd27a' : '#4d5937'}" stroke-width=".05"/><rect x="-.17" y="-.4" width=".34" height=".1" fill="#22331c"/><rect x="-.17" y=".3" width=".34" height=".1" fill="#22331c"/>`;

ZOG.add({
  id: 'batwatch', name: 'Koi Keeper', kind: 'Track the fish', arcade: true, noTime: true, rev: 1, unit: 'pond', again: 'See it again',
  goal: 'Some fish glow for a moment. Then they all look the same and swim off. When they stop, tap the ones that glowed.',
  theme: { bg: '#e6efc4', rise: '#d0e09b', line: '#a5bd62', text: '#22331c', dim: '#4b6039', hot: '#b93a0c', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#2f8f8a"/><path d="M0 26q15-7 30 0t30 0 30 0 30 0M0 62q15-7 30 0t30 0 30 0 30 0" fill="none" stroke="#58b3ab" stroke-width="2"/><circle cx="104" cy="76" r="18" fill="#6cb04f"/><path d="M104 76L128 66V84z" fill="#2f8f8a"/><circle cx="12" cy="12" r="14" fill="#6cb04f"/><g fill="#f0762b"><g transform="translate(92 22) rotate(155) scale(21)">${KOI}</g><g transform="translate(27 70) rotate(-20) scale(21)">${KOI}</g></g><circle cx="58" cy="45" r="24" fill="#fff6a8"/><g fill="#d92f2f" transform="translate(59 45) rotate(-28) scale(26)">${KOI}</g>`,
  rules: ['A few fish glow for two seconds. Remember which ones.', 'Then the glow fades and they all swim around. Keep track of yours.', 'When they stop, tap the ones that glowed. There\'s no rush. You get one tap for each, then you\'ll see which ones they really were.', 'Each wrong tap puts out a lantern. Keep at least one lit through every round.', 'On harder levels there are more fish, they swim faster, and some rounds have lily pads to swim under.', '<b>Endless</b> gets harder each round until your five lanterns are out.', 'Tip: don\'t jump between fish. Look at the middle of your group and watch its shape.', 'After a round, <b>See it again</b> plays that swim back, and this time the right fish glow all the way. In <b>Practice</b>, yours keep a faint ring while they swim.', 'If you leave while they\'re swimming, that round starts again when you come back.'],
  keys: 'Space or Enter starts. When the fish have stopped, the arrow keys and Tab go from one to the next, and Enter picks one.',
  levels: { first: { name: 'Practice', info: 'Your fish keep a faint ring', little: true }, easy: { name: 'Easy', info: '2 or 3 slow fish' }, medium: { name: 'Medium', info: '3 or 4 fish' }, hard: { name: 'Hard', info: '4 fish and lily pads' }, expert: { name: 'Expert', info: 'Up to 5 fast fish' }, [ENDLESS]: { name: 'Endless', info: '5 lanterns', best: n => `best: round ${n}` } },
  make, start, won: (p, s) => p.endless ? s.lit <= 0 : s.lit > 0 && s.i >= p.rounds.length, clock: (p, s) => p.endless ? `Round ${s.i + 1}` : `${Math.min(p.rounds.length, s.i + 1)} of ${p.rounds.length}`,
  lost: (p, s) => !p.endless && s.lit <= 0 && `The last lantern went out in round ${s.i + 1} of ${p.rounds.length}. The glowing fish are the ones you were after.`,
  rate: (p, s) => p.endless ? 0 : [s.lit === p.lives ? 3 : p.lives - s.lit < 2 ? 2 : 1, 'Not one wrong tap gets you all three stars.'],
  miles: (p, s) => p.endless && [s.i, [3, 6, 9, 12, 15, 18], n => `after round ${n}`],
  extra: (p, s) => p.endless ? `You made it to round ${s.i + 1} and found ${s.got} fish.` : s.lit === p.lives ? 'You never lost sight of them. Not one wrong tap!' : `You found ${s.got} fish, with ${many(p.lives - s.lit, 'wrong tap')}.`,
  status(p, s, G) {
    const k = (p.endless ? climb(s.i) : p.rounds[Math.min(s.i, p.rounds.length - 1)]).k, left = k - s.hit.length - s.miss.length;
    return s.ph === 'show' ? `Remember the ${k} that glow. ${many(s.lit, 'lantern')} left.` : s.ph === 'fly' ? 'Keep your eyes on them.' : s.ph === 'rest' ? s.miss.length ? `You found ${s.hit.length} of ${k}.${G && G.told === s.i ? ' Tap “See it again” to find out where you lost them.' : ''}` : 'You found them all!' : s.hit.length + s.miss.length ? `${many(left, 'more tap')}.` : `Tap the ${k} that glowed.`;
  },
  view(G) {
    const { p, el } = G; let q = null, f = null, n = 0, at = -1, of = null, hold = 0, flap = 0, shown = '', bats = [], past = null, film = null; // past = the last swim that's over, film = that swim being played back
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H + 1}"><rect width="${W}" height="${H + 1}" rx=".4" fill="#2f8f8a"/><g fill="none" stroke="#4aa59d" stroke-width=".1" stroke-linecap="round"><path d="M1 2.2q.6-.35 1.2 0t1.2 0M6.5 1.3q.6-.35 1.2 0t1.2 0M5.2 4.9q.6-.35 1.2 0t1.2 0M.8 7.3q.6-.35 1.2 0t1.2 0M6.8 8.3q.6-.35 1.2 0t1.2 0M2.6 10.7q.6-.35 1.2 0t1.2 0"/></g><path d="M0 ${H - .2}H10V${H + .6}Q10 ${H + 1} 9.6 ${H + 1}H.4Q0 ${H + 1} 0 ${H + .6}z" fill="#8a9a63"/><g class="flock"></g><g class="cloud" style="transition:opacity .3s"></g><g class="lamps"></g><g class="veil"></g></svg>`;
    const $ = c => el.querySelector(c), box = $('.flock'), cloud = $('.cloud'), lamps = $('.lamps'), veil = $('.veil');
    const fill = (f, q) => {
      box.innerHTML = f.b.map(() => `<g><circle r=".98" fill="none"/><g class="b">${KOI}</g></g>`).join(''); bats = [...box.children]; shown = '';
      cloud.innerHTML = q.cloud ? PAD(q.cloud) : '';
    };
    /** Set up this round's bats, already landed if you're picking. */
    function load() {
      const s = G.s, i = p.endless ? s.i : Math.min(s.i, p.rounds.length - 1), landed = s.ph === 'pick' || s.ph === 'rest' || done(p, s); if (i !== at || !q) q = roundOf(p, i); at = i; of = s; f = flock(q); n = 0; hold = 0; if (landed) while (n < steps(q)) { fly(q, f); n++; }
      fill(f, q);
    }
    /** The last swim once more, a bit faster, with your fish glowing all the way. A tap stops it. */
    function again() {
      const m = film = { q: past, f: flock(past), n: 0, end: 0 }, z = steps(m.q); let was = 0, t = 0; fill(m.f, m.q); cloud.style.opacity = 1;
      const loop = now => {
        if (film !== m || !el.contains(box)) return; requestAnimationFrame(loop); if (!G.alive()) { was = 0; return; } const dt = was ? Math.min(.1, (now - was) / 1000) : 0; was = now; flap += dt; t += dt * 1.4;
        while (m.n < z && m.n < (t - .5) * 60) { fly(m.q, m.f); m.n++; } if (m.n >= z) { cloud.style.opacity = 0; if ((m.end += dt) > 1.3) return enough(); } look();
      }; veil.innerHTML = ''; requestAnimationFrame(loop); G.draw();
    }
    function enough() { film = null; if (G.s.ph === 'show') G.s.t = 0; load(); G.draw(); }
    const PAD = at => `<g transform="translate(${at.join(' ')})"><g fill="#6cb04f"><circle cx="-1" cy="-.1" r="1.2"/><circle cx="1.1" cy="0" r="1.15"/><circle cx=".1" cy="-.7" r="1.05"/></g><path d="M-1-.1L-1.9.7M1.1 0L2.1.5M.1-.7L-.1-1.7" stroke="#4d8f38" stroke-width=".1"/><circle cx=".35" cy=".1" r=".36" fill="#ff9dc0"/><circle cx=".35" cy=".1" r=".16" fill="#ffe27a"/></g>`;
    const turnTo = (g, o, i) => { g.setAttribute('transform', `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`); g.lastChild.setAttribute('transform', `rotate(${(Math.atan2(o.dy, o.dx) * 57.3 + 7 * Math.sin(flap * 9 + i)).toFixed(1)})`); };
    function look() {
      if (film) { bats.forEach((g, i) => { turnTo(g, film.f.b[i], i); const mine = i < film.q.k; g.firstChild.setAttribute('fill', mine ? '#fff6a8' : 'none'); g.lastChild.setAttribute('fill', mine ? '#d92f2f' : '#f0762b'); }); return; }
      const s = G.s; if (s !== of || !p.endless && Math.min(s.i, p.rounds.length - 1) !== at || p.endless && s.i !== at) load();
      const k = [s.ph, s.hit, s.miss, s.lit, run.going, G.won, at].join('|');
      bats.forEach((g, i) => turnTo(g, f.b[i], i));
      if (k === shown) return; shown = k; const over = done(p, s); if (s.ph === 'rest' || over) past = q;
      bats.forEach((g, i) => { const hit = s.hit.includes(i), miss = s.miss.includes(i), glow = i < q.k && (s.ph === 'show' && run.going || (over || s.ph === 'rest') && !hit); g.firstChild.setAttribute('fill', hit ? '#7fe08a' : glow ? '#fff6a8' : miss ? '#22331c' : p.tint && i < q.k && s.ph === 'fly' ? 'rgba(255,246,168,.42)' : 'none'); g.lastChild.setAttribute('fill', miss ? '#f7c9a8' : glow || hit ? '#d92f2f' : '#f0762b'); });
      cloud.style.opacity = s.ph === 'fly' && !over ? 1 : 0;
      lamps.innerHTML = Array.from({ length: p.lives }, (_, i) => `<g transform="translate(${5 + (i - (p.lives - 1) / 2) * .95} ${H + .45})">${LAMP(i < s.lit)}</g>`).join('');
      veil.innerHTML = run.going || G.won || s.ph === 'pick' || s.ph === 'rest' ? '' : ZOG.veil(W, 4.6, s.i || s.ph === 'fly' ? 'Tap to go on' : 'Tap to start', `${q.k} of ${q.n} fish will glow`, '#22331c', '#fff', '#d0e09b');
    }
    function step(dt) {
      if (film) return; const s = G.s; if (s !== of) look(); flap += dt; if (s.ph === 'fly') { hold += dt; while (hold >= 1 / 60 && n < steps(q)) { fly(q, f); n++; hold -= 1 / 60; } if (n < steps(q)) s.t = Math.min(s.t, q.secs - dt - .001); }
      if (tick(p, s, q, dt)) { if (s.ph === 'pick') while (n < steps(q)) { fly(q, f); n++; } if (G.g.won(p, s)) return G.check(); G.live(); } look();
    }
    const run = ZOG.live(G, step, () => look());
    function begin() { const s = G.s; if (!run.begin()) return; if (s.ph === 'show' || s.ph === 'fly') { s.ph = 'show'; s.t = 0; load(); } G.live(); }
    const picking = () => run.going && !G.won && !film && G.s.ph === 'pick';
    return { w: W, h: H + 1, step, draw() { shown = ''; look(); }, again: { on: () => !!past && !film && (G.won || G.s.ph === 'rest' || G.s.ph === 'show' || done(p, G.s)), go: again },
      spots: () => picking() ? f.b.map((o, i) => ({ id: i, x: o.x - .8, y: o.y - .8, w: 1.6, h: 1.6, round: true, o: Math.floor(o.y / 2) * 20 + o.x })).filter(o => !G.s.hit.includes(o.id) && !G.s.miss.includes(o.id)).sort((a, b) => a.o - b.o).map((o, i, L) => ({ ...o, say: `Fish ${i + 1} of ${L.length}` })) : [], // from top to bottom, so the order gives nothing away
      bats: () => f.b, q: () => q,
      tap(x, y) {
        if (film) return enough(); if (!run.going) { const was = G.s.ph; begin(); if (was !== 'pick') return; } if (G.s.ph !== 'pick') return;
        let best = -1, d = 1.1; f.b.forEach((o, i) => { const e = (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y); if (e < d) { d = e; best = i; } });
        const v = tap(p, G.s, q, best); if (!v) return; if (v < 0) ZOG.shake(el); if (G.s.ph === 'rest' && G.s.miss.length && !p.endless && ZOG.first('koiagain')) G.told = G.s.i; if (p.endless && G.s.lit <= 0 && G.rec) G.rec.peak = Math.max(G.rec.peak || 0, G.s.i + 1); if (v < 0 && G.s.lit <= 0) return G.check(); G.live();
      },
      key(k) { if (k !== ' ' && k !== 'Enter' || run.going || G.won) return false; if (film) enough(); else begin(); return true; } };
  }
});
ZOG.get('batwatch').parts = { flock, fly, steps, gap, flight, roundOf, tap, tick, done, climb, start, LV, W, H };
}
