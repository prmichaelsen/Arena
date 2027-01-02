// @scry.entry
// id: code.arena-forest-bank~9572a2b3
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:map-boundary", "map-boundary", "topic:rocket-jump", "rocket-jump", "wall", "stones"]
// summary: >
//   The bank of mossy stones at the edge of ArenaCraft's Mirewood: 204 stones, 51 on each side, each 3 to 7 m over the ground at its foot, with ivy on their faces.
//   They stand where they stood when the level was made, to the centimetre. The page draws them from here and forest-wall.js makes them solid. Also:
//   forest-bank.js, bank(), topOf(), TREES, old wall, various heights, varying heights, rocky bank, edge stones, question 1859.
// rationale: >
//   From 2026-12-31 an undrawn box 44 m high stood in the same place as the stones, so nobody got onto them. For a few hours on 2027-01-02 a level stone wall stood
//   there instead. The originator wanted the old stones back and only the undrawn box gone.
// applies: >
//   changing the stones at Mirewood's edge, how high the wall is at one place, ivy on the wall, somebody asking what the edge looked like before
// seeded_questions:
//   - "Why are the stones at Mirewood's edge of different heights?"
//   - "Where do the heights of Mirewood's edge wall come from?"
//   - "mirewood old wall stones invisible barrier"
// depends_on: ["code.arena-forest-wall~396ead38"]
// @scry.entry.end
import { dice, aside, rnd, some } from './chance.js';

const APART = 2.6, SEED = 1029677189; // metres between two stones; where the forest's row of chances stood when the first one was planted
// How many chances the tree behind each stone took, 0 where there was none. Those trees are gone, and the dense forest (forest-edge.js) stands in their place, but the stones keep their sizes.
const TREES = [
  138, 0, 116, 123, 109, 101, 123, 0, 0, 0, 123, 112, 139, 113, 0, 0, 140, 98, 128, 96, 122, 126, 0, 98, 115, 104, 103, 140, 116, 98, 121, 90, 124, 112, 98, 0, 116, 0, 90, 0, 95, 104, 140, 124, 126, 0, 100, 124, 109, 112, 0,
  0, 132, 0, 118, 90, 0, 112, 127, 0, 0, 0, 118, 0, 101, 123, 140, 106, 0, 129, 112, 117, 124, 112, 90, 139, 0, 115, 89, 112, 99, 95, 122, 90, 115, 113, 101, 122, 124, 110, 0, 103, 92, 0, 117, 0, 100, 103, 78, 0, 104, 124,
  0, 112, 145, 0, 122, 89, 95, 105, 0, 123, 0, 0, 96, 126, 89, 112, 118, 123, 112, 135, 0, 0, 121, 127, 0, 122, 111, 146, 128, 121, 110, 95, 0, 118, 128, 99, 123, 129, 116, 0, 133, 133, 118, 0, 0, 140, 0, 0, 118, 124, 101,
  129, 126, 0, 0, 0, 133, 0, 134, 123, 0, 106, 0, 0, 99, 0, 0, 0, 106, 0, 105, 107, 126, 99, 128, 126, 107, 101, 118, 134, 107, 90, 99, 92, 127, 118, 0, 0, 96, 90, 100, 0, 110, 0, 0, 118, 116, 106, 106, 133, 0, 0];

// high(x, z): the ground. tone(h, s, l): a tint. Each stone and each bunch of ivy as { at, turn, size, tint }, as forest.js plants them: a stone reaches from under its `at` to size[1] over it, which is where people stand.
export function bank(E, high, tone = () => 0) {
  const stones = [], ivy = [], o = E + 1.5; let n = 0;
  aside(SEED, () => {
    for (let s = 0; s < 4; s++) for (let k = -E; k <= E; k += APART) { // north, south, west, east
      const w = some(1.7, 2.6), [x, z] = [[k, -o], [k, o], [-o, k], [o, k]][s], g = high(Math.max(-E, Math.min(E, x)), Math.max(-E, Math.min(E, z)));
      stones.push({ at: [x, g - 1, z], turn: [0, 0, 0], size: [s < 2 ? w : 1.5, some(4, 8), s < 2 ? 1.5 : w], tint: tone(0.24, 0.12, some(0.4, 0.62)) });
      if (rnd() < 0.8) ivy.push({ at: [s < 2 ? x : x - Math.sign(x) * 1.62, g + some(2.5, 6), s < 2 ? z - Math.sign(z) * 1.62 : z], turn: [0, [0, Math.PI, Math.PI / 2, -Math.PI / 2][s], 0], size: [some(1.4, 2.6), some(2, 5), 1], tint: tone(some(0.17, 0.33), some(0.12, 0.45), some(0.55, 0.85)) });
      rnd(); for (let i = 0; i < TREES[n]; i++) rnd(); n++;
    }
  });
  return { stones, ivy };
}
// how high the stones are at x, z, or null where none is
export const topOf = (wall, x, z) => wall.reduce((top, [x0, z0, x1, z1, y]) => (x >= x0 && x <= x1 && z >= z0 && z <= z1 && !(top > y) ? y : top), null);
