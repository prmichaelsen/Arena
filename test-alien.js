// The curved towers, domes and ships in space round Vantage V3 (public/alien.js) are only for show: well outside the map, few triangles, all of them
// facing out, and on no other level. `node test-alien.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as S from './public/shared.js';
import level from './level.js';
import { alien, lift, shape, places } from './public/alien.js';
import { rounded, HALF_SIZE, CORNER } from './public/vantage2-plan.js';
import { build } from './public/shapes.js';
S.setLevel(S.allLevels(level).find((l) => l.id === 'vantage3'));
const world = new THREE.Group(), reach = S.bounds.max[0]; alien(world, reach, { value: 0 }); world.updateMatrixWorld(true);
let near = Infinity, count = 0; const p = new THREE.Vector3();
world.traverse((m) => { if (!m.isMesh) return; const g = m.geometry, at = g.attributes.position; count += (g.index?.count ?? at.count) / 3;
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); assert(Number.isFinite(p.x + p.y + p.z)); near = Math.min(near, rounded(p.x, p.z, 0, 0, HALF_SIZE, HALF_SIZE, CORNER)); } });
console.log(`${places(reach).length} structures, ${count} triangles, ${near.toFixed(1)} m from the map at the nearest`);
assert(near > 18, 'one of them is nearer than the gates were'); assert(count < 6500, 'too many triangles: with more, V3 is heavier than it was with the gates and spires');
for (const kind of ['tower', 'dome', 'ship']) { // a face turned the wrong way is a hole
  const { pos, normal, index, shell, lamp } = shape(kind), at = (l, i) => new THREE.Vector3(...l.slice(i * 3, i * 3 + 3)); let wrong = 0; assert(pos.length === normal.length && pos.length === shell.length && pos.length === lamp.length);
  for (let t = 0; t < index.length; t += 3) { const [a, b, c] = index.slice(t, t + 3), f = at(pos, b).sub(at(pos, a)).cross(at(pos, c).sub(at(pos, a))), n = at(normal, a).add(at(normal, b)).add(at(normal, c)); if (f.dot(n) <= 0) wrong++; }
  console.log(`${kind}: ${index.length / 3} triangles, ${wrong} turned in`); assert(wrong < index.length / 3 * 0.02, `${kind} has holes`);
}
assert(/if \(S\.build === 'v3'\) return lift\(world, p, clockU\);/.test(fs.readFileSync('public/game.js', 'utf8')), 'V3 has green pads');
{ const w = new THREE.Group(), ring = lift(w, S.pads[0], { value: 0 }); let n = 0; w.traverse((m) => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }); console.log(`a pad: ${n} triangles`); assert(ring.isMesh && n <= 608, 'a pad has more triangles than the green one'); }
const game = fs.readFileSync('public/game.js', 'utf8'); assert(/!S\.murk && S\.build !== 'v3'\)/.test(game) && /if \(S\.build === 'v3'\) alien\(world/.test(game), 'V3 has the gates and spires, or not these');
for (const id of ['vantage', 'vantage2']) { S.setLevel(S.allLevels(level).find((l) => l.id === id)); assert(S.build !== 'v3' && build([], [], 140, true).parts.length, `${id} has lost its gates and spires`); }
console.log('the scenery of Vantage V3 OK');
