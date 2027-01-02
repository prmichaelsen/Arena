// @scry.entry
// id: code.arena-ice-climb-tunnel~d877c5cd
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "crouch-tunnel", "topic:level-design", "level-design"]
// summary: >
//   Crouch tunnels 3 and 4 of ArenaCraft's ice level, which climb 12 m from the canyons to the nearest bridges: 3 from the south canyon (X 4, Z 48) to the north end of covered
//   bridge 2, and 4 from the north canyon (X 4, Z -61) to the north end of open bridge 1. Makes their boxes, the smooth slopes, what is dug for them, the line bots crouch along and
//   what the browser draws. Also: climb3, climb4, climbing tunnel, sloped tunnel, tunnel over the labyrinth, bed, SOUTH, NORTH, OPENED, skewed mouth, land.shafts, height advantage.
// rationale: >
//   The originator wanted tunnels that lead to height (question 1917), and one of them has to climb over the labyrinth, where the ground cannot be its floor.
// applies: >
//   changing crouch tunnel 3 or 4, moving a mouth, adding another tunnel that climbs, somebody getting stuck in one, a gap beside one
// seeded_questions:
//   - "Where are crouch tunnels 3 and 4 of the ice level built?"
//   - "How does a crouch tunnel climb over the labyrinth?"
//   - "ice level crouch tunnel up to the bridge"
// @scry.entry.end
// The sizes are those of crouch tunnels 1 and 2 (ice-crouch-tunnel.js), and so is the idea: boxes on both sides and overhead, set back from what people touch, and a slot
// (public/slots.js) for the smooth walls. Both are level in their mouths and climb evenly in between. test-ice-climb-tunnel.js checks them.
//   Tunnel 4, in the north, has the ground for its floor. Tunnel 3, in the south, climbs over the labyrinth, where the ground is 10 m down: its floor is the slot's own (`bed`).
import { HIGH, WIDE } from './ice-crouch-tunnel.js';
import { CAP, TOP } from './ice-ground.js';
import { line } from './ice-plan.js';

const ICE = 0x8ad3ea;
const BACK = 0.4, ROW = 0.5, CELL = 0.75, FILL = 4.4, // how far its boxes stand back from its walls; how deep a wall's are; how wide the floor's and the roof's are; how far the ice beside it reaches
  LOWER = 0.45, HIGHER = 0.45, SILL = 1.5; // on a slope half of a body is over a place further up, and half under a roof further down: so much its floor's boxes lie lower, and its roof's higher, as the slot has the smooth ones. How far its floor goes on in front of a mouth
const r = (v) => Math.round(v * 100) / 100;

// a tunnel of the plan: where its mouths are, which way it runs, and how high its floor is. `face`: the way each mouth's wall runs, [x, z], as a mouth is flush with the wall it is in
const shape = (name, face) => {
  const pts = line(name), [a, b] = [pts[1], pts.at(-2)], long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / long, v = (b[1] - a[1]) / long;
  const skew = face.map(([x, z]) => (x * u + z * v) / (x * v - z * u)); // metres further along for each metre beside the middle
  const flat = skew.map((k) => 0.3 + (WIDE / 2 + BACK) * Math.abs(k)); // level until it has a wall on both sides
  const at = (t, side = 0) => [a[0] + u * t + v * side, a[1] + v * t - u * side], rise = (t) => a[2] + (b[2] - a[2]) * Math.max(0, Math.min(1, (t - flat[0]) / (long - flat[0] - flat[1])));
  const of = (x, z) => { const t = (x - a[0]) * u + (z - a[1]) * v, side = (x - a[0]) * v - (z - a[1]) * u; return { t, side, in: t > skew[0] * side && t < long + skew[1] * side }; };
  return { a, b, long, skew, flat, at, rise, of };
};
const SOUTH = shape('crouch tunnel 3', [[32, -30], [0, 1]]), NORTH = shape('crouch tunnel 4', [[32, -30], [0, 1]]); // the canyon's walls run like this there, and the bridges' ends are square to the map
const along = (s, from, to, deeper = 0) => [from, s.flat[0], s.long - s.flat[1], to].map((t) => [...s.at(t), s.rise(t) - deeper]);

// What is dug: tunnel 4's floor. And where the ground stands higher than tunnel 3, a bed for it, which its own floor lies over
export const climb4Digs = [{ pts: along(NORTH, -2.5, NORTH.long + 3), half: 1.6 }];
export const climb3Digs = [{ pts: along(SOUTH, 2.5, SOUTH.long - 1.2, 0.6), half: 1.6 }];
// the ice that lid() lays over the labyrinth makes way for tunnel 3, a little wider than its boxes stand
export const OPENED = { pts: [SOUTH.at(-0.4), SOUTH.at(SOUTH.long + 0.2)], half: 1.7, butt: true };

