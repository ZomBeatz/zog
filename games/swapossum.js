/* Swapossum: trade goods at the night market. Swap two neighbors to line up three, and do each stall's job before you're out of moves. */
{
const { rng, int, pick, shuffle, range, many } = ZOG;
/* What lies on the stall: 0 to 5 are goods, then the helpers you make, then a baby possum. 7 = something new nobody has seen yet. */
const ROW = 10, COL = 11, POP = 12, MOTH = 13, LAMP = 14, BABY = 20, UNSEEN = 7, good = v => v >= 0 && v < 6, helper = v => v >= ROW && v <= LAMP;
/* What stands in the way: 1 and 2 = a jar with a firefly, 3 to 5 = a crate that takes that many minus two hits, 6 = ivy. */
const JAR = v => v === 1 || v === 2, CRATE = v => v > 2 && v < 6, IVY = 6;
/* A position: g = what lies where (-1 = nothing), b = what's in the way, c = cobwebs, f = layers of syrup, r = the dice, n = moves made, want = what's still to do, wait = baby possums that haven't come yet. */
const next = s => { s.r = (Math.imul(s.r, 1103515245) + 12345) >>> 0; return s.r >>> 16; };
const SHAPES = new Map();
/** For every cell of a stall: the one above and the one below it (across gaps), and its neighbors. */
function shape(p) {
  const key = p.w + p.m; let q = SHAPES.get(key); if (q) return q; const { w } = p, n = p.m.length, on = i => p.m[i] === '1', up = Array(n).fill(-1), down = Array(n).fill(-1), near = range(n).map(() => []);
  for (let i = 0; i < n; i++) { if (!on(i)) continue; for (let j = i - w; j >= 0; j -= w) if (on(j)) { up[i] = j; break; } for (let j = i + w; j < n; j += w) if (on(j)) { down[i] = j; break; } const x = i % w; if (x && on(i - 1)) near[i].push(i - 1); if (x < w - 1 && on(i + 1)) near[i].push(i + 1); if (i >= w && on(i - w)) near[i].push(i - w); if (i + w < n && on(i + w)) near[i].push(i + w); }
  const cells = range(n).filter(on); if (SHAPES.size > 60) SHAPES.clear(); SHAPES.set(key, q = { cells, up, down, near, rise: cells.slice().reverse() }); return q;
}
/** Everything that lines up: { cells, make, spot }. Three in a row, or four in a square. at = where the last swap was. */
function groups(p, s, at) {
  const { w } = p, { g } = s, n = g.length, R = []; // [cells, 0 across 1 down 2 square]
  for (let i = 0; i < n; i++) {
    const k = g[i]; if (k < 0 || k > 5) continue; const x = i % w;
    if (!(x && g[i - 1] === k)) { let e = 1; while (x + e < w && g[i + e] === k) e++; if (e > 2) R.push([range(e).map(q => i + q), 0]); }
    if (!(i >= w && g[i - w] === k)) { let e = 1; while (i + e * w < n && g[i + e * w] === k) e++; if (e > 2) R.push([range(e).map(q => i + q * w), 1]); }
    if (x < w - 1 && i + w < n && g[i + 1] === k && g[i + w] === k && g[i + w + 1] === k) R.push([[i, i + 1, i + w, i + w + 1], 2]);
  }
  if (!R.length) return R; const of = new Map(), out = [];
  for (const [cells, way] of R) { let into = null; for (const c of cells) { const o = of.get(c); if (o && o !== into) { if (!into) into = o; else { for (const q of o.cells) { into.cells.add(q); of.set(q, into); } for (const k of [0, 1]) into.long[k] = Math.max(into.long[k], o.long[k]); into.sq = into.sq || o.sq; o.dead = true; } } } if (!into) out.push(into = { cells: new Set(), long: [0, 0], sq: false }); for (const c of cells) { into.cells.add(c); of.set(c, into); } if (way === 2) into.sq = true; else into.long[way] = Math.max(into.long[way], cells.length); }
  return out.filter(o => !o.dead).map(o => {
    const cells = [...o.cells], [a, b] = o.long, make = Math.max(a, b) > 4 ? LAMP : a && b ? POP : a === 4 ? ROW : b === 4 ? COL : o.sq ? MOTH : 0, free = cells.filter(c => !s.c[c]).sort((q, z) => q - z);
    return { cells, make: free.length ? make : 0, spot: free.find(c => at && at.includes(c)) ?? free[free.length >> 1], k: g[cells[0]] };
  });
}
/** Is cell i part of something that lines up? */
function lined(p, g, i) {
  const { w } = p, n = g.length, k = g[i]; if (k < 0 || k > 5) return false; const x = i % w; let e = 1, q = i; while (q % w && g[q - 1] === k) { q--; e++; } q = i; while (q % w < w - 1 && g[q + 1] === k) { q++; e++; } if (e > 2) return true;
  e = 1; q = i; while (q >= w && g[q - w] === k) { q -= w; e++; } q = i; while (q + w < n && g[q + w] === k) { q += w; e++; } if (e > 2) return true;
  const L = x && g[i - 1] === k, Z = x < w - 1 && g[i + 1] === k, U = i >= w && g[i - w] === k, D = i + w < n && g[i + w] === k; return !!(L && U && g[i - w - 1] === k || Z && U && g[i - w + 1] === k || L && D && g[i + w - 1] === k || Z && D && g[i + w + 1] === k);
}
const loose = (s, i) => s.g[i] >= 0 && !s.c[i];
/** May a and b be swapped? Without b: does something happen when a is tapped? */
function can(p, s, a, b) {
  if (!loose(s, a)) return false; if (b === undefined || b < 0) return helper(s.g[a]); if (!loose(s, b) || !shape(p).near[a].includes(b)) return false; const { g } = s; if (helper(g[a]) || helper(g[b])) return true; if (g[a] === g[b]) return false;
  [g[a], g[b]] = [g[b], g[a]]; const ok = lined(p, g, a) || lined(p, g, b); [g[a], g[b]] = [g[b], g[a]]; return ok;
}
/** Every move there is: [a, b] for a swap, [a, -1] for a tap on a helper. */
function moves(p, s) { const L = [], { w } = p; for (const i of shape(p).cells) { if (!loose(s, i)) continue; if (helper(s.g[i])) L.push([i, -1]); for (const j of shape(p).near[i]) if (j > i && can(p, s, i, j)) L.push([i, j]); } return L; }
const need = (s, k) => { for (const q of s.want) if (q[0] === k) return q[1]; return 0; }, less = (s, k) => { for (const q of s.want) if (q[0] === k && q[1] > 0) q[1]--; };
const finished = s => s.want.every(q => q[1] <= 0), snap = s => ({ g: s.g.slice(), b: s.b.slice(), c: s.c.slice(), f: s.f.slice(), want: s.want.map(q => q[1]) });
/** Where a moth flies: to whatever helps the most. */
function target(p, s, not) {
  const { cells, down, near } = shape(p); let best = -1, top = -1; for (const i of cells) {
    if (not.has(i)) continue; const v = s.g[i], b = s.b[i]; let q = 0; if (JAR(b) && need(s, 'jar') > 0) q = 9; else if (s.f[i] && need(s, 'syrup') > 0) q = 7 + s.f[i]; else if (good(v) && need(s, v) > 0) q = 6; else if (CRATE(b)) q = near[i].some(j => JAR(s.b[j]) || s.f[j]) || need(s, 'baby') > 0 ? 6 : 4; else if (b === IVY) q = 5; else if (s.c[i]) q = 4; else if (good(v)) q = 1; else continue;
    if (need(s, 'baby') > 0) { let j = i, d = 0; while (s.g[j] !== BABY && shape(p).up[j] >= 0) { j = shape(p).up[j]; d++; } if (d && s.g[j] === BABY) q += 6; } q += next(s) % 100 / 101; if (q > top) { top = q; best = i; }
  } return best;
}
/** Which goods there are the most of. */
function common(s) { const N = [0, 0, 0, 0, 0, 0]; for (const v of s.g) if (good(v)) N[v]++; return N.indexOf(Math.max(...N)); }
/** Takes away what lines up and everything that goes off, E = helpers to set off: [which, cell, more]. false when nothing happens. */
function burst(p, s, at, E, log, chain) {
  const { cells, near } = shape(p), { w } = p, n = s.g.length, h = n / w, L = groups(p, s, at), Q = E ? E.slice() : []; if (!L.length && !Q.length) return false;
  const seen = new Set(), hurt = new Set(), gone = [], hits = [], webs = [], wet = [], fx = [], made = [];
  const knock = (i, t) => { if (hurt.has(i) || !s.b[i]) return; hurt.add(i); const was = s.b[i]; if (was === IVY) { s.b[i] = 0; s.cut = 1; } else if (was === 1) { s.b[i] = 0; less(s, 'jar'); } else if (was === 3) s.b[i] = 0; else s.b[i]--; hits.push([i, was, t]); };
  const take = (i, t, match) => {
    if (seen.has(i)) return; seen.add(i); if (s.b[i]) return knock(i, t); if (s.c[i]) { s.c[i] = 0; webs.push([i, t]); return; } const v = s.g[i]; if (v === BABY) return; if (s.f[i]) { s.f[i]--; wet.push([i, t]); less(s, 'syrup'); }
    if (v < 0) return; s.g[i] = -1; gone.push([i, v, t]); if (good(v)) less(s, v); if (helper(v)) Q.push([v, i, -1, t + 2]); if (match) for (const j of near[i]) knock(j, t);
  };
  for (const o of L) for (const i of o.cells) take(i, 0, true); for (const o of L) if (o.make) made.push([o.spot, o.make, o.k]);
  for (let guard = 0; Q.length && guard < 400; guard++) {
    const [v, i, more = -1, t = 0] = Q.shift(), x = i % w, y = Math.floor(i / w); if (s.g[i] >= 0) take(i, t); seen.add(i); if (s.f[i] && !gone.some(q => q[0] === i)) { s.f[i]--; wet.push([i, t]); less(s, 'syrup'); }
    const line = (a, b, dx, dy) => { for (let d = 0; d < Math.max(w, h); d++) for (const q of d ? [-d, d] : [0]) { const X = a + dx * q, Y = b + dy * q; if (X >= 0 && Y >= 0 && X < w && Y < h && p.m[Y * w + X] === '1') take(Y * w + X, t + d); } }, area = r => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && p.m[Y * w + X] === '1') take(Y * w + X, t + Math.max(Math.abs(a), Math.abs(b))); } };
    if (v === ROW) { fx.push([ROW, i, t]); line(x, y, 1, 0); } else if (v === COL) { fx.push([COL, i, t]); line(x, y, 0, 1); }
    else if (v === 'cross') { const r = more; for (let q = -r; q <= r; q++) { if (y + q >= 0 && y + q < h) { fx.push([ROW, (y + q) * w + x, t]); line(x, y + q, 1, 0); } if (x + q >= 0 && x + q < w) { fx.push([COL, y * w + x + q, t]); line(x + q, y, 0, 1); } } }
    else if (v === POP) { const r = more > 0 ? more : 1; fx.push([POP, i, t, r]); area(r); }
    else if (v === MOTH) { for (const j of near[i]) take(j, t); const to = target(p, s, seen); if (to >= 0) { fx.push([MOTH, i, t, to, more]); if (more > 0) { if (s.b[to]) knock(to, t + 7); Q.push([more, to, -1, t + 7]); } else take(to, t + 7); } }
    else if (v === LAMP) { const k = more >= 0 ? more : common(s), L2 = cells.filter(j => s.g[j] === k); fx.push([LAMP, i, t, L2]); L2.forEach((j, q) => take(j, t + 2 + q % 5)); }
    else if (v === 'all') { fx.push([POP, i, t, 9]); for (const j of cells) { const d = Math.max(Math.abs(j % w - x), Math.abs(Math.floor(j / w) - y)); seen.delete(j); take(j, t + d); } }
  }
  for (const [i, v] of made) if (s.g[i] < 0 && !s.b[i]) s.g[i] = v; else { const o = L.find(q => q.spot === i), j = o && o.cells.find(c => s.g[c] < 0 && !s.b[c]); if (j !== undefined) { s.g[j] = v; made.find(q => q[0] === i)[0] = j; } }
  if (log) log.push({ k: 'pop', gone, hits, webs, wet, fx, made, chain, sets: L.map(o => o.cells.length), then: snap(s) }); return true;
}
/** Everything falls into the gaps, straight down first and past things that are in the way, and new goods come in from the top. blind = nobody knows yet what they'll be. */
function fall(p, s, log, blind) {
  const { rise, up } = shape(p), { w } = p, moved = new Map(), n = s.g.length; let frame = 0, any = false, out = s.wait > 0 ? s.g.filter(v => v === BABY).length : 0; const runs = [];
  const step = (from, i) => { let m = moved.get(from); if (m) moved.delete(from); else runs.push(m = { v: s.g[from], at: [[0, from]] }); m.at.push([frame, i]); moved.set(i, m); s.g[i] = s.g[from]; s.g[from] = -1; };
  for (; frame < 60; frame++) {
    let on = false; const now = new Set(), dry = i => { const u = up[i]; return u >= 0 && (s.b[u] > 0 || s.c[u] > 0 || s.g[u] < 0 && dry(u)); };
    for (const i of rise) {
      if (s.g[i] >= 0 || s.b[i]) continue; const u = up[i];
      if (u < 0) { let v = blind ? UNSEEN : next(s) % p.k; if (s.wait > 0 && out < p.two && (blind || next(s) % 3 === 0)) { v = BABY; s.wait--; out++; } s.g[i] = v; const m = { v, at: [[0, -1 - i], [frame, i]] }; runs.push(m); moved.set(i, m); now.add(i); on = true; continue; }
      if (loose(s, u) && !s.b[u] && !now.has(u)) { step(u, i); now.add(i); on = true; continue; }
      if (dry(i)) { const x = i % w; for (const d of (frame + x) % 2 ? [-1, 1] : [1, -1]) { const j = i - w + d; if (x + d < 0 || x + d >= w || j < 0 || p.m[j] !== '1' || !loose(s, j) || s.b[j] || now.has(j)) continue; const under = shape(p).down[j]; if (under >= 0 && s.g[under] < 0 && !s.b[under]) continue; step(j, i); now.add(i); on = true; break; } }
    } if (!on) break; any = true;
  }
  if (any && log) log.push({ k: 'fall', runs, frames: frame, then: snap(s) }); return any;
}
/** Baby possums at the very bottom climb down to their parent. */
function home(p, s, log) { const { down, cells } = shape(p), L = cells.filter(i => s.g[i] === BABY && down[i] < 0); if (!L.length) return false; for (const i of L) { s.g[i] = -1; less(s, 'baby'); } if (log) log.push({ k: 'home', L, then: snap(s) }); return true; }
/** When nothing can be swapped anymore, the goods get mixed up. */
function mix(p, s, log) {
  const L = shape(p).cells.filter(i => loose(s, i) && good(s.g[i])), V = L.map(i => s.g[i]); if (L.length < 3) return; for (let t = 0; t < 400; t++) { for (let i = V.length - 1; i > 0; i--) { const j = next(s) % (i + 1); [V[i], V[j]] = [V[j], V[i]]; } if (t > 60) V.forEach((_, i) => { if (next(s) % 4 === 0) V[i] = next(s) % p.k; }); L.forEach((i, q) => { s.g[i] = V[q]; }); if (!groups(p, s).length && moves(p, s).length) break; }
  if (log) log.push({ k: 'mix', then: snap(s) });
}
/** Makes a move. The state changes right away, and log gets everything that happens on the way. */
function play(p, s, a, b, log, blind) {
  s.n++; s.cut = 0; let E = null; const at = b >= 0 ? [b, a] : [a];
  if (b >= 0) {
    const { g } = s; [g[a], g[b]] = [g[b], g[a]]; if (log) log.push({ k: 'swap', a, b, then: snap(s) }); const x = g[b], y = g[a], broom = v => v === ROW || v === COL;
    if (helper(x) && helper(y)) {
      g[a] = -1; g[b] = -1; const [u, v] = x > y ? [x, y] : [y, x];
      if (v === LAMP) E = [['all', b]]; else if (u === LAMP) { const k = common(s); E = [[LAMP, b, 5.5]]; shape(p).cells.forEach((i, q) => { if (g[i] === k && !s.c[i]) { less(s, k); g[i] = broom(v) ? next(s) % 2 ? ROW : COL : v; E.push([g[i], i, -1, 4 + q % 7]); } }); if (log) log.push({ k: 'turn', b, then: snap(s) }); for (const e of E) g[e[1]] = -1; }
      else if (u === MOTH) E = v === MOTH ? [[MOTH, b], [MOTH, a, -1, 1], [MOTH, b, -1, 2]] : [[MOTH, b, v]]; else if (u === POP) E = v === POP ? [[POP, b, 2]] : [['cross', b, 1]]; else E = [['cross', b, 0]];
    } else for (const [i, v, o] of [[b, x, y], [a, y, x]]) if (helper(v)) { g[i] = -1; E = [[v, i, v === LAMP && good(o) ? o : -1]]; }
  } else { E = [[s.g[a], a]]; s.g[a] = -1; }
  if (E && log) log.push({ k: 'off', then: snap(s) }); let chain = 1; burst(p, s, at, E, log, chain); for (let t = 0; t < 60; t++) { let any = fall(p, s, log, blind); if (home(p, s, log)) { any = true; continue; } if (!burst(p, s, null, null, log, ++chain)) break; }
  if (!finished(s)) { if (!s.cut && s.b.includes(IVY)) grow(p, s, log); if (!blind && !moves(p, s).length) mix(p, s, log); } return chain - 1;
}
/** Ivy that nobody cut takes one more spot. */
function grow(p, s, log) { const L = []; for (const i of shape(p).cells) if (s.b[i] === IVY) for (const j of shape(p).near[i]) if (!s.b[j] && !s.c[j] && (good(s.g[j]) || s.g[j] === UNSEEN)) L.push([i, j]); if (!L.length) return; const [i, j] = L[next(s) % L.length]; s.g[j] = -1; s.b[j] = IVY; if (log) log.push({ k: 'grow', i, j, then: snap(s) }); }
const start = p => ({ g: p.g.slice(), b: p.b.slice(), c: p.c.slice(), f: p.f.slice(), r: p.seed, n: 0, cut: 0, want: p.want.map(q => q.slice()), wait: p.wait || 0, best: 0 });
const copy = s => ({ ...s, g: s.g.slice(), b: s.b.slice(), c: s.c.slice(), f: s.f.slice(), want: s.want.map(q => q.slice()) });
/** How good a position is for getting the job done. */
const WORTH = { [ROW]: 1.5, [COL]: 1.5, [POP]: 2.2, [MOTH]: 1.8, [LAMP]: 4 };
function value(p, s) {
  let v = 0; for (const [k, n] of s.want) v -= Math.max(0, n) * (k === 'baby' ? 9 : k === 'jar' ? 3 : k === 'syrup' ? 1.8 : 1); if (finished(s)) return 1e4 - s.n; const { cells, down, near } = shape(p), job = k => need(s, k) > 0, syrup = job('syrup'), jar = job('jar'), baby = job('baby');
  for (const i of cells) { const q = s.g[i], b = s.b[i]; if (helper(q)) v += WORTH[q]; else if (q === BABY) { let d = 0, j = i; while ((j = down[j]) >= 0) { d++; if (s.b[j]) v -= .8 * (CRATE(s.b[j]) ? s.b[j] - 2 : 1); } v -= d * .75; } if (JAR(b)) v -= jar ? b * .8 : .1 * b; else if (CRATE(b)) v -= (b - 2) * (near[i].some(j => syrup && s.f[j] || JAR(s.b[j])) || baby ? .5 : .25) + (syrup && s.f[i] ? .6 : 0); else if (b === IVY) v -= .7; if (s.c[i]) v -= .3; } return v;
}
/** What a careful player who can't see the future would do. wild = how sloppy they are. */
function choose(p, s, r, wild = .5) { let top = -1e9, m = null; for (const q of moves(p, s)) { const z = copy(s); play(p, z, q[0], q[1], null, true); const v = value(p, z) + (wild ? r() * wild : 0); if (v > top) { top = v; m = q; } } return m; }
/** How many moves that player needs, at most most. */
function trial(p, r, most = 60, wild = .5, seed) { const s = start(p); if (seed !== undefined) s.r = seed; while (!finished(s) && s.n < most) { const m = choose(p, s, r, wild); if (!m) return most + 1; play(p, s, m[0], m[1]); } return finished(s) ? s.n : most + 1; }

