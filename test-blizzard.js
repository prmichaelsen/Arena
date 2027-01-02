// @scry.entry
// id: code.arena-storm-test~76492a8c
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:blizzard", "blizzard", "topic:testing", "testing"]
// summary: >
//   Checks the endless ice outside ArenaCraft's ice level and the blizzard on it: that one can walk out on all four sides, that it begins 15 m out, hurts only
//   from 25 m out, 10 a second, stops on leaving and is nobody's kill, in every match mode, that bots stay out, that nothing a mode needs lies or is lost in it, the
//   arrow back to the map, and the one in the Sandbox.
//   Also: test-blizzard.js, way-home.js, storm, map edge, environment kill, endless ground.
// applies: >
//   changing storm.js or blizzard.js, a red blizzard test, changing the edge of the ice level
// seeded_questions:
//   - "What checks the blizzard outside the ice level?"
//   - "test-blizzard.js"
// @scry.entry.end
// The ice outside the ice level and its blizzard (public/storm.js). `node test-blizzard.js`, about half a minute.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { BITE, COLD, EVERY, home, homeward, into, rim, thick } from './public/storm.js';
import { MODES } from './public/modes.js';
import { FLAT } from './level-ice.js';
import { hills } from './hill-places.js';
import { flags } from './flag-places.js';
import { places } from './mode-places.js';
import { wayHome } from './public/way-home.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const find = (id) => S.allLevels(level).find((l) => l.id === id), ice = find('ice'), storm = ice.storm, DT = 1 / 60; S.setLevel(ice);
const { min, max } = storm, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], out = (m, [dx, dz] = SIDES[0]) => [dx ? (dx > 0 ? max[0] + m : min[0] - m) : 0, FLAT + 0.01, dz ? (dz > 0 ? max[1] + m : min[1] - m) : 0];

{ // the ice goes on: walked, jumped and dashed on with the game's own movement, and shots meet it
  assert.deepEqual([storm.from, storm.deep, BITE, EVERY], [15, 25, 10, 1000]); assert.deepEqual([...min, ...max], [S.ground.min[0], S.ground.min[2], S.ground.max[0], S.ground.max[2]], 'it is measured from the edge of the map');
  for (const d of SIDES) {
    const e = { p: out(-0.5, d), v: [0, 0, 0], ground: true }, go = { f: 1, s: 0, jump: false, yaw: Math.atan2(-d[0], -d[1]) }; let air = 0;
    for (let i = 0; i < 8 * 125; i++) { S.move(e, go, 1 / 125); if (!e.ground) air++; } assert(into(storm, e.p[0], e.p[2]) > 130 && Math.abs(e.p[1] - FLAT) < 0.02, `walked to ${e.p}`); assert.equal(air, 0, 'never off its feet');
    S.move(e, { ...go, jump: true }, 1 / 125); let top = 0; for (let i = 0; i < 2 * 125; i++) { S.move(e, go, 1 / 125); top = Math.max(top, e.p[1]); } assert(top > FLAT + 2 && e.ground, 'jumps and lands');
    const q = { p: out(-3, d).map((v, i) => v + (i === 1 ? 2 : 0)), v: [0, 0, 0], ground: false }; S.dash(q, level.weapons.dash, [d[0], 0, d[1]]); while (q.dash) S.move(q, { ...go, f: 0 }, 1 / 125); assert(into(storm, q.p[0], q.p[2]) > 14, `a dash over the edge ends at ${q.p}`);
    const o = out(30, d); o[1] = FLAT + 5; assert(Math.abs(S.rayWorld(o, [0, -1, 0]) - 5) < 1e-6); assert(Math.abs(S.rayWorld(o, [d[0] * 0.8, -0.6, d[1] * 0.8]) - 5 / 0.6) < 1e-6); assert.equal(S.rayWorld(o, [d[0], 0, d[1]]), 500, 'nothing stands out there');
    o[1] = FLAT - 2; assert.equal(S.rayWorld(o, [0, 1, 0]), 0, 'under the ice'); const far = out(30, d), back = S.rayWorld([far[0], FLAT + 1, far[2]], [-d[0], 0, -d[1]]); assert(back > 29, `a look back into the map ends after ${back} m`);
  }
  assert.throws(() => S.checkLevel({ ...ice, weapons: level.weapons, ground: { ...ice.ground, h: ice.ground.h.map((v, k) => (k === 3 ? v + 1 : v)) } }), /one height all round/);
  assert.throws(() => S.checkLevel({ ...ice, weapons: level.weapons, spawns: [...ice.spawns, out(60)] }), /nobody starts in it/);
  for (const d of [0, 15, 25]) for (const [x, z] of rim(storm, d)) assert(Math.abs(into(storm, x, z) - d) < 1e-6);
  let last = 0; for (let m = 0; m <= 25; m++) { const k = thick(storm, ...[0, 2].map((i) => out(m)[i])); assert(m <= 15 ? k === 0 : k > last, `${m} m out it is ${k} thick`); last = k; } assert.equal(last, 1);
  console.log('the ice goes on past all four edges; the blizzard begins 15 m out and is thickest from 25 m');
}

