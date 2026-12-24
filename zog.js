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
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage unavailable */ } };
const rec = g => db.g[g.id] = db.g[g.id] || { num: {}, best: {}, games: {}, boards: {} };
const numOf = (g, lv) => rec(g).num[lv] || 1;
const opt = (g, k) => { const v = db.opt[g.id + '.' + k]; return v === undefined ? g.options.find(o => o.key === k).def : v; };
const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/* Boards are made ahead of time so the next one is usually ready. */
const making = {}, fresh = (g, b) => !b || (b.rev || 0) === (g.rev || 0) && b.v !== 0; // v: 0 marks boards spoiled by a short-lived bug
function board(g, lv) {
  const num = numOf(g, lv), b = rec(g).boards[lv], k = [g.id, lv, num].join();
  if (b && b.num === num && fresh(g, b)) return Promise.resolve(b);
  if (b && !fresh(g, b)) delete rec(g).games[lv]; // the game was retuned, so its old board goes
  return making[k] = making[k] || ZOG.generate(g, lv, num).then(p => { delete making[k]; rec(g).boards[lv] = p; save(); return p; });
}
async function warm(g) { for (const lv of Object.keys(g.levels)) await board(g, lv); }

/* ---------- Daily puzzles: three a day, the same ones on every device, chosen by the date alone ---------- */
const DAILY = ['emberlot', 'tallymark', 'tumbledye', 'marshwalk', 'foglight', 'rootwork', 'molehush', 'vaultword', 'skyspell', 'stitchery', 'tombstack', 'slimeslide']; // fixed order: changing it would change past days
const STEPS = ['easy', 'medium', 'hard'];
const today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** Every game comes up once in each four-day stretch. */
function picks(day) {
  const order = ZOG.shuffle(ZOG.rng(Math.floor(day / 4) * 7919 + 13), DAILY.slice()), k = day % 4 * 3;
  return STEPS.map((lv, i) => ({ g: ZOG.get(order[k + i]), lv: order[k + i] === 'slimeslide' && lv === 'hard' ? 'medium' : lv }));
}
/** Today's record. log holds each day's three results: seconds, -1 for a miss, or null. */
function daily() {
  const D = db.daily = db.daily || { log: {}, best: 0 }, day = today();
  if (D.day !== day) { D.day = day; D.games = {}; D.boards = {}; }
  D.log[day] = D.log[day] || [null, null, null];
  return D;
}
const solved = L => (L || []).filter(v => v !== null && v >= 0).length;
function streak(D, day = today()) { let n = 0, d = solved(D.log[day]) ? day : day - 1; while (solved(D.log[d])) { n++; d--; } return n; }
function dailyBoard(D, i) {
  const { g, lv } = picks(D.day)[i], b = D.boards[i], k = 'daily' + D.day + i;
  if (b && fresh(g, b)) return Promise.resolve(b);
  delete D.games[i];
  return making[k] = making[k] || ZOG.generate(g, lv, 1e6 + D.day).then(p => { delete making[k]; D.boards[i] = p; save(); return p; });
}
const DATE = (day, o) => new Date(day * 864e5).toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o));
const pips = L => `<i class="pips">${[0, 1, 2].map(i => `<b class="${i < solved(L) ? 'on' : ''}"></b>`).join('')}</i>`;
const days = n => `${n}-day streak`;
function todayCard() {
  const D = daily(), L = D.log[D.day], n = streak(D), left = 3 - L.filter(v => v !== null).length;
  $('today').innerHTML = `<span class="page"><small>${DATE(D.day, { month: 'short' })}</small>${DATE(D.day, { day: 'numeric' })}</span><span class="say">Daily puzzles<small>${n ? days(n) + '. ' : ''}${!left ? 'All done for today' : left === 3 ? 'Three new ones today' : left + ' left today'}</small></span>${pips(L)}`;
  $('today').onclick = () => go({ daily: 1 });
}
function dailyPage() {
  const D = daily(), L = D.log[D.day], n = streak(D), P = picks(D.day);
  $('streak').innerHTML = `<h1>${n ? days(n) : 'Start a streak'}</h1><p>${solved(L) === 3 ? 'All three solved. See you tomorrow!' : solved(L) ? "Today counts. Solve the rest for a full day." : n ? 'Solve one today to keep it going.' : 'Solve at least one puzzle a day to build it.'}${D.best > n ? ` Your longest is ${D.best}.` : ''}</p>`;
  $('week').innerHTML = [6, 5, 4, 3, 2, 1, 0].map(k => { const d = D.day - k; return `<span class="${k ? '' : 'now'}">${DATE(d, { weekday: 'short' })}${pips(D.log[d])}</span>`; }).join('');
  $('three').innerHTML = '';
  P.forEach(({ g, lv }, i) => {
    const b = document.createElement('button'), v = L[i];
    b.className = 'pick'; b.style.background = g.theme.rise; b.style.color = g.theme.text; b.disabled = v !== null;
    b.innerHTML = `${art(g)}<span>${g.name}<small>${g.levels[lv].name} · ${g.kind}</small></span><em>${v === null ? D.games[i] ? 'Continue' : 'Play' : v < 0 ? 'Missed' : 'Solved ' + time(v)}</em>`;
    b.onclick = () => { if (today() !== D.day) show({ daily: 1 }); else go({ id: g.id, lv, d: i }); };
    $('three').append(b);
  });
  $('dailynote').textContent = `${DATE(D.day, { weekday: 'long', month: 'long', day: 'numeric' })}. Everyone gets the same three, and new ones arrive at midnight.`;
  (async () => { for (const i of [0, 1, 2]) if (L[i] === null) await dailyBoard(D, i); })();
}

