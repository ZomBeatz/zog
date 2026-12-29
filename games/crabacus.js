/* Crabacus: a crossword made of sums. Put the loose numbers, and sometimes signs, in the gaps so that every sum works out, across and down. */
{
const { int, pick, shuffle, range } = ZOG;
/* w h = the size in numbers (there's a sign or an = between two of them), sums = how many, ops = the signs, max = the biggest number, gaps = the most gaps, smart = how many gaps in one sum you may have to think about at once, signs = how many signs go missing too, table = only the times tables up to this one */
const LV = {
  tiny: { w: 3, h: 3, sums: 4, ops: '++-', max: 10, gaps: 3, smart: 1 },
  easy: { w: 4, h: 4, sums: 5, ops: '++-', max: 20, gaps: 5, smart: 1 }, medium: { w: 5, h: 5, sums: 8, ops: '+-*+-', max: 50, gaps: 10, smart: 2 }, hard: { w: 5, h: 6, sums: 11, ops: '+-*/', max: 99, gaps: 16, smart: 4 }, expert: { w: 5, h: 6, sums: 13, ops: '+-*/*', max: 150, gaps: 20, smart: 4 }, master: { w: 5, h: 6, sums: 15, ops: '+-*/*/', max: 250, gaps: 26, smart: 4 },
  smedium: { w: 5, h: 5, sums: 8, ops: '+-*+-', max: 50, gaps: 9, signs: 3, smart: 4 }, shard: { w: 5, h: 6, sums: 11, ops: '+-*/', max: 99, gaps: 14, signs: 6, smart: 4 }, sexpert: { w: 5, h: 6, sums: 14, ops: '+-*/*', max: 150, gaps: 18, signs: 10, smart: 4 },
  times: { w: 5, h: 6, sums: 7, ops: '*', max: 144, table: 12, gaps: 10, smart: 2 }
};
const SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' }, say = v => SIGN[v] || String(v), does = (a, o, b) => o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : a / b;
/** Every sum there is with a sign, up to the biggest number. Times 1 and divided by 1 are left out: there's nothing to them. */
const known = {}; function sumsOf(o, max) {
  const id = o + max; if (known[id]) return known[id]; const L = []; for (let a = 1; a <= max; a++) for (let b = o === '*' || o === '/' ? 2 : 1; b <= max; b++) { if (o === '+' && a + b <= max) L.push([a, b, a + b]); else if (o === '-' && a > b) L.push([a, b, a - b]); else if (o === '*') { if (a * b > max) break; if (a > 1) L.push([a, b, a * b]); } else if (o === '/' && a % b === 0 && a > b) L.push([a, b, a / b]); } return known[id] = L;
}
/** Sums that cross each other: [numbers by place, sums as [three places, sign, down?]]. */
function weave(r, L) {
  const { w, h } = L, val = Array(w * h).fill(0), used = [Array(w * h).fill(0), Array(w * h).fill(0)], list = [];
  for (let tries = 0; tries < 700 && list.length < L.sums; tries++) {
    const down = int(r, 2), x = int(r, down ? w : w - 2), y = int(r, down ? h - 2 : h), at = [0, 1, 2].map(i => down ? (y + i) * w + x : y * w + x + i); if (at.some(c => used[down][c])) continue; const have = at.filter(c => val[c]).length;
    if (list.length && (!have || have < 2 && tries < 260 && list.length > 3 && r() < .6)) continue; // the ones that cross twice make it interesting
    const o = pick(r, L.ops), S = sumsOf(o, L.max).filter(q => !(L.table && (q[0] > L.table || q[1] > L.table)) && at.every((c, i) => !val[c] || val[c] === q[i])); if (!S.length) continue; let q = pick(r, S); if ((o === '+' || o === '-') && r() < .5) { const T = S.filter(q => q[0] > 9 || q[1] > 9); if (T.length) q = pick(r, T); }
    at.forEach((c, i) => { val[c] = q[i]; used[down][c] = 1; }); list.push([at, o, down]);
  }
  return list.length === L.sums ? [val, list] : null;
}
/* ---------- Logic ---------- p.cells = [across, down, what's in it], p.sums = [first, sign, second, answer] as places in cells, p.gaps = the cells that are empty at the start. */
/** Works out as much as it can from what's in the gaps so far. smart = the most gaps in one sum that are weighed at once. most = stop after this many. Gives [[gap, what goes in it, the sum that says so]...], and if that's all of them. */
function reason(p, v, smart, most = 1e9) {
  const gapOf = new Map(p.gaps.map((c, i) => [c, i])), left = new Map(), found = [], sure = v.map(q => q !== null), can = []; for (const c of p.gaps) left.set(p.cells[c][2], (left.get(p.cells[c][2]) || 0) + 1); v.forEach(q => { if (q !== null) left.set(q, (left.get(q) || 0) - 1); });
  const kind = q => typeof q === 'string', loose = () => [...left].filter(e => e[1] > 0).map(e => e[0]); p.gaps.forEach((c, i) => { can[i] = sure[i] ? [v[i]] : loose().filter(q => kind(q) === kind(p.cells[c][2])); });
  const settle = (i, q, sum) => { sure[i] = true; can[i] = [q]; left.set(q, left.get(q) - 1); if (left.get(q) < 1) can.forEach((L, j) => { if (!sure[j]) can[j] = L.filter(u => u !== q); }); found.push([i, q, sum]); };
  const got = c => { const i = gapOf.get(c); return i === undefined ? [p.cells[c][2]] : can[i]; }, open = c => { const i = gapOf.get(c); return i !== undefined && !sure[i]; };
  for (let hit = true; hit && found.length < most;) {
    hit = false; for (let one = 1; one <= smart && !hit; one++) for (let k = 0; k < p.sums.length && !hit; k++) { // sums with the fewest gaps first
      const S = p.sums[k], O = S.filter(open); if (O.length !== one) continue; const [A, o, B, C] = S.map(got), ok = S.map(() => new Set()), inC = new Set(C);
      for (const a of A) for (const op of o) for (const b of B) { const c = does(a, op, b); if (!inC.has(c)) continue; const w = [a, op, b, c]; if (one > 1 && O.some(e => { const q = w[S.indexOf(e)]; return O.filter(f => w[S.indexOf(f)] === q).length > left.get(q); })) continue; w.forEach((q, i) => ok[i].add(q)); }
      for (const e of O) { const i = gapOf.get(e), L = can[i].filter(q => ok[S.indexOf(e)].has(q)); if (!L.length) return { found, all: false, bad: true }; if (L.length < can[i].length) { can[i] = L; hit = smart > 1; } if (L.length === 1) { settle(i, L[0], k); hit = true; if (found.length >= most) break; } }
    }
    if (!hit && smart > 1) for (const [q, n] of left) { if (n < 1) continue; const at = can.map((L, i) => i).filter(i => !sure[i] && can[i].includes(q)); if (at.length < n) return { found, all: false, bad: true }; if (at.length === n) { at.forEach(i => settle(i, q, -1)); hit = true; break; } } // a number that has only one place to go
  }
  return { found, all: sure.every(Boolean) };
}
function make(r, level, breathe, num) {
  const L = LV[level === 'daily' ? ZOG.dayLevel(num) : level], q = weave(r, L); if (!q) return null; const [val, list] = q, w = L.w, cells = [], at = new Map(), put = (x, y, v) => { const id = x + ',' + y; if (!at.has(id)) { at.set(id, cells.length); cells.push([x, y, v]); } return at.get(id); };
  const sums = list.map(([c, o, down]) => { const [x, y] = [c[0] % w * 2, Math.floor(c[0] / w) * 2], d = down ? [0, 1] : [1, 0], cell = i => [x + d[0] * i, y + d[1] * i]; const a = put(...cell(0), val[c[0]]), s = put(...cell(1), o), b = put(...cell(2), val[c[1]]); put(...cell(3), '='); return [a, s, b, put(...cell(4), val[c[2]])]; });
  const x0 = Math.min(...cells.map(c => c[0])), y0 = Math.min(...cells.map(c => c[1])); cells.forEach(c => { c[0] -= x0; c[1] -= y0; }); const p = { w: Math.max(...cells.map(c => c[0])) + 1, h: Math.max(...cells.map(c => c[1])) + 1, cells, sums, gaps: [] }; if (p.w < L.w * 2 - 1) return null;
  const try_ = c => { p.gaps.push(c); if (reason(p, p.gaps.map(() => null), L.smart).all) return true; p.gaps.pop(); return false; };
  if (L.signs) for (const c of shuffle(r, cells.map((c, i) => i).filter(i => SIGN[cells[i][2]]))) if (p.gaps.length < L.signs) try_(c);
  const most = p.gaps.length + L.gaps; for (const c of shuffle(r, cells.map((c, i) => i).filter(i => typeof cells[i][2] === 'number'))) if (p.gaps.length < most) try_(c);
  if (p.gaps.length < most * .8) return null; p.gaps.sort((a, b) => cells[a][1] - cells[b][1] || cells[a][0] - cells[b][0]); return p;
}
/** What's still loose: [[number or sign, how many]...], signs first, then small to big. */
function loose(p, s) { const n = new Map(); for (const c of p.gaps) n.set(p.cells[c][2], (n.get(p.cells[c][2]) || 0) + 1); s.v.forEach(q => { if (q !== null) n.set(q, n.get(q) - 1); }); return [...n].sort((a, b) => (typeof a[0] === 'number') - (typeof b[0] === 'number') || (typeof a[0] === 'number' ? a[0] - b[0] : '+-*/'.indexOf(a[0]) - '+-*/'.indexOf(b[0]))); }
const reader = (p, s) => { const g = new Map(p.gaps.map((c, i) => [c, i])); return c => g.has(c) ? s.v[g.get(c)] : p.cells[c][2]; };
/** 1 = this sum works out, -1 = it doesn't, 0 = it isn't finished. */
const checks = (p, s) => { const v = reader(p, s); return p.sums.map(S => { const [a, o, b, c] = S.map(v); return [a, o, b, c].includes(null) ? 0 : does(a, o, b) === c ? 1 : -1; }); };
const read = (p, s, k) => { const [a, o, b, c] = p.sums[k].map(reader(p, s)).map(q => q === null ? '?' : say(q)); return `${a} ${o} ${b} = ${c}`; };
const T = 'font-family="Roboto,system-ui,sans-serif" font-weight="700" text-anchor="middle"', BEADS = ['#ffd257', '#5cc7b2', '#ffffff'];
const CRAB = `<g stroke="#5e1d14" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M-24 8L-37 14-39 22M-23 13L-33 22-33 30M24 8L37 14 39 22M23 13L33 22 33 30" fill="none"/><path d="M-22-4Q-36-8-38-20M22-4Q36-8 38-20" fill="none" stroke-width="5"/><path d="M-38-20q-10-4-8-15 5 2 8 7 2-8 9-9 4 12-9 17zM38-20q10-4 8-15-5 2-8 7-2-8-9-9-4 12 9 17z" fill="#f2603f"/><path d="M-27 3Q-27-15 0-15T27 3 0 22-27 3z" fill="#f2603f"/><path d="M-9-14v-9M9-14v-9" fill="none"/><circle cx="-9" cy="-26" r="5" fill="#fff"/><circle cx="9" cy="-26" r="5" fill="#fff"/></g><circle cx="-8" cy="-26" r="2.2" fill="#2c1210"/><circle cx="10" cy="-26" r="2.2" fill="#2c1210"/>`;

ZOG.add({
  id: 'crabacus', name: 'Crabacus', kind: 'Cross math',
  goal: 'A crossword made of sums. Put the loose numbers in the gaps so that every sum works out, across and down.',
  theme: { bg: '#135a73', rise: '#1f718e', line: '#4c9db6', text: '#f3fbff', dim: '#c5e4ee', hot: '#ffb36b', ink: '#3a1a08' },
  art: `<rect width="120" height="90" fill="#8fd6e2"/><path d="M0 48q15-7 30 0t30 0 30 0 30 0v42H0z" fill="#ffe2ae"/><path d="M0 48q15-7 30 0t30 0 30 0 30 0" fill="none" stroke="#fff" stroke-width="4"/><g ${T} font-size="13" fill="#4a2410"><g stroke="#c08a45" stroke-width="1"><path d="M10 14h17v17H10zM30 14h17v17H30zM50 14h17v17H50zM70 14h17v17H70zM90 14h17v17H90z" fill="#fff3d6"/></g><text x="18.500" y="27">7</text><text x="38.500" y="27">+</text><text x="58.500" y="27" fill="#1d62b0">5</text><text x="78.500" y="27">=</text><text x="98.500" y="27">12</text></g><g transform="translate(59 66) scale(.88)">${CRAB}<path d="M-13-2H13M-13 6H13" stroke="#5e1d14" stroke-width="1.500"/>${[[-9, -2, 0], [-3, -2, 0], [8, -2, 1], [-8, 6, 2], [4, 6, 1], [10, 6, 1]].map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="3" fill="${BEADS[k]}" stroke="#5e1d14" stroke-width="1.200"/>`).join('')}</g>`.replace(/\.(\d)00/g, '.$1'),
  options: [{ key: 'clash', label: 'Point out sums that don\'t work', def: true }, { key: 'rest', label: 'Pause by itself', def: true }, { key: 'time', label: 'Show the timer', def: true }], rest: true, stats: true, unit: 'puzzle',
  keys: 'Arrow keys go from gap to gap, and Tab or Enter goes to the next empty one. Type a number to put it in, and Backspace takes it out.',
  rules: ["Every row and column of tiles is a sum, like 12 + 24 = 36. Fill the gaps so they all work out.", "<b>Drag</b> the loose numbers into the gaps. Tapping works too: a gap and then a number, or the other way round.", "The numbers you put in are blue. Drag one to another gap, or off the board to take it out.", "Every loose number gets used. A small ×2 means there are two of it.", "Sums turn green when they work out, and red when they don't. You can switch the red off in the settings.", "Start with a sum that has only one gap. When there isn't one, look for a gap where two sums cross.", "In some games, signs have gone missing too.", "Every puzzle has exactly one answer, and you never have to guess."],
  levels: {
    tiny: { name: 'Starter', info: 'Four little sums, up to 10', little: true }, easy: { name: 'Easy', info: 'Plus and minus, up to 20' }, medium: { name: 'Medium', info: 'Times too, up to 50' }, hard: { name: 'Hard', info: 'Every sign, up to 99' }, expert: { name: 'Expert', info: 'More gaps, up to 150' }, master: { name: 'Master', info: 'Hardly anything given, up to 250' },
    smedium: { head: 'Signs go missing too', name: 'Medium', info: 'Up to 50' }, shard: { name: 'Hard', info: 'Every sign, up to 99' }, sexpert: { name: 'Expert', info: 'Hardly anything given, up to 150' },
    times: { head: 'Nothing but times', name: 'Times', info: 'The tables up to 12' }, daily: ZOG.daily('Daily crab')
  }, tags: ['Signs gone', ''],
  make, start: p => ({ v: p.gaps.map(() => null) }), won: (p, s) => !s.v.includes(null) && checks(p, s).every(q => q === 1), parts: { reason, LV, checks, loose },
  status(p, s, G) {
    const C = checks(p, s), k = C.indexOf(-1), full = !s.v.includes(null), n = s.v.filter(q => q !== null).length; return k >= 0 && (G.opt('clash') || full) ? `${read(p, s, k).replace(' = ', ' isn\'t ')}.` : !n ? 'Drag the loose numbers into the gaps. Sums with only one gap are the easiest.' : `${n} of ${p.gaps.length} gaps filled.`;
  },
  print(p, G) {
    const gaps = new Set(p.gaps), left = p.gaps.map(i => p.cells[i][2]).sort((a, b) => typeof a === typeof b ? a < b ? -1 : a > b ? 1 : 0 : typeof a === 'number' ? -1 : 1);
    return ZOG.sheet(G, { ask: 'Make every sum right, across and down.', how: 'Each number at the bottom goes in one empty square. Cross it out when you\'ve used it. Sums are worked out from left to right and from top to bottom.', box: [0, 0, p.w, p.h], more: `<p class="loose">${left.map(q => `<span>${say(q)}</span>`).join('')}</p>`,
      draw: key => p.cells.map(([x, y, v], c) => { const gap = gaps.has(c), t = say(v); return `<rect x="${x}" y="${y}" width="1" height="1" fill="${gap ? '#fff' : '#eee'}" stroke="#000" stroke-width="${gap ? .05 : .02}"/>${gap && !key ? '' : `<text x="${x + .5}" y="${y + .69}" font-size="${t.length > 2 ? .44 : .56}" text-anchor="middle" font-family="Roboto,Arial,sans-serif" font-weight="${gap ? 700 : 400}">${t}</text>`}`; }).join('') });
  },
  hint(p, s) {
    const w = s.v.findIndex((q, i) => q !== null && q !== p.cells[p.gaps[i]][2]); if (w >= 0) return { text: `The ${say(s.v[w])} here belongs somewhere else.`, aim: p.gaps[w], label: 'Take it out', act: s => { s.v[w] = null; } };
    let f = reason(p, s.v, 1, 1).found[0], more = false; if (!f) { f = reason(p, s.v, 4, 1).found[0]; more = true; } const [i, q, k] = f, cross = p.sums.map((S, j) => j).filter(j => p.sums[j].includes(p.gaps[i]));
    const nudge = k < 0 ? { aim: -1, look: [], text: 'One of the loose numbers only has one gap left where it can go.' } : { aim: -1, look: p.sums[k], text: !more ? 'Look at this sum. It has only one gap.' : cross.length > 1 ? 'Look at this sum, and at the one that crosses it.' : 'Look at this sum. Which of the loose numbers could make it work?' };
    return { nudge, text: !more ? `This sum has only one gap: ${read(p, s, k)}.` : k < 0 ? `This is the only gap left where ${say(q)} can go.` : cross.length > 1 ? `Two sums cross here: ${cross.map(j => read(p, s, j)).join(' and ')}. Of the loose ones, only ${say(q)} fits both.` : `Try the loose numbers in ${read(p, s, k)}. Only ${say(q)} works here.`, aim: p.gaps[i], look: k < 0 ? [] : p.sums[k], label: 'Fill it in', act: s => { s.v[i] = q; } };
  },
  view(G) {
    const { p, el, pad } = G, gapAt = new Map(p.gaps.map((c, i) => [c, i])), M = .08; let sel = -1, held = null, typed = '', soon = 0; el.innerHTML = `<svg viewBox="${-M} ${-M} ${p.w + 2 * M} ${p.h + 2 * M}"></svg>`; const svg = el.firstChild; let was = G.s.v.slice();
    const near = i => { const c = p.gaps[i]; for (const S of p.sums) if (S.includes(c)) for (const e of S) { const j = gapAt.get(e); if (j !== undefined && G.s.v[j] === null) return j; } return i; }; // the next gap in the same sum
    const put = (i, q) => { G.commit(s => { s.v[i] = q; }); }, spare = q => { const e = loose(p, G.s).find(e => e[0] === q); return e ? e[1] : 0; }, fits = (i, q) => typeof p.cells[p.gaps[i]][2] === typeof q;
    const choose = q => { if (G.won || spare(q) < 1) return; if (sel < 0 || !fits(sel, q)) { held = held === q ? null : q; sel = -1; G.hint = null; G.draw(); return; } const i = sel; put(i, q); if (!G.won) { sel = near(i); G.draw(); } };
    /** On to the next empty gap, the way you read. */
    const hop = () => { const n = p.gaps.length, i = range(n).map(k => (sel + 1 + k) % n).find(i => G.s.v[i] === null); if (G.won || i === undefined) return false; sel = i; held = null; G.hint = null; G.draw(); return true; };
    pad.innerHTML = '<div class="loose"></div>'; const box = pad.firstChild; box.onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) choose(/^\d/.test(b.dataset.k) ? +b.dataset.k : b.dataset.k); };
    const all = loose(p, { v: [] }).map(e => e[0]); box.innerHTML = all.map(q => `<button class="key${typeof q === 'string' ? ' sign' : ''}" data-k="${q}"><b>${say(q)}</b><small></small></button>`).join(''); box.style.setProperty('--n', all.length > 24 ? 8 : all.length > 10 ? 7 : Math.max(5, Math.min(6, all.length)));
    return {
      w: p.w + 2 * M, h: p.h + 2 * M,
      draw() {
        const s = G.s, C = checks(p, s), h = G.hint, full = !s.v.includes(null), red = G.opt('clash') || full, tint = new Map(); p.sums.forEach((S, k) => { if (C[k]) for (let j = 0; j < 4; j++) { const c = S[j]; if (C[k] < 0 ? red : tint.get(c) !== -1) tint.set(c, C[k]); } }); let o = '';
        const eq = new Map(); p.sums.forEach((S, k) => { const [x, y] = p.cells[S[2]], [x2, y2] = p.cells[S[3]]; eq.set((x + x2) / 2 + ',' + (y + y2) / 2, C[k]); });
        p.cells.forEach(([x, y, v], c) => {
          const i = gapAt.get(c), gap = i !== undefined, q = gap ? s.v[i] : v, t = v === '=' ? eq.get(x + ',' + y) : tint.get(c), good = t === 1, bad = t === -1 && red, on = gap && (i === sel || h && h.aim === c), look = h && h.look && h.look.includes(c), free = gap && q === null, hot = free && held !== null && fits(i, held);
          const fill = on ? '#ffb36b' : free ? hot ? '#2b86a5' : '#0c4357' : bad ? gap ? '#ffd0c6' : '#f2c3ae' : good ? gap ? '#d7f3cf' : '#cfe3ae' : gap ? '#ffffff' : typeof v === 'number' ? '#ffe6b8' : '#f3d294';
          o += `<g transform="translate(${x + .5} ${y + .5})"><rect x="-.47" y="-.47" width=".94" height=".94" rx=".13" fill="${fill}" ${free ? `stroke="${on ? '#fff' : look ? '#ffb36b' : '#6fb7cc'}" stroke-width=".05" ${on ? '' : 'stroke-dasharray=".16 .1"'}` : look ? 'stroke="#ffb36b" stroke-width=".08"' : gap ? `stroke="${bad ? '#d0432a' : '#3f86c9'}" stroke-width=".045"` : ''}/>${q === null ? '' : `<g ${gap && was[i] !== q ? 'class="pop"' : ''}><text y=".2" font-size="${String(q).length > 2 ? .44 : typeof q === 'number' ? .56 : .62}" ${T} fill="${bad ? '#a32210' : gap ? on ? '#3a1a08' : '#1a57a0' : '#3f2412'}">${say(q)}</text></g>`}</g>`;
        }); svg.innerHTML = o; was = s.v.slice();
        const n = new Map(loose(p, s)); box.querySelectorAll('button').forEach(b => { const q = /^\d/.test(b.dataset.k) ? +b.dataset.k : b.dataset.k, k = n.get(q); b.disabled = G.won || k < 1; b.classList.toggle('on', held === q); b.lastChild.textContent = k > 1 ? '×' + k : ''; });
      },
      place(k, x, y, from) {
        const q = /^\d/.test(k) ? +k : k, c = p.cells.findIndex(e => e[0] === Math.floor(x - M) && e[1] === Math.floor(y - M)), i = gapAt.get(c); if (i === undefined || !fits(i, q) || i === from) return null; const [a, b] = p.cells[c];
        return { at: [a + M, b + M, 1, 1], go() { sel = -1; held = null; if (from === undefined ? G.s.v[i] !== q : true) G.commit(s => { if (from !== undefined) s.v[from] = s.v[i]; s.v[i] = q; }); if (!G.won) G.draw(); } }; // two placed ones trade places
      },
      grab(x, y) { const i = gapAt.get(p.cells.findIndex(e => e[0] === Math.floor(x - M) && e[1] === Math.floor(y - M))), q = i === undefined ? null : G.s.v[i]; return q === null ? null : { k: String(q), html: say(q), from: i }; },
      toss(i) { sel = -1; put(i, null); },
      tap(x, y) {
        x -= M; y -= M; const c = p.cells.findIndex(q => q[0] === Math.floor(x) && q[1] === Math.floor(y)), i = gapAt.get(c); G.hint = null; if (i === undefined) { sel = -1; held = null; return G.draw(); }
        if (held !== null && fits(i, held)) { const q = held; if (G.s.v[i] === q) { put(i, null); return; } put(i, q); if (spare(q) < 1) held = null; if (!G.won) G.draw(); return; }
        if (sel === i) { if (G.s.v[i] !== null) put(i, null); else { sel = -1; G.draw(); } return; } sel = i; held = null; G.draw();
      },
      key(k) {
        if (/^Arrow/.test(k)) { const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; if (sel < 0) sel = 0; else { const [x, y] = p.cells[p.gaps[sel]]; let best = -1, far = 99; p.gaps.forEach((c, i) => { const a = (p.cells[c][0] - x) * dx + (p.cells[c][1] - y) * dy, b = Math.abs((p.cells[c][0] - x) * dy) + Math.abs((p.cells[c][1] - y) * dx); if (a > 0 && a + b * 2 < far) { far = a + b * 2; best = i; } }); if (best >= 0) sel = best; } held = null; typed = ''; G.hint = null; G.draw(); return true; }
        if (k === 'Tab') { clearTimeout(soon); if (typed) { const q = +typed; typed = ''; if (spare(q) > 0) { choose(q); return true; } } return hop(); }
        if (k === 'Backspace' || k === 'Delete') { typed = ''; if (sel >= 0 && G.s.v[sel] !== null) put(sel, null); return true; } const sign = { '+': '+', '-': '-', '*': '*', x: '*', X: '*', '/': '/' }[k]; if (sign && all.includes(sign)) { choose(sign); return true; } if (!/^\d$/.test(k) && k !== 'Enter') return false;
        clearTimeout(soon); if (k === 'Enter' && !typed) return hop(); if (k !== 'Enter') typed += k; const go = () => { const q = +typed; typed = ''; if (G.alive() && spare(q) > 0) choose(q); }, more = loose(p, G.s).some(e => e[1] > 0 && String(e[0]).length > typed.length && String(e[0]).startsWith(typed)); if (k === 'Enter' || !more) go(); else soon = setTimeout(go, 800); return true;
      }
    };
  }
});
}
