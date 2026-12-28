/* Belltoll: the bells play a tune. Play it back, forwards or backwards, as the tunes get longer. */
{
const { rng, int, range, many } = ZOG, W = 10, H = 12.6;
/* rounds = tune lengths, minus means backwards; pace = seconds per bell */
const LV = {
  easy:   { bells: 4, rounds: [2, 3, 3, 4, 4, 5], pace: .8, lives: 3 },
  medium: { bells: 6, rounds: [3, 4, 4, 5, -3, 5], pace: .75, lives: 3 },
  hard:   { bells: 7, rounds: [4, -4, 5, -4, 6, -5], pace: .7, lives: 4 },
  expert: { bells: 9, rounds: [5, -4, 6, -5, 6, -6], pace: .65, lives: 4 }
};
const ENDLESS = 'endless', LEAD = .6, REST = 1.5, SLOW = 1.6, OOPS = 1.5, ROWS = { 4: [2, 2], 6: [2, 2, 2], 7: [2, 3, 2], 9: [3, 3, 3] };
function tune(r, bells, len) { const a = []; while (a.length < len) { const b = int(r, bells); if (b !== a[a.length - 1] && !(a.length > 2 && b === a[a.length - 2] && a[a.length - 1] === a[a.length - 3])) a.push(b); } return a; }
const climb = i => i % 2 ? -(2 + Math.floor((i + 1) / 2)) : 3 + Math.floor(i / 2); // 3, 3 back, 4, 4 back...
const roundOf = (p, i) => { if (!p.endless) return p.rounds[Math.min(i, p.rounds.length - 1)]; const n = climb(i); return { seq: tune(rng(p.seed + i * 7919), p.bells, Math.abs(n)), back: n < 0 }; };
/* State: i = round, ph = what's going on (play, turn, rest, oops), t = seconds into it, at = bells you've played back, lit = small bells left, got = tunes finished. */
const start = p => ({ i: 0, ph: 'play', t: 0, at: 0, lit: p.lives, got: 0 });
const done = (p, s) => s.lit <= 0 || !p.endless && s.i >= p.rounds.length;
const next = (q, s) => q.back ? q.seq[q.seq.length - 1 - s.at] : q.seq[s.at];
/** Which bell of the tune is ringing, or -1. */
const note = (p, q, s) => s.ph === 'play' && s.t >= LEAD ? Math.min(q.seq.length, Math.floor((s.t - LEAD) / p.pace)) : -1;
/** You rang a bell. 1 = right, -1 = wrong, 0 = not your turn. */
function press(p, s, q, b) {
  if (s.ph !== 'turn' || done(p, s)) return 0;
  if (b !== next(q, s)) { s.lit--; s.ph = 'oops'; s.t = 0; return -1; }
  s.at++; if (s.at === q.seq.length) { s.got++; s.ph = 'rest'; s.t = 0; } return 1;
}
/** Move time along. Returns true when something new starts. */
function tick(p, s, q, dt) {
  if (done(p, s) || s.ph === 'turn') return false; s.t += dt;
  if (s.ph === 'play' && s.t >= LEAD + p.pace * q.seq.length) { s.ph = 'turn'; s.t = 0; s.at = 0; return true; }
  if (s.ph === 'oops' && s.t >= OOPS) { s.ph = 'play'; s.t = 0; s.at = 0; return true; } // the same tune again
  if (s.ph === 'rest' && s.t >= REST) { s.i++; s.ph = 'play'; s.t = 0; s.at = 0; return true; } return false;
}
async function make(r, level) {
  if (level === ENDLESS) return { endless: 1, seed: int(r, 1e9), bells: 7, pace: .7, lives: 3 };
  const L = LV[level]; return { bells: L.bells, pace: L.pace, lives: L.lives, rounds: L.rounds.map(n => ({ seq: tune(r, L.bells, Math.abs(n)), back: n < 0 })) };
}

/* Sound: a struck bell is a few tones that fade at different speeds. */
const NOTES = ['G', 'A', 'C', 'D', 'E', 'G', 'A', 'C', 'D'], TONES = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66], Bell = {
  ctx: null, wake() { try { const C = window.AudioContext || window.webkitAudioContext; if (C && !this.ctx) this.ctx = new C(); if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); } catch (e) { /* no sound here */ } },
  ring(f, long = 1.3, parts = [[1, .2], [2, .11], [2.76, .06], [5.4, .025]]) {
    const c = this.ctx; if (!c || ZOG.quiet()) return; const now = c.currentTime;
    parts.forEach(([m, v], i) => { const o = c.createOscillator(), g = c.createGain(), end = now + long / (1 + i * .7); o.frequency.value = f * m; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(v, now + .006); g.gain.exponentialRampToValueAtTime(.0004, end); o.connect(g); g.connect(c.destination); o.start(now); o.stop(end); });
  }, thud() { this.ring(98, .35, [[1, .3], [1.5, .15]]); }
};
const COLORS = ['#e0483e', '#f08a24', '#e8b90f', '#5aa637', '#159a86', '#2f7de0', '#6a55d6', '#b04ac2', '#e0609c'];
const BELL = c => `<path d="M0-.78a.14.14 0 0 1 .14.14v.1C.5-.46.58-.1.6.22.62.4.72.5.8.6H-.8C-.72.5-.62.4-.6.22-.58-.1-.5-.46-.14-.54v-.1A.14.14 0 0 1 0-.78z" fill="${c}"/><path d="M-.36.2C-.36-.1-.3-.28-.16-.38" fill="none" stroke="#fff" stroke-width=".1" stroke-linecap="round" opacity=".6"/><path d="M-.18.62a.18.18 0 0 0 .36 0z" fill="#10304a"/>`;
const spots = n => { const R = ROWS[n], out = []; R.forEach((k, y) => range(k).forEach(x => out.push([5 + (x - (k - 1) / 2) * (k > 2 ? 2.75 : 3.6), 6.4 + (y - (R.length - 1) / 2) * (R.length > 2 ? 2.4 : 3.3), R.length > 2 ? 1.12 + y * .04 : 1.4 + y * .1]))); return out; };

