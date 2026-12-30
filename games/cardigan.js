/* Cardigan: a librarian's solitaire. File word cards into drawers by topic. A solver plays every deal first, so each one can be won. */
{
const { int, shuffle, range, fitted, many } = ZOG;
/* The topics' colors. No cream here, since that's what word cards look like. DEEP = darker ones for the dots, which lie on cream. */
const HUES = [...ZOG.HUES.slice(0, 11), '#aeb9c9'], DEEP = ['#b3221a', '#1f5cb8', '#946400', '#1f7a38', '#6f33a5', '#b04c00', '#0b7480', '#c0286e', '#6b4020', '#587509', '#333d63', '#4c5768'];
/* topics = how many to file, words = how many each has, cols = cards dealt to each pile, near = how many topics are easy to mix up, trick = how many go by something sneakier,
   pick = tapping a card doesn't show where it goes, lift = how many buried topic cards to move up into the deck. The levels are told apart by how often two kinds of player win without ever taking a move back:
   luck = one who picks at random, wits = one who thinks about what they can see. ways = in how many different ways the second kind won, at least: a way is the order in which the topics get a drawer, and there's always more than one topic to begin with.
   moves = with a set number of moves, how often the second kind makes it in time, give = how much is added to be kind, and slack = the most moves that could be wasted in the end. */
const LV = {
  easy: { name: 'Easy', info: 'About 33 cards in 6 clear topics', head: 'As many moves as you like', topics: 6, words: [4, 5], cols: [4, 5, 5, 6], near: 0, trick: 0, luck: [.25, .85], wits: [.8, 1], ways: 3 },
  medium: { name: 'Medium', info: 'About 48 cards in 8 topics, some easy to mix up', topics: 8, words: [4, 6], cols: [6, 7, 7, 8], near: 1, trick: 0, luck: [.05, .5], wits: [.6, .85], ways: 6 },
  hard: { name: 'Hard', info: 'About 54 cards in 9 topics that mix easily', topics: 9, words: [4, 6], cols: [7, 8, 9, 10], near: 3, trick: 0, pick: 1, luck: [0, .3], wits: [.35, .6], ways: 6 },
  expert: { name: 'Expert', info: 'About 66 cards in 11 topics, one of them sneaky', topics: 11, words: [4, 6], cols: [8, 9, 10, 11], near: 4, trick: 1, pick: 1, lift: .2, luck: [0, .2], wits: [.2, .4], ways: 5 },
  master: { name: 'Master', info: 'About 82 cards in 13 topics, three of them sneaky', topics: 13, words: [4, 7], cols: [9, 10, 11, 11], near: 4, trick: 3, pick: 1, lift: .75, luck: [0, .12], wits: [.08, .22], ways: 4 },
  legend: { name: 'Legend', info: 'About 100 cards in 16 topics, five of them sneaky', topics: 16, words: [4, 7], cols: [9, 10, 10, 11], near: 5, trick: 5, pick: 1, lift: .75, luck: [0, .1], wits: [.04, .14], ways: 3 },
  counted1: { name: 'Easy', info: 'About 28 cards, up to 9 moves to spare', head: 'A set number of moves', topics: 5, words: [4, 5], cols: [3, 4, 4, 5], near: 0, trick: 0, moves: [.8, .96], give: .1, slack: 9 },
  counted2: { name: 'Medium', info: 'About 36 cards, up to 7 moves to spare', topics: 6, words: [4, 6], cols: [4, 5, 5, 6], near: 1, trick: 0, moves: [.5, .72], give: .05, slack: 7 },
  counted3: { name: 'Hard', info: 'About 54 cards, up to 6 moves to spare', topics: 9, words: [4, 6], cols: [6, 7, 8, 9], near: 3, trick: 0, pick: 1, moves: [.2, .42], give: .02, slack: 6 },
  counted4: { name: 'Expert', info: 'About 60 cards, up to 5 moves to spare', topics: 10, words: [4, 6], cols: [7, 8, 9, 10], near: 4, trick: 1, pick: 1, moves: [.04, .15], give: 0, slack: 5 },
  counted5: { name: 'Master', info: 'About 77 cards, at most 4 moves to spare', topics: 12, words: [4, 7], cols: [8, 9, 10, 10], near: 4, trick: 3, pick: 1, lift: .65, moves: [.04, .15], give: 0, slack: 4 }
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
/** How often someone wins, in how many ways and with how many first topics, who files whatever they can, and otherwise takes the choice that looks best. fog = how much of that is chance, quit = when to give up if nobody has won yet. */
function tries(p, r, times, fog, quit = times) {
  let n = 0; const ways = new Set(), firsts = new Set(); for (let i = 0; i < times; i++) { if (i === quit && !n) return [0, 0, 0]; const q = lite(p, start(p)), way = []; for (let k = 0; k < 300; k++) { while (easy(p, q)); if (q.n === p.names.length) { n++; ways.add(way.join()); firsts.add(way[0]); break; } const L = choices(p, q); if (!L.length) break; let best = null, v = -99; for (const m of L) { const x = (fog < 99 ? looks(p, q, m) : 0) + r() * fog; if (x > v) { v = x; best = m; } } if (best.kind === 'open') way.push(best.t); choose(p, q, best); } } return [n / times, ways.size, firsts.size];
}
const odds = (...a) => tries(...a)[0];

/* With a set number of moves, the order of the deck matters too. This player looks at one position and picks a move, never using a card it hasn't seen. */
const copy = s => ({ c: s.c.map(q => q.slice()), d: s.d.slice(), k: s.k.slice(), w: s.w.slice(), r: s.r.slice(), f: s.f.slice(), n: s.n, m: s.m, t: s.t, tips: s.tips });
function pickMove(p, s, r, fog, idle, all) {
  let best = null, v = -99; const cards = s.k.length + s.w.length, spare = s.r.filter(t => t < 0).length, say = (m, x) => { x += r() * fog; if (all) all.push([x, m]); if (x > v) { v = x; best = m; } }, known = t => { let n = s.f[t]; const see = c => { if (p.a[c] === t && !isTopic(p, c)) n++; }; s.w.forEach(see); if (s.t) s.k.forEach(see); s.c.forEach((C, i) => { for (let k = s.d[i]; k < C.length; k++) see(C[k]); }); return n / p.size[t]; };
  for (let a = 0; a <= WASTE; a++) {
    const R = run(p, s, a); if (!R.length) continue; const t = p.a[R[0]], topic = isTopic(p, top(R)), j = s.r.indexOf(t), under = a === WASTE ? 0 : s.c[a].length > R.length ? 1 + s.d[a] : 0; if (j >= 0) { say([a, SHELF + j], 100 + (a === WASTE)); continue; }
    if (topic && spare) say([a, SHELF + s.r.indexOf(-1)], 14 + 26 * known(t) + 4 * R.length + 2 * under - (spare === 1 ? 6 : 0));
    for (let b = 0; b < PILES; b++) if (b !== a) { if (takes(p, s, b, t)) say([a, b], topic ? (spare ? 0 : 12 + 14 * known(t)) : a === WASTE ? 44 : under ? 26 + 2 * under : 20); else if (!s.c[b].length && (a === WASTE || under)) say([a, b], a === WASTE ? 7 + 8 * known(t) : 18 + 3 * under); }
  }
  if (cards && idle <= cards + 1) say([DECK, WASTE], 17 - 12 * idle / (cards + 1)); return best;
}
/** The moves it surely still takes to file everything: every card in the deck has to be turned and then filed, and everything else takes one move for each run of cards. */
const need = (p, s) => 2 * s.k.length + s.w.length + s.c.reduce((n, C, i) => n + s.d[i] + (C.length > s.d[i]), 0);
/** Plays on from here to the end. Gives the moves, or null if it got stuck or couldn't make it in time any more. */
function playOn(p, s0, r, fog, most) { const s = copy(s0), L = []; let idle = 0; while (s.n < p.names.length) { if (s.m + need(p, s) > most) return null; const m = pickMove(p, s, r, fog, idle); if (!m) return null; idle = m[0] === DECK ? idle + (s.k.length > 0) : 0; apply(p, s, m); L.push(m); } return { L, m: s.m }; }
/** The order in which the topics get a drawer. */
function wayOf(p, L) { const s = start(p), W = []; for (const m of L) { if (m[1] >= SHELF && s.r[m[1] - SHELF] < 0) W.push(p.a[top(run(p, s, m[0]))]); apply(p, s, m); } return W; }
/** Plays on from here like that, but looks ahead before every move that could spoil things. Slower, and it finds a way when luck doesn't. Only for as many moves as you like. */
function careful(p, s0) {
  const t0 = performance.now(), s = copy(s0), L = [], fine = m => { if (m[0] === DECK) return true; const t = p.a[top(run(p, s, m[0]))]; if (m[1] >= SHELF ? s.r[m[1] - SHELF] === t : m[0] === WASTE && s.c[m[1]].length && !isTopic(p, top(s.w))) return true; return !!solve(p, apply(p, copy(s), m), 300); };
  for (let idle = 0; s.n < p.names.length;) { if (L.length > 900 || performance.now() - t0 > 350) return null; const all = []; pickMove(p, s, () => 0, 0, idle, all); const m = all.sort((a, b) => b[0] - a[0]).map(q => q[1]).find(fine); if (!m) return null; idle = m[0] === DECK ? idle + (s.k.length > 0) : 0; apply(p, s, m); L.push(m); } return { L, m: s.m };
}
/** The shortest way to finish that it can find in so many tries, then by changing its mind partway. */
function shortest(p, s, r, tries, most) {
  let best = null; for (let i = 0; i < tries; i++) {
    let q = s, head = []; if (best && i > tries / 3) { head = best.L.slice(0, int(r, best.L.length)); q = copy(s); head.forEach(m => apply(p, q, m)); }
    const w = playOn(p, q, r, 4 + 5 * (i % 5), best ? best.m - 1 : most); if (w) best = { L: [...head, ...w.L], m: w.m };
  } return best && best.m <= most ? best : null;
}

/* Which topics each deal gets. The topics are split into two halves for good, and a round of deals goes through one half without using a topic twice, then the next round takes the other half.
   So a topic is always gone for a good while before it's back. The sneaky ones have rounds of their own, since there are fewer. */
const rounds = new Map(), fine = w => w.length < 10, clean = (T, t) => { const { list } = ZOG.topics; return list[t].words.filter(w => fine(w) && !T.some(u => u !== t && list[u].has.has(w))); };
/** Can topic t join group T? It can't be too much like the others, and everyone needs enough words that fit nowhere else. pal = the one it's meant to be mixed up with. */
function joins(V, T, t, pal = -1) {
  const { both } = ZOG.topics, near = T.filter(u => both(u, t)); if (T.includes(t) || near.some(u => both(u, t) > (u === pal ? 9 : V.near ? 3 : 0))) return false; const all = [...T, t]; return [t, ...near].every(u => clean(all, u).length > V.words[0]);
}
/** Shares the topics in L out over the groups, up to size each. links = how many of a group's topics are easy to mix up with another one in it. */
function share(V, r, L, groups, size, links) {
  const { both, list } = ZOG.topics, left = new Set(shuffle(r, L.slice())), n = groups.map(T => size - T.length), at = new Map(L.map(t => [t, []])), add = (i, t) => { groups[i].push(t); left.delete(t); at.get(t).push(i); n[i]--; };
  const like = (T, t) => T.find(u => !list[u].trick && both(u, t) > 1 && both(u, t) < 10 && joins(V, T, t, u)), away = (t, i) => at.get(t).every(k => Math.abs(k - i) > groups.length / 3); // when a topic has to be used again, the two deals are kept far apart
  if (links) for (const i of groups.keys()) { const t = [...left].find(t => joins(V, groups[i], t)); if (t !== undefined) add(i, t); }
  for (let k = 0; k < links; k++) for (const i of groups.keys()) { const ok = t => away(t, i) && like(groups[i], t) !== undefined, t = [...left].find(ok) ?? L.find(ok); if (t !== undefined) add(i, t); }
  const crowd = new Map([...left].map(t => [t, L.filter(u => both(t, u)).length])); // the ones that clash the most find a place first
  for (const t of [...left].sort((a, b) => crowd.get(b) - crowd.get(a))) { const i = shuffle(r, range(groups.length)).sort((a, b) => n[b] - n[a]).find(i => n[i] > 0 && joins(V, groups[i], t)); if (i !== undefined) add(i, t); }
  for (const i of groups.keys()) { for (const far of [true, false]) for (const t of [...left, ...shuffle(r, L.slice())]) if (n[i] > 0 && (!far || away(t, i)) && joins(V, groups[i], t)) add(i, t); if (n[i] > 0) groups[i] = null; } return groups;
}
/** The topics for deal number num. */
function topics(level, num) {
  const V = LV[level], { list } = ZOG.topics, me = Object.keys(LV).indexOf(level) + 1, half = sly => { const L = shuffle(ZOG.rng(me * 7919 + sly), range(list.length).filter(i => !!list[i].trick === !!sly && list[i].words.filter(fine).length > V.words[0])), k = L.length >> 1; return [L.slice(0, k), L.slice(k)]; };
  const round = (key, L, size, links, base) => { // finds the group for deal n, and makes its whole round of groups the first time
    const C = Math.floor(L[0].length / size), at = Math.floor((num - 1) / C), id = level + key + at; if (!rounds.has(id)) { if (rounds.size > 40) rounds.clear(); rounds.set(id, share(V, ZOG.rng(me * 104729 + at * 31 + key), L[(at % 2 + 2) % 2], range(C).map(k => base(at * C + k + 1)), size + base(0).length, links)); } return rounds.get(id)[num - 1 - at * C];
  };
  const sneaky = n => { const was = num; num = n; const T = round(1, half(1), V.trick, 0, () => []); num = was; return T || []; };
  return round(0, half(0), V.topics - V.trick, V.near, n => V.trick ? n ? sneaky(n).slice() : range(V.trick) : []);
}
/** A deal from the topics someone typed in, up to eight at a time. Only words that go with one of them are used. */
async function mine(r, breathe, num) {
  const L = ZOG.kin && ZOG.kin(); if (!L) return null; const n = L.f.length, few = Math.min(8, n), at = shuffle(ZOG.rng(n * 613 + Math.floor((num - 1) * few / n) * 7919), range(n)), F = range(few).map(i => L.f[at[((num - 1) * few + i) % n]]).filter((f, i, A) => A.indexOf(f) === i), own = f => f.slice(1).filter(w => !F.some(g => g !== f && g.includes(w, 1)) && !F.some(g => g[0].toUpperCase() === w)), T = shuffle(r, F.filter(f => own(f).length > 2)); if (T.length < 3) return null;
  const names = T.map(f => f[0]), size = [], cards = names.slice(), a = range(T.length); T.forEach((f, j) => { const W = shuffle(r, own(f)).slice(0, 4 + int(r, 3)); size.push(W.length); W.forEach(w => { cards.push(w); a.push(j); }); });
  const p = { names, size, cards, a, cols: [[1, 2, 2, 3], [2, 3, 3, 4], [3, 4, 4, 5], [4, 5, 5, 6], [5, 6, 7, 7], [6, 7, 8, 9]][T.length - 3], drawers: PILES, max: 0, pick: true }; let best = null;
  for (let k = 0; k < 8; k++) { await breathe(); p.deck = shuffle(r, range(cards.length)); if (!solve(p, start(p))) continue; const o = odds(p, r, 12, 5); if (o >= .5) return p; if (!best || o > best.o) best = { o, deck: p.deck }; } if (!best) return null; p.deck = best.deck; return p;
}
/** With the daily deal goes par: how many moves a good librarian needs. */
async function make(r, level, breathe, num = 1) {
  if (level === 'own') return mine(r, breathe, num); if (level !== 'daily') return deal(r, level, breathe, num);
  const p = await deal(r, ZOG.dayLevel(num), breathe, num); if (!p) return null; await breathe(); const w = shortest(p, start(p), r, 150, 600); if (!w) return null; return Object.assign(p, { par: w.m + 1 + Math.round(w.m * .1) });
}
async function deal(r, level, breathe, num) {
  const V = LV[level], { list, fits } = ZOG.topics, mine = topics(level, num), names = [], size = [], cards = [], a = []; if (!mine) return null; const T = shuffle(r, mine.slice());
  T.forEach((t, j) => { names.push(list[t].name); cards.push(list[t].name); a.push(j); });
  for (const [j, t] of T.entries()) { // easy levels lean on words with one meaning, and hard ones on words that could mean something else
    const n = V.words[0] + int(r, V.words[1] - V.words[0] + 1), W = shuffle(r, clean(T, t)), odd = w => (fits(w) > 1 ? 1 : 0) * (V.near > 2 ? -1 : V.near ? 0 : 1); W.sort((x, y) => odd(x) - odd(y)); W.length = Math.min(W.length, n);
    if (W.length < V.words[0]) return null; size.push(W.length); W.forEach(w => { cards.push(w); a.push(j); });
  }
  const p = { names, size, cards, a, cols: V.cols, drawers: PILES, max: 0, pick: !!V.pick };
  for (let k = 0; k < 6; k++) { // the same words can be dealt a few different ways
    await breathe(); p.deck = shuffle(r, range(cards.length)); const deep = V.cols.reduce((a, b) => a + b), D = p.deck;
    if (V.lift) for (let i = 0; i < deep; i++) if (D[i] < V.topics && r() < V.lift) { const j = deep + int(r, D.length - deep); [D[i], D[j]] = [D[j], D[i]]; } // most deals with buried topics can't be won
    if (V.moves) { // allow as many moves as makes this level's share of the tries come in on time
      const N = 60, S = start(p), L = [], most = need(p, S) + V.slack; for (let i = 0; i < N; i++) { if (i === 25 && !L.length) break; if (i % 12 === 11) await breathe(); const w = playOn(p, S, r, 9, most); if (w) L.push(w); } L.sort((x, y) => x.m - y.m); const k = range(L.length).filter(i => (i === L.length - 1 || L[i + 1].m > L[i].m) && (i + 1) / N >= V.moves[0] && (i + 1) / N <= V.moves[1]); if (!k.length) continue; const q = { ...p, max: Math.round(L[top(k)].m * (1 + V.give)), way: L[0].L }; q.max = Math.min(q.max, most); if (q.max - need(p, S) < 2) continue; const W = L.filter(w => w.m <= q.max).map(w => wayOf(p, w.L)); if (new Set(W.map(w => w.join())).size < 3 || new Set(W.map(w => w[0])).size < 2) continue; return q;
    }
    const [o, ways, firsts] = tries(p, r, 40, 5, 10); if (o < V.wits[0] || o > V.wits[1] || ways < V.ways || firsts < 2) continue; const l = odds(p, r, 20, 99); if (l >= V.luck[0] && l <= V.luck[1] && solve(p, start(p))) return p;
  } return null;
}
/* The way to the end is kept, so one hint always follows on from the last. */
let trail = { p: null, at: new Map() };
const spotKey = s => JSON.stringify([s.c, s.k.length, s.w, s.r, s.m]);
function follow(p, s, L) { const q = copy(s); for (const m of L) { trail.at.set(spotKey(q), m); apply(p, q, m); } }
/** What to do next: { m, mv } with mv the real move, or null if there's no way to win from here. It looks for a short way first, that takes the deck as it comes.
    With as many moves as you like there may still be one when that finds nothing, and then deep = the card to use is still in the deck. */
function plan(p, s) {
  if (trail.p !== p) { trail = { p, at: new Map() }; if (p.way) follow(p, start(p), p.way); } let mv = trail.at.get(spotKey(s)); if (!mv) { const t0 = performance.now(); let w = null; for (let k = 0; !w && (!k || p.max && k < 8 && performance.now() - t0 < 110); k++) w = shortest(p, s, ZOG.rng(s.m + 1 + k * 977), 200, p.max || s.m + 5 * need(p, s)); if (!w && !p.max) w = careful(p, s); if (w) { follow(p, s, w.L); mv = w.L[0]; } }
  if (mv) { const t = mv[0] === DECK ? -1 : p.a[top(run(p, s, mv[0]))]; return { mv, m: { t, from: mv[0], to: mv[1], kind: mv[0] === DECK ? 'turn' : mv[1] < SHELF ? s.c[mv[1]].length ? 'stack' : 'move' : s.r[mv[1] - SHELF] === t ? 'file' : 'open' } }; } if (p.max) return null;
  const q = lite(p, s), way = solve(p, s), m = way === null ? null : easy(p, q) || way; if (!m || m === 'none') return null; const deep = m.card !== undefined && top(s.w) !== m.card, j = s.r.indexOf(m.t);
  return { m, deep, mv: [m.card !== undefined ? WASTE : m.from, m.kind === 'stack' ? m.to : m.kind === 'move' ? s.c.findIndex(C => !C.length) : SHELF + (j < 0 ? s.r.indexOf(-1) : j)] };
}
/** How many moves can still be wasted, at most. Below 0 there aren't enough left. */
const spare = (p, s) => p.max - s.m - need(p, s);
const stuck = (p, s) => { const q = lite(p, s); return !easy(p, q) && !choices(p, q).length; };

const CW = 2.34, LOW = 1.4, HIGH = 1.9, HIGHER = 2.6, STEP = (10 - CW) / 3, DARK = [2, 5, 6, 7, 9, 11], ink = t => DARK.includes(t % 12) ? '#24182e' : '#ffffff', R = .17;
/* Cards come in two heights: low ones, and high ones for tall screens. head = how much of a card shows when another one lies on it. */
const head = h => h > LOW ? .98 : .78;
/** A soft shadow under a card, so stacks look like real cards lying on each other. */
const shade = (w, h) => `<rect x=".02" y=".07" width="${w}" height="${h}" rx="${R}" fill="#10140a" opacity=".32"/>`;
/** The back: a knitted argyle, with a row of stitches just inside the edge. */
const back = h => `${shade(CW, h)}<rect width="${CW}" height="${h}" rx="${R}" fill="#7c2a3d" stroke="#3b1820" stroke-width=".035"/><g opacity=".95">${range(3).map(k => `<path d="M${.39 + k * .78} .2L${.68 + k * .78} ${h / 2}L${.39 + k * .78} ${h - .2}L${.1 + k * .78} ${h / 2}z" fill="${k % 2 ? '#c9853a' : '#e0a548'}"/>`).join('')}</g><path d="${range(3).map(k => `M${.1 + k * .78} .2L${.68 + k * .78} ${h - .2}M${.68 + k * .78} .2L${.1 + k * .78} ${h - .2}`).join('')}" stroke="#f6e6c8" stroke-width=".03" stroke-dasharray=".07 .06" opacity=".8"/><rect x=".09" y=".09" width="${CW - .18}" height="${h - .18}" rx=".11" fill="none" stroke="#f6e6c8" stroke-width=".035" stroke-dasharray=".1 .07" opacity=".75"/>`;
const LOCK = (t, h) => `<g transform="translate(.34 ${h - (h - head(h)) / 2 + .02}) scale(.8)"><path d="M-.1 0V-.09A.1.1 0 0 1 .1-.09V0" fill="none" stroke="${ink(t)}" stroke-width=".06"/><rect x="-.17" y="-.02" width=".34" height=".26" rx=".05" fill="${ink(t)}"/></g>`;
/** A word card: the word across the top, where it still shows when another card lies on it, and two buttons below like the front of a cardigan. */
/** A word as big as it fits in w, squeezed a little sideways rather than shrunk when it's long. */
const worded = (word, x, y, w, most, fill) => { const z0 = w / ZOG.girth(word), z = Math.min(most, z0 * 1.18).toFixed(3); return `<text x="${x}" y="${(y + z * .36).toFixed(3)}" font-size="${z}" fill="${fill}"${z0 < z ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ''}>${word}</text>`; };
const front = (word, x = CW, h = LOW) => { const y = head(h); return `<rect x="-.03" y="-.03" width="${x + .06}" height="${h + .14}" rx="${R + .03}" fill="#fff3b0" opacity=".55" style="display:none"/>${shade(x, h)}<rect width="${x}" height="${h}" rx="${R}" fill="#fffaf0" stroke="#3b2c20" stroke-width=".035"/>${worded(word, x / 2, y / 2 + .03, x - .26, h > LOW ? .6 : .5, '#2b2018')}<path d="M.22 ${y - .02}H${x - .22}" stroke="#d9c7a7" stroke-width=".03" stroke-dasharray=".08 .06"/>${h - y > .45 ? `<path transform="translate(${x / 2} ${y + (h - y) * .5})" d="M0-.26L.2 0 0 .26-.2 0z" fill="#efe4cc" stroke="#d9c7a7" stroke-width=".03" stroke-dasharray=".05 .04"/>` : ''}`; };
/** A topic's name in a box w wide and h high. A long one goes on two lines, split where the longer line is shortest, if that makes it bigger. */
function titled(name, fill, w, h, most) {
  const W = name.split(' '), wide = L => Math.max(...L.map(ZOG.girth)), one = +fitted(name, w, most), text = (t, y, z) => `<text x="${w / 2}" y="${y.toFixed(3)}" font-size="${z}" fill="${fill}">${t}</text>`;
  const cut = one < most * .8 && W.length > 1 && range(W.length - 1).map(i => [W.slice(0, i + 1).join(' '), W.slice(i + 1).join(' ')]).sort((a, b) => wide(a) - wide(b))[0], z = cut ? Math.min(h * .45, ...cut.map(l => +fitted(l, w, most))) : 0;
  return z > one * 1.05 ? text(cut[0], h / 2 - z * .13, z) + text(cut[1], h / 2 + z * .82, z) : text(name, h / 2 + one * .36, one);
}
/** A topic card: its own color, the name on top, and how many words it takes in a little tag below. */
const label = (name, t, sub, h = LOW) => { const y = head(h), c = ink(t); return `<rect x="-.03" y="-.03" width="${CW + .06}" height="${h + .14}" rx="${R + .03}" fill="#fff3b0" opacity=".55" style="display:none"/>${shade(CW, h)}<rect width="${CW}" height="${h}" rx="${R}" fill="${HUES[t % 12]}" stroke="#2a2016" stroke-width=".035"/><rect x=".08" y=".08" width="${CW - .16}" height="${h - .16}" rx=".11" fill="none" stroke="${c}" stroke-width=".03" stroke-dasharray=".1 .07" opacity=".55"/><g transform="translate(.15 .04)">${titled(name, c, CW - .3, y - .06, h > LOW ? .52 : .45)}</g><rect x=".6" y="${y + (h - y) / 2 - .2}" width="1.5" height=".4" rx=".2" fill="${c === '#ffffff' ? '#000' : '#fff'}" opacity=".2"/><text x="1.35" y="${y + (h - y) / 2 + .11}" font-size=".3" font-weight="700" fill="${c}">${sub}</text>`; };

ZOG.add({
  id: 'cardigan', name: 'Cardigan', kind: 'Word solitaire', unit: 'deal', redeal: true,
  goal: 'It\'s the end of the day at the library and the word cards are everywhere. File each one with its topic. Every deal can be won.',
  theme: { bg: '#4d5b3c', rise: '#5a6946', line: '#8a9c6f', text: '#fbf6e4', dim: '#e9ebd4', hot: '#ffcf5c', ink: '#2a331e' },
  art: `<rect width="120" height="90" fill="#62724c"/><path d="M0 62H120V90H0z" fill="#8a5a33"/><path d="M8 68H56V86H8zM64 68H112V86H64z" fill="#a9713f"/><path d="M26 77h12M82 77h12" stroke="#f2d08a" stroke-width="4" stroke-linecap="round"/><g font-weight="800" text-anchor="middle"><g transform="rotate(-9 30 34) translate(8 14) scale(21)">${front('SWAN')}</g><g transform="rotate(5 86 30) translate(63 10) scale(21)">${front('PIANO')}</g><g transform="translate(35 32) scale(21)">${label('Birds', 1, '5 words')}</g></g>`,
  rules: ['Colored cards are <b>topics</b>, and the rest are words. Put a topic card in an empty drawer, then file its words there.', 'A drawer empties once all its words are in, ready for the next topic.', 'Words of the same topic can be <b>stacked on each other</b>, and then they move together. Anything can go to an empty pile.', 'Once a topic card is on a stack, that stack is <b>closed</b>. Nothing more can go on it, but it can still move to a drawer in one go.', 'Tap the deck to turn a card, or <b>hold it</b> to turn one after another. You can go through it as often as you like. <b>Tap a drawer</b> to see which words are already in it.', 'On Easy and Medium, tap a card to send it to its spot. From Hard up, tap a card and then tap where it goes. You can always drag.', 'With <b>a set number of moves</b>, every card you turn or move counts. A stack counts as one move, so stacking pays off. "To spare" is how many moves you can waste before it can\'t be done. Turning the deck back over is free, and Undo gives you the move back.', 'The <b>daily deal</b> is the same for everyone. Every card you turn or move counts, and par is what a good librarian needs.', '<b>Your topics</b> deals out words that you or a teacher typed in, sorted by topic. After every deal, <b>Every drawer</b> lists what went where.', 'Every word fits only one topic in the deal, but you won\'t know them all until you\'ve seen their cards. Sneaky topics have a missing word or go by the letters: STAR and GOLD go with ___ FISH.'],
  keys: 'The arrow keys go from pile to pile. Enter picks up a card or a stack, and Enter on another spot puts it down there. Press Enter twice to send it to its spot. Space turns a card from the deck.',
  tags: ['', 'Limited'], levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head }]).concat([['daily', ZOG.daily('Daily deal', 'What counts is how few moves you need')], ['own', { name: 'Your topics', own: 'kin', info: () => { const L = ZOG.kin(); return L ? `${L.n ? L.n + ', ' : ''}${many(L.f.length, 'topic')}` : 'Type in this week\'s words, sorted by topic'; } }]])), rev: 2, own: lv => lv === 'own' ? ZOG.kinKey() : '',
  share: (p, s, good) => `${good ? '✅' : '❌'} ${many(s.m, 'move')}, and par is ${p.par}${s.tips ? `, with ${many(s.tips, 'hint')}` : ''}`,
  after: (R, { p, good }) => good ? { text: 'Every drawer', show: ['Every drawer', `<div class="drawers">${p.names.map((n, t) => `<p><i style="background:${HUES[t % 12]}"></i><b>${n}</b> ${p.cards.filter((_, c) => p.a[c] === t && !isTopic(p, c)).join(', ')}</p>`).join('')}</div>`] } : null,
  make, start, won: (p, s) => s.n === p.names.length, rate: (p, s, lv) => { if (p.par) return [s.tips > 3 ? 1 : s.m <= p.par && !s.tips ? 3 : s.m <= p.par * 1.2 ? 2 : 1, `Par is ${many(p.par, 'move')}, without a hint, for all three stars.`]; if (!p.max) return [s.tips ? s.tips < 4 ? 2 : 1 : 3, 'File them all without a hint for all three stars.']; const k = p.max - s.m, most = Math.ceil((LV[lv].slack || 4) / 2); return [k >= most ? 3 : k ? 2 : 1, `Have ${many(most, 'move')} to spare for all three stars.`]; },
  extra: (p, s) => `All ${p.names.length} topics filed${p.max ? s.m === p.max ? ' with your very last move' : `, with ${many(p.max - s.m, 'move')} to spare` : p.par ? ` in ${many(s.m, 'move')}` : ''}${s.tips ? `${p.max ? ' and' : ', with'} ${many(s.tips, 'hint')}` : ''}.`,
  status: (p, s, G) => G && G.say || (full(p, s) ? 'You\'re out of moves. Undo a few, or clear the board to start this deal over.' : p.max && spare(p, s) < 0 ? 'There aren\'t enough moves left to file every card. Undo a few and try another way.' : stuck(p, s) ? 'Nothing else fits anywhere. Undo a few moves and try another way.' : s.r.every(t => t < 0) && !s.n ? 'Put a topic card in a drawer, then file its words.' : s.n ? `${many(p.names.length - s.n, 'topic')} to go.` : 'Tap a drawer to see which words are in it.'),
  hint(p, s) {
    const left = p.max - s.m, P = p.max && spare(p, s) < 0 ? null : plan(p, s); if (!P) return { text: p.max ? left ? `There doesn't seem to be a way to finish with ${many(left, 'move')} left. Undo a few and try another way.` : 'You\'re out of moves. Undo a few and try another way.' : solve(p, s) === null ? 'This deal can\'t be won from here. Undo a few moves and try another way.' : 'There doesn\'t seem to be a way to win from here. Undo a few moves and try another way.', lost: true }; const { m, mv, deep } = P, name = t => `“${p.names[t]}”`;
    if (m.kind === 'turn') { const go = q => { let n = 0; for (let m = plan(p, q); m && m.m.kind === 'turn'; m = plan(p, q)) { n += q.k.length > 0; apply(p, q, m.mv); } return n; }, n = go(copy(s)); return { text: n > 1 ? `Turn over the next ${n} cards.` : 'Turn over the next card.', label: 'Do it', at: [DECK], act: s => { s.tips++; go(s); } }; }
    if (deep) return { text: m.kind === 'open' ? `The ${name(m.t)} card is in the deck, and it's a good one to do next.` : `There's a card for the ${name(m.t)} drawer in the deck.`, label: 'Find it', at: [DECK], act: s => { s.tips++; for (let k = 0; top(s.w) !== m.card && k < 200; k++) apply(p, s, [DECK, WASTE]); } };
    const c = top(run(p, s, mv[0])), card = isTopic(p, c) ? `the ${name(c)} card` : p.cards[c], on = m.kind === 'stack' && p.cards[top(s.c[m.to])], under = mv[0] < WASTE && s.c[mv[0]].length > run(p, s, mv[0]).length, why = under ? ' to get at the card underneath' : '';
    const text = m.kind === 'file' ? `${card[0].toUpperCase() + card.slice(1)} belongs in the ${name(m.t)} drawer.` : m.kind === 'open' ? `Give ${name(m.t)} a drawer next.` : m.kind === 'stack' ? isTopic(p, c) ? `Put ${card} on ${on}. That closes the stack, but it's worth it here.` : `${card} goes with ${on}. Stack them${why}.` : `Move ${card} to the empty pile${why}.`;
    return { text, label: m.kind === 'file' ? 'File it' : 'Do it', at: mv, act: s => { s.tips++; apply(p, s, mv); } };
  },
  room: true,
  view(G) {
    /* Two ways to lay the table. Upright: the deck, the turned cards and the count along the top, the drawers under them, and the piles below. Sideways: the drawers and the deck go to the left of the piles.
       Drawers are as tall as a card, so a topic card and its words look like they're really sitting in one. */
    const { p, el } = G, n = p.drawers, wide = G.tall > 0 && G.tall < .68, DW = wide ? 2.9 : (10 - .2 * (n - 1)) / n, X0 = wide ? DW + CW + .65 : 0, W = X0 + 10, H = wide ? ZOG.filled(G, W, 7.7, 10.2) : ZOG.filled(G, W, 10.4, 17.2, 12.3), tall = !wide && H > 13.2, CH = H > (wide ? 9.2 : 11.6) ? wide || H < 14.5 ? HIGH : HIGHER : LOW, HEAD = head(CH), SHUT = CH > LOW ? .36 : .3;
    const DH = wide ? Math.min(CH, (H - 1.6) / n - .14) : Math.min(CH, 2), HB = DH * .44, FAN = wide ? HEAD - .02 : 0, FANX = wide ? 0 : .34, WX = wide ? DW + .3 : 2 * STEP, WY = wide ? CH + .25 : 0, KX = wide ? WX : 3 * STEP, SY = wide ? 0 : CH + .3, PY = wide ? 0 : SY + DH + .32, SPREAD = Math.max(1, Math.min(1.3, (H - PY) / 8.2)), X = i => X0 + i * STEP, DX = j => wide ? 0 : j * (DW + .2), DY = j => wide ? j * (DH + .14) : SY;
    const TW = wide ? DW : WX - 2 * FANX - .2, TY = wide ? n * (DH + .14) : 0, TH = wide ? Math.min(H - TY, 2.1) : Math.min(CH, HIGH);
    const TALLY = 99, zone = (b, x, y, w, h) => ({ b, x, y, w, h }), Z = [zone(DECK, KX, 0, CW, CH), wide ? zone(WASTE, WX, WY, CW, CH + 2 * FAN) : zone(WASTE, WX - 2 * FANX, 0, CW + 2 * FANX, CH), ...range(n).map(j => zone(SHELF + j, DX(j), DY(j), DW, DH)), ...range(PILES).map(i => zone(i, X(i), PY, CW, H - PY)), zone(TALLY, 0, TY, TW, TH)];
    let held = null, sel = -1, last = '', aimed = -1;
    el.innerHTML = `<svg viewBox="0 -.05 ${W + .05} ${H + .2}" font-weight="800" text-anchor="middle"><g></g><rect rx=".2" fill="#fff3b0" fill-opacity=".12" stroke="#fff3b0" stroke-width=".07" visibility="hidden"/><g></g><g></g><g></g></svg>`; const [under, aim, over, above, cheers] = el.firstChild.children, done = p.names.map((_, t) => G.s.f[t] === p.size[t]), was = new Map(), face = new Map(), home = p.names.map(() => -1);
    const onBoard = s => new Set([...s.c.flat(), ...s.k, ...s.w]), gone = new Set(), lastIn = p.names.map(() => -1); { const B = onBoard(G.s); p.cards.forEach((_, c) => { if (!B.has(c)) { gone.add(c); if (!isTopic(p, c)) lastIn[p.a[c]] = c; } }); }
    const cards = p.cards.map((word, i) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<g>${isTopic(p, i) ? label(word, i, many(p.size[i], 'word'), CH) + LOCK(i, CH) : front(word, CW, CH)}</g><g>${back(CH)}</g>`; return g; });
    const SNAP = 'cubic-bezier(.2,.85,.25,1.12)', still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, at = (x, y, z = 1) => `translate(${x}px,${y}px)` + (z === 1 ? '' : ` translate(${CW / 2}px,0) scale(${z},1) translate(${-CW / 2}px,0)`);
    /** Puts card i at x, y, face up or down. It glides there from where it was, and turns over on the way if it changed sides. bare = shown at all. */
    const show = (i, x, y, up, bare = true, k = 0) => {
      const g = cards[i], old = was.get(i), turned = face.has(i) && face.get(i) !== up; g.style.visibility = ''; g.style.display = bare ? '' : 'none'; g.firstChild.style.display = up ? '' : 'none'; g.lastChild.style.display = up ? 'none' : ''; g.firstChild.firstChild.style.display = 'none';
      if (isTopic(p, i)) g.firstChild.lastChild.style.display = G.s.c.some(C => C.includes(i)) ? '' : 'none'; g.setAttribute('transform', `translate(${x} ${y})`); over.append(g); was.set(i, [x, y]); face.set(i, up); if (!bare || still() || !g.animate) return;
      const far = old && Math.abs(old[0] - x) + Math.abs(old[1] - y) > .01; if (turned && up) g.animate([{ transform: at(...(old || [x, y]), .05) }, { transform: at(x, y) }], { duration: far ? 300 : 220, easing: 'cubic-bezier(.3,.7,.3,1)' }); else if (far) g.animate([{ transform: at(...old) }, { transform: at(x, y) }], { duration: 260, easing: SNAP, delay: k * 22, fill: 'backwards' });
    };
    const heights = (s, i) => { const C = s.c[i], full = C.reduce((h, _, k) => h + (k === C.length - 1 ? 0 : k < s.d[i] ? SHUT : HEAD), CH), z = Math.min(SPREAD, (H - PY - CH) / Math.max(.01, full - CH)); let y = PY; return C.map((_, k) => { const at = y; y += (k < s.d[i] ? SHUT : HEAD) * z; return at; }); };
    /** Where each turned card lies: the last three fan out, to the left when upright and downwards when sideways. */
    const turned = (k, L) => { const m = Math.min(3, L), q = Math.max(0, k - (L - m)); return wide ? [WX, WY + q * FAN] : [WX - (m - 1 - q) * FANX, 0]; };
    const pieces = (s, from) => run(p, s, from), far = (z, x, y) => Math.hypot(Math.max(z.x - x, 0, x - z.x - z.w), Math.max(z.y - y, 0, y - z.y - z.h)), spot = (x, y) => { const z = Z.slice().sort((a, b) => far(a, x, y) - far(b, x, y))[0]; return far(z, x, y) < .3 ? z.b : -1; };
    /** The drawer a topic is in, or the one it was just in. */
    const where = (s, t) => { const j = s.r.indexOf(t); return j >= 0 ? j : aimed >= SHELF ? aimed - SHELF : Math.max(0, home[t]); };
    const filed = (s, t) => { const B = onBoard(s); return p.cards.map((_, c) => c).filter(c => p.a[c] === t && !isTopic(p, c) && !B.has(c)); };
    /** A drawer with a topic in it: the topic's color with its name at the top, the last word filed lying on it, and a dot for every word it takes: big and dark once it's in, small and hollow until then. */
    const drawer = (s, t, gold) => {
      const L = filed(s, t), w = L.includes(lastIn[t]) ? lastIn[t] : top(L), c = ink(t), gap = Math.min(.3, (DW - .5) / p.size[t]), py = DH - .26, word = w === undefined ? '' : p.cards[w];
      return `${shade(DW, DH)}<rect width="${DW}" height="${DH}" rx="${R}" fill="${gold ? '#ffcf5c' : HUES[t % 12]}" stroke="#2a2016" stroke-width=".035"/><g transform="translate(.15 .03)">${titled(p.names[t], gold ? '#2a331e' : c, DW - .3, HB - .02, .46)}</g>`
        + `<rect x=".1" y="${HB}" width="${DW - .2}" height="${DH - HB - .1}" rx=".12" fill="#fffaf0" stroke="#3b2c20" stroke-width=".03"/>${word ? worded(word, DW / 2, HB + (py - .14 - HB) / 2 + .04, DW - .44, .42, '#2b2018') : `<text x="${DW / 2}" y="${HB + (py - .14 - HB) / 2 + .11}" font-size=".28" font-weight="600" fill="#9a8a70">${p.size[t]} to file</text>`}`
        + range(p.size[t]).map(k => { const on = k < s.f[t], z = Math.min(.12, gap * .41); return `<circle cx="${DW / 2 + (k - (p.size[t] - 1) / 2) * gap}" cy="${py}" r="${on ? z : z * .6}" fill="${on ? DEEP[t % 12] : 'none'}"${on ? '' : ' stroke="#b5a585" stroke-width=".03"'}/>`; }).join('');
    };
    const emptyDrawer = () => `<rect width="${DW}" height="${DH}" rx="${R}" fill="#000" opacity=".2"/><rect x=".08" y=".08" width="${DW - .16}" height="${DH - .16}" rx=".12" fill="none" stroke="#e9ebd4" stroke-opacity=".5" stroke-width=".04" stroke-dasharray=".11 .08"/><g transform="translate(${DW / 2} ${DH / 2 - .2})" fill="none" stroke="#e9ebd4" stroke-opacity=".6" stroke-width=".05"><rect x="-.22" y="-.17" width=".44" height=".34" rx=".05"/><path d="M-.09 0H.09"/></g><text x="${DW / 2}" y="${DH / 2 + .32}" font-size=".27" font-weight="600" fill="#e9ebd4" fill-opacity=".7">Topic card</text>`;
    /** How many moves are left and how many of them can be wasted, or how many topics are done, with a dot for each. */
    function tally(s) {
      const left = p.max - s.m, free = p.max ? spare(p, s) : 0, x = TW / 2, w = TW, T = p.names.length, text = (t, y, z, c) => `<text x="${x}" y="${(TY + y).toFixed(3)}" font-size="${fitted(t, w - .3, z)}" fill="${c}">${t}</text>`, row = Math.min(T, T > 7 ? Math.ceil(T / 2) : T), gap = Math.min(.42, (w - .4) / row), hot = '#ffb199', k = Math.min(1, TH / HIGH), two = T > row;
      const y1 = (two ? .35 : .43) * k * HIGH, y2 = y1 + .42 * k, lines = p.max ? text(`${many(left, 'move')} left`, y1, .58 * k, free < 0 ? hot : '#fbf6e4') + text(free < 0 ? 'not enough to finish' : `${free} to spare`, y2, .36 * k, free < 1 ? hot : '#e9ebd4') : p.par ? text(many(s.m, 'move'), y1, .58 * k, '#fbf6e4') + text(`par is ${p.par}`, y2, .36 * k, '#e9ebd4') : text(`${s.n} of ${T}`, y1, .64 * k, '#fbf6e4') + text('topics filed', y2, .34 * k, '#e9ebd4');
      return `<rect x="0" y="${TY}" width="${TW}" height="${TH}" rx="${R}" fill="#000" opacity=".16"/>` + lines + p.names.map((_, q) => `<circle cx="${x + (q % row - (row - 1) / 2) * gap}" cy="${(TY + y2 + (.34 + Math.floor(q / row) * .29) * k).toFixed(3)}" r="${Math.min(.12, gap * .36, .13 * k) * (q < s.n ? 1 : .7)}" fill="${q < s.n ? '#ffcf5c' : 'none'}" stroke="#ffcf5c" stroke-width="${q < s.n ? 0 : .035}" stroke-opacity=".75"/>`).join('');
    }
    /** A topic is done: its drawer glows gold, and bits of its color fly out. */
    function cheer(t) {
      const j = where(G.s, t), g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), cx = DW / 2, cy = DH / 2, bits = range(18).map(k => { const a = k / 18 * 6.283 + Math.random() * .3, d = 1 + Math.random() * 1.4; return { a, d, c: k % 3 ? HUES[t % 12] : '#ffcf5c', r: Math.random() * 360 }; });
      g.innerHTML = `<g transform="translate(${DX(j)} ${DY(j)})"><g>${drawer({ ...G.s, f: G.s.f }, t, true)}<path d="M${DW / 2 - .24} ${HB + (DH - HB) / 2 - .05}l.17 .17 .32-.36" fill="none" stroke="#3fae5a" stroke-width=".12" stroke-linecap="round" stroke-linejoin="round"/></g>${bits.map(b => `<rect x="${cx - .07}" y="${cy - .04}" width=".14" height=".08" rx=".02" fill="${b.c}"/>`).join('')}</g>`;
      const a = ZOG.move(g.firstChild.firstChild, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .7 }, { opacity: 0 }], 1000, { delay: 200, fill: 'both' }); if (!a) return; cheers.append(g); a.onfinish = () => g.remove();
      [...g.firstChild.children].slice(1).forEach((e, k) => { const b = bits[k]; e.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: `translate(${Math.cos(b.a) * b.d}px,${Math.sin(b.a) * b.d}px) rotate(${b.r}deg)`, opacity: 0 }], { duration: 800, delay: 260, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }); });
    }
    /** Every card is filed: the topics come back as a row of tiles over the empty table, one after another. */
    let shown = null;
    function finale(s) {
      if (s.n < p.names.length) { if (shown) { shown.remove(); shown = null; } return; } if (shown) return;
      const T = p.names.length, cols = T <= 6 ? 3 : 4, gap = .2, w = (10 - gap * (cols - 1)) / cols, h = Math.min(1.15, (H - PY - 1.4) / Math.ceil(T / cols) - gap), y0 = PY + 1.2;
      shown = document.createElementNS('http://www.w3.org/2000/svg', 'g'); shown.innerHTML = `<text x="${X0 + 5}" y="${PY + .7}" font-size=".56" fill="#fbf6e4">Every card is filed!</text>` + p.names.map((name, t) => { const x = X0 + (t % cols) * (w + gap), y = y0 + Math.floor(t / cols) * (h + gap); return `<g transform="translate(${x} ${y})"><g>${shade(w, h)}<rect width="${w}" height="${h}" rx="${R}" fill="${HUES[t % 12]}" stroke="#2a2016" stroke-width=".035"/><g transform="translate(.12 .04)">${titled(name, ink(t), w - .24, h * .62, .4)}</g><text x="${w / 2}" y="${h - .17}" font-size=".26" font-weight="700" fill="${ink(t)}" opacity=".85">${many(p.size[t], 'word')}</text></g></g>`; }).join(''); cheers.append(shown);
      if (still()) return; [...shown.children].forEach((e, k) => { const q = e.tagName === 'text' ? e : e.firstChild; q.animate([{ opacity: 0, transform: k ? 'translate(0,-.6px) scale(.6)' : 'translate(0,.3px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 500 + k * 90, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'backwards' }); });
    }
    function draw() {
      const s = G.s, now = JSON.stringify(s); held = null; aim.setAttribute('visibility', 'hidden'); if (now !== last || G.hint) { last = now; sel = -1; G.say = ''; } above.innerHTML = s.k.length ? `<rect x="${KX + CW / 2 - .44}" y="${CH / 2 - .29}" width=".88" height=".58" rx=".29" fill="#2a1016" opacity=".9"/><text x="${KX + CW / 2}" y="${CH / 2 + .14}" font-size=".4" fill="#fff3d0">${s.k.length}</text>` : '';
      s.r.forEach((t, j) => { if (t >= 0) home[t] = j; }); const B = onBoard(s), landed = new Set();
      p.cards.forEach((_, c) => { if (B.has(c)) gone.delete(c); else if (!gone.has(c)) { gone.add(c); landed.add(c); if (!isTopic(p, c)) lastIn[p.a[c]] = c; } });
      p.names.forEach((_, t) => { const full = s.f[t] === p.size[t]; if (full && !done[t]) cheer(t); done[t] = full; });
      under.innerHTML = tally(s)
        + [[WX, WY], [KX, 0]].map(([x, y], k) => `<rect x="${x}" y="${y}" width="${CW}" height="${CH}" rx="${R}" fill="#000" fill-opacity=".14" stroke="#e9ebd4" stroke-opacity=".35" stroke-width=".04" stroke-dasharray="${k ? '' : '.12 .09'}"/>`).join('') + (s.k.length ? '' : s.w.length ? `<path transform="translate(${KX + CW / 2} ${CH / 2}) scale(1.3)" d="M.34-.1A.36.36 0 1 0 .3.2M.4-.36V-.06H.1" fill="none" stroke="#dbe2c6" stroke-width=".09" stroke-linecap="round" stroke-linejoin="round"/>` : '')
        + s.r.map((t, j) => `<g transform="translate(${DX(j)} ${DY(j)})">${t < 0 ? emptyDrawer() : drawer(s, t)}</g>`).join('')
        + range(s.n < p.names.length ? PILES : 0).map(i => `<rect x="${X(i)}" y="${PY}" width="${CW}" height="${CH}" rx="${R}" fill="#000" fill-opacity=".12" stroke="#e9ebd4" stroke-opacity=".35" stroke-width=".04" stroke-dasharray=".12 .09"/>`).join('');
      const lit = (L, col = '#ffcf5c') => { const [x, y] = was.get(L[0]); above.innerHTML += `<rect x="${x - .04}" y="${y - .04}" width="${CW + .08}" height="${was.get(top(L))[1] - y + CH + .08}" rx="${R + .03}" fill="none" stroke="${col}" stroke-width=".12"/>`; };
      const seen = new Set(), put = (...a) => { seen.add(a[0]); show(...a); };
      s.k.forEach((c, k) => { const d = Math.min(2, s.k.length - 1 - k); put(c, KX + d * .05, d * .05, false, k > s.k.length - 4); }); s.w.forEach((c, k) => put(c, ...turned(k, s.w.length), true, k > s.w.length - 5)); s.c.forEach((C, i) => { const Y = heights(s, i); let m = -1; C.forEach((c, k) => { const o = was.get(c); if (m < 0 && o && Math.abs(o[0] - X(i)) + Math.abs(o[1] - Y[k]) > .3) m = k; put(c, X(i), Y[k], k >= s.d[i], true, m < 0 ? 0 : Math.min(6, k - m)); }); });
      const up = cardKeys.held; if (up) lit(pieces(s, up.a), '#7fd0ff'); else if (sel >= 0) lit(pieces(s, sel));
      /* A hint shows the card to move and, with a soft pulse, where it goes. */
      const tip = G.hint && G.hint.at, ring = (x, y, w, h) => `<rect class="tip" x="${x - .07}" y="${y - .07}" width="${w + .14}" height="${h + .14}" rx="${R + .04}" fill="#ffcf5c" fill-opacity=".14" stroke="#ffcf5c" stroke-width=".1" stroke-dasharray=".22 .12"/>`;
      if (tip && !up && sel < 0) { const [a, b] = tip; if (a === DECK) above.innerHTML += ring(KX, 0, CW, CH); else if (pieces(s, a).length) lit(pieces(s, a)); if (b >= SHELF) above.innerHTML += ring(DX(b - SHELF), DY(b - SHELF), DW, DH); else if (b < PILES) { const Y = heights(s, b); above.innerHTML += ring(X(b), s.c[b].length ? top(Y) : PY, CW, CH); }
        if (!still()) for (const e of above.querySelectorAll('.tip')) e.animate([{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 1400, iterations: Infinity }); }
      finale(s);
      /* Cards that went into a drawer fly there, shrinking to fit, and the drawer gives a little bounce as they land. */
      const bump = new Set();
      cards.forEach((g, c) => {
        if (seen.has(c) || g.style.visibility === 'hidden') return; const old = was.get(c), t = p.a[c], j = where(s, t), z = Math.min(1, (DW - .2) / CW), to = isTopic(p, c) ? [DX(j) + (DW - CW * z) / 2, DY(j)] : [DX(j) + (DW - CW * z) / 2, DY(j) + HB - .04]; was.set(c, to); face.delete(c);
        g.setAttribute('transform', `translate(${to[0]} ${to[1]}) scale(${z})`); cheers.before(g); bump.add(j);
        const a = old && landed.has(c) && !still() && g.animate && g.animate([{ transform: `translate(${old[0]}px,${old[1]}px)`, opacity: 1 }, { transform: `translate(${to[0]}px,${to[1] - .25}px) scale(${z})`, opacity: 1, offset: .75 }, { transform: `translate(${to[0]}px,${to[1]}px) scale(${z})`, opacity: 0 }], { duration: 330, easing: 'cubic-bezier(.3,.6,.3,1)' });
        if (a) a.onfinish = () => { if (!onBoard(G.s).has(c)) g.style.visibility = 'hidden'; }; else g.style.visibility = 'hidden';
      });
      if (!still()) for (const j of bump) { const d = under.children[[...under.children].findIndex(e => e.getAttribute('transform') === `translate(${DX(j)} ${DY(j)})`)]; if (d && d.animate) d.animate([{ transform: `translate(${DX(j)}px,${DY(j)}px)` }, { transform: `translate(${DX(j) + DW * .02}px,${DY(j) + DH * .02}px) scale(.96)`, offset: .45 }, { transform: `translate(${DX(j)}px,${DY(j)}px)` }], { duration: 220, delay: 230, easing: 'ease-out' }); }
      aimed = -1;
    }
    const go = (a, b) => { aimed = b; G.commit(s => { apply(p, s, [a, b]); }); }, wiggle = L => L.forEach(c => { const [x, y] = was.get(c); ZOG.move(cards[c], [0, .12, -.12, .06, 0].map(q => ({ transform: `translate(${x + q}px,${y}px)` })), 240); });
    const say = (text, from = -1) => { G.hint = null; G.draw(); sel = from; G.say = text; G.draw(); }, called = c => isTopic(p, c) ? `The “${p.names[c]}” card` : p.cards[c], OUT = 'You\'re out of moves. Undo a few, or clear the board to start this deal over.';
    /** Says why a card can't go somewhere, without giving away where it does go. */
    const no = (from, to) => { const s = G.s, R = pieces(s, from), c = top(R); say(full(p, s) ? OUT : to >= SHELF && s.r[to - SHELF] < 0 ? 'An empty drawer needs a topic card first.' : to < WASTE && s.c[to].length && isTopic(p, top(s.c[to])) ? 'That stack is closed, because there\'s a topic card on it.' : to < WASTE && !s.c[to].length ? `${called(c)} already has a pile to itself.` : `${called(c)} doesn't go there.`); wiggle(R); };
    const and = L => L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${top(L)}` : L[0];
    /** What's in a drawer, and what the count at the top means. */
    const inside = (s, t) => { if (t < 0) return 'An empty drawer. Put a topic card in it, then file its words.'; const L = filed(s, t).map(c => p.cards[c]); return `${p.names[t]}: ${L.length ? `${and(L)} ${L.length > 1 ? 'are' : 'is'} in` : 'nothing is in yet'}, ${p.size[t] - L.length} to go.`; };
    const tell = s => { const L = p.names.filter((_, t) => s.f[t] === p.size[t]), free = p.max && spare(p, s); return `${p.max ? free < 0 ? 'There aren\'t enough moves left to file every card. Undo a few. ' : `Filing every card takes at least ${many(p.max - s.m - free, 'more move')}, so you can waste ${free || 'none'}. ` : ''}${L.length ? `Finished: ${and(L)}.` : 'No topics are finished yet.'}`; };
    /** The spots a dragged card covers, the most covered first. */
    const covers = (x, y) => Z.filter(z => z.b !== DECK && z.b !== TALLY).map(z => [Math.max(0, Math.min(x + CW, z.x + z.w) - Math.max(x, z.x)) * Math.max(0, Math.min(y + CH, z.y + z.h) - Math.max(y, z.y)), z]).filter(q => q[0] > .8).sort((a, b) => b[0] - a[0]).map(q => q[1]);
    const turnCard = () => { const s = G.s; if (full(p, s)) return say(OUT); if (legal(p, s, [DECK, WASTE])) go(DECK, WASTE); };
    /* Holding the deck turns one card after another, until you let go or it's all turned over. With a set number of moves every card counts, so not there. */
    let flick = 0, flicked = false; const rest = () => { clearTimeout(flick); flick = 0; };
    if (!p.max) el.firstElementChild.onpointerdown = e => {
      rest(); flicked = false; const M = el.firstElementChild.getScreenCTM(); if (!M) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(M.inverse()); if (spot(q.x, q.y) !== DECK) return;
      const more = () => { if (G.won || !el.isConnected || !G.s.k.length || document.hidden) return rest(); flicked = true; turnCard(); flick = setTimeout(more, 150); }; flick = setTimeout(more, 380); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, rest, { once: true });
    };
    /** Sends a card to the best spot, or says why there isn't one. pick = only pointing at it, so the next tap says where it goes. */
    const send = (from, keyed) => {
      const s = G.s, R = pieces(s, from); if (!R.length) return; if (full(p, s)) { say(OUT); return wiggle(R); }
      const c = top(R), t = p.a[c], topic = isTopic(p, c), j = s.r.indexOf(topic && !s.r.includes(t) ? -1 : t), to = p.pick && !topic ? -1 : j >= 0 ? SHELF + j : topic ? -1 : range(PILES).findIndex(i => i !== from && takes(p, s, i, t));
      if (to >= 0) return go(from, to); if (topic) return say(`No drawer is empty. ${called(c)} can go on its own words, but that closes the stack.`, keyed ? -1 : from); if (p.pick) return say(keyed ? `Where does ${called(c)} go? Pick it up and go there yourself on this level.` : `Where does ${called(c)} go? Tap the spot.`, keyed ? -1 : from);
      if (s.c.some(C => !C.length) && (from === WASTE || s.c[from].length > R.length)) return say(`${called(c)} has no spot yet. You can ${keyed ? 'move it to' : 'tap'} an empty pile${keyed ? '' : ' for it'}.`, keyed ? -1 : from); say(`${called(c)} has nowhere to go yet.`); wiggle(R);
    };
    const heard = (s, i) => { const C = s.c[i]; return C.length ? `Pile ${i + 1}: ${and(C.slice(s.d[i]).reverse().map(called))}${s.d[i] ? `, and ${s.d[i]} face down` : ''}` : `Pile ${i + 1} is empty`; };
    const cardKeys = ZOG.piles(G, { cols: PILES,
      piles: () => { const s = G.s, holding = cardKeys.held; return [
        { id: DECK, max: 0, box: () => [KX, 0, CW, CH], say: `The deck, ${many(s.k.length, 'card')} left`, go: turnCard }, { id: WASTE, max: s.w.length ? 1 : 0, box: () => [...(s.w.length ? turned(s.w.length - 1, s.w.length) : [WX, WY]), CW, CH], say: s.w.length ? `Turned over: ${called(top(s.w))}` : 'No card is turned over' },
        ...s.r.map((t, j) => ({ id: SHELF + j, max: 0, box: () => [DX(j), DY(j), DW, DH], say: `Drawer ${j + 1}: ${t < 0 ? 'empty' : `${p.names[t]}, ${s.f[t]} of ${p.size[t]} in`}`, ...(holding ? {} : { go: () => say(inside(s, t)) }) })),
        ...range(PILES).map(i => { const R = pieces(s, i), Y = heights(s, i), y = R.length ? Y[Y.length - R.length] : PY; return { id: i, max: R.length ? 1 : 0, first: i === 0, box: () => [X(i), y, CW, R.length ? top(Y) - y + CH : CH], say: heard(s, i) }; })]; },
      put: (a, b) => { if (b === WASTE) return say('Cards can\'t go back on the deck.'); if (legal(p, G.s, [a, b])) go(a, b); else no(a, b); }, best: a => send(a, true), name: a => and(pieces(G.s, a).map(called))
    });
    /** A card you pick up rises a little, with a glow under it. */
    const lift = (L, on) => L.forEach(c => { cards[c].firstChild.firstChild.style.display = on ? '' : 'none'; });
    return {
      w: W + .05, h: H + .2, draw, spots: () => cardKeys.spots(), key(k) { if (cardKeys.key(k)) return true; if (k !== ' ') return false; turnCard(); return true; },
      tap(x, y) {
        if (flicked) { flicked = false; return; } const s = G.s, from = spot(x, y), old = sel; if (from < 0 || from === old) return say(''); if (from === TALLY) return say(tell(s)); if (from === DECK) return full(p, s) ? say(OUT) : legal(p, s, [DECK, WASTE]) ? go(DECK, WASTE) : undefined;
        if (old >= 0 && from !== WASTE) return legal(p, s, [old, from]) ? go(old, from) : no(old, from); if (from >= SHELF) return say(inside(s, s.r[from - SHELF])); send(from);
      },
      drag(x, y, x0, y0, first) {
        if (first) { if (sel >= 0) say(''); const from = spot(x0, y0), L = from >= 0 && from <= WASTE ? pieces(G.s, from) : []; held = L.length && (from === WASTE || y0 >= was.get(L[0])[1] - .1) ? { from, L, at: L.map(c => was.get(c)) } : null; if (held) { L.forEach(c => over.append(cards[c])); lift(L, true); } }
        if (held) {
          held.L.forEach((c, k) => { const q = [held.at[k][0] + x - x0, held.at[k][1] + y - y0 - .12]; was.set(c, q); cards[c].setAttribute('transform', `translate(${q[0]} ${q[1]})`); }); const z = covers(...was.get(held.L[0]))[0], on = z && z.b !== held.from && z.b !== WASTE;
          if (on) { const C = z.b < PILES && G.s.c[z.b], Y = C && C.length ? top(heights(G.s, z.b)) : z.y, h = z.b < PILES ? CH : z.h; for (const [k, v] of Object.entries({ x: z.x - .07, y: Y - .07, width: z.w + .14, height: h + .14 })) aim.setAttribute(k, v); } aim.setAttribute('visibility', on ? 'visible' : 'hidden');
        } return true;
      },
      drop(x, y) {
        const h = held; held = null; if (!h) return; lift(h.L, false); const L = covers(...was.get(h.L[0])).map(z => z.b), at = spot(x, y); if (at >= 0 && at !== DECK && at !== TALLY && !L.includes(at)) L.push(at);
        const b = L.find(b => b !== h.from && b !== WASTE && legal(p, G.s, [h.from, b])); if (b !== undefined) go(h.from, b); else if (L.length && L[0] !== h.from && L[0] !== WASTE) no(h.from, L[0]); else draw();
      }
    };
  }
});
ZOG.get('cardigan').parts = { solve, odds, legal, apply, run, easy, choices, choose, looks, lite, start, plan, playOn, shortest, copy, LV, topics, spare, careful };
}
