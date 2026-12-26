/* Vaultword: crack the safe by guessing its secret word. */
{
const { rng, shuffle, range } = ZOG;
const LV = {
  easy:   { n: 4, tries: 7, info: '4 letters, 7 tries' },
  medium: { n: 5, tries: 6, info: '5 letters, 6 tries' },
  hard:   { n: 6, tries: 6, info: '6 letters, 6 tries' },
  expert: { n: 5, tries: 6, strict: true, info: '5 letters, and you must use every clue' }
};
const real = w => { const s = ZOG.words.ok[w.length]; for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) if (i % w.length === 0) return true; return false; };
/** 2 right place, 1 elsewhere in the word, 0 not (or no more) in it. */
function score(word, guess) {
  const left = {}, out = Array(word.length).fill(0);
  [...word].forEach((c, i) => { if (guess[i] === c) out[i] = 2; else left[c] = (left[c] || 0) + 1; });
  [...guess].forEach((c, i) => { if (!out[i] && left[c]) { out[i] = 1; left[c]--; } });
  return out;
}
/** On Expert, why a guess ignores a clue, or ''. */
function ignores(p, s, w) {
  for (const g of s.g) {
    const k = score(p.word, g), need = {};
    for (let i = 0; i < w.length; i++) { if (k[i] === 2 && w[i] !== g[i]) return `Letter ${i + 1} has to be ${g[i].toUpperCase()}.`; if (k[i]) need[g[i]] = (need[g[i]] || 0) + 1; }
    for (const c in need) if (w.split(c).length - 1 < need[c]) return `Your guess has to use ${c.toUpperCase()}${need[c] > 1 ? ' ' + need[c] + ' times' : ''}.`;
  }
  return '';
}
function enter(p, s) {
  const w = s.cur;
  s.msg = w.length < p.n ? 'Not enough letters.' : s.g.includes(w) ? "You've already tried that." : !real(w) ? "That word isn't in the book." : p.strict ? ignores(p, s, w) : '';
  if (!s.msg) { s.g.push(w); s.cur = ''; }
}
const ROWS = ['qwertyuiop', 'asdfghjkl', '⏎zxcvbnm⌫'], F = 'font-family="Roboto,system-ui,sans-serif" font-weight="800" text-anchor="middle"';

