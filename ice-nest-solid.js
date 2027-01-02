// @scry.entry
// id: code.arena-ice-nest-solid~64059812
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "nest", "resin", "topic:collision", "collision"]
// summary: >
//   Boxes for the thick trunks of resin on ArenaCraft's ice level, which were drawn and stopped nobody until 2027-01-02: the trunks that climb the canyons' walls, the limbs round
//   the feet of the arches, and veins as thick as a leg or more. As high as people get from the floor, and no higher, so that nobody climbs a wall by them. Also:
//   ice-nest-solid.js, nestSolids(), walk through, missing collision, thin veins stay soft.
// rationale: >
//   They are up to two metres wide at the foot and look like tree trunks.
// applies: >
//   moving the nest's trunks or changing how thick they are, somebody caught beside a trunk on the ice level
// seeded_questions:
//   - "What stops people at the resin trunks on the ice level?"
//   - "ice level nest trunk collision"
// @scry.entry.end
// They are worked out from the same shapes that are drawn (public/ice-nest.js), when the level is put together.
import { terrain } from './public/terrain.js';
import { grip, trunks, vein } from './public/ice-nest.js';

const HEAD = 4.8; // metres over the floor: as high as a head gets in a jump
const TRUNK = 6.4, HUNG = 0; // and how high the lowest box of a limb reaches: one that stands on the floor so high that nobody gets on top of it, also from the heaps of ice along the walls. One that hangs aslant, its lower end over people's heads, is made of LAYERs from the start
const FOOT = 0.5, LAYER = 0.8, THICK = 0.25, IN = 0.08, CLEAR = 0.25; // what is lower than this is stepped over; how high the boxes over the first one are; how thick a vein is that counts; how much smaller a box is than the outline, and round the arches' feet, where somebody has to get out again between the limb and the wall

// `l`: the level as far as it is known, with ground, land and boxes
export function nestSolids({ ground: grid, land, boxes }) {
  const ground = terrain(grid), S = { ground, LAND: land, boxes }, out = [], r2 = (v) => Math.round(v * 100) / 100;
  const wide = boxes.filter((b) => b.max[0] - b.min[0] > 2 && b.max[2] - b.min[2] > 2), floor = (x, z, y, high) => { // the lowest floor within a stride of it from which the layer that starts at y is in somebody's way, or Infinity
    let low = Infinity; const see = (f) => { if (f < low && y + LAYER > f + FOOT && y < f + high) low = f; };
    for (const far of [1, 1.8, 2.6]) for (let a = 0; a < 8; a++) {
      const u = x + far * Math.cos(a * Math.PI / 4), v = z + far * Math.sin(a * Math.PI / 4);
      if (!ground.steep(u, v)) see(ground.height(u, v)); for (const b of wide) if (u > b.min[0] && u < b.max[0] && v > b.min[2] && v < b.max[2]) see(b.max[1]);
    } return low;
  };
  const box = (all, y0, y1, standing, less = IN) => { // as wide as the limb is there on average, or beside somebody who stands, where it is thickest
    const sides = standing ? all.slice(0, 3) : all, b = [0, 1, 2, 3].map((k) => sides.reduce((n, q) => n + q[k], 0) / sides.length), min = [b[0] + less, y0, b[1] + less].map(r2), max = [b[2] - less, y1, b[3] - less].map(r2);
    if (max[0] - min[0] > 0.1 && max[2] - min[2] > 0.1) out.push({ min, max, c: 0x2c2118, bare: true, slim: true, limb: true });
  };
  const put = ({ pos }, thick, standing = true, less = IN) => {
    if (!thick) return; const layers = new Map();
    for (let t = 0; t < pos.length; t += 9) for (let u = 0; u <= 6; u++) for (let v = 0; v <= 6 - u; v++) { const p = [0, 1, 2].map((k) => pos[t + k] + (pos[t + 3 + k] - pos[t + k]) * u / 6 + (pos[t + 6 + k] - pos[t + k]) * v / 6), k = Math.floor(p[1] / LAYER); let b = layers.get(k); if (!b) layers.set(k, b = [9e9, 9e9, -9e9, -9e9]); b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[2]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[2]); }
    const mid = ([x0, z0, x1, z1]) => [(x0 + x1) / 2, (z0 + z1) / 2];
    if (!standing) { // a vein that comes up from the floor nearly upright: people would walk up its layers as up a stair
      const all = [...layers].sort((a, b) => a[0] - b[0]), first = all.find(([k, b]) => floor(...mid(b), k * LAYER, HEAD) < Infinity), last = first && all.findLast(([k]) => k * LAYER < first[0] * LAYER + HEAD);
      if (first) standing = first[0] * LAYER < floor(...mid(first[1]), first[0] * LAYER, HEAD) + 0.5 && Math.hypot(...mid(first[1]).map((v, i) => v - mid(last[1])[i])) < 2.2;
    }
    const leap = standing ? TRUNK : HUNG; let first = []; // the layers of the box that reaches from the lowest one that counts up to `leap`
    for (const [k, b] of [...layers].sort((a, b) => a[0] - b[0])) {
      const y = k * LAYER, f = floor(...mid(b), y, standing ? TRUNK : HEAD); if (f === Infinity) { if (first.length) box(first, first.y, y, standing, less); first = []; continue; }
      if (!first.length && y + LAYER >= f + leap) { box([b], y, y + LAYER, false, less); continue; }
      if (!first.length) first.y = y; first.push(b); if (y + LAYER >= f + leap) { box(first, first.y, y + LAYER, standing, less); first = []; }
    }
    if (first.length) box(first, first.y, first.y + LAYER * first.length, standing, less);
  };
  trunks(S, put); grip(S, (shape, thick) => put(shape, thick, true, CLEAR)); (land.veins ?? []).forEach((v, k) => v.r >= THICK && put(vein(S, v, k), true, false));
  return out;
}
