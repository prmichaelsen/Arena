// @scry.entry
// id: code.arena-ice-labyrinth-east-test~0009037b
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "labyrinth", "chamber", "topic:testing", "testing"]
// summary: >
//   Checks the east half of the labyrinth under ArenaCraft's ice level: its lines against the plan, the sizes of tunnels, chamber, ramp, hole and pane, that there
//   is no gap in the ice over them, a walk through all of it both ways, the fall down the hole, and eight minutes of bots. Also: test-ice-labyrinth-east.js, leak,
//   stuck bots, room for a circle, hop.
// applies: >
//   changing the labyrinth's east half or the ground of the ice level near it, a red test of the labyrinth's east half
// seeded_questions:
//   - "What checks the chamber and the hole of the ice level?"
//   - "test-ice-labyrinth-east.js"
// @scry.entry.end
// The east half of the labyrinth of ArenaCraft's ice level. `node test-ice-labyrinth-east.js`, about half a minute.
import assert from 'node:assert/strict';
process.env.FILL = '0';
import * as S from './public/shared.js';
import { thin, ways } from './ice-plan.js';
import { FLOOR, HEAD, MAZE, MOUTH, SHAFT } from './ice-labyrinth-entrance.js';
import { CHAMBER, EAST_MOUTH, HOLE, PANE, TUNNELS } from './ice-labyrinth-east.js';
import { off } from './public/ice-roof.js';
import { graph, route } from './paths.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const floor = (x, z) => S.ground.height(x, z), named = (name) => ways.filter((w) => w[0] === name).map((w) => w[2]), steps = (pts) => pts.slice(1).map((b, i) => [pts[i], b]), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const legs = TUNNELS.flatMap(steps), ALL = [...TUNNELS, ...MAZE], allLegs = ALL.flatMap(steps), ramp = (x, z) => off(EAST_MOUTH, x, z), chamber = (x, z) => Math.hypot(x - CHAMBER.x, z - CHAMBER.z), hole = (x, z) => Math.hypot(x - HOLE.x, z - HOLE.z);
const within = ([x0, z0, x1, z1], x, z, more = 0) => x > x0 - more && x < x1 + more && z > z0 - more && z < z1 + more;

