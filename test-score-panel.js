// @scry.entry
// id: code.arena-score-panel-test~f352a949
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:scoreboard", "scoreboard", "topic:testing", "testing", "latency"]
// summary: >
//   Checks that ArenaCraft's scoreboard is there in the first picture after the press, for TAB and for a controller's SCORES button, with no timer running, that it
//   goes in the first picture after the button is let go, and that its numbers stay fresh while it is open. Also: test-score-panel.js, scorePanel(), plainBoard(), hud tick.
// rationale: The 100 ms timer of the other texts used to open it, and a player noticed the wait.
// applies: changing score-panel.js, changing when the scoreboard shows, changing the order of frame() in game.js
// seeded_questions:
//   - "What checks that the scoreboard opens at once?"
//   - "test-score-panel.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { controller } from './public/pad.js';
import { EVERY, plainBoard, scorePanel } from './public/score-panel.js';

globalThis.setInterval = globalThis.setTimeout = () => { throw new Error('the board must not wait for a timer'); };
const node = () => ({ style: {}, holds: null, filled: 0, replaceChildren(x) { this.holds = x; this.filled++; } }), there = (n) => n.style.display === 'block';
const PICTURE = 1000 / 60; let now = 1000, frags = 3;

{ // TAB, as game.js keeps it: a time while it is down, false when it is let go
  const n = node(), keys = {}, p = scorePanel(n, { open: () => keys.Tab, corner: () => '', fill: () => frags }), picture = () => p.frame(now += PICTURE);
  n.style.display = 'block'; picture(); assert(!there(n), 'left open by an earlier version of the page: closed');
  for (let i = 0; i < 20; i++) { // wherever between two fillings the press falls
    for (let k = 0; k < i; k++) picture();
    keys.Tab = now + 1; picture(); assert(there(n), 'there in the first picture after the press'); assert.equal(n.holds, frags, 'with the numbers of now');
    keys.Tab = false; picture(); assert(!there(n), 'gone in the first picture after it is let go'); frags++;
  }
  keys.Tab = now; picture(); const before = n.filled; for (let t = 0; t < 1000; t += PICTURE) { frags++; picture(); assert(there(n)); assert(frags - n.holds <= EVERY / PICTURE + 1, 'fresh while it is open'); }
  assert(n.filled - before <= 1000 / EVERY, 'and not written again in every picture');
}
{ // a controller: read in the same picture, before the panel
  const button = (pressed) => ({ pressed, value: +pressed }), pads = [{ connected: true, index: 0, id: 'Pad', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => button(false)) }];
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
  const hand = controller({ press() {}, gone() {}, menu: () => false }), n = node(), p = scorePanel(n, { open: () => hand.scores, corner: () => '', fill: () => 1 }), picture = () => { hand.poll(); p.frame(now += PICTURE); };
  picture(); assert(!there(n)); pads[0].buttons[8] = button(true); picture(); assert(there(n), 'SCORES: there in the same picture'); pads[0].buttons[8] = button(false); picture(); assert(!there(n));
}
{ // in the corner for whoever watches, in the middle at the end of the match
  let corner = '24px'; const n = node(), p = scorePanel(n, { open: () => true, corner: () => corner, fill: () => 1 }); p.frame(now); assert.deepEqual([n.style.left, n.style.top], ['min(24px, 2vw)', '24px']); corner = ''; p.frame(now += EVERY); assert.equal(n.style.left, '50%');
}
{ // what is in it when everybody plays for themselves
  const doc = { createElement: (tag) => ({ tag, style: {}, rows: [], cells: [], insertRow() { const r = doc.createElement('tr'); this.rows.push(r); return r; }, append(c) { this.cells.push(c); } }) };
  const text = (t) => t.rows.map((r) => r.cells.map((c) => c.textContent)), rows = [{ name: 'Ann', frags: 2, deaths: 1, points: 40, colour: '#fff' }];
  assert.deepEqual(text(plainBoard(doc, rows, false)), [['Fighter', 'Frags', 'Deaths'], ['Ann', 2, 1]]); assert.deepEqual(text(plainBoard(doc, rows, true)), [['Fighter', 'Points', 'Frags', 'Deaths'], ['Ann', 40, 2, 1]]);
}
{ // game.js asks in every picture, after it has read the controller, and nowhere else touches the board
  const js = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'); assert.match(js, /function frame\(now\) \{[^}]*readPad\(dt\); panel\.frame\(now\);/);
  assert.equal(js.split("$('board')").length - 1, 1); assert.match(js, /scorePanel\(\$\('board'\), \{ open: \(\) => joined && \(keys\.Tab \|\| hand\.scores \|\| over \|\| watching\b/);
}
console.log('score panel ok');
