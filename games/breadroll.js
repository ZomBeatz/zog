/* Breadroll: a loaf of bread, one square wide and two long, tumbles over the kitchen tiles and has to drop into the toaster standing up. */
{
const { rng, int, pick, shuffle, many } = ZOG;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/* What a square can be. CRACKER breaks if the loaf stands up on it. PAT = a butter button that anything can press, JAR = a jam lid that only a standing loaf is heavy enough for, KNIFE cuts the loaf in two, and from BRIDGE on it's part of a wafer bridge. */
const GONE = 0, TILE = 1, CRACKER = 2, SLOT = 3, PAT = 10, JAR = 20, KNIFE = 30, BRIDGE = 40;
/* A position: [x, y, way] with way 0 = standing, 1 = lying along x, 2 = lying along y. When it's cut in two it's [x, y, 3, x2, y2, which one moves]. bits = which bridges are down. */
const cells = q => q[2] === 0 ? [[q[0], q[1]]] : q[2] === 1 ? [[q[0], q[1]], [q[0] + 1, q[1]]] : q[2] === 2 ? [[q[0], q[1]], [q[0], q[1] + 1]] : [[q[0], q[1]], [q[3], q[4]]];
const at = (p, x, y) => x < 0 || y < 0 || x >= p.w || y >= p.h ? GONE : p.t[y * p.w + x];
const firm = (p, bits, x, y) => { const t = at(p, x, y); return t >= BRIDGE ? !!(bits >> t - BRIDGE & 1) : t > 0; };
/** Where a push in direction d takes the loaf. */
function tumble(q, d) {
  const [x, y, w] = q, [dx, dy] = DIRS[d]; if (w === 3) { const n = q.slice(), k = q[5] ? 3 : 0; n[k] += dx; n[k + 1] += dy; return n; }
  if (w === 0) return dx ? [dx > 0 ? x + 1 : x - 2, y, 1] : [x, dy > 0 ? y + 1 : y - 2, 2]; if (w === 1) return dx ? [dx > 0 ? x + 2 : x - 1, y, 0] : [x, y + dy, 1]; return dy ? [x, dy > 0 ? y + 2 : y - 1, 0] : [x + dx, y, 2];
}
/** One move: gives the new { q, bits }, or null if the loaf would fall. */
function go(p, s, d) {
  let q = tumble(s.q, d), bits = s.bits; const C = cells(q), moved = q[2] === 3 ? [C[q[5]]] : C; if (!C.every(([x, y]) => firm(p, bits, x, y)) || q[2] === 3 && C[0][0] === C[1][0] && C[0][1] === C[1][1]) return null; if (q[2] === 0 && at(p, q[0], q[1]) === CRACKER) return null; if (q[2] !== 0 && p.t.length && moved.some(([x, y]) => at(p, x, y) === SLOT) && q[2] === 3) return null; // half a loaf would get lost in there
  for (const [x, y] of moved) { const t = at(p, x, y); if (t >= PAT && t < JAR) bits ^= 1 << t - PAT; else if (t >= JAR && t < KNIFE && q[2] === 0) bits ^= 1 << t - JAR; }
  if (bits !== s.bits && !C.every(([x, y]) => firm(p, bits, x, y))) return null; // it would pull the bridge away from under itself
  if (q[2] === 0 && at(p, q[0], q[1]) === KNIFE) q = [...p.cut, 3, ...p.cut2, 0].flat(); if (q[2] === 3) { const [a, b] = cells(q); if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1) q = a[1] === b[1] ? [Math.min(a[0], b[0]), a[1], 1] : [a[0], Math.min(a[1], b[1]), 2]; }
  return { q, bits };
}
const swap = s => s.q[2] === 3 ? { q: [...s.q.slice(0, 5), 1 - s.q[5]], bits: s.bits } : null;
const done = (p, s) => s.q[2] === 0 && at(p, s.q[0], s.q[1]) === SLOT;
const code = (p, s) => { const q = s.q, n = p.w * p.h, a = q[1] * p.w + q[0]; return (q[2] < 3 ? a * 3 + q[2] : n * 3 + (a * n + q[4] * p.w + q[3]) * 2 + q[5]) * 8 + s.bits; };
/** The shortest way home from s: a list of moves (0 to 3, or 4 for changing which half moves), or null. limit = give up after this many positions. */
function solve(p, s, limit = 9e4) {
  if (done(p, s)) return []; const was = new Map([[code(p, s), null]]); let edge = [s], n = 0; while (edge.length) { const next = []; for (const a of edge) for (let d = 0; d < 5; d++) { const b = d < 4 ? go(p, a, d) : swap(a); if (!b) continue; const k = code(p, b); if (was.has(k)) continue; was.set(k, [code(p, a), d]); if (done(p, b)) { const way = []; let c = k; while (was.get(c)) { const [e, m] = was.get(c); way.push(m); c = e; } return way.reverse(); } if (++n > limit) return null; next.push(b); } edge = next; } return null;
}
const steps = way => way.reduce((n, d) => n + (d < 4 ? 1 : 0), 0);
/** How many moves there are to choose from along the way: a long corridor isn't much of a puzzle. */
const forks = (p, s, way) => { let n = 0; for (const d of way) { let k = 0; for (let e = 0; e < 4; e++) if (go(p, s, e)) k++; if (k > 2) n++; s = d < 4 ? go(p, s, d) : swap(s); } return n; };

