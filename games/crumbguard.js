/* Crumbguard: stand kitchen things on a picnic cloth and keep the marching bugs away from the cake. */
{
const { int, pick, range, shuffle, sketch, stamp, svg, oval, caption, live, layer, dot } = ZOG;
const LANES = 5, ROWS = 7, SEC = 60, SLICES = 3, WARN = 180, GIFT = 25;
/* wait = seconds before you can put down another one, every = seconds between two goes. */
const TOOLS = {
  sugar: { name: 'Sugar bowl', cost: 50, wait: 3, hp: 300, every: 9, say: `gives you ${GIFT} sugar every few seconds.` },
  toast: { name: 'Toaster', cost: 100, wait: 3, hp: 300, every: 1.35, hit: 20, say: 'fires toast straight up its lane.' },
  jelly: { name: 'Jelly', cost: 50, wait: 9, hp: 2600, every: 1, say: 'just sits there and takes ages to eat.' },
  pepper: { name: 'Pepper mill', cost: 125, wait: 18, hp: 300, every: .8, hit: 1200, say: 'goes off with a sneeze that clears the squares around it. Works once.' },
  cream: { name: 'Cream can', cost: 150, wait: 4, hp: 300, every: 1.6, hit: 18, say: 'squirts cream that slows bugs down.' },
  kettle: { name: 'Kettle', cost: 175, wait: 5, hp: 300, every: 1.35, hit: 26, say: 'steams every bug on the three squares ahead of it.' }
};
/* v = squares a second. */
const BUGS = { ant: { hp: 160, v: .21 }, fly: { hp: 90, v: .42 }, beetle: { hp: 420, v: .18 }, cricket: { hp: 230, v: .26 }, snail: { hp: 1000, v: .1 }, queen: { hp: 1, v: .065 } };
/* n = waves, base = strength of the first one, grow = how much each wave adds, gap = seconds between waves, queen = her strength, pace = ticks between moves of the player each picnic is tested with. */
const LV = {
  easy: { n: 6, base: 170, grow: 1, gap: 17, queen: 1500, pace: 150, sugar: 150, goo: 0, hot: 2, bugs: ['ant', 'fly', 'beetle'], kit: ['sugar', 'toast', 'jelly', 'pepper'] },
  medium: { n: 8, base: 200, grow: 1.1, gap: 16, queen: 2600, pace: 110, sugar: 125, goo: 1, hot: 2, bugs: ['ant', 'fly', 'beetle', 'cricket'], kit: ['sugar', 'toast', 'jelly', 'pepper', 'cream'] },
  hard: { n: 10, base: 240, grow: 1.2, gap: 15, queen: 4200, pace: 80, sugar: 100, goo: 2, hot: 2, bugs: ['ant', 'fly', 'beetle', 'cricket', 'snail'], kit: ['sugar', 'toast', 'jelly', 'pepper', 'cream', 'kettle'] },
  expert: { n: 12, base: 280, grow: 1.35, gap: 14, queen: 6500, pace: 60, sugar: 100, goo: 3, hot: 1, bugs: ['ant', 'fly', 'beetle', 'cricket', 'snail'], kit: ['sugar', 'toast', 'jelly', 'pepper', 'cream', 'kettle'] },
  endless: { endless: true, sugar: 125, goo: 1, hot: 2, kit: ['sugar', 'toast', 'jelly', 'pepper', 'cream', 'kettle'] }
};
/* An endless picnic makes its waves as it goes, and they're different every time: k = waves made so far, at = when the last of them starts, ev = its bugs. */
const start = (p, R) => { const s = { t: 0, i: 0, sugar: p.sugar, cd: {}, g: Array(LANES * ROWS).fill(0), o: [], shots: [], hp: SLICES, fx: [], sel: null, queen: 0 }; if (!p.endless) return s; if (R) R.goes = (R.goes || 0) + 1; return Object.assign(s, { z: p.seed + (R ? R.goes * 7919 : 0) >>> 0, k: 0, at: 0, ev: [] }); };
const due = (p, s) => p.endless ? s.ev : p.ev, reached = s => s.k - (s.t < s.at ? 1 : 0), nextAt = s => s.k ? s.at + Math.max(11, 17 - s.k * .3) * SEC : 16 * SEC, QUEENS = 7;
/** Wave after wave, each stronger than the last, with a queen every so often. Later on the bugs get tougher, instead of ever more of them. */
function brew(s) {
  const k = s.k++, r = ZOG.rng(s.z + k * 104729), kinds = Object.keys(BUGS).filter((b, i) => b !== 'queen' && k >= [0, 1, 2, 4, 7][i]), side = shuffle(r, range(LANES)), room = Math.min(LANES, 1 + Math.floor(k * .7)), L = []; const tough = 1 + Math.max(0, k - 8) * .16; let left = 165 * (1 + k * .85) * 1.065 ** k * (.88 + r() * .24) / tough; s.at = nextAt({ k, at: s.at });
  while (left > 50 || !L.length) { const fits = kinds.filter(b => BUGS[b].hp <= left * 1.3), big = k > 9 ? fits.filter(b => BUGS[b].hp > 200) : [], b = big.length && r() < .6 ? pick(r, big) : fits.length ? pick(r, fits) : 'ant'; left -= BUGS[b].hp; L.push(b); }
  const wide = Math.min(9, 1.5 * L.length); s.ev = s.ev.slice(s.i); s.i = 0; if (k % QUEENS === QUEENS - 1) s.ev.push({ at: s.at + 120, k: 'queen', l: 1 + int(r, 3), hp: Math.round(1400 * 1.6 ** ((k - QUEENS + 1) / QUEENS)) });
  L.forEach((b, q) => s.ev.push({ at: Math.round(s.at + (q + r() * .6) / L.length * wide * SEC), k: b, l: side[(q + int(r, 2)) % room], hp: Math.round(BUGS[b].hp * tough) })); s.ev.sort((a, b) => a.at - b.at);
}
/* Squares count from the cake up: row 0 is next to it. A bug's z is how many squares its nose is from the cake. */
const free = (p, s, i) => !s.g[i] && !p.goo.includes(i), can = (s, k) => s.sugar >= TOOLS[k].cost && !s.cd[k];
function put(p, s, k, i) { if (!free(p, s, i) || !can(s, k)) return false; s.sugar -= TOOLS[k].cost; s.cd[k] = TOOLS[k].wait * SEC; s.g[i] = { k, hp: TOOLS[k].hp, t: k === 'sugar' ? 4 * SEC : 0, w: 0, a: 0 }; return true; }
/** Things can be carried to another square, but then need a moment before they work again. */
function carry(p, s, a, b) { const o = s.g[a]; if (!o || o.k === 'pepper' || a === b || !free(p, s, b)) return false; s.g[b] = o; s.g[a] = 0; o.w = 150; o.t = Math.min(o.t, SEC); o.a = 0; return true; }
const worth = o => o.k === 'pepper' ? 0 : Math.floor(TOOLS[o.k].cost / 2 * o.hp / TOOLS[o.k].hp / 5) * 5;
function stash(s, i) { const o = s.g[i]; if (!o || o.k === 'pepper') return false; s.sugar += worth(o); s.g[i] = 0; return true; }
const hurt = (o, d) => { o.hp -= d; o.hurt = 6; };
function tick(p, s) {
  s.t++; for (const k in s.cd) if (--s.cd[k] <= 0) delete s.cd[k]; if (s.t % (8 * SEC) === 0) s.sugar += GIFT; if (s.fx.length) s.fx = s.fx.filter(f => ++f.a < 45);
  if (p.endless && s.t + WARN >= nextAt(s)) brew(s); const E = due(p, s);
  while (s.i < E.length && E[s.i].at <= s.t) { const { k, l, hp = k === 'queen' ? p.queen : BUGS[k].hp } = E[s.i++]; s.o.push({ k, l, x: l, z: ROWS + .4, hp, max: hp, slow: 0, hurt: 0, n: 0 }); }
  for (let i = 0; i < s.g.length; i++) {
    const o = s.g[i]; if (!o) continue; if (o.w) { o.w--; continue; } const l = i % LANES, r = (i - l) / LANES, T = TOOLS[o.k], full = T.every * SEC; if (o.a) o.a--; if (o.t < full) o.t += p.hot.includes(i) ? 1.5 : 1; if (o.t < full) continue;
    if (o.k === 'sugar') { o.t = 0; o.a = 20; s.sugar += GIFT; s.fx.push({ a: 0, l, z: r + .5, t: '+' + GIFT }); }
    else if (o.k === 'pepper') { for (const b of s.o) if (Math.abs(b.l - l) < 2 && Math.abs(b.z - r - .5) < 1.8) hurt(b, T.hit); s.fx.push({ a: 0, l, z: r + .5, boom: 1 }); s.g[i] = 0; }
    else if (o.k === 'kettle') { let any = 0; for (const b of s.o) if (b.l === l && b.z > r && b.z < r + 4) { hurt(b, T.hit); any = 1; } if (any) { o.t = 0; o.a = 20; } }
    else if (T.hit && s.o.some(b => b.l === l && b.z > r && b.z < ROWS + .3)) { o.t = 0; o.a = 12; s.shots.push({ l, z: r + .7, d: T.hit, k: o.k }); }
  }
  if (s.shots.length) s.shots = s.shots.filter(b => { b.z += .12; let hit = null; for (const o of s.o) if (o.l === b.l && o.hp > 0 && o.z <= b.z && o.z > b.z - 1.1 && (!hit || o.z < hit.z)) hit = o; if (!hit) return b.z < ROWS + .5; hurt(hit, b.d); if (b.k === 'cream') hit.slow = 200; return false; });
  const more = []; s.o = s.o.filter(o => {
    if (o.hp <= 0) { s.fx.push({ a: 0, l: o.l, z: o.z, gone: o.k }); if (o.k === 'queen') s.queen = 1; return false; }
    if (o.hurt) o.hurt--; if (o.slow) o.slow--; o.x += (o.l - o.x) * .12; o.n++; const half = o.slow ? .5 : 1, r = Math.floor(o.z), i = r * LANES + o.l, block = r < ROWS && o.z - r <= .85 && s.g[i]; o.bite = 0;
    if (o.k === 'queen' && o.n % (7 * SEC) === 0) { const l = o.l + (o.n / (7 * SEC) % 2 ? 1 : -1); if (l >= 0 && l < LANES) more.push({ k: 'ant', l, x: o.l, z: Math.min(ROWS + .3, o.z + .2), hp: BUGS.ant.hp, max: BUGS.ant.hp, slow: 0, hurt: 0, n: 0 }); }
    if (block && o.k === 'cricket' && !o.hop) { const ways = [o.l - 1, o.l + 1].filter(l => l >= 0 && l < LANES && !s.g[r * LANES + l]); if (ways.length) { o.l = ways[o.n % ways.length]; o.hop = 1; return true; } }
    if (block) { o.bite = 1; if (block.k !== 'pepper' && (block.hp -= (o.k === 'queen' ? 300 : 100) / SEC * half) <= 0) { s.g[i] = 0; s.fx.push({ a: 0, l: o.l, z: r + .5, t: 'Crunch!' }); } return true; }
    o.z -= BUGS[o.k].v / SEC * half * (p.goo.includes(i) ? .5 : 1); if (o.z > 0) return true; s.hp = o.k === 'queen' ? 0 : s.hp - 1; if (o.k === 'queen') s.queen = 2; s.fx.push({ a: 0, l: o.l, z: .2, t: 'Yum!', bad: 1 }); return false;
  }); if (more.length) s.o.push(...more);
}
const won = (p, s) => !p.endless && s.hp > 0 && s.i >= p.ev.length && !s.o.length, lost = (p, s) => s.hp <= 0 && (s.queen === 2 ? 'The queen helped herself to the whole cake.' : 'The bugs got all three slices.') + (p.endless ? ` You made it to wave ${reached(s)}.` : '');
/** One sensible move: pepper what's about to get through, cover the weakest lane, and save up sugar in between. */
function coach(p, s) {
  const has = k => p.kit.includes(k), L = range(LANES).map(l => { const T = range(ROWS).map(r => s.g[r * LANES + l]), B = s.o.filter(o => o.l === l), next = due(p, s).slice(s.i, s.i + 14).filter(e => e.l === l && e.at < s.t + WARN); let need = 0; for (const o of [...B, ...next.map(e => ({ k: e.k, z: ROWS + .4, hp: e.hp || (e.k === 'queen' ? p.queen : BUGS[e.k].hp) }))]) need += o.hp / Math.max(1.5, (o.z - 1.2) / BUGS[o.k].v); return { l, T, B, need, near: B.reduce((m, o) => Math.min(m, o.z), 99), force: T.reduce((n, o) => n + (o && TOOLS[o.k].hit && o.k !== 'pepper' ? TOOLS[o.k].hit / TOOLS[o.k].every : 0), 0) }; });
  if (has('pepper') && can(s, 'pepper')) { let best = 0, at = -1; for (let i = 0; i < s.g.length; i++) if (free(p, s, i)) { const l = i % LANES, r = (i - l) / LANES; let v = 0; for (const o of s.o) if (Math.abs(o.l - l) < 2 && Math.abs(o.z - r - .5) < 1.5) v += Math.min(1000, o.hp) * (o.z < 2 ? 2 : 1); if (v > best) { best = v; at = i; } } if (best >= 700) return put(p, s, 'pepper', at); }
  const spot = (l, rows) => { const R = rows.filter(r => free(p, s, r * LANES + l)); return R.length ? (R.find(r => p.hot.includes(r * LANES + l)) ?? R[0]) * LANES + l : -1; }, bowls = s.g.filter(o => o && o.k === 'sugar').length, worst = L.slice().sort((a, b) => (b.need - b.force) - (a.need - a.force));
  for (const q of worst) { if (q.need <= q.force || q.near > 90 && q.force > 0) break; const i = spot(q.l, [1, 2, 3, 0]); if (q.near < 4.5 && q.near > 1.5 && q.need > q.force * 1.3 && can(s, 'jelly') && !q.T.some(o => o && o.k === 'jelly')) { const r = Math.floor(q.near - .9); if (r > 0 && free(p, s, r * LANES + q.l)) return put(p, s, 'jelly', r * LANES + q.l); } if (i >= 0) { if (can(s, 'toast')) return put(p, s, 'toast', i); if (s.sugar < 100) return false; } }
  if (bowls < 6 && s.sugar >= 50) { for (const l of [2, 1, 3, 0, 4]) if (free(p, s, l)) return put(p, s, 'sugar', l); for (const l of [0, 4, 2]) if (free(p, s, LANES + l)) return put(p, s, 'sugar', LANES + l); }
  if (bowls < 4) return false; const weak = L.slice().sort((a, b) => a.force - b.force)[0], i = spot(weak.l, [1, 2, 3]); if (i < 0) return false; const want = has('cream') && !weak.T.some(o => o && o.k === 'cream') && weak.force > 14 ? 'cream' : has('kettle') && weak.force > 24 && !weak.T.some(o => o && o.k === 'kettle') ? 'kettle' : 'toast'; return s.sugar >= TOOLS[want].cost + (has('pepper') ? 50 : 0) && put(p, s, want, i);
}
function make(r, level) {
  const V = LV[level], some = (n, rows) => shuffle(r, rows.flatMap(q => range(LANES).map(l => q * LANES + l))).slice(0, n), p = { kit: V.kit, sugar: V.sugar, queen: V.queen, goo: some(V.goo, [2, 3, 4]), hot: [], ev: [], waves: [] }; p.hot = some(V.hot + 3, [0, 1, 2]).filter(i => !p.goo.includes(i)).slice(0, V.hot);
  if (V.endless) return Object.assign(p, { endless: true, seed: int(r, 1e9) });
  let at = 16 * SEC, side = shuffle(r, range(LANES));
  for (let k = 0; k <= V.n; k++) {
    const end = k === V.n, L = []; let left = V.base * (1 + V.grow * k) * (.85 + r() * .3) * (end ? .8 : 1); const kinds = V.bugs.filter((b, i) => k >= i * 1.4 && (b !== 'snail' || k > 4)), room = Math.min(LANES, 1 + Math.floor(k * .8)); if (k % 3 === 0) side = shuffle(r, range(LANES));
    while (left > 50 || !L.length) { const fits = kinds.filter(b => BUGS[b].hp <= left * 1.3), b = fits.length ? pick(r, fits) : 'ant'; left -= BUGS[b].hp; L.push(b); }
    p.waves.push(at); if (end) p.ev.push({ at: at + 120, k: 'queen', l: 1 + int(r, 3) }); const wide = Math.min(V.gap - 5, 1.6 * L.length); L.forEach((b, q) => p.ev.push({ at: Math.round(at + (q + r() * .6) / L.length * wide * SEC), k: b, l: side[(q + int(r, 2)) % room] })); at += V.gap * SEC;
  }
  p.ev.sort((a, b) => a.at - b.at); const s = start(p); for (let n = 0; n < 40000 && !won(p, s); n++) { if (s.t % V.pace === 0) coach(p, s); tick(p, s); if (s.hp < SLICES) return null; } return won(p, s) ? p : null;
}

/* ---------- Looks: kitchen things stand with their feet at 0 0, about 1.3 tall. Bugs are seen from above, nose down ---------- */
const INK = '#2b1a1a', eyes = (x, y, d = .17, col = INK) => [[col, oval(x - d, y, .055, .075)], [col, oval(x + d, y, .055, .075)], [col, `M${x - .1} ${y + .12}Q${x} ${y + .24} ${x + .1} ${y + .12}L${x + .07} ${y + .11}Q${x} ${y + .18} ${x - .07} ${y + .11}z`]];
const TOAST = [['#b9772f', 'M-.34-.3Q-.34-.42-.2-.42H.2Q.34-.42.34-.3V.3H-.34z'], ['#f4d391', 'M-.25-.24Q-.25-.33-.16-.33H.16Q.25-.33.25-.24V.22H-.25z']];
const toaster = full => [...(full ? [['#b9772f', 'M-.34-1.24Q-.34-1.38-.2-1.38H.2Q.34-1.38.34-1.24V-.8H-.34z'], ['#f4d391', 'M-.25-1.2Q-.25-1.29-.16-1.29H.16Q.25-1.29.25-1.2V-.8H-.25z']] : []), ['#3b2a2a', 'M-.52-.12H-.26V0H-.52z'], ['#3b2a2a', 'M.26-.12H.52V0H.26z'], ['#e8543c', 'M-.68-.08V-.72Q-.68-1-.42-1H.42Q.68-1 .68-.72V-.08z'], ['#a82f1d', 'M-.44-1H.44V-.9H-.44z'], ['#ff9a80', 'M-.58-.7Q-.58-.86-.46-.86V-.3H-.58z'], ['#3b2a2a', 'M.66-.64H.82V-.44H.66z'], ...eyes(.02, -.52)];
const ART = {
  sugar: [['#8ba6c8', 'M-.49-1.1H-.03V-.7H-.49z'], ['#8ba6c8', 'M0-1.13H.47V-.7H0z'], ['#dbe7f5', 'M-.44-1.05H-.08V-.7H-.44z'], ['#edf3fb', 'M.05-1.08H.42V-.7H.05z'], ['#8ba6c8', 'M-.25-1.4H.22V-.94H-.25z'], ['#ffffff', 'M-.2-1.35H.17V-.99H-.2z'], ['#2b62b0', 'M-.3-.1H.3V0H-.3z'], ['#3d84e0', 'M-.66-.78H.66Q.62-.16.28-.07H-.28Q-.62-.16-.66-.78z'], ['#9cc6fa', 'M-.58-.62H-.42Q-.4-.36-.26-.2-.5-.28-.58-.62z'], ['#2b62b0', 'M-.72-.84H.72V-.7H-.72z'], ...eyes(.04, -.46, .17, '#ffffff')],
  toast: toaster(true), jelly: [['#ffffff', 'M-.84-.1H.84Q.74.06 0 .06-.74.06-.84-.1z'], ['#7fce4b', 'M-.7-.06Q-.76-.52-.52-.86-.32-1.14 0-1.14.32-1.14.52-.86.76-.52.7-.06z'], ['#b5ee85', 'M-.5-.3Q-.52-.66-.3-.9-.2-.96-.18-.86-.34-.6-.32-.3-.4-.22-.5-.3z'], ['#e8453c', oval(.02, -1.2, .13)], ...eyes(.08, -.56)],
  pepper: [['#7a4a22', 'M-.4 0V-.14Q-.2-.3-.2-.48-.2-.66-.36-.76H.36Q.2-.66.2-.48.2-.3.4-.14V0z'], ['#ffd35a', 'M-.38-.82H.38V-.72H-.38z'], ['#a0652f', oval(0, -1, .36, .28)], ['#8f8a94', 'M-.05-1.2V-1.42H.44V-1.33H.05V-1.2z'], ['#e8453c', oval(.44, -1.42, .11)], ['#fff', oval(-.14, -1, .09, .1) + oval(.14, -1, .09, .1)], [INK, oval(-.12, -.98, .045, .055) + oval(.12, -.98, .045, .055)], [INK, 'M-.28-1.16L-.04-1.08-.05-1.03-.29-1.1z'], [INK, 'M.28-1.16L.04-1.08.05-1.03.29-1.1z']],
  cream: [['#fff9ec', 'M-.09-1.12H.09L.05-1.4H-.05z'], ['#8fa0b8', 'M-.2-1.14H.2V-.98H-.2z'], ['#e4ebf4', 'M-.38-.04V-.84Q-.38-1.02-.2-1.02H.2Q.38-1.02.38-.84V-.04z'], ['#22a5b3', 'M-.38-.74H.38V-.16H-.38z'], ['#fff', 'M-.38-.8H.38V-.72H-.38z'], ['#9aa9bf', 'M-.42-.08H.42V0H-.42z'], ...eyes(0, -.52, .15, '#ffffff')],
  kettle: [['#3b2a2a', 'M-.5-.78Q-1-.86-.92-.4-.86-.12-.56-.12V-.24Q-.78-.24-.8-.44-.82-.68-.52-.64z'], ['#8d5ad0', 'M.4-.36L.68-1.14.9-1.1.7-.3z'], ['#a273e2', 'M-.56-.02Q-.76-.3-.58-.62-.4-.9 0-.9.4-.9.58-.62.76-.3.56-.02z'], ['#c9a8f6', 'M-.46-.34Q-.48-.6-.26-.74-.18-.74-.2-.66-.36-.52-.34-.32-.4-.26-.46-.34z'], ['#6c3fae', 'M-.3-.86H.3Q.22-1.02 0-1.02-.22-1.02-.3-.86z'], ['#3b2a2a', oval(0, -1.08, .09)], ...eyes(.06, -.5)]
};
const EMPTY = toaster(false), GNAWED = [ART.jelly, [['#ffffff', 'M-.84-.1H.84Q.74.06 0 .06-.74.06-.84-.1z'], ['#7fce4b', 'M-.7-.06Q-.76-.52-.52-.84-.44-.98-.34-.84-.2-.66-.02-.8.12-.94.3-.8.42-.7.56-.74.74-.46.7-.06z'], ...eyes(.08, -.42)], [['#ffffff', 'M-.84-.1H.84Q.74.06 0 .06-.74.06-.84-.1z'], ['#7fce4b', 'M-.7-.06Q-.7-.34-.6-.44-.44-.52-.34-.38-.18-.2 0-.38.2-.54.36-.38.5-.26.62-.36.72-.2.7-.06z']]];
const look = (y, col = '#fff', d = .12) => [['#fff', oval(-d, y, .09) + oval(d, y, .09)], [INK, oval(-d, y + .035, .045) + oval(d, y + .035, .045)]];
const CROWN = ['#ffc62e', 'M-.2.16L-.27-.12-.1 0 0-.18.1 0 .27-.12.2.16z'], PEEK = {
  ant: [['#6b2a1a', oval(0, -.42, .27, .34)], ['#8f3c26', oval(-.08, -.5, .08, .14)], ['#843722', oval(0, -.02, .17, .2)], ['#843722', oval(0, .3, .28, .24)], ...look(.34)],
  fly: [['#dff3ff', oval(-.38, -.24, .3, .2)], ['#dff3ff', oval(.38, -.24, .3, .2)], ['#4b5568', oval(0, -.16, .2, .36)], ['#5f6b82', oval(0, .22, .24, .19)], ['#e8453c', oval(-.14, .28, .12)], ['#e8453c', oval(.14, .28, .12)]],
  beetle: [['#173f52', oval(0, .4, .26, .2)], ['#2489a8', oval(0, -.1, .52, .52)], ['#5fc0d8', oval(-.2, -.28, .12, .18)], ['#173f52', 'M-.03-.6H.03V.4H-.03z'], ...look(.46)],
  cricket: [['#3f7a1f', 'M-.12-.1L-.6-.56-.5-.02-.56-.02-.66-.7-.08-.24z'], ['#3f7a1f', 'M.12-.1L.6-.56.5-.02.56-.02.66-.7.08-.24z'], ['#69b037', oval(0, -.18, .22, .5)], ['#8ed257', oval(-.06, -.26, .06, .28)], ['#69b037', oval(0, .32, .24, .2)], ...look(.36)],
  snail: [['#edc995', 'M-.26-.6Q-.34.2-.2.46 0 .66.2.46.34.2.26-.6z'], ['#a5531a', oval(0, -.22, .5, .47)], ['#d98a3a', oval(.02, -.2, .35, .32)], ['#a5531a', oval(.04, -.18, .2, .18)], ['#edc995', oval(.05, -.17, .09)], ...look(.4)],
  queen: [['#f6e3ff', oval(-.4, -.4, .22, .44)], ['#f6e3ff', oval(.4, -.4, .22, .44)], ['#6d2a78', oval(0, -.5, .3, .4)], ['#a453b0', 'M-.28-.62H.28V-.54H-.28z'], ['#a453b0', 'M-.29-.42H.29V-.34H-.29z'], ['#8a3a96', oval(0, -.04, .2, .2)], ['#8a3a96', oval(0, .32, .33, .27)], CROWN, ...look(.38, '#fff', .14)]
}, SIZE = { ant: .84, fly: .8, beetle: .95, cricket: .92, snail: 1.05, queen: 1.55 }, LEGS = { ant: '#4a1a0f', beetle: '#173f52', queen: '#4d1a56', fly: '#33394a' };
const SLICE = [['#ffffff', oval(0, .02, .86, .2)], ['#f7dfae', 'M-.6-.08L.62-.08V-.62L-.6-.5z'], ['#e0559a', 'M-.6-.34L.62-.4V-.28L-.6-.24z'], ['#ff9fc4', 'M-.66-.5Q-.1-.86.66-.72V-.54Q.5-.44.42-.56.3-.42.18-.56.04-.4-.1-.54-.24-.38-.36-.5-.52-.36-.66-.46z'], ['#e8453c', oval(.3, -.84, .15)]], PLATE = [['#ffffff', oval(0, .02, .86, .2)], ['#d9b382', oval(-.2, -.02, .08, .05) + oval(.12, .02, .1, .05) + oval(.4, -.03, .05)]], CUBE = [['#ffffff', 'M-.3-.24L.02-.36.32-.24 0-.1z'], ['#dbe6f3', 'M-.3-.24L0-.1V.3L-.3.14z'], ['#b9cbe0', 'M.32-.24L0-.1V.3L.32.14z']];
const FLAME = [['#ff8a2a', 'M0-.3Q.26-.02.18.16A.2.2 0 0 1-.18.16Q-.22 0-.06-.1-.06-.2 0-.3z'], ['#ffd23f', 'M0-.06Q.12.06.08.18A.09.09 0 0 1-.08.18Q-.1.06 0-.06z']];

ZOG.add({
  id: 'crumbguard', name: 'Crumbguard', kind: 'Lane defense', arcade: true, noTime: true, unit: 'picnic',
  goal: 'Ants have found the picnic. Stand your kitchen things in their way, and don\'t let them eat all three slices of cake.',
  theme: { bg: '#f9d3cf', rise: '#f4b5ae', line: '#d8786d', text: '#40140f', dim: '#74382f', hot: '#1c5f73', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#fdeede"/><path d="M0 0H24V90H0zM48 0H72V90H48zM96 0H120V90H96z" fill="#f2a79c" opacity=".5"/><path d="M0 0H120V18H0zM0 36H120V54H0zM0 72H120V90H0z" fill="#f2a79c" opacity=".5"/><g transform="translate(23 84) scale(28)">${svg(toaster(true))}</g><g transform="translate(23 22) scale(16)">${svg(TOAST)}</g><g transform="translate(64 85) scale(28)">${svg(ART.jelly)}</g><g transform="translate(64 23) scale(23)"><path d="M-.1-.18L-.44-.3-.6-.1M-.1-.02L-.46-.06-.6.14M-.1.12L-.44.16-.56.4M.1-.18L.44-.3.6-.1M.1-.02L.46-.06.6.14M.1.12L.44.16.56.4M-.1.46Q-.14.7-.32.72M.1.46Q.14.7.32.72" fill="none" stroke="#4a1a0f" stroke-width=".07" stroke-linecap="round" stroke-linejoin="round"/>${svg(PEEK.ant)}</g><g transform="translate(100 30) scale(28)">${svg(PEEK.beetle)}</g><g transform="translate(100 82) scale(22)">${svg(SLICE)}</g>`,
  keys: 'Number keys pick a helper, and a click puts it down.',
  rules: ['Bugs march down the cloth toward your cake. Tap a card, then tap a square to stand that thing there. You can drag it there too.', `Everything costs <b>sugar</b>. A bit comes in by itself, and each sugar bowl adds ${GIFT} more every ${TOOLS.sugar.every} seconds, so put a few down early.`, 'Toasters and cream cans only aim <b>up their own lane</b>. Red arrows show which lanes the next bugs are coming down.', 'You can pick something up and <b>carry it to another square</b>. It needs a moment before it works again. Drop it on the cards to get some sugar back.', 'Things on a <b>burner</b> work half again as fast. Nothing can stand in <b>spilled syrup</b>, but bugs get stuck in it and slow down.', 'Crickets hop into the next lane when something\'s in their way.', 'Each bug that gets through eats a slice. The ant queen comes last, and she eats the whole cake.', `An <b>endless</b> picnic goes on until the cake is gone, and a queen turns up every ${QUEENS} waves.`],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.endless ? 'How many waves can you last?' : `${v.n} waves, ${v.kit.length} kitchen things`, best: v.endless && (n => n ? `best: wave ${n}` : '') }])),
  make, start, won, lost, rate: (p, s) => p.endless ? 0 : [Math.max(1, Math.min(3, s.hp - SLICES + 3)), 'Keep every slice of cake for all three stars.'],
  extra: (p, s) => `${s.hp === SLICES ? 'Not one slice lost!' : `${s.hp === 1 ? 'One slice' : 'Two slices'} of cake left.`} The picnic is saved.`, clock: (p, s) => '♥'.repeat(Math.max(0, s.hp)) || '0',
  status(p, s, G) {
    const T = TOOLS[s.sel], wave = p.endless ? reached(s) : p.waves.filter(w => w <= s.t).length, more = s.sugar >= 100 && p.kit.some(k => can(s, k)) ? ' You have sugar to spend.' : ''; if (T) return `${T.name}: ${T.say}`; if (typeof s.sel === 'number') return 'Tap a free square to carry it there, or the cards to put it away.';
    return !s.t || !s.g.some(o => o) ? 'Tap the sugar bowl, then a square near the cake.' : s.o.some(o => o.k === 'queen') ? 'It\'s the ant queen! Aim everything at her lane.' : !wave ? 'Bugs are on their way. Put a toaster where the red arrow shows.' : p.endless ? `Wave ${wave}.${G && G.rec.peak > wave ? ` Your best is ${G.rec.peak}.` : ''}${more}` : `Wave ${Math.min(wave, p.waves.length - 1)} of ${p.waves.length - 1}.${more}`;
  },
  view(G) {
    const { p } = G, W = 10, TOP = 1.2, RH = 1.5, C = W / LANES, CAKE = TOP + ROWS * RH, TRAY = CAKE + 1.25, H = TRAY + 2.15, Y = z => TOP + (ROWS - z) * RH, X = l => (l + .5) * C, cw = (W - .3) / Math.max(5, p.kit.length), card = q => .15 + (W - .3 - cw * p.kit.length) / 2 + q * cw;
    let said = '', clock = 0, held = null, seen = null, hint = null;
    const cloth = layer(W, H, c => {
      c.fillStyle = '#fdeede'; c.fillRect(0, 0, W, H); for (let i = 0; i < LANES * ROWS; i++) { const l = i % LANES, r = (i - l) / LANES; c.fillStyle = (l + r) % 2 ? '#fbdcd0' : l % 2 ? '#f5beb0' : '#fdeede'; c.fillRect(l * C, Y(r + 1), C + .01, RH + .01); }
      c.strokeStyle = 'rgba(200,90,75,.16)'; c.lineWidth = .05; c.beginPath(); for (let l = 1; l < LANES; l++) { c.moveTo(l * C, TOP); c.lineTo(l * C, CAKE); } c.stroke();
      for (const i of p.goo) { const l = i % LANES, y = Y((i - l) / LANES) - RH / 2, x = X(l); c.fillStyle = '#b8651b'; c.beginPath(); c.ellipse(x, y, .86, .56, 0, 0, 7); c.ellipse(x - .5, y + .4, .28, .2, 0, 0, 7); c.fill(); c.fillStyle = '#de8f35'; c.beginPath(); c.ellipse(x - .06, y - .05, .66, .38, 0, 0, 7); c.fill(); c.fillStyle = '#f7c777'; c.beginPath(); c.ellipse(x - .3, y - .18, .22, .08, -.3, 0, 7); c.fill(); }
      for (const i of p.hot) { const l = i % LANES, y = Y((i - l) / LANES) - .42, x = X(l); for (const [q, col] of [[.88, '#4a4048'], [.72, '#ff7a3c'], [.56, '#4a4048'], [.4, '#ff9a4d'], [.24, '#4a4048']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, q, q * .42, 0, 0, 7); c.fill(); } }
      c.fillStyle = '#c98f5c'; c.fillRect(0, CAKE, W, 1.25); c.fillStyle = '#b87d4b'; c.fillRect(0, CAKE, W, .12); c.fillStyle = '#6d3f22'; c.fillRect(0, TRAY, W, H); c.fillStyle = '#84502e'; c.fillRect(0, TRAY, W, .1);
    });
    const legs = (c, o, x, y, z) => { const col = LEGS[o.k]; if (!col) return; const n = o.bite ? 0 : Math.sin(o.n * .35) * .1; c.strokeStyle = col; c.lineWidth = .065 * z; c.beginPath(); for (const e of [-1, 1]) { [-.18, -.02, .12].forEach((q, j) => { const w = n * (j % 2 ? 1 : -1) * e; c.moveTo(x + e * .1 * z, y + q * z); c.lineTo(x + e * .44 * z, y + (q - .06 + w) * z); c.lineTo(x + e * .6 * z, y + (q + .12 + w) * z); }); c.moveTo(x + e * .1 * z, y + .46 * z); c.quadraticCurveTo(x + e * .14 * z, y + .72 * z, x + e * (.32 + n * .4) * z, y + .74 * z); } c.stroke(); };
    const bar = (c, x, y, w, f, col) => { c.fillStyle = 'rgba(43,26,26,.55)'; c.fillRect(x - w / 2, y, w, .14); c.fillStyle = col; c.fillRect(x - w / 2 + .03, y + .03, (w - .06) * Math.max(0, f), .08); };
    const thing = (c, o, x, y, z, s) => { const wob = o.k === 'jelly' && s ? Math.sin(s.t * .06 + x) * .02 : 0, up = o.a ? Math.sin(o.a / 6) * .06 : 0, f = o.hp / TOOLS[o.k].hp, art = o.k === 'toast' && o.t < 35 ? EMPTY : o.k === 'jelly' ? GNAWED[f > .66 ? 0 : f > .33 ? 1 : 2] : ART[o.k]; if (o.w) c.globalAlpha = .55; stamp(c, art, x, y - Math.max(0, up), z * (1 + wob + (o.k === 'pepper' ? o.t / 48 * .3 : 0))); c.globalAlpha = 1; };
    const paint = sketch(G, W, H, c => {
      const s = G.s; cloth(c); const over = held && held.y < CAKE && held.y > TOP - .4 ? spot(held.x, held.y) : -1, sel = held ? held.k || held.i : s.sel;
      if (sel !== null && sel !== undefined) { for (let i = 0; i < s.g.length; i++) if (free(p, s, i)) { const l = i % LANES, r = (i - l) / LANES; c.fillStyle = i === over ? 'rgba(28,95,115,.4)' : 'rgba(28,95,115,.13)'; c.beginPath(); c.roundRect(l * C + .1, Y(r + 1) + .1, C - .2, RH - .2, .2); c.fill(); } }
      const next = new Set(), E = due(p, s); for (let i = s.i; i < E.length && E[i].at < s.t + WARN; i++) next.add(E[i].l); if (Math.floor(s.t / 14) % 2) for (const l of next) { c.fillStyle = '#d6301f'; c.beginPath(); c.moveTo(X(l) - .4, TOP + .28); c.lineTo(X(l) + .4, TOP + .28); c.lineTo(X(l), TOP + .86); c.fill(); }
      for (let q = 0; q < SLICES; q++) stamp(c, q < s.hp ? SLICE : PLATE, X(q + 1), CAKE + .98, .95);
      for (let r = ROWS - 1; r >= 0; r--) {
        for (let l = 0; l < LANES; l++) { const i = r * LANES + l, o = s.g[i]; if (!o || held && held.i === i) continue; const x = X(l), y = Y(r) - .16; c.fillStyle = 'rgba(80,30,20,.18)'; c.beginPath(); c.ellipse(x, y, .66, .15, 0, 0, 7); c.fill(); if (s.sel === i) { c.strokeStyle = '#1c5f73'; c.lineWidth = .1; c.beginPath(); c.roundRect(l * C + .08, Y(r + 1) + .08, C - .16, RH - .16, .2); c.stroke(); } thing(c, o, x, y, .92, s); if (o.hp < TOOLS[o.k].hp * .98) bar(c, x, y + .02, 1.1, o.hp / TOOLS[o.k].hp, '#5fbf4a'); if (p.hot.includes(i) && !o.w) stamp(c, FLAME, x + .7, y - .16, .8 + Math.sin(s.t * .2 + i) * .08); if (o.w) caption(c, Math.ceil(o.w / SEC), x, y - .6, .6); }
        for (const o of s.o) { if (Math.max(0, Math.min(ROWS - 1, Math.floor(o.z))) !== r) continue; const z = SIZE[o.k], leap = o.hop && Math.abs(o.l - o.x) > .02 ? Math.sin(Math.min(1, Math.abs(o.l - o.x)) * 3.14) * .5 : 0, x = X(o.x) + (o.hurt ? Math.sin(s.t * 2) * .05 : 0), y = Y(o.z) - .62 * z - leap + (o.bite ? Math.sin(s.t * .5) * .06 : 0) - (o.k === 'fly' ? .1 + Math.sin(s.t * .3) * .08 : 0); c.fillStyle = 'rgba(80,30,20,.2)'; c.beginPath(); c.ellipse(x, Y(o.z) - .5 * z, .5 * z, .42 * z, 0, 0, 7); c.fill(); legs(c, o, x, y, z); stamp(c, PEEK[o.k], x, y, z); if (o.slow) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x, y - .5 * z, .3 * z, .16 * z, 0, 0, 7); c.fill(); } if (o.hp < o.max) bar(c, x, y - 1.02 * z, o.k === 'queen' ? 2 : .95, o.hp / o.max, o.k === 'queen' ? '#ffc62e' : '#e8453c'); }
      }
      for (const b of s.shots) if (b.k === 'toast') stamp(c, TOAST, X(b.l), Y(b.z), .5, false, b.z * 2.2); else { dot(c, '#ffffff', X(b.l), Y(b.z), .2); dot(c, '#d8eef2', X(b.l) + .05, Y(b.z) + .06, .1); }
      for (let i = 0; i < s.g.length; i++) { const o = s.g[i]; if (!o || o.k !== 'kettle' || !o.a) continue; const l = i % LANES, r = (i - l) / LANES, a = 1 - o.a / 20; c.globalAlpha = .6 * (1 - a); for (let q = 0; q < 6; q++) dot(c, '#ffffff', X(l) + Math.sin(q * 2.3 + a * 4) * .4, Y(r + .9 + (q + a) * .52), .3 + q * .05); c.globalAlpha = 1; }
      for (const f of s.fx) { const a = f.a / 45, x = X(f.l), y = Y(f.z); c.globalAlpha = 1 - a; if (f.boom) { for (let q = 0; q < 14; q++) { const u = q * 2.4, v = (.5 + (q % 3) * .75) * (.5 + a); dot(c, q % 2 ? '#5b463a' : '#a98a70', x + Math.cos(u) * v * 1.25, y + Math.sin(u) * v, .42 * (1 - a * .6)); } caption(c, 'Achoo!', Math.max(1.6, Math.min(8.4, x)), y - a, .9, '#ffe27a'); } else if (f.gone) for (let q = 0; q < 6; q++) { const u = q * 1.05, v = (.2 + a * .7) * (f.gone === 'queen' ? 2.4 : 1); dot(c, '#e2a868', x + Math.cos(u) * v, y - .5 + Math.sin(u) * v, .14 * (1 - a) * (f.gone === 'queen' ? 2 : 1)); } if (f.t) caption(c, f.t, x, y - .5 - a, .6, f.bad ? '#ffb8ae' : '#fff3b0'); } c.globalAlpha = 1;
      c.fillStyle = '#e9958a'; c.beginPath(); for (let x = 0; x < 10; x++) { c.moveTo(x + 1, TOP - .34); c.arc(x + .5, TOP - .34, .5, 0, Math.PI); } c.fill(); c.fillStyle = '#6d3f22'; c.fillRect(0, 0, W, TOP - .28); // bugs come out from under the edge of the table
      stamp(c, CUBE, .62, .46, .8); caption(c, s.sugar, 1.08, .46, .62, '#fff', null, 'left'); if (p.endless) caption(c, reached(s) ? 'Wave ' + reached(s) : 'Get ready', 8.4, .46, .58, '#fff3b0', null); else { const all = p.ev[p.ev.length - 1].at, f = Math.min(1, s.t / all); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(4.4, .3, 5, .32, .16); c.fill(); if (f > .02) { c.fillStyle = '#ffc62e'; c.beginPath(); c.roundRect(4.4, .3, 5 * f, .32, .16); c.fill(); } for (const w of p.waves.slice(0, -1)) dot(c, w <= s.t ? '#fff3b0' : '#c9a08a', 4.4 + 5 * w / all, .46, .1); stamp(c, PEEK.queen, 9.4, .46, .42); }
      p.kit.forEach((k, q) => { const T = TOOLS[k], x = card(q), ok = can(s, k), on = sel === k; c.fillStyle = on ? '#ffe27a' : ok ? '#fff4e2' : '#c9b09a'; c.beginPath(); c.roundRect(x + .06, TRAY + .22, cw - .12, 1.75, .18); c.fill(); if (!ok) c.globalAlpha = .55; stamp(c, ART[k], x + cw / 2, TRAY + 1.4, .72); c.globalAlpha = 1; caption(c, T.cost, x + cw / 2, TRAY + 1.7, .4, s.sugar >= T.cost ? '#40140f' : '#a3271a', null); if (s.cd[k]) { c.fillStyle = 'rgba(64,20,15,.5)'; const h = 1.75 * s.cd[k] / (T.wait * SEC); c.beginPath(); c.roundRect(x + .06, TRAY + .22, cw - .12, h, .18); c.fill(); } });
      if (typeof sel === 'number' && s.g[sel]) { c.fillStyle = held && held.y > TRAY ? 'rgba(28,95,115,.97)' : 'rgba(28,95,115,.88)'; c.fillRect(0, TRAY, W, H); caption(c, 'Put away for ' + worth(s.g[sel]), W / 2, TRAY + 1.08, .8, '#fff', null); }
      if (held) { const o = held.k ? { k: held.k, hp: TOOLS[held.k].hp, t: held.k === 'pepper' ? 0 : 99 } : s.g[held.i]; if (o) thing(c, { ...o, w: 0, a: 0 }, held.x, held.y + .1, 1.1); }
      if (hint) { c.globalAlpha = Math.min(1, hint.a / 20); caption(c, hint.t, Math.max(2.4, Math.min(7.6, hint.x)), Math.max(1.6, hint.y), .62, '#fff'); c.globalAlpha = 1; }
      if (!go.going && !G.won && s.hp > 0 && !won(p, s)) { c.fillStyle = 'rgba(64,20,15,.86)'; c.fillRect(0, 5, W, 2); caption(c, s.t ? 'Paused. Tap to go on' : 'Tap to start', W / 2, 6, .85, '#fff', null); }
    });
    function step(dt) { clock += dt; const s = G.s; while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); tick(p, s); if (hint && --hint.a <= 0) hint = null; if (typeof s.sel === 'number' && !s.g[s.sel]) s.sel = null; if (held && held.k === undefined && !s.g[held.i]) held = null; if (won(p, s) || lost(p, s)) { held = null; s.sel = null; if (p.endless) G.rec.peak = Math.max(G.rec.peak || 0, reached(s)); paint(); return G.check(); } } const n = [s.hp, s.sel, s.sugar >= 100, Math.floor(s.t / SEC), s.g.some(o => o)].join(); if (n !== said) { said = n; G.live(); } go.show(paint, clock); }
    const go = live(G, step, () => { held = null; paint(); }, s => [...s.o.map(o => [o, 'x', 'z']), ...s.shots.map(o => [o, 'z']), ...s.fx.map(f => [f, 'a'])]), spot = (x, y) => Math.max(0, Math.min(ROWS - 1, Math.floor(ROWS - (y - TOP) / RH))) * LANES + Math.max(0, Math.min(LANES - 1, Math.floor(x / C))), pickCard = (x, y) => y < TRAY ? null : p.kit[Math.floor((x - card(0)) / cw)] || null;
    const say = (t, x, y) => { hint = { t, x, y: y - .9, a: 70 }; return false; }, why = (k, x, y) => say(G.s.cd[k] ? 'Not ready yet' : `Needs ${TOOLS[k].cost} sugar`, x, y);
    const place = (k, i, x, y) => put(p, G.s, k, i) || (can(G.s, k) ? say(p.goo.includes(i) ? 'Too sticky!' : 'That square is taken', x, y) : why(k, x, y));
    const shift = (a, x, y) => { const o = G.s.g[a]; if (!o) return; if (y > TRAY) return stash(G.s, a); if (y > CAKE || y < TOP - .4) return; const b = spot(x, y); if (b !== a && !carry(p, G.s, a, b)) say(p.goo.includes(b) ? 'Too sticky!' : 'That square is taken', x, y); };
    return {
      w: W, h: H, step, draw() { if (G.s !== seen) { seen = G.s; held = null; G.s.sel = null; } paint(); },
      key(k) { const t = p.kit[k - 1]; if (!t) return false; go.begin(); G.s.sel = G.s.sel === t ? null : t; G.live(); return true; },
      drag(x, y, x0, y0, first) { if (first) { go.begin(); const s = G.s, k = pickCard(x0, y0), i = y0 > TOP && y0 < CAKE ? spot(x0, y0) : -1, o = s.g[i]; held = k ? can(s, k) ? { k } : (why(k, x0, y0), null) : o && o.k !== 'pepper' ? { i } : null; if (held) { s.sel = null; G.live(); } } if (held) { held.x = x; held.y = y - .3; paint(); } return true; },
      drop(x, y) { const h = held; held = null; if (h && h.k) { if (y < CAKE && y > TOP - .4) place(h.k, spot(x, y - .3), x, y); } else if (h) shift(h.i, x, y > TRAY ? y : y - .3); paint(); },
      tap(x, y) {
        const s = G.s, k = pickCard(x, y), on = go.begin(), num = typeof s.sel === 'number'; if (y > TRAY) { if (num) { stash(s, s.sel); s.sel = null; } else if (k) s.sel = s.sel === k ? null : can(s, k) ? k : (why(k, x, y), null); }
        else if (y > TOP - .2 && y < CAKE && !(on && s.sel === null)) { const i = spot(x, y), o = s.g[i]; if (num) { if (i !== s.sel) shift(s.sel, x, y); s.sel = null; } else if (s.sel && !o) { if (place(s.sel, i, x, y)) s.sel = null; } else s.sel = o && o.k !== 'pepper' ? i : null; } G.live(); paint();
      }
    };
  }
});
ZOG.get('crumbguard').parts = { tick, coach, put, carry, stash, won, lost, start, reached, TOOLS, BUGS };
}