ZOG.add({
  id: 'belltoll', name: 'Belltoll', kind: 'Copy the tune', arcade: true, noTime: true, rev: 1, unit: 'tower',
  goal: 'Watch and listen as the bells play a tune, then play it back. Some tunes have to be played backwards.',
  theme: { bg: '#a9d6f5', rise: '#d6edfc', line: '#79b2da', text: '#10304a', dim: '#345872', hot: '#b93a0c', ink: '#ffffff' },
  art: `<rect width="120" height="90" fill="#8cc4ec"/><path d="M22 90V30L60 4l38 26v60z" fill="#8a94a3"/><path d="M14 34L60 2l46 32z" fill="#5a4a68"/><path d="M32 90V52a28 28 0 0 1 56 0v38z" fill="#2c3a52"/><circle cx="60" cy="58" r="21" fill="#fff3a0"/><g transform="translate(60 60) scale(17)">${BELL('#e8b90f')}</g><g transform="translate(41 82) scale(9)">${BELL('#e0483e')}</g><g transform="translate(79 82) scale(9)">${BELL('#2f7de0')}</g>`,
  keys: 'Number keys ring the bells.',
  rules: ['The bells ring one at a time. Watch and listen.', 'When the sign says <b>Your turn</b>, tap the bells in the same order.', 'When the sign says <b>Backwards</b>, start with the last bell you heard and work back to the first.', 'A wrong bell costs you one of the small bells at the bottom, then you\'ll hear the same tune again.', 'There\'s no rush once it\'s your turn.', '<b>Long Toll</b> never ends. Tunes keep getting longer until your three small bells are gone.', 'Tip: hear the tune in groups of two or three, or trace the shape it makes.', 'After each tune, a line shows the shape it made. It starts at the ring and ends at the arrow.', '<b>Slower tunes</b> leaves more time between the bells, and <b>Note names</b> writes the name of its note on every bell.', 'You can play with the sound off, since each bell also lights up.'],
  options: [{ key: 'sound', label: 'Bell sounds', def: true }, { key: 'slow', label: 'Slower tunes', def: false }, { key: 'names', label: 'Note names', def: false }],
  levels: { easy: { name: 'Easy', info: '4 bells, up to 5 in a tune' }, medium: { name: 'Medium', info: '6 bells, one tune backwards' }, hard: { name: 'Hard', info: '7 bells, half backwards' }, expert: { name: 'Expert', info: '9 bells, long tunes' }, [ENDLESS]: { name: 'Long Toll', info: 'Endless, 3 mistakes', best: n => `best: ${n} bells` } },
  make, start, won: (p, s) => p.endless ? s.lit <= 0 : s.lit > 0 && s.i >= p.rounds.length, clock: (p, s) => p.endless ? `Tune ${s.i + 1}` : `${Math.min(p.rounds.length, s.i + 1)} of ${p.rounds.length}`,
  lost: (p, s) => !p.endless && s.lit <= 0 && `That was your last small bell, on tune ${s.i + 1} of ${p.rounds.length}. The next one was the bell that's lit.`,
  rate: (p, s) => p.endless ? 0 : [s.lit === p.lives ? 3 : p.lives - s.lit < 2 ? 2 : 1, 'Not one wrong bell gets you all three stars.'],
  miles: (p, s) => p.endless && [s.got, [3, 5, 7, 9, 11, 13], n => `after ${n} tunes`],
  extra: (p, s) => p.endless ? s.got ? `You finished ${many(s.got, 'tune')}.` : 'That one got away. Try again!' : s.lit === p.lives ? 'Perfect! Not one wrong bell.' : `You played every tune, with ${many(p.lives - s.lit, 'wrong bell')}.`,
  status(p, s) {
    const q = roundOf(p, s.i), n = q.seq.length;
    return s.ph === 'play' ? q.back ? `Listen to ${n} bells. You'll play them backwards. ${many(s.lit, 'chance')} left.` : `Listen to ${n} bells. ${many(s.lit, 'chance')} left.` : s.ph === 'turn' ? q.back ? 'Now backwards. Start with the last bell.' : 'Your turn. Start with the first bell.' : s.ph === 'rest' ? 'That\'s it!' : 'It was the lit one. Listen again.';
  },
  view(G) {
    const { el } = G, p = G.opt('slow') ? { ...G.p, pace: G.p.pace * SLOW } : G.p, at = spots(p.bells), still = matchMedia('(prefers-reduced-motion:reduce)').matches; let q = null, on = -1, of = null, heard = -1, mine = -1, glow = 0, shown = '', keys = ZOG.mouse();
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><path d="M.1 2.3L5 .1 9.9 2.3z" fill="#5a4a68"/><path d="M.6 2.3H9.4V${H}H.6z" fill="#8a94a3"/><path d="M1 10.1V3.9Q1 2.7 5 2.7T9 3.9V10.1z" fill="#2c3a52"/>${at.map(([x, y, k], i) => `<g class="bell" transform="translate(${x} ${y}) scale(${k})"><circle r="1.05" fill="none"/><g>${BELL(COLORS[i])}</g></g>`).join('')}<g class="shape"></g><g class="tags"></g><g class="sign"></g><g class="pips"></g><g class="lives"></g><g class="veil"></g></svg>`;
    const $ = c => el.querySelector(c), bells = [...el.querySelectorAll('.bell')], sign = $('.sign'), pips = $('.pips'), lives = $('.lives'), veil = $('.veil'), shape = $('.shape'), tags = $('.tags'), names = G.opt('names');
    /* What's written on the bells: the note, and the key that rings it once there's a keyboard in play. */
    const label = () => { tags.innerHTML = at.map(([x, y, k], i) => (names ? `<text x="${x}" y="${(y + k * .4).toFixed(2)}" font-size="${(k * .62).toFixed(2)}" font-weight="800" text-anchor="middle" fill="#fff" stroke="#10304a" stroke-width=".13" paint-order="stroke">${NOTES[p.bells - 1 - i]}</text>` : '') + (keys ? `<circle cx="${(x - k * .82).toFixed(2)}" cy="${(y - k * .5).toFixed(2)}" r=".34" fill="#10304a" stroke="#fff" stroke-width=".06"/><text x="${(x - k * .82).toFixed(2)}" y="${(y - k * .5 + .17).toFixed(2)}" font-size=".48" font-weight="700" text-anchor="middle" fill="#fff">${i + 1}</text>` : '')).join(''); }; label();
    /** The tune as a line from bell to bell, a little bent so that ways there and back stay apart. */
    const trail = () => {
      const P = q.seq.map(b => at[b]), k = p.bells > 6 ? .36 : .44; let d = ''; P.forEach(([x, y], i) => { if (!i) { d = `M${x.toFixed(2)} ${y.toFixed(2)}`; return; } const [a, b] = P[i - 1], l = Math.hypot(x - a, y - b), nx = (b - y) / l * .55, ny = (x - a) / l * .55, end = i === P.length - 1 ? 1 - .3 / l : 1; d += `Q${((a + x) / 2 + nx).toFixed(2)} ${((b + y) / 2 + ny).toFixed(2)} ${(a + (x - a) * end).toFixed(2)} ${(b + (y - b) * end).toFixed(2)}`; });
      const [x, y] = P[P.length - 1], [a, b] = P[P.length - 2], l = Math.hypot(x - a, y - b), t = Math.atan2(y - (a === undefined ? 0 : (b + y) / 2 + (x - a) / l * .55), x - ((a + x) / 2 + (b - y) / l * .55)) * 180 / Math.PI, line = (w, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" pathLength="1"${still ? '' : ' class="drawn"'}/>`;
      return line(.34, '#10304a') + line(.18, '#fff3a0') + `<circle cx="${P[0][0]}" cy="${P[0][1]}" r="${k}" fill="none" stroke="#10304a" stroke-width=".28"/><circle cx="${P[0][0]}" cy="${P[0][1]}" r="${k}" fill="none" stroke="#fff3a0" stroke-width=".15"/><path transform="translate(${x} ${y}) rotate(${t.toFixed(1)})" d="M.12 0L-.5-.42V.42z" fill="#fff3a0" stroke="#10304a" stroke-width=".1" stroke-linejoin="round"/>`;
    };    const load = () => { if (G.s === of && G.s.i === on) return; of = G.s; on = G.s.i; q = roundOf(p, on); heard = -1; mine = -1; shown = ''; };
    function sound(b) { if (G.opt('sound')) Bell.ring(TONES[p.bells - 1 - b]); if (!still && bells[b].lastChild.animate) bells[b].lastChild.animate([{ transform: 'none' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], 420); }
    function look() {
      load(); const s = G.s, n = note(p, q, s), ringing = run.going && n >= 0 && n < q.seq.length && s.t - LEAD - n * p.pace < p.pace * .66 ? q.seq[n] : -1, lit = s.ph === 'oops' || s.lit <= 0 ? next(q, s) : glow > 0 ? mine : ringing;
      const k = [s.ph, s.at, s.lit, lit, run.going, G.won, on].join('|'); if (k === shown) return; shown = k;
      bells.forEach((g, i) => { g.firstChild.setAttribute('fill', i === lit ? '#fff3a0' : 'none'); g.lastChild.setAttribute('opacity', i === lit || s.ph === 'turn' ? 1 : .5); });
      const text = G.won ? s.lit > 0 ? 'Well played' : 'The end' : s.ph === 'turn' ? q.back ? 'Backwards' : 'Your turn' : s.ph === 'rest' ? 'Yes!' : s.ph === 'oops' ? 'Not that one' : 'Listen', hot = s.ph === 'turn' && !G.won;
      sign.innerHTML = `<rect x="2.1" y=".9" width="5.8" height="1.25" rx=".3" fill="${hot ? '#b93a0c' : '#fff'}"/><text x="5" y="1.8" font-size=".82" font-weight="800" text-anchor="middle" fill="${hot ? '#fff' : '#10304a'}">${text}</text>`;
      const len = q.seq.length, w = Math.min(.75, 8 / len); pips.innerHTML = range(len).map(i => { const full = s.ph === 'rest' || G.won && s.lit > 0 || (q.back ? i >= len - s.at : i < s.at); return `<circle cx="${(5 + (i - (len - 1) / 2) * w).toFixed(2)}" cy="10.7" r="${(w * .34).toFixed(2)}" fill="${full ? '#fff3a0' : '#5d6878'}"/>`; }).join('');
      lives.innerHTML = range(p.lives).map(i => `<g transform="translate(${5 + (i - (p.lives - 1) / 2) * 1.05} 11.85) scale(.46)" ${i < s.lit ? '' : 'opacity=".35"'}>${BELL(i < s.lit ? '#ffcf33' : '#10304a')}</g>`).join('');
      const draws = s.ph === 'rest' || G.won && s.lit > 0; if (!draws) shape.innerHTML = ''; else if (!shape.firstChild) shape.innerHTML = trail();
      veil.innerHTML = run.going || G.won || s.ph === 'turn' ? '' : ZOG.veil(W, 4.8, s.i || s.lit < p.lives ? 'Tap to go on' : 'Tap to start', q.back ? 'Backwards' : `${len} bells`, '#10304a', '#fff', '#d6edfc');
    }
    function step(dt) {
      load(); const s = G.s; glow = Math.max(0, glow - dt); const fresh = tick(p, s, q, dt);
      if (fresh) { if (G.g.won(p, s)) return G.check(); heard = -1; load(); G.live(); }
      const n = note(p, q, s); if (n > heard && n < q.seq.length) { heard = n; sound(q.seq[n]); } look();
    }
    const run = ZOG.live(G, step, () => look());
    function begin() { const s = G.s; if (!run.begin()) return; Bell.wake(); if (s.ph === 'play' || s.ph === 'oops') { s.ph = 'play'; s.t = 0; s.at = 0; heard = -1; } G.live(); }
    function ring(b) {
      if (!run.going) { const was = G.s.ph; begin(); if (was !== 'turn') return; } if (b < 0) return; load(); const v = press(p, G.s, q, b); if (!v) return;
      if (v > 0) { mine = b; glow = .28; sound(b); } else { glow = 0; if (G.opt('sound')) Bell.thud(); ZOG.shake(el); }
      if (p.endless && v > 0 && G.s.ph === 'rest' && G.rec) G.rec.peak = Math.max(G.rec.peak || 0, q.seq.length); if (G.s.lit <= 0) return G.check(); G.live();
    }
    return { w: W, h: H, step, draw() { shown = ''; look(); }, q: () => q, at, ring,
      tap(x, y) { let best = -1, d = 2.6; at.forEach(([a, b], i) => { const e = (a - x) * (a - x) + (b - y) * (b - y); if (e < d) { d = e; best = i; } }); ring(best); },
      key(k) { if (k >= '1' && k <= String(p.bells)) { if (!keys) { keys = true; label(); } ring(+k - 1); return true; } if (k !== ' ' && k !== 'Enter' || run.going) return false; begin(); return true; } };
  }
});
ZOG.get('belltoll').parts = { tune, climb, roundOf, next, press, tick, done, LV, ROWS };
}
