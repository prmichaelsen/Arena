// The Dash Beam's models: as long and as wide as the ones they replaced, held in the same place, with nothing in the middle in front of the
// wings, the lights on the surface, and in your own view wings that open and close.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { DASH_GUN, winged } from './public/dash-gun.js';

const { dash, 'dash-fist': fist } = DASH_GUN;
function points(m) {
  const b = fs.readFileSync(new URL(`.${m.src}`, import.meta.url)), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), a = g.accessors[g.meshes[0].primitives[0].attributes.POSITION], v = g.bufferViews[a.bufferView], o = 28 + n + v.byteOffset;
  return { at: Array.from({ length: a.count }, (_, i) => [0, 2, 4].map((k) => b.readInt16LE(o + i * v.byteStride + k) / 32767)), meshes: g.meshes[0].primitives.length };
}
const span = (all, k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))], near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
const gun = points(dash).at, arm = points(fist).at;

// the old one ran from -0.48 to 0.36, with its handle under 0.25; the old arms were 0.44 from tip to tip with their front at -0.116, and the sleeve went back and down
const [front, back] = span(gun, 0); near(back - front, 0.84, 0.01, 'its length'); near(front, -0.48, 0.02, 'its nose'); assert.deepEqual([dash.long, dash.grip, dash.view], [1, [0.3, -0.05], 'dash-fist']);
const handle = gun.filter((p) => p[1] < -0.12); assert(handle.length > 100); near(handle.reduce((s, p) => s + p[0], 0) / handle.length, 0.25, 0.06, 'its handle');
const [left, right] = span(arm, 2); near(right - left, 0.44, 0.01, 'from tip to tip in your own view'); near(span(arm, 0)[0], -0.116, 0.012, 'and how far in front of the fist'); assert.deepEqual([fist.long, fist.grip], [1, [0, 0]]);
assert(arm.some((p) => p[0] > 0.44 && p[1] < -0.15), 'the arm goes on back and down, out of the view');
assert.equal(points(dash).meshes, 2, 'a coarser one for far away');

for (const [name, all, body] of [['on the map', gun, 0.09], ['in your own view', arm, 0.06]]) {
  const wings = all.filter((p) => Math.abs(p[2]) > body), edge = Math.min(...wings.map((p) => p[0])), nose = Math.min(...all.filter((p) => Math.abs(p[2]) < body).map((p) => p[0]));
  assert(nose > edge - 0.045, `${name} something sticks out in the middle: ${nose} against ${edge}`);
  const tip = Math.max(...all.map((p) => Math.abs(p[2]))), tips = wings.filter((p) => Math.abs(p[2]) > tip - 0.01).map((p) => p[0]); assert(Math.min(...tips) > edge + 0.12, `${name} the wings curve back`);
  near(...span(all, 2).map(Math.abs), 0.005, `${name} both wings are as long`);
}
for (const [m, all] of [[dash, gun], [fist, arm]]) for (const g of m.glow()) { // no light floats beside the metal
  const p = g.attributes.position; for (let i = 0; i < p.count; i += 5) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; assert(q.every(Number.isFinite)); const off = Math.min(...all.map((a) => Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]))); assert(off < 0.03, `a light at ${q.map((x) => x.toFixed(3))} is ${off.toFixed(3)} from the model`); }
}
{ // the wings open: folded up to where the tips are, then further, for the metal and the lights alike
  const both = [new THREE.MeshLambertMaterial(), new THREE.MeshBasicMaterial()], set = winged(...both), made = both.map((m) => { const s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>' }; m.onBeforeCompile(s); assert(s.vertexShader.includes('uniform float open') && s.vertexShader.includes('transformed.z +=')); return s.uniforms.open; });
  assert(made[0] === made[1] && made[0].value === 0); set(0.1); assert.equal(made[0].value, 0, 'short beams stay folded'); set(1.05); near(made[0].value, 0.83, 1e-6, 'open'); set(0); assert.equal(made[0].value, 0, 'closed again');
  assert(fist.opens && !dash.opens, 'only in your own view');
}
console.log('dash beam models ok');
