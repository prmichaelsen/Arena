// @scry.entry
// id: code.arena-test-treetops~13c87b63
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:treetops", "treetops", "topic:canopy", "canopy", "topic:testing", "testing"]
// summary: >
//   Test that every tree ArenaCraft draws on Mirewood, and at the Sandbox's walkway, has leaves over the end of its trunk, and that no leaves hang where
//   people stand on a walkway. `node test-treetops.js list` counts the trees without, by where they stand. Draws the level in Node, without a browser.
//   Also: bare trunk, top canopy, count trees, THREE in Node, stub canvas, raycast leaves.
// applies: >
//   changing Mirewood's trees, treetops or walkways, counting what a level draws without a browser
// seeded_questions:
//   - "How do I count the trees on Mirewood without a canopy?"
//   - "draw an ArenaCraft level in Node without a browser"
// @scry.entry.end
// Every tree drawn on Mirewood, and on the Sandbox's walkway, has leaves on top of its trunk. Draws the level in Node, without a browser, and looks down on each trunk and across at it.
// `node test-treetops.js list` prints the bare ones and stops there.
import assert from 'node:assert/strict';
import * as THREE from 'three';
const brush = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => brush }) };
const S = await import('./public/shared.js'), { default: level } = await import('./level.js'), { grow } = await import('./public/forest.js'), { walkLook, leafless } = await import('./public/walks.js');
S.checkLevel(level);

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(), LEAF = 0.4; // the picture of a bunch of leaves is this far from its middle full of them, of a card one unit wide
function trees(id) { // what the browser draws
  const l = S.allLevels(level).find((x) => x.id === id); S.setLevel(l);
  const world = new THREE.Group(); if (S.wood) grow(S, S.wood, world, { value: 0 }); walkLook(S, world); world.updateMatrixWorld(true);
  const all = world.children.filter((m) => m.isInstancedMesh), leaves = [], out = [];
  const each = (m, f) => { for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); M.decompose(P, Q, Z); f(P.clone(), Z.clone(), M.clone()); } };
  for (const m of all.filter((x) => ['crown', 'spray'].includes(x.name))) { const p = m.geometry.attributes.position, uv = m.geometry.attributes.uv, at = m.geometry.index.array; each(m, (c, z, mat) => { // its cards, as triangles
    const tris = []; for (let i = 0; i < at.length; i += 3) tris.push([0, 1, 2].map((k) => ({ p: new THREE.Vector3().fromBufferAttribute(p, at[i + k]).applyMatrix4(mat), uv: new THREE.Vector2().fromBufferAttribute(uv, at[i + k]) }))); leaves.push({ c, wide: Math.max(z.x, z.z), tris }); }); }
  const a = new THREE.Vector3(), hit = new THREE.Vector3(), ray = new THREE.Ray(), down = new THREE.Vector3(0, -1, 0);
  const over = (x, z, low, high, near) => near.some((b) => b.tris.some((t) => { ray.set(a.set(x, high, z), down); if (!ray.intersectTriangle(t[0].p, t[1].p, t[2].p, false, hit) || hit.y < low) return false; const q = THREE.Triangle.getInterpolation(hit, t[0].p, t[1].p, t[2].p, t[0].uv, t[1].uv, t[2].uv, new THREE.Vector2()); return Math.hypot(q.x - 0.5, q.y - 0.5) < LEAF; }));
  for (const m of all.filter((x) => ['trunk', 'dead'].includes(x.name))) each(m, (p, z) => {
    const dead = m.name === 'dead', top = p.y + z.y, r = z.x * (dead ? 0.25 : 0.62), near = leaves.filter((b) => Math.hypot(b.c.x - p.x, b.c.z - p.z) < b.wide), ring = (w, low, high) => Array.from({ length: 12 }, (_, i) => over(p.x + Math.sin(i * 0.5236) * w, p.z + Math.cos(i * 0.5236) * w, top + low, top + high, near)).filter(Boolean).length;
    out.push({ x: p.x, z: p.z, r, top, g: p.y, dead, lid: over(p.x, p.z, top - 0.15, top + 3, near) && ring(r, -0.15, 3) >= 11, brim: ring(r + 0.6, -1.6, 3), near });
  });
  return { l, out, leaves, all };
}
const has = (t) => t.lid && t.brim >= 9; // over the whole end of the trunk, and out past it on nearly every side

