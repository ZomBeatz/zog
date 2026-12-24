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
  return { many, live, veil, shake, shops, reward, starsOf, games, add: g => games.push(g), get: id => games.find(g => g.id === id), rng, int, pick, shuffle, range, bits, generate };
})();
if (typeof module !== 'undefined') module.exports = ZOG;
