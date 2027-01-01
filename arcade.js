/* What the arcade games have in common: hearts, a score, levels with an end and one without, and the controls under the board.
   ZOG.cabinet({ id, name, kind, goal, theme, art, rules, W, D, levels, pads, start, tick, paint, ... }) adds a whole game:
   levels = { easy: { name, info, lives, ... }, endless: { ..., endless: true } }, start(s, L, p) fills in a new board, tick(s, L, C, p) is one of sixty steps a second, paint(c, s, L, G) draws it, with 0, 0 under the line with the score.
   A game sets s.done when it's won and s.over when it's lost. s.fx = [{ k: what, x, y, t }] is what just happened, for the sparks and the sounds.
   C = what the player does: x and y of the stick or the arrow keys, dx and dy = how far a finger slid on the track, hit = the buttons pressed since the last tick, on = those held down, tap = where the board was tapped, or null. */
{
const { dot, caption, sketch, live, int, mouse } = ZOG, SEC = 60, TOP = 1.15, LAST = 46;
/** A number from 0 to 1 that comes out the same on every device. */
const rnd = s => (s.z = Math.imul(s.z, 1664525) + 1013904223 >>> 0) / 4294967296;
const heart = (c, x, y, z, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + z * .9); c.bezierCurveTo(x - z * 1.5, y - z * .1, x - z * .8, y - z * 1.1, x, y - z * .35); c.bezierCurveTo(x + z * .8, y - z * 1.1, x + z * 1.5, y - z * .1, x, y + z * .9); c.fill(); };
const DIRS = { ArrowLeft: ['left', -1, 0], ArrowRight: ['right', 1, 0], ArrowUp: ['up', 0, -1], ArrowDown: ['down', 0, 1] }, WASD = { a: 'ArrowLeft', d: 'ArrowRight', w: 'ArrowUp', s: 'ArrowDown' };
const ARROW = { left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', ul: 'M8 17V8h9M8 8l9 9', ur: 'M16 17V8H7M16 8l-9 9', dl: 'M8 7v9h9M8 16l9-9', dr: 'M16 7v9H7M16 16L7 7' }, pic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW[n]}"/></svg>`, SAID = { left: 'Left', right: 'Right', up: 'Up', down: 'Down', ul: 'Up and left', ur: 'Up and right', dl: 'Down and left', dr: 'Down and right' };
const controls = () => ({ x: 0, y: 0, dx: 0, dy: 0, hit: {}, on: {}, tap: null, held: {} });

/** The controls under the board. o = { stick, arrows, cross, ud (up and down), corners, track, buttons: [[what it says, its name, its key]], quiet: no buttons on the screen }. */
function pads(G, C, o, begin) {
  if (o.quiet) return; // only for the keyboard
  const press = n => { begin(); C.hit[n] = 1; C.on[n] = 1; }, free = n => { delete C.on[n]; };
  const box = document.createElement('div'); box.className = 'pads' + (o.track ? ' tracks' : ''); let html = '';
  if (o.stick) html += '<div class="bobzone"><i><b></b></i></div>'; if (o.arrows) html += `<div class="lr">${['left', 'right'].map(n => `<span class="key" data-n="${n}">${pic(n)}</span>`).join('')}</div>`;
  if (o.cross) html += `<div class="cross">${['left', 'up', 'down', 'right'].map(n => `<button class="key" data-b="${n}" aria-label="${SAID[n]}">${pic(n)}</button>`).join('')}</div>`; if (o.ud) html += `<div class="ud">${['up', 'down'].map(n => `<button class="key" data-b="${n}" aria-label="${SAID[n]}">${pic(n)}</button>`).join('')}</div>`; if (o.corners) html += `<div class="corners">${['ul', 'ur', 'dl', 'dr'].map(n => `<button class="key" data-b="${n}" aria-label="${SAID[n]}">${pic(n)}</button>`).join('')}</div>`;
  if (o.track) html += `<div class="track">${o.track === true ? 'Slide here' : o.track}</div>`; if (o.buttons && !(mouse() && o.keysOnly)) html += `<div class="bigs">${o.buttons.map(([t, n]) => `<button class="key bump on" data-b="${n}">${t}</button>`).join('')}</div>`;
  if (mouse()) { if (!o.buttons) return; } box.innerHTML = mouse() ? `<div class="bigs">${o.buttons.map(([t, n]) => `<button class="key" data-b="${n}">${t}</button>`).join('')}</div>` : html; G.pad.append(box);
  box.querySelectorAll('[data-b]').forEach(b => { const n = b.dataset.b; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } press(n); }; b.onpointerup = b.onpointercancel = () => free(n); b.onclick = e => { if (!e.detail) { press(n); free(n); } }; b.oncontextmenu = e => e.preventDefault(); });
  const lr = box.querySelector('.lr'); if (lr) { let id = null; const at = e => { const r = lr.getBoundingClientRect(), v = e.clientX < r.left + r.width / 2 ? -1 : 1; C.x = v; for (const q of lr.children) q.classList.toggle('down', (q.dataset.n === 'left' ? -1 : 1) === v); }, off = e => { if (e.pointerId !== id) return; id = null; C.x = 0; for (const q of lr.children) q.classList.remove('down'); }; lr.onpointerdown = e => { e.preventDefault(); begin(); id = e.pointerId; try { lr.setPointerCapture(id); } catch (x) { /* gone already */ } at(e); }; lr.onpointermove = e => { if (e.pointerId === id) at(e); }; lr.onpointerup = lr.onpointercancel = off; }
  const zone = box.querySelector('.bobzone'); if (zone) {
    const base = zone.firstChild, knob = base.firstChild, PX = 34; let id = null, x0 = 0, y0 = 0;
    const pull = e => { let x = (e.clientX - x0) / PX, y = (e.clientY - y0) / PX; const q = Math.hypot(x, y); if (q > 1.15) { x0 = e.clientX - x / q * 1.15 * PX; y0 = e.clientY - y / q * 1.15 * PX; } if (q > 1) { x /= q; y /= q; } knob.style.transform = `translate(${Math.round(x * 24)}px,${Math.round(y * 24)}px)`; if (q < .18) x = y = 0; C.x = x; C.y = y; };
    const drop = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; C.x = C.y = 0; };
    zone.onpointerdown = e => { e.preventDefault(); id = e.pointerId; try { zone.setPointerCapture(id); } catch (x) { /* gone already */ } const r = base.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; if (Math.hypot(e.clientX - x0, e.clientY - y0) > r.width * .62) { x0 = e.clientX; y0 = e.clientY; } begin(); pull(e); }; zone.onpointermove = e => { if (e.pointerId === id) pull(e); }; zone.onpointerup = zone.onpointercancel = drop;
  }
  const track = box.querySelector('.track'); if (track) { let id = null, x = 0, y = 0; track.onpointerdown = e => { e.preventDefault(); begin(); id = e.pointerId; try { track.setPointerCapture(id); } catch (q) { /* gone already */ } x = e.clientX; y = e.clientY; C.down = true; }; track.onpointermove = e => { if (e.pointerId !== id) return; const px = G.el.clientWidth / o.W; C.dx += (e.clientX - x) / px * (o.fast || 1.25); C.dy += (e.clientY - y) / px * (o.fast || 1.25); x = e.clientX; y = e.clientY; }; track.onpointerup = track.onpointercancel = e => { if (e.pointerId === id) { id = null; C.down = false; } }; }
}

