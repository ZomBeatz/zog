/* Dinomerge: hatch dinosaurs, drag matching ones together, and hold the fence against a robot army. */
{
const { int, pick, range, brag, sketch, stamp, svg, oval, caption, live, many } = ZOG;
/* n = waves, load = how much of your firepower the robots need, lanes = most lanes attacked at once, pace = ticks between moves of the player the level is built around, boss = the same as load for the giant. */
const LV = { easy: { n: 6, load: .16, lanes: 1, boss: .24, pace: 240 }, medium: { n: 8, load: .2, lanes: 2, boss: .3, pace: 200 }, hard: { n: 9, load: .26, lanes: 2, boss: .38, pace: 150 }, expert: { n: 10, load: .28, lanes: 3, boss: .4, pace: 130 } };
const LANES = 5, SLOTS = 10, HIT = [0, 1, 2.6, 6.6, 16.5, 41, 102, 255, 640, 1600], EVERY = 480, PRICE = 10, FAR = 100, HEARTS = 3, BEAT = 40, SPEED = { bot: .2, tank: .15, boss: .085 }, WARN = 150;
const start = p => ({ g: p.g.slice(), coins: p.coins, t: 0, i: 0, o: [], shots: [], hp: HEARTS, boss: 0, fx: [], born: 0, top: 2 });
/** How hard a lane's two dinosaurs hit, each second. */
const force = (s, l) => (HIT[s.g[l]] + HIT[s.g[l + LANES]]) * 60 / BEAT;
const hatch = (s, i) => { if (s.g[i] || s.coins < PRICE) return false; s.coins -= PRICE; s.g[i] = 1; s.fx.push({ a: 0, slot: i, pop: true }); return true; };
function shove(s, a, b) { if (a === b || !s.g[a]) return false; if (s.g[a] === s.g[b] && s.g[a] < HIT.length - 1) { s.g[b]++; s.g[a] = 0; s.top = Math.max(s.top, s.g[b]); s.fx.push({ a: 0, slot: b, pop: true, t: 'Level ' + s.g[b] }); } else [s.g[a], s.g[b]] = [s.g[b], s.g[a]]; return true; }
const covers = (o, l) => o.k === 'boss' ? Math.abs(o.l - l) <= 1 : o.l === l;
function tick(p, s) {
  s.t++; if (s.fx.length) s.fx = s.fx.filter(f => ++f.a < 40); while (s.i < p.ev.length && p.ev[s.i].at <= s.t) p.ev[s.i++].o.forEach(o => s.o.push({ ...o, max: o.hp, z: FAR + (o.lag || 0), hurt: 0 }));
  if (s.t % BEAT === 0) for (let i = 0; i < SLOTS; i++) if (s.g[i]) { const l = i % LANES, t = s.o.filter(o => covers(o, l) && o.z <= FAR && o.hp > 0).sort((a, b) => a.z - b.z)[0]; if (t) s.shots.push({ l, z: 0, d: HIT[s.g[i]], v: s.g[i] }); }
  const L = []; for (const b of s.shots) { b.z += 3; const t = s.o.filter(o => covers(o, b.l) && o.hp > 0 && o.z <= b.z + 1.5).sort((a, c) => a.z - c.z)[0]; if (t) { t.hp -= b.d; t.hurt = 5; if (t.hp <= 0) { s.coins += t.pay || 0; s.fx.push({ a: 0, l: t.l, z: t.z, big: t.k, t: t.pay ? '+' + t.pay : '' }); if (t.k === 'boss') s.boss = 2; } } else if (b.z < FAR) L.push(b); } s.shots = L;
  s.o = s.o.filter(o => { if (o.hp <= 0) return false; if (o.hurt) o.hurt--; o.z -= SPEED[o.k]; if (o.z > 0) return true; if (o.k === 'boss') { s.boss = 1; s.hp = 0; } else s.hp--; s.fx.push({ a: 0, l: o.l, z: 0, t: 'Ouch!', bad: true }); return false; });
}
const won = (p, s) => s.boss === 2, lost = (p, s) => s.hp <= 0 && !won(p, s) && (s.boss ? 'The giant robot stomped right through the fence.' : 'Three robots got past the fence.');
/** One sensible action: cover the lane in most danger, then merge, then hatch. */
function coach(s) {
  const need = range(LANES).map(l => { const L = s.o.filter(o => covers(o, l) && o.hp > 0 && o.z < FAR + 30); if (!L.length) return 0; const hp = L.reduce((n, o) => n + o.hp / (o.k === 'boss' ? 2.4 : 1), 0), near = L.reduce((n, o) => Math.min(n, o.z / SPEED[o.k]), 1e9) / 60; return hp / Math.max(.5, near - 1); });
  const lack = range(LANES).map(l => need[l] * 1.15 - force(s, l)), worst = lack.indexOf(Math.max(...lack)), slots = [worst, worst + LANES], weak = s.g[slots[0]] <= s.g[slots[1]] ? slots[0] : slots[1];
  if (lack[worst] > 0) { let from = -1; for (let i = 0; i < SLOTS; i++) if (!slots.includes(i) && s.g[i] >= Math.max(1, s.g[weak]) && lack[i % LANES] + (HIT[s.g[i]] - (s.g[i] === s.g[weak] ? 0 : HIT[s.g[weak]])) * 60 / BEAT < lack[worst] && (from < 0 || s.g[i] > s.g[from])) from = i; if (from >= 0) return shove(s, from, weak); }
  for (let a = 0; a < SLOTS; a++) if (s.g[a]) for (let b = 0; b < SLOTS; b++) if (b !== a && s.g[a] === s.g[b]) { const la = a % LANES; if (lack[la] + (HIT[s.g[a]] * 60 / BEAT) <= 0 || !need[la]) return shove(s, a, b); }
  if (s.coins >= PRICE) { const free = range(SLOTS).filter(i => !s.g[i]); if (free.length) return hatch(s, free.sort((a, b) => lack[b % LANES] - lack[a % LANES])[0]); } return false;
}
function make(r, level) {
  const V = LV[level], p = { ev: [], g: Array(SLOTS).fill(0), coins: 20, last: V.n * EVERY + 100 }; p.g[1] = 1; p.g[3] = 1; const s = start(p);
  for (let k = 0; k <= V.n; k++) {
    const at = 150 + k * EVERY + (k === V.n ? 90 : 0); while (s.t < at - 1) { if (s.t % V.pace === 0) coach(s); tick(p, s); if (s.hp < HEARTS) return null; }
    const D = HIT.length && s.g.reduce((n, v) => n + HIT[v], 0) * 60 / BEAT; if (k === V.n) { p.ev.push({ at, o: [{ k: 'boss', l: 1 + int(r, 3), hp: Math.round(D * FAR / SPEED.boss / 60 * V.boss) }] }); break; }
    const c = 1 + int(r, Math.min(V.lanes, 1 + (k >> 1))), lanes = ZOG.shuffle(r, range(LANES)).slice(0, c), total = D * FAR / SPEED.bot / 60 * V.load * (.75 + Math.min(.25, k * .06)), o = [], pay = Math.round(PRICE * (1.6 + k * .2));
    lanes.forEach((l, q) => { if (k > 1 && r() < .3) o.push({ k: 'tank', l, lag: q * 6, hp: total / c * 1.15 }); else { const m = 1 + int(r, Math.min(3, 1 + k)); for (let e = 0; e < m; e++) o.push({ k: 'bot', l, lag: q * 6 + e * 13, hp: total / c / m }); } }); o.forEach(e => { e.hp = Math.max(1, Math.round(e.hp)); e.pay = Math.max(1, Math.round(pay / o.length)); }); p.ev.push({ at, o });
  }
  for (let n = 0; n < 2500 && !won(p, s) && s.hp > 0; n++) { if (s.t % V.pace === 0) coach(s); tick(p, s); } return won(p, s) && s.hp === HEARTS ? p : null;
}

/* ---------- Looks: dinosaurs sit with their feet at 0 0, about 1.6 tall ---------- */
const SKINS = ['#7ac74f', '#3fae8a', '#3d84e0', '#9a5bd0', '#e0559a', '#e8453c', '#ff8a2a', '#e0b01c', '#47527a'], BELLY = '#fff3cf';
/* Every part is its own entry: shapes drawn in opposite directions cut holes in each other when they share one. */
const dino = v => { const a = SKINS[(v - 1) % SKINS.length], w = '#fff', k = '#1d2440', g = '#ffc62e', back = v % 2 ? '#ffe27a' : '#ffb347'; return [
  ...(v > 1 ? [[back, 'M-.4-.5L-.74-.66-.52-.84-.7-1.08-.4-1.14-.44-1.42-.1-1.4-.1-.5z']] : []), [a, 'M-.25-.08Q-.78 .02-.92-.42-.66-.3-.36-.62z'], [a, 'M-.42 0V-.4H-.08V0z'], [a, 'M.08 0V-.4H.42V0z'],
  ...(v > 4 && v < 7 ? [[w, 'M-.02-1.48L.04-1.9.24-1.5z'], [w, 'M.28-1.48L.5-1.86.5-1.34z']] : []), [a, oval(0, -.62, .48, .48)], [a, oval(.12, -1.2, .46, .38)], [a, 'M.2-1.32H.6Q.84-1.22.8-1.02.72-.88.3-.9z'], [BELLY, oval(.1, -.54, .28, .33)],
  [k, oval(.24, -1.27, .085, .11)], [w, oval(.27, -1.31, .035)], [k, 'M.36-1.04Q.58-.94.76-1.05L.74-1.01Q.58-.88.35-.99z'], [k, oval(.7, -1.18, .03)], ...(v > 2 ? [[w, 'M.44-1L.5-.88.56-.98z'], [w, 'M.6-.98L.65-.88.7-1.01z']] : []),
  ...(v > 6 ? [[g, 'M-.2-1.44L-.27-1.84-.04-1.66.12-1.92.28-1.66.51-1.84.44-1.44z']] : []), ...(v > 7 ? [['#e8453c', oval(.12, -1.56, .07)]] : []), ...(v > 8 ? [['#3d84e0', oval(-.08, -1.54, .05)], ['#3d84e0', oval(.32, -1.54, .05)]] : [])]; };
const DINOS = range(HIT.length).map(v => dino(Math.max(1, v)));
const ROBOT = [['#4b5568', 'M-.4 0H-.1V-.25H-.4zM.1 0H.4V-.25H.1zM-.03-1.55H.03V-1.75H-.03z'], ['#e8453c', oval(0, -1.8, .08)], ['#9aa7bd', 'M-.5-.22H.5V-.85H-.5zM-.72-.75H-.54V-.35H-.72zM.54-.75H.72V-.35H.54z'], ['#c3cddd', 'M-.42-.9H.42V-1.55H-.42z'], ['#1d2440', 'M-.34-1.42H.34V-1.12H-.34z'], ['#ff5b4a', oval(-.16, -1.27, .09) + oval(.16, -1.27, .09)], ['#1d2440', 'M-.2-1.04H.2V-.98H-.2zM-.25-.68H.25V-.42H-.25z']];
const TANK = [['#3b4560', 'M-.8 0Q-.95-.2-.8-.4H.8Q.95-.2.8 0z'], ['#7d6a9c', 'M-.7-.38H.7V-1.05H-.7z'], ['#a18fc2', 'M-.5-1.02H.5V-1.6H-.5z'], ['#1d2440', 'M-.38-1.45H.38V-1.18H-.38zM-.08-.95H.08V-.5H-.08z'], ['#ffd23f', oval(-.18, -1.31, .09) + oval(.18, -1.31, .09)], ['#9aa7bd', oval(-.5, -.2, .1) + oval(0, -.2, .1) + oval(.5, -.2, .1)]];

ZOG.add({
  id: 'dinomerge', name: 'Dinomerge', kind: 'Merge and defend', trying: true, arcade: true, noTime: true, rev: 1, unit: 'valley',
  goal: 'Everyone watching the ad is shouting "merge them!" Now you can. Combine matching dinosaurs into bigger ones before the robots reach your fence.',
  theme: { bg: '#ffe0b8', rise: '#fbc88a', line: '#d3924a', text: '#3a2210', dim: '#6d4626', hot: '#2b6cb0', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#8fd3f2"/><path d="M0 40L24 14 40 32 60 8 84 36 100 22 120 40V90H0z" fill="#d98a4e"/><path d="M0 46H120V90H0z" fill="#a8d06a"/><g transform="translate(28 84) scale(26)">${svg(DINOS[1])}</g><g transform="translate(60 84) scale(30)">${svg(DINOS[4])}</g><g transform="translate(98 82) scale(24)">${svg(ROBOT)}</g>`,
  rules: ['Your dinosaurs throw rocks <b>straight ahead</b>, up their own lane. Red arrows show which lanes the next robots are coming down, so drag your dinosaurs there.', 'Drag a dinosaur onto one of the <b>same level</b> to merge them. A level 2 throws harder than two level 1s.', `Tap an empty nest to hatch a new level 1 for ${PRICE} coins. You get coins for smashing robots.`, 'If three robots reach the fence, it\'s over.', 'The giant robot at the end covers three lanes. Don\'t let it reach the fence.', 'Dropping a dinosaur onto a different one swaps their places.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.n} waves and a giant` }])),
  make, start, won, lost, extra: (p, s) => `Your best dinosaur reached level ${s.top}. ${brag(p)}`, clock: (p, s) => '♥'.repeat(Math.max(0, s.hp)) || '0',
  status(p, s) { const pair = range(SLOTS).some(a => s.g[a] && s.g.indexOf(s.g[a]) !== a); return !s.t ? 'Drag matching dinosaurs together. Tap an empty nest to hatch one.' : s.t > p.last + 60 ? 'Here comes the giant! Everyone in front of it!' : pair ? 'You have two that match. Merge them!' : s.coins >= PRICE && s.g.includes(0) ? 'Tap an empty nest to hatch a dinosaur.' : `Wave ${Math.min(p.ev.length - 1, Math.max(1, Math.ceil((s.t - 149) / EVERY)))} of ${p.ev.length - 1}.`; },
  view(G) {
    const { p } = G, W = 10, H = 15.5, C = W / LANES, FENCE = 10.3, ROW = 2.35, topY = 1.2, Y = z => FENCE - .15 - z / FAR * (FENCE - topY - 1.6), slot = i => [(i % LANES + .5) * C, FENCE + 2.1 + Math.floor(i / LANES) * ROW]; let said = '', clock = 0, hold = null, egg = -1, seen = null;
    const num = v => v >= 10000 ? Math.round(v / 1000) + 'k' : Math.ceil(v);
    const paint = sketch(G, W, H, c => {
      const s = G.s; for (let l = 0; l < LANES; l++) { c.fillStyle = l % 2 ? '#b4d978' : '#a8d06a'; c.fillRect(l * C, 0, C + .02, FENCE + .5); } const danger = range(LANES).map(l => s.o.some(o => covers(o, l) && o.z > FAR) || p.ev.some(e => e.at > s.t && e.at < s.t + WARN && e.o.some(o => covers(o, l)))); c.fillStyle = '#d98a4e'; c.fillRect(0, 0, W, 1.2); c.fillStyle = '#c0763c'; c.beginPath(); c.moveTo(0, 1.2); for (let x = 0; x <= 10; x += 1) c.lineTo(x, x % 2 ? .35 : .95); c.lineTo(W, 1.2); c.fill();
      if (hold) { c.fillStyle = 'rgba(255,243,176,.45)'; c.fillRect(hold.over % LANES * C, 1.2, C, FENCE - 1.2); } danger.forEach((d, l) => { if (d && Math.floor(s.t / 14) % 2) { c.fillStyle = '#e8453c'; c.beginPath(); c.moveTo((l + .5) * C - .4, 1.4); c.lineTo((l + .5) * C + .4, 1.4); c.lineTo((l + .5) * C, 2); c.fill(); } });
      c.fillStyle = '#d9b27c'; c.fillRect(0, FENCE + .35, W, H); c.fillStyle = '#8a5733'; c.fillRect(0, FENCE + .1, W, .14); c.fillRect(0, FENCE + .42, W, .14); for (let x = .1; x < W; x += .66) { c.fillStyle = '#a9713f'; c.beginPath(); c.moveTo(x, FENCE + .7); c.lineTo(x, FENCE); c.lineTo(x + .2, FENCE - .2); c.lineTo(x + .4, FENCE); c.lineTo(x + .4, FENCE + .7); c.fill(); }
      const tags = []; for (const o of [...s.o].sort((a, b) => b.z - a.z)) { if (o.z > FAR + 4) continue; const x = (o.l + .5) * C + (o.hurt ? Math.sin(s.t * 2) * .05 : 0), y = Y(o.z), z = o.k === 'boss' ? 2.3 : o.k === 'tank' ? 1 : .88, hop = Math.abs(Math.sin(s.t * .12 + o.l)) * .07; c.fillStyle = 'rgba(58,34,16,.2)'; c.beginPath(); c.ellipse(x, y, .6 * z, .14 * z, 0, 0, 7); c.fill(); stamp(c, o.k === 'tank' ? TANK : ROBOT, x, y - hop, z); tags.push([num(Math.max(0, o.hp)), x, y - hop - (o.k === 'tank' ? .72 : .55) * z, o.k === 'boss' ? 1 : .54, o.k === 'boss' ? '#ffd23f' : '#fff']); } // strength goes on the chest, on top of every robot
      for (const t of tags) caption(c, ...t);
      for (const b of s.shots) { const q = .13 + Math.min(.2, b.v * .03); c.fillStyle = '#6b5a4a'; c.beginPath(); c.arc((b.l + .5) * C, Y(b.z) - .5, q, 0, 7); c.fill(); c.fillStyle = '#a4917e'; c.beginPath(); c.arc((b.l + .5) * C - q * .3, Y(b.z) - .5 - q * .3, q * .45, 0, 7); c.fill(); }
      const drawn = (i, x, y, z) => { const v = s.g[i], kick = s.t % BEAT < 7 && !hold && s.o.some(o => covers(o, i % LANES)) ? .1 : 0, f = s.fx.find(f => f.pop && f.slot === i), grow = f && f.a < 14 ? 1 + Math.sin(f.a / 14 * 3.14) * .25 : 1; stamp(c, DINOS[v], x - .04, y - kick, (.84 + Math.min(.16, v * .025)) * z * grow); c.fillStyle = '#3a2210'; c.beginPath(); c.arc(x + .66 * z, y - .06, .3 * z, 0, 7); c.fill(); caption(c, v, x + .66 * z, y - .06, .42 * z, '#fff', null); };
      for (let i = 0; i < SLOTS; i++) { const [x, y] = slot(i), on = hold && hold.over === i, match = hold && i !== hold.i && s.g[i] === s.g[hold.i]; c.fillStyle = match ? '#fff3b0' : on ? '#f6dfb4' : '#c79a60'; c.beginPath(); c.ellipse(x, y - .05, .9, .32, 0, 0, 7); c.fill(); if (match) { c.strokeStyle = '#ff8a2a'; c.lineWidth = .1; c.stroke(); } if (!s.g[i]) { if (s.coins >= PRICE) { c.fillStyle = '#fff8e6'; c.beginPath(); c.ellipse(x, y - .5, .38, .5, 0, 0, 7); c.fill(); c.fillStyle = '#7ac74f'; c.beginPath(); c.arc(x - .1, y - .6, .1, 0, 7); c.arc(x + .14, y - .38, .08, 0, 7); c.fill(); caption(c, PRICE, x + .62, y - .12, .42, '#ffe27a'); } } else if (!hold || hold.i !== i) drawn(i, x, y, 1); }
      c.fillStyle = 'rgba(58,34,16,.75)'; c.beginPath(); c.roundRect(.2, .22, 2.4, .85, .42); c.fill(); c.fillStyle = '#ffc62e'; c.beginPath(); c.arc(.65, .645, .3, 0, 7); c.fill(); caption(c, s.coins, 1.12, .645, .58, '#fff', null, 'left');
      for (const f of s.fx) { const a = f.a / 40; c.globalAlpha = 1 - a; if (f.slot !== undefined) { if (f.t) { const [x, y] = slot(f.slot); caption(c, f.t, Math.max(1.2, Math.min(8.8, x)), y - 1.9 - a, .6, '#fff3b0'); } continue; } const x = (f.l + .5) * C, y = Y(f.z); if (!f.bad) { c.fillStyle = '#ffb347'; c.beginPath(); for (let q = 0; q < 6; q++) { const u = q * 1.05, v = (.2 + a) * (f.big === 'boss' ? 3 : 1); c.moveTo(x + Math.cos(u) * v + .2, y - .7 + Math.sin(u) * v); c.arc(x + Math.cos(u) * v, y - .7 + Math.sin(u) * v, .2 * (1 - a), 0, 7); } c.fill(); } if (f.t) caption(c, f.t, x, y - 1.2 - a, .7, f.bad ? '#ffd0ca' : '#ffe27a'); } c.globalAlpha = 1;
      if (hold && s.g[hold.i]) drawn(hold.i, hold.x, hold.y - .1, 1.12);
      if (!go.going && !G.won && s.hp > 0 && !won(p, s)) { c.fillStyle = 'rgba(58,34,16,.86)'; c.fillRect(0, 4.6, W, 2); caption(c, s.t ? 'Paused. Tap to go on' : 'Tap to start', W / 2, 5.6, .85, '#fff', null); }
    });
    function step(dt) { clock += dt; const s = G.s; while (clock > 1 / 60) { clock -= 1 / 60; tick(p, s); if (won(p, s) || lost(p, s)) { hold = null; paint(); return G.check(); } } const n = s.g.join('') + s.hp + (s.coins >= PRICE) + Math.floor(s.t / 60); if (n !== said) { said = n; G.live(); } paint(); }
    const go = live(G, step, () => { hold = null; paint(); }), nest = (x, y) => (y < FENCE + ROW ? 0 : LANES) + Math.max(0, Math.min(LANES - 1, Math.floor(x / C))), cell = (x, y) => y < FENCE - .1 ? -1 : nest(x, y);
    return {
      w: W, h: H, step, draw() { if (G.s !== seen) { seen = G.s; hold = null; } paint(); }, // redrawn every second, so never let go of a held dinosaur here
      drag(x, y, x0, y0, first) { if (first) { const on = go.begin(), i = cell(x0, y0); hold = i >= 0 && G.s.g[i] ? { i } : null; egg = hold || on ? -1 : i; } if (!hold) return true; hold.x = x; hold.y = y; hold.over = nest(x, y); paint(); return true; },
      drop(x, y) { const h = hold, e = egg; hold = null; egg = -1; if (h) shove(G.s, h.i, nest(x, y)); else if (e >= 0 && cell(x, y) === e) hatch(G.s, e); paint(); }, // a tap that slipped a little still hatches
      tap(x, y) { if (go.begin()) return; const i = cell(x, y); if (i >= 0) { hatch(G.s, i); paint(); } }
    };
  }
});
ZOG.get('dinomerge').parts = { tick, coach, won, lost, start, hatch, shove, HIT, LANES };
}
