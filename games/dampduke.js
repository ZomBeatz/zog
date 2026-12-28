/* Dampduke: match tiles to work the pump before the water reaches the duke's chin. */
{
const { int, range, many, brag, sketch, sprite, layer, stamp, svg, oval, caption, path, live, HUES, MARKS } = ZOG;
/* kinds = different tiles, goals = how many of each wanted tile, slack = time you get compared with a steady player, so under 1 you have to be quicker than that. */
const LV = { calm: { kinds: 5, goals: [10, 10], still: true }, easy: { kinds: 5, goals: [14, 14], slack: 2.1 }, medium: { kinds: 5, goals: [18, 18, 14], slack: 1.65 }, hard: { kinds: 6, goals: [20, 18, 16], slack: 1.35 }, expert: { kinds: 6, goals: [26, 24, 22], slack: 1.2 }, master: { kinds: 7, goals: [26, 24, 22], slack: 1 }, emperor: { kinds: 7, goals: [28, 26, 24, 22], slack: .88 } };
const SHAPE = ['circle', 'triangle', 'square', 'diamond', 'star', 'plus', 'heart']; // what's on each kind of tile
const N = 7, TINT = [0, 1, 2, 3, 4, 5, 6], LINE = 8, POST = 16, BOMB = 24, kind = v => v & 7, xy = i => [i % N, Math.floor(i / N)];
const next = s => { s.seed = (Math.imul(s.seed, 1103515245) + 12345) >>> 0; return s.seed >>> 16; };
/** Every run of three or more, as lists of cells. */
function runs(g) {
  const out = []; for (const [step, along] of [[1, 0], [N, 1]]) for (let a = 0; a < N; a++) for (let b = 0; b < N;) {
    const at = q => along ? q * N + a : a * N + q, k = g[at(b)]; let e = b + 1; while (e < N && k >= 0 && g[at(e)] >= 0 && kind(g[at(e)]) === kind(k)) e++; if (k >= 0 && e - b >= 3) out.push({ along, cells: range(e - b).map(q => at(b + q)) }); b = e;
  } return out;
}
const swapped = (g, a, b) => { const z = g.slice(); [z[a], z[b]] = [z[b], z[a]]; return z; }, close = (a, b) => Math.abs(a % N - b % N) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
const both = (g, a, b) => g[a] >= LINE && g[b] >= LINE; // two special tiles always go off together
function moves(g) { const L = []; for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) if (j < N * N && close(i, j) && (both(g, i, j) || runs(swapped(g, i, j)).length)) L.push([i, j]); return L; }
/** What goes when these cells go: special tiles take their row, column or neighbors with them. */
function blast(g, cells) {
  const gone = new Set(), Q = [...cells]; while (Q.length) { const i = Q.pop(); if (gone.has(i) || g[i] < 0) continue; gone.add(i); const [x, y] = xy(i), k = g[i] & 24; if (k === LINE) range(N).forEach(q => Q.push(y * N + q)); else if (k === POST) range(N).forEach(q => Q.push(q * N + x)); else if (k === BOMB) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && x + a < N && y + b >= 0 && y + b < N) Q.push((y + b) * N + x + a); } return gone;
}
/** Work out what this position pops. at = the cells just swapped, which is where special tiles appear. */
function burst(s, at = []) {
  const R = runs(s.g); if (!R.length) return false; const make = []; R.sort((a, b) => b.cells.length - a.cells.length); const cells = new Set(R.flatMap(r => r.cells)), used = new Set();
  for (const r of R) { const cross = R.find(q => q !== r && q.along !== r.along && q.cells.some(c => r.cells.includes(c))), n = r.cells.length; if (n < 4 && !cross || r.cells.some(c => used.has(c))) continue; const spot = cross ? r.cells.find(c => cross.cells.includes(c)) : r.cells.find(c => at.includes(c)) ?? r.cells[n >> 1]; r.cells.forEach(c => used.add(c)); if (cross) cross.cells.forEach(c => used.add(c)); make.push([spot, kind(s.g[spot]) + (n > 4 || cross ? BOMB : r.along ? POST : LINE)]); }
  s.pop = { t: 0, gone: [...blast(s.g, cells)], make }; return true;
}
function settle(s) { // take the popped tiles away and let the rest fall
  const { gone, make } = s.pop, left = s.want.reduce((n, w) => n + w[1], 0); s.pop = null; for (const i of gone) { const k = kind(s.g[i]), q = s.want.findIndex(w => w[0] === k); if (q >= 0 && s.want[q][1] > 0) s.want[q][1]--; else s.water = Math.max(0, s.water - s.ease); s.g[i] = -1; } if (s.still && s.chain === 1 && s.want.reduce((n, w) => n + w[1], 0) === left) s.water = Math.min(1, s.water + .09); make.forEach(([i, v]) => { s.g[i] = v; });
  for (let x = 0; x < N; x++) { let y = N - 1; for (let q = N - 1; q >= 0; q--) { const i = q * N + x; if (s.g[i] < 0) continue; const j = y * N + x; if (j !== i) { s.g[j] = s.g[i]; s.g[i] = -1; s.off[j] = y - q; } y--; } for (let q = y; q >= 0; q--) { s.g[q * N + x] = next(s) % s.kinds; s.off[q * N + x] = y + 1; } }
}
const stir = s => { do { s.g = s.g.map(v => v >= LINE ? v : next(s) % s.kinds); } while (runs(s.g).length || !moves(s.g).length); s.off = Array(N * N).fill(1); s.stirred = 90; };
const start = p => ({ g: p.g.slice(), off: Array(N * N).fill(0), seed: p.seed, kinds: p.kinds, want: p.want.map(w => w.slice()), water: .04, rise: p.rise, ease: p.ease, pop: null, swap: null, t: 0, idle: 0, stirred: 0, chain: 0, still: p.still ? 1 : 0 });
const calm = s => !s.pop && !s.swap && !s.off.some(v => v > 0), won = (p, s) => s.want.every(w => w[1] <= 0), lost = (p, s) => !won(p, s) && s.water >= 1 && 'Glub! The duke got soaked. He\'s fine, but his wig isn\'t.';
function swap(s, a, b) { if (!calm(s) || !close(a, b)) return false; const ok = both(s.g, a, b) || runs(swapped(s.g, a, b)).length > 0; s.swap = { a, b, t: 0, ok }; s.idle = 0; return ok; }
function tick(p, s) {
  s.t++; if (s.stirred) s.stirred--; if (!won(p, s)) s.water = Math.min(1, s.water + s.rise);
  if (s.swap) { const m = s.swap; if (++m.t < (m.ok ? 8 : 16)) return; s.swap = null; if (!m.ok) return; const special = both(s.g, m.a, m.b); s.g = swapped(s.g, m.a, m.b); s.chain = 1; if (special) s.pop = { t: 0, gone: [...blast(s.g, [m.a, m.b])], make: [] }; else burst(s, [m.a, m.b]); return; }
  if (s.pop) { if (++s.pop.t >= 12) settle(s); return; }
  let falling = false; for (let i = 0; i < N * N; i++) if (s.off[i] > 0) { s.off[i] = Math.max(0, s.off[i] - .2); if (s.off[i] > 0) falling = true; else s.off[i] = 0; } if (falling) return;
  if (burst(s)) { s.chain++; return; } s.chain = 0; s.idle++; if (s.idle === 1 && !moves(s.g).length) stir(s);
}
/** How much a move helps right now. */
function worth(s, [a, b]) { const z = swapped(s.g, a, b), cells = both(s.g, a, b) ? [a, b] : runs(z).flatMap(r => r.cells); let v = 0; for (const i of blast(z, cells)) { const w = s.want.find(w => w[0] === kind(z[i])); v += w && w[1] > 0 ? 4 : 1; } return v + (cells.length > 3 ? 3 : 0); }
const best = s => moves(s.g).reduce((m, q) => { const v = worth(s, q); return v > m[0] ? [v, q] : m; }, [-1, null])[1];
function make(r, level) {
  const V = LV[level], seed = 1 + int(r, 2 ** 30), t = { seed, kinds: V.kinds, g: Array(N * N).fill(0) }; stir(t); const picks = ZOG.shuffle(r, range(V.kinds)), p = { g: t.g, seed: t.seed, kinds: V.kinds, want: V.goals.map((n, i) => [picks[i], n]), rise: 0, ease: 0 };
  const s = start(p); let wait = 0; while (!won(p, s) && s.t < 40000) { if (calm(s) && ++wait > 80) { const m = best(s); if (m) swap(s, m[0], m[1]); wait = 0; } tick(p, s); } // a steady player: one good move every second and a half or so
  if (!won(p, s)) return null; if (V.still) return Object.assign(p, { still: true }); p.time = Math.round(s.t / 60 * V.slack); p.rise = 1 / (p.time * 60); p.ease = .0012; return p;
}

