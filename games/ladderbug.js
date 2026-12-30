/* Ladderbug: a word ladder. Change one letter at a time, always into another word, until the bottom word has turned into the top one. */
{
const { pick, shuffle, rng, many, caption, sketch, sprite } = ZOG, now = () => performance.now(), Up = t => t.toUpperCase(), TAU = Math.PI * 2;
/* n = how many letters, d = how many steps it takes at least, with words that everybody knows. max = no more steps than that. */
const LV = {
  tiny: { name: 'Starter', n: 3, d: [2, 3], little: true, info: '3 letters, 2 or 3 steps, and you see which letters work' }, easy: { n: 3, d: [3, 5], info: '3 letters, 3 to 5 steps' }, medium: { n: 4, d: [3, 4], info: '4 letters, 3 or 4 steps' },
  hard: { n: 4, d: [5, 6], info: '4 letters, 5 or 6 steps' }, expert: { n: 4, d: [7, 9], info: '4 letters, 7 to 9 steps' }, master: { n: 4, d: [10, 14], info: '4 letters, 10 steps or more' },
  counted1: { name: 'Medium', head: 'Count your steps', n: 4, d: [4, 4], max: true, info: '4 letters in 4 steps, and not one more' }, counted2: { name: 'Hard', n: 4, d: [6, 6], max: true, info: '4 letters in 6 steps, and not one more' }, counted3: { name: 'Expert', n: 4, d: [8, 9], max: true, info: '4 letters in 8 or 9 steps, and not one more' },
  five1: { name: 'Medium', head: 'Five letters', n: 5, d: [3, 4], info: '3 or 4 steps' }, five2: { name: 'Hard', n: 5, d: [5, 7], info: '5 to 7 steps' }, five3: { name: 'Expert', n: 5, d: [9, 12], info: '9 to 12 steps' }
};
/* Words that belong together. Which level they're for follows from how far apart they are. */
const KIN = ('hat cap,pan pot,map way,toy box,boy man,sit run,pie eat,law jam,big fat,two ten,dim lit,tin can,raw hot,far out,fan hot,toe hip,rod net,cat dog,sun sky,cow hay,sad joy,bus car,jet sky,sea sky,fog sun,mom son,low top,cow pig,tie bow,wet dry,tea cup,mud wet,arm leg,yes nay,key box,war end,ice hot,old new,now ago,'
  + 'land lake,east west,milk wine,fire wind,band song,cook food,come gone,half full,soup bowl,wood fire,lead gold,hunt find,milk cake,walk race,hole fill,give take,cold heat,rock sand,mine gold,tool nail,tune song,calm wild,neat mess,bank cash,dice game,hate love,hand foot,boat ship,lost find,hard easy,door lock,less more,bird nest,mint leaf,rose bush,golf ball,wind sail,past time,flat hill,full bare,word book,note song,luck fate,wild tame,cats dogs,lamp dark,town farm,king jack,here gone,'
  + 'cold warm,head tail,fire cool,fish bird,read book,ring bell,none many,goat hill,hide seek,nose ears,ball goal,wake rest,long tall,deep hole,warm cool,coal mine,nail hook,book page,loud soft,hard soft,sick well,mean kind,wish luck,fear hope,zero nine,farm city,work rest,bear cave,coat hats,bake cook,food dish,salt soup,jump rope,sail boat,tall tiny,push pull,page text,five four,four nine,wall roof,room hall,desk work,shop sale,rent home,left turn,'
  + 'poor rich,rain snow,rain boot,bone skin,corn meal,meat fish,rice bean,kick goal,swim dive,dark dawn,noon dark,year days,time hour,duck soup,slow fast,road path,shoe sock,lift drop,seal fish,stop move,tree wood,leaf tree,thin wide,park tree,card suit,seed tree,game play,work play,true lies,'
  + 'light night,skirt shirt,mouse horse,cards games,boots shoes,grass green').split(',').map(q => q.split(' '));

/* ---------- Words, and how they hang together ---------- */
const cut = (s, n) => s.match(new RegExp(`.{${n}}`, 'g')) || [], BOOK = {};
/** For words of n letters: list = good ones to start and end with, easy = the ones everybody knows, all = every word that counts, near(w, set) = the words one letter away. */
function book(n) {
  if (BOOK[n]) return BOOK[n]; const W = ZOG.words, fine = L => L.filter(w => !W.rude(w)), list = fine(cut(W.common[n], n)), easy = new Set(list), all = new Set([...list, ...fine(cut(n === 3 ? W.three : W.ok[n], n))]), ABC = [...'abcdefghijklmnopqrstuvwxyz'], known = new Map();
  const near = (w, S) => { const key = S === easy ? w : w + '+'; let L = known.get(key); if (L) return L; L = []; for (let i = 0; i < n; i++) for (const c of ABC) if (c !== w[i]) { const q = w.slice(0, i) + c + w.slice(i + 1); if (S.has(q)) L.push(q); } known.set(key, L); return L; };
  const ends = list.filter(w => ZOG.means(w)); return BOOK[n] = { list: ends, easy, all, near };
}
/** How many steps every word is from w. */
function far(w, S, near) { const D = new Map([[w, 0]]), Q = [w]; for (const x of Q) for (const y of near(x, S)) if (!D.has(y)) { D.set(y, D.get(x) + 1); Q.push(y); } return D; }
/** A shortest way from a to b: over words that everybody knows if it can be done, without the words in `no`. */
function way(a, b, no = []) {
  const B = book(a.length), go = S => { const D = far(b, new Set([...S, a, b].filter(w => w === a || !no.includes(w))), (w, T) => B.near(w, B.all).filter(q => T.has(q))); if (!D.has(a)) return null; const L = [a]; while (L[L.length - 1] !== b) { const x = L[L.length - 1], d = D.get(x), next = B.near(x, B.all).filter(q => D.get(q) === d - 1); L.push(next.find(q => B.easy.has(q)) || next[0]); } return L; };
  return go(B.easy) || go(B.all);
}
const POOL = {};
/** The pairs that belong together and are right for a level. */
function kin(level) { if (POOL[level]) return POOL[level]; const V = LV[level], B = book(V.n); return POOL[level] = KIN.filter(([a, b]) => a.length === V.n && B.easy.has(a) && B.easy.has(b)).filter(([a, b]) => { const d = far(a, B.easy, B.near).get(b); return d >= V.d[0] && d <= V.d[1]; }); }
const steps = s => s.w.length - 1, cur = s => s.w[s.w.length - 1], put = (w, i, c) => w.slice(0, i) + c + w.slice(i + 1), full = (p, s) => p.max && steps(s) >= p.max && cur(s) !== p.b, ORD = ['first', 'second', 'third', 'fourth', 'fifth'];

/* ---------- The ladybug, climbing up. 2 wide, its middle at 0 0. ---------- */
const bug = (c, x, y, z, fly, tilt) => { c.save(); c.translate(x, y); c.rotate(tilt || 0); sprite(c, 'ldb' + (fly ? 1 : 0), [-1.5, -1.35, 3, 2.7], 0, 0, z, k => {
  k.lineCap = k.lineJoin = 'round'; k.strokeStyle = '#2a1713'; k.lineWidth = .11; for (const e of [-1, 1]) { for (const [a, b] of [[-.42, -.62], [.1, .06], [.55, .74]]) { k.beginPath(); k.moveTo(e * .6, a); k.lineTo(e * .98, b); k.lineTo(e * 1.12, b + .16); k.stroke(); } k.lineWidth = .07; k.beginPath(); k.moveTo(e * .16, -.98); k.quadraticCurveTo(e * .24, -1.24, e * .44, -1.26); k.stroke(); k.lineWidth = .11; }
  if (fly) { k.fillStyle = 'rgba(255,255,255,.75)'; for (const e of [-1, 1]) { k.beginPath(); k.ellipse(e * .72, .52, .3, .72, -e * .75, 0, TAU); k.fill(); } } k.fillStyle = '#2a1713'; k.beginPath(); k.arc(0, -.72, .42, 0, TAU); k.fill(); k.beginPath(); k.ellipse(0, .12, .7, .82, 0, 0, TAU); k.fill();
  for (const e of [-1, 1]) { k.save(); if (fly) { k.translate(e * .22, -.5); k.rotate(-e * .62); k.translate(-e * .22, .5); } k.beginPath(); k.moveTo(e * .02, -.62); k.quadraticCurveTo(e * .84, -.5, e * .84, .16); k.quadraticCurveTo(e * .82, .88, e * .02, .98); k.closePath(); k.fillStyle = '#dd3427'; k.fill(); k.strokeStyle = '#7d1610'; k.lineWidth = .06; k.stroke(); k.fillStyle = '#2a1713'; for (const [a, b, r] of [[.4, -.2, .15], [.52, .32, .16], [.26, .62, .13]]) { k.beginPath(); k.arc(e * a, b, r, 0, TAU); k.fill(); } k.restore(); }
  k.fillStyle = '#fff'; for (const e of [-1, 1]) { k.beginPath(); k.arc(e * .19, -.84, .13, 0, TAU); k.fill(); } k.fillStyle = '#2a1713'; for (const e of [-1, 1]) { k.beginPath(); k.arc(e * .19, -.88, .06, 0, TAU); k.fill(); } k.fillStyle = 'rgba(255,255,255,.4)'; k.beginPath(); k.ellipse(-.45, -.3, .1, .2, .5, 0, TAU); k.fill();
}); c.restore(); };
const flower = (c, x, y, z) => sprite(c, 'ldflower', [-1.1, -1.1, 2.2, 2.2], x, y, z, k => { for (const [r, col, a] of [[1, '#f0a51d', 0], [.86, '#ffcf3d', .2]]) { k.fillStyle = col; for (let i = 0; i < 14; i++) { k.save(); k.rotate(i / 14 * TAU + a); k.beginPath(); k.ellipse(r * .68, 0, r * .36, .17, 0, 0, TAU); k.fill(); k.restore(); } } k.fillStyle = '#6b3d17'; k.beginPath(); k.arc(0, 0, .46, 0, TAU); k.fill(); k.fillStyle = '#93592a'; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .1 * Math.sqrt(i); k.beginPath(); k.arc(Math.cos(a) * r, Math.sin(a) * r, .035, 0, TAU); k.fill(); } });
const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], WOOD = ['#c98f55', '#9a6433', '#e0b27c'];

