/* Parrotdice: roll five dice up to three times and write the result in one of thirteen boxes. Against a parrot, a friend, or only yourself. */
{
const { range, many, caption } = ZOG, now = () => performance.now();
const LV = {
  easy: { wit: 1, info: 'Polly squawks more than it thinks' }, medium: { wit: 2, info: 'Polly plays it safe' }, hard: { wit: 3, info: 'Polly works out every chance' },
  solo: { wit: 0, solo: true, name: 'By yourself', info: 'Go for your own best score' }, duo: { wit: 0, name: 'Two players', info: 'On one phone, taking turns' }
};
/* The boxes: ones to sixes, three alike, four alike, full house, four in a row, five in a row, five alike, any five dice. */
const NAME = ['Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', '3 alike', '4 alike', 'Full house', '4 in a row', '5 in a row', '5 alike', 'Anything'], FIVES = 11;
/* What each box brings in on average for somebody who plays very well. A box is worth using when it gives more than that. */
const PAR = [2.1, 5.3, 8.6, 12.2, 15.7, 19.2, 21.7, 13.1, 22.6, 29.5, 32.7, 16.9, 22];
/** What these dice (as how many there are of each number) score in box b. joker = a second five alike, which may go in any lower box. */
function score(n, b, joker) {
  if (b < 6) return n[b] * (b + 1); let sum = 0, top = 0, pair = false; for (let i = 0; i < 6; i++) { sum += n[i] * (i + 1); if (n[i] > top) top = n[i]; if (n[i] === 2) pair = true; } const row = k => { for (let i = 0; i + k <= 6; i++) { let ok = true; for (let j = i; j < i + k; j++) if (!n[j]) { ok = false; break; } if (ok) return true; } return false; };
  return b === 6 ? top > 2 ? sum : 0 : b === 7 ? top > 3 ? sum : 0 : b === 8 ? top === 3 && pair || joker ? 25 : 0 : b === 9 ? joker || row(4) ? 30 : 0 : b === 10 ? joker || row(5) ? 40 : 0 : b === FIVES ? top > 4 ? 50 : 0 : sum;
}
const tallyUp = d => { const n = [0, 0, 0, 0, 0, 0]; for (const v of d) n[v - 1]++; return n; }, wild = (c, n) => { const i = n.indexOf(5); return i >= 0 && c[FIVES] >= 0 && c[i] >= 0; };
/** What the dice on the table would score in box b on card c. */
const worth = (c, d, b) => { const n = tallyUp(d); return score(n, b, b > 5 && wild(c, n)); }, upper = c => c.slice(0, 6).reduce((a, v) => a + Math.max(0, v), 0), plus = c => upper(c) > 62 ? 35 : 0, total = (s, t) => s.c[t].reduce((a, v) => a + Math.max(0, v), 0) + plus(s.c[t]) + s.x[t] * 100;
/* State: c = everyone's card, -1 where a box is still open, d = the dice, k = which ones are kept (a bit each), r = how often they were rolled this turn, t = whose turn it is, n = how many boxes were filled, x = extra five alikes, last = the last box filled, w = the box that's picked but not written yet. */
const start = p => { const q = p.solo ? 1 : 2; return { c: range(q).map(() => Array(13).fill(-1)), d: [1, 2, 3, 4, 5], k: 0, r: 0, t: 0, n: 0, x: range(q).map(() => 0), last: null, w: -1 }; };
const over = (p, s) => s.n >= 13 * s.c.length, roll = (s, r = Math.random) => { s.d = s.d.map((v, i) => s.r && s.k >> i & 1 ? v : 1 + Math.floor(r() * 6)); if (!s.r) s.k = 0; s.r++; s.w = -1; if (s.r > 2) s.k = 0; };
function write(p, s, b) { const c = s.c[s.t]; if (!s.r || c[b] >= 0) return; const n = tallyUp(s.d); if (n.includes(5) && c[FIVES] === 50) s.x[s.t]++; c[b] = worth(c, s.d, b); s.last = [s.t, b]; s.n++; s.r = 0; s.k = 0; s.w = -1; s.t = (s.t + 1) % s.c.length; }

/* ---------- The parrot's head. There are 462 ways to keep some of the dice, and 252 ways five dice can land. ---------- */
let T = null;
function tables() {
  if (T) return T; const L = [], at = new Map(), go = (n, i, left) => { if (i === 6) { at.set(n.join(''), L.length); L.push(n.slice()); return; } for (let k = 0; k <= left; k++) { n[i] = k; go(n, i + 1, left - k); } n[i] = 0; }; go([0, 0, 0, 0, 0, 0], 0, 5);
  const size = L.map(n => n.reduce((a, b) => a + b, 0)), more = L.map((n, i) => size[i] > 4 ? null : range(6).map(f => { const q = n.slice(); q[f]++; return at.get(q.join('')); })), full = range(L.length).filter(i => size[i] === 5), sub = L.map((n, i) => { if (size[i] < 5) return null; const out = []; const go = (q, f) => { if (f === 6) { out.push(at.get(q.join(''))); return; } for (let k = 0; k <= n[f]; k++) { q[f] = k; go(q, f + 1); } q[f] = 0; }; go([0, 0, 0, 0, 0, 0], 0); return out; });
  return T = { L, at, size, more, full, sub, order: range(L.length).sort((a, b) => size[b] - size[a]) };
}
/** How much box b is really worth now: its points, less what it usually brings in, and how it helps to get the 35 extra. */
function value(c, n, b, wit) {
  const v = score(n, b, b > 5 && wild(c, n)); if (wit < 2) return v + (b < 6 ? n[b] * 1.5 - 3 : 0); let e = v - PAR[b]; if (n.includes(5) && c[FIVES] === 50) e += 100;
  if (b < 6) { const have = upper(c); if (have < 63) { let open = 0; for (let i = 0; i < 6; i++) if (c[i] < 0 && i !== b) open += 3 * (i + 1); const over = have + v + open - 63; e += have + v >= 63 ? 14 : over >= 0 ? 6 + Math.min(4, over * .7) : Math.max(-9, over * (wit > 2 ? 1.5 : .8)); } } return e;
}
/** The best thing to do: { b: the box } or { k: the dice to keep, as a bit each }. */
function think(c, d, r, wit, slip = 0) {
  const { L, at, more, full, sub, order } = tables(), open = range(13).filter(b => c[b] < 0), key = at.get(tallyUp(d).join('')), end = new Float64Array(L.length).fill(-1e9), box = [];
  for (const i of full) for (const b of open) { const v = value(c, L[i], b, wit); if (v > end[i]) { end[i] = v; box[i] = b; } } if (r > 2) return { b: box[key] };
  const chance = top => { const e = new Float64Array(L.length); for (const i of order) if (!more[i]) e[i] = top[i]; else { let v = 0; for (const j of more[i]) v += e[j]; e[i] = v / 6; } return e; }; let top = end, keep = null;
  for (let q = 2; q >= r; q--) { const e = chance(top); keep = e; if (q === r) break; const up = new Float64Array(L.length); for (const i of full) { let v = end[i]; for (const j of sub[i]) if (e[j] > v) v = e[j]; up[i] = v; } top = up; }
  let best = -1, v = end[key] + 1e-6; for (const j of sub[key]) { const w = keep[j] + (slip ? (Math.random() - .5) * slip : 0); if (w > v) { v = w; best = j; } } if (best < 0) return { b: box[key] };
  const left = L[best].slice(); let k = 0; d.forEach((f, i) => { if (left[f - 1]) { left[f - 1]--; k |= 1 << i; } }); return { k };
}
const bot = (p, s) => p.wit === 1 ? Math.random() < .25 && s.r < 3 ? { k: Math.floor(Math.random() * 31) } : think(s.c[1], s.d, s.r, 1, 12) : think(s.c[1], s.d, s.r, p.wit, p.wit === 2 ? 3 : 0);

/* ---------- How it looks ---------- */
const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], ink = '#2d0f16', PAPER = '#fff8ec';
/** A die with its corner at x y, z wide. */
const die = (c, v, x, y, z, held, turn = 0) => { c.save(); c.translate(x + z / 2, y + z / 2); if (turn) c.rotate(turn); c.scale(z, z); c.fillStyle = 'rgba(40,5,15,.4)'; c.beginPath(); c.roundRect(-.47, -.42, .94, .94, .2); c.fill(); c.fillStyle = held ? '#ffd23f' : PAPER; c.beginPath(); c.roundRect(-.47, -.47, .94, .94, .2); c.fill(); c.strokeStyle = held ? '#8a5a00' : '#c9b9a0'; c.lineWidth = .035; c.stroke(); c.fillStyle = v === 1 ? '#c4202f' : ink; for (const i of PIPS[v - 1]) { c.beginPath(); c.arc((i % 3 - 1) * .26, ((i / 3 | 0) - 1) * .26, v === 1 ? .13 : .088, 0, 7); c.fill(); } c.restore(); };
const POLLY = `<path d="M44 88Q40 60 52 44 60 32 76 34 94 38 92 60 90 78 76 90z" fill="#d6283b"/><path d="M80 56Q98 62 94 90H76Q86 74 80 56z" fill="#2466c9"/><path d="M82 60Q92 68 90 84" fill="none" stroke="#ffd23f" stroke-width="4"/><circle cx="66" cy="34" r="20" fill="#e23a4a"/><path d="M58 16Q60 4 70 6 66 10 70 15 74 8 80 12 74 15 76 20z" fill="#ffd23f"/><ellipse cx="58" cy="35" rx="11" ry="12" fill="#fff6e8"/><circle cx="58" cy="32" r="3.800" fill="#1d0f12"/><circle cx="56.700" cy="30.700" r="1.300" fill="#fff"/><path d="M49 32Q34 30 35 48 42 42 48 45z" fill="#2c2530"/><path d="M47 46Q40 47 41 54 48 54 51 47z" fill="#4a4150"/>`, BONE = (v, x, y, z, t) => `<g transform="translate(${x} ${y}) rotate(${t}) scale(${z})"><rect x="-.5" y="-.46" width="1" height="1" rx=".2" fill="#5c0f1f"/><rect x="-.5" y="-.5" width="1" height="1" rx=".2" fill="${PAPER}"/>${PIPS[v - 1].map(i => `<circle cx="${(i % 3 - 1) * .27}" cy="${((i / 3 | 0) - 1) * .27}" r=".095" fill="${ink}"/>`).join('')}</g>`;
/* Everyone's own color: for the name, for a box with points in it, and for an open one. */
const TINT = [['#ffd23f', '#ffe48f', '#fdf0c4'], ['#8fd6a4', '#b9e6c4', '#dcf2df']], who = (p, t) => p.solo ? 'You' : p.wit ? t ? 'Polly' : 'You' : t ? 'Player 2' : 'Player 1';

