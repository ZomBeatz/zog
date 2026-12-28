/* Pearweight: fruit on scales. Work out what every fruit weighs, so that all the scales balance. */
{
const { int, pick, shuffle, range } = ZOG;
/* steps = the fruits, in groups you work out together: [1, 1] is one after the other. max = the heaviest fruit. scales and broken: that many scales, and one of them is wrong. both = there's a fruit and a weight on either side, half = some weigh a half more */
const LV = {
  easy: { steps: [1, 1], max: 9, most: 3 }, medium: { steps: [1, 1, 1], max: 12, most: 3 }, hard: { steps: [2, 1, 1], max: 15, most: 4 }, expert: { steps: [2, 1, 2], max: 20, most: 4 }, master: { steps: [3, 1, 2], max: 30, most: 4 },
  bmedium: { steps: [1, 1], max: 9, most: 3, scales: 4 }, bhard: { steps: [1, 1, 1], max: 12, most: 3, scales: 5 }, bexpert: { steps: [1, 1, 1, 1], max: 12, most: 4, scales: 6 },
  first: { steps: [1], max: 10, most: 4 }, umedium: { steps: [1, 1], max: 12, most: 5, both: true }, uhard: { steps: [1, 1, 1], max: 15, most: 5, both: true }, uexpert: { steps: [2, 1], max: 12, most: 5, both: true, half: true }
};
const fmt = v => v % 1 ? `${Math.floor(v) || ''}½` : String(v), NAMES = ['pear', 'apple', 'plum', 'orange', 'banana', 'strawberry'], MANY = ['pears', 'apples', 'plums', 'oranges', 'bananas', 'strawberries'], a_ = f => (f === 1 || f === 3 ? 'an ' : 'a ') + NAMES[f], NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
/* A scale is [left, right, weight left, weight right]: left and right say how many there are of each fruit, and a weight is 0 when there isn't one. */
const load = (q, side, v) => q[side].reduce((a, n, f) => a + n * (v[f] || 0), q[side + 2]), tips = (q, v) => load(q, 0, v) - load(q, 1, v), on = q => q[0].map((n, f) => n || q[1][f] ? f : -1).filter(f => f >= 0), net = q => q[0].map((n, f) => n - q[1][f]), count = (q, side) => q[side].reduce((a, n) => a + n, q[side + 2] ? 1 : 0);
/** A scale with these fruits on it, in balance. must = fruits that have to matter. */
function hang(r, w, must, may, L) {
  for (let i = 0; i < 40; i++) {
    const q = [w.map(() => 0), w.map(() => 0), 0, 0]; must.forEach(f => { q[int(r, 2)][f] += 1 + (r() < .45 ? 1 : 0) + (r() < .15 ? 1 : 0); }); may.forEach(f => { if (r() < .55) q[int(r, 2)][f] += 1 + (r() < .25 ? 1 : 0); }); if (L.steps.length > 2 && r() < .3) { const f = pick(r, must); q[0][f]++; q[1][f]++; }
    const d = tips(q, w); if (d > 0) q[3] = d; else q[2] = -d; if ([0, 1].every(j => count(q, j) > 0 && count(q, j) <= L.most) && must.every(f => q[0][f] !== q[1][f]) && Math.abs(d) <= 40 && !(must.length + may.length < 2 && Math.abs(net(q)[must[0]]) === 1 && r() < .8)) return q;
  } return null;
}
/** A scale with fruit and a weight on either side, so there's something to take off both. */
function twin(r, w, must, may, L) {
  for (let i = 0; i < 40; i++) {
    const q = [w.map(() => 0), w.map(() => 0), 0, 0], f = must[0], a = int(r, 2), j = 1 + (r() < .25 ? 1 : 0); q[a][f] = j + 1 + (r() < .4 ? 1 : 0); q[1 - a][f] = j; for (const g of [...must.slice(1), ...may.slice(0, 1).filter(() => r() < .7)]) q[int(r, 2)][g] += 1 + (r() < .3 ? 1 : 0);
    const c = 1 + int(r, 9) + (L.half && r() < .3 ? .5 : 0), d = tips(q, w); q[2] = c + Math.max(0, -d); q[3] = c + Math.max(0, d); if ([0, 1].every(j => count(q, j) <= L.most) && Math.abs(d) <= 40) return q;
  } return null;
}
/* First steps: one fruit on one scale, a bit more to it every few puzzles. How many there are on either side, and the weight next to them. */
const STAIRS = [[1, 0, 0], [2, 0, 0], [2, 0, 0], [1, 0, 1], [2, 0, 1], [2, 1, 0], [3, 1, 0], [2, 1, 1], [3, 1, 1], [3, 2, 1], [4, 2, 0], [3, 1, 1]];
function stair(r, num) { const [a, b, c] = num <= STAIRS.length ? STAIRS[num - 1] : pick(r, STAIRS.slice(3)), w = (a - b === 1 && !b && !c ? 3 : 2) + int(r, 8), k = c ? 1 + int(r, 9) : 0, q = [[a], [b], k, k * (b ? 1 : 0) + (a - b) * w + (b ? 0 : k)]; return { looks: [int(r, 6)], w: [w], scales: [r() < .5 ? q : [q[1], q[0], q[3], q[2]]] }; }
/** How many of these rows really say something new. */
function rank(M) { M = M.map(q => q.slice()); let k = 0; for (let x = 0; x < M[0].length; x++) { const i = M.findIndex((q, j) => j >= k && Math.abs(q[x]) > 1e-9); if (i < 0) continue; [M[k], M[i]] = [M[i], M[k]]; M.forEach((q, j) => { if (j !== k && q[x]) { const t = q[x] / M[k][x]; M[j] = q.map((v, c) => v - t * M[k][c]); } }); k++; } return k; }
function make(r, level, breathe, num) {
  if (level === 'first') return stair(r, num); const L = LV[level], n = L.steps.reduce((a, b) => a + b), looks = shuffle(r, range(6)).slice(0, n), w = shuffle(r, range(L.max - 1).map(i => i + (r() < .1 ? 1 : 2))).slice(0, n), S = [], hang_ = L.both ? twin : hang; if (L.half) { w.forEach((v, f) => { if (r() < .6) w[f] += .5; }); if (!w.some(v => v % 1)) return null; }
  if (L.scales) {
    for (let i = 0; i < L.scales; i++) { const F = shuffle(r, range(n)), q = hang(r, w, F.slice(0, i < n && r() < .5 ? 1 : 2), F.slice(2, 3), L); if (!q) return null; S.push(q); } if (n > 2 && range(n).some(f => S.filter(q => on(q).includes(f)).length < 2)) return null;
    const bad = int(r, S.length), q = S[bad], by = (r() < .5 ? -1 : 1) * (1 + int(r, 4)), side = q[3] || !q[2] ? 3 : 2; q[side] += by; if (q[side] < 1 || !count(q, 0) || !count(q, 1) || count(q, side - 2) > L.most) return null; if (new Set(S.map(String)).size < S.length) return null;
    let found = 0, steps = 0; const v = Array(n).fill(0), last = S.map(q => Math.max(...on(q))), go = (f, miss) => { if (found > 1) return; if (++steps > 40000) { found = 2; return; } if (f === n) { found++; return; } for (v[f] = 1; v[f] <= 99; v[f]++) { let m = miss; S.forEach((q, i) => { if (last[i] === f && tips(q, v)) m++; }); if (m < 2) go(f + 1, m); if (v[f] >= 40 && f < n - 1) break; } v[f] = 0; }; go(0, 0); if (found !== 1) return null; return { looks, w, scales: S, bad };
  }
  const order = shuffle(r, range(n)); let at = 0; for (const k of L.steps) {
    const now = order.slice(at, at + k), old = order.slice(0, at); at += k; if (k === 1) { const q = hang_(r, w, now, shuffle(r, old).slice(0, 2), L); if (!q) return null; S.push(q); continue; }
    const T = []; for (let i = 0; i < k; i++) { const q = hang_(r, w, k === 3 && r() < .7 ? shuffle(r, now).slice(0, 2) : now, r() < .3 ? shuffle(r, old).slice(0, 1) : [], L); if (!q) return null; T.push(q); } if (rank(T.map(q => now.map(f => net(q)[f]))) < k) return null; S.push(...T);
  } if (order.slice(0, n - L.steps[L.steps.length - 1]).some(f => S.filter(q => on(q).includes(f)).length < 2) && r() < .8) return null; return { looks, w, scales: shuffle(r, S) };
}
const start = p => ({ v: p.w.map(() => null), x: [] }), full = (s, q) => on(q).every(f => s.v[f] !== null), level = (p, s) => p.scales.filter(q => full(s, q) && !tips(q, s.v)).length, won = (p, s) => (!p.hush || !!s.seen) && !s.v.includes(null) && !s.v.includes(0) && level(p, s) === p.scales.length - (p.bad === undefined ? 0 : 1);
/* s.v = what the player says each fruit weighs, s.x = the scale that's crossed out, s.off = per scale how many of each fruit, and what weight, came off both sides, s.seen = Check was tapped for these numbers */
const same = q => [...q[0].map((n, f) => Math.min(n, q[1][f])), Math.min(q[2], q[3])], less = (q, c) => c ? [q[0].map((n, f) => n - c[f]), q[1].map((n, f) => n - c[f]), q[2] - c[c.length - 1], q[3] - c[c.length - 1]] : q, left = (p, s, i) => less(p.scales[i], (s.off || {})[i]);
const take = (p, s, i, f) => { const n = p.w.length, q = left(p, s, i), c = ((s.off || {})[i] || Array(n + 1).fill(0)).slice(); c[f] += f === n ? Math.min(q[2], q[3]) : 1; s.off = { ...s.off, [i]: c }; };
/* ---------- Fruit ---------- each one in a box from -0.5 to 0.5 */
const K = 'stroke="#43230f" stroke-width=".05" stroke-linejoin="round" stroke-linecap="round"', LEAF = (x, y) => `<path d="M${x} ${y}q.05-.17.26-.15-.04.19-.26.15z" fill="#6fae3c" ${K}/>`;
const FRUIT = [
  `<path d="M0-.27C.15-.27.15-.1.2.02.27.16.35.2.35.3.33.45.15.47 0 .47S-.33.45-.35.3C-.35.2-.27.16-.2.02-.15-.1-.15-.27 0-.27z" fill="#c3d94a" ${K}/><path d="M0-.27q0-.12.06-.19" fill="none" ${K}/>${LEAF(.05, -.31)}<path d="M-.19.2q-.06.08-.02.15" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<path d="M0-.19C.1-.28.42-.27.42.06.42.32.2.47.1.45 0 .42 0 .42-.1.45-.2.47-.42.32-.42.06-.42-.27-.1-.28 0-.19z" fill="#e2483a" ${K}/><path d="M0-.19q-.02-.14.05-.24" fill="none" ${K}/>${LEAF(.04, -.27)}<path d="M-.28-.02q-.04.1 0 .18" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<path d="M0-.28C.27-.28.36-.06.33.12.3.33.12.47 0 .47S-.3.33-.33.12C-.36-.06-.27-.28 0-.28z" fill="#7d4bb3" ${K}/><path d="M0-.28q.07.3-.02.6" fill="none" stroke="#5a3088" stroke-width=".045" stroke-linecap="round"/><path d="M0-.28q-.02-.09.03-.17" fill="none" ${K}/><path d="M-.21-.02q-.03.1.01.19" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<circle cy=".08" r=".39" fill="#f79a2b" ${K}/><path d="M0-.24l-.1-.07M0-.24l.1-.07M0-.24v-.1" fill="none" stroke="#4f8a2c" stroke-width=".07" stroke-linecap="round"/><g fill="#d97a12"><circle cx=".13" cy=".12" r=".022"/><circle cx=".02" cy=".28" r=".022"/><circle cx=".22" cy=".26" r=".022"/><circle cx="-.1" cy=".12" r=".022"/></g><path d="M-.25-.02q-.05.1-.01.19" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<path d="M.27-.4Q.31-.3.29-.18.27.06.1.2-.08.32-.38.29-.47.32-.44.4-.1.52.16.4.44.22.42-.14.41-.28.36-.42z" fill="#ffd84a" ${K}/><path d="M.27-.4l.09-.02.01-.07-.11.02z" fill="#7a5424" ${K}/><path d="M.34-.1Q.3.17.08.31" fill="none" stroke="#d9a81e" stroke-width=".045" stroke-linecap="round"/>`,
  `<path d="M0-.21C.2-.29.4-.18.37.02.33.25.12.47 0 .47S-.33.25-.37.02C-.4-.18-.2-.29 0-.21z" fill="#f0406a" ${K}/><path d="M0-.21L-.24-.31-.13-.2-.21-.06 0-.14.21-.06.13-.2.24-.31z" fill="#6fae3c" ${K}/><path d="M0-.24v-.17" ${K}/><g fill="#ffe6a8"><ellipse cx="-.17" cy=".08" rx=".025" ry=".04"/><ellipse cx=".17" cy=".08" rx=".025" ry=".04"/><ellipse cy=".05" rx=".025" ry=".04"/><ellipse cx="-.08" cy=".24" rx=".025" ry=".04"/><ellipse cx=".09" cy=".24" rx=".025" ry=".04"/></g>`
];
const T = 'font-family="Roboto,system-ui,sans-serif" font-weight="800" text-anchor="middle"', IRON = (v, t = fmt(v)) => `<path d="M-.13-.25a.13.13 0 1 1 .26 0" fill="none" stroke="#2c2622" stroke-width=".09"/><path d="M-.27-.24H.27L.44.47H-.44z" fill="#5b5650" stroke="#2c2622" stroke-width=".05" stroke-linejoin="round"/><text y=".33" font-size="${t.length > 2 ? .37 : t.length > 1 ? .47 : .54}" fill="#fff" ${T}>${t}</text>`;
const Z = 1.5, spot = (n, i) => { const low = n > 3 ? Math.ceil(n / 2) : n, up = i >= low, k = up ? n - low : low; return [((up ? i - low : i) - (k - 1) / 2) * Z * .98, -.76 - (up ? Z * .92 : 0)]; }, stack = L => L.map((t, i) => { const [x, y] = spot(L.length, i); return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${Z})">${t}</g>`; }).join('');
/** What's on a pan, from left to right: a fruit's number, or how many kinds of fruit there are for the weight. */
const kinds = (q, side) => [...q[side].flatMap((k, f) => Array(k).fill(f)), ...(q[side + 2] ? [q[side].length] : [])];
const PAN = '<path d="M-2.300 0H2.300Q2 .55 1.200.55H-1.200Q-2 .55-2.300 0z" fill="#e9b04a" stroke="#43230f" stroke-width=".09" stroke-linejoin="round"/>', BASE = '<path d="M-1.100 1.250Q-1.100.9-.7.9H-.24L-.14-.5H.14L.24.9H.7Q1.100.9 1.100 1.250z" fill="#c98a2e" stroke="#43230f" stroke-width=".09" stroke-linejoin="round"/>';
/* ---------- The scales as sums, and the steps that solve them ---------- */
const sum = (p, q) => (q[0].some(Boolean) ? [0, 1] : [1, 0]).map(j => [...p.looks.flatMap((k, f) => q[j][f] ? [q[j][f] > 1 ? `${q[j][f]} ${MANY[k]}` : NAMES[k]] : []), ...(q[j + 2] ? [fmt(q[j + 2])] : [])].join(' + ') || '0').join(' = '), cap = t => t[0].toUpperCase() + t.slice(1), and = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`;
const some = (p, c) => and([...p.looks.flatMap((k, f) => c[f] ? [c[f] > 1 ? `${c[f]} ${MANY[k]}` : a_(k)] : []), ...(c[p.looks.length] ? [fmt(c[p.looks.length])] : [])]), any = c => c.some(Boolean), known = (q, V) => { const N = q[0].map((n, f) => V[f] !== null && (n || q[1][f]) ? f : -1).filter(f => f >= 0); return [N, [0, 1].map(j => q[j].map((n, f) => N.includes(f) ? 0 : n)).concat([0, 1].map(j => q[j + 2] + N.reduce((a, f) => a + q[j][f] * V[f], 0)))]; };
/** One scale with only one kind of fruit still unknown, worked out in words. */
function lone(p, q, V, f) {
  let t = sum(p, q) + '.', c = same(q); if (any(c)) { q = less(q, c); t += ` Take ${some(p, c)} off both sides: ${sum(p, q)}.`; } const [N, q2] = known(q, V); if (N.length) { t += ` ${cap(and(N.map(k => `${a_(p.looks[k])} weighs ${fmt(V[k])}`)))}, so ${sum(p, q2)}.`; q = q2; c = same(q); if (any(c)) { q = less(q, c); t += ` Take ${some(p, c)} off both sides: ${sum(p, q)}.`; } }
  return t + (q[0][f] + q[1][f] > 1 ? ` So one ${NAMES[p.looks[f]]} weighs ${fmt(p.w[f])}.` : '');
}
/* For a few unknowns at once, a scale is a row: how many of each fruit there are more on the left, and what that comes to. */
const row = (q, V) => { const k = known(less(q, same(q)), V)[1]; return [...net(k), k[3] - k[2]]; }, written = (p, R) => { const n = p.w.length; return sum(p, [R.slice(0, n).map(v => Math.max(0, v)), R.slice(0, n).map(v => Math.max(0, -v)), Math.max(0, -R[n]), Math.max(0, R[n])]); }, mixed = R => R.slice(0, -1).some(v => v < 0);
const TIMES = ['', '', 'Twice', 'Three times', 'Four times', 'Five times', 'Six times'], gcd = (a, b) => b ? gcd(b, a % b) : a, open = R => R.slice(0, -1).map((v, f) => v ? f : -1).filter(f => f >= 0);
/** Put rows together until there's one kind of fruit left: which one, and the steps in words. */
function weigh(p, E) {
  const lines = []; for (let go = 0; go < 9; go++) {
    const done = E.find(R => open(R).length === 1); if (done) { const f = open(done)[0]; if (Math.abs(done[f]) > 1) lines.push(`So one ${NAMES[p.looks[f]]} weighs ${fmt(p.w[f])}.`); return [f, lines.join(' '), `Put together the right way, these scales come down to ${written(p, done)}.${Math.abs(done[f]) > 1 ? ' ' + lines.pop() : ''}`]; }
    let best = null; range(p.w.length).forEach(f => { const H = E.filter(R => R[f]); if (H.length < 2) return; const cost = H.length * 100 + H.reduce((a, R) => a + Math.abs(R[f]), 0); if (!best || cost < best[0]) best = [cost, f, H]; }); if (!best) return null; const [, f, H] = best, made = [];
    for (const F of H.slice(1)) {
      const mul = (R, k) => R.map(v => v * k), up = R => R.slice(0, -1).some(v => v > 0) ? R : mul(R, -1); let A = up(H[0]), B = up(F); const off = !mixed(A) && !mixed(B), g = gcd(Math.abs(A[f]), Math.abs(B[f])), big = (A, B) => mul(A, Math.abs(B[f]) / g); if (!off && A[f] * B[f] > 0) { if (mixed(B)) B = mul(B, -1); else A = mul(A, -1); } const join = () => { const x = big(A, B), y = big(B, A); return x.map((v, i) => off ? v - y[i] : v + y[i]); };
      let R = join(); if (off && !R.slice(0, -1).some(v => v > 0)) { [A, B] = [B, A]; R = join(); } if (!R.slice(0, -1).some(Boolean)) return null; R = up(R); const x = big(A, B), y = big(B, A);
      for (const [P, Q] of [[A, x], [B, y]]) { const k = Math.abs(Q[open(P)[0]] / P[open(P)[0]]); if (k > 1) lines.push(`${TIMES[k] || k + ' times'} ${written(p, P)} is ${written(p, Q)}.`); }
      lines.push(off ? `Take ${written(p, y)} away from ${written(p, x)}, and what's left is ${written(p, R)}.` : `Put ${written(p, x)} and ${written(p, y)} together, take off what's on both sides, and it's ${written(p, R)}.`); made.push(R);
    } E = [...E.filter(R => !H.includes(R)), ...made];
  } return null;
}
/** The next fruit that can be worked out from what's known: { f, k: the scales to look at, text, lone }. */
function next(p, V) {
  const S = p.scales.map((q, i) => i).filter(i => i !== p.bad), left = i => open(row(p.scales[i], V)), one = S.filter(i => left(i).length === 1).sort((a, b) => on(p.scales[a]).length - on(p.scales[b]).length || count(p.scales[a], 0) + count(p.scales[a], 1) - count(p.scales[b], 0) - count(p.scales[b], 1))[0];
  if (one !== undefined) { const f = left(one)[0]; return { f, k: [one], lone: true, text: lone(p, p.scales[one], V, f) }; }
  const O = S.filter(i => left(i).length), sets = (k, from = 0) => k ? range(O.length - from).flatMap(j => sets(k - 1, from + j + 1).map(t => [O[from + j], ...t])) : [[]];
  for (let k = 2; k <= Math.min(4, O.length); k++) for (const G of sets(k)) { const E = G.map(i => row(p.scales[i], V)), U = new Set(E.flatMap(open)); if (U.size !== k || rank(E.map(R => R.slice(0, -1))) < k) continue; const q = weigh(p, E); if (q) return { f: q[0], k: G, text: q[1], short: q[2] }; } return null;
}
/** Every step, from nothing known to all of it. */
function steps(p) { const V = p.w.map(() => null), L = []; while (V.includes(null)) { const q = next(p, V); if (!q) break; V[q.f] = p.w[q.f]; L.push(q); } return L; }