/* ---------- The stalls ---------- */
/* Each row of a stall: . goods, _ nothing at all, s and S one or two layers of syrup, j and J a jar that takes one or two hits, c d e a crate that takes one to three, w a cobweb, i ivy, b a baby possum.
   On syrup: W a cobweb, y a jar, z a crate that takes one hit, v ivy. Z = a crate that takes two, on two layers. */
const SIGN = { s: ['f', 1], S: ['f', 2], j: ['b', 1], J: ['b', 2], c: ['b', 3], d: ['b', 4], e: ['b', 5], w: ['c', 1], i: ['b', 6], W: ['c', 1, 1], y: ['b', 1, 1], z: ['b', 3, 1], Z: ['b', 4, 2], v: ['b', 6, 1] };
const STREETS = ['Lantern Lane', 'Syrup Street', 'Possum Porch', 'Firefly Field', 'Cobweb Corner', 'Crate Quay', 'Ivy Alley', 'The Big Market'];
/* The eighty stalls of the night market: [kinds of goods, jobs, moves, moves left for three stars, the stall]. In jobs, a letter is a kind of goods (a cherries, b cheese, c pears, d fish, e grapes, f carrots) and the number how many. S = all the syrup, J = all the jars, B = baby possums. */
const TRAIL = [
  // Lantern Lane: collecting
  [4, 'a18', 15, 10, '....... ....... ....... ....... ....... ....... .......'],
  [4, 'b20 c20', 13, 8, '_....._ ....... ....... ....... ....... ....... _....._'],
  [5, 'd15 a15', 19, 9, '________ .._.._.. ........ ........ ........ ........ _......_ __....__'],
  [5, 'c18 e18', 20, 11, '___..___ __....__ _......_ ........ ........ _......_ __....__ ___..___'],
  [5, 'a20 b15', 24, 13, '_.._.._ ....... ....... ....... _....._ __...__ ___.___'],
  [5, 'f28 d28', 24, 14, '........ ........ _......_ __....__ __....__ _......_ ........ ........'],
  [5, 'a15 c15 e15', 18, 11, '........ ........ ........ ...__... ...__... ........ ........ ........'],
  [5, 'b22 d22', 22, 11, '...__... ...__... ...__... ........ ........ ...__... ...__... ...__...'],
  [5, 'a24 e24', 24, 12, '..______ ...._... ........ ........ ........ ........ ..._.... ______..'],
  [5, 'a30 b30 c30 d30', 18, 10, '........ ........ ........ ........ ........ ........ ........ ........'],
  // Syrup Street: wiping up syrup
  [4, 'S', 11, 8, '....... ....... ..SSS.. ..SsS.. ..SSS.. ....... .......'],
  [5, 'S', 18, 10, '........ ........ .SS..SS. .SS..SS. ........ ..SSSS.. ........'],
  [5, 'S a15', 19, 10, '_......_ ........ ssssssss ........ ........ ssssssss _......_'],
  [5, 'S', 19, 10, 'SS....SS S......S ..S..S.. ...SS... ...SS... ..S..S.. S......S SS....SS'],
  [5, 'S', 19, 11, '........ _......_ __....__ __ssss__ __ssss__ _.ssss._ ..ssss..'],
  [5, 'S c24', 21, 11, '........ ........ ..SSSS.. ..S__S.. ..S__S.. ..SSSS.. ........ ........'],
  [5, 'S', 17, 9, 's.s.s.s. .s.s.s.s s.s.s.s. .s.s.s.s s.s.s.s. .s.s.s.s s.s.s.s.'],
  [5, 'S d20', 28, 16, '...__... ...__... ........ ........ SS....SS SSs__sSS SSs__sSS'],
  [5, 'S', 23, 10, '_.._.._ ....... sssssss SsssssS _SsssS_ __SsS__ ___S___'],
  [6, 'S', 22, 10, 'ss....ss ss....ss ........ ...SS... ...SS... ........ ss....ss ss....ss'],
  // Possum Porch: baby possums on their way down
  [4, 'B2', 8, 4, '..b.b.. ....... ....... ....... ....... ....... .......'],
  [5, 'B3', 16, 9, '.b....b. ........ ........ ........ ........ ........ ........'],
  [5, 'B2 b18', 14, 7, '..b..b.. ........ ........ ........ _......_ _......_ __....__ __....__'],
  [5, 'B4', 18, 10, 'b..b..b. ........ ........ ..____.. ........ ........ ........ ........'],
  [5, 'B2 S', 13, 7, '..b..b.. ........ ........ ........ ........ ssssssss ssssssss'],
  [5, 'B4', 21, 10, '_b....b_ ........ ........ ........ ........ ........ ........ _......_'],
  [5, 'B3 e15', 34, 18, 'b______. ...__... ........ ........ ........ ........ ...__... .______.'],
  [5, 'B3', 17, 10, '...bb... ........ .._.._.. ........ ........ .._.._.. ........ ........ ........'],
  [5, 'B4 S', 23, 10, '.b.__.b. ........ ..ssss.. ........ ........ ..ssss.. ........ ...__...'],
  [6, 'B4', 22, 10, '.b.bb.b. ........ ........ ........ ........ ........ ........ ........'],
  // Firefly Field: fireflies in jars
  [4, 'J', 7, 5, '....... ....... ..J.J.. ....... ..J.J.. ....... .......'],
  [5, 'J', 10, 5, '........ ........ .JJ..JJ. ........ ........ .JJ..JJ. ........'],
  [5, 'J a18', 15, 7, '........ ........ ........ jjjjjjjj ........ ........ ........'],
  [5, 'J', 17, 7, '........ ........ ..jJJj.. ..JJJJ.. ..JJJJ.. ..jJJj.. ........ ........'],
  [5, 'J S', 13, 6, '........ .J....J. ........ ..SyyS.. ..SyyS.. ........ .J....J. ........'],
  [5, 'J', 16, 8, '..____.. ........ J......J JJ....JJ J......J ........ ..____..'],
  [5, 'J B2', 20, 10, '.b....b. ........ ........ ..jjjj.. ........ ........ .j....j. ........'],
  [5, 'J d20', 17, 8, 'j......j ........ .._JJ_.. ........ ........ .._JJ_.. ........ j......j'],
  [5, 'J', 20, 8, '........ ........ ........ ........ JJjJJjJJ jjJjjJjj'],
  [6, 'J S', 12, 4, '........ ........ .jSSSSj. ..SjjS.. ..SjjS.. .jSSSSj. ........ ........'],
  // Cobweb Corner: goods that are stuck
  [4, 'c30', 16, 10, '....... ....... .ww.ww. ....... .ww.ww. ....... .......'],
  [5, 'S f22', 15, 6, '........ ........ ..WWWW.. ..WWWW.. ........ ........ ........'],
  [5, 'a28 e28', 13, 4, 'w......w .w....w. ..w..w.. ...ww... ...ww... ..w..w.. .w....w. w......w'],
  [5, 'J d22', 17, 7, '........ ........ ...ww... ..wJJw.. ..wJJw.. ...ww... ........ ........'],
  [5, 'B4', 18, 7, '.b....b. ........ ........ wwwwwwww ........ ........ ........'],
  [5, 'S f18', 18, 8, '........ sWs..sWs ........ ........ ........ sWs..sWs ........'],
  [5, 'b25 d25', 18, 6, 'ww....ww w......w ........ ...__... ...__... ........ w......w ww....ww'],
  [5, 'J S', 13, 6, '...__... ........ .WJSSJW. ........ ........ .WJSSJW. ........ ...__...'],
  [5, 'B3 S', 20, 8, 'b...b..b ........ .ww..ww. ........ ........ ssWWWWss ssssssss'],
  [5, 'S J', 35, 11, '........ .WWWWWW. .W....W. .W.jj.W. .W.jj.W. .W....W. .WWWWWW. ........'],
  // Crate Quay: crates in the way
  [4, 'a28', 9, 5, '....... ....... ....... c.ccc.c ....... ....... .......'],
  [5, 'c30 d28', 13, 5, '........ ........ cc....cc cc....cc ........ ........ ........'],
  [5, 'S', 12, 4, '........ ........ ........ ..ZzzZ.. ..ZzzZ.. ........ ........'],
  [5, 'B2', 11, 4, '.b....b. ........ ........ ........ dccccccd ........ ........'],
  [5, 'J', 23, 7, '........ ........ .dddddd. .dJddJd. .dJddJd. .dddddd. ........ ........'],
  [5, 'a22 b22', 14, 4, 'd......d d......d ........ ...dd... ...dd... ........ d......d d......d'],
  [5, 'S J', 11, 3, '........ ........ ........ zzz..zzz sss..sss jjj..jjj ........'],
  [5, 'B3', 16, 4, '..bb..b. ........ ........ dd....dd ..dddd.. ........ ........ cccccccc'],
  [5, 'S', 13, 4, '...__... ........ ........ eszZZzse SssssssS eszZZzse ........ ...__...'],
  [5, 'J B2', 18, 4, 'b......b ........ ........ ........ cJddddJc ........ ........ ........'],
  // Ivy Alley: ivy that grows when nobody cuts it
  [4, 'b28', 10, 5, '....... ....... ....... ....... ....... ....... ..iii..'],
  [5, 'a28 d28', 14, 4, '........ ........ ........ ........ ........ i......i ii....ii'],
  [5, 'S', 11, 3, '........ ........ ........ .SSSSSS. .SivviS. .SSSSSS. ........'],
  [5, 'B2', 10, 3, '.b....b. ........ ........ ........ ........ ........ ..iiii.. ........'],
  [5, 'J', 10, 3, '........ .J....J. ........ ...ii... ...ii... ........ .J....J. ........'],
  [5, 'c25 e25', 15, 4, 'i..__..i ........ ........ ...__... ...__... ........ ........ i..__..i'],
  [5, 'S J', 12, 3, '........ ........ J.SSSS.J ..SvvS.. ..SvvS.. J.SSSS.J ........'],
  [5, 'B3 f20', 14, 4, '.b.bb... ........ ........ ........ cc....cc ........ i......i ii....ii'],
  [5, 'S', 14, 4, 'SS....SS SS....SS ........ ...ii... ...ii... ........ SS....SS SS....SS'],
  [5, 'J', 11, 3, '........ ..J..J.. ........ iJ....Ji iJ....Ji ........ ..J..J.. ........'],
  // The Big Market: everything together
  [5, 'a25 b25 c25', 14, 5, '...__... ........ ..cccc.. ........ ........ ..cccc.. ........ ...__...'],
  [5, 'S J', 12, 3, 'J......J ........ ..SSSS.. ..SJJS.. ..SJJS.. ..SSSS.. ........ J......J'],
  [5, 'B4 J', 19, 4, 'b..__..b ........ ........ ..jJJj.. ........ ........ ........ ...__...'],
  [6, 'S', 20, 4, 'SsSsSsSs ........ ........ ........ ........ ........ sSsSsSsS'],
  [5, 'J S', 13, 3, '........ ........ ........ dyddddyd dsyssysd ddddyddd ........'],
  [5, 'B3 S', 19, 4, '.b.bb.b. ........ ........ wwwwwwww ........ ........ ssssssss SSSSSSSS'],
  [6, 'd22 f22', 21, 4, 'e......e ........ ........ i......i i......i ........ ........ e......e'],
  [6, 'J S', 13, 4, '__....__ _......_ ..SjjS.. ..jWWj.. ..jWWj.. ..SjjS.. _......_ __....__'],
  [5, 'B5 S', 15, 3, 'b..bb..b ........ ........ cc.cc.cc ........ ssssssss ssvssvss ssssssss'],
  [5, 'S J B3', 12, 2, '.b....b. ........ ........ .dJ..Jd. .SS..SS. ........ ........ SSSSSSSS']
];
const LV = { calm: { k: 5, on: [0, 40], calm: true }, easy: { k: 5, on: [0, 40], ease: .92, more: 3 }, medium: { k: 5, on: [10, 60], ease: .75, more: 1 }, hard: { k: 6, on: [20, 70], ease: .6, more: 0 }, expert: { k: 6, on: [40, 80], ease: .42, more: 0 }, master: { k: 6, on: [50, 80], ease: .1, more: 0, big: 1.35, spare: 0 } };
/** Fills a stall with goods, so that nothing lines up yet and something can. */
function fill(p, r) {
  const { cells, near } = shape(p), n = p.m.length; for (let t = 0; t < 40; t++) {
    p.g = Array(n).fill(-1); for (const i of cells) if (!p.b[i]) { const no = new Set(), x = i % p.w, g = p.g, w = p.w; if (x > 1 && g[i - 1] === g[i - 2]) no.add(g[i - 1]); if (i >= 2 * w && g[i - w] === g[i - 2 * w]) no.add(g[i - w]); if (x && i >= w && g[i - 1] === g[i - w] && g[i - w - 1] === g[i - 1]) no.add(g[i - 1]); const L = range(p.k).filter(k => !no.has(k)); p.g[i] = p.at.includes(i) ? BABY : pick(r, L); }
    if (!groups(p, p).length && moves(p, p).length > 2) return p;
  } return null;
}
/** Reads one stall. turn = mirrored, big = how many times as much to collect, who = which goods the letters stand for. */
function lay(L, r, { turn, k = L[0], big = 1, who = range(6) } = {}) {
  let R = L[4].split(' '); if (turn) R = R.map(q => [...q].reverse().join('')); while (/^_+$/.test(R[0])) R.shift(); const T = R.join(''), w = R[0].length, p = { w, m: [...T].map(c => c === '_' ? '0' : '1').join(''), k, b: [], c: [], f: [], at: [] };
  [...T].forEach((c, i) => { const e = SIGN[c] || []; p.b[i] = e[0] === 'b' ? e[1] : 0; p.c[i] = e[0] === 'c' ? 1 : 0; p.f[i] = e[0] === 'f' ? e[1] : e[2] || 0; if (c === 'b') p.at.push(i); });
  const some = L[1].split(' ').map(q => [q[0], +q.slice(1)]); p.want = some.map(([c, n]) => c === 'S' ? ['syrup', p.f.reduce((a, b) => a + b, 0)] : c === 'J' ? ['jar', p.b.filter(JAR).length] : c === 'B' ? ['baby', n] : [who['abcdef'.indexOf(c)] % k, Math.round(n * big)]); const B = p.want.find(q => q[0] === 'baby'); p.two = Math.max(1, p.at.length); p.wait = B ? Math.max(0, B[1] - p.at.length) : 0; if (B && B[1] < p.at.length) B[1] = p.at.length;
  p.seed = 1 + int(r, 2 ** 30); if (!fill(p, r)) return null; delete p.at; return p;
}
const quantile = (L, q) => L.slice().sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(q * L.length))];
/** Stall number num of the night market. It's the same one every time. */
function trail(num) { const L = TRAIL[(num - 1) % TRAIL.length]; let p = null; for (let k = 0; !p; k++) p = lay(L, rng(num * 7919 + k * 13 + 5)); p.moves = L[2]; p.three = L[3]; p.street = Math.floor((num - 1) / 10) % 8; return p; }
async function make(r, level, breathe, num) {
  if (level === 'trail') return trail(num); const V = LV[level], at = V.on[0] + int(r, V.on[1] - V.on[0]), L = TRAIL[at], who = shuffle(r, range(V.k)).concat(V.k < 6 ? [0] : []), p = lay(L, r, { turn: r() < .5, k: V.k, big: V.big, who }); if (!p) return null; const seen = new Set(); if (p.want.some(q => seen.size === seen.add(q[0]).size)) return null; p.street = Math.floor(at / 10); if (V.calm) return Object.assign(p, { moves: 0, three: 0 });
  await breathe(); const T = []; for (let i = 0; i < 9; i++) { T.push(trial(p, r, 60, .5, 1 + int(r, 2 ** 30))); await breathe(); } let own = 99; for (let i = 0; i < 4; i++) { own = Math.min(own, trial(p, r, 60, .3 + i * .5)); await breathe(); } if (own > 50) return null;
  p.moves = Math.max(8, Math.min(50, Math.max(own + (V.spare ?? 1), quantile(T, V.ease) + V.more))); p.three = Math.max(1, Math.round(p.moves * .15)); return p;
}

