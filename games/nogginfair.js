/* Noggin Fair: twelve short booths, each based on a well-known thinking test. Every try gives a score to compare with your own past ones. */
{
const { rng, int, shuffle, range, many } = ZOG, W = 10, INK = '#2b2140', PINK = '#d6336c', GREEN = '#1f9d57', RED = '#d92f2f';
const mid = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return !n ? 0 : n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }, mean = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
const text = (x, y, size, t, fill = INK, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" fill="${fill}" ${more}>${t}</text>`;
const AWNING = range(10).map(i => `<path d="M${i} 0H${i + 1}V.8a.5.5 0 0 1-1 0z" fill="${i % 2 ? '#fff' : PINK}"/>`).join('');
const verdict = (s, y) => s.flash ? text(5, y, .9, s.flash > 0 ? 'Yes!' : 'No', s.flash > 0 ? GREEN : RED) : '';

/* ---------- Pieces some booths draw ---------- */
const PAINT = ['#e23b3b', '#ffc72e', '#2f7df0', '#2a2233'], WORDS = ['red', 'yellow', 'blue', 'black'];
const DUCK = hat => `<ellipse cy=".35" rx="1.15" ry=".75" fill="#ffc72e"/><path d="M1 .1Q1.5-.3 1.45.35 1.3.8.8.75z" fill="#ffc72e"/><circle cx="-.6" cy="-.5" r=".62" fill="#ffc72e"/><path d="M-1.15-.55L-1.7-.36-1.12-.22z" fill="#f0761f"/><circle cx="-.78" cy="-.62" r=".1" fill="${INK}"/><path d="M-.1.25Q.5.8.95.15.4.1-.1.25z" fill="#eda80f"/>${hat ? `<path d="M-1.25-.98H.05V-1.12H-1.25zM-1-1.05V-1.85H-.2V-1.05z" fill="${INK}"/><path d="M-1-1.12H-.2V-1.32H-1z" fill="${RED}"/>` : ''}`;
const TILES = [[[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]], [[1, 0], [1, 1], [1, 2], [0, 2], [0, 3]], [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]], [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]]]; // none of these can be turned to match its mirror image
/** One shape in a mirror at x, turned and maybe flipped. Shapes are centered in the glass, and all of them are small enough to fit in it whichever way they're turned. */
const piece = (k, turn, flip, x, fill) => { const t = TILES[k], mid = i => (Math.min(...t.map(c => c[i])) + Math.max(...t.map(c => c[i])) + 1) / 2, cx = mid(0), cy = mid(1), z = .84; return `<g transform="translate(${x} 5.3) rotate(${turn}) scale(${flip ? -1 : 1} 1)">${t.map(([a, b]) => `<rect x="${((a - cx) * z).toFixed(2)}" y="${((b - cy) * z).toFixed(2)}" width="${z}" height="${z}" fill="${fill}" stroke="#fff" stroke-width=".08"/>`).join('')}</g>`; };
/** Twelve balloons with room between them. */
function scatter(r) { for (;;) { const a = []; for (let n = 0; n < 500 && a.length < 12; n++) { const x = 1 + r() * 8, y = 2.3 + r() * 7.8; if (a.every(b => (b[0] - x) * (b[0] - x) + (b[1] - y) * (b[1] - y) > 2.9)) a.push([+x.toFixed(2), +y.toFixed(2)]); } if (a.length === 12) return a; } }
const LABELS = [range(12).map(i => String(i + 1)), range(12).map(i => i % 2 ? 'ABCDEF'[(i - 1) / 2] : String(i / 2 + 1))], BALLOONS = ['#e23b3b', '#f08a24', '#2f7df0', '#7a55d6', '#159a86'];
const numbers = (p, n, len) => { const r = rng(p.seed + n * 7919), a = []; while (a.length < len) { const d = int(r, 10); if (d !== a[a.length - 1]) a.push(d); } return a; };
const side = n => n < 5 ? 3 : n < 8 ? 4 : n < 12 ? 5 : 6, lamps = (p, k, n) => shuffle(rng(p.seed + k * 7919), range(side(n) * side(n))).slice(0, n);

const SIGNS = ['the little red boat drifted past the lighthouse at noon', 'fresh lemon cake is sold by the slice until it runs out', 'my neighbor plays the trumpet better than his brother', 'pack a warm coat because the hills get cold at night', 'seven geese crossed the road and nobody honked at them', 'the old train still stops here twice every summer', 'she drew a map of the garden with every single tree',
  'please return the ladder before the paint is dry', 'our dog learned to open the fridge last tuesday', 'the quiet river turned green after a week of rain', 'he found a silver button inside the piano', 'bring your own cup and we will fill it with cocoa', 'the kite went up fast and came down in a pear tree', 'every window on this street has a different color', 'they built a raft from barrels and an old door', 'a good map is worth more than a fast horse',
  'the baker waves to the bus driver each morning', 'nobody knew who had tied the balloons to the bench', 'turn left at the mill and follow the stone wall', 'the museum keeps its smallest clock in a matchbox']; // all written for this booth

/* ---------- The booths ----------
   make = the questions, start = a new try, tick = time passing (true when something changed), tap = a touch on the picture, key = a button, score = the result.
   low = a smaller score is better, h = how tall the picture is. A try is over once s.done is set. */
