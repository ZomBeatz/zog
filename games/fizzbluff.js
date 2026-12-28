/* Fizzbluff: somebody shook some of the soda cans. You and a vending machine take turns opening them, at each other or at yourselves. */
{
const { int, pick, shuffle, range, move, fitted, girth } = ZOG;
/* What's on the shelf, and what it costs in pop tabs. */
const KIT = {
  ear: { name: 'Stethoscope', tag: 'Listen', cost: 1, say: 'Listen to the next can to find out if it\'s shaken.' },
  brolly: { name: 'Umbrella', cost: 2, say: 'The next splash that comes your way runs right off it.' },
  shake: { name: 'Good shake', tag: 'Shake it', cost: 2, say: 'Give the next can a good shake. Then it\'s shaken for sure.' },
  towel: { name: 'Towel', cost: 2, say: 'Dry off and get one shirt back.' }
};
/* me and it = how often each can be soaked, cans = fewest and most in a crate, tabs = pop tabs each starts with, wit = how often Clunk thinks before it acts, tell = whether you see what's left in the crate, kit = what's on the shelf. */
const LV = {
  easy: { name: 'Easy', info: 'Clunk mostly guesses', me: 4, it: 3, cans: [4, 6], tabs: [2, 0], wit: .25, tell: true, kit: ['ear', 'towel'] },
  medium: { name: 'Medium', info: 'Umbrellas, and Clunk is catching on', me: 4, it: 4, cans: [5, 7], tabs: [2, 1], wit: .65, tell: true, kit: ['ear', 'brolly', 'towel'] },
  hard: { name: 'Hard', info: 'You count the cans yourself', me: 4, it: 4, cans: [6, 8], tabs: [2, 1], wit: .92, tell: false, kit: ['ear', 'brolly', 'shake', 'towel'] },
  expert: { name: 'Expert', info: 'Clunk counts too, and has a fuse more', me: 4, it: 5, cans: [6, 9], tabs: [2, 1], wit: 1, tell: false, kit: ['ear', 'brolly', 'shake', 'towel'] },
  duo: { name: 'Two players', info: 'On one phone, and one of you is Clunk', duo: true, me: 4, it: 4, cans: [5, 8], tabs: [1, 1], wit: 1, tell: true, kit: ['brolly', 'shake', 'towel'] }
};
/* With two players, one has the shirts and the other one plays as Clunk. There's no stethoscope then, because you'd both hear what it says. */
const duo = p => !!LV[p.L].duo, NAME = ['Player 1', 'Clunk'], DUO = { towel: 'Get one shirt or fuse back.' };
const WHY = { ear: 'You already know what this one is.', towel: 'There\'s nothing to get back yet.', brolly: 'There\'s one up already.', shake: 'It can\'t get any fizzier.' };
const KEYS = Object.keys(KIT), MOST = 6;
function make(r, level) {
  const L = LV[level], racks = [];
  for (let q = 0; q < 24; q++) { const n = L.cans[0] + int(r, L.cans[1] - L.cans[0] + 1), wet = Math.max(1, Math.floor(n / 2) - int(r, 2)); racks.push({ c: shuffle(r, range(n).map(i => i < wet ? 1 : 0)) }); }
  return { L: level, racks, z: int(r, 1e6) };
}
const fresh = s => { s.know = [0, 0]; s.fizz = 0; }, deal = (p, s) => { s.i = 0; s.turn = duo(p) ? s.q % 2 : 0; fresh(s); };
/* v = shirts and fuses left, t = pop tabs, u = umbrellas up, turn = 0 for you and 1 for Clunk, know = what each has heard about the next can (1 shaken, 2 calm), fizz = somebody shook it for sure. */
function start(p) { const L = LV[p.L], s = { q: 0, i: 0, v: [L.me, L.it], t: L.tabs.slice(), u: [0, 0], turn: 0, know: [0, 0], fizz: 0, n: 0, last: null, log: [], old: null, sum: [0, 0] }; deal(p, s); return s; }
const crate = (p, s) => p.racks[s.q % p.racks.length].c, next = (p, s) => s.fizz ? 1 : crate(p, s)[s.i];
/** How many shaken and calm cans are left, as they came out of the crate. */
const left = (p, s) => { const c = crate(p, s).slice(s.i), a = c.reduce((n, k) => n + k, 0); return [a, c.length - a]; };
const cap = (p, who) => who ? LV[p.L].it : LV[p.L].me;

/* ---------- Moves: 'self', 'foe', or something from the shelf ---------- */
function play(p, s, m) {
  const who = s.turn, foe = 1 - who;
  if (m === 'self' || m === 'foe') {
    /* log = what came out of this crate: [shaken, what was done with it, by whom, whether that was the better bet]. sum = your better bets, and all of them. */
    const wet = next(p, s), O = who || duo(p) ? null : odds(p, s), fair = !O || O[m] > Math.max(O.self, O.foe) - .015; (s.log = s.log || []).push([wet, m, who, fair ? 1 : 0]); if (O) { s.sum[1]++; if (fair) s.sum[0]++; }
    const to = m === 'self' ? who : foe, dry = wet && s.u[to] ? 1 : 0; if (dry) s.u[to] = 0; else if (wet) s.v[to]--; else s.t[to] = Math.min(MOST, s.t[to] + 1);
    s.last = { m, by: who, to, wet, dry, n: ++s.n }; s.turn = foe; s.i++; fresh(s); if (s.v[0] > 0 && s.v[1] > 0 && s.i >= crate(p, s).length) { s.old = s.log; s.log = []; s.q++; deal(p, s); s.new = s.n; } return;
  }
  if (s.t[who] < KIT[m].cost) return; s.t[who] -= KIT[m].cost; s.last = { m, by: who, wet: m === 'ear' ? next(p, s) : -1, n: ++s.n };
  if (m === 'ear') s.know[who] = next(p, s) ? 1 : 2; if (m === 'towel') s.v[who] = Math.min(cap(p, who), s.v[who] + 1); if (m === 'brolly') s.u[who] = 1; if (m === 'shake') s.fizz = 1;
}
const idle = (p, s, m) => m === 'ear' ? s.know[s.turn] || s.fizz : m === 'towel' ? s.v[s.turn] >= cap(p, s.turn) : m === 'brolly' ? s.u[s.turn] : m === 'shake' ? s.fizz || s.know[s.turn] === 1 : 0;
const allowed = (p, s, m) => m === 'self' || m === 'foe' || LV[p.L].kit.includes(m) && s.t[s.turn] >= KIT[m].cost && !idle(p, s, m);

/* ---------- Thinking ahead. Everything is seen from the side whose turn it is, and only uses what that side could know. ---------- */
/** a, b = shaken and calm cans left. x, y = lives. X, Y = tabs. k = what's known of the next can, f = somebody shook it, u, v = umbrellas. It looks as far as the end of the crate, and guesses from there. */
function mind(kit) {
  const books = [new Map(), new Map()], worth = (x, X, u) => x + .24 * X + .45 * u, over = (x, y, X, Y, u, v) => { const a = worth(x, X, u) ** 1.6, b = worth(y, Y, v) ** 1.6; return a / (a + b); }, on = KEYS.map(k => kit.includes(k)), [EAR, BROLLY, SHAKE, TOWEL] = KEYS.map(k => KIT[k].cost);
  function look(a, b, x, y, X, Y, k, f, u, v, mx, my, all) {
    if (x <= 0) return 0; if (y <= 0) return 1; if (!a && !b) return over(x, y, X, Y, u, v);
    const memo = books[mx < my ? 1 : 0], key = ((((((((a * 7 + b) * 6 + x) * 6 + y) * 7 + X) * 7 + Y) * 3 + k) * 2 + f) * 2 + u) * 2 + v; if (!all) { const got = memo.get(key); if (got !== undefined) return got; }
    const S = k ? 2 - k : a / (a + b), P = f ? 1 : S, add = n => Math.min(MOST, n + 1), pass = (wet, x, y, X, Y, u, v) => { const A = a - wet, B = b - 1 + wet; return x <= 0 ? 0 : y <= 0 ? 1 : A + B ? 1 - look(A, B, y, x, Y, X, 0, 0, v, u, my, mx) : over(x, y, X, Y, u, v); };
    /* The can was shaken in the crate with chance S. One that somebody shook soaks either way. */
    const at = me => { const soak = w => me ? pass(w, x - (u ? 0 : 1), y, X, Y, 0, v) : pass(w, x, y - (v ? 0 : 1), X, Y, u, 0), free = () => me ? pass(0, x, y, add(X), Y, u, v) : pass(0, x, y, X, add(Y), u, v); return (S ? S * soak(1) : 0) + (S < 1 ? (1 - S) * (f ? soak(0) : free()) : 0); };
    const out = { foe: at(false), self: at(true) }, sure = P <= 0 || P >= 1, buy = (X, x, k, f, u) => look(a, b, x, y, X, Y, k, f, u, v, mx, my);
    if (on[0] && X >= EAR && !k && !f && (all || !sure)) out.ear = S * buy(X - EAR, x, 1, f, u) + (1 - S) * buy(X - EAR, x, 2, f, u);
    if (on[1] && X >= BROLLY && !u) out.brolly = buy(X - BROLLY, x, k, f, 1); if (on[2] && X >= SHAKE && !f && S < 1) out.shake = buy(X - SHAKE, x, k, 1, u); if (on[3] && X >= TOWEL && x < mx) out.towel = buy(X - TOWEL, x + 1, k, f, u);
    if (all) return out; let best = 0; for (const q in out) if (out[q] > best) best = out[q]; memo.set(key, best); return best;
  }
  look.size = () => books[0].size + books[1].size; return look;
}
const minds = {};
/** Every move and the chance of winning after it. */
function odds(p, s) { const w = s.turn, o = 1 - w, [a, b] = left(p, s); if (!minds[p.L] || minds[p.L].size() > 3e5) minds[p.L] = mind(LV[p.L].kit); return minds[p.L](a, b, s.v[w], s.v[o], s.t[w], s.t[o], s.know[w], s.fizz, s.u[w], s.u[o], cap(p, w), cap(p, o), true); }
const best = O => { let q = O.self > O.foe - 1e-9 ? 'self' : 'foe'; for (const m in O) if (O[m] > O[q] + 1e-9) q = m; return q; };
/** The chance that the next can is shaken, as far as one side can tell. */
const risk = (p, s, w) => { const [a, b] = left(p, s); return s.fizz ? 1 : s.know[w] ? 2 - s.know[w] : a / (a + b); };
/** What Clunk does. The same duel always goes the same way if you make the same moves. */
function clunk(p, s) {
  const r = ZOG.rng(p.z * 7919 + s.n * 104729 + s.q * 31), L = LV[p.L]; if (r() < L.wit) return best(odds(p, s)); const P = risk(p, s, 1), all = L.kit.filter(m => allowed(p, s, m)); if (all.length && r() < .4) return pick(r, all);
  return P > .99 ? 'foe' : P < .01 ? 'self' : r() < .5 ? 'foe' : 'self';
}
const won = (p, s) => s.v[1] <= 0 || duo(p) && s.v[0] <= 0, lost = (p, s) => s.v[0] <= 0 && !duo(p) ? 'Soaked to the skin! Clunk wins this one.' : '';

/* ---------- Pictures ---------- */
const DARK = '#2a0a1a', CAN = { none: ['#8a93a8', '#b9c1d1'], wet: ['#e8453c', '#ff8278'], dry: ['#2f86d6', '#7cbcf2'] };
/** A soda can, 2 tall. kind is what you know about it. */
const can = (x, y, z, kind = 'none', more = '') => { const [a, b] = CAN[kind]; return `<g transform="translate(${x} ${y}) scale(${z})"><path d="M-.62-.74L-.48-1.04H.48L.62-.74V.74L.48 1.04H-.48L-.62 .74z" fill="${DARK}"/><path d="M-.41-.96H.41L.5-.76H-.5zM-.5 .76H.5L.41 .96H-.41z" fill="#dfe5ee"/><path d="M-.54-.7H.54V.7H-.54z" fill="${a}"/><path d="M-.42-.7H-.22V.7H-.42z" fill="${b}"/><path d="M-.54-.12Q0-.42 .54-.12V.42Q0 .12-.54 .42z" fill="#fff"/><path d="M-.18-1.02H.18V-.94H-.18z" fill="#8a93a8"/>${more}</g>`; };
const says = { none: `<text text-anchor="middle" font-weight="800" y=".34" font-size=".62" fill="${DARK}">?</text>`, wet: `<text text-anchor="middle" font-weight="800" y=".36" font-size=".66" fill="#c22a22">!</text>`, dry: `<text text-anchor="middle" font-weight="800" y=".3" font-size=".36" fill="#1b5c9c">calm</text>` };
const ICON = {
  ear: `<path d="M-.3-.42V-.12Q-.3 .16 0 .16Q.3 .16 .3-.12V-.42M0 .16V.24Q0 .42 .18 .42" fill="none" stroke="#34405f" stroke-width=".1" stroke-linecap="round"/><circle cx=".28" cy=".38" r=".16" fill="#34405f"/><circle cx=".28" cy=".38" r=".09" fill="#dfe5ee"/>`,
  towel: '<path d="M-.36-.42H.36V.34H-.36z" fill="#3d9be0"/><path d="M-.36-.24H.36V-.12H-.36zM-.36 .1H.36V.22H-.36z" fill="#fff"/><path d="M-.36 .34H.36V.44H-.36z" fill="#1f6fae"/>',
  brolly: '<path d="M0-.4V.3Q0 .44-.13 .44Q-.26 .44-.26 .32" fill="none" stroke="#34405f" stroke-width=".09" stroke-linecap="round"/><path d="M-.48 .02Q-.42-.42 0-.42Q.42-.42 .48 .02Q.36-.1 .24 .02Q.12-.1 0 .02Q-.12-.1-.24 .02Q-.36-.1-.48 .02z" fill="#7a3fc4"/><path d="M-.24 .02Q-.2-.32 0-.42Q.2-.32 .24 .02Q.12-.1 0 .02Q-.12-.1-.24 .02z" fill="#b58cf0"/>',
  shake: '<g transform="rotate(14)"><path d="M-.17-.34L-.12-.42H.12L.17-.34V.34L.12 .42H-.12L-.17 .34z" fill="#e8453c"/><path d="M-.17-.02Q0-.14 .17-.02V.16Q0 .04-.17 .16z" fill="#fff"/></g><path d="M-.32-.24Q-.42 0-.32 .24M-.45-.16Q-.51 0-.45 .16M.32-.24Q.42 0 .32 .24M.45-.16Q.51 0 .45 .16" fill="none" stroke="#34405f" stroke-width=".06" stroke-linecap="round"/>',
  tab: '<path d="M-.26-.42H.26Q.38-.42 .38-.3V-.02Q.38 .1 .3 .18Q.26 .44 0 .44Q-.26 .44-.3 .18Q-.38 .1-.38-.02V-.3Q-.38-.42-.26-.42z" fill="#8d97ab"/><path d="M-.24-.36H.24Q.32-.36 .32-.28V-.04Q.32 .06 .25 .13Q.2 .38 0 .38Q-.2 .38-.25 .13Q-.32 .06-.32-.04V-.28Q-.32-.36-.24-.36z" fill="#dfe5ee"/><path d="M-.2-.26H.2V-.04Q0 .06-.2-.04z" fill="#8c1244"/><circle cy=".21" r=".08" fill="#8d97ab"/>'
};
const icon = (k, x, y, z, cls = '') => `<g transform="translate(${x} ${y})"><g class="${cls}"><g transform="scale(${z})">${ICON[k]}</g></g></g>`;
const shirt = (x, y, dry) => `<g transform="translate(${x} ${y})"><path d="M-.62-.5L-.22-.6Q0-.42 .22-.6L.62-.5L.74-.08L.44 0V.6H-.44V0L-.74-.08z" fill="${dry ? '#ffd23f' : '#5b87a8'}" stroke="${DARK}" stroke-width=".07"/>${dry ? '<path d="M-.4 .1H.4V.24H-.4z" fill="#ff8a2a"/>' : '<path d="M-.26 .62Q-.17 .76-.26 .82Q-.35 .76-.26 .62zM.2 .62Q.29 .76 .2 .82Q.11 .76 .2 .62z" fill="#8fd0f5"/><path d="M-.3-.1Q-.2 .1-.3 .18Q-.4 .1-.3-.1zM.14 .14Q.26 .34 .14 .42Q.02 .34 .14 .14z" fill="#8fd0f5"/>'}<path d="M-.5-.68H-.4V-.4H-.5zM.4-.68H.5V-.4H.4z" fill="#c98f5c"/></g>`;
const fuse = (x, y, ok) => `<g transform="translate(${x} ${y})"><rect x="-.72" y="-.24" width="1.44" height=".48" rx=".1" fill="${DARK}"/><path d="M-.65-.17H-.36V.17H-.65zM.36-.17H.65V.17H.36z" fill="#d9a441"/><path d="M-.34-.17H.34V.17H-.34z" fill="${ok ? '#ffe14d' : '#4a3a46'}"/>${ok ? '<path d="M-.34-.04H.34V.04H-.34z" fill="#ff8a2a"/>' : '<path d="M-.34-.04H-.1V.04H-.34zM.12-.04H.34V.04H.12z" fill="#8a7a86"/>'}</g>`;
/** Clunk, 4.4 wide. look: '', think, happy or wet. */
const machine = look => {
  const eye = x => look === 'happy' ? `<path d="M${x - .28}-1.02Q${x}-1.4 ${x + .28}-1.02" fill="none" stroke="#ffe14d" stroke-width=".13" stroke-linecap="round"/>` : look === 'wet' ? `<path d="M${x - .2}-1.3L${x + .2}-.96M${x + .2}-1.3L${x - .2}-.96" stroke="#ffe14d" stroke-width=".12" stroke-linecap="round"/>` : `<ellipse cx="${x}" cy="-1.12" rx=".25" ry=".3" fill="#ffe14d"/><circle cx="${x + (look === 'think' ? .08 : 0)}" cy="${look === 'think' ? -1.24 : -1.04}" r=".11" fill="#12343b"/>`;
  return `<path d="M-2.1 .1Q-3-.1-2.9 1.1M2.1 .1Q3-.1 2.9 1.1" fill="none" stroke="${DARK}" stroke-width=".38"/><path d="M-2.1 .1Q-3-.1-2.9 1.1M2.1 .1Q3-.1 2.9 1.1" fill="none" stroke="#c9d2dc" stroke-width=".22"/>${[-1, 1].map(e => `<circle cx="${e * 2.88}" cy="1.3" r=".32" fill="${DARK}"/><circle cx="${e * 2.88}" cy="1.3" r=".23" fill="#ffb020"/>`).join('')}<rect x="-2.2" y="-2.1" width="4.4" height="4.35" rx=".42" fill="${DARK}"/><rect x="-2.09" y="-1.99" width="4.18" height="4.13" rx=".34" fill="#35c4b5"/><path d="M1.7-1.99Q2.09-1.99 2.09-1.6V1.75Q2.09 2.14 1.7 2.14z" fill="#249c91"/><rect x="-1.62" y="-1.72" width="3.2" height="1.42" rx=".28" fill="#12343b"/>${eye(-.62)}${eye(.58)}<path d="${look === 'happy' ? 'M-.34-.72Q0-.36 .34-.72z' : look === 'wet' ? 'M-.3-.5Q0-.78 .3-.5L.24-.44Q0-.64-.24-.44z' : 'M-.26-.62H.26V-.53H-.26z'}" fill="#ffe14d"/><rect x="-1.62" y="-.08" width="2.2" height="1.38" rx=".14" fill="#0f2b31"/>${range(8).map(i => `<rect x="${(-1.5 + i % 4 * .52).toFixed(2)}" y="${(i > 3 ? .7 : .04).toFixed(2)}" width=".36" height=".48" rx=".08" fill="${['#e8453c', '#ffc62e', '#7cbcf2', '#ff8fbd'][(i + (i >> 2)) % 4]}"/>`).join('')}<path d="M-1.62 .54H.58V.6H-1.62z" fill="#3a6b73"/><rect x=".86" y="-.08" width=".72" height=".9" rx=".12" fill="#e9fbf8"/>${range(6).map(i => `<circle cx="${(1.04 + i % 3 * .18).toFixed(2)}" cy="${(.18 + (i > 2 ? .3 : 0)).toFixed(2)}" r=".06" fill="#249c91"/>`).join('')}<path d="M1.16 .98H1.28V1.3H1.16z" fill="${DARK}"/><rect x="-1.3" y="1.52" width="2.6" height=".42" rx=".1" fill="#12343b"/>${look === 'wet' ? '<path d="M-1.4-2Q-1.1-1.2-1.4-1Q-1.7-1.2-1.4-2zM1.2-2Q1.6-.8 1.2-.6Q.8-.8 1.2-2zM-.2-2Q0-1.6-.2-1.45Q-.4-1.6-.2-2z" fill="#8fd0f5"/>' : ''}`;
};

/* ---------- Words ---------- */
/** What just happened. */
function told(p, s) {
  const l = s.last, me = l && !l.by; if (!l) return '';
  if (duo(p)) {
    const by = NAME[l.by], to = NAME[l.to]; if (l.to !== undefined) return l.dry ? `Splash! It ran right off ${to}'s umbrella.` : l.wet ? `Splash! ${l.to ? 'Clunk blew a fuse' : 'Player 1 soaked a shirt'}.` : `A calm one, so ${to} gets the pop tab.`;
    return { towel: `${by} got one ${l.by ? 'fuse' : 'shirt'} back.`, brolly: `${by} put up an umbrella.`, shake: `${by} gave the next can a good shake.` }[l.m];
  }
  if (l.to !== undefined) return l.dry ? l.to ? 'Splash! It ran right off Clunk\'s umbrella.' : 'Splash! It ran right off your umbrella.' : l.wet ? l.to ? me ? 'Splash! Clunk blew a fuse.' : 'Clunk soaked itself!' : me ? 'Splash! You soaked yourself.' : 'Splash! Clunk soaked you.' : l.to ? me ? 'That one was calm, so Clunk keeps the pop tab.' : 'Clunk drank a calm one and kept the pop tab.' : me ? 'Ahh, a calm one. You keep the pop tab.' : 'Clunk opened a calm one at you, so you get the pop tab.';
  return { ear: me ? l.wet ? 'It\'s fizzing in there. This one is shaken!' : 'Not a sound. This one is calm.' : 'Clunk listened to the next can.', towel: me ? 'One dry shirt back.' : 'Clunk dried off a fuse.', brolly: me ? 'Your umbrella is up.' : 'Clunk put up an umbrella.', shake: me ? 'That one is fizzing for sure now.' : 'Clunk gave the next can a good shake. Watch out!' }[l.m];
}
/** For whoever asked for it: how likely it is that the next can is shaken. */
function chance(p, s) { const [w, b] = left(p, s), n = w + b, k = s.fizz ? 1 : s.know[0]; return k ? `You know this one is ${k === 1 ? 'shaken' : 'calm'}.` : !w || w === n ? `This one has to be ${w ? 'shaken' : 'calm'}.` : `${w} out of ${n} are shaken.`; }
/** What's under the board: what just happened, and who's next. */
function line(p, s, G) {
  if (duo(p)) { const t = told(p, s), who = NAME[s.turn]; return won(p, s) ? t : s.last && s.new === s.n ? `${t} Here's a new crate, and ${who} goes first.` : s.last ? `${t} ${who}'s turn.` : 'Player 1 has the shirts, and Player 2 plays as Clunk. Open the next can at the other one, or drink it yourself.'; }
  if (!s.last) return 'Open the next can at Clunk, or drink it yourself. A calm one leaves a pop tab, and tabs buy things from the shelf.'; const done = won(p, s) || lost(p, s), t = told(p, s);
  if (s.new === s.n && !done) { const L = (s.old || []).filter(q => !q[2]), g = L.filter(q => q[3]).length; return `${t} Here's a new crate, and you go first.${L.length ? ` In the last one you made the better bet ${g === L.length ? L.length > 1 ? 'every time' : 'too' : `${g} of ${L.length} times`}.` : ''}`; }
  return `${t} ${done ? '' : s.turn ? 'Clunk is up next.' : `Your turn: ${ZOG.many(s.v[0], 'shirt')} against ${ZOG.many(s.v[1], 'fuse')}.`}`.trim() + (G && G.last === s.n ? ' Think ahead: whoever gets the last can knows what\'s in it, so don\'t leave Clunk a shaken one.' : '');
}
const wrap = (t, most) => t.split(' ').reduce((L, w) => { const q = L[L.length - 1]; if (q && girth(q + ' ' + w) <= most) L[L.length - 1] = q + ' ' + w; else L.push(w); return L; }, []);

ZOG.add({
  id: 'fizzbluff', name: 'Fizzbluff', kind: 'Game of nerve', rev: 1, noUndo: true, noTime: true, unit: 'duel', trial: {}, // trial: a lost daily trial can be tried again
  goal: 'Somebody shook some of the soda cans. Take turns opening them with Clunk the vending machine. Soak it before it soaks you, and save up pop tabs for something from the shelf.',
  theme: { bg: '#b51d59', rise: '#c52e69', line: '#f58bb2', text: '#ffffff', dim: '#ffeaf1', hot: '#ffe14d', ink: '#3a0a20' },
  art: `<rect width="120" height="90" fill="#8c1244"/><path d="M0 62H120V90H0z" fill="#ffe9d2"/><path d="M0 62H120V66H0z" fill="#e3b98c"/><g transform="translate(60 33) scale(13)">${machine('think')}</g>${can(24, 66, 15, 'wet')}${can(60, 70, 15, 'none', says.none)}${can(96, 66, 15, 'dry')}`,
  rules: ['Every crate holds some shaken cans and some calm ones, in a mixed up order. You\'re told how many of each. You and Clunk take turns, one can each.', 'On your turn, open the next can at Clunk, or drink it yourself.', 'A <b>shaken</b> can soaks whoever it\'s opened at. You lose a dry shirt, or Clunk blows a fuse. Blow all of its fuses to win.', 'A <b>calm</b> can is a free drink, and whoever it was opened at keeps the <b>pop tab</b>. So a bad guess helps the other side.', 'Tabs buy things from the shelf at the bottom, as many as you like before you open a can. Clunk buys from the same shelf. Tap a thing to see what it does.', 'When the crate is empty, a new one arrives and you go first.', 'On Hard and Expert you\'re only told what was in the crate at the start, so keep count.', 'Think ahead: whoever gets the last can of a crate knows what\'s in it. Try not to leave Clunk the last can when that one has to be shaken.', 'The <b>better bet</b>: with about a third of the cans shaken it\'s a close call. With more than that, open it at Clunk. With fewer, drink it and keep the tab.', 'With <b>two players</b>, one of you has the shirts and the other one plays as Clunk.'],
  keys: 'The up arrow opens the next can at Clunk, and the down arrow at you. Number keys pick something from the shelf, and Enter buys it.',
  options: [{ key: 'chance', label: 'Show the chance that the next can is shaken (not on Hard and Expert)', def: false, school: true }],
  levels: LV, make, start, won, lost,
  clock: (p, s) => `Crate ${s.q + 1}`,
  status: (p, s, G) => line(p, s, G) + (G && G.opt('chance') && LV[p.L].tell && (duo(p) || !s.turn) && s.v[0] > 0 && s.v[1] > 0 ? ' ' + chance(p, s) : ''),
  aside: (p, s, good) => !duo(p) && s.sum && s.sum[1] ? `You made the better bet ${s.sum[0]} of ${s.sum[1]} times.` : '',
  hint(p, s) {
    if (duo(p)) return { text: 'You two are on your own here. No hints!', label: '' }; if (s.turn) return { text: 'It\'s Clunk\'s turn. Wait and see what it does.', label: '' }; const m = best(odds(p, s)), [w, b] = left(p, s), n = w + b;
    const know = s.fizz ? 'You know this can is shaken.' : s.know[0] ? `You know this can is ${s.know[0] === 1 ? 'shaken' : 'calm'}.` : w === 0 || w === n ? `This can has to be ${w ? 'shaken' : 'calm'}.` : `${w} of the ${n} cans left ${w === 1 ? 'is' : 'are'} shaken.`;
    return { text: `${know} ${m === 'foe' ? 'Open it at Clunk.' : m === 'self' ? 'Drink it yourself. If it\'s calm, you keep the pop tab.' : `Now's a good time to buy the ${KIT[m].name.toLowerCase()}.`}`, label: m === 'foe' ? 'Open it' : m === 'self' ? 'Drink it' : 'Buy it', act: s => play(p, s, m) };
  },
  rate: (p, s) => duo(p) ? 0 : [s.v[0] === cap(p, 0) ? 3 : s.v[0] * 2 >= cap(p, 0) ? 2 : 1, 'Stay completely dry for all three stars.'],
  extra: (p, s) => duo(p) ? s.v[1] <= 0 ? 'Clunk is out of fuses. Player 1 wins!' : 'Player 1 is out of dry shirts. Clunk wins!' : s.v[0] === cap(p, 0) ? 'Clunk is out of fuses, and you\'re completely dry!' : `Clunk is out of fuses, and you still have ${s.v[0] === 1 ? 'one dry shirt' : s.v[0] + ' dry shirts'}.`,
  view(G) {
    const { p, el } = G, L = LV[p.L], W = 10, H = 13.35, Y = { can: 6.62, go: 8.95, line: 10.9, kit: 11.78 }, shelf = L.kit, wide = 9.7 / shelf.length, slot = i => .2 + i * wide; let busy = false, sel = -1, seen = -1, crates = -1, held = null; const both = !!L.duo, purse = () => G.s.t[both ? G.s.turn : 0], up = () => G.s.turn ? 'self' : 'foe', down = () => G.s.turn ? 'foe' : 'self', free = () => both || G.s.turn === 0;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" font-weight="800" text-anchor="middle"></svg>`; const root = el.firstChild, at = q => root.querySelector(q);
    /** What came out of the last crate, for as long as nobody has touched the new one. */
    const recap = s => { const O = s.old, n = O.length, w = Math.min(1.15, 7 / n), x0 = 6.05 - n * w / 2 + w / 2; return `<g class="recap"><rect x=".25" y="3.16" width="9.5" height="1.4" rx=".28" fill="${DARK}"/>${words('Last', 1.25, 3.76, .42, '#ffd9e6')}${words('crate', 1.25, 4.2, .42, '#ffd9e6')}${O.map(([wet, m, who], i) => can(x0 + i * w, 3.7, .36, wet ? 'wet' : 'dry', wet ? says.wet : '') + words((m === 'foe') === !who ? '▲' : '▼', x0 + i * w, 4.44, .3, '#fff')).join('')}</g>`; };
    const words = (t, x, y, size, col, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${col}" ${more}>${t}</text>`, big = (t, x, y, size, col, cls) => `<g class="${cls}">${words(t, x, y, size, col, `stroke="${DARK}" stroke-width=".2" stroke-linejoin="round" paint-order="stroke"`)}</g>`;
    const pill = (x, y, w, h, bg, t, size, on, ink = DARK) => `<rect x="${x}" y="${y + .1}" width="${w}" height="${h}" rx=".3" fill="${DARK}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".3" fill="${on ? bg : '#a9869a'}"/>${words(t, x + w / 2, y + h / 2 + size * .36, size, ink)}`;
    /** How many pop tabs somebody has. */
    const tabs = (x, y, n, cls) => `${icon('tab', x - .3, y, .86, cls + 'tab')}${words(n, x + .32, y + .22, .66, '#fff')}${words(n === 1 ? 'tab' : 'tabs', x, y + .78, .36, '#ffd9e6')}`;
    const over = () => won(p, G.s) || lost(p, G.s);
    /** Do something a moment from now, unless the game was left. Waits while the app is in the background. */
    const later = (fn, ms) => setTimeout(function go() { if (!el.contains(root) || G.won) return; if (document.hidden) return setTimeout(go, 300); if (G.alive()) fn(); }, ms);
    function perform(m) {
      const s = G.s, n = s.n, who = s.turn, k = shelf.indexOf(m); busy = true; sel = -1; G.hint = null; if (who === 0 || both) G.live(); const still = ZOG.still(); let ms = still ? 60 : 420;
      if (m === 'self' || m === 'foe') move(at('.next'), [{ transform: 'none' }, { transform: `translateY(${(m === 'foe') === !who ? -3.5 : 3.7}px) scale(.8)` }], ms, { fill: 'forwards', easing: 'ease-in' });
      else { const q = at(`.mine${k}`), x = slot(k) + wide / 2 - .1, y = Y.kit + .54, to = m === 'towel' || m === 'brolly' ? [5, (m === 'towel' || !who ? !who : false) ? Y.line : 2.6] : [5, Y.can]; ms = still ? 60 : 620; if (q) { q.parentNode.parentNode.append(q.parentNode); move(q, [{ transform: 'none' }, { transform: `translate(${to[0] - x}px,${to[1] - y}px) scale(1.9)`, offset: .7 }, { transform: `translate(${to[0] - x}px,${to[1] - y}px) scale(1.7)` }], ms, { fill: 'forwards' }); } if (m === 'shake') move(at('.next'), [{ transform: 'none', offset: .5 }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'none' }], ms + 200); }
      later(() => { busy = false; if (G.s.n === n) G.commit(s => play(p, s, m)); else G.live(); }, ms); // a hint may have been played in the meantime
    }
    const mine = m => { if (!busy && !G.won && free() && allowed(p, G.s, m)) perform(m); };
    function draw() {
      const s = G.s, C = crate(p, s), end = over(), n = end ? C.length - s.i : C.length - s.i - 1, l = s.last, new_ = seen >= 0 && s.n !== seen, my = free() && !busy && !G.won && !end, kind = s.fizz ? 'wet' : s.know[0] ? s.know[0] === 1 ? 'wet' : 'dry' : 'none', [a, b] = L.tell ? left(p, s) : [C.reduce((n, k) => n + k, 0), C.length - C.reduce((n, k) => n + k, 0)];
      const look = l && l.wet === 1 && l.to === 1 && !l.dry || s.v[1] <= 0 ? 'wet' : l && l.wet === 1 && l.to === 0 && !l.dry || s.v[0] <= 0 ? 'happy' : s.turn ? 'think' : '';
      let o = `<rect width="${W}" height="${H}" rx=".3" fill="#8c1244"/><path d="M0 1.2H${W}V1.5H0zM0 2.6H${W}V2.9H0zM0 4H${W}V4.3H0z" fill="#a01a52"/><g transform="translate(5 2.55)"><g class="clunk">${machine(look)}</g></g><rect y="4.72" width="${W}" height="4" fill="#ffe9d2"/><rect y="4.72" width="${W}" height=".16" fill="#fff8ee"/><rect y="8.46" width="${W}" height=".26" fill="#e3b98c"/>`;
      o += range(L.it).map(i => fuse(1.05, .75 + i * .72, i < s.v[1])).join('') + words('Fuses', 1.05, .75 + L.it * .72 - .02, .36, '#ffd9e6') + tabs(8.95, .95, s.t[1], 'its') + (s.u[1] ? icon('brolly', 8.95, 2.75, 1.5, 'brolly1') : '');
      // the crate, and what's in it
      o += `<g class="crate"><rect x=".3" y="5.15" width="3" height="3.05" rx=".12" fill="${DARK}"/><rect x=".38" y="5.23" width="2.84" height="2.89" rx=".08" fill="#7a4a28"/>${range(n).map(i => can(.86 + i % 4 * .63, 5.98 + (i >> 2) * 1.22, .5)).join('')}<path d="M.38 6.42H3.22V6.74H.38zM.38 7.72H3.22V8.12H.38z" fill="#c98f5c"/><path d="M.38 6.42H3.22V6.49H.38zM.38 7.72H3.22V7.79H.38z" fill="#e3b98c"/></g>${n ? '' : words('Last one!', 1.8, 7.35, .5, '#ffe9d2')}`;
      o += `<g class="tally">${words(L.tell ? 'Still left' : 'Crate had', 8.2, 5.5, .46, DARK)}<rect x="6.9" y="5.72" width="2.7" height="1.08" rx=".26" fill="#e8453c"/><rect x="6.9" y="6.98" width="2.7" height="1.08" rx=".26" fill="#2f86d6"/>${words(a, 7.4, 6.5, .72, '#fff')}${words('shaken', 8.62, 6.42, .46, '#fff')}${words(b, 7.4, 7.76, .72, '#fff')}${words('calm', 8.62, 7.68, .46, '#fff')}</g>`;
      if (!end) o += `<ellipse cx="5" cy="${Y.can + 1.35}" rx=".85" ry=".18" fill="#d9a87a"/><g transform="translate(5 ${Y.can})"><g class="next">${can(held ? held.x : 0, held ? held.y : 0, 1.26, kind, says[kind])}</g></g>`;
      if (sel >= 0) { const k = shelf[sel], can = allowed(p, s, k), cost = KIT[k].cost, T = wrap(can || !my || !idle(p, s, k) ? both && DUO[k] || KIT[k].say : WHY[k], 16.4), ok = my && can; o += `<rect x=".2" y="${Y.go}" width="9.6" height="1.28" rx=".3" fill="#fff"/>${T.length > 2 ? '' : words(KIT[k].name, .5, Y.go + (T.length > 1 ? .4 : .55), .42, DARK, 'text-anchor="start"')}${T.map((t, i) => words(t, .5, Y.go + (T.length > 1 ? .76 : .98) + i * .38, .38, DARK, 'text-anchor="start" font-weight="600"')).join('')}${pill(7.55, Y.go + .14, 2.05, .9, '#ffe14d', my && purse() < cost ? `Needs ${cost}` : `Buy for ${cost}`, .4, ok)}`; }
      else o += pill(.2, Y.go, 4.7, 1.18, both && s.turn ? '#6fe0d2' : '#ffe14d', both && s.turn ? '▲ Drink it' : '▲ At Clunk', .62, my) + pill(5.1, Y.go, 4.7, 1.18, both && s.turn ? '#c9f5ee' : '#fff', both && s.turn ? '▼ At Player 1' : '▼ Drink it', .62, my);
      if (s.old && s.old.length && s.new === s.n && !end) o += recap(s);
      o += `<path d="M.2 ${Y.line - .58}Q5 ${Y.line - .42} 9.8 ${Y.line - .58}" fill="none" stroke="#ffd9e6" stroke-width=".06"/>${range(L.me).map(i => shirt(4.55 + (i - (L.me - 1) / 2) * 1.55, Y.line + .04, i < s.v[0])).join('')}${words(both ? 'P1\'s' : 'Your', .82, Y.line - .02, .36, '#ffd9e6')}${words('shirts', .82, Y.line + .36, .36, '#ffd9e6')}${tabs(9.15, Y.line - .06, s.t[0], 'my')}${s.u[0] ? icon('brolly', 7.95, Y.line + .06, 1.15, 'brolly0') : ''}`;
      o += shelf.map((k, i) => { const x = slot(i), w = wide - .1, ok = allowed(p, s, k) && my; return `<rect x="${x}" y="${Y.kit}" width="${w}" height="1.5" rx=".24" fill="${i === sel ? '#ffe14d' : both && s.turn ? '#c9f5ee' : '#ffe9d2'}" opacity="${ok || i === sel ? 1 : .5}"/><g opacity="${ok || i === sel ? 1 : .55}">${icon(k, x + w / 2 - .42, Y.kit + .56, .92, 'mine' + i)}${words(KIT[k].cost, x + w / 2 + .5, Y.kit + .76, .56, DARK)}${icon('tab', x + w / 2 + .86, Y.kit + .55, .5)}${words(KIT[k].tag || KIT[k].name, x + w / 2, Y.kit + 1.36, .36, DARK)}</g>`; }).join('');
      if (new_ && l.to !== undefined) { const y = l.to ? 2.5 : Y.line; o += l.wet ? `<g transform="translate(5 ${y})"><g class="burst" opacity="0"><g fill="#d6f1ff" stroke="#6fb9e6" stroke-width=".06">${range(16).map(i => { const u = i * .3927, d = 1.1 + i % 3 * .75; return `<circle cx="${(Math.cos(u) * d * 1.35).toFixed(2)}" cy="${(Math.sin(u) * d * .8).toFixed(2)}" r="${.4 - i % 3 * .09}"/>`; }).join('')}<circle r="1"/></g></g></g>${big(l.dry ? 'Umbrella!' : 'Splash!', 5, y + .3, 1.05, '#fff', 'shout')}` : big('Ahh! +1 tab', 5, y + .3, .8, '#ffe14d', 'shout'); }
      root.innerHTML = o; const shout = at('.shout'); if (shout) { shout.style.opacity = 0; if (!move(shout, [{ opacity: 0, transform: 'translateY(.3px)' }, { opacity: 1, transform: 'none', offset: .15 }, { opacity: 1, transform: 'none', offset: .75 }, { opacity: 0, transform: 'translateY(-.5px)' }], 1150)) { shout.style.opacity = 1; } }
      if (new_) { move(at('.burst'), [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)', offset: .4 }, { opacity: 0, transform: 'scale(1.25) translateY(.5px)' }], 750, { easing: 'ease-out' }); if (l.wet === 1 && l.to === 1 && !l.dry) move(at('.clunk'), [{ transform: 'none' }, { transform: 'translate(.2px,-.1px) rotate(3deg)' }, { transform: 'translate(-.2px,0) rotate(-3deg)' }, { transform: 'none' }], 420); if (l.wet === 1 && l.to === 0 && !l.dry) ZOG.shake(el); }
      if (crates !== s.q) { if (crates >= 0) { move(at('.crate'), [{ transform: 'translateX(-4px)' }, { transform: 'none' }], 480, { delay: 350, fill: 'backwards', easing: 'ease-out' }); move(at('.tally'), [{ transform: 'translateX(4px)' }, { transform: 'none' }], 480, { delay: 350, fill: 'backwards', easing: 'ease-out' }); move(at('.next'), [{ transform: 'translateY(-1px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, { delay: 750, fill: 'backwards' }); } crates = s.q; }
      else if (new_ && l.to !== undefined) move(at('.next'), [{ transform: 'translateX(-2.6px) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, { delay: 250, fill: 'backwards' });
      else if (new_ && l.m === 'ear' && !l.by) move(at('.next'), l.wet ? [{ transform: 'none' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 420);
      if (my && !both && L.tell && G.last === undefined && s.i + 2 === C.length && left(p, s)[0] === 1 && ZOG.first('fizzlast')) G.last = s.n;
      if (s.turn === 1 && !both && !busy && !G.won && !end) { busy = true; const n = s.n; later(() => { busy = false; if (G.s.n === n && G.s.turn === 1) perform(clunk(p, G.s)); else G.live(); }, new_ ? 1650 : 900); } seen = s.n;
    }
    return {
      w: W, h: H, draw,
      tap(x, y) { const s = G.s; if (G.won) return; if (y > Y.kit - .1) { const i = Math.floor((x - .15) / wide); sel = shelf[i] && i !== sel ? i : -1; G.live(); } else if (y > Y.go - .1 && y < Y.go + 1.4) { if (sel >= 0) { if (x > 7.3) mine(shelf[sel]); } else mine(x < 5 ? up() : down()); } else if (sel >= 0) { sel = -1; G.live(); } },
      drag(x, y, x0, y0, first) { if (first) held = !busy && !G.won && free() && Math.abs(x0 - 5) < 1.4 && Math.abs(y0 - Y.can) < 1.7 ? { x: 0, y: 0 } : null; if (!held) return false; held.x = x - x0; held.y = y - y0; sel = -1; draw(); return true; },
      drop(x, y) { if (!held) return; held = null; draw(); const m = y < 4.7 ? up() : y > 8.8 ? down() : ''; if (m) setTimeout(mine, 0, m); },
      key(k) { if (k === 'ArrowUp') mine(up()); else if (k === 'ArrowDown') mine(down()); else if (k === 'Enter' && sel >= 0) mine(shelf[sel]); else if (shelf[k - 1]) { sel = sel === k - 1 ? -1 : k - 1; G.live(); } else return false; return true; }
    };
  }
});
ZOG.get('fizzbluff').parts = { LV, KIT, play, allowed, start, odds, best, clunk, left, risk, next };
}
