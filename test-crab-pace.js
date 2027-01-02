// @scry.entry
// id: code.arena-test-crab-pace~d0c99da6
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "scythe-crab", "firefight", "test"]
// summary: >
//   Test of how fast ArenaCraft's scythe crab goes when it hunts: it scuttles at 6 m/s, sprints at 12 m/s in bursts of 2.5 s with 4 s between them, and its blade goes up
//   while it runs on, so that whoever walks away is not bitten and whoever stays is. Also: test-crab-pace.js, sprint ends 8 m before him, loses sight, strike on the move,
//   bite.coming, blade up 0.75 s, turns back on a long stretch, other stages never sprint, walk of 1.9 m/s in the pen.
// rationale: >
//   The crab's moves are made for these speeds; at another one its feet slide or the wrong move shows.
// applies: >
//   changing the crab's speed, its sprint or its strike, changing creature-mind.js
// seeded_questions:
//   - "How fast does the scythe crab hunt, and how long does it sprint?"
//   - "Does the crab stop to strike?"
//   - "crab sprint burst test"
// @scry.entry.end
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { create } from './sim.js';
import { creatures } from './creatures.js';
import { KINDS } from './public/creature-kinds.js';

let seed = +(process.env.SEED ?? 7); Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let now = 1e12; Date.now = () => now;
const DT = 1 / 60, { crab } = KINDS, { sprint, bite } = crab, B = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 }), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
// a floor of 60 by 240 m with these boxes, one person who never dies and stands at g.at until that is null, and one creature that does not leap
function hunt(from, at, { kind = 'crab', boxes = [], job } = {}) {
  const lev = { ...level, levels: [], id: 'plain', ground: undefined, boxes: [B(-30, -1, -120, 30, 0, 120), ...boxes], spawns: [[0, 0, 115], [0, 0, -115]], pads: [], items: [], crates: [], belts: [], vehicles: [], ways: [[[0, 0, 115], [0, 0, -115]]] };
  const st = { bots: 0 }, said = [], sim = create(st, lev, { cast() {}, send: (to, m) => said.push({ to, ...m }) }), all = () => Object.values(st.players);
  const { put } = creatures(st, { all, add: (name) => (st.players[st.nextId] = { id: st.nextId++, name, bot: true, key: null, frags: 0, deaths: 0, has: {}, ammo: {}, hist: [], ai: {}, epoch: 0, respawn: 0 }), cast() {}, level: () => ({}), slowed: () => 1 });
  const { id } = sim.join('Ann', 'Ann'); sim.enter(id, false); const me = st.players[id];
  const g = { me, at, p: null, stop: false, bites: () => said.filter((m) => m.t === 'ouch' && m.to === id).length, speed: () => Math.hypot(g.p.v[0], g.p.v[2]), edge: () => flat(g.p.p, me.p) - g.p.half - S.HALF,
    run(s, each) { g.stop = false; for (let i = 0; i < s * 60 && !g.stop; i++) { now += 1000 / 60; me.hp = 1e6; me.dead = false; if (g.at) { me.p = [g.at[0], g.at[1] + 0.01, g.at[2]]; me.v = [0, 0, 0]; me.ground = true; } sim.tick(DT, now); each?.(i / 60); } return g; } };
  g.run(0.2); g.p = put(kind, from, { job, yaw: 0 }); g.p.ai.leapt = now + 1e9; return g;
}
const is = (v, to) => Math.abs(v - to) < 0.3;
// the sprints of a run: [{ from, to: seconds, near: metres from him at its end }]
function sprints(g, s, each) { const list = []; let on = null; g.run(s, (t) => { const fast = g.speed() > (crab.run + sprint.run) / 2; if (fast && !on) list.push(on = { from: t, to: t, top: 0 }); if (fast) { on.to = t; on.top = Math.max(on.top, g.speed()); on.near = g.edge(); } else on = null; each?.(t); }); return list; }

