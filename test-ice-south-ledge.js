// @scry.entry
// id: code.arena-ice-south-ledge-test~4a59050c
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "bridge", "ledge", "topic:testing", "testing"]
// summary: >
//   Checks the southern ledge, bridge 4 and the east crust of ArenaCraft's ice level: that they are where the plan has them and as wide, that bridge 4's boxes lie where
//   its picture is, that all of it can be walked both ways and the canyon run through below, that nobody gets up on the ridges, and eight minutes of bots there.
//   Also: test-ice-south-ledge.js, arch, hop down, stuck bots, SEED.
// applies: >
//   changing bridge 4, the southern ledge or the east crust, a red ice south ledge test
// seeded_questions:
//   - "What checks bridge 4 of the ice level?"
//   - "test-ice-south-ledge.js"
// @scry.entry.end
// The southern ledge, bridge 4 and the east crust. `node test-ice-south-ledge.js`, about half a minute. SEED=2 plays another match.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as plan from './agent/design/ice-level/plan.mjs';
import { BRIDGE4, EAST, LEDGE, southLedge } from './ice-south-ledge.js';
import { archBoxes, under } from './public/ice-arch.js';
import { off } from './public/ice-roof.js';
import { graph, route } from './paths.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const ground = (x, z) => S.ground.height(x, z), stand = (x, z, from) => from - S.rayWorld([x, from, z], [0, -1, 0]), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const way = (name) => plan.ways.find((w) => w[0] === name), CANYON = way('south canyon')[2].map((p) => p.slice(0, 2)), CLEFT = way('east cleft')[2].map((p) => p.slice(0, 2)), UP = 12;
function* along(pts, step = 1) { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz); for (let s = 0; s < n; s += step) yield { x: a[0] + dx * s / n, z: a[1] + dz * s / n, side: [-dz / n, dx / n] }; } }

