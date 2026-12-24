/* Cardigan: a librarian's solitaire. File word cards into drawers by topic. A solver plays every deal first, so each one can be won. */
{
const { int, shuffle, range, fitted, HUES } = ZOG;
/* topics = how many to file, words = how many each has, cols = cards dealt to each pile, luck = how often someone playing at random gets it, which is how the levels are told apart. */
const LV = {
  easy: { topics: 6, words: [4, 5], cols: [3, 4, 4, 5], drawers: 4, luck: [.5, 1], info: '6 topics, 4 drawers' }, medium: { topics: 8, words: [4, 6], cols: [4, 5, 6, 7], drawers: 4, luck: [.3, .8], info: '8 topics, 4 drawers' },
  hard: { topics: 8, words: [4, 6], cols: [5, 6, 7, 8], drawers: 3, luck: [.08, .4], info: '8 topics, 3 drawers' }, expert: { topics: 10, words: [4, 7], cols: [7, 8, 9, 10], drawers: 3, luck: [0, .06], info: '10 topics, 3 drawers, deep piles' }
};
const PILES = 4, WASTE = 4, DECK = 5, SHELF = 6;
/* Cards: 0 to T-1 are the topic cards, and the rest are words. p.a says which topic each card belongs to.
   State: c = piles, d = how many face down in each, k = deck, w = turned cards, r = the topic in each drawer or -1, f = words filed for each topic, n = topics finished.
   Moves are [from, to]: 0-3 piles, 4 turned cards, 5 deck, 6 and up drawers. */
const top = a => a[a.length - 1];
const start = p => { const D = p.deck.slice(), c = p.cols.map(n => D.splice(0, n)); return { c, d: c.map(q => q.length - 1), k: D, w: [], r: Array(p.drawers).fill(-1), f: p.names.map(() => 0), n: 0, tips: 0 }; };
/** The cards that move together: everything of one topic at the end of a pile, or the last turned card. */
function run(p, s, from) { if (from === WASTE) return s.w.slice(-1); const C = s.c[from], q = []; for (let i = C.length - 1; i >= s.d[from] && p.a[C[i]] === p.a[top(C)]; i--) q.unshift(C[i]); return q; }
const isTopic = (p, c) => c < p.names.length;
function legal(p, s, [a, b]) {
  if (a === DECK) return s.k.length > 0 || s.w.length > 0; if (b === a || b === WASTE || b === DECK) return false; const R = run(p, s, a); if (!R.length) return false; const t = p.a[R[0]];
  if (b >= SHELF) { const r = s.r[b - SHELF]; return r === t || r === -1 && R.some(c => isTopic(p, c)); } return s.c[b].length ? p.a[top(s.c[b])] === t : a === WASTE || R.length < s.c[a].length;
}
function apply(p, s, [a, b]) {
  if (a === DECK) { if (s.k.length) s.w.push(s.k.pop()); else { s.k = s.w.reverse(); s.w = []; } return s; }
  const R = run(p, s, a), t = p.a[R[0]]; if (a === WASTE) s.w.pop(); else { s.c[a].splice(-R.length); if (s.c[a].length && s.d[a] === s.c[a].length) s.d[a]--; }
  if (b < WASTE) { if (!s.c[b].length) s.d[b] = 0; s.c[b].push(...R); } else { s.r[b - SHELF] = t; s.f[t] += R.filter(c => !isTopic(p, c)).length; if (s.f[t] === p.size[t]) { s.r[b - SHELF] = -1; s.n++; } } return s;
}
/* The solver. You can go through the deck as often as you like, so every card in it is always within reach, and only two kinds of move take any thought:
   which topic gets a free drawer, and which cards go to an empty pile. Filing a word that has a drawer, or stacking cards of one topic, never hurts. */
const lite = (p, s) => ({ c: s.c.map(q => q.slice()), d: s.d.slice(), k: new Set([...s.w.slice().reverse(), ...s.k.slice().reverse()]), r: new Set(s.r.filter(t => t >= 0)), f: s.f.slice(), n: s.n });
const twin = q => ({ c: q.c.map(C => C.slice()), d: q.d.slice(), k: new Set(q.k), r: new Set(q.r), f: q.f.slice(), n: q.n });
const tail = (p, q, i) => { const C = q.c[i], t = p.a[top(C)]; let n = 1; while (C.length - 1 - n >= q.d[i] && p.a[C[C.length - 1 - n]] === t) n++; return n; }, hasTopic = (p, q, i) => q.c[i].slice(-tail(p, q, i)).some(c => isTopic(p, c));
const lift = (p, q, i) => { const R = q.c[i].splice(-tail(p, q, i)); if (q.c[i].length && q.d[i] === q.c[i].length) q.d[i]--; return R; };
const file = (p, q, R, t) => { q.f[t] += R.filter(c => !isTopic(p, c)).length; if (q.f[t] === p.size[t]) { q.r.delete(t); q.n++; } };
/** Does one harmless move and says which, or returns null when there's a choice to make. */
function easy(p, q) {
  for (let i = 0; i < PILES; i++) if (q.c[i].length && q.r.has(p.a[top(q.c[i])])) { const t = p.a[top(q.c[i])]; file(p, q, lift(p, q, i), t); return { kind: 'file', from: i, t }; }
  for (const c of q.k) if (q.r.has(p.a[c])) { q.k.delete(c); file(p, q, [c], p.a[c]); return { kind: 'file', card: c, t: p.a[c] }; }
  for (let i = 0; i < PILES; i++) for (let j = 0; j < PILES; j++) if (i !== j && q.c[i].length && q.c[j].length && p.a[top(q.c[i])] === p.a[top(q.c[j])] && (q.c[i].length > tail(p, q, i) || q.c[j].length === tail(p, q, j) && i > j)) { q.c[j].push(...lift(p, q, i)); return { kind: 'stack', from: i, to: j }; }
  return null;
}
function choices(p, q) {
  const L = []; if (q.r.size < p.drawers) { for (const c of q.k) if (isTopic(p, c)) L.push({ kind: 'open', card: c, t: c }); for (let i = 0; i < PILES; i++) if (q.c[i].length && hasTopic(p, q, i)) L.push({ kind: 'open', from: i, t: p.a[top(q.c[i])] }); }
  if (q.c.some(C => !C.length)) for (let i = 0; i < PILES; i++) if (q.c[i].length > tail(p, q, i)) L.push({ kind: 'move', from: i }); return L;
}
function choose(p, q, m) {
  if (m.kind === 'move') { const e = q.c.findIndex(C => !C.length); q.c[e] = lift(p, q, m.from); q.d[e] = 0; return q; }
  q.r.add(m.t); if (m.card !== undefined) q.k.delete(m.card); file(p, q, m.card !== undefined ? [m.card] : lift(p, q, m.from), m.t); return q;
}
/** The first choice on the way to a win from here, 'none' if only harmless moves are left, or null if it can't be won. */
function solve(p, s, limit = 4000) {
  const seen = new Set(); let left = limit;
  const go = q => {
    while (easy(p, q)); if (q.n === p.names.length) return 'none'; const key = q.c.map((C, i) => q.d[i] + ':' + C.join()).sort().join('|') + '/' + [...q.r].sort(); if (seen.has(key) || --left < 0) return null; seen.add(key);
    const L = choices(p, q); for (const m of L) m.v = m.kind === 'move' ? 1 + q.c[m.from].length * .1 : range(PILES).reduce((n, i) => n + (q.c[i].length && p.a[top(q.c[i])] === m.t ? 3 : 0), 0) + [...q.k].filter(c => p.a[c] === m.t).length; L.sort((a, b) => b.v - a.v);
    for (const m of L) if (go(choose(p, twin(q), m))) return m; return null;
  }; return go(lite(p, s));
}
/** How often someone wins who files whatever they can and otherwise picks at random. */
function luck(p, r, times) { let n = 0; for (let i = 0; i < times; i++) { const q = lite(p, start(p)); for (let k = 0; k < 200; k++) { while (easy(p, q)); if (q.n === p.names.length) { n++; break; } const L = choices(p, q); if (!L.length) break; choose(p, q, L[int(r, L.length)]); } } return n / times; }
function make(r, level) {
  const V = LV[level], { list, near } = ZOG.topics, T = [], names = [], size = [], cards = [], a = []; let tries = 0;
  while (T.length < V.topics) { if (++tries > 400) return null; const i = int(r, list.length); if (!list[i].trick && !T.includes(i) && list[i].words.filter(w => w.length < 10).length >= V.words[1]) T.push(i); if (T.some((t, j) => j < T.length - 1 && [...list[t].has].filter(w => list[T[T.length - 1]].has.has(w)).length > 3)) T.pop(); } // no two topics that are nearly the same
  T.forEach((t, j) => { names.push(list[t].name); cards.push(list[t].name); a.push(j); });
  for (const [j, t] of T.entries()) { const n = V.words[0] + int(r, V.words[1] - V.words[0] + 1), W = shuffle(r, list[t].words.filter(w => w.length < 10 && !T.some(u => u !== t && list[u].has.has(w)))).slice(0, n); if (W.length < V.words[0]) return null; size.push(W.length); W.forEach(w => { cards.push(w); a.push(j); }); }
  const p = { names, size, cards, a, cols: V.cols, drawers: V.drawers, deck: shuffle(r, range(cards.length)) }; if (!solve(p, start(p))) return null; const l = luck(p, r, 40); return l >= V.luck[0] && l <= V.luck[1] ? p : null;
}
/** What to do next: { m, mv } with mv the real move, or null if it can't be won from here. */
function plan(p, s) {
  const q = lite(p, s), m = easy(p, q) || solve(p, s); if (!m || m === 'none') return null; const deep = m.card !== undefined && top(s.w) !== m.card, j = s.r.indexOf(m.t);
  return { m, deep, mv: [m.card !== undefined ? WASTE : m.from, m.kind === 'stack' ? m.to : m.kind === 'move' ? s.c.findIndex(C => !C.length) : SHELF + (j < 0 ? s.r.indexOf(-1) : j)] };
}
const stuck = (p, s) => { const q = lite(p, s); return !easy(p, q) && !choices(p, q).length; };

const CW = 2.34, CH = 1.4, STEP = (10 - CW) / 3, DARK = [2, 5, 6, 7, 9, 11], ink = t => DARK.includes(t % 12) ? '#24182e' : '#ffffff';
const BACK = `<rect width="${CW}" height="${CH}" rx=".13" fill="#8c3344" stroke="#3b1820" stroke-width=".04"/><path d="${range(3).map(k => `M${.39 + k * .78} .14L${.7 + k * .78} .7 ${.39 + k * .78} 1.26 ${.08 + k * .78} .7z`).join('')}" fill="#d99a3a"/><path d="${range(3).map(k => `M${.06 + k * .78} .1L${.72 + k * .78} 1.3M${.72 + k * .78} .1L${.06 + k * .78} 1.3`).join('')}" stroke="#f6e6c8" stroke-width=".035" stroke-dasharray=".08 .06"/>`;
const front = (word, x = CW) => `<rect width="${x}" height="${CH}" rx=".13" fill="#fffaf0" stroke="#4a3a2a" stroke-width=".04"/><path d="M.02 .76H${x - .02}" stroke="#e0705f" stroke-width=".04"/><path d="M.02 .97H${x - .02}M.02 1.17H${x - .02}" stroke="#a9c4dc" stroke-width=".03"/><text x="${x / 2}" y=".56" font-size="${fitted(word, x - .24, .47)}" fill="#33261a">${word}</text>`;
const label = (name, t, sub) => `<rect width="${CW}" height="${CH}" rx=".13" fill="${HUES[t % 12]}" stroke="#4a3a2a" stroke-width=".04"/><text x="${CW / 2}" y=".54" font-size="${fitted(name, CW - .24, .44)}" fill="${ink(t)}">${name}</text><path d="M.16 .76H${CW - .16}" stroke="${ink(t)}" stroke-width=".04" opacity=".5"/><text x="${CW / 2}" y="1.14" font-size=".34" font-weight="600" fill="${ink(t)}">${sub}</text>`;

ZOG.add({
  id: 'cardigan', name: 'Cardigan', kind: 'Word solitaire', trying: true, unit: 'deal',
  goal: 'It\'s the end of the day at the library and the word cards are everywhere. File each one with its topic. Every deal can be won.',
  theme: { bg: '#4d5b3c', rise: '#62724c', line: '#8a9c6f', text: '#fbf6e4', dim: '#dbe2c6', hot: '#ffcf5c', ink: '#2a331e' },
  art: `<rect width="120" height="90" fill="#62724c"/><path d="M0 62H120V90H0z" fill="#8a5a33"/><path d="M8 68H56V86H8zM64 68H112V86H64z" fill="#a9713f"/><path d="M26 77h12M82 77h12" stroke="#f2d08a" stroke-width="4" stroke-linecap="round"/><g font-weight="800" text-anchor="middle"><g transform="rotate(-9 30 34) translate(8 14) scale(21)">${front('SWAN')}</g><g transform="rotate(5 86 30) translate(63 10) scale(21)">${front('PIANO')}</g><g transform="translate(35 32) scale(21)">${label('Birds', 1, '5 words')}</g></g>`,
  rules: ['Colored cards are <b>topics</b>, and the rest are words. Put a topic card in an empty drawer, then file its words there.', 'A drawer empties once all its words are in, ready for the next topic.', 'Words of the same topic can be <b>stacked on each other</b>, and then they move together. Anything can go to an empty pile.', 'Tap the deck to turn a card. You can go through it as often as you like.', 'Tap a card to send it to the best spot, or drag it yourself.', 'Every word fits only one topic in the deal, but you won\'t know them all until you\'ve seen their cards.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.info }])),
  make, start, won: (p, s) => s.n === p.names.length, extra: (p, s) => `All ${p.names.length} topics filed${s.tips ? `, with ${ZOG.many(s.tips, 'hint')}` : ''}.`,
  status: (p, s) => stuck(p, s) ? 'Nothing else fits anywhere. Undo a few moves and try another way.' : s.r.every(t => t < 0) && !s.n ? 'Put a topic card in a drawer, then file its words.' : `${s.n} of ${p.names.length} topics filed.`,
  hint(p, s) {
    const P = plan(p, s); if (!P) return { text: 'This deal can\'t be won from here. Undo a few moves and try another way.', label: '' }; const { m, mv, deep } = P, name = t => `“${p.names[t]}”`;
    if (deep) return { text: m.kind === 'open' ? `The ${name(m.t)} card is in the deck, and it's a good one to do next.` : `There's a card for the ${name(m.t)} drawer in the deck.`, label: 'Find it', act: s => { s.tips++; for (let k = 0; top(s.w) !== m.card && k < 200; k++) apply(p, s, [DECK, WASTE]); } };
    const card = p.cards[top(run(p, s, mv[0]))], text = m.kind === 'file' ? `${card} belongs in the ${name(m.t)} drawer.` : m.kind === 'open' ? `Give ${name(m.t)} a drawer next.` : m.kind === 'stack' ? `${card} goes with ${p.cards[top(s.c[m.to])]}. Stack them to get at the cards underneath.` : `Move ${card} to the empty pile to get at the card underneath.`;
    return { text, label: m.kind === 'file' ? 'File it' : 'Do it', act: s => { s.tips++; apply(p, s, mv); } };
  },
  view(G) {
    const { p, el } = G, W = 10, SY = 1.68, PY = 3.38, H = 12.3, n = p.drawers, DW = (W - .2 * (n - 1)) / n, DX = j => j * (DW + .2), X = i => i * STEP; let held = null;
    el.innerHTML = `<svg viewBox="0 -.05 ${W} ${H + .1}" font-weight="800" text-anchor="middle"><g></g><g></g></svg>`; const [under, over] = el.firstChild.children, was = new Map(), home = p.names.map(() => 0);
    const cards = p.cards.map((word, i) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<g>${isTopic(p, i) ? label(word, i, ZOG.many(p.size[i], 'word')) : front(word)}</g><g>${BACK}</g>`; return g; });
    const show = (i, x, y, up, quick) => { const g = cards[i], old = was.get(i); g.style.visibility = ''; g.firstChild.style.display = up ? '' : 'none'; g.lastChild.style.display = up ? 'none' : ''; g.setAttribute('transform', `translate(${x} ${y})`); over.append(g); was.set(i, [x, y]); if (old && !quick && Math.abs(old[0] - x) + Math.abs(old[1] - y) > .01) ZOG.move(g, [{ transform: `translate(${old[0]}px,${old[1]}px)` }, { transform: `translate(${x}px,${y}px)` }], 170); };
    const heights = (s, i) => { const C = s.c[i], full = C.reduce((h, _, k) => h + (k === C.length - 1 ? 0 : k < s.d[i] ? .3 : .76), CH), z = Math.min(1, (H - PY - CH) / Math.max(.01, full - CH)); let y = PY; return C.map((_, k) => { const at = y; y += (k < s.d[i] ? .3 : .76) * z; return at; }); };
    const pieces = (s, from) => run(p, s, from), spot = (x, y) => y < SY - .1 ? x > X(3) - .1 ? DECK : x > X(2) - .1 ? WASTE : -1 : y < PY - .1 ? SHELF + Math.max(0, Math.min(n - 1, Math.floor(x / (DW + .2)))) : Math.max(0, Math.min(PILES - 1, Math.floor(x / STEP)));
    function draw() {
      const s = G.s; held = null; s.r.forEach((t, j) => { if (t >= 0) home[t] = j; });
      under.innerHTML = `<text x="${X(1)}" y=".56" font-size=".5" fill="#fbf6e4">${s.n} of ${p.names.length} topics</text>${p.names.map((_, k) => `<circle cx="${X(1) + (k - (p.names.length - 1) / 2) * .42}" cy="1.02" r=".14" fill="${k < s.n ? '#ffcf5c' : 'none'}" stroke="#ffcf5c" stroke-width=".05"/>`).join('')}`
        + [X(2), X(3)].map((x, k) => `<rect x="${x}" width="${CW}" height="${CH}" rx=".13" fill="none" stroke="#8a9c6f" stroke-width=".05" stroke-dasharray="${k ? '' : '.14 .1'}"/>`).join('') + (s.k.length ? '' : s.w.length ? `<path transform="translate(${X(3) + CW / 2} ${CH / 2})" d="M.34-.1A.36.36 0 1 0 .3.2M.4-.36V-.06H.1" fill="none" stroke="#dbe2c6" stroke-width=".1" stroke-linecap="round" stroke-linejoin="round"/>` : '')
        + s.r.map((t, j) => `<g transform="translate(${DX(j)} ${SY})"><rect width="${DW}" height="1.42" rx=".12" fill="#7d4f2b"/><rect x=".08" y=".08" width="${DW - .16}" height="1.26" rx=".08" fill="${t < 0 ? '#5a371c' : '#b27a47'}"/>${t < 0 ? `<text x="${DW / 2}" y=".84" font-size=".36" font-weight="600" fill="#d8b78f">Empty drawer</text>` : `<rect x=".18" y=".18" width="${DW - .36}" height=".62" rx=".07" fill="${HUES[t % 12]}"/><text x="${DW / 2}" y=".63" font-size="${fitted(p.names[t], DW - .56, .42)}" fill="${ink(t)}">${p.names[t]}</text>${range(p.size[t]).map(k => `<circle cx="${DW / 2 + (k - (p.size[t] - 1) / 2) * .3}" cy="1.07" r=".105" fill="${k < s.f[t] ? '#fff3d0' : '#7d4f2b'}"/>`).join('')}`}</g>`).join('')
        + range(PILES).map(i => `<rect x="${X(i)}" y="${PY}" width="${CW}" height="${CH}" rx=".13" fill="none" stroke="#8a9c6f" stroke-width=".05" stroke-dasharray=".14 .1"/>`).join('');
      const seen = new Set(), put = (...a) => { seen.add(a[0]); show(...a); };
      s.k.forEach(c => put(c, X(3), 0, false)); s.w.forEach(c => put(c, X(2), 0, true)); s.c.forEach((C, i) => { const Y = heights(s, i); C.forEach((c, k) => put(c, X(i), Y[k], k >= s.d[i])); });
      cards.forEach((g, c) => { if (seen.has(c) || g.style.visibility === 'hidden') return; const old = was.get(c), j = home[p.a[c]], to = [DX(j) + (DW - CW) / 2, SY]; was.set(c, to); g.setAttribute('transform', `translate(${to[0]} ${to[1]})`); const a = old && ZOG.move(g, [{ transform: `translate(${old[0]}px,${old[1]}px)`, opacity: 1 }, { transform: `translate(${to[0]}px,${to[1]}px)`, opacity: .3 }], 200); if (a) a.onfinish = () => { if (!G.s.c.some(C => C.includes(c)) && !G.s.w.includes(c) && !G.s.k.includes(c)) g.style.visibility = 'hidden'; }; else g.style.visibility = 'hidden'; });
    }
    const go = (a, b) => G.commit(s => { apply(p, s, [a, b]); }), wiggle = L => L.forEach(c => { const [x, y] = was.get(c); ZOG.move(cards[c], [0, .12, -.12, 0].map(q => ({ transform: `translate(${x + q}px,${y}px)` })), 180); });
    return {
      w: W, h: H + .1, draw,
      tap(x, y) {
        const s = G.s, from = spot(x, y); if (from === DECK) { if (legal(p, s, [DECK, WASTE])) go(DECK, WASTE); return; } if (from < 0 || from >= SHELF) return; const R = pieces(s, from); if (!R.length) return;
        const to = [...s.r.map((t, j) => SHELF + j).sort((a, b) => (s.r[b - SHELF] >= 0) - (s.r[a - SHELF] >= 0)), ...range(PILES).filter(i => s.c[i].length)].find(b => legal(p, s, [from, b])); if (to === undefined) wiggle(R); else go(from, to);
      },
      drag(x, y, x0, y0, first) {
        if (first) { const from = spot(x0, y0), L = from >= 0 && from <= WASTE ? pieces(G.s, from) : []; held = L.length && (from === WASTE || y0 >= was.get(L[0])[1] - .1) ? { from, L, at: L.map(c => was.get(c)) } : null; if (held) L.forEach(c => over.append(cards[c])); }
        if (held) held.L.forEach((c, k) => { const q = [held.at[k][0] + x - x0, held.at[k][1] + y - y0]; was.set(c, q); cards[c].setAttribute('transform', `translate(${q[0]} ${q[1]})`); }); return true;
      },
      drop(x, y) { const h = held; held = null; if (!h) return; const [cx, cy] = was.get(h.L[0]), b = [spot(cx + CW / 2, cy + CH / 2), spot(x, y)].find(b => b !== h.from && b >= 0 && legal(p, G.s, [h.from, b])); if (b !== undefined) go(h.from, b); else draw(); }
    };
  }
});
ZOG.get('cardigan').parts = { solve, luck, legal, apply, run, easy, choices, choose, lite, start, plan, LV };
}