ZOG.rnd = rnd;
ZOG.cabinet = o => {
  const LV = o.levels, W = o.W || 10, D = o.D || 12, H = TOP + D, free = p => !!(p && LV[p.L] || {}).endless, full = L => L.lives || 3; for (const k in LV) { if (LV[k].endless) LV[k].best = n => n ? `best: ${o.tell(n)}` : ''; }
  const make = (r, level) => ({ L: level, z: int(r, 1e9) }), start = (p, R = {}) => { const s = { t: 0, score: 0, lives: full(LV[p.L]), wave: 1, done: 0, over: 0, z: p.z, fx: [], ...(free(p) ? { best: R.peak || 0 } : {}) }; o.start(s, LV[p.L], p); return s; };
  /** One tick. After the end the world moves on for a moment, so you see what happened. */
  const tick = (p, s, C) => { const L = LV[p.L]; s.t++; if (s.fx.length) s.fx = s.fx.filter(f => s.t - f.t < 50); if (s.over) { s.over++; if (o.after) o.after(s, L, p); } else if (s.done) { s.done++; if (o.after) o.after(s, L, p); } else o.tick(s, L, C, p); C.hit = {}; C.tap = null; C.dx = C.dy = 0; };
  const fine = (p, s) => free(p) ? s.over > LAST : s.done > LAST, bad = (p, s) => !free(p) && s.over > LAST ? o.lose ? o.lose(s, LV[p.L]) : 'That was your last heart.' : '';
  ZOG.add({
    arcade: true, noTime: true, unit: 'game', keys: 'Arrow keys or WASD move.', ...Object.fromEntries(['id', 'name', 'kind', 'goal', 'theme', 'art', 'rules', 'main', 'unit', 'keys', 'trial', 'rev', 'aside', 'sets', 'room'].filter(k => o[k] !== undefined).map(k => [k, o[k]])),
    levels: Object.fromEntries(Object.entries(LV).map(([k, L]) => [k, Object.fromEntries(['name', 'info', 'head', 'unit', 'little', 'best', 'endless'].filter(q => L[q] !== undefined).map(q => [q, L[q]]))])), make, start, // only what the menu should know: a game may use any other word for itself
    won: fine, lost: bad, clock: () => '', // the board shows the score
    status: (p, s, G) => s.over ? o.fell ? o.fell(s, LV[p.L]) : 'Oh no!' : s.done ? 'You did it!' : !s.t ? mouse() ? o.how[1] : o.how[0] : o.say(s, LV[p.L], p),
    points: (p, s) => s.score, tell: n => o.tell(n), ...(o.miles ? { miles: (p, s) => (p.endless || free(p)) && [s.score, o.miles[0], o.miles[1]] } : {}),
    rate: o.rate ? (p, s) => free(p) ? 0 : o.rate(s, LV[p.L]) : (p, s) => free(p) || full(LV[p.L]) < 2 ? 0 : [s.lives >= full(LV[p.L]) ? 3 : s.lives * 2 >= full(LV[p.L]) ? 2 : 1, 'Keep every heart for all three stars.'],
    extra: (p, s) => free(p) ? `${o.tell(s.score).replace(/^./, c => c.toUpperCase())}${s.score > (s.best || 0) && s.score ? ', your best so far!' : s.best ? `. Your best is ${o.tell(s.best)}.` : '.'}` : o.cheer(s, LV[p.L]),
    view(G) {
      const { p } = G, L = LV[p.L], C = controls(); let clock = 0, said = '', last = null, seen = G.s;
      const hud = (c, s) => { c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.roundRect(0, 0, W, TOP - .15, .3); c.fill(); if (full(L) > 1 && !o.noHearts) for (let i = 0; i < Math.max(full(L), s.lives); i++) heart(c, .55 + i * .68, .5, .24, i < s.lives ? '#ff5a5f' : 'rgba(255,255,255,.2)'); const t = o.middle && o.middle(s, L, p), n = o.right ? o.right(s, L, p) : s.score.toLocaleString('en-US'); c.textAlign = 'right'; c.font = `800 .6px Roboto, sans-serif`; c.fillStyle = '#ffe27a'; c.textBaseline = 'middle'; c.fillText(n, W - .35, .53); c.textAlign = 'center'; if (t) { const a = full(L) > 1 && !o.noHearts ? .45 + Math.max(full(L), s.lives) * .68 : .4, b = W - .6 - c.measureText(n).width, z = Math.min(.56, +ZOG.fitted(t, b - a, .56)), w = t.length * z * .29; caption(c, t, Math.max(a + w, Math.min(b - w, W / 2)), .5, z, '#fff', null); } };
      const paint = sketch(G, W, H, c => {
        const s = G.s; c.clearRect(-1, -1, W + 2, H + 2); c.save(); c.translate(0, TOP); c.beginPath(); c.roundRect(0, 0, W, D, .35); c.clip(); o.paint(c, s, L, G, C);
        if (s.word && s.t - s.word[1] < 80 && (go.going || s.done || s.over)) { const a = (s.t - s.word[1]) / 80; c.globalAlpha = a > .75 ? (1 - a) * 4 : 1; caption(c, s.word[0], W / 2, D * .42, Math.min(1.1, +ZOG.fitted(s.word[0], W - 1, 1.1)) * Math.min(1, .5 + a * 5), '#fff'); c.globalAlpha = 1; } c.restore(); hud(c, s);
        if (!go.going && !G.won && !s.over && !s.done) { const y = TOP + D * .42; c.fillStyle = 'rgba(15,10,30,.86)'; c.fillRect(0, y, W, 2.1); caption(c, s.t ? 'Paused' : 'Ready?', W / 2, y + .72, .85, '#fff', null); const how = o.ready ? o.ready[+mouse()] : mouse() ? 'Press an arrow key' : o.pads.track ? 'Slide below to start' : o.pads.stick ? 'Push the stick to start' : 'Press a button to start'; caption(c, how, W / 2, y + 1.55, Math.min(.55, +ZOG.fitted(how, W - .6, .55)), '#ffe27a', null); }
      });
      const begin = () => { if (!G.won) go.begin(); }, tell = () => { const t = G.g.status(p, G.s, G); if (t !== said) { said = t; G.live(); } };
      function step(dt) {
        clock = Math.min(clock + dt, .2); if (C.rep) { /* a button that's held down goes on */ } while (clock > 1 / SEC) { clock -= 1 / SEC; go.mark(); const s = G.s; for (const n in C.on) { C.on[n]++; if (o.again && C.on[n] > 15 && C.on[n] % o.again === 0) C.hit[n] = 1; } tick(p, s, C); if (L.endless && G.rec && !G.D && s.score > (G.rec.peak || 0)) G.rec.peak = s.score; if (fine(p, s) || bad(p, s)) { paint(); return G.check(); } } tell(); go.show(paint, clock);
      }
      const go = live(G, step, () => { Object.assign(C, controls()); paint(); }, s => o.glides ? o.glides(s) : []); if (o.pads) pads(G, C, { ...o.pads, W }, begin);
      const keys = () => { C.x = (C.held.ArrowRight ? 1 : 0) - (C.held.ArrowLeft ? 1 : 0); C.y = (C.held.ArrowDown ? 1 : 0) - (C.held.ArrowUp ? 1 : 0); };
      return {
        w: W, h: H, step, C, draw() { if (G.s !== seen) { seen = G.s; Object.assign(C, controls()); } if (G.won) G.pad.innerHTML = ''; paint(); },
        ...(o.onBoard === 'slide' ? { drag(x, y, x0, y0, first) { begin(); if (!first && last) { C.dx += x - last[0]; C.dy += y - last[1]; } C.down = true; last = [x, y]; return true; }, drop() { last = null; C.down = false; } } : o.onBoard === 'swipe' ? { drag(x, y, x0, y0, first) { begin(); if (first) last = [x0, y0]; if (!last) return true; const X = x - last[0], Y = y - last[1]; if (Math.max(Math.abs(X), Math.abs(Y)) > .75) { const n = Math.abs(X) > Math.abs(Y) ? X < 0 ? 'left' : 'right' : Y < 0 ? 'up' : 'down'; C.hit[n] = 1; last = o.turns ? [x, y] : null; } return true; }, drop() { last = null; } } : {}),
        tap(x, y) { const was = go.going; begin(); if (was || o.eager) C.tap = [x, y - TOP]; },
        key(k, held) {
          k = WASD[k.toLowerCase()] || k; const d = DIRS[k], b = (o.pads && o.pads.buttons || []).find((b, i) => b[2] ? b[2] === k : i === 0 && k === ' '); if (!d && !b && !(k === ' ' || k === 'Enter')) return false; begin(); if (C.held[k]) return true; C.held[k] = 1;
          if (d) { const n = o.pads && o.pads.corners ? { left: 'ul', up: 'ur', down: 'dl', right: 'dr' }[d[0]] : d[0]; C.hit[n] = 1; C.on[n] = 1; keys(); } if (b) { C.hit[b[1]] = 1; C.on[b[1]] = 1; } return true;
        },
        up(k) { k = k && (WASD[k.toLowerCase()] || k); if (!k) { C.held = {}; C.on = {}; C.x = C.y = 0; return; } if (!C.held[k]) return; delete C.held[k]; const d = DIRS[k], b = (o.pads && o.pads.buttons || []).find((b, i) => b[2] ? b[2] === k : i === 0 && k === ' '); if (d) { delete C.on[o.pads && o.pads.corners ? { left: 'ul', up: 'ur', down: 'dl', right: 'dr' }[d[0]] : d[0]]; keys(); } if (b) delete C.on[b[1]]; }
      };
    }
  });
  ZOG.get(o.id).parts = { LV, make, start, tick, controls, D, W, won: fine, lost: bad };
};
/** The little things that fly off when something happens: kinds says for each what it looks like: [color, how many, how far, how big] or a word. */
ZOG.sparks = (c, s, kinds) => { for (const f of s.fx) { const q = kinds[f.k], a = (s.t - f.t) / 50; if (!q || a < 0) continue; if (typeof q === 'string') { c.globalAlpha = 1 - a; caption(c, f.say || q, f.x, f.y - a * 1.1, .6, '#ffe27a'); } else { const [col, n, far, z] = q; c.globalAlpha = Math.max(0, 1 - a * 1.3); for (let i = 0; i < n; i++) { const u = i / n * 6.283 + f.t, r = far * (1 - (1 - a) * (1 - a)) * (i % 2 ? 1 : .65); dot(c, Array.isArray(col) ? col[i % col.length] : col, f.x + Math.cos(u) * r, f.y + Math.sin(u) * r, z * (1 - a * .7)); } } c.globalAlpha = 1; } };
}
