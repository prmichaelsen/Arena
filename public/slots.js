// @scry.entry
// id: code.arena-slots~6564501b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:movement", "movement", "crouch-tunnel", "topic:collision", "collision"]
// summary: >
//   Keeps whoever is in a narrow tunnel that runs aslant to the map's grid between its two smooth walls. Boxes cannot be turned, so the walls of such a
//   tunnel are strips, and a body caught on every one of them: it got through at half its pace, in jerks. Also: slots, keepIn(), slanted wall,
//   rotated wall, diagonal tunnel, snagging on box corners, funnel at the mouth.
// rationale: >
//   Somebody crouched leans on a wall all the time in a tunnel that leaves 20 cm on either side.
// applies: >
//   building a narrow tunnel that is not along x or z, somebody who stutters along a slanted wall
// seeded_questions:
//   - "Why does a player stutter along a slanted tunnel made of boxes?"
//   - "How are smooth walls made in a diagonal tunnel?"
//   - "slots level format"
// @scry.entry.end
// A level's `slots`: [{ a, b, wide }, ...]: the floor's middle near either mouth, [x, y, z], and how wide the tunnel is between its walls. Both
// lie far enough in that somebody beside the mouth, in the room, is not beside the line between them. The boxes round it stop shots, and stand back far enough that nobody in the slot touches one.
const MOUTH = 0.7, TALL = 1.2; // over the first metres from a mouth it narrows from half a body more; and how far over the floor it holds

// Moves a body at p, going at v, back between the walls of the slot it is in, if it is in one. `half`: half its width.
export function keepIn(slots, p, v, half) {
  for (const { a, b, wide } of slots) {
    const dx = b[0] - a[0], dz = b[2] - a[2], long = Math.hypot(dx, dz), u = dx / long, w = dz / long, t = (p[0] - a[0]) * u + (p[2] - a[2]) * w;
    if (t <= 0 || t >= long || Math.abs(p[1] - a[1] - (b[1] - a[1]) * t / long) > TALL) continue;
    const side = (p[0] - a[0]) * w - (p[2] - a[2]) * u, room = wide / 2 - half + 0.4 * Math.max(0, 1 - Math.min(t, long - t) / MOUTH);
    if (Math.abs(side) <= room || Math.abs(side) > wide / 2 + 0.1) continue;
    const back = Math.sign(side) * room - side, out = v[0] * w - v[2] * u;
    p[0] += w * back; p[2] -= u * back;
    if (out * side > 0) { v[0] -= w * out; v[2] += u * out; }
  }
}
