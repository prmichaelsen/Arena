// @scry.entry
// id: code.arena-vehicle-assist-test~d3ca07ba
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:testing", "testing", "vehicle-assist", "topic:vehicles", "vehicles"]
// summary: >
//   Checks Vehicle Assist, 0 to 10, with the buggy and the hover bike: it glances off a corner that stops it at 0, a wall met head-on never turns it round, 0 drives exactly as
//   before on every level with vehicles, open ground, ramps, opponents and drops are left to the driver, and the help grows from step to step. Also: test-vehicle-assist.js,
//   vehicle-assist.js, glance.js, corner, pillar, lip, beached, U-turn.
// applies: >
//   changing vehicle-assist.js, glance.js or drive() in vehicles.js, adding a level with vehicles
// seeded_questions:
//   - "What checks Vehicle Assist?"
//   - "test-vehicle-assist.js"
// @scry.entry.end
// `node test-vehicle-assist.js`, about half a minute.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import * as A from './public/vehicle-assist.js';
import { DIALS, normal } from './public/dials.js';
import * as sim from './sim.js';
import level from './level.js';

const box = (min, max) => ({ min, max, c: 0 }), DT = 1 / 125, DEG = Math.PI / 180, ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], KINDS = ['buggy', 'bike'];
const yard = (...boxes) => S.setLevel({ ...level, levels: undefined, boxes: [box([-300, -1, -300], [300, 0, 300]), ...boxes], pads: [], items: [], belts: undefined, crates: undefined, spawns: [[0, 0, 200]] });
const car = (kind, p, yaw, fast = 0) => { const [x, z] = V.ahead(yaw); return { kind, p: [...p], v: [x * fast, 0, z * fast], yaw, fuel: 1 }; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), speed = (c) => Math.hypot(c.v[0], c.v[2]);
// drives with the key held and the eyes on `yaw`: where it ends, its slowest, and how far its way ever was from the way it looks
function go(c, n, sec, { yaw = c.yaw, aims, each, f = 1, jump = false } = {}) {
  const r = { c, slowest: Infinity, off: 0, turned: 0, hard: 0 };
  for (let i = 0; i < sec / DT; i++) {
    r.hard = Math.max(r.hard, A.drive(c, { f, s: 0, jump, yaw }, DT, [], n, aims)); r.slowest = Math.min(r.slowest, speed(c)); r.turned = Math.max(r.turned, Math.abs(c.help?.turn ?? 0));
    if (speed(c) > 2) r.off = Math.max(r.off, Math.abs(wrap(Math.atan2(-c.v[0], -c.v[2]) - yaw))); each?.(c, i);
  }
  return r;
}