/* ---------- Moving between screens ---------- */
let nav = 0, G = null;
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
  store(); G = null; nav++; $('wait').hidden = true;
  const g = st && ZOG.get(st.id), page = st && st.daily ? 'daily' : !g ? 'hub' : st.help ? 'help' : st.lv ? 'play' : 'menu';
  theme(g ? g.theme : ROOT);
  if (page !== 'play') for (const p of ['hub', 'daily', 'menu', 'help', 'play']) $(p).hidden = p !== page;
  if (page === 'hub') hub();
  if (page === 'daily') dailyPage();
  if (page === 'menu') menu(g);
  if (page === 'help') { $('helpname').textContent = 'How to play ' + g.name; $('rules').innerHTML = g.rules.map(r => `<li>${r}</li>`).join(''); }
  if (page === 'play') play(g, st.lv, st.d);
  else scrollTo(0, 0);
}
window.onpopstate = e => show(e.state);
document.querySelectorAll('.back').forEach(b => { b.innerHTML = BACK; b.onclick = () => history.back(); });

const live = (g, lv) => rec(g).games[lv] && fresh(g, rec(g).boards[lv]) && rec(g).games[lv].num === numOf(g, lv);
const art = g => `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g.art}</svg>`;
function hub() {
  todayCard();
  $('tiles').innerHTML = '';
  for (const g of ZOG.games) {
    const b = document.createElement('button');
    b.className = 'tile'; b.style.background = g.theme.rise; b.style.color = g.theme.text;
    b.innerHTML = `${art(g)}<span>${g.name}<small>${Object.keys(g.levels).some(lv => live(g, lv)) ? 'In progress' : g.kind}</small></span>`;
    b.onclick = () => go({ id: g.id });
    $('tiles').append(b);
  }
}
function menu(g) {
  $('art').innerHTML = art(g); $('name').textContent = g.name; $('goal').textContent = g.goal;
  $('levels').innerHTML = ''; $('opts').innerHTML = '';
  const R = rec(g);
  for (const [lv, L] of Object.entries(g.levels)) {
    const b = document.createElement('button'), on = live(g, lv);
    b.innerHTML = `<b>${L.name}</b><span>${L.info}${R.best[lv] !== undefined && !g.noTime ? ' · best ' + time(R.best[lv]) : ''}</span><span class="num${on ? ' live' : ''}">${on ? 'Continue' : g.unit ? g.unit[0].toUpperCase() + g.unit.slice(1) : 'Puzzle'} ${numOf(g, lv)}</span>`;
    b.onclick = () => go({ id: g.id, lv });
    $('levels').append(b);
  }
  for (const o of g.options || []) {
    const l = document.createElement('label');
    l.innerHTML = '<input type="checkbox">'; l.append(o.label);
    l.firstChild.checked = opt(g, o.key);
    l.firstChild.onchange = e => { db.opt[g.id + '.' + o.key] = e.target.checked; save(); };
    $('opts').append(l);
  }
  if (g.rules) {
    const b = document.createElement('button');
    b.className = 'text'; b.textContent = 'How to play'; b.onclick = () => go({ id: g.id, help: 1 });
    $('opts').append(b);
  }
  setTimeout(() => warm(g), 200);
}

