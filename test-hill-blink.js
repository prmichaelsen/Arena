// @scry.entry
// id: code.arena-hill-blink-test~1baf6fac
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:king-of-the-hill", "king-of-the-hill"]
// summary: >
//   Plays two moves of King of the Hill and checks that the circle blinks for the last 5 seconds before each and at no other time, with the line at 0:05 when it starts. Also: test-hill-blink.js, hillLight.
// applies: >
//   changing hill-blink.js or how long a hill stays
// seeded_questions:
//   - "What checks when the hill blinks?"
//   - "test-hill-blink.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EVERY, WARN, hillLight } from './public/hill-blink.js';
import { status } from './public/objective.js';
import { MOVE } from './mode-hill.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60, shots = [];
{ // what the page gets in two moves of a real match
  const st = { mode: 'hill', level: 'sandbox' }, game = create(st, level, { send() {}, cast(m) { if (m.t === 's') shots.push(m.gm); } });
  const { id } = game.join('Me', 'key'); game.enter(id, false);
  for (let i = 0; i < (2 * MOVE / 1000 + 10) / DT; i++) { now += DT * 1000; game.tick(DT, now); }
  const marks = shots.map((gm) => gm.marks[0]), blinks = (m) => hillLight(m) !== 1;
  const starts = marks.filter((m, i) => i && blinks(m) && !blinks(marks[i - 1])), moved = marks.flatMap((m, i) => (i && `${m.p}` !== `${marks[i - 1].p}` ? [i] : []));
  assert.equal(moved.length, 2); assert.equal(starts.length, 2, 'once before each move');
  for (const m of starts) { assert(m.left <= WARN && m.left > WARN - 100, `it starts ${m.left} ms before the move`); assert.match(status('hill', { marks: [m] }, String, 1), /0:05$/); assert(hillLight(m) < 1, 'dark first, so that it shows at once'); }
  for (const i of moved) { assert(blinks(marks[i - 1]), 'up to the move'); assert(!blinks(marks[i]), 'the new one does not'); }
  for (const m of marks) assert.equal(blinks(m), m.left > 0 && m.left <= WARN, `${m.left} ms before the move`);
}
{ // two times a second: below the three flashes a second that can be a danger to some people
  let turns = 0; for (let t = WARN; t > 1; t--) if (hillLight({ k: 'zone', left: t }) !== hillLight({ k: 'zone', left: t - 1 })) turns++;
  assert.equal(turns, 2 * WARN / EVERY - 1); assert(1000 / EVERY < 3);
}
for (const m of [{ k: 'zone', name: 'A', left: 3000 }, { k: 'zone', name: 'B' }, { k: 'bomb', left: 3000 }, { k: 'flag', team: 0, left: 3000 }, { k: 'relic' }, { k: 'titan', by: 1 }]) assert.equal(hillLight(m), 1, `${m.k} ${m.name ?? ''} is not a hill`);
assert.equal(fs.readFileSync(new URL('public/objective.js', import.meta.url), 'utf8').match(/hillLight\(m\)/g)?.length, 1, 'the page draws with it');
console.log('the hill blinks for the 5 seconds before it moves, and only then');
