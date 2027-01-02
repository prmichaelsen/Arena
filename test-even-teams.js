// @scry.entry
// id: code.arena-even-teams-test~0d080248
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:teams", "teams", "topic:bots", "bots", "topic:testing", "testing"]
// summary: >
//   Checks that bots keep both teams of ArenaCraft's team modes the same size: with every number of bots the host can set, with one to three people, when people come, leave or sit paused in the menu, and that a deathmatch has exactly the number that was set. Also: test-even-teams.js, uneven teams, 4 against 3, 4 vs 3, fixed number of bots, Automatic, paused player not counted, second tab, out, SETTLE, notice, topUp, turncoat, teams.js, balanceBots.
// rationale: >
//   A fixed number of bots and a paused second tab each left one side a fighter short on 2027-01-02.
// applies: >
//   changing how many bots there are, adding a team mode, changing teams.js or what pausing does
// seeded_questions:
//   - "How many bots come when the host sets 6 in a team mode?"
//   - "Is a paused player counted when teams are evened?"
//   - "uneven teams bots test"
// @scry.entry.end
// Bots keep the two teams the same size: whatever number the host has set, whoever comes, leaves, or sits in the menu.
// `node test-even-teams.js`. Drives sim.js directly, without a server. `SIZES=1` prints every pair of sizes instead of checking them.
import assert from 'node:assert/strict';
import { MODES } from './public/modes.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, TEAM = Object.keys(MODES).filter((m) => MODES[m].teams), list = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], show = process.env.SIZES;
function arena(st) {
  const log = [], game = create(st, level, { send() {}, cast: (m) => log.push(m) }), people = [];
  const all = () => Object.values(st.players).filter((p) => p.team !== undefined || p.bot), fights = (p) => !p.paused && !p.away;
  const a = {
    st, game, log, people,
    join() { const n = people.length, { id } = game.join(`P${n}`, `key-of-person-${n}`); game.enter(id, false); people.push(st.players[id]); return st.players[id]; },
    run(secs) { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } },
    say: (p, m) => game.message(p.id, m), bots: () => all().filter((p) => p.bot),
    sizes: () => [0, 1].map((t) => all().filter((p) => p.team === t && fights(p)).length), // who is really in the arena
    even(what) { const [m, c] = a.sizes(); if (show) { if (m !== c) console.log(`UNEVEN ${what}: ${m} against ${c}`); } else assert.equal(m, c, `${what}: ${m} against ${c}`); return m; },
  };
  return a;
}

// every mode, every number of bots, one to three people
for (const mode of TEAM) {
  const a = arena({ level: 'gulch', mode, bots: 6 }), rows = [];
  for (let people = 1; people <= 3; people++) {
    a.join(); a.run(5);
    for (const n of [6, ...list]) { a.say(a.people[0], { t: 'bots', n }); a.run(n === 6 ? 4 : 1.6); const size = a.even(`${mode}, ${n} bots, ${people} people`), got = a.bots().length; if (n === 6) rows.push(`${people}: ${a.sizes().join(' against ')}`); if (!show) assert(Math.abs(got - n) <= 1 && size * 2 === got + people, `${got} bots for ${n}`); }
    a.say(a.people[0], { t: 'bots', n: 'auto' }); a.run(4); a.even(`${mode}, Automatic, ${people} people`);
    a.say(a.people[0], { t: 'bots', n: 0 }); a.run(1); assert.equal(a.bots().length, 0, 'None is none');
  }
  console.log(`${mode}, 6 bots, people: ${[...new Set(rows)].join(', ')}`);
}
// everyone for themselves: exactly the number that was set
for (const n of list) { const a = arena({ level: 'gulch', mode: 'deathmatch', bots: n }); a.join(); a.run(6); assert.equal(a.bots().length, n, 'deathmatch'); }

// people come and go in the middle of a match, also so that those who stay are all on one side. Nobody but a bot changes teams
for (const bots of [1, 2, 6, 7, 'auto']) {
  const a = arena({ level: 'gulch', mode: 'territories', bots }), five = Array.from({ length: 5 }, () => { const p = a.join(); a.run(1.1); return p; }); a.run(5); a.even(`${bots} bots, five people`);
  const was = five.map((p) => p.team), side = five.filter((p) => p.team === five[0].team), rest = five.filter((p) => !side.includes(p));
  for (const p of rest) { a.game.away(p.id); a.run(6); a.even(`${bots} bots, one dropped out`); a.run(8); a.even(`${bots} bots, one gone`); }
  assert(rest.every((p) => !a.st.players[p.id])); for (const p of side) assert.equal(p.team, was[five.indexOf(p)], 'a person was moved to the other team');
  a.join(); a.run(5); a.even(`${bots} bots, and one more came`);
}
{ // without bots people stay as they are, however uneven
  const a = arena({ level: 'gulch', mode: 'territories', bots: 0 }); for (let i = 0; i < 4; i++) a.join(); const [x] = a.people, far = a.people.filter((p) => p.team !== x.team);
  for (const p of far) a.game.away(p.id); a.run(14); assert.deepEqual(a.sizes().sort(), [0, 2]); assert.equal(a.bots().length, 0);
}

// One plays and the other sits in the menu, as with the game open in two tabs (Gulch, Territories, 2027-01-02: 3 bots against one and 3 bots)
for (const mode of TEAM) for (const bots of [6, 7, 'auto']) {
  const a = arena({ level: 'gulch', mode, bots }), me = a.join(), tab = a.join(), what = `${mode}, ${bots} bots`; a.run(6); a.even(what); assert.notEqual(me.team, tab.team);
  const before = a.bots().map((b) => b.id), team = tab.team;
  a.say(tab, { t: 'pause', on: true }); a.run(4); assert.deepEqual(a.bots().map((b) => b.id), before, 'a short look at the menu brings no bot'); a.say(tab, { t: 'pause', on: false }); a.run(3); assert.deepEqual(a.bots().map((b) => b.id), before);
  a.say(tab, { t: 'pause', on: true }); a.run(7); a.even(`${what}, the other paused`);
  a.say(tab, { t: 'pause', on: false }); a.run(1.1); a.even(`${what}, the other back`); assert.equal(tab.team, team, 'still on their team'); assert.equal(a.bots().length, before.length);
}
if (show) process.exit();
{ // who comes now goes where nobody plays, paused or not; a new match gives two who play a team each
  const a = arena({ level: 'gulch', mode: 'teams', bots: 6 }), me = a.join(), tab = a.join(); a.run(2); a.say(tab, { t: 'pause', on: true }); a.run(6);
  const bob = a.join(); assert.notEqual(bob.team, me.team); a.run(3); a.even('a third came');
  for (let i = 0; i < 6; i++) { a.say(me, { t: 'mode', id: i % 2 ? 'teams' : 'territories' }); a.run(7); assert.notEqual(bob.team, me.team, 'dealt to one team, and nobody else plays'); a.even('a new match'); }
}
{ // the bot with the bomb or a flag is not the one that goes
  const a = arena({ level: 'gulch', mode: 'flag', bots: 6 }), me = a.join(); a.run(6); const mine = a.bots().filter((b) => b.team === me.team), its = a.bots().filter((b) => b.team !== me.team);
  assert.deepEqual([mine.length, its.length], [3, 4]); const thief = its.at(-1); a.st.m.flags[me.team].by = thief.id;
  const foe = a.join(); assert.notEqual(foe.team, me.team); a.run(1.1); a.even('somebody came'); assert(a.st.players[thief.id], 'the carrier was taken out of the match'); assert.equal(a.bots().length, 6);
}
console.log('even teams ok');
