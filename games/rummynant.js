'use strict';
/* Rummynant: gin rummy against a cow. Collect sets and runs, and knock when hardly anything is left over. */
{
const { pick, range, shuffle, rng, many, caption, sprite, deck } = ZOG, now = () => performance.now(), TAU = Math.PI * 2, Up = t => t[0].toUpperCase() + t.slice(1), TALL = deck.TALL;
/* wit = how well the cow plays, goal = the points that win, hands = how many are played at most, gin = you can only finish with nothing left over */
const LV = {
  easy: { wit: 1, goal: 50, info: 'To 50 points, against a dreamy calf' }, medium: { wit: 2, goal: 100, info: 'To 100 points, against a cow that knows the game' }, hard: { wit: 3, goal: 100, info: 'She remembers what you take and what you throw out' }, expert: { wit: 4, goal: 100, info: 'She thinks every card through' },
  h1: { name: 'Easy', wit: 1, hands: 1, head: 'Just one hand', info: 'Win a single hand' }, h2: { name: 'Medium', wit: 2, hands: 1, info: 'The same, against a good cow' }, h3: { name: 'Hard', wit: 3, hands: 1, info: 'The same, against a sharp cow' },
  g1: { name: 'Easy', wit: 1, goal: 100, gin: 1, head: 'All or nothing', info: 'You can only finish with nothing left over' }, g2: { name: 'Medium', wit: 2, goal: 100, gin: 1, info: 'The same, against a good cow' }, g3: { name: 'Hard', wit: 3, goal: 100, gin: 1, info: 'The same, against a sharp cow' },
  duo: { name: 'Two players', goal: 100, head: 'Together', info: 'Pass the phone around, with your cards hidden' }
};
const suit = c => c / 13 | 0, rank = c => c % 13, worth = c => Math.min(10, c % 13 + 1), card = c => deck.say(suit(c), rank(c)), sum = L => L.reduce((a, b) => a + b, 0), GIN = 25, UNDER = 25, MOST = 10;

/* ---------- Sets and runs ---------- */
/** Every set and run in a hand, as bits: bit i is the i-th card. */
function groups(H) {
  const n = H.length, at = new Int8Array(52).fill(-1), out = []; for (let i = 0; i < n; i++) at[H[i]] = i;
  for (let r = 0; r < 13; r++) { const S = []; for (let u = 0; u < 4; u++) if (at[u * 13 + r] >= 0) S.push(at[u * 13 + r]); if (S.length > 2) { let all = 0; for (const i of S) all |= 1 << i; out.push(all); if (S.length > 3) for (const i of S) out.push(all & ~(1 << i)); } }
  for (let u = 0; u < 4; u++) for (let r = 0; r < 11; r++) { let m = 0, k = 0; while (r + k < 13 && k < 5 && at[u * 13 + r + k] >= 0) { m |= 1 << at[u * 13 + r + k]; if (++k > 2) out.push(m); } }
  return out;
}
/** The best way to split up a hand: the most points in sets and runs. skip = bits of cards to leave out. */
function cover(H, M, skip = 0) {
  const W = M.map(m => { let v = 0; for (let i = 0; i < H.length; i++) if (m >> i & 1) v += worth(H[i]); return v; }); let best = 0, how = []; const go = (k, used, v, L) => { if (v > best) { best = v; how = L; } for (let i = k; i < M.length; i++) if (!(M[i] & used)) go(i + 1, used | M[i], v + W[i], [...L, M[i]]); }; go(0, skip, 0, []); return [best, how];
}
/** What's left over: { left, melds, loose }. The runs come back together where they touch. */
function split(H) {
  const [v, how] = cover(H, groups(H)), L = how.map(m => H.filter((c, i) => m >> i & 1).sort((a, b) => rank(a) - rank(b) || a - b)); const isRun = A => suit(A[0]) === suit(A[1]);
  for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) if (i !== j && L[i] && L[j] && isRun(L[i]) && isRun(L[j]) && L[i][L[i].length - 1] + 1 === L[j][0] && suit(L[i][0]) === suit(L[j][0])) { L[i] = [...L[i], ...L[j]]; L.splice(j, 1); i = -1; break; }
  const used = new Set(L.flat()); return { left: sum(H.map(worth)) - v, melds: L, loose: H.filter(c => !used.has(c)).sort((a, b) => rank(a) - rank(b) || a - b) };
}
/** Points left over, for every card you could throw out of eleven. */
function drops(H) { const M = groups(H), all = sum(H.map(worth)); return H.map((c, i) => all - worth(c) - cover(H, M.filter(m => !(m >> i & 1)))[0]); }
const dead = H => sum(H.map(worth)) - cover(H, groups(H))[0];
/** The other side may add loose cards to the sets and runs of whoever knocked. Gives { left, melds, loose, added: [[card, which]] }. */
function layoff(H, theirs) {
  const M = groups(H); let best = null; const try_ = used => {
    const T = theirs.map(m => m.slice()), loose = H.filter((c, i) => !(used >> i & 1)), added = []; for (let more = true; more;) { more = false; for (const c of loose.slice()) for (let k = 0; k < T.length; k++) { const A = T[k]; if (suit(A[0]) === suit(A[1]) ? suit(c) === suit(A[0]) && (c === A[A.length - 1] + 1 || c === A[0] - 1) : false) { if (c > A[0]) A.push(c); else A.unshift(c); loose.splice(loose.indexOf(c), 1); added.push([c, k]); more = true; break; } } }
    for (const c of loose.slice()) for (let k = 0; k < T.length; k++) { const A = T[k]; if (suit(A[0]) !== suit(A[1]) && A.length < 4 && rank(c) === rank(A[0])) { A.push(c); loose.splice(loose.indexOf(c), 1); added.push([c, k]); break; } }
    const left = sum(loose.map(worth)); if (!best || left < best.left) best = { left, used, loose, added };
  }; const go = (k, used) => { try_(used); for (let i = k; i < M.length; i++) if (!(M[i] & used)) go(i + 1, used | M[i]); }; go(0, 0);
  const own = split(H.filter((c, i) => best.used >> i & 1)); return { left: best.left, melds: own.melds, loose: [...own.loose, ...best.loose].sort((a, b) => rank(a) - rank(b) || a - b), added: best.added };
}

/* ---------- One hand. h = the hands, stock and pile = what's on the table, t = whose turn ----------
   ph: first = you may take the card that's turned up, draw = take one, drop = throw one out, sum = the hand is over, end = so is the game */
