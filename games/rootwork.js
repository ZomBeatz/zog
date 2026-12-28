/* Rootwork: turn the pieces of root until water from the well reaches every flower. */
{
const { int, pick, shuffle, range, bits } = ZOG;
const LV = {
  easy:   { w: 5, h: 5, stakes: 1, tier: [1, 2] },
  medium: { w: 7, h: 7, stakes: 1, tier: [2, 2] },
  hard:   { w: 8, h: 9, stakes: 2, tier: [2, 3] },
  expert: { w: 9, h: 11, stakes: 1, tier: [3, 3] }
};
// Arms: 1 up, 2 right, 4 down, 8 left.
const turn = (m, k) => { k &= 3; return ((m << k) | (m >> (4 - k))) & 15; };
const next = (p, c, d) => { const x = c % p.w + [0, 1, 0, -1][d], y = Math.floor(c / p.w) + [-1, 0, 1, 0][d]; return x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : y * p.w + x; };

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

async function make(r, level, breathe) {
  const L = LV[level], { w, h } = L, N = w * h, p = { w, h, well: Math.floor(h / 2) * w + Math.floor(w / 2), sol: Array(N).fill(0) };
  const inn = [p.well], has = new Set(inn);
  while (inn.length < N) { // grow a random root with at most three arms a piece
    const e = []; for (const c of inn) if (bits(p.sol[c]) < 3) for (let d = 0; d < 4; d++) { const n = next(p, c, d); if (n >= 0 && !has.has(n)) e.push([c, d, n]); }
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
const start = p => ({ r: p.spin.slice(), k: p.sol.map(() => 0) }); // quarter turns, and which pieces are pinned
const arms = (p, s, c) => turn(p.sol[c], s.r[c]);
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
  rules: ["Tap a piece to turn it. Pieces turn to the right, unless you tick Turn pieces to the left on the game's page.", "Connect every piece to the well so water reaches every flower.", "Leave no loose ends and no loops.", "Hold a piece to pin it once you're sure, so you can't turn it by accident. A piece with a white corner is already right."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.w} × ${v.h}` }])),
  make, start,
  won: (p, s) => wet(p, s).size === p.sol.length,
  status(p, s) { const g = wet(p, s), f = p.sol.map((m, c) => c).filter(c => bits(p.sol[c]) === 1 && c !== p.well); return `${f.filter(c => g.has(c)).length} of ${f.length} flowers watered. Tap to turn, hold to pin.`; },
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
    return { text, c, label: 'Set and pin it', act: s => { while (arms(p, s, c) !== p.sol[c]) s.r[c]--; s.k[c] = 1; } };
  },
  view(G) {
    const { p, el } = G, { w, h } = p, xy = c => [c % w, Math.floor(c / w)];
    el.innerHTML = `<svg viewBox="-.06 -.06 ${w + .12} ${h + .12}"><rect x="-.06" y="-.06" width="${w + .12}" height="${h + .12}" rx=".12" fill="#2a1610"/>${p.sol.map((m, c) => {
      const [x, y] = xy(c), stake = p.stakes.includes(c);
      return `<g class="cell"><rect class="soil" x="${x + .02}" y="${y + .02}" width=".96" height=".96" rx=".06"/><g class="piece">${root(m, 'edge')}${root(m, 'root')}<path class="root" style="stroke-linecap:round" d="M0 0h.001"/>${c !== p.well && bits(m) === 1 ? tip(m, bud + bloom) : ''}</g>${c === p.well ? `<g transform="translate(${x + .5} ${y + .5})">${well}</g>` : ''}<circle class="pin" cx="${x + .13}" cy="${y + .13}" r=".07"/>${stake ? `<path d="M${x + .06} ${y + .06}h.2l-.2.2z" fill="#fdf0e2"/>` : ''}</g>`;
    }).join('')}<g class="mark"></g></svg>`;
    const cells = [...el.querySelectorAll('.cell')], mark = el.querySelector('.mark'), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : Math.floor(y) * w + Math.floor(x);
    return {
      w, h, cursor: () => ({ cols: w, rows: h }),
      draw() {
        const s = G.s, g = wet(p, s);
        cells.forEach((e, c) => {
          const [x, y] = xy(c); e.setAttribute('class', 'cell' + (g.has(c) ? ' wet' : '') + (s.k[c] ? ' pinned' : ''));
          e.children[1].style.transform = `translate(${x + .5}px,${y + .5}px) rotate(${s.r[c] * 90}deg)`;
        });
        mark.innerHTML = G.hint ? (([x, y]) => `<rect x="${x + .04}" y="${y + .04}" width=".92" height=".92" rx=".08" fill="none" stroke="#fff" stroke-width=".08"/>`)(xy(G.hint.c)) : '';
      },
      tap(x, y) { const c = at(x, y); if (c >= 0 && !p.stakes.includes(c) && !G.s.k[c]) G.commit(s => { s.r[c] += G.opt('left') ? -1 : 1; }); },
      hold(x, y) { const c = at(x, y); if (c >= 0 && !p.stakes.includes(c)) G.commit(s => { s.k[c] ^= 1; }); }
    };
  }
});
}
