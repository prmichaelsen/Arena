// @scry.entry
// id: code.arena-ice-cavern-test~149526f1
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:testing", "testing"]
// summary: >
//   Checks the cavern of ArenaCraft's ice level: its sizes, no gap to the sky, the leaps to the crow's nest ledges, that a fall ends a life, and bots on its bridges for eight minutes. Also: test-ice-cavern.js, leap test, chasm, lip, bots that fall.
// applies: >
//   changing the cavern, its bridges or how bots behave at an edge on sloped ground
// seeded_questions:
//   - "What checks the cavern of the ice level?"
//   - "test-ice-cavern.js"
// @scry.entry.end
// The cavern of ArenaCraft's ice level (ice-cavern.js): its sizes, the leaps to the crow's nest ledges, that a fall is the end, that it is closed on every side,
// and what bots do in it. `node test-ice-cavern.js`, about ten seconds.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { CAVERN, line, nests } from './ice-plan.js';
import { DOME, LOST } from './ice-cavern.js';
import { off } from './public/ice-roof.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const down = (x, y, z) => y - S.rayWorld([x, y, z], [0, -1, 0]), far = (o, d) => S.rayWorld(o, d);
assert(l.boxes.length < 3200, `${l.boxes.length} boxes`);

{ // sizes: 64 by 54 m, the big bridge 12 m wide, the lower one 9.6 m wide, 10 m further down and at a right angle, a roof 16 m up
  const ew = far([6, -5, 11], [1, 0, 0]) + far([6, -5, 11], [-1, 0, 0]), ns = far([-4, -3, 8], [0, 0, 1]) + far([-4, -3, 8], [0, 0, -1]);
  assert(Math.abs(ew - 2 * 30.0) < 4, `${ew} m from west to east at z = 11`); assert(Math.abs(ns - 54) < 2.5, `${ns} m from north to south`);
  for (let x = -25; x <= 37; x++) for (const z of [-5.9, 0, 5.9]) assert(Math.abs(down(x, 2, z)) < 0.01, `the big bridge has a gap at ${x}, ${z}`);
  for (let z = -27; z <= 27; z++) for (const x of [1.3, 6, 10.7]) if (Math.abs(z) > 6) assert(Math.abs(down(x, -3.5, z) + 10) < 0.06, `the lower bridge has a gap at ${x}, ${z}: ${down(x, -3.5, z)}`);
  assert(down(20, 2, 6.2) < LOST && down(11, -5, 12) < LOST, 'nothing beside the bridges');
  for (const { p: [x, z, y], size: [a, b] } of nests) for (const i of [-1, 1]) for (const k of [-1, 0]) assert(Math.abs(down(x + i * (a / 2 - 0.1), y + 2, z + k * Math.sign(z) * (b / 2 - 0.1)) - y) < 0.01, `a gap in the nest at ${x}, ${z}`);
  const up = far([6, 0.1, 0], [0, 1, 0]); assert(Math.abs(up + 0.1 - CAVERN.roof) < 0.9, `the roof is ${up} m up`); console.log(`64 by 54 m: ${ew.toFixed(1)} by ${ns.toFixed(1)}; the roof ${up.toFixed(1)} m up`);
}
{ // closed: no look from the big bridge ends in the sky, and nobody outside it can look in but through its ways in and the window
  let out = 0, n = 0; for (const x of [-15, 6, 25]) for (let a = 0; a < 360; a += 3) for (let b = -10; b <= 90; b += 4) { const [p, q] = [a * Math.PI / 180, b * Math.PI / 180], d = [Math.cos(p) * Math.cos(q), Math.sin(q), Math.sin(p) * Math.cos(q)]; n++; if (far([x, 1.6, 0], d) > 200) { out++; if (b > 12) assert.fail(`open to the sky from ${x}: ${a}, ${b}`); } }
  console.log(`${out} of ${n} looks from the big bridge end in the sky`);
}
{ // the approaches are roofed all the way, 5 m high, but where a cleft comes in
  const cleft = (x, z) => ['west cleft', 'east cleft'].some((n) => off(line(n).map((p) => p.slice(0, 2)), x, z) < 7); let n = 0;
  for (const name of ['west approach', 'east approach']) for (let x = -56; x < 70; x += 0.5) { const pts = line(name), i = pts.findIndex((p, k) => k && (p[0] - x) * (pts[k - 1][0] - x) <= 0); if (i < 1 || Math.abs(x - 6) < 35) continue; const [a, b] = [pts[i - 1], pts[i]], z0 = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    for (const k of [-5, 0, 5]) { const z = z0 + k, y = S.ground.height(x, z); if (y > 3 || cleft(x, z)) continue; const up = far([x, y + 0.1, z], [0, 1, 0]); n++; assert(up > 4.5 && up < 6.5, `${name}: ${up} m high at ${x}, ${z}`); } }
  assert(n > 100); }
