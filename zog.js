'use strict';
/* ZOG shell: menus, saving, timer, undo, hints and touch. Each game supplies its rules and drawing. */
{
const $ = id => document.getElementById(id);
const BACK = '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
$('mark').innerHTML = '<g fill="#b4e04a"><path d="M4 6h54v16L28 50h30v16H2V50L32 22H4z"/><path d="M168 4c14 0 24 6 28 17l-16 6c-2-4-6-7-12-7-10 0-16 6-16 16s6 16 16 16c6 0 10-2 12-5v-3h-13V31h30v23c-6 9-16 14-29 14-20 0-34-13-34-32s14-32 34-32z"/><rect x="66" y="4" width="62" height="64" rx="26"/></g><g fill="#17151f"><circle cx="85" cy="31" r="9"/><circle cx="111" cy="33" r="6"/><path d="M80 50h36v5H80z"/></g><path d="M88 46v13M98 46v13M108 46v13M96 4v12M91 8h10M91 13h10" stroke="#17151f" stroke-width="3"/><circle cx="87" cy="32" r="3" fill="#fff"/>';

const KEY = 'zog1';
let db = { g: {}, opt: {} };
try {
  const old = localStorage.getItem('emberlot1'), now = localStorage.getItem(KEY);
  if (now) Object.assign(db, JSON.parse(now));
  else if (old) { // bring over progress from the standalone Emberlot
    const o = JSON.parse(old);
    db.g.emberlot = { num: o.num || {}, best: o.best || {}, games: {}, boards: {} };
    for (const [k, v] of Object.entries(o.games || {})) db.g.emberlot.games[k] = { num: v.num, s: v.st, secs: v.secs };
  }
  if (db.g.honeysum) { db.g.tallymark = db.g.tallymark || db.g.honeysum; delete db.g.honeysum; } // renamed
} catch (e) { /* start fresh */ }
const save = () => {
  const put = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; /* no storage, or it's full */ } };
  if (put()) return; let n = 0; for (const R of Object.values(db.g)) for (const q of Object.values(R.games || {})) if (q && q.h) { delete q.h; n++; } if (n) put(); // the moves behind half-played boards are the first to go
};
/* A half-played board is kept together with the moves behind it (h), so Undo and the way back out of a dead end still work after the app was closed.
   Each position is kept as what sets it apart from the one after it: how much is the same at the start and at the end, and what's between. First comes a mark of the board they belong to. */
const thin = new WeakMap(), ROOM = 24000, sum = t => { let h = 7; for (let i = 0; i < t.length; i++) h = Math.imul(h, 31) + t.charCodeAt(i) | 0; return h; };
function trail(H, s) {
  const now = JSON.stringify(s), C = thin.get(H) || [], out = [sum(now)]; let left = ROOM; thin.set(H, C); C.length = Math.min(C.length, H.length);
  for (let i = H.length - 1; i >= 0; i--) {
    const a = H[i], b = i < H.length - 1 ? H[i + 1] : now; let c = C[i];
    if (!c || c.a !== a || c.b !== b) { const most = Math.min(a.length, b.length); let x = 0, y = 0; while (x < most && a[x] === b[x]) x++; while (y < most - x && a[a.length - 1 - y] === b[b.length - 1 - y]) y++; c = C[i] = { a, b, d: [x, y, a.slice(x, a.length - y)] }; }
    if ((left -= c.d[2].length + 12) < 0) break; out.push(c.d);
  }
  return out;
}
/** The moves behind a kept board, oldest first. */
function untrail({ h, s }) {
  let now = JSON.stringify(s); if (!Array.isArray(h) || h[0] !== sum(now)) return []; const H = [];
  try { for (const [x, y, t] of h.slice(1)) { now = now.slice(0, x) + t + now.slice(now.length - y); JSON.parse(now); H.push(now); } } catch (e) { /* keep what could be read */ } return H.reverse();
}
const rec = g => db.g[g.id] = db.g[g.id] || { num: {}, best: {}, games: {}, boards: {} };
const numOf = (g, lv) => g.levels[lv].daily ? today() : rec(g).num[lv] || 1;
/** Has this player ever opened this game? */
const tried = g => { const R = rec(g); return !!R.met || [R.num, R.best, R.games].some(o => Object.keys(o).length); };
const opt = (g, k) => { const v = db.opt[g.id + '.' + k]; if (v !== undefined) return v; const o = g.options.find(o => o.key === k); return db.school && o.school !== undefined ? o.school : o.def; };
ZOG.opt = (id, k) => opt(ZOG.get(id), k); // for texts that a game makes without a board at hand
/** A card over the page, to read something on. The way back closes it too. */
function card(title, html) { const d = $('card'); d.innerHTML = `<h2 id="cardname">${title}</h2>${html}<button class="go">Close</button>`; d.onclick = e => { if (e.target === d || e.target.matches('.go')) d.close(); }; d.showModal(); d.scrollTop = 0; }
const lookOf = g => g.looks ? Math.min(db.opt[g.id + '.look'] || 0, g.looks.length - 1) : 0, look = g => g.looks ? g.looks[lookOf(g)].theme : g.theme; // some games come in several colors
/** Where a half-played board is kept. Daily puzzles have one place for each day, and an earlier board that's played again stays out of the way of the current one. */
const slot = (g, lv, num) => g.levels[lv].daily ? lv + num : g.levels[lv].stages || num === numOf(g, lv) ? lv : lv + '#';
/** Levels you play for a best score go on as long as you can, so counting them means nothing. */
const stageOf = (g, lv) => { const n = numOf(g, lv), { last } = g.levels[lv]; return last && n > last ? 'All done' : step_(g.levels[lv]) + ' ' + n; }, step_ = L => L.step || 'Stage';
/** What one board is called: a puzzle, unless the game or the level has a word of its own. */
const unitOf = (g, lv) => g.levels[lv].unit || g.unit || 'puzzle';
/** Whether a level runs by itself. Most games are all action or none, and in the others a level can say moves: true. */
const runs = (g, lv) => !!g.arcade || !!g.levels[lv].moves;
const lone = L => !!(L.solo || L.turns || L.best && !L.stages && !L.counted);
/* Every game has one Play button, for the level you were on, with a small switch under it for its levels. Whatever has a heading of its own (head) waits behind "More ways to play", or what the game calls it (ways).
   Two sorts are a little different. pick: the switch is all there is. main: Play always goes to that level, and all the others wait. list: a game that is a list of different things, so it stays one. off: not on the menu.
   little: a small start for young players. It's first on the switch, but nobody begins there without picking it.
   A level that's off isn't on the menu: it's there for the daily trials, and for boards that were half played when it was still listed. */
const shown = g => Object.keys(g.levels).filter(lv => !g.levels[lv].track && (!g.levels[lv].off || live(g, lv))); // track = lessons, which a game lists itself
/** The kinds a game's switch offers. shows(level, opt) lets a setting choose between two sets of them. */
const pickable = g => Object.keys(g.levels).filter(k => !g.levels[k].off && (!g.shows || g.shows(k, q => opt(g, q))));
const picked = g => { const lv = db.opt[g.id + '.pick'], L = pickable(g), same = lv && g.levels[lv] && L.find(k => g.levels[k].name === g.levels[lv].name); return L.includes(lv) ? lv : same || L.find(k => live(g, k)) || L.find(k => !g.levels[k].little) || L[0]; };
/** The levels on the switch under Play: everything up to the next heading. The daily puzzle and the player's own word list have a row of their own. */
const apart = L => !!(L.daily || L.own), upFront = g => { const L = Object.keys(g.levels).filter(lv => !g.levels[lv].off && !apart(g.levels[lv])), k = L.findIndex((lv, i) => i && g.levels[lv].head); return k < 0 ? L : L.slice(0, k); };
/** Some games are several games in one, like the three on Benchfeud's bench. sets gives those a short name each, in order, and the page then asks for the game first and the level after that. Each set starts at a heading. */
const setsOf = g => { const out = []; for (const lv of Object.keys(g.levels)) { const L = g.levels[lv]; if (L.off || L.track || apart(L)) continue; if (L.head || !out.length) out.push([]); out[out.length - 1].push(lv); } return out; };
/** The level Play goes to: the one you chose or played last, or else the one you've done the most of. */
const lastOn = g => { const L = Object.keys(g.levels).filter(lv => !g.levels[lv].off && !apart(g.levels[lv])), lv = db.opt[g.id + '.pick'], old = (db.last || []).find(q => q[0] === g.id), N = rec(g).num; return L.includes(lv) ? lv : old && L.includes(old[1]) ? old[1] : L.find(k => live(g, k)) || [...L.filter(k => !g.levels[k].little), ...L.filter(k => g.levels[k].little)].reduce((a, b) => (N[b] || 1) > (N[a] || 1) ? b : a); };
/** What a board is called: its level and number, or just its number. */
const called = (g, lv, num) => g.pick && !g.levels[lv].off ? `${g.unit[0].toUpperCase() + g.unit.slice(1)}\u00a0${num}` : `${g.levels[lv].full}\u00a0${num}`;
const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

for (const g of ZOG.games) if (g.adopt && (db.g[g.id] || g.from && db.g[g.from])) try { g.adopt(rec(g), db); } catch (e) { /* leave the old save as it is */ }

/* Boards are made ahead of time so the next one is usually ready. */
let rush = null; // the board someone is waiting for, which everything else makes way for
let just = null; // the last finished board
const making = {}, fresh = (g, b) => !b || (b.rev || 0) === (g.rev || 0) && b.v !== 0; // v: 0 marks boards spoiled by a short-lived bug
/** What the player picked that changes the boards themselves, like a theme or a list of words, in a few letters. A board made for another pick isn't used. */
const ownOf = (g, lv) => g.own ? g.own(lv, k => opt(g, k), rec(g)) : '', suits = (g, lv, b) => !b || (b.chose || '') === ownOf(g, lv);
function board(g, lv, num = numOf(g, lv)) {
  if (racing(g, lv, num)) return race.p = race.p || ZOG.generate(g, lv, num, null, race.skip, ''); // the friend's board, whatever is picked here
  const k = [g.id, lv, num].join(); if (just && just.k === k && fresh(g, just.p) && suits(g, lv, just.p)) return Promise.resolve(just.p); // the one that was only just finished
  const own = ownOf(g, lv); if (num !== numOf(g, lv)) return ZOG.generate(g, lv, num, null, 0, own); // an earlier one, played again
  const b = rec(g).boards[lv];
  if (b && b.num === num && fresh(g, b) && suits(g, lv, b)) return Promise.resolve(b);
  if (b && !(fresh(g, b) && suits(g, lv, b))) delete rec(g).games[lv]; // the game was retuned, so its old board goes
  const skip = (rec(g).skip || {})[lv] || 0, m = [k, skip, own].join('+');
  return making[m] = making[m] || ZOG.generate(g, lv, num, () => rush && rush !== k, skip, own).then(p => { delete making[m]; if (skip) p.skip = skip; if (((rec(g).skip || {})[lv] || 0) === skip && suits(g, lv, p)) { rec(g).boards[lv] = p; save(); } return p; });
}
async function warm(g) { for (const lv of shown(g)) { const own = g.levels[lv].own; if (!own || (own === 'kin' ? ZOG.kin() : g.maker ? made(g) : ZOG.list())) await board(g, lv); } }

/* ---------- Coins and hints. A hint costs coins and so does an undo, and finishing something without hints earns them. In the daily trials there's one hint per game, and coins can't buy another, but they can buy another game. ---------- */
const COIN = '<svg class="coin" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.500" fill="#e09a12"/><circle cx="10" cy="9.600" r="9" fill="#ffc93c"/><path d="M6.300 5.800h7.400L6.300 13.600h7.400" fill="none" stroke="#8a5200" stroke-width="2.300" stroke-linejoin="round" stroke-linecap="round"/></svg>', PRICE = 3, UNDO = 1, PURSE = 30, FUN = { hint: 5, easy: 2, undo: 2 }, SPOTLESS = 10, LESSON = 3, WELCOME = 2, STARTERS = 5;
const coins = () => db.coins >= 0 ? Math.floor(db.coins) : PURSE, told = () => coins().toLocaleString('en-US'), sack = () => `<span class="sack">${told()}${COIN}</span>`;
/** What finishing a level pays, from easy up to the hardest: 1 to 5 coins, and 2 to 10 in the games that teach something. Two people on one phone play for fun. A puzzle of the day pays by how hard today's is, and starter levels only pay for the first few. */
const PAY = [[1, 2, 3, 4, 5], [2, 3, 5, 7, 10]], learning = g => SCHOOL.includes(g.id);
const versus = lv => /duo$|^d\d$/.test(lv), pays = (g, lv, num) => { const L = g.levels[lv], n = L.name, P = PAY[+learning(g)], day = L.daily && typeof L.info === 'function' && (String(L.info(num)).match(/Today's is (easy|medium|hard|expert)/) || [])[1]; if (day) return P[['easy', 'medium', 'hard', 'expert'].indexOf(day)]; if (L.little && num > STARTERS) return 0; return L.track ? L.solo ? 0 : LESSON : versus(lv) || L.unpaid ? 0 : /master|legend|nightmare|impossible|emperor/i.test(n) ? P[4] : /expert/i.test(n) ? P[3] : /hard/i.test(n) ? P[2] : /easy|quick/i.test(n) || L.little ? P[0] : P[1]; };
/** Some levels pay only once a day however often they're played, like Noggin Fair's day out. */
const owed = (g, lv, num) => { const n = pays(g, lv, num); if (!n || !g.levels[lv].perDay) return n; const P = rec(g).paidOn = rec(g).paidOn || {}; if (P[lv] === today()) return 0; P[lv] = today(); return n; };
/** What a hint costs: nothing where you're only learning, 1 coin on an easy level or early on a map, and the full price anywhere else. The games that are only for fun charge a bit more. */
const price = (g, lv, num) => { const L = g.levels[lv], f = !learning(g); return L.track || L.little ? 0 : /easy|quick/i.test(L.name) || L.stages && num <= 5 ? f ? FUN.easy : 1 : f ? FUN.hint : PRICE; };
/** Lessons and starter levels pay hints or not. They're there to learn from. */
const sure = (g, lv) => !!(g.levels[lv].track || g.levels[lv].little);
/** Every game has some welcome coins waiting, once: for whatever you finish in it first, hints or not. In school mode it's just 1, since coins buy time with the fun games there. */
const hello = () => db.school ? 1 : WELCOME, welcome = (g, lv) => { const R = rec(g); if (R.hello || versus(lv) || g.levels[lv].solo && g.levels[lv].track) return 0; R.hello = 1; return hello(); };
/** A run that only ends when you lose pays by how far it got. miles(p, s) in a game gives [how far, the marks, how to say a mark], and every mark is worth a coin. Past the last one, they go on in steps of the same size. */
function far(g, p, s) { const q = g.miles && g.miles(p, s); if (!q) return null; const [n, at, say] = q, last = at.length - 1; let k = 0, next = at[0]; while (n >= next) next = ++k <= last ? at[k] : next + at[last] - at[last - 1]; return { k, next, say: say(next) }; }
/** True the very first time that something with this name comes up, and never again: for tips that are said once. */
ZOG.first = key => { const M = db.met = db.met || {}; if (M[key]) return false; M[key] = 1; save(); return true; };
/** A game's own way to pay a coin, like Alphabroth's jar of extra words. */
ZOG.pay = n => { if (G && fun(G.g)) return; db.coins = coins() + n; save(); };
/** Put coins in the purse, and say so. */
const earn = n => { if (!n) return ''; db.coins = coins() + n; return ` <span class="sack paid" role="img" aria-label="${ZOG.many(n, 'coin')} earned">+${n}${COIN}</span>`; };
/** The line about coins under a finished board: what it brought in, and what comes after that on a run. n = what the level pays, run = what far() says. */
function payday(g, lv, n, run) { if (fun(g)) return ''; const w = !run || run.k ? welcome(g, lv) : 0; return earn((run ? run.k : n) + w) + (w ? (run ? run.k : n) ? ` ${w} of them are a welcome from ${g.name}.` : ` A welcome from ${g.name}, for the first one you finish.` : '') + (run ? ` The ${run.k ? 'next' : 'first'} coin comes ${run.say}.` : ''); }
/* A surprise: the die on the home screen opens some game, mostly one you don't play much, and finishing something in it that same day brings extra coins. db.luck = { day, n: how often it paid today, id: the game it landed on, or nothing once it paid }. */
const LUCK = 5, LUCKS = 3, luck = () => { const q = db.luck; return q && q.day === today() ? q : { day: today(), n: 0 }; }, luckLeft = () => luck().n < LUCKS;
/** How much you've played a game. */
const plays = g => { const R = rec(g); return Object.keys(g.levels).reduce((n, lv) => n + doneOf(g, R, lv) + (((R.tally || {})[lv] || [])[1] || 0), 0); };
function surprise(not) {
  const last = lately().slice(0, 2).map(l => l[0]), L = ZOG.games.filter(g => allowed(g) && !fun(g) && g.id !== not && !last.includes(g.id)), W = L.map(g => tried(g) ? 1 / (1 + plays(g) / 3) : 1.5); let k = Math.random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < L.length - 1 && (k -= W[i]) > 0) i++;
  const q = luck(); q.id = L[i].id; db.luck = q; save(); return q.id;
}
/** The extra coins, for the game the die landed on. */
function lucky(g) { const q = luck(); if (q.id !== g.id || q.n >= LUCKS) return ''; q.n++; delete q.id; db.luck = q; return ` Your surprise:${earn(LUCK)}`; }
/** What's written down about the hints on a board: [its number, how many, the last one, where that was]. It's kept apart from the half-played board, so starting over doesn't wipe it. */
const tips = () => { const [B, k] = G.D ? [(G.day === G.D.day ? (G.D.tips || {})[G.day] : (box(G.D, G.day) || {}).tips), G.d] : [G.rec.tips, G.slot], q = B && B[k]; return q && q[0] === G.p.num ? q : [G.p.num, 0, 0, 0]; };
const tipped = q => { if (G.D && G.day !== G.D.day) { const S = box(G.D, G.day); if (S) (S.tips = S.tips || {})[G.d] = q; } else if (G.D) { const T = G.D.tips = G.D.tips || {}; (T[G.day] = T[G.day] || {})[G.d] = q; } else (G.rec.tips = G.rec.tips || {})[G.slot] = q; };
/** Does this hint help you on? Being told to wait is free, and so is the way back out of a dead end. */
const helps = h => !!h && !h.lost && !h.back && h.label !== 'Start over' && (!!h.act || h.m !== undefined || h.k !== undefined);
/** Can you undo in this game? */
const undoable = g => !g.noUndo && !g.noBack && Object.keys(g.levels).some(lv => !runs(g, lv) && !g.levels[lv].noUndo);
/** What an undo costs, on any level and in the daily trials too. Only lessons don't charge for it. */
const backPrice = () => G.g.levels[G.lv].track ? 0 : learning(G.g) ? UNDO : FUN.undo;
/** The prices on the Hint and Undo buttons. */
function tag() { const back = backPrice(), u = back ? back + COIN : 'free'; for (const q of $('play').querySelectorAll('.undoes')) if (q.dataset.t !== u) { q.dataset.t = u; q.innerHTML = u; q.closest('button').setAttribute('aria-label', back ? `Undo, costs ${ZOG.many(back, 'coin')}` : 'Undo, free here'); }
  const left = 1 - Math.min(1, tips()[1]), cost = price(G.g, G.lv, G.p.num), t = G.D ? left + ' left' : cost ? cost + COIN : 'free'; for (const q of $('play').querySelectorAll('.cost:not(.undoes)')) if (q.dataset.t !== t) { q.dataset.t = t; q.innerHTML = t; q.closest('button').setAttribute('aria-label', G.D ? `Hint, ${left} left` : t === 'free' ? 'Hint, free here' : `Hint, costs ${ZOG.many(cost, 'coin')}`); } }
/** What's in the purse, small, under the clock. On a run that pays by how far it gets, it's what the run has brought in so far. */
let brought = 0;
function pocket() {
  const { g, lv, p, s, D } = G, q = $('pocket'), run = !D && !G.pair && !fun(g) && far(g, p, s), total = !D && !$('hint').hidden || !$('undo').hidden || !D && !!$('play').querySelector('.pens .cost,.baatip .cost'), t = `${total ? told() : ''}${run && (run.k || !total) ? `${total ? ' ' : ''}+${run.k}` : ''}`; q.hidden = !t; q.disabled = !total; if (!t || q.dataset.t === t) return;
  q.dataset.t = t; q.innerHTML = `${t}${COIN}`; q.setAttribute('aria-label', [total && `You have ${ZOG.many(coins(), 'coin')}`, run && `${ZOG.many(run.k, 'coin')} from this run`].filter(Boolean).join(', ')); if (run && run.k > brought && !G.won) { ZOG.noise('coin', .6); q.classList.remove('up'); void q.offsetWidth; q.classList.add('up'); } brought = run ? run.k : 0;
}
function askHint() {
  if (!G || G.won) return; const h = G.g.hint(G.p, G.s, G); G.say = null; const tell = (text, more) => { G.hint = null; G.say = { text, ...more }; draw(); };
  const cost = G.D ? 0 : price(G.g, G.lv, G.p.num);
  if (helps(h) && !G.g.levels[G.lv].track) {
    const q = tips(), is = [sum(JSON.stringify(h, (k, v) => k === 'at' || k === 'then' || k === 'spot' ? undefined : v)), // where and what, but not when
       sum(JSON.stringify(G.s))], bit = G.D ? 1 : 2;
    if (q[2] !== is[0] && q[3] !== is[1]) { // looking at the same hint again is free too
      if (h.nudge && G.nudged !== is[1]) { G.nudged = is[1]; G.hint = { ...h.nudge, label: cost ? `Show me where, ${ZOG.many(cost, 'coin')}` : 'Show me where', go: askHint }; draw(); return; } // the first push only says where to look, and it's free
      if (G.D && q[1]) return tell('That was the one hint for this trial. You\'ve got this!');
      if (coins() < cost) return tell(`A hint costs ${ZOG.many(cost, 'coin')} here, and you have ${coins() || 'none'}. Some coins are yours for sure, hints or not.`, { label: 'Where are they?', go: () => go({ stats: 1, sure: 1 }) });
      if ((G.D || cost) && !((db.told || 0) & bit)) return tell(G.D ? `Every daily trial comes with one hint. Win all three without any and you get ${SPOTLESS} extra coins.` : `A hint costs ${ZOG.many(cost, 'coin')} here. You have ${told()}, and finishing things without hints earns you more.`, { label: 'Show the hint', go: () => { db.told = (db.told || 0) | bit; askHint(); } }); // only the first time
      if (cost) db.coins = coins() - cost; tipped([G.p.num, q[1] + 1, ...is]); if (paced()) G.beat.h.push(slice()); save();
    }
  }
  G.hint = h; draw(); if (h && h.lost) rescue();
}
/** Do what the hint says. The next hint is a new one, even when it says the same thing. */
function follow(act) { const q = tips(); if (q[1]) tipped([q[0], q[1], 0, q[3]]); commit(act); }

/* ---------- Daily trials: three games a day, the same ones on every device, chosen by the date alone ---------- */
const DAILY = ['emberlot', 'tallymark', 'tumbledye', 'marshwalk', 'foglight', 'rootwork', 'molehush', 'vaultword', 'skyspell', 'stitchery', 'tombstack', 'slimeslide', 'gravegulp', 'hordeline', 'hauntback',
  'numbskull', 'alphabroth', 'suitcase', 'wordkin', 'cardigan', 'wafflock', 'toadstool', 'shellmates', 'batwatch', 'belltoll', 'brewswitch', 'crumbguard', 'bobblebrawl', 'fizzbluff', 'tugpin', 'knightsum', 'quackrush', 'dampduke', 'fixflop', 'finmunch', 'honkout', 'digsplash', 'snowvolley', 'dinomerge', 'bumpiter', 'bubblyak', 'benchfeud', 'screwloose', 'quillpop', 'tailspin', 'llamaslam', 'pocketopus', 'breadroll', 'armadodge', 'flapjackal', 'routerunner', 'javalanche', 'snipmunk', 'souperball', 'hippocopter', 'flingdom', 'slothquake', 'cabbage', 'spider', 'congaroo', 'pigpenny', 'crabacus', 'guesstimoose', 'addergator', 'pearweight', 'timestable', 'biggerbite', 'sumflower', 'kittenbox', 'tenants', 'foldilocks', 'shatterpillar', 'swapossum', 'tiltapia', 'reelephant', 'raccoonival', 'baarricade', 'catchameleon', 'trapdormouse', 'jackpotamus', 'crosswarthog', 'shedgehog', 'purramid', 'parrotdice', 'crackatoo', 'rookery', 'spellephant', 'alpacards', 'pairanha', 'lettuceguess', 'ladderbug', 'cryptoad', 'hideandsink', 'hartbreak', 'dominoceros', 'rummynant', 'cribbit', 'jumblebee', 'bicepanda', 'paddlepus', 'puckupine', 'moovaders', 'meteorca', 'jaywalk', 'swarmadillo', 'cubunny', 'gopherit', 'steadyteddy', 'wombomb', 'newtron', 'barkeep', 'cupybara', 'triviper', 'flagmingo', 'quizzard', 'spinguin', 'turtillery', 'rummarmot']; // Only add to the end. Every game but Noggin Fair, where there's nothing to win.
const STEPS = ['easy', 'medium', 'hard'], ALIKE = [['numbskull', 'tallymark', 'pigpenny', 'biggerbite', 'sumflower'], ['kittenbox', 'tenants'], ['tombstack', 'suitcase', 'cardigan', 'spider', 'purramid', 'alpacards'], ['crosswarthog', 'spellephant', 'alphabroth', 'jumblebee'], ['vaultword', 'lettuceguess', 'ladderbug', 'cryptoad'], ['shedgehog', 'hartbreak', 'rummynant', 'cribbit']]; // too alike for one day
/* Each era deals its own set of games, so new games can join from a set day without changing the days before it. That day is a week or two after the release, so most people have the new version by then. While an era hasn't started yet, more games can still go into it. n = how many of DAILY are in, from = its first day (count from 1970), mix = never three action games in a day, or two that are alike. */
const DEALT = {}, ERAS = [{ n: 14, from: 20804 }, { n: 58, from: 20815, mix: true }, { n: 59, from: 20822, mix: true }, { n: 118, from: 20829, mix: true }];
/** One round of dealing, from three shuffled decks: random, but every game turns up three times, never twice in a day or two days running. */
function deal(e, f) {
  const E = ERAS[e], key = e + '.' + f; if (DEALT[key]) return DEALT[key];
  const n = E.n, day = E.from + f * n, r = ZOG.rng((e ? day : day / n) * 7919 + 29), all = []; if (e || f > 0) for (let q = 0; q < f; q++) deal(e, q); // each round follows on from the one before
  const before = f > 0 ? deal(e, f - 1).slice(-3) : e ? drawn(E.from - 1) : [];
  const fine = a => a.every((id, i) => { const d = Math.floor(i / 3), from = (d - 1) * 3; return !a.slice(Math.max(0, from), i).includes(id) && (d || !before.includes(id)) && (!E.mix || i % 3 < 2 || mixed(a.slice(i - 2, i + 1))); });
  while (all.length < n * 3) { const deck = ZOG.shuffle(r, DAILY.slice(0, n)), last = all.slice(-5); if (!deck.slice(0, 4).some(id => last.includes(id)) && fine([...all, ...deck])) all.push(...deck); }
  return DEALT[key] = all;
}
const mixed = L => !L.every(id => ZOG.get(id).arcade) && !ALIKE.some(A => L.filter(id => A.includes(id)).length > 1);
/** The names of a day's three games, the way everyone gets them. */
function drawn(day) {
  let e = ERAS.length - 1; while (e && day < ERAS[e].from) e--; const { n, from } = ERAS[e], f = Math.floor((day - from) / n), at = (day - from - f * n) * 3;
  return deal(e, f).slice(at, at + 3);
}
/** What was swapped on a day: got = { 0: the game that came in for the first trial }, gone = the ones that were sent away. Only today's are kept. */
const swaps = day => { const q = db.daily && db.daily.swap; return q && q.day === day ? q : { day, got: {}, gone: [] }; };
/** A day's three trials, with your swaps in. A game without the usual levels says which ones to use, and what they're called: trial = { easy: [level, kind], ... }. */
const picks = day => drawn(day).map((id, i) => { const g = ZOG.get(swaps(day).got[i]) || ZOG.get(id), [lv, kind] = g.trial && g.trial[STEPS[i]] || [STEPS[i], g.kind]; return { g, lv, kind }; });
const today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** Today's record. log holds each day's three results: seconds, -1 for a miss, or null. */
function daily() {
  const D = db.daily = db.daily || { log: {}, best: 0 }, day = today(), draw = day < ERAS[1].from ? 2 : drawn(day).join(); // 2 is what the first draw was saved as
  if (D.day !== day || D.draw !== draw) { D.day = day; D.draw = draw; D.games = {}; D.boards = {}; D.tips = {}; } // the draw also changes when an update brings new games. What you've won today stays won.
  D.log[day] = D.log[day] || [null, null, null];
  D.back = D.back || {}; for (const k in D.back) if (+k < day - WEEK || +k >= day) delete D.back[k]; // a day you paid to go back to stays open while it's still in the last week
  return D;
}
const solved = L => (L || []).filter(v => v !== null && v >= 0).length;
function streak(D, day = today()) { let n = 0, d = solved(D.log[day]) ? day : day - 1; while (solved(D.log[d])) { n++; d--; } return n; }
function dailyBoard(D, i, day = D.day) {
  const S = box(D, day), { g, lv } = picks(day)[i], b = S.boards[i], k = 'daily' + day + i + g.id;
  if (b && fresh(g, b)) return Promise.resolve(b);
  delete S.games[i];
  return making[k] = making[k] || ZOG.generate(g, lv, 1e6 + day, () => rush && rush !== 'daily' + day + i).then(p => { delete making[k]; if (box(D, day) === S && picks(day)[i].g === g) { S.boards[i] = p; save(); } return p; }); // it may have been swapped in the meantime
}
/* ---------- Going back: a day from the last week can be played for BACK_COST coins for each day back. Its wins count like any day's, so they can mend a streak ---------- */
const WEEK = 7, BACK_COST = 100;
/** Where a day's half-played games and boards are kept: today's on D itself, and a day you paid to go back to in D.back. */
const box = (D, day) => day === D.day ? D : D.back && D.back[day];
const backCost = (D, day) => (D.day - day) * BACK_COST;
const openDay = (D, day) => { const L = D.log[day]; return day < D.day && day >= D.day - WEEK && day >= ERAS[0].from && (!L || L.includes(null)); };
/** Asks which earlier day to go back to, or, with a day, whether to pay for it. */
function backCard(D, day) {
  const d = $('card'), can = k => coins() >= backCost(D, k), left = k => { const L = D.log[k]; return L ? L.filter(v => v === null).length : 3; }, when = k => DATE(k, { weekday: 'long', month: 'long', day: 'numeric' });
  const one = day !== undefined && !box(D, day);
  if (one) d.innerHTML = `<h2 id="cardname">${can(day) ? `Play ${DATE(day, { month: 'long', day: 'numeric' })}?` : 'Not enough coins yet'}</h2><p>${when(day)} was ${ZOG.many(D.day - day, 'day')} ago, so going back costs ${backCost(D, day)} coins. You have ${coins() || 'none'}. ${can(day) ? `You get that day's ${left(day) === 3 ? 'three trials' : left(day) === 1 ? 'last trial' : left(day) + ' trials that are left'}, and what you win counts for its crown and your streak.` : 'Finishing games without hints earns coins.'}</p><div class="row">${can(day) ? `<button class="go" data-pay="${day}">Pay ${backCost(D, day)} coins</button>` : ''}<button class="text">Not now</button>${sack()}</div>`;
  else { const L = ZOG.range(WEEK).map(k => D.day - 1 - k).filter(k => openDay(D, k)); d.innerHTML = `<h2 id="cardname">Play an earlier day</h2><p>Any day from the last week can be played. It costs ${BACK_COST} coins for each day back, and you have ${coins() || 'none'}. Its wins count for that day's crown and your streak.</p><div class="trades">${L.map(k => `<button class="key" data-day="${k}"${box(D, k) || can(k) ? '' : ' disabled'}><b>${DATE(k, { weekday: 'short', month: 'short', day: 'numeric' })}</b><small>${box(D, k) ? 'Already paid' : backCost(D, k) + ' coins'}, ${left(k) === 3 ? 'not played' : left(k) + ' left'}</small></button>`).join('')}</div><div class="row"><button class="text">Not now</button>${sack()}</div>`; }
  d.onclick = e => {
    const b = e.target.closest('button'); if (e.target === d || b && b.matches('.text')) return d.close(); if (!b || b.disabled) return;
    if (b.dataset.pay) { const k = +b.dataset.pay; d.close(); if (today() !== D.day || !openDay(D, k) || box(D, k) || coins() < backCost(D, k)) return show({ daily: 1 }); db.coins = coins() - backCost(D, k); D.back[k] = { games: {}, boards: {}, tips: {} }; D.log[k] = D.log[k] || [null, null, null]; save(); ZOG.noise('coin', .6); return go({ daily: 1, day: k }); }
    if (b.dataset.day) { const k = +b.dataset.day; if (box(D, k)) { d.close(); return go({ daily: 1, day: k }); } return backCard(D, k); }
  };
  d.onclose = null; if (!d.open) d.showModal(); d.scrollTop = 0;
}
/* For TRADE coins, a trial you haven't finished makes way for a random other game, just as hard. It goes with the other two like any trial does, and it isn't one of yesterday's or tomorrow's, or one you've sent away today. */
const TRADE = 100;
function trade(D, i) {
  const day = D.day, q = swaps(day), P = picks(day), old = P[i].g, rest = P.filter((_, k) => k !== i).map(t => t.g.id), seen = [day - 1, day, day + 1].flatMap(drawn).concat(q.gone, rest, old.id);
  const pool = DAILY.filter(id => id !== old.id && !rest.includes(id)), unseen = pool.filter(id => !seen.includes(id)), good = unseen.filter(id => mixed([...rest, id])), id = ZOG.pick(Math.random, [good, unseen, pool].find(L => L.length));
  db.coins = coins() - TRADE; D.swap = { day, got: { ...q.got, [i]: id }, gone: [...q.gone, old.id] };
  delete D.games[i]; delete D.boards[i]; if (D.tips && D.tips[day]) delete D.tips[day][i]; save(); return [old, ZOG.get(id)]; // a new game, so it has its own hint
}
/** Asks which of today's games has to go. */
function tradeCard(D) {
  const d = $('card'), P = picks(D.day), open = () => [0, 1, 2].filter(i => D.log[D.day][i] === null), can = coins() >= TRADE;
  d.innerHTML = `<h2 id="cardname">${can ? 'Which one should go?' : 'Not enough coins yet'}</h2><p>${can ? `For ${TRADE} coins, a random other game takes its place. It's just as hard, and it counts for your crown.` : `Swapping one of today's games for a random other one costs ${TRADE} coins, and you have ${coins() || 'none'}. Finishing games without hints earns coins, and some are yours for sure.`}</p>${can ? `<div class="trades">${open().map(i => `<button class="key" data-i="${i}"><b>${P[i].g.name}</b><small>${P[i].g.levels[P[i].lv].name}${D.games[i] ? ', and you\'ve already started it' : ''}</small></button>`).join('')}</div>` : '<button class="go">Where are they?</button>'}<div class="row"><button class="text">${can ? 'Keep them all' : 'Not now'}</button>${sack()}</div>`;
  d.onclick = e => {
    const b = e.target.closest('button'); if (e.target === d || b && b.matches('.text')) return d.close(); if (!b) return; d.close(); if (b.matches('.go')) return go({ stats: 1, sure: 1 });
    const i = +b.dataset.i; if (today() !== D.day || !open().includes(i) || coins() < TRADE) return show({ daily: 1 }); const [out, came] = trade(D, i); ZOG.noise('coin', .6); dailyPage(); $('traded').textContent = `${out.name} is out, and ${came.name} is in. Have fun!`; const now = $('three').children[i]; if (!ZOG.still()) now.classList.add('dealt');
  };
  d.onclose = null; d.showModal(); d.scrollTop = 0;
}
const DATE = (day, o) => new Date(day * 864e5).toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o));
const days = n => `${n}-day streak`;
/* Crowns: rusty for one trial, silver for two, golden for all three. */
const CROWNS = ['No crown', 'Rusty crown', 'Silver crown', 'Golden crown'];
const crown = (n, w = 40) => `<svg class="crown c${n}" viewBox="0 0 40 32" width="${w}" height="${w * .8}" role="img" aria-label="${CROWNS[n]}">${[
  '<path d="M5 26V11l8 6 7-11 7 11 8-6v15z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-dasharray="4 3.5" opacity=".6"/>',
  '<path d="M5 28V11l8 7 7-10 4 6-2 4 5 0 8-7v17z" fill="#c4683a"/><path d="M5 23h30v5H5z" fill="#8f4526"/><path d="M10 19h3v2h-3zM26 20h4v2h-4zM17 14h3v3h-3z" fill="#8f4526"/>',
  '<path d="M5 28V11l8 6 7-11 7 11 8-6v17z" fill="#ccd6e0"/><path d="M5 22.500h30V28H5z" fill="#8f9dac"/><circle cx="5" cy="9" r="2.5" fill="#ccd6e0"/><circle cx="20" cy="4.5" r="2.5" fill="#ccd6e0"/><circle cx="35" cy="9" r="2.5" fill="#ccd6e0"/><circle cx="20" cy="25.2" r="1.8" fill="#fff"/>',
  '<path d="M4 28L2 9l8 7 4-12 6 9 6-9 4 12 8-7-2 19z" fill="#ffc93c"/><path d="M3.5 22.500h33L36 28H4z" fill="#d98e0f"/><circle cx="2.5" cy="8" r="2.3" fill="#ffe38a"/><circle cx="14" cy="3.5" r="2.5" fill="#ffe38a"/><circle cx="26" cy="3.5" r="2.5" fill="#ffe38a"/><circle cx="37.5" cy="8" r="2.3" fill="#ffe38a"/><circle cx="20" cy="25.2" r="2.2" fill="#e0315a"/><circle cx="11" cy="25.2" r="1.7" fill="#3fb6a8"/><circle cx="29" cy="25.2" r="1.7" fill="#3fb6a8"/>'][n]}</svg>`;