{ // where things are
  const lines = named('labyrinth'); for (const [a, b] of legs) { assert(a[2] === FLOOR && b[2] === FLOOR); for (let t = 0; t <= 1; t += 0.1) { const [x, z] = mix(a, b, t); assert(lines.some((pts) => off(pts, x, z) < 0.05), `off the plan between ${a} and ${b}`); } }
  for (const [a, b] of lines.flatMap(steps)) for (let t = 0; t <= 1; t += 0.1) { const [x, z] = mix(a, b, t); assert(ALL.some((pts) => off(pts, x, z) < 0.05), `the plan's tunnel between ${a} and ${b} is not dug`); }
  assert.deepEqual(EAST_MOUTH, [[82, 40, 0], [46, 51, FLOOR]]); assert.deepEqual([HOLE.x, HOLE.z, 2 * HOLE.r], [30, 40, 4]); assert.deepEqual([CHAMBER.x, CHAMBER.z, 2 * CHAMBER.r], [-2, 49, 12]);
  const c = thin.find((q) => q[0] === 'c'); assert(within(PANE, c[1], c[2])); assert(Math.abs((PANE[0] + PANE[2]) / 2 - c[1]) < 1);
  for (const [x, z] of ALL.flatMap((pts) => [pts[0], pts.at(-1)])) assert(allLegs.filter(([a, b]) => off([a, b], x, z) < 0.05).length > 1 || z < 28, `a dead end at ${x}, ${z}`);
  console.log('its lines are the plan\'s, and there is no dead end');
}
{ // sizes
  const wides = []; for (const [a, b] of legs) { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (let s = 0; s <= long; s += 0.7) { const x = a[0] + u[0] * s, z = a[1] + u[1] * s, f = floor(x, z); assert(Math.abs(f - FLOOR) < 0.3, `the floor is at ${f} at ${x}, ${z}`); if (hole(x, z) < 3.2 || within(PANE, x, z, 1.5)) continue;
      const up = S.rayWorld([x, FLOOR + 1, z], [0, 1, 0]) + 1; if (ramp(x, z) > 4) assert(Math.abs(up - HEAD) < 0.02, `${up} m high at ${x}, ${z}`);
      if (allLegs.some(([p, q]) => (p !== a || q !== b) && off([p, q], x, z) < 4.5) || ramp(x, z) < 5 || chamber(x, z) < CHAMBER.r + 2 || hole(x, z) < 6) continue;
      wides.push(S.rayWorld([x, FLOOR + 1, z], [-u[1], 0, u[0]]) + S.rayWorld([x, FLOOR + 1, z], [u[1], 0, -u[0]])); } }
  wides.sort((a, b) => a - b); const least = wides[0], usual = wides[wides.length >> 1]; assert(wides.length > 60 && least > 3.4 && usual > 4 && usual < 5, `${wides.length} places, ${least} m wide and more, usually ${usual}`);
  const [a, b] = EAST_MOUTH, long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; let roofed = 0, n = 0;
  for (let s = 2; s < long; s++) for (const k of [-2.4, 0, 2.4]) { const x = a[0] + u[0] * s - u[1] * k, z = a[1] + u[1] * s + u[0] * k, want = FLOOR * s / long, room = S.rayWorld([x, floor(x, z) + 0.3, z], [0, 1, 0]); assert(Math.abs(floor(x, z) - want) < 0.75, `${s} m down the ramp, ${k} beside its middle: ${floor(x, z)}, not ${want}`); assert(room > 2.3, `too low at ${x}, ${z}`); n++; if (room < 20) roofed++; }
  assert(roofed / n > 0.5, `${roofed} of ${n}`);
  // the chamber: round, level, and room for a circle of 5 m, as test-modes.js asks of every place
  for (let d = 0; d < 360; d += 5) for (const r of [0, 2, 4, 5.8]) { const x = CHAMBER.x + Math.sin(d * Math.PI / 180) * r, z = CHAMBER.z + Math.cos(d * Math.PI / 180) * r; assert(Math.abs(floor(x, z) - FLOOR) < 0.3, `the chamber's floor is at ${floor(x, z)} at ${x}, ${z}`); }
  let far = 0; for (let d = 0; d < 360; d += 3) { const w = S.rayWorld([CHAMBER.x, FLOOR + 2.5, CHAMBER.z], [Math.sin(d * Math.PI / 180), 0, Math.cos(d * Math.PI / 180)]); assert(w > 5.5, `its wall is ${w} m away at ${d} degrees`); if (w < 7.5) far++; } assert(far > 50, `${far} of 120 looks meet its wall`);
  let ok = 0; for (const r of [2.5, 5]) for (let i = 0; i < 12; i++) if (!S.blocked([CHAMBER.x + Math.sin(i * Math.PI / 6) * r, FLOOR + 0.05, CHAMBER.z + Math.cos(i * Math.PI / 6) * r])) ok++; assert(ok >= 18, `${ok} of 24 places free in the chamber`);
  console.log(`tunnels usually ${usual.toFixed(1)} m wide, nowhere less than ${least.toFixed(1)}; the ramp is ${long.toFixed(0)} m long, ${Math.round(roofed / n * 100)}% of it roofed; the chamber is level, with ${ok} of 24 places free`);
}
{ // no gaps: daylight is only seen up the ramps, through the panes and up the hole, and the canyon's floor is whole
  const allowed = (p) => hole(p[0], p[2]) < HOLE.r + 0.3 || within(PANE, p[0], p[2], 0.1) || within(SHAFT, p[0], p[2], 0.1) || ramp(p[0], p[2]) < 6 || off(MOUTH, p[0], p[2]) < 6 || p[0] > 62 || p[0] < -62 || off([[1, 0], [11, 0]], p[0], p[2]) < 29; let out = 0, n = 0;
  for (const [a, b] of [...legs, [[CHAMBER.x - 4, CHAMBER.z, 0], [CHAMBER.x + 4, CHAMBER.z, 0]]]) for (let t = 0.05; t < 1; t += 0.09) { const [x, z] = mix(a, b, t), o = [x, FLOOR + 1.5, z]; if (ramp(x, z) < 6) continue;
    for (let i = 0; i < 300; i++) { const y = Math.random() * 1.4 - 0.4, w = Math.random() * 6.283, c = Math.sqrt(1 - Math.min(1, y * y)), d = [Math.sin(w) * c, y, Math.cos(w) * c], far = S.rayWorld(o, d), p = o.map((v, k) => v + d[k] * far), q = o.map((v, k) => v + d[k] * Math.min(far, (-0.5 - o[1]) / Math.max(d[1], 1e-6))); n++; if (p[1] > -0.5 && !allowed(q)) { out++; if (out < 9) console.log('out', o, p); } } }
  assert.equal(out, 0); const [canyon] = named('south canyon'); let places = 0;
  for (let x = -6; x < 84; x += 0.5) for (let z = 28; z < 82; z += 0.5) if (off(canyon, x, z) < 9.5 && ramp(x, z) > 5.5 && hole(x, z) > HOLE.r + 0.3 && !l.boxes.some((b) => b.limb && x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2])) { const y = 4 - S.rayWorld([x, 4, z], [0, -1, 0]); places++; assert(Math.abs(y) < 0.45, `the canyon's floor is at ${y} at ${x}, ${z}`); }
  for (let d = 0; d < 360; d += 10) assert(5 - S.rayWorld([HOLE.x + Math.sin(d * Math.PI / 180) * 1.6, 5, HOLE.z + Math.cos(d * Math.PI / 180) * 1.6], [0, -1, 0]) < FLOOR + 0.6, `something stands in the hole at ${d} degrees`);
  console.log(`${n} looks from the tunnels find no gap, and the canyon's floor is whole at ${places} places but for the hole`);
}
const person = (p) => ({ p: [...p], v: [0, 0, 0], ground: true }), step = (e, x, z) => S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125), go = (e, pts, limit = 20) => { let t = 0; for (const [x, z] of pts) while (Math.hypot(x - e.p[0], z - e.p[2]) > 0.8) { step(e, x, z); if ((t += 1 / 125) > limit) return null; } return t; };
{ // pane c: seen through and not gone through
  const pane = l.boxes.find((b) => b.pane && b.min[0] === PANE[0] && b.min[2] === PANE[1]), over = [30, 1.7, 47.5], under = [30, FLOOR + 1.6, 47.5], sees = () => S.rayWorld(over, [0, -1, 0]) > over[1] - under[1]; assert(pane);
  assert(!sees(), 'shots stop at it'); assert(S.paned([30, 0.1, 47.5], under), 'and blasts'); S.setLevel({ ...l, boxes: l.boxes.filter((b) => b !== pane) }); assert(sees(), 'the tunnel is seen through it'); S.setLevel(l);
  const e = person([30, 0.05, 44]); assert(go(e, [[30, 53]], 4)); assert(Math.abs(e.p[1]) < 0.4, `walking over the pane ends at ${e.p}`); console.log('pane c is seen through, walked over, not gone through');
}
{ // all of it walked with the game's own movement, both ways
  for (const way of [...TUNNELS, EAST_MOUTH]) for (const pts of [way, [...way].reverse()]) { const [x, z] = pts[0], e = person([x, floor(x, z) + 0.05, z]); assert(go(e, pts.slice(1)), `stuck at ${e.p} on the way from ${pts[0]} to ${pts.at(-1)}`); assert(Math.abs(e.p[1] - pts.at(-1)[2]) < 0.6, `${e.p}`); }
  const canyon = [[-2, 70], [30, 44.6], [57, 69], [77.5, 51.5], [86, 38], [97, 14]]; for (const pts of [canyon, [...canyon].reverse()]) { const e = person([pts[0][0], 0.05, pts[0][1]]); assert(go(e, pts.slice(1)), `stuck at ${e.p} in the canyon`); assert(e.p[1] > -0.5); }
  // the hole: whoever walks to its middle from any side falls down it and is on their feet below, and nobody jumps up it
  for (let d = 0; d < 360; d += 30) { const e = person([HOLE.x + Math.sin(d * Math.PI / 180) * 4, 0.05, HOLE.z + Math.cos(d * Math.PI / 180) * 4]); let t = 0; while (!(e.ground && e.p[1] < FLOOR + 0.5)) { if (hole(e.p[0], e.p[2]) > 0.5) step(e, HOLE.x, HOLE.z); else S.move(e, { f: 0, s: 0, jump: false, yaw: 0 }, 1 / 125); assert((t += 1 / 125) < 5, `hangs at ${e.p}, from ${d} degrees`); } assert(go(e, [[34, 37], [20, 38]], 5), `stuck below at ${e.p}`); }
  for (let d = 0; d < 360; d += 15) for (const off of [-1, 0, 1]) { const [u, v] = [Math.sin(d * Math.PI / 180), Math.cos(d * Math.PI / 180)], e = person([HOLE.x + u * 7 - v * off, 0.05, HOLE.z + v * 7 + u * off]); for (let t = 0; t < 1.6; t += 1 / 125) S.move(e, { f: 1, s: 0, jump: false, yaw: d * Math.PI / 180 }, 1 / 125); assert(e.p[1] < -3, `whoever runs at the hole from ${d} degrees, ${off} m beside its middle, ends at ${e.p}`); }
  const e = person([HOLE.x, FLOOR + 0.05, HOLE.z]); let high = -99; for (let i = 0; i < 1000; i++) { S.move(e, { f: 0, s: 0, jump: true, yaw: 0 }, 1 / 125); high = Math.max(high, e.p[1]); } assert(high < -4, `a jump under the hole gets to ${high}`);
  console.log('all of it is walked both ways, and the hole leads down only');
}
{ // bots: every place can be reached, every part is used, and none gets stuck
  const g = graph(l), low = [CHAMBER.x, FLOOR + 0.02, CHAMBER.z]; for (const s of l.spawns) assert(route(g, s, low) && route(g, low, s), `no way between ${s} and the chamber`);
  const spots = { chamber: (x, z) => chamber(x, z) < CHAMBER.r, ramp: (x, z) => ramp(x, z) < 3, hole: () => false }; TUNNELS.forEach((pts, k) => { spots[`tunnel ${k + 1}`] = (x, z) => off(pts, x, z) < 2.2 && chamber(x, z) > 7; });
  { // one bot alone goes down the hole when its way leads there
    const st = { level: 'ice', bots: 1 }, sim = create(st, level, { cast() {}, send() {} }), run = (secs, done) => { for (let i = 0; i < secs * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (done?.()) return i / 60; } return null; }; run(1); const [b] = Object.values(st.players), to = [34, FLOOR + 0.02, 37];
    for (const [x, z] of [[20, 49.5], [30, 46], [38, 48]]) { b.p = [x, 0.05, z]; b.v = [0, 0, 0]; const path = route(g, b.p, to); assert(path.some((p, i) => i && hole(p[0], p[2]) < 0.5 && p[1] < FLOOR + 1 && path[i - 1][1] > -0.5), `the way down from ${x}, ${z} is not by the hole`); Object.assign(b.ai, { goal: to, path, goalEnd: now + 15000, lost: false, last: null }); const t = run(6, () => b.p[1] < FLOOR + 1); assert(t, `it is still at ${b.p}, from ${x}, ${z}`); }
  }
  const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast() {}, send() {} }), since = {}, was = {}, been = Object.fromEntries(Object.keys(spots).map((k) => [k, 0])); let longest = 0, where = null;
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now);
    for (const p of Object.values(st.players)) { const [x, y, z] = p.p; if (!p.dead && hole(x, z) < HOLE.r + 0.5 && y < -3 && was[p.id] >= -3) been.hole++; was[p.id] = p.dead ? -99 : y; }
    if (i % 6) continue;
    for (const p of Object.values(st.players)) { if (p.dead) { delete since[p.id]; continue; } const [x, y, z] = p.p, near = y < -0.7 && (TUNNELS.some((pts) => off(pts, x, z) < 4) || ramp(x, z) < 4 || chamber(x, z) < 8) || hole(x, z) < 6; assert(y > S.LOST - 3, `${p.p} fell out`);
      if (y < -0.7) for (const [k, at] of Object.entries(spots)) if (at(x, z)) been[k] += 0.1;
      const q = since[p.id]; if (!q || st.overUntil || !near || Math.hypot(q.p[0] - x, q.p[2] - z) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } } }
  console.log(`eight minutes of 8 bots: ${Object.entries(been).map(([k, s]) => `${k} ${Math.round(s)}${k === 'hole' ? ' times' : ' s'}`).join(', ')}; at most ${(longest / 1000).toFixed(1)} s within 3 m, at ${where?.map((v) => v.toFixed(1))}`);
  assert(longest < 8000, `a bot stood within 3 m for ${longest / 1000} s at ${where}`); for (const [k, s] of Object.entries(been)) assert(s > 0, `no bot used the ${k}`);
}
