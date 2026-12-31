/* Molehush: dig up the whole lawn without waking a mole. Never needs a guess. */
{
const { pick, shuffle, range } = ZOG;
const LV = {
  easy:   { w: 8, h: 8, moles: 10, tier: [1, 1] },
  medium: { w: 9, h: 11, moles: 18, tier: [2, 2] },
  hard:   { w: 10, h: 13, moles: 26, tier: [2, 3] },
  expert: { w: 11, h: 15, moles: 37, tier: [3, 3] },
  master: { w: 12, h: 17, moles: 56, tier: [3, 3], deep: 2 } // deep = how many times the hardest kind of thinking is needed
};
const memo = {};
function around(p) {
  const k = p.w + 'x' + p.h; if (memo[k]) return memo[k];
  return memo[k] = range(p.w * p.h).map(c => {
    const o = [], x = c % p.w, y = Math.floor(c / p.w);
    for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (a >= 0 && b >= 0 && a < p.w && b < p.h && (a !== x || b !== y)) o.push(b * p.w + a);
    return o;
  });
}
const maps = new WeakMap();
/** How many moles touch each spot; -1 marks a mole. */
function numbers(p) {
  if (maps.has(p)) return maps.get(p);
  const A = around(p), m = new Set(p.moles), n = A.map((a, c) => m.has(c) ? -1 : a.filter(d => m.has(d)).length);
  maps.set(p, n); return n;
}
/** Dig a spot, opening everything connected to it that touches no moles. */
function dig(p, d, c) {
  const N = numbers(p), A = around(p), q = [c]; d[c] = 1;
  for (const e of q) if (N[e] === 0) for (const f of A[e]) if (d[f] !== 1) { d[f] = 1; q.push(f); }
}

/* ---------- Logic: k[c] is 0 covered, 1 dug, 2 known mole, 3 known safe ---------- */
function clues(p, k) {
  const N = numbers(p), A = around(p), out = [];
  for (let c = 0; c < k.length; c++) if (k[c] === 1 && N[c]) {
    const u = A[c].filter(d => !k[d]); if (u.length) out.push({ c, u, n: N[c] - A[c].filter(d => k[d] === 2).length });
  }
  return out;
}
function* layouts(cells, list, total) { // every way moles could sit in `cells`
  const at = new Map(cells.map((c, i) => [c, i])), v = Array(cells.length).fill(0);
  const by = cells.map(() => []), L = list.map(q => { const o = { left: q.n, free: q.u.length }; q.u.forEach(c => by[at.get(c)].push(o)); return o; });
  if (total !== undefined) { const o = { left: total, free: cells.length }; by.forEach(b => b.push(o)); }
  function* go(i) {
    if (i === cells.length) { yield v; return; }
    for (const x of [0, 1]) {
      v[i] = x; let ok = true;
      for (const o of by[i]) { o.left -= x; o.free--; if (o.left < 0 || o.left > o.free) ok = false; }
      if (ok) yield* go(i + 1);
      for (const o of by[i]) { o.left += x; o.free++; }
    }
  }
  if (L.every(o => o.left >= 0 && o.left <= o.free)) yield* go(0);
}
function agreed(cells, list, total) {
  let and = null, or = null, n = 0;
  for (const v of layouts(cells, list, total)) {
    if (!and) { and = v.slice(); or = v.slice(); } else for (let i = 0; i < v.length; i++) { and[i] &= v[i]; or[i] |= v[i]; }
    if (++n > 30000 || (n > 1 && and.every((a, i) => !a && or[i]))) return null;
  }
  if (!and) return null;
  const safe = cells.filter((c, i) => !or[i]), moles = cells.filter((c, i) => and[i]);
  return safe.length || moles.length ? { safe, moles } : null;
}
function step(p, k, max) {
  const list = clues(p, k), none = [];
  for (const q of list) {
    if (q.n === 0) return { tier: 1, safe: q.u, moles: none, from: [q.c], why: 'full' };
    if (q.n === q.u.length) return { tier: 1, safe: none, moles: q.u, from: [q.c], why: 'all' };
  }
  const covered = range(k.length).filter(c => !k[c]), left = p.moles.length - k.filter(v => v === 2).length;
  if (covered.length && left === 0) return { tier: 1, safe: covered, moles: none, from: [], why: 'none' };
  if (max < 2) return null;
  for (const a of list) for (const b of list) if (a !== b) {
    // If b needs as many extra moles as it has spots a doesn't touch, those spots are all moles.
    const only = b.u.filter(c => !a.u.includes(c)); if (only.length === b.u.length || b.n - a.n !== only.length) continue;
    const safe = a.u.filter(c => !b.u.includes(c));
    if (only.length || safe.length) return { tier: 2, safe, moles: only, from: [a.c, b.c], why: 'pair' };
  }
  if (max < 3) return null;
  const seen = new Set();
  for (const s of list) if (!seen.has(s)) { // each connected stretch of numbers on its own
    const part = [s], cells = new Set(s.u); seen.add(s);
    for (let grew = true; grew;) { grew = false; for (const q of list) if (!seen.has(q) && q.u.some(c => cells.has(c))) { seen.add(q); part.push(q); q.u.forEach(c => cells.add(c)); grew = true; } }
    if (cells.size > 24) continue;
    const g = agreed([...cells], part); if (g) return Object.assign(g, { tier: 3, from: part.map(q => q.c), why: 'fit' });
  }
  if (covered.length <= 16) { const g = agreed(covered, list, left); if (g) return Object.assign(g, { tier: 3, from: list.map(q => q.c), why: 'count' }); }
  return null;
}

/* Lessons on a 5 by 5 lawn with three moles: what each one teaches, where digging starts, the moles, flags that are already up, and what to say. */
const LESSONS = [
  ['A number with just enough spots', 0, [13, 14, 17], [], 'The 1 in the second row touches only one covered spot, so that\'s where its mole is. Tap that 1 to flag it. The 2s next to it have just enough spots too.'],
  ['A number that has all its moles', 23, [3, 9, 11], [11], 'One mole already has a flag. The 1 to the right of the flag touches it, so it has its one mole, and the other spots around it are safe. Tap that 1 to dig them all at once.'],
  ['Comparing two numbers', 1, [8, 18, 19], [], 'The top 1 touches two covered spots, and one of them has the mole. The 1 below it touches the same two, and one more. So that one more is safe. Set the switch to Digging and tap it.']
];
const LEARN = ZOG.lessons(LESSONS.map(q => q[0]));
async function make(r, level, breathe, num) {
  if (level === 'learn') { const i = (num - 1) % LESSONS.length, [, first, moles, signs] = LESSONS[i]; return { w: 5, h: 5, first, moles, tier: 1, lesson: i, signs }; }
  const L = LV[level === 'daily' ? ZOG.dayLevel(num) : level], { w, h } = L, N = w * h, first = pick(r, range(N).filter(c => c % w > 0 && c % w < w - 1 && c >= w && c < N - w));
  const p0 = { w, h }, A = around(p0), clear = new Set([first, ...A[first]]);
  let moles = shuffle(r, range(N).filter(c => !clear.has(c))).slice(0, L.moles);
  for (let fix = 0; fix < 60; fix++) {
    const p = { w, h, first, moles }, N0 = numbers(p), k = Array(N).fill(0); let tier = 1, deep = 0;
    dig(p, k, first);
    for (;;) {
      await breathe();
      const s = step(p, k, L.tier[1]); if (!s) break;
      tier = Math.max(tier, s.tier); if (s.tier === 3) deep++; s.moles.forEach(c => { k[c] = 2; }); s.safe.forEach(c => { if (k[c] !== 1) dig(p, k, c); });
    }
    const stuck = range(N).filter(c => !k[c]);
    if (!stuck.length || N0.every((n, c) => n < 0 || k[c] === 1)) return tier < L.tier[0] || deep < (L.deep || 0) ? null : { w, h, first, moles: moles.sort((a, b) => a - b), tier };
    // Stuck: move one mole from the trouble spot somewhere else and try again.
    const edge = stuck.filter(c => N0[c] < 0 && A[c].some(d => k[d] === 1)), from = edge.length ? pick(r, edge) : pick(r, stuck.filter(c => N0[c] < 0));
    const to = range(N).filter(c => N0[c] >= 0 && !clear.has(c) && c !== from);
    moles = moles.filter(c => c !== from).concat(pick(r, to));
  }
  return null;
}

const INK = ['', '#7a4a1f', '#b8391f', '#7b2a86', '#1d4f9c', '#0d6b62', '#8f1546', '#222', '#222'];
const mole = awake => `<ellipse cy=".25" rx=".43" ry=".15" fill="#5c3a20"/><path d="M-.3.24C-.33-.2-.18-.36 0-.36S.33-.2.3.24z" fill="#4a3b45"/><ellipse cy=".07" rx=".17" ry=".12" fill="#7d6572"/><ellipse cy=".02" rx=".07" ry=".05" fill="#ff9db0"/>${awake ? '<circle cx="-.12" cy="-.13" r=".075" fill="#fff"/><circle cx=".12" cy="-.13" r=".075" fill="#fff"/><circle cx="-.12" cy="-.13" r=".035"/><circle cx=".12" cy="-.13" r=".035"/><ellipse cy=".13" rx=".05" ry=".04" fill="#2a1a20"/>' : '<path d="M-.18-.12q.06.06.12 0M.06-.12q.06.06.12 0" fill="none" stroke="#fff" stroke-width=".04" stroke-linecap="round"/>'}<path d="M-.33.2l.1-.08.06.1zM.33.2l-.1-.08-.06.1z" fill="#ffb7a8"/>`;
const flag = '<path d="M-.2-.38h.075v.74h-.075z" fill="#6b431f"/><path d="M-.3.38q.14-.1.28 0z" fill="#6b431f"/><path d="M-.125-.37q.11-.07.22 0t.22 0v.34q-.11.07-.22 0t-.22 0z" fill="#d8392b" stroke="#7d1a12" stroke-width=".035" stroke-linejoin="round"/><path d="M-.05-.27h.12l-.12.15h.12M.14-.24h.1l-.1.12h.1" fill="none" stroke="#fff" stroke-width=".04" stroke-linejoin="round" stroke-linecap="round"/>', spade = '<path d="M-.05-.42h.1v.4h-.1z" fill="#8a5a2c"/><path d="M-.15-.45h.3v.09h-.3z" fill="#6b431f"/><path d="M-.19-.04h.38v.24q-.02.17-.19.26-.17-.09-.19-.26z" fill="#c3cbd2" stroke="#5c6670" stroke-width=".035" stroke-linejoin="round"/>';

ZOG.add({
  id: 'molehush', name: 'Molehush', kind: 'Careful digging', noBack: true, room: true, unit: 'lawn',
  keys: 'Arrow keys pick a spot. Enter or Space digs or flags it, whichever the switch says, and X always puts up a flag. With a mouse, the right button does that too.',
  goal: 'Dig up the whole lawn without waking a mole. Each number tells how many sleeping moles touch that spot. You never have to guess.',
  theme: { bg: '#9ad873', rise: '#bdea9f', line: '#6db548', text: '#17330f', dim: '#2f5722', hot: '#6b3d1c', ink: '#fff8ea' },
  art: `<rect width="120" height="90" fill="#57a33f"/><path d="M0 0h30v30H0zM60 0h30v30H60zM30 30h30v30H30zM90 30h30v30H90zM0 60h30v30H0z" fill="#65b54a"/><path d="M60 30h30v30h30v30H30V60h30z" fill="#ecd3a8"/><path d="M60 60h30v30H60z" fill="#e3c594"/><g font-family="Roboto,system-ui,sans-serif" font-size="21" font-weight="800" text-anchor="middle"><text x="75" y="53" fill="${INK[3]}">3</text><text x="45" y="83" fill="${INK[2]}">2</text><text x="105" y="83" fill="${INK[1]}">1</text></g><g transform="translate(46 44) scale(33)">${mole(false)}</g><g transform="translate(105 45) scale(28)">${flag}</g><g transform="translate(75 16) scale(28)">${flag}</g><g fill="none" stroke="#fff" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"><path d="M20 24h8l-8 9h8M9 10h6l-6 7h6"/></g>`.replace('2.500', '2.5'),
  rules: ["Dig up every spot that has no mole. Wake one, and the lawn is lost.", "A number is how many moles are asleep in the eight spots around it. A dug spot with no number has none.", "<b>The long switch</b> says what a tap does. On <b>Flagging</b> it puts up a flag, or takes one down, and little flags show in the grass. Tap the switch for <b>Digging</b>: it turns red, and so does the edge of the lawn, because now a mole can wake up.", "A spot with a flag can't be dug by accident. Holding a covered spot for a moment always puts up a flag, too.", "<b>Tap a number</b> that has just enough covered spots left, and they all get their flags at once.", "<b>Tap a number</b> that has all its flags to dig the rest around it. If a flag is wrong, that wakes a mole!", "<b>Shade the spots a number touches</b> shows them when you tap a number, or point at it.", "You never have to guess. Think it through before you dig, because you can't take it back."],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.w} × ${v.h}, ${v.moles} moles` }]).concat([['daily', ZOG.daily('Daily lawn')], ['learn', LEARN.level]])),
  options: [{ key: 'near', label: 'Shade the spots a number touches', def: false, school: true }], log: LEARN.log, page: LEARN.page,
  make,
  start(p) { const d = Array(p.w * p.h).fill(0); dig(p, d, p.first); for (const c of p.signs || []) d[c] = 2; return { d, hit: -1 }; }, // 0 covered, 1 dug, 2 flagged. hit = the mole that woke up
  lost: (p, s) => s.hit >= 0 && 'You woke a mole! It looks quite cross.',
  after: (R, { lv, p, good, again }) => good || p.lesson !== undefined ? null : again ? { text: 'New lawn', go() {}, lv } : { text: 'Same lawn again', go() {}, lv, n: p.num },
  won: (p, s) => s.hit < 0 && numbers(p).every((n, c) => n < 0 || s.d[c] === 1),
  status(p, s, G) {
    const n = p.moles.length - s.d.filter(v => v === 2).length; if (p.lesson !== undefined && n >= 0) return LESSONS[p.lesson][4];
    return n < 0 ? 'More flags than moles. One of them is wrong.' : `${n} ${n === 1 ? 'mole' : 'moles'} left to flag. ${G && G.flags ? 'Tap to put up a flag.' : 'Tap to dig, hold to put up a flag.'}`;
  },
  hint(p, s) {
    const N = numbers(p), w = s.d.findIndex((v, c) => v === 2 && N[c] >= 0);
    if (w >= 0) return { text: "There's no mole under this flag.", aim: [w], look: [], label: 'Take it down', act: s => { s.d[w] = 0; } };
    const k = step(p, s.d.slice(), 3) || { safe: [N.findIndex((v, c) => v >= 0 && s.d[c] !== 1)], moles: [], from: [], why: 'gift' }, n = k.from.length ? N[k.from[0]] : 0, dg = k.safe.length > 0;
    const text = { full: `This ${n} already has ${n === 1 ? 'its mole' : 'all its moles'} flagged, so the other spots around it are safe.`, all: k.moles.length === 1 ? `Only one covered spot is left around this ${n}, and it still needs ${n === 1 ? 'its mole' : 'one more mole'}. So that's where it is.` : `This ${n} has only just enough covered spots left, so they're all moles.`,
      none: 'Every mole has a flag, so the rest of the lawn is safe.', pair: `Compare the two outlined numbers. The spots they share settle the ones they don't.`,
      fit: 'Try every way the moles could sit around these numbers: the marked spots come out the same each time.', count: 'Count the moles that are left. Only some layouts use exactly that many.', gift: 'This spot is safe.' }[k.why];
    const nudge = !k.from.length || k.from.length > 4 ? undefined : { aim: [], look: k.from, text: k.from.length === 1 ? `Look at this ${n}, and count the covered spots and flags around it.` : k.from.length === 2 ? 'Compare these two numbers. They share some of their spots.' : 'Look at these numbers together. The moles can\'t sit just anywhere around them.' };
    return { nudge, text, aim: dg ? k.safe : k.moles, look: k.from.length < 5 ? k.from : [], label: dg ? 'Dig' : k.moles.length > 1 ? 'Put up flags' : 'Put up a flag',
      act: s => { if (dg) k.safe.forEach(c => { if (s.d[c] !== 1) dig(p, s.d, c); }); else k.moles.forEach(c => { s.d[c] = 2; }); } };
  },
  view(G) {
    const { p, el, pad } = G, big = (a, b) => Math.min(1 / a, G.tall / b), turn = G.tall > 0 && big(p.h, p.w) > 1.05 * big(p.w, p.h), w = turn ? p.h : p.w, h = turn ? p.w : p.h, N = numbers(p), A = around(p); // the lawn lies on its side when that makes the spots bigger
    const X = c => turn ? Math.floor(c / p.w) : c % p.w, Y = c => turn ? p.w - 1 - c % p.w : Math.floor(c / p.w), at = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= w || y >= h ? -1 : turn ? x * p.w + p.w - 1 - y : y * p.w + x; };
    let flags = G.flags = G.flags ?? matchMedia('(pointer: coarse)').matches, old = null, spot = -1; // spot = the number whose neighbors are shaded. With a finger, a tap starts out as the safe one of the two. A mouse has another button for flags, so there it starts out digging
    const point = c => { const to = c >= 0 && G.s.d[c] === 1 && N[c] > 0 && !G.won && G.opt('near') ? c : -1; if (to !== spot) { spot = to; return true; } return false; };
    el.innerHTML = `<svg viewBox="-.06 -.06 ${w + .12} ${h + .12}"><rect x="-.06" y="-.06" width="${w + .12}" height="${h + .12}" rx=".14" fill="#3c7a2a"/><g></g></svg>`; const seat = el.firstChild; seat.onpointermove = e => { if (e.pointerType !== 'mouse') return; const b = seat.getBoundingClientRect(); if (point(at((e.clientX - b.left) / b.width * (w + .12) - .06, (e.clientY - b.top) / b.height * (h + .12) - .06))) G.draw(); }; seat.onpointerleave = e => { if (e.pointerType === 'mouse' && point(-1)) G.draw(); };
    const g = el.querySelector('g');
    if (G.s.hit >= 0) { G.s.d[G.s.hit] = 2; G.s.hit = -1; } // from when you could still tuck a mole back in
    pad.innerHTML = `<button class="lawnswitch" role="switch" aria-label="A tap digs"><i>${[flag, spade].map(q => `<svg viewBox="-.5 -.5 1 1" aria-hidden="true">${q}</svg>`).join('')}</i>${[['Flagging', 'Tap here to dig'], ['Digging', 'Tap here for flags']].map(([t, q]) => `<span><b>${t}</b><small>${q}</small></span>`).join('')}</button>`; // one long switch: a tap anywhere on it swaps the two. Its color, its picture, its words and the side the knob is on all change
    const swap = pad.firstChild; swap.onclick = () => { flags = G.flags = !flags; ZOG.noise('tap', .6); G.draw(); };
    const open = (s, c) => { if (N[c] < 0) s.hit = c; else dig(p, s.d, c); };
    const act = (c, up) => {
      if (c < 0 || G.won) return; const news = point(c), v = G.s.d[c];
      if (v === 1) { // tap a number with just enough covered spots to flag them all, and one with all its flags to dig the rest
        const U = A[c].filter(d => !G.s.d[d]), n = N[c] - A[c].filter(d => G.s.d[d] === 2).length; if (N[c] && U.length && !n) G.commit(s => { for (const d of U) if (!s.d[d] && s.hit < 0) open(s, d); }); else if (N[c] && U.length && n === U.length) { ZOG.noise('place', .7); G.commit(s => { for (const d of U) s.d[d] = 2; }); } else if (news) G.draw();
      } else if (up) { ZOG.noise(v ? 'tap' : 'place', .7); G.commit(s => { s.d[c] = v ? 0 : 2; }); } else if (!v) G.commit(s => open(s, c));
    };
    return {
      w, h, at: c => [X(c) + .5, Y(c) + .5], cursor: () => ({ cols: w, rows: h }),
      draw() {
        const s = G.s, H = G.hint; let o = '';
        s.d.forEach((v, c) => {
          const x = X(c), y = Y(c), T = `transform="translate(${x + .5} ${y + .5})"`, alt = (x + y) & 1;
          o += `<rect x="${x}" y="${y}" width="1.01" height="1.01" fill="${v === 1 ? (alt ? '#e6ca9b' : '#efd8b0') : alt ? '#58a540' : '#66b64b'}"/>`;
          if (v === 1) { if (N[c]) o += `<text ${T} dy=".23" font-size=".64" font-weight="800" text-anchor="middle" fill="${INK[N[c]]}">${N[c]}</text>`; }
          else if (c === s.hit) o += `<rect x="${x}" y="${y}" width="1.01" height="1.01" fill="#ffb09a"/><g ${T}><g class="pop">${mole(true)}</g></g>`;
          else if (G.won && N[c] < 0 && (s.hit < 0 || v !== 2)) o += `<g ${T}>${mole(false)}</g>`;
          else if (v === 2) o += `<g ${T}><g class="${old && old[c] !== 2 ? 'pop' : ''}"><g transform="scale(1.16)">${flag}</g></g>${s.hit >= 0 && N[c] >= 0 ? '<path d="M-.34-.34L.34.34M.34-.34L-.34.34" stroke="#17330f" stroke-width=".1" stroke-linecap="round"/>' : ''}</g>`;
          else if (flags && !G.won && s.hit < 0) o += `<path d="M${x + .4} ${y + .68}v-.36l.24.11-.24.11" fill="none" stroke="#2f7020" stroke-width=".05" stroke-linejoin="round" stroke-linecap="round"/>`; // the grass turns into little pale flags while a tap puts one up
          else o += `<path d="M${x + .3} ${y + .66}l.05-.16.05.16M${x + .6} ${y + .4}l.05-.16.05.16" fill="none" stroke="#3f8a2b" stroke-width=".04" stroke-linejoin="round" stroke-linecap="round"/>`;
        });
        if (spot >= 0 && s.d[spot] === 1 && !G.won) o += A[spot].map(c => `<rect x="${X(c)}" y="${Y(c)}" width="1.01" height="1.01" fill="${s.d[c] === 1 ? '#fff' : '#ffef9a'}" opacity="${s.d[c] === 1 ? .3 : .42}"/>`).join('') + `<rect x="${X(spot) + .05}" y="${Y(spot) + .05}" width=".9" height=".9" rx=".12" fill="none" stroke="#fff8ea" stroke-width=".07"/>`;
        const ring = (c, col) => `<rect x="${X(c) + .06}" y="${Y(c) + .06}" width=".88" height=".88" rx=".1" fill="none" stroke="${col}" stroke-width=".11"/>`;
        if (H) o += H.look.map(c => ring(c, H.aim.length ? '#6b3d1c' : '#fff')).join('') + H.aim.map(c => ring(c, '#fff')).join('');
        old = s.d.slice(); g.innerHTML = o;
        const dug = !flags && !G.won; swap.classList.toggle('on', !flags); swap.setAttribute('aria-checked', !flags); swap.disabled = G.won; seat.firstChild.setAttribute('fill', dug ? '#d8392b' : '#3c7a2a'); seat.classList.toggle('digging', dug); // a red edge around the lawn while a tap digs, since that's when it's dangerous
      },
      aimed(i, j) { if (point(at(i + .5, j + .5))) G.draw(); },
      tap(x, y) { act(at(x, y), flags); }, wait: 240,
      hold(x, y) { const c = at(x, y); if (c >= 0 && G.s.d[c] !== 1) act(c, true); } // always a flag, so a slow finger never digs
    };
  }
});
ZOG.get('molehush').parts = { LV, make, numbers, dig, step };
}
