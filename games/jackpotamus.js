/* Jackpotamus: a hippo with a slot machine in its mouth. Pull the lever, and every picture that shows pays melons. After each pull you pick a new picture for the machine, and every five pulls the hippo wants lunch. There's nothing to bet. */
'use strict';
(() => {
const { range, many, layer, sketch, sprite, caption, dot, oval } = ZOG;

/* The machine: three rows, and three to five reels. The bag holds every picture as [kind, how often it showed up or how far it has grown]. A pull deals them out over the windows, and count() works out what they pay, step by step. */
const ROWS = 3, PULLS = 5, FULL = 5;
/* Every picture: [name, what it pays, how rare (0 = only at the start or from another picture), what it does, group]. */
const PICS = {
  pebble: ['Pebble', 0, 0, 'Nothing at all. A fine dessert.'],
  cherry: ['Cherry', 1, 0, 'Just a cherry.', 'fruit'],
  lemon: ['Lemon', 3, 1, 'Just a lemon.', 'fruit'],
  daisy: ['Daisy', 2, 1, 'A flower. Bees love it.', 'flower'],
  bee: ['Bee', 1, 1, 'Flowers around it count double.'],
  ant: ['Ant', 1, 1, 'Pays 1 for every ant that shows.'],
  kite: ['Kite', 1, 1, 'Pays 9 in the top row.'],
  duck: ['Duck', 1, 1, 'Pays 9 in the bottom row.'],
  die: ['Die', 1, 1, 'Pays 1 to 6.'],
  egg: ['Egg', 1, 1, 'Hatches the 4th time it shows.'],
  mole: ['Mole', 1, 1, 'Eats pebbles around it, for 6 each.'],
  snail: ['Snail', 1, 1, 'Pays 10 every 3rd time.'],
  drum: ['Drum', 1, 1, 'All others in its row pay 1 more.'],
  pineapple: ['Pineapple', 5, 2, 'Just a pineapple.', 'fruit'],
  sunflower: ['Sunflower', 4, 2, 'A big flower.', 'flower'],
  pumpkin: ['Pumpkin', 2, 2, 'Pays 1 more every time it shows.', 'fruit'],
  monkey: ['Monkey', 2, 2, 'Pays 3 more for each fruit around it.'],
  butterfly: ['Butterfly', 1, 2, 'Pays 2 more for every flower that shows.'],
  parrot: ['Parrot', 1, 2, 'Pays double what the one on its left pays.'],
  skunk: ['Skunk', 14, 2, 'The ones left and right of it pay nothing.'],
  can: ['Watering can', 1, 2, 'Flowers around it grow by 1, for good.'],
  clover: ['Clover', 4, 2, 'You get better pictures to pick from.'],
  rainbow: ['Rainbow', 2, 3, 'Fits into any three in a row.'],
  balloon: ['Balloon', 15, 2, 'Pops after 3 times.'],
  gift: ['Gift', 1, 2, 'Opens the 3rd time. Something great is in it!'],
  peacock: ['Peacock', 1, 2, 'Pays 1 for every kind that shows.'],
  clock: ['Clock', 2, 2, 'One more pull before lunch. Works once.'],
  firework: ['Firework', 1, 2, 'Doubles the whole pull. Works once.'],
  seven: ['Lucky seven', 7, 2, 'Three in a row pay 63!'],
  disco: ['Disco ball', 3, 3, 'Everything in its row counts double.'],
  sun: ['Sun', 3, 3, 'All the others pay 2 more.'],
  lion: ['Lion', 1, 3, 'Pays as much as the best one that shows.'],
  queen: ['Queen bee', 3, 3, 'Every flower that shows counts double.'],
  whale: ['Whale', 14, 3, 'Just very big.'],
  goose: ['Goose', 9, 0, 'Fresh out of the egg.']
};
const KINDS = Object.keys(PICS), RARE = [1, 2, 3].map(q => KINDS.filter(k => PICS[k][2] === q)), group = k => k && PICS[k][4] || '';
const rnd = s => { s.r = s.r * 48271 % 2147483647; return s.r / 2147483647; }, int = (s, n) => Math.floor(rnd(s) * n), hit = (s, k) => { s.c[k] = (s.c[k] || 0) + 1; };
/** How many reels there are after so many meals. */
const reels = i => i < 2 ? 3 : i < 5 ? 4 : FULL, WALK = {};
/** The windows next to each window, and every straight line of three or more, for so many reels. */
const plan = w => WALK[w] || (WALK[w] = (() => {
  const at = (x, y) => y * w + x, near = [], runs = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < w; x++) near.push(range(9).map(q => [x - 1 + q % 3, y - 1 + Math.floor(q / 3)]).filter(([a, b], q) => q !== 4 && a >= 0 && b >= 0 && a < w && b < ROWS).map(q => at(...q)));
  for (let y = 0; y < ROWS; y++) runs.push(range(w).map(x => at(x, y))); for (let x = 0; x < w; x++) runs.push(range(ROWS).map(y => at(x, y))); for (let x = 0; x + 2 < w; x++) runs.push([at(x, 0), at(x + 1, 1), at(x + 2, 2)], [at(x, 2), at(x + 1, 1), at(x + 2, 0)]);
  return { near, runs };
})());
/** What these windows pay. g = a place in the bag for each window, or -1, and d = what the dice show. log = [[what happens, by whom, to whom, what everybody pays then]], and next = what becomes of the bag. */
function count(bag, g, w, d, log) {
  const { near, runs } = plan(w), K = g.map(j => j < 0 ? '' : bag[j][0]), N = g.map(j => j < 0 ? 0 : bag[j][1]), all = range(g.length).filter(i => K[i]), n = k => K.reduce((t, q) => t + (q === k), 0), row = i => Math.floor(i / w), flowers = all.filter(i => group(K[i]) === 'flower'), next = new Map(), say = (what, by, to) => { if (log) log.push([what, by, to, V.slice()]); };
  const V = K.map((k, i) => !k ? 0 : k === 'ant' ? n('ant') : k === 'kite' ? row(i) ? 1 : 9 : k === 'duck' ? row(i) === ROWS - 1 ? 9 : 1 : k === 'die' ? d[i] : k === 'snail' ? N[i] % 3 === 2 ? 10 : 1 : k === 'pumpkin' || group(k) === 'flower' ? PICS[k][1] + N[i] : k === 'peacock' ? new Set(K.filter(q => q)).size : PICS[k][1]);
  const by = (k, f) => all.forEach(i => { if (K[i] === k) f(i); }); let more = 0, luck = false, twice = 0; say('base', -1, all);
  by('can', i => { const to = near[i].filter(j => flowers.includes(j)); if (to.length) { for (const j of to) { V[j]++; next.set(g[j], [K[j], (next.has(g[j]) ? next.get(g[j])[1] : N[j]) + 1]); } say('add', i, to); } });
  by('mole', i => { const to = near[i].filter(j => K[j] === 'pebble' && !next.has(g[j])); if (to.length) { V[i] += 6 * to.length; for (const j of to) next.set(g[j], null); say('eat', i, to); } });
  by('drum', i => { const to = all.filter(j => j !== i && row(j) === row(i)); if (to.length) { for (const j of to) V[j]++; say('add', i, to); } }); by('sun', i => { const to = all.filter(j => j !== i); for (const j of to) V[j] += 2; say('add', i, to); });
  by('monkey', i => { const to = near[i].filter(j => group(K[j]) === 'fruit'); if (to.length) { V[i] += 3 * to.length; say('self', i, to); } }); by('butterfly', i => { if (flowers.length) { V[i] += 2 * flowers.length; say('self', i, flowers); } });
  by('bee', i => { const to = near[i].filter(j => flowers.includes(j)); if (to.length) { for (const j of to) V[j] *= 2; say('times', i, to); } }); by('queen', i => { if (flowers.length) { for (const j of flowers) V[j] *= 2; say('times', i, flowers); } }); by('disco', i => { const to = all.filter(j => row(j) === row(i)); for (const j of to) V[j] *= 2; say('times', i, to); });
  for (const L of runs) for (let a = 0; a + 2 < L.length;) { let k = '', b = a; while (b < L.length && K[L[b]] && (K[L[b]] === 'rainbow' || !k || K[L[b]] === k)) { if (K[L[b]] !== 'rainbow') k = K[L[b]]; b++; } if (b - a > 2 && k !== 'pebble') { const to = L.slice(a, b); for (const j of to) V[j] *= b - a; say('line', b - a, to); a = b; } else a++; }
  by('skunk', i => { const to = near[i].filter(j => K[j] && row(j) === row(i)); if (to.length) { for (const j of to) V[j] = 0; say('none', i, to); } });
  by('parrot', i => { if (i % w && V[i - 1] * 2 > V[i]) { V[i] = V[i - 1] * 2; say('same', i, [i - 1]); } }); by('lion', i => { const m = all.reduce((a, j) => j !== i && V[j] > V[a] ? j : a, i); if (m !== i) { V[i] = V[m]; say('same', i, [m]); } });
  by('firework', i => { twice++; next.set(g[i], null); for (const j of all) V[j] *= 2; say('boom', i, all); });
  all.forEach(i => { const k = K[i], q = N[i] + 1; if (next.has(g[i])) return; if (/^(pumpkin|snail)$/.test(k)) next.set(g[i], [k, q]); else if (k === 'egg') next.set(g[i], q > 3 ? ['goose', 0] : [k, q]); else if (k === 'gift') next.set(g[i], q > 2 ? ['?', 0] : [k, q]); else if (k === 'balloon') next.set(g[i], q > 2 ? null : [k, q]); else if (k === 'clock') { more++; next.set(g[i], null); } else if (k === 'clover') luck = true; });
  return { v: V, all: V.reduce((a, b) => a + b, 0), next, more, luck };
}
/** Deals the bag out over the windows. */
function deal(s, w) { const n = w * ROWS, J = range(Math.max(n, s.bag.length)).map(i => i < s.bag.length ? i : -1); for (let i = 0; i < n; i++) { const j = i + int(s, J.length - i); [J[i], J[j]] = [J[j], J[i]]; } return J.slice(0, n); }
/** A jackpot: at least twice what the last few pulls paid. That's only for the show, it doesn't pay extra. */
const JACK = (L, got, n) => n > 2 && got >= 20 && got >= 2 * L.reduce((a, b) => a + b, 0) / L.length;
/** One pull, all the way: s.g, s.d and s.was = what it looked like, for the picture on the screen. */
function pull(p, s) {
  const w = reels(s.i); s.w = w; s.g = deal(s, w); s.d = s.g.map(() => 1 + int(s, 6)); s.was = s.bag.map(q => q.slice()); const e = count(s.bag, s.g, w, s.d); s.got = e.all; s.jack = JACK(s.last, e.all, s.n); s.last = [...s.last, e.all].slice(-5); s.pile += e.all; s.sum += e.all; s.top = Math.max(s.top, e.all); s.n++; s.t += e.more - 1; hit(s, 'pull');
  s.fresh = []; s.bag = s.bag.map((q, j) => { if (!e.next.has(j)) return q; let v = e.next.get(j); if (v && v[0] === '?') v = [RARE[2][int(s, RARE[2].length)], 0]; if (v && v[0] !== q[0]) s.fresh.push(v[0]); return v; }); s.gone = s.bag.reduce((L, q, j) => q ? L : [...L, s.was[j][0]], []); s.bag = s.bag.filter(q => q);
  s.pick = offer(p, s, e.luck); s.ph = s.t > 0 ? 'pick' : 'lunch'; return e;
}
/** Three pictures to pick from. Better ones come up more often later on. */
function offer(p, s, luck) { const L = [], up = Math.min(1, s.i / 8), a = .04 + .11 * up, b = .28 + .14 * up; while (L.length < 3) { const u = rnd(s) * (luck ? .52 : 1), q = u < (luck ? .16 : a) ? 2 : u < (luck ? 1 : a + b) ? 1 : 0, k = RARE[q][int(s, RARE[q].length)]; if (!L.includes(k)) L.push(k); } return L; }
/** What the hippo wants for its next meal. */
const wants = (p, i) => { const L = p.food; return i < L.length ? L[i] : Math.round(L[L.length - 1] * 1.55 ** (i - L.length + 1) / 10) * 10; };
function take(p, s, j) { if (s.ph !== 'pick') return false; if (j >= 0) { s.bag.push([s.pick[j], 0]); hit(s, 'take'); } s.pick = []; s.ph = 'pull'; return true; }
/** Lunch: the hippo eats what it wants from the pile, or there isn't enough. */
function lunch(p, s) { const w = wants(p, s.i); if (s.pile < w) { s.ph = 'over'; hit(s, 'lose'); return false; } s.pile -= w; s.i++; hit(s, 'eat'); if (p.meals && s.i >= p.meals) { s.ph = 'full'; return true; } s.t = PULLS; s.ph = 'dessert'; return true; }
/** Dessert: the hippo eats one picture for good. After that there's a new one to pick, because the last pull before lunch didn't have one. */
function dessert(p, s, j) { if (s.ph !== 'dessert') return false; if (j >= 0 && s.bag.length > 1) { s.bag.splice(j, 1); hit(s, 'sweet'); } s.ph = 'pick'; return true; }
const start = p => ({ r: p.seed, bag: ['cherry', 'cherry', 'cherry', 'cherry', 'daisy', 'daisy', 'pebble', 'pebble', 'pebble'].map(k => [k, 0]), g: [], d: [], was: [], w: 3, got: 0, pile: 0, sum: 0, top: 0, last: [], jack: false, i: 0, t: PULLS, n: 0, ph: 'pull', pick: [], fresh: [], gone: [], c: {} });
/** What a bag pays on average over the next pulls, by trying it out. */
function worth(s, bag, w, pulls, tries, seed) { let sum = 0; for (let a = 0; a < tries; a++) { const q = { r: 1 + (seed + a * 7919) % 2147483000, bag: bag.map(b => b.slice()) }; let left = pulls; for (let i = 0; i < left && i < pulls + 4; i++) { const g = deal(q, w), e = count(q.bag, g, w, g.map(() => 1 + int(q, 6))); sum += e.all; left += e.more; q.bag = q.bag.map((b, j) => e.next.has(j) ? e.next.get(j) : b).filter(b => b).map(b => b[0] === '?' ? ['whale', 0] : b); } } return sum / tries / pulls; }

/* ---------- The pictures, each in a square of 1 by 1 around the middle: [fill, path, line color (none = no line), how thick] ---------- */
const INK = '#3b2140', o = oval, leaf = '#4fa64b', ln = (d, col, w) => ['', d, col, w];
const petals = (n, r, a, b, col) => range(n).map(i => { const e = i * 2 * Math.PI / n; return [col, tilted(Math.cos(e) * r, Math.sin(e) * r, a, b, e), INK, .03]; });
/** An oval that leans over. */
const tilted = (x, y, a, b, e) => { const c = Math.cos(e) * a, s = Math.sin(e) * a, d = e * 180 / Math.PI; return `M${(x - c).toFixed(3)} ${(y - s).toFixed(3)}A${a} ${b} ${d.toFixed(1)} 1 0 ${(x + c).toFixed(3)} ${(y + s).toFixed(3)}A${a} ${b} ${d.toFixed(1)} 1 0 ${(x - c).toFixed(3)} ${(y - s).toFixed(3)}z`; };
const eyes = (x, y, gap, r = .04) => [[INK, o(x - gap, y, r) + o(x + gap, y, r)], ['#fff', o(x - gap - r * .3, y - r * .35, r * .35) + o(x + gap - r * .3, y - r * .35, r * .35)]];
const beeArt = (big) => [['#d9f1fb', tilted(-.1, -.2, .2, .13, -.9) + tilted(.13, -.22, .2, .13, -2.2), INK, .035], ['#ffc93c', tilted(0, .06, .34, .23, 0), INK, .045], [INK, 'M-.09-.155Q-.02 .06-.09 .275L-.01 .29Q.06 .06-.01-.17zM.11-.16Q.18 .06 .11 .275L.18 .25Q.25 .06 .18-.13z'], [INK, 'M.33 .02L.45 .06 .33 .1z'], ...eyes(-.2, .02, .055, .035), ln('M-.26 .1Q-.2 .16-.14 .1', INK, .03), ...big ? [['#ffd94d', 'M-.36-.13L-.38-.36-.28-.26-.2-.4-.12-.26-.02-.36-.04-.13Q-.2-.19-.36-.13z', INK, .035], ['#e8453c', o(-.2, -.2, .035)]] : []];
const ART = {
  pebble: [['#a9a5b3', 'M-.36 .18Q-.4-.1-.12-.2Q.16-.3 .32-.04Q.44 .2 .24 .27Q-.1 .36-.36 .18z', INK, .045], ['#c9c6d1', 'M-.22 0Q-.16-.12 .02-.14Q-.06-.02-.22 0z']],
  cherry: [ln('M-.17 .1Q-.1-.22 .16-.38Q.22-.1 .2 .1', '#3f7d3a', .05), [leaf, 'M.14-.38Q.36-.5 .44-.28Q.24-.22 .14-.38z', INK, .03], ['#e8374a', o(-.18, .2, .19), INK, .045], ['#e8374a', o(.19, .22, .19), INK, .045], ['#ffb3b8', o(-.25, .13, .05, .035) + o(.12, .15, .05, .035)]],
  lemon: [['#ffd93b', 'M-.42 .1Q-.34 .06-.3-.04Q-.16-.3 .1-.26Q.22-.24 .3-.18Q.38-.24 .42-.16Q.42-.08 .36-.04Q.36 .24 .06 .3Q-.18 .32-.28 .2Q-.36 .22-.42 .1z', INK, .045], ['#fff2a6', 'M-.18-.02Q-.1-.18 .08-.17Q-.06-.1-.18-.02z'], [leaf, 'M.3-.2Q.3-.42 .08-.42Q.1-.24 .3-.2z', INK, .03]],
  daisy: [...petals(8, .25, .15, .1, '#fff'), ['#ffc62e', o(0, 0, .14), INK, .035], ['#e0982a', o(-.04, .03, .02) + o(.04, -.03, .02) + o(.05, .05, .02) + o(-.03, -.05, .02)]],
  bee: beeArt(), queen: beeArt(true),
  ant: [ln('M-.02 .06L-.12 .32M.02 .06L.08 .32M-.1 .04L-.3 .28M.1 .02L.26 .28M-.27-.14L-.42-.34M-.22-.16L-.24-.38', INK, .04), ['#b5482f', tilted(.24, -.02, .19, .15, -.2), INK, .04], ['#b5482f', o(0, .02, .11, .09), INK, .04], ['#c9573b', o(-.24, -.04, .16, .14), INK, .04], ...eyes(-.28, -.06, .05, .03), ['#fff', o(.2, -.07, .05, .03)]],
  kite: [ln('M0 .24Q.18 .32 .06 .4T.12 .49', '#8a5bb5', .035), ['#ff7a3d', 'M0-.46L.3-.1 0 .26-.3-.1z', INK, .045], ['#ffd23f', 'M0-.46L.3-.1H0zM0 .26L-.3-.1H0z'], ln('M0-.46V.26M-.3-.1H.3', INK, .03), ln('M0-.46L.3-.1 0 .26-.3-.1z', INK, .045), ['#3fb1c9', 'M.04 .32L.2 .26 .19 .38zM.07 .35L-.08 .3-.06 .42z', INK, .02]],
  duck: [['#5ab3e8', 'M-.46 .26Q-.34 .2-.23 .26T0 .26 .23 .26 .46 .26V.36Q.4 .42 .3 .42H-.3Q-.4 .42-.46 .36z'], ['#ffcf3a', 'M-.4-.02Q-.34 .3 0 .3Q.34 .3 .36 0Q.24 .04 .14 .02Q.26-.12 .2-.26Q.12-.42-.05-.38Q-.22-.33-.18-.12Q-.17-.04-.12 0Q-.26 .06-.4-.02z', INK, .045], ['#ff8a2a', 'M.19-.24Q.36-.24 .38-.15Q.28-.09 .17-.13z', INK, .03], [INK, o(.07, -.23, .035)], ln('M-.18 .1Q-.02 .22 .14 .12', '#d99a1f', .035)],
  die: [['#fff', 'M-.28-.34H.28Q.34-.34 .34-.28V.28Q.34 .34 .28 .34H-.28Q-.34 .34-.34 .28V-.28Q-.34-.34-.28-.34z', INK, .045], ['#e2dcea', 'M-.31 .22V.28Q-.31 .31-.28 .31H.28Q.31 .31 .31 .28V.22z']],
  egg: [['#fff3dc', 'M0-.4Q.3-.2 .3 .08Q.28 .38 0 .38Q-.28 .38-.3 .08Q-.3-.2 0-.4z', INK, .045], ['#7ec8d8', o(-.12, -.05, .06) + o(.12, .08, .07) + o(-.06, .22, .05) + o(.08, -.17, .04)], ['#fff', o(-.12, -.22, .04, .06)]],
  mole: [['#7a5a43', 'M-.46 .4Q-.4 .16 0 .16T.46 .4z', INK, .04], ['#5d5470', 'M-.26 .24Q-.32-.3 0-.34Q.32-.3 .26 .24z', INK, .045], ['#f6a8b8', o(0, -.06, .09, .07), INK, .035], ...eyes(0, -.18, .11, .03), ['#fbd0d8', 'M-.32 .26Q-.34 .1-.24 .1T-.12 .26zM.32 .26Q.34 .1 .24 .1T.12 .26z', INK, .035], ln('M0 .01V.07', INK, .03)],
  snail: [['#e8c79a', 'M-.42 .32Q-.3 .2-.2 .24H.12Q.26 .2 .26-.02Q.26-.16 .36-.14Q.46-.1 .42 .1Q.38 .34 .16 .34H-.38z', INK, .04], ln('M.32-.14L.28-.32M.4-.12L.45-.3', INK, .035), [INK, o(.28, -.33, .035) + o(.45, -.31, .035)], ['#d9608a', o(-.07, 0, .27), INK, .045], ln('M-.07 .14Q-.24 .12-.22-.03Q-.18-.17-.03-.15Q.1-.12 .08 .01Q.04 .1-.04 .06Q-.1 0-.04-.04', '#fff0f5', .045)],
  drum: [['#e8453c', 'M-.34-.14V.22Q-.3 .36 0 .36T.34 .22V-.14z', INK, .045], ln('M-.34 .2L-.2-.02-.06 .3 .08 .02 .2 .28 .34 .02', '#ffe27a', .035), ['#fff4dc', o(0, -.14, .34, .13), INK, .045], ln('M-.4-.42L-.1-.16M.4-.42L.1-.16', '#c98a4a', .05), ['#f6d9a8', o(-.1, -.16, .05) + o(.1, -.16, .05), INK, .025]],
  pineapple: [[leaf, 'M0-.14Q-.3-.2-.3-.4Q-.16-.38-.1-.3Q-.1-.44 0-.5Q.1-.44 .1-.3Q.16-.38 .3-.4Q.3-.2 0-.14z', INK, .035], ['#f5a623', o(0, .14, .25, .3), INK, .045], ln('M-.2 0L.12 .4M-.06-.12L.22 .24M-.24 .18L-.04 .42M.2 0L-.12 .4M.06-.12L-.22 .24M.24 .18L.04 .42', '#c4761a', .025)],
  sunflower: [...petals(12, .29, .14, .075, '#ffb21e'), ['#7a4524', o(0, 0, .22), INK, .035], ['#a8663a', o(-.08, -.06, .025) + o(.05, -.09, .025) + o(.1, .04, .025) + o(-.04, .05, .025) + o(-.11, .08, .02) + o(.03, .12, .025)]],
  pumpkin: [['#4e8b3a', 'M-.04-.18Q-.06-.36 .1-.44L.18-.36Q.08-.3 .08-.18z', INK, .035], ['#f0812a', o(-.2, .08, .2, .27) + o(.2, .08, .2, .27), INK, .045], ['#ff9b45', o(0, .08, .17, .29), INK, .04], ['#ffc48a', o(-.05, -.06, .035, .08)]],
  monkey: [['#8a5a35', o(-.34, 0, .11) + o(.34, 0, .11), INK, .04], ['#8a5a35', o(0, -.02, .32, .34), INK, .045], ['#f3cf9f', 'M0-.14Q-.08-.26-.18-.2Q-.28-.1-.2 .02Q-.28 .1-.22 .2Q-.12 .3 0 .3T.22 .2Q.28 .1 .2 .02Q.28-.1 .18-.2Q.08-.26 0-.14z', INK, .025], ...eyes(0, -.05, .1, .045), ln('M-.12 .14Q0 .26 .12 .14', INK, .035), [INK, o(-.03, .07, .015) + o(.03, .07, .015)]],
  butterfly: [['#b98cf0', 'M-.02 0Q-.2-.4-.42-.3Q-.5-.04-.02 .04zM.02 0Q.2-.4 .42-.3Q.5-.04 .02 .04z', INK, .04], ['#ff8fbd', 'M-.02 .04Q-.38 .06-.32 .28Q-.16 .42-.02 .08zM.02 .04Q.38 .06 .32 .28Q.16 .42 .02 .08z', INK, .04], ['#fff', o(-.28, -.18, .05) + o(.28, -.18, .05) + o(-.2, .2, .035) + o(.2, .2, .035)], ln('M-.01-.14Q-.06-.3-.14-.34M.01-.14Q.06-.3 .14-.34', INK, .03), [INK, o(0, .04, .045, .2)]],
  parrot: [['#2f8fd0', 'M.02 .14L.14 .48 .24 .44 .2 .1z', INK, .035], ['#e8453c', 'M-.2-.16Q-.22-.42 .04-.42Q.28-.4 .28-.1Q.3 .22 .08 .32Q-.14 .3-.16 .06z', INK, .045], ['#ffc62e', 'M.28-.08Q.36 .2 .14 .3Q.06 .1 .12-.06Q.2-.14 .28-.08z', INK, .035], ['#2f8fd0', 'M.3 .02Q.34 .22 .16 .3Q.14 .16 .3 .02z'], ['#fff', o(-.06, -.2, .1), INK, .025], [INK, o(-.08, -.2, .045)], ['#4a4458', 'M-.16-.2Q-.4-.18-.34 .06Q-.26 .02-.16-.02z', INK, .03]],
  skunk: [['#3a3350', 'M.08 .3Q.4 .3 .4 0Q.4-.18 .28-.24Q.4-.3 .34-.42Q.1-.48 .06-.22Q.04-.06 .16 .06z', INK, .045], ['#fff', 'M.2 .16Q.32 .04 .22-.14Q.18-.28 .28-.36Q.14-.36 .13-.2Q.14-.04 .22 .04z'], ['#3a3350', o(-.1, .1, .28, .26), INK, .045], ['#3a3350', o(-.28, -.13, .06) + o(.05, -.14, .06), INK, .03], ['#fff', 'M-.15-.16Q-.08-.16-.07-.08L-.09 .06H-.15L-.17-.08z'], ['#fff', o(-.2, .04, .07) + o(-.03, .04, .07)], [INK, o(-.19, .05, .035) + o(-.04, .05, .035)], ['#f6a8b8', o(-.115, .14, .05, .035), INK, .02], ln('M-.2 .22Q-.115 .28-.03 .22', '#fff', .03)],
  can: [ln('M.14-.16Q.46-.2 .4 .08Q.36 .2 .16 .2', '#2f7fae', .07), ['#4aa8d8', 'M-.18 .06L-.4-.2-.34-.26-.14-.08z', INK, .04], ['#4aa8d8', 'M-.18-.14H.2V.3H-.18z', INK, .045], ['#7fcbee', 'M-.13-.09H-.03V.25H-.13z'], ln('M-.18-.14Q0-.42 .2-.14', INK, .045), ['#4aa8d8', 'M-.48-.2L-.3-.36-.27-.27-.4-.15z', INK, .035], ['#8fd4f5', o(-.42, 0, .025, .04) + o(-.34, .1, .025, .04) + o(-.46, .16, .025, .04)]],
  clover: [ln('M.02 .06Q.06 .3 .2 .42', '#2f7a35', .06), ...range(4).map(i => { const e = i * Math.PI / 2 + .785, x = Math.cos(e) * .2, y = Math.sin(e) * .2 - .04; return ['#4fb553', o(x, y, .165), INK, .035]; }), ['#4fb553', o(0, -.04, .12)], ln('M0-.04L.16-.2M0-.04L-.16-.2M0-.04L.16 .12M0-.04L-.16 .12', '#a5e08f', .025)],
  rainbow: [...['#e8453c', '#ff9a2a', '#ffd93b', '#56b95a', '#3d84e0'].map((col, i) => ln(`M${-.36 + i * .062} .2A${.36 - i * .062} ${.4 - i * .062} 0 0 1 ${.36 - i * .062} .2`, col, .066)), ln('M-.393 .2A.393 .433 0 0 1 .393 .2M-.08 .2A.08 .12 0 0 1 .08 .2', INK, .03), ['#fff', o(-.34, .24, .09) + o(-.22, .2, .1) + o(-.13, .27, .08) + o(.34, .24, .09) + o(.22, .2, .1) + o(.13, .27, .08), INK, .03], ['#fff', o(-.25, .24, .1, .07) + o(.25, .24, .1, .07)]],
  balloon: [ln('M0 .26Q.08 .34 0 .4T.02 .5', INK, .03), ['#ff5d8f', 'M-.05 .24L.05 .24 .08 .3H-.08z', INK, .03], ['#ff5d8f', 'M0-.46Q.3-.44 .3-.12Q.28 .16 0 .25Q-.28 .16-.3-.12Q-.3-.44 0-.46z', INK, .045], ['#ffc2d6', tilted(-.13, -.24, .1, .055, -.8)]],
  gift: [['#7a5be0', 'M-.32-.1H.32V.36H-.32z', INK, .045], ['#9a7ff0', 'M-.38-.2H.38V-.04H-.38z', INK, .04], ['#ffd23f', 'M-.07-.2H.07V.36H-.07z', INK, .03], ['#ffd23f', 'M0-.2Q-.3-.2-.26-.36Q-.1-.46 0-.2zM0-.2Q.3-.2 .26-.36Q.1-.46 0-.2z', INK, .035]],
  peacock: [...range(7).map(i => { const e = Math.PI + (i + .5) * Math.PI / 7; return ['#2fa88a', tilted(Math.cos(e) * .28, .16 + Math.sin(e) * .33, .21, .085, Math.atan2(Math.sin(e) * .33, Math.cos(e) * .28)), INK, .025]; }), [ '#ffd23f', range(7).map(i => { const e = Math.PI + (i + .5) * Math.PI / 7; return o(Math.cos(e) * .37, .16 + Math.sin(e) * .45, .05); }).join('')], ['#2b5bc0', range(7).map(i => { const e = Math.PI + (i + .5) * Math.PI / 7; return o(Math.cos(e) * .37, .16 + Math.sin(e) * .45, .028); }).join('')], ['#2f6fd0', 'M-.14 .4Q-.2 .16-.06 .06Q-.12-.02-.1-.1Q-.06-.2 .04-.17Q.14-.13 .1 0Q.08 .06 .12 .14Q.2 .28 .12 .4z', INK, .04], ['#ffb02e', 'M-.1-.08L-.2-.03-.08 0z', INK, .02], [INK, o(-.02, -.08, .025)]],
  clock: [['#e8453c', o(-.22, -.28, .11) + o(.22, -.28, .11), INK, .04], ln('M-.2 .3L-.28 .42M.2 .3L.28 .42', INK, .06), ['#e8453c', o(0, .04, .34), INK, .045], ['#fff', o(0, .04, .25), INK, .03], ln('M0 .04V-.12M0 .04L.12 .1', INK, .045), [INK, o(0, .04, .03)]],
  firework: [ln('M.02 .1L.16 .48', '#a8764a', .05), ['#3d84e0', 'M-.14-.2L.08-.27 .2 .14-.02 .21z', INK, .045], ['#fff', 'M-.1-.08L.12-.15 .145-.07-.075 0zM-.05 .08L.165 .01 .19 .09-.03 .16z'], ['#e8453c', 'M-.2-.17L-.12-.46 .13-.28z', INK, .045], ['#ffd23f', 'M-.36-.3L-.33-.22-.25-.2-.32-.15-.31-.06-.37-.12-.45-.09-.42-.17-.47-.24-.39-.23zM.34-.4L.37-.31 .45-.29 .38-.24 .39-.15 .33-.21 .25-.18 .28-.26 .23-.33 .31-.32z', INK, .02]],
  seven: [['#ffd23f', 'M-.3-.4H.34L.34-.24Q.1 .06 .08 .4H-.14Q-.12 .1 .08-.18H-.14L-.17-.08H-.3z', INK, .05], ['#e8453c', 'M-.24-.34H.28V-.26Q.04 .04 .02 .34H-.07Q-.05 .06 .19-.24H-.2L-.22-.14H-.24z']],
  disco: [ln('M0-.5V-.36', INK, .035), ['#b8c6e8', o(0, 0, .35), INK, .045], ['#e8eefb', 'M-.27-.16H-.09V0H-.33Q-.33-.08-.27-.16zM.1-.32Q.2-.28 .26-.17H.1zM-.08 .02H.08V.17H-.08z'], ['#ff8fbd', 'M.1 .02H.33Q.33 .1 .27 .17H.1zM-.09-.33H.08V-.18H-.09z'], ['#7fd0f0', 'M-.33 .02H-.1V.17H-.27Q-.32 .1-.33 .02zM.1-.15H.28Q.33-.08 .33 0H.1zM-.08 .19H.08V.33Q0 .35-.08 .33z'], ln('M-.09-.33V.33M.09-.33V.33M-.27-.17H.27M-.34 .01H.34M-.27 .18H.27', '#6d7bab', .02), ['#fff', 'M.36-.4L.39-.32 .47-.3 .39-.27 .36-.19 .33-.27 .25-.3 .33-.32zM-.4 .2L-.38 .26-.32 .28-.38 .3-.4 .36-.42 .3-.48 .28-.42 .26z', INK, .015]],
  sun: [['#ff9a2a', range(10).map(i => { const e = i * Math.PI / 5, a = e - .2, b = e + .2; return `M${(Math.cos(a) * .27).toFixed(3)} ${(Math.sin(a) * .27).toFixed(3)}L${(Math.cos(e) * .47).toFixed(3)} ${(Math.sin(e) * .47).toFixed(3)}L${(Math.cos(b) * .27).toFixed(3)} ${(Math.sin(b) * .27).toFixed(3)}z`; }).join(''), INK, .035], ['#ffd93b', o(0, 0, .29), INK, .045], ...eyes(0, -.04, .1, .04), ln('M-.11 .08Q0 .2 .11 .08', INK, .035), ['#ffab7a', o(-.19, .05, .04, .03) + o(.19, .05, .04, .03)]],
  lion: [['#c9642a', range(10).map(i => { const e = i * Math.PI / 5; return o(+(Math.cos(e) * .29).toFixed(3), +(Math.sin(e) * .29).toFixed(3), .15); }).join(''), INK, .04], ['#c9642a', o(0, 0, .32)], ['#ffc65a', o(0, .01, .26, .25), INK, .04], ...eyes(0, -.05, .1, .04), ['#7a3a1e', 'M-.06 .05H.06L0 .11z'], ln('M0 .11V.15M0 .15Q-.06 .2-.1 .15M0 .15Q.06 .2 .1 .15', INK, .03)],
  whale: [['#4a8fd8', 'M-.44 .06Q-.44-.22-.1-.22Q.2-.22 .28 .02Q.34-.04 .3-.18Q.24-.3 .34-.34Q.4-.32 .4-.24Q.46-.3 .5-.22Q.46-.08 .42 0Q.4 .34 0 .34Q-.42 .34-.44 .06z', INK, .045], ['#d9ecfb', 'M-.42 .12Q-.2 .22 .06 .18Q-.02 .32-.14 .31Q-.38 .3-.42 .12z'], [INK, o(-.24, 0, .035)], ln('M-.14-.26Q-.14-.36-.24-.4M-.14-.26Q-.14-.38-.04-.42', '#7fd0f0', .045)],
  goose: [['#ff8a2a', 'M-.02 .3V.44H-.12M.12 .3V.44H.02', '#ff8a2a', .05], ['#fff', 'M-.14-.02Q-.1-.2-.16-.28Q-.2-.44-.06-.45Q.08-.44 .06-.26Q.04-.12 .08-.06Q.3-.12 .44-.02Q.42 .3 .1 .32Q-.18 .32-.2 .12Q-.2 .04-.14-.02z', INK, .045], ['#ff8a2a', 'M-.16-.36L-.34-.3-.15-.26z', INK, .03], [INK, o(-.07, -.35, .03)], ['#e3e6f2', 'M.04 .06Q.2-.02 .36 .02Q.32 .2 .14 .2Q.02 .18 .04 .06z']]
};
const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];
/** Draw a picture around 0, 0. die = what a die shows. */
const inked = (c, k, die = 5) => { for (const [fill, d, line, w] of ART[k]) { const q = PATH[d] || (PATH[d] = new Path2D(d)); if (line) { c.strokeStyle = line; c.lineWidth = fill ? w * 2 : w; if (fill) { c.lineWidth = w; } } if (fill) { c.fillStyle = fill; c.fill(q); } if (line) c.stroke(q); } if (k === 'die') { c.fillStyle = INK; for (const [x, y] of PIPS[die]) { c.beginPath(); c.arc(x * .18, y * .18, .065, 0, 7); c.fill(); } } }, PATH = {};
const pic = (c, k, x, y, z, die, turn) => sprite(c, 'jp' + k + (k === 'die' ? die || 5 : ''), [-.56, -.56, 1.12, 1.12], x, y, z, q => inked(q, k, die), false, turn);