const fresh = (p, n, pts) => { const C = shuffle(rng(p.seed + n * 7919), range(52)), d = (n + p.seed) % 2; return { n, d, pts, h: [C.slice(0, 10), C.slice(10, 20)], pile: [C[20]], stock: C.slice(21), t: 1 - d, ph: 'first', took: -1, got: -1, no: 0, turn: 0, kn: [[], []], out: [[], []] }; };
/** Take a card: from the pile (open) or from the stock. */
function draw(s, open) { const x = s.t, c = open ? s.pile.pop() : s.stock.pop(); s.h[x].push(c); s.took = open ? c : -1; s.got = c; if (open) s.kn[x].push(c); s.ph = 'drop'; s.no = 0; }
/** The card that's turned up goes to whoever wants it. If nobody does, the first player takes one from the stock. */
function refuse(s) { s.no++; if (s.no > 1) { s.ph = 'draw'; s.only = 1; } s.t = 1 - s.t; }
/** Throw a card out, and maybe finish with it. */
function drop(p, s, c, knock) {
  const x = s.t; s.h[x] = s.h[x].filter(q => q !== c); s.kn[x] = s.kn[x].filter(q => q !== c); s.out[x].push(c); s.pile.push(c); s.took = s.got = -1; s.only = 0; s.turn++; if (knock) return finish(p, s, x); if (s.stock.length <= 2) { s.res = { who: -1, pts: 0 }; return done(p, s); } s.t = 1 - x; s.ph = 'draw';
}
function finish(p, s, x) {
  const A = split(s.h[x]), y = 1 - x, B = A.left ? layoff(s.h[y], A.melds) : { ...split(s.h[y]), added: [] }, res = { x, a: A, b: B }; if (!A.left) Object.assign(res, { who: x, kind: 'gin', pts: GIN + B.left }); else if (B.left <= A.left) Object.assign(res, { who: y, kind: 'under', pts: UNDER + A.left - B.left }); else Object.assign(res, { who: x, kind: 'knock', pts: B.left - A.left }); s.res = res; if (res.who >= 0) s.pts = s.pts.map((v, i) => i === res.who ? v + res.pts : v); done(p, s);
}
const done = (p, s) => { s.t = -1; s.ph = p.hands && s.res.who >= 0 || !p.hands && Math.max(...s.pts) >= p.goal ? 'end' : 'sum'; };
const limit = p => p.gin ? 0 : MOST;