const golden = () => !!db.daily && Object.values(db.daily.log).some(L => solved(L) === 3);
function todayCard() {
  const D = daily(), L = D.log[D.day], n = streak(D), left = L.filter(v => v === null).length, got = solved(L);
  $('today').innerHTML = `<span class="page"><small>${DATE(D.day, { month: 'short' })}</small>${DATE(D.day, { day: 'numeric' })}</span><span class="say">Daily trials<small>${n ? days(n) + '. ' : ''}${got === 3 ? 'Golden crown won!' : !left ? 'All done for today' : got ? left + ' left today' : 'Win today\'s crown'}</small></span>${crown(got, 50)}`;
  $('today').onclick = () => go({ daily: 1 });
}
function dailyPage(back) {
  const D = daily(), day = back !== undefined && box(D, back) && back !== D.day ? back : D.day, past = day !== D.day, L = D.log[day], n = streak(D), P = picks(day), got = solved(L), left = L.filter(v => v === null).length;
  if (back !== undefined && !past) history.replaceState({ daily: 1 }, ''); // a day that's no longer open shows today
  $('dailyname').textContent = past ? DATE(day, { weekday: 'long', month: 'short', day: 'numeric' }) : 'Daily trials';
  $('streak').innerHTML = `<div class="ladder">${[1, 2, 3].map(k => `<span class="${got >= k ? 'got' : ''}">${crown(k, 64)}<b>${['', 'Rusty', 'Silver', 'Golden'][k]}</b><small>${k} ${k > 1 ? 'trials' : 'trial'}</small></span>`).join('')}</div><h1>${got ? CROWNS[got] + (got === 3 ? '!' : '') : 'Win a crown'}</h1><p>${past ? got === 3 ? `All three of ${DATE(day, { month: 'long', day: 'numeric' })}'s trials won.` : !left ? `All done for ${DATE(day, { month: 'long', day: 'numeric' })}.` : `You went back to ${DATE(day, { month: 'long', day: 'numeric' })}. Each trial you win upgrades that day's crown.` : got === 3 ? 'All three trials won. See you tomorrow!' : !left ? 'All done for today. New trials arrive at midnight.' : got ? `Win ${left === 1 ? 'the last trial' : 'more trials'} for a better crown.` : "Each of today's trials you win upgrades your crown."}</p>${L.some(v => v !== null) ? `<button class="key" id="brag">Copy ${past ? 'this day\'s' : 'today\'s'} result</button><p id="bragged" aria-live="polite"></p>` : ''}`;
  if ($('brag')) $('brag').onclick = () => brag(D, P, day);
  $('three').innerHTML = '';
  const S = box(D, day);
  P.forEach(({ g, lv, kind }, i) => {
    const b = document.createElement('button'), v = L[i];
    b.className = 'pick'; b.style.background = g.theme.rise; b.style.color = g.theme.text; b.disabled = v !== null;
    b.innerHTML = `${art(g)}<span>${g.name}<small>${g.levels[lv].name} · ${kind}</small>${v === null && !tried(g) ? '<i>New to you</i>' : ''}</span><em>${v === null ? S.games[i] ? 'Continue' : 'Play' : v < 0 ? 'Missed' : g.noTime ? 'Won' : 'Won ' + time(v)}</em>`;
    b.onclick = () => { if (today() !== D.day || !box(D, day)) show({ daily: 1 }); else go(past ? { id: g.id, lv, d: i, day } : { id: g.id, lv, d: i }); };
    $('three').append(b);
  });
  $('trade').hidden = past || !left; $('trade').innerHTML = `Swap a game<span class="cost">${TRADE}${COIN}</span>`; $('trade').setAttribute('aria-label', `Swap one of today's games, costs ${TRADE} coins`); $('trade').onclick = () => { if (today() !== D.day) show({ daily: 1 }); else tradeCard(D); }; $('traded').textContent = '';
  const earlier = ZOG.range(WEEK).some(k => openDay(D, D.day - 1 - k));
  $('goback').hidden = past || !earlier; $('goback').innerHTML = `Play an earlier day<span class="cost">${BACK_COST}${COIN}</span>`; $('goback').setAttribute('aria-label', `Play an earlier day, costs ${BACK_COST} coins for each day back`); $('goback').onclick = () => { if (today() !== D.day) show({ daily: 1 }); else backCard(D); };
  $('today2').hidden = !past; $('today2').onclick = () => history.back();
  $('dailynote').textContent = past ? `${DATE(day, { weekday: 'long', month: 'long', day: 'numeric' })}. These are that day's three games. Each comes with one hint, and what you win counts for that day's crown and your streak.` : `${DATE(D.day, { weekday: 'long', month: 'long', day: 'numeric' })}. Three random games a day, the same for everyone until you swap one. New ones arrive at midnight. Each comes with one hint, and winning all three without any earns ${SPOTLESS} extra coins. Missed a day? You can go back up to a week for ${BACK_COST} coins a day.`;
  calendar(D);
  const all = Object.values(D.log).map(solved), games = ZOG.games.filter(tried).length;
  $('hoard').innerHTML = `<h2>Your hoard</h2><div class="ladder">${[1, 2, 3].map(k => `<span class="got">${crown(k, 40)}<b>${all.filter(v => v === k).length}</b></span>`).join('')}</div><p>${n ? `${days(n)}. ` : ''}Longest streak: ${Math.max(D.best, n)} ${Math.max(D.best, n) === 1 ? 'day' : 'days'}. Games tried: ${games} of ${ZOG.games.length}.</p>`;
  (async () => { for (const i of [0, 1, 2]) if (L[i] === null) await dailyBoard(D, i, day); })();
}
/* ---------- Results to paste in a message, drawn in little squares. Nothing in them gives an answer away ---------- */
/* A trial or a daily puzzle remembers how busy you were as it went: beat = { t: seconds so far, w: seconds in a slice, n: how much was pressed in each slice, h: the slices with a hint }. */
const paced = () => !!G && !G.won && !!(G.D || G.g.levels[G.lv].daily), slice = () => Math.floor(G.beat.t / G.beat.w); let beaten = 0;
function beat(e) { if (!paced() || G.rest || e.type !== 'keydown' && !(e.target.closest && e.target.closest('#board,#pad') && (e.type === 'pointerdown' || e.buttons)) || Date.now() - beaten < 110) return; beaten = Date.now(); const i = slice(), { n } = G.beat; while (n.length <= i) n.push(0); n[i]++; }
for (const k of ['pointerdown', 'pointermove', 'keydown']) addEventListener(k, beat, { capture: true, passive: true });
/** One more second. Once there are 40 slices they're put together two by two, so a long think takes no more room. */
function second() { const b = G.beat; if (++b.t < b.w * 40) return; b.n = ZOG.range(Math.ceil(b.n.length / 2)).map(i => b.n[2 * i] + (b.n[2 * i + 1] || 0)); b.h = b.h.map(i => i >> 1); b.w *= 2; }
/** The whole game in k steps: 0 = slow, 1 = steady, 2 = quick, all next to your own pace in this game, and h = a hint. */
function pace(b, k) {
  const T = Math.max(b.t, 1), rate = ZOG.range(k).map(j => { const from = T * j / k, to = T * (j + 1) / k; return b.n.reduce((a, n, i) => { const x = i * b.w, y = Math.min(T, x + b.w); return y > x ? a + n * Math.max(0, Math.min(to, y) - Math.max(from, x)) / (y - x) : a; }, 0); }), mean = rate.reduce((a, v) => a + v, 0) / k;
  const L = rate.map(v => mean ? v < mean * .6 ? 0 : v > mean * 1.25 ? 2 : 1 : 1); for (const i of b.h) L[Math.min(k - 1, Math.floor((i + .5) * b.w / T * k))] = 'h'; return L.join('');
}
const HEAT = { 0: '\u{1F7E6}', 1: '\u{1F7EA}', 2: '\u{1F7E5}', h: '\u{1F4A1}' }, heat = q => [...q].map(c => HEAT[c]).join(''), BOOM = '\u{1F4A5}', DARK = '\u2B1B';
/** Today's trials: a crown with a point for each trial you won, a diamond where you needed no hint, and under it how each game went. */
function bragging(D, P, day = D.day) {
  const B = box(D, day) || {}, L = D.log[day], got = solved(L), S = B.pace && B.pace.day === day ? B.pace : {}, T = (day === D.day ? (D.tips || {})[day] : B.tips) || {}, n = streak(D), [tip, band] = [[DARK, DARK], ['\u{1F7E4}', '\u{1F7EB}'], ['\u26AA', '\u2B1C'], ['\u{1F7E1}', '\u{1F7E8}']][got];
  return [`ZOG daily trials, ${DATE(day, { month: 'long', day: 'numeric' })}`, ...got ? [L.map((v, i) => v === null || v < 0 ? DARK : T[i] && T[i][1] ? tip : '\u{1F48E}').join(DARK), `${band.repeat(5)} ${CROWNS[got]}${got === 3 ? '!' : ''}`] : [],
    ...P.map(({ g }, i) => { const v = L[i], q = S[i]; return `${v === null ? DARK.repeat(5) : v < 0 ? heat((q || '1111').slice(0, 4)) + BOOM : heat(q || '11111')} ${g.name}${swaps(day).got[i] ? ' (swapped in)' : ''}${v === null ? '' : v < 0 ? ', missed' : g.noTime ? '' : ' ' + time(v)}`; }), ...got && n > 1 && day === D.day ? [`\u{1F525} ${ZOG.many(n, 'day')} in a row`] : [], 'zog.zombeatzmedia.com'].join('\n');
}
async function brag(D, P, day) {
  const text = bragging(D, P, day), ok = await copied(text); $('bragged').innerHTML = `${ok ? 'Copied! Paste it in a message to challenge a friend.' : 'This device didn\'t let ZOG copy it.'}<pre></pre><small>Blue is slow thinking, red is a quick run, and a diamond is a win without a hint.</small>`; $('bragged').querySelector('pre').textContent = text;
}
/** A daily puzzle's result as text: how it went, but not the answer. Some games draw their own squares. */
function share(g, p, s, good, secs, hints) {
  const own = g.share && g.share(p, s, good, time(secs)), D = rec(g).days || {}, q = pace(G.beat, 8), strip = good ? heat(q) : heat(q.slice(0, 7)) + BOOM; let n = 0; while (D[p.num - n] > 0) n++;
  return [`ZOG ${g.name}, ${DATE(p.num, { month: 'long', day: 'numeric' })}`, ...own && /[\u2B1B\u2B1C]|\uD83D[\uDFE5-\uDFEB]/.test(own) ? [] : [strip], own || (good ? `Solved in ${time(secs)}${hints ? `, with ${ZOG.many(hints, 'hint')}` : ' without hints'}` : 'Not solved this time'), ...n > 1 ? [`\u{1F525} ${ZOG.many(n, 'day')} in a row`] : [], 'zog.zombeatzmedia.com'].join('\n');
}
const pass1 = async (b, text) => { b.textContent = await copied(text) ? 'Copied!' : 'It couldn\'t be copied'; };
/** Put some text where it can be pasted. Says whether that worked. */
async function copied(text) {
  let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { /* not allowed here, so copy it the old way */ }
  if (!ok) { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (e) { /* no way to copy */ } t.remove(); }
  return ok;
}
/** One month, one square for each day. back = how many months ago, M = { day: today, start: the first day to go back to, mark(day) = what to show on it, or '', miss(day) = whether it was played and missed, tell(day) = the same in words, say(days marked, days in the month), play(day) = open that day's puzzle }. */
function monthly(box, M, back = 0) {
  const now = new Date(M.day * 864e5), first = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1) / 864e5, next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back + 1, 1) / 864e5; let won = 0;
  const cell = (d, other) => { const m = M.mark(d), no = !m && !!M.miss && M.miss(d); if (m && !other) won++; const tag = M.play && (M.can ? M.can(d) : !m && !no && d <= M.day && d >= M.start) ? 'button' : 'span'; return `<${tag} data-day="${d}" class="${d === M.day ? 'now' : ''}${d > M.day ? ' later' : ''}${m ? ' won' : no ? ' miss' : ''}${other ? ' other' : ''}" aria-label="${DATE(d, { month: 'long', day: 'numeric' })}: ${M.tell(d)}">${new Date(d * 864e5).getUTCDate()}${m}</${tag}>`; };
  const lead = new Date(first * 864e5).getUTCDay(), cells = ZOG.range(lead).map(k => cell(first - lead + k, true)).join('') + ZOG.range(next - first).map(k => cell(first + k)).join(''); // the first week starts with the end of the month before, so a new month doesn't look empty
  box.innerHTML = `<div class="bar"><button class="text" aria-label="Month before" ${M.start < first ? '' : 'disabled'}>Earlier</button><h2>${DATE(first, { month: 'long', year: 'numeric' })}</h2><button class="text" aria-label="Month after" ${back ? '' : 'disabled'}>Later</button></div>
    <div class="cal">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<b>${d}</b>`).join('')}${cells}</div><p>${M.say(won, next - first)}</p>`;
  if (M.play) box.querySelector('.cal').onclick = e => { const b = e.target.closest('button'); if (b) M.play(+b.dataset.day); };
  const [older, newer] = box.querySelectorAll('.bar button'); older.onclick = () => monthly(box, M, back + 1); newer.onclick = () => monthly(box, M, back - 1);
}
/** The crowns won in the daily trials. */
function calendar(D) {
  const played = Object.keys(D.log).map(Number).filter(d => D.log[d].some(v => v !== null));
  monthly($('month'), { day: D.day, start: Math.min(D.day, ...played), can: d => openDay(D, d), play: d => box(D, d) ? go({ daily: 1, day: d }) : backCard(D, d), mark: d => solved(D.log[d]) ? crown(solved(D.log[d]), 30) : '', tell: d => CROWNS[solved(D.log[d])], say: n => n ? `${n} ${n === 1 ? 'day' : 'days'} with a crown this month.` : 'No crowns this month yet.' });
}

/* ---------- Moving progress to another device, as a code to copy and paste ---------- */
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
/** Everything worth keeping. Boards nobody has started are left out, since they can be made again. */
async function pack() {
  const D = JSON.parse(JSON.stringify(db)); for (const R of Object.values(D.g)) for (const lv of Object.keys(R.boards || {})) if (!(R.games || {})[lv]) delete R.boards[lv];
  const last = (D.last || []).map(q => q.join()); for (const [id, R] of Object.entries(D.g)) for (const [k, q] of Object.entries(R.games || {})) if (q && !last.includes([id, k].join())) delete q.h; // the moves behind them would make the code very long, so only the four boards played last keep theirs
  const raw = new TextEncoder().encode(JSON.stringify(D)), small = window.CompressionStream ? await through(raw, new CompressionStream('deflate')) : raw; let t = ''; for (let i = 0; i < small.length; i += 8192) t += String.fromCharCode(...small.subarray(i, i + 8192));
  return (small === raw ? 'ZOG0.' : 'ZOG1.') + btoa(t);
}
async function unpack(code) {
  const [, kind, body] = code.replace(/\s/g, '').match(/ZOG([01])\.([A-Za-z0-9+/]+=*)/), small = Uint8Array.from(atob(body), c => c.charCodeAt(0)), text = new TextDecoder().decode(kind === '1' ? await through(small, new DecompressionStream('deflate')) : small), D = JSON.parse(text);
  const plain = o => !!o && typeof o === 'object' && !Array.isArray(o); if (/[<>]/.test(text) || !plain(D.g) || !plain(D.opt) || !Object.values(D.g).every(R => plain(R) && ['num', 'best', 'games', 'boards'].every(k => plain(R[k])))) throw 0; return D; // a save never has < or > in it
}
{
  const say = t => { $('moved').textContent = t; }; let sure = '';
  $('carry').onclick = () => { $('code').value = ''; say(''); sure = ''; go({ keep: 1 }); };
  $('copy').onclick = async () => {
    const code = await pack(); let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { /* not allowed here, so copy it the old way */ }
    if (!ok) { $('code').value = code; $('code').select(); ok = document.execCommand('copy'); if (ok) $('code').value = ''; }
    say(ok ? 'Copied! Paste it somewhere safe, like a note or a message to yourself. Later, paste it here and tap Load it.' : 'It couldn\'t be copied by itself, so your code is in the box above. Hold it, then pick Select all and Copy.');
  };
  $('code').oninput = () => { sure = ''; say(''); };
  $('paste').onclick = async () => { // the app has a way of its own, as pages inside apps aren't allowed to look at what's been copied
    let t = null; try { t = window.ZogApp && ZogApp.paste ? ZogApp.paste() : await navigator.clipboard.readText(); } catch (e) { /* not allowed here */ }
    if (typeof t !== 'string') { $('code').focus(); return say('Your browser doesn\'t let ZOG paste by itself. Hold your finger on the box, then pick Paste.'); } if (!t.trim()) return say('There\'s nothing to paste yet. Copy your code first.');
    if (!/ZOG[01]\./.test(t)) return say('What you copied last isn\'t a ZOG code. Tap Copy my code on your other device first, and send it to this one.'); $('code').value = t.trim(); sure = ''; say('Your code is in. Now tap Load it.');
  };
  $('load').onclick = async () => {
    const code = $('code').value; if (!code.trim()) return say('Paste your code in the box first.'); let D; try { D = await unpack(code); } catch (e) { return say('That code doesn\'t work. Make sure you copied all of it.'); }
    if (sure !== code && ZOG.games.some(tried)) { sure = code; return say('This replaces the progress you have on this device. Tap Load it again to go ahead.'); }
    db = D; save(); history.replaceState(null, ''); location.reload();
  };
  /* The website has a new address, and a browser keeps saves apart for each address. So the old one shows the way as soon as the new one answers, and sends the progress along in the link. */
  const OLD = 'zombeatz.github.io', NEW = 'https://zog.zombeatzmedia.com/', sent = location.hash.match(/^#(ZOG[01]\..+)/);
  if (location.hostname === OLD) {
    const look = async () => { if (!$('newhome').hidden || document.hidden) return; try { const r = await fetch(NEW + 'manifest.webmanifest', { cache: 'no-store' }); $('newhome').hidden = !r.ok || (await r.json()).short_name !== 'ZOG'; } catch (e) { /* not there yet, or no connection */ } }; look(); document.addEventListener('visibilitychange', look);
    $('newhome').onclick = async () => { location.href = NEW + '#' + await pack(); };
  }
  ZOG.arrive = async () => { // progress that came along in the link
    if (!sent) return; let D; history.replaceState(null, '', location.pathname); try { D = await unpack(decodeURIComponent(sent[1])); } catch (e) { return; }
    if (!ZOG.games.some(tried)) { db = D; save(); return location.reload(); } go({ keep: 1 }); $('code').value = sure = sent[1]; say('This is your progress from the old address. It replaces the progress you have here. Tap Load it to go ahead.');
  };
}

/* ---------- Moving between screens ---------- */
let nav = 0, G = null, wantTab = null, hubY = {};
history.scrollRestoration = 'manual';
const PAGES = ['hub', 'daily', 'keep', 'mail', 'stats', 'list', 'menu', 'map', 'help', 'play'];
const ROOT = { bg: '#17151f', rise: '#25212f', line: '#3b3548', text: '#f1ede2', dim: '#aca4bd', hot: '#b4e04a', ink: '#17151f' };
function theme(t) {
  for (const k in t) document.documentElement.style.setProperty('--' + k, t[k]);
  let m = document.querySelector('meta[name=theme-color]');
  if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); }
  m.content = t.bg;
  if (window.ZogApp) window.ZogApp.color(t.bg);
}
const go = st => { history.pushState(st, ''); show(st); };
function show(st) {
  if (!$('hub').hidden) hubY[kind] = scrollY; keepBoard();
  leave(); G = null; P = null; letGo(false); nav++; bright(false); $('wait').hidden = true;
  const g = st && ZOG.get(st.id), page = st && st.daily ? 'daily' : st && st.keep ? 'keep' : st && st.mail ? 'mail' : st && st.stats ? 'stats' : st && st.list ? 'list' : !g ? 'hub' : st.help ? 'help' : st.map ? 'map' : st.lv ? 'play' : 'menu';
  theme(g ? look(g) : ROOT);
  ZOG.tilt.stop(); if (page !== 'play') { for (const p of PAGES) $(p).hidden = p !== page; $('board').innerHTML = $('pad').innerHTML = ''; } // an empty board also stops whatever was still moving on it
  if (page === 'hub') { kind = st && st.kind || 'All'; hub(); }
  if (page === 'daily') dailyPage(st.day);
  if ($('card').open) { $('card').onclose = null; $('card').close(); } if (page === 'stats') statsPage();
  if (page === 'mail') mailPage(st.about);
  if (page === 'list') listPage(st.id);
  if (page === 'menu') menu(g);
  if (page === 'map' && st.past) past(g); else if (page === 'map') { map(g, st.lv, wantTab || st.tab || 'Stages'); wantTab = null; }
  if (page === 'help') { $('oops').hidden = !!db.school; $('oops').onclick = () => go({ mail: 1, about: g.id }); $('helpname').textContent = 'How to play ' + g.name; $('rules').innerHTML = [...g.rules, ...(!g.hint ? [] : [`A <b>hint</b> costs ${learning(g) ? PRICE : FUN.hint} coins${Object.values(g.levels).some(L => /easy|quick/i.test(L.name) && !L.little && !L.off) ? `, or ${learning(g) ? 1 : FUN.easy} on Easy` : ''}${Object.values(g.levels).some(L => L.track && !L.solo || L.little) ? `. ${Object.values(g.levels).some(L => L.little && !L.track) ? 'On starter levels' : 'In lessons'} it's free` : ''}. Finishing without hints earns coins. If you're truly stuck, the way back is free.`]), ...(undoable(g) ? [`An <b>undo</b> costs ${ZOG.many(learning(g) ? UNDO : FUN.undo, 'coin')}${Object.values(g.levels).some(L => L.track && !L.solo) ? '. In lessons it\'s free' : ''}.`] : []), ...marks(g), ...(ZOG.mouse() ? [onKeys(g)] : [])].map(r => `<li>${r}</li>`).join(''); }
  if (page === 'play') play(g, st.lv, st.d, st.n, st.day);
  else scrollTo(0, page === 'hub' ? hubY[kind] || 0 : 0);
}
window.onpopstate = e => show(e.state);
document.querySelectorAll('.back').forEach(b => { b.innerHTML = BACK; b.onclick = () => history.back(); });

const live = (g, lv) => { const old = rec(g).games[slot(g, lv, numOf(g, lv))]; return !!old && fresh(g, rec(g).boards[lv]) && suits(g, lv, rec(g).boards[lv]) && old.num === numOf(g, lv); };
const art = g => `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g.art}</svg>`;
/* Kinds of games to show on the home screen. A game can be in more than one. */
/* What's new, last one first: a game that was added, as [id], or something big in a game that was already there, as [id, version, what].
   A game is new until you've played it, and an update shows only in a game you knew already, until you play it again. Neither stays forever: DAYS says how long at most, counted from the day this device got it. db.news = that day for each of them, or 0 once it's over.
   Take the last ones out when the list gets longer than about ten. */
const NEWS = [['flingdom', '9.9', 'A busier beach, and every upgrade says what it does'], ['routerunner', '9.9', 'Pop-ups to duck under from Easy on'], ['rummarmot'], ['turtillery'], ['quizzard'], ['spinguin'], ['triviper'], ['flagmingo'], ['wombomb'], ['newtron'], ['barkeep'], ['cupybara'], ['steadyteddy'], ['gopherit'], ['cubunny'], ['swarmadillo'], ['jaywalk'], ['meteorca'], ['moovaders'], ['puckupine'], ['paddlepus']], DAYS = [21, 14];
const KINDS = { // Math first, so the learning games are easy to find. Math puzzles are only there, and the sudokus on both shelves
  Math: 'numbskull tallymark knightsum quackrush slimeslide finmunch pigpenny crabacus guesstimoose addergator pearweight timestable biggerbite sumflower kittenbox tenants foldilocks',
  Puzzles: 'emberlot numbskull tallymark tumbledye marshwalk foglight rootwork molehush stitchery wafflock toadstool shellmates bubblyak screwloose honkout tugpin dampduke fixflop tailspin breadroll snipmunk souperball swapossum',
  Words: 'spinguin jumblebee crosswarthog spellephant lettuceguess cryptoad ladderbug vaultword alphabroth skyspell wordkin cardigan', Cards: 'spider tombstack suitcase hartbreak purramid alpacards rummynant cribbit shedgehog cardigan', Brain: 'rummarmot quizzard flagmingo triviper rookery hideandsink dominoceros crackatoo pairanha parrotdice benchfeud hauntback batwatch belltoll brewswitch nogginfair jackpotamus',
  Action: 'gravegulp hordeline crumbguard bobblebrawl fizzbluff finmunch quackrush snowvolley dinomerge bumpiter llamaslam pocketopus hippocopter flingdom slothquake cabbage congaroo shatterpillar reelephant raccoonival baarricade catchameleon trapdormouse digsplash bicepanda',
  Arcade: 'turtillery cupybara barkeep newtron wombomb steadyteddy gopherit cubunny swarmadillo jaywalk meteorca moovaders puckupine paddlepus javalanche tiltapia quillpop flapjackal routerunner armadodge', 'Fake ads': 'screwloose wafflock toadstool tugpin knightsum quackrush dampduke fixflop finmunch honkout digsplash snowvolley dinomerge',
  Party: 'turtillery spinguin quizzard raccoonival bobblebrawl bicepanda'
};
/* School mode: only the games that teach something, no daily trials (they deal action games too), no feedback form, and the sounds off to start.
   A teacher turns it on for a class with a link that ends in ?school. The same link with ?school=off, or Leave school mode on the home screen, turns it off. */
const SCHOOL = 'rummarmot spinguin quizzard flagmingo triviper timestable pearweight crabacus pigpenny addergator guesstimoose kittenbox tenants sumflower biggerbite foldilocks numbskull tallymark knightsum finmunch quackrush emberlot marshwalk foglight molehush stitchery rootwork tumbledye fixflop vaultword crosswarthog spellephant lettuceguess cryptoad ladderbug jumblebee alphabroth skyspell wordkin cardigan cribbit rookery crackatoo hauntback batwatch belltoll brewswitch nogginfair breadroll slimeslide souperball snipmunk tugpin cabbage snowvolley fizzbluff'.split(' '), NOT_AT_SCHOOL = ['Action', 'Arcade', 'Fake ads', 'Cards'];
const FAIR = location.search; { const q = new URLSearchParams(FAIR).get('school'); if (q !== null) { const on = q !== 'off'; if (on && !db.school) db.mute = true; db.school = on; save(); history.replaceState(null, '', location.pathname + location.hash); } }
/* A teacher can choose which booths of Noggin Fair are open, and ?school&fair=digits,lights opens only those. db.shut = the ones that are closed. */
{ const q = new URLSearchParams(FAIR || '').get('fair'), all = ZOG.get('nogginfair'); if (q !== null && db.school && all) { const L = Object.keys(all.parts.TESTS), on = q.split(',').filter(k => L.includes(k)); if (on.length) { db.shut = L.filter(k => !on.includes(k)); save(); } } }
ZOG.fair = L => { if (L === null) return !!db.school; if (L) { db.shut = L; save(); } return db.school && db.shut || []; };
ZOG.fairLink = async on => { const home = /^http/.test(location.protocol) && !window.ZogApp ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://zog.zombeatzmedia.com/', t = `${home}?school&fair=${on.join(',')}`; return await copied(t) ? 'Copied! Whoever opens it gets school mode with just these booths.' : t; };
/* Earn your play, for home or for the end of a lesson: the fun games are back in school mode, and coins from the learning games buy time with them. ?school&play=10 turns it on, with the coins that TREAT minutes cost, and play=0 turns it off.
   db.play = the price, and db.fun = the seconds that are left. A game that was already started can always be finished. */
const TREAT = 10, PLAYS = 10; { const q = new URLSearchParams(FAIR || '').get('play'); if (q !== null && db.school) treat(Math.max(0, Math.min(20, parseInt(q, 10) || 0))); }
function treat(n) { db.play = n; if (n && db.coins === undefined) db.coins = 6; save(); } // the purse a new player starts with would buy hours of it
const learns = g => SCHOOL.includes(g.id), fun = g => !!db.school && db.play > 0 && !learns(g), left_ = () => { const m = Math.ceil((db.fun || 0) / 60); return m ? `${ZOG.many(m, 'minute')} left` : ''; };
const allowed = g => !!g && (!db.school || (db.play > 0 || learns(g))), kindsShown = () => Object.keys(KINDS).filter(k => !db.school || db.play > 0 || !NOT_AT_SCHOOL.includes(k));
/** Asks for the coins before a new fun game. What's bought is time, so a run that ends after ten seconds doesn't cost as much as a long one. */
function toll(g, then) {
  const d = $('card'), n = db.play, can = coins() >= n, off = () => { d.onclose = null; if (history.length > 1) history.back(); else go(null); };
  d.innerHTML = `<h2 id="cardname">${can ? 'Time for some fun?' : 'Earn some coins first'}</h2><p>${can ? `${ZOG.many(n, 'coin')} buy ${TREAT} minutes with all the fun games. A game you've started can always be finished.` : `${TREAT} minutes with the fun games cost ${ZOG.many(n, 'coin')}, and you have ${coins() || 'none'}. Every puzzle you finish in a learning game earns some.`}</p><div class="row">${can ? `<button class="go">Play for ${n}${COIN}</button>` : '<button class="go">Find a learning game</button>'}<button class="text">Not now</button>${sack()}</div>`;
  const [yes, no] = d.querySelectorAll('button'); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = off; no.onclick = () => d.close();
  yes.onclick = () => { d.onclose = null; d.close(); if (!can) { history.replaceState({ kind: 'Math' }, ''); return show({ kind: 'Math' }); } db.coins = coins() - n; db.fun = (db.fun || 0) + TREAT * 60; save(); ZOG.noise('coin', .6); then(); };
  d.showModal(); d.scrollTop = 0;
}
let leaving = 0;
function schoolBits() {
  const on = !!db.school, b = $('classroom'); b.hidden = !on; $('today').hidden = on; $('tell').hidden = on; if (!on) { leaving = 0; return; } const n = db.play > 0 && db.play, sure = 'Sure? Tap again';
  b.innerHTML = `<b>School mode</b><span>${n ? `Learning games earn coins. ${TREAT} minutes with the fun games cost ${n}.${left_() ? ` You have ${left_()}.` : ''}` : 'Only the games that teach something, and no feedback form.'}</span><div><button>${leaving === 1 ? sure : n ? 'Hide the fun games' : 'Add fun games'}</button><button>${leaving === 2 ? sure : 'Leave school mode'}</button></div>`;
  b.querySelectorAll('button').forEach((q, i) => { q.onclick = () => { if (leaving !== i + 1) { leaving = i + 1; return schoolBits(); } leaving = 0; if (i) db.school = false; else treat(n ? 0 : PLAYS); save(); kind = 'All'; hub(); }; });
}
let kind = 'All', query = ''; // All is the home screen with a row for each kind of game, and Every is one long list of them all
/** The last few games played, and the level each was left on. */
function lately() {
  db.last = (db.last || ZOG.games.flatMap(g => Object.keys(g.levels).filter(lv => live(g, lv)).slice(0, 1).map(lv => [g.id, lv]))).filter(([id, lv]) => ZOG.get(id) && ZOG.get(id).levels[lv]).slice(0, 4);
  return db.last.filter(([id]) => allowed(ZOG.get(id))).map(([id, lv]) => { const g = ZOG.get(id), L = g.levels[lv]; return [id, L.track && L.off && numOf(g, lv) > L.last ? lastOn(g) : lv]; }); // after the last lesson, on to the real thing
}
/** Straight back to where a game was left, with its own page behind it. */
const carryOn = (g, lv) => { const L = g.levels[lv]; history.pushState({ id: g.id }, ''); go(L.stages ? { id: g.id, lv, map: 1 } : L.daily && rec(g).days && rec(g).days[numOf(g, lv)] ? { id: g.id } : { id: g.id, lv }); };
/** Show one kind of games. However many kinds you look at, one step back is the home screen. */
function openKind(k) {
  $('find').hidden = true; $('hub').classList.remove('seeking'); query = $('word').value = ''; const at = history.state && history.state.kind; if (k === kind) return hub();
  if (k === 'All') { if (at) return history.back(); return show(null); } hubY[k] = 0; history[at ? 'replaceState' : 'pushState']({ kind: k }, ''); show({ kind: k });
}
let newer = false; // a newer version is on the device and only needs opening
function hub() {
  if (newer && !query) return location.reload();
  schoolBits(); const stars = starred(); const badges = news(), some = newToYou(badges).length ? ['New'] : []; if (!['All', 'Every', ...some, ...stars.length ? ['Favorites'] : [], ...kindsShown()].includes(kind)) kind = 'All'; todayCard(); $('purse').innerHTML = told() + COIN; $('purse').setAttribute('aria-label', `You have ${ZOG.many(coins(), 'coin')}`);
  const n = badges.size; $('kinds').innerHTML = ['All', ...stars.length ? ['Favorites'] : [], ...some, ...kindsShown()].map(k => `<button data-k="${k}"${k === 'Favorites' ? ' aria-label="Favorites"' : ''} aria-pressed="${k === (kind === 'Every' ? 'All' : kind) && !query}">${k === 'Favorites' ? `<svg viewBox="0 0 20 20"><path d="${STAR}"/></svg>` : k}${k === 'New' && n ? `<i aria-label="${n} new or updated">${n}</i>` : ''}</button>`).join('') + `<button id="seek" aria-label="Find a game" aria-expanded="${!$('find').hidden}">${GLASS}</button><button id="dice" aria-label="Surprise me: a random game${luckLeft() ? ' for extra coins' : ''}">${DIE}</button>`;
  $('kinds').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => openKind(b.dataset.k); }); $('seek').onclick = () => seek($('find').hidden); $('dice').onclick = () => go({ id: surprise() });
  tiles();
}
/** The games with a badge now, last one first, each with what's new in it: '' for a whole new game. */
function news() {
  const old = db.news || {}, now = today(), days = {}, L = new Map();
  for (const [id, v, what] of NEWS) { const k = v ? id + ' ' + v : id, knew = tried(ZOG.get(id)), from = k in old ? Math.min(old[k], now) : knew === !!v ? now : 0; days[k] = from && (v || !knew) && now - from < DAYS[v ? 1 : 0] ? from : 0; if (days[k] && allowed(ZOG.get(id))) L.set(id, what || ''); }
  if (JSON.stringify(days) !== JSON.stringify(old)) { db.news = days; save(); } return L;
}
/** Everything that's new to you: the games with a badge, and then a few that have been here for longer but that you haven't tried. Those are others every week. */
function newToYou(L = news()) {
  const more = lately().length ? ZOG.shuffle(ZOG.rng(Math.floor(today() / 7) * 7919 + 5), ZOG.games.slice()).filter(g => allowed(g) && !L.has(g.id) && !tried(g)) : [];
  return [...[...L.keys()].map(id => ZOG.get(id)), ...more.slice(0, Math.max(3, 8 - L.size))];
}
/** One game's picture and name. lv = the level it was left on, to go straight back to it. */
function tile(g, fresh, lv) {
  const b = document.createElement('button'), L = lv && g.levels[lv], what = fresh.get(g.id); b.className = 'tile'; b.style.background = g.theme.rise; b.style.color = g.theme.text;
  b.innerHTML = `${what === undefined ? '' : what ? '<em class="up">Updated</em>' : '<em>New</em>'}${liked().includes(g.id) ? `<svg class="liked" viewBox="0 0 20 20" role="img" aria-label="Favorite"><path d="${STAR}"/></svg>` : ''}${art(g)}<span>${g.name}<small>${L ? L.daily ? L.name : L.stages ? stageOf(g, lv) : lone(L) ? L.full : called(g, lv, numOf(g, lv)) : what || (Object.keys(g.levels).some(lv => live(g, lv)) ? 'In progress' : g.kind)}</small></span>`;
  b.onclick = () => L ? carryOn(g, lv) : go({ id: g.id }); return b;
}
/** The games on the home screen: a row for each kind, or a list of one kind or of whatever fits the words in the search box. Favorites have a row and a list of their own, and come first in every other list. */
function tiles() {
  const box = $('tiles'), rows = !query && kind === 'All', fresh = news(); box.innerHTML = ''; box.classList.toggle('rows', rows); if (rows) { $('none').hidden = true; return shelves(box, fresh); }
  const some = KINDS[kind] && KINDS[kind].split(' '), L = (query ? find(query) : kind === 'New' ? newToYou(fresh) : kind === 'Favorites' ? starred().map(id => ZOG.get(id)) : some ? ZOG.games.filter(g => some.includes(g.id)) : ZOG.games).filter(allowed), top = query || kind === 'New' ? [] : liked().map(id => ZOG.get(id)).filter(g => L.includes(g));
  $('none').hidden = !!L.length; $('none').textContent = L.length ? '' : db.school && !(db.play > 0) ? `No game here goes by "${query}". School mode shows only the games that teach something.` : `No game here goes by "${query}". Try a kind of game, like cards or words.`;
  for (const g of [...top, ...L.filter(g => !top.includes(g))]) box.append(tile(g, fresh)); const Q = plain(query), one = query ? singles().filter(([g, lv]) => plain(g.levels[lv].name).some(w => Q.some(q => q.length > 2 && w.startsWith(q)))) : kind === 'Party' ? singles() : []; box.append(...one.map(single)); if (one.length) $('none').hidden = true;
}
/* The party games one by one: each has a place of its own here, and opens on its own matches. */
const singles = () => { const g = ZOG.get('raccoonival'); return allowed(g) ? Object.keys(g.levels).filter(lv => g.levels[lv].art).map(lv => [g, lv]) : []; };
function single([g, lv]) {
  const b = document.createElement('button'), L = g.levels[lv], n = numOf(g, lv); b.className = 'tile'; b.style.background = g.theme.rise; b.style.color = g.theme.text;
  b.innerHTML = `${art(L)}<span>${L.name}<small>${n > L.last ? 'All matches won' : n > 1 || live(g, lv) ? `Match ${n}` : 'Party game'}</small></span>`; b.onclick = () => go({ id: g.id, lv, map: 1 }); return b;
}
const slid = {}, ROW = 10; // how far each row has been swiped, and the most games in one
/** A row for each kind: favorites and the last games you played first, then the new ones. A game that's in view in one row waits further back in the next. */
function shelves(box, fresh) {
  const last = lately(), stars = starred(), left = id => (last.find(l => l[0] === id) || [])[1], mine = [...last.map(l => l[0]).filter(id => stars.includes(id)), ...stars.filter(id => !left(id))], seen = new Set([...last.map(l => l[0]), ...stars]), games = ids => ids.map(id => ZOG.get(id)).filter(allowed), many = n => `See all ${n}`;
  const row = (name, list, k, n, small) => {
    if (!list.length) return; const s = document.createElement('section'); s.className = small ? 'shelf small' : 'shelf'; s.setAttribute('aria-label', name); s.innerHTML = `<div class="head"><h2>${name}${small ? ` <small>${small}</small>` : ''}</h2>${['back', 'on'].map(w => `<button class="slide" tabindex="-1" aria-hidden="true">${w === 'on' ? '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>'}</button>`).join('')}</div><div class="line"></div>`;
    const line = s.lastChild, [back, on] = s.querySelectorAll('.slide'), ends = () => { back.disabled = line.scrollLeft < 2; on.disabled = line.scrollLeft > line.scrollWidth - line.clientWidth - 2; }; line.append(...list);
    if (k && n) { const all = document.createElement('button'); all.className = 'all'; all.textContent = many(n); all.setAttribute('aria-label', `See all ${n} games in ${name}`); all.onclick = () => openKind(k); s.firstChild.append(all); if (n > list.length) { const end = document.createElement('button'); end.className = 'end'; end.textContent = many(n); end.tabIndex = -1; end.setAttribute('aria-hidden', true); end.onclick = all.onclick; line.append(end); } }
    [back, on].forEach((b, i) => { b.onclick = () => line.scrollBy({ left: (i ? 1 : -1) * line.clientWidth * .8, behavior: ZOG.still() ? 'auto' : 'smooth' }); }); line.onscroll = () => { if ($('hub').hidden) return; if (k) slid[k] = line.scrollLeft; ends(); };
    box.append(s); if (slid[k]) line.scrollLeft = slid[k]; ends();
  };
  const each = todays(); if (last.length) row('Today\'s puzzles', each.map(dot), 'today', 0, `${each.filter(did).length} of ${each.length} done`); // small, and only once you've played something
  row('Favorites', mine.slice(0, ROW).map(id => tile(ZOG.get(id), fresh, left(id))), mine.length > 3 && 'Favorites', mine.length); row('Keep playing', last.filter(l => !stars.includes(l[0])).map(([id, lv]) => tile(ZOG.get(id), fresh, lv)));
  const once = new Set(); // some games are of two kinds. They sit in the first of those rows, and See all has them in both
  for (const k of ['New', ...kindsShown()]) {
    if (k === 'Fake ads') continue; // all of these are in another row too
    const all = k === 'New' ? newToYou(fresh) : games(KINDS[k].split(' ')), more = all.filter(g => !once.has(g.id)), mine = more.length > 2 ? more : all, L = k === 'New' ? all.filter(g => !seen.has(g.id)) : [...mine.filter(g => !seen.has(g.id)), ...mine.filter(g => seen.has(g.id))]; L.slice(0, 3).forEach(g => seen.add(g.id));
    if (k !== 'New') L.slice(0, ROW).forEach(g => once.add(g.id)); const one = k === 'Party' ? singles() : [], party = [...one.filter(([g, lv]) => numOf(g, lv) > 1), ...one.filter(([g, lv]) => numOf(g, lv) < 2)]; row(k === 'New' ? 'New to you' : k, [...L.slice(0, ROW).map(g => tile(g, fresh)), ...party.slice(0, ROW - L.length).map(single)], k, all.length + one.length);
  }
  const every = document.createElement('button'); every.id = 'every'; every.textContent = `All ${ZOG.games.filter(allowed).length} games in one list`; every.onclick = () => openKind('Every'); box.append(every);
}
/** The games with a puzzle of the day: the ones you do most often first, then the ones you know. They stay where they are when they're done. */
const didDay = (g, day = today()) => ((rec(g).days || {})[day] || 0), did = g => didDay(g) > 0;
function todays() {
  const n = new Map(ZOG.games.filter(g => g.levels.daily && allowed(g) && !fun(g)).map(g => [g, Object.keys(rec(g).days || {}).filter(d => d < today() && d > today() - 30).length * 2 + (tried(g) ? 1 : 0)])); return [...n.keys()].sort((a, b) => n.get(b) - n.get(a));
}
/** One of them as a small picture, with a tick once it's done. A game you haven't met yet opens on its own page. */
function dot(g) {
  const b = document.createElement('button'), v = didDay(g), half = !v && !!rec(g).games['daily' + today()]; b.className = `dot${v > 0 ? ' done' : v ? ' miss' : half ? ' half' : ''}`; b.style.background = g.theme.rise; b.title = g.name; b.setAttribute('aria-label', `${g.name}: ${g.levels.daily.full.toLowerCase()}${v > 0 ? ', done' : v ? ', missed' : half ? ', in progress' : ''}`);
  b.innerHTML = `${art(g)}${v > 0 ? '<i><svg viewBox="0 0 20 20"><path d="M4.500 10.500l3.700 3.700 7.300-8"/></svg></i>' : v ? '<i><svg viewBox="0 0 20 20"><path d="M6 6l8 8M14 6l-8 8"/></svg></i>' : half ? '<i></i>' : ''}`;
  b.onclick = () => tried(g) ? carryOn(g, 'daily') : go({ id: g.id }); return b;
}
/* ---------- Favorites, and the search box ---------- */
const liked = () => (Array.isArray(db.fav) ? db.fav : []).filter(id => ZOG.get(id)), starred = () => liked().filter(id => allowed(ZOG.get(id)));
const STARRED = on => `<svg viewBox="0 0 20 20"><path d="${STAR}" class="${on ? 'on' : ''}"/></svg>`;
function like(g) {
  const b = $('like'), said = $('liked'), put = () => { const on = liked().includes(g.id); b.innerHTML = STARRED(on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Favorite. Tap to take it out of your favorites' : 'Add to your favorites'); }; put(); said.textContent = '';
  b.onclick = () => { const L = liked(), on = !L.includes(g.id); db.fav = on ? [...L, g.id] : L.filter(id => id !== g.id); save(); put(); said.className = 'gap'; void said.offsetWidth; said.className = 'gap on'; said.textContent = on ? 'Now at the top of the front page' : 'Taken out of your favorites'; if (on) ZOG.noise('pip'); };
}
const DIE = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><g><circle cx="8.700" cy="8.700" r="1.700"/><circle cx="15.300" cy="8.700" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="8.700" cy="15.300" r="1.700"/><circle cx="15.300" cy="15.300" r="1.700"/></g></svg>';
const GLASS = '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>';
/* What else people might call these games. Their names, kinds and level names are looked through too. */
const ALSO = {
  rummarmot: 'tiles rummy runs groups numbers colors sets family joker table marmot',
  turtillery: 'tank tanks artillery aim fire cannon duel turtle hills wind two players together shoot',
  spinguin: 'wheel spin letters phrase sayings proverbs guess vowel penguin together players',
  quizzard: 'quiz show trivia board categories points questions answers together players teams lizard wizard buzz',
  flagmingo: 'flags countries geography world road signs symbols quiz nations flamingo school',
  triviper: 'trivia quiz questions facts general knowledge true or false snake school test',
  cupybara: 'follow the ball cups shell game capybara orange shuffle memory eyes',
  barkeep: 'bar drinks serve dogs bowls counter soda root beer waiter restaurant',
  newtron: 'trails snake bikes neon grid arena newts salamander',
  wombomb: 'bombs maze melons wombat grid explode classic arcade',
  steadyteddy: 'steady hand wire loop buzz operation maze thorns bear honey bees labyrinth careful',
  gopherit: 'gopher garden carrots hammer tap fast reaction reflex carnival fair',
  cubunny: 'cubes pyramid hop jump rabbit fox isometric arcade classic color',
  swarmadillo: 'space shooter bugs bees wasps swarm dive shoot armadillo arcade classic',
  jaywalk: 'road river cross traffic cars logs bird blue jay hop arcade classic',
  meteorca: 'rocks space shoot orca whale ice drift arcade classic squid',
  moovaders: 'aliens shoot cows ufo farm hay arcade classic march',
  puckupine: 'air hockey puck ice table goal porcupine walrus arcade slider',
  paddlepus: 'tennis table ping ball paddle bat platypus classic arcade slider duck',
  jumblebee: 'word search hunt letters honeycomb hexagon bee honey spelling vocabulary timer two players', bicepanda: 'arm wrestling wrestle strong muscles tap fast speed timing buttons panda two players', cribbit: 'cribbage cards fifteen 15 31 pegs board adding sums pairs runs math frog', rummynant: 'gin rummy cards knock sets runs melds cow two players',
  rookery: 'chess checkmate mate puzzle board king queen birds raven crow computer two players', spellephant: 'letter tiles word board spelling elephant computer two players', dominoceros: 'dominoes tiles bones muggins fives pips rhino draw block', hartbreak: 'hearts cards queen of spades trick deer shoot the moon', hideandsink: 'battle ships boats fleet navy sea sink rubber duck foam bubbles bath numbers logic', cryptoad: 'secret code message cipher cryptogram letters sayings facts frog toad spy write your own', ladderbug: 'word ladder letters change one letter ladybug spelling vocabulary', lettuceguess: 'hangman letters words sayings proverbs snail spelling two players', pairanha: 'memory match pairs concentration fish pond lily pads piranha computer two players', alpacards: 'cards solitaire patience mountains peaks one up one down alpaca llama',
  crosswarthog: 'crossword puzzle clues letters across down warthog', shedgehog: 'cards colors numbers wild skip reverse hedgehog computer players', purramid: 'cards solitaire patience thirteen 13 cat egypt', parrotdice: 'dice roll yacht straight full house parrot luck computer', crackatoo: 'code colors logic secret pegs cockatoo safe',
  emberlot: 'fire star', numbskull: 'numbers', tallymark: 'numbers sums', marshwalk: 'bridges islands', foglight: 'light bulbs', rootwork: 'pipes plumbing water flowers', molehush: 'mines minesweeper bombs', vaultword: 'letters five', alphabroth: 'letters crossword anagram', skyspell: 'letters', stitchery: 'nonogram embroidery sewing', tombstack: 'klondike patience', suitcase: 'free cell patience solitaire', spider: 'solitaire patience cards one suit two suits four suits', wordkin: 'categories connect', cardigan: 'word cards patience',
  slimeslide: 'numbers double tiles', gravegulp: 'black hole city', hordeline: 'zombies war strategy', hauntback: 'memory parrot', batwatch: 'memory fish', belltoll: 'memory music repeat', brewswitch: 'sorting reaction', nogginfair: 'brain tests memory reaction iq', crumbguard: 'tower defense plants zombies bugs', bobblebrawl: 'bump push sumo record music fight ring', fizzbluff: 'roulette soda dare', wafflock: 'blocks shapes', toadstool: 'frogs sort water bottles', bumpiter: 'planets space jar', shellmates: 'mahjong pairs', bubblyak: 'bubbles balls', benchfeud: 'checkers four in a row dots and boxes board', screwloose: 'nuts bolts screws',
  tugpin: 'pins lava gold', knightsum: 'tower dragon', quackrush: 'ducks gates math', dampduke: 'match three king emperor water', fixflop: 'tools house cottage boat ship camping bear birthday party cake', finmunch: 'fish shark', honkout: 'cars parking', digsplash: 'sand water beach sea crab flood lava tunnel', snowvolley: 'penguins snow', dinomerge: 'dinosaurs robots', quillpop: 'bubbles balloons hedgehog', tailspin: 'cube arrows mice cat 3d', llamaslam: 'pinata punch hit', pocketopus: 'billiards snooker eight ball nine ball cue', breadroll: 'block bridge toast', armadodge: 'maze armadillo', flapjackal: 'bird flying flappy wings pancakes',
  routerunner: 'dino offline endless running', javalanche: 'bricks paddle coffee', snipmunk: 'rope cut acorn physics', souperball: 'balls chains soup physics', hippocopter: 'flying launch', flingdom: 'castle crabs throw', slothquake: 'temple running', cabbage: 'taxi driving car highway lanes traffic', congaroo: 'marbles balls line shooter kangaroo animals cake dance', tumbledye: 'dice cube paint',
  trapdormouse: 'dungeon builder maker rooms traps monsters heroes tower defense strategy tree dormouse trapdoor keeper roguelike ghost chain timing tap',
  catchameleon: 'catch creatures monsters animals critters pets collect bubble soap bath wash wand mud clean sponge chameleon album book',
  baarricade: 'tower defense td defence sheep wool haircut maze path attack reverse strategy garden cabbages waves farm', raccoonival: 'party minigames mini games raccoon fair carnival balloon red light green light stampede sumo reaction hot potato jump rope paint cake computer players', jackpotamus: 'slots slot machine slotter luck lucky hippo hippopotamus melons reels spin lever jackpot build deck builder roguelike fruit casino math', reelephant: 'fishing fish rod reel line hook catch bobber ice pond river sea goldfish scoop elephant minigames collection', tiltapia: 'pinball flipper arcade table bumpers balls fish reef old school retro', swapossum: 'match three candy swap line up cherries market possum opossum limited moves', shatterpillar: 'glass breaking smashing throwing balls apples caterpillar greenhouse ride', pigpenny: 'numbers sums plus minus times divide cages pigs calculator', crabacus: 'cross math crossword sums equations numbers plus minus times divide crab', guesstimoose: 'guess equation hidden sum numbers plus minus times moose', addergator: 'make the number target sums plus minus times divide numbers gator alligator 24', pearweight: 'balance scales weigh fruit weights numbers algebra pear apple', timestable: 'times tables multiplication multiply divide math practice horse streak in a row 99', biggerbite: 'futoshiki greater less than inequality signs alligator gator crocodile bigger smaller compare numbers latin square', sumflower: 'kakuro cross sums sum crossword add addition plus numbers garden flower', kittenbox: 'make ten fruit box sum cats cat kittens add addition ten boxes rectangle drag number', tenants: 'ten ants number match pairs make ten numbers cross out seeds take ten ant hotel add addition', foldilocks: 'box boxes cube net nets fold folding cut paper card scissors origami bears goldilocks geometry shapes doors moving belt conveyor assembly line memo'
}, plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g, '').split(/[^a-z0-9]+/).filter(Boolean);
/** How many slips of the finger set two words apart: a letter too many, one missing, one wrong, or two the wrong way around. */
const slips = (a, b) => { let up = [], row = b.split('').reduce((L, c, i) => [...L, i + 1], [0]); for (let i = 1; i <= a.length; i++) { const now = [i]; for (let k = 1; k <= b.length; k++) now[k] = Math.min(row[k] + 1, now[k - 1] + 1, row[k - 1] + (a[i - 1] !== b[k - 1]), i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1] ? up[k - 2] + 1 : 99); up = row; row = now; } return row[b.length]; };
/** The games that fit what was typed, the closest first. A slip of the finger is only looked past when nothing fits as it's spelled. */
function find(q) {
  const Q = plain(q); if (!Q.length) return ZOG.games; const rows = ZOG.games.map(g => ({ g, name: plain(g.name + ' ' + g.name.replace(/ /g, '')), kind: plain([g.kind, ALSO[g.id] || '', ...Object.keys(KINDS).filter(k => KINDS[k].split(' ').includes(g.id))].join(' ')), rest: plain([g.goal, ...Object.values(g.levels).map(L => `${L.full} ${L.head || ''}`)].join(' ')) }));
  for (const fits of [(w, t) => w.startsWith(t), (w, t) => t.length > 2 && w.includes(t), (w, t) => t.length > 3 && Math.min(slips(w, t), w.length > t.length ? slips(w.slice(0, t.length), t) : 9) <= (t.length > 6 ? 2 : 1)]) {
    const S = rows.map(r => [r.g, Q.reduce((n, t) => { const v = r.name.some(w => fits(w, t)) ? 9 : r.kind.some(w => fits(w, t)) ? 3 : r.rest.some(w => fits(w, t)) ? 1 : 0; return n && v ? n + v : 0; }, 1)]).filter(e => e[1]); if (S.length) return S.sort((a, b) => b[1] - a[1]).map(e => e[0]);
  }
  return [];
}
/** Open or close the search box. */
function seek(open) { if (!open && $('find').hidden) return hub(); $('find').hidden = !open; $('hub').classList.toggle('seeking', open); if (!open) query = $('word').value = ''; hub(); if (open) { scrollTo(0, 0); $('word').focus(); } }
$('wipe').innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; $('wipe').onclick = () => seek(false);
$('word').oninput = () => { const was = !query; query = $('word').value.trim(); if (was !== !query) $('kinds').querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', !query && b.dataset.k === (kind === 'Every' ? 'All' : kind))); tiles(); };
$('word').onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); seek(false); } };
$('find').onsubmit = e => { e.preventDefault(); const L = query ? find(query) : []; $('word').blur(); if (L.length === 1 || L.length && ZOG.mouse()) go({ id: L[0].id }); };

/* ---------- Feedback: a message to the makers. It becomes a card on their Zomello board, or an email while there's no board to send it to. ---------- */
const POST = ZOG.post = { form: 'https://zomello-server-production.up.railway.app/form/0c1bd02796eee2d898da4661', mail: 'info@zombeatzmedia.com' }; // form: the board's public request form. mail: used while form is empty.
const ABOUT = [['Problem', 'What went wrong?', 'What did you do, and what happened then?'], ['Idea', 'What would you like?', 'A new game, a new level, anything goes.'], ['Other', 'What would you like to say?', '']]; let about = 0, posting = false;
/** What this copy of ZOG is, in a few words: its version, the kind of device and the size of the screen. No more than that goes along. */
let room = [innerWidth, innerHeight]; addEventListener('resize', () => { if (!/^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName)) room = [innerWidth, innerHeight]; }); // not while typing: the phone's keyboard takes half the screen
const whichZog = () => { const ua = navigator.userAgent, on = /Android/i.test(ua) ? 'Android' : /iPhone/i.test(ua) ? 'iPhone' : /iPad/i.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'iPad' : /Windows/i.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'an unknown device'; return `ZOG ${$('version').dataset.v}, ${window.ZogApp ? 'the Android app' : matchMedia('(display-mode: standalone)').matches || navigator.standalone ? `installed from the website on ${on}` : `a browser on ${on}`}, screen ${room.join(' by ')}`; };
function mailPage(id) {
  const g = ZOG.get(id), kinds = () => { $('about').innerHTML = ABOUT.map(([n], i) => `<button aria-pressed="${i === about}">${n}</button>`).join(''); [...$('about').children].forEach((b, i) => { b.onclick = () => { about = i; kinds(); }; }); $('ask2').textContent = ABOUT[about][1]; $('say').placeholder = ABOUT[about][2]; }; kinds();
  $('which').innerHTML = '<option value="">All of ZOG</option>' + ZOG.games.map(q => [q.name, q.id]).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([n, k]) => `<option value="${k}">${n}</option>`).join(''); $('which').value = g ? id : ''; $('posted').textContent = letters().length ? waiting() : ''; $('posted').className = letters().length ? 'wait' : ''; $('post').textContent = 'Send';
  shot = ''; $('shot').checked = false; $('shown').hidden = true; offerShot(); if (!db.school && lastBoard) askShots();
}
/* A picture of the board you just played, to send along with a message. It's made here, from the board alone. It's there from the start, where you can see it, and one tap leaves it out. */
let lastBoard = null, takes = null, shot = ''; const SHOT = KEY + '-picture'; // lastBoard = what was on the board of the game you were in, takes = whether the makers' board takes pictures, shot = the picture that's ticked. SHOT = where one waits for a connection
let left = null, inking = null; // left = the board whose picture was left out or has gone already, inking = the picture being made right now
function keepBoard() { const b = $('board'); if (!G || $('play').hidden || !b.firstChild || db.school) return; const r = b.getBoundingClientRect(); if (r.width > 40 && r.height > 40) lastBoard = { g: G.g, w: r.width, h: r.height, css: b.style.cssText, cls: b.className, on: $('play').className, nodes: [...b.childNodes] }; }
const PAINTED = 'fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset opacity transform transform-origin transform-box visibility display font-family font-size font-weight font-style text-anchor letter-spacing paint-order clip-path mask filter color stop-color stop-opacity vector-effect dominant-baseline'.split(' '),
  BOXED = 'display position top left right bottom width height box-sizing margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left border-top border-right border-bottom border-left border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius background-color background-image background-size background-position background-repeat color font-family font-size font-weight font-style line-height letter-spacing text-align text-transform text-shadow white-space flex-direction flex-wrap flex-grow flex-shrink flex-basis align-items align-self align-content justify-content justify-items justify-self row-gap column-gap grid-template-columns grid-template-rows grid-column-start grid-column-end grid-row-start grid-row-end overflow opacity transform transform-origin box-shadow z-index visibility filter clip-path aspect-ratio'.split(' ');
/** The board as a JPEG in a data: address, or '' when this browser can't. Everything on it is copied with the looks it has now, because a picture can't see ZOG's style sheet. */
async function boardPicture(B) {
  const b = $('board'), P = $('play'), old = [b.style.cssText, b.className, P.className, P.style.cssText], bg = look(B.g).bg, M = 10, W = B.w + 2 * M, H = B.h + 2 * M, seen = []; let xml = '';
  const css = (el, L, extra) => { const c = getComputedStyle(el, extra); return L.map(k => { const v = c.getPropertyValue(k); return v ? `${k}:${v}` : ''; }).filter(Boolean).join(';') + ';animation:none;transition:none'; };
  const copy = el => {
    if (el.nodeType === 3) return document.createTextNode(el.data); if (el.nodeType !== 1 || /^(SCRIPT|STYLE)$/i.test(el.tagName)) return null; const svg = el.namespaceURI !== 'http://www.w3.org/1999/xhtml', q = el.tagName === 'CANVAS' || el.tagName === 'BUTTON' ? document.createElement('div') : el.cloneNode(false); if (el.id && !svg) q.removeAttribute('id'); q.removeAttribute('class');
    q.setAttribute('style', css(el, svg && el.ownerSVGElement ? PAINTED : svg ? [...PAINTED, ...BOXED] : BOXED) + (el.tagName === 'BUTTON' && !/flex|grid/.test(getComputedStyle(el).display) ? ';display:flex;align-items:center;justify-content:center' : '')); if (el.tagName === 'CANVAS') { const r = el.getBoundingClientRect(), o = b.getBoundingClientRect(); seen.push([el, r.left - o.left + M, r.top - o.top + M, r.width, r.height]); return q; }
    const side = w => { if (svg) return; const c = getComputedStyle(el, w), t = c.getPropertyValue('content'); if (!t || t === 'none' || t === 'normal') return; const e = document.createElement('span'); e.setAttribute('style', css(el, BOXED, w)); if (/^".*"$/.test(t)) e.textContent = t.slice(1, -1); q.append(e); }; side('::before'); for (const k of el.childNodes) { const n = copy(k); if (n) q.append(n); } side('::after'); return q;
  };
  try { // the board comes back for a moment, too short to be seen, so that its looks can be read
    b.style.cssText = B.css; b.className = B.cls; P.className = B.on; const T = look(B.g); for (const k in T) P.style.setProperty('--' + k, T[k]); P.style.color = T.text; P.hidden = false; b.replaceChildren(...B.nodes); b.style.width = B.w + 'px'; b.style.height = B.h + 'px'; const q = copy(b); q.style.position = 'relative'; q.style.margin = '0'; q.style.width = B.w + 'px'; q.style.height = B.h + 'px'; q.style.transform = 'none'; q.style.left = q.style.top = '0'; q.style.right = q.style.bottom = 'auto'; q.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><foreignObject x="${M}" y="${M}" width="${B.w}" height="${B.h}" style="overflow:visible">${new XMLSerializer().serializeToString(q)}</foreignObject></svg>`;
  } finally { P.hidden = true; b.replaceChildren(); [b.style.cssText, b.className, P.className, P.style.cssText] = old; }
  try {
    const im = new Image(), k = Math.min(2, 1000 / Math.max(W, H)), cv = document.createElement('canvas'), c = cv.getContext('2d'); await new Promise((yes, no) => { im.onload = yes; im.onerror = no; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); }); cv.width = Math.round(W * k); cv.height = Math.round(H * k); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.scale(k, k); for (const [el, x, y, w, h] of seen) if (el.width && el.height) c.drawImage(el, x, y, w, h); c.drawImage(im, 0, 0, W, H);
    for (const q of [.85, .6, .35]) { const t = cv.toDataURL('image/jpeg', q); if (t.startsWith('data:image/jpeg') && t.length < 6e5) return t; } return '';
  } catch (e) { return ''; }
}
/** Whether to offer a picture: there's a board to show, it's of the game you're writing about, and the makers' board takes pictures. */
function offerShot() { const can = !!(POST.form && takes && lastBoard && !db.school && $('which').value === lastBoard.g.id); $('shotbox').hidden = !can; if (!can) { $('shot').checked = false; shot = ''; $('shown').hidden = true; } else if (!$('shot').checked && left !== lastBoard) { $('shot').checked = true; inking = takeShot(true); } $('fine').textContent = POST.form ? `Along with your message goes the version of ZOG, your kind of device and screen size, and the level you last played of that game.${shot ? ' The picture shows the board and nothing else.' : ' Nothing else.'}` : 'This opens your email app with your message filled in, along with the version of ZOG, your kind of device and screen size, and the level you last played.'; }
$('which').onchange = offerShot; $('shot').onchange = () => { if (!$('shot').checked) left = lastBoard; inking = takeShot(); };
/** Makes the picture that's ticked and shows it. itself = it was ticked by itself, so nobody has to hear that it didn't work. */
async function takeShot(itself) { const B = lastBoard; shot = ''; $('shown').hidden = true; if (!$('shot').checked || !B) return offerShot(); const t = await boardPicture(B); if (!$('shot').checked || B !== lastBoard) return; if (!t) { left = B; $('shot').checked = false; if (!itself) $('posted').textContent = 'This browser can\'t make a picture of the game. Your message can still go without one.'; return offerShot(); } shot = t; $('shown').src = t; $('shown').hidden = false; offerShot(); }
/** Ask the makers' board once whether it takes pictures. An older one doesn't say, and then none are offered. */
async function askShots() { if (!POST.form || takes !== null || !navigator.onLine) return; try { const stop = new AbortController(), late = setTimeout(() => stop.abort(), 8e3), a = await (await fetch(POST.form.replace(/\/$/, '') + '/info', { signal: stop.signal })).json(); clearTimeout(late); takes = a.picture === true; } catch (e) { /* no connection: ask again next time */ } if (!$('mail').hidden) offerShot(); }
const letters = () => Array.isArray(db.mail) ? db.mail : [], waiting = () => `${letters().length === 1 ? 'One message is' : letters().length + ' messages are'} waiting to go. ZOG sends ${letters().length === 1 ? 'it' : 'them'} as soon as there's a connection.`;
/** Send what's waiting. A message stays on the device until the board has it. Tells how it went: sent, later, or why it was turned down. */
async function deliver() {
  if (posting || !POST.form || !letters().length) return 'later'; posting = true; let how = 'sent';
  while (letters().length) {
    const { shot: with1, ...L } = letters()[0], kept = with1 ? localStorage.getItem(SHOT) : null, stop = new AbortController(), late = setTimeout(() => stop.abort(), kept ? 4e4 : 15e3); let r = null, a = {};
    try { r = await fetch(POST.form.replace(/\/$/, '') + '/json', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(kept ? { ...L, picture: kept } : L), signal: stop.signal }); a = await r.json(); } catch (e) { /* no connection, or no answer */ } clearTimeout(late);
    if (with1 && r && (r.status === 400 || r.status === 413)) { db.mail = [L, ...letters().slice(1)]; localStorage.removeItem(SHOT); save(); how = 'bare'; continue; } // no picture then, but the words still go
    if (r && (r.status === 400 || r.status === 413)) how = a.error || 'It was turned down.'; else if (!r || !r.ok || !a.ok) { how = 'later'; break; } // busy or off: try again another time
    if (with1) localStorage.removeItem(SHOT); db.mail = letters().slice(1); save();
  }
  posting = false; return how;
}
$('post').onclick = async () => {
  const text = $('say').value.trim(), g = ZOG.get($('which').value), say = (t, ok) => { const e = $('posted'); e.textContent = t; e.className = ok || ''; if (ok) e.scrollIntoView({ block: 'center', behavior: ZOG.still() ? 'auto' : 'smooth' }); }; if (!text) { say('Write a few words first.'); return $('say').focus(); }
  const first = text.replace(/\s+/g, ' '), what = `${ABOUT[about][0]}${g ? ` in ${g.name}` : ''}: ${first.length > 90 ? first.slice(0, 88).replace(/ \S*$/, '') + '\u2026' : first}`, last = g && (db.last || []).find(q => q[0] === g.id), at = last && g.levels[last[1]] ? `\nLast played: ${g.levels[last[1]].full} ${numOf(g, last[1])}` : '', details = `${text}\n\n${whichZog()}${at}`, name = $('who').value.trim();
  if (!POST.form) { location.href = `mailto:${POST.mail}?subject=${encodeURIComponent('ZOG. ' + what)}&body=${encodeURIComponent(details + (name ? '\n' + name : ''))}`; return say(`Your email app should open now. If it doesn't, write to ${POST.mail}.`); }
  if (letters().length > 9) return say(waiting()); if (inking) await inking; let along = {}; if (shot) try { localStorage.setItem(SHOT, shot); along = { shot: 1 }; db.mail = letters().map(({ shot, ...L }) => L); } catch (e) { /* no room for a picture: the words matter more */ } // one picture waits at a time
  db.mail = [...letters(), { name: name || 'A ZOG player', what, details, ...along }]; save(); $('post').disabled = true; say('Sending\u2026');
  const how = await deliver(); $('post').disabled = false; if (how === 'sent' || how === 'bare' || how === 'later') { $('say').value = ''; left = lastBoard; $('shot').checked = false; shot = ''; $('shown').hidden = true; offerShot(); } say(how === 'sent' ? 'Sent! Thank you, your message has arrived.' : how === 'bare' ? 'Sent! Thank you, your message has arrived, but the picture couldn\'t go along.' : how === 'later' ? `Not sent yet, but your message is safe. ${waiting()}` : how, how === 'sent' || how === 'bare' ? 'ok' : how === 'later' ? 'wait' : ''); if (how === 'sent' || how === 'bare') { /* plain to see that it went: the button says so for a moment too */ $('post').textContent = 'Sent \u2713'; setTimeout(() => { $('post').textContent = 'Send'; }, 4000); }
};
$('tell').onclick = () => go({ mail: 1 }); addEventListener('online', () => deliver()); setTimeout(deliver, 4000);

