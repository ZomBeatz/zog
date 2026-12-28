/* Tugpin: pull the pins in the right order, so gold reaches the explorer and lava doesn't. */
{
const { int, pick, range, guide, brag, flow, pool, sketch, dot, caption, stamp, svg, oval } = ZOG;
/* c = chambers in the shaft, side = rooms beside it, luck = how often someone pulling pins at random may win, long = fewest pulls needed, mix = which [gold, lava, water] counts are worth trying, since the rest hardly ever make a board this tricky. */
const LV = { easy: { c: 2, side: [1, 2], luck: [.12, .6], long: 2 }, medium: { c: 3, side: [1, 2], luck: [.05, .34], long: 3 }, hard: { c: 3, side: [2, 3], luck: [.012, .16], long: 4 }, expert: { c: 4, side: [2, 3], luck: [.002, .06], long: 5, mix: (gold, lava, water) => water > 0 && (lava === 2 || lava === 3) && (gold === 1 || lava === 2 && water === 1) } };
const W = 21, L = 7, R = 13, AIR = 0, ROCK = 1, WATER = 2, LAVA = 3, GOLD = 4, ICE = 5;
const high = p => p.c * 6 + 9, zone = p => p.c * 6 + 2;
/** Build the cave from its plan: mid = what's in each chamber, side = [level, right side?, what's in it], pins = [upright, x, y, length, handle side]. */
function cave(p) {
  const H = high(p), g = new Uint8Array(W * H).fill(ROCK), set = (x, y, k) => { g[y * W + x] = k; };
  for (let y = 1; y < p.c * 6 + 1; y++) for (let x = L; x <= R; x++) set(x, y, AIR);
  for (let y = p.c * 6 + 1; y < H - 1; y++) for (let x = 2; x <= 18; x++) if (y > p.c * 6 + 1 || x >= L - 1 && x <= R + 1) set(x, y, AIR);
  p.mid.forEach((k, j) => { if (k === ICE) for (let x = L; x <= R; x++) { set(x, 5 + 6 * j, ICE); set(x, 4 + 6 * j, ICE); } else if (k) for (let y = 3; y <= 5; y++) for (let x = L; x <= R; x++) set(x, y + 6 * j, k); });
  p.side.forEach(([j, right, k]) => { for (let q = 0; q < 5; q++) for (let y = 1; y <= 5 - q; y++) { const x = right ? R + 2 + q : L - 2 - q; set(x, y + 6 * j, y > 1 ? k : AIR); } for (const y of [3, 4, 5]) set(right ? R + 1 : L - 1, y + 6 * j, AIR); });
  p.pins.forEach(([up, x, y, n], i) => { for (let q = 0; q < n; q++) set(up ? x : x + q, up ? y + q : y, 8 + i); });
  return g;
}
/** Let one tick happen. Whatever falls into the explorer's room is counted and taken away. */
function tick(p, o, met) {
  const busy = flow(o.g, W, high(p), o.t++, met), z = zone(p) + 1; let hit = false;
  for (let x = 1; x < W - 1; x++) for (let y = z; y < z + 2; y++) { const i = y * W + x, k = o.g[i]; if (k >= WATER && k <= GOLD) { o.g[i] = AIR; hit = true; if (k === GOLD) o.gold++; else if (k === LAVA) o.burnt++; else o.wet++; } }
  return busy || hit;
}
const tug = (o, i) => { for (let q = 0; q < o.g.length; q++) if (o.g[q] === 8 + i) o.g[q] = AIR; }, copy = o => ({ g: o.g.slice(), t: 0, gold: o.gold, burnt: o.burnt, wet: o.wet });
const rest = (p, o, quick) => { for (let n = 0, calm = 0; n < 900 && calm < 3 && !(quick && (o.burnt || quick > 1 && o.gold + o.wet)); n++) calm = tick(p, o) ? 0 : calm + 1; return o; };
const memo = new WeakMap();
/** How things stand after pulling these pins, one at a time, letting everything settle in between. */
function after(p, out) {
  let M = memo.get(p); if (!M) memo.set(p, M = new Map()); const k = out.join(); if (M.has(k)) return M.get(k);
  let o; if (!out.length) o = rest(p, { g: cave(p), t: 0, gold: 0, burnt: 0, wet: 0 }); else { o = copy(after(p, out.slice(0, -1))); tug(o, out[out.length - 1]); rest(p, o); } M.set(k, o); return o;
}
/** What lava did when the last pin came out, in words. */
function news(p, out) {
  if (!out.length) return ''; const a = after(p, out.slice(0, -1)), b = after(p, out), lost = (k, had = 0, has = 0) => a.g.filter(v => v === k).length + had - b.g.filter(v => v === k).length - has;
  const water = lost(WATER, a.wet, b.wet), ice = lost(ICE), gold = lost(GOLD, a.gold, b.gold); return [water && 'Water and lava met, and boiled each other away.', ice && 'The lava melted ice, and was used up.', gold && 'Lava got to some of the gold and ruined it.'].filter(Boolean).slice(0, 2).join(' ');
}
const good = (p, o) => o.gold >= p.need && !o.burnt, start = () => ({ out: [] }), left = (p, s) => range(p.pins.length).filter(i => !s.out.includes(i));
/** Shortest way to win from here, and how likely random pulls are to get there. Gives up with null as soon as it finds a win in fewer than `least` pulls, or when winning turns out likelier than `most`. */
function study(p, out, least = 0, most = 2, first = after(p, out)) {
  const seen = new Map(), glitter = o => { let n = o.gold; for (let i = 0; i < o.g.length; i++) if (o.g[i] === GOLD) n++; return n; };
  const node = (out, o) => { const k = out.slice().sort().join() + '|' + o.gold + '|' + String.fromCharCode.apply(null, o.g); let q = seen.get(k); if (!q) seen.set(k, q = { out, o, end: o.burnt ? { luck: 0, way: null } : good(p, o) ? { luck: 1, way: [] } : glitter(o) < p.need ? { luck: 0, way: null } : null }); return q; }; // too little gold left to win counts as lost
  const kid = (q, i) => { const z = copy(q.o); tug(z, i); return node([...q.out, i], rest(p, z, 1)); }, root = node(out, first);
  const early = (q, n) => { if (q.end) return !!q.end.way; if (n < 2) return false; const L = left(p, q); q.kids = q.kids || []; for (let a = 0; a < L.length; a++) { const z = q.kids[a] = q.kids[a] || [L[a], kid(q, L[a])]; if (z[1].end ? z[1].end.way : !z[1].dull && early(z[1], n - 1)) return true; } q.dull = true; return false; }; // is there a win in fewer than n pulls?
  if (least && early(root, least)) return null;
  const go = (q, most) => { // most = as much luck as there may be from here
    if (q.end) return q.end.luck > most ? null : q.end; const L = q.kids && q.dull ? q.kids : left(p, q).map(i => [i]); let sum = 0, way = null;
    for (const z of L) { const e = go(z[1] = z[1] || kid(q, z[0]), most * L.length - sum + 1e-9); if (!e) return null; sum += e.luck; if (e.way && (!way || e.way.length + 1 < way.length)) way = [z[0], ...e.way]; }
    return q.end = { luck: L.length ? sum / L.length : 0, way };
  };
  return go(root, most);
}
const pull = (p, s, i) => { s.out.push(i); }, help = guide((p, s) => study(p, s.out).way, pull, start);
function make(r, level) {
  const V = LV[level], c = V.c, mid = range(c).map(() => pick(r, [GOLD, WATER, LAVA, WATER, LAVA, GOLD, ICE, AIR])), spots = ZOG.shuffle(r, range(c * 2)).slice(0, V.side[0] + int(r, V.side[1] - V.side[0] + 1));
  const side = spots.map(q => [q >> 1, q & 1, pick(r, [GOLD, WATER, LAVA, WATER, LAVA])]); const [gold, lava, water] = [GOLD, LAVA, WATER].map(k => [...mid, ...side.map(q => q[2])].filter(q => q === k).length); if (!gold || !lava || V.mix && !V.mix(gold, lava, water)) return null;
  const pins = []; for (let j = 0; j < c; j++) if (mid[j] !== ICE && (mid[j] || r() < .6)) pins.push([0, L, 6 + 6 * j, R - L + 1, side.some(q => q[0] === j && q[1]) ? 0 : 1]); side.forEach(([j, right]) => pins.push([1, right ? R + 1 : L - 1, 3 + 6 * j, 3, 0]));
  if (pins.length > 7 || pins.length < V.long) return null; const p = { c, mid, side, pins, need: 1 }, o = rest(p, { g: cave(p), t: 0, gold: 0, burnt: 0, wet: 0 }, 2); if (o.gold || o.burnt || o.wet) return null;
  const all = o.g.filter(k => k === GOLD).length; if (all < 8) return null; p.need = Math.ceil(all * (level === 'easy' ? .5 : .6)); p.all = all;
  const v = study(p, [], V.long, V.luck[1], o); return v && v.way && v.luck >= V.luck[0] && v.luck <= V.luck[1] ? p : null;
}

/* ---------- Looks ---------- */
const SKIN = '#f2c49b', man = sad => [['#6b4a2b', 'M-.75 0V-.35H-.1V0zM.1 0V-.35H.75V0z'], ['#c9a063', 'M-.8-.3V-1.5Q-.8-2 0-2T.8-1.5V-.3z'], ['#8a5733', 'M-.8-.85H.8V-.65H-.8z'], [SKIN, oval(0, -2.55, .72, .7)], ['#8a5733', 'M-1.25-2.85Q0-3.25 1.25-2.85L1.2-2.65Q0-3 -1.2-2.65z' + 'M-.7-2.9Q-.7-3.75 0-3.75T.7-2.9Q0-3.1-.7-2.9z'], ['#1d2440', oval(-.25, -2.5, .09, .12) + oval(.25, -2.5, .09, .12) + (sad ? 'M-.25-2.05Q0-2.3.25-2.05L.2-2Q0-2.18-.2-2z' : 'M-.28-2.25Q0-1.9.28-2.25L.24-2.3Q0-2.02-.24-2.3z')], [SKIN, sad ? oval(-.95, -1.2, .2) + oval(.95, -1.2, .2) : oval(-1.05, -2.2, .2) + oval(1.05, -2.2, .2)], ['#c9a063', sad ? 'M-.75-1.8L-1.05-1.3-.85-1.2-.6-1.6zM.75-1.8L1.05-1.3.85-1.2.6-1.6z' : 'M-.7-1.8L-1.15-2.1-.95-2.3-.6-1.95zM.7-1.8L1.15-2.1.95-2.3.6-1.95z']];
const SOOT = man(true).map(([c, d], i) => [i === 5 ? '#fff' : ['#2a2430', '#3b3340', '#2a2430', '#4b4350', '#2a2430', '', '#4b4350', '#3b3340'][i], d]);

ZOG.add({
  id: 'tugpin', name: 'Tugpin', kind: 'Pull the pins',
  goal: 'You know this ad. Pull the pins in the right order so the gold drops to the explorer and the lava never does.',
  theme: { bg: '#3a2417', rise: '#553622', line: '#7e5636', text: '#fff3e0', dim: '#e2c3a0', hot: '#ffc62e', ink: '#33200f' },
  art: `<rect width="120" height="90" fill="#7a5233"/><path d="M34 0H86V90H34z" fill="#2c1b12"/><path d="M34 4H86V22H34z" fill="#ff6a2b"/><path d="M34 4q6-5 13 0t13 0 13 0 13 0V10H34z" fill="#ffb347"/><path d="M34 32H86V46H34z" fill="#3aa0e0"/><path d="M34 32q6-4 13 0t13 0 13 0 13 0V38H34z" fill="#7cc9f5"/><path d="M26 24H100V29H26zM20 48H94V53H20z" fill="#e4eaf5"/><circle cx="105" cy="26.500" r="6" fill="none" stroke="#e4eaf5" stroke-width="4"/><circle cx="15" cy="50.500" r="6" fill="none" stroke="#e4eaf5" stroke-width="4"/><g transform="translate(60 88) scale(8.200)">${svg(man(true))}</g>`.replace(/(\.\d)00/g, '$1'),
  rules: ['Tap a pin to pull it out. Whatever it was holding falls. Every pin has a number, so you can say your plan out loud.', 'The explorer needs enough <b>gold</b> to fill the bar at the bottom.', '<b>Lava</b> must never reach the explorer. It ruins any gold it touches, too.', '<b>Water</b> and lava boil each other away, drop for drop. Water on its own is harmless.', 'Lava also melts <b>ice</b>, and is used up doing it.', 'Pulled the wrong one? Undo puts the pin back, which is more than the ad ever offers.'],
  levels: Object.fromEntries(Object.entries({ easy: '3 or 4 pins', medium: 'Up to 5 pins, and the order matters', hard: 'Up to 6 pins, and luck won\'t help', expert: 'Up to 7 pins, with lava to cool down first' }).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v }])),
  make, start, won: (p, s) => good(p, after(p, s.out)), extra: (p, s, ...q) => brag(p, s, ...q) + (s.no ? ` You guessed ${s.ok || 0} of ${s.no} right.` : ''),
  options: [{ key: 'guess', label: 'Guess what happens before each pull', def: false, school: true }], keys: 'Number keys pull the pin with that number. Tab or the arrow keys go from pin to pin, and Enter pulls one.',
  status(p, s, G) {
    if (G && G.say) return G.say; const o = after(p, s.out); if (o.burnt) return 'Ouch, lava! The ad would end here. Undo, and try another pin.';
    if (!left(p, s).length) return (news(p, s.out) + ' ').trimStart() + "Not enough gold made it down. Undo and try another order."; return s.out.length ? `${news(p, s.out) || `${Math.min(o.gold, p.need)} of ${p.need} gold.`}` : 'Tap a pin to pull it. Which one goes first?';
  },
  hint(p, s, G) { const i = help.next(p, s); return i === null ? help.back(p, s, G) : { i, text: `Pull pin ${i + 1} next.`, label: 'Pull it', act: s => pull(p, s, i) }; },
  view(G) {
    const { p } = G, H = high(p), Z = zone(p), first = cave(p); let now = copy(after(p, G.s.out)), anim = null, spill = [], steam = [], hiss = 0, pick = -1, bet = '', was = null;
    const near = (x, y) => { let b = -1, d = 1.7; p.pins.forEach(([up, px, py, n, right], i) => { if (G.s.out.includes(i)) return; const [hx, hy] = knob(i), cx = up ? px + .5 : Math.max(px, Math.min(px + n, x)), cy = up ? Math.max(py, Math.min(py + n, y)) : py + .5, e = Math.min(Math.sqrt((cx - x) ** 2 + (cy - y) ** 2), Math.sqrt((hx - x) ** 2 + (hy - y) ** 2) - .5); if (e < d) { d = e; b = i; } }); return b; };
    const knob = i => { const [up, x, y, n, right] = p.pins[i]; return up ? [x + .5, y - 1.3] : [right ? x + n + 1.6 : x - 1.6, y + .5]; };
    const paint = sketch(G, W, H, c => {
      const o = now, s = G.s; c.fillStyle = '#7a5233'; c.fillRect(0, 0, W, H); c.fillStyle = '#6a4529'; for (let y = 0; y < H; y += 2) for (let x = (y % 4) / 2; x < W; x += 4) c.fillRect(x + .1, y + .1, 1.8, .8);
      c.fillStyle = '#2c1b12'; first.forEach((k, i) => { if (k !== ROCK) { c.beginPath(); c.rect(i % W - .06, Math.floor(i / W) - .06, 1.12, 1.12); c.fill(); } });
      c.fillStyle = '#4a3120'; c.fillRect(2, H - 1.4, 17, .4);
      for (const [k, col, rim] of [[WATER, '#3aa0e0', '#7cc6f2'], [LAVA, '#ff5a1f', '#ff9a45']]) { if (!o.g.includes(k)) continue; const q = pool(W, H, i => o.g[i] === k, .36); c.fillStyle = col; c.fill(q); for (const [x, y] of q.drops) dot(c, col, x, y, .62); c.strokeStyle = rim; c.lineWidth = .2; c.stroke(q); }
      for (const [k, col, r] of [[ICE, '#bfe8fa', 0], [GOLD, '#d99a12', .56]]) { c.fillStyle = col; o.g.forEach((v, i) => { if (v !== k) return; const x = i % W + .5, y = Math.floor(i / W) + .5; if (r) dot(c, col, x, y, r); else c.fillRect(x - .5, y - .5, 1.02, 1.02); }); }
      o.g.forEach((v, i) => { if (v === GOLD) dot(c, '#ffd84a', i % W + .5, Math.floor(i / W) + .44, .36); });
      c.fillStyle = 'rgba(255,214,120,.85)'; c.beginPath(); o.g.forEach((v, i) => { if (v === LAVA && (i * 7 + (o.t >> 3)) % 5 === 0) { const x = i % W + .5, y = Math.floor(i / W) + .4; c.moveTo(x + .22, y); c.arc(x, y, .22, 0, 7); } }); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .16; c.lineCap = 'round'; c.beginPath(); o.g.forEach((v, i) => { const X = i % W, y = Math.floor(i / W) + .5; if (v === WATER && o.g[i + 1] === WATER && (X * 3 + (y - .5) * 5) % 7 === 0) { c.moveTo(X + .3, y); c.quadraticCurveTo(X + .65, y - .4, X + 1, y); c.quadraticCurveTo(X + 1.35, y + .4, X + 1.7, y); } }); c.stroke(); // ripples, so water isn't just another color than lava
      c.fillStyle = 'rgba(255,255,255,.4)'; o.g.forEach((v, i) => { if (v === ICE && i % 3 === 0) c.fillRect(i % W + .2, Math.floor(i / W) + .2, .5, .16); });
      for (const q of steam) { c.globalAlpha = .85 * (1 - q.a); c.fillStyle = q.c; c.beginPath(); c.arc(q.x + Math.sin(q.a * 5 + q.s * 6) * .5, q.y - q.a * (2.4 + q.s), .45 + q.a * .75, 0, 7); c.fill(); } c.globalAlpha = 1;
      const win = good(p, o), sad = !win; stamp(c, o.burnt ? SOOT : man(sad), 10.5, H - 1.4, 1.22);
      for (const q of spill) { c.globalAlpha = Math.max(0, 1 - q.a); c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y + q.a * q.a * 4.2, .5, 0, 7); c.fill(); } c.globalAlpha = 1;
      const f = Math.min(1, o.gold / p.need); c.fillStyle = '#1b110a'; c.beginPath(); c.roundRect(2, H - .98, 17, .78, .39); c.fill(); if (f) { c.fillStyle = '#ffc62e'; c.beginPath(); c.roundRect(2.1, H - .88, Math.max(.6, 16.8 * f), .58, .29); c.fill(); } caption(c, `${Math.min(o.gold, p.need)} of ${p.need} gold`, 10.5, H - .58, .66, '#fff', '#1b110a');
      p.pins.forEach(([up, x, y, n, right], i) => {
        const gone = s.out.includes(i), going = anim && anim.i === i; if (gone || going && anim.a > .3) return; const lit = G.hint && G.hint.i === i || i === pick, [kx, ky] = knob(i), d = going ? anim.a * 26 : 0; c.save(); if (up) c.translate(0, -d); else c.translate(right ? d : -d, 0);
        for (const [col, wd] of [[lit ? '#ffd23f' : '#20130b', lit ? 1.15 : .84], ['#e4eaf5', .5]]) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); if (up) { c.moveTo(kx, ky + .62); c.lineTo(kx, y + n - .25); } else { c.moveTo(right ? kx - .62 : kx + .62, ky); c.lineTo(right ? x + .25 : x + n - .25, ky); } c.stroke(); c.lineWidth = wd * .8; c.beginPath(); c.arc(kx, ky, .66, 0, 7); c.stroke(); } dot(c, i === pick ? '#ffd23f' : '#fff3e0', kx, ky, .5); caption(c, String(i + 1), kx, ky + .03, .86, '#33200f', null); c.restore();
      });
    });
    function frame() {
      if (!anim || !G.el.contains(anim.cv)) return; const m = anim; requestAnimationFrame(frame); const t = performance.now(), n = Math.min(8, Math.floor((t - m.last) / 11)); if (!n) return; m.last = t; m.a += n * .011;
      for (let q = 0; q < n && m.calm < 3; q++) { const was = [now.gold, now.burnt, now.wet]; m.calm = tick(p, now, boil) ? 0 : m.calm + 1; const more = [now.gold, now.burnt, now.wet]; more.forEach((v, k) => { for (let e = was[k]; e < v && spill.length < 60; e++) spill.push({ x: L + .5 + (e * 5 + now.t) % 7, y: Z + 1.2, a: 0, c: ['#ffd84a', '#ff5a1f', '#3aa0e0'][k] }); }); }
      spill.forEach(q => { q.a += n * .017; }); spill = spill.filter(q => q.a < 1); steam.forEach(q => { q.a += n * .013; }); steam = steam.filter(q => q.a < 1); if (m.calm >= 3 && m.a > .35 && !spill.length && !steam.length) { anim = null; return G.commit(s => { const a = after(p, s.out); pull(p, s, m.i); if (!m.bet) return; const b = after(p, s.out), got = [['Gold', b.gold > a.gold], ['Water', b.wet > a.wet], ['Lava', b.burnt > a.burnt]].filter(q => q[1]).map(q => q[0]), yes = got.length ? got.includes(m.bet) : m.bet === 'Nothing'; s.no = (s.no || 0) + 1; s.ok = (s.ok || 0) + yes; bet = `${yes ? 'You guessed right!' : 'Not this time.'} ${got.length ? got.join(' and ') : 'Nothing'} reached the explorer.`; }); } paint();
    }
    /** Steam where lava met water or ice, and a dark puff where it got to gold. */
    const boil = (j, k) => { if (steam.length < 40) steam.push({ x: j % W + .5, y: Math.floor(j / W) + .5, a: 0, c: k === GOLD ? '#5b4636' : '#eef6fb', s: (j * 7 + now.t * 3) % 10 / 10 }); if (performance.now() - hiss > 260) { hiss = performance.now(); ZOG.noise(k === GOLD ? 'poof' : 'swish', .5); } };
    const yank = (i, bet) => { G.hint = null; G.say = ''; pick = -1; board(); now = copy(after(p, G.s.out)); tug(now, i); anim = { i, a: 0, calm: 0, bet, last: performance.now(), from: G.s.out.join(), cv: G.el.firstChild }; frame(); };
    /** With guessing on, a pin is picked first, and the buttons ask what will come down to the explorer. */
    const choose = i => { if (anim || G.won || after(p, G.s.out).burnt || G.s.out.includes(i)) return; if (!G.opt('guess')) return yank(i); G.hint = null; pick = pick === i ? -1 : i; G.say = pick < 0 ? '' : `Pin ${i + 1}: what will reach the explorer?`; const say = G.say; board(); G.live(); G.say = say; paint(); };
    const board = () => { if (!G.opt('guess')) return; G.pad.innerHTML = G.won ? '' : `<div class="helpers">${['Gold', 'Water', 'Lava', 'Nothing'].map(t => `<button class="key" ${pick < 0 ? 'disabled' : ''}>${t}</button>`).join('')}</div>`; G.pad.querySelectorAll('button').forEach(b => { b.onclick = () => { if (pick >= 0 && !anim) yank(pick, b.textContent); }; }); };
    return {
      w: W, h: H,
      draw() { if (anim && anim.from === G.s.out.join()) return; anim = null; spill = []; steam = []; const key = G.s.out.join(); if (key !== was) { was = key; pick = -1; G.say = bet; bet = ''; board(); if (G.say) { const say = G.say; G.live(); G.say = say; } } now = copy(after(p, G.s.out)); paint(); },
      spots: () => anim || after(p, G.s.out).burnt ? [] : left(p, G.s).map(i => { const [x, y] = knob(i); return { id: i, x: x - .95, y: y - .95, w: 1.9, h: 1.9, round: true, say: `Pin ${i + 1}`, go: () => choose(i) }; }),
      key(k) { const i = k - 1; if (!(k >= '1' && k <= '9') || i >= p.pins.length) return false; choose(i); return true; },
      tap(x, y) { if (anim || after(p, G.s.out).burnt) return; const i = near(x, y); if (i >= 0) choose(i); }
    };
  }
});
ZOG.get('tugpin').parts = { after, study, cave, good, W };
}
