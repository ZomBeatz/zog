/* Quillpop: a hedgehog got invited to a balloon party. Its quills fly straight up with a streamer behind them, and every balloon they touch bursts into two smaller ones. */
{
const { rng, int, pick, shuffle, many, sketch, layer, sprite, stamp, dot, oval, svg, caption, live, HUES } = ZOG;
const W = 10, H = 13.5, TOP = 1.05, FLOOR = 12.3, SEC = 60, G1 = 8.5 / 3600, ME = .33;
/* By size, 1 to 4: how big a balloon is, how high it bounces and how fast it drifts. */
const R = [0, .3, .5, .77, 1.08], UP = [0, 2.6, 4, 5.7, 7.3], VX = [0, 2.15, 1.85, 1.6, 1.35].map(v => v / SEC), LEAP = UP.map(h => Math.sqrt(2 * G1 * h)), DIP = [0, 2, 2.7, 3.4, 4].map(h => Math.sqrt(2 * G1 * h));
const RUN = 5.4 / SEC, FLY = 14.5 / SEC, HOP = Math.sqrt(2 * G1 * 1.5), READY = 80, SAFE = 130, STUCK = 210, SLOW = 420, RAPID = 540, WAX = 15 * SEC, ENDLESS = 'endless';
/* Kinds of balloon: 0 plain, 1 foil (takes two quills), 2 floater (stays up under the ceiling until it's popped). */
/* mix = the balloons in each room, one of the lists is picked. bits = what a room can have. wax = seconds until the candle burns out. gift = how often a present falls out of a balloon that bursts (1 is about one in six). */
const LV = {
  easy: { name: 'Easy', info: '3 rooms, slow balloons', v: .82, hp: 3, mix: [[[2, 1], [2, 2]], [[3], [2, 2, 1]], [[3, 1], [2, 2, 2]]], bits: [[], ['shelf'], []], gift: 1 },
  medium: { name: 'Medium', info: '4 rooms, shelves and a candle', v: .96, hp: 3, wax: 70, mix: [[[3], [2, 2, 1]], [[3, 2], [2, 2, 2]], [[3, 2, 1], [3, 3]], [[4], [3, 2, 2]]], bits: [[], ['shelf'], ['float'], ['shelves']], gift: .8 },
  hard: { name: 'Hard', info: '5 rooms, wind and sleepy balloons', v: 1.09, hp: 3, wax: 66, mix: [[[3, 2], [2, 2, 2, 1]], [[3, 3], [4]], [[3, 2, 2], [4]], [[3, 3, 2], [4, 2]], [[4, 3], [3, 3, 3]]], bits: [['wind'], ['float'], ['foil', 'shelf'], ['wind', 'shelves'], ['float', 'foil']], gift: .45 },
  expert: { name: 'Expert', info: '6 rooms, everything at once', v: 1.19, hp: 3, wax: 60, mix: [[[3, 3], [4]], [[4, 2], [3, 3, 2]], [[3, 3, 2], [4, 2, 2]], [[4, 3], [3, 3, 3]], [[4, 3, 2], [3, 3, 3, 2]], [[4, 4], [4, 3, 3]]], bits: [['wind', 'foil'], ['float', 'shelf'], ['foil', 'shelves'], ['wind', 'float'], ['foil', 'float', 'shelf'], ['wind', 'foil', 'float']], gift: .4 },
  master: { name: 'Master', info: '4 rooms, one heart, no presents', v: 1.02, hp: 1, wax: 75, mix: [[[3, 1], [2, 2, 2]], [[3, 2], [2, 2, 2, 1]], [[3, 3], [4]], [[4, 2], [3, 3, 2]]], bits: [['foil'], ['wind', 'shelf'], ['float', 'shelves'], ['wind', 'foil']], gift: 0 }
};
const GIFTS = ['shield', 'twin', 'hang', 'rapid', 'slow'], LOOKS = 6;
const near = (x, a, b) => Math.max(a, Math.min(b, x));
/** One room of the party. */
function room(r, V, i, look) {
  const last = V.mix.length - 1, mix = pick(r, V.mix[Math.min(i, last)]), bits = V.bits[Math.min(i, last)], sh = [], b = [], loot = [], full = r() < .5;
  if (bits.includes('shelf')) { const w = 2.2 + r() * 1.2, side = int(r, 3); sh.push([side === 0 ? 0 : side === 1 ? W - w : (W - w) / 2 + r() * 1.6 - .8, 6 + r() * 1.6, w]); }
  if (bits.includes('shelves')) { const y = 5.8 + r(), w = 2.1 + r() * .7; if (full) sh.push([0, y, w], [W - w, y + 1.4 - r() * 1.2, w]); else sh.push([1.9 + r() * .4, y, 2], [W - 4.1 - r() * .4, y + 1.5, 2]); }
  const hot = [...mix.keys()].sort((a, c) => mix[c] - mix[a]), kind = mix.map(() => 0); if (bits.includes('float')) kind[hot[hot.length > 1 && r() < .5 ? 1 : 0]] = 2; if (bits.includes('foil')) { const k = hot.find(q => !kind[q] && mix[q] > 1); if (k !== undefined) kind[k] = 1; }
  const slots = shuffle(r, mix.length > 2 ? [1.6, 8.4, 3.3, 6.7] : [2, 8]), cols = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7]); // colors only make it look nice
  mix.forEach((k, n) => { const x = near(slots[n % slots.length] + r() * .6 - .3, R[k] + .1, W - R[k] - .1), y = kind[n] === 2 ? TOP + R[k] + r() * 1.5 : FLOOR - R[k] - UP[k] * (.72 + r() * .28); b.push([x, Math.max(TOP + R[k] + .05, y), k, r() < .5 ? 1 : -1, kind[n], cols[n % 8]]); });
  for (const q of b) for (let n = 0; n < 8; n++) for (const [a, y, w] of sh) if (q[0] > a - R[q[2]] && q[0] < a + w + R[q[2]] && q[1] > y - R[q[2]] && q[1] < y + .4 + R[q[2]]) q[1] = y - R[q[2]] - .05; // nobody starts inside a shelf
  const all = mix.reduce((n, k) => n + 2 ** k - 1, 0), kinds = V.wax ? [...GIFTS, 'time'] : GIFTS; let had = ''; // the last one to burst holds nothing, because the room is done then
  for (let n = 1; n < all && loot.length < 3; n++) if (r() < V.gift / 6) { const k = V.care && !loot.some(q => q[1] === 'heart') && r() < V.care ? 'heart' : pick(r, kinds.filter(k => k !== had)); loot.push([n, had = k]); }
  return { look, b, sh, loot, wind: bits.includes('wind') ? (r() < .5 ? 1 : -1) : 0, wax: (V.wax || 0) * SEC };
}
/** Endless: room i, a little harder than the one before. */
function climb(i) {
  const n = Math.min(9, 1 + Math.floor(i / 2)), mixes = [[[2, 1], [2, 2]], [[3], [2, 2, 1]], [[3, 1], [2, 2, 2]], [[3, 2], [2, 2, 2, 1]], [[3, 3], [4]], [[3, 3, 2], [4, 2]], [[4, 3], [3, 3, 3]], [[4, 3, 2], [3, 3, 3, 2]], [[4, 4], [4, 3, 3]], [[4, 4, 2], [4, 3, 3, 2]]];
  const bits = [[], ['shelf'], ['float'], ['wind'], ['foil'], ['shelves'], ['wind', 'float'], ['foil', 'shelf'], ['float', 'shelves'], ['wind', 'foil'], ['float', 'foil', 'shelf']]; return { v: Math.min(1.35, .85 + i * .022), wax: Math.max(48, 74 - i), mix: [mixes[n - 1 + (i % 2 && n < 10 ? 1 : 0)]], bits: [i < 8 ? bits[i] : bits[5 + (i * 5 + 1) % 6]], gift: .75, care: i % 4 === 3 ? .6 : 0 };
}
const HOUSE = new Map(); // endless rooms are made when you get there
function roomOf(p, i) {
  if (!p.endless) return p.rooms[Math.min(i, p.rooms.length - 1)]; const k = p.seed + '.' + i; if (!HOUSE.has(k)) { if (HOUSE.size > 8) HOUSE.clear(); HOUSE.set(k, room(rng(p.seed + i * 7919), climb(i), 0, (p.seed + i) % LOOKS)); } return HOUSE.get(k);
}
const pace = (p, i) => p.endless ? climb(i).v : p.v;
function make(r, level) {
  if (level === ENDLESS) return { endless: 1, seed: int(r, 1e9), hp: 3 };
  const V = LV[level], from = int(r, LOOKS); return { rooms: V.mix.map((_, i) => room(r, V, i, (from + i) % LOOKS)), v: V.v, hp: V.hp };
}
const blow = ([x, y, k, d, q, c]) => ({ x, y, vx: d * VX[k], vy: 0, k, q, c, w: 0, z: 0 });
/** Walk into room i. */
function enter(p, s, i) { const q = roomOf(p, i); s.i = i; s.b = q.b.map(blow); s.sh = []; s.burst = 0; s.drop = []; s.rest = READY; s.done = 0; s.rt = 0; s.wax = q.wax; s.late = 0; s.slow = 0; }
function start(p) { const s = { i: 0, t: 0, rt: 0, x: W / 2, tx: W / 2, face: 1, hp: p.hp, safe: 0, pow: '', gun: 0, shield: 0, slow: 0, pops: 0, shots: 0, cold: 0, fx: [] }; enter(p, s, 0); return s; }
/** How hard the wind blows, and which way. It turns around every six seconds, with a short lull in between. */
const wind = (q, t) => { if (!q.wind) return 0; const u = t % 720, a = u % 360, k = Math.min(1, a / 50, (360 - a) / 50); return q.wind * (u < 360 ? 1 : -1) * k * .85 / SEC; };
const over = (p, s) => s.hp <= 0 || !p.endless && s.i >= p.rooms.length;
const fx = (s, k, x, y, m) => { s.fx.push({ k, x, y, a: 0, m }); };
/** Fire a quill. It flies all the way up to the ceiling, and the next one has to wait until it's gone. Some presents change that: two at once, or little ones without a streamer as fast as you can tap. */
function shoot(p, s) {
  const quick = s.pow === 'rapid'; if (over(p, s) || s.rest || s.done || s.cold || s.sh.filter(q => !q.stuck).length >= (quick ? 6 : s.pow === 'twin' ? 2 : 1)) return false; if (s.sh.length > 6) s.sh.shift();
  s.sh.push({ x: s.x, y: FLOOR - .85, stuck: 0, dart: quick ? 1 : 0 }); s.shots++; s.cold = 7; return true;
}
function pop(p, s, i) {
  const b = s.b[i]; s.pops++; if (b.q === 1 && !b.w) { b.w = 1; b.vy = -HOP; fx(s, 'dent', b.x, b.y, b.k); return; } // foil needs a second one
  s.b.splice(i, 1); fx(s, 'pop', b.x, b.y, [b.k, b.q, b.c]); if (b.k > 1) for (const d of [-1, 1]) { const k = b.k - 1; s.b.push({ x: near(b.x + d * R[k] * .7, R[k], W - R[k]), y: b.y, vx: d * VX[k], vy: -HOP, k, q: 0, c: b.c, w: 0, z: 0 }); }
  s.burst++; const e = roomOf(p, s.i).loot.find(e => e[0] === s.burst); if (e && s.b.length) { s.drop.push({ x: near(b.x, .6, W - .6), y: b.y, k: e[1], t: 0 }); fx(s, 'open', b.x, b.y); }
}
/** Move one balloon. f = how much time passes in this tick. */
function drift(s, q, b, f, push) {
  const r = R[b.k], up = b.q === 2, g = up ? -G1 : G1; b.x += (b.vx + push) * f; b.vy += g * f; b.y += b.vy * f; if (b.z) b.z--;
  if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); } if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx); }
  if (b.y > FLOOR - r) { b.y = FLOOR - r; b.vy = up ? -Math.abs(b.vy) : -LEAP[b.k]; b.z = 8; } if (b.y < TOP + r) { b.y = TOP + r; b.vy = up ? DIP[b.k] : Math.abs(b.vy); if (up) b.z = 8; }
  for (const [a, y, w] of q.sh) {
    const nx = near(b.x, a, a + w), ny = near(b.y, y, y + .4), dx = b.x - nx, dy = b.y - ny; if (dx * dx + dy * dy >= r * r) continue;
    if (b.x > a && b.x < a + w) { if (b.y < y + .2) { b.y = y - r; b.vy = up ? -Math.abs(b.vy) : -LEAP[b.k]; } else { b.y = y + .4 + r; b.vy = up ? DIP[b.k] : Math.abs(b.vy); } b.z = 8; } else { const d = dx > 0 ? 1 : -1; b.vx = d * Math.abs(b.vx); b.x += d * .02; }
  }
}
/** Would balloon b touch a hedgehog standing at x? */
const touch = (b, x) => { const dx = b.x - x, dy = b.y - (FLOOR - .42), m = R[b.k] + ME; return dx * dx + dy * dy < m * m; };
/** Does a streamer at x, reaching up to y, touch balloon b? to: where it ends below, if it doesn't go down to the floor. */
const hits = (b, x, y, to = H) => { const dx = b.x - x, dy = b.y < y ? b.y - y : b.y > to ? b.y - to : 0, m = R[b.k] + .05; return dx * dx + dy * dy < m * m; };
/** One sixtieth of a second. */
function tick(p, s) {
  s.t++; if (s.fx.length) s.fx = s.fx.filter(e => ++e.a < 42); if (s.safe) s.safe--; if (s.cold) s.cold--; const q = roomOf(p, s.i);
  const d = s.tx - s.x; s.x = near(s.x + near(d, -RUN, RUN), .45, W - .45); if (Math.abs(d) > .04) s.face = d > 0 ? 1 : -1;
  if (s.rest) { s.rest--; return; } s.rt++;
  if (s.done) { s.sh = []; if (++s.done > 75) { if (p.endless || s.i + 1 < p.rooms.length) enter(p, s, s.i + 1); else s.i++; } return; }
  const f = pace(p, s.i) * (s.slow ? .45 : 1), push = wind(q, s.rt); if (s.slow) s.slow--; if (s.gun && !--s.gun && s.pow === 'rapid') s.pow = '';
  for (const b of s.b) drift(s, q, b, f, push);
  for (let i = s.sh.length - 1; i >= 0; i--) {
    const h = s.sh[i]; if (h.stuck) { if (!--h.stuck) { s.sh.splice(i, 1); continue; } } else {
      h.y -= FLY * (h.dart ? 1.2 : 1); // past the shelves, all the way to the ceiling
      if (h.y < TOP + .1) { if (s.pow === 'hang' && !h.dart) { h.y = TOP + .1; h.stuck = STUCK; } else { if (!h.dart) fx(s, 'miss', h.x, TOP + .1); s.sh.splice(i, 1); continue; } }
    }
    const n = s.b.findIndex(b => hits(b, h.x, h.y, h.dart ? h.y + .8 : H)); if (n >= 0) { pop(p, s, n); s.sh.splice(i, 1); }
  }
  for (const e of s.drop) { if (e.y < FLOOR - .36) e.y += 3.4 / SEC; else e.t++; if (Math.abs(e.x - s.x) < .75 && e.y > FLOOR - 1.2) { e.t = 999; if (e.k === 'heart') s.hp = Math.min(3, s.hp + 1); else if (e.k === 'shield') s.shield = 1; else if (e.k === 'slow') s.slow = SLOW; else if (e.k === 'time') { s.wax = Math.min(q.wax, s.wax + WAX); s.late = 0; } else { s.pow = e.k; s.gun = e.k === 'rapid' ? RAPID : 0; } s.had = [e.k, s.t]; fx(s, 'gift', s.x, FLOOR - 1.3, e.k); } } s.drop = s.drop.filter(e => e.t < 480);
  if (!s.safe) { const b = s.b.find(b => touch(b, s.x)); if (b) { b.vy = -LEAP[b.k]; b.y = Math.min(b.y, FLOOR - R[b.k] - .1); s.safe = SAFE; if (s.shield) { s.shield = 0; fx(s, 'saved', s.x, FLOOR - 1.3); } else { s.hp--; s.pow = ''; fx(s, 'ow', s.x, FLOOR - 1.3); if (s.hp <= 0) return; } } }
  if (!s.b.length) { s.done = 1; s.slow = 0; fx(s, 'clear', W / 2, 5); return; }
  if (q.wax) { if (s.wax) { if (!--s.wax) fx(s, 'dark', W / 2, 4); } else if (++s.late % 480 === 60 && s.b.length < 14) { const x = s.x < W / 2 ? W - 1.2 : 1.2; s.b.push({ x, y: TOP + R[2], vx: x > 5 ? -VX[2] : VX[2], vy: 0, k: 2, q: 0, c: 10, w: 0, z: 0 }); } }
}
const won = (p, s) => p.endless ? s.hp <= 0 : s.hp > 0 && s.i >= p.rooms.length, lost = (p, s) => !p.endless && s.hp <= 0 && `You made it to room ${s.i + 1} of ${p.rooms.length}. ${s.b.length < 3 ? `Only ${many(s.b.length, 'balloon')} left in it!` : 'The balloons are telling everyone about it.'}`;

