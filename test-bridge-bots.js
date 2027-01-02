// @scry.entry
// id: code.arena-bridge-bots-test~0370e3d7
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:testing", "testing", "topic:bots", "bots", "ice-level", "big-bridge", "crow's nest"]
// summary: >
//   Checks that ArenaCraft's bots stay on the big bridge of Ice Caverns and get off its two crow's nest ledges: bots that run and dodge on the bridge for minutes do
//   not jump at the cavern's wall or down past the lower bridge, a bot put on a ledge is off it alive, also in a fight, and every level's `exits` can be jumped
//   from all over the ledge. Also: test-bridge-bots.js, falls, void, mindTheGap, noFooting, offLedge, firefight.
// applies: >
//   changing bot-edges.js or bot-ledge-exit.js, the cavern's bridges or crow's nests, how far people jump, a bot that falls into the cavern
// seeded_questions:
//   - "What checks that bots stay on the ice bridge?"
//   - "test-bridge-bots.js"
// @scry.entry.end
// `node test-bridge-bots.js`, about a minute. SAY=1 prints every fall.
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { nests } from './ice-plan.js';
import { create } from './sim.js';

const DT = 1 / 60; let now = 1e12, seed = 1;
Date.now = () => now; Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const game = (bots, cast = () => {}) => { const st = { level: 'ice', mode: 'deathmatch', skill: 'normal', bots }; return { st, sim: create(st, level, { send() {}, cast }), all: () => Object.values(st.players).filter((p) => p.bot && !p.beast) }; };
const tick = (g) => { now += DT * 1000; g.sim.tick(DT, now); };

{ // six bots fight on the big bridge. One that has got off it, or is out, is put back on it
  let falls = 0, own = 0, secs = 0;
  for (let run = 0; run < 4; run++) {
    seed = 500 + run; const g = game(6, (m) => { if (m.t === 'kill' && m.w === 'VOID') falls++; }), up = new Map();
    for (let i = 0; i < 40 / DT; i++) {
      tick(g); g.st.rockets.length = 0; // no rocket gets anywhere, so nobody is pushed
      if (i < 60) continue; secs += DT;
      for (const [k, p] of g.all().entries()) {
        if (p.dead) { up.delete(p.id); continue; }
        if (p.ground && (Math.abs(p.p[1]) > 1 || Math.abs(p.p[0] - 6) > 36)) { p.p = [-20 + 52 * ((k + 0.5) / 6), 0.02, (k % 2) * 4 - 2]; p.v = [0, 0, 0]; p.ai.path = null; p.ai.goalEnd = p.ai.next = 0; }
        if (p.ground) up.set(p.id, { at: [...p.p], v: 0 }); else { const u = up.get(p.id); if (u && !u.v) { u.v = p.v[1]; u.fast = p.v[1] > 8.5; } if (u?.fast && !u.told && p.p[1] < -12) { u.told = true; own++; if (process.env.SAY) console.log(`run ${run}: jumped at ${u.at.map((v) => v.toFixed(1))}, falls at ${p.p.map((v) => v.toFixed(1))}`); } }
      }
    }
  }
  console.log(`six bots fight on the big bridge for ${secs.toFixed(0)} s: ${falls} fall, ${own} of them after a jump`);
  assert(falls <= 6, `${falls} bots fell off the big bridge by themselves`); // 30 and more when they took the inside of the ice for a floor
}
{ // a bot put on a crow's nest ledge, by itself and in a fight: off it within 20 s and alive
  for (const [name, x, y, z] of nests.map(({ name, p: [x, z, y] }) => [name, x, y, z])) for (const bots of [1, 6]) {
    let off = 0; const TRIES = 10, took = [];
    for (let run = 0; run < TRIES; run++) {
      seed = 900 + run * 7; const g = game(bots); for (let i = 0; i < 61; i++) tick(g);
      const p = g.all()[0]; p.p = [x + (run % 3 - 1) * 2, y + 0.02, z + Math.sign(z) * (run % 4)]; p.v = [0, 0, 0]; p.hp = 100; p.ai.path = null; p.ai.goalEnd = p.ai.next = 0; const deaths = p.deaths;
      for (let t = 0; t < 20; t += DT) { tick(g); if (p.dead || p.deaths > deaths) break; if (p.ground && Math.hypot(p.p[0] - x, p.p[2] - z) > 7) { off++; took.push(t); break; } }
    }
    console.log(`${name}, ${bots === 1 ? 'alone' : 'in a fight'}: ${off} of ${TRIES} bots got off it alive, in ${Math.max(0, ...took).toFixed(1)} s at most`);
    assert(off >= 7, `${name}: only ${off} of ${TRIES} got off`);
  }
}
{ // every `exits` of every level: from wherever one stands on the ledge, or a step further on, the jump comes down where it should
  const { reaches } = await import('./bot-ledge-exit.js'); let n = 0;
  for (const l of S.allLevels(level)) for (const x of l.exits ?? []) {
    S.setLevel(l); let can = 0, spots = 0;
    for (let i = 0.5; i < 5; i++) for (let j = 0.5; j < 5; j++) { const p = [x.min[0] + (x.max[0] - x.min[0]) * i / 5, x.y + 0.02, x.min[1] + (x.max[1] - x.min[1]) * j / 5]; if (S.blocked(p)) continue; spots++; if (reaches({ p, v: [0, 0, 0] }, x.to)) can++; }
    console.log(`${l.name}: from ${can} of ${spots} spots on the ledge at ${x.y} m a bot can jump to ${x.to}`); assert(can >= spots / 3, 'hardly anywhere to jump from'); n++;
  }
  assert.equal(n, 2);
}
