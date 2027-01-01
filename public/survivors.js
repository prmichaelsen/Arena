// @scry.entry
// id: code.arena-survivor-marks~ffb4f9be
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak", "topic:objective-marks", "objective-marks"]
// summary: >
//   The pointer that ArenaCraft's infected see over every living survivor in Outbreak, through walls and at any distance, and which of them has one at the edge of the screen. Also: survivors.js, survivorMarks, pointAt, infected see humans, zombies see humans, marker over human players, wallhack for zombies.
// rationale: >
//   Keeps who sees whom in Outbreak in one file that can be tested without a browser.
// applies: >
//   changing what the infected or the survivors see of each other in Outbreak
// seeded_questions:
//   - "Who sees a mark over whom in Outbreak?"
//   - "zombies see humans through walls marker"
// @scry.entry.end
// Only the page knows of these marks: bots find survivors as before, and the server sends nothing more.

// `people`: everyone by id, `side` being 'sick' or 'well'; `me`: my id; `at`: where I am; `marks`: those the mode has anyway.
// A survivor who is dead, paused or has turned has none, and between two rounds nobody has.
export function survivorMarks(marks, mode, gm, people, me, at) {
  if (mode !== 'outbreak' || !gm?.round || people.get(me)?.side !== 'sick') return marks;
  const well = [...people.values()].filter((w) => w.side === 'well' && !w.dead && !w.paused && w.id !== me); let near = null, best = Infinity;
  for (const w of well) { const p = w.snaps?.at(-1)?.p, d = p ? Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) : Infinity; if (d < best) { best = d; near = w; } }
  // out of view only the nearest is shown at the edge of the screen: with all of them there it would be full of marks
  return [...(marks ?? []), ...well.map((w) => ({ k: 'human', by: w.id, near: w === near }))];
}
// Turns the pointer of mark `d`: down at the head under it, or at the edge of the screen outwards, to the side they are on. x, y: from the middle, up is +.
export function pointAt(d, out, x, y) {
  const turn = out ? `rotate(${Math.round(Math.atan2(x, -y) * -180 / Math.PI)}deg)` : ''; if (d.firstChild.style.transform !== turn) d.firstChild.style.transform = turn;
}
// Whether a pointer stays over them: `v` is the place over their head on the screen, -1 to 1 each way. Right in front of me the head can be above the
// screen with the rest of them in view: then it stays at the top, over them, and does not point away from them.
export const inView = (v, back, far) => !back && Math.abs(v.x) <= 1 && v.y >= -1 && (v.y <= 1 || far < 7);
export const TOP = 114; // px: its tip is no higher than this, so that the metres over it stay below the line under the score
