// The page tells Dark Reader and extensions like it to leave its colours alone (public/ownlook.js): they painted the crosshair black.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ownLook } from './public/ownlook.js';
const read = (f) => readFileSync(new URL(`./public/${f}`, import.meta.url), 'utf8'), page = read('index.html');
assert(page.includes('<meta name="darkreader-lock">') && page.indexOf('darkreader-lock') < page.indexOf('<style>'), 'the mark is there before the styles');
assert(/#cross \{[^}]*linear-gradient\(#fff,#fff\) 50%\/3px 23px/.test(page), 'the crosshair is white');
assert(/^\s*ownLook\(\);/m.test(read('game.js')), 'a page already open gets the mark too');
const head = [], doc = { querySelector: (q) => (assert.equal(q, 'meta[name="darkreader-lock"]'), head.find((e) => e.name === 'darkreader-lock') ?? null), createElement: (tag) => ({ tag }), head: { append: (e) => head.push(e) } };
ownLook(doc); ownLook(doc);
assert.deepEqual(head, [{ tag: 'meta', name: 'darkreader-lock' }], 'once, however often the game updates');
console.log('the page keeps its own colours');
