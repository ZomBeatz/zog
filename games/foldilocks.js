/* Foldilocks: cut a sheet of card into shapes of six squares that each fold up into a box, with nothing left over. Every box is a bed for one bear, or needs a door on two sides across from each other, or there's nothing on the card to go by. */
{
const { int, pick, range } = ZOG, SIX = 6;
/* boxes = how many, w, h = the most the sheet may be across and down, print = what's on it: 1 a bear for every box, 2 two doors for every box, 0 nothing.
   think = [least, most] choices along the way, in doublings, for someone who sees when a leftover bit can't be made into boxes. 0: there's always a square that can only go one way. */
const LV = {
  tiny: { boxes: 2, w: 5, h: 4, print: 1, think: [0, 0] },
  easy: { boxes: 3, w: 5, h: 5, print: 1, think: [0, 0] }, medium: { boxes: 4, w: 5, h: 6, print: 1, think: [0, 1.6] }, hard: { boxes: 6, w: 6, h: 7, print: 1, think: [1, 3] }, expert: { boxes: 8, w: 7, h: 8, print: 1, think: [2.5, 6] }, master: { boxes: 10, w: 8, h: 9, print: 1, think: [4.5, 10] },
  dmedium: { boxes: 4, w: 5, h: 6, print: 2, think: [0, 1] }, dhard: { boxes: 6, w: 6, h: 7, print: 2, think: [0, 3] }, dexpert: { boxes: 8, w: 7, h: 8, print: 2, think: [.9, 9] },
  phard: { boxes: 4, w: 5, h: 6, print: 0, think: [.9, 3] }, pexpert: { boxes: 6, w: 6, h: 7, print: 0, think: [2.5, 7] }
};
/* ---------- Folding: roll a box over the squares and see which side lands on each. 0 and 1 are across from each other, and so are 2 and 3, 4 and 5 ---------- */
const ROLL = [([a, b, n, s, w, e]) => [n, s, b, a, w, e], ([a, b, n, s, w, e]) => [s, n, a, b, w, e], ([a, b, n, s, w, e]) => [w, e, n, s, b, a], ([a, b, n, s, w, e]) => [e, w, n, s, a, b]], WAYS = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // up, down, left, right
/** The side of the box that each square of L = [[x, y]…] becomes, starting from the first. joined = whether two neighbors hang together. */
function sides(L, joined = () => true) {
  const S = L.map(() => null), Q = [0]; S[0] = [0, 1, 2, 3, 4, 5]; for (const i of Q) WAYS.forEach(([a, b], d) => { const j = L.findIndex(c => c[0] === L[i][0] + a && c[1] === L[i][1] + b); if (j >= 0 && !S[j] && joined(i, j)) { S[j] = ROLL[d](S[i]); Q.push(j); } }); return S.map(o => o ? o[1] : -1);
}
/** All the ways that six squares make a box, turned and flipped: 64 of them, each with its sides. */
const NETS = (() => {
  const norm = L => { const a = Math.min(...L.map(c => c[0])), b = Math.min(...L.map(c => c[1])); return L.map(c => [c[0] - a, c[1] - b]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); }; let now = new Map([['', [[0, 0]]]]);
  for (let n = 1; n < SIX; n++) { const next = new Map(); for (const L of now.values()) for (const [x, y] of L) for (const [a, b] of WAYS) if (!L.some(c => c[0] === x + a && c[1] === y + b)) { const q = norm([...L, [x + a, y + b]]); if (new Set(sides(q)).size === q.length) next.set(q.join(';'), q); } now = next; }
  return [...now.values()].map(L => ({ L, f: sides(L), w: 1 + Math.max(...L.map(c => c[0])), h: 1 + Math.max(...L.map(c => c[1])) }));
})();
/* Turned and flipped, those 64 are only 11 different shapes. KIND goes from a shape to its number, and SHAPES has one of each, standing up. */
const spun = L => { const out = []; let now = L; for (let k = 0; k < 8; k++) { now = now.map(([x, y]) => k === 4 ? [-x, y] : [-y, x]); const a = Math.min(...now.map(c => c[0])), b = Math.min(...now.map(c => c[1])); out.push(now.map(c => [c[0] - a, c[1] - b]).sort((p, q) => p[1] - q[1] || p[0] - q[0])); } return out; };
const KIND = new Map(), SHAPES = []; for (const { L } of NETS) if (!KIND.has(L.join(';'))) { const all = spun(L); for (const q of all) KIND.set(q.join(';'), SHAPES.length); SHAPES.push(all.find(q => Math.max(...q.map(c => c[0])) < Math.max(...q.map(c => c[1]))) || L); }
const kindOf = (w, L) => KIND.get(spun(L.map(q => [q % w, Math.floor(q / w)]))[0].join(';')), KINDS = SHAPES.length;
/** Cutting shapes out keeps them. Gives how many of these are new. */
const collect = (R, p, L) => { const had = R.nets = R.nets || {}; let n = 0; for (const c of L) { const k = kindOf(p.w, c); if (k === undefined) continue; if (!had[k]) n++; had[k] = (had[k] || 0) + 1; } return n; }, got = R => Object.keys(R.nets || {}).length;
const beside = (w, h, c) => [c >= w ? c - w : -1, c + w < w * h ? c + w : -1, c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1].filter(q => q >= 0), edge = (a, b) => Math.min(a, b) + ',' + Math.max(a, b);
/** Every place for a box on a sheet of w by h: c = its squares, in order, f = the side each one becomes, e = the edges it folds along. */
const everywhere = (w, h) => { const P = []; for (const N of NETS) for (let y = 0; y + N.h <= h; y++) for (let x = 0; x + N.w <= w; x++) { const c = N.L.map(([a, b]) => (y + b) * w + x + a), e = []; for (const a of c) for (const b of c) if (b > a && (b === a + w || b === a + 1 && b % w)) e.push(edge(a, b)); P.push({ c, f: N.f, e }); } return P; };
/** Whether what's printed on these squares is right for one box. */
const printed = (print, m, c, f) => { if (!print) return true; const M = c.filter(q => m[q]); return M.length === print && (print < 2 || (f[c.indexOf(M[0])] ^ 1) === f[c.indexOf(M[1])]); };
/** Up to so many ways to use up the whole sheet, or null when that's too much work. */
function answers(on, P, most, work = 4000) {
  const of = on.map(() => []), used = new Uint8Array(on.length), way = [], A = []; P.forEach(p => p.c.forEach(q => of[q].push(p))); let steps = 0, over = false;
  const go = () => { if (A.length >= most || over) return; if (++steps > work) { over = true; return; } let best = null; for (let c = 0; c < on.length; c++) if (on[c] && !used[c]) { const t = []; for (const p of of[c]) if (p.c.every(q => !used[q])) { t.push(p); if (best && t.length >= best.length) break; } if (!best || t.length < best.length) best = t; if (!best.length) return; if (best.length < 2) break; } if (!best) { A.push(way.slice()); return; } for (const p of best) { for (const q of p.c) used[q] = 1; way.push(p); go(); way.pop(); for (const q of p.c) used[q] = 0; } };
  go(); return over ? null : A;
}
/** The square with the fewest sensible places for a box: { c, L: those places }. Sensible: it leaves no loose bit whose squares can't be shared out in sixes. */
function tightest(w, h, on, P, slits) {
  const fine = p => { const s = new Uint8Array(on.length); for (const q of p.c) s[q] = 1; for (let c = 0; c < on.length; c++) if (on[c] && !s[c]) { const Q = [c]; s[c] = 1; for (const q of Q) for (const z of beside(w, h, q)) if (on[z] && !s[z] && !slits.has(edge(q, z))) { s[z] = 1; Q.push(z); } if (Q.length % SIX) return false; } return true; };
  const of = on.map(() => []); for (const p of P) if (fine(p)) for (const q of p.c) of[q].push(p); let c = -1; on.forEach((v, q) => { if (v && (c < 0 || of[q].length < of[c].length)) c = q; }); return { c, L: c < 0 ? [] : of[c] };
}
const alike = (a, b) => a.length === b.length && a.every(q => b.includes(q));
/** How many choices there are along the way, in doublings. */
function thinking(w, h, on, P, T, slits) { let left = T, n = 0; on = on.slice(); while (left.length) { const { c, L } = tightest(w, h, on, P, slits), p = left.find(p => p.c.includes(c)); n += Math.log2(L.length || 1); left = left.filter(o => o !== p); for (const q of p.c) on[q] = 0; P = P.filter(o => !o.c.some(q => p.c.includes(q))); } return n; }
/* Short lessons: a title, what it's about, what's on the squares (1 a bear, 2 doors), and the sheet with a letter for each box. Capitals have the bear or a door. */
const LESSONS = [
  ['Six squares, one box', 'Every box has six sides, so every shape has six squares. Drag over all of them, and go back over your own squares to reach the arms.', 1, ['.a..', 'aaaA', '.a..']],
  ['Every bear gets a box', 'Two bears, so two boxes. Drag over six squares with one bear in them.', 1, ['a....', 'AaaaB', 'abbbb', '...b.']],
  ['Four in a row', 'Four in a row with one square on each side always folds, wherever those two are.', 1, ['....B', 'abbbb', 'aAaab', '.a...']],
  ['Three in the middle', 'Three in a row can fold too: with two on one side of it, and one on the other.', 1, ['.bb..', '.aBbb', '.aaAb', '...aa']],
  ['Stairs', 'Two, two and two in steps make a box. So do three and three.', 1, ['..aa.', '.Aa..', 'aabbb', 'bbB..']],
  ['What never folds', 'Four in a block never fold, and nor do five in a row. Watch out for the blocks here.', 1, ['.b...', '.bba.', 'bbaa.', 'BaA..', '.a...']],
  ['Doors across from each other', 'Every box needs two doors, on sides across from each other. In a straight strip, that\'s two squares apart.', 2, ['..A..', 'aaaaB', '.Abbb', '.bB..']]
], LEARN = ZOG.lessons(LESSONS.map(q => q[0]));
const lesson = n => { const [, , print, G] = LESSONS[n], w = G[0].length, h = G.length, a = [...G.join('')], id = v => v.toLowerCase().charCodeAt() - 97, T = range(Math.max(...a.filter(v => v !== '.').map(id)) + 1).map(i => range(w * h).filter(q => a[q] !== '.' && id(a[q]) === i)); return { lesson: n, w, h, on: a.map(v => +(v !== '.')), m: range(w * h).filter(q => /[A-Z]/.test(a[q])), cuts: [], T, print, think: 0 }; };
const sheets = new Map();
async function make(r, level, breathe, num = 1) {
  if (level === 'learn') return lesson((num - 1) % LESSONS.length);
  if (BELT[level]) return { belt: level, v: 2, seed: int(r, 1e9), ...(BELT[level].goal ? {} : { endless: true }) };
  if (level === 'free') return { w: 6, h: 6, on: Array(36).fill(1), m: [], cuts: [], T: [], print: 0, free: 1 };
  const { boxes, w, h, print, think } = LV[level], id = w + 'x' + h; if (!sheets.has(id)) sheets.set(id, everywhere(w, h)); const all = sheets.get(id); let best = null;
  for (let t = 0; t < 60 / boxes; t++) { if (breathe) await breathe(); // lay boxes snugly against each other, a few times over, and keep the tidiest sheet
    const on = Array(w * h).fill(0), T = []; for (let i = 0; i < boxes; i++) { let top = []; for (const p of all) if (p.c.every(q => !on[q])) { let n = 0; for (const q of p.c) { const B = beside(w, h, q); n += 4 - B.length; for (const z of B) n += on[z]; } if (!i || n) top.push([n + r() * 4, p]); } if (!top.length) break; top = top.sort((a, b) => b[0] - a[0]).slice(0, 3); const p = pick(r, top)[1]; T.push(p); for (const q of p.c) on[q] = 1; }
    if (T.length < boxes) continue; let snug = 0; on.forEach((v, q) => { if (v) for (const z of beside(w, h, q)) snug += on[z]; }); if (!best || snug > best.snug) best = { on, T, snug };
  }
  if (!best) return null; const { on, T } = best, here = all.filter(p => p.c.every(q => on[q])), hinge = new Set(T.flatMap(p => p.e)), mine = p => T.some(o => alike(o.c, p.c));
  for (let t = 0; t < 12; t++) { if (breathe) await breathe();
    const m = {}; if (print) for (const p of T) { const a = int(r, SIX); m[p.c[a]] = 1; if (print > 1) m[p.c[p.f.indexOf(p.f[a] ^ 1)]] = 1; }
    let P = here.filter(p => printed(print, m, p.c, p.f)), one = false; const slits = new Set();
    for (let k = 0; k < boxes * 2 + 2; k++) { const A = answers(on, P, 2); if (A && A.length === 1) { one = true; break; } const L = (A ? A.find(S => S.some(p => !mine(p))) : P).filter(p => !mine(p)).flatMap(p => p.e).filter(e => !hinge.has(e)); if (!L.length) break; const e = pick(r, L); slits.add(e); P = P.filter(p => !p.e.includes(e)); } // a slit in the card rules out another answer
    if (!one || slits.size > boxes) continue; const n = thinking(w, h, on, P, T, slits); if (n < think[0] - 1e-9 || n > think[1] + 1e-9) continue;
    const X = range(w * h).filter(q => on[q]).map(q => q % w), Y = range(w * h).filter(q => on[q]).map(q => Math.floor(q / w)), x = Math.min(...X), y = Math.min(...Y), W = Math.max(...X) - x + 1, H = Math.max(...Y) - y + 1, to = q => (Math.floor(q / w) - y) * W + q % w - x; // cut off empty rows and columns
    return { w: W, h: H, on: range(W * H).map(q => on[(Math.floor(q / W) + y) * w + q % W + x]), m: Object.keys(m).map(q => to(+q)), cuts: [...slits].map(e => e.split(',').map(q => to(+q))), T: T.map(p => p.c.map(to)), print, think: Math.round(n * 10) / 10 };
  } return null;
}
/* ---------- What's on the table now: s.b = the pieces cut out so far, each a list of squares ---------- */
const memo = new WeakMap(), info = p => { if (!memo.has(p)) { const slits = new Set(p.cuts.map(e => edge(...e))), m = {}; for (const q of p.m) m[q] = 1; memo.set(p, { slits, m, P: null }); } return memo.get(p); };
const places = p => { const I = info(p); return I.P = I.P || everywhere(p.w, p.h).filter(o => o.c.every(q => p.on[q]) && !o.e.some(e => I.slits.has(e)) && printed(p.print, I.m, o.c, o.f)); };
const hangs = (p, a, b) => beside(p.w, p.h, a).includes(b) && !info(p).slits.has(edge(a, b));
/** How a piece folds: { full, ok, clash: squares that land on the same side, wrong: why it still won't do }. */
function look(p, L) { if (L.length < SIX) return { full: false, ok: false }; const f = sides(L.map(q => [q % p.w, Math.floor(q / p.w)]), (i, j) => hangs(p, L[i], L[j])), clash = L.filter((q, i) => f.some((v, j) => j !== i && v === f[i])); if (clash.length) return { full: true, ok: false, clash }; const { m } = info(p), n = L.filter(q => m[q]).length; return printed(p.print, m, L, f) ? { full: true, ok: true, f } : { full: true, ok: false, wrong: p.print < 2 ? n ? `That folds, but it has ${n} bears in it. Every bear wants a box alone.` : 'That folds, but there\'s no bear in it.' : n !== 2 ? `That folds, but it has ${n === 1 ? 'one door' : n ? n + ' doors' : 'no doors'}. Every box needs two.` : 'That folds, but its doors aren\'t across from each other.' }; }
const done = (p, s) => s.b.filter(L => look(p, L).ok);
/** Which squares of a piece end up on the same side, with a letter for each side: { square: 'A' }. */
function twins(p, L) { const f = sides(L.map(q => [q % p.w, Math.floor(q / p.w)]), (i, j) => hangs(p, L[i], L[j])), seen = [], out = {}; L.forEach((q, i) => { if (!f.some((v, j) => j !== i && v === f[i])) return; let k = seen.indexOf(f[i]); if (k < 0) k = seen.push(f[i]) - 1; out[q] = 'ABC'[k]; }); return out; }
/** What the practice board has to say about the last shape. */
function tried(p, s, R) {
  const n = R ? got(R) : 0, L = s.b[s.b.length - 1]; if (!L) return `Draw six squares that hang together, and see if they fold. You've found ${n} of the ${KINDS} shapes that do.`; if (L.length < SIX) return `${ZOG.many(SIX - L.length, 'more square', 'more squares')} to go.`; const k = look(p, L); if (k.ok) return `That folds into a box! You've found ${n} of the ${KINDS} shapes that do.`;
  const t = Object.values(twins(p, L)), m = new Set(t).size; return m > 1 ? 'That doesn\'t fold into a box. Squares with the same letter would end up on the same side. Tap one to take it out.' : `That doesn't fold into a box. The ${t.length > 2 ? 'squares' : 'two squares'} marked A would end up on the same side. Tap one to take it out.`;
}
function hint(p, s) {
  if (p.free) return { text: 'Try a strip of four with one square on each side of it. It always folds, wherever those two are, and that\'s good for six of the eleven shapes.' };
  const out = L => s => { s.b = s.b.filter(o => !alike(o, L)); }, right = L => p.T.some(t => L.every(q => t.includes(q)));
  for (const L of s.b) if (!right(L)) { const k = look(p, L); return { text: k.ok ? 'This one folds, but then the rest of the card can\'t all be boxes.' : k.clash ? 'These six don\'t fold into a box. The red squares would land on the same side.' : k.wrong || 'These squares don\'t belong to the same box.', q: L, bad: true, label: k.ok ? 'Unfold it' : 'Put it back', act: out(L) }; }
  const on = p.on.slice(), gone = done(p, s); for (const L of gone) for (const q of L) on[q] = 0; const { c, L } = tightest(p.w, p.h, on, places(p).filter(o => o.c.every(q => on[q])), info(p).slits), t = p.T.find(t => t.includes(c));
  return { nudge: { c, text: `Look at the ringed square. ${L.length < 2 ? 'There\'s only one box it can still be part of.' : 'There aren\'t many boxes it can still be part of.'}` }, text: L.length < 2 ? 'Look at the ringed square. Only one box can use it without leaving scraps behind.' : `Look at the ringed square. ${L.length === 2 ? 'Two' : L.length < 10 ? ['Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][L.length - 3] : 'Many'} boxes could use it, but only this one works out in the end.`, q: t, c, label: 'Cut it out', act: s => { s.b = s.b.filter(o => !o.some(q => t.includes(q))); s.b.push(t.slice()); } };
}
/* ---------- The moving belt. A long strip of card slides toward the bin, and you cut boxes out of it while it goes by. ----------
   goal = how many boxes to fold, sec = how many seconds a row takes, bin = how many scraps fit, aim = the memo dims the shapes a piece can't become anymore, every = each shape counts once.
   calm = how close to the bin the next box has to be, in rows, for the belt to slow down to that pace.
   show = the next box is outlined on the card: 1 always, 2 with a switch that starts out on, 3 with one that starts out off.
   lump = how many boxes hang together in a bit of card, or 0 for one long strip, with a hole now and then. Whatever it is, all of it can be used up: the strip is laid out of boxes. */
const BELT = {
  bstart: { goal: 5, sec: 8, bin: 24, lump: 1, aim: 1, calm: 3.4, show: 1 }, beasy: { goal: 10, sec: 9, bin: 30, lump: 2, aim: 1, calm: 3.8, show: 1 }, bmedium: { goal: 14, sec: 8.5, bin: 36, lump: 3, aim: 1, calm: 3.4, show: 2 },
  bhard: { goal: 20, sec: 6.6, bin: 36, lump: 0, hole: .8, calm: 3, show: 3 }, bexpert: { goal: 30, sec: 4.8, bin: 30, lump: 0, hole: 1.1, calm: 2.8 }, bevery: { goal: KINDS, sec: 6.5, bin: 40, lump: 0, hole: 1, every: 1, calm: 3, show: 3 },
  bfree: { goal: 0, sec: 6.5, bin: 30, lump: 0, hole: 1, calm: 3 }
}, OLD = { // belts that were begun before the levels changed go on as they were
  bstart: { goal: 5, bin: 24, lump: 1 }, beasy: { goal: 10, bin: 30, lump: 2 }, bmedium: { goal: 16, bin: 36, lump: 0, hole: .8 }, bhard: { goal: 24, bin: 30, lump: 0, hole: 1.2 }, bexpert: { goal: 36, bin: 24, lump: 0, hole: 1.8 }, bevery: { goal: KINDS, bin: 36, lump: 0, hole: 1.2, every: 1 }, bfree: { goal: 0, bin: 30, lump: 0, hole: 1 }}, WIDE = 5, TREAT = 2;
const B_ = p => p.v ? BELT[p.belt] : { ...BELT[p.belt], ...OLD[p.belt] };
const KINDS_OF = NETS.map(N => KIND.get(N.L.join(';')));
const strips = new Map();
/** The card of one belt: at(row) = the pieces of its five squares, or -1 where there's no card. L = the boxes it was laid out of, { c: [[x, row]…], k, low, top }. It's made as far as it's needed. */
function strip(p) {
  const id = p.seed + p.belt + (p.v || ''); if (strips.has(id)) return strips.get(id); if (strips.size > 5) strips.clear();
  const V = B_(p), r = ZOG.rng(p.seed); let R = [], L = [], done = 0, seen = Array(KINDS).fill(0); const row = y => { while (R.length <= y) R.push(Array(WIDE).fill(-2)); return R[y]; }; // -2 = not decided yet
  /** Lays a box over square x, y. Shapes that haven't come by much go first (rather a hole than the same one again and again), and it stays low and doesn't cut off bits that are too small to use. */
  const lay = (x, y, from) => {
    const all = []; NETS.forEach((N, n) => { for (const [a, b] of N.L) { const X = x - a, Y = y - b; if (X < 0 || X + N.w > WIDE || Y < from || N.L.some(([i, j]) => row(Y + j)[X + i] !== -2)) continue; all.push([seen[KINDS_OF[n]] * 1.2 + (Y + N.h - y) * .7 + r() * 4, N.L.map(([i, j]) => [X + i, Y + j]), KINDS_OF[n]]); } });
    if (!all.length) return false; const [, c, k] = all.reduce((a, b) => b[0] < a[0] ? b : a); if (!V.lump && seen[k] > Math.min(...seen) + 1 && r() < .7) return false; seen[k]++; for (const [i, j] of c) R[j][i] = L.length; const Y = c.map(q => q[1]); L.push({ c, k, low: Math.min(...Y), top: Math.max(...Y) }); return true;
  };
  const lump = () => { // a bit of card on its own, with a gap after it
    const from = done, n = L.length; for (let i = 0; i < V.lump; i++) { let spot = [Math.floor(r() * WIDE), from]; if (i) { const S = L.slice(n).flatMap(o => o.c).flatMap(([x, y]) => WAYS.map(([a, b]) => [x + a, y + b])).filter(([x, y]) => x >= 0 && x < WIDE && y >= from && row(y)[x] === -2); spot = S.sort((a, b) => a[1] - b[1])[Math.floor(r() * Math.min(3, S.length))]; } for (let t = 0; t < 9 && !lay(spot[0], spot[1], from); t++) spot = [Math.floor(r() * WIDE), from]; }
    done = Math.max(...L.slice(n).map(o => o.top)) + 2; for (let y = from; y < done; y++) R[y] = row(y).map(v => v === -2 ? -1 : v);
  };
  const some = () => { // the next few boxes of a long strip, tried a few ways: the one with the fewest holes and the most different shapes stays
    const was = [R.map(v => v.slice()), L.length, done, seen.slice()]; let best = null;
    for (let t = 0; t < 14; t++) {
      R = was[0].map(v => v.slice()); L.length = was[1]; done = was[2]; seen = was[3].slice(); let holes = 0; while (L.length < was[1] + 5) { const x = row(done).indexOf(-2); if (x < 0) { done++; continue; } if (!lay(x, done, done)) { R[done][x] = -1; holes++; } }
      const top = range(WIDE).map(x => { let y = R.length - 1; while (y >= 0 && R[y][x] === -2) y--; return y; }), cost = holes * V.hole + (Math.max(...top) - Math.min(...top)) * .5 + (Math.max(...seen) - Math.min(...seen)) * .9; if (!best || cost < best.cost) best = { cost, R, L: L.slice(was[1]), done, seen };
    } ({ R, done, seen } = best); L.length = was[1]; L.push(...best.L);
  };
  const o = { L, at: y => { while (done <= y + 6) V.lump ? lump() : some(); return R[y]; } }; strips.set(id, o); return o;
}
const cellAt = (p, s, x, y) => x >= 0 && x < WIDE && y >= 0 && strip(p).at(y)[x] >= 0 && y >= Math.ceil(s.off - .5) && !s.cut.includes(y * WIDE + x), joins_ = (a, b) => Math.abs(a - b) === WIDE || Math.abs(a - b) === 1 && Math.floor(a / WIDE) === Math.floor(b / WIDE);
/** The lowest square that's still on the belt, as a row. */
const lowest = (p, s) => { for (let y = Math.max(0, Math.ceil(s.off - .5)); ; y++) for (let x = 0; x < WIDE; x++) if (cellAt(p, s, x, y)) return y; };
/** The shapes that a few squares can still become. */
const could = (L, w = WIDE) => { const out = new Set(); if (!L.length) return out; const q = L.map(c => [c % w, Math.floor(c / w)]); NETS.forEach((N, n) => { if (out.has(KINDS_OF[n])) return; for (const [a, b] of N.L) { const dx = a - q[0][0], dy = b - q[0][1]; if (q.every(([x, y]) => N.L.some(c => c[0] === x + dx && c[1] === y + dy))) { out.add(KINDS_OF[n]); return; } } }); return out; };
const kindIn = L => KIND.get(spun(L.map(c => [c % WIDE, Math.floor(c / WIDE)]))[0].join(';'));
/** Which shape is worth three: one that's coming up whole, so it can always be done. */
function wish(p, s) { const S = strip(p); if (B_(p).every || B_(p).goal === 5) return; if (s.star >= 0 && s.off < s.till) return; S.at(Math.ceil(s.off) + 14); const L = S.L.filter(o => o.low > s.off + 2.5 && o.low < s.off + 9 && o.k !== s.star && o.c.every(([x, y]) => !s.cut.includes(y * WIDE + x))); if (!L.length) return; const o = L[(p.seed + s.n * 7 + Math.round(s.off)) % L.length]; s.star = o.k; s.till = o.low + 1; }
const roll = p => { const s = { off: 0, v: 0, cut: [], at: [], n: 0, bin: 0, k: Array(KINDS).fill(0), mine: Array(KINDS).fill(0), star: -1, till: 0, t: 0, fx: [], over: 0, done: 0, all: 0 }; wish(p, s); return s; };
/** What can still be done with the card in reach: P = every box that could be cut out of it, use = the squares that are part of one. The others are scraps already. */
const REACH = 9, uses = new WeakMap();
function usable(p, s) {
  const a = Math.ceil(s.off - .5), id = `${a}|${s.cut.length}|${s.cut[s.cut.length - 1] || 0}|${s.n}`, had = uses.get(s); if (had && had.id === id) return had; const P = [], use = new Set(), on = range(REACH + 4).map(j => range(WIDE).map(x => cellAt(p, s, x, a + j)));
  NETS.forEach((N, n) => { for (let j = 0; j < REACH; j++) for (let x = 0; x + N.w <= WIDE; x++) if (N.L.every(([u, v]) => on[j + v] && on[j + v][x + u])) { const c = N.L.map(([u, v]) => (a + j + v) * WIDE + x + u); P.push({ c, k: KINDS_OF[n], low: a + j, top: a + j + N.h - 1, mid: a + j + N.L.reduce((n, q) => n + q[1], 0) / SIX }); for (const q of c) use.add(q); } });
  const got = { id, a, P, use }; uses.set(s, got); return got;
}
/** The box to point out: the lowest one that the card was laid out with, or else the one that leaves the fewest loose ends. L = squares it should share as much as it can with. */
function tip(p, s, L) {
  const U = usable(p, s), seen = s.off + REACH - 1.5, P = U.P.filter(o => o.top < seen); if (!P.length) return null; const S = strip(p), cut = new Set(s.cut), same = o => L ? o.c.filter(q => L.includes(q)).length : 0; if (L) { const m = Math.max(...P.map(same)); return m > 2 ? P.filter(o => same(o) === m).reduce((a, b) => b.low < a.low ? b : a) : null; }
  const V = B_(p), laid = S.L.filter(o => o.low >= U.a && o.top < seen && !(V.every && s.k[o.k])).map(o => ({ c: o.c.map(([x, y]) => y * WIDE + x), k: o.k, low: o.low, top: o.top })).filter(o => o.c.every(q => !cut.has(q))); if (laid.length) return laid.reduce((a, b) => b.low < a.low ? b : a);
  const loose = o => { let n = 0; for (const q of o.c) for (const d of [1, -1, WIDE, -WIDE]) { const z = q + d; if ((d === 1 || d === -1) && Math.floor(z / WIDE) !== Math.floor(q / WIDE)) continue; if (!o.c.includes(z) && U.use.has(z)) n++; } return n + (o.low - U.a) * 1.5 + (V.every && s.k[o.k] ? 9 : 0); }; return P.reduce((a, b) => { const n = loose(b); return !a || n < a[1] ? [b, n] : a; }, null)[0];
}
/** The squares a few that you've cut can go on to, and still end up as a box. */
const onward = (p, s) => { const out = new Set(); for (const o of usable(p, s).P) if (s.at.every(q => o.c.includes(q))) for (const q of o.c) if (!s.at.includes(q) && s.at.some(z => joins_(z, q))) out.add(q); return out; };
/** How fast the belt goes, in rows a second. It takes its time while there's a box to cut close to the bin, and hurries on when there isn't. A leftover that's no use to anyone doesn't hold it up. */
const speed = (p, s) => { const V = B_(p), v = 1 / (V.goal ? V.sec : Math.max(3, V.sec - s.n * .05)); if (s.at.length) return v; let low = s.off + 9; for (const o of usable(p, s).P) low = Math.min(low, o.mid); return v * Math.min(V.sec * 2.2, 1 + 5 * Math.max(0, low - s.off - V.calm)); };
/** One sixtieth of a second. */
function move(p, s) {
  s.t++; s.fx = s.fx.filter(f => ++f.a < f.for); if (s.over || s.done) { if (s.over) s.over++; else s.done++; return; }
  const to = speed(p, s); s.v += (to - s.v) * .06; const was = Math.ceil(s.off - .5); s.off += s.v / 60; const now = Math.ceil(s.off - .5);
  if (now > was) { const R = strip(p).at(was); for (let x = 0; x < WIDE; x++) if (R[x] >= 0 && !s.cut.includes(was * WIDE + x)) { s.bin++; s.fx.push({ k: 'drop', x, y: was, a: -x * 2, for: 40 }); } s.cut = s.cut.filter(c => c >= now * WIDE); if (s.at.some(c => c < now * WIDE)) s.at = keep(s.at.filter(c => c >= now * WIDE)); if (s.bin >= B_(p).bin) { s.bin = B_(p).bin; s.over = 1; } }
  wish(p, s);
}
/** The biggest part of a piece that hangs together. */
const keep = L => { let best = []; const seen = new Set(); for (const c of L) { if (seen.has(c)) continue; const Q = [c]; seen.add(c); for (const q of Q) for (const z of L) if (!seen.has(z) && joins_(q, z)) { seen.add(z); Q.push(z); } if (Q.length > best.length) best = Q; } return L.filter(c => best.includes(c)); };
/** Six squares are cut. A box if they fold, and otherwise they spring back. */
function snipOut(p, s) {
  const V = B_(p), L = s.at, k = kindIn(L); s.at = []; if (k === undefined) { const f = sides(L.map(c => [c % WIDE, Math.floor(c / WIDE)]), (i, j) => joins_(L[i], L[j])); s.fx = s.fx.filter(o => o.k !== 'bad'); s.fx.push({ k: 'bad', c: L, two: L.filter((q, i) => f.some((v, j) => j !== i && v === f[i])), a: 0, for: 100 }); s.bad = (s.bad || 0) + 1; return false; }
  const star = k === s.star, fresh = !s.k[k], gain = V.every ? +fresh : star ? TREAT : 1; s.k[k]++; s.mine[k]++; s.n += gain; s.cut.push(...L); s.fx.push({ k: 'box', c: L, kind: k, gain, star, a: 0, for: 70 });
  if (star) { s.till = 0; } if (!V.every && s.k.every(Boolean)) { s.k = s.k.map(() => 0); s.bin = 0; s.all++; s.fx.push({ k: 'all', a: 0, for: 130 }); } wish(p, s); if (V.goal && s.n >= V.goal) { s.n = V.goal; s.done = 1; } return true;
}
/** On the levels with a switch, the outlines were on. */
const helped = (p, s) => !!s.help && B_(p).show > 1;
const won = (p, s) => p.belt ? s.done > 72 : !p.free && s.b.length === p.T.length && done(p, s).length === p.T.length, lost = (p, s) => !!p.belt && s.over > 72;
/* ---------- Pictures ---------- */
const INK = '#4a2c12', CARD = '#fffaf0', DOOR = '#a4552b', TINT = ['#8ecdf2', '#f7a8b8', '#a9dc8e', '#c9b1f0', '#ffb98a', '#8fdccb'], DARK = ['#3f8fc4', '#cf6680', '#64a646', '#8a68c9', '#dd7c3e', '#3ea893'];
const bear = sleepy => `<g stroke="${INK}" stroke-width=".035"><circle cx=".24" cy=".29" r=".13" fill="#a8693a"/><circle cx=".76" cy=".29" r=".13" fill="#a8693a"/><circle cx=".5" cy=".52" r=".34" fill="#b97a45"/></g><circle cx=".24" cy=".29" r=".06" fill="#e8b98a"/><circle cx=".76" cy=".29" r=".06" fill="#e8b98a"/><ellipse cx=".5" cy=".62" rx=".17" ry=".13" fill="#f0d0a8"/>${sleepy ? `<path d="M.3.46q.06.06.12 0M.58.46q.06.06.12 0" fill="none" stroke="${INK}" stroke-width=".035" stroke-linecap="round"/>` : `<circle cx=".37" cy=".45" r=".042" fill="${INK}"/><circle cx=".63" cy=".45" r=".042" fill="${INK}"/>`}<ellipse cx=".5" cy=".57" rx=".05" ry=".036" fill="${INK}"/><path d="M.5.6v.05M.44.66q.06.05.12 0" fill="none" stroke="${INK}" stroke-width=".026" stroke-linecap="round"/>`;
const door = `<path d="M.27.86V.45a.23.23 0 0 1 .46 0v.41z" fill="${DOOR}" stroke="${INK}" stroke-width=".045" stroke-linejoin="round"/><circle cx=".62" cy=".6" r=".04" fill="#ffd76a"/>`;
/* A box folding up, or folded. The first square stays on top while the rest bend down around it. Every square is o = its corner, u and v = its sides, n = straight up from it. */
const LEAN = .24, RISE = .44, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
/** The squares L = [[x, y]…] at t from 0 (flat) to 1 (a box), the farthest first: q = three of its corners, tone = which way it faces (0 up, 1 the front, 2 the rest), out = whether it's the outside you see. */
function faces(L, t, size) {
  const a = t * Math.PI / 2, C = Math.cos(a), S = Math.sin(a), F = L.map(() => null), Q = [0], [X, Y] = L[0], k = 1 - (1 - size) * t; F[0] = { o: [0, 0, S], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] };
  for (const i of Q) WAYS.forEach(([x, y], d) => { const j = L.findIndex(c => c[0] === L[i][0] + x && c[1] === L[i][1] + y); if (j < 0 || F[j]) return; const { o, u, v, n } = F[i], turn = (s, k) => add(s.map(q => q * C), n, -S * k), up = (s, k) => add(n.map(q => q * C), s, S * k); // out along s, bending down
    F[j] = d === 3 ? { u: turn(u, 1), v, n: up(u, 1), o: add(o, u) } : d === 2 ? (() => { const w = turn(u, -1); return { u: w, v, n: up(u, -1), o: add(o, w, -1) }; })() : d === 1 ? { u, v: turn(v, 1), n: up(v, 1), o: add(o, v) } : (() => { const w = turn(v, -1); return { u, v: w, n: up(v, -1), o: add(o, w, -1) }; })(); Q.push(j); });
  const flat = q => [X + .5 + (q[0] - .5 + (q[2]) * LEAN - LEAN * t * .5) * k, Y + .5 + (q[1] - .5 - q[2] * RISE + RISE * t * .55) * k], see = [-LEAN, RISE, 1], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return F.map((f, i) => ({ f, i, far: dot(add(add(f.o, f.u, .5), f.v, .5), see), out: dot(f.n, see) > .01 })).sort((a, b) => a.far - b.far).map(({ f, i, out }) => ({ i, out, side: f.n[2] < .7, tone: f.n[2] > .7 ? 0 : f.n[1] > .5 ? 1 : 2, q: [flat(f.o), flat(add(f.o, f.u)), flat(add(f.o, f.v))] }));
}
/** The same as SVG. col = its colors, face(i) = what's on square i. */
const folding = (L, t, col, face, size = .84) => faces(L, t, size).map(({ q: [p, q, z], i, out, tone, side }) => { const M = [q[0] - p[0], q[1] - p[1], z[0] - p[0], z[1] - p[1], p[0], p[1]].map(v => Math.round(v * 1e3) / 1e3); return `<g transform="matrix(${M.join(' ')})"><path d="M0 0H1V1H0z" fill="${out ? col[tone] : col[1]}"/>${out ? face(i, side) : ''}<path d="M0 0H1V1H0z" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>`; }).join('');
/** One of the shapes as a drawing, with a line where it folds. */
const shape = (L, size, ink = INK, fill = CARD) => { const w = Math.max(...L.map(c => c[0])) + 1, h = Math.max(...L.map(c => c[1])) + 1, has = (x, y) => L.some(c => c[0] === x && c[1] === y); return `<svg viewBox="${size ? -.05 : (w - 5) / 2} ${size ? -.05 : (h - 5) / 2} ${size ? w + .1 : 5} ${size ? h + .1 : 5}" ${size ? `width="${(w + .1) * size}mm" height="${(h + .1) * size}mm"` : ''}><path d="${L.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('')}" fill="${fill}"/><path d="${L.map(([x, y]) => (has(x + 1, y) ? `M${x + 1} ${y}v1` : '') + (has(x, y + 1) ? `M${x} ${y + 1}h1` : '')).join('')}" fill="none" stroke="${ink}" stroke-width=".05" stroke-dasharray=".13 .1"/><path d="${L.map(([x, y]) => (has(x - 1, y) ? '' : `M${x} ${y}v1`) + (has(x + 1, y) ? '' : `M${x + 1} ${y}v1`) + (has(x, y - 1) ? '' : `M${x} ${y}h1`) + (has(x, y + 1) ? '' : `M${x} ${y + 1}h1`)).join('')}" fill="none" stroke="${ink}" stroke-width=".08" stroke-linecap="round"/></svg>`; };
const FOOT = '<p class="foot">Made with ZOG, zog.zombeatzmedia.com</p>', all11 = () => `<h1>Eleven ways to fold a box</h1><p>Cut along the solid lines and fold along the dotted ones. Every one of these shapes makes a box, and there are no others.</p><div class="nets">${SHAPES.map(L => shape(L, 15, '#000', '#fff')).join('')}</div>${FOOT}`;
let replay = null; // folds the boxes once more, slowly
const shade = i => [TINT[i], DARK[i], DARK[i]];
/** A piece's squares with the one that should end up on top first: the bear, or a side that puts the doors in sight. */
const topFirst = (L, m, print, f) => { let i = 0; if (print === 1) i = L.findIndex(q => m[q]); if (print === 2) i = L.findIndex(q => !m[q] && f); return [L[Math.max(0, i)], ...L.filter((q, j) => j !== Math.max(0, i))]; };

