// @scry.entry
// id: code.arena-test-ice-guns~0a59ac57
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:testing", "testing", "guns", "bots", "balance"]
// summary: >
//   Checks the guns of ArenaCraft's Ice Caverns: each lies where the plan says and on a floor, away from where people start and from health, can be walked to
//   from every start and run onto, each side has its like about as far from its flag, and bots take them in a match. The Energy Laser lies on the
//   east crust in place of a health pack, and there is no Dash Beam. Also: test-ice-guns.js, pickups, both sides the same, respawn times.
// rationale: >
//   The two halves are unlike, so nothing else would notice that one side lost a gun.
// applies: >
//   moving a gun on the ice level, changing how bots find a way there, a failure of test-ice-guns.js
// seeded_questions:
//   - "What checks the guns on the ice level?"
//   - "test-ice-guns"
// @scry.entry.end
// `node test-ice-guns.js`, half a minute. SEED=<n> plays another match.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { E, W, line } from './ice-plan.js';
import { off } from './public/ice-roof.js';
import { inCrawl } from './crawl.js';
import { graph, route } from './paths.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), all = (gun) => l.items.filter((i) => i.gun === gun).map((i) => i.p), pts = (name, n) => line(name, n).map((p) => p.slice(0, 2));
const guns = l.items.filter((i) => i.gun), g = graph(l), flags = [[W[0], W[2] + 0.5, W[1]], [E[0], E[2] + 0.5, E[1]]], secs = (a, b) => { let p = a, s = 0; for (const q of route(g, a, b)) { s += flat(p, q) / (inCrawl(l.crawls, p.map((v, i) => (v + q[i]) / 2)) ? S.LOW_SPEED : 1); p = q; } return s / S.SPEED; };

