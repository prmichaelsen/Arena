// @scry.entry
// id: code.arena-ice-canyon-test~9eac09cd
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "canyon", "bridge", "topic:testing", "testing"]
// summary: >
//   Checks the north canyon of ArenaCraft's ice level and bridge 1: that they have the places and sizes of the rough model, that the bridge can be walked over and run
//   under, that its boxes lie where its picture is, the ledges, and eight minutes of bots there. Also: test-ice-canyon.js, 20 m wide, 12 m high, arch, fallen ice, ridge, stuck bots.
// applies: >
//   changing the north canyon, bridge 1 or an arch, a red ice canyon test
// seeded_questions:
//   - "What checks bridge 1 of the ice level?"
//   - "test-ice-canyon.js"
// @scry.entry.end
// The north canyon with bridge 1. `node test-ice-canyon.js`, about half a minute.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from './public/shared.js';
import * as plan from './agent/design/ice-level/plan.mjs';
import { BLOCKS, BRIDGE, CRUST, NORTH, SHELF, canyon } from './ice-canyon.js';
import { archBoxes, blockBoxes, local, topOf, under } from './public/ice-arch.js';
import { arch, block } from './public/ice-pieces.js';
import { off } from './public/ice-roof.js';
import { graph, route } from './paths.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const floor = (x, z) => S.ground.height(x, z), stand = (x, z, from) => from - S.rayWorld([x, from, z], [0, -1, 0]), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const inBox = (x, y, z) => l.boxes.some((b) => x > b.min[0] && x < b.max[0] && y > b.min[1] && y < b.max[1] && z > b.min[2] && z < b.max[2]);
// along a line of points, every `step` metres: a place, and which way is sideways
function* along(pts, step = 1) { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz); for (let s = 0; s < n; s += step) yield { x: a[0] + dx * s / n, z: a[1] + dz * s / n, side: [-dz / n, dx / n] }; } }

