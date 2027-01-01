'use strict';
/* ZOG's sound effects. Every one is made on the spot out of plain tones and hiss, so there's nothing to download and nothing borrowed.
   Belltoll and Pollyback aren't in here: their sounds are the game itself, and they make their own. */
{
let ctx = null, out = null, air = null, on = true, rest = 0, called = -1e4; const last = {};
/** Phones only allow sound after a tap, so this runs on every tap. */
function wake() {
  if (!on) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try {
    if (!ctx) {
      ctx = new C({ latencyHint: 'interactive' }); if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // so it doesn't stop somebody's music
      const press = ctx.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 6; press.attack.value = .002; press.release.value = .12; out = ctx.createGain(); out.gain.value = .55; out.connect(press); press.connect(ctx.destination);
      air = hush(ctx);
    }
    if (ctx.state !== 'running') { called = Date.now(); ctx.resume().catch(() => {}); } idle();
  } catch (e) { ctx = null; /* no sound here */ }
}
/** A second of plain hiss, to cut other sounds from */
function hush(c) { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1; } return b; }
/** After a while without sounds the whole thing goes to sleep, which saves the battery. */
function idle() { clearTimeout(rest); rest = setTimeout(() => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 12000); }

/* ---------- The two things everything is made of ---------- */
/** A tone that slides from one pitch to another. at = seconds from now, v = how loud. */
function tone(k, at, from, to, long, v, type = 'sine') {
  const { c, t, p } = k, o = c.createOscillator(), g = c.createGain(), T = t + at; o.type = type; o.frequency.setValueAtTime(from * p, T); if (to !== from) o.frequency.exponentialRampToValueAtTime(to * p, T + long * .85);
  g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v * k.v, T + Math.min(.006, long / 4)); g.gain.exponentialRampToValueAtTime(.0004, T + long); o.connect(g); g.connect(k.out); o.start(T); o.stop(T + long + .01);
}
/** A bit of hiss, from bright (from) to dull (to) or the other way around. q = how narrow. */
function hiss(k, at, from, to, long, v, q = .8, type = 'bandpass') {
  const { c, t, p } = k, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), T = t + at; s.buffer = k.air; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from * p, T); if (to !== from) f.frequency.exponentialRampToValueAtTime(to * p, T + long);
  g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v * k.v, T + Math.min(.008, long / 4)); g.gain.exponentialRampToValueAtTime(.0004, T + long); s.connect(f); f.connect(g); g.connect(k.out); s.start(T, (from % 97) / 100); s.stop(T + long + .01);
}
const tune = (k, notes, each, long, v, type) => notes.forEach((n, i) => { tone(k, i * each, n, n, long, v, type); tone(k, i * each, n * 2, n * 2, long * .6, v * .25); });

