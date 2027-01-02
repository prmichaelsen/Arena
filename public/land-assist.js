// @scry.entry
// id: code.arena-land-assist~f3a982f2
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:movement", "movement", "topic:room-settings", "room-settings", "land-assist", "ledge", "crates"]
// summary: >
//   The room setting Land Assist of ArenaCraft: a jump that comes down a little short of a crate, ledge or walkway still lands on it. Whoever falls against
//   its side with their feet up to RISE (0.5 m) below the top is put on top, and whoever comes down up to REACH (0.3 m) beside its edge is drawn over it
//   on the way down. Never while rising, never for somebody who steers away or flies past to something else. Also: land-assist.js, lift(), draw(), crest(), ledge grab, mantle, edge
//   forgiveness, platform landing support, jump a little short, step-up in the air, rules.landAssist, dials.js landassist, coyote.
// rationale: >
//   In the air a side stopped people dead however little they were short, so long jumps between crates failed by a few centimetres.
// applies: >
//   changing how people land, adding a wall that nobody should get up on (higher than a jump and RISE), a jump that lands or fails unexpectedly, asking why
//   somebody is lifted or drawn onto an edge, keeping people from getting out on top of a level (helpTo)
// seeded_questions:
//   - "How does Land Assist work in ArenaCraft?"
//   - "How high a wall can people get onto with a jump in ArenaCraft?"
//   - "land assist margin ledge crate jump"
// @scry.entry.end
// move() in shared.js calls these for people and bots alike, and not at all in a room that has Land Assist off. `w` is what they need of shared.js.
export const RISE = 0.5; // feet this far below a top still get onto it: about knee height, and a sixth of a jump of 3.1 m
export const REACH = 0.3; // this far beside an edge still counts: less than half of a body's width of 0.8 m
export const REST = 0.1; // how far the body lies on it then
export const SOON = 0.6; // metres above a top from which the fall is steered towards it
const THIN = 0.3; // what is thinner than this and has nothing beside it is a bar, and nothing to land on

const meets = (p, b, h, half) => p[0] + half > b.min[0] && p[0] - half < b.max[0] && p[2] + half > b.min[2] && p[2] - half < b.max[2] && p[1] + h > b.min[1] && p[1] < b.max[1];
// Is this box something to land on? Not a rail or a post, and not one marked `slim`, as the floor round a hole that people are to fall into (see across() in shared.js); a thin board is when it goes on beside it at the same height.
const known = new WeakMap();
function wide(b, near) {
  if (b.rail || b.slim) return false;
  if (!known.has(b)) known.set(b, [0, 2].every((a) => b.max[a] - b.min[a] >= THIN || near.some((c) => c !== b && !c.rail && !c.slim && Math.abs(c.max[1] - b.max[1]) < 0.15 && [0, 2].every((i) => c.max[i] > b.min[i] - (i === a ? 0.05 : 0) && c.min[i] < b.max[i] + (i === a ? 0.05 : 0)))));
  return known.get(b);
}

// A fall stopped by something at the side, moving `step` metres along axis a: onto it, if its top is at most RISE above the feet. True when it did.
export function lift(e, a, step, keys, w) {
  if (e.ground || e.v[1] > 0 || !step || keys[a] * step < 0) return false;
  const h = w.tall(e), to = [...e.p]; to[a] += step; let top = -Infinity;
  const near = w.around(to);
  for (const b of near) if (meets(to, b, h, w.HALF)) { if (b.max[1] > e.p[1] + RISE) return false; if (wide(b, near)) top = Math.max(top, b.max[1]); }
  if (top === -Infinity || top > w.most) return false;
  to[1] = top + 1e-4; to[a] = e.p[a] + Math.sign(step) * Math.max(Math.abs(step), REST);
  if (w.blocked([e.p[0], to[1], e.p[2]], h) || w.blocked(to, h)) return false; // no room up there
  e.p = to; e.v[1] = 0; e.ground = true;
  return true;
}

