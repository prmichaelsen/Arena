// @scry.entry
// id: code.arena-ice-west-crust-test~69349642
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "ice-level", "bridge", "ledge", "topic:testing", "testing"]
// summary: >
//   Checks bridge 2 and the west crust of ArenaCraft's ice level: the plan's lines, floor, ceiling and sides of the closed bridge without a gap, its panes, the walk from
//   bridge 1 to the southern ledge and back, the way down into the canyon, that nobody climbs up there, and eight minutes of bots. Also: test-ice-west-crust.js, stuck bots.
// applies: >
//   changing bridge 2, the west crust or the shape of the closed bridges, a red west crust test
// seeded_questions:
//   - "What checks bridge 2 of the ice level?"
//   - "test-ice-west-crust.js"
// @scry.entry.end
// Bridge 2 with the west crust (ice-west-crust.js). `node test-ice-west-crust.js`, about half a minute.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { half, line } from './ice-plan.js';
import { AT, CRUST, FROM, SHELF, TO, X } from './ice-west-crust.js';
import { HEAD, LOOK, WIDE, Y, tunnelBridge } from './ice-tunnel-bridge.js';
import { off } from './public/ice-roof.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const far = (o, d) => S.rayWorld(o, d), stand = (x, z, from = Y + 2) => from - far([x, from, z], [0, -1, 0]), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

