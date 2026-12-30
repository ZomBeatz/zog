'use strict';
/* Bicepanda: arm wrestling. A marker runs around a ring and you tap when it's on a green part. When the hands lock, it's all about tapping fast. */
{
const { range, pick, shuffle, int, many, caption, sprite, dot, path } = ZOG, SEC = 60, TAU = Math.PI * 2, near = (v, a, b) => Math.max(a, Math.min(b, v)), mod = v => v - Math.floor(v);
/* Everything about the arm runs from -1 (your hand is on the table) to 1 (theirs is). Places on the ring run from 0 to 1, clockwise from the top. */
const GO = 78, FALL = 100, WARN = 36, LOCK = 3 * SEC, REST = 40, NOTE = .072, EDGE = .8, HOLD = .9; // ticks, and what one quick tap is worth
/** Who sits at the table. push, sp, tps = how much stronger, quicker and more stubborn than others at the same point. */
const WHO = {
  hazel: { name: 'Hazel', a: 'the hare', push: .7, sp: 1.16, tps: -.3, say: 'Hazel is quick but light. The marker runs fast around her ring.' },
  truffle: { name: 'Truffle', a: 'the hog', push: 1.4, sp: .84, tps: .15, say: 'Truffle pushes hard all the time, but the marker is in no hurry.' },
  fidget: { name: 'Fidget', a: 'the squirrel', does: 'wander', say: 'Fidget can\'t sit still. The green parts wander around the ring.' },
  pinch: { name: 'Pinch', a: 'the crab', does: 'turn', say: 'Pinch goes sideways. After every push the marker turns around.' },
  daisy: { name: 'Daisy', a: 'the skunk', does: 'red', say: 'Daisy puts red parts right next to the green ones. Those cost you dearly.' },
  bram: { name: 'Bram', a: 'the goat', does: 'shove', say: 'Bram gives a big shove now and then. Tap the blue part in time to block it.' },
  blot: { name: 'Blot', a: 'the octopus', does: 'ink', say: 'Blot squirts ink on the ring, right where you\'d want to see the marker coming.' },
  snap: { name: 'Snap', a: 'the crocodile', does: 'jolt', say: 'Snap dozes and then wakes up. The marker goes slow, then fast.' },
  bruna: { name: 'Bruna', a: 'the bear', does: 'locks', push: 1.1, tps: .2, say: 'Bruna loves a tug. Get ready to tap fast, again and again.' },
  granny: { name: 'Granny Tusk', a: 'the elephant', does: 'all', push: 1.15, tps: .2, say: 'Granny Tusk has never lost. She knows everybody\'s tricks, and she knits while she waits.' }
}, NAMES = Object.keys(WHO), TRICKS = ['wander', 'turn', 'red', 'shove', 'ink', 'jolt'];
/** How strong somebody is. d = 0 for a first try, 1 for the best there is. */
function foe(who, d, more = []) {
  const W = WHO[who], T = [...new Set([...(W.does && W.does !== 'all' && W.does !== 'locks' ? [W.does] : []), ...more])], hard = T.length > 1 ? .94 ** (T.length - 1) : 1;
  return { who, d, tr: T, push: +((.026 + .115 * d) * (W.push || 1)).toFixed(4), sp: +((.42 + .5 * d) * (W.sp || 1) * (T.includes('ink') ? .88 : 1)).toFixed(3), w: +((.165 - .1 * d) / Math.sqrt(hard)).toFixed(4), hit: .072, slip: +(.045 + .09 * d).toFixed(3), tps: +(2.8 + 3.6 * d + (W.tps || 0)).toFixed(2), n: 2, every: Math.round(((W.does === 'locks' ? 6.5 : 13) - 2 * d) * SEC) };
}
/** The club: five rooms with five matches each. [who, how hard, extra tricks, falls to win] */
const TOUR = [
  ['hazel', 0], ['truffle', .06], ['fidget', .1], ['hazel', .2], ['truffle', .24, [], 2],
  ['pinch', .2], ['bruna', .24], ['fidget', .32], ['pinch', .36], ['bruna', .4, [], 2],
  ['daisy', .3], ['bram', .34], ['hazel', .46, ['wander']], ['daisy', .46], ['bram', .5, [], 2],
  ['blot', .4], ['snap', .46], ['truffle', .56, ['shove']], ['blot', .56], ['snap', .62, ['turn'], 2],
  ['daisy', .62, ['wander']], ['bruna', .66, ['jolt']], ['pinch', .72, ['red']], ['bram', .76, ['ink']], ['granny', .84, ['red', 'shove', 'turn'], 2]
], LAST = TOUR.length, ROOMS = ['The garden shed', 'The harbor bar', 'The mountain hut', 'The night market', 'The golden hall'];
const MORE = { wander: 'The green parts wander, too.', turn: 'And the marker turns around after every push.', red: 'And stay off the red parts.', shove: 'Tap the blue part in time when a shove is coming.', ink: 'And there\'s ink on the ring.', jolt: 'And the marker goes slow, then fast.' };
const LV = {
  easy: { name: 'Easy', d: .14, info: 'A slow marker and wide green parts', head: 'Quick match, best of three' }, medium: { name: 'Medium', d: .38, tr: 1, info: 'Everybody has a trick up their sleeve' }, hard: { name: 'Hard', d: .6, tr: 1, info: 'A quick marker, small green parts' }, expert: { name: 'Expert', d: .78, tr: 2, info: 'Two tricks at once' }, master: { name: 'Master', d: .95, tr: 3, info: 'Three tricks, and a very strong arm' },
  line: { name: 'The long line', endless: true, info: 'One after another, until your hand hits the table', head: 'For a record' }, dash: { name: 'Quick fingers', dash: 10, info: 'How often can you tap in ten seconds?' },
  duo: { name: 'Two players', duo: 'ring', info: 'Both at once, a ring for each of you', head: 'Together, on one screen' }, d2: { name: 'Two players, quick fingers', duo: 'dash', info: 'Nothing but tapping' }
};
const rnd = s => { s.r = Math.imul(s.r ^ s.r >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; let t = Math.imul(s.r ^ s.r >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };
function make(r, level, breathe, num) {
  const V = LV[level], seed = int(r, 1e9), names = NAMES.slice(0, 9);
  if (level === 'tour') { const [who, d, more, falls] = TOUR[near(num, 1, LAST) - 1]; return { seed, falls: falls || 1, F: [foe(who, d, more)], room: Math.floor((near(num, 1, LAST) - 1) / 5), ...(num > 1 ? {} : { first: 1 }) }; }
  const room = seed % 5; if (V.dash) return { seed, room, dash: V.dash, falls: 1, F: [{}] }; if (V.duo) return { seed, room, duo: V.duo, falls: 3, F: [{ d: .4, tr: [], push: 0, sp: .52, w: .13, hit: .12, slip: .09, tps: 0, n: 2, every: 9 * SEC }] };
  const tricks = (who, n) => { const own = WHO[who].does; return shuffle(r, TRICKS.filter(t => t !== own)).slice(0, Math.max(0, n - (TRICKS.includes(own) ? 1 : 0))); };
  if (V.endless) { const F = []; let last = ''; for (let i = 0; i < 60; i++) { const who = i % 10 === 9 ? 'granny' : pick(r, names.filter(n => n !== last)), d = Math.min(1.15, .02 + i * .062); last = who; F.push(foe(who, d, tricks(who, i % 10 === 9 ? 2 : i < 5 ? 0 : i < 12 ? 1 : 2))); } return { seed, room, endless: true, falls: 1, F }; }
  const who = pick(r, level === 'easy' ? names.slice(0, 4) : level === 'master' ? NAMES : names); return { seed, room, falls: 2, F: [foe(who, V.d, tricks(who, V.tr || 0))] };
}
const ring = x => ({ x, n: 0, d: 1, heat: 0, Z: [], ow: 0, inks: [] });
function start(p) { const s = { r: p.seed, t: 0, i: 0, ph: 'go', k: 0, a: 0, f: 0, win: [0, 0], low: 0, R: p.duo ? [ring(0), ring(1)] : [ring(0)], c: {}, fx: [], taps: 0, hits: 0, gold: 0, slips: 0, wait: 0, beat: 0 }; fresh(p, s); return s; }
const now = (p, s) => p.F[s.i], sing = (s, k) => { s.c[k] = (s.c[k] || 0) + 1; }, show = (s, k, x = 0, v = 0) => { s.fx.push({ k, x, v, a: 0 }); if (s.fx.length > 14) s.fx.shift(); };
/** Everybody ready for a new round */
function fresh(p, s) {
  Object.assign(s, { ph: 'go', k: 0, a: 0, f: 0, q: .5, next: p.dash || p.duo === 'dash' ? 0 : now(p, s).every, shove: 5 * SEC, blue: null, jog: 1, ends: [0, 0], down: 0 }); if (p.dash || p.duo === 'dash') return;
  for (const R of s.R) { R.n = 0; R.d = 1; R.heat = 0; R.Z = []; R.ow = 0; zones(p, s, R, true); }
}
/** Puts green parts on the ring until there are enough. New ones come up well ahead of the marker. */
function zones(p, s, R, first) {
  const f = now(p, s);
  while (R.Z.length < f.n) {
    let at = 0, best = -1; const ahead = Math.max(.24, f.sp * .5); for (let k = 0; k < 14; k++) { const u = ahead + rnd(s) * (.94 - ahead), q = mod(R.n + R.d * u), gap = Math.min(1, ...R.Z.map(z => Math.abs(mod(q - z.at + .5) - .5))); if (gap > best) { best = gap; at = q; } if (gap > .3) break; }
    const z = { at, w: f.w, age: 0, v: f.tr.includes('wander') ? (rnd(s) < .5 ? -1 : 1) * (.05 + .07 * f.d) : 0 }; if (f.tr.includes('red')) z.red = rnd(s) < .5 ? 1 : -1; if (f.tr.includes('ink') && (first || rnd(s) < .8)) z.ink = 1; R.Z.push(z);
  }
}
/** How fast the marker is going, in turns a second */
const pace = (p, s, R) => { const f = now(p, s); return f.sp * (1 + Math.min(.4, R.heat * .035)) * (f.tr.includes('jolt') ? s.jog : 1); };
/** Where the marker is on a part: 0 in the middle, 1 at its edge. A tap that's a hair late or early still counts. */
const off = (p, s, R, at, w) => Math.max(0, Math.abs(mod(R.n - at + .5) - .5) - pace(p, s, R) * .012) / (w / 2);
const under = (p, s, R) => { let b = null; for (const z of R.Z) { const o = off(p, s, R, z.at, z.w); if (o <= 1 && (!b || o < b.o)) b = { z, o }; } return b; }, REDW = .62;
/** A tap. x = whose, in a game for two. */
function tap(p, s, x = 0) {
  if (s.ph === 'go' || s.ph === 'fell' || s.ph === 'over') return false; const side = x ? -1 : 1; s.taps++;
  if (p.dash) { if (s.ph === 'dash' && !s.beat) s.beat = 1; s.f += .09; sing(s, 'tug'); return true; }
  if (s.ph === 'dash') { s.f += side * .021; s.two = s.two || [0, 0]; s.two[x]++; sing(s, 'tug'); return true; }
  if (s.ph === 'lock') { if (s.held) return false; s.q = near(s.q + side * NOTE, 0, 1); sing(s, 'tug'); return true; }
  if (s.wait > 0) return false; const R = s.R[x], f = now(p, s); if (!x && s.blue && !p.duo && off(p, s, R, s.blue.at, s.blue.w) <= 1) { s.blue = null; s.f += .1; R.heat++; sing(s, 'block'); show(s, 'block', x); return true; }
  const b = under(p, s, R); if (b) {
    const gold = b.o <= .32, v = f.hit * (gold ? 2 : 1) * (1 + Math.min(.5, R.heat * .05)); s.f += side * v; R.heat++; s.hits++; if (gold) s.gold++; R.Z = R.Z.filter(z => z !== b.z); if (f.tr.includes('turn')) R.d = -R.d; zones(p, s, R); sing(s, gold ? 'gold' : 'hit'); show(s, gold ? 'gold' : 'hit', x, R.heat); return true;
  }
  const red = R.Z.find(z => z.red && off(p, s, R, mod(z.at + z.red * z.w * (1 + REDW) / 2), z.w * REDW) <= 1); s.f -= side * f.slip * (red ? 1.8 : 1); R.heat = 0; R.ow = 24; s.slips++; sing(s, red ? 'red' : 'slip'); show(s, red ? 'red' : 'slip', x); return true;
}
/** Hands locked: tap fast. why = 1 when they're nearly down, -1 when you are, 0 in between. */
function lock(p, s, why) { Object.assign(s, { ph: 'lock', k: 0, q: .5, why, blue: null }); sing(s, 'lock'); }
/** Both sides pull: how many taps a second it takes to hold on. Everybody gets tired at the edge of the table. */
const need = (p, s) => { const f = now(p, s); return Math.max(1.5, f.tps + (s.why < 0 ? .3 * s.ends[1] : -.3 * s.ends[0])); };
function fall(p, s, side) { s.a = side; s.f = 0; s.ph = 'fell'; s.k = 0; s.down = side; s.win[side > 0 ? 0 : 1]++; s.blue = null; sing(s, side > 0 || p.duo ? 'bang' : 'ouch'); show(s, 'bang', 0, side); }
function tick(p, s) {
  s.t++; for (const e of s.fx) e.a++; if (s.fx.some(e => e.a > 70)) s.fx = s.fx.filter(e => e.a <= 70); for (const R of s.R) if (R.ow) R.ow--;
  if (s.ph === 'go') { if (++s.k >= GO) { s.ph = p.dash || p.duo === 'dash' ? 'dash' : 'play'; s.k = 0; s.wait = 0; sing(s, 'go'); } return; }
  if (s.ph === 'over') { s.k++; return; }
  if (s.ph === 'fell') { s.k++; if (s.k < FALL) return; if (s.win[0] >= p.falls || s.win[1] >= p.falls) { if (p.endless && s.down > 0 && s.i + 1 < p.F.length) { s.i++; s.win = [0, 0]; return fresh(p, s); } s.ph = 'over'; s.k = 0; return; } return fresh(p, s); }
  const ease = s.f * .14; s.f *= .86; s.a = near(s.a + ease, -1, 1);
  if (s.ph === 'dash') { if (p.dash) { s.a = near(s.a - .002 - .012 * s.a, 0, .9); if (s.beat && ++s.beat > p.dash * SEC) { s.ph = 'over'; s.k = 0; s.down = 1; sing(s, 'bang'); } } else if (Math.abs(s.a) >= 1) fall(p, s, Math.sign(s.a)); return; }
  const f = now(p, s);
  if (s.ph === 'lock') {
    s.k++; if (s.held) s.q = near(s.q + (need(p, s) + HOLD) * NOTE / SEC, 0, 1); if (s.k > WARN && !p.duo) s.q = near(s.q - need(p, s) * NOTE / SEC, 0, 1);
    if (s.q > 0 && s.q < 1 && s.k < WARN + LOCK) return; const good = s.q >= .5; s.ph = 'play'; s.wait = REST; s.next = f.every; s.held = 0; for (const R of s.R) { R.Z = []; zones(p, s, R); }
    const side = good ? 1 : -1; if (s.why === side) return fall(p, s, side); if (s.why) { s.ends[side > 0 ? 1 : 0]++; s.f = (s.why > 0 ? .35 : -.4) - s.a; s.f = s.f || 0; sing(s, good ? 'saved' : 'back'); show(s, good ? 'saved' : 'back'); } else { s.f = side * .34; sing(s, good ? 'saved' : 'back'); show(s, good ? 'won' : 'back'); } return;
  }
  // round the ring
  s.a = near(s.a - (s.wait > 0 ? 0 : f.push / SEC), -1, 1); if (!p.duo && s.a < s.low) s.low = s.a; if (s.wait > 0) { s.wait--; return; }
  if (f.tr.includes('jolt')) { if (!(s.jk > 0)) { s.jk = 50 + rnd(s) * 70 | 0; s.jog = s.jog > 1 ? .62 : 1.38; } s.jk--; }
  for (const R of s.R) { R.n = mod(R.n + R.d * pace(p, s, R) / SEC); for (const z of R.Z) { z.age++; z.at = mod(z.at + z.v / SEC); } if (R.Z.length > 1 && f.tr.includes('wander')) { const [u, v] = R.Z, g = mod(v.at - u.at + .5) - .5; if (Math.abs(g) < f.w * 1.7) { u.v = -Math.sign(g) * Math.abs(u.v); v.v = Math.sign(g) * Math.abs(v.v); } } }
  if (f.tr.includes('shove')) { const R = s.R[0]; if (s.blue) { if (--s.blue.left <= 0) { s.blue = null; s.f -= .2 + .1 * f.d; R.heat = 0; sing(s, 'shove'); show(s, 'shove'); } } else if (--s.shove <= 0) { s.shove = (6.5 - 1.5 * f.d) * SEC | 0; const turn = SEC / pace(p, s, R); let at = 0; for (let k = 0; k < 12; k++) { at = mod(R.n + R.d * (.42 + rnd(s) * .3)); if (R.Z.every(z => Math.abs(mod(at - z.at + .5) - .5) > f.w * 1.4)) break; } s.blue = { at, w: f.w * 1.25, left: turn * .98 | 0, all: turn * .98 | 0 }; sing(s, 'warn'); } }
  if (s.a >= EDGE) lock(p, s, 1); else if (s.a <= -EDGE) lock(p, s, -1); else if (--s.next <= 0) lock(p, s, 0);
}
const beaten = (p, s) => s.i + (s.down > 0 && (s.ph === 'over' || s.ph === 'fell') ? 1 : 0);
const won = (p, s) => s.ph === 'over' && s.k > (p.dash ? 50 : 6) && (!!p.dash || !!p.duo || s.win[0] >= p.falls && !(p.endless && s.i + 1 < p.F.length));
const lost = (p, s) => s.ph === 'over' && s.k > 6 && !p.dash && !p.duo && s.win[1] >= p.falls && (p.endless ? beaten(p, s) ? `${many(beaten(p, s), 'arm')} down before yours.` : `${WHO[now(p, s).who].name} was too strong this time.` : `${WHO[now(p, s).who].name} wins this one${p.falls > 1 ? `, ${s.win[1]} to ${s.win[0]}` : ''}.`);
/** Three stars when your arm never leaned far your way, two when it wasn't about to go down */
const rated = (p, s) => (s.win[1] ? 1 : s.low > -.3 ? 3 : s.low > -.65 ? 2 : 1);
/* ---------- Who's who. A head is about 2 wide around 0 0, and every mood is drawn once and then copied. ---------- */
const FUR = {
  hazel: ['#b98a5e', '#94683f', '#f6e6d0', '#4f86c9'], truffle: ['#f0a3a0', '#c97473', '#ffd3cc', '#6b8f3c'], fidget: ['#cf6a2c', '#9d4a19', '#ffe5c2', '#3b7f79'], pinch: ['#e2493b', '#a92b26', '#ffb59a', '#e2493b'], daisy: ['#34313c', '#1f1d26', '#fbf8ff', '#a45bc4'],
  bram: ['#ece2cf', '#bfae90', '#fffaf0', '#a8413a'], blot: ['#8a62c4', '#62409a', '#cdb2f0', '#2f5fa8'], snap: ['#5b9c48', '#3c7130', '#cfe6a0', '#d68b2b'], bruna: ['#7c4e2c', '#56331a', '#d9b48a', '#c44a3d'], granny: ['#9aa3b5', '#6f788c', '#c6cddb', '#7a4d93'],
  panda: ['#2c2a33', '#17161c', '#ffffff', '#d6453c'], red: ['#c5532a', '#8f3515', '#ffe9d2', '#2f7bb0']
}, INK = '#221c2b', WHITE = '#fffdf8';
const blob = (c, col, x, y, a, b = a, turn = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.fill(); }, line = (c, col, w, ...P) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(P[0], P[1]); if (P.length === 4) c.lineTo(P[2], P[3]); else c.quadraticCurveTo(P[2], P[3], P[4], P[5]); c.stroke(); };
const shape = (c, col, d) => { c.fillStyle = col; c.fill(path(d)); }, box = (c, col, x, y, w, h, r) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
/** Moods: calm, strain (pulling hard), worry, smug, ow, ha */
function eyes(c, dx, y, r, mood, lid, more = {}) {
  for (const q of [-1, 1]) {
    const x = q * dx;
    if (mood === 'strain' || mood === 'ow') { c.strokeStyle = more.ink || INK; c.lineWidth = r * .38; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - q * r * -.7, y - r * .6); c.lineTo(x - q * r * .55, y); c.lineTo(x - q * r * -.7, y + r * .6); c.stroke(); }
    else if (mood === 'ha') { c.strokeStyle = more.ink || INK; c.lineWidth = r * .38; c.beginPath(); c.arc(x, y + r * .35, r * .75, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else {
      blob(c, more.white || WHITE, x, y, r, r * 1.08); const p = mood === 'worry' ? .4 : .56, px = x + (mood === 'worry' ? 0 : -q * r * .12), py = y + (mood === 'worry' ? r * .1 : r * .12); if (more.flat) blob(c, INK, px, py, r * .62, r * .26); else blob(c, INK, px, py, r * p); blob(c, WHITE, px + r * .2, py - r * .22, r * .17);
      if (mood === 'smug') { c.fillStyle = lid; c.beginPath(); c.ellipse(x, y, r * 1.08, r * 1.16, 0, Math.PI, TAU); c.fill(); line(c, more.ink || INK, r * .16, x - r * 1.02, y, x + r * 1.02, y); }
    }
    const by = y - r * (mood === 'worry' ? 1.75 : 1.5), slope = mood === 'worry' ? .55 : mood === 'strain' ? -.6 : mood === 'ow' ? .4 : mood === 'smug' ? (q > 0 ? .5 : -.1) : -.05; if (!more.bald) line(c, more.brow || INK, r * .3, x + q * r * .95, by + r * slope * .6, x - q * r * .85, by - r * slope * .6);
  }
}
function mouth(c, x, y, w, mood) {
  if (mood === 'strain') { box(c, INK, x - w * .62, y - w * .24, w * 1.24, w * .5, w * .16); box(c, WHITE, x - w * .54, y - w * .17, w * 1.08, w * .36, w * .1); c.strokeStyle = INK; c.lineWidth = w * .05; c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(x + k * w * .27, y - w * .17); c.lineTo(x + k * w * .27, y + w * .19); } c.moveTo(x - w * .54, y); c.lineTo(x + w * .54, y); c.stroke(); }
  else if (mood === 'worry') { c.strokeStyle = INK; c.lineWidth = w * .13; c.beginPath(); c.moveTo(x - w * .5, y + w * .06); c.bezierCurveTo(x - w * .25, y - w * .25, x - w * .1, y + w * .3, x + w * .1, y); c.bezierCurveTo(x + w * .25, y - w * .2, x + w * .4, y + w * .1, x + w * .5, y); c.stroke(); }
  else if (mood === 'smug') line(c, INK, w * .13, x - w * .4, y + w * .05, x + w * .15, y + w * .2, x + w * .52, y - w * .16);
  else if (mood === 'ow') { blob(c, INK, x, y + w * .05, w * .34, w * .4); blob(c, '#e8606a', x, y + w * .25, w * .22, w * .16); }
  else if (mood === 'ha') { c.fillStyle = INK; c.beginPath(); c.arc(x, y - w * .12, w * .56, 0, Math.PI); c.closePath(); c.fill(); c.save(); c.clip(); blob(c, '#e8606a', x, y + w * .42, w * .34, w * .22); box(c, WHITE, x - w * .5, y - w * .16, w, w * .13, .01); c.restore(); }
  else line(c, INK, w * .12, x - w * .36, y, x, y + w * .26, x + w * .36, y);
}
const HEAD = {
  hazel(c, m) { const [f, d, l] = FUR.hazel, low = m === 'worry' || m === 'ow' ? .55 : m === 'strain' ? .25 : .1; for (const q of [-1, 1]) { c.save(); c.translate(q * .42, -.72); c.rotate(q * low); blob(c, f, 0, -.85, .3, .98); blob(c, '#eab4a4', 0, -.8, .15, .76); blob(c, d, 0, -1.68, .16, .14); c.restore(); } blob(c, f, 0, 0, 1, .95); blob(c, l, -.32, .42, .42, .36); blob(c, l, .32, .42, .42, .36); eyes(c, .42, -.12, .25, m, f); blob(c, '#d9726e', 0, .26, .13, .09); if (m !== 'strain' && m !== 'ow') { box(c, WHITE, -.13, .5, .12, .24, .04); box(c, WHITE, .01, .5, .12, .24, .04); } mouth(c, 0, .5, .5, m); for (const q of [-1, 1]) for (const k of [-.08, .1]) line(c, 'rgba(34,28,43,.4)', .025, q * .5, .4 + k, q * 1.1, .34 + k * 2.2); },
  truffle(c, m) { const [f, d, l] = FUR.truffle; for (const q of [-1, 1]) { c.fillStyle = d; c.beginPath(); c.moveTo(q * .3, -.8); c.lineTo(q * .95, -1.35); c.quadraticCurveTo(q * 1.28, -.75, q * .85, -.3); c.fill(); c.fillStyle = f; c.beginPath(); c.moveTo(q * .4, -.76); c.lineTo(q * .9, -1.12); c.quadraticCurveTo(q * 1.05, -.75, q * .8, -.42); c.fill(); } blob(c, f, 0, .02, 1.1, 1); for (const k of [-.2, 0, .2]) line(c, '#8a4a40', .1, k * .6, -.88, k * 1.2, -1.1, k * 1.7, -1.32); eyes(c, .46, -.24, .22, m, f); mouth(c, 0, .72, .58, m); blob(c, d, 0, .3, .46, .34); blob(c, l, 0, .27, .42, .3); blob(c, '#a4504e', -.15, .28, .07, .12); blob(c, '#a4504e', .15, .28, .07, .12); for (const q of [-1, 1]) { c.fillStyle = WHITE; c.beginPath(); c.moveTo(q * .46, .74); c.quadraticCurveTo(q * .7, .7, q * .66, .4); c.quadraticCurveTo(q * .56, .55, q * .36, .62); c.fill(); } },
  fidget(c, m) { const [f, d, l] = FUR.fidget; for (const q of [-1, 1]) { c.fillStyle = f; c.beginPath(); c.moveTo(q * .3, -.72); c.quadraticCurveTo(q * .6, -1.75, q * .86, -1.6); c.quadraticCurveTo(q * 1.1, -.9, q * .88, -.4); c.fill(); shape(c, d, `M${q * .72} -1.4L${q * .92} -1.95L${q * .94} -1.38z`); c.fillStyle = '#eab4a4'; c.beginPath(); c.moveTo(q * .52, -.8); c.quadraticCurveTo(q * .68, -1.3, q * .8, -1.24); c.quadraticCurveTo(q * .9, -.9, q * .78, -.6); c.fill(); } blob(c, f, 0, 0, 1, .92); blob(c, l, -.42, .3, .46, .42); blob(c, l, .42, .3, .46, .42); blob(c, l, 0, .5, .4, .34); eyes(c, .44, -.14, .28, m, f); blob(c, '#7a3514', 0, .24, .12, .09); if (m === 'calm' || m === 'smug') box(c, WHITE, -.1, .48, .2, .22, .04); mouth(c, 0, .48, .46, m); },
  pinch(c, m) { const [f, d, l] = FUR.pinch, dip = m === 'ow' || m === 'worry' ? .18 : 0; for (const q of [-1, 1]) line(c, d, .2, q * .4, -.3, q * .5, -.8, q * .52, -1.05 + dip); blob(c, d, 0, .18, 1.32, .82); blob(c, f, 0, .1, 1.3, .8); for (const [x, y, r] of [[-.8, -.18, .13], [.85, -.12, .1], [0, -.45, .12], [-.95, .2, .08], [.98, .25, .11]]) blob(c, l, x, y, r); c.save(); c.translate(0, -1.12 + dip); if ('strain ow ha'.includes(m)) for (const q of [-1, 1]) blob(c, f, q * .52, 0, .33); eyes(c, .52, 0, .31, m, f, { bald: true }); c.restore(); mouth(c, 0, .3, .72, m); },
  daisy(c, m) { const [f, d, l] = FUR.daisy; for (const q of [-1, 1]) { blob(c, f, q * .74, -.72, .32); blob(c, '#6b6577', q * .74, -.7, .17); } blob(c, f, 0, 0, 1, .95); c.fillStyle = l; c.beginPath(); c.moveTo(-.2, -.95); c.quadraticCurveTo(0, -1.15, .2, -.95); c.quadraticCurveTo(.13, -.4, .06, .1); c.lineTo(-.06, .1); c.quadraticCurveTo(-.13, -.4, -.2, -.95); c.fill(); blob(c, l, 0, .46, .5, .36); eyes(c, .42, -.1, .25, m, f, { ink: 'strain ow ha'.includes(m) ? WHITE : INK, brow: '#8c859c' }); blob(c, '#e58fa6', 0, .24, .13, .1); mouth(c, 0, .54, .46, m); for (let k = 0; k < 7; k++) { const a = k * TAU / 7; blob(c, '#fff', .78 + Math.cos(a) * .19, -.95 + Math.sin(a) * .19, .13); } blob(c, '#ffc62e', .78, -.95, .12); },
  bram(c, m) { const [f, d, l] = FUR.bram; for (const q of [-1, 1]) { c.strokeStyle = '#8d7a5c'; c.lineWidth = .34; c.beginPath(); c.moveTo(q * .35, -.72); c.bezierCurveTo(q * .5, -1.6, q * 1.35, -1.7, q * 1.42, -.9); c.stroke(); c.strokeStyle = '#b3a07e'; c.lineWidth = .1; c.beginPath(); c.moveTo(q * .42, -.9); c.bezierCurveTo(q * .6, -1.5, q * 1.2, -1.55, q * 1.33, -1); c.stroke(); c.save(); c.translate(q * .85, -.25); c.rotate(q * .35); blob(c, d, q * .28, 0, .4, .17); blob(c, '#e5b8a8', q * .28, .02, .26, .09); c.restore(); } shape(c, d, 'M-.3 .9Q-.2 1.75 .05 1.85Q.25 1.4 .3 .9z'); blob(c, f, 0, 0, .86, 1); blob(c, l, 0, .52, .56, .46); blob(c, d, 0, -.78, .34, .2); blob(c, d, -.12, -.66, .22, .16); eyes(c, .4, -.18, .24, m, f, { flat: true, white: '#f2c14e' }); blob(c, '#5b4a45', -.12, .36, .06, .045); blob(c, '#5b4a45', .12, .36, .06, .045); mouth(c, 0, .62, .5, m); },
  blot(c, m) { const [f, d, l] = FUR.blot; blob(c, d, 0, -.32, 1.16, 1.22); blob(c, f, 0, -.38, 1.12, 1.18); for (const [x, y, r] of [[-.62, -1, .15], [.5, -1.15, .1], [.8, -.75, .13], [-.88, -.5, .09]]) blob(c, l, x, y, r); eyes(c, .42, -.12, .32, m, f, { bald: m === 'calm' }); mouth(c, 0, .44, .5, m); c.save(); c.rotate(-.16); box(c, WHITE, -.72, -1.72, 1.44, .34, .1); shape(c, WHITE, 'M-.62 -1.7Q-.7 -2.12 0 -2.14Q.7 -2.12 .62 -1.7z'); box(c, '#2f5fa8', -.72, -1.62, 1.44, .1, .02); c.restore(); },
  snap(c, m) { const [f, d, l] = FUR.snap; for (const q of [-1, 1]) blob(c, f, q * .52, -.72, .42); blob(c, f, 0, -.12, 1.02, .72); const open = m === 'ha' || m === 'ow' ? .34 : 0; if (open) { box(c, '#7a2230', -.86, .3, 1.72, .5 + open, .3); blob(c, '#e8606a', 0, .72 + open * .4, .5, .2); } box(c, l, -.84, .52 + open, 1.68, .34, .17); box(c, f, -.98, -.02, 1.96, .62, .3); blob(c, d, -.3, .08, .09, .06); blob(c, d, .3, .08, .09, .06); c.fillStyle = WHITE; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * .25 - .1, .56); c.lineTo(k * .25 + .1, .56); c.lineTo(k * .25, .56 + (m === 'strain' ? .24 : .19)); c.fill(); } if (m === 'worry') blob(c, '#bfe6ff', .92, -.5, .1, .16); eyes(c, .52, -.76, .27, m, f, { brow: d }); for (const [x, y] of [[-.2, -.35], [.22, -.3], [0, -.48]]) blob(c, d, x, y, .06); },
  bruna(c, m) { const [f, d, l] = FUR.bruna; for (const q of [-1, 1]) { blob(c, f, q * .82, -.78, .4); blob(c, l, q * .82, -.76, .22); } blob(c, f, 0, 0, 1.14, 1.04); blob(c, l, 0, .42, .56, .46); eyes(c, .46, -.2, .23, m, f); blob(c, INK, 0, .2, .2, .14); blob(c, 'rgba(255,255,255,.5)', -.05, .15, .06, .03); mouth(c, 0, .54, .5, m); },
  granny(c, m) { const [f, d, l] = FUR.granny; for (const q of [-1, 1]) { blob(c, d, q * 1.28, -.1, .78, .98, q * .12); blob(c, '#d7a9b4', q * 1.3, -.06, .52, .72, q * .12); } blob(c, '#eceff5', 0, -1.18, .42, .36); blob(c, '#eceff5', 0, -.86, .86, .34); blob(c, f, 0, -.05, 1.02, 1); for (const q of [-1, 1]) { c.fillStyle = WHITE; c.beginPath(); c.moveTo(q * .34, .42); c.quadraticCurveTo(q * .72, .95, q * .98, .86); c.quadraticCurveTo(q * .72, .6, q * .62, .32); c.fill(); } eyes(c, .46, -.2, .23, m, f, { brow: '#dfe4ee' }); c.strokeStyle = '#d9a72e'; c.lineWidth = .07; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * .46, -.18, .37, 0, 7); c.stroke(); } line(c, '#d9a72e', .07, -.09, -.2, .09, -.2); c.strokeStyle = d; c.lineWidth = .46; const up = m === 'ha' || m === 'ow'; c.beginPath(); c.moveTo(0, .2); if (up) c.bezierCurveTo(.05, .9, .75, 1.1, .95, .35); else c.bezierCurveTo(0, .8, .05, 1.3, .42, 1.42); c.stroke(); c.strokeStyle = f; c.lineWidth = .38; c.stroke(); c.strokeStyle = d; c.lineWidth = .05; for (const y of [.42, .62, .82]) { c.beginPath(); c.moveTo(-.13 + (up ? (y - .4) * .5 : 0), y); c.lineTo(.17 + (up ? (y - .4) * .7 : 0), y); c.stroke(); } if (m === 'strain') mouth(c, -.32, .72, .34, m); },
  panda(c, m) { const [f, , l, band] = FUR.panda; for (const q of [-1, 1]) blob(c, f, q * .8, -.78, .38); blob(c, l, 0, 0, 1.12, 1); for (const q of [-1, 1]) blob(c, f, q * .46, -.1, .32, .4, q * .45); eyes(c, .43, -.12, .2, m, f, { bald: true, ink: 'strain ow ha'.includes(m) ? WHITE : INK }); blob(c, f, 0, .24, .16, .11); mouth(c, 0, .5, .46, m); c.fillStyle = band; c.beginPath(); c.moveTo(-1.02, -.42); c.quadraticCurveTo(0, -.95, 1.02, -.42); c.lineTo(.94, -.62); c.quadraticCurveTo(0, -1.18, -.94, -.62); c.fill(); },
  red(c, m) { const [f, d, l, band] = FUR.red; for (const q of [-1, 1]) { c.fillStyle = l; c.beginPath(); c.moveTo(q * .35, -.75); c.lineTo(q * .95, -1.4); c.quadraticCurveTo(q * 1.2, -.8, q * .9, -.3); c.fill(); c.fillStyle = d; c.beginPath(); c.moveTo(q * .48, -.72); c.lineTo(q * .9, -1.12); c.quadraticCurveTo(q * 1, -.75, q * .82, -.45); c.fill(); } blob(c, f, 0, 0, 1.08, .95); for (const q of [-1, 1]) { blob(c, l, q * .68, .16, .34, .36); blob(c, l, q * .42, -.44, .19, .12); } blob(c, l, 0, .42, .44, .34); eyes(c, .42, -.12, .21, m, f, { bald: true }); blob(c, INK, 0, .24, .14, .1); mouth(c, 0, .5, .42, m); c.fillStyle = band; c.beginPath(); c.moveTo(-.98, -.46); c.quadraticCurveTo(0, -.98, .98, -.46); c.lineTo(.9, -.66); c.quadraticCurveTo(0, -1.2, -.9, -.66); c.fill(); }
};
const head = (c, who, mood, x, y, z, turn = 0) => sprite(c, `bp${who}${mood}`, [-2.2, -2.8, 4.4, 4.8], x, y, z, k => HEAD[who](k, mood), false, turn);
/** Shoulders and chest, with 0 0 in the middle of the neck */
const chest = (c, who, x, y, z) => sprite(c, 'bpbody' + who, [-2.4, -.6, 4.8, 4.6], x, y, z, k => {
  const [f, d, l, shirt] = FUR[who]; if (who === 'fidget') { k.save(); k.translate(1.25, 1); k.scale(1, 1); k.restore(); }
  if (who === 'blot') { for (const q of [-1, 1]) { k.strokeStyle = d; k.lineWidth = .6; k.beginPath(); k.moveTo(q * .5, .3); k.bezierCurveTo(q * 1.6, .6, q * 1.9, 1.8, q * 1.5, 3.4); k.stroke(); } blob(k, f, 0, 1.6, 1.25, 1.9); return; }
  if (who === 'pinch') { blob(k, d, 0, 1.5, 1.5, 1.6); blob(k, f, 0, 1.4, 1.45, 1.5); for (const y of [.8, 1.3, 1.8]) line(k, d, .06, -1, y, 0, y + .25, 1, y); return; }
  k.fillStyle = f; k.beginPath(); k.moveTo(-.55, -.3); k.bezierCurveTo(-1.5, 0, -2.15, .4, -2.2, 1.7); k.lineTo(-2.1, 3.9); k.lineTo(2.1, 3.9); k.lineTo(2.2, 1.7); k.bezierCurveTo(2.15, .4, 1.5, 0, .55, -.3); k.fill();
  k.fillStyle = shirt; k.beginPath(); k.moveTo(-.95, -.05); k.quadraticCurveTo(-.7, .9, 0, .95); k.quadraticCurveTo(.7, .9, .95, -.05); k.lineTo(1.45, .2); k.quadraticCurveTo(1.35, 1.2, 1.7, 2.1); k.lineTo(1.7, 3.9); k.lineTo(-1.7, 3.9); k.lineTo(-1.7, 2.1); k.quadraticCurveTo(-1.35, 1.2, -1.45, .2); k.fill();
  if (who === 'granny') { for (let i = 0; i < 9; i++) blob(k, '#e7c9f2', -1.6 + i * .4, 1.35 + Math.abs(i - 4) * -.06 + .2, .1); } else if (who === 'bram') box(k, '#fff', -.09, 1.1, .18, 2.8, .05); else if (who === 'truffle') { for (const q of [-.85, .85]) box(k, '#4c6a27', q - .14, .3, .28, 3.6, .1); } else if (who === 'snap') { k.fillStyle = 'rgba(255,255,255,.55)'; for (const y of [1.5, 2.2, 2.9]) k.fillRect(-1.7, y, 3.4, .2); }
});
/** An arm from elbow to hand. It's thickest just above the elbow. */
function limb(c, col, dark, x0, y0, x1, y1, w0, w1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, bx = x0 + dx * .3, by = y0 + dy * .3; for (const [q, k] of [[dark, .07], [col, 0]]) { c.fillStyle = q; c.beginPath(); c.arc(x0, y0, w0 * .8 + k, 0, 7); c.fill(); c.beginPath(); c.moveTo(x0 + nx * (w0 * .8 + k), y0 + ny * (w0 * .8 + k)); c.quadraticCurveTo(bx + nx * (w0 * 1.25 + k), by + ny * (w0 * 1.25 + k), x1 + nx * (w1 + k), y1 + ny * (w1 + k)); c.lineTo(x1 - nx * (w1 + k), y1 - ny * (w1 + k)); c.quadraticCurveTo(bx - nx * (w0 * 1.25 + k), by - ny * (w0 * 1.25 + k), x0 - nx * (w0 * .8 + k), y0 - ny * (w0 * .8 + k)); c.fill(); }
}
/** Two hands that hold on to each other. near_ = whose is in front. */
const clasp = (c, back, front, x, y, z, turn) => {
  sprite(c, 'bpfar' + back, [-1.1, -1.1, 2.2, 2.2], x, y, z, k => { const [f, d] = FUR[back]; if (back === 'pinch') { blob(k, d, -.05, -.05, .84); blob(k, f, -.05, -.08, .78); k.fillStyle = d; k.beginPath(); k.moveTo(-.1, -.2); k.lineTo(.5, -1); k.lineTo(-.4, -1.02); k.fill(); return; } blob(k, d, -.08, -.1, .8, .76); blob(k, f, -.08, -.12, .74, .7); if (back === 'blot') { for (let i = 0; i < 4; i++) blob(k, '#cdb2f0', -.5 + i * .28, -.55 + Math.abs(i - 1.5) * .06, .1); } else { k.save(); k.rotate(-.5); blob(k, d, -.2, -.7, .24, .36); blob(k, f, -.2, -.7, .19, .31); k.restore(); } }, false, turn);
  sprite(c, 'bpnear' + front, [-1.1, -1.1, 2.2, 2.2], x, y, z, k => { const [f, d] = FUR[front], rim = front === 'panda' ? '#56525f' : d; for (let i = 0; i < 4; i++) { k.save(); k.translate(-.42 + i * .26, -.22 + Math.abs(i - 1.3) * .05); blob(k, rim, 0, 0, .185, .34); blob(k, f, 0, 0, .15, .305); k.restore(); } blob(k, rim, .06, .3, .62, .46); blob(k, f, .06, .32, .59, .43); }, false, turn);
};
/* ---------- The club ---------- */
const LOOK = [['#e9c98f', '#d3ab69', '#8a5a2c', '#fff4d6'], ['#3d5f86', '#2d486b', '#6d4a30', '#ffdf9a'], ['#8a4b35', '#6f3826', '#4c2d1c', '#ffd28a'], ['#46306f', '#352255', '#7a3d5c', '#ff9d5c'], ['#c9962f', '#a87619', '#7a2a2a', '#fff0b8']]; // wall, planks, table, lamps
/** The back wall, with lamps and a row of guests looking on. top = extra room above. */
function scene(c, W, H, top, room) {
  const [wall, plank, , lamp] = LOOK[room], cx = W / 2, floor = top + 8.6; const g = c.createLinearGradient(0, 0, 0, floor); g.addColorStop(0, plank); g.addColorStop(.6, wall); g.addColorStop(1, plank); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.09)'; for (let x = cx % 1.5 - 1.5; x < W; x += 1.5) c.fillRect(x, 0, .06, floor);
  if (room === 1) { box(c, '#1d3350', cx - 3.9, top + 1.4, 7.8, 3.4, .2); box(c, '#5b86b5', cx - 3.7, top + 1.6, 7.4, 3, .1); blob(c, '#ffe9b0', cx + 2.5, top + 2.5, .5); c.fillStyle = '#2f5f8f'; c.fillRect(cx - 3.7, top + 3.7, 7.4, .9); box(c, '#1d3350', cx - .08, top + 1.4, .16, 3.4, 0); }
  else if (room === 2) { box(c, '#4c2d1c', cx - 4.2, top + 1.2, 2, 2.6, .15); box(c, '#dfeaf6', cx - 4.05, top + 1.35, 1.7, 2.3, .1); shape(c, '#9fb7d4', `M${cx - 4.05} ${top + 3.65}l.6 -1.1l.4 .5l.45 -.8l.25 1.4z`); box(c, '#4c2d1c', cx + 2.2, top + 1.2, 2, 2.6, .15); box(c, '#dfeaf6', cx + 2.35, top + 1.35, 1.7, 2.3, .1); shape(c, '#9fb7d4', `M${cx + 2.35} ${top + 3.65}l.5 -.9l.4 .4l.5 -1l.3 1.5z`); }
  else if (room === 0) { for (const [x, y, k] of [[-3.6, 1.7, 0], [3.5, 1.6, 1], [-3.3, 3.1, 2]]) { if (k === 0) { box(c, '#8a5a2c', cx + x - .06, top + y, .12, 1.8, .05); box(c, '#9aa3b5', cx + x - .4, top + y + 1.5, .8, .5, .08); } else if (k === 1) { box(c, '#8a5a2c', cx + x - .06, top + y, .12, 1.7, .05); for (let i = -2; i <= 2; i++) box(c, '#9aa3b5', cx + x + i * .16 - .03, top + y + 1.55, .07, .5, .02); box(c, '#9aa3b5', cx + x - .4, top + y + 1.5, .8, .1, .02); } } }
  else if (room === 3) for (let i = 0; i < 9; i++) { const x = cx + (i - 4) * 1.25, y = top + 1.1 + Math.sin(i * 1.3) * .18; line(c, 'rgba(0,0,0,.35)', .05, x - .62, top + .75, x, top + .62 + .1, x + .62, top + .75); blob(c, ['#ff7a4d', '#ffc62e', '#ff5c7a'][i % 3], x, y + .2, .34, .4); box(c, '#5a1f3a', x - .14, y - .24, .28, .1, .02); }
  else { for (const q of [-1, 1]) { shape(c, '#8e1f2c', `M${cx + q * 4.9} ${top}L${cx + q * 2.6} ${top}Q${cx + q * 2.9} ${top + 3.2} ${cx + q * 4.9} ${top + 4.6}z`); } blob(c, '#ffe27a', cx, top + .4, 1.3, .16); }
  if (room !== 3) for (const q of W > 13 ? [-1.9, -1, 1, 1.9] : [-1, 1]) { const x = cx + q * 2.75, G = c.createRadialGradient(x, top + .8, .1, x, top + .8, 2.4); G.addColorStop(0, lamp + 'aa'); G.addColorStop(1, lamp + '00'); c.fillStyle = G; c.fillRect(x - 2.4, top - 1.6, 4.8, 4.8); c.fillStyle = '#2a2230'; c.fillRect(x - .03, 0, .06, top + .5); shape(c, '#2a2230', `M${x - .42} ${top + .8}L${x - .14} ${top + .42}H${x + .14}L${x + .42} ${top + .8}z`); blob(c, lamp, x, top + .82, .22, .13); }
}
const crowd = (c, W, y, room) => { const L = ['#5a4a63', '#4b3d55', '#66546e'], r = ZOG.rng(5 + room), cx = W / 2; for (const row of [0, 1]) for (let x = cx % 1.15 - 1.15 + row * .55; x < W + 1; x += 1.15) { const k = int(r, 3), Y = y - .55 + row * .55 + r() * .25, col = L[k]; if (int(r, 2)) for (const q of [-1, 1]) blob(c, col, x + q * .34, Y - .42, .17); else for (const q of [-1, 1]) blob(c, col, x + q * .2, Y - .72, .11, .38, q * .15); blob(c, col, x, Y, .5, .52); box(c, col, x - .62, Y + .35, 1.24, 2.2, .4); blob(c, '#fff', x - .16, Y - .04, .08); blob(c, '#fff', x + .16, Y - .04, .08); blob(c, INK, x - .15, Y - .03, .04); blob(c, INK, x + .17, Y - .03, .04); } };
/** A curved band on a ring. from and to run from 0 to 1, clockwise from the top. */
const arc = (c, col, x, y, r, from, to, w, cap = 'butt') => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.beginPath(); c.arc(x, y, r, (from - .25) * TAU, (to - .25) * TAU); c.stroke(); c.lineCap = 'round'; };
const at = (x, y, r, u) => [x + Math.sin(u * TAU) * r, y - Math.cos(u * TAU) * r], GREEN = '#3fbf62', GOLD = '#ffd23f', RED = '#e8453c', BLUE = '#4aa3ff';

