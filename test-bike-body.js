// The hover bike's body from Meshy: it is as large as the one it replaced, leaves room for the rider and for the guns, and is cheap to draw. `node test-bike-body.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as V from './public/vehicles.js';
import { DISCS, HALF, MODEL, NOZZLES } from './public/bike-body.js';
import { PODS } from './public/bike-gun.js';

const K = V.KINDS.bike; // the look changed nothing in how it drives, what hits it or where its rider sits
assert.deepEqual({ ...K, name: 0 }, { name: 0, gun: 'bolts', hp: 160, half: 0.8, tall: 1.4, long: 1.5, wide: 0.5, high: 0.95, seats: [[0, 0.42, 0.35]], hover: true, top: 27, back: 27, pull: 34, boost: 48, turn: 6, ram: [12, 4.5], eye: [6, 2.2], fixed: 0.2 });

const file = fs.readFileSync(new URL(`./assets/${MODEL}.glb`, import.meta.url)), j = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12))), bin = file.subarray(28 + file.readUInt32LE(12));
const part = Object.fromEntries(j.nodes.map((n) => [n.name, j.meshes[n.mesh].primitives[0]])), points = (p) => { const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView]; return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map((k) => bin.readInt16LE(v.byteOffset + i * 8 + k * 2) / 32767 * HALF)); };
const near = points(part.near), far = points(part.far), size = (l) => [0, 1, 2].map((k) => [Math.min(...l.map((p) => p[k])), Math.max(...l.map((p) => p[k]))]), is = (a, b, off, what) => a.flat().forEach((v, i) => assert(Math.abs(v - b.flat()[i]) < off, `${what}: ${a}`));
is(size(near), [[-0.73, 0.73], [0.22, 1.12], [-2, 1.86]], 0.02, 'not as large as the old body'); is(size(far), size(near), 0.12, 'the far version is another size');
assert(file.byteLength < 1.2e6); const n = j.accessors[part.near.indices].count / 3, m = far.length / 3; assert(n <= 7000 && m <= 1200, `${n} and ${m} triangles`); assert(part.far.attributes.COLOR_0 !== undefined && j.materials[0].emissiveTexture, 'no colours far away, or nothing shines');

const high = (x0, x1, z0, z1) => Math.max(...near.filter((p) => p[0] > x0 && p[0] < x1 && p[2] > z0 && p[2] < z1).map((p) => p[1]));
const seat = high(-0.1, 0.1, 0.1, 0.5); assert(seat > 0.68 && seat < 0.84, `the saddle is at ${seat}, it was at 0.81`); assert(high(-0.15, 0.15, -2, -0.45) < 1.13, 'its nose is in the rider\'s view');
for (const [x, , z] of PODS) { const top = high(x - 0.08, x + 0.08, z + 0.15, z + 0.45); assert(top > 0.5 && top < 0.68, `the guns stand on fins at ${top}`); }
for (const [x, y, z] of NOZZLES) assert([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => near.some((p) => { const u = p[0] - x, v = p[1] - y; return p[2] > z && (u * a + v * b) > 0.11 && Math.hypot(u, v) < 0.19; })), 'the fire is not in the middle of an engine'); for (const [, y] of DISCS) assert(y > 0.18 && y < 0.23);
assert(/bikeBody\(frame, glow, plain\)/.test(fs.readFileSync('public/garage.js', 'utf8')), 'the page does not draw it');
console.log(`the hover bike's body ok: ${n} triangles, ${m} from afar`);