/* ---------- The memo: all eleven shapes that fold, always in sight ---------- */
const lying = L => { const t = L.map(([x, y]) => [y, x]); return Math.max(...t.map(c => c[0])) >= Math.max(...t.map(c => c[1])) ? t : L; }, sizeOf = L => [1 + Math.max(...L.map(c => c[0])), 1 + Math.max(...L.map(c => c[1]))];
/** Paths for one shape: its squares, the lines it folds along and its edge. */
const lines = L => { const has = (x, y) => L.some(c => c[0] === x && c[1] === y); return [L.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join(''), L.map(([x, y]) => (has(x + 1, y) ? `M${x + 1} ${y}v1` : '') + (has(x, y + 1) ? `M${x} ${y + 1}h1` : '')).join(''), L.map(([x, y]) => (has(x - 1, y) ? '' : `M${x} ${y}v1`) + (has(x + 1, y) ? '' : `M${x + 1} ${y}v1`) + (has(x, y - 1) ? '' : `M${x} ${y}h1`) + (has(x, y + 1) ? '' : `M${x} ${y + 1}h1`)).join('')]; };
const STAR = 'M0-.5L.147-.202.476-.155.238.077.294.405 0 .25-.294.405-.238.077-.476-.155-.147-.202z';
/** Where the shapes go in a space of w by h, in so many rows: { L, x, y, z } each, all drawn at one size. */
function memo_(x, y, w, h, rows, flat) { const per = Math.ceil(KINDS / rows), sw = w / per, sh = h / rows, S = SHAPES.map(flat ? lying : L => L), z = Math.min(...S.map(L => { const [a, b] = sizeOf(L); return Math.min(sw * .86 / a, sh * .84 / b); })); return S.map((L, k) => { const [a, b] = sizeOf(L), i = k % per, j = Math.floor(k / per), wide = j === rows - 1 ? (per - (KINDS - j * per)) * sw / 2 : 0; return { L, z, k, x: x + wide + (i + .5) * sw - a * z / 2, y: y + (j + .5) * sh - b * z / 2, slot: [x + wide + i * sw, y + j * sh, sw, sh] }; }); }