{ // where things are in the plan and in the model
  const line = (name) => plan.ways.find((w) => w[0] === name), xz = (pts) => pts.map((p) => p.slice(0, 2));
  assert.deepEqual(NORTH, xz(line('north canyon')[2]).slice(2, 9)); assert.deepEqual(SHELF.slice(0, 3), xz(line('north shelf')[2]).slice(1, 4)); assert.deepEqual(CRUST, xz(line('west crust')[2]).slice(0, 2));
  assert.equal(BRIDGE.x[1] - BRIDGE.x[0], line('bridge 1, open')[1]); assert.equal((BRIDGE.x[0] + BRIDGE.x[1]) / 2, line('bridge 1, open')[2][0][0]); assert.equal(BRIDGE.top, 12);
  const py = readFileSync(new URL('./agent/design/mocks/ice-level-chunks/build.py', import.meta.url), 'utf8'), said = py.match(/for x, z, w, d, h, yaw, tilt in (\[\(-34.*?\)\]):/)[1].replaceAll('(', '[').replaceAll(')', ']');
  assert.deepEqual(BLOCKS.map((b) => [b.x, b.z, b.w, b.d, Math.round((b.h + 0.3) * 100) / 100, b.yaw, b.tilt]), JSON.parse(said)); assert.equal(BLOCKS.length, 6);
  console.log('its lines are the plan\'s, and the six blocks stand where the model has them');
}
{ // 20 m wide, 12 m high
  let least = 99, most = 0, low = 99; const [CLEFT, STAIR, PERCH, ...LOW] = ['west cleft', 'north stair', 'perch', 'crouch tunnel 2', 'crouch tunnel 4'].map((n) => plan.ways.find((w) => w[0] === n)[2].map((p) => p.slice(0, 2)));
  for (const { x, z, side } of along(NORTH)) { if (Math.abs(x) > 66) continue;
    for (let k = -9.5; k <= 9.5; k += 0.5) { const u = x + side[0] * k, v = z + side[1] * k; if (off(NORTH, u, v) < 9.6 && off(STAIR, u, v) > 5.5) assert(floor(u, v) < 0.7 && !S.ground.steep(u, v), `no room at ${u}, ${v}: ${floor(u, v)}`); }
    for (const s of [-1, 1]) { let r = 0; while (floor(x + side[0] * s * r, z + side[1] * s * r) < 2 && r < 30) r += 0.1; const away = off(NORTH, x + side[0] * s * r, z + side[1] * s * r); if (away < r - 2 || r > 20 || off(CLEFT, x + side[0] * s * r, z + side[1] * s * r) < 7 || off(STAIR, x + side[0] * s * r, z + side[1] * s * r) < 7 || off(PERCH, x + side[0] * s * r, z + side[1] * s * r) < 5 || LOW.some((c) => off(c, x + side[0] * s * r, z + side[1] * s * r) < 4)) continue; // the inside of a bend, the mouth of a cleft or of a crouch tunnel, which boxes fill up, over the stair, or the cave and its passage, whose walls are boxes
      least = Math.min(least, away); most = Math.max(most, away); } }
  for (let x = -66; x <= 66; x += 0.7) for (let z = -92; z < -24; z += 0.7) { const away = off(NORTH, x, z); if (away > 15 && away < 16 && off(CLEFT, x, z) > 8 && off(STAIR, x, z) > 7 && off([[1, 0], [11, 0]], x, z) > 31 && LOW.every((c) => off(c, x, z) > 4) && off(PERCH, x, z) > 4.5) low = Math.min(low, floor(x, z)); }
  assert(least > 9.8 && most < 13, `the walls are ${least} to ${most} m from the middle`); assert(low > 11.5, `a wall is only ${low} m high`);
  console.log(`the canyon's walls stand ${least.toFixed(1)} to ${most.toFixed(1)} m from its middle and are at least ${low.toFixed(1)} m high`);
}
{ // the arch: its boxes are its picture, and nothing hangs in the opening
  let n = 0, wrong = 0; const a = BRIDGE, own = archBoxes(a, 0), hit = (x, y, z) => own.some((b) => x >= b.min[0] && x <= b.max[0] && y >= b.min[1] && y <= b.max[1] && z >= b.min[2] && z <= b.max[2]);
  for (let x = a.x[0] + 0.1; x < a.x[1]; x += 0.45) for (let z = a.z[0] + 0.1; z < a.z[1]; z += 0.45) for (let y = 0.3; y < 12; y += 0.4) {
    const k = Math.min(...[[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].map(([i, j]) => under(a, Math.max(a.x[0], Math.min(a.x[1], x)), z + i) + j)), g = Math.max(...[0.9, -0.9].map((i) => under(a, x, Math.max(a.z[0], Math.min(a.z[1], z + i)))));
    n++; if (y > g + 0.9 && !hit(x, y, z)) wrong++; if (y < k - 0.9 && hit(x, y, z)) wrong++; }
  assert.equal(wrong, 0, `${wrong} of ${n} places`);
  for (const b of BLOCKS) { const own = blockBoxes(b, 0); for (let u = -b.w / 2 - 1; u < b.w / 2 + 1; u += 0.2) for (let v = -b.d / 2 - 1; v < b.d / 2 + 1; v += 0.2) { const c = Math.cos(b.yaw * Math.PI / 180), s = Math.sin(b.yaw * Math.PI / 180), x = b.x + u * c - v * s, z = b.z - u * s - v * c, e = Math.max(Math.abs(u) - b.w / 2, Math.abs(v) - b.d / 2), [p, q] = local(b, x, z); assert(Math.abs(p - u) + Math.abs(q - v) < 1e-9);
    const top = Math.max(-9, ...own.filter((o) => x >= o.min[0] && x <= o.max[0] && z >= o.min[2] && z <= o.max[2]).map((o) => o.max[1])); if (e > 0.5) assert(top < 0, 'a box stands out of a block'); if (e < -0.5) assert(Math.abs(top - topOf(b, v)) < 0.35, `a block's top is at ${top}, drawn at ${topOf(b, v)}`); } }
  for (const s of [arch(a), ...BLOCKS.map(block)]) { assert(s.pos.length === s.nor.length && s.pos.every(Number.isFinite) && s.nor.every(Number.isFinite)); for (let i = 0; i < s.pos.length; i += 9) { const p = s.pos.slice(i, i + 9), u = [0, 1, 2].map((k) => p[k + 3] - p[k]), w = [0, 1, 2].map((k) => p[k + 6] - p[k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; assert(c[0] * s.nor[i] + c[1] * s.nor[i + 1] + c[2] * s.nor[i + 2] >= 0, 'a triangle faces inward'); } }
  for (let z = -66; z < -41; z += 0.5) for (const x of [-17.5, -14, -10.5]) assert(Math.abs(stand(x, z, 14) - 12) < 0.01, `the bridge is at ${stand(x, z, 14)} at ${x}, ${z}`);
  assert(stand(-18.6, -56, 14) < 1 && stand(-9.4, -50, 14) < 1, 'it is wider than 8 m'); const mid = under(a, -14, -53.4); assert(mid > 10.8 && Math.abs(floor(-14, -53.4) + 0.2 + S.rayWorld([-14, floor(-14, -53.4) + 0.2, -53.4], [0, 1, 0]) - mid) < 0.05);
  for (let x = a.x[0] + 0.7; x < a.x[1] - 0.7; x += 0.3) for (const s of [-1, 1]) for (let k = 0; k < 14.3; k += 0.2) { const z = -41 + 30 * x / 34 + s * k; assert(floor(x, z) < 0.6, `the wall sticks out in front of the arch's foot at ${x}, ${z}: ${floor(x, z)}`); }
  console.log(`the arch is 8 m wide, 12 m up, open for ${mid.toFixed(1)} m in its middle, and its ${own.length} boxes lie where it is drawn`);
}
{ // on foot, with the game's own movement
  const walk = (pts, y = floor(...pts[0]) + 0.05) => { const e = { p: [pts[0][0], y, pts[0][1]], v: [0, 0, 0], ground: true }; for (const [x, z] of pts.slice(1)) { let t = 0; while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); if ((t += 1 / 125) > 9) return null; } } return e.p; };
  const over = [[-45, -85], [-14, -84], [-14, -53], [-14, -33], [-20.5, -26.5]]; for (const w of [over, [...over].reverse()]) { const p = walk(w); assert(p && p[1] > 11.5, `over the bridge: ${p}`); }
  for (const dx of [-3.2, 3.2]) { const p = walk([[-14 + dx, -80], [-14 + dx, -32]]); assert(p && p[1] > 11.5, `along the bridge's edge: ${p}`); }
  const ledge = [[-104.9, -36], [-104, -50], [-76, -85], [24, -85]]; for (const w of [ledge, [...ledge].reverse()]) assert(walk(w), 'along the northern ledge');
  const way = canyon({ on: (x, z) => [x, 0, z] }).ways[0].map((p) => [p[0], p[2]]); for (const w of [way, [...way].reverse()]) { const p = walk(w); assert(p && p[1] < 1, `through the canyon: ${p}`); }
  // nobody gets up on the ice beside the ledges, where they could look across the whole level
  for (const { x, z, side } of along([[-104, -50], [-76, -85], [24, -85]], 3)) for (const s of [-1, 1]) { const u = [x + side[0] * s * 9, z + side[1] * s * 9]; if (off(NORTH, ...u) < 16 || Math.abs(u[0] + 14) < 8) continue; const e = { p: [x, floor(x, z) + 0.05, z], v: [0, 0, 0], ground: true }; for (let i = 0; i < 4 * 125; i++) { S.move(e, { f: 1, s: 0, jump: true, yaw: Math.atan2(e.p[0] - u[0], e.p[2] - u[1]) }, 1 / 125); assert(!e.ground || S.ground.steep(e.p[0], e.p[2]) || e.p[1] < 15.5, `someone gets up the ridge at ${e.p}`); } }
  console.log('people walk over the bridge, under it and along the ledges, and do not get up on the ridges');
}
{ // bots
  const g = graph(l), mine = canyon({ on: (x, z, up = 0.02) => [x, floor(x, z) + up, z] }); for (const a of mine.spawns) for (const b of [...mine.spawns, ...mine.items.map((i) => i.p), [95, 0.2, -6]]) assert(route(g, a, b), `no way from ${a} to ${b}`);
  let kills = 0, stuck = 0, longest = 0, where = null; const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast(m) { if (m.t === 'kill') kills++; }, send() {} }), since = {}, been = { bend: 0, bridge: 0, ledge: 0, east: 0 };
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 6) continue;
    for (const p of Object.values(st.players)) { const [x, y, z] = p.p; if (p.dead || off(NORTH, x, z) > 14 && off(SHELF, x, z) > 5) { delete since[p.id]; continue; }
      been[y > 9 ? (Math.abs(x + 14) < 4.5 && z > -73 ? 'bridge' : 'ledge') : x < 16 ? 'bend' : 'east'] += 0.1;
      const q = since[p.id]; if (!q || st.overUntil || p.ai.perch || flat(q.p, p.p) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } if (q && now - q.t > 8000 && !q.told) { q.told = true; stuck++; } } }
  assert(stuck <= 1, `${stuck} times a bot stood within 3 m for 8 s, the longest ${longest / 1000} s at ${where}`); for (const [k, s] of Object.entries(been)) assert(s > (k === 'bridge' ? 1 : 10), `bots were on the ${k} for ${s} s`);
  console.log(`eight minutes of bots: ${kills} kills on the level, at most ${(longest / 1000).toFixed(1)} s within 3 m, seconds in each part: ${Object.entries(been).map(([k, s]) => `${k} ${Math.round(s)}`).join(', ')}`);
}