/* ---------- Looks ---------- */
const spikes = (a, b, n, x, y, q, z) => { let d = ''; for (let i = 0; i <= n * 2; i++) { const u = (a + (b - a) * i / n / 2) * Math.PI / 180, m = i % 2 ? z : q; d += (i ? 'L' : 'M') + (x + Math.cos(u) * m).toFixed(3) + ' ' + (y - Math.sin(u) * m).toFixed(3); } return d + `L${x} ${y}z`; };
const HOG = [['#54382a', spikes(62, 238, 10, .02, -.4, .43, .6)], ['#7c5640', spikes(66, 228, 8, .04, -.4, .36, .49)], ['#e9b98a', oval(-.14, -.02, .13, .07) + oval(.2, -.02, .13, .07)], ['#f8dcb6', 'M.02-.74Q.36-.8.46-.5 .72-.44.72-.34 .68-.2.42-.12 .2-.02-.06-.08-.2-.36.02-.74z'], ['#eebd92', oval(.02, -.62, .1, .11)], ['#f59a9a', oval(.3, -.26, .08, .05)], ['#ffffff', oval(.32, -.5, .1, .11)], ['#2a1a18', oval(.35, -.49, .055, .065) + oval(.72, -.36, .065, .055)], ['#7a3a30', 'M.46-.24Q.56-.18.64-.25L.62-.2Q.54-.13.45-.2z']];
const HAT = [['#e0315a', 'M-.2-.72L.08-1.16 .3-.72Q.05-.64-.2-.72z'], ['#ffd23f', 'M-.1-.88L.2-.92 .25-.82-.15-.8z'], ['#ffffff', oval(.08, -1.17, .075)]];
const FIGHT = ['#ffd9d0', '#dbe7ff', '#fff1c0', '#d4f4db', '#eadcff', '#ffe3c8', '#cdf4f6', '#ffe0ee', '#efd9c6', '#eef7c4', '#c9d0ea', '#fff'];
const STAR = (() => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, b = a + Math.PI / 5, q = i % 2 ? .7 : 1.26, z = i % 2 ? 1.26 : .7, x = Math.cos(a) * q, y = Math.sin(a) * q, X = Math.cos(b) * z, Y = Math.sin(b) * z; d += (i ? 'Q' + (x * 1.04).toFixed(3) + ' ' + (y * 1.04).toFixed(3) + ' ' : 'M') + ((x + X) / 2).toFixed(3) + ' ' + ((y + Y) / 2).toFixed(3); } const a = -Math.PI / 2, X = Math.cos(a + Math.PI / 5) * .7, Y = Math.sin(a + Math.PI / 5) * .7; return d + `Q0-1.31 ${(X / 2).toFixed(3)} ${((Y - 1.26) / 2).toFixed(3)}z`; })();
/** A balloon of radius 1. The eyes that follow you are added on top. */
function skin(k, q, c, w) {
  const col = q === 1 ? '#b9c6da' : q === 2 ? '#c9a6f0' : HUES[c], P = d => new Path2D(d);
  k.fillStyle = q === 1 ? '#8d9cb5' : q === 2 ? '#9d74cf' : col; k.fill(P(q === 1 ? 'M-.12.55H.12L.24 1.02H-.24z' : 'M-.14.96H.14L.24 1.2H-.24z'));
  if (q === 1) { k.fillStyle = '#7f8fa9'; k.fill(P(STAR)); k.save(); k.scale(.93, .93); k.fillStyle = col; k.fill(P(STAR)); k.restore(); k.fillStyle = 'rgba(255,255,255,.75)'; k.fill(P('M-.86-.38L-.4-.42-.16-.88-.04-.7-.3-.24-.76-.2z')); k.fillStyle = 'rgba(90,105,135,.45)'; k.fill(P('M.58.78L.3.5 .46.36zM-.6.74L-.32.5-.46.36zM.94-.28L.62-.16.66-.36z')); }
  else { k.fillStyle = 'rgba(40,10,40,.28)'; k.beginPath(); k.arc(0, 0, 1, 0, 7); k.fill(); k.fillStyle = col; k.beginPath(); k.arc(0, 0, .95, 0, 7); k.fill(); k.fillStyle = 'rgba(40,10,40,.14)'; k.fill(P('M-.62.72A.95.95 0 0 0 .95 0 1.2 1.2 0 0 1-.62.72z')); k.fillStyle = 'rgba(255,255,255,.62)'; k.fill(P('M-.72-.22Q-.66-.66-.24-.76-.2-.62-.4-.52-.58-.4-.6-.18-.68-.14-.72-.22z')); }
  k.fillStyle = k.strokeStyle = '#2a1230'; k.lineWidth = .09; if (q === 2) { k.stroke(P('M-.46-.06Q-.3.08-.14-.06M.14-.06Q.3.08.46-.06M-.1.3Q0 .36.1.3')); return; }
  k.fillStyle = '#fff'; k.beginPath(); k.arc(-.27, -.08, .2, 0, 7); k.fill(); k.beginPath(); k.arc(.27, -.08, .2, 0, 7); k.fill(); k.lineWidth = .1; k.stroke(P(w ? 'M-.24.42L-.1.32 .02.42 .14.32 .26.42M-.5-.34L-.12-.2M.5-.34L.12-.2' : 'M-.24.3Q0 .56.24.3M-.48-.36L-.14-.26M.48-.36L.14-.26'));
  if (w) { k.strokeStyle = '#5b6a86'; k.lineWidth = .08; k.stroke(P('M-.1-.98L.04-.7-.12-.55M.7.1L.5.22 .56.4')); }
}
const ICON = { // what a present holds
  shield: [['#3d84e0', 'M-.42.02Q-.38-.42 0-.42T.42.02Q.28-.1.14.02 0-.1-.14.02-.28-.1-.42.02z'], ['#2a1230', 'M-.03 0H.03V.32Q.03.42.12.42T.2.32H.26Q.26.48.12.48T-.03.32z']],
  twin: [['#e0315a', 'M-.28.4V-.2H-.12V.4zM.12.4V-.2H.28V.4z'], ['#54382a', 'M-.32-.18L-.2-.46-.08-.18zM.08-.18L.2-.46.32-.18z']],
  hang: [['#54382a', 'M-.42-.44H.42V-.32H-.42z'], ['#3fae5a', 'M-.08-.32H.08Q-.1-.12.08.08T.06.44H-.08Q.1.26-.08.08T-.08-.32z']],
  slow: [['#9a5bd0', 'M-.1-.42L.32-.5V.2H.2V-.26L.02-.22V.32H-.1z' + oval(-.16, .32, .16, .12) + oval(.14, .2, .16, .12)]],
  rapid: [['#e8762c', 'M-.38.4V-.02H-.26V.4zM-.06.24V-.22H.06V.24zM.26.4V-.02H.38V.4z'], ['#54382a', 'M-.44 0L-.32-.26-.2 0zM-.12-.2L0-.46.12-.2zM.2 0L.32-.26.44 0z']],
  time: [['#fff0cf', 'M-.17-.1H.17V.42H-.17z'], ['#e6c98f', 'M-.17-.1H.17V.02Q0 .12-.17.02z'], ['#ff8a2a', 'M0-.48Q.2-.26.1-.12H-.1Q-.2-.26 0-.48z'], ['#ffe27a', oval(0, -.2, .05, .08)]],
  heart: [['#e0315a', 'M0 .42L-.4 0A.22.22 0 0 1 0-.24 .22.22 0 0 1 .4 0z']]
};
const GOT = { shield: 'Umbrella!', twin: 'Two at once!', hang: 'Sticky streamers!', rapid: 'Rapid fire!', time: 'More time!', slow: 'Slow dance!', heart: 'A heart!' };
const DOES = { shield: 'An umbrella. It stops the next hit.', twin: 'Two quills can be in the air at once.', hang: 'Your streamers stick to the ceiling for a while, and still pop what touches them.', rapid: 'Tap as fast as you can. These quills have no streamer.', time: 'The candle burns 15 seconds longer.', slow: 'The balloons move at half speed for a while.', heart: 'One more heart.' };
const BRIEF = { shield: 'Stops the next hit', twin: 'Two quills in the air', hang: 'Streamers stay up', rapid: 'Tap, tap, tap!', time: '15 seconds more', slow: 'Half speed for a while', heart: 'One more heart' };
/** How balloons come apart, as a small picture for the rules. */
const SPLIT = (() => { const b = (x, y, z, col) => `<path d="M${x} ${y + z}v${z * .5}" stroke="#8a6a7c" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${z}" fill="${col}"/><circle cx="${x - z * .35}" cy="${y - z * .35}" r="${z * .22}" fill="#fff" opacity=".7"/>`, to = x => `<path d="M${x} 30h9m-4-4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2"/>`; return `<svg viewBox="0 0 243 60" width="243" height="60" style="display:block;max-width:100%;margin-top:6px" role="img" aria-label="One big balloon makes two, those make four small ones, and those are gone">${b(20, 26, 18, '#3d84e0')}${to(44)}${b(72, 27, 12, '#e8453c')}${b(99, 27, 12, '#e8453c')}${to(116)}${[138, 154, 170, 186].map(x => b(x, 28, 7, '#3fae5a')).join('')}${to(198)}<path d="M225 20l3 6 7-3-4 7 6 4-7 1 0 7-5-5-6 4 1-7-7-2 6-4-3-7 7 3z" fill="#ffd23f" stroke="#b98a10"/></svg>`; })();
/* Rooms, drawn for a floor at 13.1 and moved to where it is: [name, wall, second wall color, floor, floor edge, what's in it (c)] */
const box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, fill = (c, col, d) => { c.fillStyle = col; c.fill(new Path2D(d)); };
const ROOMS = [
  ['Living room', '#ffe6cf', '#ffdcc0', '#c98a5a', '#a86f44', c => { for (let x = 0; x < W; x += 1.25) box(c, '#ffdcc0', x, TOP, .62, 13.1 - TOP); box(c, '#d9a06e', 6.3, 5.1, 2.3, 1.8, .1); box(c, '#fff3e4', 6.5, 5.3, 1.9, 1.4); fill(c, '#e9bd97', 'M6.5 6.7L7.2 5.9 7.7 6.4 8 6.1 8.4 6.7z'); box(c, '#eeb79c', .7, 10.8, 4.1, 2.3, .5); box(c, '#e6a88b', .4, 11.5, .9, 1.6, .35); box(c, '#e6a88b', 4.2, 11.5, .9, 1.6, .35); box(c, '#f4c6ae', 1.3, 11.9, 2.9, .75, .2); }],
  ['Kitchen', '#dcf3e6', '#cdebdb', '#a9b4ba', '#8b979e', c => { for (let y = TOP + .8; y < FLOOR; y += 1) box(c, '#cdebdb', 0, y, W, .06); for (let x = .7; x < W; x += 1) box(c, '#cdebdb', x, TOP, .06, FLOOR); box(c, '#f7fffa', 1.1, 5.2, 2.5, 2.4, .12); box(c, '#c4e6f5', 1.3, 5.4, 2.1, 2, .05); box(c, '#f7fffa', 2.3, 5.4, .1, 2); box(c, '#b7dccb', 5.4, 10.9, 4.6, 2.2, .1); box(c, '#eefaf3', 5.2, 10.6, 4.8, .35, .08); for (const x of [5.7, 7.15, 8.6]) box(c, '#a8d1be', x, 11.3, 1.2, 1.5, .08); }],
  ['Garden', '#cdeeff', '#bfe6fb', '#6fb554', '#579a3e', c => { dot(c, '#fff4bd', 8.3, 3.7, .8); c.fillStyle = '#eefaff'; for (const [x, y, q] of [[2, 4.4, .5], [2.7, 4.2, .62], [3.4, 4.5, .45]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } c.fillStyle = '#a9dcaa'; for (let x = 0; x < 11; x += 1.4) { c.beginPath(); c.arc(x, 11.7, 1.25, 0, 7); c.fill(); } box(c, '#a9dcaa', 0, 11.7, W, 1.5); for (let x = .15; x < W; x += 1.1) fill(c, '#e9f6f0', `M${x} 13.1V11.6L${x + .35} 11.2 ${x + .7} 11.6V13.1z`); box(c, '#e9f6f0', 0, 12, W, .2); }],
  ['Attic', '#e8dcc8', '#ddcdb3', '#9c7350', '#7e5a3c', c => { for (let y = TOP; y < FLOOR; y += 1.5) box(c, '#ddcdb3', 0, y, W, .08); fill(c, '#cdb593', `M0 ${TOP}H1.1L0 5zM${W} ${TOP}H8.9L${W} 5z`); dot(c, '#cdb593', 5, 5.6, 1.35); dot(c, '#aebfe0', 5, 5.6, 1.12); dot(c, '#fdf6d0', 5.3, 5.4, .45); box(c, '#cdb593', 4.95, 4.4, .1, 2.4); box(c, '#cdb593', 3.8, 5.55, 2.4, .1); box(c, '#c9a87c', .6, 11.3, 2.3, 1.8, .06); box(c, '#b8956a', .6, 11.9, 2.3, .16); box(c, '#d3b48a', 7, 11.8, 2, 1.3, .06); box(c, '#d3b48a', 7.4, 10.8, 1.2, 1, .06); }],
  ['Bathroom', '#d6eef7', '#c4e4f1', '#8fb3c4', '#7197aa', c => { for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) if ((x + y) % 2) box(c, '#c9e7f3', x * 1.25, TOP + y * 1.25, 1.25, 1.25); box(c, '#f4fbfe', 4.6, 11.2, 4.9, 1.7, .7); box(c, '#ffffff', 4.4, 10.95, 5.3, .4, .2); c.fillStyle = '#f4fbfe'; for (const [x, q] of [[5.3, .35], [5.9, .48], [6.6, .38], [7.2, .3]]) { c.beginPath(); c.arc(x, 10.8, q, 0, 7); c.fill(); } fill(c, '#ffe28a', 'M7.9 10.9Q7.7 10.4 8.2 10.4 8.1 9.9 8.5 9.9 8.9 9.9 8.8 10.4 9.1 10.6 8.9 10.9z'); box(c, '#f4fbfe', 1.1, 5.2, 1.9, 2.6, .95); box(c, '#b9ddec', 1.3, 5.4, 1.5, 2.2, .75); }],
  ['Rooftop', '#c9c3ee', '#bdb6e8', '#8a86a8', '#6f6b90', c => { dot(c, '#fdf6d0', 8.1, 3.9, .75); dot(c, '#c9c3ee', 8.45, 3.7, .65); c.fillStyle = '#eeeaff'; for (const [x, y] of [[1.2, 3.5], [3.1, 5.1], [5.2, 3.3], [6.4, 6], [2.1, 7.2], [9, 6.7], [4.3, 7.9]]) { c.beginPath(); c.arc(x, y, .06, 0, 7); c.fill(); } [[0, 10.2, 1.6], [1.6, 9.2, 1.4], [3, 10.8, 1.7], [4.7, 9.7, 1.3], [6, 10.5, 1.8], [7.8, 8.9, 1.2], [9, 10.1, 1]].forEach(([x, y, w], i) => { box(c, i % 2 ? '#a9a1da' : '#b1aae0', x, y, w, 13.1 - y); for (let a = x + .25; a < x + w - .2; a += .45) for (let b = y + .4; b < 12.6; b += .7) if ((a * 7 + b * 3 | 0) % 3) box(c, '#f6e9b8', a, b, .17, .28); }); }]
];
const FLAG = ['#e8453c', '#ffc62e', '#3fae5a', '#3d84e0', '#9a5bd0'];

