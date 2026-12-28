/* Slimeslide: tilt a dish of slimes. Matching ones ooze together and double. Fill orders, scrub mold, free slimes from amber and wear down the Gloop. */
{
const { rng, int, pick, shuffle, range } = ZOG;
/* In a dish, 0 is empty, 1 is a slime worth 2, 2 is worth 4, 3 is worth 8 and so on. Rocks and pegs block the way. */
const ROCK = 98, PEG = 99, size = v => v > 0 && v < 90, worthOf = v => 1 << v;
/* t = how hard the dish is, slack = spare slides over what a good player needs. */
const LV = { easy: { t: .1, slack: 1.75 }, medium: { t: .4, slack: 1.5 }, hard: { t: .75, slack: 1.35 }, expert: { t: 1.1, slack: 1.22 } };
/* Some goals take about as long however you play, so they get fewer spare slides. */
const SPARE = { grow: .6, orders: .42, mold: 1.15, amber: 1.1, boss: 1 };
const DRIP = 'drip', CLASSIC = 'classic';
const SHAPE = {};
/** Every line of cells a slide runs along, front first, for left, up, right and down; and each cell's neighbors. */
function shape(w, h) {
  const k = w * 10 + h; if (SHAPE[k]) return SHAPE[k];
  const rows = range(h).map(y => range(w).map(x => y * w + x)), cols = range(w).map(x => range(h).map(y => y * w + x)), back = L => L.map(a => a.slice().reverse());
  const near = range(w * h).map(i => { const x = i % w, y = Math.floor(i / w), a = []; if (x) a.push(i - 1); if (x < w - 1) a.push(i + 1); if (y) a.push(i - w); if (y < h - 1) a.push(i + w); return a; });
  // How much a cell likes big slimes, measured from each corner
  const pull = [0, 1, 2, 3].map(c => range(w * h).map(i => { const x = i % w, y = Math.floor(i / w), a = c & 1 ? w - 1 - x : x, b = c & 2 ? h - 1 - y : y; let v = 1; for (let q = 0; q < a + b * 1.5; q++) v *= .62; return v; }));
  return SHAPE[k] = { lines: [rows, cols, back(rows), back(cols)], near, pull };
}
/** Slide one way. c = the dish, a = which slimes are stuck in amber. Returns the new dish, where each slime came from and where slimes merged, or null if nothing moves. */
function slide(c, a, d, w, h) {
  const o = c.slice(), b = a.slice(), from = {}, hits = []; let moved = false;
  for (const L of shape(w, h).lines[d]) {
    let slot = 0, to = -1;
    for (let i = 0; i < L.length; i++) {
      const e = L[i], v = c[e]; if (!v) continue;
      if (v >= ROCK) { slot = i + 1; to = -1; continue; }
      if (a[e]) { slot = i + 1; to = e; continue; } // stuck, but the next slime along can ooze into it
      if (to >= 0 && o[to] === v) { o[e] = 0; o[to] = v + 1; b[to] = 0; (from[to] = from[to] || [to]).push(e); hits.push(to); to = -1; moved = true; continue; }
      to = L[slot++]; if (to !== e) { o[e] = 0; o[to] = v; moved = true; } from[to] = [e];
    }
  }
  return moved ? { c: o, a: b, from, hits } : null;
}
/** What a slide's merges do: scrub mold, crack rocks next to them, hurt the Gloop and fill orders. */
function settle(p, s, m, out) {
  const { near } = shape(p.w, p.h); s.c = m.c; s.a = m.a; s.k++;
  for (const e of m.hits) {
    const v = s.c[e]; if (s.m[e]) { s.m[e]--; out.push(['mold', e]); }
    let hit = false; for (const q of near[e]) { if (s.c[q] === ROCK) { s.c[q] = 0; out.push(['rock', q]); } if (s.hp && p.boss.at.includes(q)) hit = true; }
    if (hit) { s.hp = Math.max(0, s.hp - worthOf(v)); out.push(['hit', e, worthOf(v)]); if (!s.hp) for (const q of p.boss.at) s.c[q] = 0; }
    if (p.orders) { const q = p.orders.findIndex(([x, n], i) => x === v && s.got[i] < n); if (q >= 0) { s.got[q]++; s.c[e] = 0; out.push(['order', e, q, v]); } }
  }
}
/** A small new slime. It depends only on the dish and the turn, so Undo replays the same way. */
function spawn(p, s, out) {
  const free = []; s.c.forEach((v, i) => { if (!v) free.push(i); }); s.n++; if (!free.length) return -1;
  const r = rng(p.seed + s.n * 7919), e = free[Math.floor(r() * free.length)]; s.c[e] = r() < .9 ? 1 : 2; if (out) out.push(['new', e]); return e;
}
/** One whole turn. Returns what happened, or null if nothing can move that way. */
function turn(p, s, d) {
  const m = slide(s.c, s.a, d, p.w, p.h); if (!m) return null; const out = [['slid', m.from]]; settle(p, s, m, out);
  if (won(p, s)) return out; spawn(p, s, out);
  if (s.hp && s.k % p.boss.every === 0) { const free = range(s.c.length).filter(i => !s.c[i]); if (free.length > 2) { const e = pick(rng(p.seed + s.k * 104729), free); s.c[e] = ROCK; out.push(['spit', e]); } }
  return out;
}
const top = s => s.c.reduce((a, v) => size(v) && v > a ? v : a, 0);
const won = (p, s) => p.goal === 'grow' ? top(s) >= p.want : p.goal === 'orders' ? p.orders.every(([, n], i) => s.got[i] >= n) : p.goal === 'mold' ? !s.m.some(Boolean) : p.goal === 'amber' ? !s.a.some(Boolean) : !s.hp;
const jammed = (p, s) => [0, 1, 2, 3].every(d => !slide(s.c, s.a, d, p.w, p.h));
const limit = (p, s) => p.slides ? p.slides + 2 * s.kit[3] : 1e9;

/** How promising a dish looks. The stand-in player and the hints both go by this. */
function value(p, s) {
  const { near, pull } = shape(p.w, p.h), c = s.c, n = c.length; let free = 0, pairs = 0, rough = 0, big = 0, rocks = 0, v = 0;
  for (let i = 0; i < n; i++) {
    const a = c[i]; if (!a) { free++; continue; } if (a === ROCK) { rocks++; continue; } if (a === PEG) continue; if (a > big) big = a;
    for (const q of near[i]) if (q > i && size(c[q])) { const e = Math.abs(a - c[q]); rough += e; if (!e) { pairs++; if (s.m[i] || s.m[q]) v += 2; } }
  }
  let best = 0; for (const P of pull) { let w = 0; for (let i = 0; i < n; i++) if (size(c[i])) w += worthOf(c[i]) * P[i]; if (w > best) best = w; }
  v += best / worthOf(big) * 7 + Math.min(free, 8) * 2 + pairs * 1.6 - rough * .55 - rocks * 1.5;
  if (p.goal === 'grow') v += big * 3;
  else if (p.goal === 'orders') {
    let most = 0; p.orders.forEach(([x, k], i) => { v += s.got[i] * x * 7; if (s.got[i] < k && x > most) most = x; });
    for (let i = 0; i < n; i++) if (size(c[i])) { if (c[i] >= most) v -= 5; else if (p.orders.some(([x, k], q) => x === c[i] && s.got[q] < k)) v -= 1; }
    v += Math.min(big, most - 1) * 2;
  } else if (p.goal === 'mold') { for (let i = 0; i < n; i++) v -= s.m[i] * 9; }
  else if (p.goal === 'amber') { for (let i = 0; i < n; i++) if (s.a[i]) { let close = 0; for (const q of near[i]) if (size(c[q]) && !s.a[q] && c[q] <= c[i]) close = Math.max(close, c[q] / c[i]); v += close * 7 - 26; } }
  else { v -= s.hp / p.boss.hp * 70; for (const e of p.boss.at) for (const q of near[e]) if (size(c[q])) v += c[q] * .5; }
  return v;
}
const copy = s => Object.assign({}, s, { got: s.got.slice(), m: s.m.slice() });
/** The best way to slide, looking `deep` turns ahead. slip = how sloppy the player is. Returns [value, direction], or direction -1 if it's jammed. */
function think(p, s, deep, slip, r) {
  let best = -1e9, dir = -1;
  for (const d of [0, 3, 2, 1]) {
    const m = slide(s.c, s.a, d, p.w, p.h); if (!m) continue; const q = copy(s); settle(p, q, m, []); let v;
    if (won(p, q)) v = 1e6; else if (!deep) v = value(p, q);
    else { const free = []; q.c.forEach((x, i) => { if (!x) free.push(i); }); const step = Math.max(1, Math.floor(free.length / 4)); let k = 0; v = 0; for (let i = 0; i < free.length; i += step) { const z = copy(q); z.c = q.c.slice(); z.c[free[i]] = 1; v += Math.max(-200, think(p, z, deep - 1, 0)[0]); k++; } v = k ? v / k : -200; }
    if (slip) v += (r() - .5) * slip; if (v > best) { best = v; dir = d; }
  }
  return [best, dir];
}
/** Play on from here with no helpers. Returns the slides it took to win, or 0. */
function playout(p, s, deep, most) { const q = JSON.parse(JSON.stringify(s)); while (!won(p, q)) { if (q.k >= most) return 0; const d = think(p, q, deep, 0)[1]; if (d < 0) return 0; turn(p, q, d); } return q.k; }

/** What a slide would do, as the most useful thing about it. Returns { say(past), score }: the words for it, and how much it counts. */
function because(p, s, d) {
  const m = slide(s.c, s.a, d, p.w, p.h); if (!m) return null; const hits = m.hits.map(e => m.c[e]), freed = range(s.a.length).filter(i => s.a[i] && !m.a[i]).map(i => worthOf(s.c[i])), q = copy(s), out = []; settle(p, q, m, out); const of = k => out.filter(o => o[0] === k), n = k => ['', 'one', 'two', 'three', 'four', 'five', 'six'][k] || k, the = L => list(L.map(v => 'the ' + v)), an = v => (v === 8 ? 'an ' : 'a ') + v;
  const O = of('order').map(o => worthOf(o[3])), M = of('mold').length, H = of('hit').reduce((a, o) => a + o[2], 0), K = of('rock').length, big = Math.max(0, ...hits), score = O.reduce((a, v) => a + 6 + Math.log2(v) * 6, 0) + M * 9 + freed.length * 26 + (H ? 6 + H / p.boss.hp * 70 : 0) + K * 2 + hits.reduce((a, v) => a + v, 0);
  const is = (now, then) => ({ say: past => past ? then : now, score }), join = (...L) => is(list(L.filter(Boolean).map(t => t[0])), list(L.filter(Boolean).map(t => t[1])));
  if (O.length || M || H || freed.length) return join(O.length && [`makes ${the(O)} for your orders`, `made ${the(O)} for your orders`], freed.length && [`frees ${the(freed)} from the amber`, `freed ${the(freed)} from the amber`], M && [`scrubs ${n(M)} moldy ${M === 1 ? 'spot' : 'spots'}`, `scrubbed ${n(M)} moldy ${M === 1 ? 'spot' : 'spots'}`], H && [`hits the Gloop for ${H}`, `hit the Gloop for ${H}`]);
  if (K) return join([`cracks ${n(K)} ${K === 1 ? 'rock' : 'rocks'}`, `cracked ${n(K)} ${K === 1 ? 'rock' : 'rocks'}`]);
  if (big) { const more = hits.length > 1 ? `${n(hits.length)} pairs at once, up to ${an(worthOf(big))}` : ''; return more ? is(`merges ${more}`, `merged ${more}`) : is(`turns two ${worthOf(big - 1)}s into ${an(worthOf(big))}`, `turned two ${worthOf(big - 1)}s into ${an(worthOf(big))}`); }
  let pair = 0; for (const e of [0, 1, 2, 3]) { const z = slide(q.c, q.a, e, p.w, p.h); if (z) for (const i of z.hits) pair = Math.max(pair, z.c[i] - 1); } if (pair) return is(`lines up your two ${worthOf(pair)}s, so they can merge next`, `lined up two ${worthOf(pair)}s`);
  const t = top(q), corner = [0, p.w - 1, q.c.length - p.w, q.c.length - 1].some(i => q.c[i] === t); return corner && t > 2 ? is(`keeps your ${worthOf(t)} in the corner, out of the way`, `kept the ${worthOf(t)} in the corner`) : is('keeps the most room', 'kept the most room');
}
/** Keep the slide that did the most, and the one that lost the most ground next to the best one there was. */
function remember(p, s, d) {
  const V = [0, 1, 2, 3].map(e => { const m = slide(s.c, s.a, e, p.w, p.h); if (!m) return -1e9; const q = copy(s); settle(p, q, m, []); return won(p, q) ? 1e6 : value(p, q); }), e = V.indexOf(Math.max(...V)), b = because(p, s, d), lost = V[e] - V[d]; return { best: b && b.score > 3 && (!s.best || b.score > s.best[0]) ? [+b.score.toFixed(1), s.k + 1, d, b.say(true)] : s.best, miss: lost > 9 && lost < 1e5 && (!s.miss || lost > s.miss[0]) && because(p, s, e).score > 5 ? [+lost.toFixed(1), s.k + 1, d, e, because(p, s, e).say(true)] : s.miss };
}
/** Every merge of a slide, written as a sum. */
const sums = (p, s, d) => { const m = slide(s.c, s.a, d, p.w, p.h); return m ? m.hits.map(e => worthOf(m.c[e])).sort((a, b) => b - a).map(v => `${v / 2} + ${v / 2} = ${v}`) : []; };

const LANDS = ['Kitchen Sink', 'Potion Shelf', 'Moldy Cellar', 'Amber Mine', 'Rock Pool', 'Gloop Gutter'];
const landName = c => LANDS[c % 6] + (c > 5 ? ' ' + (Math.floor(c / 6) + 1) : '');
const NEWS = { 1: 'Swipe to tilt the dish. Two slimes with the same number ooze together and double.', 2: 'New goal: orders. When you make a slime that\'s on the list, it gets scooped up.', 3: 'New: pegs. Slimes slide up against them and stop.', 4: 'New goal: mold. Merge slimes on a moldy spot to scrub it clean.',
  5: 'New helper: Pop. Tap it, then a slime or rock, to burst it.', 6: 'New: rocks. Merge slimes right next to one to crack it.', 7: 'New goal: amber. A stuck slime can\'t move. Slide a matching one into it to set it free.', 8: 'New helper: Swap. Tap it, then two slimes, to trade their places.', 10: 'Boss! Merge slimes right next to the Gloop. Bigger merges hurt more.', 12: 'New helper: Feed. Tap it, then a slime, to double it.' };
/** The Drip: endless dishes made by the game. Every ten stages is a new place, and its last stage has the Gloop. */
function drip(num) {
  const land = Math.floor((num - 1) / 10), k = (num - 1) % 10, t = Math.min(1.2, (num - 1) / 65), first = ['grow', 'orders', 'orders', 'mold', 'grow', 'orders', 'amber', 'mold', 'orders', 'boss'];
  const goal = !land ? first[k] : k === 9 ? 'boss' : [['orders', 'mold', 'amber', 'grow'], ['orders', 'grow', 'orders', 'mold'], ['mold', 'orders', 'mold', 'amber'], ['amber', 'orders', 'amber', 'mold'], ['orders', 'amber', 'grow', 'mold'], ['mold', 'amber', 'orders', 'boss']][land % 6][(k + (k >> 2) + land) % 4];
  return { goal, t, slack: +(1.9 - .55 * Math.min(1, t)).toFixed(3), land: land % 6, pegs: num > 2, rocks: num === 6 ? 3 : num < 6 ? 0 : land % 6 === 4 || k % 4 === 1 ? 1 + Math.round(t * 3) : 0, small: num < 3 };
}
/** Lay out a dish for a goal. */
function build(r, L) {
  const t = L.t, big = L.goal === 'boss' || r() < .25 + t * .4, [w, h] = L.small ? [4, 4] : big ? pick(r, [[5, 5], [5, 5], [4, 6], [5, 6]].slice(0, L.goal === 'boss' ? 2 : 4)) : pick(r, [[4, 4], [4, 5], [5, 4], [4, 4]]), n = w * h;
  const c = Array(n).fill(0), at = (x, y) => y * w + x, cut = [], p = { w, h, goal: L.goal }, twin = i => n - 1 - i; let boss = null;
  if (L.goal === 'boss') { const x = 1 + int(r, w - 3), y = 1 + int(r, h - 3); boss = [at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)]; boss.forEach(i => { c[i] = PEG; }); }
  else if (L.pegs && n > 16) { const how = int(r, 5); if (how === 0) cut.push(0, w - 1, n - w, n - 1); else if (how === 1) cut.push(...pick(r, [[0, n - 1], [w - 1, n - w]])); else if (how < 4) { const i = int(r, n); c[i] = c[twin(i)] = PEG; } }
  else if (L.pegs && r() < .5) c[int(r, n)] = PEG;
  cut.forEach(i => { c[i] = PEG; });
  const open = () => shuffle(r, range(n).filter(i => !c[i]));
  open().slice(0, Math.min(L.rocks || 0, n - 14)).forEach(i => { c[i] = ROCK; });
  const amber = Array(n).fill(0), mold = Array(n).fill(0);
  if (L.goal === 'grow') p.want = t < .06 ? 5 : t < .55 ? 6 : 7;
  if (L.goal === 'orders') { let mass = 26 + t * 95; const list = {}; while (mass > 5) { const x = (t < .3 ? 3 : 4) + int(r, t < .1 ? 2 : 3); if (worthOf(x) > mass + 8 || Object.keys(list).length > 2 && !list[x]) { mass -= 2; continue; } list[x] = (list[x] || 0) + 1; mass -= worthOf(x); } p.orders = Object.entries(list).map(([x, k]) => [+x, k]); }
  if (L.goal === 'mold') { const m = open().slice(0, 4 + Math.round(t * 9)); m.forEach((i, q) => { mold[i] = t > .5 && q % 3 === 0 ? 2 : 1; }); }
  if (L.goal === 'amber') { const { near } = shape(w, h), m = []; for (const i of open()) if (m.length < 2 + Math.round(t * 3) && !near[i].some(q => amber[q]) && near[i].filter(q => c[q] < ROCK).length > 1) { amber[i] = 1; c[i] = 3 + int(r, t < .3 ? 2 : 3); m.push(i); } }
  if (boss) p.boss = { at: boss, hp: Math.round((70 + t * 190) / 10) * 10, every: t < .3 ? 9 : t < .8 ? 7 : 6 };
  return Object.assign(p, { c, cut, amber, mold, seed: int(r, 1e9) });
}
const KIT = [['Pop', 'Burst a slime or rock, once more each stage', 4, 2], ['Swap', 'Trade two slimes, once more each stage', 4, 2], ['Feed', 'Double a slime, once more each stage', 3, 2], ['Deep dish', '2 more slides each stage', 5, 1]];
/* State: c = the dish, a = stuck in amber, m = mold left, got = orders filled, hp = the Gloop's health, k = slides used, n = slimes added, use = helpers left (pop, swap, feed), kit = your upgrades, help = times you used Undo or a hint. */
function start(p, R) {
  const kit = KIT.map((_, i) => p.stage && R && R.kit && R.kit[i] || 0), s = { c: p.c.slice(), a: p.amber.slice(), m: p.mold.slice(), got: (p.orders || []).map(() => 0), hp: p.boss ? p.boss.hp : 0, k: 0, n: 0, kit, use: [5, 8, 12].map((from, i) => p.stage >= from ? 1 + kit[i] : 0), help: 0 };
  spawn(p, s); spawn(p, s); return s;
}
async function make(r, level, breathe, num) {
  if (level === CLASSIC) return { w: 4, h: 4, goal: 'grow', want: 11, c: Array(16).fill(0), cut: [], amber: Array(16).fill(0), mold: Array(16).fill(0), seed: int(r, 1e9), slides: 0 };
  const stage = level === DRIP, L = stage ? drip(num) : Object.assign({ pegs: true, rocks: r() < .5 ? 1 + Math.round(LV[level].t * 2) : 0, land: int(r, 6), goal: pick(r, level === 'easy' ? ['orders', 'grow', 'mold'] : level === 'medium' ? ['orders', 'mold', 'amber', 'orders', 'grow'] : ['orders', 'mold', 'amber', 'boss']) }, LV[level]);
  const p = build(r, L); await breathe(); p.land = L.land;
  // A good player who can't see what's coming, with no helpers, has to be able to win this dish.
  const k = playout(p, start(p), 1, 90); if (k < (num < 3 && stage ? 6 : 14) || k > ({ boss: 45, grow: 38 }[L.goal] || 28) + L.t * 60) return null; // not over at once, and not a slog
  p.par = Math.ceil(k * (1 + (L.slack - 1) * SPARE[L.goal] * .3)); p.slides = Math.ceil(k * (1 + (L.slack - 1) * SPARE[L.goal])) + 1; if (stage) { p.stage = num; p.tip = NEWS[num] || ''; } return p;
}

