/* Alphabroth: drag through the letters in a bowl of soup to spell the words of a little crossword. */
{
const { shuffle, range, move, many } = ZOG;
/* n = letters in the bowl, words = how many to find, fewest = make another one if fewer than this fit. */
const LV = { easy: { n: 5, words: 5, fewest: 5 }, medium: { n: 6, words: 7, fewest: 7 }, hard: { n: 6, words: 10, fewest: 9 }, expert: { n: 7, words: 14, fewest: 12 } }, COLS = 10, ROWS = 9;
const cut = (s, n) => s.match(new RegExp(`.{${n}}`, 'g')), has = (s, w) => { if (!s) return false; for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) if (i % w.length === 0) return true; return false; };
/** Can this word be spelled with these letters, using each one once? */
const fits = (w, from) => { const L = [...from]; return [...w].every(c => { const i = L.indexOf(c); if (i >= 0) L[i] = ''; return i >= 0; }); };
const real = w => has(ZOG.words.common[w.length], w) || has(w.length === 3 ? ZOG.words.three : w.length === 7 ? ZOG.words.seven : ZOG.words.ok[w.length], w), JAR = 5; // extra words it takes to fill the jar
/** The cells a word covers. */
const cells = (p, q) => range(q.t.length).map(i => q.d ? (q.y + i) * p.w + q.x : q.y * p.w + q.x + i);
/** Lay words out so that they cross, longest first. Gives the ones that fit. */
function lay(r, list, want) {
  const at = new Map(), ways = new Set(), key = (x, y) => (y + 50) * 100 + x + 50, get = (x, y) => at.get(key(x, y)), out = []; let box = [0, 0, 0, 0];
  const put = (t, x, y, d) => { [...t].forEach((c, i) => { const k = key(x + (d ? 0 : i), y + (d ? i : 0)); at.set(k, c); ways.add(k + '/' + d); }); out.push({ t, x, y, d }); const n = t.length - 1; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x + (d ? 0 : n)), Math.max(box[3], y + (d ? n : 0))]; };
  /** How many letters a word would share there, or 0 if it can't go there. */
  const cross = (t, x, y, d) => {
    const [u, v] = d ? [0, 1] : [1, 0], n = t.length; if (get(x - u, y - v) || get(x + u * n, y + v * n)) return 0; let k = 0;
    for (let i = 0; i < n; i++) { const X = x + u * i, Y = y + v * i, c = get(X, Y); if (c) { if (c !== t[i] || ways.has(key(X, Y) + '/' + d)) return 0; k++; } else if (get(X + v, Y + u) || get(X - v, Y - u)) return 0; } return k;
  };
  put(list[0], 0, 0, 0);
  for (let again = true, left = list.slice(1); again && out.length < want;) {
    again = false; const later = [];
    for (const t of left) {
      let best = null; if (out.length < want) for (const q of out) for (let i = 0; i < t.length; i++) for (let j = 0; j < q.t.length; j++) {
        if (t[i] !== q.t[j]) continue; const d = 1 - q.d, x = d ? q.x + j : q.x - i, y = d ? q.y - i : q.y + j, n = t.length - 1, w = Math.max(box[2], x + (d ? 0 : n)) - Math.min(box[0], x) + 1, h = Math.max(box[3], y + (d ? n : 0)) - Math.min(box[1], y) + 1; if (w > COLS || h > ROWS) continue;
        const k = cross(t, x, y, d); if (!k) continue; const score = k * 6 - w - h * 1.15 + r(); if (!best || score > best.score) best = { score, x, y, d };
      }
      if (best) { put(t, best.x, best.y, best.d); again = true; } else later.push(t);
    }
    left = later;
  }
  return { w: box[2] - box[0] + 1, h: box[3] - box[1] + 1, words: out.map(q => ({ ...q, x: q.x - box[0], y: q.y - box[1] })) };
}
/** A bowl from the teacher's own words: one of them, and letters for more of them if there's room. */
function mine(r, num) {
  const L = ZOG.list(), W = L ? L.w.filter(q => q[0].length < 11) : []; if (!W.length) return null; const lap = Math.floor((num - 1) / W.length), t = shuffle(ZOG.rng(W.length * 5003 + lap * 31337), W.map(q => q[0]))[(num - 1) % W.length], left = shuffle(r, W.map(q => q[0]).filter(w => w !== t)); let bowl = [...t];
  for (const w of left) { const B = bowl.slice(), more = [...w].filter(c => { const i = B.indexOf(c); if (i >= 0) B[i] = ''; return i < 0; }); if (more.length < w.length && bowl.length + more.length < 8) bowl = [...bowl, ...more]; }
  const base = bowl.join(''), own = left.filter(w => fits(w, base)), common = shuffle(r, range(Math.min(5, base.length - 2)).flatMap(i => cut(ZOG.words.common[i + 3], i + 3)).filter(w => w !== t && !own.includes(w) && fits(w, base) && !ZOG.words.rude(w)));
  const q = lay(r, [t, ...own.sort((a, b) => b.length - a.length), ...common.filter(w => w.length > 3).slice(0, 7), ...common.filter(w => w.length === 3).slice(0, 4)], Math.max(6, own.length + 3)), m = {}; for (const [w, says] of L.w) if (says && q.words.some(o => o.t === w)) m[w] = says;
  let mix; const n = base.length; do mix = shuffle(r, range(n)); while (n > 2 && mix.map(i => base[i]).join('') === base && new Set(base).size > 1); return { ...q, base, mix, own: W.map(w => w[0]).filter(w => fits(w, base)), ...(Object.keys(m).length ? { m } : {}) };
}
function make(r, level, breathe, num) {
  if (level === 'own') return mine(r, num);
  const L = LV[level], B = cut(ZOG.words.soup[level], L.n), base = shuffle(ZOG.rng(L.n * 71 + L.words), B)[(num - 1) % B.length], all = range(L.n - 2).flatMap(i => cut(ZOG.words.common[i + 3], i + 3)).filter(w => w !== base && fits(w, base));
  const pool = shuffle(r, all), short = pool.filter(w => w.length === 3), long = pool.filter(w => w.length > 3), few = Math.ceil(L.words / 3), list = [...long.slice(0, L.words + 3), ...short.slice(0, Math.max(few, L.words + 2 - long.length))].sort((a, b) => b.length - a.length);
  const q = lay(r, [base, ...list], L.words); if (q.words.length < L.fewest) return null; let mix; do mix = shuffle(r, range(L.n)); while (mix.map(i => base[i]).join('') === base); return { ...q, base, mix };
}
const seen = (p, s) => new Set([...s.f.flatMap(i => cells(p, p.words[i])), ...s.shown]);
/** Words that crossing words and hints have filled in completely are found too. */
const settle = (p, s) => { for (let again = true; again;) { again = false; const S = seen(p, s); p.words.forEach((q, i) => { if (!s.f.includes(i) && cells(p, q).every(c => S.has(c))) { s.f.push(i); again = true; } }); } };
const told = (p, w) => p.m && p.m[w] || ZOG.means(w);
/** The jar keeps what went in from each bowl, the last 40 of them, so playing a bowl again can't fill it twice. */
const drop = (R, of, w) => { const J = R.jar = R.jar || { n: 0 }; if (J.of !== undefined) { J.b = { [J.of]: J.w || [] }; delete J.of; delete J.w; } const B = J.b = J.b || {}; if (!B[of]) { const k = Object.keys(B); if (k.length >= 40) delete B[k[0]]; B[of] = []; } if (B[of].includes(w)) return 0; B[of].push(w); J.n++; if (J.n < JAR) return 1; J.n = 0; ZOG.pay(1); return 2; };
const SOUP = `<ellipse cx="0" cy=".3" rx="3.2" ry="3" fill="#0b3b39" opacity=".18"/><circle r="3.1" fill="#fffdf6"/><circle r="2.95" fill="none" stroke="#d8432b" stroke-width=".13"/><circle r="2.72" fill="#e9dcc0"/><circle r="2.68" cy=".05" fill="#f0862f"/><circle r="2.68" cy=".05" fill="none" stroke="#c9601a" stroke-width=".1" opacity=".6"/><g fill="#ffb35c" opacity=".75"><ellipse cx="-1.05" cy="-.9" rx=".34" ry=".2"/><ellipse cx="1.15" cy=".5" rx=".28" ry=".17"/><ellipse cx="-.5" cy="1.3" rx=".22" ry=".13"/><ellipse cx=".55" cy="-1.15" rx=".18" ry=".11"/></g><g fill="#5fa83c"><path d="M-1.1 .55q.22-.26.42 0-.2.24-.42 0zM.85-.75q.05-.32.36-.26-.04.32-.36.26zM.45 1.2q.3-.1.38.18-.3.1-.38-.18z"/></g>`;

