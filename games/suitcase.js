/* Suitcase: FreeCell, with every card face up and a few loose spots. A solver plays every deal first, so each one can be won. */
{
const { shuffle, range } = ZOG;
/* cells = loose spots, wide = how much looking ahead a deal takes: [at least, at most]. */
const LV = {
  easy: { name: 'Easy', info: '4 free cells, and a deal that\'s kind to you', little: true, cells: 4, wide: [0, 8] },
  medium: { name: '4 free cells', info: 'Every deal can be won', cells: 4, wide: [16, 1e9] },
  hard: { name: '3 free cells', info: 'Every deal can be won', cells: 3, wide: [16, 1e9] },
  expert: { name: '2 free cells', info: 'Every deal can be won', cells: 2, wide: [32, 1e9] }
};
// Cards are numbered suit * 13 + rank.
const rank = c => c % 13, suitOf = c => Math.floor(c / 13), warm = u => u & 1, top = a => a[a.length - 1];

/* State: t = columns, c = loose spots (-1 is empty), f = how many of each suit are packed (d and st are left over from when Spider was in here too).
   Moves are [from, to, count]: 0-7 columns, 20-23 loose spots, 30 packed. */
const CELL = 20, HOME = 30;
const start = p => ({ t: range(8).map(i => p.deck.filter((_, k) => k % 8 === i)), d: Array(8).fill(0), c: Array(p.cells).fill(-1), f: [0, 0, 0, 0], st: [] });
const joins = (p, c, on) => rank(c) === rank(on) - 1 && warm(suitOf(c)) !== warm(suitOf(on));
/** How many cards at the end of a column hang together and can move as one. */
function tail(p, s, a) { const A = s.t[a]; let n = A.length ? 1 : 0; while (n && n < A.length && joins(p, A[A.length - n], A[A.length - n - 1])) n++; return n; }
/** How many cards can move at once, going through the loose spots and empty columns. */
const room = (p, s, b) => (s.c.filter(c => c < 0).length + 1) * 2 ** s.t.filter((a, i) => !a.length && i !== b).length;
function legal(p, s, [a, b, n]) {
  if (a === b) return false;
  const c = a >= CELL ? s.c[a - CELL] : s.t[a][s.t[a].length - n]; if (c === undefined || c < 0 || a >= CELL && n !== 1 || a < CELL && n > tail(p, s, a)) return false;
  if (b === HOME) return n === 1 && s.f[suitOf(c)] === rank(c); if (b >= CELL) return n === 1 && s.c[b - CELL] === -1;
  return n <= room(p, s, b) && (!s.t[b].length || joins(p, c, top(s.t[b])));
}
function apply(p, s, [a, b, n]) {
  const L = a >= CELL ? [s.c[a - CELL]] : s.t[a].splice(-n); if (a >= CELL) s.c[a - CELL] = -1;
  if (b === HOME) s.f[suitOf(L[0])]++; else if (b >= CELL) s.c[b - CELL] = L[0]; else s.t[b].push(...L); return s;
}
const done = (p, s) => s.f.every(v => v === 13);
/** A card that can be packed now and could never be of any use on the board: every card that could go on it is already packed. */
const safe = (p, f, c) => { const u = suitOf(c), r = rank(c); return f[u] === r && (r < 2 || range(4).every(v => warm(v) === warm(u) || f[v] >= r)); };
/** Everything that can go up without a thought, as moves. */
function tidy(p, s) { const out = []; for (let go = true; go;) { go = false; for (const a of [...range(8), ...range(p.cells).map(i => CELL + i)]) { const c = a >= CELL ? s.c[a - CELL] : top(s.t[a]); if (c !== undefined && c >= 0 && safe(p, s.f, c)) { apply(p, s, [a, HOME, 1]); out.push([a, HOME, 1]); go = true; } } } return out; }

/* ---------- The solver. It keeps the most promising positions at every step (a "beam"), and tries again with more of them if that fails.
   A column is { a: cards, h: a number that stands for it, v: how tidy it is }, and moves only rebuild the columns they touch. ---------- */
const hash = (A, d) => { let h = 7 + d; for (let i = 0; i < A.length; i++) h = Math.imul(h ^ A[i] + 1, 16777619) + i | 0; h = Math.imul(h ^ h >>> 15, 0x5bd1e995); return (h ^ h >>> 13) >>> 0; };
const fcCol = A => { let v = 0, low = 99; for (let i = 0; i < A.length; i++) { const c = A[i], r = c % 13; if (i && !(r === A[i - 1] % 13 - 1 && (c / 13 ^ A[i - 1] / 13) & 1)) v -= 2; if (r > low) v -= 1.5; else low = r; } return { a: A, h: hash(A, 0), v }; };
function* think(p, s0, width) {
  const cells = p.cells, mk = (t, c, f, up, m) => { const q = { t, c, f, up, m, h: 0, v: 0 }; return q; };
  const seal = q => { // send up what's safe, then work out what the position is worth
    for (let go = true; go;) { go = false; const f = q.f, ok = c => { const u = c / 13 | 0, r = c % 13; return f[u] === r && (r < 2 || f[u ^ 1] >= r && f[u ^ 3] >= r); };
      for (let i = 0; i < 8; i++) { const A = q.t[i].a; if (A.length && ok(A[A.length - 1])) { f[A[A.length - 1] / 13 | 0]++; q.t[i] = fcCol(A.slice(0, -1)); q.m.push([i, HOME, 1]); go = true; } }
      for (let i = 0; i < cells; i++) if (q.c[i] >= 0 && ok(q.c[i])) { f[q.c[i] / 13 | 0]++; q.c[i] = -1; q.m.push([CELL + i, HOME, 1]); go = true; } }
    let h = 0, v = 0, empty = 0; const f = q.f; for (let i = 0; i < 8; i++) { const C = q.t[i]; h = h + C.h; v += C.v; if (!C.a.length) empty++; for (let k = 0; k < C.a.length; k++) { const c = C.a[k]; if (c % 13 === f[c / 13 | 0]) v -= 1.6 * (C.a.length - 1 - k); } }
    let free = 0; for (let i = 0; i < cells; i++) if (q.c[i] < 0) free++; else h += Math.imul(q.c[i] + 3, 0x9e3779b1) >>> 0; const n = f[0] + f[1] + f[2] + f[3]; q.h = h * 64 + f[0] * 27 + f[1] * 9 + f[2] * 3 + f[3]; q.n = n; q.v = v + n * 3.2 + free * 2.4 + empty * 4 + (free + empty ? 0 : -8) - (Math.max(...f) - Math.min(...f)) * .7; return q;
  };
  let L = [seal(mk(s0.t.map(A => fcCol(A.slice())), s0.c.slice(), s0.f.slice(), null, []))], seen = new Set([L[0].h]);
  for (let d = 0; d < 130; d++) {
    const N = []; for (const q of L) {
      if (q.n === 52) { const out = []; for (let k = q; k; k = k.up) out.unshift(...k.m); return out; }
      const { t, c, f } = q; let free = 0, slot = -1, empty = 0, hole = -1; for (let i = 0; i < cells; i++) if (c[i] < 0) { free++; if (slot < 0) slot = i; } for (let i = 0; i < 8; i++) if (!t[i].a.length) { empty++; if (hole < 0) hole = i; }
      const add = (a, b, n) => { const T = t.slice(), C = c.slice(), F = f.slice(); let M; if (a < CELL) { const A = t[a].a; M = A.slice(A.length - n); T[a] = fcCol(A.slice(0, A.length - n)); } else { M = [c[a - CELL]]; C[a - CELL] = -1; } if (b === HOME) F[M[0] / 13 | 0]++; else if (b >= CELL) C[b - CELL] = M[0]; else T[b] = fcCol(T[b].a.concat(M)); const z = seal(mk(T, C, F, q, [[a, b, n]])); if (!seen.has(z.h)) { seen.add(z.h); N.push(z); } };
      for (let a = 0; a < 8; a++) { const A = t[a].a; if (!A.length) continue; let n = 1; while (n < A.length && A[A.length - n] % 13 === A[A.length - n - 1] % 13 - 1 && (A[A.length - n] / 13 ^ A[A.length - n - 1] / 13) & 1) n++; const c0 = A[A.length - 1], most = (free + 1) << empty;
        if (f[c0 / 13 | 0] === c0 % 13) add(a, HOME, 1); if (slot >= 0) add(a, CELL + slot, 1);
        for (let b = 0; b < 8; b++) { if (b === a || !t[b].a.length) continue; const o = top(t[b].a), k = o % 13 - c0 % 13; if (k < 1 || k > n || k > most) continue; if ((A[A.length - k] / 13 ^ o / 13) & 1) add(a, b, k); }
        if (hole >= 0) { const m = Math.min(n, (free + 1) << empty - 1); if (m < A.length) add(a, hole, m); } }
      for (let i = 0; i < cells; i++) if (c[i] >= 0) { const o = c[i]; if (f[o / 13 | 0] === o % 13) add(CELL + i, HOME, 1); for (let b = 0; b < 8; b++) if (t[b].a.length) { const u = top(t[b].a); if (u % 13 === o % 13 + 1 && (u / 13 ^ o / 13) & 1) add(CELL + i, b, 1); } if (hole >= 0) add(CELL + i, hole, 1); }
    }
    yield; if (!N.length) return null; N.sort((a, b) => b.v - a.v); L = N.length > width ? N.slice(0, width) : N;
  } return null;
}
/** The solver stops for breath after every step, so a board can be made without the screen freezing. This one goes straight through, unless time runs out. */
function solve(p, s, width, until) { for (const T = think(p, s, width); ;) { const q = T.next(); if (q.done) return q.value; if (until && Date.now() > until) return null; } }
async function make(r, level, breathe) {
  const V = LV[level], p = { deck: shuffle(r, range(52)), cells: V.cells };
  for (const w of [1, 2, 4, 8, 16, 32, 64, 128]) { let way; for (const T = think(p, start(p), w); ;) { const q = T.next(); if (q.done) { way = q.value; break; } await breathe(); } if (way) return w >= V.wide[0] && w <= V.wide[1] ? Object.assign(p, { path: way.map(m => m.join('.')).join(' ') }) : null; if (w >= V.wide[1]) return null; } return null;
}
/* The way to win that's already known, so that one hint follows on from the last. */
const known = new WeakMap(), exact = s => JSON.stringify([s.t, s.c, s.f]), copy = s => JSON.parse(JSON.stringify(s));
function next(p, s) {
  let K = known.get(p); const learn = (q, way) => { q = copy(q); for (const m of way) { K.set(exact(q), m); apply(p, q, m); } };
  if (!K) { known.set(p, K = new Map()); learn(start(p), p.path.split(' ').map(m => m.split('.').map(Number))); } const k = exact(s); if (K.has(k)) return K.get(k);
  const end = Date.now() + 1500; let way = null; for (const w of [2, 8, 30, 120, 400]) if ((way = solve(p, s, w, end)) || Date.now() > end) break; if (way && way.length) learn(s, way); else K.set(k, null); return K.get(k);
}

/** What the move m is for, from the moves that come after it on the way to win. */
function why(p, s, [a, b, n]) {
  const it = n > 1 ? 'them' : 'it', left = a < CELL ? s.t[a].slice(0, -n) : [], c = a >= CELL ? s.c[a - CELL] : s.t[a][s.t[a].length - n], x = copy(s); apply(p, x, [a, b, n]); if (done(p, x)) return ''; let on = null, dug = null;
  if (a < CELL && !left.length) return `, to clear the column`;
  for (let i = 0; i < 40; i++) {
    const m = next(p, x); if (!m) break; const [e, f, k] = m, C = e >= CELL ? x.c[e - CELL] : x.t[e][x.t[e].length - k];
    if (left.includes(C) && e === a) { const under = C === left[left.length - k] || k > 1; if (f === HOME) return under && C === top(left) ? `, to free ${say(C)} under ${it}` : `, to dig down to ${say(C)}`; if (!dug) { dug = i < 8 && x.t[e].length === left.length ? `, to get at ${say(C)} under ${it}` : ''; if (dug && i < 3) return dug; } }
    if (!on && b < CELL && f === b && b !== HOME) { on = `, so ${say(C)} can go on ${it}`; if (a >= CELL || i < 2) return on; } apply(p, x, m);
  }
  return dug || on || (a >= CELL ? ', to free up a loose spot' : b === HOME ? '' : ', to get the cards below moving');
}

/* ---------- How it looks: cards like old luggage labels ---------- */
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['anchors', 'suns', 'palms', 'balloons'], say = c => `the ${{ 0: 'ace', 10: 'jack', 11: 'queen', 12: 'king' }[rank(c)] || RANKS[rank(c)]} of ${SUITS[suitOf(c)]}`;
/* Each suit's picture, about one unit wide. Anchors and palms are the dark suits, suns and balloons the warm ones. */
const PIP = [
  'M-.06-.24H.06V.3Q.24.27.28.1L.2.12.33-.04.42.14.36.12Q.3.44 0 .46-.3.44-.36.12L-.42.14-.33-.04-.2.12-.28.1Q-.24.27-.06.3zM-.2-.2H.2V-.1H-.2zM0-.48a.13.13 0 1 0 .001 0zM0-.4a.05.05 0 1 1-.001 0z',
  ZOG.oval(0, 0, .22) + range(8).map(i => { const a = i * Math.PI / 4, q = (n, b) => `${(Math.cos(a + b) * n).toFixed(3)} ${(Math.sin(a + b) * n).toFixed(3)}`; return `M${q(.27, -.24)}L${q(.47, 0)}L${q(.27, .24)}z`; }).join(''),
  'M-.05.46Q.04.16-.03-.1L.05-.1Q.12.16.09.46zM0-.1Q-.2-.02-.3.16-.42-.06-.22-.14-.4-.16-.46-.02-.46-.28-.2-.26-.28-.36-.36-.36-.12-.52 0-.24.12-.52.36-.36.28-.36.2-.26.46-.28.46-.02.4-.16.22-.14.42-.06.3.16.2-.02 0-.1z',
  'M0-.48C.24-.48.36-.32.36-.14.36.06.16.16.12.24H-.12C-.16.16-.36.06-.36-.14-.36-.32-.24-.48 0-.48zM-.1.3H.1L.08.46H-.08z'
], DARK = ['#24407a', '#b3243f'];
const pip = (k, u, col, x, y, z) => { k.save(); k.translate(x, y); k.scale(z, z); k.fillStyle = col; k.fill(ZOG.path(PIP[u])); k.restore(); };
const box = (k, x, y, w, h, r, col, line, t) => { k.beginPath(); k.roundRect(x, y, w, h, r); if (col) { k.fillStyle = col; k.fill(); } if (line) { k.strokeStyle = line; k.lineWidth = t; k.stroke(); } };
const letter = (k, t, x, y, z, col, most) => { k.save(); k.translate(x, y); k.scale(z / 100, z / 100); k.font = '800 100px Roboto,system-ui,sans-serif'; k.fillStyle = col; k.fillText(t, 0, 0, most * 100 / z); k.restore(); };
/** A card, h high. With room to spare on the table the cards are taller, and the numbers in their corners bigger. */
const face = (c, id, x, y, h) => { const u = suitOf(id), r = rank(id), col = DARK[warm(u)], big = h > 1.5; ZOG.sprite(c, `scf${u}-${r}-${h}`, [0, 0, 1, h], x, y, 1, k => {
  box(k, .015, .015, .97, h - .03, .1, '#fff8e8', '#4a2a14', .03); if (big) { letter(k, RANKS[r], .07, .45, .5, col, .46); pip(k, u, col, .775, .275, .4); } else { letter(k, RANKS[r], .08, .385, .4, col, .46); pip(k, u, col, .76, .245, .37); } k.translate(0, (h - 1.4) * 1.34);
  if (r > 9) { box(k, .17, .5, .66, .76, .07, col); k.fillStyle = '#fff8e8'; k.beginPath(); if (r === 10) { k.roundRect(.37, .72, .26, .26, .05); k.rect(.33, .92, .34, .06); k.roundRect(.27, .99, .46, .1, .03); k.fill(); k.fillStyle = col; k.fillRect(.37, .86, .26, .045); k.fillStyle = '#fff8e8'; k.fillRect(.27, 1.12, .46, .035); } else if (r === 11) { k.ellipse(.5, .93, .27, .1, 0, 0, 7); k.fill(); k.beginPath(); k.arc(.5, .84, .15, Math.PI, 0); k.lineTo(.65, .93); k.lineTo(.35, .93); k.fill(); k.fillStyle = col; k.fillRect(.35, .85, .3, .045); k.beginPath(); k.arc(.66, .84, .055, 0, 7); k.fill(); } else { k.moveTo(.25, 1.08); k.lineTo(.22, .72); k.lineTo(.37, .86); k.lineTo(.5, .63); k.lineTo(.63, .86); k.lineTo(.78, .72); k.lineTo(.75, 1.08); k.closePath(); k.fill(); k.fillStyle = col; k.fillRect(.27, .98, .46, .04); } } else pip(k, u, col, .5, .88, .74); }); };

ZOG.add({
  id: 'suitcase', name: 'Suitcase', kind: 'FreeCell', unit: 'deal', pick: 'Free cells', deals: true, tally: true, redeal: true,
  goal: 'FreeCell for the road. Every card is face up. Pack each suit away, from ace to king.',
  theme: { bg: '#4a2a1a', rise: '#6b4028', line: '#a3703f', text: '#fdf0dc', dim: '#e2c19c', hot: '#ffc24a', ink: '#3a2010' },
  art: `<rect width="120" height="90" fill="#1f7f86"/><path d="M45 28v-7q0-5 5-5h20q5 0 5 5v7" fill="none" stroke="#6b3a1c" stroke-width="5"/><rect x="12" y="26" width="96" height="70" rx="9" fill="#c98a45"/><path d="M12 42h96v4H12z" fill="#8f5527"/><path d="M26 26h9v64h-9zM85 26h9v64h-9z" fill="#8f5527"/><path d="M24 38h13v12H24zM83 38h13v12H83z" fill="#ffd98a"/><g transform="rotate(-8 54 58)"><rect x="41" y="41" width="22" height="31" rx="3" fill="#fff8e8"/><path transform="translate(52 57) scale(18)" d="${PIP[1]}" fill="#d0541b"/></g><circle cx="73" cy="58" r="8.5" fill="#fff8e8"/><path transform="translate(73 58) scale(13)" d="${PIP[0]}" fill="#24407a"/>`,
  rules: ['Every card is face up. Stack them downward in alternating colors: blue on red, red on blue. <b>Suns and balloons are red, anchors and palms are blue.</b>', 'The loose spots in the top left hold <b>one card each</b>. The more spots are free, the more cards you can move at once.', 'Pack each suit away in the top right, from ace up to king.', 'Tap a card to send it to the best spot, or drag it where you want it. Every deal can be won.', 'To play the same deal as a friend, pick the same number of free cells and then the same <b>deal number</b>.'],
  keys: 'The arrows go from pile to pile, and Enter picks a card up. Go to another pile and press Enter to put it down, or press Enter twice for the best place. Up and down take more or fewer cards.',
  options: [{ key: 'auto', label: 'Pack away cards you can\'t need any more', def: true }],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, little: v.little }])), make, start, won: done,
  status: (p, s, G) => G && G.say || (n => n ? `${n} of 52 cards packed.` : G && G.hist.length ? 'Tap a card to move it, or drag it.' : 'Suns and balloons are red, anchors and palms are blue. Stack red on blue, and blue on red.')(s.f.reduce((a, b) => a + b)),
  hint(p, s) {
    const m = next(p, s); if (!m) return { text: 'I can\'t find a way to win from here. Undo a few moves and try another way.', lost: true }; const [a, b, n] = m;
    const c = a >= CELL ? s.c[a - CELL] : s.t[a][s.t[a].length - n]; return { m, label: 'Move it', act: s => { apply(p, s, m); }, text: (b === HOME ? `Pack away ${say(c)}` : b >= CELL ? `Put ${say(c)} on a loose spot` : s.t[b].length ? `Move ${say(c)} onto ${say(top(s.t[b]))}` : `Move ${say(c)} to the empty column`) + why(p, s, m) + '.' };
  },
  room: true,
  view(G) {
    const { p, pad } = G, X = (G.tall || 1) > 1.25 ? 1.045 : 1.07, W = 8 * X + .05, H = ZOG.filled(G, W, 8.4, 14.4, 10.9), CH = H < 11.4 ? 1.4 : +Math.min(1.64, 1.4 + (H - 10.9) * .16).toFixed(2), SPREAD = Math.max(.47, Math.min(.48 + (CH - 1.4) * 1.34, H * (H < 11.4 ? .044 : .064))), TOP = CH + .32, x0 = i => (X < 1.05 ? .045 : .06) + i * X, now = () => performance.now();
    let held = null, spots = new Map(), glide = [], raf = 0, last = '', shaky = null; pad.innerHTML = '<button class="key on">Pack the rest</button>'; pad.style.display = 'none';
    const homeX = i => x0(4 + i), auto = s => { if (G.opt('auto')) tidy(p, s); };
    /** SPREAD stops short of the big picture on the card, so nothing of it peeks out. Where every card sits: [card, x, y, place, how many cards from here down]. */
    const layout = s => {
      const out = []; s.c.forEach((c, i) => { if (c >= 0) out.push([c, x0(i), 0, CELL + i, 1]); });
      s.f.forEach((v, u) => { for (let r = 0; r < v; r++) out.push([u * 13 + r, homeX(u), 0, HOME + u, 0]); });
      s.t.forEach((A, a) => { const gap = Math.min(SPREAD, (H - TOP - CH - .05) / Math.max(1, A.length - 1)); A.forEach((c, i) => out.push([c, x0(a), TOP + i * gap, a, A.length - i])); }); return out;
    };
    const back = ZOG.layer(W, H, c => { const slot = (x, y, u) => { box(c, x + .02, y + .02, .96, CH - .04, .1, '#3a1f12', '#8a5a34', .035); c.setLineDash([.09, .07]); box(c, x + .1, y + .1, .8, CH - .2, .06, null, '#6b4028', .025); c.setLineDash([]); if (u !== undefined) pip(c, u, '#7d5030', x + .5, y + CH / 2, .62); }; for (let i = 0; i < 8; i++) slot(x0(i), TOP); for (let i = 0; i < p.cells; i++) slot(x0(i), 0); for (let u = 0; u < 4; u++) slot(homeX(u), 0, u); });
    const ring = (c, x, y, h, col) => box(c, x - .02, y - .02, 1.04, h + .04, .12, null, col, .1);
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(), L = layout(s), late = []; c.clearRect(0, 0, W, H); back(c); const put = (q, x, y) => face(c, q[0], x, y, CH);
      for (const q of L) { const g = glide.length && glide.find(g => g.c === q[0]), h = held && held.cards.includes(q[0]); if (h) { late.push([q, q[1] + held.dx, q[2] + held.dy]); continue; } if (g && t < g.t + g.ms) { const u = Math.max(0, (t - g.t) / g.ms), e = 1 - (1 - u) ** 3; late.push([q, g.x + (q[1] - g.x) * e, g.y + (q[2] - g.y) * e]); continue; } const j = shaky && shaky.cards.includes(q[0]) ? Math.sin((t - shaky.t) / 22) * .06 : 0; put(q, q[1] + j, q[2]); }
      const m = G.hint && G.hint.m; if (m) { const [a, b, k] = m, from = L.filter(q => q[3] === a), one = from[from.length - (a < CELL ? k : 1)]; ring(c, one[1], one[2], from[from.length - 1][2] - one[2] + CH, '#ffc24a'); const e = L.filter(q => q[3] === b).pop(); if (b === HOME) ring(c, homeX(suitOf(one[0])), 0, CH, '#fff'); else if (b >= CELL) ring(c, x0(b - CELL), 0, CH, '#fff'); else ring(c, x0(b), e ? e[2] : TOP, CH, '#fff'); }
      for (const [q, x, y] of late) put(q, x, y); const u = kb.held; if (u) { const A = L.filter(q => q[3] === u.a), one = A[A.length - u.k]; ring(c, one[1], one[2], A[A.length - 1][2] - one[2] + CH, '#7fd0ff'); }
    });
    G.el.firstChild.style.borderRadius = 0; const run = () => { cancelAnimationFrame(raf); const step = () => { const t = now(); glide = glide.filter(g => t < g.t + g.ms); if (shaky && t > shaky.t + 260) shaky = null; paint(); if (G.alive() && (glide.length || shaky)) raf = requestAnimationFrame(step); }; step(); };
    const note = t => { G.say = t; const el = document.getElementById('note'); if (el && !el.querySelector('button')) el.textContent = t; }, nope = (cards, t) => { if (!ZOG.still()) shaky = { cards, t: now() }; G.hint = null; if (t) { G.draw(); G.say = t; note(t); } run(); };
    const hit = (x, y) => { let r = null; for (const q of layout(G.s)) if (x >= q[1] && x <= q[1] + 1 && y >= q[2] && y <= q[2] + CH) r = q; return r; };
    const cardsAt = q => q[3] < CELL ? G.s.t[q[3]].slice(-q[4]) : [q[0]], go = m => G.commit(s => { apply(p, s, m); auto(s); });
    /** Where a tapped card goes: packed away first, then anywhere it fits, an empty column, and last a loose spot. */
    const choose = (a, k) => { const s = G.s, L = [[a, HOME, 1]]; L.push(...range(8).filter(b => s.t[b].length).sort((x, y) => tail(p, s, y) - tail(p, s, x)).map(b => [a, b, k])); if (a >= CELL || k < s.t[a].length) L.push(...range(8).filter(b => !s.t[b].length).map(b => [a, b, k])); if (a < CELL && k === 1) L.push(...s.c.map((_, i) => [a, CELL + i, 1])); return L.find(m => (m[1] !== HOME || k === 1) && legal(p, s, m)); };
    pad.firstChild.onclick = () => G.commit(s => { for (let go = true; go;) { go = false; for (const a of [...range(8), ...range(p.cells).map(i => CELL + i)]) if (legal(p, s, [a, HOME, 1])) { apply(p, s, [a, HOME, 1]); go = true; } } });
    const kb = ZOG.piles(G, { cols: 8,
      piles: () => {
        const s = G.s, L = layout(s), col = a => { const A = L.filter(q => q[3] === a), n = A.length, C = s.t[a].slice().reverse(); return { id: a, first: !a, max: n ? tail(p, s, a) : 0, say: `Column ${a + 1}: ${n ? C.map(say).join(', then ') : 'empty'}.`, box: k => n ? [x0(a), A[n - Math.min(k, n)][2], 1, A[n - 1][2] - A[n - Math.min(k, n)][2] + CH] : [x0(a), TOP, 1, CH] }; };
        return [...range(p.cells).map(i => ({ id: CELL + i, max: s.c[i] >= 0 ? 1 : 0, say: s.c[i] >= 0 ? `Loose spot ${i + 1}: ${say(s.c[i])}.` : `Loose spot ${i + 1}: free.`, box: () => [x0(i), 0, 1, CH] })), { id: HOME, max: 0, say: `Packed away: ${s.f.map((n, u) => `${n} ${SUITS[u]}`).join(', ')}.`, box: () => [homeX(0), 0, homeX(3) + 1 - homeX(0), CH] }, ...range(8).map(col)];
      },
      put(a, b, k) {
        if (legal(p, G.s, [a, b, k])) return go([a, b, k]); const s = G.s, C = a < CELL ? s.t[a].slice(-k) : [s.c[a - CELL]], c = C[0], up = c => say(c).replace('the', 'The');
        nope(C, b === HOME ? k > 1 ? 'Pack them away one at a time.' : `${up(c)} can't be packed yet. ${s.f[suitOf(c)] ? `The next one there is ${say(suitOf(c) * 13 + s.f[suitOf(c)])}` : 'Its ace goes first'}.` : b >= CELL ? s.c[b - CELL] >= 0 ? 'That loose spot is taken.' : 'A loose spot holds one card only.' : k > room(p, s, b) ? `You can only move ${room(p, s, b)} at once right now. Free up a loose spot.` : `${up(c)} doesn't go on ${say(top(s.t[b]))}.`);
      },
      best(a, k) { const m = choose(a, k); if (m) go(m); else nope(a < CELL ? G.s.t[a].slice(-k) : [G.s.c[a - CELL]], 'There\'s no place for that yet.'); },
      name: (a, k) => { if (a >= CELL) return say(G.s.c[a - CELL]); const A = G.s.t[a], c = say(A[A.length - k]); return k > 1 ? `${k} cards, from ${c} down to ${say(top(A))}` : c; }
    });
    /** Nothing is in the way any more: every column already runs downward. */
    const easy = s => s.t.every(A => A.every((c, i) => !i || rank(c) <= rank(A[i - 1]))) && s.f.some(v => v < 13);
    return {
      w: W, h: H,
      draw() {
        const s = G.s, key = JSON.stringify(s), L = layout(s), t = now(); if (key !== last || G.hint) { if (last !== key) G.say = ''; last = key; }
        if (spots.size && !ZOG.still() && !held) { for (const q of L) { const o = spots.get(q[0]); if (o && Math.hypot(o[0] - q[1], o[1] - q[2]) > .02) glide.push({ c: q[0], x: o[0], y: o[1], t, ms: 190 }); } } spots = new Map(L.map(q => [q[0], [q[1], q[2]]]));
        const show = !G.won && easy(s); if ((pad.style.display === 'none') === show) pad.style.display = show ? '' : 'none'; run();
      },
      spots: () => kb.spots(), key: k => kb.key(k),
      tap(x, y) { const q = hit(x, y); if (!q || q[3] >= HOME) return; const k = q[4], a = q[3]; if (a < CELL && k > tail(p, G.s, a)) return nope(cardsAt(q), 'Those cards don\'t hang together, so they can\'t move at once.'); const m = choose(a, k); if (m) go(m); else nope(cardsAt(q), k > room(p, G.s, -1) ? `You can only move ${room(p, G.s, -1)} at once right now. Free up a loose spot.` : ''); },
      drag(x, y, ax, ay, first) { if (first) { const q = hit(ax, ay); if (!q || q[3] >= HOME) return false; if (q[3] < CELL && q[4] > tail(p, G.s, q[3])) { nope(cardsAt(q)); return false; } G.hint = null; held = { a: q[3], k: q[4], cards: cardsAt(q), x: q[1], y: q[2], dx: 0, dy: 0 }; } if (!held) return false; held.dx = x - ax; held.dy = y - ay; if (!raf || !glide.length) paint(); return true; },
      drop() {
        if (!held) return; const h = held, cx = h.x + h.dx + .5, cy = h.y + h.dy; held = null; for (const c of h.cards) { const o = spots.get(c); if (o) spots.set(c, [o[0] + h.dx, o[1] + h.dy]); }
        const b = Math.max(0, Math.min(7, Math.floor(cx / X))), side = cx / X % 1 < .5 ? b - 1 : b + 1, up = cy < 1.15 ? cx > x0(4) - .3 ? [HOME] : [CELL + b, CELL + side] : [], to = [...up, b, side].find(q => q >= 0 && (q < 8 || q >= CELL && q < CELL + p.cells || q === HOME) && legal(p, G.s, [h.a, q, h.k]));
        if (to !== undefined) { G.snap(); apply(p, G.s, [h.a, to, h.k]); auto(G.s); } else if (h.k > room(p, G.s, b) && G.s.t[b].length && joins(p, h.cards[0], top(G.s.t[b]))) setTimeout(() => note(`You can only move ${room(p, G.s, b)} at once right now. Free up a loose spot.`), 0);
      }
    };
  }
});
ZOG.get('suitcase').parts = { start, legal, apply, solve, tidy, done, LV, tail, next, copy };
}
