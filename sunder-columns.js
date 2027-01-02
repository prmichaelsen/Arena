// @scry.entry
// id: code.arena-sunder-columns~ee636d7d
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:sunder", "sunder", "topic:scenery", "scenery", "column", "pillar"]
// summary: >
//   The feet of Sunder's columns. The broken crown round the pink tower ended six metres up in the air: its four columns go on down along their own
//   slant, the one over the ground to the ground. A column outside the map's edge (three of the crown, two pillars of the upper walkways, the feet of the
//   Shelf's ring) bends 90 degrees under the map and runs into the side of its hull. Also: sunder-columns.js, floating pillar, column off the map edge,
//   elbow, bend, CROWN, FEET, LEGS, pink stump, show only below the ground.
// rationale: >
//   Columns that end in the air, or stand in space beside the map, look like a mistake.
// applies: >
//   adding or moving a column on Sunder, moving the pink tower or the map's edge, a pillar that hangs in the air or stands off the map
// seeded_questions:
//   - "Why do some of Sunder's columns bend under the map?"
//   - "How do I give a column outside the map's edge a foot?"
//   - "sunder floating pillar column bend"
// @scry.entry.end
// Nothing here is lower than the ground for the rules: a bend is only drawn, out of everybody's reach, since a box down there would move the height at
// which whoever falls is lost (LOST in public/shared.js). test-sunder-columns.js checks that no column of Sunder ends in the air.
const UNDER = -1.1, IN = 5; // where a bent arm's top is, just below the ground's slab, and how far in under the edge it goes: into the hull drawn there
const ARCH = 0xff2bd6, SHELF = 0x9fb4e8, GREY = 0x55617c, PALE = 0x8fe4ff;

// All places are the map's own. `out`: the way from the map's edge to the column, `edge`: the edge's x or z.
// The broken crown round the pink tower: [x, z] of the middle and the width at 6 m, where it used to end; `top`: [height, x, z, width].
export const CROWN = [
  { at: [133, -22, 2.4], top: [38, 136, -24, 1.2], out: [1, 0], edge: 130 },
  { at: [132.5, -19, 2.4], top: [33, 131.5, -19, 1.2], out: [1, 0], edge: 130 },
  { at: [133, 0, 2.4], top: [29, 135, 2, 1.2], out: [1, 0], edge: 130 },
  { at: [117, -28, 2.4], top: [34, 117, -31, 1.2] }, // the one over the ground
];
// The two feet of the Shelf's ring, which went down past the edge to 6 m below it
export const FEET = [[-62, 1], [-36, -1]].map(([x, lean]) => ({ at: [x, -92, 3], low: -6, top: [17, x + lean, -92, 2], out: [0, -1], edge: -90 }));
// Pillars of the upper walkways (leg() in level-sunder.js) that stand beside the map
export const LEGS = [{ at: [140, -48, 2.4], out: [1, 0], edge: 130 }, { at: [74, -79, 2.4], out: [1, 0], edge: 60 }];

// A column's middle and width at the height y, along the line from its foot to its top
export const along = ({ at: [x, z, w], low = 6, top: [h, x1, z1, w1] }, y) => { const t = (y - low) / (h - low); return [x + (x1 - x) * t, z + (z1 - z) * t, w + (w1 - w) * t]; };
const square = ([x, z, w], y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2, y, z + j * w / 2]);
const clipped = ([x, z, w], y) => { const h = w / 2, c = h - w * 0.22; return [[c, h], [h, c], [h, -c], [c, -h], [-c, -h], [-h, -c], [-h, c], [-c, h]].map(([i, j]) => [x + i, y, z + j]); }; // as pillars are in public/shapes.js

// Where the bend under a column at [x, z, w] goes: the heights of its arm's top and underside, and how far along x or z its end is
export const bend = ({ out: [ox, oz], edge }, [x, z, w]) => ({ top: UNDER, low: UNDER - w, end: edge - (ox + oz) * IN, length: Math.abs((ox ? x : z) - edge) + IN });

// `solids` gets the corners of each piece that stops people and shots
export function columns(solids = []) {
  const out = [], cm = (v) => Math.round(v * 100) / 100, mid = (ps) => [0, 1, 2].map((i) => ps.reduce((s, p) => s + p[i], 0) / ps.length);
  const face = (c, kind, pts, from) => { // looks away from `from`
    const n = [0, 0, 0], m = mid(pts); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (let k = 0; k < 3; k++) n[k] += (p[(k + 1) % 3] - q[(k + 1) % 3]) * (p[(k + 2) % 3] + q[(k + 2) % 3]); });
    if (Math.hypot(...n) < 1e-6) return; // the side of a bend that has no height
    out.push({ c, kind, pts: (n.reduce((s, v, k) => s + v * (m[k] - from[k]), 0) < 0 ? [...pts].reverse() : pts).map((p) => p.map(cm)) });
  };
  const tube = (c, a, b) => { const from = mid([...a, ...b]); a.forEach((p, i) => { const j = (i + 1) % a.length; face(c, 'wall', [p, a[j], b[j], b[i]], from); }); };
  // down from `foot` (the corners the column ends with), round a mitred corner and in under the map, with a thin light along both sides
  const elbow = (c, light, spec, place, foot, outline) => {
    const { top, low, end } = bend(spec, place), [x, z, w] = place, [ox] = spec.out, k = ox ? 0 : 2, s = ox + spec.out[1], middle = ox ? x : z;
    const corner = outline(place, 0).map((p) => { const q = [...p]; q[1] = (top + low) / 2 - s * (p[k] - middle); return q; }); // higher on the side of the map
    const tip = corner.map((p) => { const q = [...p]; q[k] = end; return q; });
    tube(c, foot, corner); tube(c, corner, tip); const at = [x, (top + low) / 2, z]; at[k] = end; face(c, 'wall', tip, [at[0] + ox * 9, at[1], at[2] + spec.out[1] * 9]);
    for (const side of [-1, 1]) {
      const line = (a, y) => { const q = [x, y, z]; q[k] = a; q[2 - k] += side * (w / 2 + 0.02); return q; }, y = (top + low) / 2, t = 0.06;
      face(light, 'lit', [line(middle - s * t, y - t), line(end, y - t), line(end, y + t), line(middle + s * t, y + t)], [x, y, z]);
      face(light, 'lit', [line(middle + s * t, y - t), line(middle - s * t, y - t), line(middle - s * t, 0), line(middle + s * t, 0)], [x, y, z]);
    }
  };
  for (const col of CROWN) {
    const foot = square(along(col, 0), 0), six = square(along(col, 6), 6), from = mid([...foot, ...six]);
    tube(ARCH, foot, six); solids.push([...foot, ...six]);
    if (!col.out) { face(ARCH, 'wall', foot, from); continue; }
    const at = along(col, UNDER); tube(ARCH, square(at, UNDER), foot); elbow(ARCH, ARCH, col, at, square(at, UNDER), square);
  }
  for (const col of FEET) { const at = along(col, UNDER), top = square(along(col, 17), 17); tube(SHELF, square(at, UNDER), top); face(SHELF, 'wall', top, [at[0], 0, at[1]]); elbow(SHELF, SHELF, col, at, square(at, UNDER), square); }
  for (const leg of LEGS) elbow(GREY, PALE, leg, leg.at, clipped(leg.at, 0), clipped);
  return out;
}
