// @scry.entry
// id: code.arena-hull-plan~9a90fb48
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:collision", "collision", "topic:level-design", "level-design", "mirewood", "hull", "shrine"]
// summary: >
//   The shape of the ribbed hull that hangs under a floating floor in ArenaCraft and ends in a needle, in numbers, without three.js. shapes.js draws the hull from it, and a
//   level whose floor hangs so low that people meet the hull gets solid boxes of the same shape from hullSolids(): Mirewood's shrine does. Also: hull-plan.js, underside of a
//   platform, keel, ribs, walk through a structure, missing collision, invisible to the rules, shots pass through, octagon made of boxes, seismic pulse pickup moved.
// rationale: >
//   Everything drawn outside a level's boxes is only a picture. With the numbers in one place, what stops people cannot drift away from what they see.
// applies: >
//   putting a wide floor low over sloped ground, a player who walks through something under a platform, changing how hulls look in shapes.js
// seeded_questions:
//   - "Why could people walk through the structure in the middle of Mirewood?"
//   - "How do I make the hull under a platform solid?"
//   - "arena platform hull collision boxes"
// @scry.entry.end
// A floor is { min, max }. Heights below are metres down from its underside, `inset` is how far in from its edges the hull is there, and `cut` how much of each corner is cut off.
export const size = (b) => { const thin = Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]); return { thin, deep: Math.min(thin * 0.34, 13), cut: Math.min(0.7, thin * 0.1) }; };
// From the needle's tip up to the underside: [down, inset, cut, what the band above it is made of]
export function stages(b) {
  const { thin, deep, cut } = size(b), step = Math.min(thin * 0.07, 2);
  return [[deep * 2.1, thin * 0.49, thin * 0.005, 'hull'], [deep * 1.05, thin * 0.42, thin * 0.04, 'hull'], [deep, thin * 0.41, thin * 0.05, 'under'], [deep * 0.62, thin * 0.3, thin * 0.12, 'hull'], [deep * 0.56, thin * 0.24, thin * 0.12, 'dark'], [deep * 0.2, step * 1.5, cut * 2.4, 'hull'],
    [deep * 0.13, step, cut * 2, 'under'], [deep * 0.09, step, cut * 2, 'dark'], [0, 0.3, cut, 'dark']];
}
// The ribs that grip the edge and run down the hull: where along a side `len` long their middles are, half their width, and the line of their outside as [out past the edge, down]
export const ribsAlong = (len) => { const k = Math.max(1, Math.round(len / 7)); return Array.from({ length: k }, (_, i) => ((i + 0.5) / k - 0.5) * len); };
export const ribHalf = (thin) => Math.min(0.45, thin * 0.05);
export const ribLine = (b) => { const { thin, deep } = size(b); return [[0.5, Math.min(0.5, deep * 0.4)], [-thin * 0.2, deep * 0.5]]; };

const LAYER = 0.35, CHAMFER = 3; // metres: how high each layer of boxes is; and in how many steps a cut corner goes
// Boxes of that shape from the height `floor` up to the underside of b. Each layer is as wide as the hull is at its middle, at most 0.3 m off what is drawn. The next one up is always as wide
// or wider, and none goes out past the floor's edge, so that there is no ledge to climb by: the outermost half metre of each rib, over people's heads, is only for show.
// `open(x, y, z)`: is this place beside the floor free? A rib is left out where something else is joined on, as it is in the picture.
export function hullSolids(b, floor, open = () => true) {
  const out = [], list = stages(b), { thin } = size(b), under = b.min[1], n = Math.ceil((under - floor) / LAYER), each = (under - floor) / n;
  const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, w = (b.max[0] - b.min[0]) / 2, d = (b.max[2] - b.min[2]) / 2, r2 = (v) => Math.round(v * 100) / 100;
  const box = (x0, x1, y0, y1, z0, z1) => out.push({ min: [x0, y0, z0].map(r2), max: [x1, y1, z1].map(r2) });
  const [top, foot] = ribLine(b), half = ribHalf(thin);
  const sides = [[w, d, (s, o) => [cx + s, cz + o]], [d, w, (s, o) => [cx + o, cz - s]], [w, d, (s, o) => [cx - s, cz - o]], [d, w, (s, o) => [cx - o, cz + s]]];
  for (let i = 0; i < n; i++) {
    const y0 = floor + each * i, y1 = y0 + each, down = under - (y0 + y1) / 2, k = list.findIndex((s) => s[0] <= down);
    if (k < 1) continue; // below the needle's tip
    const [a, c] = [list[k - 1], list[k]], t = (a[0] - down) / (a[0] - c[0]), inset = a[1] + (c[1] - a[1]) * t, cut = a[2] + (c[2] - a[2]) * t;
    for (let j = 0; j <= CHAMFER; j++) { const x = w - inset - cut * Math.max(0, j - 0.25) / CHAMFER, z = d - inset - cut * Math.max(0, CHAMFER - j - 0.25) / CHAMFER; box(cx - x, cx + x, y0, y1, cz - z, cz + z); }
    if (down > foot[1]) continue;
    const past = Math.min(0, top[0] + (foot[0] - top[0]) * Math.max(0, down - top[1]) / (foot[1] - top[1])); if (-past >= inset) continue;
    for (const [along, far, at] of sides) for (const s of ribsAlong(along * 2)) {
      if (!open(...((p) => [p[0], under - 0.2, p[1]])(at(s, far + 0.3)))) continue;
      const p = at(s - half, far - inset - 0.3), q = at(s + half, far + past); box(Math.min(p[0], q[0]), Math.max(p[0], q[0]), y0, y1, Math.min(p[1], q[1]), Math.max(p[1], q[1]));
    }
  }
  return out;
}
