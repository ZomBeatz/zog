/* Flapjackal: a jackal pup with enormous ears flaps between towering stacks of flapjacks. */
{
const { rng, int, pick, shuffle, many } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v)), SEC = 60, TAU = Math.PI * 2;
/* The world is 14 high. The pup stays where it is on the board while the world goes by. */
const H = 14, FLOOR = 12.9, FALL = 26 / 3600, FLAP = -8.3 / 60, DROP = 13 / 60, ME = .36, WIDE = 1.7, STEAM = 38 / 3600, PUFF = .85, SPLAT = 45, FEAST = 95;
/* n = stacks, gap = room between them, space = from one to the next, speed = units a second, slide = how many move up and down and amp = how far, steam = how often there's a kettle, spare = flaps you get on top of the fewest there are */
const LV = {
  easy: { name: 'Easy', info: '8 stacks, wide gaps', n: 8, gap: 5, space: 7, speed: 4.2, slide: 0, amp: 0, steam: 0 },
  medium: { name: 'Medium', info: '15 stacks', n: 15, gap: 4.5, space: 6.4, speed: 4.6, slide: 0, amp: 0, steam: .15 },
  hard: { name: 'Hard', info: '20 stacks, some move', n: 20, gap: 3.65, space: 6, speed: 4.9, slide: .4, amp: 1, steam: .2 },
  expert: { name: 'Expert', info: '30 stacks, tight gaps', n: 30, gap: 3.45, space: 5.7, speed: 5.2, slide: .5, amp: 1.3, steam: .2 },
  master: { name: 'Master', info: '40 stacks, barely a gap', n: 40, gap: 3.15, space: 5.4, speed: 5.5, slide: .6, amp: 1.6, steam: .2 },
  endless: { name: 'Endless', info: 'How far can you fly?', endless: true },
  f1: { name: 'Medium', info: '12 stacks, flaps to spare', head: 'A set number of flaps', n: 12, gap: 4.8, space: 6.6, speed: 4.5, slide: 0, amp: 0, steam: .3, spare: .6 },
  f2: { name: 'Hard', info: '16 stacks, few to spare', n: 16, gap: 4.4, space: 6.2, speed: 4.8, slide: .3, amp: 1, steam: .35, spare: .45 },
  f3: { name: 'Expert', info: '20 stacks, hardly any to spare', n: 20, gap: 4.1, space: 6, speed: 5, slide: .4, amp: 1.2, steam: .35, spare: .38 }
};
const hurry = i => Math.min(6, 4.3 + i * .03), ease = i => ({ speed: hurry(i), gap: Math.max(3, 4.8 - i * .045), space: Math.max(5.2, 6.8 - i * .04), slide: near((i - 8) * .03, 0, .65), amp: near(i * .05, .6, 1.7), steam: i > 5 ? .2 : 0 });
/** The next stack: { x, y (middle of the gap), g (half the gap), a (how far it moves), T, d, k (where a kettle blows steam, or 0) } */
function stack(r, v, was) { const x = (was ? was.x : 3.2) + v.space + (r() - .5) * .8, moves = r() < v.slide, a = moves ? v.amp * (.6 + r() * .4) : 0, g = v.gap / 2, lo = 1.1 + g + a, hi = FLOOR - .9 - g - a, y0 = was ? was.y : 6.5; let y = lo + r() * (hi - lo); if (Math.abs(y - y0) < 1) y = near(y0 + (r() < .5 ? -1 : 1) * (1 + r() * 2), lo, hi); const far = 4.8 * (v.space - WIDE - ME * 2) / v.speed - a * .5; y = near(y, y0 - far, y0 + far * 1.1); return { x: +x.toFixed(2), y: +near(y, lo, hi).toFixed(2), g, a: +a.toFixed(2), T: 220 + int(r, 5) * 25, d: int(r, 200), k: r() < v.steam ? +(x + WIDE / 2 + (v.space - WIDE) * .5).toFixed(2) : 0 }; }
const middle = (o, t) => o.a ? o.y + Math.sin((t + o.d) / o.T * TAU) * o.a : o.y;
const lists = new Map(), stacks = (p, n) => { if (!p.endless) return p.L; let e = lists.get(p.seed); if (!e) { if (lists.size > 9) lists.clear(); lists.set(p.seed, e = { r: rng(p.seed), L: [] }); } while (e.L.length < n) e.L.push(stack(e.r, ease(e.L.length), e.L[e.L.length - 1])); return e.L; };
/** Moves the pup one tick. e is { x, y, v }. */
function glide(L, i, e, sp) { let lift = 0; for (let k = Math.max(0, i - 2); k <= i && k < L.length; k++) if (L[k].k && Math.abs(L[k].k - e.x) < PUFF) lift = STEAM; e.v = Math.min(DROP, e.v + FALL - lift); if (lift) e.v = Math.max(e.v, -7 / 60); e.y += e.v; if (e.y < .45) { e.y = .45; e.v = Math.max(0, e.v); } e.x += sp / SEC; }
/** Does a pup at x y hit something? room = how much bigger everything is */
function hits(L, i, x, y, t, room = 0) { const m = ME + room; if (y > FLOOR - m) return true; for (let k = Math.max(0, i - 1); k <= i && k < L.length; k++) { const o = L[k], dx = Math.max(0, Math.abs(o.x - x) - WIDE / 2); if (dx >= m) continue; const c = middle(o, t), e = Math.sqrt(m * m - dx * dx); if (y - e < c - o.g || y + e > c + o.g) return true; } return false; }
/** The fewest flaps to the end, or -1 if there's no way with that much room to spare. Tries flapping or not every four ticks, and keeps the best for each height and speed. */
async function fewest(L, speed, room, breathe) {
  let now = [{ x: 0, y: 6.5, v: FLAP, n: 1 }], t = 0; const end = L[L.length - 1].x + 1.5; for (let k = 0; now.length; k++) {
    if (k % 40 === 39) await breathe(); const best = new Map(); for (const s of now) for (let f = 0; f < 2; f++) { const e = { x: s.x, y: s.y, v: f ? FLAP : s.v, n: s.n + f }; let i = 0, ok = true; while (i < L.length && L[i].x + WIDE / 2 + ME < e.x) i++; for (let j = 1; j <= 4 && ok; j++) { glide(L, i, e, speed); if (hits(L, i, e.x, e.y, t + j, room)) ok = false; } if (!ok) continue; const id = Math.round(e.y * 7) * 64 + Math.round((e.v * 60 + 9) * 1.7), was = best.get(id); if (!was || was.n > e.n) best.set(id, e); }
    t += 4; now = [...best.values()]; if (now.length && now[0].x > end) return Math.min(...now.map(e => e.n));
  } return -1;
}
async function make(r, lv, breathe) { const v = LV[lv]; if (v.endless) return { endless: true, seed: int(r, 1e6) }; for (let i = 0; i < 40; i++) { const L = []; for (let k = 0; k < v.n; k++) L.push(stack(r, v, L[k - 1])); L[L.length - 1].k = 0; const n = await fewest(L, v.speed, v.spare === undefined ? .2 : .14, breathe); if (n > 0) return { L, speed: v.speed, least: n, most: v.spare === undefined ? 0 : Math.ceil(n * (1 + v.spare)) }; } return null; }

