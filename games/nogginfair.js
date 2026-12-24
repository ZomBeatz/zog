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
const piece = (k, turn, flip, x, fill) => { const t = TILES[k], cx = t.reduce((a, c) => a + c[0], 0) / 5 + .5, cy = t.reduce((a, c) => a + c[1], 0) / 5 + .5; return `<g transform="translate(${x} 5.6) rotate(${turn}) scale(${flip ? -1 : 1} 1)">${t.map(([a, b]) => `<rect x="${((a - cx) * .92).toFixed(2)}" y="${((b - cy) * .92).toFixed(2)}" width=".92" height=".92" fill="${fill}" stroke="#fff" stroke-width=".08"/>`).join('')}</g>`; };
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
    draw(p, s) { const [k, a, b, flip] = p.list[s.i % 60], frame = x => `<ellipse cx="${x}" cy="5.3" rx="2.25" ry="2.85" fill="#e3f3fb" stroke="#e8a31a" stroke-width=".28"/>`; return frame(2.55) + frame(7.45) + `<g transform="translate(0 -.3)">${piece(k, a, 0, 2.55, '#7a55d6')}${piece(k, b, flip, 7.45, '#7a55d6')}</g>` + verdict(s, 2.1); }
  },
  lights: {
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
    name: 'Cup Trick', info: 'The chimp test', h: 10.6, unit: v => many(v, 'number'), how: 'Tap 1, 2, 3... from memory', make: () => ({}), start: () => ({ ph: 'look', t: 0, n: 4, k: 0, at: 0, lit: 3, best: 0, bad: -1 }),
    spots: (p, s) => shuffle(rng(p.seed + s.k * 7919), range(25)).slice(0, s.n),
    tick(p, s, dt) { if (s.ph !== 'mark') return false; s.t += dt; if (s.t < 1.2) return false; if (!s.lit || s.n > 24) return s.done = 1; s.k++; s.at = 0; s.bad = -1; s.ph = 'look'; return true; },
    tap(p, s, x, y) {
      const a = Math.floor((x - .5) / 1.8), b = Math.floor((y - 1.4) / 1.8); if (s.ph !== 'look' || a < 0 || b < 0 || a > 4 || b > 4) return false; const i = this.spots(p, s).indexOf(b * 5 + a); if (i < s.at) return false;
      if (i > s.at) { s.bad = i; s.lit--; s.ph = 'mark'; s.t = 0; } else if (++s.at === s.n) { s.best = s.n; s.n++; s.at = 0; s.bad = -2; s.ph = 'mark'; s.t = 0; } return true;
    },
    score: s => s.best, detail: s => s.best ? `You remembered where ${many(s.best, 'number')} were hiding.` : 'That was a tricky start. Have another go!', clock: s => s.lit === 1 ? 'Last chance' : `${s.lit} chances`,
    say: s => s.ph === 'mark' ? s.bad === -2 ? 'Perfect! One more next time.' : 'Not that one. Here\'s where they were.' : s.at ? `Now find ${s.at + 1}.` : 'Take your time. They hide once you tap 1.',
    draw(p, s) {
      if (s.bad === -2) return text(5, 6.4, 1.6, 'Yes!', GREEN); return this.spots(p, s).map((c, i) => { if (i < s.at) return ''; const x = 1.4 + c % 5 * 1.8, y = 2.3 + Math.floor(c / 5) * 1.8, cup = s.at && s.ph === 'look';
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
const record = (R, lv) => R && R.tests && R.tests[lv] || [], top = (T, a) => T.low ? Math.min(...a) : Math.max(...a);
/** The score card after a try, with your last ten as bars. */
function card(T, all) {
  const v = all[all.length - 1], old = all.slice(0, -1), best = old.length ? top(T, old) : null, last = all.slice(-10), most = Math.max(...last, 1), beat = best !== null && (T.low ? v < best : v > best);
  return `<rect x=".5" y="1.5" width="9" height="9.2" rx=".5" fill="#fff" stroke="${INK}" stroke-width=".12"/>${text(5, 3.75, Math.min(1.5, 13 / T.unit(v).length).toFixed(2), T.unit(v), PINK)}${text(5, 4.85, .62, best === null ? 'Your first score!' : beat ? 'A new personal best!' : `Your best: ${T.unit(best)}`)}${old.length ? last.map((n, i) => { const h = Math.max(.12, n / most * 3.6), x = 5 + (i - (last.length - 1) / 2) * .8 - .3; return `<rect x="${x.toFixed(2)}" y="${(9.4 - h).toFixed(2)}" width=".6" height="${h.toFixed(2)}" rx=".12" fill="${i === last.length - 1 ? PINK : '#c9b8e0'}"/>`; }).join('') + text(5, 10.2, .48, `Your last ${last.length} tries. ${T.low ? 'Shorter' : 'Taller'} is better.`, '#65557a') : text(5, 7.6, .46, 'Play again to see how you change.', '#65557a')}`;
}

ZOG.add({
  id: 'nogginfair', name: 'Noggin Fair', kind: 'Twelve brain tests', arcade: true, noTime: true, trying: true, noDaily: true, noResume: true, rev: 1, unit: 'try',
  goal: 'Twelve quick booths based on real thinking tests. Each takes about a minute and keeps your scores, so you can see how you change.',
  theme: { bg: '#fff3df', rise: '#ffdfb5', line: '#e2b57b', text: INK, dim: '#65557a', hot: PINK, ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#8fd3f0"/><path d="M0 72H120V90H0z" fill="#6cbf6a"/><path d="M26 34H94V80H26z" fill="#fff3df"/><path d="M26 58H94V80H26z" fill="#7a55d6"/><path d="M60 6L100 32H20z" fill="${PINK}"/>${range(8).map(i => `<path d="M${20 + i * 10} 32h10v7a5 5 0 0 1-10 0z" fill="${i % 2 ? '#fff' : PINK}"/>`).join('')}<path d="M60 6V1l9 3-9 3" fill="#ffc72e"/><g transform="translate(62 54) scale(9)">${DUCK(0)}</g><circle cx="106" cy="50" r="8" fill="#ffc72e"/><path d="M106 58v16" stroke="${INK}"/><circle cx="13" cy="44" r="8" fill="#e23b3b"/><path d="M13 52v22" stroke="${INK}"/>`,
  rules: ['Pick a booth. Each one is a short game based on a well-known test, and your scores stay on this device.', '<b>High Striker</b> (reaction time): tap the moment the light turns green. Your score is the middle one of five times.', '<b>Ticket Booth</b> (digit span): remember a number and type it back. It gets one digit longer until you miss twice in a row.', '<b>Balloon Pop</b> (trail making): pop balloons in order, first 1, 2, 3, then 1, A, 2, B. Faster is better.', '<b>Paint Booth</b> (Stroop test): say what color the paint is, not what the word says. 30 seconds.',
    '<b>Hook a Duck</b> (go or no-go): tap every duck, but leave the ones in top hats.', '<b>Mirror Maze</b> (mental rotation): is it the same shape turned around, or a mirror image? 45 seconds.', '<b>Light Board</b> (visual memory): remember which lights were on. Three misses use up a chance, and you have three chances.', '<b>Bullseye</b> (aim): hit 30 targets. Your score is the average time for each one.', '<b>Guest List</b> (verbal memory): say if each word is new or one you\'ve already seen. Three mistakes and it\'s over.', '<b>Cup Trick</b> (the chimp test): find where the numbers are, then tap 1 and they all hide. Tap the rest in order.', '<b>Sign Painter</b> (typing): type the sentence. Only the right letter moves you on.', '<b>Copycat</b> (sequence memory): copy the lights in order. It gets one longer each time, and one slip ends it.',
    'In Paint Booth and Mirror Maze, a wrong answer takes away a point, so guessing doesn\'t help.', 'Compare your scores with your own, not with other people\'s. Phones differ, and so do days: sleep and noise matter.', 'These are for fun. They can\'t diagnose anything, so talk to a doctor if you\'re worried about your memory or thinking.', 'If you leave in the middle, that try starts again.'],
  levels: Object.fromEntries(Object.entries(TESTS).map(([k, T]) => [k, { name: T.name, info: T.info, solo: true, best: (n, R) => record(R, k).length ? 'best ' + T.unit(top(T, record(R, k))) : '' }])),
  make: async (r, level) => Object.assign({ test: level, seed: int(r, 1e9) }, TESTS[level].make(r)), start: p => Object.assign(TESTS[p.test].start(), { clock: 0, done: 0 }), won: (p, s) => !!s.done, lost: () => false,
  clock: (p, s) => s.done ? '' : TESTS[p.test].clock(s), extra: (p, s) => TESTS[p.test].detail(s), status: (p, s) => TESTS[p.test].say(s),
  view(G) {
    const { p, el } = G, T = TESTS[p.test]; let lit = 0, tall = 0;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${T.h}"><g class="scene"></g>${AWNING}<g class="veil"></g></svg>`; const svg = el.firstChild, scene = el.querySelector('.scene'), veil = el.querySelector('.veil');
    const height = () => G.won ? 11 : T.h;
    function look() {
      const s = G.s; if (tall !== height()) { tall = height(); svg.setAttribute('viewBox', `0 0 ${W} ${tall}`); }
      scene.innerHTML = G.won ? card(T, record(G.rec, p.test)) : run.going ? T.draw(p, s) : ''; veil.innerHTML = run.going || G.won ? '' : `<rect y="${T.h / 2 - 1.2}" width="${W}" height="2.8" fill="${INK}"/>${text(5, T.h / 2 + .05, .95, 'Tap to start', '#fff')}${text(5, T.h / 2 + .95, .5, T.how, '#ffdfb5')}`;
      if (G.won) G.pad.innerHTML = ''; else if (T.keys && !G.pad.firstChild) {
        let n = 0; G.pad.innerHTML = T.rows ? T.rows.map(q => `<div class="keys">${T.keys.slice(n, n += q).map(k => `<button class="key${k.length > 1 ? ' wide' : ''}">${k}</button>`).join('')}</div>`).join('') : `<div class="booth" style="--n:${T.columns}">${T.keys.map((k, i) => `<button class="key" ${k ? '' : 'style="visibility:hidden"'} ${T.names ? `aria-label="${T.names[i]}"` : ''}>${k}</button>`).join('')}</div>`;
        [...G.pad.querySelectorAll('button')].forEach((b, i) => { b.onpointerdown = () => { if (run.going) act(() => T.key(p, G.s, i)); }; b.onclick = e => { if (!run.going) begin(); else if (!e.detail) act(() => T.key(p, G.s, i)); }; }); // detail 0: pressed from a keyboard
      }
    }
    function act(f) { if (!G.won && !G.s.done && f()) after(); }
    function after() {
      const s = G.s; if (s.done && G.rec) { const all = G.rec.tests = G.rec.tests || {}, a = all[p.test] = all[p.test] || []; a.push(T.score(s)); if (a.length > 50) a.splice(a.indexOf(top(T, a)) === 0 ? 1 : 0, 1); } // keeps the last 50, and always your best
      if (s.done) return G.check(); G.live(); if (s.ph !== 'go') lit = 0; else if (!lit) lit = performance.now();
    }
    function step(dt) { const s = G.s, sec = Math.ceil(s.clock); s.began = 1; s.clock += dt; if (T.tick(p, s, dt)) after(); else if (T.secs && Math.ceil(s.clock) !== sec) G.live(); }
    const run = ZOG.live(G, step, () => { G.s = G.g.start(p); G.live(); });
    function begin() { if (!run.begin()) return; if (G.s.began) G.s = G.g.start(p); lit = 0; G.live(); }
    const touch = (x, y, ms) => { if (T.tap) act(() => T.tap(p, G.s, x, y, ms)); };
    svg.addEventListener('pointerdown', e => { if (!run.going || e.button > 0) return; const r = svg.getBoundingClientRect(); touch((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * T.h, lit ? e.timeStamp - lit : 0); }); // the first touch counts, not the lift, so reaction times are fair
    return { w: W, get h() { return height(); }, step, draw: look, tap: begin, touch, press: i => act(() => T.key(p, G.s, i)),
      key(k) { if (!run.going) { if (k !== ' ' && k !== 'Enter') return false; begin(); return true; } if (T.tap && !T.keys && k === ' ') { touch(5, 5, lit ? performance.now() - lit : 0); return true; } if (T.rows) { const i = k === ' ' ? 26 : T.keys.indexOf(k.toLowerCase()); if (i < 0) return false; act(() => T.key(p, G.s, i)); return true; } if (T === TESTS.digits) { const i = k === 'Backspace' ? 9 : T.keys.indexOf(k); if (i < 0 || !k.trim()) return false; act(() => T.key(p, G.s, i)); return true; } return false; } };
  }
});
ZOG.get('nogginfair').parts = { TESTS, TILES, LABELS, numbers, lamps, side, top, card };
}
