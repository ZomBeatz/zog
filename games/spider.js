/* Spider: the classic solitaire with two decks and ten columns, by the usual rules. A solver plays every deal first, so each one can be won. */
{
const { shuffle, range } = ZOG;
/* beam = how much looking ahead a deal may take: [at first, at most]. */
/* any = shuffled at random, the way the classic game deals, so some deals can't be won. The others are played through by the solver first. */
const LV = { any1: { name: '1 suit', suits: 1, any: true }, any2: { name: '2 suits', suits: 2, any: true }, any4: { name: '4 suits', suits: 4, any: true }, easy: { name: '1 suit', suits: 1, beam: [8, 16] }, medium: { name: '2 suits', suits: 2, beam: [12, 40] }, hard: { name: '4 suits', suits: 4, beam: [24, 100] } };
// Cards are numbered suit * 13 + rank, and the second deck starts at 52. With fewer suits, some of them share one: spades, then hearts, clubs and diamonds.
const rank = c => c % 13, suitOf = (p, c) => Math.floor(c % 52 / 13) % p.suits, top = a => a[a.length - 1], copy = s => JSON.parse(JSON.stringify(s));

/* State: t = columns, d = face-down count in each, f = the finished suits, st = cards still to deal, m = moves made. A move is [from, to, count], or [DEAL, 0, 1]. */
const DEAL = 40, HOME = 30;
const start = p => { let k = 0; const D = p.deck, t = range(10).map(i => { const n = i < 4 ? 6 : 5; k += n; return D.slice(k - n, k); }); return { t, d: t.map(a => a.length - 1), f: [], st: D.slice(54), m: 0 }; };
/** How many cards at the end of a column run down in one suit and can move together. */
function tail(p, s, a) { const A = s.t[a]; let n = A.length ? 1 : 0; while (n && n < A.length - s.d[a] && rank(A[A.length - n]) === rank(A[A.length - n - 1]) - 1 && suitOf(p, A[A.length - n]) === suitOf(p, A[A.length - n - 1])) n++; return n; }
function legal(p, s, [a, b, n]) {
  if (a === DEAL) return s.st.length > 0 && s.t.every(A => A.length); if (a === b || !(n > 0) || n > tail(p, s, a)) return false;
  return !s.t[b].length || rank(s.t[a][s.t[a].length - n]) === rank(top(s.t[b])) - 1;
}
/** A whole suit from king to ace leaves the board. */
function clear(p, s, a) { if (tail(p, s, a) < 13) return; s.f.push(s.t[a].splice(-13)); turn(s, a); }
const turn = (s, a) => { if (s.d[a] && s.d[a] === s.t[a].length) s.d[a]--; };
function apply(p, s, [a, b, n]) {
  s.m = (s.m || 0) + 1; if (a === DEAL) { s.t.forEach(A => A.push(s.st.pop())); range(10).forEach(i => clear(p, s, i)); return s; }
  s.t[b].push(...s.t[a].splice(-n)); turn(s, a); clear(p, s, b); return s;
}
/** Every move there is, apart from shuffling a whole column into an empty one. */
const moves = (p, s) => range(10).flatMap(a => range(10).flatMap(b => range(tail(p, s, a)).map(i => [a, b, i + 1]))).filter(m => legal(p, s, m) && (s.t[m[1]].length || m[2] < s.t[m[0]].length));
const stuck = (p, s) => !s.st.length && s.f.length < 8 && !moves(p, s).length, score = s => 500 - (s.m || 0) + s.f.length * 100;

/* ---------- The solver. It keeps the most promising positions at every step (a "beam"), and tries again with more of them if that fails. Dealing a new row makes a mess, so the rows are taken one at a time: the best positions before each deal go on to the next.
   A column is { a: cards as suit * 13 + rank, d: face down, h: a number that stands for it, v: how tidy it is }, and moves only rebuild the columns they touch. ---------- */
const hash = (A, d) => { let h = 7 + d; for (let i = 0; i < A.length; i++) h = Math.imul(h ^ A[i] + 1, 16777619) + i | 0; h = Math.imul(h ^ h >>> 15, 0x5bd1e995); return (h ^ h >>> 13) >>> 0; };
const spCol = (A, d) => { let v = -d * 5, run = 1; const n = A.length; if (!n) return { a: A, d: 0, h: hash(A, 0), v: 11, run: 0 };
  for (let i = d + 1; i < n; i++) { const u = A[i - 1], c = A[i]; if (c === u - 1 && c % 13 !== 12) { run++; v += 2.4 + run * .25; } else { run = 1; if (c % 13 === u % 13 - 1) v += .9; else v -= 2.2 + (u % 13 < c % 13 ? .8 : 0); } } if (!d && A[0] % 13 === 12) v += 3; return { a: A, d, h: hash(A, d), v, run }; };
function* think(p, s0, width) {
  const val = c => suitOf(p, c) * 13 + rank(c), stock = s0.st.map(val), seal = q => { let h = q.f * 977 + q.k * 31, v = q.f * 45; for (let i = 0; i < 10; i++) { h += q.t[i].h; v += q.t[i].v; } q.h = h; q.v = v; return q; };
  const whole = C => { if (C.run < 13) return C; const A = C.a.slice(0, -13), d = C.d && C.d === A.length ? C.d - 1 : C.d; return spCol(A, d); };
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
            const T = t.slice(), rest = A.slice(0, A.length - k); T[a] = spCol(rest, C.d && C.d === rest.length ? C.d - 1 : C.d); let B = spCol(t[b].a.concat(A.slice(A.length - k)), t[b].d), f = q.f; if (B.run >= 13) { B = whole(B); f++; } T[b] = B; const z = seal({ t: T, f, k: q.k, up: q, m: [a, b, k] }); if (!seen.has(z.h)) { seen.add(z.h); N.push(z); } } }
      }
      yield; N.sort((a, b) => b.v - a.v); front = N.slice(0, width); for (const q of front) best.set(q.h, q);
    }
    if (!L[0].k) return null; const R = [...best.values()].sort((a, b) => b.v - a.v).slice(0, width * 3), N = [], had = new Set();
    for (const q of R) { const g = fill(q); if (!g) continue; const T = []; let k = g.k, f = g.f; for (let i = 0; i < 10; i++) { let C = spCol(g.t[i].a.concat(stock[--k]), g.t[i].d); if (C.run >= 13) { C = whole(C); f++; } T.push(C); } const z = seal({ t: T, f, k, up: g, m: [DEAL, 0, 1] }); if (!had.has(z.h)) { had.add(z.h); N.push(z); } }
    if (!N.length) return null; L = N.sort((a, b) => b.v - a.v).slice(0, width);
  }
}
/** Straight through, unless time runs out. */
function solve(p, s, width, until) { for (const T = think(p, s, width); ;) { const q = T.next(); if (q.done) return q.value; if (until && Date.now() > until) return null; } }
async function make(r, level, breathe) {
  const V = LV[level], p = { deck: shuffle(r, range(104)), suits: V.suits }; if (V.any) return p;
  for (const w of V.beam) { let way; for (const T = think(p, start(p), w); ;) { const q = T.next(); if (q.done) { way = q.value; break; } await breathe(); } if (way) return Object.assign(p, { path: way.map(m => m.join('.')).join(' ') }); } return null;
}
/* The way to win that's already known, so that one hint follows on from the last. */
const known = new WeakMap(), exact = s => JSON.stringify([s.t, s.d, s.f.length, s.st.length]);
function next(p, s) {
  let K = known.get(p); const learn = (q, way) => { q = copy(q); for (const m of way) { K.set(exact(q), m); apply(p, q, m); } };
  if (!K) { known.set(p, K = new Map()); if (p.path) learn(start(p), p.path.split(' ').map(m => m.split('.').map(Number))); } const k = exact(s); if (K.has(k)) return K.get(k);
  const end = Date.now() + 1200; let way = null; for (const w of [16, 60, 160]) if ((way = solve(p, s, w, end)) || Date.now() > end) break; if (way && way.length) learn(s, way); else K.set(k, null); return K.get(k);
}
/** When there's no sure way to win in sight: the move that tidies up the most, or the next cards. Every such move makes things better, so they never go around in circles. */
function help(p, s) {
  const val = c => suitOf(p, c) * 13 + rank(c), worth = s => s.t.reduce((n, A, i) => n + spCol(A.map(val), s.d[i]).v, s.f.length * 45); let best = null, most = worth(s) + .01;
  for (const m of moves(p, s)) { const v = worth(apply(p, copy(s), m)); if (v > most) { most = v; best = m; } } if (best) return best; if (legal(p, s, [DEAL, 0, 1])) return [DEAL, 0, 1];
  if (s.st.length) { const L = moves(p, s).filter(m => !s.t[m[1]].length).map(m => [worth(apply(p, copy(s), m)), m]).sort((a, b) => b[0] - a[0]); if (L.length) return L[0][1]; } return null;
}

