// @scry.entry
// id: code.arena-ice-overdrive-test~b6b60f40
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "ice-level", "overdrive", "topic:power-ups", "power-ups", "topic:testing", "testing"]
// summary: >
//   Checks the Overdrive on the lower bridge of ArenaCraft's Ice Caverns: that it stands there, that it and the large health beside it are taken one without the other by
//   somebody who runs along the bridge, that both are back 30 s later, and that bots find their way to it and take it. Also: test-ice-overdrive.js, haste, power-up, respawn.
// rationale: >
//   It is the reason the originator gave people to take the lower bridge.
// applies: >
//   moving the Overdrive or the health on the lower bridge, changing the cavern's bridges, adding a power-up to the ice level
// seeded_questions:
//   - "Where is the Overdrive on Ice Caverns?"
//   - "ice level lower bridge power-up test"
// @scry.entry.end
// `node test-ice-overdrive.js`, some seconds.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);

const drive = l.items.findIndex((i) => i.power === 'haste'), health = l.items.findIndex((i) => i.hp === 100 && i.p[0] === 6 && i.p[2] === 0), { p, wait } = l.items[drive];
assert.deepEqual([p[0], p[2]], [6, 5]); assert(Math.abs(p[1] + 10) < 0.05 && Math.abs(S.rayWorld([p[0], p[1] + 1, p[2]], [0, -1, 0]) - 1.02) < 0.01, `it is at ${p}, not on the bridge`);
assert.equal(wait, 30000); assert(health >= 0 && Math.abs(l.items[health].p[1] + 10) < 0.05 && l.items[health].wait === 30000, 'the large health at the middle of the lower bridge');

{ // somebody runs along the bridge past both, first from the south and then from the north, and takes them one at a time
  const st = { level: 'ice', bots: 0 }, took = [], sim = create(st, { ...level, levels: level.levels.map((x) => (x.id === 'ice' ? { ...x, noBots: true } : x)) }, { cast: (m) => { if (m.t === 'item') took.push([m.i, now]); }, send() {} }), id = sim.join('Tester', 'k').id; sim.enter(id, false); const me = st.players[id];
  const tick = () => { now += 1000 / 60; sim.tick(1 / 60, now); }, stand = (z, x = 6) => { me.hp = 60; me.p = [x, p[1], z]; me.v = [0, 0, 0]; me.dead = false; tick(); };
  const pass = (from, to) => { took.length = 0; const way = Math.sign(to - from); for (let z = from; (to - z) * way > 0; z += way * S.SPEED / 60) stand(z); return took.map(([i]) => i); };
  assert.deepEqual(pass(15, 3.6), [drive], 'from the south, the Overdrive first and alone'); assert(me.has.haste - now > 23000, `it lasts ${me.has.haste - now} ms`);
  const at = took[0][1]; assert.deepEqual(pass(3.6, -10), [health], 'then the health');
  while (now < at + 29900) stand(5); assert(!took.some(([i]) => i === drive), 'back before 30 s'); while (now < at + 30100) stand(5); assert(took.some(([i]) => i === drive), 'not back after 30 s');
  while (now < at + 70000) stand(20); assert.deepEqual(pass(-10, 2.6), [health], 'from the north, the health alone'); assert.deepEqual(pass(3.4, 15), [drive]);
  console.log('a run along the lower bridge takes each of the two by itself, and the Overdrive is back after 30 s');
}
{ // bots: a way to it from every start, and some of them take it
  const g = graph(l); for (const s of l.spawns) assert(route(g, s, p), `no way from ${s} to the Overdrive`);
  const st = { level: 'ice', bots: 8 }, MIN = +(process.env.MINUTES ?? 0), from = now; let n = 0; const sim = create(st, level, { cast(m) { if (m.t === 'item' && m.i === drive) n++; }, send() {} }); // MINUTES=20 counts how often
  while (now < from + (MIN || 20) * 60000 && (MIN || !n)) { now += 1000 / 60; sim.tick(1 / 60, now); }
  console.log(`8 bots took it ${n} times in ${((now - from) / 60000).toFixed(1)} minutes`); assert(n > 0);
}