ZOG.add({
  id: 'ladderbug', name: 'Ladderbug', kind: 'Word ladder', unit: 'ladder', room: true, trial: { easy: ['easy', 'Word ladder'], medium: ['medium', 'Word ladder'], hard: ['hard', 'Word ladder'] },
  goal: 'A ladybug wants to get to the top. Every rung is a word, and only one letter changes from each rung to the next.',
  theme: { bg: '#fdeedd', rise: '#f6d9bd', line: '#c98f66', text: '#46210f', dim: '#855039', hot: '#c23a22', ink: '#fff8f0' },
  art: `<rect width="120" height="90" fill="#bfe3ef"/><path d="M0 74Q34 62 66 72T120 68V90H0z" fill="#7fbf5a"/><g transform="rotate(6 60 50)"><path d="M30 92L38-6M88 92L80-6" stroke="#9a6433" stroke-width="6" stroke-linecap="round"/>${[['CAT', 72], ['COT', 49], ['DOT', 26], ['DOG', 3]].map(([w, y]) => `<path d="M32 ${y + 9}H86" stroke="#c98f55" stroke-width="5" stroke-linecap="round"/>${[...w].map((ch, i) => `<rect x="${37.5 + i * 15}" y="${y}" width="14" height="16" rx="3" fill="${ch === 'DOG'[i] ? '#3f8f3a' : '#fffaf0'}" stroke="#7a4a22"/><text x="${44.5 + i * 15}" y="${y + 12.6}" font-size="12.500" font-weight="800" text-anchor="middle" fill="${ch === 'DOG'[i] ? '#fff' : '#46210f'}" font-family="Roboto,system-ui,sans-serif">${ch}</text>`).join('')}`).join('')}</g><g transform="translate(101 40) rotate(-8) scale(13)"><path d="M-.6-.42L-1-.62M-.6.1L-1 .06M-.6.55L-1 .74M.6-.42L1-.62M.6.1L1 .06M.6.55L1 .74M-.16-1Q-.24-1.24-.44-1.26M.16-1Q.24-1.24.44-1.26" stroke="#2a1713" stroke-width=".11" fill="none" stroke-linecap="round"/><circle cy="-.72" r=".42" fill="#2a1713"/><path d="M0-.62Q.84-.5.84.16 .82.88 0 .98-.82.88-.84.16-.84-.5 0-.62z" fill="#dd3427"/><path d="M0-.62V.98" stroke="#7d1610" stroke-width=".08"/><g fill="#2a1713"><circle cx=".4" cy="-.2" r=".15"/><circle cx="-.4" cy="-.2" r=".15"/><circle cx=".52" cy=".32" r=".16"/><circle cx="-.52" cy=".32" r=".16"/><circle cx=".26" cy=".62" r=".13"/><circle cx="-.26" cy=".62" r=".13"/></g><g fill="#fff"><circle cx=".19" cy="-.84" r=".13"/><circle cx="-.19" cy="-.84" r=".13"/></g></g>`.replace(/12\.500/g, '12.5'),
  rules: ['Turn the word at the bottom into the word at the top. Change <b>one letter</b> at a time, and make sure that every step is a word again: CAT, COT, DOT, DOG.', 'Just tap a letter on the keyboard, and it goes where it makes a word. If it fits in more than one spot, tap the letter it should replace.', 'You can also tap the letter you want to change first, and then its new letter.', '<b>Green letters</b> are already the same as in the word at the top. Sometimes you have to change one of them for a while to get around a corner.', 'Letters can\'t be added, taken away or moved around. Take as many steps as you like, except in <b>Count your steps</b>.', 'Stuck? Start from the top in your head and work your way down. Swapping the vowel often opens up new ways.'],
  keys: 'Type the new letter. If it fits in more than one spot, pick one with the arrow keys and Enter.',
  levels: Object.fromEntries([...Object.entries(LV).map(([k, v]) => [k, { name: v.name || k[0].toUpperCase() + k.slice(1), info: v.info, little: v.little, head: v.head }]), ['daily', ZOG.daily('Ladder of the day')]]),
  options: [{ key: 'fade', label: 'Fade the letters that don\'t make a word', def: false }],
  make(r, level, breathe, num) {
    const lv = level === 'daily' ? ZOG.dayLevel(num) : level, V = LV[lv], B = book(V.n), K = kin(lv), done = (a, b, d) => ({ a, b, par: d, ...(V.max ? { max: d } : {}), ...(V.little ? { little: true } : {}) }), i = num - 1; let q = null;
    if (level === 'daily') { if (K.length && r() < .75) q = pick(r, K); } else if (i % 2 === 0 && i / 2 < K.length) q = shuffle(rng(K.length * 7919 + 5), K.slice())[i / 2]; if (q) return done(q[0], q[1], far(q[0], B.easy, B.near).get(q[1]));
    for (let k = 0; k < 60; k++) { const a = pick(r, B.list), D = far(a, B.easy, B.near), L = B.list.filter(w => D.get(w) >= V.d[0] && D.get(w) <= V.d[1]); if (L.length < 4) continue; const b = pick(r, L); return done(a, b, D.get(b)); } return null;
  },
  start: p => ({ w: [p.a] }), won: (p, s) => cur(s) === p.b,
  extra(p, s) { const n = steps(s), L = way(p.a, p.b), best = Math.min(p.par, L.length - 1); return `${s.w.map(Up).join(', ')}. ${many(n, 'step')}${n < p.par ? '. That\'s a shortcut, with a word not everybody knows!' : n === best ? ', and nobody can do it in fewer.' : n === p.par ? ', the fewest you can do with everyday words.' : `. It can be done in ${p.par}.`}`; },
  aside(p, s) { if (steps(s) <= p.par) return ''; return `<p>One way in ${p.par}: ${way(p.a, p.b).map(Up).join(', ')}.</p>`; },
  status(p, s, G) { if (G && G.say) return G.say; const n = steps(s); if (cur(s) === p.b) return ''; if (full(p, s)) return 'That was your last step. Undo a few and try another way.'; if (!n) return `Turn ${Up(p.a)} into ${Up(p.b)}, one letter at a time${p.max ? `, in ${p.max} steps` : ''}. Every step has to be a word.`; return p.max ? `${many(p.max - n, 'step')} left.` : `${many(n, 'step')} so far.`; },
  hint(p, s) {
    const a = cur(s); if (full(p, s)) return { text: 'You\'re out of steps. Undo a few first.', label: '' }; const L = way(a, p.b, s.w.slice(0, -1)); if (!L || p.max && steps(s) + L.length - 1 > p.max) { const k = s.w.findIndex((w, i) => { const q = way(w, p.b, s.w.slice(0, i)); return !q || p.max && i + q.length - 1 > p.max; }); return { text: k > 0 ? `This way takes too many steps. Go back to ${Up(s.w[k - 1])}.` : 'This way doesn\'t lead there. Undo a few steps.', label: k > 0 ? 'Go back' : '', ...(k > 0 ? { act: s => { s.w.length = k; } } : {}) }; }
    const q = L[1], i = [...a].findIndex((c, k) => c !== q[k]), m = ZOG.means(q); return { k: i, text: `Change the ${ORD[i]} letter, the ${Up(a[i])}. ${m ? `You get a word that means: ${m}.` : `Put a ${Up(q[i])} there.`}`.replace(/a (?=[AEFHILMNORSX] there)/, 'an '), label: 'Do it for me', act: s => { s.w.push(q); } };
  },
  view(G) {
    const { p, pad } = G, n = p.a.length, B = book(n), W = 10, wide = G.tall && G.tall < .9, H = wide ? Math.max(6, Math.min(11, G.tall * W)) : ZOG.filled(G, W, 6.4, 13.5, 9.4), still = ZOG.still(), GAP = 1.17; let sel = -1, pend = '', opts = [], raf = 0, climb = null, last = null, shake = 0, boxes = [], fly = 0;
    pad.innerHTML = KEYS.map(r => `<div class="keys">${[...r].map(c => `<button class="key" data-k="${c}">${Up(c)}</button>`).join('')}</div>`).join('');
    /** Which rungs show, from the bottom up: [size, [rung, ...]]. The top one always does. */
    const lay = s => { const T = G.won ? s.w.length : Math.max(p.par + 1, s.w.length + 1), most = Math.min(1.85, (W - 3) / n), z = Math.max(Math.min(most, 1.02), Math.min(most, (H - .35) / (T * GAP))), V = Math.min(T, Math.floor((H - .2) / (z * GAP) + .02)); if (V >= T) return [z, [...Array(T).keys()], T]; const c = s.w.length - 1, a = Math.max(0, Math.min(T - V, c - (V - 3))); return [z, [...Array(V - 1).keys()].map(i => a + i).concat(T - 1), T]; };
    const paint = sketch(G, W, H, c => {
      const s = G.s, t = now(), [z, R, T] = lay(s), g = z * GAP, x0 = (W - n * z) / 2, me = s.w.length - 1, h = G.hint, y = k => H - .1 - (k + 1) * g; c.clearRect(0, 0, W, H); boxes = [];
      const L = x0 - .34, X = W - x0 + .34, up = y(R.length - 1) - .06; for (const x of [L, X]) { c.strokeStyle = WOOD[1]; c.lineWidth = .34; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, H - .2); c.lineTo(x, Math.max(.2, up)); c.stroke(); c.strokeStyle = WOOD[2]; c.lineWidth = .08; c.beginPath(); c.moveTo(x - .07, H - .25); c.lineTo(x - .07, Math.max(.25, up + .05)); c.stroke(); }
      R.forEach((r, k) => {
        const Y = y(k), top = r === T - 1, w = top ? p.b : s.w[r] || '', now_ = r === me && !G.won, jump = k && r - R[k - 1] > 1; c.fillStyle = WOOD[0]; c.beginPath(); c.roundRect(L - .1, Y + z * .42, X - L + .2, z * .2, .1); c.fill(); c.fillStyle = WOOD[2]; c.fillRect(L + .1, Y + z * .44, X - L - .2, z * .05);
        if (jump) { c.fillStyle = '#855039'; for (const e of [-1, 0, 1]) { c.beginPath(); c.arc(W / 2 + e * .34, Y + g * .98, .09, 0, TAU); c.fill(); } }
        for (let i = 0; i < n; i++) {
          const x = x0 + i * z + (now_ && shake && !still && t < shake + 380 ? Math.sin((t - shake) / 28) * .09 * (1 - (t - shake) / 380) : 0), ch = w[i], good = ch && ch === p.b[i] && !(top && !G.won && cur(s)[i] !== p.b[i]), hot = now_ && (sel === i || pend && opts.includes(i) || h && h.k === i), z1 = z * .92; if (now_) boxes.push([x, Y, z]);
          c.globalAlpha = ch ? 1 : .55; c.fillStyle = !ch ? '#f3dcc0' : good ? '#35822f' : top ? '#fff3c9' : now_ ? '#ffffff' : '#fdf6e9'; c.beginPath(); c.roundRect(x + z * .04, Y + z * .05, z1, z * .98, z * .16); c.fill(); c.strokeStyle = hot ? '#c23a22' : good ? '#1e5a1a' : now_ ? '#8a5429' : top ? '#d79a1c' : '#cda981'; c.lineWidth = hot ? .13 : now_ ? .07 : .045; c.stroke(); c.globalAlpha = 1;
          if (ch) caption(c, Up(ch), x + z / 2, Y + z * .55, z * .68, good ? '#fff' : r < me ? '#7a5a42' : '#46210f', null); if (good) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x + z * .26, Y + z * .9, z * .48, z * .05); } if (hot && pend) { c.fillStyle = '#c23a22'; c.beginPath(); c.arc(x + z * .84, Y + z * .14, z * .27, 0, TAU); c.fill(); caption(c, Up(pend), x + z * .84, Y + z * .15, z * .38, '#fff', null); }
        }
      });
      flower(c, X + .5, Math.max(.7, y(R.length - 1) + z * .16), .7); const at = q => { const k = R.indexOf(Math.min(q, T - 1)); return y(k < 0 ? 0 : k) + z * .5; }, u = climb ? Math.min(1, (t - climb.t) / climb.ms) : 1, e = u * u * (3 - 2 * u), by = climb ? climb.y + (at(me) - climb.y) * e : at(me), win = G.won ? Math.min(1, (t - fly) / 700) : 0; bug(c, L - .34 + (climb && u < 1 ? Math.sin(t / 45) * .03 : 0), by - (win && !still ? Math.sin(win * Math.PI) * .5 : 0), Math.min(.62, z * .55), G.won, climb && u < 1 ? Math.sin(t / 60) * .13 : 0); paint.bug = by;
    });
    const run = () => { cancelAnimationFrame(raf); const step = () => { const t = now(); if (climb && t > climb.t + climb.ms) climb = null; if (shake && t > shake + 380) shake = 0; paint(); if (G.alive() && (climb || shake || G.won && t < fly + 720 && !still)) raf = requestAnimationFrame(step); }; step(); };
    /** Where letter c can go in the word you're on. */
    const fits = c => { const w = cur(G.s), L = []; for (let i = 0; i < n; i++) if (c !== w[i]) { const q = put(w, i, c); if (B.all.has(q) && !G.s.w.includes(q)) L.push(i); } return L; };
    const keys = () => { const fade = (p.little || G.opt('fade')) && !G.won, w = cur(G.s); pad.querySelectorAll('button').forEach(b => { const c = b.dataset.k, on = !fade || (sel < 0 ? fits(c).length : c !== w[sel] && B.all.has(put(w, sel, c))); b.style.opacity = on ? '' : '.32'; b.classList.toggle('on', pend === c); b.disabled = !!G.won || !!full(p, G.s); }); };
    const say = (t, bad) => { G.say = t; G.live(); G.say = t; if (bad) { shake = now(); run(); } };
    const go = (i, c) => { const w = cur(G.s), q = put(w, i, c); if (q === w) return say(`That's a ${Up(c)} already.`, true); if (!B.all.has(q)) return say(`${Up(q)} isn't a word that ZOG knows.`, true); if (G.s.w.includes(q)) return say(`You've already been at ${Up(q)}.`, true); G.say = ''; sel = -1; pend = ''; opts = []; G.commit(s => { s.w.push(q); }); };
    const press = c => { if (G.won || full(p, G.s)) return; G.hint = null; if (sel >= 0) return go(sel, c); const L = fits(c); pend = ''; opts = []; if (L.length === 1) return go(L[0], c); if (!L.length) return say(`${/[aefhilmnorsx]/.test(c) ? 'An' : 'A'} ${Up(c)} doesn't make a new word here.`, true); pend = c; opts = L; say(`${Up(c)} fits in more than one spot. Tap the letter it should replace.`); };
    const touch = i => { if (G.won || full(p, G.s)) return; G.hint = null; if (pend) return go(i, pend); sel = sel === i ? -1 : i; say(sel < 0 ? '' : `Which letter should replace the ${Up(cur(G.s)[i])}?`); };
    pad.onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) press(b.dataset.k); };
    return {
      w: W, h: H,
      draw() { const s = G.s, key = s.w.join(); if (!last || last.s !== s || last.key !== key) { if (last && last.s === s && !still && paint.bug !== undefined) climb = { t: now(), y: paint.bug, ms: 380 }; if (last && last.key !== key) { sel = -1; pend = ''; opts = []; } if (G.won) fly = now() + 200; last = { s, key }; } keys(); run(); },
      tap(x, y) { const i = boxes.findIndex(([a, b, z]) => x > a - .05 && x < a + z + .05 && y > b - .15 && y < b + z * GAP + .05); if (i >= 0) touch(i); else if (sel >= 0 || pend) { sel = -1; pend = ''; opts = []; say(''); } },
      spots: () => G.won || full(p, G.s) ? [] : boxes.map(([x, y, z], i) => ({ id: i, x, y, w: z, h: z, say: `Letter ${i + 1}, ${Up(cur(G.s)[i])}`, go: () => touch(i) })), key(k) { if (/^[a-zA-Z]$/.test(k)) { press(k.toLowerCase()); return true; } if (k === 'Escape' && (sel >= 0 || pend)) { sel = -1; pend = ''; opts = []; say(''); return true; } return false; }
    };
  }
});
ZOG.get('ladderbug').parts = { LV, KIN, book, far, way, kin };
}
