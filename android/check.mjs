// Opens every game in the app on a connected phone or emulator, turns the phone in the middle of a few, and checks that saves are kept when the app is updated.
//   node android/check.mjs app.apk    (an app built with DEBUG=1)
import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const APK = process.argv[2], APP = 'com.zombeatz.zog.test', wait = ms => new Promise(f => setTimeout(f, ms));
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1e8 }), text = (...a) => adb(...a).toString().trim(); const bad = []; mkdirSync('shots', { recursive: true });
const shot = name => { const png = adb('exec-out', 'screencap', '-p'); writeFileSync(`shots/${name}.png`, png); return png.length; };
let doing = 'starting up';
/** Start the app and connect to the page inside it. */
async function open() {
  adb('shell', 'am', 'start', '-W', '-n', `${APP}/com.zombeatz.zog.MainActivity`); let page;
  for (let i = 0; i < 60 && !page; i++) { await wait(1000); try { const pid = text('shell', 'pidof', APP); adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`); page = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(t => t.type === 'page'); } catch (e) { /* not up yet */ } }
  if (!page) throw new Error('the page inside the app never came up');
  const ws = new WebSocket(page.webSocketDebuggerUrl), calls = new Map(); let n = 0; await new Promise((f, r) => { ws.onopen = f; ws.onerror = r; });
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { calls.get(d.id)(d); calls.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') bad.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  let done = false; ws.onclose = () => { if (done) return; /* the app went away by itself: say where, and what the phone wrote down about it */ let pid = ''; try { pid = text('shell', 'pidof', APP); } catch (e) { /* gone */ } console.log(`PROBLEMS: lost the app while ${doing}. ${pid ? 'It is still running, so only its page went away.' : 'It is no longer running.'}`); if (!pid && !process.env.AGAIN) { let log = ''; try { log = text('logcat', '-d', '-t', '4000'); } catch (e) { /* no log */ } if (new RegExp(`Killing \\d+:${APP}.*depends on provider com\\.google\\.android\\.gms`).test(log)) { console.log('Not the app\'s doing: the phone restarted Google Play Services and closed the app with it. Checking once more from the start.'); const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, AGAIN: '1' } }); process.exit(r.status ?? 1); } } try { console.log(text('logcat', '-d', '-t', '4000').split('\n').filter(l => /FATAL|AndroidRuntime|DEBUG  |chromium|zombeatz|lowmemory|lmkd|gms.*(Kill|restart|exit|crash)|ActivityManager.*(died|Kill)|WebView/i.test(l)).slice(-80).join('\n')); } catch (e) { console.log('no log: ' + e.message); } process.exit(1); };
  const send = (method, params = {}) => new Promise(f => { calls.set(++n, f); ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async js => { const r = (await send('Runtime.evaluate', { expression: `(async () => { ${js} })()`, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__test = f => { window.GG = f; }' }); await send('Page.reload'); await wait(1500);
  for (let i = 0; i < 60; i++) { try { if (await run('return window.__test && document.readyState === "complete" && document.querySelectorAll("#tiles > *").length > 0')) break; } catch (e) { /* still loading */ } await wait(500); } await wait(1000);
  return { send, run, close: () => { done = true; ws.close(); } };
}
if (process.env.AGAIN) try { adb('uninstall', APP); } catch (e) { /* not there */ }
adb('install', '-r', APK); let a = await open();
console.log(await a.run('return navigator.userAgent.match(/Chrome.[0-9.]+/)[0] + " at " + location.href')); let size = 0; for (let i = 0; i < 15 && size < 1e5; i++) { size = shot('home'); if (size < 1e5) await wait(1000); } console.log(`the home screen's picture is ${size} bytes`); if (size < 1e5) bad.push('the home screen never drew'); // a mostly empty screen makes a tiny picture
const games = await a.run('return ZOG.games.map(g => [g.id, Object.keys(g.levels)[0]])'), tiles = await a.run('document.getElementById("every").click(); const n = document.querySelectorAll("#tiles > .tile").length; history.back(); await new Promise(f => setTimeout(f, 500)); return document.querySelectorAll(".shelf").length > 4 ? n : 0');
let ok = 0; for (const [id, lv] of games) {
  doing = 'opening ' + id;
  const r = await a.run(`const q = ${JSON.stringify({ id, lv })}; history.pushState(q, ''); dispatchEvent(new PopStateEvent('popstate', { state: q })); for (let i = 0; i < 300; i++) { await new Promise(f => setTimeout(f, 100)); if (window.GG && GG() && GG().g.id === q.id && document.getElementById('wait').hidden) { const b = document.getElementById('board').getBoundingClientRect(); return b.width > 50 && b.height > 50 ? 'ok' : 'empty board'; } } return 'never opened';`);
  if (r === 'ok') ok++; else bad.push(`${id}: ${r}`); if (['crumbguard', 'cardigan', 'wordkin', 'numbskull', 'dinomerge', 'tallymark', 'bobblebrawl', 'fizzbluff', 'wafflock', 'suitcase', 'toadstool', 'bumpiter', 'shellmates', 'bubblyak', 'benchfeud', 'screwloose'].includes(id)) { await wait(500); shot(id); }
}
console.log(`opened ${ok} of ${games.length} games, ${tiles} in the home screen's list`); if (tiles !== games.length) bad.push('home screen and game list differ');
/* Turn the phone in the middle of a game, and back again. */
const turn = async (id, lv) => {
  doing = 'turning ' + id;
  const go = `const q = ${JSON.stringify({ id, lv })}; history.pushState(q, ''); dispatchEvent(new PopStateEvent('popstate', { state: q })); for (let i = 0; i < 200 && !(window.GG && GG() && GG().g.id === q.id && document.getElementById('wait').hidden); i++) await new Promise(f => setTimeout(f, 100)); window.was = GG();`;
  const look = `const e = document.getElementById('board').getBoundingClientRect(), W = innerWidth, H = innerHeight; return { W, H, fits: e.width > 100 && e.height > 100 && e.left >= -1 && e.top >= -1 && e.right <= W + 1 && e.bottom <= H + 1, same: GG() === window.was, scroll: document.documentElement.scrollHeight > H + 1 };`;
  await a.run(go); for (const [way, name] of [['1', 'left'], ['0', 'up'], ['3', 'right'], ['0', 'up']]) {
    adb('shell', 'settings', 'put', 'system', 'user_rotation', way); let r; for (let i = 0; i < 20; i++) { await wait(500); r = await a.run(look); if ((r.W > r.H) === (way !== '0')) break; } for (let i = 0; i < 8; i++) { await wait(600); r = await a.run(look); if (r.fits && !r.scroll) break; } // a slow phone needs a moment to lay everything out again
    if ((r.W > r.H) !== (way !== '0')) bad.push(`${id}: the app didn't turn ${name}`); else if (!r.fits || !r.same || r.scroll) bad.push(`${id} turned ${name}: ${JSON.stringify(r)}`); else turned++; if (way === '1') shot(`turned-${id}`);
  }
}; let turned = 0; adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0');
for (const [id, lv] of [['tombstack', 'easy'], ['numbskull', 'easy'], ['dinomerge', 'easy'], ['toadstool', 'easy'], ['tailspin', 'easy']]) await turn(id, lv); console.log(`turned the phone in the middle of a game ${turned} of 20 times`);
/* Lean the phone to the right and to the left, and see if a game that's steered that way feels it. */
doing = 'tilting the phone';
await a.run(`const q = { id: 'slothquake', lv: 'easy' }; history.pushState(q, ''); dispatchEvent(new PopStateEvent('popstate', { state: q })); await new Promise(f => setTimeout(f, 2500));`);
const leans = []; for (const [g, want] of [['0:8.5:4.9', 0], ['-4.5:7.4:4.5', 1], ['4.5:7.4:4.5', -1]]) { // the pull the phone feels: across, up along it, and out of the screen
  let v = null; try { adb('emu', 'sensor', 'set', 'acceleration', g); } catch (e) { console.log('this phone can\'t be tilted from here: ' + e.message.split('\n')[0]); break; }
  for (let i = 0; i < 24; i++) { await wait(500); v = await a.run('const v = ZOG.tilt.now(); return v === null ? v : v + 0') ?? null; /* + 0, because a phone held level can say -0, and that doesn't come through */ if (v !== null && (want ? v * want > 12 : Math.abs(v) < 5)) break; } leans.push(v === null ? 'nothing' : v.toFixed(0)); if (v === null || (want ? v * want < 7.5 : Math.abs(v) > 7)) bad.push(`tilting: leaning ${want > 0 ? 'right' : want < 0 ? 'left' : 'nowhere'} was felt as ${v}`);
} console.log('leaned nowhere, right and left, and the game felt: ' + leans.join(', '));
/* Copy the progress as a code, wipe everything, and load it back. */
doing = 'moving progress';
const tapped = async js => (await a.send('Runtime.evaluate', { expression: `(async () => { ${js} })()`, awaitPromise: true, returnByValue: true, userGesture: true })).result.result.value, had = await a.run('return [Object.keys(JSON.parse(localStorage.zog1).g).length, document.getElementById("carry").click()][0]');
await wait(500); const said = await tapped('document.getElementById("copy").click(); await new Promise(f => setTimeout(f, 1500)); return document.getElementById("moved").textContent;'); console.log('copying progress says: ' + said); if (!/^Copied/.test(said)) bad.push('the progress code was not copied');
const pasted = await tapped('document.getElementById("code").value = ""; document.getElementById("paste").click(); await new Promise(f => setTimeout(f, 800)); return document.getElementById("code").value.slice(0, 5) + " " + document.getElementById("moved").textContent;'); console.log('the Paste button says: ' + pasted); if (!/^ZOG[01]\. Your code is in/.test(pasted)) bad.push('the Paste button did not paste');
const code = await tapped('const no = () => Promise.reject(1), was = document.execCommand; if (navigator.clipboard) navigator.clipboard.writeText = no; document.execCommand = () => false; document.getElementById("copy").click(); await new Promise(f => setTimeout(f, 1500)); document.execCommand = was; return document.getElementById("code").value;');
await a.run(`const q = document.getElementById('code'); q.value = ${JSON.stringify(code)}; document.getElementById('load').click(); await new Promise(f => setTimeout(f, 800)); document.getElementById('load').click();`).catch(() => {}); await wait(4000); const has = await a.run('return Object.keys(JSON.parse(localStorage.zog1).g).length'); console.log(`progress moved with a code of ${code.length} letters: ${has} of ${had} games`); if (has !== had) bad.push('moving progress lost games');
await a.run('localStorage.setItem("checkmark", "kept"); dispatchEvent(new Event("pagehide"))'); const before = await a.run('return Object.keys(localStorage).length'); await wait(3000); a.close(); doing = 'opening the app again after an update';
adb('install', '-r', APK); a = await open(); const after = await a.run('return [localStorage.getItem("checkmark"), Object.keys(localStorage).length]'); console.log(`saves before updating the app ${before}, after ${after[1]}`); if (after[0] !== 'kept' || after[1] < before) bad.push('saves were lost by an update'); a.close();
if (bad.length) { console.log('PROBLEMS\n' + [...new Set(bad)].join('\n')); process.exit(1); } console.log('all good');
