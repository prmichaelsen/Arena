// The buggy's six-barrelled gun as far as it can be checked without drawing it: the model's barrels stand where the beams leave,
// it clears the roll cage and the driver's crosshair, and its flash, kick and lights run their course.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as V from './public/vehicles.js';
import { AT, LONG, MODEL, MUZZLE, buggyGun } from './public/buggy-gun.js';

const w = V.GUNS.buggyrail, file = fs.readFileSync(new URL(`./assets/${MODEL}.glb`, import.meta.url)), head = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + head)), prim = j.meshes[0].primitives[0], acc = j.accessors[prim.attributes.POSITION];
assert(j.accessors[prim.indices].count / 3 <= 7000, 'too many triangles'); const v = j.bufferViews[acc.bufferView], bin = file.subarray(28 + head), pts = [];
for (let i = 0; i < acc.count; i++) pts.push([0, 1, 2].map((k) => bin.readInt16LE((v.byteOffset ?? 0) + i * v.byteStride + k * 2) / 32767 * LONG));
const low = (k) => Math.min(...pts.map((p) => p[k])), high = (k) => Math.max(...pts.map((p) => p[k])); assert(Math.abs(low(2) - MUZZLE) < 0.01 && Math.abs(high(2) + MUZZLE) < 0.01, 'it points along -z');
// six mouths, each where barrel() has it; and every barrel runs all the way back to the housing
const slice = (z0, z1) => pts.filter((p) => p[2] > z0 && p[2] < z1);
for (let n = 0; n < 6; n++) {
  const [x, y] = V.barrel(w, n), near = (list) => list.filter((p) => Math.abs(p[0] - x) < 0.12 && Math.abs(p[1] - y) < 0.14), mouth = near(slice(MUZZLE - 0.01, MUZZLE + 0.04)); assert(mouth.length > 8, `no barrel ${n}`);
  for (const [k, at] of [[0, x], [1, y]]) { const m = mouth.map((p) => p[k]); assert(Math.abs((Math.min(...m) + Math.max(...m)) / 2 - at) < 0.02, `barrel ${n} is off its beam`); }
}
assert.equal(slice(MUZZLE - 0.01, MUZZLE + 0.04).filter((p) => Math.abs(p[1]) < 0.05).length, 0, 'something stands between the two rows');
assert(2.36 + low(1) > 1.98, 'it sinks into the roll cage'); assert(2.36 + high(1) < V.KINDS.buggy.eye[1], 'it covers the crosshair of a driver who looks straight ahead');

console.warn = () => {}; // there is no page here to load the model from
const mount = new THREE.Group(); mount.position.set(1, 2, 3); mount.rotation.y = Math.PI / 2; const gun = buggyGun(mount), block = mount.children[0], strips = block.children.find((m) => m.geometry.type === 'BufferGeometry' && !m.isPoints && m.isMesh);
const at = gun.tip(0).sub(new THREE.Vector3(1, 2, 3)), [x, y] = V.barrel(w, 0); assert(Math.abs(at.x - (MUZZLE + AT)) < 1e-6 && Math.abs(at.y - y) < 1e-6 && Math.abs(at.z + x) < 1e-6, `the beam leaves from ${at.toArray()}`);
const bright = () => strips.material.color.g; for (let i = 0; i < 10; i++) gun.frame(1 / 60); const full = bright(); assert.equal(block.position.z, AT);
gun.fire(); gun.frame(1 / 60); assert(bright() < full * 0.2 && block.position.z > AT + 0.1, 'no kick, or its lights stay on');
for (let i = 0; i < 60; i++) gun.frame(1 / 60); assert.equal(block.position.z, AT, 'it does not come forward again'); assert(bright() > full * 0.25 && bright() < full * 0.7);
for (let i = 0; i < 95; i++) gun.frame(1 / 60); assert.equal(bright(), full, 'reloaded, but its lights are not back'); gun.dispose();
console.log('buggy gun ok');
