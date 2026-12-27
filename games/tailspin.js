/* Tailspin: a cube of cheese, crawling with mice. Spin it around and send them home one at a time, tails and all. */
{
const { shuffle, range, int, pick, many } = ZOG;
/* n = squares along each side, long = how long the mice are, tail and all, turn = how often a tail bends, round = corners a mouse runs around before it jumps off, bumps = how many bumped noses wake the cat,
   knot = how much they get in each other's way, room = how much to save room for more of them, mice = how many at least, share = which part of them is free to go on the average. Sneaky mice (sneak) don't come back when they bump into somebody. They stay where they are,
   so the order matters: fill = how full the cheese is, pulls = how many were pulled back into the way when it was made, need = how many have to move up first at least, give = moves allowed beyond the fewest,
   wits = how often somebody without a plan gets everyone home in time. */
const LV = {
  easy: { name: 'Easy', info: 'a small cheese, and the cat is out', n: 3, long: [2, 5], turn: .35, knot: 0, mice: 13, share: [.5, .7] },
  medium: { name: 'Medium', info: 'longer tails, and 5 bumps wake the cat', n: 4, long: [2, 8], turn: .4, bumps: 5, knot: 1, mice: 18, share: [.36, .48] },
  hard: { name: 'Hard', info: 'a big cheese, and 3 bumps wake the cat', n: 5, long: [2, 11], turn: .45, bumps: 3, knot: 3, mice: 25, share: [0, .3] },
  expert: { name: 'Expert', info: 'they run around one corner before they jump', n: 5, long: [2, 9], turn: .5, round: 1, bumps: 3, knot: 3, room: .4, mice: 19, share: [0, .24] },
  master: { name: 'Master', info: 'the biggest cheese, and a single bump wakes the cat', n: 6, long: [2, 10], turn: .5, round: 1, bumps: 1, knot: 3, room: .5, mice: 26, share: [0, .22] },
  sneak1: { name: 'Medium', info: '2 moves to spare', head: 'Sneaky mice stay where they bump', n: 3, long: [2, 5], turn: .4, sneak: true, fill: .8, knot: 1, pulls: 4, need: 1, give: 2, wits: [.3, .85] },
  sneak2: { name: 'Hard', info: 'a bigger cheese, 1 move to spare', n: 4, long: [3, 8], turn: .4, sneak: true, fill: .7, knot: 1, pulls: 6, need: 2, give: 1, wits: [.04, .35] },
  sneak3: { name: 'Expert', info: 'not one move to spare', n: 4, long: [2, 7], turn: .4, sneak: true, fill: .75, knot: 1, pulls: 9, need: 3, give: 0, wits: [0, .06] }
};
/* ---------- The cheese ---------- */
/* Six sides. Each has a way right (u), a way down (v) and a way out (w). Down on the screen is +y and toward you is +z. A square is side * n * n + y * n + x. Ways to run: 0 right, 1 down, 2 left, 3 up. */
const SIDE = [[[1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, 1]]].map(([u, v]) => ({ u, v, w: [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] }));
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], times = (a, k) => a.map(q => q * k), plus = (a, b) => a.map((q, i) => q + b[i]), same = (a, b) => dot3(a, b) > .99;
const RAYS = {}, way3 = (f, d) => times(d & 1 ? SIDE[f].v : SIDE[f].u, d < 2 ? 1 : -1), GRID = {};
/** Where you end up one step further on, and which way you're facing then: next[square * 4 + way] = square * 4 + way. */
function grid(n) {
  if (GRID[n]) return GRID[n]; const next = new Int16Array(6 * n * n * 4);
  for (let f = 0; f < 6; f++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let d = 0; d < 4; d++) {
    const X = x + [1, 0, -1, 0][d], Y = y + [0, 1, 0, -1][d], c = f * n * n + y * n + x; if (X >= 0 && Y >= 0 && X < n && Y < n) { next[c * 4 + d] = (f * n * n + Y * n + X) * 4 + d; continue; }
    const go = way3(f, d), g = SIDE.findIndex(q => same(q.w, go)), G = SIDE[g], at = plus(times(SIDE[f].u, (x + .5) / n * 2 - 1), times(SIDE[f].v, (y + .5) / n * 2 - 1)), spot = plus(plus(at, times(go, 1 - dot3(at, go))), times(SIDE[f].w, 1 - 1 / n)), on = times(SIDE[f].w, -1);
    const cell = q => Math.round((dot3(spot, q) + 1) * n / 2 - .5); next[c * 4 + d] = (g * n * n + cell(G.v) * n + cell(G.u)) * 4 + range(4).find(e => same(way3(g, e), on));
  }
  return GRID[n] = next;
}
/** The squares a mouse runs over from its nose until it jumps off, going around that many corners. */
function run(n, c, d, round) { const next = grid(n), nn = n * n, out = []; let q = c * 4 + d, left = round; for (;;) { const z = next[q]; if ((z >> 2) / nn < 0 || Math.floor((z >> 2) / nn) !== Math.floor((q >> 2) / nn)) { if (!left--) return { out, end: q & 3 }; } out.push(z >> 2); q = z; } }
/* A mouse is m[i] = { b: its squares from the tip of its tail to its nose, d: which way it faces }. Its track is those squares and then the ones it will run over. */
const known = new WeakMap();
function tracks(p) { let T = known.get(p); if (!T) known.set(p, T = p.m.map(([d, ...b]) => { const r = run(p.n, b[b.length - 1], d, p.round || 0); return { t: b.concat(r.out), long: b.length, end: r.end }; })); return T; }
/* State: o = how far each mouse has come along its track, or -1 once it's home, b = noses bumped, n = moves made. */
const start = p => ({ o: p.m.map(() => 0), b: 0, n: 0 }), won = (p, s) => s.o.every(o => o < 0), lost = (p, s) => p.bumps > 0 && s.b >= p.bumps;
/** Who sits on each square: -1 for nobody. */
function map(p, s) { const g = new Int8Array(6 * p.n * p.n).fill(-1); tracks(p).forEach((q, i) => { const o = s.o[i]; if (o >= 0) for (let k = 0; k < q.long; k++) g[q.t[o + k]] = i; }); return g; }
/** How many squares mouse i can run right now, and who's in the way: [steps, mouse], or [steps, -1] when it gets off. */
function reach(p, g, s, i) { const q = tracks(p)[i], from = s.o[i] + q.long; for (let k = from; k < q.t.length; k++) if (g[q.t[k]] >= 0) return [k - from, g[q.t[k]]]; return [q.t.length - from, -1]; }
const free = (p, s) => { const g = map(p, s); return range(p.m.length).filter(i => s.o[i] >= 0 && reach(p, g, s, i)[1] < 0); };
/** Send mouse i off. Says how far it got and who stopped it. */
function send(p, s, i) { const [k, by] = reach(p, map(p, s), s, i); if (by < 0) { s.o[i] = -1; s.n++; } else if (p.sneak) { if (k) { s.o[i] += k; s.n++; } } else { s.b++; s.n++; } return [k, by]; }

/* ---------- Making a board ---------- */
/** Puts a mouse with its nose on square c, facing d, and winds its tail back over empty squares, off its own way out (ray). */
function squeeze(r, V, g, [c, d, ray]) {
  const next = grid(V.n), b = [c], mine = new Set([c, ...ray]), most = V.long[0] + Math.floor(r() ** 1.5 * (V.long[1] - V.long[0] + 1)); let q = c * 4 + (d + 2) % 4; // the tail starts out straight behind it
  for (;;) { const z = next[q], e = z >> 2; if (g[e] >= 0 || mine.has(e)) break; b.unshift(e); mine.add(e); if (b.length >= most) break; const go = z & 3, L = [0, 1, 3].map(t => (go + t) % 4).filter(w => { const y = next[e * 4 + w] >> 2; return g[y] < 0 && !mine.has(y); }); if (!L.length) break; q = e * 4 + (L.includes(go) && r() > V.turn ? go : pick(r, L)); }
  return b.length < 2 ? null : { b, d, ray };
}
/** Everyone's a plain runner: the last to leave is put down first, and everyone after that has a clear way out. So whoever is free can always go, and there's no getting stuck.
    knot = how much each new mouse should stand in the way of the ones before it, which leaves fewer of them free at a time. room = how much to look out for squares where others can still be put down. */