/* ---------- Playing ---------- */
const start = () => ({ t: 0, x: 0, y: 6.5, v: 0, i: 0, n: 0, over: 0, done: 0, wing: 99, fx: [] });
const won = (p, s) => p.endless ? s.over >= SPLAT : s.done >= FEAST, lost = (p, s) => !p.endless && s.over >= SPLAT && (p.most && s.n >= p.most ? `Out of flaps after ${many(s.i, 'stack')} of ${p.L.length}.` : s.i ? `You got past ${many(s.i, 'stack')} of ${p.L.length}.` : `Straight into the syrup! ${p.L.length} stacks to go.`);
const pace = (p, s) => p.endless ? hurry(s.i) : p.speed;
function flap(p, s) { if (s.over || s.done) return false; if (p.most && s.n >= p.most) { s.fx.push({ k: 'none', x: s.x, y: s.y, a: 0 }); return false; } s.v = FLAP; s.n++; s.wing = 0; s.fx.push({ k: 'puff', x: s.x - .3, y: s.y + .3, a: 0 }); return true; }
function tick(p, s) {
  s.t++; s.wing++; if (s.fx.length) s.fx = s.fx.filter(e => ++e.a < 36); const L = stacks(p, s.i + 9);
  if (s.over) { // tumbles onto the pancakes it hit from above, or slides down their side
    s.over++; let low = FLOOR - ME; const o = L.slice(Math.max(0, s.i - 1), s.i + 1).find(o => Math.abs(o.x - s.x) < WIDE / 2 + ME * .7); if (o) { const top = middle(o, s.t) + o.g - ME; if (s.on === undefined) s.on = s.y < top + .25; if (s.on) low = top; else s.x += (o.x + (s.x < o.x ? -1 : 1) * (WIDE / 2 + ME) - s.x) * .3; }
    s.v = Math.min(DROP, s.v + FALL * 1.3); s.y += s.v; if (s.y >= low) { s.y = low; s.v = s.v > .09 ? s.v * -.35 : 0; } return;
  }
  if (s.done) { s.done++; const X = L[L.length - 1].x + 6; s.x += Math.min(p.speed / SEC, (X - s.x) * .07); s.y += (FLOOR - 3.55 - s.y) * .07; return; }
  glide(L, s.i, s, pace(p, s)); if (hits(L, s.i, s.x, s.y, s.t)) { s.over = 1; s.v = -5 / 60; s.fx.push({ k: 'splat', x: s.x, y: s.y, a: 0 }); return; }
  while (s.i < L.length && L[s.i].x + WIDE / 2 + ME < s.x) { s.i++; s.fx.push({ k: 'past', x: s.x, y: s.y, a: 0 }); } if (!p.endless && s.i >= L.length) s.done = 1;
}

