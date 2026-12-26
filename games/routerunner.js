/* Routerunner: the internet is out, so a little router grows legs and runs off to find a signal. */
{
const { rng, int, pick, many } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v)), SEC = 60, TAU = Math.PI * 2;
/* Heights are above the ground. A tap is a hop, and holding on makes it a leap. TALL and LOW = how high the router is, standing and ducking. */
const HOP = 13.5 / 60, FALL = 58 / 3600, FLOAT = 26 / 3600, HOLD = 16, DIVE = 150 / 3600, TALL = 1.1, LOW = .56, SIDE = .27, CRASH = 45, CHEER = 110, EARLY = 8;
/* Things in the way: w = width, lo and hi = from which height to which. sway = floats up and down, roll = comes towards you, gap = a hole in the ground. */
const THINGS = {
  cable: { w: .9, lo: 0, hi: .5 }, floppy: { w: .7, lo: 0, hi: .8 }, crt: { w: 1.1, lo: 0, hi: 1.1 }, pc: { w: .9, lo: 0, hi: 1.75 }, row: { w: 2.2, lo: 0, hi: .8 },
  high: { w: 1.5, lo: .74, hi: 1.75 }, low: { w: 1.5, lo: .2, hi: 1.2 }, sway: { w: 1.5, lo: .85, hi: 1.85, sway: .75 }, roll: { w: .9, lo: 0, hi: .95, roll: .55 }, gap: { w: 2.3, lo: -9, hi: 0, gap: true }, wide: { w: 3.6, lo: -9, hi: 0, gap: true }
};
/* secs = how long it takes, v = speed at the start and at the end, wait = seconds between things, twos = how often two come close together, spare = extra jumps */
const EASY = ['cable', 'floppy', 'crt'], MORE = [...EASY, 'row', 'high', 'high', 'low', 'gap'], MOST = [...MORE, 'pc', 'sway', 'wide'], ALL = [...MOST, 'roll', 'roll', 'pc'];
const LV = {
  easy: { name: 'Easy', info: '25 seconds', secs: 25, v: [7, 8], wait: [1.5, 2.3], kinds: EASY },
  medium: { name: 'Medium', info: '35 seconds, with pop-ups and holes', secs: 35, v: [7.5, 9], wait: [1.2, 2], kinds: MORE },
  hard: { name: 'Hard', info: '45 seconds, faster', secs: 45, v: [8.5, 10.5], wait: [1, 1.7], kinds: MOST },
  expert: { name: 'Expert', info: '55 seconds, watch out for rolling reels', secs: 55, v: [9.5, 12], wait: [.85, 1.45], kinds: ALL },
  master: { name: 'Master', info: '70 seconds at full speed', secs: 70, v: [11, 14], wait: [.72, 1.25], kinds: ALL },
  endless: { name: 'Endless', info: 'How far can you get?', endless: true },
  j1: { name: 'Medium', info: '30 seconds, jumps to spare', head: 'A set number of jumps', secs: 30, v: [8, 9], wait: [1.1, 1.8], twos: .3, kinds: MORE, spare: .45 },
  j2: { name: 'Hard', info: '40 seconds, few to spare', secs: 40, v: [8.5, 10], wait: [1, 1.6], twos: .4, kinds: MOST, spare: .2 },
  j3: { name: 'Expert', info: '50 seconds, almost none to spare', secs: 50, v: [9.5, 11], wait: [.9, 1.5], twos: .45, kinds: ALL, spare: .09 }
};
const RAMP = 900, quick = x => 7.2 + 6.8 * (1 - Math.exp(-x / RAMP)), pace = (p, x) => p.endless ? quick(x) : p.v[0] + (p.v[1] - p.v[0]) * Math.min(1, x / p.len);
/** The next thing after `was`. v = the speed there */
function thing(r, v, kinds, wait, twos, was) { const k = pick(r, kinds.filter(k => !was || k !== was.k || r() < .4)), close = was && twos && !was.two && !THINGS[was.k].gap && was.k !== 'pc' && THINGS[k].hi <= .8 && !THINGS[k].gap && !THINGS[k].roll && r() < twos, s = close ? .24 + r() * .06 : wait[0] + r() * (wait[1] - wait[0]); return { k, x: +((was ? was.x + THINGS[was.k].w / 2 : 8) + s * v + THINGS[k].w / 2).toFixed(2), d: int(r, 90), two: close ? 1 : 0 }; }
const lists = new Map(), things = (p, x) => { if (!p.endless) return p.L; let e = lists.get(p.seed); if (!e) { if (lists.size > 9) lists.clear(); lists.set(p.seed, e = { r: rng(p.seed), L: [] }); } const { L, r } = e; while (!L.length || L[L.length - 1].x < x + 60) { const was = L[L.length - 1], at = was ? was.x : 0, q = Math.exp(-at / 700); L.push(thing(r, quick(at), at < 90 ? EASY : at < 260 ? MORE : at < 520 ? MOST : ALL, [.68 + .8 * q, 1.2 + 1.1 * q], 0, was)); } return L; };
/** Where a thing is when the router is at x: [middle, half its width, lowest, highest] */
function place(o, x, t) { const q = THINGS[o.k], m = q.sway ? Math.sin((t + o.d) / 75 * TAU) * q.sway * .5 : 0; return [q.roll ? o.x + near(o.x - x, -8, 30) * q.roll : o.x, q.w / 2, q.lo + m, q.hi + m]; }
/** Would a router at x, y high, hit something? room = how much bigger everything is. Gives the thing, or null. */
function hits(L, i, x, y, duck, t, room = 0) { for (let k = i; k < L.length && L[k].x < x + 14; k++) { const o = L[k], [c, w, lo, hi] = place(o, x, t); if (THINGS[o.k].gap) { if (y <= 0 && Math.abs(c - x) < w - .22 + room) return o; } else if (Math.abs(c - x) < w + SIDE - .07 + room && y < hi - .07 + room && y + (duck ? LOW : TALL) > lo + .05 - room) return o; } return null; }
const passed = (o, x) => o.x + THINGS[o.k].w / 2 + SIDE + .3 < x;

