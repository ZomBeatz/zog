/* Foglight: hang lamps so the whole harbor is lit and no lamp shines on another. */
{
const { shuffle, range } = ZOG;
/* tier = how it can be worked out. 1: a post or a dark spot has only one way left. 2: also spots where a lamp would leave a post or a dark spot without a way, which you can see right there. 3: also following what a lamp would lead to, a few steps on. Only Expert asks for that: up to Hard nobody ever has to try something out.
   looks = how many spots of the second sort it takes, at least and at most */
const LV = {
  tiny:   { w: 5, h: 5, walls: .22, keep: .8, tier: [1, 1] },
  easy:   { w: 7, h: 7, walls: .24, keep: .75, tier: [1, 1] },
  medium: { w: 8, h: 9, walls: .23, keep: .3, tier: [2, 2], looks: [1, 3] },
  hard:   { w: 9, h: 10, walls: .22, keep: 0, tier: [2, 2], looks: [5, 99] },
  expert: { w: 10, h: 12, walls: .2, keep: 0, tier: [3, 3] }
};
const OPEN = -1, BLANK = 5; // wall values 0 to 4 are numbered posts
const memo = new WeakMap();
function layout(p) {
  if (memo.has(p)) return memo.get(p);
  const { w, h, wall } = p, near = [], rays = [];
  for (let c = 0; c < w * h; c++) {
    const x = c % w, y = Math.floor(c / w); near[c] = []; rays[c] = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let a = x + dx, b = y + dy, k = 0; a >= 0 && b >= 0 && a < w && b < h && wall[b * w + a] === OPEN; a += dx, b += dy, k++) {
      if (!k) near[c].push(b * w + a); if (wall[c] === OPEN) rays[c].push(b * w + a);
    }
  }
  const open = range(w * h).filter(c => wall[c] === OPEN), L = { near, rays, open }; memo.set(p, L); return L;
}
const isLit = (L, s, c) => s[c] === 1 || L.rays[c].some(d => s[d] === 1);

/* ---------- Logic: s[c] is 0 unknown, 1 lamp, 2 no lamp ---------- */
function put(L, s, c) { s[c] = 1; for (const d of L.rays[c]) if (!s[d]) s[d] = 2; }
function count(p, L, s, c) { let a = 0, b = 0; for (const d of L.near[c]) if (s[d] === 1) a++; else if (!s[d]) b++; return [a, b]; }
function broken(p, L, s) {
  for (let c = 0; c < p.wall.length; c++) {
    if (p.wall[c] === OPEN) { if (s[c] === 2 && !isLit(L, s, c) && !L.rays[c].some(d => !s[d])) return c; if (s[c] === 1 && L.rays[c].some(d => s[d] === 1)) return c; }
    else if (p.wall[c] !== BLANK) { const [a, b] = count(p, L, s, c); if (a > p.wall[c] || a + b < p.wall[c]) return c; }
  }
  return -1;
}
/** Finished posts rule out their other sides: nothing to work out. */
function tidy(p, L, s) {
  let hit = false;
  for (let c = 0; c < p.wall.length; c++) if (p.wall[c] >= 0 && p.wall[c] < BLANK && count(p, L, s, c)[0] === p.wall[c])
    for (const d of L.near[c]) if (!s[d]) { s[d] = 2; hit = true; }
  return hit;
}
function basic(p, L, s) {
  tidy(p, L, s);
  for (let c = 0; c < p.wall.length; c++) if (p.wall[c] > 0 && p.wall[c] < BLANK) {
    const [a, b] = count(p, L, s, c);
    if (b && a + b === p.wall[c]) { const at = L.near[c].filter(d => !s[d]); put(L, s, at[0]); return { kind: 'post', lamp: at[0], from: c }; }
  }
  for (const c of L.open) if (!isLit(L, s, c)) {
    const o = L.rays[c].filter(d => !s[d]); if (!s[c]) o.push(c);
    if (o.length === 1) { put(L, s, o[0]); return { kind: 'dark', lamp: o[0], from: c }; }
  }
  return null;
}
function step(p, L, s, max) {
  const b = basic(p, L, s); if (b) return Object.assign(b, { tier: 1 });
  for (let tier = 2; tier <= max; tier++) for (const c of L.open) if (!s[c]) for (const v of tier === 2 ? [1] : [1, 2]) {
    const t = s.slice(); if (v === 1) put(L, t, c); else t[c] = 2;
    let bad = broken(p, L, t);
    if (tier === 3) while (bad < 0 && basic(p, L, t)) bad = broken(p, L, t);
    if (bad >= 0) { if (v === 1) { s[c] = 2; return { kind: 'no', no: c, from: bad, tier }; } put(L, s, c); return { kind: 'must', lamp: c, from: bad, tier }; }
  }
  return null;
}
function grade(p, max) {
  const L = layout(p), s = p.wall.map(v => v === OPEN ? 0 : 2); let t = 1, n = 0, k;
  while ((k = step(p, L, s, max))) { t = Math.max(t, k.tier); if (k.tier > 1) n++; }
  return L.open.every(c => isLit(L, s, c)) && broken(p, L, s) < 0 ? { t, s, n } : null;
}

