// @scry.entry
// id: code.arena-ice-west-base-test~e564617d
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "ice-level", "west-base", "topic:testing", "testing"]
// summary: >
//   Checks the west base of ArenaCraft's ice level: its lines against the plan, the shelf's size and height, the open sky, the approach's sloping roof, every ramp
//   walked down and up with the game's own movement, the cover, and eight minutes of bots that use each part and do not get stuck. Also: test-ice-west-base.js.
// applies: >
//   changing ice-west-base.js, changing the ice level's ground
// seeded_questions:
//   - "What checks the west base of the ice level?"
//   - "ice level west base test"
// @scry.entry.end
// The west base of the ice level (ice-west-base.js).   node test-ice-west-base.js   SEED=7 for other dice
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { line } from './ice-plan.js';
import { APPROACH, CLIMB, COVER, HIGH, LEVEL, NORTH, ROOFS, ROOM, SHELF, SOUTH, TOP, W, beside, floor as planned } from './ice-west-base.js';
import { off, outside } from './public/ice-roof.js';
import { flags } from './flag-places.js';
import { graph, route } from './paths.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const floor = (x, z) => S.ground.height(x, z), up = (x, z) => S.rayWorld([x, floor(x, z) + 0.1, z], [0, 1, 0]) + 0.1, flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const round = (r) => [...Array(72)].map((_, i) => [W[0] + Math.sin(i * Math.PI / 36) * r, W[1] + Math.cos(i * Math.PI / 36) * r]);

