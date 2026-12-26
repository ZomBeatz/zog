// Saves every game on the device so ZOG opens with no connection.
const CACHE = 'zog-e7d5311b8a';
const FILES = ["./", "index.html", "core.js", "words.js", "topics.js", "zog.js", "zog.css", "WORDS-LICENSE.txt", "games/emberlot.js", "games/numbskull.js", "games/tallymark.js", "games/tumbledye.js", "games/marshwalk.js", "games/foglight.js", "games/rootwork.js", "games/molehush.js", "games/vaultword.js", "games/alphabroth.js", "games/skyspell.js", "games/stitchery.js", "games/tombstack.js", "games/suitcase.js", "games/wordkin.js", "games/cardigan.js", "games/wafflock.js", "games/toadstool.js", "games/shellmates.js", "games/slimeslide.js", "games/gravegulp.js", "games/hordeline.js", "games/hauntback.js", "games/batwatch.js", "games/belltoll.js", "games/brewswitch.js", "games/nogginfair.js", "games/crumbguard.js", "games/bobblebrawl.js", "games/fizzbluff.js", "games/tugpin.js", "games/knightsum.js", "games/quackrush.js", "games/dampduke.js", "games/fixflop.js", "games/finmunch.js", "games/honkout.js", "games/digsplash.js", "games/snowvolley.js", "games/dinomerge.js", "games/bumpiter.js", "games/bubblyak.js", "games/benchfeud.js", "games/screwloose.js", "games/quillpop.js", "games/tailspin.js", "games/llamaslam.js", "games/pocketopus.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zog-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
