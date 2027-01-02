// @scry.entry
// id: code.arena-outbreak-countdown-test~3453e8a9
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak", "topic:announcer", "announcer", "topic:countdown", "countdown"]
// summary: >
//   Plays Outbreak rounds in the simulator with one page for each player and checks the spoken countdown: "Ten" to "One" in time with the round's clock, that it stops when the last survivor turns, that "Survivors win this round" is said only when survivors remain, that the next round is counted in after it, and that no line cuts "Infected" off. Also: test-outbreak-countdown.js.
// applies: >
//   changing what is said at the end of an Outbreak round, a red test-outbreak-countdown.js
// seeded_questions:
//   - "What checks Outbreak's spoken countdown?"
//   - "test-outbreak-countdown.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MODE_LINES, inTurn } from './public/announcer.js';
import { NUMBERS, TALLY_LINES, WON, countdown } from './public/outbreak-countdown.js';
import { ALL, INFECTED, START, lastWord, tellOutbreak } from './public/outbreak-voice.js';
import { clip } from './tools/clip-length.js';
import { lineFile } from './public/teams.js';
import { ROUND } from './mode-outbreak.js';
import { COUNT, REST, RESULT } from './round-break.js';
import { BREAK_LINES, roleOf, roundBreak } from './public/round-break.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60, TEN = [...NUMBERS].reverse(), IN = ['Next round', 'Three', 'Two', 'One', 'Go'];
const file = (t) => new URL(`.${lineFile(t)}`, import.meta.url), length = (t) => clip(fs.readFileSync(file(t))) * 1000;
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
const pages = new Map(), sides = new Map(); let due = [], gm = null;
const later = (f, ms) => due.push([now + ms, f]);
function page(me) { // what one player hears: { t: the line, at, left: ms on the round's clock, end: when it fell silent }
  const p = { heard: [], until: 0, get said() { return p.heard.map((h) => h.t); } }; pages.set(me, p);
  const hush = () => { const l = p.heard.at(-1); if (l && l.end > now) l.end = now; };
  const say = (t) => { hush(); p.until = now + length(t); p.heard.push({ t, at: now, left: gm?.round ?? 0, end: p.until }); }, busy = () => p.until - now;
  const next = lastWord({ busy, say, after: later }), side = () => sides.get(me);
  p.tally = countdown({ say, next, busy, hush, plays: () => !!side() });
  p.rounds = roundBreak({ big() {}, say, next, turn: inTurn({ busy, say, after: later, now: () => now }).say, role: (g) => roleOf('outbreak', g, side()) });
  p.of = { me, side, name: String, note() {}, big() {}, say, next, after: later, counting: p.tally.counting };
}
const st = { mode: 'outbreak', bots: 0 }, game = create(st, flat, { send() {}, cast(m) {
  if (m.t === 'who') for (const w of m.ps) sides.set(w.id, w.side);
  if (m.t === 's') { gm = m.gm; for (const p of pages.values()) { p.tally.clock(gm); p.rounds.clock(gm); } }
  if (m.t === 'outbreak') for (const [id, p] of pages) { tellOutbreak(m, p.of); p.tally.news(m, id); }
} });
const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); const ready = due.filter(([t]) => t <= now); due = due.filter(([t]) => t > now); for (const [, f] of ready) f(); } };
const until = (ms) => { for (let i = 0; i < 90 / DT && !(st.m.until - now <= ms && !st.m.rest); i++) run(DT); assert(!st.m.rest && Math.abs(st.m.until - now - ms) < 40, 'the clock never came there'); };
const wipe = () => { for (const p of pages.values()) p.heard.length = 0; };
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, ...more });
const four = ['A', 'B', 'C', 'D'].map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); page(id); return st.players[id]; }); page(0); // 0: the big screen, which only watches
const sick = () => four.filter((p) => p.sick), well = () => four.filter((p) => !p.sick);
const strike = (by, who) => { four.forEach((f, i) => put(f, [i * 20 - 30, 0.01, 40], { hp: 100 })); put(by, [0, 0.01, 0]); put(who, [0, 0.01, -12], { hp: 60 }); game.message(by.id, { t: 'fire', w: 'dash', d: [0, 0, -1] }); for (let i = 0; i < 30 && !who.sick; i++) run(DT); assert(who.sick, 'the dash did not kill'); };
const start = (p) => (p.sick ? START.sick : START.well);

