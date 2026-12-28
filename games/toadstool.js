/* Toadstool: toads stacked on mushroom stools. Hop them about until every stool holds toads of one color. */
{
const { shuffle, range, int, pick, HUES } = ZOG;
/* colors, tall = toads on a stool, spare = empty stools, shy = whether toads hide until they're on top, wits = how often someone who hops without a plan still wins,
   give = moves allowed beyond the best way known (only when moves are counted). */
const LV = {
  tiny: { name: 'Tiny', info: '3 colors, stacked 3 high', colors: 3, tall: 3, spare: 2, wits: [0, 1], little: true },
  easy: { name: 'Easy', info: '5 colors', colors: 5, tall: 4, spare: 2, wits: [.35, 1] },
  medium: { name: 'Medium', info: '8 colors', colors: 8, tall: 4, spare: 2, wits: [.06, .3] },
  hard: { name: 'Hard', info: '11 colors, easy to get stuck', colors: 11, tall: 4, spare: 2, wits: [.004, .04] },
  expert: { name: 'Expert', info: '11 colors, stacked 5 high', colors: 11, tall: 5, spare: 2, wits: [0, .008] },
  counted1: { name: 'Medium', info: '7 colors, 4 moves to spare', head: 'Set number of moves', colors: 7, tall: 4, spare: 2, wits: [.05, .4], give: 4 },
  counted2: { name: 'Hard', info: '9 colors, 2 moves to spare', colors: 9, tall: 4, spare: 2, wits: [.01, .2], give: 2 },
  counted3: { name: 'Expert', info: '11 colors, not one to spare', colors: 11, tall: 4, spare: 2, wits: [0, .1], give: 0 },
  shy1: { name: 'Medium', info: '7 colors', head: 'Shy toads, hiding until they\'re on top', colors: 7, tall: 4, spare: 2, shy: true, wits: [.05, .5] },
  shy2: { name: 'Expert', info: '10 colors', colors: 10, tall: 4, spare: 2, shy: true, wits: [0, .06] }
};
/* The daily pond gets harder through the week, starting on Sunday. */
const WEEK = ['easy', 'easy', 'medium', 'medium', 'hard', 'hard', 'expert'], dayLevel = day => WEEK[(day + 4) % 7];
/* State: t = stools, each a list of colors from the bottom up, d = how many at the bottom of each are still hiding, m = moves made. A move is [from, to]. */
const start = p => ({ t: p.t.map(a => a.slice()), d: p.t.map(a => p.shy ? Math.max(0, a.length - 1) : 0), m: 0 }), top = a => a[a.length - 1];
/** How many toads of one color sit together on top. Hidden ones don't count, since nobody knows about them yet. */
const bunch = (A, d) => { let n = 0; while (n < A.length - d && A[A.length - 1 - n] === top(A)) n++; return n; };
const whole = (p, A, d) => A.length === p.tall && !d && A.every(c => c === A[0]);
function legal(p, s, [a, b]) { const A = s.t[a], B = s.t[b]; return a !== b && A.length > 0 && B.length < p.tall && (!B.length ? bunch(A, s.d[a]) < A.length : top(B) === top(A)); }
function apply(p, s, [a, b]) { const A = s.t[a], n = Math.min(bunch(A, s.d[a]), p.tall - s.t[b].length); s.t[b].push(...A.splice(-n)); if (s.d[a] && s.d[a] >= A.length) s.d[a] = A.length - 1; s.m++; return n; }
const settled = (p, s) => s.t.every((A, i) => !A.length || whole(p, A, s.d[i])), copy = s => ({ t: s.t.map(a => a.slice()), d: s.d.slice(), m: s.m });
const keyOf = s => s.t.map((A, i) => A.join('.') + (s.d[i] ? '~' + s.d[i] : '')).sort().join('|');
/** Breaks between colors. A move can mend one at most, so this many moves are needed at the very least. */
function breaks(p, s) { let n = 0; const base = new Set(); s.t.forEach(A => { for (let k = 1; k < A.length; k++) if (A[k] !== A[k - 1]) n++; if (A.length) { if (base.has(A[0])) n++; base.add(A[0]); } }); return n; }
/** Moves worth trying. Moving onto an empty stool only counts once, and two moves that come to the same thing count once. */
function moves(p, s) {
  const out = []; let hole = -1; s.t.forEach((A, i) => { if (!A.length && hole < 0) hole = i; });
  s.t.forEach((A, a) => { if (!A.length || whole(p, A, s.d[a])) return; const n = bunch(A, s.d[a]); s.t.forEach((B, b) => { if (!legal(p, s, [a, b]) || !B.length && b !== hole) return; if (B.length && n > p.tall - B.length && !s.d[a] && A.length > n && s.t.some((C, c) => c !== b && !C.length)) return; out.push([a, b]); }); }); return out;
}
/** Looks for a short way to win: keeps the positions with the fewest breaks at each step. Gives the moves, or null. */
function solve(p, s0, width, most = 120) {
  if (settled(p, s0)) return []; let L = [{ s: copy(s0), up: null, m: null }]; const seen = new Set([keyOf(s0)]);
  for (let d = 0; d < most && L.length; d++) { const N = []; for (const q of L) for (const m of moves(p, q.s)) { const s = copy(q.s); apply(p, s, m); const k = keyOf(s); if (seen.has(k)) continue; seen.add(k); const z = { s, up: q, m }; if (settled(p, s)) { const out = []; for (let k = z; k.up; k = k.up) out.unshift(k.m); return out; } let v = breaks(p, s) * 10; s.t.forEach((A, i) => { v += s.d[i] * 3; if (!A.length) v -= 6; else if (whole(p, A, s.d[i])) v -= 4; }); z.v = v; N.push(z); } N.sort((a, b) => a.v - b.v); L = N.slice(0, width); } return null;
}
/** Goes through everything that can still happen. Gives a way to win, null if there really is none, or undefined if that's too much to look through. */
function sift(p, s0, most = 60000) {
  const best = new Map([[keyOf(s0), 0]]), Q = [{ s: copy(s0), n: 0, up: null, m: null }], room = p.max ? p.max - s0.m : Infinity;
  for (let i = 0; Q.length; i++) {
    const q = Q.pop(); if (settled(p, q.s)) { const out = []; for (let k = q; k.up; k = k.up) out.unshift(k.m); return out; } if (i > most) return undefined; if (q.n + (p.max ? breaks(p, q.s) : 0) > room) continue;
    const N = []; for (const m of moves(p, q.s)) { const s = copy(q.s); apply(p, s, m); const k = keyOf(s), was = best.get(k); if (was !== undefined && (!p.max || was <= q.n + 1)) continue; best.set(k, q.n + 1); N.push({ s, n: q.n + 1, up: q, m, v: breaks(p, s) }); }
    N.sort((a, b) => b.v - a.v); Q.push(...N);
  } return null;
}
/** Hops about like someone without much of a plan: takes any move that looks useful. Says whether it worked out. */
function wing(p, s0, r) {
  const s = copy(s0); let was = null; for (let i = 0; i < 90; i++) { if (settled(p, s)) return true; const L = moves(p, s).filter(m => !was || m[0] !== was[1] || m[1] !== was[0]), good = L.filter(([a, b]) => s.t[b].length && bunch(s.t[a], s.d[a]) <= p.tall - s.t[b].length); const Q = good.length ? good : L; if (!Q.length) return false; was = pick(r, Q); apply(p, s, was); } return false;
}
async function make(r, level, breathe, num) {
  const V = LV[level === 'daily' ? dayLevel(num) : level], C = shuffle(r, range(12)).slice(0, V.colors), all = shuffle(r, C.flatMap(c => Array(V.tall).fill(c))), t = range(V.colors).map(i => all.slice(i * V.tall, (i + 1) * V.tall)); if (t.some(A => A.every(c => c === A[0]))) return null;
  const p = { tall: V.tall, t: [...t, ...range(V.spare).map(() => [])] }; if (V.shy) p.shy = true; const s = start(p), T = 240; let won = 0; for (let i = 0; i < T; i++) { if (wing(p, s, r)) won++; if (i % 20 === 0) await breathe(); if (won / T > V.wits[1] || (won + T - i - 1) / T < V.wits[0]) return null; }
  let way = solve(p, s, 60); await breathe(); if (!way) return null; if (V.give !== undefined) { const w = solve(p, s, 700, way.length + 1); if (w && w.length < way.length) way = w; p.max = way.length + V.give; } return Object.assign(p, { best: way.length, way: way.map(m => m.join('.')).join(' ') });
}
/* The way to win that's already known, so that one hint follows on from the last. */
const known = new WeakMap(), exact = (p, s) => JSON.stringify([s.t, s.d, p.max ? s.m : 0]);
function next(p, s) {
  let K = known.get(p); const learn = (q, W) => { q = copy(q); for (const m of W) { K.set(exact(p, q), m); apply(p, q, m); } }; if (!K) { known.set(p, K = new Map()); learn(start(p), p.way.split(' ').map(m => m.split('.').map(Number))); }
  const k = exact(p, s); if (K.has(k)) return K.get(k); const left = p.max ? p.max - s.m : 120; let W = solve(p, s, p.max ? 30 : 10, left); if (!W) W = sift(p, s); if (W === undefined) for (const w of [200, 900]) if (W = solve(p, s, w, left)) break;
  if (W && W.length) learn(s, W); else K.set(k, null); return K.get(k);
}

const PLURAL = c => `${NAMES[c]} toads`;
/** What the hop m is good for, in a few words. It looks at the hops that come after it on the way to win. */
function why(p, s, m) {
  const [a, b] = m, c = top(s.t[a]), us = PLURAL(c), q = copy(s); apply(p, q, m); if (settled(p, q)) return 'That\'s the last hop!'; if (whole(p, q.t[b], q.d[b])) return `That brings all the ${us} together.`;
  const A = q.t[a], onto = s.t[b].length > 0, x = copy(q); let use = null, meet = false; // use = the first toads to hop onto the stool that's now empty, or away from the one that isn't
  for (let i = 0; i < 12; i++) { const n = next(p, x); if (!n) break; if (n[1] === b && !onto) { meet = true; break; } if (!use && (A.length ? n[0] === a : n[1] === a)) { use = [top(x.t[n[0]]), i, x.t[n[1]].length > 0]; if (onto) break; } apply(p, x, n); }
  if (!A.length) return use ? `That frees a stool for the ${PLURAL(use[0])}.` : 'That frees a stool.'; if (s.d[a] && q.d[a] < s.d[a]) return 'That wakes the toad hiding under ' + (s.t[a].length - A.length > 1 ? 'them.' : 'it.');
  if (use && use[0] === top(A)) { const one = bunch(A, q.d[a]) === 1, them = `${NAMES[use[0]]} ${one ? 'one' : 'ones'}`; if (use[1] < 2 || !meet) return `Then the ${them} under ${s.t[a].length - A.length > 1 ? 'them' : 'it'} can hop ${use[2] ? `to ${one ? 'its' : 'their'} friends` : 'too'}.`; }
  return meet ? `The other ${us} can join there later.` : onto ? `That gets to the ${PLURAL(top(A))} below.` : 'That makes some room.';
}

/* ---------- How it looks ---------- */
const NAMES = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'teal', 'pink', 'brown', 'lime', 'navy', 'cream'], DEEP = ['#a02620', '#255a9f', '#c78d0b', '#24763a', '#67359a', '#c0590d', '#138089', '#d2578f', '#5c3820', '#83a822', '#2a3353', '#cdb98c'];
const E = Math.PI * 2, ell = (k, x, y, a, b, col, t = 0) => { k.fillStyle = col; k.beginPath(); k.ellipse(x, y, a, b, t, 0, E); k.fill(); };
/** One toad, 1 wide, sitting with its feet at 0. mood: 0 awake, 1 happy with its eyes shut, 2 hiding under a blanket. */
const toad = (c, col, mood, x, y, z = 1) => ZOG.sprite(c, `td${col}-${mood}`, [-.6, -1, 1.2, 1.1], x, y, z, k => {
  const a = mood === 2 ? '#7f93a0' : HUES[col], b = mood === 2 ? '#5d6f7b' : DEEP[col], line = 'rgba(20,12,30,.55)';
  for (const e of [-1, 1]) { ell(k, e * .36, -.12, .16, .13, b); ell(k, e * .28, -.02, .13, .055, b); } ell(k, 0, -.32, .5, .34, b); ell(k, 0, -.345, .47, .31, a); for (const e of [-1, 1]) { ell(k, e * .22, -.66, .17, .17, b); ell(k, e * .22, -.665, .145, .145, a); }
  if (mood === 2) { k.fillStyle = '#fff'; k.font = '800 .46px Roboto,system-ui,sans-serif'; k.save(); k.scale(.01, .01); k.font = '800 44px Roboto,system-ui,sans-serif'; k.textAlign = 'center'; k.fillText('?', 0, -16); k.restore(); k.strokeStyle = b; k.lineWidth = .035; for (const e of [-1, 1]) { k.beginPath(); k.moveTo(e * .22 - .08, -.66); k.lineTo(e * .22 + .08, -.66); k.stroke(); } return; }
  ell(k, 0, -.22, .32, .17, 'rgba(255,255,255,.45)'); k.save(); k.translate(0, -.215); k.scale(.27, .27); k.fillStyle = b; k.fill(ZOG.path(ZOG.MARKS[col])); k.restore();
  for (const e of [-1, 1]) { if (mood) { k.strokeStyle = line; k.lineWidth = .045; k.beginPath(); k.arc(e * .22, -.63, .075, Math.PI * 1.1, Math.PI * 1.9); k.stroke(); } else { ell(k, e * .22, -.675, .095, .1, '#fffdf2'); ell(k, e * .21, -.665, .05, .065, '#1d1426'); ell(k, e * .21 + .02, -.69, .016, .02, '#fff'); } }
  k.strokeStyle = line; k.lineWidth = .035; k.beginPath(); if (mood) k.arc(0, -.52, .16, .15 * Math.PI, .85 * Math.PI); else { k.moveTo(-.2, -.44); k.quadraticCurveTo(0, -.37, .2, -.44); } k.stroke(); for (const [u, v, q] of [[-.38, -.44, .035], [.39, -.4, .03], [.33, -.5, .025]]) ell(k, u, v, q, q, 'rgba(255,255,255,.35)');
});
/** The stool: a red mushroom with white spots. */
const stool = (c, x, y, z = 1) => ZOG.sprite(c, 'tdstool', [-.65, -.12, 1.3, 1], x, y, z, k => { k.fillStyle = '#e9dcc0'; k.beginPath(); k.moveTo(-.17, .2); k.quadraticCurveTo(-.13, .55, -.26, .8); k.lineTo(.26, .8); k.quadraticCurveTo(.13, .55, .17, .2); k.fill(); k.fillStyle = '#cbb892'; k.beginPath(); k.moveTo(.05, .2); k.quadraticCurveTo(.05, .55, .12, .8); k.lineTo(.26, .8); k.quadraticCurveTo(.13, .55, .17, .2); k.fill(); k.fillStyle = '#8f1f2b'; k.beginPath(); k.moveTo(-.6, .27); k.quadraticCurveTo(-.62, -.06, 0, -.07); k.quadraticCurveTo(.62, -.06, .6, .27); k.quadraticCurveTo(0, .4, -.6, .27); k.fill(); k.fillStyle = '#d63a45'; k.beginPath(); k.moveTo(-.58, .2); k.quadraticCurveTo(-.58, -.05, 0, -.06); k.quadraticCurveTo(.58, -.05, .58, .2); k.quadraticCurveTo(0, .32, -.58, .2); k.fill(); for (const [a, b, q, w] of [[-.36, .1, .085, .06], [0, .17, .1, .06], [.35, .09, .08, .055], [-.17, .01, .05, .03], [.17, .0, .045, .026]]) ell(k, a, b, q, w, '#fff3e6'); });

