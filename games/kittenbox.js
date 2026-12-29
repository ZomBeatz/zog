/* Kittenbox: drag a box around kittens whose numbers add up to ten. Either every last kitten has to end up in a box of its own group, or there are only so many boxes and they have to be packed full. */
{
const { int, pick, shuffle, range } = ZOG, TEN = 10, NAMED = { 5: 'five', 10: 'ten', 20: 'twenty', 100: 'a hundred' }, whole = p => p.ten || TEN, named = p => NAMED[whole(p)];
/* w, h = kittens across and down, most = the most kittens in a box, big = how often a box holds more than two or three, clever = [least, most] times that you have to see that a box would leave another kitten with nobody.
   ten = what a box adds up to when it isn't ten, unit = every number is so many times this.
   For the games with only so many boxes: boxes = how many there are, slack = how far under the best known packing the goal is. */
const LV = {
  easy: { w: 4, h: 5, most: 4, big: .25, clever: [0, 0] }, medium: { w: 6, h: 6, most: 4, big: .35, clever: [0, 2] }, hard: { w: 7, h: 8, most: 5, big: .45, clever: [3, 99] }, expert: { w: 8, h: 10, most: 6, big: .55, clever: [8, 99] }, master: { w: 9, h: 12, most: 8, big: .65, clever: [16, 99] },
  fmedium: { w: 6, h: 6, boxes: 5, slack: .1 }, fhard: { w: 7, h: 8, boxes: 7, slack: .05 }, fexpert: { w: 8, h: 10, boxes: 9, slack: 0 },
  five: { w: 5, h: 5, ten: 5, most: 4, big: .15, clever: [0, 2] }, twenty: { w: 6, h: 6, ten: 20, most: 4, big: .35, clever: [0, 2] }, hundred: { w: 5, h: 6, ten: 100, unit: 5, most: 4, big: .2, clever: [0, 2] }
};
/** Every box that adds up to ten, once for each group of kittens: [left, top, right, bottom, kittens], drawn as tight as it goes. gaps = whether empty spots may be inside. */
function boxes(w, h, g, ten = TEN) {
  const L = [], col = new Int16Array(w), cnt = new Int16Array(w);
  for (let y0 = 0; y0 < h; y0++) { col.fill(0); cnt.fill(0);
    for (let y1 = y0; y1 < h; y1++) { let any = false; for (let x = 0; x < w; x++) { const v = g[y1 * w + x]; if (v) { col[x] += v; cnt[x]++; any = true; } } if (!any) continue; // the bottom row has to have a kitten in it
      for (let x0 = 0; x0 < w; x0++) { if (!cnt[x0]) continue; let t = 0, n = 0; for (let x1 = x0; x1 < w; x1++) { t += col[x1]; n += cnt[x1]; if (t > ten) break; if (t < ten || !cnt[x1]) continue; let a = false, b = false; for (let x = x0; x <= x1; x++) { if (g[y0 * w + x]) a = true; if (g[y1 * w + x]) b = true; } if (a && b) L.push([x0, y0, x1, y1, n]); break; } }
    } } return L;
}
const inside = (w, g, [x0, y0, x1, y1]) => { const L = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y * w + x]) L.push(y * w + x); return L; };
const meet = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3], same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
/* ---------- Everyone in a box: S = { L: boxes that could still be right, on: which of them are, of: for each kitten the boxes it could be in, done } ---------- */
const open = (w, h, g, ten) => { const L = boxes(w, h, g, ten), of = g.map(() => []); L.forEach((q, i) => inside(w, g, q).forEach(c => of[c].push(i))); return { w, h, g, L, of, on: L.map(() => true), done: g.map(() => -1) }; };
function set(S, i) { const q = S.L[i]; for (const c of inside(S.w, S.g, q)) S.done[c] = i; S.L.forEach((o, j) => { if (j !== i && S.on[j] && meet(o, q)) S.on[j] = false; }); }
/** One step of reasoning. Gives { q, c, why } for a box that has to be there, true for progress, false when these tricks aren't enough. */
function step(S, clever) {
  const { L, of, on, done } = S, can = c => of[c].filter(i => on[i]); for (let c = 0; c < of.length; c++) if (done[c] < 0) { const A = can(c); if (!A.length) return false; if (A.length === 1) { set(S, A[0]); return { q: L[A[0]], c }; } }
  if (clever) for (let c = 0; c < of.length; c++) if (done[c] < 0) { const A = can(c); if (A.length > 6) continue; let hit = false; for (const i of new Set(A.length ? of.flatMap((B, e) => done[e] < 0 && e !== c ? can(e) : []) : [])) if (on[i] && !A.includes(i) && A.every(j => meet(L[i], L[j]))) { on[i] = false; hit = true; } if (hit) return true; } // a box that would leave this kitten with nobody
  return false;
}
function run(w, h, g, clever, ten) { const S = open(w, h, g, ten); let hard = 0, left = g.length; for (;;) { const q = step(S, clever); if (!q) break; if (q === true) hard++; } left = S.done.filter(i => i < 0).length; return { left, hard, S }; }
/** Cut the whole field up into boxes, the first free spot first. */
function cut(r, L) {
  const { w, h } = L, on = Array(w * h).fill(-1), T = []; for (let c = 0; c < w * h; c++) { if (on[c] >= 0) continue; const x = c % w, y = Math.floor(c / w), O = []; for (let a = 1; a <= 5 && x + a <= w && on[c + a - 1] < 0; a++) for (let b = 1; b <= 5 && y + b <= h && a * b <= L.most; b++) if (a * b > 1) O.push([x, y, x + a - 1, y + b - 1, a * b]); if (!O.length) return null; const big = r() < L.big, P = O.filter(q => q[4] > 3 === big), q = pick(r, P.length ? P : O); for (let j = q[1]; j <= q[3]; j++) for (let i = q[0]; i <= q[2]; i++) on[j * w + i] = T.length; T.push(q); } return T;
}
/** Share ten, or whatever it is, out among so many kittens. */
const share = (r, k, ten = TEN, unit = 1) => { const n = ten / unit, at = shuffle(r, range(n - 1)).slice(0, k - 1).map(v => v + 1).sort((a, b) => a - b); return range(k).map(i => ((i < k - 1 ? at[i] : n) - (i ? at[i - 1] : 0)) * unit); };
function pack(r, L) {
  let T = null; for (let t = 0; t < 60 && !T; t++) T = cut(r, L); if (!T) return null; const { w, h } = L, g = Array(w * h).fill(0), all = Array(w * h).fill(1), C = T.map(q => inside(w, all, q)), deal = i => share(r, C[i].length, L.ten, L.unit).forEach((v, k) => { g[C[i][k]] = v; }); T.forEach((q, i) => deal(i));
  let R = run(w, h, g, L.clever[1], L.ten); for (let t = 0; t < 200 && R.left; t++) { const c = pick(r, range(w * h).filter(c => R.S.done[c] < 0)), was = g.slice(), i = C.findIndex(A => A.includes(c)); deal(i); if (r() < .3) deal(int(r, T.length)); const q = run(w, h, g, L.clever[1], L.ten); if (q.left <= R.left + (r() < .1 ? 2 : 0)) R = q; else was.forEach((v, c) => { g[c] = v; }); }
  return R.left || R.hard < L.clever[0] || R.hard > L.clever[1] ? null : { w, h, g, T };
}
/* ---------- Only so many boxes: boxed kittens go home and leave room, so later boxes can reach over the gaps ---------- */
const without = (w, g, q) => { const n = g.slice(); for (const c of inside(w, g, q)) n[c] = 0; return n; }, home = (p, s) => s.b.reduce((n, q) => n + q[4], 0), left = (p, s) => s.b.reduce((g, q) => without(p.w, g, q), p.g);
/** The fullest packing that a good look finds: keeps the best few fields after every box, and stops at the goal. */
function fullest(w, h, g, n, goal = 1e9, few = 160) {
  let now = [{ g, way: [], got: 0 }], top = now[0];
  for (let k = 0; k < n; k++) { const O = []; for (const a of now) for (const q of boxes(w, h, a.g)) O.push([a.got + q[4], a, q]); if (!O.length) break; O.sort((a, b) => b[0] - a[0]); const seen = new Set(), next = []; for (const [got, a, q] of O) { const f = without(w, a.g, q), id = String.fromCharCode(...f); if (seen.has(id)) continue; seen.add(id); next.push({ g: f, way: [...a.way, q], got }); if (got >= goal || next.length >= few) break; } now = next; if (now[0].got > top.got) top = now[0]; if (top.got >= goal) break; } return top;
}
function make(r, level) {
  const L = LV[level]; if (!L.boxes) { const q = pack(r, L); return q && { w: L.w, h: L.h, g: q.g, T: q.T, ...(L.ten ? { ten: L.ten } : {}), ...(L.unit ? { unit: L.unit } : {}) }; }
  const g = range(L.w * L.h).map(() => r() < .55 ? 1 + int(r, 9) : 1 + int(r, 4)), top = fullest(L.w, L.h, g, L.boxes); if (top.way.length < L.boxes || !L.slack && fullest(L.w, L.h, g, L.boxes, 1e9, 1).got >= top.got) return null; // at its hardest, always taking the fullest box in sight isn't enough
  return { w: L.w, h: L.h, g, max: L.boxes, goal: Math.round(top.got * (1 - L.slack)), way: top.way };
}
const plans = new Map();
/** A way to reach the goal from here, or null. Remembered, so asking again is quick. */
function plan(p, s) { const n = home(p, s), id = [p.num, p.goal, p.g.slice(0, 12).join(''), JSON.stringify(s.b)].join(); if (p.way && s.b.every((q, i) => same(q, p.way[i]))) return p.way.slice(s.b.length); if (!plans.has(id)) { if (plans.size > 60) plans.clear(); const q = s.b.length < p.max ? fullest(p.w, p.h, left(p, s), p.max - s.b.length, p.goal - n) : { got: 0 }; plans.set(id, q.got >= p.goal - n ? q.way : null); } return plans.get(id); }
const kits = n => ZOG.many(n, 'kitten');
function hint(p, s) {
  if (p.max) { const way = plan(p, s); if (!way || !way.length) return { text: `I can't find a way to get ${p.goal} kittens home from here.`, lost: true }; const q = way[0]; return { text: `This box holds ${kits(q[4])}.${q[4] < 4 ? ' That\'s not many, but the rest still works out.' : ''}`, q, label: 'Box them up', act: s => { s.b.push(q); } }; }
  const bad = s.b.find(q => !p.T.some(o => same(o, q))); if (bad) return { text: `This box isn\'t right. It adds up to ${named(p)}, but it leaves somebody next to it with nobody to go with.`, q: bad, bad: true, label: 'Open it', act: s => { s.b = s.b.filter(q => !same(q, bad)); } };
  const S = open(p.w, p.h, p.g, p.ten); for (const q of s.b) set(S, S.L.findIndex(o => same(o, q))); let k, far = false; while ((k = step(S, 1)) === true) far = true; const q = k ? k.q : p.T.find(q => !s.b.some(o => same(o, q))), c = k ? k.c : q[1] * p.w + q[0];
  return { nudge: { c, text: `Look at the ringed ${p.g[c]}. ${far ? 'It has several boxes to choose from, but most of them would leave somebody alone.' : `Which box around it adds up to ${named(p)}?`}` }, text: far ? `Look at this ${p.g[c]}. Every other box around here would leave some kitten with nobody to go with.` : `This ${p.g[c]} only has one box left that adds up to ${named(p)}.`, q, c, label: 'Box them up', act: s => { s.b = s.b.filter(o => !meet(o, q)); s.b.push(q); } };
}
/** What went in the boxes, as sums: [[sum, how many times]…]. */
function sums(p, s) { const n = new Map(); let g = p.g; for (const q of s.b) { const t = inside(p.w, g, q).map(c => g[c]).sort((a, b) => a - b).join(' + ') + ` = ${whole(p)}`; n.set(t, (n.get(t) || 0) + 1); if (p.max) g = without(p.w, g, q); } return [...n].sort((a, b) => a[0].split('+').length - b[0].split('+').length || parseInt(a[0]) - parseInt(b[0]) || (a[0] < b[0] ? -1 : 1)); }
const line = ([t, n]) => t.replace(/ /g, '\u00a0') + (n > 1 ? `\u00a0(${n}\u00a0times)` : ''), FEW = 8;
const T = 'font-family="Roboto,system-ui,sans-serif" font-weight="800"', FUR = ['', '#fff4dd', '#ffe2ad', '#ffcb80', '#ffb05c', '#e7cfae', '#d5d9e4', '#b7c3da', '#d3b192', '#c1b4d6'], INK = '#352043', CARD = '#d29a5c', CARD2 = '#6e4219';
const HEAD = 'M.13.33L.13.08Q.14.02.2.05L.37.17Q.5.13.63.17L.8.05Q.86.02.87.08L.87.33Q.97.5.92.68.83.93.5.93.17.93.08.68.03.5.13.33z';
const face = (v, n, sleepy) => `<path d="${HEAD}" fill="${FUR[(v - 1) % 9 + 1]}" stroke="${INK}" stroke-width=".035" stroke-linejoin="round"/><path d="M.19.13L.2.27.31.2zM.81.13L.8.27.69.2z" fill="#f08fa4"/>${sleepy ? `<path d="M.27.35q.06.06.12 0M.61.35q.06.06.12 0" fill="none" stroke="${INK}" stroke-width=".03" stroke-linecap="round"/>` : `<circle cx=".33" cy=".35" r=".042" fill="${INK}"/><circle cx=".67" cy=".35" r=".042" fill="${INK}"/>`}<path d="M.46.36h.08L.5.405z" fill="#e0647f"/><text x=".5" y="${n > 9 ? .81 : .83}" font-size="${n > 9 ? .43 : .5}" text-anchor="middle" fill="${INK}" ${T}>${n}</text>`;
const crate = (x, y, w, h) => `<rect x="${x + .06}" y="${y + .06}" width="${w - .12}" height="${h - .12}" rx=".13" fill="${CARD}" stroke="${CARD2}" stroke-width=".07"/><path d="M${x + .17} ${y + .13}h${w - .34}" stroke="#e5b87c" stroke-width=".05" stroke-linecap="round"/>`;
const PAW = '<g fill="#fff" opacity=".13"><ellipse cx=".5" cy=".6" rx=".14" ry=".11"/><circle cx=".32" cy=".47" r=".06"/><circle cx=".44" cy=".37" r=".06"/><circle cx=".57" cy=".37" r=".06"/><circle cx=".68" cy=".47" r=".06"/></g>';

