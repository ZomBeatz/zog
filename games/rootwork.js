/* Rootwork: turn the pieces of root until water from the well reaches every flower. */
{
const { int, pick, shuffle, range, bits } = ZOG;
const LV = {
  tiny:   { w: 4, h: 4, stakes: 1, tier: [1, 2], arms: 2, name: 'Starter', info: '4 × 4, one long root', little: true }, // straights and corners only
  easy:   { w: 5, h: 5, stakes: 1, tier: [1, 2] },
  medium: { w: 7, h: 7, stakes: 1, tier: [2, 2] },
  hard:   { w: 8, h: 9, stakes: 2, tier: [2, 3] },
  expert: { w: 9, h: 11, stakes: 1, tier: [3, 3] },
  wrap:   { w: 6, h: 7, stakes: 4, tier: [2, 3], wrap: true, name: 'All around', info: '6 × 7, and roots run over the edges', head: 'A garden without edges' }
};
// Arms: 1 up, 2 right, 4 down, 8 left.
const turn = (m, k) => { k &= 3; return ((m << k) | (m >> (4 - k))) & 15; };
const next = (p, c, d) => { const x = c % p.w + [0, 1, 0, -1][d], y = Math.floor(c / p.w) + [-1, 0, 1, 0][d]; if (p.wrap) return (y + p.h) % p.h * p.w + (x + p.w) % p.w; return x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : y * p.w + x; };

/* ---------- Logic: o[c] lists the ways each piece could still sit ---------- */
const open = (p, stakes) => p.sol.map((m, c) => stakes.includes(c) ? [m] : [...new Set(range(4).map(k => turn(m, k)))]);
/** What piece c is known to do on side d: 1 joins, 0 doesn't, -1 unknown. */
function side(p, o, c, d) { if (c < 0) return 0; const a = o[c].filter(m => (m >> d) & 1).length; return a === o[c].length ? 1 : a ? -1 : 0; }
function keep(o, c, f, why) { const n = o[c].filter(f); if (n.length === o[c].length) return null; o[c] = n; return { c, why, dead: !n.length }; }
function basic(p, o, only) {
  for (const c of only || range(o.length)) {
    const s = range(4).map(d => { const n = next(p, c, d); return n < 0 ? 0 : side(p, o, n, d ^ 2); });
    const k = keep(o, c, m => s.every((v, d) => v < 0 || v === ((m >> d) & 1)), 'sides'); if (k) return k;
  }
  return null;
}
/** True if settled pieces already form a loop, or a finished clump cut off from the rest. */
function spoiled(p, o) {
  const N = o.length, seen = Array(N).fill(false);
  for (let s = 0; s < N; s++) if (o[s].length === 1 && !seen[s]) {
    const q = [s]; seen[s] = true; let out = 0, arms = 0;
    for (const c of q) for (let d = 0; d < 4; d++) if ((o[c][0] >> d) & 1) { const n = next(p, c, d); if (n < 0) return true; if (o[n].length > 1) out++; else { arms++; if (!seen[n]) { seen[n] = true; q.push(n); } } }
    if ((!out && q.length < N) || arms > 2 * (q.length - 1)) return true;
  }
  return false;
}
/** Tier 1: sides alone. Tier 2: a turn that would ruin things right next door. Tier 3: follow a turn all the way through. */
function step(p, o, max) {
  const k = basic(p, o); if (k) return Object.assign(k, { tier: 1 });
  for (let tier = 2; tier <= max; tier++) for (let c = 0; c < o.length; c++) if (o[c].length > 1) for (const m of o[c]) {
    const t = o.slice(); t[c] = [m]; let j;
    const near = tier === 2 ? range(4).map(d => next(p, c, d)).filter(n => n >= 0) : null;
    do j = basic(p, t, near); while (j && !j.dead);
    if (j || spoiled(p, t)) return Object.assign(keep(o, c, v => v !== m, tier === 2 ? 'whole' : 'whatif'), { tier });
  }
  return null;
}

async function make(r, level, breathe, num) {
  const L = LV[level === 'daily' ? ZOG.dayLevel(num) : level], { w, h } = L, N = w * h, p = { w, h, well: Math.floor(h / 2) * w + Math.floor(w / 2), sol: Array(N).fill(0), ...(L.wrap ? { wrap: 1 } : {}) };
  const inn = [p.well], has = new Set(inn);
  while (inn.length < N) { // grow a random root with at most three arms a piece
    const e = []; for (const c of inn) if (bits(p.sol[c]) < (L.arms || 3)) for (let d = 0; d < 4; d++) { const n = next(p, c, d); if (n >= 0 && !has.has(n)) e.push([c, d, n]); }
    if (!e.length) return null;
    const [c, d, n] = pick(r, e); p.sol[c] |= 1 << d; p.sol[n] |= 1 << (d ^ 2); has.add(n); inn.push(n);
  }
  p.stakes = []; const o = open(p, []); let tier = 1;
  while (o.some(a => a.length > 1)) {
    await breathe();
    const k = step(p, o, L.tier[1]);
    if (k) { tier = Math.max(tier, k.tier); continue; }
    if (p.stakes.length >= L.stakes) return null;
    const c = pick(r, range(N).filter(c => o[c].length > 1)); p.stakes.push(c); o[c] = [p.sol[c]]; // stuck: stake one piece in place
  }
  if (tier < L.tier[0]) return null;
  p.spin = p.sol.map((m, c) => p.stakes.includes(c) ? 0 : int(r, 4)); p.tier = tier;
  return wet(p, start(p)).size === N ? null : p;
}
const start = p => ({ r: p.spin.slice(), k: p.sol.map(() => 0), n: 0 }); // quarter turns, which pieces are pinned, and how often you turned something
const arms = (p, s, c) => turn(p.sol[c], s.r[c]);
/** How many turns a piece takes from here, always turning the same way. */
const toGo = (p, r, c, way) => range(4).find(k => turn(p.sol[c], r[c] + k * way) === p.sol[c]), way = () => ZOG.opt('rootwork', 'left') ? -1 : 1;
/** The fewest turns a garden takes, and a goal with a little room for turning something twice. */
const fewest = p => p.sol.reduce((a, m, c) => a + (p.stakes.includes(c) ? 0 : toGo(p, p.spin, c, way())), 0), goal = p => Math.round(fewest(p) * 1.12) + 2;
function wet(p, s) {
  const q = [p.well], g = new Set(q);
  for (const c of q) for (let d = 0; d < 4; d++) { const n = next(p, c, d); if (n >= 0 && !g.has(n) && (arms(p, s, c) >> d) & 1 && (arms(p, s, n) >> (d ^ 2)) & 1) { g.add(n); q.push(n); } }
  return g;
}

const root = (m, cls) => range(4).filter(d => (m >> d) & 1).map(d => `M0 0${['V-.5', 'H.5', 'V.5', 'H-.5'][d]}`).join('') && `<path class="${cls}" d="${range(4).filter(d => (m >> d) & 1).map(d => `M0 0${['V-.5', 'H.5', 'V.5', 'H-.5'][d]}`).join('')}"/>`;
const bloom = `<g class="bloom">${range(6).map(i => `<ellipse cy="-.19" rx=".105" ry=".16" transform="rotate(${i * 60})"/>`).join('')}<circle r=".11"/></g>`;
const bud = '<g class="bud"><circle r=".2"/><path d="M0-.14Q.13-.02.09.09Q0 .15-.09.09Q-.13-.02 0-.14z"/></g>';
/* Whatever sits on a piece may only show how it's turned now, never how it should be: a flower always points away from its own root, and the well never turns. */
const tip = (m, art) => `<g transform="rotate(${range(4).find(d => (m >> d) & 1) * 90 + 180})">${art}</g>`;
const well = '<circle r=".34" fill="#d8cfc6"/><circle r=".34" fill="none" stroke="#2a1610" stroke-width=".04" stroke-dasharray=".12 .05"/><circle r=".23" fill="#2f9fe0"/><path d="M-.12-.04q.06-.05.12 0t.12 0" fill="none" stroke="#d6f3ff" stroke-width=".04" stroke-linecap="round"/>';

ZOG.add({
  id: 'rootwork', name: 'Rootwork', kind: 'Turn the roots',
  keys: 'Arrow keys pick a piece, Enter or Space turns it, and X pins it.',
  options: [{ key: 'left', label: 'Turn pieces to the left', def: false }],
  goal: 'Tap to turn the pieces until one unbroken root carries water from the well to every flower, with no loops and no loose ends.',
  theme: { bg: '#432417', rise: '#603828', line: '#855442', text: '#fdf0e2', dim: '#dfbfa8', hot: '#93e05c', ink: '#2a1610' },
  art: `<rect width="120" height="90" fill="#5b3425"/><path d="M30 0v90M60 0v90M90 0v90M0 30h120M0 60h120" stroke="#432417" stroke-width="2.5"/><g fill="none" stroke-width="8" stroke-linejoin="round"><path d="M75 45H45V15H15M75 45V75H105M45 45V75H15" stroke="#93e05c"/><path d="M105 15h15M105 45V30M75 15V0" stroke="#b58463"/></g><g class="won"><g class="wet" transform="translate(15 15) scale(36)">${bloom}</g><g class="wet" transform="translate(15 75) scale(36)">${bloom}</g><g class="wet" transform="translate(105 75) scale(36)">${bloom}</g></g><g transform="translate(105 15) scale(32)">${tip(2, bud)}</g><g transform="translate(105 45) scale(32)">${tip(1, bud)}</g><g transform="translate(75 15) scale(32)">${tip(1, bud)}</g><g transform="translate(75 45) scale(34)">${well}</g>`,
  rules: ["Tap a piece to turn it. Pieces turn to the right, unless you tick Turn pieces to the left on the game's page.", "Connect every piece to the well so water reaches every flower.", "Leave no loose ends and no loops.", "Every garden has a goal for how few turns to take. Keep to it for all three stars.", "On <b>All around</b> the garden has no edges. A root that runs off one side comes back in on the other. The faded strips around it show what's there.", "Hold a piece to pin it once you're sure, so you can't turn it by accident. A piece with a white corner is already right."],
  levels: Object.fromEntries(Object.entries(LV).flatMap(([k, v]) => [...(k === 'wrap' ? [['daily', ZOG.daily('Daily garden')]] : []), [k, { name: v.name || k[0].toUpperCase() + k.slice(1), info: v.info || `${v.w} × ${v.h}`, little: v.little, head: v.head }]])),
  rate: (p, s) => [(s.n || 0) <= goal(p) ? 3 : (s.n || 0) <= goal(p) * 1.5 ? 2 : 1, `Take no more than ${goal(p)} turns for all three stars.`],
  extra: (p, s) => `${ZOG.many(s.n || 0, 'turn')}${(s.n || 0) <= fewest(p) ? ', the fewest possible!' : '.'}`,
  share: (p, s, good, clock) => `${s.n <= goal(p) ? '⭐⭐⭐' : s.n <= goal(p) * 1.5 ? '⭐⭐' : '⭐'}\n${ZOG.many(s.n, 'turn')} in ${clock}`,
  make, start,
  won: (p, s) => wet(p, s).size === p.sol.length,
  status(p, s) { const g = wet(p, s), f = p.sol.map((m, c) => c).filter(c => bits(p.sol[c]) === 1 && c !== p.well); return `${f.filter(c => g.has(c)).length} of ${f.length} flowers watered. ${s.n ? `${ZOG.many(s.n, 'turn')} so far, and the goal is ${goal(p)}.` : `Tap to turn, hold to pin. The goal is ${goal(p)} turns.`}`; },
  hint(p, s) {
    const x = s.k.findIndex((k, c) => k && arms(p, s, c) !== p.sol[c]);
    if (x >= 0) return { text: "This piece is pinned the wrong way.", c: x, label: 'Unpin it', act: s => { s.k[x] = 0; } };
    const o = open(p, p.stakes); s.k.forEach((k, c) => { if (k) o[c] = [p.sol[c]]; });
    const last = {}; let c;
    for (;;) {
      c = o.findIndex((a, i) => a.length === 1 && !s.k[i] && !p.stakes.includes(i)); if (c >= 0) break;
      const k = step(p, o, 3); if (!k) { c = s.k.findIndex((k, i) => !k && !p.stakes.includes(i)); break; }
      last[k.c] = k.why;
    }
    const text = { sides: 'Given the edges and the settled pieces around it, this one can only sit one way.', whole: 'Any other way, this piece would make a loop, cut roots off from the well, or leave a neighbor stuck.',
      whatif: 'Try this piece the other ways and follow each through: they all end up stuck.' }[last[c]] || 'This piece can only sit one way.';
    const x0 = Math.min(Math.floor(c % p.w / 3) * 3, Math.max(0, p.w - 3)), y0 = Math.min(Math.floor(c / p.w / 3) * 3, Math.max(0, p.h - 3)), nudge = { area: [x0, y0, Math.min(3, p.w), Math.min(3, p.h)], text: `Look at this part of the garden. One of its pieces can only sit one way${last[c] === 'whole' ? ', or the roots would go around in a loop or lose the well' : last[c] === 'whatif' ? ', but you have to try the others to see it' : ''}.` };
    return { nudge, text, c, label: 'Set and pin it', act: s => { const k = toGo(p, s.r, c, way()); s.r[c] += k * way(); s.n = (s.n || 0) + k; s.k[c] = 1; } };
  },
  view(G) {
    const { p, el } = G, { w, h } = p, M = p.wrap ? .5 : .06, B = p.wrap ? .5 : 0, xy = c => [c % w, Math.floor(c / w)];
    /* Without edges, half of the pieces from the other side show around the garden: [which piece, how far over]. */
    const spots = p.sol.map((m, c) => [c, 0, 0]); if (p.wrap) p.sol.forEach((m, c) => { const [x, y] = xy(c), a = x === 0 ? w : x === w - 1 ? -w : 0, b = y === 0 ? h : y === h - 1 ? -h : 0; if (a) spots.push([c, a, 0]); if (b) spots.push([c, 0, b]); });
    el.innerHTML = `<svg viewBox="${-M} ${-M} ${w + M * 2} ${h + M * 2}"><rect x="${-M}" y="${-M}" width="${w + M * 2}" height="${h + M * 2}" rx=".12" fill="${p.wrap ? '#432417' : '#2a1610'}"/>${p.wrap ? `<rect x="-.06" y="-.06" width="${w + .12}" height="${h + .12}" rx=".12" fill="#2a1610"/>` : ''}${spots.map(([c, a, b]) => {
      const m = p.sol[c], x = xy(c)[0] + a, y = xy(c)[1] + b, stake = p.stakes.includes(c);
      return `<g class="cell"${a || b ? ' opacity=".38"' : ''}><rect class="soil" x="${x + .02}" y="${y + .02}" width=".96" height=".96" rx=".06"/><g class="piece">${root(m, 'edge')}${root(m, 'root')}<path class="root" style="stroke-linecap:round" d="M0 0h.001"/>${c !== p.well && bits(m) === 1 ? tip(m, bud + bloom) : ''}</g>${c === p.well ? `<g transform="translate(${x + .5} ${y + .5})">${well}</g>` : ''}<circle class="pin" cx="${x + .13}" cy="${y + .13}" r=".07"/>${stake ? `<path d="M${x + .06} ${y + .06}h.2l-.2.2z" fill="#fdf0e2"/>` : ''}</g>`;
    }).join('')}<g class="mark"></g></svg>`;
    const cells = [...el.querySelectorAll('.cell')], mark = el.querySelector('.mark'), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : Math.floor(y) * w + Math.floor(x);
    return {
      w: w + B * 2, h: h + B * 2, cursor: () => ({ cols: w, rows: h, x: B, y: B }),
      draw() {
        const s = G.s, g = wet(p, s);
        cells.forEach((e, i) => {
          const [c, a, b] = spots[i], x = xy(c)[0] + a, y = xy(c)[1] + b; e.setAttribute('class', 'cell' + (g.has(c) ? ' wet' : '') + (s.k[c] ? ' pinned' : ''));
          e.children[1].style.transform = `translate(${x + .5}px,${y + .5}px) rotate(${s.r[c] * 90}deg)`;
        });
        mark.innerHTML = G.hint && G.hint.area ? (([x, y, a, b]) => `<rect x="${x + .04}" y="${y + .04}" width="${a - .08}" height="${b - .08}" rx=".08" fill="none" stroke="#fff" stroke-width=".08" stroke-dasharray=".22 .14"/>`)(G.hint.area) : G.hint && G.hint.c !== undefined ? (([x, y]) => `<rect x="${x + .04}" y="${y + .04}" width=".92" height=".92" rx=".08" fill="none" stroke="#fff" stroke-width=".08"/>`)(xy(G.hint.c)) : '';
      },
      tap(x, y) { const c = at(x - B, y - B); if (c >= 0 && !p.stakes.includes(c) && !G.s.k[c]) G.commit(s => { s.r[c] += way(); s.n = (s.n || 0) + 1; }); },
      hold(x, y) { const c = at(x - B, y - B); if (c >= 0 && !p.stakes.includes(c)) G.commit(s => { s.k[c] ^= 1; }); }
    };
  }
});
ZOG.get('rootwork').parts = { LV, make, start, step, open, wet, fewest, goal, spoiled };
}