function arena(mode = 'deathmatch', bots = 0, id = 'ice') {
  const log = [], st = { level: id, bots, mode }, sim = create(st, level, { cast: (m) => log.push(m), send: (to, m) => log.push({ to, ...m }) });
  const run = (secs, each) => { for (let i = 0; i < Math.round(secs / DT); i++) { each?.(); now += DT * 1000; sim.tick(DT, now); } }, join = (n) => { const q = sim.join(n, `${n}-0123456789abcdef`); sim.enter(q.id, false); return st.players[q.id]; };
  return { st, sim, log, run, join, put: (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], cold: 0, dead: false, ...more }), kills: () => log.filter((m) => m.t === 'kill') };
}
{ // what it takes, and when
  const a = arena(), me = a.join('Me'), foe = a.join('Foe'); a.put(foe, ice.spawns[0]);
  for (const m of [0, 10, 15, 20, 24.9]) { a.put(me, out(m), { hp: 100 }); a.run(4); assert.equal(me.hp, 100, `${m} m out`); }
  a.put(me, out(25.1), { hp: 100 }); const lost = []; let hp = 100, t = 0; a.run(10.5, () => { if (me.hp !== hp) { lost.push([Math.round(t * 10) / 10, hp - me.hp]); hp = me.hp; } t += DT; });
  assert.deepEqual(lost.slice(0, 10), Array.from({ length: 10 }, (_, i) => [i + 1, 10]), `it took ${JSON.stringify(lost)}`); assert(me.dead);
  assert.deepEqual(a.kills().map((k) => [k.by, k.who, k.w]), [[me.id, me.id, COLD]]); assert.equal(me.frags, 0); assert.equal(me.deaths, 1);
  a.log.length = 0; a.put(me, out(90), { hp: 100 }); a.run(1.2); assert.equal(me.hp, 90); a.put(me, out(20), { hp: me.hp }); a.run(5); assert.equal(me.hp, 90, 'it stops as soon as one is out of it');
  a.put(me, out(90), { hp: 10 }); a.run(0.9); assert.equal(me.hp, 10, 'and a second goes by again before the next'); a.run(0.2); assert(me.dead);
  // shot at and thrown by somebody a moment before: still nobody's kill
  a.log.length = 0; a.put(me, out(90), { hp: 10, shoved: { by: foe.id, at: now } }); a.run(1.1); assert.deepEqual(a.kills().map((k) => [k.by, k.w]), [[me.id, COLD]]); assert.equal(foe.frags, 0);
  a.put(me, [out(90)[0], FLAT + 30, 0], { hp: 10 }); a.run(1.1, () => { me.p[1] = FLAT + 30; }); assert(me.dead, 'flying over it does not help');
  // what the page of somebody who walks out there says of where they are is believed, however far
  a.put(me, out(12), { hp: 100 }); a.sim.message(me.id, { t: 'm', e: me.epoch, p: out(300), v: [0, 0, 0], yaw: 0, pitch: 0 }); assert(into(storm, me.p[0], me.p[2]) > 299);
  a.put(me, out(90), { hp: 100 }); a.run(0.5); a.sim.message(me.id, { t: 'pause', on: true }); a.run(20); assert.equal(me.hp, 100); a.sim.message(me.id, { t: 'pause', on: false }); a.run(0.8); assert.equal(me.hp, 100, 'a pause costs nothing'); a.run(0.5); assert.equal(me.hp, 90);
  console.log('10 health after every full second in it, none outside, and nobody gets the kill');
}
for (const mode of Object.keys(MODES)) { // the same in every mode, for whoever a mode makes tougher too; and bots with somebody to chase out there do not follow
  const a = arena(mode, 7), me = a.join('Me'); a.run(5); let most = 0;
  const bots = () => Object.values(a.st.players).filter((p) => p.bot && !p.dead);
  a.st.overUntil = 0; if (mode === 'titan') { for (const p of Object.values(a.st.players)) delete p.big; a.st.m.by = me.id; me.big = 1.35; } if (mode === 'outbreak') me.sick = true;
  const rest = () => a.st.m?.rest; a.run(rest() ? 6 : 0);
  a.put(me, out(80), { hp: 300 }); const frags = Object.values(a.st.players).reduce((s, p) => s + p.frags, 0); a.log.length = 0; a.run(1.05, () => { for (const b of bots()) b.p = [...ice.spawns[b.id % ice.spawns.length]]; });
  assert.equal(me.hp, 290, `${mode}: it took ${300 - me.hp}`); a.put(me, out(80), { hp: 10 }); a.log.length = 0; a.run(1.05); assert(me.dead && a.kills().some((k) => k.who === me.id && k.by === me.id && k.w === COLD), `${mode}: no death by the cold`);
  // bots on top of the ice by the edge, with somebody in plain sight where the blizzard begins
  a.run(0.1); bots().forEach((b, i) => a.put(b, [max[0] + 3, FLAT + 0.01, (i - 3) * 4], { hp: 100 }));
  a.run(25, () => { if (me.dead) me.respawn = 0; a.st.overUntil = 0; me.p = out(17); me.v = [0, 0, 0]; me.hp = 100; me.cold = 0; for (const b of bots()) most = Math.max(most, into(storm, b.p[0], b.p[2])); });
  assert(most <= 15 && (mode !== 'titan' || most > 5), `${mode}: a bot went ${most} m out`);
  console.log(`${mode}: it takes 10, and no bot went further out than ${most.toFixed(1)} m`);
}
{ // a bot that is thrown into it walks straight back
  const a = arena('deathmatch', 1); a.join('Me'); a.run(1); const b = Object.values(a.st.players).find((p) => p.bot);
  for (const d of SIDES) { a.put(b, out(85, d), { hp: 100, ai: {} }); a.run(8); assert(!b.dead && b.hp >= 30 && into(storm, b.p[0], b.p[2]) < 15, `it is ${into(storm, b.p[0], b.p[2])} m out with ${b.hp}`); }
  const still = { f: 1, s: 0, yaw: 1, jump: false }; assert.equal(homeward(storm, { p: out(8), v: [0, 0, 0] }, still), still);
}
{ // the flag, the relic and the bomb are not left lying in it
  const a = arena('flag'), me = a.join('Me'); a.run(0.5); const f = a.st.m.flags[1 - me.team]; a.put(me, f.p, { hp: 100 }); a.run(0.1); assert.equal(f.by, me.id, 'has the flag');
  a.put(me, out(80), { hp: 10 }); a.run(1.2); assert(me.dead && a.st.m.flags[1 - me.team].home, 'the flag is back at its stand');
  const r = arena('relic'), you = r.join('You'); r.run(0.5); r.put(you, r.st.m.p, { hp: 100 }); r.run(0.1); assert.equal(r.st.m.by, you.id); r.put(you, out(80), { hp: 10 }); r.run(1.2); assert(you.dead && into(storm, r.st.m.p[0], r.st.m.p[2]) === 0, 'the relic is on the map');
  const b = arena('bomb'), he = b.join('He'), she = b.join('She'); b.run(0.5); const m = b.st.m, by = he.team === m.attack ? he : she; b.put(by, m.at, { hp: 100 }); b.run(0.1); assert.equal(m.by, by.id); b.put(by, out(80), { hp: 10 }); b.run(1.2); assert(by.dead && into(storm, m.at[0], m.at[2]) === 0, 'the bomb is on the map');
  console.log('a bot walks back out of it; flag, relic and bomb come back');
}
{ // nothing that is played for lies outside the map
  const all = [...ice.spawns, ...ice.items.map((i) => i.p), ...hills('ice').map((h) => h.p), ...flags('ice').map((f) => f.p ?? f), ...places('ice').map((h) => h.p)]; assert(all.length > 40);
  for (const p of all) assert.equal(into(storm, p[0], p[2]), 0, `${p} lies outside the map`);
}
{ // the arrow back: whoever turns until it points up and walks on comes out of it, on every side and out of a corner
  for (const [x, z] of [...SIDES, [1, 1], [-1, 1]].map(([dx, dz]) => [dx ? out(40, [dx, 0])[0] : 0, dz ? out(40, [0, dz])[2] : 0])) for (const yaw of [0, 1, 2.5, -2]) {
    const way = home(storm, x, z, yaw), d = S.dir(yaw - way, 0), before = into(storm, x, z), after = into(storm, x + d[0] * 5, z + d[2] * 5); assert(Math.abs(before - after - 5) < 1e-6, `at ${x}, ${z}, looking ${yaw}, it points ${way}`);
  }
  assert(Math.abs(home(storm, ...[0, 2].map((i) => out(20)[i]), Math.PI / 2)) < 1e-9, 'straight ahead, when I look back at the map'); assert(home(storm, ...[0, 2].map((i) => out(20)[i]), 0) < 0, 'to the left, when the map is there');
  assert.equal(home(storm, ...[0, 2].map((i) => out(14)[i]), 0), null, 'none before the blizzard'); assert.equal(home(null, 0, 0, 0), null);
  const node = () => ({ style: {}, kids: [], setAttribute() {}, append(...k) { this.kids.push(...k); }, replaceChildren(...k) { this.kids = k; } }), on = new Set(), doc = { createElementNS: node, body: { classList: { toggle: (c, v) => (v ? on.add(c) : on.delete(c)) } } }, el = { hidden: true, firstElementChild: node() }, show = wayHome(el, doc);
  show(storm, { p: out(20), yaw: Math.PI / 2 }); assert(!el.hidden && on.has('lost')); assert.match(el.firstElementChild.kids[0].style.transform, /rotateZ\(-?0\.0deg\)/);
  show(storm, { p: out(10), yaw: 0 }); assert(el.hidden && !on.has('lost')); show(storm, { p: out(20), yaw: 0 }); show(storm, null); assert(el.hidden, 'not for the dead'); show(null, { p: out(20), yaw: 0 }); assert(el.hidden, 'not on another level');
  console.log('nothing to play for lies in it, and the arrow leads out of it');
}
{ // the corner of the Sandbox
  const box = find('sandbox'), s = box.storm; S.setLevel(box); const a = arena('deathmatch', 0, 'sandbox'), me = a.join('Me'), at = (x, z) => [x, 0.01, z];
  a.put(me, at(38, 68), { hp: 100 }); a.run(1.05); assert.equal(me.hp, 90); a.put(me, at(30, 60), { hp: 50 }); a.run(3); assert.equal(me.hp, 50, 'its rim is harmless');
  for (const p of [...box.spawns, ...box.items.map((i) => i.p), ...box.dummies, ...box.circles.map((c) => c.p)]) assert.equal(into(s, p[0], p[2]), 0, `${p} lies in it`);
  a.st.botsHere = 6; let most = 0; a.run(60, () => { a.put(me, at(33, 64), { hp: 100 }); for (const b of Object.values(a.st.players)) if (b.bot && !b.dead) most = Math.max(most, into(s, b.p[0], b.p[2])); }); assert(Object.values(a.st.players).some((p) => p.bot)); assert(most < s.deep, `a bot went ${most} m into it`);
  console.log(`the Sandbox has one in a corner; bots came ${most.toFixed(1)} m into it, and it hurts from ${s.deep}`);
}
assert(S.allLevels(level).filter((l) => l.storm).length === 2, 'no other level has one');
