// @scry.entry
// id: code.arena-rocket-jump-cost~41a654d4
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:rocket-jump", "rocket-jump", "topic:self-damage", "self-damage", "rocket"]
// summary: >
//   What a rocket jump costs in ArenaCraft: a rocket fired while aiming down, 45 degrees or more below level, hurts whoever fired it half as much as
//   their own rocket does otherwise, so at most 20 and not 40 of 100 health. aimsDown() is the test, made once when the rocket is fired, and ownShare()
//   the share of the damage. The server, the bots and the guide use it. Also: rocket-jump.js, DOWN, selfDown in level.js, r.down in sim.js, own rocket,
//   self damage, aiming down, pitch, aim at your feet, fire into a wall.
// rationale: >
//   The originator wanted rocket jumps to cost half, and a rocket that somebody fires ahead and catches by accident to cost what it did.
// applies: >
//   changing what a rocket jump costs, changing how far down one has to aim for it, giving another gun a cheaper jump
// seeded_questions:
//   - "How much health does a rocket jump cost in ArenaCraft?"
//   - "When does my own rocket hurt me only half?"
//   - "arena rocket jump self damage aiming down angle"
// @scry.entry.end

export const DOWN = 45; // degrees below level from which on a shot counts as aimed down: more down than ahead. The floor it meets is then no further ahead than the eyes are high
const LEAST = Math.sin(DOWN * Math.PI / 180) - 1e-6;
export const aimsDown = (d) => -d[1] >= LEAST * Math.hypot(...d); // `d`: where they look, any length
// The share of a blast's damage that whoever fired it takes. `down`: they aimed down when they fired. A gun without `selfDown` makes no difference there.
export const ownShare = (w, down) => (w.self ?? 0.4) * (down ? w.selfDown ?? 1 : 1);
