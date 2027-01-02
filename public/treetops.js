// @scry.entry
// id: code.arena-treetops~22337591
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:forest", "forest", "topic:treetops", "treetops", "topic:canopy", "canopy"]
// summary: >
//   The leaves on top of a tree trunk in ArenaCraft: a bunch over its end and one or two lower ones round it. Every tree on Mirewood gets them, also
//   those beside or under a walkway, behind the edge and dead in a bog, and so do the great trees that hold walkways. Shots pass through them, and so do people, unless the room has Leaf Landing on (leaf-landing.js).
//   Also: topLeaves, top canopy, crown, bare trunk, treetop, no leaves on top, tree without canopy.
// rationale: >
//   Leaves hung at heights that had nothing to do with the trunk's, so more than half of the trunks stood out of them.
// applies: >
//   adding a kind of tree to ArenaCraft, changing how high trunks are, a trunk that ends in the air without leaves, changing treetops
// seeded_questions:
//   - "What puts the canopy on Mirewood's trees?"
//   - "Why does a tree in ArenaCraft have no leaves on top?"
//   - "treetops.js topLeaves canopy"
// @scry.entry.end
import { rnd, some } from './chance.js';

// What each sort of tree carries: how wide its bunches are, how many hang round the one on top, how far down and out, and how thick they are (`lid`: the one on top, when it is thinner).
const SORTS = {
  tree: { wide: [4.6, 6.6], round: 2, low: [0.5, 1.2], out: 0.3, thick: 2.2 },
  beside: { wide: [4.6, 6.6], round: 1, low: [-0.5, -0.1], out: 0.3, thick: 1.8 }, // near a walkway: nothing hangs lower than the trunk's end, so that people up there and on the ground can see each other
  great: { wide: [5.6, 7], round: 1, low: [0.7, 1.5], out: 0.34, thick: 2.6 }, // one that holds a walkway, and has boughs full of leaves a little lower
  dead: { wide: [2.4, 3.2], round: 1, low: [0.3, 0.7], out: 0.3, thick: 1.5 }, // in a bog: small and thin
  under: { wide: [3, 3.6], round: 2, low: [0.6, 1.1], out: 0.22, thick: 2.4, lid: 0.8 }, // right under a walkway: flat on top, so that no leaf comes up through the planks, and hanging down round the trunk, as people up there see it from the side
};
// Calls hang(at, turn, size) for each bunch (the shape is `spray` in forest-art.js) on a trunk that ends at [x, top, z] and is `r` thick there.
export function topLeaves(sort, x, top, z, r, hang) {
  const s = SORTS[sort], wide = Math.max(some(...s.wide), r * 3.4), lid = s.lid ?? s.thick, a = rnd() * 6.3;
  hang([x, top + lid * 0.1, z], [some(-0.1, 0.1), rnd() * 6, 0], [wide, lid, wide]);
  for (let i = 0; i < s.round; i++) { const t = a + (i + some(-0.15, 0.15)) * 6.283 / Math.max(2, s.round), w = wide * some(0.7, 0.9), o = wide * s.out; hang([x + Math.sin(t) * o, top - some(...s.low), z + Math.cos(t) * o], [some(-0.15, 0.15), rnd() * 6, 0], [w, s.thick, w]); }
}
