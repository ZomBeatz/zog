/* Screwloose: a robot got screwed shut behind a pile of plates. Take the screws out, sort them by color into toolboxes, and let the plates drop. */
{
const { range, int, rng, pick, shuffle, sprite, caption, many, HUES, MARKS, path, oval } = ZOG;
/* colors, n = screws, boxes = toolboxes open at once, spare = spots on the tray, dark = plates you can't see through, mix = how often the next screw doesn't fit an open box, wits = how often someone who just takes whatever fits gets there. */
const LV = {
  tiny: { name: 'Tiny', info: '9 screws, 2 colors', little: true, colors: 2, n: 9, boxes: 1, spare: 5, mix: .35, wits: [.6, 1] },
  easy: { name: 'Easy', info: '24 screws, 4 colors', colors: 4, n: 24, boxes: 2, spare: 5, mix: .3, wits: [.5, 1] },
  medium: { name: 'Medium', info: '36 screws, 5 colors', colors: 5, n: 36, boxes: 2, spare: 5, mix: .42, wits: [.2, .5] },
  hard: { name: 'Hard', info: '48 screws, 6 colors, 4 spots on the tray', colors: 6, n: 48, boxes: 2, spare: 4, mix: .45, wits: [.02, .2] },
  expert: { name: 'Expert', info: '60 screws, 7 colors, 4 spots on the tray', colors: 7, n: 60, boxes: 2, spare: 4, mix: .5, wits: [0, .04] },
  dark1: { name: 'Solid', info: 'You can\'t see through the plates', head: 'Solid plates', dark: true, colors: 5, n: 36, boxes: 2, spare: 5, mix: .42, wits: [.2, .5] },
  dark2: { name: 'Solid, hard', info: 'The same, with 54 screws and 7 colors', dark: true, colors: 7, n: 54, boxes: 2, spare: 5, mix: .45, wits: [.02, .15] },
  solo1: { name: 'One box', info: 'Only one toolbox at a time', head: 'One toolbox', colors: 5, n: 36, boxes: 1, spare: 6, mix: .55, wits: [.1, .4] },
  solo2: { name: 'One box, hard', info: 'The same, with 48 screws and 7 colors', colors: 7, n: 48, boxes: 1, spare: 6, mix: .6, wits: [0, .06] }
};
const W = 10, H = 13, TOP = 3.42, R = .37, SPAN = [.12, W - .12, TOP + .04, H - .12];
/* Plates are lines with a thickness: L = the lines, fat = half the thickness, shut = filled in, S = where the screws go. */
const SHAPES = [
  { L: [[[-1.35, 0], [1.35, 0]]], fat: .58, S: [[-1.35, 0], [1.35, 0]] }, { L: [[[-2.3, 0], [2.3, 0]]], fat: .58, S: [[-2.3, 0], [2.3, 0]] }, { L: [[[-2.3, 0], [2.3, 0]]], fat: .58, S: [[-2.3, 0], [0, 0], [2.3, 0]] }, { L: [[[-3.3, 0], [3.3, 0]]], fat: .58, S: [[-3.3, 0], [0, 0], [3.3, 0]] },
  { L: [[[-1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]], fat: .58, S: [[-1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]] }, { L: [[[0, -1.35], [1.5, 1.15], [-1.5, 1.15]]], shut: true, fat: .6, S: [[0, -1.35], [1.5, 1.15], [-1.5, 1.15]] }, { L: [[[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]]], shut: true, fat: .55, S: [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]] }, { L: [[[-1.8, -.7], [1.8, -.7], [1.8, .7], [-1.8, .7]]], shut: true, fat: .5, S: [[-1.8, -.7], [1.8, .7]] },
  { L: [[[0, 0], [0, 0]]], fat: 1.5, S: [[0, -.85], [.75, .45], [-.75, .45]] }, { L: [[[0, 0], [0, 0]]], fat: .95, S: [[0, 0]] }, { L: [[[-1.7, 0], [1.7, 0]], [[0, -1.7], [0, 1.7]]], fat: .56, S: [[-1.7, 0], [1.7, 0], [0, -1.7], [0, 1.7]] }, { L: [[[-1.5, -1.2], [-1.5, 1.2], [1.5, 1.2], [1.5, -1.2]]], fat: .56, S: [[-1.5, -1.2], [-1.5, 1.2], [1.5, 1.2], [1.5, -1.2]] }, { L: [[[-1.7, -1.3], [1.7, -1.3]], [[0, -1.3], [0, 1.5]]], fat: .56, S: [[-1.7, -1.3], [1.7, -1.3], [0, 1.5]] }
];
const turn = ([x, y], a, f) => { const X = f ? -x : x; return [X * Math.cos(a) - y * Math.sin(a), X * Math.sin(a) + y * Math.cos(a)]; }, round = v => Math.round(v * 1000) / 1000;
/** A plate where it lies: k = its shape, x y a f = where, how it's turned and whether it's flipped. */
const lay = ({ k, x, y, a, f }) => { const Q = SHAPES[k], put = q => { const [u, v] = turn(q, a * Math.PI / 4, f); return [round(u + x), round(v + y)]; }; return { L: Q.L.map(l => l.map(put)), fat: Q.fat, shut: Q.shut, S: Q.S.map(put) }; };
/** How far a spot is from the edge of a plate. Less than nothing is on the plate. */
function gap(q, x, y) { let d = 1e9; for (const l of q.L) for (let i = 0, n = l.length; i < (q.shut ? n : n - 1); i++) { const [ax, ay] = l[i], [bx, by] = l[(i + 1) % n], ux = bx - ax, uy = by - ay, m = ux * ux + uy * uy, t = m ? Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / m)) : 0; d = Math.min(d, Math.hypot(ax + ux * t - x, ay + uy * t - y)); } if (q.shut) { const l = q.L[0]; let inside = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) inside = !inside; if (inside) d = -d; } return d - q.fat; }
/** A pile of plates with n screws. Each screw is either well under another plate or well clear of it. Every plate goes where it hides the most, out of a few spots that would do. */
function pile(r, n) {
  const T = [], X = [], z = Math.min(1, .66 + n / 160), mx = (SPAN[1] - SPAN[0]) * (1 - z) / 2, my = (SPAN[3] - SPAN[2]) * (1 - z) / 2, A = [SPAN[0] + mx, SPAN[1] - mx, SPAN[2] + my, SPAN[3] - my]; let g = 0; while (X.length < n) {
    if (g++ > 60) return null; const left = n - X.length, C = []; for (let h = 0; h < 100 && C.length < 8; h++) {
      const k = int(r, SHAPES.length), Q = SHAPES[k]; if (Q.S.length > left || Q.S.length === 1 && r() < .7) continue; const a = r() < .72 ? int(r, 4) * 2 : int(r, 8), f = r() < .5, b = lay({ k, x: 0, y: 0, a, f }), F = b.L.flat(), lo = [0, 1].map(i => Math.min(...F.map(q => q[i])) - Q.fat), hi = [0, 1].map(i => Math.max(...F.map(q => q[i])) + Q.fat), wx = A[1] - A[0] - hi[0] + lo[0], wy = A[3] - A[2] - hi[1] + lo[1]; if (wx < 0 || wy < 0) continue;
      const t = { k, x: round(A[0] - lo[0] + r() * wx), y: round(A[2] - lo[1] + r() * wy), a, f }, q = lay(t), hide = []; let ok = true; for (const e of X) { const d = gap(q, e.x, e.y); if (d > -R + .03 && d < R + .07) { ok = false; break; } if (d < 0) hide.push(e); } if (ok) C.push({ t, q, hide, v: hide.filter(e => !e.up.length).length + hide.length * .15 + r() * 1.6 - X.filter(e => q.S.some(([x, y]) => (x - e.x) ** 2 + (y - e.y) ** 2 < .24)).length * .8 }); }
    if (!C.length) continue; const { t, q, hide } = C.sort((a, b) => b.v - a.v)[0]; for (const e of hide) e.up.push(T.length); q.S.forEach(([x, y]) => X.push({ x, y, t: T.length, up: [] })); T.push(t);
  } return { T, X };
}
/* State: x = which screws are out, b = the open toolboxes as [color, how many are in it], or 0 once there are no more, q = how many toolboxes have come so far, d = the tray, 0 or a color in each spot, n = moves.
   p.c = each screw's color from 1, p.up = the plates on top of it, p.t = its own plate, p.line = the toolboxes in the order they come. */
