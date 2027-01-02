// @scry.entry
// id: code.arena-flag-plates-test~acc1ecf0
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:ice-level", "ice-level", "topic:tests", "tests"]
// summary: >
//   Checks that the plates under ArenaCraft's two flags show only in Capture the Flag: no level has one built into it, the floor there is
//   level on the ice level, and no other mode gives the page a flag to draw. Also: flag.js, land.plates, pink and cyan plates, magenta
//   plate, flag stand, objective markers only where the objective is.
// rationale: >
//   The ice level once had its plates among its boxes, so they stood there in every mode.
// applies: >
//   changing the flag's stand, adding a level with bases, drawing something for one match mode only
// seeded_questions:
//   - "Why are there no pink and cyan plates in free-for-all?"
//   - "flag plates only in Capture the Flag"
// @scry.entry.end
// `node test-flag-plates.js`
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { MODES } from './public/modes.js';
import { flags } from './flag-places.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
{ // no small block lies where a flag stands, on any level
  for (const l of S.allLevels(level)) { S.setLevel(l); for (const { p } of flags(l.id)) {
    const on = l.boxes.filter((b) => [0, 2].every((i) => b.max[i] - b.min[i] < 5 && b.min[i] < p[i] + 1.3 && b.max[i] > p[i] - 1.3) && Math.abs(b.max[1] - p[1]) < 1.2);
    assert.equal(on.length, 0, `${l.id}: a plate is built in at ${p}`); } }
  const ice = S.allLevels(level).find((l) => l.id === 'ice'); S.setLevel(ice); assert(ice.land.plates > 0, 'the page is not told to draw the plates');
  for (const { p } of flags('ice')) for (let i = 0; i < 16; i++) for (const r of [0.6, 1.2, 2]) { const y = p[1] + 1 - S.rayWorld([p[0] + Math.sin(i * Math.PI / 8) * r, p[1] + 1, p[2] + Math.cos(i * Math.PI / 8) * r], [0, -1, 0]); assert(Math.abs(y - p[1]) < 0.06, `the floor is at ${y} beside the flag at ${p}`); }
  console.log('no level has a plate built in');
}
{ // public/flag.js draws one for each mark of a flag: only Capture the Flag has them
  const seen = []; for (const mode of Object.keys(MODES)) {
    const log = [], g = create({ level: 'ice', mode, bots: 4 }, level, { send: (to, m) => log.push(m), cast: (m) => log.push(m) }), { id } = g.join('X', 'key'); g.enter(id, false);
    for (let i = 0; i < 60; i++) { now += 50; g.tick(0.05, now); }
    const marks = log.filter((m) => m.t === 's').flatMap((m) => m.gm?.marks ?? []).filter((m) => m.k === 'flag'); if (marks.length) seen.push(mode);
  }
  assert.deepEqual(seen, ['flag']); console.log(`of ${Object.keys(MODES).length} modes only Capture the Flag draws them`);
}
