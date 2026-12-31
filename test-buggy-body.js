// The buggy's body and wheels as far as they can be checked without drawing them: they fill the same space as the buggy that is driven
// and shot at, leave room for its riders, its wheels and its launcher, and stay cheap from far away.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as V from './public/vehicles.js';
import { BODY, WHEEL, WHEELS, buggyBody } from './public/buggy-body.js';

function read(name) { // the meshes of a file, as { triangles, points in metres }
  const file = fs.readFileSync(new URL(`./assets/${name}.glb`, import.meta.url)), head = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + head)), bin = file.subarray(28 + head), out = { bytes: file.length };
  for (const n of j.nodes) {
    const p = j.meshes[n.mesh].primitives[0], acc = j.accessors[p.attributes.POSITION], v = j.bufferViews[acc.bufferView], at = [];
    for (let i = 0; i < acc.count; i++) at.push([0, 1, 2].map((k) => bin.readInt16LE((v.byteOffset ?? 0) + i * v.byteStride + k * 2) / 32767 * n.scale[k]));
    out[n.name] = { triangles: j.accessors[p.indices].count / 3, at };
  }
  return out;
}
const span = (list, k) => { const q = list.map((p) => p[k]); return [Math.min(...q), Math.max(...q)]; }, near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a.toFixed(3)}, not ${b}`);
const K = V.KINDS.buggy, car = read(BODY), tyre = read(WHEEL), body = car.body.at;

// as large as the box that shots hit, give or take a bumper and the mudguards
near(span(body, 0)[0], -K.wide, 0.06, 'its left side'); near(span(body, 0)[1], K.wide, 0.06, 'its right side'); near(span(body, 2)[0], -K.long, 0.15, 'its nose'); near(span(body, 2)[1], K.long, 0.15, 'its tail');
// the wheels are where they were, stand on the ground, and no mudguard cuts into one
assert.deepEqual(WHEELS, [[-1.02, 0.56, -1.35], [1.02, 0.56, -1.35], [-1.02, 0.56, 1.3], [1.02, 0.56, 1.3]]);
for (const k of [1, 2]) { const [a, b] = span(tyre.wheel.at, k); near(a, -0.56, 0.01, 'the wheel'); near(b, 0.56, 0.01, 'the wheel'); }
for (const [x, y, z] of WHEELS) assert.equal(body.filter((p) => Math.abs(p[0] - x) < 0.2 && Math.abs(Math.hypot(p[1] - y, p[2] - z) - 0.46) < 0.1).length, 0, 'the body cuts into a tyre'); // the hub is inside the rim
// room for both riders from the cushions up, and the launcher turns above the roll cage, on its post
for (const [x, y, z] of K.seats) assert.equal(body.filter((p) => Math.abs(p[0] - x) < 0.14 && Math.abs(p[2] - (z - 0.05)) < 0.15 && p[1] > y + 0.4 && p[1] < 1.6).length, 0, 'something stands where a rider sits');
near(span(body, 1)[1], 2.06, 0.02, 'its highest point'); const top = body.filter((p) => p[1] > 2.03); near((span(top, 2)[0] + span(top, 2)[1]) / 2, 1.22, 0.03, 'the plate under the launcher');
// lights on both sides, all of them on the body
const lamps = car.glow.at; near(span(lamps, 0)[0], -span(lamps, 0)[1], 0.03, 'its lights are not the same on both sides'); assert(span(lamps, 2)[0] < -1.7 && span(lamps, 2)[1] > 1.8, 'lights in front and at the back');
// cheap: near 37,400 triangles with its wheels, far 6,600
assert(car.body.triangles + 4 * tyre.wheel.triangles < 38000 && car.far.triangles + 4 * tyre.far.triangles < 7000, 'too many triangles'); assert(car.bytes + tyre.bytes < 1.8e6, 'too much to load');

console.warn = () => {}; // there is no page here to load the models from: plain shapes stand in, on wheels that turn
const g = new THREE.Group(), frame = new THREE.Group(); g.add(frame); const b = buggyBody(g, frame, new THREE.MeshBasicMaterial()); assert.equal(b.wheels.length, 4); await new Promise((f) => setTimeout(f, 50));
assert(frame.children.some((m) => m.geometry?.type === 'BoxGeometry'), 'without its model the buggy cannot be seen'); for (const { w } of b.wheels) assert(w.children.length >= 2); b.dispose();
console.log('buggy body ok');