/* ---------- Your own word list: a teacher types this week's words, and Skyspell, Crosswarthog, Vaultword and Alphabroth make puzzles from them. Wordkin has lists of its own: groups of words that belong together. A link carries the whole list, so nothing is kept on a server. ---------- */
const LISTED = ['skyspell', 'crosswarthog', 'vaultword', 'alphabroth', 'lettuceguess'], LONGEST = 15, MOST = 60;
/** The list in use: { n: its name, w: [[word, meaning], ...], x: 1 when words may run in every direction }. */
ZOG.list = () => Array.isArray(db.lists) && db.lists[0] || null;
ZOG.listKey = () => { const L = ZOG.list(); return L ? 'w' + (sum(JSON.stringify([L.w, L.x || 0])) >>> 0).toString(36) : ''; };
const tame = (t, n) => String(t || '').replace(/[<>&"`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** Reads a list as it was typed or pasted. Gives the words that can be used, and what was left out with the reason. */
function readList(text) {
  const w = [], out = [], had = new Set();
  for (const line of String(text).split(/\n/)) {
    const [, word, mean] = line.match(/^([^:=]*?)\s*(?::|=|\s[-\u2013]\s)\s*(.*)$/) || [, line, ''];
    for (const one of mean ? [word] : word.split(/[,;\t]/)) {
      const raw = tame(one, 40).replace(/^\d+[.)]\s*/, ''), t = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s'\u2019-]/g, ''); if (!raw) continue;
      const no = !/^[a-z]+$/.test(t) ? 'only the letters A to Z' : t.length < 3 ? 'too short' : t.length > LONGEST ? 'too long' : ZOG.words.rude(t) ? 'not in ZOG' : had.has(t) ? 'twice' : w.length >= MOST ? `more than ${MOST} words` : '';
      if (no) out.push(`${raw} (${no})`); else { had.add(t); w.push([t, tame(mean, 90)]); }
    }
  } return { w, out };
}
/** Wordkin's groups: { n: the name, f: [[what they have in common, word, word, ...], ...] }. */
ZOG.kin = () => Array.isArray(db.kin) && db.kin[0] || null;
ZOG.kinKey = () => { const L = ZOG.kin(); return L ? 'k' + (sum(JSON.stringify(L.f)) >>> 0).toString(36) : ''; };
/** What people make themselves in a game with a maker, like Fixflop's rescues and Cryptoad's messages: the one in use. A link to one starts with the game's tag. */
const MADE = { FIX: 'fixflop', NOTE: 'cryptoad' }; ZOG.mine = id => (rec(ZOG.get(id)).mine || [])[0] || null; ZOG.rescue = () => ZOG.mine('fixflop'); const made = g => { const L = ZOG.mine(g.id); return L && g.tidy(g.packed(L)); }, tagOf = g => Object.keys(MADE).find(k => MADE[k] === g.id); ZOG.making = id => go({ list: 1, id });
/** Words somebody typed or sent, without anything that could be code, and none at all if there's a rude one among them. */
ZOG.clean = (t, n) => { const q = tame(t, n); return q.toLowerCase().split(/[^a-z]+/).some(w => w && ZOG.words.rude(w)) ? '' : q; };
/** Reads groups as they were typed: a name, a colon, and the words. Gives the groups that can be used, and what's wrong with the others. */
function readKin(text) {
  const f = [], out = [];
  for (const line of String(text).split(/\n/)) {
    if (!line.trim()) continue; const cut = line.search(/[:=]/), name = tame(cut < 0 ? '' : line.slice(0, cut), 28), had = new Set(); if (!name) { out.push(`${tame(line, 24)} (needs a name and a colon)`); continue; }
    const words = line.slice(cut + 1).split(/[,;\t]/).map(t => tame(t, 14).toUpperCase()).filter(t => t && !had.has(t) && had.add(t) && !ZOG.words.rude(t.toLowerCase().replace(/[^a-z]/g, ''))); if (words.length < 4) out.push(`${name} (needs four words)`); else if (f.length < 24) f.push([name, ...words.slice(0, 16)]);
  } return { f, out };
}
const kinText = L => L.f.map(([n, ...w]) => `${n}: ${w.join(', ').toLowerCase()}`).join('\n');
function useKin(L) { db.kin = [L, ...(db.kin || []).filter(q => !(L.n && q.n === L.n) && JSON.stringify(q.f) !== JSON.stringify(L.f))].slice(0, 8); for (const id of ['wordkin', 'cardigan']) { const R = rec(ZOG.get(id)); delete R.num.own; delete R.boards.own; delete R.games.own; } save(); }
const listText = L => L.w.map(([t, m]) => m ? `${t}: ${m}` : t).join('\n');
function useList(L) { const same = q => L.n && q.n === L.n || JSON.stringify(q.w) === JSON.stringify(L.w); db.lists = [L, ...(db.lists || []).filter(q => !same(q))].slice(0, 8); for (const id of LISTED) { const R = rec(ZOG.get(id)); delete R.num.own; delete R.boards.own; delete R.games.own; } save(); }
const url64 = b => { let t = ''; for (const c of b) t += String.fromCharCode(c); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
async function listLink(L, school, tag = L.f ? 'KIN' : 'WORDS') {
  const raw = new TextEncoder().encode(JSON.stringify(Array.isArray(L) ? L : L.f ? [L.n, L.f] : [L.n, L.x || 0, L.w.map(([t, m]) => m ? [t, m] : t)])), small = window.CompressionStream ? await through(raw, new CompressionStream('deflate')) : raw, home = /^http/.test(location.protocol) && !window.ZogApp ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://zog.zombeatzmedia.com/';
  return `${home}${school ? '?school' : ''}#${tag}${small === raw ? 0 : 1}.${url64(small)}`;
}
const LISTLINK = /#(WORDS|KIN|FIX|NOTE)([01])\.([\w-]+)/;
/** The list in a link, or null when it's broken. Everything in it is checked as if it had been typed. */
async function openLink(t) {
  try {
    const [, what, kind, body] = t.match(LISTLINK), small = Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), all = JSON.parse(new TextDecoder().decode(kind === '1' ? await through(small, new DecompressionStream('deflate')) : small)), [n, x, W] = all; if (MADE[what]) { const own = ZOG.get(MADE[what]).tidy(all); return own && { id: MADE[what], own }; } if (what === 'KIN') { const { f } = readKin(x.map(([a, ...w]) => `${a}: ${w.join(',')}`).join('\n')); return f.length > 3 ? { n: tame(n, 40), f } : null; }
    const { w } = readList(W.map(q => Array.isArray(q) ? `${q[0]}: ${q[1]}` : q).join('\n')); return w.length ? { n: tame(n, 40), w, ...(x ? { x: 1 } : {}) } : null;
  } catch (e) { return null; }
}
const PLACES = { list: ['Your word list', 'Spelling, week 12', 'The words, one on each line', 'lagoon\nanchor\nurchin: a spiny sea animal', 'After a word you can put a colon and what it means. ZOG knows about 3,500 words by itself.'], kin: ['Your families', 'Science, unit 3', 'The families, one on each line', 'Planets: Mars, Venus, Saturn, Neptune\nMetals: iron, copper, tin, gold', 'First what they have in common, then a colon and at least four words. You need four families or more. With more than that, every puzzle picks a different four.'], topics: ['Your topics', 'Science, unit 3', 'The topics, one on each line', 'Planets: Mars, Venus, Saturn, Neptune\nMetals: iron, copper, tin, gold', 'First the topic, then a colon and at least four words. You need four topics or more, and up to eight are dealt at a time. A word that fits two of them is left out.'] };
/** A page where you make something of your own for a game with a maker, and send it as a link. */
function makerPage(g) {
  const R = rec(g); $('list').querySelector('h2').textContent = g.levels.own.name; $('listedit').hidden = true; $('listold').innerHTML = '';
  g.maker($('listnow'), R, { save, play() { history.pushState({ id: g.id }, ''); go({ id: g.id, lv: 'own' }); }, async link(L) { const t = await listLink(g.packed(L), false, tagOf(g)); return await copied(t) ? 'Copied! Paste it in a message. Whoever opens it can play right away.' : t; }, send: POST.form && !db.school && g.id === 'fixflop' ? async (L, by, told) => {
    if (letters().length > 9) return { text: waiting() }; const n = L.n || `a ${L.at} with ${L.jobs.length} problems`; db.mail = [...letters(), { name: by || 'A ZOG player', what: `Rescue for Fixflop: ${n}`, details: `Play it: ${await listLink(g.packed(L), false, 'FIX')}\n\n${told}\n\nMade by: ${by || 'no name given'}` }]; save();
    const how = await deliver(); return how === 'sent' || how === 'bare' ? { ok: 1, text: 'It has arrived! If it gets picked, you\'ll find it in Fixflop in one of the next versions.' } : how === 'later' ? { ok: 1, text: `Your rescue is safe. ${waiting()}` } : { text: how };
  } : null, async take(t) { const L = await openLink(t); if (!L || L.id !== g.id) return false; useMade(L); makerPage(g); scrollTo(0, 0); return true; } });
}
function useMade({ id, own: L }) { const g = ZOG.get(id), R = rec(g), key = q => JSON.stringify(g.packed(q)); R.mine = [L, ...(R.mine || []).filter(q => key(q) !== key(L))].slice(0, 12); delete R.num.own; delete R.boards.own; delete R.games.own; save(); }
function listPage(id) {
  const made = ZOG.get(id); $('listnow').onclick = $('listnow').oninput = null; if (made && made.maker) return makerPage(made); $('listedit').hidden = false;
  const kin = id === 'wordkin' || id === 'cardigan', P = PLACES[id === 'cardigan' ? 'topics' : kin ? 'kin' : 'list']; $('list').querySelector('h2').textContent = P[0]; $('listname').placeholder = P[1]; $('listtext').placeholder = P[3]; $('listtext').previousSibling.textContent = P[2]; $('listhow').textContent = P[4]; if (kin) return kinPage(id);
  const L = ZOG.list(), now = $('listnow'), can = L && L.w.some(([t]) => t.length < 11); $('listsaid').textContent = ''; $('listedit').open = !L; $('listname').value = L ? L.n : ''; $('listtext').value = L ? listText(L) : '';
  const games = [['skyspell', 'Find them in Skyspell', !!L], ['crosswarthog', 'Cross them in Crosswarthog', !!L], ['vaultword', 'Crack them in Vaultword', can], ['lettuceguess', 'Guess them in Lettuce Guess', !!L], ['alphabroth', 'Serve them in Alphabroth', can]].sort((a, b) => (b[0] === id) - (a[0] === id));
  now.innerHTML = L ? `<h1>${L.n || 'Your words'}</h1><p>${ZOG.many(L.w.length, 'word')}. Every puzzle is made from this list.</p>${games.map(([k, t, ok], i) => `<button class="${i ? 'key' : 'go'}" data-g="${k}" ${ok ? '' : 'disabled'}>${t}</button>`).join('')}${can ? '' : '<p>Vaultword and Alphabroth take words of up to 10 letters.</p>'}<label><input type="checkbox" id="listx" ${L.x ? 'checked' : ''}>Harder word search: words run in every direction</label>
    <h2>Share it</h2><p>The link holds the whole list. Whoever opens it gets these words, with no account and nothing to install.</p><label><input type="checkbox" id="listschool">Open it in school mode</label><button class="key" id="listlink">Copy the link</button><p id="listlinked" role="status"></p>` : '<p>Type in this week\'s spelling or science words. Skyspell hides them in a word search, Crosswarthog makes a crossword out of them, Vaultword locks them in the safe, Lettuce Guess has you guess them letter by letter, and Alphabroth stirs them into the soup. You can share the list as a link too.</p>';
  if (L) {
    now.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { history.pushState({ id: b.dataset.g }, ''); go({ id: b.dataset.g, lv: 'own' }); }; }); $('listx').onchange = e => { if (e.target.checked) L.x = 1; else delete L.x; save(); };
    $('listlink').onclick = async () => { const t = await listLink(L, $('listschool').checked), ok = await copied(t); $('listlinked').textContent = ok ? 'Copied! Paste it in a message or on your class page.' : t; };
  }
  const old = (db.lists || []).slice(1); $('listold').innerHTML = old.length ? `<h2>Earlier lists</h2>${old.map((q, i) => `<button class="text" data-i="${i + 1}">${q.n || q.w.slice(0, 3).map(w => w[0]).join(', ')} (${q.w.length})</button>`).join('')}` : ''; $('listold').querySelectorAll('button').forEach(b => { b.onclick = () => { useList(db.lists[+b.dataset.i]); listPage(id); scrollTo(0, 0); }; });
  $('listsave').onclick = async () => {
    const t = $('listtext').value, link = LISTLINK.test(t) && await openLink(t), { w, out } = link ? { w: link.w, out: [] } : readList(t), said = out.length ? ` Left out: ${out.slice(0, 6).join(', ')}${out.length > 6 ? ` and ${out.length - 6} more` : ''}.` : ''; if (!w.length) { $('listsaid').textContent = `There are no words to use yet.${said}`; return; }
    const was = ZOG.list(); useList(link || { n: tame($('listname').value, 40), w, ...(was && was.x ? { x: 1 } : {}) }); listPage(id); $('listedit').open = !!said; $('listsaid').textContent = said ? `Saved ${ZOG.many(w.length, 'word')}.${said}` : ''; if (!said) scrollTo(0, 0);
  };
}
/** The same page for Wordkin's families. */
function kinPage(id) {
  const file = id === 'cardigan', them = file ? 'topics' : 'families', games = [['wordkin', 'Sort them out in Wordkin'], ['cardigan', 'File them in Cardigan']].sort((a, b) => (b[0] === id) - (a[0] === id)), L = ZOG.kin(), now = $('listnow'); $('listsaid').textContent = ''; $('listedit').open = !L; $('listname').value = L ? L.n : ''; $('listtext').value = L ? kinText(L) : '';
  now.innerHTML = L ? `<h1>${L.n || `Your ${them}`}</h1><p>${L.f.map(q => q[0]).join(', ')}.</p>${games.map(([k, t], i) => `<button class="${i ? 'key' : 'go'}" data-g="${k}">${t}</button>`).join('')}<h2>Share it</h2><p>The link holds everything. Whoever opens it gets these ${them}, with no account and nothing to install.</p><label><input type="checkbox" id="listschool">Open it in school mode</label><button class="key" id="listlink">Copy the link</button><p id="listlinked" role="status"></p>` : `<p>${file ? 'Type in this week\'s words, sorted by topic. Cardigan deals them out as a solitaire, and Wordkin mixes them up for somebody to sort out.' : 'Type in groups of words that belong together. Wordkin mixes them up for somebody else to sort out, and Cardigan deals them out as a solitaire.'} You can share them as a link too.</p>`;
  if (L) { now.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { history.pushState({ id: b.dataset.g }, ''); go({ id: b.dataset.g, lv: 'own' }); }; }); $('listlink').onclick = async () => { const t = await listLink(L, $('listschool').checked), ok = await copied(t); $('listlinked').textContent = ok ? 'Copied! Paste it in a message or on your class page.' : t; }; }
  const old = (db.kin || []).slice(1); $('listold').innerHTML = old.length ? `<h2>Earlier ones</h2>${old.map((q, i) => `<button class="text" data-i="${i + 1}">${q.n || q.f.slice(0, 3).map(w => w[0]).join(', ')}</button>`).join('')}` : ''; $('listold').querySelectorAll('button').forEach(b => { b.onclick = () => { useKin(db.kin[+b.dataset.i]); kinPage(id); scrollTo(0, 0); }; });
  $('listsave').onclick = async () => {
    const t = $('listtext').value, link = LISTLINK.test(t) && await openLink(t), { f, out } = link && link.f ? { f: link.f, out: [] } : readKin(t), said = out.length ? ` Left out: ${out.slice(0, 5).join(', ')}.` : ''; if (f.length < 4) { $('listsaid').textContent = `That's ${ZOG.many(f.length, file ? 'topic' : 'family')} so far, and it takes at least four.${said}`; return; }
    useKin(link && link.f ? link : { n: tame($('listname').value, 40), f }); kinPage(id); $('listedit').open = !!said; $('listsaid').textContent = said ? `Saved ${ZOG.many(f.length, file ? 'topic' : 'family')}.${said}` : ''; if (!said) scrollTo(0, 0);
  };
}
/* ---------- A race: a friend gets the very same puzzle as a link, with the time to beat. The link holds the game, level, number, seconds, hints and which making of the game it was. Nothing else is in it, and nothing is sent by ZOG itself. ---------- */
const RACE = /#RACE\.([a-z]+)\.(\w+)\.(\d{1,6})\.(\d{1,6})\.(\d{1,3})\.(\d{1,4})(?:\.(\d{1,4}))?$/;
let race = null; // the race that's on: { id, lv, num, secs, hints }
const racing = (g, lv, num) => !!race && race.id === g.id && race.lv === lv && race.num === num;
const raceable = (g, lv) => { const L = g.levels[lv]; return !!L && !L.daily && !L.stages && !L.track && !L.own && !L.noTime && !g.noTime && !L.solo && !L.turns && !L.off && !runs(g, lv) && !versus(lv); };
const canRace = (g, lv, p) => raceable(g, lv) && !p.chose && !G.pair && p.num < 1e6;
/** How it went, in words. */
function raced(secs, hints) { const d = race.secs - secs, h = [hints, race.hints].map(n => n ? `with ${ZOG.many(n, 'hint')}` : 'without hints'); return `<p><b>${d > 0 ? `You win, ${time(d)} faster!` : d < 0 ? `Your friend wins by ${time(-d)}.` : 'The very same time. A tie!'}</b> You: ${time(secs)} ${h[0]}. Your friend: ${time(race.secs)} ${h[1]}.</p>`; }
async function challenge(b, g, lv, { num, skip }, secs, hints) {
  const home = /^http/.test(location.protocol) && !window.ZogApp ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://zog.zombeatzmedia.com/', text = `ZOG ${g.name}, ${called(g, lv, num).replace(/\u00a0/g, ' ')}: I solved it in ${time(secs)}${hints ? ` with ${ZOG.many(hints, 'hint')}` : ''}. Can you beat that?\n${home}#RACE.${g.id}.${lv}.${num}.${secs}.${hints}.${g.rev || 0}${skip ? '.' + skip : ''}`;
  if (navigator.share && !ZOG.mouse()) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } // closed without sending
  b.textContent = await copied(text) ? 'Copied! Paste it in a message' : 'It couldn\'t be copied';
}
/** Someone opened a race. */
function takeRace(t) {
  const [, id, lv, num, secs, hints, rev, skip] = t.match(RACE), g = ZOG.get(id), oh = what => { const n = $('toast'); n.textContent = what; n.hidden = false; setTimeout(() => { n.hidden = true; }, 7000); };
  if (!g || !raceable(g, lv) || !+num) return oh('That link is broken. Ask for a new one.'); if (!allowed(g)) return oh('That game isn\'t part of school mode.');
  if (+rev !== (g.rev || 0)) return oh(`That race was made with another version of ZOG. Update both, and send a new one.`);
  race = { id, lv, num: +num, secs: +secs, hints: +hints, skip: +skip || 0 }; const d = $('card');
  d.innerHTML = `<h2 id="cardname">A friend challenges you!</h2><div class="racer">${art(g)}<p><b>${g.name}</b><br>${called(g, lv, race.num)}</p></div><p>Your friend solved this in <b>${time(race.secs)}</b>${race.hints ? ` with ${ZOG.many(race.hints, 'hint')}` : ', without hints'}. You get exactly the same one, and the clock starts when you do.</p><button class="go">Start</button>`;
  d.onclick = e => { if (e.target === d) return d.close(); if (!e.target.matches('.go')) return; d.close(); const R = rec(g); delete R.games[slot(g, lv, race.num)]; if (R.tips) delete R.tips[slot(g, lv, race.num)]; go({ id }); go({ id, lv, n: race.num }); }; d.showModal();
}
/** A list that came along in the link. */
async function takeList() { const t = location.hash, vs = RACE.test(t); if (!vs && !LISTLINK.test(t)) return; history.replaceState(null, '', location.pathname); if (vs) return takeRace(t); const L = await openLink(t); if (L && L.own) { useMade(L); history.pushState({ id: L.id }, ''); go({ id: L.id, lv: 'own' }); } else if (L) { if (L.f) useKin(L); else useList(L); go({ list: 1, ...(L.f ? { id: 'wordkin' } : {}) }); } else { const n = $('toast'); n.textContent = 'That link is broken. Ask for a new one.'; n.hidden = false; setTimeout(() => { n.hidden = true; }, 6000); } }
addEventListener('hashchange', takeList);

