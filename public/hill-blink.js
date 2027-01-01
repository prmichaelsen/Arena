// @scry.entry
// id: code.arena-hill-blink~8948c782
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:king-of-the-hill", "king-of-the-hill", "topic:objective-marks", "objective-marks"]
// summary: >
//   When and how the circle and the crown of ArenaCraft's King of the Hill blink: twice a second for the last 5 seconds before the hill moves. Also: hill-blink.js, WARN, EVERY, hillLight, blinking ring, blinking icon, hill about to move.
// applies: >
//   changing how the hill warns that it is about to move
// seeded_questions:
//   - "When does the hill start to blink?"
//   - "king of the hill ring icon blink last 5 seconds"
// @scry.entry.end
// The time left comes with every snapshot, and the line under the score counts down the same number. So the blinking starts as the
// line changes to 0:05, and it is the same on every screen.
export const WARN = 5000, EVERY = 500; // ms: how long before the move, and one blink
const DARK = 0.08, BRIGHT = 1.5;

// How bright a mark is drawn, 1 being as always. Only the hill blinks: the circles of the team modes have a name and do not move.
export function hillLight(m) {
  if (m.k !== 'zone' || m.name || !(m.left > 0 && m.left <= WARN)) return 1;
  return (WARN - m.left) % EVERY < EVERY / 2 ? DARK : BRIGHT; // dark first, so that it shows at once; lit when it goes
}