/* ---------- Looks ---------- */
const HUE = ['#8fdc5c', '#4cc78a', '#2bb3b8', '#3c8fe0', '#6a72e6', '#9c5fe0', '#d055c8', '#ee4f8b', '#f2693f', '#f39a21', '#f2c81e'];
const DISH = [['#5fb5aa', '#75c7bc'], ['#8d7cc4', '#a596d6'], ['#6f8f74', '#88a88c'], ['#b98a4e', '#cfa468'], ['#6d8bab', '#86a3c0'], ['#a0668c', '#b880a4']]; // dish and cell colors for each land
/* What your biggest slime wears. h = how tall it is. The number is how many Drip stars unlock it; the last comes from the daily trials. */
const WEAR = [['Plain', 0], ['Freckles', 15], ['Bow tie', 35], ['Party hat', 60], ['Shades', 90], ['Horns', 125], ['Top hat', 170], ['Golden crown', -1]];
const dress = (i, h, z) => ['', `<g fill="#10292d" opacity=".45">${[[-.62, -.3], [-.74, -.18], [-.52, -.16], [.62, -.3], [.74, -.18], [.52, -.16]].map(([x, y]) => `<circle cx="${x * z}" cy="${y * h}" r=".022"/>`).join('')}</g>`,
  `<path d="M0 .33L-.15 .25V.43zM0 .33L.15 .25V.43z" fill="#e0315a"/><circle cy=".34" r=".04" fill="#a81f42"/>`, `<path d="M-.13 ${-h + .05}L.02 ${-h - .24}.15 ${-h + .05}z" fill="#ffd23f"/><path d="M-.09 ${-h - .03}L.12 ${-h - .03} .08 ${-h - .11}-.05 ${-h - .11}z" fill="#ee4f8b"/><circle cx=".02" cy="${-h - .24}" r=".045" fill="#fff"/>`,
  `<path d="M${-z * .75} ${-h * .52}H${z * .75}L${z * .62} ${-h * .22}H${z * .14}L0 ${-h * .4}L${-z * .14} ${-h * .22}H${-z * .62}z" fill="#12202b"/><path d="M${-z * .55} ${-h * .46}L${-z * .4} ${-h * .46}L${-z * .5} ${-h * .3}zM${z * .28} ${-h * .46}L${z * .42} ${-h * .46}L${z * .32} ${-h * .3}z" fill="#fff" opacity=".6"/>`,
  `<path d="M${-z * .6} ${-h * .8}Q${-z * 1.05} ${-h - .1} ${-z * .7} ${-h - .18}Q${-z * .75} ${-h} ${-z * .25} ${-h * .95}zM${z * .6} ${-h * .8}Q${z * 1.05} ${-h - .1} ${z * .7} ${-h - .18}Q${z * .75} ${-h} ${z * .25} ${-h * .95}z" fill="#d8392f"/>`,
  `<path d="M-.22 ${-h + .06}H.22V${-h}H-.22zM-.14 ${-h + .01}V${-h - .24}H.14V${-h + .01}z" fill="#22202e"/><path d="M-.14 ${-h - .03}H.14V${-h - .09}H-.14z" fill="#e0315a"/>`, `<path d="M-.17 ${-h + .07}L-.21 ${-h - .16}-.08 ${-h - .05} 0 ${-h - .2} .08 ${-h - .05} .21 ${-h - .16} .17 ${-h + .07}z" fill="#ffc93c" stroke="#a86a00" stroke-width=".015"/><circle cy="${-h}" r=".03" fill="#e0315a"/>`][i] || '';
