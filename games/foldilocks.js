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
const sheets = new Map();
async function make(r, level, breathe) {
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
  return { text: L.length < 2 ? 'Look at the ringed square. Only one box can use it without leaving scraps behind.' : `Look at the ringed square. ${L.length === 2 ? 'Two' : L.length < 10 ? ['Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][L.length - 3] : 'Many'} boxes could use it, but only this one works out in the end.`, q: t, c, label: 'Cut it out', act: s => { s.b = s.b.filter(o => !o.some(q => t.includes(q))); s.b.push(t.slice()); } };
}
/* ---------- Pictures ---------- */
const INK = '#4a2c12', CARD = '#fffaf0', DOOR = '#a4552b', TINT = ['#8ecdf2', '#f7a8b8', '#a9dc8e', '#c9b1f0', '#ffb98a', '#8fdccb'], DARK = ['#3f8fc4', '#cf6680', '#64a646', '#8a68c9', '#dd7c3e', '#3ea893'];
const bear = sleepy => `<g stroke="${INK}" stroke-width=".035"><circle cx=".24" cy=".29" r=".13" fill="#a8693a"/><circle cx=".76" cy=".29" r=".13" fill="#a8693a"/><circle cx=".5" cy=".52" r=".34" fill="#b97a45"/></g><circle cx=".24" cy=".29" r=".06" fill="#e8b98a"/><circle cx=".76" cy=".29" r=".06" fill="#e8b98a"/><ellipse cx=".5" cy=".62" rx=".17" ry=".13" fill="#f0d0a8"/>${sleepy ? `<path d="M.3.46q.06.06.12 0M.58.46q.06.06.12 0" fill="none" stroke="${INK}" stroke-width=".035" stroke-linecap="round"/>` : `<circle cx=".37" cy=".45" r=".042" fill="${INK}"/><circle cx=".63" cy=".45" r=".042" fill="${INK}"/>`}<ellipse cx=".5" cy=".57" rx=".05" ry=".036" fill="${INK}"/><path d="M.5.6v.05M.44.66q.06.05.12 0" fill="none" stroke="${INK}" stroke-width=".026" stroke-linecap="round"/>`;
const door = `<path d="M.27.86V.45a.23.23 0 0 1 .46 0v.41z" fill="${DOOR}" stroke="${INK}" stroke-width=".045" stroke-linejoin="round"/><circle cx=".62" cy=".6" r=".04" fill="#ffd76a"/>`;
/* A box folding up, or folded. The first square stays on top while the rest bend down around it. Every square is o = its corner, u and v = its sides, n = straight up from it. */
const LEAN = .24, RISE = .44, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
/** SVG for the squares L = [[x, y]…] at t from 0 (flat) to 1 (a box). col = its colors, face(i) = what's on square i. */
function folding(L, t, col, face, size = .84) {
  const a = t * Math.PI / 2, C = Math.cos(a), S = Math.sin(a), F = L.map(() => null), Q = [0], [X, Y] = L[0], k = 1 - (1 - size) * t; F[0] = { o: [0, 0, S], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] };
  for (const i of Q) WAYS.forEach(([x, y], d) => { const j = L.findIndex(c => c[0] === L[i][0] + x && c[1] === L[i][1] + y); if (j < 0 || F[j]) return; const { o, u, v, n } = F[i], turn = (s, k) => add(s.map(q => q * C), n, -S * k), up = (s, k) => add(n.map(q => q * C), s, S * k); // out along s, bending down
    F[j] = d === 3 ? { u: turn(u, 1), v, n: up(u, 1), o: add(o, u) } : d === 2 ? (() => { const w = turn(u, -1); return { u: w, v, n: up(u, -1), o: add(o, w, -1) }; })() : d === 1 ? { u, v: turn(v, 1), n: up(v, 1), o: add(o, v) } : (() => { const w = turn(v, -1); return { u, v: w, n: up(v, -1), o: add(o, w, -1) }; })(); Q.push(j); });
  const flat = q => [X + .5 + (q[0] - .5 + (q[2]) * LEAN - LEAN * t * .5) * k, Y + .5 + (q[1] - .5 - q[2] * RISE + RISE * t * .55) * k], see = [-LEAN, RISE, 1], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], r = v => Math.round(v * 1e3) / 1e3;
  return F.map((f, i) => ({ f, i, far: dot(add(add(f.o, f.u, .5), f.v, .5), see), out: dot(f.n, see) > .01 })).sort((a, b) => a.far - b.far).map(({ f, i, out }) => { const p = flat(f.o), q = flat(add(f.o, f.u)), z = flat(add(f.o, f.v)), M = [q[0] - p[0], q[1] - p[1], z[0] - p[0], z[1] - p[1], p[0], p[1]].map(r), light = f.n[2] > .7 ? col[0] : f.n[1] > .5 ? col[1] : col[2]; return `<g transform="matrix(${M.join(' ')})"><path d="M0 0H1V1H0z" fill="${out ? light : col[1]}"/>${out ? face(i, f.n[2] < .7) : ''}<path d="M0 0H1V1H0z" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>`; }).join('');
}
/** One of the shapes as a drawing, with a line where it folds. */
const shape = (L, size, ink = INK, fill = CARD) => { const w = Math.max(...L.map(c => c[0])) + 1, h = Math.max(...L.map(c => c[1])) + 1, has = (x, y) => L.some(c => c[0] === x && c[1] === y); return `<svg viewBox="${size ? -.05 : (w - 5) / 2} ${size ? -.05 : (h - 5) / 2} ${size ? w + .1 : 5} ${size ? h + .1 : 5}" ${size ? `width="${(w + .1) * size}mm" height="${(h + .1) * size}mm"` : ''}><path d="${L.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('')}" fill="${fill}"/><path d="${L.map(([x, y]) => (has(x + 1, y) ? `M${x + 1} ${y}v1` : '') + (has(x, y + 1) ? `M${x} ${y + 1}h1` : '')).join('')}" fill="none" stroke="${ink}" stroke-width=".05" stroke-dasharray=".13 .1"/><path d="${L.map(([x, y]) => (has(x - 1, y) ? '' : `M${x} ${y}v1`) + (has(x + 1, y) ? '' : `M${x + 1} ${y}v1`) + (has(x, y - 1) ? '' : `M${x} ${y}h1`) + (has(x, y + 1) ? '' : `M${x} ${y + 1}h1`)).join('')}" fill="none" stroke="${ink}" stroke-width=".08" stroke-linecap="round"/></svg>`; };
const FOOT = '<p class="foot">Made with ZOG, zog.zombeatzmedia.com</p>', all11 = () => `<h1>Eleven ways to fold a box</h1><p>Cut along the solid lines and fold along the dotted ones. Every one of these shapes makes a box, and there are no others.</p><div class="nets">${SHAPES.map(L => shape(L, 15, '#000', '#fff')).join('')}</div>${FOOT}`;
let replay = null; // folds the boxes once more, slowly
const shade = i => [TINT[i], DARK[i], DARK[i]];
/** A piece's squares with the one that should end up on top first: the bear, or a side that puts the doors in sight. */
const topFirst = (L, m, print, f) => { let i = 0; if (print === 1) i = L.findIndex(q => m[q]); if (print === 2) i = L.findIndex(q => !m[q] && f); return [L[Math.max(0, i)], ...L.filter((q, j) => j !== Math.max(0, i))]; };

