/* Cardigan: a librarian's solitaire. File word cards into drawers by topic. A solver plays every deal first, so each one can be won. */
{
const { int, shuffle, range, fitted, many, HUES } = ZOG;
/* topics = how many to file, words = how many each has, cols = cards dealt to each pile, near = how many topics are easy to mix up, trick = how many go by something sneakier,
   pick = tapping a card doesn't show where it goes, lift = how many buried topic cards to move up into the deck. The levels are told apart by how often two kinds of player win without ever taking a move back:
   luck = one who picks at random, wits = one who thinks about what they can see. moves = with a set number of moves, how often the second kind makes it in time, and give = how much is added to be kind. */
const LV = {
  easy: { name: 'Easy', info: '6 clear topics', head: 'As many moves as you like', topics: 6, words: [4, 5], cols: [4, 5, 5, 6], drawers: 3, near: 0, trick: 0, luck: [.25, .85], wits: [.8, 1] },
  medium: { name: 'Medium', info: '7 topics, some easy to mix up', topics: 7, words: [4, 6], cols: [5, 6, 7, 7], drawers: 3, near: 1, trick: 0, luck: [.05, .35], wits: [.6, .85] },
  hard: { name: 'Hard', info: '8 topics that mix easily', topics: 8, words: [4, 6], cols: [6, 7, 8, 9], drawers: 3, near: 3, trick: 0, pick: 1, luck: [0, .15], wits: [.35, .6] },
  expert: { name: 'Expert', info: '9 topics, one of them sneaky', topics: 9, words: [4, 6], cols: [7, 8, 9, 10], drawers: 3, near: 4, trick: 1, pick: 1, luck: [0, .06], wits: [.15, .35] },
  master: { name: 'Master', info: '10 topics, three of them sneaky', topics: 10, words: [4, 7], cols: [9, 10, 10, 11], drawers: 3, near: 4, trick: 3, pick: 1, lift: .4, luck: [0, .03], wits: [.02, .15] },
  counted1: { name: 'Easy', info: '5 topics, a few moves to spare', head: 'A set number of moves', topics: 5, words: [4, 5], cols: [3, 4, 4, 5], drawers: 4, near: 0, trick: 0, moves: [.8, .96], give: .1 },
  counted2: { name: 'Medium', info: '6 topics, a couple of moves to spare', topics: 6, words: [4, 6], cols: [4, 5, 5, 6], drawers: 4, near: 1, trick: 0, moves: [.5, .72], give: .05 },
  counted3: { name: 'Hard', info: '8 topics, hardly a move to spare', topics: 8, words: [4, 6], cols: [5, 6, 7, 8], drawers: 3, near: 3, trick: 0, pick: 1, moves: [.2, .42], give: .02 },
  counted4: { name: 'Expert', info: '9 topics, no moves to waste', topics: 9, words: [4, 6], cols: [6, 7, 8, 9], drawers: 3, near: 4, trick: 1, pick: 1, moves: [.04, .15], give: 0 }
};
const PILES = 4, WASTE = 4, DECK = 5, SHELF = 6;
/* Cards: 0 to T-1 are the topic cards, and the rest are words. p.a says which topic each card belongs to. p.max = moves allowed, or 0 for as many as you like.
   State: c = piles, d = how many face down in each, k = deck, w = turned cards, r = the topic in each drawer or -1, f = words filed for each topic, n = topics finished,
   m = moves made, t = times the deck was turned over. Moves are [from, to]: 0-3 piles, 4 turned cards, 5 deck, 6 and up drawers. */
const top = a => a[a.length - 1];
const start = p => { const D = p.deck.slice(), c = p.cols.map(n => D.splice(0, n)); return { c, d: c.map(q => q.length - 1), k: D, w: [], r: Array(p.drawers).fill(-1), f: p.names.map(() => 0), n: 0, m: 0, t: 0, tips: 0 }; };
const isTopic = (p, c) => c < p.names.length, full = (p, s) => p.max > 0 && s.m >= p.max;
/** How many cards move together from the end of a pile: everything face up of one topic. */
const tail = (p, s, i) => { const C = s.c[i], t = p.a[top(C)]; let n = 1; while (C.length - 1 - n >= s.d[i] && p.a[C[C.length - 1 - n]] === t) n++; return n; };
const run = (p, s, from) => from === WASTE ? s.w.slice(-1) : s.c[from].length ? s.c[from].slice(-tail(p, s, from)) : [];
/** Can cards of topic t go on this pile? Once a topic card is on it, it's closed. */
const takes = (p, s, i, t) => s.c[i].length > 0 && p.a[top(s.c[i])] === t && !isTopic(p, top(s.c[i]));
function legal(p, s, [a, b]) {
  if (full(p, s)) return false; if (a === DECK) return s.k.length > 0 || s.w.length > 0; if (b === a || b === WASTE || b === DECK) return false; const R = run(p, s, a); if (!R.length) return false; const t = p.a[R[0]];
  if (b >= SHELF) { const r = s.r[b - SHELF]; return r === t || r === -1 && !s.r.includes(t) && isTopic(p, top(R)); } return s.c[b].length ? takes(p, s, b, t) : a === WASTE || R.length < s.c[a].length;
}
/** Every card turned or moved is one move. Turning the deck back over is free. */
function apply(p, s, [a, b]) {
  if (a === DECK) { if (s.k.length) { s.w.push(s.k.pop()); s.m++; } else { s.k = s.w.reverse(); s.w = []; s.t++; } return s; }
  const R = run(p, s, a), t = p.a[R[0]]; s.m++; if (a === WASTE) s.w.pop(); else { s.c[a].splice(-R.length); if (s.c[a].length && s.d[a] === s.c[a].length) s.d[a]--; }
  if (b < WASTE) { if (!s.c[b].length) s.d[b] = 0; s.c[b].push(...R); } else { s.r[b - SHELF] = t; s.f[t] += R.filter(c => !isTopic(p, c)).length; if (s.f[t] === p.size[t]) { s.r[b - SHELF] = -1; s.n++; } } return s;
}

/* With as many moves as you like, every card in the deck is always within reach, and only three kinds of move take any thought:
   which topic gets a free drawer, what goes to an empty pile, and which stack goes on which. Filing a card that has a drawer never hurts. */
const lite = (p, s) => ({ c: s.c.map(q => q.slice()), d: s.d.slice(), k: new Set([...s.w.slice().reverse(), ...s.k.slice().reverse()]), r: new Set(s.r.filter(t => t >= 0)), f: s.f.slice(), n: s.n });
const twin = q => ({ c: q.c.map(C => C.slice()), d: q.d.slice(), k: new Set(q.k), r: new Set(q.r), f: q.f.slice(), n: q.n });
const lift = (p, q, i) => { const R = q.c[i].splice(-tail(p, q, i)); if (q.c[i].length && q.d[i] === q.c[i].length) q.d[i]--; return R; };
const file = (p, q, R, t) => { q.f[t] += R.filter(c => !isTopic(p, c)).length; if (q.f[t] === p.size[t]) { q.r.delete(t); q.n++; } };
/** How many words of a topic could be filed right now if it had a drawer. */
const ready = (p, q, t) => { let n = q.f[t]; for (const c of q.k) if (p.a[c] === t && !isTopic(p, c)) n++; for (let i = 0; i < PILES; i++) if (q.c[i].length && p.a[top(q.c[i])] === t) n += tail(p, q, i) - isTopic(p, top(q.c[i])); return n; };
const openers = (p, q) => { const L = []; if (q.r.size < p.drawers) { for (const c of q.k) if (isTopic(p, c)) L.push({ kind: 'open', card: c, t: c }); for (let i = 0; i < PILES; i++) if (q.c[i].length && isTopic(p, top(q.c[i]))) L.push({ kind: 'open', from: i, t: top(q.c[i]) }); } return L; };
/** Does one harmless move and says which, or returns null when there's a choice to make. */
function easy(p, q) {
  for (let i = 0; i < PILES; i++) if (q.c[i].length && q.r.has(p.a[top(q.c[i])])) { const t = p.a[top(q.c[i])]; file(p, q, lift(p, q, i), t); return { kind: 'file', from: i, t }; }
  for (const c of q.k) if (q.r.has(p.a[c])) { q.k.delete(c); file(p, q, [c], p.a[c]); return { kind: 'file', card: c, t: p.a[c] }; }
  for (const m of openers(p, q)) if (ready(p, q, m.t) === p.size[m.t]) { choose(p, q, m); return m; } // it can be finished at once, so the drawer comes straight back
  for (let i = 0; i < PILES; i++) if (q.c[i].length && !isTopic(p, top(q.c[i])) && q.c[i].length === tail(p, q, i)) for (let j = 0; j < PILES; j++) if (i !== j && takes(p, q, j, p.a[top(q.c[i])])) { q.c[j].push(...lift(p, q, i)); return { kind: 'stack', from: i, to: j }; }
  return null;
}
function choices(p, q) {
  const L = openers(p, q), gap = q.c.some(C => !C.length);
  for (let i = 0; i < PILES; i++) if (q.c[i].length) { const t = p.a[top(q.c[i])], under = q.c[i].length > tail(p, q, i); if (under && gap) L.push({ kind: 'move', from: i }); if (under || isTopic(p, top(q.c[i]))) for (let j = 0; j < PILES; j++) if (i !== j && takes(p, q, j, t)) L.push({ kind: 'stack', from: i, to: j }); } return L;
}
function choose(p, q, m) {
  if (m.kind !== 'open') { const e = m.kind === 'move' ? q.c.findIndex(C => !C.length) : m.to, R = lift(p, q, m.from); if (!q.c[e].length) q.d[e] = 0; q.c[e].push(...R); return q; }
  q.r.add(m.t); if (m.card !== undefined) q.k.delete(m.card); file(p, q, m.card !== undefined ? [m.card] : lift(p, q, m.from), m.t); return q;
}
/** How good a choice looks to someone who can't see the cards that are face down. */
const looks = (p, q, m) => m.kind === 'open' ? 10 * ready(p, q, m.t) / p.size[m.t] + range(PILES).reduce((n, i) => n + (q.c[i].length && p.a[top(q.c[i])] === m.t ? 4 : 0), 0) - (p.drawers - q.r.size === 1 ? 3 : 0)
  : (m.kind === 'move' ? 2 : isTopic(p, top(q.c[m.from])) ? 2 : 6) + Math.min(5, q.d[m.from]);
/** The first choice on the way to a win from here, 'none' if only harmless moves are left, null if it can't be won, or undefined if there wasn't time to be sure. */
function solve(p, s, limit = 3000) {
  const seen = new Set(); let left = limit;
  const go = q => {
    while (easy(p, q)); if (q.n === p.names.length) return 'none'; const key = q.c.map((C, i) => q.d[i] + ':' + C.join()).sort().join('|') + '/' + [...q.r].sort(); if (seen.has(key) || --left < 0) return null; seen.add(key);
    const L = choices(p, q); for (const m of L) m.v = looks(p, q, m); L.sort((a, b) => b.v - a.v); for (const m of L) if (go(choose(p, twin(q), m))) return m; return null;
  }; return go(lite(p, s)) || (left < 0 ? undefined : null);
}
/** How often someone wins who files whatever they can, and otherwise takes the choice that looks best. fog = how much of that is chance, quit = when to give up if nobody has won yet. */
function odds(p, r, times, fog, quit = times) {
  let n = 0; for (let i = 0; i < times; i++) { if (i === quit && !n) return 0; const q = lite(p, start(p)); for (let k = 0; k < 300; k++) { while (easy(p, q)); if (q.n === p.names.length) { n++; break; } const L = choices(p, q); if (!L.length) break; let best = null, v = -99; for (const m of L) { const x = (fog < 99 ? looks(p, q, m) : 0) + r() * fog; if (x > v) { v = x; best = m; } } choose(p, q, best); } } return n / times;
}

/* With a set number of moves, the order of the deck matters too. This player looks at one position and picks a move, never using a card it hasn't seen. */
const copy = s => ({ c: s.c.map(q => q.slice()), d: s.d.slice(), k: s.k.slice(), w: s.w.slice(), r: s.r.slice(), f: s.f.slice(), n: s.n, m: s.m, t: s.t, tips: s.tips });
function pickMove(p, s, r, fog, idle) {
  let best = null, v = -99; const cards = s.k.length + s.w.length, spare = s.r.filter(t => t < 0).length, say = (m, x) => { x += r() * fog; if (x > v) { v = x; best = m; } }, known = t => { let n = s.f[t]; const see = c => { if (p.a[c] === t && !isTopic(p, c)) n++; }; s.w.forEach(see); if (s.t) s.k.forEach(see); s.c.forEach((C, i) => { for (let k = s.d[i]; k < C.length; k++) see(C[k]); }); return n / p.size[t]; };
  for (let a = 0; a <= WASTE; a++) {
    const R = run(p, s, a); if (!R.length) continue; const t = p.a[R[0]], topic = isTopic(p, top(R)), j = s.r.indexOf(t), under = a === WASTE ? 0 : s.c[a].length > R.length ? 1 + s.d[a] : 0; if (j >= 0) { say([a, SHELF + j], 100 + (a === WASTE)); continue; }
    if (topic && spare) say([a, SHELF + s.r.indexOf(-1)], 14 + 26 * known(t) + 4 * R.length + 2 * under - (spare === 1 ? 6 : 0));
    for (let b = 0; b < PILES; b++) if (b !== a) { if (takes(p, s, b, t)) say([a, b], topic ? (spare ? 0 : 12 + 14 * known(t)) : a === WASTE ? 44 : under ? 26 + 2 * under : 20); else if (!s.c[b].length && (a === WASTE || under)) say([a, b], a === WASTE ? 7 + 8 * known(t) : 18 + 3 * under); }
  }
  if (cards && idle <= cards + 1) say([DECK, WASTE], 17 - 12 * idle / (cards + 1)); return best;
}
/** Plays on from here to the end. Gives the moves, or null if it got stuck or ran out. */
function playOn(p, s0, r, fog, most) { const s = copy(s0), L = []; let idle = 0; while (s.n < p.names.length) { if (s.m >= most) return null; const m = pickMove(p, s, r, fog, idle); if (!m) return null; idle = m[0] === DECK ? idle + (s.k.length > 0) : 0; apply(p, s, m); L.push(m); } return { L, m: s.m }; }
/** The shortest way to finish that it can find in so many tries, then by changing its mind partway. */
function shortest(p, s, r, tries, most) {
  let best = null; for (let i = 0; i < tries; i++) {
    let q = s, head = []; if (best && i > tries / 3) { head = best.L.slice(0, int(r, best.L.length)); q = copy(s); head.forEach(m => apply(p, q, m)); }
    const w = playOn(p, q, r, 4 + 5 * (i % 5), best ? best.m : most + 1); if (w) best = { L: [...head, ...w.L], m: w.m };
  } return best && best.m <= most ? best : null;
}

/* Pairs of topics that are easy to mix up, and how many topics each word could belong to. */
let mixed = null;
function mixups() {
  if (mixed) return mixed; const { list } = ZOG.topics, pals = list.map(() => []), fits = new Map(); list.forEach(t => t.has.forEach(w => fits.set(w, (fits.get(w) || 0) + 1)));
  list.forEach((t, i) => list.forEach((u, j) => { if (i !== j && !t.trick && !u.trick) { const n = [...t.has].filter(w => u.has.has(w)).length; if (n > 1 && n < 10) pals[i].push(j); } })); return mixed = { pals, fits };
}
function make(r, level) {
  const V = LV[level], { list } = ZOG.topics, { pals, fits } = mixups(), T = [], names = [], size = [], cards = [], a = [], fine = w => w.length < 10; let tries = 0, links = 0;
  const alike = (t, u) => [...list[t].has].filter(w => list[u].has.has(w)).length; // no two topics that are nearly the same
  while (T.length < V.topics) {
    if (++tries > 300) return null; const sly = T.length < V.trick, pool = !sly && links < V.near && T.length > V.trick ? pals[T[V.trick + int(r, T.length - V.trick)]] : null, i = pool && pool.length ? pool[int(r, pool.length)] : int(r, list.length);
    if (list[i].trick !== sly || T.includes(i) || list[i].words.filter(fine).length < V.words[0] + 1 || !V.near && T.some(t => alike(t, i)) || !pool && T.some(t => alike(t, i) > 3)) continue; if (pool && pool.length) links++; T.push(i);
  }
  if (links < V.near) return null; shuffle(r, T).forEach((t, j) => { names.push(list[t].name); cards.push(list[t].name); a.push(j); });
  for (const [j, t] of T.entries()) { // easy levels lean on words with one meaning, and hard ones on words that could mean something else
    const n = V.words[0] + int(r, V.words[1] - V.words[0] + 1), W = shuffle(r, list[t].words.filter(w => fine(w) && !T.some(u => u !== t && list[u].has.has(w)))), odd = w => (fits.get(w) > 1 ? 1 : 0) * (V.near > 2 ? -1 : V.near ? 0 : 1); W.sort((x, y) => odd(x) - odd(y)); W.length = Math.min(W.length, n);
    if (W.length < V.words[0]) return null; size.push(W.length); W.forEach(w => { cards.push(w); a.push(j); });
  }
  const p = { names, size, cards, a, cols: V.cols, drawers: V.drawers, max: 0, pick: !!V.pick };
  for (let k = 0; k < 6; k++) { // the same words can be dealt a few different ways
    p.deck = shuffle(r, range(cards.length)); const deep = V.cols.reduce((a, b) => a + b), D = p.deck;
    if (V.lift) for (let i = 0; i < deep; i++) if (D[i] < V.topics && r() < V.lift) { const j = deep + int(r, D.length - deep); [D[i], D[j]] = [D[j], D[i]]; } // most deals with buried topics can't be won
    if (V.moves) { // allow as many moves as makes this level's share of the tries come in on time
      const N = 60, S = start(p), L = range(N).map(() => playOn(p, S, r, 9, 400)).filter(w => w).sort((x, y) => x.m - y.m), k = range(L.length).filter(i => (i === L.length - 1 || L[i + 1].m > L[i].m) && (i + 1) / N >= V.moves[0] && (i + 1) / N <= V.moves[1]); if (!k.length) continue; return { ...p, max: Math.round(L[top(k)].m * (1 + V.give)), way: L[0].L };
    }
    const o = odds(p, r, 40, 5, 10); if (o < V.wits[0] || o > V.wits[1]) continue; const l = odds(p, r, 20, 99); if (l >= V.luck[0] && l <= V.luck[1] && solve(p, start(p))) return p;
  } return null;
}
/* With a set number of moves, the way to the end is kept, so one hint always follows on from the last. */
let trail = { p: null, at: new Map() };
const spotKey = s => JSON.stringify([s.c, s.k.length, s.w, s.r, s.m]);
function follow(p, s, L) { const q = copy(s); for (const m of L) { trail.at.set(spotKey(q), m); apply(p, q, m); } }
/** What to do next: { m, mv } with mv the real move, or null if there's no way to win from here. sure = it was checked to the end. */
function plan(p, s) {
  if (p.max) {
    if (trail.p !== p) { trail = { p, at: new Map() }; follow(p, start(p), p.way); } let mv = trail.at.get(spotKey(s)); if (!mv) { const w = shortest(p, s, ZOG.rng(s.m + 1), 240, p.max); if (!w) return null; follow(p, s, w.L); mv = w.L[0]; } if (!mv) return null;
    const t = mv[0] === DECK ? -1 : p.a[top(run(p, s, mv[0]))]; return { mv, m: { t, from: mv[0], to: mv[1], kind: mv[0] === DECK ? 'turn' : mv[1] < SHELF ? s.c[mv[1]].length ? 'stack' : 'move' : s.r[mv[1] - SHELF] === t ? 'file' : 'open' } };
  }
  const q = lite(p, s), way = solve(p, s), m = way === null ? null : easy(p, q) || way; if (!m || m === 'none') return null; const deep = m.card !== undefined && top(s.w) !== m.card, j = s.r.indexOf(m.t);
  return { m, deep, mv: [m.card !== undefined ? WASTE : m.from, m.kind === 'stack' ? m.to : m.kind === 'move' ? s.c.findIndex(C => !C.length) : SHELF + (j < 0 ? s.r.indexOf(-1) : j)] };
}
const stuck = (p, s) => { const q = lite(p, s); return !easy(p, q) && !choices(p, q).length; };

const CW = 2.34, CH = 1.4, STEP = (10 - CW) / 3, DARK = [2, 5, 6, 7, 9, 11], ink = t => DARK.includes(t % 12) ? '#24182e' : '#ffffff';
const BACK = `<rect width="${CW}" height="${CH}" rx=".13" fill="#8c3344" stroke="#3b1820" stroke-width=".04"/><path d="${range(3).map(k => `M${.39 + k * .78} .14L${.7 + k * .78} .7 ${.39 + k * .78} 1.26 ${.08 + k * .78} .7z`).join('')}" fill="#d99a3a"/><path d="${range(3).map(k => `M${.06 + k * .78} .1L${.72 + k * .78} 1.3M${.72 + k * .78} .1L${.06 + k * .78} 1.3`).join('')}" stroke="#f6e6c8" stroke-width=".035" stroke-dasharray=".08 .06"/>`;
const LOCK = t => `<g transform="translate(.29 1.03) scale(.85)"><path d="M-.1 0V-.09A.1.1 0 0 1 .1-.09V0" fill="none" stroke="${ink(t)}" stroke-width=".06"/><rect x="-.17" y="-.02" width=".34" height=".26" rx=".05" fill="${ink(t)}"/></g>`;
const front = (word, x = CW) => `<rect width="${x}" height="${CH}" rx=".13" fill="#fffaf0" stroke="#4a3a2a" stroke-width=".04"/><path d="M.02 .76H${x - .02}" stroke="#e0705f" stroke-width=".04"/><path d="M.02 .97H${x - .02}M.02 1.17H${x - .02}" stroke="#a9c4dc" stroke-width=".03"/><text x="${x / 2}" y=".56" font-size="${fitted(word, x - .24, .47)}" fill="#33261a">${word}</text>`;
/** A topic's name. A long one goes on two lines, split where the longer line is shortest. */
function titled(name, fill) {
  const w = CW - .24, W = name.split(' '), wide = L => Math.max(...L.map(ZOG.girth)), one = fitted(name, w, .44), text = (t, y, z) => `<text x="${CW / 2}" y="${y}" font-size="${z}" fill="${fill}">${t}</text>`;
  if (one > .3 || W.length < 2) return text(name, .54, one); const cut = range(W.length - 1).map(i => [W.slice(0, i + 1).join(' '), W.slice(i + 1).join(' ')]).sort((a, b) => wide(a) - wide(b))[0], z = Math.min(...cut.map(l => fitted(l, w, .33)));
  return text(cut[0], .34, z) + text(cut[1], .65, z);
}
const label = (name, t, sub) => `<rect width="${CW}" height="${CH}" rx=".13" fill="${HUES[t % 12]}" stroke="#4a3a2a" stroke-width=".04"/>${titled(name, ink(t))}<path d="M.16 .76H${CW - .16}" stroke="${ink(t)}" stroke-width=".04" opacity=".5"/><text x="${CW / 2}" y="1.14" font-size=".34" font-weight="600" fill="${ink(t)}">${sub}</text>`;

ZOG.add({
  id: 'cardigan', name: 'Cardigan', kind: 'Word solitaire', unit: 'deal',
  goal: 'It\'s the end of the day at the library and the word cards are everywhere. File each one with its topic. Every deal can be won.',
  theme: { bg: '#4d5b3c', rise: '#5a6946', line: '#8a9c6f', text: '#fbf6e4', dim: '#e9ebd4', hot: '#ffcf5c', ink: '#2a331e' },
  art: `<rect width="120" height="90" fill="#62724c"/><path d="M0 62H120V90H0z" fill="#8a5a33"/><path d="M8 68H56V86H8zM64 68H112V86H64z" fill="#a9713f"/><path d="M26 77h12M82 77h12" stroke="#f2d08a" stroke-width="4" stroke-linecap="round"/><g font-weight="800" text-anchor="middle"><g transform="rotate(-9 30 34) translate(8 14) scale(21)">${front('SWAN')}</g><g transform="rotate(5 86 30) translate(63 10) scale(21)">${front('PIANO')}</g><g transform="translate(35 32) scale(21)">${label('Birds', 1, '5 words')}</g></g>`,
  rules: ['Colored cards are <b>topics</b>, and the rest are words. Put a topic card in an empty drawer, then file its words there.', 'A drawer empties once all its words are in, ready for the next topic.', 'Words of the same topic can be <b>stacked on each other</b>, and then they move together. Anything can go to an empty pile.', 'Once a topic card is on a stack, that stack is <b>closed</b>. Nothing more can go on it, but it can still move to a drawer in one go.', 'Tap the deck to turn a card. You can go through it as often as you like.', 'On Easy and Medium, tap a card to send it to its spot. From Hard up, tap a card and then tap where it goes. You can always drag.', 'With <b>a set number of moves</b>, every card you turn or move counts. Turning the deck back over is free, and Undo gives you the move back.', 'Every word fits only one topic in the deal, but you won\'t know them all until you\'ve seen their cards. Sneaky topics have a missing word or go by the letters: STAR and GOLD go with ___ FISH.'],
  tags: ['', 'Limited'], levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head }])), rev: 1,
  make, start, won: (p, s) => s.n === p.names.length, extra: (p, s) => `All ${p.names.length} topics filed${p.max ? s.m === p.max ? ' with your very last move' : `, with ${many(p.max - s.m, 'move')} to spare` : ''}${s.tips ? `${p.max ? ' and' : ', with'} ${many(s.tips, 'hint')}` : ''}.`,
  status: (p, s, G) => G && G.say || (full(p, s) ? 'You\'re out of moves. Undo a few, or clear the board to start this deal over.' : stuck(p, s) ? 'Nothing else fits anywhere. Undo a few moves and try another way.' : s.r.every(t => t < 0) && !s.n ? 'Put a topic card in a drawer, then file its words.' : `${s.n} of ${p.names.length} topics filed.`),
  hint(p, s) {
    const P = plan(p, s), left = p.max - s.m; if (!P) return { text: p.max ? left ? `There doesn't seem to be a way to finish with ${many(left, 'move')} left. Undo a few and try another way.` : 'You\'re out of moves. Undo a few and try another way.' : solve(p, s) === null ? 'This deal can\'t be won from here. Undo a few moves and try another way.' : 'There doesn\'t seem to be a way to win from here. Undo a few moves and try another way.', lost: true }; const { m, mv, deep } = P, name = t => `“${p.names[t]}”`;
    if (m.kind === 'turn') { const go = q => { let n = 0; for (let m = plan(p, q); m && m.m.kind === 'turn'; m = plan(p, q)) { n += q.k.length > 0; apply(p, q, m.mv); } return n; }, n = go(copy(s)); return { text: n > 1 ? `Turn over the next ${n} cards.` : 'Turn over the next card.', label: 'Do it', act: s => { s.tips++; go(s); } }; }
    if (deep) return { text: m.kind === 'open' ? `The ${name(m.t)} card is in the deck, and it's a good one to do next.` : `There's a card for the ${name(m.t)} drawer in the deck.`, label: 'Find it', act: s => { s.tips++; for (let k = 0; top(s.w) !== m.card && k < 200; k++) apply(p, s, [DECK, WASTE]); } };
    const c = top(run(p, s, mv[0])), card = isTopic(p, c) ? `the ${name(c)} card` : p.cards[c], on = m.kind === 'stack' && p.cards[top(s.c[m.to])], under = mv[0] < WASTE && s.c[mv[0]].length > run(p, s, mv[0]).length, why = under ? ' to get at the card underneath' : '';
    const text = m.kind === 'file' ? `${card[0].toUpperCase() + card.slice(1)} belongs in the ${name(m.t)} drawer.` : m.kind === 'open' ? `Give ${name(m.t)} a drawer next.` : m.kind === 'stack' ? isTopic(p, c) ? `Put ${card} on ${on}. That closes the stack, but it's worth it here.` : `${card} goes with ${on}. Stack them${why}.` : `Move ${card} to the empty pile${why}.`;
    return { text, label: m.kind === 'file' ? 'File it' : 'Do it', act: s => { s.tips++; apply(p, s, mv); } };
  },
  room: true,
  view(G) {
    const { p, el } = G, W = 10, SY = 1.68, PY = 3.38, H = ZOG.filled(G, W, 10.4, 16.6, 12.3), SPREAD = Math.max(1, Math.min(1.25, H / 12.8)), n = p.drawers, DW = (W - .2 * (n - 1)) / n, DX = j => j * (DW + .2), X = i => i * STEP; let held = null, sel = -1, last = '';
    el.innerHTML = `<svg viewBox="0 -.05 ${W} ${H + .1}" font-weight="800" text-anchor="middle"><g></g><g></g><g></g></svg>`; const [under, over, above] = el.firstChild.children, was = new Map(), home = p.names.map(() => 0);
    const cards = p.cards.map((word, i) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<g>${isTopic(p, i) ? label(word, i, many(p.size[i], 'word')) + LOCK(i) : front(word)}</g><g>${BACK}</g>`; return g; });
    const show = (i, x, y, up, quick) => { const g = cards[i], old = was.get(i); g.style.visibility = ''; g.firstChild.style.display = up ? '' : 'none'; g.lastChild.style.display = up ? 'none' : ''; if (isTopic(p, i)) g.firstChild.lastChild.style.display = G.s.c.some(C => C.includes(i)) ? '' : 'none'; g.setAttribute('transform', `translate(${x} ${y})`); over.append(g); was.set(i, [x, y]); if (old && !quick && Math.abs(old[0] - x) + Math.abs(old[1] - y) > .01) ZOG.move(g, [{ transform: `translate(${old[0]}px,${old[1]}px)` }, { transform: `translate(${x}px,${y}px)` }], 170); };
    const heights = (s, i) => { const C = s.c[i], full = C.reduce((h, _, k) => h + (k === C.length - 1 ? 0 : k < s.d[i] ? .3 : .76), CH), z = Math.min(SPREAD, (H - PY - CH) / Math.max(.01, full - CH)); let y = PY; return C.map((_, k) => { const at = y; y += (k < s.d[i] ? .3 : .76) * z; return at; }); };
    const pieces = (s, from) => run(p, s, from), spot = (x, y) => y < SY - .1 ? x > X(3) - .1 ? DECK : x > X(2) - .1 ? WASTE : -1 : y < PY - .1 ? SHELF + Math.max(0, Math.min(n - 1, Math.floor(x / (DW + .2)))) : Math.max(0, Math.min(PILES - 1, Math.floor(x / STEP)));
    function draw() {
      const s = G.s, left = p.max - s.m, now = JSON.stringify(s); held = null; if (now !== last || G.hint) { last = now; sel = -1; G.say = ''; } above.innerHTML = s.k.length ? `<rect x="${X(3) + CW / 2 - .42}" y=".42" width=".84" height=".56" rx=".28" fill="#3b1820"/><text x="${X(3) + CW / 2}" y=".84" font-size=".4" fill="#fff3d0">${s.k.length}</text>` : ''; s.r.forEach((t, j) => { if (t >= 0) home[t] = j; });
      under.innerHTML = `<text x="${X(1)}" y=".56" font-size=".5" fill="${p.max && left < 6 ? '#ffb199' : '#fbf6e4'}">${p.max ? `${many(left, 'move')} left` : `${s.n} of ${p.names.length} topics`}</text>${p.names.map((_, k) => `<circle cx="${X(1) + (k - (p.names.length - 1) / 2) * .42}" cy="1.02" r=".14" fill="${k < s.n ? '#ffcf5c' : 'none'}" stroke="#ffcf5c" stroke-width=".05"/>`).join('')}`
        + [X(2), X(3)].map((x, k) => `<rect x="${x}" width="${CW}" height="${CH}" rx=".13" fill="none" stroke="#8a9c6f" stroke-width=".05" stroke-dasharray="${k ? '' : '.14 .1'}"/>`).join('') + (s.k.length ? '' : s.w.length ? `<path transform="translate(${X(3) + CW / 2} ${CH / 2})" d="M.34-.1A.36.36 0 1 0 .3.2M.4-.36V-.06H.1" fill="none" stroke="#dbe2c6" stroke-width=".1" stroke-linecap="round" stroke-linejoin="round"/>` : '')
        + s.r.map((t, j) => `<g transform="translate(${DX(j)} ${SY})"><rect width="${DW}" height="1.42" rx=".12" fill="#7d4f2b"/><rect x=".08" y=".08" width="${DW - .16}" height="1.26" rx=".08" fill="${t < 0 ? '#5a371c' : '#b27a47'}"/>${t < 0 ? `<text x="${DW / 2}" y=".84" font-size=".36" font-weight="600" fill="#d8b78f">Empty</text>` : `<rect x=".18" y=".18" width="${DW - .36}" height=".62" rx=".07" fill="${HUES[t % 12]}"/><text x="${DW / 2}" y=".63" font-size="${fitted(p.names[t], DW - .56, .42)}" fill="${ink(t)}">${p.names[t]}</text>${range(p.size[t]).map(k => `<circle cx="${DW / 2 + (k - (p.size[t] - 1) / 2) * .3}" cy="1.07" r=".105" fill="${k < s.f[t] ? '#fff3d0' : '#7d4f2b'}"/>`).join('')}`}</g>`).join('')
        + range(PILES).map(i => `<rect x="${X(i)}" y="${PY}" width="${CW}" height="${CH}" rx=".13" fill="none" stroke="#8a9c6f" stroke-width=".05" stroke-dasharray=".14 .1"/>`).join('');
      const lit = L => { const [x, y] = was.get(L[0]); above.innerHTML += `<rect x="${x}" y="${y}" width="${CW}" height="${was.get(top(L))[1] - y + CH}" rx=".13" fill="none" stroke="#ffcf5c" stroke-width=".13"/>`; };
      const seen = new Set(), put = (...a) => { seen.add(a[0]); show(...a); };
      s.k.forEach(c => put(c, X(3), 0, false)); s.w.forEach(c => put(c, X(2), 0, true)); s.c.forEach((C, i) => { const Y = heights(s, i); C.forEach((c, k) => put(c, X(i), Y[k], k >= s.d[i])); }); if (sel >= 0) lit(pieces(s, sel));
      cards.forEach((g, c) => { if (seen.has(c) || g.style.visibility === 'hidden') return; const old = was.get(c), j = home[p.a[c]], to = [DX(j) + (DW - CW) / 2, SY]; was.set(c, to); g.setAttribute('transform', `translate(${to[0]} ${to[1]})`); const a = old && ZOG.move(g, [{ transform: `translate(${old[0]}px,${old[1]}px)`, opacity: 1 }, { transform: `translate(${to[0]}px,${to[1]}px)`, opacity: .3 }], 200); if (a) a.onfinish = () => { if (!G.s.c.some(C => C.includes(c)) && !G.s.w.includes(c) && !G.s.k.includes(c)) g.style.visibility = 'hidden'; }; else g.style.visibility = 'hidden'; });
    }
    const go = (a, b) => G.commit(s => { apply(p, s, [a, b]); }), wiggle = L => L.forEach(c => { const [x, y] = was.get(c); ZOG.move(cards[c], [0, .12, -.12, 0].map(q => ({ transform: `translate(${x + q}px,${y}px)` })), 180); });
    const say = (text, from = -1) => { G.hint = null; G.draw(); sel = from; G.say = text; G.draw(); }, called = c => isTopic(p, c) ? `The “${p.names[c]}” card` : p.cards[c], OUT = 'You\'re out of moves. Undo a few, or clear the board to start this deal over.';
    /** Says why a card can't go somewhere, without giving away where it does go. */
    const no = (from, to) => { const s = G.s, R = pieces(s, from), c = top(R); say(full(p, s) ? OUT : to >= SHELF && s.r[to - SHELF] < 0 ? 'An empty drawer needs a topic card first.' : to < WASTE && s.c[to].length && isTopic(p, top(s.c[to])) ? 'That stack is closed, because there\'s a topic card on it.' : to < WASTE && !s.c[to].length ? `${called(c)} already has a pile to itself.` : `${called(c)} doesn't go there.`); wiggle(R); };
    return {
      w: W, h: H + .1, draw,
      tap(x, y) {
        const s = G.s, from = spot(x, y), old = sel; if (from < 0 || from === old) return say(''); if (from === DECK) return full(p, s) ? say(OUT) : legal(p, s, [DECK, WASTE]) ? go(DECK, WASTE) : undefined;
        if (old >= 0 && from !== WASTE) return legal(p, s, [old, from]) ? go(old, from) : no(old, from); if (from >= SHELF) return; const R = pieces(s, from); if (!R.length) return; if (full(p, s)) { say(OUT); return wiggle(R); }
        const c = top(R), t = p.a[c], topic = isTopic(p, c), j = s.r.indexOf(topic && !s.r.includes(t) ? -1 : t), to = p.pick && !topic ? -1 : j >= 0 ? SHELF + j : topic ? -1 : range(PILES).findIndex(i => i !== from && takes(p, s, i, t));
        if (to >= 0) return go(from, to); if (topic) return say(`No drawer is empty. ${called(c)} can go on its own words, but that closes the stack.`, from); if (p.pick) return say(`Where does ${called(c)} go? Tap the spot.`, from);
        if (s.c.some(C => !C.length) && (from === WASTE || s.c[from].length > R.length)) return say(`${called(c)} has no spot yet. You can tap an empty pile for it.`, from); say(`${called(c)} has nowhere to go yet.`); wiggle(R);
      },
      drag(x, y, x0, y0, first) {
        if (first) { if (sel >= 0) say(''); const from = spot(x0, y0), L = from >= 0 && from <= WASTE ? pieces(G.s, from) : []; held = L.length && (from === WASTE || y0 >= was.get(L[0])[1] - .1) ? { from, L, at: L.map(c => was.get(c)) } : null; if (held) L.forEach(c => over.append(cards[c])); }
        if (held) held.L.forEach((c, k) => { const q = [held.at[k][0] + x - x0, held.at[k][1] + y - y0]; was.set(c, q); cards[c].setAttribute('transform', `translate(${q[0]} ${q[1]})`); }); return true;
      },
      drop(x, y) { const h = held; held = null; if (!h) return; const [cx, cy] = was.get(h.L[0]), B = [spot(cx + CW / 2, cy + CH / 2), spot(x, y)].filter(b => b !== h.from && b >= 0 && b !== WASTE && b !== DECK), b = B.find(b => legal(p, G.s, [h.from, b])); if (b !== undefined) go(h.from, b); else if (B.length) no(h.from, B[0]); else draw(); }
    };
  }
});
ZOG.get('cardigan').parts = { solve, odds, legal, apply, run, easy, choices, choose, looks, lite, start, plan, playOn, shortest, copy, LV };
}
