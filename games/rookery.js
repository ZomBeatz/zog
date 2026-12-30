/* Rookery: chess against six birds, each a lot better than the one before, or against a friend. And checkmate puzzles, made from games two so-so players could have played. */
{
const { range, int, rng, pick, many, caption } = ZOG, now = () => performance.now();
/* ---------- The rules of chess, and a head for it. The board is 16 wide, so stepping off the edge shows at once. Square = row * 16 + column, row 0 is white's first. Pawn 1, knight 2, bishop 3, rook 4, queen 5, king 6, and 8 more for black. ---------- */
const STOP = { stop: 1 }, WIN = 3e4;
const HOP = [-33, -31, -18, -14, 14, 18, 31, 33], DIAG = [-17, -15, 15, 17], LINE = [-16, -1, 1, 16], ALL = [...DIAG, ...LINE], GO = [null, null, HOP, DIAG, LINE, ALL, ALL];
const rnd = rng(20817), Z1 = Int32Array.from({ length: 2048 }, () => Math.floor(rnd() * 4294967296) | 0), Z2 = Int32Array.from({ length: 2048 }, () => Math.floor(rnd() * 4294967296) | 0);
/* What a piece is worth on each square, early in the game and late in it. */
const VAL = [0, 100, 320, 335, 500, 960, 0], MG = new Int16Array(2048), EG = new Int16Array(2048), PHASE = [0, 0, 1, 1, 2, 4, 0];
for (let k = 1; k < 7; k++) for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
  const c = 3.5 - Math.abs(f - 3.5), m = 3.5 - Math.abs(r - 3.5), mid = f === 3 || f === 4; let a = 0, b = 0;
  if (k === 1) { a = [0, mid ? -22 : f === 2 || f === 5 ? 0 : 4, mid ? 2 : 2, mid ? 24 : f === 2 ? 10 : -4, mid ? 32 : 4, mid ? 40 : 18, 60, 0][r]; b = [0, 0, 4, 12, 26, 52, 90, 0][r]; }
  if (k === 2) { a = (c + m) * 9 - 32 - (r ? 0 : 8); b = (c + m) * 6 - 22; }
  if (k === 3) { a = (c + m) * 5 - 12 - (r ? 0 : 10) + ((f === 1 || f === 6) && r === 1 ? 10 : 0); b = (c + m) * 3 - 8; }
  if (k === 4) { a = c * 3 + (r === 6 ? 20 : 0) - (r > 0 && r < 5 ? 6 : 0); b = r === 6 ? 14 : 4; }
  if (k === 5) { a = (c + m) * 1.5 - (r > 1 && r < 5 ? 4 : 0); b = (c + m) * 5 - 16; }
  if (k === 6) { a = r ? -22 * r - 14 : [26, 34, 14, -10, 0, -8, 38, 26][f]; b = (c + m) * 9 - 32; }
  for (const [p, q, s] of [[k, r * 16 + f, 1], [k + 8, (7 - r) * 16 + f, -1]]) { MG[p * 128 + q] = s * (VAL[k] + a); EG[p * 128 + q] = s * (VAL[k] * (k === 1 ? 1.15 : 1) + b); }
}
const FROM = m => m & 127, TO = m => m >> 7 & 127, UP = m => m >> 14 & 7, EPT = 1 << 17, CAST = 2 << 17, TWO = 4 << 17;
const LOSES = new Int8Array(128).fill(15); LOSES[0] = 13; LOSES[7] = 14; LOSES[4] = 12; LOSES[112] = 7; LOSES[119] = 11; LOSES[116] = 3; // which castling is left after a move from or to here
function engine(bits = 0) {
  const b = new Int8Array(128), king = [4, 116], MV = new Int32Array(9000), SC = new Int32Array(9000), UN = new Int32Array(8 * 1200), KEY = new Int32Array(2400), HIST = new Int32Array(2048), KILL = new Int32Array(256);
  let side = 0, can = 0, ep = -1, half = 0, ha = 0, hb = 0, mg = 0, eg = 0, ph = 0, u = 0, top = 0, nodes = 0, late = 0, base = 0;
  const SZ = bits && 1 << bits, TA = new Int32Array(SZ), TB = new Int32Array(SZ), TM = new Int32Array(SZ), TV = new Int32Array(SZ);
  const put = (q, p) => { const i = p * 128 + q; b[q] = p; ha ^= Z1[i]; hb ^= Z2[i]; mg += MG[i]; eg += EG[i]; ph += PHASE[p & 7]; }, lift = q => { const p = b[q], i = p * 128 + q; b[q] = 0; ha ^= Z1[i]; hb ^= Z2[i]; mg -= MG[i]; eg -= EG[i]; ph -= PHASE[p & 7]; };
  /** Takes over a position: s = { b: 64 squares, t: whose turn, c: castling, e: the square behind a pawn that just went two, q: turns without a pawn or a taken piece, old: the positions before it, as numbers }. */
  function load(s) {
    b.fill(0); ha = hb = mg = eg = ph = u = top = 0; for (let i = 0; i < 64; i++) if (s.b[i]) { const q = (i >> 3) * 16 + (i & 7); put(q, s.b[i]); if ((s.b[i] & 7) === 6) king[s.b[i] >> 3] = q; }
    side = s.t; can = s.c; ep = s.e < 0 ? -1 : (s.e >> 3) * 16 + (s.e & 7); half = s.q; const old = s.old || []; base = old.length; for (let i = 0; i < base; i++) KEY[i * 2] = old[i]; KEY[base * 2] = keyA(); KEY[base * 2 + 1] = keyB();
  }
  const keyA = () => ha ^ side * 0x3c6ef372 ^ can * 0x1b873593 ^ (ep < 0 ? 0 : (ep & 7) + 1) * 0x2545f491, keyB = () => hb ^ side * 0x5bd1e995 ^ can * 0x27d4eb2f ^ (ep < 0 ? 0 : (ep & 7) + 1) * 0x165667b1;
  /** Can side t take on square q? */
  function hit(q, t) {
    const o = t << 3, d = t ? 16 : -16; let p = q + d - 1; if (!(p & 136) && b[p] === (o | 1)) return true; p = q + d + 1; if (!(p & 136) && b[p] === (o | 1)) return true;
    for (let i = 0; i < 8; i++) { p = q + HOP[i]; if (!(p & 136) && b[p] === (o | 2)) return true; }
    for (let i = 0; i < 8; i++) { const e = ALL[i]; p = q + e; if (p & 136) continue; if (b[p] === (o | 6)) return true; while (!(p & 136)) { const v = b[p]; if (v) { if (v >> 3 === t) { const k = v & 7; if (k === 5 || k === (i < 4 ? 3 : 4)) return true; } break; } p += e; } } return false;
  }
  /** The cheapest piece of side t that can take on square q, or 0. */
  function least(q, t) {
    const o = t << 3, d = t ? 16 : -16; for (const e of [-1, 1]) { const p = q + d + e; if (!(p & 136) && b[p] === (o | 1)) return 1; } for (const e of HOP) { const p = q + e; if (!(p & 136) && b[p] === (o | 2)) return 2; }
    let best = 0; for (let i = 0; i < 8; i++) { const e = ALL[i]; let p = q + e, n = 0; while (!(p & 136)) { const v = b[p]; n++; if (v) { const k = v & 7; if (v >> 3 === t && (k === 5 || k === (i < 4 ? 3 : 4) || k === 6 && n < 2) && (!best || k < best)) best = k; break; } p += e; } } return best;
  }
  const check = () => hit(king[side], side ^ 1);
  /** Lists the moves from place `top` on, even the ones that leave the king in check. hot = only what takes something or makes a queen. */
  function list(hot) {
    const o = side << 3, up = side ? -16 : 16, home = side ? 6 : 1, last = side ? 0 : 7;
    for (let r = 0; r < 8; r++) for (let q = r * 16, z = q + 8; q < z; q++) {
      const v = b[q]; if (!v || v >> 3 !== side) continue; const k = v & 7;
      if (k === 1) {
        let p = q + up; const end = p >> 4 === last; if (!b[p] && (!hot || end)) { if (end) { MV[top++] = q | p << 7 | 5 << 14; if (!hot) { MV[top++] = q | p << 7 | 2 << 14; MV[top++] = q | p << 7 | 4 << 14; MV[top++] = q | p << 7 | 3 << 14; } } else { MV[top++] = q | p << 7; if (r === home && !b[p + up]) MV[top++] = q | p + up << 7 | TWO; } }
        for (let e = -1; e < 2; e += 2) { p = q + up + e; if (p & 136) continue; if (b[p] ? b[p] >> 3 !== side : false) { if (end) { MV[top++] = q | p << 7 | 5 << 14; if (!hot) { MV[top++] = q | p << 7 | 2 << 14; MV[top++] = q | p << 7 | 4 << 14; MV[top++] = q | p << 7 | 3 << 14; } } else MV[top++] = q | p << 7; } else if (p === ep) MV[top++] = q | p << 7 | EPT; }
        continue;
      }
      const D = GO[k], far = k > 2 && k < 6; for (let i = 0; i < D.length; i++) { let p = q + D[i]; while (!(p & 136)) { const w = b[p]; if (w) { if (w >> 3 !== side) MV[top++] = q | p << 7; break; } if (!hot) MV[top++] = q | p << 7; if (!far) break; p += D[i]; } }
      if (k === 6 && !hot && can >> side * 2 & 3 && !hit(q, side ^ 1)) { if (can >> side * 2 & 1 && !b[q + 1] && !b[q + 2] && !hit(q + 1, side ^ 1)) MV[top++] = q | q + 2 << 7 | CAST; if (can >> side * 2 & 2 && !b[q - 1] && !b[q - 2] && !b[q - 3] && !hit(q - 1, side ^ 1)) MV[top++] = q | q - 2 << 7 | CAST; }
    }
  }
  /** Makes a move. False, and nothing happens, if it leaves your own king in check. */
  function make(m) {
    const f = m & 127, t = m >> 7 & 127, v = b[f], x = m & EPT ? t + (side ? 16 : -16) : t, w = b[x], z = u * 8; UN[z] = m; UN[z + 1] = w; UN[z + 2] = can; UN[z + 3] = ep; UN[z + 4] = half; UN[z + 5] = v; u++;
    if (w) lift(x); lift(f); put(t, m >> 14 & 7 ? side << 3 | m >> 14 & 7 : v); if ((v & 7) === 6) king[side] = t; if (m & CAST) { const a = t > f ? t + 1 : t - 2, c = t > f ? t - 1 : t + 1, r = b[a]; lift(a); put(c, r); }
    can &= LOSES[f] & LOSES[t]; ep = m & TWO ? (f + t) / 2 : -1; half = w || (v & 7) === 1 ? 0 : half + 1; side ^= 1; if (ep >= 0) { const o = side << 3 | 1, d = side ? 1 : -1; let any = false; for (const e of [-1, 1]) { const q = ep + d * 16 + e; if (!(q & 136) && b[q] === o) any = true; } if (!any) ep = -1; }
    KEY[(base + u) * 2] = keyA(); KEY[(base + u) * 2 + 1] = keyB(); if (hit(king[side ^ 1], side)) { back(); return false; } return true;
  }
  function back() {
    u--; const z = u * 8, m = UN[z], f = m & 127, t = m >> 7 & 127, v = UN[z + 5], w = UN[z + 1]; side ^= 1; can = UN[z + 2]; ep = UN[z + 3]; half = UN[z + 4]; if (m & CAST) { const a = t > f ? t + 1 : t - 2, c = t > f ? t - 1 : t + 1, r = b[c]; lift(c); put(a, r); }
    lift(t); put(f, v); if ((v & 7) === 6) king[side] = f; if (w) put(m & EPT ? t + (side ? 16 : -16) : t, w);
  }
  /** Every move that's really allowed. */
  function moves() { const at = top, L = []; list(false); for (let i = at; i < top; i++) if (make(MV[i])) { back(); L.push(MV[i]); } top = at; return L; }
  const twice = () => { const n = base + u, a = KEY[n * 2]; for (let i = n - 2, e = Math.max(0, n - half); i >= e; i -= 2) if (KEY[i * 2] === a) return true; return false; };
  /** Too little left on the board to ever give mate. */
  function bare() { let n = 0; for (let r = 0; r < 8; r++) for (let q = r * 16, z = q + 8; q < z; q++) { const k = b[q] & 7; if (k === 1 || k > 3 && k < 6) return false; if (k === 2 || k === 3) if (++n > 1) return false; } return true; }
  const PA = new Int8Array(20), LOW = [new Int8Array(10), new Int8Array(10)];
  /** How good this looks for whoever's turn it is. */
  function rate() {
    PA.fill(0); LOW[0].fill(9); LOW[1].fill(-1); let a = mg, e = eg, wb = 0, bb = 0; // LOW: each side's rearmost pawn on a file
    for (let r = 1; r < 7; r++) for (let f = 0; f < 8; f++) { const v = b[r * 16 + f]; if (v === 1) { PA[f + 1]++; if (r < LOW[0][f + 1]) LOW[0][f + 1] = r; } else if (v === 9) { PA[f + 11]++; LOW[1][f + 1] = r; } }
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const v = b[r * 16 + f]; if (!v) continue; const g = f + 1;
      if (v === 1) { if (PA[g] > 1) { a -= 8; e -= 14; } if (!PA[g - 1] && !PA[g + 1]) { a -= 12; e -= 12; } if (LOW[1][g] <= r && LOW[1][g - 1] <= r && LOW[1][g + 1] <= r) { a += r * r; e += r * r * 3; } }
      else if (v === 9) { if (PA[g + 10] > 1) { a += 8; e += 14; } if (!PA[g + 9] && !PA[g + 11]) { a += 12; e += 12; } const h = 7 - r; if (LOW[0][g] >= r && LOW[0][g - 1] >= r && LOW[0][g + 1] >= r) { a -= h * h; e -= h * h * 3; } }
      else if (v === 3) wb++; else if (v === 11) bb++; else if (v === 4) { if (!PA[g]) a += PA[g + 10] ? 9 : 20; } else if (v === 12) { if (!PA[g + 10]) a -= PA[g] ? 9 : 20; }
    }
    if (wb > 1) { a += 25; e += 40; } if (bb > 1) { a -= 25; e -= 40; }
    for (let t = 0; t < 2; t++) { const q = king[t], f = q & 7, r = q >> 4, d = t ? -16 : 16; if (t ? r < 6 : r > 1) continue; let v = 0; for (let i = Math.max(0, f - 1); i <= Math.min(7, f + 1); i++) { const p = q + d + i - f; v += b[p] === (t << 3 | 1) ? 12 : b[p + d] === (t << 3 | 1) ? 6 : -10; } a += t ? -v : v; }
    if (ph < 9 && Math.abs(e) > 350) { const w = e > 0 ? 1 : 0, x = king[w], y = king[w ^ 1], far = Math.max(Math.abs((x & 7) - (y & 7)), Math.abs((x >> 4) - (y >> 4))), rim = Math.abs((x & 7) - 3.5) + Math.abs((x >> 4) - 3.5); const v = rim * 9 + (8 - far) * 6; e += w ? v : -v; } // drive a lone king to the edge
    const k = Math.min(24, ph), v = Math.round((a * k + e * (24 - k)) / 24); return (side ? -v : v) + 8;
  }
  const order = (at, best, ply) => { for (let i = at; i < top; i++) { const m = MV[i], x = b[m >> 7 & 127]; SC[i] = m === best ? 1e9 : x || m & EPT ? 1e7 + (x & 7) * 100 - (b[m & 127] & 7) : m >> 14 & 7 ? 9e6 + (m >> 14 & 7) : m === KILL[ply * 2] ? 8e6 : m === KILL[ply * 2 + 1] ? 7e6 : HIST[(b[m & 127]) * 128 + (m >> 7 & 127)]; } };
  const next = i => { let j = i; for (let k = i + 1; k < top; k++) if (SC[k] > SC[j]) j = k; if (j !== i) { const m = MV[i], s = SC[i]; MV[i] = MV[j]; SC[i] = SC[j]; MV[j] = m; SC[j] = s; } return MV[i]; };
  /** Follows every exchange to its end, so nothing is judged halfway. */
  function calm(lo, hi, ply) {
    if ((++nodes & 255) === 0 && now() > late) throw STOP; const v = rate(); if (v >= hi || ply > 60) return v; if (v > lo) lo = v; const at = top; list(true); order(at, 0, 0);
    let best = v; for (let i = at; i < top; i++) { const m = next(i); if (v + VAL[b[m >> 7 & 127] & 7] + (m >> 14 & 7 ? 860 : 0) + 160 < lo && !(m & EPT)) continue; if (!make(m)) continue; const w = -calm(-hi, -lo, ply + 1); back(); if (w > best) { best = w; if (w > lo) { lo = w; if (w >= hi) break; } } } top = at; return best;
  }
  const read = (d, lo, hi, ply) => { const i = ha_() & SZ - 1; if (TA[i] !== ha_() || TB[i] !== hb_()) return null; const q = TV[i], deep = q >> 18 & 63, kind = q >> 16 & 3; let v = (q & 65535) - 32768; if (v > WIN - 200) v -= ply; else if (v < 200 - WIN) v += ply; if (deep >= d && (kind === 0 || kind === 1 && v >= hi || kind === 2 && v <= lo)) return v; return null; }, ha_ = () => KEY[(base + u) * 2], hb_ = () => KEY[(base + u) * 2 + 1];
  const known = () => { const i = ha_() & SZ - 1; return TA[i] === ha_() && TB[i] === hb_() ? TM[i] : 0; };
  const keep = (d, v, kind, m, ply) => { const i = ha_() & SZ - 1; if (v > WIN - 200) v += ply; else if (v < 200 - WIN) v -= ply; TA[i] = ha_(); TB[i] = hb_(); TM[i] = m; TV[i] = v + 32768 | kind << 16 | Math.min(63, Math.max(0, d)) << 18; };
  const good = (m, d, ply) => { if (b[m >> 7 & 127] || m >> 14 & 7 || m & EPT) return; if (KILL[ply * 2] !== m) { KILL[ply * 2 + 1] = KILL[ply * 2]; KILL[ply * 2] = m; } const i = (b[m & 127]) * 128 + (m >> 7 & 127); HIST[i] = Math.min(6e6, HIST[i] + d * d); };
  /** Looks d moves ahead. lo and hi = the range that still matters. */
  function see(d, lo, hi, ply, skip) {
    if (half > 99 || twice() || ph < 3 && bare()) return 0; const chk = check(); if (chk) d++; if (d <= 0) return calm(lo, hi, ply); if ((++nodes & 255) === 0 && now() > late) throw STOP;
    const wide = hi - lo > 1; if (!wide) { const q = read(d, lo, hi, ply); if (q !== null) return q; }
    if (!wide && !chk && !skip && d > 2 && ph > 4 && rate() >= hi) { pass(); const v = -see(d - 3, -hi, 1 - hi, ply + 1, true); unpass(); if (v >= hi) return v > WIN - 200 ? hi : v; }
    const at = top, was = lo; let best = -1e5, bm = 0, n = 0; list(false); order(at, known(), ply);
    for (let i = at; i < top; i++) { const m = next(i), quiet = SC[i] < 7e6; if (!make(m)) continue; n++; let v; if (n === 1) v = -see(d - 1, -hi, -lo, ply + 1); else { const less = quiet && n > 4 && d > 2 && !chk ? n > 12 ? 2 : 1 : 0; v = -see(d - 1 - less, -lo - 1, -lo, ply + 1); if (v > lo && less) v = -see(d - 1, -lo - 1, -lo, ply + 1); if (v > lo && v < hi) v = -see(d - 1, -hi, -lo, ply + 1); } back(); if (v > best) { best = v; bm = m; if (v > lo) { lo = v; if (v >= hi) { good(m, d, ply); break; } } } }
    top = at; if (!n) return chk ? ply - WIN : 0; keep(d, best, best >= hi ? 1 : best <= was ? 2 : 0, bm, ply); return best;
  }
  const pass = () => { const z = u * 8; UN[z + 3] = ep; UN[z + 4] = half; u++; ep = -1; half = 0; side ^= 1; KEY[(base + u) * 2] = keyA(); KEY[(base + u) * 2 + 1] = keyB(); }, unpass = () => { u--; ep = UN[u * 8 + 3]; half = UN[u * 8 + 4]; side ^= 1; };
  /** The same, but it can be paused, so the screen never freezes while it thinks. */
  function* deep(d, lo, hi, ply) {
    if (d < 3) { yield; return see(d, lo, hi, ply); } if (half > 99 || twice() || ph < 3 && bare()) return 0; const chk = check(); if (chk) d++; const wide = hi - lo > 1; if (!wide) { const q = read(d, lo, hi, ply); if (q !== null) return q; }
    if (!wide && !chk && d > 2 && ph > 4 && rate() >= hi) { pass(); const v = -(yield* deep(d - 3, -hi, 1 - hi, ply + 1)); unpass(); if (v >= hi) return v > WIN - 200 ? hi : v; }
    const at = top, was = lo; let best = -1e5, bm = 0, n = 0; list(false); order(at, known(), ply);
    for (let i = at; i < top; i++) { const m = next(i), quiet = SC[i] < 7e6; if (!make(m)) continue; n++; let v; if (n === 1) v = -(yield* deep(d - 1, -hi, -lo, ply + 1)); else { const less = quiet && n > 4 && d > 2 && !chk ? n > 12 ? 2 : 1 : 0; v = -(yield* deep(d - 1 - less, -lo - 1, -lo, ply + 1)); if (v > lo && less) v = -(yield* deep(d - 1, -lo - 1, -lo, ply + 1)); if (v > lo && v < hi) v = -(yield* deep(d - 1, -hi, -lo, ply + 1)); } back(); if (v > best) { best = v; bm = m; if (v > lo) { lo = v; if (v >= hi) { good(m, d, ply); break; } } } }
    top = at; if (!n) return chk ? ply - WIN : 0; keep(d, best, best >= hi ? 1 : best <= was ? 2 : 0, bm, ply); return best;
  }
  /** What the best move is worth, and which one it is: { m, v }. most = how deep, ms = how long, each = give every move its own exact value, blur = how much luck to mix in. */
  function* think(s, { most, ms, each, blur = 0, blind }, r) {
    load(s); nodes = 0; late = now() + ms; HIST.fill(0); KILL.fill(0); const L = moves().map(m => ({ m, v: 0 })); if (!L.length) return null; if (L.length === 1 && !each) return { m: L[0].m, v: 0, d: 0 }; let best = L[0], done = 0;
    try { for (let d = 1; d <= most; d++) { let lo = -1e5; for (let i = 0; i < L.length; i++) { const o = L[i]; let v; make(o.m); if (blind) v = moves().length ? twice() ? 0 : -rate() : check() ? WIN : 0; else if (each || !i) v = -(yield* deep(d - 1, -1e5, each ? 1e5 : -lo, 1)); else { v = -(yield* deep(d - 1, -lo - 1, -lo, 1)); if (v > lo) v = -(yield* deep(d - 1, -1e5, -lo, 1)); } back(); o.w = v; if (v > lo) { lo = v; if (!each) best = o; } yield; } L.forEach(o => { o.v = o.w; }); L.sort((a, b) => a === best ? -1 : b === best ? 1 : b.v - a.v); if (each) best = L[0]; done = d; if (Math.abs(L[0].v) > WIN - 200 && !each) break; } } catch (e) { if (e !== STOP) throw e; load(s); if (best !== L[0] && best.w > -9e4) L.sort((a, b) => a === best ? -1 : b === best ? 1 : 0); }
    if (blur) { let v = -1e9; for (const o of L) { const w = o.v + (r() + r() - 1) * blur; if (w > v) { v = w; best = o; } } } return { m: best.m, v: best.v, d: done };
  }
  /* Looking for mate, all the way: every move, every answer. */
  const REPLY = new Int32Array(16);
  /** A first move that forces mate in n, or 0. only = just the moves that give check. */
  function mate(n, only) { const at = top; let got = 0; list(false); if (n > 1) for (let i = at, j = at; i < top; i++) if (b[MV[i] >> 7 & 127]) { const m = MV[i]; MV[i] = MV[j]; MV[j++] = m; } for (let i = at; i < top; i++) { const m = MV[i]; if (!make(m)) continue; const ok = (n > 1 && !only || check()) && caught(n, only); back(); if (ok) { got = m; break; } } top = at; return got; }
  /** After the attacker's move: is it mate now, or in n - 1 more whatever they do? */
  function caught(n, only) {
    const at = top, chk = check(); let any = false, ok = true; if ((++nodes & 1023) === 0 && now() > late) throw STOP; list(false); const k = REPLY[n]; if (k) for (let i = at; i < top; i++) if (MV[i] === k) { MV[i] = MV[at]; MV[at] = k; break; }
    for (let i = at; i < top; i++) { const m = MV[i]; if (!make(m)) continue; any = true; const got = n > 1 && mate(n - 1, only); back(); if (!got) { ok = false; REPLY[n] = m; break; } } top = at; return any ? ok : chk;
  }
  /** Every first move that forces mate in n. */
  const mates = (n, stop = 99) => { const L = []; for (const m of moves()) { make(m); const ok = (n > 1 || check()) && caught(n); back(); if (ok) { L.push(m); if (L.length >= stop) break; } } return L; };
  const perft = d => { if (!d) return 1; const at = top; let n = 0; list(false); for (let i = at; i < top; i++) if (make(MV[i])) { n += d > 1 ? perft(d - 1) : 1; back(); } top = at; return n; };
  return { b, load, moves, make, back, check, hit, think, mate, mates, caught, bare, twice, perft, king, get side() { return side; }, get can() { return can; }, get ep() { return ep; }, get half() { return half; }, set late(v) { late = v; }, key: ha_, least, calm: () => calm(-1e5, 1e5, 0) };
}