/* ---------- Pictures. One cell is ten units wide, with its middle at 0 0. ---------- */
const { sprite, sketch, layer, caption, oval, dot, noise } = ZOG, INK = '#241736', trace = (k, d) => k.raw ? d : ZOG.path(d);
/** Fills shapes that share one dark outline. extra(k) draws on top. */
const cut = (L, extra, w = 1.1) => k => { k.lineJoin = k.lineCap = 'round'; k.strokeStyle = INK; k.lineWidth = w; for (const [, d] of L) k.stroke(trace(k, d)); for (const [col, d] of L) { k.fillStyle = col; k.fill(trace(k, d)); } if (extra) extra(k); };
const lineOf = (k, col, w, d) => { k.strokeStyle = col; k.lineWidth = w; k.stroke(trace(k, d)); }, fillOf = (k, col, d) => { k.fillStyle = col; k.fill(trace(k, d)); };
const LEAF = 'M.4 -3.2Q1.6 -5 3.9 -4.4Q3.2 -2.3 .4 -3.2z', BUNCH = [[-2.5, -1.2], [0, -1.5], [2.5, -1.2], [-1.3, .9], [1.3, .9], [0, 3]];
const GOODS = [
  cut([['#e8322f', oval(-1.9, 1.5, 2.25)], ['#e8322f', oval(2.1, 2, 2.1)], ['#58b947', 'M.9 -3.7Q2.9 -5.2 4.3 -3.4Q2.7 -2.1 .9 -3.7z']], k => { lineOf(k, INK, 1.5, 'M-1.8 -.4Q-1.2 -2.7 .9 -3.7M2.2 .2Q2.3 -2 .9 -3.7'); lineOf(k, '#7da04a', .7, 'M-1.8 -.4Q-1.2 -2.7 .9 -3.7M2.2 .2Q2.3 -2 .9 -3.7'); fillOf(k, 'rgba(255,255,255,.55)', oval(-2.6, .7, .6, .45) + oval(1.4, 1.2, .55, .42)); }),
  cut([['#ffc21f', 'M-4.1 .6H4.1V3.6H-4.1z'], ['#ffe27a', 'M-4.1 .6L2.6 -3.4Q4.3 -1.7 4.1 .6z']], k => { fillOf(k, '#d99210', oval(-2.2, 2.2, .75) + oval(.6, 2.7, .55) + oval(2.6, 1.8, .65)); fillOf(k, '#e9b93a', oval(1.6, -1, .7, .5) + oval(-1, -.2, .45, .32)); }),
  cut([['#8fd544', 'M0 -3C1.8 -3 1.7 -1.2 2.5 -.1C4 1.9 2.9 4.1 0 4.1C-2.9 4.1 -4 1.9 -2.5 -.1C-1.7 -1.2 -1.8 -3 0 -3z'], ['#3f9c3a', LEAF]], k => { lineOf(k, '#6b4423', .8, 'M0 -2.9Q0 -3.9 .4 -4.4'); fillOf(k, 'rgba(255,255,255,.5)', oval(-1.4, .9, .6, 1)); fillOf(k, 'rgba(60,110,20,.35)', oval(1.2, 2.6, .25) + oval(.3, 1.8, .25) + oval(1.7, 1.2, .25)); }),
  cut([['#2f8fee', 'M-4.2 .2Q-1.6 -3.1 1.7 -1.2L4.1 -2.9Q3.3 .2 4.1 3.3L1.7 1.6Q-1.6 3.4 -4.2 .2z']], k => { fillOf(k, '#8fcbff', 'M-3.4 .9Q-1.2 2.6 1.2 1.3Q-1 1.6 -3.4 .9z'); lineOf(k, '#1c62b0', .5, 'M-1 -1.6Q-.1 .2 -1 1.9M.7 -.9Q1.2 .1 .7 1.1'); fillOf(k, '#fff', oval(-2.4, -.3, .75)); fillOf(k, INK, oval(-2.5, -.3, .4)); }),
  cut([['#58b947', 'M-.3 -2.6Q-2.8 -4.7 -4 -2.9Q-2.6 -1.7 -.3 -2.6Q2.4 -4.7 3.7 -3.1Q2.4 -1.7 -.3 -2.6z'], ...BUNCH.map(([x, y]) => ['#8e4fd0', oval(x, y, 1.45)])], k => { for (const [x, y] of BUNCH) { lineOf(k, '#5b2a94', .35, oval(x, y, 1.4)); fillOf(k, '#c79bf2', oval(x - .45, y - .45, .4)); } lineOf(k, '#6b4423', .7, 'M-.2 -2.6V-4.1'); }),
  k => { k.save(); k.rotate(.72); k.translate(0, .1); cut([['#4fae3f', 'M0 -2Q-2.6 -2.9 -2.3 -4.7Q-.9 -4.6 -.4 -3.6Q0 -5.4 1.2 -5.2Q1.5 -4 .8 -3.3Q2.4 -4.2 3 -3Q2 -1.8 0 -2z'], ['#ff8420', 'M-2.1 -1.9Q0 -3 2.1 -1.9Q2 1.8 0 5Q-2 1.8 -2.1 -1.9z']], k => { lineOf(k, '#c95a0c', .45, 'M-1.8 -.4H-.5M.4 .9H1.6M-1.1 2.1H-.1'); fillOf(k, 'rgba(255,255,255,.4)', oval(-1, -.9, .35, .7)); })(k); k.restore(); }
];
const TINTS = ['#ff6a5e', '#ffd84a', '#a9e566', '#6cb6ff', '#b98af0', '#ffa24d'], badge = (k, a, b) => { fillOf(k, INK, oval(0, 0, 4.75)); fillOf(k, a, oval(0, 0, 4.25)); fillOf(k, b, oval(0, 0, 3.6)); };
const broom = k => { badge(k, '#ffd23f', '#fff6dc'); lineOf(k, INK, 1.5, 'M0 -2.4V.6'); lineOf(k, '#b9783a', .8, 'M0 -2.4V.6'); cut([['#e8b34a', 'M-.9 .4H.9L1.7 2.5H-1.7z']], k => lineOf(k, '#a8731c', .3, 'M-.5 1V2.3M.5 1V2.3M0 1V2.3'), .8)(k); for (const e of [-1, 1]) { lineOf(k, INK, 1.3, `M-1.3 ${e * 3}L0 ${e * 4.2}L1.3 ${e * 3}`); lineOf(k, '#ff5f4a', .65, `M-1.3 ${e * 3}L0 ${e * 4.2}L1.3 ${e * 3}`); } };
/** A possum's face from the front. hat = Percy's cap. */
const face = (k, mood, hat) => {
  cut([['#3b3347', oval(-2.9, -2.6, 1.35)], ['#3b3347', oval(2.9, -2.6, 1.35)], ['#a9a2b8', 'M0 -3.6C3.4 -3.6 4.4 -.8 3.6 1C2.6 2.6 1.5 4.2 0 4.2C-1.5 4.2 -2.6 2.6 -3.6 1C-4.4 -.8 -3.4 -3.6 0 -3.6z']], null, .9)(k); fillOf(k, '#f3a6b8', oval(-3, -2.7, .65) + oval(3, -2.7, .65)); fillOf(k, '#fbf5f3', 'M0 -2.4Q.9 -1.4 2.3 -1.6Q3.6 -.5 2.8 1.1Q1.5 3.7 0 3.7Q-1.5 3.7 -2.8 1.1Q-3.6 -.5 -2.3 -1.6Q-.9 -1.4 0 -2.4z');
  if (mood === 2) lineOf(k, INK, .6, 'M-2.3 .3Q-1.6 -.6 -.9 .3M.9 .3Q1.6 -.6 2.3 .3'); else { fillOf(k, INK, oval(-1.6, 0, .75) + oval(1.6, 0, .75)); fillOf(k, '#fff', oval(-1.35, -.3, .25) + oval(1.85, -.3, .25)); if (mood === 1) lineOf(k, INK, .4, 'M-2.5 -1.6L-1 -1.1M2.5 -1.6L1 -1.1'); }
  fillOf(k, '#f0708f', oval(0, 2.6, .75, .6)); lineOf(k, INK, .35, mood === 1 ? 'M-.7 3.7Q0 3.3 .7 3.7' : 'M0 3.2V3.4M-.8 3.4Q0 4 .8 3.4'); if (hat) { cut([['#e8453c', 'M-2.7 -2.7Q-2.6 -5 0 -5Q2.6 -5 2.7 -2.7Q0 -3.5 -2.7 -2.7z'], ['#c0312b', 'M-3.1 -2.5Q0 -3.8 3.1 -2.5Q0 -2.9 -3.1 -2.5z']], null, .8)(k); }
};
const HELP = {
  [ROW]: k => { k.save(); k.rotate(Math.PI / 2); broom(k); k.restore(); }, [COL]: broom,
  [POP]: k => { badge(k, '#ff8fa3', '#ffe9ec'); cut([['#fff3c4', oval(-1.6, -1.3, 1.15) + oval(0, -2.1, 1.25) + oval(1.6, -1.3, 1.15) + oval(0, -.8, 1)], ['#fff', 'M-2.3 -.5H2.3L1.8 3.3H-1.8z']], k => { fillOf(k, '#e8453c', 'M-2.3 -.5H-1.3L-1 3.3H-1.8zM-.5 -.5H.5L.35 3.3H-.35zM1.3 -.5H2.3L1.8 3.3H1z'); fillOf(k, '#ffd36a', oval(-1.6, -1.3, .4) + oval(.2, -2.2, .45) + oval(1.6, -1.1, .4)); }, .9)(k); },
  [MOTH]: k => { badge(k, '#8f9bff', '#2c2b63'); cut([['#fff3d1', 'M0 -.2Q-1.6 -3.2 -3.4 -2.3Q-3.8 -.2 -.3 .5zM0 -.2Q1.6 -3.2 3.4 -2.3Q3.8 -.2 .3 .5z'], ['#ffd9a0', 'M0 .3Q-2.7 .3 -2.5 2.2Q-1.2 3 0 .8zM0 .3Q2.7 .3 2.5 2.2Q1.2 3 0 .8z']], k => { fillOf(k, '#f08a5d', oval(-2.3, -1.3, .5) + oval(2.3, -1.3, .5)); lineOf(k, INK, 1, 'M0 -1V2'); lineOf(k, INK, .35, 'M0 -1Q-.5 -2.3 -1.2 -2.6M0 -1Q.5 -2.3 1.2 -2.6'); }, .5)(k); },
  [LAMP]: k => { fillOf(k, 'rgba(255,226,122,.35)', oval(0, 0, 5)); cut([['#ffd23f', 'M-1.5 -4.2H1.5V-3H-1.5zM-1.5 3H1.5V4.2H-1.5z'], ['#ff6a5e', oval(0, 0, 4.1, 3.2)]], k => { fillOf(k, '#ffd84a', oval(0, 0, 2.9, 3.2)); fillOf(k, '#6fd36a', oval(0, 0, 1.75, 3.2)); fillOf(k, '#6cb6ff', oval(0, 0, .75, 3.2)); fillOf(k, 'rgba(255,255,255,.55)', oval(-1.6, -1.5, .7, .5)); }, 1)(k); },
  [BABY]: k => face(k, 0), [UNSEEN]: () => {}
};
const JARS = n => k => {
  fillOf(k, INK, 'M-3.7 -2.6Q-3.7 -3.4 -3 -3.4H3Q3.7 -3.4 3.7 -2.6V3Q3.7 4.6 2.2 4.6H-2.2Q-3.7 4.6 -3.7 3z'); fillOf(k, '#a9d9ee', 'M-3.1 -2.8H3.1V3Q3.1 4 2.1 4H-2.1Q-3.1 4 -3.1 3z'); fillOf(k, '#5b8fb8', 'M-3.1 1.4H3.1V3Q3.1 4 2.1 4H-2.1Q-3.1 4 -3.1 3z'); fillOf(k, 'rgba(255,236,120,.55)', oval(0, .4, 2.3)); fillOf(k, '#fff', oval(-1, -.6, 1, .6) + oval(1, -.6, 1, .6)); fillOf(k, '#ffe14a', oval(0, .9, 1, 1.25)); fillOf(k, INK, oval(0, -.2, .75, .6)); fillOf(k, 'rgba(255,255,255,.75)', 'M-2.6 -1.8H-2V2H-2.6z');
  cut([['#b9783a', 'M-3.4 -4.5H3.4V-3H-3.4z']], null, .8)(k); if (n > 1) { lineOf(k, INK, 1.7, 'M-3.3 1.9H3.3M0 -3V4.2'); lineOf(k, '#e8453c', .95, 'M-3.3 1.9H3.3M0 -3V4.2'); cut([['#ff7d6e', 'M0 1.9L-1.7 .7V3.1zM0 1.9L1.7 .7V3.1z']], null, .6)(k); }
};
const CRATES = n => k => {
  cut([['#c98a4b', 'M-4.3 -4.3H4.3V4.3H-4.3z']], null, .9)(k); fillOf(k, '#a96d33', 'M-4.3 -1.6H4.3V-1.1H-4.3zM-4.3 1.1H4.3V1.6H-4.3z'); if (n > 1) { lineOf(k, '#6f4218', 2.1, 'M-3.6 3.6L3.6 -3.6'); lineOf(k, '#e0a868', 1.3, 'M-3.6 3.6L3.6 -3.6'); } if (n > 2) { lineOf(k, '#6f4218', 2.1, 'M-3.6 -3.6L3.6 3.6'); lineOf(k, '#e0a868', 1.3, 'M-3.6 -3.6L3.6 3.6'); fillOf(k, '#7c869c', 'M-4.4 -4.4H-1.8L-4.4 -1.8zM4.4 -4.4H1.8L4.4 -1.8zM-4.4 4.4H-1.8L-4.4 1.8zM4.4 4.4H1.8L4.4 1.8z'); }
  lineOf(k, '#8a5626', .5, 'M-4 -4H4V4H-4z'); if (n < 2) fillOf(k, INK, 'M-1.3 -1.1L.2 -.2L-.3 .4L1.2 1.1L-.6 .8L-.1 .1z');
};
const VINE = [[-2.4, -2.3, .5], [2.3, -2.5, -.6], [0, -.2, 0], [-2.5, 2.2, 2.4], [2.5, 2.1, -2.3], [.1, 3, 3.1]];
const OVER = {
  1: JARS(1), 2: JARS(2), 3: CRATES(1), 4: CRATES(2), 5: CRATES(3),
  6: k => { fillOf(k, '#1f4a22', 'M-4.6 -4.6H4.6V4.6H-4.6z'); lineOf(k, '#6d8f3a', .6, 'M-4.4 3.6Q-1 1 0 -4.4M4.4 -1Q0 -.4 -4 -3'); for (const [x, y, a] of VINE) { k.save(); k.translate(x, y); k.rotate(a); cut([['#57a83e', 'M0 -2.1Q1.2 -1.6 2.3 -1Q1.9 .4 .9 1Q.4 1.9 0 2.1Q-.4 1.9 -.9 1Q-1.9 .4 -2.3 -1Q-1.2 -1.6 0 -2.1z']], k => lineOf(k, '#9bd66f', .3, 'M0 -1.5V1.5M0 0L1.2 -.7M0 0L-1.2 -.7'), .7)(k); k.restore(); } },
  web: k => { for (const [col, w] of [['rgba(36,23,54,.45)', .6], ['rgba(255,255,255,.92)', .28]]) lineOf(k, col, w, 'M-4.7 -4.7L4.7 4.7M4.7 -4.7L-4.7 4.7M0 -4.9V4.9M-4.9 0H4.9M-3.7 -3.7Q0 -2.4 3.7 -3.7Q2.4 0 3.7 3.7Q0 2.4 -3.7 3.7Q-2.4 0 -3.7 -3.7'); },
  s1: k => { fillOf(k, '#f0a92e', 'M-4.8 -4.8H4.8V4.8H-4.8z'); fillOf(k, '#ffd070', 'M-3.9 -3.9H1V-3.2H-3.2V.2H-3.9z'); }, drop: cut([['#f0a92e', 'M0 -4.4Q3.5 -.2 3.5 1.2A3.5 3.4 0 0 1 -3.5 1.2Q-3.5 -.2 0 -4.4z']], k => fillOf(k, '#ffdf9a', oval(-1.3, 1.3, .7, 1.2))), s2: k => { fillOf(k, '#a8500f', 'M-4.8 -4.8H4.8V4.8H-4.8z'); fillOf(k, '#d9822b', 'M-3.9 -3.9H1V-3.2H-3.2V.2H-3.9zM3.9 3.9H0V3.4H3.4V1H3.9z'); }
};
const BOX = [-5.6, -5.6, 11.2, 11.2], put = (c, v, x, y, z = 1, turn) => sprite(c, 'sw' + v, BOX, x, y, z * .1, v < 6 ? GOODS[v] : HELP[v], false, turn), over = (c, k, x, y, z = 1) => sprite(c, 'so' + k, BOX, x, y, z * .1, OVER[k]), percy = (c, m, x, y, z) => sprite(c, 'percy' + m, [-6, -6.5, 12, 12], x, y, z * .1, k => face(k, m, true));
/* Each street: the sky, two tints for the cells, and the light of its lamps */
const LOOK = [['#2b1d4f', '#54408a', '#4a377d', '#ffb84d'], ['#1f303b', '#4a6875', '#415d69', '#ffcf70'], ['#1f2d46', '#48628a', '#3f577d', '#ffd9a8'], ['#0f3029', '#2b6353', '#255849', '#d6f26b'], ['#262636', '#54546e', '#4a4a63', '#e6e6f5'], ['#0c2f48', '#25658b', '#1f597c', '#ffd08a'], ['#1c3018', '#456839', '#3d5d32', '#c9e58a'], ['#38102e', '#753163', '#672a57', '#ffd23f']];

