// The tower crane (public/crane-plan.js, public/crane.js, assets/crane.glb): the file holds every part, near and far; what is drawn
// stays where people and shots are stopped; Sunder and the Sandbox have one; and only Sunder's orange wall still looks industrial.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as S from './public/shared.js';
import level from './level.js';
import { CABLES, craneBoxes, craneBraces, FROM, HOLES, PARTS } from './public/crane-plan.js';
import { sorted } from './public/crane.js';
import { build } from './public/shapes.js';

const b = fs.readFileSync(new URL('./assets/crane.glb', import.meta.url)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
assert(b.length < 3.5e6, `crane.glb is ${b.length} bytes`);
let all = { near: 0, far: 0 };
for (const [name, places] of Object.entries(PARTS)) for (const kind of ['near', 'far']) {
  const node = g.nodes.find((n) => n.name === `${FROM[name] ?? name}-${kind}`); assert(node, `${name}-${kind} is in the file`);
  const p = g.meshes[node.mesh].primitives[0], at = g.accessors[p.attributes.POSITION], n = (p.indices === undefined ? at.count : g.accessors[p.indices].count) / 3; all[kind] += n * places.length;
  for (const i of [0, 1, 2]) assert(at.min[i] / 32767 > -0.505 && at.max[i] / 32767 < 0.505 && (at.max[i] - at.min[i]) / 32767 > 0.93, `${name}-${kind} fills its place: ${at.min} to ${at.max}`);
}
assert(all.near < 150000 && all.far < 25000, `triangles: ${all.near} near, ${all.far} far`);

// every part lies in the boxes that stop people and shots, give or take; only the peak and the cables are for show. The mast and the cab are hollow: what stops there is checked in test-crane-climb.js
const solid = craneBoxes([0, 0, 0]);
for (const [name, places] of Object.entries(PARTS)) for (const { p, s } of places) {
  if (['top', 'foot', 'mast', 'head', 'cab'].includes(name)) continue;
  for (const i of [-0.4, 0, 0.4]) for (const j of [-0.4, 0, 0.4]) for (const k of [-0.4, 0, 0.4]) {
    const at = [p[0] + i * s[0], p[1] + j * s[1], p[2] + k * s[2]];
    assert(solid.some((q) => at.every((v, a) => v > q.min[a] - 0.45 && v < q.max[a] + 0.45)), `${name} at ${at} is drawn where nothing stops a shot`);
  }
}
for (const [a, z] of CABLES) assert(a.concat(z).every(Number.isFinite));

const levels = S.allLevels(level), of = (id) => levels.find((l) => l.id === id);
for (const id of ['sunder', 'sandbox']) {
  const l = of(id); assert.equal(l.cranes.length, 1, `${id} has a crane`);
  for (const q of craneBoxes(l.cranes[0])) assert(l.boxes.some((x) => x.bare && x.min.every((v, i) => v === q.min[i] && x.max[i] === q.max[i])), `${id}'s crane stops people`);
}

// the industrial look: on Sunder's orange wall along the west, and nowhere else in the game
for (const l of levels) for (const x of l.boxes) if (x.works) assert(l.id === 'sunder' && x.max[0] <= -112, `an industrial box on ${l.id} at ${x.min}`);
assert(of('sunder').boxes.filter((x) => x.works).length === 12);
const { parts } = build(of('sunder').boxes, of('sunder').scenery);
for (const { kind, geo } of parts) { geo.computeBoundingBox(); if (kind.startsWith('works-')) assert(geo.boundingBox.max.x <= -111, `${kind} reaches ${geo.boundingBox.max.x}`); }
assert(parts.some((p) => p.kind === 'works-conc') && parts.some((p) => p.kind === 'floor') && parts.some((p) => p.kind === 'huge'));

const camera = new THREE.PerspectiveCamera(73, 1.6, 0.05, 900); camera.updateMatrixWorld();
const part = (z) => ({ middle: new THREE.Vector3(0, 0, z), radius: 2.7 });
assert.deepEqual(sorted([part(-10), part(-60), part(20)], camera), { near: [0], far: [1] }, 'close, far off, and behind you');
console.log(`crane ok: ${all.near} triangles near, ${all.far} far, ${(b.length / 1e6).toFixed(1)} MB`);
