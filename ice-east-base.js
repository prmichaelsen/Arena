// @scry.entry
// id: code.arena-ice-east-base~9ff26668
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "ice-level", "east-base", "topic:level-design", "level-design"]
// summary: >
//   The east base of ArenaCraft's ice level, the first piece built in the game: a round hall in the ice, 25 m across and 6.5 m high, with three
//   ways in and a ramp up to the southern ledge. Gives the ways cut into the ice, the roofs, the cover, the nest's ribs of resin, where
//   people start and the bots' routes, all in the plan's coordinates. Also: hall, collar, roofed approach, flag stand, ramp, resin ribs, no eggs, cover, EAST.
// rationale: >
//   One file for each piece, so that a piece the originator accepts later goes in beside it.
// applies: >
//   changing the east base, adding the next piece of the ice level, looking up where something in the hall stands
// seeded_questions:
//   - "Where is the east base of the ice level built?"
//   - "How wide are the ways into the ice level's hall?"
//   - "ice level piece file example"
// @scry.entry.end
// The sizes are those of agent/design/mocks/ice-level-chunks/east-base/, and every line is the plan's (agent/design/ice-level/plan.mjs); test-ice.js
// compares them. What the plan shows further off is solid ice until the originator has accepted it: the ways end at WEST and SOUTH.
import { smooth } from './canyon-ground.js';
import { slabs } from './public/ice-roof.js';

export const E = [101, -10], HALL = 12.5, HIGH = 6.5, DOOR = 5, TOP = 12; // the flag's place; the hall's half width; the ceiling; the top of the ways in; the top of the ice
export const WEST = 68, SOUTH = 33;
export const NORTH_CANYON = [[32, -71], [64, -40], [90, -32], E], SOUTH_CANYON = [[57, 69], [82, 40], [97, 14], E], APPROACH = [[44, 0], [60, 4], [80, -14], E];
export const RAMP = [[...E, 0], [109, 14, 6], [106, 48, 12]], FOOT = 5; // the floor of the hall goes on for FOOT metres from the flag, then the ramp begins

// metres along the ramp's line from the flag, metres beside it, and how high it is there
export function ramp(x, z) {
  let best = null, run = 0;
  for (let i = 1; i < RAMP.length; i++) {
    const [ax, az, ay] = RAMP[i - 1], [bx, bz, by] = RAMP[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), side = Math.hypot(x - ax - dx * t, z - az - dz * t);
    const s = t * l, y = i === 1 ? by * Math.max(0, s - FOOT) / (l - FOOT) : ay + (by - ay) * t;
    if (!best || side < best.side) best = { along: run + s, side, y };
    run += l;
  }
  return best;
}

// the ground with the ramp on it, for level-ice.js: it is higher than the canyon's edge beside it. Between z 3 and 12 it is filled up to the hall's
// wall on its east side, where there was a notch as narrow as one square of the grid: whoever fell into it did not get out
export function rampUp(x, z, y) {
  const r = ramp(x, z); if (r.along <= 4 || z > SOUTH) return y;
  const fill = x > 106 && z > 1 && z < 14 && r.side < 7 ? smooth(1.5, 3.2, z) : 0;
  const edge = z > 20 && r.side < 7 ? r.y + 0.3 + 9 * smooth(27, 37, z) + 9 * smooth(4.5, 7, r.side) : Infinity; // between ramp and canyon the ice comes up evenly, or its edge is a row of teeth
  return Math.min(edge, y + (r.y - y) * Math.max(smooth(3.6, 2.5, r.side), fill));
}

