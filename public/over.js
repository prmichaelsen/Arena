// @scry.entry
// id: code.arena-over~573b5c5c
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:z-fighting", "z-fighting", "topic:rendering", "rendering"]
// summary: >
//   Keeps what lies on something else in front of it in ArenaCraft's picture: paint on the ground, dark lines, strips of light, a level's ground under
//   what is laid on it. over(material, n) draws a material n layers nearer, and LAYER names the kinds of shapes.js that lie on others. Also: over.js,
//   polygonOffset, flicker, z-fighting, z flashing, decal, same depth.
// rationale: >
//   From 60 m away the depth in the picture is no finer than 4 mm and from 200 m 5 cm, so a line 14 mm over a floor flickers however carefully it was
//   placed.
// applies: >
//   laying something flat on a floor or a wall, a surface that flickers from far off, adding a kind of surface to shapes.js
// seeded_questions:
//   - "How does a flat thing on the floor keep from flickering?"
//   - "polygonOffset arena"
//   - "over.js LAYER"
// @scry.entry.end
// Two surfaces that lie in one plane, or a few millimetres apart, flicker: from far off the graphics card cannot tell which is in front. What is laid on
// something else (a painted stretch, a dark line, a strip of light) is therefore drawn a hair nearer to the eye than it is, by its material.

// n: how many layers up; below 0 for a floor that other things lie on. Two things on one floor that can cover each other need different numbers.
export const over = (material, n) => Object.assign(material, n ? { polygonOffset: true, polygonOffsetFactor: -0.25 * n, polygonOffsetUnits: -4 * n } : {});

// The kinds of surface in shapes.js and works.js. The bodies of the boxes stand back a little, or the lines of light along their edges break up into dashes;
// the rest lies on them.
export const LAYER = { wall: -3, floor: -3, hull: -3, 'works-wall': -3, 'works-conc': -3, paint: 1, dark: 2, 'works-dark': 2, 'works-stripe': 3, 'works-lit': 3, lit: 3, under: 3, post: 3 };
