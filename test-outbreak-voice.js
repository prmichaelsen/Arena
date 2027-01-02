// @scry.entry
// id: code.arena-outbreak-voice-test~1c4c7303
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak", "topic:announcer", "announcer"]
// summary: >
//   Plays Outbreak in the simulator with one page for each player and checks that the announcer says "Infected" to whoever turns and to nobody else, that the others hear the right number of survivors left and no line over another, what is said at the start of a match, what is written for each side at the end of a round, and that the recordings are there. Also: test-outbreak-voice.js, tellOutbreak.
// applies: >
//   changing what is said in Outbreak, a red test-outbreak-voice.js
// seeded_questions:
//   - "What checks that only the infected player hears the line?"
//   - "test-outbreak-voice.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LINES, MODE_LINES } from './public/announcer.js';
import { COUNT_LINES, OUTBREAK_LINES, countLine, endOf, lastWord, tellOutbreak } from './public/outbreak-voice.js';
import { lineFile } from './public/teams.js';
import { ROUND } from './mode-outbreak.js';
import { REST } from './round-break.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60;
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
const pages = new Map(), sides = new Map(); let due = [];
const TALK = 2200; // ms: about as long as the longest line
function page(me) { // what one player hears and sees
  const p = { said: [], notes: [], large: [], until: 0 }; pages.set(me, p);
  const say = (t) => { p.said.push(t); p.until = now + TALK; }, after = (f, ms) => due.push([now + ms, f]);
  const next = lastWord({ busy: () => p.until - now, say: (t) => { assert(now >= p.until, `"${t}" over another line`); say(t); }, after });
  p.of = { me, side: () => sides.get(me), name: (id) => `P${id}`, note: (t) => p.notes.push(t), big: (t) => p.large.push(t), say, next, after };
}
const st = { mode: 'outbreak', bots: 0 }, game = create(st, flat, { send() {}, cast(m) {
  if (m.t === 'who') for (const w of m.ps) sides.set(w.id, w.side);
  if (m.t === 'outbreak') for (const p of pages.values()) tellOutbreak(m, p.of);
} });
const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); const ready = due.filter(([t]) => t <= now); due = due.filter(([t]) => t > now); for (const [, f] of ready) f(); } };
const wipe = () => { for (const p of pages.values()) p.said.length = p.notes.length = p.large.length = 0; };
const said = () => [...pages].filter(([, p]) => p.said.length).map(([id, p]) => [id, ...p.said]);
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, ...more });
const four = ['A', 'B', 'C', 'D'].map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); page(id); return st.players[id]; }); page(0); // 0: the big screen, which only watches
const sick = () => four.filter((p) => p.sick && !p.away), well = () => four.filter((p) => !p.sick && !p.away);
const apart = () => four.forEach((f, i) => put(f, [i * 20 - 30, 0.01, 40], { hp: 100 }));
const strike = (by, who) => { apart(); put(by, [0, 0.01, 0]); put(who, [0, 0.01, -12], { hp: 60 }); game.message(by.id, { t: 'fire', w: 'dash', d: [0, 0, -1] }); run(0.5); assert(who.sick, 'the dash did not kill'); };

