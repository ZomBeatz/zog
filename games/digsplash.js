/* Digsplash: dig a way through the sand so the water reaches a stranded fish. */
{
const { int, range, brag, flow, pool, sketch, sprite, dot, layer, stamp, svg, oval, caption, live } = ZOG;
/* rocks and lava = how many of each, tub = size of the spring, slack = how much more digging you get than a careful digger needs. */
const LV = { easy: { rocks: 4, shelves: 0, lava: 0, tub: [10, 5], slack: 2.4 }, medium: { rocks: 4, shelves: 1, lava: 2, tub: [10, 5], slack: 2 }, hard: { rocks: 4, shelves: 2, lava: 4, tub: [9, 5], slack: 1.7 }, expert: { rocks: 3, shelves: 3, lava: 5, tub: [8, 5], slack: 1.45 } };
const W = 24, H = 34, AIR = 0, ROCK = 1, WATER = 2, LAVA = 3, EARTH = 6, DEEP = 5, TW = 6, RIM = H - 7;
const DISC = []; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) DISC.push([x, y]); // a spade is three wide
function land(p) {
  const g = Array(W * H).fill(EARTH), box = ([x, y, w, h], k) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (a >= 0 && b >= 0 && a < W && b < H) g[b * W + a] = k; };
  p.rocks.forEach(q => box(q, ROCK)); p.lava.forEach(q => box(q, LAVA)); box(p.tub, WATER); box([0, 0, W, 1], ROCK); box([0, H - 1, W, 1], ROCK); box([0, 0, 1, H], ROCK); box([W - 1, 0, 1, H], ROCK); box([p.tank - 1, RIM - 1, TW + 2, DEEP + 2], ROCK); box([p.tank, RIM - 1, TW, DEEP + 1], AIR); return g;
}
/** Dig one spadeful. Says how much sand came out. */
function dig(g, x, y, most = 99) { let n = 0; for (const [a, b] of DISC) { const X = Math.floor(x) + a, Y = Math.floor(y) + b, i = Y * W + X; if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && g[i] === EARTH && n < most) { g[i] = AIR; n++; } } return n; }
const tank = (p, g, k) => { let n = 0; for (let y = RIM; y < RIM + DEEP; y++) for (let x = p.tank; x < p.tank + TW; x++) if (g[y * W + x] === k) n++; return n; };
const start = p => ({ g: land(p), t: 0, dig: p.dig, calm: 0, in: 0, end: '' });
function tick(p, s) {
  const busy = flow(s.g, W, H, s.t++); s.calm = busy ? 0 : s.calm + 1; s.in = tank(p, s.g, WATER); if (s.end) return;
  if (tank(p, s.g, LAVA)) s.end = 'Lava in the tank! The fish jumped clear just in time.'; else if (s.in < p.need && s.g.reduce((n, k) => n + (k === WATER), 0) < p.need) s.end = 'Too much water got away. There isn\'t enough left for the fish.'; else if (s.dig <= 0 && s.calm > 70 && s.in < p.need) s.end = 'Your spade is worn out and the water is stuck.';
}
const won = (p, s) => !s.end && s.in >= p.need;
/** A careful digger: the cheapest way down that keeps clear of rocks and lava. */
function route(p, g) {
  const free = (x, y) => DISC.every(([a, b]) => g[(y + b) * W + x + a] !== ROCK) && ![-2, -1, 0, 1, 2].some(b => [-2, -1, 0, 1, 2].some(a => g[(y + b) * W + x + a] === LAVA));
  const cost = Array(W * H).fill(1e9), from = Array(W * H).fill(-1), Q = [[], []], [tx, ty, tw, th] = p.tub; let k = 0; for (let x = tx + 1; x < tx + tw - 1; x++) { const i = (ty + th) * W + x; if (free(x, ty + th)) { cost[i] = 0; Q[0].push(i); } }
  for (; k < 400; k++) { const L = Q[k] || []; for (const i of L) { if (cost[i] < k) continue; const x = i % W, y = (i - x) / W; if (y === RIM - 2 && x > p.tank && x < p.tank + TW - 1) { const way = []; for (let j = i; j >= 0; j = from[j]) way.unshift([j % W, Math.floor(j / W)]); return way; }
    for (const [a, b, c] of [[0, 1, 2], [-1, 1, 3], [1, 1, 3], [-1, 0, 2], [1, 0, 2]]) { const X = x + a, Y = y + b, j = Y * W + X; if (X < 2 || X > W - 3 || Y > RIM - 2 || !free(X, Y) || cost[j] <= k + c) continue; cost[j] = k + c; from[j] = i; (Q[k + c] = Q[k + c] || []).push(j); } } }
  return null;
}
function make(r, level) {
  const L = LV[level], [bw, bh] = L.tub, p = { tub: [2 + int(r, W - bw - 3), 3, bw, bh], tank: 3 + int(r, W - TW - 5), rocks: [], lava: [], need: 22, dig: 999 }, mid = p.tub[0] + bw / 2; if (Math.abs(mid - p.tank - TW / 2) < (level === 'easy' ? 3 : 5) && r() < .8) return null;
  const clash = ([x, y, w, h], pad) => [...p.rocks, ...p.lava].some(([a, b, c, d]) => x < a + c + pad && a < x + w + pad && y < b + d + pad && b < y + h + pad);
  for (let k = 0, left = r() < .5; k < L.shelves; k++, left = !left) { const w = 11 + int(r, 5); p.rocks.push([left ? 1 : W - 1 - w, 11 + Math.floor(k * 12 / L.shelves) + int(r, 2), w, 1]); } // long shelves, so the tunnel has to wind
  for (let n = 0, t = 0; n < L.rocks && t < 80; t++) { const w = 4 + int(r, 6), q = r() < .75 ? [1 + int(r, W - w - 1), 10 + int(r, RIM - 14), w, 1 + int(r, 2)] : [2 + int(r, W - 5), 10 + int(r, RIM - 17), 2, 4 + int(r, 3)]; if (!clash(q, 0)) { p.rocks.push(q); n++; } }
  const way = route(p, land(p)); if (!way) return null; const gap = level === 'expert' ? 3 : 4, far = way.reduce((m, [x]) => Math.max(m, x), 0) - way.reduce((m, [x]) => Math.min(m, x), 99); if (way.length < 18 + L.shelves * 3 || far < 4) return null;
  for (let n = 0, t = 0; n < L.lava && t < 200; t++) { // lava goes beside the tunnel, never in it
    const q = [2 + int(r, W - 7), 10 + int(r, RIM - 14), 3 + int(r, 2), 2], [a, b, c, d] = q; if (!clash(q, 1) && way.every(([x, y]) => x <= a - gap || x >= a + c - 1 + gap || y <= b - gap || y >= b + d - 1 + gap)) { p.lava.push(q); n++; }
  }
  if (p.lava.length < L.lava - 1) return null; const s = start(p);
  let used = 0; for (const [x, y] of way) used += dig(s.g, x, y); used += dig(s.g, way[0][0], way[0][1] - 1); for (let n = 0; n < 900 && !won(p, s) && !s.end; n++) tick(p, s); if (!won(p, s)) return null;
  p.dig = Math.round(used * L.slack); p.way = way.map(q => q[0]); return p;
}