{ // where things are on the plan: each way is the plan's, but level up to where its ramp begins
  for (const [name, mine] of [['north canyon', NORTH], ['south canyon', SOUTH], ['west approach', APPROACH], ['north shelf', CLIMB]]) assert.deepEqual(mine.slice(2), line(name).slice(1, 3), name);
  assert.deepEqual(W, line('north canyon')[0].slice(0, 2)); console.log('its lines are the plan\'s');
}
{ // the shelf: 6 m up, 19 m across and level, nothing over it
  for (const r of [0, 3, 6, 9]) for (const [x, z] of round(r)) { assert(Math.abs(floor(x, z) - HIGH) < 0.15, `the shelf is ${floor(x, z)} high at ${x}, ${z}`); assert(S.rayWorld([x, HIGH + 2.6, z], [0, 1, 0]) > 100, `something is over the shelf at ${x}, ${z}`); }
  const [flag] = flags('ice'); assert(Math.hypot(flag.p[0] - W[0], flag.p[2] - W[1]) < 0.1 && Math.abs(flag.p[1] - HIGH) < 0.05, `magenta's flag is at ${flag.p}`);
  let open = 0; for (const [x, z] of round(SHELF + 2.5)) if (floor(x, z) < HIGH + 2.5) open++; assert(open > 36 && open < 66, `${open} of 72 directions are open`);
  console.log(`the shelf is ${LEVEL * 2} m across, ${HIGH} m up, under the open sky, and open on ${open * 5} of 360 degrees`);
}
{ // the ways: as wide and as high as on the plan, and roofed or not
  const along = (way, step, f) => { for (let i = 2; i < way.length; i++) { const [a, b] = [way[i - 1], way[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 0; k <= n; k++) f(a.map((v, c) => v + (b[c] - v) * k / n), [-(b[1] - a[1]), b[0] - a[0]].map((v) => v / Math.hypot(b[0] - a[0], b[1] - a[1]))); } };
  for (const [name, way, half] of [['north', NORTH, 9], ['south', SOUTH, 9], ['approach', APPROACH, 5.5], ['climb', CLIMB, 3]]) along(way, 2, ([x, z, y], n) => { for (const k of [-half, -half / 2, 0, half / 2, half]) {
    const u = x + n[0] * k, v = z + n[1] * k, c = beside(CLIMB, u, v); if (name !== 'climb' && c.along > LEVEL - 1 && c.side < 5.2) continue; if (v > 46 || v < -34 && name === 'climb') continue; if (name === 'south' && off(line('west mouth'), u, v) < 5) continue; // the labyrinth's ramp begins there
    assert(Math.abs(floor(u, v) - y) < 1.3, `${name}: ${floor(u, v).toFixed(2)} and not ${y.toFixed(2)} high at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    if (name !== 'approach') assert(S.rayWorld([u, floor(u, v) + 2.9, v], [0, 1, 0]) > 100 || ROOFS.some((r) => outside(r, u, v) < 0.3) || v < -34 || v > 34, `${name}: no open sky at ${u}, ${v}`); } });
  let low = 99, high = 0; along(APPROACH, 0.5, ([x, z], n) => { if (outside(ROOFS[0], x, z) > -4 || x > -53) return; for (const k of [-5, 0, 5]) { const t = up(x + n[0] * k, z + n[1] * k); low = Math.min(low, t); high = Math.max(high, t); } });
  assert(low > ROOM - 0.3 && high < ROOM + 2, `the approach is ${low} to ${high} m high`);
  for (let x = -76; x < -54; x += 0.5) for (let z = -6; z < 16; z += 0.5) if (beside(APPROACH, x, z).side < 8 && beside(NORTH, x, z).side > 12.5 && beside(SOUTH, x, z).side > 12.5 && outside(ROOFS[0], x, z) < -0.5) assert(floor(x, z) > TOP - 0.1 || up(x, z) < 8, `a hole in the approach's roof at ${x}, ${z}`);
  console.log(`the approach is ${low.toFixed(1)} to ${high.toFixed(1)} m high all the way down, and nothing else has a roof`);
}
{ // walked down and up with the game's own movement
  const walk = (pts) => { const e = { p: [pts[0][0], floor(...pts[0]) + 0.02, pts[0][1]], v: [0, 0, 0], ground: true }; let t = 0; for (const [x, z] of pts.slice(1)) { t = 0; while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); assert((t += 1 / 125) < 6, `stuck at ${e.p}`); } } return e.p[1]; };
  for (const [name, pts, end] of [['north canyon', [[-95, 1], [-90, -12], [-88, -37]], 0], ['south canyon', [[-96, 19], [-92, 34], [-83, 46]], 0.8], ['middle approach', [[-88, 8.4], [-78, 6], [-53, 2.2]], 0], ['northern ledge', [[-98, 6.4], [-100.3, 1.6], [-106, -14], [-104.9, -34]], 10.2]]) {
    const down = walk(pts), back = walk([...pts].reverse()); assert(Math.abs(down - end) < 0.9, `${name}: ends ${down} high, not ${end}`); assert(Math.abs(back - HIGH) < 0.4, `${name}: back at ${back}`);
  }
  for (let z = -33; z < -26; z++) { let top = 0; for (let x = -102; x < -98; x += 0.25) top = Math.max(top, floor(x, z)); assert(top > beside(CLIMB, -104.9, z).y + 3.1, `the crest beside the climb is only ${top} high at z ${z}`); } // nobody jumps over it
  for (const b of COVER) assert(Math.abs(HIGH + b.h - (HIGH + 20 - S.rayWorld([b.x, HIGH + 20, b.z], [0, -1, 0]))) < 0.1, `no cover at ${b.x}, ${b.z}`);
  console.log('both canyons, the approach and the northern ledge are reached from the shelf and left for it again');
}
{ // bots
  const g = graph(l), near = (p) => p[0] < -50; for (const a of l.spawns.filter(near)) for (const b of l.spawns) { assert(route(g, a, b), `no way from ${a} to ${b}`); assert(route(g, b, a), `no way from ${b} to ${a}`); }
  let stuck = 0, longest = 0, where = null; const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast() {}, send() {} }), since = {}, been = { shelf: 0, north: 0, south: 0, approach: 0, climb: 0 };
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 6) continue;
    for (const p of Object.values(st.players)) { if (p.dead) { delete since[p.id]; continue; } const [x, y, z] = p.p; assert(y > S.LOST - 3, `${p.p} fell out`); if (x > -52 || z < -36 || z > 46) { delete since[p.id]; continue; }
      const c = beside(CLIMB, x, z); been[c.along > LEVEL && c.side < 4 ? 'climb' : Math.hypot(x - W[0], z - W[1]) < SHELF ? 'shelf' : z < -6 && planned(x, z).d < 1 ? 'north' : z > 21 ? 'south' : 'approach'] += 0.1;
      const q = since[p.id]; if (!q || st.overUntil || p.ai.perch || flat(q.p, p.p) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } if (q && now - q.t > 8000 && !q.told) { q.told = true; stuck++; } } }
  console.log(`eight minutes of bots: at most ${(longest / 1000).toFixed(1)} s within 3 m, seconds in each part: ${Object.entries(been).map(([k, s]) => `${k} ${Math.round(s)}`).join(', ')}`);
  assert(stuck <= 2, `${stuck} times a bot stood within 3 m for 8 s, the longest ${longest / 1000} s at ${where}`); for (const [k, s] of Object.entries(been)) assert(s > 8, `bots were in the ${k} for ${s} s`);
}
