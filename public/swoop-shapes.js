// Flat shapes and bands for swoop.js, as plain lists of triangle corners. x is east, z is south; seen from above, an outline
// runs so that its floor faces up. A point of an outline is { x, z, nx, nz }: (nx, nz) points out of it.
import * as THREE from 'three';

// A rectangle with round corners, closed: its last point is its first again. `n` points a corner, and `m` along each side.
export function outline(cx, cz, hw, hd, r, n = 9, m = 1) {
  r = Math.max(0.01, Math.min(r, hw, hd)); const out = [];
  for (let q = 0; q < 4; q++) {
    const mid = [[1, 1], [1, -1], [-1, -1], [-1, 1]][q], c = [cx + mid[0] * (hw - r), cz + mid[1] * (hd - r)];
    for (let i = 0; i <= n; i++) { const a = (q - 1 + i / n) * Math.PI / 2, nx = Math.cos(a), nz = -Math.sin(a); out.push({ x: c[0] + nx * r, z: c[1] + nz * r, nx, nz }); }
    if (m > 1) { const a = out.at(-1), next = [[1, -1], [-1, -1], [-1, 1], [1, 1]][q], b = { x: cx + next[0] * (hw - r) + a.nx * r, z: cz + next[1] * (hd - r) + a.nz * r }; for (let i = 1; i < m; i++) out.push({ ...a, x: a.x + (b.x - a.x) * i / m, z: a.z + (b.z - a.z) * i / m }); }
  }
  out.push({ ...out[0] }); return out;
}
// The floor inside an outline and outside its holes, at height y.
export function flat(edge, holes, y) {
  const pts = (l) => l.slice(0, -1).map((p) => new THREE.Vector2(p.x, -p.z)), g = new THREE.ShapeGeometry(Object.assign(new THREE.Shape(pts(edge)), { holes: holes.map((h) => new THREE.Path(pts(h))) })), p = g.attributes.position, out = [];
  for (const i of g.index.array) out.push(p.getX(i), y, -p.getY(i)); return out;
}
// A band between two lines: `pairs` are [upper point, lower point] along it. It faces out of the outline, or in with `turned`.
export function wall(pairs, turned) {
  const out = [];
  for (let i = 1; i < pairs.length; i++) { const [a, b] = pairs[i - 1], [d, c] = pairs[i], q = [a, b, c, a, c, d]; if (turned) q.reverse(); for (const p of q) out.push(...p); }
  return out;
}
// The outlines round a set of rectangles on whole metres (boxes), closed, with square corners.
export function loops(boxes) {
  const has = new Set(); for (const b of boxes) for (let x = Math.round(b.min[0]); x < b.max[0] - 0.5; x++) for (let z = Math.round(b.min[2]); z < b.max[2] - 0.5; z++) has.add(`${x} ${z}`);
  const next = new Map(), side = (ax, az, bx, bz, nx, nz) => next.set(`${ax} ${az}`, { ax, az, bx, bz, nx, nz }), on = (x, z) => has.has(`${x} ${z}`), out = [];
  for (const k of has) { const [x, z] = k.split(' ').map(Number); if (!on(x, z + 1)) side(x, z + 1, x + 1, z + 1, 0, 1); if (!on(x + 1, z)) side(x + 1, z + 1, x + 1, z, 1, 0); if (!on(x, z - 1)) side(x + 1, z, x, z, 0, -1); if (!on(x - 1, z)) side(x, z, x, z + 1, -1, 0); }
  while (next.size) {
    let [k, s] = next.entries().next().value; const loop = []; let was = null;
    while (s) { next.delete(k); if (!was || was.nx !== s.nx || was.nz !== s.nz) loop.push({ x: s.ax, z: s.az, nx: s.nx, nz: s.nz }); was = s; k = `${s.bx} ${s.bz}`; s = next.get(k); }
    // a corner leans out both ways, so that a line beside it stays the same distance from both sides
    const n = loop.length; const lean = loop.map((p, i) => { const q = loop[(i - 1 + n) % n]; return { ...p, nx: p.nx + q.nx, nz: p.nz + q.nz }; }); out.push([...lean, { ...lean[0] }]);
  }
  return out;
}
// A floor given by a distance function: { sd, y, area }. Returns `top`, the corners of its triangles as [[x, y, z], sd] out to
// where sd is `at`, and `edges`, the outlines there.
export function field({ sd, y, area: [x0, x1, z0, z1] }, step, at) {
  const w = Math.ceil((x1 - x0) / step) + 1, d = Math.ceil((z1 - z0) / step) + 1, v = new Float32Array(w * d), top = [], links = new Map(), points = new Map();
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) v[j * w + i] = sd(x0 + i * step, z0 + j * step) - at || 1e-6;
  const cross = (a, b) => { // where the edge runs between two points of the grid
    if (a > b) [a, b] = [b, a]; const k = `${a} ${b}`; if (points.has(k)) return points.get(k);
    let lo = 0, hi = 1; const p = (t) => { const [ax, az, bx, bz] = [a % w, Math.floor(a / w), b % w, Math.floor(b / w)]; return [x0 + (ax + (bx - ax) * t) * step, z0 + (az + (bz - az) * t) * step]; }, sign = v[a] < 0;
    for (let i = 0; i < 9; i++) { const t = (lo + hi) / 2; if ((sd(...p(t)) - at < 0) === sign) lo = t; else hi = t; }
    const [x, z] = p((lo + hi) / 2), e = 0.05, gx = sd(x + e, z) - sd(x - e, z), gz = sd(x, z + e) - sd(x, z - e), n = Math.hypot(gx, gz) || 1, q = { k, x, z, y: y(x, z), nx: gx / n, nz: gz / n, d: at }; points.set(k, q); return q;
  };
  const corner = new Map(), node = (i) => { if (!corner.has(i)) { const x = x0 + (i % w) * step, z = z0 + Math.floor(i / w) * step; corner.set(i, { x, z, y: y(x, z), d: v[i] + at }); } return corner.get(i); };
  for (let j = 0; j + 1 < d; j++) for (let i = 0; i + 1 < w; i++) {
    const c = [(j + 1) * w + i, (j + 1) * w + i + 1, j * w + i + 1, j * w + i], poly = []; if (c.every((k) => v[k] >= 0)) continue;
    c.forEach((k, n) => { const m = c[(n + 1) % 4]; if (v[k] < 0) poly.push(node(k)); if ((v[k] < 0) !== (v[m] < 0)) poly.push({ ...cross(k, m), out: v[k] < 0 }); });
    poly.forEach((p, n) => { const q = poly[(n + 1) % poly.length]; if (p.k && q.k && p.out) links.set(p.k, q.k); });
    for (let n = 2; n < poly.length; n++) for (const p of [poly[0], poly[n - 1], poly[n]]) top.push([[p.x, p.y, p.z], p.d]);
  }
  const edges = [];
  while (links.size) { const first = links.keys().next().value, loop = []; let k = first; do { loop.push(points.get(k)); const n = links.get(k); links.delete(k); k = n; } while (k && k !== first && links.has(k)); loop.push(points.get(first)); edges.push(loop); }
  return { top, edges };
}
// The same outline with two more points on every stretch, each moved onto the edge itself, so that corners are round.
export function rounder({ sd, y }, loop, at) {
  const out = [], on = (x, z) => { let q; for (let i = 0; i < 3; i++) { const e = 0.05, gx = sd(x + e, z) - sd(x - e, z), gz = sd(x, z + e) - sd(x, z - e), n = Math.hypot(gx, gz) || 1, d = sd(x, z) - at; q = { nx: gx / n, nz: gz / n }; x -= q.nx * d; z -= q.nz * d; } return { x, z, y: y(x, z), ...q }; };
  loop.forEach((p, i) => { const q = loop[i + 1]; if (!q) return out.push(on(p.x, p.z)); for (const k of [0, 1 / 3, 2 / 3]) if (k === 0 || Math.hypot(q.x - p.x, q.z - p.z) > 0.7) out.push(on(p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k)); });
  return out;
}
// An outline without the points it can do without: those that lie within 2 cm of the line between their neighbours, where it does not turn either.
export function fewer(loop, off = 0.02, turn = Math.cos(0.12)) {
  const out = [loop[0]]; let from = 0;
  while (from < loop.length - 1) {
    let to = from + 1;
    for (let next = from + 2; next < loop.length && next - from < 40; next++) {
      const a = loop[from], b = loop[next], v = [b.x - a.x, b.y - a.y, b.z - a.z], n = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; if (n < 1e-6 || a.nx * b.nx + a.nz * b.nz < turn) break;
      let ok = true; for (let i = from + 1; ok && i < next; i++) { const p = loop[i], w = [p.x - a.x, p.y - a.y, p.z - a.z], t = (w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / n; ok = Math.hypot(...w.map((c, k) => c - v[k] * t)) < off && a.nx * p.nx + a.nz * p.nz > turn; }
      if (!ok) break; to = next;
    }
    out.push(loop[to]); from = to;
  }
  return out;
}
