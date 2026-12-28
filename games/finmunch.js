/* Finmunch: eat fish with smaller numbers, stay away from bigger ones, and finally swallow the shark. */
{
const { int, pick, brag, sketch, stamp, oval, svg, caption, live, HUES } = ZOG;
/* goal = the shark's number, big = how often a fish is bigger than you, gap = ticks between fish, pace = how fast they swim, nose = how keenly bigger fish follow you, hunt = when the shark starts hunting (seconds). */
const LV = { easy: { goal: 100, big: .22, gap: 34, pace: 1.7, nose: 0, hunt: 60, tell: true }, medium: { goal: 250, big: .34, gap: 30, pace: 2.1, nose: 0, hunt: 60, tell: true }, hard: { goal: 600, big: .43, gap: 27, pace: 2.5, nose: .3, hunt: 55 }, expert: { goal: 1500, big: .5, gap: 24, pace: 2.9, nose: .55, hunt: 55 }, endless: { goal: 100, big: .3, gap: 30, pace: 2, nose: 0, hunt: 50, tell: true, endless: true } };
/* Numbers get long in the endless reef. */
const tidy = n => n < 1e4 ? n : n < 1e5 ? n.toLocaleString('en-US') : n < 1e6 ? Math.floor(n / 1e3) + 'K' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + 'M' : (n / 1e9).toFixed(1) + 'B', CALM = 600;
const W = 10, H = 15.5, HEARTS = 3, SAFE = 80, ME = .55;
function make(r, level, breathe, num) {
  const V = LV[level], calm = level === 'easy' && (num < 1e6 || num >= 1020850), fish = []; let t = 20, run = 0; for (let i = 0; i < 700; i++) { t += Math.round(V.gap * (.6 + r() * .8)); let big = r() < V.big; if (calm && (t < CALM || t < CALM * 2.5 && run)) big = false; if (big) { if (++run > 3) { big = false; run = 0; } } else run = 0; fish.push([t, 1.6 + r() * (H - 2.6), r() < .5 ? 1 : -1, V.pace * (.65 + r() * .8), big ? 1.08 + r() * r() * 2.6 : i < 4 ? .2 + r() * .3 : .15 + r() * .82, int(r, 12)]); }
  return { fish, goal: V.goal, nose: V.nose, hunt: V.hunt, tell: !!V.tell, ...(calm ? { calm: 1 } : {}), ...(V.endless ? { endless: 1 } : {}) };
}
const start = (p, R) => ({ ...(p.endless ? { goal: p.goal, sharks: 0, from: 0, old: R && R.peak || 0 } : {}), x: 5, y: 9, tx: 5, ty: 9, n: 10, t: 0, i: 0, f: [], hp: HEARTS, safe: SAFE, face: 1, eaten: 0, boss: p.calm ? { x: W + 3, y: 5, a: -1 } : { x: -3, y: 4, a: 1 }, fx: [], done: false });
const goal = (p, s) => p.endless ? s.goal : p.goal, hunts = (p, s) => s.t - (s.from || 0) > Math.max(18, p.hunt - (s.sharks || 0) * 4) * 60;
const size = q => Math.max(.34, Math.min(1.25, .3 + .3 * q)); // drawn and touched at a size that follows the number
function tick(p, s) {
  s.t++; if (s.safe) s.safe--; if (s.fx.length) s.fx = s.fx.filter(f => ++f.a < 40); const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.sqrt(dx * dx + dy * dy), k = d > .17 ? .17 / d : 1; s.x += dx * k; s.y += dy * k; if (Math.abs(dx) > .05) s.face = dx > 0 ? 1 : -1;
  const N = p.fish.length, round = p.endless ? p.fish[N - 1][0] : 0, deep = p.endless ? s.sharks : 0, fast = 1 + Math.min(1, deep * .08); // the endless reef goes around its fish again and again, and every shark makes it harder
  while ((p.endless || s.i < N) && p.fish[s.i % N][0] + Math.floor(s.i / N) * round <= s.t) { const [, y, dir, w, near, c] = p.fish[s.i++ % N], v = w * fast, q = near < 1 && s.i * 7919 % 100 < Math.min(36, deep * 4) ? 1.1 + near * 1.5 : near; if (s.f.length > 16) continue; let n = Math.max(1, Math.round(s.n * q)); if (n === s.n) n += q > 1 ? 1 : -1; s.f.push({ x: dir > 0 ? -1.4 : W + 1.4, y, dir, v: v / 60, n, c, r: size(n / s.n) }); }
  const nose = p.nose + Math.min(.7, deep * .09), left = []; for (const f of s.f) {
    f.x += f.dir * f.v; const ex = s.x - f.x, ey = s.y - f.y, far = Math.sqrt(ex * ex + ey * ey); f.r += (size(f.n / s.n) - f.r) * .1; if (f.n > s.n && nose && far < 3.6 && ex * f.dir > 0) f.y += Math.sign(ey) * Math.min(Math.abs(ey), nose / 60 * 1.6);
    if (far < ME * .7 + f.r * .78) { if (f.n < s.n) { const g = Math.max(1, Math.ceil(f.n / (4 + deep * 1.6))); s.n += g; s.eaten++; s.fx.push({ a: 0, x: f.x, y: f.y, t: '+' + g, good: true }); continue; } if (f.n > s.n && !s.safe) { s.hp--; s.safe = SAFE; s.fx.push({ a: 0, x: s.x, y: s.y, t: 'Ouch!', good: false }); } }
    if (f.x > -2 && f.x < W + 2) left.push(f);
  } s.f = left;
  const b = s.boss, hunting = hunts(p, s), slow = hunting ? .022 + Math.min(.05, deep * .004) + Math.min(.03, Math.max(0, s.t - (s.from || 0) - p.hunt * 60) / 120000) : .02, small = s.n > goal(p, s), wait = p.calm && !hunting && !small;
  if (hunting || small) { const ex = s.x - b.x, ey = s.y - b.y, e = Math.sqrt(ex * ex + ey * ey) || 1, v = small ? .012 : slow; b.x += ex / e * v; b.y += ey / e * v; b.a = ex > 0 ? 1 : -1; } else if (wait) { b.a = -1; b.x += (W + .45 - b.x) * .02; b.y = 7.5 + Math.sin(s.t * .006 - .4) * 4.6; } else { b.x += b.a * slow; if (b.x > W + 3) b.a = -1; if (b.x < -3) b.a = 1; b.y += ((b.a > 0 ? 3.4 : 12.4) - b.y) * .004; }
  const ex = Math.abs(s.x - b.x), ey = Math.abs(s.y - b.y); if (ex < (wait ? 1.15 : 1.75) && ey < 1) { if (small && p.endless) { const g = Math.ceil(s.goal / 4); s.n += g; s.sharks++; s.fx.push({ a: 0, x: b.x, y: b.y, t: 'Gulp! +' + tidy(g), good: true }); s.hp = Math.min(HEARTS, s.hp + 1); s.goal = +(s.goal * (1 + 1.5 / (1 + s.sharks * .3))).toPrecision(2); s.from = s.t; s.boss = s.x > W / 2 ? { x: -4, y: 4, a: 1 } : { x: W + 4, y: 12, a: -1 }; } else if (small) s.done = true; else if (!s.safe) { s.hp--; s.safe = SAFE; s.fx.push({ a: 0, x: s.x, y: s.y, t: 'Chomp!', good: false }); } }
}
const won = (p, s) => p.endless ? s.hp <= 0 : s.done, lost = (p, s) => !p.endless && s.hp <= 0 && `You got to ${s.n}. ${s.n * 2 > p.goal ? 'The shark was starting to look worried.' : 'There\'s always a bigger fish.'}`;

/* ---------- Looks: every fish faces right, about one unit from middle to nose ---------- */
const finny = (a, b) => [[b, 'M-.75 0L-1.35-.6Q-1.15 0-1.35.6zM-.2-.55Q.1-1 .5-.85L.35-.45z'], [a, 'M-.95 0Q-.3-.78.45-.6 1.05-.35 1.05 0 1.05.35.45.6-.3.78-.95 0z'], ['rgba(255,255,255,.28)', 'M-.8.05Q-.3.7.45.58.95.38 1.03.1.3.42-.8.05z'], [b, 'M-.1.05Q.05.4-.25.42-.35.2-.1.05z'], ['#fff', oval(.62, -.18, .17)], ['#1d2440', oval(.67, -.17, .085)]];
const DARK = ['#a82a22', '#2459a3', '#c48a12', '#2a7a3e', '#6d3b9a', '#c25e12', '#15818a', '#d0608f', '#5c3a20', '#83a52e', '#2f3754', '#b9bfd0'], FISH = HUES.map((h, i) => finny(h, DARK[i] || '#445')), ANGRY = [['#1d2440', 'M.4-.46L.82-.3.8-.24.38-.38z'], ['#fff', 'M.72.18L.8.36.88.16zM.88.15L.94.3 1 .12z']], HERO = [...finny('#ff8a2a', '#d95f0a'), ['#fff', 'M.02-.66Q.2 0 .02.66L-.16.68Q.02 0-.16-.68z'], ['#1d2440', 'M.7.16Q.88.3 1 .12L.96.08Q.86.2.74.12z']];
const SHARK = [['#5d6f8c', 'M-1.3 0L-2.2-1Q-1.8 0-2.1.8zM-.4-.7L.1-1.5.5-.75z'], ['#7b8fae', 'M-1.6 0Q-.6-1 .7-.85 1.9-.6 2 0 1.6.8.4.85-.8.8-1.6 0z'], ['#e9eef7', 'M-1.2.22Q.2.6 1.75.36 1.2.8.4.85-.6.8-1.2.22z'], ['#5d6f8c', 'M-.1.3Q.1 1.1-.5 1.15-.6.6-.1.3z'], ['#1d2440', 'M.95.28L1.85.2 1.6.52 1.1.55z' + oval(1.15, -.25, .12)], ['#fff', 'M1.05.28L1.13.42 1.22.27zM1.28.26L1.36.4 1.45.24zM1.5.24L1.58.37 1.67.22z'], ['#1d2440', 'M.88-.56L1.36-.4 1.33-.33.86-.47z']];

ZOG.add({
  id: 'finmunch', name: 'Finmunch', kind: 'Eat and grow', arcade: true, noTime: true, unit: 'reef',
  goal: 'In the ad, a fish with a 5 swims straight into a fish with a 90. You can do better. Eat smaller numbers, grow, and swallow the shark.',
  theme: { bg: '#8fd9e8', rise: '#6cc8dc', line: '#3a9db5', text: '#0b2f3d', dim: '#1f5566', hot: '#c2410c', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#2b9fc4"/><path d="M0 74Q30 64 60 76T120 72V90H0z" fill="#e8cf95"/><path d="M12 78Q6 60 14 48 20 62 18 78zM104 76Q112 58 104 44 96 60 98 76z" fill="#2a9a6a"/><g transform="translate(80 50) scale(17)">${svg(SHARK)}</g><g transform="translate(28 62) scale(14)">${svg(HERO)}</g><text x="28" y="46" font-size="13" font-weight="800" text-anchor="middle" fill="#fff">12</text><text x="66" y="28" font-size="12" font-weight="800" text-anchor="middle" fill="#ffd9d0">100</text>`,
  keys: 'Arrow keys or WASD swim.',
  rules: ['Drag anywhere to swim. Your fish moves the way your finger does, so your finger never has to cover it.', 'Eat fish with a <b>smaller</b> number than yours. About a quarter of their number is added to yours, so eating an 8 gives you 2.', 'A <b>bigger</b> number bites. You have three hearts.', 'On Easy and Medium, bigger numbers are red. On Hard and Expert you have to read them, and bigger fish come after you.', 'When your number is higher than the shark\'s, swim into it and swallow it whole.', 'Don\'t take forever. After about a minute the shark starts to hunt you. On Easy it stays at the edge until then.', 'In <b>Endless</b> there\'s a bigger shark after every shark, and each one you swallow gives you a heart back. Your score is the biggest number you reach.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), ...(v.endless ? { best: n => n ? 'best: ' + tidy(n) : '' } : {}), info: v.endless ? 'One shark after another. How big can you get?' : `${{ easy: 'Slow fish', medium: 'Faster fish', hard: 'Bigger fish that follow you', expert: 'Fast, bigger fish that chase you' }[k]}, and a shark with ${v.goal}` }])),
  make, start, won, lost, rate: (p, s) => p.endless ? null : [Math.max(1, Math.min(3, s.hp - HEARTS + 3)), 'Keep all your hearts for all three stars.'],
  after: (R, { p, good }) => good && !p.endless ? { text: 'Try Endless', lv: 'endless', n: R.num.endless || 1, go() {} } : null,
  miles: (p, s) => p.endless && [s.n, [60, 150, 350, 700, 1500, 3000, 6000, 12000], n => `at ${tidy(n)}`],
  extra: (p, s) => p.endless ? `You got to ${tidy(s.n)}, with ${s.eaten} fish and ${ZOG.many(s.sharks, 'shark')} in your belly.${s.old ? s.n > s.old ? ` That's a new best! It was ${tidy(s.old)}.` : ` Your best is ${tidy(s.old)}.` : ''}` : `You ate ${s.eaten} fish and one shark. ${s.hp === HEARTS ? 'Not a scratch! ' : ''}${brag(p)}`, clock: (p, s) => '♥'.repeat(Math.max(0, s.hp)) || '0',
  status: (p, s) => !s.t ? 'Drag to swim. Eat numbers smaller than yours.' : s.n > goal(p, s) ? 'You\'re bigger than the shark. Go and get it!' : hunts(p, s) ? `The shark is hunting you! Get past ${tidy(goal(p, s))}.` : `You're ${tidy(s.n)}, with ${ZOG.many(s.hp, 'heart')}. Get past ${tidy(goal(p, s))} to eat the shark.`,
  view(G) {
    const { p } = G; let said = '', clock = 0, way = null, base = [5, 9]; const weeds = Array.from({ length: 9 }, (_, i) => [(i * 1.27 + p.goal % 7 * .3) % 10, 1.2 + i * 7 % 5 * .35]);
    const sea = ZOG.layer(W, H, c => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4dbfe0'); g.addColorStop(1, '#1b6fa3'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.07)'; for (const x of [1, 4, 7.5]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 1.1, 0); c.lineTo(x - .6, H); c.lineTo(x - 2.6, H); c.fill(); }
      c.fillStyle = '#e8cf95'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - .8); c.quadraticCurveTo(2.5, H - 1.4, 5, H - .8); c.quadraticCurveTo(7.5, H - .3, W, H - 1); c.lineTo(W, H); c.fill();
    });
    const paint = sketch(G, W, H, c => {
      const s = G.s; sea(c); c.fillStyle = '#2a9a6a'; for (const [x, h] of weeds) { const w = Math.sin(s.t * .03 + x) * .2; c.beginPath(); c.moveTo(x - .16, H - .5); c.quadraticCurveTo(x - .3 + w, H - .5 - h * .5, x + w, H - .5 - h); c.quadraticCurveTo(x + .3 + w, H - .5 - h * .5, x + .16, H - .5); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); for (let i = 0; i < 12; i++) { const x = i * 2.7 % 10, y = H - (s.t * (.012 + i % 3 * .006) + i * 3.1) % (H + 1), q = .07 + i % 3 * .04; c.moveTo(x + q, y); c.arc(x, y, q, 0, 7); } c.fill();
      const b = s.boss, names = []; if (!s.done) stamp(c, SHARK, b.x, b.y, 1.15, b.a < 0); // numbers go on top of every fish, and the shark's on top of those
      for (const f of s.f) { const up = f.n > s.n; stamp(c, FISH[f.c], f.x, f.y + Math.sin(s.t * .08 + f.c) * .05, f.r, f.dir < 0); if (up) stamp(c, ANGRY, f.x, f.y + Math.sin(s.t * .08 + f.c) * .05, f.r, f.dir < 0); names.push([tidy(f.n), f.x, f.y - f.r * .8 - .32, .56, p.tell && up ? '#ffa99c' : '#fff']); }
      for (const q of names) caption(c, ...q); if (!s.done) caption(c, tidy(goal(p, s)), p.calm && b.x > W - 1.3 && b.x < W + 1.5 ? W - 1.1 : b.x, b.y - 1.75, 1, s.n > goal(p, s) ? '#d9ffb8' : '#ffb3a8');
      if (s.hp > 0 && !(s.safe && go.going && Math.floor(s.t / 6) % 2)) { const z = s.done ? 1.5 : ME * 1.1, w = Math.sin(s.t * .25) * .06; stamp(c, HERO, s.x, s.y, z, s.face < 0, w * s.face); } if (s.hp > 0) { c.strokeStyle = '#fff'; caption(c, tidy(s.n), s.x, s.y < 2.5 ? s.y + 1.15 : s.y - 1.02, .8, '#ffe27a'); } // near the top there's no room above the fish
      for (const f of s.fx) { c.globalAlpha = 1 - f.a / 40; caption(c, f.t, f.x, f.y - .6 - f.a * .03, .7, f.good ? '#d9ffb8' : '#ffd0ca'); } c.globalAlpha = 1;
      const f = Math.min(1, s.n / goal(p, s)); c.fillStyle = 'rgba(11,47,61,.6)'; c.beginPath(); c.roundRect(.4, .35, W - .8, .5, .25); c.fill(); c.fillStyle = '#ffe27a'; c.beginPath(); c.roundRect(.45, .4, Math.max(.4, (W - .9) * f), .4, .2); c.fill();
      if (!go.going && !G.won && s.hp > 0) { c.fillStyle = 'rgba(11,47,61,.85)'; c.fillRect(0, 5.6, W, 2); caption(c, s.t ? 'Paused. Drag to go on' : 'Drag to start', W / 2, 6.6, .85, '#fff', null); }
    });
    function step(dt) { clock += dt; const s = G.s; while (clock > 1 / 60) { clock -= 1 / 60; go.mark(); if (way) aim(s.x + way[0] * 1.6, s.y + way[1] * 1.6); tick(p, s); if (p.endless && G.rec && s.n > (G.rec.peak || 0)) G.rec.peak = s.n; if (won(p, s) || lost(p, s)) { paint(); return G.check(); } } const t = s.n + '|' + s.hp + hunts(p, s) + (s.t > 0); if (t !== said) { said = t; G.live(); } go.show(paint, clock); }
    const go = live(G, step, () => paint(), s => [[s, 'x', 'y'], [s.boss, 'x', 'y'], ...s.f.map(f => [f, 'x', 'y', 'r']), ...s.fx.map(f => [f, 'a'])]), aim = (x, y) => { G.s.tx = Math.max(.6, Math.min(W - .6, x)); G.s.ty = Math.max(1.6, Math.min(H - .8, y)); };
    return { w: W, h: H, step, draw: paint, drag(x, y, x0, y0, first) { go.begin(); if (first) base = [G.s.x, G.s.y]; aim(base[0] + (x - x0) * 1.35, base[1] + (y - y0) * 1.35); return true; }, drop() {}, tap() { go.begin(); }, steer(x, y) { if (x || y) go.begin(); way = x || y ? [x, y] : null; if (!way) aim(G.s.x, G.s.y); }, key(k) { if (k !== ' ') return false; go.begin(); return true; } };
  }
});
ZOG.get('finmunch').parts = { tick, won, lost, W, H };
}
