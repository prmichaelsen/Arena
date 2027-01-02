// @scry.entry
// id: code.arena-ice-south-ledge~0c913b62
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "bridge", "ledge", "topic:level-design", "level-design"]
// summary: >
//   The ways on top of the ice in the south and east of ArenaCraft's ice level: the southern ledge from the east base's ramp to where bridge 2 comes down, bridge 4,
//   an open arch over the south canyon, and the east crust from there to bridge 3. All 12 m up. Also: ice-south-ledge.js, south shelf, BRIDGE4, seat4, LEDGE,
//   southHigh, hop down into the canyon, ice over the east approach's roof.
// rationale: >
//   Bridge 4 leads nowhere without the ledges at its two ends, so the three are one piece.
// applies: >
//   changing bridge 4, the southern ledge or the east crust, building what goes under or joins them
// seeded_questions:
//   - "Where is bridge 4 of the ice level built?"
//   - "How do you get from the east base to bridge 3 on top of the ice?"
//   - "ice level southern ledge east crust"
// @scry.entry.end
// The sizes are the plan's (ice-plan.js); no rough model showed this part (question 1748). test-ice-south-ledge.js checks it.
import { looking } from './facing.js';
import { smooth } from './canyon-ground.js';
import { archBoxes } from './public/ice-arch.js';
import { CAP } from './ice-ground.js';
import { half, line } from './ice-plan.js';
import { off, slabs } from './public/ice-roof.js';

const TOP = 12, ICE = 0x8ad3ea, WIDE = half('bridge 4, open'), X = line('bridge 4, open')[0][0];
export const LEDGE = line('south shelf').slice(0, 4), EAST = line('east crust'), EAST_LINE = EAST.map((v) => v.slice(0, 2)), RAMP_END = 30; // the east base's ramp is dug wider from z = RAMP_END on
// Bridge 4. The canyon runs under it at a slant, 29 m south for every 27 m east, so each of its sides has the arch's middle where the canyon's is
const [p, q] = line('south canyon').filter(([x]) => x === 30 || x === 57), under4 = (x) => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
export const BRIDGE4 = { x: [X - WIDE, X + WIDE], z: [29, 81], mid: [under4(X - WIDE), under4(X + WIDE)], half: 15.9, from: 1.4, rise: 9.5, top: TOP };

// the ledge as far as the west side of bridge 2's end, the crust from where bridge 3's ledge ends, and the two ends of bridge 4
export const southHigh = [
  ['south shelf', { within: [-30, RAMP_END, 115, 90] }], { pts: [[-18, 85, TOP], [-20.5, 85, TOP]], half: half('south shelf') },
  ['east crust', { within: [38, -23, 60, 34] }],
  { pts: [[X, 85, TOP], [X, 74, TOP]], half: WIDE + 0.3 }, { pts: [[X, 34, TOP], [X, 36, TOP]], half: WIDE + 0.3 },
  { pts: [[50, 5, TOP], [54, 5, TOP]], half: 3 }, // where the crust looks down into the east cleft: without it a row of thin teeth stands there
];
// as at bridge 1 (ice-canyon.js): its ends lie on the ice, and its feet stand on the canyon's floor, clear of the walls. And the ledge is as wide
// as it should be where a bend of the canyon comes up to it, where the wall would lean back into it
export function seat4(x, z, y) {
  const [a, b] = BRIDGE4.x, [c, d] = BRIDGE4.z, far = off(EAST_LINE, x, z) - 3.5;
  if (z > -20 && z < 24 && far > 0 && far < 6 && y > 11.5) y += (TOP - 0.05 + 7 * smooth(0.6, 1.9, far) - y) * smooth(5, 2.6, far); // the ridges beside the crust: even, with no crease to jump up from
  if (x > -15 && x < -7 && z > 74 && z < 82) y = Math.min(y, TOP - 0.05); // no spike of ice between the canyon and bridge 2's end
  if (x > -18 && x < 72 && Math.abs(z - 85) < 3.8) y = Math.max(y, TOP - 0.05);
  if (x > a - 2.1 && x < b + 2.1 && Math.abs(z - under4(Math.max(a, Math.min(b, x)))) < BRIDGE4.half + 2.6) return Math.min(y, 0); // two metres wider than the bridge, or people get wedged between a foot's side and the wall
  return y > 9 && x > a - 1.3 && x < b + 1.3 && z > c - 1.3 && z < d + 1.3 ? Math.min(y, TOP - 0.04) : y;
}