/** A slime. v = 1 for a 2, 2 for a 4 and so on. */
function slime(v, x = 0, y = 0, wear = 0) {
  const k = Math.min(v - 1, 10), z = .3 + k * .015, h = z * (1.02 + k * .02), n = String(worthOf(v)), e = z * .36;
  return `<g transform="translate(${x + .5} ${y + .5})"><g class="body"><path d="M${-z - .03} .38C${-z - .06} ${-h * .9} ${-z * .5} ${-h} 0 ${-h}S${z + .06} ${-h * .9} ${z + .03} .38Q${z * .6} .45 ${z * .35} .38T${-z * .3} .4T${-z - .03} .38z" fill="${HUE[k]}"/><path d="M${-z * .62} ${-h * .5}Q${-z * .5} ${-h * .8} ${-z * .2} ${-h * .84}" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width=".05" stroke-linecap="round"/><circle cx="${-e}" cy="${-h * .42}" r=".065" fill="#fff"/><circle cx="${e}" cy="${-h * .42}" r=".065" fill="#fff"/><circle cx="${-e + .01}" cy="${-h * .4}" r=".035" fill="#12363a"/><circle cx="${e + .01}" cy="${-h * .4}" r=".035" fill="#12363a"/><text y=".28" font-size="${[0, .4, .37, .31, .26][n.length]}" font-weight="800" text-anchor="middle" fill="#10292d">${n}</text>${wear ? dress(wear, h, z) : ''}</g></g>`;
}
const rock = (x, y) => `<g transform="translate(${x + .5} ${y + .5})"><g class="body"><path d="M-.36 .34L-.4 0-.22-.3.1-.36.36-.12.4.34z" fill="#7d7a8c"/><path d="M-.36 .34L-.4 0-.22-.3-.08-.02-.14.34z" fill="#625f72"/><path d="M-.22-.3L.1-.36.36-.12.08-.06-.08-.02z" fill="#a3a0b2"/></g></g>`;
const peg = (x, y) => `<g transform="translate(${x + .5} ${y + .5})"><circle cy=".06" r=".33" fill="#0f373c" opacity=".3"/><circle r=".33" fill="#48606a"/><circle cy="-.03" r=".27" fill="#6d8894"/><path d="M-.12-.03H.12M0-.15V.09" stroke="#48606a" stroke-width=".07" stroke-linecap="round"/></g>`;
const moldy = (x, y, n) => `<g transform="translate(${x} ${y})"><rect x=".04" y=".04" width=".92" height=".92" rx=".16" fill="${n > 1 ? '#39422a' : '#59663a'}"/><g fill="${n > 1 ? '#77873f' : '#93a653'}"><circle cx=".17" cy=".18" r=".1"/><circle cx=".84" cy=".15" r=".07"/><circle cx=".5" cy=".12" r=".06"/><circle cx=".12" cy=".55" r=".06"/><circle cx=".88" cy=".5" r=".09"/><circle cx=".16" cy=".86" r=".07"/><circle cx=".85" cy=".85" r=".1"/>${n > 1 ? '<circle cx=".33" cy=".3" r=".07"/><circle cx=".68" cy=".7" r=".08"/><circle cx=".34" cy=".68" r=".06"/><circle cx=".67" cy=".32" r=".06"/>' : ''}</g></g>`;
const amberOf = (x, y) => `<g transform="translate(${x} ${y})"><rect x=".05" y=".05" width=".9" height=".9" rx=".2" fill="#ffb01f" fill-opacity=".45" stroke="#c97a00" stroke-width=".07"/><path d="M.18 .42V.3Q.18.18 .3.18H.44" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".9"/></g>`;
const gloop = (x, y, hurt) => `<g transform="translate(${x + 1} ${y + 1})"><g class="body"><path d="M-.93.86C-1.050-.3-.7-.86 0-.9S1.050-.3.93.86Q.7 1.020.46.86T0 .9T-.46.86T-.93.86z" fill="#5b3a86"/><path d="M-.62-.36Q-.5-.66-.2-.72" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".09" stroke-linecap="round"/><circle cx=".58" cy=".5" r=".1" fill="#7a55ab"/><circle cx="-.66" cy=".42" r=".07" fill="#7a55ab"/><circle cx="-.32" cy="-.2" r=".22" fill="#fff"/><circle cx=".32" cy="-.2" r=".22" fill="#fff"/><circle cx="-.27" cy="-.15" r=".1" fill="#1d1030"/><circle cx=".27" cy="-.15" r=".1" fill="#1d1030"/><path d="M-.58-.5L-.14-.32M.58-.5L.14-.32" stroke="#2f1b4d" stroke-width=".1" stroke-linecap="round"/>${hurt ? '<path d="M-.3.42Q0 .2.3.42" fill="none" stroke="#1d1030" stroke-width=".09" stroke-linecap="round"/>' : '<path d="M-.42.2H.42Q.36.62 0 .62T-.42.2z" fill="#1d1030"/><path d="M-.3.2H-.12L-.21.34zM.12.2H.3L.21.34z" fill="#fff"/>'}</g></g>`.replace(/(\.\d+?)0+(?=\D)/g, '$1');
const BUBBLE = '<svg viewBox="0 0 16 16" width="16" height="16" aria-label="bubbles"><circle cx="8" cy="8" r="7" fill="#2bb3b8"/><path d="M4.500 7.500Q5 4.500 8 4" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/></svg>'.replace(/(\.\d)00/g, '$1');
const WAY = ['left', 'up', 'right', 'down'], TOOLS = ['Pop', 'Swap', 'Feed'], list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const goalText = p => p.goal === 'grow' ? `Grow a ${worthOf(p.want)}.` : p.goal === 'orders' ? `Fill the orders: ${list(p.orders.map(([x, n]) => `${n} × ${worthOf(x)}`))}.` : p.goal === 'mold' ? 'Scrub away all the mold. Merge slimes on top of it.' : p.goal === 'amber' ? 'Free every slime from the amber.' : 'Beat the Gloop. Merge slimes right next to it.';

