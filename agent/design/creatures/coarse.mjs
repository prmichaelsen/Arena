// @scry.entry
// id: code.arena-creature-coarse-model~c532df83
// kind: code
// status: active
// weight: 0.35
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "3d-model", "meshoptimizer"]
// summary: >
//   Makes a creature's model for ArenaCraft from a GLB of named stiff parts: thins it to a near and a far look and writes both into one file whose parts are the joints of
//   a skin. Run: node coarse.mjs <creature_a.glb> <meshoptimizer's meshopt_simplifier.js> <assets/creature-x.glb>. Also: coarse.mjs, decimate, low poly, level of detail,
//   skin, joints, plate of its own, assets/creature-crab-1.glb.
// rationale: >
//   The coded crab has 46,000 triangles, too many for a horde of them.
// applies: >
//   making a creature's model again, bringing in another model with named parts
// seeded_questions:
//   - "How was creature-crab-1.glb made?"
//   - "thin a creature model for ArenaCraft"
// @scry.entry.end
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const [from, lib, to] = process.argv.slice(2), { MeshoptSimplifier: M } = await import(lib); await M.ready;
const LOOKS = { near: { off: 0.025, keep: 0.14 }, far: { off: 0.12, keep: 0.025 } }; // how far a surface may move, in metres of the full-grown crab, and the least share of triangles it is thinned to
const b = fs.readFileSync(from), scene = (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '')).scene;

// the parts, a parent before its children: a node that has a name of its own in the file
const parts = [], own = (o) => o.userData.name && !o.userData.name.endsWith('_mesh');
(function walk(o, up) {
  let i = up;
  if (own(o)) { i = parts.length; parts.push({ name: o.userData.name, up, p: o.position.toArray(), q: o.quaternion.toArray(), s: o.scale.toArray(), meshes: [] }); }
  if (o.isMesh) {
    let to = i; if (parts[i].name === 'head' && o.material.name === 'bone') { to = parts.findIndex((a) => a.name === 'plate'); if (to < 0) { to = parts.length; parts.push({ name: 'plate', up: i, p: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1], meshes: [] }); } } // the plate on its face is a part of its own, as a larva has none yet
    parts[to].meshes.push([o, own(o) ? new THREE.Matrix4() : o.matrix]);
  }
  for (const c of o.children) walk(c, i);
})(scene, -1);

const made = {};
for (const [look, { off, keep }] of Object.entries(LOOKS)) {
  const P = [], N = [], C = [], J = [], I = [];
  parts.forEach((part, at) => {
    for (const [mesh, m] of part.meshes) {
      mesh.updateMatrix(); const g = mesh.geometry, pos = g.attributes.position, col = g.attributes.color, c = mesh.material.color, v = new THREE.Vector3();
      const key = new Map(), xyz = [], cs = [], idx = []; // corners that share a place become one; its shading is worked out anew below
      for (let k = 0; k < g.index.count; k++) {
        const i = g.index.getX(k), p = v.fromBufferAttribute(pos, i).applyMatrix4(m).toArray(), id = p.map((x) => x.toFixed(4)).join(); let j = key.get(id);
        if (j === undefined) { key.set(id, j = xyz.length / 3); xyz.push(...p); cs.push(...[0, 1, 2].map((a) => (col ? col.getComponent(i, a) : 1) * c.toArray()[a])); } idx.push(j);
      }
      const pts = new Float32Array(xyz), least = Math.max(12, Math.round(idx.length * keep / 3) * 3);
      let [out] = M.simplify(new Uint32Array(idx), pts, 3, least, off, ['ErrorAbsolute', 'Prune']);
      if (look === 'far' && out.length > least * 2) [out] = M.simplifySloppy(new Uint32Array(idx), pts, 3, null, least * 2, off * 2, ['ErrorAbsolute']);
      // a corner is shaded smoothly across faces that meet at less than 65 degrees, and has an edge otherwise
      const V3 = (i) => new THREE.Vector3(...xyz.slice(i * 3, i * 3 + 3)), faces = [], at3 = new Map();
      for (let t = 0; t < out.length; t += 3) { const [p, q, r] = [0, 1, 2].map((k) => V3(out[t + k])), n = q.sub(p).cross(r.sub(p)); if (n.length() < 1e-9) continue; const f = { n, u: n.clone().normalize(), c: [...out.slice(t, t + 3)] }; faces.push(f); for (const i of f.c) (at3.get(i) ?? at3.set(i, []).get(i)).push(f); }
      const again = new Map();
      for (const f of faces) for (const i of f.c) {
        const n = new THREE.Vector3(); for (const o of at3.get(i)) if (o.u.dot(f.u) > Math.cos(65 * Math.PI / 180)) n.add(o.n); n.normalize();
        const id = `${i},${n.toArray().map((x) => x.toFixed(2))}`; let j = again.get(id);
        if (j === undefined) { again.set(id, j = P.length / 3); P.push(...xyz.slice(i * 3, i * 3 + 3)); N.push(...n.toArray()); C.push(...cs.slice(i * 3, i * 3 + 3)); J.push(at); } I.push(j);
      }
    }
  });
  made[look] = { P, N, C, J, I }; console.log(look, I.length / 3, 'triangles', P.length / 3, 'points');
}