/* ---------- The sounds ---------- */
const VOICES = {
  // small things
  tap: k => { tone(k, 0, 520, 380, .05, .3, 'triangle'); hiss(k, 0, 2200, 1500, .02, .12); },
  key: k => tone(k, 0, 740, 680, .045, .22, 'triangle'),
  step: k => { tone(k, 0, 280, 190, .05, .3, 'triangle'); hiss(k, 0, 1000, 600, .035, .3); },
  place: k => { tone(k, 0, 330, 220, .07, .4, 'triangle'); hiss(k, 0, 1500, 900, .035, .45); },
  knock: k => { tone(k, 0, 420, 300, .06, .42, 'triangle'); tone(k, 0, 830, 700, .03, .14); },
  card: k => { hiss(k, 0, 3400, 1700, .07, .48, .7); tone(k, .02, 210, 160, .04, .14, 'triangle'); },
  thread: k => { tone(k, 0, 430, 340, .08, .17); hiss(k, 0, 900, 560, .05, .16, .7); }, // a needle through soft cloth
  dig: k => { hiss(k, 0, 1100, 520, .11, 1, .9); hiss(k, .03, 2300, 1300, .06, .3); },
  screw: k => { for (let i = 0; i < 3; i++) tone(k, i * .045, 900 + i * 110, 1000 + i * 110, .035, .11, 'square'); tone(k, .15, 330, 260, .06, .28, 'triangle'); },
  pin: k => { hiss(k, 0, 3000, 5200, .09, .16, 2); tone(k, .05, 1250, 1180, .16, .16); tone(k, .05, 1870, 1800, .1, .07); },
  dull: k => { tone(k, 0, 262, 230, .09, .34, 'triangle'); tone(k, 0, 524, 460, .05, .08); tone(k, .1, 220, 185, .1, .34, 'triangle'); tone(k, .1, 440, 370, .06, .08); },
  // the air
  swish: k => hiss(k, 0, 900, 2600, .13, .75, 1.1),
  whoosh: k => hiss(k, 0, 480, 1700, .3, 1.1, 1),
  poof: k => { hiss(k, 0, 1500, 420, .16, .42, .6); tone(k, 0, 210, 120, .08, .2); },
  flap: k => { hiss(k, 0, 700, 1300, .08, .7, 1.3); tone(k, 0, 300, 480, .08, .26, 'triangle'); },
  hop: k => tone(k, 0, 300, 640, .13, .3, 'triangle'),
  // hits
  bop: k => { tone(k, 0, 300, 210, .07, .42); hiss(k, 0, 1200, 800, .02, .1); },
  thud: k => { tone(k, 0, 135, 58, .17, .45); tone(k, 0, 330, 130, .11, .42, 'triangle'); hiss(k, 0, 900, 420, .07, .6); },
  bonk: k => { tone(k, 0, 240, 95, .2, .45, 'triangle'); tone(k, 0, 560, 300, .1, .34); },
  clack: k => { tone(k, 0, 2050, 1750, .035, .5); tone(k, 0, 1180, 1080, .045, .3); hiss(k, 0, 4200, 3000, .012, .3); },
  cushion: k => { tone(k, 0, 260, 170, .07, .38, 'triangle'); hiss(k, 0, 800, 480, .05, .45); },
  pocket: k => { tone(k, 0, 380, 150, .14, .45, 'triangle'); hiss(k, .03, 820, 420, .2, .6); tone(k, .12, 300, 170, .1, .34, 'triangle'); },
  slap: k => { hiss(k, 0, 1700, 900, .07, .95, .6); tone(k, 0, 260, 110, .09, .5); hiss(k, .02, 3600, 2200, .04, .3); },
  clang: k => { for (const [f, l, v] of [[520, .4, .2], [1235, .3, .13], [1930, .22, .09], [2790, .15, .06]]) tone(k, 0, f, f * .995, l, v); },
  clonk: k => { tone(k, 0, 390, 370, .16, .42, 'triangle'); tone(k, 0, 910, 890, .1, .18); },
  glass: k => { hiss(k, 0, 2400, 1300, .07, .5, .7); [1180, 1570, 990, 1860, 1320].forEach((f, i) => tone(k, .008 + i * .03, f, f * .985, .15 - i * .012, .13 - i * .014)); tone(k, 0, 330, 210, .05, .22, 'triangle'); }, // soft, more like a wind chime than a window
  crash: k => { hiss(k, 0, 1500, 320, .36, .75, .5); tone(k, 0, 300, 70, .2, .4, 'triangle'); hiss(k, .05, 3800, 1500, .14, .26, 1); },
  boom: k => { hiss(k, 0, 760, 90, .55, .7, .5, 'lowpass'); hiss(k, 0, 1400, 350, .35, .8, .6); tone(k, 0, 120, 34, .5, .5); },
  crunch: k => { for (let i = 0; i < 3; i++) hiss(k, i * .045, 1900 - i * 420, 1000 - i * 150, .05, 1.2 - i * .2, 1); },
  crack: k => { hiss(k, 0, 3300, 2200, .025, .5, 1); hiss(k, .05, 2500, 1500, .035, .42, 1); tone(k, .09, 620, 940, .09, .2); },
  boing: k => { tone(k, 0, 170, 430, .1, .4, 'triangle'); tone(k, .09, 430, 250, .09, .3, 'triangle'); tone(k, .17, 250, 380, .12, .2, 'triangle'); },
  splat: k => { hiss(k, 0, 1100, 300, .2, .8, .7); tone(k, 0, 300, 80, .16, .45); tone(k, .09, 190, 330, .07, .16); },
  ow: k => { tone(k, 0, 470, 200, .22, .32, 'triangle'); tone(k, 0, 236, 101, .24, .26, 'square'); },
  // shooting and popping
  shot: k => { tone(k, 0, 720, 260, .06, .2, 'triangle'); hiss(k, 0, 2400, 1200, .025, .1); },
  zap: k => tone(k, 0, 1500, 300, .12, .16, 'sawtooth'),
  pop: k => { tone(k, 0, 420, 1050, .06, .42); hiss(k, 0, 2600, 1800, .02, .3); },
  snip: k => { hiss(k, 0, 4300, 5200, .03, .8, 1.6); hiss(k, .055, 5600, 4600, .035, .9, 1.6); tone(k, .055, 2350, 2300, .05, .1); },
  // wet things
  drip: k => tone(k, 0, 620, 1250, .06, .26),
  splash: k => { hiss(k, 0, 2300, 700, .3, .55, .6); tone(k, .02, 420, 900, .1, .24); tone(k, .11, 360, 720, .09, .16); },
  gulp: k => { tone(k, 0, 360, 170, .09, .5); tone(k, .09, 210, 460, .09, .38); },
  gulp2: k => { tone(k, 0, 420, 100, .24, .5, 'triangle'); tone(k, .22, 160, 420, .16, .45, 'triangle'); hiss(k, 0, 800, 300, .3, .5, .7); },
  bubble: k => { tone(k, 0, 340, 760, .1, .32); tone(k, .08, 520, 1050, .09, .2); },
  sizzle: k => hiss(k, 0, 5200, 3400, .3, .26, .8),
  // animals
  squeak: k => { tone(k, 0, 1150, 1750, .06, .18, 'triangle'); tone(k, .06, 1750, 1300, .08, .15, 'triangle'); },
  quack: k => { tone(k, 0, 430, 300, .1, .24, 'sawtooth'); hiss(k, 0, 1250, 850, .1, .9, 3); },
  giggle: k => { for (let i = 0; i < 4; i++) tone(k, i * .085, 720 - i * 30, 560 - i * 30, .06, .2, 'triangle'); },
  honk: k => { tone(k, 0, 392, 388, .16, .12, 'sawtooth'); tone(k, 0, 494, 490, .16, .1, 'sawtooth'); },
  sword: k => { hiss(k, 0, 1800, 4200, .1, .24, 1.4); tone(k, .07, 1640, 1610, .22, .16); tone(k, .07, 2460, 2440, .15, .09); },
  // good news
  pip: k => { tone(k, 0, 880, 880, .07, .25); tone(k, 0, 1760, 1760, .05, .07); },
  coin: k => { tone(k, 0, 988, 988, .07, .24, 'triangle'); tone(k, .065, 1319, 1319, .24, .28, 'triangle'); tone(k, .065, 2637, 2637, .12, .05); },
  buy: k => { tone(k, 0, 660, 660, .07, .26, 'triangle'); tone(k, .07, 990, 990, .07, .26, 'triangle'); tone(k, .14, 1320, 1320, .2, .26, 'triangle'); },
  merge: k => { tone(k, 0, 390, 780, .11, .34, 'triangle'); tone(k, .08, 780, 790, .16, .26); },
  ding: k => { tone(k, 0, 1175, 1175, .4, .3); tone(k, 0, 2360, 2350, .2, .09); },
  // the three bells of an old pinball table, low and round
  bell1: k => { tone(k, 0, 440, 440, .3, .2); tone(k, 0, 1108, 1108, .1, .035); }, bell2: k => { tone(k, 0, 554, 554, .36, .22); tone(k, 0, 1397, 1397, .12, .035); }, bell3: k => { tone(k, 0, 659, 659, .5, .24); tone(k, 0, 1661, 1661, .16, .035); },
  chime: k => tune(k, [784, 1047], .08, .24, .26),
  yay: k => tune(k, [659, 784, 1047], .075, .22, .28, 'triangle'),
  win: k => tune(k, [523, 659, 784, 1047], .1, .34, .32, 'triangle'),
  jig: k => tune(k, [523, 659, 587, 698, 784], .085, .13, .2, 'triangle'),
  cuckoo: k => { tone(k, 0, 784, 780, .15, .26, 'triangle'); tone(k, .2, 622, 618, .26, .28, 'triangle'); },
  snore: k => { hiss(k, 0, 240, 640, .5, .9, .9); tone(k, 0, 92, 128, .5, .3, 'triangle'); hiss(k, .56, 700, 260, .34, .5, .8); }, // a dormouse, sound asleep
  best: k => tune(k, [523, 659, 784, 1047, 1319, 1568], .09, .38, .32, 'triangle'),
  lose: k => { tone(k, 0, 392, 385, .2, .3, 'triangle'); tone(k, .17, 330, 322, .2, .3, 'triangle'); tone(k, .34, 262, 240, .42, .32, 'triangle'); }
};
/** Make a sound. v = how loud next to usual, p = how high next to usual. The same sound twice within a blink counts as one. */
function noise(name, v = 1, p = 1) {
  if (!on || !ctx || document.hidden || ctx.state !== 'running' && Date.now() - called > 500) return; const t = ctx.currentTime; // still waking up: its clock stands still until then, so the sound comes right after
  if (t - (last[name] === undefined ? -1 : last[name]) < .045) return; last[name] = t; idle();
  VOICES[name]({ c: ctx, t: t + .002, out, air, v, p });
}

