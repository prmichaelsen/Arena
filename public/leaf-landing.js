// @scry.entry
// id: code.arena-leaf-landing~c14f5f62
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:movement", "movement", "topic:room-settings", "room-settings", "topic:mirewood", "mirewood", "leaf-landing", "leaves", "one-way-platform"]
// summary: >
//   ArenaCraft's room setting Leaf Landing: on Mirewood every bunch of leaves, at the ends of the boughs and in the treetops, is a platform from one side.
//   People pass up through it, land on it when they fall, run from bunch to bunch and drop through it with crouch. Shots, rockets and grenades pass both ways,
//   and bots fall through. The top is a flat oval, tilted as the bunch is drawn. Also: leaf-landing.js, leaflanding dial, rules.leafLanding, one-way platform,
//   jump-through platform, run in the trees, leaf tops, drop through, crouch, canopy, patties, input.leaves, onLeaves.
// rationale: >
//   Nothing else in the game is solid from one side only, and leaves in the level's boxes would stop shots and bots' eyes.
// applies: >
//   changing how people land on leaves, a player who falls through a bunch or hangs in the air, adding a platform people can jump up through,
//   asking why bots do not stand on leaves
// seeded_questions:
//   - "How does Leaf Landing work in ArenaCraft?"
//   - "How do players drop through the leaves on Mirewood?"
//   - "Why do bots fall through the leaves?"
//   - "one-way platform arena move()"
// @scry.entry.end
// move() in shared.js calls these, and only for input that has `leaves`, as the page's own player has. So bots, and the trial runs with which the
// server finds their ways, go through the leaves, and nobody of them is ever stuck in a tree.
import { leafBunches } from './forest-plan.js';

const WIDE = 0.43, UP = 0.12; // of a bunch's width: how far from its middle it is full of leaves; of its thickness: how high over its middle the drawn leaves lie, on average
const CATCH = 0.12; // m: feet this far under a top still land on it. A step moves them up to 0.3 m, and a tilted top rises up to 0.1 m on the way
const ONTO = 0.6; // m: from a trunk's end up onto the leaves over it
const CELL = 4, key = (i, j) => (i + 500) * 1000 + j + 500;

const made = new WeakMap(); // for each level, by its walkways or its forest, which stay the same object when the host moves a dial
// `S`: the level as shared.js has it: { ground, boxes, pads, walks, wood }. The bunches by square of the map.
export function leafTops(S) {
  const of = S.walks ?? S.wood; if (made.has(of)) return made.get(of);
  const squares = new Map(), list = leafBunches(S).map(([[x, y, z], [tilt, turn], [w, thick, d]]) => ({ x, z, y: y + UP * thick / Math.cos(tilt), sin: Math.sin(turn), cos: Math.cos(turn), fall: Math.tan(tilt), a: WIDE * w, b: WIDE * d * Math.cos(tilt) }));
  for (const l of list) {
    const r = Math.max(l.a, l.b), [i0, i1, j0, j1] = [l.x - r, l.x + r, l.z - r, l.z + r].map((v) => Math.floor(v / CELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); if (!squares.has(k)) squares.set(k, []); squares.get(k).push(l); }
  }
  const tops = { list, squares }; made.set(of, tops); return tops;
}
// How high a bunch's top is at (x, z), or null beside it.
export function topAt(l, x, z) {
  const dx = x - l.x, dz = z - l.z, u = dx * l.cos - dz * l.sin, v = dx * l.sin + dz * l.cos;
  return (u / l.a) ** 2 + (v / l.b) ** 2 > 1 ? null : l.y - l.fall * v;
}
// The highest top at p's place that is between two heights, or null.
export function leafUnder(tops, p, low, high) {
  let best = null;
  for (const l of tops.squares.get(key(Math.floor(p[0] / CELL), Math.floor(p[2] / CELL))) ?? []) { const y = topAt(l, p[0], p[2]); if (y !== null && y >= low && y <= high && (best === null || y > best)) best = y; }
  return best;
}
export const standing = (tops, p) => leafUnder(tops, p, p[1] - 0.05, p[1] + 0.05) !== null;
// Where somebody who walks has their feet next: `top` is the floor or ground there, or null. From one bunch to another is a step like any other.
export function walkOn(tops, p, top, step, on) {
  const leaf = leafUnder(tops, p, p[1] - step, p[1] + (on ? step : ONTO));
  return leaf !== null && (top === null || leaf > top) ? leaf : top;
}
// The end of a step down that began at height `from`: feet that came through a top are on it.
export function land(tops, e, from, free) {
  const top = leafUnder(tops, e.p, e.p[1], from + CATCH); if (top === null) return;
  const to = [e.p[0], top + 1e-4, e.p[2]]; if (top > from && !free(to)) return;
  e.p = to; e.v[1] = 0; e.ground = true;
}
// Crouch on a bunch: at once far enough under its top that a short tap is enough. Whoever keeps it held falls through the next ones too.
export function letGo(tops, e, slide) {
  if (!standing(tops, e.p)) return;
  e.ground = false; slide(e, 1, -CATCH * 1.5); e.v[1] = Math.min(e.v[1], -1);
}