/* ---------- How it looks ---------- */
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['spades', 'hearts', 'clubs', 'diamonds'], say = (p, c) => `the ${{ 0: 'ace', 10: 'jack', 11: 'queen', 12: 'king' }[rank(c)] || RANKS[rank(c)]} of ${SUITS[suitOf(p, c)]}`;
const PIP = [
  'M0-.48C.1-.27.44-.1.44.13.44.35.17.41.05.22Q.06.4.17.47H-.17Q-.06.4-.05.22C-.17.41-.44.35-.44.13-.44-.1-.1-.27 0-.48z',
  'M0 .46C-.1.24-.46.05-.46-.2-.46-.5-.09-.52 0-.25.09-.52.46-.5.46-.2.46.05.1.24 0 .46z',
  'M0-.48a.225.225 0 0 1 .175.367A.225.225 0 1 1 .06.17Q.07.4.18.47H-.18Q-.07.4-.06.17A.225.225 0 1 1-.175-.113.225.225 0 0 1 0-.48z',
  'M0-.49Q.14-.2.37 0 .14.2 0 .49-.14.2-.37 0-.14-.2 0-.49z'
], BLACK = '#20222b', RED = '#c9202e', FOUR = [BLACK, RED, '#1b7a3d', '#2a5fc4'];
const pip = (k, u, col, x, y, z) => { k.save(); k.translate(x, y); k.scale(z, z); k.fillStyle = col; k.fill(ZOG.path(PIP[u])); k.restore(); };
const box = (k, x, y, w, h, r, col, line, t) => { k.beginPath(); k.roundRect(x, y, w, h, r); if (col) { k.fillStyle = col; k.fill(); } if (line) { k.strokeStyle = line; k.lineWidth = t; k.stroke(); } };
const TALL = 1.45, CARD = [0, 0, 1, TALL], letter = (k, t, x, y, z, col, most) => { k.save(); k.translate(x, y); k.scale(z / 100, z / 100); k.font = '700 100px Roboto,system-ui,sans-serif'; k.fillStyle = col; k.fillText(t, 0, 0, most * 100 / z); k.restore(); };
/** The jack, queen and king: a head and shoulders in a frame. */
function court(k, r, col) {
  const shape = (d, f) => { k.fillStyle = f; k.fill(ZOG.path(d)); }, gold = '#e9b23c', skin = '#f4cda5', hair = ['#8a4b22', '#d99a3a', '#7d7f88'][r - 10];
  k.save(); k.translate(.5, .95); box(k, -.35, -.42, .7, .84, .05, '#f6eeda', col, .025); k.beginPath(); k.roundRect(-.335, -.405, .67, .81, .04); k.clip();
  if (r === 11) shape('M-.2-.12Q-.2-.3 0-.3.2-.3.2-.12L.23.2H-.23z', hair); else shape('M-.16-.1Q-.17-.28 0-.28.17-.28.16-.1L.17.06H-.17z', hair);
  shape('M-.34.42Q-.34.14-.1.12L0 .2.1.12Q.34.14.34.42z', col); shape('M-.11.11L0 .24.11.11.15.17 0 .33-.15.17z', gold); shape('M-.06.0H.06V.13L0 .2-.06.13z', '#e3b388'); shape(ZOG.oval(0, -.06, .125, .15), skin);
  if (r === 12) shape('M-.13-.04Q0 .02.13-.04.13.17 0 .19-.13.17-.13-.04zM-.05.03H.05V.05H-.05z', hair); k.fillStyle = '#3a2a22'; k.beginPath(); k.arc(-.045, -.075, .016, 0, 7); k.arc(.045, -.075, .016, 0, 7); k.fill(); if (r < 12) { k.strokeStyle = '#a8503f'; k.lineWidth = .018; k.beginPath(); k.arc(0, -.005, .035, .3, 2.84); k.stroke(); }
  if (r === 10) { shape('M-.19-.17Q-.2-.32.02-.33.2-.33.18-.17z', col); shape('M-.2-.19H.19V-.145H-.2z', gold); shape('M.1-.24Q.2-.42.3-.36.24-.24.12-.2z', gold); } else if (r === 11) { shape('M-.15-.17L-.17-.31-.08-.24 0-.37.08-.24.17-.31.15-.17z', gold); k.fillStyle = col; k.beginPath(); k.arc(0, -.235, .022, 0, 7); k.fill(); } else { shape('M-.17-.15L-.2-.36-.09-.26 0-.4.09-.26.2-.36.17-.15z', gold); shape('M-.17-.2H.17V-.165H-.17z', col); }
  k.restore();
}
const face = (c, p, four, id, x, y) => { const u = suitOf(p, id), r = rank(id), col = four ? FOUR[u] : u & 1 ? RED : BLACK; ZOG.sprite(c, `spf${four ? 4 : ''}${u}-${r}`, CARD, x, y, 1, k => {
  box(k, .015, .015, .97, TALL - .03, .1, '#fffefa', '#8d9490', .025); letter(k, RANKS[r], .07, .41, .46, col, .5); pip(k, u, col, .765, .26, .36); if (r > 9) court(k, r, col); else pip(k, u, col, .5, .95, .68); }); };