function heap(r, V, knot, room) {
  const n = V.n, g = new Int8Array(6 * n * n).fill(-1), M = [], next = grid(n), rays = RAYS[n + '/' + (V.round || 0)] = RAYS[n + '/' + (V.round || 0)] || range(g.length * 4).map(q => run(n, q >> 2, q & 3, V.round || 0).out); let open = [];
  const heads = () => { const L = []; for (let q = 0; q < rays.length; q++) if (g[q >> 2] < 0 && g[next[(q & ~3) + (q + 2) % 4] >> 2] < 0 && !rays[q].includes(q >> 2) && rays[q].every(c => g[c] < 0)) L.push(q); return L; };
  for (;;) {
    const H = heads(); if (!H.length || M.length > 120) return M; const L = [];
    for (let k = 0; k < 70; k++) { const h = pick(r, H), q = squeeze(r, V, g, [h >> 2, h & 3, rays[h]]); if (!q) continue; let shut = 0; for (const o of open) if (o.ray.some(c => q.b.includes(c))) shut++; L.push([Math.min(shut, 3) * knot + r() * 3 + (q.ray.length ? 0 : -2) - (q.b.length < 3 ? 1 : 0), q]); }
    if (!L.length) return M; L.sort((a, b) => b[0] - a[0]); let best = L[0][1], top = -1e9; if (room) for (const [v, q] of L.slice(0, 12)) { q.b.forEach(c => { g[c] = 0; }); const left = new Set(heads().map(h => h >> 2)).size + q.b.length, w = v + left * room; q.b.forEach(c => { g[c] = -1; }); if (w > top) { top = w; best = q; } }
    best.b.forEach(c => { g[c] = M.length; }); open = open.filter(o => !o.ray.some(c => best.b.includes(c))); open.push(best); M.push(best);
  }
}
/** For sneaky mice the board is made backwards, from an empty cheese to a full one. Each step either puts down somebody who can leave, or pulls somebody who's standing right behind another mouse back over empty squares,
    preferably into the way of someone who could leave until then. Played forwards, that mouse has to move up before the others can go. */
function tangle(r, V, knot, pulls) {
  const n = V.n, g = new Int8Array(6 * n * n).fill(-1), M = [], next = grid(n); let open = [], done = 0; const block = b => { const was = open.length; open = open.filter(o => !o.ray.some(c => b.includes(c))); return was - open.length; }, most = V.fill * g.length; let full = 0;
  const pull = () => {
    let best = null, top = 0; M.forEach((q, i) => {
      if (!q.ray.length || g[q.ray[0]] < 0) return; const straight = []; for (let k = q.b.length - 1; k > 0; k--) { if ([0, 1, 2, 3].every(d => next[q.b[k - 1] * 4 + d] !== q.b[k] * 4 + q.d) || q.b[k - 1] / n / n >> 0 !== q.b[k] / n / n >> 0) break; straight.push(q.b[k]); }
      for (let t = 0; t < 12 && straight.length; t++) { const tail = [], mine = new Set([...q.b, ...q.ray]), k = 1 + int(r, straight.length); let e = q.b[0]; while (tail.length < k) { const L = [0, 1, 2, 3].map(d => next[e * 4 + d] >> 2).filter(c => g[c] < 0 && !mine.has(c)); if (!L.length) break; e = pick(r, L); tail.unshift(e); mine.add(e); } if (!tail.length) continue; const hit = open.filter(o => o.ray.some(c => tail.includes(c))).length, v = hit + r() * .5; if (hit && v > top) { top = v; best = { i, tail }; } }
    }); if (!best) return false; const q = M[best.i], k = best.tail.length, gone = q.b.slice(-k); gone.forEach(c => { g[c] = -1; }); best.tail.forEach(c => { g[c] = best.i; }); q.b = best.tail.concat(q.b.slice(0, -k)); q.ray = gone.concat(q.ray); block(best.tail); return true;
  };
  for (;;) {
    if (done < pulls && M.length > 3 && r() < .5 && pull()) { done++; continue; } if (full >= most && (done >= pulls || r() < .1)) break;
    const heads = []; for (let c = 0; c < g.length; c++) if (g[c] < 0) for (let d = 0; d < 4; d++) { if (g[next[c * 4 + (d + 2) % 4] >> 2] >= 0) continue; const ray = run(n, c, d, 0).out; if (ray.every(q => g[q] < 0)) heads.push([c, d, ray]); } if (!heads.length) break; let best = null, top = -1e9;
    for (let k = 0; k < 40; k++) { const q = squeeze(r, V, g, pick(r, heads)); if (!q) continue; const shut = open.filter(o => o.ray.some(c => q.b.includes(c))).length, v = Math.min(shut, 3) * knot + r() * 3 + (q.ray.length ? 0 : -3); if (v > top) { top = v; best = q; } } if (!best) break;
    best.b.forEach(c => { g[c] = M.length; }); full += best.b.length; block(best.b); open.push(best); M.push(best);
  } return M;
}
const keyOf = s => s.o.join();
/* Every spot of every mouse has a number of its own, so that adding them up tells one position from another. */
const TAGS = (() => { const r = ZOG.rng(20261), a = new Float64Array(64 * 32); for (let i = 0; i < a.length; i++) a[i] = Math.floor(r() * 2 ** 32) * 2 ** 15 + Math.floor(r() * 2 ** 15); return a; })();
/** The fewest times somebody has to stop on the way for everyone to get home from here, up to most. Gives the moves, null when there's no way, or undefined when that's too much to look through. note = where an earlier search from the same spot left off. */
function solve(p, s0, most = 99, cap = 60000, note = { k: 0, looked: 0 }) {
  const T = tracks(p), M = T.length, { own, ahead, z } = masks(p); let looked = note.looked, key = 0; const whole = s0.o.reduce((a, o, i) => a + (o >= 0 ? T[i].t.length - T[i].long : 0), 0), o = Int8Array.from(s0.o), g = map(p, s0), grown = a => { const b = new Int8Array(a.length * 2); b.set(a); return b; };
  let by = new Int8Array(M * 64), far = new Int8Array(M * 64); // what everybody can do, one row for each step of the way
  /** Could mouse i, where it is now, be in anybody's way? */
  const inWay = i => { const a = own[i], x = o[i] * z; for (let j = 0; j < M; j++) { if (j === i || o[j] < 0) continue; const b = ahead[j], y = o[j] * z; for (let k = 0; k < z; k++) if (a[x + k] & b[y + k]) return true; } return false; };
  for (let i = 0; i < M; i++) if (o[i] >= 0) key += TAGS[i * 32 + o[i]];
  for (let k = note.k; k <= Math.min(most, whole); k++) {
    const seen = new Map(), way = []; let cut = false;
    /** Move mouse i (by steps, or off if nobody's there), look on from there, and put it back. */
    const step = (i, by, far, left) => { const q = T[i], was = o[i], old = key; key -= TAGS[i * 32 + was]; for (let u = 0; u < q.long; u++) g[q.t[was + u]] = -1; if (by < 0) o[i] = -1; else { o[i] = was + far; key += TAGS[i * 32 + was + far]; for (let u = 0; u < q.long; u++) g[q.t[was + far + u]] = i; } way.push(i); if (dig(left)) return true; way.pop(); key = old; if (by >= 0) for (let u = 0; u < q.long; u++) g[q.t[was + far + u]] = -1; o[i] = was; for (let u = 0; u < q.long; u++) g[q.t[was + u]] = i; return false; };
    const dig = left => {
      const at = way.length * M; let some = false, all = true; if (at + M > by.length) { by = grown(by); far = grown(far); }
      // whoever can leave and could never stop anybody else goes right away
      for (let i = 0; i < M; i++) { const u0 = o[i]; if (u0 < 0) continue; all = false; const t = T[i].t, n = t.length, from = u0 + T[i].long; let u = from; while (u < n && g[t[u]] < 0) u++; far[at + i] = u - from; if (u < n) by[at + i] = g[t[u]]; else { by[at + i] = -1; some = true; if (!inWay(i)) return step(i, -1, 0, left); } }
      if (all) return true; const me = key; if ((seen.get(me) ?? -1) >= left) return false; seen.set(me, left); if (++looked > cap) return false;
      if (some) for (let i = 0; i < M; i++) if (o[i] >= 0 && by[at + i] < 0 && step(i, -1, 0, left)) return true;
      for (let i = 0; i < M; i++) if (o[i] >= 0 && by[at + i] >= 0 && far[at + i] > 0) { if (!left) { cut = true; continue; } if (step(i, by[at + i], far[at + i], left - 1)) return true; }
      return false;
    };
    if (dig(k)) return way.slice(); if (looked > cap) return undefined; if (!cut) return null; note.k = k + 1; note.looked = looked;
  }
  return null;
}
/* For the search above, squares are bits: own = the ones a mouse sits on, and ahead = the ones it still has to cross, both for every spot along its track. */
const bitsOf = new WeakMap();
function masks(p) {
  let B = bitsOf.get(p); if (B && B.m === p.m) return B; const T = tracks(p), z = Math.ceil(6 * p.n * p.n / 32), put = (a, x, c) => { a[x + (c >> 5)] |= 1 << (c & 31); };
  B = { m: p.m, z, own: [], ahead: [] }; for (const q of T) { const n = q.t.length - q.long + 1, own = new Int32Array(n * z), ahead = new Int32Array(n * z); for (let o = 0; o < n; o++) q.t.forEach((c, k) => { if (k >= o && k < o + q.long) put(own, o * z, c); if (k >= o + q.long) put(ahead, o * z, c); }); B.own.push(own); B.ahead.push(ahead); }
  bitsOf.set(p, B); return B;
}
/** Somebody without a plan: sends home whoever can go, and otherwise has a random mouse move up. Says how many moves it took, or 0 if they got stuck. */
function wander(p, r) { const s = start(p); for (;;) { const F = free(p, s); if (F.length) send(p, s, pick(r, F)); else { const g = map(p, s), L = range(p.m.length).filter(i => { if (s.o[i] < 0) return false; const [k, by] = reach(p, g, s, i); return k > 0 || by < 0; }); if (!L.length) return won(p, s) && !(s.n > p.max) ? s.n : 0; if (p.max && s.n >= p.max) return 0; send(p, s, pick(r, L)); } } }

