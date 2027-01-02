// @scry.entry
// id: code.arena-ice-hang-look~cc4199c1
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "icicles", "topic:rendering", "rendering"]
// summary: >
//   What hangs on the roofs and bridges of ArenaCraft's ice level, for the picture only: rows of icicles along every edge that has air under it, threads of resin
//   in the nest's half, and the round hull with hoops of the two closed bridges. Also: ice-hang.js, hangers(), hull(), hood, keel, hoops, land.tubes, bridge 2, bridge 3.
// rationale: >
//   A roof that ends in a straight edge looks like a box, and so did the closed bridges.
// applies: >
//   changing how the closed bridges look from outside, icicles in somebody's way or in the wrong place
// seeded_questions:
//   - "How are the icicles on the ice level made?"
//   - "Why do the closed bridges look round and stop shots like boxes?"
// @scry.entry.end
import { covered } from './ice-roof.js';
import { middle } from './ice-arch.js';
import { limb } from './ice-nest.js';
import { plane, sheet } from './ice-pieces.js';
import { nest } from './ice-skin.js';

const some = (k) => { const s = Math.sin(k * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

const spike = (x, y, z, r, long, turn) => { const pos = [], nor = [], m = (c) => [Math.cos(c), 0, Math.sin(c)]; for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + turn, b = a + Math.PI * 2 / 3; for (const c of [a, b]) { pos.push(x + Math.cos(c) * r, y + 0.05, z + Math.sin(c) * r); nor.push(...m(c)); } pos.push(x, y - long, z); nor.push(...m((a + b) / 2)); } return { pos, nor }; };
// icicles and threads along edges: each [x0, z0, x1, z1, y, nx, nz], n: the way out into the open. ice(shape) and dark(shape) take them
export function hangers(S, edges, { ice, dark }) {
  let n = 0;
  for (const [x0, z0, x1, z1, y, nx, nz] of edges) {
    const l = Math.hypot(x1 - x0, z1 - z0), GAP = 0.65;
    for (let d = some(++n) * GAP; d < l; d += GAP * (0.6 + some(n))) {
      n++; const t = d / l, x = x0 + (x1 - x0) * t - nx * 0.06, z = z0 + (z1 - z0) * t - nz * 0.06, ground = S.ground.height(x + nx * 0.4, z + nz * 0.4);
      if (ground > y - 2.2 && ground > -12) continue; const east = nest(x, z); if (some(n + 0.5) < 0.25 + 0.55 * east) continue;
      const long = Math.min(0.15 + 0.95 * some(n + 0.2) ** 2.2, Math.max(0.2, (y - Math.max(ground, -12) - 2.3) * 0.5)), r = 0.05 + long * 0.08;
      if (some(n + 0.7) < east) { const s = spike(x, y, z, r * 0.8, long * 1.5, n); dark({ ...s, grain: s.pos.map(() => 0) }); continue; }
      ice(spike(x, y, z, r, long, n));
    }
  }
}
// the lower edges of an arch's two sides, in short straight pieces, and those of a box
export function archEdges(a) {
  const out = []; for (const [x, s] of [[a.x[0], -1], [a.x[1], 1]]) { const m = middle(a, x); for (let i = 4; i < 16; i++) { const [p, q] = [i, i + 1].map((k) => Math.PI * k / 20); out.push([x, m - Math.cos(p) * a.half, x, m - Math.cos(q) * a.half, a.from + a.rise * (Math.sin(p) + Math.sin(q)) / 2, s, 0]); } }
  return out;
}
export function boxEdges({ min, max }) {
  const y = min[1]; return max[0] - min[0] > max[2] - min[2] ? [[min[0], min[2], max[0], min[2], y, 0, -1], [min[0], max[2], max[0], max[2], y, 0, 1]] : [[min[0], min[2], min[0], max[2], y, -1, 0], [max[0], min[2], max[0], max[2], y, 1, 0]];
}

// The hull of a closed bridge: { x, from, to, y, hoops }. Round above and below; its sides with the windows are boxes. `hoop(shape, east)` takes the hoops
export function hull({ x, from, to, y, hoops }, { ice, hoop }) {
  const { pos, nor, quad } = sheet(), W = 3.6, PARTS = 8, round = (lo, high, s) => Array.from({ length: PARTS + 1 }, (_, i) => { const a = Math.PI * i / PARTS; return [-Math.cos(a) * W * s, lo + high * Math.sin(a)]; });
  for (const line of [round(y + 4.1, 1.05, -1), round(y - 1.2, -0.9, 1)]) { // the hood and the keel
    for (let i = 0; i < PARTS; i++) { const [[a, h], [b, g]] = [line[i], line[i + 1]]; plane(quad, [x + b, g, from], [x + a, h, from], [x + a, h, to], [x + b, g, to], 3); }
    for (const z of [from, to]) for (let i = 1; i < PARTS; i++) { const p = [line[0], line[i], line[i + 1]].map(([u, h]) => [x + u, h, z]); if (z === from) p.reverse(); for (const q of p) { pos.push(...q); nor.push(0, 0, z === from ? -1 : 1); } }
  }
  ice({ pos, nor });
  const half = [[0, y + 5.3], [2.2, y + 4.95], [3.75, y + 3.9], [3.8, y + 1.4], [3.75, y - 1.3], [2.2, y - 2.05], [0, y - 2.25]], all = [...half, ...half.slice(1, -1).reverse().map(([u, h]) => [-u, h]), half[0]];
  for (const z of hoops) hoop(limb(all.map(([u, h]) => [x + u, h, z]), () => 0.42, { out: all.map(([u, h]) => { const d = [u / 3.8, (h - y - 1.5) / 3.8, 0], l = Math.hypot(...d); return d.map((v) => v / l); }), amber: 0.5, sides: 6 }), nest(x, z));
}