export function eastBase({ on, SNOW, CYAN }) {
  const hall = { pts: [E], half: HALL }, boxes = [], ICE = 0x8ad3ea;
  const roofs = [ // where two meet they overlap by half a metre, a strip of their boxes, or there would be slits
    { add: [{ pts: [E], half: HALL + 0.5 }], y0: HIGH, y1: TOP },
    { add: [{ pts: [E], half: HALL + 1 }], cut: [{ pts: [E], half: HALL - 0.1 }], y0: DOOR, y1: TOP },   // a collar that hangs lower, and makes the ways in 5 m high
    // where the hall's roof rests on the ice, out of sight: wider than the hall, but for the ways in
    { add: [{ pts: [E], half: HALL + 4 }], cut: [{ pts: [E], half: HALL + 0.4 }, { pts: NORTH_CANYON, half: 11.2 }, { pts: SOUTH_CANYON, half: 11.2 }, { pts: APPROACH, half: 8 }, { pts: RAMP.map(([x, z]) => [x, z]), half: 3.2 }], y0: DOOR, y1: TOP },
    // the middle approach: under the ice up to where it comes out into the north canyon
    { add: [{ pts: [[67, -2.3], [80, -14], E], half: 9 }], cut: [{ pts: [E], half: HALL + 0.4 }, { pts: NORTH_CANYON, half: 11.2 }, { pts: SOUTH_CANYON, half: 11.2 }], y0: DOOR, y1: TOP },
  ];
  for (const r of roofs) boxes.push(...slabs(r, ICE));
  const B = (x, y, z, w, h, d, c, more) => boxes.push({ min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2], c, bare: true, ...more });
  // cover: two blocks of fallen ice. The second stands beside the ramp's foot, not in it
  B(95, 0, -14, 3, 1.8, 1.2, ICE, { ice: 'fallen' }); B(106.4, 0, -6.5, 1.2, 1.4, 3, ICE, { ice: 'fallen' });
  // the flag's stand, two low steps
  B(...[E[0], 0, E[1]], 2.4, 0.25, 2.4, CYAN, { ice: 'stand' }); B(E[0], 0, E[1], 1.6, 0.5, 1.6, CYAN, { ice: 'stand' });
  // the nest's ribs of resin, wherever the hall has a wall. `turn`: which way one faces, for the picture; the box that stops people is not turned
  for (let i = 0; i < 18; i++) { const a = (i + 0.5) * Math.PI / 9, x = E[0] + Math.sin(a) * (HALL + 0.35), z = E[1] + Math.cos(a) * (HALL + 0.35); if (solid(x, z)) B(x, -0.5, z, 1, DOOR + 1, 1, 0x4a3540, { ice: 'rib', turn: a }); }

  const ways = [
    [on(72, -38.5), on(81, -35), on(88.5, -31), on(94, -23), on(98, -17), on(97.4, -10)],         // the north canyon, and in
    [on(85, 28), on(91, 21), on(97, 13), on(98.5, 4), on(99, -5), on(97.4, -10)],                  // the south canyon
    [on(70, -5.5), on(80, -13.5), on(88, -12.5), on(97.4, -10)],                                  // the middle approach
    [on(97.4, -10), on(101, -14), on(104.6, -10), on(101.5, -6), on(97.4, -10)],                  // round the flag
    [on(101.5, -6), on(102.9, -4.4), on(105.4, 3.2), on(107.3, 9), on(109, 14), on(108.2, 22.4), on(107.5, 30)],  // up the ramp to the ledge
    [on(109.9, 0), on(109, -5), on(108.4, -10), on(104.6, -10)],                                  // out of the corner between the ramp and the wall: a bot in it found no way and ran at the ramp's side
  ];
  const spawns = [[95, -6], [107, -13], [97, -18.5], [100, -1], [79, -40], [75, -33], [88, -26], [88, 25], [95, 24], [74, -9]].map(([x, z]) => on(x, z, 0.05)).concat([on(107.7, 28, 0.05), on(108.6, 18, 0.05)]);
  const items = [{ p: on(107.5, 31), hp: 100, wait: 30000 }, { p: on(71, -37), hp: 50, wait: 15000 }, { p: on(84, 29), hp: 50, wait: 15000 }, { p: on(70, -5.5), hp: 50, wait: 15000 }];
  return { roofs, boxes, ways, spawns, items };
  function solid(x, z) { const [u, v] = [(x - E[0]) * 0.18, (z - E[1]) * 0.18]; return on(x + u, z + v)[1] > DOOR; }
}