/* ---------- On paper: a clean page with just the puzzle ---------- */
$('print').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z"/></svg>';
/** Print a page of its own, given as HTML. Not every phone can. */
ZOG.paper = html => { $('sheet').innerHTML = html; if (window.ZogApp) ZogApp.print(); else window.print(); }; ZOG.papers = () => !(window.ZogApp && !ZogApp.print);
/** A puzzle on one sheet of paper, with the answer small and upside down at the bottom. draw(answer) = the inside of the picture, box = [left, top, wide, tall] of it, ask = what to do, how = the rules, more = anything between the two, tall = how high the picture may be. */
ZOG.sheet = (G, { ask, how, box, draw, more = '', tall = 600 }) => {
  const { g, lv, p } = G, L = g.levels[lv], [x, y, w, h] = box, pic = (key, size) => `<svg viewBox="${x - .06} ${y - .06} ${w + .12} ${h + .12}" width="${w * size}" height="${h * size}">${draw(key)}</svg>`, name = `${g.name}, ${L.daily ? DATE(p.num, { month: 'long', day: 'numeric' }) : G.D ? `daily ${L.name.toLowerCase()}` : `${L.name.toLowerCase()} ${p.num}`}`;
  return `<h1>${name}</h1><p class="who"><span>${ask}</span><span>Name: ______________________</span></p>${pic(false, Math.min(64, 640 / w, tall / h))}${more}<p>${how}</p>${G.D ? '' : `<div class="key2">Answers${pic(true, Math.min(30, 200 / w, 170 / h))}</div>`}<p class="foot">Made with ZOG, zog.zombeatzmedia.com</p>`;
};
$('print').onclick = () => { if (G && G.g.print) ZOG.paper(G.g.print(G.p, G)); };

