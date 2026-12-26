/* Suitcase: two more kinds of solitaire, packed in one case. FreeCell has every card face up and a few loose spots. Spider has two decks and ten columns. A solver plays every deal first, so each one can be won. */
{
const { shuffle, range } = ZOG;
/* cells = loose spots in FreeCell, suits = how many kinds of cards Spider uses, wide = how much looking ahead a deal takes: [at least, at most]. */
const LV = {
  easy: { name: 'Easy', info: '4 loose spots, gentle deals', head: 'FreeCell', cells: 4, wide: [0, 8] },
  medium: { name: 'Medium', info: '4 loose spots, trickier deals', cells: 4, wide: [16, 1e9] },
  hard: { name: 'Hard', info: '3 loose spots', cells: 3, wide: [16, 1e9] },
  expert: { name: 'Expert', info: 'Only 2 loose spots', cells: 2, wide: [32, 1e9] },
  spider1: { name: 'One suit', info: 'A good place to start', head: 'Spider', suits: 1, wide: [0, 1e9], beam: [8, 16] },
  spider2: { name: 'Two suits', info: 'Takes some planning', suits: 2, wide: [0, 1e9], beam: [12, 40] },
  spider4: { name: 'Four suits', info: 'As hard as solitaire gets', suits: 4, wide: [0, 1e9], beam: [24, 100] }
};
// Cards are numbered suit * 13 + rank, and the second deck in Spider starts at 52. With fewer suits, some decks share one.
const rank = c => c % 13, suitOf = (p, c) => Math.floor(c % 52 / 13) % (p.suits || 4), warm = u => u & 1, top = a => a[a.length - 1];

/* State: t = columns, d = face-down count in each, c = loose spots (-1 is empty), f = how many of each suit are packed (FreeCell) or the packed suits (Spider), st = cards still to deal.
   Moves are [from, to, count]: 0-9 columns, 20-23 loose spots, 30 packed, 40 deal. */
const CELL = 20, HOME = 30, DEAL = 40;
const start = p => {
  const D = p.deck; if (!p.suits) return { t: range(8).map(i => D.filter((_, k) => k % 8 === i)), d: Array(8).fill(0), c: Array(p.cells).fill(-1), f: [0, 0, 0, 0], st: [] };
  let k = 0; const t = range(10).map(i => { const n = i < 4 ? 6 : 5; k += n; return D.slice(k - n, k); }); return { t, d: t.map(a => a.length - 1), c: [], f: [], st: D.slice(54) };
};
const joins = (p, c, on) => rank(c) === rank(on) - 1 && (p.suits ? true : warm(suitOf(p, c)) !== warm(suitOf(p, on)));
/** How many cards at the end of a column hang together and can move as one. */
function tail(p, s, a) { const A = s.t[a]; let n = A.length ? 1 : 0; while (n && n < A.length - s.d[a] && joins(p, A[A.length - n], A[A.length - n - 1]) && (!p.suits || suitOf(p, A[A.length - n]) === suitOf(p, A[A.length - n - 1]))) n++; return n; }
/** How many cards can move at once in FreeCell, going through the loose spots and empty columns. */
const room = (p, s, b) => p.suits ? 13 : (s.c.filter(c => c < 0).length + 1) * 2 ** s.t.filter((a, i) => !a.length && i !== b).length;
function legal(p, s, [a, b, n]) {
  if (a === DEAL) return s.st.length > 0 && s.t.every(A => A.length); if (a === b) return false;
  const c = a >= CELL ? s.c[a - CELL] : s.t[a][s.t[a].length - n]; if (c === undefined || c < 0 || a >= CELL && n !== 1 || a < CELL && n > tail(p, s, a)) return false;
  if (b === HOME) return !p.suits && n === 1 && s.f[suitOf(p, c)] === rank(c); if (b >= CELL) return !p.suits && n === 1 && s.c[b - CELL] === -1;
  return n <= room(p, s, b) && (!s.t[b].length || joins(p, c, top(s.t[b])));
}
function apply(p, s, [a, b, n]) {
  if (a === DEAL) { s.t.forEach(A => A.push(s.st.pop())); range(10).forEach(i => pack(p, s, i)); return s; }
  const L = a >= CELL ? [s.c[a - CELL]] : s.t[a].splice(-n); if (a >= CELL) s.c[a - CELL] = -1; else if (s.d[a] && s.d[a] === s.t[a].length) s.d[a]--;
  if (b === HOME) s.f[suitOf(p, L[0])]++; else if (b >= CELL) s.c[b - CELL] = L[0]; else { s.t[b].push(...L); if (p.suits) pack(p, s, b); } return s;
}
/** In Spider, a whole suit from king to ace leaves the board. */
function pack(p, s, a) { if (tail(p, s, a) < 13) return; s.f.push(s.t[a].splice(-13)); if (s.d[a] && s.d[a] === s.t[a].length) s.d[a]--; }
const done = (p, s) => p.suits ? s.f.length === 8 : s.f.every(v => v === 13);
/** A card that can be packed now and could never be of any use on the board: every card that could go on it is already packed. */
const safe = (p, f, c) => { const u = suitOf(p, c), r = rank(c); return f[u] === r && (r < 2 || range(4).every(v => warm(v) === warm(u) || f[v] >= r)); };
/** Everything that can go up without a thought, as moves. */
function tidy(p, s) { const out = []; if (p.suits) return out; for (let go = true; go;) { go = false; for (const a of [...range(8), ...range(p.cells).map(i => CELL + i)]) { const c = a >= CELL ? s.c[a - CELL] : top(s.t[a]); if (c !== undefined && c >= 0 && safe(p, s.f, c)) { apply(p, s, [a, HOME, 1]); out.push([a, HOME, 1]); go = true; } } } return out; }

/* ---------- The solver. It keeps the most promising positions at every step (a "beam"), and tries again with more of them if that fails.
   A column is { a: cards as suit * 13 + rank, d: face down, h: a number that stands for it, v: how tidy it is }, and moves only rebuild the columns they touch. ---------- */
const hash = (A, d) => { let h = 7 + d; for (let i = 0; i < A.length; i++) h = Math.imul(h ^ A[i] + 1, 16777619) + i | 0; h = Math.imul(h ^ h >>> 15, 0x5bd1e995); return (h ^ h >>> 13) >>> 0; };
/* FreeCell */
const fcCol = A => { let v = 0, low = 99; for (let i = 0; i < A.length; i++) { const c = A[i], r = c % 13; if (i && !(r === A[i - 1] % 13 - 1 && (c / 13 ^ A[i - 1] / 13) & 1)) v -= 2; if (r > low) v -= 1.5; else low = r; } return { a: A, h: hash(A, 0), v }; };
function* freecell(p, s0, width) {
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
/* Spider. Dealing a new row makes a mess, so the rows are taken one at a time: the best positions before each deal go on to the next. */
const spCol = (A, d) => { let v = -d * 5, run = 1; const n = A.length; if (!n) return { a: A, d: 0, h: hash(A, 0), v: 11, run: 0 };
  for (let i = d + 1; i < n; i++) { const u = A[i - 1], c = A[i]; if (c === u - 1 && c % 13 !== 12) { run++; v += 2.4 + run * .25; } else { run = 1; if (c % 13 === u % 13 - 1) v += .9; else v -= 2.2 + (u % 13 < c % 13 ? .8 : 0); } } if (!d && A[0] % 13 === 12) v += 3; return { a: A, d, h: hash(A, d), v, run }; };
function* spider(p, s0, width) {
  const val = c => suitOf(p, c) * 13 + rank(c), stock = s0.st.map(val), seal = q => { let h = q.f * 977 + q.k * 31, v = q.f * 45; for (let i = 0; i < 10; i++) { h += q.t[i].h; v += q.t[i].v; } q.h = h; q.v = v; return q; };
  const clear = C => { if (C.run < 13) return C; const A = C.a.slice(0, -13), d = C.d && C.d === A.length ? C.d - 1 : C.d; return spCol(A, d); };
  /** You can't deal while a column is empty, so put something in it first, whatever hurts least. */
  const fill = q => { for (;;) { const b = q.t.findIndex(C => !C.a.length); if (b < 0) return q; let best = null; for (let a = 0; a < 10; a++) { const C = q.t[a]; for (let k = 1; k <= C.run && k < C.a.length; k++) { if (k !== C.run && k > 1) continue; const T = q.t.slice(), rest = C.a.slice(0, C.a.length - k); T[a] = spCol(rest, C.d && C.d === rest.length ? C.d - 1 : C.d); T[b] = spCol(C.a.slice(C.a.length - k), 0); const z = seal({ t: T, f: q.f, k: q.k, up: q, m: [a, b, k] }); if (!best || z.v > best.v) best = z; } } if (!best) return null; q = best; } };
  let L = [seal({ t: s0.t.map((A, i) => spCol(A.map(val), s0.d[i])), f: s0.f.length, k: stock.length, up: null, m: null })];
  for (;;) {
    let best = new Map(), front = L; const seen = new Set(L.map(q => q.h)); L.forEach(q => best.set(q.h, q));
    for (let d = 0; d < 60 && front.length; d++) {
      const N = []; for (const q of front) {
        if (q.f === 8) { const out = []; for (let k = q; k.up; k = k.up) out.unshift(k.m); return out; } const t = q.t; let hole = -1; for (let i = 0; i < 10; i++) if (!t[i].a.length) { hole = i; break; }
        for (let a = 0; a < 10; a++) { const C = t[a], A = C.a; if (!A.length) continue; const n = C.run, low = top(A) % 13;
          for (let b = 0; b < 10; b++) { let k; if (b === a) continue; if (t[b].a.length) { const o = top(t[b].a); k = o % 13 - low; if (k < 1 || k > n) continue; if (k < n && A[A.length - k] !== o - 1) continue; if (k === n && A.length > n && A.length - n > C.d && A[A.length - n - 1] % 13 === A[A.length - n] % 13 + 1 && A[A.length - n] !== o - 1) continue; } else { if (b !== hole || n === A.length) continue; k = n; }
            const T = t.slice(), rest = A.slice(0, A.length - k); T[a] = spCol(rest, C.d && C.d === rest.length ? C.d - 1 : C.d); let B = spCol(t[b].a.concat(A.slice(A.length - k)), t[b].d), f = q.f; if (B.run >= 13) { B = clear(B); f++; } T[b] = B; const z = seal({ t: T, f, k: q.k, up: q, m: [a, b, k] }); if (!seen.has(z.h)) { seen.add(z.h); N.push(z); } } }
      }
      yield; N.sort((a, b) => b.v - a.v); front = N.slice(0, width); for (const q of front) best.set(q.h, q);
    }
    if (!L[0].k) return null; const R = [...best.values()].sort((a, b) => b.v - a.v).slice(0, width * 3), N = [], had = new Set();
    for (const q of R) { const g = fill(q); if (!g) continue; const T = []; let k = g.k, f = g.f; for (let i = 0; i < 10; i++) { let C = spCol(g.t[i].a.concat(stock[--k]), g.t[i].d); if (C.run >= 13) { C = clear(C); f++; } T.push(C); } const z = seal({ t: T, f, k, up: g, m: [DEAL, 0, 1] }); if (!had.has(z.h)) { had.add(z.h); N.push(z); } }
    if (!N.length) return null; L = N.sort((a, b) => b.v - a.v).slice(0, width);
  }
}
/** The solver stops for breath after every step, so a board can be made without the screen freezing. This one goes straight through, unless time runs out. */
const think = (p, s, width) => (p.suits ? spider : freecell)(p, s, width);
function solve(p, s, width, until) { for (const T = think(p, s, width); ;) { const q = T.next(); if (q.done) return q.value; if (until && Date.now() > until) return null; } }
async function make(r, level, breathe) {
  const V = LV[level], p = { deck: shuffle(r, range(V.suits ? 104 : 52)) }; if (V.suits) p.suits = V.suits; else p.cells = V.cells;
  for (const w of V.beam || [1, 2, 4, 8, 16, 32, 64, 128]) { let way; for (const T = think(p, start(p), w); ;) { const q = T.next(); if (q.done) { way = q.value; break; } await breathe(); } if (way) return w >= V.wide[0] && w <= V.wide[1] ? Object.assign(p, { path: way.map(m => m.join('.')).join(' ') }) : null; if (w >= V.wide[1]) return null; } return null;
}
/* The way to win that's already known, so that one hint follows on from the last. */
const known = new WeakMap(), exact = s => JSON.stringify([s.t, s.d, s.c, s.f.length ? s.f.map(v => v.length || v) : 0, s.st.length]), copy = s => JSON.parse(JSON.stringify(s));
function next(p, s) {
  let K = known.get(p); const learn = (q, way) => { q = copy(q); for (const m of way) { K.set(exact(q), m); apply(p, q, m); } };
  if (!K) { known.set(p, K = new Map()); learn(start(p), p.path.split(' ').map(m => m.split('.').map(Number))); } const k = exact(s); if (K.has(k)) return K.get(k);
  const end = Date.now() + 1500; let way = null; for (const w of p.suits ? [16, 60, 160] : [2, 8, 30, 120, 400]) if ((way = solve(p, s, w, end)) || Date.now() > end) break; if (way && way.length) learn(s, way); else K.set(k, null); return K.get(k);
}

/* ---------- How it looks: cards like old luggage labels ---------- */
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['anchors', 'suns', 'palms', 'balloons'], say = (p, c) => `the ${{ 0: 'ace', 10: 'jack', 11: 'queen', 12: 'king' }[rank(c)] || RANKS[rank(c)]} of ${SUITS[suitOf(p, c)]}`;
/* Each suit's picture, about one unit wide. Anchors and palms are the dark suits, suns and balloons the warm ones. */
const PIP = [
  'M-.06-.24H.06V.3Q.24.27.28.1L.2.12.33-.04.42.14.36.12Q.3.44 0 .46-.3.44-.36.12L-.42.14-.33-.04-.2.12-.28.1Q-.24.27-.06.3zM-.2-.2H.2V-.1H-.2zM0-.48a.13.13 0 1 0 .001 0zM0-.4a.05.05 0 1 1-.001 0z',
  ZOG.oval(0, 0, .22) + range(8).map(i => { const a = i * Math.PI / 4, q = (n, b) => `${(Math.cos(a + b) * n).toFixed(3)} ${(Math.sin(a + b) * n).toFixed(3)}`; return `M${q(.27, -.24)}L${q(.47, 0)}L${q(.27, .24)}z`; }).join(''),
  'M-.05.46Q.04.16-.03-.1L.05-.1Q.12.16.09.46zM0-.1Q-.2-.02-.3.16-.42-.06-.22-.14-.4-.16-.46-.02-.46-.28-.2-.26-.28-.36-.36-.36-.12-.52 0-.24.12-.52.36-.36.28-.36.2-.26.46-.28.46-.02.4-.16.22-.14.42-.06.3.16.2-.02 0-.1z',
  'M0-.48C.24-.48.36-.32.36-.14.36.06.16.16.12.24H-.12C-.16.16-.36.06-.36-.14-.36-.32-.24-.48 0-.48zM-.1.3H.1L.08.46H-.08z'
], INKS = ['#24407a', '#d0541b', '#1e7a52', '#b3243f'], DARK = ['#24407a', '#b3243f'];
const ink = (p, u) => p.suits ? INKS[u] : DARK[warm(u)];
const pip = (k, u, col, x, y, z) => { k.save(); k.translate(x, y); k.scale(z, z); k.fillStyle = col; k.fill(ZOG.path(PIP[u])); k.restore(); };
const box = (k, x, y, w, h, r, col, line, t) => { k.beginPath(); k.roundRect(x, y, w, h, r); if (col) { k.fillStyle = col; k.fill(); } if (line) { k.strokeStyle = line; k.lineWidth = t; k.stroke(); } };
const CARD = [0, 0, 1, 1.4], letter = (k, t, x, y, z, col, most) => { k.save(); k.translate(x, y); k.scale(z / 100, z / 100); k.font = '800 100px Roboto,system-ui,sans-serif'; k.fillStyle = col; k.fillText(t, 0, 0, most * 100 / z); k.restore(); };
const face = (c, p, id, x, y, z = 1) => { const u = suitOf(p, id), r = rank(id), col = ink(p, u); ZOG.sprite(c, `scf${p.suits ? 's' : 'f'}${u}-${r}`, CARD, x, y, z, k => {
  box(k, .015, .015, .97, 1.37, .1, '#fff8e8', '#4a2a14', .03); letter(k, RANKS[r], .08, .385, .4, col, .46); pip(k, u, col, .76, .245, .37);
  if (r > 9) { box(k, .17, .5, .66, .76, .07, col); k.fillStyle = '#fff8e8'; k.beginPath(); if (r === 10) { k.roundRect(.37, .72, .26, .26, .05); k.rect(.33, .92, .34, .06); k.roundRect(.27, .99, .46, .1, .03); k.fill(); k.fillStyle = col; k.fillRect(.37, .86, .26, .045); k.fillStyle = '#fff8e8'; k.fillRect(.27, 1.12, .46, .035); } else if (r === 11) { k.ellipse(.5, .93, .27, .1, 0, 0, 7); k.fill(); k.beginPath(); k.arc(.5, .84, .15, Math.PI, 0); k.lineTo(.65, .93); k.lineTo(.35, .93); k.fill(); k.fillStyle = col; k.fillRect(.35, .85, .3, .045); k.beginPath(); k.arc(.66, .84, .055, 0, 7); k.fill(); } else { k.moveTo(.25, 1.08); k.lineTo(.22, .72); k.lineTo(.37, .86); k.lineTo(.5, .63); k.lineTo(.63, .86); k.lineTo(.78, .72); k.lineTo(.75, 1.08); k.closePath(); k.fill(); k.fillStyle = col; k.fillRect(.27, .98, .46, .04); } } else pip(k, u, col, .5, .88, .74); }); };
const rear = (c, x, y, z = 1) => ZOG.sprite(c, 'scback', CARD, x, y, z, k => { box(k, .015, .015, .97, 1.37, .1, '#1f7f86', '#4a2a14', .03); box(k, .09, .09, .82, 1.22, .06, null, '#8fd6d0', .025); k.fillStyle = '#c98a45'; k.fillRect(.22, .03, .1, 1.34); k.fillRect(.68, .03, .1, 1.34); k.fillStyle = '#ffd98a'; k.fillRect(.205, .5, .13, .1); k.fillRect(.665, .5, .13, .1); box(k, .38, .62, .24, .2, .04, '#fff8e8'); pip(k, 1, '#d0541b', .5, .72, .15); });

ZOG.add({
  id: 'suitcase', name: 'Suitcase', kind: 'FreeCell and Spider', unit: 'deal',
  goal: 'Two classic card games for the road. Get every card sorted and packed away, from ace to king.',
  theme: { bg: '#4a2a1a', rise: '#6b4028', line: '#a3703f', text: '#fdf0dc', dim: '#e2c19c', hot: '#ffc24a', ink: '#3a2010' },
  art: `<rect width="120" height="90" fill="#1f7f86"/><path d="M45 28v-7q0-5 5-5h20q5 0 5 5v7" fill="none" stroke="#6b3a1c" stroke-width="5"/><rect x="12" y="26" width="96" height="70" rx="9" fill="#c98a45"/><path d="M12 42h96v4H12z" fill="#8f5527"/><path d="M26 26h9v64h-9zM85 26h9v64h-9z" fill="#8f5527"/><path d="M24 38h13v12H24zM83 38h13v12H83z" fill="#ffd98a"/><g transform="rotate(-8 54 58)"><rect x="41" y="41" width="22" height="31" rx="3" fill="#fff8e8"/><path transform="translate(52 57) scale(18)" d="${PIP[1]}" fill="#d0541b"/></g><circle cx="73" cy="58" r="8.5" fill="#fff8e8"/><path transform="translate(73 58) scale(13)" d="${PIP[0]}" fill="#24407a"/>`,
  rules: ['<b>FreeCell</b>: every card is face up. Stack them downward in alternating colors: blue on red, red on blue.', 'The loose spots in the top left hold <b>one card each</b>. The more spots are free, the more cards you can move at once.', 'Pack each suit away in the top right, from ace up to king.', '<b>Spider</b>: stack cards downward in any suit, but only cards of the <b>same suit</b> move together.', 'A whole suit in order, from king down to ace, packs itself away. Pack all eight.', 'Tap the pile in the top left to deal one more card onto every column. Every column needs a card first.', 'Tap a card to send it to the best spot, or drag it where you want it. Every deal can be won.'],
  options: [{ key: 'auto', label: 'In FreeCell, pack away cards you can\'t need any more', def: true }],
  tags: ['FreeCell'], levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head }])), make, start, won: done,
  status: (p, s, G) => G && G.say || (p.suits ? `${s.f.length} of 8 suits packed.${s.st.length ? ` ${s.st.length / 10} more ${s.st.length === 10 ? 'row' : 'rows'} to deal.` : ''}` : (n => n ? `${n} of 52 cards packed.` : 'Tap a card to move it, or drag it.')(s.f.reduce((a, b) => a + b))),
  hint(p, s) {
    const m = next(p, s); if (!m) return { text: 'I can\'t find a way to win from here. Undo a few moves and try another way.', lost: true }; const [a, b, n] = m; if (a === DEAL) return { m, text: 'Deal one more card onto every column.', label: 'Deal', act: s => { apply(p, s, m); } };
    const c = a >= CELL ? s.c[a - CELL] : s.t[a][s.t[a].length - n]; return { m, label: 'Move it', act: s => { apply(p, s, m); }, text: b === HOME ? `Pack away ${say(p, c)}.` : b >= CELL ? `Put ${say(p, c)} on a loose spot.` : s.t[b].length ? `Move ${say(p, c)} onto ${say(p, top(s.t[b]))}.` : `Move ${say(p, c)} to the empty column.` };
  },
  room: true,
  view(G) {
    const { p, pad } = G, sp = !!p.suits, n = sp ? 10 : 8, X = 1.07, W = n * X + .05, H = sp ? ZOG.filled(G, W, 10, 18, 13.4) : ZOG.filled(G, W, 8.4, 14.4, 10.9), SPREAD = Math.max(sp ? .5 : .47, Math.min(.6, H * .044)), TOP = 1.72, x0 = i => .06 + i * X, now = () => performance.now(), CLOSE = sp ? .2 : .24;
    let held = null, spots = new Map(), glide = [], raf = 0, last = '', shaky = null; pad.innerHTML = '<button class="key on">Pack the rest</button>'; pad.style.display = 'none';
    const homeX = i => sp ? W - 1.06 - (7 - i) * .62 : x0(4 + i), auto = s => { if (!sp && G.opt('auto')) tidy(p, s); };
    /** Where every card sits: [card, x, y, face up, place, how many cards from here down]. */
    const layout = s => {
      const out = []; s.st.forEach((c, i) => out.push([c, x0(0) + Math.floor(i / 10) * .2, 0, false, DEAL, 1])); s.c.forEach((c, i) => { if (c >= 0) out.push([c, x0(i), 0, true, CELL + i, 1]); });
      s.f.forEach((v, u) => { if (sp) v.forEach(c => out.push([c, homeX(8 - s.f.length + u), 0, true, HOME, 0])); else for (let r = 0; r < v; r++) out.push([u * 13 + r, homeX(u), 0, true, HOME + u, 0]); });
      s.t.forEach((A, a) => { const up = A.length - s.d[a], gap = Math.min(SPREAD, (H - TOP - 1.45 - s.d[a] * CLOSE) / Math.max(1, up - 1)); let y = TOP; A.forEach((c, i) => { const f = i >= s.d[a]; out.push([c, x0(a), y, f, a, f ? A.length - i : 0]); y += f ? gap : CLOSE; }); }); return out;
    };
    const back = ZOG.layer(W, H, c => { const slot = (x, y, u) => { box(c, x + .02, y + .02, .96, 1.36, .1, '#3a1f12', '#8a5a34', .035); c.setLineDash([.09, .07]); box(c, x + .1, y + .1, .8, 1.2, .06, null, '#6b4028', .025); c.setLineDash([]); if (u !== undefined) pip(c, u, '#7d5030', x + .5, y + .7, .62); }; for (let i = 0; i < n; i++) slot(x0(i), TOP); if (sp) { slot(x0(0), 0); for (let i = 0; i < 8; i++) slot(homeX(i), 0); } else { for (let i = 0; i < p.cells; i++) slot(x0(i), 0); for (let u = 0; u < 4; u++) slot(homeX(u), 0, u); } });
    const ring = (c, x, y, h, col) => box(c, x - .02, y - .02, 1.04, h + .04, .12, null, col, .1);
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(), L = layout(s), late = []; c.clearRect(0, 0, W, H); back(c); const put = (q, x, y) => q[3] ? face(c, p, q[0], x, y) : rear(c, x, y);
      for (const q of L) { const g = glide.length && glide.find(g => g.c === q[0]), h = held && held.cards.includes(q[0]); if (h) { late.push([q, q[1] + held.dx, q[2] + held.dy]); continue; } if (g && t < g.t + g.ms) { const u = Math.max(0, (t - g.t) / g.ms), e = 1 - (1 - u) ** 3; late.push([q, g.x + (q[1] - g.x) * e, g.y + (q[2] - g.y) * e]); continue; } const j = shaky && shaky.cards.includes(q[0]) ? Math.sin((t - shaky.t) / 22) * .06 : 0; put(q, q[1] + j, q[2]); }
      const m = G.hint && G.hint.m; if (m) { const [a, b, k] = m, from = L.filter(q => q[4] === a), one = from[from.length - (a < CELL ? k : 1)]; if (a === DEAL) ring(c, from[from.length - 1][1], 0, 1.4, '#ffc24a'); else { ring(c, one[1], one[2], from[from.length - 1][2] - one[2] + 1.4, '#ffc24a'); const e = L.filter(q => q[4] === b).pop(); if (b === HOME) ring(c, homeX(suitOf(p, one[0])), 0, 1.4, '#fff'); else if (b >= CELL) ring(c, x0(b - CELL), 0, 1.4, '#fff'); else ring(c, x0(b), e ? e[2] : TOP, 1.4, '#fff'); } }
      for (const [q, x, y] of late) put(q, x, y); if (sp && s.st.length) ZOG.caption(c, String(s.st.length / 10), x0(0) + .5 + (s.st.length / 10 - 1) * .2, .72, .5, '#fff', '#4a2a14');
    });
    G.el.firstChild.style.borderRadius = 0; const run = () => { cancelAnimationFrame(raf); const step = () => { const t = now(); glide = glide.filter(g => t < g.t + g.ms); if (shaky && t > shaky.t + 260) shaky = null; paint(); if (G.alive() && (glide.length || shaky)) raf = requestAnimationFrame(step); }; step(); };
    const note = t => { G.say = t; const el = document.getElementById('note'); if (el && !el.querySelector('button')) el.textContent = t; }, nope = (cards, t) => { if (!ZOG.still()) shaky = { cards, t: now() }; G.hint = null; if (t) { G.draw(); G.say = t; note(t); } run(); };
    const hit = (x, y) => { let r = null; for (const q of layout(G.s)) if (x >= q[1] && x <= q[1] + 1 && y >= q[2] && y <= q[2] + 1.4) r = q; return r; };
    const cardsAt = q => q[4] < CELL ? G.s.t[q[4]].slice(-q[5]) : [q[0]], go = m => G.commit(s => { apply(p, s, m); auto(s); });
    /** Where a tapped card goes: packed away first, then onto its own suit, then anywhere it fits, an empty column, and last a loose spot. */
    const choose = (a, k) => { const s = G.s, c = a >= CELL ? s.c[a - CELL] : s.t[a][s.t[a].length - k], L = [[a, HOME, 1]], w = b => { if (!s.t[b].length) return -1; const o = top(s.t[b]); return (sp && suitOf(p, o) === suitOf(p, c) ? 100 : 0) + tail(p, s, b); }; L.push(...range(n).filter(b => s.t[b].length).sort((x, y) => w(y) - w(x)).map(b => [a, b, k])); if (a >= CELL || k < s.t[a].length) L.push(...range(n).filter(b => !s.t[b].length).map(b => [a, b, k])); if (a < CELL && k === 1) L.push(...s.c.map((_, i) => [a, CELL + i, 1])); return L.find(m => (m[1] !== HOME || k === 1) && legal(p, s, m)); };
    const deal = () => { if (legal(p, G.s, [DEAL, 0, 1])) return G.commit(s => { apply(p, s, [DEAL, 0, 1]); }); nope([], G.s.st.length ? 'Every column needs a card before you can deal.' : 'There are no more cards to deal.'); };
    pad.firstChild.onclick = () => G.commit(s => { for (let go = true; go;) { go = false; for (const a of [...range(8), ...range(p.cells).map(i => CELL + i)]) if (legal(p, s, [a, HOME, 1])) { apply(p, s, [a, HOME, 1]); go = true; } } });
    /** Nothing is in the way any more: every column already runs downward. */
    const easy = s => !sp && s.t.every(A => A.every((c, i) => !i || rank(c) <= rank(A[i - 1]))) && s.f.some(v => v < 13);
    return {
      w: W, h: H,
      draw() {
        const s = G.s, key = JSON.stringify(s), L = layout(s), t = now(); if (key !== last || G.hint) { if (last !== key) G.say = ''; last = key; }
        if (spots.size && !ZOG.still() && !held) { let k = 0; for (const q of L) { const o = spots.get(q[0]); if (o && Math.hypot(o[0] - q[1], o[1] - q[2]) > .02) { const far = q[4] === HOME || s.f.length && q[4] >= HOME && q[4] < DEAL; glide.push({ c: q[0], x: o[0], y: o[1], t: t + (o[2] === DEAL && q[4] !== DEAL ? q[4] * 28 : far && sp ? k++ * 22 : 0), ms: 190 }); } } } spots = new Map(L.map(q => [q[0], [q[1], q[2], q[4]]]));
        const show = !G.won && easy(s); if ((pad.style.display === 'none') === show) pad.style.display = show ? '' : 'none'; run();
      },
      tap(x, y) { const q = hit(x, y); if (sp && y < 1.5 && x < 2.1) return deal(); if (!q || q[4] >= HOME || !q[3]) return; let k = q[5]; const a = q[4]; if (a < CELL && k > tail(p, G.s, a)) return nope(cardsAt(q), sp ? 'Only cards of one suit, in order, move together.' : 'Those cards don\'t hang together, so they can\'t move at once.'); const m = choose(a, k); if (m) go(m); else nope(cardsAt(q), !sp && k > room(p, G.s, -1) ? `You can only move ${room(p, G.s, -1)} at once right now. Free up a loose spot.` : ''); },
      drag(x, y, ax, ay, first) { if (first) { const q = hit(ax, ay); if (!q || q[4] >= HOME || !q[3]) return false; if (q[4] < CELL && q[5] > tail(p, G.s, q[4])) { nope(cardsAt(q)); return false; } G.hint = null; held = { a: q[4], k: q[5], cards: cardsAt(q), x: q[1], y: q[2], dx: 0, dy: 0 }; } if (!held) return false; held.dx = x - ax; held.dy = y - ay; if (!raf || !glide.length) paint(); return true; },
      drop() {
        if (!held) return; const h = held, cx = h.x + h.dx + .5, cy = h.y + h.dy; held = null; for (const c of h.cards) { const o = spots.get(c); if (o) spots.set(c, [o[0] + h.dx, o[1] + h.dy, o[2]]); }
        const b = Math.max(0, Math.min(n - 1, Math.floor(cx / X))), side = cx / X % 1 < .5 ? b - 1 : b + 1, up = cy < 1.15 ? sp ? [] : cx > x0(4) - .3 ? [HOME] : [CELL + b, CELL + side] : [], to = [...up, b, side].find(q => q >= 0 && (q < n || q >= CELL && q < CELL + p.cells || q === HOME) && legal(p, G.s, [h.a, q, h.k]));
        if (to !== undefined) { G.snap(); apply(p, G.s, [h.a, to, h.k]); auto(G.s); } else if (!sp && h.k > room(p, G.s, b) && G.s.t[b].length && joins(p, h.cards[0], top(G.s.t[b]))) setTimeout(() => note(`You can only move ${room(p, G.s, b)} at once right now. Free up a loose spot.`), 0);
      }
    };
  }
});
ZOG.get('suitcase').parts = { start, legal, apply, solve, tidy, done, LV, tail, next, copy };
}
