// @scry.entry
// id: code.arena-ice-shaft-look~878fe3f3
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "ice-level", "crouch-tunnel", "topic:three-js", "three-js"]
// summary: >
//   Draws the climbing crouch tunnels of ArenaCraft's ice level: walls, roof and, where the ground is not its floor, the floor, and the ice round each mouth, which may be cut aslant
//   so that it lies flush in its wall. Also: shaft(), inShaft(), land.shafts, skew, sloped tunnel look, ice-climb-tunnel.js.
// rationale: >
//   burrow() (ice-burrow.js) cuts its mouths square to the map and leaves the floor to the ground.
// applies: >
//   changing how a climbing tunnel looks, a slit or a hole in one, light in a low tunnel
// seeded_questions:
//   - "What draws crouch tunnels 3 and 4?"
//   - "land.shafts picture"
// @scry.entry.end
// A shaft: { a, b, flat, wide, high, fill, face, skew, tops, floor }: [x, z, y] of the floor's middle in either mouth, metres it is level behind each, its sizes, how far the ice
// on the left and on the right of each mouth is drawn, how much further along the wall of a mouth runs for each metre beside the middle, how high the ice over it stands up to where, and whether its floor is
// drawn too, or is the ground's. `sides`: more of its ice that is seen, each { from, to, y0, y1 }, an upright piece that faces left of the way from one to the other. From ice-climb-tunnel.js. Returns { inner, outer }, each { pos, nor } as in ice-pieces.js: what is seen in there, and the ice round its mouths.
import { plane, sheet } from './ice-pieces.js';

const DEEP = 0.5; // its walls go on this far under the floor

const lay = ({ a, b }) => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / long, v = (b[1] - a[1]) / long; return { long, at: (t, side) => [a[0] + u * t + v * side, a[1] + v * t - u * side], of: (x, z) => ({ t: (x - a[0]) * u + (z - a[1]) * v, side: (x - a[0]) * v - (z - a[1]) * u }) }; };
// Is this place in one, under its roof? For the light on the floor
export const inShaft = (shafts, x, z) => !!shafts?.some((s) => { const { t, side } = lay(s).of(x, z); return Math.abs(side) < s.fill && t > s.skew[0] * side && t < lay(s).long + s.skew[1] * side; });

export function shaft(s) {
  const { a, b, flat, wide, high, face, sides, skew, tops, floor } = s, inner = sheet(), outer = sheet(), { quad } = inner, { long, at } = lay(s), half = wide / 2;
  const rise = (t) => a[2] + (b[2] - a[2]) * Math.max(0, Math.min(1, (t - flat[0]) / (long - flat[0] - flat[1])));
  const p = (t, side, up) => { const [x, z] = at(t, side); return [x, up, z]; }, mouth = (end, side) => (end ? long : 0) + skew[end] * side;
  // along it, in three stretches, each beginning and ending where the mouths are cut
  for (const [from, to] of [[0, 1], [1, 2], [2, 3]]) {
    const t = (i, side) => [mouth(0, side), flat[0], long - flat[1], mouth(1, side)][i], q = (i, side, up) => p(t(i, side), side, rise(t(i, side)) + up);
    plane(quad, q(from, -half, -DEEP), q(from, -half, high), q(to, -half, high), q(to, -half, -DEEP)); // the walls, seen from inside
    plane(quad, q(from, half, high), q(from, half, -DEEP), q(to, half, -DEEP), q(to, half, high));
    plane(quad, q(from, -half, high), q(from, half, high), q(to, half, high), q(to, -half, high), 0.6); // the roof
    if (floor) plane(quad, q(from, half, 0), q(from, -half, 0), q(to, -half, 0), q(to, half, 0), 0.6);
  }
  const top = (t) => tops.find(([end]) => t < end || end === null)[1];
  for (const end of [0, 1]) { // round each mouth, seen from outside
    const y = end ? b[2] : a[2], [left, right] = face[end], Y = top(end ? long : 0), put = (s0, s1, y0, y1) => { const k = end ? [s1, s0] : [s0, s1]; plane(outer.quad, ...[[k[1], y0], [k[0], y0], [k[0], y1], [k[1], y1]].map(([side, up]) => p(mouth(end, side), side, up))); };
    put(-left, -half, y - 1, Y); put(half, right, y - 1, Y); put(-half, half, y + high, Y);
  }
  for (const { from: [x0, z0], to: [x1, z1], y0, y1 } of sides) plane(outer.quad, [x1, y0, z1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z1]);
  return { inner, outer };
}
