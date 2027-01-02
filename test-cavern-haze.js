// @scry.entry
// id: code.arena-cavern-haze-test~689d3fa8
// kind: code
// status: active
// weight: 0.3
// tags: ["topic:arena", "arena", "ice-level", "cavern", "topic:fog", "fog", "topic:testing", "testing"]
// summary: >
//   Checks that the fog of the ice level's cavern stays inside the cavern, is too thin to hide anybody, that nothing but the pit is low enough to fade into the
//   pit's blue, and that no other level has any of it. Also: test-cavern-haze.js, egg fits the cavern, faint fog, one list for all materials.
// rationale: >
//   Whoever widens the cavern, digs deeper beside it or thickens the fog should hear of it.
// applies: changing the cavern, its fog or its pit, digging lower than the lower bridge anywhere on the ice level
// seeded_questions:
//   - "What checks that the cavern's fog stays in the cavern?"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as THREE from 'three';
import orbit from './level.js';
import { HAZE, HOLLOW, LOST, PIT } from './ice-cavern.js';
import { iceHeight } from './level-ice.js';
import { ways } from './ice-plan.js';
import { clear, haze } from './public/cavern-haze.js';
import { flasher } from './public/soldier.js';

const level = orbit.levels.find((l) => l.id === 'ice'), { at, size, much, deep } = HAZE, [[x0], [x1]] = HOLLOW.pts, wall = (x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), z) - HOLLOW.half;
assert.deepEqual(level.land.haze, [HAZE]); for (const l of [orbit, ...orbit.levels]) if (l !== level) assert.ok(!l.land?.haze, `${l.id} has no haze`);
// the egg lies in the open of the cavern: not in the ice round it, and nowhere outside
for (let a = 0; a < 48; a++) for (let b = 1; b < 24; b++) {
  const t = a * Math.PI / 24, u = b * Math.PI / 24 - Math.PI / 2, p = [at[0] + size[0] * Math.cos(u) * Math.cos(t), at[1] + size[1] * Math.sin(u), at[2] + size[2] * Math.cos(u) * Math.sin(t)];
  assert.ok(wall(p[0], p[2]) < 0, `${p} is out of the cavern`); if (wall(p[0], p[2]) < -2) assert.ok(iceHeight(p[0], p[2]) < p[1] + 0.1 || p[1] < PIT, `${p} is in the ice`);
}
// Walls at the far end of the longest line through it keep 80 parts in 100 of their own light. People keep all of theirs (below)
assert.ok(Math.exp(-much * 2 * Math.max(...size)) > 0.8, 'the fog is too thick'); assert.ok(much > 0);
// nobody stands as low as where the pit begins to fade, and nothing else on the level is as low
for (const [name, , pts] of ways) for (const [, , y = 0] of pts) assert.ok(y > deep[0] + 1, `${name} runs where the pit's blue begins`);
const g = level.ground; for (let j = 0; j < g.d; j++) for (let i = 0; i < g.w; i++) { const x = g.x + i * g.step, z = g.z + j * g.step; if (wall(x, z) > 1) assert.ok(g.h[j * g.w + i] > deep[0] + 1, `the ground at ${x}, ${z} is as low as the pit`); }
assert.ok(deep[1] < LOST && deep[1] > PIT, 'the bottom is all blue, and who falls is out before they are');

// every material reads the same numbers, and a level without haze sets them to nothing
const list = haze(level.land.haze); assert.ok(Math.abs(list[3] - much) < 1e-6); assert.equal(THREE.UniformsUtils.clone(THREE.ShaderLib.lambert.uniforms).roomHaze.value, list); assert.equal(THREE.UniformsUtils.clone(THREE.UniformsLib.fog).roomHaze.value, list);
{ // people are drawn without the fog, and still fade into the pit when they fall
  const m = new THREE.MeshLambertMaterial(), shader = { uniforms: {}, fragmentShader: '' }; flasher([m]); m.onBeforeCompile(shader); const own = shader.uniforms.roomHaze.value;
  assert.notEqual(own, list); assert.ok(own[3] > 0 && own[3] < 1e-6); assert.deepEqual([...own.slice(4)], [...list.slice(4)]); haze(undefined); assert.ok(own.every((v) => v === 0)); const other = { uniforms: {} }; clear(other); assert.equal(other.uniforms.roomHaze.value, own);
}
assert.ok(haze(undefined).every((v) => v === 0)); assert.ok(haze([]).every((v) => v === 0));
await import('./public/cavern-haze.js?again'); assert.equal(THREE.ShaderChunk.fog_fragment.split('roomHaze[0].w > 0.0').length, 2, 'loaded again, it is there once');
console.log('cavern haze: inside the cavern, faint, and nowhere else');