/* ---------- Playing ---------- */
async function play(g, lv, d) {
  const D = d === undefined ? null : daily();
  if (D && D.log[D.day][d] !== null) return history.back(); // already finished
  const me = nav, slow = setTimeout(() => { if (me === nav) $('wait').hidden = false; }, 120);
  const p = await (D ? dailyBoard(D, d) : board(g, lv));
  clearTimeout(slow);
  if (me !== nav) return; // backed out while waiting
  $('wait').hidden = true;
  for (const q of ['hub', 'daily', 'menu', 'help', 'play']) $(q).hidden = q !== 'play';
  const kept = D ? D.games[d] : live(g, lv) && rec(g).games[lv];
  $('title').textContent = `${g.name} · ${D ? 'Daily ' + g.levels[lv].name.toLowerCase() : g.levels[lv].name + ' ' + p.num}`;
  const el = $('board');
  el.className = 'b-' + g.id; el.innerHTML = ''; $('pad').innerHTML = '';
  G = { g, lv, p, D, d, s: kept ? kept.s : g.start(p), secs: kept ? kept.secs : 0, hist: [], hint: null, won: false, el, pad: $('pad'),
    opt: k => opt(g, k), commit, snap, live: redraw, draw, check: after };
  const mine = G; G.day = D && D.day; G.alive = () => G === mine && !document.hidden;
  G.view = g.view(G);
  $('undo').hidden = !!(g.noUndo || g.arcade); $('clear').hidden = !!g.noUndo; $('hint').hidden = !!g.arcade; $('clear').textContent = g.arcade ? 'Start over' : 'Clear';
  $('undo').parentNode.classList.toggle('one', !!(g.noUndo || g.arcade));
  fit(); draw();
}
function fit() {
  if (!G) return;
  const st = $('stage'), a = G.view.w / G.view.h, w = Math.min(st.clientWidth, st.clientHeight * a);
  G.el.style.width = Math.floor(w) + 'px'; G.el.style.height = Math.floor(w / a) + 'px';
}
new ResizeObserver(fit).observe($('stage'));

