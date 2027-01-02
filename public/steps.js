// @scry.entry
// id: code.arena-tutorial-steps-check~976cf4d2
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:level-format", "level-format"]
// summary: >
//   What a level's list `steps` has to be for ArenaCraft to take the level: 1 to 20 steps, each with an id of its own, a name and a start in the open
//   that stands on a floor, and its rounds: text, boards, targets, what is held and how it is passed. checkLevel() in shared.js calls it. Also: steps.js, round of a
//   step, rounds format, checkSteps, tutorial step format, start in a wall, level refused.
// applies: >
//   adding something to a step of the tutorial, a level that is refused because of a step
// seeded_questions:
//   - "What does a step in a level's `steps` need?"
//   - "What is a round of a tutorial step made of?"
//   - "level: step has no floor"
// @scry.entry.end
// A level's `steps`: [{ id, name, start: [x, y, z, degrees], rounds }, ...], what the tutorial goes through (level-training.js). `start`: where one is put and which
// way one looks there, as in `spawns` (facing.js). `inBox(p, box)` and `down(p, box)`, how far below p the box begins, are shared.js's own.
// A round, of which a step has 1 to 8; one without `rounds` is not built yet, and nobody can start it:
//   text: what to do, with {words} for the player's own controls (control-words.js). hint: said in its place once they turned away, with `face`
//   boards: practice boards that stand through it (board.js). targets: { w, h, shape, stay, touch, places: [[x, y, z, yaw], ...] }: one board that comes up at one
//     place after the other until each was shot; `touch`: what differs for somebody who plays by touch (step-targets.js)
//   hold: 'view' or 'feet': what the game keeps still. gun: the gun one has in hand as it begins
//   pass, one of: { look: ms on each of its boards }, { go: [[x, y, z], ...], near: metres, face: [yaw in degrees, how far off], past }, { hit: how many }
//     show: where the mark is drawn, when that is not where one has to get to, as on a jump pad
//     past: whoever gets there by another way has done the rounds before it as well
const TALL = 2.2; // the lowest roof over a start, so that nobody begins with their head in it
const vec = (p, n = 3) => Array.isArray(p) && p.length === n && p.every(Number.isFinite);
function checkRound(r, need, why) {
  need(r && typeof r.text === 'string' && r.text && (r.hint === undefined || typeof r.hint === 'string'), `${why} needs a text`); need(r.hold === undefined || r.hold === 'view' || r.hold === 'feet', `${why} can hold the view or the feet`);
  need(r.boards === undefined || (Array.isArray(r.boards) && r.boards.length <= 8), `${why} has at most 8 boards`);
  const { look, go, near, face, show, hit } = r.pass ?? {}, t = r.targets; need([look, go, hit].filter((x) => x !== undefined).length === 1, `${why} is passed by one of look, go and hit`);
  if (t) need(Array.isArray(t.places) && t.places.length > 0 && t.places.length <= 24 && t.places.every((p) => vec(p, 4)), `${why}: targets need places, [x, y, z, yaw]`);
  if (look !== undefined) need(look > 0 && r.boards?.length, `${why} has nothing to look at`);
  if (go) need(Array.isArray(go) && go.length > 0 && go.every((p) => vec(p)) && near > 0 && (face === undefined || vec(face, 2)) && (show === undefined || vec(show)), `${why}: go needs places and how near`);
  if (hit !== undefined) need(Number.isInteger(hit) && hit > 0 && hit <= (t?.places.length ?? 0), `${why} has fewer places than hits`);
}
export function checkSteps(steps, boxes, need, { inBox, down }) {
  if (steps === undefined) return;
  need(Array.isArray(steps) && steps.length > 0 && steps.length <= 20, 'steps must be a list of 1 to 20');
  steps.forEach((s, i) => {
    need(/^[\w-]{1,32}$/.test(s?.id) && s.name && typeof s.name === 'string' && steps.findIndex((o) => o.id === s.id) === i, `step ${i} needs a name and an id of its own`);
    need(Array.isArray(s.start) && s.start.length === 4 && s.start.every(Number.isFinite), `step ${s.id} needs a start: x, y, z and which way one looks, in degrees`);
    const p = [s.start[0], s.start[1] + 0.05, s.start[2]];
    need(!boxes.some((b) => inBox(p, b, TALL)), `the start of step ${s.id} is inside a box`);
    need(boxes.some((b) => down(p, b) < 0.2), `the start of step ${s.id} has no floor`);
    need(s.rounds === undefined || (Array.isArray(s.rounds) && s.rounds.length > 0 && s.rounds.length <= 8), `step ${s.id} has 1 to 8 rounds`); s.rounds?.forEach((r, k) => checkRound(r, need, `round ${k} of step ${s.id}`));
  });
}
