/* Skyspell: a word search in the night sky. Found words become constellations. */
{
const { int, pick, shuffle, range } = ZOG;
const LV = {
  easy:   { w: 7, h: 8, k: 6, dirs: [0, 1], len: 6, info: '6 words, across and down' },
  medium: { w: 9, h: 10, k: 8, dirs: [0, 1, 2, 3], len: 8, info: '8 words, diagonals too' },
  hard:   { w: 10, h: 12, k: 11, dirs: range(8), len: 9, info: '11 words, any direction' },
  expert: { w: 12, h: 14, k: 15, dirs: range(8), len: 9, veil: true, info: '15 words, only first letters shown' }
};
const D = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
const TOPICS = {
  'Night sky': 'moon star comet planet orbit galaxy meteor nebula eclipse cosmos saturn venus mars crater rocket lunar solar twilight',
  'Kitchen': 'spoon fork kettle stove oven whisk ladle plate bowl toaster fridge apron sink pantry teapot grater skillet blender',
  'Farm': 'barn tractor cow pig hen goat hay fence plow silo sheep rooster orchard harvest stable horse field wheat',
  'Ocean': 'whale coral shark wave reef dolphin squid crab seal tide kelp turtle lobster urchin clam anchor lagoon oyster',
  'Forest': 'pine oak moss fern owl deer trail acorn maple stream badger mushroom squirrel cedar bark fox cabin thicket',
  'Weather': 'rain snow storm cloud thunder breeze frost hail fog sunny tornado drizzle blizzard humid rainbow gale sleet forecast',
  'Music': 'piano drum flute violin guitar tempo chord melody trumpet cello harp rhythm banjo opera choir tuba note encore',
  'Sports': 'tennis soccer hockey golf rugby surfing skiing cricket boxing rowing karate fencing archery diving bowling cycling polo sprint',
  'Fruit': 'apple banana cherry grape lemon mango peach pear plum melon orange kiwi papaya apricot lime fig coconut raisin',
  'Vegetables': 'carrot potato onion celery radish turnip spinach pepper lettuce corn pea bean squash garlic broccoli beet leek cabbage',
  'Bakery': 'bread muffin bagel donut cookie pastry flour dough yeast pretzel brownie croissant tart scone icing waffle strudel crust',
  'Desert': 'cactus camel dune oasis sand lizard scorpion mirage canyon tumble dry nomad pyramid vulture rattler mesa heat gecko',
  'Jungle': 'tiger vine parrot monkey python toucan gorilla jaguar canopy orchid humid bamboo sloth lemur swamp macaw rainfall anteater',
  'Pirates': 'ship parrot treasure map anchor captain sword cannon island plank rum eyepatch gold chest sail pistol compass mutiny',
  'Castle': 'king queen knight moat tower throne dragon shield crown jester drawbridge armor banner dungeon lance castle turret feast',
  'Haunted house': 'ghost bat witch cobweb zombie skeleton coffin attic shadow candle raven creak vampire spooky potion howl mummy fright',
  'Clothes': 'shirt sock hat glove scarf jacket boots dress skirt belt sweater jeans hoodie mitten vest coat sandal pajamas',
  'Tools': 'hammer wrench saw drill pliers nail screw ladder chisel level clamp toolbox sander hacksaw bolt mallet ruler shovel',
  'Travel': 'airport ticket hotel passport suitcase train beach map taxi camera luggage cruise tourist journey ferry bridge souvenir flight',
  'School': 'pencil teacher desk book ruler eraser crayon library recess science history lesson backpack chalk math globe locker grade',
  'Garden': 'rose tulip seed shovel hose daisy soil weed rake lily compost sunflower ivy fountain bee trellis petal orchid',
  'Birds': 'eagle robin sparrow owl penguin flamingo crow swan heron pelican finch parrot hawk ostrich peacock magpie duck stork',
  'Insects': 'ant beetle moth wasp cricket ladybug termite firefly bee mantis dragonfly gnat locust mosquito aphid larva butterfly earwig',
  'Camping': 'tent lantern campfire hammock hiking trail canoe marshmallow compass backpack firewood cooler matches sleeping lake stars cabin picnic',
  'Body': 'elbow knee shoulder finger ankle heart lung stomach wrist brain spine muscle tooth thumb skull hip eyebrow chin',
  'Winter': 'snowman sled mitten icicle skates blizzard scarf igloo cocoa fireplace frozen glacier shovel penguin sweater january ski flurry',
  'Summer': 'beach swim sunscreen lemonade popsicle surfing vacation sandals picnic heatwave july hammock barbecue pool kite seashell sunglasses flipflop',
  'Dinosaurs': 'fossil raptor jurassic claw tail extinct herbivore swamp volcano scales triassic egg skeleton horns giant teeth amber plates',
  'Circus': 'clown juggler trapeze tent acrobat popcorn magician unicycle ringmaster stilts balloon tightrope cannon lion parade trumpet ticket elephant',
  'Computers': 'mouse keyboard screen laptop printer browser email software robot pixel cursor password network tablet folder download server backup',
  'Drinks': 'coffee tea juice milk water soda cocoa lemonade smoothie cider latte espresso punch milkshake eggnog mocha ginger tonic',
  'Space travel': 'astronaut rocket shuttle gravity launch satellite module helmet countdown lander station capsule rover booster antenna telescope mission oxygen',
  'Fairy tales': 'princess ogre wand giant slipper troll castle fairy beanstalk wolf mermaid genie goblin pumpkin unicorn wizard dwarf spell',
  'City': 'subway street taxi museum skyline office traffic market bridge park theater sidewalk bakery library plaza tower bus alley',
  'Pets': 'dog cat hamster goldfish leash collar kitten puppy parakeet rabbit gerbil litter treats kennel ferret tortoise bowl whiskers',
  'Colors': 'red blue green yellow purple crimson teal indigo violet orange silver gold maroon turquoise beige magenta scarlet ivory'
};
// Unkind letter runs the random filler must not spell (kept scrambled here).
const NOPE = 'shpx fuvg phag ovgpu nff gvg qvpx pbpx phz frk avt snt encr cvff jnax fyhg jubre anmv penc cbea'.split(' ').map(w => w.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)));

