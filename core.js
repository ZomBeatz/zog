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
  return { games, add: g => games.push(g), get: id => games.find(g => g.id === id), rng, int, pick, shuffle, range, bits, generate };
})();
if (typeof module !== 'undefined') module.exports = ZOG;
