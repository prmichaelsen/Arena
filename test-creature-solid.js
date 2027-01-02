// @scry.entry
// id: code.arena-test-creature-solid~064c53c9
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "test", "collision"]
// summary: >
//   Test that no creature of ArenaCraft ends up in a wall, in the roof or on top of the ice: a crowd of feeders in the ice level's west approach, two crabs at its slanted
//   walls, blasts that throw each stage about under the roof, a stage that grows under a low roof, and one that something else has put into a wall. Also:
//   test-creature-solid.js, crab on top of the ice, apart(), pushed through the roof, thin slabs, headroom, creature-solid.js.
// rationale: >
//   One crab on top of the ice finds no way back, and the wave it belongs to never ends. It took a crowd to get one there, so no other test saw it.
// applies: >
//   changing how creatures push each other, move() or slide() in public/shared.js, a stage's size, or the roofs of the ice level
// seeded_questions:
//   - "How is it tested that no crab gets on top of the ice?"
//   - "test creature pushed through the roof arenacraft"
// @scry.entry.end
// `node test-creature-solid.js`, about half a minute.
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { create } from './sim.js';
import { creatures } from './creatures.js';
import { KINDS } from './public/creature-kinds.js';

let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let now = 1e12; Date.now = () => now;
const TOP = 11, PERSON = [-101, 6.05, 14], stages = Object.keys(KINDS); // metres: everything on the ways here is lower, and the ice over them is higher
// the ice level, with one person at the west base who never dies, and put() and turn() for creatures
function room() {
  const st = { bots: 0, level: 'ice' }, sim = create(st, level, { cast() {}, send() {} }), all = () => Object.values(st.players);
  const beasts = creatures(st, { all, add: (name) => (st.players[st.nextId] = { id: st.nextId++, name, bot: true, key: null, frags: 0, deaths: 0, has: {}, ammo: {}, hist: [], ai: {}, epoch: 0, respawn: 0 }), cast() {}, level: () => ({}), slowed: () => 1 });
  const { id } = sim.join('Ann', 'Ann'); sim.enter(id, false); const me = st.players[id];
  return { ...beasts, on: (p) => !!st.players[p.id], run(s, each) { for (let i = 0; i < Math.round(s * 60); i++) { now += 1000 / 60; Object.assign(me, { p: [...PERSON], v: [0, 0, 0], ground: true, dead: false, hp: 1e6 }); sim.tick(1 / 60, now); each?.(i / 60); } } };
}
const ground = (x, z) => S.ground.height(x, z), show = (p) => `${p.beast} at ${p.p.map((v) => v.toFixed(2))}`;
function sound(p, what, top = TOP) { // in the open, and not on top of the ice
  assert(!S.blocked(p.p, p.tall, p.half), `${what}: ${show(p)} is in a wall or the roof`); assert(ground(p.p[0], p.p[2]) < p.p[1] + 0.03, `${what}: ${show(p)} is under the ground`); assert(p.p[1] < top, `${what}: ${show(p)} is on top of the ice`);
}

for (const [dice, x, z] of [[7, -60, 0.8], [42, -75, 5]]) { // wave 9's feeders, one every 0.7 s, crowd round the front of the vein in the west approach
  const g = room(), at = [x, ground(x, z) + 0.01, z], list = []; seed = dice;
  for (const k of ['sprinter', 'crab', 'larva', 'crab', 'sprinter', 'crab', 'sprinter', 'small', 'crab', 'sprinter', 'larva', 'sprinter', 'crab', 'crab']) { list.push(g.put(k, [30, 0.1, list.length % 2 ? 2.4 : -2.4], { job: { at } })); g.run(0.7, () => list.forEach((p) => sound(p, 'a crowd'))); }
  g.run(15, () => list.forEach((p) => sound(p, 'a crowd'))); const near = list.filter((p) => Math.hypot(p.p[0] - x, p.p[2] - z) < 8).length; assert(near >= 9, `only ${near} of them feed`);
}
console.log('a crowd in the west approach: nobody in the ice or on top of it');

