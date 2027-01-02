// @scry.entry
// id: code.arena-test-gone-levels~8f1b7350
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:removed-level", "removed-level", "topic:testing", "testing"]
// summary: >
//   Test that the first Vantage and Vantage V2 are in no list of ArenaCraft levels, and that a saved room, a choice, a next level or an open vote which
//   names one of them goes on with the Vantage there is now (id vantage3, Vantage V3 until 2027-01-01). Also: gone-levels.js, levelOf, updateSaved, fallback, old page, saved room, vote merged.
// applies: >
//   taking a level out of ArenaCraft, changing gone-levels.js, changing what a room keeps of its level or its vote
// seeded_questions:
//   - "How is the fallback for a removed level tested?"
//   - "arena removed level test vantage"
// @scry.entry.end
// The first Vantage and Vantage V2 are gone, and whatever still names them gets the Vantage there is now, vantage3 (public/gone-levels.js). `node test-gone-levels.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LINES } from './public/announcer.js';
import * as S from './public/shared.js';
import { levelOf, updateSaved } from './public/gone-levels.js';
import { MODES } from './public/modes.js';
import { options } from './next-vote.js';
import { SPOTS } from './advance-spots.js';
import { hasFlags } from './flag-places.js';
import { hasHills } from './hill-places.js';
import { hasPlaces } from './mode-places.js';
import level from './level.js';
import { create } from './sim.js';
import { lineFile } from './public/teams.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60, GONE = ['vantage', 'vantage2'], levels = S.allLevels(level), copy = (x) => JSON.parse(JSON.stringify(x));
function room(st) {
  const log = [], game = create(st, level, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  return { st, game, log, join, run(secs) { for (let t = 0; t < secs; t += DT) { now += DT * 1000; game.tick(DT, now); } } };
}
const plays = (r, why) => { // V3 is really what is played: told to the page with all its boxes, and everybody stands in it
  const l = levels.find((x) => x.id === 'vantage3'); assert.equal(r.st.level, 'vantage3', why); assert.equal(r.game.level.id, 'vantage3', why); assert.equal(r.game.level.boxes.length, l.boxes.length, why);
  for (const p of Object.values(r.st.players)) assert(p.p.every(Number.isFinite) && (p.dead || !S.blocked(p.p)), `${why}: ${p.name} is at ${p.p}`);
};

{ // in no list: the menu, the vote after every mode on every level, and the places of the modes
  const { menu } = room({ bots: 0 }).game.level, names = menu.map((m) => m.name);
  const shown = levels.filter((l) => !l.hidden); assert.deepEqual(names, shown.map((l) => l.name)); assert.deepEqual(names.filter((n) => /vantage/i.test(n)), ['Vantage']);
  for (const mode of Object.keys(MODES)) for (const l of shown) for (let i = 0; i < 10; i++) assert(options({ mode, level: l.id }, levels).every((o) => menu.some((m) => m.id === o.level)), `${mode} on ${l.id}`);
  for (const id of GONE) assert(!levels.some((l) => l.id === id) && !SPOTS[id] && !hasFlags(id) && !hasHills(id) && !hasPlaces(id), `${id} is still listed`);
  console.log(`not listed any more; the menu has ${names.join(', ')}`);
}
assert.equal(levelOf(levels, 'vantage').id, 'vantage3'); assert.equal(levelOf(levels, 'orbit').id, 'orbit'); for (const id of ['nowhere', 'constructor', '__proto__', null, undefined, 7, {}]) assert.equal(levelOf(levels, id), undefined);
for (const id of GONE) assert.equal(levelOf([...levels, { id, name: 'again' }], id).name, 'again', 'a level that is there is never replaced');

for (const id of GONE) { // a room saved on one, in every mode, in the middle of a match
  for (const mode of Object.keys(MODES).filter((m) => !MODES[m].needs)) {
    const a = room({ level: 'vantage3', mode, bots: 6 }); a.join('Ann'); a.run(3); const saved = copy(a.st); saved.level = id; if (saved.m) saved.m.level = id;
    const b = room(saved); plays(b, `${mode}, a room saved on ${id}`); b.run(4); plays(b, `${mode}, 4 s later`); assert.equal(b.st.mode, mode); assert(Object.values(b.st.players).some((p) => p.name === 'Ann'), 'Ann is still there');
  }
  const a = room({ bots: 2 }), ann = a.join('Ann'); a.game.message(ann.id, { t: 'choose', id }); plays(a, `${id} chosen alone, by a page from before`); // in the menu
  const b = room({ bots: 2 }), bob = b.join('Bob'); b.join('Cat'); b.game.message(bob.id, { t: 'choose', id }); assert.equal(b.st.next.id, 'vantage3'); assert.equal(b.log.find((m) => m.t === 'next').name, 'Vantage'); b.run(6); plays(b, `${id} chosen with others there`);
  const c = copy({ ...b.st, level: 'orbit', next: { id, at: now + 1000 } }), d = room(c); d.run(2); plays(d, `${id} was to be next when the room was saved`);
  const e = copy({ ...b.st, level: 'vantage3', next: { id, at: now + 1000 } }); assert.equal(room(e).st.next, null, 'it is there already');
}
{ // a vote that was open at the time: two of its matches have become one, and keep the votes of both
  const o = [{ mode: 'hill', level: 'vantage' }, { mode: 'relic', level: 'orbit' }, { mode: 'hill', level: 'vantage2' }, { mode: 'hill', level: 'vantage3', kit: 'insta' }, { mode: 'titan', level: 'vantage2' }, { mode: 'relic', level: 'pocket' }, { mode: 'hill', level: 'vantage3' }];
  const r = room({ mode: 'hill', level: 'vantage', bots: 0 }), [ann, bob, cat] = ['Ann', 'Bob', 'Cat'].map(r.join); r.run(1);
  const saved = copy({ ...r.st, level: 'vantage', overUntil: now + 5000, vote: { from: now - 1000, o, by: { [ann.id]: 0, [bob.id]: 2, [cat.id]: 1 } } }), s = room(saved);
  assert.deepEqual(s.st.vote.o, [o[1], o[3], { ...o[4], level: 'vantage3' }, o[5], o[6]].map((x) => ({ ...x, level: x.level })), 'the last one stays last'); assert.deepEqual(s.st.vote.by, { [ann.id]: 4, [bob.id]: 4, [cat.id]: 0 });
  s.run(6); plays(s, 'a vote for it'); assert.deepEqual([s.st.mode, s.log.find((m) => m.t === 'voted').n], ['hill', 2]);
  const other = { level: 'orbit', vote: { from: 1, o: [{ mode: 'hill', level: 'orbit' }, { mode: 'hill', level: 'pocket' }], by: { 1: 0 } } }, was = copy(other); updateSaved(other, levels); assert.deepEqual(other, was, 'another vote was changed');
}
{ // the page: a level picked before pressing Fight, from a menu that still had it
  const page = fs.readFileSync('public/game.js', 'utf8'); assert(/menu\?\.some\(\(m\) => m\.id === wish\)\) wishFor\(levelOf\(/.test(page), 'a choice made before joining is not brought up to date');
  const { name } = levels.find((l) => l.id === 'vantage3'); assert(LINES.includes(name), `the announcer does not load "${name}"`);
  assert(fs.statSync(new URL(`.${lineFile(name)}`, import.meta.url)).size > 10000, `no recording of "${name}"`);
}
console.log('a saved room, a choice, a next level and a vote that name them go on with the Vantage there is now');
process.exit();
