/* Crosswarthog: small crosswords with real clues. Every one is made fresh from the words in meanings.js. */
{
const { rng, shuffle, range, pick } = ZOG;
const LV = {
  tiny: { n: 4, little: true, info: '4 by 4, short words' }, easy: { n: 5, info: '5 by 5' }, medium: { n: 7, info: '7 by 7' }, hard: { n: 9, info: '9 by 9' }, expert: { n: 11, info: '11 by 11, about 40 clues' }
};
/* Where the blocks go: # is a block, and / starts a new row. They look the same upside down, no word is shorter than three letters, and nearly every letter belongs to two words. Each one is also used mirrored and turned. */
const SHAPES = {
  4: '...#/..../..../#...',
  5: '##.../#..../...../....#/...## #..../#..../...../....#/....# #...#/...../...../...../#...# ...##/....#/...../#..../##... ##.../##.../...../...##/...##',
  7: '##...##/#....../.....#./...#.../.#...../......#/##...## ......#/...#.../...#.../.#...#./...#.../...#.../#...... ...#.../...#.../......./##.#.##/......./...#.../...#... #.#...#/......#/......./.#.#.#./......./#....../#...#.# .#...../...#.../...#.../#.....#/...#.../...#.../.....#. #.....#/...#.../......./.##.##./......./...#.../#.....# .##..../...#.../...#.../#.....#/...#.../...#.../....##. ....###/......./....#.#/...#.../#.#..../......./###.... ##...../.##..../.#...../...#.../.....#./....##./.....## ......#/....#.#/....#.#/...#.../#.#..../#.#..../#...... #.....#/...#.../...#.../.#...#./...#.../...#.../#.....# ...#.../#....../#....../.##.##./......#/......#/...#... ....###/......./....##./...#.../.##..../......./###.... ...###./#....../...#.../...#.../...#.../......#/.###... #....##/...#.../#....../...#.../......#/...#.../##....# .#.#.../...#.../...#.../#.....#/...#.../...#.../...#.#. ...#.../#....../......./###.###/......./......#/...#... ......#/...#.../...#.../.#.#.#./...#.../...#.../#...... #....../#.#..../#.#..../...#.../....#.#/....#.#/......# ##....#/...#.../......#/...#.../#....../...#.../#....## ....##./....##./.....#./...#.../.#...../.##..../.##.... #....../...#.../...#.../.#.#.#./...#.../...#.../......# .....##/....##./.....#./...#.../.#...../.##..../##..... ##...#./#....../......./#.###.#/......./......#/.#...##',
  9: '##.##...#/#....#.../.....#.../.....#.../.##...##./...#...../...#...../...#....#/#...##.## .....#.../....#..../.....#.../###....../#.#...#.#/......###/...#...../....#..../...#..... #...#..../#....#.../.....#.../#.#....#./....#..../.#....#.#/...#...../...#....#/....#...# .....#.#./...#...../.....#.../###....../....#..../......###/...#...../.....#.../.#.#..... .#.##..../....#..../...#...../......##./##.....##/.##....../.....#.../....#..../....##.#. ....#.#.#/#.......#/#...#..../...#...../.##...##./.....#.../....#...#/#.......#/#.#.#.... .....#.../.#......./.....#.../###.#..../#.......#/....#.###/...#...../.......#./...#..... ...#...../.......##/...#...../...#....#/#.#.#.#.#/#....#.../.....#.../##......./.....#... ......#.#/....##.../....#..../#.#....../.#.....#./......#.#/....#..../...##..../#.#...... #...#..../...#....#/...##..../.......#./.##...##./.#......./....##.../#....#.../....#...# ....#...#/...#....#/...##..../.#......#/#.#...#.#/#......#./....##.../#....#.../#...#.... ##......./......##./#.....##./#....#.../....#..../...#....#/.##.....#/.##....../.......## #....#.##/...##..../.....#.../.....#.../.##...##./...#...../...#...../....##.../##.#....# #.....#.#/.....#.../#....#.../....#..../.##...##./....#..../...#....#/...#...../#.#.....# ...###.../.....#.#./....#..../.#......./#.#...#.#/.......#./....#..../.#.#...../...###... ....#...#/...#....#/....#..../.#....##./....#..../.##....#./....#..../#....#.../#...#.... ......#.#/#....#.../.....#.../#.#....#./....#..../.#....#.#/...#...../...#....#/#.#...... ....#..../#......#./....#..../...##.#.#/....#..../#.#.##.../....#..../.#......#/....#.... ##.....#./...#.#.../...#...../...#...../#.#.#.#.#/.....#.../.....#.../...#.#.../.#.....## ....#.#.#/...#...../....#..../.##....../#...#...#/......##./....#..../.....#.../#.#.#.... .#.#...../....##.../...#...../......###/.#.....#./###....../.....#.../...##..../.....#.#. .#.....#./....##.../....#..../#...#..../.##.#.##./....#...#/....#..../...##..../.#.....#. .#.##..../.....#.../.#...#.../......#.#/#...#...#/#.#....../...#...#./...#...../....##.#. ....##.#./...#...../...#...../.#......#/#.#...#.#/#......#./.....#.../.....#.../.#.##....',
  11: '...###...#./#......#.../...#.#...../.....#...../.....##.##./#.#.....#.#/.##.##...../.....#...../.....#.#.../...#......#/.#...###... #.....#..../....#.#..../#...#....../...#....#.#/.#.......#./.#.#.#.#.#./.#.......#./#.#....#.../......#...#/....#.#..../....#.....# ...#.#.##.#/#....#...../.....#....#/#.....#..../...#....###/#...#.#...#/###....#.../....#.....#/#....#...../.....#....#/#.##.#.#... #....#...../......#..../#....#...../......##.../#.##...#.##/....#.#..../##.#...##.#/...##....../.....#....#/....#....../.....#....# ....#.#..../.###......./......#..../...#.#...#./...##....../#.#.....#.#/......##.../.#...#.#.../....#....../.......###./....#.#.... .#.##....../......#.#.#/...##....../...#...#.../#....#...../####...####/.....#....#/...#...#.../......##.../#.#.#....../......##.#. #.#.##...../.......#.../....##...../.#......##./....#....#./##.#...#.##/.#....#..../.##......#./.....##..../...#......./.....##.#.# #...#.#...#/......##.../#...#.#..../...#....##./.....#...../.#.#.#.#.#./.....#...../.##....#.../....#.#...#/...##....../#...#.#...#'
};
/* The words, by length, and for each of them which ones have a certain letter in a certain place: a bit for every word. */
let BOOK = null;
function book() {
  if (BOOK) return BOOK; BOOK = {};
  for (const [w, m] of ZOG.means.all()) { if (w.length < 3 || w.length > 8 || new RegExp('\\b' + w.slice(0, Math.max(4, w.length - 2)), 'i').test(m)) continue; const B = BOOK[w.length] = BOOK[w.length] || { w: [], at: [] }; B.w.push(w); } // a clue that says the word itself is no use
  for (const [L, B] of Object.entries(BOOK)) { const k = B.w.length + 31 >> 5; for (let q = 0; q < L; q++) B.at.push(range(26).map(() => new Uint32Array(k))); B.all = new Uint32Array(k); B.w.forEach((w, i) => { B.all[i >> 5] |= 1 << (i & 31); for (let q = 0; q < L; q++) B.at[q][w.charCodeAt(q) - 97][i >> 5] |= 1 << (i & 31); }); }
  return BOOK;
}
/** Every word there's room for, as { c: its squares, d: 0 across or 1 down, n: its number }. at(c) says whether a square is open. */
function slots(w, h, at) {
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && at(y * w + x), S = []; let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on(x, y)) continue; let first = true; for (const [d, dx, dy] of [[0, 1, 0], [1, 0, 1]]) if (!on(x - dx, y - dy) && on(x + dx, y + dy)) { if (first) { n++; first = false; } const c = []; for (let i = x, j = y; on(i, j); i += dx, j += dy) c.push(j * w + i); S.push({ c, d, n }); } }
  return S.sort((a, b) => a.d - b.d || a.n - b.n);
}
const known = new WeakMap(), words = p => { let q = known.get(p); if (!q) { const S = slots(p.w, p.h, c => p.a[c] !== '#'), of = [{}, {}]; S.forEach((s, i) => s.c.forEach(c => { of[s.d][c] = i; })); known.set(p, q = { S, of }); } return q; };
const bitsOf = x => { x -= x >>> 1 & 0x55555555; x = (x & 0x33333333) + (x >>> 2 & 0x33333333); return Math.imul(x + (x >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
/** Fills a shape with words that all fit together, always taking the place with the fewest words left. Gives up after a while. */
function* fill(r, S, max) {
  const B = book(), cross = {}, cand = S.map(s => B[s.c.length].all), done = S.map(() => false), used = new Set(), out = []; let nodes = 0; S.forEach((s, i) => s.c.forEach((c, k) => { (cross[c] = cross[c] || []).push([i, k]); }));
  function* go(left) {
    if (!left) return true; if (++nodes > max) return false; if (nodes % 40 === 0) yield; let b = -1, least = 1e9; for (let i = 0; i < S.length; i++) if (!done[i]) { let n = 0; for (const v of cand[i]) n += bitsOf(v); if (n < least) { least = n; b = i; } } if (!least) return false;
    const { c } = S[b], { w: W } = B[c.length], list = []; cand[b].forEach((v, k) => { for (; v; v &= v - 1) { const i = k * 32 + 31 - Math.clz32(v & -v); if (!used.has(W[i])) list.push(i); } }); shuffle(r, list); done[b] = true;
    for (const i of list.slice(0, 40)) {
      const w = W[i], was = []; let ok = true;
      for (let k = 0; k < c.length && ok; k++) for (const [j, q] of cross[c[k]]) if (!done[j]) { const old = cand[j], m = B[S[j].c.length].at[q][w.charCodeAt(k) - 97], now = new Uint32Array(old.length); let any = 0; for (let e = 0; e < now.length; e++) any |= now[e] = old[e] & m[e]; was.push([j, old]); cand[j] = now; if (!any) { ok = false; break; } }
      if (ok) { used.add(w); out[b] = w; if (yield* go(left - 1)) return true; used.delete(w); } for (const [j, old] of was.reverse()) cand[j] = old; if (nodes > max) break;
    }
    done[b] = false; return false;
  }
  return (yield* go(S.length)) ? out : null;
}
/** Turns a shape around: mirrored, with rows and columns swapped, or both. */
const flip = (P, k) => { let R = P.split('/').map(q => [...q]); if (k & 1) R = R.map(q => q.slice().reverse()); if (k & 2) R = R[0].map((_, i) => R.map(q => q[i])); return R; };
async function dense(r, n, breathe) {
  const R = flip(pick(r, SHAPES[n].split(' ')), Math.floor(r() * 4)), S = slots(n, n, c => R[c / n | 0][c % n] !== '#'), T = fill(r, S, n > 9 ? 5000 : 2500); let q;
  while (!(q = T.next()).done) await breathe(); if (!q.value) return null; const a = R.flat().map(v => v === '#' ? '#' : ''); S.forEach((s, i) => s.c.forEach((c, k) => { a[c] = q.value[i][k]; })); return { w: n, h: n, a: a.join('') };
}
/** Puts words of your own together the loose way, each across another one. L = the words, in the order to try them. */
function loose(L, most) {
  const M = 40, WIDE = Math.max(11, ...L.map(w => w.length)), at = new Map(), put = []; const free = (w, x, y, d) => {
    let hit = 0; const dx = 1 - d, dy = d, get = (a, b) => at.get(b * M + a); if (get(x - dx, y - dy) || get(x + dx * w.length, y + dy * w.length)) return 0;
    for (let i = 0; i < w.length; i++) { const a = x + dx * i, b = y + dy * i, v = get(a, b); if (a < 0 || b < 0 || a >= M || b >= M) return 0; if (v) { if (v !== w[i]) return 0; hit++; } else if (get(a + dy, b + dx) || get(a - dy, b - dx)) return 0; } return hit;
  }, set = (w, x, y, d) => { [...w].forEach((c, i) => at.set((y + d * i) * M + x + (1 - d) * i, c)); put.push([w, x, y, d]); }, span = more => { const X = [], Y = []; for (const [w, x, y, d] of [...put, ...more]) { X.push(x, x + (d ? 0 : w.length - 1)); Y.push(y, y + (d ? w.length - 1 : 0)); } return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
  for (let left = L.slice(), on = true; on;) { on = false; for (const w of left) { if (!put.length) set(w, 12, 20, 0); else { let best = null; for (const [v, x, y, d] of put) for (let i = 0; i < v.length; i++) for (let k = 0; k < w.length; k++) if (v[i] === w[k]) { const a = d ? x - k : x + i, b = d ? y + i : y - k, e = 1 - d, hit = free(w, a, b, e); if (!hit) continue; const [l, t, r, u] = span([[w, a, b, e]]), W = r - l + 1, H = u - t + 1; if (W > WIDE || H > Math.min(WIDE, 13)) continue; const worth = hit * 14 - W * H - Math.abs(W - H) * 3; if (!best || worth > best[0]) best = [worth, a, b, e]; } if (!best) continue; set(w, ...best.slice(1)); } left = left.filter(q => q !== w); on = true; if (put.length >= most) on = false; break; } }
  const [l, t, r, u] = span([]), w = r - l + 1, h = u - t + 1; return { put: put.map(q => q[0]), w, h, a: range(w * h).map(c => at.get((t + (c / w | 0)) * M + l + c % w) || '#').join('') };
}
const clueOf = (p, w) => p.c && p.c[w] || ZOG.means(w) || `These letters, mixed up: ${shuffle(rng(w.length * 97 + w.charCodeAt(0)), [...w]).join(' ').toUpperCase()}`, textOf = (p, i) => words(p).S[i].c.map(c => p.a[c]).join(''), cap = t => t[0].toUpperCase() + t.slice(1);
const full = (p, s) => s.v.every((v, c) => v || p.a[c] === '#'), nameOf = (p, i) => { const q = words(p).S[i]; return `${q.n} ${q.d ? 'down' : 'across'}`; }, right = (p, s, i) => words(p).S[i].c.every(c => s.v[c] === p.a[c]);
const ROWS = ['qwertyuiop', 'asdfghjkl', '\u2039zxcvbnm\u232b\u203a'], F = 'font-family="Roboto,system-ui,sans-serif" text-anchor="middle"', KEYNAME = { '\u2039': 'Previous clue', '\u203a': 'Next clue', '\u232b': 'Delete' };
const HOG = `<path d="M31 25Q20 6 33 5 43 9 45 21zM89 25Q100 6 87 5 77 9 75 21z" fill="#7a5238"/><path d="M34 21Q30 10 35 10 41 13 42 21zM86 21Q90 10 85 10 79 13 78 21z" fill="#d79a86"/><path d="M60 11C80 11 91 25 90 41 89 55 82 60 79 69 76 80 69 85 60 85S44 80 41 69C38 60 31 55 30 41 29 25 40 11 60 11z" fill="#96694a"/><path d="M60 6Q50 9 47 22 54 15 60 24 66 15 73 22 70 9 60 6z" fill="#4a3021"/><path d="M60 56C73 56 78 63 77 71 76 80 69 85 60 85S44 80 43 71C42 63 47 56 60 56z" fill="#c08f6c"/><ellipse cx="53" cy="69" rx="3.300" ry="4.600" fill="#4a3021"/><ellipse cx="67" cy="69" rx="3.300" ry="4.600" fill="#4a3021"/><path d="M42 71Q29 74 30 57 34 66 44 63zM78 71Q91 74 90 57 86 66 76 63z" fill="#fff8e6" stroke="#cdb48a" stroke-width="1"/><circle cx="46" cy="42" r="6.500" fill="#fff"/><circle cx="74" cy="42" r="6.500" fill="#fff"/><circle cx="47.500" cy="43" r="3" fill="#23150c"/><circle cx="72.500" cy="43" r="3" fill="#23150c"/><path d="M36 31L55 40 54 35 38 27zM84 31L65 40 66 35 82 27z" fill="#4a3021"/><path d="M53 79Q60 75 67 79" fill="none" stroke="#4a3021" stroke-width="2" stroke-linecap="round"/>`;

ZOG.add({
  id: 'crosswarthog', name: 'Crosswarthog', kind: 'Small crosswords', unit: 'crossword', noBack: true,
  goal: 'A warthog in a bad mood, and a crossword to cheer it up. Read the clues, type the words, and let the ones that cross help you.',
  theme: { bg: '#f3e3c3', rise: '#e3cb9c', line: '#a98552', text: '#38261a', dim: '#6b5238', hot: '#a43c12', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#efd19a"/><g fill="#fffdf6" stroke="#38261a" stroke-width="1.500"><path d="M3 5H25V27H3zM3 27H25V49H3zM3 49H25V71H3zM95 19H117V41H95zM95 41H117V63H95zM95 63H117V85H95z"/></g><g ${F} font-weight="800" font-size="15" fill="#38261a"><text x="14" y="22">H</text><text x="14" y="44">O</text><text x="14" y="66">G</text><text x="106" y="36">G</text><text x="106" y="58">R</text><text x="106" y="80">R</text></g>${HOG}`.replace(/\.(\d)00"/g, '.$1"'),
  rules: ['Read the clue under the board and type the word it means. The marked squares are where it goes.', 'Tap a square to write there. Tap it again to switch between across and down.', 'The arrows next to the letters go to the clue before or after this one.', 'Stuck? Do the words that cross it first. They fill in some of its letters.', 'When every square is filled in and right, you\'re done. If something\'s wrong, the warthog tells you, but not where. Turn on <b>Color a word when it\'s right</b> if you\'d like to know sooner.', 'A hint fixes a wrong letter, or shows the one in the marked square.', 'With <b>your own word list</b>, the crossword is made from words you typed in, and what you wrote after the colon is the clue. You can print it too.'],
  keys: 'Just type. The arrow keys move around, space switches between across and down, and Enter goes to the next clue.',
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.info, little: v.little }]).concat([['daily', ZOG.daily('Crossword of the day')], ['own', { name: 'Your word list', own: true, info: () => { const L = ZOG.list(); return L ? `${L.n ? L.n + ', ' : ''}${ZOG.many(L.w.length, 'word')}` : 'A crossword from this week\'s words'; } }]])),
  options: [{ key: 'sure', label: 'Color a word when it\'s right', def: false }, { key: 'time', label: 'Show the timer', def: true }], own: lv => lv === 'own' ? ZOG.listKey() : '',
  async make(r, level, breathe, num) {
    if (level !== 'own') return dense(r, LV[level === 'daily' ? ZOG.dayLevel(num) : level].n, breathe);
    const L = ZOG.list(), W = L ? L.w : []; if (!W.length) return null; const n = Math.min(W.length, 14), all = shuffle(rng(W.length * 7919 + Math.floor((num - 1) * n / W.length) * 31337), W.slice()), mine = range(n).map(i => all[((num - 1) * n + i) % W.length]); let best = null; // goes through the whole list before a word comes back
    for (let i = 0; i < 60; i++) { const q = loose(shuffle(r, mine.map(q => q[0])).sort((a, b) => i % 2 ? 0 : b.length - a.length), n), v = q.put.length * 100 - q.w * q.h; if (!best || v > best.v) best = { ...q, v }; if (i % 8 === 7) await breathe(); }
    const c = {}; for (const [w, m] of mine) if (m && best.put.includes(w)) c[w] = m; return { w: best.w, h: best.h, a: best.a, c };
  },
  start: p => ({ v: [...p.a].map(() => ''), shown: [] }),
  won: (p, s) => s.v.every((v, c) => p.a[c] === '#' || v === p.a[c]),
  status(p, s, G) {
    if (!G || G.word === undefined) return ''; const i = G.word, w = words(p).S[i], t = `${cap(nameOf(p, i))}, ${w.c.length} letters: ${clueOf(p, textOf(p, i))}`; return full(p, s) ? `${s.v.filter((v, c) => p.a[c] !== '#' && v !== p.a[c]).length === 1 ? 'One letter isn\'t' : 'Some letters aren\'t'} right yet. ${t}` : t;
  },
  hint(p, s, G) {
    const bad = s.v.findIndex((v, c) => v && v !== p.a[c]), { of } = words(p), at = c => { const a = of[0][c], b = of[1][c]; return nameOf(p, a === undefined ? b : a); };
    if (bad >= 0) return { k: bad, text: `The ${s.v[bad].toUpperCase()} in ${at(bad)} is wrong.`, label: 'Fix it', act: s => { s.v[bad] = p.a[bad]; s.shown.push(bad); } };
    let c = G && G.cell; if (c === undefined || s.v[c]) c = s.v.findIndex((v, c) => !v && p.a[c] !== '#'); return { k: c, text: `Here's one letter of ${at(c)}: ${p.a[c].toUpperCase()}.`, label: 'Write it in', act: s => { s.v[c] = p.a[c]; s.shown.push(c); } };
  },
  extra: () => 'Even the warthog is smiling.',
  print(p, G) {
    const { S } = words(p), list = d => `<div><b>${d ? 'Down' : 'Across'}</b>${S.map((q, i) => q.d === d ? `<p>${q.n}. ${clueOf(p, textOf(p, i))}</p>` : '').join('')}</div>`, T = 'font-family="Roboto,Arial,sans-serif"', first = {}; S.forEach(q => { first[q.c[0]] = q.n; });
    return ZOG.sheet(G, { ask: 'Fill in the words.', how: 'Every clue has a number. Its word starts in the square with that number and runs across or down.', box: [0, 0, p.w, p.h], tall: S.length > 28 ? 310 : 400, more: `<div class="clues${S.length > 20 ? ' many' : ''}">${list(0)}${list(1)}</div>`, draw: key => [...p.a].map((l, c) => { const x = c % p.w, y = c / p.w | 0; return l === '#' ? G.lv === 'own' ? '' : `<rect x="${x}" y="${y}" width="1" height="1"/>` : `<rect x="${x}" y="${y}" width="1" height="1" fill="#fff" stroke="#000" stroke-width=".03"/>${first[c] ? `<text x="${x + .07}" y="${y + .29}" font-size=".26" ${T}>${first[c]}</text>` : ''}${key ? `<text x="${x + .5}" y="${y + .82}" font-size=".6" text-anchor="middle" ${T}>${l.toUpperCase()}</text>` : ''}`; }).join('') });
  },
  view(G) {
    const { p, el, pad } = G, { S, of } = words(p), { w: W, h: H } = p, num = {}; S.forEach(q => { num[q.c[0]] = q.n; }); let cell = S[0].c.find(c => !G.s.v[c]) ?? S[0].c[0], d = S[0].d;
    { const i = S.findIndex(q => q.c.some(c => !G.s.v[c])); if (i > 0) { d = S[i].d; cell = S[i].c.find(c => !G.s.v[c]); } } // on where you left off
    el.innerHTML = `<svg viewBox="-.06 -.06 ${W + .12} ${H + .12}"></svg>`; const svg = el.firstChild;
    pad.innerHTML = ROWS.map(r => `<div class="keys">${[...r].map(c => `<button class="key" data-k="${c}" ${KEYNAME[c] ? `aria-label="${KEYNAME[c]}"` : ''}>${c.toUpperCase()}</button>`).join('')}</div>`).join('') + `<div class="cluelist">${[0, 1].map(d => `<div><b>${d ? 'Down' : 'Across'}</b>${S.map((q, i) => q.d === d ? `<button data-i="${i}"><b>${q.n}</b><span></span></button>` : '').join('')}</div>`).join('')}</div>`;
    pad.querySelectorAll('[data-i]').forEach(b => { b.lastChild.textContent = clueOf(p, textOf(p, +b.dataset.i)); });
    const at = () => of[d][cell] ?? of[1 - d][cell], line = () => S[at()].c, go = (c, e = d) => { cell = c; d = of[e][c] === undefined ? 1 - e : e; G.hint = null; G.live(); };
    /** To the next clue, or the one before, that still has open squares. */
    const next = (k, open = !full(p, G.s)) => { const n = S.length; let i = at(); do i = (i + k + n) % n; while (open && i !== at() && S[i].c.every(c => G.s.v[c])); go(S[i].c.find(c => !G.s.v[c]) ?? S[i].c[0], S[i].d); };
    const write = k => { const L = line(), i = L.indexOf(cell), c = cell; const empty = L.slice(i + 1).find(q => !G.s.v[q]) ?? L.find(q => !G.s.v[q] && q !== c), had = G.s.v[c]; if (empty !== undefined) cell = empty; else if (had && L[i + 1] !== undefined) cell = L[i + 1]; G.commit(s => { s.v[c] = k; }); if (!G.won && empty === undefined && !had && !full(p, G.s)) next(1); };
    const wipe = () => { const L = line(), i = L.indexOf(cell); if (!G.s.v[cell] && i) cell = L[i - 1]; const c = cell; if (G.s.v[c]) G.commit(s => { s.v[c] = ''; }); else G.live(); };
    const press = k => { if (G.won) return; if (k === '\u2039') next(-1); else if (k === '\u203a') next(1); else if (k === '\u232b') wipe(); else write(k); };
    pad.onclick = e => { const b = e.target.closest('button'); if (!b || G.won) return; if (b.dataset.i) { const q = S[+b.dataset.i]; go(q.c.find(c => !G.s.v[c]) ?? q.c[0], q.d); } else press(b.dataset.k); };
    return {
      w: W + .12, h: H + .12,
      draw() {
        G.cell = cell; G.word = at(); const s = G.s, on = new Set(G.won ? [] : line()), h = G.hint, sure = new Set(G.opt('sure') && !G.won ? S.flatMap((q, i) => right(p, s, i) ? q.c : []) : []); let o = '';
        [...p.a].forEach((l, c) => { const x = c % W, y = c / W | 0, v = s.v[c]; if (l === '#') { if (!p.c) o += `<rect x="${x + .03}" y="${y + .03}" width=".94" height=".94" rx=".1" fill="#5b3f2b"/>`; return; }
          o += `<rect x="${x + .02}" y="${y + .02}" width=".96" height=".96" rx=".1" fill="${G.won ? '#dff2c4' : h && h.k === c ? '#ffd257' : c === cell ? '#ffb45c' : sure.has(c) ? '#cdeab0' : on.has(c) ? '#ffe9b0' : '#fffdf6'}" stroke="#8a6a45" stroke-width=".035"/>${num[c] ? `<text x="${x + .1}" y="${y + .33}" font-size=".27" font-weight="600" fill="#6b5238" font-family="Roboto,system-ui,sans-serif">${num[c]}</text>` : ''}${v ? `<text x="${x + .53}" y="${y + .84}" font-size=".64" font-weight="700" ${F} fill="${s.shown.includes(c) ? '#a43c12' : '#2b1c12'}">${v.toUpperCase()}</text>` : ''}`; });
        svg.innerHTML = o; pad.querySelectorAll('.key').forEach(b => { b.disabled = G.won; }); pad.querySelectorAll('[data-i]').forEach(b => { const i = +b.dataset.i, now = i === at() && !G.won; b.className = now ? 'on' : S[i].c.every(c => s.v[c]) ? 'done' : ''; if (now && b.offsetParent) { const box = pad.lastChild, y = b.offsetTop - box.offsetTop; if (y < box.scrollTop || y + b.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = y - 30; } });
      },
      tap(x, y) { const i = Math.floor(x - .06), j = Math.floor(y - .06), c = j * W + i; if (i < 0 || j < 0 || i >= W || j >= H || p.a[c] === '#') return; if (c === cell) go(c, 1 - d); else go(c); },
      key(k) {
        if (/^[a-z]$/i.test(k)) press(k.toLowerCase()); else if (k === 'Enter') next(1, false); else if (k === 'Backspace' || k === 'Delete') wipe(); else if (k === ' ') go(cell, 1 - d);
        else if (/^Arrow/.test(k)) { const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], e = dy ? 1 : 0; let x = cell % W, y = cell / W | 0; do { x += dx; y += dy; } while (x >= 0 && y >= 0 && x < W && y < H && p.a[y * W + x] === '#'); if (x < 0 || y < 0 || x >= W || y >= H) go(cell, e); else go(y * W + x, e); } else return false; return true;
      }
    };
  }
});
ZOG.get('crosswarthog').parts = { words, SHAPES, book, clueOf, textOf };
}