/* ---------- Looks ---------- */
const { sketch, layer, stamp, caption, oval, live, sprite, dot } = ZOG;
const PUP = [['#8a5a2b', 'M-.4.02Q-.72-.12-.92.06-1.02.24-.84.3-.6.32-.38.2z'], ['#3b2414', 'M-.8-.02Q-.9.0-.94.08-1.02.24-.84.3-.76.31-.72.3-.84.16-.8-.02z'], ['#b87a35', 'M-.34.24L-.5.44H-.32L-.2.3zM.04.28L.2.46H.36L.2.24z'], ['#e0a04e', oval(-.08, .07, .42, .27)], ['#7a4b26', 'M-.49.02Q-.4-.2-.08-.21 .16-.2.24-.08 .08.04-.12.03-.32.04-.49.02z'], ['#f9e0b4', 'M-.3.25Q-.02.42.26.2 .1.2-.02.2-.18.2-.3.25z'], ['#e0a04e', oval(.36, -.1, .25, .22)], ['#f9e0b4', 'M.44.08Q.4-.06.54-.12 .76-.12.86-.02 .84.1.68.12.52.14.44.08z'], ['#2a160c', oval(.85, -.03, .065, .05) + 'M.56.05Q.68.09.78.05L.77.08Q.67.12.56.08z'], ['#2a160c', oval(.45, -.15, .05, .07)], ['#ffffff', oval(.465, -.175, .018, .022)], ['#f0a58a', oval(.34, -.02, .05, .035)]];
const OUCH = [...PUP.slice(0, 9), ['#2a160c', 'M.36-.22L.4-.24.45-.18.5-.24.54-.22.49-.15.54-.08.5-.06.45-.12.4-.06.36-.08.41-.15z']];
const EAR = [['#7a4b26', 'M-.13.05Q-.32-.5.02-1.02 .3-.5.14.05z'], ['#e0a04e', 'M-.1.03Q-.25-.46.02-.92 .25-.46.11.03z'], ['#f3b195', 'M-.05-.02Q-.14-.4.02-.76 .15-.4.06-.02z']];
const box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, fill = (c, col, d) => { c.fillStyle = col; c.fill(new Path2D(d)); };
/** A stack as tall as the sky, its open end at 0. down = it hangs from above. */
function cakes(c, down) {
  const w = WIDE / 2, step = .46; for (let i = 25; i >= 0; i--) { const y = down ? -(i + 1) * step : i * step, o = ((i * 7) % 5 - 2) * .025; box(c, '#6e3a16', o - w - .06, y - .02, WIDE + .12, step + .04, .2); box(c, '#a8602a', o - w, y + .02, WIDE, step - .04, .18); box(c, '#f0c27c', o - w + .02, y + .13, WIDE - .04, .16, .08); box(c, '#d08a44', o - w + .06, y + .04, WIDE - .12, .09, .045); }
  if (down) { fill(c, '#6b2f0c', 'M-.86-.24H.86V-.02Q.8.16.7-.0 .62-.1.52.06 .44.46.34.1 .24-.08.12.04 .04.2-.06.04-.2-.1-.3.1-.4.66-.5.12-.62-.06-.7.06-.8.2-.86-.04z'); fill(c, '#a24f16', 'M-.8-.2H.8V-.06Q.5-.12.3-.06 0-.14-.3-.04-.6-.12-.8-.06z'); } else { fill(c, '#6b2f0c', 'M-.88.02Q-.84-.12-.6-.13H.6Q.84-.12.88.02V.2Q.82.36.72.22 .62.14.54.3 .46.8.36.32 .24.14.12.24 .02.4-.08.24-.2.14-.3.32-.4.5-.5.26-.62.14-.72.3-.82.44-.88.2z'); fill(c, '#a24f16', 'M-.76-.02Q-.6-.08-.4-.07H.5Q.7-.06.76.03 .3.0-.76-.02z'); box(c, '#d99b1c', -.34, -.3, .66, .26, .06); box(c, '#ffdf5e', -.34, -.36, .66, .2, .06); box(c, '#fff3b0', -.26, -.33, .3, .07, .03); }
}
const kettle = c => { fill(c, '#2f4858', 'M-.62.9H.62V.75H-.62z'); fill(c, '#5b7c8d', 'M-.55.78Q-.72.1-.3-.1H.3Q.72.1.55.78z'); fill(c, '#83a6b7', 'M-.4.66Q-.52.2-.24.02H-.08Q-.34.24-.26.66z'); fill(c, '#2f4858', 'M-.2-.1H.2V-.26H-.2z'); };
/** A strip of far-off scenery that repeats. */
const strip = (w, h, draw) => { const q = document.createElement('canvas'), k = q.getContext('2d'); q.width = w * 40; q.height = h * 40; k.scale(40, 40); draw(k, w, h); return (c, off, y) => { for (let x = -(off % w); x < c.canvas.width / c.getTransform().a; x += w) c.drawImage(q, x, y, w + .03, h); }; };
let far = null, close = null;
function view(G) {
  const { p } = G, W = near(H / (G.tall || 1.4), 8.6, 27), PX = W > 13 ? 4.2 : 2.9; let clock = 0, said = '', begun = G.s.t > 0; const big = p.endless ? 0 : p.L.length;
  const sky = layer(W, H, c => { const g = c.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, '#3a2a6b'); g.addColorStop(.45, '#a14a86'); g.addColorStop(.78, '#f58a63'); g.addColorStop(1, '#ffd08a'); c.fillStyle = g; c.fillRect(0, 0, W, H); const r = rng(5); c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { c.globalAlpha = .25 + r() * .5; c.beginPath(); c.arc(r() * W, r() * 5, .03 + r() * .03, 0, 7); c.fill(); } c.globalAlpha = 1; dot(c, '#ffe9b0', W * .72, 8.6, 1.25); });
  if (!far) { far = strip(24, 5, c => { c.fillStyle = '#c4596f'; for (const [x, s] of [[3, 2.6], [7.6, 3.8], [12.4, 2.1], [18.6, 3.3]]) { c.beginPath(); c.moveTo(x - s * 1.1, 5); c.lineTo(x, 5 - s); c.lineTo(x + s * 1.1, 5); c.fill(); } c.fillStyle = '#a8456a'; for (const [x, s] of [[3, 2.6], [7.6, 3.8], [12.4, 2.1], [18.6, 3.3]]) { c.beginPath(); c.moveTo(x + s * 1.1, 5); c.lineTo(x, 5 - s); c.lineTo(x + s * .25, 5); c.fill(); } }); close = strip(20, 2.6, c => { c.fillStyle = '#d9785a'; c.beginPath(); c.moveTo(0, 2.6); c.lineTo(0, 1.4); c.bezierCurveTo(3, .1, 5, .1, 8, 1.3); c.bezierCurveTo(10.500, 2.2, 13, .5, 15, .6); c.bezierCurveTo(17.500, .7, 18.500, 1.8, 20, 1.4); c.lineTo(20, 2.6); c.fill(); }); }
  const pup = (c, x, y, s) => { const tilt = s.done ? 0 : s.over ? Math.min(1.5, s.over * .08) : near(s.v * 60 * .06, -.4, .9), w = s.wing, q = s.done > 60 ? .15 : w < 5 ? w / 5 : w < 16 ? 1 - (w - 5) / 11 : 0, ear = -.35 - q * 1.55; c.save(); c.translate(x, y); c.rotate(tilt); c.scale(.98, .98); stamp(c, EAR, .3, -.24, 1, false, ear - .25); stamp(c, s.over ? OUCH : PUP, 0, 0, 1); stamp(c, EAR, .2, -.22, 1.02, false, ear); c.restore(); };
  const paint = sketch(G, W, H, c => {
    const s = G.s, cam = s.x - PX, L = stacks(p, s.i + 9); sky(c); far(c, s.x * .12, FLOOR - 5); close(c, s.x * .35, FLOOR - 2.5);
    for (let k = Math.max(0, s.i - 4); k < L.length && L[k].x - cam < W + 4; k++) { // kettles, stacks, and then the ground over their feet
      const o = L[k], x = o.x - cam; if (o.k) { const X = o.k - cam; if (X > -2 && X < W + 2) { for (let n = 0; n < 9; n++) { const u = ((s.t * .011 + n / 9) % 1), y = FLOOR - .9 - u * 11.5; c.globalAlpha = .5 * (1 - u * .75); dot(c, '#fff', X + Math.sin(u * 9 + n * 2) * .28, y, .28 + u * .5); } c.globalAlpha = 1; sprite(c, 'fjkettle', [-.8, -.4, 1.6, 1.4], X, FLOOR - .72, 1, kettle); } }
      if (x < -2 || x > W + 2) continue; const m = middle(o, s.t); sprite(c, 'fjdown', [-1, -12.1, 2, 12.8], x, m - o.g, 1, k1 => cakes(k1, true)); sprite(c, 'fjup', [-1, -.5, 2, 12.5], x, m + o.g, 1, k1 => cakes(k1, false));
    }
    if (big) { const X = L[big - 1].x + 6 - cam; if (X < W + 4) { sprite(c, 'fjfeast', [-2.6, -.6, 5.2, 4.2], X, FLOOR - 3.1, 1, k => { k.save(); k.scale(2.1, 1.35); cakes(k, false); k.restore(); }); box(c, '#f4f1ff', X - 2.7, FLOOR - .32, 5.4, .4, .2); } }
    box(c, '#8a4a2e', 0, FLOOR, W, H - FLOOR); box(c, '#f0b46a', 0, FLOOR, W, .2); c.fillStyle = '#a65c38'; for (let x = -(s.x % 1.4); x < W; x += 1.4) { c.beginPath(); c.ellipse(x + .4, FLOOR + .55, .22, .07, 0, 0, 7); c.fill(); }
    for (const f of s.fx) { const u = f.a / 36, x = f.x - cam, y = f.y; if (f.k === 'puff') { c.globalAlpha = .5 * (1 - u); for (let n = 0; n < 3; n++) dot(c, '#fff', x - n * .16 - u * .4, y + .2 + u * .5 + n * .05, .1 + u * .12); c.globalAlpha = 1; } else if (f.k === 'splat') { c.globalAlpha = 1 - u; for (let n = 0; n < 12; n++) dot(c, n % 3 ? '#a24f16' : '#ffdf5e', x + Math.cos(n * .52) * u * 2, y + Math.sin(n * .52) * u * 1.8 + u * u, .15 * (1 - u * .6)); c.globalAlpha = 1; } else if (f.k === 'none') { c.globalAlpha = 1 - u; caption(c, 'No flaps left!', near(x + .8, 2.4, W - 2.4), y - 1.1 - u * .5, .6, '#ffd9b0'); c.globalAlpha = 1; } }
    pup(c, s.x - cam, s.y, s); if (s.done > 55) caption(c, 'Yum!', s.x - cam, s.y - 1.7 - Math.sin(s.done * .12) * .1, 1, '#fff3c4', '#4a1d2e');
    if (begun) { const t = String(s.i); caption(c, t, W / 2, 1.5, 1.5, '#fff', '#3a1a3a'); if (big) caption(c, `of ${big}`, W / 2, 2.55, .55, '#ffe6cf', '#3a1a3a'); if (p.most) { const n = p.most - s.n, t2 = `${n}`; caption(c, t2, W - 1.1, 1.2, .95, n < 4 ? '#ff9d8a' : '#fff', '#3a1a3a'); caption(c, n === 1 ? 'flap left' : 'flaps left', W - 1.1, 1.95, .4, '#ffe6cf', '#3a1a3a'); } }
    if (!go.going && !G.won && !s.over && !s.done) { c.fillStyle = 'rgba(58,26,58,.86)'; c.fillRect(0, 8.3, W, 2.3); caption(c, begun ? 'Paused' : 'Tap to flap', W / 2, 9.05, .9, '#fff', null); caption(c, begun ? 'Tap to go on' : p.most ? `You get ${p.most} flaps` : big ? `Get past ${big} stacks` : 'How far can you get?', W / 2, 9.95, .58, '#ffd9b0', null); }
  }, 2);
  function step(dt) {
    clock += dt; while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); const s = G.s; tick(p, s); if (p.endless && G.rec && s.i > (G.rec.peak || 0)) G.rec.peak = s.i; if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    const s = G.s, t = [s.i, s.n, s.over > 0, s.done > 0].join(); if (t !== said) { said = t; G.live(); } go.show(paint, clock);
  }
  const go = live(G, step, paint, s => [[s, 't', 'x', 'y', 'v'], ...s.fx.map(f => [f, 'a'])]), press = () => { if (!go.going) { if (!go.begin()) return; begun = true; } flap(p, G.s); };
  // A button to fly with, so your thumb can stay off the sky. It does all that a tap on the sky does, trying again after a fall too.
  G.pad.innerHTML = '<button class="key" style="min-height:64px;font-size:20px;font-weight:800;touch-action:none">Fly</button>'; let keyed = false; const b = G.pad.firstChild, on = () => G.won ? G.el.onpointerdown({ button: 0 }) : press();
  b.onpointerdown = e => { e.preventDefault(); if (!e.button) on(); }; b.oncontextmenu = e => e.preventDefault(); b.onclick = e => { if (!e.detail && !keyed) on(); keyed = false; }; // detail 0: not pressed by a finger or a mouse. The space bar has flapped already by then
  return { w: W, h: H, step, draw() { if (!G.s.t) begun = go.going; if (G.won && !G.s.over) G.pad.innerHTML = ''; paint(); }, land: press, key(k) { if (k === ' ' || k === 'ArrowUp' || k === 'Enter') { keyed = k === ' ' && document.activeElement === b; press(); return true; } return false; } };
}
ZOG.add({
  id: 'flapjackal', main: 'endless', name: 'Flapjackal', kind: 'Tap to flap', arcade: true, noTime: true, room: true, unit: 'flight', tags: ['Limited'],
  goal: 'This jackal pup has the biggest ears in the desert, and it smells breakfast. Flap between the towering flapjacks without touching any.',
  theme: { bg: '#ffe3cf', rise: '#ffc9a6', line: '#dd9068', text: '#3a1a3a', dim: '#6d3d5c', hot: '#a32f55', ink: '#ffffff' },
  art: '<defs><linearGradient id="fjsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a6b"/><stop offset=".5" stop-color="#a14a86"/><stop offset=".85" stop-color="#f58a63"/><stop offset="1" stop-color="#ffd08a"/></linearGradient></defs><rect width="120" height="90" fill="url(#fjsky)"/><circle cx="30" cy="66" r="9" fill="#ffe9b0"/><path d="M0 84L18 60 36 84zM30 84L54 52 78 84z" fill="#c4596f"/><path d="M54 52L78 84H60zM18 60L36 84H22z" fill="#a8456a"/><rect y="82" width="120" height="8" fill="#8a4a2e"/><rect y="82" width="120" height="2" fill="#f0b46a"/>' + [0, 1, 2, 3].map(i => `<rect x="${82 + i % 2}" y="${2 + i * 6 - 4}" width="28" height="7" rx="3.200" fill="#6e3a16"/><rect x="${83 + i % 2}" y="${3 + i * 6 - 4}" width="26" height="5" rx="2.400" fill="#d08a44"/><rect x="${83 + i % 2}" y="${5 + i * 6 - 4}" width="26" height="2.200" fill="#f0c27c"/>`).join('') + '<path d="M82 20h29v3q-1 4-3 1t-3 1-3 8-3-6-4-1-4 0-4 1-3-3z" fill="#6b2f0c"/>' + [0, 1, 2, 3].map(i => `<rect x="${82 + (i + 1) % 2}" y="${60 + i * 6}" width="28" height="7" rx="3.200" fill="#6e3a16"/><rect x="${83 + (i + 1) % 2}" y="${61 + i * 6}" width="26" height="5" rx="2.400" fill="#d08a44"/><rect x="${83 + (i + 1) % 2}" y="${63 + i * 6}" width="26" height="2.200" fill="#f0c27c"/>`).join('') + '<path d="M82 62q0-4 5-4h19q5 0 5 4v2q-2 4-4 0t-4 5-4-4-4 1-4-2-4 2-5-2z" fill="#6b2f0c"/><rect x="91" y="54" width="11" height="6" rx="1.500" fill="#ffdf5e"/><g transform="translate(43 42) rotate(-12) scale(31)"><g transform="translate(.3 -.24) rotate(-62)">' + ZOG.svg(EAR) + '</g>' + ZOG.svg(PUP) + '<g transform="translate(.2 -.22) rotate(-44)">' + ZOG.svg(EAR) + '</g></g>',
  keys: 'Space flaps.',
  rules: ['Tap the sky or the <b>Fly</b> button to flap your ears. Every tap gives you a hop, and in between you fall.', 'Fly through the gaps between the stacks. Touch a stack or the ground and that\'s it. The top of the sky is safe.', 'In the harder levels some stacks slide up and down.', '<b>Kettles</b> blow steam that carries you up, without a single flap.', 'In the levels with a set number of flaps, let yourself drop as far as you dare before the next one, and let the steam help.', 'Fell? Tap the sky or the button to try the same flight again.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, best: v.endless ? n => n ? `best: ${many(n, 'stack')}` : '' : undefined }])), make, start, won, lost, view, rev: 1,
  clock: (p, s) => p.endless ? String(s.i) : `${s.i}/${p.L.length}`, extra: (p, s) => p.endless ? `You got past ${many(s.i, 'stack')}.` : p.most ? `Breakfast! ${s.n < p.most ? `And ${many(p.most - s.n, 'flap')} to spare.` : 'With your very last flap!'}` : `Breakfast! ${many(p.L.length, 'stack')} in ${many(s.n, 'flap')}.`,
  status: (p, s) => s.over ? 'Splat! Right into the syrup.' : s.done ? 'Breakfast is served!' : !s.t ? 'Tap to flap.' : p.most ? `${many(Math.max(0, p.most - s.n), 'flap')} left.` : p.endless ? 'Keep flapping!' : `${many(p.L.length - s.i, 'stack')} to go.`
});
ZOG.get('flapjackal').parts = { LV, make, tick, flap, stacks, middle, hits, glide, fewest, start, won, lost, pace, H, FLOOR, ME, WIDE, FLAP, FALL };
}
