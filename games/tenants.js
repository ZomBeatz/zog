/* Tenants: ten-ants. Two ants check out together when their numbers are the same or make ten, and nobody stands between them. */
{
const { int, shuffle, range } = ZOG;
/* w, h = rooms across and down, luck = [least, most] share of careful tries that empty the whole hill, calls = how often more ants can move in (then the numbers are all up to chance) */
const LV = {
  tiny: { w: 5, h: 4, luck: [.8, 1], same: true },
  easy: { w: 6, h: 4, luck: [.8, 1] }, medium: { w: 7, h: 6, luck: [.3, .8] }, hard: { w: 8, h: 7, luck: [.1, .3] }, expert: { w: 9, h: 8, luck: [.03, .1] }, master: { w: 9, h: 11, luck: [.005, .035] },
  cmedium: { w: 7, h: 4, calls: 3, luck: [.5, 1] }, chard: { w: 8, h: 5, calls: 2, luck: [.2, .45] }, cexpert: { w: 9, h: 6, calls: 1, luck: [.02, .12] }
};
/* same = in the warm up, only ants with the same number leave together */
const fit = (a, b, same) => a === b || !same && a + b === 10, ants = g => { let n = 0; for (const v of g) if (v) n++; return n; };
/** Every pair that can check out: [the earlier room, the later one]. They have to see each other along a row, a column or a slant, or be next in line when you read the rooms like a page. */
function pairs(w, g, same) {
  const L = [], n = g.length;
  for (let i = 0; i < n; i++) { if (!g[i]) continue; const x = i % w; let j = i + 1; while (j < n && !g[j]) j++; if (j < n && fit(g[i], g[j], same)) L.push([i, j]);
    for (let d = -1; d < 2; d++) { let X = x + d, k = i + w + d; while (k < n && X >= 0 && X < w && !g[k]) { k += w + d; X += d; } if (k < n && X >= 0 && X < w && k !== j && fit(g[i], g[k], same)) L.push([i, k]); } } return L;
}
/** More ants move in: empty floors go, and everyone who's left brings a friend with the same number, lined up behind the last one. */
function call(w, g) { const F = []; for (let y = 0; y * w < g.length; y++) { const q = g.slice(y * w, y * w + w); if (q.some(Boolean)) F.push(...q); } while (F.length % w && !F[F.length - 1]) F.pop(); return F.concat(g.filter(Boolean)); }
/** One careful try: pairs with the fewest other choices go first, with some chance in it. Gives what was done, or null when somebody is left. */
function attempt(r, w, g, calls, same) {
  const way = []; g = g.slice(); let left = ants(g);
  while (left) {
    const L = pairs(w, g, same); if (!L.length) { if (!calls) return null; calls--; g = call(w, g); left = ants(g); way.push(0); continue; }
    const deg = {}; for (const [a, b] of L) { deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1; } let best = null, top = -1e9; for (const q of L) { const a = deg[q[0]], b = deg[q[1]], v = r() * 1.5 - Math.min(a, b) - .2 * (a + b); if (v > top) { top = v; best = q; } }
    g[best[0]] = g[best[1]] = 0; left -= 2; way.push(best);
  } return way;
}
async function make(r, level, breathe) {
  const L = LV[level], { w, h } = L, n = w * h - (L.calls ? 0 : w * h % 2); let g = [];
  if (L.calls) g = range(n).map(() => 1 + int(r, 9)); else { while (g.length < n) { const v = 1 + int(r, 9); g.push(v, L.same || r() < .5 ? v : 10 - v); } g = shuffle(r, g); }
  const T = L.luck[0] < .02 ? 200 : 60, most = L.luck[1] * T, least = Math.max(1, L.luck[0] * T); let won = 0, way = null; for (let i = 0; i < T; i++) { if (breathe && i % 6 === 0) await breathe(); const q = attempt(r, w, g, L.calls || 0, L.same); if (q) { won++; if (!way || q.filter(e => !e).length < way.filter(e => !e).length) way = q; } if (won > most || won + T - i - 1 < least) return null; }
  return { w, h, g, calls: L.calls || 0, way, ...(L.same ? { same: 1 } : {}) };
}
/* s.u = how often each pair left, like 1+9 or 4+4 */
const act = (p, s, q) => { if (q) { if (s.u) { const [a, b] = q.map(c => s.g[c]).sort((x, y) => x - y), k = `${a}+${b}`; s.u[k] = (s.u[k] || 0) + 1; } s.g[q[0]] = s.g[q[1]] = 0; } else { s.g = call(p.w, s.g); s.c++; } };
let kept = { id: '', way: null };
/** A way to empty the hill from here, or null. The one found last time is kept, so the next hint goes on with it. */
function plan(p, s) {
  const id = JSON.stringify([p.w, s.g, s.c]); if (kept.id === id) return kept.way; let way = null; { const z = { g: p.g.slice(), c: 0 }; for (let i = 0; i <= p.way.length; i++) { if (z.c === s.c && z.g.length === s.g.length && z.g.every((v, c) => v === s.g[c])) { way = p.way.slice(i); break; } if (i < p.way.length) act(p, z, p.way[i]); } }
  const r = ZOG.rng(ants(s.g) * 7919 + s.c), T = ants(s.g) > 60 ? 260 : 500; for (let i = 0; i < T && !way; i++) way = attempt(r, p.w, s.g, p.calls - s.c, p.same); kept = { id, way }; return way;
}
/** How two ants see each other, in words. */
const sight = (w, g, [a, b]) => { const dx = b % w - a % w, dy = Math.floor(b / w) - Math.floor(a / w), line = !dx || !dy || Math.abs(dx) === dy, near = line && Math.max(Math.abs(dx), dy) === 1, how = !dy ? 'in this row' : !dx ? 'in this column' : 'on this slant'; let clear = line; if (line) { const d = Math.sign(dy) * w + Math.sign(dx); for (let c = a + d; c !== b; c += d) if (g[c]) clear = false; } return near ? 'They\'re right next to each other.' : clear ? `There's nobody between them ${how}.` : 'One is at the end of a row, and the other is the very next one below.'; };
const many = n => ZOG.many(n, 'ant'), TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'];
/** The tens that were made most, in words. 5 + 5 counts, because it's ten too. */
function tens(s) {
  const T = Object.entries(s.u || {}).filter(([k]) => k.split('+').reduce((a, b) => +a + +b) === 10).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), all = T.reduce((n, e) => n + e[1], 0); if (!all) return '';
  const say = ([k, n]) => `<b>${k.replace('+', ' + ')}</b> ${TIMES[n] || n + ' times'}`; return all === 1 ? `You made one ten, with ${T[0][0].replace('+', ' + ')}.` : `You made ${all} tens. ${T.length > 1 ? 'Most often ' : ''}${T.slice(0, 3).map(say).join(T.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ' and $1')}.`;
}
function hint(p, s) {
  const way = plan(p, s); if (!way) return { text: 'I can\'t find a way to empty the hill from here.', lost: true }; const q = way[0]; kept = { id: '', way: null };
  const go = s => { act(p, s, q); kept = { id: JSON.stringify([p.w, s.g, s.c]), way: way.slice(1) }; }; if (!q) return { text: `Time to let more ants in. Everyone who's left brings a friend with the same number.`, label: 'Let them in', act: go };
  const [a, b] = q.map(c => s.g[c]); return { nudge: { a: q[0], text: `Look at this ${a}. One of the ants it can see makes ten with it, or has the same number.` }, text: `${a === b ? `These two are both ${a}.` : `${a} and ${b} make ten.`} ${sight(p.w, s.g, q)}`, a: q[0], b: q[1], label: 'Check them out', act: go };
}
const T = 'font-family="Roboto,system-ui,sans-serif" font-weight="800"', BUG = '#6e2413', LIT = '#ffe09a', DARK = '#6b3020', WALL = '#b85c33';
const LEGS = 'M.27.56L.15.47.06.5M.24.7L.1.68.04.75M.28.82L.17.87.12.95M.73.56L.85.47.94.5M.76.7L.9.68.96.75M.72.82L.83.87.88.95M.43.16Q.42.05.33.1M.57.16Q.58.05.67.1';
const ant = v => `<path d="${LEGS}" fill="none" stroke="${BUG}" stroke-width=".042" stroke-linecap="round" stroke-linejoin="round"/><circle cx=".32" cy=".11" r=".038" fill="${BUG}"/><circle cx=".68" cy=".11" r=".038" fill="${BUG}"/><ellipse cx=".5" cy=".26" rx=".185" ry=".155" fill="${BUG}"/><circle cx=".43" cy=".24" r=".055" fill="#fff"/><circle cx=".57" cy=".24" r=".055" fill="#fff"/><circle cx=".44" cy=".245" r=".026" fill="#1c0a05"/><circle cx=".56" cy=".245" r=".026" fill="#1c0a05"/><path d="M.45.34Q.5.375.55.34" fill="none" stroke="#fff" stroke-width=".024" stroke-linecap="round"/><ellipse cx=".5" cy=".69" rx=".28" ry=".27" fill="${BUG}"/><text x=".5" y=".845" font-size=".46" text-anchor="middle" fill="#fff" ${T}>${v}</text>`;
const room = (fill, edge, w = .035) => `<path d="M.05.94V.3Q.05.05.3.05H.7Q.95.05.95.3V.94z" fill="${fill}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round"/>`;