/** Every straight line through the grid, both ways, as text. */
function lines(w, h, g) {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [dx, dy] of D) {
    if (x - dx >= 0 && x - dx < w && y - dy >= 0 && y - dy < h) continue; // only from the edge it starts at
    let s = ''; for (let a = x, b = y; a >= 0 && b >= 0 && a < w && b < h; a += dx, b += dy) s += g[b * w + a]; out.push(s);
  }
  return out;
}
const times = (L, t) => L.reduce((n, s) => { for (let i = s.indexOf(t); i >= 0; i = s.indexOf(t, i + 1)) n++; return n; }, 0);

/** A puzzle from the player's own list. Every word gets its turn, and the sky is as big as they need. */
function mine(r, num) {
  const L = ZOG.list(); if (!L) return null; const seed = [...L.w.map(q => q[0]).join()].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7), all = shuffle(ZOG.rng(seed), L.w.slice()), n = all.length, k = Math.min(L.x ? 12 : 9, n), turn = ((num - 1) * k + Math.floor((num - 1) * k / n)) % n, words = []; let sum = 0;
  for (const q of [...all.slice(turn), ...all.slice(0, turn)]) { const t = q[0], back = [...t].reverse().join(''); if (words.length < k && sum + t.length < 88 && !words.some(([u]) => u.includes(t) || t.includes(u) || u.includes(back) || back.includes(u))) { words.push(q); sum += t.length; } }
  const long = Math.max(...words.map(q => q[0].length)), w = Math.max(8, Math.min(12, long + 1)), h = Math.max(long > 12 ? long : 0, Math.min(15, Math.max(9, Math.ceil(sum * 2.1 / w)))), M = {}; words.forEach(([t, m]) => { if (m) M[t] = m; });
  const p = weave(r, { w, h, dirs: L.x ? range(8) : [0, 1], words: words.map(q => q[0]), even: true, own: true }); return p && Object.assign(p, { topic: L.n || 'Your words' }, Object.keys(M).length ? { m: M } : {});
}
function make(r, level, breathe, num, own) {
  if (level === 'own') return mine(r, num);
  const { w, h, k, dirs, len, veil } = LV[level], luck = pick(r, Object.keys(TOPICS)), topic = TOPICS[own] ? own : luck, pool = shuffle(r, TOPICS[topic].split(' ').filter(t => t.length <= len)), words = [];
  for (const t of pool) if (words.length < k) {
    const back = [...t].reverse().join('');
    if (t !== back && !words.some(q => q.includes(t) || t.includes(q) || q.includes(back) || back.includes(q))) words.push(t);
  }
  if (words.length < k) return null;
  const p = weave(r, { w, h, dirs, words, even: num < 1e6 || num >= 1020850 }); return p && Object.assign(p, { topic, veil: !!veil }); // the daily trials before that day keep the boards they had
}
/** Hides the words in a sky of w by h. even = spread them out: not many may begin at the edge that reading starts from. own = the words came from the player, so the kind ones among the unkind letter runs are let through. */
function weave(r, { w, h, dirs, words, even, own }) {
  const g = Array(w * h).fill(''), put = [], edge = (x, y, d) => dirs.length < 4 && (d ? y : x) === 0;
  for (const t of words.slice().sort((a, b) => b.length - a.length)) {
    const spots = [];
    for (const d of dirs) for (let c = 0; c < w * h; c++) {
      const [dx, dy] = D[d], x = c % w, y = Math.floor(c / w), X = x + dx * (t.length - 1), Y = y + dy * (t.length - 1);
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      let share = 0, ok = true; for (let i = 0; i < t.length && ok; i++) { const v = g[(y + dy * i) * w + x + dx * i]; if (v) { if (v === t[i]) share++; else ok = false; } }
      if (ok && share < t.length) spots.push({ c, d, w: 1 + share * 4, e: edge(x, y, d) });
    }
    if (!spots.length) return null; if (even && put.filter(q => edge(q.c % w, Math.floor(q.c / w), q.d)).length >= Math.max(1, Math.floor(words.length / 5))) { const free = spots.filter(q => !q.e); if (free.length) spots.splice(0, spots.length, ...free); }
    let n = int(r, spots.reduce((a, q) => a + q.w, 0)), s = spots[0]; for (const q of spots) { if (n < q.w) { s = q; break; } n -= q.w; } // crossings are more likely
    [...t].forEach((ch, i) => { g[s.c + (D[s.d][0] + D[s.d][1] * w) * i] = ch; }); put.push({ t, c: s.c, d: s.d });
  }
  const letters = words.join('') + 'aeiourstlnbcdfghkmpwy';
  for (let c = 0; c < g.length; c++) if (!g[c]) g[c] = letters[int(r, letters.length)];
  const L = lines(w, h, g), bad = own ? NOPE.filter(b => !words.some(t => t.includes(b) || [...t].reverse().join('').includes(b))) : NOPE;
  if (words.some(t => times(L, t) !== (t === [...t].reverse().join('') ? 2 : 1)) || L.some(s => bad.some(b => s.includes(b)))) return null;
  return { w, h, grid: g.join(''), words: put.sort((a, b) => a.t < b.t ? -1 : 1) };
}
const mean = (p, t) => p.m && p.m[t] || ZOG.means(t), told = (p, t) => mean(p, t) ? `${t.toUpperCase()}: ${mean(p, t)}` : t.toUpperCase();
const cellsOf = (p, q) => range(q.t.length).map(i => q.c + (D[q.d][0] + D[q.d][1] * p.w) * i);
const TINT = ['#ffd76e', '#7be0ff', '#ff9ecb', '#a8f08a', '#ffb27a', '#cdb4ff'];