/* ---------- The screen: a hippo with the reels in its open mouth, a lever next to it, and its pile of melons below ---------- */
const BUSY = new WeakSet(), SKIN = '#b594d8', DARK = '#8f6fb8', LIGHT = '#cbb2e6', LOWS = k => PICS[k][0].charAt(0).toLowerCase() + PICS[k][0].slice(1), clampd = (v, a, b) => Math.max(a, Math.min(b, v));
/** A slice of melon, one unit wide. */
const melon = (c, x, y, z, turn) => sprite(c, 'jpmelon', [-.56, -.36, 1.12, .8], x, y, z, k => { const f = (d, fill, line, w) => { const q = new Path2D(d); if (fill) { k.fillStyle = fill; k.fill(q); } if (line) { k.strokeStyle = line; k.lineWidth = w; k.stroke(q); } }; f('M-.5-.2A.5 .55 0 0 0 .5-.2z', '#3f9a4a', INK, .07); f('M-.42-.2A.42 .46 0 0 0 .42-.2z', '#eafbd8'); f('M-.36-.2A.36 .39 0 0 0 .36-.2z', '#ff4f62'); f('M-.18-.08l.02 .07M0-.06v.08M.18-.08l-.02 .07M-.08 .07l.01 .05M.09 .07l-.01 .05', '', INK, .045); }, false, turn);
/** The top half of the head. mood: 1 = happy, -1 = cross, 2 = amazed, and look = where the eyes go, from -1 to 1. */
function head(c, w, h, mood, look) {
  const el = (x, y, a, b, col, line = .07) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); } }, e = h * .36, up = -h * .6;
  for (const s of [-1, 1]) { el(s * w * .33, -h * .84, w * .052, h * .15, SKIN, .09); el(s * w * .33, -h * .82, w * .027, h * .08, '#f0a6c0', 0); }
  c.fillStyle = SKIN; c.strokeStyle = INK; c.lineWidth = .1; c.beginPath(); c.moveTo(-w * .4, -h * .1); c.bezierCurveTo(-w * .4, -h * 1.12, w * .4, -h * 1.12, w * .4, -h * .1); c.fill(); c.stroke();
  for (const s of [-1, 1]) { const x = s * w * .17; if (mood === 1) { c.lineWidth = .11; c.beginPath(); c.arc(x, up + e * .3, e * .45, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.lineWidth = .1; } else { el(x, up, e * .46, e * (mood === 2 ? .62 : .54), '#fff'); el(x + look * e * .16, up + e * .14, e * .22, e * .26, INK, 0); el(x + look * e * .16 - e * .07, up + e * .04, e * .08, e * .08, '#fff', 0); if (mood < 0) { const lid = d => { c.beginPath(); c.moveTo(x - s * e * .6, up - e * .06 + d); c.lineTo(x + s * e * .6, up - e * .42 + d); }; c.save(); c.beginPath(); c.ellipse(x, up, e * .46, e * .54, 0, 0, 7); c.clip(); lid(0); c.lineTo(x + s * e * .6, up - e); c.lineTo(x - s * e * .6, up - e); c.fillStyle = DARK; c.fill(); c.restore(); lid(0); c.stroke(); } } }
  c.fillStyle = LIGHT; c.beginPath(); c.roundRect(-w / 2, -h * .46, w, h * .54, [h * .27, h * .27, h * .16, h * .16]); c.fill(); c.stroke(); for (const s of [-1, 1]) { el(s * w * .2, -h * .27, w * .042, h * .075, DARK, 0); el(s * w * .2, -h * .25, w * .026, h * .045, INK, 0); el(s * w * .36, -h * .17, w * .05, h * .055, '#f3b3cc', 0); }
}
/** What the hippo gets for dessert unless you pick something else. */
const dull = s => ['pebble', 'cherry'].find(k => s.bag.some(q => q[0] === k)) || '';
const icon = (k, px = 44) => { const q = document.createElement('canvas'), d = Math.min(3, window.devicePixelRatio || 1); q.width = q.height = Math.round(px * d); q.style.width = q.style.height = px + 'px'; const c = q.getContext('2d'); c.lineCap = c.lineJoin = 'round'; c.setTransform(q.width * .94, 0, 0, q.width * .94, q.width / 2, q.width / 2); inked(c, k); return q; };
const kinds = bag => { const M = new Map(); for (const [k] of bag) M.set(k, (M.get(k) || 0) + 1); return [...M].sort((a, b) => PICS[a[0]][2] - PICS[b[0]][2] || PICS[a[0]][1] - PICS[b[0]][1] || KINDS.indexOf(a[0]) - KINDS.indexOf(b[0])); };