const start = p => ({ x: Array(p.c.length).fill(0), b: range(p.boxes).map(i => [p.line[i], 0]), q: p.boxes, d: Array(p.spare).fill(0), n: 0 }), copy = s => ({ ...s, x: s.x.slice(), b: s.b.map(q => q ? q.slice() : 0), d: s.d.slice() });
const byPlate = new WeakMap(), own = p => { let q = byPlate.get(p); if (!q) { q = p.T.map(() => []); p.t.forEach((t, i) => q[t].push(i)); byPlate.set(p, q); } return q; };
/** Which plates are still hanging, and which screws can be reached. */
const hung = (p, s) => own(p).map(L => L.some(i => !s.x[i])), reach = (p, s) => { const up = hung(p, s), L = []; for (let i = 0; i < s.x.length; i++) if (!s.x[i] && !p.up[i].some(t => up[t])) L.push(i); return L; };
const fits = (s, c) => { let best = -1; s.b.forEach((q, i) => { if (q && q[0] === c && q[1] < 3 && (best < 0 || q[1] > s.b[best][1])) best = i; }); return best; }, room = s => s.d.indexOf(0);
const legal = (p, s) => { const full = room(s) < 0; return reach(p, s).filter(i => !full || fits(s, p.c[i]) >= 0); };
/** Takes out screw i. Says what happens, step by step: ['take', to box b, spot] or ['tray', spot], ['shut', box, color], ['open', box, color] and ['hop', from the tray, to box, spot]. */
function take(p, s, i) {
  const c = p.c[i], E = []; s.x[i] = 1; s.n++; const b = fits(s, c); if (b >= 0) E.push(['take', b, s.b[b][1]++]); else { const k = room(s); s.d[k] = c; E.push(['tray', k]); return E; }
  for (let go = true; go;) { go = false; s.b.forEach((q, b) => { if (q && q[1] === 3) { E.push(['shut', b, q[0]]); s.b[b] = s.q < p.line.length ? [p.line[s.q], 0] : 0; if (s.b[b]) { s.q++; E.push(['open', b, s.b[b][0]]); } go = true; } }); s.d.forEach((c, k) => { const b = c ? fits(s, c) : -1; if (b >= 0) { s.d[k] = 0; E.push(['hop', k, b, s.b[b][1]++]); go = true; } }); } return E;
}
const won = (p, s) => s.x.every(Boolean), stuck = (p, s) => !won(p, s) && !legal(p, s).length;
/** Colors for the screws and an order for the toolboxes, made by taking the pile apart once. The way it went is a way to win. */
function paint(r, X, T, V) {
  const n = X.length, p = { T, t: X.map(q => q.t), up: X.map(q => q.up), c: Array(n).fill(0), line: [], boxes: V.boxes, spare: V.spare }, out = Array(n).fill(0), left = T.map((_, t) => X.filter(q => q.t === t).length), way = [], tray = Array(V.colors + 1).fill(0), box = []; let last = 0;
  const held = () => tray.reduce((a, b) => a + b, 0), need = () => box.reduce((v, q) => v + (q ? 3 - q[1] : 0), 0) + tray.reduce((v, k) => v + (3 - k % 3) % 3, 0), fresh = () => { const rest = n - way.length; let L = range(V.colors).map(i => i + 1).filter(c => tray[c] || rest - need() >= 3); if (!L.length) return 0; const T = L.filter(c => tray[c]); if (T.length && (r() < .72 || rest - need() < 3)) L = T; return pick(r, L); };
  const open = i => { const c = fresh(); if (!c) { box[i] = 0; return; } p.line.push(c); const k = Math.min(3, tray[c]); tray[c] -= k; box[i] = [c, k]; if (k === 3) open(i); }; for (let i = 0; i < V.boxes; i++) open(i);
  while (way.length < n) {
    const A = range(n).filter(i => !out[i] && !X[i].up.some(t => left[t])); if (!A.length) return null; const i = way.length && r() < .3 && A.find(i => X[i].t === last) || pick(r, A), rest = n - way.length - 1, B = range(V.boxes).filter(b => box[b] && box[b][1] < 3); let c = 0;
    if (held() < V.spare && (!B.length || r() < V.mix)) { const L = range(V.colors).map(q => q + 1).filter(q => !B.some(b => box[b][0] === q) && (tray[q] % 3 ? true : need() + 2 <= rest)); const same = L.filter(q => tray[q] % 3); if (L.length) c = same.length && (r() < .4 || !L.some(q => !tray[q])) ? pick(r, same) : pick(r, L); } out[i] = 1; left[X[i].t]--; last = X[i].t; way.push(i);
    if (c) { tray[c]++; p.c[i] = c; continue; } if (!B.length) return null; const b = pick(r, B); p.c[i] = box[b][0]; if (++box[b][1] === 3) open(b);
  } if (box.some(Boolean) || held()) return null; const s = start(p); for (const i of way) { if (!legal(p, s).includes(i)) return null; take(p, s, i); } if (!won(p, s)) return null; p.way = way; return p;
}
/** Plays like someone who takes whatever fits, and otherwise whatever is lying around. Says whether that works out. */
function casual(p, r) { const s = start(p); for (;;) { const L = legal(p, s); if (!L.length) return won(p, s); const fit = L.filter(i => fits(s, p.c[i]) >= 0), pair = L.filter(i => s.d.includes(p.c[i])); take(p, s, fit.length ? pick(r, fit) : pair.length && r() < .6 ? pick(r, pair) : pick(r, L)); } }
/** Looks for a way to the end from any position, keeping the best few at each step. */
function* solve(p, s0, width) {
  const soon = s => p.line.slice(s.q, s.q + 3); let L = [{ s: copy(s0), w: [] }]; for (let left = s0.x.filter(v => !v).length; left > 0; left--) { const M = new Map(); for (const q of L) { for (const i of legal(p, q.s)) { const s = copy(q.s); take(p, s, i); const w = [...q.w, i]; if (left === 1) return w; const A = reach(p, s), held = s.d.filter(Boolean), key = s.x.join('') ; if (M.has(key)) continue; let v = -held.length * 3 - (held.length === p.spare ? 5 : 0); const next = soon(s), seen = {}; for (const c of held) { const k = next.indexOf(c); v += k < 0 ? 0 : 1.4 - k * .4; } for (const i of A) { const c = p.c[i]; seen[c] = (seen[c] || 0) + 1; } s.b.forEach(b => { if (b) v += Math.min(3 - b[1], seen[b[0]] || 0) * 1.5 + b[1] * .5; }); v += A.length * .16; M.set(key, { s, w, v }); } yield; } L = [...M.values()].sort((a, b) => b.v - a.v).slice(0, width); if (!L.length) return null; } return [];
}
async function make(r, level, breathe) {
  const V = LV[level]; let P = null; for (let g = 0; g < 12 && !P; g++) { P = pile(r, V.n); if (g % 3 === 2) await breathe(); } if (!P) return null; const free = P.X.filter(e => !e.up.length).length; if (free > V.n * .34 + 3 || free < (V.little ? 2 : 4)) return null;
  for (let g = 0; g < 14; g++) { const p = paint(r, P.X, P.T, V); await breathe(); if (!p) continue; let hit = 0; for (let i = 0; i < 40; i++) if (casual(p, r)) hit++; if (hit / 40 < V.wits[0] || hit / 40 > V.wits[1]) continue; p.xy = P.X.map(e => [e.x, e.y]); return p; } return null;
}

