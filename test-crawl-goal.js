// @scry.entry
// id: code.arena-crawl-goal-test~0bbecd5c
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:bots", "bots", "crouch", "crouch-tunnel", "topic:testing", "testing", "ice-level"]
// summary: >
//   Checks that a bot whose goal and path are taken away in a crouch tunnel of the ice level picks another goal and comes out: a Newbie, and an
//   infected bot in Outbreak, in all four tunnels, all along them. Also: test-crawl-goal.js, a.goal null, think() throws, Cannot read properties of
//   null (reading '0'), newbie forgets, infected dash, server step breaks off.
// rationale: >
//   Without a goal think() threw at every step, so nobody after that bot moved and no rocket flew until somebody killed it.
// applies: >
//   changing how a bot picks or loses its goal (sim.js, newbie.js, bot-kit.js), changing how bots crouch through tunnels (crawl.js)
// seeded_questions:
//   - "What happens when a bot loses its goal in a crouch tunnel?"
//   - "test-crawl-goal.js"
// @scry.entry.end
// `node test-crawl-goal.js`, some seconds. Going through the tunnels is in test-crawl.js and test-ice-tunnel.js.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { at, inCrawl } from './crawl.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const { crawls } = S.allLevels(level).find((x) => x.id === 'ice'); assert.equal(crawls.length, 4);

for (const [name, sick, set] of [['a Newbie', false, { skill: 'newbie' }], ['an infected bot', true, { skill: 'normal', mode: 'outbreak' }]]) {
  const st = { level: 'ice', bots: 4, ...set }, sim = create(st, level, { cast() {}, send() {} }), tick = () => { now += 1000 / 60; sim.tick(1 / 60, now); };
  const find = () => Object.values(st.players).find((p) => p.bot && !p.dead && !p.dash && !!p.sick === sick && p.ai);
  let n = 0, worst = 0;
  for (const line of crawls) for (let part = 0.15; part < 0.9; part += 0.1) for (const way of [1, -1]) {
    const long = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[2] - line[i][2]), 0), p = at(line, long * part); p[1] += 0.05;
    let b, wait = 0; while (st.overUntil || !(b = find())) { tick(); assert(wait++ < 60 * 60, `${name} is nowhere to be found`); }
    // it has come in and is on its way, and then something takes its goal: a newbie forgets it, an infected bot loses it as it dashes
    Object.assign(b, { p, v: [0, 0, 0], ground: true, low: true, hp: 100 }); b.ai = { crawl: { line, way }, goal: null, path: null, next: 0 };
    assert.equal(inCrawl(crawls, b.p), line);
    let t = 0, lost = 0; while (inCrawl(crawls, b.p)) { b.hp = 100; tick(); t += 1 / 60; if (b.ai.goal || b.dash) lost = 0; else lost += 1 / 60; assert(lost < 0.5, /* it comes down from a dash first */ `${name} has nowhere to go at ${b.p}`); assert(t < 6, `${name} is still in there at ${b.p}`); }
    worst = Math.max(worst, t); n++;
  }
  console.log(`${name}: lost its goal ${n} times in the four tunnels, and was out within ${worst.toFixed(1)} s`);
}
