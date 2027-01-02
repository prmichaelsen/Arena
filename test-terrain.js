// Sloped ground (public/terrain.js): the ray tests, walking up, sliding down, landing, the edge, and that
// levels without it are untouched.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { terrain, CLIMB } from './public/terrain.js';
import level from './level.js';

let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
{ // a ray meets the ground where stepping along it finely says it does
  const t = terrain({ x: -30, z: -20, step: 3, w: 21, d: 15, h: Array.from({ length: 315 }, () => rnd() * 8) });
  let met = 0;
  for (let n = 0; n < 4000; n++) {
    const o = [rnd() * 80 - 40, rnd() * 16 - 1, rnd() * 60 - 30], a = rnd() * 6.283, e = (rnd() - 0.6) * 1.6;
    const d = n % 50 === 0 ? [0, -1, 0] : n % 50 === 1 ? [1, 0, 0] : [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
    const at = (q) => o.map((x, i) => x + d[i] * q);
    let slow = Infinity; for (let q = 0; q < 120; q += 0.02) { const p = at(q); if (t.over(p[0], p[2]) && p[1] < t.height(p[0], p[2])) { slow = q; break; } }
    const fast = t.ray(o, d, 120); if (slow < Infinity) met++;
    if (Math.abs(fast - slow) <= 0.03 || fast === slow) continue;
    const p = at(fast); assert(fast < slow && Math.abs(p[1] - t.height(p[0], p[2])) < 1e-4, `ray ${n}: ${fast}, stepping says ${slow}`); // a sliver the steps jumped over
  }
  assert(met > 1000);
}
// a floor, a slope of 0.5 up to a bench at 10 m, a wall of slope 3 up to 40 m
const shape = (x) => (x < 0 ? 0 : x < 20 ? x / 2 : x < 40 ? 10 : x < 50 ? 10 + (x - 40) * 3 : 40);
const w = 81, d = 41, h = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) h.push(shape(-80 + i * 2));
const hill = { ...level, id: 'hill', levels: undefined, pads: [], items: [], flyers: undefined, dummies: undefined, ground: { x: -80, z: -40, step: 2, w, d, h }, boxes: [{ min: [-60, 0, -5], max: [-50, 3, 5], c: 0 }], spawns: [[-20, 0, 0], [30, 10, 0]] };
S.checkLevel(hill); S.setLevel(hill);
const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, east = { ...idle, f: 1, yaw: -Math.PI / 2 }, west = { ...idle, f: 1, yaw: Math.PI / 2 };
const body = (p) => ({ p: [...p], v: [0, 0, 0], ground: false });
const run = (e, input, sec, each, dt = DT) => { for (let i = 0; i < sec / dt; i++) { S.move(e, input, dt); assert(e.p[1] >= S.ground.height(e.p[0], e.p[2]) - 0.01, `went under the ground at ${e.p}`); each?.(e); } return e; };
{ // up the slope at full speed without leaving it, then stopped by the wall
  const e = run(body([-20, 0.01, 0]), idle, 0.3); assert(e.ground);
  let jumped = 0; run(e, east, 2.6, (x) => { if (!x.ground) jumped++; }); assert.equal(jumped, 0, 'lost footing on a slope');
  assert(e.p[0] > 25 && Math.abs(e.p[1] - 10) < 0.05, `not on the bench: ${e.p}`);
  run(e, east, 3); assert(e.p[0] < 41 && e.p[1] < 12, `climbed a wall: ${e.p}`);
  run(e, { ...east, jump: true }, 6); assert(e.p[1] < 26, `jumped up a wall: ${e.p}`);
  run(run(e, idle, 3), west, 5); assert(e.p[0] < -20 && Math.abs(e.p[1]) < 0.05 && e.ground, `did not come back down: ${e.p}`);
}
for (const dt of [1 / 125, 1 / 60, 1 / 20]) { // dropped on the wall: slides to its foot. Thrown fast at everything: never through it
  const e = run(body([46, 60, 3]), idle, 6, null, dt); assert(e.p[0] < 41 && Math.abs(e.p[1] - 10) < 0.1 && e.ground, `did not slide down: ${e.p}`);
  for (let n = 0; n < 60; n++) { const q = body([rnd() * 100 - 50, 45, rnd() * 60 - 30]); q.v = [rnd() * 100 - 50, rnd() * 60 - 40, rnd() * 100 - 50]; run(q, rnd() < 0.5 ? east : west, 4, null, dt); assert(q.p[0] < 79.01 && q.p[0] > -79.01 && Math.abs(q.p[2]) < 39.01, `left the map: ${q.p}`); }
}
{ // a box on the ground still stops people, and can be stood on; shots meet whichever comes first
  const e = run(body([-30, 0.01, 0]), west, 3); assert(e.p[0] > -50, 'walked through a box');
  const on = run(body([-55, 6, 0]), idle, 2); assert(on.ground && Math.abs(on.p[1] - 3) < 0.01, `not on the box: ${on.p}`);
  assert(Math.abs(S.rayWorld([-55, 9, 0], [0, -1, 0]) - 6) < 1e-6); assert(Math.abs(S.rayWorld([10, 9, 0], [0, -1, 0]) - 4) < 1e-6);
  assert(Math.abs(S.rayWorld([-20, 11, 20], [1, 0, 0]) - (60 + 1 / 3)) < 0.01, 'a level shot does not meet the wall');
}
{ // where a cliff falls off onto a box a little lower, people go down its face or jump, never through it (Sirocco's bunkers, 2027-01-02)
  const fall = []; for (let j = 0; j < 21; j++) for (let i = 0; i < 41; i++) fall.push(i <= 20 ? 10 : 0); // 2 m from one point to the next: at x = 0 it starts to fall
  const lip = { ...hill, ground: { x: -40, z: -20, step: 2, w: 41, d: 21, h: fall }, boxes: [{ min: [0, 0, -20], max: [20, 9.4, 20], c: 0 }], spawns: [[-20, 10, 0]] }; S.setLevel(lip);
  for (const dt of [1 / 125, 1 / 60]) for (const yaw of [-1.57, -1.2, -0.7]) { let low = 0; const e = body([-6, 10.01, 0]); for (let i = 0; i < 1.2 / dt; i++) { S.move(e, { ...east, yaw }, dt); low = Math.min(low, e.p[1] - S.ground.height(e.p[0], e.p[2])); } assert(low > -0.02, `${-low} m inside the cliff`); assert(e.p[0] > 1 && Math.abs(e.p[1] - 9.4) < 0.05 && e.ground, `not down on the box: ${e.p}`); }
  S.setLevel(hill);
}
for (const [bad, why] of [[{ ground: { ...hill.ground, h: [1] } }, /height for every point/], [{ spawns: [[30, 5, 0]] }, /under the ground/]]) assert.throws(() => S.checkLevel({ ...hill, ...bad }), why);
S.setLevel(level); assert.equal(S.ground, null, 'the ground stayed after changing level');
console.log(`terrain ok (slopes up to ${CLIMB} m per metre can be walked)`);