const rear = (c, x, y) => ZOG.sprite(c, 'spback', CARD, x, y, 1, k => { box(k, .015, .015, .97, TALL - .03, .1, '#fffefa', '#8d9490', .025); k.save(); k.beginPath(); k.roundRect(.08, .08, .84, TALL - .16, .06); k.fillStyle = '#274f9e'; k.fill(); k.clip(); k.strokeStyle = '#6f97dd'; k.lineWidth = .022; k.beginPath(); for (let i = -8; i < 16; i++) { k.moveTo(i * .14, 0); k.lineTo(i * .14 + TALL, TALL); k.moveTo(i * .14, 0); k.lineTo(i * .14 - TALL, TALL); } k.stroke(); k.restore(); });
const FELT = '#1b6a44', SPIDER = 'M-9-3Q-19-13-27-5M-9 0Q-21-5-30 5M-9 3Q-20 4-27 15M-7 6Q-14 12-17 22M9-3Q19-13 27-5M9 0Q21-5 30 5M9 3Q20 4 27 15M7 6Q14 12 17 22';

ZOG.add({
  id: 'spider', name: 'Spider', kind: 'Spider solitaire', unit: 'deal', from: 'suitcase', pick: 'Suits', deals: true, tally: true, redeal: true,
  goal: 'The classic with two decks and ten columns. Build whole suits from king down to ace to clear the table.',
  theme: { bg: FELT, rise: '#24804f', line: '#58a67c', text: '#f4fbf6', dim: '#c3e2d0', hot: '#ffd257', ink: '#17301f' },
  art: `<rect width="120" height="90" fill="${FELT}"/><g fill="none" stroke="#3d9468" stroke-width="1.6">${[16, 31, 47, 64, 82].map(r => `<path d="M${range(8).map(i => { const a = i * Math.PI / 4 + .2; return `${(60 + Math.cos(a) * r).toFixed(1)} ${(31 + Math.sin(a) * r).toFixed(1)}`; }).join('L')}z"/>`).join('')}<path d="${range(4).map(i => { const a = i * Math.PI / 4 + .2, x = Math.cos(a) * 99, y = Math.sin(a) * 99; return `M${(60 - x).toFixed(1)} ${(31 - y).toFixed(1)}L${(60 + x).toFixed(1)} ${(31 + y).toFixed(1)}`; }).join('')}"/></g>${[[-15, 22, 'K', 0], [0, 47, 'Q', 0], [15, 72, 'J', 0]].map(([t, x, l]) => `<g transform="rotate(${t} ${x + 13} 92)"><rect x="${x}" y="${t ? 53 : 50}" width="27" height="42" rx="3.500" fill="#fffefa" stroke="#8d9490"/><text x="${x + 3}" y="${t ? 65 : 62}" font-size="13" font-weight="700" fill="${BLACK}">${l}</text><path transform="translate(${x + 20.5} ${t ? 60.5 : 57.5}) scale(8.500)" d="${PIP[0]}" fill="${BLACK}"/><path transform="translate(${x + 13.5} ${t ? 80 : 77}) scale(17)" d="${PIP[0]}" fill="${BLACK}"/></g>`).join('')}<path d="M60 0V22" stroke="#fff" stroke-width="1"/><g transform="translate(60 31) scale(.7)"><path d="${SPIDER}" fill="none" stroke="${BLACK}" stroke-width="2.800" stroke-linecap="round"/><path d="${ZOG.oval(0, 4, 10, 12) + ZOG.oval(0, -9, 6.5, 6)}" fill="${BLACK}"/><path d="${ZOG.oval(-2.6, -10, 1.6) + ZOG.oval(2.6, -10, 1.6)}" fill="#fff"/></g>`,
  rules: ['Stack cards downward on the columns: a 7 goes on any 8, whatever its suit.', 'Cards that run down in the <b>same suit</b> move together.', 'A whole suit from king down to ace leaves the table. Clear all eight to win.', 'Any card can go in an empty column.', 'Out of moves? Tap the deck in the bottom right to deal one more card onto every column. No column may be empty when you do.', 'Tap a card to send it to the best spot, or drag it. You start with 500 points: a move costs 1, and a finished suit gives 100.', 'The deals are shuffled at random, like the classic game, so now and then one can\'t be won. Tick <b>Only deals that can be won</b> in the settings to play deals that ZOG has already won once.'],
  keys: 'Left and right pick a column, and Enter picks its cards up. Go to another column and press Enter to put them down, or press Enter twice for the best place. Up and down take more or fewer cards, and space deals.',
  options: [{ key: 'sure', label: 'Only deals that can be won', def: false }, { key: 'four', label: 'A color of its own for every suit', def: false }, { key: 'time', label: 'Show the clock', def: true }],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.any ? 'Shuffled at random, like the classic game' : 'Every deal can be won', luck: v.any }])), make,
  /** The Suits switch shows the random deals, or with Only deals that can be won ticked, the ones the solver has won. */
  shows: (lv, opt) => !LV[lv].any === !!opt('sure'), start, won: (p, s) => s.f.length === 8,
  /** Spider used to live in Suitcase, so what was played there comes along. */
  adopt(R, db) {
    if (db.opt['spider.sure'] === undefined && ['easy', 'medium', 'hard'].some(k => R.num[k] || R.games[k])) db.opt['spider.sure'] = true; // whoever already played the winnable deals keeps them
    const S = db.g.suitcase, to = { spider1: 'easy', spider2: 'medium', spider4: 'hard' }; if (!S) return;
    for (const [k, box] of Object.entries(S)) if (box && typeof box === 'object') for (const [old, lv] of Object.entries(to)) for (const end of ['', '#']) if (box[old + end] !== undefined) { const B = R[k] = R[k] || {}; if (B[lv + end] === undefined) B[lv + end] = box[old + end]; delete box[old + end]; }
    for (const q of db.last || []) if (q[0] === 'suitcase' && to[q[1]]) { q[1] = to[q[1]]; q[0] = 'spider'; }
  },
  status: (p, s, G) => G && G.say || (stuck(p, s) ? `No moves left. Undo a few, or ${p.path ? 'start this deal over' : 'take a new deal'}.` : `Score ${score(s)} · ${ZOG.many(s.m || 0, 'move')} · ${s.f.length} of 8 suits done`),
  hint(p, s) {
    const sure = next(p, s), m = sure || help(p, s); if (!m) return { text: 'There are no useful moves left. Undo a few and try another way.', lost: true }; const but = sure ? '' : ' It may not be enough to win, though.'; if (m[0] === DEAL) return { m, text: `Deal one more card onto every column.${but}`, label: 'Deal', act: s => { apply(p, s, m); } };
    const [a, b, n] = m, c = s.t[a][s.t[a].length - n]; return { m, label: 'Move it', act: s => { apply(p, s, m); }, text: (s.t[b].length ? `Move ${say(p, c)} onto ${say(p, top(s.t[b]))}.` : `Move ${say(p, c)} to the empty column.`) + but };
  },
  room: true,
  view(G) {
    const { p, pad } = G, X = 1.07, W = 10 * X + .05, H = ZOG.filled(G, W, 9.8, 17, 13.4), LOW = H - TALL - .04, SPREAD = Math.max(.5, Math.min(.64, H * .046)), CLOSE = .17, x0 = i => .06 + i * X, homeX = i => .06 + i * .56, deckX = i => W - 1.07 - i * .24, now = () => performance.now();
    let held = null, spots = new Map(), glide = [], raf = 0, last = '', shaky = null; pad.innerHTML = '<button class="key on">Finish it</button>'; pad.style.display = 'none';
    /** Where every card sits: [card, x, y, face up, place, how many cards from here down]. */
    const layout = s => {
      const out = [], piles = s.st.length / 10; s.st.forEach((c, i) => out.push([c, deckX(piles - 1 - Math.floor(i / 10)), LOW, false, DEAL, 1])); s.f.forEach((v, u) => { for (let i = 12; i >= 0; i--) out.push([v[i], homeX(u), LOW, true, HOME, 0]); }); // the king goes on top
      s.t.forEach((A, a) => { const up = A.length - s.d[a], gap = Math.min(SPREAD, (LOW - .16 - TALL - s.d[a] * CLOSE) / Math.max(1, up - 1)); let y = .03; A.forEach((c, i) => { const f = i >= s.d[a]; out.push([c, x0(a), y, f, a, f ? A.length - i : 0]); y += f ? gap : CLOSE; }); }); return out;
    };
    const back = ZOG.layer(W, H, c => { const slot = (x, y) => box(c, x + .03, y + .03, .94, TALL - .06, .1, '#175c3b', '#3d8f65', .03); for (let i = 0; i < 10; i++) slot(x0(i), .03); for (let i = 7; i >= 0; i--) slot(homeX(i), LOW); slot(deckX(0), LOW); });
    const ring = (c, x, y, h, col) => box(c, x - .02, y - .02, 1.04, h + .04, .12, null, col, .1), end = (L, b) => { const e = L.filter(q => q[4] === b).pop(); return e ? e[2] : .03; };
    /** The column the held cards would land on */
    const aim = () => { const h = held, cx = h.x + h.dx + .5, b = Math.max(0, Math.min(9, Math.floor(cx / X))), side = cx / X % 1 < .5 ? b - 1 : b + 1; return h.y + h.dy > LOW - .3 ? undefined : [b, side].find(q => q >= 0 && q < 10 && legal(p, G.s, [h.a, q, h.k])); };
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(), L = layout(s), late = [], four = G.opt('four'); c.clearRect(0, 0, W, H); back(c); const put = (q, x, y) => q[3] ? face(c, p, four, q[0], x, y) : rear(c, x, y);
      const under = new Set(L.filter((q, i) => q[4] >= HOME && L[i + 1] && L[i + 1][4] === q[4] && L[i + 1][1] === q[1])); // cards right under others don't need drawing
      for (const q of L) { const g = glide.length && glide.find(g => g.c === q[0]), h = held && held.cards.includes(q[0]); if (h) { late.push([q, q[1] + held.dx, q[2] + held.dy]); continue; } if (g && t < g.t + g.ms) { const u = Math.max(0, (t - g.t) / g.ms), e = 1 - (1 - u) ** 3; late.push([q, g.x + (q[1] - g.x) * e, g.y + (q[2] - g.y) * e]); continue; } if (under.has(q) && !glide.length) continue; const j = shaky && shaky.cards.includes(q[0]) ? Math.sin((t - shaky.t) / 22) * .06 : 0; put(q, q[1] + j, q[2]); }
      const u = kb.held; if (u) { const A = L.filter(q => q[4] === u.a), one = A[A.length - u.k]; ring(c, one[1], one[2], A[A.length - 1][2] - one[2] + TALL, '#7fd0ff'); }
      if (held) { const b = aim(); if (b !== undefined) ring(c, x0(b), end(L, b), TALL, 'rgba(255,210,87,.85)'); }
      const m = G.hint && G.hint.m; if (m) { const [a, b, k] = m, from = L.filter(q => q[4] === a), one = from[from.length - (a === DEAL ? 1 : k)]; ring(c, one[1], one[2], from[from.length - 1][2] - one[2] + TALL, '#ffd257'); if (a !== DEAL) ring(c, x0(b), end(L, b), TALL, '#fff'); }
      for (const [q, x, y] of late) put(q, x, y); if (s.st.length) ZOG.caption(c, String(s.st.length / 10), deckX(0) + .5, LOW + TALL / 2, .56, '#fff', '#1a2f5e');
    });
    G.el.firstChild.style.borderRadius = 0; const run = () => { cancelAnimationFrame(raf); const step = () => { const t = now(); glide = glide.filter(g => t < g.t + g.ms); if (shaky && t > shaky.t + 260) shaky = null; paint(); if (G.alive() && (glide.length || shaky)) raf = requestAnimationFrame(step); }; step(); };
    const note = t => { G.say = t; const el = document.getElementById('note'); if (el && !el.querySelector('button')) el.textContent = t; }, nope = (cards, t) => { if (!ZOG.still()) shaky = { cards, t: now() }; G.hint = null; if (t) { G.draw(); note(t); } run(); };
    const hit = (x, y) => { let r = null; for (const q of layout(G.s)) if (x >= q[1] - .035 && x <= q[1] + 1.035 && y >= q[2] && y <= q[2] + TALL) r = q; return r; }, cardsAt = q => G.s.t[q[4]].slice(-q[5]), TOGETHER = 'Only cards that run down in one suit move together.';
    /** Where a tapped card goes: onto its own suit first, where the longest run comes of it, then onto any other, and last to an empty column. */
    const choose = (a, k) => { const s = G.s, A = s.t[a], c = A[A.length - k], w = b => (suitOf(p, top(s.t[b])) === suitOf(p, c) ? 100 : 0) + tail(p, s, b), L = range(10).filter(b => s.t[b].length).sort((x, y) => w(y) - w(x)); if (k < A.length) L.push(...range(10).filter(b => !s.t[b].length)); return L.map(b => [a, b, k]).find(m => legal(p, s, m)); };
    const deal = () => { if (legal(p, G.s, [DEAL, 0, 1])) G.commit(s => { apply(p, s, [DEAL, 0, 1]); }); else nope([], G.s.st.length ? 'Put a card in every empty column first. Then you can deal.' : 'There are no more cards to deal.'); };
    /** Nothing is hidden or in the way any more: every column is one run of one suit. */
    const easy = s => !s.st.length && s.f.length < 8 && s.t.every((A, a) => !s.d[a] && tail(p, s, a) === A.length);
    /** What a screen reader says about a column, like "Column 3: the 5 of spades, then the 10 of spades, and 4 face down". */
    const words = a => { const s = G.s, A = s.t[a].slice(s.d[a]).reverse(); return `Column ${a + 1}: ${A.length ? A.map(c => say(p, c)).join(', then ') : 'empty'}${s.d[a] ? `, and ${s.d[a]} face down` : ''}.`; };
    const send = (a, k) => { const m = choose(a, k); if (m) G.commit(s => { apply(p, s, m); }); else nope(G.s.t[a].slice(-k), 'There\'s no place for that yet.'); };
    const kb = ZOG.piles(G, { cols: 10,
      piles: () => { const L = layout(G.s); return [...range(10).map(a => { const A = L.filter(q => q[4] === a), n = A.length; return { id: a, max: n ? tail(p, G.s, a) : 0, say: words(a), box: k => n ? [x0(a), A[n - Math.min(k, n)][2], 1, A[n - 1][2] - A[n - Math.min(k, n)][2] + TALL] : [x0(a), .03, 1, TALL] }; }), ...(G.s.st.length ? [{ id: DEAL, max: 0, say: `The deck, with ${ZOG.many(G.s.st.length / 10, 'more deal')}.`, go: () => deal(), box: () => [deckX(0), LOW, 1, TALL] }] : [])]; },
      put(a, b, k) { if (legal(p, G.s, [a, b, k])) G.commit(s => { apply(p, s, [a, b, k]); }); else { const A = G.s.t[a], c = A[A.length - k], r = rank(c); nope(A.slice(-k), r === 12 ? 'A king only goes in an empty column.' : `${say(p, c).replace('the', 'The')} only goes on a ${['', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'][r + 1] || 'card'}.`); } },
      best: send, name: (a, k) => { const A = G.s.t[a], c = say(p, A[A.length - k]); return k > 1 ? `${k} cards, from ${c} down to ${say(p, top(A))}` : c; }
    });
    pad.firstChild.onclick = () => { const way = solve(p, G.s, 30, Date.now() + 1000); if (way) G.commit(s => { for (const m of way) apply(p, s, m); }); };
    return {
      w: W, h: H,
      draw() {
        const s = G.s, key = JSON.stringify(s), L = layout(s), t = now(); if (key !== last || G.hint) { if (last !== key) G.say = ''; last = key; }
        if (spots.size && !ZOG.still() && !held) { let k = 0; for (const q of L) { const o = spots.get(q[0]); if (o && Math.hypot(o[0] - q[1], o[1] - q[2]) > .02) glide.push({ c: q[0], x: o[0], y: o[1], t: t + (o[2] === DEAL && q[4] !== DEAL ? q[4] * 32 : q[4] === HOME && o[2] < 10 ? k++ * 22 : 0), ms: 200 }); } } spots = new Map(L.map(q => [q[0], [q[1], q[2], q[4]]]));
        const show = !G.won && easy(s); if ((pad.style.display === 'none') === show) pad.style.display = show ? '' : 'none'; run();
      },
      tap(x, y) { if (y > LOW - .1 && x > deckX(Math.max(0, G.s.st.length / 10 - 1)) - .1) return deal(); const q = hit(x, y); if (!q || q[4] >= HOME || !q[3]) return; const k = q[5], a = q[4]; if (k > tail(p, G.s, a)) return nope(cardsAt(q), TOGETHER); const m = choose(a, k); if (m) G.commit(s => { apply(p, s, m); }); else nope(cardsAt(q)); },
      drag(x, y, ax, ay, first) { if (first) { const q = hit(ax, ay); if (!q || q[4] >= HOME || !q[3]) return false; if (q[5] > tail(p, G.s, q[4])) { nope(cardsAt(q), TOGETHER); return false; } G.hint = null; held = { a: q[4], k: q[5], cards: cardsAt(q), x: q[1], y: q[2], dx: 0, dy: 0 }; } if (!held) return false; held.dx = x - ax; held.dy = y - ay; if (!raf || !glide.length) paint(); return true; },
      drop() { if (!held) return; const h = held, to = aim(); held = null; for (const c of h.cards) { const o = spots.get(c); if (o) spots.set(c, [o[0] + h.dx, o[1] + h.dy, o[2]]); } if (to !== undefined) { G.snap(); apply(p, G.s, [h.a, to, h.k]); } },
      spots: () => kb.spots(), key(k) { if (k !== ' ') return kb.key(k); deal(); return true; }
    };
  }
});
ZOG.get('spider').parts = { start, legal, apply, solve, LV, tail, next, copy, moves, help };
}