ZOG.add({
  id: 'quillpop', name: 'Quillpop', kind: 'Pop and dodge', rev: 1, arcade: true, noTime: true, unit: 'party',
  goal: 'Someone invited a hedgehog to the balloon party. Shoot your quills straight up, pop every balloon, and don\'t let the pieces land on you.',
  theme: { bg: '#ffe0ec', rise: '#ffc9de', line: '#dd86ac', text: '#48112f', dim: '#79345a', hot: '#a8195c', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#ffe6cf"/><path d="M8 0h8v70H8zM32 0h8v70h-8zM56 0h8v70h-8zM80 0h8v70h-8zM104 0h8v70h-8z" fill="#ffdcc0"/><rect y="70" width="120" height="20" fill="#c98a5a"/><path d="M0 5Q60 17 120 5" fill="none" stroke="#a8195c" stroke-width="1.5"/>${[10, 30, 50, 70, 90, 110].map((x, i) => `<path d="M${x - 6} ${8 + 5 * (1 - Math.abs(x - 60) / 60)}h12l-6 12z" fill="${FLAG[i % 5]}"/>`).join('')}<path d="M57 68Q52 62 57 55T57 42 57 33" fill="none" stroke="#e0315a" stroke-width="4"/><path d="M53 36L57 25l4 11z" fill="#54382a"/><g transform="translate(26 42) scale(19)"><path d="M-.14.96H.14L.24 1.2H-.24z" fill="#3d84e0"/><circle r="1" fill="#3d84e0"/><path d="M-.72-.22Q-.66-.66-.24-.76-.2-.62-.4-.52-.58-.4-.6-.18-.68-.14-.72-.22z" fill="#fff" opacity=".6"/><circle cx="-.27" cy="-.08" r=".22" fill="#fff"/><circle cx=".3" cy="-.08" r=".22" fill="#fff"/><circle cx="-.18" cy="0" r=".11" fill="#2a1230"/><circle cx=".39" cy="0" r=".11" fill="#2a1230"/><path d="M-.24.36Q0 .6.24.36" fill="none" stroke="#2a1230" stroke-width=".1"/></g><g transform="translate(94 38) scale(13)"><path d="M-.14.96H.14L.24 1.2H-.24z" fill="#3fae5a"/><circle r="1" fill="#3fae5a"/><path d="M-.72-.22Q-.66-.66-.24-.76-.2-.62-.4-.52-.58-.4-.6-.18-.68-.14-.72-.22z" fill="#fff" opacity=".6"/><circle cx="-.3" cy="-.02" r=".24" fill="#fff"/><circle cx=".27" cy="-.02" r=".24" fill="#fff"/><circle cx="-.4" cy=".07" r=".12" fill="#2a1230"/><circle cx=".17" cy=".07" r=".12" fill="#2a1230"/></g><g transform="translate(64 73) scale(26)">${svg(HOG)}${svg(HAT)}</g>`,
  keys: 'Left and right run, and space shoots.',
  rules: ['Slide the <b>slider</b> under the game to run, or drag anywhere on the board.', 'Tap the board or the <b>Shoot</b> button to shoot a quill straight up. Hold the button to keep shooting.', 'A quill always flies all the way to the ceiling. The next one has to wait until it has hit a balloon or the ceiling.', 'A streamer trails behind each quill, all the way to the floor. Any balloon that touches it pops, so you can also let them fly into it.', 'Big balloons burst into two smaller ones, and smaller ones bounce lower but drift faster. The smallest are gone for good.' + SPLIT, '<b>Foil stars</b> take two quills. <b>Sleepy balloons</b> stay up at the ceiling and can\'t reach you, but their pieces come down.', 'Sometimes a present falls out of a balloon you pop. Catch it! An umbrella stops one hit. You can also get two quills at once, sticky streamers that hang from the ceiling for a while, rapid fire, a slow dance, more time on the candle, or now and then a heart.', 'When the candle at the top burns out, more balloons join the party.', 'Balloons bounce off the shelves, but your quills fly right past them. In windy rooms, the flags show which way the balloons get blown.', '<b>Master</b> has one heart and no presents. <b>Endless</b> goes on until your three hearts are gone.'],
  levels: { ...Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: v.name, info: v.info }])), [ENDLESS]: { name: 'Endless', info: 'Room after room', best: n => `best: room ${n}` } },
  make, start, won, lost, clock: (p, s) => '♥'.repeat(Math.max(0, s.hp)) || '0',
  rate: (p, s) => p.endless ? 0 : [Math.max(1, 3 - (p.hp - s.hp)), 'Keep every heart for all three stars.'],
  miles: (p, s) => p.endless && [s.i, [2, 4, 6, 8, 10, 13, 16], n => `after ${n} rooms`],
  extra: (p, s) => p.endless ? `You made it to room ${s.i + 1} and popped ${many(s.pops, 'balloon')}.` : `${many(s.pops, 'pop')} with ${many(s.shots, 'quill')}. ${s.hp === p.hp ? p.hp > 1 ? 'And nobody laid a balloon on you!' : 'With a single heart!' : 'Best party ever.'}`,
  status(p, s) {
    if (!s.t) return 'Drag to run, tap to shoot.'; const q = roomOf(p, s.i), n = s.b.length, name = ROOMS[q.look][0]; if (s.done) return `The ${name.toLowerCase()} is all clear!`; if (s.had && s.t - s.had[1] < 260) return DOES[s.had[0]]; const left = `${many(Math.max(0, s.hp), 'heart')}`;
    return s.rest ? `${name}. Get ready!` : q.wax && !s.wax ? 'The candle is out! More balloons are coming.' : `${name}, room ${s.i + 1}${p.endless ? '' : ' of ' + p.rooms.length}. ${many(n, 'balloon')} left, ${left}${s.pow === 'twin' ? ', two quills at once' : s.pow === 'hang' ? ', sticky streamers' : s.pow === 'rapid' ? ', rapid fire' : ''}.`;
  },
  view(G) {
    const { p } = G; let said = '', clock = 0, tip = '', heard = G.s.had ? G.s.had[1] : -1, base = null, held = false, seen = null, way = 0, up = false; G.s.tx = G.s.x; // stand still until there's a finger again
    const wall = layer(W, H, c => {
      const q = roomOf(p, G.s.i), [, a, , floor, edge, deco] = ROOMS[q.look]; box(c, a, 0, 0, W, H); c.save(); c.translate(0, FLOOR - 13.1); deco(c); c.restore(); box(c, floor, 0, FLOOR, W, H - FLOOR); box(c, edge, 0, FLOOR, W, .14);
      for (const [x, y, w] of q.sh) { box(c, 'rgba(60,20,50,.16)', x + .1, y + .12, w, .4, .08); box(c, '#8a5a35', x, y, w, .4, .08); box(c, '#a9744a', x, y, w, .16, .08); for (const k of [x + .3, x + w - .45]) box(c, '#6d4528', k, y + .4, .15, .3, .04); }
      box(c, '#48112f', 0, 0, W, TOP); box(c, '#7a2a55', 0, TOP - .07, W, .07);
    });
    /** A string of little flags under the ceiling. In the wind they show which way it blows. */
    const flags = (c, s, q) => { const u = wind(q, s.rt) * SEC / .85, L = .34; c.strokeStyle = '#48112f'; c.lineWidth = .05; c.beginPath(); for (let k = 0; k < 2; k++) { c.moveTo(k * 5, TOP + .02); c.quadraticCurveTo(k * 5 + 2.5, TOP + .75, k * 5 + 5, TOP + .02); } c.stroke(); for (let i = 0; i < 10; i++) { const m = (i % 5 + .5) / 5, x = (i / 5 | 0) * 5 + m * 5, y = TOP + .02 + 1.46 * m * (1 - m), sway = u * .3 + Math.sin(s.t * .12 + i) * (.02 + Math.abs(u) * .06); c.fillStyle = FLAG[i % 5]; c.beginPath(); c.moveTo(x - .2, y); c.lineTo(x + .2, y); c.lineTo(x + sway, y + L); c.fill(); } };
    const ribbon = (c, x, y0, y1, t, stuck) => { for (const [col, w] of [['#48112f', .17], [stuck ? '#3fae5a' : '#e0315a', .11]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y0); for (let y = y0 - .3; y > y1; y -= .3) c.lineTo(x + Math.sin(y * 3.2 + t * .25) * .1 * Math.min(1, (y0 - y) * .8, (y - y1) * 1.5), y); c.lineTo(x, y1); c.stroke(); } fill2(c, x, y1); };
    const fill2 = (c, x, y) => { c.fillStyle = '#54382a'; c.beginPath(); c.moveTo(x - .11, y + .2); c.lineTo(x, y - .24); c.lineTo(x + .11, y + .2); c.fill(); };
    const dart = (c, x, y) => { c.strokeStyle = '#48112f'; c.lineWidth = .17; c.beginPath(); c.moveTo(x, y + .1); c.lineTo(x, y + .75); c.stroke(); c.strokeStyle = '#e8762c'; c.lineWidth = .1; c.stroke(); fill2(c, x, y); };
    const ball = (c, s, b) => { const r = R[b.k], z = b.z / 8, sx = r * (1 + z * .1), sy = r * (1 - z * .12), up = b.q === 2; if (up) { c.strokeStyle = '#9d74cf'; c.lineWidth = .05; c.beginPath(); c.moveTo(b.x, b.y + r * 1.15); c.bezierCurveTo(b.x + .25, b.y + r + .35, b.x - .25, b.y + r + .6, b.x + Math.sin(s.t * .05 + b.c) * .1, b.y + r + .95); c.stroke(); } c.save(); c.translate(b.x, b.y); c.scale(sx, sy); sprite(c, `qp${b.q}.${b.c}.${b.w}`, [-1.36, -1.36, 2.72, 2.72], 0, 0, 1, k => skin(k, b.q, b.c, b.w)); if (!up) { const dx = s.x - b.x, dy = FLOOR - .4 - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1; for (const e of [-.27, .27]) dot(c, '#2a1230', e + dx / d * .09, -.08 + dy / d * .09, .1); } c.restore(); };
    const icon = (c, k, x, y, z) => { dot(c, '#48112f', x, y, z * .68); dot(c, '#fff8ee', x, y, z * .61); stamp(c, ICON[k], x, y, z * .92); };
    const paint = sketch(G, W, H, c => {
      const s = G.s, q = roomOf(p, s.i), on = s.t > 0; wall(c, s.i); flags(c, s, q); const u = wind(q, s.rt);
      if (u && !s.rest) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .06; c.beginPath(); for (let i = 0; i < 7; i++) { const x = ((i * 3.7 + Math.sign(u) * s.rt * .09) % 13 + 13) % 13 - 1.5, y = 2.6 + i * 1.45; c.moveTo(x, y); c.quadraticCurveTo(x + .5, y - .14, x + 1.1, y); } c.stroke(); }
      for (const h of s.sh) if (h.dart) dart(c, h.x, h.y); else ribbon(c, h.x, FLOOR - (h.stuck ? 0 : .1), h.y, s.t, h.stuck);
      for (const b of s.b) if (b.q === 2) ball(c, s, b); for (const b of s.b) if (b.q !== 2) ball(c, s, b);
      for (const e of s.drop) if (e.t < 360 || e.t % 16 < 8) { if (!e.t) { c.fillStyle = '#ffd23f'; c.strokeStyle = '#48112f'; c.lineWidth = .035; c.beginPath(); c.moveTo(e.x - .55, e.y - .8); c.lineTo(e.x, e.y - .3); c.lineTo(e.x + .55, e.y - .8); c.stroke(); c.beginPath(); c.arc(e.x, e.y - .8, .58, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); } icon(c, e.k, e.x, e.y, .62); }
      const down = s.hp <= 0, going = Math.abs(s.tx - s.x) > .05, hop = going ? Math.abs(Math.sin(s.t * .35)) * .07 : 0; c.fillStyle = 'rgba(50,15,35,.25)'; c.beginPath(); c.ellipse(s.x, FLOOR + .05, .5, .1, 0, 0, 7); c.fill();
      if (!(s.safe && go.going && Math.floor(s.t / 6) % 2)) { const turn = down ? Math.PI * s.face : going ? Math.sin(s.t * .35) * .06 : 0, y = down ? FLOOR - .75 : FLOOR + .03 - hop; stamp(c, HOG, s.x, y, .98, s.face < 0, turn); if (!down) stamp(c, HAT, s.x, y, .98, s.face < 0, turn); }
      if (s.shield) { c.strokeStyle = 'rgba(61,132,224,.85)'; c.lineWidth = .08; c.beginPath(); c.arc(s.x, FLOOR - .45, .85, Math.PI, 0); c.stroke(); stamp(c, ICON.shield, s.x + s.face * -.1, FLOOR - 1.35, .8); }
      for (const f of s.fx) {
        const a = f.a / 42; if (f.k === 'pop') { const [k, kind, col] = f.m, r = R[k]; for (let n = 0; n < 6 + k * 2; n++) { const v = n * 2.4 + k, m = r * (.6 + a * 2.2); c.globalAlpha = 1 - a; dot(c, kind === 1 ? '#b9c6da' : kind === 2 ? '#c9a6f0' : n % 3 ? HUES[col] : FIGHT[col], f.x + Math.cos(v) * m, f.y + Math.sin(v) * m + a * a * 2, .05 + r * .12 * (1 - a)); } if (a < .28) { c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = .12 * (1 - a * 3); c.beginPath(); c.arc(f.x, f.y, r * (1 + a * 1.5), 0, 7); c.stroke(); } c.globalAlpha = 1; }
        else if (f.k === 'miss' || f.k === 'dent') { c.globalAlpha = 1 - a; for (let n = 0; n < 5; n++) dot(c, f.k === 'dent' ? '#eef3fb' : FLAG[n], f.x + (n - 2) * a * .5, f.y + a * a * 1.6, .06); if (f.k === 'dent') caption(c, 'One more!', near(f.x, 1.6, W - 1.6), f.y - R[f.m] - .5 - a * .5, .52, '#fff'); c.globalAlpha = 1; }
        else if (f.k === 'open') { c.globalAlpha = 1 - a; for (let n = 0; n < 8; n++) dot(c, FLAG[n % 5], f.x + Math.cos(n * .8) * a * 1.4, f.y + Math.sin(n * .8) * a * 1.4 + a * a, .08); c.globalAlpha = 1; }
        else if (f.k !== 'clear' && f.k !== 'dark') { const t = f.k === 'gift' ? GOT[f.m] : f.k === 'saved' ? 'Phew!' : 'Ouch!'; c.globalAlpha = Math.min(1, 2 - a * 2); caption(c, t, near(f.x, 2, W - 2), f.y - a * .9, .66, f.k === 'ow' ? '#ffb9b0' : '#fff3b8'); c.globalAlpha = 1; }
      }
      if (s.had && s.had[1] !== heard) { heard = s.had[1]; tip = s.t - heard < 60 && ZOG.first('quill.' + s.had[0]) ? s.had[0] : ''; } if (tip && s.t - s.had[1] < 200) { c.globalAlpha = Math.min(1, (200 - s.t + s.had[1]) / 30); caption(c, BRIEF[tip], W / 2, 3.4, .72, '#fff3b8'); c.globalAlpha = 1; }
      if (s.done) { for (let n = 0; n < 26; n++) { const y = TOP + ((n * 1.31 + s.done * .09 * (1 + n % 3 * .3)) % 11); c.save(); c.translate((n * 2.73) % W + Math.sin(s.t * .08 + n) * .25, y); c.rotate(s.t * .1 + n); c.fillStyle = FLAG[n % 5]; c.fillRect(-.1, -.05, .2, .1); c.restore(); } caption(c, p.endless || s.i + 1 < p.rooms.length ? 'All clear!' : 'What a party!', W / 2, 6.2, 1.15, '#fff3b8'); }
      if (on && q.wax && !s.wax && !s.done && s.late < 110) caption(c, 'The candle is out!', W / 2, 5, .85, '#fff3b8');
      // the strip at the top: which room you're in, the candle, and what you're carrying
      if (p.endless) caption(c, `Room ${s.i + 1}`, .3, TOP / 2, .52, '#ffe0ec', null, 'left'); else p.rooms.forEach((_, n) => { dot(c, n < s.i || n === s.i && s.done ? '#7ee06a' : n === s.i ? '#ffd23f' : '#7a2a55', .45 + n * .42, TOP / 2, n === s.i ? .16 : .13); });
      if (q.wax) { const x0 = 3.6, w = 3.8, f = s.wax / q.wax, y = TOP / 2; box(c, '#7a2a55', x0, y - .13, w, .26, .13); if (f > 0) { box(c, f < .25 ? '#ff9a5a' : '#fff0cf', x0, y - .13, Math.max(.26, w * f), .26, .13); const X = x0 + Math.max(.26, w * f), z = .2 + Math.sin(s.t * .4) * .02; dot(c, '#ff8a2a', X + .06, y, z); dot(c, '#ffe27a', X + .06, y + .02, z * .55); } }
      const kit = [s.shield && 'shield', s.pow, s.slow && 'slow'].filter(Boolean); kit.forEach((k, n) => { const last = k === 'slow' ? s.slow : k === 'rapid' ? s.gun : 999; if (last > 120 || s.t % 16 < 8) icon(c, k, W - .55 - n * .85, TOP / 2, .58); });
      if (s.rest && on && go.going && s.i + 1) { c.globalAlpha = Math.min(1, s.rest / 15); caption(c, ROOMS[q.look][0], W / 2, 7.1, .95, '#fff'); c.globalAlpha = 1; }
      if (!go.going && !G.won && s.hp > 0) { c.fillStyle = 'rgba(72,17,47,.88)'; c.fillRect(0, 5.8, W, 2.3); caption(c, on ? 'Paused' : 'Drag to run', W / 2, 6.5, .85, '#fff', null); caption(c, on ? 'Touch the board to go on' : 'Tap to shoot', W / 2, 7.4, .62, '#ffd9e8', null); }
    });
    let bar = null, knob = null, grip = null, shown = ''; // the slider: your thumb stays off the board, and the hedgehog runs to wherever the knob is
    const follow = () => { if (!knob) return; const q = `translateX(${(near(((grip ? G.s.tx : G.s.x) - .45) / (W - .9), 0, 1) * 100).toFixed(2)}%)`; if (q !== shown) knob.style.transform = shown = q; };
    if (!G.won) { G.pad.innerHTML = '<div class="slider" role="slider" aria-label="Hedgehog" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i><b></b></i></div><button class="key" style="touch-action:none;font-weight:700">Shoot</button>'; bar = G.pad.firstChild; knob = bar.firstChild;
      const pull = e => { const r = bar.getBoundingClientRect(); aim(.45 + near((e.clientX - grip.off - r.left - grip.w / 2) / (r.width - grip.w), 0, 1) * (W - .9)); follow(); };
      bar.onpointerdown = e => { if (e.button || G.won) return; e.preventDefault(); try { bar.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } const k = knob.firstChild.getBoundingClientRect(), off = e.clientX - k.left - k.width / 2; base = null; grip = { id: e.pointerId, w: k.width, off: Math.abs(off) < k.width * .6 ? off : 0 }; bar.classList.add('on'); go.begin(); pull(e); };
      bar.onpointermove = e => { if (grip && e.pointerId === grip.id && !G.won) pull(e); }; bar.oncontextmenu = e => e.preventDefault(); bar.onpointerup = bar.onpointercancel = e => { if (!grip || e.pointerId !== grip.id) return; aim(G.s.x); grip = null; bar.classList.remove('on'); };
      const b = G.pad.lastChild, off = () => { held = false; }; b.onpointerdown = e => { e.preventDefault(); held = true; fire(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = b.onlostpointercapture = off; b.oncontextmenu = e => e.preventDefault(); b.onclick = e => { if (!e.detail) { fire(); held = false; } }; // detail 0: pressed from a keyboard
    }
    function step(dt) {
      clock += dt; const s = G.s; if (s !== seen) { seen = s; base = null; } while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); if (held) shoot(p, s); if (way) aim(s.x + way * 1.3); const i = s.i; tick(p, s); if (p.endless && G.rec && s.i !== i) G.rec.peak = Math.max(G.rec.peak || 0, s.i + 1); if (won(p, s) || lost(p, s)) { held = false; if (p.endless && G.rec) G.rec.peak = Math.max(G.rec.peak || 0, s.i + 1); G.pad.innerHTML = ''; paint(); return G.check(); } }
      const t = [s.b.length, s.hp, s.i, s.rest > 0, s.done > 0, s.pow, !s.wax, s.t > 0, s.had && s.t - s.had[1] < 260 ? s.had.join() : ''].join(); if (t !== said) { said = t; G.live(); } follow(); go.show(paint, clock);
    }
    const go = live(G, step, () => { held = false; paint(); }, s => [[s, 'x'], ...[...s.b, ...s.sh, ...s.drop].map(b => [b, 'x', 'y']), ...s.fx.map(f => [f, 'a'])]), aim = x => { G.s.tx = near(x, .45, W - .45); }; function fire() { if (go.going) shoot(p, G.s); else go.begin(); }
    return {
      w: W, h: H, step, draw() { follow(); paint(); }, second() { fire(); }, // the other thumb
      drag(x, y, x0, y0, first) { go.begin(); if (first || !base || base[0] !== x0) base = [x0, G.s.x - (x - x0) * 1.3]; const to = base[1] + (x - x0) * 1.3; aim(to); if (to < .45 || to > W - .45) base[1] += near(to, .45, W - .45) - to; return true; }, // turning back at a wall works right away
      drop() { base = null; G.s.tx = G.s.x + near(G.s.tx - G.s.x, -.5, .5); }, tap() { fire(); },
      steer(x, y) { if (x) go.begin(); if (way && !x) aim(G.s.x); way = x; if (y < 0 && !up) fire(); up = y < 0; },
      key(k) { if (k === ' ' || k === 'Enter') { fire(); return true; } return false; }
    };
  }
});
ZOG.get('quillpop').parts = { tick, shoot, room, roomOf, climb, won, lost, over, touch, hits, drift, wind, pace, enter, LV, R, W, H, TOP, FLOOR, RUN, FLY };
}
