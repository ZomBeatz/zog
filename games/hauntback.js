/* Pollyback (saved as hauntback, its first name): a dual n-back. A parrot pops up in one of nine windows and squawks a letter. Catch every call that's the same as the one N calls ago. */
{
const { rng, int, pick, shuffle, range } = ZOG;
const LETTERS = 'CHKLQRST', SPOKEN = ['see', 'aitch', 'kay', 'el', 'cue', 'are', 'ess', 'tee'], NOISES = ['Owl', 'Bell', 'Siren', 'Knock', 'Cat', 'Crow', 'Keys', 'Organ'];
/* n = how many calls back, beats = calls that count, hits = matches in each stream, gap = seconds between calls, lure = how often a call is a near miss, candles = mistakes you can make, plus one.
   There are always more matches than candles in each stream, so nobody gets through by ignoring the windows or the letters. */
const LV = {
  easy:   { n: 1, beats: 20, hits: 6, gap: 3, lure: 0, candles: 5 },
  medium: { n: 2, beats: 22, hits: 7, gap: 3.4, lure: 0, candles: 6 },
  hard:   { n: 2, beats: 24, hits: 7, gap: 2.6, lure: .15, candles: 6 },
  expert: { n: 3, beats: 24, hits: 8, gap: 3.2, lure: .08, candles: 7 }
};
const NIGHT = 'night', TRAIN = 'train', SLOW = 'slow', WIN = 0, SAY = 1, MOST = 9;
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
const LANDS = ['Palm Porch', 'Sunny Lobby', 'Pool Side', 'Mango Loft', 'Flower Garden', 'Lookout Tower'];
const landName = c => LANDS[c % 6] + (c > 5 ? ' ' + (Math.floor(c / 6) + 1) : '');
const NEWS = { 1: 'Watch the parrot. Tap Window when it\'s in the same window as last time.', 2: 'Now listen. Tap Sound when you hear the same thing as last time.', 3: 'Both at once! Tap Window, Sound, or both.', 4: 'New: 2 back. Tap when the window is the same as 2 calls ago.', 6: 'Sounds, 2 back. Say the last two to yourself as you go.', 10: 'Boss! The big toucan calls faster and faster.', 11: 'The real thing: windows and sounds, both 2 back. Take it slow.' };
/** The Long Stay: endless rounds made by the game. Every ten stages is a new part of the hotel, and its last stage has the toucan. */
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
const KIT = [['Spare cracker', 'One more mistake allowed each day', 3, 2], ['Slow clock', '4% more time between calls', 5, 1], ['Seconds', 'Catch 8 in a row to win back a cracker, then 7, then 6', 3, 2]];
/* State: n and seq = this round's calls, i = the call you're on, t = seconds into it, on = what you've tapped, lit = crackers left, bad = mistakes, got = matches caught, run = catches in a row, from = calls before this don't count (they're repeated after a pause), kit = your upgrades. */
function start(p, R) {
  const kit = KIT.map((_, i) => p.stage && R && R.kit && R.kit[i] || 0), n = p.train ? Math.max(1, Math.min(MOST, R && R.n || 2)) : p.n;
  return { n, seq: p.train ? calls(rng(p.seed + n * 7919), { n, beats: 20, hits: 6, lure: .1 }) : p.seq, i: -1, t: 0, on: [0, 0], lit: p.train || p.slow ? 99 : p.candles + kit[0], bad: 0, got: 0, run: 0, from: 0, kit, kin: [[0, 0], [0, 0]], off: 0 };
}
const total = s => s.seq[0].length, over = (p, s) => s.lit <= 0 || s.i >= total(s), won = (p, s) => s.lit > 0 && s.i >= total(s);
const gapOf = (p, s) => p.gap * (1 + .04 * s.kit[1]) * (1 - (1 - (p.rush || 1)) * Math.max(0, s.i) / total(s));
const counts = (p, s, k) => p.use[k] && s.i >= s.n && s.i >= s.from && s.i < total(s);
function mistake(s) { s.bad++; s.run = 0; s.lit--; }
/** You tapped Window (0) or Sound (1). Returns 1 for a catch, -1 for a mistake, 0 if it doesn't count. */
function press(p, s, k) {
  if (over(p, s) || !counts(p, s, k) || s.on[k] || s.t < .2) return 0; s.on[k] = 1; // nobody reacts in under a fifth of a second: that tap was for the call before
  if (!same(s, k, s.i)) { mistake(s); s.off = (s.off || 0) + 1; return -1; }
  if (s.kin) { s.kin[k][0]++; s.kin[k][1]++; } s.got++; s.run++; if (s.kit[2] && s.run >= 9 - s.kit[2]) { s.run = 0; if (s.lit < p.candles + s.kit[0]) s.lit++; } return 1;
}
/** Move time along. Returns what happened: ['miss', stream] or ['call', number]. */
function tick(p, s, dt) {
  const out = []; if (over(p, s)) return out; s.t += dt;
  if (s.i < 0 ? s.t < .8 : p.slow ? !s.next : s.t < gapOf(p, s)) return out; s.next = 0; // a practice call waits until you've answered
  for (const k of [0, 1]) if (s.lit > 0 && counts(p, s, k) && !s.on[k] && same(s, k, s.i)) { mistake(s); if (s.kin) s.kin[k][1]++; out.push(['miss', k]); }
  if (s.lit <= 0) return out; s.i++; s.t = 0; s.on = [0, 0]; if (s.i < total(s)) out.push(['call', s.i]); return out;
}
/** Coming back after a pause: go through the last N calls again, without scoring them, so it's fair to carry on. */
function recap(p, s) { if (s.i < 0 || over(p, s)) return; s.from = Math.max(s.from, s.i + (s.on[0] || s.on[1] ? 1 : 0)); s.i = Math.max(-1, s.i - s.n - 1); s.t = s.i < 0 ? 0 : Math.max(0, gapOf(p, s) - .8); s.on = [0, 0]; }
const score = s => Math.round(100 * s.got / Math.max(1, s.got + s.bad));
const nextN = s => Math.max(1, Math.min(MOST, s.n + (score(s) >= 80 ? 1 : score(s) < 50 ? -1 : 0)));

async function make(r, level, breathe, num) {
  if (level === SLOW) { const [n, use] = [[1, 'w'], [1, 's'], [1, 'b'], [2, 'w'], [2, 's'], [2, 'b']][num < 7 ? num - 1 : num % 3 ? 5 : 2] || [1, 'b'], L = { n, beats: 10, hits: 4, lure: 0 }; return { slow: 1, n, use: [use !== 's' ? 1 : 0, use !== 'w' ? 1 : 0], seq: calls(r, L), gap: 3, candles: 0, hits: 4, par: 9, land: int(r, 6) }; }
  if (level === TRAIN) return { train: 1, seed: int(r, 1e9), use: [1, 1], gap: 3, candles: 0, land: int(r, 6) };
  const L = level === NIGHT ? night(num) : Object.assign({ use: [1, 1], land: int(r, 6) }, LV[level]), p = { n: L.n, use: L.use, seq: calls(r, L), gap: L.gap, rush: L.rush || 1, candles: L.candles, hits: L.hits, par: L.n > 1 ? 2 : 1, land: L.land };
  if (level === NIGHT) { p.stage = num; p.boss = L.boss; p.tip = NEWS[num] || ''; } return p;
}

/* ---------- Sound: the device's own voice when there is one, otherwise eight sounds made right here ---------- */
const RATE = 22050;
/** One of the eight sounds Polly can copy, worked out sample by sample. */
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
  talks() { return !ZOG.quiet() && (this.app() === 1 || !!this.voice()); },
  /** Phones only allow sound after a tap, so this runs when you start a round. */
  wake() {
    try { const C = window.AudioContext || window.webkitAudioContext; if (C && !this.ctx) this.ctx = new C(); if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); } catch (e) { /* no sound here */ }
    if (this.app() < 0 && this.voice() && !this.ready) { this.ready = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
  },
  say(k, talk) {
    if (ZOG.quiet()) return;
    if (talk && this.app() === 1) return window.ZogApp.say(SPOKEN[k]); const v = talk && this.voice();
    if (v) { const u = new SpeechSynthesisUtterance(SPOKEN[k]); u.voice = v; u.lang = v.lang; u.rate = .95; this.last = u; if (speechSynthesis.speaking) speechSynthesis.cancel(); return speechSynthesis.speak(u); } // the letter's name, because some voices read a lone capital as "capital C"; kept in `last`, or some browsers drop it half-said
    if (!this.ctx) return; if (!this.bank[k]) { const a = spooky(k); this.bank[k] = this.ctx.createBuffer(1, a.length, RATE); this.bank[k].getChannelData(0).set(a); }
    const n = this.ctx.createBufferSource(); n.buffer = this.bank[k]; n.connect(this.ctx.destination); n.start();
  },
  hush() { try { if (this.app() === 1) window.ZogApp.hush(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* nothing playing */ } }
};
if (typeof window !== 'undefined' && window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) { /* no voices */ } // some browsers only load their voices once asked

/* ---------- Looks ---------- */
const WEAR = [['Plain', 0], ['Rosy cheeks', 15], ['Bow', 35], ['Straw hat', 60], ['Shades', 90], ['Flower crown', 125], ['Top hat', 170], ['Golden crown', -1]];
const DRESS = ['', '<circle cx="-.3" cy="0" r=".08" fill="#ff8f8f"/><circle cx=".3" cy="0" r=".08" fill="#ff8f8f"/>', '<path d="M.2-.5L0-.62V-.38zM.2-.5L.4-.62V-.38z" fill="#e0315a"/><circle cx=".2" cy="-.5" r=".055" fill="#a81f42"/>',
  '<ellipse cy="-.42" rx=".6" ry=".12" fill="#e9c46a"/><path d="M-.3-.44Q-.28-.82 0-.82T.3-.44Q0-.36-.3-.44z" fill="#f2d58a"/><path d="M-.3-.47Q0-.38.3-.47L.29-.56Q0-.48-.29-.56z" fill="#d92f2f"/>', '<path d="M-.36-.28H.36L.3-.06H.07L0-.18-.07-.06H-.3z" fill="#16121f"/>',
  '<path d="M-.4-.4Q0-.62.4-.4" fill="none" stroke="#1f7a3d" stroke-width=".07"/><circle cx="-.32" cy="-.45" r=".1" fill="#ff6fa0"/><circle cx="-.11" cy="-.54" r=".11" fill="#fff"/><circle cx=".11" cy="-.54" r=".11" fill="#ffb52e"/><circle cx=".32" cy="-.45" r=".1" fill="#ff6fa0"/><circle cx="-.32" cy="-.45" r=".035" fill="#ffe27a"/><circle cx="-.11" cy="-.54" r=".04" fill="#ffb52e"/><circle cx=".11" cy="-.54" r=".04" fill="#fff"/><circle cx=".32" cy="-.45" r=".035" fill="#ffe27a"/>', '<path d="M-.46-.42H.46V-.51H-.46zM-.29-.46V-.92H.29V-.46z" fill="#22202e"/><path d="M-.29-.54H.29V-.64H-.29z" fill="#e0315a"/>', '<path d="M-.32-.42L-.4-.8-.16-.62 0-.9.16-.62.4-.8.32-.42Q0-.52-.32-.42z" fill="#ffc93c"/><circle cy="-.55" r=".055" fill="#e0315a"/>'];
/** The parrot, about one unit tall, or the big toucan. */
const EYES = '<circle cx="-.17" cy="-.17" r=".12" fill="#fff"/><circle cx=".17" cy="-.17" r=".12" fill="#fff"/><circle cx="-.15" cy="-.16" r=".06" fill="#16202a"/><circle cx=".15" cy="-.16" r=".06" fill="#16202a"/>';
const parrot = (wear = 0, boss) => boss ? `<path d="M-.46.55V-.08A.46.46 0 0 1 .46-.08V.55z" fill="#23262f"/><path d="M-.4-.02Q-.38.4 0 .42.36.4.4-.02z" fill="#fff3b0"/><path d="M-.31.42Q0 .58.31.42L.34.55H-.34z" fill="#e23b3b"/><circle cx="-.2" cy="-.2" r=".17" fill="#3fb0e8"/><circle cx=".16" cy="-.2" r=".17" fill="#3fb0e8"/><g transform="translate(-.02 -.03)">${EYES}</g><path d="M-.2-.02Q0-.2.3-.1.62 0 .56.34.42.2.2.2-.12.22-.2-.02z" fill="#ff9a2e"/><path d="M.43-.05Q.62.08.56.34.48.25.4.22z" fill="#16202a"/><path d="M-.18.03Q.1.1.42.08" fill="none" stroke="#c96a12" stroke-width=".035"/>`
  : `<path d="M-.06-.48Q-.3-.62-.2-.78-.02-.7 0-.5.02-.76.2-.8.26-.62.06-.48z" fill="#ffce3a"/><path d="M-.42.55V-.1A.42.42 0 0 1 .42-.1V.55z" fill="#e23b3b"/><path d="M-.42.02Q-.2.22-.26.55H-.42zM.42.02Q.2.22.26.55H.42z" fill="#2f7df0"/><path d="M-.42.02Q-.34.1-.31.2L-.42.24zM.42.02Q.34.1.31.2L.42.24z" fill="#ffce3a"/>${EYES}<path d="M-.11-.08Q0-.16.11-.08.13.1 0 .2-.13.1-.11-.08z" fill="#ffb52e"/><path d="M-.07.08Q0 .12.07.08L0 .2z" fill="#d9861a"/>${DRESS[wear] || ''}`;
const WALL = [['#ffc27a', '#f0a452', '#d9573f'], ['#ffb3a0', '#f08e78', '#a8433f'], ['#fff0c9', '#e8cf95', '#2f7da8'], ['#ffd257', '#eab52e', '#2f8f5a'], ['#f7b6cf', '#e58fb0', '#7a4fa8'], ['#c9ecd2', '#9bd1a9', '#e07a2e']]; // wall, shadow and roof for each part of the hotel
const CRACKER = on => on ? '<rect x="-.33" y="-.8" width=".66" height=".66" rx=".1" fill="#f2c879" stroke="#c98a3a" stroke-width=".06"/><path d="M-.15-.62h.01M.15-.62h.01M0-.47h.01M-.15-.32h.01M.15-.32h.01" stroke="#a86a24" stroke-width=".09" stroke-linecap="round"/>' : '<path d="M-.2-.2h.01M.05-.26h.01M.2-.17h.01M-.04-.14h.01" stroke="#8fc3c8" stroke-width=".11" stroke-linecap="round"/>';
const SEED = '<svg viewBox="-.5 -.5 17 19" width="16" height="18" aria-label="seeds"><path fill="#3a3a44" stroke="#fff3b0" stroke-width="1.4" d="M8 1C4 5 2.5 9 3.5 12.5 4.5 16 6 17 8 17s3.5-1 4.5-4.5C13.5 9 12 5 8 1z"/><path fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" d="M8 4v10M5.5 8.5v4M10.5 8.5v4"/></svg>';
const X = i => 2.6 + i % 3 * 2.4, Y = i => 4.75 + Math.floor(i / 3) * 2.15, many = (n, w) => `${n} ${w}${n === 1 ? '' : /(s|sh|ch)$/.test(w) ? 'es' : 's'}`, ago = n => n === 1 ? 'the call before' : n + ' calls ago';
const what = p => p.use[0] && p.use[1] ? 'window or the sound' : p.use[0] ? 'window' : 'sound';

/** How it went, windows and sounds apart. */
const split = (p, s) => s.kin && s.kin[0][1] + s.kin[1][1] ? `${[0, 1].filter(k => p.use[k] && s.kin[k][1]).map(k => `${k ? 'Sounds' : 'Windows'}: <b>${s.kin[k][0]} of ${s.kin[k][1]}</b>`).join(', ').replace(', S', ', s')}${s.off ? `, and ${many(s.off, 'wrong tap')}` : ''}.` : '';
ZOG.add({
  id: 'hauntback', name: 'Pollyback', kind: 'Dual n-back', arcade: true, rev: 1, noTime: true, unit: 'day',
  aside: (p, s) => split(p, s),
  goal: 'A parrot pops up in a hotel window and squawks a letter. Tap when the window or the letter is the same as a few calls ago. Every mistake costs a cracker.',
  theme: { bg: '#0d6f7d', rise: '#117c8b', line: '#4aaab6', text: '#f2fffb', dim: '#d9f5f3', hot: '#ffd23f', ink: '#123238' },
  art: `<rect width="120" height="90" fill="#7fd6e0"/><circle cx="101" cy="17" r="11" fill="#ffe27a"/><path d="M14 34L60 4l46 30z" fill="#d9573f"/><path d="M20 34H100V90H20z" fill="#ffc27a"/><path d="M20 34H34V90H20z" fill="#f0a452"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${28 + i % 3 * 24}" y="${40 + (i > 2 ? 26 : 0)}" width="17" height="20" rx="3" fill="${i === 1 ? '#fff6c9' : '#2b4a66'}"/>`).join('')}<g transform="translate(60.5 52) scale(20)">${parrot(0)}</g><path d="M66 12h20a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H76l-6 6v-6h-4a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z" fill="#fff"/><text x="76" y="26" font-size="13" font-weight="800" text-anchor="middle" fill="#123238" font-family="sans-serif">K</text>`,
  keys: '<b>A</b> is the window and <b>L</b> is the sound. In a practice round, space goes on to the next call.',
  rules: ["Every few seconds a parrot pops up in one of nine windows and squawks a letter.", "It's a workout for your <b>working memory</b>: you hold a few things in your head while new ones keep coming in.", "<b>Practice</b> waits for you. There's no clock and nothing to lose, so take each call at your own pace.", "<b>2 back</b> means you compare each call with the one 2 calls ago. If the parrot is in the same window as it was then, tap <b>Window</b>. If you hear the same letter as you did then, tap <b>Sound</b>. Sometimes it's both, and often it's neither.",
    "For example, 2 back: K, R, <b>K</b>, T, L, <b>T</b>. The second K and the second T are matches.", "Each wrong tap or missed match costs a cracker. Keep at least one until sunset.", "Wear headphones or turn your sound up. Your device's own voice says the letters. If it has none, or you turn spoken letters off, you'll hear eight different sounds instead.", "To play in silence, turn on <b>Show it on screen too</b> under the levels.", "<b>The Long Stay</b><br>Starts with one thing at a time and works up from 1 back, with a boss every ten stages. New stars pay seeds, which buys upgrades.",
    "<b>Training</b><br>The classic exercise: 20 calls a round, and no crackers to lose. Score 80% or more and the next round goes one further back. Score under 50% and it goes one easier.", "If you leave in the middle of a day, the last few calls are repeated when you come back."],
  options: [{ key: 'talk', label: 'Spoken letters', def: true }, { key: 'show', label: 'Show it on screen too', def: false }],
  levels: { [SLOW]: { name: 'Practice', info: 'Every call waits for your answer', little: true }, [NIGHT]: { name: 'The Long Stay', info: 'Starts easy, endless days', stages: true }, easy: { name: 'Easy', info: '1 back, a gentle start' }, medium: { name: 'Medium', info: '2 back, nice and slow' }, hard: { name: 'Hard', info: '2 back, quick and sneaky' }, expert: { name: 'Expert', info: '3 back, 7 crackers' }, [TRAIN]: { name: 'Training', info: 'Adapts to you, no crackers' } },
  make, start, won, clock: (p, s) => s.i < 0 ? `${total(s)} calls` : `${Math.max(0, total(s) - s.i)} left`,
  lost: (p, s) => s.lit <= 0 && `Polly ran out of crackers, ${many(total(s) - s.i, 'call')} before sunset. You caught ${many(s.got, 'match')}.`,
  stars: (p, s) => 1 + (s.bad <= p.par) + !s.bad,
  land: landName, coin: SEED, coins: 'seeds', shops: ZOG.shops({ kit: KIT, wear: WEAR, coin: SEED, face: i => `<svg viewBox="-.75 -1.05 1.5 1.65" aria-hidden="true">${parrot(i)}</svg>` }),
  extra: (p, s) => p.slow ? `${s.bad ? `${many(s.got, 'match')} caught.` : 'You caught every single one.'}` : p.train ? `${score(s)}% at ${s.n} back. ${nextN(s) > s.n ? `Next round: ${nextN(s)} back!` : nextN(s) < s.n ? `Next round eases off to ${nextN(s)} back.` : `80% moves you up to ${s.n + 1} back.`}` : `${s.bad ? many(s.bad, 'mistake') : 'Not a single mistake'}${p.stage && s.bad ? `, goal ${p.par}` : ''}. You caught ${many(s.got, 'match')}.`,
  status(p, s) {
    if (s.i < 0 && s.from) return 'Welcome back. Here are the last few calls again.'; if (s.i < 0) return p.tip || `${s.n} back. Tap when the ${what(p)} is the same as ${ago(s.n)}.`;
    if (s.i < s.from) return 'Welcome back. Here are the last few calls again.'; if (s.i < s.n) return s.n === 1 ? 'Remember this one.' : `Remember the first ${s.n}. Nothing to tap yet.`;
    if (p.slow) return `Is the ${what(p)} the same as ${ago(s.n)}? Tap it, or go on.`;
    return p.tip && s.i < s.n + 4 ? p.tip : `Same as ${ago(s.n)}? ${many(s.lit, 'cracker')} left.`;
  },
  view(G) {
    const { p, el } = G, W = 10, H = 12.4, [wall, dark, roof] = WALL[p.land || 0], still = matchMedia('(prefers-reduced-motion:reduce)').matches, wear = G.rec && G.rec.wear || 0;
    let note = '', going = false, talking = false, waiting = 0, last = 0, up = -1, flash = [0, 0], tone = ['', ''], shown = '', gone = false;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><circle class="moon" r=".55" fill="#ffe27a"/><path d="M.5 3.7L5 .5 9.5 3.7z" fill="${roof}"/><path d="M1.1 3.6H8.9V10.9H1.1z" fill="${wall}"/><path d="M1.1 3.6H1.5V10.9H1.1zM1.1 3.6H8.9V3.85H1.1z" fill="${dark}"/>${range(9).map(i => `<g transform="translate(${X(i)} ${Y(i)})"><rect x="-.98" y="-.93" width="1.96" height="1.86" rx=".2" fill="${dark}"/><rect class="pane" x="-.84" y="-.79" width="1.68" height="1.58" rx=".12" fill="#2b4a66"/><path d="M0-.79V.79M-.84 0H.84" stroke="${dark}" stroke-width=".07" opacity=".45"/><g class="who"></g></g>`).join('')}<circle cx="5" cy="2.45" r=".86" fill="${dark}"/><circle class="sign" cx="5" cy="2.45" r=".72" fill="#2b4a66"/><g class="call"></g><rect y="10.9" width="${W}" height="1.5" fill="#123238"/><g class="wax"></g><g class="veil"></g></svg>`.replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1');
    const $ = q => el.querySelector(q), panes = [...el.querySelectorAll('.pane')], whos = [...el.querySelectorAll('.who')], moon = $('.moon'), sign = $('.sign'), call = $('.call'), wax = $('.wax'), veil = $('.veil');
    if (window.ZogApp && window.ZogApp.wake) window.ZogApp.wake();
    const talk = () => going ? talking : G.opt('talk') && Sound.talks(), name = k => talk() ? LETTERS[k] : NOISES[k]; // letters or sounds: settled when a round starts, never changed in the middle
    function look() {
      const s = G.s, i = s.i, lit = going && i >= 0 && i < total(s) && (p.slow || s.t < Math.min(1.2, gapOf(p, s) * .55)), who = lit && p.use[0] ? s.seq[0][i] : -1, k = [who, lit, i, s.lit, going, G.won, tone.join(), s.on.join(), talk()].join('|');
      const q = Math.max(0, Math.min(1, (i + Math.min(1, s.t / gapOf(p, s))) / total(s))); moon.setAttribute('transform', `translate(${(.7 + q * 8.6).toFixed(2)} ${(2.6 - Math.sin(q * Math.PI) * 1.9).toFixed(2)})`);
      if (k === shown) return; shown = k;
      if (who !== up) { if (up >= 0) { panes[up].setAttribute('fill', '#2b4a66'); whos[up].innerHTML = ''; } up = who; if (up >= 0) { panes[up].setAttribute('fill', '#fff6c9'); whos[up].innerHTML = `<g transform="translate(0 .2) scale(1.1)">${parrot(wear, p.boss)}</g>`; if (!still && whos[up].animate) whos[up].animate([{ transform: 'translate(0,.5px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'ease-out' }); } }
      const heard = lit && p.use[1]; sign.setAttribute('fill', heard ? '#ffb52e' : '#2b4a66'); const word = heard && (G.opt('show') || !talk() && (!Sound.ctx || ZOG.quiet())) ? name(s.seq[1][i]) : '';
      call.innerHTML = word ? `<text x="5" y="${word.length > 1 ? 2.6 : 2.87}" font-size="${word.length > 1 ? 2.1 / Math.max(4, word.length) : 1.2}" font-weight="800" text-anchor="middle" fill="#123238">${word}</text>` : `<g fill="none" stroke="${heard ? '#123238' : '#4aaab6'}" stroke-width=".12" stroke-linecap="round"><path d="M4.72 2.25v.4M5 2.05v.8M5.28 2.25v.4"/></g>`;
      const n = p.train || p.slow ? 0 : p.candles + s.kit[0]; wax.innerHTML = p.train || p.slow ? `<text x="5" y="11.9" font-size=".75" font-weight="800" text-anchor="middle" fill="#f2fffb">${s.n} back</text>` : range(n).map(c => `<g transform="translate(${5 + (c - (n - 1) / 2) * Math.min(.95, 9 / n)} 12.15)">${CRACKER(c < s.lit)}</g>`).join('');
      veil.innerHTML = going || G.won ? '' : `<rect y="5.5" width="${W}" height="2.6" fill="#123238" opacity=".82"/><text x="5" y="6.7" font-size="${i < 0 ? .95 : .8}" font-weight="800" text-anchor="middle" fill="#f2fffb">${i < 0 ? 'Tap to start' : 'Paused. Tap to go on'}</text><text x="5" y="7.55" font-size=".58" font-weight="600" text-anchor="middle" fill="#c4ecec">${s.n} back${p.use[1] ? ZOG.quiet() ? ' · read the sign, sounds are off' : ' · turn your sound up' : ''}</text>`; buttons();
    }
    function buttons() {
      const s = G.s; if (G.won) { G.pad.innerHTML = ''; return; }
      if (!G.pad.firstChild) { G.pad.innerHTML = `<div class="calls">${[0, 1].map(k => `<button class="key" ${p.use[k] ? '' : 'hidden'}></button>`).join('')}${p.slow ? '<button class="key"></button>' : ''}</div>`; [...G.pad.querySelectorAll('button')].forEach((b, k) => { if (k === 2) { b.onclick = () => { if (!going) begin(); else onward(); }; return; } b.onpointerdown = () => { if (going) hit(k); }; b.onclick = e => { if (!going) begin(); else if (!e.detail) hit(k); }; }); } // phones only allow sound after a finished tap, so that's what starts a round. detail 0: pressed from a keyboard
      const teach = p.stage < 4 && going && s.i >= s.n && s.got < 2;
      [...G.pad.querySelectorAll('button')].forEach((b, k) => { if (k === 2) { b.textContent = s.i < s.n ? 'Next' : s.on[0] || s.on[1] ? 'Go on' : p.use[0] && p.use[1] ? 'Neither' : 'No'; return; } const label = k ? 'Sound' : 'Window', t = tone[k]; b.textContent = t === 'good' ? 'Caught!' : t === 'bad' ? 'Not a match' : t === 'miss' ? 'Missed one' : label; b.className = 'key ' + (t || (going && counts(p, s, k) && !s.on[k] ? 'live' : '') + (teach && counts(p, s, k) && !s.on[k] && same(s, k, s.i) ? ' teach' : '')); });
    }
    function onward() { const s = G.s; if (!p.slow || s.i < 0 || s.t < .25) return; if (counts(p, s, 0) || counts(p, s, 1)) { const L = [0, 1].filter(k => counts(p, s, k) && !s.on[k] && same(s, k, s.i)); note = L.length ? `Look back: the ${L.map(k => k ? 'sound' : 'window').join(' and the ')} ${L.length > 1 ? 'were' : 'was'} the same as ${ago(s.n)}.` : ''; } s.next = 1; }
    function mark(k, t) { tone[k] = t; flash[k] = t === 'good' ? .7 : 1; }
    function begin(e) {
      if (going || G.won || !G.alive()) return; Sound.wake();
      if (G.opt('talk') && !ZOG.quiet() && p.use[1] && Sound.app() === 0 && waiting < 15) { if (!waiting || e === 'again') { waiting++; setTimeout(begin, 200, 'again'); } return; } // give the phone's voice up to 3 seconds to wake up
      waiting = 0; talking = !!(G.opt('talk') && Sound.talks()); recap(p, G.s); going = true; last = 0; tone = ['', '']; G.live();
    }
    function hit(k) { if (!going) return begin(); const v = press(p, G.s, k); if (!v) return; mark(k, v > 0 ? 'good' : 'bad'); if (v < 0 && !still && el.animate) el.animate([{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 200); end() || G.live(); }
    /** Finish the round if it's over. */
    function end() { if (!over(p, G.s)) return false; going = false; if (p.train && G.rec && !gone) { G.rec.n = nextN(G.s); G.rec.peak = Math.max(G.rec.peak || 0, G.s.n); } gone = true; Sound.hush(); G.check(); return true; }
    function step(dt) {
      const s = G.s; for (const k of [0, 1]) if (tone[k] && (flash[k] -= dt) <= 0) tone[k] = '';
      for (const [e, k] of tick(p, s, dt)) { if (e === 'miss') mark(k, 'miss'); else { if (p.use[1]) Sound.say(s.seq[1][k], talk()); G.secs++; G.live(); if (note) { G.say = note; const t = note; note = ''; G.live(); G.say = t; } } }
      end() || look();
    }
    (function loop(now) {
      if (!el.contains(moon)) { Sound.hush(); return; } requestAnimationFrame(loop); // stops once another screen takes over
      if (!G.alive()) { if (going) { going = false; Sound.hush(); } return; }
      if (going && (last && now - last > 1500 || talking && p.use[1] && !Sound.talks())) { going = false; Sound.hush(); G.live(); } // back from another app, or the voice stopped working: pause
      const dt = last ? Math.min(.25, (now - last) / 1000) : 0; last = now; if (going && !G.won) step(dt);
    })(0);
    return { w: W, h: H, draw() { shown = ''; if (G.s.i < 0 && !going) gone = false; look(); }, tap: () => begin(), step(dt) { going = true; step(dt); }, hit,
      key(k) { if (k === ' ' || k === 'Enter') { if (going && p.slow) { onward(); return true; } if (going) return false; begin(); return true; } const i = 'al'.indexOf(k.toLowerCase()); if (i < 0 || !p.use[i]) return false; hit(i); return true; } };
  }
});
ZOG.get('hauntback').parts = { tick, press, over, won, same, counts, total, recap, score, nextN, night, stream, spooky, start, gapOf, KIT, LV, LETTERS, Sound };
}
