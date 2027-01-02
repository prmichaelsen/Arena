// @scry.entry
// id: code.arena-outbreak-voice-test~1c4c7303
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak", "topic:announcer", "announcer"]
// summary: >
//   Plays Outbreak in the simulator with one page for each player and checks that the announcer says "You are infected" to whoever turns and to nobody else, what is said at the start of a round, and that the recordings are there. Also: test-outbreak-voice.js, tellOutbreak.
// applies: >
//   changing what is said in Outbreak, a red test-outbreak-voice.js
// seeded_questions:
//   - "What checks that only the infected player hears the line?"
//   - "test-outbreak-voice.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OUTBREAK_LINES, tellOutbreak } from './public/outbreak-voice.js';
import { lineFile } from './public/teams.js';
import { REST, ROUND } from './mode-outbreak.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60;
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
const pages = new Map(), sides = new Map(); let due = [];
function page(me) { // what one player hears and sees
  const p = { said: [], notes: [], large: [] }; pages.set(me, p);
  p.of = { me, side: () => sides.get(me), name: (id) => `P${id}`, note: (t) => p.notes.push(t), big: (t) => p.large.push(t), say: (t) => p.said.push(t), sayAfter: (t) => p.said.push(t), after: (f, ms) => due.push([now + ms, f]) };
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
{ // turning: the one who turned, and nobody else
  const [z] = sick(), [p, q] = well();
  wipe(); strike(z, p); assert.deepEqual(said(), [[p.id, 'You are infected']]);
  for (const [id, { notes }] of pages) assert.deepEqual(notes, id === p.id ? [] : [`P${z.id} infected P${p.id}`], 'the others keep their line in the feed');
  wipe(); strike(p, q); assert.deepEqual(said(), [[q.id, 'You are infected']], 'and whoever they infect');
  const [r] = well(); wipe(); put(r, [0, 0.01, 0], { hp: 1 }); game.message(r.id, { t: 'fire', w: 'rocket', d: [0, -1, 0] }); run(0.3); assert(r.dead && !r.sick); assert.deepEqual(said(), [], 'dying by your own hand is no infection');
  run(3); wipe(); run(ROUND / 1000); run(REST / 1000); assert.equal(said().length, 4); assert(!said().flat().includes('You are infected'), 'a new round is no infection, also for a survivor who starts it infected');
}
{ // the last of the infected leaves: someone is chosen, and is told
  run(2); while (well().length < 3) run(1); apart(); wipe(); const [z] = sick(); game.away(z.id); run(11); /* whoever drops out has 10 s to come back */ const [next] = sick(); assert(next && next !== z); assert.deepEqual(said(), [[next.id, 'You are infected']]);
  assert.deepEqual(pages.get(well()[0].id).notes, [`P${next.id} is infected`]);
}
{ // the page: the recordings, the lines it loads, and the large text as it was
  for (const t of OUTBREAK_LINES) assert(fs.statSync(new URL(`.${lineFile(t)}`, import.meta.url)).size > 10000, `no recording of "${t}"`);
  const js = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'); assert.match(js, /LINES = \[[^\]]*OUTBREAK_LINES/); assert.match(js, /outbreak\(m\) \{ tellOutbreak\(m, \{ me: myId,/); assert.match(js, /if \(turned\) big\('You are infected', 2600\)/);
}
console.log('Outbreak: "You are infected" is said to whoever turns and to nobody else; each hears their side at the start of a round');