ZOG.add({
  id: 'foldilocks', name: 'Foldilocks', kind: 'Cut and fold',
  goal: 'Cut the card into shapes that each fold up into a box. Use every square, and give every bear a box of its own.',
  theme: { bg: '#f7d06a', rise: '#ffe39b', line: '#c89a37', text: '#3b2408', dim: '#654716', hot: '#2a6da6', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#f2c14e"/><path d="M0 66h120v24H0z" fill="#dfa738"/><g transform="translate(9 7) scale(16)"><path d="M1 0h1v1h1v1H2v2H1V2H0V1h1z" fill="${CARD}" stroke="${INK}" stroke-width=".1" stroke-linejoin="round"/><path d="M1 1h1v1H1zM1 3h1" fill="none" stroke="${INK}" stroke-width=".06" stroke-dasharray=".13 .11"/><g transform="translate(1 1)">${bear(false)}</g></g><g transform="translate(75 33) scale(33)">${folding([[0, 0], [1, 0], [2, 0], [-1, 0], [0, 1], [0, -1]], 1, shade(0), i => i ? '' : bear(true), 1)}</g>`,
  rules: ["Drag over six squares to cut out a shape. If it folds up into a <b>box</b>, it does so right away. Lift your finger and drag on from any of its squares to make a branch.", "The whole card has to be used up, with no scraps, and every box holds exactly one <b>bear</b>. There's exactly one answer.", "You can tap too: a tap adds a square to the shape next to it, or takes one out again. Tap a box to unfold it.", "Two squares that would end up on the same side of the box turn red. Four in a block never fold, and nor do five in a row.", "A dark line is a slit. Squares on either side of it don't hang together there.", "In 'A door on two sides', every box has two doors, and they have to end up <b>across from each other</b>. In a straight strip, that's two squares apart.", "Start where the card is narrow. A corner that sticks out can only go so many ways, and leftover bits have to come in sixes.", "There are only <b>eleven</b> different shapes that fold into a box. The ones you've cut are kept on the game's page, with a practice board to look for the others."],
  keys: 'Arrow keys move, and Enter adds a square or takes it out.', room: true, unit: 'sheet',
  levels: {
    tiny: { head: 'One bear in each box', name: 'Starter', info: 'Two boxes', little: true }, easy: { name: 'Easy', info: 'Three boxes' }, medium: { name: 'Medium', info: 'Four boxes' }, hard: { name: 'Hard', info: 'Six boxes. Watch the scraps' }, expert: { name: 'Expert', info: 'Eight boxes, and more ways to go wrong' }, master: { name: 'Master', info: 'Ten boxes. Think far ahead' },
    dmedium: { head: 'A door on two sides', name: 'Medium', info: 'Four boxes with doors that face away' }, dhard: { name: 'Hard', info: 'Six boxes' }, dexpert: { name: 'Expert', info: 'Eight boxes. Fold them in your head' },
    phard: { head: 'Plain card', name: 'Hard', info: 'Four boxes, and nothing to go by' }, pexpert: { name: 'Expert', info: 'Six boxes, and nothing to go by' },
    free: { name: 'Practice board', info: 'Draw any six squares and see if they fold', solo: true, off: true, track: true, last: 1, noTime: true }
  }, tags: ['', 'Doors', 'Plain'],
  make, hint, start: () => ({ b: [] }),
  log(R, { p, s, good }) { if (good) R.fresh = collect(R, p, s.b); },
  aside: (p, s, good, R) => { if (!good) return ''; const n = got(R), f = R.fresh || 0; return `${f ? `${f === 1 ? 'One new shape' : `${f} new shapes`} for your collection. ` : ''}You've found ${n} of the ${KINDS} shapes that fold into a box.`; },
  after: (R, { good }) => good && replay ? { text: 'Fold them slowly', act: b => replay(b) } : null,
  print(p) {
    if (p.free) return all11(); const size = Math.min(24, 180 / p.w, 200 / p.h), sheet = (mm, key) => `<svg viewBox="-.05 -.05 ${p.w + .1} ${p.h + .1}" width="${(p.w + .1) * mm}mm" height="${(p.h + .1) * mm}mm">${p.on.map((v, c) => { if (!v) return ''; const x = c % p.w, y = Math.floor(c / p.w), t = p.T.findIndex(L => L.includes(c)); const side = (q, d) => { const o = q >= 0 && p.on[q], cut = o && (key ? !p.T[t].includes(q) : !hangs(p, c, q)); return !o || cut ? `<path d="${d}" stroke="#000" stroke-width="${o ? .12 : .07}" stroke-linecap="round"/>` : `<path d="${d}" stroke="#000" stroke-width=".03" stroke-dasharray=".1 .1"/>`; }; const R = x < p.w - 1 ? c + 1 : -1, L = x ? c - 1 : -1, D = y < p.h - 1 ? c + p.w : -1, U = c - p.w; return `<rect x="${x}" y="${y}" width="1" height="1" fill="#fff"/>${key || !info(p).m[c] ? '' : `<g transform="translate(${x} ${y})">${p.print > 1 ? door : bear(false)}</g>`}${side(R, `M${x + 1} ${y}v1`)}${side(D, `M${x} ${y + 1}h1`)}${L < 0 || !p.on[L] ? side(L, `M${x} ${y}v1`) : ''}${U < 0 || !p.on[U] ? side(U, `M${x} ${y}h1`) : ''}`; }).join('')}</svg>`;
    return `<h1>Foldilocks</h1><p class="who"><span>Cut the card into ${p.T.length} shapes that each fold up into a box.</span><span>Name: ______________________</span></p>${sheet(size)}<p>Every shape has six squares, and nothing is left over.${p.print === 1 ? ' Each box gets exactly one bear.' : p.print ? ' Each box has two doors, across from each other.' : ''}${p.cuts.length ? ' The card is already cut at the thick lines.' : ''} Draw your lines first, then cut and fold.</p><div class="key2">Answer${sheet(Math.min(7, 48 / p.w), true)}</div>${FOOT}`;
  },
  page(R, box, { go }) {
    const had = R.nets || {}, n = got(R), d = document.createElement('details'); d.className = 'ways'; d.innerHTML = `<summary>Shapes that fold<small>${n ? `${n} of the ${KINDS} found` : `there are only ${KINDS}`}</small></summary><div class="quilt">${SHAPES.map((L, k) => had[k] ? shape(L).replace('<svg', '<svg class="net" role="img" aria-label="A shape you found"') : '<i></i>').join('')}</div><div class="pick"><button class="key">Practice board</button>${ZOG.papers() ? `<button class="key">Print all ${KINDS}</button>` : ''}</div>`;
    const [a, b] = d.querySelectorAll('.pick button'); a.onclick = () => go('free', 1); if (b) b.onclick = () => ZOG.paper(all11()); box.append(d);
  },
  won: (p, s) => !p.free && s.b.length === p.T.length && done(p, s).length === p.T.length,
  status(p, s, G) {
    const say = G.view && G.view.say && G.view.say(); if (say) return say; if (p.free) return tried(p, s, G.rec); const bad = s.b.map(L => look(p, L)).find(k => k.full && !k.ok), n = done(p, s).length; if (bad) return bad.wrong || 'Those six don\'t fold into a box. The red squares would land on the same side.';
    return n ? `${n} of ${p.T.length} boxes folded.` : s.b.length ? 'Six squares make a box. Drag on from any square of the shape.' : p.print === 1 ? `Cut the card into ${p.T.length} shapes that fold into boxes, with one bear in each.` : p.print ? `Cut the card into ${p.T.length} boxes. Every box needs two doors, across from each other.` : `Cut the whole card into ${p.T.length} shapes that fold into boxes.`;
  },
  view(G) {
    const { p, el } = G, { m } = info(p), flip = G.tall && G.tall < .95 && p.h > p.w, W = flip ? p.h : p.w, H = flip ? p.w : p.h, at = c => { const x = c % p.w, y = Math.floor(c / p.w); return flip ? [y, x] : [x, y]; }, M = .3, F = 'font-family="Roboto,system-ui,sans-serif"'; let cur = null, last = -1, tmp = null, work = -1, path = [], msg = '', known = new Set(done(p, G.s).map(String)), turn = 0;
    const cards = p.on.map((v, c) => { if (!v) return ''; const [x, y] = at(c); return `<rect x="${x}" y="${y}" width="1" height="1"/>`; }).join('');
    el.innerHTML = `<svg viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}" ${F}><g fill="#c08f2c" transform="translate(.05 .1)" stroke="#c08f2c" stroke-width=".1" stroke-linejoin="round">${cards}</g><g class="card"></g><g class="hold"></g><g class="up"></g><g class="tips"></g></svg>`; const [card, hold, up, tips] = ['.card', '.hold', '.up', '.tips'].map(q => el.querySelector(q));
    const cell = (x, y) => { const a = Math.floor(x - M), b = Math.floor(y - M); if (a < 0 || b < 0 || a >= W || b >= H) return -1; const c = flip ? a * p.w + b : b * p.w + a; return p.on[c] ? c : -1; }, now = () => tmp || G.s.b, whose = (B, c) => B.findIndex(L => L.includes(c));
    /** A line around some squares, where they don't hang on to each other. */
    const rim = (L, inset = 0) => L.map(c => { const [x, y] = at(c); return WAYS.map(([a, b]) => { const q = L.find(z => { const o = at(z); return o[0] === x + a && o[1] === y + b; }); if (q !== undefined && hangs(p, c, q)) return ''; const i = inset; return a ? `M${x + (a > 0 ? 1 - i : i)} ${y + (i && L.some(z => at(z).join() === [x, y - 1].join()) ? 0 : i)}V${y + 1 - (i && L.some(z => at(z).join() === [x, y + 1].join()) ? 0 : i)}` : `M${x + (i && L.some(z => at(z).join() === [x - 1, y].join()) ? 0 : i)} ${y + (b > 0 ? 1 - i : i)}H${x + 1 - (i && L.some(z => at(z).join() === [x + 1, y].join()) ? 0 : i)}`; }).join(''); }).join('');
    /** Colors for the pieces, so that neighbors differ and a piece keeps its own while others come and go. */
    const hues = new Map(), color = B => { for (const k of [...hues.keys()]) if (!B.some(L => L.includes(k))) hues.delete(k); return B.map(L => { let k = [...hues.keys()].find(k => L.includes(k)); if (k === undefined) { const at = B.map(o => [...hues.keys()].find(k => o.includes(k))), near = new Set(B.flatMap((o, i) => at[i] !== undefined && o.some(q => beside(p.w, p.h, q).some(z => L.includes(z))) ? [hues.get(at[i])] : [])), used = TINT.map((t, h) => [...hues.values()].filter(v => v === h).length + (near.has(h) ? 9 : 0)); k = L[0]; hues.set(k, used.indexOf(Math.min(...used))); } return hues.get(k); }); };
    const mark = (c, sleepy) => m[c] ? p.print > 1 ? door : bear(sleepy) : '', boxed = (L, h, t) => { const f = look(p, L).f, A = topFirst(L, m, p.print, f); return folding(A.map(at), t, shade(h), i => mark(A[i], t > .9)); };
    const paint = () => {
      rerun++; const B = now(), K = B.map(L => look(p, L)), C = color(B), in6 = new Map(); B.forEach((L, i) => L.forEach(c => in6.set(c, i))); const clash = new Set(K.flatMap(k => k.clash || []));
      card.innerHTML = p.on.map((v, c) => { if (!v) return ''; const [x, y] = at(c), i = in6.get(c), ok = i !== undefined && K[i].ok; return `<rect x="${x}" y="${y}" width="1" height="1" fill="${ok ? '#e9b949' : clash.has(c) ? '#ff8b78' : i === undefined ? CARD : TINT[C[i]]}"/>${ok ? '' : `<g transform="translate(${x} ${y})">${mark(c)}</g>`}${p.free && !tmp && clash.has(c) ? `<text x="${x + .5}" y="${y + .69}" font-size=".55" font-weight="700" text-anchor="middle" fill="#6b1408">${twins(p, B[i])[c] || ''}</text>` : ''}`; }).join('')
        + `<path d="${p.on.map((v, c) => { if (!v) return ''; const [x, y] = at(c), R = flip ? c + p.w : c % p.w < p.w - 1 ? c + 1 : -1, D = flip ? c % p.w < p.w - 1 ? c + 1 : -1 : c + p.w; const shut = q => in6.has(c) && in6.get(c) === in6.get(q) && K[in6.get(c)].ok; return (R >= 0 && p.on[R] && !shut(R) ? `M${x + 1} ${y}v1` : '') + (D >= 0 && p.on[D] && !shut(D) ? `M${x} ${y + 1}h1` : ''); }).join('')}" stroke="${INK}" stroke-opacity=".38" stroke-width=".035" stroke-dasharray=".1 .1" stroke-dashoffset=".05" fill="none"/><path d="${rim(range(p.on.length).filter(c => p.on[c]))}" stroke="${INK}" stroke-width=".07" stroke-linecap="round" fill="none"/>`
        + p.cuts.map(([a, b]) => { const [x, y] = at(a), [X, Y] = at(b); return `<path d="${X !== x ? `M${Math.max(x, X)} ${y}v1` : `M${x} ${Math.max(y, Y)}h1`}" stroke="${INK}" stroke-width=".14" stroke-linecap="round"/>`; }).join('');
      hold.innerHTML = B.map((L, i) => `<path d="${rim(L)}" stroke="${K[i].ok ? '#9c6f16' : INK}" stroke-width="${K[i].ok ? .06 : .11}" stroke-linecap="round" fill="none"/>`).join('');
      const fresh = tmp ? [] : B.filter((L, i) => K[i].ok && !known.has(String(L))); up.innerHTML = B.map((L, i) => [L, i]).filter(([L, i]) => K[i].ok && !fresh.includes(L)).sort((a, b) => at(topFirst(a[0], m, p.print, K[a[1]].f)[0])[1] - at(topFirst(b[0], m, p.print, K[b[1]].f)[0])[1]).map(([L, i]) => `<g>${boxed(L, C[i], 1)}</g>`).join('');
      if (p.free && G.rec && fresh.length) { collect(G.rec, p, fresh); setTimeout(() => G.live()); } if (!tmp) { known = new Set(B.filter((L, i) => K[i].ok).map(String)); const id = ++turn; fresh.forEach(L => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), h = C[B.indexOf(L)], t0 = performance.now(), long = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 620; up.append(g); const step = t => { if (!g.isConnected) return; const q = Math.max(0, Math.min(1, (t - t0) / long)), e = q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q); g.innerHTML = boxed(L, h, e); if (q < 1) requestAnimationFrame(step); else if (id === turn) paint(); }; g.innerHTML = boxed(L, h, 0); requestAnimationFrame(step); }); }
      const h = G.hint; let o = ''; if (h && h.q) { o += `<path d="${rim(h.q)}" stroke="${h.bad ? '#d8402a' : '#2a6da6'}" stroke-width=".17" stroke-linecap="round" fill="none"/>`; if (h.c !== undefined) { const [x, y] = at(h.c); o += `<circle cx="${x + .5}" cy="${y + .5}" r=".44" fill="none" stroke="#d8402a" stroke-width=".08"/>`; } } if (cur && !G.won) o += `<rect x="${cur[0] + .08}" y="${cur[1] + .08}" width=".84" height=".84" rx=".12" fill="none" stroke="#2a6da6" stroke-width=".09"/>`; tips.innerHTML = o;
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
      const L = tmp[work]; if (!L || c < 0 || c === path[path.length - 1]) return; if (path.length > 1 && c === path[path.length - 2] && L[L.length - 1] === path[path.length - 1] && L.length > 1) { L.pop(); path.pop(); msg = ''; return paint(); } // back the way it came
      const i = whose(tmp, c); if (i === work) { path.push(c); return; } if (!L.some(q => hangs(p, q, c))) return; const more = i < 0 ? 1 : tmp[i].length; if (i >= 0 && look(p, tmp[i]).ok) return; if (L.length + more > SIX) { msg = 'A box has six sides, so a shape can only have six squares.'; return; } msg = ''; if (i < 0) L.push(c); else { L.push(...tmp[i]); tmp.splice(i, 1); if (i < work) work--; } path.push(c); paint();
    };
    return {
      w: W + 2 * M, h: H + 2 * M, say: () => msg, draw: () => paint(),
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
ZOG.get('foldilocks').parts = { LV, SHAPES, kindOf, collect, twins, NETS, sides, everywhere, answers, look, done, places, folding };
if (typeof module !== 'undefined') module.exports = { LV, NETS, sides, everywhere, answers, make, look, done, places, info, hint, printed };
}
