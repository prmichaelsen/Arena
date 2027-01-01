// @scry.entry
// id: code.arena-ice-light-test~640a450a
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:testing", "testing", "topic:rendering", "rendering"]
// summary: >
//   Checks that the light under ArenaCraft's ice level, which is worked out in pieces after the level has loaded, reaches every shape and the ground. Also: test-ice-light.js, jobs, later, relight, freeze on load.
// applies: >
//   changing public/ice.js or the light in public/land.js, a part of the ice level that stays in one flat shade
// seeded_questions:
//   - "How is the ice level's light worked out while people play?"
//   - "test-ice-light.js"
// @scry.entry.end
// The light under the ice on ArenaCraft's ice level is worked out after the level is there, in pieces (public/ice.js). `node test-ice-light.js`, three seconds.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { landscape } from './public/land.js';
import { ice, shelter } from './public/ice.js';

const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const under = shelter(S), land = landscape(S.ground, S.GRID, S.LAND, S.boxes, { value: 0 }, under), shapes = [], jobs = ice({ add: (m) => shapes.push(m) }, S, land, under.later); // a world that is not in play: nothing runs by itself
const all = [...land.group.children, ...shapes].filter((m) => m.geometry.attributes.color), colours = () => all.map((m) => Float32Array.from(m.geometry.attributes.color.array)), first = colours();
assert(all.every((m) => m.geometry.attributes.color.count === m.geometry.attributes.position.count)); assert(under.later.length > 3000);
let steps = 0; for (const job of jobs) while (!job.next().done) steps++; assert(steps > 20000, `${steps} pieces`);
const then = colours(); let changed = 0; then.forEach((c, i) => { assert(c.every((v) => v >= 0 && v < 1.6), 'a colour out of bounds'); if (c.some((v, k) => Math.abs(v - first[i][k]) > 0.02)) changed++; });
assert(changed > all.length * 0.7, `${changed} of ${all.length} shapes got their light`); // all but the squares of ground with nothing over them
console.log(`light: ${steps} pieces of work on ${all.length} shapes, ${changed} changed`);
