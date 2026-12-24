/* Hauntback: a dual n-back. A ghost shows up in one of nine windows while a voice calls a letter. Catch every call that's the same as the one N calls ago. */
{
const { rng, int, pick, shuffle, range } = ZOG;
const LETTERS = 'CHKLQRST', SPOOKY = ['Owl', 'Bell', 'Wolf', 'Knock', 'Cat', 'Crow', 'Chains', 'Organ'];
/* n = how many calls back, beats = calls that count, hits = matches in each stream, gap = seconds between calls, lure = how often a call is a near miss, candles = mistakes you can make, plus one.
   There are always more matches than candles in each stream, so nobody gets through by ignoring the windows or the letters. */
const LV = {
  easy:   { n: 1, beats: 20, hits: 6, gap: 3, lure: 0, candles: 5 },
  medium: { n: 2, beats: 22, hits: 7, gap: 3.4, lure: 0, candles: 6 },
  hard:   { n: 2, beats: 24, hits: 7, gap: 2.6, lure: .15, candles: 6 },
  expert: { n: 3, beats: 24, hits: 8, gap: 3.2, lure: .08, candles: 7 }
};
const NIGHT = 'night', TRAIN = 'train', WIN = 0, SAY = 1, MOST = 9;
/** A run of calls with exactly `hits` matches n apart. Near misses are matches one call too early or too late. */
function stream(r, total, n, hits, kinds, lure) {
  const at = new Set(shuffle(r, range(total - n)).slice(0, hits).map(i => i + n)), a = [];
  for (let i = 0; i < total; i++) {
    const back = i >= n ? a[i - n] : -1; if (at.has(i)) { a.push(back); continue; }
    const near = [a[i - n - 1], a[i - n + 1]].filter((v, k) => v !== undefined && v !== back && (k === 0 || n > 1)), can = range(kinds).filter(v => v !== back && !near.includes(v));
    a.push(near.length && r() < lure ? pick(r, near) : pick(r, can));
  }
  return a;
}
const same = (s, k, i) => i >= s.n && s.seq[k][i] === s.seq[k][i - s.n];
/** Both streams, with a few calls where the window and the letter match at once. */
function calls(r, L) {
  const total = L.beats + L.n; for (;;) {
    const seq = [stream(r, total, L.n, L.hits, 9, L.lure), stream(r, total, L.n, L.hits, 8, L.lure)], q = { n: L.n, seq }, both = range(total).filter(i => same(q, 0, i) && same(q, 1, i)).length;
    if (both > 0 && both < 5) return seq;
  }
}
const LANDS = ['Creaky Porch', 'Dusty Hall', 'Cold Cellar', 'Rattling Attic', 'Foggy Garden', 'Crooked Tower'];
const landName = c => LANDS[c % 6] + (c > 5 ? ' ' + (Math.floor(c / 6) + 1) : '');
const NEWS = { 1: 'Watch the ghost. Tap Window when it\'s in the same window as last time.', 2: 'Now listen. Tap Sound when you hear the same thing as last time.', 3: 'Both at once! Tap Window, Sound, or both.', 4: 'New: 2 back. Tap when the window is the same as 2 calls ago.', 6: 'Sounds, 2 back. Say the last two to yourself as you go.', 10: 'Boss! The Banshee calls faster and faster.', 11: 'The real thing: windows and sounds, both 2 back. Take it slow.' };
/** The Long Night: endless rounds made by the game. Every ten stages is a new part of the house, and its last stage has the Banshee. */
function night(num) {
  const land = Math.floor((num - 1) / 10), k = (num - 1) % 10, boss = k === 9; let n, use, gap, lure = 0;
  if (num < 21) [n, use, gap] = [[1, 'w', 3], [1, 's', 3], [1, 'b', 3.4], [2, 'w', 3], [1, 'b', 2.8], [2, 's', 3.2], [1, 'b', 2.6], [2, 'w', 2.7], [2, 's', 2.8], [1, 'b', 2.7], [2, 'b', 3.7], [2, 'w', 2.6], [2, 'b', 3.6], [2, 's', 2.6], [2, 'b', 3.4], [3, 'w', 3.2], [2, 'b', 3.3], [3, 's', 3.3], [2, 'b', 3.2], [2, 'b', 3.2]][num - 1];
  else { // stretches of 30 that start slow and speed up. From stage 81 on they stay about as hard: 4 back at once is as far as most people ever get
    const q = (num - 21) % 30 / 30, deep = num > 80 && (boss || k === 4); use = boss || k % 2 === 0 ? 'b' : k % 4 === 1 ? 'w' : 's'; n = (num < 51 ? 2 : 3) + (deep ? 1 : 0) + (use !== 'b' ? 1 : 0);
    gap = +(3.7 - q * .9 + (deep ? .3 : 0)).toFixed(2); lure = +(.05 + q * .2).toFixed(2);
  }
  const both = use === 'b', extra = n > 3 ? 2 : n > 2 ? 1 : 0, candles = both ? 5 + extra : 3 + (n > 2 ? 1 : 0);
  return { n, use: [use !== 's' ? 1 : 0, use !== 'w' ? 1 : 0], gap, lure, candles, hits: candles + 3, beats: num < 3 ? 16 : both ? 21 + extra * 2 : 18 + extra, rush: boss ? .72 : 1, boss, land: land % 6 };
}
const KIT = [['Spare candle', 'One more mistake allowed each night', 3, 2], ['Slow clock', '4% more time between calls', 5, 1], ['Rekindle', 'Catch 8 in a row to relight a candle, then 7, then 6', 3, 2]];
/* State: n and seq = this round's calls, i = the call you're on, t = seconds into it, on = what you've tapped, lit = candles left, bad = mistakes, got = matches caught, run = catches in a row, from = calls before this don't count (they're repeated after a pause), kit = your upgrades. */
function start(p, R) {
  const kit = KIT.map((_, i) => p.stage && R && R.kit && R.kit[i] || 0), n = p.train ? Math.max(1, Math.min(MOST, R && R.n || 2)) : p.n;
  return { n, seq: p.train ? calls(rng(p.seed + n * 7919), { n, beats: 20, hits: 6, lure: .1 }) : p.seq, i: -1, t: 0, on: [0, 0], lit: p.train ? 99 : p.candles + kit[0], bad: 0, got: 0, run: 0, from: 0, kit };
}
const total = s => s.seq[0].length, over = (p, s) => s.lit <= 0 || s.i >= total(s), won = (p, s) => s.lit > 0 && s.i >= total(s);
const gapOf = (p, s) => p.gap * (1 + .04 * s.kit[1]) * (1 - (1 - (p.rush || 1)) * Math.max(0, s.i) / total(s));
const counts = (p, s, k) => p.use[k] && s.i >= s.n && s.i >= s.from && s.i < total(s);
function mistake(s) { s.bad++; s.run = 0; s.lit--; }
/** You tapped Window (0) or Sound (1). Returns 1 for a catch, -1 for a mistake, 0 if it doesn't count. */
function press(p, s, k) {
  if (over(p, s) || !counts(p, s, k) || s.on[k] || s.t < .2) return 0; s.on[k] = 1; // nobody reacts in under a fifth of a second: that tap was for the call before
  if (!same(s, k, s.i)) { mistake(s); return -1; }
  s.got++; s.run++; if (s.kit[2] && s.run >= 9 - s.kit[2]) { s.run = 0; if (s.lit < p.candles + s.kit[0]) s.lit++; } return 1;
}
/** Move time along. Returns what happened: ['miss', stream] or ['call', number]. */
function tick(p, s, dt) {
  const out = []; if (over(p, s)) return out; s.t += dt;
  if (s.i < 0 ? s.t < .8 : s.t < gapOf(p, s)) return out;
  for (const k of [0, 1]) if (s.lit > 0 && counts(p, s, k) && !s.on[k] && same(s, k, s.i)) { mistake(s); out.push(['miss', k]); }
  if (s.lit <= 0) return out; s.i++; s.t = 0; s.on = [0, 0]; if (s.i < total(s)) out.push(['call', s.i]); return out;
}
/** Coming back after a pause: go through the last N calls again, without scoring them, so it's fair to carry on. */
function recap(p, s) { if (s.i < 0 || over(p, s)) return; s.from = Math.max(s.from, s.i + (s.on[0] || s.on[1] ? 1 : 0)); s.i = Math.max(-1, s.i - s.n - 1); s.t = s.i < 0 ? 0 : Math.max(0, gapOf(p, s) - .8); s.on = [0, 0]; }
const score = s => Math.round(100 * s.got / Math.max(1, s.got + s.bad));
const nextN = s => Math.max(1, Math.min(MOST, s.n + (score(s) >= 80 ? 1 : score(s) < 50 ? -1 : 0)));

async function make(r, level, breathe, num) {
  if (level === TRAIN) return { train: 1, seed: int(r, 1e9), use: [1, 1], gap: 3, candles: 0, land: int(r, 6) };
  const L = level === NIGHT ? night(num) : Object.assign({ use: [1, 1], land: int(r, 6) }, LV[level]), p = { n: L.n, use: L.use, seq: calls(r, L), gap: L.gap, rush: L.rush || 1, candles: L.candles, hits: L.hits, par: L.n > 1 ? 2 : 1, land: L.land };
  if (level === NIGHT) { p.stage = num; p.boss = L.boss; p.tip = NEWS[num] || ''; } return p;
}

/* ---------- Sound: the device's own voice when there is one, otherwise eight sounds made right here ---------- */
const RATE = 22050;
/** One of the eight spooky sounds, worked out sample by sample. */
function spooky(i) {
  const n = Math.round(RATE * .9), a = new Float32Array(n), r = rng(77 + i), P = 2 * Math.PI, env = (t, at, up, len) => t < at || t > at + len ? 0 : Math.min(1, (t - at) / up) * Math.min(1, (at + len - t) / (len * .4)); let ph = 0, lp = 0;
  const pings = range(11).map(q => [q * .07 + r() * .03, 2300 + r() * 2600]);
  for (let q = 0; q < n; q++) {
    const t = q / RATE, noise = r() * 2 - 1; let v = 0; lp += (noise - lp) * .12;
    if (i === 0) { const e = env(t, 0, .04, .2) + env(t, .3, .05, .5), f = 350 - 40 * t; ph += f / RATE; v = e * (Math.sin(P * ph) + .18 * Math.sin(2 * P * ph) + lp * .35); }
    else if (i === 1) [1, 2, 2.76, 5.4].forEach((m, k) => { v += Math.sin(P * 660 * m * t) * Math.exp(-t * (3 + k * 2.5)) / (k + 1.2); });
    else if (i === 2) { const f = t < .35 ? 290 + 900 * t : t < .6 ? 605 : 605 - 700 * (t - .6); ph += f * (1 + .012 * Math.sin(P * 6 * t)) / RATE; v = env(t, 0, .12, .9) * (Math.sin(P * ph) + .5 * Math.sin(2 * P * ph) + .25 * Math.sin(3 * P * ph)); }
    else if (i === 3) for (const at of [0, .22, .44]) { const u = t - at; if (u >= 0) v += Math.exp(-u * 34) * (Math.sin(P * 118 * u) * 1.5 + noise * .5 * Math.exp(-u * 90)); }
    else if (i === 4) { const f = 480 + 260 * Math.sin(Math.PI * Math.min(1, t / .75)), form = 900 + 1500 * Math.sin(Math.PI * Math.min(1, t / .6)); ph += f / RATE; for (let h = 1; h < 8; h++) v += Math.sin(P * ph * h) / (1 + ((f * h - form) / 420) * ((f * h - form) / 420)); v *= env(t, 0, .07, .8); }
    else if (i === 5) { const e = env(t, 0, .02, .28) + env(t, .4, .02, .32), f = 430 - 120 * (t % .4); ph += f / RATE; v = e * ((ph % 1) * 2 - 1 + noise * .5) * (.55 + .45 * Math.sin(P * 72 * t)); }
    else if (i === 6) for (const [at, f] of pings) { const u = t - at; if (u >= 0 && u < .12) v += Math.exp(-u * 55) * (Math.sin(P * f * u) + .6 * Math.sin(P * f * 1.51 * u)); }
    else for (const f of [110, 220, 261.6, 329.6]) v += env(t, 0, .05, .9) * (Math.sin(P * f * t) + .5 * Math.sin(P * f * 2 * t) + .3 * Math.sin(P * f * 3 * t)) / 3;
    a[q] = v;
  }
  let power = 0, top = 0; for (const v of a) { power += v * v; top = Math.max(top, Math.abs(v)); } const k = Math.min(.95 / top, .2 / Math.sqrt(power / n)); // all about as loud as each other
  return a.map(v => v * k);
}
const Sound = {
  ctx: null, bank: [],
  /** An English voice that's stored on this device, or null. */
  voice() { try { const V = window.speechSynthesis && speechSynthesis.getVoices() || []; return V.find(v => v.localService && v.default && /^en/i.test(v.lang)) || V.find(v => v.localService && /^en[-_]US/i.test(v.lang)) || V.find(v => v.localService && /^en/i.test(v.lang)) || null; } catch (e) { return null; } },
  app: () => window.ZogApp && window.ZogApp.voice ? window.ZogApp.voice() : -1, // 1 ready, 0 still waking up, -1 none
  talks() { return this.app() === 1 || !!this.voice(); },
  /** Phones only allow sound after a tap, so this runs when you start a round. */
  wake() {
    try { const C = window.AudioContext || window.webkitAudioContext; if (C && !this.ctx) this.ctx = new C(); if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); } catch (e) { /* no sound here */ }
    if (this.app() < 0 && this.voice() && !this.ready) { this.ready = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
  },
  say(k, talk) {
    if (talk && this.app() === 1) return window.ZogApp.say(LETTERS[k]); const v = talk && this.voice();
    if (v) { const u = new SpeechSynthesisUtterance(LETTERS[k]); u.voice = v; u.lang = v.lang; u.rate = .95; this.last = u; if (speechSynthesis.speaking) speechSynthesis.cancel(); return speechSynthesis.speak(u); } // kept in `last`, or some browsers drop it half-said
    if (!this.ctx) return; if (!this.bank[k]) { const a = spooky(k); this.bank[k] = this.ctx.createBuffer(1, a.length, RATE); this.bank[k].getChannelData(0).set(a); }
    const n = this.ctx.createBufferSource(); n.buffer = this.bank[k]; n.connect(this.ctx.destination); n.start();
  },
  hush() { try { if (this.app() === 1) window.ZogApp.hush(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* nothing playing */ } }
};
if (typeof window !== 'undefined' && window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) { /* no voices */ } // some browsers only load their voices once asked

/* ---------- Looks ---------- */
const WEAR = [['Plain', 0], ['Rosy cheeks', 15], ['Bow', 35], ['Witch hat', 60], ['Shades', 90], ['Pumpkin head', 125], ['Top hat', 170], ['Golden crown', -1]];
const DRESS = ['', '<circle cx="-.27" cy="-.02" r=".08" fill="#ff9db5"/><circle cx=".27" cy="-.02" r=".08" fill="#ff9db5"/>', '<path d="M.2-.5L0-.62V-.38zM.2-.5L.4-.62V-.38z" fill="#e0315a"/><circle cx=".2" cy="-.5" r=".055" fill="#a81f42"/>',
  '<path d="M-.52-.4Q0-.56.52-.4 0-.3-.52-.4z" fill="#3b2a63"/><path d="M-.28-.44L.1-1.02.3-.44Q0-.36-.28-.44z" fill="#3b2a63"/><path d="M-.25-.49Q0-.42.28-.49L.26-.57Q0-.5-.2-.57z" fill="#ffb52e"/>', '<path d="M-.36-.24H.36L.3-.04H.07L0-.15-.07-.04H-.3z" fill="#16121f"/>',
  '<ellipse cy="-.2" rx=".45" ry=".36" fill="#f08a2c"/><ellipse cy="-.2" rx=".2" ry=".36" fill="#ff9f45"/><path d="M-.04-.54L.02-.72.12-.7.06-.53z" fill="#4f7a3a"/><path d="M-.27-.18L-.15-.36-.04-.18zM.27-.18L.15-.36.04-.18zM-.27-.06H.27Q.18.1 0 .1T-.27-.06z" fill="#3a1a08"/>', '<path d="M-.46-.42H.46V-.51H-.46zM-.29-.46V-.92H.29V-.46z" fill="#22202e"/><path d="M-.29-.54H.29V-.64H-.29z" fill="#e0315a"/>', '<path d="M-.32-.42L-.4-.8-.16-.62 0-.9.16-.62.4-.8.32-.42Q0-.52-.32-.42z" fill="#ffc93c"/><circle cy="-.55" r=".055" fill="#e0315a"/>'];
/** The ghost, about one unit tall. */
const ghost = (wear = 0, boss) => boss ? '<path d="M-.44.55Q-.62-.1-.4-.42T.4-.42.44.55L.28.4.14.56 0 .4-.14.56-.28.4z" fill="#a8f0c0"/><path d="M-.42.3Q-.66-.3-.36-.6T.36-.6.42.3Q.42-.2.24-.4 0-.3-.24-.4-.42-.2-.42.3z" fill="#3f8f6a"/><ellipse cx="-.16" cy="-.14" rx=".08" ry=".1" fill="#12261c"/><ellipse cx=".16" cy="-.14" rx=".08" ry=".1" fill="#12261c"/><ellipse cy=".16" rx=".12" ry=".18" fill="#12261c"/>'
  : `<path d="M-.42.55V-.1A.42.42 0 0 1 .42-.1V.55L.28.42.14.55 0 .42-.14.55-.28.42z" fill="#fff"/><path d="M-.42.55V-.1A.42.42 0 0 1-.2-.46Q-.28-.2-.24.45z" fill="#d9d3ee"/><ellipse cx="-.14" cy="-.16" rx=".065" ry=".09" fill="#2a1226"/><ellipse cx=".16" cy="-.16" rx=".065" ry=".09" fill="#2a1226"/><ellipse cx=".01" cy=".05" rx=".07" ry=".06" fill="#2a1226"/>${DRESS[wear] || ''}`;
const WALL = [['#8a6a8f', '#6f5275', '#4b3352'], ['#a5785a', '#875e43', '#5c3c2a'], ['#6c7f96', '#546579', '#374556'], ['#9b8a55', '#7d6e40', '#544927'], ['#6f9077', '#56735d', '#374c3c'], ['#a3677a', '#844f61', '#57303e']]; // wall, shadow and roof for each part of the house
const CANDLE = lit => `<path d="M-.17 0V-.55H.17V0z" fill="${lit ? '#fff1d6' : '#8d6f88'}"/><path d="M-.02-.55V-.66H.02V-.55z" fill="#2a1226"/>${lit ? '<path class="flame" d="M0-1.1Q.2-.85.13-.72T-.13-.72Q-.2-.85 0-1.1z" fill="#ffb52e"/><path d="M0-.9Q.08-.8.06-.72T-.06-.72Q-.08-.8 0-.9z" fill="#fff1a8"/>' : '<path d="M0-.72Q.12-.85 0-.95T.02-1.15" fill="none" stroke="#b48aab" stroke-width=".05" stroke-linecap="round"/>'}`;
const WAX = '<svg viewBox="0 0 16 18" width="16" height="18" aria-label="wax"><path fill="#ffb52e" d="M8 1C6 4 3 6.5 3 11a5 5 0 0 0 10 0C13 6.5 10 4 8 1z"/><path fill="#fff1a8" d="M8 8c-1 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1-2.5-2-4z"/></svg>';
const X = i => 2.6 + i % 3 * 2.4, Y = i => 4.75 + Math.floor(i / 3) * 2.15, many = (n, w) => `${n} ${w}${n === 1 ? '' : /(s|sh|ch)$/.test(w) ? 'es' : 's'}`, ago = n => n === 1 ? 'the call before' : n + ' calls ago';
const what = p => p.use[0] && p.use[1] ? 'window or the sound' : p.use[0] ? 'window' : 'sound';

ZOG.add({
  id: 'hauntback', name: 'Hauntback', kind: 'Dual n-back', arcade: true, rev: 1, noTime: true, unit: 'night',
  goal: 'A ghost shows up in a window while a voice calls a letter. Tap when either one is the same as a few calls ago. Every mistake blows out a candle.',
  theme: { bg: '#3d1f3a', rise: '#562d50', line: '#7d4875', text: '#ffeef6', dim: '#e0b5cf', hot: '#ffb52e', ink: '#2a1226' },
  art: `<rect width="120" height="90" fill="#4a2747"/><circle cx="97" cy="19" r="11" fill="#ffe9b8"/><path d="M14 34L60 4l46 30z" fill="#4b3352"/><path d="M20 34H100V90H20z" fill="#8a6a8f"/><path d="M20 34H34V90H20z" fill="#6f5275"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${28 + i % 3 * 24}" y="${40 + (i > 2 ? 26 : 0)}" width="17" height="20" rx="3" fill="${i === 1 || i === 3 ? '#ffd27a' : '#33203c'}"/>`).join('')}<g transform="translate(60.5 50.5) scale(15)">${ghost(0)}</g><g transform="translate(36.5 77) scale(15)" opacity=".45">${ghost(0)}</g><path d="M60 14a6 6 0 1 0 .1 0z" fill="#ffb52e"/><text x="60" y="24" font-size="10" font-weight="800" text-anchor="middle" fill="#2a1226" font-family="sans-serif">K</text>`,
  rules: ["Every few seconds a ghost shows up in one of nine windows and a voice calls a letter.", "<b>2 back</b> means you compare each call with the one 2 calls ago. If the ghost is in the same window as it was then, tap <b>Window</b>. If you hear the same letter as you did then, tap <b>Sound</b>. Sometimes it's both, and often it's neither.",
    "For example, 2 back: K, R, <b>K</b>, T, L, <b>T</b>. The second K and the second T are matches.", "Each wrong tap or missed match blows out a candle. Keep at least one lit until morning.", "Wear headphones or turn your sound up. Your device's own voice says the letters. If it has none, or you turn spoken letters off, you'll hear eight spooky sounds instead.", "To play in silence, turn on <b>Show it on screen too</b> under the levels.", "<b>The Long Night</b><br>Starts with one thing at a time and works up from 1 back, with a boss every ten stages. New stars pay wax, which buys upgrades.",
    "<b>Training</b><br>The classic exercise: 20 calls a round, and no candles. Score 80% or more and the next round goes one further back. Score under 50% and it goes one easier.", "If you leave in the middle of a night, the last few calls are repeated when you come back."],
  options: [{ key: 'talk', label: 'Spoken letters', def: true }, { key: 'show', label: 'Show it on screen too', def: false }],
  levels: { [NIGHT]: { name: 'The Long Night', info: 'Starts easy, endless nights', stages: true }, easy: { name: 'Easy', info: '1 back, a gentle start' }, medium: { name: 'Medium', info: '2 back, nice and slow' }, hard: { name: 'Hard', info: '2 back, quick and sneaky' }, expert: { name: 'Expert', info: '3 back, 7 candles' }, [TRAIN]: { name: 'Training', info: 'Adapts to you, no candles' } },
  make, start, won, clock: (p, s) => s.i < 0 ? `${total(s)} calls` : `${Math.max(0, total(s) - s.i)} left`,
  lost: (p, s) => s.lit <= 0 && `The last candle went out, ${many(total(s) - s.i, 'call')} before morning. You caught ${many(s.got, 'match')}.`,
  stars: (p, s) => 1 + (s.bad <= p.par) + !s.bad,
  land: landName, coin: WAX, coins: 'wax', shops: ZOG.shops({ kit: KIT, wear: WEAR, coin: WAX, face: i => `<svg viewBox="-.75 -1.05 1.5 1.65" aria-hidden="true">${ghost(i)}</svg>` }),
  extra: (p, s) => p.train ? `${score(s)}% at ${s.n} back. ${nextN(s) > s.n ? `Next round: ${nextN(s)} back!` : nextN(s) < s.n ? `Next round eases off to ${nextN(s)} back.` : `80% moves you up to ${s.n + 1} back.`}` : `${s.bad ? many(s.bad, 'mistake') : 'Not a single mistake'}${p.stage && s.bad ? `, goal ${p.par}` : ''}. You caught ${many(s.got, 'match')}.`,
  status(p, s) {
    if (s.i < 0 && s.from) return 'Welcome back. Here are the last few calls again.'; if (s.i < 0) return p.tip || `${s.n} back. Tap when the ${what(p)} is the same as ${ago(s.n)}.`;
    if (s.i < s.from) return 'Welcome back. Here are the last few calls again.'; if (s.i < s.n) return s.n === 1 ? 'Remember this one.' : `Remember the first ${s.n}. Nothing to tap yet.`;
    return p.tip && s.i < s.n + 4 ? p.tip : `Same as ${ago(s.n)}?`;
  },
  view(G) {
    const { p, el } = G, W = 10, H = 12.4, [wall, dark, roof] = WALL[p.land || 0], still = matchMedia('(prefers-reduced-motion:reduce)').matches, wear = G.rec && G.rec.wear || 0;
    let going = false, talking = false, waiting = 0, last = 0, up = -1, flash = [0, 0], tone = ['', ''], shown = '', gone = false;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><circle class="moon" r=".55" fill="#ffe9b8"/><path d="M.5 3.7L5 .5 9.5 3.7z" fill="${roof}"/><path d="M1.1 3.6H8.9V10.9H1.1z" fill="${wall}"/><path d="M1.1 3.6H1.5V10.9H1.1zM1.1 3.6H8.9V3.85H1.1z" fill="${dark}"/>${range(9).map(i => `<g transform="translate(${X(i)} ${Y(i)})"><rect x="-.98" y="-.93" width="1.96" height="1.86" rx=".2" fill="${dark}"/><rect class="pane" x="-.84" y="-.79" width="1.68" height="1.58" rx=".12" fill="#33203c"/><path d="M0-.79V.79M-.84 0H.84" stroke="${dark}" stroke-width=".07" opacity=".45"/><g class="who"></g></g>`).join('')}<circle cx="5" cy="2.45" r=".86" fill="${dark}"/><circle class="sign" cx="5" cy="2.45" r=".72" fill="#33203c"/><g class="call"></g><rect y="10.9" width="${W}" height="1.5" fill="#2a1226"/><g class="wax"></g><g class="veil"></g></svg>`.replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1');
    const $ = q => el.querySelector(q), panes = [...el.querySelectorAll('.pane')], whos = [...el.querySelectorAll('.who')], moon = $('.moon'), sign = $('.sign'), call = $('.call'), wax = $('.wax'), veil = $('.veil');
    if (window.ZogApp && window.ZogApp.wake) window.ZogApp.wake();
    const talk = () => going ? talking : G.opt('talk') && Sound.talks(), name = k => talk() ? LETTERS[k] : SPOOKY[k]; // letters or sounds: settled when a round starts, never changed in the middle
    function look() {
      const s = G.s, i = s.i, lit = going && i >= 0 && i < total(s) && s.t < Math.min(1.2, gapOf(p, s) * .55), who = lit && p.use[0] ? s.seq[0][i] : -1, k = [who, lit, i, s.lit, going, G.won, tone.join(), s.on.join(), talk()].join('|');
      const q = Math.max(0, Math.min(1, (i + Math.min(1, s.t / gapOf(p, s))) / total(s))); moon.setAttribute('transform', `translate(${(.7 + q * 8.6).toFixed(2)} ${(2.6 - Math.sin(q * Math.PI) * 1.9).toFixed(2)})`);
      if (k === shown) return; shown = k;
      if (who !== up) { if (up >= 0) { panes[up].setAttribute('fill', '#33203c'); whos[up].innerHTML = ''; } up = who; if (up >= 0) { panes[up].setAttribute('fill', '#ffd27a'); whos[up].innerHTML = `<g transform="translate(0 .18) scale(1.15)">${ghost(wear, p.boss)}</g>`; if (!still && whos[up].animate) whos[up].animate([{ transform: 'translate(0,.5px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'ease-out' }); } }
      const heard = lit && p.use[1]; sign.setAttribute('fill', heard ? '#ffb52e' : '#33203c'); const word = heard && (G.opt('show') || !Sound.ctx && !talk()) ? name(s.seq[1][i]) : '';
      call.innerHTML = word ? `<text x="5" y="${word.length > 1 ? 2.6 : 2.87}" font-size="${word.length > 1 ? 2.1 / Math.max(4, word.length) : 1.2}" font-weight="800" text-anchor="middle" fill="#2a1226">${word}</text>` : `<g fill="none" stroke="${heard ? '#2a1226' : '#7d4875'}" stroke-width=".12" stroke-linecap="round"><path d="M4.72 2.25v.4M5 2.05v.8M5.28 2.25v.4"/></g>`;
      const n = p.train ? 0 : p.candles + s.kit[0]; wax.innerHTML = p.train ? `<text x="5" y="11.9" font-size=".75" font-weight="800" text-anchor="middle" fill="#ffeef6">${s.n} back</text>` : range(n).map(c => `<g transform="translate(${5 + (c - (n - 1) / 2) * Math.min(.95, 9 / n)} 12.15)">${CANDLE(c < s.lit)}</g>`).join('');
      veil.innerHTML = going || G.won ? '' : `<rect y="5.5" width="${W}" height="2.6" fill="#2a1226" opacity=".82"/><text x="5" y="6.7" font-size="${i < 0 ? .95 : .8}" font-weight="800" text-anchor="middle" fill="#ffeef6">${i < 0 ? 'Tap to start' : 'Paused. Tap to go on'}</text><text x="5" y="7.55" font-size=".58" font-weight="600" text-anchor="middle" fill="#e0b5cf">${s.n} back${p.use[1] ? ' · turn your sound up' : ''}</text>`; buttons();
    }
    function buttons() {
      const s = G.s; if (G.won) { G.pad.innerHTML = ''; return; }
      if (!G.pad.firstChild) { G.pad.innerHTML = `<div class="calls">${[0, 1].map(k => `<button class="key" ${p.use[k] ? '' : 'hidden'}></button>`).join('')}</div>`; [...G.pad.querySelectorAll('button')].forEach((b, k) => { b.onpointerdown = () => { if (going) hit(k); }; b.onclick = e => { if (!going) begin(); else if (!e.detail) hit(k); }; }); } // phones only allow sound after a finished tap, so that's what starts a round. detail 0: pressed from a keyboard
      const teach = p.stage < 4 && going && s.i >= s.n && s.got < 2;
      [...G.pad.querySelectorAll('button')].forEach((b, k) => { const label = k ? 'Sound' : 'Window', t = tone[k]; b.textContent = t === 'good' ? 'Caught!' : t === 'bad' ? 'Not a match' : t === 'miss' ? 'Missed one' : label; b.className = 'key ' + (t || (going && counts(p, s, k) && !s.on[k] ? 'live' : '') + (teach && counts(p, s, k) && !s.on[k] && same(s, k, s.i) ? ' teach' : '')); });
    }
    function mark(k, t) { tone[k] = t; flash[k] = t === 'good' ? .7 : 1; }
    function begin(e) {
      if (going || G.won || !G.alive()) return; Sound.wake();
      if (G.opt('talk') && p.use[1] && Sound.app() === 0 && waiting < 15) { if (!waiting || e === 'again') { waiting++; setTimeout(begin, 200, 'again'); } return; } // give the phone's voice up to 3 seconds to wake up
      waiting = 0; talking = !!(G.opt('talk') && Sound.talks()); recap(p, G.s); going = true; last = 0; tone = ['', '']; G.live();
    }
    function hit(k) { if (!going) return begin(); const v = press(p, G.s, k); if (!v) return; mark(k, v > 0 ? 'good' : 'bad'); if (v < 0 && !still && el.animate) el.animate([{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 200); end() || G.live(); }
    /** Finish the round if it's over. */
    function end() { if (!over(p, G.s)) return false; going = false; if (p.train && G.rec && !gone) { G.rec.n = nextN(G.s); G.rec.peak = Math.max(G.rec.peak || 0, G.s.n); } gone = true; Sound.hush(); G.check(); return true; }
    function step(dt) {
      const s = G.s; for (const k of [0, 1]) if (tone[k] && (flash[k] -= dt) <= 0) tone[k] = '';
      for (const [e, k] of tick(p, s, dt)) { if (e === 'miss') mark(k, 'miss'); else { if (p.use[1]) Sound.say(s.seq[1][k], talk()); G.secs++; G.live(); } }
      end() || look();
    }
    (function loop(now) {
      if (!el.contains(moon)) { Sound.hush(); return; } requestAnimationFrame(loop); // stops once another screen takes over
      if (!G.alive()) { if (going) { going = false; Sound.hush(); } return; }
      if (going && (last && now - last > 1500 || talking && p.use[1] && !Sound.talks())) { going = false; Sound.hush(); G.live(); } // back from another app, or the voice stopped working: pause
      const dt = last ? Math.min(.25, (now - last) / 1000) : 0; last = now; if (going && !G.won) step(dt);
    })(0);
    return { w: W, h: H, draw() { shown = ''; if (G.s.i < 0 && !going) gone = false; look(); }, tap: () => begin(), step(dt) { going = true; step(dt); }, hit,
      key(k) { if (k === ' ' || k === 'Enter') { if (going) return false; begin(); return true; } const i = 'al'.indexOf(k.toLowerCase()); if (i < 0 || !p.use[i]) return false; hit(i); return true; } };
  }
});
ZOG.get('hauntback').parts = { tick, press, over, won, same, counts, total, recap, score, nextN, night, stream, spooky, start, gapOf, KIT, LV, LETTERS, Sound };
}