/* ---------- Sounds on or off, from the home screen or a game's own page ---------- */
const HUSH = on => `<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12.500 19V5l-5 4.500z" fill="currentColor"/>${on ? '<path d="M16 9a4.200 4.200 0 0 1 0 6M18.600 6.400a8 8 0 0 1 0 11.200"/>' : '<path d="M16.500 9.500l5 5M21.500 9.500l-5 5"/>'}</svg>`;
function hush(flip) { if (flip) { db.mute = !db.mute; save(); } ZOG.sounds(!db.mute, flip); document.querySelectorAll('.hush').forEach(b => { b.innerHTML = HUSH(!db.mute); b.setAttribute('aria-pressed', !db.mute); b.setAttribute('aria-label', 'Sounds'); b.onclick = () => { hush(true); setTimeout(() => ZOG.noise('chime'), 60); }; }); }

/* ---------- Keep the screen the way it's turned, whichever way the phone is held. The app asks Android, and ZOG installed from the website asks the browser, which only lets an installed one do it. A browser tab can't, so there's no button there ---------- */
const SPIN = on => `<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/>${on ? '<rect x="9.5" y="11" width="5" height="4" rx=".8" fill="currentColor" stroke="none"/><path d="M10.500 11V9.600a1.500 1.500 0 0 1 3 0V11"/>' : '<path d="M3 9.500a9 9 0 0 1 3-5M21 14.500a9 9 0 0 1-3 5M6 4.500H3.500M18 19.500h2.500"/>'}</svg>`;
const app = () => !!(window.ZogApp && ZogApp.turn), turnable = () => app() || !!(screen.orientation && screen.orientation.lock && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && matchMedia('(pointer: coarse)').matches);
function spin(flip) {
  if (flip) { db.held = db.held ? 0 : innerWidth > innerHeight ? 'landscape' : 'portrait'; save(); }
  const on = !!db.held && turnable(); if (app()) ZogApp.turn(on); else if (turnable()) { if (on) screen.orientation.lock(db.held).catch(() => { db.held = 0; save(); spin(); }); else try { screen.orientation.unlock(); } catch (e) { /* it wasn't held */ } }
  document.querySelectorAll('.spin').forEach(b => { b.hidden = !turnable(); b.innerHTML = SPIN(on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'The screen stays the way it is. Tap to let it turn with the phone again' : 'Keep the screen from turning'); b.title = on ? 'Screen turning is locked' : 'Lock screen turning'; b.onclick = () => spin(true); });
}

