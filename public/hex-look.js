// @scry.entry
// id: code.arena-hex-deck-look~69820500
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:walkways", "walkways", "topic:rendering", "rendering", "topic:hexagon", "hexagon"]
// summary: >
//   Draws the hexagon platforms round ArenaCraft's great trees (slats that wind outward round the trunk, one capping slat along each edge, beams
//   underneath) and the wooden boards that are the floor lips of platforms and walkways. Every platform is the same shape, turned, and one draw for
//   each square of the map. Also: hexDeck, lipBoards, wood lip, slat colours, spiral of planks, mitred slats, prism, hex-look.js, walks.js.
// rationale: >
//   Slats whose ends lie aslant cannot be stretched boxes as the walkways' planks are, so a platform is one shape of its own.
// applies: >
//   changing how a tree platform looks, changing the colour or the joints of its slats, changing how the wooden floor lips look
// seeded_questions:
//   - "How are the hexagon platforms on Mirewood drawn?"
//   - "Where are the wooden floor lips drawn?"
//   - "hex-look.js hexDeck lipBoards"
// @scry.entry.end
import * as THREE from 'three';
import { ACROSS, CORNER, slats } from './hex-deck.js';
import { LIP, THICK } from './lips.js';

const GAP = 0.011, DEEP = 0.1, OVER = 0.012; // half the gap between two slats; how thick one is; how far their tops lie over the walkways' planks, whose ends go in under them

// One platform, its middle at 0 and its floor at y 0, a flat side towards x. tint(): the colour of the next slat, as a number; some(a, b): chance
export function hexDeck(tint, some) {
  const pos = [], nor = [], uv = [], col = [], c = new THREE.Color();
  const face = (pts, n, map) => { const a = pts[0], flip = [1, 2].map((i) => pts[i].map((v, k) => v - a[k])), [p, q] = flip, out = (p[1] * q[2] - p[2] * q[1]) * n[0] + (p[2] * q[0] - p[0] * q[2]) * n[1] + (p[0] * q[1] - p[1] * q[0]) * n[2] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of out) { pos.push(...pts[i]); nor.push(...n); uv.push(...map(pts[i])); col.push(c.r, c.g, c.b); } };
  // what stands on four places [x, z] from y0 to y1; (dx, dz) is the way its grain runs. The ends of a slat are left off where another lies against them
  const prism = (four, y0, y1, [dx, dz]) => {
    const from = some(0, 1), map = ([x, y, z]) => [(x * -dz + z * dx) / 0.9 + from, (x * dx + z * dz) / 2.6 + from * 7 + y * 0.01], side = ([x, y, z]) => [y / 0.9 + from, (x * dx + z * dz) / 2.6 + from * 7];
    face(four.map(([x, z]) => [x, y1, z]), [0, 1, 0], map); face(four.map(([x, z]) => [x, y0, z]), [0, -1, 0], map);
    const mid = four.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]);
    four.forEach((a, i) => { const b = four[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; if (n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) < 0) n = n.map((v) => -v); face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [n[0], 0, n[1]], side); });
  };
  for (const [nth, { side, pts, cap }] of slats().entries()) {
    const a = side * Math.PI / 3, way = [-Math.sin(a), Math.cos(a)], out = [Math.cos(a), Math.sin(a)], [p, q, r, s] = pts, lean = 1 / Math.sqrt(3);
    const at = ([x, z], along, up) => [x + way[0] * along + out[0] * up, z + way[1] * along + out[1] * up], skew = Math.sign((q[0] - p[0]) * way[0] + (q[1] - p[1]) * way[1]), end = Math.sign((r[0] - s[0]) * way[0] + (r[1] - s[1]) * way[1]), g = GAP * 2 * lean;
    const four = [at(p, g + skew * GAP * lean, GAP), at(q, g - skew * GAP * lean, -GAP), at(r, -g - end * GAP * lean, -GAP), at(s, -g + end * GAP * lean, GAP)], top = OVER - (cap ? 0 : some(0, 0.01));
    c.set(tint()); if (cap) c.multiplyScalar(1.12); if (!nth) { some(0, 1); continue; } // the first is a knot inside the trunk, folded over itself
    prism(four, top - (cap ? DEEP * 1.7 : DEEP), top, way);
  }
  // underneath: a beam from the trunk to every corner, and one below every edge
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * Math.PI / 3, d = [Math.cos(a), Math.sin(a)], s = [-d[1] * 0.11, d[0] * 0.11], at = (k, m) => [d[0] * k + s[0] * m, d[1] * k + s[1] * m]; c.set(tint()).multiplyScalar(0.6); prism([at(0.8, 1), at(CORNER - 0.45, 1), at(CORNER - 0.45, -1), at(0.8, -1)], -0.36, -0.09, d);
    const b = i * Math.PI / 3, o = [Math.cos(b), Math.sin(b)], w = [-o[1], o[0]], on = (k, m) => [o[0] * k + w[0] * m, o[1] * k + w[1] * m], long = (k) => k / Math.sqrt(3); c.set(tint()).multiplyScalar(0.55); prism([on(ACROSS - 0.5, -long(ACROSS - 0.5)), on(ACROSS - 0.28, -long(ACROSS - 0.28)), on(ACROSS - 0.28, long(ACROSS - 0.28)), on(ACROSS - 0.5, long(ACROSS - 0.5))], -0.34, -0.09, w);
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  return g;
}

// The boards of wooden lips: calls put(at, turn, size) for each, as a box. No board is much longer than 2.6 m, and at a corner they run on far enough to close it,
// each into the other but for the last centimetre, and one a little lower than the next, as two faces in one plane flicker.
export function lipBoards(lips, some, put) {
  for (const { y, pts, board } of lips) { if (!board) continue;
    const ring = pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1], way = pts.slice(1).map((b, i) => Math.atan2(b[0] - pts[i][0], b[1] - pts[i][1]));
    const over = (i, j) => (i < 0 || j >= way.length ? (ring ? 0 : 0.03) : Math.min(0.12, -0.012 * !!(Math.abs(Math.sin(way[i] - way[j])) > 0.05) + THICK / 2 * Math.tan(Math.abs(Math.atan2(Math.sin(way[i] - way[j]), Math.cos(way[i] - way[j]))) / 2)));
    way.forEach((a, i) => {
      const sunk = ring && i === way.length - 1 && i % 2 === 0 ? 0.024 : i % 2 * 0.012;
      const [p, q] = [pts[i], pts[i + 1]], d = [Math.sin(a), Math.cos(a)], from = -over(i - 1, i), to = Math.hypot(q[0] - p[0], q[1] - p[1]) + over(i, i + 1), n = Math.max(1, Math.round((to - from) / 2.6)), long = (to - from) / n;
      for (let k = 0; k < n; k++) { const m = from + long * (k + 0.5), low = some(0, 0.006) + sunk, up = LIP + 0.06; put([p[0] + d[0] * m, y + LIP - up / 2 - low, p[1] + d[1] * m], [Math.PI / 2, a, 0], [THICK + 0.012 - some(0, 0.006), long - (n > 1 ? 0.012 : 0), up]); }
    });
  }
}
