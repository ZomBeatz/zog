/* Honkout: get the ice cream van out of a jammed beach car park. Cars only roll forward and back. */
{
const { int, range, HUES, guide, brag } = ZOG;
const N = 6, ROW = 2, LV = { easy: { cars: [6, 8], best: [4, 9] }, medium: { cars: [8, 11], best: [10, 14] }, hard: { cars: [10, 12], best: [15, 21] }, expert: { cars: [11, 13], best: [22, 70] } };
/* A car is [upright, lane, length]. Its place along the lane is what changes. Car 0 is the van, lying in ROW and leaving on the right. */
const grid = (C, o) => { const g = new Int8Array(N * N).fill(-1); C.forEach(([v, l, n], i) => { for (let k = 0; k < n; k++) g[v ? (o[i] + k) * N + l : l * N + o[i] + k] = i; }); return g; };
/** How far car i can roll back and forward from here. */
function reach(C, o, i, g = grid(C, o)) {
  const [v, l, n] = C[i], at = k => g[v ? k * N + l : l * N + k]; let a = o[i], b = o[i];
  while (a > 0 && at(a - 1) < 0) a--; while (b + n < N && at(b + n) < 0) b++; return [a, b];
}
const out = o => o[0] === N - 2;
/* The search looks at thousands of positions for every jam it tries, so it works in arrays that are made once and used again. A position is one place along the lane for each car.
   New jams have at most TRY positions, which keeps them quick to make, but jams saved from before can have up to CAP. */
const TRY = 2000, CAP = 6000, ROOM = CAP + 64, HASH = 1 << 14; let desk = null;
/** Every position you can reach from o, nearest first, or null if there are more than `most`. If `quick`, just the shortest way out. */
function explore(C, o, quick, most = CAP) {
  const T = desk = desk || { keys: new Int32Array(HASH), at: new Int32Array(HASH), pos: new Uint8Array(ROOM * 16), id: new Int32Array(ROOM), from: new Int32Array(ROOM), move: new Int32Array(ROOM), links: new Int32Array(ROOM * 40), ends: new Int32Array(ROOM + 1), far: new Int16Array(ROOM), line: new Int32Array(ROOM) };
  const { keys, at, pos, id, from, move, links, ends } = T, n = C.length, unit = C.map((_, i) => 5 ** (n - 1 - i)); let count = 1, m = 0, first = 0;
  // Which squares are taken fits in two numbers of 18 bits. squares = one square of a car's lane, and body = the car standing at a place.
  const squares = new Int32Array(n * N * 2), body = new Int32Array(n * N * 2), bit = (i, k) => { const [v, l] = C[i], q = v ? k * N + l : l * N + k; return q < 18 ? [1 << q, 0] : [0, 1 << q - 18]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const [a, b] = bit(i, k), q = (i * N + k) * 2; squares[q] = a; squares[q + 1] = b; let x = 0, y = 0; for (let e = k; e < Math.min(N, k + C[i][2]); e++) { const [c, d] = bit(i, e); x |= c; y |= d; } body[q] = x; body[q + 1] = y; }
  const size = C.map(c => c[2]); keys.fill(0); for (let i = 0; i < n; i++) { pos[i] = o[i]; first += o[i] * unit[i]; } id[0] = first; { const h = Math.imul(first, 0x9E3779B1) >>> 18; keys[h] = first + 1; at[h] = 0; }
  for (let q = 0; q < count; q++) {
    const s = q * 16; if (quick && pos[s] === N - 2) { const way = []; for (let e = q; e; e = from[e]) way.unshift([move[e] >> 3, move[e] & 7]); return way; } if (count > most) return null;
    let lo = 0, hi = 0; for (let i = 0; i < n; i++) { const b = (i * N + pos[s + i]) * 2; lo |= body[b]; hi |= body[b + 1]; } ends[q] = m;
    for (let i = n - 1; i >= 0; i--) {
      const now = pos[s + i], w = i * N * 2, end = N - size[i]; let a = now, b = now; while (a > 0 && !(lo & squares[w + a * 2 - 2] | hi & squares[w + a * 2 - 1])) a--; for (let e = w + size[i] * 2; b < end && !(lo & squares[e + b * 2] | hi & squares[e + b * 2 + 1]);) b++;
      for (let t = a; t <= b; t++) if (t !== now) {
        const y = id[q] + (t - now) * unit[i]; let h = Math.imul(y, 0x9E3779B1) >>> 18, k; while ((k = keys[h]) && k !== y + 1) h = h + 1 & HASH - 1; let j = at[h];
        if (!k) { j = count++; keys[h] = y + 1; at[h] = j; id[j] = y; from[j] = q; move[j] = i * 8 + t; for (let e = 0; e < n; e++) pos[j * 16 + e] = pos[s + e]; pos[j * 16 + i] = t; } links[m++] = j;
      }
    }
  }
  ends[count] = m; return quick ? null : { count, place: j => Array.from(pos.subarray(j * 16, j * 16 + n)) };
}
/** How far the worst position these cars can get into is from the nearest way out. line lists positions from nearest to furthest, until the next search. */
function survey(C, o, most) {
  const all = explore(C, o, false, most); if (!all) return null; const { pos, links, ends, far, line } = desk; let n = 0;
  for (let j = 0; j < all.count; j++) if (pos[j * 16] === N - 2) { far[j] = 0; line[n++] = j; } else far[j] = -1;
  for (let q = 0; q < n; q++) for (let e = ends[line[q]]; e < ends[line[q] + 1]; e++) { const j = links[e]; if (far[j] < 0) { far[j] = far[line[q]] + 1; line[n++] = j; } } // every roll can be undone, so the same links lead back
  return { worst: n ? far[line[n - 1]] : -1, line: line.subarray(0, n), far, place: all.place };
}
/** Try to squeeze in one more parked car. */
function park(r, C, o) {
  for (let t = 0; t < 40; t++) {
    const v = r() < .55 ? 1 : 0, l = int(r, N), n = r() < .68 ? 2 : 3, at = int(r, N - n + 1); if (!v && l === ROW) continue; const g = grid(C, o);
    if (range(n).every(q => g[v ? (at + q) * N + l : l * N + at + q] < 0)) { C.push([v, l, n]); o.push(at); return true; }
  }
  return false;
}
/** Start with any jam and keep swapping cars for ones that make it harder. */
async function make(r, level, breathe) {
  const { cars, best } = LV[level], k = cars[0] + int(r, cars[1] - cars[0] + 1); let C = [[0, ROW, 2]], o = [int(r, 3)], worst = -1;
  while (C.length < k) if (!park(r, C, o)) return null;
  for (let t = 0; t < 120; t++) {
    let c = C, z = o; if (t) { c = C.slice(); z = o.slice(); for (let q = r() < .4 ? 2 : 1; q > 0; q--) { const i = 1 + int(r, c.length - 1); c.splice(i, 1); z.splice(i, 1); } while (c.length < k) if (!park(r, c, z)) break; if (c.length < cars[0]) continue; }
    const v = survey(c, z, TRY); await breathe(); if (!v || v.worst < 0 || v.worst < worst) { if (!t) return null; continue; } C = c; o = z; worst = v.worst; if (worst >= best[0]) break;
  }
  if (worst < best[0]) return null; const { line, far, place } = survey(C, o, TRY), top = Math.min(best[1], worst), fit = line.filter(j => far[j] >= Math.max(best[0], top - 3) && far[j] <= top), j = fit[int(r, fit.length)];
  return { cars: C, at: place(j), best: far[j] };
}
const start = p => ({ o: p.at.slice(), n: 0 }), roll = (p, s, [i, t]) => { if (t === s.o[i]) return; s.o[i] = t; s.n++; };
const help = guide((p, s) => explore(p.cars, s.o, true), roll, start);

/* ---------- Looks: every car is drawn lying down, facing right, with its back left corner at 0 0 ---------- */
const wheels = n => `<path d="M.25.03H.55V.97H.25zM${n - .58}.03h.3V.97h-.3z" fill="#20222e"/>`;
const auto = (n, c) => `${wheels(n)}<rect x=".08" y=".1" width="${n - .16}" height=".8" rx=".24" fill="${c}"/><path d="M${n - .85}.2Q${n - .62}.5 ${n - .85}.8L${n - 1.1}.72V.28z" fill="#cbe9ff"/><path d="M.3.24Q.2.5.3.76L.5.7V.3z" fill="#cbe9ff"/><rect x=".5" y=".22" width="${n - 1.6 + .02}" height=".56" rx=".1" fill="#fff" opacity=".22"/><path d="M${n - .17}.2v.14M${n - .17}.66v.14" stroke="#fff6c9" stroke-width=".09" stroke-linecap="round"/>`;
const VAN = `${wheels(2)}<rect x=".04" y=".06" width="1.92" height=".88" rx=".16" fill="#fff"/><path d="M.04.24H1.3V.36H.04zM.04.64H1.3V.76H.04z" fill="#ff8fbd"/><path d="M1.42.14Q1.6.5 1.42.86H1.62Q1.76.5 1.62.14z" fill="#8fd3ee"/><path d="M.4.5L1 .32V.68z" fill="#e0a92e"/><circle cx="1.05" cy=".5" r=".22" fill="#ff6f9f"/><circle cx="1.12" cy=".44" r=".06" fill="#fff"/><path d="M1.88.2v.14M1.88.66v.14" stroke="#ffd23f" stroke-width=".1" stroke-linecap="round"/>`;
const TINTS = [1, 3, 5, 4, 6, 0, 9, 10, 8, 2, 7, 11].map(i => HUES[i]);

ZOG.add({
  id: 'honkout', name: 'Honkout', kind: 'Traffic jam escape',
  goal: 'Can YOU get out? Roll the parked cars out of the way until the ice cream van can drive off to the beach.',
  theme: { bg: '#fff0b8', rise: '#ffdf7a', line: '#d9a42c', text: '#35270f', dim: '#6a5220', hot: '#c2255c', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#5b6275"/><path d="M96 0H120V90H96z" fill="#f2d58a"/><path d="M112 0Q106 12 112 24T112 48 112 72 112 96H120V0z" fill="#4fb3d9"/><path d="M0 30H96M0 60H96" stroke="#fff" stroke-width="2" stroke-dasharray="8 7" opacity=".6"/><g transform="translate(6 32) scale(27)">${VAN}</g><g transform="translate(92 2) rotate(90) scale(27)">${auto(2, HUES[1])}</g><g transform="translate(6 62) scale(27)">${auto(3, HUES[3])}</g><g transform="translate(6 1) scale(27)">${auto(2, HUES[5])}</g>`,
  rules: ['Drag a car to roll it. Cars only go forward and back, never sideways.', 'You can also tap a car to roll it as far as it goes.', 'Clear the way until the ice cream van reaches the gap on the right.', 'Every jam can be solved. The game knows the fewest moves it takes, and tells you when you win.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.best[1] > 60 ? `${v.best[0]} moves or more` : `${v.best[0]} to ${v.best[1]} moves` }])),
  make, start, won: (p, s) => out(s.o),
  rate: (p, s) => [s.n <= p.best ? 3 : s.n <= p.best * 1.3 + 1 ? 2 : 1, 'Get out in the fewest moves for all three stars.'],
  extra: (p, s) => s.n <= p.best ? `Out in ${s.n} moves, and nobody can beat that!` : `Out in ${s.n} moves. It can be done in ${p.best}. ${brag(p)}`,
  status: (p, s) => s.n ? `${s.n} ${s.n === 1 ? 'move' : 'moves'} so far.` : `Get the van to the gap. It can be done in ${p.best} moves.`,
  hint(p, s, G) {
    const m = help.next(p, s); if (!m) return help.back(p, s, G); const [i, t] = m, d = t - s.o[i], up = p.cars[i][0];
    return { i, t, label: 'Roll it', act: s => roll(p, s, m), text: i ? `Roll this car ${up ? d > 0 ? 'down' : 'up' : d > 0 ? 'right' : 'left'} ${Math.abs(d)}.` : out([t]) ? 'The way is clear. Go!' : `Move the van ${d > 0 ? 'forward' : 'back'} ${Math.abs(d)}.` };
  },
  view(G) {
    const { p, el } = G, B = .32, W = N + B * 2 + .5, H = N + B * 2, place = (i, k) => { const [v, l] = p.cars[i]; return v ? `translate(${B + l + 1}px,${B + k}px) rotate(90deg)` : `translate(${B + k}px,${B + l}px)`; };
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><path d="M${W - .8} 0H${W - .3}Q${W} 0 ${W} .3V${H - .3}Q${W} ${H} ${W - .3} ${H}H${W - .8}z" fill="#f2d58a"/><rect width="${W - .5}" height="${H}" rx=".3" fill="#7b8398"/><rect x="${B}" y="${B}" width="${N}" height="${N}" fill="#5b6275"/><path d="M${W - .5 - B - .01} ${B + ROW}H${W}V${B + ROW + 1}H${W - .5 - B - .01}z" fill="#5b6275"/><path d="${range(5).map(i => `M${B} ${B + i + 1}h${N}M${B + i + 1} ${B}v${N}`).join('')}" stroke="#7b8398" stroke-width=".03" stroke-dasharray=".18 .14"/><path d="M${W - .72} ${B + ROW + .5}h.42m-.16-.17l.17.17-.17.17" stroke="#fff" stroke-width=".09" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="aim"></g>${p.cars.map((c, i) => `<g class="car" style="transform:${place(i, G.s.o[i])}">${i ? auto(c[2], TINTS[(i - 1) % 12]) : VAN}</g>`).join('')}</svg>`;
    const cars = [...el.querySelectorAll('.car')], aim = el.querySelector('.aim'); let grab = null;
    const hit = (x, y) => { const a = Math.floor(x - B), b = Math.floor(y - B); return a < 0 || b < 0 || a >= N || b >= N ? -1 : grid(p.cars, G.s.o)[b * N + a]; };
    const pull = (x, y, x0, y0) => { const d = grab.v ? y - y0 : x - x0; return Math.max(grab.a, Math.min(grab.b, grab.o + d)); };
    return {
      w: W, h: H,
      draw() {
        grab = null; cars.forEach((c, i) => { c.style.transition = 'transform .16s ease-out'; c.style.transform = place(i, G.s.o[i]); }); const h = G.hint;
        if (G.won) { cars[0].style.transition = 'transform .7s ease-in'; cars[0].style.transform = place(0, N + 6); cars[0].style.opacity = 0; cars[0].style.transition += ',opacity .2s .5s'; } else cars[0].style.opacity = 1;
        aim.innerHTML = h && h.i !== undefined ? (([v, l, n]) => { const a = Math.min(h.t, G.s.o[h.i]), k = Math.abs(h.t - G.s.o[h.i]) + n; return `<rect x="${B + (v ? l : a) + .02}" y="${B + (v ? a : l) + .02}" width="${v ? .96 : k - .04}" height="${v ? k - .04 : .96}" rx=".2" fill="#ffd23f" opacity=".85"/>`; })(p.cars[h.i]) : '';
      },
      drag(x, y, x0, y0, first) {
        if (first) { const i = hit(x0, y0); if (i < 0) return false; const [a, b] = reach(p.cars, G.s.o, i); grab = { i, a, b, o: G.s.o[i], v: p.cars[i][0] }; cars[i].style.transition = 'none'; }
        if (!grab) return false; cars[grab.i].style.transform = place(grab.i, pull(x, y, x0, y0).toFixed(3)); return true;
      },
      drop(x, y, x0, y0) { if (!grab) return; const g = grab, t = Math.round(pull(x, y, x0, y0)); if (t !== g.o) G.commit(s => roll(p, s, [g.i, t])); else this.draw(); },
      tap(x, y) { const i = hit(x, y); if (i < 0) return; const [a, b] = reach(p.cars, G.s.o, i), o = G.s.o[i]; if (a === b) return ZOG.shake(cars[i].firstChild); G.commit(s => roll(p, s, [i, b - o >= o - a ? b : a])); }
    };
  }
});
ZOG.get('honkout').parts = { explore, reach, roll, grid, N };
}
