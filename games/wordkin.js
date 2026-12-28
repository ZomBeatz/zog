/* Wordkin: sixteen words at a reunion, four families of four. Find out who belongs together. */
{
const { int, shuffle, range, bits, fitted, many } = ZOG;
/* cross = how many words fit two of the families, tricks = how many families go by something sneakier than a topic, max = mix-ups allowed. */
const LV = {
  easy: { cross: [0, 0], tricks: 0, max: 6, info: 'Four clear topics' }, medium: { cross: [1, 3], tricks: 0, max: 5, info: 'Some words could go two ways' },
  hard: { cross: [2, 6], tricks: 1, max: 4, info: 'One sneaky family' }, expert: { cross: [4, 9], tricks: 2, max: 4, info: 'Two sneaky families, full of lookalikes' }
};
/** How many ways sixteen words split into these four families. fits[i] = the families word i could be in, as bits. Stops at 2. */
function splits(fits) {
  const order = range(16).sort((a, b) => bits(fits[a]) - bits(fits[b])), room = [4, 4, 4, 4]; let n = 0;
  (function go(k) { if (k === 16) { n++; return; } for (let t = 0; t < 4 && n < 2; t++) if (room[t] && fits[order[k]] >> t & 1) { room[t]--; go(k + 1); room[t]++; } })(0); return n;
}
/** The topics for board number num: an eighth of them all, so whatever turns up now is gone for the next seven boards. They're shared out anew every 40 boards. */
function shelf(level, num) { const { list } = ZOG.topics, r = ZOG.rng((Object.keys(LV).indexOf(level) + 1) * 7919 + Math.floor((num - 1) / 40)); return [false, true].flatMap(sly => shuffle(r, range(list.length).filter(i => !!list[i].trick === sly)).filter((_, k) => k % 8 === (num - 1) % 8)); }
/** A reunion of the teacher's own families: four of them, with four words from each. */
function mine(r, num) {
  const L = ZOG.kin(); if (!L) return null; const n = L.f.length, turn = Math.floor(n / 4), lap = Math.floor((num - 1) / turn), four = shuffle(ZOG.rng(n * 911 + lap * 31337), range(n)).slice((num - 1) % turn * 4).slice(0, 4), F = four.map(i => L.f[i]), used = new Set(), w = [], a = [], pick = F.map(([, ...W]) => shuffle(r, W.slice()));
  for (const q of range(4)) { const good = pick[q].filter(x => !used.has(x)).sort((x, y) => F.filter(f => f.slice(1).includes(x)).length - F.filter(f => f.slice(1).includes(y)).length || 0).slice(0, 4); if (good.length < 4) return null; good.forEach(x => { used.add(x); w.push(x); a.push(q); }); }
  const fits = w.map(x => F.reduce((m, f, j) => m | (f.slice(1).includes(x) ? 1 << j : 0), 0)); return { names: F.map(f => f[0]), w, a, o: shuffle(r, range(16)), max: 6, own: 1, ...(splits(fits) !== 1 ? { loose: 1 } : {}) };
}
function make(r, level, _, num = 1) {
  if (level === 'own') return mine(r, num); if (level === 'daily') level = ZOG.dayLevel(num); const V = LV[level], { list, both } = ZOG.topics, all = shelf(level, num), T = [], sly = all.filter(i => list[i].trick), near = i => all.filter(j => both(i, j)); let tries = 0;
  while (T.length < 4) { if (++tries > 60) return null; const trick = T.length < V.tricks, pool = T.length && V.cross[0] ? near(T[int(r, T.length)]) : null, i = trick ? sly[int(r, sly.length)] : pool && pool.length && r() < .85 ? pool[int(r, pool.length)] : all[int(r, all.length)]; if (!!list[i].trick !== trick || T.includes(i) || !V.cross[1] && T.some(t => both(t, i))) continue; T.push(i); }
  shuffle(r, T); const L = T.map(i => list[i]), used = new Set(), w = [], a = [], other = (x, t) => L.some((u, j) => j !== t && u.has.has(x)); let want = V.cross[0] + int(r, V.cross[1] - V.cross[0] + 1);
  for (const q of range(4)) { // the words that could go two ways come first, shared out between the families
    const all = shuffle(r, L[q].words.slice()).filter(x => !used.has(x)), two = all.filter(x => other(x, q)), one = all.filter(x => !other(x, q)), n = Math.min(two.length, 3, Math.max(0, Math.ceil(want / (4 - q)))), mine = [...two.slice(0, n), ...one].slice(0, 4); if (mine.length < 4) return null; want -= mine.filter(x => two.includes(x)).length; mine.forEach(x => { used.add(x); w.push(x); a.push(q); });
  }
  const fits = w.map(x => L.reduce((m, u, j) => m | (u.has.has(x) ? 1 << j : 0), 0)), cross = fits.filter(m => bits(m) > 1).length; if (cross < V.cross[0] || cross > V.cross[1] || splits(fits) !== 1) return null;
  if (list.some((u, i) => !T.includes(i) && w.filter(x => u.has.has(x)).length > 3)) return null; // a fifth family would be no fun
  return { names: L.map(u => u.name), w, a, o: shuffle(r, range(16)), max: V.max };
}
const team = (p, t) => range(16).filter(i => p.a[i] === t), word = (p, i) => p.w[i];
function seat(p, s, t) { s.found.push(t); s.sel = []; s.o = s.o.filter(i => p.a[i] !== t); if (s.found.length === 3) s.found.push([0, 1, 2, 3].find(t => !s.found.includes(t))); if (s.found.length === 4) s.o = []; }
/** After a family is seated: three things those words could have in common, and one is right. */
function reasons(p, t) {
  const r = ZOG.rng(p.num * 97 + t * 13 + 5), W = team(p, t).map(i => word(p, i)), own = p.own ? (ZOG.kin() || { f: [] }).f.map(f => f[0]) : [], pool = [...shuffle(r, own.slice()), ...shuffle(r, ZOG.topics.list.filter(u => p.own || !W.some(x => u.has.has(x))).slice()).map(u => u.name)].filter(n => !p.names.includes(n)); return shuffle(r, [p.names[t], pool[0], pool[1]]);
}
function ask(p, s) {
  (s.log = s.log || []).push(s.sel.map(i => p.a[i]));
  const key = s.sel.slice().sort((a, b) => a - b).join(), n = Math.max(...range(4).map(t => s.sel.filter(i => p.a[i] === t).length));
  if (n === 4) { const t = p.a[s.sel[0]]; seat(p, s, t); s.msg = `That's a family: ${p.names[t]}.`; return true; }
  if (s.past.includes(key)) { s.msg = 'You already tried those four together.'; return false; } s.past.push(key); s.bad++; const left = p.max - s.bad; s.msg = `${n === 3 ? 'So close! Three of them are related.' : 'Those four aren\'t a family.'} ${left ? many(left, 'mix-up') + ' left.' : ''}`; return false;
}
/* Each family's own color, and a face for its portrait. */
const KIN = [['#ffd35a', '#4a3200'], ['#8fd6a4', '#0f3d22'], ['#9ec5ff', '#122c5c'], ['#f5a3c7', '#54102f']];
const face = (x, y, z, q) => `<g transform="translate(${x} ${y}) scale(${z})"><circle r=".5" fill="#fff6e8"/><path d="${['M-.52-.12Q-.5-.62 0-.62T.52-.12Q.2-.4-.52-.12z', 'M-.62-.2H.62V-.32H.36Q.34-.78 0-.78T-.36-.32H-.62z', 'M-.5-.1Q-.72.5-.5.6L-.4 0Q0-.36.4 0L.5.6Q.72.5.5-.1 .4-.62 0-.62T-.5-.1z', 'M-.46-.2L0-.92.46-.2Q0-.4-.46-.2z'][q]}" fill="${KIN[q][1]}"/><circle cx="-.17" cy="0" r=".06" fill="#2b1a33"/><circle cx=".17" cy="0" r=".06" fill="#2b1a33"/><path d="M-.18.17Q0 .36.18.17" fill="none" stroke="#2b1a33" stroke-width=".07" stroke-linecap="round"/></g>`;

ZOG.add({
  id: 'wordkin', name: 'Wordkin', kind: 'Word groups', unit: 'reunion', noUndo: true,
  keys: 'Arrow keys move between the words, and Enter or Space picks one. With four picked, Enter seats them, and Space still lets one go.',
  goal: 'Sixteen words turned up at the reunion and nobody remembers who\'s related. Sort them into four families of four.',
  theme: { bg: '#f1dcf3', rise: '#e2c1e6', line: '#b583bd', text: '#3a1642', dim: '#694473', hot: '#7b1fa2', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#cf9ad8"/><path d="M0 0H120V14Q110 24 100 14T80 14T60 14T40 14T20 14T0 14z" fill="#b476c0"/>${range(4).map(q => `<rect x="${7 + q % 2 * 55}" y="${28 + (q >> 1) * 30}" width="51" height="25" rx="5" fill="${KIN[q][0]}"/>${face(22 + q % 2 * 55, 42 + (q >> 1) * 30, 15, q)}<path d="M${35 + q % 2 * 55} ${37 + (q >> 1) * 30}h16M${35 + q % 2 * 55} ${45 + (q >> 1) * 30}h11" stroke="${KIN[q][1]}" stroke-width="4" stroke-linecap="round"/>`).join('')}`,
  rules: ['Tap four words that belong together, then tap <b>Seat them</b>.', 'A family can be a topic, like <b>Birds</b>. On Hard and Expert some are sneakier: words that all go before BALL, say, or words that hide a number.', 'Watch out for words that could go two ways. There\'s only one way to make four full families.', 'Each wrong guess is a mix-up, and too many end the reunion. The dots show how many you have left.', '<b>Say what each family has in common</b> asks you that after each one you seat. In school mode it\'s on.', 'With <b>Your families</b> you type in the groups yourself, for a class or a friend.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.info }]).concat([['daily', ZOG.daily('Daily reunion')], ['own', { name: 'Your families', own: 'kin', info: () => { const L = ZOG.kin(); return L ? `${L.n ? L.n + ', ' : ''}${many(L.f.length, 'family')}` : 'Type in groups for a class or a friend'; } }]])),
  make, options: [{ key: 'why', label: 'Say what each family has in common', def: false, school: true }], own: lv => lv === 'own' ? ZOG.kinKey() : '',
  share: (p, s, good) => `${good ? (s.bad ? many(s.bad, 'mix-up') : 'Not a single mix-up') : 'Too many mix-ups'}${s.help ? `, ${many(s.help, 'hint')}` : ''}\n${(s.log || []).map(g => g.map(t => ['\u{1F7E8}', '\u{1F7E9}', '\u{1F7E6}', '\u{1F7EA}'][t]).join('')).join('\n')}`,
  start: p => ({ o: p.o.slice(), sel: [], found: [], past: [], bad: 0, msg: '', help: 0 }),
  won: (p, s) => s.found.length === 4 && !(s.ask || []).length, lost: (p, s) => s.bad >= p.max && s.found.length < 4 && 'Too many mix-ups, so everyone went home. Here\'s who was related.',
  rate: (p, s, lv) => [s.bad || s.help ? s.bad + (s.help || 0) < 3 ? 2 : 1 : 3, 'No mix-ups and no hints gets you all three stars.'],
  extra: (p, s) => `${s.bad ? `All seated with ${many(s.bad, 'mix-up')}${s.help ? ` and ${many(s.help, 'hint')}` : ''}` : `All seated without a single mix-up${s.help ? `, and with ${many(s.help, 'hint')}` : ''}`}.`,
  status: (p, s) => (s.ask || []).length ? s.msg || `What do ${team(p, s.ask[0]).map(i => word(p, i)).join(', ').replace(/, (?=[^,]*$)/, ' and ')} have in common?` : s.msg || (s.sel.length === 4 ? 'Are those four a family?' : 'Tap four words that belong together.'),
  hint(p, s) {
    if ((s.ask || []).length) return { text: `The answer is \u201c${p.names[s.ask[0]]}\u201d.`, label: 'Pick it', act: s => { s.help++; s.ask.shift(); s.msg = ''; } };
    const plain = t => ZOG.topics.list.some(u => u.name === p.names[t] && u.trick) ? 1 : 0, t = range(4).filter(t => !s.found.includes(t)).sort((a, b) => plain(a) - plain(b))[0], [a, b] = team(p, t).map(i => word(p, i));
    return { text: `One of the families is “${p.names[t]}”. ${a} and ${b} are both in it.`, label: 'Seat that family', act: s => { s.help++; seat(p, s, t); s.msg = `That's a family: ${p.names[t]}.`; } };
  },
  view(G) {
    const { p, el, pad } = G, TW = 2.38, TH = 1.7, GAP = .16, W = 10, H = 4 * TH + 3 * GAP + .85, X = c => c * (TW + GAP), Y = r => r * (TH + GAP); let shown = -1;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" font-weight="800" text-anchor="middle"></svg>`; const svg = el.firstChild;
    pad.innerHTML = '<div class="helpers"><button class="key">Shuffle</button><button class="key">Unpick</button><button class="key">Seat them</button></div>'; const helpers = pad.firstChild, [mix, none, go] = pad.querySelectorAll('button'), say = document.createElement('div'); say.className = 'says'; pad.append(say); if (!G.won && (G.s.ask || []).length && !G.opt('why')) G.s.ask = [];
    const act = fn => { if (G.won) return; G.hint = null; const n = G.s.found.length; fn(G.s); if (G.s.found.length > n && G.opt('why')) { G.s.ask = G.s.found.slice(n); G.s.msg = ''; } G.check(); };
    const because = (b, name) => act(s => { const t = s.ask[0]; if (p.names[t] === name) { s.ask.shift(); s.msg = s.ask.length ? '' : s.found.length < 4 ? `That's right: ${name}.` : ''; } else { s.msg = `Not that one. Look at ${word(p, team(p, t)[0])} and ${word(p, team(p, t)[1])} again.`; ZOG.shake(b); } });
    mix.onclick = () => act(s => { shuffle(Math.random, s.o); s.msg = ''; }); none.onclick = () => act(s => { s.sel = []; s.msg = ''; }); go.onclick = () => act(s => { if (s.sel.length === 4 && !ask(p, s)) ZOG.shake(el); });
    return {
      w: W, h: H, cursor: () => ({ cols: 4, rows: G.won ? 0 : Math.ceil(G.s.o.length / 4), x: 0, y: G.s.found.length * (TH + GAP), cw: TW + GAP, ch: TH + GAP, gw: TW, gh: TH }),
      draw() {
        const s = G.s, asks = !G.won && (s.ask || []).length ? s.ask : [], end = G.won && s.found.length < 4 ? [0, 1, 2, 3].filter(t => !s.found.includes(t)) : [], rows = [...s.found, ...end], left = end.length ? [] : s.o;
        svg.innerHTML = rows.map((t, r) => { const L = team(p, t).map(i => word(p, i)).join(', '), [bg, ink] = KIN[t]; return `<g class="fam" ${end.includes(t) ? 'opacity=".72"' : ''}><rect y="${Y(r)}" width="${W}" height="${TH}" rx=".24" fill="${bg}"/>${face(.92, Y(r) + .98, .95, t)}<text x="5.7" y="${Y(r) + .74}" font-size="${fitted(asks.includes(t) ? '?' : p.names[t], 7.6, .6)}" fill="${ink}">${asks.includes(t) ? '?' : p.names[t]}</text><text x="5.7" y="${Y(r) + 1.3}" font-size="${fitted(L, 7.9, .4)}" font-weight="600" fill="${ink}">${L}</text></g>`; }).join('')
          + left.map((i, k) => { const x = X(k % 4), y = Y(rows.length + (k >> 2)), on = s.sel.includes(i); return `<g transform="translate(${x} ${y})"><rect width="${TW}" height="${TH}" rx=".24" fill="${on ? '#7b1fa2' : '#fffaf4'}"/><path d="M0 .4V.24A.24.24 0 0 1 .24 0H${TW - .24}A.24.24 0 0 1 ${TW} .24V.4z" fill="${on ? '#5a1278' : '#b583bd'}"/><circle cx="${TW / 2}" cy=".2" r=".09" fill="${on ? '#f1dcf3' : '#fffaf4'}"/><text x="${TW / 2}" y="${TH / 2 + .37}" font-size="${fitted(word(p, i), TW - .22, .54)}" fill="${on ? '#ffffff' : '#3a1642'}">${word(p, i)}</text></g>`; }).join('')
          + range(p.max).map(k => `<circle cx="${W / 2 + (k - (p.max - 1) / 2) * .52}" cy="${H - .28}" r=".17" fill="${k < p.max - s.bad ? '#7b1fa2' : 'none'}" stroke="#7b1fa2" stroke-width=".05"/>`).join('');
        if (shown >= 0 && rows.length > shown) [...svg.querySelectorAll('.fam')].slice(shown).forEach(g => ZOG.move(g, [{ opacity: 0, transform: 'translateY(.5px)' }, { opacity: 1, transform: 'none' }], 260)); shown = rows.length;
        helpers.hidden = asks.length > 0; const now = asks.length ? asks[0] + '' : ''; if (say.dataset.t !== now) { say.dataset.t = now; say.innerHTML = ''; if (now) reasons(p, asks[0]).forEach(n => { const b = document.createElement('button'); b.className = 'key'; b.textContent = n; b.onclick = () => because(b, n); say.append(b); }); }
        go.disabled = G.won || s.sel.length < 4; go.classList.toggle('on', !go.disabled); none.disabled = G.won || !s.sel.length; mix.disabled = G.won;
      },
      key(k) { if ((G.s.ask || []).length && !G.won) { const b = say.children[+k - 1]; if (b) { b.click(); return true; } return false; } if (k !== 'Enter' || G.s.sel.length < 4) return false; go.click(); return true; },
      tap(x, y) { if ((G.s.ask || []).length) return; const s = G.s, r = Math.floor(y / (TH + GAP)) - s.found.length, k = r * 4 + Math.floor(x / (TW + GAP)), i = r >= 0 && x < W ? s.o[k] : undefined; if (i === undefined) return; act(s => { s.msg = ''; if (s.sel.includes(i)) s.sel = s.sel.filter(j => j !== i); else if (s.sel.length < 4) s.sel.push(i); else s.msg = 'That\'s already four. Tap one to let it go.'; }); }
    };
  }
});
ZOG.get('wordkin').parts = { mine, reasons, splits, team, seat, ask };
}