/* The way to win that's already known, so that one hint follows on from the last. */
const known = new WeakMap(), keyOf = s => s.x.join('') + s.b.join('|') + '/' + s.d.join('');
function next(p, s) {
  let K = known.get(p); const learn = (q, W) => { q = copy(q); for (const i of W) { K.set(keyOf(q), [i]); take(p, q, i); } }; if (!K) { known.set(p, K = new Map()); learn(start(p), p.way); } const k = keyOf(s); if (K.has(k)) return K.get(k); const end = Date.now() + 1500; let W = null, late = false;
  for (const w of [4, 20, 80, 300]) { const T = solve(p, s, w); for (;;) { const q = T.next(); if (q.done) { W = q.value; break; } if (Date.now() > end) { late = true; break; } } if (W || late) break; } if (W && W.length) learn(s, W); else { const L = legal(p, s), fit = L.find(i => fits(s, p.c[i]) >= 0); K.set(k, late && L.length ? [fit ?? L[0], 'maybe'] : null); } return K.get(k);
}
let latest = null; // what the last move did, for the board to act out
const pull = (p, s, i) => { const E = take(p, s, i); latest = { s, n: s.n, i, E }; };

/* ---------- How it looks ---------- */
const TAU = Math.PI * 2, egg = (k, x, y, a, b, col, t = 0) => { k.fillStyle = col; k.beginPath(); k.ellipse(x, y, a, b, t, 0, TAU); k.fill(); }, box = (k, x, y, w, h, r, col) => { k.fillStyle = col; k.beginPath(); k.roundRect(x, y, w, h, r); k.fill(); }, INK = [0, 1, 2, 3, 4, 5, 7], CN = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink'];
/** A screw from above. Every color has its own socket. */
const screw = (c, v, x, y, z = R, spin = 0) => sprite(c, 'sl' + v, [-1.15, -1.15, 2.3, 2.4], x, y, z, k => { const h = INK[v - 1]; egg(k, 0, .14, 1.02, 1.02, 'rgba(15,20,35,.45)'); egg(k, 0, 0, 1, 1, '#1d2233'); egg(k, 0, 0, .9, .9, HUES[h]); const g = k.createRadialGradient(-.3, -.4, .1, 0, 0, 1); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(10,10,30,.3)'); k.fillStyle = g; k.beginPath(); k.arc(0, 0, .9, 0, TAU); k.fill(); k.save(); k.scale(1.02, 1.02); k.fillStyle = 'rgba(18,14,36,.72)'; k.fill(path(MARKS[h])); k.restore(); egg(k, -.42, -.56, .2, .11, 'rgba(255,255,255,.8)', -.6); }, 0, spin);
const METAL = [['#dba56b', '#8a5a2b'], ['#a9bccb', '#55697b'], ['#8fcbb2', '#3f7d66'], ['#ead9b8', '#a08a5c'], ['#d5937a', '#8a4a35'], ['#93a6d1', '#4a5c8c']];
const trace = (k, q) => { k.beginPath(); for (const l of q.L) { l.forEach(([x, y], i) => i ? k.lineTo(x + (l.length === 2 && l[0][0] === x && l[0][1] === y ? .001 : 0), y) : k.moveTo(x, y)); if (q.shut) k.closePath(); } };
const plate = (k, q, m) => { const go = (w, col, dx = 0, dy = 0) => { k.save(); k.translate(dx, dy); trace(k, q); k.strokeStyle = col; k.lineWidth = w; k.stroke(); if (q.shut) { k.fillStyle = col; k.fill(); } k.restore(); }, [a, b] = METAL[m % 6]; go(q.fat * 2, 'rgba(10,15,30,.35)', .07, .13); go(q.fat * 2, b); go(q.fat * 2 - .13, a); if (q.fat > .5) { k.globalAlpha = .28; go(q.fat * 2 - .42, '#fff', -.02, -.04); k.globalAlpha = 1; go(q.fat * 2 - .54, a, .02, .03); } };

ZOG.add({
  id: 'screwloose', name: 'Screwloose', kind: 'Unscrew and sort', unit: 'pile',
  goal: 'Someone screwed a robot shut behind a big pile of plates. Take out every screw, sort them by color, and let it out.',
  theme: { bg: '#143f47', rise: '#1f5862', line: '#4a8f9a', text: '#eefcff', dim: '#afd6dc', hot: '#ffb52e', ink: '#3a2300' },
  art: `<rect width="120" height="90" fill="#0f2f36"/><rect x="28" y="14" width="64" height="50" rx="12" fill="#5fc4bb"/><rect x="28" y="54" width="64" height="10" rx="5" fill="#3b9a92"/><path d="M58 4H62V14H58z" fill="#3b9a92"/><circle cx="60" cy="5" r="4" fill="#ffb52e"/><circle cx="46" cy="34" r="11" fill="#eefcff"/><circle cx="74" cy="34" r="11" fill="#eefcff"/><circle cx="48" cy="36" r="5" fill="#143f47"/><circle cx="76" cy="36" r="5" fill="#143f47"/><path d="M50 52H70" stroke="#143f47" stroke-width="3" stroke-linecap="round"/><g stroke-linecap="round" fill="none"><path d="M10 66L78 78" stroke="#8a5a2b" stroke-width="18"/><path d="M10 66L78 78" stroke="#dba56b" stroke-width="14.5"/><path d="M104 22L98 74" stroke="#55697b" stroke-width="18"/><path d="M104 22L98 74" stroke="#a9bccb" stroke-width="14.5"/></g>${[[12, 66, 0], [44, 72, 2], [76, 78, 1], [104, 24, 3], [98, 72, 4]].map(([x, y, h]) => `<circle cx="${x}" cy="${y}" r="6.5" fill="#1d2233"/><circle cx="${x}" cy="${y}" r="5.6" fill="${HUES[h]}"/><path d="${MARKS[h]}" transform="translate(${x} ${y}) scale(6)" fill="#120e24" opacity=".7"/>`).join('')}`,
  rules: ['Tap a screw to take it out. It goes into the open toolbox of its color.', 'If there\'s no toolbox for it, it goes on the <b>tray</b>, which only has a few spots. When a toolbox of that color comes along, it hops in by itself.', 'Each toolbox holds <b>three</b> screws. Once it\'s full, the next one arrives. You can see which colors are coming.', 'You can\'t reach a screw that\'s under another plate. A plate drops once all of its screws are out.', 'Small see-through screws show you what\'s underneath. On Solid levels you can\'t see those.', 'If the tray is full and nothing fits, undo a few. Every pile can be done.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, little: v.little }])), make, start, won, extra: (p, s) => 'The robot is free!',
  status(p, s, G) { if (G && G.say) return G.say; if (stuck(p, s)) return 'The tray is full and nothing fits. Undo a few and try another way.'; const n = s.x.filter(v => !v).length, f = s.d.filter(v => !v).length; return s.n ? `${many(n, 'screw')} left. ${f > 1 ? `${f} free spots on the tray.` : f ? 'The tray is getting full: only one free spot.' : 'The tray is full!'}` : `${n} screws to take out. ${ZOG.mouse() ? 'Click' : 'Tap'} one to start.`; },
  keys: 'The arrow keys or Tab go from screw to screw, and Enter takes one out.',
  hint(p, s) { const m = next(p, s); if (!m) return { text: 'I can\'t find a way out from here. Undo a few and try another way.', lost: true }; const c = p.c[m[0]], ok = fits(s, c) >= 0; return { m, unsure: !!m[1], label: 'Take it out', text: `${m[1] ? 'I\'m not sure how to finish from here, but this looks good. ' : ''}Take out this ${CN[c - 1]} one${ok ? '.' : ' and keep it on the tray for now.'}`, act: s => pull(p, s, m[0]) }; },
  view(G) {
    const { p } = G, V = LV[G.lv], Q = p.T.map(lay), now = () => performance.now(), BW = 3.05, bx = b => .2 + b * 3.25, slot = (b, k) => [bx(b) + .56 + k * .965, 1.3], tx = 5 - p.spare * .56, spot = k => [tx + .56 + k * 1.12, 2.68]; let seen = null, seenN = -1, vis = null, ops = [], fly = [], fall = [], lids = [], slid = [], raf = 0, nope = null;
    const back = ZOG.layer(W, H, (c) => {
      const up = !!G.won; c.fillStyle = '#0c2a31'; c.fillRect(0, 0, W, H); box(c, .06, TOP - .06, W - .12, H - TOP, .3, '#1b4a53'); c.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 9; i++) c.fillRect(.06, TOP + .5 + i * 1.08, W - .12, .06);
      const m = '#5fc4bb', d = '#3b9a92', k = '#143f47'; c.strokeStyle = d; c.lineCap = 'round'; c.lineWidth = .62; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(5 + e * 2.2, 9.6); if (up) c.quadraticCurveTo(5 + e * 4.1, 9, 5 + e * 3.9, 6.3); else c.quadraticCurveTo(5 + e * 3.9, 9.9, 5 + e * 3.7, 11.8); c.stroke(); egg(c, 5 + e * (up ? 3.9 : 3.7), up ? 6.1 : 12, .52, .52, m); } box(c, 2.7, 8.5, 4.6, 3.8, .7, d); box(c, 2.7, 8.4, 4.6, 3.6, .7, m); box(c, 3.5, 9.3, 3, 1.7, .3, k); for (let i = 0; i < 3; i++) egg(c, 4.1 + i * .9, 10.15, .28, .28, up ? ['#ff6b5e', '#ffd23f', '#6fe08c'][i] : '#2b5f69'); box(c, 4.3, 7.7, 1.4, .9, .1, d); box(c, 2.2, 4.8, 5.6, 3.25, .9, d); box(c, 2.2, 4.7, 5.6, 3.1, .9, m); box(c, 4.88, 3.95, .24, .8, .05, d); egg(c, 5, 3.95, .3, .3, up ? '#ffd23f' : '#b98a3c');
      for (const e of [-1, 1]) if (up) { egg(c, 5 + e * 1.35, 6, .85, .85, '#eefcff'); egg(c, 5 + e * 1.35, 5.9, .42, .46, k); egg(c, 5 + e * 1.35 + .14, 5.74, .14, .14, '#fff'); } else { egg(c, 5 + e * 1.35, 6, .85, .85, '#4aa79f'); c.strokeStyle = k; c.lineWidth = .14; c.beginPath(); c.arc(5 + e * 1.35, 5.85, .5, .3, Math.PI - .3); c.stroke(); } c.strokeStyle = k; c.lineWidth = .16; c.beginPath(); if (up) c.arc(5, 6.75, .55, .25, Math.PI - .25); else { c.moveTo(4.6, 7.3); c.lineTo(5.4, 7.3); } c.stroke();
    });
    const chest = (c, b, q, x, y, full) => { const h = INK[q[0] - 1]; box(c, x, y + .12, BW, 1.62, .26, 'rgba(0,0,0,.3)'); c.strokeStyle = '#cfe3e8'; c.lineWidth = .16; c.beginPath(); c.moveTo(x + 1, y + .3); c.lineTo(x + 1, y + .06); c.lineTo(x + BW - 1, y + .06); c.lineTo(x + BW - 1, y + .3); c.stroke(); box(c, x, y + .22, BW, 1.45, .26, '#111a2c'); box(c, x + .06, y + .28, BW - .12, 1.33, .22, HUES[h]); box(c, x + .06, y + .28, BW - .12, .3, .16, 'rgba(255,255,255,.28)'); for (let k = 0; k < 3; k++) { const X = x + .56 + k * .965, Y = y + 1.12; egg(c, X, Y, .41, .41, 'rgba(12,10,30,.55)'); if (k < q[1] || full) screw(c, q[0], X, Y, .36); else { c.save(); c.translate(X, Y); c.scale(.24, .24); c.globalAlpha = .5; c.fillStyle = '#fff'; c.fill(path(MARKS[h])); c.restore(); c.globalAlpha = 1; } } };
    /* The pile as it lies still. While something is falling it's drawn afresh instead. */
    const heap = (c, s, t) => { const up = hung(p, s), L = own(p); Q.forEach((q, i) => { const f = fall.find(f => f.i === i); if (!up[i] && !f) return; if (f) { const u = Math.max(0, (t - f.t) / f.ms); c.save(); const [x, y] = [p.T[i].x, p.T[i].y]; c.translate(x, y + 13 * u * u); c.rotate(f.turn * u); c.translate(-x, -y); } plate(c, q, i); for (const j of L[i]) { const [x, y] = p.xy[j]; egg(c, x, y, .2, .2, 'rgba(15,20,35,.75)'); if (!s.x[j]) screw(c, p.c[j], x, y); } if (f) c.restore(); }); if (!V.dark) for (let i = 0; i < s.x.length; i++) if (!s.x[i] && p.up[i].some(t => up[t])) { c.globalAlpha = .6; screw(c, p.c[i], ...p.xy[i], .2); c.globalAlpha = 1; } if (!V.dark) for (const i of reach(p, s)) if (!fall.some(f => f.i === p.t[i])) screw(c, p.c[i], ...p.xy[i]); };
    const resting = ZOG.layer(W, H, c => { c.clearRect(0, 0, W, H); heap(c, G.s, 0); });
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(), h = G.hint && G.hint.m; back(c, G.won ? 'up' : ''); c.save(); c.beginPath(); c.rect(0, TOP - .05, W, H); c.clip(); if (fall.length) heap(c, s, t); else resting(c, s.x.join('')); c.restore();
      if (h && !s.x[h[0]]) { const [x, y] = p.xy[h[0]]; for (const [w, col] of [[.2, '#1d2233'], [.11, '#ffe066']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, R + .13, 0, TAU); c.stroke(); } }
      box(c, 0, 0, W, TOP - .1, 0, '#0c2a31'); box(c, tx - .1, 2.12, p.spare * 1.12 + .2, 1.12, .36, vis.d.filter(v => !v).length < 2 && !G.won ? '#c8702a' : '#2a6b76'); for (let k = 0; k < p.spare; k++) { const [x, y] = spot(k); egg(c, x, y, .45, .45, '#0f3239'); if (vis.d[k]) screw(c, vis.d[k], x, y, .38); }
      vis.b.forEach((q, b) => { if (!q) return; const e = slid[b] ? Math.min(1, Math.max(0, (t - slid[b]) / 240)) : 1; chest(c, b, q, bx(b), .18 - (1 - e) * (1 - e) * 2.4); }); for (const l of lids) { const u = (t - l.t) / 260; if (u >= 0 && u < 1) chest(c, l.b, [l.c, 3], bx(l.b), .18 - u * u * 2.6, true); }
      const x0 = bx(p.boxes) + .15, L = p.line.slice(vis.q, vis.q + (p.boxes > 1 ? 2 : 4)), rest = p.line.length - vis.q; if (rest > 0) { caption(c, 'Next', x0 + .62, .5, .42, '#afd6dc', null); L.forEach((v, i) => { const x = x0 + .1 + i * 1.18, h = INK[v - 1]; box(c, x, .86, 1.04, .84, .18, '#111a2c'); box(c, x + .05, .91, .94, .74, .14, HUES[h]); c.save(); c.translate(x + .52, 1.28); c.scale(.3, .3); c.fillStyle = 'rgba(18,14,36,.7)'; c.fill(path(MARKS[h])); c.restore(); }); if (rest > L.length) caption(c, `+${rest - L.length} more`, x0 + 2.05, .5, .36, '#8fbcc4', null); } else caption(c, vis.b.some(Boolean) ? 'Last ones' : '', x0 + 1.2, 1.1, .42, '#afd6dc', null);
      for (const f of fly) { const u = (t - f.t) / f.ms; if (u < 0 || u >= 1) continue; const e = u * u * (3 - 2 * u); screw(c, f.c, f.a[0] + (f.b[0] - f.a[0]) * e, f.a[1] + (f.b[1] - f.a[1]) * e - Math.sin(u * Math.PI) * .5, R * (1 + Math.sin(u * Math.PI) * .45), (1 - u) * -7); } if (nope && t < nope.t + 420) { const [x, y] = p.xy[nope.i]; c.strokeStyle = `rgba(255,90,80,${1 - (t - nope.t) / 420})`; c.lineWidth = .12; c.beginPath(); c.arc(x, y, .5, 0, TAU); c.stroke(); }
    });
    const flush = t => { while (ops.length && ops[0][0] <= t) ops.shift()[1](); };
    const go = () => { cancelAnimationFrame(raf); const step = () => { const t = now(); flush(t); fly = fly.filter(f => t < f.t + f.ms); fall = fall.filter(f => t < f.t + f.ms); lids = lids.filter(l => t < l.t + 260); if (nope && t > nope.t + 420) nope = null; paint(); if (G.alive() && (ops.length || fly.length || fall.length || lids.length || nope || slid.some(q => t < q + 240))) raf = requestAnimationFrame(step); }; step(); };
    /** Acts out a move: the screw flies off, full toolboxes leave, new ones arrive, and screws hop over from the tray. */
    function act(i, E, was) {
      const t = now(); let T = t + 280, hop = 0; const c = p.c[i], a = p.xy[i]; for (const e of E) {
        if (e[0] === 'take') { fly.push({ c, a, b: slot(e[1], e[2]), t, ms: 280 }); ops.push([T, () => { vis.b[e[1]][1] = e[2] + 1; }]); } else if (e[0] === 'tray') { fly.push({ c, a, b: spot(e[1]), t, ms: 280 }); ops.push([T, () => { vis.d[e[1]] = c; }]); }
        else if (e[0] === 'shut') { T += hop + 70; hop = 0; const at = T; ops.push([at, () => { vis.b[e[1]] = 0; lids.push({ b: e[1], c: e[2], t: at }); }]); T += 170; } else if (e[0] === 'open') { const at = T; ops.push([at, () => { vis.b[e[1]] = [e[2], 0]; vis.q++; slid[e[1]] = at; }]); T += 230; }
        else { const v = was.d[e[1]] || c, at = T; hop = 240; ops.push([at, () => { vis.d[e[1]] = 0; }]); fly.push({ c: v, a: spot(e[1]), b: slot(e[2], e[3]), t: at, ms: 240 }); ops.push([at + 240, () => { vis.b[e[2]][1] = e[3] + 1; }]); }
      } ops.sort((a, b) => a[0] - b[0]);
    }
    let was = null;
    return {
      spots: () => reach(p, G.s).map(i => { const [x, y] = p.xy[i], z = R + .16; return { id: i, x: x - z, y: y - z, w: z * 2, h: z * 2, round: true, say: `${CN[p.c[i] - 1]} screw, ${fits(G.s, p.c[i]) >= 0 ? 'fits in a toolbox' : 'goes on the tray'}` }; }),
      w: W, h: H,
      draw() {
        const s = G.s; if (s !== seen || s.n !== seenN) { G.say = ''; const l = latest, one = s === seen && s.n === seenN + 1 && l && l.s === s && l.n === s.n && !ZOG.still(); if (one) { flush(Infinity); fly = fly.filter(f => f.t <= now()); vis = { b: was.b.map(q => q ? q.slice() : 0), d: was.d.slice(), q: was.q }; ops = []; act(l.i, l.E, was); const t = p.t[l.i]; if (!hung(p, s)[t]) fall.push({ i: t, t: now() + 90, ms: 760, turn: (t % 2 ? 1 : -1) * (.5 + t % 3 * .35) }); } else { ops = []; fly = []; fall = []; lids = []; slid = []; vis = { b: s.b.map(q => q ? q.slice() : 0), d: s.d.slice(), q: s.q }; } seen = s; seenN = s.n; was = copy(s); } go();
      },
      tap(x, y) {
        const s = G.s; if (G.won || y < TOP) return; G.hint = null; const L = reach(p, s); let best = -1, d0 = .72; for (const i of L) { const d = Math.hypot(p.xy[i][0] - x, p.xy[i][1] - y); if (d < d0) { d0 = d; best = i; } } const say = (t, i) => { nope = { i, t: now() }; G.say = t; G.live(); G.say = t; ZOG.shake(G.el); };
        if (best < 0) { if (!V.dark) { const i = s.x.findIndex((v, i) => !v && Math.hypot(p.xy[i][0] - x, p.xy[i][1] - y) < .45); if (i >= 0) return say('That one is still under a plate.', i); } if (G.say) G.say = ''; return G.live(); } if (room(s) < 0 && fits(s, p.c[best]) < 0) return say('The tray is full, and there\'s no toolbox open for that one.', best); G.say = ''; G.commit(s => pull(p, s, best));
      }
    };
  }
});
ZOG.get('screwloose').parts = { LV, start, take, legal, reach, casual, solve, next, won, stuck, copy, fits };
}