function build(s, { bed, face, tops, clip = -Infinity, sides = [] }) {
  const boxes = [], B = (x0, x1, y0, y1, z0, z1) => { if (y1 - y0 > 0.05) boxes.push({ min: [x0, y0, z0].map(r), max: [x1, y1, z1].map(r), c: ICE, bare: true }); };
  const corners = [-1, 1].flatMap((k) => [s.at(s.skew[0] * k * FILL, k * FILL), s.at(s.long + s.skew[1] * k * FILL, k * FILL)]), [x0, x1] = [0, 1].map((i) => (i ? Math.max : Math.min)(...corners.map((c) => c[0]))), [z0, z1] = [0, 1].map((i) => (i ? Math.max : Math.min)(...corners.map((c) => c[1])));
  const top = (t) => (t < tops ? TOP : CAP), open = WIDE / 2 + BACK;
  // the walls: strips from west to east, cut where the ice over them gets higher
  for (let z = z0; z < z1; z += ROW) {
    let from = null, was = null;
    for (let x = x0; x <= x1 + 0.1; x += 0.05) {
      const q = s.of(x, z + ROW / 2), now = x <= x1 && z > clip && q.in && Math.abs(q.side) > open && Math.abs(q.side) < FILL ? `${Math.sign(q.side)} ${top(q.t)}` : null;
      if (now === was) continue; if (was && x - from > 0.1) B(from, x, -1, top(s.of((from + x) / 2, z + ROW / 2).t), z, z + ROW);
      from = x; was = now;
    }
  }
  // the roof, and under tunnel 3 the floor: squares, each clear of the slope between them
  const low = s.rise(0), up = s.rise(s.long), ends = s.long - s.flat[1];
  const squares = (put) => {
    for (let x = x0 - SILL; x < x1 + SILL; x += CELL) for (let z = z0 - SILL; z < z1 + SILL; z += CELL) {
      const qs = [0, 0.5, 1].flatMap((i) => [0, 0.5, 1].map((j) => s.of(x + CELL * i, z + CELL * j))), ts = qs.map((q) => q.t); if (!qs.some((q) => Math.abs(q.side) < open + 0.05)) continue;
      if (z > clip) put(x, z, Math.min(...ts), Math.max(...ts), s.of(x + CELL / 2, z + CELL / 2));
    }
  };
  squares((x, z, t0, t1, m) => {
    if (m.t > s.skew[0] * m.side - CELL / 2 && m.t < s.long + s.skew[1] * m.side + CELL / 2) { const y = s.rise(t1); B(x, x + CELL, y + HIGH + (t1 > s.flat[0] - 0.7 && t0 < ends ? HIGHER : 0), top(m.t), z, z + CELL); }
    if (bed && t0 > -SILL && t1 < s.long + SILL + CELL) B(x, x + CELL, -0.5, t0 > ends + 0.7 ? up : Math.max(low, Math.min(s.rise(t0), up) - LOWER), z, z + CELL);
  });
  const on = (t) => { const [x, z] = s.at(t); return [x, r(s.rise(t) + 0.02), z].map(r); }, [p, q] = [s.flat[0], s.long - s.flat[1]], n = Math.ceil((q - p) / 4), spots = Array.from({ length: n + 1 }, (_, i) => p + (q - p) * i / n);
  // each wall holds from a little way behind its own corner of the mouth, counted from where the slope begins
  const walls = [-1, 1].map((k) => [s.skew[0] * k * WIDE / 2 + 0.1 - p, s.long + s.skew[1] * k * WIDE / 2 - 0.1 - p]);
  const end = (t) => { const [x, z] = s.at(t); return [x, s.rise(t), z]; };
  return { boxes, crawls: [[on(-1.5), ...spots.map(on), on(s.long + 1.5)]],
    slots: [{ a: end(p), b: end(q), wide: WIDE, high: HIGH, bed, walls, ends: s.flat }, // and the level bits in the mouths, where its boxes already lie lower and higher as well
      ...[[-0.4, p], [q, s.long + (bed ? 0.9 : 0.05)]].map(([from, to]) => ({ a: end(from), b: end(to), wide: WIDE, high: HIGH, bed, walls: walls.map(([lo, hi]) => [Math.max(lo + p, from) - from, Math.min(hi + p, to) - from]) }))],
    land: { shafts: [{ a: [...s.a], b: [...s.b], flat: s.flat, wide: WIDE, high: HIGH, fill: FILL, face, sides, skew: s.skew, tops: [[tops, TOP], [Infinity, CAP]], floor: bed }] } };
}
export const climb3 = () => build(SOUTH, { bed: true, face: [[1.7, 1.7], [1.7, 1.7]], tops: 0 });
// Tunnel 4 comes out at the corner of the bridge and the northern ledge, whose edge is at z = LEDGE. Towards it the ice beside the mouth ends there, with a side of its own
const LEDGE = -80.3, [X, Z] = NORTH.b, near = (Z - LEDGE) / (NORTH.at(0, 1)[1] - NORTH.at(0, 0)[1] + NORTH.skew[1] * (NORTH.at(1)[1] - NORTH.at(0)[1]));
export const climb4 = () => build(NORTH, { bed: false, face: [[FILL, FILL], [near, FILL]], tops: NORTH.long * 0.5, clip: LEDGE, sides: [{ from: [X, LEDGE], to: [X + 2.7, LEDGE], y0: 11, y1: CAP }] });
