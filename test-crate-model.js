// The look of the exploding crates (public/crate-model.js): the files hold what the game expects, fill the crate's hit box and no
// more, stand in the Sandbox to be compared, and are drawn with few triangles when they look small.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as S from './public/shared.js';
import level from './level.js';
import { LOOK, LOOKS, sorted } from './public/crate-model.js';

assert(LOOKS.includes(LOOK));
const sandbox = S.allLevels(level).find((l) => l.id === 'sandbox');
for (const look of LOOKS) {
  const b = fs.readFileSync(new URL(`./assets/crate-${look}.glb`, import.meta.url)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  assert(sandbox.shows.some((s) => s.model === `crate-${look}` && s.tall === S.CRATE), `${look} stands in the Sandbox at its real size`);
  assert.deepEqual(g.nodes.map((n) => n.name), ['near', 'far']);
  const [near, far] = g.nodes.map((n) => { const p = g.meshes[n.mesh].primitives[0], at = g.accessors[p.attributes.POSITION]; return { triangles: g.accessors[p.indices].count / 3, min: at.min.map((x) => x / 32767), max: at.max.map((x) => x / 32767), skin: g.materials[p.material] }; });
  assert(near.triangles > 2000 && near.triangles <= 5000, `${look}: ${near.triangles} triangles`); assert.equal(far.triangles, 12);
  for (const k of [near, far]) assert(k.skin.emissiveTexture && k.skin.pbrMetallicRoughness.baseColorTexture, 'both have a picture and one of what shines');
  for (const i of [0, 1, 2]) for (const [k, off] of [[near, 0.005], [far, 0.02]]) assert(Math.abs(k.min[i] + 0.5) < off && Math.abs(k.max[i] - 0.5) < off, `${look} fills the hit box: ${k.min} to ${k.max}`);
}

const camera = new THREE.PerspectiveCamera(73, 1.6, 0.05, 900); camera.updateMatrixWorld(); // it looks along -z
const at = [[0, 0, -4], [0, 0, -40], [0, 0, 20], [2, 0, -5], [30, 0, -5]].map((p) => new THREE.Vector3(...p));
assert.deepEqual(sorted(at, [1, 1, 1, 0, 1], camera), { near: [0], far: [1] }, 'not those behind you, to the side of the view, or gone');
camera.fov = 10; camera.updateProjectionMatrix();
assert.deepEqual(sorted(at, [1, 1, 1, 0, 1], camera), { near: [0, 1], far: [] }, 'through a scope a crate far away is drawn in full');
console.log('crate model ok');
