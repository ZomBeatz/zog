/* Guesstimoose: a moose is thinking of a sum. Guess it, one whole sum at a time. */
{
const { int, pick, range } = ZOG;
/* n = how many tiles, tries, ops = the signs in it, two = how often it has two signs, strict = every guess has to use what you know */
const LV = {
  easy: { n: 5, tries: 7, ops: '+-*', two: 0, info: '5 tiles, 7 tries' }, medium: { n: 6, tries: 6, ops: '+-*/', two: 0, info: '6 tiles, 6 tries' }, hard: { n: 8, tries: 6, ops: '+-*/', two: .5, info: '8 tiles, 6 tries' },
  expert: { n: 8, tries: 6, ops: '+-*/', two: .75, strict: true, info: '8 tiles, and you must use every clue' }, master: { n: 10, tries: 6, ops: '+-*/', two: .85, strict: true, info: '10 tiles, and you must use every clue' }
};
const SIGN = { '-': '−', '*': '×', '/': '÷' }, say = t => t.replace(/[-*/]/g, c => SIGN[c]);
/** What a sum like 2+3*4 comes to, with times and divided by first. NaN when it isn't a sum. */
function worth(t) {
  if (!/^\d+([-+*/]\d+)*$/.test(t) || /(^|[-+*/])0\d/.test(t)) return NaN; const N = t.split(/[-+*/]/).map(Number), O = t.replace(/\d/g, '').split(''), V = [N[0]], S = [];
  O.forEach((o, i) => { const b = N[i + 1]; if (o === '*') V[V.length - 1] *= b; else if (o === '/') V[V.length - 1] /= b; else { S.push(o); V.push(b); } }); return S.reduce((a, o, i) => o === '+' ? a + V[i + 1] : a - V[i + 1], V[0]);
}
/** What's wrong with a guess, or ''. */
function wrong(t) {
  const [a, b, more] = t.split('='); if (b === undefined) return 'It needs an = in it.'; if (more !== undefined) return 'It can only have one =.'; if (!/[-+*/]/.test(a)) return 'There has to be a +, −, × or ÷ in front of the =.'; if (!/^\d+$/.test(b)) return 'After the = there\'s just a number.';
  if (/(^|[-+*/])0\d/.test(a) || /^0\d/.test(b)) return 'Numbers can\'t start with a 0.'; const v = worth(a); if (Number.isNaN(v)) return 'That isn\'t a whole sum yet.'; if (!Number.isFinite(v)) return 'You can\'t divide by 0.'; if (Math.abs(v - +b) > 1e-9) { const q = Math.round(v * 100) / 100; return `${say(a)} is ${q < 0 ? '−' + -q : q}, not ${+b}.`; } return '';
}
/** 2 right place, 1 somewhere else, 0 not (or no more) in it. */
function score(sum, g) { const left = {}, out = Array(sum.length).fill(0); [...sum].forEach((c, i) => { if (g[i] === c) out[i] = 2; else left[c] = (left[c] || 0) + 1; }); [...g].forEach((c, i) => { if (!out[i] && left[c]) { out[i] = 1; left[c]--; } }); return out; }
function ignores(p, s, w) {
  for (const g of s.g) {
    const k = score(p.sum, g), need = {}; for (let i = 0; i < w.length; i++) { if (k[i] === 2 && w[i] !== g[i]) return `Tile ${i + 1} has to be ${say(g[i])}.`; if (k[i]) need[g[i]] = (need[g[i]] || 0) + 1; }
    for (const c in need) if (w.split(c).length - 1 < need[c]) return `Your guess has to use ${say(c)}${need[c] > 1 ? ' ' + need[c] + ' times' : ''}.`;
  }
  return '';
}
function enter(p, s) { const w = s.cur; s.msg = w.length < p.n ? 'Fill every tile first.' : s.g.includes(w) ? 'You\'ve already tried that.' : wrong(w) || (p.strict ? ignores(p, s, w) : ''); if (!s.msg) { s.g.push(w); s.cur = ''; } }
/** A sum that's exactly n tiles long, and that isn't silly: no zeros to add, nothing times 1. */
function make(r, level, breathe, num, own) {
  const L = { ...LV[level === 'daily' ? ZOG.dayLevel(num) : level] }; if (own) L.ops = own; const two = r() < L.two, any = () => { const k = r(); return k < .45 ? 2 + int(r, 8) : k < .92 || L.n < 8 ? 10 + int(r, 90) : 100 + int(r, 400); };
  for (let i = 0; i < 4000; i++) {
    const o = [pick(r, L.ops)], N = [any(), any()]; if (two) { o.push(pick(r, L.ops)); N.push(any()); } o.forEach((q, j) => { if (q === '/' && r() < .8) { const by = 2 + int(r, 8); N[j] = by * (2 + int(r, 11)); N[j + 1] = by; } }); let t = String(N[0]); o.forEach((q, j) => { t += q + N[j + 1]; });
    const v = worth(t); if (own && own.length > 2 && !/[*/]/.test(t) && r() < .6) continue; if (!Number.isInteger(v) || v < 1 || v > 9999) continue; const M = t.split(/[-+]/).every(q => Number.isInteger(worth(q))); if (!M) continue; const sum = t + '=' + v; if (sum.length === L.n) return { n: L.n, max: L.tries, strict: !!L.strict, sum, ...(own ? { ops: own } : {}) };
  }
  return null;
}
/** A sum with two signs, worked out one step at a time. */
function steps(sum) {
  const [t] = sum.split('='), N = t.split(/[-+*/]/).map(Number), O = t.replace(/\d/g, '').split(''); if (O.length < 2) return ''; const i = /[*/]/.test(O[0]) || !/[*/]/.test(O[1]) ? 0 : 1, first = `${N[i]}${O[i]}${N[i + 1]}`, v = Math.round(worth(first) * 100) / 100, rest = i ? `${N[0]}${O[0]}${v}` : `${v}${O[1]}${N[2]}`;
  const ahead = /[*/]/.test(O[i]) && !/[*/]/.test(O[1 - i]); return `${say(first)}${ahead ? ' goes first. That' : ''} is ${v}. Then ${say(rest)} is ${worth(sum.split('=')[0])}.`;
}
/** How many tries each win on this level took, as bars, with this one in color. */
function chart(p, s, T) {
  const n = p.max, L = range(n).map(i => T[i + 1] || 0), all = L.reduce((a, v) => a + v, 0), most = Math.max(...L), now = s.g.length; if (all < 2) return ''; const w = 24, h = v => Math.max(3, v / most * 32);
  return `<svg class="chart" viewBox="0 0 ${n * w} 62" width="${n * w}" height="62" role="img" aria-label="${L.map((v, i) => `${v} in ${ZOG.many(i + 1, 'try')}`).join(', ')}">${L.map((v, i) => `${v ? `<path d="M${i * w + 6} 47v${-(h(v) - 3)}q0-3 3-3h6q3 0 3 3v${h(v) - 3}z" fill="var(--${i + 1 === now ? 'hot' : 'dim'})"/><text x="${i * w + 12}" y="${43 - h(v)}" text-anchor="middle" font-size="11" fill="var(--text)" ${i + 1 === now ? 'font-weight="700"' : ''}>${v}</text>` : ''}<text x="${i * w + 12}" y="60" text-anchor="middle" font-size="11" fill="var(--dim)">${i + 1}</text>`).join('')}<path d="M0 47.5H${n * w}" stroke="var(--line)"/></svg>How many tries your ${all} wins on this level took.`;
}
const PICKS = { '+-': 'Plus and minus', '+-*': 'Plus, minus and times', '+-*/': 'All four' };
const F = 'font-family="Roboto,system-ui,sans-serif" font-weight="800" text-anchor="middle"', ROWS = ['1234567890', '⏎+-*/=⌫'];
const MOOSE = '<path d="M-14-20Q-32-18-36-34q6 5 9 3-6-8-3-15 4 8 8 7-3-8 2-13 1 11 6 13 4 5 3 14zM14-20Q32-18 36-34q-6 5-9 3 6-8 3-15-4 8-8 7 3-8-2-13-1 11-6 13-4 5-3 14z" fill="#e8c795" stroke="#4a2c1a" stroke-width="2" stroke-linejoin="round"/><path d="M-15-12q-13-6-17 3 7 7 17 4zM15-12q13-6 17 3-7 7-17 4z" fill="#7c4f31" stroke="#4a2c1a" stroke-width="2"/><path d="M-15-14Q-16-26 0-26T15-14L17 12Q18 30 0 30T-17 12z" fill="#8f5f3c" stroke="#4a2c1a" stroke-width="2"/><ellipse cy="17" rx="18" ry="14" fill="#b98a5f" stroke="#4a2c1a" stroke-width="2"/><ellipse cx="-7" cy="13" rx="2.6" ry="3.4" fill="#4a2c1a"/><ellipse cx="7" cy="13" rx="2.6" ry="3.4" fill="#4a2c1a"/><path d="M-6 24q6 4 12 0" fill="none" stroke="#4a2c1a" stroke-width="2" stroke-linecap="round"/><circle cx="-7" cy="-9" r="4.4" fill="#fff"/><circle cx="7" cy="-9" r="4.4" fill="#fff"/><circle cx="-6" cy="-11" r="2.2" fill="#2a1710"/><circle cx="8" cy="-11" r="2.2" fill="#2a1710"/>';

ZOG.add({
  id: 'guesstimoose', name: 'Guesstimoose', kind: 'Guess the sum', noUndo: true,
  goal: 'The moose is thinking of a sum. Guess it, one whole sum at a time. Every guess tells you which tiles are right, and which belong somewhere else.',
  theme: { bg: '#1f4433', rise: '#2f5c47', line: '#558a6e', text: '#f6f6e4', dim: '#c3dac6', hot: '#a9dd6a', ink: '#17301f' },
  art: `<rect width="120" height="90" fill="#bfe3d2"/><path d="M8 62L20 30 32 62zM88 60L102 22 116 60z" fill="#4f9470"/><path d="M0 60Q30 50 60 58T120 56V90H0z" fill="#3f7f5c"/><g transform="translate(38 58) scale(.86)">${MOOSE}</g><g fill="#fff"><circle cx="66" cy="45" r="2.4"/><circle cx="71" cy="39" r="3.4"/><rect x="69" y="16" width="47" height="21" rx="10"/></g><g ${F} font-size="13" fill="#1f4433"><text x="80" y="31">3</text><text x="89" y="31">+</text><text x="97.500" y="31" fill="#e0762a">?</text><text x="107" y="31">=</text></g>`.replace('.500', '.5'),
  keys: 'Type the numbers and signs, and press Enter.',
  rules: ["Fill the row with a sum, like 12+7=19, and press Enter. It has to be true to count as a try.", "Solid green: that tile is in the right place.", "Orange ring: it's in the sum, but somewhere else.", "Dark: it isn't in the sum, or you've already found every one of it.", "The = can be anywhere. Behind it is always just one number.", "Times and divided by go before plus and minus, so 2+3×4 is 14.", "On Expert and Master, each guess has to use everything you've learned so far.", "With the <b>Signs</b> setting you can play with only plus and minus, or let every sign in on Easy too."],
  options: [{ key: 'signs', label: 'Signs', def: '', list: [['', 'As usual'], ...Object.entries(PICKS)] }], own: (lv, q) => lv === 'daily' ? '' : q('signs'),
  levels: { ...Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), get info() { const o = ZOG.opt('guesstimoose', 'signs'); return v.info + (o ? `, ${PICKS[o].toLowerCase()}` : ''); } }])), daily: ZOG.daily('Daily moose') },
  make, start: () => ({ g: [], cur: '', shown: [], msg: '' }), won: (p, s) => s.g[s.g.length - 1] === p.sum,
  lost: (p, s) => s.g.length >= p.max && s.g[s.g.length - 1] !== p.sum && `The moose was thinking of ${say(p.sum)}.`,
  extra: (p, s) => `Guessed in ${s.g.length} ${s.g.length === 1 ? 'try' : 'tries'}${s.shown.length ? ` with ${s.shown.length} ${s.shown.length === 1 ? 'hint' : 'hints'}` : ''}.`,
  aside: (p, s, good, R) => [steps(p.sum), good ? chart(p, s, (R.took || {})[p.lv] || {}) : ''].filter(Boolean).join('<br>'),
  log(R, { lv, p, s, good, hints }) { p.lv = lv; if (good && !hints && !s.shown.length) { const T = R.took = R.took || {}, q = T[lv] = T[lv] || {}; q[s.g.length] = (q[s.g.length] || 0) + 1; } },
  share: (p, s, good) => `${good ? s.g.length : 'X'}/${p.max}${s.shown.length ? `, with ${ZOG.many(s.shown.length, 'hint')}` : ''}\n${s.g.map(g => score(p.sum, g).map(k => ['\u2B1B', '\uD83D\uDFE7', '\uD83D\uDFE9'][k]).join('')).join('\n')}`,
  status: (p, s) => s.msg || (s.g.length ? `${p.max - s.g.length} ${p.max - s.g.length === 1 ? 'try' : 'tries'} left.` : `Type any sum that's ${p.n} tiles long.`),
  hint(p, s) {
    const known = new Set(s.shown); s.g.forEach(g => score(p.sum, g).forEach((k, i) => { if (k === 2) known.add(i); })); const free = range(p.n).filter(i => !known.has(i)), i = [...free.filter(i => p.sum[i] === '='), ...free.filter(i => /\D/.test(p.sum[i])), ...free][0];
    if (i === undefined) return { text: 'You know every tile now.', label: 'Enter the sum', act: s => { s.cur = p.sum; enter(p, s); } }; return { text: 'Want the moose to let something slip? This shows you one tile.', label: 'Show a tile', act: s => { s.shown.push(i); s.msg = `Tile ${i + 1} is ${say(p.sum[i])}.`; } };
  },
  view(G) {
    const { p, el, pad } = G, n = p.n, h = p.max; el.innerHTML = `<svg viewBox="-.1 -.1 ${n + .2} ${h + .2}"></svg>`; const svg = el.firstChild;
    const off = c => p.ops && /[-+*/]/.test(c) && !p.ops.includes(c); pad.innerHTML = ROWS.map(r => `<div class="keys">${[...r].filter(c => !off(c)).map(c => `<button class="key" data-k="${c}" ${c === '⏎' ? 'aria-label="Enter"' : c === '⌫' ? 'aria-label="Delete"' : ''}>${c === '⏎' ? 'Enter' : say(c)}</button>`).join('')}</div>`).join(''); let seen = G.s.g.length;
    const press = k => { if (!G.won && !off(k)) G.commit(s => { if (k === '⏎') enter(p, s); else { s.msg = ''; if (k === '⌫') s.cur = s.cur.slice(0, -1); else if (s.cur.length < n) s.cur += k; } }); }; pad.onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
    const cell = (x, y, c, k, ghost, fresh) => `<g transform="translate(${x + .5} ${y + .5})"><g ${fresh ? `class="pop" style="animation-delay:${x * 80}ms;animation-fill-mode:backwards"` : ''}><rect x="-.45" y="-.45" width=".9" height=".9" rx=".18" fill="${k === 2 ? '#a9dd6a' : k === undefined ? '#2f5c47' : '#142c20'}" stroke="${k === undefined ? '#558a6e' : 'none'}" stroke-width=".03"/>${k === 1 ? '<circle r=".37" fill="none" stroke="#ffb04a" stroke-width=".075"/>' : ''}${c ? `<text y=".2" font-size="${k === 1 ? .48 : .56}" ${F} fill="${ghost ? '#8fbf9f' : k === 2 ? '#17301f' : k === 0 ? '#7d9a87' : '#f6f6e4'}">${say(c)}</text>` : ''}</g></g>`;
    return {
      w: n + .2, h: h + .2,
      draw() {
        const s = G.s; let o = ''; const best = {};
        for (let y = 0; y < h; y++) { const g = s.g[y], k = g && score(p.sum, g); for (let x = 0; x < n; x++) { if (g) { o += cell(x, y, g[x], k[x], false, y >= seen); best[g[x]] = Math.max(best[g[x]] || 0, k[x]); } else if (y === s.g.length && !G.won) { const c = s.cur[x]; o += cell(x, y, c || (s.shown.includes(x) ? p.sum[x] : ''), undefined, !c); } else o += cell(x, y, ''); } }
        seen = s.g.length; svg.innerHTML = o; pad.querySelectorAll('button').forEach(b => { const v = best[b.dataset.k]; b.className = 'key' + (v === undefined ? '' : ' k' + v); b.disabled = G.won; });
      },
      key(k) { if (/^[-+*/=0-9]$/.test(k)) press(k); else if (k === 'x' || k === 'X') press('*'); else if (k === ':') press('/'); else if (k === 'Enter') press('⏎'); else if (k === 'Backspace') press('⌫'); else return false; return true; }
    };
  }
});
ZOG.get('guesstimoose').parts = { steps, chart, worth, wrong, score, ignores };
}