/* ---------- Your stats: everything that's been won, in one place ---------- */
const spent = s => s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : s < 36e3 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min` : `${Math.floor(s / 3600).toLocaleString('en-US')} h`;
/** How many boards of a level have been finished. Endless ones don't count, since they only end when you lose. */
const doneOf = (g, R, lv) => { const L = g.levels[lv]; return L.daily ? Object.values(R.days || {}).filter(t => t > 0).length : lone(L) ? 0 : Math.max(0, (R.num[lv] || 1) - 1 - ((R.past || {})[lv] || 0)); };
const record = (g, R, lv) => { const L = g.levels[lv], t = L.best && (R.peak || R.tests || R.top) && L.best(R.peak, R); return t ? t.replace(/^best:? */, '').replace(/^./, c => c.toUpperCase()) : L.stages && starSum(g, lv) ? starSum(g, lv) + ' stars' : R.best[lv] !== undefined && !g.noTime && !L.noTime ? time(R.best[lv]) : ''; };
/** For a game's rules: where its endless runs pay. */
const marks = g => { if (!g.miles || fun(g)) return []; const q = g.miles({ endless: true, lv: 'easy' }, {}); if (!q) return []; return [`An endless run pays <b>coins</b> by how far you get. The first comes ${q[2](q[1][0])}, then ${q[1].slice(1, 4).map(q[2]).join(', ')} and so on.`]; };
function statsPage() {
  const D = daily(), wins = Object.values(D.log).map(solved), n = streak(D), long = Math.max(D.best, n), GS = ZOG.games.filter(tried).map(g => { const R = rec(g), L = Object.keys(g.levels).map(lv => [lv, doneOf(g, R, lv), record(g, R, lv)]).filter(e => e[1] || e[2]); return { g, R, L, n: L.reduce((s, e) => s + e[1], 0) }; }).sort((a, b) => b.n - a.n || (b.R.t || 0) - (a.R.t || 0));
  const all = GS.reduce((s, e) => s + e.n, 0) + wins.reduce((a, b) => a + b, 0), secs = ZOG.games.reduce((s, g) => s + (rec(g).t || 0), 0), big = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  $('sums').innerHTML = big(all.toLocaleString('en-US'), all === 1 ? 'game finished' : 'games finished') + big(`${GS.length}<small> of ${ZOG.games.length}</small>`, 'games tried') + big(secs < 60 ? '0 min' : spent(secs), db.since ? `played since ${DATE(db.since, { month: 'short', day: 'numeric' }).replace(' ', '\u00a0')}` : 'played');
  $('riches').innerHTML = `${COIN}<p><b>${told()} ${coins() === 1 ? 'coin' : 'coins'}</b>A hint costs ${PRICE}, or 1 on Easy, and an undo ${UNDO}. In the games that are only for fun, a hint costs ${FUN.hint}, or ${FUN.easy} on Easy, and an undo ${FUN.undo}. Finishing without hints pays 1 to 5, or ${PAY[1][0]} to ${PAY[1][4]} in the games that teach something, and endless runs pay by how far you get. ${db.school ? db.play > 0 ? `${TREAT} minutes with the fun games cost ${db.play}.` : '' : `All three daily trials without a hint pay ${SPOTLESS} extra, and swapping one of them for another game costs ${TRADE}.`}</p>`; sureCoins();
  $('crowns').innerHTML = `<h2>Daily crowns</h2><div class="ladder">${[1, 2, 3].map(k => `<span class="got">${crown(k, 48)}<b>${wins.filter(v => v === k).length}</b><small>${['', 'Rusty', 'Silver', 'Golden'][k]}</small></span>`).join('')}</div><p>${n ? `You're on a ${days(n)}.` : 'Win a daily trial to start a streak.'}${long > n ? ` Your longest was ${long} ${long === 1 ? 'day' : 'days'}.` : n > 1 ? ' That\'s your longest yet!' : ''}</p>`;
  $('each').innerHTML = `<h2>Your games</h2>${GS.length ? '' : '<p>Every game you play shows up here, with what you finished and your best times.</p>'}`;
  for (const { g, R, L, n } of GS) {
    const d = document.createElement('details'), lead = [n ? `${n.toLocaleString('en-US')} finished` : L.length ? '' : 'Nothing finished yet', R.t >= 60 ? spent(R.t) : ''].filter(Boolean).join(' · ') || L[0][2];
    const heads = g.levels[L.length ? L[0][0] : Object.keys(g.levels)[0]].solo ? '' : '<th>Finished</th>', solo = !heads;
    d.innerHTML = `<summary>${art(g)}<span><b>${g.name}</b><small>${lead}</small></span></summary>${L.length ? `<table><tr><th>${solo ? 'Test' : 'Level'}</th>${heads}<th>Best</th></tr>${L.map(([lv, k, best]) => `<tr><td>${g.levels[lv].full}</td>${solo ? '' : `<td>${k || ''}</td>`}<td>${best}</td></tr>`).join('')}</table>` : ''}<button class="text">${n || L.length ? 'Play again' : 'Give it another go'}</button>`;
    d.querySelector('button').onclick = () => go({ id: g.id }); $('each').append(d);
  }
}
/** Coins that don't depend on doing without hints, for people who need some: lessons, starter levels, and each game's welcome. Everything in the list goes straight there. */
function sureCoins() {
  const box = $('sure'), all = ZOG.games.filter(g => allowed(g) && !fun(g)), row = (name, what, L, open) => {
    if (!L.length) return; const d = document.createElement('details'), few = 8; d.className = 'ways'; d.open = open; d.innerHTML = `<summary><span>${name}<small>${what}</small></span></summary><div class="chips"></div>`; const c = d.lastChild;
    const put = L => L.forEach(([g, to, n]) => { const b = document.createElement('button'); b.innerHTML = `${g.name}${n ? `<small>${n}</small>` : ''}`; if (n) b.setAttribute('aria-label', `${g.name}, ${n} to go`); b.onclick = () => go(to); c.append(b); }); put(L.slice(0, few));
    if (L.length > few) { const b = document.createElement('button'); b.className = 'text'; b.textContent = `${L.length - few} more`; b.onclick = () => { b.remove(); put(L.slice(few)); }; c.append(b); } box.append(d);
  }, recent = (a, b) => (rec(b).t || 0) - (rec(a).t || 0), little = g => Object.keys(g.levels).find(lv => g.levels[lv].little && !g.levels[lv].off && numOf(g, lv) <= STARTERS);
  box.innerHTML = '<h2>Guaranteed coins</h2><p>These are yours whether you use hints or not.</p>';
  row('Lessons', `${LESSON} coins each, and hints are free`, all.map(g => { const lv = Object.keys(g.levels).find(k => g.levels[k].track && !g.levels[k].solo), n = lv ? g.levels[lv].last - numOf(g, lv) + 1 : 0; return n > 0 && [g, { id: g.id, lv }, n]; }).filter(Boolean), true);
  row('Starter levels', `1 coin each for the first ${STARTERS}, and hints are free`, all.filter(little).sort(recent).map(g => [g, { id: g.id, lv: little(g) }, STARTERS - numOf(g, little(g)) + 1]));
  row('Welcome coins', `${ZOG.many(hello(), 'coin')} from every game, for the first thing you finish in it`, all.filter(g => !rec(g).hello).sort(recent).map(g => [g, { id: g.id }]));
}
$('tostats').innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 20v-6M12 20V5M19 20v-10" stroke-width="3.500"/></svg>'; $('tostats').onclick = $('purse').onclick = () => go({ stats: 1 });

/** A game's settings, as a list of boxes to tick. */
function settings(g, box, changed) {
  if (g.looks) {
    const row = document.createElement('div'); row.className = 'looks'; row.innerHTML = g.looks.map((q, i) => `<button aria-pressed="${i === lookOf(g)}"><i style="background:linear-gradient(135deg,${q.theme.bg} 50%,${q.board.paper} 50%);border-color:${q.theme.hot}"></i>${q.name}</button>`).join(''); box.append(row);
    [...row.children].forEach((b, i) => { b.onclick = () => { db.opt[g.id + '.look'] = i; save(); theme(look(g)); [...row.children].forEach((c, k) => c.setAttribute('aria-pressed', k === i)); if (changed) changed(); }; });
  }
  for (const o of g.options || []) {
    if (o.phone && ZOG.mouse()) continue; // nothing to tilt on a computer
    const l = document.createElement('label');
    if (o.list) { // one of several
      const q = document.createElement('select'), now = opt(g, o.key); q.innerHTML = o.list.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); q.value = now; l.className = 'which'; l.append(o.label, q);
      q.onchange = () => { db.opt[g.id + '.' + o.key] = q.value; save(); if (changed) changed(); }; box.append(l); continue;
    }
    l.innerHTML = '<input type="checkbox">'; l.append(o.label);
    l.firstChild.checked = opt(g, o.key);
    l.firstChild.onchange = e => { db.opt[g.id + '.' + o.key] = e.target.checked; save(); theme(look(g)); if (changed) changed(); };
    box.append(l);
  }
}
function menu(g) {
  const Q = luck(), on = Q.id === g.id; $('luck').hidden = !on; if (on) { $('luck').innerHTML = `${DIE}<span>${Q.n < LUCKS ? `Win something here today for <b class="sack">+${LUCK}${COIN}</b>` : 'Your surprise game'}</span><button>Roll again</button>`; $('luck').lastChild.onclick = () => { const id = surprise(g.id); history.replaceState({ id }, ''); show({ id }); }; }
  like(g); $('art').innerHTML = art(g); $('name').textContent = g.name; $('goal').textContent = g.goal;
  $('levels').innerHTML = ''; $('opts').innerHTML = ''; $('more').innerHTML = '';
  const R = rec(g);
  const auto = !g.pick && !g.main && !g.list, first = g.pick ? picked(g) : auto ? lastOn(g) : g.main, sets = g.sets && setsOf(g), front = sets ? sets.find(S => S.includes(first)) || sets[0] : auto ? upFront(g) : [], all = shown(g).filter(lv => !g.pick || lv === first || g.levels[lv].off); let rest = null;
  const later = () => { if (!rest) { rest = document.createElement('details'); rest.className = 'ways'; const L = all.filter(lv => lv !== first && !front.includes(lv) && live(g, lv)); rest.open = g.main ? !!L.length : !front.includes(first); rest.innerHTML = `<summary>${g.ways || 'More ways to play'}${L.length ? '<small>In progress</small>' : ''}</summary>`; } return rest; };
  const row = (lv, L, main) => {
    const b = document.createElement('button'), on = live(g, lv), num = numOf(g, lv), did = L.daily && R.days && R.days[num]; // below 0 for a day that was played and missed
    if (main) b.className = 'main'; b.innerHTML = `<b>${main ? 'Play' : L.name}</b><span>${apart(L) ? L.info(num) : main && (g.main && L.stages || auto && (L.stages || !front.includes(lv))) ? `${L.full}. ${L.info}` : L.info}${R.best[lv] !== undefined && !g.noTime && !L.noTime && !L.stages ? ' · best ' + time(R.best[lv]) : ''}${L.best && (R.peak || R.tests || R.top) && L.best(R.peak, R) ? ' · ' + L.best(R.peak, R) : ''}</span><span class="num${on ? ' live' : ''}">${did ? did < 0 ? 'Missed' : 'Solved ' + time(did) : L.last && num > L.last ? 'All done' : L.own ? '' : `${on ? 'Continue' : lone(L) ? main ? '' : 'Play' : L.daily ? '' : L.stages ? step_(L) : unitOf(g, lv)[0].toUpperCase() + unitOf(g, lv).slice(1)} ${lone(L) ? '' : L.daily ? DATE(num, { month: 'short', day: 'numeric' }) : num}`}</span>`;
    if (L.stages && starSum(g, lv)) b.firstChild.nextSibling.append(` · ${starSum(g, lv)} stars`); if (won3(g, lv)) b.firstChild.nextSibling.append(` · ${won3(g, lv)} of ${doneOf(g, R, lv) * 3} stars`);
    b.disabled = !!did; b.onclick = () => go(L.own ? { list: 1, id: g.id } : L.stages ? { id: g.id, lv, map: 1 } : { id: g.id, lv }); return b;
  }, title = (t, box) => { const h = document.createElement('h3'); h.textContent = t; box.append(h); };
  /** The switch: one small button for each level, in rows of about the same length. */
  const choose = (L, label, name = lv => g.levels[lv].name, now = lv => lv === first, going = lv => auto && live(g, lv)) => {
    const box = document.createElement('div'), wide = Math.max(...L.map(lv => name(lv).length)) * 7.2 + 20, cols = Math.max(2, Math.min(L.length, Math.floor(Math.min(364, innerWidth - 32) / wide))), rows = Math.ceil(L.length / cols); box.className = 'choice'; box.style.setProperty('--c', Math.ceil(L.length / rows)); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label);
    box.innerHTML = L.map(lv => `<button aria-pressed="${now(lv)}"${going(lv) ? ` class="on" aria-label="${name(lv)}, in progress"` : ''}>${name(lv)}</button>`).join('');
    [...box.children].forEach((b, i) => { b.onclick = () => { const k = $('levels').querySelectorAll('.choice').length > 1 && box.nextSibling ? 0 : -1; db.opt[g.id + '.pick'] = L[i]; save(); const y = scrollY, open = rest && rest.open; menu(g); const d = $('levels').querySelector('.ways'); if (d) d.open = open; scrollTo(0, y); [...$('levels').querySelectorAll('.choice')].at(k).children[i].focus({ preventScroll: true }); }; }); $('levels').append(box);
  };
  if (sets) { // which game: it goes to the same level there, if there is one
    const same = S => S.includes(first) ? first : S.find(lv => live(g, lv)) || S.find(lv => g.levels[lv].name === g.levels[first].name) || S.find(lv => !g.levels[lv].little) || S[0], to = sets.map(same);
    choose(to, 'Which game?', lv => g.sets[to.indexOf(lv)], lv => lv === first, lv => lv !== first && sets[to.indexOf(lv)].some(q => live(g, q)));
  }
  if (first) $('levels').append(row(first, g.levels[first], true));
  if (g.pick) choose(pickable(g), g.pick); else if (front.length > 1) { if (g.levels[front[0]].head && !sets) title(g.levels[front[0]].head, $('levels')); choose(front, 'Levels'); }
  for (const [lv, L] of all.map(lv => [lv, g.levels[lv]]).sort((a, b) => apart(b[1]) - apart(a[1]))) { // whatever isn't on the switch
    if (front.includes(lv) || lv === first && !auto || sets && !apart(L) && !L.off) continue; const box = apart(L) || g.list || g.pick ? $('levels') : later(); if (L.head) title(L.head, box); box.append(row(lv, L));
    if (L.daily && R.share && R.share[0] === numOf(g, lv)) { const b = document.createElement('button'); b.className = 'text'; b.textContent = 'Copy my result'; b.onclick = () => pass1(b, R.share[1]); box.append(b); }
  }
  if (rest) $('levels').append(rest);
  const many = g.looks || (g.options || []).length > 2, set = many ? document.createElement('details') : $('opts');
  const redo = (g.shows || g.own) && (() => { const y = scrollY; menu(g); const d = $('opts').querySelector('details'); if (d) d.open = true; scrollTo(0, y); }); // a setting that changes the switch, or the boards
  if (many) { set.innerHTML = '<summary>Settings</summary>'; settings(g, set, redo); } else settings(g, set, redo);
  if (g.deals && first && !g.levels[first].luck) { // two people can play the same one
    const b = document.createElement('button'); b.className = 'text'; b.textContent = 'Deal by number'; $('opts').append(b);
    b.onclick = () => { const f = document.createElement('form'); f.className = 'bynum'; f.innerHTML = '<label>Deal number<input type="text" inputmode="numeric" maxlength="6" autocomplete="off"></label><button class="key">Play</button>'; b.replaceWith(f); const q = f.querySelector('input'); q.focus(); f.onsubmit = e => { e.preventDefault(); const n = parseInt(q.value.replace(/\D/g, ''), 10); if (n > 0) go(n === numOf(g, first) ? { id: g.id, lv: first } : { id: g.id, lv: first, n }); else q.focus(); }; };
  }
  if (g.rules) {
    const b = document.createElement('button');
    b.className = 'text'; b.textContent = 'How to play'; b.onclick = () => go({ id: g.id, help: 1 });
    $('opts').append(b);
  }
  const kin = g.like && ZOG.get(g.like); if (allowed(kin)) { const b = document.createElement('button'); b.className = 'text'; b.textContent = `Like this? Try ${kin.name}`; b.onclick = () => go({ id: kin.id }); $('opts').append(b); }
  if (!db.school) { const b = document.createElement('button'); b.className = 'text'; b.textContent = 'Feedback'; b.onclick = () => go({ mail: 1, about: g.id }); $('opts').append(b); }
  if (Object.keys(g.levels).some(lv => won3(g, lv))) { const b = document.createElement('button'); b.className = 'text'; b.textContent = olds(g); b.onclick = () => go({ id: g.id, map: 1, past: 1 }); $('opts').append(b); }
  if (many) $('opts').append(set); $('opts').classList.toggle('tall', !!many || (g.options || []).some(o => o.list) || (g.options || []).length > 0 && [...$('opts').children].reduce((a, e) => a + e.textContent.length * 7.4 + (e.tagName === 'LABEL' ? 44 : 16), 0) > Math.min(350, innerWidth - 40)); // too much for one line
  if (g.page) { const box = document.createElement('div'); g.page(R, box, { g, go: (lv, n) => go({ id: g.id, lv, n }), redo: () => menu(g), pick: first, name: lv => g.levels[lv].name, save }); if (box.firstChild) $('more').append(box); }
  if (g.tally) { const box = document.createElement('div'); wins(g, R, box); if (box.firstChild) $('more').append(box); }
  if (g.stats || Object.values(g.levels).some(L => L.daily)) stats(g, R, $('more'));
  setTimeout(() => warm(g), 200);
}
/** Card games keep count of wins and losses: [won, lost, wins in a row, the most in a row] for each level. Starting a deal over, or taking a new one, is a loss once it's well under way. */
const tallyOf = (g, lv) => { const T = rec(g).tally = rec(g).tally || {}; return T[lv] = T[lv] || [numOf(g, lv) - 1 - ((rec(g).past || {})[lv] || 0), 0, 0, 0]; };
const counts = () => !!G.g.tally && !G.D && G.p.num === numOf(G.g, G.lv); // not a deal from before, or one picked by its number
function tally(good) { if (!counts()) return; const q = tallyOf(G.g, G.lv); if (good) { q[0]++; q[2]++; q[3] = Math.max(q[3], q[2]); } else { q[1]++; q[2] = 0; } }
const underWay = () => counts() && !G.won && G.hist.length > 4; let dropped = null; // dropped = a deal that was started over, in case that's taken back
function wins(g, R, box) {
  const T = R.tally || {}, all = Object.keys(g.levels).filter(lv => T[lv] && T[lv][0] + T[lv][1]); if (!all.length) return; const name = lv => g.levels[lv].name + (g.levels[lv].luck && Object.values(g.levels).some(L => !L.luck && L.name === g.levels[lv].name) ? ', any deal' : '');
  box.innerHTML = `<h2>Your record</h2><table><tr><th>Level</th><th>Won</th><th>In a row</th><th>Win rate</th></tr>${all.map(lv => { const [w, l, n, most] = T[lv]; return `<tr><td>${name(lv)}</td><td>${w}</td><td>${n}${most > n ? ` (best ${most})` : ''}</td><td>${Math.round(w / (w + l) * 100)}%</td></tr>`; }).join('')}</table><p>Starting over, or taking a new deal, counts as a loss once you're well under way. A deal you picked by its number doesn't count.</p>`;
}
/** How it's gone so far: a line for each level, and a calendar if there's a daily one. */
function stats(g, R, box) {
  const sum = R.sum || {}, days = Object.keys(R.days || {}).map(Number).filter(d => R.days[d] > 0), day = today(), n = lv => g.levels[lv].daily ? days.length : numOf(g, lv) - 1, all = Object.keys(g.levels).filter(lv => n(lv) && !g.levels[lv].track);
  if (g.stats && all.length) { box.innerHTML += `<h2>Your record</h2><table><tr><th>Level</th><th>Solved</th><th>Best</th><th>Average</th></tr>${all.map(lv => `<tr><td>${g.levels[lv].name}</td><td>${n(lv)}</td><td>${R.best[lv] === undefined ? '' : time(R.best[lv])}</td><td>${sum[lv] ? time(Math.round(sum[lv][1] / sum[lv][0])) : ''}</td></tr>`).join('')}</table>`; }
  if (!Object.values(g.levels).some(L => L.daily)) return;
  const month = document.createElement('div'); box.append(month); const had = new Set(days); let run = 0, best = 0; for (let d = had.has(day) ? day : day - 1; had.has(d); d--) run++; for (const d of had) if (!had.has(d - 1)) { let n = 1; while (had.has(d + n)) n++; best = Math.max(best, n); }
  if (best) { const p = document.createElement('div'); p.className = 'inrow'; p.innerHTML = `<b>${run}</b><span>${run === 1 ? 'day' : 'days'} in a row${had.has(day) ? '' : run ? '. Solve today\'s to keep it going.' : '. Solve today\'s to start again.'}<small>Your best: ${best}</small></span>`; month.before(p); }
  const lv = Object.keys(g.levels).find(k => g.levels[k].daily), did = d => days.includes(d), miss = d => !!R.days && R.days[d] < 0, half = d => R.games[lv + d];
  monthly(month, { day, start: Math.min(day - 365, ...days), mark: d => did(d) ? `<svg viewBox="0 0 20 20"><path d="${STAR}" fill="currentColor"/></svg>` : '', tell: d => did(d) ? 'solved' : miss(d) ? 'missed' : half(d) ? 'started' : 'not solved', miss, play: d => go({ id: g.id, lv, n: d }),
    say: (k, all) => k === all ? `Every single day solved! What a month.` : `${k ? `${k} of ${all} days solved this month.` : `Tap a day to play its ${g.unit || 'puzzle'}.`}` });
}

/* ---------- Games with stages: a map of stars, plus whatever pages the game adds ---------- */
const STAR = 'M10 1.500l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1-5.4-3-5.4 3 1.2-6.1-4.5-4.2 6.1-.700z';
const stars = (n, w) => `<i class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(k => `<svg viewBox="0 0 20 20" width="${w}" height="${w}"><path class="${k <= n ? 'on' : ''}" d="${STAR}"/></svg>`).join('')}</i>`;
/** Where the stars of a map are written down. A game with more than one map has a list for each. */
const starBook = (g, lv) => { const R = rec(g), k = g.split ? 'stars_' + lv : 'stars'; return R[k] = R[k] || {}; };
const starSum = (g, lv) => ZOG.starsOf({ stars: starBook(g, lv) }), won3 = (g, lv) => { const T = (rec(g).got || {})[lv]; return T && g.rate && !g.levels[lv].daily ? Object.values(T).reduce((a, b) => a + b, 0) : 0; };
const olds = g => `Earlier ${/(s|sh|ch|x)$/.test(g.unit || '') ? g.unit + 'es' : /y$/.test(g.unit || '') && !/[aeo]y$/.test(g.unit) ? g.unit.slice(0, -1) + 'ies' : (g.unit || 'puzzle') + 's'}`;
/** The boards you've already finished, with the stars you got, to play again for the rest. */
function past(g) {
  const R = rec(g), box = $('stages'), last = (db.last || []).find(q => q[0] === g.id); $('mapname').textContent = olds(g); $('wallet').innerHTML = $('tabs').innerHTML = ''; box.innerHTML = '<p>Tap one to play it again for more stars.</p>';
  for (const [lv, L] of Object.entries(g.levels)) {
    const T = (R.got || {})[lv], n = numOf(g, lv) - 1; if (!T || n < 1 || L.daily || L.own) continue; const d = document.createElement('details'), row = document.createElement('div'); d.open = last && last[1] === lv; row.className = 'land';
    d.innerHTML = `<summary>${L.full} <small>${won3(g, lv)} of ${n * 3} stars</small></summary>`; for (let k = n; k > 0; k--) { const b = document.createElement('button'); b.innerHTML = `<b>${k}</b>${stars(T[k] || 0, 14)}`; b.setAttribute('aria-label', `${L.full} ${k}, ${T[k] || 0} of 3 stars`); b.onclick = () => go({ id: g.id, lv, n: k }); row.append(b); } d.append(row); box.append(d);
  } if (box.children[1] && !box.querySelector('[open]')) box.children[1].open = true;
}
function map(g, lv, tab) {
  const R = rec(g), at = numOf(g, lv), S = starBook(g, lv), wallet = () => g.coin + (R.bones || 0);
  const L = g.levels[lv], pages = Object.keys(g.shops || {}); $('mapname').textContent = L.name; $('wallet').innerHTML = pages.length ? wallet() : ''; $('wallet').title = g.coins || '';
  $('tabs').innerHTML = ''; const box = $('stages'), spend = () => { save(); $('wallet').innerHTML = wallet(); };
  if (pages.length) for (const t of ['Stages', ...pages]) { const b = document.createElement('button'); b.textContent = t; b.className = t === tab ? 'on' : ''; b.onclick = () => { history.replaceState({ id: g.id, lv, map: 1, tab: t }, ''); map(g, lv, t); }; $('tabs').append(b); }
  if (pages.includes(tab)) return g.shops[tab](box, R, spend, golden());
  box.innerHTML = ''; if (L.how) { const t = document.createElement('p'); t.innerHTML = L.how; box.append(t); }
  const Q = L.per || 10, boss = n => !L.last && n % 10 === 0; for (let c = Math.floor((Math.min(at, L.last || at) - 1) / Q); c >= 0; c--) { // Q stages to a place
    const h = document.createElement('h2'), row = document.createElement('div'); let sum = 0; row.className = 'land'; if (Q === 8) row.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
    for (let n = c * Q + 1; n <= c * Q + Q; n++) {
      const b = document.createElement('button'), k = S[n] || 0; sum += k;
      b.className = (n === at ? 'at' : '') + (boss(n) ? ' boss' : ''); b.disabled = n > at + (L.ahead || 0); b.innerHTML = `<b>${n}</b>${boss(n) ? '<small>Boss</small>' : ''}${n < at ? stars(k, 14) : n === at ? '<em>Play</em>' : ''}`; b.setAttribute('aria-label', `${step_(L)} ${n}`);
      b.onclick = () => go({ id: g.id, lv, n }); row.append(b);
    }
    h.innerHTML = `${g.land(c)} <small>${sum} of ${Q * 3} stars</small>`; box.append(h, row);
    if (c === Math.floor((Math.min(at, L.last || at) - 1) / Q)) { // what's still to come, right under where you are
      const next = L.last ? ZOG.range(Math.ceil(L.last / Q)).slice(c + 1) : [c + 1]; if (!next.length) continue; const h2 = document.createElement('h2'), list = document.createElement('div'); h2.textContent = 'Still to come'; list.className = 'locked';
      list.innerHTML = next.map(k => `<span${g.shades ? ` style="background:${g.shades(k)[0]};color:${g.shades(k)[1]}"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor"/></svg><b>${g.land(k)}</b><small>${k * Q + 1} to ${L.last ? Math.min(L.last, k * Q + Q) : k * Q + Q}</small></span>`).join(''); box.append(h2, list);
    }
  }
  board(g, lv);
}

