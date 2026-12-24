/* Honeysum: sudoku where each comb's cells add up to its honey total. */
{
const { int, pick, shuffle, range, bits } = ZOG;
const LV = {
  easy:   { n: 6, bh: 2, bw: 3, max: 2, deep: false, free: [4, 9] },
  medium: { n: 6, bh: 2, bw: 3, max: 4, deep: true, free: [0, 1] },
  hard:   { n: 9, bh: 3, bw: 3, max: 3, deep: false, free: [0, 12] },
  expert: { n: 9, bh: 3, bw: 3, max: 4, deep: true, free: [0, 4] }
};
const houseMemo = {};
function houses(n) {
  if (houseMemo[n]) return houseMemo[n];
  const bh = n === 6 ? 2 : 3, bw = 3, h = [];
  for (let i = 0; i < n; i++) h.push({ name: 'row ' + (i + 1), c: range(n).map(x => i * n + x) });
  for (let i = 0; i < n; i++) h.push({ name: 'column ' + (i + 1), c: range(n).map(y => y * n + i) });
  for (let i = 0; i < n; i++) {
    const per = n / bw, by = Math.floor(i / per) * bh, bx = (i % per) * bw;
    h.push({ name: 'this box', c: range(n).map(k => (by + Math.floor(k / bw)) * n + bx + k % bw) });
  }
  const peers = range(n * n).map(c => { const s = new Set(h.filter(u => u.c.includes(c)).flatMap(u => u.c)); s.delete(c); return [...s]; });
  return houseMemo[n] = { h, peers, bh, bw };
}
const next = (n, c) => { const o = []; if (c >= n) o.push(c - n); if (c < n * n - n) o.push(c + n); if (c % n) o.push(c - 1); if (c % n < n - 1) o.push(c + 1); return o; };

function randomGrid(r, n) {
  const { peers } = houses(n), v = Array(n * n).fill(0), all = (1 << n) - 1;
  const cand = c => { let m = all; for (const d of peers[c]) if (v[d]) m &= ~(1 << (v[d] - 1)); return m; };
  (function go() {
    let best = -1, bm = 0, bk = 99;
    for (let c = 0; c < n * n; c++) if (!v[c]) { const m = cand(c), k = bits(m); if (k < bk) { best = c; bm = m; bk = k; } }
    if (best < 0) return true;
    for (const d of shuffle(r, range(n))) if ((bm >> d) & 1) { v[best] = d + 1; if (go()) return true; }
    v[best] = 0; return false;
  })();
  return v;
}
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
  // Fold leftover single cells into a neighbouring comb where that is allowed.
  cages.forEach((a, i) => {
    if (a.length !== 1) return;
    const j = shuffle(r, next(n, a[0])).map(d => of[d]).find(k => k !== i && cages[k].length <= Math.min(max, 3) && !cages[k].some(e => v[e] === v[a[0]]));
    if (j !== undefined) { of[a[0]] = j; cages[j].push(a[0]); cages[i] = []; }
  });
  return cages.filter(a => a.length);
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
function place(n, S, c, d) { S.m[c] = 1 << (d - 1); S.done[c] = 1; for (const e of houses(n).peers[c]) S.m[e] &= ~S.m[c]; }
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
    const s = fits(k, m); let hit = false;
    k.c.forEach((c, i) => { if (m[c] & ~s[i]) { m[c] &= s[i]; hit = true; if (k.house && k.c.length < 3) (S.rule45 = S.rule45 || {})[c] = k.house; } });
    if (hit) return true;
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
const fresh = n => ({ m: Array(n * n).fill((1 << n) - 1), done: Array(n * n).fill(0) });
const combsOf = p => p.cages.map((c, i) => ({ c, sum: p.sums[i] }));

function make(r, level) {
  const L = LV[level], n = L.n, v = randomGrid(r, n);
  const cages = makeCages(r, n, v, L.max), S = fresh(n);
  let combs, extra;
  const rebuild = () => { combs = cages.filter(a => a.length).map(c => ({ c, sum: sumOf(v, c) })); extra = L.deep ? leftovers(n, combs) : null; };
  rebuild();
  let free = cages.filter(a => a.length === 1).length;
  while (S.done.some(x => !x)) {
    if (free > L.free[1]) return null;
    if (step(n, S, combs, extra)) continue;
    // Stuck: hand out one digit as a gift, then carry on.
    const o = range(n * n).filter(c => {
      if (S.done[c]) return false;
      const a = cages.find(k => k.includes(c)).filter(d => d !== c);
      const seen = [a[0]]; for (const d of seen) for (const e of next(n, d)) if (a.includes(e) && !seen.includes(e)) seen.push(e);
      return seen.length === a.length;
    });
    if (!o.length) return null;
    const c = pick(r, o), i = cages.findIndex(k => k.includes(c));
    cages[i] = cages[i].filter(d => d !== c); cages.push([c]); free++;
    rebuild(); place(n, S, c, v[c]);
  }
  free = cages.filter(k => k.length === 1).length;
  if (free < L.free[0] || free > L.free[1]) return null;
  const list = cages.filter(a => a.length).map(a => a.sort((x, y) => x - y)).sort((a, b) => a[0] - b[0]);
  // Shade neighbouring combs differently.
  const tint = [], of = Array(n * n);
  list.forEach((a, i) => a.forEach(c => { of[c] = i; }));
  list.forEach((a, i) => { const near = new Set(a.flatMap(c => next(n, c)).map(c => tint[of[c]])); tint[i] = [0, 1, 2, 3, 4].find(t => !near.has(t)); });
  return { n, v, cages: list, sums: list.map(a => sumOf(v, a)), tint, deep: L.deep };
}

function clash(p, s) {
  const bad = new Set(), over = new Set(), { peers } = houses(p.n);
  s.v.forEach((d, c) => { if (d && peers[c].some(e => s.v[e] === d)) bad.add(c); });
  p.cages.forEach((a, i) => {
    a.forEach(c => { if (s.v[c] && a.some(e => e !== c && s.v[e] === s.v[c])) bad.add(c); });
    const t = sumOf(s.v, a);
    if (t > p.sums[i] || (a.every(c => s.v[c]) && t !== p.sums[i])) over.add(i);
  });
  return { bad, over };
}
const TINT = ['#fff3c9', '#ffd35c', '#ffe392', '#f7b733', '#ffeeb0'];
const hex = (x, y, r, f) => `<path d="M${x} ${y - r}l${r * .866} ${r / 2}v${r}l${-r * .866} ${r / 2}l${-r * .866} ${-r / 2}v${-r}z" fill="${f}"/>`;

ZOG.add({
  id: 'honeysum', name: 'Honeysum', kind: 'Number combs',
  goal: 'Fill each row, column and box with different numbers. Every comb adds up to its honey total, with no repeats inside.',
  theme: { bg: '#f9c63d', rise: '#ffdc7d', line: '#c98f12', text: '#33200a', dim: '#694710', hot: '#7a3b06', ink: '#fff3c9' },
  art: `<rect width="120" height="90" fill="#f9c63d"/>${[[21, 16, 0], [51, 16, 1], [81, 16, 3], [111, 16, 0], [6, 45, 3], [36, 45, 0], [66, 45, 2], [96, 45, 1], [21, 74, 1], [51, 74, 3], [81, 74, 0], [111, 74, 2]].map(([x, y, t]) => hex(x, y, 16, ['#fff3c9', '#e59a13', '#ffe392', '#c97a0a'][t])).join('')}<g font-family="Roboto,system-ui,sans-serif" font-weight="800" font-size="16" text-anchor="middle" fill="#33200a"><text x="36" y="51">4</text><text x="66" y="51">9</text><text x="81" y="80">2</text><text x="21" y="22">7</text></g><g transform="translate(92 38) rotate(-14)"><ellipse cx="-3" cy="-7" rx="5" ry="8" fill="#fff" opacity=".85" transform="rotate(-24)"/><ellipse cx="5" cy="-7" rx="5" ry="8" fill="#fff" opacity=".85" transform="rotate(20)"/><ellipse rx="12" ry="8" fill="#ffd21f"/><path d="M-4-7.5v15M2-8v16M8-6v12" stroke="#33200a" stroke-width="3.5"/><circle cx="-8" cy="-2" r="1.6" fill="#33200a"/></g>`,
  levels: { easy: { name: 'Easy', info: '6 × 6, some numbers given' }, medium: { name: 'Medium', info: '6 × 6, bigger combs' }, hard: { name: 'Hard', info: '9 × 9' }, expert: { name: 'Expert', info: '9 × 9, bigger combs' } },
  make,
  start(p) { const v = Array(p.n * p.n).fill(0); p.cages.forEach(a => { if (a.length === 1) v[a[0]] = p.v[a[0]]; }); return { v, m: Array(p.n * p.n).fill(0) }; },
  won: (p, s) => s.v.every((d, c) => d === p.v[c]),
  status(p, s) {
    const { bad, over } = clash(p, s);
    return bad.size ? 'Those numbers repeat.' : over.size ? "That comb doesn't add up." : `${s.v.filter(Boolean).length} of ${p.n * p.n} cells filled. Tap a cell, then a number.`;
  },
  hint(p, s) {
    const n = p.n, w = s.v.findIndex((d, c) => d && d !== p.v[c]);
    if (w >= 0) return { text: "This number isn't right.", aim: w, look: [], label: 'Erase it', act: s => { s.v[w] = 0; } };
    const S = fresh(n), combs = combsOf(p), extra = leftovers(n, combs);
    s.v.forEach((d, c) => { if (d) place(n, S, c, d); });
    let k; do k = step(n, S, combs, extra); while (k === true);
    const comb = p.cages.find(a => a.includes(k.c));
    const text = k.why !== 'only' ? `${k.why === 'this box' ? 'In this box' : 'In ' + k.why}, this is the only cell that can hold ${k.d}.`
      : k.rule45 ? `Every ${k.rule45.split(' ')[0] === 'this' ? 'box' : k.rule45.split(' ')[0]} adds up to ${n * (n + 1) / 2}. Compare that with the comb totals around ${k.rule45}, and only ${k.d} fits here.`
        : `Check the ways this comb can make ${p.sums[p.cages.indexOf(comb)]}, along with its row, column and box. Only ${k.d} fits here.`;
    return { text, aim: k.c, look: k.why === 'only' ? comb : k.look, label: 'Fill it in', act: s => put(p, s, k.c, k.d) };
  },
  view(G) {
    const { p, el, pad } = G, n = p.n, { bh, bw } = houses(n), of = Array(n * n), given = new Set(p.cages.filter(a => a.length === 1).map(a => a[0]));
    p.cages.forEach((a, i) => a.forEach(c => { of[c] = i; }));
    let sel = -1, notes = false, edge = '', walls = '';
    for (let c = 0; c < n * n; c++) {
      const x = c % n, y = Math.floor(c / n);
      if (x && of[c] !== of[c - 1]) edge += `M${x} ${y}v1`;
      if (y && of[c] !== of[c - n]) edge += `M${x} ${y}h1`;
    }
    for (let i = bw; i < n; i += bw) walls += `M${i} 0v${n}`;
    for (let i = bh; i < n; i += bh) walls += `M0 ${i}h${n}`;
    el.innerHTML = `<svg viewBox="0 0 ${n} ${n}"><g>${range(n * n).map(c => `<rect x="${c % n}" y="${Math.floor(c / n)}" width="1.01" height="1.01" fill="${TINT[p.tint[of[c]]]}"/>`).join('')}</g><g class="sel"></g>
      <path d="${range(n - 1).map(i => `M${i + 1} 0v${n}M0 ${i + 1}h${n}`).join('')}" stroke="#33200a" stroke-opacity=".18" stroke-width=".015"/>
      <path d="${edge}" stroke="#b06a06" stroke-width=".045" stroke-linecap="round"/><path d="${walls}" stroke="#33200a" stroke-width=".07"/><rect width="${n}" height="${n}" rx=".08" fill="none" stroke="#33200a" stroke-width=".1"/><g class="top"></g></svg>`;
    const under = el.querySelector('.sel'), top = el.querySelector('.top');
    pad.style.gridTemplateColumns = 'repeat(6,1fr)';
    pad.innerHTML = range(n).map(i => `<button class="key" data-d="${i + 1}">${i + 1}</button>`).join('') + `<button class="key" data-d="0" style="grid-column:span ${n === 6 ? 3 : 1}" aria-label="Erase">${n === 6 ? 'Erase' : '⌫'}</button><button class="key" data-d="n" style="grid-column:span ${n === 6 ? 3 : 2}">Notes</button>`;
    const press = d => {
      if (d === 'n') { notes = !notes; G.draw(); return; }
      if (sel < 0 || given.has(sel)) return;
      G.commit(s => {
        if (!d) { if (s.v[sel]) s.v[sel] = 0; else s.m[sel] = 0; } else if (notes) { if (!s.v[sel]) s.m[sel] ^= 1 << (d - 1); } else if (s.v[sel] === d) s.v[sel] = 0; else put(p, s, sel, d);
      });
    };
    pad.onclick = e => { const b = e.target.closest('button'); if (b && !G.won) press(b.dataset.d === 'n' ? 'n' : +b.dataset.d); };
    return {
      w: n, h: n,
      draw() {
        const s = G.s, h = G.hint, { bad, over } = clash(p, s), box = (c, f, o) => `<rect x="${c % n}" y="${Math.floor(c / n)}" width="1" height="1" fill="${f}" opacity="${o}"/>`;
        let u = '', t = '';
        if (h) u += h.look.map(c => box(c, '#fff', .75)).join('') + box(h.aim, '#7a3b06', .5);
        else if (sel >= 0 && !G.won) u += s.v.map((d, c) => d && d === s.v[sel] && c !== sel ? box(c, '#7a3b06', .22) : '').join('') + box(sel, '#7a3b06', .45);
        p.cages.forEach((a, i) => { if (a.length > 1) t += `<text x="${a[0] % n + .08}" y="${Math.floor(a[0] / n) + .27}" font-size="${n === 9 ? .29 : .24}" font-weight="700" fill="${over.has(i) ? '#c4160a' : '#7a3b06'}">${p.sums[i]}</text>`; });
        s.v.forEach((d, c) => {
          const x = c % n, y = Math.floor(c / n);
          if (d) t += `<text x="${x + .53}" y="${y + .8}" font-size=".62" text-anchor="middle" font-weight="${given.has(c) ? 800 : 500}" fill="${bad.has(c) ? '#c4160a' : given.has(c) ? '#33200a' : '#5b2d05'}">${d}</text>`;
          else if (s.m[c]) for (let k = 0; k < n; k++) if ((s.m[c] >> k) & 1) t += `<text x="${x + .24 + k % 3 * .27}" y="${y + .5 + Math.floor(k / 3) * (n === 6 ? .27 : .21)}" font-size=".21" text-anchor="middle" fill="#33200a">${k + 1}</text>`;
        });
        under.innerHTML = u; top.innerHTML = t;
        pad.querySelectorAll('button').forEach(b => {
          const d = b.dataset.d; if (d === 'n') b.classList.toggle('on', notes); else if (+d) b.disabled = !notes && s.v.filter(v => v === +d).length >= n;
        });
      },
      tap(x, y) { const c = Math.floor(y) * n + Math.floor(x); if (x >= 0 && y >= 0 && x < n && y < n) { sel = c === sel ? -1 : c; G.hint = null; G.draw(); } },
      key(k) {
        if (/^[0-9]$/.test(k) && +k <= n) press(+k); else if (k === 'Backspace' || k === 'Delete') press(0); else if (k === 'n') press('n');
        else if (/^Arrow/.test(k)) { const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k], c = Math.max(sel, 0); sel = (Math.floor(c / n) + dy + n) % n * n + (c % n + dx + n) % n; G.draw(); } else return false;
        return true;
      }
    };
  }
});
function put(p, s, c, d) {
  s.v[c] = d; s.m[c] = 0;
  const cage = p.cages.find(a => a.includes(c));
  for (const e of houses(p.n).peers[c].concat(cage)) s.m[e] &= ~(1 << (d - 1));
}
}
