/* Marshwalk: join every hut into one village with straight boardwalks. */
{
const { int, pick, range } = ZOG;
const LV = {
  tiny:   { w: 5, h: 5, k: 6, tier: [1, 1], single: true }, // no double walks yet
  easy:   { w: 6, h: 7, k: 11, tier: [1, 1] },
  medium: { w: 7, h: 9, k: 17, tier: [2, 2] },
  hard:   { w: 8, h: 10, k: 23, tier: [3, 3], full: true },
  expert: { w: 9, h: 12, k: 33, tier: [3, 3], full: true },
  master: { w: 9, h: 13, k: 38, tier: [3, 3], full: true, deep: 3 } // deep = how many times you have to try something in your head and follow it through
};
const memo = new WeakMap();
/** Every pair of huts that can see each other, plus which pairs cross. */
function layout(p) {
  if (memo.has(p)) return memo.get(p);
  const at = new Map(p.huts.map((h, i) => [h[1] * p.w + h[0], i])), E = [], of = p.huts.map(() => []);
  p.huts.forEach(([x, y], i) => {
    for (const [dx, dy] of [[1, 0], [0, 1]]) for (let a = x + dx, b = y + dy; a < p.w && b < p.h; a += dx, b += dy) {
      const j = at.get(b * p.w + a);
      if (j !== undefined) { of[i].push(E.length); of[j].push(E.length); E.push({ i, j, x0: x, y0: y, x1: a, y1: b, v: dx === 0 }); break; }
    }
  });
  const cross = E.map(e => range(E.length).filter(k => {
    const f = E[k]; if (e.v === f.v) return false;
    const v = e.v ? e : f, h = e.v ? f : e;
    return h.x0 < v.x0 && v.x0 < h.x1 && v.y0 < h.y0 && h.y0 < v.y1;
  }));
  const L = { E, of, cross }; memo.set(p, L); return L;
}
/** Hut groups joined through edges that pass `ok`. */
function groups(p, L, ok) {
  const g = p.huts.map(() => -1), list = [];
  p.huts.forEach((_, s) => {
    if (g[s] >= 0) return;
    const q = [s]; g[s] = list.length;
    for (const i of q) for (const k of L.of[i]) if (ok(k)) { const j = L.E[k].i === i ? L.E[k].j : L.E[k].i; if (g[j] < 0) { g[j] = list.length; q.push(j); } }
    list.push(q);
  });
  return list;
}

/* ---------- Logic: each pair has a least (lo) and most (hi) number of boardwalks ---------- */
function broken(p, L, lo, hi) {
  if (lo.some((v, k) => v > hi[k])) return true;
  for (let i = 0; i < p.huts.length; i++) {
    let a = 0, b = 0; for (const k of L.of[i]) { a += lo[k]; b += hi[k]; }
    if (a > p.huts[i][2] || b < p.huts[i][2]) return true;
  }
  return groups(p, L, k => hi[k] > 0).length > 1 || sealed(p, L, lo);
}
/** A finished group with huts left outside it. */
function sealed(p, L, lo) {
  const list = groups(p, L, k => lo[k] > 0);
  return list.length > 1 && list.some(q => q.every(i => L.of[i].reduce((t, k) => t + lo[k], 0) === p.huts[i][2]));
}
function basic(p, L, lo, hi) {
  for (let k = 0; k < L.E.length; k++) if (lo[k]) for (const c of L.cross[k]) if (hi[c]) { hi[c] = 0; return { k: c }; }
  for (let i = 0; i < p.huts.length; i++) {
    const n = p.huts[i][2]; let a = 0, b = 0;
    for (const k of L.of[i]) { a += lo[k]; b += hi[k]; }
    for (const k of L.of[i]) {
      const need = n - (b - hi[k]), most = n - (a - lo[k]);
      if (lo[k] < need) { lo[k] = need; return { k, hut: i, rest: b - hi[k], up: true }; }
      if (hi[k] > most) { hi[k] = most; return { k, hut: i }; }
    }
  }
  return null;
}
function step(p, L, lo, hi, max) {
  const b = basic(p, L, lo, hi);
  if (b) return Object.assign(b, { tier: 1 });
  for (let tier = 2; tier <= max; tier++) for (let k = 0; k < L.E.length; k++) if (lo[k] < hi[k]) for (const top of [true, false]) {
    const a = lo.slice(), c = hi.slice(), v = top ? hi[k] : lo[k]; a[k] = c[k] = v;
    let bad = tier === 2 ? sealed(p, L, a) || groups(p, L, q => c[q] > 0).length > 1 : false;
    if (tier === 3) { while (!broken(p, L, a, c) && basic(p, L, a, c)); bad = broken(p, L, a, c); }
    if (bad) { if (top) hi[k]--; else lo[k]++; return { k, tier, up: !top }; }
  }
  return null;
}
function grade(p, max) {
  const L = layout(p), lo = L.E.map(() => 0), hi = L.E.map(() => 2); let t = 1, deep = 0, s;
  while ((s = step(p, L, lo, hi, max))) { t = Math.max(t, s.tier); if (s.tier === 3) deep++; }
  return lo.every((v, k) => v === hi[k]) ? { t, deep, sol: lo } : null;
}

const touches = (w, h, huts) => { const X = huts.map(q => q[0]), Y = huts.map(q => q[1]); return !Math.min(...X) && !Math.min(...Y) && Math.max(...X) === w - 1 && Math.max(...Y) === h - 1; };
/** The levels with many huts: every new hut goes on one of all the spots that would do, because guessing hardly ever fits them all in. Then a few ways to join them are tried. */
function crowded(r, { w, h, k, tier, deep = 0 }) {
  const grid = Array(w * h).fill(0), huts = [], links = [], D = [[1, 0], [-1, 0], [0, 1], [0, -1]], at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -2 : grid[y * w + x], add = (x, y) => { huts.push([x, y]); grid[y * w + x] = huts.length; };
  add(int(r, w), int(r, h));
  while (huts.length < k) {
    const spots = []; huts.forEach(([x, y], i) => { for (const [dx, dy] of D) for (let n = 1; n < 6 && !at(x + dx * n, y + dy * n); n++) if (n > 1 && !D.some(([a, b]) => at(x + dx * n + a, y + dy * n + b) > 0)) spots.push([i, dx, dy, n]); });
    if (!spots.length) return null; const [i, dx, dy, n] = pick(r, spots), [x, y] = huts[i]; for (let q = 1; q < n; q++) grid[(y + dy * q) * w + x + dx * q] = -1; add(x + dx * n, y + dy * n); links.push([huts[i], huts[huts.length - 1]]);
  }
  if (!touches(w, h, huts)) return null; huts.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (let t = 0; t < 12; t++) {
    const p = { w, h, huts: huts.map(([x, y]) => [x, y, 0]) }, { E, cross } = layout(p), more = () => r() < .42 ? 2 : 1, b = E.map(e => links.some(l => l.includes(huts[e.i]) && l.includes(huts[e.j])) ? more() : 0);
    for (const e of ZOG.shuffle(r, range(E.length))) if (!b[e] && r() < .3 && !cross[e].some(c => b[c])) b[e] = more();
    E.forEach((e, q) => { p.huts[e.i][2] += b[q]; p.huts[e.j][2] += b[q]; }); const g = grade(p, tier[1]); if (g && g.t >= tier[0] && g.deep >= deep) return { w, h, huts: p.huts, sol: g.sol, tier: g.t };
  }
  return null;
}
function make(r, level, breathe, num) {
  if (level === 'daily') level = ZOG.dayLevel(num); if (LV[level].full) return crowded(r, LV[level]);
  const { w, h, tier, single } = LV[level], k = LV[level].k - (single ? int(r, 2) : 0), grid = Array(w * h).fill(0), huts = [], D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const add = (x, y) => { huts.push([x, y, 0]); grid[y * w + x] = huts.length; };
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  add(int(r, w), int(r, h));
  for (let t = 0; t < 400 && huts.length < k; t++) {
    const i = int(r, huts.length), [x, y] = huts[i], [dx, dy] = pick(r, D), far = 2 + int(r, 4);
    let a = x, b = y, len = 0;
    while (len < far && inside(a + dx, b + dy) && !grid[(b + dy) * w + a + dx]) { a += dx; b += dy; len++; }
    const nx = a + dx, ny = b + dy, hit = inside(nx, ny) ? grid[ny * w + nx] : 0, n = r() < .42 && !single ? 2 : 1;
    if (len >= 1 && len < far && hit > 0 && r() < .5) { // reach an existing hut: adds a loop
      for (let q = 1; q <= len; q++) grid[(y + dy * q) * w + x + dx * q] = -1;
      huts[i][2] += n; huts[hit - 1][2] += n; continue;
    }
    if (len < 2 || D.some(([p, q]) => inside(a + p, b + q) && grid[(b + q) * w + a + p] > 0)) continue;
    for (let q = 1; q < len; q++) grid[(y + dy * q) * w + x + dx * q] = -1;
    add(a, b); huts[i][2] += n; huts[huts.length - 1][2] += n;
  }
  if (huts.length < k) return null;
  if (!touches(w, h, huts)) return null;
  huts.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const p = { w, h, huts }, g = grade(p, tier[1]);
  return g && g.t >= tier[0] ? { w, h, huts, sol: g.sol, tier: g.t } : null;
}

const count = (L, s, i) => L.of[i].reduce((t, k) => t + s.b[k], 0);
const hut = (x, y, n, fill, ink) => `<g transform="translate(${x} ${y})"><ellipse cy=".2" rx=".45" ry=".27" fill="#0b4644"/><ellipse cy=".15" rx=".45" ry=".27" fill="#74b34e"/><path d="M-.27-.12h.54V.28H-.27z" fill="${fill}"/><path d="M-.37-.1L0-.42l.37.32z" fill="#7a3a22"/>${n === '' ? '' : `<text y=".25" text-anchor="middle" font-size=".4" font-weight="800" fill="${ink}">${n}</text>`}</g>`;
const walk = (x0, y0, x1, y1) => { // one lane of planks
  const v = x0 === x1, len = v ? y1 - y0 : x1 - x0;
  return `<g transform="translate(${x0} ${y0})${v ? ' rotate(90)' : ''}"><path d="M0 .03h${len}" stroke="#0b4644" stroke-width=".17"/><path d="M0 0h${len}" stroke="#8a5529" stroke-width=".17"/><path d="M0 0h${len}" stroke="#d99a55" stroke-width=".14" stroke-dasharray=".1 .035"/></g>`;
};

ZOG.add({
  id: 'marshwalk', name: 'Marshwalk', kind: 'Village boardwalks',
  keys: 'Arrow keys pick a square, and Enter or Space on the gap between two huts adds a boardwalk there. Where two could cross, Enter builds the one across, and Shift and Enter the one up and down.',
  goal: 'Join every hut into one village. Each hut shows how many boardwalks reach it. Walks run straight, never cross, and at most two join the same pair.',
  theme: { bg: '#0f5f5c', rise: '#166d68', line: '#31908a', text: '#effbf0', dim: '#cdeae0', hot: '#ffcf5a', ink: '#0c3b3a' },
  art: `<rect width="120" height="90" fill="#157a74"/><path d="M8 22q5-4 10 0t10 0M70 52q5-4 10 0t10 0M40 82q5-4 10 0t10 0M94 14q5-4 10 0t10 0" fill="none" stroke="#4fb5a8" stroke-width="2" stroke-linecap="round"/><g transform="scale(26)">${walk(.9, 1.2, .9, 2.8)}${walk(.9, 1.05, 3.6, 1.05)}${walk(.9, 1.3, 3.6, 1.3)}${walk(3.6, 1.2, 3.6, 2.8)}</g><g transform="scale(30)">${hut(.78, 1, 3, '#fff3d6', '#0c3b3a')}${hut(3.12, 1, 3, '#ffcf5a', '#0c3b3a')}${hut(.78, 2.45, 1, '#ffcf5a', '#0c3b3a')}${hut(3.12, 2.45, 2, '#fff3d6', '#0c3b3a')}</g><path d="M58 90V64M63 90V58M68 90V67" stroke="#a5cf5f" stroke-width="2"/><path d="M58 66v-9M63 60V50M68 69v-8" stroke="#6b3a1e" stroke-width="4" stroke-linecap="round"/>`,
  rules: ["Join the huts with boardwalks so you can walk between any two of them.", "The number on a hut is how many boardwalks touch it.", "Boardwalks run straight across or straight up and down, and never cross.", "Two huts can share one or two boardwalks, but not more.", "Drag from one hut toward another to build. Do it again for a second boardwalk, and once more to clear them."],
  options: [{ key: 'left', label: 'Dots for the walks still missing', def: false }],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, v.single ? { name: 'Starter', info: '5 or 6 huts, and never two walks side by side', little: true } : { name: k[0].toUpperCase() + k.slice(1), info: `${v.k} huts${v.deep ? ', and plenty of what-ifs' : ''}` }]).concat([['daily', ZOG.daily('Daily marsh')]])),
  make,
  start: p => ({ b: layout(p).E.map(() => 0) }),
  won(p, s) { const L = layout(p); return p.huts.every((h, i) => count(L, s, i) === h[2]) && groups(p, L, k => s.b[k] > 0).length === 1; },
  status(p, s) {
    const L = layout(p), n = p.huts.filter((h, i) => count(L, s, i) === h[2]).length;
    if (p.huts.some((h, i) => count(L, s, i) > h[2])) return 'A hut has too many boardwalks.';
    if (n === p.huts.length) return "The numbers match, but the village isn't all joined up.";
    return n || s.b.some(Boolean) ? `${n} of ${p.huts.length} huts finished` : 'Swipe from a hut toward another to build. Repeat for a second walk, and again to clear it.';
  },
  hint(p, s) {
    const L = layout(p), w = s.b.findIndex((v, k) => v > p.sol[k]);
    if (w >= 0) return { text: p.sol[w] ? "There's one boardwalk too many here." : "There's no boardwalk here.", k: w, label: 'Take it down', act: s => { s.b[w] = p.sol[w]; } };
    const lo = s.b.slice(), hi = L.E.map(() => 2);
    for (;;) {
      const t = step(p, L, lo, hi, 3), k = t.k;
      if (lo[k] <= s.b[k]) continue;
      const n = lo[k], many = n === 1 ? 'at least one boardwalk' : 'two boardwalks';
      const text = t.hut !== undefined ? (t.rest ? `This hut needs ${p.huts[t.hut][2]}, and its other directions can take ${t.rest} at most. So it needs ${many} this way.` : `This is the only way left for this hut, so it needs ${many} here.`)
        : t.tier === 2 ? `Without ${s.b[k] ? 'a second boardwalk' : 'a boardwalk'} here, some huts would be cut off from the rest.` : `Imagine leaving this ${s.b[k] ? 'at one' : 'empty'} and follow it through: a hut ends up stuck. So it needs ${many}.`;
      const nudge = t.hut !== undefined ? { k: -1, hut: t.hut, text: 'Look at this hut. Count how many boardwalks its other directions can still take.' } : t.tier === 2 ? { k: -1, text: 'You have to be able to walk from any hut to any other. Which huts could still end up cut off?' } : undefined;
      return { nudge, text, k, hut: t.hut, label: 'Build it', act: s => { s.b[k] = n; } };
    }
  },
  view(G) {
    const { p, el } = G, L = layout(p), pad = .1, w = p.w + pad * 2, h = p.h + pad * 2;
    let deco = '';
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if ((x * 7 + y * 13 + p.num * 5) % 11 === 0) deco += `M${x + .25} ${y + .55}q.12-.1.25 0t.25 0`;
    el.innerHTML = `<svg viewBox="${-pad} ${-pad} ${w} ${h}"><rect x="${-pad}" y="${-pad}" width="${w}" height="${h}" rx=".25" fill="#157a74"/><path d="${deco}" fill="none" stroke="#3c9f95" stroke-width=".05" stroke-linecap="round"/><g></g></svg>`;
    const g = el.querySelector('g');
    let old = null;
    const cycle = k => { if (L.cross[k].some(c => G.s.b[c])) return; G.commit(s => { s.b[k] = (s.b[k] + 1) % 3; }); };
    const near = (x, y) => p.huts.findIndex(q => Math.hypot(q[0] + .5 - x, q[1] + .5 - y) < .62);
    return {
      w, h, cursor: () => ({ cols: p.w, rows: p.h, x: pad, y: pad }),
      draw() {
        const s = G.s, H = G.hint; let o = '';
        if (H && H.k < 0 && H.hut !== undefined) { const [x, y] = p.huts[H.hut]; o += `<circle cx="${x + .5}" cy="${y + .5}" r=".62" fill="#ffcf5a" opacity=".55"/>`; } else if (H && H.k >= 0) { const e = L.E[H.k]; o += `<path d="M${e.x0 + .5} ${e.y0 + .5}L${e.x1 + .5} ${e.y1 + .5}" stroke="#ffcf5a" stroke-width=".62" stroke-linecap="round" opacity=".55"/>`; }
        L.E.forEach((e, k) => {
          const n = s.b[k]; if (!n) return;
          const at = n === 2 ? [-.13, .13] : [0];
          o += `<g${old && old[k] !== n ? ' class="pop"' : ''}>${at.map(d => e.v ? walk(e.x0 + .5 + d, e.y0 + .5, e.x0 + .5 + d, e.y1 + .5) : walk(e.x0 + .5, e.y0 + .55 + d, e.x1 + .5, e.y0 + .55 + d)).join('')}</g>`;
        });
        p.huts.forEach((q, i) => { const c = count(L, s, i); o += hut(q[0] + .5, q[1] + .5, q[2], c === q[2] ? '#ffcf5a' : c > q[2] ? '#c62a1c' : '#fff3d6', c > q[2] ? '#fff' : '#0c3b3a'); const more = q[2] - c; if (more > 0 && G.opt('left')) o += ZOG.range(more).map(d => `<circle cx="${(q[0] + .5 + (d - (more - 1) / 2) * Math.min(.13, .78 / more)).toFixed(3)}" cy="${q[1] + .885}" r="${more > 6 ? .042 : .052}" fill="#fff" stroke="#0b4644" stroke-width=".03"/>`).join(''); });
        old = s.b.slice(); g.innerHTML = o;
      },
      drag(x, y, x0, y0, first) {
        if (!first) return true;
        const i = near(x0 - pad, y0 - pad); if (i < 0) return false;
        const dx = x - x0, dy = y - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < .3) return false;
        const v = Math.abs(dy) > Math.abs(dx), k = L.of[i].find(k => { const e = L.E[k]; return e.v === v && ((v ? dy : dx) > 0 ? e.i === i : e.j === i); });
        if (k !== undefined) cycle(k);
        return true;
      },
      alt(x, y) { this.tap(x, y, true); },
      tap(x, y, up) { // tap between two huts. up = rather the one that goes up and down, from the keyboard
        const keys = !document.getElementById('kcur').hidden;
        x -= pad + .5; y -= pad + .5; let best = -1, bd = .45;
        L.E.forEach((e, k) => {
          const d = e.v ? (y > e.y0 + .4 && y < e.y1 - .4 ? Math.abs(x - e.x0) : 9) : x > e.x0 + .4 && x < e.x1 - .4 ? Math.abs(y - e.y0) : 9;
          const score = d - (G.s.b[k] ? .3 : 0) - (keys && e.v === !!up ? .2 : 0); if (d < .45 && score < bd) { bd = score; best = k; }
        });
        if (best >= 0) cycle(best);
      }
    };
  }
});
}