// A plain glTF file: the parts are the bones of a skin, and every point hangs on one of them, in that bone's own axes
const views = [], accessors = [], chunks = []; let size = 0;
function put(data, type, componentType, normalized, target, count, extra = {}) {
  const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = Buffer.alloc((4 - buf.length % 4) % 4); views.push({ buffer: 0, byteOffset: size, byteLength: buf.length, ...(target ? { target } : {}) });
  if (extra.stride) { views.at(-1).byteStride = extra.stride; delete extra.stride; } chunks.push(buf, pad); size += buf.length + pad.length;
  accessors.push({ bufferView: views.length - 1, componentType, count, type, ...(normalized ? { normalized } : {}), ...extra }); return accessors.length - 1;
}
const r4 = (a) => a.map((x) => Math.round(x * 1e5) / 1e5), nodes = parts.map((p, i) => { const children = parts.flatMap((c, j) => (c.up === i ? [j] : [])); return { name: p.name, translation: r4(p.p), rotation: r4(p.q), ...(p.s.some((x) => Math.abs(x - 1) > 1e-4) ? { scale: r4(p.s) } : {}), ...(children.length ? { children } : {}) }; });
const meshes = Object.entries(made).map(([name, { P, N, C, J, I }]) => {
  const n = P.length / 3, lo = [0, 1, 2].map((a) => Math.min(...P.filter((_, i) => i % 3 === a))), hi = [0, 1, 2].map((a) => Math.max(...P.filter((_, i) => i % 3 === a)));
  const N4 = new Int8Array(n * 4), C4 = new Uint8Array(n * 4).fill(255), J4 = new Uint8Array(n * 4), W4 = new Uint8Array(n * 4);
  const shade = (x) => Math.round(255 * Math.min(1, Math.max(0, x)) ** 0.5); // the square root, as 8 bits are too few for its dark shades; the page squares it again
  for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { N4[i * 4 + a] = Math.round(N[i * 3 + a] * 127); C4[i * 4 + a] = shade(C[i * 3 + a]); } J4[i * 4] = J[i]; W4[i * 4] = 255; }
  return { name, primitives: [{ material: 0, indices: put(new Uint16Array(I), 'SCALAR', 5123, false, 34963, I.length), attributes: {
    POSITION: put(new Float32Array(P), 'VEC3', 5126, false, 34962, n, { min: lo, max: hi }), NORMAL: put(N4, 'VEC3', 5120, true, 34962, n, { stride: 4 }), COLOR_0: put(C4, 'VEC4', 5121, true, 34962, n), JOINTS_0: put(J4, 'VEC4', 5121, false, 34962, n), WEIGHTS_0: put(W4, 'VEC4', 5121, true, 34962, n) } }] };
});
const roots = parts.flatMap((p, i) => (p.up < 0 ? [i] : [])), skins = [{ joints: parts.map((_, i) => i) }]; meshes.forEach((m, i) => { nodes.push({ name: m.name, mesh: i, skin: 0 }); roots.push(nodes.length - 1); });
const json = { asset: { version: '2.0', generator: 'coarse.mjs' }, scene: 0, scenes: [{ nodes: roots }], nodes, skins, meshes, materials: [{ name: 'shell', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.5 } }], accessors, bufferViews: views, buffers: [{ byteLength: size }] };
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]); const bin = Buffer.concat(chunks), head = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + bin.length, 8); h1.writeUInt32LE(text.length, 0); h1.write('JSON', 4); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4);
fs.writeFileSync(to, Buffer.concat([head, h1, text, h2, bin])); console.log(parts.length, 'parts', fs.statSync(to).size, 'bytes');
