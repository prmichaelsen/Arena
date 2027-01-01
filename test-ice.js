// @scry.entry
// id: code.arena-ice-test~b38e4ed1
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:testing", "testing"]
// summary: >
//   Checks ArenaCraft's ice level as far as it is built: that its lines are the plan's, the sizes of the east base, that nobody can shoot into its hall from
//   above, that there is no gap between roof and wall, the ramp, and eight minutes of bots. Also: test-ice.js, hall, 25 m, 6.5 m, collar, stuck bots.
// applies: >
//   changing the ice level, adding a piece to it, a red ice test
// seeded_questions:
//   - "What checks the ice level?"
//   - "test-ice.js"
// @scry.entry.end
// The ice level as far as it is built. `node test-ice.js`, about half a minute.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as plan from './agent/design/ice-level/plan.mjs';
import { APPROACH, DOOR, E, HALL, HIGH, NORTH_CANYON, RAMP, SOUTH_CANYON, ramp } from './ice-east-base.js';
import { off, outside, slabs } from './public/ice-roof.js';
import { graph, route } from './paths.js';
import { suits } from './next-vote.js';
import { MODES } from './public/modes.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const floor = (x, z) => S.ground.height(x, z), up = (x, z, y = floor(x, z) + 0.1) => y + S.rayWorld([x, y, z], [0, 1, 0]), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

