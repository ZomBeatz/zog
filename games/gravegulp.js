/* Gravegulp: steer a hungry open grave through a haunted town. Swallow small things to grow, then bigger ones, then your rivals. */
{
const { int, pick, range } = ZOG;
const LV = {
  easy:   { n: 3, rivals: 1, pace: .46, gain: .7, wait: 1.1, hunt: 0, time: 90 },
  medium: { n: 4, rivals: 2, pace: .68, gain: .74, wait: 1.0, hunt: 0, time: 100 },
  hard:   { n: 4, rivals: 3, pace: .74, gain: .8, wait: .85, hunt: 5, time: 100 },
  expert: { n: 5, rivals: 4, pace: .75, gain: .81, wait: .8, hunt: 8, time: 110 }
};
const NAMES = ['You', 'Doug', 'Barry', 'Mort', 'Rip'], RIM = ['#b4e04a', '#ff8a5c', '#6fd3ff', '#ff7fc0', '#ffd23f'];
/* Things in town: r = footprint, art = [color, path] with the ground at 0 and up negative. */
const box = (a, b, c, d) => `M${a} ${b}H${c}V${d}H${a}z`, oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const THINGS = {
  flower:   { r: .2, art: [['#3f8a4a', box(-.03, -.35, .03, 0)], ['#ff8fb8', oval(0, -.42, .17, .15)], ['#ffe27a', oval(0, -.42, .06, .06)]] },
  bone:     { r: .22, art: [['#f3ecd8', 'M-.2-.02a.08.08 0 1 1-.03-.13.08.08 0 1 1 .13-.02L.12-.17a.08.08 0 1 1 .13.02.08.08 0 1 1-.03.13L-.1-.05z']] },
  pumpkin:  { r: .3, art: [['#e2711d', oval(0, -.22, .32, .24)], ['#f59a3e', oval(0, -.24, .14, .22)], ['#4c7a34', box(-.04, -.58, .05, -.42)]] },
  barrel:   { r: .36, art: [['#8a5733', 'M-.3 0Q-.4-.4-.3-.8H.3Q.4-.4.3 0z'], ['#5d3a22', box(-.35, -.62, .35, -.54) + box(-.35, -.26, .35, -.18)], ['#a9713f', oval(0, -.8, .3, .09)]] },
  stone:    { r: .42, art: [['#7f879a', 'M-.36 0V-.6a.36.36 0 0 1 .72 0V0z'], ['#a7aec0', 'M-.36 0V-.6a.36.36 0 0 1 .6-.27Q-.2-.9-.24-.5V0z'], ['#565d70', box(-.04, -.74, .06, -.26) + box(-.15, -.62, .17, -.53)]] },
  lamp:     { r: .34, art: [['#2b2540', box(-.06, -2, .06, 0) + box(-.2, -.12, .2, 0)], ['#ffe27a', box(-.18, -2.4, .18, -2)], ['#2b2540', 'M-.26-2.4L0-2.65.26-2.4z']] },
  bush:     { r: .52, art: [['#2f6b46', oval(-.2, -.3, .36, .32) + oval(.22, -.28, .34, .3)], ['#4a9a58', oval(0, -.46, .34, .28)]] },
  bench:    { r: .62, art: [['#5d3a22', box(-.6, -.3, -.5, 0) + box(.5, -.3, .6, 0)], ['#a9713f', box(-.68, -.42, .68, -.28) + box(-.68, -.8, .68, -.56)]] },
  scarecrow:{ r: .56, art: [['#8a5733', box(-.05, -1.3, .05, 0) + box(-.6, -1.08, .6, -.98)], ['#b8452f', 'M-.34-1.12H.34L.28-.42H-.28z'], ['#e8c274', oval(0, -1.38, .24, .24)], ['#5d3a22', 'M-.4-1.5H.4L.2-1.62 0-2-.2-1.62z']] },
  tree:     { r: .86, art: [['#6b4630', 'M-.14 0L-.1-1H.1L.16 0z'], ['#2f6b46', 'M0-3.1L.95-.7H-.95z'], ['#4a9a58', 'M0-3.1L.3-2.3Q-.2-1.6-.95-.7z']] },
  car:      { r: 1.0, art: [['#2b2540', oval(-.62, -.16, .24, .2) + oval(.62, -.16, .24, .2)], ['#7a56c2', 'M-1.1-.2V-.6L-.7-.72-.4-1.15H.45L.75-.72 1.1-.6V-.2z'], ['#cbe9ff', 'M-.5-.72L-.3-1.02H0V-.72zM.1-.72V-1.02H.38L.56-.72z']] },
  shed:     { r: 1.4, art: [['#a55b3a', box(-1.2, -1.5, 1.2, 0)], ['#7d3f27', box(-.4, -1.05, .4, 0)], ['#56405f', 'M-1.45-1.4L0-2.5 1.45-1.4z']] },
  house:    { r: 2.0, art: [['#d9b98a', box(-1.7, -2.1, 1.7, 0)], ['#b48f60', box(-1.7, -2.1, -1.1, 0)], ['#5b3a6b', 'M-2.05-2L-1.2-3.7H1.2L2.05-2z'], ['#7d4a34', box(-.35, -1.15, .35, 0)], ['#ffe27a', box(-1.35, -1.5, -.65, -.85) + box(.65, -1.5, 1.35, -.85)]] },
  chapel:   { r: 2.6, art: [['#a7aec0', box(-2.2, -2.8, 2.2, 0)], ['#33407c', 'M-2.5-2.7L-1.6-4.4H1.6L2.5-2.7z'], ['#c3c9d8', box(-.8, -5.2, .8, 0)], ['#33407c', 'M-1.05-5.1L0-7.4 1.05-5.1z'], ['#ffe27a', 'M-.35-3.2V-3.9a.35.35 0 0 1 .7 0v.7z'], ['#5d3a22', 'M-.4 0V-1.1a.4.4 0 0 1 .8 0V0z']] },
  mansion:  { r: 3.3, art: [['#5a4a78', box(-2.9, -3.8, 2.9, 0)], ['#463961', box(-2.9, -3.8, -1.9, 0)], ['#2b2540', 'M-3.3-3.7L-2.2-5.4H2.2L3.3-3.7z'], ['#6a588c', box(1.2, -5.8, 2.6, -3.7)], ['#2b2540', 'M.95-5.7L1.9-7.8 2.85-5.7z'], ['#ffe27a', box(-1.5, -3.1, -.9, -2.2) + box(.9, -3.1, 1.5, -2.2) + box(-1.5, -1.6, -.9, -.7) + box(.9, -1.6, 1.5, -.7) + box(1.65, -5.1, 2.15, -4.4)], ['#8a5733', box(-.5, -1.5, .5, 0)]] }
};
const KIND = Object.keys(THINGS), SIZE = KIND.map(k => THINGS[k].r), MASS = SIZE.map(r => r * r);
const BLOCK = 9, ROAD = 3.4, STEP = BLOCK + ROAD, START = .62;
const RECIPE = {
  graves: { chapel: 1, stone: 13, flower: 7, bone: 6, tree: 2, lamp: 1 }, homes: { house: 2, tree: 2, pumpkin: 7, bush: 4, flower: 6, barrel: 2 },
  park: { tree: 5, bench: 4, bush: 6, flower: 12, lamp: 2, stone: 1 }, farm: { shed: 2, scarecrow: 4, pumpkin: 14, barrel: 5, bush: 2 }, manor: { mansion: 1, tree: 2, bush: 4, lamp: 2, flower: 7, stone: 2 }
};
function make(r, level) {
  const L = LV[level], n = L.n, W = n * STEP + ROAD, things = [], kinds = Object.keys(RECIPE), blocks = [];
  const add = (k, x, y) => { const R = THINGS[k].r; if (things.some(t => Math.hypot(t[1] - x, t[2] - y) < (SIZE[t[0]] + R) * .92 + .06)) return false; things.push([KIND.indexOf(k), +x.toFixed(2), +y.toFixed(2)]); return true; };
  for (let b = 0; b < n * n; b++) {
    const type = kinds[(b * 2 + int(r, 3)) % 5], X = ROAD + b % n * STEP, Y = ROAD + Math.floor(b / n) * STEP; blocks.push(kinds.indexOf(type));
    for (const [k, count] of Object.entries(RECIPE[type]).sort((a, b) => THINGS[b[0]].r - THINGS[a[0]].r)) for (let i = 0; i < count; i++) for (let t = 0; t < 25; t++) { const R = THINGS[k].r; if (add(k, X + R + r() * (BLOCK - 2 * R), Y + R + r() * (BLOCK - 2 * R))) break; }
  }
  const seats = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) seats.push([x * STEP + ROAD / 2, y * STEP + ROAD / 2]);
  const spots = [pick(r, seats)]; while (spots.length <= L.rivals) spots.push(seats.reduce((a, b) => { const d = q => Math.min(...spots.map(o => Math.hypot(o[0] - q[0], o[1] - q[1]))); return d(b) > d(a) + r() * 4 - 2 ? b : a; }));
  for (let i = 0; i < n * n * 7; i++) { // along the roads
    const line = int(r, n + 1) * STEP + .5 + r() * (ROAD - 1), a = r() * W, x = i % 2 ? line : a, y = i % 2 ? a : line, k = pick(r, ['bone', 'bone', 'flower', 'pumpkin', 'barrel', 'car']);
    if (spots.every(q => Math.hypot(q[0] - x, q[1] - y) > 2) && x > 1.2 && y > 1.2 && x < W - 1.2 && y < W - 1.2) add(k, x, y);
  }
  const total = things.reduce((a, t) => a + MASS[t[0]], 0);
  return { W, n, things, blocks, spots, time: L.time, pace: L.pace, gain: L.gain, wait: L.wait, hunt: L.hunt, grow: 4.6 * 4.6 / (total * .55) };
}
const radius = (p, h) => Math.sqrt(START * START + h.m * p.grow);
const speed = R => 4.1 + R * .75;
/** Move everything along by dt seconds. (ux, uy) is where you're steering. Returns what was swallowed: [thing or -hole-1, by]. */
function tick(p, s, dt, ux, uy) {
  s.t += dt; const ate = [], H = s.holes, R = H.map(h => radius(p, h));
  const me = H[0];
  if (me.out && s.t >= me.back) { me.out = 0; me.safe = s.t + 2.5; R[0] = radius(p, me); } // dug back out
  H.forEach((h, i) => {
    if (h.out) return;
    if (i) {
      h.think -= dt;
      if (h.think <= 0) {
        h.think = p.wait + (i * .13); let best = -1, to = null;
        const near = H.findIndex((o, j) => j !== i && !o.out && R[j] > R[i] * 1.1 && Math.hypot(o.x - h.x, o.y - h.y) < R[j] * 2.6 + 1.5);
        if (near >= 0) { const o = H[near], d = Math.hypot(h.x - o.x, h.y - o.y) || 1; to = [h.x + (h.x - o.x) / d * 9, h.y + (h.y - o.y) / d * 9]; if (to[0] < 0 || to[0] > p.W) to[0] = p.W / 2; if (to[1] < 0 || to[1] > p.W) to[1] = p.W / 2; }
        else {
          p.things.forEach((t, j) => { if (s.gone[j] || SIZE[t[0]] > R[i] * .9) return; const v = MASS[t[0]] / (1.2 + Math.hypot(t[1] - h.x, t[2] - h.y)) ** 1.6; if (v > best) { best = v; to = [t[1], t[2]]; } });
          if (p.hunt) H.forEach((o, j) => { if (j === i || o.out || o.safe > s.t || R[i] < R[j] * 1.2 || Math.hypot(o.x - h.x, o.y - h.y) > p.hunt + R[i]) return; const v = (R[j] * R[j] * 1.5) / (1.2 + Math.hypot(o.x - h.x, o.y - h.y)) ** 1.6; if (v > best) { best = v; to = [o.x, o.y]; } });
        }
        if (to) { h.tx = to[0]; h.ty = to[1]; }
      }
      const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy), v = speed(R[i]) * p.pace;
      if (d > .05) { const k = Math.min(1, v * dt / d); h.x += dx * k; h.y += dy * k; } else h.think = Math.min(h.think, .05);
    } else { const d = Math.max(1, Math.hypot(ux, uy)); h.x += ux / d * speed(R[0]) * dt; h.y += uy / d * speed(R[0]) * dt; }
    h.x = Math.max(.3, Math.min(p.W - .3, h.x)); h.y = Math.max(.3, Math.min(p.W - .3, h.y));
  });
  p.things.forEach((t, j) => {
    if (s.gone[j]) return;
    for (let i = 0; i < H.length; i++) { const h = H[i], q = SIZE[t[0]]; if (h.out || q > R[i] * .92) continue; const dx = t[1] - h.x, dy = t[2] - h.y, e = R[i] - q * .45; if (dx * dx + dy * dy < e * e) { s.gone[j] = 1; h.m += MASS[t[0]] * (i ? p.gain : 1); ate.push([j, i]); break; } }
  });
  H.forEach((h, i) => H.forEach((o, j) => {
    if (i === j || h.out || o.out || o.safe > s.t || R[i] <= R[j] * 1.1 || Math.hypot(h.x - o.x, h.y - o.y) >= R[i] - R[j] * .35) return;
    o.out = 1; h.m += R[j] * R[j] / p.grow * (i ? .2 : .5); ate.push([-j - 1, i]);
    if (!j) { // you lose some size and dig out somewhere quiet a moment later
      o.m *= .75; o.back = s.t + 2; s.fell = (s.fell || 0) + 1; let best = -1;
      for (let y = 0; y <= p.n; y++) for (let x = 0; x <= p.n; x++) { const X = x * STEP + ROAD / 2, Y = y * STEP + ROAD / 2, d = Math.min(...H.slice(1).map(q => q.out ? 99 : Math.hypot(q.x - X, q.y - Y))); if (d > best) { best = d; o.x = X; o.y = Y; } }
    }
  }));
  return ate;
}
const order = (p, s) => s.holes.map((h, i) => [h.out && i ? -1 : h.m, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(e => e[1]);
const over = (p, s) => s.t >= p.time || s.holes.slice(1).every(h => h.out) || s.gone.every(Boolean);
const ORD = ['1st', '2nd', '3rd', '4th', '5th'], feet = (p, h) => (radius(p, h) * 2 * 3).toFixed(0);

ZOG.add({
  id: 'gravegulp', name: 'Gravegulp', kind: 'Hungry grave', arcade: true, rev: 1, noTime: true, unit: 'town',
  goal: 'Steer a hungry grave around a haunted town. Swallow small things to grow, then bigger ones. Be the biggest grave when time runs out.',
  theme: { bg: '#4a2a63', rise: '#623b80', line: '#8058a0', text: '#fbeeff', dim: '#d3b8e2', hot: '#b4e04a', ink: '#23122f' },
  art: `<rect width="120" height="90" fill="#7d9a5b"/><path d="M0 58H120V90H0z" fill="#8f7f95"/><g transform="translate(24 50) scale(9)">${THINGS.house.art.map(a => `<path d="${a[1]}" fill="${a[0]}"/>`).join('')}</g><g transform="translate(98 46) scale(11)">${THINGS.tree.art.map(a => `<path d="${a[1]}" fill="${a[0]}"/>`).join('')}</g><ellipse cx="62" cy="64" rx="35" ry="20" fill="#b4e04a"/><ellipse cx="62" cy="65" rx="31" ry="17" fill="#1b0f25"/><circle cx="52" cy="66" r="4.500" fill="#fff"/><circle cx="72" cy="66" r="4.500" fill="#fff"/><circle cx="53" cy="65" r="2" fill="#1b0f25"/><circle cx="73" cy="65" r="2" fill="#1b0f25"/><g transform="rotate(24 64 40) translate(64 48) scale(13)">${THINGS.pumpkin.art.map(a => `<path d="${a[1]}" fill="${a[0]}"/>`).join('')}</g><g transform="rotate(-20 84 40) translate(88 47) scale(13)">${THINGS.stone.art.map(a => `<path d="${a[1]}" fill="${a[0]}"/>`).join('')}</g>`.replace(/\.500/g, '.5'),
  rules: ["Drag anywhere on the town to steer. Let go to stop.", "You can swallow anything smaller than your grave. Everything you swallow makes you grow.", "Start with flowers, bones and pumpkins, then move up to trees, cars and houses.", "Rival graves are hungry too. Swallow the smaller ones, and keep away from any with a red ring. If one gets you, you dig back out a little smaller.", "Be the biggest when time runs out, or swallow every rival, to win."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.rivals} ${v.rivals === 1 ? 'rival' : 'rivals'}, ${['slow', 'steady', 'fast and hungry', 'fast and ruthless'][Object.keys(LV).indexOf(k)]}` }])),
  make,
  start: p => ({ t: 0, gone: p.things.map(() => 0), holes: p.spots.map(([x, y]) => ({ x, y, m: 0, out: 0, think: 0, tx: x, ty: y })) }),
  clock: (p, s) => { const t = Math.max(0, Math.ceil(p.time - s.t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; },
  won: (p, s) => over(p, s) && order(p, s)[0] === 0,
  lost: (p, s) => over(p, s) && order(p, s)[0] !== 0 && `${NAMES[order(p, s)[0]]} grew bigger. You came ${ORD[order(p, s).indexOf(0)]}.`,
  extra: (p, s) => s.holes.slice(1).every(h => h.out) ? 'You swallowed every rival!' : `Biggest grave in town, ${feet(p, s.holes[0])} feet across!`,
  status: (p, s) => s.holes[0].out ? 'Swallowed! Digging back out…' : s.t ? `You're ${ORD[order(p, s).indexOf(0)]} of ${s.holes.length}, ${feet(p, s.holes[0])} feet across.` : 'Drag anywhere on the town to steer. Start with the small stuff.',
  view(G) {
    const { p, el } = G, VW = 10, VH = 14, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    el.innerHTML = '<canvas></canvas>'; const cv = el.firstChild, c = cv.getContext('2d');
    let steer = [0, 0], base = null, going = false, last = 0, said = 0, falls = [], pops = [], span = 0, blink = 0, cam = null;
    const inRow = p.things.map((_, j) => j).sort((a, b) => p.things[a][2] - p.things[b][2]); // back to front, never changes
    const sprite = KIND.map(k => { // each thing is drawn once, then stamped
      const T = THINGS[k], up = { lamp: 2.8, tree: 3.2, scarecrow: 2.1, shed: 2.6, house: 3.8, chapel: 7.5, mansion: 7.9 }[k] || 1.3, half = T.r * 1.25 + .1, px = Math.min(110, 420 / Math.max(up, half * 2)), a = document.createElement('canvas');
      a.width = half * 2 * px; a.height = (up + .3) * px; const q = a.getContext('2d'); q.scale(px, px); q.translate(half, up); q.fillStyle = 'rgba(20,10,30,.25)'; q.beginPath(); q.ellipse(0, 0, T.r * 1.05, Math.min(.28, T.r * .4), 0, 0, 7); q.fill();
      for (const [col, d] of T.art) { q.fillStyle = col; q.fill(new Path2D(d)); } return { a, half, up, w: half * 2, h: up + .3 };
    });
    const GROUND = ['#6f8f6a', '#86a55f', '#79a55a', '#b59a5c', '#75846f'];
    function paint(dt) {
      const s = G.s, me = s.holes[0], R = radius(p, me), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
      cam = cam && Math.hypot(cam[0] - me.x, cam[1] - me.y) > 1.5 ? [cam[0] + (me.x - cam[0]) * Math.min(1, dt * 4), cam[1] + (me.y - cam[1]) * Math.min(1, dt * 4)] : [me.x, me.y]; // glide after digging out, otherwise stay locked on
      if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = '100%'; cv.style.height = '100%'; cv.style.borderRadius = '12px'; cv.style.display = 'block'; }
      const want = 10.5 + R * 4.2; span = span ? span + (want - span) * Math.min(1, dt * 2) : want;
      const k = w / span, tall = h / k, X = p.W < span ? (p.W - span) / 2 : Math.max(-2, Math.min(p.W + 2 - span, cam[0] - span / 2)), Y = p.W < tall ? (p.W - tall) / 2 : Math.max(-2, Math.min(p.W + 2 - tall, cam[1] - tall / 2));
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#33204a'; c.fillRect(0, 0, w, h); c.setTransform(k, 0, 0, k, -X * k, -Y * k);
      c.fillStyle = '#8f7f95'; c.fillRect(0, 0, p.W, p.W);
      c.strokeStyle = '#b3a5b8'; c.lineWidth = .12; c.setLineDash([.9, .9]); c.beginPath(); for (let i = 0; i <= p.n; i++) { const a = i * STEP + ROAD / 2; c.moveTo(a, 0); c.lineTo(a, p.W); c.moveTo(0, a); c.lineTo(p.W, a); } c.stroke(); c.setLineDash([]);
      p.blocks.forEach((b, i) => { c.fillStyle = '#c2b3bd'; c.fillRect(ROAD + i % p.n * STEP - .25, ROAD + Math.floor(i / p.n) * STEP - .25, BLOCK + .5, BLOCK + .5); c.fillStyle = GROUND[b]; c.fillRect(ROAD + i % p.n * STEP, ROAD + Math.floor(i / p.n) * STEP, BLOCK, BLOCK); });
      blink += dt;
      s.holes.map((h, i) => [h, i]).filter(e => !e[0].out).sort((a, b) => a[0].m - b[0].m).forEach(([o, i]) => {
        const q = radius(p, o), g = c.createRadialGradient(o.x, o.y + q * .25, q * .1, o.x, o.y, q);
        const danger = i && q > R * 1.1; if (danger) { c.fillStyle = '#ff2e4a'; c.beginPath(); c.arc(o.x, o.y, q * 1.05 + .07 + span * .012, 0, 7); c.fill(); }
        if (!i && o.safe > s.t && blink % .3 < .15) c.globalAlpha = .45;
        c.fillStyle = RIM[i]; c.beginPath(); c.arc(o.x, o.y, q + .07 + q * .05, 0, 7); c.fill(); g.addColorStop(0, '#0d0713'); g.addColorStop(1, '#3a2347'); c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y, q, 0, 7); c.fill();
        c.save(); c.clip();
        falls.filter(f => f.by === i).forEach(f => { const z = f.age / .4, S = sprite[f.k], m = 1 - z * .65, x = f.x + (o.x - f.x) * z, y = f.y + (o.y + q * .3 - f.y) * z; c.globalAlpha = 1 - z * z; c.translate(x, y + z * q * .6); c.rotate(f.turn * z); c.drawImage(S.a, -S.half * m, -S.up * m, S.w * m, S.h * m); c.rotate(-f.turn * z); c.translate(-x, -y - z * q * .6); c.globalAlpha = 1; });
        c.restore(); c.globalAlpha = 1;
        const lx = i ? (o.tx - o.x) : steer[0], ly = i ? (o.ty - o.y) : steer[1], d = Math.hypot(lx, ly) || 1, shut = (blink + i * 1.3) % 3.6 < .12;
        for (const e of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(o.x + e * q * .3, o.y - q * .05, q * .17, shut ? q * .02 : q * .19, 0, 0, 7); c.fill(); if (!shut) { c.fillStyle = '#1b0f25'; c.beginPath(); c.arc(o.x + e * q * .3 + lx / d * q * .07, o.y - q * .05 + ly / d * q * .08, q * .085, 0, 7); c.fill(); } }
      });
      for (const j of inRow) {
        const t = p.things[j]; if (s.gone[j] || t[1] < X - 4 || t[1] > X + span + 4 || t[2] < Y - 1) continue; if (t[2] > Y + tall + 8) break;
        const S = sprite[t[0]], hide = THINGS[KIND[t[0]]].r > 1 && s.holes.some(o => !o.out && Math.abs(o.x - t[1]) < S.half + .3 && o.y < t[2] - .2 && o.y > t[2] - S.up); // see-through when a grave is behind it
        c.globalAlpha = hide ? .5 : 1; c.drawImage(S.a, t[1] - S.half, t[2] - S.up, S.w, S.h);
      } c.globalAlpha = 1;
      c.textAlign = 'center'; c.font = `700 ${span * .036}px Roboto,system-ui,sans-serif`; c.lineJoin = 'round';
      s.holes.forEach((o, i) => { if (!i || o.out) return; const y = o.y - radius(p, o) - span * .025; c.strokeStyle = '#23122f'; c.lineWidth = span * .01; c.strokeText(NAMES[i], o.x, y); c.fillStyle = RIM[i]; c.fillText(NAMES[i], o.x, y); });
      pops.forEach(q => { c.globalAlpha = Math.min(1, 1 - q.age / .8); c.strokeStyle = '#23122f'; c.lineWidth = span * .012; const y = me.y - R - span * (.03 + q.age * .06); c.strokeText(q.text, me.x, y); c.fillStyle = '#fff'; c.fillText(q.text, me.x, y); }); c.globalAlpha = 1;
      c.setTransform(w / 100, 0, 0, w / 100, 0, 0); c.textAlign = 'left'; c.font = '700 3.6px Roboto,system-ui,sans-serif'; // standings
      order(p, s).forEach((i, n) => { const o = s.holes[i], y = 6 + n * 4.8; c.globalAlpha = o.out && i ? .55 : 1; c.lineWidth = 1; c.strokeStyle = '#23122f'; const t = `${n + 1}  ${NAMES[i]}  ${o.out && i ? 'gone' : feet(p, o) + ' ft'}`; c.strokeText(t, 3, y); c.fillStyle = RIM[i]; c.fillText(t, 3, y); }); c.globalAlpha = 1; c.textAlign = 'center';
      if (!going && !G.won) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(35,18,47,.55)'; c.fillRect(0, h * .4, w, h * .13); c.fillStyle = '#fff'; c.font = `700 ${w * .06}px Roboto,system-ui,sans-serif`; c.fillText(s.t ? 'Paused. Drag to carry on' : 'Drag to start', w / 2, h * .485); }
    }
    function step(dt) {
      const ate = tick(p, G.s, dt, steer[0], steer[1]);
      for (const [j, by] of ate) {
        if (j >= 0) { const t = p.things[j]; if (!still) falls.push({ k: t[0], x: t[1], y: t[2], by, age: 0, turn: (j % 2 ? 1 : -1) * 1.2 }); if (!by && SIZE[t[0]] >= 1) pops.push({ text: 'Gulp!', age: 0 }); }
        else if (!by) pops.push({ text: `Swallowed ${NAMES[-j - 1]}!`, age: 0 }); else if (j === -1) { steer = [0, 0]; base = null; pops.push({ text: `${NAMES[by]} got you!`, age: -1 }); }
      }
      G.secs = Math.floor(G.s.t);
      if (over(p, G.s)) { going = false; G.check(); } else if (G.s.t - said > .4 || G.s.t < said) { said = G.s.t; G.live(); }
    }
    let quit = false;
    (function loop(now) {
      if (!el.contains(cv)) return; requestAnimationFrame(loop); // stops once another screen takes over
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000 || 0)); last = now;
      if (!G.alive()) { going = false; return; }
      if (G.won && !falls.length && quit) return;
      if (going && !G.won) step(dt);
      falls = falls.filter(f => (f.age += dt) < .4); pops = pops.filter(q => (q.age += dt) < .8); paint(dt); quit = G.won;
    })(0);
    const at = (x, y) => { const d = Math.hypot(x, y); return d < .12 ? [0, 0] : [x / Math.max(d, .7), y / Math.max(d, .7)]; };
    return {
      w: VW, h: VH, draw() { quit = false; }, step: (dt, x, y) => { steer = [x, y]; going = true; step(dt); },
      drag(x, y, x0, y0, first) {
        if (first) base = [x0, y0]; else if (!base) base = [x, y]; going = true;
        const dx = x - base[0], dy = y - base[1], d = Math.hypot(dx, dy); if (d > 1.3) { base[0] = x - dx / d * 1.3; base[1] = y - dy / d * 1.3; } // the stick follows your thumb
        steer = at(x - base[0], y - base[1]); return true;
      },
      drop() { steer = [0, 0]; base = null; },
      key(k) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ' ': [0, 0] }[k]; if (!d) return false; steer = d; going = true; return true; }
    };
  }
});
ZOG.get('gravegulp').parts = { tick, over, radius, order, SIZE, MASS };
}