/* ---------- Looks ---------- */
const DUKE = [['#5d2f7a', 'M-1.05 0Q-1.25-1.9-.6-2.3H.6Q1.25-1.9 1.05 0z'], ['#f3e6c8', 'M-.28-2.3H.28L.16 0H-.16z'], ['#ffc62e', oval(0, -1.7, .1) + oval(0, -1.2, .1) + oval(0, -.7, .1)], ['#fff', 'M-.72-2.15Q0-1.75.72-2.15L.62-2.45H-.62z'], ['#e9e4f2', oval(-.62, -2.9, .3, .42) + oval(.62, -2.9, .3, .42) + oval(0, -3.42, .62, .36)], ['#f2c49b', oval(0, -2.85, .55, .58)], ['#ffc62e', 'M-.5-3.55L-.6-4.15-.27-3.88 0-4.3.27-3.88.6-4.15.5-3.55z'], ['#e8918a', oval(0, -2.78, .1, .12)], ['#6b4a2b', 'M0-2.66Q-.3-2.8-.5-2.5-.2-2.42 0-2.56.2-2.42.5-2.5.3-2.8 0-2.66z']];
const MOOD = [[['#1d2440', oval(-.2, -2.98, .06, .08) + oval(.2, -2.98, .06, .08) + 'M-.18-2.42Q0-2.24.18-2.42L.14-2.46Q0-2.32-.14-2.46z']], [['#fff', oval(-.2, -3, .14, .16) + oval(.2, -3, .14, .16)], ['#1d2440', oval(-.2, -2.98, .06, .07) + oval(.2, -2.98, .06, .07) + oval(0, -2.4, .08, .07)]], [['#fff', oval(-.21, -3.02, .18, .2) + oval(.21, -3.02, .18, .2)], ['#1d2440', oval(-.21, -3, .05) + oval(.21, -3, .05) + oval(0, -2.36, .17, .13)]]];

