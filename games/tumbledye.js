/* Tumbledye: roll a wooden block over dye puddles until all six sides are dyed. */
{
const { int, shuffle, range, bits } = ZOG;
const LV = {
  tiny:   { w: 3, h: 3, k: 9, par: [3, 5], need: 2, dyes: [3, 4] }, // only the top has to be dyed
  easy:   { w: 3, h: 4, k: 12, par: [6, 8] }, // a dye in almost every roll, so it can be learned
  medium: { w: 4, h: 4, k: 16, par: [10, 15] },
  hard:   { w: 4, h: 5, k: 16, par: [16, 20] },
  expert: { w: 5, h: 5, k: 16, par: [21, 99] }
};
// Sides: 0 under, 1 top, 2 north, 3 south, 4 east, 5 west. ROLL[d][side] = the side that turns into it.
const DIR = [{ n: 'up', x: 0, y: -1 }, { n: 'right', x: 1, y: 0 }, { n: 'down', x: 0, y: 1 }, { n: 'left', x: -1, y: 0 }];
const ROLL = [[2, 3, 1, 0, 4, 5], [4, 5, 2, 3, 1, 0], [3, 2, 0, 1, 4, 5], [5, 4, 2, 3, 0, 1]];
const TURN = ROLL.map(R => range(64).map(m => R.reduce((o, from, to) => o | ((m >> from) & 1) << to, 0)));

function neighbours(p) {
  const id = new Map(p.cells.map((c, i) => [c, i]));
  return p.cells.map(c => DIR.map(d => {
    const x = c % p.w + d.x, y = Math.floor(c / p.w) + d.y;
    return x < 0 || y < 0 || x >= p.w || y >= p.h || !id.has(y * p.w + x) ? -1 : id.get(y * p.w + x);
  }));
}
/** One roll. The new underside and the floor swap colours. */
function roll(near, K, at, m, d) {
  const to = near[at][d]; if (to < 0) return null;
  let sides = TURN[d][m >> K], floor = m & ((1 << K) - 1);
  if ((sides & 1) !== ((floor >> to) & 1)) { sides ^= 1; floor ^= 1 << to; }
  return [to, floor | sides << K];
}
const seen = { bits: null };
/** Shortest list of rolls to finish, or null. Checks every reachable position, nearest first. */
function* search(p, at0, m0) {
  const K = p.cells.length, near = neighbours(p), goal = (p.need || 63) << K; // which sides have to be dyed
  const size = 2 ** (K + 6 + 4) / 32;
  if (!seen.bits || seen.bits.length < size) seen.bits = new Uint32Array(size); else seen.bits.fill(0);
  const S = seen.bits, q = [at0 * 2 ** (K + 6) + m0], from = [-1], how = [0];
  S[q[0] >>> 5] |= 1 << (q[0] & 31);
  if ((m0 & goal) === goal) return [];
  for (let i = 0; i < q.length; i++) {
    if (i % 20000 === 19999) yield;
    const at = q[i] >>> (K + 6), m = q[i] & ((1 << (K + 6)) - 1);
    for (let d = 0; d < 4; d++) {
      const t = roll(near, K, at, m, d); if (!t) continue;
      const key = t[0] * 2 ** (K + 6) + t[1];
      if (S[key >>> 5] >>> (key & 31) & 1) continue;
      S[key >>> 5] |= 1 << (key & 31); q.push(key); from.push(i); how.push(d);
      if ((t[1] & goal) === goal) { const path = []; for (let j = q.length - 1; j > 0; j = from[j]) path.push(how[j]); return path.reverse(); }
    }
  }
  return null;
}
function solveNow(p, at, m) { const g = search(p, at, m); let r; do r = g.next(); while (!r.done); return r.value; }

async function make(r, level, breathe, num) {
  const L = LV[level === 'daily' ? ZOG.dayLevel(num) : level], all = range(L.w * L.h);
  // Leave gaps in the floor on the larger boards, keeping it in one piece.
  let cells = all;
  while (cells.length > L.k) {
    const c = cells.filter(c => c !== cells[int(r, cells.length)])[int(r, cells.length - 1)], rest = cells.filter(d => d !== c), q = [rest[0]], s = new Set(q);
    while (q.length) { const e = q.pop(); for (const d of rest) if (!s.has(d) && Math.abs(d % L.w - e % L.w) + Math.abs(Math.floor(d / L.w) - Math.floor(e / L.w)) === 1) { s.add(d); q.push(d); } }
    if (s.size === rest.length) cells = rest;
  }
  const p = { w: L.w, h: L.h, cells }, spots = shuffle(r, range(L.k)), at = spots[0];
  if (L.need) p.need = L.need; const floor = spots.slice(1, 1 + (L.dyes ? L.dyes[0] + int(r, L.dyes[1] - L.dyes[0] + 1) : 6)).reduce((m, i) => m | 1 << i, 0);
  const g = search(p, at, floor); let k;
  for (;;) { k = g.next(); if (k.done) break; await new Promise(f => setTimeout(f, 0)); }
  if (!k.value || k.value.length < L.par[0] || k.value.length > L.par[1]) return null;
  return Object.assign(p, { at, floor, par: k.value.length });
}
let replay = null, plan = null; // remembered route, so repeated hints are instant
const PINK = '#c2185b', WOOD = '#e3ac6c';

ZOG.add({
  id: 'tumbledye', name: 'Tumbledye', kind: 'Rolling block',
  goal: 'Roll the block through the dye. Dye soaks into whichever side lands on it, and comes back off on a clean tile. Get all six sides dyed at once.',
  theme: { bg: '#ffb9c8', rise: '#ffd5de', line: '#ee86a0', text: '#3d0f22', dim: '#77304a', hot: '#c2185b', ink: '#fff' },
  art: `<rect width="120" height="90" fill="#ff9db3"/><g fill="#fff1ea"><path d="M14 52h26l-5 19H6zM43 52h26l-1 19H38zM72 52h26l4 19H72zM19 31h23l-3 18H14zM45 31h23l1 18H43zM71 31h23l4 18H72zM5 74h30l-5 19H-3z"/><path d="M38 74h31v19H36zM72 74h31l5 19H72z"/></g><ellipse cx="85" cy="61" rx="11" ry="6.5" fill="${PINK}"/><ellipse cx="27" cy="40" rx="9" ry="5.500" fill="${PINK}"/><ellipse cx="53" cy="84" rx="12" ry="6" fill="${PINK}"/><path d="M36 26l31-7 10 13-31 8z" fill="#f6cd98"/><path d="M46 40l31-8v31l-31 8z" fill="${PINK}"/><path d="M36 26l10 14v31L36 56z" fill="#b9783a"/><path d="M89 20c9 1 15 6 17 14m0 0l-7-4m7 4l4-7" fill="none" stroke="#3d0f22" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`.replace(/\.500/g, '.5'),
  keys: 'Arrow keys or WASD roll the block. Enter picks it up for a look at all its sides.',
  rules: ["Swipe to roll the block one square at a time.", "When a clean side lands on dye, it soaks up the dye. When a dyed side lands on a clean square, the dye comes back off.", "Get all six sides colored to win.", "Tap the block, or the unfolded picture of it, to pick it up. Then drag to look at every side.", "The fewest rolls needed is shown, if you want to match it."],
  levels: { tiny: { name: 'Starter', info: '3 or 4 puddles, and only the top to dye', little: true }, easy: { name: 'Easy', info: 'Small floor, 6 to 8 rolls' }, medium: { name: 'Medium', info: '4 × 4 floor' }, hard: { name: 'Hard', info: 'Floor with gaps' }, expert: { name: 'Expert', info: 'Winding floor, 21 rolls or more' }, daily: ZOG.daily('Daily floor', 'Can you do it in the fewest rolls?') }, room: true,
  share: (p, s) => `${s.rolls <= p.par ? '⭐⭐⭐' : s.rolls <= p.par * 1.3 + 1 ? '⭐⭐' : '⭐'}\n${s.rolls} rolls, and the fewest is ${p.par}`,
  after: (R, { good }) => good && replay ? { text: 'Shortest way', act: b => replay(b) } : null,
  make,
  /** Easy used to allow up to 12 rolls. A board like that waiting from before gives way to a gentler one. */
  adopt(R) { const b = R.boards && R.boards.easy; if (b && b.par > LV.easy.par[1]) { delete R.boards.easy; if (R.games) delete R.games.easy; } },
  start: p => ({ at: p.at, m: p.floor, rolls: 0 }),
  won: (p, s) => (s.m >> p.cells.length & (p.need || 63)) === (p.need || 63),
  rate: (p, s) => [s.rolls <= p.par ? 3 : s.rolls <= p.par * 1.3 + 1 ? 2 : 1, 'Do it in the fewest rolls for all three stars.'],
  extra: (p, s) => s.rolls === p.par ? `${s.rolls} rolls, the fewest possible!` : `${s.rolls} rolls. It can be done in ${p.par}.`,
  status: (p, s, G) => G && G.say ? G.say : p.need ? `Dye the top of the block. ${s.rolls ? `${s.rolls} ${s.rolls === 1 ? 'roll' : 'rolls'} so far` : 'Swipe to roll'} (fewest possible: ${p.par}).` : `${bits(s.m >> p.cells.length)} of 6 sides dyed · ${s.rolls} ${s.rolls === 1 ? 'roll' : 'rolls'} (fewest possible: ${p.par}). Swipe to roll.`,
  hint(p, s) {
    const key = JSON.stringify([p.cells, s.at, s.m]);
    if (!plan || plan.key !== key) plan = { key, path: solveNow(p, s.at, s.m) };
    if (!plan.path) return { text: "It can't be finished from here.", lost: true };
    const d = plan.path[0], left = plan.path.slice(1), to = roll(neighbours(p), p.cells.length, s.at, s.m, d);
    return { text: `Roll ${DIR[d].n}. From here it takes ${plan.path.length} ${plan.path.length === 1 ? 'roll' : 'rolls'}.`, label: `Roll ${DIR[d].n}`, to: to[0],
      act: s => { s.at = to[0]; s.m = to[1]; s.rolls++; plan = { key: JSON.stringify([p.cells, s.at, s.m]), path: left }; } };
  },
  view(G) {
    const { p, el, pad } = G, K = p.cells.length, near = neighbours(p), Y = .84, UP = .62, SK = .2;
    const X = (x, z) => x + z * SK + .08, Yy = (y, z) => y * Y - z * UP + .72;
    const w = p.w + .36, h = p.h * Y + .86, pos = i => [p.cells[i] % p.w, Math.floor(p.cells[i] / p.w)];
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}"><g class="floor"></g><g class="block"></g></svg>`;
    const floor = el.querySelector('.floor'), block = el.querySelector('.block');
    pad.innerHTML = '<svg viewBox="0 0 150 66" style="height:78px;margin:auto" aria-hidden="true"></svg>';
    const net = pad.firstChild; // kept, as a roll can finish after leaving the game
    let shown = null, frame = 0, held = null;
    const blob = (x, y) => `<path transform="translate(${X(x + .5, 0)} ${Yy(y + .5, 0)}) scale(1 ${Y})" d="M-.36-.02C-.38-.25-.17-.36.02-.33S.39-.24.36.03.23.37 0 .34-.34.2-.36-.02z" fill="${PINK}"/><ellipse cx="${X(x + .38, 0)}" cy="${Yy(y + .36, 0)}" rx=".07" ry=".035" fill="#ff8db4"/>`;
    function drawFloor(m, aim) {
      floor.innerHTML = p.cells.map((c, i) => {
        const [x, y] = pos(i);
        return `<rect x="${X(x + .03, 0)}" y="${Yy(y + .03, 0) + .07}" width=".94" height="${.94 * Y}" rx=".07" fill="#d9607f"/><rect x="${X(x + .03, 0)}" y="${Yy(y + .03, 0)}" width=".94" height="${.94 * Y}" rx=".07" fill="${i === aim ? '#fff' : '#fff1ea'}" ${i === aim ? 'stroke="#3d0f22" stroke-width=".06"' : ''}/>` + ((m >> i) & 1 ? blob(x, y) : '');
      }).join('');
    }
    /** Draw the block at tile i, tipped by angle t (0 to 90 degrees) in direction d. */
    function drawBlock(i, sides, d, t) {
      const [cx, cy] = pos(i), e = .08, A = t * Math.PI / 2, co = Math.cos(A), si = Math.sin(A), D = DIR[d || 0];
      const tip = (x, y, z) => {
        // Turn about the bottom edge it is rolling over.
        const along = D.x ? (x - .5) * D.x : (y - .5) * D.y, r = along - .5, a = r * co + z * si + .5, b = -r * si + z * co;
        return D.x ? [cx + .5 + a * D.x, cy + y, b] : [cx + x, cy + .5 + a * D.y, b];
      };
      const lo = e, hi = 1 - e, H = 1 - 2 * e;
      const F = [[[lo, lo, 0], [hi, lo, 0], [hi, hi, 0], [lo, hi, 0]], [[lo, hi, H], [hi, hi, H], [hi, lo, H], [lo, lo, H]], [[lo, lo, 0], [lo, lo, H], [hi, lo, H], [hi, lo, 0]],
        [[lo, hi, H], [lo, hi, 0], [hi, hi, 0], [hi, hi, H]], [[hi, hi, H], [hi, hi, 0], [hi, lo, 0], [hi, lo, H]], [[lo, lo, H], [lo, lo, 0], [lo, hi, 0], [lo, hi, H]]];
      const foot = [[lo, lo], [hi, lo], [hi, hi], [lo, hi]].map(q => tip(q[0], q[1], 0));
      let o = t ? '' : `<path d="M${foot.map(q => X(q[0], 0) - .05 + ' ' + (Yy(q[1], 0) + .05)).join('L')}z" fill="#3d0f22" opacity=".25"/>`;
      F.forEach((f, k) => {
        const q3 = f.map(q => tip(...q)), q = q3.map(v => [X(v[0], v[2]), Yy(v[1], v[2])]);
        const area = q.reduce((a, v, j) => { const n = q[(j + 1) % 4]; return a + v[0] * n[1] - n[0] * v[1]; }, 0);
        if (area > -.002) return;
        const mx = q3.reduce((a, v) => a + v[2], 0) / 4, dyed = (sides >> k) & 1, lit = mx > .6 ? 0 : q3.every(v => Math.abs(v[0] - q3[0][0]) < .01) ? 2 : 1;
        o += `<path d="M${q.map(v => v.join(' ')).join('L')}z" fill="${dyed ? ['#e23d7c', '#c2185b', '#8f0f42'][lit] : ['#f6cd98', '#e3ac6c', '#b9783a'][lit]}" stroke="#3d0f22" stroke-width=".035" stroke-linejoin="round"/>`;
      });
      block.innerHTML = o;
    }
    function drawNet(sides) {
      const at = [[92, 23, 'under'], [44, 23, 'top'], [44, 1], [44, 45], [66, 23], [22, 23]];
      net.innerHTML = at.map(([x, y], k) => `<rect x="${x}" y="${y}" width="20" height="20" rx="3" fill="${(sides >> k) & 1 ? PINK : WOOD}" stroke="#3d0f22" stroke-width="1.5"/>`).join('') +
        '<text x="54" y="37" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" stroke="#3d0f22" stroke-width="2" paint-order="stroke">top</text><text x="116" y="37" font-size="11" fill="#3d0f22">under</text>';
    }
    /* Picked up, the block hangs over the floor and can be turned with a finger. held = [turned around, tipped forward, what they were when the finger landed]. */
    const NAMES = ['under', 'top', 'back', 'front', 'right', 'left'], SIZE = Math.min(w, h) * .27, faces = [[0, 0, -1], [0, 0, 1], [0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0]];
    const spin = ([a, b], [x, y, z]) => { const c = Math.cos(a), s = Math.sin(a), u = x * c - y * s, v = x * s + y * c, C = Math.cos(b), S = Math.sin(b); return [u, v * S - z * C, v * C + z * S]; }; // right, down, toward you
    const hold = () => {
      const sides = G.s.m >> K, cx = w / 2, cy = h / 2, o = [`<rect width="${w}" height="${h}" fill="#3d0f22" opacity=".55"/>`];
      faces.forEach((f, k) => {
        const n = spin(held, f); if (n[2] < .02) return; const u = f[2] ? [1, 0, 0] : f[0] ? [0, 1, 0] : [1, 0, 0], v = f[2] ? [0, 1, 0] : [0, 0, 1], U = spin(held, u), V = spin(held, v), at = (a, b) => `${(cx + (n[0] + U[0] * a + V[0] * b) * SIZE).toFixed(3)} ${(cy + (n[1] + U[1] * a + V[1] * b) * SIZE).toFixed(3)}`, dyed = sides >> k & 1, lit = -n[1] * .6 + n[2] * .4;
        o.push(`<path d="M${at(-1, -1)}L${at(1, -1)}L${at(1, 1)}L${at(-1, 1)}z" fill="${dyed ? lit > .45 ? '#e23d7c' : lit > .15 ? '#c2185b' : '#8f0f42' : lit > .45 ? '#f6cd98' : lit > .15 ? '#e3ac6c' : '#b9783a'}" stroke="#3d0f22" stroke-width=".04" stroke-linejoin="round"/>`);
        if (n[2] > .3) o.push(`<text x="${(cx + n[0] * SIZE).toFixed(3)}" y="${(cy + n[1] * SIZE + SIZE * .1).toFixed(3)}" font-size="${(SIZE * .3).toFixed(3)}" font-weight="700" text-anchor="middle" fill="#fff" stroke="#3d0f22" stroke-width="${SIZE * .06}" paint-order="stroke" opacity="${Math.min(1, n[2] * 2).toFixed(2)}">${NAMES[k]}</text>`);
      }); block.innerHTML = o.join('');
    };
    const tell = t => { G.hint = null; G.say = t; G.draw(); };
    const pickUp = () => { if (G.won) return; if (held) return putDown(); held = [-.6, .75]; tell('Drag to turn it and look at every side. Tap to put it down.'); const t0 = performance.now(); if (ZOG.still()) return; const go = now => { if (!held || held.touched || !G.alive() || !el.contains(block)) return; const t = (now - t0) / 1000; held[0] = -.6 + Math.sin(t * .9) * .5; held[1] = .75 + Math.sin(t * .9) * .25; hold(); requestAnimationFrame(go); }; requestAnimationFrame(go); };
    const putDown = () => { held = null; shown = null; tell(''); };
    pad.onclick = () => pickUp();
    /** Shows a way with the fewest rolls, from the very start. */
    replay = b => {
      const way = solveNow(p, p.at, p.floor), mine = {}; if (!way) return; let at = p.at, m = p.floor, i = 0; cancelAnimationFrame(frame); replay.now = mine; b.disabled = true; const alive = () => el.contains(block) && replay && replay.now === mine;
      const next = () => {
        if (!alive()) return; drawFloor(m, -1); drawBlock(at, m >> K, 0, 0); drawNet(m >> K); b.textContent = i < way.length ? `Roll ${i + 1} of ${way.length}` : 'Again'; if (i >= way.length) { b.disabled = false; return; } const d = way[i++], q = roll(near, K, at, m, d), t0 = performance.now() + (i === 1 ? 700 : 230);
        const go = now => { if (!alive()) return; const t = Math.min(1, Math.max(0, now - t0) / (ZOG.still() ? 1 : 260)); if (t < 1) { drawBlock(at, m >> K, d, t * t * (3 - 2 * t)); requestAnimationFrame(go); } else { [at, m] = q; next(); } }; requestAnimationFrame(go);
      }; next();
    };
    const move = d => { if (held) return; const t = near[G.s.at][d]; if (t < 0) return; G.commit(s => { const q = roll(near, K, s.at, s.m, d); s.at = q[0]; s.m = q[1]; s.rolls++; }); };
    return {
      w, h,
      draw() {
        if (held) { if (G.won || G.hint) held = shown = null; else return hold(); }
        const s = G.s, was = shown; shown = { at: s.at, m: s.m, rolls: s.rolls };
        const end = () => { drawFloor(s.m, G.hint ? G.hint.to : -1); drawBlock(s.at, s.m >> K, 0, 0); drawNet(s.m >> K); };
        const d = was && s.rolls === was.rolls + 1 ? near[was.at].indexOf(s.at) : -1;
        if (d < 0) { if (!was || was.rolls !== s.rolls || !frame) { cancelAnimationFrame(frame); frame = 0; end(); } return; }
        cancelAnimationFrame(frame); drawFloor(was.m, -1);
        const t0 = performance.now(), go = now => {
          const t = Math.min(1, Math.max(0, now - t0) / 170);
          if (t < 1) { drawBlock(was.at, was.m >> K, d, t * t * (3 - 2 * t)); frame = requestAnimationFrame(go); } else { frame = 0; end(); }
        };
        frame = requestAnimationFrame(go);
      },
      drag(x, y, x0, y0, first) { if (held) { if (first) held[2] = held.slice(0, 2); held.touched = true; held[0] = held[2][0] - (x - x0) / SIZE * .9; held[1] = held[2][1] + (y - y0) / SIZE * .9; hold(); return true; } if (!first) return true; const a = x - x0, b = y - y0; move(Math.abs(a) > Math.abs(b) ? (a > 0 ? 1 : 3) : b > 0 ? 2 : 0); return true; },
      tap(x, y) {
        if (held) return putDown(); const [cx, cy] = pos(G.s.at), a = x - X(cx + .5, 0), b = (y - Yy(cy + .5, 0)) / Y;
        if (Math.max(Math.abs(a), Math.abs(b)) > .5) move(Math.abs(a) > Math.abs(b) ? (a > 0 ? 1 : 3) : b > 0 ? 2 : 0); else pickUp();
      },
      key(k) { if (k === 'Enter' || k === ' ') { pickUp(); return true; } const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(k); if (d < 0) return false; if (held) { held.touched = true; held[0] += [0, -.35, 0, .35][d]; held[1] += [-.35, 0, .35, 0][d]; hold(); return true; } move(d); return true; }
    };
  }
});
}
