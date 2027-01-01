// The Dash Beam's sound: the file is a dash long, and the game plays it for everybody's dashes. `node test-dash-sound.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';

const at = (p) => new URL(p, import.meta.url), game = fs.readFileSync(at('./public/game.js'), 'utf8');
const file = game.match(/\/assets\/dash\/\w+\.wav/)[0];
assert.deepEqual(fs.readdirSync(at('./assets/dash')), [file.split('/').pop()], 'only the one in use');
const b = fs.readFileSync(at(`.${file}`)), x = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + 44 + ((b.length - 44) & ~1))), long = x.length / b.readUInt32LE(24);
assert.equal(b.toString('latin1', 0, 4), 'RIFF'); assert(long >= 0.3 && long <= 0.501, `lasts ${long} s`);
const top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), first = x.findIndex((v) => Math.abs(v) > top * 0.03);
assert(top > 8000 && top < 32767, `peaks at ${top}`); assert(first / x.length < 0.1, 'starts late'); assert(Math.abs(x[0]) < 50 && Math.abs(x.at(-1)) < 50, 'clicks');
assert.match(game, /dash: \(at\) => \{ if \(clip\('dash', 0\.7, at\)\) return;/, 'your own and other people\'s, each at its distance');
console.log('dash beam sound ok');
