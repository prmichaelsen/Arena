// Where people start in Advance, on every level: attackers never near the circle they attack, defenders never in the one they defend but close to it.
// `node test-advance-starts.js`. Checks the places themselves, on foot too, and then where sim.js really puts people, in both halves.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { graph } from './paths.js';
import { places } from './mode-places.js';
import { inside } from './mode-hill.js';
import { REST } from './round-break.js';
import { beside, farOff, reach, starts } from './advance-starts.js';
import { SPOTS } from './advance-spots.js';
import { onFoot, room } from './tools/advance-starts.js';
import { runner } from './tools/advance-run.js';
import { LETTERS } from './public/modes.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), AGAIN = 'run `node tools/advance-starts.js`', levels = S.allLevels(level).filter((l) => !l.hidden).filter((l) => !l.unfinished); // one that is still being built gets its places when it is whole
// the circles with nothing, or too little, behind them: there the attackers start beside it or before it. And those on an island of their own, with little room
const ENDS = ['foundry A', 'moonshot A', 'pocket A', 'pocket B'], ISLANDS = ['moonshot A', 'moonshot C'], middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

for (const l of levels) {
  S.setLevel(l); S.setCrates(0); const g = graph(l.ways ? l : { ...l, ways: [], free: true }), line = places(l.id, 'line'), time = runner(l.id);
  for (const [i, z] of line.entries()) {
    const of = reach(l.id, i), name = `${l.id} ${LETTERS[i]}`, attack = starts(l.id, line, i, true), defend = starts(l.id, line, i, false), list = SPOTS[l.id]?.[i];
    assert(list, `${name}: no places for it, ${AGAIN}`); assert.equal(attack.length, list.attack.length, `${name}: an attacker's place is too near, ${AGAIN}`); assert.equal(defend.length, list.defend.length, `${name}: a defender's place is in the circle or too far off, ${AGAIN}`);
    assert(attack.length >= 4 && defend.length >= (ISLANDS.includes(name) ? 4 : 7), `${name}: only ${attack.length} and ${defend.length} places`);
    for (const s of [...attack, ...defend]) assert(room(s), `${name}: no room to stand at ${s}, ${AGAIN}`);
    const a = attack.map((s) => onFoot(g, s, z.p)), d = defend.map((s) => onFoot(g, s, z.p));
    assert(attack.every((s) => farOff(s, z, of)) && Math.min(...a) >= of.far, `${name}: an attacker starts ${Math.min(...a)} m off on foot`);
    assert(defend.every((s) => beside(s, z, of)) && Math.max(...d) <= of.near, `${name}: a defender has ${Math.max(...d)} m to go`);
    assert(Math.max(...d) < Math.min(...a), `${name}: an attacker has less far to go than a defender`);
    // a bot runs it from every place: nearly all arrive, and the defenders are there first
    const run = attack.map((s) => time(s, z, i)), back = defend.map((s) => time(s, z, i)); assert([...run, ...back].filter((t) => t === Infinity).length <= 2, `${name}: a bot does not get from there to the circle, attackers ${run}, defenders ${back}, ${AGAIN}`);
    assert(middle(back) < middle(run) * 0.75, `${name}: defenders need ${middle(back)} s and attackers ${middle(run)} s`); if (name !== 'pocket B') assert(middle(run) > 2.8, `${name}: attackers are there in ${middle(run)} s`);
    const from = line[i - 1]?.p ?? z.p, to = line[i + 1]?.p ?? z.p, before = attack.filter((s) => (s[0] - z.p[0]) * (to[0] - from[0]) + (s[2] - z.p[2]) * (to[2] - from[2]) >= 0);
    if (!ENDS.includes(name)) assert.equal(before.length, 0, `${name}: attackers start past it`);
  }
}
console.log('every circle has places for both sides: attackers far off on their side of it, defenders near it and outside, and they are there first');

{ // where the game puts them: at the start, when the teams swap, and whenever someone comes back, whoever is where
  let n = 0;
  for (const l of levels) {
    const st = { level: l.id === 'orbit' ? 'pocket' : 'orbit', mode: 'advance', bots: 0 }, game = create(st, level, { send() {}, cast() {} }), all = [];
    for (let i = 0; i < 8; i++) { const { id } = game.join(`P${i}`, `key-${i}`); game.enter(id, false); all.push(st.players[id]); }
    const tick = (ms = 17) => game.tick(1 / 60, now += ms), line = places(l.id, 'line');
    const right = (p, i, when) => { n++; const z = line[i], of = reach(l.id, i), d = flat(p.p, z.p).toFixed(1); if (p.team === st.m.attack) assert(farOff(p.p, z, of), `${l.id}, ${when}: an attacker ${d} m from ${LETTERS[i]}`); else assert(!inside(p, z) && beside(p.p, z, of), `${l.id}, ${when}: a defender ${d} m from ${LETTERS[i]}`); };
    tick(); for (const p of all.slice(1)) p.paused = now; game.message(all[0].id, { t: 'choose', id: l.id }); for (const p of all) p.paused = 0; assert.equal(st.level, l.id); // alone it changes at once
    S.setLevel(levels.find((o) => o.id === l.id)); for (const p of all) right(p, 0, 'a new level');
    for (const p of all) Object.assign(p, { dead: true, respawn: 0 }); tick(); // all at once, now that nobody is paused
    const at = all.map((p) => String(p.p)); assert(new Set(at).size >= (ISLANDS.includes(`${l.id} A`) ? 6 : 8), `${l.id}: people start on top of each other: ${at.join(' | ')}`);
    for (const half of [1, 2]) {
      assert.equal(st.m.half, half); for (const p of all) right(p, 0, `half ${half}`);
      for (const i of line.keys()) for (let k = 0; k < 40; k++) { const p = all[k % 8]; Object.assign(st.m, { on: i, k: 0, until: now + 1e6, ends: now + 1e7 }); Object.assign(p, { dead: true, respawn: 0 }); tick(); assert(!p.dead); right(p, i, `half ${half}`); }
      if (half === 1) { const was = st.m.attack; Object.assign(st.m, { on: 0, k: 0, until: now }); for (const p of all) p.p = [0, -500, 0]; tick(); for (const p of all) p.dead = false; tick(REST + 100); assert.equal(st.m.attack, 1 - was, 'the teams swap'); }
    }
  }
  console.log(`${n} starts in the game on ${levels.length} levels, in both halves: none breaks the rule`);
}
{ // circles that have moved away from the list, and a level without one: still by the rule where the level has such a place, and never in the circle
  S.setLevel(levels.find((l) => l.id === 'orbit')); const line = places('orbit', 'line').map((z) => ({ ...z, p: [z.p[0] + 20, z.p[1], z.p[2]] }));
  for (const id of ['orbit', 'a new level']) for (const i of [0, 1, 2]) { for (const s of starts(id, line, i, true)) assert(farOff(s, line[i], reach(id, i)), `${id}: ${s}`); const d = starts(id, line, i, false); assert(d.length); for (const s of d) assert(flat(s, line[i].p) > line[i].r, `${id}: ${s}`); }
  console.log('moved circles and new levels keep to it too');
}