ZOG.add({
  id: 'alphabroth', name: 'Alphabroth', kind: 'Word connect', noUndo: true, unit: 'bowl',
  goal: 'Alphabet soup is served. Drag through the letters to spell words, and fill in the whole crossword before it gets cold.',
  theme: { bg: '#bfe6df', rise: '#a3d8cf', line: '#6cb0a6', text: '#0f3d39', dim: '#2b625b', hot: '#c93a22', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#7cc9bd"/><g fill="#a3d8cf">${range(20).map(i => `<rect x="${i % 5 * 24 + (i / 5 | 0) % 2 * 12}" y="${(i / 5 | 0) * 24}" width="12" height="12"/>`).join('')}</g><g transform="translate(56 50) scale(13.5)">${SOUP}</g><g font-family="Roboto,system-ui,sans-serif" font-weight="800" text-anchor="middle" fill="#7a2f10">${[['S', 40, 38, -12], ['O', 62, 32, 8], ['U', 74, 53, 14], ['P', 53, 66, -8]].map(([c, x, y, u]) => `<g transform="translate(${x} ${y}) rotate(${u})"><circle r="10" fill="#fff3d0"/><text y="5" font-size="14">${c}</text></g>`).join('')}</g><path d="M117 4L88 45" stroke="#8b98a5" stroke-width="5" stroke-linecap="round"/><ellipse cx="85" cy="50" rx="8" ry="11" fill="#b9c4ce" transform="rotate(35 85 50)"/>`.replace(/(\.\d)00/g, '$1'),
  keys: 'Just type, press Enter to serve the word, and space to stir. 1 lists your extra words.',
  rules: ['Drag through the letters in the bowl to spell a word, then let go. You can also tap the letters one by one, and tap the word to serve it.', 'If the word is in the crossword, it fills in. Find them all to finish the bowl.', 'Slide back to the letter before to take the last one away.', 'Every word is made from the letters in the bowl, and each letter can be used once in a word.', `Real words that aren't in the crossword are <b>extra words</b>, and they go in the jar. Every ${JAR} of them pay you a coin. Tap the jar to see the ones you've found.`, 'Tap the middle of the bowl to stir the letters. A hint fills in one letter.', 'With <b>your own word list</b>, every bowl is made from words you typed in yourself.'],
  levels: { easy: { name: 'Easy', info: '5 letters, 5 words' }, medium: { name: 'Medium', info: '6 letters, 7 words' }, hard: { name: 'Hard', info: '6 letters, up to 10 words' }, expert: { name: 'Expert', info: '7 letters, up to 14 words' }, own: { name: 'Your word list', own: true, info: () => { const L = ZOG.list(); return L ? `${L.n ? L.n + ', ' : ''}${many(L.w.length, 'word')}` : 'Soup from this week\'s spelling words'; } } },
  own: lv => lv === 'own' ? ZOG.listKey() : '',
  after: (R, { p, s, good }) => good ? { text: 'What the words mean', show: ['What the words mean', `<dl class="means">${p.words.map(q => q.t).sort().map(w => `<dt>${w}</dt><dd>${told(p, w) || 'Ask somebody, or look it up'}</dd>`).join('')}</dl>${s.x.length ? `<p>Your extra words: ${s.x.slice().sort().join(', ')}.</p>` : ''}`] } : null,
  make, start: p => ({ f: [], x: [], shown: [], mix: p.mix.slice(), say: '' }), won: (p, s) => s.f.length === p.words.length,
  status: (p, s) => s.say || (!s.f.length ? 'Drag through the letters to spell a word.' : `${s.f.length} of ${p.words.length} words found.${s.x.length ? ` And ${many(s.x.length, 'extra word')}.` : ''}`),
  extra: (p, s) => s.x.length ? `Plus ${many(s.x.length, 'extra word')}!` : '',
  hint(p, s) {
    const S = seen(p, s), open = p.words.map((q, i) => ({ q, c: cells(p, q) })).filter((o, i) => !s.f.includes(i)).map(o => ({ ...o, left: o.c.filter(c => !S.has(c)).length })).sort((a, b) => a.left - b.left || a.c.length - b.c.length)[0], i = open.c.findIndex(c => !S.has(c)), L = open.q.t[i].toUpperCase();
    return { text: open.left === open.c.length ? `This word starts with ${L}.` : `The next letter in this word is ${L}.`, aim: open.c[i], look: open.c, label: 'Fill it in', act: s => { s.say = ''; s.shown.push(open.c[i]); settle(p, s); } };
  },
  view(G) {
    const { p, el } = G, W = 10, H = 15.3, n = p.base.length, Z = Math.min(9.7 / p.w, 7.7 / p.h, 1.2), X0 = (W - p.w * Z) / 2, Y0 = .1 + (7.8 - p.h * Z) / 2, CX = 5, CY = 12.1, AT = {}, big = Math.min(1, 7.6 / n); p.words.forEach(q => cells(p, q).forEach((c, i) => { AT[c] = q.t[i]; }));
    let chain = [], tip = null, last = null, old = seen(p, G.s), typed = false; const spot = k => { const a = -Math.PI / 2 + k * 2 * Math.PI / n; return [CX + Math.cos(a) * 1.9, CY + .05 + Math.sin(a) * 1.9]; }, word = () => chain.map(k => p.base[G.s.mix[k]]).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" font-family="Roboto,system-ui,sans-serif" text-anchor="middle"><defs><pattern id="cloth" width="1.2" height="1.2" patternUnits="userSpaceOnUse"><path d="M0 0H.6V.6H0zM.6 .6H1.2V1.2H.6z" fill="#fff" opacity=".22"/></pattern></defs><rect y="8.85" width="${W}" height="6.45" rx=".35" fill="#6cc0b3"/><rect y="8.85" width="${W}" height="6.45" rx=".35" fill="url(#cloth)"/><g class="grid"></g><g transform="translate(${CX} ${CY})">${SOUP}</g><g class="line"></g><g class="stir"><circle cx="${CX}" cy="${CY + .05}" r=".56" fill="#c9601a" opacity=".55"/><path d="M${CX - .27} ${CY - .02}a.29 .29 0 0 1 .5-.12M${CX + .27} ${CY + .12}a.29 .29 0 0 1-.5.12" fill="none" stroke="#fff3d0" stroke-width=".09" stroke-linecap="round"/><path d="M${CX + .1} ${CY - .3}l.2.24-.3.05zM${CX - .1} ${CY + .4}l-.2-.24.3-.05z" fill="#fff3d0"/></g><g class="bits"></g><g class="pill"></g><g class="jar" transform="translate(8.45 13.35)"></g></svg>`;
    const [grid, line, bitsG, pill, jar] = ['.grid', '.line', '.bits', '.pill', '.jar'].map(q => el.querySelector(q));
    const full = () => (G.rec.jar || {}).n || 0, list = () => { const x = G.s.x.slice().sort(), n = JAR - full(); G.hint = null; G.say = { text: `${x.length ? `Your extra words in this bowl: ${x.join(', ')}.` : 'No extra words in this bowl yet. Any real word that isn\'t in the crossword counts.'} ${many(n, 'more word')} and the jar pays a coin.` }; G.draw(); };
    const glass = () => { const k = full(); jar.innerHTML = `<ellipse cx=".62" cy="1.68" rx=".72" ry=".14" fill="#0b3b39" opacity=".2"/><path d="M.16.26H1.08Q1.3.5 1.3.8V1.42Q1.3 1.7 1.02 1.7H.22Q-.06 1.7-.06 1.42V.8Q-.06.5.16.26z" fill="#fff" fill-opacity=".5"/>${k ? `<clipPath id="inside"><path d="M.2.3H1.04Q1.24.54 1.24.8V1.4Q1.24 1.64 1.02 1.64H.22Q0 1.64 0 1.4V.8Q0 .54.2.3z"/></clipPath><rect clip-path="url(#inside)" x="-.1" y="${1.66 - k * 1.2 / JAR}" width="1.5" height="2" fill="#f0862f"/>` : ''}<path d="M.16.26H1.08Q1.3.5 1.3.8V1.42Q1.3 1.7 1.02 1.7H.22Q-.06 1.7-.06 1.42V.8Q-.06.5.16.26z" fill="none" stroke="#0f3d39" stroke-width=".07"/><rect x=".08" y=".02" width="1.08" height=".26" rx=".08" fill="#c93a22"/><text x=".62" y="1.27" font-size=".56" font-weight="800" fill="#0f3d39">${k}/${JAR}</text>`; };
    /** The bowl: the letters, the line through the chosen ones, and the word so far. */
    function bowl() {
      const P = chain.map(spot), w = word().toUpperCase(); line.innerHTML = P.length ? `<path d="M${[...P, ...(tip ? [tip] : [])].map(q => q.map(v => v.toFixed(2)).join(' ')).join('L')}" fill="none" stroke="#c93a22" stroke-width=".34" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>` : '';
      bitsG.innerHTML = G.s.mix.map((i, k) => { const [x, y] = spot(k), on = chain.includes(k); return `<g><circle cx="${x.toFixed(2)}" cy="${(y + .06).toFixed(2)}" r="${.7 * big}" fill="#8a3d0d" opacity=".35"/><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(on ? .74 : .68) * big}" fill="${on ? '#c93a22' : '#fff3d0'}"/><text x="${x.toFixed(2)}" y="${(y + .34 * big).toFixed(2)}" font-size="${.95 * big}" font-weight="800" fill="${on ? '#fff' : '#6b2a0e'}">${p.base[i].toUpperCase()}</text></g>`; }).join('');
      const len = w.length * .62 + .8; pill.innerHTML = w ? `<rect x="${5 - len / 2}" y="7.98" width="${len}" height=".96" rx=".48" fill="#c93a22"/><text x="5" y="8.7" font-size=".68" font-weight="800" letter-spacing=".06" fill="#fff">${w}</text>` : '';
    }
    const near = (x, y, d) => { for (let k = 0; k < n; k++) { const [a, b] = spot(k); if (Math.hypot(x - a, y - b) < d) return k; } return -1; };
    const touch = k => { if (k < 0) return; if (chain.length > 1 && chain[chain.length - 2] === k) chain.pop(); else if (!chain.includes(k)) chain.push(k); };
    function serve() {
      if (typeof G.say === 'object') G.say = null;
      const w = word(), s = G.s, i = p.words.findIndex(q => q.t === w), W = w.toUpperCase(); chain = []; tip = last = null; typed = false; if (w.length < 2) return bowl();
      if (i >= 0 && !s.f.includes(i)) return G.commit(s => { s.say = ''; s.f.push(i); settle(p, s); });
      const good = i < 0 && w.length > 2 && (real(w) || (p.own || []).includes(w)), jarred = good && !s.x.includes(w) ? drop(G.rec, `${G.lv}/${p.num}`, w) : 0, say = w.length < 3 ? 'Words need at least three letters.' : i >= 0 || s.x.includes(w) ? `You already have ${W}.` : good ? jarred > 1 ? `${W} fills the jar. That's a coin for you!` : jarred ? `${W} is an extra word. Into the jar!` : `${W} is an extra word. Nice one!` : `${W} isn't a word we know.`; s.say = say; if (good && !s.x.includes(w)) s.x.push(w); if (jarred) ZOG.move(jar, [{ transform: 'translate(8.45px,13.35px)' }, { transform: 'translate(8.45px,13.1px) rotate(-5deg)' }, { transform: 'translate(8.45px,13.35px)' }], 320); G.draw(); G.live();
      if (i >= 0) cells(p, p.words[i]).forEach((c, k) => { const e = grid.querySelector(`[data-c="${c}"]`); if (e) move(e, [{ transform: 'none' }, { transform: 'translateY(-.18px)' }, { transform: 'none' }], 260, { delay: k * 40 }); });
    }
    const stir = () => { chain = []; G.s.mix = shuffle(Math.random, G.s.mix); G.s.say = ''; G.hint = null; G.draw(); [...bitsG.children].forEach(e => move(e, [{ transformOrigin: `${CX}px ${CY}px`, transform: 'rotate(-150deg)', opacity: .3 }, { transformOrigin: `${CX}px ${CY}px`, transform: 'none', opacity: 1 }], 380, { easing: 'ease-out' })); };
    return {
      w: W, h: H,
      draw() {
        const s = G.s, S = seen(p, s), h = G.hint, fresh = [...S].filter(c => !old.has(c)); old = S;
        grid.innerHTML = Object.keys(AT).map(c => { const x = X0 + c % p.w * Z, y = Y0 + Math.floor(c / p.w) * Z, on = S.has(+c), aim = h && h.aim === +c, look = h && h.look.includes(+c); return `<g data-c="${c}"><rect x="${(x + .04 * Z).toFixed(3)}" y="${(y + .04 * Z).toFixed(3)}" width="${.92 * Z}" height="${.92 * Z}" rx="${.16 * Z}" fill="${aim ? '#ffb52e' : on ? '#fff3d0' : '#ffffff'}" ${on || aim ? '' : 'fill-opacity=".62"'} stroke="${look ? '#c93a22' : on ? '#d9a94e' : '#5aa79b'}" stroke-width="${look ? .08 : .045}"/>${on ? `<text x="${(x + Z / 2).toFixed(3)}" y="${(y + Z * .74).toFixed(3)}" font-size="${(Z * .68).toFixed(3)}" font-weight="800" fill="#5a240c">${AT[c].toUpperCase()}</text>` : ''}</g>`; }).join('');
        fresh.forEach((c, k) => { const e = grid.querySelector(`[data-c="${c}"]`), x = X0 + (c % p.w + .5) * Z, y = Y0 + (Math.floor(c / p.w) + .5) * Z; if (e) move(e, [{ transformOrigin: `${x}px ${y}px`, transform: 'scale(.2)', opacity: 0 }, { transformOrigin: `${x}px ${y}px`, transform: 'scale(1.25)', opacity: 1, offset: .6 }, { transformOrigin: `${x}px ${y}px`, transform: 'none', opacity: 1 }], 320, { delay: k * 55, fill: 'backwards' }); });
        glass(); bowl();
      },
      drag(x, y, x0, y0, first) {
        if (first) { chain = []; typed = false; last = [x0, y0]; touch(near(x0, y0, .95 * big)); if (G.hint || G.s.say) { G.hint = null; G.s.say = ''; G.live(); } }
        const [a, b] = last, k = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / .25)); for (let i = 1; i <= k; i++) touch(near(a + (x - a) * i / k, b + (y - b) * i / k, .66 * big)); last = tip = [x, y]; bowl(); return true; // look along the way too, so a fast finger never skips a letter
      },
      drop() { serve(); },
      tap(x, y) {
        if (x > 8 && y > 13) return list(); if (Math.hypot(x - CX, y - CY) < .8) return stir(); if (chain.length && y > 7.7 && y < 9.1) return serve(); const k = near(x, y, .95 * big); if (k < 0) { chain = []; return bowl(); }
        if (!typed) { chain = []; typed = true; } if (typeof G.say === 'object') G.say = null; if (chain[chain.length - 1] === k) chain.pop(); else touch(k); if (G.hint || G.s.say) { G.hint = null; G.s.say = ''; } G.live(); bowl();
      },
      key(k) {
        if (k === 'Enter') serve(); else if (k === '1') list(); else if (k === ' ') stir(); else if (k === 'Backspace') { chain.pop(); bowl(); } else if (/^[a-z]$/i.test(k)) { typed = true; const i = G.s.mix.findIndex((q, j) => p.base[q] === k.toLowerCase() && !chain.includes(j)); if (i >= 0) chain.push(i); bowl(); } else return false; return true;
      }
    };
  }
});
ZOG.get('alphabroth').parts = { mine, drop, real, fits, cells, LV };
}