/* ---------- Checking that a run can be done ---------- */
/* Three ways to jump: let go after 2, 8 or 16 ticks. ARC = how high you are at every tick. */
const ARC = [2, 8, HOLD].map(h => { const L = [0]; let y = 0, v = HOP, k = 0; while (y > 0 || k === 0) { v -= k < h ? FLOAT : FALL; y = Math.max(0, y + v); L.push(y); k++; } while ((L.length - 1) % 3) L.push(0); return L; });
/** The fewest jumps to the end, or -1 if there's no way with that much room. Chooses every three ticks: run, duck or jump. */
async function fewest(p, room, breathe) {
  let now = new Map([[0, 0]]), x = 0, i = 0; const { L } = p; for (let t = 0; x < p.len; t += 3) {
    if (t % 600 === 597) await breathe(); const next = new Map(), X = []; let q = x; for (let j = 0; j < 3; j++) { q += pace(p, q) / SEC; X.push(q); } while (i < L.length && passed(L[i], x)) i++;
    const put = (id, n) => { const was = next.get(id); if (was === undefined || n < was) next.set(id, n); }, clear = (f, duck) => { for (let j = 0; j < 3; j++) if (hits(L, i, X[j], f(j), duck, t + j + 1, room)) return false; return true; }, run = clear(() => 0, false), duck = clear(() => 0, true), arc = ARC.map((A, a) => { const M = new Map(); return k => { if (!M.has(k)) M.set(k, clear(j => A[k + j + 1], false)); return M.get(k); }; });
    for (const [id, n] of now) { if (id < 2) { if (run) put(0, n); if (duck) put(1, n); ARC.forEach((A, a) => { if (arc[a](0)) put(2 + a * 60 + 1, n + 1); }); } else { const a = (id - 2) / 60 | 0, k = (id - 2) % 60 * 3; if (arc[a](k)) put(k + 3 >= ARC[a].length - 1 ? 0 : id + 1, n); } }
    now = next; x = q; if (!now.size) return -1;
  } return Math.min(...now.values());
}
async function make(r, lv, breathe) {
  const v = LV[lv]; if (v.endless) return { endless: true, seed: int(r, 1e6) }; const len = Math.round(v.secs * (v.v[0] + v.v[1]) / 2); for (let i = 0; i < 60; i++) { const p = { v: v.v, len, L: [] }; for (;;) { const was = p.L[p.L.length - 1], o = thing(r, pace(p, was ? was.x : 0), v.kinds, v.wait, v.twos, was); if (o.x > len - 9) break; p.L.push(o); } const n = await fewest(p, .16, breathe); if (n > 0) return { ...p, least: n, most: v.spare === undefined ? 0 : n + Math.max(1, Math.round(n * v.spare)) }; } return null;
}

