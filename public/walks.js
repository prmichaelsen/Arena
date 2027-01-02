// @scry.entry
// id: code.arena-tree-walks-look~81c87cbd
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:walkways", "walkways", "topic:rendering", "rendering"]
// summary: >
//   How ArenaCraft's wooden walkways between trees look: the great trees, planks, struts, the shelf fungi that throw people up, and
//   the glowing mushrooms at the foot of a way up. Where the great trees have their leaves, and where no leaves may hang, is in forest-plan.js.
//   Also: walkLook, leafless, plank, bracket fungus, floor lips, hexagon platforms (hex-look.js), tree crown, tree-walks.js.
// applies: >
//   changing how a tree walkway or a shelf fungus looks, adding walkways to another level
// seeded_questions:
//   - "How are Mirewood's walkways drawn?"
//   - "walks.js walkLook leafless"
// @scry.entry.end
// The look of what tree-walks.js builds. What is solid is in the level's boxes; the leaves, struts and mushrooms here are only for show.
// Like the forest's plants, pieces of one kind are one draw for each square of the map, and squares lost in the fog are skipped. The squares are larger than the forest's: there are few pieces, and a phone minds the number of draws more.
import * as THREE from 'three';
import * as A from './forest-art.js';
import { greatTops, greatTrees } from './forest-plan.js';
export { leafless } from './forest-plan.js';
import { CORNER } from './hex-deck.js';
import { hexDeck, lipBoards } from './hex-look.js';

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

