// The Dash Beam's models: as long as the first one and held in the same place, with nothing in the middle in front of the head, the lights on
// the surface; blades of light that start at the sockets, curve back, and in a dash end where the sim has the beams; jets behind the arms.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { DASH_GUN } from './public/dash-gun.js';
import { launcher } from './public/launcher.js';
import { wings } from './public/dash.js';
import { wingAt, wingBack } from './public/shared.js';
import level from './level.js';

const { dash, 'dash-fist': fist } = DASH_GUN;
function points(m) {
  const b = fs.readFileSync(new URL(`.${m.src}`, import.meta.url)), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), a = g.accessors[g.meshes[0].primitives[0].attributes.POSITION], v = g.bufferViews[a.bufferView], o = 28 + n + v.byteOffset;
  return { at: Array.from({ length: a.count }, (_, i) => [0, 2, 4].map((k) => b.readInt16LE(o + i * v.byteStride + k) / 32767)), meshes: g.meshes[0].primitives.length };
}
const span = (all, k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))], near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
const gun = points(dash).at, arm = points(fist).at, off = (all, q) => Math.min(...all.map((a) => Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2])));

const [front, back] = span(gun, 0); near(back - front, 0.84, 0.01, 'its length'); near(front, -0.48, 0.02, 'its nose'); assert.deepEqual([dash.long, dash.grip, dash.view], [1, [0.3, -0.05], 'dash-fist']);
const handle = gun.filter((p) => p[1] < -0.12); assert(handle.length > 100); near(handle.reduce((s, p) => s + p[0], 0) / handle.length, 0.25, 0.06, 'its handle');
assert(!arm.some((p) => p[0] > 0.1), 'no arm of its own: your hands are own-arms.js'); near(...span(arm.filter((p) => Math.hypot(p[0] - 0.017, p[1] + 0.032) < 0.014), 2).map(Math.abs), 0.005, 'the bar the fist closes round, as long to both sides');
assert.equal(points(dash).meshes, 2, 'a coarser one for far away');

for (const [name, m, all, body] of [['on the map', dash, gun, 0.07], ['in your own view', fist, arm, 0.05]]) {
  const arms = all.filter((p) => Math.abs(p[2]) > body), edge = Math.min(...arms.map((p) => p[0])), nose = Math.min(...all.filter((p) => Math.abs(p[2]) < body).map((p) => p[0]));
  assert(nose > edge - 0.045, `${name} something sticks out in the middle: ${nose} against ${edge}`);
  near(...span(all, 2).map(Math.abs), 0.01, `${name} both arms are as long`);
  for (const g of m.glow()) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 5) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; assert(q.every(Number.isFinite)); const d = off(all, q); assert(d < 0.03, `a light at ${q.map((x) => x.toFixed(3))} is ${d.toFixed(3)} from the model`); } }
  const { root, jet, wide, thick } = m.launch, tip = span(all, 2)[1]; near(root[2], tip, 0.02, `${name} the blade starts in the mouth of the socket, at the end of the arm`);
  for (const s of [1, -1]) {
    assert(off(all, [root[0], root[1], s * root[2]]) < 0.045, 'which is there on both sides');
    const rim = all.filter((p) => Math.abs(Math.hypot(p[1] - jet[1], p[2] - s * jet[2]) - wide * 1.15) < wide * 0.25 && Math.abs(p[0] - jet[0]) < 0.03); assert(rim.length > 20, `${name} a nozzle stands round the flame: ${rim.length}`);
  }
  assert(thick[1] > thick[0], 'thicker in a dash');

  const beams = launcher(), at = (i, k) => beams.along(i, k, new THREE.Vector3()); beams.fit(m.launch);
  for (const i of [0, 1]) { const s = i ? -1 : 1, a = at(i, 0), mid = at(i, 0.5), b = at(i, 1); near(a.z, s * root[2], 1e-9, 'from the socket'); assert(s * b.z > s * a.z + 0.05 && b.x > a.x + 0.05, 'out and back'); assert(mid.x < (a.x + b.x) / 2 - 0.005, 'in a curve, like the arm of a crossbow'); }
  const whole = Math.abs(at(0, 1).z); beams.rest(0); assert(Math.abs(at(0, 1).z) < whole, 'shorter until it has reloaded'); assert.equal(beams.uniforms.thrust.value, 0, 'no jets at rest');
}

