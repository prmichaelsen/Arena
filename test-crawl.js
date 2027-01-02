// @scry.entry
// id: code.arena-bots-crawl-test~f71708d5
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:bots", "bots", "crouch", "crouch-tunnel", "topic:testing", "testing"]
// summary: >
//   Checks the Sandbox's crouch tunnel: nobody gets in standing, and bots crouch through it from either end, wherever they begin in front of
//   it, also from the middle and with somebody to fight. Also: test-crawl.js, crawls, bots crouch, tunnel mouth, stuck beside a mouth.
// rationale: >
//   Bots had leaned on the wall beside a mouth for 9 s in a trial, because their way began inside the tunnel.
// applies: >
//   changing how bots crouch or find their way (crawl.js, paths.js, sim.js), moving the Sandbox's tunnel
// seeded_questions:
//   - "How is it tested that bots go through a crouch tunnel?"
//   - "test-crawl.js"
// @scry.entry.end
// `node test-crawl.js`, a few seconds. The ice level's own tunnel is in test-ice-tunnel.js.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { graph, route } from './paths.js';
import { at, inCrawl, on } from './crawl.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'sandbox'), st = { level: 'sandbox', botsHere: 1 }, sim = create(st, level, { cast() {}, send() {} });
const tick = () => { now += 1000 / 60; sim.tick(1 / 60, now); };
const [line] = l.crawls, [A, B] = [line[0], line.at(-1)], beyond = (end, far) => { const o = end === A ? B : A, d = Math.hypot(end[0] - o[0], end[2] - o[2]); return end.map((v, k) => v + (v - o[k]) / d * far); };

for (const p of [A, B]) assert(!S.blocked([p[0], p[1] + 0.05, p[2]]), 'there is room to stand in front of each mouth');
for (const p of line.slice(1, -1)) assert(S.blocked([p[0], p[1] + 0.05, p[2]]) && !S.blocked([p[0], p[1] + 0.05, p[2]], S.LOW), 'and to crouch, not to stand, inside');
assert.equal(inCrawl(l.crawls, at(line, 6)), line); assert.equal(inCrawl(l.crawls, A), undefined); assert(Math.abs(on(line, at(line, 6)).along - 6) < 1e-9);
for (const crouch of [false, true]) { const e = { p: [...A], v: [0, 0, 0], ground: true }; for (let i = 0; i < 250; i++) S.move(e, { f: 1, s: 0, jump: false, crouch, yaw: 0 }, 1 / 125); assert.equal(e.p[2] < B[2], crouch, `${crouch ? 'crouched' : 'standing'}: ${e.p}`); }

const g = graph({ ...l, ways: [], free: true });
const fighter = (p) => p.bot && !p.dummy && !p.flyer && !p.wander && !p.board; while (!Object.values(st.players).some(fighter)) tick();
const bot = Object.values(st.players).find(fighter), dummy = Object.values(st.players).find((p) => p.dummy); let worst = 0, n = 0;
for (const [from, to] of [[A, B], [B, A]]) for (const far of [0.3, 2, 6]) for (const side of [-3.5, -1.8, -0.5, 0, 0.5, 1.8, 2.4]) for (const foe of [false, true]) {
  const p = beyond(from, far), goal = beyond(to, 1.5); p[0] += side; if (S.blocked([p[0], 0.05, p[2]])) continue;
  Object.assign(bot, { p: [p[0], 0.05, p[2]], v: [0, 0, 0], ground: true, low: false, yaw: Math.random() * 6, dead: false, hp: 100 });
  bot.ai = { path: route(g, bot.p, goal), goal, goalEnd: now + 1e5, next: now + 1e5, foe: 0 }; if (!bot.ai.path.some((q) => inCrawl(l.crawls, q))) { assert(far > 2, `from ${p} it goes round the tunnel`); continue; } // from further off the way round may be as quick
  if (foe) bot.ai.shoot = now + 1e5;
  let t = 0, low = 0; while (Math.hypot(bot.p[0] - goal[0], bot.p[2] - goal[2]) > 1.4) { tick(); t += 1 / 60; if (bot.low) low += 1 / 60; if (foe && bot.ai.crawl) bot.ai.foe = dummy.id; assert(t < 6, `it set out from ${p} and is stuck at ${bot.p}`); }
  assert(low > 1.2, // 14 m at 9 m/s
     `it was crouched for ${low} s`); worst = Math.max(worst, t); n++;
}
assert(n >= 56, `${n} went through`);
// put down in the middle with nowhere to go, it crawls out by itself
Object.assign(bot, { p: at(line, 5), v: [0, 0, 0], ground: true, low: true }); bot.ai = { path: null, goal: [0, 0, 56], goalEnd: now + 1e5, next: 0 };
let t = 0; while (inCrawl(l.crawls, bot.p)) { tick(); assert((t += 1 / 60) < 3, `it stays in there at ${bot.p}`); }
for (let i = 0; i < 30; i++) tick(); assert(!bot.low, 'and stands up outside');
console.log(`crouch tunnel ok: a bot went through ${n} times from either side, in ${worst.toFixed(1)} s at most, and nobody gets in standing`);
