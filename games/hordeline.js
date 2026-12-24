/* Hordeline: link your crypts to others and march zombie hordes across to capture them all. */
{
const { rng, int, pick, shuffle, range } = ZOG;
const W = 10, H = 13.4, CAP = 60;
const LV = {
  easy:   { rivals: 1, crypts: [5, 6], walls: 0, think: 3.4, vigor: .55, wild: 9, mine: 12, theirs: 8, bot: 2.6, kinds: false },
  medium: { rivals: 1, crypts: [7, 8], walls: 1, think: 2.0, vigor: .78, wild: 5, mine: 10, theirs: 10, bot: 1.6, kinds: true },
  hard:   { rivals: 2, crypts: [8, 10], walls: 1, think: 1.5, vigor: .96, wild: 3, mine: 10, theirs: 10, bot: 1.1, kinds: true },
  expert: { rivals: 3, crypts: [10, 12], walls: 2, think: 1.0, vigor: 1.06, wild: 1, mine: 10, theirs: 12, bot: .7, kinds: true }
};
// Crypt kinds: 0 plain, 1 bone church (raises zombies faster), 2 fort (each attacker counts half).
const RATE = [.95, 1.55, .95], PACE = 1.9;
const COL = ['#e6dcc8', '#7ed957', '#c06bff', '#4fb4ff', '#ff6a5e'], WHO = ['No one', 'You', 'Purple', 'Blue', 'Red'];
const slots = n => n >= 30 ? 3 : n >= 10 ? 2 : 1;

const near = (px, py, a, b, c, d) => { const q = Math.max(0, Math.min(1, ((px - a) * (c - a) + (py - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(px - a - q * (c - a), py - b - q * (d - b)); };
const cross = (a, b, c, d, e, f, g, h) => { const s = (x1, y1, x2, y2, x3, y3) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1); return s(a, b, c, d, e, f) * s(a, b, c, d, g, h) < 0 && s(e, f, g, h, a, b) * s(e, f, g, h, c, d) < 0; };
const tables = new WeakMap();
/** Distances and open paths between every pair of crypts, worked out once per battle. */
function table(p) {
  let t = tables.get(p); if (t) return t; const N = range(p.at.length);
  t = { far: N.map(i => N.map(j => Math.hypot(p.at[i][0] - p.at[j][0], p.at[i][1] - p.at[j][1]))), clear: N.map(i => N.map(j => open(p, i, j))) }; tables.set(p, t); return t;
}
/** Can a horde march straight from i to j? */
const clear = (p, i, j) => table(p).clear[i][j], far = (p, i, j) => table(p).far[i][j];
const open = (p, i, j) => { const [a, b] = p.at[i], [c, d] = p.at[j]; return i !== j && p.at.every(([x, y], k) => k === i || k === j || near(x, y, a, b, c, d) > .8) && p.walls.every(w => !cross(a, b, c, d, ...w)); };

/* State: o = owner and n = zombies of each crypt, up = how far along the next zombie is, l = links [from, to],
   z = marching zombies [from, to, owner, distance walked, lane, crypts passed through], th = when each rival thinks next, k = random counter. */
function link(p, s, i, j) {
  if (s.l.some(e => e[0] === i && e[1] === j) || !clear(p, i, j) || s.l.filter(e => e[0] === i).length >= slots(s.n[i])) return false;
  if (s.o[i] === s.o[j]) s.l = s.l.filter(e => !(e[0] === j && e[1] === i)); // no sending back and forth
  s.l.push([i, j]); return true;
}
const unlink = (s, i, j) => { s.l = s.l.filter(e => !(e[0] === i && e[1] === j)); };
/** One decision for a side: help a crypt under attack, or gang up on the easiest target. */
function decide(p, s, who, wild) {
  const r = rng(p.seed + s.k++ * 7919), N = s.o.length, coming = range(N).map(() => 0), aid = range(N).map(() => 0);
  s.l.forEach(([i, j]) => { if (s.o[i] === who) aid[j]++; else if (s.o[j] === who) coming[j]++; });
  const front = i => range(N).some(j => s.o[j] !== who && clear(p, i, j)); // can reach something to attack
  for (const [i, j] of s.l.slice()) if (s.o[i] === who && s.o[j] === who && !coming[j] && (front(i) || !front(j)) && (s.n[j] > 34 || r() < .3)) unlink(s, i, j);
  let best = -1e9, go = null;
  for (let i = 0; i < N; i++) if (s.o[i] === who) for (let j = 0; j < N; j++) {
    if (i === j || !clear(p, i, j) || s.l.some(e => e[0] === i && e[1] === j)) continue;
    const mine = s.o[j] === who, relay = mine && !coming[j] && !front(i) && front(j); if (mine && !relay && (!coming[j] || coming[i])) continue;
    const v = (mine ? 8 + coming[j] * 5 - s.n[j] * .5 : 26 - s.n[j] * (p.kind[j] === 2 ? 1.6 : .8) + aid[j] * 5 + (s.o[j] ? 5 : 0) + (p.kind[j] === 1 ? 4 : 0)) - far(p, i, j) * 1.5 + r() * wild;
    if (s.l.filter(e => e[0] === i).length >= slots(s.n[i])) { // full: swap a weaker attack for a much better one
      const old = s.l.find(e => e[0] === i && s.o[e[1]] !== who); if (!old || !mine || v < 12) continue; if (v > best) { best = v; go = [i, j, old]; } continue;
    }
    if (v > best) { best = v; go = [i, j]; }
  }
  if (go) { if (go[2]) unlink(s, ...go[2]); link(p, s, go[0], go[1]); }
}
const lane = s => (s.c = ((s.c || 0) + 1) % 3);
function tick(p, s, dt) {
  s.t += dt; const hits = [];
  s.th.forEach((t, r) => { if (t <= s.t) { s.th[r] = s.t + p.think * (.8 + (s.k % 5) * .1); if (s.o.includes(r + 2)) decide(p, s, r + 2, p.wild); } });
  s.o.forEach((o, i) => {
    if (!o) return; s.up[i] += dt * RATE[p.kind[i]] * (.85 + s.n[i] / 75) * (o > 1 ? p.vigor : 1); // fuller crypts raise zombies faster
    if (s.up[i] < 1) return; s.up[i] -= 1;
    const out = s.l.filter(e => e[0] === i); if (out.length) out.forEach(e => s.z.push([i, e[1], o, .5, lane(s), 0])); else s.n[i] = Math.min(CAP, s.n[i] + 1);
  });
  for (const z of s.z) z[3] += dt * PACE;
  // Hordes that meet head-on knock each other out.
  const dead = new Set(), roads = new Map();
  for (const z of s.z) { const k = z[0] * 64 + z[1]; if (roads.has(k)) roads.get(k).push(z); else roads.set(k, [z]); }
  for (const [k, A] of roads) {
    const i = k >> 6, j = k & 63, B = i < j && roads.get(j * 64 + i); if (!B) continue;
    A.sort((a, b) => b[3] - a[3]); B.sort((a, b) => b[3] - a[3]); const L = far(p, i, j);
    for (let x = 0, y = 0; x < A.length && y < B.length && A[x][3] + B[y][3] >= L;) { if (A[x][2] === B[y][2]) { if (A[x][3] > B[y][3]) x++; else y++; continue; } dead.add(A[x]); dead.add(B[y]); hits.push(['clash', i, j, A[x][3]]); x++; y++; }
  }
  const more = [];
  s.z = s.z.filter(z => {
    if (dead.has(z)) return false; const j = z[1]; if (z[3] < far(p, z[0], j) - .45) return true;
    if (s.o[j] === z[2]) {
      const on = s.n[j] >= CAP ? s.l.filter(e => e[0] === j) : [];
      if (!on.length) s.n[j] = Math.min(CAP, s.n[j] + 1);
      else if ((z[5] || 0) < 8) more.push([j, on[(s.turn = (s.turn || 0) + 1) % on.length][1], z[2], .5, lane(s), (z[5] || 0) + 1]); // full: march straight on through
    }
    else { s.n[j] -= p.kind[j] === 2 ? .5 : 1; if (s.n[j] < 0) { s.o[j] = z[2]; s.n[j] = 1; s.up[j] = 0; s.l = s.l.filter(e => e[0] !== j); hits.push(['take', j, z[2]]); } else hits.push(['hit', j]); }
    return false;
  });
  s.z.push(...more);
  s.l = s.l.filter(([i], k) => s.l.slice(0, k).filter(e => e[0] === i).length < slots(s.n[i])); // a shrinking crypt drops its extra links
  return hits;
}
const has = (s, who) => s.o.includes(who) || s.z.some(z => z[2] === who), beaten = s => s.o.every(o => o < 2) && s.z.every(z => z[2] < 2);
const start = p => ({ t: 0, k: 0, o: p.own.slice(), n: p.n.slice(), up: p.own.map(() => 0), l: [], z: [], th: range(p.rivals).map(i => 2.5 + i * .4) });

async function make(r, level, breathe) {
  const L = LV[level], N = L.crypts[0] + int(r, L.crypts[1] - L.crypts[0] + 1), at = [];
  const homes = [[W / 2 + r() * 4 - 2, H - 1.5], [W / 2 + r() * 4 - 2, 1.3], [1.2, 3 + r() * 4], [W - 1.2, 3 + r() * 4]].slice(0, L.rivals + 1); at.push(...homes);
  for (let t = 0; t < 400 && at.length < N; t++) { const q = [1.1 + r() * (W - 2.2), 1.2 + r() * (H - 2.6)]; if (at.every(a => Math.hypot(a[0] - q[0], a[1] - q[1]) > 2.3)) at.push(q); }
  if (at.length < N) return null;
  const p = { at: at.map(q => q.map(v => +v.toFixed(2))), rivals: L.rivals, think: L.think, vigor: L.vigor, wild: L.wild, seed: int(r, 1e9), walls: [], kind: at.map((_, i) => L.kinds && i > L.rivals && r() < .35 ? 1 + int(r, 2) : 0),
    own: at.map((_, i) => i <= L.rivals ? i + 1 : 0), n: at.map((_, i) => i === 0 ? L.mine : i <= L.rivals ? L.theirs : 4 + int(r, 12)) };
  for (let t = 0; t < 80 && p.walls.length < L.walls; t++) { const x = 2 + r() * (W - 4), y = 3 + r() * (H - 6), a = r() * 3.14, w = [x - Math.cos(a) * 1.2, y - Math.sin(a) * 1.2, x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2].map(v => +v.toFixed(2)); if (p.at.every(q => near(...q, ...w) > .95)) p.walls.push(w); }
  if (p.walls.length < L.walls || range(N).some(i => range(N).filter(j => clear(p, i, j)).length < 2)) return null;
  // Play it through: a steady stand-in player has to be able to win this one, but not instantly.
  const s = start(p); let next = 1; while (s.t < 170 && has(s, 1) && !beaten(s)) { if (s.t >= next) { next = s.t + L.bot; decide(p, s, 1, 2); } tick(p, s, 1 / 20); if (s.z.length > 400) return null; if (Math.round(s.t * 20) % 60 === 0) await breathe(); }
  return beaten(s) && s.t > 22 ? Object.assign(p, { par: Math.round(s.t) }) : null;
}

const cryptArt = (kind, col) => [
  ['rgba(42,13,20,.3)', 'M-.8.5a.8.22 0 1 0 1.6 0a.8.22 0 1 0-1.6 0z'],
  ...(kind === 1 ? [['#8d8799', 'M-.2-1.35H.2V-.6H-.2z'], [col, 'M-.32-1.3L0-1.85.32-1.3z']] : []),
  ['#8d8799', 'M-.68-.42H.68V.52H-.68z'], ['#a8a2b3', 'M-.68-.42H-.44V.52H-.68zM.44-.42H.68V.52H.44z'],
  ...(kind === 2 ? [[col, 'M-.8-.36V-1h.32v.2h.32V-1h.32v.2h.32V-1h.32v.64z']] : [[col, 'M-.86-.36L0-1.02.86-.36z']]), ['#6f697d', 'M-.78.46H.78V.6H-.78z']
];
const zed = col => [['rgba(42,13,20,.28)', 'M-.16.02a.16.05 0 1 0 .32 0a.16.05 0 1 0-.32 0z'], ['#3b3347', 'M-.1-.2H.1V0H.03V-.09H-.03V0H-.1z'], [col, 'M-.12-.34H.12V-.16H-.12zM.1-.33H.27V-.26H.1z'], [col, 'M-.12-.46a.12.12 0 1 0 .24 0a.12.12 0 1 0-.24 0z'], ['#2a0d14', 'M0-.48a.025.025 0 1 0 .05 0a.025.025 0 1 0-.05 0zM.07-.48a.02.02 0 1 0 .04 0a.02.02 0 1 0-.04 0z']];
const svg = a => a.map(e => `<path d="${e[1]}" fill="${e[0]}"/>`).join('');

ZOG.add({
  id: 'hordeline', name: 'Hordeline', kind: 'Zombie tower battle', arcade: true, unit: 'battle', rev: 1,
  goal: 'Drag from your crypt to another to send a horde. Capture every rival crypt. Swipe across a line to call the horde off.',
  theme: { bg: '#5c1f2c', rise: '#7a2e3c', line: '#9c4a55', text: '#fff0e2', dim: '#ecc0b2', hot: '#ffcf4a', ink: '#2a0d14' },
  art: `<rect width="120" height="90" fill="#d79a62"/><path d="M0 62Q40 50 70 62T120 58V90H0z" fill="#c78750"/><path d="M34 60L88 36" stroke="#7ed957" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/><g transform="translate(24 62) scale(22)">${svg(cryptArt(0, COL[1]))}</g><g transform="translate(97 38) scale(20)">${svg(cryptArt(2, COL[2]))}</g><g transform="translate(48 63) scale(26)">${svg(zed(COL[1]))}</g><g transform="translate(60 57) scale(26)">${svg(zed(COL[1]))}</g><g transform="translate(72 51) scale(26)">${svg(zed(COL[1]))}</g>`,
  rules: ["Drag from one of your green crypts to another crypt to link them. Zombies keep marching along the link until you cut it.", "Marching into a crypt that isn't yours lowers its number. Go below zero and it's yours.", "Linking to your own crypt makes it stronger. Once it's full, at 60, everyone who arrives marches straight on along its own links.", "A crypt fills up only while it isn't sending anyone. At 10 it can hold two links, and at 30 it can hold three.", "Swipe across a link to cut it.", "Bone churches, with a steeple, raise zombies faster. Forts, with battlements, take half damage. Hordes can't cross fences."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.rivals} ${v.rivals === 1 ? 'rival' : 'rivals'}, ${{ easy: 'slow to act', medium: 'steady', hard: 'sharp', expert: 'relentless' }[k]}` }])),
  make, start,
  won: (p, s) => beaten(s) && has(s, 1),
  lost: (p, s) => !has(s, 1) && 'Your last crypt has fallen.',
  extra: () => 'Every crypt is yours!',
  clock: (p, s) => { const t = Math.floor(s.t); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; },
  status: (p, s) => s.t ? `You hold ${s.o.filter(o => o === 1).length} of ${s.o.length} crypts. ${s.o.some((o, i) => o === 1 && !s.l.some(e => e[0] === i)) ? 'Drag from a crypt to send a horde.' : 'Swipe across a line to cut it.'}` : 'Drag from your green crypt to another one to send a horde.',
  view(G) {
    const { p, el } = G; const css = 'position:absolute;inset:0;width:100%;height:100%;border-radius:12px'; el.innerHTML = `<canvas style="${css}"></canvas><canvas style="${css}"></canvas>`; // still ground below, everything that moves above
    const cv = el.lastChild, c = cv.getContext('2d'), ground = el.firstChild;
    let k = 0, huts = [], men = []; let going = false, last = 0, said = 0, aim = null, cut = null, puffs = [], bump = p.at.map(() => 0), quit = false;
    const r = rng(p.seed), tufts = range(60).map(() => [r() * W, r() * H, r()]);
    const find = (x, y, R) => { let b = -1, d0 = R; p.at.forEach(([a, e], i) => { const d = Math.hypot(a - x, e - .2 - y); if (d < d0) { d0 = d; b = i; } }); return b; };
    /** Draw the ground, crypts and zombies once for this screen size; after that they're only stamped. */
    function size() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr); if (!w || !h) return false;
      if (cv.width === w && cv.height === h && k) return true;
      cv.width = ground.width = w; cv.height = ground.height = h; k = w / W;
      const stamp = (art, half, up, down, z) => { const a = document.createElement('canvas'); a.width = Math.ceil(half * 2 * k * z); a.height = Math.ceil((up + down) * k * z); const q = a.getContext('2d'); q.scale(k * z, k * z); q.translate(half, up); for (const [col, d] of art) { q.fillStyle = col; q.fill(new Path2D(d)); } return { a, x: -half, y: -up, w: half * 2, h: up + down }; };
      huts = range(3).map(t => COL.map(col => stamp(cryptArt(t, col), .95, 1.95, .8, 1.2))); men = COL.map(col => [stamp(zed(col), .4, .7, .15, 1.15), stamp(zed(col), .4, .7, .15, 1.15)]);
      men.forEach(m => { const a = document.createElement('canvas'); a.width = m[1].a.width; a.height = m[1].a.height; const q = a.getContext('2d'); q.translate(a.width, 0); q.scale(-1, 1); q.drawImage(m[1].a, 0, 0); m[1].a = a; });
      const g = ground.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
      g.fillStyle = '#d79a62'; g.fillRect(0, 0, W, H + 1); tufts.forEach(([x, y, q]) => { g.fillStyle = q < .5 ? '#c78750' : '#e2ab74'; g.beginPath(); g.ellipse(x, y, .25 + q * .5, .08 + q * .12, 0, 0, 7); g.fill(); });
      p.walls.forEach(([a, b, e, d]) => { g.lineCap = 'round'; g.strokeStyle = '#4b3a3f'; g.lineWidth = .1; const n = 6; g.beginPath(); for (let i = 0; i <= n; i++) { const x = a + (e - a) * i / n, y = b + (d - b) * i / n; g.moveTo(x, y + .2); g.lineTo(x, y - .45); } g.moveTo(a, b - .25); g.lineTo(e, d - .25); g.moveTo(a, b + .05); g.lineTo(e, d + .05); g.stroke(); });
      return true;
    }
    function paint() {
      const s = G.s; if (!size()) return;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, 0, 0);
      c.lineCap = 'round';
      s.l.forEach(([i, j]) => {
        const [a, b] = p.at[i], [e, d] = p.at[j], L = far(p, i, j), ux = (e - a) / L, uy = (d - b) / L, both = s.l.some(q => q[0] === j && q[1] === i) ? .13 : 0, x = a + ux * .5 - uy * both, y = b + uy * .5 + ux * both, X = e - ux * .95 - uy * both, Y = d - uy * .95 + ux * both;
        c.strokeStyle = 'rgba(42,13,20,.35)'; c.lineWidth = .34; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.strokeStyle = COL[s.o[i]]; c.lineWidth = .2; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke();
        c.fillStyle = COL[s.o[i]]; c.beginPath(); c.moveTo(X + ux * .3, Y + uy * .3); c.lineTo(X - uy * .26, Y + ux * .26); c.lineTo(X + uy * .26, Y - ux * .26); c.fill();
      });
      if (aim) { const [a, b] = p.at[aim.i], j = aim.j, ok = j >= 0 && clear(p, aim.i, j), X = j >= 0 ? p.at[j][0] : aim.x, Y = j >= 0 ? p.at[j][1] : aim.y; c.setLineDash([.25, .3]); c.strokeStyle = j >= 0 && !ok ? '#c2182f' : '#fff'; c.lineWidth = .16; c.beginPath(); c.moveTo(a, b); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); if (ok) { c.beginPath(); c.ellipse(X, Y + .1, 1, .8, 0, 0, 7); c.stroke(); } }
      const things = p.at.map(([x, y], i) => [y + .5, i, x, y]);
      for (const z of s.z) { const [a, b] = p.at[z[0]], [e, d] = p.at[z[1]], L = far(p, z[0], z[1]), t = z[3] / L, side = ((z[4] || 0) - 1) * .11, x = a + (e - a) * t - (d - b) / L * side, y = b + (d - b) * t + (e - a) / L * side + .1; things.push([y, -1, x, y - Math.abs(Math.sin(z[3] * 7 + (z[4] || 0))) * .06, z[2], e < a]); }
      things.sort((a, b) => a[0] - b[0]).forEach(([, i, x, y, o, left]) => {
        if (i < 0) { const m = men[o][left ? 1 : 0]; c.drawImage(m.a, x + m.x * 1.15, y + m.y * 1.15, m.w * 1.15, m.h * 1.15); }
        else {
          c.save(); c.translate(x, y);
          const z = (1 + Math.min(s.n[i], 60) / 260) * (1 + bump[i] * .05); c.scale(z, z); const m = huts[p.kind[i]][s.o[i]]; c.drawImage(m.a, m.x, m.y, m.w, m.h);
          c.fillStyle = '#2a0d14'; c.beginPath(); c.roundRect ? c.roundRect(-.42, -.3, .84, .62, .14) : c.rect(-.42, -.3, .84, .62); c.fill(); c.fillStyle = COL[s.o[i]]; const full = s.n[i] >= CAP; c.font = `800 ${full ? .36 : .54}px Roboto,system-ui,sans-serif`; c.textAlign = 'center'; c.fillText(full ? 'MAX' : Math.max(0, Math.floor(s.n[i])), 0, full ? .14 : .2);
          if (s.o[i]) { const n = slots(s.n[i]), used = s.l.filter(e => e[0] === i).length; for (let q = 0; q < n; q++) { c.beginPath(); c.arc((q - (n - 1) / 2) * .3, .78, .1, 0, 7); c.fillStyle = q < used ? '#2a0d14' : COL[s.o[i]]; c.fill(); c.strokeStyle = '#2a0d14'; c.lineWidth = .04; c.stroke(); } }
          c.restore();
        }
      });
      puffs.forEach(q => { c.globalAlpha = 1 - q.age / .45; c.fillStyle = q.col; const R = .15 + q.age * q.big; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(q.x + Math.cos(i * 1.05) * R, q.y + Math.sin(i * 1.05) * R, .09, 0, 7); c.fill(); } }); c.globalAlpha = 1;
      if (cut) { c.strokeStyle = '#fff'; c.lineWidth = .1; c.beginPath(); c.moveTo(cut[0], cut[1]); c.lineTo(cut[2], cut[3]); c.stroke(); }
      if (!going && !G.won) { c.fillStyle = 'rgba(42,13,20,.6)'; c.fillRect(0, H / 2 - .75, W, 1.5); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 .6px Roboto,system-ui,sans-serif'; c.fillText(s.t ? 'Paused. Tap to carry on' : 'Tap to start', W / 2, H / 2 + .2); }
    }
    function step(dt) {
      for (const [what, a, b, d] of tick(p, G.s, dt)) {
        if (what === 'take') puffs.push({ x: p.at[a][0], y: p.at[a][1] - .2, col: COL[b], age: 0, big: 3.4 }); else if (what === 'hit') { if (bump[a] < .1) bump[a] = 1; }
        else { const L = far(p, a, b), t = d / L; if (puffs.length < 30) puffs.push({ x: p.at[a][0] + (p.at[b][0] - p.at[a][0]) * t, y: p.at[a][1] + (p.at[b][1] - p.at[a][1]) * t - .2, col: '#fff0e2', age: 0, big: .8 }); }
      }
      G.secs = Math.floor(G.s.t);
      if (beaten(G.s) || !has(G.s, 1)) { going = false; aim = cut = null; G.check(); } else if (G.s.t - said > .4 || G.s.t < said) { said = G.s.t; G.live(); }
    }
    (function loop(now) {
      if (!el.contains(cv)) return; requestAnimationFrame(loop);
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000 || 0)); last = now;
      if (!G.alive()) { going = false; return; } if (G.won && !puffs.length && quit) return;
      if (going && !G.won) step(dt); bump = bump.map(b => Math.max(0, b - dt * 6)); puffs = puffs.filter(q => (q.age += dt) < .45); paint(); quit = G.won;
    })(0);
    return {
      w: W, h: H, draw() { quit = false; }, step(dt) { going = true; step(dt); },
      tap() { going = true; },
      drag(x, y, x0, y0, first) {
        going = true;
        if (first) { const i = find(x0, y0, 1.15); aim = i >= 0 && G.s.o[i] === 1 ? { i, j: -1 } : null; cut = aim ? null : [x0, y0, x, y]; }
        if (aim) { aim.x = x; aim.y = y; const j = find(x, y, 1.15); aim.j = j === aim.i ? -1 : j; } else if (cut) { cut[2] = x; cut[3] = y; }
        return true;
      },
      drop() {
        const s = G.s;
        if (aim && aim.j >= 0 && s.o[aim.i] === 1) { if (s.l.filter(e => e[0] === aim.i).length >= slots(s.n[aim.i]) && clear(p, aim.i, aim.j) && !s.l.some(e => e[0] === aim.i && e[1] === aim.j)) unlink(s, ...s.l.find(e => e[0] === aim.i)); link(p, s, aim.i, aim.j); } // out of links: the oldest one moves
        if (cut) s.l.slice().forEach(([i, j]) => { if (s.o[i] === 1 && cross(...cut, ...p.at[i], ...p.at[j])) unlink(s, i, j); });
        aim = cut = null;
      }
    };
  }
});
ZOG.get('hordeline').parts = { tick, decide, beaten, has, clear, slots, link };
}
