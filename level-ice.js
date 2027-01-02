// @scry.entry
// id: code.arena-level-ice~e7d099d8
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "ice-level", "topic:level-design", "level-design", "level-ice"]
// summary: >
//   Ice Caverns, ArenaCraft's ice level, with everything that is on its plan, cut into one block of ice in the plan's coordinates: both bases, both canyons, four bridges
//   and the ledges that join them, the cavern, the labyrinth and four crouch tunnels. Half of it is a glacier, half a nest (public/ice-skin.js, ice-nest-places.js). Its guns are in ice-items.js. Works out the ground as a grid of heights and puts the pieces' boxes, starts and routes together.
//   The vote between matches offers it since 2027-01-02, in every mode but Firefight, which needs nests. Also: level id ice, Ice level, Ice Caverns, Ice Caves, Hive Nest, iceHeight, next piece, no longer unfinished.
// rationale: >
//   The level grows a piece at a time after a yes to each (question 1681), so what is there has to work by itself.
// applies: >
//   adding an accepted piece to the ice level, changing its ground or colours, naming it
// seeded_questions:
//   - "How do I add the next piece to the ice level?"
//   - "Is the ice level in the vote?"
//   - "Which pieces of the ice level are built?"
// @scry.entry.end
// The ice level, as far as it is built: see agent/design/design.arena-ice-level~ab1392ab.md. x runs east, z runs south, metres, as on the plan.
// To add a piece: a file like ice-east-base.js, one import and one line in PIECES. Places the modes use are in flag-places.js, hill-places.js,
// mode-places.js and advance-spots.js. Whatever has no yes yet is a plain way in the ice, or solid ice.
//   make(k): { roofs, boxes, ways, hops, exits, crawls, slots, lips, bogs, melt, spawns, items, land }, any of them left out. k: on(x, z, up) is a place on the ground as it will be walked on, where
//     a way runs under another on the lower one; lid(list, { head, cut }) closes a way that runs under something (ice-ground.js).
//     `land` is for the browser: its lists are joined with the other pieces' (ice.js).
//   Nothing that only one mode needs is built here: the plates under the flags (`land.plates`) are drawn by public/flag.js, in Capture the Flag alone.
//   digs: what it opens, see ice-ground.js.    shape(x, z, y): the last word on the ground's height, to raise or press it.
import { line } from './ice-plan.js';
import { TOP, digs, height, lid } from './ice-ground.js';
import { bridge3, bridge3Digs, bridge3High, level3 } from './ice-bridge-3.js';
import { HOLLOW, cavern, cavernDigs, chasm, even } from './ice-cavern.js';
import { eastBase, rampUp } from './ice-east-base.js';
import { digs as westDigs, shape as westShape, westBase } from './ice-west-base.js';
import { HIGH1, canyon, seat } from './ice-canyon.js';
import { labyrinthDigs, labyrinthEntrance } from './ice-labyrinth-entrance.js';
import { crouchTunnel1, crouchTunnel2 } from './ice-crouch-tunnel.js';
import { OPENED, climb3, climb3Digs, climb4, climb4Digs } from './ice-climb-tunnel.js';
import { bridge2Digs, bridge2High, brink, westCrust } from './ice-west-crust.js';
import { eastDigs, labyrinthEast } from './ice-labyrinth-east.js';
import { perch, perchDigs } from './ice-perch.js';
import { seat4, southHigh, southLedge } from './ice-south-ledge.js';
import { nestPlaces } from './ice-nest-places.js';
import { nestSolids } from './ice-nest-solid.js';
import { guns } from './ice-items.js';

const ROUND = { '30,40': [[30, 44.6]], '82,40': [[77.5, 51.5], [86, 38]] }; // where the south canyon's middle is no place to run: past the hole and the head of the east ramp (ice-labyrinth-east.js)
const line3 = (name) => line(name).slice(1, -1), bare = ({ on }) => { // the ways without a piece of their own: routes along them, and a few places to start
  const top = (x, z, up) => { const p = on(x, z, up); return p[1] < -1 ? [x, up ?? 0.02, z] : p; }, along = (pts) => pts.map(([x, z]) => top(x, z)); // a way in the open lies on the canyon's floor, also where a tunnel runs under it
  return { ways: [along(line3('south canyon').flatMap(([x, z]) => ROUND[`${x},${z}`] ?? [[x, z]])), along(line('west cleft')), along(line('east cleft')), along([...line('west approach').slice(1, -1), [-29, 0]]), along([[41, 0], ...line('east approach').slice(1, -1).reverse()])],
    spawns: [[-2, 69], [20, 49.5], [-38.5, 54], [56, 67], [-66, 67], [-61.5, -0.5], [66, 5]].map(([x, z]) => top(x, z, 0.05)) };
};
const PIECES = [
  { make: bare },
  { make: westBase, digs: westDigs, shape: westShape },
  { make: eastBase, digs: [{ pts: [[101, -10, 0]], half: 12.5 }], shape: rampUp },
  { make: canyon, digs: HIGH1, shape: seat },
  { make: labyrinthEntrance, digs: labyrinthDigs },
  { make: labyrinthEast, digs: eastDigs },
  { make: crouchTunnel1, digs: ['crouch tunnel 1'] },
  { make: cavern, digs: cavernDigs, shape: even },
  { make: perch, digs: perchDigs },
  { make: bridge3, digs: bridge3Digs, shape: level3 },
  { make: westCrust, digs: bridge2Digs, shape: brink },
  { make: crouchTunnel2, digs: ['crouch tunnel 2'] },
  { make: climb3, digs: climb3Digs },
  { make: climb4, digs: climb4Digs },
  { make: southLedge, digs: southHigh, shape: seat4 },
  { make: nestPlaces },
  { make: guns },
];
// what is open to the sky, or dug for the pieces to roof over, so that every piece can be reached
const OPEN = ['north canyon', 'south canyon', 'west approach', 'east approach', 'west cleft', 'east cleft'];
const HIGH = [...HIGH1, ...bridge3High, ...bridge2High, ...southHigh];