/* ---------- One game, or one puzzle ---------- */
const NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], at = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1), wide16 = i => (i >> 3) * 16 + (i & 7), flat = q => (q >> 4) * 8 + (q & 7), SIDE = ['white', 'black'], Up = t => t[0].toUpperCase() + t.slice(1);
/* Who you play. How far it looks, how much luck it mixes in, and whether it forgets that you can take back (blind). */
const BIRD = ['', 'chick', 'magpie', 'jackdaw', 'jay', 'crow', 'raven'], MIND = [null, { most: 1, ms: 2e3, each: true, blind: true, blur: 420 }, { most: 1, ms: 2e3, each: true, blind: true, blur: 110 }, { most: 1, ms: 2e3, each: true, blur: 70 }, { most: 2, ms: 2e3, each: true, blur: 30 }, { most: 4, ms: 900 }, { most: 30, ms: 1500 }];
const LV = {
  tiny: { wit: 1, name: 'Starter', little: true, info: 'A chick that plays almost anything' }, easy: { wit: 2, info: 'A magpie. It grabs whatever it can' }, medium: { wit: 3, info: 'A jackdaw. It looks after its pieces' }, hard: { wit: 4, info: 'A jay. It sees your next move coming' }, expert: { wit: 5, info: 'A crow. It plans ahead' }, master: { wit: 6, info: 'A raven. It thinks long, and forgets nothing' },
  duo: { wit: 0, name: 'Two players', info: 'On one phone, taking turns' },
  m1: { mate: 1, name: 'Easy puzzle', info: 'Checkmate in one move', head: 'Checkmate puzzles' }, m2: { mate: 2, name: 'Medium puzzle', info: 'Checkmate in two moves, whatever they do' }, m3: { mate: 3, name: 'Hard puzzle', info: 'Checkmate in three moves, whatever they do' }
};
const FIRST = [4, 2, 3, 5, 6, 3, 2, 4], SET = [...FIRST, ...Array(8).fill(1), ...Array(32).fill(0), ...Array(8).fill(9), ...FIRST.map(k => k + 8)];
/* Good ways to begin, so no two games start the same. */
const BOOK = 'e2e4e7e5g1f3b8c6f1c4f8c5 e2e4e7e5g1f3b8c6f1b5a7a6b5a4g8f6 e2e4e7e5g1f3b8c6f1b5g8f6 e2e4e7e5g1f3b8c6d2d4e5d4f3d4g8f6 e2e4e7e5g1f3g8f6f3e5d7d6e5f3f6e4 e2e4e7e5b1c3g8f6f1c4f8c5 e2e4c7c5g1f3d7d6d2d4c5d4f3d4g8f6 e2e4c7c5g1f3b8c6d2d4c5d4f3d4g8f6 e2e4c7c5b1c3b8c6g2g3g7g6 e2e4e7e6d2d4d7d5b1c3g8f6 e2e4e7e6d2d4d7d5e4d5e6d5 e2e4c7c6d2d4d7d5b1c3d5e4c3e4c8f5 e2e4c7c6d2d4d7d5e4d5c6d5 e2e4d7d5e4d5d8d5b1c3d5a5 e2e4g8f6e4e5f6d5d2d4d7d6 d2d4d7d5c2c4e7e6b1c3g8f6 d2d4d7d5c2c4c7c6g1f3g8f6 d2d4d7d5g1f3g8f6c1f4e7e6 d2d4g8f6c2c4e7e6b1c3f8b4 d2d4g8f6c2c4g7g6b1c3f8g7e2e4d7d6 d2d4g8f6g1f3e7e6c1f4 d2d4d7d5e2e3g8f6f1d3e7e6 c2c4e7e5b1c3g8f6 c2c4g8f6b1c3e7e6 g1f3d7d5d2d4g8f6c2c4e7e6 g1f3d7d5g2g3g8f6f1g2'.split(' ');
let RULES = null, HEAD = null; const rules = s => { RULES = RULES || engine(); if (s) RULES.load(s); return RULES; }, head = () => HEAD = HEAD || engine(16), run = T => { for (;;) { const q = T.next(); if (q.done) return q.value; } };
const word = m => at(flat(FROM(m))) + at(flat(TO(m)));
/* State: b = the board, t = whose turn (0 white), c = castling, e = where a pawn can be taken in passing, q = turns since a pawn moved or something was taken, old = the positions since then, n = turns so far, last = [from, to], x = what was just taken, l = the moves so far while it's still the opening, end = who won (2 = a tie) and why, slip = your worst move, miss = wrong tries at a puzzle. */
const start = p => p.mate ? { b: p.b.slice(), t: p.me, c: p.c, e: p.e, q: 0, old: [], n: 0, last: null, x: 0, miss: 0 } : { b: SET.slice(), t: 0, c: 15, e: -1, q: 0, old: [], n: 0, last: null, x: 0, l: '' };
/** Plays a move, and sees whether that's the end. */
function settle(s, m) {
  const E = rules(s), key = E.key(), who = s.t, f = flat(FROM(m)), t = flat(TO(m)); s.x = m & EPT ? 1 : s.b[t] & 7; if (s.l !== undefined) s.l = s.n < 8 ? s.l + word(m) : '-'; E.make(m); s.old = E.half ? [...s.old, key] : []; for (let i = 0; i < 64; i++) s.b[i] = E.b[wide16(i)];
  s.t = who ^ 1; s.c = E.can; s.e = E.ep < 0 ? -1 : flat(E.ep); s.q = E.half; s.last = [f, t]; s.n++; const L = E.moves(), now = E.key(); s.chk = E.check() ? 1 : 0;
  if (!L.length) { s.end = s.chk ? who : 2; s.why = s.chk ? 'mate' : 'stale'; } else if (E.half > 99) { s.end = 2; s.why = 'fifty'; } else if (E.bare()) { s.end = 2; s.why = 'bare'; } else if (s.old.filter(k => k === now).length > 1) { s.end = 2; s.why = 'three'; }
}
/** What the computer plays, thought out a little at a time. */
function* think(s, wit, r) {
  if (wit > 2 && s.l !== undefined && s.n < 8) { const L = BOOK.filter(q => q.startsWith(s.l) && q.length > s.l.length); if (L.length) { const w = pick(r, L).slice(s.l.length, s.l.length + 4), m = rules(s).moves().find(m => word(m) === w); if (m) return m; } }
  return (yield* head().think(s, MIND[wit], r)).m;
}
const clone = s => ({ b: s.b.slice(), t: s.t, c: s.c, e: s.e, q: s.q, old: s.old, n: s.n, last: s.last });
/** Was this a bad move? Remembers your worst one, to tell you about it afterwards. */
function judge(before, m, s) {
  if (s.end !== undefined) return; const a = run(head().think(before, { most: 2, ms: 160 }, null)), z = run(head().think(s, { most: 2, ms: 160 }, null)); if (!a || !z || a.d < 2 || z.d < 2) return; const d = Math.max(-1500, Math.min(1500, a.v)) + Math.max(-1500, Math.min(1500, z.v)), f = flat(TO(z.m)), mate = z.v > WIN - 200; if (d < 170 || s.slip && s.slip.d >= d || !mate && !s.b[f]) return;
  s.slip = { d, n: (before.n >> 1) + 1, k: before.b[flat(FROM(m))] & 7, to: flat(TO(m)), ...(mate ? { mate: 1 } : { x: s.b[f] & 7, f }) };
}
/* ---------- Checkmate puzzles. Two so-so players play a game, and as soon as somebody could give mate with only one right first move, that's the puzzle. ---------- */
const COST = [0, 100, 320, 335, 500, 960, 0];
async function puzzle(r, n, breathe) {
  const E = rules({ b: SET, t: 0, c: 15, e: -1, q: 0 }); E.late = 1e15; let step = 0, last = null; const snap = () => ({ b: range(64).map(i => E.b[wide16(i)]), t: E.side, c: E.can, e: E.ep < 0 ? -1 : flat(E.ep), q: E.half, old: [] });
  for (let ply = 0; ply < 130; ply++) {
    const L = E.moves(); if (!L.length || E.half > 60 || E.bare()) return null;
    if (ply > 12) {
      let v = 0, k = 0; for (let i = 0; i < 128; i++) if (!(i & 136) && E.b[i]) { k++; v += (E.b[i] >> 3 === E.side ? 1 : -1) * COST[E.b[i] & 7]; }
      if (Math.abs(v) < 750 && k < 29 && (n === 1 || !E.mate(1)) && (n < 3 ? n < 2 || E.mate(2) : E.mate(3, true) && !E.mate(2))) { const M = E.mates(n, 2); if (M.length === 1) { const q = snap(); return { mate: n, me: q.t, b: q.b, c: q.c, e: q.e, from: last }; } }
    }
    let best = 0, top = -1e9; for (const m of L) { E.make(m); const q = E.moves().length ? -E.calm() : E.check() ? -1e6 : 0; E.back(); const w = q + (r() + r() - 1) * (ply < 8 ? 160 : 90); if (w > top) { top = w; best = m; } } last = [flat(FROM(best)), flat(TO(best))]; const s = snap(); E.load(s); E.make(best); { const q = snap(); E.load(q); }
    if (++step % 2 === 0) { const q = snap(); await breathe(); E.load(q); E.late = 1e15; }
  } return null;
}
/** Your pieces that can be taken for free, or by something cheaper. */
const risky = (s, me) => { const E = rules(s), out = []; for (let i = 0; i < 64; i++) { const v = s.b[i], k = v & 7; if (!v || v >> 3 !== me || k === 6) continue; const q = wide16(i), a = E.least(q, me ^ 1); if (a && (!E.hit(q, me) || COST[a] + 60 < COST[k] && a !== 6)) out.push(i); } return out; };
/** Why this is a good move, in a sentence. */
function why(s, m, v) {
  const E = rules(s), f = flat(FROM(m)), t = flat(TO(m)), k = s.b[f] & 7, x = m & EPT ? 1 : s.b[t] & 7, me = s.t, chk = E.check(), was = risky(s, me); E.load(s); E.make(m); const L = E.moves(), mate = !L.length && E.check(), safe = !E.hit(TO(m), me ^ 1), kept = E.least(TO(m), me ^ 1), HIT = []; const see = E.check();
  if (!mate) { E.back(); E.make(m); for (let i = 0; i < 64; i++) { const w = E.b[wide16(i)]; if (!w || w >> 3 === me || (w & 7) === 6) continue; const y = E.b[TO(m)] & 7; if (reaches(E, TO(m), wide16(i), y, me) && (COST[w & 7] > COST[y] + 60 || !E.hit(wide16(i), me ^ 1))) HIT.push(w & 7); } }
  if (mate) return 'This is checkmate!'; if (v > WIN - 200) return `This leads to checkmate in ${many(Math.ceil((WIN - v) / 2), 'move')}.`; if (chk) return x ? `You're in check. Take the ${NAME[x]} on ${at(t)}.` : k === 6 ? `You're in check. The king is safest on ${at(t)}.` : `You're in check. Put the ${NAME[k]} on ${at(t)}, in between.`;
  if (m >> 14 & 7) return 'The pawn makes it across, and turns into a queen!'; if (x && safe) return `Take the ${NAME[x]} on ${at(t)}. Nothing can take back.`; if (x && COST[x] > COST[k] + 60) return `Take the ${NAME[x]} on ${at(t)}. It's worth more than your ${NAME[k]}.`; if (x) return `Take the ${NAME[x]} on ${at(t)}.`;
  if (HIT.length > 1 && (safe || COST[kept] >= COST[k])) return `From ${at(t)}, your ${NAME[k]} goes after two pieces at once: the ${NAME[HIT[0]]} and the ${NAME[HIT[1]]}.`; if (was.includes(f) && safe) return `Your ${NAME[k]} is in danger. It's safe on ${at(t)}.`; if (m & CAST) return 'Castle. The king gets to safety, and the rook comes into play.'; if (see) return `Give check with the ${NAME[k]} on ${at(t)}.`;
  if (s.n < 20 && (k === 2 || k === 3) && (f >> 3) === (me ? 7 : 0)) return `Bring the ${NAME[k]} out early, to ${at(t)}.`; if (s.n < 16 && k === 1 && (f & 7) > 1 && (f & 7) < 6) return `Pawn to ${at(t)}. It's good to hold the middle of the board.`; if (HIT.length) return `${Up(NAME[k])} to ${at(t)}. That goes after the ${NAME[HIT[0]]}.`; if (was.length) return `${Up(NAME[k])} to ${at(t)}. That's the best way to deal with your ${NAME[s.b[was[0]] & 7]} in danger.`; return `${Up(NAME[k])} to ${at(t)} looks strongest.`;
}
/** Can the piece on f, a k of side me, take on t? */
function reaches(E, f, t, k, me) { const d = t - f; if (k === 1) return d === (me ? -15 : 15) || d === (me ? -17 : 17); if (k === 2) return HOP.includes(d); if (k === 6) return ALL.includes(d); for (const e of GO[k]) { let p = f + e; while (!(p & 136)) { if (p === t) return true; if (E.b[p]) break; p += e; } } return false; }
const bird = p => `the ${BIRD[p.wit]}`, foe = p => p.wit ? bird(p) : p.mate ? SIDE[p.me ^ 1] : '', turns = s => Math.ceil(s.n / 2), TIE = { stale: 'Nobody wins: there\'s no move left, but the king isn\'t in check. That\'s called stalemate.', fifty: 'It\'s a tie. Nothing was taken and no pawn moved for 50 turns.', bare: 'It\'s a tie. There aren\'t enough pieces left for a checkmate.', three: 'It\'s a tie. The same position came up three times.' };
const TEACH = ['', 'A pawn goes straight ahead, one step, or two from where it starts. It takes diagonally.', 'The knight jumps in an L: two squares one way, then one to the side.', 'A bishop slides diagonally, as far as it likes.', 'A rook slides straight, as far as it likes.', 'The queen slides in every direction, as far as she likes.', 'The king goes one step at a time, and never to where it could be taken.'];