st.nextMode = { id: 'outbreak', at: now }; run(1); assert.equal(sick().length, 1); assert(pages.get(four[0].id).said.every((t) => !IN.includes(t)), 'the first round of a match is not a next one');
{ // the clock runs out: ten numbers a second apart, each when the clock on the screen shows it, then the survivors' line, then the next round
  until(10100); wipe(); run(0.05); for (const p of pages.values()) assert.deepEqual(p.said, [], 'nothing before the clock shows 0:10');
  until(200); run(0.2 + REST / 1000 + 5);
  for (const f of four) {
    const { heard, said } = pages.get(f.id); assert.deepEqual(said, [...TEN, WON, ...IN, start(f)]);
    heard.slice(0, 10).forEach((h, i) => { const shown = 10 - i; assert(h.left <= shown * 1000 && h.left > shown * 1000 - 80, `"${h.t}" with ${h.left} ms on the clock`); });
    for (const h of heard) assert(Math.abs(h.end - h.at - length(h.t)) < 1, `"${h.t}" was cut off`);
    assert(heard[10].at - heard[9].at < 1100 && Math.abs(heard[11].at - heard[10].at - RESULT) < 50 && Math.abs(heard[15].at - heard[10].at - REST) < 60, 'the survivors win when the clock is at zero, and the next round is called when people are at their starts, and "Go" when it begins');
    for (const i of [13, 14, 15]) assert(Math.abs(heard[i].at - heard[i - 1].at - 1000) < 40, 'a second apart');
  }
  assert.deepEqual(pages.get(0).said, IN, 'whoever only watches hears the next round being counted in');
}
{ // the last survivor turns at four seconds and a bit: no number after that, and nobody has won
  const [z] = sick(); while (well().length > 1) { strike(z, well()[0]); run(3); } const [last] = well();
  until(4600); wipe(); until(3700); strike(z, last); run(0.1); const at = now; assert(st.m.rest, 'the round is over');
  for (const f of four) { const { heard } = pages.get(f.id); assert.deepEqual(heard.map((h) => h.t).filter((t) => t !== INFECTED), ['Four']); if (f !== last) assert(heard.every((h) => h.end <= at), 'the number being said ends with the round'); }
  assert.equal(pages.get(last.id).said.at(-1), INFECTED); wipe(); run(REST / 1000 + 4);
  for (const f of four) assert.deepEqual(pages.get(f.id).said.filter((l) => l !== ALL), [...IN, start(f)], 'no winners');
}
{ // others turn during the countdown: it goes on, without the count of survivors, and "Infected" is said to the end
  const [z] = sick(), [p, q] = well(); until(13000); strike(z, p); until(10600); wipe(); strike(z, q); until(8500);
  for (const f of four) assert.deepEqual(pages.get(f.id).said.filter((t) => NUMBERS.includes(t)), f === q ? ['Nine'] : ['Ten', 'Nine'], 'a number gives way to my own "Infected"');
  for (const h of pages.get(q.id).heard) if (h.t === INFECTED) assert(Math.abs(h.end - h.at - length(INFECTED)) < 1, '"Infected" was cut off');
  for (const f of four) assert(!pages.get(f.id).heard.some((h) => h.t.includes('remaining') && h.at > now - 1400), 'no count of survivors while numbers are said');
  until(100); wipe(); run(REST / 1000 + 5); for (const f of four) assert.deepEqual(pages.get(f.id).said, [WON, ...IN, start(f)]);
}
{ // one alone: who comes in during a second waits for the next; a mode that ends, or a match that is over, ends the count; a lost second is not made up for
  const said = []; let busy = 0, hushed = 0; const c = countdown({ say: (t) => { said.push(t); busy = 500; }, next: { say: (t) => said.push(t), clear() {} }, busy: () => busy, hush: () => { hushed++; busy = 0; }, plays: () => true });
  const at = (round, well = 1) => c.clock({ round, well });
  at(6400); assert(c.counting()); assert.deepEqual(said, []); at(5990); at(5500); at(3200); assert.deepEqual(said, ['Six', 'Four']); c.clock(null); assert(!c.counting()); assert.equal(hushed, 1, 'the match is over: silence for its own line');
  c.news({ what: 'end', left: 2 }); c.news({ what: 'round', n: 1 }); assert.deepEqual(said.slice(2), [WON], 'a new match is no next round'); at(75000); at(10001); assert.equal(said.length, 3); at(10000); assert.equal(said.at(-1), 'Ten'); at(9000, 0); assert.equal(said.at(-1), 'Ten', 'nobody is left to count for');
}
{ // the page and the recordings
  for (const t of NUMBERS) assert(length(t) > 400 && length(t) < 950, `"${t}" takes ${length(t)} ms`); for (const t of TALLY_LINES) assert(fs.existsSync(file(t)), t); assert(length(WON) < RESULT, 'it is over before the next round'); assert(length('Next round') < COUNT - 3000, 'and so is that before "Three"');
  const js = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8');
  for (const t of [...TALLY_LINES, ...BREAK_LINES]) assert(MODE_LINES.outbreak.includes(t), t); assert.match(js, /tally\.clock\(over \|\| mode !== 'outbreak' \? null : gm\)/); assert.match(js, /tally\.news\(m, myId\)/); assert.match(js, /quiet: \(\) => out\(\) \|\| tally\.counting\(\) \|\| rounds\.counting\(\)/);
}
console.log('Outbreak: "Ten" to "One" with the clock, then "Survivors win this round"; it stops when the last survivor turns');