{ // the corner of a building, clipped by 4 cm, straight on and at an angle to either side: at 0 it stops the vehicle, from 1 on the vehicle glances off and goes on
  for (const kind of KINDS) for (const yaw of [0, 8, -8]) {
    const { half, top } = V.KINDS[kind], meet = (n) => { yard(box([0, 0, -30], [40, 6, 0])); return go(car(kind, [0.04 - half + (30 - half) * Math.tan(yaw * DEG), 0.02, 30], yaw * DEG, top), n, 2.2); };
    const was = meet(0); assert(was.slowest < top * 0.25 && was.hard > top * 0.7, `${kind} at 0 is not caught by the corner, ${yaw} degrees: ${was.c.p}, ${was.slowest}`);
    for (const n of ALL) { const r = meet(n); assert(r.slowest > top * 0.7 && r.c.p[2] < -25, `${kind} at ${n} caught a corner it clips, ${yaw} degrees: ${r.slowest}, ${r.c.p}`); }
  }
}
{ // into a wall at an angle: with help it runs on along it, at 0 it crawls
  for (const kind of KINDS) {
    const run = (n, angle) => { yard(box([-300, 0, -40], [300, 6, -38])); const c = car(kind, [-60, 0.02, 0], -angle * DEG, 20), r = go(c, n, 5); return { ...r, way: c.p[0] + 60 }; };
    const off = run(0, 45), on = ALL.map((n) => run(n, 45));
    assert(on[4].way > off.way * 1.15, `${kind}: ${on[4].way} m along the wall at 5, ${off.way} at 0`); assert(on[9].way > off.way * 1.25, `${kind} ${on[9].way} ${off.way}`);
    for (const [i, r] of on.entries()) assert(r.way > off.way - 1, `${kind} at ${i + 1} gets less far than without: ${r.way}`);
  }
}
{ // a pillar: at 0 it is the end of the way, from 6 on it is driven round and the way goes on
  for (const kind of KINDS) for (const x of [0, 0.4]) {
    const past = (n) => { yard(box([-0.5 + x, 0, -1], [0.5 + x, 6, 0])); return go(car(kind, [0, 0.02, 45], 0, 20), n, 4); };
    assert(past(0).c.p[2] > 0); for (const n of [6, 8, 10]) { const r = past(n); assert(r.c.p[2] < -20 && Math.abs(r.c.p[0]) < 14 && r.slowest > 12, `${kind} at ${n} does not get round a pillar: ${r.c.p}, ${r.slowest}`); }
  }
}
{ // dead against a pillar, standing: whatever the step, it gets off and on its way
  for (const kind of KINDS) for (const n of ALL) for (const yaw of [5, 15, -15]) {
    yard(box([-0.6, 0, -1.2], [0.6, 6, 0])); const r = go(car(kind, [0.1, 0.02, V.KINDS[kind].half + 0.01], yaw * DEG), n, 3); assert(r.c.p[2] < -6, `${kind} at ${n} stays at the pillar, ${yaw} degrees: ${r.c.p}`);
  }
}
{ // straight at a wall: no help turns it round or back, and up to 5 it drives into it as its driver does
  for (const kind of KINDS) for (const n of [0, ...ALL]) for (const at of [0, 7]) {
    yard(box([-300, 0, -42], [300, 6, -40])); const c = car(kind, [at, 0.02, 0], 0, 10); let back = 0, far = 0; const r = go(c, n, 5, { each: (k) => { far = Math.min(far, k.p[2]); if (speed(k) > 2) back = Math.max(back, k.v[2]); } });
    assert(Math.abs(wrap(c.yaw)) <= 90 * DEG, `${kind} at ${n} faces ${c.yaw / DEG} degrees`); assert(r.turned <= Math.min(80, 8 * n + 24) * DEG + 1e-6, `${kind} at ${n} steers ${r.turned / DEG} degrees`);
    assert(far < -38 && c.p[2] < -35 && back < 7, `${kind} at ${n} turned away from the wall: ${c.p}, ${back}`);
    if (n <= 5) assert(Math.abs(c.p[0] - at) < 3 && r.turned < 0.01, `${kind} at ${n} left its line at a wall met head-on: ${c.p}, ${r.turned}`);
  }
}
{ // with nothing in the way nobody is steered, at any step: open ground, a ramp and the jump from it, a boost, backwards
  const ramp = [...Array(8)].map((_, i) => box([-6, 0, -12 - i], [6, 0.4 * (i + 1), -11 - i]));
  for (const kind of KINDS) for (const [boxes, more] of [[[], {}], [ramp, {}], [[], { jump: true }], [[], { f: -1 }]]) {
    const end = (n) => { yard(...boxes); const r = go(car(kind, [0, 0.02, 10], 0.1, 5), n, 3, { yaw: 0, ...more }); return [r.c.p, r.c.v, r.c.yaw, r.turned]; }, was = end(0);
    for (const n of [1, 2, 5, 10]) assert.deepEqual(end(n), was, `${kind} at ${n}`);
  }
}
{ // an opponent in front of a wall, and one in front of a pillar, is driven at; with nobody there it would steer
  for (const kind of KINDS) for (const n of [5, 10]) {
    const end = (aims) => { yard(box([-1, 0, -31], [1, 6, -29])); let near = 99; const r = go(car(kind, [0, 0.02, 20], 0, 20), n, 2.5, { aims, each: (c) => { near = Math.min(near, Math.hypot(c.p[0], c.p[2] + 26)); } }); return { ...r, near }; };
    assert(end(() => [[0, 0, -26]]).near < 0.5, `${kind} at ${n} is steered away from an opponent`); assert(end(() => []).turned > 0.05); assert(end(() => [[40, 0, -26]]).turned > 0.05);
  }
  const people = new Map([[1, { snaps: [{ p: [1, 0, 0] }] }], [2, { snaps: [{ p: [2, 0, 0] }] }], [3, { snaps: [{ p: [3, 0, 0] }], side: 1 }], [4, { snaps: [{ p: [4, 0, 0] }], dead: true }], [5, { snaps: [] }]]);
  assert.deepEqual(A.rivals(people, 1, (w) => w.side === 1), [[2, 0, 0]]);
}
{ // on a bridge a pillar is not driven round into the depth
  for (const kind of KINDS) for (const n of [3, 6, 10]) {
    S.setLevel({ ...level, levels: undefined, boxes: [box([-300, -40, -300], [300, -39, 300]), box([-3, -1, -60], [3, 0, 60]), box([-2.2, 0, -1], [2.2, 6, 1])], pads: [], items: [], belts: undefined, crates: undefined, spawns: [[0, 0, 50]] });
    const r = go(car(kind, [0, 0.02, 40], 0, 15), n, 6); assert(r.c.p[1] > -0.5, `${kind} at ${n} was steered off a bridge: ${r.c.p}`);
  }
}
{ // standing with one corner on a ledge, where its wheels find nothing to push on: with help it gets off
  const end = (n) => { yard(box([1.0, 0, -4], [5, 0.6, 4])); return go(car('buggy', [0, 0.62, 0], Math.PI / 2), n, 2).c.p[0]; }; assert(end(0) > -3, `${end(0)}`); for (const n of [1, 2, 10]) assert(end(n) < -12, `at ${n}: ${end(n)}`);
}
{ // every level with vehicles: at 0 it is the old drive() to the last digit, and over many ways at random more help gets them further, in even steps
  let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, levels = S.allLevels(level).filter((l) => l.vehicles?.length), runs = [], RUNS = 24;
  assert(levels.some((l) => l.id === 'sandbox')); assert(levels.length >= 3);
  for (const l of levels) { S.setLevel(l); let k = 0; for (let g = 0; k < RUNS && g < 20000; g++) {
    const home = l.vehicles[Math.floor(rnd() * l.vehicles.length)], K = V.KINDS[home.kind], r = rnd() * 60, a = rnd() * 7, x = home.p[0] + Math.cos(a) * r, z = home.p[2] + Math.sin(a) * r, p = [x, (S.ground ? S.ground.height(x, z) : home.p[1]) + 0.05, z], yaw = rnd() * 6.28 - 3.14;
    if (!Number.isFinite(p[1]) || S.ground?.steep(x, z) || S.blocked(p, K.tall, K.half) || S.overChasm(x, z) || S.stormy(p) || S.rayWorld([x, p[1] + 0.5, z], [0, -1, 0]) > 2) continue; k++; runs.push([l, home.kind, p, yaw]);
  } assert.equal(k, RUNS, `${l.id}: room for ${k}`); }
  for (const [l, kind, p, yaw] of runs) { S.setLevel(l); const a = car(kind, p, yaw), b = car(kind, p, yaw), input = { f: 1, s: 0, jump: false, yaw }; for (let i = 0; i < 300; i++) assert.equal(A.drive(a, input, DT, [], 0), V.drive(b, input, DT, [])); assert.deepEqual(a, b); }
  const way = [0, 2, 5, 10].map((n) => runs.reduce((sum, [l, kind, p, yaw]) => { S.setLevel(l); let run = 0, at = p; const r = go(car(kind, p, yaw), n, 3, { each: (c) => { run += Math.hypot(c.p[0] - at[0], c.p[2] - at[2]); at = [...c.p]; } }); assert(r.turned <= Math.min(80, 8 * n + 24) * DEG + 1e-6); assert(r.c.p.every(Number.isFinite)); return sum + run; }, 0) / runs.length);
  assert(way.every((w, i) => !i || w > way[i - 1] + 1), `metres driven at 0, 2, 5 and 10: ${way}`); console.log('metres driven in 3 s at 0, 2, 5 and 10:', way.map((w) => w.toFixed(1)).join(', '));
  ALL.reduce((a, n) => { const b = A.powers(n); if (a) for (const k of ['most', 'sees', 'slip', 'reach']) assert(Math.abs(b[k] - a[k] - (A.powers(2)[k] - A.powers(1)[k])) < 1e-9, `${k} at ${n}`); return b; }, null);
}
{ // the room setting: 0 to 10, the host's to set, told to everyone; bots drive without it
  assert.deepEqual([DIALS.vehicleassist.min, DIALS.vehicleassist.max, DIALS.vehicleassist.step], [0, 10, 1]); assert(normal().vehicleassist > 0 && normal().vehicleassist < 5);
  const casts = [], st = { bots: 0 }, g = sim.create(st, level, { send() {}, cast: (m) => casts.push(m) }), ids = ['Ann', 'Bob'].map((x) => { const { id } = g.join(x, `key-${x}`); g.enter(id, false); return id; });
  g.message(ids[1], { t: 'dials', set: { vehicleassist: 7 } }); assert.equal(st.dials.vehicleassist, normal().vehicleassist); g.message(ids[0], { t: 'dials', set: { vehicleassist: 11 } }); assert.equal(st.dials.vehicleassist, normal().vehicleassist);
  g.message(ids[0], { t: 'dials', set: { vehicleassist: 7 } }); assert.equal(casts.find((m) => m.t === 'dials').set.vehicleassist, 7); assert.equal(g.level.dials.vehicleassist, 7);
}
console.log('vehicle assist ok');
