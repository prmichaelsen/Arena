// @scry.entry
// id: code.arena-rifle-sight~86f994ba
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:reticle", "reticle", "topic:assault-rifle", "assault-rifle", "rifle-sight"]
// summary: >
//   The crosshair of ArenaCraft's assault rifle, and of any gun with `spray`: a thin circle round a centre point, broken into three equal arcs
//   with a gap at the very top. Its radius is where the next shot can land, worked out from the gun's spread (wander() in shared.js, which the
//   server uses too) and the field of view, so it widens while you hold the trigger and narrows as the gun steadies. Also: rifle-sight.js,
//   spraySight, circleOf, bloom, dynamic crosshair, accuracy, three gaps, pinpoint circle, CORNER, behind.js, third person.
// rationale: >
//   The rifle sprays five times wider after two seconds of firing, and nothing on the screen said so.
// applies: >
//   changing the assault rifle's crosshair or its spread, adding another gun with `spray`, changing how far a shot may go off its aim
// seeded_questions:
//   - "How big is the assault rifle's crosshair in ArenaCraft and why?"
//   - "What makes the rifle's circle widen?"
//   - "arena rifle reticle three gaps spread"
// @scry.entry.end

// The server moves a shot off its aim by up to `spread` along each axis (fire() in sim.js), so the shots fill a square, and its corners are
// this much further out than its sides. The circle goes through the corners. Looking slantwise at the axes a few in a hundred still miss it.
const CORNER = Math.SQRT2;
// The circle's radius in pixels. half: half the view's angle from top to bottom, as the camera has it now; tall: the height of the page;
// beyond: how much smaller what the gun covers looks in third person, where the camera stands further back than the gun (game.js).
export const circleOf = (spread, half, tall, beyond = 1) => beyond * CORNER * spread / Math.tan(half) * tall / 2;

const LEAST = 5, GAP = 7; // pixels: nearer to a wall than this third person would close the circle; and how wide a gap is at least
const WIDEST = 15 * Math.PI / 180; // half a gap on a big circle
// Half the angle of one of the three arcs. They are equal, and so are the gaps: at 12, 4 and 8 o'clock.
export const arcOf = (px) => Math.PI / 3 - Math.max(WIDEST, GAP / 2 / px);

// White lines with a dark edge, like the plain crosshair, so that it can be seen on snow and at night. `at`: pixels from the middle, up is up.
export const LINES = `uniform float px, arc, fine; varying vec2 at;
  void main() {
    float r = length(at), a = abs(mod(atan(at.x, at.y), 2.0943951) - 1.0471976); // how far round from the middle of the arc it is on
    float line = (a < arc ? abs(r - px) : length(r * vec2(sin(a), cos(a)) - px * vec2(sin(arc), cos(arc)))) - 1.0;
    float d = min(line, r - 1.6), white = 1.0 - smoothstep(-fine, fine, d), dark = 0.6 * (1.0 - smoothstep(-fine, fine, d - 1.25));
    gl_FragColor = vec4(vec3(white), max(white, dark));
  }`;

export function spraySight(layer, cross = document.getElementById('cross')) {
  const circle = layer.lines(LINES, { px: { value: 0 }, arc: { value: 0 } }); let on = false;
  const plain = (yes) => { if (on === !yes) return; on = !yes; cross.style.visibility = yes ? '' : 'hidden'; }; // it takes the plain crosshair's place
  cross.style.visibility = ''; // an older version of the page may have hidden it
  return {
    hide() { circle.hide(); plain(true); },
    show(radius) { const px = Math.max(LEAST, radius); circle.show(px + 4, { px, arc: arcOf(px) }); plain(false); },
  };
}
