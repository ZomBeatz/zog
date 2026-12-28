/* Snowvolley: a penguin squad throws snowballs at everything that comes down the slope. */
{
const { int, pick, brag, sketch, stamp, svg, oval, caption, road, crowd, live, many } = ZOG;
/* n = how many waves, load = how much of your firepower the snowmen need, boss = the same for Big Frosty. */
const LV = { easy: { n: 6, load: .26, boss: .42 }, medium: { n: 8, load: .42, boss: .62 }, hard: { n: 10, load: .56, boss: .74 }, expert: { n: 12, load: .66, boss: .84 },
  x1: { n: 6, load: .26, boss: .42, name: 'Easy', math: 1 }, x2: { n: 8, load: .4, boss: .58, name: 'Medium', math: 1 }, x3: { n: 10, load: .54, boss: .7, name: 'Hard', math: 1 } };
const FAR = 36, EVERY = 300, BALL = .6, SPEED = { man: .07, big: .055, gate: .075, barrel: .07, boss: .04 }, GIFTS = { rate: 'FASTER', pow: 'STRONGER', mates: 'FRIENDS' };
const fresh = () => ({ x: 0, to: 0, t: 0, n: 3, rate: 3, pow: 1, cool: 0, balls: [], o: [], i: 0, fx: [], boss: 0, log: [] });
/** How many penguins there are behind a gate. The ones with m keep their number, and may also multiply or divide. */
const after = (o, n) => o.op === '×' ? n * o.a : o.op === '÷' ? Math.floor(n / o.a) : Math.max(0, n + Math.round(o.v)), worth = (o, n) => o.m ? after(o, n) - n : o.v;
const force = s => s.n * s.rate * s.pow; // damage a second
function tick(p, s) {
  s.t++; if (s.t > 60 && (s.t - 60) % EVERY === 0 && s.t < p.last) (s.log = s.log || []).push(s.n); while (s.i < p.ev.length && p.ev[s.i].at <= s.t) p.ev[s.i++].o.forEach(o => s.o.push({ ...o, z: FAR + (o.lag || 0) }));
  s.x += Math.max(-.2, Math.min(.2, s.to - s.x)); if (s.fx.length) s.fx = s.fx.filter(f => (f.a += f.slow ? .45 : 1) < 45);
  if (--s.cool <= 0 && s.n > 0) { s.cool += 60 / s.rate; const c = Math.min(6, s.n); for (let q = 0; q < c; q++) s.balls.push([s.x + (q - (c - 1) / 2) * .3, 0, s.n * s.pow / c]); }
  for (const b of s.balls) {
    let hit = null; for (const o of s.o) if (o.z >= b[1] - .2 && o.z <= b[1] + BALL && Math.abs(o.x - b[0]) < o.w && (!hit || o.z < hit.z) && !o.m && !(o.k !== 'gate' && o.hp <= 0)) hit = o; b[1] += BALL; if (!hit) continue; b[2] = -b[2];
    if (hit.k === 'gate') hit.v = Math.min(hit.top, hit.v - b[2] / hit.q); else { hit.hp += b[2]; hit.hurt = 4; if (hit.hp <= 0) { hit.hp = 0; if (hit.gift) { if (hit.gift === 'mates') s.n += hit.v; else if (hit.gift === 'rate') s.rate *= 1.25; else s.pow *= 1.3; s.fx.push({ a: 0, x: hit.x, z: hit.z, t: hit.gift === 'mates' ? `+${hit.v}` : hit.gift === 'rate' ? 'Faster!' : 'Stronger!', good: true }); } else s.fx.push({ a: 0, x: hit.x, z: hit.z, puff: hit.k }); } }
  }
  s.balls = s.balls.filter(b => b[2] > 0 && b[1] < FAR); let left = [];
  for (const o of s.o) {
    if (o.k !== 'gate' && o.hp <= 0) { if (o.k === 'boss') s.boss = 2; continue; } if (o.hurt) o.hurt--; o.z -= SPEED[o.k]; if (o.z > 0) { left.push(o); continue; }
    if (o.m) { if (Math.abs(s.x - o.x) < 2.5 && !s.o.some(q => q.gone && q.z === o.z)) { const n = s.n, best = Math.max(...s.o.filter(q => q.m && q.z <= 0).map(q => after(q, n))), M = s.math = s.math || [0, 0]; o.gone = 1; s.n = after(o, n); M[1]++; if (s.n === best) M[0]++; s.fx.push({ a: 0, slow: 1, x: s.x, z: 0, t: `${n} ${o.op} ${o.a} = ${s.n}`, good: s.n === best }); } }
    else if (o.k === 'gate') { if (Math.abs(s.x - o.x) < 2.5) { const v = Math.round(o.v); s.n = Math.max(0, s.n + v); if (v) s.fx.push({ a: 0, x: s.x, z: 0, t: (v > 0 ? '+' : '−') + Math.abs(v), good: v > 0 }); } }
    else if (o.k === 'boss') s.n = 0; else if (o.k !== 'barrel') { s.n = Math.max(0, s.n - o.bite); s.fx.push({ a: 0, x: o.x, z: 0, t: '−' + o.bite, good: false }); }
  }
  s.o = left;
}
const won = (p, s) => s.boss === 2, lost = (p, s) => s.n <= 0 && !won(p, s) && (s.t > p.last ? 'Big Frosty rolled right over the wall.' : 'The snowmen got the whole squad.');
/** A sensible player: near snowmen first, then presents, then the gate worth taking. Also used to build the waves. */
function coach(s, near = 15) {
  const men = s.o.filter(o => o.k === 'man' || o.k === 'big' || o.k === 'boss').sort((a, b) => a.z - b.z), gates = s.o.filter(o => o.k === 'gate').sort((a, b) => a.z - b.z || b.v - a.v), g = gates[0], best = g && gates.filter(o => o.z === g.z).sort((a, b) => worth(b, s.n) - worth(a, s.n))[0];
  if (best && best.z < 3) { s.to = Math.max(-4, Math.min(4, best.x)); return; } const m = men[0], b = s.o.find(o => o.k === 'barrel' && o.z > .5), t = m && m.z < near ? m : b && (!best || b.z < best.z + 6) ? b : best && best.v < best.top ? best : m; if (t) s.to = Math.max(-4.2, Math.min(4.2, t.x));
}
/** Two gates to choose between, one that multiplies or divides and one that adds or takes away, and it's close. */
function sums(r, n) {
  const grow = n < 60 && (n < 6 || r() < .62), a = grow ? n < 5 && r() < .5 ? 3 : 2 : n > 11 && r() < .5 ? 3 : 2, to = grow ? n * a : Math.floor(n / a), most = Math.max(1, Math.round(n * .3)); let b, k = 0; do { const d = (1 + int(r, most)) * (r() < .5 ? -1 : 1); b = grow ? to - n + d : n - to + d; } while (++k < 40 && (b < 1 || !grow && b >= n)); if (b < 1 || !grow && b >= n) b = 1;
  const L = [{ op: grow ? '×' : '÷', a, v: grow ? 1 : -1 }, { op: grow ? '+' : '−', a: b, v: grow ? b : -b }]; if (r() < .5) L.reverse(); return L.map((o, i) => ({ k: 'gate', m: 1, x: i ? 2.5 : -2.5, w: 2.35, top: o.v, q: 1, ...o }));
}
function make(r, level) {
  const V = LV[level], p = { ev: [], last: V.n * EVERY + 120 }, s = fresh(), gifts = ZOG.shuffle(r, ['rate', 'pow', 'mates', 'rate', 'pow', 'mates', 'pow', 'rate']); let gave = 0;
  for (let k = 0; k <= V.n; k++) {
    const at = 60 + k * EVERY + (k === V.n ? 60 : 0); while (s.t < at - 1) { coach(s); tick(p, s); if (s.n <= 0) return null; } const F = force(s);
    if (k === V.n) { p.ev.push({ at, o: [{ k: 'boss', x: 0, w: 2.6, hp: Math.round(F * FAR / SPEED.boss / 60 * V.boss) }] }); break; }
    const o = [], total = F * EVERY / 60 * V.load * Math.min(1, .55 + k * .12), heavy = k > 1 && r() < .35, c = heavy ? 1 + int(r, 2) : 3 + int(r, Math.min(4, k + 2)), base = -3.4 + r() * 6.8, tight = r() < .5;
    for (let q = 0; q < c; q++) o.push({ k: heavy ? 'big' : 'man', x: Math.max(-4, Math.min(4, tight ? base + (q - (c - 1) / 2) * 1.1 : -3.9 + r() * 7.8)), w: heavy ? 1.15 : .75, lag: tight ? (q % 2) * 1.6 : q * 2.2, hp: Math.max(1, Math.round(total / c)), bite: Math.max(1, Math.ceil(s.n * (heavy ? .3 : .12))) }); p.ev.push({ at, o });
    const next = []; if (k % 2 === 0) { const side = r() < .5 ? -1 : 1, gift = gifts[gave++ % gifts.length]; next.push({ k: 'barrel', x: side * (2 + r() * 2), w: 1.05, hp: Math.max(3, Math.round(F * (.8 + r() * .5))), gift, v: Math.max(2, Math.round(s.n * .4)) }); }
    else if (V.math) next.push(...sums(r, s.n));
    else { const top = Math.max(3, Math.round(s.n * (.5 + r() * .4))); for (const x of [-2.5, 2.5]) { const v = -Math.max(1, Math.round(s.n * (.15 + r() * .5))); next.push({ k: 'gate', x, w: 2.35, v, top, q: Math.max(.2, F * (1.2 + r() * .6) / (top - v)) }); } }
    p.ev.push({ at: at + 130, o: next });
  }
  const T = p.last + 60 * 20; while (s.t < T && !won(p, s) && s.n > 0) { coach(s); tick(p, s); } return won(p, s) ? p : null;
}

/* ---------- Looks ---------- */
const PENGUIN = [['#ff9a2e', 'M-.3 0H-.05V-.1H-.3zM.05 0H.3V-.1H.05z'], ['#232a44', oval(0, -.5, .36, .44) + oval(0, -1.02, .27, .26) + 'M-.34-.7L-.56-.3-.36-.24zM.34-.7L.56-.3.36-.24z'], ['#e8453c', 'M-.28-.86H.28V-.72H-.28zM.06-.74H.2L.26-.4H.12z'], ['#3d4768', oval(-.09, -1.12, .09, .05)]];
const face = (y, z) => 'M' + -.17 * z + ' ' + y + 'a' + .055 * z + ' ' + .055 * z + ' 0 1 0 .001 0zM' + .17 * z + ' ' + y + 'a' + .055 * z + ' ' + .055 * z + ' 0 1 0 .001 0zM' + -.3 * z + ' ' + (y - .16 * z) + 'L' + -.06 * z + ' ' + (y - .05 * z) + 'V' + (y - .01 * z) + 'L' + -.3 * z + ' ' + (y - .1 * z) + 'zM' + .3 * z + ' ' + (y - .16 * z) + 'L' + .06 * z + ' ' + (y - .05 * z) + 'V' + (y - .01 * z) + 'L' + .3 * z + ' ' + (y - .1 * z) + 'z';
const SNOWMAN = [['#7a5233', 'M-.42-.95L-1-1.35-.96-1.42-.38-1.05zM.42-.95L1-1.35.96-1.42.38-1.05z'], ['#b9cbe6', oval(0, -.46, .58, .5) + oval(0, -1.2, .4, .4)], ['#ffffff', oval(-.04, -.5, .53, .46) + oval(-.03, -1.23, .36, .37)], ['#1d2440', face(-1.3, 1) + oval(0, -.62, .06) + oval(0, -.38, .06)], ['#ff8a2a', 'M-.05-1.24L.05-1.1.3-1.08z']];
const TREE = [['#2f7d5c', 'M-1.08 0H1.08L0-1.3zM-.84-.8H.84L0-2.1zM-.6-1.5H.6L0-2.8z']], HAT = [['#232a44', 'M-.42-1.5H.42V-1.6H-.42zM-.27-1.58V-2.05H.27V-1.58z'], ['#e8453c', 'M-.27-1.62H.27V-1.74H-.27z']], ICICLES = [['#8fd3f2', 'M-.4-1.5L-.44-2.05-.2-1.72 0-2.2.2-1.72.44-2.05.4-1.5z']], BARREL = [['#8a5733', 'M-.5 0Q-.68-.6-.5-1.2H.5Q.68-.6.5 0z'], ['#a9713f', 'M-.34 0Q-.46-.6-.34-1.2H.1Q.02-.6.1 0z'], ['#4b5568', 'M-.6-.95H.6V-.82H-.6zM-.6-.36H.6V-.23H-.6z']];

ZOG.add({
  id: 'snowvolley', name: 'Snowvolley', kind: 'Snowball shooter', arcade: true, noTime: true, unit: 'slope',
  goal: 'The ad where the numbers go up when you hit them. Slide your penguins left and right, pelt everything with snowballs, and knock down Big Frosty.',
  theme: { bg: '#d9ecfa', rise: '#bcdcf3', line: '#85b4d8', text: '#14283f', dim: '#3c5876', hot: '#c92a2a', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#7db9e8"/><path d="M0 24H120V90H0z" fill="#eef6fd"/><path d="M0 24L14 6 28 24zM92 24L106 8 120 24z" fill="#2f7d5c"/><g transform="translate(60 48) scale(20)">${svg([...SNOWMAN, ...HAT])}</g><g transform="translate(26 50) scale(17)">${svg(BARREL)}</g><g transform="translate(96 46) scale(13)">${svg(SNOWMAN)}</g>${[[42, 86], [60, 84], [78, 86]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(17)">${svg(PENGUIN)}</g>`).join('')}<path d="M57 58a3 3 0 1 0 6 0 3 3 0 1 0-6 0M39 56a3 3 0 1 0 6 0 3 3 0 1 0-6 0" fill="#fff" stroke="#85b4d8"/>`,
  keys: 'Left and right steer.',
  rules: ['Drag left and right to slide your squad. They throw snowballs on their own.', 'Knock down the snowmen before they reach your wall. Each one that gets there takes penguins with it.', '<b>Gates</b> change how many penguins you have. Hit a gate with snowballs and its number goes up. You go through the one you\'re standing in front of. Some slopes have gates that <b>multiply</b> or <b>divide</b>. Those keep their number, so work out which one leaves you with more penguins.', 'Break a <b>barrel</b> to get what\'s inside: faster throwing, stronger throwing, or more friends.', 'Everything blocks snowballs, so choose what to hit first.', 'At the end comes Big Frosty. Don\'t let him reach the wall.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, v.math ? { name: v.name, info: `${v.n} waves. ${{ x1: 'Which gate leaves you with more?', x2: 'Tougher snowmen between the sums', x3: 'Quick sums, and more than half your shots have to hit' }[k]}`, head: k === 'x1' ? 'Gates that multiply and divide' : undefined } : { name: k[0].toUpperCase() + k.slice(1), info: `${v.n} waves${{ easy: ', and plenty of time to aim', medium: ' of tougher snowmen', hard: '. More than half your shots have to hit', expert: '. Two out of three shots have to hit' }[k]}` }])),
  make, start: fresh, won, lost, extra: (p, s) => `${many(s.n, 'penguin')} still standing. ${brag(p)}`, clock: (p, s) => `${Math.min(100, Math.floor(s.t / p.last * 100))}%`,
  aside: (p, s) => { const L = (s.log || []).map((n, i) => [i + 1, n]); L.push([s.t > p.last ? 'End' : L.length + 1, s.n]); return (s.math ? `You picked the better gate ${s.math[0]} of ${ZOG.many(s.math[1], 'time')}.` : '') + (L.length > 1 ? ZOG.columns(L, 'Penguins after each wave') : ''); },
  status: (p, s) => !s.t ? 'Drag to slide. Your penguins throw on their own.' : s.t > p.last ? 'Big Frosty is coming. Throw everything!' : s.o.some(o => o.m) ? `${many(s.n, 'penguin')}. Which gate leaves you with more?` : `Wave ${Math.min(p.ev.length >> 1, Math.floor(Math.max(0, s.t - 60) / EVERY) + 1)} of ${p.ev.length >> 1}, ${many(s.n, 'penguin')}.`,
  view(G) {
    const { p } = G, W = 10, H = 15.5, at = road(W, 1.7, 13.1, .9, .055), FLOCK = Array.from({ length: 46 }, (_, i) => crowd(i)); let said = '', clock = 0, base = 0, way = 0;
    const big = v => v >= 10000 ? Math.round(v / 1000) + 'k' : Math.ceil(v);
    /* Everything that never moves: the sky, the mountains and the slope. */
    const hill = (c, col, y0, L) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 3.2); c.lineTo(0, y0); for (const [x, y] of L) c.lineTo(x, y); c.lineTo(W, 3.2); c.fill(); }, puff = (c, x, y, z) => { c.beginPath(); for (const [a, b, r] of [[-.55, .08, .3], [0, -.1, .42], [.55, .06, .32], [0, .16, .3]]) { c.moveTo(x + (a + r) * z, y + b * z); c.arc(x + a * z, y + b * z, r * z, 0, 7); } c.fill(); };
    const back = ZOG.layer(W, H, c => {
      c.fillStyle = '#7db9e8'; c.fillRect(0, 0, W, 4); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(8.3, .95, .48, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; puff(c, 1.9, .8, 1.15); puff(c, 5.7, .55, .8);
      hill(c, '#a5c8e8', 2.3, [[1.1, 1.55], [2, 2.2], [3.3, 1.25], [4.6, 2.35], [6.1, 1.4], [7.3, 2.2], [8.7, 1.65], [W, 2.4]]); c.fillStyle = '#f3f9fe'; for (const [x, y, q] of [[1.1, 1.55, .36], [3.3, 1.25, .42], [6.1, 1.4, .4], [8.7, 1.65, .32]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + q, y + q * .74); c.lineTo(x + q * .42, y + q * .56); c.lineTo(x, y + q * .86); c.lineTo(x - q * .42, y + q * .56); c.lineTo(x - q, y + q * .74); c.fill(); }
      hill(c, '#cfe3f5', 2.75, [[1.6, 2.45], [3.4, 2.8], [5.4, 2.5], [7.6, 2.82], [W, 2.5]]); c.fillStyle = '#f3f9fe'; c.fillRect(0, 2.9, W, H); c.fillStyle = '#e2eef9'; c.beginPath(); { const a = at(-5, -3.5), b = at(5, -3.5), d = at(5, 90), e = at(-5, 90); c.moveTo(a[0], H); c.lineTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.lineTo(d[0], d[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], H); } c.fill();
    });
    const paint = sketch(G, W, H, c => {
      const s = G.s; back(c); c.fillStyle = '#fff'; for (let k = 0; k < 26; k++) { const v = .012 + k % 4 * .006, y = (k * 3.7 + s.t * v) % H; c.beginPath(); c.arc((k * 2.93 + Math.sin(s.t * .012 + k) * .5) % W, y, .035 + k % 3 * .018, 0, 7); c.fill(); }
      for (let k = 9; k >= 0; k--) for (const q of [-1, 1]) { const [x, y, e] = at(q * (6.3 + k % 3 * .5), k * 7 + 2 + (q > 0 ? 3 : 0)); stamp(c, TREE, x, y, e); }
      const L = [...s.o].sort((a, b) => b.z - a.z);
      for (const o of L) {
        const [x, y, e] = at(o.x, o.z), hop = Math.abs(Math.sin(s.t * .13 + o.x)) * .12 * e, wob = o.hurt ? Math.sin(s.t * 2) * .06 * e : 0;
        if (o.k === 'gate') { const v = Math.round(o.v), good = v > 0, hi = 2.3 * e, x0 = x - o.w * e, wd = o.w * 2 * e; c.globalAlpha = .8; c.fillStyle = good ? '#2f7fe0' : '#d9433b'; c.fillRect(x0, y - hi, wd, hi); c.globalAlpha = 1; c.fillStyle = '#fff'; c.fillRect(x0, y - hi, wd, .16 * e); c.fillRect(x0, y - hi, .13 * e, hi); c.fillRect(x0 + wd - .13 * e, y - hi, .13 * e, hi); caption(c, o.m ? `${o.op}${o.a}` : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), x, y - hi / 2, 1.3 * e, '#fff', good ? '#1b4f94' : '#8a211b'); continue; }
        c.fillStyle = 'rgba(20,40,63,.16)'; c.beginPath(); c.ellipse(x, y, o.w * e, .22 * e, 0, 0, 7); c.fill(); let tall = 1.7;
        if (o.k === 'barrel') { stamp(c, BARREL, x + wob, y, 1.75 * e); caption(c, GIFTS[o.gift], x, y - 2.5 * e, Math.max(.3, .58 * e), '#ffe27a'); caption(c, big(o.hp), x, y - 1.05 * e, .85 * e); continue; }
        const z = o.k === 'boss' ? 3.4 : o.k === 'big' ? 1.6 : 1.05; stamp(c, SNOWMAN, x + wob, y - hop, z * e); if (o.k === 'big') stamp(c, HAT, x + wob, y - hop, z * e); if (o.k === 'boss') stamp(c, ICICLES, x + wob, y - hop, z * e); tall = o.k === 'man' ? 1.95 : 2.4; caption(c, big(o.hp), x, y - hop - z * tall * e, Math.max(.34, (o.k === 'boss' ? 1.3 : o.k === 'big' ? .9 : .72) * e), o.k === 'boss' ? '#ffd23f' : '#fff');
      }
      c.fillStyle = '#fff'; c.strokeStyle = '#85b4d8'; c.lineWidth = .04; c.beginPath(); for (const [bx, bz, d] of s.balls) { const [x, y, e] = at(bx, bz), q = (.16 + Math.min(.12, d * .004)) * e; c.moveTo(x + q, y - .7 * e); c.arc(x, y - .7 * e, q, 0, 7); } c.fill(); c.stroke();
      for (const f of s.fx) { const [x, y, e] = at(f.x, f.z), a = f.a / 45; c.globalAlpha = 1 - a; if (f.puff) { const z = f.puff === 'boss' ? 4 : f.puff === 'big' ? 1.8 : 1; c.fillStyle = '#fff'; c.beginPath(); for (let q = 0; q < 7; q++) { const u = q * .9 + f.x, v = (.3 + a * 1.3) * z * e, X = x + Math.cos(u) * v, Y = y - .7 * z * e + Math.sin(u) * v * .7, R = .26 * z * e * (1 - a * .6); c.moveTo(X + R, Y); c.arc(X, Y, R, 0, 7); } c.fill(); } }
      c.globalAlpha = 1; { const [x0, y, e] = at(-5.2, 0), [x1] = at(5.2, 0); c.fillStyle = '#b9d6ee'; c.beginPath(); c.roundRect(x0, y - .5, x1 - x0, .85, .2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); for (let q = 0; q < 10; q++) c.roundRect(x0 + (x1 - x0) * q / 10 + .04, y - .72, (x1 - x0) / 10 - .08, .55, .18); c.fill(); }
      let top = 99; FLOCK[Math.min(45, s.n)].forEach(([dx, dz], i) => { const px = Math.max(-4.9, Math.min(4.9, s.x + dx * .86)), [x, y, e] = at(px, -1.15 + dz * .55), hop = s.t ? Math.abs(Math.sin(s.t * .2 + i * 1.9)) * .09 : 0; stamp(c, PENGUIN, x, y - hop, .82 * e); top = Math.min(top, y); });
      if (s.n > 0) { const [x] = at(s.x, -1.2); caption(c, s.n, Math.max(.9, Math.min(9.1, x)), H - .62, .9, '#fff', '#14283f'); }
      for (const f of s.fx) if (f.t) { const [x, y, e] = at(f.x, f.z); c.globalAlpha = 1 - f.a / 45; caption(c, f.t, Math.max(1.6, Math.min(8.4, x)), y - 1.6 * e - f.a * .035, Math.max(.7, .95 * e), f.good ? '#d9ffb8' : '#ffd0ca', f.good ? '#1c5a12' : '#8a211b'); } c.globalAlpha = 1;
      if (!go.going && !won(p, s) && s.n > 0) { c.fillStyle = 'rgba(20,40,63,.85)'; c.fillRect(0, 6, W, 2); caption(c, s.t ? 'Paused. Drag to go on' : 'Drag to start', W / 2, 7.05, .85, '#fff', null); }
    });
    function step(dt) { clock += dt; const s = G.s; while (clock > 1 / 60) { clock -= 1 / 60; go.mark(); if (way) aim(s.x + way); tick(p, s); if (won(p, s) || lost(p, s)) { paint(); return G.check(); } } const t = s.n + '|' + (s.t > p.last) + s.o.some(o => o.m) + Math.floor(s.t / 60); if (t !== said) { said = t; G.live(); } go.show(paint, clock); }
    const go = live(G, step, () => paint(), s => [[s, 'x'], ...s.o.map(o => [o, 'z']), ...s.fx.map(f => [f, 'a'])]), aim = x => { G.s.to = Math.max(-4.3, Math.min(4.3, x)); };
    return { w: W, h: H, step, draw: paint, drag(x, y, x0, y0, first) { go.begin(); if (first) base = G.s.to; aim(base + (x - x0) * 1.25); return true; }, drop() {}, tap() { go.begin(); }, steer(x) { if (x) go.begin(); way = x; if (!x) aim(G.s.x); }, key(k) { if (k !== ' ') return false; go.begin(); return true; } };
  }
});
ZOG.get('snowvolley').parts = { tick, won, lost, coach, force, fresh };
}
