// @scry.entry
// id: code.arena-forest-wall~396ead38
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:map-boundary", "map-boundary", "topic:rocket-jump", "rocket-jump", "wall"]
// summary: >
//   The edge of ArenaCraft's Mirewood, from the inside out: the bank of old stones, 3 to 7 m high and 3 m deep, which people get onto by rocket jump, 13 m of trees that
//   stand too close and too high to get through or over, and the death bog outside. Gives the solids. How high each stone is comes from public/forest-bank.js. Also:
//   forest-wall.js, wallOf(), BAND, CORNERS, TREETOP, map boundary, top of the wall, various heights, invisible barrier.
// rationale: >
//   The originator wants people to get up onto the stones round the forest by rocket jump, and no further.
// applies: >
//   changing how high Mirewood's wall is, moving the edge of the forest, people who get over the trees, people stuck behind the stones
// seeded_questions:
//   - "How high is the wall round Mirewood?"
//   - "What stops people from leaving Mirewood?"
//   - "mirewood edge wall rocket jump height"
// depends_on: ["code.arena-forest-bank~9572a2b3"]
// @scry.entry.end
import { bank } from './public/forest-bank.js';

export const EDGE = 66, WALL = 3, FAR = 82, TREETOP = 150; // metres: from the middle to the stones, how deep they are, from the middle to the bog outside (the bots' ways are laid out from there, so moving it moves them all), and how high the trees stop people
export const OUT = EDGE + WALL; // where the trees begin
const ROUND = 0.97, CORNER = EDGE + 1, r2 = (v) => Math.round(v * 100) / 100; // a stone's corners are rounded: that much of its width is flat on top; where the trees begin in the corners, where the stones leave gaps that somebody could fall into

// The stones as solids, [x0, z0, x1, z1, top] each. Neighbours overlap, and the higher one counts. high(x, z): the ground
export const wallOf = (high) => bank(EDGE, high).stones.map(({ at: [x, y, z], size: [a, up, c] }) => (Math.abs(z) === EDGE + 1.5
  ? [x - a * ROUND, z < 0 ? -OUT : EDGE, x + a * ROUND, z < 0 ? -EDGE : OUT, y + up] : [x < 0 ? -OUT : EDGE, z - c * ROUND, x < 0 ? -EDGE : OUT, z + c * ROUND, y + up]).map(r2));

// the trees as one solid: four pieces, and one in each corner
export const band = [[-FAR, -FAR, FAR, -OUT], [-FAR, OUT, FAR, FAR], [-FAR, -OUT, -OUT, OUT], [OUT, -OUT, FAR, OUT],
  ...[[-OUT, -OUT], [CORNER, -OUT], [-OUT, CORNER], [CORNER, CORNER]].map(([x, z]) => [x, z, x + OUT - CORNER, z + OUT - CORNER])];