{ // where it is, and how wide
  assert.deepEqual([CRUST.at(-1), SHELF], line('bridge 2, a tunnel')); assert.equal(half('bridge 2, a tunnel'), WIDE);
  for (let i = 1; i < CRUST.length; i++) { const [a, b] = [CRUST[i - 1], CRUST[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    for (let s = 0; s <= d; s += 0.5) for (const k of [-2.7, -1.5, 0, 1.5, 2.7]) /* its edges are as uneven as the ground's grid of 1.25 m */ { const x = a[0] + (b[0] - a[0]) * s / d + n[0] * k, z = a[1] + (b[1] - a[1]) * s / d + n[1] * k, y = stand(x, z); assert(Math.abs(y - Y) < 0.45, `the crust is at ${y} at ${x}, ${z}`); } }
}
{ // the tunnel: closed all along, with eight panes, and the canyon runs on under it
  for (let z = FROM + 0.5; z < TO; z += 0.5) for (const x of [X - 2.9, X, X + 2.9]) {
    assert(Math.abs(stand(x, z, Y + 1) - Y) < 0.01, `no floor at ${x}, ${z}`); assert(Math.abs(far([x, Y + 1, z], [0, 1, 0]) - (HEAD - 1)) < 0.01, `the ceiling is open at ${x}, ${z}`);
    for (const h of [0.4, (LOOK[0] + LOOK[1]) / 2 - Y, 3.3]) for (const s of [-1, 1]) { const d = far([X, Y + h, z], [s, 0, 0]); assert(d >= WIDE - 0.01 && d < WIDE + 0.7, `its side is ${d} m off at ${z}, ${h} m up`); }
  }
  const { windows } = tunnelBridge(AT, [[-34, 40], [-2, 70]]), panes = l.boxes.filter((b) => b.pane && b.min[1] === LOOK[0] && Math.abs(b.min[0] - X) < 5 && b.min[2] > FROM); assert.equal(panes.length, 2 * windows.length);
  for (const [a, b] of windows) assert([-6, 6].some((d) => far([X + d, (LOOK[0] + LOOK[1]) / 2, (a + b) / 2], [0, -1, 0]) > 5), `both windows at ${a} look into the ice`);
  for (const x of [X - 2, X, X + 2]) assert(far([x, 1, 55], [0, 1, 0]) > 8 && S.ground.height(x, 55) < 0.5, 'people run through the canyon under it');
}
// on foot, with the game's own movement
const walk = (pts, jump = false) => { const e = { p: [pts[0][0], stand(...pts[0]) + 0.05, pts[0][1]], v: [0, 0, 0], ground: true }; for (const [x, z] of pts.slice(1)) { let t = 0; while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); assert((t += 1 / 125) < 8, `stuck at ${e.p} on the way to ${x}, ${z}`); } } return e.p[1]; };
for (const k of [-1.4, 0, 1.4]) { const way = [[-14, -45], [-14, -33], [-20.5, -26.5], [-36 + k, -12], [-36 + k, 14], [X + k, 33], [X + k, 81], [X, 85]]; for (const w of [way, [...way].reverse()]) assert(Math.abs(walk(w) - Y) < 0.3); }
assert(walk([[X, 37.5], [X - 3, 37.2], [X - 9, 41.5]]) < 0.5, 'off its end into the canyon');
{ // it is a way down and not a way up, and nobody gets onto the ridges beside it
  let high = 0; for (let x = -46; x <= -20; x += 1) for (let z = 30; z <= 42; z += 2) { const y = S.ground.height(x, z); if (y > 1 || S.blocked([x, y + 0.05, z])) continue; for (const to of [[-33, 18], [-27, 23.5], [-21, 30], [X, 33], [X, 37]]) { const e = { p: [x, y + 0.05, z], v: [0, 0, 0], ground: true }; for (let i = 0; i < 500; i++) { S.move(e, { f: 1, s: 0, jump: true, yaw: Math.atan2(e.p[0] - to[0], e.p[2] - to[1]) }, 1 / 125); high = Math.max(high, e.p[1]); } } }
  assert(high < 9, `someone climbs ${high} m up from the canyon`); let top = 0;
  for (let i = 1; i < CRUST.length; i++) for (let t = 0.1; t < 1; t += 0.1) for (const s of [-1, 1]) { const [a, b] = [CRUST[i - 1], CRUST[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, u = [x - s * (b[1] - a[1]) / d * 9, z + s * (b[0] - a[0]) / d * 9], e = { p: [x, stand(x, z) + 0.05, z], v: [0, 0, 0], ground: true };
    for (let k = 0; k < 500; k++) { S.move(e, { f: 1, s: 0, jump: true, yaw: Math.atan2(e.p[0] - u[0], e.p[2] - u[1]) }, 1 / 125); if (e.ground && !S.ground.steep(e.p[0], e.p[2])) top = Math.max(top, e.p[1]); } }
  assert(top < 15.5, `someone stands ${top} m up on a ridge`);
  console.log(`bridge 2: ${TO - FROM} m long, ${2 * WIDE} by ${HEAD} m inside; walked both ways from bridge 1, down into the canyon and not up (${high.toFixed(1)} m), and nobody stands higher than ${top.toFixed(1)} m`);
}
{ // bots
  const g = graph(l), up = [X, Y + 0.02, 59]; for (const to of [[-98, 6.05, 13.6], [95, 0.05, -6], [-34, 0.05, 42]]) assert(route(g, up, to) && route(g, to, up), `no way between bridge 2 and ${to}`);
  const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast() {}, send() {} }), since = {}, been = { crust: 0, bridge: 0 }; let longest = 0, where = null;
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 6) continue;
    for (const p of Object.values(st.players)) { const [x, y, z] = p.p, on = y > 11 && (off([CRUST.at(-1), SHELF], x, z) < 4 ? 'bridge' : off(CRUST, x, z) < 4 && 'crust'); if (p.dead || !on) { delete since[p.id]; continue; } been[on] += 0.1;
      const q = since[p.id]; if (!q || st.overUntil || p.ai.perch || flat(q.p, p.p) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } } }
  console.log(`eight minutes of bots: ${Object.entries(been).map(([k, s]) => `${k} ${Math.round(s)} s`).join(', ')}, at most ${(longest / 1000).toFixed(1)} s within 3 m`);
  assert(longest < 8000, `a bot stood within 3 m for ${longest / 1000} s at ${where}`); for (const [k, s] of Object.entries(been)) assert(s > 3, `bots were on the ${k} for ${s} s`);
}
