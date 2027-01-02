// @scry.entry
// id: code.arena-worn-strips~5eb25f9c
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:guns", "guns", "topic:reload-strips", "reload-strips", "topic:third-person", "third-person"]
// summary: >
//   Where the bright reload strips lie on ArenaCraft's sniper, assault rifle and gravity gun when the gun is seen from outside: in a soldier's hands,
//   in third person and on the map. The middle of these models is not at z = 0, so strips mirrored there, as in first person, stood up to 5 cm off
//   the sniper's right side. First person keeps its own places (MODELS in guns.js). test-worn-strips.js measures every gun. Also: worn-strips.js,
//   WORN, glowing strips float, strips stick out, charge strips, floating strips, gun not symmetric, reload strips third person.
// rationale: >
//   In first person only the left side and the top of a gun are seen, so nobody saw that its right side was wrong.
// applies: >
//   moving a gun's strips, giving a gun a new model, strips that float beside a gun, adding a gun with strips
// seeded_questions:
//   - "Why do the sniper's strips have two sets of places?"
//   - "Why did the reload strips float off the gun in third person?"
//   - "arena gun strips third person worn places"
// @scry.entry.end

// One on each side of the gun's own middle, which lies at z = `mid`; otherwise as `strips` in guns.js: [x, y, z, length, height, width].
const pair = (mid) => (x, y, z, l, h) => [1, -1].map((s) => [x, y, mid + s * z, l, h, 0.014]);
const sniper = pair(0.0125), rifle = pair(-0.0045), gravity = pair(0.002);
export const WORN = {
  sniper: [...sniper(-0.06, 0.015, 0.0205, 0.18, 0.012), ...sniper(0.17, 0.006, 0.0255, 0.13, 0.011), ...sniper(0.01, 0.068, 0.0205, 0.11, 0.012), [-0.27, 0.021, 0.0125, 0.22, 0.008, 0.01]],
  rifle: [...rifle(-0.33, 0.03, 0.0405, 0.24, 0.026), ...rifle(0.02, 0.036, 0.0335, 0.16, 0.022), [-0.28, 0.094, -0.0045, 0.2, 0.014, 0.024]],
  gravity: [...gravity(0.29, 0.05, 0.07, 0.3, 0.026), ...gravity(-0.32, 0.05, 0.086, 0.2, 0.026), [-0.026, 0.21, 0, 0.064, 0.014, 0.03]], // the top of its hump is short
};