// ---------- leaps, with the game's own movement ----------
const leap = (from, to, edge, axis, high) => {
  const e = { p: [from[0], from[2] + 0.02, from[1]], v: [0, 0, 0], ground: true }; let up = false;
  for (let i = 0; i < 400; i++) {
    const yaw = Math.atan2(e.p[0] - to[0], e.p[2] - to[1]), over = Math.sign(edge - (axis ? from[1] : from[0])) * (e.p[axis ? 2 : 0] - edge), jump = !up && over > -0.6; up ||= jump;
    const gap = Math.hypot(e.p[0] - to[0], e.p[2] - to[1]), g = S.GRAVITY, left = (e.v[1] + Math.sqrt(Math.max(0, e.v[1] ** 2 + 2 * g * (e.p[1] - high)))) / g;
    S.move(e, { f: gap < 0.3 ? 0 : !e.ground && Math.hypot(e.v[0], e.v[2]) * left > gap ? -1 : 1, s: 0, jump, yaw }, 1 / 125); if (up && e.ground) break;
  }
  return e.p[1];
};
{
  const [n, s] = nests, lands = (what, want, ...way) => { const y = leap(...way, want); assert(Math.abs(y - want) < 0.1, `${what}: ends at ${y}`); };
  lands('big bridge to north nest', 2, [24, 4, 0], n.p, -6, 1); lands('north nest back to big bridge', 0, [24, -21.5, 2], [24, 0], -17.9, 1); lands('north nest down to lower bridge', -10, [25, -20.4, 2], [6, -20.4], 21.4, 0);
  lands('big bridge to south nest', -4, [-12, -4, 0], s.p, 6, 1); lands('south nest down to lower bridge', -10, [-13, 20.4, -4], [6, 20.4], -9.4, 0); lands('big bridge, a jump off, to lower bridge', -10, [6, 0, 0], [6, 9], 6, 1);
  console.log('both crow\'s nest ledges can be reached by a leap, and left again');
}
{ // for bots: a way over both bridges, and down to the lower one by the stair
  const g = graph(l), to = route(g, [0, 0.02, -41], [6, -9.98, 0]); assert(to, 'no way to the lower bridge'); assert(to.every((p) => p[1] > LOST), 'the way leads over the pit\'s floor');
  const walk = (pts) => { const e = { p: [...pts[0]], v: [0, 0, 0], ground: true }; let t = 0; const most = pts.slice(1).reduce((d, p, i) => d + Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2]), 0) / S.SPEED * 1.5 + 2; for (const [x, , z] of pts.slice(1)) while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); assert((t += 1 / 125) < most, `stuck at ${e.p}`); } return e.p[1]; };
  for (const way of l.ways.filter((w) => w.some((p) => off(DOME.pts, p[0], p[2]) < 27))) { walk(way.map(([x, y, z]) => [x, y, z])); walk([...way].reverse()); }
}
{ // a fall is the end, for a person and for a bot; and eight minutes of bots, who are to stay on the bridges
  let falls = 0, kills = 0, on = 0, below = 0, longest = 0, where = null; const since = {}; const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast(m) { if (m.t === 'kill') { kills++; if (m.by === m.id || m.weapon === 'VOID' || m.w === 'VOID') falls++; } }, send() {} });
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 6) continue; for (const p of Object.values(st.players)) { if (p.dead) { delete since[p.id]; continue; } assert(p.p[1] > LOST - 3, `${p.p} lies at the bottom`); if (off(DOME.pts, p.p[0], p.p[2]) < 27) { if (p.p[1] > -2) on += 0.1; else below += 0.1; const q = since[p.id]; if (!q || st.overUntil || Math.hypot(q.p[0] - p.p[0], q.p[2] - p.p[2]) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } } else delete since[p.id]; } }
  console.log(`eight minutes of 8 bots: ${kills} kills, ${falls} of them falls or their own doing, ${Math.round(on)} s on the big bridge, ${Math.round(below)} s below`);
  for (let i = 0; i < 1200 && st.overUntil; i++) { now += 1000 / 60; sim.tick(1 / 60, now); }
  const p = Object.values(st.players)[0]; p.dead = false; p.p = [20, -5, 15]; p.v = [0, 0, 0]; p.hp = 100; for (let i = 0; i < 240 && !p.dead; i++) { now += 1000 / 60; sim.tick(1 / 60, now); } assert(p.dead, `a bot that fell is alive at ${p.p}`);
  assert(longest < 9000, `a bot stood at ${where} for ${longest / 1000} s`); assert(on > 60 && below > 10 && falls < kills * 0.15);
}
