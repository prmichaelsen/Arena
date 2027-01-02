// @scry.entry
// id: code.arena-slots~6564501b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:movement", "movement", "crouch-tunnel", "topic:collision", "collision"]
// summary: >
//   Keeps whoever is in a narrow tunnel that runs aslant to the map's grid between its two smooth walls. Boxes cannot be turned, so the walls of such a
//   tunnel are strips, and a body caught on every one of them: it got through at half its pace, in jerks. A slot may also say how high its roof is, which
//   looks and shots then meet where it is drawn, and bring a smooth slope of its own to walk on (`bed`), for a tunnel that climbs over another one. Also:
//   slots, keepIn(), slotFloor(), slotRay(), inSlot(), slanted wall, rotated wall, diagonal tunnel, sloped floor without ground, snagging on box corners, funnel at the mouth.
// rationale: >
//   Somebody crouched leans on a wall all the time in a tunnel that leaves 20 cm on either side.
// applies: >
//   building a narrow tunnel that is not along x or z, somebody who stutters along a slanted wall, a sloped floor where the ground is needed further down
// seeded_questions:
//   - "Why does a player stutter along a slanted tunnel made of boxes?"
//   - "How are smooth walls made in a diagonal tunnel?"
//   - "How can a tunnel climb over another tunnel, when the ground has one height at each place?"
//   - "slots level format"
// @scry.entry.end
// A level's `slots`: [{ a, b, wide }, ...]: the floor's middle near either mouth, [x, y, z], and how wide the tunnel is between its walls. Both
// lie far enough in that somebody beside the mouth, in the room, is not beside the line between them. The boxes round it stop shots, and stand back far enough that nobody in the slot touches one.
// `walls`: [[from, to], [from, to]]: where the wall on either side begins and ends, in metres along the slot from a, first the one on the left of who goes from a to b. Without it
// both are as long as the slot. In a mouth that is cut aslant one begins before the other.
// With `high`, how high the roof is over the floor, looks and shots end at the walls and the roof as they are drawn, not at the strips behind them. With `bed: true` the slot's own
// floor is walked on as well, smooth from a to b: the boxes under it are steps, which nobody crouched could climb, and lie lower than it all along.
// `ends`: [metres, metres] from a and from b out to the tunnel's mouths, for a tunnel with a low roof that the third-person camera is to keep still in (third.js).
const MOUTH = 0.7, TALL = 1.2; // over the first metres from a mouth it narrows from half a body more; and how far over the floor it holds

// where a place is in a slot: metres along it from a, metres beside its middle, and how high its floor is there
const place = ({ a, b }, x, z) => { const dx = b[0] - a[0], dz = b[2] - a[2], long = Math.hypot(dx, dz), u = dx / long, w = dz / long, t = (x - a[0]) * u + (z - a[2]) * w; return { u, w, long, t, side: (x - a[0]) * w - (z - a[2]) * u, floor: a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, t / long)) }; };

// Moves a body at p, going at v, back between the walls of the slot it is in, if it is in one. `half`: half its width. `tall`: how tall it is.
// True when it stands on the slot's own floor after that.
export function keepIn(slots, p, v, half, tall = 0) {
  let stands = false;
  for (const s of slots) {
    const { u, w, long, t, side, floor } = place(s, p[0], p[2]), { wide, high, bed } = s, [from, to] = s.walls?.[+(side > 0)] ?? [0, long];
    if (Math.abs(p[1] - floor) > TALL || Math.abs(side) > wide / 2 + 0.1) continue;
    const room = wide / 2 - half + (s.walls ? 0.1 : 0.4) * Math.max(0, 1 - Math.min(t - from, to - t) / MOUTH);
    if (t > from && t < to && Math.abs(side) > room) {
      const back = Math.sign(side) * room - side, out = v[0] * w - v[2] * u;
      p[0] += w * back; p[2] -= u * back;
      if (out * side > 0) { v[0] -= w * out; v[2] += u * out; }
    }
    if (!high || t <= 0 || t >= long) continue;
    if (p[1] > floor + high - tall) { p[1] = floor + high - tall; v[1] = Math.min(0, v[1]); } // its roof
    if (bed && p[1] <= floor + 1e-4) { p[1] = floor + 1e-4; if (v[1] <= 0) { v[1] = 0; stands = true; } }
  }
  return stands;
}
// the slot somebody at p is in, with where they are in it, or null
export function inSlot(slots, p) {
  for (const s of slots) { const q = place(s, p[0], p[2]); if (q.t > 0 && q.t < q.long && Math.abs(q.side) < s.wide / 2 + 0.1 && Math.abs(p[1] - q.floor) < TALL) return { slot: s, ...q }; }
  return null;
}
// does a body as tall as that, with its feet at p, stick up through the roof of a slot?
export const lowRoof = (slots, p, tall) => { const q = inSlot(slots, p); return !!q?.slot.high && p[1] > q.floor - 0.3 && p[1] + tall > q.floor + q.slot.high + 0.01; };
// the height of the smooth floor under these feet, or null
export const slotFloor = (slots, p) => { const q = inSlot(slots, p); return q?.slot.bed ? q.floor : null; };

