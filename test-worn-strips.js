// @scry.entry
// id: code.arena-worn-strips~5eb25f9c
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:guns", "guns", "topic:reload-strips", "reload-strips", "topic:testing", "testing"]
// summary: >
//   Measures whether the bright reload strips of ArenaCraft's guns lie on the metal of the model, near and far. Each gun has one set of places for
//   every view: first person, third person, other players' hands and the map (MODELS in guns.js). The middle of the sniper, the assault rifle and the
//   gravity gun is not at z = 0, so their strips are laid around the gun's own middle with around(mid). Until 2027-01-02 they were mirrored at z = 0
//   and the sniper's right one hung beside the gun. Also: test-worn-strips.js, worn-strips.js (gone), glowing strips float, strips stick out,
//   floating strips, gun not symmetric, reload strips first person, reload strips third person, SHOW=1.
// rationale: >
//   In first person mostly the left side and the top of a gun are seen, so nobody saw for long that its right side was wrong.
// applies: >
//   moving a gun's strips, giving a gun a new model, strips that float beside a gun, adding a gun with strips
// seeded_questions:
//   - "Why did the reload strips float off the gun?"
//   - "How do I check that a new gun's strips lie on its metal?"
//   - "arena gun strips places around mid"
// @scry.entry.end
// The bright strips of every gun lie on its metal. They have the same places in first person, in a soldier's hands and on the map.
// Measured against the real models, near and far, in cm as the gun is held. `node test-worn-strips.js`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODELS, lights } from './public/guns.js';

const LOOSE = 0.01, STEP = 0.004; // how far off the metal a slice of a strip may be, in metres; how close together the points measured are, in lengths of the model

// the meshes of a model, as triangles: the near one and, if it has one, the far one
function meshes(m, id) {
  const b = fs.readFileSync(new URL(`.${m.src ?? `/assets/gun-${m.file ?? id}.glb`}`, import.meta.url)), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n));
  const read = (i, size) => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], [bytes, by, of] = { 5126: [4, 'readFloatLE', 1], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 1], 5125: [4, 'readUInt32LE', 1] }[a.componentType], o = 28 + n + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    return Float32Array.from({ length: a.count * size }, (_, k) => b[by](o + Math.floor(k / size) * (v.byteStride ?? size * bytes) + (k % size) * bytes) / (a.normalized ? of : 1));
  };
  return g.meshes[0].primitives.map((p) => { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(read(p.attributes.POSITION, 3), 3)); for (const [k, size] of [['normal', 3], ['uv', 2]]) s.setAttribute(k, new THREE.BufferAttribute(new Float32Array(s.attributes.position.count * size), size)); s.setIndex([...read(p.indices, 1)]); const fitted = m.fit ? m.fit(s) : s; assert(fitted, `${id} cannot be fitted`); return fitted; });
}
// points all over a shape, no further apart than `step`, each with the number of its triangle
function* cover(g, step) {
  const p = g.attributes.position, at = (i) => new THREE.Vector3().fromBufferAttribute(p, g.index ? g.index.getX(i) : i), count = g.index?.count ?? p.count;
  for (let i = 0; i < count; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)], n = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / step) || 1; for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) yield [a.clone().multiplyScalar((n - u - v) / n).addScaledVector(b, u / n).addScaledVector(c, v / n), i / 3]; }
}
const near = (g) => { // how far the nearest point of this metal is, up to three cells of 0.02
  const cells = new Map(), key = (x, y, z) => `${x} ${y} ${z}`, c = (v) => Math.floor(v / 0.02);
  for (const [p] of cover(g, 0.008)) { const k = key(c(p.x), c(p.y), c(p.z)); cells.has(k) ? cells.get(k).push(p) : cells.set(k, [p]); }
  return (q) => { let d = 0.06; for (let r = 0; r <= 3 && d > (r - 1) * 0.02; r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === r) for (const p of cells.get(key(c(q.x) + x, c(q.y) + y, c(q.z) + z)) ?? []) d = Math.min(d, p.distanceTo(q)); return d; };
};
// the shape taken apart into the pieces that hang together: one for each strip
function pieces(g) {
  const s = new THREE.BufferGeometry(); s.setAttribute('position', g.attributes.position); s.setIndex(g.index); const m = mergeVertices(s, 1e-5), up = Array.from({ length: m.attributes.position.count }, (_, i) => i), top = (i) => { while (up[i] !== i) i = up[i]; return i; };
  for (let i = 0; i < m.index.count; i += 3) for (const k of [1, 2]) up[top(m.index.getX(i + k))] = top(m.index.getX(i));
  const out = new Map(); for (const [p, t] of cover(m, STEP)) { const k = top(m.index.getX(t * 3)); out.has(k) ? out.get(k).push(p) : out.set(k, [p]); } return [...out.values()];
}
// how much of a strip hangs in the air, 0 to 1: it is cut into slices along its longest side, and a slice hangs when no point of it is near the metal
function hangs(strip, off, long) {
  const box = new THREE.Box3().setFromPoints(strip), size = box.getSize(new THREE.Vector3()), k = ['x', 'y', 'z'].reduce((a, b) => (size[b] > size[a] ? b : a)), best = Array(12).fill(1);
  for (const p of strip) { const i = Math.min(11, Math.floor((p[k] - box.min[k]) / size[k] * 12)); if (best[i] > LOOSE) best[i] = Math.min(best[i], off(p) * long); }
  const seen = best.filter((d) => d < 1); return { part: seen.filter((d) => d > LOOSE).length / seen.length, far: Math.max(...seen), at: box.getCenter(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3)) };
}

const bad = []; let strips = 0;
for (const [id, m] of Object.entries(MODELS)) {
  if (id === 'cone') continue; // the Range Beam's lights are a cage that stands on its own rings, with a spike in the mouth: test-cone-gun.js
  const all = pieces(lights(id));
  meshes(m, id).forEach((g, far) => { const off = near(g); for (const s of all) { const h = hangs(s, off, m.long); strips++; if (process.env.SHOW) console.log(id, far ? 'far' : 'near', h); if (h.part > 0.2) bad.push(`${id}${far ? ' from afar' : ''}: the strip at ${h.at} hangs in the air for ${Math.round(h.part * 100)}% of it, up to ${(h.far * 100).toFixed(1)} cm off`); } });
}
assert.deepEqual(bad, []); assert(strips > 60, `only ${strips} strips were measured`);

// the meter still runs over the whole gun, from 0 at the back to 1 at the front
for (const id of ['sniper', 'rifle', 'gravity']) {
  const a = [...lights(id).attributes.along.array]; assert.deepEqual([Math.min(...a), Math.max(...a)], [0, 1], id);
}
console.log('worn strips ok');
