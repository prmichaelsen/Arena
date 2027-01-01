// @scry.entry
// id: code.arena-level-ice~e7d099d8
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "ice-level", "topic:level-design", "level-design", "level-ice"]
// summary: >
//   ArenaCraft's ice level as far as it is built: the pieces the originator has accepted, cut into one block of ice, in the coordinates of
//   the plan. Today that is the east base. Works out the ground as a grid of heights and puts the pieces' boxes, starts and routes together.
//   It is `unfinished`, so the vote between matches leaves it out. Also: level id ice, Ice level, Ice Caves, iceHeight, next piece, unfinished level.
// rationale: >
//   The level grows a piece at a time after a yes to each (question 1681), so what is there has to work by itself.
// applies: >
//   adding an accepted piece to the ice level, changing its ground or colours, naming it, finishing it
// seeded_questions:
//   - "How do I add the next piece to the ice level?"
//   - "Why is the ice level not in the vote?"
//   - "Which pieces of the ice level are built?"
// @scry.entry.end
// The ice level, as far as it is built: see agent/design/design.arena-ice-level~ab1392ab.md. x runs east, z runs south, metres, as on the plan.
// To add a piece: a file like ice-east-base.js, its ways in iceHeight(), its boxes and the rest in ice(), and a larger grid. Places the modes
// use are in flag-places.js, hill-places.js, mode-places.js and advance-spots.js. Whatever has no yes yet stays solid ice.
import { noise, smooth } from './canyon-ground.js';
import { off } from './public/ice-roof.js';
import { APPROACH, E, HALL, NORTH_CANYON, RAMP, SOUTH, SOUTH_CANYON, TOP, WEST, eastBase, ramp } from './ice-east-base.js';

const STEP = 1.25, GRID = { x: 57.5, z: -56.25, w: 52, d: 76 }, LEAN = 1.3, SHY = 1.1; // a wall leans back this far on its way up; and begins this far behind the edge, as the grid's squares reach back in front of it
const ROUND = RAMP.map(([x, z]) => [x, z]);

export function iceHeight(x, z) {
  const hall = Math.hypot(x - E[0], z - E[1]) - HALL, clip = Math.max(WEST - x, z - SOUTH);
  const rough = noise(x / 6 + 11, z / 6) * 1.6 * smooth(4, 10, hall) * smooth(1, 5, off(APPROACH, x, z) - 6) * smooth(3, 7, off(ROUND, x, z)); // the canyons' walls wander outward, never in
  const d = Math.min(hall, ...[[NORTH_CANYON, 10 + rough], [SOUTH_CANYON, 10 + rough], [APPROACH, 6]].map(([l, half]) => Math.max(off(l, x, z) - half, clip))); // metres into the ice
  const bump = (noise(x / 7, z / 7 + 60) - 0.5) * 0.5 * smooth(0, 4, hall) * smooth(0, -3, d);
  let y = bump + TOP * Math.max(0, Math.min(1, (d - SHY) / LEAN)) + (3 + 4 * noise(x / 9 + 3, z / 9)) * smooth(2.5, 7, d); // behind the edge it goes on up
  const r = ramp(x, z); if (r.along > 4 && z <= SOUTH) y += (r.y - y) * smooth(3.6, 2.5, r.side);
  return y;
}

export function ice() {
  const { x: X, z: Z, w, d } = GRID, h = [], step = STEP;
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) h.push(Math.round(iceHeight(X + i * step, Z + j * step) * 50) / 50);
  const at = (x, z) => { // the ground as it will be walked on: the same two triangles a square as terrain.js
    const u = (x - X) / step, v = (z - Z) / step, i = Math.min(w - 2, Math.max(0, Math.floor(u))), j = Math.min(d - 2, Math.max(0, Math.floor(v))), k = j * w + i, a = u - i, b = v - j;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + w] - h[k]) * b : h[k + w + 1] + (h[k + w] - h[k + w + 1]) * (1 - a) + (h[k + 1] - h[k + w + 1]) * (1 - b);
  };
  const on = (x, z, up = 0.02) => [x, Math.round((at(x, z) + up) * 100) / 100, z];
  const { roofs, boxes, ways, spawns, items } = eastBase({ on, CYAN: 0x10c4ec });
  return { id: 'ice', name: 'Ice level', card: 'card-ice-1.jpg', about: 'Being built, a piece at a time. So far the east base: a hall under the ice, with the ends of two canyons.', sky: 0x5f86a0, unfinished: true, look: 'ice',
    fog: { colour: 0x7f9fb2, near: 110, far: 620 },
    land: { middle: [92, 0, -9], roofs, floor: 0xabc0ce, wall: 0x6f9db8, bands: [0x5f8fae, 0x86b4cb, 0x9cc8da, 0x6c9ab4, 0x7fa9c0], sun: [-0.5, 0.72, 0.42], light: 0xfff6ea, shade: 0x8fb2d6, dusk: [0x86a8bb, 0x6797b6, 0x2f5f86] },
    ground: { x: X, z: Z, step, w, d, h }, boxes, pads: [], items, spawns, ways };
}
