// @scry.entry
// id: code.arena-tutorial-steps-check~976cf4d2
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:level-format", "level-format"]
// summary: >
//   What a level's list `steps` has to be for ArenaCraft to take the level: 1 to 20 steps, each with an id of its own, a name and a start in the open
//   that stands on a floor. checkLevel() in shared.js calls it. Also: steps.js, checkSteps, tutorial step format, start in a wall, level refused.
// applies: >
//   adding something to a step of the tutorial, a level that is refused because of a step
// seeded_questions:
//   - "What does a step in a level's `steps` need?"
//   - "level: step has no floor"
// @scry.entry.end
// A level's `steps`: [{ id, name, start: [x, y, z, degrees] }, ...], what the tutorial goes through (level-training.js). `start`: where one is put and which
// way one looks there, as in `spawns` (facing.js). `inBox(p, box)` and `down(p, box)`, how far below p the box begins, are shared.js's own.
const TALL = 2.2; // the lowest roof over a start, so that nobody begins with their head in it
export function checkSteps(steps, boxes, need, { inBox, down }) {
  if (steps === undefined) return;
  need(Array.isArray(steps) && steps.length > 0 && steps.length <= 20, 'steps must be a list of 1 to 20');
  steps.forEach((s, i) => {
    need(/^[\w-]{1,32}$/.test(s?.id) && s.name && typeof s.name === 'string' && steps.findIndex((o) => o.id === s.id) === i, `step ${i} needs a name and an id of its own`);
    need(Array.isArray(s.start) && s.start.length === 4 && s.start.every(Number.isFinite), `step ${s.id} needs a start: x, y, z and which way one looks, in degrees`);
    const p = [s.start[0], s.start[1] + 0.05, s.start[2]];
    need(!boxes.some((b) => inBox(p, b, TALL)), `the start of step ${s.id} is inside a box`);
    need(boxes.some((b) => down(p, b) < 0.2), `the start of step ${s.id} has no floor`);
  });
}