/* ---------- How it looks. Every piece is drawn in a square of 100. ---------- */
const BASE = 'M22 90Q21 78 32 77H68Q79 78 78 90z', SHAPE = {
  1: ['M42 51Q45 67 32 78H68Q55 67 58 51z', 'M37 45H63Q68 48 63 53H37Q32 48 37 45z', 'M50 17A14.500 14.500 0 1 1 49.990 17z', 'M26 90Q25 79 34 78H66Q75 79 74 90z'],
  2: ['M31 78Q29 63 43 50Q35 51 29 56Q20 55 20 47Q26 32 37 25L37 12L48 20Q72 22 75 48Q76 63 70 78z', BASE],
  3: ['M42 55Q44 68 33 78H67Q56 68 58 55z', 'M50 17Q70 33 62 51H38Q30 33 50 17z', 'M35 50H65Q68 54 64 57H36Q32 54 35 50z', 'M50 8A5.500 5.500 0 1 1 49.990 8z', BASE],
  4: ['M36 42H64L68 78H32z', 'M26 17H38V24H45V17H55V24H62V17H74V35L66 43H34L26 35z', BASE],
  5: ['M34 61H66Q63 71 69 78H31Q37 71 34 61z', 'M22 32L33 62H67L78 32L63 48L60 23L50 45L40 23L37 48z', 'M22 26A5 5 0 1 1 21.990 26zM40 16A5 5 0 1 1 39.990 16zM60 16A5 5 0 1 1 59.990 16zM78 26A5 5 0 1 1 77.990 26z', BASE],
  6: ['M34 62H66Q63 71 69 78H31Q37 71 34 62z', 'M50 28Q60 27 62 37Q81 29 81 46Q79 58 67 63H33Q21 58 19 46Q19 29 38 37Q40 27 50 28z', 'M46.500 7H53.500V13H60V19.500H53.500V29H46.500V19.500H40V13H46.500z', BASE]
}, LINES = { 2: 'M53 27Q67 34 66 54', 3: 'M54 27L46 41', 4: 'M43 78V62Q50 53 57 62V78M34 43H66', 5: 'M34 62H66', 6: 'M34 63H66M50 38V54' }, INK = [['#fffaf0', '#4a3a2c', '#4a3a2c'], ['#3a3346', '#120e18', '#b9aed0']];
const draws = (k, v, t) => { const [fill, edge, line] = INK[t]; k.scale(.01, .01); k.lineJoin = k.lineCap = 'round'; for (const d of SHAPE[v]) { const q = new Path2D(d); k.lineWidth = 9; k.strokeStyle = edge; k.stroke(q); } for (const d of SHAPE[v]) { const q = new Path2D(d); k.fillStyle = fill; k.fill(q); k.lineWidth = 2.6; k.strokeStyle = line; k.stroke(q); } if (LINES[v]) { k.lineWidth = v === 3 ? 4.5 : 3.4; k.strokeStyle = line; k.stroke(new Path2D(LINES[v])); } if (v === 2) { k.fillStyle = line; k.beginPath(); k.arc(41, 35, 3.6, 0, 7); k.fill(); } };
/** A piece with its corner at x y, z wide. */
const man = (c, v, x, y, z) => ZOG.sprite(c, `rk${v}`, [0, 0, 1, 1], x, y, z, k => draws(k, v & 7, v >> 3));
const svgMan = (v, t, x, y, z) => { const [fill, edge, line] = INK[t]; return `<g transform="translate(${x} ${y}) scale(${z / 100})" stroke-linejoin="round" stroke-linecap="round"><g fill="none" stroke="${edge}" stroke-width="9">${SHAPE[v].map(d => `<path d="${d}"/>`).join('')}</g><g fill="${fill}" stroke="${line}" stroke-width="2.600">${SHAPE[v].map(d => `<path d="${d}"/>`).join('')}</g>${LINES[v] ? `<path d="${LINES[v]}" fill="none" stroke="${line}" stroke-width="3.400"/>` : ''}</g>`; };

