// @scry.entry
// id: code.arena-level-firefight-yard~6ee63e25
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "topic:level-design", "level-design", "test-level"]
// summary: >
//   The level `firefight-yard`, on which ArenaCraft's firefight is tried and tested: the ice level's canyons, clefts, approaches and big bridge at their true places
//   and widths, all at height 0, with walls of 12 m, no roofs and no labyrinth. It is a `trial` level: on dev people can choose it and it starts in the firefight, and the public game does not
//   have it (trial-levels.js). Also: level-firefight-yard.js, stand-in, hidden level,
//   nests, vein, test level.
// applies: >
//   trying a change to the firefight's waves, needing a level with nests that does not change
// seeded_questions:
//   - "Which level is the firefight tested on?"
//   - "Who can choose the Firefight test yard?"
// @scry.entry.end
// A plain stand-in for the ice level (ice-plan.js), so that the firefight can be balanced and tested without it. `hidden` and `trial`: it can be chosen on dev only (trial-levels.js).
import { E, W, ways } from './ice-plan.js';

const OPEN = ['north canyon', 'south canyon', 'west cleft', 'east cleft', 'west approach', 'east approach', 'big bridge'], HALL = 13, HIGH = 12;
const NESTS = [[36, 0], [64, -40], [82, 38], [-74, 57]]; // the bridge's, the two canyons', and the labyrinth's, which is under the ground in the ice level and comes up here
const X = -120, Z = -94.5, STEP = 1.5, WIDE = 161, DEEP = 127;
// metres from (x, z) to a line
const off = (x, z, pts) => Math.min(...pts.slice(1).map((b, i) => { const a = pts[i], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(x - a[0] - u * t, z - a[1] - v * t); }));

let made = null;
export function firefightYard() {
  const use = ways.filter((w) => OPEN.includes(w[0])), at = (x, z) => [x, 0.02, z];
  made ??= Array.from({ length: WIDE * DEEP }, (_, k) => {
    const x = X + (k % WIDE) * STEP, z = Z + Math.floor(k / WIDE) * STEP, into = Math.min(off(x, z, [W, W]) - HALL, off(x, z, [E, E]) - HALL, ...use.map(([, wide, pts]) => off(x, z, pts) - wide / 2 - 0.6));
    return Math.round(Math.max(0, Math.min(HIGH, into * 8)) * 100) / 100;
  });
  const boxes = [{ min: [-130, -2, -100], max: [130, -1, 100], c: 0x2a4a6e, edge: true }]; // the ground lies on it, and the menu's plan shows the ground (`edge`)
  for (const [name, , pts] of use) if (name.endsWith('canyon')) for (let i = 1; i < pts.length - 1; i++) for (const k of [0, 1]) { // cover: two blocks on each leg of a canyon
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1] ?? pts[i], l = Math.hypot(bx - ax, bz - az), t = 0.3 + k * 0.4, s = (i + k) % 2 ? 4 : -4, x = ax + (bx - ax) * t - (bz - az) / l * s, z = az + (bz - az) * t + (bx - ax) / l * s, q = 1.3 + 0.4 * ((i + k) % 3);
    if (NESTS.some(([u, v]) => Math.hypot(x - u, z - v) < 10)) continue; // nothing stands before a nest
    boxes.push({ min: [x - q, -0.5, z - q], max: [x + q, 2 + (i % 3) * 0.6, z + q], c: 0x86b4cb });
  }
  const hp = (n, x, z) => ({ p: at(x, z), hp: n, wait: n > 50 ? 30000 : 15000 }), gun = (k, x, z) => ({ p: at(x, z), gun: k, wait: 20000 }), all = ['larva', 'small', 'sprinter', 'crab'];
  return {
    id: 'firefight-yard', name: 'Firefight test yard', about: 'For trying out Firefight: the ice level\'s ways, flat and plain.', hidden: true, trial: 'firefight', sky: 0x5f86a0, boxes,
    land: { floor: 0xabc0ce, wall: 0x6f9db8 }, ground: { x: X, z: Z, step: STEP, w: WIDE, d: DEEP, h: made }, pads: [], ways: use.map(([, , pts]) => pts.map(([x, z]) => at(x, z))),
    spawns: [[-98, 4], [-98, 16], [-92, 10], [-104, 10], [-86, 8], [-96, 0], [-100, 20], [-90, 4]].map(([x, z]) => at(x, z)),
    items: [hp(50, -60, -40), hp(50, -66, 66), hp(50, 0, -42), hp(50, -2, 68), hp(100, 6, 0), hp(50, 60, 4), hp(50, -50, 2), gun('shotgun', -40, 1), gun('grenade', -70, -40), gun('pulse', -34, 42), gun('sniper', -88, -36),
      gun('gravity', 20, 0), gun('shotgun', 44, 0), gun('grenade', 30, 42), gun('pulse', 32, -68)],
    nests: [{ name: 'Bridge', p: at(...NESTS[0]), wide: 12, high: 12, stages: all }, { name: 'North canyon', p: at(...NESTS[1]), wide: 16, high: 12, stages: all }, { name: 'South canyon', p: at(...NESTS[2]), wide: 16, high: 12, stages: all },
      { name: 'Labyrinth', p: at(...NESTS[3]), wide: 12, high: 12, stages: all.slice(0, 3), from: 3, hunts: true }],
    vein: [[36, 0], [6, 0], [-26, 0], [-40, 1], [-52, 2], [-78, 6], [-98, 10]].map(([x, z]) => at(x, z)),
  };
}
