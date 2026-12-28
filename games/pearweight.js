/* Pearweight: fruit on scales. Work out what every fruit weighs, so that all the scales balance. */
{
const { int, pick, shuffle, range } = ZOG;
/* steps = the fruits, in groups you work out together: [1, 1] is one after the other. max = the heaviest fruit. scales and broken: that many scales, and one of them is wrong */
const LV = {
  easy: { steps: [1, 1], max: 9, most: 3 }, medium: { steps: [1, 1, 1], max: 12, most: 3 }, hard: { steps: [2, 1, 1], max: 15, most: 4 }, expert: { steps: [2, 1, 2], max: 20, most: 4 }, master: { steps: [3, 1, 2], max: 30, most: 4 },
  bmedium: { steps: [1, 1], max: 9, most: 3, scales: 4 }, bhard: { steps: [1, 1, 1], max: 12, most: 3, scales: 5 }, bexpert: { steps: [1, 1, 1, 1], max: 12, most: 4, scales: 6 }
};
const NAMES = ['pear', 'apple', 'plum', 'orange', 'banana', 'strawberry'], MANY = ['pears', 'apples', 'plums', 'oranges', 'bananas', 'strawberries'], a_ = f => (f === 1 || f === 3 ? 'an ' : 'a ') + NAMES[f], NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
/* A scale is [left, right, weight left, weight right]: left and right say how many there are of each fruit, and a weight is 0 when there isn't one. */
const load = (q, side, v) => q[side].reduce((a, n, f) => a + n * (v[f] || 0), q[side + 2]), tips = (q, v) => load(q, 0, v) - load(q, 1, v), on = q => q[0].map((n, f) => n || q[1][f] ? f : -1).filter(f => f >= 0), net = q => q[0].map((n, f) => n - q[1][f]), count = (q, side) => q[side].reduce((a, n) => a + n, q[side + 2] ? 1 : 0);
/** A scale with these fruits on it, in balance. must = fruits that have to matter. */
function hang(r, w, must, may, L) {
  for (let i = 0; i < 40; i++) {
    const q = [w.map(() => 0), w.map(() => 0), 0, 0]; must.forEach(f => { q[int(r, 2)][f] += 1 + (r() < .45 ? 1 : 0) + (r() < .15 ? 1 : 0); }); may.forEach(f => { if (r() < .55) q[int(r, 2)][f] += 1 + (r() < .25 ? 1 : 0); }); if (L.steps.length > 2 && r() < .3) { const f = pick(r, must); q[0][f]++; q[1][f]++; }
    const d = tips(q, w); if (d > 0) q[3] = d; else q[2] = -d; if ([0, 1].every(j => count(q, j) > 0 && count(q, j) <= L.most) && must.every(f => q[0][f] !== q[1][f]) && Math.abs(d) <= 40 && !(must.length + may.length < 2 && Math.abs(net(q)[must[0]]) === 1 && r() < .8)) return q;
  } return null;
}
/** How many of these rows really say something new. */
function rank(M) { M = M.map(q => q.slice()); let k = 0; for (let x = 0; x < M[0].length; x++) { const i = M.findIndex((q, j) => j >= k && Math.abs(q[x]) > 1e-9); if (i < 0) continue; [M[k], M[i]] = [M[i], M[k]]; M.forEach((q, j) => { if (j !== k && q[x]) { const t = q[x] / M[k][x]; M[j] = q.map((v, c) => v - t * M[k][c]); } }); k++; } return k; }
function make(r, level) {
  const L = LV[level], n = L.steps.reduce((a, b) => a + b), looks = shuffle(r, range(6)).slice(0, n), w = shuffle(r, range(L.max - 1).map(i => i + (r() < .1 ? 1 : 2))).slice(0, n), S = [];
  if (L.scales) {
    for (let i = 0; i < L.scales; i++) { const F = shuffle(r, range(n)), q = hang(r, w, F.slice(0, i < n && r() < .5 ? 1 : 2), F.slice(2, 3), L); if (!q) return null; S.push(q); } if (n > 2 && range(n).some(f => S.filter(q => on(q).includes(f)).length < 2)) return null;
    const bad = int(r, S.length), q = S[bad], by = (r() < .5 ? -1 : 1) * (1 + int(r, 4)), side = q[3] || !q[2] ? 3 : 2; q[side] += by; if (q[side] < 1 || !count(q, 0) || !count(q, 1) || count(q, side - 2) > L.most) return null; if (new Set(S.map(String)).size < S.length) return null;
    let found = 0, steps = 0; const v = Array(n).fill(0), last = S.map(q => Math.max(...on(q))), go = (f, miss) => { if (found > 1) return; if (++steps > 40000) { found = 2; return; } if (f === n) { found++; return; } for (v[f] = 1; v[f] <= 99; v[f]++) { let m = miss; S.forEach((q, i) => { if (last[i] === f && tips(q, v)) m++; }); if (m < 2) go(f + 1, m); if (v[f] >= 40 && f < n - 1) break; } v[f] = 0; }; go(0, 0); if (found !== 1) return null; return { looks, w, scales: S, bad };
  }
  const order = shuffle(r, range(n)); let at = 0; for (const k of L.steps) {
    const now = order.slice(at, at + k), old = order.slice(0, at); at += k; if (k === 1) { const q = hang(r, w, now, shuffle(r, old).slice(0, 2), L); if (!q) return null; S.push(q); continue; }
    const T = []; for (let i = 0; i < k; i++) { const q = hang(r, w, k === 3 && r() < .7 ? shuffle(r, now).slice(0, 2) : now, r() < .3 ? shuffle(r, old).slice(0, 1) : [], L); if (!q) return null; T.push(q); } if (rank(T.map(q => now.map(f => net(q)[f]))) < k) return null; S.push(...T);
  } if (order.slice(0, n - L.steps[L.steps.length - 1]).some(f => S.filter(q => on(q).includes(f)).length < 2) && r() < .8) return null; return { looks, w, scales: shuffle(r, S) };
}
const start = p => ({ v: p.w.map(() => null), x: [] }), full = (s, q) => on(q).every(f => s.v[f] !== null), level = (p, s) => p.scales.filter(q => full(s, q) && !tips(q, s.v)).length, won = (p, s) => !s.v.includes(null) && !s.v.includes(0) && level(p, s) === p.scales.length - (p.bad === undefined ? 0 : 1);
/* ---------- Fruit ---------- each one in a box from -0.5 to 0.5 */
const K = 'stroke="#43230f" stroke-width=".05" stroke-linejoin="round" stroke-linecap="round"', LEAF = (x, y) => `<path d="M${x} ${y}q.05-.17.26-.15-.04.19-.26.15z" fill="#6fae3c" ${K}/>`;
const FRUIT = [
  `<path d="M0-.27C.15-.27.15-.1.2.02.27.16.35.2.35.3.33.45.15.47 0 .47S-.33.45-.35.3C-.35.2-.27.16-.2.02-.15-.1-.15-.27 0-.27z" fill="#c3d94a" ${K}/><path d="M0-.27q0-.12.06-.19" fill="none" ${K}/>${LEAF(.05, -.31)}<path d="M-.19.2q-.06.08-.02.15" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<path d="M0-.19C.1-.28.42-.27.42.06.42.32.2.47.1.45 0 .42 0 .42-.1.45-.2.47-.42.32-.42.06-.42-.27-.1-.28 0-.19z" fill="#e2483a" ${K}/><path d="M0-.19q-.02-.14.05-.24" fill="none" ${K}/>${LEAF(.04, -.27)}<path d="M-.28-.02q-.04.1 0 .18" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<path d="M0-.28C.27-.28.36-.06.33.12.3.33.12.47 0 .47S-.3.33-.33.12C-.36-.06-.27-.28 0-.28z" fill="#7d4bb3" ${K}/><path d="M0-.28q.07.3-.02.6" fill="none" stroke="#5a3088" stroke-width=".045" stroke-linecap="round"/><path d="M0-.28q-.02-.09.03-.17" fill="none" ${K}/><path d="M-.21-.02q-.03.1.01.19" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<circle cy=".08" r=".39" fill="#f79a2b" ${K}/><path d="M0-.24l-.1-.07M0-.24l.1-.07M0-.24v-.1" fill="none" stroke="#4f8a2c" stroke-width=".07" stroke-linecap="round"/><g fill="#d97a12"><circle cx=".13" cy=".12" r=".022"/><circle cx=".02" cy=".28" r=".022"/><circle cx=".22" cy=".26" r=".022"/><circle cx="-.1" cy=".12" r=".022"/></g><path d="M-.25-.02q-.05.1-.01.19" fill="none" stroke="#fff" stroke-width=".06" stroke-linecap="round" opacity=".7"/>`,
  `<path d="M.27-.4Q.31-.3.29-.18.27.06.1.2-.08.32-.38.29-.47.32-.44.4-.1.52.16.4.44.22.42-.14.41-.28.36-.42z" fill="#ffd84a" ${K}/><path d="M.27-.4l.09-.02.01-.07-.11.02z" fill="#7a5424" ${K}/><path d="M.34-.1Q.3.17.08.31" fill="none" stroke="#d9a81e" stroke-width=".045" stroke-linecap="round"/>`,
  `<path d="M0-.21C.2-.29.4-.18.37.02.33.25.12.47 0 .47S-.33.25-.37.02C-.4-.18-.2-.29 0-.21z" fill="#f0406a" ${K}/><path d="M0-.21L-.24-.31-.13-.2-.21-.06 0-.14.21-.06.13-.2.24-.31z" fill="#6fae3c" ${K}/><path d="M0-.24v-.17" ${K}/><g fill="#ffe6a8"><ellipse cx="-.17" cy=".08" rx=".025" ry=".04"/><ellipse cx=".17" cy=".08" rx=".025" ry=".04"/><ellipse cy=".05" rx=".025" ry=".04"/><ellipse cx="-.08" cy=".24" rx=".025" ry=".04"/><ellipse cx=".09" cy=".24" rx=".025" ry=".04"/></g>`
];
const T = 'font-family="Roboto,system-ui,sans-serif" font-weight="800" text-anchor="middle"', IRON = v => `<path d="M-.13-.25a.13.13 0 1 1 .26 0" fill="none" stroke="#2c2622" stroke-width=".09"/><path d="M-.27-.24H.27L.44.47H-.44z" fill="#5b5650" stroke="#2c2622" stroke-width=".05" stroke-linejoin="round"/><text y=".33" font-size="${v > 9 ? .47 : .54}" fill="#fff" ${T}>${v}</text>`;
const things = (p, q, side) => [...p.looks.flatMap((k, f) => Array(q[side][f]).fill(FRUIT[k])), ...(q[side + 2] ? [IRON(q[side + 2])] : [])], stack = L => { const z = 1.5, low = L.length > 3 ? Math.ceil(L.length / 2) : L.length; return L.map((t, i) => { const up = i >= low, k = up ? L.length - low : low, x = ((up ? i - low : i) - (k - 1) / 2) * z * .98; return `<g transform="translate(${x.toFixed(2)} ${(-.76 - (up ? z * .92 : 0)).toFixed(2)}) scale(${z})">${t}</g>`; }).join(''); };
const PAN = '<path d="M-2.300 0H2.300Q2 .55 1.200.55H-1.200Q-2 .55-2.300 0z" fill="#e9b04a" stroke="#43230f" stroke-width=".09" stroke-linejoin="round"/>', BASE = '<path d="M-1.100 1.250Q-1.100.9-.7.9H-.24L-.14-.5H.14L.24.9H.7Q1.100.9 1.100 1.250z" fill="#c98a2e" stroke="#43230f" stroke-width=".09" stroke-linejoin="round"/>';
const words = (p, q, side) => { const L = p.looks.flatMap((k, f) => q[side][f] ? [q[side][f] > 1 ? `${q[side][f]} ${MANY[k]}` : a_(k)] : []); if (q[side + 2]) L.push(String(q[side + 2])); return L.join(' + '); };

ZOG.add({
  id: 'pearweight', name: 'Pearweight', kind: 'Balance scales', unit: 'puzzle', room: true,
  goal: 'All of these scales balance. Work out what each kind of fruit weighs.',
  theme: { bg: '#fbefd9', rise: '#f3dcb2', line: '#cda768', text: '#43230f', dim: '#75522f', hot: '#5b8f2a', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#ffd9a0"/><path d="M0 0h15v24q-7.500 7-15 0zM30 0h15v24q-7.500 7-15 0zM60 0h15v24q-7.500 7-15 0zM90 0h15v24q-7.500 7-15 0z" fill="#d95a43"/><path d="M15 0h15v24q-7.500 7-15 0zM45 0h15v24q-7.500 7-15 0zM75 0h15v24q-7.500 7-15 0zM105 0h15v24q-7.500 7-15 0z" fill="#fff6e4"/><path d="M0 74h120v16H0z" fill="#b9793a"/><g transform="translate(60 63) scale(9)"><path d="M-3.200-.2L3.200-.6" stroke="#43230f" stroke-width=".3" stroke-linecap="round"/>${BASE}<g transform="translate(-3.200-.4)">${PAN}${stack([FRUIT[0], FRUIT[0]])}</g><g transform="translate(3.200-.8)">${PAN}${stack([FRUIT[1], IRON(7)])}</g></g>`.replace(/(\.\d)00/g, '$1'),
  options: [{ key: 'tip', label: 'Tip the scales by your numbers', def: true }],
  keys: 'Type a number for the fruit that\'s picked. Left and right go to another fruit.',
  rules: ["Every scale is in balance: both sides weigh the same. The gray weights say what they weigh.", "Tap a fruit below and type what one of them weighs. All fruit of the same kind weighs the same.", "Once every fruit on a scale has a number, the scale tips the way your numbers say. A green scale balances.", "Start with a scale that has only one kind of fruit on it. If 2 pears weigh 14, one weighs 7.", "The same thing on both sides? Take it off both, and the scale still balances.", "Stuck with two kinds? Look for a second scale with those same two, and compare them.", "In 'One scale is broken', all scales but one are right. Tap a scale to cross it out."],
  levels: {
    easy: { name: 'Easy', info: 'Two fruits' }, medium: { name: 'Medium', info: 'Three fruits' }, hard: { name: 'Hard', info: 'Four fruits, and scales you have to compare' }, expert: { name: 'Expert', info: 'Five fruits' }, master: { name: 'Master', info: 'Six fruits, up to 30' },
    bmedium: { head: 'One scale is broken', name: 'Medium', info: 'Two fruits, four scales' }, bhard: { name: 'Hard', info: 'Three fruits, five scales' }, bexpert: { name: 'Expert', info: 'Four fruits, six scales' }
  }, tags: ['Broken'],
  make, start, won, parts: { tips, on, net, rank, LV },
  extra: p => `${p.looks.map((k, f) => `${NAMES[k][0].toUpperCase() + NAMES[k].slice(1)} ${p.w[f]}`).join(', ')}.`,
  status(p, s) { const n = p.scales.length - (p.bad === undefined ? 0 : 1); return s.v.every(v => v === null) ? p.bad === undefined ? 'Tap a fruit and type what it weighs.' : 'One of these scales is broken. The others balance.' : `${level(p, s)} of ${n} scales in balance${p.bad === undefined ? '' : ', and one is broken'}.`; },
  hint(p, s) {
    const w = s.v.findIndex((v, f) => v !== null && v !== p.w[f]), name = f => NAMES[p.looks[f]]; if (w >= 0) return { text: `${a_(p.looks[w])[0].toUpperCase() + a_(p.looks[w]).slice(1)} doesn't weigh ${s.v[w]}.`, f: w, label: 'Take it out', act: s => { s.v[w] = null; } };
    if (p.bad !== undefined && !s.x.includes(p.bad)) return { text: `The ${NTH[p.bad]} scale can't be right together with all the others. That's the broken one.`, k: [p.bad], label: 'Cross it out', act: s => { s.x = [p.bad]; } };
    const S = p.scales.map((q, i) => i).filter(i => i !== p.bad), new_ = i => { const N = net(p.scales[i]); return N.map((c, f) => c && s.v[f] === null ? f : -1).filter(f => f >= 0); }, put = f => ({ f, label: 'Fill it in', act: s => { s.v[f] = p.w[f]; } }), says = i => `${words(p, p.scales[i], 0)} = ${words(p, p.scales[i], 1)}`;
    const one = S.filter(i => new_(i).length === 1).sort((a, b) => on(p.scales[a]).length - on(p.scales[b]).length)[0]; if (one !== undefined) { const f = new_(one)[0]; return { ...put(f), k: [one], text: `Only the ${name(f)} is still unknown here: ${says(one)}. It weighs ${p.w[f]}.` }; }
    for (const i of S) for (const j of S) if (i < j && new_(i).length === 2 && String(new_(i)) === String(new_(j)) && rank([i, j].map(k => new_(i).map(f => net(p.scales[k])[f]))) === 2) { const f = new_(i)[0]; return { ...put(f), k: [i, j], text: `Compare these two. Only ${a_(p.looks[f])} of ${p.w[f]} works for both: ${says(i)}, and ${says(j)}.` }; }
    const f = s.v.indexOf(null), near = S.filter(i => new_(i).includes(f)); return { ...put(f), k: near.length ? near : S, text: `These scales only all balance when the ${name(f)} weighs ${p.w[f]}.` };
  },
  view(G) {
    const { p, el, pad } = G, n = p.scales.length, CW = 10.4, CH = 6;
    pad.innerHTML = `<div class="fruits${p.w.length > 5 ? ' six' : ''}">${p.looks.map((k, f) => `<button class="key" data-f="${f}" aria-label="${NAMES[k]}"><svg viewBox="-.55 -.55 1.100 1.100">${FRUIT[k]}</svg><b></b></button>`).join('')}</div>${['123456', '7890⌫'].map(r => `<div class="keys">${[...r].map(c => `<button class="key" data-k="${c}" ${c === '⌫' ? 'aria-label="Delete"' : ''}>${c}</button>`).join('')}</div>`).join('')}`;
    const box = el.parentNode, tall = box && box.clientWidth ? box.clientHeight / box.clientWidth : 1.1; // how much room is left above the keys
    let sel = 0, fresh = true; const cols = [1, 2, 3].map(c => [c, Math.min(1 / (c * CW), tall / (Math.ceil(n / c) * CH))]).sort((a, b) => b[1] - a[1])[0][0], rows = Math.ceil(n / cols), W = cols * CW, H = rows * CH, at = i => { const y = Math.floor(i / cols), k = Math.min(cols, n - y * cols); return [W / 2 + (i % cols - (k - 1) / 2) * CW, (y + 1) * CH - 1.5]; };
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${p.scales.map((q, i) => { const [x, y] = at(i); return `<g class="scale" transform="translate(${x} ${y})"><rect class="wood" x="-5.050" y="-4.350" width="10.100" height="5.700" rx=".5" fill="#f3dcb2"/><g class="beam"><path d="M-2.550-.3H2.550" stroke="#43230f" stroke-width=".32" stroke-linecap="round"/></g>${BASE}<circle class="lamp" cy="-.3" r=".33" stroke="#43230f" stroke-width=".09"/><g class="left">${PAN}${stack(things(p, q, 0))}</g><g class="right">${PAN}${stack(things(p, q, 1))}</g><path class="cross" d="M-3.600-3.300L3.600.5M3.600-3.300L-3.600.5" stroke="#d2432f" stroke-width=".35" stroke-linecap="round"/></g>`; }).join('')}</svg>`; const S = [...el.querySelectorAll('.scale')];
    const go = f => { sel = f; fresh = true; G.hint = null; G.draw(); }, type = k => { if (G.won) return; const v = G.s.v[sel]; let w = k === '⌫' ? v === null || fresh || v < 10 ? null : Math.floor(v / 10) : fresh || v === null || v > 9 ? +k : v * 10 + +k; if (w === 0) w = null; fresh = false; if (w !== v) G.commit(s => { s.v[sel] = w; }); };
    pad.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) { if (!G.won) go(+b.dataset.f); } else type(b.dataset.k); };
    return {
      w: W, h: H,
      draw() {
        const s = G.s, h = G.hint; p.scales.forEach((q, i) => {
          const f = full(s, q), d = f ? tips(q, s.v) : 0, show = G.opt('tip') || G.won, t = show ? Math.sign(d) * Math.min(1, .35 + Math.abs(d) / 12) : 0, g = S[i], out = s.x.includes(i) || G.won && i === p.bad, move = (c, x, y) => { g.querySelector(c).style.transform = `translate(${x}px,${y.toFixed(2)}px)`; };
          move('.left', -2.55, -.45 + t * .75); move('.right', 2.55, -.45 - t * .75); g.querySelector('.beam').style.transform = `rotate(${(-t * 16).toFixed(1)}deg)`; g.querySelector('.lamp').setAttribute('fill', !f || !show || out ? '#fff6e4' : d ? '#e8694f' : '#7cc043'); const b = g.querySelector('.wood'), l = h && h.k && h.k.includes(i); b.setAttribute('fill', l ? '#fff3c4' : show && f && !d && !out ? '#dcebb5' : '#f3dcb2'); b.setAttribute('stroke', l ? '#5b8f2a' : 'none'); b.setAttribute('stroke-width', .14); g.querySelector('.cross').style.display = out ? '' : 'none';
        });
        pad.querySelectorAll('.fruits .key').forEach((b, f) => { const v = s.v[f]; b.lastChild.textContent = v === null ? '?' : v; b.classList.toggle('on', !G.won && (h && h.f !== undefined ? h.f === f : sel === f)); b.classList.toggle('none', v === null); }); pad.querySelectorAll('.keys .key').forEach(b => { b.disabled = G.won; });
      },
      tap(x, y) { if (p.bad === undefined || G.won) return; const i = p.scales.findIndex((q, i) => { const [u, v] = at(i); return Math.abs(x - u) < CW / 2 && y > v - 4.5 && y < v + 1.5; }); if (i >= 0) G.commit(s => { s.x = s.x.includes(i) ? [] : [i]; }); },
      key(k) { if (/^\d$/.test(k)) type(k); else if (k === 'Backspace' || k === 'Delete') type('⌫'); else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'Enter') go((sel + 1) % p.w.length); else if (k === 'ArrowLeft' || k === 'ArrowUp') go((sel + p.w.length - 1) % p.w.length); else return false; return true; }
    };
  }
});
}
