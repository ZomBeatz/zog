/* Llamaslam: a llama piñata that won't give up its candy. Swing a big foam hand at it: the faster the slap, the more falls out. */
{
const { rng, int, pick, shuffle, many, sketch, layer, sprite, stamp, dot, oval, svg, caption, live } = ZOG;
const W = 10, H = 13, SEC = 60, TOP = 1, GROUND = 11.15, G1 = 46, REACH = .95, WORST = 40, WHIP = 64, SOFT = .62, MPH = 1.1, PALM = 1.35, BUBBLE = 65, POT = 150, ENDLESS = 'endless', FAST = 'fastest';
/* treats = how much candy is in it. sun = seconds of daylight. need = the slowest slap it feels. hits = how many slaps before it's pulled up and comes back somewhere else. shy = how long you can wave a hand around next to it, in ticks.
   pan = how long it takes to turn its frying pan to your side. odds = how often it comes back with a pot on its head, in a bubble, or next to a hornets' nest. grab = it eats one of yours if you leave it alone. */
const LV = {
  easy: { name: 'Easy', info: '20 treats, a lazy llama', treats: 20, sun: 60, need: 20, swing: .22, roam: .5 },
  medium: { name: 'Medium', info: '30 treats, it hides in the leaves', treats: 30, sun: 60, need: 35, swing: .38, roam: 1, hits: 3, shy: 45 },
  hard: { name: 'Hard', info: '36 treats, and a frying pan', treats: 36, sun: 60, need: 50, swing: .42, roam: 1.1, hits: 3, shy: 50, pan: 48, grab: 1 },
  expert: { name: 'Expert', info: '40 treats, pots, bubbles, hornets', treats: 40, sun: 65, need: 55, swing: .45, roam: 1.3, hits: 3, shy: 45, pan: 44, odds: [.34, .33, .45], grab: 1 },
  master: { name: 'Master', info: '40 treats, one heart, a jumpy llama', treats: 40, sun: 65, need: 60, swing: .5, roam: 1.6, hits: 2, shy: 28, pan: 30, odds: [.36, .36, .6], grab: 1, hp: 1 },
  aim1: { name: 'Medium', info: '8 slaps, up to 25 off each', head: 'Slap at just the right speed', aim: 8, off: 200, need: 12, swing: .05 },
  aim2: { name: 'Hard', info: '10 slaps, up to 20 off each', aim: 10, off: 200, need: 12, swing: .05 },
  aim3: { name: 'Expert', info: '12 slaps, up to 15 off each', aim: 12, off: 180, need: 12, swing: .12 },
  [FAST]: { name: 'Fastest slap', info: '5 slaps, only the best one counts', head: 'For the record', slaps: 5, need: 20, swing: .06, best: (n, R) => R.top ? `best: ${fast(R.top)}` : '' },
  [ENDLESS]: { name: 'Endless', info: 'Every slap keeps the sun up', need: 35, swing: .3, sun: 40, hits: 3, shy: 45, best: n => n ? `best: ${many(n, 'treat')}` : '' },
  duo: { name: 'Two players', info: 'Take turns. Same sunset, and the most treats wins', head: 'With a friend', turns: true, need: 35, swing: .3, sun: 45, hits: 3, shy: 45, tag: '' }
};
/* Speeds are kept in miles per hour, and shown the way the player likes. */
const kmh = () => !!(ZOG.opt && ZOG.opt('llamaslam', 'kmh')), num = v => Math.round(v * (kmh() ? 1.609 : 1)), fast = v => `${num(v)} ${kmh() ? 'km/h' : 'mph'}`;
const near = (x, a, b) => Math.max(a, Math.min(b, x)), sway = [2.5, 7.5];
/** One visit: where it hangs, and what it brought along. */
function visit(r, V, i) {
  const o = V.odds || [0, 0, 0], u = r(), hat = i && u < o[0] ? 'pot' : i && u < o[0] + o[1] ? 'bubble' : '', x = sway[0] + r() * (sway[1] - sway[0]), len = 2.5 + r() * 1.6, nest = i && r() < o[2] ? 1 : 0;
  const side = x < 5 ? 1 : -1; return { x: nest ? near(x, 3.6, 6.4) : x, len, hat, pan: V.pan && !(hat && r() < .5) ? V.pan : 0, nest: nest ? [side > 0 ? 8.7 : 1.3, 4.3 + r() * 2.2] : null, hits: V.hits || 0 };
}
/** Endless gets trickier with every visit. */
const climb = i => ({ need: 35 + Math.min(30, i * 1.5), hits: 3, shy: Math.max(26, 60 - i * 2), swing: Math.min(.6, .3 + i * .015), roam: Math.min(1.8, .7 + i * .06), pan: i > 3 && i % 3 ? Math.max(38, 64 - i) : 0, odds: i < 2 ? [0, 0, 0] : [Math.min(.36, .1 + i * .03), Math.min(.36, i < 5 ? 0 : i * .03), i < 7 ? 0 : Math.min(.6, i * .04)] });
function make(r, level) {
  const V = LV[level], seed = int(r, 1e9), base = { lv: level, need: V.need, swing: V.swing, roam: V.roam || 0, hp: V.hp || 3, seed };
  if (V.aim) { const n = V.aim, marks = shuffle(r, Array.from({ length: n }, (_, i) => Math.round((40 + 105 * (i + r() * .9) / n) / 5) * 5)); return { ...base, aim: marks, max: V.off }; }
  if (V.slaps) return { ...base, slaps: V.slaps }; if (level === ENDLESS || V.turns) return { ...base, endless: 1, ...(V.turns ? { race: 1 } : {}), sun: V.sun * SEC, shy: V.shy };
  return { ...base, treats: V.treats, sun: V.sun * SEC, shy: V.shy || 0, grab: V.grab || 0, nests: V.odds ? 1 : 0, visits: Array.from({ length: 40 }, (_, i) => visit(r, V, i)) };
}
const VISITS = new Map();
/** What the llama is up to on visit i, and how it behaves then. */
function act(p, i) {
  if (p.visits) return [p.visits[i % p.visits.length], p]; if (!p.endless) return [{ x: 5, len: 3.2, hat: '', pan: 0, nest: null, hits: 0 }, p];
  const k = p.seed + '.' + i; if (!VISITS.has(k)) { if (VISITS.size > 20) VISITS.clear(); const V = climb(i); VISITS.set(k, [visit(rng(p.seed + i * 7919), V, i), V]); } return VISITS.get(k);
}
const rand = s => { s.r = Math.imul(s.r, 1664525) + 1013904223 | 0; return (s.r >>> 8) / 16777216; };
/** The llama swings down for visit i. */
function come(p, s, i) { const [v] = act(p, i); s.i = i; s.x = s.xt = v.x; s.len = -4.6; s.to = v.len; s.th = 0; s.om = 0; s.hat = v.hat; s.pot = POT; s.dir = rand(s) < .5 ? 1 : -1; s.pan = v.pan ? s.dir : 0; s.turn = 0; s.hits = 0; s.up = 0; s.wait = 0; s.fear = 0; s.new = 0; }
function start(p) {
  const s = { t: 0, r: p.seed | 0, sun: p.sun || 0, hp: p.hp, got: 0, left: p.treats || 0, h: { x: 1.7, y: 8.2, vx: 0, vy: 0, on: 0, ax: 1.7, ay: 8.2, fx: 0, fy: 0, go: 0 }, stun: 0, safe: 0, slaps: 0, top: 0, last: 0, combo: 0, off: 0, fly: [], fx: [], end: 0, log: [] };
  come(p, s, 0); s.len = s.to; s.om = p.swing; return s;
}
/** Where it can be hit, as circles: [x, y, size, ...], the belly first and then its head and legs. In a bubble, the bubble is all there is to hit. */
function body(s) { const a = Math.sin(s.th), b = Math.cos(s.th), q = s.len, at = (x, y, z) => [s.x + a * (q + y) + b * x, TOP + b * (q + y) - a * x, z]; return s.hat === 'bubble' ? at(.2 * s.dir, .4, 2.6) : [...at(0, .85, 1.2), ...at(1.35 * s.dir, -.8, .62), ...at(0, 2.05, .75)]; }
const fx = (s, k, x, y, m) => { if (k !== 'slap') s.fx = s.fx.filter(e => e.k !== k); s.fx.push({ k, x, y, a: 0, m }); };
const done = (p, s) => p.aim ? s.slaps >= p.aim.length || s.off > p.max : p.slaps ? s.slaps >= p.slaps : p.endless ? s.sun <= 0 || s.hp <= 0 : !s.left && !s.fly.length || s.sun <= 0 || s.hp <= 0;
const over = (p, s) => done(p, s) && s.end > (p.aim || p.slaps ? 95 : 45);
const won = (p, s) => over(p, s) && (p.aim ? s.off <= p.max : p.slaps || p.endless ? true : !s.left);
const lost = (p, s) => over(p, s) && !won(p, s) && (p.aim ? `You were ${num(s.off)} off, and ${num(p.max)} is the most it can be. That was ${many(s.slaps, 'slap')}.` : s.hp <= 0 ? `The hornets broke up the party. There were still ${many(s.left, 'treat')} in there.` : `The sun went down and the party is over. There were still ${many(s.left, 'treat')} in there.`);
/** Put the hand down at a spot, ready to swing. */
function grab(s, x, y) { const h = s.h; h.x = h.ax = x; h.y = h.ay = y; h.vx = h.vy = 0; h.on = 1; h.out = 0; h.go = h.fx = h.fy = 0; }
/** The hand met the llama. mph = how fast, dx and dy = which way. */
function slap(p, s, mph, dx, dy, x, y) {
  const [v, V] = act(p, s.i), tang = dx * Math.cos(s.th) - dy * Math.sin(s.th), kick = Math.sign(tang || dx || 1) * (Math.abs(tang) * .75 + .25); s.h.out = 1; s.last = mph;
  if (s.hat === 'bubble') { if (mph > BUBBLE) { s.om += kick * 1.1; s.h.vx *= -.35; s.h.vy *= -.35; s.stun = 34; fx(s, 'boing', x, y, mph); } else { s.hat = ''; s.new = 1; s.wait = 0; fx(s, 'pop', ...body({ ...s, hat: 'bubble' }).slice(0, 2), mph); s.safe = 14; } return; }
  if (mph < V.need) { fx(s, 'tickle', x, y, mph); s.om += kick * mph * .008; s.safe = 20; return; }
  const dizzy = Math.abs(s.om) > 4.2 || s.safe > 0, from = -Math.sign(dx || 1);
  if (s.pan && !dizzy && s.pan === from) { s.om += kick * .9; s.h.vx *= -.5; s.h.vy *= -.3; s.stun = 58; s.combo = 0; fx(s, 'clang', x, y, mph); return; }
  if (s.hat === 'pot') { s.pot -= mph; s.om += kick * mph * .02; s.safe = 16; if (s.pot <= 0) { s.hat = ''; s.new = 1; s.wait = 0; fx(s, 'potoff', x, y, mph); } else fx(s, 'clonk', x, y, mph); return; }
  s.slaps++; if (s.log) s.log.push(mph); s.top = Math.max(s.top, mph); s.om = near(s.om * .3 + kick * mph * .05, -24, 24); s.safe = 26; s.hits++; s.wait = 0; s.combo = s.since < 125 ? s.combo + 1 : 1; s.since = 0;
  let n = 0; if (p.aim) { s.off += Math.min(WORST, Math.abs(mph - p.aim[s.slaps - 1])); } else if (!p.slaps) {
    n = Math.min(5, 1 + Math.floor((mph - V.need) / 50) + (s.combo > 1 ? 1 : 0)); if (!p.endless) { n = Math.min(n, s.left); s.left -= n; } else if (!p.race) s.sun = Math.min(p.sun, s.sun + n * Math.max(45, 105 - s.i * 2.5));
    for (let i = 0; i < n; i++) s.fly.push({ k: int(() => rand(s), 10), x, y, vx: near(dx * 4 + (rand(s) - .5) * 5, -5, 5) / SEC, vy: -(3 + rand(s) * 4) / SEC, to: .9 + rand(s) * 8.2, a: 0 });
  }
  fx(s, 'slap', x, y, [mph, n, s.combo, p.aim ? p.aim[s.slaps - 1] : 0]); s.halt = Math.round(3 + Math.min(200, mph) / 30);
}
/** One sixtieth of a second. aim = where the finger wants the hand, or nothing. k = how big the board is on the screen, so that the same swing is just as fast on any phone. */
function tick(p, s, aim, k = 1) {
  if (s.halt) { s.halt--; for (const e of s.fx) if (e.a < 1) e.a += .2; return; } // a blink of stillness when a slap lands
  s.t++; s.since = (s.since || 0) + 1; const h = s.h, [v, V] = act(p, s.i), fin = done(p, s); if (fin) s.end++; if (s.fx.length) s.fx = s.fx.filter(e => ++e.a < (e.k === 'slap' ? 80 : 55)); if (s.safe) s.safe--;
  if (p.sun && !fin && s.sun > 0) s.sun--;
  // the llama swings on its rope like a real pendulum, all the way around if it's hit hard enough
  const D = Math.max(2, s.len + 1.3), g = G1 / D, calm = p.aim || p.slaps ? 2.3 : 1.15; s.om -= g * Math.sin(s.th) / SEC; s.om *= 1 - calm / SEC * (Math.abs(s.om) > V.swing * 2.4 ? 1 : .25); s.th += s.om / SEC;
  if (Math.abs(s.th) > Math.PI) s.th -= 2 * Math.PI * Math.sign(s.th); const lively = s.om * s.om / 2 + g * (1 - Math.cos(s.th)), want = g * (1 - Math.cos(V.swing)); if (lively < want) s.om += (s.om < 0 ? -1 : 1) * .02;
  const dizzy = Math.abs(s.om) > 4.2, quiet = lively < want * 1.8 + 1.2;
  if (s.up) { s.len -= 11 / SEC; if (s.len < -4.6) come(p, s, s.i + 1); } else {
    if (s.len !== s.to) s.len = s.len < s.to ? Math.min(s.to, s.len + (s.len < 0 ? 10 : 2.2) / SEC) : Math.max(s.to, s.len - 2.2 / SEC);
    if (V.roam && !dizzy) { if (Math.abs(s.x - s.xt) < .05) { if (rand(s) < .012) { s.xt = near(s.x + (rand(s) - .5) * 6, v.nest ? 3.6 : sway[0], v.nest ? 6.4 : sway[1]); s.to = 2.5 + rand(s) * 1.6; } } else { const was = s.go || 0; s.go = near(was + near((s.xt - s.x) * .05 - was, -.0011, .0011), -V.roam / SEC, V.roam / SEC); s.x += s.go; s.om -= Math.cos(s.th) * (s.go - was) * SEC / D; } } // the branch gives a little as it moves along, and that sets the llama swinging
    if (!fin) { s.wait++; if (v.hits && s.hits >= v.hits && quiet) s.up = 1; else if (v.hits && s.wait > 11 * SEC) { s.up = 1; if (p.grab && s.got > 0) { s.got--; s.left++; fx(s, 'took', s.x, TOP + s.len); } } }
  }
  if (s.stun) s.stun--; if (!h.on || s.stun) { h.vx *= .82; h.vy *= .82; h.x += h.vx / SEC; h.y += h.vy / SEC; if (!h.on) { const rx = h.x < W / 2 ? 1.5 : 8.5; h.x += (rx - h.x) * .1; h.y += (8.4 - h.y) * .1; } if (aim) { h.ax = aim[0]; h.ay = aim[1]; } s.fear = 0; }
  const B = body(s), mx = B[0], my = B[1];
  if (h.on && !s.stun) {
    if (!aim) h.go++; else { h.go = 0; h.fx = h.fx * .4 + (aim[0] - h.ax) * .6; h.fy = h.fy * .4 + (aim[1] - h.ay) * .6; } // let go in the middle of a swing, and it flies on
    const [tx, ty] = aim || [near(h.ax + h.fx, -1.5, 11.5), near(h.ay + h.fy, -.5, H)], ox = h.ax, oy = h.ay, dt = 1 / SEC / 4, a = Math.cos(s.th) * s.om * (s.len + .8), b = -Math.sin(s.th) * s.om * (s.len + .8);
    for (let i = 1; i <= 4; i++) {
      const px = ox + (tx - ox) * i / 4, py = oy + (ty - oy) * i / 4; h.vx += (WHIP * WHIP * (px - h.x) - 2 * SOFT * WHIP * h.vx) * dt; h.vy += (WHIP * WHIP * (py - h.y) - 2 * SOFT * WHIP * h.vy) * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (fin) continue;
      if (v.nest) { const dx = h.x - v.nest[0], dy = h.y - v.nest[1]; if (dx * dx + dy * dy < 1.5 * 1.5 && !h.sting) { h.sting = 1; s.hp--; s.stun = 70; s.combo = 0; fx(s, 'sting', h.x, h.y); break; } }
      let hit = -1; for (let q = 0; q < B.length; q += 3) { const dx = h.x - B[q], dy = h.y - B[q + 1], m = REACH + B[q + 2]; if (dx * dx + dy * dy < m * m) { hit = q; break; } }
      if (hit < 0) { const dx = h.x - mx, dy = h.y - my; if (h.out && dx * dx + dy * dy > 7.5) h.out = 0; continue; } if (h.out || s.safe || s.len < -2) continue;
      const nx = B[hit] - h.x, ny = B[hit + 1] - h.y, rx = p.aim || p.slaps ? h.vx : h.vx - a, ry = p.aim || p.slaps ? h.vy : h.vy - b; if (rx * nx + ry * ny <= 0) continue;
      const v0 = Math.sqrt(rx * rx + ry * ry), mph = Math.round(v0 * MPH * k); if (mph < 4) continue; slap(p, s, mph, rx / v0, ry / v0, h.x + nx * .5, h.y + ny * .5); break;
    }
    h.ax = tx; h.ay = ty; if (h.go > 9) h.on = 0; if (!v.nest || Math.abs(h.x - v.nest[0]) > 2) h.sting = 0;
    // waving a hand around right next to it scares it off, and it turns its pan to the side you're on
    const dx = h.x - mx, dy = h.y - my, close = dx * dx + dy * dy < 14 && h.vx * h.vx + h.vy * h.vy < 500; if (p.shy && !s.up && !dizzy && s.hat !== 'bubble' && !fin) { s.fear = close ? s.fear + 1 : Math.max(0, s.fear - 2); if (s.fear > V.shy) { s.up = 1; fx(s, 'fled', mx, my); } }
  }
  // it turns around to face the hand, and the pan comes with it
  if (!dizzy && Math.abs(h.x - mx) > .6 && Math.sign(h.x - mx) !== s.dir) { if (++s.turn > (v.pan || 40)) { s.dir = Math.sign(h.x - mx); if (s.pan) s.pan = s.dir; s.turn = 0; } } else s.turn = 0;
  for (const e of s.fly) { e.a++; e.vy += 16 / SEC / SEC; e.x += e.vx + (e.to - e.x) * .02; e.y += e.vy; if (e.x < .5) e.x = .5; if (e.x > 9.5) e.x = 9.5; if (e.y > GROUND + .5) { s.got++; s.sat = s.sat || []; if (s.sat.length < 40) s.sat.push([e.k, Math.round(e.x * 50) / 50]); e.a = -1; } }
  if (s.fly.length) s.fly = s.fly.filter(e => e.a >= 0); if (s.sat && s.sat.length > s.got) s.sat.length = s.got;
}

/* ---------- Looks ---------- */
const INK = '#33163a', SKIN = '#fff1d6', PAPER = ['#ff4f9a', '#ff9a2e', '#ffd23f', '#3fc27a', '#2fb4e0', '#9a62e0'], DARK = ['#d42f7c', '#dd7a12', '#e0ae14', '#289a5c', '#1b8fba', '#7a44c0'], LEAF = ['#2f7d3a', '#3f9a48', '#256a31'], ROPE = '#c79a5b';
/** Rows of paper fringe from y0 down to y1, each hanging over the one below. edge(y) = where the shape starts and ends at that height, first = the color of the top row, tip = how wide a strip of paper is. */
function fringe(edge, y0, y1, rows, first, tip = .15, far) {
  const out = [], z = (y1 - y0) / rows, f = v => v.toFixed(3); for (let i = rows - 1; i >= 0; i--) {
    const a = y0 + i * z, b = a + z, c = (first + i) % 6, [l0, r0] = edge(a), [l1, r1] = edge(Math.min(b, y1 - .001)), saw = (low, dip) => { const n = Math.max(2, Math.round((r1 - l1) / tip)); let d = `M${f(l0)} ${f(a)}L${f(l1)} ${f(low)}`; for (let k = 0; k < n; k++) d += `L${f(l1 + (r1 - l1) * (k + .5) / n)} ${f(low + dip)}L${f(l1 + (r1 - l1) * (k + 1) / n)} ${f(low)}`; return d + `L${f(r0)} ${f(a)}z`; };
    out.push([far ? DARK2[c] : DARK[c], saw(b, .13)], [far ? DARK[c] : PAPER[c], saw(b - z * .34, .1)]);
  } return out;
}
const DARK2 = ['#a8225f', '#b25f0a', '#b88d0d', '#1c7443', '#126c92', '#5d309b'], bend = (y, y0, y1, q) => { const a = Math.min(y - y0, y1 - y); return a >= q ? 0 : q - Math.sqrt(Math.max(0, q * q - (q - a) * (q - a))); };
/* A pi\u00f1ata the way they come: a box of a body on four stubby legs, a neck, a boxy head and rows and rows of paper. It faces right, and hangs from its back at 0 0. */
const LEG = far => [...fringe(() => [-.23, .23], -.1, 1.12, 5, far ? 3 : 1, .15, far), ['#4a2a55', 'M-.24 1.08H.24V1.32H-.24z'], [far ? '#4a2a55' : '#6d4580', 'M-.2 1.1H.06V1.28H-.2z']], NEAR = LEG(), FAR = LEG(1);
const EAR = 'M-.17.1Q-.32-.5-.02-.95 .3-.5.17.1z', EAR2 = 'M-.08.06Q-.18-.42-.01-.72 .17-.42.08.06z', EARS = [[DARK[0], EAR], ['#ffc2dc', EAR2]], EARS2 = [[DARK2[0], EAR], ['#e89abc', EAR2]];
const BODY = fringe(y => { const q = bend(y, .02, 1.75, .3); return [-1.28 + q, 1.22 - q]; }, .02, 1.75, 6, 0), NECK = fringe(y => { const k = (y + 1) / 1.6; return [.98 - k * .5, 1.62 - k * .42]; }, -1, .62, 6, 1);
const MANE = [['#ffd23f', 'M1.02-1.3L.72-1.42 .84-1.12 .52-1.1 .74-.86 .42-.74 .68-.56 .32-.38 .6-.24 .2-.02 .62.08 .9-.4 1.1-1z'], ['#e0ae14', 'M.94-1.1L.7-.86.86-.88.62-.56.8-.6.52-.24.74-.32.5.02.66.06.88-.4 1.06-1z']];
const HEAD = [...fringe(y => { const q = bend(y, -1.42, -.5, .16); return [.84 + q, 2.12 - q - (y + 1.42) * .06]; }, -1.42, -.5, 4, 4, .14), ['#f2dcb2', 'M1.7-1.24Q2.3-1.28 2.32-.9 2.3-.46 1.84-.48 1.6-.5 1.62-.84z'], [SKIN, 'M1.74-1.2Q2.26-1.22 2.28-.9 2.26-.52 1.86-.54 1.68-.56 1.68-.84z'], ['#7a3a4a', oval(2.05, -1.02, .05, .06)], ['#ffffff', oval(1.1, -1.08, .25, .28) + oval(1.54, -1.1, .22, .25)], ['#ff9fb4', oval(1.36, -.72, .13, .08)]];
const TOPHALF = [...NECK, ...MANE, ...HEAD]; // these always move together
const PLASTER = [['#f0b98a', 'M-.42-.13H.42V.13H-.42z'], ['#ffd9b5', 'M-.4-.11H.4V.09H-.4z'], ['#f0b98a', 'M-.13-.11H.13V.09H-.13z']], TEAR = [['#fff1d6', 'M-.5-.12L-.3-.34-.12-.2.08-.4.24-.18.5-.24.4.06.54.26.24.22.1.4-.1.2-.32.34-.3.08z'], ['#4a1838', 'M-.38-.1L-.26-.22-.1-.1.08-.28.2-.1.38-.14.3.05.38.17.2.13.08.28-.08.1-.24.2-.22.04z'], ['#ff4f6a', oval(-.1, 0, .09)], ['#3fc27a', oval(.12, .04, .1)], ['#ffd23f', oval(.02, -.12, .07)]];
const line = (k, col, w, d) => { k.strokeStyle = col; k.lineWidth = w; k.stroke(new Path2D(d)); }, fill = (k, col, d) => { k.fillStyle = col; k.fill(new Path2D(d)); };
/* What its face does on top of the head: brows, lids and mouth. The ones that show the eyes get pupils that follow your hand. */
const eyes = k => fill(k, '#ff7ab4', oval(1.1, -1.08, .27, .3) + oval(1.54, -1.1, .24, .27));
const FACE = {
  smug: k => { fill(k, '#ff7ab4', 'M.83-1.14A.27.3 0 0 1 1.37-1.14zM1.3-1.16A.24.27 0 0 1 1.78-1.16z'); line(k, INK, .06, 'M.86-1.46Q1.1-1.56 1.32-1.42M1.4-1.46Q1.56-1.58 1.76-1.46'); line(k, INK, .065, 'M1.7-.74Q1.92-.6 2.14-.76M2.1-.84Q2.2-.8 2.18-.7'); },
  tongue: k => { line(k, INK, .06, 'M.86-1.5Q1.1-1.62 1.3-1.5M1.42-1.52Q1.56-1.62 1.76-1.5'); fill(k, '#7a2a22', 'M1.68-.82Q1.92-.72 2.2-.84 2.18-.5 1.9-.52 1.7-.56 1.68-.82z'); fill(k, '#ff7f8f', 'M1.84-.66Q1.96-.72 2.08-.66V-.3Q2.08-.16 1.96-.16T1.84-.3z'); },
  scared: k => { line(k, INK, .06, 'M.86-1.4Q1.02-1.54 1.24-1.56M1.46-1.56Q1.64-1.54 1.78-1.42'); fill(k, '#7a2a22', oval(1.95, -.72, .13, .13)); },
  ow: k => { eyes(k); line(k, INK, .08, 'M.94-1.24L1.24-1.08.94-.94M1.7-1.24L1.42-1.1 1.7-.96'); fill(k, '#7a2a22', 'M1.66-.84Q1.8-.92 1.94-.84T2.2-.88Q2.24-.48 1.94-.5T1.66-.84z'); fill(k, '#fff', 'M1.72-.82Q1.94-.76 2.16-.84V-.77Q1.94-.7 1.73-.75z'); },
  dizzy: k => { line(k, INK, .05, 'M1.1-1.08a.05.05 0 0 1 .08.04 .11.11 0 0 1-.2.04 .16.17 0 0 1 .27-.2 .2.22 0 0 1-.02.32M1.54-1.1a.05.05 0 0 1 .08.04 .1.1 0 0 1-.18.04 .15.16 0 0 1 .25-.19 .18.2 0 0 1-.02.29'); line(k, INK, .07, 'M1.68-.68Q1.76-.78 1.84-.68T2-.68 2.16-.7'); },
  laugh: k => { eyes(k); line(k, INK, .075, 'M.92-1.02Q1.1-1.28 1.28-1.02M1.38-1.04Q1.54-1.28 1.7-1.04'); fill(k, '#7a2a22', 'M1.66-.9H2.22Q2.2-.46 1.92-.48T1.66-.9z'); fill(k, '#fff', 'M1.7-.9H2.2V-.82H1.71z'); fill(k, '#ff7f8f', oval(1.94, -.58, .13, .07)); }
};
const HAND = [['#c42a35', 'M-.72-.2V-.86Q-.72-1.08-.54-1.08T-.36-.86V-1.18Q-.36-1.42-.17-1.42T.02-1.18V-1.24Q.04-1.46.22-1.46T.4-1.24V-1Q.42-1.2.59-1.2T.76-1V.02Q.98-.28 1.16-.42 1.4-.54 1.44-.32 1.4-.1 1.02.42 .74.94.3 1H-.3Q-.72.92-.72.42z'], ['#ff5a57', 'M-.66-.2V-.84Q-.66-1-.54-1T-.42-.84V-.5H-.3V-1.16Q-.3-1.35-.17-1.35T-.04-1.16V-.52H.08V-1.22Q.08-1.39.22-1.39T.35-1.22V-.5H.47V-.99Q.47-1.13.59-1.13T.7-.99V.2Q.98-.2 1.2-.36 1.36-.44 1.37-.3 1.3-.08.96.38 .68.86.28.92H-.28Q-.66.84-.66.4z'], ['#ff8a80', 'M-.6-.3V-.82Q-.58-.94-.5-.94V-.3zM-.24-.4V-1.14Q-.22-1.28-.14-1.28V-.4zM.14-.4V-1.2Q.16-1.32.24-1.32V-.4zM.53-.3V-.97Q.54-1.07.62-1.07V-.3z'], ['#e8424a', 'M-.4.3Q0 .02.44.26 .06.2-.4.3zM-.36.56Q0 .36.36.52 0 .48-.36.56z'], ['#fff2d8', 'M-.44.94H.44V1.24H-.44z'], ['#e9cfa4', 'M-.44 1.14H.44V1.24H-.44z']];
const PAN = [['#5b6472', 'M-.09.6H.09V1.36Q.09 1.5 0 1.5T-.09 1.36z'], ['#3a414d', oval(0, 0, .8)], ['#59626f', oval(0, 0, .66)], ['#6d7785', oval(-.12, -.14, .4)]];
const POTHAT = [['#5b6b80', 'M-1.02-.36Q-1.04-1.5 0-1.5T1.02-.36z'], ['#8193aa', 'M-.92-.4Q-.94-1.42-.02-1.42T.84-.4z'], ['#a7b7cb', 'M-.72-.56Q-.72-1.24-.24-1.32-.5-1.02-.5-.56z'], ['#4a586b', 'M-1.16-.46H1.16V-.26H-1.16zM.98-.96H1.4Q1.5-.96 1.5-.86T1.4-.76H.98z']];
const NEST = [['#c98d2e', 'M0-1.02Q.52-1 .72-.5 .96.06.6.6 .3 1.02 0 1.02T-.6.6Q-.96.06-.72-.5-.52-1 0-1.02z'], ['#e8b04a', 'M-.7-.52Q0-.24.7-.52L.8-.2Q0 .1-.8-.2zM-.8.12Q0 .44.8.12L.68.46Q0 .78-.68.46zM-.4-.94Q0-.78.4-.94L.58-.74Q0-.5-.58-.74z'], ['#5a3413', oval(.1, .3, .22, .25)]];
const wrap = (a, b) => [[b, 'M-.2 0L-.52-.24Q-.44 0-.52.24zM.2 0L.52-.24Q.44 0 .52.24z'], [a, oval(0, 0, .31, .25)], [b, 'M-.14-.22Q.02 0-.14.22L-.02.25Q.14 0-.02-.25zM.12-.23Q.26 0 .12.23L.2.19Q.32 0 .2-.19z'], ['rgba(255,255,255,.55)', oval(-.15, -.11, .07, .05)]];
const CANDY = [
  wrap('#ff4f6a', '#ffd9de'), wrap('#2fb4e0', '#d6f3ff'),
  [['#f6ead2', 'M-.045.1H.045V.54H-.045z'], ['#9a62e0', oval(0, -.14, .34)], ['#ffffff', 'M0-.14Q.1-.4.3-.3 .4-.12.3.04 .24-.14 0-.14zM0-.14Q-.1.12-.3.02-.4-.16-.3-.32-.24-.14 0-.14z'], ['#e0c8ff', oval(-.12, -.3, .07, .05)]],
  [['#fff7f0', 'M-.08.5V-.16Q-.08-.32.08-.32T.24-.16H.42Q.42-.5.08-.5T-.26-.16V.5z'], ['#e8303f', 'M-.26.36L-.08.2V.36L-.26.52zM-.26.04L-.08-.12V.04L-.26.2zM-.25-.24L-.1-.24 .02-.32-.1-.46zM.12-.32L.3-.44.4-.28 .24-.2z']],
  [['#2c9e55', oval(-.2, -.36, .1) + oval(.2, -.36, .1) + oval(0, -.22, .24, .21) + oval(0, .14, .27, .26) + oval(-.28, .04, .11, .09) + oval(.28, .04, .11, .09) + oval(-.17, .4, .13, .1) + oval(.17, .4, .13, .1)], ['#5fd487', oval(-.03, -.25, .17, .13) + oval(-.03, .12, .17, .17)], ['#1c5c33', oval(-.08, -.24, .03) + oval(.08, -.24, .03)]],
  [['#d08a45', oval(0, 0, .43) + 'M-.14-.02a.14.14 0 1 1 .28 0a.14.14 0 1 1-.28 0z'], ['#ff8fc0', 'M-.38-.06Q-.36-.38 0-.38T.38-.06Q.38.1.26.12 .2.26.06.24-.06.34-.18.22-.38.2-.38-.06zM-.14-.02a.14.14 0 1 1 .28 0a.14.14 0 1 1-.28 0z'], ['#fff', 'M-.26-.2L-.16-.26-.14-.22-.24-.16zM.1-.3L.2-.24 .18-.2.08-.26zM.24-.04L.32.02 .29.06.21 0zM-.28.02L-.2.1-.24.13-.31.06z']],
  [['#6b3a20', 'M-.3-.46H.3V.1H-.3z'], ['#8a5230', 'M-.26-.42H-.03V-.2H-.26zM.03-.42H.26V-.2H.03zM-.26-.15H-.03V.07H-.26zM.03-.15H.26V.07H.03z'], ['#ffd23f', 'M-.34.02L-.17.08 0 .02.17.08.34.02V.48H-.34z'], ['#e8303f', 'M-.34.18H.34V.34H-.34z']],
  [['#e3c08a', 'M-.05.2H.05V.54H-.05z'], ['#ff7a3a', 'M-.24.28V-.22Q-.24-.48 0-.48T.24-.22V.28z'], ['#ffd23f', 'M-.24.28V.06H.24V.28z'], ['rgba(255,255,255,.6)', 'M-.16-.02V-.22Q-.15-.36-.07-.38V-.02z']],
  [['#7a44c0', 'M-.36.12Q-.5-.18-.2-.28 .02-.32.12-.2 .3-.3.42-.12 .5.16.2.26-.16.36-.36.12z'], ['#a878ee', 'M-.32.04Q-.4-.16-.18-.22 .02-.26.1-.14 .26-.22.36-.08 .1.06-.32.04z']],
  [['#e0a614', 'M0-.48L.14-.15.48-.13.22.1.31.45 0 .26-.31.45-.22.1-.48-.13-.14-.15z'], ['#ffdf5e', 'M0-.36L.1-.1.36-.08.16.08.22.32 0 .18-.22.32-.16.08-.36-.08-.1-.1z']]
];
const WORDS = [[200, 'Legendary!'], [160, 'KAPOW!'], [125, 'WHAP!'], [90, 'Smack!'], [60, 'Slap!'], [0, 'Pat']], GOLD = '#ffd23f';
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const HOP = (() => { let d = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? .55 : 1; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(3) + ' ' + (Math.sin(a) * q).toFixed(3); } return [['#ff8a2a', d + 'z']]; })();
/** The clearing, from noon to nightfall. */
function scene(c, late) {
  const g = c.createLinearGradient(0, 0, 0, GROUND); g.addColorStop(0, mix(mix('#8fdcf2', '#ff9d6b', Math.min(1, late * 1.4)), '#43306b', Math.max(0, late * 2.2 - 1.2))); g.addColorStop(1, mix('#fdf6c9', '#ffc46b', late)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const y = 2.9 + late * 7.6; c.fillStyle = 'rgba(255,240,170,.35)'; c.beginPath(); c.arc(8.75, y, 1.25, 0, 7); c.fill(); c.fillStyle = mix('#ffd84a', '#ff7a3a', late); c.beginPath(); c.arc(8.75, y, .82, 0, 7); c.fill();
  const dusk = col => mix(col, '#3a2a55', late * .42); fill(c, dusk('#a5dba0'), `M0 9.6Q2 7.7 4.4 9 7 7.2 10 9.200V13H0z`); fill(c, dusk('#7cc47c'), 'M0 10.2Q1.8 9 3.6 10 6.2 8.600 10 10.100V13H0z');
  for (const [x, y, z, f] of [[.5, 11, 1, 1], [9.7, 11.1, .85, -1]]) { c.save(); c.translate(x, y); c.scale(z * f, z); line(c, dusk('#8a6a45'), .34, 'M0 0Q.5-2.4.1-4.600'); for (const d of ['M.1-4.600Q1.300-5.600 2.200-4 1-4.700.1-4.600z', 'M.1-4.600Q1.200-6.500 2.400-5.700 1-5.500.1-4.600z', 'M.1-4.600Q-.9-6.300-1.900-5.200-.7-5.300.1-4.600z', 'M.1-4.600Q-1.200-5.200-1.700-3.700-.8-4.700.1-4.600z', 'M.1-4.600Q.9-3.800.8-2.800.2-3.800.1-4.600z']) fill(c, dusk('#4c9f55'), d); c.restore(); }
  fill(c, dusk('#69b357'), `M0 ${GROUND}Q5 ${GROUND - .5} 10 ${GROUND}V13H0z`); fill(c, dusk('#5aa34a'), `M0 ${GROUND + .5}Q5 ${GROUND + .1} 10 ${GROUND + .5}V13H0z`);
  c.save(); c.beginPath(); c.moveTo(1.3, GROUND + .25); c.lineTo(8.7, GROUND + .25); c.lineTo(9.8, 13); c.lineTo(.2, 13); c.clip(); c.fillStyle = dusk('#fff6ea'); c.fillRect(0, GROUND, W, 2); c.fillStyle = 'rgba(224,60,70,.5)'; for (let i = -6; i < 7; i += 2) { c.beginPath(); c.moveTo(5 + i * .62, GROUND + .25); c.lineTo(5 + (i + 1) * .62, GROUND + .25); c.lineTo(5 + (i + 1) * .82, 13); c.lineTo(5 + i * .82, 13); c.fill(); } for (const y of [GROUND + .25, GROUND + 1]) c.fillRect(0, y, W, .36); c.restore();
  fill(c, dusk('#7a4f2e'), 'M-.2.36Q3 .1 5.200.42T10.200.3V1.160Q7.500 1.420 5 1.180T-.2 1.300z'); fill(c, dusk('#8f6039'), 'M-.2.36Q3 .1 5.200.42T10.200.3V.62Q7 .86 5 .7T-.2.76z');
}
const leaves = c => { const r = rng(7); for (let i = 0; i < 46; i++) { const x = i / 45 * 10.6 - .3, y = -.1 + r() * .62 + (i % 3) * .1, a = (r() - .5) * 1.6 + Math.PI / 2, z = .75 + r() * .4; c.save(); c.translate(x, y); c.rotate(a); fill(c, LEAF[i % 3], `M-.1 0Q${z * .4} ${-z * .42} ${z * 1.1} 0 ${z * .4} ${z * .42}-.1 0z`); line(c, 'rgba(255,255,255,.18)', .04, `M0 0H${z * .9}`); c.restore(); } };
const roundbox = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

const CARD = `<rect width="120" height="90" fill="#a9e4ee"/><circle cx="101" cy="22" r="11" fill="#ffd84a"/><path d="M0 66Q28 50 58 62T120 58V90H0z" fill="#7cc47c"/><path d="M0 78Q60 68 120 78V90H0z" fill="#5aa34a"/><path d="M0 0H120V8Q90 14 60 9T0 11z" fill="#7a4f2e"/>${[4, 18, 33, 47, 63, 78, 92, 108].map((x, i) => `<path transform="translate(${x} ${2 + i % 3}) rotate(${70 + i * 17 % 50})" d="M0 0Q7-7 18 0 7 7 0 0z" fill="${LEAF[i % 3]}"/>`).join('')}<path d="M79 8Q77 26 79 47" stroke="${ROPE}" stroke-width="2.600" fill="none"/><g transform="translate(79 46) rotate(9) scale(-11.6 11.6)">${[0, 1, 2, 3, 4].map(i => `<path transform="translate(-1.200 .280) rotate(${-30 + i * 11})" d="M0-.090Q-.500-.300-.900-.050-.500-.050 0 .090z" fill="${PAPER[(i * 2 + 1) % 6]}"/>`).join('')}<g transform="translate(-.620 1.620)">${svg(FAR)}</g><g transform="translate(1.020 1.620)">${svg(FAR)}</g><g transform="translate(-.980 1.660)">${svg(NEAR)}</g><g transform="translate(.600 1.660)">${svg(NEAR)}</g>${svg(BODY)}<g transform="translate(1.300 -1.360) rotate(17)">${svg(EARS2)}</g>${svg(NECK)}${svg(MANE)}${svg(HEAD)}<g transform="translate(.980 -1.340) rotate(-7)">${svg(EARS)}</g><circle cx="1.180" cy="-1.050" r=".115" fill="${INK}"/><circle cx="1.620" cy="-1.070" r=".115" fill="${INK}"/><path d="M.86-1.500Q1.100-1.620 1.300-1.500M1.420-1.520Q1.560-1.620 1.760-1.500" stroke="${INK}" stroke-width=".06" fill="none" stroke-linecap="round"/><path d="M1.680-.820Q1.920-.720 2.200-.840 2.180-.500 1.900-.520 1.700-.560 1.680-.820z" fill="#7a2a22"/><path d="M1.840-.660Q1.960-.720 2.080-.660V-.300Q2.080-.160 1.960-.160T1.840-.300z" fill="#ff7f8f"/></g>${[[52, 80, 0, 20], [104, 82, 2, -14], [68, 84, 5, 0], [110, 66, 1, 40]].map(([x, y, k, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(11)">${svg(CANDY[k])}</g>`).join('')}<path d="M2 88Q8 70 25 62" stroke="#fff2d8" stroke-width="7" fill="none"/><g transform="translate(24 47) rotate(24) scale(13)">${svg(HAND)}</g><path d="M8 30L20 34M4 42L15 43M12 20L23 26" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>`;
const facts = p => p.aim || p.slaps;
/** Every slap of a game as a bar, the fastest one in red. In the levels with a number, a small line shows how fast each one should have been. */
function chart(p, s) {
  const all = s.log || [], A = all.slice(-40), from = all.length - A.length, n = A.length; if (n < 2) return ''; const goal = i => p.aim ? p.aim[from + i] : 0, most = Math.max(...A, ...A.map((_, i) => goal(i))), at = A.indexOf(Math.max(...A)), w = Math.min(22, 300 / n), b = Math.max(3, Math.min(12, w - 2)), h = v => +(v / most * 38).toFixed(1), x = i => +(i * w + (w - b) / 2).toFixed(1), W = Math.ceil(n * w), mean = all.reduce((a, v) => a + v, 0) / all.length, tx = x(at) + b / 2;
  return `<svg class="chart" viewBox="0 0 ${Math.max(W, 90)} 56" width="${Math.max(W, 90)}" height="56" role="img" aria-label="Your slaps, one after the other: ${A.map(num).join(', ')} ${kmh() ? 'km/h' : 'mph'}">${A.map((v, i) => `<path d="M${x(i)} 54v${-Math.max(0, h(v) - 3)}q0-3 3-3h${(b - 6).toFixed(1)}q3 0 3 3v${Math.max(0, h(v) - 3)}z" fill="var(--${i === at ? 'hot' : 'dim'})" stroke-width="0"><title>Slap ${from + i + 1}: ${fast(v)}${goal(i) ? `, should be ${num(goal(i))}` : ''}</title></path>${goal(i) ? `<path d="M${x(i) - 2} ${54 - h(goal(i))}h${b + 4}" stroke="var(--text)" stroke-width="2"/>` : ''}`).join('')}<path d="M0 54.5H${W}" stroke="var(--line)"/><text x="${tx}" y="11" text-anchor="${tx < 14 ? 'start' : tx > Math.max(W, 90) - 14 ? 'end' : 'middle'}" fill="var(--text)" font-size="12" font-weight="700">${num(A[at])}</text></svg>${from ? `Your last ${n} of ${all.length} slaps` : many(n, 'slap')}, ${fast(mean)} on average.${p.aim ? ' The lines are the speeds they should have been.' : ''}`;
}
const tell = (p, s) => { const n = p.aim ? s.slaps : 0; return p.aim ? n < p.aim.length ? `Slap ${n + 1} of ${p.aim.length}: hit it at ${fast(p.aim[n])}. ${num(s.off)} off so far, ${num(p.max)} is the most.` : '' : ''; };

ZOG.add({
  id: 'llamaslam', name: 'Llamaslam', kind: 'Swing and slap', arcade: true, noTime: true, unit: 'piñata',
  goal: 'This llama piñata came alive, and it won\'t give up its candy without a fight. Swing the big foam hand: the faster the slap, the more falls out.',
  theme: { bg: '#dff3c8', rise: '#c5e6a6', line: '#7fb45c', text: '#1f3a14', dim: '#41632f', hot: '#b8321f', ink: '#ffffff' }, art: CARD,
  keys: 'The left and right arrows slap.',
  rules: ['Hold the foam hand and swing it at the llama. It sits on a springy arm, so pull back first and then whip it forward to go faster than your finger. Let go in the middle of a swing and it flies on.', 'The faster the slap, the more treats fall out. A second slap while the llama is still reeling shakes out even more.', 'Meeting it head-on counts too: if it swings toward your hand, that speed is added.', 'You have until the sun goes down. The number in the sun is how many seconds are left.', 'From Medium on, it gets nervous if you wave the hand around right next to it, and hides in the leaves. Swing from a distance!', '<b>Frying pan:</b> it stops slaps from that side. Lift your finger, put it down on the other side and swing before the pan gets there.', '<b>Pot on its head:</b> it takes one really fast slap or a few softer ones to knock it off.', `<b>Bubble:</b> pop it with a gentle push, ${BUBBLE} mph (${Math.round(BUBBLE * 1.609)} km/h) at most. Anything faster bounces off.`, '<b>Hornets:</b> touch their nest and it costs you a heart.', 'In the levels with a number on its belly, hit the llama at just that speed. How far off you were adds up.', 'With <b>Two players</b>, you take turns with the same llama, and nothing keeps the sun up.', 'On a keyboard, the arrow keys slap from either side. How fast depends on the bar at that moment.'],
  options: [{ key: 'kmh', label: 'Speeds in km/h', def: false }], points: (p, s) => s.got + s.fly.length, tell: n => many(n, 'treat'), aside: chart,
  tags: ['Exact'], levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info, head: v.head, best: v.best, tag: v.tag, turns: v.turns, noUndo: v.turns }])), make, start, won, lost,
  clock: (p, s) => p.aim ? `${num(s.off)} off` : p.slaps ? `${s.slaps}/${p.slaps}` : `${p.nests || p.endless ? '♥'.repeat(Math.max(0, s.hp)) + ' ' : ''}${Math.ceil(s.sun / SEC)}`,
  rate: (p, s) => p.aim ? [s.off * 2 <= p.max ? 3 : s.off * 1.35 <= p.max ? 2 : 1, `Stay within ${num(Math.floor(p.max / 2))} for all three stars.`] : 0,
  miles: (p, s) => p.endless && [s.got, [15, 30, 45, 60, 80, 100], n => `at ${n} treats`],
  extra: (p, s) => p.slaps ? `Your fastest slap: ${fast(s.top)}. ${s.top >= 200 ? 'That one will be told in legends!' : s.top >= 150 ? 'The llama is still spinning.' : 'Pull back first, then whip it!'}` : p.aim ? `${num(s.off)} off in ${many(s.slaps, 'slap')}, ${num(p.max)} was the most. ${s.off * 2 < p.max ? 'What a feel for speed!' : ''}` : p.endless ? `${many(s.got, 'treat')} for everyone. Fastest slap: ${fast(s.top)}.` : `Candy for everyone! Fastest slap: ${fast(s.top)}.`,
  status(p, s) {
    if (!s.t) return p.aim ? `Swing the hand at the llama at the speed on its belly: ${fast(p.aim[0])}.` : 'Hold the hand and swing it at the llama, fast!'; if (p.aim) return tell(p, s); if (p.slaps) return s.slaps ? `Fastest so far: ${fast(s.top)}. ${many(p.slaps - s.slaps, 'slap')} left.` : 'Pull back, then whip it!';
    const [v] = act(p, s.i), togo = many(s.left + s.fly.length, 'treat'), life = many(s.hp, 'heart'); return p.endless ? `${many(s.got, 'treat')} so far, ${life} left. ${p.race ? 'Get as many as you can before the sun is down!' : 'Every slap keeps the sun up.'}` : !s.left ? 'That was the last one!' : s.hat === 'bubble' ? `Pop the bubble gently, ${fast(BUBBLE)} at most.` : s.hat === 'pot' ? 'Knock that pot off its head!' : v.pan ? `Get around the pan! ${togo} to go.` : v.nest ? `Mind the hornets! ${togo} to go, ${life} left.` : `${togo} to go${p.nests ? `, ${life} left` : ''}.`;
  },
  view(G) {
    const { p } = G; let said = '', clock = 0, aim = null, seen = null, ghosts = [], key = null, shown = 0, beat = 0;
    const quietly = ZOG.still(), back = layer(W, H, c => scene(c, p.sun ? Math.round((1 - G.s.sun / p.sun) * 40) / 40 : .06)), front = layer(W, 2.4, leaves), wide = () => (G.el.clientWidth || 370) / W / 37;
    const limb = (c, col, w, x0, y0, x1, y1, x2, y2) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); };
    function llama(c, s, face) {
      const lag = near(-s.om * .1, -.75, .75), hot = Math.abs(s.om) > 4.2, turn = Math.abs(shown) < .12 ? .12 * (shown < 0 ? -1 : 1) : shown, trot = quietly ? 0 : Math.sin(s.t * .09) * .05, flap = lag * s.dir; c.save(); c.translate(s.x + Math.sin(s.th) * s.len, TOP + Math.cos(s.th) * s.len); c.rotate(-s.th); c.save(); c.scale(turn, 1);
      for (let i = 0; i < 5; i++) { const a = -.5 + i * .16 - flap * .5 + trot * 2; c.save(); c.translate(-1.2, .28); c.rotate(a); c.fillStyle = PAPER[(i * 2 + 1) % 6]; c.beginPath(); c.moveTo(0, -.09); c.quadraticCurveTo(-.5, -.3, -.95 + (i % 2) * .15, -.05); c.quadraticCurveTo(-.5, -.05, 0, .09); c.fill(); c.restore(); }
      for (const [x, q] of [[-.62, 1], [1.02, -1]]) stamp(c, FAR, x, 1.62, 1, false, flap * .8 + trot * q); for (const [x, q] of [[-.98, -1], [.6, 1]]) stamp(c, NEAR, x, 1.66, 1, false, flap + trot * q); stamp(c, BODY, 0, 0, 1);
      if (p.treats && s.left < p.treats * .3) stamp(c, TEAR, -.45, 1.05, 1.05); else if (p.treats && s.left < p.treats * .65) stamp(c, PLASTER, -.45, 1.1, 1, false, -.5);
      const nod = near(flap * .35, -.25, .25); c.save(); c.translate(.8, .3); c.rotate(nod); c.translate(-.8, -.3); stamp(c, EARS2, 1.3, -1.36, .95, false, .3 - flap * .3); stamp(c, TOPHALF, 0, 0, 1); stamp(c, EARS, .98, -1.34, 1, false, -.12 - flap * .3);
      if (face !== 'ow' && face !== 'laugh' && face !== 'dizzy') { const dx = (s.h.x - s.x) * (turn < 0 ? -1 : 1) - 1.3, dy = s.h.y - (TOP + s.len - 1), d = Math.sqrt(dx * dx + dy * dy) || 1, z = face === 'scared' ? .07 : .115; for (const e of [1.1, 1.54]) dot(c, INK, e + dx / d * .1, -1.08 + dy / d * .11, z); }
      sprite(c, 'll' + face, [.6, -1.8, 1.9, 1.8], 0, 0, 1, FACE[face]);
      if (s.hat === 'pot') { const u = 1 - near(s.pot / POT, 0, 1); stamp(c, POTHAT, 1.3, -1.12 - u * .25, .72, false, u * .35 + .05); } if (s.pan && !hot && s.hat !== 'bubble') stamp(c, PAN, 2.2, .5, .95, false, 2.95); c.restore(); c.restore();
      if (p.aim && s.slaps < p.aim.length) { roundbox(c, INK, -1, .32, 2, 1.12, .16); roundbox(c, '#fffdf4', -.92, .4, 1.84, .96, .12); caption(c, num(p.aim[s.slaps]), 0, .89, num(p.aim[s.slaps]) > 199 ? .76 : .86, '#b8321f', null); }
      if (s.hat === 'bubble') sprite(c, 'llbub', [-2.7, -2.7, 5.4, 5.4], .2 * turn, .4, 1 + Math.sin(s.t * .07) * .015, b => { const g = b.createRadialGradient(-.6, -.7, .3, 0, 0, 2.6); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(.8, 'rgba(190,240,255,.24)'); g.addColorStop(1, 'rgba(255,200,240,.6)'); b.fillStyle = g; b.beginPath(); b.arc(0, 0, 2.6, 0, 7); b.fill(); b.strokeStyle = 'rgba(255,255,255,.9)'; b.lineWidth = .07; b.stroke(); b.lineWidth = .17; b.beginPath(); b.arc(0, 0, 2.15, 3.5, 4.4); b.stroke(); });
      c.restore();
    }
    const paint = sketch(G, W, H, c => {
      if (!go.going) shown = G.s.dir; const s = G.s, [v] = act(p, s.i), h = s.h, on = s.t > 0, late = p.sun ? 1 - s.sun / p.sun : 0, last = s.fx.find(e => e.k === 'slap'), shaky = s.halt && last ? Math.min(.28, last.m[0] / 600) : 0; back(c, p.sun ? Math.round(late * 40) : ''); c.save(); if (shaky) c.translate(Math.sin(beat * 2.7) * shaky, Math.cos(beat * 3.9) * shaky);
      if (p.sun && !p.done) caption(c, Math.ceil(s.sun / SEC), 8.75, 2.9 + Math.round(late * 40) / 40 * 7.6, .78, '#7a2a10', null);
      // what you've got back so far
      (s.sat || []).forEach(([k, x], i) => stamp(c, CANDY[k], x, GROUND + .55 + (i % 3) * .28, .92));
      if (v.nest) { const [x, y] = v.nest, a = Math.sin(s.t * .03) * .05; c.strokeStyle = '#5a3413'; c.lineWidth = .1; c.beginPath(); c.moveTo(x, TOP); c.lineTo(x, y - .9); c.stroke(); stamp(c, NEST, x, y, .95, false, a); for (let i = 0; i < 3; i++) { const q = s.t * .06 + i * 2.1, X = x + Math.cos(q) * (1 + i * .12), Y = y + Math.sin(q * 1.7) * .8; dot(c, 'rgba(255,255,255,.75)', X - .05, Y - .12, .11); dot(c, '#ffc62e', X, Y, .11); dot(c, INK, X + .06, Y, .055); } }
      const gx = s.x + Math.sin(s.th) * s.len, gy = TOP + Math.cos(s.th) * s.len; if (s.len > -1) { const mx = (s.x + gx) / 2 - s.om * .04, my = (TOP + gy) / 2; limb(c, '#9c7238', .2, s.x, TOP - .4, mx, my, gx, gy + .1); c.setLineDash([.14, .12]); limb(c, ROPE, .15, s.x, TOP - .4, mx, my, gx, gy + .1); c.setLineDash([]); }
      const hot = Math.abs(s.om) > 4.2, quick = h.on && Math.sqrt(h.vx * h.vx + h.vy * h.vy) > 26 && !h.out, face = last && last.a < 26 ? 'ow' : hot ? 'dizzy' : s.fx.some(e => 'tickle clang boing took fled'.includes(e.k)) ? 'laugh' : quick || s.fear > 14 ? 'scared' : Math.floor(s.t / 100) % 3 === 1 ? 'tongue' : 'smug';
      if (s.len > -4) llama(c, s, face); front(c);
      for (const e of s.fly) stamp(c, CANDY[e.k], e.x, e.y, .95, false, e.a * .13 * (e.k % 2 ? 1 : -1));
      // the hand, on its springy arm
      const lean = near(h.vx * .006, -.5, .5), speed = Math.sqrt(h.vx * h.vx + h.vy * h.vy); if (speed > 24 && h.on) ghosts.forEach((q, i) => { c.globalAlpha = .07 + .06 * i; stamp(c, HAND, q[0], q[1], 1.02, q[2], q[3]); }); c.globalAlpha = 1; ghosts.push([h.x, h.y, h.x < s.x, lean]); if (ghosts.length > 3) ghosts.shift();
      const wx = h.x - Math.sin(lean) * -1.2 * 0, bx = W / 2 + (h.x - W / 2) * .55, cy = h.y + 1.2; for (const [col, w, dash] of [['#c9a469', .44, 0], ['#fff2d8', .34, 0], ['#d8b67c', .34, 1]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; if (dash) c.setLineDash([.12, .16]); c.beginPath(); c.moveTo(bx, H + .3); c.quadraticCurveTo(wx - h.vx * .035, (cy + H) / 2 + .4, wx - Math.sin(lean) * 1.1, cy); c.stroke(); c.setLineDash([]); } c.lineCap = 'round';
      const woozy = s.stun ? Math.sin(s.t * .5) * .3 : 0; stamp(c, HAND, h.x, h.y, 1.02, h.x < s.x, Math.abs(lean + woozy) < .008 ? 0 : lean + woozy); if (s.stun) for (let i = 0; i < 3; i++) { const a = s.t * .12 + i * 2.1; dot(c, GOLD, h.x + Math.cos(a) * .9, h.y - 1.5 + Math.sin(a) * .25, .11); }
      for (const f of s.fx) {
        const a = Math.min(1, f.a / 55), x = near(f.x, 2, 8), y = near(f.y, 2.4, 10.5); if (f.k === 'slap') {
          const [mph, n, combo, goal] = f.m, z = .8 + Math.min(1.2, mph / 130), q = f.a / 80; if (q < .22) { c.globalAlpha = 1 - q * 3.5; stamp(c, HOP, f.x, f.y, z * (1 + q * 3), false, 1); c.globalAlpha = 1; } for (let i = 0; i < 8 + mph / 12 && q < .5; i++) { const u = i * 2.4, m = z * (.8 + q * 5); c.globalAlpha = 1 - q * 2; c.save(); c.translate(f.x + Math.cos(u) * m, f.y + Math.sin(u) * m + q * q * 5); c.rotate(u + q * 9); c.fillStyle = PAPER[i % 6]; c.fillRect(-.14, -.08, .28, .16); c.restore(); }
          const off = goal ? Math.abs(mph - goal) : 0; c.globalAlpha = Math.min(1, 3 - q * 3); const top = near(f.y - 1.6 - q * .8, 2.2, 9); caption(c, goal ? off ? `${num(off)} off` : 'Spot on!' : WORDS.find(w => mph >= w[0])[1], x, top, goal ? .78 : .8 + Math.min(.5, mph / 400), goal && off > 25 ? '#ffb9a0' : GOLD); caption(c, fast(mph), x, top + 1.1, 1.05, '#fff'); if (combo > 1 && n) caption(c, `${combo} in a row!`, x, top + 2, .56, '#d4f7b0'); c.globalAlpha = 1;
        } else {
          const t = { tickle: 'Hee hee! Faster!', clang: 'Clang!', clonk: 'Clonk!', potoff: 'Off with the pot!', boing: 'Boing! Gently!', pop: 'Pop!', sting: 'Ouch! Hornets!', took: 'It ate one of yours!', fled: 'It got scared!' }[f.k]; const Y = y - 1.2 - a * .7, sunny = p.sun && Math.abs(Y - 2.9 - Math.round(late * 40) / 40 * 7.6) < 1.5 ? 7.45 - ZOG.girth(t) * .36 : W; c.globalAlpha = Math.min(1, 2.4 - a * 2.4); caption(c, t, Math.min(sunny, W / 2 + near(x - W / 2, -1.2, 1.2)), Y, .72, f.k === 'sting' || f.k === 'took' ? '#ffb9a0' : '#fff'); c.globalAlpha = 1;
          if (f.k === 'potoff') stamp(c, POTHAT, f.x + a * 5 * (f.x < 5 ? 1 : -1), f.y - a * 6 + a * a * 9, .9, false, a * 9);
        }
      }
      if (p.aim || p.slaps) { const n = p.slaps || p.aim.length, w = Math.min(.5, 8 / n); for (let i = 0; i < n; i++) dot(c, i < s.slaps ? '#b8321f' : 'rgba(255,255,255,.75)', W / 2 + (i - (n - 1) / 2) * w, H - .4, .15); } else caption(c, p.endless ? s.got : `${s.got} of ${s.got + s.left + s.fly.length}`, W / 2, H - .42, .62, '#fff', '#7a1f14');
      if (s.top && !p.aim) caption(c, `Top ${fast(s.top)}`, .35, 2.15, .48, '#fff', '#1f3a14', 'left');
      if (key) { roundbox(c, INK, 2.9, 9.5, 4.2, .5, .25); roundbox(c, GOLD, 2.98, 9.58, 4.04 * key.v, .34, .17); }
      if (!go.going && !G.won) { c.fillStyle = 'rgba(31,58,20,.88)'; c.fillRect(0, 8.7, W, 2.2); caption(c, on ? 'Paused' : G.pair ? `${G.pair}, swing!` : 'Swing the hand', W / 2, 9.4, .85, '#fff', null); caption(c, on ? 'Touch the board to go on' : facts(p) ? 'Pull back, then whip it' : 'Fast, right at the llama', W / 2, 10.25, .6, '#d9f2c4', null); } c.restore();
    });
    const keep = () => { const R = G.rec, s = G.s; if (!R || G.pair) return; if (s.top > (R.top || 0)) R.top = s.top; if (p.endless) R.peak = Math.max(R.peak || 0, s.got); };
    function step(dt) {
      clock += dt; const s = G.s, n = Math.floor(clock * SEC + 1e-6); let i = 0; if (s !== seen) { seen = s; s.h.on = 0; aim = null; ghosts = []; }
      while (i < n) {
        i++; clock -= 1 / SEC; go.mark(); beat++; if (key) { if (key.go) { key.go++; const u = key.go / 10; aim = [s.x + key.d * (-4.4 + 7 * u * u * (.35 + key.p * 1.05)), key.y]; if (key.go > 13) { key.go = 0; aim = null; s.h.on = 0; } } else key.v = Math.abs(((beat / 55) % 2) - 1); }
        const was = s.slaps; tick(p, s, aim && i < n ? [s.h.ax + (aim[0] - s.h.ax) / (n - i + 1), s.h.ay + (aim[1] - s.h.ay) / (n - i + 1)] : aim, wide()); if (s.slaps !== was || p.endless) keep(); if (won(p, s) || lost(p, s)) { keep(); aim = null; paint(); return G.check(); }
      }
      shown += (s.dir - shown) * (1 - .7 ** go.n); const t = [s.left, s.hp, s.got, s.i, s.hat, s.slaps, s.fly.length, s.t > 0, s.top, p.sun ? Math.ceil(s.sun / SEC) : 0].join(); if (t !== said) { said = t; G.live(); } go.show(paint, clock);
    }
    const go = live(G, step, () => { aim = null; G.s.h.on = 0; paint(); }, s => [[s, 'x', 'len', 'th', 'om', { tag: s.i }], [s.h, 'x', 'y', 'vx', 'vy', { tag: s.h.on }], ...s.fly.map(e => [e, 'x', 'y', 'a']), ...s.fx.map(e => [e, 'a'])]);
    return {
      w: W, h: H, step, draw: paint, drag(x, y, x0, y0, first) { go.begin(); if (first || !G.s.h.on) { if (G.s !== seen) seen = G.s; grab(G.s, near(first ? x0 : x, .2, 9.8), near((first ? y0 : y) - PALM, .5, H)); key = null; } aim = [near(x, -1, 11), near(y - PALM, 0, H)]; return true; },
      drop() { aim = null; }, tap() { go.begin(); },
      key(k) { if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== ' ' && k !== 'Enter') return false; const s = G.s; go.begin(); if (!key) { key = { v: 0, go: 0 }; if (k === ' ' || k === 'Enter') return true; } if (key.go || k === ' ' || k === 'Enter') return true; const B = body(s); key.d = k === 'ArrowRight' ? 1 : -1; key.p = key.v; key.go = 1; key.y = near(B[1] + .6, 2, 9); if (G.s !== seen) seen = G.s; grab(s, s.x - key.d * 4.4, key.y); return true; }
    };
  }
});
ZOG.get('llamaslam').parts = { tick, act, body, slap, grab, done, over, won, lost, LV, W, H, TOP, PALM, BUBBLE, POT, MPH };
}