{ // someone else's dash: the blades end where the sim has the beams, start at the weapon and not at the body, and the jets burn until it is over
  const w = level.weapons.dash, scene = new THREE.Scene(), all = wings(scene), beams = launcher(), held = new THREE.Group(); held.add(beams); beams.fit(dash.launch);
  held.position.set(0.25, 1.3, -0.4); held.rotation.y = -Math.PI / 2; held.updateMatrixWorld(true); // as in a fighter's hands who looks along -z
  held.dash = (ends, open, thrust) => { beams.rest(1); beams.dash(ends.map((p) => beams.worldToLocal(p.clone())), open, thrust); return (k, ...to) => to.forEach((p, i) => beams.localToWorld(beams.along(i, k, p))); };
  all.start(7, w, [0, 0, -1], [1, 0, 0], w.lasts); const feet = new THREE.Vector3(), frame = (dt) => all.frame(dt, () => ({ held, at: feet, up: 1.08 }));
  frame(0.05); assert.equal(beams.uniforms.thrust.value, 0, 'not before they are seen to set off'); frame(0.03 + 0.2); frame(0.01);
  const c = all.live.get(7), reach = wingAt(w, c.k), tip = (i) => beams.localToWorld(beams.along(i, 1, new THREE.Vector3())), ends = [tip(0), tip(1)].sort((a, b) => a.x - b.x);
  for (const [i, s] of [[0, -1], [1, 1]]) { near(ends[i].x, s * reach, 1e-6, 'as far out as the beam that hits'); near(ends[i].z, wingBack(w, reach), 1e-6, 'and as far back'); near(ends[i].y, 1.08, 1e-6, 'at its height'); }
  const start = beams.localToWorld(beams.along(0, 0, new THREE.Vector3())); assert(start.distanceTo(new THREE.Vector3(0, 1.08, 0)) > 0.5, 'not out of the body');
  assert.equal(beams.uniforms.thrust.value, 1, 'the jets burn'); assert.equal(c.rows.length, 2); assert(c.sheet.visible, 'and it leaves a sheet of light');
  frame(0.25); frame(0.1); assert(beams.uniforms.thrust.value < 1 && Math.abs(tip(0).x) < reach, 'over: they die down and draw in'); frame(0.3); assert.equal(all.live.size, 0, 'and it is gone');
  let own = null; all.start(1, w, [0, 0, -1], [1, 0, 0]); all.frame(0.1, () => ({ k: 1, held: { dash: (e, open, thrust) => { own = [e, open, thrust]; } } })); assert(own[0].out > 0.4 && own[0].out < 0.55 && own[1] === 1 && own[2] === 1, 'your own: long, but still on the screen');
}
{ // black blades with a white glow: the black lies on top of the glow and is drawn below black, which the page cuts off at the end
  const read = (x) => fs.readFileSync(new URL(x, import.meta.url), 'utf8'), m = launcher(), part = m.geometry.attributes.part, kinds = []; for (let i = 0; i < part.count; i++) if (kinds.at(-1) !== part.getX(i)) kinds.push(part.getX(i));
  assert.deepEqual(kinds.slice(0, 2), [1, 0], 'the glow first, then the blade'); assert.match(m.material.fragmentShader, /mix\(1\.0, -0\.\d+,/);
  const line = 'texture2D( tDiffuse, vUv )'; assert(read('./node_modules/three/examples/jsm/shaders/OutputShader.js').includes(line), 'the line of three.js that game.js changes'); assert(read('./public/game.js').includes(`max( ${line}, 0.0 )`));
}
console.log('dash beam models, blades and jets ok');