st.nextMode = { id: 'outbreak', at: now }; run(1); assert.equal(sick().length, 1);
{ // the start of a round: each hears their own side
  for (const p of four) assert.equal(pages.get(p.id).said.at(-1), p.sick ? 'You start infected' : 'Survive');
  assert.deepEqual(pages.get(0).said, [], 'whoever watches hears nothing');
}
const heard = (who, line, ...others) => assert.deepEqual(said(), four.map((p) => [p.id, p === who ? 'Infected' : line]).filter((x) => x[1]), ...others);
{ // turning: the one who turned hears that, the others how many survivors are left
  const [z] = sick(), [p, q] = well();
  run(3); wipe(); strike(z, p); heard(p, 'Two survivors remaining');
  for (const [id, { notes }] of pages) assert.deepEqual(notes, id === p.id ? [] : [`P${z.id} infected P${p.id}`], 'the others keep their line in the feed');
  run(3); wipe(); strike(p, q); heard(q, 'One survivor remaining');
  const [r] = well(); run(3); wipe(); put(r, [0, 0.01, 0], { hp: 1 }); game.message(r.id, { t: 'fire', w: 'rocket', d: [0, -1, 0] }); run(0.3); assert(r.dead && !r.sick); assert.deepEqual(said(), [], 'dying by your own hand is no infection');
  run(3); wipe(); strike(q, r); run(3); assert.deepEqual(said(), four.map((p) => [p.id, ...(p === r ? ['Infected'] : []), 'Everyone is infected']), 'the last one ends the round: that is said, and no count of nobody'); assert(pages.get(z.id).large.includes('Everyone is infected'));
  run(REST / 1000); wipe(); run(ROUND / 1000); run(REST / 1000); assert.deepEqual(said(), [], 'a new round is no infection, also for a survivor who starts it infected, and what each side is to do comes with the countdown (round-break.js)');
}
{ // two turn at once: the count that waits gives way to the newer one
  run(3); const [z] = sick(), [p, q] = well(); wipe(); apart(); strike(z, p); strike(z, q); run(6);
  for (const x of four.filter((f) => f !== p && f !== q)) assert.deepEqual(pages.get(x.id).said, ['Two survivors remaining', 'One survivor remaining']);
  assert.deepEqual(pages.get(p.id).said, ['Infected', 'One survivor remaining']); assert.deepEqual(pages.get(q.id).said, ['Two survivors remaining', 'Infected'], 'my own line cuts a count off');
  const spoke = []; let free = 0; const w = lastWord({ busy: () => free - now, say: (l) => { spoke.push(l); free = now + TALK; }, after: (f, ms) => due.push([now + ms, f]) });
  w.say('a'); w.say('b'); w.say('c'); run(6); assert.deepEqual(spoke, ['a', 'c']); w.say('d'); w.say('e'); w.clear(); run(6); assert.deepEqual(spoke, ['a', 'c', 'd']);
}
{ // the last of the infected leaves: someone is chosen, and is told
  while (well().length < 3) run(1); run(2); apart(); wipe(); const [z] = sick(); game.away(z.id); run(11); /* whoever drops out has 10 s to come back */ const [next] = sick(); assert(next && next !== z);
  assert.deepEqual(said().filter(([id]) => id !== z.id), four.filter((p) => p !== z).map((p) => [p.id, p === next ? 'Infected' : 'Two survivors remaining'])); assert.deepEqual(pages.get(well()[0].id).notes, [`P${next.id} is infected`]);
}
{ // bots play it out: every number said is the number of survivors there are at that moment
  let left = null, turns = 0; const counts = [], all = { mode: 'outbreak', bots: 10 }; let until = 0;
  const other = create(all, flat, { send() {}, cast(m) { if (m.t !== 'outbreak') return; if (m.what === 'turned') { turns++; left = Object.values(all.players).filter((p) => !p.dummy && !p.flyer && !p.wander && !p.board && !p.sick && !p.away && !p.paused).length; assert.equal(m.left, left); }
    tellOutbreak(m, { me: -1, side: () => 'well', name: String, note() {}, big() {}, say() {}, next, after: (f, ms) => due.push([now + ms, f]) }); } });
  const next = lastWord({ busy: () => until - now, say: (l) => { until = now + TALK; if (!l.includes('remaining')) return; counts.push(l); assert.equal(l, COUNT_LINES[left - 1], 'an old number'); }, after: (f, ms) => due.push([now + ms, f]) });
  const { id } = other.join('Me', 'key-me'); other.enter(id, false);
  for (let i = 0; i < 160 / DT; i++) { now += DT * 1000; other.tick(DT, now); const ready = due.filter(([t]) => t <= now); due = due.filter(([t]) => t > now); for (const [, f] of ready) f(); }
  assert(turns > 8 && counts.length > 4, `${turns} turns, ${counts.length} counts`); const many = Object.values(all.players).filter((p) => !p.dummy && !p.flyer && !p.wander && !p.board).length; assert.equal(many, 11); console.log(`${many} in a room: ${turns} turned, ${counts.length} counts said, each right when it was said: ${counts.slice(0, 6).join(', ')}`);
}
assert.deepEqual(['well', 'sick', undefined].map((side) => endOf(3, side)), ['Round won  ·  3 survived', 'Round lost  ·  3 survived', '3 survived']); assert.equal(endOf(0, 'sick'), 'The infected win this round');
assert.equal(countLine(0), null); assert.equal(countLine(1), 'One survivor remaining'); assert.equal(countLine(10), 'Ten survivors remaining'); assert.equal(countLine(11), null);
{ // the page: the recordings, the lines it loads, and the large text as it was
  for (const t of [...OUTBREAK_LINES, ...COUNT_LINES]) assert(fs.statSync(new URL(`.${lineFile(t)}`, import.meta.url)).size > 10000, `no recording of "${t}"`);
  const js = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'); for (const t of OUTBREAK_LINES) assert(LINES.includes(t), t); for (const t of COUNT_LINES) assert(MODE_LINES.outbreak.includes(t), t); assert.match(js, /outbreak\(m\) \{ tellOutbreak\(m, \{ me: myId,/); assert.match(js, /if \(turned\) big\('You are infected', 2600\)/);
}
console.log('Outbreak: "Infected" is said to whoever turns and to nobody else, the others hear how many survivors are left; each hears their side at the start of a match');
