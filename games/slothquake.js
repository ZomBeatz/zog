/* Slothquake: the temple is falling down, and for once in its life a sloth has to hurry. Turn at the corners, change lanes, jump and slide. */
{
const { rng, int, pick, range } = ZOG, near = (v, a, b) => Math.max(a, Math.min(b, v)), SEC = 60;
/* The path is made of straight stretches with a corner after each one. Everyone's place is measured from the start of a stretch: a = how far along it, u = how far to the right of its middle, y = how high up. */
const LANE = 1.15, HALF = 1.9, HOP = 38, TOP = 1.3, G_ = 8 * TOP / HOP / HOP, UP = G_ * HOP / 2, SLIDE = 36, HAT = 30;
/* v = steps a second at the start and at the end, every = seconds between two things in the way, long = seconds in a stretch, calm = seconds until the ground behind falls back again, mix = which rows turn up from the start, and later */
const LV = {
  easy: { name: 'Easy', info: '300 meters at a jog', len: 300, v: [7.5, 9], every: [1.7, 1.35], long: [4, 5.5], calm: 5, mix: ['side', 'log', 'beam'], late: ['two', 'hole'] },
  medium: { name: 'Medium', info: '500 meters, and holes in the path', len: 500, v: [8.5, 10.8], every: [1.45, 1.1], long: [3.4, 5], calm: 6, mix: ['side', 'two', 'log', 'beam', 'hole'], late: ['gap', 'maze'] },
  hard: { name: 'Hard', info: '750 meters, and rolling boulders', len: 750, v: [10, 13], every: [1.2, .95], long: [3, 4.6], calm: 7, mix: ['two', 'log', 'beam', 'hole', 'gap', 'maze'], late: ['ball', 'balls'] },
  expert: { name: 'Expert', info: '1000 meters, and hardly a free lane', len: 1000, v: [11.5, 15], every: [1.05, .82], long: [2.6, 4.2], calm: 8.5, mix: ['two', 'log', 'gap', 'beam', 'maze', 'ball', 'balls'], late: ['full', 'maze'] },
  master: { name: 'Master', info: '1300 meters at a gallop', len: 1300, v: [13, 17.5], every: [.95, .74], long: [2.2, 3.8], calm: 10, mix: ['two', 'gap', 'maze', 'balls', 'full'], late: ['full', 'maze', 'full'] },
  endless: { name: 'Endless', info: 'How far can you get?', endless: true, v: [8, 18.5], every: [1.5, .76], long: [2.4, 4.8], calm: 7, mix: ['side', 'two', 'log', 'beam', 'hole'], late: ['gap', 'maze', 'ball', 'balls', 'full'] },
  s1: { name: 'Medium', info: '6 swipes to spare', head: 'Only so many swipes, and one bump ends it', len: 330, spare: 6, v: [7.5, 8.5], every: [1.6, 1.4], long: [4, 6], mix: ['side', 'two', 'log', 'hole', 'maze'], late: ['beam', 'maze'] },
  s2: { name: 'Hard', info: '3 swipes to spare', len: 430, spare: 3, v: [8, 9.5], every: [1.45, 1.2], long: [4, 6], mix: ['two', 'hole', 'maze', 'ball', 'gap'], late: ['maze', 'balls'] },
  s3: { name: 'Expert', info: '1 swipe to spare', len: 520, spare: 1, v: [8.5, 10], every: [1.35, 1.1], long: [4, 6], mix: ['two', 'hole', 'maze', 'balls', 'full'], late: ['maze', 'full', 'ball'] }
};
/* A row has something, or nothing, in each of its three lanes: L log (jump), B beam (slide), T totem (go around), H hole (jump), O boulder rolling this way (go around) */
const ROWS = {
  side: r => put(r, 'T', 1), two: r => put(r, 'T', 2), log: () => 'LLL', beam: () => 'BBB', gap: () => 'HHH', hole: r => put(r, 'H', int(r, 2) + 1), ball: r => put(r, 'O', 1), balls: r => put(r, 'O', 2),
  maze: r => { const L = pick(r, ['TL.', 'TB.', 'HT.', 'LB.', 'TLT', 'TBT', 'HL.', 'BT.']).split(''); return mixed(r, L); }, full: r => mixed(r, pick(r, ['TLB', 'TTL', 'TTB', 'HHT', 'LLB', 'BBL', 'THB', 'LTL', 'BTB', 'HTH']).split(''))
};
const mixed = (r, L) => { for (let i = 2; i > 0; i--) { const j = int(r, i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L.join(''); }, put = (r, k, n) => mixed(r, ['.', '.', '.'].map((_, i) => i < n ? k : '.'));
const make = (r, level, breathe, num) => { const L = LV[level], p = { seed: int(r, 1e9), endless: !!L.endless, len: L.len || 0, v: L.v, every: L.every, long: L.long, calm: L.calm || 0, mix: L.mix, late: L.late, most: 0, bare: L.spare !== undefined }; if (L.spare !== undefined) p.most = fewest(p) + L.spare; return p; };
const pace = (p, x) => p.endless ? p.v[1] - (p.v[1] - p.v[0]) * Math.exp(-x / 1300) : p.v[0] + (p.v[1] - p.v[0]) * Math.min(1, x / p.len);
/** The path so far: stretch number i, made when it's needed. D = the way it goes (0 to 3, clockwise), X Z = where it starts. */
const paths = new WeakMap();
function road(p, i) {
  let L = paths.get(p); if (!L) paths.set(p, L = []);
  while (L.length <= i) {
    const n = L.length, was = L[n - 1], r = rng(p.seed + n * 7919 + 1), x0 = was ? was.x0 + was.len : 0, v = pace(p, x0), q = p.endless ? 1 - Math.exp(-x0 / 1100) : Math.min(1, x0 / p.len), every = p.every[0] + (p.every[1] - p.every[0]) * q, secs = p.long[0] + r() * (p.long[1] - p.long[0]);
    const o = { n, x0, rows: [], fl: [], turn: 0, D: was ? (was.D + was.turn + 4) % 4 : 0, X: 0, Z: 0, last: false }; if (was) { const [dx, dz] = WAY[was.D]; o.X = was.X + dx * was.len; o.Z = was.Z + dz * was.len; }
    let a = v * (n ? .95 : 2.3), before = ''; const end = v * secs, left = p.endless ? 1e9 : p.len - x0; let lane = 1;
    while (a < end && a < left - v * 1.1) {
      const kinds = r() < q * .75 ? p.late : p.mix; let k = pick(r, kinds); if (k === before && r() < .7) k = pick(r, kinds); before = k; const c = ROWS[k](r), row = { a, c, g: /H/.test(c) ? near(v * .24, 1.8, 3.6) : 0 }; o.rows.push(row);
      const ok = [0, 1, 2].filter(l => !/[TO]/.test(c[l])), to = ok.sort((b, d) => Math.abs(b - lane) - Math.abs(d - lane) || (c[b] === '.' ? -1 : 1))[0]; // flowers show a way through
      if (!p.bare && r() < .62) { const hop = 'LH'.includes(c[to]), mid = a + row.g / 2, w = v * HOP / SEC / 2; for (let j = -3; j <= 3; j++) { const z = mid + j * Math.max(1.25, v * .1), e = hop ? Math.max(0, 1 - ((z - mid) / w) ** 2) * TOP : 0; if (c[to] === 'B' || z > 3) o.fl.push({ a: z, l: to, y: e }); } } lane = to;
      a += v * every * (.85 + r() * .4) + row.g * .6;
    }
    if (left <= a + v * 1.4) { o.last = true; o.len = left; } else { const two = L[n - 2]; o.len = Math.max(a - v * every * .5 + v * .55, (o.rows.length ? o.rows[o.rows.length - 1].a + o.rows[o.rows.length - 1].g : 0) + v * .8, 13); o.turn = was && two && was.turn === two.turn ? -was.turn : r() < .5 ? -1 : 1; }
    o.fl = o.fl.filter(f => f.a < o.len - 2.5).sort((b, d) => b.a - d.a); o.fl.forEach((f, j) => { if (j && f.a - o.fl[j - 1].a < .7) f.a = -9; }); o.fl = o.fl.filter(f => f.a > 0); L.push(o);
  }
  return L[i];
}
const WAY = [[0, 1], [1, 0], [0, -1], [-1, 0]], COST = { '.': 0, L: 1, B: 1, H: 1 };
/** The fewest swipes that get you to the end. */
function fewest(p) { let best = [1, 0, 1]; best = best.map((v, l) => l === 1 ? 0 : 1); for (let i = 0; ; i++) { const o = road(p, i); for (const q of o.rows) best = [0, 1, 2].map(l => COST[q.c[l]] === undefined ? 1e6 : COST[q.c[l]] + Math.min(...[0, 1, 2].map(b => best[b] + Math.abs(b - l)))); if (o.last) return Math.min(...best); const m = Math.min(...best) + 1; best = [m + 1, m, m + 1]; } }
/* x = how far in all, i = which stretch, a u y = where on it, l = the lane to go to, vy, sl = ticks left of a slide, tn = a turn that's waiting for the corner, dive = coming down fast, buf = a jump that's waiting for the ground,
   k = the next row, f = the next flower, hr = the last row bumped into, by = ticks the shaking stays close, trip = ticks of stumbling, fl = flowers, hat, n = swipes, D = the way it's running, counted up and down */
const start = () => ({ t: 0, x: 0, i: 0, a: 0, u: 0, y: 0, l: 1, vy: 0, sl: 0, tn: 0, dive: 0, buf: 0, k: 0, f: 0, hr: -1, by: 0, trip: 0, fl: 0, hat: 0, n: 0, D: 0, yaw: 0, took: [], fx: [], over: 0, why: '', done: 0 });
const lane = s => near(Math.round(s.u / LANE) + 1, 0, 2), early = (p, s) => pace(p, s.x) * .5, left = (p, s) => p.most ? p.most - s.n : 99;
function bend(p, s) { const o = road(p, s.i), t = s.tn, over = s.a - o.len; s.a = t * s.u; s.u = -t * over; s.l = 1; s.i++; s.k = s.f = 0; s.tn = 0; s.D += t; s.took = []; }
/** Leaning the phone picks the lane. It takes a bit more to get into one than to stay there, so a hand that isn't quite still doesn't matter. */
const LEAN = 7.5, STAY = 4.5; function steer(s, d) { if (!s.over && !s.done) s.l = d < (s.l === 0 ? -STAY : -LEAN) ? 0 : d > (s.l === 2 ? STAY : LEAN) ? 2 : 1; }
/** A swipe: l, r, u or d. Says if it did anything. lean = the phone's tilt does the lanes, so a swipe to the side can only be for a corner, and there's more time for it. */
function act(p, s, k, lean) {
  if (s.over || s.done) return false; const o = road(p, s.i); if (left(p, s) < 1) { if (!s.fx.some(f => f.k === 'none')) s.fx.push({ k: 'none', a: 0 }); return false; }
  if (k === 'l' || k === 'r') {
    const t = k === 'l' ? -1 : 1; if (!o.last && o.len - s.a < early(p, s) * (lean ? 1.9 : 1)) { if (s.tn) return false; if (o.turn === t) { s.tn = t; s.n++; if (s.a >= o.len) bend(p, s); return true; } }
    if (lean || s.l + t < 0 || s.l + t > 2) return false; s.l += t; s.n++; return true;
  }
  if (k === 'u') { if (s.y > 0) { if (s.vy < 0 && s.y < .75 && !s.buf) { s.buf = 1; return true; } return false; } s.vy = UP; s.y = .001; s.sl = 0; s.n++; return true; }
  if (s.y > 0) { if (s.dive) return false; s.dive = 1; s.vy = Math.min(s.vy, -UP * .9); s.n++; return true; } if (s.sl > SLIDE - 8) return false; s.sl = SLIDE; s.n++; return true;
}
function fall(s, why) { s.over = 1; s.why = why; s.vy = 0; }
function bump(p, s, id, what) {
  s.hr = id; s.fx.push({ k: 'crash', a: 0, what }); s.met = [s.met ? s.met[1] : '', what]; if (s.hat) { s.hat = 0; s.fx.push({ k: 'hat', a: 0 }); return; } if (p.most || s.by > 0) return fall(s, p.most ? what : 'caught'); s.by = Math.round(p.calm * SEC); s.trip = 34;
}
/** Where a boulder is: it starts far off and gets to its row just when you do. */
const roll = (q, a) => q.a + Math.max(0, q.a - a) * .55;
function tick(p, s) {
  s.t++; if (s.fx.length) s.fx = s.fx.filter(f => ++f.a < 50); s.yaw += near((s.D - s.yaw) * .17, -.09, .09); if (Math.abs(s.D - s.yaw) < .004) s.yaw = s.D;
  if (s.done) { s.done++; return; } if (s.over) { s.over++; if (s.why === 'fall' || s.why === 'corner') { s.vy -= G_ * 1.3; s.y += s.vy; if (s.over < 26) { s.a += pace(p, s.x) / SEC * .55; } } return; }
  const v = pace(p, s.x) / SEC * (1 - .28 * Math.min(1, s.trip / 16)); s.x += v; s.a += v; if (s.trip > 0) s.trip--; if (s.by > 0) s.by--; const to = (s.l - 1) * LANE; s.u = Math.abs(to - s.u) < .01 ? to : s.u + near((to - s.u) * .3, -LANE / 6.5, LANE / 6.5);
  if (s.y > 0) { s.vy -= G_ * (s.dive ? 1.8 : 1); s.y += s.vy; if (s.y <= 0) { s.y = 0; s.vy = 0; if (s.dive) { s.dive = 0; s.sl = SLIDE; } if (s.buf) { s.buf = 0; act(p, s, 'u'); } } } else if (s.sl > 0) s.sl--;
  let o = road(p, s.i); if (o.last) { if (s.a >= o.len) { s.done = 1; s.x = p.len; return; } } else if (s.a >= o.len) { if (s.tn) { bend(p, s); o = road(p, s.i); } else if (s.a > o.len + HALF + .15) return fall(s, 'corner'); }
  for (;;) { const q = o.rows[s.k]; if (!q || s.a < q.a + q.g + .6) break; s.k++; }
  const q = o.rows[s.k]; if (q) { const c = q.c[lane(s)], id = s.i * 100 + s.k; if (c === 'H') { if (s.a > q.a + .3 && s.a < q.a + q.g - .3 && s.y <= 0) return fall(s, 'fall'); } else if (c !== '.' && s.hr !== id && Math.abs(s.a - q.a) < .4 && (c === 'L' ? s.y < .42 : c === 'B' ? !s.sl || s.y > 0 : true)) bump(p, s, id, c); }
  while (s.f < o.fl.length && o.fl[s.f].a < s.a + .3) { const f = o.fl[s.f]; if (Math.abs((f.l - 1) * LANE - s.u) < .72 && Math.abs(f.y - s.y) < 1) { s.took.push(s.f); if (s.took.length > 12) s.took.shift(); s.fl++; if (s.fl % HAT === 0 && !s.hat) { s.hat = 1; s.fx.push({ k: 'word', a: 0, t: 'Leaf hat!' }); } } s.f++; }
}
const won = (p, s) => !p.endless && s.done > 150, END = { corner: 'Missed the corner', fall: 'Down the hole', caught: 'Two bumps in a row, and the ground caught up', L: 'Tripped on a log', B: 'Bonked on a beam', T: 'Ran into a totem', O: 'Flattened by a boulder' }, THING = { L: 'a log', B: 'a beam', T: 'a totem', O: 'a boulder' }, lost = (p, s) => s.over > 62 && `${why(s)} after ${Math.floor(s.x)} meters.`;
/** What went wrong, in words. s.met = the last two things it bumped into. */
function why(s) { return s.why === 'caught' && s.met && s.met[1] ? `Two bumps in a row, into ${THING[s.met[0]]} and ${THING[s.met[1]]}, and the ground caught up` : END[s.why] || 'Caught'; }

/* ---------- Stand-in players ---------- */
/* see = seconds ahead they act, slip = how often a move goes wrong */
const USUAL = { see: .34, slip: .035 }, GOOD = { see: .3, slip: .014 }, ACE = { see: .26, slip: .003 };
function pilot(who, r) {
  let last = -1, plan = [], wait = 0;
  return (p, s) => {
    if (wait > 0) { wait--; return; } const o = road(p, s.i), v = pace(p, s.x), q = o.rows[s.k];
    if (q && s.a < q.a) { const id = s.i * 100 + s.k, t = (q.a - s.a) / v; if (id !== last && t < 1.1) { last = id; let best = 9, to = s.l; for (let l = 0; l < 3; l++) { const c = COST[q.c[l]]; if (c === undefined) continue; const n = c + Math.abs(l - s.l) + (p.most ? 0 : r() * .3); if (n < best) { best = n; to = l; } } plan = []; for (let i = 0; i < Math.abs(to - s.l); i++) plan.push(to > s.l ? 'r' : 'l'); if (q.c[to] !== '.') plan.push(q.c[to] === 'B' ? 'd' : 'u'); if (r() < who.slip * (1 + plan.length * .5) * Math.max(1, v / 10)) plan = r() < .5 ? [] : plan.slice(1); }
      if (plan.length && (plan[0] === 'l' || plan[0] === 'r' ? t < 1 && o.len - s.a > early(p, s) : t < who.see * (plan[0] === 'u' ? .75 : .9))) { act(p, s, plan.shift()); wait = 7; } return; }
    if (!o.last && !s.tn && (o.len - s.a) / v < who.see) { if (last !== s.i * 100 + 99) { last = s.i * 100 + 99; plan = r() < who.slip * .4 ? [] : ['t']; } if (plan[0] === 't') { plan = []; act(p, s, o.turn < 0 ? 'l' : 'r'); } }
  };
}
function practice(p, who, seed, most = 1e9) { const s = start(), h = pilot(who, rng(seed)); while (!s.over && !s.done && s.x < most) { h(p, s); tick(p, s); } return s; }
/* ---------- Looks ---------- */
const { sketch, layer, caption, oval, live, sprite, dot, girth } = ZOG, INK = '#2c2433', many = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
const fill = (c, col, d) => { c.fillStyle = col; c.fill(new Path2D(d)); }, box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, q) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * q)).join()})`; };
/* sky, haze far away, the jungle below, stone, darker stone, the side of a stone, sun */
const DAYS = [
  { sky: '#6cc3ee', haze: '#fbeec6', leaf: '#4fa35f', deep: '#1f6a55', stone: '#dcc593', alt: '#cdb37d', side: '#9a7f55', sun: '#fffbe0', hill: '#9fcfb4' }, { sky: '#3f9fdc', haze: '#d9f1ea', leaf: '#3a9a6c', deep: '#155a55', stone: '#cfc8ae', alt: '#bdb498', side: '#8a8169', sun: '#ffffff', hill: '#8fc7c4' },
  { sky: '#d9583f', haze: '#ffd28a', leaf: '#77893d', deep: '#3f4a2c', stone: '#d8a878', alt: '#c69463', side: '#8f6344', sun: '#fff0b8', hill: '#e09a5f' }, { sky: '#4b3a8c', haze: '#f0a5b5', leaf: '#4f6a8c', deep: '#2b2f5c', stone: '#b9abca', alt: '#a698ba', side: '#74658c', sun: '#ffe3d6', hill: '#a277a6' },
  { sky: '#12183d', haze: '#7a6fb0', leaf: '#3d4a80', deep: '#1a1c44', stone: '#9c97b8', alt: '#8a85a8', side: '#5b567a', sun: '#f4f1ff', hill: '#4c4a86' }];
const STEPS = 10, FAR = 40;
/* The sloth, from behind and from the front. Feet at 0 0, about 1.6 tall. f = which way the legs are going, how = run, air, slide, yay, ouch */
const FUR = '#8f7158', PALE = '#b89a7c', FACE = '#f0dcc0', MASK = '#5a4436';
const limb = (c, d, w, col = FUR) => { line(c, INK, w + .1, d); line(c, col, w, d); }, claws = (c, x, y, a) => { for (const q of [-.32, 0, .32]) { const X = x + Math.sin(a + q) * .19, Y = y - Math.cos(a + q) * .19; line(c, INK, .1, `M${x} ${y}L${X} ${Y}`); line(c, '#fff4dc', .05, `M${x} ${y}L${X} ${Y}`); } };
function sloth(c, how, f, hat) {
  const sway = [.06, 0, -.06, 0][f], up = [0, 1, 0, -1][f], front = how === 'yay' || how === 'ouch'; c.save();
  if (how === 'slide') { limb(c, 'M-.2-.16L-.62-.02M.2-.16L.62-.02', .2, MASK); c.translate(0, .24); c.scale(1.12, .74); }
  else if (how === 'air') { limb(c, 'M-.2-.34Q-.5-.3-.4-.08M.2-.34Q.5-.3.4-.08', .22, MASK); } else { const a = how === 'run' ? Math.max(0, up) * .24 : 0, b = how === 'run' ? Math.max(0, -up) * .24 : 0; limb(c, `M-.2-.36L-.24 ${-.06 - a}M.2-.36L.24 ${-.06 - b}`, .23, MASK); }
  const hands = how === 'air' ? [[-.92, -1.35, -.9], [.92, -1.35, .9]] : how === 'slide' ? [[-.62, -1.5, -.4], [.62, -1.5, .4]] : how === 'yay' ? [[-.7, -1.75, -.3], [.7, -1.75, .3]] : how === 'ouch' ? [[-.62, -.42, -2.4], [.62, -.42, 2.4]] : [[-.66 - sway, -1.42 - up * .22, -.5 + up * .3], [.66 - sway, -1.42 + up * .22, .5 + up * .3]];
  for (const [x, y, a] of hands) { claws(c, x, y, a); const q = Math.sign(x); limb(c, how === 'ouch' ? `M${q * .3}-.92Q${q * .72}-.8 ${x} ${y}` : `M${q * .3}-.94Q${q * .74}-.92 ${x} ${y}`, .21); }
  c.translate(sway, 0); fill(c, INK, 'M-.5-.62Q-.52-1.16 0-1.2 .52-1.16.5-.62L.56-.5 .42-.46 .4-.3 .22-.32 .1-.2-.08-.3-.24-.2-.34-.36-.5-.36-.46-.52-.58-.52z'); fill(c, FUR, 'M-.41-.64Q-.42-1.08 0-1.12 .42-1.08.41-.64 .4-.4.12-.32-.4-.3-.41-.64z'); fill(c, PALE, front ? oval(0, -.68, .25, .3) : 'M-.16-.98L-.04-.84.06-1 .16-.84.22-.62.08-.7 0-.5-.1-.68-.24-.58z');
  fill(c, INK, 'M-.46-1.42Q-.44-1.82-.12-1.84L-.06-1.94.04-1.84.16-1.92.18-1.8Q.46-1.74.46-1.4 .44-1.04 0-1.04-.46-1.04-.46-1.42z'); fill(c, FUR, oval(0, -1.42, .37, .34));
  if (front) { fill(c, FACE, oval(0, -1.38, .31, .26)); fill(c, MASK, 'M-.32-1.44Q-.2-1.56-.06-1.44-.1-1.3-.24-1.26-.34-1.3-.32-1.44zM.32-1.44Q.2-1.56.06-1.44.1-1.3.24-1.26.34-1.3.32-1.44z'); if (how === 'yay') line(c, '#fff', .045, 'M-.23-1.4Q-.17-1.47-.11-1.4M.11-1.4Q.17-1.47.23-1.4'); else { line(c, '#fff', .04, 'M-.22-1.44L-.12-1.35M-.12-1.44L-.22-1.35M.22-1.44L.12-1.35M.12-1.44L.22-1.35'); } fill(c, INK, oval(0, -1.3, .06, .045)); if (how === 'yay') line(c, INK, .045, 'M-.13-1.22Q0-1.1.13-1.22'); else fill(c, INK, oval(0, -1.2, .06, .05)); } else { fill(c, PALE, 'M-.2-1.64L-.08-1.54 0-1.68.08-1.54.2-1.64.12-1.42 0-1.5-.12-1.42z'); fill(c, MASK, 'M-.37-1.42Q-.36-1.5-.28-1.46-.24-1.36-.34-1.3zM.37-1.42Q.36-1.5.28-1.46.24-1.36.34-1.3z'); }
  fill(c, INK, 'M-.4-1.18Q0-.98.4-1.18L.44-1.04Q0-.8-.44-1.04z'); fill(c, '#e8453c', 'M-.35-1.12Q0-.95.35-1.12L.38-1.05Q0-.87-.38-1.05z'); if (!front) { const w = [.05, .12, .05, -.02][f]; fill(c, INK, `M-.08-1.04L${.3 + w}-.86 ${.24 + w}-.72 0-.9L-.16-.64-.32-.72z`); fill(c, '#e8453c', `M-.05-.99L${.23 + w}-.84 ${.2 + w}-.79 0-.94-.17-.73-.23-.76z`); }
  if (hat) { fill(c, INK, 'M-.62-1.6Q-.5-2.1.02-2.2.56-2.06.64-1.58.3-1.76 0-1.64-.3-1.76-.62-1.6z'); fill(c, '#54b35a', 'M-.52-1.7Q-.4-2.02.02-2.1.44-2 .54-1.7.26-1.82 0-1.74-.28-1.82-.52-1.7z'); line(c, '#2f7f42', .05, 'M.02-2.08V-1.78M.02-1.96L-.24-1.86M.02-1.96L.28-1.86'); }
  c.restore();
}
const PETAL = c => { c.save(); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * Math.PI * .4); fill(c, INK, oval(0, -.5, .4, .5)); c.restore(); } for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * Math.PI * .4); fill(c, '#ff5f8f', oval(0, -.48, .3, .4)); fill(c, '#ffa3bf', oval(0, -.56, .12, .24)); c.restore(); } dot(c, '#ffd84a', 0, 0, .24); c.restore(); };
const ROCK = c => { fill(c, INK, oval(0, 0, 1)); fill(c, '#a58f7a', oval(0, 0, .87)); fill(c, '#c4ae96', oval(-.26, -.32, .42, .32)); line(c, '#6f5c4c', .09, 'M.1-.5L.3-.2.1.1.34.4M-.5.2L-.2.36-.3.62M.5-.3L.7-.1'); fill(c, '#7fae5a', 'M-.5-.72Q0-1 .4-.76 .2-.6 0-.66-.2-.5-.5-.72z'); };
/* Things that stand beside the path. 0 0 is where the top of their trunk or pillar is, and post = [how wide, its color] goes down from there into the jungle. */
const PLANTS = {
  palm: { room: [-2.7, -2.4, 5.8, 3.4], post: [.17, 'side'], draw: (c, P) => { for (const [a, l] of [[-2.7, 2.4], [-2.1, 2.2], [-1.4, 2], [-.8, 2.2], [-.2, 2.5], [.3, 1.9], [2.9, 1.8]]) { const x = Math.cos(a) * l, y = Math.sin(a) * l * .7 + .5, m = x / 2; fill(c, P.leaf, `M0-.1Q${m} ${y - 1.5} ${x} ${y + .5}Q${m} ${y - .3} 0 .2z`); fill(c, P.deep, `M0 .1Q${m} ${y - .7} ${x} ${y + .5}Q${m} ${y - .3} 0 .2z`); } } },
  tree: { room: [-2.8, -3, 5.7, 3.5], post: [.24, 'side'], draw: (c, P) => { fill(c, P.deep, oval(0, -1, 2.1, 1.5) + oval(-1.3, -.4, 1.3, .9) + oval(1.35, -.5, 1.4, .9)); fill(c, P.leaf, oval(-.2, -1.6, 1.7, 1.1) + oval(-1.4, -.8, .95, .65) + oval(1.3, -.95, 1, .65)); } },
  ruin: { room: [-1, -1, 2, 2.6], post: [.72, 'side', 'stone'], draw: (c, P) => { fill(c, P.side, 'M-.72 .4V-.4L-.4-.8 .1-.3 .5-.9 .72-.5V.4z'); fill(c, P.stone, 'M-.72 .4V-.4L-.4-.8 .1-.3V.4z'); fill(c, P.leaf, 'M-.8-.2Q-.2.2 .3-.3L.2.8 0 .3-.2 1.3-.45.5-.7 1.2z'); } },
  idol: { room: [-1.3, -4.4, 2.6, 4.5], post: [.95, 'side'], draw: (c, P) => { fill(c, P.stone, 'M-1.1-.6Q-1.2-4 0-4.2 1.2-4 1.1-.6 .8 0 0 0-.8 0-1.1-.6z'); fill(c, P.side, oval(-.45, -2.4, .28, .2) + oval(.45, -2.4, .28, .2) + 'M-.14-2.3H.14L.24-1.4H-.24zM-.6-.9Q0-.5.6-.9V-.7Q0-.3-.6-.7z'); fill(c, P.leaf, 'M-1.1-2.8Q-1-4.3 0-4.4 1-4.3 1.1-3 .5-3.7 0-3.4-.6-3.8-1.1-2.8z'); } }
};
function view(G) {
  const { p, lv } = G, H = 14.5, W = near(H / (G.tall || 1.45), 9, 27), HY = 3.9, BACK = 4.3, EYE = 3.75, BIG = .86, F = (H - 2.9 - HY) * BACK / EYE, which = Math.max(0, ['easy', 'medium', 'hard', 'expert', 'master'].indexOf(lv)), style = s => p.endless ? Math.floor(s.x / 500) % 5 : lv[0] === 's' ? +lv[1] - 1 : which;
  let clock = 0, said = '', begun = G.s.t > 0, P = null, ramps = {}, wide = 1; const touch = new Map();
  /* Tilting: level = how the phone was held when the run began, since nobody holds it perfectly straight. The levels with only so many swipes are all about swiping. */
  const tilts = !p.most && G.opt('tilt') && !ZOG.mouse(); let level = null; const leans = () => tilts && ZOG.tilt.now() !== null; const go_ = () => { level = null; if (go.begin()) begun = true; };
  const shade = (name, z) => { const L = ramps[name] || (ramps[name] = Array.from({ length: STEPS + 1 }, (_, i) => blend(P[name] || name, P.haze, Math.min(.94, (i / STEPS) ** 1.25)))); return L[near(Math.floor(z / FAR * STEPS), 0, STEPS)]; };
  /* The camera follows the sloth. A place on the path goes through the world to the eye: right, up and away from it. */
  const eye = { x: 0, z: 0, sn: 0, cs: 1 }, aim = s => { const o = road(p, s.i), [dx, dz] = WAY[o.D], [rx, rz] = WAY[(o.D + 1) % 4], a = s.yaw * Math.PI / 2; eye.sn = Math.sin(a); eye.cs = Math.cos(a); eye.x = o.X + dx * s.a + rx * s.u * .72 - eye.sn * BACK; eye.z = o.Z + dz * s.a + rz * s.u * .72 - eye.cs * BACK; };
  const seen = (o, a, u) => { const [dx, dz] = WAY[o.D], [rx, rz] = WAY[(o.D + 1) % 4], x = o.X + dx * a + rx * u - eye.x, z = o.Z + dz * a + rz * u - eye.z; return [x * eye.cs - z * eye.sn, x * eye.sn + z * eye.cs]; }, here = o => { const [dx, dz] = WAY[o.D], [rx, rz] = WAY[(o.D + 1) % 4], x = eye.x - o.X, z = eye.z - o.Z; return [x * dx + z * dz, x * rx + z * rz]; };
  const NEAR = .7;
  /** A flat shape with corners [a, u, y], cut off where it would be behind the eye. */
  function face(c, o, L, col, edge, heap) {
    const V = L.map(([a, u, y]) => { const [x, z] = seen(o, a, u); return [x, y, z]; }), out = []; for (let i = 0; i < V.length; i++) { const A = V[i], B = V[(i + 1) % V.length]; if (A[2] >= NEAR) out.push(A); if ((A[2] >= NEAR) !== (B[2] >= NEAR)) { const q = (NEAR - A[2]) / (B[2] - A[2]); out.push([A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, NEAR]); } } if (out.length < 3) return;
    const Q = out.map(([x, y, z]) => [W / 2 + F * x / z, HY + F * (EYE - y) / z]); if (Q.every(q => q[0] < 0) || Q.every(q => q[0] > W) || Q.every(q => q[1] > H)) return; if (heap) { const L = heap.get(col); if (L) L.push(Q); else heap.set(col, [Q]); return; }
    c.beginPath(); for (const [x, y] of Q) c.lineTo(x, y); c.closePath(); c.fillStyle = col; c.fill(); if (edge) { c.strokeStyle = INK; c.lineWidth = Math.min(.12, F * edge / out[0][2]); c.stroke(); }
  }
  const pour = (c, heap) => { for (const [col, L] of heap) { c.beginPath(); for (const Q of L) { c.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length; i++) c.lineTo(Q[i][0], Q[i][1]); c.closePath(); } c.fillStyle = col; c.fill(); } heap.clear(); }, tops = new Map(), marks = new Map();
  /** A block from a0 to a1, u0 to u1 and y0 to y1: only the sides that can be seen. cols = [top, front, side] */
  function block(c, o, a0, a1, u0, u1, y0, y1, cols, z, edge = .035) {
    const [ca, cu] = here(o), k = cols.map(q => shade(q, z)); if (ca > a1) face(c, o, [[a1, u0, y0], [a1, u1, y0], [a1, u1, y1], [a1, u0, y1]], k[1], edge); if (cu > u1) face(c, o, [[a0, u1, y0], [a1, u1, y0], [a1, u1, y1], [a0, u1, y1]], k[2], edge); if (cu < u0) face(c, o, [[a0, u0, y0], [a1, u0, y0], [a1, u0, y1], [a0, u0, y1]], k[2], edge); if (y1 < EYE) face(c, o, [[a0, u0, y1], [a0, u1, y1], [a1, u1, y1], [a1, u0, y1]], k[0], edge); if (y0 > EYE) face(c, o, [[a0, u0, y0], [a0, u1, y0], [a1, u1, y0], [a1, u0, y0]], k[2], edge); if (ca < a0) face(c, o, [[a0, u0, y0], [a0, u1, y0], [a0, u1, y1], [a0, u0, y1]], k[1], edge);
  }
  /** A picture standing on the path, turned to the eye. It gets paler with distance. */
  const album = new Map(), DEEP = 5; let page = -1;
  function stand(c, key, room, draw, o, a, u, y, size, turn, flip, fine = 64) {
    const [x, z] = seen(o, a, u); if (z < NEAR || z > FAR * 1.1) return; const k = F * size / z, X = W / 2 + F * x / z, Y = HY + F * (EYE - y) / z, far = Math.max(-room[0], room[0] + room[2]) * k; if (X + far < 0 || X - far > W || Y + room[1] * k > H || Y + (room[1] + room[3]) * k < 0) return; if (page !== P.id) { page = P.id; album.clear(); }
    const n = near(Math.floor(z / FAR * DEEP), 0, DEEP - 1), id = key + n; let q = album.get(id);
    if (!q) { q = document.createElement('canvas'); q.width = Math.ceil(room[2] * fine); q.height = Math.ceil(room[3] * fine); const g = q.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.setTransform(fine, 0, 0, fine, -room[0] * fine, -room[1] * fine); draw(g, P); if (n) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = Math.min(.88, ((n + .4) / DEEP) ** 1.2); g.fillStyle = P.haze; g.fillRect(room[0], room[1], room[2], room[3]); } album.set(id, q); }
    if (!turn && !flip) { c.drawImage(q, X + room[0] * k, Y + room[1] * k, room[2] * k, room[3] * k); return; } c.save(); c.translate(X, Y); if (turn) c.rotate(turn); c.scale(flip ? -k : k, k); c.drawImage(q, room[0], room[1], room[2], room[3]); c.restore();
  }
  /** The slabs of a stretch, with its holes cut out, and what grows beside it. Made once. */
  const kept = new Map(), parts = i => {
    if (kept.has(i)) return kept.get(i); if (kept.size > 12) kept.delete(kept.keys().next().value); const o = road(p, i), r = rng(p.seed + i * 104729), end = o.len + (o.last ? 7 : HALF), cuts = new Set([i ? HALF : -9, end]); for (let a = (i ? HALF : -9) + 2.3; a < end - .8; a += 2.3) cuts.add(a); for (const q of o.rows) if (q.g) { cuts.add(q.a); cuts.add(q.a + q.g); } const C = [...cuts].sort((a, b) => a - b), slabs = [];
    for (let k = 0; k + 1 < C.length; k++) { const a0 = C[k], a1 = C[k + 1], m = (a0 + a1) / 2, q = o.rows.find(q => q.g && m > q.a && m < q.a + q.g); for (let l = 0; l < 3; l++) { if (q && q.c[l] === 'H') continue; let e = l; while (e < 2 && !(q && q.c[e + 1] === 'H')) e++; const b = o.rows.find(q => q.g && a0 - .1 > q.a && a0 - .1 < q.a + q.g); slabs.push([a0, a1, l ? (l - 1.5) * LANE : -HALF, e < 2 ? (e - .5) * LANE : HALF, k + l & 1, q ? 1 : 0, int(r, 3), b && b !== q ? 1 : 0]); l = e; } }
    const wood = [], ok = (a, u) => (o.last || a < o.len - 7 || Math.sign(u) !== o.turn) && a > 5; for (let a = 0; a < o.len + 14; a += 1.9) { const u = (r() < .5 ? -1 : 1) * (4 + r() * 20); wood.push({ a, u, y: -7.5 - r() * 1.5, z: 2.1 + r() * 1.7, k: 'bush', n: int(r, 3) }); } const plants = []; for (let a = 4 + r() * 4; a < o.len + 12; a += 3.2 + r() * 4.5) { const u = (r() < .5 ? -1 : 1) * (3.7 + r() * 5); if (ok(a, u)) plants.push({ a, u, y: -.3 + r() * .8, z: .85 + r() * .35, k: pick(r, ['palm', 'palm', 'tree', 'tree', 'ruin', 'idol']), n: r() < .5 }); }
    const v = { slabs, wood, plants }; kept.set(i, v); return v;
  };
  const sky = layer(W, H, c => { const g = c.createLinearGradient(0, 0, 0, HY + .4); g.addColorStop(0, P.sky); g.addColorStop(1, P.haze); c.fillStyle = g; c.fillRect(0, 0, W, HY + .5); const h = c.createLinearGradient(0, HY, 0, H); h.addColorStop(0, P.haze); h.addColorStop(.3, P.leaf); h.addColorStop(1, P.deep); c.fillStyle = h; c.fillRect(0, HY, W, H - HY); if (P.id === 4) for (let i = 0, r = rng(3); i < 60; i++) { c.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; const q = .03 + r() * .05; c.fillRect(r() * W, r() * HY * .8, q, q); } });
  /** Things on the horizon: they only turn, and never get closer. */
  const horizon = (c, s) => { const yaw = s.yaw * Math.PI / 2, put = (at, w, draw) => { let d = ((at - yaw) % 6.2832 + 9.4248) % 6.2832 - 3.1416; if (Math.abs(d) < 1.2) { const x = W / 2 + F * Math.tan(d); if (x > -w && x < W + w) draw(x); } }; put(.5, 3, x => { c.globalAlpha = .4; dot(c, P.sun, x, 2.2, 1.15); c.globalAlpha = 1; dot(c, P.sun, x, 2.2, .8); });
    for (let i = 0; i < 12; i++) { const h = 1 + i * 7 % 5 * .35, w = 2.2 + i * 5 % 3 * .7; put(i * .5236, w * 1.6, x => sprite(c, `sqhill${i}|${P.id}`, [-w * 1.5, -h - 1.2, w * 3, h + 1.6], x, HY + .3, 1, k => { fill(k, P.hill, `M${-w * 1.4} .4Q${-w * .7} ${-h * .4} ${-w * .3} ${-h}Q0 ${-h - .3} ${w * .3} ${-h}Q${w * .7} ${-h * .4} ${w * 1.4} .4z`); if (i % 4 === 1) { for (let j = 0; j < 4; j++) box(k, blend(P.stone, P.haze, .45), -.9 + j * .2, -h - .1 - j * .26, 1.8 - j * .4, .27); } })); } };
  /** A stretch of path, in three goes: what holds it up, its edges, and its top. Every top is at the same height, so once all the edges are there, the tops can go on in any order. */
  function ground(c, i, pass) {
    const o = road(p, i), { slabs } = parts(i), [ca, cu] = here(o), end = o.len + (o.last ? 7 : HALF), from = i ? -HALF : -9, side = Math.abs(cu) > HALF ? Math.sign(cu) * HALF : 0;
    if (pass === 0) { for (let a = Math.ceil(from / 7) * 7 + 3; a < end; a += 7) { const [x, z] = seen(o, a, 0); if (z > 2 && z < FAR * 1.2 && Math.abs(x) < z * W / F) block(c, o, a - .55, a + .55, -HALF + .35, HALF - .35, -9, -1, ['side', 'side', 'side'], z + 6, 0); } return; }
    for (const [a0, a1, u0, u1, alt, cut, n, open] of slabs) {
      const [, z] = seen(o, (a0 + a1) / 2, 0); if (z > FAR * 1.3 || z < -4) continue;
      if (pass === 1) { if (side && (side < 0 ? u0 : u1) === side) face(c, o, [[a0, side, 0], [a1, side, 0], [a1, side, -1.1], [a0, side, -1.1]], shade('side', z + 3)); if (ca < a0 && open) face(c, o, [[a0, u0, 0], [a0, u1, 0], [a0, u1, -1], [a0, u0, -1]], shade('side', z)); if (cut) { if (u0 > -HALF && cu < u0) face(c, o, [[a0, u0, 0], [a1, u0, 0], [a1, u0, -1], [a0, u0, -1]], shade('side', z)); if (u1 < HALF && cu > u1) face(c, o, [[a0, u1, 0], [a1, u1, 0], [a1, u1, -1], [a0, u1, -1]], shade('side', z)); } continue; }
      face(c, o, [[a0, u0, 0], [a1, u0, 0], [a1, u1, 0], [a0, u1, 0]], shade(alt ? 'alt' : 'stone', z), 0, tops); if (z < 24) { if (!cut && z < 15) { const u = (n - 1) * LANE; face(c, o, [[a0 + .1, u - .5, 0], [a1 - .1, u - .5, 0], [a1 - .1, u + .5, 0], [a0 + .1, u + .5, 0]], shade(alt ? 'stone' : 'alt', z), 0, marks); } for (const u of [-1, 1]) { const e = u * HALF; if (u < 0 ? u0 === -HALF : u1 === HALF) face(c, o, [[a0, e, 0], [a1, e, 0], [a1, e - u * .2, 0], [a0, e - u * .2, 0]], shade('side', z + 5), 0, marks); } }
    }
  }
  function post(c, o, b) {
    const [x, z] = seen(o, b.a, b.u); if (z < NEAR || z > FAR) return; const k = F * b.z / z, X = W / 2 + F * x / z, Y = HY + F * (EYE - b.y) / z, [w, col, lit] = PLANTS[b.k].post; if (Y > H || X + w * k < 0 || X - w * k > W) return; c.fillStyle = shade(col, z); c.fillRect(X - w * k, Y - .05 * k, 2 * w * k, H - Y + 1); if (lit) { c.fillStyle = shade(lit, z); c.fillRect(X - w * k, Y - .05 * k, 1.12 * w * k, H - Y + 1); }
  }
  const TEXT = { L: ['#8fbf5a', '#8a5f3c', '#6f4a2e'], B: ['#d9b36a', '#b58a4c', '#8a6535'], T: ['#8fbf5a', 'stone', 'side'] };
  function thing(c, s, o, q, id) {
    const [, z] = seen(o, q.a, 0); if (z > FAR * 1.1) return;
    for (let l = 0; l < 3; l++) {
      const k = q.c[l], u = (l - 1) * LANE; if (k === 'L') { let e = l; while (q.c[e + 1] === 'L') e++; const u1 = (e - 1) * LANE + .57; if (s.hr === id) { l = e; continue; } block(c, o, q.a - .22, q.a + .22, u - .57, u1, 0, .5, TEXT.L, z); if (z < 20) for (let j = l; j <= e; j++) face(c, o, [[q.a - .23, (j - 1) * LANE - .3, .16], [q.a - .23, (j - 1) * LANE + .2, .16], [q.a - .23, (j - 1) * LANE + .2, .24], [q.a - .23, (j - 1) * LANE - .3, .24]], shade('#5a3a24', z)); l = e; }
      else if (k === 'B') { let e = l; while (q.c[e + 1] === 'B') e++; const u0 = u - .55, u1 = (e - 1) * LANE + .55, down = s.hr === id ? .75 : 0; for (const x of [u0, u1 - .16]) block(c, o, q.a - .1, q.a + .1, x, x + .16, 0, .95 - down, TEXT.B, z); block(c, o, q.a - .2, q.a + .2, u0 - .06, u1 + .06, .92 - down, 1.75 - down, TEXT.B, z); if (z < 24 && here(o)[0] < q.a) { const w = u1 - u0; for (let j = 0; j < Math.round(w / .38); j++) { const x = u0 + .14 + j * .38, d = .18 + (j * 7 % 3) * .1; face(c, o, [[q.a - .21, x, 1.7 - down], [q.a - .21, x + .2, 1.7 - down], [q.a - .21, x + .1, 1.7 - down - d]], shade(j % 2 ? '#e8453c' : '#ffd23f', z)); } } l = e; }
      else if (k === 'T') { if (s.hr === id && lane(s) === l) continue; block(c, o, q.a - .36, q.a + .36, u - .5, u + .5, 0, 1.85, TEXT.T, z); if (here(o)[0] < q.a && z < 28) { const f = (x0, x1, y0, y1, col) => face(c, o, [[q.a - .37, u + x0, y0], [q.a - .37, u + x1, y0], [q.a - .37, u + x1, y1], [q.a - .37, u + x0, y1]], shade(col, z)); f(-.38, -.1, 1.15, 1.42, INK); f(.1, .38, 1.15, 1.42, INK); f(-.29, -.17, 1.2, 1.32, '#ff7a3c'); f(.17, .29, 1.2, 1.32, '#ff7a3c'); f(-.1, .1, .8, 1.12, 'side'); f(-.36, .36, .36, .66, INK); for (const x of [-.3, -.08, .14]) f(x, x + .16, .5, .66, '#fff4dc'); f(-.5, .5, 1.62, 1.86, '#8fbf5a'); } }
    }
  }
  const PALETTE = s => { const n = style(s); if (!P || P.id !== n) { P = { ...DAYS[n], id: n }; ramps = {}; } };
  const paint = sketch(G, W, H, c => {
    const s = G.s; PALETTE(s); aim(s); const shake = s.over ? (s.why === 'caught' ? Math.max(0, 1 - s.over / 50) * .3 : 0) : s.by > 0 && go.going ? .05 + .1 * s.by / (p.calm * SEC || 1) : 0; c.save(); if (shake) c.translate(Math.sin(s.t * 1.9) * shake, Math.cos(s.t * 2.3) * shake); sky(c, String(P.id)); horizon(c, s);
    const L = [s.i + 2, s.i + 1, s.i].filter(i => { for (let k = s.i; k < i; k++) if (road(p, k).last) return false; return true; }), first = road(p, s.i), all = []; if (s.i && s.a < 9) L.push(s.i - 1);
    for (const i of L) { const o = road(p, i), { wood, plants } = parts(i); if (i >= s.i) for (const b of wood) { const [, z] = seen(o, b.a, b.u); if (z > 5) all.push([z, b, o]); } if (i >= s.i) for (const b of plants) all.push([seen(o, b.a, b.u)[1], b, o]); } all.sort((a, b) => b[0] - a[0]); for (const [, b, o] of all) if (b.k !== 'bush') post(c, o, b); else stand(c, 'bush' + b.n, [-1.1, -1.1, 2.2, 2.2], (k, P) => { fill(k, P.deep, oval(0, .1, 1, .9)); fill(k, P.leaf, oval(-.1 + b.n * .1, -.25, .8, .6)); fill(k, blend(P.leaf, P.sun, .22), oval(-.2, -.45, .4, .24)); }, o, b.a, b.u, b.y, b.z, 0, false, 90);
    for (const pass of [0, 1, 2]) for (const i of L) ground(c, i, pass); pour(c, tops); pour(c, marks);
    // everything that stands up, from far to near
    const up = []; for (const i of L) { const o = road(p, i); if (i < s.i) continue; const { plants } = parts(i); for (const b of plants) { const [x, z] = seen(o, b.a, b.u); if (z > NEAR && z < FAR && Math.abs(x) < z * W / F / 2 + 3) up.push([z, () => stand(c, b.k, PLANTS[b.k].room, PLANTS[b.k].draw, o, b.a, b.u, b.y, b.z, 0, b.n, 72)]); }
      o.rows.forEach((q, k) => { const id = i * 100 + k; if (/[LBT]/.test(q.c)) up.push([seen(o, q.a, 0)[1], () => thing(c, s, o, q, id)]); for (let l = 0; l < 3; l++) if (q.c[l] === 'O' && !(s.hr === id && lane(s) === l)) { const at = i === s.i ? roll(q, s.a) : q.a + Math.max(0, first.len - s.a + (i > s.i + 1 ? road(p, s.i + 1).len : 0) + q.a) * .55; if (at < o.len + 1) up.push([seen(o, at, 0)[1], () => stand(c, 'rock', [-1.05, -1.05, 2.1, 2.1], ROCK, o, at, (l - 1) * LANE, .56, .56, -at * 1.8)]); } });
      o.fl.forEach((f, k) => { if (i === s.i && (s.took.includes(k) || f.a < s.a - 1)) return; const [, z] = seen(o, f.a, 0); if (z < 26) up.push([z, () => stand(c, 'fl', [-1.05, -1.05, 2.1, 2.1], PETAL, o, f.a, (f.l - 1) * LANE, f.y + .55 + Math.sin(s.t * .08 + f.a) * .05, .27, s.t * .03 + f.a)]); });
      if (o.last) { up.push([seen(o, o.len + 3, 0)[1], () => bed(c, s, o)]); } }
    if (s.done < 40) up.push([seen(first, s.a, s.u)[1], () => me(c, s, first)]); up.sort((a, b) => b[0] - a[0]); for (const [z, f] of up) if (z > NEAR) f();
    quake(c, s); c.restore(); words(c, s);
  }, 2);
  /** The end of the way: two posts and a hammock. */
  function bed(c, s, o) {
    const a = o.len + 3, [x, z] = seen(o, a, 0); if (z > FAR || z < NEAR) return; const k = F / z, X = W / 2 + x * k, Y = HY + EYE * k; c.save(); c.translate(X, Y); c.scale(k, k); const swing = s.done > 40 ? Math.sin(s.done * .05) * .05 : 0; for (const q of [-1.75, 1.75]) { box(c, INK, q - .17, -2.5, .34, 2.56); box(c, '#8a5f3c', q - .1, -2.43, .2, 2.46); fill(c, INK, oval(q, -2.5, .24, .16)); fill(c, '#54b35a', oval(q, -2.52, .17, .1)); } c.rotate(swing);
    if (s.done >= 40) { limb(c, 'M.62-.98Q.9-1.5 1.1-1.02', .2); fill(c, INK, oval(-.1, -1.02, .78, .36)); fill(c, FUR, oval(-.1, -1.02, .7, .28)); fill(c, PALE, oval(0, -1.1, .4, .16)); fill(c, INK, oval(-.78, -1.24, .4, .38)); fill(c, FUR, oval(-.78, -1.24, .33, .31)); fill(c, FACE, oval(-.78, -1.2, .27, .23)); fill(c, MASK, oval(-.9, -1.22, .1, .08) + oval(-.66, -1.22, .1, .08)); line(c, '#fff', .035, 'M-.95-1.22Q-.9-1.17-.85-1.22M-.71-1.22Q-.66-1.17-.61-1.22'); fill(c, INK, oval(-.78, -1.13, .05, .035)); line(c, INK, .035, 'M-.86-1.06Q-.78-1-.7-1.06'); limb(c, 'M-.5-1Q-.3-.7-.05-.86', .18); }
    fill(c, INK, 'M-1.8-1.92Q-1-.42 0-.42T1.8-1.92L1.66-1.94Q1-1 0-.92T-1.66-1.94z'); fill(c, '#3d84e0', 'M-1.7-1.84Q-1-.52 0-.52T1.7-1.84Q1-.9 0-.84T-1.7-1.84z'); line(c, '#ffd23f', .07, 'M-1.45-1.42Q-.8-.68 0-.68T1.45-1.42'); c.restore(); if (s.done > 60) for (let i = 0; i < 3; i++) { const q = (s.done / 90 + i / 3) % 1; c.globalAlpha = 1 - q; caption(c, 'z', X - k * .5 + q * k * .7 + Math.sin(q * 6) * .2, Y - k * (1.7 + q * 1.4), k * (.3 + q * .3), '#fff', INK); c.globalAlpha = 1; }
  }
  function me(c, s, o) {
    const [x, z] = seen(o, s.a, s.u); if (z < NEAR) return; const k = F / z, X = W / 2 + x * k, Y = HY + (EYE - s.y) * k, ouch = s.over > 0 && !['fall', 'corner'].includes(s.why), how = ouch ? 'ouch' : s.over || s.y > 0 ? 'air' : s.sl > 0 ? 'slide' : 'run', f = how === 'run' ? Math.floor(s.t * (go.going || s.done ? 1 : 0) / 5) % 4 : how === 'air' ? Math.floor(s.t / 4) % 4 : 0, bob = how === 'run' && go.going ? Math.abs(Math.sin(s.t * .314)) * .09 : 0;
    if (!s.over && !(o.rows[s.k] && o.rows[s.k].c[lane(s)] === 'H' && s.a > o.rows[s.k].a && s.a < o.rows[s.k].a + o.rows[s.k].g)) { c.fillStyle = 'rgba(30,20,40,.28)'; c.beginPath(); c.ellipse(X, HY + EYE * k, .46 * k * (1 - s.y * .25), .14 * k * (1 - s.y * .25), 0, 0, 7); c.fill(); }
    const lean = near((s.l - 1) * LANE - s.u, -.5, .5) * .35 + (s.trip > 0 ? Math.sin(s.trip * .7) * .22 : 0) + (s.over && !ouch ? s.over * .05 : 0); sprite(c, `sqme${how}${f}${s.hat}`, [-1.25, -2.3, 2.5, 2.5], X, Y - bob * k, k * BIG, q => sloth(q, how, f, s.hat), false, lean); if (ouch) for (let i = 0; i < 3; i++) { const a = s.t * .12 + i * 2.1; dot(c, '#ffe14a', X + Math.cos(a) * .7 * k, Y - 1.95 * k + Math.sin(a) * .14 * k, .09 * k); }
  }
  /** Dust and stones right behind the sloth, when the shaking has caught up. */
  function quake(c, s) {
    const dust = blend(P.stone, '#ffffff', .22), dust2 = blend(P.alt, P.haze, .25);
    const q = s.over ? s.why === 'caught' ? 1.25 + Math.min(1, s.over / 30) * 1.2 : 0 : Math.min(1, s.by / 50); if (q > 0) { const base = H + 1.6 - q * 1.7, n = Math.ceil(W / 1.3); for (let i = 0; i < n; i++) { const t = s.t * .05 + i * 1.7, x = (i + .5) * W / n + Math.sin(t) * .4, y = base + Math.sin(t * 1.3 + i) * .35 + Math.abs(i / n - .5) * -1.6; dot(c, i % 2 ? dust : dust2, x, y + .5, 1.25 + i % 3 * .2); } for (let i = 0; i < 7; i++) { const u = (s.t / 34 + i * .37) % 1, x = ((i * 3.7 + Math.floor(s.t / 34 + i * .37) * 2.3) % W + W) % W; sprite(c, 'sqrock', [-1.05, -1.05, 2.1, 2.1], x, base - Math.sin(u * 3.14) * 1.7 * q, .22 + i % 3 * .1, ROCK, false, s.t * .1 + i); } }
    for (const f of s.fx) { const u = f.a / 50; if (f.k === 'crash') { c.globalAlpha = 1 - u; const Y = HY + EYE * F / BACK; for (let i = 0; i < 10; i++) { const a = i * .63; sprite(c, f.what === 'L' || f.what === 'B' ? 'sqchip' : 'sqrock', [-1.05, -1.05, 2.1, 2.1], W / 2 + Math.cos(a) * u * 5.5, Y - 1.4 + Math.sin(a) * u * 3.4 + u * u * 4, .28 * (1 - u * .4), f.what === 'L' || f.what === 'B' ? k => { box(k, INK, -1, -.4, 2, .8, .1); box(k, '#b58a4c', -.86, -.27, 1.72, .54, .06); } : ROCK, false, a + u * 7); } c.globalAlpha = 1; } }
  }
  function words(c, s) {
    const top = .85, big = .62; if (p.endless) caption(c, `${Math.floor(s.x)} m`, W > 14 ? W / 2 : W - 2.4, 1, .95, '#fff', INK); else { const w = Math.min(5.2, W - 4.6), x = W > 14 ? W / 2 - w / 2 : W - .4 - w, u = near(s.x / p.len, 0, 1); box(c, INK, x, top - .24, w, .48, .24); box(c, 'rgba(255,255,255,.35)', x + .08, top - .16, w - .16, .32, .16); if (u > .02) box(c, '#ffd23f', x + .08, top - .16, Math.max(.32, (w - .16) * u), .32, .16); }
    if (p.most) caption(c, many(left(p, s), 'swipe'), .35, top, big, left(p, s) < 4 ? '#ffd23f' : '#fff', INK, 'left'); else { const n = s.fl % HAT; sprite(c, 'sqpetal', [-1.05, -1.05, 2.1, 2.1], .75, top, .32, PETAL); caption(c, s.hat ? 'Hat on' : `${n}/${HAT}`, 1.2, top, big * .92, s.hat ? '#a6f08c' : '#fff', INK, 'left'); }
    if (s.by > 0 && !s.over && !s.done) { const w = 3, u = s.by / (p.calm * SEC); caption(c, 'Don\'t trip!', W / 2, 2.05, .7, '#ffb199', INK); box(c, INK, W / 2 - w / 2, 2.5, w, .3, .15); box(c, '#ff6a4a', W / 2 - w / 2 + .06, 2.56, Math.max(.18, (w - .12) * u), .18, .09); }
    const o = road(p, s.i), d = o.len - s.a; if (!o.last && !s.over && !s.done && !s.tn && d < early(p, s) * (G.lv === 'easy' ? leans() ? 3.4 : 2.7 : leans() ? 2.4 : 1.5) && begun) { const t = o.turn, x = W / 2 + t * (2.2 + Math.sin(s.t * .3) * .25), y = 3.4, on = d < early(p, s) * (leans() ? 1.9 : 1); c.globalAlpha = on ? 1 : .55; const arrow = (w, col) => line(c, col, w, `M${x - t * .9} ${y}H${x + t * .8}M${x + t * .15} ${y - .65}L${x + t * .85} ${y}L${x + t * .15} ${y + .65}`); arrow(.62, INK); arrow(.36, on ? '#ffe14a' : '#fff'); c.globalAlpha = 1; }
    if (G.lv === 'easy' && !o.last && !s.over && !s.done && !s.tn && begun && d < early(p, s) * (leans() ? 3.4 : 2.7)) caption(c, o.turn > 0 ? 'Corner! Go right' : 'Corner! Go left', W / 2, 4.75, .8, '#ffe14a', INK);
    for (const f of s.fx) { const u = f.a / 50; c.globalAlpha = 1 - u * u; if (f.k === 'word') caption(c, f.t, W / 2, 5 - u, .8, '#a6f08c', INK); if (f.k === 'hat') caption(c, 'The hat took it!', W / 2, 5 - u, .8, '#a6f08c', INK); if (f.k === 'none') caption(c, 'No swipes left!', W / 2, 5 - u, .8, '#ffb199', INK); c.globalAlpha = 1; }
    if (s.over > 10) caption(c, { corner: 'The corner!', fall: 'Whoops!', caught: 'Caught!' }[s.why] || 'Bonk!', W / 2, 3.6, 1.15, '#fff', INK); if (s.done > 40) caption(c, 'Peace and quiet!', W / 2, 2.6, 1, '#fff', INK);
    if (!go.going && !G.won && !s.over && !s.done) { const how = leans() || tilts && ZOG.tilt.shy() ? 'Tilt to change lanes. Swipe to turn, jump and slide' : 'Swipe to turn, change lanes, jump and slide'; c.fillStyle = 'rgba(44,36,51,.86)'; c.fillRect(-1, 5, W + 2, begun ? 2.2 : 3); caption(c, begun ? 'Paused' : 'The temple is falling!', W / 2, 5.8, begun ? .85 : Math.min(.85, (W - 1) / girth('The temple is falling!')), '#fff', null); caption(c, begun ? 'Tap to go on' : how, W / 2, 6.65, begun ? .5 : Math.min(.5, (W - .8) / girth(how)), '#ffe27a', null); if (!begun) caption(c, 'Tap to start', W / 2, 7.4, .46, '#e8dcf0', null); }
  }
  function step(dt) {
    clock += dt; while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); const s = G.s; if (leans()) { const d = ZOG.tilt.now(); if (level === null) level = near(d, -25, 25); steer(s, d - level); } tick(p, s); if (p.endless && G.rec && Math.floor(s.x) > (G.rec.peak || 0)) G.rec.peak = Math.floor(s.x); if (won(p, s) || lost(p, s)) { touch.clear(); paint(); return G.check(); } }
    const s = G.s, t = [s.n, s.over > 0, s.done > 0, Math.floor(s.x / 25), s.by > 0].join(); if (t !== said) { said = t; G.live(); } go.show(paint, clock);
  }
  const go = live(G, step, () => { touch.clear(); paint(); }, s => [[s, 't', 'x', 'a', 'u', 'y', 'yaw', { tag: s.i }], ...s.fx.map(f => [f, 'a'])]), KEYS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', ' ': 'u' };
  if (tilts) ZOG.tilt.start(() => { if (G.alive() && !go.going && !G.won && G.el.contains(cv)) { paint(); G.live(); } }); const cv = G.el.firstChild;
  if (tilts) cv.addEventListener('click', () => { if (!go.going && !G.won && ZOG.tilt.shy()) ZOG.tilt.ask(() => { if (!go.going && G.alive()) { go_(); paint(); } }); }); // an iPhone asks first, and the run waits for the answer
  return { w: W, h: H, step, draw() { if (!G.s.t) begun = go.going; paint(); },
    land(x, y, id = 0) { if (!go.going) { if (!(tilts && ZOG.tilt.shy())) go_(); return; } touch.set(id, { x, y, was: '' }); },
    move(x, y, id = 0) { const q = touch.get(id); if (!q) return; const dx = x - q.x, dy = y - q.y, far = Math.max(Math.abs(dx), Math.abs(dy)), k = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'l' : 'r' : dy < 0 ? 'u' : 'd'; if (k === q.was) { q.x = x; q.y = y; return; } if (far < (q.was ? 1.1 : .62)) return; act(p, G.s, k, leans()); q.was = k; q.x = x; q.y = y; },
    leave(id = 0) { touch.delete(id); }, key(k) { if (!KEYS[k]) return false; if (!go.going) go_(); else act(p, G.s, KEYS[k]); return true; } };
}
ZOG.add({
  id: 'slothquake', main: 'endless', name: 'Slothquake', kind: 'Run, turn, jump', arcade: true, noTime: true, room: true, unit: 'run', tags: ['Limited'],
  goal: 'A sloth was having a lovely nap in an old temple, until it started to fall down. For once in its life, this sloth has to hurry.',
  theme: { bg: '#e9f2df', rise: '#cfe3c0', line: '#88b07a', text: '#2c2433', dim: '#54485c', hot: '#a8371f', ink: '#ffffff' }, art: '',
  keys: 'Use the arrow keys, or W A S D. Space jumps too.', options: [{ key: 'tilt', label: 'Tilt the phone to change lanes', def: true, phone: true }],
  rules: ['<b>Tilt</b> your phone left or right to change lanes, a little is enough. Hold it the way you like when you start: that counts as straight ahead.', 'At a corner, <b>swipe</b> the way the path goes.', 'Swipe <b>up</b> to jump over logs and holes. Swipe <b>down</b> to slide under beams.', 'Go around totems, and around the boulders that roll towards you.', 'If you bump into something, the shaking gets close. Bump again before it falls back, and it\'s over. Miss a corner or fall in a hole, and it\'s over right away.', `${HAT} flowers make a <b>leaf hat</b>. It takes the next bump for you.`, 'In the levels with only so many swipes, turns count too, and one bump ends it. Look ahead, and stay in a lane that works for longer. There you swipe to change lanes too.', 'Rather swipe all the time? Turn tilting off on Slothquake\'s own page. On a computer, or a phone that can\'t feel it\'s being tilted, you swipe left and right to change lanes.'],
  miles: (p, s) => p.endless && [s.x, [150, 300, 500, 750, 1000, 1300, 1700], n => `at ${n.toLocaleString('en-US')} meters`],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, best: v.endless ? n => n ? `best: ${n} m` : '' : undefined }])), make, start, won, lost, view, rev: 1,
  clock: (p, s) => `${Math.floor(s.x)} m`, extra: (p, s) => p.endless ? `${why(s)} after ${many(Math.floor(s.x), 'meter')}.` : p.most ? `A quiet spot at last${left(p, s) ? `, with ${many(left(p, s), 'swipe')} to spare` : ', on the very last swipe'}.` : `A quiet spot at last, with ${many(s.fl, 'flower')} picked on the way.`,
  status: (p, s, G) => s.over ? `${why(s)}.` : s.done ? 'Shh. The sloth is asleep.' : !s.t ? p.most || ZOG.tilt.now() === null || !G.opt('tilt') ? 'Swipe to turn, change lanes, jump and slide.' : 'Tilt to change lanes. Swipe to turn, jump and slide.' : s.by > 0 ? `You bumped into ${s.met ? THING[s.met[1]] : 'something'}. One more bump now, and the ground catches up!` : p.most ? `${many(left(p, s), 'swipe')} left.` : p.endless ? 'Keep running!' : `${many(Math.max(1, Math.round((p.len - s.x) / 25) * 25), 'meter')} to go.`
});
const C_ = ZOG.get('slothquake'); C_.parts = { LV, make, start, tick, act, steer, road, fewest, pace, lane, early, left, pilot, practice, USUAL, GOOD, ACE, sloth, HALF };
{ const I = 'stroke="#2c2433" stroke-width=".1" stroke-linejoin="round"', arm = q => `<path d="M${q * .3}-.94Q${q * .74}-.92 ${q * .7}-1.5" fill="none" stroke="#2c2433" stroke-width=".31" stroke-linecap="round"/><path d="M${q * .3}-.94Q${q * .74}-.92 ${q * .7}-1.5" fill="none" stroke="${FUR}" stroke-width=".21" stroke-linecap="round"/><path d="M${q * .6}-1.6V-1.8M${q * .7}-1.63V-1.84M${q * .8}-1.6V-1.8" stroke="#fff4dc" stroke-width=".07" stroke-linecap="round"/>`, idol = (x, z) => `<g transform="translate(${x} 52) scale(${z})"><path d="M-9 0V-22H9V0z" fill="#dcc593" stroke="#2c2433" stroke-width="1.6"/><path d="M-9-22H9V-17H-9z" fill="#8fbf5a"/><path d="M-6-14h4v4h-4zM2-14h4v4H2zM-6-6H6v3H-6z" fill="#2c2433"/></g>`;
  C_.art = `<rect width="120" height="90" fill="#6cc3ee"/><rect y="22" width="120" height="20" fill="#d6ecd2"/><circle cx="92" cy="16" r="9" fill="#fffbe0"/><path d="M0 40Q18 12 34 26T64 24T94 22T120 34V46H0z" fill="#9fcfb4"/><path d="M82 24h20v-4h-4v-4h-4v-4h-6v4h-3v4h-3z" fill="#e6d3a4"/><rect y="40" width="120" height="50" fill="#1f6a55"/><g fill="#4fa35f"><circle cx="8" cy="50" r="12"/><circle cx="28" cy="46" r="9"/><circle cx="112" cy="50" r="13"/><circle cx="92" cy="46" r="9"/><circle cx="4" cy="76" r="14"/><circle cx="117" cy="78" r="14"/></g><path d="M50 40H70L112 90H8z" fill="#dcc593"/><path d="M47 44H73L79 51H41zM32 62H88L98 74H22z" fill="#cdb37d"/><path d="M50 40H52L16 90H8zM70 40H68L104 90H112z" fill="#9a7f55"/>${idol(44, .62)}${idol(76, .62)}<ellipse cx="60" cy="86" rx="16" ry="3" fill="#2c2433" opacity=".25"/><g transform="translate(60 86) scale(29)"><path d="M-.2-.36L-.24-.1M.2-.36L.24-.3" stroke="#2c2433" stroke-width=".33" stroke-linecap="round"/><path d="M-.2-.36L-.24-.1M.2-.36L.24-.3" stroke="${MASK}" stroke-width=".23" stroke-linecap="round"/>${arm(-1)}${arm(1)}<path d="M-.45-.6Q-.46-1.12 0-1.16 .46-1.12.45-.6 .4-.32 0-.3-.4-.32-.45-.6z" fill="${FUR}" ${I}/><circle cy="-1.42" r=".4" fill="${FUR}" ${I}/><ellipse cy="-1.38" rx=".31" ry=".26" fill="${FACE}"/><path d="M-.32-1.44Q-.2-1.56-.06-1.44-.1-1.3-.24-1.26-.34-1.3-.32-1.44zM.32-1.44Q.2-1.56.06-1.44.1-1.3.24-1.26.34-1.3.32-1.44z" fill="${MASK}"/><circle cx="-.17" cy="-1.41" r=".055" fill="#fff"/><circle cx=".17" cy="-1.41" r=".055" fill="#fff"/><ellipse cy="-1.31" rx=".06" ry=".045" fill="#2c2433"/><ellipse cy="-1.19" rx=".08" ry=".06" fill="#2c2433"/><path d="M-.38-1.1Q0-.92.38-1.1L.4-1Q0-.82-.4-1z" fill="#e8453c" stroke="#2c2433" stroke-width=".05"/></g>`; }
}