function view(G) {
  const { p, el, pad } = G, { noise } = ZOG, still = ZOG.still(); pad.innerHTML = '<div class="jpmain"><button class="key">0</button></div><div class="jplow"><button class="key">0</button></div>'; const [main, low] = pad.children; // first, because the board gets what's left
  const q = el.parentNode, K = q && q.clientWidth ? q.clientHeight / q.clientWidth : 1.15, W = K < .8 ? Math.min(14, 8 / K) : 10, H = Math.min(13, W * K), HEAD = clampd(H * .23, 1.75, 2.9), BAR = 1.15, JAW = clampd(H * .085, .7, 1.05), BW = W - 1.55, CX = .22 + BW / 2, Y0 = HEAD, Y1 = H - BAR - JAW, MID = (Y0 + Y1) / 2, LX = W - .72;
  let film = null, raf = 0, last = 0, lever = 0, pullBy = -1, msg = '', list = false, sel = '', focus = -1, sum = 0, shown = null; BUSY.delete(G.s);
  const grid = w => { const cw = Math.min((BW - .75) / w, 2.6), ch = Math.min((Y1 - Y0 - .32) / ROWS, cw * 1.3); return { w, cw, ch, z: Math.min(cw, ch) * .84, x0: CX - cw * w / 2, y0: MID + .06 - ch * ROWS / 2 }; };
  const back = layer(W, H, c => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fc9d6'); g.addColorStop(1, '#2f8fa8'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#4fb06a'; for (let x = 0; x < W + 1; x += 1.3) { c.beginPath(); c.ellipse(x, H * .16 + Math.sin(x * 2) * .12, 1, .8, 0, 0, 7); c.fill(); } c.fillStyle = '#3ba0b8'; c.fillRect(0, H * .2, W, H); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .05; for (let i = 0; i < 9; i++) { const x = i * 1.93 % W, y = H * .24 + i * 1.31 % (H * .7); c.beginPath(); c.moveTo(x, y); c.lineTo(x + .7, y); c.stroke(); }
    c.fillStyle = SKIN; c.strokeStyle = INK; c.lineWidth = .1; c.beginPath(); c.roundRect(CX - BW / 2, Y0 - .6, BW, H - BAR - Y0 + .5, 1.1); c.fill(); c.stroke();
    c.fillStyle = '#7d2548'; c.beginPath(); c.roundRect(CX - BW / 2 + .24, Y0 - .5, BW - .48, Y1 - Y0 + .5, .5); c.fill(); c.fillStyle = '#e4678d'; c.beginPath(); c.ellipse(CX, Y1 + .1, BW * .36, Math.min(1.3, (Y1 - Y0) * .28), 0, Math.PI, Math.PI * 2); c.fill();
    c.fillStyle = LIGHT; c.beginPath(); c.roundRect(CX - BW / 2, Y1 - .1, BW, JAW, [.25, .25, JAW * .7, JAW * .7]); c.fill(); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(LX - .3, MID - 1.5, .6, 3, .3); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.roundRect(LX - .22, MID - 1.42, .44, 2.84, .22); c.fill(); c.stroke();
  });
  const teeth = c => { c.fillStyle = '#fffaf0'; c.strokeStyle = INK; c.lineWidth = .07; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(CX + s * (BW / 2 - .26), Y1 - .05); c.lineTo(CX + s * (BW / 2 - .34), Y1 - .85); c.quadraticCurveTo(CX + s * (BW / 2 - .6), Y1 - .9, CX + s * (BW / 2 - .72), Y1 - .05); c.closePath(); c.fill(); c.stroke(); } };
  const topTeeth = c => { c.fillStyle = '#fffaf0'; c.strokeStyle = INK; c.lineWidth = .07; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * (BW / 2 - .42) - .17, 0, .34, .4, [0, 0, .12, .12]); c.fill(); c.stroke(); } };
  /** What everybody pays in the end, worked out again, so a game that's opened later shows the same. */
  const seen = s => { if (shown && shown.s === s && shown.n === s.n) return shown; const log = [], e = s.g.length ? count(s.was, s.g, s.w, s.d, log) : { v: [], all: 0 }; return shown = { s, n: s.n, log, v: e.v }; };
  const at = (g, i) => [g.x0 + (i % g.w + .5) * g.cw, g.y0 + (Math.floor(i / g.w) + .5) * g.ch];
  /** A number in the corner of a window. */
  const badge = (c, g, i, t, z = 1, col = '#fff') => { const [x, y] = at(g, i), q = g.z * .33 * z, w = ZOG.girth(t) * q + q * .55; c.fillStyle = 'rgba(59,33,64,.9)'; c.beginPath(); c.roundRect(x + g.cw * .45 - w, y + g.ch * .46 - q * 1.15, w, q * 1.2, q * .5); c.fill(); caption(c, t, x + g.cw * .45 - w / 2, y + g.ch * .46 - q * .56, q, col, null); };
  function windows(c, g, s, R, f) {
    for (let x = 0; x < g.w; x++) {
      const X = g.x0 + x * g.cw, stopAt = f && f.k === 'spin' ? f.stop[x] : 0, rolling = f && f.k === 'spin' && f.t < stopAt; c.fillStyle = '#fff8ea'; c.beginPath(); c.roundRect(X + .05, g.y0, g.cw - .1, g.ch * ROWS, .22); c.fill(); c.save(); c.beginPath(); c.roundRect(X + .05, g.y0, g.cw - .1, g.ch * ROWS, .22); c.clip();
      if (rolling || f && f.k === 'spin' && f.t < stopAt + .12) { const left = stopAt - f.t, d = left > 0 ? left * left * 9 + left * 7 : -Math.sin(-left / .12 * Math.PI) * .09, top = Math.floor(d); for (let r = top; r <= top + ROWS; r++) { const i = r * g.w + x, own = r >= 0 && r < ROWS, j = own ? s.g[i] : Math.abs(r * 7 + x * 5 + s.n * 3) % s.was.length; if (j >= 0) pic(c, s.was[j][0], X + g.cw / 2, g.y0 + (r - d + .5) * g.ch, g.z, own ? s.d[i] : 5); } } // the last three are the real ones
      else for (let y = 0; y < ROWS; y++) { const i = y * g.w + x, j = s.g.length ? s.w === g.w ? s.g[i] : x < s.w ? s.g[y * s.w + x] : -2 : -1; if (j === -2 || !s.g.length) { const k = s.g.length ? '' : ['cherry', 'daisy', 'cherry'][(x + y) % 3]; if (k) { c.globalAlpha = .35; pic(c, k, X + g.cw / 2, g.y0 + (y + .5) * g.ch, g.z * .8); c.globalAlpha = 1; } else caption(c, '★', X + g.cw / 2, g.y0 + (y + .5) * g.ch, g.z * .5, '#ffd23f', null); continue; } if (j < 0) continue; const w = f && f.wig && f.wig[i] || 0, k = s.was[j][0], eaten = f && f.eaten && f.eaten.has(i); if (!eaten) pic(c, k, X + g.cw / 2, g.y0 + (y + .5) * g.ch - w * .05, g.z * (1 + w * .13), s.d[i], w ? Math.sin(film.t * 26) * .1 * w : 0); }
      c.restore(); c.strokeStyle = INK; c.lineWidth = .08; c.beginPath(); c.roundRect(X + .05, g.y0, g.cw - .1, g.ch * ROWS, .22); c.stroke(); c.strokeStyle = 'rgba(59,33,64,.16)'; c.lineWidth = .04; for (let y = 1; y < ROWS; y++) { c.beginPath(); c.moveTo(X + .16, g.y0 + y * g.ch); c.lineTo(X + g.cw - .16, g.y0 + y * g.ch); c.stroke(); }
    }
  }
  const TINT = { add: '#8ff0a4', eat: '#8ff0a4', self: '#8ff0a4', times: '#ffd23f', line: '#ffd23f', boom: '#ff9ac0', none: '#c9c2d6', same: '#8fdcff' };
  const paint = sketch(G, W, H, c => {
    const s = G.s, f = film, part = f && f.parts[f.i], w = f ? f.w : reels(s.i), g = grid(w), wide = !f && /dessert|pick|pull/.test(s.ph) && s.g.length && s.w < w; back(c); let jaw = 0, mood = 0, look = 0, pile = s.pile, note = '';
    if (f && f.kind === 'pull') { pile = f.from + (part.k === 'sum' ? Math.round((s.pile - f.from) * clampd((f.t - .25) / .5, 0, 1)) : 0); look = part.k === 'spin' ? Math.sin(f.t * 9) : 0; mood = part.k === 'sum' && s.jack ? 2 : 0; } if (f && f.kind === 'lunch') { const t = f.t, u = clampd(t / .8, 0, 1); pile = Math.round(f.from + (f.to - f.from) * u); jaw = t < .85 ? 0 : t < 1.75 ? Math.abs(Math.sin((t - .85) / .9 * Math.PI * 3)) * .92 : 0; mood = t > 1.75 ? f.ok ? 1 : -1 : t < .85 ? 2 : 1; } if (f && f.kind === 'sweet') { jaw = f.t < .4 ? 0 : Math.abs(Math.sin((f.t - .4) / .6 * Math.PI * 2)) * .92; mood = f.t > .4 ? 1 : 2; } if (!f) mood = s.ph === 'over' ? -1 : s.ph === 'full' || s.ph === 'dessert' ? 1 : 0; if (!f && G.won && s.ph !== 'over') mood = 1;
    const R = !f || f.kind !== 'pull' ? seen(s) : null; const st = part && part.k === 'step' ? { k: 'step', wig: {}, eaten: f.eaten } : part && part.k === 'sum' ? { k: 'sum', eaten: f.eaten } : part && part.k === 'spin' ? { k: 'spin', t: f.t, stop: f.stop } : null; if (part && part.k === 'step') { const [what, by, to] = part.e, u = Math.sin(Math.min(1, f.t / part.long) * Math.PI); if (what === 'line' || what === 'base') for (const i of to) st.wig[i] = what === 'base' ? 0 : u; else st.wig[by] = u; }
    teeth(c); windows(c, g, s, R, st);
    if (part && part.k === 'step') { const [what, by, to, V] = part.e, u = Math.min(1, f.t / part.long), z = 1 + Math.max(0, 1 - u * 2.2) * .7; if (what === 'line') { const a = at(g, to[0]), b = at(g, to[to.length - 1]); c.strokeStyle = 'rgba(255,190,40,.75)'; c.lineWidth = .24; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
      const hot = new Set(what === 'eat' || what === 'self' || what === 'same' ? [by] : to); if (what !== 'base' && what !== 'line') for (const i of hot) { const [x, y] = at(g, i); c.strokeStyle = TINT[what]; c.lineWidth = .12; c.beginPath(); c.roundRect(x - g.cw / 2 + .1, y - g.ch / 2 + .06, g.cw - .2, g.ch - .12, .2); c.stroke(); }
      V.forEach((v, i) => { if (s.g[i] >= 0 && !f.eaten.has(i)) badge(c, g, i, v, what === 'base' || hot.has(i) ? z : 1, hot.has(i) && what !== 'base' ? TINT[what] : '#fff'); }); const op = { line: '×' + by, times: '×2', boom: '×2', none: '×0' }[what]; if (op) { const [x, y] = what === 'line' ? at(g, to[to.length >> 1]) : what === 'boom' ? [CX, MID] : at(g, by); caption(c, op, x, y - (what === 'boom' ? 0 : g.ch * .1) - u * .3, (what === 'boom' ? 2 : what === 'line' ? 1.15 : .8) * (.7 + Math.min(1, u * 4) * .3), TINT[what] || '#fff', INK); } }
    else if (part && part.k === 'sum') { const V = f.log[f.log.length - 1][3]; V.forEach((v, i) => { if (s.g[i] >= 0 && !f.eaten.has(i)) badge(c, g, i, v); }); }
    else if (!f && s.g.length && !list) R.v.forEach((v, i) => { if (s.g[i] >= 0) badge(c, g, wide ? Math.floor(i / s.w) * g.w + i % s.w : i, v); });
    if (f && f.kind === 'lunch' && f.t < 1) for (const m of f.fly) { const u = clampd((f.t - m[0]) / .42, 0, 1); if (u > 0 && u < 1) melon(c, m[1] + (CX + m[2] - m[1]) * u, H - BAR / 2 + (MID - H + BAR / 2) * u - Math.sin(u * Math.PI) * (.6 + Math.abs(m[2]) * .5), .62, u * 5 + m[2]); } if (f && f.kind === 'sweet') { const u = clampd(f.t / .4, 0, 1); if (u < 1) pic(c, f.k, CX + (1 - u) * .8, H - 1 + (MID - H + 1) * u - Math.sin(u * Math.PI), 1.3, 5, u * 4); }
    c.save(); c.translate(CX, Y0 + jaw * (Y1 - Y0 - .1)); topTeeth(c); head(c, BW, HEAD, mood, look); c.restore();
    // the lever
    const a = lever * 2.4 - 1.2; c.strokeStyle = INK; c.lineWidth = .3; c.beginPath(); c.moveTo(LX, MID); c.lineTo(LX, MID + a); c.stroke(); c.strokeStyle = '#d9dfe8'; c.lineWidth = .16; c.stroke(); sprite(c, 'jpknob', [-1.1, -1.1, 2.2, 2.2], LX, MID + a, .46, k => { k.fillStyle = '#ff4f62'; k.strokeStyle = INK; k.lineWidth = .2; k.beginPath(); k.arc(0, 0, .95, 0, 7); k.fill(); k.stroke(); k.fillStyle = '#ffc1c8'; k.beginPath(); k.ellipse(-.32, -.36, .26, .17, -.6, 0, 7); k.fill(); }); if (!f && s.ph === 'pull' && !G.won && !still && s.n < 3) { const q = Math.sin(performance.now() / 260) * .1; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(LX - .26, MID - .35 + q); c.lineTo(LX + .26, MID - .35 + q); c.lineTo(LX, MID + .05 + q); c.fill(); }
    // the pile, and the pulls that are left
    const want = wants(p, f && f.kind === 'lunch' ? f.meal : s.ph === 'full' || s.ph === 'over' && s.i ? Math.max(0, s.ph === 'full' ? s.i - 1 : s.i) : s.i), y = H - BAR / 2, bw = W - 4.1, full = pile >= want; c.fillStyle = 'rgba(20,20,50,.78)'; c.beginPath(); c.roundRect(.1, H - BAR + .06, W - .2, BAR - .14, .4); c.fill(); melon(c, .75, y, .85 + bumpy() * .2); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.roundRect(1.3, y - .33, bw, .66, .33); c.fill(); c.fillStyle = full ? '#5fd37a' : '#ff6b7c'; c.save(); c.beginPath(); c.roundRect(1.3, y - .33, bw, .66, .33); c.clip(); c.fillRect(1.3, y - .4, bw * Math.min(1, pile / want), .8); c.restore(); caption(c, `${pile} of ${want}`, 1.3 + bw / 2, y, .5, '#fff', INK);
    const n = f && f.kind === 'pull' ? s.t : s.ph === 'dessert' || s.ph === 'full' ? 0 : s.t, many_ = Math.max(PULLS, n); for (let i = 0; i < many_; i++) { const x = W - .5 - (many_ - 1 - i) * (2 / (many_ - 1)); dot(c, i < n ? '#ffd23f' : 'rgba(255,255,255,.2)', x, y, Math.min(.17, .8 / many_)); }
    if (part && part.k === 'sum') { const u = clampd(f.t / .25, 0, 1); if (!still) for (const m of f.fly) { const v = clampd((f.t - .2 - m[0]) / .45, 0, 1); if (v > 0 && v < 1) { const [x0, y0] = at(g, m[1]); melon(c, x0 + (.8 - x0) * v + Math.sin(v * Math.PI) * m[2], y0 + (y - y0) * v * v, .55, v * 6); } } const big = s.jack ? 1.5 : 1.2; if (s.jack) { if (!still) for (let i = 0; i < 26; i++) { const v = (f.t * .8 + i * .137) % 1; c.fillStyle = ['#ffd23f', '#ff8fbd', '#7fd0f0', '#8ff0a4'][i % 4]; c.save(); c.translate(i * 2.37 % W, v * H * 1.05 - .3); c.rotate(f.t * 5 + i); c.fillRect(-.12, -.06, .24, .12); c.restore(); } caption(c, 'JACKPOTAMUS!', CX, MID - 1.25, +ZOG.fitted('JACKPOTAMUS!', BW - .4, 1.15) * (.6 + .4 * u), '#ffd23f', INK); } caption(c, `+${Math.round(s.got * clampd(f.t / .35, 0, 1))}`, CX, MID + (s.jack ? .35 : 0), big * (.6 + .4 * u) * 1.3, '#fff', INK); }
    if (f && f.kind === 'lunch' && f.t > 1.8) caption(c, f.ok ? 'Yum!' : 'Grrrr!', CX, MID, 1.5 * clampd((f.t - 1.8) / .15, .4, 1), f.ok ? '#8ff0a4' : '#ff9a8a', INK);
    if (list && !f) shelf(c, s);
  });
  const bumpy = () => film && film.parts && film.parts[film.i].k === 'sum' && film.t > .4 ? Math.abs(Math.sin(film.t * 16)) : 0;
  /* ---------- What's in the machine ---------- */
  const tray = s => { const L = kinds(s.bag), pw = W - .6, ph = H - BAR - .5; let n = 4; while (n < 9 && Math.ceil(L.length / n) * ((pw - .4) / n) > ph - 1.25) n++; const z = Math.min((pw - .4) / n, (ph - 1.2) / Math.ceil(L.length / n), 2.1); return { L, n, z, x: W / 2 - z * n / 2, y: 1.45, pw, ph }; };
  function shelf(c, s) { const T = tray(s), sweet = s.ph === 'dessert'; c.fillStyle = 'rgba(43,22,58,.95)'; c.beginPath(); c.roundRect(.3, .25, T.pw, T.ph, .5); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = .06; c.stroke(); const t = sweet ? 'Which one may it eat?' : `${many(s.bag.length, 'picture')} in your machine`; caption(c, t, W / 2, .88, +ZOG.fitted(t, T.pw - .8, .56), '#fff', null); T.L.forEach(([k, n], i) => { const x = T.x + (i % T.n + .5) * T.z, y = T.y + (Math.floor(i / T.n) + .5) * T.z; c.fillStyle = k === sel ? '#ffd23f' : 'rgba(255,248,234,.94)'; c.beginPath(); c.roundRect(x - T.z * .45, y - T.z * .45, T.z * .9, T.z * .9, T.z * .16); c.fill(); pic(c, k, x, y - T.z * .03, T.z * .72); if (n > 1) { c.fillStyle = INK; c.beginPath(); c.roundRect(x + T.z * .02, y + T.z * .14, T.z * .43, T.z * .31, T.z * .1); c.fill(); caption(c, '×' + n, x + T.z * .235, y + T.z * .3, T.z * .24, '#fff', null); } }); }
  const about = (k, n) => `${PICS[k][0]}, ${/^(pumpkin|daisy|sunflower)$/.test(k) && n ? PICS[k][1] + n : PICS[k][1]}. ${PICS[k][3]}`;
  /* ---------- Films ---------- */
  function run() { if (raf) return; last = 0; const f = now => { raf = 0; if (!G.alive() || G.view !== me) return; const dt = last ? Math.min(.05, (now - last) / 1000) : .008; last = now; step(dt); paint(); if (film || lever > 0 && pullBy < 0) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
  function step(dt) {
    if (pullBy < 0 && lever > 0) lever = Math.max(0, lever - dt * 3.2); if (!film) return; const f = film; f.t += dt * (f.fast ? 5 : 1); const q = f.parts[f.i];
    if (q.k === 'spin') { while (f.rung < f.stop.length && f.t >= f.stop[f.rung]) { noise('knock', .55, .9 + f.rung * .12); f.rung++; } } if (f.kind === 'lunch') { const n = f.t < .85 ? 0 : Math.min(3, 1 + Math.floor((f.t - .85) / .3)); if (n > f.rung) { f.rung = n; noise('crunch', .8); } if (f.t > 1.8 && !f.done) { f.done = true; noise(f.ok ? 'yay' : 'dull', f.ok ? .7 : 1); } } if (f.kind === 'sweet' && f.t > .45 && !f.rung) { f.rung = 1; noise('gulp', .9); }
    if (f.t < q.long) return; if (q.k === 'step' && q.e[0] === 'eat') q.e[2].forEach(i => f.eaten.add(i)); f.t = 0; f.i++; if (f.i < f.parts.length) return begin(); finish();
  }
  function begin() { const q = film.parts[film.i]; if (q.k === 'spin') noise('swish', .7); else if (q.k === 'step') { const n = film.i, up = Math.min(2, .8 + n * .08), [what] = q.e; if (what === 'base') noise('pip', .5); else if (what === 'line') noise('chime', .6, up * .9); else if (what === 'eat') noise('crunch', .7); else if (what === 'none') noise('dull', .6); else if (what === 'boom') noise('boom', .6); else noise('pip', .8, up); } else if (q.k === 'sum') { noise('coin', .8); if (G.s.jack) noise('yay', .8); } }
  function finish() {
    const f = film, { s } = f; film = null; if (f.kind === 'pull' && s.ph === 'lunch') { if (G.s === s) return feast(); } BUSY.delete(s); if (G.s !== s) return; if (s.ph === 'dessert') { list = true; sel = dull(s); } G.check(); if (!G.won) G.draw();
  }
  function go() { const s = G.s; if (film || G.won || s.ph !== 'pull') return; const from = s.pile; msg = ''; list = false; G.hint = null; pullBy = -1; lever = Math.max(lever, .02); G.commit(s => { BUSY.add(s); pull(p, s); const log = []; count(s.was, s.g, s.w, s.d, log); const stop = range(s.w).map(x => still ? .05 : .5 + x * .2), steps = log.map((e, i) => ({ k: 'step', e, long: still ? .12 : Math.max(.13, (i ? .5 : .42) - Math.max(0, log.length - 5) * .028) })), hits = range(s.g.length).filter(i => s.g[i] >= 0); film = { s, kind: 'pull', w: s.w, from, log, stop, rung: 0, i: 0, t: 0, eaten: new Set(), parts: [{ k: 'spin', long: stop[s.w - 1] + .14 }, ...steps, { k: 'sum', long: s.jack ? 1.7 : .95 }], fly: range(Math.min(22, s.got)).map(i => [i * .012, hits[i * 5 % hits.length], (i % 5 - 2) * .5]) }; begin(); }); lever = 1; run(); }
  /** Lunchtime: the melons go in, and then it's happy or it isn't. */
  function feast() { const from = G.s.pile, meal = G.s.i, w = reels(meal); G.commit(s => { BUSY.add(s); const ok = lunch(p, s); film = { s, kind: 'lunch', w, ok, meal, from, to: ok ? s.pile : 0, rung: 0, i: 0, t: 0, parts: [{ k: 'lunch', long: still ? 2.1 : 2.5 }], fly: range(Math.min(30, from)).map(i => [i * .014, .8 + i * 1.618 % 5, (i * .618 % 1 - .5) * 4]) }; noise('coin', .5); }); run(); }
  const choose = j => { const s = G.s; if (film || s.ph !== 'pick' || G.won) return; G.hint = null; list = false; const k = j < 0 ? '' : s.pick[j]; msg = k ? `${PICS[k][0]}: it's in. Pull!` : ''; noise(k ? 'place' : 'tap', .8); G.commit(s => { take(p, s, j); }); };
  const sweet = k => { const s = G.s; if (film || s.ph !== 'dessert' || G.won) return; G.hint = null; list = false; sel = ''; msg = ''; const w = reels(s.i); if (!k) return G.commit(s => { dessert(p, s, -1); }); G.commit(s => { dessert(p, s, s.bag.findIndex(q => q[0] === k)); film = { s, kind: 'sweet', w, k, rung: 0, i: 0, t: 0, parts: [{ k: 'sweet', long: 1.05 }] }; }); run(); };
  const show = () => { if (film) return; list = !list; sel = ''; msg = ''; noise('tap', .6); G.draw(); };
  /* ---------- The buttons ---------- */
  const B = (html, f, more = '', on = true) => { const b = document.createElement('button'); b.className = 'key ' + more; b.innerHTML = html; b.disabled = !on; b.onclick = f; return b; }; let was = '';
  function buttons(s) {
    const ph = film ? 'film' + (film.kind === 'pull' ? 1 : 0) : s.ph, tip = G.hint ? G.hint.j : -9, key = [ph, s.n, s.i, s.t, s.pick, sel, list, tip, s.bag.length].join(); if (key === was) return; was = key; const have = k => s.bag.filter(q => q[0] === k).length;
    if (ph === 'pick') { main.className = 'jpmain cards'; main.replaceChildren(...s.pick.map((k, j) => { const [name, v, rare, text] = PICS[k], b = B('', () => choose(j), `r${rare}${tip === j ? ' tip' : ''}`), n = have(k), t = document.createElement('span'); t.innerHTML = `<b>${name}</b><i>${v}</i><small>${text}</small>`; b.append(icon(k, 38), t); if (n) b.append(Object.assign(document.createElement('em'), { textContent: '×' + n })); b.setAttribute('aria-label', `${name}, pays ${v}. ${text}${n ? ` You have ${n}.` : ''}`); return b; })); }
    else if (ph === 'dessert') { main.className = 'jpmain'; main.replaceChildren(sel ? B(`Give it the ${LOWS(sel)}`, () => sweet(sel), 'main') : B('Tap a picture', null, '', false)); }
    else { main.className = 'jpmain'; const fast = ph.startsWith('film'); main.replaceChildren(fast ? B('Skip ahead', () => { if (film) film.fast = true; }, 'quiet') : B(`Pull<small>${s.t > 1 ? `${s.t} pulls` : 'Last pull'} till lunch</small>`, go, 'main', s.ph === 'pull')); }
    const bag = B(list && s.ph !== 'dessert' ? 'Close' : `My pictures (${s.bag.length})`, show, '', !film && s.ph !== 'dessert'); low.replaceChildren(...ph === 'dessert' ? [B('No dessert today', () => sweet(''), tip === -1 ? 'tip' : '')] : ph === 'pick' ? [bag, B('None of these', () => choose(-1), tip === -1 ? 'tip' : '')] : [bag]);
  }
  const near = (x, y) => { const s = G.s; if (list) { const T = tray(s), i = Math.floor((x - T.x) / T.z), j = Math.floor((y - T.y) / T.z), q = T.L[j * T.n + i]; return i >= 0 && i < T.n && j >= 0 && q ? q[0] : ''; } const g = grid(reels(s.i)), a = Math.floor((x - g.x0) / g.cw), b = Math.floor((y - g.y0) / g.ch); if (a < 0 || b < 0 || a >= g.w || b >= ROWS || !s.g.length || a >= s.w) return ''; const j = s.g[b * s.w + a]; return j < 0 ? '' : s.was[j]; };
  const me = {
    w: W, h: H, busy: () => !!film, say: () => msg, draw() { buttons(G.s); paint(); },
    drag(x, y, x0, y0, first) { if (x0 < W - 1.6 || Math.abs(y0 - MID) > 2 || film || G.s.ph !== 'pull' || G.won) return false; if (first) pullBy = y0; lever = clampd((y - pullBy) / 1.9, 0, 1); if (lever > .85) { pullBy = -1; go(); return true; } paint(); return true; }, drop() { if (pullBy >= 0) { pullBy = -1; run(); } },
    tap(x, y) {
      const s = G.s; if (film) { film.fast = true; return; } if (G.won) return; if (list) { const k = near(x, y); if (k) { sel = k; msg = about(k); noise('tap', .5); G.draw(); } else if (s.ph !== 'dessert' && (y < .25 || y > H - BAR)) show(); return; }
      if (s.ph === 'pull' && (x > W - 1.5 || y < Y0 || !s.g.length)) return go(); const q = near(x, y); if (q) { msg = about(q[0], q[1]); noise('tap', .5); G.draw(); }
    },
    key(k) {
      const s = G.s, L = list ? kinds(s.bag).map(q => q[0]) : []; if (film) { if (/^(Enter| )$/.test(k)) { film.fast = true; return true; } return false; } if (G.won) return false; if (/^[1-3]$/.test(k) && s.ph === 'pick') { choose(+k - 1); return true; } if (/^[0nN]$/.test(k) && /pick|dessert/.test(s.ph)) { if (s.ph === 'pick') choose(-1); else sweet(''); return true; } if (/^[mM]$/.test(k) && s.ph !== 'dessert') { show(); return true; }
      if (list && /^Arrow/.test(k)) { const n = tray(s).n, i = L.indexOf(sel), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[k], j = i < 0 ? 0 : i + d; if (L[j]) { sel = L[j]; msg = about(sel); G.draw(); } return true; } if (/^(Enter| )$/.test(k)) { if (s.ph === 'dessert') { if (sel) sweet(sel); return true; } if (list) { show(); return true; } if (s.ph === 'pull') { go(); return true; } if (s.ph === 'pick' && G.hint && G.hint.j >= 0) { choose(G.hint.j); return true; } } if (k === 'ArrowDown' && s.ph === 'pull') { go(); return true; } return false;
    }
  };
  if (G.s.ph === 'lunch') setTimeout(() => { if (G.alive() && G.view === me && !film && G.s.ph === 'lunch') feast(); }, 300); if (G.s.ph === 'dessert') { list = true; sel = dull(G.s); } if (/over|full/.test(G.s.ph)) setTimeout(() => { if (G.alive() && G.view === me && !film) G.check(); }, 60);
  return me;
}

/* ---------- The game ---------- */
/* What the hippo wants for each meal. Endless goes on from the last one, 1.55 times as much every time. */
const FOOD = { easy: [40, 85, 165, 215, 260], medium: [50, 100, 200, 280, 370, 560, 700], hard: [50, 115, 235, 345, 460, 700, 920, 1150, 1400], expert: [50, 120, 260, 400, 560, 900, 1250, 1700, 2300, 3000, 3900, 5000], endless: [40, 65] };
const make = (r, lv) => ({ seed: 1 + Math.floor(r() * 2e9), food: FOOD[lv], meals: lv === 'endless' ? 0 : FOOD[lv].length });
const won = (p, s) => s.ph === 'full' && !BUSY.has(s), lost = (p, s) => s.ph === 'over' && !BUSY.has(s) ? `The hippo wanted ${wants(p, s.i)} melons, and there were ${s.pile}.${p.meals ? '' : ` It had ${many(s.i, 'meal')} before that.`}` : '';
/** What a hint thinks of each choice: how many melons a pull brings on average until the end of the next meal. */
function weigh(p, s, L) { const w = reels(s.i), pulls = s.t + PULLS, seed = s.r % 99991; return L.map(bag => worth(s, bag, w, pulls, 36, seed)); }
function hint(p, s) {
  if (s.ph === 'pull') return { text: s.n ? 'Pull the lever, and see what comes up.' : 'Pull the lever. After that you pick a picture, and then a hint can really help.' }; if (/lunch|over|full/.test(s.ph)) return { text: 'It\'s eating.' };
  if (s.ph === 'dessert') { const K = kinds(s.bag).map(q => q[0]), V = weigh(p, s, [s.bag, ...K.map(k => { const i = s.bag.findIndex(q => q[0] === k); return s.bag.filter((q, j) => j !== i); })]), m = V.indexOf(Math.max(...V)), k = m ? K[m - 1] : ''; return k ? { j: 0, text: `Give it the ${LOWS(k)}. Without it, the good ones show up more often.`, label: 'Give it', act: s => { dessert(p, s, s.bag.findIndex(q => q[0] === k)); } } : { j: -1, text: 'Keep them all. Everything in there helps.', label: 'No dessert', act: s => { dessert(p, s, -1); } }; }
  const V = weigh(p, s, [s.bag, ...s.pick.map(k => [...s.bag, [k, 0]])]), m = V.indexOf(Math.max(...V)), f = v => v < 10 ? v.toFixed(1).replace('.0', '') : Math.round(v); if (!m) return { j: -1, text: 'None of these. They\'d only get in the way of the good ones you have.', label: 'None', act: s => { take(p, s, -1); } };
  const k = s.pick[m - 1]; return { j: m - 1, text: `Take the ${LOWS(k)}. With it, a pull brings about ${f(V[m])} melons, and without it about ${f(V[0])}.`, label: 'Take it', act: s => { take(p, s, m - 1); } };
}
const stars = (p, s) => { const w = p.food[p.meals - 1]; return s.pile >= w * 1.2 ? 3 : s.pile >= w * .4 ? 2 : 1; };
const lvl = (name, n, more) => ({ name, info: `${n} meals${more}`, noTime: true, noUndo: true });
ZOG.add({
  id: 'jackpotamus', name: 'Jackpotamus', kind: 'Build your own slot machine', unit: 'machine', room: true, noTime: true, noUndo: true, split: true,
  goal: 'A hippo with a slot machine in its mouth. Pull the lever, pick a new picture after every pull, and make enough melons before lunch.',
  theme: { bg: '#2b1b45', rise: '#432c66', line: '#6d5098', text: '#fbf5ff', dim: '#cdbbe6', hot: '#ffd23f', ink: '#3b2140' }, art: '',
  keys: 'Space or Enter pulls the lever, 1 to 3 pick a picture, and 0 picks none. M shows what\'s in your machine. For dessert, the arrow keys pick a picture and Enter gives it to the hippo.',
  rules: [
    '<b>Pull the lever.</b> Every picture that shows pays melons, and the machine adds it all up for you.',
    'After every pull, <b>pick one of three new pictures</b>. It goes into your machine for good. Some pay a lot, and some help others: flowers count double when there\'s a bee around.',
    '<b>Three of the same in a row</b> pay triple. Across, down or diagonal. Four pay four times as much.',
    'After five pulls it\'s <b>lunch</b>. If there are enough melons on the pile, the hippo eats, and what\'s left stays on the pile. The next meal is always bigger.',
    'For <b>dessert</b> it eats one of your pictures. Give it something you don\'t need, like a pebble. Then the good ones show up more often.',
    'A well-fed hippo grows, and gets a <b>fourth and a fifth reel</b>.',
    'Tap any picture to read what it does. The reels are fair: every picture in your machine has the same chance to show up.'
  ],
  levels: { easy: lvl('Easy', 5, ', and it isn\'t very hungry'), medium: lvl('Medium', 7, ', and good picks matter'), hard: lvl('Hard', 9, '. Find pictures that work together'), expert: lvl('Expert', 12, '. It could eat a truck full of melons'), endless: { name: 'Endless', info: 'How many meals can you make?', noTime: true, noUndo: true, endless: true } },
  make, start, won, lost, view, hint, stars, rev: 1, rate: (p, s) => p.meals ? [stars(p, s), `Have ${Math.ceil(p.food[p.meals - 1] * 1.2)} melons left over for all three stars.`] : 0,
  miles: (p, s) => !p.meals && [s.i || 0, [3, 5, 7, 9, 11, 13, 16], n => `after ${many(n, 'meal')}`], points: (p, s) => p.meals ? 0 : s.i, tell: n => many(n, 'meal'),
  extra: (p, s) => `The best pull brought ${many(s.top, 'melon')}, and ${s.pile ? `${many(s.pile, 'melon')} ${s.pile > 1 ? 'are' : 'is'} left over` : 'there\'s nothing left over'}.`,
  status(p, s, G) {
    const t = G && G.view && G.view.say && G.view.say(), busy = G && G.view && G.view.busy && G.view.busy(); if (busy) return ' '; if (t) return t; const w = p.food ? wants(p, s.i) : 0, meal = p.meals ? `Meal ${s.i + 1} of ${p.meals}` : `Meal ${s.i + 1}`;
    if (s.ph === 'full') return 'It\'s full, and very happy.'; if (s.ph === 'over') return 'It\'s still hungry.'; if (s.ph === 'dessert') return `${s.w < reels(s.i) ? `It grew, and has ${reels(s.i) > 4 ? 'five' : 'four'} reels now! ` : 'Yum! '}For dessert it eats one picture for good.`;
    if (s.ph === 'pick') { const g = s.gone && s.gone.length && s.gone.some(k => k !== 'pebble') ? `The ${LOWS(s.gone.find(k => k !== 'pebble'))} is gone now. ` : '', f = s.fresh && s.fresh.length ? `Look, a ${LOWS(s.fresh[0])}! ` : ''; return `${f}${g}${s.n < 3 ? `${many(s.got, 'melon')}! Now pick a picture for your machine.` : 'Pick one for your machine.'}`; }
    return !s.n ? `Pull the lever! The hippo wants ${w} melons for lunch.` : `${meal}: it wants ${w}. ${s.pile >= w ? 'You have enough, and the rest is extra.' : `${many(w - s.pile, 'melon')} to go.`}`;
  },
  page(R, box) { box.className = 'jpbook'; box.innerHTML = '<details><summary>All the pictures</summary><div></div></details>'; const d = box.querySelector('details'), L = box.querySelector('div'); d.ontoggle = () => { if (L.firstChild) return; for (const k of KINDS) { const q = document.createElement('p'), t = document.createElement('span'); t.innerHTML = `<b>${PICS[k][0]}</b> <i>${PICS[k][1]}</i> ${PICS[k][3]}`; q.append(icon(k, 36), t); L.append(q); } }; }
});
const G0 = ZOG.get('jackpotamus'); G0.parts = { PICS, KINDS, FOOD, count, pull, take, lunch, dessert, start, wants, reels, worth, weigh, hint, make, kinds };
/* The picture in the menu. */
const drawnIn = (k, x, y, z) => `<g transform="translate(${x} ${y}) scale(${z})" stroke-linecap="round" stroke-linejoin="round">${ART[k].map(([fill, d, line, w]) => `<path d="${d}" fill="${fill || 'none'}"${line ? ` stroke="${line}" stroke-width="${w}"` : ''}/>`).join('')}</g>`;
G0.art = `<rect width="120" height="90" fill="#4fbccb"/><path d="M0 26q12-9 24 0t24 0 24 0 24 0 24 0v64H0z" fill="#4fb06a"/><path d="M0 34h120v56H0z" fill="#3ba0b8"/><g stroke="${INK}" stroke-width="2" stroke-linejoin="round"><circle cx="32" cy="9" r="6" fill="${SKIN}"/><circle cx="82" cy="9" r="6" fill="${SKIN}"/><path d="M22 34C22-2 92-2 92 34z" fill="${SKIN}"/><rect x="11" y="30" width="92" height="66" rx="13" fill="${SKIN}"/><rect x="16" y="32" width="82" height="60" rx="6" fill="#7d2548"/><ellipse cx="42" cy="17" rx="6" ry="7" fill="#fff"/><ellipse cx="72" cy="17" rx="6" ry="7" fill="#fff"/></g><circle cx="43" cy="19" r="3.2" fill="${INK}"/><circle cx="71" cy="19" r="3.2" fill="${INK}"/><circle cx="42" cy="17.6" r="1.1" fill="#fff"/><circle cx="70" cy="17.6" r="1.1" fill="#fff"/>${[0, 1, 2].map(i => `<rect x="${20.5 + i * 25}" y="40" width="23" height="44" rx="4" fill="#fff8ea" stroke="${INK}" stroke-width="1.6"/>`).join('')}${['cherry', 'seven', 'bee'].map((k, i) => drawnIn(k, 32 + i * 25, 64, 21)).join('')}<path d="M8 32q0-10 13-10h72q13 0 13 10v5q0 8-9 8H17q-9 0-9-8z" fill="${LIGHT}" stroke="${INK}" stroke-width="2"/><ellipse cx="42" cy="31" rx="3.5" ry="2.2" fill="${INK}"/><ellipse cx="72" cy="31" rx="3.5" ry="2.2" fill="${INK}"/><ellipse cx="25" cy="37" rx="5" ry="2.5" fill="#f3b3cc"/><ellipse cx="89" cy="37" rx="5" ry="2.5" fill="#f3b3cc"/><path d="M111 40v30" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M111 41v28" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/><circle cx="111" cy="40" r="6" fill="#ff4f62" stroke="${INK}" stroke-width="2"/>`;
})();
