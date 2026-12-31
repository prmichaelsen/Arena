// The Energy Laser's model: a rifle's stock and no fish's tail, the front of the gun as it was, and nothing left in the Sandbox to pick from.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';

const FIRST = 'agent/design/mocks/rainbow-laser/originals/laser-manta-1.glb', NOW = fs.readFileSync(new URL('./public/guns.js', import.meta.url), 'utf8').match(/MODELS\.laser = .*?src: '\/([^']+)'/)[1];
function points(file) {
  const b = fs.readFileSync(new URL(file, import.meta.url)), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), a = g.accessors[g.meshes[0].primitives[0].attributes.POSITION], o = 28 + n + g.bufferViews[a.bufferView].byteOffset;
  return Array.from({ length: a.count }, (_, i) => [0, 4, 8].map((k) => b.readFloatLE(o + i * 12 + k)));
}
const was = points(FIRST), now = points(NOW), high = (all, x) => { const y = all.filter((p) => Math.abs(p[0] - x) < 0.008).map((p) => p[1]); return Math.max(...y) - Math.min(...y); };
// in front of the grip (x under 0.25) every point is where it was
const front = (all) => new Set(all.filter((p) => p[0] < 0.25).map((p) => p.join())), a = front(was), b = front(now);
assert(a.size > 3000); assert.deepEqual([...a].filter((p) => !b.has(p)), []); assert.equal(a.size, b.size);
// the old end was 0.12 high, fanned out from a neck of 0.045; the new one stays under 0.095, and nothing hooks up behind it
assert(high(was, 0.42) > 0.115 && high(now, 0.42) < 0.095, `the stock is ${high(now, 0.42)} high`);
assert(Math.max(...now.filter((p) => p[0] > 0.33).map((p) => p[1])) < 0.03, 'its top runs straight back');

const sandbox = S.allLevels(level).find((l) => l.id === 'sandbox');
assert(!sandbox.shows.some((s) => s.model.startsWith('laser')), 'the three looks to pick from are gone');
assert(sandbox.items.some((i) => i.gun === 'laser'), 'the gun itself lies in its row');
for (const l of S.allLevels(level)) for (const s of l.shows ?? []) assert(fs.existsSync(new URL(`./assets/${s.model}.glb`, import.meta.url)), `${s.model} has a file`);
console.log('ok');