const TESTS = {
  react: {
    name: 'High Striker', info: 'Reaction speed', h: 11, low: 1, unit: v => v + ' ms', how: 'Tap the moment it turns green', make: r => ({ waits: range(20).map(() => +(1.5 + r() * 2.5).toFixed(2)) }), start: () => ({ ph: 'wait', t: 0, k: 0, ms: [], early: 0 }),
    tick(p, s, dt) {
      s.t += dt; const to = ph => { s.ph = ph; s.t = 0; return true; };
      if (s.ph === 'wait') return s.t >= p.waits[s.k % 20] && to('go'); if (s.ph === 'go') return s.t >= 2 && to('slow'); if (s.t < 1.3) return false;
      if (s.ms.length === 5) return s.done = 1; s.k++; return to('wait');
    },
    tap(p, s, x, y, ms) { if (s.ph === 'wait' || s.ph === 'go' && ms < 100) { s.ph = 'soon'; s.early++; } else if (s.ph === 'go') { s.ph = 'hit'; s.ms.push(Math.round(ms)); } else return false; s.t = 0; return true; }, // nobody can react in under a tenth of a second: that's a lucky guess
    score: s => Math.round(mid(s.ms)), detail: s => `Your middle time out of 5. Fastest: ${Math.min(...s.ms)} ms.${s.early ? ` ${many(s.early, 'early tap')}.` : ''}`, clock: s => `${Math.min(5, s.ms.length + 1)} of 5`,
    say: s => ({ wait: 'Wait for green...', go: 'Now!', hit: `${s.ms[s.ms.length - 1]} ms`, soon: 'Too soon! That one doesn\'t count.', slow: 'Missed it. Try again.' })[s.ph],
    draw(p, s) {
      const hit = s.ph === 'hit', f = hit ? Math.max(.08, Math.min(1, (620 - s.ms[s.ms.length - 1]) / 400)) : 0, on = s.ph === 'go';
      return `<rect x="6.3" y="2.6" width="1.5" height="7.6" rx=".2" fill="#7a55d6"/>${range(6).map(i => `<path d="M6.3 ${3.5 + i * 1.1}h.5" stroke="#fff" stroke-width=".1"/>`).join('')}<path d="M6.25 2.6a.8.8 0 0 1 1.6 0z" fill="#ffc72e"/><rect x="5.4" y="10.1" width="3.3" height=".6" rx=".2" fill="${INK}"/><g ${hit ? `class="rise" style="--d:${(f * 6.6).toFixed(2)}px"` : ''}><rect x="6.55" y="${(9.4 - f * 6.6).toFixed(2)}" width="1" height=".5" rx=".15" fill="${PINK}"/></g>
        <circle cx="3" cy="4.3" r="2" fill="${on ? '#2fc172' : s.ph === 'soon' ? RED : '#cdb99f'}" stroke="${INK}" stroke-width=".15"/>${text(3, 4.63, .95, on ? 'TAP!' : s.ph === 'soon' ? 'Early' : hit ? s.ms[s.ms.length - 1] : 'Wait', on || s.ph === 'soon' ? '#fff' : INK)}${s.ms.map((v, i) => text(3, 7.3 + i * .75, .6, v + ' ms', '#65557a')).join('')}`;
    }
  },
  digits: {
    name: 'Ticket Booth', info: 'Number memory', h: 6.4, unit: v => many(v, 'digit'), how: 'Remember the number, then type it', make: () => ({}), start: () => ({ ph: 'show', t: 0, len: 3, n: 0, got: '', miss: 0, best: 0 }), columns: 3, keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', ''],
    tick(p, s, dt) {
      const was = Math.floor(s.t / .5); s.t += dt; if (s.ph === 'show') { if (s.t >= .5 + s.len) { s.ph = 'type'; s.t = 0; s.got = ''; return true; } return Math.floor(s.t / .5) !== was; }
      if (s.ph !== 'mark' || s.t < 1.3) return false; if (s.miss === 2) return s.done = 1; s.n++; s.ph = 'show'; s.t = 0; return true;
    },
    key(p, s, k) {
      if (s.ph !== 'type' || k > 10) return false; if (k === 9) { s.got = s.got.slice(0, -1); return true; } s.got += this.keys[k]; if (s.got.length < s.len) return true;
      s.ok = s.got === numbers(p, s.n, s.len).join(''); if (s.ok) { s.best = s.len++; s.miss = 0; } else s.miss++; s.ph = 'mark'; s.t = 0; return true;
    },
    score: s => s.best, detail: s => s.best ? `You can hold ${many(s.best, 'digit')} at once.` : 'That was a tricky start. Have another go!', clock: s => many(s.len, 'digit'),
    say: s => s.ph === 'show' ? 'Remember these...' : s.ph === 'type' ? 'Type the number.' : s.ok ? 'Right! One longer.' : s.miss < 2 ? 'Not quite. One more chance.' : 'Not quite.',
    draw(p, s) {
      const len = s.ph === 'mark' && s.ok ? s.len - 1 : s.len, a = numbers(p, s.n, len), i = Math.min(len - 1, Math.floor(s.t - .5)), on = s.ph === 'show' && s.t >= .5 && s.t - .5 - i < .5, w = Math.min(.95, 8 / len);
      return `<path d="M.8 1.8H9.2V3a.6.6 0 0 0 0 1.2V5.4H.8V4.2A.6.6 0 0 0 .8 3z" fill="#fff" stroke="${INK}" stroke-width=".12"/>${s.ph === 'show' ? text(5, 4.65, 2.9, on ? a[i] : '') : range(len).map(q => text((5 + (q - (len - 1) / 2) * w).toFixed(2), 3.95, Math.min(1.3, w * 1.5).toFixed(2), s.got[q] || '_', s.ph === 'mark' ? s.ok ? GREEN : RED : INK)).join('')}${s.ph === 'mark' && !s.ok ? text(5, 5.05, .6, 'It was ' + a.join('')) : ''}`;
    }
  },
  trail: {
    spots: (p, s) => s.ph === 'rest' ? [[0, 5, 5.4, 1.5, 'Go on']] : p.at[s.part].map(([x, y], i) => [i, x, y, .85, LABELS[s.part][i]]).filter(q => q[0] >= s.k),
    name: 'Balloon Pop', info: 'Focus and switching', h: 11, low: 1, unit: v => v.toFixed(1) + ' sec', how: 'Pop 1, 2, 3... as fast as you can', make: r => ({ at: [scatter(r), scatter(r)] }), start: () => ({ ph: 'pop', part: 0, k: 0, t: 0, secs: [0, 0], bad: 0, oops: -1 }),
    tick(p, s, dt) { if (s.ph === 'rest') return false; s.secs[s.part] += dt; if (s.oops < 0) return false; s.t += dt; if (s.t < .4) return false; s.oops = -1; return true; },
    tap(p, s, x, y) {
      if (s.ph === 'rest') { s.ph = 'pop'; s.part = 1; s.k = 0; return true; } let i = -1, d = 1.1; p.at[s.part].forEach(([a, b], q) => { const e = (a - x) * (a - x) + (b - y) * (b - y); if (q >= s.k && e < d) { d = e; i = q; } }); if (i < 0) return false;
      if (i !== s.k) { s.bad++; s.oops = i; s.t = 0; return true; } s.k++; s.oops = -1; if (s.k === 12) { if (s.part) s.done = 1; else s.ph = 'rest'; } return true;
    },
    score: s => Math.round((s.secs[0] + s.secs[1]) * 10) / 10, detail: s => `Numbers: ${s.secs[0].toFixed(1)} sec. Numbers and letters: ${s.secs[1].toFixed(1)} sec.${s.bad ? ` ${many(s.bad, 'wrong balloon')}.` : ''}`, clock: s => `Part ${s.part + 1} of 2`,
    say: s => s.ph === 'rest' ? 'Tap the board when you\'re ready.' : s.part ? 'Switch each time: 1, A, 2, B, 3, C...' : 'Pop them in order: 1, 2, 3...',
    draw(p, s) {
      if (s.ph === 'rest') return `<rect x=".6" y="3" width="8.8" height="4.8" rx=".5" fill="#fff" stroke="${INK}" stroke-width=".12"/>${text(5, 4.3, .8, 'Now take turns')}${text(5, 5.6, 1, '1  A  2  B  3  C', PINK, 'xml:space="preserve"')}${text(5, 6.9, .7, 'Tap to go on')}`;
      return p.at[s.part].map(([x, y], i) => i < s.k ? '' : `<g transform="translate(${x} ${y})" ${i === s.oops ? 'class="wobble"' : ''}><path d="M0 .7Q.15 1 0 1.3" fill="none" stroke="${INK}" stroke-width=".05"/><path d="M-.14.86H.14L0 .66z" fill="${INK}"/><ellipse rx=".7" ry=".78" fill="${i === s.oops ? '#8d8398' : BALLOONS[i % 5]}"/>${text(0, .3, .85, LABELS[s.part][i], '#fff')}</g>`).join('');
    }
  },
  stroop: {
    name: 'Paint Booth', info: 'Ignoring distractions', h: 7.4, secs: 30, unit: v => many(v, 'point'), how: 'Tap the paint color, not the word', columns: 4,
    keys: PAINT.map(c => `<svg viewBox="0 0 10 10" width="40" height="40"><circle cx="5" cy="5" r="4.5" fill="${c}" stroke="#fff" stroke-width=".6"/></svg>`), names: WORDS, start: () => ({ i: 0, right: 0, wrong: 0, at: 0, rt: [[], []], flash: 0 }),
    make(r) { const list = []; while (list.length < 140) { const word = int(r, 4), ink = r() < .5 ? word : (word + 1 + int(r, 3)) % 4, z = list[list.length - 1]; if (!z || z[0] !== word || z[1] !== ink) list.push([word, ink]); } return { list }; },
    tick(p, s) { if (s.clock >= 30) return s.done = 1; if (s.flash && s.clock - s.at > .25) { s.flash = 0; return true; } return false; },
    key(p, s, k) { const [word, ink] = p.list[s.i % 140], ok = k === ink; if (ok) { s.right++; s.rt[word === ink ? 0 : 1].push(Math.round((s.clock - s.at) * 1000)); } else s.wrong++; s.flash = ok ? 1 : -1; s.at = s.clock; s.i++; return true; },
    score: s => Math.max(0, s.right - s.wrong), clock: s => `${Math.max(0, Math.ceil(30 - (s.clock || 0)))} sec`, say: () => 'What color is the paint?',
    detail(s) { const slow = mean(s.rt[1]) - mean(s.rt[0]); return `${s.right} right, ${s.wrong} wrong.${s.rt[0].length > 3 && s.rt[1].length > 3 && slow > 0 ? ` Clashing words slowed you by ${slow} ms.` : ''}`; },
    draw(p, s) { const [word, ink] = p.list[s.i % 140]; return `<rect x=".7" y="1.9" width="8.6" height="3.7" rx=".4" fill="#fff" stroke="${s.flash ? s.flash > 0 ? GREEN : RED : INK}" stroke-width=".16"/>${text(5, 4.45, 2, WORDS[word], PAINT[ink], ink === 1 ? `stroke="${INK}" stroke-width=".07"` : '')}${verdict(s, 6.75)}`; }
  },
  ducks: {
    name: 'Hook a Duck', info: 'Self-control', h: 9, unit: v => v + '%', how: 'Tap every duck, except top hats', start: () => ({ i: 0, t: 0, tapped: 0, hooked: 0, held: 0, slips: 0, missed: 0, rt: [] }),
    make(r) { const a = [0, 0, 0]; while (a.length < 40) { const rest = shuffle(r, range(37).map(i => i < 10 ? 1 : 0)); if (rest.every((v, i) => !v || !rest[i + 1] || !rest[i + 2])) a.push(...rest); } return { hats: a, lane: a.map(() => int(r, 3)) }; }, // starts with three plain ones, and never three hats in a row
    tick(p, s, dt) {
      const was = s.t; s.t += dt; if (was < .75 && s.t >= .75 && s.t < 1.1) return true; if (s.t < 1.1) return false;
      if (!s.tapped) { if (p.hats[s.i]) s.held++; else s.missed++; } s.i++; s.t = 0; s.tapped = 0; if (s.i === 40) s.done = 1; return true;
    },
    tap(p, s, x, y, ms) { if (s.tapped) return false; s.tapped = 1; if (p.hats[s.i]) s.slips++; else { s.hooked++; s.rt.push(Math.round(s.t * 1000)); } return true; },
    score: s => Math.round((s.hooked + s.held) * 2.5), detail: s => `Hooked ${s.hooked} of 30 ducks and left ${s.held} of 10 hats alone.${s.rt.length ? ` Average speed: ${mean(s.rt)} ms.` : ''}`, clock: s => `${Math.min(40, s.i + 1)}/40`, say: () => 'Hook the ducks. Leave the top hats!',
    draw(p, s) {
      const i = Math.min(39, s.i), hat = p.hats[i], x = 2.7 + p.lane[i] * 2.4, wave = (y, c) => `<path d="M0 ${y}${range(5).map(() => 'q.5-.5 1 0t1 0').join('')}V9H0z" fill="${c}"/>`;
      return `${wave(5, '#7cc8ee')}${s.t < .75 || s.tapped ? `<g transform="translate(${x} 4.5)"><g class="pop">${DUCK(hat)}</g></g>` : ''}${wave(5.6, '#4aa8dc')}${s.tapped ? hat ? text(x, 7.6, 1, 'Oops!', '#fff') : `<path d="M${x} .9V3.2q0 .6.5.5t.4-.6" fill="none" stroke="${INK}" stroke-width=".14" stroke-linecap="round"/>${text(x, 7.6, 1, 'Hooked!', '#fff')}` : ''}`;
    }
  },
  rotate: {
    name: 'Mirror Maze', info: 'Picturing shapes', h: 8.6, secs: 45, unit: v => many(v, 'point'), how: 'Same shape turned, or a mirror image?', columns: 2, keys: ['Same', 'Mirror image'], start: () => ({ i: 0, right: 0, wrong: 0, at: 0, flash: 0 }),
    make(r) { return { list: range(60).map(() => { const a = int(r, 8); return [int(r, TILES.length), a * 45, (a + 1 + int(r, 7)) % 8 * 45, int(r, 2)]; }) }; },
    tick(p, s) { if (s.clock >= 45) return s.done = 1; if (s.flash && s.clock - s.at > .3) { s.flash = 0; return true; } return false; },
    key(p, s, k) { const ok = k === p.list[s.i % 60][3]; if (ok) s.right++; else s.wrong++; s.flash = ok ? 1 : -1; s.at = s.clock; s.i++; return true; },
    score: s => Math.max(0, s.right - s.wrong), detail: s => `${s.right} right, ${s.wrong} wrong.`, clock: s => `${Math.max(0, Math.ceil(45 - (s.clock || 0)))} sec`, say: () => 'Can you turn one to match the other?',
    draw(p, s) { const [k, a, b, flip] = p.list[s.i % 60], frame = x => `<ellipse cx="${x}" cy="5.3" rx="2.25" ry="2.85" fill="#e3f3fb" stroke="#e8a31a" stroke-width=".28"/>`; return frame(2.55) + frame(7.45) + piece(k, a, 0, 2.55, '#7a55d6') + piece(k, b, flip, 7.45, '#7a55d6') + verdict(s, 2.1); }
  },
  lights: {
    spots(p, s) { if (s.ph !== 'pick') return []; const z = side(s.n), c = 8.4 / z; return range(z * z).map(i => [i, .8 + (i % z + .5) * c, 1.7 + (Math.floor(i / z) + .5) * c, c / 2, `Row ${Math.floor(i / z) + 1}, light ${i % z + 1}`]); },
    name: 'Light Board', info: 'Picture memory', h: 10.6, unit: v => many(v, 'light'), how: 'Remember which lights were on', make: () => ({}), start: () => ({ ph: 'show', t: 0, n: 3, k: 0, hit: [], miss: [], lit: 3, best: 0 }),
    tick(p, s, dt) {
      if (s.ph === 'pick') return false; s.t += dt; if (s.ph === 'show') { if (s.t < 1.4 + s.n * .08) return false; s.ph = 'pick'; s.t = 0; return true; } if (s.t < 1.2) return false;
      if (!s.lit) return s.done = 1; if (s.miss.length < 3) s.n = Math.min(24, s.n + 1); s.k++; s.hit = []; s.miss = []; s.ph = 'show'; s.t = 0; return true;
    },
    tap(p, s, x, y) {
      if (s.ph !== 'pick') return false; const z = side(s.n), c = 8.4 / z, a = Math.floor((x - .8) / c), b = Math.floor((y - 1.7) / c), i = b * z + a; if (a < 0 || b < 0 || a >= z || b >= z || s.hit.includes(i) || s.miss.includes(i)) return false;
      if (lamps(p, s.k, s.n).includes(i)) { s.hit.push(i); if (s.hit.length === s.n) { s.best = Math.max(s.best, s.n); s.ph = 'mark'; s.t = 0; } } else { s.miss.push(i); if (s.miss.length === 3) { s.lit--; s.ph = 'mark'; s.t = 0; } } return true;
    },
    score: s => s.best, detail: s => s.best ? `You remembered a picture of ${many(s.best, 'light')}.` : 'That was a tricky start. Have another go!', clock: s => s.lit === 1 ? 'Last chance' : `${s.lit} chances`,
    say: s => s.ph === 'show' ? `Remember these ${s.n} lights.` : s.ph === 'pick' ? s.miss.length ? `${many(3 - s.miss.length, 'miss')} left. ${s.n - s.hit.length} to find.` : `Tap the ${s.n} that were on.` : s.miss.length < 3 ? 'You got it! One more light.' : s.lit ? 'Those were the lights. Try another.' : 'That was the last chance.',
    draw(p, s) {
      const z = side(s.n), c = 8.4 / z, on = lamps(p, s.k, s.n); return `<rect x=".5" y="1.4" width="9" height="9" rx=".5" fill="${INK}"/>${range(z * z).map(i => { const hit = s.hit.includes(i), miss = s.miss.includes(i), glow = on.includes(i) && (s.ph === 'show' || s.ph === 'mark'); return `<rect x="${(.8 + i % z * c + c * .07).toFixed(2)}" y="${(1.7 + Math.floor(i / z) * c + c * .07).toFixed(2)}" width="${(c * .86).toFixed(2)}" height="${(c * .86).toFixed(2)}" rx="${(c * .2).toFixed(2)}" fill="${hit ? '#5fd68b' : glow ? '#ffd84a' : miss ? '#e2574f' : '#574a75'}"/>`; }).join('')}`;
    }
  },
  aim: {
    name: 'Bullseye', info: 'Aim and speed', h: 11, low: 1, unit: v => v + ' ms', how: 'Hit 30 targets as fast as you can', start: () => ({ k: 0, run: 0, off: 0 }),
    make(r) { const at = [[5, 6]]; while (at.length < 31) { const x = +(1.2 + r() * 7.6).toFixed(2), y = +(2.4 + r() * 7.4).toFixed(2), [a, b] = at[at.length - 1]; if ((a - x) * (a - x) + (b - y) * (b - y) > 5) at.push([x, y]); } return { at }; },
    tick(p, s, dt) { if (s.k) s.run += dt; return false; },
    tap(p, s, x, y) { const [a, b] = p.at[s.k]; if ((a - x) * (a - x) + (b - y) * (b - y) > 1) { if (s.k) s.off++; return !!s.k; } if (s.k++ === 30) s.done = 1; return true; },
    score: s => Math.round(s.run / 30 * 1000), detail: s => `Average time per target.${s.off ? ` ${many(s.off, 'miss')}.` : ' You never missed!'}`, clock: s => `${Math.max(0, 31 - s.k)} left`, say: s => s.k ? 'Hit it!' : 'The clock starts when you hit the first one.',
    draw(p, s) { const [x, y] = p.at[Math.min(30, s.k)]; return `<g transform="translate(${x} ${y})"><circle r=".9" fill="${RED}"/><circle r=".62" fill="#fff"/><circle r=".36" fill="${RED}"/></g>`; }
  },
  verbal: {
    name: 'Guest List', info: 'Word memory', h: 6.4, unit: v => many(v, 'word'), how: 'Have you seen this word before?', columns: 2, keys: ['New', 'Seen'], start: () => ({ i: 0, seen: 0, was: -1, right: 0, lit: 3, flash: 0, at: 0 }),
    make: r => ({ list: shuffle(r, ZOG.words.answers[6].split(' ').concat(ZOG.words.answers[5].split(' '))).slice(0, 200) }),
    /** Which word this is: one of those seen so far, or the next new one. */
    word(p, s) { const r = rng(p.seed + s.i * 7919); if (s.seen > 2 && r() < .5) { const k = int(r, s.seen - 1); return k >= s.was ? k + 1 : k; } return s.seen; },
    tick(p, s) { if (s.flash && s.clock - s.at > .3) { s.flash = 0; return true; } return false; },
    key(p, s, k) { const w = this.word(p, s), old = w < s.seen, ok = !!k === old; if (ok) s.right++; else s.lit--; s.flash = ok ? 1 : -1; s.at = s.clock; if (!old) s.seen++; s.was = w; s.i++; if (!s.lit || s.seen === p.list.length) s.done = 1; return true; },
    score: s => s.right, detail: s => `${s.right} right before your third mistake, with ${many(s.seen, 'different word')}.`, clock: s => s.lit === 1 ? 'Last chance' : `${s.lit} chances`, say: () => 'New, or seen before?',
    draw(p, s) { return `<rect x=".7" y="1.7" width="8.6" height="3" rx=".4" fill="#fff" stroke="${s.flash ? s.flash > 0 ? GREEN : RED : INK}" stroke-width=".16"/>${text(5, 3.7, 1.5, p.list[Math.min(p.list.length - 1, this.word(p, s))])}${verdict(s, 5.9)}`; }
  },
  chimp: {
    spots(p, s) { return s.ph === 'look' ? this.places(p, s).map((c, i) => [c, 1.4 + c % 5 * 1.8, 2.3 + Math.floor(c / 5) * 1.8, .85, s.at ? 'Cup' : String(i + 1), i]).filter(q => q[5] >= s.at).sort((a, b) => a[0] - b[0]) : []; },
    name: 'Cup Trick', info: 'The chimp test', h: 10.6, unit: v => many(v, 'number'), how: 'Tap 1, 2, 3... from memory', make: () => ({}), start: () => ({ ph: 'look', t: 0, n: 4, k: 0, at: 0, lit: 3, best: 0, bad: -1 }),
    places: (p, s) => shuffle(rng(p.seed + s.k * 7919), range(25)).slice(0, s.n),
    tick(p, s, dt) { if (s.ph !== 'mark') return false; s.t += dt; if (s.t < 1.2) return false; if (!s.lit || s.n > 24) return s.done = 1; s.k++; s.at = 0; s.bad = -1; s.ph = 'look'; return true; },
    tap(p, s, x, y) {
      const a = Math.floor((x - .5) / 1.8), b = Math.floor((y - 1.4) / 1.8); if (s.ph !== 'look' || a < 0 || b < 0 || a > 4 || b > 4) return false; const i = this.places(p, s).indexOf(b * 5 + a); if (i < s.at) return false;
      if (i > s.at) { s.bad = i; s.lit--; s.ph = 'mark'; s.t = 0; } else if (++s.at === s.n) { s.best = s.n; s.n++; s.at = 0; s.bad = -2; s.ph = 'mark'; s.t = 0; } return true;
    },
    score: s => s.best, detail: s => s.best ? `You remembered where ${many(s.best, 'number')} were hiding.` : 'That was a tricky start. Have another go!', clock: s => s.lit === 1 ? 'Last chance' : `${s.lit} chances`,
    say: s => s.ph === 'mark' ? s.bad === -2 ? 'Perfect! One more next time.' : 'Not that one. Here\'s where they were.' : s.at ? `Now find ${s.at + 1}.` : 'Take your time. They hide once you tap 1.',
    draw(p, s) {
      if (s.bad === -2) return text(5, 6.4, 1.6, 'Yes!', GREEN); return this.places(p, s).map((c, i) => { if (i < s.at) return ''; const x = 1.4 + c % 5 * 1.8, y = 2.3 + Math.floor(c / 5) * 1.8, cup = s.at && s.ph === 'look';
        return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${cup ? `<path d="M-.45-.7H.45L.72.7H-.72z" fill="${RED}"/><path d="M-.6.1H.6L.66.4H-.66z" fill="#fff"/>` : `<rect x="-.76" y="-.76" width="1.52" height="1.52" rx=".25" fill="${i === s.bad ? '#8d8398' : '#7a55d6'}"/>${text(0, .34, .95, i + 1, '#fff')}`}</g>`; }).join('');
    }
  },
  typing: {
    name: 'Sign Painter', info: 'Typing speed', h: 5.9, unit: v => many(v, 'word') + '/min', how: 'Type what the sign says', rows: [10, 9, 7, 1], keys: [...'qwertyuiopasdfghjklzxcvbnm', 'space'], start: () => ({ k: 0, run: 0, bad: 0, oops: 0 }),
    make: r => ({ say: SIGNS[int(r, SIGNS.length)] }), tick(p, s, dt) { if (s.k) s.run += dt; return false; },
    key(p, s, k) { const c = k === 26 ? ' ' : this.keys[k]; s.oops = c !== p.say[s.k]; if (s.oops) s.bad++; else if (++s.k === p.say.length) { s.done = 1; s.len = p.say.length; } return true; }, // only the right letter moves you on
    score: s => Math.round((s.len - 1) / 5 / Math.max(.1, s.run / 60)), detail: s => `${Math.round(s.len / (s.len + s.bad) * 100)}% of your taps were right.`, clock: () => '', say: s => s.oops ? 'Oops, not that key.' : s.k ? 'Keep going!' : 'The clock starts with your first letter.',
    draw(p, s) {
      const lines = ['']; for (const w of p.say.split(' ')) { const z = lines.length - 1; if ((lines[z] + w).length > 21) lines.push(w + ' '); else lines[z] += w + ' '; } let n = 0; const C = .4;
      return `<rect x=".4" y="1.55" width="9.2" height="4.1" rx=".3" fill="#fff" stroke="${INK}" stroke-width=".12"/>${lines.map((l, y) => [...l].map((c, i) => { const q = n++, x = .95 + i * C, Y = 2.5 + y * .85; return (q === s.k ? `<rect x="${(x - C / 2).toFixed(2)}" y="${(Y - .56).toFixed(2)}" width="${C}" height=".78" rx=".08" fill="${s.oops ? RED : '#ffd84a'}"/>` : '') + (c === ' ' ? '' : text(x.toFixed(2), Y.toFixed(2), .62, c, q < s.k ? GREEN : INK)); }).join('')).join('')}`;
    }
  },
  copycat: {
    spots: (p, s) => s.ph === 'copy' ? range(9).map(i => [i, 2.2 + i % 3 * 2.8, 3.1 + Math.floor(i / 3) * 2.8, 1.3, `Light ${i + 1}`]) : [],
    name: 'Copycat', info: 'Sequence memory', h: 10.6, unit: v => many(v, 'step'), how: 'Copy the lights. One more each time', make: () => ({}), start: () => ({ ph: 'show', t: 0, len: 1, at: 0, best: 0, tap: -1 }),
    steps(p, n) { const r = rng(p.seed), a = []; while (a.length < n) { const c = int(r, 9); if (c !== a[a.length - 1]) a.push(c); } return a; },
    lit(p, s) { if (s.ph === 'mark') return s.at < s.len ? this.steps(p, s.len)[s.at] : -1; if (s.ph === 'copy') return s.tap; const t = s.t - .6, i = Math.floor(t / .55); return t >= 0 && i < s.len && t - i * .55 < .38 ? this.steps(p, s.len)[i] : -1; },
    tick(p, s, dt) {
      const was = this.lit(p, s); s.t += dt; if (s.ph === 'show') { if (s.t >= .6 + s.len * .55) { s.ph = 'copy'; s.at = 0; s.tap = -1; s.t = 0; return true; } return this.lit(p, s) !== was; }
      if (s.ph === 'copy') { if (s.tap < 0 || s.t < .2) return false; s.tap = -1; return true; } if (s.t < (s.at < s.len ? 1.5 : .7)) return false; if (s.at < s.len) return s.done = 1; s.len++; s.at = 0; s.ph = 'show'; s.t = 0; return true;
    },
    tap(p, s, x, y) { const a = Math.floor((x - .8) / 2.8), b = Math.floor((y - 1.7) / 2.8); if (s.ph !== 'copy' || a < 0 || b < 0 || a > 2 || b > 2) return false; s.t = 0; s.tap = b * 3 + a; if (s.tap !== this.steps(p, s.len)[s.at]) { s.ph = 'mark'; return true; } if (++s.at === s.len) { s.best = s.len; s.ph = 'mark'; } return true; },
    score: s => s.best, detail: s => s.best ? `You copied ${many(s.best, 'step')} in a row.` : 'That was a tricky start. Have another go!', clock: s => many(s.len, 'step'), say: s => s.ph === 'show' ? 'Watch...' : s.ph === 'copy' ? 'Now copy it.' : s.at < s.len ? 'It was the bright one.' : 'Yes! One more.',
    draw(p, s) { const on = this.lit(p, s), good = s.ph === 'mark' && s.at === s.len; return `<rect x=".5" y="1.4" width="9" height="9" rx=".5" fill="${INK}"/>${range(9).map(i => `<rect x="${(1 + i % 3 * 2.8).toFixed(1)}" y="${(1.9 + Math.floor(i / 3) * 2.8).toFixed(1)}" width="2.4" height="2.4" rx=".45" fill="${i === on ? '#ffd84a' : good ? '#5fd68b' : s.ph === 'mark' && i === s.tap ? '#e2574f' : '#574a75'}"/>`).join('')}`; }
  }
};
/* When a practice try has shown enough. */
const WARM = { react: s => s.ms.length > 1, digits: s => s.n > 1, trail: s => s.part && s.k > 3, stroop: s => s.i > 7, ducks: s => s.i > 11, rotate: s => s.i > 4, lights: s => s.k > 1, aim: s => s.k > 8, verbal: s => s.i > 9, chimp: s => s.k > 1, typing: s => s.k > 18, copycat: s => s.len > 3 };
/* What each test is really called, for under the result. */
const REAL = {
  react: 'This is called a reaction time test, and psychologists have used them since the 1800s.', digits: 'This is called digit span. Most grown-ups manage somewhere from 5 to 9.', trail: 'This is called the trail making test. The second part is about switching back and forth.', stroop: 'This is called the Stroop test, after John Ridley Stroop, who wrote about it in 1935.',
  ducks: 'This is called a go or no-go test. It\'s about holding back when you\'re all set to act.', rotate: 'This is called mental rotation. The further a shape is turned, the longer most people need.', lights: 'This is called visual pattern memory. Seeing a shape in the lights helps.', aim: 'This is an aiming test. That small and far targets take longer is called Fitts\'s law.', verbal: 'This is called recognition memory: knowing that you\'ve met something before.',
  chimp: 'It\'s called the chimp test because young chimpanzees in Kyoto turned out to be very good at it.', typing: 'Typing speed is counted in words a minute, and every five letters count as one word.', copycat: 'This is a lot like the Corsi block test, a memory test from the 1970s.'
};
/* The booths for a fair day: a memory one, a fast one, one about keeping your head, and one more to remember. */
const KINDS = [['digits', 'lights', 'verbal'], ['react', 'aim', 'trail', 'typing'], ['stroop', 'ducks', 'rotate'], ['chimp', 'copycat']], closed = () => ZOG.fair ? ZOG.fair() : [], open = () => Object.keys(TESTS).filter(k => !closed().includes(k));
const fresh = q => Object.assign(TESTS[q.test].start(), { clock: 0, done: 0 });
const record = (R, lv) => R && R.tests && R.tests[lv] || [], top = (T, a) => T.low ? Math.min(...a) : Math.max(...a);
/** The score card after a try, with your last ten as bars. */
function card(T, all, nil) {
  if (nil) return `<rect x=".5" y="1.5" width="9" height="9.2" rx=".5" fill="#fff" stroke="${INK}" stroke-width=".12"/>${text(5, 5.1, 1.5, 'Not yet', PINK)}${text(5, 6.4, .56, 'That happens to everybody,')}${text(5, 7.2, .56, 'so it isn\'t written down.')}${all.length ? text(5, 8.9, .56, `Your best: ${T.unit(top(T, all))}`, '#65557a') : ''}`;
  const v = all[all.length - 1], old = all.slice(0, -1), best = old.length ? top(T, old) : null, last = all.slice(-10), most = Math.max(...last, 1), beat = best !== null && (T.low ? v < best : v > best);
  return `<rect x=".5" y="1.5" width="9" height="9.2" rx=".5" fill="#fff" stroke="${INK}" stroke-width=".12"/>${text(5, 3.75, Math.min(1.5, 13 / T.unit(v).length).toFixed(2), T.unit(v), PINK)}${text(5, 4.85, .62, best === null ? 'Your first score!' : beat ? 'A new personal best!' : `Your best: ${T.unit(best)}`)}${old.length ? last.map((n, i) => { const h = Math.max(.12, n / most * 3.6), x = 5 + (i - (last.length - 1) / 2) * .8 - .3; return `<rect x="${x.toFixed(2)}" y="${(9.4 - h).toFixed(2)}" width=".6" height="${h.toFixed(2)}" rx=".12" fill="${i === last.length - 1 ? PINK : '#c9b8e0'}"/>`; }).join('') + text(5, 10.2, .48, `Your last ${last.length} tries. ${T.low ? 'Shorter' : 'Taller'} is better.`, '#65557a') : text(5, 7.6, .46, 'Play again to see how you change.', '#65557a')}`;
}

/** The ticket stub after a fair day, with all four scores. */
function stub(p, s) {
  return `<path d="M.5 1.5H9.5V5.55a.5.5 0 0 0 0 1V10.2H.5V6.55A.5.5 0 0 0 .5 5.55z" fill="#fff" stroke="${INK}" stroke-width=".12"/><path d="M1.2 6.05H8.8" stroke="${INK}" stroke-width=".06" stroke-dasharray=".25 .2" opacity=".5"/>${text(5, 2.4, .62, 'Admit one', PINK)}${p.four.map((k, i) => { const T = TESTS[k], [v, beat] = s.got[i] || [null], y = [3.4, 4.9, 7.1, 8.6][i]; return `<text x="1.2" y="${y}" font-size=".58" font-weight="800" fill="${INK}">${T.name}</text><text x="1.2" y="${y + .55}" font-size=".4" fill="#65557a">${T.info}</text><text x="8.8" y="${y + .2}" font-size=".72" font-weight="800" text-anchor="end" fill="${PINK}">${v === null ? 'Not yet' : T.unit(v)}</text>${beat ? `<text x="8.8" y="${y + .72}" font-size=".4" font-weight="800" text-anchor="end" fill="${GREEN}">Your best so far!</text>` : ''}`; }).join('')}`;
}

ZOG.add({
  id: 'nogginfair', list: true, name: 'Noggin Fair', kind: 'Twelve brain tests', arcade: true, noTime: true, noDaily: true, noResume: true, rev: 1, unit: 'try',
  goal: 'Twelve quick booths based on real thinking tests. Each takes about a minute and keeps your scores, so you can see how you change.',
  theme: { bg: '#fff3df', rise: '#ffdfb5', line: '#e2b57b', text: INK, dim: '#65557a', hot: PINK, ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#8fd3f0"/><path d="M0 72H120V90H0z" fill="#6cbf6a"/><path d="M26 34H94V80H26z" fill="#fff3df"/><path d="M26 58H94V80H26z" fill="#7a55d6"/><path d="M60 6L100 32H20z" fill="${PINK}"/>${range(8).map(i => `<path d="M${20 + i * 10} 32h10v7a5 5 0 0 1-10 0z" fill="${i % 2 ? '#fff' : PINK}"/>`).join('')}<path d="M60 6V1l9 3-9 3" fill="#ffc72e"/><g transform="translate(62 54) scale(9)">${DUCK(0)}</g><circle cx="106" cy="50" r="8" fill="#ffc72e"/><path d="M106 58v16" stroke="${INK}"/><circle cx="13" cy="44" r="8" fill="#e23b3b"/><path d="M13 52v22" stroke="${INK}"/>`,
  rules: ['Pick a booth. Each one is a short game based on a well-known test, and your scores stay on this device.', '<b>High Striker</b> (reaction time): tap the moment the light turns green. Your score is the middle one of five times.', '<b>Ticket Booth</b> (digit span): remember a number and type it back. It gets one digit longer until you miss twice in a row.', '<b>Balloon Pop</b> (trail making): pop balloons in order, first 1, 2, 3, then 1, A, 2, B. Faster is better.', '<b>Paint Booth</b> (Stroop test): say what color the paint is, not what the word says. 30 seconds.',
    '<b>Hook a Duck</b> (go or no-go): tap every duck, but leave the ones in top hats.', '<b>Mirror Maze</b> (mental rotation): is it the same shape turned around, or a mirror image? 45 seconds.', '<b>Light Board</b> (visual memory): remember which lights were on. Three misses use up a chance, and you have three chances.', '<b>Bullseye</b> (aim): hit 30 targets. Your score is the average time for each one.', '<b>Guest List</b> (verbal memory): say if each word is new or one you\'ve already seen. Three mistakes and it\'s over.', '<b>Cup Trick</b> (the chimp test): find where the numbers are, then tap 1 and they all hide. Tap the rest in order.', '<b>Sign Painter</b> (typing): type the sentence. Only the right letter moves you on.', '<b>Copycat</b> (sequence memory): copy the lights in order. It gets one longer each time, and one slip ends it.',
    'In Paint Booth and Mirror Maze, a wrong answer takes away a point, so guessing doesn\'t help.', 'Compare your scores with your own, not with other people\'s. Phones differ, and so do days: sleep and noise matter.', 'These are for fun. They can\'t diagnose anything, so talk to a doctor if you\'re worried about your memory or thinking.', '<b>Try it out first</b> gives you a few easy goes with other questions. They aren\'t written down, and neither is a try that ends at zero.', 'A <b>fair day</b> is four booths in a row, with all your scores on one ticket. There\'s a short rest before each one.', 'If you leave in the middle, that try starts again.'],
  keys: 'Space or Enter starts, and P is for a practice try. Then type numbers and letters as they are, use the left and right arrows or the number keys for the answers, and the arrow keys and Enter to pick something on the board. Space is for tapping.',
  levels: Object.fromEntries([['day', { name: 'Fair day', info: 'Four booths in a row', solo: true, perDay: true, get off() { return open().length < 4; } }]].concat(Object.entries(TESTS).map(([k, T]) => [k, { name: T.name, info: T.info, solo: true, unpaid: true, get off() { return closed().includes(k); }, best: (n, R) => record(R, k).length ? 'best ' + T.unit(top(T, record(R, k))) : '' }]))),
  async make(r, level) {
    const one = k => Object.assign({ test: k, seed: int(r, 1e9) }, TESTS[k].make(r)); if (level !== 'day') return one(level);
    const L = open(), four = KINDS.map(K => K.filter(k => L.includes(k))).map(K => K.length ? K[int(r, K.length)] : null), rest = shuffle(r, L.filter(k => !four.includes(k))), all = four.map(k => k || rest.pop()); return { four: all, ps: all.map(one) };
  },
  start: p => p.four ? { i: 0, got: [], b: fresh(p.ps[0]), done: 0 } : fresh(p), won: (p, s) => !!s.done && !s.try, lost: () => false,
  clock: (p, s) => s.done ? '' : p.four ? `Booth ${s.i + 1} of 4` : s.try ? 'Practice' : TESTS[p.test].clock(s), extra: (p, s) => p.four ? 'That was your day at the fair!' : s.nil ? 'Not yet! Have another go.' : TESTS[p.test].detail(s),
  aside: (p, s) => p.four ? '' : REAL[p.test],
  status(p, s) { if (!p.four) return (s.try ? s.cool ? 'That\'s how it goes! ' : 'Practice. ' : '') + (s.cool ? '' : TESTS[p.test].say(s)); const last = s.i && !s.b.began && s.got[s.i - 1], T = TESTS[p.four[s.i]]; return last ? `${TESTS[p.four[s.i - 1]].name}: ${last[0] === null ? 'not yet' : TESTS[p.four[s.i - 1]].unit(last[0])}. Next up: ${T.name}.` : s.b.began ? T.say(s.b) : 'Four booths in a row. Press Start when you\'re ready.'; },
  /** At school, a teacher can choose which booths are open, and pass that on as a link. */
  page(R, box, { redo }) {
    if (!ZOG.fair || !ZOG.fair(null)) return; const d = document.createElement('details'), all = Object.keys(TESTS); d.className = 'ways'; d.innerHTML = `<summary>Which booths are open<small>${open().length} of ${all.length}</small></summary>${all.map(k => `<label><input type="checkbox" value="${k}" ${closed().includes(k) ? '' : 'checked'}>${TESTS[k].name}<small>${TESTS[k].info}</small></label>`).join('')}<button class="key" style="width:100%">Copy a link for the class</button><p role="status"></p>`;
    const pick = () => [...d.querySelectorAll('input')].filter(b => !b.checked).map(b => b.value); d.querySelectorAll('input').forEach(b => { b.onchange = () => { if (pick().length === all.length) { b.checked = true; return; } ZOG.fair(pick()); d.querySelector('small').textContent = `${open().length} of ${all.length}`; }; });
    d.ontoggle = () => { if (!d.open) redo(); }; d.querySelector('button').onclick = async () => { d.querySelector('p').textContent = await ZOG.fairLink(all.filter(k => !closed().includes(k))); }; box.append(d);
  },
  view(G) {
    const { p, el } = G; let T, tq = null, lit = 0, tall = 0, keys = null, warmed = 0, rest = 0, count = 0; // rest = until when taps don't count, count = how long until a booth opens. T = the booth that's open, tq = the questions of a practice try, keys = the booth whose buttons are up
    const S = () => p.four ? G.s.b : G.s, Q = () => S().try ? tq : p.four ? p.ps[Math.min(3, G.s.i)] : p, put = s => { if (p.four) G.s.b = s; else G.s = s; };
    el.innerHTML = `<svg viewBox="0 0 ${W} 11"><g class="scene"></g>${AWNING}<g class="veil"></g></svg>`; const svg = el.firstChild, scene = el.querySelector('.scene'), veil = el.querySelector('.veil');
    const booth = () => { T = TESTS[p.four ? p.four[Math.min(3, G.s.i)] : p.test]; return T; }, height = () => G.won ? 11 : booth().h, gate = () => T.h / 2 + .35, reset = () => put(fresh(p.four ? p.ps[Math.min(3, G.s.i)] : p));
    /** The sign over a booth that hasn't started: play, or try it out first. */
    const sign = () => {
      const y = gate(), on = !p.four && !warmed, wait = performance.now() < rest;
      if (p.four) return `<rect y="${y - 2.35}" width="${W}" height="4.9" fill="${INK}"/>${text(5, y - 1.6, .52, `Booth ${G.s.i + 1} of 4`, '#ffc72e')}${text(5, y - .55, .95, T.name, '#fff')}${text(5, y + .25, .5, T.how, '#ffdfb5')}${count ? text(5, y + 1.95, 1.4, count, '#ffc72e') : `<rect x="2.6" y="${y + .85}" width="4.8" height="1.25" rx=".625" fill="${wait ? '#4a3c66' : '#ffc72e'}"/>${text(5, y + 1.68, .6, 'Start', wait ? '#a99cc4' : INK)}`}`;
      return `<rect y="${y - 1.75}" width="${W}" height="${on ? 4 : 3.1}" fill="${INK}"/>${text(5, y - .5, .95, warmed ? 'Now for real!' : 'Tap to start', '#fff')}${text(5, y + .4, .5, T.how, '#ffdfb5')}${on ? `<rect x="2.2" y="${y + .8}" width="5.6" height="1.15" rx=".575" fill="#4a3c66"/>${text(5, y + 1.54, .5, 'Try it out first', '#fff')}` : ''}`;
    };
    /** A short rest, so a tap that was meant for the last booth doesn't open the next one. */
    const breathe = ms => { rest = performance.now() + ms; setTimeout(() => { if (el.contains(svg) && !run.going && !G.won) look(); }, ms + 30); };
    function look() {
      const s = S(), h = height(); if (tall !== h) { tall = h; svg.setAttribute('viewBox', `0 0 ${W} ${tall}`); }
      scene.innerHTML = G.won ? p.four ? stub(p, G.s) : card(T, record(G.rec, p.test), G.s.nil) : run.going ? T.draw(Q(), s) : ''; veil.innerHTML = run.going || G.won ? '' : sign();
      if (G.won || !T.keys) { G.pad.innerHTML = ''; keys = null; } else if (keys !== T) {
        let n = 0; keys = T; G.pad.innerHTML = T.rows ? T.rows.map(q => `<div class="keys">${T.keys.slice(n, n += q).map(k => `<button class="key${k.length > 1 ? ' wide' : ''}">${k}</button>`).join('')}</div>`).join('') : `<div class="booth" style="--n:${T.columns}">${T.keys.map((k, i) => `<button class="key" ${k ? '' : 'style="visibility:hidden"'} ${T.names ? `aria-label="${T.names[i]}"` : ''}>${k}</button>`).join('')}</div>`;
        [...G.pad.querySelectorAll('button')].forEach((b, i) => { b.onpointerdown = () => { if (run.going) press(i); }; b.onclick = e => { if (!run.going) { if (!p.four) begin(); } else if (!e.detail) press(i); }; }); // detail 0: pressed from a keyboard
      }
    }
    function act(f) { const s = S(); if (!G.won && !s.done && !s.cool && f(s)) after(); }
    const press = i => act(s => T.key(Q(), s, i));
    function after() {
      const s = S(); if (s.try) { if (s.done || WARM[Q().test](s)) { s.done = 0; s.cool = .01; } } else if (s.done) return finish(s);
      G.live(); if (s.ph !== 'go') lit = 0; else if (!lit) lit = performance.now();
    }
    /** Write the score down, unless there isn't one yet. A fair day goes on to the next booth. */
    function finish(s) {
      const v = T.score(s), nil = !T.low && v <= 0, id = Q().test, R = G.rec, all = R && (R.tests = R.tests || {}), a = all && (all[id] = all[id] || []); if (nil) G.s.nil = 1; const beat = a && a.length && (T.low ? v < top(T, a) : v > top(T, a));
      if (a && !nil) { a.push(v); if (a.length > 50) a.splice(a.indexOf(top(T, a)) === 0 ? 1 : 0, 1); } // keeps the last 50, and always your best
      if (p.four) { G.s.got.push([nil ? null : v, beat ? 1 : 0]); if (++G.s.i < 4) { run.going = false; lit = 0; G.s.b = fresh(p.ps[G.s.i]); breathe(1200); return G.live(); } G.s.i = 3; G.s.done = 1; delete G.s.nil; } G.check();
    }
    function step(dt) {
      const s = S(), sec = Math.ceil(s.clock); if (s.cool) { s.cool += dt; if (s.cool > .8) { run.going = false; lit = 0; warmed = 1; reset(); breathe(700); G.live(); } return; }
      s.began = 1; s.clock += dt; if (T.tick(Q(), s, dt)) after(); else if (T.secs && Math.ceil(s.clock) !== sec) G.live();
    }
    const run = ZOG.live(G, step, () => { reset(); G.live(); });
    /** On a fair day a booth counts down before it opens, so there's time to read what to do. */
    function ready() { if (count || !G.alive()) return; count = 3; (function next() { if (!el.contains(svg) || G.won) return; if (!G.alive()) count = 0; if (!count) { begin(true); return look(); } ZOG.noise('tap', .5); look(); setTimeout(() => { count--; next(); }, 650); })(); }
    function begin(now) { if (G.won || run.going || performance.now() < rest) return; if (p.four && !now) return ready(); if (!run.begin()) return; if (S().began || S().try) reset(); lit = 0; G.live(); }
    /** A short try with other questions, that isn't written down. */
    function practice() { if (p.four || !run.begin()) return; const r = rng(p.seed + 77003); tq = Object.assign({ test: p.test, seed: int(r, 1e9) }, T.make(r)); put(Object.assign(fresh(tq), { try: 1 })); lit = 0; G.live(); }
    const touch = (x, y, ms) => { if (T.tap) act(s => T.tap(Q(), s, x, y, ms)); };
    svg.addEventListener('pointerdown', e => { if (!run.going || e.button > 0) return; const r = svg.getBoundingClientRect(); touch((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * T.h, lit ? e.timeStamp - lit : 0); }); // the first touch counts, not the lift, so reaction times are fair
    return { w: W, get h() { return height(); }, step, draw: look, tap: (x, y) => p.four ? y > gate() + .55 && y < gate() + 2.4 && x > 2 && x < 8 && begin() : !warmed && y > gate() + .7 && y < gate() + 2.1 && x > 2 && x < 8 ? practice() : begin(), touch, press, practice,
      spots: () => run.going && !G.won && T.spots ? T.spots(Q(), S()).map(([id, x, y, r, say]) => ({ id, x: x - r, y: y - r, w: r * 2, h: r * 2, say, go: () => touch(x, y) })) : [],
      key(k) {
        if (!run.going) { if (/^p$/i.test(k) && !G.won) { practice(); return true; } if (k !== ' ' && k !== 'Enter') return false; begin(); return true; } if (T.tap && !T.keys && !T.spots && k === ' ') { touch(5, 5, lit ? performance.now() - lit : 0); return true; }
        if (T.rows) { const i = k === ' ' ? 26 : T.keys.indexOf(k.toLowerCase()); if (i < 0) return false; press(i); return true; } if (T === TESTS.digits) { const i = k === 'Backspace' ? 9 : T.keys.indexOf(k); if (i < 0 || !k.trim()) return false; press(i); return true; }
        if (T.keys && k >= '1' && k <= String(T.keys.length)) { press(k - 1); return true; } if (T.keys && T.keys.length === 2 && /^Arrow(Left|Right)$/.test(k)) { press(k === 'ArrowLeft' ? 0 : 1); return true; } return false;
      } };
  }
});
ZOG.get('nogginfair').parts = { stub, fresh, WARM, REAL, KINDS, TESTS, TILES, LABELS, numbers, lamps, side, top, card };
}
