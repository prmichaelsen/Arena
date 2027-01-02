// @scry.entry
// id: code.arena-leaf-assist~5b76a3f4
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:movement", "movement", "topic:room-settings", "room-settings", "topic:mirewood", "mirewood", "land-assist", "leaf-landing", "leaf-assist"]
// summary: >
//   Land Assist for Mirewood's bunches of leaves, in an ArenaCraft room that has both Land Assist and Leaf Landing on: whoever falls and moves towards a bunch
//   lands on it with the feet up to RISE (0.5 m) under its top and up to REACH (0.3 m) beside its edge, the margins of crates and ledges. Nobody who rises, falls
//   straight down, moves away from the bunch's middle or steers against it is helped. Also: leaf-assist.js, leafLift(), leafDraw(), TOWARDS, a little below a leaf,
//   leaf edge, leaf patties, question 1808.
// rationale: >
//   Leaves are not boxes, so land-assist.js does not see them, and have no side that stops a body, so here the way somebody moves says whether they want to land.
// applies: >
//   changing how people land on leaves, somebody is put on a bunch they wanted to fall past, or misses one by little
// seeded_questions:
//   - "Does Land Assist work on Mirewood's leaves?"
//   - "How far beside or under a leaf bunch do people still land on it?"
//   - "land assist leaf bunches margins"
// depends_on: ["code.arena-land-assist~f3a982f2", "code.arena-leaf-landing~c14f5f62"]
// @scry.entry.end
// move() in shared.js calls both, after the help for boxes. `tops` are leafTops() of leaf-landing.js, `w` and `keys` are as in land-assist.js.
import { RISE, REACH, REST, SOON, ahead } from './land-assist.js';
import { bunchesAt, leafUnder, topAt } from './leaf-landing.js';

export const TOWARDS = 2; // m/s towards the middle of a bunch: less is not on the way to it. A run is 18

// From (x, z) to a bunch: how far beside its edge that is (below 0: over it), the way to its middle, and the nearest place over it, REST in from the edge.
function way(l, x, z) {
  const dx = l.x - x, dz = l.z - z, r = Math.hypot(dx, dz) || 1e-9, u = dx * l.cos - dz * l.sin, v = dx * l.sin + dz * l.cos, gap = r - r / Math.max(Math.hypot(u / l.a, v / l.b), 1e-9), go = Math.max(0, gap + REST);
  return { gap, nx: dx / r, nz: dz / r, x: x + dx / r * go, z: z + dz / r * go };
}
const wants = (v, keys, to) => v[0] * to.nx + v[2] * to.nz > TOWARDS && keys[0] * to.nx + keys[2] * to.nz > -1e-3;

// A fall that is over a bunch or close beside it, a little under its top, and goes towards its middle: onto it. True when it did.
export function leafLift(tops, e, keys, w) {
  const { p, v } = e; if (e.ground || v[1] > 0) return false;
  let best = null;
  for (const l of bunchesAt(tops, p[0], p[2])) {
    const to = way(l, p[0], p[2]); if (to.gap > REACH || !wants(v, keys, to)) continue;
    const top = topAt(l, to.x, to.z); if (top === null || top < p[1] || top > p[1] + RISE || top > w.most || (best && top <= best[1])) continue;
    best = [to.x, top + 1e-4, to.z];
  }
  if (!best || w.blocked([p[0], best[1], p[2]], w.tall(e)) || w.blocked(best, w.tall(e))) return false; // no room up there
  e.p = best; v[1] = 0; e.ground = true;
  return true;
}

// A fall that will come down close beside a bunch on the way to it: a little nearer with every step of t seconds.
export function leafDraw(tops, e, t, keys, w) {
  const { p, v } = e; if (e.ground || v[1] >= 0) return;
  const till = (y) => (v[1] + Math.sqrt(v[1] ** 2 + 2 * w.gravity * Math.max(0, p[1] - y))) / w.gravity, soon = till(p[1] - SOON); // until the feet are that high
  let best = null;
  for (const l of new Set([...bunchesAt(tops, p[0], p[2]), ...bunchesAt(tops, p[0] + v[0] * soon, p[2] + v[2] * soon)])) {
    if (l.y > p[1] + 1 || l.y < p[1] - SOON - 1) continue;
    let top = l.y, time, at, to; for (let i = 0; i < 2; i++) { time = till(top); at = [p[0] + v[0] * time, top, p[2] + v[2] * time]; to = way(l, at[0], at[2]); top = topAt(l, to.x, to.z) ?? l.y; } // twice, as the top is tilted
    if (top > p[1] || top < p[1] - SOON || top > w.most) continue;
    if (to.gap <= 0) return; // it lands there by itself
    if (to.gap > REACH || !wants(v, keys, to) || (best && to.gap >= best.to.gap)) continue;
    best = { to, at, top, time };
  }
  if (!best) return;
  const { to, at, top, time } = best, h = w.tall(e);
  if (leafUnder(tops, at, top - 1, p[1]) !== null || w.blocked([to.x, top + 1e-4, to.z], h)) return; // leaves no more than a step lower are good enough
  if (ahead(p, v, top, h, w, (q, was) => leafUnder(tops, q, q[1], was)) > top - w.rayWorld([at[0], top, at[2]], [0, -1, 0]) + 1) return; // on their way to something else
  const part = Math.min(1, t / Math.max(time, 1e-6));
  w.slide(e, 0, (to.x - at[0]) * part); w.slide(e, 2, (to.z - at[2]) * part);
}
