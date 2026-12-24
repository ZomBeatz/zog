/* Slimeslide: slide the dish and matching slimes ooze together, doubling each time. */
{
const { rng, range } = ZOG;
const LV = { easy: 128, medium: 512, hard: 1024, expert: 2048 };
const LINES = [0, 1, 2, 3].map(d => range(4).map(i => range(4).map(j => d === 0 ? i * 4 + j : d === 1 ? j * 4 + i : d === 2 ? i * 4 + 3 - j : (3 - j) * 4 + i))); // left, up, right, down
/** Slide one way. Returns the new dish and where each slime came from, or null if nothing moves. */
function slide(c, d) {
  const o = Array(16).fill(0), from = {}; let moved = false;
  for (const L of LINES[d]) {
    let k = 0, open = false;
    for (const e of L) if (c[e]) {
      if (open && o[L[k - 1]] === c[e]) { o[L[k - 1]] *= 2; from[L[k - 1]].push(e); open = false; moved = true; }
      else { o[L[k]] = c[e]; from[L[k]] = [e]; if (L[k] !== e) moved = true; k++; open = true; }
    }
  }
  return moved ? { c: o, from } : null;
}
/** A new small slime appears. It depends only on the puzzle and the turn, so Undo replays the same way. */
function spawn(p, s) {
  const r = rng(p.seed + s.n * 7919), free = range(16).filter(i => !s.c[i]); s.n++;
  const e = free[Math.floor(r() * free.length)]; s.c[e] = r() < .9 ? 2 : 4; return e;
}
const SNAKE = [[0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12]];
for (const f of [i => (i >> 2) * 4 + 3 - (i & 3), i => (3 - (i >> 2)) * 4 + (i & 3), i => 15 - i]) SNAKE.push(SNAKE[0].map(f));
SNAKE.push(...SNAKE.slice(0, 4).map(S => S.map(i => (i & 3) * 4 + (i >> 2))));
const WEIGHT = range(16).map(i => Math.pow(.5, i));
function worth(c) {
  let best = 0, free = 0, pairs = 0, rough = 0;
  for (const S of SNAKE) { let v = 0; for (let i = 0; i < 16; i++) v += c[S[i]] * WEIGHT[i]; if (v > best) best = v; }
  for (let i = 0; i < 16; i++) { if (!c[i]) { free++; continue; } const a = Math.log2(c[i]); if ((i & 3) < 3 && c[i + 1]) { const b = Math.abs(a - Math.log2(c[i + 1])); rough += b; if (!b) pairs++; } if (i < 12 && c[i + 4]) { const b = Math.abs(a - Math.log2(c[i + 4])); rough += b; if (!b) pairs++; } }
  const top = Math.max(...c); return best / top * 14 + Math.min(free, 7) * 2.2 + pairs * 1.4 - rough * .55 + Math.log2(top) * 2;
}
function look(c, depth) { // best move assuming slimes appear anywhere
  let best = -1e6, dir = -1;
  for (let d = 0; d < 4; d++) {
    const m = slide(c, d); if (!m) continue; let v;
    if (depth <= 0) v = worth(m.c);
    else { const free = range(16).filter(i => !m.c[i]), use = free.length > 6 ? free.filter((_, i) => i % 2 === 0) : free; v = 0; for (const e of use) { m.c[e] = 2; v += .9 * look(m.c, depth - 1).v; if (free.length < 4) { m.c[e] = 4; v += .1 * look(m.c, depth - 1).v; } else v += .1 * worth(m.c); m.c[e] = 0; } v /= use.length; }
    if (v > best) { best = v; dir = d; }
  }
  return { v: dir < 0 ? -60 : best, dir };
}
const stuck = c => range(4).every(d => !slide(c, d));
const HUE = ['#8fdc5c', '#4cc78a', '#2bb3b8', '#3c8fe0', '#6a72e6', '#9c5fe0', '#d055c8', '#ee4f8b', '#f2693f', '#f39a21', '#f2c81e'];
function slime(v, x = 0, y = 0) {
  const k = Math.log2(v) - 1, z = .3 + Math.min(k, 10) * .015, h = z * (1.02 + k * .02), col = HUE[Math.min(k, 10)], t = String(v).length, e = z * .36;
  return `<g transform="translate(${x + .5} ${y + .5})"><g class="body"><path d="M${-z - .03} .38C${-z - .06} ${-h * .9} ${-z * .5} ${-h} 0 ${-h}S${z + .06} ${-h * .9} ${z + .03} .38Q${z * .6} .45 ${z * .35} .38T${-z * .3} .4T${-z - .03} .38z" fill="${col}"/><path d="M${-z * .62} ${-h * .5}Q${-z * .5} ${-h * .8} ${-z * .2} ${-h * .84}" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width=".05" stroke-linecap="round"/><circle cx="${-e}" cy="${-h * .42}" r=".065" fill="#fff"/><circle cx="${e}" cy="${-h * .42}" r=".065" fill="#fff"/><circle cx="${-e + .01}" cy="${-h * .4}" r=".035" fill="#12363a"/><circle cx="${e + .01}" cy="${-h * .4}" r=".035" fill="#12363a"/><text y=".28" font-size="${[0, .4, .37, .31, .26][t]}" font-weight="800" text-anchor="middle" fill="#10292d">${v}</text></g></g>`;
}
const WAY = ['left', 'up', 'right', 'down'];

ZOG.add({
  id: 'slimeslide', name: 'Slimeslide', kind: 'Merging slimes',
  goal: 'Swipe to slide every slime at once. Two that match ooze together and double. Keep going until you grow the giant.',
  theme: { bg: '#c4efe8', rise: '#a2ddd4', line: '#76c2b7', text: '#0f373c', dim: '#2f6166', hot: '#c2255c', ink: '#fff5f8' },
  art: `<rect width="120" height="90" fill="#7fcfc4"/><rect x="6" y="-20" width="108" height="104" rx="12" fill="#5fb5aa"/><g fill="#75c7bc"><rect x="12" y="6" width="30" height="34" rx="7"/><rect x="45" y="6" width="30" height="34" rx="7"/><rect x="78" y="6" width="30" height="34" rx="7"/><rect x="12" y="44" width="30" height="34" rx="7"/><rect x="45" y="44" width="63" height="34" rx="7"/></g><g transform="translate(9 5) scale(36)">${slime(8)}</g><g transform="translate(75 5) scale(36)">${slime(2)}</g><g transform="translate(9 43) scale(36)">${slime(64)}</g><g transform="translate(58 43) scale(36)">${slime(64)}</g><path d="M52 60h-8m3.500-4l-4 4 4 4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`.replace('3.500', '3.5'),
  rules: ["Swipe to slide every slime as far as it will go.", "Two slimes with the same number ooze into one that's worth double.", "A small new slime appears after every slide.", "If the dish jams up, tap Undo to back out.", "Keep your biggest slime in a corner to leave yourself room."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `Grow a slime worth ${v}` }])),
  make: (r, level) => ({ goal: LV[level], seed: Math.floor(r() * 1e9) }),
  start(p) { const s = { c: Array(16).fill(0), n: 0 }; spawn(p, s); spawn(p, s); return s; },
  won: (p, s) => s.c.some(v => v >= p.goal),
  extra: p => `You grew the ${p.goal}!`,
  status: (p, s) => stuck(s.c) ? 'The dish is jammed. Tap Undo to back out, or Clear to start over.' : `Biggest slime: ${Math.max(...s.c)}. Grow one to ${p.goal}.`,
  hint(p, s) {
    if (stuck(s.c)) return { text: 'Nothing can move. Undo a few slides and try another way.' };
    const free = s.c.filter(v => !v).length, d = look(s.c, free > 5 ? 1 : 2).dir;
    return { text: `Slide ${WAY[d]}. It keeps your big slimes together and leaves the most room.`, d, label: `Slide ${WAY[d]}`, act: s => { s.c = slide(s.c, d).c; spawn(p, s); } };
  },
  view(G) {
    const { p, el } = G; let last = '', trace = null, used = false;
    el.innerHTML = `<svg viewBox="-.08 -.08 4.16 4.16"><rect x="-.08" y="-.08" width="4.16" height="4.16" rx=".22" fill="#5fb5aa"/>${range(16).map(i => `<rect x="${i % 4 + .04}" y="${(i >> 2) + .04}" width=".92" height=".92" rx=".16" fill="#75c7bc"/>`).join('')}<g></g><g></g></svg>`;
    const [g, arrow] = el.querySelectorAll('g');
    const move = d => { const m = slide(G.s.c, d); if (!m) return; G.commit(s => { s.c = m.c; trace = { from: m.from, add: spawn(p, s) }; }); };
    return {
      w: 4.16, h: 4.16,
      draw() {
        const s = G.s, k = s.c.join() + s.n, d = G.hint && G.hint.d;
        arrow.innerHTML = d === undefined || d === null ? '' : `<g transform="translate(2 2) rotate(${[180, 270, 0, 90][d]})"><path d="M-.6 0H.55M.15-.4L.55 0 .15.4" fill="none" stroke="#fff" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round"/><path d="M-.6 0H.55M.15-.4L.55 0 .15.4" fill="none" stroke="#c2255c" stroke-width=".16" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        if (k === last) return; last = k;
        g.innerHTML = s.c.map((v, i) => v ? slime(v, i % 4, i >> 2) : '').join('');
        if (trace && g.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
          let j = 0; s.c.forEach((v, i) => {
            if (!v) return; const e = g.children[j++], b = e.firstChild, f = trace.from[i];
            if (i === trace.add) { b.animate([{ transform: 'scale(0)' }, { transform: 'scale(0)', offset: .4 }, { transform: 'scale(1)' }], 240); return; }
            if (!f) return; const q = f[f.length - 1], dx = q % 4 - i % 4, dy = (q >> 2) - (i >> 2);
            if (dx || dy) e.animate([{ transform: `translate(${i % 4 + .5 + dx}px,${(i >> 2) + .5 + dy}px)` }, { transform: `translate(${i % 4 + .5}px,${(i >> 2) + .5}px)` }], { duration: 120, easing: 'ease-out' });
            if (f.length > 1) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: .4 }, { transform: 'scale(1.22,.86)', offset: .65 }, { transform: 'scale(1)' }], 280);
          });
        }
        trace = null;
      },
      drag(x, y, a, b) {
        const dx = x - a, dy = y - b; if (used) return true; if (Math.hypot(dx, dy) < .3) return false;
        used = true; move(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 0 : 2 : dy < 0 ? 1 : 3); return true;
      },
      drop() { used = false; },
      key(k) { const d = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].indexOf(k); if (d < 0) return false; move(d); return true; }
    };
  }
});
ZOG.get('slimeslide').parts = { slide, spawn };
}