// How far a ray from o along d goes in a slot before it meets its walls or its roof, if that is nearer than `far`. Only for one that begins in there or comes in by a mouth
const UNDER = 0.5; // without a bed the ground is the floor, and this much lower nothing is asked any more
const outOf = ([from, to], t) => t < from || t > to; // no wall there, in a mouth cut aslant
function* met(slots, o, d) {
  for (const s of slots) {
    if (!s.high) continue;
    const { u, w, long, t, side } = place(s, o[0], o[2]), along = d[0] * u + d[2] * w, rise = (s.b[1] - s.a[1]) / long, floor = s.a[1] + rise * t;
    let inn = 0, out = Infinity, by = null, end = null, way = 1; // by: what it comes in through, and leaves through: 't' is a mouth. way: 1 when it leaves towards where that grows
    for (const [k, at, go, lo, hi] of [['t', t, along, 0, long], ['s', side, d[0] * w - d[2] * u, -s.wide / 2, s.wide / 2], ['h', o[1] - floor, d[1] - rise * along, s.bed ? 0 : -UNDER, s.high]]) {
      if (Math.abs(go) < 1e-9) { if (at < lo || at > hi) inn = Infinity; continue; }
      const p = (lo - at) / go, q = (hi - at) / go, first = Math.min(p, q), last = Math.max(p, q);
      if (first > inn) { inn = first; by = k; } if (last < out) { out = last; end = k; way = Math.sign(go); }
    }
    if (inn < out && (!by || by === 't') && end !== 't' && !(end === 'h' && !s.bed && way < 0) && !(end === 's' && s.walls && outOf(s.walls[+(way > 0)], t + along * out))) yield { far: out, end, way, u, w, rise };
  }
}
export function slotRay(slots, o, d, far) { for (const m of met(slots, o, d)) far = Math.min(far, m.far); return far; }
// which way the wall or the roof faces that such a ray meets after `far` metres, or null
export function slotFaces(slots, o, d, far) {
  for (const { far: f, end, way, u, w, rise } of met(slots, o, d)) { if (Math.abs(f - far) > 1e-6) continue; if (end === 's') return [-w * way, 0, u * way]; const l = Math.hypot(1, rise); return [rise * u / l, -1 / l, rise * w / l].map((v) => v * way); }
  return null;
}

// A low tunnel as the third-person camera sees it, which has `ends`, or null where there is none near. p: somebody's feet.
//   k: how far they are in it, 0 to 1: it grows over the last metres in front of a mouth, and is 1 from NEAR before it on: nearer than that its edges are in the camera's way
//   keep(q): q moved into the room a camera has in there. The tunnel is taken to go on past its mouths, so that nothing jumps there
//   in(d): how much the direction d runs along the tunnel, 0 for straight across it and 1 for right along, either way
const BEFORE = 2, NEAR = 1, CLEAR = 0.13; // metres over which it grows; how far the camera stays off the walls
const ease = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); }, hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function lowTunnel(slots, p) {
  let best = null;
  for (const s of slots) {
    if (!s.ends) continue; const q = place(s, p[0], p[2]), deep = Math.min(q.t + s.ends[0], q.long + s.ends[1] - q.t), off = Math.abs(q.side) - s.wide / 2; if (deep < -BEFORE - NEAR || off > 0.8 || Math.abs(p[1] - q.floor) > TALL) continue;
    const k = ease(1 + (deep + NEAR) / BEFORE) * ease(1 - off / 0.8); if (k > (best?.k ?? 0)) best = { k, s, q };
  }
  if (!best) return null;
  const { k, s, q } = best, half = s.wide / 2 - CLEAR, up = (s.b[1] - s.a[1]) / q.long * ease(0.5 + Math.min(q.t, q.long - q.t)), l = Math.hypot(1, up); // `up`: level in front of a mouth, and not all at once
  return { k, keep: (c) => { const { u, w, side, floor } = place(s, c[0], c[2]), go = hold(side, -half, half) - side; return [c[0] + w * go, hold(c[1], floor + CLEAR, floor + s.high - CLEAR), c[2] - u * go]; },
    in: (d) => Math.abs(d[0] * q.u + d[1] * up + d[2] * q.w) / l };
}
