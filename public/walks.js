// @scry.entry
// id: code.arena-tree-walks-look~81c87cbd
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:walkways", "walkways", "topic:rendering", "rendering"]
// summary: >
//   How ArenaCraft's wooden walkways between trees look: the great trees, planks, thin rails, struts, the shelf fungi that throw people up, and
//   the glowing mushrooms at the foot of a way up. Also says where the forest's leaves may not hang, so that people on a walkway and on
//   the ground can see each other. Also: walkLook, leafless, plank, bracket fungus, rail bar, tree crown, tree-walks.js.
// applies: >
//   changing how a tree walkway or a shelf fungus looks, leaves hiding a walkway, adding walkways to another level
// seeded_questions:
//   - "How are Mirewood's walkways drawn?"
//   - "Why are there no leaves beside a tree walkway?"
//   - "walks.js walkLook leafless"
// @scry.entry.end
// The look of what tree-walks.js builds. What is solid is in the level's boxes; the leaves, struts and mushrooms here are only for show.
// Like the forest's plants, pieces of one kind are one draw for each square of the map, and squares lost in the fog are skipped. The squares are larger than the forest's: there are few pieces, and a phone minds the number of draws more.
import * as THREE from 'three';
import * as A from './forest-art.js';

const TILE = 66, CORAL = 0xff6f91;
const planks = () => A.picture('planks', 128, 256, (g, w, h) => { // the grain runs up the picture
  g.fillStyle = 'hsl(30,24%,52%)'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) { g.strokeStyle = `hsla(${A.some(20, 36)},${A.some(16, 34)}%,${A.some(22, 70)}%,0.35)`; g.lineWidth = A.some(0.6, 2.4); const x = A.rnd() * w, k = A.some(-5, 5); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + k, h * 0.3, x - k, h * 0.7, x, h); g.stroke(); }
  for (let i = 0; i < 5; i++) { const x = A.rnd() * w, y = A.rnd() * h; for (let r = 9; r > 1; r -= 2) { g.strokeStyle = 'hsla(22,34%,20%,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * 0.6, r, 0, 0, 7); g.stroke(); } }
});
// a shelf fungus: a round cap with a pale rim and a glow underneath, one unit across from its middle, its top at 0
const cap = () => {
  const rows = [[0, -0.44], [0.55, -0.36], [0.9, -0.24], [1, -0.13], [0.96, -0.05], [0.8, 0], [0.45, 0.02], [0, 0.02]], tint = [[0.25, 0.04, 0.08], [0.5, 0.1, 0.15], [0.7, 0.18, 0.22], [0.72, 0.42, 0.34], [0.62, 0.36, 0.28], [0.5, 0.14, 0.14], [0.42, 0.08, 0.1], [0.3, 0.05, 0.07]];
  const geo = new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), 28), p = geo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const k = i % rows.length, a = Math.floor(i / rows.length) / 28 * Math.PI * 2, q = 1 + 0.04 * Math.sin(a * 5) + 0.02 * Math.sin(a * 11); p.setXYZ(i, p.getX(i) * q, p.getY(i), p.getZ(i) * q); col.push(...tint[k]); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
};

// Where leaves may not hang: (x, y, z, wide) says whether something `wide` metres across would hide a walkway, a platform or a throw. Treetops
// (`crown`) stay away from the whole strip, whatever their height, so that there is a clear view between it and the ground.
export function leafless(walks, pads) {
  if (!walks) return () => false;
  const spots = []; // along every throw
  for (const p of pads) if (p.shelf) for (let t = 0; t < 2.2; t += 0.15) { const y = p.p[1] + p.v[1] * t - 8 * t * t; if (t > 1 && y < p.p[1] + 4) break; spots.push([p.p[0] + p.v[0] * t, y, p.p[2] + p.v[2] * t]); }
  return (x, y, z, wide, crown) => {
    const m = crown ? 4 + wide * 0.5 : 0.8 + wide * 0.5;
    return walks.floors.some((f) => x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m && (crown || (y > f.y - 1.2 - m && y < f.y + 2.4 + m))) || spots.some(([a, b, c]) => Math.hypot(x - a, z - c) < m + 0.5 && (crown || Math.abs(y - b - 1) < m + 1.5));
  };
}