function draw() {
  const { g, p, s, hint } = G, note = $('note');
  G.view.draw();
  $('clock').textContent = clock();
  $('undo').disabled = !G.hist.length || G.won;
  $('clear').disabled = G.won || !g.arcade && !G.hist.length && JSON.stringify(s) === JSON.stringify(g.start(p));
  $('hint').disabled = G.won;
  if (G.won) return;
  if (hint) {
    note.innerHTML = '<p></p><div class="row"><button class="text" id="do"></button><button class="text" id="no">Close</button></div>';
    note.firstChild.textContent = hint.text;
    $('do').textContent = hint.label; $('do').hidden = !hint.act; $('do').onclick = () => commit(hint.act);
    $('no').onclick = () => { G.hint = null; draw(); };
  } else note.textContent = g.status(p, s);
}
const clock = () => G.g.clock ? G.g.clock(G.p, G.s) : time(G.secs);
function store() {
  if (!G || G.won) return;
  if (G.D) { if (G.D.day === G.day) G.D.games[G.d] = { s: G.s, secs: G.secs }; } else rec(G.g).games[G.lv] = { num: G.p.num, s: G.s, secs: G.secs };
  save();
}
/** Remember this position for Undo. */
function snap() { G.hist.push(JSON.stringify(G.s)); if (G.hist.length > 500) G.hist.shift(); G.hint = null; }
function commit(fn) { if (G.won) return; snap(); fn(G.s); after(); }
function after() {
  if (G.hist.length && G.hist[G.hist.length - 1] === JSON.stringify(G.s)) G.hist.pop();
  if (G.g.won(G.p, G.s)) return finish(true);
  if (G.g.lost && G.g.lost(G.p, G.s)) return finish(false);
  store(); draw();
}
function redraw() { draw(); }
function finishDaily(good) {
  const { g, D, d, day } = G, L = D.log[day], old = streak(D);
  G.won = true; G.hint = null; if (L[d] === null) L[d] = good ? G.secs : -1;
  if (D.day === day) delete D.games[d];
  const n = streak(D); D.best = Math.max(D.best, n); save();
  G.el.classList.add(good ? 'won' : 'lost'); draw();
  $('note').innerHTML = `<p>${good ? `${g.extra ? g.extra(G.p, G.s) + ' ' : ''}Solved in ${time(G.secs)}. ${solved(L) === 3 ? 'All three done!' : n > old ? days(n) + '!' : ''}` : g.lost(G.p, G.s)}</p><div class="row"><button class="go" id="next">Back to daily puzzles</button></div>`;
  $('next').onclick = () => history.back();
}
function finish(good) {
  if (G.D) return finishDaily(good);
  const { g, lv } = G, R = rec(g), old = R.best[lv], best = good && (old === undefined || G.secs < old);
  G.won = true; G.hint = null;
  if (best) R.best[lv] = G.secs;
  if (good || !g.arcade) R.num[lv] = G.p.num + 1;
  delete R.games[lv]; save();
  G.el.classList.add(good ? 'won' : 'lost'); draw();
  $('note').innerHTML = !good ? `<p>${g.lost(G.p, G.s)}</p><div class="row"><button class="go" id="next">${g.arcade ? 'Try again' : 'Next puzzle'}</button></div>` : `<p>${g.extra ? g.extra(G.p, G.s) + ' ' : ''}${g.noTime ? '' : `${g.arcade ? 'Won' : 'Solved'} in ${time(G.secs)}. ${best ? (old === undefined ? 'First one done!' : 'New best time!') : 'Best is ' + time(old) + '.'}`}</p><div class="row"><button class="go" id="next">Next ${g.unit || 'puzzle'}</button></div>`;
  $('next').onclick = () => { nav++; play(g, lv); };
  warm(g);
}
$('undo').onclick = () => { if (G && G.hist.length && !G.won) { G.s = JSON.parse(G.hist.pop()); G.hint = null; store(); draw(); } };
$('clear').onclick = () => { if (G) commit(() => { G.s = G.g.start(G.p); }); };
$('hint').onclick = () => { if (G && !G.won) { G.hint = G.g.hint(G.p, G.s, G); draw(); } };

/* ---------- Touch: tap, hold and drag, in board units ---------- */
let T = null;
const where = e => { const r = G.el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * G.view.w, (e.clientY - r.top) / r.height * G.view.h]; };
$('board').onpointerdown = e => {
  if (!G || G.won || T || e.button > 0 && !G.view.hold) return;
  try { $('board').setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ }
  const at = where(e);
  T = { id: e.pointerId, at, px: e.clientX, py: e.clientY, far: false, took: false, held: false, G };
  if (G.view.hold) {
    if (e.button === 2) { T.held = true; G.view.hold(...at); } else T.timer = setTimeout(() => { if (T && !T.far && T.G === G) { T.held = true; if (navigator.vibrate) navigator.vibrate(15); G.view.hold(...T.at); } }, 350);
  }
};
$('board').onpointermove = e => {
  if (!T || e.pointerId !== T.id || T.held || T.G !== G) return;
  if (!T.far && Math.hypot(e.clientX - T.px, e.clientY - T.py) < 9) return;
  T.far = true; clearTimeout(T.timer);
  if (G.view.drag && G.view.drag(...where(e), ...T.at, !T.took)) T.took = true;
};
const lift = e => {
  if (!T || e.pointerId !== T.id) return;
  const t = T; T = null; clearTimeout(t.timer);
  if (!G || t.G !== G || t.held) return;
  if (t.took) { if (G.view.drop) G.view.drop(...where(e), ...t.at); if (G && !G.won) after(); }
  else if (e.type === 'pointerup' && G.view.tap) G.view.tap(...t.at);
};
$('board').onpointerup = lift; $('board').onpointercancel = lift;
$('board').oncontextmenu = e => e.preventDefault();
document.onkeydown = e => { if (G && !G.won && G.view.key && !e.ctrlKey && !e.metaKey && G.view.key(e.key)) e.preventDefault(); };

setInterval(() => {
  if (G && !G.won && !document.hidden && !G.g.arcade) { G.secs++; $('clock').textContent = time(G.secs); if (G.secs % 5 === 0) store(); }
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) store(); else if (!$('hub').hidden) hub(); else if (!$('daily').hidden) dailyPage(); });
if (window.__test) window.__test(() => G);

history.replaceState(null, '');
show(null);
}
