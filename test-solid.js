// @scry.entry
// id: code.arena-test-solid~6449edb0
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:collision", "collision", "topic:testing", "testing", "topic:level-design", "level-design"]
// summary: >
//   Fails when people can walk or jump into something that looks solid on any level of ArenaCraft. First it checks the search itself on made-up walls, then it goes through every
//   level's picture. What is left open on purpose is in LEFT, each with the reason. Also: test-solid.js, collision test, walk through walls, missing collider, collider too small,
//   drawn but not solid, LEFT.
// rationale: >
//   On 2027-01-02 people could walk into the walls of both bases on Vantage, and into things on five other levels, and no test had said so.
// applies: >
//   this test is red after a change to a level or to how one is drawn, adding a level, adding a model to a level
// seeded_questions:
//   - "What do I do when test-solid.js is red?"
//   - "Which test finds walls that people can walk through?"
//   - "drawn not solid collision test arena"
// @scry.entry.end
// When this is red: give the thing boxes in the level file, `bare: true` so that they are not drawn, as far out as it is drawn to within 0.4 m. `node tools/drawn-solid.js <level>`
// lists the places. Keep ledges out of it that people could climb by, and run the level's own tests: a start, a pickup or a bot's route may lie inside what is solid now.
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { find, open, reached, show } from './tools/drawn-solid.js';
import { soup, soups, world } from './tools/drawn-level.js';

const LEAST = 0.75; // square metres
// What stays open: [level, the corner of it with the lowest numbers, the one with the highest, why]
const LEFT = [
  ['mirewood', [-8.7, 3.7, -8.7], [8.7, 5, 8.7], 'the outermost half metre of the ribs under the shrine, over people\'s heads: solid, they would be a way up without the stairs (public/hull-plan.js)'],
  ['ice', [-20.5, 2, -22], [-15, 4.6, -16.5], 'the lower edge of a roof in the north canyon, over people\'s heads, where its boxes end a little inside what is drawn'],
  ...[[-26.5, -25], [36.5, 38.5]].map(([x0, x1]) => ['ice', [x0, 3.5, -6.5], [x1, 4.7, 6.5], 'the lowest edge of the cavern\'s dome, where it hangs over the two ways in: a jump gets a head into it, and solid it would be too low for the largest creature of the firefight']),
];

// ---------- the search finds what it should: a floor of 20 m with things on it ----------
{
  const first = S.allLevels(level)[0], box = (x0, x1, y0, y1, z0, z1, more) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0, ...more }), floor = box(-10, 10, -1, 0, -10, 10);
  const sides = ({ min: a, max: b }) => { const c = (i) => [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]; return soup('thing', new Float32Array([[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].flatMap(([p, q, r, s]) => [p, q, r, p, r, s].flatMap(c))), { tris: 12 }); };
  const n = (drawn, solid = []) => { const l = { ...first, boxes: [floor, ...solid], pads: [], items: [], spawns: [[-8, 0.05, -8]] }; S.setLevel(l); return find([sides(drawn)], { get: reached(l) }).filter((s) => s.area > LEAST).length; }, wall = box(2, 3, 0, 3, -2, 2);
  assert.equal(n(wall), 1, 'a wall without a box'); assert.equal(n(wall, [wall]), 0, 'and with one'); assert.equal(n(wall, [box(2.3, 3, 0, 3, -2, 2)]), 0, '0.3 m too small'); assert.equal(n(wall, [box(2.7, 3, 0, 3, -2, 2)]), 1, '0.7 m too small');
  assert.equal(n(box(2, 3, 0, 0.3, -2, 2)), 0, 'low enough to step over'); assert.equal(n(box(-2, 2, 2.5, 3.5, -2, 2)), 1, 'over their heads, where a jump gets them'); assert.equal(n(box(-2, 2, 5.5, 6.5, -2, 2)), 0, 'higher than that');
  assert.equal(n(box(12, 13, 0, 3, -2, 2)), 0, 'where nobody gets to'); assert.equal(n(box(2, 3, 4, 7, -2, 2), [box(1, 4, 3, 3.9, -3, 3)]), 0, 'up on something nobody gets onto'); assert.equal(n(box(2, 3, 3, 6, -2, 2), [box(1, 4, 2, 2.9, -3, 3)]), 1, 'and on something they do');
}

// ---------- the levels ----------
const bad = [], used = new Set();
for (const l of S.allLevels(level)) {
  const missed = [], all = soups(await world(l, missed)); assert.deepEqual(missed, [], `${l.id} was not built whole`);
  for (const s of open(l, all, LEAST)) { const left = LEFT.find(([id, lo, hi]) => id === l.id && [0, 1, 2].every((k) => s.lo[k] >= lo[k] && s.hi[k] <= hi[k])); if (left) used.add(left); else bad.push(`${l.name}: ${show(s)}`); }
}
assert.deepEqual(bad, [], 'people can go through this'); assert.equal(used.size, LEFT.length, `nothing is open any more at ${LEFT.filter((q) => !used.has(q)).map((q) => q.slice(0, 2).join(' '))}: take it off the list`);
console.log(`solid ok: on ${S.allLevels(level).length} levels nobody can walk or jump into anything that looks solid, but for ${LEFT.length} places that are left on purpose`);
process.exit(); // pictures of models are still being waited for