{ // two crabs on one spot by the slanted walls of the approach, all along it: one of them is pushed at the wall
  const g = room(); let n = 0;
  for (let x = -74; x <= -50; x += 3) for (const side of [-1, 1]) for (let off = 2.5; off <= 4.5; off += 0.5) {
    const z = side * off, p = [x, ground(x, z) + 0.05, z]; if (S.ground.steep(x, z) || S.blocked(p, KINDS.crab.stoop, KINDS.crab.body.half)) continue; n++;
    const two = [p, [x, ground(x, z - side * 0.6) + 0.05, z - side * 0.6]].map((at) => g.put('crab', at, { job: { at: [x, ground(x, z), z] } })); two.forEach((c) => { c.tall = KINDS.crab.stoop; }); g.run(0.7, () => two.forEach((c) => sound(c, 'two at a wall'))); two.forEach(g.gone);
  }
  assert(n > 20, `only ${n} places tried`); console.log(`two crabs at a slanted wall, ${n} places ok`);
}

{ // blasts from every side, three a second, at each stage under the roof. They are thrown about, some out at the mouth and up a slope outside, but none through anything: that shows as a leap within one step
  const g = room(); for (const k of stages) {
    const p = g.put(k, [-60, ground(-60, 0) + 0.05, 0]); let far = 0, was; for (let i = 0; i < 60; i++) { const a = Math.random() * 2 * Math.PI, v = 10 + Math.random() * 30; p.v = [Math.sin(a) * v, Math.random() * 25, Math.cos(a) * v]; p.ground = p.flung = false; was = [...p.p]; g.run(0.33, () => { far = Math.max(far, Math.abs(p.p[0] + 60)); if (!g.on(p)) return; sound(p, 'a blast', Infinity); const leap = Math.hypot(...p.p.map((v, j) => v - was[j])); assert(leap < 1.5, `a blast: ${show(p)} went ${leap.toFixed(1)} m in one step, from ${was}`); was = [...p.p]; }); if (!g.on(p) || Math.abs(p.p[0] + 60) > 14) Object.assign(p, { p: [-60, ground(-60, 0) + 0.05, 0], v: [0, 0, 0] }); }
    assert(far > 5, `the ${k} is not thrown about`); g.gone(p);
  }
  console.log('blasts under the roof ok');
}

{ // a sprinter that grows into a crab where a crab has to keep its tail down; and a crab that something else, such as a vehicle, has put into a wall, in the roof or under the ground: it goes back where it stood
  const g = room(), low = []; for (let x = -74; x <= -46; x += 2) { const y = ground(x, 0) + 0.02, { half, tall } = KINDS.crab.body; if (S.blocked([x, y, 0], tall, half) && !S.blocked([x, y, 0], KINDS.crab.stoop, half)) low.push([x, y, 0]); }
  assert(low.length, 'no low place found'); for (const at of low) { const p = g.put('sprinter', at); g.run(0.1); const was = [...p.p]; g.turn(p, 'crab'); g.run(0.1, () => sound(p, 'growing')); assert(Math.hypot(...p.p.map((v, i) => v - was[i])) < 2, `it grows at ${was} and is then at ${p.p}`); g.gone(p); }
  const p = g.put('crab', [-60, ground(-60, 0) + 0.05, 0], { job: { at: [-60, ground(-60, 0), 0] } }); g.run(1);
  for (const by of [[0, 2, 0], [0, 6, 0], [0, 0, 5], [0, 0, -6], [0, -2, 0]]) { const was = [...p.p]; p.p = was.map((v, i) => v + by[i]); g.run(1 / 60); sound(p, `put ${by} m off`); assert(Math.hypot(...p.p.map((v, i) => v - was[i])) < 0.5, `put ${by} m off it is not back but at ${p.p}`); g.run(0.5); }
}
console.log('creatures stay out of everything solid');