/* ---------- Playing ---------- */
const NAME = [['cherry', 'cherries'], ['cheese', 'cheeses'], ['pear', 'pears'], ['fish', 'fish'], ['grapes', 'grapes'], ['carrot', 'carrots']], TOOL = { [ROW]: 'broom', [COL]: 'broom', [POP]: 'popcorn', [MOTH]: 'moth', [LAMP]: 'lantern' };
const said = (k, n) => k === 'syrup' ? `${many(n, 'spill')} of syrup` : k === 'jar' ? many(n, 'jar') : k === 'baby' ? many(n, 'baby', 'babies') : `${n} ${NAME[k][n === 1 ? 0 : 1]}`;
const andOf = L => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1], todo = s => andOf(s.want.filter(q => q[1] > 0).map(q => said(q[0], q[1])));
const BUSY = new WeakSet(), left = (p, s) => p.moves - s.n, won = (p, s) => finished(s) && !BUSY.has(s), lost = (p, s) => p.moves && s.n >= p.moves && !finished(s) && !BUSY.has(s) ? `Out of moves, with ${todo(s)} to go.` : '';
const starsFor = (p, s) => !p.moves || left(p, s) >= p.three ? 3 : left(p, s) >= Math.ceil(p.three / 2) ? 2 : 1;
/* What's new at a stall, said before the first move */
const TIPS = { 1: 'Swipe a piece to swap it with its neighbor. Line up three to trade them.', 2: 'Four in a line makes a broom. It sweeps along that line.', 3: 'Four in a square makes a moth. It flies to something you need.', 4: 'An L or a T of five makes popcorn. It pops everything around it.', 5: 'Five in a line makes a lantern. Swap it with a piece to take all of that kind.', 6: 'Tap a helper twice to set it off, or swap two helpers for something bigger.', 11: 'Trade pieces on top of syrup to wipe it up. Dark syrup needs two wipes.', 21: 'Bring the babies down to the bottom, to Percy.', 23: 'More babies climb in from the top.', 31: 'Trade next to a jar to let its firefly out.', 36: 'A jar with a ribbon needs two trades.', 41: 'A piece in a web can\'t be moved. Line it up where it is to tear the web.', 51: 'Trade next to a crate to break it.', 56: 'The more boards a crate has, the more hits it takes.', 61: 'Ivy grows with every move that doesn\'t cut some of it.', 71: 'Everything at once now. Look before you swap!' };
/** What a move does, for the hint. */
function because(p, s, a, b) {
  const z = copy(s), log = []; play(p, z, a, b, log); const e = log.find(e => e.k === 'pop') || {}, does = [], n = (e.gone || []).length, first = b < 0 ? `Tap the ${TOOL[s.g[a]]} twice` : helper(s.g[a]) || helper(s.g[b]) ? 'Swap these two to set them off' : 'Swap these two';
  if ((e.hits || []).some(h => h[1] === 1)) does.push('lets a firefly out'); if ((e.wet || []).length) does.push('wipes up syrup'); if ((e.hits || []).some(h => CRATE(h[1]))) does.push('hits a crate'); if ((e.hits || []).some(h => h[1] === IVY)) does.push('cuts the ivy'); if ((e.webs || []).length) does.push('tears a web'); if (z.want.some((q, i) => q[0] === 'baby' && q[1] < s.want[i][1])) does.push('brings a baby down');
  const make = (e.made || [])[0], got = s.want.filter(q => good(q[0]) && q[1] > 0 && (e.gone || []).some(g => g[1] === q[0])).map(q => said(q[0], (e.gone || []).filter(g => g[1] === q[0]).length)); if (got.length && does.length < 2) does.unshift('gets you ' + andOf(got)); if (make && does.length < 2) does.push(`makes a ${TOOL[make[1]]}`.replace('a popcorn', 'popcorn')); return `${first}. That ${does.length ? andOf(does.slice(0, 2)) : n ? `takes ${many(n, 'piece')} away and lets new ones in` : 'moves things along'}.`;
}
/** The best move for somebody who already knows what will fall. */
function hint(p, s, G) {
  if (finished(s) || BUSY.has(s)) return { text: 'Let everything land first.', label: '' }; let top = -1e9, m = null; for (const q of moves(p, s)) { const z = copy(s); play(p, z, q[0], q[1]); let v = value(p, z); if (!finished(z) && (!p.moves || p.moves - z.n > 0)) { let w = -1e9; for (const u of moves(p, z)) { const y = copy(z); play(p, y, u[0], u[1]); w = Math.max(w, value(p, y)); if (w > 5e3) break; } v = v * .4 + w * .6; } const y = copy(s); play(p, y, q[0], q[1], null, true); v += value(p, y) * .8; if (v > top) { top = v; m = q; } }
  if (!m) return null; return { text: because(p, s, m[0], m[1]), at: m, label: m[1] < 0 ? 'Set it off' : 'Swap them', act: s => { if (G && G.view && G.view.film) G.view.film(s, m[0], m[1]); else play(p, s, m[0], m[1]); } };
}
function view(G) {
  const { p } = G, { w } = p, h = p.m.length / w, TOP = 1.95, PAD = .15, baby = p.want.some(q => q[0] === 'baby'), W = w + PAD * 2, H = TOP + h + (baby ? .5 : PAD), { cells, down } = shape(p), [SKY, TA, TB, GLOW] = LOOK[p.street % 8], TK = .042, on = i => p.m[i] === '1', still = ZOG.still();
  let film = null, raf = 0, sel = -1, next2 = null, moved = false, wig = null, seen = G.s, bump = {}, shownWant = null; const X = i => PAD + i % w + .5, Y = i => TOP + Math.floor(i / w) + .5; BUSY.delete(G.s);
  const back = layer(W, H, c => {
    c.fillStyle = SKY; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc((i * 3.71 + 1) % W, (i * 1.37) % H, .02 + i % 3 * .012, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .04; c.beginPath(); for (let x = 0; x < W; x += W / 3) { c.moveTo(x, .06); c.quadraticCurveTo(x + W / 6, .46, x + W / 3, .06); } c.stroke(); for (let i = 0; i < 12; i++) { const u = (i % 4 + .5) / 4, x = (Math.floor(i / 4) + u) * W / 3, y = .06 + 4 * u * (1 - u) * .2; c.fillStyle = GLOW; c.globalAlpha = .25; c.beginPath(); c.arc(x, y + .08, .17, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.ellipse(x, y + .09, .06, .08, 0, 0, 7); c.fill(); }
    const round = i => [on(i - w) || i % w && on(i - 1), on(i - w) || i % w < w - 1 && on(i + 1), i + w < p.m.length && on(i + w) || i % w < w - 1 && on(i + 1), i + w < p.m.length && on(i + w) || i % w && on(i - 1)].map(e => e ? 0 : .16), all = (e, col) => { for (const i of cells) { c.fillStyle = col || ((i % w + Math.floor(i / w)) % 2 ? TA : TB); c.beginPath(); c.roundRect(X(i) - .5 - e, Y(i) - .5 - e, 1.004 + e * 2, 1.004 + e * 2, round(i).map(v => v && v + e)); c.fill(); } }; all(.11, INK); all(.06, GLOW); all(0);
    if (baby) for (const i of cells) if (down[i] < 0) { c.strokeStyle = GLOW; c.lineWidth = .07; c.beginPath(); c.moveTo(X(i) - .14, Y(i) + .62); c.lineTo(X(i), Y(i) + .75); c.lineTo(X(i) + .14, Y(i) + .62); c.stroke(); }
  });
  /** Everything that lies still in position q. skip = cells whose piece is drawn elsewhere. */
  const lie = (c, q, skip, hitAt, time) => {
    for (const i of cells) if (q.f[i]) over(c, q.f[i] > 1 ? 's2' : 's1', X(i), Y(i)); for (const i of cells) { let v = q.g[i]; if (v >= 0 && !(skip && skip.has(i))) { let x = X(i), y = Y(i), z = i === sel ? 1.12 : 1; if (wig && (wig.a === i || wig.b === i) && wig.b >= 0) { const o = wig.a === i ? wig.b : wig.a, e = Math.sin(wig.t * Math.PI * 2) * (wig.no ? -.22 : .1); x += (X(o) - x) * e; y += (Y(o) - y) * e; } put(c, v, x, y, z); } if (q.c[i]) over(c, 'web', X(i), Y(i)); }
    for (const i of cells) if (q.b[i]) { const t = hitAt && hitAt.get(i), u = t === undefined ? 0 : Math.min(1, Math.max(0, (time - t) / .2)), k = q.b[i], then = u > 0 ? k === IVY || k === 1 || k === 3 ? 0 : k - 1 : k; if (then) over(c, then, X(i) + (u > 0 && u < 1 ? Math.sin(u * 20) * .05 : 0), Y(i)); else if (u < 1) { c.globalAlpha = 1 - u; over(c, k, X(i), Y(i), 1 + u * .3); c.globalAlpha = 1; if (k < 3) glowfly(c, X(i), Y(i), u); } }
  }, glowfly = (c, x, y, u) => { dot(c, '#fff3a0', x + Math.sin(u * 5) * .2, y - u * 1.2, .14); }, ease = u => u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
  const burstAt = (c, x, y, col, u) => { if (still) return; for (let a = 0; a < 5; a++) { const e = a * 1.257 + x + y, r = .15 + u * .55; dot(c, col, x + Math.cos(e) * r, y + Math.sin(e) * r + u * u * .25, .1 * (1 - u)); } };
  /** One step of what happens, `t` seconds in. from = how things lay before it. */
  function scene(c, e, from, t) {
    if (e.k === 'swap') { const u = ease(Math.min(1, t / e.long)), q = new Set([e.a, e.b]); lie(c, from, q); for (const [i, j] of [[e.b, e.a], [e.a, e.b]]) if (from.g[i] >= 0) put(c, from.g[i], X(i) + (X(j) - X(i)) * u, Y(i) + (Y(j) - Y(i)) * u, i === e.a ? 1.1 : .95); return; }
    if (e.k === 'fall') {
      const F = e.frames * Math.min(1, t / e.long), to = new Set(e.runs.map(r => r.at[r.at.length - 1][1])), rest = { ...e.then, g: e.then.g.map((v, i) => to.has(i) ? -1 : v) }; lie(c, rest); c.save(); c.beginPath(); c.rect(0, TOP - .06, W, h + 1); c.clip();
      for (const r of e.runs) { let k = r.at.length - 1; while (k > 0 && r.at[k][0] > F) k--; const [f0, i] = r.at[k]; let x, y; if (i < 0) { if (r.at.length < 2 || r.at[1][0] - F > 1) continue; } if (k === 0 && i >= 0) { x = X(i); y = Y(i); } else if (k === 0) continue; else { const j = r.at[k - 1][1], u = Math.min(1, F - f0), a = j < 0 ? [X(i), Y(i) - 1] : [X(j), Y(j)]; x = a[0] + (X(i) - a[0]) * u; y = a[1] + (Y(i) - a[1]) * u; if (j < 0) { c.globalAlpha = Math.min(1, u * 2); } } put(c, r.v, x, y); c.globalAlpha = 1; } c.restore(); return;
    }
    if (e.k === 'pop') {
      const gone = new Map(e.gone.map(q => [q[0], q])), hitAt = new Map(e.hits.map(q => [q[0], q[2] * TK])), q = { ...from, c: from.c.slice(), f: from.f.slice() }; for (const [i, d] of e.webs) if (t > d * TK) q.c[i] = 0; for (const [i, d] of e.wet) if (t > d * TK) q.f[i] = Math.max(0, q.f[i] - 1); lie(c, q, gone, hitAt, t);
      for (const [i, v, d] of e.gone) { const u = (t - d * TK) / .24; if (u < 0) put(c, v, X(i), Y(i)); else if (u < 1) { put(c, v, X(i), Y(i), u < .3 ? 1 + u * .5 : Math.max(.01, 1.15 * (1 - (u - .3) / .7))); burstAt(c, X(i), Y(i), v < 6 ? TINTS[v] : '#ffe9a8', u); } }
      for (const [i, d] of e.webs) { const u = (t - d * TK) / .25; if (u > 0 && u < 1) { c.globalAlpha = 1 - u; over(c, 'web', X(i), Y(i), 1 + u * .4); c.globalAlpha = 1; } }
      for (const [k, i, d, r, more] of e.fx) { const u = t - d * TK; if (u < 0) { if (from.g[i] < 0 && k !== MOTH) put(c, k, X(i), Y(i)); continue; } const x = X(i), y = Y(i);
        if (k === ROW || k === COL) { const far = u / TK + .5, a = Math.max(0, 1 - u / .5); if (a <= 0) continue; c.save(); c.beginPath(); c.rect(PAD, TOP, w, h); c.clip(); c.fillStyle = `rgba(255,246,214,${.55 * a})`; if (k === ROW) c.fillRect(x - far, y - .3, far * 2, .6); else c.fillRect(x - .3, y - far, .6, far * 2); for (const s of [-1, 1]) put(c, k, x + (k === ROW ? s * far : 0), y + (k === COL ? s * far : 0), 1.05); c.restore(); }
        else if (k === POP) { const R = (r > 5 ? 9 : r + .6) * Math.min(1, u / .28), a = Math.max(0, 1 - u / .42); if (a > 0) { c.fillStyle = `rgba(255,240,190,${.5 * a})`; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.lineWidth = .12 * a + .02; c.strokeStyle = `rgba(255,255,255,${a})`; c.stroke(); if (!still) for (let q = 0; q < 10; q++) dot(c, q % 2 ? '#fff' : '#ffe27a', x + Math.cos(q * .63) * R * .9, y + Math.sin(q * .63) * R * .9, .14 * a + .02); } }
        else if (k === MOTH) { const v = Math.min(1, u / (7 * TK)); if (u < 7 * TK + .05) { const e2 = ease(v), xx = x + (X(r) - x) * e2, yy = y + (Y(r) - y) * e2 - Math.sin(v * Math.PI) * .8; put(c, MOTH, xx, yy, 1.05 + Math.sin(v * Math.PI) * .35, still ? 0 : Math.sin(u * 26) * .25); if (more > 0) put(c, more, xx, yy + .45, .7); } }
        else if (k === LAMP) { const a = Math.max(0, 1 - u / .6); if (a > 0) { c.strokeStyle = `rgba(255,236,150,${a * .8})`; c.lineWidth = .07; c.beginPath(); for (const j of r) { const f = Math.min(1, u / .16); c.moveTo(x, y); c.lineTo(x + (X(j) - x) * f, y + (Y(j) - y) * f); } c.stroke(); put(c, LAMP, x, y, 1.1 + .4 * (1 - a)); } } }
      const born = e.long - .16; for (const [i, v] of e.made) { const u = (t - Math.min(born, .12)) / .22; if (u > 0) put(c, v, X(i), Y(i), u < 1 ? .4 + ease(u) * .8 : 1.2 - Math.min(.2, (u - 1) * .4)); }
      return;
    }
    if (e.k === 'home') { const u = Math.min(1, t / e.long), q = new Set(e.L); lie(c, from, q); for (const i of e.L) { put(c, BABY, X(i), Y(i) + u * .45, 1 - u * .75); if (!still) for (let a = 0; a < 3; a++) dot(c, '#ff8fa8', X(i) + (a - 1) * .3, Y(i) - u * (.7 + a * .2), .1 * (1 - u) + .01); } return; }
    if (e.k === 'grow') { const u = ease(Math.min(1, t / e.long)); lie(c, { ...from, b: from.b }, null); over(c, IVY, X(e.i) + (X(e.j) - X(e.i)) * u, Y(e.i) + (Y(e.j) - Y(e.i)) * u, .5 + u * .5); return; }
    if (e.k === 'mix') { const u = t / e.long, a = u < .5 ? from : e.then, z = Math.abs(1 - 2 * Math.min(1, u)); lie(c, { ...a, g: a.g.map(() => -1) }); for (const i of cells) if (a.g[i] >= 0) put(c, a.g[i], X(i), Y(i), Math.max(.05, z), still ? 0 : (1 - z) * 3); return; }
    lie(c, t < e.long / 2 ? from : e.then);
  }
  const jobs = p.want.map(q => q[0]), chip = Math.min(1.75, (W - 2.2) / jobs.length), tight = chip < 1.6 ? .82 : 1;
  const paint = sketch(G, W, H, c => {
    if (seen !== G.s) { seen = G.s; film = next2 = wig = null; sel = -1; } back(c); const s = G.s, now = film ? film.from : s, want = now.want.map(q => Array.isArray(q) ? q[1] : q);
    jobs.forEach((k, i) => { const x = .3 + i * chip, y = 1.12, n = Math.max(0, want[i]), z = 1 + (bump[i] || 0) * .3; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(x - .12, y - .46, chip - .12, .92, .3); c.fill(); if (k === 'syrup') over(c, 'drop', x + .3, y, .8 * z * tight); else if (k === 'jar') over(c, 1, x + .3, y, .74 * z * tight); else put(c, k === 'baby' ? BABY : k, x + .3, y, .8 * z * tight); if (n) caption(c, n, x + .32 + (chip - .2) / 2, y, (n > 99 ? .42 : .54) * tight, '#fff', null); else { c.strokeStyle = '#8ff0a4'; c.lineWidth = .13; const o = x + .3 + (chip - .2) / 2; c.beginPath(); c.moveTo(o - .2, y); c.lineTo(o - .03, y + .18); c.lineTo(o + .26, y - .2); c.stroke(); } });
    const used = film ? film.n : s.n, L = p.moves - used, mood = film && film.i > 5 ? 2 : p.moves && L < 4 && !finished(s) ? 1 : finished(s) ? 2 : 0; percy(c, mood, W - .95, .62, 1.05); c.fillStyle = '#241736'; c.beginPath(); c.roundRect(W - 1.75, 1.02, 1.6, .74, .2); c.fill(); c.fillStyle = '#fff3d6'; c.beginPath(); c.roundRect(W - 1.7, 1.07, 1.5, .64, .16); c.fill(); if (p.moves) caption(c, Math.max(0, L), W - .95, 1.39, .6, L < 4 ? '#b3261e' : INK, null); else caption(c, used, W - .95, 1.39, .5, INK, null);
    if (film) { const e = film.log[film.i]; scene(c, e, film.from, film.t); if (e.k === 'pop' && e.chain > 2) { const u = film.t / e.long; c.globalAlpha = Math.min(1, (1 - u) * 3, u * 6); caption(c, `${e.chain} in a row!`, W / 2, TOP + h / 2 - u * .5, .85, '#ffe27a'); c.globalAlpha = 1; } }
    else {
      if (sel >= 0) { c.fillStyle = 'rgba(255,255,255,.32)'; c.beginPath(); c.roundRect(X(sel) - .48, Y(sel) - .48, .96, .96, .16); c.fill(); } lie(c, s); const at = G.hint && G.hint.at; if (at) { c.strokeStyle = '#fff'; c.lineWidth = .09; for (const i of at) if (i >= 0) { c.beginPath(); c.roundRect(X(i) - .47, Y(i) - .47, .94, .94, .18); c.stroke(); } }
    }
  });
  /** Loud and soft: what each step sounds like. */
  function hear(e) { if (e.k === 'swap') noise('swish', .5); else if (e.k === 'pop') { const { fx } = e, up = Math.min(1.9, .9 + e.chain * .12); noise('pop', .8, up); if (fx.some(q => q[0] === ROW || q[0] === COL)) noise('whoosh', .7); if (fx.some(q => q[0] === POP)) noise('crunch', .8); if (fx.some(q => q[0] === MOTH)) noise('flap', .7); if (fx.some(q => q[0] === LAMP)) noise('best', .4); if (e.hits.some(q => JAR(q[1]))) noise('glass', .4, 1.2); if (e.hits.some(q => CRATE(q[1]))) noise('knock', .8); if (e.webs.length) noise('snip', .5); if (e.made.length) noise('pip', .7, 1.2); } else if (e.k === 'home') noise('gulp', .8, 1.3); else if (e.k === 'grow') noise('step', .4, .7); else if (e.k === 'mix') noise('swish', .8, .7); }
  const long = e => { const k = still ? .6 : 1; return e.k === 'off' ? 0 : k * (e.k === 'swap' ? .15 : e.k === 'fall' ? .05 + e.frames * .062 : e.k === 'pop' ? .26 + Math.max(0, ...e.gone.map(q => q[2]), ...e.hits.map(q => q[2]), ...e.fx.map(q => q[2] + 2)) * TK : e.k === 'home' ? .34 : e.k === 'mix' ? .7 : e.k === 'turn' ? .3 : .26); };
  function begin() { const e = film.log[film.i]; e.long = long(e); film.t = 0; hear(e); }
  function step(dt) {
    for (const i in bump) if ((bump[i] -= dt * 4) <= 0) delete bump[i]; if (wig && (wig.t += dt * 1.6) > 1) { wig = null; rest(); } if (!film) return; film.t += dt;
    while (film && film.t >= film.log[film.i].long) { const e = film.log[film.i], over = film.t - e.long; e.then.want.forEach((n, i) => { if (n !== (Array.isArray(film.from.want[i]) ? film.from.want[i][1] : film.from.want[i])) bump[i] = 1; }); film.from = e.then; film.i++; if (film.i < film.log.length) { begin(); film.t = Math.min(over, .05); } else finish(); }
  }
  function finish() { const s = film.s; film = null; BUSY.delete(s); if (G.s !== s) return; G.check(); const q = next2; next2 = null; if (q && !G.won && can(p, s, q[0], q[1])) move(q[0], q[1]); else rest(); }
  function run() { if (raf) return; let last = 0; const f = now => { raf = 0; if (!G.alive() || G.view !== me) return; step(last ? Math.min(.06, (now - last) / 1000) : .008); last = now; paint(); if (film || wig || Object.keys(bump).length) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
  /** Plays the move and shows it bit by bit. */
  function launch(s, a, b) { sel = -1; G.armed = 0; wig = null; clearTimeout(idle); const from = snap(s), log = []; play(p, s, a, b, log); if (!log.length) return; BUSY.add(s); film = { s, from, log, i: 0, t: 0, n: s.n }; begin(); run(); }
  function move(a, b) { sel = -1; G.armed = 0; if (film) { next2 = [a, b]; return; } if (!can(p, G.s, a, b)) return b >= 0 && nope(a, b); G.hint = null; G.commit(s => launch(s, a, b)); }
  /** Two pieces that can't be swapped lean over and come back. */
  function nope(a, b) { if (!loose(G.s, a) || !loose(G.s, b)) return paint(); wig = { a, b, t: .5, no: true }; noise('dull', .5); run(); }
  /* On the first street and just for fun, two pieces wiggle when nothing has happened for a while. */
  let idle = 0; function rest() { clearTimeout(idle); if (p.moves && !(p.num <= 10 && G.stage) || still) return; idle = setTimeout(() => { if (!G.alive() || G.view !== me || film || G.won || document.hidden) return; const m = moves(p, G.s).find(q => q[1] >= 0); if (m) { wig = { a: m[0], b: m[1], t: 0 }; run(); } }, 8000); }
  const cell = (x, y) => { const a = Math.floor(x - PAD), b = Math.floor(y - TOP), i = b * w + a; return a < 0 || b < 0 || a >= w || b >= h || !on(i) ? -1 : i; };
  const me = { busy: () => !!film,
    w: W, h: H, draw: paint, film: launch, cursor: () => ({ rows: h, cols: w, x: PAD, y: TOP, i: w >> 1, j: h >> 1 }),
    key(k) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d || sel < 0 || !G.keys()) return false; const x = sel % w + d[0], y = Math.floor(sel / w) + d[1], a = sel; if (x >= 0 && y >= 0 && x < w && y < h && on(y * w + x)) { G.point(x, y); move(a, y * w + x); } return true; },
    drag(x, y, x0, y0, first) { if (first) moved = false; if (moved) return true; const a = cell(x0, y0), dx = x - x0, dy = y - y0; if (a < 0 || Math.max(Math.abs(dx), Math.abs(dy)) < .38) return true; moved = true; const side = Math.abs(dx) > Math.abs(dy), b = cell(X(a) + (side ? Math.sign(dx) : 0), Y(a) + (side ? 0 : Math.sign(dy))); if (b >= 0) move(a, b); return true; }, drop() { moved = false; },
    tap(x, y) { const i = cell(x, y); if (i < 0) return; if (film) { if (helper(G.s.g[i])) next2 = [i, -1]; return; } const s = G.s; if (sel === i) { if (helper(s.g[i])) return move(i, -1); sel = -1; } else if (sel >= 0 && shape(p).near[sel].includes(i) && (can(p, s, sel, i) || !helper(s.g[i]))) return move(sel, i); else sel = loose(s, i) ? i : -1; G.hint = null; G.armed = sel >= 0 && helper(s.g[sel]) ? s.g[sel] : 0; noise('tap', .5); G.live(); }
  };
  if (finished(G.s) || p.moves && G.s.n >= p.moves) setTimeout(() => { if (G.alive() && G.view === me && !film) G.check(); }, 60); rest(); return me;
}
ZOG.add({
  id: 'swapossum', main: 'trail', name: 'Swapossum', kind: 'Swap and match', noTime: true, noBack: true, retry: true, quick: true, unit: 'stall',
  keys: 'The arrow keys go from piece to piece. Enter picks one up, and then an arrow key swaps it that way. Enter twice sets off a helper.',
  goal: 'Percy the possum trades at the night market. Swap neighbors to line up three, and finish each stall\'s order before you\'re out of moves.',
  theme: { bg: '#2b1d4f', rise: '#443173', line: '#6a55a3', text: '#f7f1ff', dim: '#cfc2ee', hot: '#ffb84d', ink: '#2b1d4f' }, art: '',
  rules: ['Swipe a piece to swap it with the one next to it, or tap one and then the other. A swap has to line up <b>three alike</b>.', 'The order hangs at the top: what to collect, wipe up, set free or bring down. The sign under Percy counts your moves. There\'s <b>no clock</b>, so take your time.', '<b>Four in a line</b> makes a <b>broom</b> that sweeps along that line. <b>Four in a square</b> makes a <b>moth</b> that flies to something you need.', '<b>An L or a T</b> of five makes <b>popcorn</b> that pops everything around it. <b>Five in a line</b> makes a <b>lantern</b>: swap it with a piece to take all of that kind.', 'Tap a helper twice to set it off, or swap it with any neighbor. <b>Two helpers</b> swapped together do something bigger.', 'Trade on top of <b>syrup</b> to wipe it up, and next to <b>jars</b> and <b>crates</b> to open them. A piece in a <b>web</b> can\'t be moved until it\'s lined up. <b>Ivy</b> grows with every move that doesn\'t cut some.', 'Baby possums climb down when they reach the <b>bottom</b>.', '<b>The Night Market</b><br>Eighty stalls on eight streets, and each street has something new. Moves you have left are worth stars. Stuck? You can go up to two stalls ahead.'],
  levels: { trail: { name: 'The Night Market', info: 'Eighty stalls on eight streets', stages: true, last: 80, ahead: 2 }, calm: { name: 'Just for fun', head: 'A new stall every time', info: 'As many moves as you like', little: true }, easy: { name: 'Easy', info: 'Moves to spare' }, medium: { name: 'Medium', info: 'Think before you swap' }, hard: { name: 'Hard', info: 'Six kinds, and no move to waste' }, expert: { name: 'Expert', info: 'Make helpers, and use them well' }, master: { name: 'Master', info: 'Big orders, and hardly enough moves' } },
  make, start, won, lost, view, hint, land: c => STREETS[c], shades: c => [LOOK[c % 8][0], '#fff3d6'], stars: starsFor, rate: (p, s) => [starsFor(p, s), p.moves ? starsFor(p, s) > 2 ? 'Quick work!' : `Finish with ${many(p.three, 'move')} left for three stars.` : ''],
  clock: () => '', extra: (p, s) => p.moves ? `The order is done, with ${left(p, s) ? many(left(p, s), 'move') : 'no moves'} left.` : `The order is done, in ${many(s.n, 'move')}.`,
  status: (p, s, G) => G && G.armed ? `Tap the ${TOOL[G.armed]} again to set it off, or swap it with a neighbor.` : !s.n && G && G.lv === 'trail' && TIPS[p.num] ? TIPS[p.num] : finished(s) ? 'Order done!' : `${todo(s)[0].toUpperCase()}${todo(s).slice(1)} to go. ${p.moves ? `${many(left(p, s), 'move')} left.` : 'Take all the time you like.'}`
});
const S_ = ZOG.get('swapossum'); S_.parts = { make, trail, start, play, moves, choose, trial, finished, value, copy, shape, groups, can, TRAIL, LV, hint, helper };
/** Writes a drawing down as svg, for the picture on the home screen. */
const written = (draw, x, y, z) => { let o = `<g transform="translate(${x} ${y}) scale(${z})" stroke-linecap="round" stroke-linejoin="round">`; const open = [0], k = { raw: true, save() { open.push(0); }, restore() { o += '</g>'.repeat(open.pop()); }, translate(x, y) { o += `<g transform="translate(${x} ${y})">`; open[open.length - 1]++; }, rotate(a) { o += `<g transform="rotate(${Math.round(a * 57.2958)})">`; open[open.length - 1]++; }, stroke(d) { o += `<path d="${d}" fill="none" stroke="${k.strokeStyle}" stroke-width="${k.lineWidth}"/>`; }, fill(d) { o += `<path d="${d}" fill="${k.fillStyle}"/>`; } }; draw(k); return o + '</g>'; };
S_.art = '<rect width="120" height="90" fill="#2b1d4f"/><g fill="#ffe9b0"><circle cx="12" cy="34" r=".9"/><circle cx="29" cy="27" r=".7"/><circle cx="92" cy="29" r=".9"/><circle cx="108" cy="38" r=".7"/><circle cx="20" cy="47" r=".6"/><circle cx="101" cy="49" r=".8"/></g>' + written(k => face(k, 0, true), 60, 38.5, 3.7) + '<path d="M0 57H120V90H0z" fill="#b9783a"/><path d="M0 57H120V60H0z" fill="#e0a868"/>' + [[3, 15], [1, 37.5], [0, 60], [2, 82.5], [5, 105]].map(([v, x]) => `<rect x="${x - 10}" y="62" width="20" height="17" rx="4" fill="#54408a"/>` + written(GOODS[v], x, 70.5, 1.6)).join('') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${i * 15} 0h15v12a7.500 7.500 0 0 1-15 0z" fill="${i % 2 ? '#fff3d6' : '#e8453c'}"/>`).join('');
}
