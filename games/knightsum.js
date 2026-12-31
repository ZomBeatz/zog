/* Knightsum: the number tower from the ads. Climb rooms in the right order, because your number has to beat theirs. */
{
const { int, pick, range, move, guide, brag, shake } = ZOG;
/* t = towers, f = floors in each, odds = chance of [present, potion, trap, curse], ask = how much of the best possible score the dragon demands. */
const LV = {
  easy:   { t: 3, f: [2, 3], odds: [.16, .1, 0, 0], ask: .5, lucky: [.12, .7] },
  medium: { t: 3, f: [3, 4], odds: [.12, .12, .12, 0], ask: .74, lucky: [.03, .25] },
  hard:   { t: 4, f: [3, 5], odds: [.1, .12, .14, .06], ask: .88, lucky: [.002, .06] },
  expert: { t: 5, f: [4, 5], odds: [.1, .12, .14, .08], ask: .95, lucky: [0, .012] }
};
/* A room is [kind, number]: m = monster, + = present, x = potion, - = trap, / = curse. */
const after = (P, [k, v]) => k === 'm' ? P > v ? P + v : 0 : k === '+' ? P + v : k === 'x' ? P * v : k === '-' ? P > v ? P - v : 0 : Math.max(1, Math.floor(P / v));
/** The least you'd need before this room to have `need` after it. */
const before = (need, [k, v]) => k === 'm' ? Math.max(v + 1, need - v) : k === '+' ? Math.max(1, need - v) : k === 'x' ? Math.ceil(need / v) : k === '-' ? Math.max(v + 1, need + v) : need <= 1 ? 1 : need * v;
const base = T => { let m = 1; return T.map(t => { const b = m; m *= t.length + 1; return b; }).concat(m); };
const memo = new WeakMap();
/** For every way the towers can stand, the least power that can still beat the dragon. More power never hurts, so this is exact. */
function needs(p) {
  if (memo.has(p)) return memo.get(p);
  const B = base(p.t), n = B[p.t.length], N = Array(n); N[n - 1] = p.boss + 1;
  for (let c = n - 2; c >= 0; c--) { let best = Infinity; p.t.forEach((t, i) => { const h = Math.floor(c / B[i]) % (t.length + 1); if (h < t.length) best = Math.min(best, before(N[c + B[i]], t[h])); }); N[c] = best; }
  const o = { N, B }; memo.set(p, o); return o;
}
/** The most power you could reach the dragon with. */
function most(T, k) {
  const B = base(T), n = B[T.length], M = Array(n).fill(0); M[0] = k;
  for (let c = 0; c < n; c++) if (M[c]) T.forEach((t, i) => { const h = Math.floor(c / B[i]) % (t.length + 1); if (h < t.length) M[c + B[i]] = Math.max(M[c + B[i]], after(M[c], t[h])); });
  return M[n - 1];
}
const clear = (p, s) => s.h.every((h, i) => h === p.t[i].length);
const start = p => ({ h: p.t.map(() => 0), k: p.k, at: -1, won: 0 });
/** Go into the next room of tower i, or on to the dragon with -1. Says whether you could. */
function enter(p, s, i) {
  if (i < 0) { if (!clear(p, s) || s.k <= p.boss) return false; s.k += p.boss; s.won = 1; s.at = -1; return true; }
  const v = s.h[i] < p.t[i].length && after(s.k, p.t[i][s.h[i]]); if (!v) return false; s.k = v; s.h[i]++; s.at = i; return true;
}
/** Go in, and remember it as a sum. */
const go = (p, s, i) => { const k = s.k, q = i < 0 ? ['m', p.boss] : p.t[i][s.h[i]]; if (enter(p, s, i)) s.sum = `${k} ${q[0] === 'm' || q[0] === '+' ? '+' : q[0] === 'x' ? '×' : q[0] === '-' ? '−' : '÷'} ${q[1]} = ${q[0] === '/' && k % q[1] ? 'about ' : ''}${s.k}`; };
/** What it takes for two and three stars: how close you get to the most anyone could bring to the dragon. */
const goals = p => { const M = most(p.t, p.k), room = M - p.boss; return [M, M - Math.floor(room * .55), M - Math.floor(room * .15)]; };
const ok = (p, s) => { const { N, B } = needs(p); return s.k >= N[s.h.reduce((c, h, i) => c + h * B[i], 0)]; };
const choices = (p, s) => p.t.map((_, i) => i).filter(i => s.h[i] < p.t[i].length && after(s.k, p.t[i][s.h[i]]));
const solve = (p, s) => {
  if (!ok(p, s)) return null; const q = JSON.parse(JSON.stringify(s)), way = [];
  while (!q.won) { const i = clear(p, q) ? -1 : choices(p, q).filter(i => { const z = { h: q.h.slice(), k: q.k }; enter(p, z, i); return ok(p, z); }).sort((a, b) => a - b)[0]; way.push(i); enter(p, q, i); }
  return way;
};
const help = guide(solve, enter, start);
function make(r, level) {
  const L = LV[level], T = range(L.t).map(() => []), size = T.map(() => L.f[0] + int(r, L.f[1] - L.f[0] + 1)), k = 4 + int(r, 9), left = size.slice(); let P = k, potions = 0;
  while (left.some(Boolean)) { // walk through in some order, putting something beatable in each room
    const i = pick(r, range(L.t).filter(i => left[i])); let q = r(), room = null; const O = L.odds; left[i]--;
    if ((q -= O[0]) < 0) room = ['+', 2 + int(r, Math.max(3, Math.floor(P * .5)))]; else if ((q -= O[1]) < 0 && potions < 3) { potions++; room = ['x', r() < .8 ? 2 : 3]; }
    else if ((q -= O[2]) < 0 && P > 8) room = ['-', 1 + int(r, Math.floor(P * .5))]; else if ((q -= O[3]) < 0 && P > 12) room = ['/', 2];
    if (!room) room = ['m', Math.max(1, Math.min(P - 1, Math.floor(P * (.15 + .8 * r()))))]; T[i].push(room); P = after(P, room);
  }
  if (!potions) return null; const M = most(T, k), boss = level === 'easy' ? Math.floor(M * L.ask) : Math.min(M - 1, Math.round(M * (L.ask + (1 - L.ask) * .5 * r()))); if (boss < 10 || M > 9999) return null;
  const p = { t: T, k, boss }; let luck = 0; // how often does someone win by wandering?
  for (let n = 0; n < 500; n++) { const s = start(p); for (;;) { const c = choices(p, s); if (!c.length) break; enter(p, s, pick(r, c)); } if (clear(p, s) && s.k > boss) luck++; }
  luck /= 500; return luck >= L.lucky[0] && luck <= L.lucky[1] && ok(p, start(p)) ? p : null;
}

/* ---------- Looks: everyone stands on 0 0, about one unit tall ---------- */
const eyes = (x, y, d = .13) => `<circle cx="${x - d}" cy="${y}" r=".075" fill="#fff"/><circle cx="${x + d}" cy="${y}" r=".075" fill="#fff"/><circle cx="${x - d + .02}" cy="${y}" r=".035" fill="#1d2440"/><circle cx="${x + d + .02}" cy="${y}" r=".035" fill="#1d2440"/>`;
const KNIGHT = `<path d="M-.3 0V-.38Q-.3-.55 0-.55T.3-.38V0z" fill="#3a6fd8"/><path d="M-.06-.5H.06V-.1H-.06z" fill="#ffd23f"/><path d="M-.27-.5V-.78A.27.27 0 0 1 .27-.78V-.5z" fill="#c9d3e6"/><path d="M-.2-.74H.27V-.6H-.2z" fill="#25304f"/>${eyes(.05, -.67, .09).replace(/\.075/g, '.05').replace(/\.035/g, '.025')}<path d="M-.02-1.04Q-.4-1.2-.42-.8-.2-.95-.02-1.03z" fill="#e8453c"/><path d="M.41-.34V-.9L.47-1.02.53-.9V-.34z" fill="#eef3fb" stroke="#7384a8" stroke-width=".025" stroke-linejoin="round"/><path d="M.44-.3H.5V-.08H.44z" fill="#7a4b26"/><path d="M.31-.37H.63V-.28H.31z" fill="#ffd23f"/><path d="M.24-.36L.43-.19" stroke="#2f5cbb" stroke-width=".15" stroke-linecap="round"/><circle cx=".465" cy="-.18" r=".08" fill="#c9d3e6"/>`;
const FOES = [ // a slime, a mushroom, a goblin and a stone giant, weakest first
  `<path d="M-.4 0Q-.46-.52 0-.55.46-.52.4 0z" fill="#5fc46a"/>${eyes(0, -.3)}<path d="M-.1-.14Q0-.07.1-.14" stroke="#1d4a2a" stroke-width=".04" fill="none"/>`,
  `<path d="M-.2 0V-.4H.2V0z" fill="#ffe9cf"/><path d="M-.45-.36Q-.45-.86 0-.86T.45-.36z" fill="#e8453c"/><circle cx="-.2" cy="-.58" r=".08" fill="#fff"/><circle cx=".17" cy="-.66" r=".09" fill="#fff"/>${eyes(0, -.24, .09)}`,
  `<path d="M-.26 0V-.36H.26V0z" fill="#8a5733"/><path d="M-.3-.56L-.58-.7-.28-.4zM.3-.56L.58-.7.28-.4z" fill="#8fbf3f"/><path d="M-.32-.3V-.62A.32.3 0 0 1 .32-.62V-.3z" fill="#a4d44e"/>${eyes(0, -.58)}<path d="M-.14-.4H.14L.09-.33.04-.4-.02-.33-.08-.4z" fill="#fff"/>`,
  `<path d="M-.42 0V-.7Q-.42-.95-.1-.95H.2Q.42-.95.42-.7V0z" fill="#8a93a8"/><path d="M-.42-.35L-.55-.1-.42 0zM.42-.35L.55-.1.42 0zM-.42-.5L-.15-.4-.1-.1" fill="#6c758c"/>${eyes(0, -.65)}<path d="M-.16-.38H.16V-.32H-.16z" fill="#3b4258"/>`];
const THING = { '+': `<path d="M-.3-.45H.3V0H-.3z" fill="#e85a9b"/><path d="M-.05-.45H.05V0H-.05zM-.36-.56H.36V-.42H-.36z" fill="#ffe27a"/><path d="M0-.56Q-.3-.8-.22-.56zM0-.56Q.3-.8.22-.56z" fill="#ffe27a"/>`,
  x: `<path d="M-.1-.8H.1V-.5L.32-.12Q.36 0 .24 0H-.24Q-.36 0-.32-.12L-.1-.5z" fill="#e4f3ff"/><path d="M-.18-.34H.18L.3-.12Q.33-.03.24-.03H-.24Q-.33-.03-.3-.12z" fill="#9a5bd0"/><path d="M-.14-.9H.14V-.78H-.14z" fill="#8a5733"/>`,
  '-': `<path d="M-.45 0L-.35-.4-.22 0-.1-.5.03 0 .15-.44.27 0 .38-.36.46 0z" fill="#7c869c"/>`, '/': `<circle cy="-.38" r=".34" fill="#4b3a78"/><path d="M-.12-.5L.12-.26M.12-.5L-.12-.26" stroke="#ff8fbd" stroke-width=".09" stroke-linecap="round"/><path d="M-.3-.05H.3V0H-.3z" fill="#2c2150"/>` };
const DRAGON = `<path d="M-1.1 0Q-1.5-.9-.7-1.1-.2-1.2 0-.7L.5-.75Q1.3-.8 1.6-.1L1.95-.3 1.8.05Q1.4.1 1.1 0z" fill="#d9433b"/><path d="M-.1-.9Q.3-1.8 1-1.7.7-1.4.95-1.1.6-1.1.6-.7z" fill="#a82b2b"/><path d="M-1.2-.75Q-1.5-1.5-.9-1.6L-.95-1.9-.65-1.65-.4-1.85-.42-1.5Q-.2-1.2-.5-.95z" fill="#d9433b"/><path d="M-1.35-1Q-1.75-1.05-1.7-.8-1.4-.7-1.1-.8z" fill="#f0695c"/><circle cx="-.85" cy="-1.32" r=".13" fill="#ffe27a"/><path d="M-.88-1.42V-1.22" stroke="#1d2440" stroke-width=".06"/><path d="M-.6-.25Q0-.5.7-.2" stroke="#ffc98a" stroke-width=".22" fill="none" stroke-linecap="round"/>`;
const tag = ([k, v]) => k === 'm' ? v : k === 'x' ? '×' + v : k === '/' ? '÷' + v : (k === '+' ? '+' : '−') + v;
const badge = (x, y, t, back, ink, z = .5) => { const w = String(t).length * z * .62 + z * .6; return `<g><rect x="${(x - w / 2).toFixed(2)}" y="${(y - z * .72).toFixed(2)}" width="${w.toFixed(2)}" height="${(z * 1.24).toFixed(2)}" rx="${z * .45}" fill="${back}"/><text x="${x}" y="${(y + z * .26).toFixed(2)}" text-anchor="middle" font-size="${z}" font-weight="800" fill="${ink}">${t}</text></g>`; };
const face = (room, P) => room[0] === 'm' ? FOES[room[1] < P * .5 ? 0 : room[1] < P * 1.5 ? 1 : room[1] < P * 5 ? 2 : 3] : THING[room[0]];

ZOG.add({
  id: 'knightsum', name: 'Knightsum', kind: 'Number towers',
  goal: 'The number tower from the ads, and you really get to play it. Beat smaller numbers to grow yours, in the right order, until you can take on the dragon.',
  theme: { bg: '#bfe3ff', rise: '#99cdf6', line: '#5a9fd6', text: '#17294d', dim: '#38507c', hot: '#2b4fc4', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#9ad3ff"/><path d="M0 74H120V90H0z" fill="#6bb55a"/><path d="M62 14H112V78H62z" fill="#e3cfae"/><path d="M58 14V4H68V9H76V4H86V9H92V4H102V9H106V4H116V14z" fill="#c7ad84"/><path d="M68 22H106V44H68zM68 51H106V74H68z" fill="#7d6547"/><g transform="translate(80 74) scale(19)">${FOES[0]}</g><g transform="translate(80 44) scale(19)">${FOES[2]}</g><g transform="translate(28 76) scale(33)">${KNIGHT}</g><g transform="scale(24)">${badge(1.17, 1.4, 12, '#2b4fc4', '#fff', .55)}${badge(4.1, 2.62, 9, '#e8453c', '#fff', .42)}${badge(4.08, 1.38, 30, '#e8453c', '#fff', .42)}</g>`,
  keys: 'Number keys pick a tower. 0 or Enter goes for the dragon.',
  rules: ['Your number has to be <b>bigger</b> than a monster\'s to beat it. The same number isn\'t enough. When you win, their number is added to yours.', 'Tap a tower to go into its next room. Rooms open from the bottom up.', 'A monster\'s picture shows how strong it is next to you. A slime is less than half your number, and a mushroom is about your size. A goblin is stronger than you, and a stone giant is far too strong for now. They change as you grow.', '<b>+</b> presents add to your number and <b>×</b> potions multiply it. Potions are worth more when your number is big.', '<b>−</b> spikes take some away, and <b>÷</b> curses divide it. Curses hurt less when your number is small.', 'You have to clear every room before you can face the dragon, and your number has to beat its number too.', 'There\'s always a way. If you run out of rooms you can beat, undo and try another order.', 'You get stars for how big you are when you reach the dragon. The best order brings the biggest number.'],
  options: [{ key: 'sums', label: 'Show the sum for each room', def: false, school: true }],
  rate(p, s) { const [M, two, three] = goals(p), had = s.k - p.boss; return [had >= three ? 3 : had >= two ? 2 : 1, `The best order gets you there with ${M}. Reach ${three} for all three stars.`]; },
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: { easy: '3 small towers', medium: '3 towers and spikes', hard: '4 towers and curses', expert: '5 towers, hardly any slack' }[k] }])),
  make, start, won: (p, s) => !!s.won, extra: (p, s) => { const had = s.k - p.boss; return `You met the dragon with ${had}${had >= most(p.t, p.k) ? ', the most there is' : ''}.${had >= goals(p)[2] ? ' ' + brag(p) : ''}`; },
  status(p, s, G) {
    const sum = G && G.opt('sums') && s.sum ? s.sum + '. ' : '';
    if (clear(p, s)) return s.k > p.boss ? `${sum}Every room is clear. Tap the dragon!` : `The dragon has ${p.boss} and you only have ${s.k}. Undo and try another order.`;
    const c = choices(p, s); return !c.length ? 'Every room left is too strong. This is where the ad ends, but you can undo.' : s.at < 0 ? `You're ${s.k}, so you can beat anything up to ${s.k - 1}. Tap a tower to go in, and end up with more than ${p.boss}.` : sum ? `${sum}The dragon is ${p.boss}.` : `You're ${s.k}. The dragon is ${p.boss}.`;
  },
  hint(p, s, G) {
    const i = help.next(p, s); if (i === null) return help.back(p, s, G); if (i < 0) return { i, text: `${s.k} beats ${p.boss}. Go for the dragon!`, label: 'Charge', act: s => { go(p, s, i); } };
    const q = p.t[i][s.h[i]], late = q[0] !== 'x' && p.t.some((t, j) => j !== i && s.h[j] < t.length && t[s.h[j]][0] === 'x');
    return { i, label: 'Go in', act: s => { go(p, s, i); }, text: q[0] === 'm' ? `You can beat the ${q[1]} here.${late ? ' Save the potion until your number is bigger.' : ''}` : q[0] === 'x' ? 'Drink this potion now.' : q[0] === '+' ? 'Open this present next.' : q[0] === '-' ? 'Get these spikes out of the way now.' : 'Take this curse now, before your number gets any bigger.' };
  },
  view(G) {
    const { p, el } = G, n = p.t.length, tall = Math.max(...p.t.map(t => t.length)), FH = 1.72, W = 10, cw = W / n, w = Math.min(2.5, cw - .3), top = 3, floor = top + tall * FH + .55, H = floor + 1.75;
    const X = i => (i + .5) * cw, Y = (i, f) => floor - f * FH, home = `translate(1px,${H - .25}px)`; let old = null;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H.toFixed(2)}"><rect width="${W}" height="${H}" rx=".4" fill="#9ad3ff"/><g fill="#fff" opacity=".7"><circle cx="1.2" cy="1.1" r=".45"/><circle cx="1.75" cy=".95" r=".55"/><circle cx="2.35" cy="1.15" r=".4"/><circle cx="8.3" cy=".75" r=".35"/><circle cx="8.75" cy=".7" r=".42"/></g><path d="M0 ${floor}H${W}V${H - .4}Q${W} ${H} ${W - .4} ${H}H.4Q0 ${H} 0 ${H - .4}z" fill="#6bb55a"/><g class="t"></g><g class="d"></g><g class="k"></g></svg>`;
    const $ = c => el.querySelector(c), towers = $('.t'), lair = $('.d'), hero = $('.k');
    const spot = s => s.won ? `translate(${W / 2 - 2.1}px,${top - .55}px)` : s.at < 0 ? home : `translate(${X(s.at) - w * .23}px,${Y(s.at, s.h[s.at] - 1) - .1}px)`;
    return {
      w: W, h: H,
      draw() {
        const s = G.s, H = G.hint, done = clear(p, s);
        towers.innerHTML = p.t.map((t, i) => { const x = X(i) - w / 2, y = Y(i, t.length); return `<path d="M${x - .1} ${y}V${y - .42}H${x + .35}V${y - .2}H${x + w / 2 - .25}V${y - .42}H${x + w / 2 + .25}V${y - .2}H${x + w - .35}V${y - .42}H${x + w + .1}V${y}z" fill="#c7ad84"/><rect x="${x}" y="${y}" width="${w}" height="${floor - y}" fill="#e3cfae"/>`
          + t.map((q, f) => { const gone = f < s.h[i], next = f === s.h[i], yy = Y(i, f), can = next && after(s.k, q), hint = H && H.i === i && next; return `<rect x="${x + .13}" y="${yy - FH + .18}" width="${w - .26}" height="${FH - .28}" rx=".12" fill="${gone ? '#cfe3bd' : next ? '#7d6547' : '#a08a6b'}" ${hint ? 'stroke="#ffd23f" stroke-width=".17"' : can ? 'stroke="#fff" stroke-width=".07"' : ''}/>${gone ? '' : `<g opacity="${next ? 1 : .75}"><g transform="translate(${X(i) + (n > 4 ? .12 : .2)} ${yy - .1}) scale(${n > 4 ? .92 : 1})">${face(q, s.k)}</g>${badge(X(i) + (n > 4 ? .02 : .1), yy - FH + .47, tag(q), q[0] === 'm' ? '#c62f2f' : q[0] === '+' || q[0] === 'x' ? '#1f7a3d' : '#4b3a78', '#fff', n > 4 ? .43 : .48)}</g>`}`; }).join(''); }).join('');
        const lit = done || s.won; lair.innerHTML = `<g opacity="${lit ? 1 : .8}">${H && H.i < 0 ? `<ellipse cx="${W / 2}" cy="1.7" rx="2.6" ry="1.2" fill="#ffd23f"/>` : ''}<g transform="translate(${W / 2} ${top - .55})" fill="#fff"><rect x="-2.7" y="-.2" width="5.4" height=".5" rx=".25"/><circle cx="-1.75" cy="-.12" r=".36"/><circle cx="-1" cy="-.2" r=".42"/><circle cx="1.1" cy="-.18" r=".4"/><circle cx="1.85" cy="-.1" r=".34"/><rect x="-1.9" y="0" width="3.6" height=".46" rx=".23"/></g><g class="beast" transform="translate(${W / 2 + .3} ${top - .62}) scale(.98)">${s.won ? '' : DRAGON}</g>${s.won ? '' : badge(W / 2 + 1.75, .85, p.boss, lit ? '#c62f2f' : '#7a4a5e', '#fff', .7)}</g>`;
        hero.innerHTML = `<g>${KNIGHT}</g>${badge(0, s.at < 0 && !s.won ? -1.3 : -1.24, s.k, '#2b4fc4', '#fff', s.at < 0 && !s.won ? .55 : .46)}`; hero.style.transform = spot(s);
        if (old && old.k !== s.k) move(hero, [{ transform: spot(old) }, { transform: spot(s) }], 260);
        old = JSON.parse(JSON.stringify(s));
      },
      tap(x, y) {
        const s = G.s, i = y < top - .15 ? -1 : Math.floor(x / cw); if (i >= n || i >= 0 && s.h[i] >= p.t[i].length) return;
        const q = JSON.parse(JSON.stringify(s)); if (enter(p, q, i)) G.commit(s => { go(p, s, i); }); else shake(i < 0 ? lair : hero.firstChild);
      },
      key(k) { const i = k === '0' || k === 'Enter' ? -1 : +k - 1; if (!(i >= -1 && i < n) || k === ' ') return false; this.tap(i < 0 ? 5 : X(i), i < 0 ? 1 : floor - 1); return true; }
    };
  }
});
ZOG.get('knightsum').parts = { goals, go, enter, choices, clear, most, needs, after, start };
}
