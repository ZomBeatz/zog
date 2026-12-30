/* Purramid: the classic pyramid solitaire. Clear the pyramid with pairs of cards that make 13. A solver plays every deal first, so each one can be won. */
{
const { shuffle, range } = ZOG, { TALL, RANKS, PIP, BLACK, box, letter } = ZOG.deck;
/* pass = how often you may go through the deck, 0 for as often as you like. all = the deck has to go too. */
const LV = { easy: { pass: 0, info: 'Go through the deck as often as you like' }, medium: { pass: 3, info: 'Three times through the deck' }, hard: { pass: 2, info: 'Twice through the deck' }, expert: { pass: 1, info: 'Only once through the deck' }, master: { pass: 1, all: true, info: 'Only once, and the deck has to go too' } };
const worth = c => c % 13 + 1, KING = 13, ROW = range(7).flatMap(r => Array(r + 1).fill(r)), under = i => { const r = ROW[i]; return r === 6 ? [] : [i + r + 1, i + r + 2]; }; // the two cards that lie on top of card i of the pyramid
/* State: t = the pyramid row by row, -1 where a card is gone, k = the deck with its next card at the end, w = the cards that were turned over, n = how many times you've started on the deck, f = the cards that are gone.
   A place is 0 to 27 in the pyramid, TOP for the last card that was turned over and NEXT for the one below it. A move is [place], [place, place], or [DRAW]. */
const TOP = 30, NEXT = 31, DRAW = 40, start = p => ({ t: p.deck.slice(0, 28), k: p.deck.slice(28), w: [], n: 1, f: 0 });
const free = (s, i) => s.t[i] >= 0 && under(i).every(q => s.t[q] < 0), cardAt = (s, a) => a === TOP ? s.w[s.w.length - 1] ?? -1 : a === NEXT ? s.w[s.w.length - 2] ?? -1 : s.t[a];
const canTurn = (p, s) => s.k.length > 0 || s.w.length > 0 && (!p.pass || s.n < p.pass);
function legal(p, s, [a, b]) {
  if (a === DRAW) return canTurn(p, s); const on = q => q === TOP ? s.w.length > 0 : q === NEXT ? s.w.length > 1 : free(s, q); if (!on(a) || b !== undefined && (!on(b) || a === b)) return false;
  if (b === undefined) return a !== NEXT && worth(cardAt(s, a)) === KING; if ((a === NEXT || b === NEXT) && a !== TOP && b !== TOP) return false; return worth(cardAt(s, a)) + worth(cardAt(s, b)) === KING;
}
function play(p, s, m) {
  if (m[0] === DRAW) { if (s.k.length) s.w.push(s.k.pop()); else { s.k = s.w.reverse(); s.w = []; s.n++; s.w.push(s.k.pop()); } return s; }
  const deck = m.filter(a => a >= TOP).length; for (const a of m) if (a < TOP) s.t[a] = -1; if (deck) s.w.length -= deck; s.f += m.length; return s;
}
const done = (p, s) => s.t.every(c => c < 0) && (!p.all || !s.k.length && !s.w.length);
/** Every pair and king that can go right now. */
function pairs(p, s) { const A = range(28).filter(i => free(s, i)); if (s.w.length) A.push(TOP); if (s.w.length > 1) A.push(NEXT); const out = []; A.forEach((a, i) => { if (legal(p, s, [a])) out.push([a]); for (const b of A.slice(i + 1)) if (legal(p, s, [a, b])) out.push([a, b]); }); return out; }
/* For every place in the pyramid, the places that lie over it or under it. Two such cards can never go together. */
const NEAR = (() => { const down = range(28).map(() => new Set()); for (let i = 27; i >= 0; i--) for (const q of under(i)) { down[i].add(q); for (const e of down[q]) down[i].add(e); } return range(28).map(i => { const S = new Set(down[i]); down.forEach((d, q) => { if (d.has(i)) S.add(q); }); return S; }); })();
/** Is there a card in the pyramid that nothing can ever take away? */
function hopeless(s) {
  const at = {}, loose = Array(14).fill(0); s.t.forEach((c, i) => { if (c >= 0) (at[worth(c)] = at[worth(c)] || []).push(i); }); for (const c of s.k) loose[worth(c)]++; for (const c of s.w) loose[worth(c)]++;
  return s.t.some((c, i) => { if (c < 0) return false; const v = KING - worth(c); return v > 0 && !loose[v] && !(at[v] || []).some(q => !NEAR[i].has(q)); });
}
/** Looks for a way to win, or gives null. Kings go right away, since that never hurts. */
function* search(p, s0, most) {
  const seen = new Set(), way = []; let n = 0, out = false;
  function* go(s, idle) { // idle = cards turned over since something went: once around the whole deck for nothing is enough
    if (done(p, s)) return true; if (++n > most) { out = true; return false; } if (n % 300 === 0) yield; if (hopeless(s)) return false; const key = s.t.map(c => c < 0 ? 0 : 1).join('') + s.k.join() + '|' + s.w.join() + '|' + (p.pass ? s.n : 0); if (seen.has(key)) return false; seen.add(key);
    const copy = () => ({ t: s.t.slice(), k: s.k.slice(), w: s.w.slice(), n: s.n, f: s.f }), P = pairs(p, s), king = P.find(m => m.length === 1), L = king ? [king] : P.sort((a, b) => a.filter(q => q >= TOP).length - b.filter(q => q >= TOP).length); if (!king && canTurn(p, s) && idle <= s.k.length + s.w.length + 1) L.push([DRAW]);
    for (const m of L) { way.push(m); if (yield* go(play(p, copy(), m), m[0] === DRAW ? idle + 1 : 0)) return true; way.pop(); if (out) return false; } return false;
  }
  return (yield* go(s0, 0)) ? way.slice() : null;
}
const solve = (p, s, most = 40000) => { for (const T = search(p, s, most); ;) { const q = T.next(); if (q.done) return q.value; } };
const guide = ZOG.guide((p, s) => solve(p, JSON.parse(JSON.stringify(s))), play, start), stuck = (p, s) => !canTurn(p, s) && !pairs(p, s).length;
const say = c => ZOG.deck.say(Math.floor(c / 13), c % 13);
const CAT = '#3c2f4f', SAND = '#f3d08c';

ZOG.add({
  id: 'purramid', name: 'Purramid', kind: 'Pyramid solitaire', unit: 'deal', from: 'suitcase', deals: true, tally: true, redeal: true, room: true,
  goal: 'A pyramid of cards, guarded by a very sleepy cat. Take pairs that add up to 13 until the whole pyramid is gone.',
  theme: { bg: SAND, rise: '#e2b765', line: '#a97a34', text: '#37240f', dim: '#664621', hot: '#9a3412', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#f9b45e"/><circle cx="96" cy="20" r="11" fill="#fff0b8"/><path d="M0 72Q30 62 60 70T120 68V90H0z" fill="#e39a4b"/><path d="M34 76L78 20 122 76z" fill="#d98a3d"/><path d="M78 20L122 76H92z" fill="#b96d2c"/><path d="M69 32H88M59 44H97M50 56H106" stroke="#a85f25" stroke-width="1.200"/><g transform="translate(-2 3)"><path d="M14 83V62Q14 47 25 44L22 31 31 37Q36 35 41 37L50 31 47 45Q55 50 56 62L78 66Q88 68 88 76V83z" fill="${CAT}"/><path d="M24 38L23.500 34 29 38zM48 38L48.500 34 43 38z" fill="#e59aa4"/><path d="M88 80Q99 78 95 66 104 78 92 86H80V80z" fill="${CAT}"/><path d="M20 46Q36 34 52 46V62Q50 54 47 52H25Q22 54 20 62z" fill="#f4c03e"/><path d="M22 50H26V56H21.500zM46 50H50L50.500 56H46z" fill="#2f7fb8"/><path d="M29 46Q32 49 35 46M39 46Q42 49 45 46" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/><path d="M35.500 50H38.500L37 52z" fill="#e59aa4"/><path d="M28 51H21M28 53L22 55M46 51H53M46 53L52 55" stroke="#fff" stroke-width=".8" opacity=".8"/><path d="M17 83Q17 77 23 77H44Q49 77 49 83z" fill="#54446c"/></g>`,
  rules: ['Tap two cards that make <b>13</b> together, and they\'re gone. You can also drag one onto the other.', 'An ace is 1, a jack is 11 and a queen is 12. A <b>king</b> is 13 all by itself, so one tap is enough.', 'A card in the pyramid can only go when no other card lies on top of it.', 'Tap the deck to turn over a card. You can use the last one you turned over, and the last two as a pair with each other.', 'Clear the pyramid to win. The deck may stay, except on Master.', 'Every deal can be won. How often you may go through the deck depends on the level.'],
  keys: 'The arrow keys go from card to card, Enter picks one, and space turns over the next card.',
  options: [{ key: 'count', label: 'Show what a jack, queen and king are worth', def: true }, { key: 'time', label: 'Show the clock', def: true }],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.info }])),
  async make(r, level, breathe) { const { pass, all } = LV[level], p = { deck: shuffle(r, range(52)), pass, ...(all ? { all } : {}) }; for (const T = search(p, start(p), pass === 1 ? 1500 : 4000); ;) { const q = T.next(); if (q.done) return q.value ? p : null; await breathe(); } },
  start, won: done,
  extra: () => 'The cat didn\'t even wake up.',
  status(p, s, G) {
    if (G && G.say) return G.say; const left = s.t.filter(c => c >= 0).length; if (stuck(p, s)) return 'There are no more pairs. Undo a few, or start this deal over.'; const more = p.pass ? p.pass - s.n : 0, through = !p.pass ? '' : more ? ` ${more === 1 ? 'Once' : more === 2 ? 'Twice' : more + ' times'} more through the deck after this.` : ' This is the last time through the deck.';
    return left ? `${ZOG.many(left, 'card')} left in the pyramid.${through}` : `The pyramid is gone! Now the last ${s.k.length + s.w.length} cards of the deck.`;
  },
  hint(p, s, G) {
    const m = guide.next(p, s); if (!m) return guide.back(p, s, G); const act = s => { play(p, s, m); }; if (m[0] === DRAW) return { m, act, label: s.k.length ? 'Turn it over' : 'Go around', text: s.k.length ? 'Turn over the next card.' : 'Go through the deck again.' };
    const [a, b] = m.map(q => cardAt(s, q)); return { m, act, label: b === undefined ? 'Take it' : 'Take them', text: b === undefined ? `Take ${say(a)}. It's 13 by itself.` : `Take ${say(a)} and ${say(b)}: ${worth(a)} and ${worth(b)} make 13.` };
  },
  view(G) {
    const { p } = G, wide = G.tall && G.tall < .86, W = wide ? 9.7 : 7.46, H = wide ? Math.max(4.6, Math.min(6.6, G.tall * W)) : ZOG.filled(G, W, 7.6, 10.4, 9.2), LOW = wide ? 0 : H - TALL - .05, room = (wide ? H - .1 : LOW - .3) - TALL, STEP = Math.min(1.08, room / 6), now = () => performance.now(), X = 1.06;
    const seat = i => { const r = ROW[i], c = i - r * (r + 1) / 2; return [(7.46 - 1) / 2 + (c - r / 2) * X, .04 + r * STEP]; }, DECK = wide ? [8.45, .1] : [1.35, LOW], OPEN = wide ? [8.45, .1 + TALL + .3] : [3.6, LOW], still = ZOG.still();
    const slip = wide ? [0, .42] : [.62, 0]; let sel = null, held = null, shaky = null, fly = [], raf = 0, last = null;
    /** Where every card lies: [card, x, y, place, face up]. */
    const lay = s => { const L = s.t.map((c, i) => c < 0 ? null : [c, ...seat(i), i, true]).filter(Boolean), n = s.w.length; s.k.forEach((c, i) => { if (i > s.k.length - 3) L.push([c, DECK[0], DECK[1], DRAW, false]); }); s.w.slice(-3).forEach((c, i, A) => { const back = A.length - 1 - i; L.push([c, OPEN[0] + slip[0] * (A.length - 1 - back), OPEN[1] + slip[1] * (A.length - 1 - back), back === 0 ? TOP : back === 1 ? NEXT : -1, true]); }); return L; };
    const back = ZOG.layer(W, H, c => { for (const [x, y] of [DECK, OPEN]) box(c, x + .03, y + .03, .94, TALL - .06, .1, '#e6bd70', '#a97a34', .03); });
    const tag = c => G.opt('count') && c % 13 > 9 ? c % 13 + 1 : 0, face = (c, q, x, y) => ZOG.deck.face(c, Math.floor(q / 13), q % 13, x, y, false, tag(q));
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(); c.clearRect(0, 0, W, H); back(c); if (!s.k.length && canTurn(p, s)) { c.strokeStyle = '#7a5522'; c.lineWidth = .1; c.beginPath(); c.arc(DECK[0] + .5, DECK[1] + TALL / 2, .28, .6, 5.6); c.stroke(); c.fillStyle = '#7a5522'; c.beginPath(); c.moveTo(DECK[0] + .86, DECK[1] + TALL / 2 - .02); c.lineTo(DECK[0] + .55, DECK[1] + TALL / 2 - .1); c.lineTo(DECK[0] + .8, DECK[1] + TALL / 2 - .36); c.fill(); }
      const L = lay(s), h = G.hint && G.hint.m; let top = null;
      for (const q of L) {
        const [id, x, y, a, up] = q, f = fly.find(f => f.c === id && !f.out); let u = x, v = y; if (held && held.a === a) { top = q; continue; } if (f && t < f.t + f.ms) { const e = 1 - (1 - Math.max(0, (t - f.t) / f.ms)) ** 3; u = f.x + (x - f.x) * e; v = f.y + (y - f.y) * e; } if (shaky && shaky.a.includes(a)) u += Math.sin((t - shaky.t) / 22) * .06;
        if (sel === a) v -= .08; if (up) face(c, id, u, v); else ZOG.deck.rear(c, u, v, '#5b4a86', '#a391d6'); if (a < 28 && a >= 0 && !free(s, a)) { c.fillStyle = 'rgba(80,48,14,.2)'; c.beginPath(); c.roundRect(u + .015, v + .015, .97, TALL - .03, .1); c.fill(); }
        if (sel === a) ZOG.deck.ring(c, u, v, '#0f7ea8'); else if (h && h.includes(a) && !(a === DRAW && q !== L.filter(q => q[3] === DRAW).pop())) ZOG.deck.ring(c, u, v, '#c2410c');
      }
      if (h && h[0] === DRAW && !s.k.length) ZOG.deck.ring(c, ...DECK, '#c2410c'); if (s.k.length) ZOG.caption(c, String(s.k.length), DECK[0] + .5, DECK[1] + TALL / 2, .5, '#fff', '#33265c');
      for (const f of fly) if (f.out && t < f.t + f.ms) { const u = (t - f.t) / f.ms, e = u * u; c.globalAlpha = 1 - e; face(c, f.c, f.x + (f.x - 3.4) * .12 * u, f.y - e * 1.4); c.globalAlpha = 1; } if (top) face(c, top[0], top[1] + held.dx, top[2] + held.dy);
    });
    G.el.firstChild.style.borderRadius = 0; const run = () => { cancelAnimationFrame(raf); const step = () => { const t = now(); fly = fly.filter(f => t < f.t + f.ms); if (shaky && t > shaky.t + 260) shaky = null; paint(); if (G.alive() && (fly.length || shaky)) raf = requestAnimationFrame(step); }; step(); };
    const nope = (a, t) => { sel = null; if (!still) shaky = { a, t: now() }; G.say = t || ''; G.live(); }, go = m => { sel = null; G.commit(s => { play(p, s, m); }); }, turn = () => { if (canTurn(p, G.s)) go([DRAW]); else nope([DRAW], 'That was the last time through the deck.'); };
    /** The top card at a spot on the board. */
    const hit = (x, y) => { let r = null; for (const q of lay(G.s)) if (x >= q[1] - .03 && x <= q[1] + 1.03 && y >= q[2] && y <= q[2] + TALL) r = q; return r; };
    const use = a => {
      const s = G.s, c = cardAt(s, a); if (a < 28 && !free(s, a)) return nope([a], 'There\'s still a card on top of that one.'); if (legal(p, s, [a])) return go([a]); if (sel === null || sel === a) { sel = sel === a ? null : a; G.hint = null; G.say = ''; G.live(); return; }
      if (legal(p, s, [sel, a])) return go([sel, a]); const o = cardAt(s, sel), n = worth(o) + worth(c); if (n !== KING) { const was = sel; nope([was, a], `${worth(o)} and ${worth(c)} make ${n}, not 13.`); return; } nope([sel, a], 'You can only use the last card you turned over.');
    };
    const spots = () => { const s = G.s, L = lay(s).filter(q => q[3] >= 0 && q[3] < DRAW && (q[3] >= TOP || free(s, q[3]))).map(q => ({ id: q[3], x: q[1], y: q[2], w: 1, h: TALL, say: `${say(q[0])}, ${worth(q[0])}`, go: () => use(q[3]) })); if (canTurn(p, s)) L.push({ id: DRAW, x: DECK[0], y: DECK[1], w: 1, h: TALL, say: s.k.length ? `The deck, ${ZOG.many(s.k.length, 'card')} left` : 'Go through the deck again', go: turn }); return L; };
    return {
      w: W, h: H,
      draw() {
        const s = G.s, L = lay(s), t = now(); if (sel !== null && cardAt(s, sel) < 0) sel = null; if (last && last.key !== JSON.stringify(s)) { sel = null; if (!still) { for (const q of L) { const o = last.L.find(e => e[0] === q[0]); if (o && !(held && held.a === q[3]) && Math.hypot(o[1] - q[1], o[2] - q[2]) > .02) fly.push({ c: q[0], x: o[1], y: o[2], t, ms: 170 }); else if (!o && q[4] && last.n > s.k.length) fly.push({ c: q[0], x: DECK[0], y: DECK[1], t, ms: 190 }); } if (s.f > last.f) for (const o of last.L) if (o[4] && ![...s.t, ...s.k, ...s.w].includes(o[0])) fly.push({ c: o[0], x: o[1], y: o[2], t, ms: 330, out: true }); } }
        last = { L, key: JSON.stringify(s), f: s.f, n: s.k.length }; run();
      },
      tap(x, y) { const q = hit(x, y); if (x >= DECK[0] - .1 && x <= DECK[0] + 1.1 && y >= DECK[1] - .1 && y <= DECK[1] + TALL + .1) return turn(); if (!q || q[3] < 0) { sel = null; G.live(); return; } use(q[3]); },
      drag(x, y, ax, ay, first) { if (first) { const q = hit(ax, ay); if (!q || q[3] < 0 || q[3] >= DRAW || q[3] < 28 && !free(G.s, q[3])) return false; held = { a: q[3], dx: 0, dy: 0 }; sel = null; G.hint = null; } if (!held) return false; held.dx = x - ax; held.dy = y - ay; paint(); return true; },
      drop(x, y) { const h = held; held = null; if (!h) return; const L = lay(G.s).filter(q => q[3] !== h.a && legal(p, G.s, [h.a, q[3]])), me = lay(G.s).find(q => q[3] === h.a), cx = me[1] + h.dx + .5, cy = me[2] + h.dy + TALL / 2, near = L.map(q => [Math.hypot(q[1] + .5 - cx, q[2] + TALL / 2 - cy), q]).sort((a, b) => a[0] - b[0])[0]; if (near && near[0] < 1.15) { G.snap(); play(p, G.s, [h.a, near[1][3]]); } else if (legal(p, G.s, [h.a])) { G.snap(); play(p, G.s, [h.a]); } },
      spots, key(k) { if (k !== ' ') return false; turn(); return true; }
    };
  }
});
ZOG.get('purramid').parts = { LV, start, legal, play, pairs, solve, search, done };
}