export function walkLook(S, world) {
  const w = S.walks; if (!w) return null;
  A.dice(907); const { rnd, some } = A, kinds = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), R = new THREE.Euler();
  const kind = (name, geo, mat, high = false) => kinds.set(name, { geo, mat, high, tiles: new Map() });
  const put = (name, at, turn, size, tint = 0xffffff) => { const k = kinds.get(name), key = `${Math.floor(at[0] / TILE)} ${Math.floor(at[2] / TILE)}`; if (!k.tiles.has(key)) k.tiles.set(key, []); k.tiles.get(key).push([M.compose(P.set(...at), Q.setFromEuler(R.set(...turn, 'YXZ')), Z.set(...size)).toArray(), tint]); };
  const beam = (a, b, thick, tint) => { const d = b.map((v, i) => v - a[i]), flat = Math.hypot(d[0], d[2]); put('beam', a.map((v, i) => (v + b[i]) / 2), [Math.atan2(flat, d[1]), Math.atan2(d[0], d[2]), 0], [thick, Math.hypot(flat, d[1]), thick], tint); }; // from a to b
  const tone = (h, s, l) => new THREE.Color().setHSL(h, s, l).getHex(), old = () => tone(some(0.07, 0.11), some(0.12, 0.3), some(0.42, 0.68)), foliage = () => tone(some(0.2, 0.32), 0.32, some(0.4, 0.7));
  const wood = new THREE.MeshLambertMaterial({ map: planks() }), bark = new THREE.MeshLambertMaterial({ map: A.bark(), vertexColors: true }), leaves = (map) => new THREE.MeshLambertMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true }), leafy = leaves(A.leaves());
  kind('beam', new THREE.BoxGeometry(1, 1, 1), wood); kind('trunk', A.trunk(false), bark); kind('bough', A.branch(), bark); kind('crown', A.spray(), leafy, true); kind('spray', A.spray(), leafy); kind('vine', A.curtain(), leaves(A.vine()));
  const bright = new THREE.MeshBasicMaterial({ vertexColors: true }); kind('cap', cap(), bright); kind('stem', A.shape(new THREE.CylinderGeometry(0.8, 1, 1, 16, 4, true).translate(0, 0.5, 0), ([x, y, z]) => { const q = 1 - 0.22 * Math.sin(y * Math.PI) + 0.05 * Math.sin(Math.atan2(z, x) * 6); return [x * q, y, z * q]; }, ([, y]) => [0.5 + 0.4 * y, 0.36 + 0.26 * y, 0.3 + 0.24 * y]), new THREE.MeshLambertMaterial({ map: A.bark(), vertexColors: true })); kind('shroom', A.shroom(), bright);

  for (const [x, z, r, g, tall] of w.trees) {
    put('trunk', [x, g, z], [0, rnd() * 6.3, 0], [r * 1.12, tall, r * 1.12], tone(some(0.06, 0.1), 0.18, some(0.6, 0.78)));
    const tops = w.floors.filter((f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1).map((f) => f.y), top = Math.max(g + 7, ...tops), roof = Math.max(top + 5.5, g + tall - 5); // no bough or leaf lower than that over a platform
    for (let i = 0; i < 3; i++) { const a = rnd() * 6.3, y = g + some(1.5, 5); put('vine', [x + Math.sin(a) * r * 1.14, y, z + Math.cos(a) * r * 1.14], [0, a, 0], [r * some(0.8, 1.4), Math.min(y - g, some(1.5, 4)), 1], foliage()); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + some(0, 0.5), up = some(0.15, 0.5), long = some(2.4, 4.4), y = roof - some(0, 1.6); put('bough', [x, y, z], [0, a, up], [long, 0.26, 0.26]); put('crown', [x + Math.cos(a) * long * 0.9, y + Math.sin(up) * long + 0.3, z - Math.sin(a) * long * 0.9], [some(-0.2, 0.2), rnd() * 6, 0], [some(4.5, 7), 2.2, some(4.5, 7)], foliage()); }
    for (const y of tops) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) beam([x + i * 0.75, y - 2.9, z + j * 0.75], [x + i * 2.9, y - 0.3, z + j * 2.9], 0.2, old()); // struts
  }
  // the forest's own trees beside a walkway: leaves over those that end above it, as its treetops are kept away from the walkway, and a few on those that end below
  const open = leafless(w, S.pads);
  for (const [x, z, , g, tall, dead] of S.wood?.trees ?? []) { const top = g + tall; if (dead || !open(x, top, z, 6, true) && top < 22) continue;
    if (w.floors.some((f) => top < f.y && top > f.y - 2.5)) put('spray', [x, top - 0.4, z], [0, rnd() * 6, 0], [2.4, 1, 2.4], foliage());
    else for (let i = 0; i < 2; i++) put('crown', [x + some(-1.2, 1.2), top + some(0, 0.9), z + some(-1.2, 1.2)], [some(-0.2, 0.2), rnd() * 6, 0], [some(4, 6.5), 2, some(4, 6.5)], foliage());
  }
  for (const f of w.floors) { // planks across, on two long beams
    const east = f.along === 0, [a0, a1, b0, b1] = east ? [f.x0, f.x1, f.z0, f.z1] : [f.z0, f.z1, f.x0, f.x1], at = (a, y, b) => (east ? [a, y, b] : [b, y, a]), n = Math.round((a1 - a0) / 0.46), each = (a1 - a0) / n;
    for (let i = 0; i < n; i++) put('beam', at(a0 + each * (i + 0.5), f.y - 0.055 - some(0, 0.02), (b0 + b1) / 2 + some(-0.06, 0.06)), [Math.PI / 2, east ? some(-0.012, 0.012) : Math.PI / 2 + some(-0.012, 0.012), 0], [each * some(0.88, 0.95), b1 - b0 + some(-0.1, 0.12), 0.1], old());
    for (const b of [b0 + 0.35, b1 - 0.35]) beam(at(a0, f.y - 0.26, b), at(a1, f.y - 0.26, b), 0.26, tone(0.08, 0.2, 0.36));
  }
  for (const [x0, y, z0, x1, , z1, n] of w.rails) { // a bar on thin posts
    const bar = 0.07, high = 0.75; beam([x0, y + high - bar / 2, z0], [x1, y + high - bar / 2, z1], bar, tone(0.1, 0.24, 0.66));
    for (let i = 0; i <= n; i++) { const k = (0.05 + (Math.hypot(x1 - x0, z1 - z0) - 0.1) * i / n) / Math.hypot(x1 - x0, z1 - z0), p = [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k]; beam([p[0], y - 0.3, p[1]], [p[0], y + high - bar, p[1]], 0.075, old()); }
  }
  for (const [x, y, z, dx, dz, stem] of w.shelves) { // the cap, half sunk in the bark, and small ones round the trunk under it
    put('cap', [x - dx * 0.25, y, z - dz * 0.25], [0, rnd() * 6, 0], [1.62, 1.15, 1.62]);
    const [tx, tz, r, g, tall] = w.trees.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)), facing = Math.atan2(dx, dz);
    for (let i = 0; i < 5; i++) { const t = facing + some(-0.8, 0.8), h = y - some(0.8, 1.9), k = some(0.4, 0.6), out = r * 1.12 * (1 - 0.38 * (h - g) / tall) * 0.9; put('cap', [tx + Math.sin(t) * out, h, tz + Math.cos(t) * out], [0, rnd() * 6, 0], [k, k * 0.8, k]); }
    if (stem) { const foot = S.ground ? S.ground.height(x, z) - 0.6 : 0; put('stem', [x - dx * 0.1, foot, z - dz * 0.1], [0, rnd() * 6, 0], [1.15, y - 0.3 - foot, 1.15]); }
    if (stem) for (let i = 0; i < 9; i++) { const s = (i % 2 ? 1 : -1) * some(1.7, 2.8), out = some(0.2, 5.5), u = x + dx * out + dz * s, v = z + dz * out + dx * s, k = some(0.25, 0.55); put('shroom', [u, (S.ground ? S.ground.height(u, v) : 0) - 0.03, v], [0, rnd() * 6, 0], [k, k * 1.2, k], CORAL); } // two rows of lights to run up between
  }
  const meshes = [], c = new THREE.Color();
  for (const k of kinds.values()) for (const list of k.tiles.values()) {
    const m = new THREE.InstancedMesh(k.geo, k.mat, list.length); list.forEach(([mat, tint], i) => { m.instanceMatrix.array.set(mat, i * 16); m.setColorAt(i, c.set(tint)); });
    m.computeBoundingSphere(); m.userData.high = k.high; world.add(m); meshes.push(m);
  }
  return { update(camera, sight) { for (const m of meshes) { const b = m.boundingSphere; m.visible = sight === Infinity ? !(m.userData.high && S.murk) : camera.position.distanceTo(b.center) < b.radius + sight; } } };
}
