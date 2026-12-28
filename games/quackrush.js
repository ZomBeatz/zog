/* Quackrush: lead a crowd of ducklings through the number gates, past the geese and into the Big Goose. */
{
const { int, pick, brag, sketch, dot, layer, stamp, svg, oval, caption, road, crowd, live, many } = ZOG;
/* rows = things on the path, pace = how fast you walk, close = how often both gates look good, loss = how often both are bad, keep = how much of the best possible flock the Big Goose needs. */
const LV = { easy: { rows: 9, pace: 7.5, close: .25, loss: 0, sway: 0, keep: .4 }, medium: { rows: 13, pace: 8.5, close: .5, loss: .1, sway: .12, keep: .52 }, hard: { rows: 17, pace: 9.5, close: .7, loss: .16, sway: .3, keep: .66 }, expert: { rows: 22, pace: 10.5, close: .85, loss: .2, sway: .45, keep: .8 } };
const GAP = 11, FIRST = 5, neat = v => { v = Math.max(1, Math.round(v)); return v > 60 ? Math.round(v / 5) * 5 : v; };
const pass = (n, [op, v]) => op === '+' ? n + v : op === '*' ? n * v : op === '-' ? Math.max(0, n - v) : Math.floor(n / v);
const sign = ([op, v]) => ({ '+': '+', '-': '−', '*': '×', '/': '÷' })[op] + v;
/** The best way through: every gate with the better side, and how many ducklings that leaves. */
function route(p, s) {
  let n = FIRST; const mine = {}; (s.way || []).forEach(([i, k, was, now]) => { mine[i] = [k, was, now]; });
  return p.rows.map((row, i) => { if (!row.gates) return ''; const [a, b] = row.gates.map(g => pass(n, g)), k = a >= b ? 0 : 1, was = n; n = Math.max(a, b); const m = mine[i]; return `<tr><td>${row.gates.map((g, j) => j === k ? `<b>${sign(g)}</b>` : `<s>${sign(g)}</s>`).join(' or ')}</td><td>${was} ${sign(row.gates[k]).replace(/^./, '$& ')} = ${n}</td><td>${m ? m[0] === k ? '✓ ' + m[2] : `${sign(row.gates[m[0]])}, ${m[2]}` : ''}</td></tr>`; }).join('');
}
function make(r, level, breathe, num) {
  const V = LV[level], plain = level === 'easy' && (num < 1e6 || num >= 1020850), rows = []; let n = FIRST;
  for (let i = 0; i < V.rows; i++) {
    const at = 20 + i * GAP, sway = i > 1 && r() < V.sway ? (r() < .5 ? 1 : -1) : 0, big = n > 420;
    if (i > 1 && r() < .27) { // a gaggle of geese, with room to get by
      const k = neat(n * (.2 + r() * .3)), w = r(); rows.push({ at, sway, geese: w < .55 ? [[r() < .5 ? -2.5 : 2.5, 2.3, k]] : w < .78 ? [[0, 1.7, k]] : [[-3.4, 1.5, k], [3.4, 1.5, neat(k * .8)]] }); continue;
    }
    let a, b; const plus = f => ['+', neat(n * f)];
    if (plain) { // small numbers, and nothing to divide
      if (r() < .35 && n < 45) { a = ['*', 2]; b = plus(.5 + r() * .9); } else { a = plus(.15 + r() * .35); b = r() < .35 ? plus(.04 + r() * .1) : ['-', neat(n * (.2 + r() * .35))]; }
    } else if (i > 2 && (big || r() < V.loss)) { a = ['/', r() < .3 || big ? 3 : 2]; b = ['-', neat(n * (a[1] === 3 ? .5 + r() * .32 : .32 + r() * .34))]; }
    else if (r() < V.close) { a = ['*', r() < .22 ? 3 : 2]; b = plus(a[1] === 3 ? 1.5 + r() * .9 : .7 + r() * .6); }
    else { a = r() < .5 ? ['*', 2] : plus(.5 + r() * .7); b = r() < .4 ? ['/', 2] : ['-', neat(n * (.25 + r() * .4))]; }
    const g = r() < .5 ? [a, b] : [b, a], A = pass(n, a), B = pass(n, b); if (A === B) { i--; continue; } rows.push({ at, sway, gates: g }); n = Math.max(A, B);
  }
  return { rows, best: n, boss: Math.max(3, Math.floor(n * V.keep)), pace: V.pace, end: 20 + V.rows * GAP + 8 };
}
const start = p => ({ way: [], x: 0, to: 0, d: 0, n: FIRST, i: 0, t: 0, hp: p.boss, fight: 0, bite: 0, fx: [] });
/** Where a swaying row's middle is right now. */
const shift = (row, t) => row.sway * (Math.abs(t % 200 / 100 - 1) * 2 - 1) * 1.9;
function tick(p, s) {
  s.t++; if (s.fx.length) s.fx = s.fx.filter(f => ++f.a < 45);
  if (s.fight) { s.fight++; if (s.fight < 20) return; const k = Math.min(s.bite, s.n, s.hp); s.n -= k; s.hp -= k; return; }
  const next = p.rows[s.i], away = next ? next.at - s.d : 99; s.d += p.pace / 60 * (s.slow && next && next.gates && away < 12 && away > 0 ? .38 : 1); s.x += Math.max(-.24, Math.min(.24, s.to - s.x)); const row = p.rows[s.i];
  if (row && s.d >= row.at) {
    s.i++; const c = shift(row, s.t), was = s.n; let good = true;
    if (row.gates) { const g = row.gates[s.x < c ? 0 : 1]; s.n = pass(s.n, g); good = s.n > was; if (s.way) s.way.push([s.i - 1, s.x < c ? 0 : 1, was, s.n]); if (!s.n) s.by = `The ${sign(g)} gate sent home all ${was}.`; } else for (const [x, w, n] of row.geese) if (Math.abs(s.x - x - c) < w) { const had = s.n; s.n = Math.max(0, s.n - n); good = false; if (!s.n) s.by = `${n} geese chased off all ${had} of your ducklings.`; }
    if (s.n !== was) s.fx.push({ a: 0, t: (s.n > was ? '+' : '−') + Math.abs(s.n - was), good });
  }
  if (s.d >= p.end - 3.2) { s.fight = 1; s.had = s.n; s.bite = Math.max(1, Math.ceil(Math.min(s.n, s.hp) / 70)); }
}
const won = (p, s) => s.hp <= 0 && s.n > 0, lost = (p, s) => s.n <= 0 && (s.fight ? s.hp ? s.had ? `You brought ${many(s.had, 'duckling')}, and the Big Goose had ${p.boss}. Bring more!` : `The Big Goose still had ${s.hp} left. Bring more ducklings!` : 'So close! Nobody was left standing, and the Big Goose says a tie goes to the goose.' : s.by || 'The whole flock ran off!');

/* ---------- Looks ---------- */
const DUCK = [['#c9830f', oval(0, -.34, .44, .33) + oval(.04, -.72, .29, .27)], ['#e8741c', 'M-.24 0H-.06V-.1H-.24zM.06 0H.24V-.1H.06z'], ['#ffd23f', oval(0, -.34, .4, .29) + oval(.04, -.72, .25, .23)], ['#ff7a1c', 'M.24-.8Q.5-.76.52-.68.4-.6.22-.62z'], ['#e8a21c', 'M-.38-.46Q-.56-.32-.42-.14-.26-.16-.2-.44zM.38-.46Q.56-.32.42-.14.26-.16.2-.44zM-.13-.16Q0-.4.13-.16 0-.04-.13-.16z'], ['#1d2440', oval(.2, -.78, .035, .045)]];
const GOOSE = [['#e07a1c', 'M-.3 0H-.08V-.14H-.3zM.08 0H.3V-.14H.08z'], ['#ffffff', oval(0, -.5, .52, .42) + 'M-.16-.6V-1.35H.16V-.6z' + oval(0, -1.45, .27, .25)], ['#d5dcea', 'M-.52-.62Q-.72-.4-.5-.16-.34-.3-.36-.62zM.52-.62Q.72-.4.5-.16.34-.3.36-.62z'], ['#ff8a2a', 'M-.17-1.42H.17L0-1.14z'], ['#1d2440', oval(-.11, -1.5, .05, .06) + oval(.11, -1.5, .05, .06) + 'M-.24-1.66L-.03-1.56-.05-1.52-.25-1.61zM.24-1.66L.03-1.56.05-1.52.25-1.61z']];
const CROWN = [['#ffc62e', 'M-.27-1.64L-.32-2 -.14-1.84 0-2.08 .14-1.84 .32-2 .27-1.64z'], ['#e8453c', oval(0, -1.74, .05)]];
const fine = ([op]) => op === '+' || op === '*';

ZOG.add({
  id: 'quackrush', name: 'Quackrush', kind: 'Crowd runner', arcade: true, noTime: true, unit: 'walk',
  goal: 'Finally, someone who picks the right gate. Steer your ducklings through the best numbers, dodge the geese, and take on the Big Goose.',
  theme: { bg: '#bfe8a8', rise: '#a3d888', line: '#6fae52', text: '#1c3312', dim: '#3a5a2b', hot: '#d9480f', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#8fd3f2"/><path d="M0 26H120V90H0z" fill="#86c96a"/><path d="M48 26H72L112 90H8z" fill="#f2ddb0"/><path d="M36 22H59V46H36z" fill="#3d84e0" opacity=".9"/><path d="M61 22H84V46H61z" fill="#e8453c" opacity=".9"/><text x="47.5" y="39" font-size="15" font-weight="800" text-anchor="middle" fill="#fff">×2</text><text x="72.5" y="39" font-size="14" font-weight="800" text-anchor="middle" fill="#fff">−9</text>${[[45, 70], [60, 66], [75, 71], [52, 78], [68, 79], [38, 81], [82, 82], [60, 87]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(16)">${svg(DUCK)}</g>`).join('')}`,
  keys: 'Left and right steer.',
  rules: ['Drag left and right to steer. The ducklings walk on their own.', 'You always go through one of the two gates. <b>+</b> and <b>×</b> bring more ducklings, <b>−</b> and <b>÷</b> send some home.', 'Which gate is better can depend on how many you have. With 10 ducklings +15 beats ×2, but with 40 it doesn\'t.', 'Go around the geese. If you walk into them, you lose as many ducklings as the number they\'re carrying.', 'At the end you need more ducklings than the Big Goose\'s number.', '<b>Slow down before each gate</b> gives you more time to work out the numbers. In school mode it\'s on.'],
  options: [{ key: 'think', label: 'Slow down before each gate', def: false, school: true }],
  aside: (p, s, good) => good || s.i > 2 ? `The best way through brings ${many(p.best, 'duckling')} to the Big Goose.${s.had ? ` You brought ${s.had}.` : ''}` : '',
  after: (R, { p, s }) => (s.way || []).length ? { text: 'Show the best way', show: ['The best way through', `<table class="ways1"><tr><th>Gates</th><th>Best</th><th>You</th></tr>${route(p, s)}</table><p>You start with ${FIRST}, and walk around all the geese.</p>`] } : null,
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: { easy: 'A short walk', medium: 'Closer numbers', hard: 'Moving gates, faster', expert: 'Hardly any wrong turns' }[k] }])),
  make, start, won, lost, rate: (p, s) => { const k = (s.n + p.boss) / p.best, two = (p.boss / p.best + .9) / 2; return [k >= .9 ? 3 : k >= two ? 2 : 1, `Bring at least ${Math.ceil(p.best * .9)} ducklings to the Big Goose for all three stars.`]; },
  extra: (p, s) => `${many(s.n, 'duckling')} to spare! ${brag(p)}`, clock: (p, s) => `${Math.min(100, Math.floor(s.d / (p.end - 3.2) * 100))}%`,
  status: (p, s) => s.fight ? 'Charge!' : s.d ? `${many(s.n, 'duckling')}. The Big Goose needs more than ${p.boss}.` : `Drag to steer. Reach the Big Goose with more than ${p.boss} ducklings.`,
  view(G) {
    const { p } = G, W = 10, H = 15.5, at = road(W, 2.6, 12.9, .92, .075), FLOCK = Array.from({ length: 71 }, (_, i) => crowd(i)); let said = '', clock = 0, base = 0, way = 0;
    const quad = (c, a, b, z0, z1, col) => { const [x0, y0] = at(a, z0), [x1] = at(b, z0), [x2, y2] = at(b, z1), [x3] = at(a, z1); c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x2, y2); c.lineTo(x3, y2); c.fill(); };
    const back = layer(W, H, c => {
      c.fillStyle = '#8fd3f2'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.beginPath(); for (const [x, y, q] of [[1.6, 1.1, .4], [2.2, .95, .5], [2.8, 1.15, .38], [7.6, 1.5, .34], [8.1, 1.35, .42], [8.6, 1.55, .3]]) { c.moveTo(x + q, y); c.arc(x, y, q, 0, 7); } c.fill();
      c.fillStyle = '#86c96a'; c.fillRect(0, 2.6 + .5, W, H); c.fillStyle = '#6fb554'; c.fillRect(0, 3.1, W, .12); quad(c, -5, 5, -4, 200, '#f2ddb0');
    });
    const paint = sketch(G, W, H, c => {
      const s = G.s; back(c);
      for (let k = Math.ceil(s.d / 6) * 6 - 6; k < s.d + 60; k += 6) { const z = k - s.d; if (z < -3.5) continue; quad(c, -5, 5, z, z + .5, '#e6cb93'); for (const q of [-7 - k % 5 * .4, 7 + k % 7 * .3]) { const [x, y, e] = at(q, z); dot(c, '#5fa347', x, y - .4 * e, .9 * e); if (k % 4 === 0) { dot(c, '#ff8fbd', x - .3 * e, y - .7 * e, .16 * e); dot(c, '#ff8fbd', x + .35 * e, y - .4 * e, .16 * e); } } }
      const boss = p.end - s.d; if (boss < 60 && s.hp > 0) { const z = s.fight ? 3.2 : boss, [x, y, e] = at(0, z), jump = s.fight > 20 ? Math.abs(Math.sin(s.t * .35)) * .25 : 0; c.fillStyle = 'rgba(28,51,18,.25)'; c.beginPath(); c.ellipse(x, y, 2 * e, .4 * e, 0, 0, 7); c.fill(); stamp(c, GOOSE, x, y - jump, 3.3 * e); stamp(c, CROWN, x, y - jump, 3.3 * e); caption(c, s.hp, x, y - 7.6 * e - jump, Math.max(.35, 1.25 * e), '#ffd23f'); }
      for (let i = p.rows.length - 1; i >= s.i; i--) {
        const row = p.rows[i], z = row.at - s.d; if (z > 60) continue; const m = shift(row, s.t + (z > 0 ? 0 : 0));
        if (row.gates) row.gates.forEach((g, k) => { const a = k ? m + .12 : -5, b = k ? 5 : m - .12, [x0, y, e] = at(a, z), [x1] = at(b, z), hi = 2.7 * e; c.globalAlpha = .82; c.fillStyle = fine(g) ? '#2f7fe0' : '#d9433b'; c.fillRect(x0, y - hi, x1 - x0, hi); c.globalAlpha = 1; c.fillStyle = '#fff'; c.fillRect(x0, y - hi, x1 - x0, .2 * e); c.fillRect(x0, y - hi, .16 * e, hi); c.fillRect(x1 - .16 * e, y - hi, .16 * e, hi); caption(c, sign(g), (x0 + x1) / 2, y - hi / 2, 1.5 * e, '#fff', fine(g) ? '#1b4f94' : '#8a211b'); });
        else row.geese.forEach(([gx, w, n]) => { const many = Math.max(2, Math.round(w * 2)); for (const back of [1, 0]) for (let q = 0; q < many - back; q++) { const [x, y, e] = at(gx + m + (q + back / 2 + .5 - many / 2) * w * 2 / many, z + back * .9); stamp(c, GOOSE, x, y - Math.abs(Math.sin(s.t * .2 + q)) * .1 * e, .95 * e); } const [x, y, e] = at(gx + m, z); caption(c, '−' + n, x, y - 2.3 * e, 1.05 * e, '#fff', '#8a211b'); });
      }
      const near = Math.min(70, s.n), tight = s.n > 25 ? .85 : 1, run = s.d && !G.won ? 1 : 0; let top = 99;
      FLOCK[near].forEach(([dx, dz], i) => { const px = Math.max(-4.8, Math.min(4.8, s.x + dx * tight)), [x, y, e] = at(px, dz * .8 + (s.fight > 20 ? 1.2 * Math.abs(Math.sin(s.t * .22 + i)) : 0)), hop = run ? Math.abs(Math.sin(s.t * .28 + i * 1.7)) * .16 : 0; stamp(c, DUCK, x, y - hop, .92 * e); top = Math.min(top, y - 1.1 * e); });
      if (s.n > 0) { const [x] = at(s.x, 0); const X = Math.max(1.3, Math.min(8.7, x)), w = Math.max(1.5, ZOG.girth(s.n) * .9 + .7); c.fillStyle = 'rgba(28,51,18,.88)'; c.beginPath(); c.roundRect(X - w / 2, H - 1.32, w, 1.14, .57); c.fill(); caption(c, s.n, X, H - .75, .9, '#fff', null); } // below the flock, clear of the gates
      for (const f of s.fx) { const [x] = at(s.x, 0); c.globalAlpha = 1 - f.a / 45; caption(c, f.t, Math.max(1.4, Math.min(8.6, x + 1.5)), top - .3 - f.a * .045, 1.1, f.good ? '#d9ffb8' : '#ffd0ca', f.good ? '#1c5a12' : '#8a211b'); c.globalAlpha = 1; }
      if (!go.going && !G.won && s.n > 0 && s.hp > 0) { c.fillStyle = 'rgba(28,51,18,.85)'; c.fillRect(0, 5.6, W, 2); caption(c, s.d ? 'Paused. Drag to go on' : 'Drag to start', W / 2, 6.65, .85, '#fff', null); }
    });
    function step(dt) { clock += dt; const s = G.s; while (clock > 1 / 60) { clock -= 1 / 60; go.mark(); if (way) aim(s.x + way); s.slow = G.opt('think') ? 1 : 0; tick(p, s); if (won(p, s) || lost(p, s)) { paint(); return G.check(); } } const t = s.n + '|' + (s.fight > 0) + (s.d > 0) + Math.floor(s.d / 6); if (t !== said) { said = t; G.live(); } go.show(paint, clock); }
    const go = live(G, step, () => paint(), s => [[s, 'x', 'd'], ...s.fx.map(f => [f, 'a'])]), aim = x => { G.s.to = Math.max(-4.2, Math.min(4.2, x)); };
    return { w: W, h: H, step, draw: paint, drag(x, y, x0, y0, first) { go.begin(); if (first) base = G.s.to; aim(base + (x - x0) * 1.25); return true; }, drop() {}, tap(x) { go.begin(); }, steer(x) { if (x) go.begin(); way = x; if (!x) aim(G.s.x); }, key(k) { if (k !== ' ') return false; go.begin(); return true; } };
  }
});
ZOG.get('quackrush').parts = { make, route, tick, pass, shift, won, lost };
}