/* ---------- Looks ---------- */
const FISH = happy => [['#ff8a2a', 'M-1.1 0Q-.4-1 .7-.65 1.5-.3 1.6 0 1.5.3.7.65-.4 1-1.1 0z'], ['#f2661a', 'M-1 0L-1.9-.75Q-1.6 0-1.9.75zM.1-.72Q.2-1.2.8-1 .7-.8.6-.66z'], ['#ffd0a0', 'M.2-.7Q.55 0 .2.7L-.05.72Q.25 0-.05-.72z'], ['#fff', oval(1, -.18, .24)], ['#1d2440', oval(1.06, -.16, .12) + (happy ? 'M1.05.22Q1.3.42 1.48.14L1.42.1Q1.28.3 1.08.17z' : 'M1.08.36Q1.25.12 1.45.3L1.4.36Q1.25.22 1.13.4z')]];

ZOG.add({
  id: 'digsplash', name: 'Digsplash', kind: 'Dig for the fish', arcade: true, noTime: true, unit: 'beach',
  goal: 'The fish is stuck in a dry tank, and in the ad nobody ever digs the obvious tunnel. Dig through the sand and lead the water down to it.',
  theme: { bg: '#ffd98a', rise: '#f7c25a', line: '#cf9130', text: '#3b2408', dim: '#6d4a18', hot: '#0b6f9e', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#e5b565"/><path d="M10 0H64V22H10z" fill="#3aa0e0"/><path d="M36 20Q38 40 62 42T80 62V90" fill="none" stroke="#3aa0e0" stroke-width="13"/><path d="M2 52H48V62H2zM92 18H118V28H92z" fill="#8a7a6a"/><path d="M96 40h18v10H96z" fill="#ff6a2b"/><path d="M52 60H58V84H104V60H110V90H52z" fill="#8a7a6a"/><path d="M58 70H104V84H58z" fill="#3aa0e0"/><g transform="translate(80 74) scale(9)">${svg(FISH(true))}</g>`,
  rules: ['Drag to dig through the sand. Water runs downhill through your tunnel.', 'Get enough water into the tank to pass the white line.', 'You can\'t dig rock.', 'Don\'t dig into <b>lava</b>. It boils your water away, and it must never reach the tank.', 'Your spade wears out. The bar at the top shows how much digging is left.', 'Water only runs down or along, never up. Tunnels that slope down work best.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: { easy: 'Rocks, no lava, and a big spade', medium: 'Lava and a long shelf', hard: 'Lava, two shelves, and a smaller spade', expert: 'Lava, three shelves, and no digging to waste' }[k] }])),
  make, start, won, rate: (p, s, lv) => { const most = 1 - Math.min(.94, 1.15 / LV[lv].slack), k = s.dig / p.dig; return [k >= most ? 3 : k * 2 >= most ? 2 : 1, `Keep ${Math.round(most * 100)}% of your spade for all three stars.`]; },
  extra: (p, s) => `${Math.round(s.dig / p.dig * 100)}% of your spade left. ${brag(p)}`, lost: (p, s) => !won(p, s) && s.end, clock: (p, s) => `${Math.min(100, Math.floor(s.in / p.need * 100))}%`,
  keys: 'The arrow keys move the spade, and it digs as it goes. Hold Space to lift it over the sand.',
  status(p, s, G) { if (G && G.about) return G.about; return s.dig <= 0 ? 'No digging left. Cross your fingers!' : s.t ? `Spade ${Math.ceil(s.dig / p.dig * 100)}% left. ${s.in ? s.in < p.need ? 'Keep it coming!' : 'Made it!' : 'Lead the water down to the tank.'}` : 'Drag through the sand to dig a tunnel from the water to the fish.'; },
  view(G) {
    const { p } = G, seed = p.tank * 31 + p.dig; let last = null, dir = null, lifted = false, sx = p.tub[0] + p.tub[2] / 2, sy = p.tub[1] + p.tub[3] + 1.5, shown = false, plan = null, wet = null, said = -1, clock = 0, bob = 0, fresh = 0, seen = null;
    const grains = range(150).map(i => [(i * 37 + seed) % (W * 10) / 10, (i * 91 + seed * 3) % (H * 10) / 10, i % 3]);
    let hole = null, dug = ''; const sand = layer(W, H, c => { c.fillStyle = '#e5b565'; c.fillRect(0, 0, W, H); for (const [x, y, k] of grains) { c.fillStyle = ['#d49f4c', '#f2cb84', '#c98f3c'][k]; c.fillRect(x, y, .28, .28); } });
    const ground = layer(W, H, c => { sand(c); c.fillStyle = '#96652d'; c.fill(hole); c.strokeStyle = '#754a1c'; c.lineWidth = .34; c.stroke(hole); }); // only changes while you dig
    const stone = c => p.rocks.forEach(([x, y, w, h]) => sprite(c, `rock${w}x${h}`, [0, 0, w, h], x, y, 1, c => { c.fillStyle = '#75675a'; c.beginPath(); c.roundRect(0, 0, w, h, .45); c.fill(); c.fillStyle = '#96877a'; c.beginPath(); c.roundRect(0, 0, w, h - .3, .45); c.fill(); }));
    const paint = sketch(G, W, H, c => {
      const g = G.s.g, now = fresh + '|' + G.s.dig; if (now !== dug) { dug = now; hole = pool(W, H, i => g[i] !== EARTH && g[i] !== ROCK, .44); }
      ground(c, dug);
      const fluid = (k, col, rim) => { const q = pool(W, H, i => g[i] === k, .34); c.fillStyle = col; c.fill(q); for (const [x, y] of q.drops) dot(c, col, x, y, .62); c.strokeStyle = rim; c.lineWidth = .2; c.stroke(q); }; c.save(); c.clip(hole); fluid(WATER, '#3aa0e0', '#7cc6f2'); fluid(LAVA, '#ff5a1f', '#ff9a45'); c.restore(); c.fillStyle = 'rgba(255,214,120,.85)'; c.beginPath(); for (let i = 0; i < g.length; i++) if (g[i] === LAVA && (i * 7 + Math.floor(bob * 3)) % 5 === 0) { const x = i % W + .5, y = (i - i % W) / W + .45; c.moveTo(x + .22, y); c.arc(x, y, .22, 0, 7); } c.fill();
      stone(c);
      const x = p.tank, up = RIM + DEEP - G.s.in / TW, happy = G.s.in > 5; c.fillStyle = '#6b8ea3'; c.fillRect(x - 1, RIM - 1, .7, DEEP + 2); c.fillRect(x + TW + .3, RIM - 1, .7, DEEP + 2); c.fillRect(x - 1, RIM + DEEP, TW + 2, 1); c.fillStyle = '#fff'; const line = RIM + DEEP - p.need / TW; for (let q = 0; q < 6; q++) c.fillRect(x + q + .2, line - .08, .6, .16);
      stamp(c, FISH(happy), x + TW / 2 + (happy ? Math.sin(bob * 2) * .6 : 0), happy ? Math.max(RIM + 1, up + 1.1) : RIM + DEEP - .75, 1.05, false, happy ? 0 : .12 + Math.sin(bob * 11) * .1);
      const f = Math.max(0, G.s.dig / p.dig); c.fillStyle = '#5b3a17'; c.beginPath(); c.roundRect(1, .45, W - 2, 1.1, .55); c.fill(); if (f > 0) { c.fillStyle = f < .2 ? '#e8453c' : '#ffe27a'; c.beginPath(); c.roundRect(1.15, .6, Math.max(.8, (W - 2.3) * f), .8, .4); c.fill(); }
      if (plan) { c.fillStyle = 'rgba(58,160,224,.4)'; if (wet) { c.beginPath(); for (const i of wet) if (g[i] === EARTH || g[i] === AIR) c.rect(i % W, (i - i % W) / W, 1.02, 1.02); c.fill(); } c.strokeStyle = 'rgba(59,36,8,.75)'; c.lineWidth = .3; c.setLineDash([.7, .5]); c.stroke(pool(W, H, i => plan.has(i), .34)); c.setLineDash([]); }
      if (shown && !G.won) { c.save(); c.translate(sx, sy - (lifted ? .8 : 0)); if (lifted) { c.fillStyle = 'rgba(59,36,8,.25)'; c.beginPath(); c.ellipse(0, 1.3, 1.4, .4, 0, 0, 7); c.fill(); } sprite(c, 'digspade', [-1.6, -4.4, 3.2, 6.2], 0, 0, 1, c => { for (const [w, col] of [[.9, '#3b2408'], [.45, '#b9773a']]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -.8); c.lineTo(0, -3.4); c.moveTo(-.7, -3.5); c.lineTo(.7, -3.5); c.stroke(); } c.fillStyle = '#3b2408'; c.beginPath(); c.moveTo(-1.45, -1.1); c.lineTo(1.45, -1.1); c.quadraticCurveTo(1.45, .9, 0, 1.6); c.quadraticCurveTo(-1.45, .9, -1.45, -1.1); c.fill(); c.fillStyle = '#dfe8ee'; c.beginPath(); c.moveTo(-1.15, -.85); c.lineTo(1.15, -.85); c.quadraticCurveTo(1.15, .7, 0, 1.25); c.quadraticCurveTo(-1.15, .7, -1.15, -.85); c.fill(); }); c.restore(); }
      if (!G.won && !run.going && !G.s.t && !plan) { c.fillStyle = 'rgba(59,36,8,.82)'; c.fillRect(0, 13, W, 4.4); caption(c, 'Drag to dig', W / 2, 15.2, 2.2, '#fff', null); }
    });
    function step(dt) {
      clock += dt; bob += dt; const s = G.s; if (dir) { const v = lifted ? 17 : 12, m = Math.hypot(...dir), n = Math.max(1, Math.ceil(v * dt * 1.5)); for (let q = 0; q < n; q++) { sx = Math.max(1.5, Math.min(W - 1.5, sx + dir[0] / m * v * dt / n)); sy = Math.max(1.5, Math.min(H - 1.5, sy + dir[1] / m * v * dt / n)); if (!lifted) spade(sx, sy); } } while (clock > 1 / 60) { clock -= 1 / 60; tick(p, s); if (won(p, s) || s.end) return G.check(); } const f = Math.floor(s.in / 2) * 1000 + Math.ceil(s.dig / p.dig * 100) + (s.t > 0) / 2; if (f !== said) { said = f; G.live(); } paint();
    }
    const run = live(G, step, () => paint());
    /** On Easy: draw the tunnel first and see where the water would go, before any sand moves. */
    const foresee = () => { const g = G.s.g.slice(); for (const i of plan) g[i] = AIR; const s = { ...G.s, g, dig: Math.max(0, G.s.dig - plan.size), calm: 0, end: '' }; wet = new Set(); for (let n = 0; n < 700 && !won(p, s) && !s.end && s.calm < 40; n++) { tick(p, s); if (n % 3 === 0) g.forEach((k, i) => { if (k === WATER) wet.add(i); }); } const left = Math.round((G.s.dig - plan.size) / p.dig * 100); G.about = !plan.size ? 'Draw your tunnel. Nothing gets dug yet.' : won(p, s) ? `The water would reach the fish, with ${left}% of your spade left. Dig it!` : `The blue shows how far the water would get. ${left}% of your spade would be left.`; };
    const board = () => { if (G.lv !== 'easy') return; G.pad.innerHTML = G.won || G.s.dig <= 0 ? '' : `<div class="helpers">${plan ? '<button class="key">Dig it</button><button class="key">Rub it out</button>' : '<button class="key">Plan it first</button>'}</div>`; const [a, b] = G.pad.querySelectorAll('button'); if (a) a.onclick = () => { if (!plan) { plan = new Set(); foresee(); } else { const L = [...plan]; plan = wet = null; G.about = ''; run.begin(); run.going = true; for (const i of L) if (G.s.dig > 0 && G.s.g[i] === EARTH) { G.s.g[i] = AIR; G.s.dig--; } G.s.calm = 0; } board(); G.live(); paint(); }; if (b) b.onclick = () => { plan = wet = null; G.about = ''; board(); G.live(); paint(); }; };
    const spade = (x, y) => { const s = G.s; if (plan) { const n = plan.size; for (const [a, b] of DISC) { const X = Math.floor(x) + a, Y = Math.floor(y) + b, i = Y * W + X; if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && s.g[i] === EARTH && plan.size < s.dig) plan.add(i); } if (plan.size > n) { foresee(); G.live(); } return; } if (s.dig <= 0) return; s.dig -= dig(s.g, x, y, s.dig); s.calm = 0; };
    return {
      w: W, h: H, step, draw() { if (G.s !== seen) { seen = G.s; fresh++; plan = wet = null; G.about = ''; board(); } if (G.won) G.pad.innerHTML = ''; paint(); }, // a new game means fresh sand
      steer(x, y) { dir = x || y ? [x, y] : null; if (dir) { shown = true; run.begin(); run.going = true; } }, key(k) { if (k !== ' ' || !shown) return false; lifted = true; return true; }, up(k) { if (k === ' ') lifted = false; },
      drag(x, y, x0, y0, first) { shown = false; run.begin(); run.going = true; if (first) last = [x0, y0]; if (!last) last = [x, y]; const [a, b] = last, n = Math.max(1, Math.ceil(Math.max(Math.abs(x - a), Math.abs(y - b)) * 1.5)); for (let q = 1; q <= n; q++) spade(a + (x - a) * q / n, b + (y - b) * q / n); last = [x, y]; return true; },
      drop() { last = null; }, tap(x, y) { run.begin(); spade(x, y); }
    };
  }
});
ZOG.get('digsplash').parts = { land, route, dig, tick, won, start, W, H };
}