/* ---------- How the cow thinks ---------- */
/** How much a hand of ten promises: points left over, less a bit for every card that would help. gone = cards that can't come any more. */
function hope(H, gone, k = .9) {
  const { left, loose, melds } = split(H); let out = 0; const free = c => !gone[c], S = new Set(H); for (let i = 0; i < loose.length; i++) for (let j = i + 1; j < loose.length; j++) { const a = loose[i], b = loose[j]; if (rank(a) === rank(b)) { for (let u = 0; u < 4; u++) { const c = u * 13 + rank(a); if (c !== a && c !== b && free(c)) out++; } } else if (suit(a) === suit(b)) { const lo = Math.min(a, b), hi = Math.max(a, b); if (hi - lo === 1) { if (rank(lo) > 0 && free(lo - 1)) out++; if (rank(hi) < 12 && free(hi + 1)) out++; } else if (hi - lo === 2 && free(lo + 1)) out++; } }
  let ext = 0; for (const m of melds) if (suit(m[0]) === suit(m[1])) { if (rank(m[0]) > 0 && free(m[0] - 1)) ext++; if (rank(m[m.length - 1]) < 12 && free(m[m.length - 1] + 1)) ext++; } else if (m.length < 4) for (let u = 0; u < 4; u++) { const c = u * 13 + rank(m[0]); if (!S.has(c) && free(c)) ext++; }
  return left - k * out - .35 * ext;
}
/** Everything x has seen: 1 = can't come from the stock any more, as far as x can tell. */
function seen(s, x) { const g = new Uint8Array(52); for (const c of s.h[x]) g[c] = 1; for (const c of s.pile) g[c] = 1; for (const c of s.out[0]) if (!s.h[x].includes(c)) g[c] = 1; for (const c of s.out[1]) if (!s.h[x].includes(c)) g[c] = 1; for (const c of s.kn[1 - x]) g[c] = 1; return g; }
/** How likely the other side can use a card, from what they took and what they threw out. */
function risk(s, x, c, gone) {
  const y = 1 - x, near = (a, b) => rank(a) === rank(b) ? 1 : suit(a) === suit(b) && Math.abs(a - b) < 3 ? 3 - Math.abs(a - b) : 0; let r = 0; for (const q of s.kn[y]) r += near(q, c) * 2.6; for (const q of s.out[y].slice(-6)) r -= near(q, c) ? .9 : 0; let ways = 0; for (let u = 0; u < 4; u++) { const q = u * 13 + rank(c); if (q !== c && !gone[q]) ways++; } if (ways > 1) r += .5 * (ways - 1); if (rank(c) > 0 && !gone[c - 1]) r += .4; if (rank(c) < 12 && !gone[c + 1]) r += .4; return r;
}
/** Does she want the card that's on the pile? */
function wants(r, s, x, wit) {
  const c = s.pile[s.pile.length - 1], H = s.h[x], A = dead(H), E = [...H, c], D = drops(E), i = D.reduce((b, v, k) => k < H.length && v < D[b] ? k : b, 0), T = E.filter((q, k) => k !== i), used = !split(T).loose.includes(c); if (used && D[i] < A + .1) return wit > 1 || r() < .6; if (wit < 3) return false; if (D[i] <= MOST && A > MOST && s.turn < 12 && !s.gin) return true; return D[i] < A - 6 && s.turn > 6 && worth(c) < 4;
}
/** What she throws out, and whether she knocks: [card, knock]. */
function choose(r, p, s, x, wit) {
  const H = s.h[x], D = drops(H), ok = H.map(c => c !== s.took), gone = seen(s, x), least = Math.min(...D.filter((v, i) => ok[i])), cap = limit(p); if (least <= cap) { const go = least === 0 || wit < 2 && r() < .4 || wit === 2 || wit > 2 && s.turn < 5; if (go) { const L = H.filter((c, i) => ok[i] && D[i] === least); return [L.reduce((a, b) => worth(b) > worth(a) ? b : a), true]; } }
  let best = 0, top = 1e9; H.forEach((c, i) => { if (!ok[i]) return; let v; if (wit < 2) v = D[i] + r() * 14 - worth(c) * .1; else { const T = H.filter(q => q !== c); v = hope(T, gone, wit > 2 ? 1.5 : .8) + (wit > 2 ? risk(s, x, c, gone) * .8 : 0) - worth(c) * (wit > 2 ? .05 : .02); if (s.turn > (wit > 2 ? 14 : 14)) v = v * .5 + D[i] * .5; } if (v < top) { top = v; best = c; } }); return [best, false];
}
/** Deals what x can't see in a way that fits with what x knows. */
function guess(r, s, x) {
  const y = 1 - x, know = s.kn[y], g = new Uint8Array(52); for (const c of s.h[x]) g[c] = 1; for (const c of s.pile) g[c] = 1; for (const c of know) g[c] = 1; const R = range(52).filter(c => !g[c]), n = s.h[y].length - know.length, near = (a, b) => rank(a) === rank(b) || suit(a) === suit(b) && Math.abs(a - b) < 3; shuffle(r, R);
  const w = c => { let v = r(); for (const q of s.out[y].slice(-7)) if (near(q, c)) v *= .72; for (const q of know) if (near(q, c)) v = 1 - (1 - v) * .62; return v - (worth(c) > 9 && s.turn > 6 ? .12 : 0); }; const O = R.map(c => [w(c), c]).sort((a, b) => b[0] - a[0]).map(q => q[1]); const h = [], rest = O.slice(n); h[x] = s.h[x].slice(); h[y] = [...know, ...O.slice(0, n)]; return { h, stock: shuffle(r, rest) };
}
/** Plays a hand to its end with simple but sensible play, and says what it's worth to x. */
function finishOff(r, p, q, x) { let k = 0; while (q.ph !== 'sum' && q.ph !== 'end' && k++ < 70) { if (q.ph === 'first') { if (quick(q)) draw(q, true); else refuse(q); } else if (q.ph === 'draw') draw(q, !q.only && quick(q)); else { const [c, go] = toss(p, q); drop(p, q, c, go); } } const w = q.res; return !w || w.who < 0 ? 0 : w.who === x ? w.pts : -w.pts; }
const quick = s => { const c = s.pile[s.pile.length - 1], H = s.h[s.t], r = rank(c), u = suit(c); let n = 0, m = 0; for (const q of H) { if (rank(q) === r) n++; else if (suit(q) === u) { const d = q - c; if (d === 1) m |= 1; else if (d === 2) m |= 2; else if (d === -1) m |= 4; else if (d === -2) m |= 8; } } if (n < 2 && (m & 3) !== 3 && (m & 12) !== 12 && (m & 5) !== 5) return false; const E = [...H, c], D = drops(E); let b = 0; for (let i = 1; i < H.length; i++) if (D[i] < D[b]) b = i; return D[b] <= dead(H); };
/** A quick choice for a card to throw out: the least left over, and rather a card without company. */
function toss(p, s) {
  const H = s.h[s.t], D = drops(H); let least = 99; for (let i = 0; i < H.length; i++) if (H[i] !== s.took && D[i] < least) least = D[i]; const go = least <= limit(p) && (!least || s.turn < 5); let best = -1, top = 1e9; for (let i = 0; i < H.length; i++) { const c = H[i]; if (c === s.took || go && D[i] > least) continue; let v = D[i]; if (!go) for (const q of H) if (q !== c) { if (rank(q) === rank(c)) v += 2; else if (suit(q) === suit(c)) { const d = Math.abs(q - c); if (d === 1) v += 2; else if (d === 2) v += 1; } } v -= worth(c) * .01; if (v < top) { top = v; best = c; } } return [best, go];
}
/** Weighs the choices by playing many made-up deals to their end. Choices are [card, knock], or true and false for taking the open card. step() tries one more deal, best() is the best so far. */
function weigh(r, p, s, x) {
  let L, A_; if (s.ph === 'drop') { const H = s.h[x], D = drops(H), gone = seen(s, x), cap = limit(p), A = H.map((c, i) => [c, D[i], hope(H.filter(q => q !== c), gone, 1.1) + risk(s, x, c, gone) * .8 - worth(c) * .05]).filter(q => q[0] !== s.took).sort((a, b) => a[2] - b[2]); L = A.slice(0, 4).map(q => [q[0], false]); A_ = c => A.find(q => q[0] === c)[2] - A[0][2]; const k = Math.min(...A.map(q => q[1])); if (k <= cap) L.push([A.filter(q => q[1] === k).reduce((a, b) => worth(b[0]) > worth(a[0]) ? b : a)[0], true]); } else L = [true, false];
  const P = s.ph === 'drop' ? L.map(m => m[1] ? 0 : -A_(m[0])) : L.map(m => m === !!wants(r, s, x, 3) ? 3 : 0), V = L.map(() => 0), next = 1 - s.pts[x] / 1e6; let n = 0; const one = () => { const g = guess(r, s, x), base = { d: s.d, n: 0, pts: [0, 0], only: s.only, took: s.took, got: -1, no: s.no, turn: s.turn, ph: s.ph, t: s.t }; n++; L.forEach((m, i) => { const q = { ...base, h: g.h.map(H => H.slice()), pile: s.pile.slice(-3), stock: g.stock.slice(), kn: [[], []], out: [[], []] }; if (s.ph === 'drop') drop(FLAT(p), q, m[0], m[1]); else if (m) draw(q, true); else if (s.ph === 'first') refuse(q); else draw(q, false); V[i] += finishOff(r, FLAT(p), q, x) * next; }); };
  return { L, V, step: one, get n() { return n; }, best() { let b = 0; for (let i = 1; i < L.length; i++) if (V[i] / n + P[i] > V[b] / n + P[b]) b = i; return L[b]; } };
}
const FLAT = p => p.flat || (Object.defineProperty(p, 'flat', { value: { gin: p.gin, hands: 0, goal: 1e9 }, enumerable: false }), p.flat), TRIES = [0, 0, 0, 0, 300];
/** One turn of hers, all at once: for tests, and for a phone that's in a hurry. */
function move(r, p, s, wit, W) {
  const x = s.t; if (s.ph === 'draw' && s.only) return draw(s, false); if (wit > 3 && !W && !(s.ph !== 'drop' && !close(s, x))) { W = weigh(r, p, s, x); for (let k = 0; k < TRIES[wit]; k++) W.step(); } if (s.ph === 'drop') { const [c, go] = W ? W.best() : choose(r, p, s, x, wit); drop(p, s, c, go); return; } const yes = W ? W.best() : wants(r, s, x, wit); if (s.ph === 'first') { if (yes) draw(s, true); else refuse(s); } else draw(s, yes);
}
/** Is the open card worth a thought at all? */
const close = (s, x) => { const c = s.pile[s.pile.length - 1]; return worth(c) < 5 || s.h[x].some(q => rank(q) === rank(c) || suit(q) === suit(c) && Math.abs(q - c) < 3); };
/* ---------- Saying things ---------- */
const who = (p, x) => p.duo ? `Player ${x + 1}` : x ? p.wit < 2 ? 'Clover' : 'Marigold' : 'You', points = n => many(n, 'point'), NAME = r => deck.called(r), plural = r => r === 5 ? 'sixes' : `${{ 0: 'aces', 10: 'jacks', 11: 'queens', 12: 'kings' }[r] || ['', 'twos', 'threes', 'fours', 'fives', '', 'sevens', 'eights', 'nines', 'tens'][r]}`;
/** What a set or run is called: "three sevens", "4 to 7 of hearts". */
const named = m => suit(m[0]) === suit(m[1]) ? `${NAME(rank(m[0]))} to ${NAME(rank(m[m.length - 1]))} of ${deck.SUITS[suit(m[0])]}` : `${m.length > 3 ? 'four' : 'three'} ${plural(rank(m[0]))}`;
/** The set or run that a card would become part of, if any */
const joins = (H, c) => { const E = [...H, c], D = drops(E), i = D.reduce((b, v, k) => k < H.length && v < D[b] ? k : b, 0); return split(E.filter((q, k) => k !== i)).melds.find(m => m.includes(c)); };
const pals = (H, c) => H.filter(q => q !== c && (rank(q) === rank(c) || suit(q) === suit(c) && Math.abs(q - c) < 3)).length;
const best = (p, s) => s.pts[0] === s.pts[1] ? s.res && s.res.who : s.pts[0] > s.pts[1] ? 0 : 1;
/** What the result of a hand was, in a sentence or two */
function tale(p, s) {
  const R = s.res; if (R.who < 0) return 'The stack is almost gone, so nobody wins this hand.'; const x = R.x, X = who(p, x), Y = who(p, 1 - x), me = X === 'You', W = who(p, R.who), has = q => q === 'You' ? 'have' : 'has';
  if (R.kind === 'gin') return `${X} ${has(X)} nothing left over: gin! ${W} get${W === 'You' ? '' : 's'} ${R.pts} points: ${GIN} for gin, and ${R.b.left} that ${Y === 'You' ? 'you have' : Y + ' has'} left.`;
  if (R.kind === 'under') return `${X} knock${me ? '' : 's'} with ${R.a.left}, but ${Y === 'You' ? 'you have' : Y + ' has'} only ${R.b.left} left. That's an undercut: ${points(R.pts)} for ${W === 'You' ? 'you' : W}!`;
  return `${X} knock${me ? '' : 's'} with ${R.a.left}, and ${Y === 'You' ? 'you have' : Y + ' has'} ${R.b.left} left. That's ${points(R.pts)} for ${W === 'You' ? 'you' : W}.`;
}

