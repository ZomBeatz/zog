#!/usr/bin/env node
/* Reads a Fixflop rescue that somebody sent in, and puts it in the game for everybody.
     node tools/rescue.js "<link>"              shows what's in it
     node tools/rescue.js "<link>" --add "Name"  adds it to FANS in games/fixflop.js (Name = who made it, or leave it out)
   Play it before you add it: the link opens it on the website. */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), file = path.join(__dirname, '..', 'games', 'fixflop.js');
const [, , link = '', add, by = ''] = process.argv, found = link.match(/#FIX([01])\.([\w-]+)/); if (!found) { console.log('That is no rescue link. It should have #FIX in it.'); process.exit(1); }
const raw = Buffer.from(found[2], 'base64url'), all = JSON.parse(found[1] === '1' ? zlib.inflateSync(raw, { maxOutputLength: 1e5 }) : raw), clean = t => String(t || '').replace(/[<>&"`\\]/g, ' ').replace(/\s+/g, ' ').trim(), word = t => String(t).replace(/[^A-Za-z -]/g, '');
const [n, at, jobs, duds, after, say] = all, row = [clean(n).slice(0, 40), word(at), jobs.map(word), duds.map(word), (after || []).map(([j, k, t]) => [word(j), word(k), clean(t).slice(0, 90)]), clean(say).slice(0, 120), clean(by).slice(0, 24)];
console.log(`${row[0] || 'No name'} (${row[1]})\nin order: ${row[2].join(', ')}\nuseless: ${row[3].join(', ') || 'none'}\nwaits: ${row[4].map(([j, k, t]) => `${j} for ${k}: "${t}"`).join('; ') || 'none of its own'}\nsays: "${row[5]}"`);
if (add === '--add') {
  const code = fs.readFileSync(file, 'utf8'), line = `  ${JSON.stringify(row)}`, m = code.match(/const FANS = \[\n([\s\S]*?)\];/); if (!m) throw Error('FANS is not where it was'); if (m[1].includes(JSON.stringify(row.slice(0, 6)).slice(0, -1))) { console.log('That one is in already.'); process.exit(); }
  fs.writeFileSync(file, code.replace(m[0], () => `const FANS = [\n${m[1].trimEnd() ? `${m[1].trimEnd().replace(/,$/, '')},\n` : ''}${line}\n];`)); console.log('Added. Players find it in Fixflop under "From players".');
}
