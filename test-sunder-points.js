// @scry.entry
// id: code.arena-sunder-points-test~d1bf538c
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:sunder", "sunder", "topic:match-modes", "match-modes"]
// summary: >
//   Checks that Sunder's lettered points are its landmarks in every mode with letters: A at the foot of the crane, B on the floating platform under its beam, C on top of the stump, the pink tower. Also: capture points, Territories zones, Bomb sites, Advance line, Raft, grav lift lands on C, bots take all three.
// applies: >
//   moving a capture point on Sunder, moving Sunder's crane, Raft or pink tower
// seeded_questions:
//   - "Where are points A, B and C on Sunder?"
//   - "sunder capture points crane raft stump test"
// @scry.entry.end
// `node test-sunder-points.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { outline } from './public/objective.js';
import { graph, route } from './paths.js';
import { places } from './mode-places.js';
import { inside } from './mode-hill.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const l = S.allLevels(level).find((x) => x.id === 'sunder'); S.setLevel(l);
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), all = places('sunder', 'zones'), [A, B, C] = all;

assert.equal(all.length, 3); assert.deepEqual(places('sunder', 'line'), all, 'Advance has the same A, B and C'); assert.deepEqual(places('sunder', 'sites'), [A, B], 'and Bomb the same A and B');
{ // each on its landmark
  const [mast] = l.cranes; assert.equal(A.p[1], 0); assert(flat(A.p, mast) < 4 && inside({ p: mast }, A), 'the crane stands in A');
  const beam = l.scenery.filter((f) => f.kind === 'beacon' && f.pts.some((q) => q[1] > 130) && f.pts.some((q) => q[1] < 30)).flatMap((f) => f.pts), mid = [0, 1, 2].map((i) => beam.reduce((n, q) => n + q[i], 0) / beam.length);
  assert(beam.length && flat(B.p, mid) < 0.5, 'B is right under the beam'); assert.equal(B.p[1], 12);
  assert.equal(C.p[1], 26); assert.equal(l.areas.filter((a) => a.name === 'Pink tower').length, 1); assert(flat(C.p, l.areas.find((a) => a.name === 'Pink tower').p) < 8, 'C is on the pink tower');
  assert(l.pads.some((p) => p.to && inside({ p: p.to }, C)), 'the grav lift lands in it');
  for (const high of [B, C]) assert(!inside({ p: [high.p[0], 0, high.p[2]] }, high), 'nobody on the ground below is in it');
}
const g = graph(l);
for (const [i, { p, r }] of all.entries()) { // the whole circle is on the landmark, clear but for the crane's mast, and people can get there from every start
  let n = 0, room = 0; for (let x = -r; x <= r; x += 0.5) for (let z = -r; z <= r; z += 0.5) { if (Math.hypot(x, z) > r) continue; n++; const q = [p[0] + x, p[1], p[2] + z]; if (!S.blocked([q[0], q[1] + 0.05, q[2]]) && !S.beltAt(q) && S.rayWorld([q[0], q[1] + 1.5, q[2]], [0, -1, 0]) < 1.6) room++; }
  assert(room / n > (i ? 0.99 : 0.8), `${'ABC'[i]}: room in ${Math.round(room / n * 100)}% of it`);
  for (const s of l.spawns) assert(route(g, [s[0], s[1] + 0.05, s[2]], p), `${'ABC'[i]}: no way there from ${s}`);
  for (const q of outline(p, r)) assert(Math.abs(q[1] - p[1]) < 0.3, `${'ABC'[i]}: its ring is at ${q[1]}`);
}
{ // bots of both teams go to all three, and take them
  const st = { level: 'sunder', mode: 'territories', botsHere: 6 }, game = create(st, level, { send() {}, cast() {} }), held = [new Set(), new Set(), new Set()];
  for (let i = 0; i < 150 * 60; i++) { now += 1000 / 60; game.tick(1 / 60, now); if (!st.overUntil) st.m.own.forEach((o, k) => { if (o.team >= 0) held[k].add(o.team); }); }
  assert(held.every((s) => s.size === 2), `taken by: ${held.map((s) => [...s])}`);
}
console.log('Sunder: A is the crane, B the floating platform, C the top of the stump, in every mode with letters, and bots take all three');
