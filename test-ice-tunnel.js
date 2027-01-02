// @scry.entry
// id: code.arena-ice-tunnel-test~8d8e7d83
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "ice-level", "crouch-tunnel", "topic:testing", "testing", "bots"]
// summary: >
//   Checks both crouch tunnels of ArenaCraft's ice level: their lines and sizes, no gap beside or over them, that people get through them crouched at full crouching
//   pace both ways, also leaning on a wall, and not standing, and that bots alone use both in eight minutes and none gets stuck in one or at a mouth.
//   Also: test-ice-tunnel.js, slots, snagging, 4.2 s, eight minutes of bots.
// rationale: >
//   Its walls are strips of boxes, which caught people on every strip before slots.js, and bots had stood beside a mouth for 9 s in a trial.
// applies: >
//   changing a crouch tunnel, the ice level's ground near it, or how bots crouch
// seeded_questions:
//   - "How are the ice level's crouch tunnels tested?"
//   - "Do bots use the crouch tunnels on the ice level?"
// @scry.entry.end
// `node test-ice-tunnel.js`, about half a minute.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { graph, route } from './paths.js';
import { at, inCrawl, on } from './crawl.js';
import { line as planned } from './ice-plan.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const floor = (x, z) => S.ground.height(x, z), tunnels = ['crouch tunnel 1', 'crouch tunnel 2'].map((name, n) => {
  const [a, b] = planned(name).slice(1, -1).sort((p, q) => p[1] - q[1]), long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / long, v = (b[1] - a[1]) / long;
  const crawl = l.crawls[n], [A, B] = [crawl[0], crawl.at(-1)], place = (t, side = 0) => [a[0] + u * t + v * side, a[1] + v * t - u * side];

  for (let t = 0.3; t < long - 0.3; t += 0.1) { // its floor, its roof and its walls, from end to end
    const [x, z] = place(t), y = floor(x, z), want = a[2] + (b[2] - a[2]) * t / long;
    assert(Math.abs(y - want) < 0.25, `the floor is at ${y}, not ${want}, ${t} m into ${name}`);
    const up = S.rayWorld([x, y + 0.1, z], [0, 1, 0]) + 0.1; assert(up > 1.25 && up < (t < 0.5 || t > long - 0.5 ? 1.75 : 1.55), `it is ${up} m high ${t} m into ${name}`);
    assert(S.blocked([x, y + 0.02, z]) && !S.blocked([x, y + 0.02, z], S.LOW), `somebody has room to stand, or none to crouch, ${t} m into ${name}`);
    if (t > 1 && t < long - 1) /* the wall a mouth is in runs aslant */ for (const s of [-1, 1]) for (const h of [0.15, 0.6, 1.1]) { const far = S.rayWorld([x, y + h, z], [v * s, 0, -u * s]); assert(far > 0.59 && far < 1.1, `its wall is ${far} m from the middle, ${t} m into ${name}, ${h} m up`); }
    for (let q = -4; q <= 4; q += 0.25) { const [x1, z1] = place(t, q); if (z1 < a[1] + 0.05 || z1 > b[1] - 0.05) continue; const g = floor(x1, z1), sky = S.rayWorld([x1, 30, z1], [0, -1, 0]); assert(30 - sky > 11.9, `open from above ${q} m beside it, ${t} m into ${name}`); if (Math.abs(q) > 1.1 && g < 11) assert(S.blocked([x1, g + 0.5, z1], 0.2, 0.05), `hollow ${q} m beside it, ${t} m into ${name}`); }
  }
  // through it with the game's own movement, at the page's pace and the server's: crouched, straight or leaning on either wall, and not standing
  const walk = (from, to, lean, crouch, dt) => { const e = { p: [...from], v: [0, 0, 0], ground: true }; let t = 0; while (Math.hypot(e.p[0] - to[0], e.p[2] - to[2]) > 0.5) { S.move(e, { f: 1, s: 0, jump: false, crouch, yaw: Math.atan2(e.p[0] - to[0], e.p[2] - to[2]) + (inCrawl(l.crawls, e.p) ? lean : 0) }, dt); if ((t += dt) > 8) return null; } return t; };
  let slowest = 0; for (const [from, to] of [[A, B], [B, A]]) for (const dt of [1 / 60, 1 / 125]) for (const lean of [-0.5, -0.2, 0, 0.2, 0.5]) { const t = walk(from, to, lean, true, dt); assert(t && t < (long + 3) / 9 + 0.9, `${t} s from ${from}, leaning ${lean}`); slowest = Math.max(slowest, t); assert.equal(walk(from, to, lean, false, dt), null, 'they get through standing'); }
  return { name, crawl, long, slowest, trips: 0, worst: 0 };
});
assert.equal(l.crawls.length, 4); // 3 and 4 climb: test-ice-climb-tunnel.js

{ // bots' routes: it is the quick way between the big bridge's west end and the labyrinth, and only then
  const g = graph(l), through = (p, q) => route(g, p, q).some((n) => inCrawl(l.crawls, n)), west = [-30, floor(-30, 0) + 0.02, 0], maze = [-20, floor(-20, 33) + 0.02, 33];
  assert(through(west, maze) && through(maze, west)); assert(!through(west, [-60, floor(-60, -42) + 0.02, -42]));
  // and tunnel 2 between its east end and the north canyon
  const east = [43, floor(43, 0) + 0.02, 0], north = [64, floor(64, -40) + 0.02, -40]; assert(through(east, north) && through(north, east)); assert(!through(east, [70, floor(70, 26) + 0.02, 26]));
}
const seconds = +(process.env.SECONDS ?? 480);
{ // bots by themselves. Tunnel 2 saves only 1.5 s, and in some matches of eight minutes nobody wants it: then it goes on, up to three times as long
  const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast() {}, send() {} }); for (const q of tunnels) q.notes = {};
  let i = 0; for (; i < seconds * 60 || (i < 3 * seconds * 60 && tunnels.some((k) => !k.trips)); i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 3) continue;
    for (const k of tunnels) for (const p of Object.values(st.players)) {
      const q = on(k.crawl, p.p), { notes, long } = k; if (p.dead || !q || q.off > 3 || st.overUntil) { delete notes[p.id]; continue; }
      const low = !!inCrawl(l.crawls, p.p), m = notes[p.id] ??= { t: now, p: [...p.p], from: null };
      if (low && m.from === null) m.from = q.along < long / 2 ? 0 : 1; if (!low && m.from !== null) { if ((q.along > long / 2) === (m.from === 0)) k.trips++; m.from = null; }
      if (Math.hypot(p.p[0] - m.p[0], p.p[2] - m.p[2]) > 1) { m.p = [...p.p]; m.t = now; } else k.worst = Math.max(k.worst, now - m.t);
      assert(now - m.t < 8000, `a bot has been at ${p.p} for 8 s, in ${k.name} or at its mouth`);
    } }
  for (const k of tunnels) { console.log(`${k.name}: ${k.slowest.toFixed(1)} s through it at most; in ${Math.round(i / 60)} s eight bots went through it ${k.trips} times, and none stood for more than ${(k.worst / 1000).toFixed(1)} s in it or near a mouth`); assert(k.trips >= 1, `${k.trips} bots went through ${k.name} in ${Math.round(i / 60)} s`); }
}
