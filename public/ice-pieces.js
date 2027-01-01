// @scry.entry
// id: code.arena-ice-pieces-look~e0306a84
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:rendering", "rendering", "bridge"]
// summary: >
//   Draws the open bridges and the turned blocks of fallen ice on ArenaCraft's ice level, in the shapes of public/ice-arch.js, as triangles with the light worked out at their corners. Also: arch(),
//   block(), underside, land.arches, land.blocks.
// applies: >
//   changing how bridge 1 or the fallen ice looks
// seeded_questions:
//   - "What draws the arch of bridge 1 on the ice level?"
//   - "ice level bridge picture"
// @scry.entry.end
// Both return { pos, nor }: flat lists of corners and of the ways they face. ice.js lights them.
import { placed, topOf } from './ice-arch.js';

const minus = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export function sheet() {
  const pos = [], nor = [];
  // four corners, in the order that turns left seen from outside; `n`: which way each faces, when it is a bend and not a plane
  const quad = (a, b, c, d, n) => { const flat = unit(cross(minus(b, a), minus(d, a))); for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...[a, b, c, d][k]); nor.push(...(n?.[k] ?? flat)); } };
  return { pos, nor, quad };
}
// a flat piece cut into squares of about a metre and a half, so that light and shade fall on it in more than its four corners
export function plane(quad, a, b, c, d, size = 1.5) {
  const long = (p, q) => Math.hypot(...minus(p, q)), n = Math.max(1, Math.ceil(Math.max(long(a, b), long(d, c)) / size)), m = Math.max(1, Math.ceil(Math.max(long(a, d), long(b, c)) / size));
  const at = (s, t) => a.map((v, i) => (v * (1 - s) + b[i] * s) * (1 - t) + (d[i] * (1 - s) + c[i] * s) * t);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) quad(at(i / n, j / m), at((i + 1) / n, j / m), at((i + 1) / n, (j + 1) / m), at(i / n, (j + 1) / m));
}

const PARTS = 28; // of the opening's curve
export function arch(a) {
  const { pos, nor, quad } = sheet(), [x0, x1] = a.x, [z0, z1] = a.z, foot = -0.6, lanes = 4;
  plane(quad, [x0, a.top, z1], [x1, a.top, z1], [x1, a.top, z0], [x0, a.top, z0]);
  const mid = (x) => a.mid[0] + (a.mid[1] - a.mid[0]) * (x - x0) / (x1 - x0);
  const curve = [...Array(PARTS + 1)].map((_, i) => { const t = Math.PI * i / PARTS; return [-Math.cos(t) * a.half, a.from + Math.sin(t) * a.rise, unit([0, -Math.sin(t) / a.rise, Math.cos(t) / a.half])]; });
  for (let j = 0; j < lanes; j++) { // the underside
    const p = x0 + (x1 - x0) * j / lanes, q = x0 + (x1 - x0) * (j + 1) / lanes;
    for (let i = 0; i < PARTS; i++) { const [u, y, n] = curve[i], [w, h, m] = curve[i + 1]; quad([p, y, mid(p) + u], [q, y, mid(q) + u], [q, h, mid(q) + w], [p, h, mid(p) + w], [n, n, m, m]); }
    for (const [s, way] of [[-a.half, 1], [a.half, -1]]) { const l = [p, mid(p) + s], r = [q, mid(q) + s], [f, g] = way > 0 ? [l, r] : [r, l]; quad([f[0], foot, f[1]], [g[0], foot, g[1]], [g[0], a.from, g[1]], [f[0], a.from, f[1]]); } // the last bit down to the ground
  }
  for (const [x, out] of [[x0, -1], [x1, 1]]) { // the two sides
    const m = mid(x), stops = [z0, ...curve.map(([u]) => m + u), z1];
    for (let i = 0; i + 1 < stops.length; i++) {
      const [p, q] = [stops[i], stops[i + 1]]; if (q - p < 1e-4) continue;
      const low = (z, edge) => (edge ? foot : curve[Math.max(0, Math.min(PARTS, i - 1 + (z === q ? 1 : 0)))][1]), end = i === 0 || i === stops.length - 2, a0 = low(p, end), a1 = low(q, end);
      const four = [[x, a0, p], [x, a1, q], [x, a.top, q], [x, a.top, p]]; if (out > 0) four.reverse(); plane(quad, ...four, 2);
    }
  }
  return { pos, nor };
}

export function block(b) {
  const { pos, nor, quad } = sheet(), at = (u, v, top) => { const [x, z] = placed(b, u * b.w / 2, v * b.d / 2); return [x, top ? topOf(b, v * b.d / 2) : (b.y ?? 0) - 0.6, z]; };
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; plane(quad, ...c.map(([u, v]) => at(u, v, true)));
  c.forEach(([u, v], i) => { const [s, t] = c[(i + 1) % 4]; plane(quad, at(u, v), at(s, t), at(s, t, true), at(u, v, true)); });
  return { pos, nor };
}
