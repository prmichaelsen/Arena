// Conveyor belts: how they carry people on a level that exists only in this test, then Sunder's two lanes across the map, and bots on them.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
import { graph, route } from './paths.js';

const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, EAST = { ...idle, f: 1, yaw: -Math.PI / 2 }, WEST = { ...idle, f: 1, yaw: Math.PI / 2 };
const PACE = 7, floor = { min: [-200, -1, -200], max: [200, 0, 200], c: 0 }, belt = { min: [-60, 0, -5], max: [60, 0.5, 5], v: [PACE, 0] }, wall = { min: [60, 0, -5], max: [61, 6, 5], c: 0 };
const flat = { ...level, boxes: [floor, { min: belt.min, max: belt.max, c: 0 }, wall], pads: [], items: [], spawns: [[0, 0, 20]], belts: [belt] };
S.checkLevel(flat); S.setLevel(flat);
for (const [bad, why] of [[{ v: [0, 0] }, /belt 0 must move/], [{ v: [S.SPEED * 2.1, 0] }, /twice running speed/], [{ v: [1] }, /malformed/], [{ max: [60, 0.7, 5] }, /on top of a box/]])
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
{ // a belt level with the floor, on no box of its own: the strip carries, the floor right beside it does not
  const flush = { ...flat, boxes: [floor], belts: [{ min: [-60, -1, -5], max: [60, 0, 5], v: [27, 0] }] }; S.checkLevel(flush); S.setLevel(flush);
  const stand = (z) => run({ p: [0, 0.01, z], v: [0, 0, 0], ground: false }, idle, 1).p;
  for (const z of [-4.9, 0, 4.9]) assert(stand(z)[0] > 20, `carried at ${z}`);
  for (const z of [-5.05, 5.05]) near(stand(z)[0], 0, 0.001, `not carried at ${z}, on the floor beside it`);
  near(stand(0)[1], 0, 0.01, 'at the height of the floor');
}
console.log('conveyor belts carry people ok');

