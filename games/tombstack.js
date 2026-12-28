/* Tombstack: spooky solitaire. A solver plays every deal first, so each one can be won, unless you'd rather have them as they come. */
{
const { rng, shuffle, range, many } = ZOG;
const LV = {
  easy:   { draw: 1, max: 99, nodes: [0, 90], name: 'Easy', info: 'Turn 1 card, and a deal that\'s kind to you', little: true },
  medium: { draw: 1, max: 99, nodes: [91, 1e9], name: 'Turn 1 card', info: 'Every deal can be won' },
  any1:   { draw: 1, max: 99, any: true, name: 'Turn 1 card', info: 'Shuffled at random, so some can\'t be won' },
  any3:   { draw: 3, max: 99, any: true, name: 'Turn 3 cards', info: 'Shuffled at random, so some can\'t be won' },
  hard:   { draw: 3, max: 99, nodes: [0, 1e9], name: 'Turn 3 cards', info: 'Every deal can be won' },
  expert: { draw: 3, max: 3, nodes: [91, 1e9], name: 'Expert', info: 'Turn 3 cards, 3 times through the deck', off: true }
};
// Cards are 0-51: suit * 13 + rank. Suits 0 and 2 are dark, 1 and 3 are bright.
const suit = c => Math.floor(c / 13), rank = c => c % 13, bright = c => suit(c) & 1;
const SUITS = ['skulls', 'pumpkins', 'bats', 'candles'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const say = c => `the ${{ 0: 'ace', 10: 'jack', 11: 'queen', 12: 'king' }[rank(c)] || RANKS[rank(c)]} of ${SUITS[suit(c)]}`;
const fits = (c, on) => on === undefined ? rank(c) === 12 : rank(c) === rank(on) - 1 && bright(c) !== bright(on);

/* State: t = 7 columns, d = face-down count in each, f = cards on each foundation, st = deck, w = turned cards, n = times through.
   Moves are [from, to, count]: 0-6 columns, 7 turned cards, 8-11 foundations, 12 deck. */
const copy = s => ({ t: s.t.map(a => a.slice()), d: s.d.slice(), f: s.f.slice(), st: s.st.slice(), w: s.w.slice(), n: s.n });
const top = a => a[a.length - 1];
function legal(p, s, [a, b, n]) {
  if (a === 12) return s.st.length > 0 || s.w.length > 0 && s.n < p.max;
  const c = a === 7 ? top(s.w) : a > 7 ? (s.f[a - 8] ? (a - 8) * 13 + s.f[a - 8] - 1 : undefined) : s.t[a][s.t[a].length - n];
  if (c === undefined || a === b || a > 6 && n !== 1 || a < 7 && s.t[a].length - n < s.d[a]) return false;
  return b > 7 ? n === 1 && suit(c) === b - 8 && s.f[b - 8] === rank(c) : b < 7 && fits(c, top(s.t[b]));
}
function apply(p, s, [a, b, n]) {
  if (a === 12) { if (s.st.length) for (let i = 0; i < p.draw && s.st.length; i++) s.w.push(s.st.pop()); else { s.st = s.w.reverse(); s.w = []; s.n++; } return s; }
  const c = a === 7 ? [s.w.pop()] : a > 7 ? [(a - 8) * 13 + --s.f[a - 8]] : s.t[a].splice(-n);
  if (b > 7) s.f[b - 8]++; else s.t[b].push(...c);
  if (a < 7 && s.t[a].length && s.d[a] === s.t[a].length) s.d[a]--;
  return s;
}
const done = s => s.f.every(v => v === 13);
const keyOf = (p, s, exact) => (L => exact ? L : L.sort())(s.t.map((a, i) => s.d[i] + ':' + a.join())).join('|') + '/' + s.f + '/' + (exact || p.draw > 1 || p.max < 99 ? s.st + ';' + s.w + ';' + (p.max < 99 || exact ? s.n : '') : s.w.concat(s.st.slice().reverse()));

/** Useful plays from here, best first. Each is a list of moves (turning cards, then playing one). */
function plays(p, s) {
  const out = [], home = c => s.f[suit(c)] === rank(c), low = Math.min(...s.f);
  for (let a = 0; a < 7; a++) {
    const A = s.t[a], c = top(A); if (c === undefined) continue;
    if (home(c)) { if (rank(c) <= Math.min(s.f[suit(c) ^ 1], s.f[suit(c) ^ 3]) + 1 || rank(c) <= low + 1) return [{ m: [[a, 8 + suit(c), 1]], v: 0 }]; out.push({ m: [[a, 8 + suit(c), 1]], v: 60 + (A.length - 1 === s.d[a] ? 20 : 0) }); }
    for (let n = 1; n <= A.length - s.d[a]; n++) {
      const x = A[A.length - n], whole = n === A.length - s.d[a], under = A[A.length - n - 1]; let empty = false;
      if (whole ? !s.d[a] && rank(x) === 12 : !home(under)) continue;
      for (let b = 0; b < 7; b++) if (b !== a && fits(x, top(s.t[b]))) { if (!s.t[b].length) { if (empty) continue; empty = true; } out.push({ m: [[a, b, n]], v: whole ? s.d[a] ? 70 + s.d[a] : 45 : 25 }); }
    }
  }
  let q = { t: [], d: [], f: [], st: s.st, w: s.w, n: s.n }; const turns = [], seen = new Set();
  for (let i = 0; i < 60; i++) {
    const c = top(q.w), k = q.st.length + '/' + q.w.length;
    if (seen.has(k)) break; seen.add(k);
    if (c !== undefined) {
      if (home(c)) out.push({ m: [...turns, [7, 8 + suit(c), 1]], v: 65 - i * .1 });
      let empty = false; for (let b = 0; b < 7; b++) if (fits(c, top(s.t[b]))) { if (!s.t[b].length) { if (empty) continue; empty = true; } out.push({ m: [...turns, [7, b, 1]], v: (rank(c) === 12 ? 50 : 40) - i * .1 }); }
    }
    if (!q.st.length && (!q.w.length || q.n >= p.max)) break;
    q = apply(p, copy(q), [12, 7, 1]); turns.push([12, 7, 1]);
  }
  return out;
}
/** Looks for a win. Returns { path, nodes } or null. */
async function solve(p, s0, limit, r, breathe) {
  let nodes = 0;
  for (let go = 0; go < 4; go++) {
    const seen = new Set(), stack = [{ s: s0, m: null, up: null }]; let left = limit * [.1, .2, .3, .4][go];
    while (stack.length && left-- > 0) {
      const at = stack.pop(), k = keyOf(p, at.s); if (seen.has(k)) continue; seen.add(k); nodes++;
      if (done(at.s)) { const path = []; for (let q = at; q.m; q = q.up) path.unshift(...q.m); return { path, nodes }; }
      if (breathe && nodes % 40 === 0) await breathe();
      const L = plays(p, at.s); if (go) L.forEach(q => { q.v += r() * 12 * go; }); L.sort((a, b) => a.v - b.v);
      for (const q of L) stack.push({ s: q.m.reduce((s, m) => apply(p, s, m), copy(at.s)), m: q.m, up: at });
    }
    if (!stack.length) return null; // tried everything
  }
  return null;
}
const begin = p => { const D = p.deck.slice(), t = range(7).map(i => D.splice(0, i + 1)); return { t, d: range(7), f: [0, 0, 0, 0], st: D, w: [], n: 1 }; };
async function make(r, level, breathe) {
  const L = LV[level], p = { draw: L.draw, max: L.max, deck: shuffle(r, range(52)) }; if (L.any) return p; const q = await solve(p, begin(p), 1500, r, breathe);
  return q && q.nodes >= L.nodes[0] && q.nodes <= L.nodes[1] ? Object.assign(p, { path: q.path.map(m => m.join('.')).join(' ') }) : null;
}
const known = new WeakMap();
/** The next move of a winning line, or null if none was found. */
function next(p, s) {
  let K = known.get(p);
  const learn = (s, path) => { s = copy(s); for (const m of path) { K.set(keyOf(p, s, true), m); apply(p, s, m); // the latest visit wins, so hints never go in circles
  } };
  if (!K) { known.set(p, K = new Map()); if (p.path) learn(begin(p), p.path.split(' ').map(m => m.split('.').map(Number))); }
  return K.get(keyOf(p, s, true)) || (quick => { if (quick) learn(s, quick); return quick && quick[0]; })(solveNow(p, s));
}
function solveNow(p, s0) { // the same search without pauses, kept short so the screen stays quick
  const r = rng(7), end = Date.now() + 700;
  for (let go = 0; go < 12; go++) {
    const seen = new Set(), stack = [{ s: s0, m: null, up: null }]; let left = 200 * (go + 1);
    while (stack.length && left-- > 0) {
      if (Date.now() > end) return null;
      const at = stack.pop(), k = keyOf(p, at.s); if (seen.has(k)) continue; seen.add(k);
      if (done(at.s)) { const path = []; for (let q = at; q.m; q = q.up) path.unshift(...q.m); return path; }
      const L = plays(p, at.s); if (go) L.forEach(q => { q.v += r() * 10 * go; }); L.sort((a, b) => a.v - b.v);
      for (const q of L) stack.push({ s: q.m.reduce((s, m) => apply(p, s, m), copy(at.s)), m: q.m, up: at });
    }
    if (!stack.length) return null;
  }
  return null;
}

const PIP = [
  '<path d="M0-.44C.27-.44.42-.26.42-.04c0 .17-.09.27-.18.32v.14h-.48V.28C-.33.23-.42.13-.42-.04-.42-.26-.27-.44 0-.44z" fill="#3a3152"/><circle cx="-.16" cy="-.04" r=".105" fill="#fbf5e6"/><circle cx=".16" cy="-.04" r=".105" fill="#fbf5e6"/><path d="M0 .1l.06.11h-.12z" fill="#fbf5e6"/>',
  '<ellipse cy=".07" rx=".44" ry=".34" fill="#e2711d"/><path d="M-.06-.24Q-.04-.42.1-.44L.12-.36Q.05-.34.06-.24z" fill="#4c7a34"/><path d="M-.26-.04l.1.13h-.2zM.26-.04l.1.13h-.2zM-.24.18H.24L.12.29H-.12z" fill="#fbf5e6"/>',
  '<path d="M0 .34L-.1.16-.24.26-.28.1-.46.14C-.47-.1-.36-.24-.22-.3-.2-.16-.16-.12-.1-.12L-.1-.28-.03-.19h.06L.1-.28.1-.12C.16-.12.2-.16.22-.3.36-.24.47-.1.46.14L.28.1.24.26.1.16z" fill="#3a3152"/>',
  '<path d="M-.16-.02h.32V.44h-.32z" fill="#c2303c"/><path d="M0-.46C.16-.28.13-.1 0-.1S-.16-.28 0-.46z" fill="#e2711d"/><path d="M-.3.36H.3V.45H-.3z" fill="#c2303c"/>'
];
const at = (x, y, k, i) => `<g transform="translate(${x} ${y}) scale(${k})">${i}</g>`;
/** A card, h high. Where there's room for taller ones, the numbers in their corners are bigger too. */
const FACE = (c, h = 1.4) => { const big = h > 1.5; return `<rect width="1" height="${h}" rx=".09" fill="#fbf5e6" stroke="#14251f" stroke-width=".025"/><text x=".07" y="${big ? .44 : .37}" font-size="${big ? rank(c) === 9 ? .43 : .5 : .41}" font-weight="800" letter-spacing="-.03" fill="${bright(c) ? '#b9381f' : '#3a3152'}">${RANKS[rank(c)]}</text>${at(.77, big ? .27 : .24, big ? .4 : .36, PIP[suit(c)])}${at(.5, .9 + (h - 1.4) * 1.1, .72, PIP[suit(c)])}`; };
const REAR = (h = 1.4) => `<rect width="1" height="${h}" rx=".09" fill="#6b5aa8" stroke="#14251f" stroke-width=".025"/><rect x=".09" y=".09" width=".82" height="${h - .18}" rx=".05" fill="none" stroke="#a897e0" stroke-width=".03"/><path transform="translate(0 ${(h - 1.4) / 2})" d="M.32 1.02V.6a.18.18 0 0 1 .36 0v.42zM.24 1.02h.52" fill="#8a79c8" stroke="#a897e0" stroke-width=".03"/>`;

/** What the move m is for, from the moves that come after it on the way to win. */
function why(p, s, [a, b, n]) {
  if (a === 12) { // the way through the deck: name the card it's for once it's been seen
    if (!s.n) return ', to see what comes up'; const x = copy(s); for (let i = 0; i < 60; i++) { const m = next(p, x); if (!m) return ''; if (m[0] === 7) return `, to get to ${say(top(x.w))}`; if (m[0] !== 12) return ''; apply(p, x, m); } return '';
  }
  const it = n > 1 ? 'them' : 'it', left = a < 7 ? s.t[a].length - n : 0, x = copy(s); if (a < 7 && left && left === s.d[a]) return `, to turn over the card under ${it}`; apply(p, x, [a, b, n]); if (done(x)) return '';
  const under = a < 7 && left ? s.t[a][left - 1] : a === 7 && s.w.length > 1 ? s.w[s.w.length - 2] : undefined, clear = a < 7 && !left; let on = '';
  for (let i = 0; i < 24; i++) {
    const m = next(p, x); if (!m) break; const [e, f, k] = m, C = e === 12 ? undefined : e === 7 ? top(x.w) : e > 7 ? undefined : x.t[e][x.t[e].length - k]; if (clear && f === a) return `, to make room for ${say(C)}`;
    if (under !== undefined && C !== undefined && e === a && (C === under || k > 1 && x.t[e].slice(-k).includes(under))) return `, to free ${say(under)} under ${it}`; if (!on && b < 7 && f === b && C !== undefined) { on = `, so ${say(C)} can go on ${it}`; if (i < 3) return on; } if (e === 12 && i > 4 && on) break; apply(p, x, m);
  }
  return on || (clear ? ', to clear the column' : '');
}

ZOG.add({
  id: 'tombstack', name: 'Tombstack', kind: 'Spooky solitaire', unit: 'deal', pick: 'Cards to turn', deals: true, tally: true, redeal: true,
  goal: 'Build each suit from ace to king to lay it to rest. Stack cards downward in alternating colors to dig out the rest.',
  theme: { bg: '#1e3f38', rise: '#2d574d', line: '#437367', text: '#f3f0dc', dim: '#b5cfc1', hot: '#ffb13d', ink: '#1d2c26' },
  art: `<rect width="120" height="90" fill="#2d574d"/><circle cx="96" cy="20" r="13" fill="#f3f0dc"/><path d="M0 74q30-10 60-3t60-4v23H0z" fill="#173029"/><g transform="rotate(-9 30 50) translate(14 25) scale(31)">${FACE(0)}</g><g transform="rotate(5 60 50) translate(44 22) scale(31)">${FACE(25)}</g><g transform="rotate(12 90 60) translate(75 34) scale(31)">${REAR()}</g>`,
  rules: ["Lay each suit to rest in the top right, from ace up to king.", "In the columns, stack cards downward in alternating colors. Skulls and bats are dark; pumpkins and candles are bright.", "Tap a card to send it to the best spot, or drag it where you want it.", "Tap the deck in the top left to turn cards. Only a king can go in an empty column.", "Every deal can be won. If you'd rather have them shuffled at random, like a real deck, you can switch that off on the game's page.", "To play the same deal as a friend, pick the same level and then the same <b>deal number</b>."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, off: v.off, luck: v.any, little: v.little }])),
  keys: 'The arrows go from pile to pile, and Enter picks a card up. Go to another pile and press Enter to put it down, or press Enter twice for the best place. Up and down take more or fewer cards, and space turns the deck.',
  options: [{ key: 'sure', label: 'Only winnable deals', def: true }], shows: (lv, opt) => !LV[lv].any === !!opt('sure'),
  make, start: begin, won: (p, s) => done(s),
  status(p, s, G) { if (G && G.say) return G.say; const n = s.f.reduce((a, b) => a + b); if (!p.path && !done(s) && !plays(p, s).length) return 'No moves left that help. Undo a few, or take a new deal.'; return `${n} of 52 laid to rest.${p.max < 99 ? ` Time ${s.n} of ${p.max} through the deck.` : n ? '' : ' Tap a card to move it, or drag it.'}`; },
  hint(p, s) {
    const m = next(p, s); if (!m) return { text: "I can't find a way to win from here. Undo a few moves and try another way.", lost: true };
    const [a, b, n] = m, c = a === 7 ? top(s.w) : a < 7 ? s.t[a][s.t[a].length - n] : null, on = b < 7 ? top(s.t[b]) : null;
    const text = a === 12 ? s.st.length ? `Turn over ${p.draw > 1 ? 'the next cards' : 'the next card'}.` : 'Turn the deck over and go through it again.' : b > 7 ? `Lay ${say(c)} to rest.` : `Move ${say(c)} ${on === undefined ? 'to the empty column' : 'onto ' + say(on)}.`;
    return { text: text.slice(0, -1) + why(p, s, m) + '.', m, label: a === 12 ? 'Turn' : 'Move it', act: s => { apply(p, s, m); } };
  },
  room: true,
  view(G) {
    const { p, el, pad } = G, X = 1.09, W = 7 * X - .09, H = ZOG.filled(G, W, 7.8, 12.6, 9.4), CH = H < 9.6 ? 1.4 : +Math.min(1.68, 1.4 + (H - 9.4) * .15).toFixed(2), TOP = CH + .32, BACK = CH > 1.5 ? .23 : .19, SPREAD = Math.max(.47, Math.min(CH > 1.5 ? .5 + (CH - 1.4) * 1.1 : .5, H * .062));
    let held = null, was = {}, first = true, last = '', told = '';
    el.innerHTML = `<svg viewBox="-.03 -.03 ${W + .06} ${H + .06}"><g></g><g></g><g></g></svg>`;
    const [base, deck, over] = el.querySelectorAll('g'), node = range(52).map(() => document.createElementNS('http://www.w3.org/2000/svg', 'g'));
    pad.innerHTML = '<button class="key on" hidden>Finish the rest</button>';
    pad.onclick = () => G.commit(s => { for (let go = true; go;) { go = false; for (let a = 0; a < 7; a++) { const c = top(s.t[a]); if (c !== undefined && legal(p, s, [a, 8 + suit(c), 1])) { apply(p, s, [a, 8 + suit(c), 1]); go = true; } } } });
    const slot = (x, i) => `<g transform="translate(${x} 0)"><rect width="1" height="${CH}" rx=".09" fill="#17332d" stroke="#437367" stroke-width=".03"/>${i || ''}</g>`;
    /** Where every card sits: [card, x, y, face up, pile, cards from here to the end]. */
    function layout(s) {
      const out = [];
      s.st.forEach((c, i) => out.push([c, 0, 0, false, 12, 1]));
      const shown = p.draw > 1 ? 3 : 1, from = Math.max(0, s.w.length - shown); s.w.forEach((c, i) => out.push([c, X + Math.max(0, i - from) * .58, 0, true, 7, i === s.w.length - 1 ? 1 : 0]));
      s.f.forEach((n, u) => { for (let i = 0; i < n; i++) out.push([u * 13 + i, (3 + u) * X, 0, true, 8 + u, i === n - 1 ? 1 : 0]); });
      s.t.forEach((A, a) => { const up = A.length - s.d[a], gap = Math.min(SPREAD, (H - TOP - CH - s.d[a] * BACK) / Math.max(1, up - 1)); let y = TOP; A.forEach((c, i) => { const face = i >= s.d[a]; out.push([c, a * X, y, face, a, face ? A.length - i : 0]); y += face ? gap : BACK; }); });
      return out;
    }
    const hit = (x, y) => { let r = null; for (const q of layout(G.s)) if (x >= q[1] && x <= q[1] + 1 && y >= q[2] && y <= q[2] + CH) r = q; return r; };
    const nope = c => { if (node[c].animate) node[c].firstChild.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-.06px)' }, { transform: 'translateX(.06px)' }, { transform: 'translateX(0)' }], 180); };
    const note = t => { G.say = t; const el = document.getElementById('note'); if (el && !el.querySelector('button')) el.textContent = t; }, up = t => t.replace('the', 'The');
    /** Makes a move, and says in words what happened. */
    const cardOf = (s, a, n) => a === 7 ? top(s.w) : a > 7 ? (a - 8) * 13 + s.f[a - 8] - 1 : s.t[a][s.t[a].length - n], tale = (s, [a, b, n]) => { if (a === 12) return ''; const c = cardOf(s, a, n), e = b < 7 ? top(s.t[b]) : undefined; return b > 7 ? `You laid ${say(c)} to rest.` : `You moved ${say(c)}${n > 1 ? ` and ${n - 1} more` : ''} ${e === undefined ? 'to the empty column' : 'onto ' + say(e)}.`; };
    const go = m => { told = tale(G.s, m); G.commit(s => apply(p, s, m)); }, turn = () => { if (legal(p, G.s, [12, 7, 1])) go([12, 7, 1]); else { G.hint = null; G.draw(); note(G.s.w.length ? 'That was the last time through the deck.' : 'The deck is empty.'); } };
    const choose = (a, n) => { const s = G.s, c = cardOf(s, a, n); return [[a, 8 + suit(c), 1], ...range(7).filter(b => s.t[b].length).map(b => [a, b, n]), ...(a < 7 && n === s.t[a].length ? [] : range(7).filter(b => !s.t[b].length).map(b => [a, b, n]))].find(m => (m[1] < 8 || n === 1) && legal(p, s, m)); };
    const no = (c, t) => { G.hint = null; G.draw(); note(t); nope(c); };
    const kb = ZOG.piles(G, { cols: 7,
      piles: () => {
        const s = G.s, L = layout(s), w = L.filter(q => q[4] === 7).pop(), col = a => { const A = L.filter(q => q[4] === a), n = A.length, C = s.t[a].slice(s.d[a]).reverse(); return { id: a, first: !a, max: n - s.d[a], say: `Column ${a + 1}: ${n ? C.map(say).join(', then ') : 'empty'}${s.d[a] ? `, and ${s.d[a]} face down` : ''}.`, box: k => n ? [a * X, A[n - Math.min(k, n)][2], 1, A[n - 1][2] - A[n - Math.min(k, n)][2] + CH] : [a * X, TOP, 1, CH] }; };
        return [{ id: 12, max: 0, go: turn, say: s.st.length ? `The deck, with ${many(s.st.length, 'card')}.` : s.w.length ? 'The deck is empty. Turn it over to go through it again.' : 'The deck is empty.', box: () => [0, 0, 1, CH] }, ...(w ? [{ id: 7, max: 1, say: `Turned over: ${say(top(s.w))}.`, box: () => [w[1], 0, 1, CH] }] : []), ...range(4).map(u => ({ id: 8 + u, max: s.f[u] ? 1 : 0, say: `Laid to rest, ${SUITS[u]}: ${s.f[u] ? `up to ${say(u * 13 + s.f[u] - 1)}` : 'none yet'}.`, box: () => [(3 + u) * X, 0, 1, CH] })), ...range(7).map(col)];
      },
      put(a, b, n) {
        const s = G.s, c = cardOf(s, a, n); if (b > 7 && b < 12) b = 8 + suit(c); if (legal(p, s, [a, b, n])) return go([a, b, n]);
        no(c, b === 7 ? 'Cards can\'t go back there.' : b > 7 ? n > 1 ? 'Lay them to rest one at a time.' : `${up(say(c))} can't be laid to rest yet. ${s.f[suit(c)] ? `The next one there is ${say(suit(c) * 13 + s.f[suit(c)])}` : 'Its ace goes first'}.` : s.t[b].length ? `${up(say(c))} doesn't go on ${say(top(s.t[b]))}.` : 'Only a king can go in an empty column.');
      },
      best(a, n) { const m = a < 8 && choose(a, n); if (m) go(m); else no(cardOf(G.s, a, n), a < 8 ? 'There\'s no place for that yet.' : ''); },
      name: (a, n) => { const c = say(cardOf(G.s, a, n)); return n > 1 ? `${n} cards, from ${c} down to ${say(top(G.s.t[a]))}` : c; }
    });
    return {
      w: W + .06, h: H + .06, spots: () => kb.spots(), key(k) { if (k !== ' ') return kb.key(k); turn(); return true; },
      draw() {
        const s = G.s, m = G.hint && G.hint.m, still = matchMedia('(prefers-reduced-motion:reduce)').matches, key = JSON.stringify(s), u = kb.held; if (key !== last) { if (last) G.say = told; last = key; told = ''; }
        base.innerHTML = slot(0, s.w.length && s.n < p.max ? '<path d="M.72.5A.28.28 0 1 0 .78.78M.76.32v.22H.54" fill="none" stroke="#6fa294" stroke-width=".08" stroke-linecap="round" stroke-linejoin="round"/>' : '') + range(4).map(u => `<g transform="translate(${(3 + u) * X} 0)">${slot(0, `<g opacity=".35">${at(.5, CH / 2, .62, PIP[u].replace(/#3a3152/g, '#8fb8ab'))}</g>`)}</g>`).join('') + range(7).map(a => `<rect x="${a * X}" y="${TOP}" width="1" height="${CH}" rx=".09" fill="#1a3831"/>`).join('');
        const now = {}; let ring = '';
        for (const [c, x0, y0, face, pile, n] of layout(s)) {
          const lift = held && held.cards.includes(c), x = x0 + (lift ? held.dx : 0), y = y0 + (lift ? held.dy : 0), g = node[c], old = was[c];
          if (!old || old[2] !== face) g.innerHTML = `<g>${face ? FACE(c, CH) : REAR(CH)}</g>`;
          g.setAttribute('transform', `translate(${x} ${y})`); now[c] = [x, y, face]; (lift ? over : deck).append(g);
          if (old && !first && !held && !still && g.animate && Math.hypot(old[0] - x, old[1] - y) > .01) g.animate([{ transform: `translate(${old[0]}px,${old[1]}px)` }, { transform: `translate(${x}px,${y}px)` }], { duration: 170, easing: 'ease-out' });
          if (m && (m[0] === pile && (pile === 12 || n === m[2]))) ring = `<rect x="${x - .02}" y="${y - .02}" width="1.04" height="${CH + .04 + (pile < 7 ? (layout(s).filter(q => q[4] === pile).pop()[2] - y) : 0)}" rx=".1" fill="none" stroke="#ffb13d" stroke-width=".09"/>`;
        }
        if (m) { if (m[0] === 12 && !s.st.length) ring = `<rect width="1" height="${CH}" rx=".1" fill="none" stroke="#ffb13d" stroke-width=".09"/>`; if (m[0] !== 12) { const b = m[1], e = b < 7 ? layout(s).filter(q => q[4] === b).pop() : null; ring += `<rect x="${b < 7 ? b * X : (b - 5) * X}" y="${b < 7 ? e ? e[2] : TOP : 0}" width="1" height="${CH}" rx=".1" fill="none" stroke="#fff" stroke-width=".07"/>`; } }
        if (u) { const A = layout(s).filter(q => q[4] === u.a), x = A[A.length - u.k][1], y = A[A.length - u.k][2], w = 1, h = A[A.length - 1][2] - y + CH; ring += `<rect x="${x - .02}" y="${y - .02}" width="${w + .04}" height="${h + .04}" rx=".1" fill="none" stroke="#7fd0ff" stroke-width=".08"/>`; }
        if (!held) over.innerHTML = ring;
        was = now; first = false;
        pad.firstChild.hidden = G.won || s.st.length + s.w.length > 0 || s.d.some(Boolean) && true;
        pad.style.display = pad.firstChild.hidden ? 'none' : '';
      },
      tap(x, y) {
        const s = G.s;
        if (x <= 1 && y <= CH) { if (legal(p, s, [12, 7, 1])) go([12, 7, 1]); return; }
        const q = hit(x, y); if (!q) return; let [c, , , face, a, n] = q; if (!face || a > 7) return; if (a === 7) { c = top(s.w); n = 1; }
        const m = choose(a, n); if (m) go(m); else nope(c);
      },
      drag(x, y, x0, y0, begin) {
        if (begin) { const q = hit(x0, y0); if (!q || !q[3] || !q[5]) return false; const L = layout(G.s).filter(r => r[4] === q[4]); held = { a: q[4], n: q[5], cards: L.slice(-q[5]).map(r => r[0]), x: q[1], y: q[2] }; G.hint = null; }
        held.dx = x - x0; held.dy = y - y0; G.live(); return true;
      },
      drop() {
        const h = held; held = null; if (!h) return;
        const cx = h.x + h.dx + .5, cy = h.y + h.dy, b = Math.max(0, Math.min(6, Math.floor(cx / X))), near = cy < 1.2 ? [8 + suit(h.cards[0]), b] : [b, Math.max(0, Math.min(6, cx / X % 1 < .5 ? b - 1 : b + 1))];
        const to = (cy < 1.2 && b < 2 ? [] : near).find(b => legal(p, G.s, [h.a, b, h.n]));
        if (to !== undefined) { const m = [h.a, to, h.n]; told = tale(G.s, m); G.snap(); apply(p, G.s, m); }
      }
    };
  }
});
ZOG.get('tombstack').parts = { legal, apply, begin };
}
