// @scry.entry
// id: code.arena-braces~6be6f537
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:collision", "collision", "topic:level-design", "level-design", "lattice", "crane", "braces"]
// summary: >
//   Crossed steel bars that stop shots and looks exactly where they are drawn, and let them through between: the X on each side of every section of the tower crane's mast. Boxes
//   cannot lie aslant, and steps of small ones would have been 500 more. People are stopped by plain boxes marked `rail` in the same place. Also: braces.js, braces level format,
//   panels, ray(), faces(), lattice, truss, gusset plate, diagonal, shoot through the mast, rayWorld.
// rationale: >
//   People climb inside the mast, and have to be seen and hit from outside between its bars.
// applies: >
//   changing what a shot at the crane's mast meets, building another lattice that people shoot through
// seeded_questions:
//   - "Can I shoot through the crane's mast?"
//   - "How are diagonal bars solid to shots in ArenaCraft?"
//   - "braces level format"
// @scry.entry.end
// A level's `braces`: [{ min, max, panels: [{ a, at, u, y, w, h }, ...] }, ...]: a box round all of them, and each upright X: across axis a (0 or 2) at `at`,
// its middle at u along the other axis and at height y, w and h half its width and height. A panel has no thickness.
export const BAR = 0.075, PLATE = 0.22; // half a bar's width, and half the plate's where they cross

function panel(braces, o, d, far, box) { // the nearest one met: [how far, its axis]
  let best = [far, -1];
  for (const { min, max, panels } of braces) {
    if (box(o, d, min, max) >= best[0]) continue;
    for (const { a, at, u, y, w, h } of panels) {
      const t = (at - o[a]) / d[a]; if (!(t >= 0 && t < best[0])) continue;
      const i = Math.abs(o[2 - a] + d[2 - a] * t - u), j = Math.abs(o[1] + d[1] * t - y); if (i > w || j > h) continue;
      if (Math.abs(i * h - j * w) / Math.hypot(w, h) < BAR || (i < PLATE && j < PLATE * 1.2)) best = [t, a];
    }
  }
  return best;
}
export const ray = (braces, o, d, far, box) => panel(braces, o, d, far, box)[0];
// which way the bar faces that such a ray meets after `far` metres, or null
export function faces(braces, o, d, far, box) {
  const [t, a] = panel(braces, o, d, far + 1e-6, box); if (a < 0 || Math.abs(t - far) > 1e-6) return null;
  return [0, 1, 2].map((i) => (i === a ? -Math.sign(d[a]) : 0));
}