const HUE = [0, 1, 3, 4, 6, 7, 8, 10, 11], CALL = { 0: 'red', 1: 'blue', 3: 'green', 4: 'purple', 6: 'teal', 7: 'pink', 8: 'brown', 10: 'navy', 11: 'white' };
/** Mice that touch each other get different colors. */
function dye(r, n, M) { const g = new Map(), next = grid(n), out = []; M.forEach((q, i) => q.b.forEach(c => g.set(c, i))); M.forEach((q, i) => { const near = new Set(q.b.flatMap(c => [0, 1, 2, 3].map(d => out[g.get(next[c * 4 + d] >> 2)]))), L = HUE.filter(h => !near.has(h)), use = h => out.filter(o => o === h).length; const all = shuffle(r, L.length ? L.slice() : HUE.slice()); out[i] = all.sort((a, b) => use(a) - use(b))[0]; }); return out; }
/** Which part of the mice is free to go, on the average, if they leave in some order or other. */
function ease(p, r) { const s = start(p), all = p.m.length; let sum = 0; for (let left = all; left; left--) { const F = free(p, s); sum += F.length / left; send(p, s, pick(r, F)); } return sum / all; }
async function make(r, level, breathe) {
  const V = LV[level], p = { n: V.n }; if (V.round) p.round = V.round; if (V.bumps) p.bumps = V.bumps; const put = M => Object.assign(p, { m: shuffle(r, M.map(q => [q.d, ...q.b])) });
  if (!V.sneak) { const M = heap(r, V, V.knot, V.room); await breathe(); if (M.length < V.mice) return null; put(M); known.delete(p); const e = (ease(p, r) + ease(p, r)) / 2; if (e < V.share[0] || e > V.share[1]) return null; }
  else {
    p.sneak = true; put(tangle(r, V, V.knot, V.pulls)); known.delete(p); await breathe(); const s = start(p), note = { k: 0, looked: 0 }; if (solve(p, s, V.need - 1, 20000, note) !== null) return null; await breathe(); const way = solve(p, s, 99, 20000, note); if (!way) return null; p.max = way.length + V.give; p.way = way;
    const T = 200; let got = 0; for (let i = 0; i < T; i++) { if (wander(p, r)) got++; if (i % 20 === 0) await breathe(); if (got / T > V.wits[1] || (got + T - i - 1) / T < V.wits[0]) return null; }
  }
  p.hue = dye(r, p.n, p.m.map(([, ...b]) => ({ b }))); return p;
}
/* The way home that's already known, so that one hint follows on from the last. */
const plans = new WeakMap(), exact = s => s.o.join() + '/' + s.n;
function next(p, s) {
  let K = plans.get(p); const learn = (q, W) => { q = { o: q.o.slice(), b: 0, n: q.n }; for (const i of W) { K.set(exact(q), i); send(p, q, i); } }; if (!K) { plans.set(p, K = new Map()); learn(start(p), p.way); }
  const k = exact(s); if (!K.has(k)) { const W = solve(p, s, p.max - s.n - s.o.filter(o => o >= 0).length, 400000); if (W && W.length) learn(s, W); else K.set(k, W === undefined ? -2 : -1); } return K.get(k); // -1: there's no way, -2: too much to look through
}