{ // where things are in the plan, and how wide
  assert.deepEqual(LEDGE, way('south shelf')[2].slice(0, 4)); assert.deepEqual(EAST, way('east crust')[2]); const b = way('bridge 4, open');
  assert.equal(BRIDGE4.x[1] - BRIDGE4.x[0], b[1]); assert.equal((BRIDGE4.x[0] + BRIDGE4.x[1]) / 2, b[2][0][0]); assert.equal(BRIDGE4.top, UP); assert(BRIDGE4.z[0] < b[2][0][1] && BRIDGE4.z[1] > b[2][1][1] - 7);
  for (const [name, pts] of [['ledge', [[-22, 85], ...LEDGE]], ['crust', [[49, -22], ...EAST.slice(1)]]]) for (const { x, z, side } of along(pts)) for (let k = -3.2; k <= 3.2; k += 0.4) { const u = x + side[0] * k, v = z + side[1] * k, y = stand(u, v, 14); assert(Math.abs(y - UP) < (Math.hypot(u - 106, v - 48) < 5 ? 0.6 : 0.3), /* the ramp's last metres are beside its bend */ `the ${name} is at ${y} at ${u}, ${v}`); }
  for (let z = 30; z < 48; z += 1) for (const k of [-3, 0, 3]) { const x = 109 - 3 * (z - 14) / 34; if (k && z < 34) continue; assert(Math.abs(ground(x + k, z) - (6 + 6 * (z - 14) / 34)) < 0.4, `the ramp is at ${ground(x + k, z)} at ${x + k}, ${z}`); }
  console.log('its lines are the plan\'s, the ledge and the crust are 7 m wide and 12 m up');
}
{ // the arch: its boxes are its picture, nothing hangs in the opening, and no wall sticks out in front of its feet
  let n = 0, wrong = 0; const a = BRIDGE4, own = archBoxes(a, 0), hit = (x, y, z) => own.some((b) => x >= b.min[0] && x <= b.max[0] && y >= b.min[1] && y <= b.max[1] && z >= b.min[2] && z <= b.max[2]);
  for (let x = a.x[0] + 0.1; x < a.x[1]; x += 0.45) for (let z = a.z[0] + 0.1; z < a.z[1]; z += 0.45) for (let y = 0.3; y < 12; y += 0.4) {
    const k = Math.min(...[[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].map(([i, j]) => under(a, Math.max(a.x[0], Math.min(a.x[1], x)), z + i) + j)), g = Math.max(...[0.9, -0.9].map((i) => under(a, x, Math.max(a.z[0], Math.min(a.z[1], z + i)))));
    n++; if (y > g + 0.9 && !hit(x, y, z)) wrong++; if (y < k - 0.9 && hit(x, y, z)) wrong++; }
  assert.equal(wrong, 0, `${wrong} of ${n} places`);
  const mid = (x) => 40 + 29 * (x - 30) / 27; for (const [i, x] of a.x.entries()) { assert(Math.abs(a.mid[i] - mid(x)) < 1e-9); for (const s of [-1, 1]) assert(off(CANYON, x, mid(x) + s * a.half) > 10, 'a foot stands in the canyon'); assert(Math.abs(a.mid[i] - a.half - a.z[0]) > 4 && a.z[1] - a.mid[i] - a.half > 4, 'a foot is thin'); }
  for (let z = 31; z < 81; z += 0.5) for (const x of [40.5, 44, 47.5]) assert(Math.abs(stand(x, z, 14) - UP) < 0.1, `the bridge is at ${stand(x, z, 14)} at ${x}, ${z}`);
  assert(stand(39.4, 51, 14) < 1 && stand(48.6, 59, 14) < 1, 'it is wider than 8 m'); const high = under(a, 44, mid(44)); assert(high > 10.8 && Math.abs(0.2 + S.rayWorld([44, 0.2, mid(44)], [0, 1, 0]) - high) < 0.05);
  for (let x = a.x[0] + 0.7; x < a.x[1] - 0.7; x += 0.3) for (const s of [-1, 1]) for (let k = 0; k < a.half - 0.2; k += 0.2) { const z = mid(x) + s * k; assert(ground(x, z) < 0.6, `the wall sticks out in front of the arch's foot at ${x}, ${z}: ${ground(x, z)}`); }
  console.log(`the arch is 8 m wide, open for ${high.toFixed(1)} m in its middle, and its ${own.length} boxes lie where it is drawn`);
}
{ // on foot, with the game's own movement
  const walk = (pts, y = stand(...pts[0], 14) + 0.05) => { const e = { p: [pts[0][0], y, pts[0][1]], v: [0, 0, 0], ground: true }; for (const [x, z] of pts.slice(1)) { let t = 0; while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); if ((t += 1 / 125) > 9) return null; } } return e.p; };
  const ledge = [[107.5, 30], [105.5, 48], [72, 84.5], [13, 85], [-18, 85]], up = walk([[101.5, -6], [102.9, -4.4], [109, 14], ...ledge], 0.05); assert(up && Math.abs(up[1] - UP) < 0.2, `from the east base to the end of the ledge: ${up}`);
  const down = walk([...ledge].reverse().concat([[109, 14], [102.9, -4.4], [101.5, -6]])); assert(down && down[1] < 0.3, `and back: ${down}`);
  const over = [[20, 85], [44, 84], [44, 34], [50, 14], [50, -12], [49, -23], [48, -34], [48, -38.5], [48, -60]]; for (const w of [over, [...over].reverse()]) { const p = walk(w); assert(p && Math.abs(p[1] - UP) < 0.3, `over bridge 4 and along the crust to bridge 3: ${p}`); }
  for (const dx of [-3.2, 3.2]) for (const w of [[80, 31], [31, 80]]) { const p = walk(w.map((z) => [44 + dx, z])); assert(p && p[1] > 11.5, `along the bridge's edge: ${p}`); }
  for (const k of [-7, 0, 7]) { const w = [[34, 46], [53, 66.4]].map(([x, z]) => [x + 0.73 * k, z - 0.68 * k]); for (const q of [w, [...w].reverse()]) { const p = walk(q, 0.05); assert(p && p[1] < 1, `under the bridge: ${p}`); } }
  for (const [from, to] of southLedge({ on: (x, z) => [x, 0, z] }).hops) { const p = walk([[from[0], from[2]], [to[0], to[2]]]); assert(p, `off the edge at ${from}`); }
  // nobody gets up on the ice beside the ledges, at a run and jumping all the time, where they could look across the whole level: one jump reaches 15.1 m, a second one from there would do it
  let tried = 0; const got = []; for (const pts of [[[-16, 85], ...LEDGE.slice(1)], [[49, -22], ...EAST.slice(1)]]) for (const { x, z } of along(pts)) for (let k = 0; k < 24; k++) {
    const yaw = k * Math.PI / 12, e = { p: [x, UP + 0.05, z], v: [0, 0, 0], ground: true }; tried++;
    for (let i = 0; i < 300; i++) { if (e.ground && e.p[1] > 14.3) { got.push(e.p.map((v) => +v.toFixed(1)).join()); break; } S.move(e, { f: 1, s: 0, jump: true, yaw }, 1 / 125); }
  }
  assert(got.length < 3, `${got.length} of ${tried} times someone gets up a ridge: ${got.slice(0, 9).join('  ')}`);
  // and not on the roofs over the approach, by a leap over the cleft
  for (let z = -6; z < 12; z += 1) for (let a = -0.6; a < 0.61; a += 0.15) { const e = { p: [48, UP + 0.05, z], v: [0, 0, 0], ground: true }; for (let i = 0; i < 4 * 125; i++) { S.move(e, { f: 1, s: 0, jump: e.p[0] > 53, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }, 1 / 125); assert(!(e.ground && e.p[0] > 66 && e.p[1] > 11), `someone is on the roof at ${e.p}`); } }
  console.log(`people walk from the east base to bridge 2's end, over bridge 4 and to bridge 3, and under it; ${got.length} of ${tried} tries to get up on a ridge worked`);
}
{ // bots
  const g = graph(l), mine = southLedge({ on: (x, z, up = 0.02) => [x, ground(x, z) + up, z] }), places = [...mine.spawns, ...mine.items.map((i) => i.p), [95, 0.2, -6], [48, UP + 0.02, -60], [-2, 0.02, 69], [-18, UP + 0.02, 85]]; for (const a of places) for (const b of places) assert(route(g, a, b), `no way from ${a} to ${b}`);
  let kills = 0, stuck = 0, longest = 0, where = null; const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast(m) { if (m.t === 'kill') kills++; }, send() {} }), since = {}, been = { ledge: 0, bridge: 0, crust: 0, under: 0 };
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 6) continue;
    for (const p of Object.values(st.players)) { const [x, y, z] = p.p, on = y > 8, part = on && off(LEDGE, x, z) < 5 ? 'ledge' : on && Math.abs(x - 44) < 4.6 && z > 34 && z < 82 ? 'bridge' : on && off(EAST, x, z) < 5 && z > -23 ? 'crust' : y < 3 && y > -1 && Math.abs(x - 44) < 8 && off(CANYON, x, z) < 11 ? 'under' : null;
      if (p.dead || !part) { delete since[p.id]; continue; } been[part] += 0.1;
      const q = since[p.id]; if (!q || st.overUntil || p.ai.perch || flat(q.p, p.p) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } if (q && now - q.t > 8000 && !q.told) { q.told = true; stuck++; } } }
  console.log(`eight minutes of bots: ${kills} kills on the level, at most ${(longest / 1000).toFixed(1)} s within 3 m (at ${where?.map((v) => v.toFixed(1))}), seconds in each part: ${Object.entries(been).map(([k, s]) => `${k} ${Math.round(s)}`).join(', ')}`);
  assert.equal(stuck, 0, `${stuck} times a bot stood within 3 m for 8 s, the longest ${longest / 1000} s at ${where}`); for (const [k, s] of Object.entries(been)) assert(s > 10, `bots were on the ${k} for ${s} s`);
}