{ // which guns, and what part of the level each lies in
  const count = {}; for (const { gun } of guns) count[gun] = (count[gun] ?? 0) + 1;
  assert.deepEqual(count, { shotgun: 4, rifle: 4, plasma: 2, grenade: 2, gravity: 1, pulse: 1, cone: 1, sniper: 3, laser: 1 });
  const maze = [0, 1, 2].map((n) => pts('labyrinth', n)), below = (p) => p[1] < -9 && maze.some((way) => off(way, p[0], p[2]) < 4), on = (p, name, half) => Math.abs(p[1] - 12) < 0.3 && off(pts(name), p[0], p[2]) < half;
  assert(all('pulse').every(below) && all('cone').every(below) && all('shotgun').filter(below).length === 2, 'shotguns, the Seismic Pulse and the Range Beam in the labyrinth');
  for (const c of ['north canyon', 'south canyon']) for (const [k, n] of [['rifle', 2], ['plasma', 1]]) assert.equal(all(k).filter((p) => p[1] > -1 && off(pts(c), p[0], p[2]) < 9).length, n, `${k} in the ${c}`);
  for (const p of [...all('grenade'), ...all('gravity')]) assert(off(pts('big bridge'), p[0], p[2]) < 10 && Math.abs(p[1]) < 0.3, `${p} is not by the big bridge`);
  for (const ledge of ['north shelf', 'south shelf', 'west crust']) assert.equal(all('sniper').filter((p) => on(p, ledge, 3.5)).length, 1, `a sniper on the ${ledge}`);
  const [laser] = all('laser'); assert(on(laser, 'east crust', 3) && laser[0] === 50 && laser[2] === 10, 'the Energy Laser where the originator wants it'); assert(!l.items.some((i) => i.hp && far(i.p, laser) < 10), 'the health that lay there is gone');
  for (const { gun, wait } of guns) assert.equal(wait, S.WEAPONS[gun].damage >= 120 && S.WEAPONS[gun].kind === 'beam' ? 90000 : 20000, `${gun} is back after ${wait / 1000} s`);
  console.log(`${guns.length} guns lie where the plan says`);
}
{ // each can be taken, and nobody starts on one
  for (const { p, gun } of guns) {
    assert(!S.blocked([p[0], p[1] + 0.05, p[2]]) && Math.abs(S.rayWorld([p[0], p[1] + 1, p[2]], [0, -1, 0]) - 1) < 0.1, `${gun} at ${p} floats or sticks in something`);
    for (const s of l.spawns) { assert(far(p, s) > 4.5, `${gun} at ${p} is beside the start ${s}`); assert(route(g, s, p), `no way from ${s} to ${gun} at ${p}`); }
    for (const i of l.items) assert(i.p === p || far(i.p, p) > 4, `${gun} at ${p} and ${i.gun ?? i.power ?? i.hp} at ${i.p} lie on top of each other`);
    for (const flag of flags) { // on foot, the last 15 m along the bots' way
      const way = route(g, flag, p); let from = way.length - 1, d = 0; while (from > 0 && d < 15) { d += flat(way[from], way[from - 1]); from--; }
      const e = { p: [way[from][0], way[from][1] + 0.05, way[from][2]], v: [0, 0, 0], ground: true }; let t = 0;
      for (const q of way.slice(from + 1)) for (; flat(q, e.p) > 1 && t < 6; t += 1 / 60) S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - q[0], e.p[2] - q[2]) }, 1 / 60);
      assert(t < 6 && Math.abs(e.p[1] - p[1]) < 1, `somebody who runs to ${gun} at ${p} from ${flag} ends at ${e.p}`);
    }
  }
  console.log('each can be run to from both flags, and from every start there is a way');
}
{ // fair: each has its like on the other side, about as far from that side's flag, and one of a kind is as far from both
  const near = (p) => flags.map((f) => secs(f, p)), pairs = [['shotgun', 2], ['rifle', 2], ['grenade', 1]];
  for (const [k, n] of pairs) { const w = all(k).map(near).filter(([a, b]) => a < b).map(([a]) => a).sort((a, b) => a - b), e = all(k).map(near).filter(([a, b]) => b < a).map(([, b]) => b).sort((a, b) => a - b); assert.equal(w.length, n, k); assert.equal(e.length, n, k); w.forEach((a, i) => assert(Math.abs(a - e[i]) < 1.1, `${k}: ${a.toFixed(1)} s from the west's flag, ${e[i].toFixed(1)} s from the east's`)); }
  for (const k of ['plasma', 'gravity', 'pulse', 'cone']) for (const p of all(k)) { const [a, b] = near(p); assert(Math.abs(a - b) < 1, `${k} at ${p}: ${a.toFixed(1)} s from the west, ${b.toFixed(1)} s from the east`); }
  const high = all('sniper').map(near), [crust] = high.filter(([a, b]) => Math.abs(a - b) < 1), mine = high.filter(([a, b]) => a < b - 1), yours = high.filter(([a, b]) => b < a - 1), laser = near(all('laser')[0]);
  assert(crust && mine.length === 1 && yours.length === 1 && laser[1] < laser[0], `each side has a sniper, the east the laser, and the one on the west crust is as far from both since crouch tunnel 4 is there: ${high.map((v) => v.map((x) => x.toFixed(1)))}`); assert(Math.abs(mine[0][0] - yours[0][1]) < 1);
  console.log('what one side has, the other has too, about as far from its flag');
}
{ // bots take them: twelve minutes of Deathmatch, over and over if it is won
  const took = new Set(), st = { level: 'ice', bots: 8, mode: 'deathmatch' }, sim = create(st, level, { cast(m) { if (m.t === 'item' && S.items[m.i].gun) took.add(m.i); }, send() {} });
  for (let i = 0; i < 720 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); }
  const left = S.items.filter((it, i) => it.gun && !took.has(i)); assert(left.length <= 2, `no bot took ${left.map((i) => `${i.gun} at ${i.p}`).join(', ')}`);
  for (const k of Object.keys(S.WEAPONS).filter((k) => all(k).length)) assert(S.items.some((it, i) => it.gun === k && took.has(i)), `no bot took a ${k}`);
  console.log(`bots took ${took.size} of the ${guns.length} guns`);
}
