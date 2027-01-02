// @scry.entry
// id: code.test-arena-same-depth~82446a0d
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:z-fighting", "z-fighting", "topic:testing", "testing", "topic:level-design", "level-design"]
// summary: >
//   Fails when two surfaces of any ArenaCraft level lie in one plane and cover each other where people can see it, as they flicker. Builds every level's
//   picture in Node and searches all its triangles; first it checks the search itself on made-up surfaces. Also: test-same-depth.js, z-fighting test,
//   coplanar faces, flicker, z flashing, buildWorld pieces.
// rationale: >
//   On 2027-01-02 six levels had such places, one of them 384 square metres wide, and nothing had said so.
// applies: >
//   this test is red after a change to a level or to how one is drawn, adding a level, adding a piece to buildWorld()
// seeded_questions:
//   - "What do I do when test-same-depth.js is red?"
//   - "Which test finds flickering surfaces?"
//   - "z-fighting regression test arena"
// @scry.entry.end
// When this is red: move one of the two surfaces by 2 cm or more, cut away the part that is covered, or, for something laid flat on another thing, give its
// material a layer with over() from public/over.js. `node tools/same-depth.js <level>` lists the places. About a minute.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import level from './level.js';
import * as S from './public/shared.js';
import { find } from './tools/same-depth.js';
import { buried, soup, soups, world } from './tools/drawn-level.js';

const LEAST = 0.03, OPEN = 0.1; // square metres; and the share of the ways out of a place that are free, so that what lies in a crack does not count

// ---------- the search finds what it should ----------
{
  // a flat square, `w` to each side of (x, z), looking up or down
  const square = (name, x, y, z, w, more = {}) => { const c = [[x - w, y, z + w], [x + w, y, z + w], [x + w, y, z - w], [x - w, y, z - w]], way = more.down ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; return soup(name, new Float32Array(way.flatMap((i) => c[i])), { skin: name, tris: 2, ...more }); };
  const n = (...s) => find(s).length, floor = square('floor', 0, 0, 0, 5);
  const [hit, ...rest] = find([floor, square('mat', 1, 0, 1, 1)]); assert.equal(rest.length, 0); assert(Math.abs(hit.area - 4) < 1e-6 && hit.a === 'floor' && hit.b === 'mat' && hit.open > 0.9, JSON.stringify(hit));
  assert.equal(n(floor, square('mat', 1, 0.003, 1, 1)), 1, '3 mm over it'); assert.equal(n(floor, square('mat', 1, 0.02, 1, 1)), 0, '2 cm over it');
  assert.equal(n(floor, square('mat', 1, 0, 1, 1, { lift: -1 })), 0, 'a layer up'); assert.equal(n(floor, square('mat', 9, 0, 1, 1)), 0, 'beside it');
  assert.equal(n(floor, square('mat', 1, 0, 1, 1, { down: true })), 0, 'its back'); assert.equal(n(floor, square('mat', 1, 0, 1, 1, { down: true, both: true })), 1, 'seen from both sides');
  assert.equal(n(floor, square('mat', 1, 0, 1, 1, { skin: 'floor' })), 0, 'nobody can tell them apart'); assert.equal(n(floor, square('floor too', 0, 0, 0, 5)), 0, 'the same triangles twice: the last one wins');
  assert.equal(n(floor, square('mat', 1, 0, 1, 1), square('lid', 0, 0.5, 0, 30)), 0, 'inside something'); assert.equal(find([floor, square('mat', 1, 0, 1, 1)], { hidden: () => true }).length, 0);
}

// ---------- everything buildWorld() draws is looked at ----------
{
  const game = readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'), from = game.indexOf('function buildWorld()'), body = game.slice(from, game.indexOf('\n  buildWorld();', from)), known = readFileSync(new URL('./tools/drawn-level.js', import.meta.url), 'utf8'); assert(from > 0 && body.length > 3000);
  const other = new Set(['haze', 'blizzard', 'shadows']); // no surfaces: fog, falling snow, light
  for (const [, name] of body.matchAll(/gfx\.piece\('([^']+)'/g)) assert(other.has(name) || known.includes(`'${name}'`), `buildWorld() draws '${name}', and tools/drawn-level.js does not`);
}

// ---------- the levels ----------
const bad = []; let triangles = 0;
for (const l of S.allLevels(level)) {
  const missed = [], all = soups(await world(l, missed)); assert.deepEqual(missed, [], `${l.id} was not built whole`); triangles += all.reduce((n, s) => n + s.pos.length / 9, 0);
  for (const p of find(all, { least: LEAST, hidden: buried })) if (p.open >= OPEN) bad.push(`${l.name}, X ${p.at[0].toFixed(1)}, height ${p.at[1].toFixed(2)}, Z ${p.at[2].toFixed(1)}: ${p.area.toFixed(2)} square metres of ${p.a} and ${p.b}, ${(p.gap * 1000).toFixed(1)} mm apart`);
}
assert.deepEqual(bad, [], 'two surfaces in one plane flicker');
console.log(`same depth ok: ${triangles} triangles on ${S.allLevels(level).length} levels, and no two surfaces in one plane where people see it`);
