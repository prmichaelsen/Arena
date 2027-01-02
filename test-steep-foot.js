// @scry.entry
// id: code.arena-test-steep-foot~73693e46
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:bots", "bots", "topic:testing", "testing", "ice-level", "pathfinding", "edges"]
// summary: >
//   Two checks of how ArenaCraft's bots move, both on Ice Caverns: a bot that stands on the steep foot of a wall is 3 m away within 5 s, and a bot runs onto a
//   gun that lies beside a deep drop instead of stopping short of it. Both held bots up for 10 to 126 s in matches until 2027-01-02. Also: test-steep-foot.js,
//   offSteep, detour.js, a.to, mindTheGap, gravity gun, stuck bots, wedged, big bridge.
// rationale: A match shows such places once in an hour of play, which no other test waits for.
// applies: changing detour.js or bot-edges.js, bots that stand still at a wall or beside a gun, a failure of test-steep-foot.js
// seeded_questions:
//   - "What checks that bots get off the steep foot of a wall?"
//   - "test-steep-foot"
// @scry.entry.end
// `node test-steep-foot.js`, ten seconds. SEED=<n> gives other luck.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level);
const st = { level: 'ice', mode: 'flag', skill: 'normal', bots: 2, botsHere: 2 }, sim = create(st, level, { send() {}, cast() {} }), tick = (n = 1) => { while (n--) { now += 1000 / 60; sim.tick(1 / 60, now); } };
tick(60);
const both = () => { for (let i = 0; i < 1200 && (st.overUntil || Object.values(st.players).some((p) => p.dead)); i++) tick(); return Object.values(st.players); };
const put = (b, p) => { b.p = [...p]; b.v = [0, 0, 0]; b.hp = 100; b.ground = true; Object.assign(b.ai, { path: null, goal: null, next: 0, last: null, held: null, duty: null, foe: 0 }); };

{ // the foot of a wall: by the east base, and at both ends of the big bridge. The other bot is kept out of sight, or they would fight there
  for (const p of [[113.98, 2.6, -5.08], [113.98, 3.19, -4.89], [114.39, 2.97, -6.84], [111.75, 2.36, -1.38], [111.88, 2.36, -1.54], [-41.73, 2.96, 8.38], [-41.2, 2.3, 8.1], [60.3, 3.2, -6.1], [-12.4, -0.04, -66.12]]) {
    const [b, other] = both(); put(b, p); let t = 0;
    for (; t < 5 && Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) < 3; t += 1 / 60) { other.p = [-106, 8.05, -14]; tick(); b.hp = 100; assert(!b.dead, `died at ${p}`); }
    assert(t < 5, `a bot at the steep foot ${p} is still there after 5 s, at ${b.p}`);
  }
  // beside the foot of the east base's ramp they hop a centimetre for ever, on ways up that ramp
  const ramp = [105.4, 2.66, 3.2], map = graph(S.allLevels(level).find((l) => l.id === 'ice'));
  for (let n = 0; n < 24; n++) {
    const [b, other] = both(), p = [102.487 + Math.random() * 0.033, 0.52, 4.98 + Math.random() * 0.05], goal = [[4, 12.1, 85], [-18, 12, 82], [37.5, 12.1, 85]][n % 3]; tick(n % 15); put(b, p);
    Object.assign(b.ai, { goal, path: [ramp, ...route(map, ramp, goal)], goalEnd: now + 30000 }); let t = 0;
    for (; t < 3 && Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) < 3; t += 1 / 60) { other.p = [-106, 8.05, -14]; tick(); b.hp = 100; }
    assert(t < 3, `a bot beside the ramp, at ${p}, is still there after 3 s, at ${b.p}`);
  }
  console.log('bots get away from the steep foot of a wall');
}
{ // the gravity gun lies 1 m from the drop: 60 bots at rest near it, with an enemy in sight
  const k = S.items.findIndex((i) => i.gun === 'gravity'), it = S.items[k].p; let longest = 0, fell = 0;
  for (let n = 0; n < 60; n++) {
    const [b, foe] = both(), a = Math.random() * 2 * Math.PI, r = 1.8 + Math.random(), at = [it[0] + (n % 2 ? 14 : -14), 0.05, 0]; put(b, [it[0] + Math.sin(a) * r, 0.05, Math.min(4.4, it[2] + Math.cos(a) * r)]); b.ammo = {}; st.itemAt[k] = 0;
    let t = 0; for (; t < 6 && !(b.ammo.gravity > 0) && !b.dead; t += 1 / 60) { foe.p = [...at]; foe.v = [0, 0, 0]; foe.hp = b.hp = 100; tick(); }
    if (b.dead) fell++; else longest = Math.max(longest, t);
  }
  assert(longest < 3, `a bot was beside the gun for ${longest.toFixed(1)} s without taking it`); assert(fell <= 3, `${fell} of 60 fell`);
  console.log(`bots take a gun beside a drop, after ${longest.toFixed(1)} s at most; ${fell} of 60 died on the way`);
}
