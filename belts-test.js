// Conveyor belts: how they carry people on a level that exists only in this test, then Sunder's ring of them, and bots crossing it.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
import { graph, route } from './paths.js';

const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, EAST = { ...idle, f: 1, yaw: -Math.PI / 2 }, WEST = { ...idle, f: 1, yaw: Math.PI / 2 };
const PACE = 7, floor = { min: [-200, -1, -200], max: [200, 0, 200], c: 0 }, belt = { min: [-60, 0, -5], max: [60, 0.5, 5], v: [PACE, 0] }, wall = { min: [60, 0, -5], max: [61, 6, 5], c: 0 };
const flat = { ...level, boxes: [floor, { min: belt.min, max: belt.max, c: 0 }, wall], pads: [], items: [], spawns: [[0, 0, 20]], belts: [belt] };
S.checkLevel(flat); S.setLevel(flat);
for (const [bad, why] of [[{ v: [0, 0] }, /belt 0 must move/], [{ v: [S.SPEED, 0] }, /below running speed/], [{ v: [1] }, /malformed/], [{ max: [60, 0.7, 5] }, /on top of a box/]])
  assert.throws(() => S.checkLevel({ ...flat, belts: [{ ...belt, ...bad }] }), why);

const run = (e, input, sec, dt = DT) => { for (let i = 0; i < Math.round(sec / dt); i++) S.move(e, input, dt); return e; };
const on = (x = -50, input = idle) => run({ p: [x, 0.51, 0], v: [0, 0, 0], ground: false }, input, 1);
const near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a}, wanted ${b}`);
const travel = (input, sec = 2, x = -50) => { const e = on(x, input), from = [...e.p]; run(e, input, sec); return [(e.p[0] - from[0]) / sec, (e.p[2] - from[2]) / sec]; };

for (let k = 0; k < 8; k++) { // standing still: carried its way at its speed, wherever they look
  const [east, south] = travel({ ...idle, yaw: k * Math.PI / 4 }); near(east, PACE, 0.01, `carried, looking ${k * 45} degrees`); near(south, 0, 0.01, 'and not sideways');
}
for (const dt of [1 / 30, 1 / 60, 1 / 144]) { const e = run(on(), idle, 1, dt), x = e.p[0]; run(e, idle, 2, dt); near((e.p[0] - x) / 2, PACE, 0.05, `the same at ${1 / dt} pictures a second`); }
near(travel(EAST, 1)[0], S.SPEED + PACE, 0.1, 'walking with it');
near(travel(WEST, 1, 50)[0], PACE - S.SPEED, 0.1, 'walking against it');
{ const e = on(), x = e.p[0]; let t = 0; for (; S.beltAt(e.p); t += DT) S.move(e, { ...idle, f: 1 }, DT); assert(e.p[2] < -4.9 && t < 0.6, `walking across it takes ${t}`); assert(e.p[0] - x > 1, 'and drifts along with it'); }
near(travel({ ...idle, crouch: true })[0], PACE, 0.01, 'crouched and still');
near(travel({ ...WEST, crouch: true })[0], PACE - S.SPEED * S.LOW_SPEED, 0.1, 'crouched against it');
{ // a jump keeps the belt's speed in the air, and the floor beyond brings them to a stop
  const e = on(); S.move(e, { ...idle, jump: true }, DT); run(e, idle, 0.5); assert(!e.ground); near(e.v[0], PACE, 0.01, 'in the air');
  const off = on(); S.move(off, { ...idle, f: 1, jump: true }, DT); while (!off.ground) S.move(off, { ...idle, f: 1 }, DT); assert(off.p[2] < -6 && off.p[0] > -40, `jumping off it: ${off.p}`);
  run(off, idle, 2); near(Math.hypot(off.v[0], off.v[2]), 0, 0.01, 'standing on the floor again');
}
for (const low of [false, true]) { // a wall at its end: they stop at it, and can still walk away
  const e = run(on(50), { ...idle, crouch: low }, 5); near(e.p[0], 60 - S.HALF, 0.01, 'at the wall'); near(e.p[1], 0.5, 0.01, 'not pushed up it'); assert(!S.blocked(e.p, S.tall(e)));
  run(e, WEST, 1); assert(e.p[0] < 51, 'walks away from the wall');
}
{ // beside it, nothing pulls
  const e = run({ p: [0, 0.01, 6], v: [0, 0, 0], ground: false }, idle, 2); near(e.p[0], 0, 0.001, 'on the floor beside it');
}
console.log('conveyor belts carry people ok');

for (const l of S.allLevels(level)) assert.equal(l.belts?.length ?? 0, l.id === 'sunder' ? 4 : 0, `belts on ${l.name}`);
const sunder = S.allLevels(level).find((l) => l.id === 'sunder'); S.setLevel(sunder);
const over = (p, m) => sunder.belts.some((b) => p[0] > b.min[0] - m && p[0] < b.max[0] + m && p[2] > b.min[2] - m && p[2] < b.max[2] + m && p[1] < 3);
for (const p of [...sunder.spawns, ...sunder.items.map((i) => i.p), ...sunder.pads.flatMap((p) => [p.p, p.to])]) assert(!over(p, 1), `${p} is on a belt`);
for (const b of sunder.belts) for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const side of [0.1, 0.5, 0.9]) { // from anywhere on the ring they go round and round
  const mix = (i, t) => b.min[i] + (b.max[i] - b.min[i]) * t, long = b.v[0] ? 0 : 2, e = { p: [mix(0, long ? side : k), 0.51, mix(2, long ? k : side)], v: [0, 0, 0], ground: false }, seen = new Set();
  for (let i = 0; i < 30 / DT; i++) { S.move(e, idle, DT); const at = S.beltAt(e.p); assert(at, `fell off the ring at ${e.p}`); seen.add(at); }
  assert.equal(seen.size, 4, 'all the way round');
}
{ // bots: over the ring in every direction, without stopping
  const map = graph({ ...sunder, pads: [] }), middle = [-54, 0, 40], sides = [[-62, 0, 18], [-39, 0, 34], [-62, 0, 54.5], [-81, 0, 30], [-60, 0, 40], middle];
  // (a route may lead over a jump pad, which would throw the bot off to a walkway: these leave the pads out)
  let now = 1e12, slowest = 0, crossed = 0; const real = Date.now; Date.now = () => now;
  const st = { level: 'sunder', bots: 1 }, game = sim.create(st, level, { send() {}, cast() {} }), tick = () => { now += 1000 / 60; game.tick(1 / 60, now); };
  for (let i = 0; i < 600 && !Object.keys(st.players).length; i++) tick();
  const [bot] = Object.values(st.players); while (bot.dead) tick();
  for (const from of sides) for (const to of sides) if (from !== to) {
    const send = () => Object.assign(bot.ai, { goal: to, goalEnd: now + 20000, path: route(map, bot.p, to) });
    Object.assign(bot, { p: [from[0], 0.05, from[2]], v: [0, 0, 0], ammo: { shotgun: 9 }, ai: {} }); send();
    let t = 0, rode = false, lost = 0;
    for (; Math.hypot(bot.p[0] - to[0], bot.p[2] - to[2]) > 2 && t < 15; t += 1 / 60) {
      tick(); rode ||= !!S.beltAt(bot.p);
      if (bot.ai.goal !== to) { lost++; send(); } // it took itself to be stuck (or had turned right round at the start)
    }
    assert(lost < 2, `a bot from ${from} to ${to} got stuck ${lost} times`);
    assert(Math.hypot(bot.p[0] - to[0], bot.p[2] - to[2]) < 2.5, `a bot from ${from} to ${to} is at ${bot.p} after ${t.toFixed(1)} s`);
    crossed += rode; slowest = Math.max(slowest, t);
  }
  Date.now = real; assert(crossed >= 16, `only ${crossed} ways led over a belt`);
  console.log(`Sunder's belts ok: bots crossed them on ${crossed} ways, the slowest in ${slowest.toFixed(1)} s`);
}
process.exit(0);