// Where the approach and crouch tunnel 2 run under the crust, the ground beside their roofs leaves a dark slit. This lies over it, as on the west crust (ice-west-crust.js)
const DECK = { add: [{ pts: [[49.3, -19.5], [50, -12], [50, 12.5]], half: 3.9 }], y0: 11, y1: TOP + 0.04, row: 1, cell: 1.25, hide: 'under' };
// The labyrinth's roof in the south ends in a corner with the ridge beside the ledge, from which people could jump up. This closes the corner
const CORNER = { add: [{ pts: [[10.5, 77.7], [20, 77.7]], half: 2.6 }], y0: 0, y1: 17.4, row: 1, hide: 'under' };

export function southLedge({ on }) {
  const top = (x, z, up = 0.02) => [x, TOP + up, z]; // not on(): the east approach and crouch tunnel 2 run under the crust
  const ways = [
    [on(107.5, 30), on(106.6, 41), top(105, 49), top(89, 66.5), top(72, 84.6), top(58, 85), top(X, 84), top(28, 85), top(13, 85), top(-2, 85), top(-18, 85)], // the ledge
    [top(X, 84), top(X, 76), top(X, 55), top(X, 36), top(47, 24), top(50, 13), top(50, 0), top(50, -12), top(49, -24)],                         // bridge 4, and the crust to bridge 3
  ];
  const hops = [[top(-2, 82.4), [-2, 0.02, 75]], [top(57, 82.4), [57, 0.02, 75]], [top(53, 5), [60, 0.02, 7]]]; // down into the canyon at two of its bends, and off the crust into the east cleft
  const spawns = [[105.5, 50.4, 10], [66.5, 86.5, 58], [62, 85], [37.5, 85, -36], [4, 85], [47.5, 29.5, 123], [53, -2.5, 158]].map(([x, z, look]) => looking(top(x, z, 0.05), look));
  const items = [{ p: top(X, 55), hp: 100, wait: 30000 }, { p: top(89, 66.5), hp: 50, wait: 15000 }, { p: top(13, 85), hp: 50, wait: 15000 }]; // on the crust lies the Energy Laser (ice-items.js)
  // the roof of the east base's approach is flat and could be leapt to from the crust. This closes what ice-cavern.js leaves open over it
  const roofs = [{ add: [{ pts: [[67, -2.3], [80, -14]], half: 8.8 }], cut: [{ pts: line('east cleft').map((v) => v.slice(0, 2)), half: half('east cleft') + 1.7 }, ...['north canyon', 'south canyon'].map((n) => ({ pts: line(n).map((v) => v.slice(0, 2)), half: half(n) + 1.2 }))], y0: TOP, y1: CAP, row: 1, hide: 'under' },
    // the ice over the approach goes on beside the crust as far as the ridge of the ground runs straight. Where it ended before, in a corner with it, people could jump up
    ...[[44, -15], [56, -10.2]].map(([x, far]) => ({ add: [[far, -7], [7, 12.9]].map(([p, q]) => ({ pts: [[x, p], [x, q]], half: 1.5, butt: true })), y0: TOP, y1: CAP, row: 1, hide: 'under' })), DECK, CORNER];
  return { roofs, boxes: [...archBoxes(BRIDGE4, ICE), ...roofs.flatMap((r) => slabs(r, ICE))], ways, hops, spawns, items, land: { arches: [BRIDGE4] } };
}
