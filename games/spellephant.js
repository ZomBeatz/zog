/* Spellephant: build words on a board with letter tiles, against six elephants or a friend. And puzzles: here's a board and seven tiles, how good a word can you find? */
{
const { range, int, rng, pick, shuffle, many, caption } = ZOG, now = () => performance.now(), up = w => w.toUpperCase(), low = w => w.toLowerCase();
/* ---------- Tiles and board. A tile is one character: a small letter, * for the wild one, and a capital once a wild one stands for that letter. q is always Qu. ---------- */
const WORTH = { a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 3, i: 1, j: 8, k: 5, l: 1, m: 3, n: 1, o: 1, p: 3, q: 8, r: 1, s: 1, t: 1, u: 2, v: 4, w: 4, x: 7, y: 4, z: 8 }, worth = c => WORTH[c] || 0;
const BAG = 'eeeeeeeaaaaaiiiioooouuttttrrrrnnnnssssllldddggmmhhppccbfwyvkjxzq**', SMALL = 'eeeeeaaaaiiioootttrrrnnnsssllddumghpcbfwyk**', ALL7 = 30;
/* What's under the squares, a quarter of the board at a time: 1 letter x2, 2 letter x3, 3 word x2, 4 word x3, 5 the middle, which also doubles the word. */
const QUARTER = { 11: ['200401', '030010', '001003', '400200', '010010', '103005'], 9: ['40010', '02003', '00100', '10020', '03005'] }, SPOTS = {};
const spotsOf = n => SPOTS[n] = SPOTS[n] || range(n * n).map(i => { const h = n >> 1, r = Math.floor(i / n), c = i % n; return +QUARTER[n][r > h ? n - 1 - r : r][c > h ? n - 1 - c : c]; }), LET = [1, 2, 3, 1, 1, 1], WRD = [1, 1, 1, 2, 3, 2];
const read = t => low(t).replace(/q/g, 'qu'), book = () => ZOG.words.book();

/* ---------- The words the elephants know, as a tree of letters: kid[x] is the first letter that can follow x, sib[x] the next choice instead of x. ---------- */
const TREE = {}, cut = (s, n) => s.match(RegExp(`.{${n}}`, 'g')) || [];
function tree(kind) { // 0 short everyday words, 1 everyday words, 2 and less common ones, 3 the whole book
  if (TREE[kind]) return TREE[kind]; const W = ZOG.words, C = W.common; let L = [...W.TWO, ...cut(C[3], 3), ...cut(C[4], 4)]; if (kind) L = L.concat(cut(C[5], 5), cut(C[6], 6), cut(C[7], 7)); if (kind > 1) L = L.concat(cut(W.three, 3), ...[4, 5, 6].map(n => cut(W.answers[n], n)), cut(W.seven, 7)); if (kind > 2) L = [...book()].filter(w => !SHORT.has(w));
  L = [...new Set(L)].filter(w => book().has(w) && !/q(?!u)/.test(w)).map(w => w.replace(/qu/g, 'q')).sort(); const ch = [0], kid = [0], sib = [0], end = [0], path = [0]; let was = '';
  for (const w of L) { let k = 0; while (k < was.length && k < w.length && was[k] === w[k]) k++; let old = path[k + 1]; path.length = k + 1; for (; k < w.length; k++) { const x = ch.length; ch.push(w.charCodeAt(k) - 97); kid.push(0); sib.push(0); end.push(0); if (old) sib[old] = x; else kid[path[k]] = x; old = 0; path.push(x); } end[path[w.length]] = 1; was = w; }
  return TREE[kind] = { ch: Uint8Array.from(ch), kid: Int32Array.from(kid), sib: Int32Array.from(sib), end: Uint8Array.from(end) };
}
/* ---------- Scoring. put = [[square, tile], ...] ---------- */
/** All the words that putting these tiles down makes, each with its points, or what's wrong with it. */
function look(b, n, put) {
  const at = new Map(put), get = i => at.get(i) || (b[i] === '.' ? '' : b[i]), S = spotsOf(n), R = i => Math.floor(i / n), first = !/[a-z]/i.test(b), I = put.map(q => q[0]).sort((x, y) => x - y); if (!I.length) return { no: 'none' };
  const row = I.every(i => R(i) === R(I[0])), col = I.every(i => i % n === I[0] % n); if (!row && !col) return { no: 'line' }; if (first && !I.includes(n * n >> 1)) return { no: 'middle' };
  const line = (i, d) => { const e = d ? n : 1, ok = q => d ? q >= 0 && q < n * n : q >= 0 && R(q) === R(i); let a = i; while (ok(a - e) && get(a - e)) a -= e; const L = []; for (let q = a; ok(q) && get(q); q += e) L.push(q); return L; };
  const d = put.length > 1 ? row ? 0 : 1 : line(I[0], 0).length > 1 ? 0 : 1, main = line(I[0], d); if (!I.every(i => main.includes(i))) return { no: 'gap' };
  const W = [main, ...I.map(i => line(i, 1 - d))].filter(L => L.length > 1); if (!W.length) return { no: first ? 'one' : 'touch' }; if (!first && !W.some(L => L.some(i => !at.has(i)))) return { no: 'touch' };
  const out = W.map(L => { let v = 0, m = 1; for (const i of L) { const c = get(i), k = at.has(i) ? S[i] : 0; v += worth(c) * LET[k]; m *= WRD[k]; } return { w: read(L.map(get).join('')), v: v * m, at: L }; }), bad = out.filter(q => !book().has(q.w)).map(q => q.w), all = put.length > 6 ? ALL7 : 0;
  return { words: out, v: out.reduce((a, q) => a + q.v, 0) + all, all, ...(bad.length ? { no: 'word', bad } : {}) };
}
/* ---------- Every move there is with these tiles, from the words an elephant knows. ---------- */
function* finds(b, n, rack, T, most = 8) {
  const S = spotsOf(n), have = Array(26).fill(0), out = [], first = !/[a-z]/i.test(b); let wild = 0, t0 = now(); for (const c of rack) if (c === '*') wild++; else have[c.charCodeAt(0) - 97]++; const total = rack.length;
  for (let d = 0; d < 2; d++) {
    const at = (r, c) => d ? c * n + r : r * n + c, get = (r, c) => r < 0 || c < 0 || r >= n || c >= n ? '.' : b[at(r, c)];
    for (let r = 0; r < n; r++) {
      /* What fits here going the other way, and what it adds. */
      const fit = [], add = [], near = []; for (let c = 0; c < n; c++) { fit[c] = -1; add[c] = 0; near[c] = false; if (get(r, c) !== '.') continue; let a = r, z = r; while (get(a - 1, c) !== '.') a--; while (get(z + 1, c) !== '.') z++; near[c] = first ? at(r, c) === n * n >> 1 : a < r || z > r || get(r, c - 1) !== '.' || get(r, c + 1) !== '.'; if (a === z) continue; let x = '', y = ''; for (let q = a; q < r; q++) x += b[at(q, c)]; for (let q = r + 1; q <= z; q++) y += b[at(q, c)]; let m = 0; for (let l = 0; l < 26; l++) if (book().has(read(x + String.fromCharCode(97 + l) + y))) m |= 1 << l; fit[c] = m; for (const q of x + y) add[c] += worth(q); }
      if (!near.some(Boolean)) continue;
      /* go along the row from square c, being at x in the tree */
      const put = []; let done = -1;
      const save = () => { const P = put.map(q => q.slice()), q = { put: P, d, v: 0 }; let v = 0, m = 1, more = 0; const cs = new Map(P), c0 = P[0][0]; let a = c0; const pos = i => d ? Math.floor(i / n) : i % n; let c = pos(a); while (get(r, c - 1) !== '.') c--; let w = ''; for (; c < n; c++) { const i = at(r, c), t = cs.get(i) || (b[i] === '.' ? '' : b[i]); if (!t) break; w += t; const k = cs.has(i) ? S[i] : 0; v += worth(t) * LET[k]; m *= WRD[k]; if (cs.has(i) && fit[c] !== -1) more += (add[c] + worth(t) * LET[k]) * WRD[k]; } q.w = read(w); q.v = v * m + more + (P.length > 6 ? ALL7 : 0); out.push(q); };
      const run = (c, x, hot, len) => { // hot = it covers a square next to something
        if (c < n && b[at(r, c)] !== '.') { const l = low(b[at(r, c)]).charCodeAt(0) - 97; for (let y = T.kid[x]; y; y = T.sib[y]) if (T.ch[y] === l) { if (T.end[y] && put.length && hot && (c + 1 >= n || get(r, c + 1) === '.')) save(); run(c + 1, y, hot, len + 1); return; } return; }
        if (c >= n || put.length >= total || put.length >= 7 || len >= most) return; const i = at(r, c), ok = hot || near[c], f = fit[c];
        for (let y = T.kid[x]; y; y = T.sib[y]) { const l = T.ch[y]; if (!(f >> l & 1)) continue; const use = have[l] ? 1 : wild ? 2 : 0; if (!use) continue; if (use === 1) have[l]--; else wild--; put.push([i, String.fromCharCode((use === 1 ? 97 : 65) + l)]); if (T.end[y] && ok && (c + 1 >= n || get(r, c + 1) === '.')) save(); if (ok || near.indexOf(true, c + 1) >= 0) run(c + 1, y, ok, len + 1); put.pop(); if (use === 1) have[l]++; else wild++; }
      };
      for (let c = 0; c < n; c++) { if (get(r, c - 1) !== '.') continue; run(c, 0, false, 0); if (now() - t0 > 8) { yield; t0 = now(); } }
    }
  } return out;
}
const run = T => { for (;;) { const q = T.next(); if (q.done) return q.value; } };
/** How good it is to keep these tiles for the next turn. */
const LEFT = { '*': 14, s: 5, e: 2, r: 1.5, t: 1, n: 1, l: .5, a: .5, i: 0, d: .5, o: -.5, u: -2.5, h: 0, c: 0, m: 0, p: 0, g: -1, b: -1, f: -1.5, w: -2, y: -.5, k: -1.5, v: -4, x: 1, j: -3, z: 0, q: -3 };
const keep = L => { let v = 0, a = 0; const n = {}; for (const c of L) { v += LEFT[c] - (n[c] ? 2.5 * n[c] : 0); n[c] = (n[c] || 0) + 1; if ('aeiou'.includes(c)) a++; } return v - (L.length > 2 ? Math.abs(a - L.length * .42) * 1.4 : 0); };
const minus = (rack, put) => { let q = rack; for (const [, c] of put) q = q.replace(c < 'a' ? '*' : c, ''); return q; };

/* ---------- The game. ---------- */
const NAME = ['', 'Peanut', 'Trudy', 'Rumba', 'Mabel', 'Tusker', 'Grandma'];
/* Abbreviations count if you play them, but an elephant never does. */
const SHORT = new Set('abbr abbrev acct advt agcy anon approx assn assoc asst attn atty auth avdp bdrm bibl biog biol bldg blvd capt chem coll colloq comm cont contd corp corr csc dept diag dict diff disc dist dkl eccl econ educ elem elev encl equiv excl fig freq ftps gal geog geol geom govt hdqrs hhd hist hosp illus illust incl inst instr interj intr jour lang mfrs mtge natl neut obs orig photog phys pkwy poss prelim prob prof prog pron prov pseud ques quot rcpt recd refl reps retd secy shpt shtg spec specif ster subj suppl supt surg tbsp theol tnpk transl treas univ vols wkly xref xrefs xxxv zool'.split(' '));
/* tree = which words, part = from which part of its moves it picks, best last. */
const MIND = [null, { tree: 0, part: [.05, .4], most: 4 }, { tree: 0, part: [.35, .7] }, { tree: 1, part: [.62, .88] }, { tree: 1, part: [.76, .95] }, { tree: 1, keep: 1 }, { tree: 3, keep: 1, wary: 1 }];
/** What an elephant does with its turn: { put } or { swap: tiles } or { swap: '' } to pass. */
function* think(b, n, rack, bag, wit, r) {
  const M = MIND[wit], L = yield* finds(b, n, rack, tree(M.tree), M.most); const bad = [...rack].filter(c => LEFT[c] < 0 || rack.split(c).length > 3).join(''); if (!L.length) return { swap: bag.length > 6 ? bad || rack.slice(0, 4) : '' };
  if (!M.keep) { L.sort((x, y) => x.v - y.v); const [a, z] = M.part, k = Math.min(L.length - 1, Math.floor((a + (z - a) * r()) * L.length)); return L[k]; }
  let best = null, top = -1e9; const S = spotsOf(n), first = !/[a-z]/i.test(b); for (const q of L) { const left = minus(rack, q.put); let v = q.v + (bag.length > 6 ? keep(left) : left ? -[...left].reduce((s, c) => s + worth(c), 0) * .8 : 12); if (M.wary && !first) for (const [i] of q.put) for (const [j, ok] of [[i - 1, i % n], [i + 1, (i + 1) % n], [i - n, 1], [i + n, 1]]) if (ok && b[j] === '.' && S[j] > 2 && !q.put.some(p => p[0] === j)) v -= S[j] === 4 ? 5 : 2; if (v > top) { top = v; best = q; } }
  if (best.v < 9 && bag.length > 6 && bad.length > 2 && top < keep(rack) + 2) return { swap: bad }; return best;
}
/** One turn. m = { put } or { swap }. */
function turn(s, m, n) {
  const t = s.t, was = s.r[t]; if (m.put) { const q = look(s.b, n, m.put), b = [...s.b]; for (const [i, c] of m.put) b[i] = c; s.b = b.join(''); s.sc[t] += q.v; const left = minus(was, m.put), k = Math.min(s.g.length, 7 - left.length); s.r[t] = left + s.g.slice(s.g.length - k); s.g = s.g.slice(0, s.g.length - k); s.z = 0; s.last = { t, w: q.words.map(q => q.w), v: q.v, at: m.put.map(q => q[0]), ...(q.all ? { all: 1 } : {}) }; }
  else { const k = m.swap.length; if (k) { let q = was; for (const c of m.swap) q = q.replace(c, ''); s.r[t] = q + s.g.slice(s.g.length - k); const r = rng(s.n * 7919 + s.g.length * 31 + 5), g = [...s.g.slice(0, s.g.length - k), ...m.swap]; s.g = shuffle(r, g).join(''); } s.z++; s.last = { t, swap: k }; }
  s.n++; s.t = 1 - t; if (!s.r[t] || s.z > 3) { s.end = 1; s.cut = s.r.map(r => [...r].reduce((a, c) => a + worth(c), 0)); s.sc[0] -= s.cut[0]; s.sc[1] -= s.cut[1]; const out = s.r.findIndex(r => !r); if (out >= 0) s.sc[out] += s.cut[1 - out]; for (const i of [0, 1]) s.sc[i] = Math.max(0, s.sc[i]); }
}

const LV = {
  tiny: { wit: 1, n: 9, name: 'Starter', little: true, info: 'A small board, and little Peanut only knows short words' }, easy: { wit: 2, info: 'Trudy knows short words' }, medium: { wit: 3, info: 'Rumba knows everyday words' }, hard: { wit: 4, info: 'Mabel picks good spots for her words' }, expert: { wit: 5, info: 'Tusker finds the best everyday word there is, every time' }, master: { wit: 6, info: 'Grandma knows the whole book' },
  duo: { wit: 0, name: 'Two players', info: 'On one phone, handing it over each turn' },
  b1: { goal: .45, more: 14, name: 'Easy puzzle', info: 'One board, seven tiles. Find a good word', head: 'Best word puzzles' }, b2: { goal: .66, more: 6, name: 'Medium puzzle', info: 'It takes a better word' }, b3: { goal: .86, more: 2, name: 'Hard puzzle', info: 'Only a few words are good enough' }
};
const name = (p, t) => p.wit ? t === p.you ? 'You' : NAME[p.wit] : p.goal ? 'You' : `Player ${t + 1}`, best = (p, s) => { const t = p.wit ? p.you : 0, q = s.top && s.top[t]; return q ? ` Your best word was ${up(q[0])}, for ${q[1]}.` : ''; };
const start = p => p.goal ? { b: p.b, r: [p.r], g: '', sc: [0], t: 0, n: 0 } : { b: '.'.repeat(p.n * p.n), r: [p.g.slice(-7), p.g.slice(-14, -7)], g: p.g.slice(0, -14), sc: [0, 0], t: 0, z: 0, n: 0, top: [null, null] };
const play = (p, s, m) => { if (p.goal) { const q = look(s.b, p.n, m.put), b = [...s.b]; for (const [i, c] of m.put) b[i] = c; s.b = b.join(''); s.r[0] = minus(s.r[0], m.put); s.sc[0] = q.v; s.last = { t: 0, w: q.words.map(q => q.w), v: q.v, at: m.put.map(q => q[0]) }; s.n++; s.end = 1; return; } const t = s.t; turn(s, m, p.n); if (m.put && (!s.top[t] || s.last.v > s.top[t][1])) s.top[t] = [s.last.w[0], s.last.v]; };
const lead = (p, s) => p.wit ? s.sc[p.you] - s.sc[1 - p.you] : s.sc[0] - s.sc[1], fair = r => { const v = [...r].filter(c => 'aeiou'.includes(c)).length; return v > 1 && v < 6; };
const WHY = { line: 'The tiles have to be in one line.', gap: 'There\'s a gap in the word.', touch: 'It has to touch a word that\'s already there.', middle: 'The first word goes across the star in the middle.', one: 'A word has two letters or more.' };
const mean = w => { const m = ZOG.means && ZOG.means(w); return m ? ` ${up(w)}: ${m.replace(/\.$/, '')}.` : ''; };

/* ---------- How it looks. ---------- */
const HERD = ['', '#b9c4d6', '#c9b6d4', '#a9c7c0', '#d0b8a4', '#9aa6b8', '#b3a9a0'];
/** An elephant's face, 100 wide. */
const face = col => `<path d="M30 22Q4 8 3 40 3 66 27 64zM70 22Q96 8 97 40 97 66 73 64z" fill="${col}" stroke="#4a5262" stroke-width="3"/><path d="M27 28Q12 22 12 41 13 56 27 55zM73 28Q88 22 88 41 87 56 73 55z" fill="#f0b8b8"/><path d="M50 12Q76 12 75 42 74 60 60 66 60 82 66 86 74 88 73 80 80 78 82 84 80 97 66 96 46 94 43 68 26 62 25 42 24 12 50 12z" fill="${col}" stroke="#4a5262" stroke-width="3" stroke-linejoin="round"/><circle cx="39" cy="40" r="4.500" fill="#262b36"/><circle cx="61" cy="40" r="4.500" fill="#262b36"/><circle cx="40.500" cy="38.500" r="1.500" fill="#fff"/><circle cx="62.500" cy="38.500" r="1.500" fill="#fff"/><path d="M44 72H57M45 79H60" stroke="#4a5262" stroke-width="2" stroke-linecap="round"/>`;
const TILE = ['#fff3d6', '#d9b98a', '#3a2a18'], FLOOR = ['#c9ddd0', '#b7e07a', '#4f9a3b', '#ffb961', '#8455b8', '#ffb961'], WORDS = ['', ['2', 'letter'], ['3', 'letter'], ['2', 'word'], ['3', 'word']];
const tile = (c, t, x, y, z, how = 0) => { // how: 1 = just put down, 2 = picked, 3 = face down
  ZOG.sprite(c, 'spt' + t + how, [0, 0, 1, 1.06], x, y, z, k => { k.fillStyle = how === 2 ? '#c98a1c' : how === 1 ? '#b98a35' : TILE[1]; k.beginPath(); k.roundRect(.03, .07, .94, .96, .16); k.fill(); k.fillStyle = how === 3 ? '#9db0c9' : how === 2 ? '#ffd968' : how === 1 ? '#ffe9a8' : TILE[0]; k.beginPath(); k.roundRect(.03, .02, .94, .93, .16); k.fill(); if (how === 3) { k.fillStyle = '#7d92ad'; k.beginPath(); k.arc(.5, .48, .22, 0, 7); k.fill(); return; } const w = t !== '*' && t < 'a', q = low(t); if (t === '*') return star(k, .5, .5, .3, '#3f8fd0'); caption(k, q === 'q' ? 'Qu' : up(t), q === 'q' ? .46 : .5, .5, q === 'q' ? .54 : .7, w ? '#2468a8' : TILE[2], null); if (!w) caption(k, String(worth(t)), worth(t) > 9 ? .78 : .83, .79, .26, '#7a5b34', null); });
}, star = (k, x, y, r, col) => { k.fillStyle = col; k.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i & 1 ? r * .45 : r; k.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } k.closePath(); k.fill(); };
const svgTile = (t, x, y, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-8" y="-7" width="16" height="16.500" rx="2.600" fill="${TILE[1]}"/><rect x="-8" y="-8" width="16" height="16" rx="2.600" fill="${TILE[0]}"/><text y="4.600" font-size="12.500" font-weight="800" text-anchor="middle" fill="${TILE[2]}" font-family="Roboto,system-ui,sans-serif">${t}</text></g>`;

ZOG.add({
  id: 'spellephant', name: 'Spellephant', kind: 'Words', noTime: true, noBack: true, unit: 'game', tally: true, room: true, trial: { easy: ['b1', 'Best word puzzle'], medium: ['b2', 'Best word puzzle'], hard: ['b3', 'Best word puzzle'] },
  goal: 'Build words with your letter tiles, crossing the ones on the board. An elephant never forgets a word, so make yours count.',
  theme: { bg: '#2f5d50', rise: '#3d7264', line: '#7fb5a4', text: '#f3fbf4', dim: '#c0dccd', hot: '#ffd23f', ink: '#2a1d00' },
  art: `<rect width="120" height="90" fill="#8fd0b0"/><path d="M0 62Q30 52 60 60T120 56V90H0z" fill="#d8c07a"/><g transform="translate(34 2) scale(.560)">${face('#b9c4d6')}</g>${[...'SPELL'].map((q, i) => svgTile(q, 24 + i * 18, 74 + (i & 1 ? 1.500 : -1), (i % 3 - 1) * 5)).join('')}${svgTile('E', 88, 44, 12)}`,
  rules: ['Lay your tiles on the board to make a word. It can go across or down. The first word covers the star in the middle.', 'After that, every word has to touch the words already there, and everything that ends up side by side has to be a word too.', '<b>Tap a square</b>, then tap your letters one by one. Tap the square again to go down instead of across. Or drag the tiles into place. Tap a tile on the board to take it back.', 'The small number on a tile is what it\'s worth. Colored squares make the letter or the whole word count two or three times, for the one who covers them first.', 'The tile with a star can be any letter, and is worth nothing. Q and U share a tile. Use all seven tiles at once for 30 extra points.', 'No good word? Trade in some tiles, but that takes your turn.', 'The game ends when the tiles are gone and somebody has used up theirs. What the others still hold is taken off their points. The most points win.', 'These two-letter words count: ' + ZOG.words.TWO.join(', ') + '.'],
  keys: 'The arrow keys pick a square and the letter keys lay your tiles there. Space goes from across to down, Backspace takes a tile back, and Enter plays the word.',
  levels: Object.fromEntries([...Object.entries(LV).map(([k, v]) => [k, { name: v.name || k[0].toUpperCase() + k.slice(1), info: v.info, little: v.little, head: v.head, noTime: true, luck: !v.goal, ...(v.goal ? { unit: 'puzzle' } : {}) }]), ['daily', { ...ZOG.daily('Tiles of the day'), unit: 'puzzle' }]]),
  async make(r, level, breathe, num) {
    const L = LV[level] || LV[{ easy: 'b1', medium: 'b2' }[ZOG.dayLevel(num)] || 'b3'], n = L.n || 11, g = shuffle(r, [...(n < 11 ? SMALL : BAG)]).join(''); if (!fair(g.slice(-7)) || !fair(g.slice(-14, -7))) return null;
    if (!L.goal) return { n, wit: L.wit, you: L.wit && !(num & 1) ? 1 : 0, g, seed: int(r, 1e9) };
    const s = start({ n, g }), stop = 5 + int(r, 7); while (s.n < stop && !s.end) { turn(s, run(think(s.b, n, s.r[s.t], s.g, 4, r)), n); await breathe(); } if (s.end || s.z) return null; const R = s.r[s.t]; if (!fair(R)) return null;
    const A = run(finds(s.b, n, R, tree(1))).sort((x, y) => y.v - x.v); if (!A.length || A[0].v < 20 || A[0].v > 70) return null; const goal = Math.round(A[0].v * L.goal), W = new Set(A.filter(q => q.v >= goal).map(q => q.w)); return W.size < L.more || W.size > L.more * 9 ? null : { n, goal, b: s.b, r: R, top: A[0].v };
  },
  start, won: (p, s) => !!s.end && (p.goal ? true : !p.wit || lead(p, s) >= 0), lost: (p, s) => s.end && p.wit && lead(p, s) < 0 ? `${NAME[p.wit]} wins, ${s.sc[1 - p.you]} to ${s.sc[p.you]}.${best(p, s)}` : '',
  extra(p, s) { if (p.goal) return `${up(s.last.w[0])} makes ${many(s.last.v, 'point')}.${s.last.v >= p.top ? s.last.v > p.top ? ` That's better than any everyday word!` : ' There\'s nothing better!' : ` The best everyday word here makes ${p.top}.`}`; const d = lead(p, s), t = p.you || 0; return p.wit ? `${d ? `You beat ${NAME[p.wit]}, ${s.sc[t]} to ${s.sc[1 - t]}.` : `It's a tie at ${s.sc[0]}, and ${NAME[p.wit]} lets you have it.`}${best(p, s)}` : d ? `Player ${d > 0 ? 1 : 2} wins, ${Math.max(...s.sc)} to ${Math.min(...s.sc)}.` : `A tie at ${s.sc[0]}!`; },
  clock: (p, s) => p.goal ? `Goal ${p.goal}` : `${many(s.g.length, 'tile')} left`,
  status(p, s, G) {
    if (s.end) return ''; const say = G && G.view && G.view.note && G.view.note(); if (say) return say; if (p.goal) return `Find a word worth ${p.goal} points or more.`; const l = s.last, who = l && name(p, l.t); if (p.wit && s.t !== p.you) return `${NAME[p.wit]} is thinking.`;
    const you = p.wit ? 'Your turn.' : `${name(p, s.t)}'s turn.`; if (!l) return `${you} Tap the star, then your letters one by one.`; if (l.w) return `${who} played ${l.w.map(up).join(' and ')} for ${l.v}.${mean(l.w[0])} ${you}`; return `${who} ${l.swap ? `traded in ${many(l.swap, 'tile')}` : 'passed'}. ${you}`;
  },
  hint(p, s) {
    if (p.wit && s.t !== p.you) return { text: `It's ${NAME[p.wit]}'s turn.`, label: '' }; const L = run(finds(s.b, p.n, s.r[s.t], tree(1))).sort((a, b) => b.v - a.v); if (!L.length) return { text: s.g.length > 6 ? 'There\'s no everyday word here. Trade in some tiles.' : 'There\'s no everyday word left. You can pass.', label: '' }; const q = p.goal ? L[0] : L[Math.min(L.length - 1, Math.floor(L.length * .04))];
    return { at: q.put.map(q => q[0]), text: `There's a word for ${q.v} points here, with ${many(q.put.length, 'tile')} of yours. Can you see it?`, label: 'Play it for me', act: s => play(p, s, q) };
  },
  view(G) {
    const { p, pad } = G, n = p.n, wide = G.tall && G.tall < .95, B = 11, u = B / n, H = wide ? 11.3 : ZOG.filled(G, 11.4, p.goal ? 13.1 : 14.4, 16.6, 14.6), W = wide ? Math.max(17.2, Math.min(21, 11.3 / G.tall)) : 11.4, X0 = wide ? .15 : .2, top = wide ? .15 : p.goal ? .15 : 1.5, still = ZOG.still(), S = () => G.s, SP = spotsOf(n), mine = () => !G.won && !S().end && !(p.wit && S().t !== p.you);
    const RX = wide ? 11.6 : .15, RW = W - RX - .1, per = wide ? 4 : 7, Z = wide ? Math.min(1.75, RW / 4 - .1) : 1.46, gap = wide ? RW / 4 : 1.6, RY = wide ? H - Z * 2.25 - .1 : top + B + Math.max(.3, (H - top - B - Z) / 2);
    let put = [], order = [], sel = -1, cur = null, swap = null, ask = null, over = null, cover = false, seen = null, seenN = -1, pop = 0, raf = 0, job = null, made = null;
    pad.innerHTML = '<div class="snackbar' + (p.goal ? '' : ' three') + '"><button class="key" data-k="mix"></button><button class="key" data-k="swap"></button><button class="key" data-k="play"></button></div>'; const [bm, bs, bp] = pad.querySelectorAll('button');
    const at = i => [X0 + (i % n) * u, top + Math.floor(i / n) * u], cell = (x, y) => { const c = Math.floor((x - X0) / u), r = Math.floor((y - top) / u); return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c; }, rackAt = j => [RX + (j % per) * gap + (wide && j > 3 ? gap / 2 : 0) + (gap - Z) / 2, RY + (j >= per ? Z * 1.13 : 0)], used = k => put.some(q => q.k === k), rack = () => S().r[p.wit ? p.you : S().t], slot = (x, y) => order.findIndex((k, j) => { const [a, b] = rackAt(j); return x > a - .08 && x < a + Z + .08 && y > b - .25 && y < b + Z + .3; }), free = i => S().b[i] === '.' && !put.some(q => q.i === i);
    const work = () => made = put.length ? look(S().b, n, put.map(q => [q.i, q.c])) : null, ready = () => !ask && made && !made.no && (!p.goal || made.v >= p.goal);
    const back = ZOG.layer(W, H, c => {
      c.fillStyle = '#1d4238'; c.beginPath(); c.roundRect(X0 - .13, top - .13, B + .26, B + .26, .2); c.fill(); for (let i = 0; i < n * n; i++) { const [x, y] = at(i), k = SP[i]; c.fillStyle = FLOOR[k]; c.beginPath(); c.roundRect(x + .03, y + .03, u - .06, u - .06, .12); c.fill(); if (k === 5) star(c, x + u / 2, y + u / 2, u * .36, '#fff3d6'); else if (k) { const col = k === 2 || k === 4 ? '#fff' : '#3d2b22'; caption(c, WORDS[k][0] + '×', x + u / 2, y + u * .34, .36 * u, col, null); caption(c, WORDS[k][1], x + u / 2, y + u * .68, .25 * u, col, null); } }
      c.fillStyle = 'rgba(20,40,34,.45)'; c.beginPath(); c.roundRect(RX - .05, RY - .12, RW + .1, wide ? Z * 2.25 + .12 : Z + .34, .3); c.fill();
    });
    const seat = (c, t, k) => { const s = S(), w = wide ? RW : 5.45, x = wide ? RX : .15 + k * 5.65, y = wide ? .15 + k * 1.45 : .1, h = 1.2, on = s.end ? s.sc[t] === Math.max(...s.sc) : s.t === t, nm = name(p, t), col = on ? '#2a2113' : '#f3fbf4'; c.fillStyle = on ? '#ffe39a' : 'rgba(255,255,255,.14)'; c.beginPath(); c.roundRect(x, y, w, h, .28); c.fill(); let x1 = x + .25; if (p.wit && t !== p.you) { ZOG.sprite(c, 'spface' + p.wit, [0, 0, 1, 1], x + .12, y + .1, 1, k => { k.save(); k.scale(.01, .01); draws(k, HERD[p.wit]); k.restore(); }); x1 = x + 1.25; } caption(c, nm, x1, y + h * .53, .5, col, null, 'left'); const v = String(s.sc[t]); caption(c, v, x + w - .25 - v.length * .19, y + h * .53, .66, col, null); };
    const paint = ZOG.sketch(G, W, H, c => {
      const s = S(), t = now(), h = G.hint; c.clearRect(0, 0, W, H); back(c); if (!p.goal) { seat(c, 0, 0); seat(c, 1, 1); } else if (wide) { c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.roundRect(RX, .15, RW, 1.2, .28); c.fill(); caption(c, `Goal: ${p.goal} points`, RX + RW / 2, .78, .5, '#f3fbf4', null); }
      for (let i = 0; i < n * n; i++) if (s.b[i] !== '.') { const [x, y] = at(i), j = s.last && s.last.at ? s.last.at.indexOf(i) : -1, f = j < 0 || !pop ? 1 : Math.max(0, Math.min(1, (t - pop - j * 90) / 220)), z = u * (1 + (1 - f) * .7); if (f > 0) { c.globalAlpha = f; tile(c, s.b[i], x - (z - u) / 2, y - (z - u) / 2, z, j < 0 ? 0 : 1); c.globalAlpha = 1; } }
      if (h && h.at) for (const i of h.at) { const [x, y] = at(i); c.strokeStyle = '#fff'; c.lineWidth = .22; c.beginPath(); c.roundRect(x + .1, y + .1, u - .2, u - .2, .14); c.stroke(); c.strokeStyle = '#e0561f'; c.lineWidth = .1; c.stroke(); }
      for (const q of put) if (over !== q) { const [x, y] = at(q.i); tile(c, q.c, x, y, u, 2); }
      if (cur && mine() && !cover) { const [x, y] = at(cur.i), q = u / 2; c.strokeStyle = '#1b4f43'; c.lineWidth = .1; c.beginPath(); c.roundRect(x + .07, y + .07, u - .14, u - .14, .14); c.stroke(); if (free(cur.i)) { c.fillStyle = '#1b4f43'; c.save(); c.translate(x + q, y + q); if (cur.d) c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(-.18 * u, -.24 * u); c.lineTo(.26 * u, 0); c.lineTo(-.18 * u, .24 * u); c.closePath(); c.fill(); c.restore(); } }
      const R = rack(); order.forEach((k, j) => { const [x, y] = rackAt(j), hold = over && over.k === k; if (cover) return tile(c, 'a', x, y, Z, 3); if (used(k) || hold) return; const on = sel === k || swap && swap.has(k); tile(c, R[k], x, y - (on ? .14 : 0), Z, on ? 2 : 0); });
      if (cover) { c.fillStyle = 'rgba(16,38,31,.8)'; c.beginPath(); c.roundRect(RX - .05, RY - .12, RW + .1, wide ? Z * 2.25 + .12 : Z + .34, .3); c.fill(); caption(c, `${name(p, s.t)}, tap to see`, RX + RW / 2, RY + (wide ? Z : Z / 2) - (wide ? .3 : 0), .55, '#fff', null); if (wide) caption(c, 'your tiles', RX + RW / 2, RY + Z + .4, .55, '#fff', null); }
      if (ask) { c.fillStyle = 'rgba(16,38,31,.72)'; c.beginPath(); c.roundRect(X0 - .13, top - .13, B + .26, B + .26, .2); c.fill(); for (let l = 0; l < 26; l++) { const [x, y, z] = pickAt(l); tile(c, String.fromCharCode(65 + l), x, y, z); } }
      if (over) { const i = drop(over); if (i >= 0) { const [x, y] = at(i); c.strokeStyle = '#fff'; c.lineWidth = .14; c.beginPath(); c.roundRect(x + .07, y + .07, u - .14, u - .14, .14); c.stroke(); } tile(c, over.c || rack()[over.k], over.x - 1, over.y - 1.9, 2, 2); }
    });
    const pickAt = l => { const z = 1.42, x = X0 + .4 + (l % 7) * 1.46 + (l > 20 ? 1.46 : 0), y = top + 2.4 + Math.floor(l / 7) * 1.56; return [x, y, z]; }, drop = q => { const i = cell(q.x, q.y - .9); return i >= 0 && (free(i) || q.i === i) ? i : -1; };
    const buttons = () => {
      const s = S(), ok = mine(), busy = !!put.length; bs.hidden = !!p.goal;
      if (cover) { bm.textContent = 'Mix'; bs.textContent = 'Trade in'; bm.disabled = bs.disabled = true; bp.textContent = 'Show my tiles'; bp.disabled = false; bp.classList.add('on'); return; }
      if (swap) { bm.textContent = 'Back'; bm.disabled = false; bs.textContent = 'Just pass'; bs.disabled = false; bp.textContent = swap.size ? `Trade in ${swap.size}` : 'Trade in'; bp.disabled = !swap.size || swap.size > s.g.length; bp.classList.toggle('on', !bp.disabled); return; }
      bm.textContent = busy ? 'Take back' : 'Mix'; bm.disabled = !ok || !busy && rack().length < 2; bs.textContent = s.g.length ? 'Trade in' : 'Pass'; bs.disabled = !ok || !!p.goal; const v = made && !made.no ? made.v : 0; bp.textContent = !ok && !s.end && p.wit ? `${NAME[p.wit]}'s turn` : v ? `Play for ${v}` : 'Play'; bp.disabled = !ok || !ready(); bp.classList.toggle('on', !bp.disabled);
    };
    const again = () => { work(); G.hint = null; G.say = ''; G.live(); }, clear = () => { put = []; sel = -1; cur = null; ask = null; over = null; swap = null; made = null; };
    const next = (i, d) => { const e = d ? n : 1, ok = q => d ? q < n * n : Math.floor(q / n) === Math.floor(i / n); for (let q = i + e; ok(q); q += e) if (free(q)) return q; return -1; };
    /** Puts rack tile k on square i. */
    const lay = (k, i, c, go) => { const t = c || rack()[k]; if (t === '*') { ask = { k, i, go }; sel = -1; return again(); } put = put.filter(q => q.k !== k); put.push({ k, i, c: t }); sel = -1; ZOG.noise('place'); if (go && cur) { const q = next(i, cur.d); cur = q < 0 ? null : { i: q, d: cur.d }; } else if (cur && cur.i === i) cur = null; again(); };
    const letter = l => { const { k, i, go } = ask; ask = null; lay(k, i, l, go); };
    const take = i => { const q = put.find(q => q.i === i); if (!q) return; put = put.filter(z => z !== q); if (!cur) cur = null; else cur = { i, d: cur.d }; ZOG.noise('tap', .7); again(); };
    const send = () => { if (!mine() || !ready()) return; const m = { put: put.map(q => [q.i, q.c]) }; clear(); G.commit(s => play(p, s, m)); };
    const trade = L => { const s = S(); if (!mine()) return; const R = rack(), m = { swap: L.map(k => R[k]).join('') }; clear(); ZOG.noise('swish', .7); G.commit(s => play(p, s, m)); };
    pad.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (cover) { cover = false; ZOG.noise('card'); return again(); } if (swap) { if (b === bm) { swap = null; return again(); } return trade(b === bs ? [] : [...swap]); } if (b === bm) { if (put.length) { put = []; sel = -1; ZOG.noise('tap', .7); return again(); } order = shuffle(rng(Date.now() >>> 0), order.slice()); ZOG.noise('swish', .5); return paint(); } if (b === bs) { put = []; sel = -1; cur = null; if (!S().g.length) return trade([]); swap = new Set(); return again(); } send(); };
    /** The elephant's turn, thought out in small steps. */
    function ponder() {
      const s = S(); if (!p.wit || s.t === p.you || s.end || G.won || job && job.s === s && job.n === s.n) return; const J = job = { s, n: s.n }, el = G.el.firstChild, t0 = now(), ok = () => job === J && G.s === s && s.n === J.n && !G.won && G.el.firstChild === el; let T = null;
      const step = () => { if (!ok()) return; if (!G.alive()) { if (document.hidden) setTimeout(step, 300); else job = null; return; } if (!T) { T = think(s.b, n, s.r[s.t], s.g, p.wit, rng(p.seed + s.n * 7919 >>> 0)); return setTimeout(step, 0); } const end = now() + 9; while (!J.ok && now() < end) { const q = T.next(); if (q.done) { J.ok = true; J.m = q.value; } } if (!J.ok) return setTimeout(step, 0); const left = t0 + 1100 - now(); if (left > 0) return setTimeout(step, left); job = null; G.hint = null; G.say = ''; if (J.m.put) ZOG.noise('place'); else ZOG.noise('swish', .7); play(p, s, J.m); G.check(); }; setTimeout(step, 30);
    }
    const go = () => { cancelAnimationFrame(raf); const step = () => { if (pop && now() > pop + 1100) pop = 0; paint(); if (pop && G.alive()) raf = requestAnimationFrame(step); }; step(); };
    return {
      w: W, h: H, way: () => cur ? cur.d : 0,
      note() {
        const s = S(); if (cover) return `${s.last ? `${name(p, s.last.t)} ${s.last.w ? `played ${s.last.w.map(up).join(' and ')} for ${s.last.v}` : s.last.swap ? `traded in ${many(s.last.swap, 'tile')}` : 'passed'}. ` : ''}Hand the phone to ${name(p, s.t)}.`; if (ask) return 'Which letter should it be?'; if (swap) return s.g.length ? `Tap the tiles to trade in. It takes your turn.${s.g.length < 7 ? ` There ${s.g.length === 1 ? 'is only 1' : `are only ${s.g.length}`} left to get.` : ''}` : ''; if (!put.length || !mine()) return cur && mine() && !s.last ? 'Now tap your letters. Tap the square again to go down.' : '';
        const q = made; if (q.no === 'word') return `${q.bad.map(up).join(' and ')} ${q.bad.length > 1 ? 'aren\'t' : 'isn\'t'} in the book.`; if (q.no) return WHY[q.no] || ''; const w = q.words.map(q => up(q.w)), L = w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]} make` : `${w[0]} makes`; return `${L} ${many(q.v, 'point')}${q.all ? ', with 30 for using all seven' : ''}.${p.goal && q.v < p.goal ? ` You need ${p.goal}.` : ''}`;
      },
      draw() {
        const s = S(); if (s !== seen || s.n !== seenN) { const step = s === seen; clear(); order = range(rack().length); if (!step || !still) pop = step && s.last && s.last.at && (p.wit && s.last.t !== p.you) ? now() : 0; if (!p.wit && !p.goal && !s.end) cover = true; if (s.end) cover = false; seen = s; seenN = s.n; } if (G.hint) { put = []; ask = null; swap = null; sel = -1; made = null; } buttons(); go(); ponder();
      },
      tap(x, y) {
        if (!mine()) return; if (cover) { if (y > RY - .4) { cover = false; ZOG.noise('card'); again(); } return; } if (ask) { for (let l = 0; l < 26; l++) { const [a, b, z] = pickAt(l); if (x >= a && x < a + z && y >= b && y < b + z + .1) return letter(String.fromCharCode(65 + l)); } ask = null; return again(); }
        const j = slot(x, y); if (j >= 0) { const k = order[j]; if (swap) { if (swap.has(k)) swap.delete(k); else swap.add(k); ZOG.noise('tap'); return again(); } if (used(k)) return; if (cur && free(cur.i)) return lay(k, cur.i, null, true); sel = sel === k ? -1 : k; ZOG.noise('tap'); return again(); }
        const i = cell(x, y); if (i < 0 || swap) return; if (put.some(q => q.i === i)) return take(i); if (S().b[i] !== '.') return; if (sel >= 0) return lay(sel, i); cur = cur && cur.i === i ? cur.d ? null : { i, d: 1 } : { i, d: cur ? cur.d : 0 }; ZOG.noise('tap', .6); again();
      },
      drag(x, y, x0, y0, first) {
        if (!mine() || cover || ask || swap) return false; if (first) { const j = slot(x0, y0); if (j >= 0 && !used(order[j])) over = { k: order[j], x, y }; else { const q = put.find(q => q.i === cell(x0, y0)); if (!q) return false; put = put.filter(z => z !== q); over = { k: q.k, c: q.c, i: q.i, x, y }; } sel = -1; G.hint = null; } if (!over) return false; over.x = x; over.y = y; paint(); return true;
      },
      drop() { const q = over; over = null; if (!q) return; const i = drop(q); if (i >= 0) { cur = null; return lay(q.k, i, q.c); } const j = slot(q.x, q.y), k0 = order.indexOf(q.k); if (j >= 0 && j !== k0) { order.splice(k0, 1); order.splice(j, 0, q.k); } again(); },
      key(k) {
        if (cover) { if (k === 'Enter' || k === ' ') { cover = false; again(); return true; } return false; } if (!mine()) return false; if (ask) { if (/^[a-z]$/i.test(k)) { letter(up(k)); return true; } if (k === 'Escape' || k === 'Backspace') { ask = null; again(); return true; } return false; }
        const E = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (E) { if (!cur) cur = { i: n * n >> 1, d: 0 }; else { const c = Math.max(0, Math.min(n - 1, cur.i % n + E[0])), r = Math.max(0, Math.min(n - 1, Math.floor(cur.i / n) + E[1])); cur = { i: r * n + c, d: cur.d }; } again(); return true; }
        if (k === ' ') { if (cur) cur = { i: cur.i, d: 1 - cur.d }; else cur = { i: n * n >> 1, d: 0 }; again(); return true; } if (k === 'Enter') { if (!ready()) return false; send(); return true; } if (k === 'Backspace') { if (put.length) take(put[put.length - 1].i); return true; }
        if (/^[a-z]$/i.test(k)) { if (!cur || !free(cur.i)) { if (!cur) cur = { i: n * n >> 1, d: 0 }; if (!free(cur.i)) { const q = next(cur.i, cur.d); if (q < 0) return true; cur = { i: q, d: cur.d }; } } const R = rack(), l = low(k); let j = range(R.length).find(j => R[j] === l && !used(j)); if (j !== undefined) lay(j, cur.i, null, true); else { j = range(R.length).find(j => R[j] === '*' && !used(j)); if (j !== undefined) lay(j, cur.i, up(k), true); } return true; } return false;
      }
    };
  }
});
/** The elephant's face again, on the board. */
function draws(k, col) { const P = (d, f, l) => { const q = new Path2D(d); if (f) { k.fillStyle = f; k.fill(q); } if (l) { k.strokeStyle = '#4a5262'; k.lineWidth = l; k.lineJoin = k.lineCap = 'round'; k.stroke(q); } }; for (const m of face(col).matchAll(/<path d="([^"]+)"(?: fill="([^"]+)")?([^>]*)>/g)) P(m[1], m[2] || '', /stroke="/.test(m[3]) ? +(/stroke-width="([\d.]+)"/.exec(m[3]) || [0, 2])[1] : 0); for (const m of face(col).matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="([^"]+)"/g)) { k.fillStyle = m[4]; k.beginPath(); k.arc(+m[1], +m[2], +m[3], 0, 7); k.fill(); } }
ZOG.get('spellephant').parts = { look, finds, think, turn, run, tree, play, start, LV, spotsOf };
}