ZOG.add({
  id: 'skyspell', name: 'Skyspell', kind: 'Word search',
  goal: 'Words are hidden among the stars. Drag from the first letter to the last to turn each one into a constellation.',
  theme: { bg: '#24246e', rise: '#363694', line: '#5252b8', text: '#f4f2ff', dim: '#c3c1f0', hot: '#ffd76e', ink: '#1b1b52' },
  art: `<rect width="120" height="90" fill="#1b1b52"/><g fill="#8f8ce0"><circle cx="9" cy="12" r="1"/><circle cx="112" cy="20" r="1.300"/><circle cx="8" cy="66" r="1.300"/><circle cx="108" cy="82" r="1"/><circle cx="62" cy="6" r="1"/><circle cx="50" cy="84" r="1.200"/></g><path d="M20 20L46 36L72 52L98 68" stroke="#ffd76e" stroke-width="2.200"/><path d="M98 20V68" stroke="#7be0ff" stroke-width="2.200"/><g fill="#24246e" stroke-width="2.200"><g stroke="#ffd76e"><circle cx="20" cy="20" r="10"/><circle cx="46" cy="36" r="10"/><circle cx="72" cy="52" r="10"/></g><circle cx="98" cy="20" r="10" stroke="#7be0ff"/><circle cx="98" cy="44" r="10" stroke="#7be0ff"/><circle cx="98" cy="68" r="10" stroke="#ffd76e"/></g><g font-family="Roboto,system-ui,sans-serif" font-weight="800" font-size="13" text-anchor="middle" fill="#fff"><text x="20" y="24.700">S</text><text x="46" y="40.700">T</text><text x="72" y="56.700">A</text><text x="98" y="72.700">R</text><text x="98" y="24.700">A</text><text x="98" y="48.700">I</text><g fill="#7f7cd0"><text x="46" y="16.700">O</text><text x="72" y="26.700">K</text><text x="20" y="48.700">E</text><text x="46" y="66.700">M</text><text x="20" y="80.700">N</text><text x="72" y="82.700">U</text></g></g>`.replace(/(\.\d)00/g, '$1'),
  rules: ["Find every word in the list. All the words in a puzzle share a theme.", "Drag from the first letter to the last, or from the last to the first. Tapping both of them works too.", "Easy words run across and down. Harder levels add diagonals, then backward words.", "On Expert, the list shows only the first letter and the length of each word.", "Find a word, and you'll see what it means.", "Pick a theme if you like one best, or make puzzles from <b>your own word list</b>.", "The little printer at the top puts the puzzle on paper, with the answers upside down at the bottom."],
  keys: 'Move the box with the arrow keys. Press Enter on the first letter of a word and again on the last.',
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: v.info }]).concat([['own', { name: 'Your word list', own: true, info: () => { const L = ZOG.list(); return L ? `${L.n ? L.n + ', ' : ''}${ZOG.many(L.w.length, 'word')}` : 'Puzzles from this week\'s spelling words'; } }]])),
  options: [{ key: 'topic', label: 'Theme', def: '', list: [['', 'A surprise each time'], ...Object.keys(TOPICS).sort().map(t => [t, t])] }], own: (lv, q) => lv === 'own' ? ZOG.listKey() : q('topic'),
  make,
  start: () => ({ f: [] }),
  won: (p, s) => s.f.length === p.words.length,
  status: (p, s) => `${s.f.length ? told(p, p.words[s.f[s.f.length - 1]].t) : p.topic} · ${s.f.length}\u00a0of\u00a0${p.words.length}\u00a0found`,
  extra: (p, s) => `${told(p, p.words[s.f[s.f.length - 1]].t)}. That was the last one!`,
  print(p) {
    const { w, h } = p, on = new Set(p.words.flatMap(q => cellsOf(p, q))), grid = (size, key) => `<svg viewBox="0 0 ${w} ${h}" width="${w * size}" height="${h * size}"><rect x=".02" y=".02" width="${w - .04}" height="${h - .04}" fill="none" stroke="#000" stroke-width=".03"/>${key ? p.words.map(q => { const c = cellsOf(p, q), at = i => `${i % w + .5} ${Math.floor(i / w) + .5}`; return `<path d="M${at(c[0])}L${at(c[c.length - 1])}" stroke="#bbb" stroke-width=".7" stroke-linecap="round"/>`; }).join('') : ''}<g font-family="Roboto,Arial,sans-serif" font-size="${key ? .6 : .62}" text-anchor="middle">${[...p.grid].map((c, i) => key && !on.has(i) ? '' : `<text x="${i % w + .5}" y="${Math.floor(i / w) + .72}">${c.toUpperCase()}</text>`).join('')}</g></svg>`;
    return `<h1>${p.topic}</h1><p class="who"><span>Find ${ZOG.many(p.words.length, 'word')}.</span><span>Name: ______________________</span></p>${grid(Math.min(52, 620 / w, 600 / h))}<div class="find">${p.words.map(q => `<span>${p.veil ? q.t[0].toUpperCase() + ' _'.repeat(q.t.length - 1) : q.t.toUpperCase()}</span>`).join('')}</div><div class="key2">Answers${grid(Math.min(210 / w, 14), true)}</div><p class="foot">Made with ZOG, zog.zombeatzmedia.com</p>`;
  },
  hint(p, s) {
    const i = p.words.findIndex((q, i) => !s.f.includes(i)), q = p.words[i];
    return { text: `${q.t.toUpperCase()} starts at the ringed star.`, at: q.c, label: 'Show the word', act: s => { s.f.push(i); } };
  },
  view(G) {
    const { p, el, pad } = G, { w, h } = p;
    let sel = null, from = null, old = G.s.f.length;
    let sky = ''; for (let i = 0; i < 46; i++) sky += `<circle cx="${(i * 7.13 + p.num * 1.7) % w}" cy="${(i * 4.37 + p.num) % h}" r="${.015 + (i % 3) * .012}"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" rx=".3" fill="#1b1b52"/><g fill="#8f8ce0">${sky}</g><g></g><g font-family="Roboto,system-ui,sans-serif" font-size=".52" font-weight="600" text-anchor="middle">${[...p.grid].map((c, i) => `<text x="${i % w + .5}" y="${Math.floor(i / w) + .69}">${c.toUpperCase()}</text>`).join('')}</g></svg>`;
    const g = el.querySelectorAll('g')[1], T = [...el.querySelectorAll('text')], at = (x, y) => [Math.floor(x), Math.floor(y)], xy = c => [c % w + .5, Math.floor(c / w) + .5];
    const line = (cells, col, cls) => { const P = cells.map(xy); return `<g class="${cls}"><path d="M${P.map(q => q.join(' ')).join('L')}" stroke="${col}" stroke-width=".07" fill="none"/>${P.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r=".4" fill="#24246e" stroke="${col}" stroke-width=".06"/>`).join('')}</g>`; };
    /** The straight run of cells nearest to the finger. */
    function run(x, y, x0, y0) {
      const [a, b] = at(x0, y0); if (a < 0 || b < 0 || a >= w || b >= h) return null;
      const vx = x - a - .5, vy = y - b - .5, k = Math.round(Math.atan2(vy, vx) / (Math.PI / 4)), dx = Math.round(Math.cos(k * Math.PI / 4)), dy = Math.round(Math.sin(k * Math.PI / 4));
      let n = Math.round(Math.max(Math.abs(vx), Math.abs(vy))); const out = [];
      for (let i = 0; i <= n; i++) { const X = a + dx * i, Y = b + dy * i; if (X < 0 || Y < 0 || X >= w || Y >= h) break; out.push(Y * w + X); }
      return out;
    }
    /** Writes down the word on these cells, if it is one. */
    const mark = c => { const t = c.map(q => p.grid[q]).join(''), b = [...t].reverse().join(''), i = p.words.findIndex((q, i) => (q.t === t || q.t === b) && !G.s.f.includes(i)); if (i >= 0) { G.snap(); G.s.f.push(i); } return i >= 0; };
    return {
      w, h, cursor: () => ({ cols: w, rows: h }),
      draw() {
        const s = G.s, lit = {}; let o = '';
        s.f.forEach((i, n) => { const c = cellsOf(p, p.words[i]); c.forEach(q => { lit[q] = 1; }); o += line(c, TINT[i % 6], n >= old ? 'glow' : ''); });
        old = s.f.length;
        const now = sel || from; if (now) { now.forEach(q => { lit[q] = 1; }); o += line(now, '#fff', ''); }
        if (G.hint) { const [x, y] = xy(G.hint.at); o += `<circle cx="${x}" cy="${y}" r=".45" fill="none" stroke="#fff" stroke-width=".09"/>`; }
        g.innerHTML = o; T.forEach((t, c) => t.setAttribute('fill', lit[c] ? '#fff' : '#c9c7f5'));
        pad.innerHTML = `<div class="words">${p.words.map((q, i) => { const f = s.f.includes(i); return `<span class="${f ? 'got' : ''}"${f ? ` style="color:${TINT[i % 6]}"` : ''}>${p.veil && !f ? q.t[0].toUpperCase() + '·'.repeat(q.t.length - 1) : q.t.toUpperCase()}</span>`; }).join('')}</div>`;
      },
      drag(x, y, x0, y0) { const c = run(x, y, x0, y0); if (!c || (c.length < 2 && !sel)) return false; sel = c; from = G.hint = null; G.live(); return true; },
      drop() {
        const c = sel; sel = null; if (c) mark(c);
      },
      /** The first letter, then the last one. A tap that isn't in line with the first letter starts over from there. */
      tap(x, y) {
        const [i, j] = at(x, y); if (i < 0 || j < 0 || i >= w || j >= h) return; const a = from && from[0], dx = a === null ? 0 : i - a % w, dy = a === null ? 0 : j - Math.floor(a / w); G.hint = null;
        if (a === null || dx && dy && Math.abs(dx) !== Math.abs(dy)) from = [j * w + i]; else { const n = Math.max(Math.abs(dx), Math.abs(dy)), c = Array.from({ length: n + 1 }, (_, k) => a + Math.sign(dy) * k * w + Math.sign(dx) * k); from = null; if (n) { if (mark(c)) return G.check(); ZOG.noise('dull'); } } G.live();
      },
      /** With the arrow keys, the line follows the box. */
      aimed(i, j) { if (!from) return; const a = from[0], dx = i - a % w, dy = j - Math.floor(a / w), n = Math.max(Math.abs(dx), Math.abs(dy)); from = dx && dy && Math.abs(dx) !== Math.abs(dy) ? [a] : Array.from({ length: n + 1 }, (_, k) => a + Math.sign(dy) * k * w + Math.sign(dx) * k); G.live(); }
    };
  }
});
}