/* ---------- How it looks ---------- */
const E = Math.PI * 2, mice = n => n === 1 ? '1 mouse' : `${n} mice`, DEEP = { 0: '#8f1f1a', 1: '#1c4c8c', 3: '#1d6432', 4: '#56297f', 6: '#0c6a72', 7: '#b83c74', 8: '#4a2a12', 10: '#1b2140', 11: '#8c8471' }, SKIN = c => c === 11 ? '#f8f3e6' : ZOG.HUES[c];
const blob = (k, x, y, a, b, col, t = 0) => { k.fillStyle = col; k.beginPath(); k.ellipse(x, y, a, b, t, 0, E); k.fill(); };
const turnBy = (R, axis, a) => { const [x, y, z] = axis, c = Math.cos(a), s = Math.sin(a), t = 1 - c, Q = [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; return Q.map(q => [0, 1, 2].map(j => q[0] * R[0][j] + q[1] * R[1][j] + q[2] * R[2][j])); };
const at3 = (R, v) => R.map(q => dot3(q, v)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Rows at right angles again after a lot of turning. */
const tidy = R => { const n = v => times(v, 1 / Math.sqrt(dot3(v, v))), a = n(R[0]), b = n(plus(R[1], times(a, -dot3(a, R[1])))); return [a, b, cross(a, b)]; };
const FRONT = () => turnBy(turnBy([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 1, 0], -.62), [1, 0, 0], -.5), STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]], LIFT = .06, SHINE = 'rgba(255,255,255,.35)';
/** The part of mouse track q between two points along it (0 is the middle of its first square), cut up by side: { f, pts, end } in squares. Past the last square it goes straight on into the air. tall = how far things stick out, so that the pieces meet at the corners. */
function strips(n, q, from, to, tall) {
  const nn = n * n, last = q.t.length - 1, side = c => Math.floor(c / nn), mid = c => [c % n + .5, Math.floor(c % nn / n) + .5], out = []; let cur = null;
  const put = (f, pt) => { if (!cur || cur.f !== f) out.push(cur = { f, pts: [] }); cur.pts.push(pt); }, way = (c, e) => [0, 1, 2, 3].find(d => grid(n)[c * 4 + d] >> 2 === e), over = (c, d, k) => plus(mid(c), times(STEPS[d], k));
  const at = u => { const i = Math.max(0, Math.floor(u)), k = u - i, c = q.t[Math.min(i, last)]; if (i >= last) return [side(c), over(c, q.end, u - last)]; const e = q.t[i + 1]; if (side(e) === side(c)) { const a = mid(c), b = mid(e); return [side(c), [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]]; } return k <= .5 ? [side(c), over(c, way(c, e), k)] : [side(e), over(e, way(e, c), 1 - k)]; };
  put(...at(from)); for (let i = Math.floor(from) + 1; i <= Math.min(last, Math.ceil(to)); i++) { const a = q.t[i - 1], b = q.t[i], j = i - .5; if (side(a) !== side(b) && j > from && j < to) { put(side(a), over(a, way(a, b), .5 + tall)); put(side(b), over(b, way(b, a), .5 + tall)); } if (i < to) put(...at(i)); }
  put(...at(to)); cur.end = true; const u = Math.min(to, last - 1e-6), i = Math.max(0, Math.floor(u)), a = q.t[i], b = q.t[Math.min(i + 1, last)]; cur.way = to >= last || a === b ? q.end : side(a) === side(b) || u - i <= .5 ? way(a, b) : (way(b, a) + 2) % 4; return out;
}
const line = (k, pts, w, col) => { k.strokeStyle = col; k.lineWidth = w; k.beginPath(); pts.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.stroke(); };
/** The same mouse in a single color, for its thickness. */
function shade(k, z, col) { k.lineCap = k.lineJoin = 'round'; line(k, z.pts, .4, col); if (!z.end) return; const [x, y] = z.pts[z.pts.length - 1]; k.save(); k.translate(x, y); k.rotate(z.way * Math.PI / 2); lump(k, col); k.restore(); }
function lump(k, col) { blob(k, -.02, .3, .2, .19, col); blob(k, -.02, -.3, .2, .19, col); blob(k, -.1, 0, .35, .36, col); blob(k, .15, 0, .36, .22, col); }
/** Draws one side's worth of a mouse, 1 per square: its tail, and the mouse itself if its nose is here. mood: 0 awake, 1 dizzy. */
function draws(k, z, hue, mood, glow) {
  const a = SKIN(hue), b = DEEP[hue]; k.lineCap = k.lineJoin = 'round'; if (glow) { line(k, z.pts, .72, glow); if (z.end) { const [x, y] = z.pts[z.pts.length - 1]; blob(k, x, y, .58, .5, glow, z.way * Math.PI / 2); } }
  line(k, z.pts, .4, b); line(k, z.pts, .28, a); line(k, z.pts, .07, SHINE); if (!z.end) return; const [x, y] = z.pts[z.pts.length - 1]; k.save(); k.translate(x, y); k.rotate(z.way * Math.PI / 2); snout(k, hue, mood); k.restore();
}
/** The mouse without its tail, its nose to the right. */
function snout(k, hue, mood) {
  const a = SKIN(hue), b = DEEP[hue]; k.lineCap = k.lineJoin = 'round';
  const body = (g, col) => { k.fillStyle = col; k.beginPath(); k.moveTo(.49 + g, 0); k.bezierCurveTo(.36 + g, -.2 - g, .16, -.33 - g, -.1, -.33 - g); k.bezierCurveTo(-.5 - g, -.33 - g, -.5 - g, .33 + g, -.1, .33 + g); k.bezierCurveTo(.16, .33 + g, .36 + g, .2 + g, .49 + g, 0); k.fill(); };
  for (const e of [-1, 1]) blob(k, -.02, e * .3, .2, .19, b); body(.05, b); for (const e of [-1, 1]) { blob(k, -.02, e * .3, .15, .14, a); blob(k, 0, e * .3, .09, .085, hue === 7 ? '#ffe0ec' : '#ffb3c7'); } body(0, a); blob(k, -.14, 0, .2, .17, 'rgba(255,255,255,.2)');
  k.lineWidth = .025; k.strokeStyle = b; for (const e of [-1, 1]) for (const [u, v] of [[.42, .3], [.32, .34]]) { k.beginPath(); k.moveTo(.36, e * .06); k.lineTo(u, e * v); k.stroke(); }
  blob(k, .47, 0, .075, .075, '#ff7fa0'); for (const e of [-1, 1]) { blob(k, .2, e * .14, .075, .075, '#fff'); if (mood) { k.strokeStyle = '#1d1426'; k.lineWidth = .035; k.beginPath(); k.moveTo(.15, e * .14 - .05); k.lineTo(.25, e * .14 + .05); k.moveTo(.25, e * .14 - .05); k.lineTo(.15, e * .14 + .05); k.stroke(); } else blob(k, .22, e * .14, .048, .048, '#1d1426'); }
}
/** The cat, 4 wide, lying on the table with its feet at 0. up = how awake it is: 0 asleep, .5 one ear up, 1 wide awake. */
function cat(k, up, t) {
  const F = '#4b4458', D = '#332d40', L = '#6a6179', breath = up < 1 ? Math.sin(t / 900) * .03 : 0; k.lineCap = k.lineJoin = 'round'; blob(k, 0, .02, 2, .16, 'rgba(0,0,0,.25)');
  k.strokeStyle = D; k.lineWidth = .34; k.beginPath(); k.moveTo(1.35, -.35); k.bezierCurveTo(2.2, -.3, 2.1, .02, .7, -.12); k.stroke(); k.fillStyle = F; k.beginPath(); k.moveTo(-1.2, 0); k.bezierCurveTo(-1.5, -1.1 - breath, -.4, -1.5 - breath, .5, -1.32 - breath); k.bezierCurveTo(1.5, -1.15 - breath, 1.95, -.3, 1.45, 0); k.closePath(); k.fill();
  k.strokeStyle = D; k.lineWidth = .09; for (const x of [.3, .65, 1]) { k.beginPath(); k.moveTo(x, -1.27 - breath + (x - .3) * .2); k.quadraticCurveTo(x + .12, -1, x + .02, -.75); k.stroke(); } blob(k, .3, -.09, .42, .13, L);
  k.save(); k.translate(-1.05, up === 1 ? -1.25 : -.55); for (const e of [-1, 1]) { const lift = up && (up === 1 || e < 0) ? .16 : 0; k.fillStyle = F; k.beginPath(); k.moveTo(e * .1, -.42); k.lineTo(e * .46, -.74 - lift); k.lineTo(e * .6, -.16); k.closePath(); k.fill(); k.fillStyle = '#e58aa5'; k.beginPath(); k.moveTo(e * .24, -.42); k.lineTo(e * .44, -.6 - lift); k.lineTo(e * .5, -.26); k.closePath(); k.fill(); }
  if (up === 1) { k.fillStyle = F; k.beginPath(); k.moveTo(-.4, .2); k.lineTo(-.45, 1.2); k.lineTo(.7, 1.2); k.lineTo(.42, .2); k.fill(); blob(k, -.2, 1.16, .3, .12, L); } blob(k, 0, 0, .64, .5, F); blob(k, 0, .17, .3, .2, L);
  k.strokeStyle = '#f7d774'; k.lineWidth = .06; for (const e of [-1, 1]) { if (up === 1) { blob(k, e * .27, -.06, .17, .18, '#ffe14d'); blob(k, e * .27, -.05, .05, .15, '#15101f'); } else if (up && e < 0) { blob(k, e * .27, -.03, .13, .07, '#ffe14d'); blob(k, e * .27, -.03, .035, .07, '#15101f'); } else { k.strokeStyle = '#1f1a2a'; k.beginPath(); k.arc(e * .27, -.1, .13, .15 * Math.PI, .85 * Math.PI); k.stroke(); } }
  k.fillStyle = '#e58aa5'; k.beginPath(); k.moveTo(-.07, .08); k.lineTo(.07, .08); k.lineTo(0, .16); k.fill(); k.strokeStyle = '#1f1a2a'; k.lineWidth = .035; k.beginPath(); k.moveTo(-.1, .24); k.quadraticCurveTo(-.05, .28, 0, .18); k.quadraticCurveTo(.05, .28, .1, .24); k.stroke(); for (const e of [-1, 1]) for (const q of [.1, .2]) { k.strokeStyle = 'rgba(255,255,255,.45)'; k.lineWidth = .025; k.beginPath(); k.moveTo(e * .2, q + .03); k.lineTo(e * .72, q * 1.7 - .06); k.stroke(); } k.restore();
}
const next1 = (p, s, G) => { // plain mice: any that's free will do, so pick the one that's easiest to see
  const F = free(p, s), R = G && G.turn || FRONT(), T = tracks(p), z = i => at3(R, SIDE[Math.floor(T[i].t[T[i].long - 1] / p.n / p.n)].w)[2]; return F.sort((a, b) => z(b) - z(a))[0];
};