/* ---------- Playing ---------- */
const TRAILS = new WeakMap(); // the moves behind each half-played board, so Undo still works after a look at the rules
async function play(g, lv, d, n, back) {
  const D = d === undefined ? null : daily(), day = D && (back === undefined ? D.day : back);
  if (D && (!box(D, day) || !D.log[day] || D.log[day][d] !== null || picks(day)[d].g !== g)) return history.back(); // already finished, or swapped for another game, or it was yesterday's, or a day that's no longer open
  if (!D && fun(g) && !(db.fun > 0)) { const k = n || numOf(g, lv), old = rec(g).games[slot(g, lv, k)], at = nav; if (!(aside && aside.key === heldKey(g, slot(g, lv, k), k)) && (!old || old.num !== undefined && old.num !== k)) return toll(g, () => { if (at === nav) play(g, lv, d, n); }); } // a game that's under way costs nothing
  const me = nav, slow = setTimeout(() => { if (me === nav) $('wait').hidden = false; }, 120);
  const L = g.levels[lv], num = n || numOf(g, lv), urgent = rush = D ? 'daily' + day + d : [g.id, lv, num].join(), p = await (D ? dailyBoard(D, d, day) : board(g, lv, num));
  clearTimeout(slow); if (rush === urgent) rush = null;
  if (me !== nav) return; // backed out while waiting
  $('wait').hidden = true;
  for (const q of PAGES) $(q).hidden = q !== 'play';
  const R = rec(g), old = R.games[slot(g, lv, num)], kept = inHand(g, slot(g, lv, num), p, D && day) || (D ? box(D, day).games[d] : L.stages || L.daily || num !== numOf(g, lv) ? old && old.num === num && old.rev === p.rev && old : live(g, lv) && old); R.met = 1; for (const k in db.news) if (k.split(' ')[0] === g.id) db.news[k] = 0; if (!D && !g.pick && !g.main && !L.daily) db.opt[g.id + '.pick'] = lv; if (!D) db.last = [[g.id, lv], ...(db.last || []).filter(q => q[0] !== g.id)].slice(0, 4);
  $('title').textContent = L.called && !D ? L.called(p.num, p) : L.solo && !D ? L.name : L.turns ? `${g.name} · Player ${turnOf(g, lv) + 1}` : L.own ? `${g.name} · ${L.own === 'kin' ? g.levels.own.name : 'Your words'}` : L.daily ? DATE(p.num, { month: 'long', day: 'numeric' }) : `${g.name} · ${D ? 'Daily ' + L.name.toLowerCase() + (day === D.day ? '' : ', ' + DATE(day, { month: 'short', day: 'numeric' })) : L.stages ? step_(L) + '\u00a0' + p.num : lone(L) ? L.full : called(g, lv, p.num)}`;
  const el = $('board');
  el.className = 'b-' + g.id; $('play').className = 'screen p-' + g.id; for (const q of [el, $('pad')]) { q.innerHTML = ''; q.removeAttribute('style'); q.onclick = null; } // games share these, so clear what the last one set
  G = { g, lv, p, D, d, slot: slot(g, lv, num), s: kept ? kept.s : g.start(p, R), rec: R, stage: !!L.stages && !D, pair: L.turns ? `Player ${turnOf(g, lv) + 1}` : '', secs: kept ? kept.secs : 0, hist: kept ? TRAILS.get(kept) || untrail(kept) : [], hint: null, won: false, beat: kept && kept.beat || { t: 0, w: 3, n: [], h: [] }, el, pad: $('pad'),
    opt: k => opt(g, k), look: lookOf(g) };
  const mine = G, here = f => (...a) => { if (G === mine) return f(...a); }; // a game that was left can't act on the one that's open now
  Object.assign(G, { commit: here(commit), snap: here(snap), live: here(redraw), draw: here(draw), check: here(after), undo: () => $('undo').onclick(), tip: () => $('hint').onclick() });
  G.day = D && day; G.alive = () => G === mine && !document.hidden; G.point = (i, j) => { K = { G, i, j }; aim(); }; G.aim = () => { if (K && K.G === G) aim(); }; G.pick = id => { if (K && K.G === G) { K.id = id; aim(); } }; G.spot = () => K && K.G === G && K.i !== undefined ? [K.i, K.j] : null; G.keys = () => !!K && K.G === G; G.at = () => K && K.G === G ? K.id : undefined;
  const act = runs(g, lv), fixed = !!(g.noUndo || L.noUndo); $('undo').hidden = fixed || act || !!g.noBack; $('clear').hidden = fixed; $('hint').hidden = act; unask(); G.first = (act || g.noBack) && !kept && JSON.stringify(G.s); $('pause').hidden = !g.rest; $('print').hidden = !g.print || L.paper === false || !!L.moves || !!p.draw || !!window.ZogApp && !ZogApp.print; $('rest').hidden = true; showClock();
  const more = passable() && !!g.redeal; $('swap').hidden = !more; $('undo').parentNode.classList.toggle('four', more); $('undo').parentNode.classList.toggle('one', (fixed || act && !g.fast) && !g.again); $('undo').parentNode.classList.toggle('two', g.again ? act : !!g.fast || !!g.noBack && !fixed);
  $('again').hidden = !g.again; $('again').textContent = g.again || ''; // plays something back: view.again has on() and go()
  $('fast').hidden = !g.fast; G.fast = g.fast ? +db.opt[g.id + '.fast'] * (db.opt[g.id + '.fast'] === true ? 2 : 1) || 1 : 1; $('fast').textContent = SPEEDS[G.fast];
  $('note').textContent = ''; G.tall = shape(); const run = far(g, p, G.s); brought = run ? run.k : 0; $('pocket').dataset.t = ''; lay(g); fit(); draw(); if (ZOG.mouse()) { G.el.tabIndex = -1; G.el.focus({ preventScroll: true }); } /* so Tab goes on to the buttons under the board, and not to the one that leaves */
}
/** How tall the space for the board is, next to its width. Card tables use it to fill the screen, so they're laid out again when the phone turns. */
const shape = () => $('stage').clientHeight / $('stage').clientWidth, empty = () => { for (const q of [G.el, G.pad]) { q.innerHTML = ''; q.removeAttribute('style'); q.onclick = null; } };
/** Lays out the board. The buttons under it take some of the space, and how much is only known once they're there, so then a card table is laid out once more. */
const lay = g => { G.view = g.view(G); if (!g.room) return; const t = shape(); if (Math.abs(t - G.tall) < .05) return; G.tall = t; empty(); G.view = g.view(G); };
addEventListener('resize', () => requestAnimationFrame(() => {
  const t = G && G.g.room && shape(); if (!t || Math.abs(t - G.tall) < .05) return;
  G.tall = t; empty(); lay(G.g); fit(); G.view.draw();
}));
function fit() {
  if (!G) return;
  const st = $('stage'), a = G.view.w / G.view.h, w = Math.min(st.clientWidth, st.clientHeight * a);
  G.el.style.width = Math.floor(w) + 'px'; G.el.style.height = Math.floor(w / a) + 'px';
}
new ResizeObserver(fit).observe($('stage'));

function draw() {
  const { g, p, s } = G, word = G.say, hint = G.hint || typeof word === 'object' && word, note = $('note'); ZOG.hear(G); // a game says something in plain words, and anything with buttons comes as { text, label, go }
  G.view.draw(); if (!runs(g, G.lv) || g.hint) tag(); aim();
  $('clock').textContent = clock(); pocket();
  $('undo').disabled = !G.hist.length || G.won; if (g.again) $('again').disabled = !G.view.again.on();
  const still = !runs(g, G.lv) && !G.hist.length && JSON.stringify(s) === JSON.stringify(g.start(p, G.rec)), other = still && passable() && !g.redeal; $('swap').disabled = G.won; $('clear').disabled = G.won || still && !other; if (other !== G.other) { G.other = other; G.since = Date.now(); if (!asked) unask(); }
  $('hint').disabled = G.won;
  if (G.won) return;
  if (hint) {
    note.innerHTML = '<p></p><div class="row"><button class="text" id="do"></button><button class="text" id="no">Close</button>' + (helps(hint) && !hint.go && !G.D && !g.levels[G.lv].track ? sack() : '') + '</div>';
    note.firstChild.textContent = hint.text;
    $('do').textContent = hint.lost ? 'Go back to a good spot' : hint.label; $('do').hidden = !hint.act && !hint.lost && !hint.back && !hint.go; $('do').onclick = () => hint.go ? hint.go() : hint.lost ? rescue() : hint.back ? retreat(hint.back) : follow(hint.act);
    $('no').onclick = () => { G.hint = G.say = null; draw(); };
  } else note.textContent = word || g.status(p, s, G);
}
/** Stuck: looks back through the moves made for the latest position that can still be won, and offers to go there. */
async function rescue() {
  const mine = G, { g, p, hist: H } = G, end = Date.now() + 4000, rest = () => new Promise(f => setTimeout(f, 30)), why = G.hint.text.replace(/\. .*/, '.');
  const can = t => { const h = g.hint(p, JSON.parse(t), mine); return !!h && !!h.act && !h.unsure; }, len = H.length, gone = () => G !== mine || H.length !== len || !G.hint || !G.hint.lost;
  $('note').textContent = 'Looking back…'; await rest(); if (gone()) return;
  if ((!len || !can(H[0])) && g.levels[G.lv].luck && passable()) G.hint = { text: 'I can\'t find a way to win this deal. It was shuffled at random, and some of those can\'t be won.', label: 'New deal', go: pass };
  else if (!len || !can(H[0])) { const first = g.start(p, G.rec); G.hint = { text: `${why} The moves that led here are too long ago to take back, but ${can(JSON.stringify(first)) ? 'if you start over, hints can take you all the way.' : 'you can start over.'}`, label: 'Start over', act: s => { const { tips } = s; for (const k of Object.keys(s)) delete s[k]; Object.assign(s, first); if (tips) s.tips = tips; } }; }
  else {
    let a = 0, b = len - 1; while (a < b && Date.now() < end) { const c = (a + b + 1) >> 1; if (can(H[c])) a = c; else b = c - 1; await rest(); if (gone()) return; }
    const n = len - a; G.hint = { text: `${why} ${n > 1 ? `Take back your last ${n} moves` : 'Take back your last move'} and it can still be done.`, label: n > 1 ? `Take back ${n}` : 'Take it back', back: n };
  }
  draw();
}
/** Undo several moves at once, out of a dead end that a hint has found. That's free. */
function retreat(n) { const { tips } = G.s; G.hist.length -= n - 1; takeBack(); if (tips) { G.s.tips = tips; store(); draw(); } }
/* Thinking shouldn't turn the screen off, so it stays on for four minutes after each touch while a game is open. */
let lamp = null, dusk = 0;
function bright(on) {
  clearTimeout(dusk); if (on) dusk = setTimeout(() => bright(false), 24e4);
  if (window.ZogApp && window.ZogApp.bright) return window.ZogApp.bright(on);
  if (!on) { if (lamp && lamp.release) lamp.release().catch(() => {}); lamp = null; return; }
  if (lamp || !navigator.wakeLock) return; const mine = lamp = {}; navigator.wakeLock.request('screen').then(w => { if (lamp !== mine) return w.release(); lamp = w; w.onrelease = () => { if (lamp === w) lamp = null; }; }).catch(() => { if (lamp === mine) lamp = null; });
}
const showClock = () => { $('clock').hidden = !!G.g.levels[G.lv].noTime && !G.g.clock || !!G.g.options && G.g.options.some(o => o.key === 'time') && !opt(G.g, 'time'); };
const clock = () => (G.g.clock && G.g.clock(G.p, G.s)) ?? time(G.secs);
/* A run that's too big to save (held) is only kept in hand, so you can read the rules and carry on where you were. It's gone once another game is opened or the app is closed. */
let aside = null; const heldKey = (g, slot, num, day) => [g.id, slot, num, day || ''].join(), inHand = (g, slot, p, day) => aside && aside.key === heldKey(g, slot, p.num, day) && aside.rev === p.rev ? aside : null;
function store() {
  if (G) aside = G.g.held && !G.won ? { key: heldKey(G.g, G.slot, G.p.num, G.day), rev: G.p.rev, s: G.s, secs: G.secs } : null;
  if (!G || G.won || G.g.noResume) return; // timed tests can't be picked up halfway
  const now = { num: G.p.num, rev: G.p.rev, s: G.s, secs: G.secs }; TRAILS.set(now, G.hist); if (G.hist.length && !$('undo').hidden) now.h = trail(G.hist, G.s);
  if (paced()) now.beat = G.beat; if (!G.D) rec(G.g).games[G.slot] = now; else { const S = box(G.D, G.day); if (S) S.games[G.d] = now; }
  save();
}
const leave = () => { store(); if (G) save(); }; // the time spent on a game is kept even when its board isn't
/** Remember this position for Undo. */
let moved = false; // for the sound of a move
function snap() { moved = true; G.hist.push(JSON.stringify(G.s)); if (G.hist.length > 500) G.hist.shift(); G.hint = G.say = null; }
function commit(fn) { if (G.won) return; snap(); const s = G.s; fn(s); if (G.s !== s) moved = false; after(); }
function after() {
  if (G.hist.length && G.hist[G.hist.length - 1] === JSON.stringify(G.s)) { G.hist.pop(); moved = false; } ZOG.hear(G, moved); moved = false;
  if (G.g.won(G.p, G.s)) return finish(true);
  if (G.g.lost && G.g.lost(G.p, G.s)) return finish(false);
  store(); draw();
}
function redraw() { draw(); }
const got3 = (L, d) => L.every((v, i) => i === d || v !== null && v >= 0); // the last of three
function finishDaily(good) {
  const { g, lv, D, d, day } = G, L = D.log[day], old = streak(D), again = !good && (g.arcade || g.retry || g.trial || g.noBack); // battles and games of chance can be tried again until they're won
  ZOG.noise(good ? got3(L, d) ? 'best' : 'win' : 'lose'); ended = Date.now(); G.won = true; G.hint = G.say = null; const clean = !tips()[1], open = L[d] === null; const S = box(D, day) || {}; if (open && !again) { L[d] = good ? G.secs : -1; if (!S.pace || S.pace.day !== day) S.pace = { day }; S.pace[d] = pace(G.beat, 5); }
  if (S.games) delete S.games[d];
  const n = streak(D), got = solved(L), T = (day === D.day ? (D.tips || {})[day] : S.tips) || {}, bare = good && got === 3 && !Object.values(T).some(q => q[1]), pay = good && open ? earn((clean ? d + 1 : 0) + (bare ? SPOTLESS : 0)) : ''; D.best = Math.max(D.best, n); save();
  G.el.classList.add(good ? 'won' : 'lost'); draw();
  $('note').innerHTML = `${good ? `<div class="earned">${crown(got, 54)}<p>${CROWNS[got]}${got === 3 ? '!' : ' won.'} ${g.noTime ? '' : `Won in ${time(G.secs)}. `}${n > old ? days(n) + '!' : got < 3 && L.includes(null) ? 'Win another trial to upgrade it.' : ''}${bare ? ' And not a single hint!' : ''}${pay}</p></div>` : `<p>${g.lost(G.p, G.s)}</p>`}<div class="row"><button class="go" id="next">${again ? 'Try again' : day === D.day ? 'Back to daily trials' : 'Back to ' + DATE(day, { month: 'long', day: 'numeric' })}</button></div>`;
  $('next').onclick = () => { if (again) { nav++; play(g, lv, d, undefined, day); } else history.back(); };
  if (!again && got && !L.includes(null)) { const b = document.createElement('button'); b.className = 'text'; b.textContent = 'Copy my result'; b.onclick = () => pass1(b, bragging(D, picks(day), day)); $('next').after(b); } // all three done
}
/* Two players on one device, one after the other: the very same board twice, and the better score wins. A level with turns: true works that way, in games with points(p, s) and tell(points), which says them in words.
   duel = { num: the round, a: what the first one got, w: rounds won }. Whoever went first goes second in the next round. */
const duel = (g, lv) => { const R = rec(g), D = R.duel = R.duel || {}, num = numOf(g, lv); if (!D[lv]) D[lv] = { num, w: [0, 0] }; if (D[lv].num !== num) { D[lv].num = num; delete D[lv].a; } return D[lv]; };
const turnOf = (g, lv) => { const q = duel(g, lv); return (q.num % 2 ? 0 : 1) ^ (q.a === undefined ? 0 : 1); };
function finishTurn() {
  const { g, lv, p, s } = G, R = rec(g), q = duel(g, lv), me = turnOf(g, lv), mine = g.points(p, s), who = i => `Player ${i + 1}`; let text = '', on = ''; ended = Date.now(); G.won = true; G.hint = G.say = null; delete R.games[G.slot]; just = { k: [g.id, lv, p.num].join(), p };
  if (q.a === undefined) { q.a = mine; text = `${who(me)}: ${g.tell(mine)}. Now hand it over. ${who(1 - me)} gets exactly the same ${g.unit || 'game'}.`; on = `${who(1 - me)}, your turn`; ZOG.noise('win'); }
  else { const a = q.a, best = mine === a ? -1 : mine > a ? me : 1 - me; delete q.a; if (best >= 0) q.w[best]++; R.num[lv] = p.num + 1; text = `${best < 0 ? `A tie! You both got ${g.tell(mine)}.` : `<b>${who(best)} wins</b>, ${g.tell(Math.max(a, mine))} to ${Math.min(a, mine).toLocaleString('en-US')}!`} Rounds won: ${q.w[0]} for player 1, ${q.w[1]} for player 2.`; on = 'Another round'; ZOG.noise('best'); }
  save(); G.el.classList.add('won'); draw(); const aside = g.aside && g.aside(p, s, true, R); $('note').innerHTML = `<p>${text}</p>${aside ? `<div class="aside">${aside}</div>` : ''}<div class="row"><button class="go" id="next">${on}</button></div>`; $('next').onclick = () => { nav++; play(g, lv); }; board(g, lv);
}
/** A finished stage: stars, pay, and on to the next. */
function finishStage(good) {
  const { g, lv, p, s } = G, R = rec(g), num = p.num; let head = `<p>${good ? '' : g.lost(p, s)}</p>`;
  ZOG.noise(good ? 'win' : 'lose'); ended = Date.now(); G.won = true; G.hint = G.say = null; delete R.games[G.slot]; just = { k: [g.id, lv, num].join(), p }; let got = 3; const gift = good ? lucky(g) : '', over = num === g.levels[lv].last, hints = tips()[1], fresh1 = num === numOf(g, lv);
  if (good) { const S = starBook(g, lv); got = Math.min(g.stars(p, s), hints ? 2 : 3); const pay = g.shops ? ` ${ZOG.reward(R, num, got)} ${g.coins} earned.` : ''; if (!g.shops) S[num] = Math.max(S[num] || 0, got); R.num[lv] = Math.max(numOf(g, lv), num + 1); head = `<div class="earned">${stars(got, 30)}<p>${g.extra(p, s)}${pay}${hints ? ' Do it without hints for all three stars.' : got < 3 && g.split ? ' ' + g.rate(p, s)[1] : ''}${payday(g, lv, fresh1 && !hints ? pays(g, lv, num) : 0)}${gift}</p></div>`; if (R.tips) delete R.tips[G.slot]; }
  save(); G.el.classList.add(good ? 'won' : 'lost'); draw();
  $('note').innerHTML = `${head}<div class="row"><button class="go" id="next">${!good ? 'Try again' : over ? 'Back to the map' : 'Next ' + step_(g.levels[lv]).toLowerCase()}</button>${good && got < 3 ? AGAIN : ''}${g.shops ? `<button class="text" id="shop">${Object.keys(g.shops)[0]}</button>` : ''}</div>`;
  $('next').onclick = () => good && over ? history.back() : onto(g, lv, good ? num + 1 : num); redo(g, lv, num);
  if (g.shops) $('shop').onclick = () => { wantTab = Object.keys(g.shops)[0]; history.back(); }; // the map is always the page before
  if (!over) board(g, lv);
}
const AGAIN = '<button class="text" id="again">Again for 3 stars</button>', redo = (g, lv, num) => { if ($('again')) $('again').onclick = () => onto(g, lv, num); };
/** Go on to another board of the same level. */
function onto(g, lv, n) { history.replaceState({ id: g.id, lv, n }, ''); nav++; play(g, lv, undefined, n); }
function finish(good) {
  if (G.D) return finishDaily(good);
  if (G.stage) return finishStage(good); if (G.pair) return finishTurn();
  const { g, lv, p, s } = G, { num } = p, R = rec(g), old = R.best[lv], hints = tips()[1], fresh1 = g.levels[lv].daily ? !(R.days || {})[num] : num === numOf(g, lv), act = runs(g, lv), best = good && !hints && (old === undefined || G.secs < old), rated = good && g.rate && g.rate(p, s, lv), mark = rated && hints && rated[0] === 3 ? [2, 'Do it without hints for all three stars.'] : rated, again = !good && (act || g.retry || G.slot === lv + '#');
  ZOG.noise(!good ? 'lose' : best && old !== undefined && !g.noTime && !g.levels[lv].noTime || mark && mark[0] === 3 && num < numOf(g, lv) ? 'best' : 'win'); ended = Date.now(); G.won = true; G.hint = G.say = null; const run = far(g, p, s), paid = !hints || sure(g, lv), pay = run ? hints ? '' : payday(g, lv, 0, run) : good && !s.nil ? payday(g, lv, !paid ? 0 : fresh1 ? owed(g, lv, num) : g.bonus && g.bonus(R, { lv, p, s }) ? 1 : 0) : '', gift = good && !s.nil || run && run.k ? lucky(g) : '', no = [(fresh1 || run) && !sure(g, lv) && !fun(g) && 'coins', !g.noTime && !g.levels[lv].noTime && 'best time'].filter(Boolean).join(' or ');
  if (best) R.best[lv] = G.secs; tally(good); dropped = null;
  if ((good || !act && !g.retry) && !g.levels[lv].daily && num <= numOf(g, lv)) R.num[lv] = Math.max(numOf(g, lv), num + 1); // retry: a lost puzzle can be tried again
  if (g.levels[lv].daily) { const D = R.days = R.days || {}, was = D[num]; D[num] = good ? Math.min(was > 0 ? was : Infinity, Math.max(1, G.secs)) : was || -1; if (was < 0) D[num] = was; }
  if (good && g.stats) { const q = (R.sum = R.sum || {})[lv] = (R.sum || {})[lv] || [0, 0]; q[0]++; q[1] += G.secs; }
  if (mark) { const S = R.got = R.got || {}, T = S[lv] = S[lv] || {}; T[num] = Math.max(T[num] || 0, mark[0]); }
  if (g.log) g.log(R, { lv, p, s, good, fresh: fresh1, hints, secs: G.secs, num }); if (g.levels[lv].daily) R.share = [num, share(g, p, s, good, G.secs, hints)];
  delete R.games[G.slot]; if (R.tips && (good || !again)) delete R.tips[G.slot]; just = { k: [g.id, lv, num].join(), p }; save();
  const aside = g.aside && g.aside(p, s, good, R); G.el.classList.add(good ? 'won' : 'lost'); draw(); const told = `<p>${good && g.extra ? g.extra(p, s) + ' ' : ''}${mark && mark[0] < 3 ? mark[1] + ' ' : ''}`;
  $('note').innerHTML = !good ? `<p>${g.lost(G.p, G.s)}${pay}${gift}${run && hints && !fun(g) ? ' No coins with a hint.' : ''}</p><div class="row"><button class="go" id="next">${again ? 'Try again' : g.levels[lv].daily ? 'See your calendar' : 'Next ' + unitOf(g, lv)}</button></div>` : `${mark ? `<div class="earned up">${stars(mark[0], 30)}` : ''}${told}${g.noTime || g.levels[lv].noTime ? '' : `${act ? 'Won' : 'Solved'} in ${time(G.secs)}. ${g.levels[lv].track && g.levels[lv].off ? '' : best ? (old === undefined ? 'First one done!' : 'New best time!') : old === undefined ? '' : 'Best is ' + time(old) + '.'}`}${hints && no ? ` No ${no} with a hint.` : ''}${pay}${gift}</p>${racing(g, lv, num) ? raced(G.secs, hints) : ''}${mark ? '</div>' : ''}<div class="row"><button class="go" id="next">${g.levels[lv].daily ? 'See your calendar' : 'Next ' + unitOf(g, lv)}</button>${mark && mark[0] < 3 ? AGAIN : ''}</div>`; if (g.levels[lv].daily) { const b = document.createElement('button'); b.className = 'text'; b.textContent = 'Copy my result'; b.onclick = () => pass1(b, R.share[1]); $('next').after(b); }
  if (good && canRace(g, lv, p)) { const b = document.createElement('button'); b.className = 'text'; b.textContent = racing(g, lv, num) ? 'Send yours back' : 'Race a friend'; const secs = G.secs; b.onclick = () => challenge(b, g, lv, p, secs, hints); $('note').querySelector('.row').append(b); }
  if (aside) $('note').querySelector('.row').insertAdjacentHTML('beforebegin', `<div class="aside">${aside}</div>`); // a quieter word under the result
  const more = g.after && g.after(R, { lv, p, s, good, again }); if (more) { const b = document.createElement('button'); b.className = 'text'; b.textContent = more.text; b.onclick = () => { if (more.act) return more.act(b); if (more.show) return card(...more.show); more.go(); save(); history.replaceState({ id: g.id, lv: more.lv, n: more.n }, ''); nav++; play(g, more.lv, undefined, more.n); }; $('next').after(b); } // something else to go on to
  if (g.levels[lv].track) { const over = good && num >= g.levels[lv].last; if (!good) { $('next').textContent = 'Try again'; $('next').onclick = () => onto(g, lv, num); return; } $('next').textContent = over ? 'All done' : 'Next lesson'; $('next').onclick = () => over ? history.back() : onto(g, lv, num + 1); warm(g); return; }
  $('next').onclick = () => { if (g.levels[lv].daily) return history.back(); const to = again ? num : num + 1; if (again ? num !== numOf(g, lv) : to < numOf(g, lv)) return onto(g, lv, to); history.replaceState({ id: g.id, lv }, ''); nav++; play(g, lv); }; redo(g, lv, num);
  warm(g);
}
/** Go back one move, whoever pays for it. */
function takeBack() { if (G && G.hist.length && !G.won) { if (dropped && dropped.G === G && dropped.n === G.hist.length) { G.rec.tally[G.lv] = dropped.old; dropped = null; } const was = G.s.help; G.s = JSON.parse(G.hist.pop()); if (was !== undefined) G.s.help = Math.max(was, G.s.help) + 1; G.hint = G.say = null; store(); draw(); } } // some games count how often you needed help
$('undo').onclick = () => {
  if (!G || !G.hist.length || G.won) return; const cost = backPrice(), again = $('clear').offsetWidth ? 'Starting over is free' : 'Erasing is free', tell = (text, more) => { G.hint = null; G.say = { text, ...more }; draw(); };
  if (coins() < cost) return tell(`An undo costs ${ZOG.many(cost, 'coin')}, and you have none. ${again}, and some coins are yours for sure.`, { label: 'Where are they?', go: () => go({ stats: 1, sure: 1 }) });
  if (cost && !((db.told || 0) & 4)) return tell(`An undo costs ${ZOG.many(cost, 'coin')}. You have ${told()}. ${again}.`, { label: 'Undo', go: () => { db.told = (db.told || 0) | 4; $('undo').onclick(); } }); // only the first time
  if (cost) { db.coins = coins() - cost; save(); } takeBack();
};
/* An action game can end in the middle of some frantic tapping. For a moment those taps don't count, so nobody skips the result by accident. */
let ended = 0; $('note').addEventListener('click', e => { if (G && G.won && runs(G.g, G.lv) && Date.now() - ended < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
/* Action games and pool can't be undone, so starting over takes a second tap once you're under way. */
let asked = 0; const unask = () => { clearTimeout(asked); asked = 0; $('swap').textContent = another(); $('clear').textContent = G && (runs(G.g, G.lv) || G.g.noBack) ? 'Start over' : G && G.other ? another() : G && G.g.redeal ? 'Restart' : 'Clear'; }, another = () => `New ${G ? unitOf(G.g, G.lv) : 'puzzle'}`;
/* A thumb that slides off the movement buttons shouldn't start the game over, so a tap on Start over right after one on those buttons doesn't count. */
let padAt = 0; $('pad').addEventListener('pointerdown', () => { padAt = Date.now(); }, true);
$('clear').onclick = () => {
  if (!G) return; const act = runs(G.g, G.lv) || G.g.noBack; if (act && !G.won && Date.now() - padAt < 700) return; if (G.other) return Date.now() - G.since > 500 ? pass() : undefined; // nothing to clear, so this is the way to another board. A double tap on Clear shouldn't get there
  if (act && !G.g.quick && !G.won && !asked && JSON.stringify(G.s) !== G.first) { $('clear').textContent = 'Sure? Tap again'; asked = setTimeout(unask, 3000); return; }
  const well = underWay(), old = well && tallyOf(G.g, G.lv).slice(); unask(); commit(() => { G.s = G.g.start(G.p, G.rec); if (act) G.first = JSON.stringify(G.s); }); if (well) { tally(false); dropped = { G, n: G.hist.length, old }; save(); }
};
/* You can always have another deal, or another puzzle, without finishing this one. It gets the next number, and R.past keeps count, so it isn't counted as a win. Card games have a button for it (redeal), and elsewhere Clear turns into it when there's nothing to clear. Not on a map, in the daily trials or where a level is always the same. */
const passable = () => { if (!G || G.D || G.pair) return false; const { g, lv } = G, L = g.levels[lv]; return !runs(g, lv) && !g.noUndo && !L.noUndo && !g.retry && !g.again && !L.stages && !L.daily && !L.track && !lone(L) && G.p.num === numOf(g, lv); };
function pass() {
  if (!passable() || G.won) return; if (underWay()) tally(false); const { g, lv } = G, R = rec(g); unask(); R.past = R.past || {}; R.past[lv] = (R.past[lv] || 0) + 1; R.num[lv] = numOf(g, lv) + 1; delete R.boards[lv]; delete R.games[G.slot]; G = null; save(); nav++; play(g, lv);
}
$('swap').onclick = () => { if (!G) return; if (!asked && G.hist.length) { unask(); $('swap').textContent = 'Sure?'; asked = setTimeout(unask, 3000); return; } pass(); };
$('ask').onclick = () => { if (G) go({ id: G.g.id, help: 1 }); };
/* How many times as fast as usual a game with a Speed button goes. */
const SPEEDS = { 1: 'Speed: normal', 2: 'Speed: double', .5: 'Speed: slow' };
$('again').onclick = () => { if (G && G.view.again && G.view.again.on()) G.view.again.go(); };
$('fast').onclick = () => { if (G) { G.fast = db.opt[G.g.id + '.fast'] = G.fast === 1 ? 2 : G.fast > 1 ? .5 : 1; $('fast').textContent = SPEEDS[G.fast]; save(); } };
$('hint').onclick = askHint; for (const q of ['board', 'pad']) $(q).addEventListener('pointerdown', () => { if (G) G.say = null; }, true); // a word about hints goes away with the next touch

/* ---------- Pausing, for puzzles you sit with for a while. The board is out of sight and the clock stands still. ---------- */
const REST = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>', IDLE = 18e4; let touched = Date.now();
function pause() {
  if (!G || G.won || !G.g.rest || G.rest) return; store(); G.rest = true; let redo = false; const { g } = G, box = $('rest'), full = G.s.v ? `${G.s.v.filter(Boolean).length} of ${G.s.v.length} squares filled` : '';
  box.innerHTML = `${REST}<h1>Paused</h1><p>${[opt(g, 'time') ? time(G.secs) : '', full].filter(Boolean).join(', ')}</p><button class="go">Carry on</button><button class="key">Start this puzzle over</button>${passable() ? `<button class="key">${another()}</button>` : ''}<h2>Settings</h2>`; const [on, over, next] = box.querySelectorAll('button');
  settings(g, box, () => { redo = true; }); box.hidden = false; box.scrollTop = 0;
  const back = () => { if (!G || G.g !== g) return; G.rest = false; box.hidden = true; touched = Date.now(); showClock(); if (redo) { G.look = lookOf(g); G.el.innerHTML = G.pad.innerHTML = ''; G.view = g.view(G); fit(); } draw(); };
  on.onclick = back; over.onclick = () => { back(); if (!G.other) $('clear').onclick(); }; if (passable()) next.onclick = () => { back(); pass(); };
}
$('pause').innerHTML = REST; $('pause').onclick = pause;
$('pocket').onclick = () => { if (G) go({ stats: 1 }); };
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touched = Date.now(); if (G) bright(true); }, true);

/* ---------- Touch: tap, hold and drag, in board units ---------- */
let T = null;
const where = e => { const r = G.el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * G.view.w, (e.clientY - r.top) / r.height * G.view.h]; };
$('board').onpointerdown = e => {
  if (K) { K = null; aim(); } // a finger or the mouse takes over from the arrow keys
  if (G && G.won && (G.view.land || G.g.quick)) { if (!G.pair && (G.el.classList.contains('lost') || G.p.endless) && Date.now() - ended > 600 && $('next')) $('next').click(); return; } // a tap tries again. quick = games you start over all the time
  if (G && G.view.land) { // games where every moment counts hear about a finger as soon as it lands, and when it lifts
    if (e.button > 0) return; try { $('board').setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } return G.view.land(...where(e), e.pointerId);
  }
  if (G && G.won && G.view.after) return e.button > 0 ? undefined : G.view.after(...where(e)); // a finished board that still has something to show
  if (T && T.G === G && G && !G.won && G.view.second) { T.two = true; return G.view.second(); } // a second finger, while the first is steering or waiting to
  if (!G || G.won || T || e.button > 0 && !G.view.hold) return;
  try { $('board').setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ }
  const at = where(e);
  T = { id: e.pointerId, at, px: e.clientX, py: e.clientY, far: false, took: false, held: false, G };
  if (G.view.hold) {
    if (e.button === 2) { T.held = true; G.view.hold(...at); } else T.timer = setTimeout(() => { if (T && !T.far && T.G === G) { T.held = true; if (navigator.vibrate) navigator.vibrate(15); G.view.hold(...T.at); } }, G.view.wait || 350);
  }
};
/* Carrying: a number can be dragged off the pad and onto the board, or from place to place, as well as tapped. A game that wants that has place(k, x, y, from) in its view. It says where thing k would land, as { at: [x, y, width, height], go }, or null if it can't.
   lifts(button) says which buttons on the pad can be dragged, if not all of them. grab(x, y) picks up what lies there on the board, as { k, html, from }, and toss(from) hears about something that's let go of away from the board. */