/* ---------- Playing ---------- */
/* j and d = whether jump and duck are held, b = a jump that was asked for a moment too early, h = how long it can still float */
const start = () => ({ t: 0, x: 0, y: 0, v: 0, j: 0, d: 0, b: 0, h: 0, i: 0, n: 0, over: 0, done: 0, hit: '', fx: [] });
const won = (p, s) => p.endless ? s.over >= CRASH : s.done >= CHEER, meters = s => Math.floor(s.x);
const END = { cable: 'Tangled up in cables', floppy: 'Tripped over a floppy disk', row: 'Tripped over a row of floppy disks', crt: 'Bumped into an old monitor', pc: 'Bumped into a big old computer', high: 'Caught by a pop-up', low: 'Caught by a pop-up', sway: 'Caught by a floating pop-up', roll: 'Run over by a cable reel', gap: 'Fell down a hole', wide: 'Fell down a hole' };
const lost = (p, s) => !p.endless && s.over >= CRASH && `${END[s.hit] || 'Crashed'}, ${many(Math.max(1, Math.round(p.len - s.x)), 'meter')} from the signal.`;
function jump(p, s) { if (s.over || s.done) return; s.j = 1; s.b = EARLY; }
function tick(p, s) {
  s.t++; if (s.fx.length) s.fx = s.fx.filter(e => ++e.a < 32); const L = things(p, s.x);
  if (s.over) { s.over++; if (THINGS[s.hit].gap) { s.v -= FALL; s.y += s.v; } else if (s.y > 0) { s.v -= FALL; s.y = Math.max(0, s.y + s.v); } return; }
  if (s.done) { s.done++; s.d = s.j = 0; if (s.y > 0) { s.v -= FALL; s.y = Math.max(0, s.y + s.v); } s.x += Math.max(0, Math.min(pace(p, s.x) / SEC, (p.len + 5.2 - s.x) * .06)); return; }
  s.x += pace(p, s.x) / SEC; if (s.b) { s.b--; if (s.y <= 0 && s.v <= 0) { s.b = 0; if (p.most && s.n >= p.most) s.fx.push({ k: 'none', x: s.x, y: 1.6, a: 0 }); else { s.v = HOP; s.h = HOLD; s.n++; s.fx.push({ k: 'dust', x: s.x, y: 0, a: 0 }); } } }
  if (s.y > 0 || s.v > 0) { const up = s.j && s.h > 0; s.v -= s.d ? DIVE : up ? FLOAT : FALL; s.h = up ? s.h - 1 : 0; s.y += s.v; if (s.y <= 0) { s.y = s.v = s.h = 0; s.fx.push({ k: 'dust', x: s.x, y: 0, a: 0 }); } }
  while (s.i < L.length && passed(L[s.i], s.x)) s.i++; const o = hits(L, s.i, s.x, s.y, s.d && s.y < .5, s.t); if (o) { s.over = 1; s.hit = o.k; s.v = THINGS[o.k].gap ? 0 : 6 / 60; s.fx.push({ k: 'crash', x: s.x, y: s.y + .6, a: 0 }); return; }
  if (!p.endless && s.x >= p.len) s.done = 1;
}

