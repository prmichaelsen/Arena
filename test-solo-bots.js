// @scry.entry
// id: code.arena-test-solo-bots~d21b8cb4
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:bots", "bots", "topic:mirewood", "mirewood", "topic:testing", "testing"]
// summary: >
//   Test of how many bots come by themselves on each ArenaCraft level: four on Mirewood when everyone plays for themselves (`soloBots`), as many as its `fill` says in the team modes and elsewhere, and exactly the number somebody has set. Also: default bot count, automatic, number of bots, fill, King of the Hill, free for all, balanceBots.
// rationale: >
//   Keeps a level's own default from leaking into team modes, other levels or a number set in Settings.
// applies: >
//   changing how many bots a level starts with, adding a match mode, changing balanceBots in sim.js
// seeded_questions:
//   - "How many bots does Mirewood start with?"
//   - "How do I give a level its own number of bots?"
//   - "soloBots fill default bot count"
// @scry.entry.end
// How many bots come by themselves: on Mirewood four when everyone plays for themselves (`soloBots`), and as many as ever in the team
// modes, on every other level, and when somebody has set a number. `node test-solo-bots.js`. Drives sim.js directly.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { MODES } from './public/modes.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
function arena(st, people = 1) {
  const game = create(st, level, { send() {}, cast() {} }), ids = [];
  const join = () => { const { id } = game.join(`P${ids.length}`, `key-of-person-${ids.length}`); game.enter(id, false); ids.push(id); };
  const settle = () => { for (let i = 0; i < 60 * 8; i++) { now += 1000 / 60; game.tick(1 / 60, now); } return Object.values(st.players).filter((p) => p.bot && !p.dummy && !p.flyer && !p.wander && !p.board).length; };
  for (let i = 0; i < people; i++) join();
  return { game, ids, join, settle };
}
const solo = Object.keys(MODES).filter((m) => !MODES[m].teams && !MODES[m].needs), /* Firefight has a number of its own, test-firefight.js */ team = Object.keys(MODES).filter((m) => MODES[m].teams);
assert.deepEqual(solo, ['deathmatch', 'hill', 'relic', 'titan', 'outbreak'], 'a new mode for everyone on their own also gets 4 bots on Mirewood: is that right for it?');

for (const mode of solo) assert.equal(arena({ level: 'mirewood', mode }).settle(), 4, `${mode} on Mirewood`);
for (const mode of team) assert.equal(arena({ level: 'mirewood', mode }).settle(), 7, `${mode} on Mirewood: 8 fighters, as before`);
{ // four whoever joins, until everyone together would be more than eight
  const a = arena({ level: 'mirewood', mode: 'hill' }), seen = [a.settle()]; while (a.ids.length < 8) { a.join(); seen.push(a.settle()); }
  assert.deepEqual(seen, [4, 4, 4, 4, 3, 2, 1, 0]);
}
{ // a number somebody has set wins, and 'automatic' brings the four back
  const st = { level: 'mirewood', mode: 'hill' }, a = arena(st); a.settle();
  for (const n of [7, 1, 0]) { a.game.message(a.ids[0], { t: 'bots', n }); assert.equal(a.settle(), n, `set to ${n}`); }
  a.game.message(a.ids[0], { t: 'bots', n: 'auto' }); assert.equal(a.settle(), 4);
  // and a change of mode or level brings the usual number there
  a.game.message(a.ids[0], { t: 'mode', id: 'teams' }); assert.equal(a.settle(), 7, 'to Teams');
  a.game.message(a.ids[0], { t: 'mode', id: 'hill' }); assert.equal(a.settle(), 4, 'back to King of the Hill');
  a.game.message(a.ids[0], { t: 'choose', id: 'gulch' }); assert.equal(a.settle(), 7, 'to Gulch');
  a.game.message(a.ids[0], { t: 'choose', id: 'mirewood' }); assert.equal(a.settle(), 4, 'back to Mirewood');
}
{ // every other level fills up to its `fill`, or to five
  const counts = {};
  for (const l of S.allLevels(level)) if (l.id !== 'mirewood') {
    assert.equal(l.soloBots, undefined, l.id); const n = arena({ level: l.id, mode: 'hill' }).settle(); counts[l.id] = n;
    assert.equal(n, l.noBots ? 0 : Math.max(5, l.fill ?? 0) - 1, l.id);
  }
  console.log('King of the Hill, one person: mirewood 4 bots,', Object.entries(counts).map(([id, n]) => `${id} ${n}`).join(', '));
}
console.log('solo bots ok');
