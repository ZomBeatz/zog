/* Hordeline: link your crypts to others and march zombie hordes across to capture them all. */
{
const { rng, int, pick, shuffle, range } = ZOG;
const W = 10, H = 13.4, CAP = 60, MID = 7;
const MARCH = 'march';
/* think = seconds between a rival's moves, slip = how sloppy its choices are, vigor = how fast its crypts raise zombies,
   grudge = how much rivals prefer you to each other,
   judge = how good the stand-in player is that must be able to win every battle. */
const LV = {
  easy:   { rivals: 1, extra: [2, 3], think: 3.4, slip: .85, vigor: .78, rush: 0, mine: 20, theirs: 16, judge: [3, .8, 0], kinds: [1] },
  medium: { rivals: 1, extra: [3, 4], think: 2.4, slip: .55, vigor: .92, rush: .35, mine: 20, theirs: 20, judge: [2.4, .5, .5], kinds: [1, 2, 3], traps: 1 },
  hard:   { rivals: 2, extra: [3, 4], think: 1.9, slip: .3, vigor: 1.05, rush: .7, grudge: 8, mine: 20, theirs: 18, judge: [2, .4, .7], kinds: [1, 2, 3, 4], traps: 1 },
  expert: { rivals: 3, extra: [2, 2], think: 1.8, slip: .3, vigor: .82, rush: 1, grudge: 1.2, mine: 20, theirs: 18, judge: [1.6, .25, 1], kinds: [1, 2, 3, 4] }
};
/* The March: endless stages, all made by the game. Every ten stages is a land that brings something new and ends with a boss in a keep. */
const LANDS = ['Dust Flats', 'Gloom Mire', 'Frostbite Pass', 'Cinder Reach', 'Rustgate', 'Midnight Keep'];
const landName = c => LANDS[c % 6] + (c > 5 ? ' ' + (Math.floor(c / 6) + 1) : '');
function stage(num) {
  const land = Math.floor((num - 1) / 10), c = Math.min(5, land), k = (num - 1) % 10, boss = k === 9, t = Math.min(1, (num - 1) / 70), mix = (a, b) => +(a + (b - a) * t).toFixed(2);
  const rivals = boss || c < 2 ? 1 : c === 2 ? 1 + (k % 3 === 2) : c === 3 ? 1 + k % 2 : c === 4 ? 2 : k % 3 === 2 ? 3 : 2;
  const L = [['field', 'lanes', 'ring'], ['river', 'field', 'fences'], ['ring', 'field', 'river', 'lanes'], ['fences', 'ring', 'field'], ['gates', 'river', 'lanes', 'gates', 'ring'], ['gates', 'field', 'ring', 'fences', 'lanes', 'river', 'field']][c];
  return { rivals, wait: boss ? 7 : 2.5, extra: boss ? [3 + (c > 1), 4] : rivals === 3 ? [2, 2] : rivals === 2 ? [3, 4] : [c ? 3 : 2, c > 1 ? 4 : 3], think: mix(3.4, 1.8), slip: mix(.85, .25), vigor: +(mix(.72, 1) * (rivals === 3 ? .88 : boss ? .82 : 1)).toFixed(2), rush: num < 8 ? 0 : mix(.2, 1), grudge: rivals === 2 ? 6 : 1.5,
    mine: boss ? 26 : 20, theirs: boss ? Math.min(50, 34 + land * 3) : 14 + c, judge: [mix(3, 1.7), mix(.8, .3), t], kinds: [[1], [2, 1], [3, 1, 2], [6, 3, 1], [4, 1, 2, 3], [1, 2, 3, 4, 6]][c],
    must: k === 0 ? [0, 2, 3, 6, 4, 0][land] || 0 : num === 5 ? 1 : 0, place: num === 11 ? 'river' : num === 41 ? 'gates' : L[(k + land) % L.length], traps: c === 2 && k > 2 || c > 2 && k % 3 === 1 ? 1 : 0, boss, powers: num < 4 ? 0 : num < 6 ? 1 : num < 8 ? 2 : 3, land: land % 6 };
}
/** What a stage shows for the first time. */
const NEWS = { 4: 'New: brains! Capture crypts to earn them, then spend them on Raise.', 5: 'New: churches raise zombies faster.', 6: 'New power: Freeze stops every rival for 5 seconds.', 8: 'New power: Hex a rival crypt to wipe out 15 of its zombies.', 10: "Boss! Its keep holds 100 zombies. Don't let it fill up.",
  11: 'New: forts take half damage, and hordes can cross water only at a bridge.', 21: 'New: archer towers shoot hordes that pass close by.', 24: 'New: bear traps catch the first few zombies to step in.', 31: 'New: cannons blast whole groups of zombies.', 41: 'New: brute pits send brutes, each worth three. Gates open and close every 6 seconds.', 51: 'Everything at once from here on. Good luck!' };
// Crypt kinds: 0 plain, 1 bone church (raises zombies faster), 2 fort (each attacker counts half), 3 archer tower (shoots passing hordes), 4 brute pit (slow brutes worth three), 5 keep (the boss's, holds more), 6 cannon (blasts passing hordes).
const RATE = [.95, 1.5, .95, .8, 1.05, 1.25, .75], PACE = 1.9, REACH = [2.7, 3.6], RELOAD = [1, 3.5], BLAST = .75, FEED = .5, MOON = 120; // FEED = what each zombie on an extra line costs the crypt; MOON = when attackers start counting double
const BRUTE = 3, TRAP = 8, GATE = 6, BRAINS = 6, COST = [2, 3, 3], ICE = 5, capOf = (p, i) => p.kind[i] === 5 ? 100 : CAP;
const dist = (x, y) => Math.sqrt(x * x + y * y); // not Math.hypot, which can round differently from one browser to the next
const slots = n => n >= 30 ? 3 : n >= 10 ? 2 : 1, holds = n => n >= 15 ? 3 : n >= 4 ? 2 : 1; // lines you may add, and lines it can keep up

const near = (px, py, a, b, c, d) => { const q = Math.max(0, Math.min(1, ((px - a) * (c - a) + (py - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return dist(px - a - q * (c - a), py - b - q * (d - b)); };
const cross = (a, b, c, d, e, f, g, h) => { const s = (x1, y1, x2, y2, x3, y3) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1); return s(a, b, c, d, e, f) * s(a, b, c, d, g, h) < 0 && s(e, f, g, h, a, b) * s(e, f, g, h, c, d) < 0; };
const open = (p, i, j) => { const [a, b] = p.at[i], [c, d] = p.at[j]; return i !== j && p.at.every(([x, y], k) => k === i || k === j || near(x, y, a, b, c, d) > .8) && p.walls.every(w => !cross(a, b, c, d, ...w)); };
const tables = new WeakMap();
/** Distances and open paths between every pair of crypts, worked out once per battle. */
function table(p) {
  let t = tables.get(p); if (t) return t; const N = range(p.at.length);
  t = { far: N.map(i => N.map(j => dist(p.at[i][0] - p.at[j][0], p.at[i][1] - p.at[j][1]))), clear: N.map(i => N.map(j => open(p, i, j))) };
  const along = (i, j, x, y) => ((x - p.at[i][0]) * (p.at[j][0] - p.at[i][0]) + (y - p.at[i][1]) * (p.at[j][1] - p.at[i][1])) / t.far[i][j];
  t.traps = N.map(i => N.map(j => i === j ? [] : (p.traps || []).map(([x, y], q) => [q, along(i, j, x, y), near(x, y, ...p.at[i], ...p.at[j])]).filter(e => e[2] < .5 && e[1] > .6 && e[1] < t.far[i][j] - .6)));
  t.gates = N.map(i => N.map(j => { const g = i !== j && (p.gates || []).find(w => cross(...p.at[i], ...p.at[j], ...w)); return g ? t.far[i][j] * (g[1] - p.at[i][1]) / (p.at[j][1] - p.at[i][1]) : 0; })); // gates always lie flat across the field
  tables.set(p, t); return t;
}
/** Can a horde march straight from i to j? */
const clear = (p, i, j) => table(p).clear[i][j], far = (p, i, j) => table(p).far[i][j];

const shut = (p, s) => p.gates && p.gates.length && Math.floor(s.t / GATE) % 2 === 0;

/* State: o = owner and n = zombies of each crypt, up = how far along the next zombie is, zap = each tower's reload, l = lines [from, to],
   z = marching zombies [from, to, owner, distance walked, lane, crypts passed through, 1 if rushing, strength], th = when each rival moves next, k = random counter,
   tr = what each bear trap can still catch, b = your brains, ice = when the rivals thaw, kit = your upgrades, did = your tally: crypts taken, lost, rushes, powers used. */
const outOf = (s, i) => s.l.filter(e => e[0] === i), joined = (s, i, j) => s.l.some(e => e[0] === i && e[1] === j);
/** Add a line. With no line to spare, it takes the place of old, if given. */
function link(p, s, i, j, old) {
  if (joined(s, i, j) || !clear(p, i, j)) return false;
  if (outOf(s, i).length >= slots(s.n[i])) { if (!old) return false; unlink(s, ...old); }
  if (s.o[i] === s.o[j]) s.l = s.l.filter(e => !(e[0] === j && e[1] === i)); // no sending back and forth
  s.l.push([i, j]); return true;
}
const unlink = (s, i, j) => { s.l = s.l.filter(e => !(e[0] === i && e[1] === j)); };
const lane = s => (s.c = ((s.c || 0) + 1) % 3);
const canRush = (s, i) => s.n[i] >= 10 && s.l.some(e => e[0] === i);
/** Half of a crypt's zombies charge out along its lines at once, at double pace. */
function rush(p, s, i) {
  if (!canRush(s, i)) return 0; const out = outOf(s, i), m = Math.floor(s.n[i] / 2); s.n[i] -= m;
  const big = p.kind[i] === 4 ? BRUTE : 1;
  for (let q = 0, left = m; left > 0; q++, left -= big) s.z.push([i, out[q % out.length][1], s.o[i], .5 - Math.floor(q / out.length) * (big > 1 ? .4 : .2), lane(s), 0, 1, Math.min(big, left)]);
  if (s.o[i] === 1) s.did[2]++; return m;
}
/** Your powers: 0 raise (6 zombies in each of your crypts), 1 freeze (rivals stop), 2 hex (a rival crypt loses 15). */
const ready = (p, s, k) => k < (p.powers || 0) && s.b >= COST[k];
function cast(p, s, k, j) {
  if (!ready(p, s, k) || k === 2 && !(s.o[j] > 1)) return false;
  s.b -= COST[k]; s.did[3]++;
  if (k === 0) s.o.forEach((o, i) => { if (o === 1) s.n[i] = Math.min(capOf(p, i), s.n[i] + 6); }); else if (k === 1) s.ice = s.t + ICE; else s.n[j] = Math.max(0, s.n[j] - 15);
  return true;
}
const pace = (p, s, i) => RATE[p.kind[i]] * (.85 + s.n[i] / 75) * (s.o[i] > 1 ? p.vigor : 1 + .04 * s.kit[1]); // fuller crypts raise zombies faster

/** What strong play cares about. These numbers came from the game playing itself many thousands of times. */
const WISE = { pit: 2.91, keep5: 13.1, cannon: 2.81, crowd: 0.69, foe: 61.2, church: 1.71, fort: 0.95, tower: 2.6, save: 25.4, saveT: 30.3, calm: 0.07, grow10: 0.05, grow30: 0.32, keep: 4.93, thrift: 1.4, least: 0.55, stall: 0.43, home: 0.44, dash: 0.92, brim: 0.21, guard: 2.81, relay: 1.07, relayN: 3.46, swap: 0.5 };
/** Where a marcher is on the field. */
const spot = (p, z) => { const [a, b] = p.at[z[0]], [c, d] = p.at[z[1]], t = z[3] / far(p, z[0], z[1]); return [a + (c - a) * t, b + (d - b) * t]; };
/** One move for a side. slip 0-1 is how sloppy it is, dash 0-1 how readily it rushes. Returns what it did. */
function decide(p, s, who, slip = 0, dash = 1, K = WISE) {
  const r = rng(p.seed + s.k++ * 7919), N = s.o.length, all = range(N), rate = all.map(i => pace(p, s, i)), busy = all.map(i => outOf(s, i).length);
  const help = all.map(() => 0), harm = all.map(() => 0), aid = all.map(() => 0), foe = all.map(() => 0); // lines and marchers for and against each crypt
  for (const [i, j] of s.l) if (s.o[i] === who) help[j] += rate[i]; else harm[j] += rate[i];
  for (const z of s.z) if (z[2] === who) aid[z[1]] += z[7]; else foe[z[1]] += z[7];
  const blur = () => 1 + (r() - .5) * 1.6 * slip, tough = j => p.kind[j] === 2 ? 2 : 1, spend = j => busy[j] ? (busy[j] - 1) * rate[j] * FEED : -rate[j]; // extra lines drain, no lines grow
  const falls = all.map(j => { // seconds until one of mine is lost, if nothing changes
    if (s.o[j] !== who) return 99; const left = s.n[j] + aid[j] - foe[j] / tough(j), drain = harm[j] / tough(j) - help[j] + spend(j);
    return left <= 0 ? 0 : harm[j] + foe[j] > 0 && drain > 0 ? left / drain : 99;
  });
  const front = i => all.some(j => s.o[j] !== who && clear(p, i, j)), moves = [];
  const need = j => (s.n[j] + 1) * tough(j) - aid[j], back = j => s.o[j] ? tough(j) * (Math.max(-harmOf(j), -spend(j))) : 0, harmOf = j => busy[j] ? (busy[j] - 1) * rate[j] * FEED : 0;
  const others = new Set(s.o.filter(o => o && o !== who)).size, crowd = others > 2 ? K.crowd * K.crowd : others > 1 ? K.crowd : 1; // with several rivals about, picking fights costs more
  const worth = j => 10 + (s.o[j] ? K.foe * crowd * (who > 1 && s.o[j] > 1 ? 1 / (p.grudge || 1) : 1) : 0) + [0, K.church, K.fort, K.tower, K.pit, K.keep5, K.cannon][p.kind[j]];
  const eta = j => { const f = help[j] - back(j); return help[j] && f > .15 ? Math.max(0, need(j)) / f : 60; };
  for (const i of all) if (s.o[i] === who) {
    const room = slots(s.n[i]) - busy[i], n = s.n[i];
    for (const j of all) if (clear(p, i, j) && !joined(s, i, j)) {
      const walk = far(p, i, j) / PACE, lasts = busy[i] ? Math.max(0, n - K.keep) / rate[i] / FEED : 99; // how long an extra line can be fed
      if (s.o[j] === who) { // reinforce a crypt in trouble, or feed the front from behind
        if (joined(s, j, i)) continue;
        if (falls[j] < K.saveT && falls[i] > 12) moves.push({ v: (worth(j) + K.save) / (falls[j] + 4) * (walk < falls[j] + 2 ? 1 : .2) * (lasts < 3 ? .3 : 1), do: 'link', i, j, room });
        else if (!busy[i] && !front(i) && front(j) && n >= K.relayN) moves.push({ v: K.relay + (n >= capOf(p, i) ? .5 : 0), do: 'link', i, j, room });
        continue;
      }
      const left = need(j) + table(p).traps[i][j].reduce((a, e) => a + s.tr[e[0]], 0); if (left <= 0 || falls[i] < K.guard) continue; // already falling, or too busy defending
      const flow = help[j] - back(j), then = flow + rate[i], T = walk + (then > .15 ? left / then : 60);
      const cost = busy[i] ? (lasts < T ? K.thrift : 0) : n < 10 ? K.grow10 : n < 30 ? K.grow30 : 0;
      moves.push({ v: worth(j) * (1 / (T + K.calm) - (help[j] ? 1 / (eta(j) + K.calm) : 0)) - cost, do: 'link', i, j, room });
    }
    for (const [, j] of outOf(s, i)) {
      const part = Math.floor(n / 2) / busy[i], safe = falls[i] > 10 && foe[i] < n / 2;
      if (s.o[j] !== who) {
        const left = need(j) + Math.max(0, back(j)) * far(p, i, j) / PACE / 2;
        if (n >= 10 && safe && dash > 0 && left > 2 && part >= left * K.dash) { if (r() < dash) moves.push({ v: 1.2 + worth(j) / 12, do: 'rush', i, j, room: 1 }); }
        else if (n >= capOf(p, i) * K.brim && safe && r() < dash) moves.push({ v: 1, do: 'rush', i, j, room: 1 });
        else if (help[j] - back(j) < .1 && aid[j] < 4) moves.push({ v: K.stall, do: 'cut', i, j, room: 1 }); // going nowhere
      } else if (falls[j] < 5 && n >= 14 && safe && r() < dash) moves.push({ v: 2.4, do: 'rush', i, j, room: 1 });
      else if (falls[j] > 20 && (front(i) || !front(j)) && !(s.n[j] >= capOf(p, j) && busy[j])) moves.push({ v: K.home, do: 'cut', i, j, room: 1 });
      if (falls[i] < 5 && s.o[j] !== who || busy[i] > 1 && n < K.keep - 2 && eta(j) > 4) moves.push({ v: 1.1, do: 'cut', i, j, room: 1 }); // stop sending and hold on
    }
  }
  let best = null;
  for (const m of moves) {
    m.v *= blur(); if (m.v <= K.least || best && m.v <= best.v) continue;
    if (m.room < 1) { // no free line: move the least useful one, if that's clearly better
      const old = outOf(s, m.i).map(e => [s.o[e[1]] === who ? falls[e[1]] > 9 ? 0 : 2 : worth(e[1]) / (eta(e[1]) + K.calm), e]).sort((a, b) => a[0] - b[0])[0];
      if (!old || m.v < old[0] * K.swap + .25) continue; m.old = old[1];
    }
    best = m;
  }
  if (!best) return null;
  if (best.do === 'link') link(p, s, best.i, best.j, best.old); else if (best.do === 'cut') unlink(s, best.i, best.j); else rush(p, s, best.i);
  return best;
}
function tick(p, s, dt) {
  s.t += dt; const hits = [], cold = s.t < s.ice; s.b = Math.min(BRAINS, s.b + dt / 20);
  if (cold) s.th = s.th.map(t => t + dt);
  s.th.forEach((t, r) => { if (t <= s.t) { s.th[r] = s.t + p.think * (.8 + (s.k % 5) * .1); if (s.o.includes(r + 2)) { const m = decide(p, s, r + 2, p.slip, p.rush); if (m && m.do === 'rush') hits.push(['rush', m.i, r + 2]); } } });
  s.o.forEach((o, i) => {
    if (!o || cold && o > 1) return; s.up[i] += dt * pace(p, s, i);
    const arm = p.kind[i] === 3 ? 0 : p.kind[i] === 6 ? 1 : -1;
    if (arm >= 0 && (s.zap[i] -= dt) <= 0) { // aim at the closest enemy marcher in reach
      let d0 = REACH[arm], hit = null; const [x, y] = p.at[i];
      for (const z of s.z) { if (z[2] === o || z[3] < .5) continue; const [a, b] = spot(p, z), D = dist(a - x, b - y); if (D < d0) { d0 = D; hit = [a, b, z]; } }
      if (hit) {
        s.zap[i] = RELOAD[arm] * (o === 1 ? 1 - .08 * s.kit[4] : 1); hits.push([arm ? 'boom' : 'zap', i, hit[0], hit[1]]);
        if (arm) { for (const z of s.z) if (z[2] !== o && z[3] >= .5) { const [a, b] = spot(p, z); if (dist(a - hit[0], b - hit[1]) < BLAST) z[7] -= 2; } } else hit[2][7]--;
        s.z = s.z.filter(z => z[7] > 0);
      }
    }
    const big = p.kind[i] === 4 ? BRUTE : 1; if (s.up[i] < big) return; s.up[i] -= big;
    const out = outOf(s, i); if (!out.length) { s.n[i] = Math.min(capOf(p, i), s.n[i] + big); return; }
    out.forEach((e, q) => { // the first line is free, the rest are fed from inside
      if (q) { if (s.n[i] < big) return; s.n[i] -= FEED * big; }
      s.z.push([i, e[1], o, .5, lane(s), 0, 0, big]);
    });
  });
  const dead = new Set(), roads = new Map(), { traps, gates } = table(p), closed = shut(p, s);
  for (const z of s.z) {
    if (cold && z[2] > 1) continue; const was = z[3], gate = closed ? gates[z[0]][z[1]] - .35 : 0;
    z[3] += dt * PACE * (z[6] ? 2 : 1) * (z[7] > 1 ? .75 : 1) * (z[2] === 1 ? 1 + .04 * s.kit[2] : 1); if (gate > 0 && was <= gate && z[3] > gate) z[3] = gate;
    for (const [q, at] of traps[z[0]][z[1]]) if (s.tr[q] > 0 && was < at && z[3] >= at) { const m = Math.min(s.tr[q], z[7]); s.tr[q] -= m; z[7] -= m; hits.push(['trap', q]); if (!z[7]) dead.add(z); }
  }
  if (dead.size) s.z = s.z.filter(z => !dead.has(z));
  // Hordes that meet head-on knock each other out.
  for (const z of s.z) { const k = z[0] * 64 + z[1]; if (roads.has(k)) roads.get(k).push(z); else roads.set(k, [z]); }
  for (const [k, A] of roads) {
    const i = k >> 6, j = k & 63, B = i < j && roads.get(j * 64 + i); if (!B) continue;
    A.sort((a, b) => b[3] - a[3]); B.sort((a, b) => b[3] - a[3]); const L = far(p, i, j);
    for (let x = 0, y = 0; x < A.length && y < B.length && A[x][3] + B[y][3] >= L;) { if (A[x][2] === B[y][2]) { if (A[x][3] > B[y][3]) x++; else y++; continue; } const a = A[x], b = B[y], m = Math.min(a[7], b[7]); hits.push(['clash', i, j, a[3]]); if (!(a[7] -= m)) { dead.add(a); x++; } if (!(b[7] -= m)) { dead.add(b); y++; } }
  }
  const more = [];
  s.z = s.z.filter(z => {
    if (dead.has(z)) return false; const j = z[1]; if (z[3] < far(p, z[0], j) - .45) return true;
    if (s.o[j] === z[2]) {
      const full = capOf(p, j), on = s.n[j] >= full ? outOf(s, j) : [];
      if (!on.length) s.n[j] = Math.min(full, s.n[j] + z[7]);
      else if (z[5] < 8) more.push([j, on[(s.turn = (s.turn || 0) + 1) % on.length][1], z[2], .5, lane(s), z[5] + 1, z[6], z[7]]); // full: march straight on through
    } else {
      s.n[j] -= z[7] * (p.kind[j] === 2 ? z[7] > 1 ? .8 : .5 : 1) * (s.t > MOON ? 2 : 1) * (s.o[j] === 1 ? 1 - .05 * s.kit[3] : 1);
      if (s.n[j] >= 0) hits.push(['hit', j]);
      else { const was = s.o[j]; s.o[j] = z[2]; s.n[j] = Math.max(1, Math.floor(-s.n[j])); s.up[j] = 0; s.l = s.l.filter(e => e[0] !== j); if (z[2] === 1) { s.did[0]++; s.b = Math.min(BRAINS, s.b + 1); } if (was === 1) s.did[1]++; hits.push(['take', j, z[2], was]); }
    }
    return false;
  });
  s.z.push(...more);
  if (s.l.length) { const seen = {}; s.l = s.l.filter(e => { const c = seen[e[0]] = (seen[e[0]] || 0) + 1; if (c <= holds(s.n[e[0]])) return true; hits.push(['drop', e[0], e[1]]); return false; }); } // too weak to keep that many lines going
  return hits;
}
const KINDS_ = ['Crypt', 'Church', 'Fort', 'Archer tower', 'Brute pit', 'Keep', 'Cannon'];
const has = (s, who) => s.o.includes(who) || s.z.some(z => z[2] === who), beaten = s => s.o.every(o => o < 2) && s.z.every(z => z[2] < 2);
/* Upgrades for the March, bought with bones. Quick battles and daily trials never use them, so those stay fair. */
const KIT = [['Head start', 'Your first crypt starts with 3 more zombies', 5], ['Rich soil', 'Your crypts raise zombies 4% faster', 5], ['Quick feet', 'Your hordes march 4% faster', 5], ['Thick walls', 'Attackers hurt your crypts 5% less', 5], ['Fast hands', 'Your archers and cannons reload 8% faster', 5], ['Spare brains', 'Start each battle with 1 more brain', 3]];
const start = (p, R) => { const kit = KIT.map((_, i) => p.goal && R && R.kit && R.kit[i] || 0); return { t: 0, k: 0, o: p.own.slice(), n: p.n.map((n, i) => n + (p.own[i] === 1 ? 3 * kit[0] : 0)), up: p.own.map(() => 0), zap: p.own.map(() => 0), l: [], z: [], tr: (p.traps || []).map(() => TRAP), kit, b: p.powers ? 1 + kit[5] : 0, ice: 0, th: range(p.rivals).map(i => (p.wait || 2.5) + i * .4), did: [0, 0, 0, 0] }; };

/* ---------- Maps: every side gets the same ground, mirrored ---------- */
const SPOTS = { // how a point is copied so that the sides match
  1: [(x, y) => [x, y], (x, y) => [W - x, 2 * MID - y]],
  2: [(x, y) => [x, y], (x, y) => [W - x, y]],
  3: [(x, y) => [x, y], (x, y) => [W - x, 2 * MID - y], (x, y) => [W - x, y], (x, y) => [x, 2 * MID - y]]
};
const PLACES = ['field', 'river', 'fences', 'ring', 'lanes', 'gates'];
function ground(r, L, place, rivals) {
  const at = [], own = [], n = [], kind = [], walls = [], R = v => +v.toFixed(2), S = SPOTS[rivals]; let river = null;
  const put = (pts, o, m, k) => { pts.forEach((q, i) => { at.push(q.map(R)); own.push(o[i] || 0); n.push(Array.isArray(m) ? m[i] : m); kind.push(k); }); };
  const roomy = pts => pts.every((q, i) => q[0] > .95 && q[0] < W - .95 && q[1] > 1.95 && q[1] < 12.35 && at.every(a => dist(a[0] - q[0], a[1] - q[1]) > 2.15) && pts.every((e, k) => k <= i || dist(e[0] - q[0], e[1] - q[1]) > 2.15) && walls.every(w => near(...q, ...w) > 1.05));
  const copies = (x, y) => S.map(f => f(x, y)).filter((q, i, a) => a.findIndex(e => dist(e[0] - q[0], e[1] - q[1]) < .01) === i);
  const gates = [];
  if (place === 'river' || place === 'gates') {
    const y = MID, b = rivals === 1 && r() < .5 ? [5] : [2.2 + r() * .8]; const gaps = b.length === 1 && b[0] === 5 ? [5] : [b[0], W - b[0]]; let x = -.2; if (place === 'river') river = { y, gaps: gaps.map(R) }; else for (const g of gaps) gates.push([g - .95, y, g + .95, y].map(R));
    for (const g of gaps) { walls.push([x, y, g - .95, y].map(R)); x = g + .95; } walls.push([x, y, W + .2, y].map(R));
  }
  if (place === 'lanes') for (const x of [3.35, W - 3.35]) walls.push([x, MID - 2.1, x, MID + 2.1].map(R));
  if (place === 'fences') for (let t = 0; t < 40 && walls.length < 2; t++) { const x = 1.8 + r() * 2.4, y = MID + .9 + r() * 2.6, a = (r() - .5) * 1.4; for (const [u, v, w, z] of S.map(f => [...f(x - Math.cos(a), y - Math.sin(a)), ...f(x + Math.cos(a), y + Math.sin(a))])) walls.push([u, v, w, z].map(R)); }
  // Homes
  const homes = rivals === 1 ? [[5 + (r() - .5) * 4, L.boss ? 11.2 : 11.9]] : rivals === 2 ? [[5, 12.1]] : [[1.5 + r() * 1.3, 11.4 + r() * .8]];
  if (rivals === 2) { const q = [1.4 + r() * 1.2, 2 + r() * 1.6]; if (!roomy([homes[0], q, [W - q[0], q[1]]])) return null; put([homes[0], q, [W - q[0], q[1]]], [1, 2, 3], [L.mine, L.theirs, L.theirs], 0); }
  else { const c = copies(...homes[0]); if (c.length !== S.length || !roomy(c)) return null; put(c, range(c.length).map(i => i + 1), c.map((_, i) => i ? L.theirs : L.mine), 0); if (L.boss) kind[1] = 5; }
  // The rest, in matching sets
  const special = shuffle(r, L.kinds.filter(k => k !== L.must)); let must = L.must; const sets = L.extra[0] + int(r, L.extra[1] - L.extra[0] + 1); let made = 0;
  if (place === 'ring' || r() < .35) { const c = [[5, MID]]; if (roomy(c)) put(c, [], 16 + int(r, 6), L.kinds.length ? pick(r, L.kinds) : 0); }
  for (let t = 0; t < 300 && made < sets; t++) {
    let x = 1 + r() * 8, y = 1.8 + r() * 10.5; if (place === 'ring') { const a = r() * 6.283; x = 5 + 3.7 * Math.cos(a); y = MID + 3.3 * Math.sin(a); }
    if (rivals === 2 && r() < .25) x = 5;
    const c = copies(x, y); if (!roomy(c)) continue; const k = must || (made && special.length && r() < .6 ? special.pop() : 0); must = 0; put(c, [], (k ? 8 : 3) + int(r, 8), k); made++;
  }
  return made < sets ? null : { at, own, n, kind, walls, river, gates };
}
/* The first stages each teach one thing on a small fixed map. */
const LESSONS = [
  { at: [[5, 11.6], [5, 7.4], [5, 3.2]], own: [1, 0, 2], n: [12, 5, 6], kind: [0, 0, 0], walls: [], wait: 14, vigor: .4 },
  { at: [[5, 11.8], [2.2, 8.4], [7.8, 8.4], [5, 5.6], [5, 2.6]], own: [1, 0, 0, 0, 2], n: [14, 6, 6, 8, 10], kind: [0, 0, 0, 0, 0], walls: [], wait: 9, vigor: .5 },
  { at: [[5, 11.8], [2.4, 7], [7.6, 7], [5, 2.6]], own: [1, 0, 0, 2], n: [40, 9, 9, 16], kind: [0, 0, 0, 0], walls: [[3.9, 7, 6.1, 7]], wait: 6, vigor: .7 }
];
async function make(r, level, breathe, num) {
  const march = level === MARCH, L = march ? stage(num) : LV[level], base = { rivals: L.rivals, think: L.think, slip: L.slip, vigor: L.vigor, rush: L.rush, grudge: L.grudge, seed: int(r, 1e9), river: null, land: march ? L.land : num % LANDS.length, powers: march ? L.powers : 3 };
  if (march) { base.wait = L.wait; base.goal = 60; base.tip = NEWS[num] || ''; }
  if (march && num <= LESSONS.length) return Object.assign(base, LESSONS[num - 1], { lesson: num, place: 'lesson' });
  const place = L.place || PLACES[(num + (level === 'hard' ? 2 : level === 'expert' ? 1 : 0)) % PLACES.length], f = ground(r, L, place, L.rivals); if (!f) return null;
  const p = Object.assign(base, f, { place }), N = p.at.length, all = range(N), seen = new Set([0]), q = [0]; tables.delete(p);
  for (const i of q) for (const j of all) if (clear(p, i, j) && !seen.has(j)) { seen.add(j); q.push(j); }
  if (seen.size < N || all.some(i => all.filter(j => clear(p, i, j)).length < 2) || all.some(i => p.own[i] && all.some(j => p.own[j] && clear(p, i, j) && far(p, i, j) < 5))) return null;
  if (L.traps && (march || num % 3 === 0)) { // a matching set of bear traps, each on a road
    const mid = pick(r, all.flatMap(i => all.filter(j => i < j && clear(p, i, j)).map(j => [(p.at[i][0] + p.at[j][0]) / 2, (p.at[i][1] + p.at[j][1]) / 2]))), set = [];
    for (const f of SPOTS[L.rivals]) { const [x, y] = f(...mid).map(v => +v.toFixed(2)); if (!set.some(e => dist(e[0] - x, e[1] - y) < .9)) set.push([x, y]); }
    if (set.every(([x, y]) => p.at.every(a => dist(a[0] - x, a[1] - y) > 1.15) && [...p.walls, ...p.gates].every(w => near(x, y, ...w) > .8))) p.traps = set; else return null; tables.delete(p);
  }
  // A stand-in player no better than a decent human, with no powers or upgrades, has to be able to win this one, and not at once.
  const s = start(p), [gap, slip, dash] = L.judge; let next = 1, n = 0;
  while (s.t < 150 && has(s, 1) && !beaten(s)) { if (s.t >= next) { next = s.t + gap; decide(p, s, 1, slip, dash); } tick(p, s, 1 / 15); if (++n % 40 === 0) await breathe(); }
  if (!beaten(s) || s.t < 20) return null; if (march) p.goal = Math.ceil(s.t * 1.3 / 5) * 5; return p;
}

/* ---------- Looks ---------- */
const COL = ['#e6dcc8', '#7ed957', '#c06bff', '#4fb4ff', '#ff6a5e'], WHO = ['No one', 'You', 'Purple', 'Blue', 'Red'], INK = '#2a0d14';
const KINDS = ['', 'Church: raises zombies faster.', 'Fort: takes half damage.', 'Archers: shoot passing hordes.', 'Brute pit: sends slow brutes worth three.', 'Keep: holds 100 zombies.', 'Cannon: blasts whole groups.'];
const GROUND = [['#d79a62', '#c78750', '#e2ab74', '#b87a48', '#c08a62', '#a86c40'], ['#8b9678', '#7b8769', '#9ba688', '#6d785c', '#7a8570', '#5e6a4d'], ['#c9d8e2', '#b5c8d5', '#dde8ef', '#a3b8c7', '#aebfcc', '#8fa6b6'], ['#7d6a6c', '#6c595c', '#8d7a7b', '#5b494c', '#685659', '#4a3a3d'], ['#b98072', '#a87062', '#c99385', '#955f52', '#a2705f', '#85523f'], ['#5d5a80', '#504d72', '#6d6a91', '#43405f', '#514e70', '#3a3755']]; // plain, dark patch, light patch, shade, stone, plant
/* Every owner has a mark as well as a color: a star for you, then a cross, two bars and a triangle. */
const SIGNS = [[], [range(10).map(i => { const a = i * Math.PI / 5, r = i % 2 ? .075 : .18; return [Math.sin(a) * r, -Math.cos(a) * r]; })], [[[-.15, -.09], [-.09, -.15], [.15, .09], [.09, .15]], [[.15, -.09], [.09, -.15], [-.15, .09], [-.09, .15]]], [-.12, .04].map(x => [[x, -.13], [x + .08, -.13], [x + .08, .13], [x, .13]]), [[[0, -.16], [.16, .12], [-.16, .12]]]].map(S => S.map(L => 'M' + L.map(([x, y]) => `${(x + .64).toFixed(3)} ${(y + .3).toFixed(3)}`).join('L') + 'z'));
const badge = (o, col) => o ? [[INK, 'M.36.3a.28.28 0 1 0 .56 0a.28.28 0 1 0-.56 0z'], [col, 'M.41.3a.23.23 0 1 0 .46 0a.23.23 0 1 0-.46 0z']] : [];
const cryptArt = (kind, col) => [
  ['rgba(42,13,20,.3)', 'M-.85.52a.85.2 0 1 0 1.7 0a.85.2 0 1 0-1.7 0z'],
  ...(kind === 1 ? [['#8d8799', 'M-.2-1.2H.2V-.6H-.2z'], [col, 'M-.32-1.15L0-1.62.32-1.15z'], ['#fff0e2', 'M-.035-1.1h.07v.12h.1v.07h-.1v.2h-.07v-.2h-.1v-.07h.1z']] : []),
  ...(kind === 3 ? [['#6f697d', 'M-.3-1.1H.3L.38-.4H-.38z'], [col, 'M-.5-1.02L0-1.72.5-1.02z'], ['#ffe27a', 'M-.1-1.06Q.42-.76-.1-.46L-.02-.55Q.24-.76-.02-.97zM-.28-.8H.3V-.72H-.28z']] : []),
  ...(kind === 5 ? [['#8d8799', 'M-.95-1.1H-.5V.52H-.95zM.5-1.1H.95V.52H.5z'], [col, 'M-1.03-1.05L-.72-1.65-.42-1.05zM.42-1.05L.72-1.65 1.03-1.05z']] : []),
  ['#8d8799', 'M-.68-.42H.68V.52H-.68z'], ['#a8a2b3', 'M-.68-.42H-.44V.52H-.68zM.44-.42H.68V.52H.44z'],
  ...(kind === 5 ? [[col, 'M-.5-.36V-1h.2v.18h.2V-1h.2v.18h.2V-1h.2v.64z']] : kind === 4 ? [[col, 'M-.86-.36L-.66-.95-.42-.55 0-1.1.42-.55.66-.95.86-.36z']] : kind === 6 ? [['#3b3347', 'M-.2-.55L.3-1.4.66-1.2.22-.42z'], ['#6f697d', 'M.24-1.44L.72-1.17.66-1.07.18-1.34z'], [col, 'M-.82-.36V-.66H.82v.3z']] : kind === 2 ? [[col, 'M-.8-.36V-1h.32v.2h.32V-1h.32v.2h.32V-1h.32v.64z']] : kind === 3 ? [[col, 'M-.78-.36L-.6-.62H.6L.78-.36z']] : [[col, 'M-.86-.36L0-1.02.86-.36z'], ['rgba(255,255,255,.25)', 'M-.86-.36L0-1.02V-.36z']]), ['#6f697d', 'M-.78.46H.78V.6H-.78z']
];
/* Outfits for your horde. The number is how many March stars unlock it; the last comes from the daily trials. */
const WEAR = [['Bare head', 0], ['Party hat', 15], ['Pumpkin', 35], ['Top hat', 60], ['Horns', 90], ['Wizard', 125], ['Halo', 170], ['Golden crown', -1]];
const hat = (w, t) => [[], [['#ffcf4a', `M${t - .1}-.55h.2l-.1-.24z`], ['#ff5c8a', `M${t - .04}-.8a.04.04 0 1 0 .08 0a.04.04 0 1 0-.08 0z`]],
  [['#ff8c1a', `M${t - .16}-.46a.16.13 0 1 0 .32 0a.16.13 0 1 0-.32 0z`], ['#4f7a2a', `M${t - .02}-.58h.05v-.08h-.05z`], [INK, `M${t - .03}-.46l.04-.07.04.07zM${t + .06}-.46l.03-.07.04.07zM${t - .03}-.41h.15l-.03.04h-.09z`]],
  [[INK, `M${t - .17}-.55h.34v-.04h-.07v-.21h-.2v.21h-.07z`], ['#e03b4f', `M${t - .1}-.59h.2v-.05h-.2z`]], [['#9aa3ad', `M${t - .13}-.5a.13.13 0 0 1 .26 0z`], ['#fff0d8', `M${t - .11}-.55q-.12-.01-.09-.18q.04.09.13.09zM${t + .11}-.55q.12-.01.09-.18q-.04.09-.13.09z`]],
  [['#5b46c9', `M${t - .18}-.53h.36q-.1-.05-.12-.14l.02-.19-.16.18q-.02.11-.1.15z`]], [['#ffe27a', `M${t - .12}-.68a.12.04 0 1 0 .24 0a.12.04 0 1 0-.24 0zM${t - .08}-.68a.08.018 0 1 1 .16 0a.08.018 0 1 1-.16 0z`]], [['#ffc93c', `M${t - .12}-.54v-.17l.07.07.05-.1.05.1.07-.07v.17z`]]][w] || [];
/** A zombie in one of two strides; rushing ones lean in. */
const zed = (col, step, run, wear = 0) => { const t = run ? .07 : 0; return [
  ['rgba(42,13,20,.28)', 'M-.16.02a.16.05 0 1 0 .32 0a.16.05 0 1 0-.32 0z'], ['#3b3347', step ? 'M-.1-.2H.1L.16 0H.08L0-.12-.1 0H-.17z' : 'M-.1-.2H.1V0H.03V-.09H-.03V0H-.1z'],
  [col, `M${-.12 + t}-.34H${.12 + t}L.12-.16H-.12zM${.1 + t}-.33H${.28 + t}V-.26H${.1 + t}z`], [col, `M${-.12 + t}-.46a.12.12 0 1 0 .24 0a.12.12 0 1 0-.24 0z`], [INK, `M${t}-.48a.025.025 0 1 0 .05 0a.025.025 0 1 0-.05 0zM${.07 + t}-.48a.02.02 0 1 0 .04 0a.02.02 0 1 0-.04 0z`], ...hat(wear, t)
]; };
const svg = a => a.map(e => `<path d="${e[1]}" fill="${e[0]}"/>`).join('');
const icon = k => `<svg viewBox="-1 -1.75 2 2.5" width="40" height="50" style="float:left;margin:2px 12px 2px 0" aria-hidden="true">${svg(cryptArt(k, COL[1]))}</svg>`;

/** What to do next on the teaching maps: [text, drag from, drag to], or a tap when there's no second crypt. */
/** How long it takes to capture crypt j once i sends its zombies there too: { n: how many to beat, t: seconds }, or t: 0 if it fills up faster than that. */
function outlook(p, s, i, j) {
  const from = new Set([i, ...s.l.filter(e => e[1] === j && s.o[e[0]] === 1).map(e => e[0])]), each = q => p.kind[j] === 2 ? p.kind[q] === 4 ? .8 : .5 : 1; let v = 0; for (const q of from) v += pace(p, s, q) * each(q); v *= s.t > MOON ? 2 : 1; if (s.o[j] > 1 && !outOf(s, j).length) v -= pace(p, s, j); const n = Math.floor(s.n[j]) + 1; return { n, t: v > .08 ? Math.ceil(n / v + far(p, i, j) / PACE) : 0 };
}
function lesson(p, s) {
  const mine = i => s.o[i] === 1, on = (i, j) => joined(s, i, j);
  const go = text => { for (const i of range(s.o.length).reverse()) if (mine(i) && !outOf(s, i).some(e => !mine(e[1]))) for (const j of range(s.o.length)) if (!mine(j) && clear(p, i, j) && far(p, i, j) < 6) return [text, i, j]; return [text]; };
  if (p.lesson === 1) {
    if (!mine(1)) return on(0, 1) ? ['Each zombie that gets in takes one off its number. Past zero, the crypt is yours.'] : ['Drag from your green crypt to the pale one.', 0, 1];
    return !on(1, 2) ? ["It's yours! Now send that one at Purple.", 1, 2] : !on(0, 1) ? ['Keep feeding it from behind.', 0, 1] : ['Your back crypt feeds the front one. Capture Purple to win.'];
  }
  if (p.lesson === 2) {
    if (!mine(1) && !on(0, 1)) return ['The dots under a crypt show how many lines it can hold. Drag one here.', 0, 1];
    if (!mine(2) && !on(0, 2) && s.n[0] >= 10) return ['Two dots, so send a second line. Extra lines slowly drain the crypt.', 0, 2];
    if (mine(1) && on(0, 1) || mine(2) && on(0, 2)) return ['Got it! Swipe across a line to cut it, so your crypt can fill up again.'];
    return go('Fuller crypts hold more lines: two at 10, three at 30. Now go for Purple!');
  }
  if (!s.l.some(e => mine(e[0])) && !s.did[2]) return ['Your crypt is packed. Link it to a pale one first.', 0, 1];
  if (!s.did[2]) return ['Now tap your crypt to rush. Half its zombies charge out at once!', 0];
  return go('A rush can take a crypt before help arrives. Now finish off Purple.');
}
const advice = (p, s) => p.powers && !s.did[3] && s.b >= 3 ? 'Tip: spend your brains. Raise and Freeze can save a battle.' : !s.did[2] ? 'Tip: tap a linked crypt to rush half its zombies at once.' : s.did[0] < 3 ? 'Tip: grab pale crypts with low numbers first.' : 'Tip: extra lines drain a crypt. Cut some so it can fill up again.';
const BRAIN = '<svg viewBox="0 0 20 16" width="20" height="16" aria-label="brains"><path fill="#ff9db0" d="M10 1.5C7-.5 3 1 3 4 0 5 0 9 2 11c0 3 4 5 8 3 4 2 8 0 8-3 2-2 2-6-1-7 0-3-4-4.5-7-2.500z"/><path stroke="#a33f57" stroke-width="1.3" fill="none" d="M10 2v12M6 5c2 0 2 2 1 3M14 5c-2 0-2 2-1 3"/></svg>', BONE = '<svg viewBox="0 0 22 12" width="22" height="12" aria-label="bones"><path fill="#fff0e2" d="M5 4.200h12c-.5-2.5 1-4 2.5-3.2 1.2.5 1.2 1.7.8 2.6 1.5.3 2 2.7.2 3.7.9 1.5-.2 3.5-2 3.2-1.3-.2-1.7-1.5-1.5-2.700H5c.2 1.2-.2 2.5-1.5 2.7-1.8.3-2.9-1.7-2-3.200C-.3 6.3.2 3.9 1.7 3.6 1.3 2.7 1.3 1.5 2.5 1 4 .2 5.5 1.7 5 4.200z"/></svg>';
const POWERS = ['Raise', 'Freeze', 'Hex'], clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

ZOG.add({
  id: 'hordeline', name: 'Hordeline', kind: 'Zombie tower battle', arcade: true, fast: true, unit: 'battle', rev: 2,
  keys: 'The arrow keys or Tab go from crypt to crypt. Enter picks one of yours, and Enter again on another one sends its horde there. Do the same once more to cut the line, or press Enter twice on a linked crypt to rush. Keys 1 to 3 use your powers.',
  goal: 'Send hordes from crypt to crypt and capture every rival. Win stages of the March to earn bones, upgrades and outfits.',
  theme: { bg: '#5c1f2c', rise: '#7a2e3c', line: '#9c4a55', text: '#fff0e2', dim: '#ecc0b2', hot: '#ffcf4a', ink: INK },
  art: `<rect width="120" height="90" fill="#d79a62"/><path d="M0 62Q40 50 70 62T120 58V90H0z" fill="#c78750"/><path d="M34 60L88 36" stroke="#7ed957" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/><g transform="translate(24 62) scale(22)">${svg(cryptArt(0, COL[1]))}</g><g transform="translate(97 38) scale(20)">${svg(cryptArt(2, COL[2]))}</g><g transform="translate(48 63) scale(26)">${svg(zed(COL[1], 0, 1))}</g><g transform="translate(60 57) scale(26)">${svg(zed(COL[1], 1, 1))}</g><g transform="translate(72 51) scale(26)">${svg(zed(COL[1], 0, 1))}</g>`,
  rules: ["Drag from one of your green crypts to another crypt to link them. Zombies march along the line until you swipe across it to cut it.", "Each zombie that gets into a crypt takes one off its number. Past zero, the crypt changes hands.",
    "A crypt fills up only while it has no lines. Its first line is free, but every extra line drains the zombies inside.", "The dots show how many lines a crypt can hold: one to start, two at 10 zombies, three at 30. With no line to spare, a new one replaces the oldest.",
    "Tap a linked crypt with at least 10 zombies to rush. Half of them charge out along its lines at double speed.",
    "Link your back crypts to the front to feed it. Once a crypt is full, at 60, everyone who arrives marches straight on along its lines.",
    "A crypt that flashes red is about to fall. Send help, or cut its lines so it can fill up.",
    `<b>Powers</b><br>Capture crypts to earn brains. Raise adds 6 zombies to each of your crypts, Freeze stops every rival for 5 seconds, and Hex wipes out 15 zombies in a rival crypt.`,
    `${icon(1)}<b>Church</b><br>Raises zombies faster.`, `${icon(2)}<b>Fort</b><br>Attackers count half. Brutes nearly ignore that.`, `${icon(3)}<b>Archer tower</b><br>Shoots enemy hordes that pass close by.`, `${icon(6)}<b>Cannon</b><br>Slow to reload, but reaches far and blasts whole groups.`, `${icon(4)}<b>Brute pit</b><br>Sends slow brutes, each worth three zombies.`, `${icon(5)}<b>Keep</b><br>A boss's home. Holds 100 zombies.`,
    "Hordes can't cross fences, and cross water only at a bridge. Gates open and close every 6 seconds. Bear traps catch the first few zombies to step in.", "After two minutes a blood moon rises, and every attacker counts double.",
    "<b>The March</b><br>Endless stages. Win for one star, win within the goal time for another, and lose no crypts for a third. New stars pay bones, which buy upgrades. Quick battles and daily trials don't use upgrades."],
  levels: Object.assign({ [MARCH]: { name: 'The March', info: 'A long trip, with bosses and upgrades', stages: true } }, Object.fromEntries(Object.entries(LV).map(([k]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: 'Quick battle, ' + { easy: '1 rival', medium: '1 tougher rival', hard: '2 rivals', expert: '3 sharp rivals' }[k] }]))),
  stars: (p, s) => 1 + (s.t <= p.goal) + (s.did[1] === 0),
  land: landName, coin: BONE, coins: 'bones',
  shops: ZOG.shops({ kit: KIT, wear: WEAR, coin: BONE, face: i => `<svg viewBox="-.42 -.95 .84 1.02" aria-hidden="true">${svg(zed(COL[1], 0, 0, i))}</svg>` }),
  make, start,
  won: (p, s) => beaten(s) && has(s, 1),
  lost: (p, s) => !has(s, 1) && `Your last crypt has fallen. ${advice(p, s)}`,
  extra: (p, s) => p.goal ? `${s.t <= p.goal ? 'Within' : 'Over'} the ${clockText(p.goal)} goal, ${s.did[1] ? s.did[1] + (s.did[1] === 1 ? ' crypt' : ' crypts') + ' lost' : 'no crypts lost'}.` : `Every rival crypt is gone! You took ${s.did[0]} and lost ${s.did[1]}.`,
  clock: (p, s) => clockText(s.t),
  status(p, s) {
    if (p.lesson) return lesson(p, s)[0];
    const kinds = [...new Set(p.kind)].filter(Boolean).sort();
    if (p.tip && s.t < 9) return p.tip;
    if (p.goal && s.t < 3) return `For three stars, win within ${clockText(p.goal)} and lose no crypts.`;
    if (s.t < 5 && kinds.length) return kinds.map(k => KINDS[k]).join(' ');
    if (s.t > MOON) return 'Blood moon! Every attacker counts double.';
    const mine = s.o.filter(o => o === 1).length; return `You hold ${mine} of ${s.o.length} crypts. ${s.did[2] ? 'Drag to link, swipe to cut, tap to rush.' : 'Tap a linked crypt to rush.'}`;
  },
  view(G) {
    const { p, el } = G, css = 'position:absolute;inset:0;width:100%;height:100%;border-radius:12px'; el.innerHTML = `<canvas style="${css}"></canvas><canvas style="${css}"></canvas>`; // still ground below, everything that moves above
    const cv = el.lastChild, c = cv.getContext('2d'), field = el.firstChild, N = p.at.length, FONT = 'Roboto,system-ui,sans-serif', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let k = 0, huts = [], men = [], going = false, last = 0, said = 0, clock = 0, frame = 0, aim = null, cut = null, armed = false, brains = -1, puffs = [], pops = [], waves = [], bolts = [], quit = false;
    const bump = Array(N).fill(0), swell = Array(N).fill(0), scared = Array(N).fill(false);
    const r = rng(p.seed), tufts = range(60).map(() => [r() * W, r() * H, r()]), clearOf = (x, y, d) => p.at.every(a => dist(a[0] - x, a[1] - y) > d) && p.walls.every(w => near(x, y, ...w) > .7);
    const stones = range(26).map(() => [r() * W, .8 + r() * (H - 1.2), r()]).filter(q => clearOf(q[0], q[1], 1.35));
    const find = (x, y, R) => { let b = -1, d0 = R; p.at.forEach(([a, e], i) => { const d = dist(a - x, e - .2 - y); if (d < d0) { d0 = d; b = i; } }); return b; };
    const telling = () => G.lv === 'easy', whose = i => s_(i) === 1 ? 'yours' : s_(i) ? WHO[s_(i)].toLowerCase() + '\'s' : 'no one\'s', s_ = i => G.s.o[i];
    /** The keyboard: Enter picks one of your crypts, and then where its horde goes. */
    const press = i => {
      const s = G.s; if (!going && (s.t || !p.lesson)) { going = true; if (s.t) return; } going = true; if (armed) { if (s.o[i] > 1) use(2, i); else { armed = false; powers(); } return; }
      if (aim && aim.key) { const a = aim.i; aim = null; if (s.o[a] !== 1) return; if (a === i) return G.view.tap(...p.at[i]); if (joined(s, a, i)) { unlink(s, a, i); pop(i, 'Line cut'); return G.live(); } aim = { i: a, j: i }; return G.view.drop(); }
      if (s.o[i] === 1) aim = { i, j: -1, x: p.at[i][0], y: p.at[i][1], key: true }; else pop(i, 'Pick a green one first');
    };
    const pop = (i, text, col = '#fff') => { pops = pops.filter(q => q.i !== i).slice(-6); pops.push({ i, x: p.at[i][0], y: p.at[i][1] - 1.2, text, col, age: 0 }); };

    /** Draw the ground, crypts and zombies once for this screen size; after that they're only stamped. */
    function size() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr); if (!w || !h) return false;
      if (cv.width === w && cv.height === h && k) return true;
      cv.width = field.width = w; cv.height = field.height = h; k = w / W;
      const stamp = (art, half, up, down, z, flip) => { const a = document.createElement('canvas'); a.width = Math.ceil(half * 2 * k * z); a.height = Math.ceil((up + down) * k * z); const q = a.getContext('2d'); if (flip) { q.translate(a.width, 0); q.scale(-1, 1); } q.scale(k * z, k * z); q.translate(half, up); for (const [col, d] of art) { q.fillStyle = col; q.fill(new Path2D(d)); } return { a, x: -half, y: -up, w: half * 2, h: up + down }; };
      huts = range(7).map(t => COL.map((col, o) => stamp([...cryptArt(t, col), ...badge(o, col), ...SIGNS[o].map(d => [INK, d])], 1.05, 1.8, .8, 1.25))); const wear = G.rec && G.rec.wear || 0;
      men = COL.map((col, o) => [0, 1].map(flip => [0, 1].map(run => [0, 1].map(step => [1.15, 1.8].map(z => Object.assign(stamp(zed(col, step, run, o === 1 ? wear : 0), .42, .95, .1, z, flip), { z }))))));
      paintField(field.getContext('2d')); return true;
    }
    function paintField(g) {
      g.setTransform(k, 0, 0, k, 0, 0); const [base, dark, light, shade, stone, plant] = GROUND[p.land || 0]; g.fillStyle = base; g.fillRect(0, 0, W, H + 1); g.lineCap = 'round';
      tufts.forEach(([x, y, q]) => { g.fillStyle = q < .5 ? dark : light; g.beginPath(); g.ellipse(x, y, .25 + q * .5, .08 + q * .12, 0, 0, 7); g.fill(); });
      stones.forEach(([x, y, q]) => { g.fillStyle = shade; g.beginPath(); g.ellipse(x, y + .02, .24, .07, 0, 0, 7); g.fill(); g.fillStyle = stone; if (q < .6) { g.beginPath(); g.moveTo(x - .15, y); g.lineTo(x - .15, y - .24); g.arc(x, y - .24, .15, Math.PI, 0); g.lineTo(x + .15, y); g.fill(); } else { g.strokeStyle = plant; g.lineWidth = .07; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - .5); g.moveTo(x, y - .25); g.lineTo(x + .22, y - .48); g.moveTo(x, y - .33); g.lineTo(x - .2, y - .55); g.stroke(); } });
      if (p.river) {
        const y = p.river.y, bank = (o, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-.5, y + o); for (let x = 0; x <= W + .5; x += .5) g.lineTo(x, y + o + Math.sin(x * 1.7 + p.seed % 7) * .07); g.stroke(); };
        bank(0, shade, 1.05); bank(0, '#3f8f93', .84); g.strokeStyle = '#74b9b6'; g.lineWidth = .05; range(9).forEach(i => { const x = .5 + i * 1.15, o = (i % 3 - 1) * .2; g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + .4, y + o); g.stroke(); });
        p.river.gaps.forEach(x => { g.fillStyle = 'rgba(42,13,20,.25)'; g.fillRect(x - .92, y - .56, 1.84, 1.2); g.fillStyle = '#8a5733'; g.fillRect(x - .9, y - .62, 1.8, 1.2); g.strokeStyle = '#6d4226'; g.lineWidth = .05; g.beginPath(); for (let i = 1; i < 6; i++) { g.moveTo(x - .9, y - .62 + i * .2); g.lineTo(x + .9, y - .62 + i * .2); } g.stroke(); g.strokeStyle = '#a9713f'; g.lineWidth = .1; g.beginPath(); for (const e of [-.9, .9]) { g.moveTo(x + e, y - .72); g.lineTo(x + e, y + .62); } g.stroke(); });
      } else p.walls.forEach(([a, b, e, d]) => { g.strokeStyle = '#4b3a3f'; g.lineWidth = .09; const n = Math.max(3, Math.round(dist(e - a, d - b) / .36)); g.beginPath(); for (let i = 0; i <= n; i++) { const x = a + (e - a) * i / n, y = b + (d - b) * i / n; g.moveTo(x, y + .2); g.lineTo(x, y - .42); } g.moveTo(a, b - .25); g.lineTo(e, d - .25); g.moveTo(a, b + .05); g.lineTo(e, d + .05); g.stroke(); });
    }
    const ring = (x, y, R, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y + .2, R, R * .72, 0, 0, 7); c.stroke(); };
    const words = (t, x, y, px, col) => { c.font = `800 ${px}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = px * .26; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };

    function paint() {
      const s = G.s; if (!size()) return; const beat = .5 + .5 * Math.sin(clock * 9), full = aim && outOf(s, aim.i).length >= slots(s.n[aim.i]) ? outOf(s, aim.i)[0] : null;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, 0, 0); c.lineCap = 'round';
      if (s.t > MOON) { c.fillStyle = `rgba(110,0,30,${Math.min(.3, (s.t - MOON) * .1)})`; c.fillRect(0, 0, W, H + 1); }
      p.at.forEach(([x, y], i) => { if (scared[i]) { c.fillStyle = `rgba(255,30,60,${.25 + beat * .45})`; c.beginPath(); c.ellipse(x, y + .25, 1.15, .8, 0, 0, 7); c.fill(); } });
      const nth = {};
      for (const [i, j] of s.l) {
        const [a, b] = p.at[i], [e, d] = p.at[j], L = far(p, i, j), ux = (e - a) / L, uy = (d - b) / L, both = joined(s, j, i) ? .13 : 0, x = a + ux * .5 - uy * both, y = b + uy * .5 + ux * both, X = e - ux * .95 - uy * both, Y = d - uy * .95 + ux * both, first = !nth[i], col = COL[s.o[i]]; nth[i] = 1;
        const moving = full && full[0] === i && full[1] === j && aim.j >= 0; c.globalAlpha = moving ? .35 + beat * .3 : 1;
        c.strokeStyle = 'rgba(42,13,20,.35)'; c.lineWidth = first ? .34 : .26; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.strokeStyle = col; c.lineWidth = first ? .2 : .13; c.stroke();
        c.fillStyle = col; c.beginPath(); c.moveTo(X + ux * .32, Y + uy * .32); c.lineTo(X - uy * .27, Y + ux * .27); c.lineTo(X + uy * .27, Y - ux * .27); c.fill(); c.globalAlpha = 1;
      }
      if (aim) p.at.forEach(([x, y], j) => { if (clear(p, aim.i, j) && !joined(s, aim.i, j)) ring(x, y, 1.02, 'rgba(255,255,255,.55)', .06); });
      if (aim) {
        const [a, b] = p.at[aim.i], j = aim.j, ok = j >= 0 && clear(p, aim.i, j), X = j >= 0 ? p.at[j][0] : aim.x, Y = j >= 0 ? p.at[j][1] : aim.y;
        ring(a, b, 1.05, '#fff', .1); c.setLineDash([.25, .3]); c.lineDashOffset = -clock * 1.5; c.strokeStyle = j >= 0 && !ok ? '#ff2e4a' : '#fff'; c.lineWidth = .18; c.beginPath(); c.moveTo(a, b); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); if (ok) ring(X, Y, 1.05, '#fff', .16);
      }
      (p.traps || []).forEach(([x, y], q) => {
        const on = s.tr[q] > 0; c.globalAlpha = on ? 1 : .4; c.fillStyle = '#3b3347'; c.beginPath(); c.ellipse(x, y, .5, .3, 0, 0, 7); c.fill(); c.fillStyle = '#1c1420'; c.beginPath(); c.ellipse(x, y, .34, .18, 0, 0, 7); c.fill();
        c.fillStyle = '#d5d9e2'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .698, b = a + .5, u = (a + b) / 2, d = on ? .24 : .42; c.moveTo(x + Math.cos(a) * .47, y + Math.sin(a) * .27); c.lineTo(x + Math.cos(b) * .47, y + Math.sin(b) * .27); c.lineTo(x + Math.cos(u) * d, y + Math.sin(u) * d * .55 - .06); } c.fill(); c.globalAlpha = 1;
      });
      const closed = shut(p, s); (p.gates || []).forEach(([a, y, b]) => {
        const left = GATE - s.t % GATE, up = closed ? 0 : .42; c.strokeStyle = '#2f2630'; c.lineWidth = .1; c.beginPath(); for (let i = 0; i <= 6; i++) { const x = a + .08 + (b - a - .16) * i / 6; c.moveTo(x, y - .5 - up * .3); c.lineTo(x, y + .2 - up * 1.2); } c.moveTo(a, y - .5); c.lineTo(b, y - .5); if (closed) { c.moveTo(a, y - .1); c.lineTo(b, y - .1); } c.stroke();
        c.fillStyle = '#4b3a3f'; c.fillRect(a - .12, y - .72, .24, .98); c.fillRect(b - .12, y - .72, .24, .98); c.fillStyle = closed ? '#ff5b5b' : '#b6f25c'; c.globalAlpha = left < 1.2 ? .4 + beat * .6 : 1; for (const x of [a, b]) { c.beginPath(); c.arc(x, y - .82, .13, 0, 7); c.fill(); } c.globalAlpha = 1;
      });
      if (armed) p.at.forEach(([x, y], i) => { if (s.o[i] > 1) ring(x, y, 1.05 + beat * .1, '#ff9df0', .16); });
      waves.forEach(q => { c.globalAlpha = 1 - q.age / .5; ring(q.x, q.y, .7 + q.age * 3, q.col, .16); }); c.globalAlpha = 1;
      const things = p.at.map(([x, y], i) => [y + .5, i, x, y]);
      for (const z of s.z) {
        if (z[3] < .5) continue; // still queuing at the door
        const [a, b] = p.at[z[0]], [e, d] = p.at[z[1]], L = far(p, z[0], z[1]), t = z[3] / L, side = (z[4] - 1) * .13, y = b + (d - b) * t + (e - a) / L * side + .1, stride = z[3] * 3.2 + z[4] * .4;
        things.push([y, -1, a + (e - a) * t - (d - b) / L * side, y - Math.abs(Math.sin(stride * 3.14)) * .06, men[z[2]][e < a ? 1 : 0][z[6] ? 1 : 0][Math.floor(stride) & 1][z[7] > 1 ? 1 : 0]]);
      }
      things.sort((a, b) => a[0] - b[0]);
      for (const [, i, x, y, m] of things) {
        if (i < 0) { c.drawImage(m.a, Math.round((x + m.x * m.z) * k) / k, Math.round((y + m.y * m.z) * k) / k, m.a.width / k, m.a.height / k); continue; } // stamped pixel for pixel, which keeps big battles smooth
        const n = s.n[i], o = s.o[i], z = (1 + Math.min(n, 60) / 260) * (p.kind[i] === 5 ? 1.12 : 1) * (1 + bump[i] * .05 + swell[i] * .28), hut = huts[p.kind[i]][o], out = outOf(s, i).length;
        c.save(); c.translate(x, y); c.scale(z, z); if (aim && i !== aim.i && !clear(p, aim.i, i)) c.globalAlpha = .45;
        c.drawImage(hut.a, hut.x, hut.y, hut.w, hut.h); if (s.t < s.ice && o > 1) { c.fillStyle = 'rgba(190,235,255,.55)'; c.beginPath(); c.moveTo(-.9, .55); c.lineTo(-.95, -.5); c.lineTo(-.4, -1.15); c.lineTo(.3, -1.3); c.lineTo(.95, -.5); c.lineTo(.9, .55); c.fill(); }
        c.fillStyle = INK; c.beginPath(); if (c.roundRect) c.roundRect(-.44, -.31, .88, .64, .14); else c.rect(-.44, -.31, .88, .64); c.fill();
        if (out > 1 && o === 1) { c.strokeStyle = '#ffcf4a'; c.lineWidth = .06; c.stroke(); } // gold edge: extra lines are draining it
        const max = n >= capOf(p, i); c.font = `800 ${max ? .36 : .54}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = COL[o]; c.fillText(max ? 'MAX' : Math.max(0, Math.floor(n)), 0, max ? .14 : .21);
        c.restore();
      }
      s.o.forEach((o, i) => { // the dots come after all the crypts, so no roof hides them
        if (!o) return; const [x, y] = p.at[i], n = s.n[i], out = outOf(s, i).length, q = Math.max(slots(n), out), z = (1 + Math.min(n, 60) / 260) * (p.kind[i] === 5 ? 1.12 : 1); if (aim && i !== aim.i && !clear(p, aim.i, i)) c.globalAlpha = .45;
        for (let e = 0; e < q; e++) { c.beginPath(); c.arc(x + (e - (q - 1) / 2) * .32 * z, y + .8 * z, .115 * z, 0, 7); c.fillStyle = e < out ? INK : COL[o]; c.fill(); c.strokeStyle = INK; c.lineWidth = .05; c.stroke(); } c.globalAlpha = 1;
      });
      bolts.forEach(q => { // an arrow or a cannonball on its way
        const t = Math.min(1, q.age / .16), X = q.a + (q.x - q.a) * t, Y = q.b + (q.y - q.b) * t; c.globalAlpha = 1; if (q.ball) { c.fillStyle = INK; c.beginPath(); c.arc(X, Y, .17, 0, 7); c.fill(); return; }
        const L = dist(q.x - q.a, q.y - q.b) || 1, ux = (q.x - q.a) / L * .45, uy = (q.y - q.b) / L * .45; c.strokeStyle = INK; c.lineWidth = .13; c.beginPath(); c.moveTo(X - ux, Y - uy); c.lineTo(X, Y); c.stroke(); c.strokeStyle = '#ffe27a'; c.lineWidth = .07; c.stroke();
      });
      puffs.forEach(q => { c.globalAlpha = 1 - q.age / .45; c.fillStyle = q.col; const R = .15 + q.age * q.big; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(q.x + Math.cos(i * 1.05) * R, q.y + Math.sin(i * 1.05) * R, .09, 0, 7); c.fill(); } }); c.globalAlpha = 1;
      if (cut) { c.strokeStyle = '#fff'; c.lineWidth = .1; c.beginPath(); c.moveTo(cut[0], cut[1]); c.lineTo(cut[2], cut[3]); c.stroke(); }
      if (aim && aim.j >= 0 && s.o[aim.j] !== 1 && telling() && clear(p, aim.i, aim.j)) { const q = outlook(p, s, aim.i, aim.j), [x, y] = p.at[aim.j], t = q.t ? `${q.n} to beat: about ${q.t} s` : 'It fills up too fast'; words(t, Math.max(3, Math.min(W - 3, x)), Math.max(1.1, y - 1.6), .46, q.t ? '#ffe9a8' : '#ffb3a8'); }
      pops.forEach(q => { c.globalAlpha = Math.min(1, (1.1 - q.age) * 3); words(q.text, Math.max(1.3, Math.min(W - 1.3, q.x)), Math.max(1, q.y - q.age * .7), .5, q.col); }); c.globalAlpha = 1;
      // Who's winning: each side's share of all the zombies
      const share = Array(5).fill(0); s.o.forEach((o, i) => { if (o) share[o] += s.n[i] + 1; }); for (const z of s.z) share[z[2]] += z[7]; const sum = share.reduce((a, b) => a + b) || 1; let x = .15; const wide = W - .3;
      c.fillStyle = INK; c.fillRect(.08, .1, W - .16, .34); for (let o = 1; o < 5; o++) { const w = wide * share[o] / sum; if (w) { c.fillStyle = COL[o]; c.fillRect(x, .17, Math.max(0, w - .04), .2); x += w; } }
      if (p.lesson && !aim && !cut && !G.won) { // a ghost finger shows the move
        const [, i, j] = lesson(p, s); if (i !== undefined) { const t = still ? 1 : clock % 1.9 / 1.9, q = Math.min(1, Math.max(0, (t - .15) / .6)), e = q * q * (3 - 2 * q), [a, b] = p.at[i], [X, Y] = j === undefined ? [a, b] : p.at[j], fx = a + (X - a) * e, fy = b + (Y - b) * e; c.globalAlpha = t > .85 ? (1 - t) / .15 : 1; if (j !== undefined) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .16; c.beginPath(); c.moveTo(a, b); c.lineTo(fx, fy); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(fx, fy, j === undefined ? .3 + .14 * beat : .34, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = .06; c.stroke(); c.globalAlpha = 1; }
      }
      if (!going && !G.won && (s.t || !p.lesson)) { const t = s.t ? 'Paused. Tap to carry on' : 'Tap to start', w = s.t ? 7 : 4.4; c.fillStyle = 'rgba(42,13,20,.8)'; c.beginPath(); if (c.roundRect) c.roundRect(W / 2 - w / 2, H / 2 - .62, w, 1.24, .3); else c.rect(W / 2 - w / 2, H / 2 - .62, w, 1.24); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 .56px ${FONT}`; c.fillText(t, W / 2, H / 2 + .2); }
    }

    function step(dt) {
      const s = G.s, was = s.t;
      for (const [what, a, b, d] of tick(p, s, dt)) {
        const [x, y] = what === 'trap' ? p.traps[a] : p.at[a];
        if (what === 'take') { puffs.push({ x, y: y - .2, col: COL[b], age: 0, big: 3.4 }); waves.push({ x, y, col: COL[b], age: 0 }); swell[a] = 1; if (b === 1) pop(a, 'Yours!', COL[1]); else if (d === 1) pop(a, 'Lost!', '#ff8a7e'); if (aim && aim.i === a) aim = null; }
        else if (what === 'hit') { if (bump[a] < .1) bump[a] = 1; }
        else if (what === 'rush') pop(a, 'Rush!', COL[b]);
        else if (what === 'drop') { if (s.o[a] === 1) pop(a, 'Too few for that line'); }
        else if (what === 'zap') { bolts.push({ a: x, b: y - .95, x: b, y: d - .2, age: 0 }); puffs.push({ x: b, y: d - .2, col: '#ffe27a', age: 0, big: .9 }); }
        else if (what === 'boom') { bolts.push({ a: x + .5, b: y - 1.3, x: b, y: d - .1, age: 0, ball: 1 }); puffs.push({ x: b, y: d - .15, col: '#ff9d3c', age: 0, big: 2.2 }, { x: b, y: d - .15, col: '#fff0e2', age: 0, big: 1.2 }); waves.push({ x: b, y: d - .2, col: '#ffcf4a', age: .2 }); swell[a] = Math.max(swell[a], .35); }
        else if (what === 'trap') { const [e, f] = p.traps[a]; if (puffs.length < 30) puffs.push({ x: e, y: f - .15, col: '#d5d9e2', age: 0, big: .9 }); }
        else if (puffs.length < 30) { const t = d / far(p, a, b); puffs.push({ x: x + (p.at[b][0] - x) * t, y: y + (p.at[b][1] - y) * t - .2, col: '#fff0e2', age: 0, big: .8 }); }
      }
      if (was <= MOON && s.t > MOON) pops.push({ i: -1, x: W / 2, y: H / 2, text: 'Blood moon!', col: '#ff8a7e', age: -1 });
      if (Math.floor(s.t * 5) !== Math.floor(was * 5)) { const near5 = Array(N).fill(0); for (const z of s.z) near5[z[1]] += (z[2] === 1 ? -1 : 1) * z[7] * (far(p, z[0], z[1]) - z[3] < 5 ? 1 : 0); near5.forEach((v, i) => { scared[i] = s.o[i] === 1 && v > 0 && v * (p.kind[i] === 2 ? .5 : 1) * (s.t > MOON ? 2 : 1) > s.n[i] - 1; }); }
      G.secs = Math.floor(s.t);
      if (beaten(s) || !has(s, 1)) { going = armed = false; aim = cut = null; scared.fill(false); G.check(); if (G.won) G.pad.innerHTML = ''; } else if (s.t - said > .4 || s.t < said) { said = s.t; G.live(); }
    }
    /** The power buttons and how many brains there are to spend. */
    function powers() {
      const s = G.s, n = Math.floor(s.b), key = n + (armed ? 10 : 0); if (!p.powers || G.won || key === brains) return; brains = key;
      G.pad.innerHTML = `<div class="powers"><b>${BRAIN}${n}</b>${POWERS.slice(0, p.powers).map((name, i) => `<button class="key${armed && i === 2 ? ' on' : ''}" ${ready(p, s, i) ? '' : 'disabled'}>${armed && i === 2 ? 'Pick a crypt' : `${name} <span>${BRAIN}${COST[i]}</span>`}</button>`).join('')}</div>`;
      [...G.pad.querySelectorAll('button')].forEach((b, i) => b.onclick = () => use(i));
    }
    function use(i, j) {
      const s = G.s; if (G.won || !G.alive()) return; going = true;
      if (i === 2 && j === undefined) { armed = !armed; powers(); return; }
      if (!cast(p, s, i, j)) return; armed = false;
      if (i === 0) s.o.forEach((o, q) => { if (o === 1) { swell[q] = 1; pop(q, '+6', COL[1]); } }); else if (i === 1) p.at.forEach(([x, y], q) => { if (s.o[q] > 1) waves.push({ x, y, col: '#dff6ff', age: 0 }); });
      else { const [x, y] = p.at[j]; swell[j] = 1; waves.push({ x, y, col: '#ff9df0', age: 0 }); puffs.push({ x, y: y - .3, col: '#ff9df0', age: 0, big: 3 }); pop(j, '-15', '#ffb3f3'); }
      brains = -1; powers(); G.live();
    }
    (function loop(now) {
      if (!el.contains(cv)) return; requestAnimationFrame(loop);
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000 || 0)); last = now; clock += dt; frame++;
      if (!G.alive()) { going = false; return; } if (G.won && quit && !puffs.length && !waves.length && !pops.length) return;
      if (going && !G.won) { step(dt * Math.min(1, G.fast)); if (G.fast > 1 && going && !G.won) step(dt); }
      for (let i = 0; i < N; i++) { bump[i] = Math.max(0, bump[i] - dt * 6); swell[i] = Math.max(0, swell[i] - dt * 3); }
      const age = (L, t) => L.length ? L.filter(q => (q.age += dt) < t) : L; puffs = age(puffs, .45); waves = age(waves, .5); bolts = age(bolts, .2); pops = age(pops, 1.1);
      if (going || aim || G.won || frame % 3 === 0) { paint(); if (G.aim) G.aim(); } quit = G.won; // nothing much moves while paused, so save the battery
    })(0);
    return {
      w: W, h: H, draw() { quit = false; powers(); }, step(dt) { going = true; step(dt); },
      spots: () => p.at.map(([x, y], i) => ({ id: i, x: x - 1.05, y: y - 1.35, w: 2.1, h: 2.35, first: G.s.o[i] === 1, go: () => press(i), say: `${KINDS_[p.kind[i]] || 'Crypt'}, ${whose(i)}, ${Math.max(0, Math.floor(G.s.n[i]))} zombies${aim && aim.key && G.s.o[i] !== 1 ? (q => q.t ? `, about ${q.t} seconds to take` : ', and it fills up too fast to take')(outlook(p, G.s, aim.i, i)) : ''}` })),
      aimed(i) { if (aim && aim.key && p.at[i]) { [aim.x, aim.y] = p.at[i]; aim.j = i === aim.i ? -1 : i; } },
      key(k) { const n = '123'.indexOf(k); if (n >= 0 && n < p.powers) { if (ready(p, G.s, n) || armed) use(n); return true; } if ((k === ' ' || k === 'Enter') && !going && G.s.t) { going = true; return true; } return false; },
      tap(x, y) {
        const s = G.s, i = find(x, y, 1.15); if (!going && (s.t || !p.lesson)) { going = true; return; } going = true;
        if (armed) { if (i >= 0 && s.o[i] > 1) use(2, i); else { armed = false; powers(); } return; }
        if (i < 0 || s.o[i] !== 1) return;
        if (canRush(s, i)) { rush(p, s, i); swell[i] = .6; pop(i, 'Rush!', COL[1]); G.live(); } else pop(i, s.l.some(e => e[0] === i) ? 'Rushing needs 10' : 'Link it first');
      },
      drag(x, y, x0, y0, first) {
        going = true;
        if (first) { const i = find(x0, y0, 1.15); aim = i >= 0 && G.s.o[i] === 1 ? { i, j: -1 } : null; cut = aim ? null : [x0, y0, x, y]; }
        if (aim) { aim.x = x; aim.y = y; const j = find(x, y, 1.25); aim.j = j === aim.i ? -1 : j; } else if (cut) { cut[2] = x; cut[3] = y; }
        return true;
      },
      drop() {
        const s = G.s, A = aim, C = cut; aim = cut = null;
        if (A && A.j >= 0 && s.o[A.i] === 1 && !joined(s, A.i, A.j)) {
          if (!clear(p, A.i, A.j)) { pop(A.j, p.walls.some(w => cross(...p.at[A.i], ...p.at[A.j], ...w)) ? p.river ? 'Use the bridge' : 'Fence in the way' : 'Crypt in the way', '#ff8a7e'); return; }
          link(p, s, A.i, A.j, outOf(s, A.i)[0]); if (s.o[A.j] !== 1) bump[A.j] = 1;
        }
        if (C) s.l.slice().forEach(([i, j]) => { if (s.o[i] === 1 && cross(...C, ...p.at[i], ...p.at[j])) { unlink(s, i, j); puffs.push({ x: (p.at[i][0] + p.at[j][0]) / 2, y: (p.at[i][1] + p.at[j][1]) / 2, col: COL[1], age: 0, big: 1.2 }); } });
        G.live();
      }
    };
  }
});
ZOG.get('hordeline').parts = { tick, decide, beaten, has, clear, slots, holds, link, rush, far, LV, start, stage, cast, ready, capOf, lesson, outlook, KIT };
}
