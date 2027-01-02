// @scry.entry
// id: code.arena-forest-wall~396ead38
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:map-boundary", "map-boundary", "topic:rocket-jump", "rocket-jump", "wall"]
// summary: >
//   The edge of ArenaCraft's Mirewood, from the inside out: a wall 4 m wide that only a rocket jump or the like gets people onto, 12 m of trees that stand too close
//   and too high to get through or over, and the death bog outside. Gives the solids and how high the wall is at each place. Also: forest-wall.js, edgeOf(), WALL,
//   BAND, TREETOP, map boundary, top of the wall, 4.3 m above whatever is near, jump height, edge bank.
// rationale: >
//   The originator wants people to get up onto the wall round the forest by rocket jump, and no further.
// applies: >
//   changing how high Mirewood's wall is, moving the edge of the forest, people who get over the trees, people who walk or jump onto the wall
// seeded_questions:
//   - "How high is the wall round Mirewood?"
//   - "What stops people from leaving Mirewood?"
//   - "mirewood edge wall rocket jump height"
// @scry.entry.end
// The wall follows the ground: it is OVER higher than anything one can stand on within reach of it. Its steps are low enough to run along.
export const EDGE = 66, WALL = 4, BAND = 12, TREETOP = 150; // metres: from the middle to the wall, how wide the wall is, how deep the trees behind it are, and how high they stop people
export const OUT = EDGE + WALL, FAR = OUT + BAND; // where the trees begin, and where the bog does
const OVER = 4.3; // a jump rises 3.1 m, and with Land Assist one still gets onto a ledge half a metre higher
const REACH = 12; // how far off a jump at a run can begin that is at its highest at the wall: 11.3 m. Who hops along the wall gets twice as fast and more, so the wall falls slowly after a hill (STEP)
const STEP = 0.2, PER_SIDE = 30, r2 = (v) => Math.round(v * 100) / 100;

// The stretches of wall, all the way round: [x0, z0, x1, z1]. The corners are stretches too.
const long = 2 * EDGE / PER_SIDE, cut = Array.from({ length: PER_SIDE }, (_, i) => [-EDGE + i * long, -EDGE + (i + 1) * long]);
const PIECES = [[-OUT, -OUT, -EDGE, -EDGE], ...cut.map(([a, b]) => [a, -OUT, b, -EDGE]), [EDGE, -OUT, OUT, -EDGE], ...cut.map(([a, b]) => [EDGE, a, OUT, b]),
  [EDGE, EDGE, OUT, OUT], ...cut.map(([a, b]) => [-b, EDGE, -a, OUT]), [-OUT, EDGE, -EDGE, OUT], ...cut.map(([a, b]) => [-OUT, -b, -EDGE, -a])];

// What stands at the edge. high(x, z): the ground; things: [x, z, half its width, its top] of logs, boulders and the like that one can jump from.
export function wallOf(high, things) {
  const gap = ([x0, z0, x1, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), need = PIECES.map(() => -Infinity);
  const raise = (x, z, y, wide = 0) => PIECES.forEach((p, i) => { if (gap(p, x, z) < REACH + wide) need[i] = Math.max(need[i], y + OVER); });
  for (let x = -EDGE; x <= EDGE; x += 2) for (let z = -EDGE; z <= EDGE; z += 2) if (Math.max(Math.abs(x), Math.abs(z)) > EDGE - REACH) raise(x, z, high(x, z));
  for (const [x, z, w, y] of things) raise(x, z, y, w);
  const n = PIECES.length, tops = need.map((_, i) => r2(Math.max(...need.map((y, j) => { const d = Math.abs(i - j); return y - STEP * Math.min(d, n - d); })))); // never more than STEP between two
  return PIECES.map((p, i) => [...p.map(r2), tops[i]]);
}
// the trees as one solid, in four pieces
export const band = [[-FAR, -FAR, FAR, -OUT], [-FAR, OUT, FAR, FAR], [-FAR, -OUT, -OUT, OUT], [OUT, -OUT, FAR, OUT]];