ZOG.add({
  id: 'pearweight', name: 'Pearweight', kind: 'Balance scales', unit: 'puzzle', room: true,
  goal: 'All of these scales balance. Work out what each kind of fruit weighs.',
  theme: { bg: '#fbefd9', rise: '#f3dcb2', line: '#cda768', text: '#43230f', dim: '#75522f', hot: '#5b8f2a', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#ffd9a0"/><path d="M0 0h15v24q-7.500 7-15 0zM30 0h15v24q-7.500 7-15 0zM60 0h15v24q-7.500 7-15 0zM90 0h15v24q-7.500 7-15 0z" fill="#d95a43"/><path d="M15 0h15v24q-7.500 7-15 0zM45 0h15v24q-7.500 7-15 0zM75 0h15v24q-7.500 7-15 0zM105 0h15v24q-7.500 7-15 0z" fill="#fff6e4"/><path d="M0 74h120v16H0z" fill="#b9793a"/><g transform="translate(60 63) scale(9)"><path d="M-3.200-.2L3.200-.6" stroke="#43230f" stroke-width=".3" stroke-linecap="round"/>${BASE}<g transform="translate(-3.200-.4)">${PAN}${stack([FRUIT[0], FRUIT[0]])}</g><g transform="translate(3.200-.8)">${PAN}${stack([FRUIT[1], IRON(7)])}</g></g>`.replace(/(\.\d)00/g, '$1'),
  options: [{ key: 'tip', label: 'Tip the scales by your numbers', def: true, school: false }], // in school mode nothing gives the answer away until Check
  keys: 'Type a number for the fruit that\'s picked. Left and right go to another fruit. A period adds a half, where there are halves.',
  rules: ["Every scale is in balance: both sides weigh the same. The gray weights say what they weigh.", "Tap a fruit below and type what one of them weighs. All fruit of the same kind weighs the same.", "Once every fruit on a scale has a number, the scale tips the way your numbers say. A green scale balances.", "Start with a scale that has only one kind of fruit on it. If 2 pears weigh 14, one weighs 7.", "The same thing on both sides? Tap it to take it off both, and the scale still balances. Undo puts it back.", "Rather not have the scales give it away? Turn off <b>Tip the scales by your numbers</b> on the game's page. Then nothing moves until you tap Check.", "Stuck with two kinds? Look for a second scale with those same two, and compare them.", "In 'One scale is broken', all scales but one are right. Tap a scale to cross it out."],
  levels: {
    first: { name: 'First steps', little: true, info: 'One fruit, one scale. A good place to start' }, easy: { name: 'Easy', info: 'Two fruits' }, medium: { name: 'Medium', info: 'Three fruits' }, hard: { name: 'Hard', info: 'Four fruits, and scales you have to compare' }, expert: { name: 'Expert', info: 'Five fruits' }, master: { name: 'Master', info: 'Six fruits, up to 30' },
    bmedium: { head: 'One scale is broken', name: 'Medium', info: 'Two fruits, four scales' }, bhard: { name: 'Hard', info: 'Three fruits, five scales' }, bexpert: { name: 'Expert', info: 'Four fruits, six scales' },
    umedium: { head: 'Fruit and weights on both sides', name: 'Medium', info: 'Two fruits' }, uhard: { name: 'Hard', info: 'Three fruits' }, uexpert: { name: 'Expert', info: 'Three fruits, and some weigh a half more' }
  }, tags: ['Broken', 'Both sides'],
  make, start, won, parts: { tips, on, net, rank, LV, steps, NAMES, MANY },
  extra: p => p.scales.length < 2 ? steps(p).map(q => q.text).join(' ') : `${p.looks.map((k, f) => `${cap(NAMES[k])} ${fmt(p.w[f])}`).join(', ')}.`,
  after: (R, { p, good }) => !good || p.scales.length < 2 ? null : { text: 'See it as sums', show: ['The scales as sums', `<p class="sums">${p.scales.map((q, i) => i === p.bad ? `<s>${sum(p, q)}</s> (the broken one)` : sum(p, q)).join('<br>')}</p><h3>How to work it out</h3><ol>${steps(p).map(q => `<li>${q.text}</li>`).join('')}</ol>`] },
  status(p, s, G) { const m = G && G.view && G.view.say && G.view.say(); if (m) return m; if (s.v.every(v => v === null) && !s.off && p.bad === undefined) { const q = p.scales.find(q => any(same(q))); if (q && (p.scales.length < 2 || q[2] && q[3])) { const f = same(q).findIndex(Boolean); return `${p.scales.length < 2 ? `There's ${a_(p.looks[f])} on both sides.` : 'Some things are on both sides.'} Tap one to take it off both.`; } } if (p.hush && !s.seen && s.v.some(v => v !== null)) return s.v.includes(null) ? 'Fill in the rest, then tap Check.' : 'Sure about all of them? Tap Check.'; const n = p.scales.length - (p.bad === undefined ? 0 : 1); return s.v.every(v => v === null) ? p.bad === undefined ? 'Tap a fruit and type what it weighs.' : 'One of these scales is broken. The others balance.' : `${level(p, s)} of ${n} scales in balance${p.bad === undefined ? '' : ', and one is broken'}.`; },
  hint(p, s) {
    const w = s.v.findIndex((v, f) => v !== null && v !== p.w[f]), name = f => NAMES[p.looks[f]]; if (w >= 0) return { text: `${cap(a_(p.looks[w]))} doesn't weigh ${fmt(s.v[w])}.`, f: w, label: 'Take it out', act: s => { s.v[w] = null; s.seen = 0; } };
    if (p.bad !== undefined && !s.x.includes(p.bad)) return { text: `The ${NTH[p.bad]} scale can't be right together with all the others. That's the broken one.`, k: [p.bad], label: 'Cross it out', act: s => { s.x = [p.bad]; } };
    const q = next(p, s.v) || { f: s.v.indexOf(null), k: p.scales.map((q, i) => i).filter(i => i !== p.bad), text: '' }, L = name(q.f); return { f: q.f, k: q.k, label: 'Fill it in', text: (q.short && q.text.length > 230 ? q.short : q.text) || `These scales only all balance when the ${L} weighs ${fmt(p.w[q.f])}.`, act: s => { s.v[q.f] = p.w[q.f]; s.seen = 0; }, nudge: p.scales.length < 2 ? undefined : { k: q.k, text: q.lone ? `Look at this scale. Only the ${L} is still unknown there.` : `Look at these ${q.k.length} scales together. Put the right way next to each other, they give away the ${L}.` } };
  },
  view(G) {
    const { p, el, pad } = G, n = p.scales.length, CW = 10.4, CH = 6, N = p.w.length, tip = G.opt('tip'); p.hush = !tip; // with nothing to go by, it takes a tap on Check to finish
    pad.innerHTML = `<div class="fruits${p.w.length > 5 ? ' six' : ''}">${p.looks.map((k, f) => `<button class="key" data-f="${f}" aria-label="${NAMES[k]}"><svg viewBox="-.55 -.55 1.100 1.100">${FRUIT[k]}</svg><b></b></button>`).join('')}</div>${['123456', p.w.some(v => v % 1) ? '7890½⌫' : '7890⌫'].map(r => `<div class="keys">${[...r].map(c => `<button class="key" data-k="${c}" ${c === '⌫' ? 'aria-label="Delete"' : c === '½' ? 'aria-label="and a half"' : ''}>${c}</button>`).join('')}</div>`).join('')}${tip ? '' : '<button class="key check">Check</button>'}`;
    const box = el.parentNode, tall = box && box.clientWidth ? box.clientHeight / box.clientWidth : 1.1; // how much room is left above the keys
    let sel = 0, fresh = true; const cols = [1, 2, 3].map(c => [c, Math.min(1 / (c * CW), tall / (Math.ceil(n / c) * CH))]).sort((a, b) => b[1] - a[1])[0][0], rows = Math.ceil(n / cols), W = cols * CW, H = rows * CH, at = i => { const y = Math.floor(i / cols), k = Math.min(cols, n - y * cols); return [W / 2 + (i % cols - (k - 1) / 2) * CW, (y + 1) * CH - 1.5]; };
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${p.scales.map((q, i) => { const [x, y] = at(i); return `<g class="scale" transform="translate(${x} ${y})"><rect class="wood" x="-5.050" y="-4.350" width="10.100" height="5.700" rx=".5" fill="#f3dcb2"/><g class="beam"><path d="M-2.550-.3H2.550" stroke="#43230f" stroke-width=".32" stroke-linecap="round"/></g>${BASE}<circle class="lamp" cy="-.3" r=".33" stroke="#43230f" stroke-width=".09"/><g class="left">${PAN}<g class="load"></g></g><g class="right">${PAN}<g class="load"></g></g><path class="cross" d="M-3.600-3.300L3.600.5M3.600-3.300L-3.600.5" stroke="#d2432f" stroke-width=".35" stroke-linecap="round"/></g>`; }).join('')}</svg>`; const S = [...el.querySelectorAll('.scale')], drawn = p.scales.map(() => null), tilt = p.scales.map(() => 0); let msg = null; const tell = (t, s) => { msg = [JSON.stringify(s || G.s), t]; };
    const go = f => { sel = f; fresh = true; G.hint = null; G.draw(); }, type = k => { if (G.won) return; const v = G.s.v[sel]; let w = k === '½' ? (v === null || fresh ? .5 : v % 1 ? Math.floor(v) || null : v + .5) : v % 1 ? k === '⌫' ? Math.floor(v) || null : +k : k === '⌫' ? v === null || fresh || v < 10 ? null : Math.floor(v / 10) : fresh || v === null || v > 9 ? +k : v * 10 + +k; if (w === 0) w = null; fresh = false; if (w !== v) G.commit(s => { s.v[sel] = w; s.seen = 0; }); }, check = () => { if (!G.won && !G.s.v.includes(null) && !G.s.seen) G.commit(s => { s.seen = 1; }); };
    pad.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.matches('.check')) check(); else if (b.dataset.f) { if (!G.won) go(+b.dataset.f); } else type(b.dataset.k); };
    const load_ = (i, side) => `${stack(kinds(left(p, G.s, i), side).map(f => f === N ? IRON(left(p, G.s, i)[side + 2]) : FRUIT[p.looks[f]]))}`;
    return {
      w: W, h: H, say: () => msg && msg[0] === JSON.stringify(G.s) ? msg[1] : '',
      draw() {
        const s = G.s, h = G.hint; p.scales.forEach((q, i) => {
          const f = full(s, q), d = f ? tips(q, s.v) : 0, show = tip || s.seen || G.won, t = show ? Math.sign(d) * Math.min(1, .35 + Math.abs(d) / 12) : 0, g = S[i], c = JSON.stringify((s.off || {})[i] || ''), out = s.x.includes(i) || G.won && i === p.bad, move = (c, x, y) => { g.querySelector(c).style.transform = `translate(${x}px,${y.toFixed(2)}px)`; };
          tilt[i] = t; if (drawn[i] !== c) { const was = drawn[i]; drawn[i] = c; [0, 1].forEach(j => { const b = g.querySelectorAll('.load')[j], old = was === null ? [] : [...b.children], had = b.dataset.k ? b.dataset.k.split(',').map(Number) : [], now = kinds(left(p, s, i), j); b.innerHTML = load_(i, j); b.dataset.k = now; if (now.length >= had.length) return; const f = had.find(f => had.filter(v => v === f).length > now.filter(v => v === f).length), e = old[had.indexOf(f)]; if (e) { const a = document.createElementNS('http://www.w3.org/2000/svg', 'g'); a.setAttribute('class', 'away'); a.append(e); b.parentNode.append(a); setTimeout(() => a.remove(), 460); } }); }
          move('.left', -2.55, -.45 + t * .75); move('.right', 2.55, -.45 - t * .75); g.querySelector('.beam').style.transform = `rotate(${(-t * 16).toFixed(1)}deg)`; g.querySelector('.lamp').setAttribute('fill', !f || !show || out ? '#fff6e4' : d ? '#e8694f' : '#7cc043'); const b = g.querySelector('.wood'), l = h && h.k && h.k.includes(i); b.setAttribute('fill', l ? '#fff3c4' : show && f && !d && !out ? '#dcebb5' : '#f3dcb2'); b.setAttribute('stroke', l ? '#5b8f2a' : 'none'); b.setAttribute('stroke-width', .14); g.querySelector('.cross').style.display = out ? '' : 'none';
        });
        pad.querySelectorAll('.fruits .key').forEach((b, f) => { const v = s.v[f]; b.lastChild.textContent = v === null ? '?' : fmt(v); b.classList.toggle('on', !G.won && (h && h.f !== undefined ? h.f === f : sel === f)); b.classList.toggle('none', v === null); }); pad.querySelectorAll('.keys .key').forEach(b => { b.disabled = G.won; }); const k = pad.querySelector('.check'); if (k) k.disabled = G.won || s.v.includes(null) || !!s.seen;
      },
      tap(x, y) {
        if (G.won) return; const i = p.scales.findIndex((q, i) => { const [u, v] = at(i); return Math.abs(x - u) < CW / 2 && y > v - 4.5 && y < v + 1.5; }); if (i < 0) return; const [u, v] = at(i), q = left(p, G.s, i), hit = [0, 1].flatMap(j => { const K = kinds(q, j); return K.map((f, e) => { const [a, b] = spot(K.length, e); return [Math.hypot(x - u - (j ? 2.55 : -2.55) - a, y - v + .45 - (j ? -1 : 1) * tilt[i] * .75 - b), f]; }); }).sort((a, b) => a[0] - b[0])[0], f = hit && hit[0] < 1 ? hit[1] : -1;
        if (f >= 0 && same(q)[f]) { G.hint = null; const t = JSON.parse(JSON.stringify(G.s)); take(p, t, i, f); tell(`Now it's ${sum(p, left(p, t, i))}.`, t); return G.commit(s => take(p, s, i, f)); }
        if (p.bad === undefined) { if (f < 0) return; G.hint = null; tell(f === N ? 'There\'s no weight on the other side to take off too.' : `There's no ${NAMES[p.looks[f]]} on the other side to take off too.`); return G.draw(); } G.commit(s => { s.x = s.x.includes(i) ? [] : [i]; });
      },
      key(k) { if (/^\d$/.test(k)) type(k); else if (/^[.,/½]$/.test(k) && p.w.some(v => v % 1)) type('½'); else if (k === 'Enter' && !tip && !G.s.v.includes(null)) check(); else if (k === 'Backspace' || k === 'Delete') type('⌫'); else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'Enter') go((sel + 1) % p.w.length); else if (k === 'ArrowLeft' || k === 'ArrowUp') go((sel + p.w.length - 1) % p.w.length); else return false; return true; }
    };
  }
});
}
