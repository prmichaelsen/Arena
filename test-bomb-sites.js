// @scry.entry
// id: code.arena-bomb-sites-test~a47a2013
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:bomb-mode", "bomb-mode", "topic:level-design", "level-design", "topic:testing", "testing"]
// summary: >
//   Checks that choosing between the Bomb's sites A and B is a real choice on every ArenaCraft level: as far to one as to the other from where the
//   attackers start, two different kinds of place, no mirror image of each other, and defenders who are there first. Sunder and the ice level are left
//   out of some of it, as the originator placed their sites. Also: test-bomb-sites.js, equal distance, asymmetric bomb sites, PLACED.
// applies: >
//   moving a bomb site or a start, adding a level, seeing test-bomb-sites.js fail
// seeded_questions:
//   - "Why does test-bomb-sites.js fail after I moved a start?"
//   - "What must the Bomb's two sites be like in ArenaCraft?"
// @scry.entry.end
// `node test-bomb-sites.js`. What to do when it fails: `node tools/bomb-sites.js <level>` shows the two as they are, `... find <level>` lists others.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { measure, mirrored, unlike } from './tools/bomb-sites.js';
import level from './level.js';

const PLACED = ['sunder', 'ice']; // their sites are where the originator wants them
const FAR = 0.1; // one way may be this share longer than the other
const KIND = 0.7, APART = 0.08; // how unlike they are at least (unlike() says of what), and, as a share of the level's size, how far one is from the other's mirror image

const lines = [];
for (const l of S.allLevels(level).filter((l) => !l.hidden)) {
  const { start, guard, attack, defend, kinds, sites } = measure(l), [a, b] = sites.map((z) => z.p), long = Math.hypot(S.bounds.max[0] - S.bounds.min[0], S.bounds.max[2] - S.bounds.min[2]);
  assert([...attack, ...defend].every(Number.isFinite), `${l.id}: a site cannot be reached`); lines.push(`${l.id} ${attack.map(Math.round).join('/')}`);
  if (PLACED.includes(l.id)) continue;
  assert(Math.abs(attack[0] - attack[1]) <= Math.max(...attack) * FAR, `${l.id}: from the attackers' start at ${start} it is ${attack.map(Math.round).join(' and ')} m to A and B`);
  assert(unlike(...kinds) >= KIND, `${l.id}: A and B are the same kind of place: ${JSON.stringify(kinds)}`);
  assert(mirrored(a, b) >= long * APART, `${l.id}: B is A's mirror image`);
  if (l.id !== 'sandbox') assert(Math.max(...defend) < Math.min(...attack), `${l.id}: defenders who start at ${guard} are not there first: ${defend.map(Math.round)} m`); // where everybody starts in one row
}
console.log(`the Bomb's sites are equally far from the attackers, and no two alike. Metres to A and B: ${lines.join(', ')}`);
