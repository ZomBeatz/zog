/* Tallymark: killer sudoku. The board starts empty, and each shaded group adds up to its total. */
{
const { int, pick, shuffle, range, bits } = ZOG, { houses, fill, fresh, place, repeats, put, twice, options, board } = ZOG.sudoku;
/* n = size of the grid, max = most cells in a group, deep = whether you may need to work out what's left over in a row, column or box. */
const LV = { tiny: { n: 4, max: 3, give: 3 }, easy: { n: 6, max: 2 }, medium: { n: 6, max: 4, deep: true }, hard: { n: 9, max: 3, deep: true }, expert: { n: 9, max: 5, deep: true } };
const next = (n, c) => { const o = []; if (c >= n) o.push(c - n); if (c < n * n - n) o.push(c + n); if (c % n) o.push(c - 1); if (c % n < n - 1) o.push(c + 1); return o; };

function makeCages(r, n, v, max) {
  const of = Array(n * n).fill(-1), cages = [];
  for (const c of shuffle(r, range(n * n))) {
    if (of[c] >= 0) continue;
    const cells = [c], size = 2 + int(r, max - 1); of[c] = cages.length;
    while (cells.length < size) {
      const o = cells.flatMap(d => next(n, d)).filter(d => of[d] < 0 && !cells.some(e => v[e] === v[d]));
      if (!o.length) break;
      const d = pick(r, o); of[d] = cages.length; cells.push(d);
    }
    cages.push(cells);
  }
  // Fold leftover single cells into a neighbouring group where that is allowed.
  cages.forEach((a, i) => {
    if (a.length !== 1) return;
    const j = shuffle(r, next(n, a[0])).map(d => of[d]).find(k => k !== i && cages[k].length <= Math.min(max, 3) && !cages[k].some(e => v[e] === v[a[0]]));
    if (j !== undefined) { of[a[0]] = j; cages[j].push(a[0]); cages[i] = []; }
  });
  return cages.filter(a => a.length);
}
const joined = (n, a) => { const L = [a[0]]; for (const d of L) for (const e of next(n, d)) if (a.includes(e) && !L.includes(e)) L.push(e); return L.length === a.length; };
/** Every way to cut a group in two without leaving a cell on its own. */
const halves = (n, a) => range(1 << a.length).filter(m => m & 1).map(m => [a.filter((_, i) => m >> i & 1), a.filter((_, i) => !(m >> i & 1))]).filter(q => q.every(b => b.length > 1 && joined(n, b)));
/** Shade the groups so that no two neighbors match. Five shades are always enough. */
function shade(n, list) {
  const of = [], tint = []; list.forEach((a, i) => a.forEach(c => { of[c] = i; })); const near = list.map((a, i) => [...new Set(a.flatMap(c => next(n, c)).map(c => of[c]))].filter(j => j !== i));
  (function go(i) { if (i === list.length) return true; for (let t = 0; t < 5; t++) if (!near[i].some(j => tint[j] === t)) { tint[i] = t; if (go(i + 1)) return true; } tint[i] = undefined; return false; })(0); return tint;
}

/* ---------- Logic: S = { m: candidate masks, done: placed cells } ---------- */
const sumOf = (v, a) => a.reduce((t, c) => t + v[c], 0);
/** "45 rule": cells left over in a row, column or box have a known total. */
function leftovers(n, combs) {
  const total = n * (n + 1) / 2, out = [];
  for (const u of houses(n).h) {
    const inside = combs.filter(k => k.c.every(c => u.c.includes(c))), got = new Set(inside.flatMap(k => k.c));
    const rest = u.c.filter(c => !got.has(c));
    if (rest.length && rest.length <= 4) out.push({ c: rest, sum: total - inside.reduce((t, k) => t + k.sum, 0), house: u.name });
    const touch = combs.filter(k => k.c.some(c => u.c.includes(c))), over = touch.flatMap(k => k.c).filter(c => !u.c.includes(c));
    if (over.length === 1) out.push({ c: over, sum: touch.reduce((t, k) => t + k.sum, 0) - total, house: u.name });
  }
  return out;
}
/** Digits each cell could hold in some way of making the total. */
function fits(k, m) {
  const len = k.c.length, sup = Array(len).fill(0), cur = [];
  (function go(i, used, left) {
    if (i === len) { if (!left) cur.forEach((b, j) => { sup[j] |= b; }); return; }
    for (let a = m[k.c[i]] & ~used; a; a &= a - 1) {
      const b = a & -a, d = 32 - Math.clz32(b);
      if (d <= left) { cur[i] = b; go(i + 1, used | b, left - d); }
    }
  })(0, 0, k.sum);
  return sup;
}
/** Do one deduction. Returns {c, d, why, look} for a placed digit, true for progress, false when stuck. */
function step(n, S, combs, extra) {
  const { h } = houses(n), { m, done } = S;
  for (let c = 0; c < n * n; c++) if (!done[c] && bits(m[c]) === 1) {
    const d = 32 - Math.clz32(m[c]); place(n, S, c, d); return { c, d, why: 'only', look: [], rule45: S.rule45 && S.rule45[c] };
  }
  for (const u of h) for (let d = 1; d <= n; d++) {
    const at = u.c.filter(c => (m[c] >> (d - 1)) & 1);
    if (at.length === 1 && !done[at[0]]) { place(n, S, at[0], d); return { c: at[0], d, why: u.name, look: u.c }; }
  }
  for (const k of extra ? combs.concat(extra) : combs) {
    if (k.c.every(c => done[c])) continue;
    const now = k.c.reduce((t, c) => t * 512 + m[c], 0); if (k.was === now) continue; // nothing new here since last time
    const s = fits(k, m); let hit = false;
    k.c.forEach((c, i) => { if (m[c] & ~s[i]) { m[c] &= s[i]; hit = true; if (k.house && k.c.length < 3) (S.rule45 = S.rule45 || {})[c] = k.house; } });
    if (hit) return true; k.was = now;
  }
  if (!extra) return false;
  for (const u of h) {
    // Two cells sharing the same two digits claim them.
    for (const a of u.c) if (!done[a] && bits(m[a]) === 2) for (const b of u.c) if (b > a && m[b] === m[a]) {
      let hit = false;
      for (const c of u.c) if (c !== a && c !== b && m[c] & m[a]) { m[c] &= ~m[a]; hit = true; }
      if (hit) return true;
    }
    // A digit confined to where two units overlap leaves the rest of the other unit.
    for (let d = 0; d < n; d++) {
      const at = u.c.filter(c => (m[c] >> d) & 1);
      if (at.length < 2 || at.length > 3) continue;
      for (const w of h) if (w !== u && at.every(c => w.c.includes(c))) {
        let hit = false;
        for (const c of w.c) if (!at.includes(c) && (m[c] >> d) & 1) { m[c] &= ~(1 << d); hit = true; }
        if (hit) return true;
      }
    }
  }
  return false;
}
const combsOf = p => p.cages.map((c, i) => ({ c, sum: p.sums[i] }));

function make(r, level, breathe, num) {
  const L = LV[level === 'daily' ? ZOG.dayLevel(num) : level], n = L.n, v = fill(r, n), cages = makeCages(r, n, v, L.max); if (cages.some(a => a.length < 2)) return null; // a cell on its own would give its number away
  let S, combs, extra; const begin = () => { S = fresh(n); combs = cages.map(c => ({ c, sum: sumOf(v, c) })); extra = L.deep ? leftovers(n, combs) : null; }; begin();
  while (S.done.some(x => !x)) {
    if (step(n, S, combs, extra)) continue; // Stuck: cut a big group in two, so there's one more total to go on, and start again, since the two halves may now share a number.
    const cuts = cages.flatMap((a, i) => a.length > 3 && a.some(c => !S.done[c]) ? halves(n, a).map(q => [i, q]) : []); if (!cuts.length) return null;
    const [i, [a, b]] = pick(r, cuts); cages[i] = a; cages.push(b); begin();
  }
  const list = cages.map(a => a.sort((x, y) => x - y)).sort((a, b) => a[0] - b[0]); return { n, v, cages: list, sums: list.map(a => sumOf(v, a)), tint: shade(n, list), ...(L.give ? { given: shuffle(r, list.map(a => pick(r, a))).slice(0, L.give) } : {}) };
}

function clash(p, s) {
  const bad = repeats(p.n, s.v), over = new Set();
  p.cages.forEach((a, i) => {
    a.forEach(c => { if (s.v[c] && a.some(e => e !== c && s.v[e] === s.v[c])) bad.add(c); });
    const t = sumOf(s.v, a);
    if (t > p.sums[i] || (a.every(c => s.v[c]) && t !== p.sums[i])) over.add(i);
  });
  return { bad, over };
}
/** What a group still needs, and every set of numbers that would do, going only by what's been written in it. */
function ways(p, s, i) {
  const have = p.cages[i].map(c => s.v[c]).filter(Boolean), k = p.cages[i].length - have.length, sum = p.sums[i] - have.reduce((a, b) => a + b, 0), L = [];
  (function go(d, left, set) { if (set.length === k) { if (!left) L.push(set.join('+')); return; } for (; d <= Math.min(p.n, left); d++) if (!have.includes(d)) go(d + 1, left - d, [...set, d]); })(1, sum, []);
  const what = have.length ? k === 1 ? `This group needs ${sum} more.` : `This group needs ${sum} more from ${k} cells` : `This group's ${k} cells add up to ${sum}`;
  return !L.length ? "This group can't add up anymore." : k === 1 ? have.length ? what : `This cell is ${sum}.` : L.length > 9 ? `${what}. There are ${L.length} ways to do that.` : `${what}: ${L.join(', ')}.`;
}
/** The totals that can only be made in one way, for 2, 3 and 4 cells. */
const single = n => [2, 3, 4].map(k => { const T = {}; for (const m of range(1 << n)) if (bits(m) === k) { const set = range(n).filter(i => m >> i & 1).map(i => i + 1), t = set.reduce((a, b) => a + b); (T[t] = T[t] || []).push(set.join('+')); } return Object.entries(T).filter(([, L]) => L.length === 1).map(([t, L]) => `${t} = ${L[0]}`); });
/** Dashed lines just inside each group, all the way around it. */
function dashes(n, cages) {
  const E = .075; let d = ''; for (const a of cages) for (const c of a) {
    const x = c % n, y = Math.floor(c / n), has = (u, v) => u >= 0 && v >= 0 && u < n && v < n && a.includes(v * n + u), end = (side, corner) => !side ? E : corner ? -E : 0; // where a line starts: inside a corner, around one, or straight on into the next cell
    const L = has(x - 1, y), R = has(x + 1, y), U = has(x, y - 1), D = has(x, y + 1), f = v => +v.toFixed(3);
    if (!U) d += `M${f(x + end(L, has(x - 1, y - 1)))} ${f(y + E)}H${f(x + 1 - end(R, has(x + 1, y - 1)))}`; if (!D) d += `M${f(x + end(L, has(x - 1, y + 1)))} ${f(y + 1 - E)}H${f(x + 1 - end(R, has(x + 1, y + 1)))}`;
    if (!L) d += `M${f(x + E)} ${f(y + end(U, has(x - 1, y - 1)))}V${f(y + 1 - end(D, has(x - 1, y + 1)))}`; if (!R) d += `M${f(x + 1 - E)} ${f(y + end(U, has(x + 1, y - 1)))}V${f(y + 1 - end(D, has(x + 1, y + 1)))}`;
  } return d;
}
const TINT = ['#fdf6e3', '#bfdcc8', '#f6dfa6', '#9cc7b0', '#e6eed9'];

ZOG.add({
  id: 'tallymark', name: 'Tallymark', kind: 'Killer sudoku', rev: 1,
  goal: 'Killer sudoku: the board starts empty, and all you get is what each shaded group adds up to. Fill every row, column and box with different numbers.',
  theme: { bg: '#a93424', rise: '#b84231', line: '#d3705d', text: '#fff4e2', dim: '#ffe4d3', hot: '#ffd35a', ink: '#3a120b' },
  art: `<rect width="120" height="90" fill="#a93424"/><path d="M12 0h34v70l-4.25 4-4.25-4-4.25 4-4.25-4-4.25 4-4.25-4-4.25 4-4.25-4z" fill="#fdf6e3"/><path d="M12 14h34M12 28h34M12 42h34" stroke="#a9cdb6" stroke-width="1"/><g font-family="Roboto,system-ui,sans-serif" font-weight="800" fill="#1d2b26"><g font-size="13" text-anchor="end"><text x="40" y="12">5</text><text x="40" y="26">3</text><text x="40" y="40">7</text><text x="40" y="60" fill="#a93424" font-size="16">15</text></g><path d="M18 45h24" stroke="#1d2b26" stroke-width="2"/><rect x="55" y="9" width="61" height="74" rx="7" fill="#c9513d"/><rect x="61" y="14" width="49" height="14" rx="3" fill="#1d3b30"/><text x="106" y="25" font-size="11" text-anchor="end" fill="#a8f0c0">15</text><g text-anchor="middle"><rect x="62" y="34" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="62" y="34" width="13" height="12" rx="3" fill="#fff4e2"/><text x="68.5" y="43.6" font-size="10">1</text><rect x="79" y="34" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="79" y="34" width="13" height="12" rx="3" fill="#fff4e2"/><text x="85.5" y="43.6" font-size="10">2</text><rect x="96" y="34" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="96" y="34" width="13" height="12" rx="3" fill="#fff4e2"/><text x="102.5" y="43.6" font-size="10">3</text><rect x="62" y="50" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="62" y="50" width="13" height="12" rx="3" fill="#fff4e2"/><text x="68.5" y="59.6" font-size="10">4</text><rect x="79" y="50" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="79" y="50" width="13" height="12" rx="3" fill="#fff4e2"/><text x="85.5" y="59.6" font-size="10">5</text><rect x="96" y="50" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="96" y="50" width="13" height="12" rx="3" fill="#fff4e2"/><text x="102.5" y="59.6" font-size="10">6</text><rect x="62" y="66" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="62" y="66" width="13" height="12" rx="3" fill="#fff4e2"/><text x="68.5" y="75.6" font-size="10">7</text><rect x="79" y="66" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="79" y="66" width="13" height="12" rx="3" fill="#fff4e2"/><text x="85.5" y="75.6" font-size="10">8</text><rect x="96" y="66" width="13" height="14.5" rx="3" fill="#8c2a1c"/><rect x="96" y="66" width="13" height="12" rx="3" fill="#ffd35a"/><text x="102.5" y="75.6" font-size="10">+</text></g></g>`,
  options: [{ key: 'sums', label: 'List the ways a group can add up', def: true }, ...options.map(q => q.key === 'near' ? { ...q, def: false } : q)], rest: true, stats: true,
  keys: 'Arrow keys move, number keys write, and N turns notes on and off.',
  rules: ["There are no numbers to start with. The totals are all you need. Only Starter gives you a few.", "Fill every row, column and outlined box with each number once.", "Groups of squares with a dashed line around them show a small total. The numbers in a group add up to that total, and never repeat inside it.", "Tap a square, then tap a number. To put one number in many squares, hold that number down, or tap it while no square is picked, then tap the squares.", "Turn notes on to pencil in numbers you're still deciding between. Fill notes pencils in everything that's still possible.", "The game pauses when you leave it, or when you haven't touched it for three minutes. You can turn that and the other helpers off in the settings.", "Every puzzle has exactly one answer.", `<b>Totals with only one way to make them</b><br>These are the best places to start.<table class="ways1"><tr><th>Cells</th><th>1 to 9</th><th>1 to 6</th></tr>${[2, 3, 4].map((k, i) => `<tr><td>${k}</td><td>${single(9)[i].join('<br>')}</td><td>${single(6)[i].join('<br>')}</td></tr>`).join('')}</table>`],
  levels: { tiny: { name: 'Starter', info: '4 × 4, with a few numbers filled in', little: true }, easy: { name: 'Easy', info: '6 × 6, small groups' }, medium: { name: 'Medium', info: '6 × 6, bigger groups' }, hard: { name: 'Hard', info: '9 × 9, small groups' }, expert: { name: 'Expert', info: '9 × 9, bigger groups' }, daily: ZOG.daily('Daily sums') },
  make,
  start: p => { const s = ZOG.sudoku.start(p.n); (p.given || []).forEach(c => { s.v[c] = p.v[c]; }); return s; },
  won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  status(p, s, G) {
    const { bad, over } = clash(p, s);
    return bad.size && (G.opt('clash') || !s.v.includes(0)) ? twice(p.n, s, c => [p.cages.find(a => a.includes(c)), 'that group']) : over.size ? "That group doesn't add up." 
      : G.at >= 0 && !s.v[G.at] && G.opt('sums') ? ways(p, s, p.cages.findIndex(a => a.includes(G.at)))
      : p.given && s.v.filter(Boolean).length === p.given.length ? 'Each group adds up to its small number. Tap a cell, then a number.' : !s.v.some(Boolean) ? 'It starts empty. Small groups with a very low or very high total are the best place to begin.' : `${s.v.filter(Boolean).length} of ${p.n * p.n} cells filled. Tap a cell, then a number.`;
  },
  print(p, G) { const n = p.n, given = new Set(p.given || []); return ZOG.sheet(G, { ask: `Fill in the numbers 1 to ${n}.`, how: `Every row, every column and every box holds each number from 1 to ${n} once. The numbers inside a dashed line add up to the small number in its corner, and none of them is there twice.`, box: [0, 0, n, n], draw: key => ZOG.sudoku.paper(n, { at: c => key || given.has(c) ? p.v[c] : 0, pens: p.cages, tags: p.sums, dash: true }) }); },
  hint(p, s) {
    const n = p.n, w = s.v.findIndex((d, c) => d && d !== p.v[c]);
    if (w >= 0) return { text: "This number isn't right.", aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } };
    const S = fresh(n), combs = combsOf(p), extra = leftovers(n, combs);
    s.v.forEach((d, c) => { if (d) place(n, S, c, d); });
    let k; do k = step(n, S, combs, extra); while (k === true);
    const comb = p.cages.find(a => a.includes(k.c));
    const text = k.why !== 'only' ? `${k.why === 'this box' ? 'In this box' : 'In ' + k.why}, this is the only cell that can hold ${k.d}.`
      : k.rule45 ? `Every ${k.rule45.split(' ')[0] === 'this' ? 'box' : k.rule45.split(' ')[0]} adds up to ${n * (n + 1) / 2}. Compare that with the group totals around ${k.rule45}, and only ${k.d} fits here.`
        : `Check the ways this group can make ${p.sums[p.cages.indexOf(comb)]}, along with its row, column and box. Only ${k.d} fits here.`;
    const near = [...new Set([...k.why === 'only' ? comb : k.look, k.c])], nudge = { aim: -1, look: near, text: k.why !== 'only' ? `Look at ${k.why}. There's a number that only has one place left to go there.` : k.rule45 ? `Look at this group, and remember that every row, column and box adds up to ${n * (n + 1) / 2}.` : `Look at this group of ${p.sums[p.cages.indexOf(comb)]}. ${comb.length > 1 ? 'One of its cells can only hold one number.' : 'It has only one cell.'}` };
    return { nudge, text, aim: k.c, look: k.why === 'only' ? comb : k.look, label: 'Fill it in', act: s => write(p, s, k.c, k.d) };
  },
  view(G) {
    const { p } = G, n = p.n, { bh, bw } = houses(n), of = []; p.cages.forEach((a, i) => a.forEach(c => { of[c] = i; })); let walls = '';
    for (let i = bw; i < n; i += bw) walls += `M${i} 0v${n}`; for (let i = bh; i < n; i += bh) walls += `M0 ${i}h${n}`;
    return board(G, n, {
      given: new Set(p.given || []), bad: s => clash(p, s).bad, more: c => p.cages[of[c]], put: (s, c, d, rub) => write(p, s, c, d, rub), marks: k => [.24 + k % 3 * .27, .5 + Math.floor(k / 3) * (n === 6 ? .27 : .21), .21],
      back: `<g>${range(n * n).map(c => `<rect x="${c % n}" y="${Math.floor(c / n)}" width="1.01" height="1.01" fill="${TINT[p.tint[of[c]]]}"/>`).join('')}</g>`,
      lines: `<path d="${range(n - 1).map(i => `M${i + 1} 0v${n}M0 ${i + 1}h${n}`).join('')}" stroke="#1d2b26" stroke-opacity=".18" stroke-width=".015"/><path d="${dashes(n, p.cages)}" fill="none" stroke="#2f7257" stroke-width=".026" stroke-dasharray=".09 .06"/><path d="${walls}" stroke="#1d2b26" stroke-width=".07"/><rect width="${n}" height="${n}" rx=".08" fill="none" stroke="#1d2b26" stroke-width=".1"/>`,
      top: s => { const { over } = clash(p, s); const z = n === 9 ? .29 : .24; return p.cages.map((a, i) => `<rect x="${a[0] % n + .055}" y="${Math.floor(a[0] / n) + .055}" width="${.065 + String(p.sums[i]).length * z * .58}" height="${z * .88}" fill="${TINT[p.tint[i]]}"/><text x="${a[0] % n + .07}" y="${Math.floor(a[0] / n) + .03 + z * .83}" font-size="${n === 9 ? .29 : .24}" font-weight="700" fill="${over.has(i) ? '#c4160a' : '#14563f'}">${p.sums[i]}</text>`).join(''); }
    });
  }
});
function write(p, s, c, d, rub) { put(p.n, s, c, d, p.cages.find(a => a.includes(c)), rub); }
}
