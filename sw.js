// Saves every game on the device so ZOG opens with no connection.
// CACHE is made from what's in the files. When it changes, phones get the new version, so run android/stamp.py after every change to a file listed here.
const CACHE = 'zog-981dee1889';
const FILES = ["./", "index.html", "core.js", "words.js", "longwords.js", "topics.js", "sayings.js", "meanings.js", "ahead.js", "cards.js", "quiz.js", "arcade.js", "zog.js", "zog.css", "WORDS-LICENSE.txt", "games/emberlot.js", "games/numbskull.js", "games/tallymark.js", "games/tumbledye.js", "games/marshwalk.js", "games/foglight.js", "games/rootwork.js", "games/molehush.js", "games/vaultword.js", "games/alphabroth.js", "games/skyspell.js", "games/stitchery.js", "games/tombstack.js", "games/suitcase.js", "games/spider.js", "games/wordkin.js", "games/cardigan.js", "games/wafflock.js", "games/toadstool.js", "games/shellmates.js", "games/slimeslide.js", "games/gravegulp.js", "games/hordeline.js", "games/hauntback.js", "games/batwatch.js", "games/belltoll.js", "games/brewswitch.js", "games/nogginfair.js", "games/crumbguard.js", "games/bobblebrawl.js", "games/fizzbluff.js", "games/tugpin.js", "games/knightsum.js", "games/quackrush.js", "games/dampduke.js", "games/fixflop.js", "games/finmunch.js", "games/honkout.js", "games/digsplash.js", "games/snowvolley.js", "games/dinomerge.js", "games/bumpiter.js", "games/bubblyak.js", "games/benchfeud.js", "games/screwloose.js", "games/quillpop.js", "games/tailspin.js", "games/llamaslam.js", "games/pocketopus.js", "games/breadroll.js", "games/armadodge.js", "games/flapjackal.js", "games/routerunner.js", "games/javalanche.js", "games/snipmunk.js", "games/souperball.js", "games/congaroo.js", "games/hippocopter.js", "games/flingdom.js", "games/slothquake.js", "games/cabbage.js", "games/pigpenny.js", "games/crabacus.js", "games/guesstimoose.js", "games/addergator.js", "games/pearweight.js", "games/timestable.js", "games/biggerbite.js", "games/sumflower.js", "games/kittenbox.js", "games/tenants.js", "games/foldilocks.js", "games/shatterpillar.js", "games/swapossum.js", "games/tiltapia.js", "games/reelephant.js", "games/jackpotamus.js", "games/raccoonival.js", "games/baarricade.js", "games/catchameleon.js", "games/trapdormouse.js", "games/crosswarthog.js", "games/crackatoo.js", "games/purramid.js", "games/parrotdice.js", "games/shedgehog.js", "games/rookery.js", "games/spellephant.js", "games/alpacards.js", "games/pairanha.js", "games/lettuceguess.js", "games/ladderbug.js", "games/cryptoad.js", "games/hideandsink.js", "games/hartbreak.js", "games/dominoceros.js", "games/bicepanda.js", "games/rummynant.js", "games/cribbit.js", "games/jumblebee.js", "games/paddlepus.js", "games/puckupine.js", "games/moovaders.js", "games/meteorca.js", "games/jaywalk.js", "games/swarmadillo.js", "games/cubunny.js", "games/gopherit.js", "games/steadyteddy.js", "games/wombomb.js", "games/newtron.js", "games/barkeep.js", "games/cupybara.js", "games/triviper.js", "games/flagmingo.js", "games/quizzard.js", "games/spinguin.js", "games/turtillery.js", "games/rummarmot.js", "teachers.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
/** Saves one file. The version in the link keeps a copy of the last version, still held somewhere along the way, from being taken for the new one. */
const get = async (c, f) => {
  if (await c.match(f)) return; // an earlier try got this far before the connection went
  for (let n = 1; ; n++) try {
    const r = await fetch(new Request(`${f}?v=${CACHE}`, { cache: 'reload' })); if (!r.ok) throw Error(`${f} ${r.status}`);
    return await c.put(f, new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || '' } }));
  } catch (e) { if (n > 2) throw e; await new Promise(f => setTimeout(f, n * 700)); }
};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => {
  const L = FILES.slice(), some = async () => { while (L.length) await get(c, L.shift()); }; await Promise.all([some(), some(), some(), some(), some(), some()]); await self.skipWaiting();
})));
/** An open page answers, and then moves over by itself at a good moment. One from before 4.4 doesn't know how, and would go on showing the old version, so it's opened again right away. */
const nudge = page => new Promise(done => {
  const way = new MessageChannel(), late = setTimeout(() => { done(); if (page.navigate) page.navigate(page.url).catch(() => {}); }, 1500); // not waited for: the page only opens once this is finished
  way.port1.onmessage = () => { clearTimeout(late); done(); }; page.postMessage('new version', [way.port2]);
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('zog-') && k !== CACHE); await Promise.all(old.map(k => caches.delete(k))); await self.clients.claim();
  if (old.length) await Promise.all((await self.clients.matchAll({ type: 'window' })).map(nudge));
})()));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
