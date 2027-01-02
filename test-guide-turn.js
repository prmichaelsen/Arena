// The guide turns every gun and power-up about its own middle: what it measures to find that middle (Box3.setFromObject, exact) must be
// what is drawn. The Dash Beam's blades are placed by their shader, and their bare geometry once put its middle three metres off.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { holder } from './public/guns.js';
import { DASH_GUN } from './public/dash-gun.js';
import level from './level.js';

const measure = (m) => { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m, true); return { b, mid: b.getCenter(new THREE.Vector3()), size: b.getSize(new THREE.Vector3()) }; };
function shapeOf(src) { // the points of a model's first mesh, which is all a box needs
  const f = fs.readFileSync(new URL(`.${src}`, import.meta.url).pathname), n = f.readUInt32LE(12), j = JSON.parse(f.subarray(20, 20 + n)), a = j.accessors[j.meshes[0].primitives[0].attributes.POSITION], v = j.bufferViews[a.bufferView], o = 28 + n + (v.byteOffset ?? 0);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: a.count * 3 }, (_, i) => f.readInt16LE(o + Math.floor(i / 3) * v.byteStride + i % 3 * 2) / 32767), 3));
}
const store = {}; for (const m of Object.values(DASH_GUN)) store[m.as] = { shape: shapeOf(m.src), fetched: true, ready: true, map: null };

{ // the Dash Beam with its blades
  const g = holder(store, 1, true); g.show('dash', 0xffffff); const { b, mid, size } = measure(g);
  const body = new THREE.Box3(); g.traverse((x) => { if (x.isMesh && x.geometry === store['dash-launcher'].shape) body.expandByObject(x, true); }); const own = body.getCenter(new THREE.Vector3());
  assert(mid.distanceTo(own) < 0.06, `it turns about ${mid.toArray()}, and the gun's middle is ${own.toArray()}`);
  assert(size.x > body.max.x - body.min.x + 0.3 && size.x < 1.6 && size.z < 1.1 && size.y < 0.6, `its blades fit in the picture too: ${size.toArray()}`); assert(b.containsBox(body));
}
// every gun: no part of it lies far from the rest
const guns = level.weapons; assert(Object.keys(guns).length >= 10);
GLTFLoader.prototype.load = () => {}; // Node cannot fetch their models: they keep the plain shape, and the lights are their own
for (const id in guns) for (const onMap of [true, false]) {
  const g = holder(store, 1, onMap); g.show(id, guns[id].colour); const { size } = measure(g);
  assert(Math.max(size.x, size.y, size.z) < 2.2, `${id} measures ${size.toArray().map((x) => x.toFixed(2))}`);
}
console.log('guide: every gun turns about its middle ok');
