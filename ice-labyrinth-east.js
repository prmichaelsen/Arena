// @scry.entry
// id: code.arena-ice-labyrinth-east~be2ead62
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "ice-level", "labyrinth", "chamber", "topic:level-design", "level-design"]
// summary: >
//   The east half of the labyrinth under ArenaCraft's ice level: its tunnels, 4 m wide and 3.5 m high, the round chamber 12 m wide in the middle, the ramp of the
//   east mouth, the hole in the canyon's floor that leads down only, and a pane of thin ice over a tunnel. Gives what is dug, the roofs, the bots' routes and
//   starts, and the nest's resin and veins. Also: TUNNELS, CHAMBER, EAST_MOUTH, HOLE, PANE, collar, hop, pane c, ribs, cover.
// rationale: >
//   One file for each piece of the level.
// applies: >
//   changing the labyrinth's east half, putting a circle or a bomb site in the chamber, moving the hole or pane c
// seeded_questions:
//   - "Where is the labyrinth's chamber on the ice level?"
//   - "How do people and bots get down the hole in the canyon's floor?"
//   - "ice level labyrinth east half code"
// @scry.entry.end
// Places and sizes are the plan's (ice-plan.js); test-ice-labyrinth-east.js compares them. The west half is ice-labyrinth-entrance.js, whose roofs these join.
import { looking } from './facing.js';
import { line } from './ice-plan.js';
import { slabs } from './public/ice-roof.js';
import { FLOOR, HEAD, MAZE } from './ice-labyrinth-entrance.js';

const [first, second, third] = [0, 1, 2].map((n) => line('labyrinth', n));
export const TUNNELS = [
  first.slice(5),                                 // from the chamber to the south-east junction, under the pane, past the hole, and back to the lower bridge's door
  [[-20.5, 68, FLOOR], ...second.slice(2)],       // where the west half stops, along the south, and by the foot of the east ramp to the hole
  third.slice(1),                                 // from the chamber to the south side
];
export const EAST_MOUTH = line('east mouth');
export const CHAMBER = { x: first[5][0], z: first[5][1], r: 6 };
const [above, below] = line('hole');
const RIBS = [51.5, 97, 116, 166, 189, 212, 235, 258, 311, 329, 347, 5]; // the chamber's, in degrees from the south, turning east
export const HOLE = { x: above[0], z: above[1], r: 2 };
export const PANE = [28, 45, 32, 50];             // in the canyon's floor, and the shaft under it: x, z to x, z

// dug narrower than they are to be, as in the west half
const ROUND = [[CHAMBER.x - 0.1, CHAMBER.z, FLOOR], [CHAMBER.x + 0.1, CHAMBER.z, FLOOR]], LANDING = [[HOLE.x, HOLE.z, FLOOR], below];
export const eastDigs = [['east mouth'], ...TUNNELS.map((pts) => ({ pts, half: 1.5 })), { pts: ROUND, half: CHAMBER.r }, { pts: LANDING, half: HOLE.r }];