/* w h = size, walk = how far the loaf wanders to lay the floor, least most = moves in the shortest way, over = spare moves in the limited levels */
const LV = {
  easy: { name: 'Easy', info: 'Just tiles', w: 6, h: 7, walk: 22, least: 7, most: 12, tune: 40 },
  medium: { name: 'Medium', info: 'Crackers can\'t hold a standing loaf', w: 7, h: 8, walk: 34, least: 13, most: 20, cracker: .3, tune: 90 },
  hard: { name: 'Hard', info: 'Butter buttons move the bridges', w: 7, h: 9, walk: 42, least: 21, most: 34, cracker: .15, bridges: 1, tune: 140 },
  expert: { name: 'Expert', info: 'Jam lids, more bridges', w: 8, h: 10, walk: 54, least: 34, most: 60, cracker: .2, bridges: 2, jar: true, tune: 200 },
  master: { name: 'Master', info: 'A bread knife cuts the loaf in two', w: 8, h: 10, walk: 46, least: 30, most: 70, cracker: .15, bridges: 1, jar: true, knife: true, tune: 90 },
  l1: { name: 'Medium', info: 'Crackers, 2 spare moves', head: 'A set number of moves', like: 'medium', over: 2 },
  l2: { name: 'Hard', info: 'Bridges, 1 spare move', like: 'hard', over: 1 },
  l3: { name: 'Expert', info: 'Not a single spare move', like: 'expert', over: 0 }
};
/** Lays a floor by letting the loaf wander about, and then puts in whatever makes it hard. */
function floor(r, v) {
  const p = { w: v.w, h: v.h, t: new Array(v.w * v.h).fill(GONE) }, inside = q => cells(q).every(([x, y]) => x >= 0 && y >= 0 && x < v.w && y < v.h), key = (x, y) => y * v.w + x; let q = [int(r, v.w), v.h - 1 - int(r, 2), 0], last = -1; const from = q.slice(), path = [q]; let used = 1; p.t[key(q[0], q[1])] = TILE;
  for (let i = 0; i < v.walk || q[2] !== 0; i++) { if (i > v.walk + 40) return null; const L = [0, 1, 2, 3].filter(d => (d !== (last + 2) % 4 || r() < .1) && inside(tumble(q, d))); if (!L.length) return null; const fresh = L.filter(d => cells(tumble(q, d)).some(([x, y]) => !p.t[key(x, y)])), d = pick(r, fresh.length && r() < .45 ? fresh : L); q = tumble(q, d); last = d; path.push(q); for (const [x, y] of cells(q)) if (!p.t[key(x, y)]) { p.t[key(x, y)] = TILE; used++; } }
  if (used > v.w * v.h * .72) return null; const stood = new Set(path.filter(z => z[2] === 0).map(z => key(z[0], z[1]))), end = key(q[0], q[1]); if (end === key(from[0], from[1]) || Math.abs(q[1] - from[1]) + Math.abs(q[0] - from[0]) < 3) return null; p.from = from; p.t[end] = SLOT;
  const own = new Set([end, key(from[0], from[1])]); if (path.slice(0, -1).some(z => cells(z).some(([x, y]) => key(x, y) === end) && z[2] === 0)) return null;
  const spare = () => shuffle(r, p.t.map((t, i) => i).filter(i => p.t[i] === TILE && !own.has(i)));
  for (let b = 0; b < (v.bridges || 0); b++) { // a stretch of floor that's only there once its button has been pressed
    const L = spare(), jar = v.jar && b === 0, n = 2 + int(r, 2), i0 = L[0]; if (i0 === undefined) return null; const gap = [i0]; for (const i of L) if (gap.length < n && gap.some(g => Math.abs(g % v.w - i % v.w) + Math.abs((g / v.w | 0) - (i / v.w | 0)) === 1)) gap.push(i); for (const i of gap) { p.t[i] = BRIDGE + b; own.add(i); } const but = spare().find(i => !jar || stood.has(i)); if (but === undefined) return null; p.t[but] = (jar ? JAR : PAT) + b; own.add(but);
  }
  if (v.knife) { const L = spare(), k = L.find(i => stood.has(i)); if (k === undefined) return null; const z = L.filter(i => i !== k), a = z[0], b = z.find(i => Math.abs(i % v.w - a % v.w) + Math.abs((i / v.w | 0) - (a / v.w | 0)) > 3); if (b === undefined) return null; p.t[k] = KNIFE; p.cut = [a % v.w, a / v.w | 0]; p.cut2 = [b % v.w, b / v.w | 0]; own.add(k).add(a).add(b); }
  if (v.cracker) for (const i of spare()) if (r() < (stood.has(i) ? v.cracker * .5 : v.cracker)) p.t[i] = CRACKER;
  return p;
}
const first = p => ({ q: p.from.slice(), bits: 0 });
/** Does every special square matter? Without the button (or the knife) there'd have to be no way, or a longer one. */
function needed(p, v, way) { for (let i = 0; i < p.t.length; i++) if (p.t[i] >= PAT && p.t[i] < BRIDGE) { const z = { ...p, t: p.t.slice() }; z.t[i] = TILE; const w = solve(z, first(z)); if (w && steps(w) <= steps(way)) return false; } return true; }
/** Takes a board that works and changes it square by square, keeping whatever makes the way longer and gives more to choose from. */
async function hone(r, p, v, breathe) {
  const rate = q => { const way = solve(q, first(q)); if (!way) return null; const n = steps(way); return { way, n, z: n > v.most ? -1 : n + forks(q, first(q), way) * .8 - q.t.filter(t => t === CRACKER).length * .12 }; }; let now = rate(p); if (!now || now.z < 0) return null;
  for (let i = 0; i < v.tune; i++) {
    if (i % 6 === 5) await breathe(); const t = p.t.slice(), k = int(r, t.length), x = k % p.w, y = k / p.w | 0; if (x === p.from[0] && y === p.from[1] || p.cut && (x === p.cut[0] && y === p.cut[1] || x === p.cut2[0] && y === p.cut2[1])) continue;
    if (t[k] === GONE) { if (!DIRS.some(([a, b]) => at(p, x + a, y + b))) continue; t[k] = TILE; } else if (t[k] === TILE) t[k] = v.cracker && r() < v.cracker + .15 ? CRACKER : GONE; else if (t[k] === CRACKER) t[k] = r() < .5 ? TILE : GONE; else if (t[k] !== KNIFE) { const j = int(r, t.length); if (t[j] !== TILE && t[j] !== GONE || j === p.from[1] * p.w + p.from[0]) continue; if (t[j] === GONE && !DIRS.some(([a, b]) => at(p, j % p.w + a, (j / p.w | 0) + b))) continue; t[j] = t[k]; t[k] = TILE; } else continue;
    const q = { ...p, t }, z = rate(q); if (z && z.z >= now.z && !(v.knife && !z.way.includes(4))) { p = q; now = z; }
  }
  // whatever can't be reached, or doesn't help, goes
  const seen = new Set(), was = new Set([code(p, first(p))]); let edge = [first(p)]; while (edge.length) { const next = []; for (const a of edge) { for (const [x, y] of cells(a.q)) seen.add(y * p.w + x); for (let d = 0; d < 5; d++) { const e = d < 4 ? go(p, a, d) : swap(a), c = e && code(p, e); if (e && !was.has(c)) { was.add(c); next.push(e); } } } edge = next; if (was.size > 6e4) break; }
  p.t = p.t.map((t, i) => seen.has(i) || t >= BRIDGE ? t : GONE); now = rate(p); return now && now.n >= v.least && now.n <= v.most && needed(p, v, now.way) && (!v.knife || now.way.includes(4)) ? { p, ...now } : null;
}
async function make(r, lv, breathe) {
  const L0 = LV[lv], v = L0.like ? LV[L0.like] : L0; let best = null; for (let i = 0; i < 300 && !best; i++) { if (i % 4 === 3) await breathe(); const p = floor(r, v), way = p && solve(p, first(p)); if (!way || steps(way) < v.least * .4 || v.knife && !way.includes(4)) continue; const q = await hone(r, p, v, breathe); if (q) best = Object.assign(q.p, { par: q.n }); }
  if (!best) return null; if (L0.like) best.most = best.par + L0.over; let x0 = 99, y0 = 99, x1 = 0, y1 = 0; best.t.forEach((t, i) => { if (t) { x0 = Math.min(x0, i % v.w); x1 = Math.max(x1, i % v.w); y0 = Math.min(y0, i / v.w | 0); y1 = Math.max(y1, i / v.w | 0); } }); // cut off empty edges
  const w = x1 - x0 + 1, h = y1 - y0 + 1, t = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t.push(best.t[(y + y0) * v.w + x + x0]); const mv = q => q && [q[0] - x0, q[1] - y0, ...q.slice(2)]; return { w, h, t, from: mv(best.from), cut: mv(best.cut), cut2: mv(best.cut2), par: best.par, most: best.most };
}
const start = p => ({ ...first(p), n: 0 }), won = (p, s) => done(p, s), WAY = ['right', 'down', 'left', 'up'], TOAST = ['Golden brown!', 'Ding!', 'Breakfast is served!', 'Crispy!', 'Toast!'];
let known = null; // the way that's already been found, so one hint follows on from the last
const next = (p, s) => { const k = code(p, s); if (known && known.p === p && known.at[k] !== undefined) return known.way.slice(known.at[k]); const way = solve(p, s, 16e4); if (!way) return null; known = { p, way, at: {} }; let q = s; way.forEach((d, i) => { known.at[code(p, q)] = i; q = d < 4 ? go(p, q, d) : swap(q); }); return way; };
const push = (p, s, d) => { const q = go(p, s, d); if (!q) return false; s.q = q.q; s.bits = q.bits; s.n++; return true; };