ZOG.add({
  id: 'tenants', name: 'Tenants', kind: 'Pairs that make ten',
  goal: 'Ten ants, or a hundred, all want to check out. Two can leave together when they have the same number, or numbers that make ten.',
  theme: { bg: '#1f2a4d', rise: '#2f3c68', line: '#5767a3', text: '#f5f7ff', dim: '#c6cdeb', hot: '#ffd166', ink: '#2b1a0a' },
  art: `<rect width="120" height="90" fill="#26345f"/><g fill="#fff"><circle cx="14" cy="14" r="1.500"/><circle cx="104" cy="22" r="1.500"/><circle cx="92" cy="8" r="1"/><circle cx="26" cy="30" r="1"/></g><path d="M8 90Q12 44 34 26 60 4 86 26 108 44 112 90z" fill="${WALL}"/><g transform="translate(24 30) scale(34)">${room(LIT, '#7b3a20')}${ant(3)}</g><g transform="translate(62 30) scale(34)">${room(LIT, '#7b3a20')}${ant(7)}</g>${[[20, 70], [40, 70], [61, 70], [81, 70]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(18)">${room(i % 3 ? '#6b3020' : LIT, '#7b3a20')}</g>`).join('')}`.replace(/\.500/g, '.5'),
  rules: ["Tap one ant, then another. They leave together when their numbers are the <b>same</b>, like 4 and 4, or make <b>ten</b>, like 3 and 7.", "They have to be able to see each other: along a row, up or down a column, or on a slant, with nobody between them. Empty rooms don't get in the way.", "The last ant in a row can also leave with the first ant after it on the rows below, just like reading a page.", "Empty the whole hill to win. Every hill can be emptied, but not in just any order. Nobody minds if you undo.", "In 'More ants on the way', you can let more ants in when you're out of pairs. Empty floors close up, and everyone who's left brings a friend with the same number."],
  keys: 'Arrow keys move, and Enter picks an ant.', room: true, unit: 'hill', options: [{ key: 'glow', label: 'Show who a picked ant can leave with', def: true }, { key: 'tint', label: 'Color the ants that make ten together', def: false, school: true }],
  levels: {
    tiny: { name: 'Warm up', info: '20 ants, and only the same number leaves together', little: true }, easy: { name: 'Easy', info: '24 ants, in almost any order' }, medium: { name: 'Medium', info: '42 ants' }, hard: { name: 'Hard', info: '56 ants. Think ahead' }, expert: { name: 'Expert', info: '72 ants, and the order matters' }, master: { name: 'Master', info: '98 ants, and few ways to do it' },
    cmedium: { head: 'More ants on the way', name: 'Medium', info: 'Let more in up to three times' }, chard: { name: 'Hard', info: 'Let more in twice' }, cexpert: { name: 'Expert', info: 'Let more in only once' }
  }, tags: ['Moving in'],
  make, hint, start: p => ({ g: p.g.slice(), c: 0, u: {} }), aside: (p, s, good) => good && !p.same ? tens(s) : '', won: (p, s) => !s.g.some(Boolean),
  extra: (p, s) => p.calls ? s.c ? s.c < p.calls ? `You let more ants in ${s.c > 1 ? 'twice' : 'only once'}.` : '' : 'And you didn\'t let a single extra ant in!' : '',
  status(p, s, G) {
    const say = G.view && G.view.say && G.view.say(); if (say) return say; const n = ants(s.g), some = pairs(p.w, s.g, p.same).length, more = p.calls - s.c;
    if (!some) return more > 0 ? `No pairs left. Let more ants in, or take a few back first so there are fewer to bring friends.` : `${many(n)} left, but no pairs. Undo a few and try another order.`;
    return n === ants(p.g) && !s.c ? p.same ? 'Tap two ants with the same number, with nobody between them.' : 'Tap two ants that are the same or make ten, with nobody between them.' : `${many(n)} left.`;
  },
  view(G) {
    const { p, el, pad } = G, w = p.w, W = 10, H = Math.max(5.6, Math.min(15, (G.tall || 1.2) * W)); let a = -1, cur = -1, msg = '', was = G.s.g.slice();
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><g class="hill"></g><g class="going"></g></svg>`; const [hill, going] = ['.hill', '.going'].map(q => el.querySelector(q)), size = g => { const rows = Math.ceil(g.length / w), z = Math.min((W - .3) / w, (H - .5) / rows, 1.9); return { rows, z, x: (W - z * w) / 2, y: (H - z * rows) / 2 }; };
    if (p.calls) pad.innerHTML = '<div style="display:grid"><button class="key" style="font-size:16px;padding:0 14px"></button></div>'; const more = pad.querySelector('button'); if (more) more.onclick = () => { if (G.won || G.s.c >= p.calls) return; a = -1; msg = ''; G.hint = null; G.commit(s => { s.g = call(w, s.g); s.c++; }); };
    const pickAt = c => {
      const g = G.s.g; msg = ''; G.hint = null; if (c < 0 || c >= g.length || !g[c]) { a = -1; return G.draw(); } if (a < 0 || a === c) { a = a === c ? -1 : c; ZOG.noise('key'); return G.draw(); }
      const q = a < c ? [a, c] : [c, a], [x, y] = q.map(e => g[e]); if (pairs(w, g, p.same).some(e => e[0] === q[0] && e[1] === q[1])) { a = -1; return G.commit(s => act(p, s, q)); }
      if (!fit(x, y, p.same)) { msg = p.same ? `${x} and ${y} aren't the same. In the warm up, only the same numbers leave together.` : `${x} and ${y} aren't the same, and they make ${x + y}, not ten.`; a = c; } else { const dx = q[1] % w - q[0] % w, dy = Math.floor(q[1] / w) - Math.floor(q[0] / w), line = !dx || !dy || Math.abs(dx) === dy; let block = 0; if (line) { const d = dy * w + dx === 0 ? 1 : Math.sign(dy) * w + Math.sign(dx); for (let e = q[0] + d; e !== q[1] && !block; e += d) block = g[e]; } msg = line && block ? `${x} and ${y} would do, but a ${block} is standing in the way.` : `${x} and ${y} would do, but they can't see each other from there.`; a = c; } ZOG.shake(el); G.draw();
    };
    const mates = () => a < 0 || !G.opt('glow') ? [] : pairs(w, G.s.g, p.same).filter(e => e.includes(a)).map(e => e[0] === a ? e[1] : e[0]), with_ = () => pairs(w, G.s.g, p.same).some(e => e.includes(a));
    const cell = (x, y) => { const q = size(G.s.g), X = Math.floor((x - q.x) / q.z), Y = Math.floor((y - q.y) / q.z), c = Y * w + X; return X < 0 || X >= w || Y < 0 || c >= G.s.g.length ? -1 : c; };
    return {
      w: W, h: H, say: () => msg || (a >= 0 && G.s.g[a] ? !with_() ? `${G.s.g[a]} can't see anyone to leave with yet.` : `${G.s.g[a]} can leave with ${G.s.g[a] === 5 || p.same ? `another ${G.s.g[a]}` : `a ${10 - G.s.g[a]} or another ${G.s.g[a]}`}.`.replace('a 8', 'an 8') : ''),
      draw() {
        const g = G.s.g, h = G.hint, q = size(g), top = q.rows * w, tint = G.opt('tint'), HUE = ['', '#8a1f3d', '#1f5c8a', '#2c6b2f', '#6a3a94', '#43180f']; if (a >= 0 && !g[a]) a = -1; const M = h || G.won ? [] : mates();
        const ms = g.length === was.length ? was.map((v, c) => v && !g[c] ? c : -1).filter(c => c >= 0) : [];
        hill.innerHTML = `<g transform="translate(${q.x.toFixed(3)} ${q.y.toFixed(3)}) scale(${q.z.toFixed(4)})"><rect x="-.08" y="-.1" width="${w + .16}" height="${q.rows + .18}" rx=".22" fill="${WALL}"/>${range(top).map(c => { const x = c % w, y = Math.floor(c / w), v = g[c], on = c === a || h && (c === h.a || c === h.b); return c >= g.length ? '' : `<g transform="translate(${x} ${y})">${v ? room(on ? '#ffb52e' : M.includes(c) ? '#e9ffc4' : LIT, on ? '#fff' : M.includes(c) ? '#4fae3a' : '#7b3a20', on || M.includes(c) ? .07 : .035) + (tint ? ant(v).split(BUG).join(HUE[Math.min(v, 10 - v)]) : ant(v)) : room(DARK, '#7b3a20')}${c === cur && !G.won ? '<rect x=".02" y=".02" width=".96" height=".96" rx=".2" fill="none" stroke="#fff" stroke-width=".05"/>' : ''}</g>`; }).join('')}</g>`;
        if (ms.length === 2) { going.innerHTML = `<g transform="translate(${q.x.toFixed(3)} ${q.y.toFixed(3)}) scale(${q.z.toFixed(4)})">${ms.map(c => `<g transform="translate(${c % w} ${Math.floor(c / w)})"><g style="transform-box:fill-box;transform-origin:center">${ant(was[c])}</g></g>`).join('')}</g>`; for (const e of going.querySelectorAll('g>g>g')) ZOG.move(e, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.150)', offset: .3 }, { opacity: 0, transform: 'scale(.4)' }], 340, { fill: 'forwards' }); const mine = going.firstChild; setTimeout(() => mine.remove(), 360); }
        was = g.slice(); if (more) { const n = p.calls - G.s.c; more.textContent = n ? `Let more ants in (${n} left)` : 'Nobody else is coming'; more.disabled = G.won || !n; }
      },
      tap(x, y) { cur = -1; pickAt(cell(x, y)); }, drag(x, y, x0, y0, first) { if (first) { const c = cell(x0, y0); a = c >= 0 && G.s.g[c] ? c : -1; msg = ''; G.hint = null; G.draw(); } return true; }, drop(x, y) { const c = cell(x, y); if (a >= 0 && c >= 0 && c !== a && G.s.g[c]) pickAt(c); else G.draw(); },
      key(k) { const g = G.s.g; if (/^Arrow/.test(k)) { const d = { ArrowUp: -w, ArrowDown: w, ArrowLeft: -1, ArrowRight: 1 }[k]; if (cur < 0) cur = 0; else if (cur + d >= 0 && cur + d < g.length && (Math.abs(d) > 1 || Math.floor((cur + d) / w) === Math.floor(cur / w))) cur += d; G.draw(); return true; } if ((k === 'Enter' || k === ' ') && cur >= 0) { pickAt(cur); return true; } return false; }
    };
  }
});
ZOG.get('tenants').parts = { LV, tens, pairs, call, attempt, fit };
if (typeof module !== 'undefined') module.exports = { LV, pairs, call, attempt, make, fit };
}
