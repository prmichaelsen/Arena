// @scry.entry
// id: code.arena-contact-shade~615405e1
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:graphics", "graphics", "topic:ambient-occlusion", "ambient-occlusion"]
// summary: >
//   Draws the soft dark rim on a floor round whatever stands on it in an ArenaCraft level, worked out once from the level's boxes and drawn in one go. Also: ambient
//   occlusion, AO, contact shadow, rims, Shade round things, baked, decal, octagon, vantage part names.
// rationale: >
//   Ambient occlusion worked out for every frame costs too much on a phone; the level stands still, so once is enough.
// applies: >
//   changing the shade where walls meet floors, adding a level whose floors look bare, finding a dark patch on a floor
// seeded_questions:
//   - "How does ArenaCraft do ambient occlusion?"
//   - "Why is there a dark rim round a crate?"
//   - "arena contact shadow baked"
// depends_on: ["design.arena-render-techniques~fcae8086"]
// @scry.entry.end
// The shade on a floor round whatever stands on it: a soft dark rim, worked out once from the level's boxes and drawn as one piece.
// It lies on floors only, never on people, so nobody is hidden by it.
import * as THREE from 'three';

const REACH = 1.1, DARK = 0.62, UP = 0.012; // metres from the wall until it is gone, how dark it is at the wall, metres above the floor

// Cuts a convex shape of [x, z, dark] to the part inside the floor's edges.
function cut(shape, x0, z0, x1, z1) {
  for (const [a, at, way] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
    const out = [];
    shape.forEach((p, i) => {
      const q = shape[(i + 1) % shape.length], d = (p[a] - at) * way, e = (q[a] - at) * way;
      if (d >= 0) out.push(p);
      if (d * e < 0) { const k = d / (d - e); out.push(p.map((v, j) => v + (q[j] - v) * k)); }
    });
    shape = out; if (shape.length < 3) return [];
  }
  return shape;
}

// The corners of all rims, three to a triangle, as [x, y, z, dark].
export function rims(boxes) {
  const out = [], plain = boxes.filter((b) => (b.part ? b.part === 'piece' || b.part === 'cover' : !b.bare && !b.rock)); // `part`: the level drawn by swoop.js
  const floors = boxes.filter((b) => (b.part ? ['floor', 'court', 'deck'].includes(b.part) : !b.bare && !b.rock) && Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]) >= 2), size = 12, squares = new Map(), at = (x, z) => `${x} ${z}`;
  for (const f of floors) for (let x = Math.floor(f.min[0] / size); x <= Math.floor(f.max[0] / size); x++) for (let z = Math.floor(f.min[2] / size); z <= Math.floor(f.max[2] / size); z++) { const k = at(x, z); if (!squares.has(k)) squares.set(k, []); squares.get(k).push(f); }
  for (const b of plain) {
    const [x0, , z0] = b.min, [x1, , z1] = b.max, near = new Set();
    for (let x = Math.floor((x0 - REACH) / size); x <= Math.floor((x1 + REACH) / size); x++) for (let z = Math.floor((z0 - REACH) / size); z <= Math.floor((z1 + REACH) / size); z++) for (const f of squares.get(at(x, z)) ?? []) near.add(f);
    for (const f of near) {
      const y = f.max[1], tall = b.max[1] - y;
      if (f === b || tall < 0.45 || b.min[1] > y + 0.05 || x0 - REACH > f.max[0] || x1 + REACH < f.min[0] || z0 - REACH > f.max[2] || z1 + REACH < f.min[2]) continue;
      const thin = Math.min(x1 - x0, z1 - z0), c0 = b.max[1] - b.min[1] > 1.5 * Math.max(x1 - x0, z1 - z0) ? thin * 0.22 : Math.min(0.4, thin * 0.2); // its corners are cut off (shapes.js)
      const ring = (o, k) => { const [a, e, n, s] = [x0 - o, x1 + o, z0 - o, z1 + o], c = c0 + o * 0.586; return [[a + c, s, k], [e - c, s, k], [e, s - c, k], [e, n + c, k], [e - c, n, k], [a + c, n, k], [a, n + c, k], [a, s - c, k]]; };
      const r = REACH * Math.min(1, 0.4 + tall * 0.4), rings = [ring(-0.05, DARK), ring(r * 0.35, DARK * 0.42), ring(r, 0)]; // two bands, since the light comes back in a curve
      for (let i = 1; i < 3; i++) for (let j = 0; j < 8; j++) { // anticlockwise seen from above
        const k = (j + 1) % 8, s = cut([rings[i - 1][j], rings[i][j], rings[i][k], rings[i - 1][k]], f.min[0] + 0.14, f.min[2] + 0.14, f.max[0] - 0.14, f.max[2] - 0.14);
        for (let q = 2; q < s.length; q++) for (const p of [s[0], s[q - 1], s[q]]) out.push(p[0], y + UP, p[1], p[2]);
      }
    }
  }
  return out;
}

export function contact(boxes) {
  const all = rims(boxes), n = all.length / 4, pos = new Float32Array(n * 3), col = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { pos.set(all.slice(i * 4, i * 4 + 3), i * 3); col[i * 4 + 3] = all[i * 4 + 3]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.renderOrder = -0.4; return m;
}