const { l, out, leaves, all } = trees('mirewood'), E = S.wood.edge, open = leafless(l.walks, l.pads);
const sort = (t) => (l.walks.trees.some(([x, z]) => Math.hypot(t.x - x, t.z - z) < 0.01) ? 'holds a walkway or a platform' : t.dead ? 'dead trunk in a bog' : Math.max(Math.abs(t.x), Math.abs(t.z)) > E ? 'behind the edge' : l.walks.floors.some((f) => t.top < f.y && t.top > f.y - 2.5 && t.x > f.x0 - 3 && t.x < f.x1 + 3 && t.z > f.z0 - 3 && t.z < f.z1 + 3) ? 'ends under a walkway' : open(t.x, t.top, t.z, 6, true) ? 'beside a walkway' : 'elsewhere in the forest');
const kinds = {}; for (const t of out) { const k = kinds[sort(t)] ??= { trees: 0, bare: 0, sticks: [] }; k.trees++; if (!has(t)) { k.bare++; const best = t.near.filter((b) => Math.hypot(b.c.x - t.x, b.c.z - t.z) < b.wide * LEAF + t.r); k.sticks.push(best.length ? t.top - Math.max(...best.map((b) => b.c.y)) : 99); } }
if (process.argv[2] === 'list') { for (const [k, v] of Object.entries(kinds)) { const s = v.sticks.filter((x) => x < 99).sort((a, b) => a - b); console.log(`${k}: ${v.trees} trees, ${v.bare} bare; ${v.sticks.length - s.length} of them with no leaves over or round the trunk, the others stand out by ${s.length ? `${s[0].toFixed(1)} to ${s.at(-1).toFixed(1)}, middle ${s[s.length >> 1].toFixed(1)}` : '-'} m`); } const box = trees('sandbox').out; console.log(`Sandbox: ${box.length} trees, ${box.filter((t) => !has(t)).length} bare`); console.log('draws', all.length, 'bunches', leaves.length); process.exit(); }

for (const id of ['mirewood', 'sandbox']) {
  const d = id === 'mirewood' ? { l, out, leaves } : trees(id), bare = d.out.filter((t) => !has(t));
  assert(d.out.length >= d.l.walks.trees.length + (d.l.wood?.trees.length ?? 0), 'a tree is not drawn');
  console.log(`${d.l.name}: ${d.out.length} trees, ${d.out.filter((t) => t.dead).length} of them dead, ${bare.length} without leaves on top`);
  assert.deepEqual(bare.map((t) => [t.x, t.top, t.z].map((v) => v.toFixed(1)).join(', ')), [], 'trees without leaves on top');
  // no leaf where somebody stands on a walkway or a platform, or comes up through its planks
  const inside = d.leaves.flatMap((b) => b.tris.flatMap(([a, e, c]) => { const got = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const q = a.uv.clone().multiplyScalar(i / 6).addScaledVector(e.uv, j / 6).addScaledVector(c.uv, (6 - i - j) / 6); if (Math.hypot(q.x - 0.5, q.y - 0.5) > 0.46) continue; const p = a.p.clone().multiplyScalar(i / 6).addScaledVector(e.p, j / 6).addScaledVector(c.p, (6 - i - j) / 6); if (d.l.walks.floors.some((f) => p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1 && p.y > f.y - 0.1 && p.y < f.y + 2.6)) got.push([p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', ')); } return got; }));
  assert.deepEqual(inside, [], 'leaves in the way on a walkway');
}
console.log('treetops ok');