// somebody 40 m away: it sprints once, at once or when it has rested, and scuttles before and after. It is back at its scuttle when the blade goes up, which is out of reach of him
for (const rested of [true, false]) {
  assert.deepEqual([crab.run, crab.stroll, sprint.run, bite.raise], [6, 1.9, 12, 750]);
  const g = hunt([0, 0, 40], [0, 0, 0]); if (!rested) g.p.ai.dashed = now; let up = null, other = 0; const runs = sprints(g, 20, (t) => { other += t > 0.5 && !is(g.speed(), 6) && !is(g.speed(), 12); if (g.p.up) { up = { v: g.speed(), d: g.edge() }; g.stop = true; } });
  assert.equal(runs.length, 1, `${runs.length} sprints`); const [r] = runs, long = r.to - r.from; assert(is(r.top, 12), `it sprints at ${r.top} m/s`); assert(rested ? r.from < 0.5 && long > 2 : Math.abs(r.from - 4) < 0.4, `it sprints from ${r.from} s on, for ${long} s`); assert(long <= 2.5); assert(other < 20, `for ${other} steps it goes at neither speed`);
  assert(up && is(up.v, 6), `it is at ${up?.v} m/s when its blade goes up`); assert(up.d > 6.2 && up.d < 6.5, `${up.d} m from him`);
}
{ // a long way to somebody in plain sight who keeps his distance: sprints of 2.5 s with 4 s between them, in which it scuttles
  const g = hunt([0, 0, 110], [0, 0, 75]); let slow = 0, n = 0; const runs = sprints(g, 24, () => { g.at = [0, 0, Math.max(-115, g.p.p[2] - 30)]; if (g.speed() < 9) { n++; slow += is(g.speed(), 6); } });
  assert(runs.length >= 3, `${runs.length} sprints in 24 s`); for (const [i, r] of runs.entries()) { assert(r.to - r.from <= 2.5, `one lasts ${r.to - r.from} s`); if (i) assert(r.from - runs[i - 1].to >= 4 && r.from - runs[i - 1].to < 4.4, `the next one after ${r.from - runs[i - 1].to} s`); } assert(slow / n > 0.9, `between them it scuttles ${slow / n} of the time`);
}
{ // it ends 8 m before him, and when it does not see him any more; and there is none at somebody nearer than 12 m, nor on the way to feed
  let g = hunt([0, 0, 20], [0, 0, 0]), runs = sprints(g, 6, () => { g.stop = !!g.p.up; }); assert.equal(runs.length, 1); assert(runs[0].near < 8.1 && runs[0].near > 7, `it ends ${runs[0].near} m before him`);
  g = hunt([0, 0, 60], [0, 0, 20]); g.run(1); assert(is(g.speed(), 12)); g.at = [0, 0, -110]; /* 45 m is as far as it sees */ g.run(0.6); assert(is(g.speed(), 6), `it goes on at ${g.speed()} m/s after somebody it does not see`);
  g = hunt([0, 0, 13], [0, 0, 0]); assert.equal(sprints(g, 6).length, 0, 'it sprints at somebody 10 m away');
  g = hunt([0, 0, 40], [25, 0, 110], { job: { at: [0, 0, -40] } }); let most = 0; g.run(10, () => { most = Math.max(most, g.speed()); }); assert(is(most, 6), `it goes to feed at ${most} m/s`);
}
// it does not turn back at every new way, on a stretch of 230 m without a place between: a new way, every 1.5 s, begins at the place it has just left
for (let i = 0; i < 6; i++) { const g = hunt([i - 3, 0, 108], [25, 0, 115], { job: { at: [0, 0, -100] } }); let t = 0; g.run(60, (s) => { t = s; if (flat(g.p.p, [0, 0, -100]) < 6) g.stop = true; }); assert(t < 42, `it is not there after ${t} s but at ${g.p.p}`); }
{ // it does not stop while its blade goes up on the way, and does not run into him; he is bitten when he stays, and not when he walks away
  let least = Infinity, up = 0, near = Infinity; const g = hunt([0, 0, 15], [0, 0, 0]); g.run(6, () => { if (g.p.up) { up++; least = Math.min(least, g.speed()); near = Math.min(near, g.edge()); } else if (up) g.stop = true; });
  assert(Math.abs(up / 60 - 0.75) < 0.04, `its blade is up for ${up / 60} s`); assert(least > 5.7, `it slows down to ${least} m/s`); assert.equal(g.bites(), 1, 'he stays and is not bitten'); g.run(8, () => { near = Math.min(near, g.edge()); }); assert(near > 0, `it runs into him, ${near} m`); assert(g.bites() > 2);
  for (let i = 0; i < 8; i++) { // away, to either side and past it
    const h = hunt([0, 0, 15], [0, 0, 0]); h.run(6, () => { h.stop = !!h.p.up; }); assert(h.p.up); h.at = null; const n = h.bites(), yaw = (i - 3.5) * 0.4; /* 0: straight away from it */ h.run((h.p.up - now) / 1000 + 0.05, () => S.move(h.me, { f: 1, s: 0, jump: false, yaw }, DT)); assert(!h.p.up); assert.equal(h.bites(), n, `it bites somebody who walks away, ${i}`);
  }
}
{ // one that stands strikes from where it stands, and the other stages stop to bite and never sprint
  const g = hunt([0, 0, 4.5], [0, 0, 0]); let most = 0, ups = 0; g.run(3, () => { if (g.p.up) { ups++; most = Math.max(most, g.speed()); } }); assert(ups && most < 0.5, `it stands and goes at ${most} m/s with its blade up`);
  for (const kind of ['larva', 'small', 'sprinter']) { const h = hunt([0, 0, 30], [0, 0, 0], { kind }); let top = 0, end = null; h.run(10, () => { top = Math.max(top, h.speed()); if (h.p.up) { end = h.speed(); h.edge() < KINDS[kind].bite.reach + 0.1 || assert.fail(`${kind} strikes from ${h.edge()} m`); } else if (end !== null) h.stop = true; }); assert(top < KINDS[kind].run + 0.1, `${kind} runs at ${top} m/s`); assert(end !== null, `${kind} does not bite`); }
}
console.log('crab pace ok');