ZOG.add({
  id: 'slimeslide', name: 'Slimeslide', kind: 'Merging slimes', rev: 1, noTime: true, unit: 'dish',
  goal: 'Tilt a dish of slimes. Matching ones ooze together and double. Fill orders, scrub mold, free slimes from amber and beat the Gloop before you run out of slides.',
  theme: { bg: '#c4efe8', rise: '#a2ddd4', line: '#76c2b7', text: '#0f373c', dim: '#2f6166', hot: '#c2255c', ink: '#fff5f8' },
  art: `<rect width="120" height="90" fill="#7fcfc4"/><rect x="6" y="-20" width="108" height="104" rx="12" fill="#5fb5aa"/><g fill="#75c7bc"><rect x="12" y="6" width="30" height="34" rx="7"/><rect x="45" y="6" width="30" height="34" rx="7"/><rect x="78" y="6" width="30" height="34" rx="7"/><rect x="12" y="44" width="30" height="34" rx="7"/><rect x="45" y="44" width="63" height="34" rx="7"/></g><g transform="translate(9 5) scale(36)">${slime(3)}</g><g transform="translate(75 5) scale(36)">${slime(1)}</g><g transform="translate(9 43) scale(36)">${slime(6)}</g><g transform="translate(58 43) scale(36)">${slime(6)}</g><path d="M52 60h-8m3.5-4l-4 4 4 4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  keys: 'Arrow keys or WASD slide.',
  rules: ["Swipe to tilt the dish. Every slime slides as far as it will go.", "Two slimes with the same number ooze into one that's worth double. A small new slime appears after every slide.", "Each dish has a goal and a number of slides, shown above it. Every dish can be won.",
    ...[[slime(5), 'Orders', 'Make the slimes on the list. Each one is scooped up as soon as you make it.'], [moldy(0, 0, 1), 'Mold', 'Merge two slimes on a moldy spot to scrub it. Dark mold needs two scrubs.'], [slime(4) + amberOf(0, 0), 'Amber', 'A slime in amber is stuck. Slide a matching slime into it to set it free.'], [rock(0, 0), 'Rocks', 'They block the way. Merge slimes right next to one to crack it.'], [`<g transform="scale(.5)">${gloop(0, 0)}</g>`, 'The Gloop', 'Merge slimes right next to it to hurt it. A bigger merge hurts more. It spits out rocks.']].map(([a, n, t]) => `<svg viewBox="0 0 1 1" width="46" height="46" style="float:left;margin:0 12px 2px 0" aria-hidden="true">${a}</svg><div style="overflow:hidden"><b>${n}</b><br>${t}</div>`),
    "Out of slides or jammed? Tap Undo to back up as far as you like, or Clear to start over.", "<b>The Drip</b><br>Endless dishes, with a boss every ten stages. Win for one star, finish within the slide goal for another, and use no Undo or hints for a third. New stars pay bubbles, which buy upgrades.", "<b>Helpers</b><br>Only in the Drip. Pop bursts a slime or rock, Swap trades two slimes, and Feed doubles one, which counts as a merge. They don't use up a slide.", "<b>Write each merge as a sum</b> shows what every slide added up, like 16 + 16 = 32. In school mode it's on.", "Quick dishes and daily trials don't use helpers or upgrades. Classic is a plain dish with no limit on slides."],
  levels: { [DRIP]: { name: 'The Drip', info: 'A long trip, with a boss every ten dishes', stages: true }, easy: { name: 'Easy', info: 'A quick dish with slides to spare' }, medium: { name: 'Medium', info: 'Trickier goals, fewer spare slides' }, hard: { name: 'Hard', info: 'Bosses, and tighter still' }, expert: { name: 'Expert', info: 'Hardly a slide to waste' }, [CLASSIC]: { name: 'Classic', info: 'A plain dish. Grow a 2048' } },
  options: [{ key: 'sums', label: 'Write each merge as a sum', def: false, school: true }],
  aside: (p, s) => [s.best && `<b>Your best slide</b> was number ${s.best[1]}, ${WAY[s.best[2]]}. It ${s.best[3]}.`, s.miss && `Slide ${s.miss[1]} cost you the most: going ${WAY[s.miss[3]]} would have ${s.miss[4]}.`].filter(Boolean).join(' '),
  make, start, won, clock: () => '',
  stars: (p, s) => 1 + (s.k <= p.par) + !s.help,
  land: landName, coin: BUBBLE, coins: 'bubbles', shops: ZOG.shops({ kit: KIT, wear: WEAR, coin: BUBBLE, face: i => `<svg viewBox="-.02 -.2 1.04 1.14" aria-hidden="true">${slime(6, 0, 0, i)}</svg>` }),
  extra: (p, s) => p.stage ? `Done in ${many(s.k, 'slide')}, goal ${p.par}. ${s.help ? `Undo and hints: ${s.help}.` : 'No Undo or hints.'}` : p.slides ? `Done in ${many(s.k, 'slide')}, with ${p.slides - s.k} to spare.` : `You grew the ${worthOf(p.want)} in ${many(s.k, 'slide')}!`,
  status(p, s, G) {
    const told = G && G.sums && G.sums.k === s.k && G.opt('sums') ? G.sums.L : null, left = limit(p, s) - s.k, jam = jammed(p, s), aid = s.use.some(Boolean);
    if (left <= 0) return 'Out of slides. Tap Undo to back up, or Clear to start over.'; if (jam) return `The dish is jammed. ${aid ? 'Use a helper, or tap Undo to back up.' : 'Tap Undo to back up, or Clear to start over.'}`;
    if (told && told.length) return `${list(told)}.${p.slides && left < 6 ? ` Only ${many(left, 'slide')} left.` : ''}`; if (p.tip && s.k < 4) return p.tip; if (p.stage && !s.k) return `${goalText(p)} Star goals: ${p.par} slides, and no Undo or hints.`;
    return p.slides && left < 6 && s.k ? `Only ${many(left, 'slide')} left. ${goalText(p)}` : p.slides ? goalText(p) : `Biggest slime: ${worthOf(top(s))}. Grow a ${worthOf(p.want)}.`;
  },
  /** A hint always leads to a win: either on from here, or from the last point where that was still possible. */
  hint(p, s, G) {
    const most = limit(p, s), go = d => ({ text: `Slide ${WAY[d]}. It ${because(p, s, d).say()}.${p.slides ? ' You can still win from here.' : ''}`, d, label: `Slide ${WAY[d]}`, act: q => { turn(p, q, d); q.help++; } });
    if (!p.slides) { const d = think(p, s, s.c.filter(v => !v).length > 5 ? 1 : 2, 0)[1]; if (d >= 0) return go(d); }
    else if (s.k < most && playout(p, s, 1, most)) return go(think(p, s, 1, 0)[1]);
    const past = (G && G.hist || []).map(h => JSON.parse(h)); let n = past.length, step = p.slides ? 1 : 12, back = null;
    const good = q => p.slides ? q.k < most && playout(p, q, 1, most) : !jammed(p, q);
    while (n > 0 && !back) { const was = n; n = Math.max(0, n - step); step = Math.min(8, step + 1); if (good(past[n])) { back = past[n]; if (p.slides) for (let i = was - 1; i > n; i--) if (good(past[i])) { back = past[i]; break; } } } // the latest one that works
    const to = back || start(p, G && G.rec), gone = s.k - to.k;
    return { text: back ? `I can't find a win from here. ${many(gone, 'slide')} back, I still could.` : "I can't find a win from here, but a fresh start can still make it.", label: back ? `Go back ${gone}` : 'Start over', act: q => { const help = Math.max(q.help, to.help) + 1; Object.assign(q, JSON.parse(JSON.stringify(to)), { help }); } };
  },
  view(G) {
    const { p, el } = G, W = p.w, H = p.h, BAR = 1.02, n = W * H, X = i => i % W, Y = i => Math.floor(i / W), col = DISH[p.land || 0], still = matchMedia('(prefers-reduced-motion:reduce)').matches, wear = G.rec && G.rec.wear || 0;
    let last = '', trace = null, used = false, armed = -1, first = -1;
    const cells = range(n).filter(i => !p.cut.includes(i)), fixed = i => p.c[i] === PEG && !p.cut.includes(i) && !(p.boss && p.boss.at.includes(i));
    el.innerHTML = `<svg viewBox="-.08 ${-BAR - .08} ${W + .16} ${H + BAR + .16}"><g></g>${cells.map(i => `<rect x="${X(i) - .08}" y="${Y(i) - .08}" width="1.16" height="1.16" rx=".22" fill="${col[0]}"/>`).join('')}${cells.map(i => (X(i) < W - 1 && cells.includes(i + 1) ? `<path d="M${X(i) + .5} ${Y(i) - .08}h1v1.16h-1z" fill="${col[0]}"/>` : '') + (cells.includes(i + W) ? `<path d="M${X(i) - .08} ${Y(i) + .5}h1.16v1h-1.16z" fill="${col[0]}"/>` : '')).join('')}${cells.map(i => `<rect x="${X(i) + .04}" y="${Y(i) + .04}" width=".92" height=".92" rx=".16" fill="${col[1]}"/>`).join('')}<g></g><g>${cells.filter(fixed).map(i => peg(X(i), Y(i))).join('')}</g><g></g><g></g><g></g></svg>`;
    const [bar, low, , body, over, arrow] = [...el.firstChild.children].filter(e => e.tagName === 'g');
    const play = (e, frames, o) => e && e.animate && !still && e.animate(frames, o), at = i => `translate(${X(i) + .5}px,${Y(i) + .5}px)`;
    const move = d => { if (G.s.k >= limit(p, G.s)) { play(bar, [{ transform: 'none' }, { transform: 'translate(.08px,0)' }, { transform: 'translate(-.08px,0)' }, { transform: 'none' }], 220); return; } if (!slide(G.s.c, G.s.a, d, W, H)) return; armed = first = -1; const keep = remember(p, G.s, d); G.sums = { k: G.s.k + 1, L: sums(p, G.s, d) }; G.commit(s => { trace = turn(p, s, d); if (keep.best) s.best = keep.best; if (keep.miss) s.miss = keep.miss; }); };
    /** The strip above the dish: the goal on the left, slides left on the right. */
    function strip(s) {
      const left = limit(p, s) - s.k, mid = -BAR / 2 - .05, icon = (a, x, z = .72) => `<g transform="translate(${x} ${mid - z / 2}) scale(${z})">${a}</g>`, say = (t, x, y, z, o = '') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="800" fill="#fff" ${o}>${t}</text>`, room = W - (p.slides ? .98 : 0); let a = `<rect x="-.08" y="${-BAR - .08}" width="${W + .16}" height="${BAR - .1}" rx=".2" fill="#0f373c"/>`;
      if (p.goal === 'grow') a += icon(slime(p.want), .06) + say(p.slides ? 'Grow this' : `Grow a ${worthOf(p.want)}`, .86, mid - .02, .27) + say(`Biggest: ${worthOf(top(s))}`, .86, mid + .27, .22, 'opacity=".8"');
      if (p.goal === 'orders') p.orders.forEach(([x, k], i) => { const w = room / p.orders.length, l = k - s.got[i]; a += `<g ${l ? '' : 'opacity=".55"'}>${icon(slime(x), i * w - .02, .7)}${l ? say('×' + l, i * w + .66, mid + .11, .3) : `<path d="M${i * w + .7} ${mid}l.1.12.18-.24" fill="none" stroke="#8fdc5c" stroke-width=".08" stroke-linecap="round" stroke-linejoin="round"/>`}</g>`; });
      if (p.goal === 'mold') { const l = s.m.reduce((x, y) => x + y, 0), all = p.mold.reduce((x, y) => x + y, 0); a += icon(moldy(0, 0, 1), .06, .64) + say(l ? `${l} left` : 'Clean!', .82, mid - .02, .29) + `<rect x=".82" y="${mid + .13}" width="${room - 1}" height=".13" rx=".06" fill="#2f6166"/><rect x=".82" y="${mid + .13}" width="${(room - 1) * (1 - l / all)}" height=".13" rx=".06" fill="#8fdc5c"/>`; }
      if (p.goal === 'amber') { const l = s.a.filter(Boolean).length; a += icon(slime(4) + amberOf(0, 0), .06, .64) + say(l ? `${l} stuck` : 'All free!', .82, mid + .1, .32); }
      if (p.goal === 'boss') a += icon(`<g transform="scale(.5)">${gloop(0, 0, !s.hp)}</g>`, .04, .76) + say(s.hp ? `Gloop ${s.hp}` : 'Beaten!', .88, mid - .02, .27) + `<rect x=".88" y="${mid + .11}" width="${room - 1.06}" height=".17" rx=".08" fill="#2f6166"/><rect x=".88" y="${mid + .11}" width="${(room - 1.06) * s.hp / p.boss.hp}" height=".17" rx=".08" fill="#ee4f8b"/>`;
      if (p.slides) a += `<rect x="${W - .88}" y="${-BAR}" width=".88" height="${BAR - .26}" rx=".14" fill="${left < 6 ? '#c2255c' : '#2f6166'}"/>` + say(left, W - .44, mid + .06, .4, 'text-anchor="middle"') + say(left === 1 ? 'slide' : 'slides', W - .44, mid + .25, .17, 'text-anchor="middle"');
      return a;
    }
    function helpers(s) {
      if (!p.stage || p.stage < 5) return; const shown = [5, 8, 12].filter(k => p.stage >= k).length;
      G.pad.innerHTML = G.won ? '' : `<div class="helpers">${range(shown).map(i => `<button class="key${armed === i ? ' on' : ''}" ${s.use[i] ? '' : 'disabled'}>${armed === i ? i === 1 ? first < 0 ? 'Pick one' : 'Pick another' : 'Pick one' : `${TOOLS[i]} <b>${s.use[i]}</b>`}</button>`).join('')}</div>`;
      [...G.pad.querySelectorAll('button')].forEach((b, i) => { b.onclick = () => { armed = armed === i ? -1 : i; first = -1; last = ''; G.live(); }; });
    }
    const can = (s, i) => { const v = s.c[i]; return armed === 0 ? size(v) || v === ROCK : armed === 1 ? size(v) && !s.a[i] && (first < 0 || v !== s.c[first]) : armed === 2 && size(v); };
    /** Use the helper you picked on a cell. */
    function aid(i) {
      if (!can(G.s, i)) { armed = first = -1; last = ''; return G.live(); }
      if (armed === 1 && first < 0) { first = i; last = ''; return G.live(); }
      const what = armed, one = first; armed = first = -1;
      G.commit(s => { s.use[what]--; const out = []; if (what === 0) { out.push([s.c[i] === ROCK ? 'rock' : 'burst', i, s.c[i]]); s.c[i] = 0; s.a[i] = 0; } else if (what === 1) { const v = s.c[i]; s.c[i] = s.c[one]; s.c[one] = v; out.push(['slid', { [i]: [one], [one]: [i] }]); } else { const c = s.c.slice(), a = s.a.slice(); c[i]++; a[i] = 0; settle(p, s, { c, a, hits: [i] }, out); s.k--; out.push(['fed', i]); } trace = out; });
    }
    /** Little shows for whatever just happened. */
    function show(s, T, els) {
      const from = {}, fly = (html, i, frames, o) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); e.innerHTML = html; over.append(e); const m = play(e, frames, Object.assign({ duration: 420, easing: 'ease-in', fill: 'both' }, o)); if (m) m.onfinish = () => e.remove(); else e.remove(); };
      const bits = (i, c, k = 6) => { for (let q = 0; q < k; q++) { const a = q / k * 6.28 + i; fly(`<circle cx="${X(i) + .5}" cy="${Y(i) + .5}" r=".08" fill="${c}"/>`, i, [{ transform: 'none', opacity: 1 }, { transform: `translate(${(Math.cos(a) * .7).toFixed(2)}px,${(Math.sin(a) * .7).toFixed(2)}px)`, opacity: 0 }], { duration: 380, delay: 90, easing: 'ease-out' }); } };
      for (const [what, a, b, v] of T) {
        if (what === 'slid') Object.entries(a).forEach(([i, f]) => { i = +i; const e = els[i], q = f[f.length - 1]; if (!e) return; if (q !== i) play(e, [{ transform: at(q) }, { transform: at(i) }], { duration: 120, easing: 'ease-out' }); if (f.length > 1) play(e.firstChild, [{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: .4 }, { transform: 'scale(1.22,.86)', offset: .65 }, { transform: 'scale(1)' }], 280); });
        else if (what === 'new') play(els[a] && els[a].firstChild, [{ transform: 'scale(0)' }, { transform: 'scale(0)', offset: .4 }, { transform: 'scale(1)' }], 240);
        else if (what === 'fed') play(els[a] && els[a].firstChild, [{ transform: 'scale(.6)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 320);
        else if (what === 'order') { const x = b * (W - .98) / p.orders.length + .33 - X(a) - .5; fly(slime(v, X(a), Y(a)), a, [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .2 }, { transform: `translate(${x.toFixed(2)}px,${(-BAR / 2 - .5 - Y(a)).toFixed(2)}px)`, opacity: .3 }], { duration: 460 }); }
        else if (what === 'mold') bits(a, '#93a653'); else if (what === 'rock') bits(a, '#7d7a8c'); else if (what === 'burst') bits(a, HUE[Math.min(b - 1, 10)], 8);
        else if (what === 'hit') { fly(`<text x="${X(a) + .5}" y="${Y(a) + .4}" font-size=".5" font-weight="800" text-anchor="middle" fill="#fff" stroke="#5b1f46" stroke-width=".1" paint-order="stroke">-${b}</text>`, a, [{ transform: 'none', opacity: 1 }, { transform: 'translate(0,-.7px)', opacity: 0 }], { duration: 750, delay: 80 }); if (s.hp) play(body.querySelector('.boss .body'), [{ transform: 'none' }, { transform: 'scale(1.1,.88)' }, { transform: 'scale(.94,1.06)' }, { transform: 'none' }], 300); else p.boss.at.forEach(i => bits(i, '#7a55ab', 9)); }
        else if (what === 'spit') { const q = p.boss.at[0]; play(els[a], [{ transform: `translate(${X(q) + 1}px,${Y(q) + 1.2}px) scale(.3)` }, { transform: at(a) }], { duration: 300, easing: 'ease-out' }); }
      }
    }
    return {
      w: W + .16, h: H + BAR + .16,
      draw() {
        const s = G.s, k = JSON.stringify([s, G.won, armed, first]), d = G.hint && G.hint.d;
        arrow.innerHTML = d === undefined || d === null ? '' : `<g transform="translate(${W / 2} ${H / 2}) rotate(${[180, 270, 0, 90][d]})"><path d="M-.6 0H.55M.15-.4L.55 0 .15.4" fill="none" stroke="#fff" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round"/><path d="M-.6 0H.55M.15-.4L.55 0 .15.4" fill="none" stroke="#c2255c" stroke-width=".16" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        if (k === last) return; last = k; helpers(s); bar.innerHTML = strip(s); low.innerHTML = s.m.map((m, i) => m ? moldy(X(i), Y(i), m) : '').join('');
        const big = s.c.findIndex(v => size(v) && v === top(s)), els = {}; let html = '', order = [];
        s.c.forEach((v, i) => { if (v === ROCK) html += rock(X(i), Y(i)); else if (size(v)) html += slime(v, X(i), Y(i), i === big ? wear : 0); else return; order.push(i); });
        body.innerHTML = html + (s.hp ? `<g class="boss">${gloop(X(p.boss.at[0]), Y(p.boss.at[0]), s.hp < p.boss.hp * .35)}</g>` : ''); order.forEach((i, q) => { els[i] = body.children[q]; });
        over.innerHTML = s.a.map((a, i) => a ? amberOf(X(i), Y(i)) : '').join('') + (armed < 0 ? '' : range(n).filter(i => can(s, i) || i === first).map(i => `<rect x="${X(i) + .06}" y="${Y(i) + .06}" width=".88" height=".88" rx=".18" fill="none" stroke="${i === first ? '#c2255c' : '#fff'}" stroke-width=".07" ${i === first ? '' : 'stroke-dasharray=".14 .1"'}/>`).join(''));
        if (trace) show(s, trace, els); trace = null;
      },
      tap(x, y) { if (armed < 0) return; const a = Math.floor(x - .08), b = Math.floor(y - BAR - .08); if (a < 0 || b < 0 || a >= W || b >= H) { armed = first = -1; last = ''; G.live(); } else aid(b * W + a); },
      drag(x, y, a, b) {
        const dx = x - a, dy = y - b; if (used) return true; if (Math.hypot(dx, dy) < .3) return false;
        used = true; move(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 0 : 2 : dy < 0 ? 1 : 3); return true;
      },
      drop() { used = false; },
      key(k) { const d = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].indexOf(k); if (d < 0) return false; move(d); return true; }
    };
  },
  /** Runs saved by version 1.4 and earlier, all on a plain dish, carry on as Classic. */
  adopt(R) {
    for (const lv of ['expert', 'hard', 'medium', 'easy']) {
      const b = R.boards[lv], o = R.games[lv]; if (!b || b.rev || !o || !o.s || !Array.isArray(o.s.c) || R.games[CLASSIC]) continue; const zero = () => Array(16).fill(0);
      R.boards[CLASSIC] = { w: 4, h: 4, goal: 'grow', want: 11, c: zero(), cut: [], amber: zero(), mold: zero(), seed: b.seed, slides: 0, num: 1, tries: 1, rev: 1 };
      R.games[CLASSIC] = { num: 1, rev: 1, secs: o.secs || 0, s: { c: o.s.c.map(v => v ? 31 - Math.clz32(v) : 0), a: zero(), m: zero(), got: [], hp: 0, k: Math.max(0, o.s.n - 2), n: o.s.n, kit: [0, 0, 0, 0], use: [0, 0, 0], help: 0 } }; delete R.games[lv];
    }
  }
});
ZOG.get('slimeslide').parts = { because, remember, sums, slide, turn, think, playout, jammed, limit, start, top, drip, settle, KIT, ROCK, PEG };
}
