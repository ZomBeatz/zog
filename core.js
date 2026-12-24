/* ZOG core: game list, repeatable randomness and board making. No network, no stored levels. */
var ZOG = (function () {
  'use strict';
  const games = [];
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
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
  /** The same game, level and number give the same board on every device. */
  async function generate(g, level, num) {
    const r = rng(seedFor(g, level, num));
    let t = Date.now();
    // Hand control back regularly so the screen never freezes.
    const breathe = async () => { if (Date.now() - t > 24) { await new Promise(f => setTimeout(f, 0)); t = Date.now(); } };
    for (let tries = 1; ; tries++) {
      const p = await g.make(r, level, breathe, num);
      if (p && ('num' in p || 'tries' in p || 'rev' in p)) throw Error(g.id + ' uses a reserved name');
      if (p) return Object.assign(p, { num, tries, rev: g.rev || 0 });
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
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : /(s|sh|ch)$/.test(w) ? 'es' : 's'}`;
  /** Runs a game that moves by itself: calls step(seconds) every frame once begun, and pauses when you leave the app. */
  function live(G, step, paused) {
    const node = G.el.firstChild, o = { going: false, begin() { if (o.going || G.won || !G.alive()) return false; last = 0; return o.going = true; } }; let last = 0;
    (function loop(now) {
      if (!G.el.contains(node)) return; requestAnimationFrame(loop); // stops once another screen takes over
      if (!G.alive()) { o.going = false; return; } if (o.going && last && now - last > 1500) { o.going = false; paused(); }
      const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; if (o.going && !G.won) step(dt);
    })(0);
    return o;
  }
  /** A band across the board: "Tap to start". */
  const veil = (w, y, title, sub, back, text, dim) => `<rect y="${y}" width="${w}" height="2.6" fill="${back}" opacity=".88"/><text x="${w / 2}" y="${y + 1.22}" font-size=".95" font-weight="800" text-anchor="middle" fill="${text}">${title}</text><text x="${w / 2}" y="${y + 2.05}" font-size=".58" font-weight="600" text-anchor="middle" fill="${dim}">${sub}</text>`;
  const shake = el => { if (el.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) el.animate([{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 200); };
  /** Twelve colors that are easy to tell apart. Each has its own mark too, for anyone who can't go by color. */
  const HUES = ['#e8453c', '#3d84e0', '#ffc62e', '#3fae5a', '#9a5bd0', '#ff8a2a', '#25b8c4', '#ff8fbd', '#8a5a35', '#b9e04c', '#47527a', '#f6ecd6'];
  const MARKS = ['M-.4 0a.4.4 0 1 0 .8 0a.4.4 0 1 0-.8 0z', 'M0-.42L.44.36H-.44z', 'M-.35-.35H.35V.35H-.35z', 'M0-.48L.4 0 0 .48-.4 0z', 'M0-.48L.14-.16.47-.14.21.08.3.42 0 .23-.3.42-.21.08-.47-.14-.14-.16z', 'M-.14-.42H.14V-.14H.42V.14H.14V.42H-.14V.14H-.42V-.14H-.14z',
    'M0 .42L-.4 0A.22.22 0 0 1 0-.24 .22.22 0 0 1 .4 0z', 'M.2-.42A.44.44 0 1 0 .2.42 .36.36 0 0 1 .2-.42z', 'M0-.48Q.36-.02.34.16A.34.32 0 0 1-.34.16Q-.36-.02 0-.48z', 'M-.4-.36H.4V-.12H-.4zM-.4.12H.4V.36H-.4z', 'M-.4-.2L-.2-.4 0-.2.2-.4.4-.2.2 0 .4.2.2.4 0 .2-.2.4-.4.2-.2 0z', 'M-.22-.4H.22L.46 0 .22.4H-.22L-.46 0z'];
  const mark = (c, x, y, z) => `<path transform="translate(${x} ${y}) scale(${z})" d="${MARKS[c]}" fill="${c === 8 || c === 10 || c === 1 || c === 4 ? 'rgba(255,255,255,.62)' : 'rgba(20,10,30,.38)'}"/>`;
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  /** Animate one element, unless the player asked for less motion. */
  const move = (el, frames, ms, more) => el && el.animate && !still() ? el.animate(frames, Object.assign({ duration: ms, easing: 'ease-in-out' }, more)) : null;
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
  function flow(g, w, h, t) {
    let busy = false;
    for (let y = h - 2; y > 0; y--) for (let q = 1; q < w - 1; q++) {
      const x = t + y & 1 ? q : w - 1 - q, i = y * w + x, k = g[i], b = i + w; if (k < 2 || k > 4) continue;
      if (!g[b]) { g[b] = k; g[i] = 0; busy = true; continue; } if (k === 4 && g[b] === 2) { g[b] = 4; g[i] = 2; busy = true; continue; } // gold sinks
      const d = (t >> 1) + x & 1 ? 1 : -1, e = !g[i + d] && !g[b + d] ? d : !g[i - d] && !g[b - d] ? -d : 0; if (e) { g[b + e] = k; g[i] = 0; busy = true; continue; }
      if (k === 4) continue; let best = 0, far = w; // liquids look both ways for somewhere to drop
      for (const e of [d, -d]) for (let n = 1; n < far && !g[i + e * n]; n++) if (!g[b + e * n]) { far = n; best = e; break; }
      if (best) { g[i + best * Math.min(far, 2)] = k; g[i] = 0; busy = true; }
    }
    for (let i = w; i < w * (h - 1); i++) if (g[i] === 3) for (const j of [i + w, i - 1, i + 1, i - w]) { // lava boils away in water, melts ice and ruins gold
      if (g[j] === 2 || g[j] === 5) { g[j] = 0; g[i] = 0; busy = true; break; } if (g[j] === 4) { g[j] = 0; busy = true; }
    }
    return busy;
  }
  /** A canvas that fills the board. paint(c, scale) draws in board units, and runs again whenever the size changes. */
  function sketch(G, w, h, paint) {
    G.el.innerHTML = '<canvas style="width:100%;height:100%;display:block;border-radius:12px"></canvas>'; const cv = G.el.firstChild, c = cv.getContext('2d');
    const go = () => { const d = Math.min(3, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * d), H = Math.round(cv.clientWidth * h / w * d); if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c.setTransform(W / w, 0, 0, W / w, 0, 0); c.lineCap = c.lineJoin = 'round'; paint(c, W / w); };
    new ResizeObserver(go).observe(cv); return go;
  }
  /* Pictures as lists of [color, path], for both canvas and SVG. */
  const PATHS = new Map(), path = d => { let q = PATHS.get(d); if (!q) PATHS.set(d, q = new Path2D(d)); return q; };
  /* Drawing shapes afresh sixty times a second is slow, so each picture is drawn once at about the right size and then copied. */
  let shelf = new Map(), stored = 0; const boxes = new Map();
  /** Draw a picture with its middle at x y and size z. box is [left, top, width, height] in its own units, and draw(c) makes it the first time. */
  function sprite(c, key, box, x, y, z, draw, flip, turn) {
    const px = c.getTransform().a * z, b = Math.ceil(Math.log2(Math.max(4, px)) * 2) / 2, id = key + '@' + b; let q = shelf.get(id);
    if (!q) {
      const e = 2 ** b, w = Math.ceil(box[2] * e) + 2, h = Math.ceil(box[3] * e) + 2; if (stored > 12e6) { shelf = new Map(); stored = 0; } stored += w * h; q = document.createElement('canvas'); q.width = w; q.height = h;
      const k = q.getContext('2d'); k.lineCap = k.lineJoin = 'round'; k.setTransform(e, 0, 0, e, 1 - box[0] * e, 1 - box[1] * e); draw(k); q.e = e; shelf.set(id, q);
    }
    const e = q.e, X = box[0] - 1 / e, Y = box[1] - 1 / e; if (!flip && !turn) { c.drawImage(q, x + X * z, y + Y * z, q.width / e * z, q.height / e * z); return; }
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(flip ? -z : z, z); c.drawImage(q, X, Y, q.width / e, q.height / e); c.restore();
  }
  /** How much room a picture made of paths takes up. */
  function bounds(art) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden'); s.innerHTML = `<g>${svg(art)}</g>`; document.body.append(s); const b = s.firstChild.getBBox(); s.remove(); return [b.x, b.y, b.width, b.height];
  }
  function stamp(c, art, x, y, z, flip, turn) {
    let q = boxes.get(art); if (!q) boxes.set(art, q = { key: 'art' + boxes.size, box: bounds(art) }); const draw = k => { for (const [col, d] of art) { k.fillStyle = col; k.fill(path(d)); } };
    if (c.getTransform().a * z < 220) return sprite(c, q.key, q.box, x, y, z, draw, flip, turn); c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(flip ? -z : z, z); draw(c); c.restore(); // very big ones are rare, so just draw them
  }
  /** A round blob of one color. */
  const dot = (c, col, x, y, r) => sprite(c, 'dot' + col, [-1, -1, 2, 2], x, y, r, k => { k.fillStyle = col; k.beginPath(); k.arc(0, 0, 1, 0, 7); k.fill(); });
  /** A picture as big as the board that only changes now and then. fill(c) draws it when it's new, or when its size or stamp changes. */
  function layer(w, h, fill) { const q = document.createElement('canvas'), k = q.getContext('2d'); let was = ''; return (c, tag = '', more) => { const id = c.canvas.width + '|' + c.canvas.height + '|' + tag; if (id !== was) { was = id; q.width = c.canvas.width; q.height = c.canvas.height; const e = q.width / w; k.setTransform(e, 0, 0, e, 0, 0); k.lineCap = k.lineJoin = 'round'; fill(k); } if (more) more(k); c.drawImage(q, 0, 0, w, h); }; }
  const svg = art => art.map(e => `<path d="${e[1]}" fill="${e[0]}"/>`).join('');
  const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
  /** Bold text with an outline, so it reads on anything. Built from ready-made letters, since the numbers change all the time. */
  const FACE = '800 1px Roboto,system-ui,sans-serif', wide = new Map(), ruler = () => ruler.c || (ruler.c = document.createElement('canvas').getContext('2d'));
  const breadth = ch => { let v = wide.get(ch); if (v === undefined) { const c = ruler(); c.font = FACE.replace('1px', '100px'); wide.set(ch, v = c.measureText(ch).width / 100); } return v; };
  const caption = (c, t, x, y, size, col = '#fff', edge = '#1b1430', side = 'center') => {
    const L = [...String(t)], W = L.reduce((n, ch) => n + breadth(ch), 0) * size, x0 = side === 'center' ? x - W / 2 : x, base = y + size * .36;
    for (const line of edge ? [edge, null] : [null]) { let at = x0; for (const ch of L) { const v = breadth(ch); if (ch !== ' ') sprite(c, ch + (line || col) + (line ? 'o' : ''), [-.15, -1.05, v + .3, 1.45], at, base, size, k => { k.scale(.01, .01); k.font = FACE.replace('1px', '100px'); if (line) { k.strokeStyle = line; k.lineWidth = 22; k.strokeText(ch, 0, 0); } else { k.fillStyle = col; k.fillText(ch, 0, 0); } }); at += v * size; } }
  };
  /** A road running away from you: turns a spot on it (x across, z ahead) into [x, y, size] on the board. */
  const road = (w, top, base, near, deep) => (x, z) => { const k = 1 / (1 + Math.max(-4, z) * deep); return [w / 2 + x * near * k, top + (base - top) * k, k * near]; };
  /** A crowd standing in a loose spiral, back row first: [across, ahead]. */
  const crowd = n => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, q = Math.sqrt(i) * .42; return [Math.cos(a) * q, Math.sin(a) * q]; }).sort((a, b) => b[1] - a[1]);
  return { sprite, dot, layer, road, crowd, flow, sketch, stamp, svg, oval, caption, path, brag, HUES, MARKS, mark, still, move, guide, many, live, veil, shake, shops, reward, starsOf, games, add: g => games.push(g), get: id => games.find(g => g.id === id), rng, int, pick, shuffle, range, bits, generate };
})();
if (typeof module !== 'undefined') module.exports = ZOG;
