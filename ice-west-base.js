// @scry.entry
// id: code.arena-ice-west-base~91280433
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "ice-level", "west-base", "topic:level-design", "level-design"]
// summary: >
//   The west base of ArenaCraft's ice level: a shelf 6 m up under the open sky, 19 m across, with the flag in its middle, ramps down into both canyons and the
//   roofed middle approach, and a climb to the northern ledge. Gives its floor, the approach's sloping roof, two low walls and two blocks of ice, where people
//   start and the bots' routes, all in the plan's coordinates. Also: shelf, ramps, climb, ledge, flag stand, low walls, stepped ceiling, WEST BASE, magenta base.
// rationale: >
//   One file for each piece of the level that the originator has accepted (this one: question 1711).
// applies: >
//   changing the west base, its ramps or its cover, changing the roof of the west approach, making a ceiling that follows a slope
// seeded_questions:
//   - "Where is the west base of the ice level built?"
//   - "How does the roof of the west approach follow the slope?"
//   - "ice level west base piece file"
// @scry.entry.end
// Sizes and places are those of agent/design/mocks/ice-level-chunks/west-base/ (piece6 in its build.py). Neighbours go on where this ends: the canyons at the
// foot of its ramps, ice-canyon.js with the northern ledge at z = -34, and the cavern's approach at (-52, 2).
import { blockBoxes } from './public/ice-arch.js';
import { off, slabs } from './public/ice-roof.js';

export const W = [-98, 10], HIGH = 6, SHELF = 11, LEVEL = 9.5, ROOM = 5, TOP = 12; // the flag's place; how high the shelf lies; its half width up to the walls; where the ramps begin; the approach's height; the top of the ice
const WALL = 1.1, ICE = 0x8ad3ea, MAGENTA = 0xe23fa6; // the ice begins this far behind a way's edge (SHY in level-ice.js)
// a way from the flag, level until LEVEL metres from it: [x, z, y]
const from = (...pts) => { const [x, z] = pts[0], k = LEVEL / Math.hypot(x - W[0], z - W[1]); return [[...W, HIGH], [W[0] + (x - W[0]) * k, W[1] + (z - W[1]) * k, HIGH], ...pts]; };
export const NORTH = from([-90, -12, 3], [-88, -38, 0]), SOUTH = from([-92, 34, 3], [-80, 50, 0]), APPROACH = from([-78, 6, 3], [-52, 2, 0]), CLIMB = from([-106, -14, 8], [-104, -50, 12]);
export const WIDE = [[NORTH, 10], [SOUTH, 10], [APPROACH, 6]], LEDGE = 3.5; // half widths
const flat = (way) => way.map(([x, z]) => [x, z]), between = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// metres beside a way's middle line, metres along it, and its height there
export function beside(way, x, z) {
  let best = null, run = 0;
  for (let i = 1; i < way.length; i++) {
    const [ax, az, ay] = way[i - 1], dx = way[i][0] - ax, dz = way[i][1] - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), side = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (!best || side < best.side) best = { side, x: ax + dx * t, along: run + t * l, y: ay + (way[i][2] - ay) * t };
    run += l;
  }
  return best;
}
// the floor where the ways are, and how far into the ice a place is. Where two ways run side by side the floor goes over from one to the other
export function floor(x, z) {
  const r = Math.hypot(x - W[0], z - W[1]), at = WIDE.map(([way, half]) => { const b = beside(way, x, z); return { ...b, d: b.side - half, w: Math.max(0, 1 - b.side / half) ** 2 }; });
  const near = at.reduce((a, b) => (b.d < a.d ? b : a)), sum = at.reduce((s, a) => s + a.w, 0);
  const y = sum > 1e-4 ? at.reduce((s, a) => s + a.w * a.y, 0) / sum : near.y;
  return { d: Math.min(r - SHELF, near.d), y: HIGH + (y - HIGH) * between(LEVEL, LEVEL + 2, r) };
}
// what level-ice.js digs, and then the ground as this piece wants it: the shelf and its ramps, and the climb, which stands out of the northern ramp like a ramp of its own
export const digs = [{ pts: [[...W, HIGH]], half: SHELF }, { pts: NORTH, half: 10 }, { pts: SOUTH, half: 10 }, { pts: APPROACH, half: 6 }, { pts: CLIMB, half: LEDGE }];
export function shape(x, z, y) {
  if (x > -52 || z < -52 || z > 34) return y;
  const f = floor(x, z), c = beside(CLIMB, x, z), high = crest(x, z, f.d, c); if (z < -34) return Math.max(y, high);
  if (f.d < WALL) y = f.y;
  if (high) y = high;
  return c.along <= LEVEL ? y : y + (c.y - y) * between(LEDGE + WALL, LEDGE, c.side);
}
// the ice between the climb and the canyon: open at first, then a crest that grows with the way up, and goes on beside the ledge until the canyon has turned away.
// It begins nearer to the canyon than other walls do: the gap is two squares wide, and it would else be a row of spikes
function crest(x, z, d, c) { return d > 0.3 && c.along > LEVEL && x > c.x && x < -90 && c.side > LEDGE ? c.y + 0.4 + (TOP + 3 - c.y) * between(-13, -25, z) : 0; }

