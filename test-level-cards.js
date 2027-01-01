// @scry.entry
// id: code.arena-test-level-cards~dd627a27
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:level-card", "level-card", "topic:menu", "menu", "topic:testing", "testing"]
// summary: >
//   Test that every ArenaCraft level has a picture out of the game on its card in the Levels menu: a JPEG of 780x288 pixels and at most 90 kB in assets/, one of its own,
//   and that the list of levels stays small. Also: card-<level>-1.jpg, thumbnail, level picture, no overview map, new level without a picture.
// rationale: >
//   A level without a picture falls back to a plan from above, which nobody notices until they open the menu.
// applies: >
//   adding a level, taking a new picture for a level's card, changing what the page is told about the levels
// seeded_questions:
//   - "Why does test-level-cards.js fail for my new level?"
//   - "arena level card picture size"
// @scry.entry.end
// Every level has a picture of its own on its card. How to take one: agent/design/mocks/level-cards/README.md. `node test-level-cards.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import level from './level.js';
import * as sim from './sim.js';

// width and height, from the frame header of a JPEG
function size(b) {
  assert(b[0] === 0xff && b[1] === 0xd8, 'not a JPEG');
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
}

const { menu } = sim.create({ level: 'orbit', bots: 0 }, level, { cast() {}, send() {} }).level, seen = new Map();
assert(menu.length >= 10, 'no menu');
for (const { id, card } of menu) {
  assert(card, `${id} has no \`card\`: agent/design/mocks/level-cards/README.md says how to take its picture`);
  assert(fs.existsSync(`assets/${card}`), `${id}: assets/${card} is missing`);
  const b = fs.readFileSync(`assets/${card}`), same = seen.get(b.toString('base64'));
  assert.deepEqual(size(b), [780, 288], `${card} has another size`); assert(b.length <= 90000, `${card} is ${b.length} bytes`);
  assert(!same, `${id} has the picture of ${same}`); seen.set(b.toString('base64'), id);
}
assert(JSON.stringify(menu).length < 6000, 'the list of levels carries more than names, texts and pictures'); // with plans it was 172,000
console.log(`ok: ${menu.length} levels, each with a picture of its own`);
process.exit();
