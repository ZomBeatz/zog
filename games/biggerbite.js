/* Biggerbite: every row and column holds each number once, and the gators between the squares always open wide for the bigger number. */
{
const { int, pick, shuffle, range, bits } = ZOG, { houses, fill, fresh, place, repeats, put, twice, options, board } = ZOG.latin;
/* n = size of the grid, given = the most numbers that are there from the start, tricks = how clever you have to be (0 to 2), spare = how many more gators there are than it takes */
const LV = {
  tiny: { n: 3, given: 2, tricks: 0, spare: 2, keep: true },
  easy: { n: 4, given: 3, tricks: 0, spare: 3 }, medium: { n: 5, given: 4, tricks: 0, spare: 3 }, hard: { n: 6, given: 5, tricks: 1, spare: 2 }, expert: { n: 7, given: 6, tricks: 2, spare: 0 }, master: { n: 8, given: 8, tricks: 2, spare: 0 },
  bmedium: { n: 4, given: 0, tricks: 1, spare: 2 }, bhard: { n: 5, given: 0, tricks: 2, spare: 1 }, bexpert: { n: 6, given: 0, tricks: 2, spare: 0 }
};
const top = m => 32 - Math.clz32(m), low = m => 32 - Math.clz32(m & -m);
/* ---------- Logic: S = { m: numbers each square could still hold, done: settled squares }. A gator is [a, b]: the number in a is bigger than the one in b. ---------- */
/** One step of reasoning. Gives { c, d, why, look } for a number that can be written in, true for progress, false when these tricks aren't enough. */
function step(n, S, signs, tricks) {
  const { h } = houses(n), { m, done } = S;
  for (let c = 0; c < n * n; c++) if (!done[c] && bits(m[c]) === 1) { const d = top(m[c]); place(n, S, c, d); return { c, d, why: 'only', look: [] }; }
  for (const u of h) for (let d = 1; d <= n; d++) { const at = u.c.filter(c => m[c] >> d - 1 & 1); if (at.length === 1 && !done[at[0]]) { place(n, S, at[0], d); return { c: at[0], d, why: u.name, look: u.c }; } }
  let hit = false;
  for (const [a, b] of signs) { const over = m[a] & ~((1 << low(m[b])) - 1), under = m[b] & (1 << Math.max(0, top(m[a]) - 1)) - 1; if (over !== m[a]) { m[a] = over; hit = true; } if (under !== m[b]) { m[b] = under; hit = true; } } if (hit) return true;
  if (tricks > 0) for (const u of h) for (const a of u.c) if (!done[a] && bits(m[a]) === 2) for (const b of u.c) if (b > a && m[b] === m[a]) { // two squares with the same two numbers keep them
    for (const c of u.c) if (c !== a && c !== b && m[c] & m[a]) { m[c] &= ~m[a]; hit = true; } if (hit) return true;
  }
  if (tricks > 1) {
    for (const u of h) for (let d = 0; d < n; d++) for (let e = d + 1; e < n; e++) { // two numbers that only fit in the same two squares
      const at = u.c.filter(c => m[c] >> d & 1), to = u.c.filter(c => m[c] >> e & 1); if (at.length !== 2 || to.length !== 2 || at[0] !== to[0] || at[1] !== to[1]) continue; const both = 1 << d | 1 << e; for (const c of at) if (m[c] & ~both) { m[c] &= both; hit = true; } if (hit) return true;
    }
    for (const u of h) for (const a of u.c) if (!done[a] && bits(m[a]) < 4) for (const b of u.c) if (b > a && !done[b]) for (const c of u.c) if (c > b && !done[c]) { const T = m[a] | m[b] | m[c]; if (bits(T) !== 3) continue; for (const e of u.c) if (e !== a && e !== b && e !== c && m[e] & T) { m[e] &= ~T; hit = true; } if (hit) return true; } // and the same with three
  }
  return false;
}
/** Works a puzzle out from the start. Gives how many times it took more than a look at one row, column or gator, or -1 when it can't be done. */
function solve(n, given, signs, tricks) {
  const S = fresh(n); for (const [c, d] of given) place(n, S, c, d); let hard = 0;
  for (let t = 0; t <= tricks; t = 0) { let q; while (t <= tricks && !(q = step(n, S, signs, t))) t++; if (t > tricks) return -1; if (t) hard++; if (S.done.every(Boolean)) return hard; if (S.m.includes(0)) return -1; }
  return -1;
}
function make(r, level) {
  const L = LV[level], n = L.n, v = fill(r, n), all = []; for (let c = 0; c < n * n; c++) for (const e of [c % n < n - 1 ? c + 1 : -1, c < n * n - n ? c + n : -1]) if (e >= 0) all.push(v[c] > v[e] ? [c, e] : [e, c]);
  let signs = shuffle(r, all), given = shuffle(r, range(n * n)).slice(0, L.given).map(c => [c, v[c]]); if (solve(n, given, signs, L.tricks) < 0) return null;
  for (const q of signs.slice()) { const less = signs.filter(e => e !== q); if (solve(n, given, less, L.tricks) >= 0) signs = less; } const spare = shuffle(r, all.filter(q => !signs.includes(q))).slice(0, L.spare);
  if (L.given && !L.keep) for (const q of given.slice()) { const less = given.filter(e => e !== q); if (less.length && solve(n, less, [...signs, ...spare], L.tricks) >= 0) given = less; }
  signs.push(...spare); const hard = solve(n, given, signs, L.tricks); if (L.tricks && hard < L.tricks) return null; return { n, v, given: given.sort((a, b) => a[0] - b[0]), signs: signs.sort((a, b) => Math.min(...a) - Math.min(...b)) };
}
/** A few of the gators as sentences, the way they read from left to right. */
function said(p, most = 3) {
  const seen = new Set(), L = []; for (const [a, b] of p.signs.slice().sort((q, z) => (Math.abs(q[0] - q[1]) > 1) - (Math.abs(z[0] - z[1]) > 1))) { const x = p.v[a], y = p.v[b], first = a < b; if (seen.has(`${x},${y}`)) continue; seen.add(`${x},${y}`); L.push(first ? `<b>${x} &gt; ${y}</b>: ${x} is bigger than ${y}.` : `<b>${y} &lt; ${x}</b>: ${y} is smaller than ${x}.`); if (L.length === most) break; }
  return L;
}
const givens = new WeakMap(), of = p => { let q = givens.get(p); if (!q) givens.set(p, q = new Set(p.given.map(e => e[0]))); return q; };
const wrong = (p, s) => p.signs.filter(([a, b]) => s.v[a] && s.v[b] && s.v[a] < s.v[b]);
const write = (p, s, c, d, rub) => put(p.n, s, c, d, [], rub), cap = t => t[0].toUpperCase() + t.slice(1), and = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0];
/** What the gators around a square say about it. */
function told(p, s, c) {
  const n = p.n, side = e => e === c + 1 ? 'on its right' : e === c - 1 ? 'on its left' : e > c ? 'below it' : 'above it', it = e => `the ${s.v[e] || 'one'} ${side(e)}`, up = p.signs.filter(q => q[0] === c).map(q => it(q[1])), down = p.signs.filter(q => q[1] === c).map(q => it(q[0]));
  return up.length || down.length ? cap([up.length ? 'bigger than ' + and(up) : '', down.length ? 'smaller than ' + and(down) : ''].filter(Boolean).join(', and ')) + '.' : 'There are no gators around this square, so go by its row and column.';
}
/* A gator with its mouth open to the right, about 1 wide. The upper jaw has the eye. */
const jaws = (skin, dark, tooth = '#fff') => `<path d="M-.6.02Q-.62-.2-.42-.3-.4-.5-.22-.47-.08-.44-.06-.33L.42-.52Q.6-.54.6-.4.6-.31.5-.27L-.16 0z" fill="${skin}" stroke="${dark}" stroke-width=".06" stroke-linejoin="round"/><path d="M-.6-.02Q-.64.2-.42.28L.4.52Q.58.55.6.42.6.32.5.27L-.16 0z" fill="${skin}" stroke="${dark}" stroke-width=".06" stroke-linejoin="round"/><path d="M.02-.07l.09.09.05-.14zM.21-.15l.09.1.05-.15zM.39-.22l.08.1.05-.14zM.02.07l.09-.09.05.14zM.21.15l.09-.1.05.15zM.39.22l.08-.1.05.14z" fill="${tooth}"/><circle cx="-.24" cy="-.33" r=".075" fill="${tooth}"/><circle cx="-.22" cy="-.33" r=".04" fill="${dark}"/>`;
const TURN = { r: '', l: 'scale(-1 1)', d: 'rotate(90)', u: 'rotate(-90)' }, T = 'font-family="Roboto,system-ui,sans-serif" font-weight="800"';
/** Where a gator is and which way it faces: always toward the bigger number. */
const spot = (n, [a, b]) => { const x = (a % n + b % n) / 2 + .5, y = (Math.floor(a / n) + Math.floor(b / n)) / 2 + .5; return { x, y, way: a === b + 1 ? 'r' : a === b - 1 ? 'l' : a > b ? 'd' : 'u' }; };