// The approach's roof follows its floor down in steps of ice: each begins where the floor is STEP lower than where the last began, so that it is ROOM high or a little more everywhere
const STEP = 0.75, OVER = 9, PAST = [-46, 1.5]; // it goes on a little under the next piece's roof
function ceiling() {
  const cut = [{ pts: [W], half: SHELF + 1.2 }, { pts: flat(NORTH), half: 12 }, { pts: flat(SOUTH), half: 12 }], out = [];
  const line = []; for (let i = 1; i < APPROACH.length; i++) { const [a, b] = [APPROACH[i - 1], APPROACH[i]], n = 40; for (let k = 0; k < n; k++) line.push(a.map((v, c) => v + (b[c] - v) * k / n)); } line.push(APPROACH.at(-1));
  let top = TOP; for (let y = HIGH - STEP; y > -STEP; y -= STEP) {
    const low = Math.max(0.15, y), first = line.findIndex((p) => p[2] <= low + 1e-6), [x, z] = line[first], y0 = Math.round((low + ROOM) * 100) / 100;
    const round = x < APPROACH.at(-2)[0] - 0.1, begin = round ? line.slice(first).find((p) => Math.hypot(p[0] - x, p[1] - z) >= OVER) : line[first]; // before the bend a step's end is round, and reaches back to where it begins
    out.push({ add: [{ pts: [begin.slice(0, 2), PAST], half: OVER, butt: !round }], cut, y0, y1: top }); top = y0;
  }
  return out;
}
export const ROOFS = ceiling();

// two low walls where the view is widest, and two blocks of ice. In the model their middles lie at 6.6, 7.2 and 7 m; `h` is how far they stand out of the shelf
export const COVER = [[-90.5, 3.5, 0.8, 5, 1.25, 30], [-91, 15.5, 0.8, 5, 1.25, -35], [-103, 1.5, 3, 2.5, 2.4, 20], [-102, 18, 2.5, 2.5, 2, 50]].map(([x, z, w, d, h, yaw]) => ({ x, z, w, d, h, yaw, tilt: 0, y: HIGH }));

export function westBase({ on }) {
  const boxes = [...ROOFS.flatMap((r) => slabs(r, ICE)), ...COVER.flatMap((b) => blockBoxes(b, ICE))], [x, z] = W;
  for (const [w, h] of [[2.4, 0.25], [1.6, 0.5]]) boxes.push({ min: [x - w / 2, HIGH, z - w / 2], max: [x + w / 2, HIGH + h, z + w / 2], c: MAGENTA, bare: true, ice: 'stand' }); // the flag's stand, two low steps
  const gate = on(-94.4, 9.3);
  const ways = [
    [gate, on(-95, 1), on(-91.5, -8), on(-90, -14), on(-88.6, -28), on(-87, -36), on(-78, -39.5), on(-68, -41)],   // down into the north canyon
    [gate, on(-96, 19), on(-94, 26), on(-92, 34), on(-86, 42)],                                                     // the south canyon
    [gate, on(-87, 8), on(-78, 6), on(-65, 4), on(-53, 2.2)],                                                       // the middle approach, between the two low walls
    [gate, on(-98, 13.6), on(-101.6, 10), on(-98, 6.4), gate],                                                      // round the flag
    [on(-98, 6.4), on(-100.3, 1.6), on(-103.4, -6), on(-106, -14), on(-105.3, -26), on(-104.9, -35)],                // up to the northern ledge, past the block
  ];
  const spawns = [[-101, 14], [-94, 14], [-104, 8], [-95, 4], [-93, -10], [-86, -16], [-90, -28], [-97, 27], [-88, 31], [-78, 4], [-105.5, -20], [-104, 13]].map(([a, b]) => on(a, b, 0.05));
  const items = [{ p: on(-105.2, -28), hp: 100, wait: 30000 }, { p: on(-84, -32), hp: 50, wait: 15000 }, { p: on(-96, 32), hp: 50, wait: 15000 }, { p: on(-66, 4), hp: 50, wait: 15000 }];
  return { roofs: ROOFS, boxes, ways, spawns, items, land: { blocks: COVER } };
}