ZOG.add({
  id: 'dampduke', name: 'Dampduke', kind: 'Save him with matches', arcade: true, noTime: true, unit: 'room',
  goal: 'The duke is stuck in a room that\'s filling with water, like in every ad with a trapped nobleman. Match the tiles his pump needs before it reaches his chin.',
  theme: { bg: '#3d2a5c', rise: '#553d7c', line: '#7a5fa8', text: '#f7f0ff', dim: '#cfbdea', hot: '#ffc62e', ink: '#2c1b45' },
  art: `<rect width="120" height="90" fill="#8a6bb8"/><path d="M0 0H120V12H0z" fill="#6d4f9c"/><path d="M96 14H120V28H96z" fill="#7c869c"/><path d="M96 20Q86 22 84 90H100Q100 40 104 28z" fill="#6fc3f0"/><g transform="translate(54 96) scale(19)">${svg([...DUKE, ...MOOD[1]])}</g><path d="M0 60q10-5 20 0t20 0 20 0 20 0 20 0 20 0V90H0z" fill="#3a9fe0" opacity=".72"/>`,
  rules: ['Swap two tiles next to each other to line up three or more of the same kind. Drag a tile, or tap one and then its neighbor.', 'The numbers at the top show which tiles the pump needs. Collect them all and the water drains away.', 'The water never stops rising. Matching tiles you <i>don\'t</i> need pushes it back a tiny bit.', 'Four in a row makes a <b>stripe</b> that clears a whole row or column. Five, or a corner, makes a <b>bomb</b>.', 'Swap two special tiles with each other and both go off.', 'If you\'re stuck for a few seconds, a possible move starts to glow.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, V_]) => [k, { name: V_.still ? 'No flood' : k[0].toUpperCase() + k.slice(1), little: !!V_.still, info: { calm: 'Water only rises when a match doesn\'t help', easy: 'Slow leak', medium: 'Steady leak', hard: 'Six kinds of tile', expert: 'Burst pipe', master: 'Seven kinds of tile', emperor: 'Four jobs and a flood' }[k] }])),
  make, start, won, lost, rate: (p, s, lv) => { const top = p.still ? .3 : Math.min(.9, 1.06 / LV[lv].slack), two = (top + 1) / 2; return [s.water <= top ? 3 : s.water <= two ? 2 : 1, `Keep the water under ${Math.round(top * 100)}% for all three stars.`]; },
  extra: (p, s) => `The water got ${Math.round(s.water * 100)}% of the way up. ${brag(p)}`, clock: (p, s) => p.still ? `${Math.round(s.water * 100)}%` : `${Math.max(0, Math.ceil((1 - s.water) * p.time))}s`,
  keys: 'The arrow keys go from tile to tile. Enter picks one up, and then an arrow key swaps it that way.',
  status(p, s) {
    const L = s.want.filter(w => w[1] > 0).map(([k, n]) => many(n, SHAPE[k], k === 5 ? 'pluses' : undefined)), at = s.water < .12 ? 'at his shoes' : s.water < .3 ? 'at his knees' : s.water < .5 ? 'at his belt' : s.water < .75 ? 'at his chest' : 'at his collar'; if (s.t && s.stirred) return 'No moves left, so the tiles were mixed up.'; if (!L.length) return 'The pump is running!';
    const list = L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}` : L[0]; return !s.t ? `Swap tiles to line up three. Collect ${list}.` : `${list[0].toUpperCase() + list.slice(1)} to go. Water ${at}${s.water > .75 && !p.still ? '! Hurry!' : '.'}`;
  },
  view(G) {
    const { p } = G, W = 10, TOP = 5.5, C = W / N, H = TOP + W; let said = '', clock = 0, sel = -1, moved = false, shown = G.s.water, wish = null, mine = 0;
    const tile = (c, v, x, y, z = 1, glow) => sprite(c, 'tile' + v + (glow ? 'g' : ''), [-.8, -.8, 1.6, 1.6], x, y, z, c => face(c, v, 0, 0, 1, glow)), face = (c, v, x, y, z, glow) => {
      const q = C * .46 * z, k = kind(v), sp = v & 24; c.fillStyle = glow ? '#fff' : 'rgba(0,0,0,.25)'; c.beginPath(); c.roundRect(x - q - (glow ? .07 : 0), y - q + (glow ? -.07 : .06), q * 2 + (glow ? .14 : 0), q * 2 + (glow ? .14 : 0), .3 * z); c.fill(); c.fillStyle = HUES[TINT[k]]; c.beginPath(); c.roundRect(x - q, y - q, q * 2, q * 2, .28 * z); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(x - q + .1, y - q + .08, q * 2 - .2, q * .7, .2 * z); c.fill();
      if (sp === LINE || sp === POST) { c.fillStyle = 'rgba(255,255,255,.9)'; for (const e of [-.36, .36]) if (sp === LINE) c.fillRect(x - q, y + e * z - .07, q * 2, .14); else c.fillRect(x + e * z - .07, y - q, .14, q * 2); } if (sp === BOMB) { c.fillStyle = '#1b1430'; c.beginPath(); c.arc(x, y, q * .86, 0, 7); c.fill(); }
      c.save(); c.translate(x, y); c.scale(.8 * z, .8 * z); c.fillStyle = sp === BOMB ? HUES[TINT[k]] : '#fff'; c.strokeStyle = 'rgba(27,20,48,.55)'; c.lineWidth = .07; const d = path(MARKS[k]); c.stroke(d); c.fill(d); c.restore();
    };
    const back = layer(W, H, c => { c.fillStyle = '#8a6bb8'; c.fillRect(0, 0, W, TOP); c.fillStyle = '#7d5eab'; for (let y = 0; y < 6; y++) for (let x = -1; x < 6; x++) c.fillRect(x * 2 + y % 2 + .04, y + .04, 1.92, .92); for (let i = 0; i < N * N; i++) { c.fillStyle = (i + Math.floor(i / N)) % 2 ? '#3a2659' : '#352252'; const [x, y] = xy(i); c.fillRect(x * C, TOP + y * C, C + .02, C + .02); } });
    const paint = sketch(G, W, H, c => {
      const s = G.s, dry = won(p, s); shown += ((dry ? 0 : s.water) - shown) * (dry ? .04 : .3); back(c);
      c.fillStyle = '#6fc3f0'; if (!dry) { c.beginPath(); c.moveTo(8.7, 1.75); c.quadraticCurveTo(7.9, 1.9, 7.75 + Math.sin(s.t * .3) * .05, TOP); c.lineTo(8.8, TOP); c.quadraticCurveTo(8.7, 3, 8.95, 2.3); c.fill(); } c.fillStyle = '#7c869c'; c.fillRect(8.9, 1.6, 1.2, .9); c.fillStyle = '#5d667a'; c.fillRect(8.6, 1.45, .4, 1.2);
      const scared = dry ? 0 : s.water > .7 ? 2 : s.water > .35 ? 1 : 0, shake = scared === 2 ? Math.sin(s.t * .9) * .05 : 0; stamp(c, DUKE, 5 + shake, TOP - .1, 1.02); stamp(c, MOOD[scared], 5 + shake, TOP - .1, 1.02);
      const lift = TOP - shown * 2.75; c.fillStyle = 'rgba(42,140,210,.68)'; c.beginPath(); c.moveTo(0, TOP); c.lineTo(0, lift); for (let x = 0; x <= 10; x += .5) c.lineTo(x, lift + Math.sin(x * 1.7 + s.t * .07) * .07); c.lineTo(10, TOP); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; for (let x = 0; x < 10; x += .5) c.fillRect(x, lift + Math.sin(x * 1.7 + s.t * .07) * .07 - .03, .5, .07);
      p.want.forEach(([k], i) => { const y = .85 + i * 1.35, n = s.want[i][1]; c.fillStyle = 'rgba(44,27,69,.8)'; c.beginPath(); c.roundRect(.2, y - .6, 2.75, 1.2, .35); c.fill(); tile(c, k, .92, y, .72); if (n) caption(c, n, 2.12, y, .8, '#fff', null); else { c.strokeStyle = '#8ff0a4'; c.lineWidth = .16; c.beginPath(); c.moveTo(1.8, y); c.lineTo(2.05, y + .25); c.lineTo(2.5, y - .28); c.stroke(); } });
      c.save(); c.beginPath(); c.rect(0, TOP, W, W); c.clip(); const tip = s.idle > 300 && !G.won ? best(s) : null;
      const lit = tip && Math.sin(s.idle * .12) > 0 ? tip : []; for (let i = 0; i < N * N; i++) {
        let [x, y] = xy(i), z = 1; y -= s.off[i]; if (s.swap && (i === s.swap.a || i === s.swap.b)) { const o = xy(i === s.swap.a ? s.swap.b : s.swap.a), m = s.swap, f = m.ok ? m.t / 8 : m.t < 8 ? m.t / 16 : (16 - m.t) / 16; x += (o[0] - x) * f; y += (o[1] - y) * f; }
        if (s.pop && s.pop.gone.includes(i)) z = Math.max(0, 1 - s.pop.t / 12) * 1.08; if (z > 0 && s.g[i] >= 0) tile(c, s.g[i], (x + .5) * C, TOP + (y + .5) * C, z, i === sel || lit.includes(i));
      }
      if (s.chain > 2) caption(c, `${s.chain - 1} in a row!`, W / 2, TOP + W / 2, 1.2, '#ffe27a'); c.restore(); if (dry && Math.abs(shown) > .01) requestAnimationFrame(paint);
      if (!go.going && !G.won && !lost(p, s)) { c.fillStyle = 'rgba(27,16,46,.86)'; c.fillRect(0, TOP + 4, W, 2); caption(c, s.t ? 'Paused. Tap to go on' : 'Tap to start', W / 2, TOP + 5, .85, '#fff', null); }
    });
    /** Swap now, or as soon as everything has landed, if those two tiles are still there. */
    const trade = (a, b) => { const s = G.s; sel = -1; if (calm(s)) swap(s, a, b); else wish = { s, a, b, was: [s.g[a], s.g[b]] }; };
    function step(dt) { clock += dt; const s = G.s; while (clock > 1 / 60) { clock -= 1 / 60; tick(p, s); if (sel >= 0 && s.g[sel] !== mine) sel = -1; if (wish && calm(s)) { const w = wish; wish = null; if (w.s === s && s.g[w.a] === w.was[0] && s.g[w.b] === w.was[1]) swap(s, w.a, w.b); } if (won(p, s) || lost(p, s)) { sel = -1; paint(); return G.check(); } } const n = Math.ceil((1 - s.water) * (p.time || 100)) + '|' + s.want.map(w => w[1]) + (s.stirred > 0); if (n !== said) { said = n; G.live(); } paint(); }
    const go = live(G, step, () => paint()), cell = (x, y) => y < TOP || y >= H || x < 0 || x >= W ? -1 : Math.floor((y - TOP) / C) * N + Math.floor(x / C);
    return {
      cursor: () => ({ rows: N, cols: N, y: TOP, cw: C, ch: C, i: 3, j: 3 }),
      key(k) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d || sel < 0 || !G.keys()) return false; const x = sel % N + d[0], y = Math.floor(sel / N) + d[1]; if (x >= 0 && y >= 0 && x < N && y < N) { trade(sel, y * N + x); G.point(x, y); paint(); } return true; },
      w: W, h: H, step, draw: paint,
      drag(x, y, x0, y0, first) { if (go.begin()) { moved = true; return true; } if (first) moved = false; if (moved) return true; const a = cell(x0, y0), dx = x - x0, dy = y - y0; if (a < 0 || Math.max(Math.abs(dx), Math.abs(dy)) < C * .4) return true; moved = true; const side = Math.abs(dx) > Math.abs(dy), b = a + (side ? Math.sign(dx) : Math.sign(dy) * N); if (b >= 0 && b < N * N && close(a, b)) trade(a, b); return true; }, drop() { moved = false; },
      tap(x, y) { if (go.begin()) return; const i = cell(x, y); if (i < 0) return; if (sel >= 0 && close(sel, i)) trade(sel, i); else { sel = sel === i ? -1 : i; mine = G.s.g[i]; } paint(); }
    };
  }
});
ZOG.get('dampduke').parts = { tick, swap, best, moves, calm, runs, won, lost, N };
}