{ // where things are on the plan
  const line = (name) => plan.ways.find((w) => w[0] === name)[2], end = (name, mine, n) => assert.deepEqual(mine.slice(-n), line(name).slice(-n).map((p) => p.slice(0, mine[0].length)), name);
  assert.deepEqual(E, plan.E.slice(0, 2)); end('north canyon', NORTH_CANYON, 4); end('south canyon', SOUTH_CANYON, 4); assert.deepEqual([...APPROACH].reverse().slice(0, 4), line('east approach').slice(0, 4).map((p) => p.slice(0, 2)));
  assert.deepEqual([...RAMP].reverse(), line('south shelf').slice(-3));
  console.log('its lines are the plan\'s');
}
{ // the hall's sizes, its roof and its ways in
  for (let a = 0; a < 360; a += 5) for (const r of [2, 6, 9, 11.5]) {
    const x = E[0] + Math.sin(a * Math.PI / 180) * r, z = E[1] + Math.cos(a * Math.PI / 180) * r, q = ramp(x, z); if (q.along > 4 && q.side < 4) continue;
    assert(Math.abs(floor(x, z)) < 0.3, `the hall's floor is ${floor(x, z)} at ${x}, ${z}`); assert(Math.abs(up(x, z, 3) - HIGH) < 0.01, `its ceiling is at ${up(x, z, 3)}`);
  }
  // round the edge: either a wall that reaches the roof, or a way in, 5 m high. The three together take up more than half of it
  let open = 0; for (let a = 0; a < 360; a++) {
    const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180), at = (r) => [E[0] + s * r, E[1] + c * r], [x, z] = at(HALL + 0.5), free = S.rayWorld([E[0], 3, E[1]], [s, 0, c]);
    if (free > HALL + 2) { open++; assert(S.blocked([x, floor(x, z) + 0.1, z], 1) || Math.abs(up(x, z) - DOOR) < 0.01, `${a}: a way in ${up(x, z)} m high`); }
    for (let r = 0; r <= HALL + 0.7; r += 0.1) { const [u, v] = at(r), g = floor(u, v); assert(g > DOOR || up(u, v) <= HIGH + 0.01, `${a}: open sky at ${u}, ${v}`); }
  }
  for (let x = 69; x < 88; x += 0.5) for (let z = -24; z < 6; z += 0.5) if (off(APPROACH, x, z) < 8 && off(NORTH_CANYON, x, z) > 12) assert(floor(x, z) > DOOR || Math.abs(up(x, z) - DOOR) < 0.01, `the approach has no roof at ${x}, ${z}`);
  for (let x = 69; x < 99; x += 1) for (let z = -50; z < 32; z += 1) if (off(NORTH_CANYON, x, z) < 9.9 || off(SOUTH_CANYON, x, z) < 9.9 || off(APPROACH, x, z) < 5.9) assert(floor(x, z) < 0.5, `less room than on the plan at ${x}, ${z}: ${floor(x, z)}`);
  assert(open > 180 && open < 290, `${open} degrees of the hall are open`);
  for (const r of l.land.roofs) for (const b of slabs(r, 0)) for (const x of [b.min[0], b.max[0]]) assert(Math.abs(outside(r, x, (b.min[2] + b.max[2]) / 2)) < 0.15, 'a box ends where the outline does');
  console.log(`the hall is 25 m across and ${HIGH} m high, its ways in ${DOOR} m; ${open} of 360 degrees are open`);
}
{ // nobody shoots in from above: from over the ice a head inside is only seen through a way in, so at a low angle, and from few places
  let n = 0, seen = 0, most = 0; for (let x = 72; x < 116; x += 4) for (let z = -48; z < 30; z += 4) { if (floor(x, z) < 10) continue; const o = [x, Math.max(floor(x, z), 12) + 1.6, z];
    for (const [dx, dz] of [[0, 0], [-6, 0], [6, 0], [0, 6], [0, -6]]) { const p = [E[0] + dx, 1.5, E[1] + dz], far = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); n++; if (S.rayWorld(o, p.map((v, i) => (v - o[i]) / far)) >= far - 0.5) { seen++; most = Math.max(most, Math.asin((o[1] - p[1]) / far) * 180 / Math.PI); } } }
  assert(n > 200 && seen / n < 0.1 && most < 27, `${seen} of ${n}, at up to ${most} degrees`); console.log(`from ${n / 5} places on top of the ice ${Math.round(seen / n * 100)}% of looks into the hall get in, none steeper than ${Math.round(most)} degrees`);
}
{ // the ramp: 5 m wide, smooth, and walked up and down with the game's own movement
  for (let s = 8; s < 42; s += 2) { const first = Math.hypot(8, 24), [a, b] = s < first ? [RAMP[0], RAMP[1]] : [RAMP[1], RAMP[2]], t = s < first ? s / first : (s - first) / Math.hypot(3, 34), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    for (const k of [-2, 0, 2]) assert(Math.abs(floor(x + n[0] * k, z + n[1] * k) - ramp(x, z).y) < 1, `${s} m up the ramp, ${k} beside its middle: ${floor(x + n[0] * k, z + n[1] * k)}, not ${ramp(x, z).y}`); }
  const walk = (pts) => { const e = { p: [pts[0][0], floor(...pts[0]) + 0.02, pts[0][1]], v: [0, 0, 0], ground: true }; let t = 0; for (const [x, z] of pts.slice(1)) while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); assert((t += 1 / 125) < 8, `stuck at ${e.p}`); } return e.p[1]; };
  const way = [[101.5, -6], [102.9, -4.4], [109, 14], [107.6, 30]]; assert(walk(way) > 8.5); assert(walk([...way].reverse()) < 0.3); console.log('the ramp goes up to the southern ledge and down again');
}
assert(l.boxes.some((b) => b.ice === 'rib') && !l.boxes.some((b) => b.ice === 'egg'), 'the nest is resin, and has no eggs: its creatures are born as live larvae');
{ // for bots, modes and the vote
  const g = graph(l); for (const a of l.spawns) for (const b of [...l.spawns, ...l.items.filter((i) => !i.leap).map((i) => i.p)]) assert(route(g, a, b), `no way from ${a} to ${b}`);
  for (const mode of Object.keys(MODES)) assert(!suits(mode, l), 'it comes up in the vote while it is being built');
  let kills = 0, stuck = 0, longest = 0, where = null; const st = { level: 'ice', bots: 6 }, sim = create(st, level, { cast(m) { if (m.t === 'kill') kills++; }, send() {} }), since = {}, been = { hall: 0, ledge: 0, north: 0, south: 0, approach: 0, labyrinth: 0 };
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 6) continue;
    for (const p of Object.values(st.players)) { if (p.dead) { delete since[p.id]; continue; } const [x, y, z] = p.p; assert(y > -11, `${p.p} fell out`);
      been[y < -2 ? 'labyrinth' : y > 5 ? 'ledge' : Math.hypot(x - E[0], z - E[1]) < HALL ? 'hall' : off(APPROACH, x, z) < 8 && off(NORTH_CANYON, x, z) > 11 && off(SOUTH_CANYON, x, z) > 11 ? 'approach' : z < -10 ? 'north' : 'south'] += 0.1;
    for (const p of Object.values(st.players)) { if (p.dead) { delete since[p.id]; continue; } const [x, y, z] = p.p; assert(y > S.LOST - 3, `${p.p} fell out`);
      been[y > 5 ? 'ledge' : Math.hypot(x - E[0], z - E[1]) < HALL ? 'hall' : off(APPROACH, x, z) < 6 ? 'approach' : z < -10 ? 'north' : 'south'] += 0.1;
      const q = since[p.id]; if (!q || st.overUntil || flat(q.p, p.p) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } if (q && now - q.t > 8000 && !q.told) { q.told = true; stuck++; } } }
  assert(kills > 60, `${kills} kills`); assert(stuck <= 2, `${stuck} times a bot stood within 3 m for 8 s, the longest ${longest / 1000} s at ${where}`); for (const [k, s] of Object.entries(been)) assert(s > 20, `bots were in the ${k} for ${s} s`);
  console.log(`eight minutes of bots: ${kills} kills, at most ${(longest / 1000).toFixed(1)} s within 3 m, seconds in each part: ${Object.entries(been).map(([k, s]) => `${k} ${Math.round(s)}`).join(', ')}`);
}