ZOG.add({
  id: 'vaultword', name: 'Vaultword', kind: 'Guess the word', noUndo: true,
  goal: 'Guess the secret word to open the safe. Solid brass means a letter is in the right place. A brass ring means it belongs somewhere else.',
  theme: { bg: '#2b2a28', rise: '#45433e', line: '#625e56', text: '#f8eed8', dim: '#c9bda3', hot: '#e9b949', ink: '#2b2a28' },
  art: `<rect width="120" height="90" fill="#55524b"/><rect x="8" y="6" width="104" height="78" rx="8" fill="#3a3833" stroke="#7d786c" stroke-width="3"/><circle cx="60" cy="34" r="21" fill="#e9b949"/><circle cx="60" cy="34" r="15" fill="#2b2a28"/><path d="M60 34L69 25M60 13v5M60 50v5M39 34h5M76 34h5M45 19l3.500 3.500M75 49l-3.500-3.500M75 19l-3.500 3.500M45 49l3.500-3.500" stroke="#f8eed8" stroke-width="2.500" stroke-linecap="round"/><circle cx="60" cy="34" r="4" fill="#f8eed8"/><g ${F} font-size="13"><rect x="22" y="61" width="17" height="17" rx="4" fill="#e9b949"/><text x="30.500" y="74.500" fill="#2b2a28">S</text><rect x="42" y="61" width="17" height="17" rx="4" fill="#2b2a28"/><circle cx="50.500" cy="69.500" r="7.500" fill="none" stroke="#e9b949" stroke-width="2"/><text x="50.500" y="74" font-size="11" fill="#f8eed8">A</text><rect x="62" y="61" width="17" height="17" rx="4" fill="#2b2a28"/><text x="70.500" y="74.500" fill="#8d877a">F</text><rect x="82" y="61" width="17" height="17" rx="4" fill="#e9b949"/><text x="90.500" y="74.500" fill="#2b2a28">E</text></g>`.replace(/\.500/g, '.5'),
  keys: 'Just type, and press Enter.',
  rules: ["Type a word and press Enter. Only real words count as a try.", "Solid brass: the letter is in the right place.", "Brass ring: the letter is in the word, but somewhere else.", "Dark: the letter isn't in the word, or you've already found every copy of it.", "On Expert, each guess has to use everything you've learned so far."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.info }])),
  make(r, level, breathe, num) { // walks a shuffled list, so words only repeat once all have been used
    const L = LV[level], a = ZOG.words.answers[L.n].split(' '), lap = Math.floor((num - 1) / a.length);
    const seed = (level.charCodeAt(0) * 7919 + level.length) + L.n * 104729 + lap * 31337, list = shuffle(rng(seed), a);
    return { n: L.n, max: L.tries, strict: !!L.strict, word: list[(num - 1) % a.length] };
  },
  start: () => ({ g: [], cur: '', shown: [], msg: '' }),
  won: (p, s) => s.g[s.g.length - 1] === p.word,
  lost: (p, s) => s.g.length >= p.max && !(s.g[s.g.length - 1] === p.word) && `The safe stays shut. The word was ${p.word.toUpperCase()}.`,
  extra: (p, s) => `Cracked in ${s.g.length} ${s.g.length === 1 ? 'try' : 'tries'}${s.shown.length ? ` with ${s.shown.length} ${s.shown.length === 1 ? 'hint' : 'hints'}` : ''}.`,
  status: (p, s) => s.msg || (s.g.length ? `${p.max - s.g.length} ${p.max - s.g.length === 1 ? 'try' : 'tries'} left` : `Guess a ${p.n}-letter word.`),
  hint(p, s) {
    const known = new Set(s.shown); s.g.forEach(g => score(p.word, g).forEach((k, i) => { if (k === 2) known.add(i); }));
    const i = range(p.n).find(i => !known.has(i));
    if (i === undefined) return { text: 'You know every letter now.', label: 'Enter the word', act: s => { s.cur = p.word; enter(p, s); } };
    return { text: 'Want to hear one tumbler click? This shows you one letter.', label: 'Show a letter', act: s => { s.shown.push(i); s.msg = `Letter ${i + 1} is ${p.word[i].toUpperCase()}.`; } };
  },
  view(G) {
    const { p, el, pad } = G, n = p.n, h = p.max;
    el.innerHTML = `<svg viewBox="-.1 -.1 ${n + .2} ${h + .2}"></svg>`; const svg = el.firstChild;
    pad.innerHTML = ROWS.map(r => `<div class="keys">${[...r].map(c => `<button class="key" data-k="${c}" ${c === '⏎' ? 'aria-label="Enter"' : c === '⌫' ? 'aria-label="Delete"' : ''}>${c === '⏎' ? 'Enter' : c.toUpperCase()}</button>`).join('')}</div>`).join('');
    let seen = G.s.g.length;
    const press = k => {
      if (G.won) return;
      G.commit(s => {
        if (k === '⏎') enter(p, s); else { s.msg = ''; if (k === '⌫') s.cur = s.cur.slice(0, -1); else if (s.cur.length < n) s.cur += k; }
      });
    };
    pad.onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
    const cell = (x, y, c, k, ghost, fresh) => `<g transform="translate(${x + .5} ${y + .5})"><g ${fresh ? `class="pop" style="animation-delay:${x * 90}ms;animation-fill-mode:backwards"` : ''}><rect x="-.45" y="-.45" width=".9" height=".9" rx=".16" fill="${k === 2 ? '#e9b949' : k === undefined ? '#383631' : '#1c1b1a'}" stroke="${k === undefined ? '#625e56' : 'none'}" stroke-width=".03"/>${k === 1 ? '<circle r=".37" fill="none" stroke="#e9b949" stroke-width=".07"/>' : ''}${c ? `<text y=".2" font-size="${k === 1 ? .48 : .56}" ${F} fill="${ghost ? '#a8842f' : k === 2 ? '#2b2a28' : k === 0 ? '#8d877a' : '#f8eed8'}">${c.toUpperCase()}</text>` : ''}</g></g>`;
    return {
      w: n + .2, h: h + .2,
      draw() {
        const s = G.s; let o = ''; const best = {};
        for (let y = 0; y < h; y++) {
          const g = s.g[y], k = g && score(p.word, g);
          for (let x = 0; x < n; x++) {
            if (g) { o += cell(x, y, g[x], k[x], false, y >= seen); best[g[x]] = Math.max(best[g[x]] || 0, k[x]); }
            else if (y === s.g.length && !G.won) { const c = s.cur[x]; o += cell(x, y, c || (s.shown.includes(x) ? p.word[x] : ''), undefined, !c); } else o += cell(x, y, '');
          }
        }
        seen = s.g.length; svg.innerHTML = o;
        pad.querySelectorAll('button').forEach(b => { const v = best[b.dataset.k]; b.className = 'key' + (v === undefined ? '' : ' k' + v); b.disabled = G.won; });
      },
      key(k) { if (/^[a-z]$/i.test(k)) press(k.toLowerCase()); else if (k === 'Enter') press('⏎'); else if (k === 'Backspace') press('⌫'); else return false; return true; }
    };
  }
});
ZOG.get('vaultword').parts = { score, real, ignores };
}