ZOG.add({
  id: 'biggerbite', name: 'Biggerbite', kind: 'Bigger or smaller',
  goal: 'Fill the grid so every row and column has each number once. The gators are greedy, so they always open wide for the bigger number.',
  theme: { bg: '#0e4650', rise: '#175c66', line: '#3b8790', text: '#effbf3', dim: '#b2dcd6', hot: '#ffd23f', ink: '#23300f' },
  art: `<rect width="120" height="90" fill="#2f8f94"/><path d="M0 66q15-6 30 0t30 0 30 0 30 0v24H0z" fill="#25777d"/><path d="M8 20h18M94 14h20M100 80h14M6 82h16" stroke="#7cc9c6" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><g fill="#a8d66b" stroke="#2f5b22" stroke-width="2.5"><rect x="6" y="27" width="32" height="36" rx="9"/><rect x="82" y="27" width="32" height="36" rx="9"/></g><g transform="translate(60 46) scale(38)">${jaws('#6fae3c', '#23420f')}</g><g font-size="27" text-anchor="middle" fill="#1e3a10" ${T}><text x="22" y="54.500">3</text><text x="98" y="54.500">8</text></g>`.replace(/\.500/g, '.5'),
  options: [{ key: 'signs', label: 'Show > and < next to the gators', def: false, school: true }, { key: 'says', label: 'Say what the gators tell you', def: true }, ...options.map(q => q.key === 'near' ? { ...q, def: false } : q)], rest: true, stats: true, unit: 'puzzle',
  keys: 'Arrow keys move, number keys write, and N turns notes on and off.',
  rules: ["Fill every row and every column with each number once.", "A gator between two squares always opens its mouth toward the <b>bigger</b> number.", "In math class a gator is written as > or <. The wide side is at the bigger number, so 3 > 2 says that 3 is bigger than 2. A setting shows those signs next to the gators.", "A square that a gator wants to eat can't be a 1. A square behind a gator can't be the highest number.", "Look for gators in a row: if each one opens toward the next, the numbers have to climb.", "Tap a square and then a number, or <b>drag</b> the number there. To put one number in many squares, hold that number down, then tap the squares.", "Turn notes on to pencil in numbers you're still deciding between.", "In 'Nothing but gators', there isn't a single number to start with.", "Every puzzle has exactly one answer, and you never have to guess."],
  levels: {
    tiny: { name: 'Starter', info: '3 × 3, with two numbers filled in', little: true }, easy: { name: 'Easy', info: '4 × 4' }, medium: { name: 'Medium', info: '5 × 5' }, hard: { name: 'Hard', info: '6 × 6, with some clever steps' }, expert: { name: 'Expert', info: '7 × 7, and fewer gators to go by' }, master: { name: 'Master', info: '8 × 8, bring a pencil' },
    bmedium: { head: 'Nothing but gators', name: 'Medium', info: '4 × 4, no numbers to start with' }, bhard: { name: 'Hard', info: '5 × 5' }, bexpert: { name: 'Expert', info: '6 × 6' }
  }, tags: ['Gators'],
  make, start: p => { const s = ZOG.latin.start(p.n); for (const [c, d] of p.given) s.v[c] = d; return s; }, won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  status(p, s, G) {
    const full = !s.v.includes(0), show = G.opt('clash') || full, W = show ? wrong(p, s) : []; if (show && repeats(p.n, s.v).size) return twice(p.n, s);
    if (W.length) return `That gator wouldn't pick the ${s.v[W[0][0]]}, because the ${s.v[W[0][1]]} is bigger.`; if (G.at >= 0 && !s.v[G.at] && G.opt('says')) return told(p, s, G.at);
    const k = s.v.filter(Boolean).length; return k === p.given.length ? 'Each gator opens wide for the bigger number. Tap a square to see what its gators say.' : `${k} of ${p.n * p.n} squares filled.`;
  },
  aside: (p, s, good) => good ? `In signs, the gators say things like<br>${said(p).join('<br>')}` : '',
  print(p, G) { const n = p.n, given = new Map(p.given), at = c => [c % n + .5, Math.floor(c / n) + .5]; return ZOG.sheet(G, { ask: `Fill in the numbers 1 to ${n}.`, how: `Every row and every column holds each number from 1 to ${n} once. A sign between two squares opens toward the bigger number.`, box: [0, 0, n, n], draw: key => ZOG.latin.paper(n, { at: c => key ? p.v[c] : given.get(c), over: p.signs.map(([a, b]) => { const [x, y] = at(a), [u, w] = at(b), dx = Math.sign(u - x), dy = Math.sign(w - y); return `<g transform="translate(${(x + u) / 2} ${(y + w) / 2}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})"><rect x="-.13" y="-.17" width=".26" height=".34" fill="#fff"/><path d="M-.09-.13L.1 0-.09.13" fill="none" stroke="#000" stroke-width=".05" stroke-linecap="round" stroke-linejoin="round"/></g>`; }).join('') }) }); },
  hint(p, s) {
    const n = p.n, w = s.v.findIndex((d, c) => d && d !== p.v[c]); if (w >= 0) return { text: "This number isn't right.", aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } };
    const S = fresh(n); s.v.forEach((d, c) => { if (d) place(n, S, c, d); }); let k; do k = step(n, S, p.signs, 2); while (k === true); if (!k) { const c = s.v.indexOf(0); k = { c, d: p.v[c], why: 'only', look: [] }; }
    const near = p.signs.filter(q => q.includes(k.c)).map(q => q[0] === k.c ? q[1] : q[0]);
    const y = Math.floor(k.c / n), nudge = { aim: -1, look: k.why !== 'only' ? [...new Set([...k.look, k.c])] : near.length ? [...near, k.c] : Array.from({ length: n }, (_, x) => y * n + x), text: k.why !== 'only' ? `Look at ${k.why}. There's a number that only has one place left to go there.` : near.length ? 'Look at these squares and the gators between them. One of them can only hold one number.' : 'Look along this row. One of its squares can only hold one number.' };
    return { nudge, text: k.why !== 'only' ? `In ${k.why}, this is the only square that can hold ${k.d}.` : near.length ? `Look at the gators around this square, and at what's taken in its row and column. Only ${k.d} fits here.` : `Look at what its row and column still need. Only ${k.d} fits here.`, aim: k.c, look: k.why === 'only' ? near : k.look, label: 'Fill it in', act: s => write(p, s, k.c, k.d) };
  },
  view(G) {
    const { p } = G, n = p.n, S = p.signs.map(q => ({ q, ...spot(n, q) })), z = n > 7 ? .36 : n > 6 ? .37 : .38, WATER = '#2f8f94';
    return board(G, n, {
      given: of(p), bad: s => new Set([...repeats(n, s.v), ...wrong(p, s).flat()]), put: (s, c, d, rub) => write(p, s, c, d, rub), colors: ['#1b3510', '#1d5fae', '#2c4a22', '#c4160a'], drop: .725, look: '#fff', marks: k => [.27 + k % 3 * .23, .37 + Math.floor(k / 3) * .21, .19],
      back: `<rect x="-.08" y="-.08" width="${n + .16}" height="${n + .16}" rx=".2" fill="${WATER}"/>${range(n * n).map(c => `<rect x="${c % n}" y="${Math.floor(c / n)}" width="1" height="1" fill="${of(p).has(c) ? '#a8d66b' : '#dff0b4'}"/>`).join('')}`,
      lines: `<path d="${range(n + 1).map(i => `M${i} 0v${n}M0 ${i}h${n}`).join('')}" stroke="${WATER}" stroke-width=".15"/><path d="${range((n - 1) ** 2).map(i => { const x = i % (n - 1) + 1, y = Math.floor(i / (n - 1)) + 1; return `M${x} ${y - .17}L${x + .17} ${y}L${x} ${y + .17}L${x - .17} ${y}z`; }).join('')}" fill="${WATER}"/>`,
      top: s => { const show = G.opt('clash') || !s.v.includes(0); const sg = G.opt('signs'); return S.map(({ q: [a, b], x, y, way }) => { const v = s.v[a], w = s.v[b], bad = show && v && w && v < w, done = v && w && v > w && !G.won; const side = way === 'r' || way === 'l', wide = (cx, cy, k, w) => `<path transform="translate(${cx} ${cy}) ${TURN[way]} scale(${k})" d="M.5-.42L-.45 0 .5.42" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; if (G.won) return `<g class="turned"><g class="was" transform="translate(${x} ${y}) ${TURN[way]} scale(${z})">${jaws('#5fa532', '#1d3b10')}</g><g class="now"><circle cx="${x}" cy="${y}" r=".15" fill="${WATER}"/><g stroke="#fff">${wide(x, y, .19, .24)}</g></g></g>`; return `${sg ? `<circle cx="${side ? x : x + .36}" cy="${side ? y + .36 : y}" r=".145" fill="${bad ? '#c4321c' : WATER}"/><g stroke="#fff">${wide(side ? x : x + .36, side ? y + .36 : y, .17, .25)}</g>` : ''}<g transform="translate(${x} ${y}) ${TURN[way]} scale(${z})" ${done ? 'opacity=".45"' : ''}>${bad ? jaws('#ee5b45', '#5c1409') : jaws('#5fa532', '#1d3b10')}</g>`; }).join(''); }
    });
  }
});
ZOG.get('biggerbite').parts = { LV, said, step, solve };
if (typeof module !== 'undefined') module.exports = { LV, make, solve, step };
}
