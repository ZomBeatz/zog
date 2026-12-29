/* Pigpenny: every row and column holds each number once, and the numbers in each pen add, subtract, multiply or divide to the number on its sign. */
{
const { int, pick, shuffle, range, bits } = ZOG, { houses, fill, fresh, place, repeats, put, twice, options, board } = ZOG.latin;
/* n = size of the grid, max = most cells in a pen, one = most pens of a single cell, ops = the signs in use, tricks = how clever you have to be (0 to 2), blind = the signs are left out. */
const LV = {
  tiny: { n: 3, max: 3, one: 1, ops: '+', tricks: 0 },
  easy: { n: 4, max: 3, one: 2, ops: '+-', tricks: 0 }, medium: { n: 5, max: 3, one: 1, ops: '+-*', tricks: 0 }, hard: { n: 6, max: 3, one: 0, ops: '+-*/', tricks: 1 }, expert: { n: 7, max: 4, one: 0, ops: '+-*/', tricks: 2 }, master: { n: 9, max: 5, one: 0, ops: '+-*/', tricks: 2 },
  bmedium: { n: 4, max: 3, one: 0, ops: '+-*/', tricks: 1, blind: true }, bhard: { n: 5, max: 3, one: 0, ops: '+-*/', tricks: 2, blind: true }, bexpert: { n: 6, max: 4, one: 0, ops: '+-*/', tricks: 2, blind: true }
};
/* The signs someone can choose to play with. */
const PICKS = { '+': 'Plus only', '+-': 'Plus and minus', '*': 'Times only', '+*': 'Plus and times' }, SOME = ['easy', 'medium', 'hard'];
const SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷', '': '' };
const next = (n, c) => { const o = []; if (c >= n) o.push(c - n); if (c < n * n - n) o.push(c + n); if (c % n) o.push(c - 1); if (c % n < n - 1) o.push(c + 1); return o; };
const lined = (n, a, b) => a !== b && (a % n === b % n || Math.floor(a / n) === Math.floor(b / n));
/** What the numbers make with a sign. Two numbers go big one first, so 2 and 6 are 6 − 2 and 6 ÷ 2. */
const makes = (op, L) => op === '+' ? L.reduce((a, b) => a + b, 0) : op === '*' ? L.reduce((a, b) => a * b, 1) : L.length !== 2 ? L.length === 1 && !op ? L[0] : NaN : op === '-' ? Math.abs(L[0] - L[1]) : Math.max(...L) / Math.min(...L);
const joined = (n, a) => { const L = [a[0]]; for (const d of L) for (const e of next(n, d)) if (a.includes(e) && !L.includes(e)) L.push(e); return L.length === a.length; };
const halves = (n, a) => range(1 << a.length).filter(m => m & 1 && m < (1 << a.length) - 1).map(m => [a.filter((_, i) => m >> i & 1), a.filter((_, i) => !(m >> i & 1))]).filter(q => q.every(b => joined(n, b)));
/** Color the pens so that no two neighbors match. */
function shade(n, list) {
  const of = [], tint = []; list.forEach((a, i) => a.forEach(c => { of[c] = i; })); const near = list.map((a, i) => [...new Set(a.flatMap(c => next(n, c)).map(c => of[c]))].filter(j => j !== i));
  (function go(i) { if (i === list.length) return true; for (let t = 0; t < 5; t++) if (!near[i].some(j => tint[j] === t)) { tint[i] = t; if (go(i + 1)) return true; } tint[i] = undefined; return false; })(0); return tint;
}
/** Fence the grid into pens. A few may be one cell. */
function pens(r, n, L) {
  const of = Array(n * n).fill(-1), list = [];
  for (const c of shuffle(r, range(n * n))) {
    if (of[c] >= 0) continue; const cells = [c], size = Math.min(L.max, 2 + int(r, L.max - 1 + (L.max > 2 ? 1 : 0))); of[c] = list.length;
    while (cells.length < size) { const o = cells.flatMap(d => next(n, d)).filter(d => of[d] < 0); if (!o.length) break; const d = pick(r, o); of[d] = list.length; cells.push(d); }
    list.push(cells);
  }
  let one = list.filter(a => a.length === 1).length; // a leftover cell joins a pen next to it
  list.forEach((a, i) => { if (a.length !== 1 || one <= L.one) return; const j = shuffle(r, next(n, a[0])).map(d => of[d]).find(k => k !== i && list[k].length < L.max + (L.max < 4 ? 1 : 0)); if (j !== undefined) { of[a[0]] = j; list[j].push(a[0]); list[i] = []; one--; } });
  return one > L.one ? null : list.filter(a => a.length);
}
/** A sign for a pen. Taking away and dividing only work with two numbers, so those pens get them often. */
function signFor(r, v, a, L) {
  const w = a.map(c => v[c]); if (a.length === 1) return ''; const o = [];
  if (a.length === 2) { if (L.ops.includes('/') && Math.max(...w) % Math.min(...w) === 0) o.push('/', '/', '/'); if (L.ops.includes('-')) o.push('-', '-'); if (L.ops.includes('*')) o.push('*'); if (L.ops.includes('+')) o.push('+'); } else { if (L.ops.includes('+')) o.push('+'); if (L.ops.includes('*') && makes('*', w) < 2000) o.push('*'); }
  return pick(r, o);
}
const penOf = (n, v, c, op, blind) => ({ c, op, t: makes(op, c.map(d => v[d])), ops: !op ? [''] : !blind ? [op] : c.length === 2 ? ['+', '-', '*', '/'] : ['+', '*'], near: c.map((d, i) => range(i).filter(j => lined(n, c[j], d))) });

/* ---------- Logic: S = { m: numbers each cell could still hold, done: settled cells } ---------- */
/** Goes through every way to fill a pen with the numbers its cells could still hold. */
function eachWay(k, m, f) {
  const len = k.c.length, cur = Array(len), top = k.c.map(c => 32 - Math.clz32(m[c])); let most = [0], more = [1]; for (let i = len - 1; i > 0; i--) { most.unshift(most[0] + top[i]); more.unshift(more[0] * top[i]); } // the most that the cells still to come can add
  for (const op of k.ops) (function go(i, got) {
    if (i === len) { if (makes(op, cur) === k.t) f(cur, op); return; }
    for (let a = m[k.c[i]]; a; a &= a - 1) {
      const d = 32 - Math.clz32(a & -a); if (k.near[i].some(j => cur[j] === d)) continue; let q = 0;
      if (op === '+') { q = got + d; if (q + len - 1 - i > k.t) break; if (q + most[i] < k.t) continue; } else if (op === '*') { q = got * d; if (k.t % q || q * more[i] < k.t) continue; } cur[i] = d; go(i + 1, q);
    }
  })(0, op === '*' ? 1 : 0);
}
const renew = k => { delete k.was; delete k.seen; };
/** One step of reasoning. Gives { c, d, why, look } for a number that can be written in, true for progress, false when these tricks aren't enough. */
function step(n, S, list, tricks) {
  const { h } = houses(n), { m, done } = S;
  for (let c = 0; c < n * n; c++) if (!done[c] && bits(m[c]) === 1) { const d = 32 - Math.clz32(m[c]); place(n, S, c, d); return { c, d, why: 'only', look: [] }; }
  for (const u of h) for (let d = 1; d <= n; d++) { const at = u.c.filter(c => m[c] >> d - 1 & 1); if (at.length === 1 && !done[at[0]]) { place(n, S, at[0], d); return { c: at[0], d, why: u.name, look: u.c }; } }
  for (const k of list) {
    if (k.c.every(c => done[c])) continue; const now = k.c.map(c => m[c]).join(); if (k.was === now) continue; // nothing new here since last time
    const sup = Array(k.c.length).fill(0); eachWay(k, m, cur => cur.forEach((d, i) => { sup[i] |= 1 << d - 1; })); let hit = false; k.c.forEach((c, i) => { if (m[c] & ~sup[i]) { m[c] &= sup[i]; hit = true; } }); if (hit) return true; k.was = now;
  }
  if (tricks > 0) for (const u of h) for (const a of u.c) if (!done[a] && bits(m[a]) === 2) for (const b of u.c) if (b > a && m[b] === m[a]) { // two cells with the same two numbers keep them
    let hit = false; for (const c of u.c) if (c !== a && c !== b && m[c] & m[a]) { m[c] &= ~m[a]; hit = true; } if (hit) return true;
  }
  if (tricks > 1) {
    for (const k of list) { // a number that a pen always has in some row or column can't be anywhere else in it
      if (k.c.every(c => done[c]) || k.seen === k.was) continue; const all = (1 << n) - 1, U = (k.lines = k.lines || h.map(u => [u.c.filter(c => !k.c.includes(c)), range(k.c.length).filter(i => u.c.includes(k.c[i]))]).filter(e => e[1].length > 1)), must = U.map(() => all);
      eachWay(k, m, cur => { for (let j = 0; j < U.length; j++) { let t = 0; for (const i of U[j][1]) t |= 1 << cur[i] - 1; must[j] &= t; } }); let hit = false; U.forEach(([rest], j) => { if (must[j]) for (const c of rest) if (m[c] & must[j]) { m[c] &= ~must[j]; hit = true; } }); k.seen = k.was; if (hit) return true;
    }
    for (const u of h) for (let d = 0; d < n; d++) for (let e = d + 1; e < n; e++) { // two numbers that only fit in the same two cells
      const at = u.c.filter(c => m[c] >> d & 1), to = u.c.filter(c => m[c] >> e & 1); if (at.length !== 2 || to.length !== 2 || at[0] !== to[0] || at[1] !== to[1]) continue; const both = 1 << d | 1 << e; let hit = false; for (const c of at) if (m[c] & ~both) { m[c] &= both; hit = true; } if (hit) return true;
    }
  }
  return false;
}
function make(r, level, breathe, num, own) {
  const L = { ...LV[level === 'daily' ? ZOG.dayLevel(num) : level] }; if (own) L.ops = own; const n = L.n, v = fill(r, n), first = pens(r, n, L); if (!first) return null; const list = first.map(c => penOf(n, v, c, signFor(r, v, c, L), L.blind));
  for (let tries = 0; tries < 60; tries++) {
    const S = fresh(n); list.forEach(renew); let q; while ((q = step(n, S, list, L.tricks))) if (S.done.every(Boolean)) break;
    if (S.done.every(Boolean)) { const P = list.map(k => ({ c: k.c.slice().sort((a, b) => a - b), op: k.op, t: k.t })).sort((a, b) => a.c[0] - b.c[0]); return P.filter(k => k.c.length === 1).length > L.one ? null : { n, v, pens: P, blind: !!L.blind, tint: shade(n, P.map(k => k.c)) }; }
    const open = list.map((k, i) => i).filter(i => list[i].c.some(c => !S.done[c])), cut = shuffle(r, open).map(i => [i, halves(n, list[i].c).filter(q => q.every(b => b.length > 1 || L.one))]).find(e => e[1].length); // stuck, so one more fence
    if (cut) { const [a, b] = pick(r, cut[1]); list[cut[0]] = penOf(n, v, a, signFor(r, v, a, L), L.blind); list.push(penOf(n, v, b, signFor(r, v, b, L), L.blind)); }
    else { const i = pick(r, open); list[i] = penOf(n, v, list[i].c, signFor(r, v, list[i].c, L), L.blind); if (tries > 30) return null; } // or another sign
  }
  return null;
}
const readied = new WeakMap(), pensOf = p => { let q = readied.get(p); if (!q) readied.set(p, q = p.pens.map(k => penOf(p.n, p.v, k.c, k.op, p.blind))); return q; };
function clash(p, s) {
  const bad = repeats(p.n, s.v), over = new Set(), right = new Set(); pensOf(p).forEach((k, i) => { const w = k.c.map(c => s.v[c]); if (w.every(Boolean)) (k.ops.some(op => makes(op, w) === k.t) ? right : over).add(i); }); return { bad, over, right };
}
const signOf = (p, k) => k.t + (p.blind || !k.op ? '' : SIGN[k.op]);
/** Every set of numbers that would do for a pen, going by what's been written in it. */
function ways(p, s, i) {
  const k = pensOf(p)[i], all = (1 << p.n) - 1, L = new Set(), some = k.c.some(c => s.v[c]), open = k.c.filter(c => !s.v[c]).length; if (k.op === '') return `This cell is ${k.t}.`;
  eachWay(k, s.v.map(d => d ? 1 << d - 1 : all), (cur, op) => L.add(cur.slice().sort((a, b) => op === '-' || op === '/' ? b - a : a - b).join(SIGN[op])));
  const what = p.blind ? `This pen makes ${k.t}, one way or another` : `This pen's numbers ${{ '+': 'add up to', '-': 'have a difference of', '*': 'multiply to', '/': 'divide to' }[k.op]} ${k.t}`, W = [...L];
  return !W.length ? `With ${some ? 'what\'s in it' : 'these numbers'}, this pen can't make ${signOf(p, k)} anymore.` : W.length > 8 ? `${what}. There are ${W.length} ways to do that.` : `${what}: ${W.join(', ')}.`;
}
const write = (p, s, c, d, rub) => put(p.n, s, c, d, [], rub);
const TINT = ['#fdf1d3', '#f8cdd2', '#d3e4b6', '#e9cfa6', '#cfe0ea'], T = 'font-family="Roboto,system-ui,sans-serif" font-weight="800"';
const PIG = '<ellipse cx="0" cy="3" rx="25" ry="22" fill="#f59cae"/><path d="M-22-9L-24-25-8-18zM22-9L24-25 8-18z" fill="#e97f95"/><ellipse cy="9" rx="11" ry="8" fill="#f9c0ca"/><ellipse cx="-4" cy="9" rx="2" ry="3.2" fill="#a8465c"/><ellipse cx="4" cy="9" rx="2" ry="3.2" fill="#a8465c"/><circle cx="-10" cy="-4" r="3" fill="#3a1a18"/><circle cx="10" cy="-4" r="3" fill="#3a1a18"/><circle cx="-9" cy="-5" r="1" fill="#fff"/><circle cx="11" cy="-5" r="1" fill="#fff"/>';

const signed = (size, usual) => { const k = ZOG.opt('pigpenny', 'signs'); return `${size}, ${k ? PICKS[k].toLowerCase() : usual}`; };
/** The first few squares someone could be sure of on an empty grid, and why. */
function opening(p, most = 3) {
  const n = p.n, S = fresh(n), list = pensOf(p), out = [], v = Array(n * n).fill(0); list.forEach(renew);
  while (out.length < most) {
    let k; do k = step(n, S, list, 2); while (k === true); if (!k) break; const i = p.pens.findIndex(q => q.c.includes(k.c)), pen = p.pens[i], open = pen.c.filter(c => !v[c]).length;
    const why = k.why !== 'only' ? `In ${k.why}, this is the only square that can hold ${k.d}.` : pen.c.length === 1 ? `This pen is a single square, so it's ${k.d}.` : open === 1 ? `This is the last square of its pen, and only ${k.d} makes ${signOf(p, pen)}.` : `${ways(p, { v }, i)} Going by the pens and numbers around it, this one has to be ${k.d}.`;
    out.push({ c: k.c, d: k.d, why, look: k.why === 'only' ? pen.c : k.look, v: v.slice() }); v[k.c] = k.d;
  }
  list.forEach(renew); return out;
}
let replay = null; // goes over the first few squares after a win

ZOG.add({
  id: 'pigpenny', name: 'Pigpenny', kind: 'Pens that make a number',
  goal: 'Fill the grid so every row and column has each number once. The numbers in each pen have to make the number on its sign, by adding, subtracting, multiplying or dividing.',
  theme: { bg: '#5b382c', rise: '#734b3b', line: '#98694f', text: '#fff1e2', dim: '#efd2bb', hot: '#ffa9ba', ink: '#45151f' },
  art: `<rect width="120" height="90" fill="#bfe0ee"/><path d="M0 52q30-14 60-6t60-4v48H0z" fill="#9ccb74"/><g transform="translate(43 45)">${PIG}</g><g fill="#a8713f" stroke="#6b4226" stroke-width="1.500"><path d="M-3 62h126v7H-3zM-3 76h126v7H-3z"/><path d="M6 90V58l5-5 5 5v32zM34 90V58l5-5 5 5v32zM62 90V58l5-5 5 5v32zM90 90V58l5-5 5 5v32z"/></g><g transform="translate(93 32)"><circle r="21" fill="#a85a2a"/><circle r="21" cy="-2" fill="#d98a4b"/><circle r="16.500" cy="-2" fill="none" stroke="#a85a2a" stroke-width="1.500"/><text y="6" font-size="22" text-anchor="middle" fill="#5a2a10" ${T}>6×</text></g>`.replace(/\.500/g, '.5'),
  options: [{ key: 'signs', label: 'Signs on Easy, Medium and Hard', def: '', list: [['', 'As usual'], ...Object.entries(PICKS)] }, { key: 'sums', label: 'List the ways a pen can be made', def: true }, ...options.map(q => q.key === 'near' ? { ...q, def: false } : q)], rest: true, stats: true, unit: 'puzzle', own: (lv, q) => SOME.includes(lv) ? q('signs') : '',
  keys: 'Arrow keys move, number keys write, and N turns notes on and off.',
  rules: ["Fill every row and every column with each number once. There are no boxes to worry about.", "Every pen has a sign, like 12×. The numbers in that pen have to multiply to 12. With + they add up, with − they're the big one take away the small one, and with ÷ they're the big one divided by the small one.", "A number can be in a pen twice, as long as it's not twice in the same row or column.", "Tap a square and then a number, or <b>drag</b> the number there. To put one number in many squares, hold that number down, then tap the squares.", "Turn notes on to pencil in numbers you're still deciding between. Tap a square to see the ways its pen can be made.", "In the games without signs, you only see the number. Working out if it's +, −, × or ÷ is up to you.", "Every puzzle has exactly one answer, and you never have to guess."],
  levels: {
    tiny: { name: 'Starter', info: '3 × 3, plus only', little: true }, easy: { name: 'Easy', get info() { return signed('4 × 4', 'plus and minus'); } }, medium: { name: 'Medium', get info() { return signed('5 × 5', 'and times'); } }, hard: { name: 'Hard', get info() { return signed('6 × 6', 'with every sign'); } }, expert: { name: 'Expert', info: '7 × 7, bigger pens' }, master: { name: 'Master', info: '9 × 9, the biggest pens' },
    bmedium: { head: 'The signs have gone missing', name: 'Medium', info: '4 × 4, only numbers to go by' }, bhard: { name: 'Hard', info: '5 × 5' }, bexpert: { name: 'Expert', info: '6 × 6' },
    daily: ZOG.daily('Daily pen')
  }, tags: ['No signs'],
  make, start: p => ZOG.latin.start(p.n), won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  status(p, s, G) {
    const { bad, over } = clash(p, s), full = !s.v.includes(0);
    return bad.size && (G.opt('clash') || full) ? twice(p.n, s) : over.size && (G.opt('clash') || full) ? `The pen with ${signOf(p, p.pens[[...over][0]])} on its sign doesn't make ${p.pens[[...over][0]].t}.` : G.at >= 0 && !s.v[G.at] && G.opt('sums') ? ways(p, s, p.pens.findIndex(k => k.c.includes(G.at)))
      : !s.v.some(Boolean) ? 'Start with a pen that can only be made one way. Tap a square to see how its pen can be made.' : `${s.v.filter(Boolean).length} of ${p.n * p.n} squares filled.`;
  },
  after: (R, { good }) => good && replay ? { text: 'How it could start', act: b => replay(b) } : null,
  print(p, G) { const n = p.n; return ZOG.sheet(G, { ask: `Fill in the numbers 1 to ${n}.`, how: `Every row and every column holds each number from 1 to ${n} once. The numbers in a pen make the number in its corner${p.blind ? '. Which sign it takes, adding, taking away, multiplying or dividing, is for you to find out' : ' with the sign next to it'}. For taking away and dividing, start with the biggest.`, box: [0, 0, n, n], draw: key => ZOG.latin.paper(n, { at: c => key ? p.v[c] : 0, pens: p.pens.map(q => q.c), tags: p.pens.map(q => signOf(p, q)) }) }); },
  hint(p, s) {
    const n = p.n, w = s.v.findIndex((d, c) => d && d !== p.v[c]); if (w >= 0) return { text: "This number isn't right.", aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } };
    const S = fresh(n), list = pensOf(p); list.forEach(renew); s.v.forEach((d, c) => { if (d) place(n, S, c, d); }); let k; do k = step(n, S, list, 2); while (k === true); list.forEach(renew);
    if (!k) { const c = s.v.indexOf(0); k = { c, d: p.v[c], why: 'only', look: [] }; } const pen = p.pens.find(q => q.c.includes(k.c));
    const nudge = { aim: -1, look: [...new Set([...k.why === 'only' ? pen.c : k.look, k.c])], text: k.why !== 'only' ? `Look at ${k.why}. There's a number that only has one place left to go there.` : pen.c.length === 1 ? 'Look at this pen. It has room for only one number.' : `Look at this pen. How can it make ${signOf(p, pen)}?` };
    return { nudge, text: k.why !== 'only' ? `In ${k.why}, this is the only square that can hold ${k.d}.` : pen.c.length === 1 ? `This pen is a single square, so it's ${k.d}.` : `Think of the ways this pen can make ${signOf(p, pen)}, and what's already taken in its rows and columns. Only ${k.d} fits here.`, aim: k.c, look: k.why === 'only' ? pen.c : k.look, label: 'Fill it in', act: s => write(p, s, k.c, k.d) };
  },
  view(G) {
    const { p } = G, n = p.n, of = []; p.pens.forEach((k, i) => k.c.forEach(c => { of[c] = i; })); let edge = `M0 0H${n}V${n}H0z`; const posts = new Set(['0,0', `0,${n}`, `${n},0`, `${n},${n}`]), big = n > 7 ? .27 : n > 5 ? .24 : .22, col = n > 6 ? 3 : 3;
    for (let c = 0; c < n * n; c++) { const x = c % n, y = Math.floor(c / n); if (x && of[c] !== of[c - 1]) { edge += `M${x} ${y}v1`; posts.add(`${x},${y}`).add(`${x},${y + 1}`); } if (y && of[c] !== of[c - n]) { edge += `M${x} ${y}h1`; posts.add(`${x},${y}`).add(`${x + 1},${y}`); } }
    const B = board(G, n, {
      given: new Set(), bad: s => clash(p, s).bad, put: (s, c, d, rub) => write(p, s, c, d, rub), colors: ['#45211a', '#8a2442', '#45211a', '#c4160a'], drop: .86, marks: k => [.2 + k % col * .3, .52 + Math.floor(k / col) * (n > 6 ? .19 : .22), n > 6 ? .18 : .2],
      back: `<g>${range(n * n).map(c => `<rect x="${c % n}" y="${Math.floor(c / n)}" width="1.01" height="1.01" fill="${TINT[p.tint[of[c]]]}"/>`).join('')}</g>`,
      lines: `<path d="${range(n - 1).map(i => `M${i + 1} 0v${n}M0 ${i + 1}h${n}`).join('')}" stroke="#45211a" stroke-opacity=".16" stroke-width=".015"/><path d="${edge}" stroke="#5e3420" stroke-width=".1" stroke-linecap="round" fill="none"/><path d="${edge}" stroke="#b67a45" stroke-width=".05" stroke-linecap="round" fill="none"/>${[...posts].map(q => { const [x, y] = q.split(','); return `<circle cx="${x}" cy="${y}" r=".075" fill="#c98d55" stroke="#5e3420" stroke-width=".025"/>`; }).join('')}`,
      top: s => { const { over, right } = clash(p, s), show = G.opt('clash') || !s.v.includes(0); return p.pens.map((k, i) => `<text x="${k.c[0] % n + .1}" y="${Math.floor(k.c[0] / n) + .3}" font-size="${big}" ${T} fill="${show && over.has(i) ? '#c4160a' : show && right.has(i) ? '#3f7a24' : '#45211a'}">${signOf(p, k)}</text>`).join(''); }
    });
    let steps = null, at = -1; replay = b => {
      if (!G.el.isConnected) return; steps = steps || opening(p); at = at >= steps.length ? 0 : at + 1; const e = steps[at], note = b.closest('#note'); let t = note && note.querySelector('.step'); if (!t && note) { t = document.createElement('p'); t.className = 'step'; note.querySelector('.row').before(t); }
      const keep = G.s; if (e) { G.s = { v: e.v.map((d, c) => c === e.c ? e.d : d), m: Array(n * n).fill(0) }; G.hint = { aim: e.c, look: e.look }; } else G.hint = null; B.draw(); G.s = keep; G.hint = null;
      if (t) t.textContent = e ? `${at + 1}. ${e.why}` : ''; b.textContent = !e ? 'Show it again' : at === steps.length - 1 ? 'Back to the end' : `Next square (${at + 1} of ${steps.length})`;
    };
    return B;
  }
});
ZOG.get('pigpenny').parts = { LV, opening, step, penOf, eachWay, makes };
}
