// The Seismic Pulse's trigger: a model file at the place and size of the plain one it replaced, whose hose ends where the old cable did.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TRIGGER } from './public/pulse-gun.js';

const b = fs.readFileSync(new URL(`.${TRIGGER.src}`, import.meta.url)), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), [near, far] = g.meshes[0].primitives;
const a = g.accessors[near.attributes.POSITION], v = g.bufferViews[a.bufferView], points = Array.from({ length: a.count }, (_, i) => [0, 2, 4].map((k) => b.readInt16LE(28 + n + v.byteOffset + i * v.byteStride + k) / 32767));
const box = (all) => [0, 1, 2].map((k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]);
const close = (x, y, off, what) => assert(Math.abs(x - y) <= off, `${what}: ${x.toFixed(3)}, was ${y}`);

const [x, y, z] = box(points.filter((p) => p[2] > -0.044 && p[0] < 0.1)); // what is in the hand, without coupling and hose
close(x[0], -0.068, 0.008, 'front, the guard bar'); close(y[0], -0.135, 0.004, 'the foot of the grip'); close(y[1], 0.072, 0.004, 'the top of the button'); close(z[1], 0.044, 0.006, 'its left side');
const end = box(points.filter((p) => p[0] > 0.7)); // the hose's end, at the machine
close(end[1][0] / 2 + end[1][1] / 2, -0.15, 0.02, 'height of the hose end'); close(end[2][0] / 2 + end[2][1] / 2, -0.1, 0.02, 'side of the hose end');
for (let at = 0; at < 0.7; at += 0.05) assert(points.some((p) => Math.abs(p[0] - at) < 0.02 && p[2] < -0.044), `the hose has a gap at ${at}`);

assert(g.materials[0].emissiveTexture && TRIGGER.shine, 'it carries a light map');
assert.equal(TRIGGER.pack, 'pulse-pack'); assert.deepEqual(TRIGGER.grip, [0, -0.05]); assert.equal(TRIGGER.long, 1);
assert(TRIGGER.glow().length >= 4, 'bars and rings show the reload');
assert(g.accessors[far.indices].count < g.accessors[near.indices].count / 4, 'fewer triangles from afar');
assert(b.length < 1e6, `${b.length} bytes`);
console.log('ok');