ZOG.add({
  id: 'parrotdice', name: 'Parrotdice', kind: 'Five dice, thirteen boxes', noTime: true, unit: 'game', noBack: true, tally: true, room: true, trial: { easy: ['easy', 'Beat Polly'], medium: ['medium', 'Beat Polly'], hard: ['hard', 'Beat Polly'] },
  goal: 'Polly found five dice and won\'t stop rolling them. Fill thirteen boxes with the best rolls you can get, and beat the parrot.',
  theme: { bg: '#74192b', rise: '#92293d', line: '#c4606d', text: '#fff4ec', dim: '#f6c9c4', hot: '#ffd23f', ink: '#3a0d17' },
  art: `<rect width="120" height="90" fill="#f7b733"/><path d="M0 60Q30 50 60 58T120 54V90H0z" fill="#3f9e63"/><path d="M96 0Q84 26 100 60" fill="none" stroke="#7a4a22" stroke-width="5"/><path d="M96 4Q70-4 62 12 80 8 96 8 112 0 120 12V2z" fill="#2c7d4c"/><g transform="translate(8 0)">${POLLY}</g>${BONE(5, 19, 70, 22, -12)}${BONE(6, 26, 33, 17, 14)}${BONE(1, 105, 74, 17, 10)}`,
  rules: ['Press <b>Roll</b>. Then tap the dice you want to keep and roll the others again. You get up to three rolls a turn.', 'Then tap a box on your card to use the dice there, and press <b>Write it</b>, or tap the box once more. Each box can be used once, so sometimes you have to give one up for 0.', '<b>Ones to Sixes:</b> the dice with that number, added up. Get 63 or more in these six and there are 35 extra. Three of each is exactly enough.', '<b>3 alike, 4 alike</b> and <b>Anything:</b> all five dice added up. A <b>full house</b> is three of one and two of another, for 25.', '<b>4 in a row</b> gives 30, <b>5 in a row</b> 40, and <b>5 alike</b> 50. More five alikes after that are 100 extra each, and may stand in for a full house or a row if their own number is used up.', 'When all the boxes are full, the most points win.'],
  keys: 'Keys 1 to 5 keep a die or let it go, and space rolls. The arrow keys pick a box, and Enter writes it down.',
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name || k[0].toUpperCase() + k.slice(1), info: v.info, luck: true, noTime: true }])),
  options: [{ key: 'show', label: 'Show what each box would give', def: true }],
  make: (r, level) => ({ wit: LV[level].wit, ...(LV[level].solo ? { solo: true } : {}) }), start,
  won: (p, s) => over(p, s) && (!p.wit || total(s, 0) >= total(s, 1)), lost: (p, s) => over(p, s) && p.wit && total(s, 0) < total(s, 1) ? `Polly wins, ${total(s, 1)} to ${total(s, 0)}.` : '',
  extra(p, s) { const a = total(s, 0), b = p.solo ? 0 : total(s, 1); if (p.solo) return `${many(a, 'point')}${a > 299 ? '. Unbelievable!' : a > 239 ? '. That\'s a great score!' : a > 199 ? '. Well rolled!' : '.'}`; return p.wit ? a === b ? `It's a tie at ${a}, and Polly lets you have it.` : `You beat Polly, ${a} to ${b}.` : a === b ? `A tie at ${a}!` : `Player ${a > b ? 1 : 2} wins, ${Math.max(a, b)} to ${Math.min(a, b)}.`; },
  clock: (p, s) => `Turn ${Math.min(13, Math.floor(s.n / s.c.length) + 1)} of 13`,
  status(p, s, G) {
    if (over(p, s)) return ''; const you = p.solo || p.wit ? '' : `${who(p, s.t)}: `, l = s.last; if (p.wit && s.t) return s.r ? 'Polly is thinking.' : 'Polly picks up the dice.';
    if (!s.r) return l && p.wit ? `Polly wrote ${s.c[l[0]][l[1]]} in ${NAME[l[1]]}. Your turn, roll the dice.` : `${you}${you ? 'r' : 'R'}oll the dice.`; if (s.w >= 0) return `${you}${worth(s.c[s.t], s.d, s.w)} in ${NAME[s.w]}. Tap it again to write it down.`;
    const left = 3 - s.r; return left ? `${you}${you ? 't' : 'T'}ap the dice to keep, and roll the rest. ${left === 1 ? 'One roll' : 'Two rolls'} left.` : `${you}${you ? 't' : 'T'}ap a box to use these dice.`;
  },
  hint(p, s) {
    if (p.wit && s.t) return { text: 'It\'s Polly\'s turn.', label: '' }; if (!s.r) return { text: 'Roll the dice first.', label: '' }; const c = s.c[s.t], m = think(c, s.d, s.r, 3), L = d => d.length < 2 ? d.join('') : `${d.slice(0, -1).join(', ')} and ${d[d.length - 1]}`;
    if (m.b !== undefined) { const v = worth(c, s.d, m.b); return { k: { b: m.b }, label: s.w === m.b ? '' : 'Pick it', text: v ? `Use these in ${NAME[m.b]}, for ${v}.` : `Nothing fits, so give up ${NAME[m.b]}. It hurts the least.`, act: s => { s.w = m.b; } }; }
    const kept = s.d.filter((v, i) => m.k >> i & 1).sort(); return { k: { d: m.k }, label: s.k === m.k ? '' : kept.length ? 'Keep them' : 'Let go of all', text: kept.length ? `Keep ${L(kept)}, and roll the ${kept.length === 4 ? 'other one' : 'others'}.` : 'Roll all five again.', act: s => { s.k = m.k; s.w = -1; } };
  },
  view(G) {
    const { p, pad } = G, P = p.solo ? 1 : 2, wide = G.tall && G.tall < .86, W = wide ? 17.4 : 10, H = wide ? Math.max(8, Math.min(12, G.tall * W)) : ZOG.filled(G, W, 10.4, 14.6, 12.6), SH = wide ? H - .1 : H - 2.55, RH = SH / 8.15, still = ZOG.still(), Z = wide ? Math.min(1.9, (H - .6) / 5.6) : 1.72;
    const boxAt = b => { const col = b < 6 ? 0 : 1, row = b < 6 ? b : b - 6; return [.08 + col * 4.95, RH * (1.12 + row), 4.86, RH * .94]; }, dieAt = i => wide ? [10.9 + (i % 2) * (Z + .5) + (i > 3 ? (Z + .5) / 2 : 0), .5 + (i >> 1) * (Z + .55)] : [.1 + i * 1.98 + (1.98 - Z) / 2 - .05, H - Z - .42];
    let raf = 0, tumble = 0, spin = [], job = null; const mine = () => !G.won && !over(p, G.s) && !(p.wit && G.s.t === 1);
    pad.innerHTML = '<div class="snackbar"><button class="key" data-k="write">Write it</button><button class="key" data-k="roll">Roll</button></div>'; const [bw, br] = pad.querySelectorAll('button');
    const paint = ZOG.sketch(G, W, H, c => {
      const s = G.s, t = now(), h = G.hint && G.hint.k, busy = t < tumble; c.clearRect(0, 0, W, H); const F = 'Roboto,system-ui,sans-serif';
      for (let q = 0; q < P; q++) { const x = P < 2 ? .08 : .08 + q * 4.95, w = P < 2 ? 9.81 : 4.86, on = !over(p, s) && s.t === q, n = String(total(s, q)), z = Math.min(.72, RH * .7); c.fillStyle = TINT[q][0]; c.beginPath(); c.roundRect(x, .06, w, RH * .96, .3); c.fill(); if (on) { c.strokeStyle = '#fff'; c.lineWidth = .12; c.beginPath(); c.roundRect(x + .06, .12, w - .12, RH * .96 - .12, .26); c.stroke(); } caption(c, who(p, q), x + .3, .06 + RH * .5, Math.min(.56, RH * .56), ink, null, 'left'); caption(c, n, x + w - .3 - n.length * z * .28, .06 + RH * .5, z, ink, null); }
      for (let b = 0; b < 13; b++) {
        const [x, y, w, hh] = boxAt(b), tip = h && h.b === b, on = s.w === b; c.fillStyle = on ? '#ffe48a' : tip ? '#ffd23f' : PAPER; c.beginPath(); c.roundRect(x, y, w, hh, .22); c.fill(); if (on) { c.strokeStyle = '#ffd23f'; c.lineWidth = .14; c.stroke(); }
        const z = Math.min(.74, hh * .74); if (b < 6) die(c, b + 1, x + .14, y + (hh - z) / 2, z); caption(c, NAME[b], x + (b < 6 ? .3 + z : .2), y + hh * .52, Math.min(.44, hh * .46), ink, null, 'left');
        for (let q = 0; q < P; q++) { const cx = x + w - (P - q) * .98 + .02, v = s.c[q][b], fresh = s.last && s.last[0] === q && s.last[1] === b, cw = .92; c.fillStyle = TINT[q][v < 0 ? 2 : fresh ? 0 : 1]; c.beginPath(); c.roundRect(cx, y + .07, cw, hh - .14, .16); c.fill(); if (v >= 0) caption(c, String(v), cx + cw / 2, y + hh * .52, Math.min(.5, hh * .56), v ? ink : '#6b4a44', null); else if (q === s.t && s.r && !busy && G.opt('show') && (mine() || p.wit && s.t === 1)) { const g = worth(s.c[q], s.d, b); caption(c, String(g), cx + cw / 2, y + hh * .52, Math.min(.46, hh * .5), g ? '#b3401a' : '#a08c78', null); } }
      }
      { const [x, , w] = boxAt(0), y = RH * 7.12, hh = RH * .94, u = [0, P - 1].slice(0, P).map(q => upper(s.c[q])); c.fillStyle = '#5a1020'; c.beginPath(); c.roundRect(x, y, w, hh, .22); c.fill(); caption(c, '63 gives 35', x + .2, y + hh * .52, Math.min(.38, hh * .42), '#f6c9c4', null, 'left'); u.forEach((v, q) => { const cx = x + w - (P - q) * .98 + .02; caption(c, v > 62 ? '+35' : String(v), cx + .46, y + hh * .52, Math.min(.44, hh * .48), v > 62 ? '#ffd23f' : '#fff4ec', null); }); }
      for (let i = 0; i < 5; i++) { const [x, y] = dieAt(i), kept = s.r > 0 && s.k >> i & 1, tip = h && h.d !== undefined && h.d >> i & 1, go = busy && !(spin[i] < 0); if (!s.r && !over(p, s) && !busy) { c.fillStyle = 'rgba(40,5,15,.35)'; c.beginPath(); c.roundRect(x, y, Z, Z, .34); c.fill(); continue; } const f = go ? (tumble - t) / 480 : 0, v = go ? 1 + (Math.floor(t / 70) * 5 + i * 3 + Math.floor(t / 190)) % 6 : s.d[i]; die(c, v, x + (go ? Math.sin(t / 60 + i * 2) * .1 * f : 0), y - (kept ? .16 : 0) - (go ? Math.abs(Math.sin(f * 7 + i)) * .5 * f : 0), Z, kept, go ? f * f * (4 + i) * (i & 1 ? 1 : -1) : 0); if (tip && !kept) { c.strokeStyle = '#ffd23f'; c.lineWidth = .13; c.beginPath(); c.roundRect(x - .06, y - .06, Z + .12, Z + .12, .38); c.stroke(); } if (kept) caption(c, 'kept', x + Z / 2, y + Z + .08, .34, '#ffd23f', null); }
    });
    const run = () => { cancelAnimationFrame(raf); const step = () => { paint(); if (G.alive() && now() < tumble + 30) raf = requestAnimationFrame(step); else { paint(); buttons(); } }; step(); };
    const buttons = () => { const s = G.s, ok = mine() && now() >= tumble, all = s.r > 0 && s.k === 31, left = 3 - s.r; br.disabled = !ok || !left || all; br.textContent = !mine() && !over(p, s) && p.wit ? 'Polly\'s turn' : left === 3 ? 'Roll' : left ? `Roll again (${left} left)` : 'No rolls left'; br.classList.toggle('on', !br.disabled && s.w < 0); bw.disabled = !ok || !s.r || s.w < 0; bw.classList.toggle('on', !bw.disabled); };
    const shake = () => { spin = range(5).map(i => G.s.r && G.s.k >> i & 1 ? -1 : 1); if (!still) tumble = now() + 480; ZOG.noise('clack', .7); }, rollIt = () => { const s = G.s; if (!mine() || now() < tumble || s.r > 2 || s.r && s.k === 31) return; shake(); G.commit(s => roll(s)); };
    const writeIt = b => { if (!mine() || !G.s.r || now() < tumble || G.s.c[G.s.t][b] >= 0) return; G.commit(s => write(p, s, b)); }, hold = i => { if (!mine() || !G.s.r || now() < tumble || G.s.r > 2) return; ZOG.noise('tap'); G.s.k ^= 1 << i; G.s.w = -1; G.hint = null; G.live(); };
    const choose = b => { const s = G.s; if (!mine() || !s.r || now() < tumble) return; if (s.c[s.t][b] >= 0) return; if (s.w === b) return writeIt(b); ZOG.noise('tap'); s.w = b; G.hint = null; G.live(); };
    pad.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b === br) rollIt(); else writeIt(G.s.w); };
    /** Polly's turn, one step at a time so you can follow it. */
    function polly() {
      const s = G.s; if (!p.wit || s.t !== 1 || over(p, s) || G.won || job && job.s === s) return; const J = job = { s }, el = G.el.firstChild, ok = () => job === J && G.s === s && s.t === 1 && !G.won && G.el.firstChild === el, slow = still ? 450 : 500;
      const later = (f, ms) => setTimeout(function wait() { if (!ok()) { if (job === J) job = null; return; } if (!G.alive()) { if (document.hidden) setTimeout(wait, 300); else job = null; return; } f(); }, ms), show = () => { G.live(); };
      const step = () => { if (!s.r) { shake(); roll(s); show(); return later(step, 480 + slow); } const m = bot(p, s); if (m.b !== undefined) { s.w = m.b; show(); return later(() => { job = null; write(p, s, m.b); ZOG.noise('place'); G.check(); }, slow + 150); } s.k = m.k; show(); later(() => { shake(); roll(s); show(); later(step, 480 + slow); }, slow); };
      later(step, 420);
    }
    const spots = () => { const s = G.s; if (!mine() || !s.r || now() < tumble) return []; const L = []; for (let b = 0; b < 13; b++) if (s.c[s.t][b] < 0) { const [x, y, w, h] = boxAt(b); L.push({ id: 'b' + b, x, y, w, h, say: `${NAME[b]}, ${worth(s.c[s.t], s.d, b)}`, go: () => choose(b) }); } if (s.r < 3) for (let i = 0; i < 5; i++) { const [x, y] = dieAt(i); L.push({ id: 'd' + i, x, y, w: Z, h: Z, say: `A ${s.d[i]}${s.k >> i & 1 ? ', kept' : ''}`, go: () => hold(i) }); } return L; };
    return {
      w: W, h: H, spots,
      draw() { buttons(); run(); polly(); },
      tap(x, y) { for (let i = 0; i < 5; i++) { const [a, b] = dieAt(i); if (x > a - .12 && x < a + Z + .12 && y > b - .3 && y < b + Z + .3) return hold(i); } for (let b = 0; b < 13; b++) { const [a, q, w, h] = boxAt(b); if (x >= a && x <= a + w && y >= q && y <= q + h + RH * .06) return choose(b); } },
      key(k) { if (/^[1-5]$/.test(k)) hold(k - 1); else if (k === ' ') rollIt(); else return false; return true; }
    };
  }
});
ZOG.get('parrotdice').parts = { LV, start, roll, write, total, think, bot, worth, over, score, tallyUp, value };
}
