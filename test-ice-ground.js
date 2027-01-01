// @scry.entry
// id: code.arena-ice-ground-test~3861f1b9
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:testing", "testing"]
// summary: >
//   Checks that ways dug under ArenaCraft's ice level have a roof over them without a gap, a canyon's floor on top, room to stand, and a ramp that can be
//   walked both ways. Tried on the labyrinth's west half, in the level or not. Also: test-ice-ground.js, lid(), digs(), gap in the canyon floor.
// applies: >
//   changing ice-ground.js or ice-roof.js, a hole in a canyon's floor on the ice level
// seeded_questions:
//   - "What checks the ways under the ice?"
//   - "test-ice-ground.js"
// @scry.entry.end
// Ways dug into ArenaCraft's ice, and lid(), which puts a canyon's floor or solid ice over one (ice-ground.js). Tried on the labyrinth's west half, whether or not it is
// in the level. `node test-ice-ground.js`, a second or two.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { digs, height, lid } from './ice-ground.js';
import { off, slabs } from './public/ice-roof.js';

const part = { within: [-95, 20, 6, 80] }, WAYS = [['west mouth', part], ['labyrinth', part]], over = digs(['south canyon']), all = digs(['south canyon', ...WAYS]), under = digs(WAYS), hole = { pts: [[-27, 45]], half: 1.5 };
const X = -100, Z = 20, step = 1.25, w = 100, d = 56, roofs = lid(WAYS, { over, cut: [hole] }), boxes = roofs.flatMap((r) => slabs(r, 0));
S.setLevel({ ...level, levels: undefined, pads: [], items: [], spawns: [[-60, 0.1, 60]], boxes, ground: { x: X, z: Z, step, w, d, h: Array.from({ length: w * d }, (_, k) => height(all, [], X + (k % w) * step, Z + Math.floor(k / w) * step)) } });
assert(boxes.length < 500, `${boxes.length} boxes`);

let covered = 0, above = 0;
for (const { pts } of under) for (let i = 1; i < pts.length; i++) for (let s = 0; s <= 40; s++) {
  const [x, z, y] = pts[i - 1].map((v, k) => v + (pts[i][k] - v) * s / 40), floor = S.ground.height(x, z); assert(floor <= y + 0.3, `the floor is at ${floor}, not ${y}, at ${x}, ${z}`);
  const room = S.rayWorld([x, floor + 0.1, z], [0, 1, 0]); assert(room > 3, `${room} m of room at ${x}, ${z}`);
  if (off(hole.pts, x, z) < 2) continue;
  if (y < -4.5) { covered++; assert(room < 5, `open to the sky at ${x}, ${z}, ${y}`); if (off(over[0].pts, x, z) < 9) { above++; const top = 5 - S.rayWorld([x, 5, z], [0, -1, 0]); assert(Math.abs(top) < 0.01, `the canyon's floor over it is at ${top}`); } }
}
assert(covered > 200 && above > 60, `${covered}, ${above}`);
assert(S.rayWorld([-27, 5, 45], [0, -1, 0]) > 14, 'the hole goes through');
// nobody falls or sees through beside the lid: from over the canyon a look straight down ends at its floor
for (let x = -66; x < 0; x += 0.7) for (let z = 30; z < 78; z += 0.7) if (off(over[0].pts, x, z) < 9.5 && off(hole.pts, x, z) > 2 && off(under.find((u) => u.name === 'west mouth').pts, x, z) > 5) { const y = 5 - S.rayWorld([x, 5, z], [0, -1, 0]); assert(Math.abs(y) < 0.45, `the canyon's floor is at ${y} at ${x}, ${z}`); }
// down the ramp and through, with the game's own movement, and back
const walk = (pts) => { const e = { p: [pts[0][0], S.ground.height(...pts[0]) + 0.02, pts[0][1]], v: [0, 0, 0], ground: true }; let t = 0; for (const [x, z] of pts.slice(1)) while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); assert((t += 1 / 125) < 15, `stuck at ${e.p}`); } return e.p[1]; };
const way = [[-84, 51], [-46, 40], [-34, 57], [-2, 49]]; assert(walk(way) < -9.5); assert(walk([...way].reverse()) > -1);
// a part of a way, and the floor along it
const [ramp] = digs([['west mouth', { within: [-70, 0, 0, 90] }]]); assert(ramp.pts[0][0] > -70.5 && ramp.pts[0][0] <= -69 && ramp.pts[0][2] < -2 && ramp.pts.at(-1)[2] === -10);
console.log(`ways under the ice: ${covered} places with a roof over them, ${above} with the canyon's floor on top, ${boxes.length} boxes`);