ZOG.add({
  id: 'kittenbox', name: 'Kittenbox', kind: 'Boxes of ten',
  goal: 'Drag a box around kittens whose numbers add up to ten. A box holds exactly ten, no more and no less.',
  theme: { bg: '#4b3566', rise: '#60477e', line: '#8c70ab', text: '#fdf5ff', dim: '#dccbea', hot: '#ffbe55', ink: '#3a2206' },
  art: `<rect width="120" height="90" fill="#b9a2e0"/><rect y="62" width="120" height="28" fill="#8d73bd"/><path d="M14 44L4 34M106 44l10-10" stroke="#a66d35" stroke-width="7" stroke-linecap="round"/><g transform="translate(14 14) scale(32)">${face(3, 3)}</g><g transform="translate(44 10) scale(32)">${face(6, 6)}</g><g transform="translate(74 14) scale(32)">${face(1, 1)}</g><path d="M12 42h96v36q0 4-4 4H16q-4 0-4-4z" fill="#c98d50" stroke="#a66d35" stroke-width="3" stroke-linejoin="round"/><text x="60" y="71" font-size="26" text-anchor="middle" fill="#fff6e6" ${T}>10</text>`,
  rules: ["Every kitten has a number. <b>Drag</b> from one corner to another to put a box around some of them. If their numbers add up to <b>ten</b>, the box closes.", "Not good at dragging? Tap one corner, then the other.", "In 'Everyone gets a box', every single kitten has to end up in a box, and boxes can't overlap. Tap a box to open it again. There's exactly one answer, and you never have to guess.", "Start with the big numbers. A 9 can only go with a 1.", "In 'Only so many boxes', boxed kittens go home and leave room, so a box can reach over the empty spots. Pack the boxes full: lots of small numbers make a fuller box than a 9 and a 1.", "In 'Other numbers', a box holds exactly five, twenty or a hundred instead."],
  keys: 'Arrow keys move. Press Enter on one corner of a box, go to the opposite corner, and press Enter there.', room: true, unit: 'litter',
  levels: {
    easy: { head: 'Everyone gets a box', name: 'Easy', info: '20 kittens' }, medium: { name: 'Medium', info: '36 kittens' }, hard: { name: 'Hard', info: '56 kittens, and fuller boxes' }, expert: { name: 'Expert', info: '80 kittens. Think of the neighbors' }, master: { name: 'Master', info: '108 kittens, up to eight in a box' },
    fmedium: { head: 'Only so many boxes', name: 'Medium', info: 'Five boxes. Pack them well' }, fhard: { name: 'Hard', info: 'Seven boxes, packed tight' }, fexpert: { name: 'Expert', info: 'Nine boxes, with hardly any room to spare' },
    five: { head: 'Other numbers', name: 'Make 5', info: '25 kittens, with small numbers' }, twenty: { name: 'Make 20', info: '36 kittens' }, hundred: { name: 'Make 100', info: '30 kittens, counting in fives' }
  }, tags: ['', 'Packing', ''],
  make, hint, start: () => ({ b: [] }), won: (p, s) => p.max ? home(p, s) >= p.goal : home(p, s) === p.g.length,
  extra: (p, s) => p.max ? `${kits(home(p, s))} home${s.b.length < p.max ? `, with ${ZOG.many(p.max - s.b.length, 'box')} to spare` : ''}.` : '',
  aside: (p, s, good) => { if (!good) return ''; const L = sums(p, s); return `${L.slice(0, FEW).map(line).join(', ')}${L.length > FEW ? `, and ${L.length - FEW} more` : ''}.`; },
  after: (R, { p, s, good }) => { const L = good ? sums(p, s) : []; return L.length > FEW ? { text: 'See every box', show: ['Your boxes', `<p>${L.map(line).join('<br>')}</p>`] } : null; },
  status(p, s, G) {
    const say = G.view && G.view.say && G.view.say(); if (say) return say; const n = home(p, s);
    if (p.max) return s.b.length >= p.max ? `That was the last box, and ${kits(n)} got home. You need ${p.goal}. Take a few back and pack them fuller.` : s.b.length ? `${n} of ${p.goal} kittens home. ${ZOG.many(p.max - s.b.length, 'box')} left.` : `Get ${p.goal} kittens home with ${ZOG.many(p.max, 'box')}. Low numbers make fuller boxes.`;
    return n ? `${n} of ${p.g.length} kittens in a box.` : `Drag from corner to corner to box up kittens that add up to ${named(p)}. Everyone needs a box.`;
  },
  view(G) {
    const { p, el, pad } = G, flip = G.tall && G.tall < .95 && p.h > p.w, W = flip ? p.h : p.w, H = flip ? p.w : p.h, at = c => { const x = c % p.w, y = Math.floor(c / p.w); return flip ? [y, x] : [x, y]; }, box = q => flip ? [q[1], q[0], q[3], q[2]] : q.slice(0, 4), M = .12; let from = null, to = null, cur = null, msg = '', tug = false, typed = false, was = G.s.b.length;
    el.innerHTML = `<svg viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}"><rect x="${-M}" y="${-M}" width="${W + 2 * M}" height="${H + 2 * M}" rx=".25" fill="#8d73bd"/><g class="crates"></g><g class="cats"></g><g class="pull"></g><g class="going"></g></svg>`; const [crates, cats, pull, going] = ['.crates', '.cats', '.pull', '.going'].map(q => el.querySelector(q));
    const g = () => p.max ? left(p, G.s) : p.g, cell = (x, y) => [Math.max(0, Math.min(W - 1, Math.floor(x - M))), Math.max(0, Math.min(H - 1, Math.floor(y - M)))], area = () => from && to ? box([Math.min(from[0], to[0]), Math.min(from[1], to[1]), Math.max(from[0], to[0]), Math.max(from[1], to[1])]) : null, sum = q => inside(p.w, g(), q).reduce((a, c) => a + g()[c], 0);
    const paint = () => {
      const q = area(), h = G.hint; let o = ''; const show = (q, col, dash) => { const [x, y, X, Y] = box(q); return `<rect x="${x + .04}" y="${y + .04}" width="${X - x + .92}" height="${Y - y + .92}" rx=".16" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width=".1" ${dash ? 'stroke-dasharray=".22 .16"' : ''}/>`; };
      if (h && (h.q || h.c !== undefined)) { if (h.q) o += show(h.q, h.bad ? '#ff8d7a' : '#ffe08a', true); if (h.c !== undefined) { const [x, y] = at(h.c); o += `<circle cx="${x + .5}" cy="${y + .5}" r=".52" fill="none" stroke="#fff" stroke-width=".07"/>`; } }
      if (cur && !from && !G.won) o += `<rect x="${cur[0] + .06}" y="${cur[1] + .06}" width=".88" height=".88" rx=".14" fill="none" stroke="#fff" stroke-width=".06"/>`;
      if (q) { const v = sum(q), TEN = whole(p), ok = v === TEN, [x, y, X] = box(q), n = String(v).length, bw = .62 + n * .3, bx = Math.max(0, Math.min(W - bw, (x + X + 1 - bw) / 2)), by = y >= 1 ? y - .92 : box(q)[3] + 1.08 <= H - .8 ? box(q)[3] + 1.08 : y + .06; o += show(q, ok ? '#9be36b' : v > TEN ? '#ff8d7a' : '#ffffff') + `<g><rect x="${bx}" y="${by}" width="${bw}" height=".84" rx=".28" fill="${ok ? '#4f9a2c' : v > TEN ? '#c23b2b' : INK}" stroke="#fff" stroke-width=".05"/><text x="${bx + bw / 2}" y="${by + .63}" font-size=".6" text-anchor="middle" fill="#fff" ${T}>${v}</text></g>`; }
      pull.innerHTML = o;
    };
    const shut = () => {
      const q = area(); from = to = null; if (!q) return paint(); const C = inside(p.w, g(), q), v = C.reduce((a, c) => a + g()[c], 0), TEN = whole(p); if (p.max && G.s.b.length >= p.max) { msg = 'There are no boxes left. Undo to take one back.'; return G.draw(); } if (v !== TEN) { msg = !C.length ? '' : v > TEN ? `That's ${v}, which is ${v - TEN} too many. A box holds exactly ${named(p)}.` : `That's ${v}. It takes ${TEN - v} more to make ${named(p)}.`; if (C.length > 1) ZOG.shake(el); return G.draw(); }
      const X = C.map(c => c % p.w), Y = C.map(c => Math.floor(c / p.w)), t = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), C.length]; if (G.s.b.some(o => same(o, t)) && !p.max) return G.draw(); G.commit(s => { if (!p.max) s.b = s.b.filter(o => !meet(o, t)); s.b.push(t); });
    };
    const mark = c => { msg = ''; G.hint = null; if (from) { to = c; shut(); } else { const id = flip ? c[0] * p.w + c[1] : c[1] * p.w + c[0], i = p.max ? -1 : G.s.b.findIndex(q => inside(p.w, p.g, q).includes(id)); if (i >= 0) { from = to = null; return G.commit(s => { s.b.splice(i, 1); }); } from = to = c; G.draw(); } };
    if (p.max) pad.innerHTML = `<svg viewBox="0 0 ${p.max * 1.2} 1" style="height:34px;max-width:100%;margin:auto;display:block" aria-hidden="true"></svg>`;
    return {
      w: W + 2 * M, h: H + 2 * M, say: () => { if (msg || !from) return msg; const q = area(), v = q ? sum(q) : 0, one = !to || from.join() === to.join(), left = whole(p) - v; return `So far: ${v}. ${one && !tug ? typed ? 'Go to the opposite corner and press Enter.' : 'Now tap the opposite corner.' : left > 0 ? `${left} more to go.` : left ? `That's ${-left} too many.` : tug ? 'Let go to close the box.' : 'Press Enter to close the box.'}`; },
      draw() {
        const { s } = G, f = g(), n = s.b.length, fresh = n > was ? s.b[n - 1] : null; was = n; const inn = new Set(p.max ? [] : s.b.flatMap(q => inside(p.w, p.g, q)));
        crates.innerHTML = p.max ? '' : s.b.map(q => { const [x, y, X, Y] = box(q); return `<g ${q === fresh ? 'class="pop" style="transform-box:fill-box;transform-origin:center"' : ''}>${crate(x, y, X - x + 1, Y - y + 1)}</g>`; }).join('');
        cats.innerHTML = p.g.map((v, c) => { const [x, y] = at(c); return `<g transform="translate(${x} ${y})${inn.has(c) ? ' translate(.12 .13) scale(.76)' : ''}">${f[c] ? face(v, v, inn.has(c) || G.won) : PAW}</g>`; }).join('');
        if (p.max && fresh) { const [x, y, X, Y] = box(fresh), w = X - x + 1, h = Y - y + 1; going.innerHTML = `<g style="transform-box:fill-box;transform-origin:center">${crate(x, y, w, h)}<path d="M${x + w / 2} ${y + .1}v${h - .2}" stroke="#ecd3a6" stroke-width=".2"/><text x="${x + w / 2}" y="${y + h / 2 + .25}" font-size=".7" text-anchor="middle" fill="#fff" stroke="${CARD2}" stroke-width=".14" paint-order="stroke" ${T}>+${fresh[4]}</text></g>`; const e = going.firstChild; ZOG.move(e, [{ opacity: 1, transform: 'scale(1.060)' }, { opacity: 1, transform: 'scale(1)', offset: .55 }, { opacity: 0, transform: 'scale(.7)' }], 620, { fill: 'forwards' }); setTimeout(() => e.remove(), 640); }
        if (p.max) pad.firstChild.innerHTML = range(p.max).map(i => `<g transform="translate(${i * 1.2 + .1} .1)" ${i < n ? 'opacity=".5"' : ''}>${crate(0, 0, 1, .85)}${i < n ? `<text x=".5" y=".66" font-size=".55" text-anchor="middle" fill="#fff" ${T}>${s.b[i][4]}</text>` : ''}</g>`).join(''); paint();
      },
      drag(x, y, x0, y0, first) { if (first) { tug = true; from = cell(x0, y0); G.hint = null; msg = ''; G.draw(); } const c = cell(x, y); if (!to || c[0] !== to[0] || c[1] !== to[1]) { to = c; paint(); G.live(); } return true; },
      drop() { tug = false; if (from && to && from[0] === to[0] && from[1] === to[1]) { const c = from; from = to = null; return mark(c); } shut(); }, tap(x, y) { cur = null; typed = false; mark(cell(x, y)); },
      key(k) { if (/^Arrow/.test(k)) { const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; cur = cur ? [(cur[0] + dx + W) % W, (cur[1] + dy + H) % H] : [0, 0]; if (from) { to = cur; G.live(); } paint(); return true; } if ((k === 'Enter' || k === ' ') && cur) { typed = true; mark(cur); return true; } return false; }
    };
  }
});
ZOG.get('kittenbox').parts = { LV, boxes, inside, run, pack, fullest };
if (typeof module !== 'undefined') module.exports = { LV, boxes, inside, run, cut, pack, make, fullest };
}
