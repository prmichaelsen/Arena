// @scry.entry
// id: code.arena-test-level-shadows~41b2cbbb
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:shadows", "shadows", "topic:testing", "testing"]
// summary: >
//   Test of ArenaCraft's level shadows (public/shade.js): which levels have them, that the sun's view holds all of a level, that one pixel of them
//   stays under 12 cm, and that they are drawn once. Also: test-shade.js, shadow map, new level without shadows.
// rationale: >
//   Shadows that are drawn for every frame look the same and cost a second drawing of the level.
// applies: >
//   adding a level, changing public/shade.js
// seeded_questions:
//   - "Why does test-shade.js fail for my new level?"
//   - "arena shadow test"
// @scry.entry.end
// The shadows of a level (public/shade.js): which levels have them, that the sun's view holds all of the level, and that they are drawn once.
// `node test-shade.js`, 0.5 s.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import orbit from './level.js';
import * as S from './public/shared.js';
import { shade, shaded } from './public/shade.js';

assert.match(THREE.ShaderChunk.shadowmap_pars_fragment, /shadow = texture\( shadowMap, vec3\( shadowCoord\.xy, shadowCoord\.z \) \);/, 'a point of the picture is looked up once, and not five times: three.js has changed, see shade.js');

const has = {};
for (const own of [orbit, ...orbit.levels]) { const level = { ...orbit, ...own }; // as the server fills them in
  S.setLevel(level); has[level.id] = shaded(S);
  const renderer = { shadowMap: { autoUpdate: true }, capabilities: { maxTextureSize: 16384 } }, sun = new THREE.DirectionalLight(), air = new THREE.HemisphereLight(), world = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhongMaterial()), lamp = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); world.add(floor, lamp);
  sun.position.set(14, 30, 8); const way = sun.position.clone().normalize(); shade(renderer, sun, air, world, S, false);
  assert.equal(sun.castShadow, has[level.id]); assert.equal(renderer.shadowMap.autoUpdate, false, 'the shadows are not drawn again for every frame');
  assert.ok(sun.position.clone().sub(sun.target.position).normalize().distanceTo(way) < 1e-6, 'the sun shines from where it did');
  assert.equal(floor.castShadow && floor.receiveShadow, has[level.id]); assert.equal(lamp.castShadow, false, 'what shines by itself throws none');
  if (!has[level.id]) { assert.ok(!renderer.shadowMap.needsUpdate); continue; }
  assert.ok(renderer.shadowMap.needsUpdate); renderer.shadowMap.needsUpdate = false;
  world.add(new THREE.Mesh()); assert.ok(!renderer.shadowMap.needsUpdate); world.add(new THREE.LOD()); assert.ok(renderer.shadowMap.needsUpdate, 'a model that arrives later is in them');
  sun.updateMatrixWorld(); sun.shadow.updateMatrices(sun);
  const { min, max } = S.bounds; // every corner of the level is in the sun's view
  for (let i = 0; i < 8; i++) { const p = new THREE.Vector3(...[0, 1, 2].map((a) => (i >> a & 1 ? max : min)[a])).project(sun.shadow.camera); for (const k of p.toArray()) assert.ok(Math.abs(k) < 1.0001, `${level.id} ${k}`); }
  const c = sun.shadow.camera, pixel = Math.max(c.right, c.top) * 2 / sun.shadow.mapSize.x; assert.ok(pixel < 0.12, `${level.id}: one pixel of the shadows is ${pixel} m`);
  console.log(level.id, (pixel * 100).toFixed(1), 'cm a pixel');
}
assert.deepEqual(Object.keys(has).filter((k) => !has[k]), ['foundry', 'gulch', 'sirocco', 'mirewood']);
console.log('shadows: ok');