ZOG.add({
  id: 'rookery', name: 'Rookery', kind: 'Chess', noTime: true, redeal: true, unit: 'game', tally: true, room: true, trial: { easy: ['m1', 'Checkmate puzzle'], medium: ['m2', 'Checkmate puzzle'], hard: ['m3', 'Checkmate puzzle'] },
  goal: 'High up in the old trees, the birds play chess. Beat the chick, then the magpie, and work your way up to the raven.',
  theme: { bg: '#26324a', rise: '#364563', line: '#7288b0', text: '#f4f7fc', dim: '#bccae2', hot: '#ffc94d', ink: '#2a1c00' },
  art: `<rect width="120" height="90" fill="#43597f"/><circle cx="92" cy="22" r="13" fill="#f5ebc8"/><path d="M0 74Q30 62 62 70T120 66V90H0z" fill="#2c3b57"/><path d="M0 14Q22 18 34 6M12 16Q18 28 8 40" fill="none" stroke="#22304a" stroke-width="4" stroke-linecap="round"/>${svgMan(4, 0, 27, 40, 54)}<g transform="translate(54 32)"><path d="M-15 11Q-26 13-34 21-24 21-14 18z" fill="#1c1826"/><path d="M-16 12Q-12-9 6-11 18-10 17 0 14 16-2 18-13 18-16 12z" fill="#2c2639"/><path d="M-12 12Q-8-1 4 2 0 13-9 16z" fill="#443b58"/><path d="M15-7L30-1 15 2z" fill="#e8b04a"/><circle cx="9" cy="-4" r="3.600" fill="#fff"/><circle cx="10" cy="-4" r="1.900" fill="#15111c"/><path d="M-2-11L-3-20 2-15 6-22 9-15 14-19 13-10z" fill="#ffc94d" stroke="#8a5a00" stroke-width="1"/></g>${svgMan(1, 1, 80, 50, 40)}`,
  rules: ['Tap a piece, and dots show where it can go. Tap one of them, or drag the piece there. White begins, and you take turns having white.', '<b>Pawns</b> go straight ahead and take diagonally. The first time, a pawn may go two steps. When it reaches the other side it turns into a queen, or something else if you like.', 'The <b>rook</b> goes straight, the <b>bishop</b> diagonally, and the <b>queen</b> both. The <b>knight</b> jumps in an L: two squares one way, one to the side. The <b>king</b> goes one step.', 'You take a piece by landing on it.', 'When a king could be taken next, that\'s <b>check</b>, and it has to be dealt with right away. If that can\'t be done, it\'s <b>checkmate</b>, and the game is over.', '<b>Castling:</b> if the king and a rook haven\'t moved yet and nothing is between them, the king can go two squares toward the rook, which then jumps over it. Not while the king is in check, or through a square where it would be.', 'It\'s a tie if a player can\'t move without being in check, if the same position comes up three times, or if there are 50 turns without a pawn moving or anything being taken.', '<b>Checkmate puzzles:</b> there\'s only one right first move. A wrong try isn\'t held against you, and you see why it doesn\'t work.', 'As a rule of thumb, a pawn is worth 1, a knight or bishop 3, a rook 5 and a queen 9.'],
  keys: 'The arrow keys go from square to square, and Enter picks a piece or puts it down.',
  levels: Object.fromEntries([...Object.entries(LV).map(([k, v]) => [k, { name: v.name || Up(k), info: v.info, little: v.little, head: v.head, noTime: true, ...(v.mate ? { unit: 'puzzle' } : {}) }]), ['daily', { ...ZOG.daily('Checkmate of the day'), unit: 'puzzle' }]]),
  options: [{ key: 'risk', label: 'Mark my pieces that are in danger', def: false }, { key: 'spin', label: 'Two players: turn the board around every turn', def: false }],
  make(r, level, breathe, num) { const L = LV[level]; if (!L || L.mate) return puzzle(r, L ? L.mate : { easy: 1, medium: 2 }[ZOG.dayLevel(num)] || 3, breathe); return { wit: L.wit, me: L.wit && !(num & 1) ? 1 : 0, seed: int(r, 1e9) }; }, start,
  won: (p, s) => s.end !== undefined && (p.mate || p.wit ? s.end === p.me : true), lost: (p, s) => s.end === undefined || !p.wit ? '' : s.end === 2 ? TIE[s.why] : s.end !== p.me ? `Checkmate. ${Up(bird(p))} wins in ${many(turns(s), 'move')}.` : '',
  extra: (p, s) => p.mate ? `Checkmate${s.miss ? ` after ${many(s.miss, 'wrong try', 'wrong tries')}` : ', on the first try'}.` : p.wit ? `Checkmate! You beat ${bird(p)} in ${many(turns(s), 'move')}.` : s.end === 2 ? TIE[s.why] : `Checkmate! ${Up(SIDE[s.end])} wins in ${many(turns(s), 'move')}.`,
  aside: (p, s) => { const q = s.slip; return q && p.wit && s.end !== p.me ? `<p>Your biggest slip was move ${q.n}, ${NAME[q.k]} to ${at(q.to)}. ${q.mate ? 'It let the king be trapped.' : q.f === q.to ? `The ${NAME[q.x]} could be taken there.` : `It left your ${NAME[q.x]} on ${at(q.f)} open to be taken.`}</p>` : ''; },
  clock: (p, s) => p.mate ? `Mate in ${Math.max(1, p.mate - (s.n >> 1))}` : `Move ${s.end === undefined ? (s.n >> 1) + 1 : turns(s)}`,
  status(p, s, G) {
    if (G && G.say) return G.say; if (s.end !== undefined) return ''; const left = p.mate - (s.n >> 1); if (p.mate) return s.t !== p.me ? 'That\'s the one! Now they have to move.' : s.n ? `Right! ${left > 1 ? `Now it's checkmate in ${left} moves.` : 'Now finish it: checkmate in one move.'}` : `You play ${SIDE[p.me]}. Find the checkmate in ${left > 1 ? `${left} moves` : 'one move'}.`;
    if (!p.wit) return `${Up(SIDE[s.t])}'s turn.${s.chk ? ' Check!' : ''}`; if (s.t !== p.me) return `${Up(bird(p))} is thinking.`; if (!s.n) return 'You play white, so you begin. Tap a piece to see where it can go.'; const k = NAME[s.b[s.last[1]] & 7], t = at(s.last[1]);
    return `${s.x ? `${Up(bird(p))} took your ${NAME[s.x]} on ${t}.` : `${Up(bird(p))} moved a ${k} to ${t}.`.replace(/a (king|queen)/, 'the $1')} ${s.chk ? 'Check! Your king is in danger.' : s.n < 2 ? 'You play black. Your turn.' : 'Your turn.'}`;
  },
  hint(p, s) {
    if ((p.wit || p.mate) && s.t !== p.me) return { text: `It's ${p.wit ? bird(p) + '\'s' : 'their'} turn.`, label: '' };
    if (p.mate) { const E = rules(s); E.late = 1e15; const M = E.mates(p.mate - (s.n >> 1), 1)[0]; return { m: M, k: flat(FROM(M)), label: 'Play it', text: s.n ? `${p.mate - (s.n >> 1) > 1 ? 'Go on' : 'Finish it'} with the ${NAME[s.b[flat(FROM(M))] & 7]} on ${at(flat(FROM(M)))}.` : `It starts with the ${NAME[s.b[flat(FROM(M))] & 7]} on ${at(flat(FROM(M)))}.`, act: s => settle(s, M) }; }
    const q = run(head().think(s, { most: 30, ms: 600 }, null)); return { m: q.m, k: flat(FROM(q.m)), to: flat(TO(q.m)), label: 'Play it', text: why(s, q.m, q.v), act: s => settle(s, q.m) };
  },
  view(G) {
    const { p } = G, wide = G.tall && G.tall < .9, W = wide ? 12.7 : 8.3, H = wide ? 8.3 : ZOG.filled(G, W, 10.4, 12.4, 10.7), X0 = .15, Y0 = wide ? .15 : (H - 8) / 2, still = ZOG.still(), S = () => G.s, me = () => p.wit || p.mate ? p.me : S().t, mine = () => !G.won && S().end === undefined && (!p.wit && !p.mate || S().t === p.me), F = 'Roboto,system-ui,sans-serif';
    let sel = -1, over = null, ask = null, no = null, anim = null, raf = 0, job = null, seen = null, seenN = -1, was = null, let_ = false, before = null, cache = null; const flip = () => p.wit || p.mate ? p.me === 1 : G.opt('spin') && S().t === 1;
    const xy = i => flip() ? [X0 + 7 - (i & 7), Y0 + (i >> 3)] : [X0 + (i & 7), Y0 + 7 - (i >> 3)], sq = (x, y) => { const c = Math.floor(x - X0), r = Math.floor(y - Y0); return c < 0 || r < 0 || c > 7 || r > 7 ? -1 : flip() ? r * 8 + 7 - c : (7 - r) * 8 + c; };
    /** Everything you could do right now, as [from, to, move]. */
    const legal = () => { const s = S(); if (!cache || cache.s !== s || cache.n !== s.n) cache = { s, n: s.n, L: s.end === undefined ? rules(s).moves().map(m => [flat(FROM(m)), flat(TO(m)), m]) : [], risk: risky(s, me()) }; return cache.L; }, from = i => legal().filter(q => q[0] === i);
    const back = ZOG.layer(W, H, c => { c.fillStyle = '#1b2436'; c.beginPath(); c.roundRect(X0 - .13, Y0 - .13, 8.26, 8.26, .16); c.fill(); for (let i = 0; i < 64; i++) { const [x, y] = xy(i), dark = !((i >> 3) + i & 1), col = dark ? '#dbe5f3' : '#6f87ad'; c.fillStyle = dark ? '#7a92b8' : '#e6edf7'; c.fillRect(x, y, 1.004, 1.004); c.font = `700 .2px ${F}`; c.fillStyle = dark ? '#eef4fc' : '#56709a'; c.textBaseline = 'alphabetic'; if (x === X0) { c.textAlign = 'left'; c.save(); c.translate(x + .05, y + .22); c.scale(.01, .01); c.font = `700 21px ${F}`; c.fillText((i >> 3) + 1, 0, 0); c.restore(); } if (y === Y0 + 7) { c.save(); c.translate(x + .95, y + .94); c.scale(.01, .01); c.font = `700 21px ${F}`; c.textAlign = 'right'; c.fillText('abcdefgh'[i & 7], 0, 0); c.restore(); } } });
    const HAVE = [0, 8, 2, 2, 2, 1], taken = t => { const n = Array(7).fill(0); for (const v of S().b) if (v && v >> 3 === t) n[v & 7]++; return range(5).flatMap(i => Array(Math.max(0, HAVE[i + 1] - n[i + 1])).fill(i + 1 | t << 3)); }, sum = t => S().b.reduce((a, v) => a + (v && v >> 3 === t ? [0, 1, 3, 3, 5, 9, 0][v & 7] : 0), 0);
    /** The strip of one player: a name, and what they took. */
    const seat = (c, t, top) => {
      const s = S(), x = wide ? 8.5 : X0 - .1, w = wide ? 4.1 : 8.2, h = wide ? 2.5 : Math.min(1.15, Y0 - .3), y = wide ? top ? .05 : H - h - .05 : top ? Y0 - .22 - h : Y0 + 8.22, on = s.end === undefined ? s.t === t : s.end === t; c.fillStyle = on ? '#f6e3ab' : '#8397ba'; c.beginPath(); c.roundRect(x, y, w, h, .26); c.fill();
      const name = p.mate ? t === p.me ? 'You' : Up(SIDE[t]) : p.wit ? t === p.me ? 'You' : Up(BIRD[p.wit]) : Up(SIDE[t]), col = on ? '#2a2113' : '#141c2c', row = wide ? .75 : h; man(c, 6 | t << 3, x + .12, y + row / 2 - .36, .72); caption(c, name, x + .98, y + row / 2 + .02, .46, col, null, 'left');
      const L = taken(t ^ 1), up = sum(t) - sum(t ^ 1), x1 = wide ? x + .14 : x + 3.1, y1 = wide ? y + .95 : y + h / 2 - .27, z = .54, gap = wide ? .3 : Math.min(.3, 3.6 / Math.max(1, L.length)); let lx = x1, ly = y1; L.forEach((v, i) => { if (i && v !== L[i - 1]) lx += .1; if (wide && lx > x + w - .6) { lx = x1; ly += .62; } man(c, v, lx, ly, z); lx += gap; }); if (up > 0) { if (wide && lx > x + w - .9) { lx = x1 - .2; ly += .62; } caption(c, `+${up}`, lx + .62, ly + .28, .36, col, null); }
    };
    const glow = (c, i, col) => { const [x, y] = xy(i); c.fillStyle = col; c.fillRect(x, y, 1, 1); }, ring = (c, i, col, w = .07) => { const [x, y] = xy(i); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.roundRect(x + w / 2 + .02, y + w / 2 + .02, .96 - w, .96 - w, .12); c.stroke(); };
    const arrow = (c, a, b, col) => { const [x0, y0] = xy(a).map(v => v + .5), [x1, y1] = xy(b).map(v => v + .5), d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d, hx = x1 - ux * .42, hy = y1 - uy * .42; c.strokeStyle = c.fillStyle = col; c.lineWidth = .17; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 + ux * .3, y0 + uy * .3); c.lineTo(hx, hy); c.stroke(); c.beginPath(); c.moveTo(x1 - ux * .06, y1 - uy * .06); c.lineTo(hx - uy * .27, hy + ux * .27); c.lineTo(hx + uy * .27, hy - ux * .27); c.closePath(); c.fill(); };
    const menu = () => { const [x] = xy(ask.t), x0 = Math.max(X0, Math.min(X0 + 4, x - 1.5)); return [5, 4, 3, 2].map((k, i) => [k, x0 + i, Y0 + 3.4]); };
    const paint = ZOG.sketch(G, W, H, c => {
      const s = S(), t = now(), h = G.hint, u = anim ? Math.min(1, (t - anim.t) / anim.ms) : 1, e = u * u * (3 - 2 * u); c.clearRect(0, 0, W, H); back(c, flip() ? 'b' : 'w'); { const low = p.wit || p.mate ? p.me : flip() ? 1 : 0; seat(c, low ^ 1, true); seat(c, low, false); } const L = legal();
      if (s.last) { glow(c, s.last[0], 'rgba(255,214,90,.42)'); glow(c, s.last[1], 'rgba(255,214,90,.6)'); } if (s.chk && s.end !== 2) { const i = s.b.indexOf(6 | s.t << 3), [x, y] = xy(i); c.fillStyle = 'rgba(226,54,40,.78)'; c.beginPath(); c.arc(x + .5, y + .5, .5, 0, 7); c.fill(); }
      if (h && h.k !== undefined && h.k >= 0) ring(c, h.k, '#ffc94d', .12); if (sel >= 0) glow(c, sel, 'rgba(120,210,120,.65)');
      const hide = new Set(anim ? anim.L.map(q => q[1]) : []); if (sel >= 0 && over) hide.add(sel); if (ask) hide.add(ask.f); if (anim && anim.x && u < .8) { const [x, y] = xy(anim.at); c.globalAlpha = 1 - u / .8; man(c, anim.x, x, y, 1); c.globalAlpha = 1; } for (let i = 0; i < 64; i++) if (s.b[i] && !hide.has(i)) man(c, s.b[i], ...xy(i), 1);
      if (sel >= 0 && !ask) for (const i of new Set(L.filter(q => q[0] === sel).map(q => q[1]))) { const [x, y] = xy(i); if (s.b[i]) { c.strokeStyle = 'rgba(24,96,48,.95)'; c.lineWidth = .09; c.beginPath(); c.arc(x + .5, y + .5, .44, 0, 7); c.stroke(); } else { c.fillStyle = 'rgba(24,96,48,.72)'; c.beginPath(); c.arc(x + .5, y + .5, .16, 0, 7); c.fill(); } }
      if (mine() && !anim && (p.wit === 1 || G.opt('risk')) && !p.mate) for (const i of cache.risk) if (i !== sel) { const [x, y] = xy(i); ZOG.sprite(c, 'rkrisk', [-.2, -.2, .4, .4], x + .8, y + .2, 1, k => { k.fillStyle = '#c62a1a'; k.strokeStyle = '#fff'; k.lineWidth = .035; k.beginPath(); k.arc(0, 0, .17, 0, 7); k.fill(); k.stroke(); k.fillStyle = '#fff'; k.beginPath(); k.roundRect(-.026, -.1, .052, .12, .02); k.fill(); k.beginPath(); k.arc(0, .075, .032, 0, 7); k.fill(); }); }
      if (h && h.to !== undefined && !anim) arrow(c, h.k, h.to, 'rgba(255,190,40,.9)'); if (no && !anim) { ring(c, no[0], '#d8362a', .1); arrow(c, no[0], no[1], 'rgba(216,54,42,.88)'); }
      if (anim) for (const [a, b, v] of anim.L) { const [x0, y0] = xy(a), [x1, y1] = xy(b); man(c, v, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, 1); }
      if (ask) { const M = menu(); c.fillStyle = 'rgba(10,16,28,.55)'; c.fillRect(X0, Y0, 8, 8); c.fillStyle = '#f4e3b2'; c.beginPath(); c.roundRect(M[0][1] - .1, M[0][2] - .1, 4.2, 1.2, .2); c.fill(); for (const [k, x, y] of M) man(c, k | s.t << 3, x, y, 1); } else if (over && sel >= 0) { const i = sq(over[0], over[1]); if (i >= 0 && L.some(q => q[0] === sel && q[1] === i)) ring(c, i, '#1f7a3d', .1); man(c, s.b[sel], over[0] - .7, over[1] - 1.15, 1.4); }
    });
    const go = () => { cancelAnimationFrame(raf); const step = () => { if (anim && now() >= anim.t + anim.ms) anim = null; paint(); if (anim && G.alive()) raf = requestAnimationFrame(step); }; step(); }, tell = t => { G.hint = null; G.say = t; const say = t; G.live(); G.say = say; };
    /** Your move. In a puzzle it only counts if it's the right one, and otherwise you see what goes wrong. */
    function play(m, dropped) {
      const s = S(); sel = -1; over = null; ask = null; no = null; let_ = !!dropped; G.hint = null; G.say = '';
      if (p.mate) { const E = rules(s), left = p.mate - (s.n >> 1); E.late = 1e15; E.make(m); const chk = E.check(); if (!(left > 1 || chk) || !E.caught(left)) { s.miss++; let r = 0; for (const q of E.moves()) { E.make(q); const ok = left > 1 && E.mate(left - 1); E.back(); if (!ok) { r = q; break; } } const k = r && NAME[E.b[FROM(r)] & 7], y = r && E.b[TO(r)] & 7, t = r && at(flat(TO(r))); no = r ? [flat(FROM(r)), flat(TO(r))] : null; ZOG.noise('tap'); return tell(!r ? 'That would be stalemate: they can\'t move, but the king isn\'t in check.' : left < 2 && !chk ? 'That\'s not check yet. Attack the king so that it has nowhere to go.' : `Not that one. ${Up(SIDE[p.me ^ 1])} ${y ? `takes your ${NAME[y]} with the ${k}` : `answers ${k} to ${t}`}${left > 1 ? `, and then there's no checkmate in ${left > 2 ? `${left - 1} moves` : 'one move'}` : ''}.`); } }
      if (p.wit) before = { s: clone(s), m }; G.commit(s => settle(s, m));
    }
    /** The computer's turn: it thinks a little at a time, so the screen never freezes. */
    function ponder() {
      const s = S(); if (!(p.wit || p.mate) || s.t === p.me || G.won || s.end !== undefined || job && job.s === s && job.n === s.n) return; const J = job = { s, n: s.n }, el = G.el.firstChild, t0 = now(), wait = (anim ? anim.ms : 0) + (still ? 250 : 420), ok = () => job === J && G.s === s && s.n === J.n && !G.won && G.el.firstChild === el; let T = null;
      const step = () => { if (!ok()) return; if (!G.alive()) { if (document.hidden) setTimeout(step, 300); else job = null; return; } if (anim) return setTimeout(step, 40); if (!T) { if (p.wit && before && before.s.n === s.n - 1) judge(before.s, before.m, s); before = null; T = p.mate ? defend(s) : think(s, p.wit, rng(p.seed + s.n * 7919 >>> 0)); return setTimeout(step, 0); } const end = now() + 10; while (!J.ok && now() < end) { const q = T.next(); if (q.done) { J.ok = true; J.m = q.value; } } if (!J.ok) return setTimeout(step, 0); const left = t0 + wait - now(); if (left > 0) return setTimeout(step, left); job = null; G.hint = null; settle(s, J.m); G.check(); };
      setTimeout(step, 30);
    }
    function* defend(s) { const E = rules(s), left = p.mate - (s.n + 1 >> 1); E.late = 1e15; const L = E.moves(), hard = L.filter(m => { if (left < 2) return true; E.make(m); const q = E.mate(left - 1); E.back(); return !q; }), r = rng(s.n * 31 + p.num * 977); return pick(r, hard.length ? hard : L); }
    /** Picks a piece up, puts it down, or says why not. */
    function step(i, dropped) {
      const s = S(); no = null; if (i < 0) { sel = -1; return tell(''); } const v = s.b[i];
      if (sel >= 0 && i !== sel) { const M = from(sel).filter(q => q[1] === i); if (M.length > 1) { ask = { f: sel, t: i, M }; over = null; G.say = 'What should the pawn turn into?'; return tell(G.say); } if (M.length) return play(M[0][2], dropped); }
      if (v && v >> 3 === s.t) { if (sel === i) { sel = -1; return tell(''); } if (from(i).length) { sel = i; ZOG.noise('tap', .6); return tell(p.wit === 1 ? TEACH[v & 7] : ''); } sel = -1; const k = NAME[v & 7]; return tell(s.chk ? 'You\'re in check, and that one can\'t help. Move the king, get in between, or take the attacker.' : pinned(s, i) ? `If that ${k} moves, your king can be taken.` : `That ${k} can't go anywhere right now.`); }
      const k = sel >= 0 ? s.b[sel] & 7 : 0, stop = k && rules(s) && loose(s, sel, i); if (stop) { const t = s.chk ? 'You\'re in check. That move doesn\'t help your king.' : k === 6 ? 'The king can\'t go there. It would be taken.' : 'That would leave your king open to be taken.'; return tell(t); } if (k === 6 && (i >> 3) === (sel >> 3) && Math.abs(i - sel) === 2 && s.c) { const E = rules(s), a = wide16(sel), d = i > sel ? 1 : -1; let clear = true; for (let q = a + d; !(q & 136) && (E.b[q] & 7) !== 4; q += d) if (E.b[q]) clear = false; return tell(s.chk ? 'You can\'t castle while you\'re in check.' : !clear ? 'You can\'t castle yet: there\'s still something between the king and the rook.' : E.hit(a + d, s.t ^ 1) || E.hit(a + 2 * d, s.t ^ 1) ? 'You can\'t castle that way now. The king would cross a square where it can be taken.' : 'You can\'t castle that way anymore. The king or that rook has moved.'); } sel = -1; tell('');
    }
    /** Would this be a move, if it weren't for the king? */
    const loose = (s, f, t) => { const E = rules(s), k = s.b[f] & 7, a = wide16(f), b = wide16(t); if (k === 1) { const d = s.t ? -16 : 16; return s.b[t] ? reaches(E, a, b, 1, s.t) : b === a + d || b === a + 2 * d && (f >> 3) === (s.t ? 6 : 1) && !E.b[a + d]; } return reaches(E, a, b, k, s.t); }, pinned = (s, i) => range(64).some(t => (!s.b[t] || s.b[t] >> 3 !== s.t) && loose(s, i, t));
    const spots = () => { if (!mine() || anim) return []; const s = S(); if (ask) return menu().map(([k, x, y], i) => ({ id: 'u' + k, x, y, w: 1, h: 1, say: Up(NAME[k]), go: () => promote(k) })); const to = sel >= 0 ? new Set(from(sel).map(q => q[1])) : new Set(), I = new Set([...to, ...legal().map(q => q[0])]); return [...I].map(i => { const [x, y] = xy(i), v = s.b[i]; return { id: i, x, y, w: 1, h: 1, first: to.has(i), say: `${to.has(i) ? v ? `Take the ${NAME[v & 7]} on` : 'Go to' : `${i === sel ? 'Picked: ' : ''}${NAME[v & 7]} on`} ${at(i)}`.replace(/^./, q => q.toUpperCase()), go: () => step(i) }; }).sort((a, b) => a.y - b.y || a.x - b.x); };
    const promote = k => { const m = ask.M.find(q => (q[2] >> 14 & 7) === k); play(m[2]); };
    return {
      w: W, h: H, spots,
      draw() {
        const s = S(); if (s !== seen || s.n !== seenN) { sel = -1; over = null; ask = null; if (s !== seen || s.n !== seenN + 1) no = null; anim = null; if (s === seen && s.n === seenN + 1 && !still && !let_) { const [f, t] = s.last, v = was[f], x = was[t] || (s.x && (v & 7) === 1 ? 1 | (s.t << 3) : 0), L = [[f, t, v]]; if ((v & 7) === 6 && Math.abs(t - f) === 2) { const a = t > f ? t + 1 : t - 2, b = t > f ? t - 1 : t + 1; L.push([a, b, was[a]]); } anim = { L, x, at: was[t] || !x ? t : (f & 56) | (t & 7), t: now(), ms: 230 }; } let_ = false; if (s !== seen) before = null; seen = s; seenN = s.n; was = s.b.slice(); } if (G.hint) { sel = -1; ask = null; } go(); ponder();
      },
      tap(x, y) { if (!mine() || anim) return; if (ask) { const q = menu().find(([, a, b]) => x >= a && x < a + 1 && y >= b - .1 && y < b + 1.1); if (q) return promote(q[0]); ask = null; sel = -1; return tell(''); } step(sq(x, y)); },
      drag(x, y, x0, y0, first) { if (!mine() || anim || ask) return false; if (first) { const i = sq(x0, y0); if (i < 0 || !S().b[i] || S().b[i] >> 3 !== S().t) return false; if (!from(i).length) { sel = -1; step(i); return false; } if (sel !== i) { sel = -1; step(i); } } if (sel < 0) return false; over = [x, y]; paint(); return true; },
      drop(x, y) { over = null; if (!mine() || sel < 0) return paint(); const L = from(sel), i = [sq(x, y), sq(x, y - .45)].find(i => i >= 0 && L.some(q => q[1] === i)); if (i !== undefined) step(i, true); else { const q = sq(x, y); if (q >= 0 && q !== sel && !(S().b[q] && S().b[q] >> 3 === S().t)) step(q); else paint(); } }
    };
  }
});
ZOG.get('rookery').parts = { LV, engine, settle, think, puzzle, judge, risky, why, rules, start, run, MIND, word };
}