function view(G) {
  const { p } = G, tall = G.tall || 1.4, W = near(13 / tall, 8.9, 26), H = W > 8.9 ? 13 : near(8.9 * tall, 13, 15.6), top = H - 13, cx = W / 2, two = !!p.duo, room = p.room || 0, still = ZOG.still(), hold = G.opt('hold');
  let clock = 0, said = '', begun = G.s.t > 0, sharp = 0, best = 0; const old = p.endless ? G.rec && G.rec.peak || 0 : p.dash ? G.rec && G.rec.dash || 0 : 0;
  const back = ZOG.layer(W, H, c => scene(c, W, H, top, room)), guests = ZOG.layer(W, H, c => crowd(c, W, top + 6.1, room)), desk = ZOG.layer(W, H, c => {
    const [, , wood] = LOOK[room], y = top + (two ? 9.1 : 10.15), rx = Math.min(6.4, W * .62), ry = two ? 1.9 : 2.75; box(c, 'rgba(0,0,0,.28)', cx - 1.1, y + 1, 2.2, H, .2); blob(c, 'rgba(0,0,0,.3)', cx, y + .42, rx, ry); blob(c, wood, cx, y + .3, rx, ry); c.save(); c.beginPath(); c.ellipse(cx, y, rx, ry, 0, 0, 7); c.clip(); c.fillStyle = wood; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.09)'; for (let k = -6; k < 7; k += 2) c.fillRect(cx + k * 1.05, 0, 1.05, H); c.restore(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = .07; c.beginPath(); c.ellipse(cx, y, rx - .16, ry - .12, 0, 0, 7); c.stroke();
    for (const q of [-1, 1]) { const X = cx + q * (two ? 2.35 : 2.55), Y = top + (two ? 8.55 : 10.1), [a, b] = two ? q < 0 ? ['#d6453c', '#f0776a'] : ['#2f7bb0', '#6fb1df'] : q < 0 ? ['#2f8f4c', '#5fc97c'] : ['#a8332d', '#de6a5e']; blob(c, 'rgba(0,0,0,.25)', X, Y + .12, .86, .42); blob(c, a, X, Y, .84, .4); blob(c, b, X, Y - .07, .7, .3); }
  });
  /** Where the hands are: x, y and how far they lean */
  const px = cx, py = top + (two ? 8.3 : 9.95), arm = two ? 2.05 : 2.45, hands = a => { const u = a * 1.36 * (two ? 1 : -1); return [px + Math.sin(u) * arm, py - Math.cos(u) * arm * (two ? .95 : 1), u]; };
  const RINGS = two ? [[cx - Math.min(W * .262, 4.6), top + 10.85, Math.min(1.72, W * .19)], [cx + Math.min(W * .262, 4.6), top + 10.85, Math.min(1.72, W * .19)]] : [[cx, top + 8.55, 3.28]], thick = two ? .5 : .66;
  const mood = (s, a) => s.ph === 'over' || s.ph === 'fell' ? (s.down * a > 0 ? 'ow' : 'ha') : s.ph === 'go' ? 'calm' : s.ph === 'lock' || s.ph === 'dash' ? 'strain' : a * s.a > .42 ? 'worry' : a * s.a < -.35 ? 'smug' : s.R[0].ow || s.fx.some(f => f.a < 16 && f.k !== 'bang') ? 'strain' : 'calm';
  function ringOf(c, s, i) {
    const [x, y, r] = RINGS[i], R = s.R[i], f = now(p, s), busy = s.ph === 'play' || s.ph === 'go', shut = s.wait > 0 || s.ph === 'go'; blob(c, 'rgba(20,14,28,.2)', x, y, r); arc(c, 'rgba(20,14,28,.9)', x, y, r, 0, 1, thick + .2); arc(c, R.ow && Math.floor(R.ow / 4) % 2 ? '#a5423c' : '#4a4058', x, y, r, 0, 1, thick);
    if (s.ph === 'lock') { const g = s.q, pulse = still ? 0 : Math.sin(s.k * .5) * .04; arc(c, '#d9574c', x, y, r, 0, 1, thick); if (!two) { arc(c, GREEN, x, y, r, .5 - g / 2, .5 + g / 2, thick); for (const u of [.25, .75]) { const [a, b] = at(x, y, r - thick * .62, u), [e, h] = at(x, y, r + thick * .62, u); line(c, WHITE, .1, a, b, e, h); } } else { arc(c, '#d6453c', x, y, r, 0, 1, thick); arc(c, '#6fb1df', x, y, r, 0, 1, thick); const mine = i ? 1 - g : g; arc(c, i ? '#2f7bb0' : '#d6453c', x, y, r, .5 - mine / 2, .5 + mine / 2, thick); arc(c, '#4a4058', x, y, r, .5 + mine / 2, 1.5 - mine / 2, thick); } blob(c, 'rgba(255,255,255,.07)', x, y, r * (1 + pulse) - .3); return; }
    if (!busy || s.ph === 'dash') return; c.globalAlpha = shut ? .45 : 1;
    for (const z of R.Z) {
      const h = z.w / 2, grow = Math.min(1, z.age / 8 + .4); if (z.red) { const u = z.at + z.red * h, v = u + z.red * z.w * REDW; arc(c, RED, x, y, r, Math.min(u, v), Math.max(u, v), thick * grow); const m = z.at + z.red * (h + z.w * REDW / 2), [a, b] = at(x, y, r, m), k = .13; line(c, '#fff', .075, a - k, b - k, a + k, b + k); line(c, '#fff', .075, a + k, b - k, a - k, b + k); }
      arc(c, GREEN, x, y, r, z.at - h, z.at + h, thick * grow); arc(c, GOLD, x, y, r, z.at - h * .32, z.at + h * .32, thick * grow); arc(c, 'rgba(255,255,255,.35)', x, y, r + thick * .3, z.at - h, z.at + h, .07);
    }
    if (s.blue && !i) { const h = s.blue.w / 2, u = s.blue.left / s.blue.all; arc(c, '#fff', x, y, r, s.blue.at - h - .008, s.blue.at + h + .008, thick + .16); arc(c, BLUE, x, y, r, s.blue.at - h, s.blue.at + h, thick); const [a, b] = at(x, y, r, s.blue.at); shape(c, '#fff', `M${(a - .17).toFixed(3)} ${(b - .2).toFixed(3)}h.34v.18q0 .18 -.17 .25q-.17 -.07 -.17 -.25z`); arc(c, 'rgba(74,163,255,.9)', x, y, r + thick * .5 + .2, s.blue.at - h * u, s.blue.at + h * u, .1); }
    c.globalAlpha = 1; if (shut) return;
    // the marker, with a tail that shows which way it goes
    const v = pace(p, s, R), fast = f.tr.includes('jolt') && s.jog > 1, tail = R.d * (.028 + v * .035); for (let k = 3; k > 0; k--) { const u = R.n - tail * k / 3; arc(c, fast ? `rgba(255,150,60,${.13 * (4 - k)})` : `rgba(255,255,255,${.11 * (4 - k)})`, x, y, r, Math.min(u, R.n), Math.max(u, R.n), thick * .8); }
    const [a, b] = at(x, y, r - thick * .72, R.n), [e, g] = at(x, y, r + thick * .72, R.n); line(c, INK, .3, a, b, e, g); line(c, fast ? '#ffb347' : '#fff', .17, a, b, e, g);
    if (!i) for (const z of R.Z) if (z.ink) { const mid = z.at - R.d * (z.w * .5 + .095); for (let k = -2; k <= 2; k++) { const [q, w] = at(x, y, r + (k % 2 ? .1 : -.05), mid + k * .031); dot(c, '#2a1840', q, w, .46 + (k ? 0 : .08)); } const [q, w] = at(x, y, r, mid); dot(c, '#5a3a86', q - .12, w - .14, .1); }
    if (R.heat > 1) { const col = R.heat > 7 ? '#ffb347' : '#fff'; if (two) { caption(c, R.heat, x, y - .12, .8, col, INK); caption(c, 'in a row', x, y + .5, .36, col, INK); } else caption(c, `${R.heat} in a row`, x, y + r + .72, .5, col, INK); }
  }
  const paint = ZOG.sketch(G, W, H, c => {
    const s = G.s, f = now(p, s), t = s.t, push = s.f, busy = s.ph === 'lock' || s.ph === 'dash', shaky = still ? 0 : s.fx.some(q => q.k === 'bang' && q.a < 14) ? .13 : busy && s.taps ? .025 : 0; back(c); const cheer = still ? 0 : Math.abs(Math.sin(t * (busy ? .32 : .07))) * (busy ? .22 : .06); c.save(); c.translate(0, -cheer); guests(c); c.restore(); c.save(); if (shaky) c.translate(Math.sin(t * 2.3) * shaky, Math.cos(t * 3.1) * shaky);
    const jit = busy && !still ? Math.sin(t * 1.7) * .05 : 0, breath = still ? 0 : Math.sin(t * .045) * .04, [hx, hy, lean] = hands(s.a);
    if (two) for (const q of [-1, 1]) { const who = q < 0 ? 'panda' : 'red', a = -q * 1, X = cx + q * Math.min(3.05, W * .335), dn = s.ph === 'over' || s.ph === 'fell', m = mood(s, q); chest(c, who, X, top + 5.35, .72); head(c, who, m, X + s.a * .2 + jit, top + 4 + breath * q + (dn && s.down * q > 0 ? .3 : 0), 1.02, s.a * .12); caption(c, `Player ${q < 0 ? 1 : 2}`, X, top + 1.62, .46, '#fff', INK); for (let k = 0; k < p.falls; k++) dot(c, k < s.win[q < 0 ? 0 : 1] ? GOLD : 'rgba(255,255,255,.3)', X + (k - (p.falls - 1) / 2) * .42, top + 2.12, .14); }
    else if (p.dash) { chest(c, 'bruna', cx, top + 4.1, 1.1); head(c, 'bruna', s.ph === 'over' ? 'ow' : s.beat ? s.a > .4 ? 'worry' : 'strain' : 'calm', cx + jit, top + 3.1 + breath, 1.36, -s.a * .1); }
    else { chest(c, f.who, cx, top + 4.1, 1.1); const m = mood(s, 1); head(c, f.who, m, cx + jit - s.a * .25, top + (f.who === 'hazel' || f.who === 'fidget' ? 3.35 : 3.1) + breath + (s.ph === 'fell' && s.down > 0 ? .35 : 0), f.who === 'blot' || f.who === 'granny' ? 1.2 : 1.3, -s.a * .13 + jit); if (m === 'worry' || m === 'strain') for (const q of [-1, 1]) { const u = (t * .02 + (q > 0 ? .5 : 0)) % 1; c.globalAlpha = 1 - u; blob(c, '#bfe6ff', cx + q * (1.5 + u * .5), top + 2.3 + u * 1.2, .1, .15); c.globalAlpha = 1; } }
    desk(c); if (!two && !p.dash) ringOf(c, s, 0);
    // two arms, one grip
    if (two) { limb(c, FUR.red[0], FUR.red[1], px + 1.15, py + .35, hx, hy, .46, .3); limb(c, FUR.panda[0], '#56525f', px - 1.15, py + .35, hx, hy, .46, .3); clasp(c, 'red', 'panda', hx, hy - .1, .74, lean * .8); }
    else { const who = p.dash ? 'bruna' : f.who; limb(c, FUR[who][0], FUR[who][1], px - .75, py - .55, hx, hy, .46, .32); limb(c, FUR.panda[0], '#56525f', px + .7, py + .95, hx, hy, .56, .37); c.strokeStyle = FUR.panda[3]; c.lineWidth = .26; { const ux = px + .7 - hx, uy = py + .95 - hy, L = Math.hypot(ux, uy) || 1, X = hx + ux / L * .85, Y = hy + uy / L * .85; c.beginPath(); c.moveTo(X - uy / L * .4, Y + ux / L * .4); c.lineTo(X + uy / L * .4, Y - ux / L * .4); c.lineCap = 'butt'; c.stroke(); c.lineCap = 'round'; } clasp(c, who, 'panda', hx, hy - .12, .86, lean * .8); }
    if (p.duo === 'dash') RINGS.forEach(([x, y, r], i) => { blob(c, 'rgba(20,14,28,.55)', x, y, r); caption(c, s.two ? s.two[i] : 0, x, y - .1, 1.3, i ? '#8cc8f0' : '#ff9a8c', INK); caption(c, 'taps', x, y + .85, .42, '#fff', INK); }); else if (two) { ringOf(c, s, 0); ringOf(c, s, 1); }
    for (const e of s.fx) {
      const u = e.a / 46; if (u > 1) continue; if (e.k === 'bang') { if (u < .6) for (let k = 0; k < 14; k++) { const q = k * TAU / 14 + .2, m = .7 + u * 4.2; c.globalAlpha = 1 - u * 1.6; dot(c, k % 2 ? GOLD : '#fff', hx + Math.cos(q) * m, hy + Math.sin(q) * m * .7, .15); } c.globalAlpha = 1; continue; }
      const [x, y, r] = RINGS[e.x], T = { gold: 'Gold!', hit: 'Push!', slip: 'Slipped!', red: 'Ouch, red!', block: 'Blocked!', shove: 'Shoved!', saved: 'Saved!', won: 'You\'re stronger!', back: two ? '' : 'Pushed back!' }[e.k]; if (!T) continue; const good = 'gold hit block saved won'.includes(e.k); c.globalAlpha = Math.min(1, 2.2 - u * 2.2); caption(c, T, two ? x : cx, (two ? y - r - .55 : top + 6.9) - u * .7, (e.k === 'hit' ? .62 : .82) * (two ? .72 : 1), e.k === 'gold' ? GOLD : good ? '#c8f7c5' : '#ffb9a0'); c.globalAlpha = 1;
    }
    c.restore();
    if (!two && !p.dash) { // who it is, the falls so far, and the stars you can still get
      const N = WHO[f.who]; caption(c, N.name, .35, top * .3 + .62, .58, '#fff', INK, 'left'); if (p.falls > 1) for (let q = 0; q < 2; q++) { caption(c, q ? N.name[0] : 'You', q ? .42 : .35, top * .3 + 1.3 + q * .52, .36, '#fff', INK, 'left'); for (let k = 0; k < p.falls; k++) dot(c, k < s.win[q] ? q ? '#ff8a7a' : GOLD : 'rgba(255,255,255,.32)', 1.42 + k * .4, top * .3 + 1.3 + q * .52, .14); } else if (p.endless) caption(c, `${beaten(p, s)} beaten`, .35, top * .3 + 1.25, .42, '#fff', INK, 'left');
      if (!p.endless) { const n = rated(p, s); for (let k = 0; k < 3; k++) { c.save(); c.translate(W - .55 - (2 - k) * .62, top * .3 + .62); c.scale(.028, .028); c.translate(-10, -10); c.fillStyle = INK; c.lineWidth = 5; c.strokeStyle = INK; const P = path('M10 1.500l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1-5.4-3-5.4 3 1.2-6.1-4.5-4.2 6.1-.700z'); c.stroke(P); c.fillStyle = k < n ? GOLD : '#6a5f78'; c.fill(P); c.restore(); } }
    }
    if (p.dash) { const left = Math.max(0, p.dash - Math.max(0, s.beat - 1) / SEC); caption(c, s.taps, cx, top + 7.2 - Math.abs(s.a) * 0, 1.7, GOLD, INK); caption(c, s.beat ? `${left.toFixed(1)} s` : s.ph === 'go' ? 'Get ready' : 'Tap!', cx, top + 8.45, .62, '#fff', INK); if (old && s.ph === 'over') caption(c, s.taps > old ? 'New best!' : `Best: ${old}`, cx, top + 12.3, .6, '#ffdf5e', INK); }
    if (go.going || G.won) {
      if (s.ph === 'go') { const k = Math.min(1, s.k / 10); c.globalAlpha = k; caption(c, s.k > GO - 24 ? 'Go!' : p.endless && s.i ? 'Next one!' : s.win[0] + s.win[1] ? 'Again!' : 'Ready…', cx, top + (two ? 6.2 : 6.6), 1.1, '#fff', INK); c.globalAlpha = 1; }
      else if (s.ph === 'lock') { const k = still ? 1 : 1 + Math.sin(s.k * .55) * .07, left = Math.ceil((WARN + LOCK - s.k) / SEC); caption(c, hold && !two ? 'Hold on!' : 'Tap fast!', cx, top + (two ? 6 : 6.05), 1.12 * k, GOLD, INK); if (s.k > WARN) caption(c, left, cx, top + (two ? 7.05 : 12.45), .62, '#fff', INK); }
      else if (s.ph === 'dash' && two && s.k < 60) { s.k++; caption(c, 'Tap fast!', cx, top + 6.1, 1.05, GOLD, INK); }
    }
    if (!go.going && !G.won && s.ph !== 'over') { const y = top + 6.05; c.fillStyle = 'rgba(27,20,48,.9)'; c.fillRect(0, y, W, 2.15); const N = f && f.who ? WHO[f.who] : null; caption(c, begun ? 'Paused' : two ? 'Two at the table' : p.dash ? 'Ten seconds' : `${N.name} ${N.a}`, cx, y + .72, +ZOG.fitted(begun ? 'Paused' : N ? `${N.name} ${N.a}` : 'Two at the table', W - .8, .86), '#fff', null); caption(c, begun ? 'Tap to go on' : two ? 'Tap to begin' : 'Tap to sit down', cx, y + 1.58, .56, '#d9cdf5', null); }
  }, 2);
  function step(dt) {
    clock += dt; while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); const s = G.s; tick(p, s); if (G.rec && !two) { if (p.endless && beaten(p, s) > (G.rec.peak || 0)) G.rec.peak = beaten(p, s); if (p.dash && s.ph === 'over' && s.taps > (G.rec.dash || 0)) G.rec.dash = s.taps; } if (won(p, s) || lost(p, s)) { paint(); return G.check(); } }
    const s = G.s, k = [s.ph, s.i, s.win.join(), !!s.blue, s.why, Math.round(s.a * 2.4)].join(); if (k !== said) { said = k; G.live(); } go.show(paint, clock);
  }
  const go = ZOG.live(G, step, paint, s => [[s, 'a', 't', { tag: s.ph }], ...s.R.map(R => [R, 'n', { tag: Math.abs(R.n - .5) > .4 ? 1 : 0 }])]);
  const press = x => { if (G.won) return; if (!go.going) { if (go.begin()) { begun = true; paint(); } return; } const s = G.s; if (hold && !two && s.ph === 'lock') { s.held = 1; return; } tap(p, s, x); }, free = () => { if (hold && !two) G.s.held = 0; };
  // Buttons under the table do the same, so a thumb never covers the ring
  G.pad.innerHTML = `<div style="display:flex;gap:10px">${(two ? ['Player 1', 'Player 2'] : ['Push']).map((n, i) => `<button class="key" data-x="${i}" style="flex:1;min-height:64px;font-size:20px;font-weight:800;touch-action:none">${n}</button>`).join('')}</div>`; let keyed = false;
  for (const b of G.pad.querySelectorAll('button')) { const x = +b.dataset.x; b.onpointerdown = e => { e.preventDefault(); if (e.button) return; if (G.won) return G.el.onpointerdown({ button: 0 }); press(x); }; b.onpointerup = b.onpointercancel = b.onpointerleave = free; b.oncontextmenu = e => e.preventDefault(); b.onclick = e => { if (!e.detail && !keyed) { if (G.won) G.el.onpointerdown({ button: 0 }); else press(x); } keyed = false; }; }
  return { w: W, h: H, step, draw() { if (!G.s.t) begun = go.going; if (G.won) G.pad.innerHTML = ''; paint(); }, land(x) { press(two && x > W / 2 ? 1 : 0); }, leave: free, up: free,
    key(k, held) { const one = two ? k === 'a' || k === ' ' : k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight', other = two && (k === 'l' || k === 'Enter'); if (!one && !other) return false; if (held) return true; keyed = k === ' ' && G.pad.contains(document.activeElement); press(other ? 1 : 0); return true; } };
}
const Up = t => t[0].toUpperCase() + t.slice(1);
ZOG.add({
  id: 'bicepanda', main: 'tour', name: 'Bicepanda', kind: 'Arm wrestling', arcade: true, noTime: true, quick: true, room: true, unit: 'match', tags: ['Arm wrestling'], trial: { easy: ['easy', 'Easy'], medium: ['medium', 'Medium'], hard: ['hard', 'Hard'] },
  goal: 'Arm wrestling at the bamboo club. Tap when the marker is on a green part to push, and tap as fast as you can when it gets tight.',
  theme: { bg: '#33264a', rise: '#46365f', line: '#8d78b4', text: '#fbf6ff', dim: '#d3c6ea', hot: '#ffc62e', ink: '#2a1a00' }, art: '',
  keys: 'The space bar or an arrow key pushes. With two players, A is for player 1 and L for player 2.',
  options: [{ key: 'hold', label: 'Hold instead of tapping fast', def: false }],
  rules: ['A marker runs around the ring. Tap anywhere, or on <b>Push</b>, when it\'s on a <b>green</b> part. The <b>gold</b> middle pushes twice as hard.', 'Tap anywhere else and you slip. Nothing happens when you let a green part go by, so wait for the next one if you\'re not sure.', 'Every push in a row makes the next one stronger, and the marker faster.', 'When it says <b>Tap fast!</b>, forget about the ring and tap as fast as you can. That happens now and then, and always when a hand is almost on the table. Push theirs down and you win. Tap fast when it\'s yours, and you\'re saved.', 'Everybody at the club has a habit:', ...NAMES.map(n => `<b>${WHO[n].name} ${WHO[n].a}:</b> ${WHO[n].say.replace(new RegExp(`^${WHO[n].name} `), '').replace(/^./, t => t.toUpperCase())}`), 'You get three stars when your arm never leans far your way, and two when it was never close to the table.', '<b>Quick fingers</b> only counts how often you tap in ten seconds.', 'With <b>Two players</b>, you play at the same time. Player 1 taps the left half and player 2 the right half.', 'Is tapping fast hard on your hands? Turn on <b>Hold instead of tapping fast</b>, and keeping your finger down is enough.'],
  levels: { tour: { name: 'The club', info: 'Twenty-five matches in five rooms', stages: true, noTime: true, noUndo: true, last: LAST, per: 5, ahead: 2, step: 'Match' }, ...Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, noTime: true, noUndo: true, best: v.endless ? n => n ? `best: ${many(n, 'arm')}` : '' : v.dash ? (n, R) => R && R.dash ? `best: ${many(R.dash, 'tap')}` : '' : undefined }])) },
  make, start, won, lost, view, rev: 1, stars: rated, land: c => ROOMS[c], shades: c => [[LOOK[c][0], c === 0 || c === 4 ? '#2a1a00' : '#ffffff']][0],
  rate: (p, s) => p.endless || p.dash || p.duo ? 0 : [rated(p, s), s.win[1] ? 'Win without losing a round for more stars.' : 'Keep your arm from leaning far your way for all three stars.'],
  points: (p, s) => p.dash ? s.taps : beaten(p, s), tell: (n, p) => many(n, 'point'),
  miles: (p, s) => p.endless ? [beaten(p, s), [3, 6, 9, 12, 15, 18, 22], n => `at ${n} arms`] : p.dash ? [s.taps, [40, 60, 80, 100], n => `at ${n} taps`] : 0,
  extra: (p, s) => p.dash ? `${many(s.taps, 'tap')} in ten seconds. ${s.taps >= 90 ? 'Did you see smoke?' : s.taps >= 65 ? 'Those are quick fingers!' : s.taps >= 45 ? 'Bruna is impressed.' : 'Try it with two fingers in turn.'}` : p.duo ? `Player ${s.win[0] > s.win[1] ? 1 : 2} wins, ${Math.max(...s.win)} to ${Math.min(...s.win)}.` : p.endless ? 'Everybody in the club is beaten!' : `${WHO[now(p, s).who].name}'s arm is down${p.falls > 1 ? `, ${s.win[0]} to ${s.win[1]}` : ''}. ${s.gold ? `${many(s.gold, 'golden push')} out of ${s.hits}.` : ''}`,
  status(p, s, G) {
    if (p.dash) return s.ph === 'over' ? 'Time!' : s.beat ? 'Faster, faster!' : 'Tap as often as you can in ten seconds. It starts with your first tap.'; if (s.ph === 'over') return '';
    if (p.duo) return p.duo === 'dash' ? 'Tap faster than the other one. First to three wins.' : s.ph === 'lock' ? 'Tap fast, both of you!' : 'Tap your half when the marker is on green. First to three wins.'; const f = now(p, s), N = WHO[f.who]; if (!s.t) return p.first ? 'Tap when the white marker is on a green part. The gold middle pushes twice as hard.' : `${N.say}${f.tr.filter(t => t !== N.does).map(t => ' ' + MORE[t]).join('')}`;
    if (s.ph === 'fell') return s.down > 0 ? `${N.name}'s hand hits the table!` : 'Your hand hits the table.'; if (s.ph === 'lock') { const how = G && G.opt && G.opt('hold') ? 'Keep your finger down' : 'Tap fast'; return s.why > 0 ? `Almost down! ${how} to finish it!` : s.why < 0 ? `${how} to save your arm!` : `Hands locked! ${how}!`; } if (s.ph === 'go' && p.endless && s.i) return `${N.name} ${N.a} is next. ${N.say}`; if (s.blue) return `${N.name} is about to shove. Tap on the blue part!`; return s.a > .4 ? `${N.name} is getting worried.` : s.a < -.4 ? 'Hang in there! Go for the green parts.' : 'Tap when the marker is on green. Gold is even better.';
  }
});
const P_ = ZOG.get('bicepanda'); P_.parts = { WHO, NAMES, TOUR, LV, make, start, tick, tap, foe, now, off, under, pace, need, won, lost, rated, beaten, REDW, WARN, mod };
P_.art = '';
}
