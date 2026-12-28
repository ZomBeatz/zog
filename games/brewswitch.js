/* Brewswitch: sort each ingredient into the right jar by color, shape or number, while the rule keeps changing. */
{
const { int, shuffle, range, many } = ZOG, W = 10, H = 9.7, NAMES = ['Color', 'Shape', 'Number'];
/* rules = 0 color, 1 shape, 2 number; time = seconds per card (first, last); run = how many cards a rule lasts */
const LV = {
  practice: { rules: [0, 1], jars: 3, cards: 15, time: [0, 0], run: [3, 5], lives: 3, calm: 1 },
  easy:   { rules: [0, 1], jars: 3, cards: 24, time: [4.5, 3.6], run: [4, 6], lives: 4 },
  medium: { rules: [0, 1, 2], jars: 4, cards: 30, time: [3.8, 3], run: [3, 5], lives: 5 },
  hard:   { rules: [0, 1, 2], jars: 4, cards: 36, time: [2.7, 1.9], run: [1, 3], lives: 5 },
  expert: { rules: [0, 1, 2], jars: 4, cards: 40, time: [3.7, 2.8], run: [4, 6], lives: 5, secret: 1 },
  endless: { rules: [0, 1, 2], jars: 4, cards: 200, time: [4, 1.2], run: [2, 5], lives: 3, endless: 1 },
  duo: { rules: [0, 1, 2], jars: 4, cards: 21, time: [9, 9], run: [2, 4], lives: 1, duo: 1 }
};
const SLOW = 1.5;
/** Jars that differ in every way, and cards where each rule points at a different jar, so the wrong rule is never right by luck. A card is [jar by color, jar by shape, jar by number, rule]. */
async function make(r, level) {
  const L = LV[level], J = L.jars, cs = shuffle(r, range(4)), ss = shuffle(r, range(4)), ns = shuffle(r, range(J)), cards = []; let rule = -1, left = 0;
  while (cards.length < L.cards) {
    if (!left) { const can = L.rules.filter(v => v !== rule); rule = can[int(r, can.length)]; left = L.run[0] + int(r, L.run[1] - L.run[0] + 1); }
    const a = int(r, J), b = int(r, J), c = int(r, J), z = cards[cards.length - 1]; if (a === b || L.rules.length > 2 && (c === a || c === b) || z && z[0] === a && z[1] === b && z[2] === c) continue;
    cards.push([a, b, c, rule]); left--;
  }
  return { jars: range(J).map(i => [cs[i], ss[i], ns[i] + 1]), cards, time: L.time, rules: L.rules, lives: L.lives, secret: L.secret || 0, endless: L.endless || 0, ...(L.calm ? { calm: 1 } : {}), ...(L.duo ? { duo: 1 } : {}) };
}
/* State: i = card, t = seconds on it, wait = pause after an answer, lit = potions left, got = sorted, no = rules it can't be (secret rules only), sure = you've found the rule, res = last answer (1 right, 2 a fair guess, -1 wrong, -2 too slow), pick = jar you chose, log = how each card went: [rule, first card of a new rule, right or not, seconds].
   For two players, sc = points, out = who picked wrong on this card, by = who was right. */
const start = p => ({ i: 0, t: 0, wait: 0, lit: p.lives, got: 0, no: [], sure: 0, res: 0, pick: -1, log: [], ...(p.duo ? { sc: [0, 0], out: [0, 0], by: -1 } : {}) });
const note = (p, s, ok) => { if (s.log && s.log.length < 400) s.log.push([p.cards[s.i][3], fresh(p, s.i) && s.i ? 1 : 0, ok, Math.round(s.t * 10) / 10]); };
const done = (p, s) => s.lit <= 0 || s.i >= p.cards.length;
const fresh = (p, i) => !i || p.cards[i][3] !== p.cards[i - 1][3];
/** Seconds for this card. A new rule comes with a little extra. */
const limit = (p, i) => p.duo || p.calm ? p.time[0] : (p.endless ? Math.max(p.time[1], p.time[0] - i * .03) : p.time[0] + (p.time[1] - p.time[0]) * i / (p.cards.length - 1)) + (fresh(p, i) ? p.secret ? 1 : .5 : 0);
function press(p, s, k) {
  if (done(p, s) || s.wait > 0) return 0; const card = p.cards[s.i]; s.pick = k;
  if (k === card[card[3]]) { note(p, s, 1); s.got++; s.sure = 1; s.wait = .22; return s.res = 1; }
  const guess = p.secret && !s.sure ? p.rules.find(q => !s.no.includes(q) && card[q] === k) : undefined; if (guess !== undefined) { s.no.push(guess); s.wait = .8; return s.res = 2; } // a guess that made sense is free
  note(p, s, 0); if (!p.calm) s.lit--; s.wait = p.calm ? 2.6 : 1.5; return s.res = -1;
}
/** Two players: w = who picked jar k. The first right one gets a point, and after a wrong one you sit out until the next card. */
function snap(p, s, w, k) {
  if (done(p, s) || s.wait > 0 || s.out[w]) return 0; const card = p.cards[s.i]; if (k === card[card[3]]) { s.sc[w]++; s.by = w; s.wait = 1; return s.res = 1; }
  s.out[w] = 1; if (s.out[1 - w]) { s.res = -1; s.wait = 1.6; } return -1;
}
/** Which way the picked jar was like the card, if any. */
const like = (p, s) => { const c = p.cards[s.i], q = p.rules.find(q => q !== c[3] && c[q] === s.pick); return q === undefined ? '' : NAMES[q].toLowerCase(); };
/** How a game went, in words: which rule was the quickest, and where the slips were. */
function recap(p, s) {
  const L = s.log || [], bad = L.filter(e => !e[2]), out = []; if (L.length < 6 || p.duo) return ''; const mean = p.rules.map(q => { const A = L.filter(e => e[0] === q && e[2]); return [NAMES[q], A.reduce((a, e) => a + e[3], 0) / A.length, A.length]; }).filter(e => e[2] > 2).sort((a, b) => a[1] - b[1]), sec = v => `${v.toFixed(1)} seconds`;
  if (mean.length > 1 && mean[mean.length - 1][1] - mean[0][1] > .15) out.push(`You were quickest on ${mean[0][0]}, ${sec(mean[0][1])} a card. ${mean[mean.length - 1][0]} took you ${sec(mean[mean.length - 1][1])}.`); else if (mean.length) out.push(`You took ${sec(mean.reduce((a, e) => a + e[1] * e[2], 0) / mean.reduce((a, e) => a + e[2], 0))} a card.`);
  if (bad.length) { const first = bad.filter(e => e[1]).length, many2 = (n, all) => n < all ? `${n} of your ${all} slips` : all === 2 ? 'Both of your slips' : `All ${all} of your slips`, by = p.rules.map(q => [NAMES[q], bad.filter(e => e[0] === q).length]).sort((a, b) => b[1] - a[1]), all = bad.length; out.push(first * 2 >= all && first ? all === 1 ? 'Your slip came on the first card after the rule changed.' : `${many2(first, all)} came on the first card after the rule changed.` : all === 1 ? `Your one slip was on ${by[0][0]}.` : by[0][1] * 2 > all ? `${many2(by[0][1], all)} were on ${by[0][0]}.` : 'Your slips were spread out over the rules.'); }
  return out.join(' ');
}
/** Move time along. Returns true when something new happens. */
function tick(p, s, dt) {
  if (done(p, s)) return false;
  if (s.wait > 0) { s.wait -= dt; if (s.wait > 0) return false; s.wait = 0; s.t = 0; s.res = 0; s.pick = -1; s.i++; if (p.duo) { s.out = [0, 0]; s.by = -1; } if (s.i < p.cards.length && fresh(p, s.i)) { s.no = [p.cards[s.i - 1][3]]; s.sure = 0; } return true; }
  s.t += dt; if (p.calm || s.t < limit(p, s.i)) return false; if (!p.duo) { note(p, s, 0); s.lit--; } s.res = -2; s.wait = p.duo ? 1.6 : 1; return true;
}

const COLORS = ['#e23b3b', '#ffc72e', '#2f7df0', '#2a2233'], CN = ['red', 'yellow', 'blue', 'black'], SN = ['mushroom', 'bone', 'star', 'drop'];
const STAR = range(10).map(i => { const a = Math.PI * (i / 5 - .5), q = i % 2 ? .25 : .57; return (Math.cos(a) * q).toFixed(3) + ' ' + (Math.sin(a) * q).toFixed(3); }).join('L');
const SHAPES = ['M-.17 0H.17L.23.5H-.23zM-.55.04C-.55-.72.55-.72.55.04z', 'M-.3-.12H.3A.19.19 0 1 1 .53 0 .19.19 0 1 1 .3.12H-.3A.19.19 0 1 1-.53 0 .19.19 0 1 1-.3-.12z', `M${STAR}z`, 'M0-.6C.3-.2.43-.02.43.15A.43.43 0 0 1-.43.15C-.43-.02-.3-.2 0-.6z'];
const SPOTS = [[], [[0, 0]], [[-.62, 0], [.62, 0]], [[0, -.6], [-.62, .55], [.62, .55]], [[-.62, -.6], [.62, -.6], [-.62, .6], [.62, .6]]];
/* Every color has its own little mark as well, so nobody has to tell them apart by color alone. */
const DASH = ['', 'M-.13-.13V.13M.13-.13V.13', 'M-.12 0a.12.12 0 1 0 .24 0a.12.12 0 1 0-.24 0z', 'M-.12-.12L.12.12M.12-.12L-.12.12'], dash = (c, y = 0) => DASH[c] ? `<path d="${DASH[c]}" transform="translate(0 ${y})" fill="none" stroke="${c === 1 ? '#33220a' : '#fff'}" stroke-width=".08" stroke-linecap="round"/>` : '';
const things = (c, sh, n, k) => SPOTS[n].map(([x, y]) => `<g transform="translate(${(x * k).toFixed(2)} ${(y * k).toFixed(2)}) scale(${(k * (n === 1 ? 1.2 : sh === 1 ? .8 : .95)).toFixed(2)})"><path d="${SHAPES[sh]}" fill="${COLORS[c]}" stroke="#33220a" stroke-width=".07" stroke-linejoin="round"/>${dash(c, [-.25, 0, .03, .12][sh])}</g>`).join('');
const FLASK = on => `<path d="M-.14-.5H.14V-.16L.42.36Q.46.5.32.5H-.32Q-.46.5-.42.36L-.14-.16z" fill="${on ? '#12a08a' : 'none'}" stroke="#33220a" stroke-width=".08" stroke-linejoin="round" ${on ? '' : 'opacity=".4"'}/>`;
const ICON = ['<circle cx="-.42" r=".32" fill="#e23b3b"/><circle cx="0" r=".32" fill="#ffc72e"/><circle cx=".42" r=".32" fill="#2f7df0"/><path d="M-.08-.13V.13M.08-.13V.13" stroke="#33220a" stroke-width=".07"/><circle cx=".42" r=".12" fill="none" stroke="#fff" stroke-width=".07"/>', `<path transform="translate(-.38 0) scale(.75)" d="${SHAPES[2]}" fill="#fff"/><path transform="translate(.4 0) scale(.75)" d="${SHAPES[3]}" fill="#fff"/>`, '<text y=".3" font-size=".85" font-weight="800" text-anchor="middle" fill="#fff">123</text>'];

/* Two players on one screen. On a phone that lies between them, the second one's jars are at the top and upside down. On a computer they sit side by side, each with keys of their own. */
const KEYS = [['a', 's', 'd', 'f'], ['j', 'k', 'l', ';']], jar = ([x, y, z], k) => `<rect x="-.85" y="-1.58" width="1.7" height=".34" rx=".12" fill="#8a5a1c"/><rect x="-1.15" y="-1.24" width="2.3" height="2.7" rx=".4" fill="#fffaf0" stroke="#33220a" stroke-width=".08"/><g transform="translate(0 .12)">${things(x, y, z, .82)}</g>${k ? `<circle cx=".95" cy="1.3" r=".42" fill="#33220a"/><text x=".95" y="1.47" font-size=".5" font-weight="700" text-anchor="middle" fill="#fff">${k.toUpperCase()}</text>` : ''}`;
function table(G) {
  const { p, el } = G, side = ZOG.mouse() || G.tall && G.tall < .82, W2 = side ? 20.6 : 10, H2 = side ? 9.6 : 14.6, z = side ? .94 : .98, step1 = side ? 2.36 : 2.44; let shown = '';
  // where each jar is: [x, y, turned around]
  const at = w => p.jars.map((_, j) => side ? [(w ? W2 - 5 : 5) + (j - 1.5) * step1 * .98, 7.5, 0] : w ? [5 - (j - 1.5) * step1, 1.72, 1] : [5 + (j - 1.5) * step1, H2 - 1.72, 0]), AT = [at(0), at(1)], mid = side ? [W2 / 2, 3.05] : [5, H2 / 2];
  el.innerHTML = `<svg viewBox="0 0 ${W2} ${H2}"><g class="signs"></g><g class="card"></g>${[0, 1].map(w => p.jars.map((q, j) => `<g class="pot" transform="translate(${AT[w][j][0].toFixed(2)} ${AT[w][j][1]}) rotate(${AT[w][j][2] * 180}) scale(${z})"><rect x="-1.2" y="-1.66" width="2.4" height="3.2" rx=".45" fill="none"/><g>${jar(q, side && ZOG.mouse() ? KEYS[w][j] : '')}</g></g>`).join('')).join('')}<g class="veil"></g></svg>`;
  const $ = c => el.querySelector(c), signs = $('.signs'), card = $('.card'), veil = $('.veil'), pots = [...el.querySelectorAll('.pot')], NAME = ['Player 1', 'Player 2'];
  function look() {
    const s = G.s, i = Math.min(s.i, p.cards.length - 1), c = p.cards[i], k = [i, s.res, s.sc, s.out, run.going, G.won].join('|'); if (k === shown) return; shown = k; const right = c[c[3]];
    const sign = (x, y, turn, w) => `<g transform="translate(${x} ${y}) rotate(${turn * 180})"><rect x="-4.7" y="-.72" width="9.4" height="1.44" rx=".35" fill="${s.out[w] ? '#8d8574' : ['#7a3b12', '#33304a', '#0a6b5c'][c[3]]}"/><g transform="translate(-3.7 0) scale(.85)">${ICON[c[3]]}</g><text x="-.2" y=".33" font-size=".95" font-weight="800" text-anchor="middle" fill="#fff">${s.out[w] ? 'Wait...' : NAMES[c[3]]}</text><text x="4.35" y=".33" font-size=".95" font-weight="800" text-anchor="end" fill="#ffe08a">${s.sc[w]}</text></g>`;
    signs.innerHTML = side ? sign(5, 4.95, 0, 0) + sign(W2 - 5, 4.95, 0, 1) + `<text x="5" y="3.8" font-size=".72" font-weight="700" text-anchor="middle" fill="#33220a">${NAME[0]}</text><text x="${W2 - 5}" y="3.8" font-size=".72" font-weight="700" text-anchor="middle" fill="#33220a">${NAME[1]}</text>` : sign(5, H2 / 2 + 2.95, 0, 0) + sign(5, H2 / 2 - 2.95, 1, 1);
    const [a, b, n] = [p.jars[c[0]][0], p.jars[c[1]][1], p.jars[c[2]][2]], edge = s.res === 1 ? '#2f9e44' : s.res < 0 ? '#c92a2a' : '#fff', h = side ? 3.5 : 3.9, w = side ? 3.9 : 4.6;
    card.innerHTML = run.going || G.won ? `<rect x="${mid[0] - w / 2}" y="${(side ? 2 : mid[1]) - h / 2}" width="${w}" height="${h}" rx=".5" fill="#fffaf0" stroke="${edge}" stroke-width=".22"/><g transform="translate(${mid[0]} ${side ? 2 : mid[1]})">${things(a, b, n, side ? 1.2 : 1.35)}</g>` : '';
    pots.forEach((g, q) => { const w = q / p.jars.length | 0, j = q % p.jars.length; g.setAttribute('opacity', s.out[w] && !s.res ? .4 : 1); g.firstChild.setAttribute('fill', s.res === 1 && s.by === w && j === right ? '#7fd18a' : s.res < 0 && j === right ? '#0a6b5c' : 'none'); });
    veil.innerHTML = run.going || G.won ? '' : `<rect y="${mid[1] - 1.9}" width="${W2}" height="3.8" fill="#33220a" opacity=".93"/>${[0, 1].slice(side ? 1 : 0).map(q => `<g transform="translate(${mid[0]} ${mid[1]}) rotate(${side ? 0 : q ? 180 : 0})"><text y="${side ? -.1 : .95}" font-size=".95" font-weight="800" text-anchor="middle" fill="#fff">${s.i || s.t ? 'Tap to go on' : 'Tap to start'}</text>${side ? '<text y="1" font-size=".62" font-weight="600" text-anchor="middle" fill="#ffe8ad">First one with the right jar gets the point</text>' : ''}</g>`).join('')}`;
  }
  function step(dt) { if (tick(p, G.s, dt)) { if (done(p, G.s)) return G.check(); G.live(); } else look(); }
  const run = ZOG.live(G, step, () => look()), begin = () => { if (run.begin()) G.live(); }, pick = (w, j) => { const v = snap(p, G.s, w, j); if (!v) return; if (v < 0) ZOG.shake(pots[w * p.jars.length + j].lastChild); G.live(); look(); };
  return { w: W2, h: H2, step, draw() { shown = ''; look(); }, pick, land(x, y) { if (!run.going) return begin(); for (const w of [0, 1]) for (let j = 0; j < p.jars.length; j++) { const [a, b] = AT[w][j]; if (Math.abs(x - a) < step1 / 2 && Math.abs(y - b) < 1.95) return pick(w, j); } },
    key(k) { if (!run.going) { if (k !== ' ' && k !== 'Enter') return false; begin(); return true; } const low = k === ':' ? ';' : k.toLowerCase(); for (const w of [0, 1]) { const j = KEYS[w].indexOf(low); if (j >= 0) { pick(w, j); return true; } } return false; } };
}

ZOG.add({
  id: 'brewswitch', name: 'Brewswitch', kind: 'Quick sorting', arcade: true, noTime: true, rev: 1, unit: 'brew', room: true,
  goal: 'Drop each ingredient into the jar that matches its color, shape or number. The rule keeps changing, so stay sharp!',
  theme: { bg: '#ffd670', rise: '#ffe8ad', line: '#dfa82e', text: '#33220a', dim: '#6b4f14', hot: '#0a6b5c', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#ffcb4d"/><path d="M0 70H120V90H0z" fill="#a8642a"/><path d="M30 40h60q8 34-14 40H44Q22 74 30 40z" fill="#33304a"/><rect x="24" y="34" width="72" height="10" rx="5" fill="#4a4668"/><ellipse cx="60" cy="36" rx="29" ry="4" fill="#12a08a"/><g transform="translate(38 17) scale(17)"><path d="${SHAPES[0]}" fill="#e23b3b" stroke="#33220a" stroke-width=".07"/></g><g transform="translate(63 14) scale(17)"><path d="${SHAPES[2]}" fill="#fff3c4" stroke="#33220a" stroke-width=".07"/></g><g transform="translate(86 18) scale(17)"><path d="${SHAPES[3]}" fill="#2f7df0" stroke="#33220a" stroke-width=".07"/></g>`,
  keys: 'Number keys pick a jar. With two players, the left one uses A S D F and the right one J K L and the key next to it.',
  rules: ['The sign tells you what to sort by: <b>Color</b>, <b>Shape</b> or <b>Number</b>.', 'Tap the jar that matches the card in that one way. Ignore everything else about it.', 'Every color has its own little mark too: two lines on yellow, a ring on blue and a cross on black.', 'For example, the card shows three blue bones. If the sign says Color, tap the blue jar, whatever is in it. If it says Number, tap the jar with three things.', 'The rule changes without warning. You get a little extra time on the first card of a new rule.', 'A wrong jar, or running out of time, costs a potion. Keep at least one.', '<b>Expert</b> hides the rule. When the sign says New rule, try a jar and work it out. A guess that makes sense is free, but it\'s never the same rule twice in a row.', '<b>Practice</b> has no clock, and slips cost nothing there.', 'With <b>Two players</b>, you both look at the same card, and the first one with the right jar gets the point. Pick a wrong one, and you sit out until the next card.', '<b>Rush</b> gets faster and faster until your three potions are gone.'],
  options: [{ key: 'slow', label: 'More time per card', def: false }], aside: recap,
  levels: { practice: { name: 'Practice', info: 'No clock, and slips cost nothing', little: true }, easy: { name: 'Easy', info: 'Color and shape, 3 jars' }, medium: { name: 'Medium', info: '3 rules, 4 jars' }, hard: { name: 'Hard', info: 'Faster, and the rule jumps around' }, expert: { name: 'Expert', info: 'Work out the secret rule' }, endless: { name: 'Rush', info: 'Endless, 3 potions', best: n => `best: ${n} sorted` }, duo: { name: 'Two players', info: 'One screen, and the first right jar wins the card', head: 'With a friend', solo: true, called: () => 'Brewswitch · Two players' } },
  make, start, won: (p, s) => p.endless || p.calm || p.duo ? done(p, s) : s.lit > 0 && s.i >= p.cards.length, clock: (p, s) => p.duo ? `${s.sc[0]} : ${s.sc[1]}` : p.endless ? `${s.got} sorted` : `${Math.min(p.cards.length, s.i + 1)}/${p.cards.length}`,
  lost: (p, s) => !p.endless && s.lit <= 0 && `${s.res === -2 ? 'Out of time' : 'Wrong jar'}, and that was the last potion. You sorted ${s.got} of ${p.cards.length}.`,
  rate: (p, s) => p.endless || p.calm || p.duo ? 0 : [s.lit === p.lives ? 3 : p.lives - s.lit < 2 ? 2 : 1, 'Save every potion for all three stars.'],
  miles: (p, s) => p.endless && [s.got, [15, 30, 45, 60, 80, 100, 125, 150], n => `after sorting ${n}`],
  extra: (p, s) => p.duo ? s.sc[0] === s.sc[1] ? `A tie, ${s.sc[0]} all!` : `<b>Player ${s.sc[0] > s.sc[1] ? 1 : 2} wins</b>, ${Math.max(...s.sc)} to ${Math.min(...s.sc)}!` : p.calm ? s.got === p.cards.length ? `All ${s.got} in the right jar!` : `${s.got} of ${p.cards.length} in the right jar.` : p.endless ? `You sorted ${many(s.got, 'ingredient')}.` : s.lit === p.lives ? 'A perfect brew! Every potion saved.' : `Brew finished, with ${many(p.lives - s.lit, 'slip')}.`,
  status(p, s) {
    const c = p.cards[Math.min(s.i, p.cards.length - 1)], by = NAMES[c[3]].toLowerCase(), was = s.res === -1 && !p.duo ? like(p, s) : '';
    if (p.duo) return s.res === 1 ? `Player ${s.by + 1} gets the point!` : s.res ? `Nobody got it. It's sorted by ${by}, so it goes in the ringed jar.` : s.out[0] || s.out[1] ? `Player ${s.out[0] ? 1 : 2} picked wrong. Player ${s.out[0] ? 2 : 1}, it's up to you!` : `Same ${by}! Who's first?`;
    return s.res === -2 ? 'Too slow! It goes in the ringed jar.' : s.res === -1 ? p.secret ? was ? s.sure ? `That jar matches the ${was}, but the rule hasn't changed.` : `It can't be ${was} again, so that jar is wrong.` : 'Nothing about that jar matches the card.' : was ? `That jar matches the ${was}, but the sign says ${NAMES[c[3]]}.` : `Nothing about that jar matches the card. The sign says ${NAMES[c[3]]}.` : s.res === 2 ? 'Not that rule. Try another.' : p.secret ? s.sure ? `You've got it. Keep going. ${many(s.lit, 'potion')} left.` : s.i ? 'New rule! It isn\'t the one you just used.' : 'Color, shape or number? Try a jar.' : `Tap the jar with the same ${by}.${p.calm ? '' : ` ${many(s.lit, 'potion')} left.`}`;
  },
  view(G) {
    if (G.p.duo) return table(G); const { el } = G, k0 = G.opt('slow') && !G.p.endless ? SLOW : 1, p = k0 > 1 ? { ...G.p, time: G.p.time.map(v => v * k0) } : G.p; let shown = '', was = '';
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><path d="M2.6 0V.6M7.4 0V.6" stroke="#8a5a1c" stroke-width=".14"/><g class="sign"></g><g class="card"></g><rect x="1" y="8" width="8" height=".34" rx=".17" fill="#dfa82e"/><rect class="fuse" x="1" y="8" width="8" height=".34" rx=".17" fill="#0a6b5c"/><g class="lives"></g><g class="veil"></g></svg>`;
    const $ = c => el.querySelector(c), sign = $('.sign'), card = $('.card'), fuse = $('.fuse'), lives = $('.lives'), veil = $('.veil');
    function look() {
      const s = G.s, i = Math.min(s.i, p.cards.length - 1), c = p.cards[i], left = p.calm ? 1 : Math.max(0, 1 - s.t / limit(p, i)); if (p.calm) fuse.previousElementSibling.setAttribute('opacity', 0); fuse.setAttribute('opacity', p.calm ? 0 : 1); fuse.setAttribute('width', (8 * (run.going || s.t ? left : 1)).toFixed(3)); fuse.setAttribute('fill', left < .3 ? '#c92a2a' : '#0a6b5c');
      const k = [i, s.res, s.lit, s.sure, run.going, G.won].join('|'); if (k === shown) return; shown = k;
      const rule = p.secret ? 'secret' : c[3], label = p.secret ? s.sure || s.res === 2 || !i ? 'Secret rule' : 'New rule!' : NAMES[c[3]], pop = was !== '' && was !== rule + label && !(p.secret && label === 'Secret rule'); was = rule + label;
      sign.innerHTML = `<g class="${pop ? 'pop' : ''}"><rect x="1.2" y=".5" width="7.6" height="1.65" rx=".35" fill="${p.secret ? '#4a4668' : ['#7a3b12', '#33304a', '#0a6b5c'][c[3]]}"/>${p.secret ? '' : `<g transform="translate(2.5 1.32)">${ICON[c[3]]}</g>`}<text x="${p.secret ? 5 : 5.7}" y="1.68" font-size="1.05" font-weight="800" text-anchor="middle" fill="#fff">${label}</text></g>`;
      const [a, b, n] = [p.jars[c[0]][0], p.jars[c[1]][1], p.jars[c[2]][2]], edge = s.res === 1 ? '#2f9e44' : s.res === -1 || s.res === -2 ? '#c92a2a' : '#fff';
      card.innerHTML = run.going || G.won ? `<g class="${s.res ? '' : 'pop'}"><rect x="2.3" y="2.55" width="5.4" height="5.05" rx=".5" fill="#fffaf0" stroke="${edge}" stroke-width=".22"/><g transform="translate(5 5.08)">${things(a, b, n, 1.75)}</g></g>` : ''; card.setAttribute('aria-label', `${n} ${CN[a]} ${SN[b]}`);
      if (!p.calm) lives.innerHTML = range(p.lives).map(q => `<g transform="translate(${5 + (q - (p.lives - 1) / 2) * .95} 9.08) scale(.95)">${FLASK(q < s.lit)}</g>`).join('');
      veil.innerHTML = run.going || G.won ? '' : ZOG.veil(W, 3.8, s.i || s.t ? 'Tap to go on' : 'Tap to start', p.secret ? 'Work out the rule' : `First up: ${NAMES[c[3]].toLowerCase()}`, '#33220a', '#fff', '#ffe8ad');
      if (!G.pad.firstChild) {
        G.pad.innerHTML = `<div class="jars">${p.jars.map(([x, y, z], j) => `<button class="key" aria-label="Jar with ${z} ${CN[x]} ${SN[y]}"><svg viewBox="-1.3 -1.65 2.6 3.2"><rect x="-.85" y="-1.58" width="1.7" height=".34" rx=".12" fill="#8a5a1c"/><rect x="-1.15" y="-1.24" width="2.3" height="2.7" rx=".4" fill="#fffaf0" stroke="#33220a" stroke-width=".08"/><g transform="translate(0 .12)">${things(x, y, z, .82)}</g></svg></button>`).join('')}</div>`;
        [...G.pad.querySelectorAll('button')].forEach((b, j) => { b.onpointerdown = () => { if (run.going) hit(j); }; b.onclick = e => { if (!run.going) begin(); else if (!e.detail) hit(j); }; }); // detail 0: pressed from a keyboard
      }
      const right = c[c[3]]; [...G.pad.querySelectorAll('button')].forEach((b, j) => { b.className = 'key' + (s.res === 1 && j === s.pick ? ' good' : s.res === 2 && j === s.pick ? ' meh' : s.res < 0 && j === s.pick ? ' bad' : '') + (s.res < 0 && j === right ? ' right' : ''); b.disabled = G.won; });
    }
    const peak = () => { if (p.endless && G.rec) G.rec.peak = Math.max(G.rec.peak || 0, G.s.got); };
    function step(dt) { const s = G.s, lit = s.lit; if (tick(p, s, dt)) { if (s.lit < lit) ZOG.shake(el); if (done(p, s)) { peak(); return G.check(); } G.live(); } else look(); }
    const run = ZOG.live(G, step, () => look());
    function begin() { if (!run.begin()) return; if (!G.s.wait) G.s.t = 0; G.live(); }
    function hit(j) { const v = press(p, G.s, j); if (!v) return; if (v === -1) ZOG.shake(el); if (G.s.lit <= 0) { peak(); return G.check(); } G.live(); }
    return { w: W, h: H, step, draw() { shown = ''; look(); }, tap: begin, hit,
      key(k) { if (k >= '1' && k <= String(p.jars.length)) { if (run.going) hit(+k - 1); else begin(); return true; } if (k !== ' ' && k !== 'Enter' || run.going) return false; begin(); return true; } };
  }
});
ZOG.get('brewswitch').parts = { snap, like, recap, press, tick, done, fresh, limit, start, LV };
}
