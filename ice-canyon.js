// @scry.entry
// id: code.arena-ice-canyon~3135e522
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "ice-level", "canyon", "bridge", "topic:level-design", "level-design"]
// summary: >
//   The north canyon of ArenaCraft's ice level with bridge 1, the piece of question 1706: six blocks of fallen ice at its bend, the open arch over it, the northern
//   ledge and the start of the west crust on top of the ice, where people start, and the bots' routes, all in the plan's coordinates. Also: north
//   canyon, fallen ice, arch, ledge, north shelf, west crust, BRIDGE, BLOCKS.
// rationale: >
//   One file for each piece of the level that the originator has accepted.
// applies: >
//   changing the north canyon or bridge 1, moving the fallen ice, adding cover to the canyon, adding bridge 4
// seeded_questions:
//   - "Where is bridge 1 of the ice level built?"
//   - "Where do the blocks of fallen ice in the north canyon stand?"
//   - "ice level north canyon piece file"
// @scry.entry.end
// Sizes and places are those of agent/design/mocks/ice-level-chunks/canyon/ (piece1 in its build.py). The canyon itself is dug by level-ice.js, from the plan.
import { looking } from './facing.js';
import { archBoxes, blockBoxes } from './public/ice-arch.js';

const TOP = 12, ICE = 0x8ad3ea;
export const NORTH = [[-88, -38], [-60, -42], [-34, -71], [0, -41], [32, -71], [64, -40], [90, -32]];     // the canyon's middle
export const SHELF = [[-106, -14], [-104, -50], [-76, -85], [27, -85]], CRUST = [[-14, -32], [-36, -12]]; // the ledges on top of the ice
// Bridge 1. The canyon runs under it at a slant, 30 m south for every 34 m east, so each of its sides has the arch's middle where the canyon's is
const under1 = (x) => -41 + 30 * x / 34;
export const BRIDGE = { x: [-18, -10], z: [-78, -30], mid: [under1(-18), under1(-10)], half: 14.5, from: 1.4, rise: 9.5, top: TOP };
// fallen ice, as in the model: there its middle lies 30 cm lower than half its height
export const BLOCKS = [[-34, -62, 5, 4, 3.4, 25, 8], [-29.5, -66, 3, 3, 2, 50, 0], [-2, -47, 6, 3.5, 2.8, -30, 10], [4, -40, 3.5, 3.5, 4.4, 15, -6], [-22, -52, 4, 2.5, 1.8, 70, 0], [-46, -55, 4, 5, 3, 10, 5]]
  .map(([x, z, w, d, h, yaw, tilt]) => ({ x, z, w, d, h: h - 0.3, yaw, tilt }));

// what this piece digs into the top of the ice: the northern ledge up to where bridge 3 is to stand, the start of the west crust, and the ends of bridge 1
export const HIGH1 = [['north shelf', { within: [-120, -95, 27, -34] }], ['west crust', { within: [-40, -33, 0, -26] }], { pts: [[-14, -85, TOP], [-14, -70, TOP]], half: 4.3 }, { pts: [[-14, -38, TOP], [-14, -31, TOP]], half: 4.3 }];
// the bridge's ends lie on the ice, not in it; and its feet stand on the floor, or the slope of the walls would stick out in front of them as a row of teeth
export function seat(x, z, y) {
  const [a, b] = BRIDGE.x, [c, d] = BRIDGE.z;
  if (x > a && x < b && Math.abs(z - under1(x)) < BRIDGE.half + 2.6) return Math.min(y, 0);
  return y > 9 && x > a - 1.3 && x < b + 1.3 && z > c - 1.3 && z < d + 1.3 ? Math.min(y, TOP - 0.04) : y;
}

export function canyon({ on }) {
  const boxes = [...archBoxes(BRIDGE, ICE), ...BLOCKS.flatMap((b) => blockBoxes(b, ICE))], deck = (x, z) => [x, TOP + 0.02, z];
  const ways = [
    [on(-86, -38), on(-68, -41), on(-59, -44), on(-54.5, -51), on(-51, -60), on(-41, -69), on(-35, -74), on(-27, -71), on(-16, -57), on(-6.5, -43.5), on(-0.5, -41.5), on(5, -46.5), on(17, -57), on(23, -69), on(29, -77), on(35, -77), on(42, -67), on(48, -56), on(64, -40), on(72, -38.5)], // along the canyon, clear of the fallen ice and round the head of the stair that comes up at (32, -71)
    [on(-104.9, -35), on(-104, -50), on(-76, -85), on(-45, -85), on(-14, -84), on(5, -85), on(24, -85)],   // the northern ledge
    [on(-14, -84), deck(-14, -75), deck(-14, -53), deck(-14, -33), on(-20.5, -26.5)],            // over bridge 1
  ];
  const spawns = [[-62, -40], [-70.5, -50.5], [-38, -75], [-19.5, -70], [12, -49], [21, -65], [40, -64], [76, -47.5], [-99, -61, -72], [-42, -85], [30.5, -85]].map(([x, z, look]) => looking(on(x, z, 0.05), look));
  const items = [{ p: on(-31, -75), hp: 50, wait: 15000 }, { p: on(40, -71), hp: 50, wait: 15000 }, { p: deck(-14, -53), hp: 100, wait: 30000 }, { p: on(20, -85), hp: 50, wait: 15000 }];
  return { roofs: [], boxes, ways, spawns, items, land: { arches: [BRIDGE], blocks: BLOCKS } };
}