for (const l of S.allLevels(level)) assert.equal(!!l.belts?.length, ['sunder', 'sandbox'].includes(l.id), `belts on ${l.name}`);
const sunder = S.allLevels(level).find((l) => l.id === 'sunder'), sandbox = S.allLevels(level).find((l) => l.id === 'sandbox');
const over = (l, p, m) => l.belts.some((b) => p[0] > b.min[0] - m && p[0] < b.max[0] + m && p[2] > b.min[2] - m && p[2] < b.max[2] + m && p[1] < 3);
for (const l of [sunder, sandbox]) {
  for (const p of [...l.spawns, ...l.items.map((i) => i.p), ...l.pads.flatMap((p) => [p.p, p.to]), ...(l.crates ?? []).map((c) => c.p), ...(l.vehicles ?? []).map((c) => c.p)].filter(Boolean)) assert(!over(l, p, 1.4), `${p} is on a belt on ${l.name}`);
  for (const b of l.belts) assert(l.boxes.some((x) => x.max[1] === b.max[1] && x.max[1] === 0), `a belt on ${l.name} is not level with the ground`);
}
// The two lanes from end to end: standing still, wherever across the lane they get on, they stay on it all the way, and it
// is much quicker than running. `get on` is at the lane's start, `off` where it lets them go.
S.setLevel(sunder);
const LANES = [{ name: 'west', on: [121.5, -33.3], across: [0, 2.4], off: (p) => p[0] < -46, long: 167 }, { name: 'east', on: [-105.5, 53], across: [0, 2.8], off: (p) => p[0] > 104, long: 255 }];
for (const { name, on, across, off, long } of LANES) for (const side of [-1, -0.5, 0, 0.5, 1]) for (const dt of [1 / 144, 1 / 60, 1 / 30]) {
  const e = { p: [on[0], 0.01, on[1] + across[1] * side], v: [0, 0, 0], ground: false }; let t = 0;
  for (; !off(e.p); t += dt) { S.move(e, idle, dt); assert(S.beltAt(e.p) || off(e.p), `slid off the lane ${name} at ${e.p}`); assert(t < 20, `the lane ${name} never lets go: ${e.p}`); }
  assert(t < long / S.SPEED * 0.8, `the lane ${name} takes ${t.toFixed(1)} s, running ${(long / S.SPEED).toFixed(1)}`);
  if (!side && dt === 1 / 60) console.log(`the lane ${name}: ${long} m in ${t.toFixed(1)} s standing still, ${(long / S.SPEED).toFixed(1)} s running beside it`);
  run(e, idle, 3); near(Math.hypot(e.v[0], e.v[2]), 0, 0.01, `standing after the lane ${name}`); near(e.p[1], 0, 0.1, 'still on the ground');
}
// anywhere along the lanes people can get on and off at both sides, but for the few metres where a rock or a pillar stands
for (const b of sunder.belts) {
  const k = b.v[0] ? 0 : 2, q = 2 - k, n = Math.floor(b.max[k] - b.min[k]); let open = 0;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const p = [0, 0.01, 0]; p[k] = b.min[k] + i + 0.5; p[q] = s < 0 ? b.min[q] - 0.6 : b.max[q] + 0.6; if (!S.blocked(p) || S.beltAt(p)) open++; }
  assert(open > n * 2 * 0.75, `only ${open} of ${n * 2} metres beside ${b.min} are open`);
}
// running flat out along a lane and off its end, or jumping near it, with or without speed, straight on or a little to a side: nobody leaves the map
let flown = 0;
for (const [x, z, yaw, end] of [[60, 8, -Math.PI / 2, 104], [0, -33.3, Math.PI / 2, -46]]) for (const swift of [false, true]) for (const hold of [false, true]) for (const lean of [-0.12, 0, 0.12]) for (const from of [0, 2, 5, 10, 20]) {
  const e = { p: [x, 0.01, z], v: [0, 0, 0], ground: false, swift };
  for (let t = 0; t < 7; t += DT) {
    const on = S.beltAt(e.p), near = Math.abs(end - e.p[0]) < 14;
    S.move(e, { ...idle, f: on || hold ? 1 : 0, yaw: yaw + (near ? lean : 0), jump: !!on && Math.abs(end - e.p[0]) < from }, DT); flown = Math.max(flown, e.p[0]);
    if (hold && !on && e.ground && Math.abs(e.p[0] - x) > 45) break; // on their own feet again: from here it is their own doing
  }
  assert(e.p[1] > -0.1, `${swift ? 'with speed, ' : ''}jumping within ${from} m of the end, leaning ${lean}: off the map at ${e.p.map((v) => v.toFixed(0))}`);
}
assert(flown > 120, `the leaps end at ${flown}: is something in the way?`);
{ // bots: across the lanes and along them, without stopping
  const map = graph({ ...sunder, pads: [] }), sides = [[-80, 0, 44.5], [-60, 0, 61], [-5, 0, 45], [5, 0, 63], [30, 0, 22], [44.2, 0, 30], [50, 0, -1], [60, 0, 15], [100, 0, -8], [80, 0, -29], [40, 0, -38.5], [0, 0, -26], [-34, 0, -40]];
  // (the routes leave the jump pads out, but may lead over one, which throws the bot off to a walkway: that way is left out)
  let now = 1e12, slowest = 0, crossed = 0, ridden = 0, pads = 0; const real = Date.now; Date.now = () => now;
  const st = { level: 'sunder', bots: 1 }, game = sim.create(st, level, { send() {}, cast() {} }), tick = () => { now += 1000 / 60; game.tick(1 / 60, now); };
  for (let i = 0; i < 600 && !Object.keys(st.players).length; i++) tick();
  const [bot] = Object.values(st.players); while (bot.dead) tick();
  for (const from of sides) for (const to of sides) if (from !== to) {
    const send = () => Object.assign(bot.ai, { goal: to, goalEnd: now + 30000, path: route(map, bot.p, to) });
    Object.assign(bot, { p: [from[0], 0.05, from[2]], v: [0, 0, 0], ammo: { shotgun: 9 }, ai: {} }); send();
    let t = 0, on = 0, lost = 0, thrown = false;
    for (; Math.hypot(bot.p[0] - to[0], bot.p[2] - to[2]) > 2 && t < 40 && !thrown; t += 1 / 60) {
      tick(); thrown = bot.ai.thrown || bot.p[1] > 4; if (S.beltAt(bot.p)) on += 1 / 60; assert(bot.p[1] > -1, `a bot from ${from} to ${to} fell off the map at ${bot.p}`);
      if (bot.ai.goal !== to) { lost++; send(); } // it took itself to be stuck (or had turned right round at the start)
    }
    if (thrown) { pads++; continue; }
    assert(lost < 3 && t < 25, `a bot from ${from} to ${to} lost its way ${lost} times and is at ${bot.p.map((v) => v.toFixed(0))} after ${t.toFixed(1)} s`);
    crossed += on > 0; ridden += on > 1; slowest = Math.max(slowest, t);
  }
  Date.now = real; assert(ridden > 40, `only ${ridden} rides`);
  console.log(`Sunder's belts ok: bots were on them on ${crossed} ways of ${sides.length * (sides.length - 1)}, rode along on ${ridden}, met a jump pad on ${pads}, the slowest in ${slowest.toFixed(1)} s`);
}
process.exit(0);