/* ---------- Drawing ---------- */
const AX = .95, BX = .2, AY = .78, BY = .13, UP = .78, flat = (x, y, z = 0) => [AX * x - BX * y, AY * y + BY * x - UP * z], JAMS = ['#e0455a', '#3d84e0'], DARK = ['#9c2436', '#2257a8'];
const { caption, dot } = ZOG, TAU = Math.PI * 2;
/* The six sides of a box, each with its corners in order as seen from outside. Corners are numbered x + 2y + 4z. */
const SIDES = [[[4, 5, 7, 6], 2, 1], [[2, 0, 1, 3], 2, 0], [[6, 7, 3, 2], 1, 1], [[5, 4, 0, 1], 1, 0], [[7, 5, 1, 3], 0, 1], [[4, 6, 2, 0], 0, 0]];
function view(G) {
  const { p } = G, slab = .2, C = [[0, 0], [p.w, 0], [0, p.h], [p.w, p.h]].map(([x, y]) => flat(x, y)), x0 = Math.min(...C.map(q => q[0])) - .35, x1 = Math.max(...C.map(q => q[0])) + .35, y0 = Math.min(...C.map(q => q[1])) - 1.75, y1 = Math.max(...C.map(q => q[1])) + .55, W = x1 - x0, H = y1 - y0, still = ZOG.still(), now = () => frame || performance.now(); let frame = 0; // while drawing, the time this picture is meant for
  let anim = null, seen = null, raf = 0, shake = null, flipT = 0, flipped = 0, anchor = null, drops = 0; const S = () => G.s, say = t => { G.say = t; const h = G.hint; G.live(); G.hint = h; };
  const poly = (c, P, col, edge, w) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(); } };
  const quad = (x, y, w, h, z = 0) => [flat(x, y, z), flat(x + w, y, z), flat(x + w, y + h, z), flat(x, y + h, z)];
  /** A shape lying on top of a square, in the square's own units. */
  const lay = (c, x, y, z, draw) => { const [a, b] = flat(x, y, z); c.save(); c.transform(AX, BY, -BX, AY, a, b); draw(c); c.restore(); };
  const plate = (c, x, y, top, side, dark, z = 0) => { const m = .035, a = x + m, b = y + m, e = 1 - m * 2; poly(c, [flat(a, b + e, z), flat(a + e, b + e, z), flat(a + e, b + e, z - slab), flat(a, b + e, z - slab)], side); poly(c, [flat(a + e, b, z), flat(a + e, b + e, z), flat(a + e, b + e, z - slab), flat(a + e, b, z - slab)], dark); poly(c, quad(a, b, e, e, z), top); };
  const round = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  function tile(c, x, y, s, u) {
    const t = at(p, x, y); if (!t) return; if (t >= BRIDGE) {
      const k = t - BRIDGE, down = !!(s.bits >> k & 1), z = (flipped >> k & 1) ? down ? u : 1 - u : down ? 1 : 0; if (z < 1) lay(c, x, y, -.1, k1 => { k1.strokeStyle = JAMS[k]; k1.lineWidth = .05; k1.setLineDash([.14, .12]); k1.globalAlpha = .75 * (1 - z); k1.beginPath(); k1.roundRect(.1, .1, .8, .8, .1); k1.stroke(); k1.setLineDash([]); k1.globalAlpha = 1; });
      if (z > 0) { c.globalAlpha = Math.min(1, z * 1.5); plate(c, x, y, '#e9b368', '#b9792f', '#9c6122', (1 - z) * -.9); lay(c, x, y, (1 - z) * -.9, k1 => { k1.strokeStyle = '#c4853b'; k1.lineWidth = .045; k1.beginPath(); for (const v of [.27, .5, .73]) { k1.moveTo(v, .08); k1.lineTo(v, .92); k1.moveTo(.08, v); k1.lineTo(.92, v); } k1.stroke(); k1.strokeStyle = JAMS[k]; k1.lineWidth = .08; k1.beginPath(); k1.roundRect(.09, .09, .82, .82, .06); k1.stroke(); }); c.globalAlpha = 1; } return;
    }
    if (t === CRACKER) { plate(c, x, y, '#f3cd84', '#cf9a49', '#b27f33'); lay(c, x, y, 0, k => { k.strokeStyle = '#d9a550'; k.lineWidth = .05; k.beginPath(); k.roundRect(.1, .1, .8, .8, .12); k.stroke(); k.fillStyle = '#b8803a'; for (const [a, b] of [[.3, .3], [.7, .3], [.5, .5], [.3, .7], [.7, .7]]) { k.beginPath(); k.arc(a, b, .05, 0, TAU); k.fill(); } k.strokeStyle = '#b8803a'; k.lineWidth = .025; k.beginPath(); k.moveTo(.04, .56); k.lineTo(.16, .5); k.lineTo(.22, .58); k.moveTo(.6, .96); k.lineTo(.56, .86); k.lineTo(.64, .8); k.stroke(); }); return; }
    if (t === SLOT) { plate(c, x, y, '#cfd8e2', '#8695a6', '#6d7c8e'); lay(c, x, y, 0, k => { round(k, .06, .06, .88, .88, .16, '#e7edf3'); round(k, .16, .16, .68, .68, .1, '#3a1710'); const g = k.createRadialGradient(.5, .5, .04, .5, .5, .46); g.addColorStop(0, '#ff9a3c'); g.addColorStop(1, 'rgba(214,60,20,.15)'); k.fillStyle = g; k.fillRect(.18, .18, .64, .64); k.strokeStyle = '#ffcf6b'; k.lineWidth = .035; k.beginPath(); for (const v of [.3, .5, .7]) { k.moveTo(v, .2); k.lineTo(v, .8); } k.stroke(); }); return; }
    const odd = x + y & 1; plate(c, x, y, odd ? '#e3f0ec' : '#fbf8ee', '#a8c3bd', '#8dada6'); if (t >= PAT && t < JAR) lay(c, x, y, 0, k => { const g = t - PAT; k.fillStyle = JAMS[g]; k.beginPath(); k.arc(.5, .5, .38, 0, TAU); k.fill(); k.fillStyle = '#fff'; k.beginPath(); k.arc(.5, .5, .31, 0, TAU); k.fill(); round(k, .32, .36, .36, .32, .05, '#e2ab22'); round(k, .32, .31, .36, .32, .05, '#ffdc54'); round(k, .36, .35, .16, .06, .03, '#fff3b0'); });
    else if (t >= JAR && t < KNIFE) { const g = t - JAR; lay(c, x, y, 0, k => { k.fillStyle = DARK[g]; k.beginPath(); k.arc(.5, .53, .4, 0, TAU); k.fill(); k.fillStyle = JAMS[g]; k.beginPath(); k.arc(.5, .48, .4, 0, TAU); k.fill(); k.save(); k.clip(); k.fillStyle = 'rgba(255,255,255,.5)'; for (const v of [.18, .42, .66]) { k.fillRect(v, 0, .12, 1); k.fillRect(0, v, 1, .12); } k.restore(); k.strokeStyle = DARK[g]; k.lineWidth = .05; k.beginPath(); k.arc(.5, .48, .39, 0, TAU); k.stroke(); }); }
    else if (t === KNIFE) lay(c, x, y, 0, k => { k.strokeStyle = '#7b93a0'; k.lineWidth = .04; k.setLineDash([.1, .08]); k.beginPath(); k.moveTo(.5, .06); k.lineTo(.5, .94); k.stroke(); k.setLineDash([]); k.save(); k.translate(.5, .5); k.rotate(-.7); round(k, -.44, -.09, .56, .17, .06, '#aebccb'); round(k, -.44, -.09, .56, .09, .05, '#e6edf4'); round(k, .1, -.07, .34, .13, .05, '#8a4b2a'); k.restore(); });
    if (p.cut && t !== KNIFE) [p.cut, p.cut2].forEach((q, i) => { if (q[0] === x && q[1] === y) lay(c, x, y, 0, k => { k.strokeStyle = 'rgba(90,120,130,.55)'; k.lineWidth = .04; k.setLineDash([.09, .08]); k.beginPath(); k.roundRect(.2, .2, .6, .6, .1); k.stroke(); k.setLineDash([]); }); });
  }
  const BIG = { 0: [1, 1, 2], 1: [2, 1, 1], 2: [1, 2, 1] };
  /** A piece of bread: a box at x y, turned by u (0 to 1) in direction d. long = which way it's long, or 3 for half a loaf. */
  function bread(c, x, y, size, long, d, u, look, sink = 0) {
    const m = .06, z1 = Math.max(.02, size[2] - m - sink), a = u * Math.PI / 2, co = Math.cos(a), si = Math.sin(a), [dx, dy] = d === undefined ? [0, 0] : DIRS[d], P = []; for (let i = 0; i < 8; i++) {
      let X = x + (i & 1 ? size[0] - m : m), Y = y + (i & 2 ? size[1] - m : m), Z = i & 4 ? z1 : 0; if (u) { const e = dx ? dx > 0 ? x + size[0] : x : dy > 0 ? y + size[1] : y, v = dx ? (X - e) * dx : (Y - e) * dy, v2 = v * co + Z * si, z2 = -v * si + Z * co; if (dx) X = e + v2 * dx; else Y = e + v2 * dy; Z = z2; } P.push([X, Y, Z]);
    }
    const Q = P.map(q => flat(...q)), list = []; for (const [id, axis] of SIDES) { const q = id.map(i => Q[i]); let area = 0; for (let i = 0; i < 4; i++) { const a1 = q[i], b1 = q[(i + 1) % 4]; area += a1[0] * b1[1] - b1[0] * a1[1]; } if (area <= .02) continue; const mid = id.reduce((n, i) => [n[0] + P[i][0] / 4, n[1] + P[i][1] / 4, n[2] + P[i][2] / 4], [0, 0, 0]), e1 = P[id[1]].map((v, i) => v - P[id[0]][i]), e2 = P[id[3]].map((v, i) => v - P[id[0]][i]), nz = Math.abs(e1[0] * e2[1] - e1[1] * e2[0]), nx = Math.abs(e1[1] * e2[2] - e1[2] * e2[1]), ny = Math.abs(e1[2] * e2[0] - e1[0] * e2[2]), s = nx + ny + nz || 1; list.push({ q, axis, mid, top: nz / s, front: ny / s, right: nx / s }); }
    // the shadow on the floor
    const low = P.map(q => [q[0], q[1]]), sx = Math.min(...low.map(q => q[0])), ex = Math.max(...low.map(q => q[0])), sy = Math.min(...low.map(q => q[1])), ey = Math.max(...low.map(q => q[1])); poly(c, quad(sx + .06, sy + .08, ex - sx + .06, ey - sy + .06), 'rgba(40,50,60,.2)');
    list.sort((a1, b1) => a1.mid[1] + a1.mid[0] * .2 + a1.mid[2] * .3 - b1.mid[1] - b1.mid[0] * .2 - b1.mid[2] * .3); const mix = (f, A) => { const L = f.top * 1.06 + f.front * .88 + f.right * .72; return `rgb(${A.map(v => Math.min(255, v * L) | 0).join()})`; };
    for (const f of list) { const end = long === 3 ? f.axis === (look.axis ?? 2) : f.axis === long, crust = mix(f, look.dim ? [196, 160, 118] : [214, 142, 68]); poly(c, f.q, crust, crust, .1); const cx = f.q.reduce((n, q) => n + q[0] / 4, 0), cy = f.q.reduce((n, q) => n + q[1] / 4, 0), inn = k => f.q.map(([a1, b1]) => [cx + (a1 - cx) * k, cy + (b1 - cy) * k]); if (end) poly(c, inn(.78), mix(f, look.dim ? [232, 218, 192] : [250, 232, 194]), mix(f, look.dim ? [232, 218, 192] : [250, 232, 194]), .08);
      else { const L = (i, j) => [f.q[0][0] + (f.q[1][0] - f.q[0][0]) * i + (f.q[3][0] - f.q[0][0]) * j, f.q[0][1] + (f.q[1][1] - f.q[0][1]) * i + (f.q[3][1] - f.q[0][1]) * j], w1 = Math.hypot(f.q[1][0] - f.q[0][0], f.q[1][1] - f.q[0][1]), w2 = Math.hypot(f.q[3][0] - f.q[0][0], f.q[3][1] - f.q[0][1]); if (f.top > .6) { c.strokeStyle = mix(f, look.dim ? [216, 184, 140] : [240, 184, 108]); c.lineWidth = .08; const n = Math.max(w1, w2) > 1.4 ? 3 : 2; for (let i = 0; i < n; i++) { const v = (i + .5) / n, A = w1 > w2 ? L(v - .06, .25) : L(.25, v - .06), B = w1 > w2 ? L(v + .06, .75) : L(.75, v + .06); c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); } } } }
    // two eyes and a smile on whichever side looks at you
    const f = list.filter(q => q.front > .5).pop(), open = sink ? 1 : Math.max(0, Math.abs(1 - 2 * u)); if (f && !(sink > 1.1)) { const cx = f.q.reduce((n, q) => n + q[0] / 4, 0), top = Math.min(...f.q.map(q => q[1])), bot = Math.max(...f.q.map(q => q[1])), cy = top + (bot - top) * (bot - top > 1.2 ? .34 : .5), z = .1; for (const sgn of [-1, 1]) { if (look.sleep || open < .25) { c.strokeStyle = '#4a2410'; c.lineWidth = .045; c.beginPath(); c.arc(cx + sgn * .17, cy - .04, .075, .2, Math.PI - .2); c.stroke(); } else { c.fillStyle = '#2b1408'; c.beginPath(); c.ellipse(cx + sgn * .17, cy, z * .85, z * 1.15 * open, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + sgn * .17 - .025, cy - .045 * open, .03, 0, TAU); c.fill(); } } if (!look.sleep) { c.strokeStyle = '#4a2410'; c.lineWidth = .045; c.beginPath(); c.arc(cx, cy + .06, .08, .3, Math.PI - .3); c.stroke(); c.fillStyle = 'rgba(232,96,80,.4)'; for (const sgn of [-1, 1]) { c.beginPath(); c.ellipse(cx + sgn * .3, cy + .1, .06, .04, 0, 0, TAU); c.fill(); } } }
  }
  const paint = ZOG.sketch(G, W, H, c => {
    const s = S(), t = now(), u = anim ? Math.max(0, Math.min(1, (t - anim.t) / anim.ms)) : 1, e = u * u * (3 - 2 * u), b = flipped ? Math.max(0, Math.min(1, (t - flipT) / 260)) : 1; c.clearRect(0, 0, W, H); c.save(); c.translate(-x0, -y0); const wob = shake && t > shake.t && t - shake.t < 220 ? Math.sin((t - shake.t) / 220 * Math.PI) * .12 : 0;
    const order = []; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) order.push([x, y]); for (const [x, y] of order) tile(c, x, y, s, b);
    const h = G.hint && G.hint.d !== undefined && !anim ? G.hint.d : -1; if (h >= 0 && h < 4) { const q = tumble(s.q, h); for (const [x, y] of q[2] === 3 ? [cells(q)[q[5]]] : cells(q)) lay(c, x, y, 0, k => { k.strokeStyle = '#e0315a'; k.lineWidth = .09; k.beginPath(); k.roundRect(.1, .1, .8, .8, .14); k.stroke(); }); }
    if (s.q[2] === 3 || anim && anim.q[2] === 3) { const Z = anim && anim.q[2] === 3 ? anim.q : s.q, L = cells(Z).map((q, i) => ({ q, i })).sort((a, d) => a.q[1] - d.q[1] || a.q[0] - d.q[0]); for (const { q, i } of L) { const on = Z[5] === i, roll = anim && anim.q[2] === 3 && on; if (on && !roll) lay(c, q[0], q[1], 0, k => { k.strokeStyle = '#e0315a'; k.lineWidth = .07; k.beginPath(); k.roundRect(-.04, -.04, 1.08, 1.08, .16); k.stroke(); }); bread(c, q[0], q[1], [1, 1, 1], 3, roll ? anim.d : undefined, roll ? e : 0, { dim: !on, sleep: !on }); } }
    else { const Z = anim ? anim.q : s.q, w = Z[2], sink = done(p, s) && !anim ? Math.min(1.75, (t - drops) / 420 * 1.75) : 0, ox = shake && shake.d !== undefined ? DIRS[shake.d][0] * wob : 0, oy = shake && shake.d !== undefined ? DIRS[shake.d][1] * wob : 0; bread(c, Z[0] + ox, Z[1] + oy, BIG[w], w === 0 ? 2 : w - 1, anim ? anim.d : undefined, anim ? e : 0, {}, still && sink ? 1.75 : sink); if (sink > 1) { const [a, d] = flat(s.q[0] + .5, s.q[1] + .5, 1.3); for (let i = 0; i < 7; i++) { const v = -Math.PI * (i + .5) / 7, r = .55 + (sink - 1) * .5; c.strokeStyle = '#ffb03a'; c.lineWidth = .08; c.beginPath(); c.moveTo(a + Math.cos(v) * r, d + .5 + Math.sin(v) * r); c.lineTo(a + Math.cos(v) * (r + .25), d + .5 + Math.sin(v) * (r + .25)); c.stroke(); } } }
    c.restore(); const left = p.most ? p.most - s.n : 0; if (p.most) { const z = Math.min(.8, W / 8); caption(c, String(Math.max(0, left)), W - .25 - z * .6, .5, z, left ? '#7a3412' : '#c4212f', '#fff6e2'); caption(c, 'moves left', W - .35 - z * 1.3 - ZOG.girth('moves left') * z * .5, .52, z * .5, '#7a3412', null, 'left'); }
  });
  const cv = G.el.firstChild; function loop(at) { raf = 0; if (!G.el.contains(cv)) return; const t = frame = at; if (anim && t >= anim.t + anim.ms) { anim = null; if (done(p, S())) drops = t; } if (flipped && t - flipT > 260) flipped = 0; if (shake && t - shake.t > 220) shake = null; paint(); frame = 0; if (anim || flipped || shake || drops && done(p, S()) && t - drops < 500) raf = requestAnimationFrame(loop); } const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  if (p.cut) { G.pad.innerHTML = '<button class="key" style="font-weight:700">Move the other half</button>'; G.pad.firstChild.onclick = () => change(); }
  const spent = () => p.most && S().n >= p.most;
  function move(d) { if (G.won) return; if (spent()) return say('You\'re out of moves. Undo a few and try another way.'); const s = S(), q = go(p, s, d); G.say = ''; if (!q) { if (!still) { shake = { d, t: now() }; kick(); } const z = tumble(s.q, d); return say(z[2] === 0 && at(p, z[0], z[1]) === CRACKER ? 'That cracker would break under a standing loaf.' : z[2] === 3 && cells(z).some(([x, y]) => at(p, x, y) === SLOT) ? 'Half a loaf would get lost in there. Put it back together first.' : cells(z).every(([x, y]) => firm(p, s.bits, x, y)) ? 'That would pull the bridge out from under the loaf.' : 'The loaf would fall off there.'); } G.hint = null; G.commit(s1 => { push(p, s1, d); }); }
  function change() { if (G.won) return; if (S().q[2] !== 3) return say('The loaf is in one piece. Stand it on the knife to cut it.'); G.say = ''; G.hint = null; G.commit(s => { s.q = swap(s).q; }); }
  const toward = (vx, vy) => { let best = 0, z = -9; DIRS.forEach(([x, y], d) => { const [a, b] = flat(x, y), v = (a * vx + b * vy) / Math.hypot(a, b); if (v > z) { z = v; best = d; } }); return best; };
  return {
    w: W, h: H,
    draw() {
      const s = S(), k = JSON.stringify([s.q, s.bits, s.n]); if (k !== (seen && seen.k)) { if (seen && !still && s.n === seen.n + 1) for (let d = 0; d < 4; d++) { const q = go(p, seen, d); if (q && JSON.stringify([q.q, q.bits]) === JSON.stringify([s.q, s.bits])) { anim = { q: seen.q, d, t: now(), ms: 150 }; break; } } else anim = null; if (seen && seen.bits !== s.bits) { flipped = seen.bits ^ s.bits; flipT = now(); } if (seen) G.say = ''; seen = { k, q: s.q.slice(), bits: s.bits, n: s.n }; if (done(p, s) && !anim) drops = now(); } if (p.cut) G.pad.firstChild.disabled = G.won || s.q[2] !== 3; paint(); kick();
    },
    tap(x, y) { const s = S(), C = cells(s.q), P = C.map(([a, b]) => flat(a + .5, b + .5, .3)).map(([a, b]) => [a - x0, b - y0]); if (s.q[2] === 3) { const o = 1 - s.q[5]; if (Math.hypot(P[o][0] - x, P[o][1] - y) < .75) return change(); } const m = s.q[2] === 3 ? P[s.q[5]] : [P.reduce((n, q) => n + q[0] / P.length, 0), P.reduce((n, q) => n + q[1] / P.length, 0)], vx = x - m[0], vy = y - m[1]; if (Math.hypot(vx, vy) > .5) move(toward(vx, vy)); },
    drag(x, y, a, b, isNew) { if (isNew) anchor = { x: a, y: b, n: 0 }; if (!anchor || G.won) return true; const vx = x - anchor.x, vy = y - anchor.y, far = Math.hypot(vx, vy); if (far > (anchor.n ? 1.5 : .55)) { anchor = { x, y, n: anchor.n + 1 }; move(toward(vx, vy)); } return true; }, drop() { anchor = null; },
    key(k) { const d = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 }[k]; if (d !== undefined) { move(d); return true; } if (k === ' ' && S().q[2] === 3) { change(); return true; } return false; }
  };
}
const status = (p, s, G) => G && G.say || (s.q[2] === 3 ? 'The loaf is in two halves. Bring them back together, side by side.' : !s.n ? 'Swipe to tumble the loaf. It has to land standing in the toaster.' : p.most ? `${many(p.most - s.n, 'move')} left.` : `${many(s.n, 'move')} so far. It takes at least ${p.par}.`);
function hint(p, s) { const way = next(p, s), left = p.most ? p.most - s.n : 1e9; if (p.most && left <= 0) return { text: 'You\'re out of moves. Undo a few and try another way.', lost: true }; if (!way || steps(way) > left) return { text: way ? `There's no way to finish with ${many(left, 'move')} left. Undo a few and try another way.` : 'There\'s no way to the toaster from here. Undo a few and try another way.', lost: true }; const d = way[0]; return d === 4 ? { text: 'Now move the other half.', label: 'Change over', d, act: z => { z.q = swap(z).q; } } : { text: `Tumble it ${WAY[d]}.${way.length > 1 ? ` ${many(steps(way), 'move')} to go.` : ' And that\'s it!'}`, label: 'Do it', d, act: z => { push(p, z, d); } }; }
ZOG.add({
  id: 'breadroll', name: 'Breadroll', kind: 'Tumble a loaf', unit: 'kitchen', tags: ['Limited'],
  goal: 'It\'s breakfast time, and this loaf wants to be toast. Tumble it across the kitchen and drop it into the toaster, standing up.',
  theme: { bg: '#fdeed3', rise: '#f7dcae', line: '#d9a35e', text: '#47230f', dim: '#7d4c28', hot: '#c4311f', ink: '#ffffff' },
  art: '<rect width="120" height="90" fill="#bfe3df"/><path d="M0 52L120 40V90H0z" fill="#e3f0ec"/><path d="M0 52L30 49 22 90H0zM58 46.200L88 43.200 86 90H50z" fill="#fbf8ee"/><path d="M0 70L120 60" stroke="#a8c3bd" stroke-width="1.500"/><g transform="translate(84 47)"><path d="M-20 4Q-20-14-4-14H12Q26-14 26 4V24Q26 28 22 28H-16Q-20 28-20 24z" fill="#8695a6"/><path d="M-20 4Q-20-10-4-10H12Q26-10 26 4V24Q26 28 22 28H-16Q-20 28-20 24z" fill="#cfd8e2"/><path d="M-11-10H17V-6H-11z" fill="#3a1710"/><path d="M-9-10H15V-8H-9z" fill="#ff9a3c"/><path d="M26 4h5v6h-5z" fill="#3a1710"/></g><g transform="translate(36 44) rotate(-16)"><path d="M-22-14Q-24-24-14-24H14Q24-24 22-14V12Q22 16 18 16H-18Q-22 16-22 12z" fill="#b8742f"/><path d="M-22-14Q-24-22-14-22H14Q24-22 22-14V8Q22 12 18 12H-18Q-22 12-22 8z" fill="#d68e44"/><path d="M-13-20l4 6M-1-20l4 6M11-20l4 6" stroke="#f0b86c" stroke-width="3" stroke-linecap="round"/><ellipse cx="-7" cy="-3" rx="2.600" ry="3.600" fill="#2b1408"/><ellipse cx="7" cy="-3" rx="2.600" ry="3.600" fill="#2b1408"/><circle cx="-7.800" cy="-4.500" r="1" fill="#fff"/><circle cx="6.200" cy="-4.500" r="1" fill="#fff"/><path d="M-3 2q3 4 6 0" fill="none" stroke="#4a2410" stroke-width="1.600" stroke-linecap="round"/><path d="M-13 2h3M10 2h3" stroke="#e86050" stroke-width="2.400" stroke-linecap="round" opacity=".6"/></g><path d="M14 66q-5 6-3 12M24 70q-4 5-3 10" fill="none" stroke="#7aa8a2" stroke-width="2" stroke-linecap="round"/><path d="M62 20q8-10 18-4" fill="none" stroke="#47230f" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 5"/>',
  keys: 'Arrow keys or WASD tumble the loaf, and space switches between two halves.',
  rules: ['Swipe to tumble the loaf over its edge. It\'s one square wide and two long, so sometimes it stands and sometimes it lies down.', 'It has to land <b>standing</b> in the glowing toaster. It never falls off the edge: it just won\'t go there.', '<b>Crackers</b> hold a loaf that\'s lying down, but not one that\'s standing.', '<b>Butter buttons</b> move the bridge of the same color, whichever way the loaf touches them. <b>Jam lids</b> only work when the loaf stands on them. Press again and the bridge goes back.', 'The <b>bread knife</b> cuts a standing loaf in two. Tap the other half, or use the button, to change which one moves. Put them side by side and they\'re whole again.', 'In the set-moves kitchens you only get a few spare moves, or none at all.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head }])), make, start, won, status, hint, view, rev: 1,
  rate: (p, s) => [s.n <= p.par ? 3 : s.n <= p.par * 1.25 + 1 ? 2 : 1, 'Find the shortest way for all three stars.'],
  extra: (p, s) => `${TOAST[(p.par + p.w) % 5]} ${s.n <= p.par ? `${many(s.n, 'move')}, the shortest way there is!` : `${many(s.n, 'move')}. The shortest way takes ${p.par}.`}`
});
ZOG.get('breadroll').parts = { LV, make, solve, go, swap, done, first, steps, forks, cells };
}
