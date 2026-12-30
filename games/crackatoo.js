/* Crackatoo: work out the secret color code. After every try the cockatoo says how many colors are in the right spot, and how many belong in another one. */
{
const { range, int, shuffle, pick, HUES } = ZOG;
/* n = how many spots, k = how many colors, twice = a color can be in the code more than once, tries = how many guesses. quiet = no word about guesses that can't be right. */
const LV = {
  tiny: { n: 3, k: 4, tries: 6, little: true, info: '3 spots, 4 colors, all different' }, easy: { n: 4, k: 5, tries: 8, info: '4 spots, 5 colors, all different' }, medium: { n: 4, k: 6, tries: 8, info: '4 spots, 6 colors, all different' },
  hard: { n: 4, k: 7, tries: 9, twice: true, info: '4 spots, 7 colors, and a color can come back' }, expert: { n: 5, k: 8, tries: 10, twice: true, quiet: true, info: '5 spots, 8 colors, and a color can come back' }, master: { n: 6, k: 9, tries: 12, twice: true, quiet: true, info: '6 spots, 9 colors, and a color can come back' }
};
const NAMES = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'teal', 'pink', 'brown'], many = ZOG.many;
/** What the cockatoo says: [how many are in the right spot, how many more belong somewhere else]. */
function judge(code, g) { let hit = 0, both = 0; const a = Array(10).fill(0), b = Array(10).fill(0); for (let i = 0; i < code.length; i++) if (code[i] === g[i]) hit++; else { a[code[i]]++; b[g[i]]++; } for (let i = 0; i < 10; i++) both += Math.min(a[i], b[i]); return [hit, both]; }
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
/** Every code that fits all the answers so far, up to `most` of them, always in the same order. */
function fits(p, s, most = 1e9) {
  const out = [], T = s.g.map(g => [g, judge(p.code, g)]), c = Array(p.n).fill(0), cnt = Array(10).fill(0);
  (function go(i) { // stops early where a guess already has too many or too few in the right spot
    if (out.length >= most) return; if (i === p.n) { if (T.every(([g, v]) => same(judge(c, g), v))) out.push(c.slice()); return; }
    for (let k = 0; k < p.k; k++) { if (!p.twice && cnt[k]) continue; c[i] = k; if (T.some(([g, v]) => { let h = 0; for (let q = 0; q <= i; q++) if (g[q] === c[q]) h++; return h > v[0] || h + p.n - 1 - i < v[0]; })) continue; cnt[k]++; go(i + 1); cnt[k]--; }
  })(0); return out;
}
/** Of the codes that could still be it, the one that would tell the most. */
function best(L, r) { if (L.length < 3) return L[0]; const S = L.length > 400 ? range(300).map(() => pick(r, L)) : L, T = L.length > 60 ? range(60).map(() => pick(r, L)) : L; let top = null, least = 1e9; for (const g of T) { const box = {}; for (const c of S) { const v = judge(c, g).join(); box[v] = (box[v] || 0) + 1; } const w = Object.values(box).reduce((a, b) => a + b * b, 0); if (w < least) { least = w; top = g; } } return top; }
const say = ([a, b], n) => a === n ? 'All of them!' : !a && !b ? 'None of those colors are in the code.' : [a && `${a} in the right spot`, b && `${b} ${a ? 'more ' : ''}in the wrong spot`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) + '.';
/** The first try that rules out what's filled in now, and why. */
function clash(p, s) {
  if (s.cur.includes(-1)) return ''; if (!p.twice && new Set(s.cur).size < p.n) return 'Every color in the code is different, so this one can\'t be it.'; if (s.g.some(g => g.every((v, i) => v === s.cur[i]))) return 'You\'ve tried this one already.';
  const i = s.g.findIndex(g => !same(judge(s.cur, g), judge(p.code, g))); if (i < 0) return ''; const [a, b] = judge(s.cur, s.g[i]), [c, d] = judge(p.code, s.g[i]), few = (got, want) => got < want ? 'only ' + (got || 'none') : got;
  return `Try ${i + 1} rules this out. ${a + b !== c + d ? `It had ${c + d || 'no'} ${c + d === 1 ? 'color' : 'colors'} of the code, and this uses ${few(a + b, c + d)} of its colors.` : `It had ${c || 'none'} in the right spot, and this keeps ${few(a, c)} of them where ${a === 1 ? 'it was' : 'they were'}.`}`;
}
function enter(p, s) { if (s.cur.includes(-1)) return; s.g.push(s.cur); s.cur = Array(p.n).fill(-1); }
/** A ball of one color with its own mark on it. */
const ball = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${HUES[k]}"/><path d="M${x - r * .62} ${y - r * .38}A${r * .72} ${r * .72} 0 0 1 ${x + r * .1} ${y - r * .74}" fill="none" stroke="#fff" stroke-width="${r * .13}" stroke-linecap="round" opacity=".55"/>${ZOG.mark(k, x, y, r * .78)}`;
const BIRD = `<path d="M60 90C38 90 34 74 38 60 42 46 38 40 42 30 47 18 60 14 70 20 82 27 82 44 82 58 82 74 80 90 60 90z" fill="#fdfcf6"/><path d="M82 58C84 74 80 90 62 90 74 82 76 70 74 56z" fill="#dfe3dc"/><path d="M58 19Q48 8 36 9 44 12 47 20 36 14 27 19 38 20 43 27 34 24 28 30 38 29 44 33z" fill="#ffcf33"/><path d="M58 19Q50 12 42 12 48 16 50 22 43 20 38 22 46 24 48 29z" fill="#ffe27a"/><path d="M44 36Q30 34 29 45 28 56 38 60 36 53 44 51z" fill="#4b4f58"/><path d="M44 36Q34 36 32 43 38 40 44 42z" fill="#6d727d"/><circle cx="54" cy="35" r="7.500" fill="#cfe1ea"/><circle cx="53" cy="35" r="4.200" fill="#23150c"/><circle cx="51.500" cy="33.500" r="1.400" fill="#fff"/><path d="M47 48Q54 54 62 50" fill="none" stroke="#f3b9b0" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;

ZOG.add({
  id: 'crackatoo', name: 'Crackatoo', kind: 'Crack the color code', unit: 'code', noUndo: true,
  goal: 'A cockatoo keeps its snacks behind a code of colors. Try one, hear how close you are, and work out the rest.',
  theme: { bg: '#10504d', rise: '#1c6a66', line: '#46988f', text: '#f3fffb', dim: '#bde0da', hot: '#ffd84d', ink: '#123431' },
  art: `<rect width="120" height="90" fill="#7fd0c4"/><path d="M0 62Q30 52 60 62T120 60V90H0z" fill="#3f9c8f"/>${BIRD}<g>${[[96, 18, 0], [96, 40, 2], [96, 62, 1]].map(q => ball(q[0], q[1], 9.5, q[2])).join('')}</g><g>${[[14, 66, 3], [14, 44, 5]].map(q => ball(q[0], q[1], 9.5, q[2])).join('')}</g>`,
  rules: ['The code is a row of colors. Tap colors to fill in a row, then press <b>Try it</b>.', 'After every try you see small dots. A <b>filled dot</b>: one of your colors is in the right spot. A <b>ring</b>: one of your colors is in the code, but in another spot. The dots don\'t say which color they\'re for.', 'Every code can be worked out. A good way to start is with new colors in your second try, and then to move them around.', 'Up to Medium, all the colors in the code are different. From Hard on, a color can be there more than once.', 'Tap a ball in an earlier try to use it again in the same spot. Hold a color under the board to cross it off, so you remember that it\'s out.', 'Up to Hard, you\'re told when a guess can\'t be right, and why. You can switch that off in the settings.'],
  keys: 'Number keys pick a color, Backspace takes one back, the arrow keys move to another spot, and Enter tries the code.',
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.info}. ${v.tries} tries`, little: v.little }]).concat([['daily', ZOG.daily('Code of the day')]])),
  options: [{ key: 'spot', label: 'Say when a guess can\'t be right', def: true }],
  make(r, level, breathe, num) { const { n, k, twice, tries, quiet } = LV[level === 'daily' ? ZOG.dayLevel(num) : level]; return { n, k, max: tries, ...(twice ? { twice } : {}), ...(quiet ? { quiet } : {}), code: twice ? range(n).map(() => int(r, k)) : shuffle(r, range(k)).slice(0, n) }; },
  start: p => ({ g: [], cur: Array(p.n).fill(-1), at: 0, out: 0 }),
  won: (p, s) => s.g.length > 0 && judge(p.code, s.g[s.g.length - 1])[0] === p.n,
  lost: (p, s) => s.g.length >= p.max && judge(p.code, s.g[s.g.length - 1])[0] < p.n && `The snacks stay locked up. The code was ${p.code.map(c => NAMES[c]).join(', ')}.`,
  extra: (p, s) => `Cracked in ${s.g.length === 1 ? 'one try. What a guess!' : `${s.g.length} tries.`}`,
  share: (p, s, good) => `${good ? s.g.length : 'X'} of ${p.max} tries\n${s.g.map(g => { const [a, b] = judge(p.code, g); return '\u{1F7E2}'.repeat(a) + '\u{1F7E1}'.repeat(b) + '\u26AB'.repeat(p.n - a - b); }).join('\n')}`,
  status(p, s, G) {
    if (G && G.opt('spot') && !p.quiet) { const t = clash(p, s); if (t) return t; } if (!s.cur.includes(-1)) return 'Press Try it to see how close you are.'; const n = s.g.length; if (!n) return `Fill in ${p.n} colors${p.twice ? '' : ', all different'}. Any guess will do to start with.`;
    return `Try ${n}: ${say(judge(p.code, s.g[n - 1]), p.n)} ${many(p.max - n, 'try')} left.`;
  },
  hint(p, s) {
    const L = fits(p, s, 60000), g = best(L, ZOG.rng(p.num * 31 + s.g.length * 7919)), one = L.length === 1, act = s => { s.cur = g.slice(); s.at = 0; }; if (s.cur.every((v, i) => v === g[i])) return { text: one ? 'That\'s the only code left that fits. Press Try it!' : 'This one fits everything you know. Press Try it!', label: '' };
    return { k: 1, act, label: one ? 'Fill it in' : 'Fill one in', text: one ? 'Only one code still fits everything you know.' : `${L.length >= 6e4 ? 'Many thousands of' : L.length.toLocaleString('en-US')} codes still fit everything you know. I'll fill in one that tells you a lot.` };
  },
  view(G) {
    const { p, el, pad } = G, { n, k: K, max: tries } = p, W = n + 2.7, H = tries + .1, two = K > 6; el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"></svg>`; const svg = el.firstChild;
    pad.innerHTML = `<div class="snacks" style="--n:${two ? Math.ceil(K / 2) : K}">${range(K).map(k => `<button class="key" data-k="${k}" aria-label="${NAMES[k]}"><svg viewBox="-1.05 -1.05 2.1 2.1">${ball(0, 0, 1, k)}</svg></button>`).join('')}</div><div class="snackbar"><button class="key" data-k="del">Delete</button><button class="key" data-k="go">Try it</button></div>`;
    let seen = G.s.g.length, wait = 0, long = false; const X = i => 1.12 + i, open = s => s.cur.indexOf(-1);
    const put = (k, i = G.s.at) => G.commit(s => { s.cur[i] = k; const q = s.cur.findIndex((v, j) => v < 0 && j > i); s.at = q < 0 ? open(s) < 0 ? i : open(s) : q; }), cross = k => { G.s.out ^= 1 << k; G.live(); };
    const go = () => { if (!G.s.cur.includes(-1)) G.commit(s => { enter(p, s); s.at = 0; }); else ZOG.shake(el); }, wipe = () => G.commit(s => { let i = s.at; if (s.cur[i] < 0) for (let j = i - 1; j >= 0; j--) if (s.cur[j] >= 0) { i = j; break; } s.cur[i] = -1; s.at = i; });
    pad.onclick = e => { const b = e.target.closest('button'); if (!b || G.won) return; if (long) { long = false; return; } const { k } = b.dataset; if (k === 'go') go(); else if (k === 'del') wipe(); else put(+k); };
    pad.firstChild.onpointerdown = e => { const b = e.target.closest('button'); clearTimeout(wait); long = false; if (b) wait = setTimeout(() => { long = true; if (!G.won && el.contains(svg)) cross(+b.dataset.k); }, 420); }; pad.firstChild.onpointerup = pad.firstChild.onpointercancel = pad.firstChild.onpointerleave = () => clearTimeout(wait); pad.oncontextmenu = e => e.preventDefault();
    const dots = (g, y, fresh) => { const [a, b] = judge(p.code, g), cols = Math.ceil(n / 2), x0 = X(n) + .1, st = Math.min(.42, 1.3 / cols); return range(n).map(i => { const x = x0 + (i % cols + .5) * st, v = y + .5 + ((i / cols | 0) - .5) * .42, on = i < a + b; return `<g${fresh ? ` class="pop" style="animation-delay:${200 + i * 70}ms;animation-fill-mode:backwards"` : ''}><circle cx="${x}" cy="${v}" r="${i < a ? .165 : .13}" fill="${i < a ? '#ffd84d' : 'none'}" stroke="${on ? '#ffd84d' : '#3b7f79'}" stroke-width="${on ? i < a ? 0 : .07 : .03}"/></g>`; }).join(''); };
    return {
      w: W, h: H,
      draw() {
        const s = G.s, m = s.g.length; let o = '';
        for (let y = 0; y < tries; y++) {
          const g = s.g[y], now = y === m && !G.won; o += `<rect x=".06" y="${y + .07}" width="${W - .12}" height=".9" rx=".22" fill="${now ? '#2b807a' : '#17605c'}" ${now ? 'stroke="#ffd84d" stroke-width=".04"' : ''}/><text x=".56" y="${y + .66}" font-size=".4" font-weight="700" text-anchor="middle" fill="${now || g ? '#f3fffb' : '#7db5ad'}" font-family="Roboto,system-ui,sans-serif">${y + 1}</text>`;
          for (let i = 0; i < n; i++) { const v = g ? g[i] : now ? s.cur[i] : -1, x = X(i) + .4; if (v >= 0) o += `<g${g && y >= seen ? ` class="pop" style="animation-delay:${i * 40}ms"` : ''}>${ball(x, y + .52, .37, v)}</g>`; else o += `<circle cx="${x}" cy="${y + .52}" r="${now ? .33 : .1}" fill="${now ? '#114a47' : '#3b7f79'}"/>`; if (now && i === s.at) o += `<circle cx="${x}" cy="${y + .52}" r=".42" fill="none" stroke="#ffd84d" stroke-width=".06"/>`; }
          if (g) o += dots(g, y, y >= seen);
        }
        seen = m; svg.innerHTML = o; pad.querySelectorAll('[data-k]').forEach(b => { const { k } = b.dataset; b.disabled = G.won || k === 'go' && s.cur.includes(-1); if (k === 'go') b.classList.toggle('on', !s.cur.includes(-1) && !G.won); else if (k !== 'del') { const x = !!(s.out >> k & 1); b.classList.toggle('gone', x); b.setAttribute('aria-label', NAMES[k] + (x ? ', crossed off' : '')); } });
      },
      place(k, x, y) { if (!/^\d$/.test(k)) return null; const i = Math.floor(x - X(0)), m = G.s.g.length; return i < 0 || i >= n || Math.abs(y - m - .5) > 1 ? null : { at: [X(i), m + .12, .8, .8], round: true, go: () => put(+k, i) }; }, lifts: b => /^\d$/.test(b.dataset.k),
      tap(x, y) { const i = Math.floor(x - X(0) + .1), j = Math.floor(y); if (i < 0 || i >= n) return; if (j === G.s.g.length) { G.s.at = i; G.live(); } else if (j < G.s.g.length && j >= 0) put(G.s.g[j][i], i); },
      key(k) { if (/^[1-9]$/.test(k) && k <= K) put(k - 1); else if (k === 'Enter') go(); else if (k === 'Backspace' || k === 'Delete') wipe(); else if (k === 'ArrowLeft' || k === 'ArrowRight') { G.s.at = (G.s.at + (k === 'ArrowLeft' ? n - 1 : 1)) % n; G.live(); } else return false; return true; }
    };
  }
});
ZOG.get('crackatoo').parts = { LV, judge, fits, best, clash };
}
