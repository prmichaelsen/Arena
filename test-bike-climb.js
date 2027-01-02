// @scry.entry
// id: code.arena-bike-climb-test~8d937557
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "hover-bike", "gulch", "topic:testing", "testing"]
// summary: >
//   Drives a boosting hover bike at the places on ArenaCraft's Gulch where it used to stop dead (the sides of the mesas, a rim met from the air, the ruin's steps, a low boulder) and checks that it
//   gets over, with Vehicle Assist off and on; that it does not without boost, nor does the buggy; that it is not thrown into the sky; and that the canyon's outer walls still stop it. Also: test-bike-climb.js, public/bike-climb.js.
// applies: >
//   changing bike-climb.js, drive() in vehicles.js or the ground of Gulch, a test says a hover bike stopped
// seeded_questions:
//   - "Which places on Gulch must a boosted hover bike get over?"
//   - "test hover bike ramps up mesa"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import { drive as helped } from './public/vehicle-assist.js';
import { bank, BANK, HOP } from './public/bike-climb.js';
import level from './level.js';

const gulch = S.allLevels(level).find((l) => l.id === 'gulch'); S.setLevel(gulch);
// From p, `up` metres above the ground, at v m/s along [dx, dz], for `sec` seconds: how far it gets that way, how high, and its speed at the end.
function ride(p, [dx, dz], v, { sec = 1, jump = true, kind = 'bike', up = 0.02, assist = 0 } = {}) {
  const l = Math.hypot(dx, dz), d = [dx / l, dz / l], yaw = Math.atan2(-d[0], -d[1]), c = { kind, p: [p[0], S.ground.height(...p) + up, p[1]], v: [d[0] * v, 0, d[1] * v], yaw, fuel: 1 }; let top = -99, stood = -99, hard = 0;
  for (let i = 0; i < sec * 125; i++) { hard = Math.max(hard, helped(c, { f: 1, s: 0, jump, yaw }, 1 / 125, [], assist)); top = Math.max(top, c.p[1]); if (c.p[1] - S.ground.height(c.p[0], c.p[2]) < 0.5) stood = Math.max(stood, c.p[1]); assert(c.p[1] > S.ground.height(c.p[0], c.p[2]) - 0.05, `under the ground at ${c.p}`); }
  return { far: (c.p[0] - p[0]) * d[0] + (c.p[2] - p[1]) * d[1], top, stood, hard, speed: Math.hypot(c.v[0], c.v[2]) };
}
// where the originator was stopped on 2027-01-02, and others like them: [what, from, way, speed, options]
const SPOTS = [
  ['the south side of the east mesa', [25.3, 46.1], [-0.32, -0.95], 32],
  ['the north side of the east mesa', [60.7, -58], [0.15, 0.99], 19],
  ['the rim of the east mesa, met 1.6 m too low from the air', [6.1, 24.1], [0.94, 0.35], 47, { up: 6.9 }],
  ["the ruin's steps", [28, 10], [0, -1], 40],
  ['a low boulder on a mesa', [-46, -14], [0, -1], 45],
  ['a low boulder with a dip beside it', [28, 50], [1, 0], 45],
];
for (const [what, p, way, v, more] of SPOTS) for (const assist of [0, 2]) {
  const r = ride(p, way, v, { ...more, assist }); assert(r.far > 22 && r.speed > 30, `${what}, Vehicle Assist ${assist}: it gets ${r.far.toFixed(1)} m and has ${r.speed.toFixed(0)} m/s`);
  assert(r.hard < 8, `${what}: a bump of ${r.hard}`); assert(r.top < 13.5, `${what}: thrown up to ${r.top.toFixed(1)} m`); // the mesas are 10 to 11 m high
}
for (const [what, p, way, v] of SPOTS.slice(0, 2)) for (const more of [{ jump: false }, { kind: 'buggy' }]) { const r = ride(p, way, Math.min(v, 27), more); assert(r.top < 9, `${what}: up it with ${JSON.stringify(more)}`); }
{ // the boost let go half way up: it slides back, and is not shot on upwards
  const c = { kind: 'bike', p: [25.3, S.ground.height(25.3, 46.1) + 0.02, 46.1], v: [-10, 0, -30], yaw: 0.32, fuel: 1 }; let i = 0, top = 0; while (c.p[1] < 5 && i++ < 200) V.drive(c, { f: 1, s: 0, jump: true, yaw: 0.32 }, 1 / 125); assert(c.up && c.p[1] >= 5, 'not on its way up');
  for (i = 0; i < 125; i++) { V.drive(c, { f: 1, s: 0, jump: false, yaw: 0.32 }, 1 / 125); top = Math.max(top, c.p[1]); } assert(top < 8, `goes on to ${top} m without boost`);
}
{ // the outer walls stop it, however it comes: from the shelves at full speed, all round the map
  let runs = 0; const G = S.ground;
  for (let x = G.min[0] + 3; x < G.max[0] - 3; x += 6) for (let z = G.min[2] + 3; z < G.max[2] - 3; z += 6) {
    const y = G.height(x, z); if (G.steep(x, z) || y < 7 || y > 13 || S.blocked([x, y + 0.02, z], 1.4, 0.8)) continue;
    for (let a = 0; a < 8; a++) { const way = [Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4)], r = ride([x, z], way, 48); runs++; assert(r.stood < 18, `up the outer wall from ${x}, ${z} along ${way}: ${r.stood.toFixed(1)} m`); } // the crag in the west is the highest place, 17 m
  }
  assert(runs > 2000, `only ${runs} runs`);
}
{ // the railings of the bridges hold it, also when it is a little in the air: until 2027-01-02T16:20Z that let it over, and between the posts at Sirocco's trenches (test-sirocco-bunker.js)
  const deck = gulch.boxes.find((b) => b.min[0] === 15 && b.max[0] === 21 && b.max[2] - b.min[2] > 30); assert(deck, 'where is the north bridge?'); const top = deck.max[1]; let held = 0;
  for (const up of [0.02, 0.1, 0.2, 0.3]) for (const side of [-1, 1]) for (const slant of [0.3, 1, 3]) {
    const yaw = Math.atan2(-side, slant), c = { kind: 'bike', p: [18 - side * 1.5, top + up, -58.7], v: [side * 20, 0, -slant * 12], yaw, fuel: 1 }; c.v = c.v.map((v) => v * 0.9);
    for (let i = 0; i < 30; i++) V.drive(c, { f: 1, s: 0, jump: true, yaw }, 1 / 125); if (Math.abs(c.p[0] - 18) < 2.5) held++; else assert(c.p[2] < -63, `over the railing at ${c.p}, from ${up} m up`);
  }
  assert(held > 12, `held only ${held} times`);
}
{ // a tall boulder, a railing and a wall of the station are still in the way
  const r = ride([-54, 32], [0, -1], 48, { sec: 0.6 }); assert(r.hard > 10, 'through a 2.6 m boulder'); assert(HOP.edge < 1.1, 'over the railings of the bridges'); assert(ride([-36, 8], [0, -1], 46, { sec: 0.6 }).hard > 10, 'over a 2.7 m wall');
  const b = bank(23.4, 40.5); assert(b.rise > 6 && b.rise < BANK.rise && b.sheer < BANK.sheer, `the mesa's side: ${JSON.stringify(b)}`);
}
console.log('bike climb ok: it rides up the mesas while it boosts, and not up the outer walls');
