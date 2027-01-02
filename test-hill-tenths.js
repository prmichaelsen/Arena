// @scry.entry
// id: code.arena-hill-tenths-test~9a475663
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:king-of-the-hill", "king-of-the-hill", "topic:scoreboard", "scoreboard", "topic:testing", "testing"]
// summary: >
//   Checks that King of the Hill's scores have one decimal (7.6) on the compass bar, in the line of an upright phone and on the scoreboard, that they climb in
//   tenths, that 60.0 is never shown before the match is over, that the real total decides who wins, and that the other modes keep whole numbers.
//   Also: test-hill-tenths.js, pointsText(), tenths, points to the thousandth, tie at the end of the time.
// rationale: >
//   Whole seconds looked as if somebody who held the hill earned nothing (the originator, 2027-01-02).
// applies: >
//   changing how points are sent or written, giving another mode a decimal, changing who wins a match with points
// seeded_questions:
//   - "Which ArenaCraft mode shows its score with a decimal?"
//   - "Why is 60.0 never shown before King of the Hill ends?"
//   - "test-hill-tenths.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import { MODES, pointsText } from './public/modes.js';
import { split } from './public/compass.js';
import { pointsLine } from './public/objective.js';
import { MOVE } from './mode-hill.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60, who = (id) => `P${id}`;
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function match(mode, names = ['Me', 'Foe']) {
  const log = [], st = { mode, bots: 0 }, game = create(st, flat, { send() {}, cast: (m) => log.push(m) });
  const all = names.map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); return st.players[id]; });
  const tick = (dt = DT) => { now += dt * 1000; game.tick(dt, now); }, settle = () => { for (let i = 0; i < 10; i++) tick(); }, gm = () => log.findLast((m) => m.t === 's').gm;
  const shown = (p) => split({ mode, pts: gm().pts, mine: p, name: who, limit: 20 }).left.n; // at the left end of the compass bar
  return { st, all, log, tick, settle, gm, shown, over: () => log.find((m) => m.t === 'over'), put: (p, at) => Object.assign(p, { p: [...at], v: [0, 0, 0], dead: false }) };
}
const FAR = [0, 0.01, 0];

{ // it climbs in tenths while somebody holds the hill alone, and is the real total cut off after the first decimal
  const m = match('hill'), [me, foe] = m.all; m.settle(); m.put(foe, FAR); const seen = new Set(); m.st.m.pts = {};
  for (let i = 0; i < 7.65 / DT; i++) { m.put(me, m.gm().marks[0].p); m.tick(); seen.add(m.shown(me)); }
  assert.equal(m.shown(me), '7.6'); for (let i = 0; i <= 76; i++) assert(seen.has((i / 10).toFixed(1)), `${i / 10} was never shown`); assert.equal(m.shown(foe), '0.0');
  assert.match(pointsLine('hill', m.gm(), me.id, who), new RegExp(`^You 7\\.6  ·  P${foe.id} 0\\.0  ·  first to 60  ·  `), 'the line of an upright phone');
  assert.match(pointsLine('hill', m.gm(), foe.id, who), new RegExp(`^You 0\\.0  ·  P${me.id} 7\\.6  ·  `)); assert.equal(split({ mode: 'hill', pts: m.gm().pts, mine: foe, name: who, limit: 20 }).right.n, '7.6', 'the best of the others');
}
for (const dt of [1 / 60, 1 / 30, 0.0137, 0.05]) { // 60.0 comes with the end and not before, however long the server's steps are (0.05 s at most)
  const m = match('hill'), [me, foe] = m.all; m.settle(); m.st.m.pts[me.id] = 55; let last;
  for (let t = 0; t < 10 && !m.over(); t += dt) { last = m.shown(me); assert(+last < 60, `${last} while it goes on`); m.put(foe, FAR); m.put(me, m.gm().marks[0].p); m.tick(dt); }
  assert.deepEqual(m.over(), { t: 'over', id: me.id, name: 'Me' }); assert(m.st.m.pts[me.id] >= MODES.hill.to); assert.equal(last, '59.9');
  for (let i = 0; i < 20; i++) m.tick(dt); assert.equal(m.shown(me), '60.0', 'what it ends on');
}
{ // just short of 60 is not won and not shown as 60
  const m = match('hill'), [me, foe] = m.all; m.settle(); m.st.m.moves = now + MOVE; m.put(me, FAR); m.put(foe, [20, 0.01, 0]); m.st.m.pts[me.id] = 59.9996; m.settle(); assert.equal(m.shown(me), '59.9'); assert(!m.over());
}
{ // when the time is up the real total decides, also within one second and within one tenth, whatever the frags say; the page has the same one first
  for (const [a, b] of [[7.2, 7.6], [7.61, 7.64]]) {
    const m = match('hill'), [me, foe] = m.all; m.settle(); m.put(me, FAR); m.put(foe, [20, 0.01, 0]); Object.assign(m.st.m.pts, { [me.id]: a, [foe.id]: b }); me.frags = 9; m.settle();
    const pts = new Map(m.gm().pts); assert(pts.get(foe.id) > pts.get(me.id)); m.st.m.ends = now; m.tick(); assert.equal(m.over()?.id, foe.id, `${b} beats ${a}`);
  }
}
{ // every other mode with points keeps whole ones, sent and written
  const m = match('relic'), [me] = m.all; m.settle(); m.st.m.pts[me.id] = 7.64; m.settle(); assert.equal(new Map(m.gm().pts).get(me.id), 7); assert.equal(m.shown(me), '7');
  assert.deepEqual(Object.keys(MODES).filter((id) => MODES[id].tenths), ['hill']); for (const id of Object.keys(MODES)) assert.equal(pointsText(id, 7), id === 'hill' ? '7.0' : '7');
  for (let i = 0; i <= 600; i++) assert.equal(pointsText('hill', i / 10), (i / 10).toFixed(1), 'no tenth is lost to the way numbers are kept');
}
assert.match(fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'), /points: pointsText\(mode, pointsOf\(w\.id\)\)/, 'the scoreboard writes them so too');
S.setLevel(level); console.log('King of the Hill shows tenths, 60.0 only at the end, and the real total wins');
