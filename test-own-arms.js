// Your own hands in first person: every gun has a grip, the fingers and palm are on the gun and not deep inside it, the left hand is a mirrored
// one with its outside out, nothing comes between your eye and the crosshair, and the arms have the team's colour. `node test-own-arms.js`, 3 s.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import level from './level.js';
import { TEAMS } from './public/modes.js';
import { GRIPS } from './public/grips.js';
import { NEUTRAL, armColour, armsOn, fold } from './public/own-arms.js';

const KIND = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535] };
function model(path) {
  const b = fs.readFileSync(new URL(path, import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), { attributes, indices } = j.meshes[0].primitives[0], g = new THREE.BufferGeometry();
  const read = (i, size) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], [K, max] = KIND[a.componentType], one = K.BYTES_PER_ELEMENT, step = v.byteStride ?? size * one, out = new Float32Array(a.count * size); for (let k = 0; k < a.count; k++) { const from = bin.byteOffset + v.byteOffset + k * step, part = new K(bin.buffer.slice(from, from + size * one)); for (let c = 0; c < size; c++) out[k * size + c] = a.normalized ? part[c] / max : part[c]; } return new THREE.BufferAttribute(out, size); };
  for (const [name, size] of [['POSITION', 3], ['NORMAL', 3], ['TEXCOORD_0', 2], ['_RIG', 4]]) if (name in attributes) g.setAttribute({ POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', _RIG: '_rig' }[name], read(attributes[name], size));
  g.setIndex(new THREE.BufferAttribute(Uint16Array.from(read(indices, 1).array), 1)); return g;
}
const arm = model('./assets/own-arm-1.glb'), triangles = arm.index.count / 3, points = arm.attributes.position.count;
assert(triangles < 9000, `an arm is drawn twice on every frame: ${triangles} triangles`);

assert.deepEqual(Object.keys(level.weapons).filter((id) => !GRIPS[id]), [], 'every gun has a grip: add a new one to agent/design/mocks/own-arms/originals/hold.json and run solve.py');
const ONE = ['pulse', 'dash']; // held in one hand
for (const id in GRIPS) {
  assert.deepEqual(Object.keys(GRIPS[id]), ONE.includes(id) ? ['right'] : ['right', 'left'], `the hands on ${id}`);
  const both = armsOn(arm, id), p = both.attributes.position; assert.equal(p.count, points * Object.keys(GRIPS[id]).length); assert(p.array.every(Number.isFinite), id);
  for (let i = 0; i < p.count; i += 3) { // what is held stands at `at` from the eye (game.js): the middle of the screen stays free
    const at = id === 'dash' ? [0, -0.21, -0.5] : [0.28, -0.23, -0.42], z = p.getZ(i) + at[2]; if (z > -0.05) continue;
    assert(Math.hypot((p.getX(i) + at[0]) / -z, (p.getY(i) + at[1]) / -z) > 0.2, `a hand on ${id} is in front of the crosshair`);
  }
  for (const s in GRIPS[id]) {
    const g = fold(arm, GRIPS[id][s], s === 'left'), at = g.attributes.position, n = g.attributes.normal, ix = g.index.array, [a, b, c, u] = Array.from({ length: 4 }, () => new THREE.Vector3()); let out = 0;
    for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(at, ix[i]); b.fromBufferAttribute(at, ix[i + 1]).sub(a); c.fromBufferAttribute(at, ix[i + 2]).sub(a); if (b.cross(c).dot(u.fromBufferAttribute(n, ix[i])) > 0) out++; }
    assert(out / triangles > 0.94, `the ${s} hand on ${id} is inside out: ${out} of ${triangles}`);
    const wrist = GRIPS[id][s].bend; assert(Math.hypot(...wrist) < 1.3, `the ${s} wrist on ${id} is broken`);
  }
}
// The hands are where the gun is, for the guns whose models have the same small numbers as the arm.
for (const [id, file, long, grip] of [['rocket', 'rocket-2', 1.3, [0.03, -0.03]], ['shotgun', 'shotgun-2', 1, [0.15, 0]], ['sniper', 'sniper-2', 1.7, [0.27, -0.045]], ['rifle', 'rifle-2', 1.05, [0.17, -0.03]]]) {
  const g = model(`./assets/gun-${file}.glb`).attributes.position, k = long * 0.62, gun = Array.from({ length: g.count }, (_, i) => [-g.getZ(i) * k, (g.getY(i) - grip[1]) * k, (g.getX(i) - grip[0]) * k]);
  for (const s of ['right', 'left']) { const h = fold(arm, GRIPS[id][s], s === 'left').attributes.position; let on = 0; for (let i = 0; i < points; i += 5) { const q = [h.getX(i), h.getY(i), h.getZ(i)]; if (gun.some((p) => Math.abs(p[0] - q[0]) < 0.006 && Math.abs(p[1] - q[1]) < 0.006 && Math.abs(p[2] - q[2]) < 0.006)) on++; } assert(on > 30, `the ${s} hand holds the ${id}: ${on} points on it`); }
}
assert.equal(armsOn(arm, 'claw'), null, 'the infected have arms of their own');
assert.deepEqual([0, 1, undefined].map((t) => armColour(t, TEAMS)), [TEAMS[0].colour, TEAMS[1].colour, NEUTRAL]);
console.log(`own arms: ${Object.keys(GRIPS).length} guns held, ${triangles} triangles an arm`);
