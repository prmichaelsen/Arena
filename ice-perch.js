// @scry.entry
// id: code.arena-ice-perch~dcf225c3
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "cavern", "topic:level-design", "level-design", "cave"]
// summary: >
//   The small cave in the north canyon's wall of ArenaCraft's ice level, its passage to the right, and the open ledge over the cavern to shoot from. Meltwater
//   stands on the ledge, 30 cm deep: who wades jumps low and slow, so no jump from there reaches a bridge, and a leap from the big bridge still lands on it.
//   Also: perch, firing ledge, balcony, meltwater, bog, wading, one-way leap, thin ice window taken out, pane a, cannot jump to the bridge.
// rationale: >
//   A ledge close enough to be leapt to from the big bridge is close enough to leap off down to the lower one. Distance alone cannot tell the two apart.
// applies: >
//   moving the firing ledge, widening or moving a bridge in the cavern, making a place that can be jumped to and not from
// seeded_questions:
//   - "Why can nobody jump from the ledge in the cavern to a bridge?"
//   - "What is in the place of the window onto the ice bridges?"
//   - "ice level firing ledge cave code"
// @scry.entry.end
// The originator, 2027-01-02: "a little depression that you can walk into, and then when you walk to the right ... you can actually walk out onto a little ledge,
// where you are able to fire, but it's too far to actually jump to the bridge ... But the other direction, the high bridge can jump and land there."
// A running jump carries 22 m on the level and about 34 m down to the lower bridge, which is more than the cavern is wide there. So the ledge lies under meltwater, which is
// a pool like Mirewood's (`bogs` in public/shared.js): bots know those already. test-ice-perch.js tries the leaps both ways.
import { HOLLOW } from './ice-cavern.js';
import { line } from './ice-plan.js';
import { slabs } from './public/ice-roof.js';
import { LIP, THICK } from './public/lips.js';

const DEEP = -0.4, CEILING = 3.1, ICE = 0x8ad3ea;
const FLOOR = DEEP + 0.02, t = THICK / 2;
export const WATER = 0; // whoever stands lower is in it. It is drawn a hand lower, level with the lip's top, so that nobody jumps off the lip with dry feet
const CAVE = { pts: [[1, -31.4], [1, -30.9]], half: 1.9 }, WALK = line('perch').map((p) => p.slice(0, 2)), HALF = 1.4; // from the cave to the ledge's middle
export const LEDGE = { x: [-20, -15.6], z: [-24.2, -17.2] };
const SEEN = { pts: HOLLOW.pts, half: HOLLOW.half + 0.9 }, CANYON = { pts: line('north canyon').map((p) => p.slice(0, 2)), half: 8.6 }; // where the cavern's wall is at this height; and the canyon, a metre narrower in front of the cave

export const perchDigs = [{ pts: CAVE.pts.map((p) => [...p, 0]), half: CAVE.half }, { pts: line('perch').slice(0, -1), half: HALF },
  { pts: [[-17.8, -24, DEEP], [-17.8, -20.5, DEEP]], half: 1.7 }]; // no spike of ice at the back of the ledge

export function perch({ on, lid }) {
  const boxes = [], B = (x0, x1, y0, y1, z0, z1, more) => boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], c: ICE, bare: true, ice: 'fallen', ...more }), flat = WALK.slice(0, -1);
  const roofs = [
    { add: [{ pts: flat, half: 4.4 }], cut: [CAVE, { pts: [[1, -36], [1, -31]], half: 1.9 }, { pts: WALK, half: HALF }, SEEN, CANYON], y0: -2, y1: CEILING + 0.05, row: 0.5, cell: 0.7, hide: 'both' }, // the walls
    { add: [{ pts: WALK.slice(1, 5), half: HALF + 0.5 }], cut: [SEEN], y0: -2, y1: DEEP - 0.03, row: 1, hide: 'under' }, // and a floor where the ground falls off towards the cavern already
    ...lid([{ pts: flat.map((p) => [...p, 0]), half: 1.6 }], { head: CEILING, over: [], cut: [CANYON] }).map((r) => ({ ...r, row: 2 })),
  ];
  for (const r of roofs) boxes.push(...slabs(r, ICE));
  // the ledge on a foot. Its lip holds who runs or slides, and the water
  const { x: [x0, x1], z: [z0, z1] } = LEDGE, mid = (x0 + x1) / 2;
  B(x0, x1, DEEP - 0.9, FLOOR, z0, z1); B(mid - 1.5, mid + 1.5, DEEP - 2, DEEP - 0.9, z0, z1 - 1.4); B(mid - 1.1, mid + 1.1, DEEP - 3.4, DEEP - 2, z0, z1 - 2.8);

  const pools = [{ x: mid, z: z1 - 2.3, r: 3.9 }]; // wide enough for the ledge's corners
  for (let i = 2; i < WALK.length; i++) { const [a, b] = [WALK[i - 1], WALK[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (let s = 0; s < n; s++) pools.push({ x: a[0] + (b[0] - a[0]) * s / n, z: a[1] + (b[1] - a[1]) * s / n, r: HALF + 0.7 }); }
  const ways = [[on(0, -41), on(1, -34), on(1, -31.3), ...WALK.slice(1, -1).map(([x, z]) => on(x, z)), [mid, FLOOR + 0.02, z1 - 2]]];
  // its ends lie beside the walls and not in the way through the passage
  const lips = [{ y: FLOOR, pts: [[x1 - t, z0 + 0.6], [x1 - t, z1 - t], [x0 + t, z1 - t], [x0 + t, z0 + 0.6]] }];
  return { roofs, boxes, lips, ways, bogs: pools.map((p) => ({ ...p, y: WATER })), melt: [{ y: FLOOR + LIP - 0.02, pts: WALK, half: HALF + 0.6, end: [x0 + t, z0, x1 - t, z1 - t] }] };
}