// How high the thing is that a body flying on as it does comes down on by itself, or -Infinity: when that is a wall, or nothing down to DEEP metres below `top`. leaves(q, was): the top of leaves between two heights, or null (leaf-assist.js).
const DEEP = 4;
export function ahead(p, v, top, h, w, leaves) {
  const q = [...p]; let up = v[1];
  for (let t = 0.04; q[1] > top - DEEP; up -= w.gravity * t) {
    const was = q[1]; for (const i of [0, 1, 2]) q[i] += (i === 1 ? up : v[i]) * t;
    let on = w.ground?.over(q[0], q[2]) && w.ground.height(q[0], q[2]) > q[1] ? w.ground.height(q[0], q[2]) : -Infinity;
    for (const b of w.around(q)) if (meets(q, b, h, w.HALF)) on = Math.max(on, b.max[1]);
    if (leaves) on = Math.max(on, leaves(q, was) ?? -Infinity);
    if (on > -Infinity) return on <= was + RISE ? on : -Infinity;
  }
  return -Infinity;
}

// Coming down beside an edge: a little nearer to it with every step of t seconds, so that the feet are over it when they reach its height.
export function draw(e, t, keys, w) {
  const { p, v } = e; if (e.ground || v[1] >= 0) return;
  const near = w.around(p), half = w.HALF; let best = null;
  for (const b of near) {
    const y = p[1] - b.max[1]; if (b.max[1] > w.most || y < 0 || y > SOON || !wide(b, near)) continue;
    const time = (v[1] + Math.sqrt(v[1] ** 2 + 2 * w.gravity * y)) / w.gravity, off = [0, 0, 0]; // until the feet are at its height
    for (const a of [0, 2]) { // how far it would have to be moved to lie REST on it
      const q = p[a] + v[a] * time, under = q + half - b.min[a], past = b.max[a] - (q - half);
      if (under < REST) off[a] = REST - under; else if (past < REST) off[a] = past - REST;
    }
    const far = Math.max(Math.abs(off[0]), Math.abs(off[2]));
    if (far === 0) return; // it lands there by itself
    if (far > REACH + REST || keys[0] * off[0] < -1e-3 || keys[2] * off[2] < -1e-3 || (best && far >= best.far)) continue;
    best = { far, off, time, top: b.max[1] };
  }
  if (!best) return;
  const at = [0, 1, 2].map((i) => p[i] + v[i] * (i === 1 ? 0 : best.time));
  const floor = (b) => b.max[1] > best.top - 1 && b.max[1] <= p[1] && at[0] + half > b.min[0] && at[0] - half < b.max[0] && at[2] + half > b.min[2] && at[2] - half < b.max[2];
  if (near.some(floor) || (w.ground?.over(at[0], at[2]) && w.ground.height(at[0], at[2]) > best.top - 1)) return; // there is a floor no more than a step lower: no need
  if (w.blocked([at[0] + best.off[0], best.top + 1e-4, at[2] + best.off[2]], w.tall(e))) return; // something stands on it there
  if (ahead(p, v, best.top, w.tall(e), w) > best.top - w.rayWorld([at[0], best.top, at[2]], [0, -1, 0]) + 1) return; // they fly past it to something else: leave them to it
  const part = Math.min(1, t / Math.max(best.time, 1e-6));
  for (const a of [0, 2]) w.slide(e, a, best.off[a] * part);
}

// The same for the upper end of ground that is too steep to stand on: whoever falls against it just below the edge comes to stand on the edge.
export function crest(e, keys, w) {
  const { p, v } = e, { ground } = w; if (e.ground || v[1] > 0 || !ground.over(p[0], p[2]) || ground.height(p[0], p[2]) <= p[1]) return;
  const [sx, sz] = ground.slope(p[0], p[2]), rise = Math.hypot(sx, sz); if (!ground.steep(p[0], p[2])) return;
  const x = sx / rise, z = sz / rise; if (keys[0] * x + keys[2] * z < 0 || (v[0] * x + v[2] * z <= 0 && !(keys[0] * x + keys[2] * z > 0))) return;
  for (let d = 0.1; d < 0.5; d += 0.1) {
    const q = [p[0] + x * d, 0, p[2] + z * d]; if (!ground.over(q[0], q[2])) return;
    q[1] = ground.height(q[0], q[2]) + 1e-4; if (q[1] > p[1] + RISE || q[1] > w.most) return;
    if (ground.steep(q[0], q[2])) continue;
    if (ground.steep(q[0] + x / 2, q[2] + z / 2) || w.blocked(q, w.tall(e))) return; // a crease in a wall, not an edge with something behind it
    e.p = q; e.v[1] = 0; e.ground = true; return;
  }
}
