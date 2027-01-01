// @scry.entry
// id: code.arena-ice-burrow-look~bb769d26
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "crouch-tunnel", "topic:rendering", "rendering"]
// summary: >
//   Draws the crouch tunnels of ArenaCraft's ice level: smooth walls and ceiling along the slope, and the wall of ice round each mouth. Also:
//   burrow(), inBurrow(), land.burrows, light in a low tunnel, ice-crouch-tunnel.js.
// rationale: >
//   The tunnel's boxes are strips with square ends; drawn as they are it would look like a stair on its side.
// applies: >
//   changing how a crouch tunnel looks or is lit
// seeded_questions:
//   - "What draws the crouch tunnel on the ice level?"
//   - "land.burrows picture"
// @scry.entry.end
// A burrow: { a, b, wide, high, fill, top }: [x, z, y] of the floor at either mouth, and the sizes of ice-crouch-tunnel.js. Returns { pos, nor }, as ice-pieces.js does.
import { plane, sheet } from './ice-pieces.js';

const DEEP = 0.4; // its walls go on this far under the floor

// Is this place in one, under its roof? For the light on the floor.
export const inBurrow = (burrows, x, z) => !!burrows?.some(({ a, b, fill }) => z > a[1] && z < b[1] && Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]) < fill);

export function burrow({ a, b, wide, high, fill, top }) {
  const { pos, nor, quad } = sheet(), long = Math.hypot(b[0] - a[0], b[1] - a[1]), aslant = long / (b[1] - a[1]), open = wide / 2 * aslant, far = fill * aslant; // its strips run from west to east
  const p = ([x, z, y], side, up) => [x + side, y + up, z];
  plane(quad, p(a, -open, -DEEP), p(a, -open, high), p(b, -open, high), p(b, -open, -DEEP));   // the west wall, seen from inside
  plane(quad, p(a, open, high), p(a, open, -DEEP), p(b, open, -DEEP), p(b, open, high));       // and the east one
  plane(quad, p(a, -open, high), p(a, open, high), p(b, open, high), p(b, -open, high), 0.6);  // the ceiling
  for (const [m, s] of [[a, -1], [b, 1]]) { // round each mouth, seen from the room it opens into
    const face = (x0, x1, y0, y1) => plane(quad, ...(s > 0 ? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] : [[x1, y0], [x0, y0], [x0, y1], [x1, y1]]).map(([x, y]) => [m[0] + x, y, m[1]]));
    face(-far, -open, m[2] - 1, top); face(open, far, m[2] - 1, top); face(-open, open, m[2] + high, top);
  }
  plane(quad, [a[0] - far, top, a[1]], [b[0] - far, top, b[1]], [b[0] + far, top, b[1]], [a[0] + far, top, a[1]], 3); // where a way on top of the ice runs over it
  return { pos, nor };
}
