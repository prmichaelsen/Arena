// @scry.entry
// id: code.arena-cut-model~7c67991a
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:models", "models", "topic:meshy", "meshy", "crane", "three.js"]
// summary: >
//   Cuts straight-sided holes into a loaded model on the page: a window without its glass, a wall with a doorway, a mast section without the bars of one side. The model's file stays
//   as it is, so one file serves the whole part and the cut one. Also: cut-model.js, cut(), prism, hole in a mesh, clip triangles, boolean subtraction, Meshy model with an opening,
//   crane cab windows, InterleavedBufferAttribute.
// rationale: >
//   Meshy makes closed shells with painted glass; the crane's cab had to be one that people stand in and shoot out of.
// applies: >
//   making an opening in a Meshy model, leaving part of a model out in some places
// seeded_questions:
//   - "How do I cut a window or a door into a Meshy model?"
//   - "cut hole in three.js geometry without a library"
// @scry.entry.end
import * as THREE from 'three';

// A hole: { a: axis 0, 1 or 2, from, to, pts: a convex outline [[u, v], ...] in the other two axes in their order x, y, z }. box(min, max) makes one. Returned as planes
// [nx, ny, nz, c]: what has n.p > c for any of them is outside
export const boxHole = (min, max) => ({ a: 2, from: min[2], to: max[2], pts: [[min[0], min[1]], [max[0], min[1]], [max[0], max[1]], [min[0], max[1]]] });
function planes({ a, from, to, pts }) {
  const [i, j] = [0, 1, 2].filter((k) => k !== a), at = (k, v) => [0, 1, 2].map((q) => (q === k ? v : 0)), out = [[...at(a, 1), to], [...at(a, -1), -from]];
  const mid = [0, 1].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; let n = [q[1] - p[1], p[0] - q[0]], c = n[0] * p[0] + n[1] * p[1]; if (n[0] * mid[0] + n[1] * mid[1] > c) { n = n.map((v) => -v); c = -c; } const w = [0, 0, 0]; w[i] = n[0]; w[j] = n[1]; out.push([...w, c]); });
  return out;
}
const split = (poly, [x, y, z, c]) => { // [what is outside the plane, what is inside]
  const out = [], within = [], far = poly.map((p) => p[0] * x + p[1] * y + p[2] * z - c);
  poly.forEach((p, i) => { const k = (i + 1) % poly.length, q = poly[k]; (far[i] > 0 ? out : within).push(p); if (far[i] > 0 !== far[k] > 0) { const t = far[i] / (far[i] - far[k]), m = p.map((v, j) => v + (q[j] - v) * t); out.push(m); within.push(m); } });
  return [out, within];
};
// geo: a THREE.BufferGeometry; holes: in metres, where the part stands; put: { p: its middle, s: its size, back: turned round }, as in crane-plan.js, the model being 1 wide.
// Gives a new geometry without what lies in the holes.
export function cut(geo, holes, { p, s, back }) {
  const names = ['position', ...Object.keys(geo.attributes).filter((n) => n !== 'position')], sizes = names.map((n) => geo.attributes[n].itemSize), wide = sizes.reduce((a, b) => a + b), turn = [back ? -1 : 1, 1, back ? -1 : 1];
  const count = geo.attributes.position.count, all = new Float32Array(count * wide); // every corner in a row: its place first, then the rest
  names.reduce((from, n, k) => { const t = geo.attributes[n]; for (let i = 0; i < count; i++) for (let j = 0; j < sizes[k]; j++) all[i * wide + from + j] = t.getComponent(i, j); return from + sizes[k]; }, 0);
  // the holes as they lie in the model, each with the box round it, which spares most triangles the rest
  const own = holes.map((h) => {
    const [i, j] = [0, 1, 2].filter((k) => k !== h.a), ends = [0, 1, 2].map((k) => (k === h.a ? [h.from, h.to] : h.pts.map((q) => q[k === i ? 0 : 1])).map((v) => (v - p[k]) / s[k] * turn[k]));
    return { planes: planes(h).map(([x, y, z, c]) => [x * s[0] * turn[0], y * s[1], z * s[2] * turn[2], c - x * p[0] - y * p[1] - z * p[2]]), lo: ends.map((v) => Math.min(...v)), hi: ends.map((v) => Math.max(...v)) };
  });
  const list = geo.index?.array, n = list?.length ?? count, kept = [], made = [], spot = [0, 0, 0];
  for (let i = 0; i < n; i += 3) {
    for (const k of [0, 1, 2]) spot[k] = (list ? list[i + k] : i + k) * wide;
    const near = own.filter(({ lo, hi }) => [0, 1, 2].every((a) => Math.max(all[spot[0] + a], all[spot[1] + a], all[spot[2] + a]) > lo[a] && Math.min(all[spot[0] + a], all[spot[1] + a], all[spot[2] + a]) < hi[a]));
    if (!near.length) { kept.push(...spot); continue; }
    let left = [spot.map((q) => Array.from(all.subarray(q, q + wide)))];
    for (const hole of near) left = left.flatMap((poly) => {
      let rest = poly; const pieces = [];
      for (const plane of hole.planes) { const [out, within] = split(rest, plane); if (out.length > 2) pieces.push(out); rest = within; if (rest.length < 3) return [poly]; } // it does not reach into the hole: as it was
      return pieces;
    });
    for (const poly of left) for (let k = 1; k + 1 < poly.length; k++) made.push(poly[0], poly[k], poly[k + 1]);
  }
  const out = new THREE.BufferGeometry(), many = kept.length + made.length;
  names.reduce((from, name, k) => {
    const size = sizes[k], to = new Float32Array(many * size);
    kept.forEach((q, i) => { for (let j = 0; j < size; j++) to[i * size + j] = all[q + from + j]; });
    made.forEach((v, i) => { for (let j = 0; j < size; j++) to[(kept.length + i) * size + j] = v[from + j]; });
    out.setAttribute(name, new THREE.BufferAttribute(to, size)); return from + size;
  }, 0);
  return out;
}
