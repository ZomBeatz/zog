/* Some boards take a long search to make. This works out where each of those searches ends and writes it down in ahead.js, so a phone can go there right away and get the very same board.
   Run it again after changing how a game in LIST makes its boards:   node tools/ahead.js            all of them (a few minutes)
                                                                      node tools/ahead.js pigpenny   just this game
                                                                      node tools/ahead.js --check    is the list still right?
   An old list does no harm: the boards still come out fine, only not the same ones as without it. */
const fs = require('fs'), path = require('path'), vm = require('vm'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'ahead.js'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LIST = JSON.parse(read('tools/ahead.json')); // { "game/level": how many boards }, and "game/level@": 1 for one that's slow in the daily trials

function load() { // the games, without a page around them
  const el = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : el(), apply: () => el(), set: () => true });
  const ctx = { console, setTimeout, performance, document: { addEventListener() { }, createElement: () => el(), createElementNS: () => el(), body: el() }, matchMedia: () => ({ matches: false, addEventListener() { } }), addEventListener() { }, navigator: {} };
  ctx.window = ctx; vm.createContext(ctx); const files = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => f !== 'zog.js' && f !== 'ahead.js');
  vm.runInContext(files.map(read).join('\n') + ';this.ZOG = ZOG', ctx); return ctx.ZOG;
}
if (!isMainThread) {
  const Z = load(), hold = async () => { };
  parentPort.on('message', async ([key, num, was]) => {
    const [id, lv] = key.replace('@', '').split('/'), g = Z.get(id), r = Z.rng(Z.seedFor(g, lv, num)); let p, k = 0; while (!p) { k = r.at(); r.way = null; p = await g.make(r, lv, hold, num, ''); }
    const q = [k, ...(r.way || [])].map(n => n.toString(36)).join('.'); let bad = '', ms = 0;
    Z.ahead = { [key]: num >= 1e6 ? `${num - 1e6}:${was || q}` : Array(num - 1).fill('0').concat(was || q).join(' ') }; const t = performance.now(), b = await Z.generate(g, lv, num); ms = performance.now() - t; Z.ahead = null; delete b.num; delete b.tries; delete b.rev; if (JSON.stringify(b) !== JSON.stringify(p)) bad = `${key} ${num} comes out different`;
    parentPort.postMessage([key, num, num >= 1e6 ? `${num - 1e6}:${q}` : q, bad, ms]);
  });
} else {
  const args = process.argv.slice(2), check = args.includes('--check'), only = args.filter(a => a[0] !== '-'), box = {}; if (fs.existsSync(OUT)) new Function('ZOG', read('ahead.js'))(box); const had = box.ahead || {};
  /* the days on which a game's level comes up in the daily trials, for a good while to come */
  const Z = load(), zog = read('zog.js'), part = (a, b) => zog.slice(zog.indexOf(a), zog.indexOf(b)), drawn = new Function('ZOG', part('const DAILY = ', '/** A day\'s three trials.') + 'return drawn;')(Z), today = Math.floor(Date.now() / 864e5), DAYS = {};
  for (let day = today - 1; day < today + 430; day++) drawn(day).forEach((id, i) => { const g = Z.get(id), step = ['easy', 'medium', 'hard'][i], k = `${id}/${g.trial && g.trial[step] ? g.trial[step][0] : step}@`; (DAYS[k] = DAYS[k] || []).push(1e6 + day); });
  const nums = k => k.endsWith('@') ? DAYS[k] || [] : Array.from({ length: LIST[k] }, (_, i) => i + 1), saved = (k, n) => { const L = (had[k] || '').split(' '); return n >= 1e6 ? (L.find(q => q.startsWith(n - 1e6 + ':')) || '').split(':')[1] : L[n - 1]; };
  const keys = Object.keys(LIST).filter(k => !only.length || only.includes(k.split('/')[0]) || only.includes(k) || only.includes('@') && k.endsWith('@')), jobs = keys.flatMap(k => { const L = nums(k); return check ? [0, 1].map(() => L[Math.floor(Math.random() * L.length)]).filter(Boolean).map(n => [k, n, saved(k, n)]) : L.map(n => [k, n]); });
  const got = {}, slow = {}; let at = 0, bad = 0, left = jobs.length; const N = 3, end = () => {
    if (!check) { const all = {}; for (const k of Object.keys(LIST)) if (got[k] || had[k]) all[k] = got[k] ? got[k].join(' ') : had[k]; fs.writeFileSync(OUT, `/* Where the search for a slow board ends, for the first boards of each level, so they're there right away. Made by tools/ahead.js: don't change it by hand. */\nZOG.ahead = {\n${Object.keys(all).map(k => `  '${k}': '${all[k]}'`).join(',\n')}\n};\n`); }
    for (const k of Object.keys(slow).sort((a, b) => Math.max(...slow[b]) - Math.max(...slow[a])).slice(0, only.length ? 12 : 45)) console.log(k.padEnd(24), 'now', Math.round(slow[k].reduce((a, b) => a + b, 0) / slow[k].length), 'ms, worst', Math.round(Math.max(...slow[k])), 'ms');
    console.log(`${jobs.length} boards, ${bad ? bad + ' went wrong' : 'all fine'}`); process.exit(bad ? 1 : 0);
  };
  if (!left) end(); jobs.sort(() => Math.random() - .5);
  for (let i = 0; i < N; i++) { const w = new Worker(__filename, { workerData: 0 }), next = () => { const j = jobs[at++]; if (j) w.postMessage(j); }; w.on('error', e => { console.log('error', e.message); process.exit(1); }); w.on('message', ([k, n, q, wrong, ms]) => { (got[k] = got[k] || [])[nums(k).indexOf(n)] = q; (slow[k] = slow[k] || []).push(ms); if (wrong) { bad++; console.log(wrong); } if (!--left) end(); else next(); }); next(); }
}