export function labyrinthEast({ on, lid }) {
  const ICE = 0x8ad3ea, RESIN = 0x7d5a68, top = FLOOR + HEAD, boxes = [], B = (x0, x1, y0, y1, z0, z1, more) => boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], c: ICE, bare: true, ...more });
  const [x0, z0, x1, z1] = PANE, mid = (x0 + x1) / 2, E = 1, hole = [[HOLE.x, HOLE.z]], shaft = { pts: [[mid, z0 + 0.3], [mid, z1 - 0.3]], half: (x1 - x0) / 2, butt: true }; // square ends go on 0.3 m further (ice-roof.js)
  // The roof leaves out more than the hole and the shaft, as its boxes end in steps, and finer pieces line both. It also leaves out what the west half's roofs cover
  const cut = [{ pts: hole, half: HOLE.r + 1 }, { pts: [[mid, z0 - E], [mid, z1 + E]], half: shaft.half + E, butt: true }, ...MAZE.map((pts) => ({ pts: pts.map((p) => p.slice(0, 2)), half: 1.5 + 3.6 - 0.6 }))];
  const lining = { add: [{ pts: [[mid, z0 - 2], [mid, z1 + 2]], half: shaft.half + E + 1, butt: true }], cut: [{ pts: hole, half: HOLE.r + 1 }, shaft], y0: top + 0.007, y1: 0.004, row: 1, cell: 0.5 };
  const collar = { add: [{ pts: hole, half: HOLE.r + 2.2 }], cut: [{ pts: hole, half: HOLE.r }, shaft], y0: top + 0.005, y1: 0.006, row: 0.5, cell: 0.4 };
  const roofs = [...lid(eastDigs, { head: HEAD, cut }), lining, collar];
  for (const r of roofs) boxes.push(...slabs(r, ICE));
  B(x0, x1, -0.5, 0.002, z0, z1, { pane: true });

  const COVER = [[106, 1, 1.5, 1.8], [212, 1.9, 1.5, 1], [337, 1.9, 1.5, 1]]; // where, and its width, height and depth
  // the chamber: cover beside the ways through it, and ribs of resin wherever it has a wall. Angles are in degrees from the south, turning east
  const spot = (deg, far) => [CHAMBER.x + Math.sin(deg * Math.PI / 180) * far, CHAMBER.z + Math.cos(deg * Math.PI / 180) * far];
  for (const [deg, w, h, d] of COVER) { const [x, z] = spot(deg, 3.6); B(x - w / 2, x + w / 2, FLOOR - 0.6, FLOOR + h, z - d / 2, z + d / 2, { ice: 'fallen' }); }
  for (const deg of RIBS) { const [x, z] = spot(deg, CHAMBER.r + 0.45); B(x - 0.5, x + 0.5, FLOOR - 0.6, top + 0.3, z - 0.5, z + 0.5, { c: RESIN, ice: 'rib', turn: deg * Math.PI / 180 }); }

  // Whoever walks off an edge with a floor within 6 m ahead is carried over the gap (across() in shared.js), and would run over the hole as if it were not there.
  // `slim` takes a box out of that
  for (const b of boxes) if (Math.abs(b.max[1]) < 0.1 && Math.hypot(Math.max(b.min[0] - HOLE.x, HOLE.x - b.max[0], 0), Math.max(b.min[2] - HOLE.z, HOLE.z - b.max[2], 0)) < HOLE.r + 7) b.slim = true;

  const low = ([x, z]) => on(x, z), flat = (x, z) => [x, 0.02, z], landing = on(HOLE.x, HOLE.z);
  const ways = [
    ...TUNNELS.map((pts) => pts.map(low)), [landing, low(below)],
    [0, 60, 120, 180, 240, 300, 360].map((deg) => low(spot(deg, 2.2))),                                       // round the chamber's middle,
    ...COVER.map(([deg]) => [[-46, 2.2], [-38, 4.6], [-20, 5.3], [0, 5.3], [20, 5.3], [38, 4.6], [46, 2.2]].map(([turn, far]) => low(spot(deg + turn, far)))),  // and behind each cover: a bot there saw no way out
    [EAST_MOUTH[0], [64, 45.5], EAST_MOUTH[1]].map(low), [low(EAST_MOUTH[0]), on(86, 38)],                    // the ramp, and from its head to the canyon's way
    [flat(20, 49.4), flat(26.4, 43), flat(25.6, 38.5)], [flat(30, 44.6), flat(33.8, 42.6), flat(34.6, 38.5)],   // round the hole
  ];
  const hops = [flat(26.4, 43), flat(33.8, 42.6)].map((p) => [p, landing]);                                   // down the hole, and never up
  const spawns = [[2.5, 57.2], [23, 63, -20], [12.5, 38, 83], [42, 46]].map(([x, z, look]) => looking(on(x, z, 0.05), look));
  const items = [{ p: on(12, 71.6), hp: 100, wait: 30000 }, { p: on(45.6, 50.4), hp: 50, wait: 15000 }, { p: on(33.6, 37.3), hp: 50, wait: 15000 }];
  return { roofs, boxes, ways, hops, spawns, items, land: { veins: [...veins(on), ...crown(spot)] } };
}

// what grows up between the chamber's ribs and over its ceiling to the middle. Every second one glows
function crown(spot) {
  const top = FLOOR + HEAD - 0.03;
  return RIBS.map((rib, k) => { const deg = rib + 6, bend = (far) => deg + 9 * Math.sin(far * 1.3 + k * 2.1), at = (far, y) => { const [x, z] = spot(bend(far), far); return [x, y, z]; };
    return { pts: [at(6.6, FLOOR - 0.3), at(6.25, FLOOR + 1.2), at(6.1, FLOOR + 2.4), at(5.7, top - 0.15), ...[5, 4, 3, 2].map((far) => at(far, top)), at(1 + (k % 3) * 0.6, top + 0.3)], r: k % 2 ? 0.08 : 0.17, glow: k % 2 === 1, ...(k % 2 === 0 && { post: true }) }; }); // `post`: stops people (ice-nest-solid.js)
}

// the nest's veins along the tunnels' walls, for the picture: on both sides of every leg, out of the ice and back into it. Every third glows
function veins(on) {
  const out = []; let k = 0;
  const wall = (x, z, u, v, y) => { for (let d = 1.2; d < 3.4; d += 0.05) if (on(x + u * d, z + v * d, 0)[1] > y) return d; return null; };
  for (const pts of TUNNELS) for (let i = 1; i < pts.length; i++) for (const s of [-1, 1]) {
    const [a, b] = [pts[i - 1], pts[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / long, v = (b[1] - a[1]) / long, glow = ++k % 3 === 0; let run = [];
    const end = () => { if (run.length > 12) out.push({ pts: run.map(([p, n], j) => p.map((c, q) => c + n[q] * (j % (run.length - 1) ? 0 : 0.8))), r: glow ? 0.09 : 0.14 + 0.08 * Math.abs(Math.sin(k * 5.1)), glow }); run = []; };
    for (let t = 1; t < long; t += 0.6) {
      const x = a[0] + u * t, z = a[1] + v * t, y = FLOOR + 1.7 + 1.2 * Math.sin(t * 0.34 + k * 1.9) + 0.3 * Math.sin(t * 0.9 + k), d = wall(x, z, -v * s, u * s, y);
      if (d === null || Math.hypot(x - CHAMBER.x, z - CHAMBER.z) < CHAMBER.r + 1) end(); else run.push([[x - v * s * (d + 0.06), y, z + u * s * (d + 0.06)], [-v * s, 0, u * s]]);
    }
    end();
  }
  return out;
}
