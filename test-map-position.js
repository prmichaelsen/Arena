// @scry.entry
// id: code.arena-map-position-test~9b1b1516
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:coordinates", "coordinates", "map-position"]
// summary: >
//   Tests of ArenaCraft's map coordinates on the screen (public/map-position.js): X is east, Y is height and Z is south on every level, as in the level files, the numbers of a
//   place on the ice level's plan, one decimal, and a room setting that is off until turned on and changes nothing else. Also: test-map-position.js.
// rationale: >
//   Somebody reads these numbers out to say where a thing goes, so a swapped axis would put it on the wrong side of the map.
// applies: changing public/map-position.js, changing which way a level lies, adding a level
// seeded_questions:
//   - "What tests the map coordinates on the HUD?"
//   - "test map position axes north every level"
// @scry.entry.end
// `node test-map-position.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import level from './level.js';
import * as plan from './ice-plan.js';
import * as S from './public/shared.js';
import { DIALS, normal, tuned } from './public/dials.js';
import { line, mapPosition, readout } from './public/map-position.js';

const levels = S.allLevels(level), near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a}, wanted ${b}`);

{ // what it says
  assert.equal(line([41.23, 6, -12.84]), 'X 41.2    Y 6.0     Z -12.8 m'); assert.deepEqual(readout([-0.04, -0.01, 0]), { X: '0.0', Y: '0.0', Z: '0.0' });
  const letters = (s) => ['X', 'Y', 'Z'].map((c) => s.indexOf(c)), at = letters(line([0, 0, 0])); for (const p of [[-115, 3, 9], [115.5, -11, -90.5], [-999.9, 40, -999.9]]) assert.deepEqual(letters(line(p)), at, 'the letters stand still');
  let writes = 0, text = ''; const el = { get textContent() { return text; }, set textContent(t) { writes++; text = t; } }, show = mapPosition(el);
  show([1, 2, 3]); show([1.01, 2, 3]); assert.equal(writes, 1, 'the page is touched only when a number changes'); show(null); assert.equal(text, '');
}
{ // running north is a smaller Z and running east a bigger X
  S.setLevel({ ...level, boxes: [{ min: [-100, -1, -100], max: [100, 0, 100], c: 0 }], pads: [], items: [] });
  const run = (f, s) => { const e = { p: [0, 0.01, 0], v: [0, 0, 0], ground: true }; for (let i = 0; i < 60; i++) S.move(e, { f, s, jump: false, yaw: 0 }, 1 / 60); return readout(e.p); };
  const north = run(1, 0), east = run(0, 1); assert(+north.Z < -5 && Math.abs(north.X) < 0.1, 'north'); assert(+east.X > 5 && Math.abs(east.Z) < 0.1, 'east');
}
for (const l of levels) { // standing at a start of any level it says the numbers that are in the level's file
  S.setLevel(l); let n = 0;
  for (const s of l.spawns) { const e = { p: [...s], v: [0, 0, 0], ground: true }; for (let i = 0; i < 30; i++) S.move(e, { f: 0, s: 0, jump: false, yaw: 0 }, 1 / 60);
    if (Math.hypot(e.p[0] - s[0], e.p[2] - s[2]) > 0.02) continue; // carried off, by a belt or down a slope
    const r = readout(e.p); near(+r.X, s[0], 0.08, `${l.id} X`); near(+r.Z, s[2], 0.08, `${l.id} Z`); near(+r.Y, e.p[1], 0.051, `${l.id} Y`); n++; }
  assert(n >= l.spawns.length / 2, `${l.id}: only ${n} of ${l.spawns.length} starts could be read`);
}
{ // the ice level: on a crow's nest it says what the plan says, and the plan's north is the smaller Z
  const ice = levels.find((l) => l.id === 'ice'); S.setLevel(ice);
  for (const { name, p: [x, z, up] } of plan.nests) { const e = { p: [x, up + 0.3, z], v: [0, 0, 0], ground: false }; for (let i = 0; i < 60; i++) S.move(e, { f: 0, s: 0, jump: false, yaw: 0 }, 1 / 60);
    const r = readout(e.p); assert.deepEqual([+r.X, +r.Z], [x, z], name); near(+r.Y, up, 0.15, `${name} Y`); }
  const Z = (name) => +readout([0, 0, plan.nests.find((n) => n.name === name).p[1]]).Z; assert(Z('north nest') < 0 && Z('south nest') > 0);
  assert(plan.north.every(([, z]) => z < 0) && plan.south.every(([, z]) => z > 0) && plan.E[0] > plan.W[0]);
}
{ // a room setting, off until the host turns it on; nothing else in the level changes with it
  const d = DIALS.coords; assert.match(d.about, /X grows to the east, Y is how high your feet are, and Z grows to the south/); assert.deepEqual([d.min, d.max, d.normal, d.words, !!d.more], [0, 1, 0, ['off', 'on'], false]);
  const plain = (l) => JSON.stringify({ ...l, rules: { ...l.rules, size: 1 } }); assert.equal(plain(tuned(level, { ...normal(), coords: 1 })), plain(level));
  // the page shows it only to somebody who is in a match and alive, and has a place for it
  const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), html = read('public/index.html'); assert.match(html, /<div class="hud" id="where"><\/div>/); assert.match(html, /body:not\(\.in\) #where \{ display: none \}/);
  assert.match(read('public/game.js'), /whereAmI\(alive && keep\.level\.dials\?\.coords \? me\.p : null\)/);
}
console.log('map position ok');
process.exit(0);
