// @scry.entry
// id: code.arena-creature-solid~b03ef476
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "collision"]
// summary: >
//   Keeps ArenaCraft's creatures out of everything solid. inside() says whether one's body is in a wall, a roof or the ground; free() runs a step of one, and when it ends
//   inside something, puts it back where it was. Also: creature-solid.js, crab on top of the ice, pushed through the roof, no headroom, under the ground,
//   thin slabs, stuck in a wall, slide throws it out on the far side.
// rationale: >
//   move() and slide() in public/shared.js take for granted that a body starts in the open. One that does not is thrown out on some side of the box, which for a
//   roof of thin slabs is the top of the ice, from where no way leads back and a wave never ends.
// applies: >
//   moving a creature in a new way, finding out how a creature got on top of a roof or into a wall
// seeded_questions:
//   - "Why does no creature get pushed through the roof?"
//   - "crab on top of the ice creature-solid"
// @scry.entry.end
import * as S from './public/shared.js';
import { kindOf } from './creatures.js';

const GROUND = 0.02; // metres of it under the ground that do not count
// Is its body in something solid, standing at `at` and this tall? The ground counts: move() lifts whoever is under it, and does not look what is above
export const inside = (p, at = p.p, tall = p.tall) => S.blocked(at, tall, p.half) || (!!S.ground?.over(at[0], at[2]) && S.ground.height(at[0], at[2]) > at[1] + GROUND);

// One step of a creature, which may not end in something solid: then it stays where it was, and stands still. What moves it between two steps, such as a vehicle that
// drives into it, is undone before the next one. Its tail goes down under a low roof, so a step begins with the least height it has.
export function free(p, step) {
  const least = kindOf(p).stoop ?? p.tall, open = (at) => at && !inside(p, at, least);
  if (!open(p.p)) { p.p = open(p.ai.stood) ? [...p.ai.stood] : S.unstick(p.p, least, p.half); p.v = [0, 0, 0]; }
  const from = [...p.p]; step();
  if (inside(p)) { p.p = from; p.v = [0, 0, 0]; }
  p.ai.stood = [...p.p];
}