/* ---------- What to listen for in each game ---------- */
/* touch = the sound of a move, in the games where you take turns with the clock. It's heard the most, so it's a soft one.
   fx = what the little bits of news a game shows on its board sound like, by kind, or worked out by a function (e, s).
   up, down, any = [number(s, p), sound], for whenever a number about the game goes up, goes down or changes.
   A sound is a name, or [name, loudness, pitch], or nothing. watch = this game moves by itself without the shell's help, so it has to be looked at all the time. */
const num = v => typeof v === 'number' ? v : 0, sum = L => { let n = 0; for (const v of L) n += v; return n; }, count = (L, f) => { let n = 0; for (const v of L) if (f(v)) n++; return n; }, high = n => 2 ** (Math.min(n, 14) / 12);
const EARS = {
  baarricade: { up: [[s => s.c.put || 0, ['place', .9]], [s => s.c.up || 0, 'ding'], [s => s.c.sell || 0, ['dig', .6]], [s => s.c.call || 0, ['bell1', .7]], [s => s.c.clip || 0, ['tap', .35]], [s => s.c.shears || 0, ['swish', .6]], [s => s.c.comb || 0, ['flap', .4]], [s => s.c.soap || 0, ['splat', .35]], [s => s.c.dryer || 0, ['whoosh', .35]], [s => s.c.bare || 0, ['poof', .5]], [s => s.c.eat || 0, ['crunch', .8]], [s => s.c.clear || 0, 'yay'], [s => s.c.send || 0, ['hop', .5]], [s => s.c.turn || 0, ['knock', .6]], [s => s.c.shout || 0, 'honk']] },
  catchameleon: { up: [[s => s.c.blow || 0, ['bubble', .6]], [s => s.c.go || 0, ['whoosh', .5]], [s => s.c.bubble || 0, 'bubble'], [s => s.c.rub || 0, ['swish', .3]], [s => s.c.push || 0, ['boing', .6]], [s => s.c.hold || 0, ['bop', .8]], [s => s.c.slip || 0, ['swish', .9]], [s => s.c.pop || 0, 'pop'], [s => s.c.got || 0, 'chime'], [s => s.c.bonk || 0, 'bonk'], [s => s.c.splash || 0, ['splat', .3]], [s => s.c.rustle || 0, ['swish', .25]], [s => s.c.shut || 0, ['knock', .35]], [s => s.c.look || 0, ['tap', .4]], [s => s.c.hop || 0, ['hop', .3]], [s => s.c.dash || 0, ['whoosh', .4]]] },
  trapdormouse: { up: [[s => s.c.put || 0, ['place', .9]], [s => s.c.back || 0, ['tap', .8]], [s => s.c.door || 0, ['knock', .9]], [s => s.c.none || 0, ['step', .5]], [s => s.c.come || 0, ['step', .3]], [s => s.c.boo || 0, ['whoosh', .8]], [s => s.c.trap || 0, ['clack', .6]], [s => s.c.drip || 0, ['splash', .5]], [s => s.c.zap || 0, ['shot', .7]], [s => s.c.bunny || 0, ['hop', .8]], [s => s.c.spider || 0, ['boing', .6]], [s => s.c.honey || 0, ['splat', .4]], [s => s.c.chill || 0, ['glass', .3]], [s => s.c.music || 0, ['jig', .9]], [s => s.c.clock || 0, 'cuckoo'], [s => s.c.helm || 0, ['clonk', .5]], [s => s.c.flee || 0, ['poof', .6]], [s => s.c.chain || 0, s => ['pip', .8, high(Math.min(s.chain, 13) * 2 - 6)]], [s => s.c.fall || 0, ['swish', .7]], [s => s.c.land || 0, ['cushion', .7]], [s => s.c.bonk || 0, ['bonk', .7]], [s => s.c.tumble || 0, ['bop', .4]], [s => s.c.ready || 0, 'chime'], [s => s.c.snore || 0, 'snore'], [s => s.c.nest || 0, 'dull'], [s => s.c.dawn || 0, 'yay']] },
  bicepanda: { up: [[s => s.c.go || 0, 'tap'], [s => s.c.hit || 0, ['bop', .8]], [s => s.c.gold || 0, 'ding'], [s => s.c.slip || 0, ['squeak', .7]], [s => s.c.red || 0, 'ow'], [s => s.c.block || 0, 'clack'], [s => s.c.warn || 0, ['pip', .8]], [s => s.c.shove || 0, 'bonk'], [s => s.c.lock || 0, 'clang'], [s => s.c.tug || 0, ['step', .55]], [s => s.c.saved || 0, 'chime'], [s => s.c.back || 0, ['thud', .8]], [s => s.c.bang || 0, 'boom'], [s => s.c.ouch || 0, ['thud', 1]]] },
  raccoonival: { up: [[s => s.c.go || 0, 'tap'], [s => s.c.pump || 0, ['poof', .5]], [s => s.c.pop || 0, 'slap'], [s => s.c.turn || 0, ['swish', .6]], [s => s.c.look || 0, 'bell1'], [s => s.c.ouch || 0, ['ow', .8]], [s => s.c.out || 0, ['poof', .7]], [s => s.c.gallop || 0, ['step', .7]], [s => s.c.bump || 0, ['bop', .7]], [s => s.c.splash || 0, ['splat', .6]], [s => s.c.fake || 0, ['card', .8]], [s => s.c.now || 0, 'bell2'], [s => s.c.ding || 0, 'chime'], [s => s.c.throw || 0, ['swish', .8]], [s => s.c.catch || 0, ['place', .8]], [s => s.c.hiss || 0, ['step', .5]], [s => s.c.boom || 0, ['boom', .6]], [s => s.c.tick || 0, ['key', .6]], [s => s.c.stop || 0, 'knock'], [s => s.c.jump || 0, ['hop', .7]], [s => s.c.rope || 0, ['swish', .5]], [s => s.c.splat || 0, ['step', .25]], [s => s.c.cut || 0, 'card'], [s => s.c.beat || 0, ['tap', .3]], [s => s.c.sit || 0, ['place', .8]], [s => s.c.shuffle || 0, ['swish', .45]], [s => s.c.lock || 0, ['knock', .5]], [s => s.c.win || 0, 'yay'], [s => s.c.lose || 0, 'dull']] },
  reelephant: { up: [[s => s.c.crank || 0, ['pin', .35]], [s => s.c.creak || 0, ['squeak', .35]], [s => s.c.sign || 0, ['pip', .8]], [s => s.c.run || 0, ['swish', .7]], [s => s.c.splash || 0, ['splash', .7]], [s => s.c.dip || 0, ['drip', .8]], [s => s.c.lift || 0, ['splash', .45]], [s => s.c.nibble || 0, ['drip', .5]], [s => s.c.bite || 0, ['gulp', .9]], [s => s.c.tap || 0, ['tap', .6]], [s => s.c.turn || 0, ['whoosh', .5]], [s => s.c.hook || 0, ['bubble', .7]], [s => s.c.sting || 0, ['zap', .5]], [s => s.c.catch || 0, 'ding'], [s => s.c.lost || 0, 'dull']] },
  tiltapia: { up: [[s => s.c.flip || 0, ['step', .8]], [s => s.c.rubber || 0, ['step', .5]], [s => s.c.wall || 0, ['knock', .3]], [s => s.c.bump || 0, ['bop', .9]], [s => s.c.sling || 0, ['bop', .7]], [s => (s.c.drop || 0) + (s.c.stand || 0), ['knock', .8]], [s => s.c.ten || 0, 'bell1'], [s => s.c.hundred || 0, 'bell2'], [s => s.c.thousand || 0, 'bell3'], [s => s.c.plunge || 0, ['shot', .7]], [s => s.c.clam || 0, 'gulp2'], [s => (s.c.kick || 0) + (s.c.eel || 0) + (s.c.save || 0), 'boing'], [s => s.c.both || 0, 'yay'], [s => s.c.extra || 0, 'chime'], [s => s.c.nudge || 0, ['thud', .6]], [s => s.c.tilt || 0, 'dull'], [s => s.c.drain || 0, ['poof', .9]]] },
  jackpotamus: {}, pocketopus: {}, belltoll: {}, hauntback: {}, swapossum: {}, // these see to it themselves
  dominoceros: {}, jumblebee: {}, cribbit: {}, rummynant: {}, hartbreak: { touch: 'card' }, hideandsink: { touch: 'place' }, cryptoad: { touch: 'key' }, ladderbug: { touch: 'place' }, rookery: { touch: 'place' }, spellephant: { touch: 'place' }, lettuceguess: { touch: 'key', up: [[(s, p) => { const t = p.duo ? s.set ? s.w : null : p.word; let n = 0; if (t) for (const k of s.g) if (!t.toLowerCase().includes(k)) n++; return n; }, 'crunch'], [(s, p) => { const t = p.duo ? s.set ? s.w : null : p.word; let n = 0; if (t) for (const k of s.g) if (t.toLowerCase().includes(k)) n++; return n; }, 'pop']] }, pairanha: { up: [[s => s.slip, 'crunch'], [s => s.pts[0] + s.pts[1], 'chime'], [s => s.n, 'drip']] }, alpacards: { touch: 'card', up: [[s => s.tops, 'chime']] }, crosswarthog: { touch: 'key' }, crackatoo: { touch: 'place', up: [[s => s.g.length, 'clack']] }, purramid: { touch: 'card', up: [[s => s.f, ['chime', .7]]], down: [[s => s.w.length, ['card', .8]]] }, shedgehog: { touch: 'card' }, parrotdice: { touch: 'place' },
  pigpenny: { touch: 'key' },
  crabacus: { touch: 'place' },
  guesstimoose: { touch: 'key' },
  addergator: { touch: 'place' },
  pearweight: { touch: 'key' },
  timestable: { up: [[s => s.ok, 'hop'], [s => s.no, 'dull'], [s => s.run && s.run % 10 === 0 ? 1 : 0, 'chime'], [s => s.typed.length, ['key', .6]]] },
  biggerbite: { touch: 'key' },
  sumflower: { touch: 'key' },
  kittenbox: { up: [[s => s.b.length, 'place']], down: [[s => s.b.length, 'swish']] },
  tenants: { down: [[s => s.g.length ? s.g.filter(Boolean).length : 0, 'hop']], up: [[s => s.c, 'step']] },
  foldilocks: { up: [[s => (s.b || []).filter(L => L.length > 5).length, 'merge'], [s => (s.b || []).reduce((n, L) => n + L.length, 0), 'snip']], down: [[s => (s.b || []).reduce((n, L) => n + L.length, 0), 'step']] }, // the belt makes its own sounds
  numbskull: { touch: 'key' }, tallymark: { touch: 'key' }, vaultword: { touch: 'key' }, alphabroth: { touch: 'drip' }, skyspell: { touch: 'chime' }, foglight: { touch: 'key' }, marshwalk: { touch: 'place' }, rootwork: { touch: 'place' }, molehush: { touch: ['dig', .65] }, stitchery: { touch: 'thread' }, tumbledye: { touch: 'place' },
  tombstack: { touch: 'card' }, suitcase: { touch: 'card' }, spider: { touch: 'card', up: [[s => s.f.length, 'chime']], down: [[s => s.st.length, 'swish']] }, wordkin: { touch: 'card' }, cardigan: { touch: 'card', up: [[s => s.n, 'chime'], [s => s.f.reduce((a, b) => a + b, 0), s => ['place', .9, 1 + .07 * Math.max(0, ...s.r.map(t => t < 0 ? 0 : s.f[t]))]]] }, shellmates: { touch: ['clack', .5] }, benchfeud: { touch: 'knock' }, slimeslide: { touch: 'bubble' }, toadstool: { touch: 'hop' }, screwloose: { touch: 'screw' }, wafflock: { touch: 'place', up: [[s => s.eaten, 'crunch']] },
  tugpin: { touch: 'pin' }, knightsum: { touch: 'sword' }, honkout: { touch: 'whoosh' }, breadroll: { touch: 'place' }, tailspin: { touch: 'squeak', up: [[s => s.b, 'bonk']] }, fixflop: { up: [[s => s.d.length, 'chime'], [s => s.x.length, 'clang']], touch: 'tap' }, bubblyak: { touch: 'shot', up: [[s => s.score, 'pop']] },
  fizzbluff: { touch: 'gulp', down: [[s => s.v[0], 'ow'], [s => s.v[1], 'splash']] },
  nogginfair: { up: [[s => num(s.right) + num(s.hooked) + num(s.len) + num(s.n) + num(s.k), 'pip'], [s => num(s.wrong) + num(s.slips) + num(s.missed) + num(s.miss) + num(s.early) + num(s.off) + num(s.bad), 'dull']], down: [[s => num(s.lit), 'dull']] },
  batwatch: { up: [[s => s.hit.length, 'ding'], [s => s.miss.length, 'dull']] }, brewswitch: { up: [[s => s.got, 'bubble']], down: [[s => s.lit, 'dull']] },
  armadodge: { fx: { fig: 'pip', open: 'chime', ow: 'bonk', home: 'yay' } },
  paddlepus: { fx: { hit: ['bop', .7], wall: ['pip', .5], duck: 'squeak', splash: 'splash' } },
  puckupine: { fx: { hit: ['clack', .7], wall: ['knock', .5], goal: 'chime', ow: 'honk' } },
  moovaders: { fx: { shot: ['swish', .4], fed: ['pop', .6], ow: 'splat', gold: 'coin', straw: ['dull', .3], step: ['thud', .25] } },
  meteorca: { fx: { shot: ['pip', .4], crack: ['crack', .6], pop: ['pop', .7], ow: 'ow', gold: 'coin', hey: 'boing' } },
  jaywalk: { fx: { hop: ['hop', .5], bonk: 'honk', splash: 'splash', bush: 'crunch', late: 'ow', home: 'chime' } },
  swarmadillo: { fx: { shot: ['pip', .35], pop: ['pop', .7], big: ['crunch', .7], tick: ['clack', .4], dive: ['whoosh', .35], ow: 'ow', lost: 'squeak', gold: 'chime' } },
  cubunny: { fx: { hop: ['hop', .5], lit: ['ding', .5], dark: ['dull', .6], ow: 'ow', cloud: 'whoosh', hatch: 'crack', thump: ['thud', .2], gold: 'coin', clear: 'chime' } },
  gopherit: { fx: { up: ['pop', .35], bonk: ['bonk', .8], gold: 'coin', pot: 'clang', miss: ['dull', .4], cheep: ['squeak', .3], ow: 'squeak', lost: 'crunch' } },
  steadyteddy: { fx: { thorn: 'ow', bee: 'zap', flag: 'ding', gold: 'coin', honey: 'chime' } },
  wombomb: { fx: { put: 'place', splat: ['splat', .9], hay: ['crunch', .4], bye: 'pop', gold: 'coin', open: 'chime', home: 'ding', ow: 'ow' } },
  newtron: { fx: { turn: ['pip', .3], pop: 'zap', ow: 'ow', gold: 'coin', win: 'chime' } },
  barkeep: { fx: { pour: ['swish', .6], sip: ['gulp', .7], catch: ['clack', .5], spill: 'splash', crash: 'crash', dog: 'ow', happy: 'coin', gold: 'chime', door: ['knock', .25] } },
  cupybara: { fx: { slide: ['swish', .4], down: ['place', .6], yes: 'chime', no: 'dull' } },
  triviper: { up: [[s => s.a.filter(k => k === 0).length, 'crunch'], [s => s.a.filter(k => k !== 0).length, 'dull']] },
  flagmingo: { up: [[s => s.a.filter(k => k === 0).length, 'splash'], [s => s.a.filter(k => k !== 0).length, 'dull']] },
  quizzard: { up: [[s => s.use.length, 'card'], [s => s.say.filter(q => q[1] === 0 && q[0] === s.who).length, 'chime'], [s => s.say.filter(q => q[1] !== 0 && q[1] < 4 && q[0] === s.who).length, 'dull']] },
  spinguin: { up: [[s => s.n, 'clack'], [s => s.why && s.why[1] === 'hit' ? s.g.length : 0, 'chime'], [s => s.why && s.why[1] === 'miss' ? s.g.length : 0, 'dull'], [s => s.why && s.why[1] === 'splash' ? s.n : 0, 'splash'], [s => s.why && s.why[1] === 'slip' ? s.n : 0, 'boing'], [s => s.typed.length, 'key'], [s => (s.by || []).length, 'best']] },
  turtillery: { up: [[s => s.n, 'swish'], [s => s.fly ? 0 : s.d.length, 'splat'], [s => s.k || 0, 'coin']] },
  rummarmot: { up: [[s => s.t.flat().length, 'step'], [s => s.k, 'place'], [s => s.n, 'chime']] },
  bobblebrawl: { fx: { yum: 'gulp', hit: ['bop', .8], down: 'poof', dash: ['swish', .6], ring: 'chime' }, up: [[s => s.A[0].out ? 1 : 0, 'ow']] },
  cabbage: { fx: { bump: 'crash', coin: e => e.n ? 'coin' : 'swish', time: 0, hot: 'whoosh', fix: 'chime', say: e => e.bad ? 'dull' : 'ding' } },
  crumbguard: { fx: e => e.boom ? 'boom' : e.gone ? 'poof' : e.bad ? 'ow' : e.t === 'Crunch!' ? 'crunch' : 'pip', up: [[s => s.shots.length, ['shot', .4]], [s => count(s.g, o => o), 'place']] },
  dampduke: { up: [[s => s.pop ? 1 : 0, s => ['pop', 1, high(s.chain * 2 - 2)]], [s => s.swap ? 1 : 0, 'swish'], [s => s.stirred ? 1 : 0, 'whoosh'], [s => s.water > .8 ? 1 : 0, 'bubble']] },
  digsplash: { up: [[s => Math.floor(s.c.dig / 7), ['dig', .45]], [s => s.go, ['whoosh', .5]], [s => s.c.pearl, ['coin', .7]], [s => s.c.boom, ['boom', .7]], [s => s.c.sting, ['ow', .7]], [s => Math.ceil(s.c.hiss / 5), ['sizzle', .4]], [s => s.c.gate, ['clonk', .7]], [s => s.c.bonk, ['bonk', .6]], [s => s.c.flop, ['flap', .4]], [s => s.c.splash, 'splash'], [s => s.end ? 1 : 0, 'dull']] },
  dinomerge: { fx: e => e.pop ? e.t ? 'merge' : 'crack' : e.bad ? 'ow' : 'clang', up: [[s => s.shots.length, ['shot', .35]]] },
  finmunch: { fx: e => e.good ? 'gulp' : 'ow' },
  flapjackal: { fx: { puff: 'flap', past: 'pip', splat: 'splat', none: 'dull' } },
  flingdom: { fx: { cap: 'clack', dust: 'thud', hit: ['crunch', .7], house: 'crunch', shell: 'coin', word: e => e.bad ? 'dull' : 0 }, up: [[s => count(s.e, e => e.w === 1), 'hop'], [s => s.b.length, 'shot'], [s => s.in, 'splash'], [s => sum(s.u), 'buy']] },
  hippocopter: { fx: { dust: ['boing', .9, .8], bite: 'coin', word: e => e.bad ? 'dull' : 'chime' }, up: [[s => s.ph === 'fly' ? 1 : 0, 'whoosh'], [s => s.spin, 'flap'], [s => s.wet === 1 ? 1 : 0, 'splash'], [s => s.wet === 2 ? 1 : 0, 'zap'], [s => sum(s.u), 'buy']] },
  javalanche: { fx: { bits: 'crunch', boom: 'boom', chip: 'knock', yum: 'pip', hop: 'bop', slide: 'step', word: e => /left|Last/.test(e.t) ? 'ow' : e.bad ? 'dull' : 'chime' } },
  llamaslam: { fx: { slap: e => ['slap', .45 + Math.min(1, e.m[0] / 150) * .75], clang: 'clang', clonk: 'clonk', potoff: 'clang', boing: 'boing', pop: 'pop', tickle: 'giggle', sting: 'ow', took: 'dull', fled: 'whoosh' }, up: [[s => s.got, 'pip']] },
  quackrush: { fx: e => e.good ? 'quack' : 'ow', up: [[s => s.fight >> 3, ['bop', .7]]] },
  quillpop: { fx: { pop: 'pop', ow: 'ow', saved: 'boing', gift: 'coin', open: 'chime', miss: 0, clear: 'yay', dent: 'clang', dark: 0 }, up: [[s => s.shots, ['shot', .7]]] },
  routerunner: { fx: { dust: (e, s) => s.v > 0 ? 'hop' : ['step', .8], none: 'dull', crash: 'crash' }, up: [[s => s.d && !s.over ? 1 : 0, 'swish'], [s => Math.floor(s.x / 100), 'chime']] },
  shatterpillar: { fx: { crack: e => ['glass', .55 + Math.min(.5, e.L.length * .07), 1.12 - Math.min(.3, e.L.length * .03)], fruit: 'coin', ring: 'ding', clank: ['clonk', .7], rustle: ['poof', .7], bump: 'bonk', splat: ['splat', .3], none: 'dull', ripe: 'chime', land: ['whoosh', .5], room: ['chime', .6] }, up: [[s => s.used, ['swish', .55]]] },
  slothquake: { fx: { crash: 'bonk', hat: 'poof', none: 'dull', word: 'chime' }, up: [[s => s.fl, 'pip'], [s => s.y > 0 ? 1 : 0, 'hop'], [s => s.sl > 0 ? 1 : 0, 'swish'], [s => s.over ? 1 : 0, 'thud']], any: [[s => s.l, ['swish', .6]], [s => s.D, 'whoosh']] },
  congaroo: { up: [[s => s.shots, ['shot', .6]], [s => s.hits, ['clack', .4]], [s => s.clicks, ['clack', .6]], [s => s.bursts, s => ['pop', 1, high((s.chain - 1) * 4)]], [s => s.gifts, 'chime'], [s => s.got, 'coin'], [s => s.swaps || 0, ['place', .7]], [s => s.hops || 0, 'boing'], [s => s.e === 1 ? 1 : 0, 'yay'], [s => s.e === 2 ? 1 : 0, 'gulp2'], [s => s.e === 3 ? 1 : 0, 'dull']] },
  snipmunk: { up: [[s => s.k, s => ({ r: 'snip', h: 'snip', b: 'pop', p: 'poof', z: 'clack' })[(s.did || '').trim().split(' ').pop()[0]]], [s => s.u, 'bubble'], [s => s.j || 0, 'whoosh'], [s => sum(s.g), 'coin'], [s => s.w || 0, 'boing'], [s => s.e === 1 ? 1 : 0, 'gulp'], [s => s.e > 1 ? 1 : 0, 'dull']] },
  snowvolley: { fx: e => e.puff ? 'poof' : e.good ? 'chime' : 'ow', up: [[s => s.balls.length, ['shot', .3]]] },
  souperball: { up: [[s => s.k, 'snip'], [s => count(s.o, v => v > 0), 'splash'], [s => count(s.o, v => v < 0), 'splat'], [s => s.jt || 0, 'boing'], [s => sum(s.r), 'knock'], [s => count(s.g, v => v), 'coin'], [s => s.j, 'pop']] },
  bumpiter: { watch: true, up: [[s => s.n, 'swish'], [s => s.score, (s, by) => ['merge', 1, 1.5 / high(Math.sqrt(by * 2))]]] },
  gravegulp: { watch: true, up: [[s => s.n, s => ['pop', .7, 1.25 / high(Math.min(12, Math.sqrt(s.holes[0].m)))]], [s => s.holes[0].dash, 'whoosh'], [s => count(s.holes, h => h.out), 'gulp2']], down: [[s => s.jar.length, 'chime']] },
  hordeline: { watch: true, up: [[s => count(s.o, o => o === 1), 'chime'], [s => s.l.length, 'swish'], [s => sum(s.did), 'zap']], down: [[s => count(s.o, o => o === 1), 'ow']] }
};
let G = null, S = null, was = null, heard = new WeakSet(), loop = 0, moves = 0;
const play = (q, s, by) => { if (typeof q === 'function') q = q(s, by); if (!q) return 0; if (typeof q === 'string') noise(q); else noise(...q); return 1; };
const numbers = (E, s, p) => ['up', 'down', 'any'].map(k => (E[k] || []).map(r => r[0](s, p)));
/** Compare the game with how it was a moment ago, and sound out what happened. moved = the player just made a move. */
function hear(g, moved) {
  if (!on || !g) return; const E = EARS[g.g.id], s = g.s; if (!E) { if (moved) noise('tap'); return; }
  if (g !== G || s !== S) { G = g; S = s; was = numbers(E, s, g.p); heard = new WeakSet(Array.isArray(s.fx) ? s.fx.filter(e => typeof e === 'object') : []); if (E.watch && !loop) loop = requestAnimationFrame(look); return; } // another game, or another moment in this one
  let n = 0; if (E.fx && Array.isArray(s.fx)) for (const e of s.fx) if (!heard.has(e)) { heard.add(e); const q = typeof E.fx === 'function' ? E.fx(e, s) : E.fx[e.k]; n += play(typeof q === 'function' ? q(e, s) : q, s); }
  const now = numbers(E, s, g.p); ['up', 'down', 'any'].forEach((k, a) => (E[k] || []).forEach((r, i) => { const d = now[a][i] - was[a][i]; if (k === 'up' ? d > 0 : k === 'down' ? d < 0 : d) n += play(r[1], s, d); })); was = now;
  if (moved && !n && E.touch) { const now = Date.now(), run = now - moves < 220; moves = now; const [name, v = 1] = [].concat(E.touch); noise(name, run ? v * .55 : v); } // a whole row in one go stays soft
}
function look() { loop = 0; if (!on || !G || !G.alive()) { G = null; return; } hear(G); loop = requestAnimationFrame(look); }
/** Turn sounds on or off. tapped = by hand just now, so they may start right away. */
function sounds(yes, tapped) { on = yes; G = null; if (!yes && ctx) ctx.suspend().catch(() => {}); if (yes && tapped) wake(); }
addEventListener('pointerup', wake, true); addEventListener('click', wake, true); addEventListener('keydown', wake, true); addEventListener('pointerdown', () => { if (ctx) wake(); }, true); // once it's been allowed, it can start a moment sooner
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else wake(); });
Object.assign(ZOG, { noise, hear, sounds, quiet: () => !on, VOICES, EARS, hush });
}