/** Finds room for the memo next to a sheet of w by h: under it or on its right, in as many rows as keep both a good size. */
function beside_(w, h, tall) {
  const size = (a, b) => Math.min(1 / a, tall / b), all = size(w, h); let best = null;
  for (const [under, n] of [[1, 1], [1, 2], [0, 1], [0, 2]]) { const per = Math.ceil(KINDS / n), slot = (under ? w : h) / per, deep = slot * (under ? .82 : 1.18) * n + .12, W = under ? w : w + deep, H = under ? h + deep : h, k = size(W, H), score = Math.min(1, k / all * 1.04) * Math.min(1, slot * (under ? 1 : 1.18) * k / .15) ** .45; if (!best || score > best.score) best = { score, w: W, h: H, L: under ? memo_(0, h + .06, w, deep - .12, n, true) : memo_(w + .06, 0, deep - .12, h, per, true) }; } return best;
}

/* ---------- The belt on the screen. It comes down from the top, or from the left when the phone lies on its side, and the bin is at the end of it. ---------- */
const { sketch, layer, caption, live, stamp, dot, oval, path: P2, near = (v, a, b) => Math.max(a, Math.min(b, v)) } = ZOG;
const BEAR = [[INK, oval(.24, .29, .148)], [INK, oval(.76, .29, .148)], ['#a8693a', oval(.24, .29, .113)], ['#a8693a', oval(.76, .29, .113)], [INK, oval(.5, .52, .358)], ['#e8b98a', oval(.24, .29, .06)], ['#e8b98a', oval(.76, .29, .06)], ['#b97a45', oval(.5, .52, .322)], ['#f0d0a8', oval(.5, .62, .17, .13)], [INK, 'M.3.445l.02-.02q.045.05.085 0l.02.02q-.06.07-.125 0zM.575.445l.02-.02q.045.05.085 0l.02.02q-.06.07-.125 0z'], [INK, oval(.5, .57, .05, .036)], [INK, 'M.44.655q.06.05.12 0l.012.018q-.072.06-.144 0z']];
function beltView(G) {
  const { p } = G, V = B_(p), S = strip(p), wide = !!G.tall && G.tall < 1, M = .22, MEMO = 1.44, room = WIDE + 2 * M; let cur = null, last = null, dead = false, msg = '', until = 0, clock = 0, said = '', begun = G.s.t > 0, begin = 0;
  const W = wide ? near((room + 1.55) / G.tall, 9.5, 15) : room + MEMO + .1, H = wide ? room + 1.55 : ZOG.filled(G, W, 8.4, 12.6, 10.2), END = (wide ? W : H) - 1.42, far_ = Math.ceil(END) + 1; // far_ = how many rows are in sight
  const first = s => Math.ceil(s.off - .5), at = (x, y, off) => wide ? [END - (y - off) - 1, M + x] : [M + x, END - (y - off) - 1], spot = c => [c % WIDE, Math.floor(c / WIDE)];
  /** The square under a finger. deep = only if it's well inside, so that brushing a corner doesn't count. */
  const under = (x, y, deep) => { const s = G.s, a = (wide ? y : x) - M, b = END - (wide ? x : y) + s.off, i = Math.floor(a), j = Math.floor(b); if (i < 0 || i >= WIDE || (wide ? x : y) > END + .6 || deep && (Math.abs(a - i - .5) > .42 || Math.abs(b - j - .5) > .42)) return -1; return cellAt(p, s, i, j) ? j * WIDE + i : -1; };
  const goalAt = wide ? [.85, H - .78] : [room + MEMO / 2, .62], list = wide ? memo_(1.75, room + .3, W - 1.9, 1.2, 1, false) : memo_(room, 1.62, MEMO, H - 1.66, KINDS, true), REC = G.rec || {};
  /** Whether the next box is outlined: always on the first levels, and with a switch on some others. */
  const shows = () => V.show === 1 || V.show > 1 && (REC.lines && REC.lines[p.belt] !== undefined ? !!REC.lines[p.belt] : V.show === 2);
  if (V.show > 1) { const b = document.createElement('button'); b.className = 'key'; const name = () => { b.textContent = shows() ? 'Hide the shapes' : 'Show me the shapes'; b.setAttribute('aria-pressed', shows()); }; name(); b.onclick = () => { REC.lines = REC.lines || {}; REC.lines[p.belt] = shows() ? 0 : 1; if (shows() && G.s.t) G.s.help = 1; name(); ZOG.noise('tap'); G.live(); paint(); }; G.pad.append(b); }
  /* What doesn't move */
  const back = layer(W, H, c => {
    const len = END + .5; c.fillStyle = '#8a5f2a'; if (wide) c.fillRect(0, 0, len, room); else c.fillRect(0, 0, room, len); c.fillStyle = '#b98a45'; if (wide) c.fillRect(0, M * .7, len, room - M * 1.4); else c.fillRect(M * .7, 0, room - M * 1.4, len);
    c.fillStyle = '#ffe9b8'; if (wide) c.fillRect(0, room, W, H - room); else c.fillRect(room, 0, W - room, H); c.fillStyle = '#c89a37'; if (wide) c.fillRect(0, room, W, .05); else c.fillRect(room, 0, .05, H);
  });
  const tone = (s, k) => s.k[k] ? TINT[k % 6] : CARD, notes = layer(W, H, () => {}); let fits = '', memoTag = '';
  const memoOf = (c, s, ok, next) => list.forEach(({ L, x, y, z, k, slot }) => {
    const [a, b, d] = lines(L), star = k === s.star, [X, Y, w, h] = slot; if (star || k === next) { c.fillStyle = k === next ? '#9fdc9a' : '#ffc93c'; c.beginPath(); c.roundRect ? c.roundRect(X + .05, Y + .02, w - .1, h - .04, .14) : c.rect(X + .05, Y + .02, w - .1, h - .04); c.fill(); }
    c.save(); c.globalAlpha = ok && !ok.has(k) ? .2 : 1; c.translate(x, y); c.scale(z, z); c.fillStyle = tone(s, k); c.fill(P2(a)); c.strokeStyle = INK; c.lineWidth = .05; c.setLineDash([.14, .12]); c.globalAlpha *= .6; c.stroke(P2(b)); c.setLineDash([]); c.globalAlpha = ok && !ok.has(k) ? .2 : 1; c.lineWidth = .13; c.stroke(P2(d)); c.restore();
    if (star) { c.save(); c.translate(X + w - .24, Y + .24); c.scale(.42, .42); c.fillStyle = '#d8402a'; c.fill(P2(STAR)); c.restore(); }
    if (s.k[k] && V.every) { c.strokeStyle = '#2f7d32'; c.lineWidth = .09; c.beginPath(); const u = X + w - .34, v = Y + h - .3; c.moveTo(u - .12, v); c.lineTo(u - .02, v + .1); c.lineTo(u + .16, v - .14); c.stroke(); }
  });
  /* The card, as three paths that only change when something is cut or a row goes by */
  let key = '', card = null; const paths = s => {
    const a = first(s), b = Math.floor(s.off) + far_, id = a + '|' + b + '|' + s.cut.length + '|' + (s.cut[s.cut.length - 1] || 0) + '|' + (s === seen); if (id === key && card) return card; key = id; let fill = '', fold = '', rim = ''; const has = (x, y) => cellAt(p, s, x, y);
    for (let y = a; y <= b; y++) for (let x = 0; x < WIDE; x++) if (has(x, y)) { const [X, Y] = at(x, y, 0), D = wide ? [[0, 1, 'l'], [0, -1, 'r'], [-1, 0, 'u'], [1, 0, 'd']] : [[-1, 0, 'l'], [1, 0, 'r'], [0, 1, 'u'], [0, -1, 'd']]; fill += `M${X} ${Y}h1v1h-1z`; for (const [u, v, w] of D) { const d = w === 'l' ? `M${X} ${Y}v1` : w === 'r' ? `M${X + 1} ${Y}v1` : w === 'u' ? `M${X} ${Y}h1` : `M${X} ${Y + 1}h1`; if (!has(x + u, y + v)) rim += d; else if (w === 'r' || w === 'd') fold += d; } }
    return card = [fill, fold, rim].map(d => new Path2D(d));
  };
  let seen = G.s, fix = null; const born = performance.now();
  const cells = (c, L, off, col, edge, thick) => { const T = new Set(L), D = [[-1, 0], [1, 0], [0, -1], [0, 1]]; let a = '', b = ''; for (const q of L) { const [x, y] = spot(q), [X, Y] = at(x, y, off); a += `M${X} ${Y}h1v1h-1z`; for (const [u, v] of D) { const o = L.find(z => { const [i, j] = at(...spot(z), off); return Math.abs(i - X - u) < .01 && Math.abs(j - Y - v) < .01; }); if (o === undefined) b += u ? `M${X + (u > 0)} ${Y}v1` : `M${X} ${Y + (v > 0)}h1`; } } if (col) { c.fillStyle = col; c.fill(new Path2D(a)); } if (edge) { c.strokeStyle = edge; c.lineWidth = thick; c.stroke(new Path2D(b)); } };
  /** A box on its way: it folds up where it was cut, and then flies off to be counted. */
  const boxing = (c, f, off) => {
    const L = f.c.slice().sort((a, b) => f.c.filter(q => joins_(q, b)).length - f.c.filter(q => joins_(q, a)).length), [ox, oy] = at(...spot(L[0]), off), Q = L.map(q => at(...spot(q), off)).map(([x, y]) => [Math.round(x - ox), Math.round(y - oy)]), t = Math.min(1, f.a / 30), e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), u = Math.max(0, (f.a - 38) / (f.for - 38)), w = u * u, z = 1 - .55 * w, [X, Y] = [ox + .5, oy + .5], up = Math.sin(u * Math.PI) * .7; c.save(); c.translate(X + (goalAt[0] - X) * w, Y + (goalAt[1] - Y) * w - up); c.scale(z, z); c.translate(-.5, -.5);
    const col = [TINT[f.kind % 6], DARK[f.kind % 6], DARK[f.kind % 6]]; c.lineWidth = .055; c.strokeStyle = INK;
    for (const { q: [p0, p1, p2], tone, out, i } of faces(Q, e, .92)) { c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.lineTo(p1[0] + p2[0] - p0[0], p1[1] + p2[1] - p0[1]); c.lineTo(...p2); c.closePath(); c.fillStyle = out ? col[tone] : col[1]; c.fill(); c.stroke(); if (!i && out && (f.star || V.every)) stamp(c, BEAR, p0[0] + .04, p0[1] + .04, (p1[0] - p0[0]) * .92); } c.restore();
  };
  const tell = (text, ms = 2600) => { msg = text; until = Date.now() + ms; };
  const paint = sketch(G, W, H, c => {
    const s = G.s, off = s.off; if (s !== seen) { seen = s; key = ''; cur = null; fix = null; } back(c); const live_ = !s.over && !s.done && !G.won;
    let point = null; if (live_ && fix && fix.till > s.t && !s.at.length) { const o = tip(p, s, fix.c); if (o) point = o; else fix = null; } if (live_ && !point && shows() && !s.fx.some(f => f.k === 'bad' && f.a < 60)) { point = tip(p, s); if (point && s.at.length && !s.at.every(q => point.c.includes(q))) point = null; if (s.t) s.help = 1; }
    { c.save(); c.beginPath(); if (wide) c.rect(0, M * .7, END + .5, room - M * 1.4); else c.rect(M * .7, 0, room - M * 1.4, END + .5); c.clip(); c.strokeStyle = 'rgba(74,44,18,.18)'; c.lineWidth = .07; const n = (off * 1) % .8; c.beginPath(); for (let q = n - .8; q < END + .8; q += .8) { if (wide) { c.moveTo(q, 0); c.lineTo(q, room); } else { c.moveTo(0, q); c.lineTo(room, q); } } c.stroke();
      const [fill, fold, rim] = paths(s); c.save(); if (wide) c.translate(off, 0); else c.translate(0, off); c.save(); c.translate(.05, .1); c.fillStyle = 'rgba(74,44,18,.35)'; c.fill(fill); c.restore(); c.fillStyle = CARD; c.fill(fill); c.strokeStyle = INK; c.globalAlpha = .38; c.lineWidth = .035; c.setLineDash([.1, .1]); c.lineDashOffset = .05; c.stroke(fold); c.setLineDash([]); c.globalAlpha = 1; c.lineWidth = .075; c.stroke(rim); c.restore();
      const U = usable(p, s), a0 = first(s), loose = []; for (let y = a0; y < a0 + REACH - 1; y++) for (let x = 0; x < WIDE; x++) if (!U.use.has(y * WIDE + x) && cellAt(p, s, x, y)) loose.push(y * WIDE + x); if (loose.length) cells(c, loose, off, 'rgba(120,100,70,.3)'); // these are scraps already
      if (point) { const u = ZOG.still() ? .5 : .5 + .5 * Math.sin(s.t * .07); cells(c, point.c, off, `rgba(86,190,96,${.26 + .14 * u})`, '#2f7d32', .1); } const on = V.aim && s.at.length && s.at.length < SIX ? onward(p, s) : null; if (on) for (const q of on) { const [X, Y] = at(...spot(q), off); dot(c, '#2f7d32', X + .5, Y + .5, .13); }
      const ok = s.at.length ? could(s.at) : null; if (s.at.length) cells(c, s.at, off, V.aim && !ok.size ? 'rgba(255,139,120,.85)' : 'rgba(120,196,245,.85)', INK, .13);
      for (const f of s.fx) if (f.k === 'bad') { const u = f.a / f.for, sh = ZOG.still() ? 0 : Math.sin(f.a * .9) * .07 * (1 - u); c.save(); c.translate(sh, 0); c.globalAlpha = 1 - u * u; cells(c, f.c, off, '#ffd9cf', '#a02a16', .11); if (f.two) for (const q of f.two) { cells(c, [q], off, '#e4483f', '#a02a16', .06); const [X, Y] = at(...spot(q), off); caption(c, '!', X + .5, Y + .5, .6, '#fff', null); } c.restore(); }
      if (cur && !G.won) { const [X, Y] = at(...cur, off); c.strokeStyle = '#2a6da6'; c.lineWidth = .1; c.strokeRect(X + .08, Y + .08, .84, .84); } c.restore();
    }
    /* The bin, and the scraps on their way into it */
    const n = s.bin / V.bin, hot = n > .75 && !s.over && Math.floor(s.t / 20) % 2; c.fillStyle = 'rgba(59,36,8,.22)'; if (wide) c.fillRect(END + .5, 0, .12, room); else c.fillRect(0, END + .5, room, .12);
    for (const f of s.fx) if (f.k === 'drop' && f.a > 0) { const u = f.a / f.for, [X, Y] = at(f.x, f.y, Math.max(off, f.y + .5)); c.save(); const g = .5 + u * u * 1.1; c.translate(X + .5 + (wide ? g : 0), Y + .5 + (wide ? u * u * .5 : g)); c.rotate(u * (f.x % 2 ? 1.6 : -1.6)); c.globalAlpha = 1 - u * u * u; c.fillStyle = CARD; c.strokeStyle = INK; c.lineWidth = .06; const q = .5 - u * .16; c.fillRect(-q, -q, 2 * q, 2 * q); c.strokeRect(-q, -q, 2 * q, 2 * q); c.restore(); }
    { const x = wide ? END + .62 : .12, y = wide ? .12 : END + .62, w = wide ? .7 : room - .24, h = wide ? room - .24 : .7, col = hot || s.over ? '#d8402a' : '#2a6da6'; c.fillStyle = INK; c.fillRect(x - .05, y - .05, w + .1, h + .1); c.fillStyle = '#6b8fa8'; c.fillRect(x, y, w, h); c.fillStyle = col; if (n) { if (wide) c.fillRect(x, y + h * (1 - n), w, h * n); else c.fillRect(x, y, w * n, h); }
      const t = `${s.bin} of ${V.bin}`; if (wide) { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(Math.PI / 2); caption(c, `Bin  ${t}`, 0, 0, .42, '#fff', INK); c.restore(); } else caption(c, `Bin  ${t}`, x + w / 2, y + h / 2, .44, '#fff', INK); }
    /* The count, and the memo */
    const ok = V.aim && s.at.length ? could(s.at) : null, next = point ? point.k : -1, tag = s.k.map(q => +!!q).join('') + s.star + '|' + next + (ok ? [...ok].sort().join() : '-'); if (tag !== memoTag) { memoTag = tag; } drawMemo(c, tag, s, ok, next); if (wide) caption(c, 'These shapes fold into a box', 1.9, room + .22, .3, '#654716', null, 'left'); else { c.strokeStyle = 'rgba(101,71,22,.3)'; c.lineWidth = .03; c.beginPath(); c.moveTo(room + .15, 1.24); c.lineTo(W - .15, 1.24); c.stroke(); caption(c, 'These fold:', room + MEMO / 2, 1.45, .25, '#654716', null); }
    const pop = s.fx.some(f => f.k === 'box' && f.a > f.for - 12) ? 1.18 : 1; caption(c, s.n, goalAt[0], goalAt[1] - .18, .82 * pop, '#3b2408', null); caption(c, V.goal ? `of ${V.goal}` : s.n === 1 ? 'box' : 'boxes', goalAt[0], goalAt[1] + .4, .36, '#654716', null);
    for (const f of s.fx) if (f.k === 'box') { boxing(c, f, off); if (f.gain !== 1) { const u = f.a / f.for, [X, Y] = at(...spot(f.c[0]), off); c.globalAlpha = 1 - u * u; caption(c, f.gain ? `+${f.gain}` : 'Again', X + .5, Math.max(.55, Y - .1 - u * .8), f.gain ? .8 : .5, f.gain ? '#ffd23f' : '#fff', INK); c.globalAlpha = 1; } }
    const mid = wide ? [END / 2, room / 2] : [room / 2, END * .55], all = s.fx.find(f => f.k === 'all'); if (all) { c.globalAlpha = Math.min(1, (all.for - all.a) / 25); caption(c, 'All eleven shapes!', mid[0], mid[1] - .3, .56, '#ffd23f', INK); caption(c, 'The bin is empty again', mid[0], mid[1] + .35, .4, '#fff', INK); c.globalAlpha = 1; }
    if (s.over) caption(c, 'The bin is full', mid[0], mid[1], .66, '#fff', INK); if (s.done > 40) caption(c, V.every ? 'Every shape!' : 'All folded!', mid[0], mid[1], .7, '#ffd23f', INK);
    if (!go.going && live_ && (begun || !s.t && !s.at.length && !begin)) {
      if (begun) { const [x, y, w, h] = wide ? [END / 2 - 2.7, room / 2 - .75, 5.4, 1.5] : [0, END * .55 - .75, room, 1.5]; c.fillStyle = 'rgba(59,36,8,.86)'; c.fillRect(x, y, w, h); caption(c, 'Paused', x + w / 2, y + .5, .45, '#fff', null); caption(c, 'Touch the card to go on', x + w / 2, y + 1.05, .36, '#ffe39b', null); }
      else { // a shape that folds up into a box, over and over
        const [x, y, w, h] = wide ? [Math.max(.1, END / 2 - 5.4), room / 2 - 1.45, 7.2, 2.9] : [0, Math.max(.2, END * .5 - 4), room, 4.6], t = ZOG.still() ? 0 : (performance.now() - born) / 1e3 % 3.6, u = t < .9 ? 0 : t < 1.9 ? (t - .9) / 1 : t < 3 ? 1 : 1 - (t - 3) / .6, e = u * u * (3 - 2 * u), z = wide ? .62 : .72, X = wide ? x + 1.75 : x + w / 2, Y = wide ? y + h / 2 : y + 1.5; c.fillStyle = 'rgba(59,36,8,.93)'; c.fillRect(x, y, w, h); if (ZOG.still()) c.fillRect(x, y, w, h);
        for (const [X_, e_] of ZOG.still() && !wide ? [[X - 1.3, 0], [X + 1.5, 1]] : [[X, ZOG.still() ? .4 : e]]) { c.save(); c.translate(X_, Y); c.scale(z, z); c.translate(-.5, -.5 - .1 * e_); c.lineWidth = .06; c.strokeStyle = INK; const col = e_ > .02 ? [TINT[2], DARK[2], DARK[2]] : [CARD, CARD, CARD]; for (const { q: [p0, p1, p2], tone, out } of faces([[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1], [0, 2]].map(([i, j]) => [i, j - .0]), e_, .96)) { c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.lineTo(p1[0] + p2[0] - p0[0], p1[1] + p2[1] - p0[1]); c.lineTo(...p2); c.closePath(); c.fillStyle = out ? col[tone] : col[1]; c.fill(); c.stroke(); } c.restore(); }
        const T = wide ? [['Cut out shapes', .46, '#fff'], ['that fold into a box', .46, '#fff'], ['Drag over six squares', .33, '#ffe39b'], [V.show ? 'like the green ones' : 'like the ones below', .33, '#ffe39b']] : [['Cut out shapes that', .46, '#fff'], ['fold into a box', .46, '#fff'], [shows() ? 'Drag over the six green squares' : 'Drag over six squares, like', .33, '#ffe39b'], [shows() ? 'to cut out your first one' : 'any shape on the right', .33, '#ffe39b']]; T.forEach(([q, size, col], i) => caption(c, q, wide ? x + w * .69 : x + w / 2, (wide ? y + .62 : y + 2.95) + [0, .5, 1.03, 1.42][i], size, col, null));
      }
    }
  }, 2);
  const memos = document.createElement('canvas'); let mt = ''; // the memo only changes now and then, so it's drawn on a sheet of its own
  function drawMemo(c, tag, s, ok, next) { const id = tag + c.canvas.width; if (id !== mt) { mt = id; memos.width = c.canvas.width; memos.height = c.canvas.height; const k = memos.getContext('2d'); k.setTransform(c.canvas.width / W, 0, 0, c.canvas.width / W, 0, 0); k.lineCap = k.lineJoin = 'round'; memoOf(k, s, ok, next); } const t = c.getTransform(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(memos, 0, 0); c.setTransform(t); }
  const step = dt => {
    clock += dt; while (clock > 1 / 60) { clock -= 1 / 60; go.mark(); const s = G.s, was = s.bin; move(p, s); if (s.bin > was) ZOG.noise(s.over ? 'crunch' : 'step', .7); if (p.endless && G.rec && s.n > (G.rec.peak || 0)) G.rec.peak = s.n; if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    if (cur && cur[1] < first(G.s)) cur[1] = first(G.s); const s = G.s, t = [s.n, s.bin, s.over > 0, s.done > 0, s.star, msg && Date.now() < until ? msg : ''].join(); if (t !== said) { said = t; G.live(); } go.show(paint, clock);
  };
  const go = live(G, step, () => { drop(); paint(); }, s => [[s, 'off']]), cv_ = G.el.firstChild;
  if (!ZOG.still()) (function idle() { if (!G.el.contains(cv_) || begun || begin || G.s.t) return; if (G.alive()) paint(); requestAnimationFrame(idle); })();
  const wake = () => { if (G.won || G.s.over || G.s.done) return false; if (!go.going) { begin = 1; go.begin(); begun = true; } return true; };
  const cut = () => { const s = G.s; if (s.at.length < SIX) return false; const box = snipOut(p, s), f = s.fx[s.fx.length - (s.fx[s.fx.length - 1].k === 'all' ? 2 : 1)]; key = ''; if (!box) { ZOG.noise('dull'); tell(`No box: the ${f.two && f.two.length === 2 ? 'two ' : ''}red squares would end up on the same side.${V.show ? ' The green shape does fold.' : ' The memo shows what does.'}`, 4200); if (V.show) fix = { c: f.c, till: s.t + 360 }; } else { ZOG.noise(f.star ? 'coin' : 'merge'); if (s.fx.some(f => f.k === 'all' && !f.a)) ZOG.noise('chime'); if (f.star) tell('That was the starred shape, so it counts double.', 1800); else if (V.every && !f.gain) tell('You\'ve already had that shape. The ones without color are still missing.'); } G.live(); return true; };
  /** Another square under the finger. */
  const reach = (c, x, y) => {
    const s = G.s; if (dead || c < 0 || c === last) return; if (s.at.includes(c)) { last = c; return; }
    if (!s.at.some(q => joins_(q, c))) { if (last === null || !s.at.includes(last)) return; const [a, b] = spot(last), [i, j] = spot(c); if (Math.abs(a - i) !== 1 || Math.abs(b - j) !== 1) return; // around a corner: take the square in between that the finger was closest to
      const mids = [[a, j], [i, b]].filter(([u, v]) => cellAt(p, s, u, v)).sort((q, r) => Math.hypot(...at(...q, s.off).map((o, k) => o + .5 - [x, y][k])) - Math.hypot(...at(...r, s.off).map((o, k) => o + .5 - [x, y][k]))); if (!mids.length || s.at.length > SIX - 2) return; s.at.push(mids[0][1] * WIDE + mids[0][0]); }
    s.at.push(c); last = c; if (cut()) { dead = true; last = null; } else ZOG.noise('snip', .5);
  };
  const start_ = c => { const s = G.s; if (!s.at.includes(c) && !s.at.some(q => joins_(q, c))) s.at = []; if (s.at.includes(c)) last = c; else { s.at.push(c); last = c; if (cut()) { dead = true; last = null; } else ZOG.noise('snip', .5); } };
  const drop = () => { dead = false; last = null; };
  return {
    w: W, h: H, step, say: () => Date.now() < until ? msg : '', draw() { paint(); },
    drag(x, y, x0, y0, first) {
      if (first) { drop(); if (!wake()) return true; this.x = x0; this.y = y0; const c = under(x0, y0); if (c >= 0) start_(c); cur = null; } if (G.won || G.s.over || G.s.done) return true;
      const n = Math.ceil(Math.hypot(x - this.x, y - this.y) / .12) || 1; for (let k = 1; k <= n; k++) { const X = this.x + (x - this.x) * k / n, Y = this.y + (y - this.y) * k / n, c = under(X, Y, true); if (last === null && !dead && c >= 0) start_(c); else reach(c, X, Y); } this.x = x; this.y = y; if (!go.going) paint(); return true;
    },
    drop() { drop(); },
    tap(x, y) { drop(); if (!wake()) return; cur = null; const c = under(x, y); this.poke(c); },
    /** One square at a time: another tap takes it out again. */
    poke(c) { const s = G.s; if (c < 0) return; if (s.at.includes(c)) { s.at = keep(s.at.filter(q => q !== c)); ZOG.noise('tap', .6); } else start_(c); drop(); },
    key(k) {
      const D = wide ? { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] } : { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, d = D[k];
      if (d) { const low = first(G.s), top = Math.floor(G.s.off + END) - 1; if (!cur) cur = [2, Math.min(top, low + 2)]; else cur = [near(cur[0] + d[0], 0, WIDE - 1), near(cur[1] + d[1], low, top)]; paint(); return true; }
      if ((k === 'Enter' || k === ' ') && cur) { if (wake()) this.poke(cellAt(p, G.s, ...cur) ? cur[1] * WIDE + cur[0] : -1); return true; } if (k === 'Backspace' && G.s.at.length) { G.s.at = []; paint(); return true; } return k === 'Enter' || k === ' ' ? (wake(), true) : false;
    }
  };
}

ZOG.add({
  id: 'foldilocks', name: 'Foldilocks', kind: 'Cut and fold',
  goal: 'Cut shapes out of the card that fold up into boxes. Do it on a moving belt before the scraps fill the bin, or take your time with a sheet where every square counts.',
  theme: { bg: '#f7d06a', rise: '#ffe39b', line: '#c89a37', text: '#3b2408', dim: '#654716', hot: '#2a6da6', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#f2c14e"/><path d="M0 66h120v24H0z" fill="#dfa738"/><g transform="translate(9 7) scale(16)"><path d="M1 0h1v1h1v1H2v2H1V2H0V1h1z" fill="${CARD}" stroke="${INK}" stroke-width=".1" stroke-linejoin="round"/><path d="M1 1h1v1H1zM1 3h1" fill="none" stroke="${INK}" stroke-width=".06" stroke-dasharray=".13 .11"/><g transform="translate(1 1)">${bear(false)}</g></g><path d="M66 82h44l9-12H76z" fill="#c78f28"/><g stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"><path d="M70 43L80 32H115L105 43z" fill="#c3e6fa"/><path d="M105 43L115 32V67L105 78z" fill="${DARK[0]}"/><path d="M70 43H105V78H70z" fill="${TINT[0]}"/></g><g transform="translate(70 43) scale(35)">${bear(true)}</g>`.replace('1.600', '1.6'),
  rules: ["Drag over six squares to cut out a shape. If it folds up into a <b>box</b>, it does so right away. The <b>memo</b> next to the card shows all eleven shapes that do. Any of them can be turned and flipped.", "To make a branch, go back over your own squares and out the other side. You can also lift your finger and drag on from any square of the shape.", "<b>The moving belt</b><br>A strip of card slides toward the bin. Cut boxes out of it while it goes by. Whatever you leave falls in the bin, and when the bin is full, it's over.", "On Starter, Easy and Medium the next box is shown in <b>green</b>, and dots show where a shape can still go. On Medium you can hide the green shapes with the button below the card. Do it without them for all three stars.", "Six squares that don't fold? The <b>red</b> ones would end up on the same side of the box. Gray squares are scraps already: nothing can be made out of them.", "The shape with the <b>star</b> counts double. Fold all eleven shapes, and the bin is emptied. When there's no box to cut near the bin, the belt hurries along by itself.", "<b>Sheets</b><br>The whole card has to be used up, with no scraps, and every box holds exactly one <b>bear</b>. There's exactly one answer.", "You can tap too: a tap adds a square to the shape next to it, or takes one out again. On a sheet, tap a box to unfold it.", "Two squares that would end up on the same side of the box turn red. Four in a block never fold, and nor do five in a row.", "A dark line is a slit. Squares on either side of it don't hang together there.", "In 'A door on two sides', every box has two doors, and they have to end up <b>across from each other</b>. In a straight strip, that's two squares apart.", "Start where the card is narrow. A corner that sticks out can only go so many ways, and leftover bits have to come in sixes.", "There are only <b>eleven</b> different shapes that fold into a box. The ones you've cut are kept on the game's page, with a practice board to look for the others."],
  keys: 'Arrow keys move, and Enter adds a square or takes it out.', room: true, unit: 'sheet',
  levels: {
    bstart: { head: 'The moving belt', name: 'Starter', info: 'Five boxes, one bit of card at a time', little: true, moves: true, noTime: true, unit: 'belt' }, beasy: { name: 'Easy', info: 'Ten boxes. The next one is shown in green', moves: true, noTime: true, unit: 'belt' }, bmedium: { name: 'Medium', info: 'Fourteen boxes. The green shapes are there to learn from', moves: true, noTime: true, unit: 'belt' }, bhard: { name: 'Hard', info: 'One long strip, twenty boxes', moves: true, noTime: true, unit: 'belt' }, bexpert: { name: 'Expert', info: 'Thirty boxes, on a belt that hurries', moves: true, noTime: true, unit: 'belt' }, bevery: { name: 'All eleven', info: 'Fold each of the eleven shapes once', moves: true, noTime: true, unit: 'belt' }, bfree: { name: 'Endless', info: 'Faster and faster, until the bin is full', moves: true, noTime: true, unit: 'belt', best: n => n ? `best: ${ZOG.many(n, 'box')}` : '' },
    tiny: { head: 'One bear in each box', name: 'Starter', info: 'Two boxes', little: true }, easy: { name: 'Easy', info: 'Three boxes' }, medium: { name: 'Medium', info: 'Four boxes' }, hard: { name: 'Hard', info: 'Six boxes. Watch the scraps' }, expert: { name: 'Expert', info: 'Eight boxes, and more ways to go wrong' }, master: { name: 'Master', info: 'Ten boxes. Think far ahead' },
    dmedium: { head: 'A door on two sides', name: 'Medium', info: 'Four boxes with doors that face away' }, dhard: { name: 'Hard', info: 'Six boxes' }, dexpert: { name: 'Expert', info: 'Eight boxes. Fold them in your head' },
    phard: { head: 'Plain card', name: 'Hard', info: 'Four boxes, and nothing to go by' }, pexpert: { name: 'Expert', info: 'Six boxes, and nothing to go by' },
    learn: LEARN.level,
    free: { name: 'Practice board', info: 'Draw any six squares and see if they fold', solo: true, off: true, track: true, last: 1, noTime: true }
  }, tags: ['', 'Bears', 'Doors', 'Plain'], sets: ['Moving belt', 'Bears', 'Doors', 'Plain card'],
  make, hint, start: p => p.belt ? roll(p) : { b: [] }, won, lost: (p, s) => lost(p, s) && `The bin is full, after ${ZOG.many(s.n, 'box')}.`,
  log(R, { p, s, good, lv, num }) { LEARN.log(R, { lv, num, good }); if (p.belt) { const had = R.nets = R.nets || {}; R.fresh = 0; s.mine.forEach((n, k) => { if (n && !had[k]) R.fresh++; if (n) had[k] = (had[k] || 0) + n; }); } else if (good) R.fresh = collect(R, p, s.b); },
  aside: (p, s, good, R) => { if (!good) return ''; const n = got(R), f = R.fresh || 0; return `${f ? `${f === 1 ? 'One new shape' : `${f} new shapes`} for your collection. ` : ''}You've found ${n} of the ${KINDS} shapes that fold into a box.`; },
  after: (R, { good }) => good && replay ? { text: 'Fold them slowly', act: b => replay(b) } : null,
  print(p) {
    if (p.free) return all11(); const size = Math.min(24, 180 / p.w, 200 / p.h), sheet = (mm, key) => `<svg viewBox="-.05 -.05 ${p.w + .1} ${p.h + .1}" width="${(p.w + .1) * mm}mm" height="${(p.h + .1) * mm}mm">${p.on.map((v, c) => { if (!v) return ''; const x = c % p.w, y = Math.floor(c / p.w), t = p.T.findIndex(L => L.includes(c)); const side = (q, d) => { const o = q >= 0 && p.on[q], cut = o && (key ? !p.T[t].includes(q) : !hangs(p, c, q)); return !o || cut ? `<path d="${d}" stroke="#000" stroke-width="${o ? .12 : .07}" stroke-linecap="round"/>` : `<path d="${d}" stroke="#000" stroke-width=".03" stroke-dasharray=".1 .1"/>`; }; const R = x < p.w - 1 ? c + 1 : -1, L = x ? c - 1 : -1, D = y < p.h - 1 ? c + p.w : -1, U = c - p.w; return `<rect x="${x}" y="${y}" width="1" height="1" fill="#fff"/>${key || !info(p).m[c] ? '' : `<g transform="translate(${x} ${y})">${p.print > 1 ? door : bear(false)}</g>`}${side(R, `M${x + 1} ${y}v1`)}${side(D, `M${x} ${y + 1}h1`)}${L < 0 || !p.on[L] ? side(L, `M${x} ${y}v1`) : ''}${U < 0 || !p.on[U] ? side(U, `M${x} ${y}h1`) : ''}`; }).join('')}</svg>`;
    return `<h1>Foldilocks</h1><p class="who"><span>Cut the card into ${p.T.length} shapes that each fold up into a box.</span><span>Name: ______________________</span></p>${sheet(size)}<p>Every shape has six squares, and nothing is left over.${p.print === 1 ? ' Each box gets exactly one bear.' : p.print ? ' Each box has two doors, across from each other.' : ''}${p.cuts.length ? ' The card is already cut at the thick lines.' : ''} Draw your lines first, then cut and fold.</p><div class="key2">Answer${sheet(Math.min(7, 48 / p.w), true)}</div>${FOOT}`;
  },
  page(R, box, { go }) {
    LEARN.page(R, box, { go }); const had = R.nets || {}, n = got(R), d = document.createElement('details'); d.className = 'ways'; d.innerHTML = `<summary>Shapes that fold<small>${n ? `${n} of the ${KINDS} found` : `there are only ${KINDS}`}</small></summary><div class="quilt">${SHAPES.map((L, k) => had[k] ? shape(L).replace('<svg', '<svg class="net" role="img" aria-label="A shape you found"') : '<i></i>').join('')}</div><div class="pick"><button class="key">Practice board</button>${ZOG.papers() ? `<button class="key">Print all ${KINDS}</button>` : ''}</div>`;
    const [a, b] = d.querySelectorAll('.pick button'); a.onclick = () => go('free', 1); if (b) b.onclick = () => ZOG.paper(all11()); box.append(d);
  },
  miles: (p, s) => p.endless && [s.n, [8, 16, 26, 38, 52, 70], n => `at ${n} boxes`],
  rate: (p, s) => p.belt && !p.endless ? [Math.min(helped(p, s) ? 2 : 3, s.bin <= B_(p).bin / 3 ? 3 : s.bin <= B_(p).bin * 2 / 3 ? 2 : 1), helped(p, s) && s.bin <= B_(p).bin / 3 ? 'Hide the shapes and do it by yourself for all three stars.' : 'Keep the bin under a third full for all three stars.'] : false,
  extra: (p, s) => p.belt ? `${B_(p).every ? 'All eleven shapes' : ZOG.many(s.n, 'box')}, with ${s.bin ? ZOG.many(s.bin, 'scrap') : 'nothing'} in the bin.` : '',
  status(p, s, G) {
    const say = G.view && G.view.say && G.view.say(); if (say) return say;
    if (p.belt) { const V = B_(p); if (s.over) return 'The bin is full!'; if (s.done) return 'That was the last one!'; if (V.aim && s.at.length && !could(s.at).size) return 'No box has that in it. Tap a square to take it out, or start again somewhere else.'; return !s.t ? 'Drag over six squares to cut out a shape that folds into a box.' : V.every ? `${KINDS - s.n} to go: the shapes in the memo without a tick.` : s.t < 1500 && s.star >= 0 ? 'The shape with the star counts double.' : `${V.goal ? `${ZOG.many(V.goal - s.n, 'box')} to go.` : `${ZOG.many(s.n, 'box')} so far.`} The bin has room for ${ZOG.many(V.bin - s.bin, 'more scrap')}.`; } if (p.free) return tried(p, s, G.rec); const bad = s.b.map(L => look(p, L)).find(k => k.full && !k.ok), n = done(p, s).length; if (bad) return bad.wrong || 'Those six don\'t fold into a box. The red squares would land on the same side.';
    if (p.lesson !== undefined && n < 1 && s.b.every(L => L.length < SIX)) return LESSONS[p.lesson][1];
    return n ? `${n} of ${p.T.length} boxes folded.` : s.b.length ? 'Six squares make a box. Drag on from any square of the shape.' : p.print === 1 ? `Cut the card into ${p.T.length} shapes that fold into boxes, with one bear in each.` : p.print ? `Cut the card into ${p.T.length} boxes. Every box needs two doors, across from each other.` : `Cut the whole card into ${p.T.length} shapes that fold into boxes.`;
  },
  view(G) {
    if (G.p.belt) return beltView(G);
    const { p, el } = G, { m } = info(p), flip = G.tall && G.tall < .95 && p.h > p.w, W = flip ? p.h : p.w, H = flip ? p.w : p.h, at = c => { const x = c % p.w, y = Math.floor(c / p.w); return flip ? [y, x] : [x, y]; }, M = .3, F = 'font-family="Roboto,system-ui,sans-serif"'; side = beside_(W + 2 * M, H + 2 * M, G.tall || (H + 2 * M) / (W + 2 * M)); let cur = null, last = -1, tmp = null, work = -1, path = [], msg = '', known = new Set(done(p, G.s).map(String)), turn = 0;
    const cards = p.on.map((v, c) => { if (!v) return ''; const [x, y] = at(c); return `<rect x="${x}" y="${y}" width="1" height="1"/>`; }).join('');
    el.innerHTML = `<svg viewBox="${-M} ${-M} ${side.w} ${side.h}" ${F}><g fill="#c08f2c" transform="translate(.05 .1)" stroke="#c08f2c" stroke-width=".1" stroke-linejoin="round">${cards}</g><g class="card"></g><g class="hold"></g><g class="memo"></g><g class="up"></g><g class="tips"></g></svg>`; const [card, hold, up, tips, note] = ['.card', '.hold', '.up', '.tips', '.memo'].map(q => el.querySelector(q)); let noted = '';
    /** The memo: the shapes that the piece in hand can still become stand out. On the practice board it only has the ones you've found. */
    const jot = B => { const L = tmp ? B[work] : B.find(o => o.length < SIX && o.includes(last)) || B.find(o => o.length < SIX), ok = L && L.length < SIX ? could(L, p.w) : null, had = p.free ? (G.rec || {}).nets || {} : null, id = (ok ? [...ok].sort().join() : '-') + (had ? Object.keys(had) : ''); if (id === noted) return; noted = id; note.innerHTML = side.L.map(({ L, x, y, z, k, slot }) => { if (had && !had[k]) return `<text x="${slot[0] + slot[2] / 2 - M}" y="${slot[1] + slot[3] / 2 + z - M}" font-size="${z * 3}" font-weight="700" text-anchor="middle" fill="${INK}" opacity=".35">?</text>`; const [a, b, d] = lines(L); return `<g transform="translate(${(x - M).toFixed(3)} ${(y - M).toFixed(3)}) scale(${z.toFixed(4)})" opacity="${ok && !ok.has(k) ? .25 : 1}"><path d="${a}" fill="${CARD}"/><path d="${b}" fill="none" stroke="${INK}" stroke-opacity=".6" stroke-width=".05" stroke-dasharray=".14 .12"/><path d="${d}" fill="none" stroke="${INK}" stroke-width=".13" stroke-linecap="round"/></g>`; }).join(''); };
    const cell = (x, y) => { const a = Math.floor(x - M), b = Math.floor(y - M); if (a < 0 || b < 0 || a >= W || b >= H) return -1; const c = flip ? a * p.w + b : b * p.w + a; return p.on[c] ? c : -1; }, now = () => tmp || G.s.b, whose = (B, c) => B.findIndex(L => L.includes(c));
    /** A line around some squares, where they don't hang on to each other. */
    const rim = (L, inset = 0) => L.map(c => { const [x, y] = at(c); return WAYS.map(([a, b]) => { const q = L.find(z => { const o = at(z); return o[0] === x + a && o[1] === y + b; }); if (q !== undefined && hangs(p, c, q)) return ''; const i = inset; return a ? `M${x + (a > 0 ? 1 - i : i)} ${y + (i && L.some(z => at(z).join() === [x, y - 1].join()) ? 0 : i)}V${y + 1 - (i && L.some(z => at(z).join() === [x, y + 1].join()) ? 0 : i)}` : `M${x + (i && L.some(z => at(z).join() === [x - 1, y].join()) ? 0 : i)} ${y + (b > 0 ? 1 - i : i)}H${x + 1 - (i && L.some(z => at(z).join() === [x + 1, y].join()) ? 0 : i)}`; }).join(''); }).join('');
    /** Colors for the pieces, so that neighbors differ and a piece keeps its own while others come and go. */
    const hues = new Map(), color = B => { for (const k of [...hues.keys()]) if (!B.some(L => L.includes(k))) hues.delete(k); return B.map(L => { let k = [...hues.keys()].find(k => L.includes(k)); if (k === undefined) { const at = B.map(o => [...hues.keys()].find(k => o.includes(k))), near = new Set(B.flatMap((o, i) => at[i] !== undefined && o.some(q => beside(p.w, p.h, q).some(z => L.includes(z))) ? [hues.get(at[i])] : [])), used = TINT.map((t, h) => [...hues.values()].filter(v => v === h).length + (near.has(h) ? 9 : 0)); k = L[0]; hues.set(k, used.indexOf(Math.min(...used))); } return hues.get(k); }); };
    const mark = (c, sleepy) => m[c] ? p.print > 1 ? door : bear(sleepy) : '', boxed = (L, h, t) => { const f = look(p, L).f, A = topFirst(L, m, p.print, f); return folding(A.map(at), t, shade(h), i => mark(A[i], t > .9)); };
    const paint = () => {
      rerun++; const B = now(); jot(B); const K = B.map(L => look(p, L)), C = color(B), in6 = new Map(); B.forEach((L, i) => L.forEach(c => in6.set(c, i))); const clash = new Set(K.flatMap(k => k.clash || []));
      card.innerHTML = p.on.map((v, c) => { if (!v) return ''; const [x, y] = at(c), i = in6.get(c), ok = i !== undefined && K[i].ok; return `<rect x="${x}" y="${y}" width="1" height="1" fill="${ok ? '#e9b949' : clash.has(c) ? '#ff8b78' : i === undefined ? CARD : TINT[C[i]]}"/>${ok ? '' : `<g transform="translate(${x} ${y})">${mark(c)}</g>`}${p.free && !tmp && clash.has(c) ? `<text x="${x + .5}" y="${y + .69}" font-size=".55" font-weight="700" text-anchor="middle" fill="#6b1408">${twins(p, B[i])[c] || ''}</text>` : ''}`; }).join('')
        + `<path d="${p.on.map((v, c) => { if (!v) return ''; const [x, y] = at(c), R = flip ? c + p.w : c % p.w < p.w - 1 ? c + 1 : -1, D = flip ? c % p.w < p.w - 1 ? c + 1 : -1 : c + p.w; const shut = q => in6.has(c) && in6.get(c) === in6.get(q) && K[in6.get(c)].ok; return (R >= 0 && p.on[R] && !shut(R) ? `M${x + 1} ${y}v1` : '') + (D >= 0 && p.on[D] && !shut(D) ? `M${x} ${y + 1}h1` : ''); }).join('')}" stroke="${INK}" stroke-opacity=".38" stroke-width=".035" stroke-dasharray=".1 .1" stroke-dashoffset=".05" fill="none"/><path d="${rim(range(p.on.length).filter(c => p.on[c]))}" stroke="${INK}" stroke-width=".07" stroke-linecap="round" fill="none"/>`
        + p.cuts.map(([a, b]) => { const [x, y] = at(a), [X, Y] = at(b); return `<path d="${X !== x ? `M${Math.max(x, X)} ${y}v1` : `M${x} ${Math.max(y, Y)}h1`}" stroke="${INK}" stroke-width=".14" stroke-linecap="round"/>`; }).join('');
      hold.innerHTML = B.map((L, i) => `<path d="${rim(L)}" stroke="${K[i].ok ? '#9c6f16' : INK}" stroke-width="${K[i].ok ? .06 : .11}" stroke-linecap="round" fill="none"/>`).join('');
      const fresh = tmp ? [] : B.filter((L, i) => K[i].ok && !known.has(String(L))); up.innerHTML = B.map((L, i) => [L, i]).filter(([L, i]) => K[i].ok && !fresh.includes(L)).sort((a, b) => at(topFirst(a[0], m, p.print, K[a[1]].f)[0])[1] - at(topFirst(b[0], m, p.print, K[b[1]].f)[0])[1]).map(([L, i]) => `<g>${boxed(L, C[i], 1)}</g>`).join('');
      if (p.free && G.rec && fresh.length) { collect(G.rec, p, fresh); setTimeout(() => G.live()); } if (!tmp) { known = new Set(B.filter((L, i) => K[i].ok).map(String)); const id = ++turn; fresh.forEach(L => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), h = C[B.indexOf(L)], t0 = performance.now(), long = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 620; up.append(g); const step = t => { if (!g.isConnected) return; const q = Math.max(0, Math.min(1, (t - t0) / long)), e = q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q); g.innerHTML = boxed(L, h, e); if (q < 1) requestAnimationFrame(step); else if (id === turn) paint(); }; g.innerHTML = boxed(L, h, 0); requestAnimationFrame(step); }); }
      const h = G.hint; let o = ''; if (h && (h.q || h.c !== undefined)) { if (h.q) o += `<path d="${rim(h.q)}" stroke="${h.bad ? '#d8402a' : '#2a6da6'}" stroke-width=".17" stroke-linecap="round" fill="none"/>`; if (h.c !== undefined) { const [x, y] = at(h.c); o += `<circle cx="${x + .5}" cy="${y + .5}" r=".44" fill="none" stroke="#d8402a" stroke-width=".08"/>`; } } if (cur && !G.won) o += `<rect x="${cur[0] + .08}" y="${cur[1] + .08}" width=".84" height=".84" rx=".12" fill="none" stroke="#2a6da6" stroke-width=".09"/>`; tips.innerHTML = o;
    };
    /** Lays the solved card flat again and folds the boxes one by one, slowly. */
    let rerun = 0; replay = b => {
      const B = G.s.b, C = color(B), order = B.map((L, i) => i).sort((a, b) => at(B[a][0])[1] - at(B[b][0])[1]), mine = ++rerun, long = ZOG.still() ? 1 : 1500, t0 = performance.now() + (ZOG.still() ? 0 : 500); b.disabled = true;
      const step = now => { if (!el.isConnected || mine !== rerun) return; const n = Math.max(0, (now - t0) / long), k = Math.min(B.length - 1, Math.floor(n)); up.innerHTML = order.map((i, j) => { const q = Math.max(0, Math.min(1, (n - j) * 1.25)); return [q * q * (3 - 2 * q), i]; }).sort((a, b) => a[0] - b[0]).map(([q, i]) => `<g>${boxed(B[i], C[i], q)}</g>`).join(''); b.textContent = n < B.length ? `Box ${k + 1} of ${B.length}` : 'Fold them again'; if (n < B.length) requestAnimationFrame(step); else { paint(); b.disabled = false; } }; requestAnimationFrame(step);
    };
    /** The biggest part of a piece that still hangs together. */
    const whole = L => { let best = []; const seen = new Set(); for (const c of L) { if (seen.has(c)) continue; const Q = [c]; seen.add(c); for (const q of Q) for (const z of L) if (!seen.has(z) && hangs(p, q, z)) { seen.add(z); Q.push(z); } if (Q.length > best.length) best = Q; } return L.filter(q => best.includes(q)); };
    const touch = c => {
      msg = ''; G.hint = null; if (c < 0) return G.draw(); const B = G.s.b, i = whose(B, c); if (i >= 0) { const L = B[i], ok = look(p, L).ok; last = -1; if (!ok && L.length > 1) last = L.find(q => q !== c); return G.commit(s => { if (ok) s.b.splice(i, 1); else { const L = whole(s.b[i].filter(q => q !== c)); if (L.length) s.b[i] = L; else s.b.splice(i, 1); } }); }
      const near = B.map((L, i) => i).filter(i => B[i].length < SIX && B[i].some(q => hangs(p, q, c))), j = near.includes(whose(B, last)) ? whose(B, last) : near.length ? near[0] : -1; last = c; G.commit(s => { if (j >= 0) s.b[j].push(c); else s.b.push([c]); });
    };
    const reach = c => { // the finger comes to another square
      const L = tmp[work]; if (!L || c < 0 || c === path[path.length - 1]) return;
      const i = whose(tmp, c); if (i === work) { path.push(c); return; } if (!L.some(q => hangs(p, q, c))) return; const more = i < 0 ? 1 : tmp[i].length; if (i >= 0 && look(p, tmp[i]).ok) return; if (L.length + more > SIX) { msg = 'A box has six sides, so a shape can only have six squares.'; return; } msg = ''; if (i < 0) L.push(c); else { L.push(...tmp[i]); tmp.splice(i, 1); if (i < work) work--; } path.push(c); paint();
    };
    return {
      w: side.w, h: side.h, say: () => msg, draw: () => paint(),
      drag(x, y, x0, y0, first) {
        if (first) { const c = cell(x0, y0); msg = ''; tmp = null; if (c < 0) return true; const B = G.s.b.map(L => L.slice()), i = whose(B, c); if (i >= 0 && look(p, B[i]).ok) { msg = 'Tap a box to unfold it.'; G.draw(); return true; } G.hint = null; tmp = B; if (i < 0) { work = B.length; B.push([c]); } else work = i; path = [c]; this.x = x0; this.y = y0; paint(); }
        if (tmp) { const n = Math.ceil(Math.hypot(x - this.x, y - this.y) / .3) || 1; for (let k = 1; k <= n; k++) reach(cell(this.x + (x - this.x) * k / n, this.y + (y - this.y) * k / n)); this.x = x; this.y = y; } return true;
      },
      drop() { const B = tmp, c = path[0], still = path.length < 2; tmp = null; if (!B) return; last = path[path.length - 1]; path = []; if (still && JSON.stringify(B) !== JSON.stringify(G.s.b) || still) return touch(c); if (JSON.stringify(B) === JSON.stringify(G.s.b)) return G.draw(); G.commit(s => { s.b = B; }); },
      tap(x, y) { cur = null; touch(cell(x, y)); },
      key(k) { if (/^Arrow/.test(k)) { const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; cur = cur ? [(cur[0] + dx + W) % W, (cur[1] + dy + H) % H] : [0, 0]; paint(); return true; } if ((k === 'Enter' || k === ' ') && cur) { touch(cell(cur[0] + M + .5, cur[1] + M + .5)); return true; } return false; }
    };
  }
});
ZOG.get('foldilocks').parts = { LV, SHAPES, kindOf, collect, twins, NETS, sides, everywhere, answers, look, done, places, folding, BELT, WIDE, strip, roll, move, snipOut, lowest, cellAt, speed, KINDS_OF, kindIn, could, usable, tip, onward, B_ };
if (typeof module !== 'undefined') module.exports = { LV, NETS, sides, everywhere, answers, make, look, done, places, info, hint, printed };
}