ZOG.add({
  id: 'toadstool', name: 'Toadstool', kind: 'Color sorting', unit: 'pond',
  keys: 'Arrow keys pick a stool, and Enter or Space picks up its toads or puts them down.',
  goal: 'The toads all sat down wherever they liked. Hop them from stool to stool until every stool holds one color.',
  theme: { bg: '#183b3a', rise: '#24524f', line: '#3f7d74', text: '#f2f7e4', dim: '#b3d3c2', hot: '#f7c948', ink: '#1b2f2c' },
  art: `<rect width="120" height="90" fill="#2c6660"/><circle cx="97" cy="27" r="8" fill="#f7edc0"/><path d="M0 78q30-8 60-3t60-2v17H0z" fill="#143230"/>${[[24, 0, 0], [60, 2, 1], [96, 3]].map(([x, ...L]) => `<path d="M${x - 5} 62h10l3 18h-16z" fill="#e9dcc0"/><path d="M${x - 18} 66q0-10 18-10t18 10q-18 5-36 0z" fill="#d63a45"/>${L.map((c, i) => { const y = 57 - i * 15; return `<ellipse cx="${x}" cy="${y - 7}" rx="13" ry="8.5" fill="${HUES[c]}"/><circle cx="${x - 6}" cy="${y - 15}" r="4.2" fill="${HUES[c]}"/><circle cx="${x + 6}" cy="${y - 15}" r="4.2" fill="${HUES[c]}"/><circle cx="${x - 6}" cy="${y - 15}" r="2.5" fill="#fffdf2"/><circle cx="${x + 6}" cy="${y - 15}" r="2.5" fill="#fffdf2"/><circle cx="${x - 5.6}" cy="${y - 14.6}" r="1.3" fill="#1d1426"/><circle cx="${x + 5.6}" cy="${y - 14.6}" r="1.3" fill="#1d1426"/><path d="M${x - 5} ${y - 9.5}q5 2.5 10 0" stroke="#1d1426" stroke-width="1" fill="none"/>`; }).join('')}`).join('')}`,
  rules: ['Tap a stool to wake the toads on top, then tap where they should hop.', 'Toads only hop onto an <b>empty stool</b> or onto a toad of <b>their own color</b>, and only if there\'s room.', 'Toads of one color that sit together hop together.', 'The pond is happy when every stool holds one full stack of a single color.', 'With a <b>set number of moves</b> you have to plan ahead. If you run out, undo a few.', '<b>Shy toads</b> hide until everyone on top of them has left. Remember who you\'ve seen!', 'Fewer hops get you more stars, and at the end you see the shortest way the game knows.', 'There\'s a new <b>daily pond</b> every day, the same for everyone.', 'Every pond can be sorted.'],
  tags: ['Limited', 'Shy'], levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, little: v.little }]).concat([['daily', { name: 'Daily pond', daily: true, info: day => `The same for everyone. Today's is ${dayLevel(day)}` }]])), make, start, won: (p, s) => settled(p, s),
  rate(p, s, lv) { if (p.max) { const most = LV[lv].give, k = p.max - s.m; return [k >= most ? 3 : k ? 2 : 1, `Have ${ZOG.many(most, 'move')} to spare for all three stars.`]; } const n = p.best || breaks(p, start(p)), most = p.shy ? Math.round(n * 1.2) + 2 : n + 1 + Math.round(n * .08); return [s.m <= most ? 3 : s.m <= n * (p.shy ? 1.55 : 1.35) + 2 ? 2 : 1, `Do it in ${most} moves for all three stars.`]; },
  extra: (p, s) => p.max ? s.m === p.max ? 'Sorted with your very last move.' : `Sorted with ${ZOG.many(p.max - s.m, 'move')} to spare.` : `Sorted in ${ZOG.many(s.m, 'move')}.${s.m <= breaks(p, start(p)) ? ' Nobody can do it in fewer!' : !p.best ? '' : s.m < p.best ? ` That beats the shortest way I knew, which took ${p.best}!` : s.m === p.best ? ' I don\'t know a shorter way!' : ` The shortest way I know takes ${p.best}.`}`,
  status(p, s, G) { if (G && G.say) return G.say; const n = s.t.filter((A, i) => whole(p, A, s.d[i])).length, all = p.t.filter(A => A.length).length; if (p.max && s.m >= p.max) return 'You\'re out of moves. Undo a few and try another way.'; if (!moves(p, s).length) return 'Nobody can hop any more. Undo a few and try another way.'; return p.max ? `${ZOG.many(p.max - s.m, 'move')} left. ${n} of ${all} colors sorted.` : s.m ? `${n} of ${all} colors sorted.` : 'Tap a stool, then tap where its top toads should hop.'; },
  hint(p, s) { if (p.max && s.m >= p.max) return { text: 'You\'re out of moves. Undo a few and try another way.', lost: true }; const m = next(p, s); if (!m) return { text: p.max ? `There's no way to finish with ${ZOG.many(p.max - s.m, 'move')} left. Undo a few and try another way.` : 'There\'s no way to finish from here any more. Undo a few and try another way.', lost: true }; const c = NAMES[top(s.t[m[0]])], n = bunch(s.t[m[0]], s.d[m[0]]); return { m, label: n > 1 ? 'Hop them' : 'Hop it', text: `Hop the ${c} ${n > 1 ? 'toads' : 'toad'} ${s.t[m[1]].length ? `onto the other ${c}${bunch(s.t[m[1]], s.d[m[1]]) > 1 ? ' ones' : ' one'}` : 'onto the empty stool'}. ${why(p, s, m)}`, act: s => { apply(p, s, m); } }; },
  view(G) {
    const { p } = G, n = p.t.length, rows = n > 5 ? 2 : 1, per = Math.ceil(n / rows), CW = 1.3, UP = .7, W = Math.max(5, per) * CW + .2, RH = p.tall * UP + 2, H = rows * RH + .1, now = () => performance.now(); let sel = -1, last = '', prev = null, hops = [], raf = 0, shaky = null, lift = 0, woke = 0;
    const spot = i => { const row = Math.floor(i / per), many = row ? n - per : per; return [W / 2 + (i - row * per - (many - 1) / 2) * CW, (row + 1) * RH - .95]; }, at = (i, k) => { const [x, y] = spot(i); return [x, y - k * UP]; };
    const back = ZOG.layer(W, H, c => { for (let r = 0; r < rows; r++) { const y = (r + 1) * RH - .12; ell(c, W / 2, y - .04, W * .49, .2, '#122c2b'); ell(c, W / 2, y - .08, W * .47, .14, '#2b5f55'); } for (let i = 0; i < n; i++) { const [x, y] = spot(i); c.fillStyle = 'rgba(255,255,255,.055)'; c.beginPath(); c.roundRect(x - .58, y - p.tall * UP - .32, 1.16, p.tall * UP + .4, .3); c.fill(); stool(c, x, y, 1); } });
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(), m = G.hint && G.hint.m, fly = []; c.clearRect(0, 0, W, H); back(c);
      if (m) for (const [i, col] of [[m[0], '#f7c948'], [m[1], '#ffffff']]) { const [x, y] = spot(i); c.strokeStyle = col; c.lineWidth = .09; c.beginPath(); c.roundRect(x - .59, y - p.tall * UP - .32, 1.18, p.tall * UP + .4, .3); c.stroke(); }
      s.t.forEach((A, i) => { const all = whole(p, A, s.d[i]), k0 = sel === i ? A.length - bunch(A, s.d[i]) : 99; A.forEach((col, k) => { let [x, y] = at(i, k); const h = hops.find(h => h.i === i && h.k === k); if (h && t < h.t + h.ms) { fly.push([h, col, x, y]); return; } if (shaky && shaky.i === i) x += Math.sin((t - shaky.t) / 24) * .05; if (k >= k0) y -= .34 * Math.min(1, (t - lift) / 110) + Math.sin((t - lift) / 300 + k) * .02; toad(c, col, k < s.d[i] ? 2 : all ? 1 : 0, x, y, 1); }); });
      for (const [h, col, x, y] of fly) { const u = Math.max(0, (t - h.t) / h.ms), e = u * u * (3 - 2 * u), peak = Math.min(h.y, y) - .9, X = h.x + (x - h.x) * e, Y = (1 - u) * (1 - u) * h.y + 2 * u * (1 - u) * (2 * peak - (h.y + y) / 2) + u * u * y; toad(c, col, 0, X, Math.max(.9, Y), 1); }
    });
    G.el.firstChild.style.borderRadius = 0; const run = () => { cancelAnimationFrame(raf); const step = () => { const t = now(); hops = hops.filter(h => t < h.t + h.ms); if (shaky && t > shaky.t + 240) shaky = null; paint(); if (G.alive() && (hops.length || shaky || sel >= 0 && !ZOG.still())) raf = requestAnimationFrame(step); }; step(); };
    const hit = (x, y) => { const row = Math.max(0, Math.min(rows - 1, Math.floor(y / RH))); let best = -1, d = CW * .75; for (let i = row * per; i < Math.min(n, (row + 1) * per); i++) { const e = Math.abs(spot(i)[0] - x); if (e < d) { d = e; best = i; } } return best; };
    const nope = (i, t) => { sel = -1; if (!ZOG.still()) shaky = { i, t: now() }; G.hint = null; G.say = t || ''; const say = G.say; G.draw(); G.say = say; };
    return {
      w: W, h: H, cursor: () => ({ cols: per, rows, x: W / 2 - per * CW / 2, y: 0, cw: CW, ch: RH, row: j => { const many = j ? n - per : per; return { cols: many, x: W / 2 - many * CW / 2 }; } }),
      draw() {
        const s = G.s, k = JSON.stringify(s); if (k !== last || G.hint) { sel = -1; if (k !== last) G.say = ''; }
        if (prev && k !== last && !ZOG.still()) { const from = prev.findIndex((A, i) => A.length > s.t[i].length), to = prev.findIndex((A, i) => A.length < s.t[i].length), moved = from >= 0 && to >= 0 ? s.t[to].length - prev[to].length : 0, alone = prev.every((A, i) => i === from || i === to || A.length === s.t[i].length); if (moved > 0 && alone && prev[from].length - s.t[from].length === moved) { const t = now(); hops = range(moved).map(j => { const [x, y] = at(from, prev[from].length - 1 - j); return { i: to, k: prev[to].length + j, x, y: y - (woke === from ? .34 : 0), t: t + j * 70, ms: 330 }; }); } else hops = []; }
        prev = s.t.map(A => A.slice()); last = k; woke = -1; run();
      },
      tap(x, y) {
        const i = hit(x, y), s = G.s; if (i < 0) return; if (p.max && s.m >= p.max) return nope(i, 'You\'re out of moves. Undo a few and try another way.'); if (sel === i) { sel = -1; G.say = ''; return run(); }
        if (sel >= 0) { if (legal(p, s, [sel, i])) { const a = sel; woke = a; return G.commit(s => { apply(p, s, [a, i]); }); } if (!s.t[i].length || whole(p, s.t[i], s.d[i])) return nope(i, s.t[i].length ? 'That stool is full.' : 'They already have a stool to themselves.'); }
        if (!s.t[i].length) return; if (whole(p, s.t[i], s.d[i])) return nope(i); if (!G.hint || !G.hint.m || G.hint.m[0] !== i) G.hint = null; /* a hint stays up until its toads have hopped */ const had = sel, A = s.t[had]; sel = i; lift = now(); G.say = had >= 0 ? top(A) === top(s.t[i]) ? 'That stool is full, so these toads are up now.' : '' : ''; const keep = sel, say = G.say; G.draw(); sel = keep; G.say = say; run();
      }
    };
  }
});
ZOG.get('toadstool').parts = { start, legal, apply, solve, moves, settled, wing, next, sift, breaks, keyOf, copy, LV };
}