/* Lessons: what each one teaches, how wide the board is, the board (# = a post without a number) and what to say. */
const LESSONS = [
  ['A post that needs every side', 4, '.#....#..4....3.', 'A post with a 4 touches four lamps, and this one has just four open sides. So all four of them get a lamp. The 3 at the edge works the same way.'],
  ['A post with a 0', 4, '0.....2..2.....0', 'No lamp may sit beside a 0. So how can the spots next to it get their light? Look along the edge for the one place left.'],
  ['A dark spot that one lamp can reach', 5, '..#..0........1..2..', "The 0 in the second row keeps lamps away from its sides. So for the top left corner, there's only one spot left that can light it."],
  ["Where a lamp can't go", 4, '.#....1..#....2.', "Try a lamp in your head. If it would leave a post without enough sides, it can't be there. Mark a spot like that as empty by tapping it twice."]
];
const LEARN = ZOG.lessons(LESSONS.map(q => q[0]));
function lesson(num) { const i = (num - 1) % LESSONS.length, [, w, t] = LESSONS[i], p = { w, h: t.length / w, wall: [...t].map(c => c === '.' ? OPEN : c === '#' ? BLANK : +c) }, g = grade(p, 2); return { ...p, sol: g.s.map(v => v === 1 ? 1 : 0), tier: g.t, lesson: i }; }
async function make(r, level, breathe, num) {
  if (level === 'learn') return lesson(num);
  if (level === 'daily') level = ZOG.dayLevel(num); const { w, h, walls, keep, tier, looks } = LV[level], N = w * h, wall = Array(N).fill(OPEN);
  // Posts are placed in opposite pairs so the harbor looks balanced.
  let left = Math.round(N * walls);
  for (const c of shuffle(r, range(N))) { if (left <= 0) break; if (wall[c] === OPEN) { wall[c] = BLANK; left--; if (wall[N - 1 - c] === OPEN) { wall[N - 1 - c] = BLANK; left--; } } }
  let p = { w, h, wall }; const L = layout(p), s = wall.map(() => 0);
  if (L.open.some(c => !L.rays[c].length)) return null;
  for (const c of shuffle(r, L.open.slice())) if (!isLit(L, s, c)) s[c] = 1;
  const posts = shuffle(r, range(N).filter(c => wall[c] !== OPEN)), full = wall.slice();
  posts.forEach(c => { full[c] = L.near[c].filter(d => s[d] === 1).length; });
  p = { w, h, wall: full };
  let g = grade(p, tier[1]); if (!g) return null;
  // Take numbers away while it can still be worked out.
  let numbered = posts.length;
  for (const c of posts) {
    if (numbered <= posts.length * keep) break;
    await breathe();
    const q = { w, h, wall: p.wall.slice() }; q.wall[c] = BLANK;
    const k = grade(q, tier[1]); if (k) { p = q; g = k; numbered--; }
  }
  if (looks && (g.n < looks[0] || g.n > looks[1])) return null;
  return g.t >= tier[0] ? { w, h, wall: p.wall, sol: g.s.map(v => v === 1 ? 1 : 0), tier: g.t } : null;
}

const LAMP = '<circle r=".44" fill="#fff3b8" opacity=".9"/><path d="M-.12-.27a.12.12 0 0 1 .24 0" fill="none" stroke="#1d2733" stroke-width=".06"/><path d="M-.2-.26h.4l.05.1h-.5z" fill="#1d2733"/><path d="M-.2-.16h.4l.05.36h-.5z" fill="#ffb400"/><path d="M0-.08c.1.1.1.24 0 .24s-.1-.14 0-.24z" fill="#fff"/><path d="M-.07-.16v.36M.07-.16v.36" stroke="#1d2733" stroke-width=".03"/><path d="M-.28.2h.56v.09h-.56z" fill="#1d2733"/>';
const glare = (L, s) => new Set(L.open.filter(c => s[c] === 1 && L.rays[c].some(d => s[d] === 1)));