/* ---------- The cow, about 2 wide. young = a calf, mood 0 calm, 1 thinking, 2 happy, 3 sad ---------- */
const moo = (c, young, x, y, z, mood) => sprite(c, `rucow${young}-${mood}`, [-1.35, -1.2, 2.7, 2.4], x, y, z, k => {
  const E = (a, b, w, h, f, r = 0) => { k.fillStyle = f; k.beginPath(); k.ellipse(a, b, w, h, r, 0, TAU); k.fill(); }, coat = young ? '#c98d52' : '#fffaf0', spot = young ? '#fff3df' : '#7a4a2b', pink = '#f3b5a6'; k.lineCap = k.lineJoin = 'round';
  if (!young) for (const q of [-1, 1]) { k.strokeStyle = '#e6d3a8'; k.lineWidth = .17; k.beginPath(); k.moveTo(q * .36, -.62); k.quadraticCurveTo(q * .78, -.74, q * .72, -1.06); k.stroke(); }
  for (const q of [-1, 1]) { E(q * .92, -.36, .38, .19, q < 0 ? spot : coat, q * .3); E(q * .93, -.35, .24, .1, pink, q * .3); }
  k.fillStyle = coat; k.beginPath(); k.moveTo(-.62, -.4); k.bezierCurveTo(-.6, -.95, .6, -.95, .62, -.4); k.bezierCurveTo(.66, .1, .5, .4, .52, .6); k.lineTo(-.52, .6); k.bezierCurveTo(-.5, .4, -.66, .1, -.62, -.4); k.fill();
  k.save(); k.clip(); if (young) { k.fillStyle = spot; k.beginPath(); k.moveTo(-.14, -1); k.lineTo(.14, -1); k.lineTo(.1, .4); k.lineTo(-.1, .4); k.fill(); } else E(-.42, -.3, .36, .44, spot, .2); k.restore(); E(0, .56, .62, .42, pink); E(-.24, .5, .09, .12, '#c27466', .2); E(.24, .5, .09, .12, '#c27466', -.2);
  for (const q of [-1, 1]) { if (mood === 2 || mood === 3) { k.strokeStyle = '#2a1b14'; k.lineWidth = .08; k.beginPath(); if (mood === 2) k.arc(q * .33, -.14, .13, Math.PI * 1.05, Math.PI * 1.95); else k.arc(q * .33, -.26, .13, .15, Math.PI - .15); k.stroke(); } else { if (!young && q < 0) E(q * .33, -.2, .2, .23, '#fffaf0'); E(q * .33 + (mood === 1 ? .04 : 0), -.18 - (mood === 1 ? .06 : 0), .115, .15, '#2a1b14'); E(q * .33 - .03 + (mood === 1 ? .04 : 0), -.24 - (mood === 1 ? .06 : 0), .04, .05, '#fff'); } }
  k.strokeStyle = '#a65c50'; k.lineWidth = .06; k.beginPath(); if (mood === 3) k.arc(0, .96, .18, Math.PI + .5, TAU - .5); else k.arc(0, .6, mood === 2 ? .26 : .2, .5, Math.PI - .5); k.stroke(); if (young) for (let i = -1; i < 2; i++) { k.strokeStyle = '#a66a34'; k.lineWidth = .12; k.beginPath(); k.moveTo(i * .1, -.78); k.quadraticCurveTo(i * .22, -1, i * .3, -.98); k.stroke(); } else { for (let q = 0; q < 6; q++) E(.42 + Math.cos(q * TAU / 6) * .15, -.72 + Math.sin(q * TAU / 6) * .15, .1, .1, '#ffd84d'); E(.42, -.72, .09, .09, '#b5651d'); }
});

