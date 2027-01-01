// @scry.entry
// id: code.arena-ice-roof~2fa6e9ff
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:level-design", "level-design", "topic:collision", "collision"]
// summary: >
//   Roofs of ice for ArenaCraft's ice level: a slab between two heights, with an outline made of round ways less other round ways.
//   One outline gives both the boxes that stop people and shots and the picture. Also: ceiling, lintel, collar, outside(), slabs(), land.roofs,
//   covered(), rows of boxes, signed distance.
// rationale: >
//   The ground is one height at each place, so whatever has something over it needs a roof of its own, and its picture has to lie where its boxes are.
// applies: >
//   adding a room, tunnel or roofed way to the ice level, changing the hall's ceiling
// seeded_questions:
//   - "How is a ceiling made on the ice level?"
//   - "ice level roof boxes outline"
// @scry.entry.end
// A roof: { add, cut, y0, y1 }. `add` and `cut` are round ways, { pts: [[x, z], ...], half }: one point makes a disc. It covers what is
// in `add` and not in `cut`, from y0 up to y1. `row`: how deep its boxes are, 0.5 m unless given.
// For the picture alone: `cell`: how fine its outline is drawn, 1.1 m unless given; `hide`: 'top', 'under' or 'both', what nobody can see of it. The server makes its boxes from it, the browser its picture (ice.js).

// metres from a line of points, seen from above; one point is enough
export function off(pts, x, z) {
  let best = Math.hypot(x - pts[0][0], z - pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
// metres outside one way. `butt`: a way of two points with square ends, not round ones. Further off than NEAR it is only roughly right: most places are, and it is asked a million times
const LAP = 0.3; // square ends go on this far, or two that meet would leave a slit
const NEAR = 4, sides = new WeakMap(), side = (w) => { const s = [0, 1].flatMap((k) => { const v = w.pts.map((p) => p[k]); return [Math.min(...v) - w.half, Math.max(...v) + w.half]; }); sides.set(w, s); return s; };
function past(way, x, z) {
  const [x0, x1, z0, z1] = sides.get(way) ?? side(way), away = Math.max(x0 - x, x - x1, z0 - z, z - z1); if (away > NEAR) return away;
  const { pts, half, butt } = way;
  if (!butt) return off(pts, x, z) - half;
  const [[ax, az], [bx, bz]] = pts, l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l, t = (x - ax) * u + (z - az) * v;
  return Math.max(Math.abs((x - ax) * v - (z - az) * u) - half, -t - LAP, t - l - LAP);
}
// metres outside a roof's outline, below 0 under it
const least = (way, x, z) => { const [x0, x1, z0, z1] = sides.get(way) ?? side(way); return Math.max(x0 - x, x - x1, z0 - z, z - z1) - LAP * 2; }; // it is no nearer than this, which is quicker to know
export function outside({ add, cut }, x, z) {
  let d = Infinity; for (const w of add) if (least(w, x, z) < d) d = Math.min(d, past(w, x, z));
  if (cut) for (const w of cut) if (-least(w, x, z) > d) d = Math.max(d, -past(w, x, z));
  return d;
}
// the corners of a box round it: [x0, z0, x1, z1]
export function extent({ add }) {
  const all = add.flatMap(({ pts, half }) => pts.flatMap(([x, z]) => [[x - half, z - half], [x + half, z + half]]));
  return [Math.min, Math.max].flatMap((f) => [0, 1].map((k) => f(...all.map((p) => p[k]))));
}
// the roof over a place, or undefined; the lowest when there are several
const boxed = new WeakMap(), around = (r) => boxed.get(r) ?? (boxed.set(r, extent(r)), boxed.get(r)); // the corners of each, kept
// those of a list that reach into the same square of the map, kept for each list
const SQUARE = 6, maps = new WeakMap(), NONE = [];
export function near(roofs, x, z) {
  let map = maps.get(roofs);
  if (!map) { maps.set(roofs, map = new Map()); for (const r of roofs) { const [x0, z0, x1, z1] = around(r).map((v) => Math.floor(v / SQUARE)); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const k = j * 4096 + i; if (!map.has(k)) map.set(k, []); map.get(k).push(r); } } }
  return map.get(Math.floor(z / SQUARE) * 4096 + Math.floor(x / SQUARE)) ?? NONE;
}
export const covered = (roofs, x, y, z) => (roofs.length > 9 ? near(roofs, x, z) : roofs).filter((r) => { if (r.y0 < y) return false; const [x0, z0, x1, z1] = around(r); return x >= x0 && x <= x1 && z >= z0 && z <= z1 && outside(r, x, z) < 0; }).sort((a, b) => a.y0 - b.y0)[0];

// its boxes: strips ROW metres deep (or the roof's own `row`), each as long as the outline is wide there
export function slabs(roof, colour) {
  const [x0, z0, x1, z1] = extent(roof), ROW = roof.row ?? 0.5, out = [], round = (v) => Math.round(v * 100) / 100;
  for (let z = z0; z < z1 - 0.01; z += ROW) {
    let from = null;
    for (let x = x0; x <= x1 + 0.1; x += 0.1) {
      const on = x <= x1 && outside(roof, x, z + ROW / 2) < 0;
      if (on && from === null) from = x; else if (!on && from !== null) { if (x - from > 0.2) out.push({ min: [round(from), roof.y0, round(z)], max: [round(x), roof.y1, round(z + ROW)], c: colour, bare: true }); from = null; }
    }
  }
  return out;
}