const STEP = 1.25, GRID = { x: -120, z: -93.75, w: 195, d: 151 };
// Past the edge the top of the ice goes on for ever, flat and FLAT high, so its last metres come to that height. Who rocket jumps out may walk there, until the blizzard (public/storm.js)
export const FLAT = 18.5, EDGE = { min: [GRID.x, GRID.z], max: [GRID.x + (GRID.w - 1) * STEP, GRID.z + (GRID.d - 1) * STEP] };
const evened = (x, z, y) => { const k = Math.min(x - EDGE.min[0], EDGE.max[0] - x, z - EDGE.min[1], EDGE.max[1] - z) / (3 * STEP); return k >= 1 ? y : FLAT + (y - FLAT) * Math.max(0, k); };
export const storm = { ...EDGE, from: 15, deep: 25, colour: 0xa6b6c2, high: 32, blind: 14 };
const DUG = digs([...OPEN, ...PIECES.flatMap((p) => p.digs ?? [])]), SHAPES = [...PIECES.flatMap((p) => p.shape ?? []), evened];
export const iceHeight = (x, z) => height(DUG, SHAPES, x, z);

let made = null; // the ground takes a third of a second, and a test asks for the level often
export function ice() {
  const { x: X, z: Z, w, d } = GRID, step = STEP; made ??= Array.from({ length: w * d }, (_, k) => Math.round(iceHeight(X + (k % w) * step, Z + Math.floor(k / w) * step) * 50) / 50); const h = made;
  const at = (x, z) => { // the ground as it will be walked on: the same two triangles a square as terrain.js
    const u = (x - X) / step, v = (z - Z) / step, i = Math.min(w - 2, Math.max(0, Math.floor(u))), j = Math.min(d - 2, Math.max(0, Math.floor(v))), k = j * w + i, a = u - i, b = v - j;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + w] - h[k]) * b : h[k + w + 1] + (h[k + w] - h[k + w + 1]) * (1 - a) + (h[k + 1] - h[k + w + 1]) * (1 - b);
  };
  const on = (x, z, up = 0.02) => [x, Math.round((at(x, z) + up) * 100) / 100, z];
  const open = digs(OPEN), high = digs(HIGH), all = PIECES.map((p) => p.make({ on, lid: (list, more) => lid(list, { over: open.filter((o) => o.wild), high, ...more, cut: [...more?.cut ?? [], HOLLOW], through: [OPENED] }) })); // no lid hangs into the cavern, nor into crouch tunnel 3
  const join = (k) => all.flatMap((p) => p[k] ?? []), boxes = join('boxes'), land = {};
  for (const p of all) for (const [k, v] of Object.entries(p.land ?? {})) land[k] = [...land[k] ?? [], ...v];
  const ground = { x: X, z: Z, step, w, d, h, endless: true }; boxes.push(...nestSolids({ ground, land: { ...land, roofs: join('roofs') }, boxes }));
  return { id: 'ice', name: 'Ice Caverns', card: 'card-ice-3.jpg', about: 'Two unlike bases, winding ice canyons with bridges high over them, a cavern with a drop that kills, and a labyrinth under it all.', sky: 0x5f86a0, look: 'ice', chasm, helpTo: TOP + 2.5, // nobody is meant to stand on the ice over the high ways, so Land Assist helps nobody onto it (land-assist.js)
   
    fog: { colour: 0x7f9fb2, near: 110, far: 620 }, storm,
    land: { middle: [0, 0, 0], plates: 2.4, roofs: join('roofs'), ...land, floor: 0xabc0ce, wall: 0x6f9db8, bands: [0x5f8fae, 0x86b4cb, 0x9cc8da, 0x6c9ab4, 0x7fa9c0], sun: [-0.5, 0.72, 0.42], light: 0xfff6ea, shade: 0x8fb2d6, dusk: [0x86a8bb, 0x6797b6, 0x2f5f86] },
    ground, boxes, pads: [], items: join('items'), spawns: join('spawns'), ways: join('ways'), hops: join('hops'), exits: join('exits'), crawls: join('crawls'), slots: join('slots'), lips: join('lips'), bogs: join('bogs'), melt: join('melt') };
}