ZOG.add({
  id: 'rummynant', name: 'Rummynant', kind: 'Gin rummy', unit: 'game', noBack: true, tally: true, room: true, noTime: true, trial: { easy: ['h1', 'One hand of gin rummy'], medium: ['h2', 'One hand of gin rummy'], hard: ['h3', 'One hand of gin rummy'] },
  goal: 'Gin rummy with a cow who chews on every move. Collect sets and runs, and knock when hardly anything is left over.',
  theme: { bg: '#1d4650', rise: '#2a5b67', line: '#5d93a0', text: '#f3fbfa', dim: '#bcd9dc', hot: '#ffd45c', ink: '#2a2000' }, art: '',
  rules: ['Everybody gets ten cards. Collect <b>sets</b>, three or four cards of the same rank, and <b>runs</b>, three or more in a row of the same suit. The ace comes before the 2. A green line shows the cards that belong together.', 'On your turn, take the open card or one from the stack, and then throw one out.', 'Cards that aren\'t in a set or run count against you: jacks, queens and kings 10, an ace 1, and the others what it says on them.', 'Is <b>10 or less</b> left over after you throw one out? Then you can <b>knock</b>. Both hands are laid down, and you get the difference.', 'The other side may first add cards to your sets and runs. If they end up with as little as you or less, that\'s an <b>undercut</b>, and they get the difference and 25 points more.', 'Nothing left over at all is <b>gin</b>. That\'s 25 points more, and nobody can add anything.', 'You can\'t throw out the open card you\'ve just taken. When only two cards are left in the stack, nobody wins the hand.', 'The first with 100 points wins, or 50 on Easy.', 'In <b>All or nothing</b> you can\'t knock. Only gin counts.'],
  keys: 'The arrow keys go through your cards and the two piles, and Enter picks one. Space presses the lit button under the table.',
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name || Up(k), info: v.info, head: v.head, luck: true, noTime: true, ...(v.hands ? { unit: 'hand', called: n => `One hand, ${v.name.toLowerCase()} ${n}` } : v.gin ? { called: n => `All or nothing, ${v.name.toLowerCase()} ${n}` } : {}) }])),
  options: [{ key: 'suits', label: 'Sort loose cards by suit', def: false }, { key: 'left', label: 'Show what\'s left over', def: true }, { key: 'four', label: 'A color of its own for every suit', def: false }],
  make: (r, level) => { const V = LV[level]; return { ...(V.wit ? { wit: V.wit } : { duo: 1 }), goal: V.goal || 0, ...(V.hands ? { hands: V.hands } : {}), ...(V.gin ? { gin: 1 } : {}), seed: ZOG.int(r, 1e9) }; }, start: p => fresh(p, 0, [0, 0]),
  won: (p, s) => s.ph === 'end' && (!!p.duo || best(p, s) === 0), lost: (p, s) => s.ph === 'end' && !p.duo && best(p, s) === 1 && (p.hands ? tale(p, s) : `${tale(p, s)} ${who(p, 1)} wins, ${s.pts[1]} to ${s.pts[0]}.`),
  extra: (p, s) => p.hands ? tale(p, s) : `${tale(p, s)} ${p.duo ? `${who(p, best(p, s))} wins` : 'You win'}, ${Math.max(...s.pts)} to ${Math.min(...s.pts)}.`, clock: (p, s) => p.hands ? '' : `Hand ${s.n + 1}`,
  status(p, s, G) {
    if (G && G.say) return G.say; if (s.ph === 'end') return ''; if (s.ph === 'sum') return tale(p, s); if (!p.duo && s.t) return s.say || `${who(p, 1)} is thinking.`; const say = s.say ? s.say + ' ' : '', c = s.pile[s.pile.length - 1];
    if (s.ph === 'first') return `${say}Do you want ${card(c)}? If not, ${s.no ? 'take one from the stack' : `${p.duo ? `player ${2 - s.t}` : who(p, 1)} may have it`}.`; if (s.ph === 'draw') return `${say}${s.only ? 'Take one from the stack.' : 'Take the open card, or one from the stack.'}`; const D = drops(s.h[s.t]), k = Math.min(...D.filter((v, i) => s.h[s.t][i] !== s.took)); return `${say}Throw one out${k <= limit(p) ? k ? `. You can knock with ${k}, too` : '. You have gin' : ''}.`;
  },
  hint(p, s) {
    if (s.ph === 'sum' || s.ph === 'end') return { text: 'This hand is over.', label: '' }; if (!p.duo && s.t) return { text: `Wait for ${who(p, 1)}.`, label: '' }; const x = s.t, H = s.h[x], r = rng(s.turn * 31 + 7), c = s.pile[s.pile.length - 1]; if (s.ph === 'draw' && s.only) return { at: 'stock', label: 'Take one', text: 'Nobody wanted the open card, so take one from the stack.', act: s => draw(s, false) };
    let W = null; if (s.ph === 'drop' || close(s, x)) { W = weigh(r, p, s, x); const t = now(); for (let k = 0; k < 300 && now() - t < 450; k++) W.step(); } const m = W ? W.best() : false;
    if (s.ph !== 'drop') { const j = joins(H, c); return m ? { at: 'pile', label: 'Take it', text: `Take ${card(c)}. ${j ? `It gives you ${named(j)}.` : 'It\'s low, and that keeps your count down.'}`, act: s => draw(s, true) } : { at: 'stock', label: s.ph === 'first' ? 'No, thanks' : 'Take one', text: `${card(c)[0].toUpperCase() + card(c).slice(1)} doesn't get you far. ${s.ph === 'first' ? 'Say no.' : 'Take one from the stack.'}`, act: s => s.ph === 'first' ? refuse(s) : draw(s, false) }; }
    const [q, go] = m, D = drops(H), left = D[H.indexOf(q)], n = pals(H, q); if (go) return { ks: [q], label: left ? 'Knock' : 'Gin!', text: left ? `Throw out ${card(q)} and knock with ${left}. ${s.turn < 8 ? 'It\'s early, so the other hand is most likely still full.' : 'Waiting gets more dangerous every turn.'}` : `Throw out ${card(q)}, and nothing is left over. That's gin!`, act: s => drop(p, s, q, true) };
    return { ks: [q], label: 'Throw it out', text: `Throw out ${card(q)}. ${split(H).loose.includes(q) ? n ? worth(q) > 7 ? 'It might still become something, but it\'s expensive to keep.' : 'Your other cards have better chances.' : `It doesn't go with anything${worth(q) > 7 ? `, and it counts ${worth(q)} against you` : ''}.` : 'You can do without it.'}`, act: s => drop(p, s, q) };
  },
  view(G) {
    G.pad.innerHTML = '<button class="key" disabled>Knock</button>'; const { p, pad } = G, wide = G.tall && G.tall < .97, H = wide ? 7.6 : ZOG.filled(G, 7.4, 8.9, 12.2, 10.4), W = wide ? Math.max(8.4, Math.min(14, H / G.tall)) : 7.4, still = ZOG.still(), BIG = wide ? 1.42 : 1.3, ROW = Math.max(.6, Math.min(1.04, .62 + (H - 9.6) * .3)), rowH = BIG * TALL * (wide ? 1 : 1 + ROW), top = H - rowH - .42, TZ = wide ? 1.55 : Math.min(1.6, 1.25 + Math.max(0, H - 8.9) * .13), mid = (1.95 + top - .5) / 2, PX = [W / 2 - TZ - .22, W / 2 + .22], PY = mid - TZ * TALL / 2;
    const Q = new Map(); let sel = null, held = null, raf = 0, job = null, bar = '', shown = null, backs = []; const S = () => G.s, busy = s => s.ph !== 'sum' && s.ph !== 'end', key = s => `${s.n}.${s.turn}.${s.t}.${s.no}`, cover = s => !!p.duo && busy(s) && shown !== key(s), me = s => p.duo && busy(s) ? s.t : 0, mine = () => { const s = S(); return !G.won && busy(s) && (p.duo ? !cover(s) : !s.t); };
    /** Your cards in order: sets and runs first, and then what's loose. Each group is a list. */
    const sorted = s => { const { melds, loose } = split(s.h[me(s)]); if (G.opt('suits')) loose.sort((a, b) => a - b); return [melds, loose]; };
    /** Where your cards lie: [card, x, y, size, group]. */
    const hand = s => {
      const [M, L] = sorted(s), n = s.h[me(s)].length, rows = wide ? [[...M.map((m, g) => [m, g]), [L, -1]]] : [[], []]; if (!wide) { let k = 0; for (let g = 0; g < M.length; g++) { const r = k && k + M[g].length > 7 ? 1 : 0; rows[r].push([M[g], g]); if (!r) k += M[g].length; } const free = L.slice(), up = Math.max(0, Math.min(free.length, Math.ceil(n / 2) - k)); if (up && !rows[1].length) rows[0].push([free.splice(0, up), -1]); rows[1].push([free, -1]); }
      const out = []; rows.forEach((R, r) => { const F = R.flatMap(([A, g]) => A.map(c => [c, g])), m = F.length; if (!m) return; let gaps = 0; for (let i = 1; i < m; i++) if (F[i][1] !== F[i - 1][1]) gaps++; const G_ = .16, gap = Math.min(BIG * 1.03, (W - .16 - BIG - gaps * G_) / Math.max(1, m - 1)); let x = (W - BIG - gap * (m - 1) - gaps * G_) / 2; const y = H - .06 - BIG * TALL - (rows.length > 1 && !r ? BIG * TALL * ROW : 0); F.forEach(([c, g], i) => { if (i) x += gap + (g !== F[i - 1][1] ? G_ : 0); out.push([c, x, y, BIG, g]); }); }); return out;
    };
    const strip = i => { const x0 = wide ? 4.1 : 3.72, z = wide ? .78 : .66, gap = Math.min(z * .78, (W - .25 - x0 - z) / 10); return [x0 + i * gap, wide ? .3 : .32, z]; }, stock = [PX[0], PY, TZ], pile = [PX[1], PY, TZ];
    /** Slides a card toward its place, a bit every frame. */
    let moving = false; const slide = (c, to) => { const q = Q.get(c); if (!q || still) { Q.set(c, to.slice(0, 3)); return to; } let far = 0; for (let i = 0; i < 3; i++) { const d = to[i] - q[i]; if (Math.abs(d) > .012) { q[i] += d * .24; far = 1; } else q[i] = to[i]; } if (far) moving = true; return q; };
    const face = (c, q, x, y, z) => { c.save(); c.translate(x, y); c.scale(z, z); deck.face(c, suit(q), rank(q), 0, 0, G.opt('four')); c.restore(); }, rear = (c, x, y, z) => { c.save(); c.translate(x, y); c.scale(z, z); deck.rear(c, 0, 0, '#a8562f', '#e0a171'); c.restore(); }, frame = (c, x, y, z, col, w = .09) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.roundRect(x - .02, y - .02, z + .04, z * TALL + .04, .15 * z); c.stroke(); };
    /** Both hands on the table, sorted into sets, runs and what's left. */
    function table(c, s) {
      const R = s.res, y0 = 2.02, h = (H - y0 - .1) / 2, none = R.who < 0; for (const i of [1, 0]) {
        const y = y0 + (i ? 0 : h), T = none ? { ...split(s.h[i]), added: [] } : i === R.x ? R.a : R.b, win = R.who === i, add = !none && i !== R.x ? R.b.added : [], extra = !none && i === R.x ? R.b.added : []; c.fillStyle = win ? '#fdf6dc' : '#dcebe8'; c.beginPath(); c.roundRect(.12, y, W - .24, h - .1, .22); c.fill(); if (win) { c.strokeStyle = '#ffd45c'; c.lineWidth = .09; c.stroke(); }
        caption(c, who(p, i), .4, y + .36, .36, '#1d4650', null, 'left'); caption(c, T.left ? `${T.left} left over` : 'Nothing left over', W - .4, y + .36, .34, T.left ? '#8a3a2a' : '#2e7a3e', null, 'right'); if (add.length) caption(c, `${add.length} added ${i ? 'below' : 'above'}`, W / 2, y + .36, .3, '#2b6fa8', null);
        const L = [...T.melds.map((m, k) => { const plus = extra.filter(e => e[1] === k).map(e => e[0]); return [suit(m[0]) === suit(m[1]) ? [...m, ...plus].sort((a, b) => a - b) : [...m, ...plus], plus, 1]; }), ...(T.loose.length ? [[T.loose, [], 0]] : [])], room = h - .82; let z = 1.36, rows, lap = .62;
        // as big as fits, over one line or two
        for (; ; z -= .04) { rows = [[]]; let x = 0; for (const g of L) { const w = z + z * lap * (g[0].length - 1); if (x && x + w > W - .6) { rows.push([]); x = 0; } rows[rows.length - 1].push([g, w]); x += w + .2; if (w > W - .6) x = 99; } if (z < .5 || rows.length * (z * TALL + .14) < room && rows.every(q => q.reduce((a, b) => a + b[1] + .2, -.2) <= W - .59)) break; }
        const tall = z * TALL + .14; rows.forEach((q, r) => { let x = W / 2 - q.reduce((a, b) => a + b[1] + .2, -.2) / 2; const top = y + .62 + (room - tall * rows.length) / 2 + r * tall; for (const [[A, plus, ok], w] of q) { if (!ok) { c.fillStyle = 'rgba(138,58,42,.18)'; c.beginPath(); c.roundRect(x - .07, top - .06, w + .14, z * TALL + .12, .12); c.fill(); } A.forEach((k, j) => { const a = x + j * z * lap; face(c, k, a, top, z); if (plus.includes(k)) { c.fillStyle = '#3f8fd0'; c.beginPath(); c.roundRect(a + z * .06, top + .03, z * .5, .1, .05); c.fill(); } }); x += w + .2; } });
      }
    }
    const paint = ZOG.sketch(G, W, H, c => {
      const s = S(), t = now(), h = G.hint, over = !busy(s), I = me(s), O = 1 - I, hid = cover(s); moving = false; c.clearRect(0, 0, W, H); const young = p.wit < 2 ? 1 : 0, cx = wide ? 1.2 : .92, cy = .98, cz = wide ? .72 : .64;
      if (!over && !p.duo && s.t) { c.fillStyle = 'rgba(255,212,92,.85)'; c.beginPath(); c.arc(cx, cy, cz * 1.24, 0, TAU); c.fill(); } if (p.duo) { c.fillStyle = O ? '#c98d52' : '#fffaf0'; moo(c, O, cx, cy, cz, 0); } else moo(c, young, cx, cy, cz, over ? s.res.who === 1 ? 2 : s.res.who ? 0 : 3 : s.t ? 1 : 0); caption(c, who(p, O), cx + cz * 1.42, .62, .33, '#f3fbfa', null, 'left'); if (p.goal) caption(c, String(s.pts[O]), cx + cz * 1.42, 1.12, .46, '#ffd45c', null, 'left');
      if (over) { table(c, s); if (p.goal) { caption(c, `You ${s.pts[0]}`.replace('You', p.duo ? 'Player 1:' : 'You:'), W - .3, .62, .36, '#f3fbfa', null, 'right'); if (s.pts[0] < p.goal && s.pts[1] < p.goal) caption(c, `To ${p.goal} points`, W - .3, 1.14, .28, '#bcd9dc', null, 'right'); } return; }
      const n = s.h[O].length; for (let i = 0; i < n; i++) { const [x, y, z] = strip(i); rear(c, x, y, z); }
      // the stack and the open pile
      c.fillStyle = 'rgba(0,0,0,.17)'; c.beginPath(); c.roundRect(PX[0] - .3, PY - .3, TZ * 2 + 1.04, TZ * TALL + .95, .3); c.fill(); const deep = Math.min(4, Math.ceil(s.stock.length / 8)); for (let i = deep; i >= 0; i--) if (s.stock.length) rear(c, stock[0] - i * .035, stock[1] - i * .05, TZ); const P = s.pile; if (P.length > 1) face(c, P[P.length - 2], pile[0], pile[1], TZ); if (P.length) { const q = P[P.length - 1], [x, y, z] = slide(q, pile); if (!Q.has(q)) Q.set(q, pile.slice()); face(c, q, x, y, z); } else { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = .05; c.beginPath(); c.roundRect(pile[0], pile[1], TZ, TZ * TALL, .14); c.stroke(); }
      const my = mine(); if (my && (s.ph === 'draw' || s.ph === 'first')) { if (!s.only && P.length) frame(c, pile[0], pile[1], TZ, h && h.at === 'pile' ? '#fff' : '#ffd45c', h && h.at === 'pile' ? .14 : .09); if (s.ph === 'draw') frame(c, stock[0], stock[1], TZ, h && h.at === 'stock' ? '#fff' : '#ffd45c', h && h.at === 'stock' ? .14 : .09); } caption(c, `${s.stock.length} left`, stock[0] + TZ / 2, PY + TZ * TALL + .33, .28, '#d5e8e8', null); caption(c, 'Open', pile[0] + TZ / 2, PY + TZ * TALL + .33, .28, '#d5e8e8', null);
      // you
      const L = split(s.h[I]), low = s.ph === 'drop' && my ? Math.min(...drops(s.h[I]).filter((v, i) => s.h[I][i] !== s.took)) : L.left; caption(c, who(p, I), .25, top - .02, .33, '#f3fbfa', null, 'left'); if (p.goal) caption(c, String(s.pts[I]), p.duo ? 1.85 : 1.02, top - .03, .44, '#ffd45c', null, 'left'); if (G.opt('left') && !hid) caption(c, low ? `${low} left over` : 'Nothing left over', W - .25, top - .02, .33, low <= limit(p) ? '#a5f0a0' : '#d5e8e8', null, 'right');
      const place = hand(s), marks = new Map(); for (const [q, x, y, z, g] of place) { if (held && held.c === q) continue; const up = sel === q || h && h.ks && h.ks.includes(q), to = slide(q, [x, y - (up ? .26 : 0), z]); if (hid) { rear(c, ...to); continue; } face(c, q, ...to); if (g >= 0) { const m = marks.get(g) || [x, x + z, y, 1e9, -1e9]; m[1] = x + z; marks.set(g, m); c.fillStyle = '#3fae5a'; c.beginPath(); c.roundRect(to[0] + z * .1, to[1] + .045, z * .8, .085, .04); c.fill(); } if (up || s.got === q && s.ph === 'drop') frame(c, ...to, up ? '#ffd45c' : '#8fe08a'); }
      if (held) { const [x, y] = [held.x - BIG / 2, held.y - BIG * TALL * .6]; const inside = held.y < top - .3; if (inside) frame(c, pile[0], pile[1], TZ, '#fff', .14); face(c, held.c, x, y, BIG); Q.set(held.c, [x, y, BIG]); }
      backs = backs.filter(b => t < b.t + b.ms); for (const b of backs) { const e = 1 - (1 - Math.max(0, (t - b.t) / b.ms)) ** 2; rear(c, b.a[0] + (b.b[0] - b.a[0]) * e, b.a[1] + (b.b[1] - b.a[1]) * e, b.a[2] + (b.b[2] - b.a[2]) * e); } if (backs.length) moving = true;
    });
    const btn = (k, t, on, off) => `<button class="key${on ? ' on' : ''}" data-k="${k}" style="flex:1" ${off ? 'disabled' : ''}>${t}</button>`, two = (a, b) => `<div style="display:flex;gap:10px">${a}${b}</div>`;
    /** What knocking would leave, with the picked card or the best one */
    const knocks = s => { if (s.ph !== 'drop') return null; const A = s.h[s.t], D = drops(A); let b = -1; A.forEach((c, i) => { if (c !== s.took && D[i] <= limit(p) && (b < 0 || D[i] < D[b] || D[i] === D[b] && worth(c) > worth(A[b]))) b = i; }); const k = A.indexOf(sel); if (k >= 0 && sel !== s.took && D[k] <= limit(p)) b = k; return b < 0 ? null : [A[b], D[b]]; };
    const keep = () => { const s = S(), my = mine(), K = my && knocks(s), t = s.ph === 'sum' ? btn('next', 'Next hand', 1) : cover(s) && !G.won ? btn('show', `I'm player ${s.t + 1}, show my cards`, 1) : s.ph === 'first' ? two(btn('open', 'Take it', my, !my), btn('no', 'No, thanks', 0, !my)) : s.ph === 'draw' ? two(btn('stack', 'From the stack', my && s.only, !my), btn('open', 'The open card', 0, !my || s.only)) : two(btn('out', 'Throw it out', my && sel !== null && sel !== s.took && !(K && !K[1]), !my || sel === null || sel === s.took), btn('knock', K ? K[1] ? `Knock with ${K[1]}` : 'Gin!' : p.gin ? 'Gin!' : 'Knock', K && !K[1] || K && sel === null, !K)); if (t !== bar) pad.innerHTML = bar = t; };
    const run = () => { cancelAnimationFrame(raf); const step = () => { paint(); if (G.alive() && (moving || backs.length)) raf = requestAnimationFrame(step); else cow(); }; step(); }, tell = t => { G.hint = null; G.say = t; G.live(); G.say = ''; };
    const end = s => { if (busy(s)) return; const { who: w, kind } = s.res; setTimeout(() => ZOG.noise(w < 0 ? 'dull' : !p.duo && w ? 'thud' : kind === 'gin' ? 'yay' : 'chime', .7), 250); };
    const take = open => { G.hint = null; G.say = ''; sel = null; G.commit(s => { s.say = ''; const from = open ? pile : stock; draw(s, open); Q.set(s.got, from.slice()); }); ZOG.noise('card'); }, out = (c, knock) => { G.hint = null; G.say = ''; sel = null; G.commit(s => { s.say = ''; drop(p, s, c, knock); end(s); }); ZOG.noise(knock ? 'knock' : 'card'); };
    const press = k => { const s = S(); if (G.won) return; if (k === 'next') { G.hint = null; G.say = ''; Q.clear(); sel = null; G.commit(s => { const n = fresh(p, s.n + 1, s.pts); delete s.res; s.say = ''; Object.assign(s, n); }); ZOG.noise('card'); } else if (k === 'show') { shown = key(s); sel = null; G.live(); } else if (!mine()) return; else if (k === 'open') { if (s.ph !== 'drop' && !s.only) take(true); } else if (k === 'stack') { if (s.ph === 'draw') take(false); } else if (k === 'no') { G.hint = null; G.say = ''; G.commit(s => { s.say = ''; refuse(s); }); ZOG.noise('dull', .5); } else if (k === 'out') { if (sel !== null && sel !== s.took) out(sel); } else if (k === 'knock') { const K = knocks(s); if (K) out(K[0], true); } };
    pad.onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) press(b.dataset.k); };
    /** The cow's turn, slow enough to follow. A tap on the table hurries her along. */
    function cow() {
      const s = S(), k = `${key(s)}.${s.ph}`; if (p.duo || !busy(s) || !s.t || G.won || job && job.s === s && job.k === k) return; const J = job = { s, k }, el = G.el.firstChild, t0 = now(), r = rng(p.seed + s.n * 97 + s.turn * 5 + s.ph.length), c0 = s.pile[s.pile.length - 1], W = p.wit > 3 && !s.only && (s.ph === 'drop' || close(s, 1)) ? weigh(r, p, s, 1) : null, slow = s.ph === 'drop' ? 700 : 620;
      const step = () => {
        if (job !== J || G.s !== s || G.won || G.el.firstChild !== el) return; if (!G.alive()) { if (document.hidden) setTimeout(step, 300); else job = null; return; } if (W && W.n < TRIES[p.wit]) { const q = now(); while (W.n < TRIES[p.wit] && now() - q < 9) W.step(); } if (now() - t0 < (J.rush ? 0 : slow) || W && W.n < TRIES[p.wit] && now() - t0 < 1500) return setTimeout(step, 16);
        job = null; G.hint = null; G.say = ''; const N = who(p, 1), ph = s.ph, was = s.h[1].slice(); move(r, p, s, p.wit, W); if (ph === 'first') { if (s.ph === 'drop') { s.say = `${N} takes ${card(c0)}.`; if (!still) backs.push({ a: pile, b: strip(9), t: now(), ms: 260 }); } else s.say = `${N} doesn't want it.`; ZOG.noise(s.ph === 'drop' ? 'card' : 'dull', .6); } else if (ph === 'draw') { const open = s.took >= 0; s.say = open ? `${N} takes ${card(c0)}.` : `${N} takes one from the stack.`; if (!still) backs.push({ a: open ? pile : stock, b: strip(9), t: now(), ms: 260 }); ZOG.noise('card', .6); } else { const c = s.pile[s.pile.length - 1]; Q.set(c, strip(was.indexOf(c))); s.say = `${s.say || ''} ${N === who(p, 1) ? 'She' : N} throws out ${card(c)}.`.trim(); ZOG.noise('card', .8); end(s); } G.check();
      }; setTimeout(step, 20);
    }
    const hit = (x, y) => { let r = null; for (const q of hand(S())) if (x >= q[1] && x <= q[1] + q[3] && y >= q[2] - .25 && y <= q[2] + q[3] * TALL) r = q; return r; }, on = (q, x, y) => x > q[0] - .15 && x < q[0] + q[2] + .15 && y > q[1] - .15 && y < q[1] + q[2] * TALL + .15, no = 'You\'ve just taken that one from the open pile, so you can\'t throw it right back.';
    const use = c => { const s = S(); if (!mine()) return; if (s.ph !== 'drop') return tell('First take a card: the open one, or one from the stack.'); if (sel === c) { if (c === s.took) return tell(no); return out(c); } sel = c; G.hint = null; ZOG.noise('card', .5); if (c === s.took) tell(no); else tell(`Tap ${card(c)} once more to throw it out.`); };
    return {
      w: W, h: H, draw() { const s = S(); if (sel !== null && !(mine() && s.ph === 'drop' && s.h[me(s)].includes(sel))) sel = null; keep(); run(); },
      spots: () => { const s = S(); if (!mine()) return []; const L = []; if (s.ph === 'drop') return hand(s).map(([c, x, y, z]) => ({ id: 'c' + c, x, y, w: z * .7, h: z * TALL, say: card(c), go: () => use(c) })); if (s.ph === 'draw') L.push({ id: 'stock', x: stock[0], y: stock[1], w: TZ, h: TZ * TALL, say: 'The stack', go: () => take(false) }); if (!s.only) L.push({ id: 'pile', x: pile[0], y: pile[1], w: TZ, h: TZ * TALL, say: `The open card, ${card(s.pile[s.pile.length - 1])}`, go: () => take(true) }); return L; },
      key(k) { if (k !== ' ') return false; const b = pad.querySelector('button.on:not(:disabled)') || pad.querySelector('button:not(:disabled)'); if (b && (b.classList.contains('on') || S().ph === 'first')) b.click(); return true; },
      tap(x, y) { const s = S(); if (cover(s)) { if (y > top) press('show'); return; } if (!mine()) { if (job) job.rush = true; return; } if (s.ph !== 'drop') { if (on(pile, x, y)) return s.only ? tell('Nobody wanted that one, so take one from the stack.') : take(true); if (on(stock, x, y)) return s.ph === 'draw' ? take(false) : tell(`First decide about ${card(s.pile[s.pile.length - 1])}.`); } else if (sel !== null && on(pile, x, y)) return press('out'); const q = hit(x, y); if (q) return use(q[0]); if (sel !== null) { sel = null; tell(''); } },
      drag(x, y, ax, ay, first) { const s = S(); if (first) { const q = mine() && s.ph === 'drop' && hit(ax, ay); if (!q) { if (mine() && s.ph === 'draw' && y > ay && (on(stock, ax, ay) || on(pile, ax, ay) && !s.only)) take(on(pile, ax, ay)); return true; } held = { c: q[0], x, y }; sel = null; G.hint = null; G.say = ''; } if (held) { held.x = x; held.y = y; run(); } return true; },
      drop(x, y) { if (!held) return; const c = held.c, s = S(); held = null; if (y < top - .3 && mine() && s.ph === 'drop') { if (c === s.took) return tell(no); return out(c); } run(); }
    };
  }
});
ZOG.get('rummynant').parts = { LV, split, drops, dead, layoff, groups, fresh, draw, refuse, drop, move, choose, wants, weigh, limit, close, TRIES, suit, rank, worth, tale };
}
