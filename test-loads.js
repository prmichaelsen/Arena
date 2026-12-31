// The page's code loads: every name a file imports is there, once. The browser runs nothing at all otherwise, and a merge can
// leave a missing or doubled name behind without a conflict (arena.us.org was down for two minutes that way on 2026-12-31).
// `node test-loads.js`, 0.2 s.
import assert from 'node:assert/strict';
const { start } = await import('./public/game.js');
assert.equal(typeof start, 'function');
console.log('the page loads');
