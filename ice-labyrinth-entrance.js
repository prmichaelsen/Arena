// @scry.entry
// id: code.arena-ice-labyrinth-entrance~d9e360ae
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "ice-level", "labyrinth", "labyrinth-entrance", "topic:level-design", "level-design"]
// summary: >
//   The way into the labyrinth of ArenaCraft's ice level: a ramp 5 m wide from the south canyon's west half down to 10 m below it, the first tunnels, 4 m wide and
//   3.5 m high, and two panes of thin ice, one in the canyon's floor over a shaft and one in a wall between two tunnels. Gives what is dug, the roofs, the panes,
//   the bots' routes and where people start. Also: west mouth, junction, shaft, window, floor pane, MAZE, SHAFT, WINDOW, alcove, west half.
// rationale: >
//   One file for each piece, so that a piece the originator accepts later goes in beside it.
// applies: >
//   changing the labyrinth's west half, moving a pane, looking up where a tunnel runs
// seeded_questions:
//   - "Where is the labyrinth of the ice level built?"
//   - "How wide and high are the tunnels under the ice level?"
//   - "Which file holds the labyrinth's west half?"
// @scry.entry.end
// The sizes are those of agent/design/mocks/ice-level-chunks/labyrinth-entrance/, and the lines are the plan's (ice-plan.js); test-ice-labyrinth.js compares them.
// The accepted piece ends at x = -12. From there two tunnels go on along the plan's lines, so that they meet: one to the cavern's lower bridge and one round
// to the chamber. The chamber, the other tunnels, the east mouth and the hole in the canyon's floor are in ice-labyrinth-east.js.
import { looking } from './facing.js';
import { line } from './ice-plan.js';
import { slabs } from './public/ice-roof.js';

export const FLOOR = -10, HEAD = 3.5;
const [first, second, third] = [0, 1, 2].map((n) => line('labyrinth', n));
export const MOUTH = line('west mouth'), MAZE = [
  first.slice(0, 6),                       // from the lower bridge, the north side, round by the ramp's foot, and along the south side to the chamber's place
  second.slice(0, 2),                      // the short cut between the two junctions, under the pane in the canyon's floor
  [second[1], [-20.5, 68, FLOOR]],         // towards the south, as far as the piece goes
  third.slice(0, 2),                       // and back to the north side
];
export const SHAFT = [-29, 42, -25, 48];                                             // the pane in the canyon's floor, and the shaft under it: x, z to x, z
export const WINDOW = { x: [-34.9, -34.4], y: [-9.2, -7.4], z: [48.6, 51.4] };      // the pane in the wall
const sill = [[-38.9, 50, FLOOR], [-29.9, 50, FLOOR]];                               // the gap it stands in, from tunnel to tunnel, at the height of their floor

// dug half a metre narrower to each side than they are to be: the walls lean back from there, and a metre up it is 4 to 5 m
export const labyrinthDigs = [['west mouth'], ...MAZE.map((pts) => ({ pts, half: 1.5 })), { pts: sill, half: 1 }];

export function labyrinthEntrance({ on, lid }) {
  const ICE = 0x8ad3ea, boxes = [], B = (x0, x1, y0, y1, z0, z1, more) => boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], c: ICE, bare: true, ...more });
  const [x0, z0, x1, z1] = SHAFT, mid = (x0 + x1) / 2, E = 1; // the roof leaves a hole that is wider than the shaft, and four blocks line it, as a roof's boxes end in steps
  const cut = [{ pts: [[mid, z0 - E], [mid, z1 + E]], half: (x1 - x0) / 2 + E, butt: true }], top = FLOOR + HEAD;
  const roofs = lid(labyrinthDigs, { head: HEAD, cut });
  for (const r of roofs) boxes.push(...slabs(r, ICE));
  for (const w of [[x0 - E - 1, x0, z0 - E - 1, z1 + E + 1], [x1, x1 + E + 1, z0 - E - 1, z1 + E + 1], [x0, x1, z0 - E - 1, z0], [x0, x1, z1, z1 + E + 1]]) B(w[0], w[1], top + 0.005, 0.004, w[2], w[3], { ice: 'fallen' });
  B(x0, x1, -0.5, 0.002, z0, z1, { pane: true });
  // the wall the window is in, 0.7 m thick, as far as where the tunnels meet, and the north side of the gap, straight from tunnel to tunnel
  const { x: [a, b], y: [lo, hi], z: [n, s] } = WINDOW, W = [a - 0.1, b + 0.1], under = FLOOR - 1, over = top + 0.1;
  B(-37.3, -31.7, under, over, n - 3, n, { ice: 'fallen' }); B(...W, under, over, s, 53.3, { ice: 'fallen' }); B(...W, hi, over, n, s, { ice: 'fallen' }); B(...W, under, lo, n, s, { ice: 'fallen' });
  B(a, b, lo, hi, n, s, { pane: true });

  const low = ([x, z]) => on(x, z), up = ([x, z]) => { const p = on(x, z); return p[1] < -1 ? [x, 0.02, z] : p; }; // on the canyon's floor, whatever runs under it
  const canyon = line('south canyon'), ways = [
    [MOUTH[0], [-63, 45], MOUTH[1]].map(low), ...MAZE.map((pts) => pts.map(low)), [canyon[2], MOUTH[0]].map(up),
    [[-33, 50], [-29.9, 50]].map(low), [[-36.3, 50], [-38.9, 50]].map(low), // out of the corners on both sides of the window
  ];
  const spawns = [[-44, 40, -78], [-34, 57], [-29, 35, -90]].map(([x, z, look]) => looking(on(x, z, 0.05), look));
  const items = [{ p: on(-21, 67.5), hp: 100, wait: 30000 }, { p: on(-33, 36.5), hp: 50, wait: 15000 }];
  return { roofs, boxes, ways, spawns, items };
}