export function walkLook(S, world) {
  const w = S.walks; if (!w) return null;
  const { rnd, some } = A, kinds = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), R = new THREE.Euler();
  const kind = (name, geo, mat, high = false) => kinds.set(name, { geo, mat, high, tiles: new Map() });
  const put = (name, at, turn, size, tint = 0xffffff) => { const k = kinds.get(name), key = `${Math.floor(at[0] / TILE)} ${Math.floor(at[2] / TILE)}`; if (!k.tiles.has(key)) k.tiles.set(key, []); k.tiles.get(key).push([M.compose(P.set(...at), Q.setFromEuler(R.set(...turn, 'YXZ')), Z.set(...size)).toArray(), tint]); };
  const beam = (a, b, thick, tint) => { const d = b.map((v, i) => v - a[i]), flat = Math.hypot(d[0], d[2]); put('beam', a.map((v, i) => (v + b[i]) / 2), [Math.atan2(flat, d[1]), Math.atan2(d[0], d[2]), 0], [thick, Math.hypot(flat, d[1]), thick], tint); }; // from a to b
  const tone = (h, s, l) => new THREE.Color().setHSL(h, s, l).getHex(), old = () => tone(some(0.07, 0.11), some(0.12, 0.3), some(0.42, 0.68)), foliage = () => tone(some(0.2, 0.32), 0.32, some(0.4, 0.7));
  const wood = new THREE.MeshLambertMaterial({ map: planks() }), bark = new THREE.MeshLambertMaterial({ map: A.bark(), vertexColors: true }), leaves = (map) => Object.assign(new THREE.MeshLambertMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true }), { onBeforeCompile: A.bothSides }), leafy = leaves(A.leaves());
  kind('beam', new THREE.BoxGeometry(1, 1, 1), wood); kind('trunk', A.trunk(false), bark); kind('bough', A.branch(), bark); kind('crown', A.spray(), leafy, true); kind('vine', A.curtain(), leaves(A.vine()));
  const bright = new THREE.MeshBasicMaterial({ vertexColors: true }); kind('cap', cap(), bright); kind('stem', A.shape(new THREE.CylinderGeometry(0.8, 1, 1, 16, 4, true).translate(0, 0.5, 0), ([x, y, z]) => { const q = 1 - 0.22 * Math.sin(y * Math.PI) + 0.05 * Math.sin(Math.atan2(z, x) * 6); return [x * q, y, z * q]; }, ([, y]) => [0.5 + 0.4 * y, 0.36 + 0.26 * y, 0.3 + 0.24 * y]), new THREE.MeshLambertMaterial({ map: A.bark(), vertexColors: true })); kind('shroom', A.shroom(), bright);

  greatTrees(w, put, tone, beam); // trunks, boughs, leaves and struts
  kind('deck', hexDeck(old, some), new THREE.MeshLambertMaterial({ map: wood.map, vertexColors: true }));
  const laid = [];
  for (const f of w.floors) { // a platform; or planks across, on two long beams, whose ends go in under the platforms
    if (f.hex) { const low = laid.filter((o) => Math.abs(o.y - f.y) < 0.05 && Math.hypot(o.hex.x - f.hex.x, o.hex.z - f.hex.z) < 2 * CORNER).map((o) => o.up); let up = 0; while (low.includes(up)) up++; laid.push({ ...f, up }); // where two overlap at a corner one lies over the other
      put('deck', [f.hex.x, f.y + up * 0.016, f.hex.z], [0, f.hex.turn * Math.PI / 2 + Math.floor(rnd() * 6) * Math.PI / 3, 0], [1, 1, 1]); continue; }
    const east = f.along === 0, [a0, a1, b0, b1] = east ? [f.x0, f.x1, f.z0, f.z1] : [f.z0, f.z1, f.x0, f.x1], at = (a, y, b) => (east ? [a, y, b] : [b, y, a]), n = Math.round((a1 - a0) / 0.46), each = (a1 - a0) / n;
    for (let i = 0; i < n; i++) { // a plank that would end level with the outside of the lip over it goes on a little further, as two faces in one plane flicker
      const y = f.y - 0.055 - some(0, 0.02), mid = (b0 + b1) / 2 + some(-0.06, 0.06), turn = [Math.PI / 2, east ? some(-0.012, 0.012) : Math.PI / 2 + some(-0.012, 0.012), 0], wide = each * some(0.88, 0.95), half = (b1 - b0 + some(-0.1, 0.12)) / 2, past = (v) => (Math.abs(v) < 0.018 ? 0.024 : v);
      const lo = b0 - past(b0 - mid + half), hi = b1 + past(mid + half - b1); put('beam', at(a0 + each * (i + 0.5), y, (lo + hi) / 2), turn, [wide, hi - lo, 0.1], old());
    }
    for (const b of [b0 + 0.35, b1 - 0.35]) beam(at(a0, f.y - 0.26, b), at(a1, f.y - 0.26, b), 0.26, tone(0.08, 0.2, 0.36));
  }
  lipBoards(S.lips, some, (at, turn, size) => put('beam', at, turn, size, tone(0.1, 0.24, some(0.58, 0.68))));
  for (const [x, y, z, dx, dz, stem] of w.shelves) { // the cap, half sunk in the bark, and small ones round the trunk under it
    put('cap', [x - dx * 0.25, y, z - dz * 0.25], [0, rnd() * 6, 0], [2.05, 1.25, 2.05]);
    const [tx, tz, r, g, tall] = w.trees.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)), facing = Math.atan2(dx, dz);
    for (let i = 0; i < 5; i++) { const t = facing + some(-0.8, 0.8), h = y - some(0.8, 1.9), k = some(0.4, 0.6), out = r * 1.12 * (1 - 0.38 * (h - g) / tall) * 0.9; put('cap', [tx + Math.sin(t) * out, h, tz + Math.cos(t) * out], [0, rnd() * 6, 0], [k, k * 0.8, k]); }
    if (stem) { const foot = S.ground ? S.ground.height(x, z) - 0.6 : 0; put('stem', [x - dx * 0.1, foot, z - dz * 0.1], [0, rnd() * 6, 0], [1.5, y - 0.3 - foot, 1.5]); }
    if (stem) for (let i = 0; i < 9; i++) { const s = (i % 2 ? 1 : -1) * some(1.7, 2.8), out = some(0.2, 5.5), u = x + dx * out + dz * s, v = z + dz * out + dx * s, k = some(0.25, 0.55); put('shroom', [u, (S.ground ? S.ground.height(u, v) : 0) - 0.03, v], [0, rnd() * 6, 0], [k, k * 1.2, k], CORAL); } // two rows of lights to run up between
  }
  greatTops(w, put, tone); // and the leaves on top of each
  const meshes = [], c = new THREE.Color();
  for (const [name, k] of kinds) for (const list of k.tiles.values()) {
    const m = new THREE.InstancedMesh(k.geo, k.mat, list.length); list.forEach(([mat, tint], i) => { m.instanceMatrix.array.set(mat, i * 16); m.setColorAt(i, c.set(tint)); });
    m.computeBoundingSphere(); m.name = name; m.userData.high = k.high; world.add(m); meshes.push(m);
  }
  return { update(camera, sight) { for (const m of meshes) { const b = m.boundingSphere; m.visible = sight === Infinity ? !(m.userData.high && S.murk) : camera.position.distanceTo(b.center) < b.radius + sight; } } };
}