let C = null, flung = 0; const ghost = $('ghost'), landing = $('landing');
function haul(e) {
  const x = e.clientX, y = e.clientY - C.lift, r = G.el.getBoundingClientRect(), st = $('stage').getBoundingClientRect(), { w, h } = G.view, a = (x - r.left) / r.width * w, b = (y - r.top) / r.height * h, over = a > -.3 && b > -.3 && a < w + .3 && b < h + .3, q = C.q = over ? G.view.place(C.k, a, b, C.from) : null; C.out = !over;
  ghost.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; landing.hidden = !q; if (q) { const [X, Y, u, v] = q.at; Object.assign(landing.style, { left: r.left - st.left + X / w * r.width + 'px', top: r.top - st.top + Y / h * r.height + 'px', width: u / w * r.width + 'px', height: v / h * r.height + 'px', borderRadius: q.round ? '50%' : '' }); }
}
function carry(e, k, html, from) { C = { G, id: e.pointerId, k, from, lift: e.pointerType === 'mouse' ? 0 : 40 }; G.hint = G.say = null; ghost.innerHTML = html; ghost.hidden = false; haul(e); } // it floats above a finger, so you can see where it's going
function letGo(good) { const c = C; C = null; ghost.hidden = landing.hidden = true; if (!c) return; flung = Date.now(); if (c.G !== G || !G || G.won || !good) return; if (c.q) c.q.go(); else if (c.from !== undefined && c.out && G.view.toss) G.view.toss(c.from); else ZOG.noise('dull', .5); }
let P = null; // a finger on the pad
$('pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); P = b && !b.disabled && !e.button && G && !G.won && G.view.place && (!G.view.lifts || G.view.lifts(b)) && !C ? { id: e.pointerId, b, x: e.clientX, y: e.clientY } : null; });
addEventListener('pointermove', e => { if (C && e.pointerId === C.id && !C.board) return haul(e); if (!P || P.id !== e.pointerId || Math.hypot(e.clientX - P.x, e.clientY - P.y) < 10 || !G || G.won) return; const { b } = P, k = b.dataset.k || b.dataset.d; P = null; if (!k || !b.isConnected) return; try { $('pad').setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } e.preventDefault(); carry(e, k, b.firstElementChild ? b.firstElementChild.innerHTML : b.textContent); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { P = null; if (C && e.pointerId === C.id && !C.board) letGo(t === 'pointerup'); });
$('pad').addEventListener('click', e => { if (Date.now() - flung < 60 && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true); // the end of a drag isn't a tap
$('board').onpointermove = e => {
  if (C && C.board && e.pointerId === C.id) return haul(e);
  if (G && G.view.move) G.view.move(...where(e), e.pointerId);
  if (e.pointerType === 'mouse' && G && !G.won && G.view.hover) { const at = where(e); if (T) T.at = at; return G.view.hover(...at); } // a mouse can aim without holding a button down
  if (!T || e.pointerId !== T.id || T.held && !(G && G.view.loose) || T.G !== G) return; // loose: a finger that rested for a moment can still drag
  if (!T.far && Math.hypot(e.clientX - T.px, e.clientY - T.py) < 9) return;
  T.far = true; clearTimeout(T.timer);
  if (G.view.grab && !T.took && !C) { const q = G.view.grab(...T.at); if (q) { T.took = T.carry = true; carry(e, q.k, q.html, q.from); C.board = true; return; } }
  if (G.view.drag && G.view.drag(...where(e), ...T.at, !T.took)) T.took = true;
};
const lift = e => {
  if (G && G.view.leave) G.view.leave(e.pointerId);
  if (!T || e.pointerId !== T.id) return;
  const t = T; T = null; clearTimeout(t.timer);
  if (t.carry) return letGo(e.type === 'pointerup'); if (!G || t.G !== G || t.held && !t.took) return;
  if (t.took || t.two) { if (G.view.drop) G.view.drop(...where(e), ...t.at); if (G && !G.won) after(); }
  else if (e.type === 'pointerup' && G.view.tap) G.view.tap(...t.at);
};
$('board').onpointerup = lift; $('board').onpointercancel = lift; $('board').onpointerleave = e => { if (e.pointerType === 'mouse' && !T && G && !G.won && G.view.hover) G.view.hover(null); };
$('board').oncontextmenu = e => e.preventDefault();
/* A quick flick counts as scrolling, and then the next tap on a button only stops the scroll. So stop it here, on the very piece being touched, since that may be redrawn and gone from the board by the time the finger moves. */
const calm = e => { if (e.cancelable) e.preventDefault(); };
$('board').addEventListener('touchstart', e => e.target.addEventListener('touchmove', calm, { passive: false }), { passive: true }); $('board').addEventListener('touchmove', calm, { passive: false });
/* Two quick taps make some browsers zoom in, and the board can't be pinched to get back out. So the second one is stopped here, again on the very piece being touched. Buttons keep their quick taps, and the style sheet stops them zooming. */
let tapped = -1e4; const again = e => { const gap = e.timeStamp - tapped; if (gap > 0 && gap < 500 && e.cancelable && !e.target.closest('button,a,input,label,summary')) e.preventDefault(); tapped = e.timeStamp; };
document.addEventListener('touchstart', e => e.target.addEventListener('touchend', again, { passive: false }), { passive: true });
// Pulling the page down at its very top must not load it again in the middle of a game. The style sheet says so too, but not every phone listens.
let pull = null;
document.addEventListener('touchstart', e => { let n = e.target, top = scrollY <= 0; for (; top && n && n !== document.body; n = n.parentElement) if (n.scrollTop > 0) top = false; pull = top && e.touches.length === 1 && !e.target.closest('input,textarea,select') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
document.addEventListener('touchmove', e => { if (!pull) return; const x = e.touches[0].clientX - pull[0], y = e.touches[0].clientY - pull[1]; if (y > 0 && y > Math.abs(x) && e.cancelable) e.preventDefault(); else if (y < -4 || Math.abs(x) > 12) pull = null; }, { passive: false });
/* ---------- On a computer: keys and a mouse ---------- */
const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, LIKE = { a: 'ArrowLeft', d: 'ArrowRight', w: 'ArrowUp', s: 'ArrowDown' }, pressed = new Set();
const steer = () => { if (G && !G.won && G.view.steer) { let x = 0, y = 0; for (const k of pressed) { x += DIRS[k][0]; y += DIRS[k][1]; } G.view.steer(x, y); } }, click = id => { const b = $(id); if (!b || !b.offsetParent || b.disabled) return false; b.click(); return true; };
let held = false; // the key that's being heard is only being kept down
/** What a rules page says about keys, for people on a computer. */
const onKeys = g => { const L = [g.arcade ? '' : '<b>H</b> gives a hint', g.arcade || g.noUndo || g.noBack ? '' : '<b>U</b> takes back a move', !g.noUndo && (g.arcade || g.noBack) ? '<b>R</b> starts over'  : '', '<b>M</b> turns the sounds on or off', '<b>Esc</b> goes back'].filter(Boolean); return `On a computer: ${g.keys ? g.keys + ' ' : ''}${L.slice(0, -1).join(', ')}${L.length > 2 ? ',' : ''}${L.length > 1 ? ' and ' : ''}${L[L.length - 1]}.`; };
/** Games hear about a key first: steer(x, y) for arrows that are held down, key(name) for the rest. W A S D count as arrows unless the game wants those letters itself. up(name) hears one being let go. With view.two, letting go of W A S D leaves the arrows alone. */
/** Enter does what Space does in an action game that has no use of its own for it, and either of them starts a game that's waiting for a tap. */
const started = k => (k === 'Enter' || k === ' ') && !!G.g.arcade && (k === 'Enter' && typed(' ') || !!G.go && !G.go.going && G.go.begin());
const typed = k => { const v = G.view; if (v.steer && DIRS[k]) { pressed.add(k); steer(); return true; } return !!v.key && v.key(k, held) || cursorKey(k); };
/* Grid games without keys of their own get a square picked with the arrow keys. view.cursor() says where the grid sits, in board units: cols, rows, its corner x and y,
   the step from one square to the next (cw, ch, 1 if not given) and the size of a square (gw, gh, the step if not given). Enter or Space taps the square, and X holds it. view.alt(x, y) is the other thing to do there, with Shift and Enter or with the letter in view.altKey.
   G.point(i, j) moves the box, and view.aimed(i, j) hears where it went.
   A grid whose rows aren't all alike also has row(j), which gives the cols and x of row j. */
/* Games whose pieces stand anywhere give view.spots() instead: a list of { id, x, y, w, h } boxes in board units, in the order that Tab and E take them (Q goes back). Arrow keys go to the nearest one that way.
   Enter or Space taps its middle, or calls the spot's own go(). With view.nums, number keys go to a spot and use it right away. say is what a screen reader hears about it, and round draws a ring. */
function spotKey(k, L) {
  const v = G.view, mid = q => [q.x + q.w / 2, q.y + q.h / 2], d = DIRS[k], low = k.toLowerCase(), was = K && K.G === G && K.id !== undefined ? K : null, at = was ? L.findIndex(q => q.id === was.id) : -1, n = L.length, front = Math.max(0, L.findIndex(q => q.first)); let to = -1;
  const here = at < 0 ? undefined : L[at].col, high = q => q.col === undefined ? mid(q) : [q.x + q.w / 2, q.y + Math.min(q.h, 1.4) / 2]; // columns of cards, however long, stand side by side
  if (d && d[0] && here !== undefined) { to = L.findIndex(q => q.col === here + d[0]); if (to < 0) to = at; }
  else if (d) { if (!was) to = front; else { const [x, y] = at < 0 ? [was.x, was.y] : high(L[at]); let best = 1e9; L.forEach((q, i) => { if (i === at || here !== undefined && q.col !== undefined) return; const [a, b] = high(q), on = (a - x) * d[0] + (b - y) * d[1], off = Math.abs((a - x) * d[1]) + Math.abs((b - y) * d[0]), c = on + off * 2.2; if (on > .05 && on > off * .35 && c < best) { best = c; to = i; } }); if (to < 0) to = at < 0 ? near(L, was) : at; } }
  else if (k === 'Tab' || low === 'e') to = at < 0 ? was ? near(L, was) : front : (at + 1) % n; else if (low === 'q') to = at < 0 ? n - 1 : (at + n - 1) % n;
  else if (v.nums && k >= '1' && k <= '9') { if (k > n) return false; to = k - 1; } else if (k !== 'Enter' && k !== ' ' || at < 0) return false; else if (held) return true;
  const q = L[to < 0 ? at : to], [x, y] = mid(q); if (to >= 0) { K = { G, id: q.id, x, y }; if (q.say) $('heard').textContent = q.say; } if (to < 0 || v.nums && k >= '1' && k <= '9') { if (q.go) q.go(); else if (v.tap) v.tap(x, y); }
  if (v.aimed) v.aimed(K && K.id); aim(); return true;
}
/** The spot closest to where the frame was, for when that piece is gone. */
const near = (L, was) => { let to = 0, best = 1e9; L.forEach((q, i) => { const c = Math.hypot(q.x + q.w / 2 - was.x, q.y + q.h / 2 - was.y); if (c < best) { best = c; to = i; } }); return to; };
let K = null; const lane = (c, j) => c.row ? { ...c, ...c.row(j) } : c, side = (c, i) => (c.x || 0) + i * (c.cw || 1);
/** One row up or down. In a row that starts somewhere else, that's the square nearest to the one you came from. */
function climb(c, d) { K.j = Math.min(K.j, c.rows - 1); const a = lane(c, K.j), at = side(a, Math.min(K.i, a.cols - 1)); K.j = (K.j + d + c.rows) % c.rows; const b = lane(c, K.j); K.i = Math.max(0, Math.min(b.cols - 1, Math.round((at - (b.x || 0)) / (b.cw || 1) - .01))); }
function cursorKey(k) {
  const L = G.view.spots && G.view.spots(); if (L) return L.length ? spotKey(k, L) : (k === 'Tab' || k === 'Enter') && !!K && K.G === G && K.id !== undefined; // nothing to pick for a moment: don't let these run off to the buttons
  const v = G.view, c = v.cursor && v.cursor(), d = DIRS[k]; if (!c || !c.cols || !c.rows) return false;
  if (d) { if (!K || K.G !== G || K.i === undefined) K = { G, i: c.i || 0, j: c.j || 0 }; else if (d[1]) climb(c, d[1]); else { const n = lane(c, K.j = Math.min(K.j, c.rows - 1)).cols; K.i = (Math.min(K.i, n - 1) + d[0] + n) % n; } }
  else if (!K || K.G !== G || K.i === undefined || !(k === 'Enter' || k === ' ' || /^x$/i.test(k) && v.hold || v.alt && (k === 'alt' || k.toLowerCase() === v.altKey))) return false;
  else { K.j = Math.min(K.j, c.rows - 1); const q = lane(c, K.j), cw = c.cw || 1, ch = c.ch || 1, x = side(q, K.i = Math.min(K.i, q.cols - 1)) + (c.gw || cw) / 2, y = (c.y || 0) + K.j * ch + (c.gh || ch) / 2; if (v.alt && (k === 'alt' || k.toLowerCase() === v.altKey)) v.alt(x, y); else if (/^x$/i.test(k)) v.hold(x, y); else if (v.tap) v.tap(x, y); }
  aim(); return true;
}
/** Draws the square that the arrow keys picked, over the board. */
function aim() {
  const box = $('kcur'), L = K && G && K.G === G && !G.won && G.view.spots && G.view.spots(); if (L) {
    if (!L.length || K.id === undefined) { box.hidden = true; return; } const q = L.find(q => q.id === K.id) || L[near(L, K)], b = G.el, sx = b.offsetWidth / G.view.w, sy = b.offsetHeight / G.view.h; K.id = q.id; K.x = q.x + q.w / 2; K.y = q.y + q.h / 2;
    Object.assign(box.style, { left: b.offsetLeft + q.x * sx + 'px', top: b.offsetTop + q.y * sy + 'px', width: q.w * sx + 'px', height: q.h * sy + 'px', borderRadius: q.round ? '50%' : '' }); box.hidden = false; return;
  } box.style.borderRadius = '';
  const c = K && G && K.G === G && !G.won && G.view.cursor && G.view.cursor(); if (!c || !c.cols || !c.rows || K.i === undefined) { box.hidden = true; return; }
  const b = G.el, sx = b.offsetWidth / G.view.w, sy = b.offsetHeight / G.view.h, cw = c.cw || 1, ch = c.ch || 1, j = Math.min(K.j, c.rows - 1), q = lane(c, j), i = Math.min(K.i, q.cols - 1);
  Object.assign(box.style, { left: b.offsetLeft + side(q, i) * sx + 'px', top: b.offsetTop + ((c.y || 0) + j * ch) * sy + 'px', width: (c.gw || cw) * sx + 'px', height: (c.gh || ch) * sy + 'px' }); box.hidden = false; if (G.view.aimed && (K.a !== i || K.b !== j)) { K.a = i; K.b = j; G.view.aimed(i, j); }
}
const typing = () => /^(input|textarea|select)$/i.test((document.activeElement || {}).tagName || '');
const freeKey = k => { // keys that work in every game
  const low = k.toLowerCase(); if (G.won) return (k === ' ' || k === 'Enter') && Date.now() - ended > (G.pair || G.view.cursor || G.view.spots ? 1600 : 600) && click('next'); // where Enter also plays the game, the last press shouldn't run on into the next one
  return low === 'h' ? click('hint') : low === 'u' ? click('undo') : low === 'r' ? click('clear') : low === 'm' ? (hush(true), true) : false;
};
document.onkeydown = e => {
  if (typing() || e.altKey) return; if (e.ctrlKey || e.metaKey) { if (G && !G.rest && e.key.toLowerCase() === 'z' && click('undo')) e.preventDefault(); return; }
  if (e.key === 'Escape') { if (!$('hub').hidden) return; e.preventDefault(); if (G && (G.hint || G.say)) { G.hint = G.say = null; draw(); } else history.back(); return; }
  if (e.key === '/' && !$('hub').hidden) { e.preventDefault(); return seek(true); }
  if (!G || G.rest) return; held = e.repeat; ZOG.shift = e.shiftKey; const k = e.key, like = LIKE[k.toLowerCase()], on = document.activeElement, button = on && on !== document.body && on.closest('button,a,summary');
  if (button && (k === 'Enter' || k === ' ' || k === 'Tab') || k === 'Tab' && e.shiftKey) return; // Tab goes from button to button as always. Only on the board itself a game can use it to pick the next piece, and Shift and Tab gets out of there
  if (!G.won && e.shiftKey && G.view.alt && (k === 'Enter' || k === ' ') && cursorKey('alt')) return e.preventDefault();
  if (!G.won && (typed(k) || like && typed(like) || !e.repeat && started(k)) || !e.repeat && freeKey(k)) e.preventDefault();
};
document.addEventListener('keyup', e => { const like = G && G.view && G.view.two ? '' : LIKE[(e.key || '').toLowerCase()]; /* two = one player on the arrows and one on W A S D */ if (like && e.isTrusted) dispatchEvent(new KeyboardEvent('keyup', { key: like })); if (pressed.delete(like || e.key)) steer(); if (G && !G.won && G.view.up) G.view.up(e.key); }); // a game can also hear when a key is let go
addEventListener('blur', () => { if (pressed.size) { pressed.clear(); steer(); } });
/* A button that was clicked would otherwise be pressed again by the space bar. */
document.addEventListener('click', e => { const b = e.detail && e.target.closest('button'); if (b) b.blur(); });
/* Some games draw their buttons again while you play. A mouse button that went down on the old one and comes up on the new one would do nothing, so that counts too. */
let pressedOn = null; const named = b => (b.getAttribute('aria-label') || b.textContent).replace(/\d+/g, '');
document.addEventListener('mousedown', e => { pressedOn = e.button ? null : e.target.closest('button'); }, true);
document.addEventListener('mouseup', e => { const was = pressedOn, now = e.target.closest && e.target.closest('button'); pressedOn = null; if (was && now && !was.isConnected && named(was) === named(now)) now.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: e.clientX, clientY: e.clientY })); }, true); // detail 1: a real click, for games that already did something when the button went down

setInterval(() => {
  if (G && G.g.rest && opt(G.g, 'rest') && Date.now() - touched > IDLE) pause();
  if (G && !G.rest && !document.hidden && Date.now() - touched < IDLE) { G.rec.t = (G.rec.t || 0) + 1; if (!db.since) db.since = today(); }
  if (db.fun > 0 && G && !G.won && !G.rest && !document.hidden && fun(G.g)) { db.fun--; if (db.fun % 15 === 0) save(); }
  if (paced() && !G.rest && !document.hidden) second();
  if (G && !G.won && !G.rest && !document.hidden && !runs(G.g, G.lv)) { G.secs++; $('clock').textContent = clock(); if (G.secs % 5 === 0) store(); }
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { leave(); if (G && G.g.rest && opt(G.g, 'rest')) pause(); } else if (!$('hub').hidden) hub(); else if (!$('daily').hidden) dailyPage(); });
if (window.__test) window.__test(() => G);

/* ---------- Newer versions ---------- */
/* The website saves itself on the device, and a phone may keep it open for days. So it looks for a newer version whenever you come back to it, gets that in the background, and moves over once you're at the home screen. Games are never cut short. */
{
  const web = /^http/.test(location.protocol), sw = web && navigator.serviceWorker, line = $('version'), V = line.dataset.v, had = sw && !!sw.controller; let asked = Date.now(); // opening the page already looks once
  const tell = t => { line.textContent = `ZOG ${V}${t ? ` · ${t}` : ''}`; }, move = () => { if (newer && !$('hub').hidden && !query && (document.hidden || Date.now() - touched > 1200)) location.reload(); };
  const look = async mine => {
    if (!sw || !mine && (document.hidden || Date.now() - asked < 3e5)) return; asked = Date.now(); if (mine) tell('Looking...');
    try {
      const reg = await sw.getRegistration(); if (!reg) throw 0; await reg.update(); const next = reg.installing || reg.waiting; if (mine) tell(next ? 'Getting the new version...' : 'This is the newest version');
      if (next) next.addEventListener('statechange', () => { if (next.state === 'redundant') { asked = 0; tell('That didn\'t work. Try again'); } });
    } catch (e) { asked = 0; if (mine) tell('No connection. Try again'); }
  };
  if (sw) {
    sw.addEventListener('controllerchange', () => { if (!had || newer) return; newer = true; tell('Opening the new version...'); move(); setInterval(move, 500); });
    sw.addEventListener('message', e => { if (e.data === 'new version' && e.ports[0]) e.ports[0].postMessage('ok'); }); if (sw.startMessages) sw.startMessages();
    for (const t of ['visibilitychange', 'online']) (t === 'online' ? window : document).addEventListener(t, () => look()); setInterval(look, 6e5);
  }
  tell(web ? 'Check for updates' : ''); line.disabled = !web; line.onclick = () => newer || !sw ? location.reload() : look(true);
  if (db.v !== V) { if (ZOG.games.some(tried)) { const n = $('toast'); n.textContent = `You now have ZOG ${V}`; n.hidden = false; setTimeout(() => { n.hidden = true; }, 5000); } db.v = V; save(); }
}

if (!/^#(ZOG|WORDS)[01]\./.test(location.hash)) history.replaceState(null, '');
hush(); spin(); show(null); ZOG.arrive(); takeList();
}