ZOG.add({
  id: 'foglight', name: 'Foglight', kind: 'Harbor lamps',
  keys: 'Arrow keys pick a square, and Enter or Space changes it.',
  goal: 'Light every open spot. Lamps shine in straight lines until a post blocks them, and no lamp may shine on another. A numbered post touches exactly that many lamps.',
  theme: { bg: '#c3ced9', rise: '#dbe3ea', line: '#98a8b7', text: '#1d2733', dim: '#455464', hot: '#9c5300', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#8b9cae"/><path d="M0 34h120v26H0zM46 0h28v90H46z" fill="#ffe489"/><path d="M0 0h16v30H0zM104 64h16v26h-16z" fill="#a4b3c2"/><g fill="#26313f"><rect x="16" y="4" width="27" height="27" rx="4"/><rect x="77" y="63" width="27" height="27" rx="4"/></g><g font-family="Roboto,system-ui,sans-serif" font-size="19" font-weight="800" text-anchor="middle" fill="#ffe489"><text x="29.5" y="24.5">2</text><text x="90.5" y="83.5">1</text></g><g transform="translate(60 47) scale(46)">${LAMP}</g>`,
  rules: ["Put out lamps until every open square is lit.", "A lamp shines up, down, left and right until a post blocks it.", "No lamp may shine on another lamp.", "A number on a post is how many lamps sit right beside it. Diagonals don't count.", "Up to Hard you never have to guess. When no spot is certain, look for one where a lamp can't go: it would leave a post short, or a dark spot with nothing left to light it."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, k === 'tiny' ? { name: 'Starter', info: '5 × 5, to learn how it works', little: true } : { name: k[0].toUpperCase() + k.slice(1), info: `${v.w} × ${v.h}${{ medium: ', with fewer numbers to go by', hard: ', and it takes some working out', expert: ', and you have to think a few steps ahead' }[k] || ''}` }]).concat([['daily', ZOG.daily('Daily harbor')], ['learn', LEARN.level]])),
  options: [], log: LEARN.log, page: LEARN.page,
  print(p) {
    const { w, h } = p, grid = (size, key) => `<svg viewBox="-.03 -.03 ${w + .06} ${h + .06}" width="${w * size}" height="${h * size}">${p.wall.map((v, c) => { const x = c % w, y = Math.floor(c / w); return `<rect x="${x}" y="${y}" width="1" height="1" fill="${v === OPEN ? '#fff' : '#222'}" stroke="#000" stroke-width=".03"/>${v >= 0 && v < BLANK ? `<text x="${x + .5}" y="${y + .71}" font-family="Roboto,Arial,sans-serif" font-size=".6" font-weight="700" text-anchor="middle" fill="#fff">${v}</text>` : key && p.sol[c] ? `<circle cx="${x + .5}" cy="${y + .5}" r=".3" fill="#000"/>` : ''}`; }).join('')}</svg>`;
    return `<h1>Foglight</h1><p class="who"><span>Draw a circle for each lamp until every white square is lit.</span><span>Name: ______________________</span></p>${grid(Math.min(56, 620 / w, 660 / h))}<p>A lamp shines up, down, left and right until a dark post blocks it. No lamp may shine on another one. A number says how many lamps sit right beside that post.</p><div class="key2">Answers${grid(Math.min(190 / w, 18), true)}</div><p class="foot">Made with ZOG, zog.zombeatzmedia.com</p>`;
  },
  make,
  /** Boards that were made ahead when Hard still took some trying out, and haven't been started, make way for new ones. */
  adopt(R) { const p = (R.boards || {}).hard; if (p && p.tier > 2 && !(R.games || {}).hard) delete R.boards.hard; },
  start: p => p.wall.map(() => 0), // 0 empty, 1 lamp, 2 marked
  won(p, s) { const L = layout(p); return L.open.every(c => isLit(L, s, c)) && !glare(L, s).size && p.wall.every((v, c) => v < 0 || v === BLANK || count(p, L, s, c)[0] === v); },
  status(p, s) {
    const L = layout(p), dark = L.open.filter(c => !isLit(L, s, c)).length;
    if (glare(L, s).size) return 'Two lamps shine on each other.';
    if (p.wall.some((v, c) => v >= 0 && v < BLANK && count(p, L, s, c)[0] > v)) return 'A post has too many lamps.';
    if (p.lesson !== undefined && dark) return LESSONS[p.lesson][3]; if (!dark) return 'All lit, but a numbered post needs more lamps.';
    return s.some(v => v === 1) ? `${dark} ${dark === 1 ? 'spot' : 'spots'} still dark` : 'Tap once for a lamp, twice to mark a spot as empty.';
  },
  hint(p, st) {
    const L = layout(p), x = st.findIndex((v, c) => v === 1 && !p.sol[c]), m = st.findIndex((v, c) => v === 2 && p.sol[c]);
    if (x >= 0) return { text: "There's no lamp here.", aim: x, label: 'Take it away', act: s => { s[x] = 0; } };
    if (m >= 0) return { text: "This spot shouldn't be marked empty.", aim: m, label: 'Remove the mark', act: s => { s[m] = 0; } };
    const s = p.wall.map(v => v === OPEN ? 0 : 2);
    st.forEach((v, c) => { if (v === 1) put(L, s, c); }); st.forEach((v, c) => { if (v === 2) s[c] = 2; });
    const k = step(p, L, s, 3), post = p.wall[k.from] !== OPEN;
    const stuck = post ? `the ${p.wall[k.from]} post can't work out` : 'the outlined spot has no way to be lit';
    const text = { post: () => `This ${p.wall[k.from]} post has just enough open sides left, so they all hold lamps.`,
      dark: () => k.lamp === k.from ? 'Nothing else can light this spot, so it needs its own lamp.' : 'The outlined spot is dark, and only a lamp here can reach it.',
      no: () => k.tier === 2 ? `With a lamp here, ${stuck}.` : `Imagine a lamp here and follow it through: ${stuck}.`,
      must: () => `Imagine no lamp here and follow it through: ${stuck}. So it needs one.` }[k.kind]();
    const nudge = post ? { aim: -1, look: k.from, text: `Look at this ${p.wall[k.from]} post, and count the sides where a lamp could still go.` } : { aim: -1, look: k.from, text: 'Look at the outlined spot. Which spots could still light it?' };
    return k.lamp !== undefined ? { nudge, text, aim: k.lamp, look: k.from, label: 'Hang a lamp', act: s => { s[k.lamp] = 1; } } : { nudge, text, aim: k.no, look: k.from, label: 'Mark it empty', act: s => { s[k.no] = 2; } };
  },
  view(G) {
    const { p, el } = G, { w, h } = p, L = layout(p), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : Math.floor(y) * w + Math.floor(x);
    el.innerHTML = `<svg viewBox="-.05 -.05 ${w + .1} ${h + .1}"><rect x="-.05" y="-.05" width="${w + .1}" height="${h + .1}" rx=".15" fill="#31475a"/>${p.wall.map((v, c) => `<rect class="${v === OPEN ? 'sea' : 'post'}" x="${c % w + .025}" y="${Math.floor(c / w) + .025}" width=".95" height=".95" rx=".09"/>`).join('')}<g></g></svg>`;
    const rects = [...el.querySelectorAll('rect')].slice(1), g = el.querySelector('g');
    let old = null, to = 2, last = -1;
    return {
      w, h, cursor: () => ({ cols: w, rows: h }),
      draw() {
        const s = G.s, H = G.hint, bad = glare(L, s); let o = '';
        L.open.forEach(c => rects[c].classList.toggle('lit', isLit(L, s, c)));
        const ring = (c, col) => `<rect x="${c % w + .07}" y="${Math.floor(c / w) + .07}" width=".86" height=".86" rx=".1" fill="none" stroke="${col}" stroke-width=".1"/>`;
        p.wall.forEach((v, c) => {
          const T = `transform="translate(${c % w + .5} ${Math.floor(c / w) + .5})"`;
          if (v >= 0 && v < BLANK) { const n = count(p, L, s, c)[0]; o += `<text ${T} dy=".21" font-size=".6" font-weight="800" text-anchor="middle" fill="${n > v ? '#ff7466' : n === v ? '#ffd35a' : '#fff'}">${v}</text>`; }
          else if (s[c] === 1) o += `<g ${T}><g class="${old && old[c] !== 1 ? 'pop' : ''}">${LAMP}</g></g>` + (bad.has(c) ? ring(c, '#d22a1c') : '');
          else if (s[c] === 2) o += `<circle ${T} r=".09" fill="#1d2733" opacity=".65"/>`;
        });
        if (H) o += (H.look !== undefined && H.look !== H.aim ? ring(H.look, H.aim < 0 ? '#7a2be0' : '#fff') : '') + (H.aim >= 0 ? ring(H.aim, '#7a2be0') : '');
        old = s.slice(); g.innerHTML = o;
      },
      tap(x, y) { const c = at(x, y); if (c >= 0 && p.wall[c] === OPEN) G.commit(s => { s[c] = (s[c] + 1) % 3; }); },
      drag(x, y, x0, y0, first) {
        const c = at(x, y), c0 = at(x0, y0); if (c < 0 || (first && c === c0)) return !first;
        const paint = d => { if (p.wall[d] === OPEN && G.s[d] !== 1) G.s[d] = to; };
        if (first) { if (c0 < 0) return false; G.snap(); to = G.s[c0] === 2 ? 0 : 2; paint(c0); last = c0; }
        const xa = last % w, ya = Math.floor(last / w), xb = c % w, yb = Math.floor(c / w), k = Math.max(Math.abs(xb - xa), Math.abs(yb - ya));
        for (let i = 1; i <= k; i++) paint(Math.round(ya + (yb - ya) * i / k) * w + Math.round(xa + (xb - xa) * i / k));
        last = c; G.live(); return true;
      }
    };
  }
});
}