/* ---------- Looks ---------- */
const { sketch, layer, stamp, caption, oval, live, sprite, dot } = ZOG;
const INK = '#2b3350', box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); };
/* The router stands on 0 0 and looks to the right. */
const ROUTER = [[INK, 'M-.38-.98L-.53-1.5H-.42L-.22-.98zM.12-.98L.3-1.5H.41L.28-.98z'], ['#e0315a', oval(-.475, -1.52, .075) + oval(.355, -1.52, .075)], [INK, 'M-.4-1.04H.4Q.54-1.04.54-.9V-.36Q.54-.22.4-.22H-.4Q-.54-.22-.54-.36V-.9Q-.54-1.04-.4-1.04z'], ['#ff7a45', 'M-.39-.97H.39Q.47-.97.47-.89V-.37Q.47-.29.39-.29H-.39Q-.47-.29-.47-.37V-.89Q-.47-.97-.39-.97z'], ['#ffa274', 'M-.38-.93H.38Q.42-.93.42-.87H-.42Q-.42-.93-.38-.93z'], [INK, 'M-.02-.84H.34Q.4-.84.4-.78V-.54Q.4-.48.34-.48H-.02Q-.08-.48-.08-.54V-.78Q-.08-.84-.02-.84z'], ['#c9502a', 'M-.47-.41H.47V-.37Q.47-.29.39-.29H-.39Q-.47-.29-.47-.37z'], ['#ffe08a', oval(-.34, -.35, .035) + oval(-.23, -.35, .035)], ['#7ee06a', oval(-.12, -.35, .035)]];
const EYES = { ok: [['#ffffff', oval(.07, -.68, .055, .075) + oval(.27, -.68, .055, .075)]], ow: [['#ff8a8a', 'M.0-.74L.04-.78.08-.73.12-.78.16-.74.115-.68.16-.62.12-.58.08-.63.04-.58.0-.62.045-.68zM.2-.74L.24-.78.28-.73.32-.78.36-.74.315-.68.36-.62.32-.58.28-.63.24-.58.2-.62.245-.68z']], yay: [['#7ee06a', 'M.0-.62Q.08-.8.16-.62L.13-.6Q.08-.7.03-.6zM.2-.62Q.28-.8.36-.62L.33-.6Q.28-.7.23-.6z']] };
const DRAW = {
  cable(c) { for (const [w, col] of [[.17, INK], [.09, '#3fae5a']]) line(c, col, w, 'M-.42-.08Q-.5-.5-.1-.42T.24-.12Q0 .02-.18-.16T.1-.5Q.46-.5.36-.1'); box(c, INK, .28, -.24, .2, .2, .03); box(c, '#e9edf5', .32, -.05, .04, .06); box(c, '#e9edf5', .4, -.05, .04, .06); },
  floppy(c, x = 0, col = '#3d84e0') { box(c, INK, x - .38, -.86, .76, .86, .06); box(c, col, x - .33, -.81, .66, .76, .04); box(c, '#cfd8e6', x - .17, -.81, .34, .26, .02); box(c, INK, x + .03, -.77, .08, .18); box(c, '#fff', x - .23, -.44, .46, .37, .03); box(c, '#c3cbdc', x - .17, -.36, .34, .05); box(c, '#c3cbdc', x - .17, -.25, .26, .05); },
  crt(c) { box(c, INK, -.6, -1.14, 1.2, .98, .12); box(c, '#ead9b0', -.55, -1.09, 1.1, .88, .09); box(c, INK, -.43, -.98, .86, .62, .1); box(c, '#5fc3b0', -.38, -.93, .76, .52, .07); line(c, INK, .06, 'M-.14-.8V-.72M.14-.8V-.72M-.16-.5Q0-.66.16-.5'); box(c, INK, -.34, -.2, .68, .2, .05); box(c, '#cdb988', -.29, -.16, .58, .12, .03); dot(c, '#e0315a', .44, -.29, .04); },
  pc(c) { box(c, INK, -.48, -1.8, .96, 1.8, .07); box(c, '#ead9b0', -.43, -1.75, .86, 1.7, .05); box(c, '#cdb988', .27, -1.75, .16, 1.7, .04); for (const y of [-1.62, -1.38]) { box(c, INK, -.34, y, .54, .16, .03); box(c, '#8b93ab', -.3, y + .06, .46, .035); } dot(c, '#7ee06a', -.27, -1.02, .06); dot(c, '#e0315a', -.08, -1.02, .06); for (let i = 0; i < 5; i++) box(c, '#a8966a', -.32, -.72 + i * .12, .5, .05, .02); },
  row(c) { DRAW.floppy(c, -.76, '#e0315a'); DRAW.floppy(c, 0, '#3d84e0'); DRAW.floppy(c, .76, '#9a5bd0'); },
  popup(c, col, k) { box(c, INK, -.78, -.55, 1.56, 1.1, .09); box(c, '#fff', -.73, -.5, 1.46, 1, .06); box(c, col, -.73, -.5, 1.46, .26, .06); box(c, '#fff', .48, -.45, .17, .16, .03); line(c, INK, .035, 'M.52-.41L.61-.33M.61-.41L.52-.33'); if (k) { c.font = '800 .34px Roboto,system-ui,sans-serif'; } caption(c, k === 'sway' ? 'FREE!' : k === 'low' ? 'YOU WIN!' : 'SALE!', 0, -.03, k === 'low' ? .27 : .36, col, null); box(c, '#ffd23f', -.4, .22, .8, .19, .08); box(c, INK, -.2, .29, .4, .05, .02); },
  roll(c) { dot(c, INK, 0, 0, .5); dot(c, '#c98a4a', 0, 0, .44); line(c, '#8a5a2b', .06, 'M-.4 0H.4M0-.4V.4M-.28-.28L.28.28M.28-.28L-.28.28'); dot(c, INK, 0, 0, .17); dot(c, '#3fae5a', 0, 0, .12); }
};
const TINT = [['#e8f3f4', '#d5e7ea', '#b9d3da', '#c7dee3'], ['#fdeee2', '#f8dfcc', '#ecc4a8', '#f3d3bb'], ['#efe9fa', '#e0d7f3', '#c6b8e6', '#d5caee'], ['#e6f1fd', '#d2e4f8', '#b0cdee', '#c3daf4'], ['#fbeaf0', '#f5d8e3', '#e6b6c9', '#efc9d8']];
const strip = (w, h, draw) => { const q = document.createElement('canvas'), k = q.getContext('2d'); q.width = w * 36; q.height = h * 36; k.scale(36, 36); draw(k); return (c, off, y, W) => { for (let x = -(off % w); x < W; x += w) c.drawImage(q, x, y, w + .03, h); }; };
const towns = new Map(), town = n => { if (!towns.has(n)) towns.set(n, [strip(26, 7, c => { const r = rng(3); c.fillStyle = TINT[n][3]; for (let x = 0; x < 26; x += 1.3) { const h = 2 + r() * 3.6, w = 1.3; c.fillRect(x, 7 - h, w + .02, h); if (r() < .4) c.fillRect(x + .6, 7 - h - .8, .08, .8); } }), strip(22, 5, c => { const r = rng(8); for (let x = 0; x < 22; x += 2.2) { const h = 1.2 + r() * 2.6, w = 1.5 + r() * .7; c.fillStyle = TINT[n][2]; c.fillRect(x, 5 - h, w, h); c.fillStyle = TINT[n][1]; for (let y = 5 - h + .3; y < 4.6; y += .5) for (let q = .2; q < w - .3; q += .45) if (r() < .55) c.fillRect(x + q, y, .22, .25); } })]); return towns.get(n); };
function view(G) {
  const { p, lv } = G, tall = G.tall || 1.4, W = near(13 / tall, 12, 25), H = W * near(tall, .45, 1.6), GY = H > 14 ? H - 4.6 : H - 3, PX = W > 14 ? 3.4 : 2.5; let clock = 0, said = '', begun = G.s.t > 0; const fingers = new Map(), look = Object.keys(LV).indexOf(lv); G.s.j = G.s.d = 0;
  const tint = s => p.endless ? Math.floor(s.x / 450) % 5 : look % 5;
  const paper = layer(W, H, (c) => { const n = tint(G.s); c.fillStyle = TINT[n][0]; c.fillRect(0, 0, W, H); c.strokeStyle = TINT[n][1]; c.lineWidth = .03; c.beginPath(); for (let x = .5; x < W; x += 1) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = GY % 1; y < H; y += 1) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); });
  const waves = (c, x, y, z, n, col) => { c.strokeStyle = col; c.lineWidth = z * .16; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x, y, z * (.35 + i * .33), -Math.PI * .75, -Math.PI * .25); c.stroke(); } dot(c, col, x, y - z * .02, z * .13); };
  const cloud = (c, x, y, z) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(x - z * .7, y, z * .5, 0, 7); c.arc(x, y - z * .3, z * .7, 0, 7); c.arc(x + z * .75, y, z * .48, 0, 7); c.rect(x - z * .7, y, z * 1.45, z * .5); c.fill(); };
  const tower = (c, x, s) => { line(c, INK, .16, `M${x - 1.1} ${GY}L${x} ${GY - 6.4}L${x + 1.1} ${GY}M${x - .83} ${GY - 1.6}H${x + .83}M${x - .55} ${GY - 3.2}H${x + .55}M${x - .27} ${GY - 4.8}H${x + .27}`); line(c, INK, .08, `M${x - .83} ${GY - 1.6}L${x + .55} ${GY - 3.2}M${x + .83} ${GY - 1.6}L${x - .55} ${GY - 3.2}M${x - 1.05} ${GY}L${x + .83} ${GY - 1.6}M${x + 1.05} ${GY}L${x - .83} ${GY - 1.6}`); const n = 1 + Math.floor(s.t / 14) % 3; waves(c, x, GY - 6.5, 1.5, s.done ? n : 3, s.done ? '#3fae5a' : 'rgba(43,51,80,.35)'); dot(c, '#e0315a', x, GY - 6.5, .2); };
  const me = (c, s) => {
    const x = PX, y = GY - Math.max(-6, s.y), low = s.d && !s.over, air = s.y > 0, f = Math.floor(s.t / 4) % 4, yay = s.done > 60, hop = yay ? Math.abs(Math.sin(s.done * .16)) * .45 : 0; if (!(s.over && s.hit && THINGS[s.hit].gap)) { c.fillStyle = 'rgba(43,51,80,.18)'; c.beginPath(); c.ellipse(x, GY + .06, .5 * (1 - Math.min(.6, s.y * .2)), .09, 0, 0, 7); c.fill(); }
    c.save(); c.translate(x, y - hop); if (s.over) c.rotate(Math.min(.5, s.over * .04) * -1); const still = !go.going || yay || s.over, k = low ? .55 : 1; c.save(); if (low) c.scale(1.1, .6); // legs first, then the box
    const leg = (bx, a, b) => { for (const [col, w] of [[INK, .16]]) line(c, col, w, `M${bx} -.3L${bx + a * .5} ${-.16 - b * .4}L${bx + a} ${-.05 - b}`); box(c, INK, bx + a - .08, -.1 - b, .24, .11, .05); }; if (still && !air) { leg(-.2, 0, 0); leg(.2, 0, 0); } else if (air) { leg(-.2, -.16, .1); leg(.2, .16, .14); } else { const L = [[.24, 0], [0, .02], [-.24, .06], [.02, .2]], a = L[f], b = L[(f + 2) % 4]; leg(-.16, ...a); leg(.18, ...b); }
    c.restore(); c.translate(0, low ? .02 : still ? 0 : -Math.abs(Math.sin(s.t * .39)) * .05); if (low) c.scale(1.12, .56); stamp(c, ROUTER, 0, 0, 1); stamp(c, s.over ? EYES.ow : yay ? EYES.yay : EYES.ok, 0, 0, 1); c.restore(); if (yay) waves(c, x - .05, GY - 1.75 - hop, .8, 1 + Math.floor(s.done / 8) % 3, '#3fae5a');
  };
  const paint = sketch(G, W, H, c => {
    const s = G.s, n = tint(s), cam = s.x - PX, L = things(p, s.x), [far, close] = town(n); paper(c, n); for (let i = 0; i < 3; i++) { const w = W + 6, x = ((i * w / 3 + 5 - s.x * .06) % w + w) % w - 3, y = 1.9 + (i % 2) * 1.5 + (H > 14 ? 2.2 : .6); cloud(c, x, y, .8 + i * .15); if (i === 1) { waves(c, x, y + .32, .62, 3, TINT[n][2]); line(c, '#e0315a', .1, `M${x - .5} ${y - .62}L${x + .5} ${y + .36}`); } }
    far(c, s.x * .1, GY - 7, W); close(c, s.x * .28, GY - 5, W);
    // the ground, with its holes
    c.fillStyle = '#fff'; c.fillRect(0, GY, W, H - GY); let from = 0; c.strokeStyle = INK; c.lineWidth = .1; c.beginPath(); const holes = []; for (let k = Math.max(0, s.i - 3); k < L.length && L[k].x - cam < W + 3; k++) if (THINGS[L[k].k].gap) { const a = L[k].x - cam, w = THINGS[L[k].k].w / 2; holes.push([a - w, a + w]); } for (const [a, b] of holes) { if (a > from) { c.moveTo(from, GY + .05); c.lineTo(a, GY + .05); } from = Math.max(0, b); } if (from < W) { c.moveTo(from, GY + .05); c.lineTo(W, GY + .05); } c.stroke();
    c.fillStyle = TINT[n][2]; for (let k = Math.floor(cam / 1.7); k * 1.7 - cam < W; k++) { const x = k * 1.7 - cam + (k * 7 % 5) * .2; if (!holes.some(([a, b]) => x > a - .5 && x < b + .2)) c.fillRect(x, GY + .3 + (k * 3 % 4 + 4) % 4 * .16, .34, .06); } for (const [a, b] of holes) { const g = c.createLinearGradient(0, GY, 0, GY + 1.6); g.addColorStop(0, INK); g.addColorStop(1, 'rgba(43,51,80,0)'); c.fillStyle = g; c.fillRect(a, GY, b - a, 1.6); line(c, INK, .1, `M${a} ${GY + .05}V${GY + .5}M${b} ${GY + .05}V${GY + .5}`); for (let i = 0; i < 3; i++) { c.globalAlpha = (Math.floor(s.t / 12) % 3 === i) ? 1 : .35; dot(c, '#fff', (a + b) / 2 + (i - 1) * .38, GY + .55, .09); } c.globalAlpha = 1; }
    if (!p.endless) { const x = p.len + 6.6 - cam; if (x < W + 3) tower(c, x, s); }
    for (let k = Math.max(0, s.i - 3); k < L.length; k++) { const o = L[k], q = THINGS[o.k], [wx, , lo, hi] = place(o, s.x, s.t), x = wx - cam; if (o.x - cam > W + 14) break; if (q.gap || x > W + 2 || x < -2) continue; if (o.k === 'roll') sprite(c, 'rrroll', [-.55, -.55, 1.1, 1.1], x, GY - .5, 1, DRAW.roll, false, -s.t * .2); else if (hi > 1 && lo > .1 || q.sway) { const y = GY - (lo + hi) / 2; c.fillStyle = 'rgba(43,51,80,.14)'; c.beginPath(); c.ellipse(x, GY + .06, .6, .08, 0, 0, 7); c.fill(); sprite(c, 'rr' + o.k, [-.85, -.6, 1.7, 1.2], x, y, 1, k1 => DRAW.popup(k1, { high: '#e0315a', low: '#3d84e0', sway: '#9a5bd0' }[o.k], o.k)); } else sprite(c, 'rr' + o.k, [-1.25, -1.9, 2.5, 2], x, GY, 1, k1 => DRAW[o.k](k1)); }
    for (const f of s.fx) { const u = f.a / 32, x = f.x - cam, y = GY - f.y; if (f.k === 'dust') { c.globalAlpha = .5 * (1 - u); for (let i = 0; i < 4; i++) dot(c, TINT[n][2], x - .2 - i * .16 - u * .3, y - .08 - u * .25 * (i % 2 + 1), .1 + u * .1); c.globalAlpha = 1; } else if (f.k === 'crash') { c.globalAlpha = 1 - u; for (let i = 0; i < 9; i++) dot(c, i % 3 ? '#ffd23f' : '#e0315a', x + .3 + Math.cos(i * .7) * u * 1.7, y + Math.sin(i * .7) * u * 1.5, .13 * (1 - u * .6)); c.globalAlpha = 1; } else if (f.k === 'none') { c.globalAlpha = 1 - u; caption(c, 'No jumps left!', near(x + 1.4, 2.6, W - 2.6), y - .7 - u * .4, .6, '#e0315a', '#fff'); c.globalAlpha = 1; } }
    me(c, s); const big = H > 14 ? 1 : .75;
    if (begun) { if (p.endless) caption(c, `${meters(s)} m`, W / 2, .95 * big + .2, 1.05 * big, INK, '#fff'); else { const w = W - 2, u = near(s.x / p.len, 0, 1); box(c, '#fff', 1, .62, w, .34, .17); box(c, INK, 1.06, .68, w - .12, .22, .11); if (u > .01) box(c, u >= 1 ? '#7ee06a' : '#ffa274', 1.06, .68, Math.max(.22, (w - .12) * u), .22, .11); dot(c, '#fff', 1.06 + (w - .12) * u, .79, .27); dot(c, '#ff7a45', 1.06 + (w - .12) * u, .79, .2); } if (p.most) { const n2 = p.most - s.n; caption(c, `${many(n2, 'jump')} left`, W / 2, 1.65, .72, n2 < 4 ? '#e0315a' : INK, '#fff'); } }
    if (s.done > 55) caption(c, 'Connected!', W / 2, H > 14 ? 2.1 : 1.9, 1.1, '#2f8a46', '#fff');
    // where to press
    const by = (GY + H) / 2 + .45, hold = go.going; for (const [x, w, k, t] of [[.35, W * .42 - .5, 'd', 'Duck'], [W * .42 + .1, W * .58 - .45, 'j', 'Jump']]) { const on = s[k] && hold; c.globalAlpha = on ? .3 : .1; box(c, INK, x, by - .8, w, 1.6, .5); c.globalAlpha = on ? 1 : .6; caption(c, t, x + w / 2 + .35, by, .62, INK, null); line(c, INK, .13, k === 'j' ? `M${x + w / 2 - 1.15} ${by + .3}V${by - .3}M${x + w / 2 - 1.4} ${by - .05}L${x + w / 2 - 1.15} ${by - .32}L${x + w / 2 - .9} ${by - .05}` : `M${x + w / 2 - 1.15} ${by - .3}V${by + .3}M${x + w / 2 - 1.4} ${by + .05}L${x + w / 2 - 1.15} ${by + .32}L${x + w / 2 - .9} ${by + .05}`); c.globalAlpha = 1; }
    if (!go.going && !G.won && !s.over && !s.done) { const y = GY - (H > 14 ? 5.8 : 5.2); c.fillStyle = 'rgba(43,51,80,.9)'; c.fillRect(0, y, W, 2.3); caption(c, begun ? 'Paused' : 'No internet', W / 2, y + .75, .85, '#fff', null); caption(c, begun ? 'Tap to go on' : 'Tap to start running', W / 2, y + 1.65, .58, '#ffd9c6', null); }
  }, 2);
  const let_go = () => { fingers.clear(); G.s.j = G.s.d = 0; };
  function step(dt) {
    clock += dt; while (clock > 1 / SEC) { clock -= 1 / SEC; const s = G.s; tick(p, s); if (p.endless && G.rec && meters(s) > (G.rec.peak || 0)) G.rec.peak = meters(s); if (won(p, s) || lost(p, s)) { let_go(); paint(); return G.check(); } }
    const s = G.s, t = [s.n, s.over > 0, s.done > 0, Math.floor(s.x / 25)].join(); if (t !== said) { said = t; G.live(); } paint();
  }
  const go = live(G, step, () => { let_go(); paint(); }), sync = () => { const v = [...fingers.values()]; G.s.d = v.includes('d') ? 1 : 0; if (!v.includes('j')) G.s.j = 0; }, act = (id, k) => { if (!go.going) { if (go.begin()) begun = true; return; } if (fingers.get(id) === k) return; fingers.set(id, k); if (k === 'j') jump(p, G.s); sync(); }; // the first tap only starts the run
  const cv = G.el.firstChild, up = e => { if (!G.el.contains(cv)) return removeEventListener('keyup', up); if (fingers.delete(e.key)) sync(); }; addEventListener('keyup', up);
  return { w: W, h: H, step, draw() { if (!G.s.t) begun = go.going; paint(); }, land(x, y, id = 0) { act(id, x < W * .42 ? 'd' : 'j'); }, leave(id = 0) { if (fingers.delete(id)) sync(); }, key(k) { if (k === ' ' || k === 'ArrowUp') { act(k, 'j'); return true; } if (k === 'ArrowDown') { act(k, 'd'); return true; } return false; } };
}
ZOG.add({
  id: 'routerunner', name: 'Routerunner', kind: 'Run, jump, duck', arcade: true, noTime: true, room: true, unit: 'run', tags: ['Limited'],
  goal: 'The internet is out! So the router has grown legs, and it\'s running across town to find a signal. Jump, duck, and don\'t trip.',
  theme: { bg: '#edf3f6', rise: '#d3e2e9', line: '#9fbac6', text: '#2b3350', dim: '#4d5878', hot: '#b8431a', ink: '#ffffff' },
  art: '<rect width="120" height="90" fill="#e8f3f4"/><path d="M10 0V90M30 0V90M50 0V90M70 0V90M90 0V90M110 0V90M0 12H120M0 32H120M0 52H120" stroke="#d5e7ea"/><path d="M0 72V48H12V40H24V54H38V34H50V72zM62 72V50H76V42H88V58H100V38H112V50H120V72z" fill="#c7dee3"/><rect y="72" width="120" height="18" fill="#fff"/><path d="M0 73H120" stroke="#2b3350" stroke-width="2.500"/><path d="M8 80h9M40 83h9M70 79h9M98 83h9" stroke="#b9d3da" stroke-width="2"/><g transform="translate(40 60) scale(27)"><path d="M-.2-.3L-.3-.12-.1.05M.2-.3L.42-.2.4.02" fill="none" stroke="#2b3350" stroke-width=".15" stroke-linecap="round" stroke-linejoin="round"/>' + ZOG.svg(ROUTER) + ZOG.svg(EYES.ok) + '</g><g transform="translate(92 72) scale(24)"><rect x="-.38" y="-.86" width=".76" height=".86" rx=".06" fill="#2b3350"/><rect x="-.33" y="-.81" width=".66" height=".76" rx=".04" fill="#3d84e0"/><rect x="-.17" y="-.81" width=".34" height=".26" fill="#cfd8e6"/><rect x=".03" y="-.77" width=".08" height=".18" fill="#2b3350"/><rect x="-.23" y="-.44" width=".46" height=".37" fill="#fff"/></g><g fill="none" stroke-linecap="round" stroke-width="3" stroke="#b9d3da"><path d="M84 25q8-7 16 0M79 19q13-11 26 0M89 31q3-2.500 6 0"/></g><path d="M82 11L102 33" stroke="#e0315a" stroke-width="3" stroke-linecap="round"/><path d="M14 50h9M10 58h11M16 66h6" stroke="#2b3350" stroke-width="1.800" stroke-linecap="round" opacity=".5"/>',
  keys: 'Space or up jumps, and down ducks.',
  rules: ['Tap the right side to <b>jump</b>. A quick tap is a small hop, and holding on makes it a big leap.', 'Hold the left side to <b>duck</b>. In the air, it brings you down in a hurry.', 'Jump over floppy disks, old monitors, cables and holes. Duck under the pop-ups that hang high, and jump over the low ones.', 'Some pop-ups float up and down, and cable reels come rolling towards you.', 'In the levels with a set number of jumps, duck where you can, and clear two things in one leap.', 'Tripped? Tap the board to try the same run again. On a keyboard, use the up and down arrows.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, best: v.endless ? n => n ? `best: ${n} m` : '' : undefined }])), make, start, won, lost, view, rev: 1,
  clock: (p, s) => `${meters(s)} m`, extra: (p, s) => p.endless ? `${END[s.hit] || 'Crashed'} after ${many(meters(s), 'meter')}.` : p.most ? `Connected! ${s.n < p.most ? `And ${many(p.most - s.n, 'jump')} to spare.` : 'With your very last jump!'}` : `Connected! ${many(s.n, 'jump')}, and not a single trip.`,
  status: (p, s) => s.over ? `${END[s.hit] || 'Crashed'}!` : s.done ? 'Four bars! The internet is back.' : !s.t ? 'Right side to jump, left side to duck.' : p.most ? `${many(Math.max(0, p.most - s.n), 'jump')} left.` : p.endless ? 'Keep running!' : `${many(Math.max(1, Math.round((p.len - s.x) / 25) * 25), 'meter')} to go.`
});
ZOG.get('routerunner').parts = { LV, THINGS, make, tick, jump, things, place, hits, fewest, pace, start, won, lost, passed, thing, ARC, quick, TALL, LOW, SIDE };
}