ZOG.add({
  id: 'tailspin', name: 'Tailspin', kind: 'Spinning cube', unit: 'cheese', room: true, retry: true,
  goal: 'The cheese is crawling with mice, and their tails are in one big tangle. Spin it around and send everyone home.',
  theme: { bg: '#2f62a8', rise: '#3d74c0', line: '#76a3e0', text: '#fffaf0', dim: '#dce9fb', hot: '#ffd84a', ink: '#1c2f52' },
  art: `<rect width="120" height="90" fill="#3d74c0"/><path d="M0 76h120v14H0z" fill="#fbf3e6"/><path d="M0 76h15v14H0zM30 76h15v14H30zM60 76h15v14H60zM90 76h15v14H90z" fill="#d63a45" opacity=".55"/><g transform="translate(-14.4 -12.6) scale(1.24)"><path d="M60 40L87 29L60 18L33 29z" fill="#f7c640"/><path d="M60 40L33 29L33 60L60 71z" fill="#e8b033"/><path d="M60 40L87 29L87 60L60 71z" fill="#c2851d"/><ellipse cx="38.4" cy="55.4" rx="3.4" ry="4.6" fill="#c98a1b" transform="rotate(0 38.4 55.4)"/><ellipse cx="66.8" cy="62.7" rx="2.8" ry="4" fill="#9c6410" transform="rotate(0 66.8 62.7)"/><ellipse cx="81.6" cy="38.0" rx="2.4" ry="3.4" fill="#9c6410" transform="rotate(0 81.6 38.0)"/><ellipse cx="59.5" cy="23.9" rx="4.6" ry="2" fill="#dc9d28" transform="rotate(0 59.5 23.9)"/><path d="M83.0 47.7L71.3 52.4L60.0 55.5L48.7 50.9" fill="none" stroke="#8f1f1a" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M83.0 47.7L71.3 52.4L60.0 55.5L48.7 50.9" fill="none" stroke="#e8453c" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(46.0 49.8) rotate(202)"><g fill="#8f1f1a"><circle cx="-1" cy="-5" r="3.9"/><circle cx="-1" cy="5" r="3.9"/><path d="M10 0C7 -5 3 -6.8 -2 -6.8 -10 -6.8 -10 6.8 -2 6.8 3 6.8 7 5 10 0z"/></g><g fill="#e8453c"><circle cx="-1" cy="-5" r="2.9"/><circle cx="-1" cy="5" r="2.9"/><path d="M9 0C6 -4 2.5 -5.8 -2 -5.8 -9 -5.8 -9 5.8 -2 5.8 2.5 5.8 6 4 9 0z"/></g><g fill="#ffb3c7"><circle cx="-.6" cy="-5" r="1.7"/><circle cx="-.6" cy="5" r="1.7"/></g><circle cx="9.3" cy="0" r="1.6" fill="#ff7fa0"/><g fill="#fff"><circle cx="3.6" cy="-2.7" r="1.6"/><circle cx="3.6" cy="2.7" r="1.6"/></g><g fill="#1d1426"><circle cx="4" cy="-2.7" r="1"/><circle cx="4" cy="2.7" r="1"/></g></g><path d="M61.4 35.0L74.0 29.9L62.7 25.3" fill="none" stroke="#0c6a72" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M61.4 35.0L74.0 29.9L62.7 25.3" fill="none" stroke="#25b8c4" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(62.7 34.5) rotate(158)"><g fill="#0c6a72"><circle cx="-1" cy="-5" r="3.9"/><circle cx="-1" cy="5" r="3.9"/><path d="M10 0C7 -5 3 -6.8 -2 -6.8 -10 -6.8 -10 6.8 -2 6.8 3 6.8 7 5 10 0z"/></g><g fill="#25b8c4"><circle cx="-1" cy="-5" r="2.9"/><circle cx="-1" cy="5" r="2.9"/><path d="M9 0C6 -4 2.5 -5.8 -2 -5.8 -9 -5.8 -9 5.8 -2 5.8 2.5 5.8 6 4 9 0z"/></g><g fill="#ffb3c7"><circle cx="-.6" cy="-5" r="1.7"/><circle cx="-.6" cy="5" r="1.7"/></g><circle cx="9.3" cy="0" r="1.6" fill="#ff7fa0"/><g fill="#fff"><circle cx="3.6" cy="-2.7" r="1.6"/><circle cx="3.6" cy="2.7" r="1.6"/></g><g fill="#1d1426"><circle cx="4" cy="-2.7" r="1"/><circle cx="4" cy="2.7" r="1"/></g></g><path d="M38.4 32.8L38.4 44.2" fill="none" stroke="#56297f" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M38.4 32.8L38.4 44.2" fill="none" stroke="#9a5bd0" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  keys: 'Arrow keys or WASD spin the cheese.',
  rules: ['Drag to spin the cheese. There are mice on all six sides.', 'Tap a mouse or its tail, and it runs the way its <b>nose</b> points until it jumps off the edge. Its whole tail slides out behind it.', 'It can only leave if there\'s nobody in its way: no mouse, and no tail. Otherwise it bumps its nose and goes back.', 'On most levels a cat is asleep next to the cheese. <b>Too many bumps</b> wake it up, and then the party is over.', 'On <b>Expert</b> and <b>Master</b>, mice run around one corner and over the next side before they jump off, so look there too.', '<b>Sneaky mice</b> don\'t go back when they bump into somebody. They stay where they stopped. Often someone has to move up before the others can leave, and you only have so many moves.', 'Everyone can always get home.'],
  tags: ['Sneaky'], levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, noUndo: v.bumps > 0 }])), make, start, won,
  lost: (p, s) => lost(p, s) && `The cat woke up! ${mice(s.o.filter(o => o >= 0).length)} still had to get home.`,
  extra: (p, s) => p.max ? s.n === p.max ? 'Everyone got home with your very last move.' : `Everyone got home, with ${many(p.max - s.n, 'move')} to spare.` : s.b ? `All ${p.m.length} mice got home, with ${many(s.b, 'bumped nose')}.` : `All ${p.m.length} mice got home without a single bump!`,
  status(p, s, G) {
    if (G && G.say) return G.say; const left = s.o.filter(o => o >= 0).length, k = p.bumps - s.b; if (p.max) return s.n >= p.max ? 'You\'re out of moves. Undo a few and try another way.' : `${many(p.max - s.n, 'move')} left, and ${mice(left)} to send home.`;
    if (!s.n) return `Drag to spin the cheese. Tap a mouse to send it home${p.round ? ', around one corner' : ''}.`; return `${mice(left)} to send home.${p.bumps ? k === 1 ? ' One more bump wakes the cat!' : ` ${k} more bumps wake the cat.` : ''}`;
  },
  hint(p, s, G) {
    if (!p.sneak) { const i = next1(p, s, G); return { m: i, label: 'Send it home', text: `Nobody is in the way of this ${CALL[p.hue[i]]} mouse.`, act: s => { send(p, s, i); } }; }
    if (s.n >= p.max) return { text: 'You\'re out of moves. Undo a few and try another way.', lost: true }; const i = next(p, s); if (i < 0) return { text: `${i < -1 ? 'I can\'t find a' : 'There\'s no'} way to get everyone home with ${many(p.max - s.n, 'move')} left. Undo a few and try another way.`, lost: true };
    const off = reach(p, map(p, s), s, i)[1] < 0; return { m: i, label: off ? 'Send it home' : 'Move it up', text: off ? `This ${CALL[p.hue[i]]} mouse can go home now.` : `This ${CALL[p.hue[i]]} mouse can't leave yet, but its tail is in the way. Move it up.`, act: s => { send(p, s, i); } };
  },
  view(G) {
    const { p } = G, n = p.n, nn = n * n, T = tracks(p), wide = G.tall && G.tall < .82, W = wide ? Math.max(13, Math.min(21, 10.6 / G.tall)) : 10, H = wide ? 10.6 : ZOG.filled(G, 10, 11.6, 14.5, 13), beast = p.bumps > 0, S = wide ? 2.85 : 2.74, CX = wide && beast ? W / 2 - 1.6 : W / 2, TABLE = wide ? 9 : H - 1.9, CY = wide ? 4.75 : TABLE / 2 + .05, TALL = .15, now = () => at || performance.now(); let at = 0;
    if (!G.turn) G.turn = FRONT(); let R = G.turn, raf = 0, waiting = false, glide = null, coast = null, grab = null, prev = G.s.o.slice(), bumps = G.s.b, acts = [], puffs = [], hinted = -1, looks = 0; const seen = f => at3(R, SIDE[f].w)[2], headSide = i => Math.floor(T[i].t[Math.max(0, G.s.o[i]) + T[i].long - 1] / nn), quiet = ZOG.still;
    /* The table never changes and the cat only breathes, so they get canvases of their own. That way the cheese is only drawn again while it's moving. */
    const table = c => {
      const h = H - TABLE; c.clearRect(0, 0, W, H); c.save(); c.beginPath(); c.roundRect(0, TABLE, W, h, .35); c.clip(); c.fillStyle = '#fbf3e6'; c.fillRect(0, TABLE, W, h); c.fillStyle = 'rgba(214,58,69,.42)'; for (let x = -1; x < W + 1; x += 1.2) { c.beginPath(); c.moveTo(W / 2 + (x - W / 2) * .82, TABLE); c.lineTo(W / 2 + (x + .6 - W / 2) * .82, TABLE); c.lineTo(W / 2 + (x + .6 - W / 2) * 1.15, H); c.lineTo(W / 2 + (x - W / 2) * 1.15, H); c.fill(); } for (let i = 0; i < 6; i++) { const a = TABLE + h * (i / 3) ** 1.4 * .9, b = TABLE + h * ((i + .5) / 3) ** 1.4 * .9; c.fillRect(0, a, W, b - a); } c.restore();
      blob(c, CX, TABLE + .42, 3.9, .5, 'rgba(60,20,20,.25)'); blob(c, CX, TABLE + .3, 3.8, .46, '#cfd9e6'); blob(c, CX, TABLE + .24, 3.7, .42, '#ffffff'); blob(c, CX, TABLE + .24, 2.9, .3, '#dfe7f0'); blob(c, CX, TABLE + .24, 2.4, .22, 'rgba(40,50,80,.28)');
    }, X = W - 2.55, Y = H - (wide ? .35 : .3), ZOO = [W - 4.9, H - 4.3, 4.9, 4.3];
    const nap = c => {
      const t = now(), s = G.s, k = lost(p, s) ? 1 : t - looks < 900 ? .5 : 0; c.clearRect(...ZOO); c.save(); c.translate(X, Y); c.scale(.92, .92); cat(c, k, t); c.restore();
      if (!k) for (let i = 0; i < Math.min(p.bumps - s.b, 5); i++) { const u = quiet() ? 0 : Math.sin(t / 700 + i) * .06; ZOG.caption(c, 'Z', X - .15 + i * .42, Y - 1.55 - i * .3 + u, .42 + i * .07, '#fff', '#1c2f52'); } if (k === 1) ZOG.caption(c, '!', X - .15, Y - 2.6, .9, '#ffd84a', '#1c2f52');
    };
    /* Each side is kept ready as a few shapes to fill in: the holes in the cheese, the tails, and where the mice are. They're only made again when something on that side changes. */
    const UNDER = '#7a4312', oval = (d, x, y, a, b) => { d.moveTo(x + a, y); d.ellipse(x, y, a, b, 0, 0, E); }, faces = range(6).map(() => ({ sig: '' })), holes = range(6 * nn).map(c => { const r = Math.abs(Math.sin(c * 91.7 + p.num * 3.1)); return [.26 + r * .16, (r * 7 % 1 - .5) * .16, (r * 13 % 1 - .5) * .16]; });
    const lit = (r, g, b, k) => `rgb(${r + (120 - r) * k | 0},${g + (50 - g) * k | 0},${b - b * k | 0})`, GRIDS = new Path2D(); for (let i = 1; i < n; i++) { GRIDS.moveTo(i, 0); GRIDS.lineTo(i, n); GRIDS.moveTo(0, i); GRIDS.lineTo(n, i); }
    const refresh = (f, idle) => {
      const F = faces[f], g = G.s.o, on = T.map((q, i) => i).filter(i => g[i] >= 0 && !idle.has(i) && T[i].t.slice(g[i], g[i] + T[i].long).some(c => Math.floor(c / nn) === f)), full = map(p, { o: g }), sig = on.map(i => i + ':' + g[i]).join() + '|' + full.slice(f * nn, (f + 1) * nn).map(v => v < 0 ? 1 : 0).join(''); if (F.sig === sig) return F; F.sig = sig; for (const k of ['deep', 'pit', 'dots', 'all']) F[k] = new Path2D();
      for (let c = f * nn; c < (f + 1) * nn; c++) { const x = c % n + .5, y = Math.floor(c % nn / n) + .5, [r, u, v] = holes[c]; if (full[c] < 0) { oval(F.deep, x + u, y + v, r, r * .94); oval(F.pit, x + u + r * .12, y + v + r * .14, r * .86, r * .8); } else oval(F.dots, x + u * 2, y + v * 2, .06, .055); }
      F.L = []; for (const i of on) for (const z of strips(n, T[i], g[i], g[i] + T[i].long - 1, TALL)) if (z.f === f) { const d = new Path2D(); z.pts.forEach(([x, y], j) => j ? d.lineTo(x, y) : d.moveTo(x, y)); F.all.addPath(d); F.L.push({ d, hue: p.hue[i], nose: z.end && z.pts[z.pts.length - 1], way: z.way }); } return F;
    };
    /** A mouse without its tail, from a small picture that's made once. hue -1 is only its dark shape. */
    const pics = {}, stick = (c, hue, [x, y], way, px) => { const k = hue + '@' + px; let q = pics[k]; if (!q) { q = pics[k] = document.createElement('canvas'); q.width = q.height = px; const d = q.getContext('2d'); d.setTransform(px / 1.3, 0, 0, px / 1.3, px / 2, px / 2); if (hue < 0) lump(d, UNDER); else snout(d, hue, 0); } const a = [1, 0, -1, 0][way], b = [0, 1, 0, -1][way]; c.save(); c.transform(a, b, -b, a, x, y); c.drawImage(q, -.65, -.65, 1.3, 1.3); c.restore(); };
    /** Sets the canvas up so that one square on side f is 1 wide, lifted off the cheese by that much. */
    const onto = (c, f, lift, base) => { const z = 2 / n, u = at3(R, SIDE[f].u), v = at3(R, SIDE[f].v), w = at3(R, SIDE[f].w), l = 1 + lift * z, o = [CX + S * (w[0] * l - u[0] - v[0]), CY + S * (w[1] * l - u[1] - v[1])]; c.setTransform(base); c.transform(u[0] * z * S, u[1] * z * S, v[0] * z * S, v[1] * z * S, o[0], o[1]); };
    const kept = document.createElement('canvas');
    const paint = ZOG.sketch(G, W, H, c => {
      const t = now(), s = G.s, base = c.getTransform(), idle = new Set(acts.map(a => a.i)), dot = Math.ceil(base.a * S * 2 / n * 1.3 / 8) * 8; if (hinted >= 0 && s.o[hinted] >= 0) idle.add(hinted); c.clearRect(0, 0, W, H); const order = range(6).filter(f => seen(f) > .015).sort((a, b) => seen(a) - seen(b));
      // mice that are on the move, or picked out by a hint
      const live = acts.map(a => { const q = T[a.i], u = Math.min(1, Math.max(0, (t - a.t) / a.ms)); let k; if (a.kind === 'off') k = a.from + (a.to - a.from) * u ** 1.6; else if (a.kind === 'up') k = a.from + (a.to - a.from) * u * (2 - u); else k = a.from + a.to * (u < .45 ? (u / .45) ** 1.5 : 1 - ((u - .45) / .55) ** .7); return { i: a.i, k, q, mood: a.kind === 'bump' && u > .45 ? 1 : 0, fade: a.kind === 'off' ? Math.min(1, (1 - u) * 4) : 1 }; }); if (hinted >= 0 && s.o[hinted] >= 0 && !acts.some(a => a.i === hinted)) live.push({ i: hinted, k: s.o[hinted], q: T[hinted], mood: 0, glow: '#fff' });
      const moving = live.map(a => ({ a, L: strips(n, a.q, a.k, a.k + a.q.long - 1, TALL) })), air = z => z.pts.some(([x, y]) => x < -.4 || y < -.4 || x > n + .4 || y > n + .4), one = (a, z, dark) => { if (dark) { onto(c, z.f, LIFT, base); if (a.fade < 1) c.globalAlpha = a.fade ** 2; shade(c, z, UNDER); } onto(c, z.f, TALL, base); if (a.fade < 1) c.globalAlpha = a.fade; draws(c, z, p.hue[a.i], a.mood, a.glow); c.globalAlpha = 1; };
      for (const { a, L } of moving) for (const z of L) if (seen(z.f) <= .015 && air(z)) one(a, z); // already off the far side, so behind the cheese
      /** Everything that stays where it is. */
      const calm = c => {
      for (const f of order) {
        const F = refresh(f, idle), w = at3(R, SIDE[f].w), k = Math.max(0, Math.min(.5, .34 + w[0] * .22 + w[1] * .3 - w[2] * .2)); onto(c, f, 0, base); c.fillStyle = lit(247, 198, 64, k); c.fillRect(-.02, -.02, n + .04, n + .04); c.fillStyle = lit(201, 138, 27, k); c.fill(F.deep); c.fillStyle = lit(224, 160, 42, k); c.fill(F.pit); c.fillStyle = lit(223, 162, 43, k); c.fill(F.dots);
        c.lineWidth = .025; c.strokeStyle = 'rgba(160,96,10,.22)'; c.stroke(GRIDS); c.lineWidth = .1; c.strokeStyle = lit(255, 224, 138, k); c.strokeRect(.03, .03, n - .06, n - .06);
        onto(c, f, LIFT, base); c.lineCap = c.lineJoin = 'round'; c.lineWidth = .4; c.strokeStyle = UNDER; c.stroke(F.all); for (const q of F.L) if (q.nose) stick(c, -1, q.nose, q.way, dot);
      }
      for (const f of order) { // the mice themselves come after every side's shadows, so tails join up neatly at the corners
        const F = faces[f]; onto(c, f, TALL, base); for (const q of F.L) { c.lineWidth = .4; c.strokeStyle = DEEP[q.hue]; c.stroke(q.d); c.lineWidth = .28; c.strokeStyle = SKIN(q.hue); c.stroke(q.d); } c.lineWidth = .07; c.strokeStyle = SHINE; c.stroke(F.all); for (const q of F.L) if (q.nose) stick(c, q.hue, q.nose, q.way, dot);
      } };
      // while the cheese itself holds still, one picture of it will do for as long as nobody else sets off or stops
      const spun = glide || coast || grab, now1 = [c.canvas.width, c.canvas.height, R, [...idle], s.o].join('|'); if (spun || !live.length) calm(c); else { if (now1 !== kept.key) { kept.key = now1; kept.width = c.canvas.width; kept.height = c.canvas.height; const k = kept.getContext('2d'); k.setTransform(base); calm(k); } c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(kept, 0, 0); c.setTransform(base); }
      for (const f of order) for (const { a, L } of moving) for (const z of L) if (z.f === f && !air(z)) one(a, z, !a.glow);
      for (const { a, L } of moving) for (const z of L) if (seen(z.f) > .015 && air(z)) one(a, z, true); c.setTransform(base);
      for (const q of puffs) { const u = (t - q.t) / 900; if (u < 0 || u > 1) continue; const at = at3(R, q.at), x = CX + S * at[0] * 1.08, y = CY + S * at[1] * 1.08; if (at[2] > -.2) { for (let i = 0; i < 5; i++) { const a = i / 5 * E + q.t % 6, d = .25 + u * .5; c.globalAlpha = Math.max(0, 1 - u * 1.4); ZOG.dot(c, '#fff', x + Math.cos(a) * d, y + Math.sin(a) * d, .07); } c.globalAlpha = 1; } c.globalAlpha = Math.min(1, 2.4 - u * 2.4); ZOG.caption(c, q.text, Math.max(1.3, Math.min(W - 1.3, x)), Math.max(.7, y - .5 - u * .8), .72, '#fff', '#a3202c'); c.globalAlpha = 1; }
    }); const [top] = G.el.children; top.style.cssText += ';border-radius:0;position:relative;z-index:1';
    /** One more canvas on the board, covering x, y, w, h of it. */
    const pane = ([x, y, w, h], z, draw) => { const q = document.createElement('canvas'); q.style.cssText = `position:absolute;left:${x / W * 100}%;top:${y / H * 100}%;width:${w / W * 100}%;height:${h / H * 100}%;z-index:${z};pointer-events:none`; G.el.append(q); const go = force => { const d = Math.min(3, window.devicePixelRatio || 1), a = Math.round(q.clientWidth * d), b = Math.round(q.clientHeight * d); if (!a || !force && q.width === a && q.height === b) return; if (q.width !== a || q.height !== b) { q.width = a; q.height = b; } const k = q.getContext('2d'); k.setTransform(a / w, 0, 0, a / w, -x * a / w, -y * a / w); draw(k); }; new ResizeObserver(() => go(true)).observe(q); return go; };
    const under = pane([0, 0, W, H], 0, table), snooze = beast ? pane(ZOO, 2, nap) : () => {}; let zz = 0; const doze = () => { clearTimeout(zz); if (!top.isConnected) return; if (!document.hidden) snooze(true); if (beast && !quiet() && !lost(p, G.s)) zz = setTimeout(doze, 90); };
    const run = () => {
      cancelAnimationFrame(raf); let was = now(); const step = (frame = 0) => { // while drawing, it's the time this picture is meant for
        at = frame; const t = now(), dt = Math.max(0, Math.min(.05, (t - was) / 1000)); was = t; if (glide) { const u = Math.max(0, Math.min(1, (t - glide.t) / glide.ms)), e = u * u * (3 - 2 * u); R = turnBy(glide.R, glide.axis, glide.a * e); if (u >= 1) { R = tidy(R); glide = null; } } else if (coast && !grab) { R = tidy(turnBy(turnBy(R, [0, 1, 0], coast[0] * dt), [1, 0, 0], coast[1] * dt)); const k = Math.exp(-3.4 * dt); coast = coast.map(v => v * k); if (Math.hypot(...coast) < .05) coast = null; }
        G.turn = R; acts = acts.filter(a => t < a.t + a.ms); puffs = puffs.filter(q => t < q.t + 900); paint(); at = 0; if (G.alive() && top.isConnected && (glide || coast || acts.length || puffs.length)) raf = requestAnimationFrame(step);
      }; step();
    };
    /** Turns the cheese the short way round until side f can be seen well. */
    const show = f => { const w = at3(R, SIDE[f].w); if (w[2] > .8) return false; const k = Math.hypot(w[0], w[1]) || 1, to = [w[0] / k * .42, w[1] / k * .42, Math.sqrt(1 - .42 ** 2)]; let axis = cross(w, to), l = Math.hypot(...axis); if (l < .01) { axis = [0, 1, 0]; l = 1; } const a = Math.acos(Math.max(-1, Math.min(1, dot3(w, to)))); coast = null; if (quiet()) R = G.turn = turnBy(R, times(axis, 1 / l), a); else glide = { R, axis: times(axis, 1 / l), a, t: now(), ms: 260 + a * 180 }; return true; };
    /** Which mouse is under a finger, or -1. */
    const hit = (x, y) => { for (const f of range(6).filter(f => seen(f) > .03).sort((a, b) => seen(b) - seen(a))) { const u = at3(R, SIDE[f].u), v = at3(R, SIDE[f].v), w = at3(R, SIDE[f].w), l = 1 + TALL * 2 / n, X = (x - CX) / S - w[0] * l, Y = (y - CY) / S - w[1] * l, d = u[0] * v[1] - u[1] * v[0], a = ((X * v[1] - Y * v[0]) / d + 1) * n / 2, b = ((Y * u[0] - X * u[1]) / d + 1) * n / 2; if (a < -.12 || b < -.12 || a > n + .12 || b > n + .12) continue; const g = map(p, G.s); let best = -1, near = .34; for (let c = f * nn; c < (f + 1) * nn; c++) if (g[c] >= 0) { const dx = Math.max(0, Math.abs(a - c % n - .5) - .5), dy = Math.max(0, Math.abs(b - Math.floor(c % nn / n) - .5) - .5), e = Math.hypot(dx, dy); if (e < near) { near = e; best = g[c]; } } return best; } return -1; };
    const say = (t, keep) => { if (!keep) G.hint = null; G.say = t; G.draw(); G.say = t; }, spot3 = c => { const f = SIDE[Math.floor(c / nn)], x = (c % n + .5) / n * 2 - 1, y = (Math.floor(c % nn / n) + .5) / n * 2 - 1; return plus(plus(f.w, times(f.u, x)), times(f.v, y)); };
    if (!G.s.n && !quiet() && !G.spun) { glide = { R: turnBy(R, [0, 1, 0], -2.2), axis: [0, 1, 0], a: 2.2, t: now(), ms: 1000 }; R = glide.R; } G.spun = true;
    return {
      w: W, h: H, spot(c) { const f = Math.floor(c / nn), q = at3(R, plus(spot3(c), times(SIDE[f].w, TALL * 2 / n))); return [CX + S * q[0], CY + S * q[1], seen(f)]; }, // where a square is right now, and how well you can see it
      draw() {
        const s = G.s, t = now(); s.o.forEach((o, i) => { const was = prev[i]; if (o === was) return; acts = acts.filter(a => a.i !== i); if (quiet() || was < 0 || o >= 0 && o < was) return; const q = T[i]; acts.push(o < 0 ? { i, kind: 'off', from: was, to: q.t.length + q.long + n * 1.4, t, ms: 430 + (q.t.length - was + n) * 34 } : { i, kind: 'up', from: was, to: o, t, ms: 160 + (o - was) * 90 }); });
        if (s.b < bumps || JSON.stringify(s.o) !== JSON.stringify(prev)) G.say = ''; prev = s.o.slice(); bumps = s.b; const h = G.hint && G.hint.m !== undefined ? G.hint.m : -1; if (h >= 0 && h !== hinted) show(headSide(h)); hinted = h; under(); doze(); run();
      },
      tap(x, y) {
        const i = hit(x, y), s = G.s; if (i < 0) return; if (p.max && s.n >= p.max) return say('You\'re out of moves. Undo a few and try another way.');
        if (seen(headSide(i)) < .1) { show(headSide(i)); return say(`Here's the ${CALL[p.hue[i]]} mouse at the end of that tail.`); } // nobody runs off before you've seen where it's headed
        const g = map(p, s), [k, by] = reach(p, g, s, i), q = T[i], o = s.o[i], t = now(), nose = q.t[o + q.long + k - 1]; G.say = '';
        if (by >= 0 && !(p.sneak && k)) { if (p.sneak) { if (!quiet()) acts.push({ i, kind: 'bump', from: o, to: .22, t, ms: 260 }); return say(`The ${CALL[p.hue[i]]} mouse is stuck behind ${by === i ? 'its own tail' : `the ${CALL[p.hue[by]]} one`}.`); } if (!quiet()) { acts = acts.filter(a => a.i !== i); acts.push({ i, kind: 'bump', from: o, to: k + .3, t, ms: 330 + k * 110 }); } puffs.push({ at: spot3(nose), text: 'Bonk!', t: t + (quiet() ? 0 : (330 + k * 110) * .42) }); looks = t; if (p.round && k && Math.floor(nose / nn) !== headSide(i) && seen(Math.floor(nose / nn)) < .1) show(Math.floor(nose / nn)); }
        G.commit(s => { send(p, s, i); });
      },
      drag(x, y, x0, y0, first) { const t = now(); if (first) { grab = { x: x0, y: y0, t, v: [0, 0] }; coast = glide = null; } if (!grab) return false; const dx = (x - grab.x) / S * .95, dy = (y - grab.y) / S * .95, dt = Math.max(.004, (t - grab.t) / 1000); R = G.turn = tidy(turnBy(turnBy(R, [0, 1, 0], dx), [1, 0, 0], -dy)); if (!first) grab.v = [grab.v[0] * .5 + dx / dt * .5, grab.v[1] * .5 - dy / dt * .5]; grab.x = x; grab.y = y; grab.t = t; if (!acts.length && !puffs.length) { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; if (top.isConnected) paint(); }); } } else run(); return true; },
      drop() { if (!grab) return; const v = grab.v, old = now() - grab.t > 70; grab = null; if (!old && Math.hypot(...v) > .5 && !quiet()) { const k = Math.min(1, 7 / Math.hypot(...v)); coast = v.map(q => q * k); } run(); },
      key(k) { const d = { ArrowLeft: [0, 1, 0, -.4], ArrowRight: [0, 1, 0, .4], ArrowUp: [1, 0, 0, .4], ArrowDown: [1, 0, 0, -.4] }[k]; if (!d) return false; coast = null; if (glide) R = tidy(turnBy(glide.R, glide.axis, glide.a)); glide = { R, axis: d.slice(0, 3), a: d[3], t: now(), ms: 160 }; run(); return true; }
    };
  }
});
ZOG.get('tailspin').parts = { LV, grid, run, heap, tangle, tracks, start, map, reach, free, send, solve, wander, next, ease, strips, draws, cat, SIDE, at3, FRONT };
}
