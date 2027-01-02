/* ZOG core: game list, repeatable randomness and board making. No network, no stored levels. */
/* Older iPhones (iOS 15 and before) can't draw rounded boxes on a canvas, and almost every game does, so drawing stopped partway and buttons went missing. This draws them the same way there. */
(function () {
  function roundRect(x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    let R = r === undefined ? [0] : Array.isArray(r) ? r : [r]; R = R.map(v => typeof v === 'object' && v ? v.x || 0 : +v || 0);
    const [a, b, c, d] = R.length === 1 ? [R[0], R[0], R[0], R[0]] : R.length === 2 ? [R[0], R[1], R[0], R[1]] : R.length === 3 ? [R[0], R[1], R[2], R[1]] : R; // top left, top right, bottom right, bottom left
    const k = Math.min(1, w / (a + b || 1), w / (c + d || 1), h / (a + d || 1), h / (b + c || 1)), [tl, tr, br, bl] = [a, b, c, d].map(v => Math.max(0, v) * k);
    this.moveTo(x + tl, y); this.lineTo(x + w - tr, y); this.arcTo(x + w, y, x + w, y + tr, tr); this.lineTo(x + w, y + h - br); this.arcTo(x + w, y + h, x + w - br, y + h, br);
    this.lineTo(x + bl, y + h); this.arcTo(x, y + h, x, y + h - bl, bl); this.lineTo(x, y + tl); this.arcTo(x, y, x + tl, y, tl); this.closePath(); this.moveTo(x, y);
  }
  for (const C of [window.CanvasRenderingContext2D, window.Path2D, window.OffscreenCanvasRenderingContext2D]) if (C && !C.prototype.roundRect) C.prototype.roundRect = roundRect;
  for (const C of [Array, String]) if (!C.prototype.at) Object.defineProperty(C.prototype, 'at', { configurable: true, writable: true, value(i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return i < 0 || i >= this.length ? undefined : this[i]; } });
  if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
})();
var ZOG = (function () {
  'use strict';
  const games = [];
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.at = () => Math.imul(a - seed, 0xDC58AA5D) >>> 0; // how many numbers it has given so far. The big number undoes the one above
    next.to = k => { a = (seed + Math.imul(k, 0x6D2B79F5)) | 0; }; // go to that point right away
    return next;
  }
  const int = (r, n) => Math.floor(r() * n);
  const pick = (r, a) => a[int(r, a.length)];
  function shuffle(r, a) {
    for (let i = a.length - 1; i > 0; i--) { const j = int(r, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  const range = n => Array.from({ length: n }, (_, i) => i);
  function bits(m) { let k = 0; for (; m; m &= m - 1) k++; return k; }

  function seedFor(g, level, num) {
    if (g.seed) return g.seed(level, num);
    let h = 2166136261;
    for (const c of g.id + '/' + level + '/' + num) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h;
  }
  const turn = () => typeof MessageChannel === 'undefined' ? new Promise(f => setTimeout(f, 0)) : new Promise(f => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); f(); }; m.port2.postMessage(0); }); // a timer would wait a little longer each time
  /** Where the search for a slow board ends: [how many random numbers to pass over, what the game itself wants to know]. The list is in ahead.js, and tools/ahead.js makes it. The days of the trials have a list of their own, day:where. */
  function ahead(key, num) { const A = ZOG.ahead, trial = num >= 1e6, L = A && A[key + (trial ? '@' : '')]; if (!L || num < 1) return null; const day = num - 1e6 + ':', q = trial ? (L.split(' ').find(q => q.startsWith(day)) || '').slice(day.length) : L.split(' ', num)[num - 1]; return q ? q.split('.').map(n => parseInt(n, 36)) : null; }
  /** The same game, level and number give the same board on every device. later() says whether something more urgent is being made. */
  async function generate(g, level, num, later, skip, own) { // skip = how many random deals were passed over, own = what the player picked for these boards (see own in zog.js)
    const r = rng(seedFor(g, level, num) + (skip || 0) * 104729);
    const known = skip || own ? null : ahead(g.id + '/' + level, num); // a slow board, of which it's known where the search ends. It comes out the same, only sooner
    if (known) { r.to(known[0]); r.hop = known.slice(1); }
    let t = Date.now();
    // Hand control back regularly so the screen never freezes.
    const nap = ms => new Promise(f => setTimeout(f, ms));
    const wait = () => { const q = later && later(); return q || q === null && performance.now() - lively < 250; }; // boards nobody is waiting for are left alone while a game is moving, so it stays smooth
    const breathe = async () => { if (Date.now() - t > 24 || wait()) { await turn(); while (wait()) await nap(50); t = Date.now(); } };
    for (let tries = 1; ; tries++) {
      const p = await g.make(r, level, breathe, num, own || '');
      if (p && ('num' in p || 'tries' in p || 'rev' in p || 'chose' in p)) throw Error(g.id + ' uses a reserved name');
      if (p) return Object.assign(p, { num, tries, rev: g.rev || 0 }, own ? { chose: own } : {});
      await breathe();
    }
  }
  /* Games with an endless journey share their shops: upgrades bought with coins, and outfits unlocked by stars. */
  const PRICE = [10, 20, 35, 55, 80], starsOf = R => Object.values(R.stars || {}).reduce((a, b) => a + b, 0);
  /** kit = [name, what it does, how many times], wear = [name, stars needed, or -1 for a golden crown], face(i) draws an outfit. */
  const shops = ({ kit, wear, coin, face }) => ({
    Upgrades(el, R, save, gold) {
      const own = R.kit = R.kit || kit.map(() => 0), can = i => own[i] < kit[i][2] && (R.bones || 0) >= PRICE[own[i]];
      el.innerHTML = kit.map(([name, what, max], i) => `<button class="buy" ${can(i) ? '' : 'disabled'}><b>${name}</b><span>${what}</span><i>${range(max).map(q => `<u class="${q < own[i] ? 'on' : ''}"></u>`).join('')}</i><em>${own[i] < max ? coin + PRICE[own[i]] : 'Full'}</em></button>`).join('') + '<p class="dim">Win stages with more stars to earn more.</p>';
      [...el.querySelectorAll('.buy')].forEach((b, i) => b.onclick = () => { if (can(i)) { R.bones -= PRICE[own[i]]; own[i]++; save(); this.Upgrades(el, R, save, gold); } });
    },
    Outfits(el, R, save, gold) {
      const n = starsOf(R), on = R.wear || 0;
      el.innerHTML = `<div class="wear">${wear.map(([name, need], i) => { const has = need < 0 ? gold : n >= need; return `<button ${has ? '' : 'disabled'} class="${on === i ? 'on' : ''}">${face(i)}<b>${name}</b><span>${has ? on === i ? 'Wearing' : 'Wear' : need < 0 ? 'Win a golden crown in the daily trials' : need + ' stars'}</span></button>`; }).join('')}</div>`;
      [...el.querySelectorAll('button')].forEach((b, i) => b.onclick = () => { R.wear = i; save(); this.Outfits(el, R, save, gold); });
    }
  });
  /** Pay for a won stage: 5 coins for each new star, 2 for a replay, and a bonus for beating a boss the first time. */
  function reward(R, num, got) { const had = R.stars[num] || 0, pay = got > had ? (got - had) * 5 + (!had && num % 10 === 0 ? 15 : 0) : 2; R.bones = (R.bones || 0) + pay; R.stars[num] = Math.max(had, got); return pay; }
  /* Daily puzzles get harder through the week, starting on Sunday. A game makes its board of the day at that level. */
  const WEEK = ['easy', 'easy', 'medium', 'medium', 'hard', 'hard', 'expert'], dayLevel = day => WEEK[(day + 4) % 7], daily = (name, more) => ({ name, daily: true, info: day => `The same for everyone. Today's is ${dayLevel(day)}${more ? `. ${more}` : ''}` });
  const many = (n, w) => `${n} ${n === 1 ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + (/(s|x|sh|ch)$/.test(w) ? 'es' : 's')}`;
  /* Ropes and strings you can see are lists of beads [x, y, old x, old y]. */
  /** Move a rope along by one tick. l = how far apart its beads are, a and z = where its ends are held, if they are. */
  const settle = (b, l, a, z, n = 9) => { const sag = a && z ? Math.max(0, Math.min(1, (l * (b.length - 1) - Math.hypot(a[0] - z[0], a[1] - z[1])) * 7)) : 1; for (const o of b) { const vx = (o[0] - o[2]) * .98, vy = (o[1] - o[3]) * .98; o[2] = o[0]; o[3] = o[1]; o[0] += vx; o[1] += vy + .0029 * sag; } for (let k = 0; k < n; k++) { if (a) { b[0][0] = a[0]; b[0][1] = a[1]; } if (z) { b[b.length - 1][0] = z[0]; b[b.length - 1][1] = z[1]; } for (let i = 1; i < b.length; i++) { const A = b[i - 1], B = b[i], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.sqrt(dx * dx + dy * dy) || 1e-6, u = (d - l) / d / 2; A[0] += dx * u; A[1] += dy * u; B[0] -= dx * u; B[1] -= dy * u; } } if (a) { b[0][0] = a[0]; b[0][1] = a[1]; } if (z) { b[b.length - 1][0] = z[0]; b[b.length - 1][1] = z[1]; } };
  /** Which bit of a rope a finger's swipe goes across, or 0 */
  const crosses = (b, x0, y0, x1, y1) => { const side = (a, b, c, d, e, f) => (c - a) * (f - b) - (d - b) * (e - a); for (let i = 1; i < b.length; i++) { const [ax, ay] = b[i - 1], [bx, by] = b[i]; const a = side(x0, y0, x1, y1, ax, ay), b_ = side(x0, y0, x1, y1, bx, by), p = side(ax, ay, bx, by, x0, y0), q = side(ax, ay, bx, by, x1, y1); if (a * b_ <= 0 && p * q <= 0 && (p || q) && (a || b_)) return i; } return 0; };
  /** For hints: carry on with a known plan from wherever you are now. plan = [[tick, ...what]], did = what has been done so far, at = when the last of it was, now = this tick, key(move) = what a move is called in did, works(moves) = does that end well from here? Nudges the timing until it does, and picks the way that minds a late finger least. */
  function resume(r, plan, did, at, now, key, works, tries = 160) {
    const n = did.length, same = did.every((k, i) => plan[i] && key(plan[i]) === k), left = did.slice(), rest = same ? plan.slice(n) : plan.filter(m => { const i = left.indexOf(key(m)); if (i >= 0) left.splice(i, 1); return i < 0; }); if (!rest.length) return works([]) ? [] : null;
    const off = same && n ? at - plan[n - 1][0] : now + 12 - rest[0][0], late = [2, 4, 6, 9], began = Date.now(); let best = null;
    for (let k = 0; k < tries && !(best && (best[0] === late.length || Date.now() - began > 250)); k++) { const wide = k < 2 ? 0 : 2 + k * .4, all = Math.round((r() - .5) * 2 * wide), d = off + all, push = k % 2 ? 0 : Math.max(0, now + 12 - rest[0][0] - d); let last = now + 8; const way = rest.map(m => { const t = Math.max(last + 4, Math.round(m[0] + d + push + (r() - .5) * wide)); last = t; return [t, ...m.slice(1)]; }); if (!works(way)) continue; let sure = 0; for (const n of late) if (works(way.map((m, i) => i ? m : [m[0] + n, ...m.slice(1)])) || works(way.map(m => [m[0] + n, ...m.slice(1)]))) sure++; if (!best || sure > best[0]) best = [sure, way]; }
    return best && best[1];
  }
  /** The best place to snip a string: well away from its ends and from every other string. */
  const clear = (b, all) => { let best = b[b.length >> 1], far = -1; for (let i = 1; i < b.length; i++) { const x = (b[i - 1][0] + b[i][0]) / 2, y = (b[i - 1][1] + b[i][1]) / 2; let d = 1.2 - Math.abs(i - b.length / 2) / b.length; for (const o of all) if (o && o !== b) for (let k = 1; k < o.length; k++) d = Math.min(d, Math.hypot((o[k - 1][0] + o[k][0]) / 2 - x, (o[k - 1][1] + o[k][1]) / 2 - y)); if (d > far) { far = d; best = [x, y]; } } return best; };
  /** The height of a board that fills the space it's given, within limits. usual = its height when nobody has measured. */
  const filled = (G, w, least, most, usual) => G.tall ? Math.max(least, Math.min(most, G.tall * w)) : usual;
  /** Runs a game that moves by itself: calls step(seconds) every frame once begun, and pauses when you leave the app.
      Frames never arrive quite evenly, so one that's about as long as the others counts as exactly that long. Without that, games that tick sixty times a second stand still for a frame now and then and jump the next.
      glides(s) = [[thing, 'x', 'y'], ...] is everything that moves a little every tick, for screens that show more, or fewer, than sixty pictures a second. Call mark() before every tick and show(paint, clock) at the end, and they're drawn in between two ticks. A thing can carry a tag, [thing, 'x', { tag }], and isn't drawn in between when its tag changes. o.n = how many ticks have gone by since the last picture, for things that ease along. */
  function live(G, step, paused, glides) {
    const node = G.el.firstChild, o = { going: false, n: 0, begin() { if (o.going || G.won || !G.alive()) return false; last = 0; return o.going = true; } }, gaps = []; let last = 0, first = true, even = true, was = null;
    G.go = o; const steady = gap => { gaps.push(gap); if (gaps.length > 25) gaps.shift(); if (gaps.length < 8) return gap; const m = gaps.slice().sort((a, b) => a - b)[gaps.length >> 1], off = h => Math.abs(m * h / 1000 - 1), near = RATES.reduce((a, b) => off(b) < off(a) ? b : a), hz = off(near) < .04 ? near : 0, one = hz ? 1000 / hz : m, n = Math.round(gap / one); even = hz > 0 && 60 % hz === 0; return n > 0 && n < 7 && Math.abs(gap - n * one) < one * .3 ? n * one : gap; };
    o.mark = () => { if (glides && !even) was = new Map(glides(G.s).map(e => [e[0], e.map(k => typeof k === 'object' ? k.tag : e[0][k])])); };
    o.show = (paint, clock) => {
      if (even || !was) return paint(); const u = Math.max(0, Math.min(1, clock * 60)), back = [];
      for (const e of glides(G.s)) { const w = was.get(e[0]); if (!w || e.some((k, i) => i && typeof k === 'object' && k.tag !== w[i])) continue; for (let i = 1; i < e.length; i++) if (typeof e[i] !== 'object') { const v = e[0][e[i]], d = v - w[i]; if (d && Math.abs(d) < 2.5) { back.push([e[0], e[i], v]); e[0][e[i]] = w[i] + d * u; } } }
      try { paint(); } finally { for (const [t, k, v] of back) t[k] = v; }
    };
    (function loop(now) {
      if (!G.el.contains(node)) return; requestAnimationFrame(loop); // stops once another screen takes over
      if (!G.alive()) { if (o.going) { o.going = false; if (document.hidden) paused(); } return; } if (o.going && last && now - last > 1500) { o.going = false; paused(); }
      const on = o.going && !G.won; let dt = last ? Math.min(.1, (on ? steady(now - last) : now - last) / 1000) : 0; last = now; if (on) { lively = now; if (first) { first = false; dt = 1 / 120; } o.n = dt * 60; step(dt); o.n = 0; ZOG.hear(G); } // begins halfway between two ticks, so a hair more or less never matters
    })(0);
    return o;
  }
  let lively = -1e4; // when a game last moved
  const RATES = [240, 165, 144, 120, 90, 75, 72, 60, 50, 48, 45, 40, 36, 30, 24, 20];
  /** A band across the board: "Tap to start". */
  const veil = (w, y, title, sub, back, text, dim) => `<rect y="${y}" width="${w}" height="2.6" fill="${back}" opacity=".88"/><text x="${w / 2}" y="${y + 1.22}" font-size=".95" font-weight="800" text-anchor="middle" fill="${text}">${title}</text><text x="${w / 2}" y="${y + 2.05}" font-size=".58" font-weight="600" text-anchor="middle" fill="${dim}">${sub}</text>`;
  const shake = el => { if (el.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) el.animate([{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 200); };
  /** Twelve colors that are easy to tell apart. Each has its own mark too, for anyone who can't go by color. */
  const HUES = ['#e8453c', '#3d84e0', '#ffc62e', '#3fae5a', '#9a5bd0', '#ff8a2a', '#25b8c4', '#ff8fbd', '#8a5a35', '#b9e04c', '#47527a', '#f6ecd6'];
  const MARKS = ['M-.4 0a.4.4 0 1 0 .8 0a.4.4 0 1 0-.8 0z', 'M0-.42L.44.36H-.44z', 'M-.35-.35H.35V.35H-.35z', 'M0-.48L.4 0 0 .48-.4 0z', 'M0-.48L.14-.16.47-.14.21.08.3.42 0 .23-.3.42-.21.08-.47-.14-.14-.16z', 'M-.14-.42H.14V-.14H.42V.14H.14V.42H-.14V.14H-.42V-.14H-.14z',
    'M0 .42L-.4 0A.22.22 0 0 1 0-.24 .22.22 0 0 1 .4 0z', 'M.2-.42A.44.44 0 1 0 .2.42 .36.36 0 0 1 .2-.42z', 'M0-.48Q.36-.02.34.16A.34.32 0 0 1-.34.16Q-.36-.02 0-.48z', 'M-.4-.36H.4V-.12H-.4zM-.4.12H.4V.36H-.4z', 'M-.4-.2L-.2-.4 0-.2.2-.4.4-.2.2 0 .4.2.2.4 0 .2-.2.4-.4.2-.2 0z', 'M-.22-.4H.22L.46 0 .22.4H-.22L-.46 0z'];
  const mark = (c, x, y, z) => `<path transform="translate(${x} ${y}) scale(${z})" d="${MARKS[c]}" fill="${c === 8 || c === 10 || c === 1 || c === 4 ? 'rgba(255,255,255,.62)' : 'rgba(20,10,30,.38)'}"/>`;
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, mouse = () => matchMedia('(hover:hover) and (pointer:fine)').matches; // mouse = a computer, most likely with a keyboard too
  /** Tilting the phone. now() = how many degrees it leans to the right, or to the left when it's less than 0, whichever way up it's held. It's null when there's no telling: on a computer, or before an iPhone has said yes.
      ask(then) has to come from a tap. iPhones show a question of their own the first time, and everything else goes right ahead. */
  const tilt = (() => {
    let on = false, v = null, asked = false, told = null; const D = () => window.DeviceOrientationEvent;
    const feel = e => {
      if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') asked = true; // nothing in here that feels it, so there's no use in asking
      else { const k = Math.PI / 180, x = Math.cos(e.beta * k) * Math.sin(e.gamma * k), y = Math.sin(e.beta * k), a = ((screen.orientation && screen.orientation.angle !== undefined ? screen.orientation.angle : window.orientation || 0) + 360) % 360, q = a === 90 ? y : a === 270 ? -y : a === 180 ? -x : x; v = Math.asin(Math.max(-1, Math.min(1, q))) / k; }
      if (told) { const f = told; told = null; f(); }
    };
    return {
      now: () => v, shy: () => !asked && v === null && !!D() && !!D().requestPermission,
      /** Begin to feel for it. first() is called once it's clear if this phone can tell. */
      start(first) { told = first; if (D() && !on) { on = true; addEventListener('deviceorientation', feel); } }, stop() { on = false; v = told = null; removeEventListener('deviceorientation', feel); },
      ask(then) { const done = () => { asked = true; then(); }; if (!this.shy()) return done(); D().requestPermission().then(done, done); }
    };
  })();
  /** Animate one element, unless the player asked for less motion. */
  const move = (el, frames, ms, more) => el && el.animate && !still() ? el.animate(frames, Object.assign({ duration: ms, easing: 'ease-in-out' }, more)) : null;
  /** A small chart for after a game: a column for each [name, number], with the number on top, and a line for the goal if there is one. */
  function columns(L, title, goal, unit = '') {
    const top = Math.max(goal || 0, 1, ...L.map(q => q[1])), tall = v => Math.round(62 * v / top);
    return `<div class="cols" role="img" aria-label="${title}: ${L.map(q => `${q[0]}, ${q[1]}`).join('; ')}"><p>${title}</p><div>${goal ? `<s style="bottom:${tall(goal) + 18}px"><span>${goal}${unit}</span></s>` : ''}${L.map(([n, v]) => `<i><b>${v}</b><u style="height:${tall(v)}px"></u><em>${n}</em></i>`).join('')}</div></div>`;
  }
  /** Card tables without a mouse: arrows go from pile to pile, Enter picks cards up and puts them down, and up and down take more or fewer of them.
     piles() lists { id, max, box(k), say, go }: how many cards can be picked up there, the frame [x, y, w, h] around the last k of them, and go() for a pile that does something else, like a deck.
     cols = how many piles are columns that stand side by side, with ids from 0. put(a, b, k) moves them or says why it can't, best(a, k) does what a tap does, and name(a, k) says which cards they are. The game's status has to show G.say. */
  function piles(G, { piles, put, best, name, cols }) {
    let has = null, many = {}, n = 0; const heard = t => { document.getElementById('heard').textContent = t; }, fresh = () => { if (n !== G.hist.length) { n = G.hist.length; has = null; many = {}; } if (!G.say || !G.keys()) has = null; }, size = q => has ? has.a === q.id ? has.k : 1 : Math.max(1, Math.min(q.max, many[q.id] || q.max));
    const hold = () => { G.say = `You're holding ${name(has.a, has.k)}. Go to another pile and press Enter, or press Enter again for the best place.`; G.draw(); };
    const use = q => {
      fresh(); if (q.go) { has = null; return q.go(); } if (!has) { if (!q.max) return; has = { a: q.id, k: size(q) }; G.hint = null; hold(); return; }
      const { a, k } = has; has = null; G.say = ''; if (a === q.id) best(a, k); else put(a, q.id, k); G.draw();
    };
    return {
      /** The cards that are picked up, as { a: which pile, k: how many }. */
      get held() { fresh(); return has; },
      spots() { fresh(); return piles().map(q => { const [x, y, w, h] = q.box(size(q)); return { id: q.id, x, y, w, h, say: q.say, first: q.first, col: q.id < cols ? q.id : undefined, go: () => use(q) }; }); },
      key(k) {
        fresh(); if (k === 'Backspace' && has) { G.say = ''; G.draw(); return true; } const up = /^(ArrowUp|w)$/i.test(k); if (!up && !/^(ArrowDown|s)$/i.test(k) || !G.keys()) return false;
        const q = piles().find(q => q.id === G.at()); if (!q || q.go || q.max < 2 || has && has.a !== q.id) return false; const to = size(q) + (up ? 1 : -1); if (to < 1 || to > q.max) return false;
        if (has) { has.k = to; hold(); } else { many[q.id] = to; heard(name(q.id, to)); G.draw(); } return true;
      }
    };
  }
  /** Hints for games where you can get stuck. solve(p, s) lists moves that win from s, or gives null; play(p, s, move) makes one. Ways already found are remembered. */
  function guide(solve, play, start) {
    const memo = new WeakMap(), put = (s, q) => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, JSON.parse(JSON.stringify(q))); };
    const next = (p, s) => {
      let M = memo.get(p); if (!M) memo.set(p, M = new Map()); const k = JSON.stringify(s);
      if (!M.has(k)) { const way = solve(p, s), q = JSON.parse(k); if (!way) M.set(k, null); else for (const m of way) { M.set(JSON.stringify(q), m); play(p, q, m); } }
      const m = M.get(k); return m === undefined ? null : m;
    };
    /** Nothing wins from here, so offer the latest position that still can. */
    const back = (p, s, G) => {
      const H = G ? G.hist : []; let a = 0, b = H.length; // a position that can win only follows others that can
      while (a < b) { const c = (a + b) >> 1; if (next(p, JSON.parse(H[c])) !== null) a = c + 1; else b = c; }
      const n = H.length - a + 1;
      return a ? { text: n > 1 ? `You can't win from here. The last ${n} moves led to a dead end.` : "You can't win from here. That last move led to a dead end.", label: n > 1 ? `Take back ${n}` : 'Take it back', back: true, act: s => put(s, JSON.parse(H[a - 1])) }
        : { text: "You can't win from here, so it's best to start this one over.", label: 'Start over', back: true, act: s => put(s, start(p)) };
    };
    return { next, back };
  }
  /** What to say when someone wins one of the games that only ever existed in ads. */
  const BRAGS = ['The hand in the ad could never.', 'They said only 1% could do it.', 'And it really is in the game!', 'No download needed. You already have it.', 'Finally, the game from the ad.', 'The ad always stops right before this part.', 'Turns out it wasn\'t impossible.', 'Somewhere, an ad is still failing at this.'];
  const brag = p => BRAGS[(p.num * 5 + 3) % 8];
  /** One tick of falling water, lava and gold on a grid with a solid rim. Whole numbers only, so it runs the same everywhere.
      0 air, 1 rock, 2 water, 3 lava, 4 gold, 5 ice, 6 earth, 8 and up are pins. Says whether anything happened. */
  function flow(g, w, h, t, met) { // met(where, what) hears about everything that lava ran into
    let busy = false, lava = false;
    for (let y = h - 2; y > 0; y--) for (let q = 1, right = t + y & 1, row = y * w; q < w - 1; q++) {
      const x = right ? q : w - 1 - q, i = row + x, k = g[i]; if (k < 2 || k > 4) continue; const b = i + w; if (k === 3) lava = true;
      if (!g[b]) { g[b] = k; g[i] = 0; busy = true; continue; } if (k === 4 && g[b] === 2) { g[b] = 4; g[i] = 2; busy = true; continue; } // gold sinks
      const d = (t >> 1) + x & 1 ? 1 : -1, e = !g[i + d] && !g[b + d] ? d : !g[i - d] && !g[b - d] ? -d : 0; if (e) { g[b + e] = k; g[i] = 0; busy = true; continue; }
      if (k === 4) continue; let best = 0, far = w; // liquids look both ways for somewhere to drop
      for (let n = 1; n < far && !g[i + d * n]; n++) if (!g[b + d * n]) { far = n; best = d; } for (let n = 1; n < far && !g[i - d * n]; n++) if (!g[b - d * n]) { far = n; best = -d; }
      if (best) { g[i + best * Math.min(far, 2)] = k; g[i] = 0; busy = true; }
    }
    if (lava) for (let i = w, near = [w, -1, 1, -w]; i < w * (h - 1); i++) if (g[i] === 3) for (let q = 0; q < 4; q++) { const j = i + near[q]; // lava boils away in water, melts ice and ruins gold
      if (g[j] === 2 || g[j] === 5) { if (met) met(j, g[j]); g[j] = 0; g[i] = 0; busy = true; break; } if (g[j] === 4) { if (met) met(j, 4); g[j] = 0; busy = true; }
    }
    return busy;
  }
  /** A smooth outline around the squares where on(i) is true, for water, lava and tunnels. cut = how close it hugs them: .5 keeps to their edges, less goes a little over. Squares too much on their own for that come back as drops. */
  function pool(w, h, on, cut) {
    const W = w + 4, H = h + 4, f = new Float32Array(W * H), next = new Int32Array(W * H * 2).fill(-1), px = new Float32Array(W * H * 2), py = new Float32Array(W * H * 2), drops = [], q = new Path2D();
    for (let i = 0; i < w * h; i++) if (on(i)) { const x = i % w, j = ((i - x) / w + 2) * W + x + 2; f[j] += 4; f[j - 1] += 2; f[j + 1] += 2; f[j - W] += 2; f[j + W] += 2; f[j - W - 1]++; f[j - W + 1]++; f[j + W - 1]++; f[j + W + 1]++; }
    for (let i = 0; i < w * h; i++) if (on(i) && f[((i / w | 0) + 2) * W + i % w + 2] < cut * 16) drops.push([i % w + .5, (i / w | 0) + .5]);
    const at = (j, k, e) => { const v = (cut * 16 - f[j]) / (f[k] - f[j]), x = j % W - 1.5, y = (j / W | 0) - 1.5; if (k === j + 1) { px[e] = x + v; py[e] = y; } else { px[e] = x; py[e] = y + v; } return e; };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const j = y * W + x, m = (f[j] >= cut * 16) + 2 * (f[j + 1] >= cut * 16) + 4 * (f[j + W + 1] >= cut * 16) + 8 * (f[j + W] >= cut * 16); if (!m || m === 15) continue;
      const T = () => at(j, j + 1, j * 2), B = () => at(j + W, j + W + 1, (j + W) * 2), L = () => at(j, j + W, j * 2 + 1), R = () => at(j + 1, j + W + 1, j * 2 + 3);
      if (m & 1 && !(m & 8)) next[L()] = m & 2 ? m & 4 ? B() : R() : T(); if (m & 2 && !(m & 1)) next[T()] = m & 4 ? m & 8 ? L() : B() : R(); if (m & 4 && !(m & 2)) next[R()] = m & 8 ? m & 1 ? T() : L() : B(); if (m & 8 && !(m & 4)) next[B()] = m & 1 ? m & 2 ? R() : T() : L();
    }
    for (let s = 0; s < next.length; s++) { if (next[s] < 0) continue; const P = []; for (let e = s; next[e] >= 0;) { P.push(e); const n = next[e]; next[e] = -1; e = n; } const mid = (a, b) => [(px[a] + px[b]) / 2, (py[a] + py[b]) / 2]; q.moveTo(...mid(P[P.length - 1], P[0])); P.forEach((e, i) => q.quadraticCurveTo(px[e], py[e], ...mid(e, P[(i + 1) % P.length]))); q.closePath(); }
    q.drops = drops; return q;
  }
  /** A canvas that fills the board. paint(c, scale) draws in board units, and runs again whenever the size changes. fine = the most pixels per point: less is quicker when everything moves. */
  const SHARP = {}; // how sharp each game was drawn last, so the next board starts out right
  function sketch(G, w, h, paint, fine = 3) {
    G.el.innerHTML = '<canvas style="width:100%;height:100%;display:block;border-radius:12px"></canvas>'; const cv = G.el.firstChild, c = cv.getContext('2d');
    // When a phone can't keep up while things are moving, the picture gets a little less sharp. If that doesn't help (some phones just show fewer pictures to save power), it goes back to sharp and stays there.
    const K = SHARP[G.g.id] = SHARP[G.g.id] && Date.now() - SHARP[G.g.id].at < 6e5 ? SHARP[G.g.id] : { sharp: 1, was: 0, fixed: false }; let last = 0, n = 0, sum = 0; const pace = () => { const t = performance.now(), gap = t - last; last = t; if (K.fixed || gap < 4 || gap > 150) return; sum += gap; if (++n < 30) return; const usual = sum / n; n = sum = 0; K.at = Date.now(); if (K.was && usual > K.was * .92) { K.sharp /= .78; K.fixed = true; } else if (usual > 23) { K.was = usual; K.sharp *= .78; if (K.sharp < .4) K.fixed = true; } else K.fixed = !!K.was; };
    const go = () => { pace(); const most = window.devicePixelRatio || 1, d = Math.max(Math.min(1, most), Math.min(fine, most) * K.sharp), W = Math.round(cv.clientWidth * d), H = Math.round(cv.clientWidth * h / w * d); if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; forget(); } c.setTransform(W / w, 0, 0, W / w, 0, 0); c.lineCap = c.lineJoin = 'round'; c.dense = d >= 2; beat++; lively = performance.now(); paint(c, W / w); if (G.aim) G.aim(); };
    new ResizeObserver(go).observe(cv); return go;
  }
  /* Pictures as lists of [color, path], for both canvas and SVG. */
  const PATHS = new Map(), path = d => { let q = PATHS.get(d); if (!q) PATHS.set(d, q = new Path2D(d)); return q; };
  /* Drawing shapes afresh sixty times a second is slow, so each picture is drawn once at about the right size and then copied. */
  let shelf = new Map(), exact = new Map(), sizes = new Map(), stored = 0, beat = 0; const forget = () => { exact = new Map(); sizes = new Map(); }; const boxes = new Map();
  /** How many pixels a unit takes up right now, also when things are turned around or mirrored. */
  const scaleOf = t => { if (t.getTransform) t = t.getTransform(); return Math.sqrt(Math.max(t.a * t.a + t.b * t.b, t.c * t.c + t.d * t.d)); };
  function drawn(e, box, draw) {
    const w = Math.ceil(box[2] * e) + 2, h = Math.ceil(box[3] * e) + 2, q = document.createElement('canvas'), k = q.getContext('2d'); if (stored > 12e6) { shelf = new Map(); forget(); stored = 0; } stored += w * h; q.width = w; q.height = h;
    k.lineCap = k.lineJoin = 'round'; k.setTransform(e, 0, 0, e, 1 - box[0] * e, 1 - box[1] * e); draw(k); q.e = e; return q;
  }
  /** Draw a picture with its middle at x y and size z. box is [left, top, width, height] in its own units, and draw(c) makes it the first time. */
  function sprite(c, key, box, x, y, z, draw, flip, turn) {
    const t = c.getTransform(), px = scaleOf(t) * z;
    if (c.dense && !flip && !turn && !t.b && !t.c && t.a > 0 && Math.abs(t.a - t.d) < 1e-6) { // one that stays the same size for ten pictures in a row is kept at just that size: quicker to copy, and sharper
      const id = key + '=' + Math.round(px * 64); let q = exact.get(id); if (!q) { if (exact.size > 3000) forget(); exact.set(id, q = { n: 0, at: 0 }); } if (!q.e && q.at !== beat) { q.n = q.at === beat - 1 ? q.n + 1 : 0; q.at = beat; const k = sizes.get(key) || 0; if (q.n > 8 && k < 12) { sizes.set(key, k + 1); q = drawn(px, box, draw); exact.set(id, q); } }
      if (q.e) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(q, Math.round(t.e + x * t.a + box[0] * px - 1), Math.round(t.f + y * t.d + box[1] * px - 1)); c.setTransform(t); return; }
    }
    const b = Math.ceil(Math.log2(Math.max(4, px)) * 2) / 2, id = key + '@' + b; let q = shelf.get(id); if (!q) { q = drawn(2 ** b, box, draw); shelf.set(id, q); }
    const e = q.e, X = box[0] - 1 / e, Y = box[1] - 1 / e; if (!flip && !turn) { c.drawImage(q, x + X * z, y + Y * z, q.width / e * z, q.height / e * z); return; }
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(flip ? -z : z, z); c.drawImage(q, X, Y, q.width / e, q.height / e); c.restore();
  }
  /** How much room a picture made of paths takes up. */
  function bounds(art) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden'); s.innerHTML = `<g>${svg(art)}</g>`; document.body.append(s); const b = s.firstChild.getBBox(); s.remove(); return [b.x, b.y, b.width, b.height];
  }
  function stamp(c, art, x, y, z, flip, turn) {
    let q = boxes.get(art); if (!q) boxes.set(art, q = { key: 'art' + boxes.size, box: bounds(art) }); const draw = k => { for (const [col, d] of art) { k.fillStyle = col; k.fill(path(d)); } };
    if (scaleOf(c) * z < 220) return sprite(c, q.key, q.box, x, y, z, draw, flip, turn); c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(flip ? -z : z, z); draw(c); c.restore(); // very big ones are rare, so just draw them
  }
  /** A round blob of one color. */
  const dot = (c, col, x, y, r) => sprite(c, 'dot' + col, [-1, -1, 2, 2], x, y, r, k => { k.fillStyle = col; k.beginPath(); k.arc(0, 0, 1, 0, 7); k.fill(); });
  /** A picture as wide as the board that only changes now and then. fill(c) draws it when it's new, or when its size or stamp changes. */
  function layer(w, h, fill) { const q = document.createElement('canvas'), k = q.getContext('2d'); let was = ''; return (c, tag = '', more) => { const id = c.canvas.width + '|' + c.canvas.height + '|' + tag; if (id !== was) { was = id; const e = c.canvas.width / w; q.width = c.canvas.width; q.height = Math.min(c.canvas.height, Math.ceil(h * e - .01)); k.setTransform(e, 0, 0, e, 0, 0); k.lineCap = k.lineJoin = 'round'; fill(k); } if (more) more(k); const t = c.getTransform(); if (t.b || t.c || Math.abs(t.a * w - q.width) > .01 || Math.abs(t.d - t.a) > 1e-6) return c.drawImage(q, 0, 0, w, q.height * w / q.width); c.setTransform(1, 0, 0, 1, Math.round(t.e), Math.round(t.f)); c.drawImage(q, 0, 0); c.setTransform(t); }; } // dot for dot is much quicker than resizing, and sharper
  const svg = art => art.map(e => `<path d="${e[1]}" fill="${e[0]}"/>`).join('');
  const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
  /** Bold text with an outline, so it reads on anything. Built from ready-made letters, since the numbers change all the time. */
  const FACE = '800 1px Roboto,system-ui,sans-serif', wide = new Map(), ruler = () => ruler.c || (ruler.c = document.createElement('canvas').getContext('2d'));
  const breadth = ch => { let v = wide.get(ch); if (v === undefined) { const c = ruler(); c.font = FACE.replace('1px', '100px'); wide.set(ch, v = c.measureText(ch).width / 100); } return v; };
  /** How wide a word is at size 1, and the biggest size up to `most` that fits it into a width. */
  const girth = t => [...String(t)].reduce((n, ch) => n + breadth(ch), 0), fitted = (t, w, most) => Math.min(most, w / girth(t)).toFixed(3);
  const caption = (c, t, x, y, size, col = '#fff', edge = '#1b1430', side = 'center') => {
    const L = [...String(t)], W = L.reduce((n, ch) => n + breadth(ch), 0) * size, x0 = side === 'center' ? x - W / 2 : side === 'right' ? x - W : x, base = y + size * .36;
    for (const line of edge ? [edge, null] : [null]) { let at = x0; for (const ch of L) { const v = breadth(ch); if (ch !== ' ') sprite(c, ch + (line || col) + (line ? 'o' : ''), [-.15, -1.05, v + .3, 1.45], at, base, size, k => { k.scale(.01, .01); k.font = FACE.replace('1px', '100px'); if (line) { k.strokeStyle = line; k.lineWidth = 22; k.strokeText(ch, 0, 0); } else { k.fillStyle = col; k.fillText(ch, 0, 0); } }); at += v * size; } }
  };
  /** A road running away from you: turns a spot on it (x across, z ahead) into [x, y, size] on the board. */
  const road = (w, top, base, near, deep) => (x, z) => { const k = 1 / (1 + Math.max(-4, z) * deep); return [w / 2 + x * near * k, top + (base - top) * k, k * near]; };
  /** A crowd standing in a loose spiral, back row first: [across, ahead]. */
  const crowd = n => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, q = Math.sqrt(i) * .42; return [Math.cos(a) * q, Math.sin(a) * q]; }).sort((a, b) => b[1] - a[1]);
  /* Shared by the number grids: the rows, columns and boxes, a filled grid to start from, and a board with a number pad.
     Cells are numbered row by row. In a game's state, v holds the numbers written in and m the pencil marks, one bit for each number. */
  const grids = boxes => {
    const memo = {};
    function houses(n) {
      if (memo[n]) return memo[n];
      const bh = n < 9 ? 2 : 3, bw = n === 4 ? 2 : 3, h = [];
      for (let i = 0; i < n; i++) h.push({ name: 'row ' + (i + 1), c: range(n).map(x => i * n + x) });
      for (let i = 0; i < n; i++) h.push({ name: 'column ' + (i + 1), c: range(n).map(y => y * n + i) });
      if (boxes) for (let i = 0; i < n; i++) {
        const per = n / bw, by = Math.floor(i / per) * bh, bx = (i % per) * bw;
        h.push({ name: 'this box', c: range(n).map(k => (by + Math.floor(k / bw)) * n + bx + k % bw) });
      }
      const peers = range(n * n).map(c => { const s = new Set(h.filter(u => u.c.includes(c)).flatMap(u => u.c)); s.delete(c); return [...s]; });
      return memo[n] = { h, peers, bh, bw };
    }
    /** A full grid that follows the rules. */
    function fill(r, n) {
      const { peers } = houses(n), v = Array(n * n).fill(0), all = (1 << n) - 1;
      const cand = c => { let m = all; for (const d of peers[c]) if (v[d]) m &= ~(1 << (v[d] - 1)); return m; };
      (function go() {
        let best = -1, bm = 0, bk = 99;
        for (let c = 0; c < n * n; c++) if (!v[c]) { const m = cand(c), k = bits(m); if (k < bk) { best = c; bm = m; bk = k; } }
        if (best < 0) return true;
        for (const d of shuffle(r, range(n))) if ((bm >> d) & 1) { v[best] = d + 1; if (go()) return true; }
        v[best] = 0; return false;
      })();
      return v;
    }
    /* A solver's notes: m = numbers each cell could still hold, done = cells already settled. */
    const fresh = n => ({ m: Array(n * n).fill((1 << n) - 1), done: Array(n * n).fill(0) });
    function place(n, S, c, d) { S.m[c] = 1 << (d - 1); S.done[c] = 1; for (const e of houses(n).peers[c]) S.m[e] &= ~S.m[c]; }
    const start = n => ({ v: Array(n * n).fill(0), m: Array(n * n).fill(0) }), repeats = (n, v) => new Set(range(n * n).filter(c => v[c] && houses(n).peers[c].some(e => v[e] === v[c])));
    /** Write a number in, and rub its pencil marks out of every cell that can't hold it any more. */
    function put(n, s, c, d, more = [], rub = true) { s.v[c] = d; s.m[c] = 0; if (rub) for (const e of houses(n).peers[c].concat(more)) s.m[e] &= ~(1 << (d - 1)); }
    /** What to say about a number that's there twice: about the last one written in, if it's one of them. more(c) = other cells that must differ from c, and what to call them. */
    function twice(n, s, more) {
      const { h, peers } = houses(n), v = s.v, near = c => peers[c].concat(more ? more(c)[0] : []), same = c => v[c] ? [...new Set(near(c))].filter(e => e !== c && v[e] === v[c]) : [];
      const c = s.at >= 0 && same(s.at).length ? s.at : v.findIndex((d, c) => same(c).length); if (c < 0) return ''; const L = same(c), at = h.filter(u => u.c.includes(c) && L.some(e => u.c.includes(e))).map(u => u.name === 'this box' ? 'that box' : u.name);
      if (more && L.some(e => more(c)[0].includes(e))) at.push(more(c)[1]); const end = at.pop();
      return `There's already ${v[c] === 8 ? 'an' : 'a'} ${v[c]} in ${at.length ? at.join(', ') + ' and ' + end : end}. They can't ${L.length > 1 ? 'all' : 'both'} be there.`;
    }
    /** The board for paper, in black on white. o: at(c) = what's in a square, pens = groups of squares with a line around them, dash = those lines are dashed and sit inside, tags = what's in the corner of each group, over = anything drawn on top. */
    function paper(n, o) {
      const x = c => c % n, y = c => Math.floor(c / n), T = 'font-family="Roboto,Arial,sans-serif"', line = (d, w, more = '') => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" ${more}/>`; let q = '', thick = '';
      range(n * n).forEach(c => { const v = o.at(c); if (v) q += `<text x="${x(c) + .5}" y="${y(c) + (o.pens ? .76 : .72)}" font-size=".6" text-anchor="middle" ${T}>${v}</text>`; });
      if (boxes) { const L = houses(n).h[2 * n].c, bw = L.filter(c => c < n).length, bh = n / bw; for (let i = 1; i < n / bw; i++) thick += `M${i * bw} 0V${n}`; for (let i = 1; i < n / bh; i++) thick += `M0 ${i * bh}H${n}`; }
      (o.pens || []).forEach((L, k) => { const on = new Set(L), has = (a, b) => a >= 0 && b >= 0 && a < n && b < n && on.has(b * n + a), g = o.dash ? .07 : 0; let d = ''; for (const c of L) { const a = x(c), b = y(c), l = !has(a - 1, b), r = !has(a + 1, b), t = !has(a, b - 1), u = !has(a, b + 1), A = a + (l ? g : 0), B = a + 1 - (r ? g : 0), C = b + (t ? g : 0), D = b + 1 - (u ? g : 0); if (l) d += `M${A} ${C}V${D}`; if (r) d += `M${B} ${C}V${D}`; if (t) d += `M${A} ${C}H${B}`; if (u) d += `M${A} ${D}H${B}`;
        if (o.dash) for (const [i, j, e, f] of [[-1, -1, a, b], [1, -1, a + 1, b], [-1, 1, a, b + 1], [1, 1, a + 1, b + 1]]) if (has(a + i, b) && has(a, b + j) && !has(a + i, b + j)) d += `M${e - i * g} ${f}V${f - j * g}H${e}`; } // the corner where a group bends inward
        q += line(d, o.dash ? .022 : .07, o.dash ? 'stroke-dasharray=".07 .05"' : 'stroke-linecap="square"'); const c = Math.min(...L); if (o.tags) q += `<rect x="${x(c) + .055}" y="${y(c) + .045}" width="${String(o.tags[k]).length * .155 + .05}" height=".26" fill="#fff"/><text x="${x(c) + .09}" y="${y(c) + .27}" font-size=".25" font-weight="600" ${T}>${o.tags[k]}</text>`; });
      return `<rect width="${n}" height="${n}" fill="#fff"/>${line(range(n - 1).map(i => `M${i + 1} 0V${n}M0 ${i + 1}H${n}`).join(''), .018)}${q}${line(thick, .065)}${line(`M0 0H${n}V${n}H0z`, .08)}${o.over || ''}`;
    }
    /** Things a player can switch off. */
    const options = [
      { key: 'clash', label: 'Point out numbers that repeat', def: true }, { key: 'same', label: 'Shade the same number everywhere', def: true }, { key: 'near', label: boxes ? 'Shade the row, column and box' : 'Shade the row and column', def: true },
      { key: 'rub', label: 'Erase notes that stop being possible', def: true }, { key: 'left', label: 'Show how many of each number are left', def: true }, { key: 'rest', label: 'Pause by itself', def: true }, { key: 'time', label: 'Show the timer', def: true }
    ];
    const PEN = 'M4 20l1.2-4.6L15.8 4.8a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.6 18.8z', PENS = { u: '<path d="M9 5L3.5 10.5 9 16v-3.7c5-.3 8.7 1.2 11.5 5.2C19.5 11.5 15.5 8.8 9 8.7z" fill="currentColor"/>', 0: '<path d="M13.5 4.3l6.2 6.2a1.5 1.5 0 0 1 0 2.1L13 19.3H8.2l-4-4a1.5 1.5 0 0 1 0-2.1l7.2-8.9a1.5 1.5 0 0 1 2.1 0z" fill="currentColor"/><path d="M7.7 9.8l6.7 6.7" stroke="var(--bg)" stroke-width="1.6"/>', f: `<path d="${PEN}" fill="currentColor" transform="translate(-2 -1)"/><path d="M14 15h8M14 18.5h8M14 22h8" stroke="currentColor" stroke-width="1.9"/>`, n: `<path d="${PEN}" fill="currentColor"/>`, h: '<path d="M12 2.5a6.7 6.7 0 0 1 3.9 12.1c-.7.6-1 1.2-1 2H9.1c0-.8-.3-1.4-1-2A6.7 6.7 0 0 1 12 2.5zM9.2 18.2h5.6v1.4H9.2zM10 20.7h4c-.3.9-1 1.4-2 1.4s-1.7-.5-2-1.4z" fill="currentColor"/>' };
    /** The board. o has: back and lines = drawings under and over the selected cell, given = cells you can't change, bad(s) = cells to show in red, top(s) = anything drawn with the numbers, put(s, c, d, rub), marks(k) = [across, down, size] of a pencil mark, more(c) = other cells that must differ from c, and colors = [given, written in, notes, repeated]. */
    function board(G, n, o) {
      const { el, pad } = G, { peers, h: HOUSES } = houses(n), [INK, PEN, LEAD, RED] = o.colors || ['#1d2b26', '#1f4fa3', '#1d2b26', '#c4160a']; let sel = -1, notes = false, held = 0, long = 0, full = null;
      el.innerHTML = `<svg viewBox="0 0 ${n} ${n}">${o.back}<g class="sel"></g>${o.lines}<g class="top"></g><g class="glow"></g></svg>`; const [under, top, glow] = ['.sel', '.top', '.glow'].map(q => el.querySelector(q));
      pad.innerHTML = `<div class="pens">${[['u', 'Undo'], ['0', 'Erase'], ['f', 'Fill notes'], ['n', 'Notes'], ['h', 'Hint']].map(([d, t]) => `<button data-d="${d}"><svg viewBox="0 0 24 24">${PENS[d]}</svg><span>${t}</span>${d === 'n' ? '<em></em>' : d === 'h' ? '<em class="cost"></em>' : d === 'u' ? '<em class="cost undoes"></em>' : ''}</button>`).join('')}</div><div class="digits" style="grid-template-columns:repeat(${n},1fr)">${range(n).map(i => `<button class="key" data-d="${i + 1}"><b>${i + 1}</b><small></small></button>`).join('')}</div>`; let faces = false;
      const count = d => G.s.v.filter(v => v === d).length, can = (s, c) => [...peers[c], ...(o.more ? o.more(c) : [])].reduce((m, e) => s.v[e] && e !== c ? m & ~(1 << (s.v[e] - 1)) : m, (1 << n) - 1), bare = s => s.v.some((d, c) => !d && !s.m[c]);
      /** Write number d in cell c, or pencil it in, or take it out if it's there already. */
      const write = (c, d) => { G.commit(s => { s.at = c; if (notes) { if (!s.v[c]) s.m[c] ^= 1 << (d - 1); } else if (s.v[c] === d) s.v[c] = 0; else o.put(s, c, d, G.opt('rub')); }); if (held && !notes && count(held) >= n) { held = 0; if (!G.won) G.draw(); } };
      const press = d => {
        if (d === 'u') return G.undo(); if (d === 'h') return G.tip(); if (d === 'n') { notes = !notes; G.draw(); return; }
        if (d === 'f') { G.commit(s => { const some = bare(s); s.v.forEach((v, c) => { if (!v) s.m[c] = some ? s.m[c] ? s.m[c] & can(s, c) : can(s, c) : 0; }); }); return; } // cells that have notes keep the ones still possible
        if (d && (sel < 0 || held)) { hold(held === d ? 0 : d); return; }
        if (sel < 0 || o.given.has(sel)) return;
        if (d) write(sel, d); else G.commit(s => { if (s.v[sel]) s.v[sel] = 0; else s.m[sel] = 0; });
      };
      /** Pick a number up, so that every cell tapped next gets it. */
      const hold = d => { held = d; sel = -1; G.hint = null; G.draw(); };
      const keys = pad.querySelector('.digits'), key = e => { const b = e.target.closest('button'); return b && !G.won ? b.dataset.d : ''; };
      pad.onclick = e => { const d = key(e); if (long === 1) { long = 0; return; } if (d) press(/\d/.test(d) ? +d : d); };
      keys.onpointerdown = e => { const d = +key(e); clearTimeout(long); long = 0; if (d) long = setTimeout(() => { long = 1; if (!G.won && el.contains(under)) hold(d); }, 420); }; keys.onpointerup = keys.onpointercancel = keys.onpointerleave = () => { if (long !== 1) clearTimeout(long); }; keys.oncontextmenu = e => e.preventDefault();
      return {
        w: n, h: n,
        draw() {
          G.at = sel; const s = G.s, h = G.hint, bad = G.opt('clash') || !s.v.includes(0) ? o.bad(s) : new Set(), box = (c, f, a) => `<rect x="${c % n}" y="${Math.floor(c / n)}" width="1" height="1" fill="${f}" opacity="${a}"/>`; let u = '', t = o.top ? o.top(s) : ''; const show = G.won || h ? 0 : held || (sel >= 0 ? s.v[sel] : 0);
          const pics = !!o.face && o.face.on(); if (pics !== faces) { faces = pics; pad.querySelectorAll('.digits b').forEach((b, i) => { b.innerHTML = pics ? `<svg viewBox="0 0 1 1">${o.face(i + 1)}</svg>` : i + 1; }); }
          if (h) u += h.look.map(c => box(c, o.look || '#fff', .75)).join('') + (h.rays || []).map(([a, b]) => `<path d="M${a % n + .5} ${Math.floor(a / n) + .5}L${b % n + .5} ${Math.floor(b / n) + .5}" stroke="#f0a500" stroke-width=".42" stroke-linecap="round" opacity=".38"/>`).join('') + (h.why || []).map(c => `<rect x="${c % n + .06}" y="${Math.floor(c / n) + .06}" width=".88" height=".88" rx=".44" fill="#ffc62e"/>`).join('') + (h.aim >= 0 ? box(h.aim, '#f0a500', .8) : '');
          else if (!G.won) u += (sel >= 0 && G.opt('near') ? peers[sel].map(c => box(c, '#f0a500', .13)).join('') : '') + (show && G.opt('same') ? s.v.map((d, c) => d === show && c !== sel ? box(c, '#f0a500', .4) : '').join('') : '') + (sel >= 0 ? box(sel, '#f0a500', .75) : '') + [...bad].filter(c => c !== sel).map(c => box(c, '#ff3b2a', .28)).join('');
          s.v.forEach((d, c) => {
            const x = c % n, y = Math.floor(c / n);
            if (d && pics) t += `${o.given.has(c) ? `<rect x="${x + .07}" y="${y + .07}" width=".86" height=".86" rx=".16" fill="${INK}" opacity=".13"/>` : ''}<g transform="translate(${x + .14} ${y + .14}) scale(.72)"${bad.has(c) ? ' opacity=".45"' : ''}>${o.face(d)}</g>`;
            else if (d) t += `<text x="${x + .53}" y="${y + (o.drop || .8)}" font-size=".62" text-anchor="middle" font-weight="${o.given.has(c) ? 800 : 500}" fill="${bad.has(c) ? RED : o.given.has(c) ? INK : PEN}">${d}</text>`;
            else if (s.m[c]) for (let k = 0; k < n; k++) if ((s.m[c] >> k) & 1) { const [a, b, z] = o.marks(k), on = k + 1 === show && G.opt('same'); t += pics ? `<g transform="translate(${(x + a - z * .55).toFixed(2)} ${(y + b - z * .85).toFixed(2)}) scale(${on ? z * 1.25 : z * 1.05})">${o.face(k + 1)}</g>` : `<text x="${(x + a).toFixed(2)}" y="${(y + b).toFixed(2)}" font-size="${on ? z * 1.2 : z}" text-anchor="middle" ${on ? 'font-weight="800"' : ''} fill="${on ? PEN : LEAD}">${k + 1}</text>`; }
          });
          under.innerHTML = u; top.innerHTML = t;
          // a row, column or box that has just been filled glows for a moment
          const now = HOUSES.map(q => q.c.every(c => s.v[c]) && new Set(q.c.map(c => s.v[c])).size === n), lit = full && !G.won ? HOUSES.filter((q, i) => now[i] && !full[i]) : []; full = now;
          if (lit.length) { glow.innerHTML = lit.map(q => q.c.map(c => box(c, '#ffc62e', 0)).join('')).join(''); [...glow.children].forEach((e, i) => ZOG.move(e, [{ opacity: 0 }, { opacity: .7 }, { opacity: 0 }], 420, { delay: i % n * 45 })); }
          pad.querySelectorAll('button').forEach(b => {
            const d = b.dataset.d, k = +d ? n - count(+d) : 0; if (d === 'n') { b.classList.toggle('on', notes); b.lastChild.textContent = notes ? 'ON' : 'OFF'; b.disabled = G.won; } else if (d === 'f') { b.lastChild.textContent = bare(s) || !s.m.some(Boolean) ? 'Fill notes' : 'Clear notes'; b.disabled = G.won; } else if (d === 'u') b.disabled = G.won || !G.hist.length; else if (d === 'h') b.disabled = G.won; else if (d === '0') b.disabled = G.won || sel < 0 || o.given.has(sel) || !s.v[sel] && !s.m[sel];
            else { b.disabled = G.won || !notes && k <= 0 && !(sel >= 0 && s.v[sel] === +d); b.classList.toggle('on', held === +d); b.lastChild.textContent = G.opt('left') && k > 0 ? k : ''; }
          });
        },
        /** A number that's dragged in from the keys. */
        lifts: b => +b.dataset.d > 0,
        place(d, x, y) { const c = Math.floor(y) * n + Math.floor(x); if (x < 0 || y < 0 || x >= n || y >= n || o.given.has(c) || notes && G.s.v[c]) return null; return { at: [c % n, Math.floor(c / n), 1, 1], go() { held = 0; sel = c; if (notes || G.s.v[c] !== +d) write(c, +d); if (!G.won) G.draw(); } }; },
        tap(x, y) {
          const c = Math.floor(y) * n + Math.floor(x); if (x < 0 || y < 0 || x >= n || y >= n) return; const v = G.s.v[c]; if (held && !G.hint && !o.given.has(c) && (!v || v === held)) return write(c, held);
          sel = c === sel && !G.hint ? -1 : c; held = 0; G.hint = null; G.draw();
        },
        key(k) {
          if (/^[0-9]$/.test(k) && +k <= n) press(+k); else if (k === 'Backspace' || k === 'Delete') press(0); else if (/^[nuh]$/i.test(k)) press(k.toLowerCase());
          else if (/^Arrow/.test(k)) { const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k], c = Math.max(sel, 0); held = 0; sel = (Math.floor(c / n) + dy + n) % n * n + (c % n + dx + n) % n; G.draw(); } else return false;
          return true;
        }
      };
    }
    return { houses, fill, fresh, place, start, repeats, put, twice, options, board, paper, PENS };
  };
  const sudoku = grids(true), latin = grids(false); // latin = only rows and columns, no boxes
  /** Levels in different groups can share a name, so a game can give each group a word of its own (tags, in the order of the headings). full = the name to show where the heading can't be seen. */
  function add(g) { let n = -1; for (const L of Object.values(g.levels)) { if (L.head) n++; const tag = L.tag !== undefined ? L.tag : n >= 0 && !L.daily && !L.track && g.tags && g.tags[n]; L.full = tag ? `${tag} ${L.name.toLowerCase()}` : L.name; } return games.push(g); }
  /** Short lessons on boards of their own. names = what each one teaches. A game puts level in its levels as `learn`, and its log and page call the ones here. p.lesson counts from 0. */
  const lessons = names => ({
    level: { name: 'Lesson', info: 'One trick at a time', track: true, off: true, last: names.length, called: n => `Lesson ${n}: ${names[(n - 1) % names.length]}` },
    log(R, { lv, num, good }) { if (lv === 'learn' && good) (R.learned = R.learned || {})[(num - 1) % names.length] = 1; },
    page(R, box, { go }) {
      const had = R.learned || {}, n = Object.keys(had).length, d = document.createElement('details'); d.className = 'ways track'; d.innerHTML = `<summary>Learn the tricks<small>${n ? `${n} of ${names.length}` : `${names.length} short lessons, 3 coins each`}</small></summary>${names.map((t, i) => `<button><i>${i + 1}</i>${t}${had[i] ? '<svg viewBox="0 0 20 20" role="img" aria-label="Done"><path d="M3 10.5l5 5L17.5 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</button>`).join('')}`;
      d.querySelectorAll('button').forEach((b, i) => { b.onclick = () => go('learn', i + 1); }); box.append(d);
    }
  });
  return { columns, piles, lessons, tilt, sudoku, latin, mouse, settle, crosses, clear, resume, girth, fitted, sprite, dot, layer, road, crowd, flow, pool, sketch, stamp, svg, oval, caption, path, brag, HUES, MARKS, mark, still, move, guide, many, dayLevel, daily, live, filled, veil, shake, shops, reward, starsOf, noise() {}, hear() {}, sounds() {}, quiet: () => false, games, add, get: id => games.find(g => g.id === id), rng, int, pick, shuffle, range, bits, generate, seedFor };
})();
if (typeof module !== 'undefined') module.exports = ZOG;
