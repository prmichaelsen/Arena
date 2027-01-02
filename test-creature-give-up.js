// @scry.entry
// id: code.arena-test-creature-give-up~85aff0ca
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "topic:firefight", "firefight", "topic:tests", "tests"]
// summary: >
//   Test that one person whom ArenaCraft's creatures cannot get to does not hold up a firefight: on the ice level, with nests and a vein put there for the test only, one
//   stands on the north crow's nest ledge and a hunter feeds the vein until the match is lost; with a second person on the bridge it comes to them. Also how long it
//   leaves somebody alone, that it still leaps at them, and somebody in the air. Also: test-creature-give-up.js, creature-give-up.js, ledge, unreachable, stalled wave.
// rationale: >
//   Without it a hunter could again stand below somebody for ever, and the wave would not end.
// applies: >
//   changing whom a creature hunts, changing when a firefight's wave ends
// seeded_questions:
//   - "How is it tested that nobody on a ledge holds up a firefight?"
// @scry.entry.end
// `node test-creature-give-up.js`, half a minute. SEED=n for other dice.
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { create } from './sim.js';
import { KINDS } from './public/creature-kinds.js';
import { NUMBERS, along } from './public/firefight.js';
import { nestWays } from './firefight-ways.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const levels = S.allLevels(level), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), all = Object.keys(KINDS), LEGS = all.filter((k) => KINDS[k].leap), box = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 });
// the ice level with nests and a vein of its own for this test
const bare = levels.find((l) => l.id === 'ice'); S.setLevel(bare); const on = (x, z) => [x, S.ground.height(x, z) + 0.02, z], big = (x) => [x, 0.02, 0];
const ice = { ...bare, nests: [{ name: 'Bridge', p: big(38), wide: 12, high: 5, stages: all }, { name: 'North canyon', p: on(64, -40), wide: 16, high: 12, stages: all }, { name: 'Labyrinth', p: [-2, -9.98, 49], wide: 12, high: 5, stages: ['larva', 'small', 'sprinter'], from: 3, hunts: true }], vein: [big(36), big(6), big(-26), on(-40, 1), on(-52, 2), on(-78, 6), on(-98, 10)] };
const LEDGE = [24, 2.02, -20], BRIDGE = [-10, 0.02, 0], CANYON = on(10, -39);
// a floor of 60 by 120 m, and in its middle a block that nobody gets onto, `high` metres high
const plain = (high) => ({ ...levels.find((l) => l.id === 'firefight-yard'), id: 'plain', ground: undefined, land: undefined, boxes: [box(-30, -1, -60, 30, 0, 60), box(-4, 0, -4, 4, high, 4)], spawns: [[-20, 0, 50], [0, 0, 50]], items: [], ways: [[[-20, 0, 50], [-20, 0, -50]]], nests: [{ name: 'North', p: [0, 0, -50], wide: 12, high: 12, stages: all }], vein: [[-22, 0, -46], [-22, 0, 44]] });

// a firefight in its first wave, without anybody in it and with nobody to come; `at`: where its people stand, whom nothing kills but when they are `mortal`; then they come back to that place
function fight(lev, at, mortal = false) {
  const st = { bots: 0, mode: 'firefight', level: lev.id, skill: 'normal' }, said = [], sim = create(st, { ...level, levels: [...level.levels.filter((l) => l.id !== lev.id), lev] }, { cast: (m) => said.push(structuredClone(m)), send() {} });
  const ids = at.map((_, i) => { const { id, resumed } = sim.join(`p${i}`, `key-${i}`); sim.enter(id, resumed); return id; });
  const g = { st, at, ids, stop: false, over: () => said.find((m) => m.t === 'over')?.fire, tick(i) { now += 1000 / 60; ids.forEach((id, j) => { const q = st.players[id]; if (q && !q.dead && g.at[j]) Object.assign(q, { p: [...g.at[j]], v: [0, 0, 0], ground: true, ...(mortal ? {} : { hp: 1e6 }) }); }); sim.tick(1 / 60, now); },
    run(s, each) { g.stop = false; for (let i = 0; i < Math.round(s * 60) && !g.stop; i++) { g.tick(); each?.(i / 60); } return g; },
    put(kind, p, more) { const id = st.nextId++, { body, hp, name } = KINDS[kind]; return st.players[id] = { id, name, beast: kind, key: null, frags: 0, deaths: 0, has: {}, ammo: {}, hist: [], ai: {}, epoch: 0, respawn: 0, yaw: 0, pitch: 0, p: [p[0], p[1] + 0.05, p[2]], v: [0, 0, 0], hp, dead: false, ground: false, half: body.half, tall: body.tall, unaided: true, up: 0, nest: 0, ...more }; } };
  g.run(NUMBERS.pause.normal + 0.1); for (const p of Object.values(st.players)) if (p.beast) delete st.players[p.id]; st.m.left = []; return g;
}
const front = (g, lev) => along(lev.vein, g.st.m.front);

{ // one person on the ledge and only a hunter left, of either kind of nest: it feeds the vein, which moves on within 30 s, and the match ends: through the vein, or
  // once it has grown so far that it leaps up to them, when they have no lives left
  for (const w of nestWays(ice)) assert(Number.isFinite(w.vein + w.end), `a ${w.stage} does not get from ${w.nest} to the vein`);
  for (const [kind, nest] of [['larva', 1], ['sprinter', 1], ['small', 2]]) {
    const g = fight(ice, [LEDGE], true), p = g.put(kind, CANYON, { nest }), was = g.st.m.front, t0 = now; let moved = null; g.run(30, (s) => { if (g.st.m.front > was + 0.1) { moved = s; g.stop = true; } });
    assert(moved, `a ${kind} out of ${ice.nests[nest].name}: the vein does not move in 30 s; it is at ${p.p.map(Math.round)}`); g.run(45 * 60, () => { if (g.over()) g.stop = true; }); assert(['vein', 'lives'].includes(g.over()?.why), `${kind}: no end, the vein is at ${g.st.m.front}`);
    console.log(`one ${kind} (${ice.nests[nest].name}): the vein moves after ${moved.toFixed(0)} s, lost after ${((now - t0) / 60000).toFixed(1)} minutes (${g.over().why})`);
  }
}
{ // one on the ledge and one on the bridge: it comes to the bridge, and the vein stays where it was. A crab may leap up to the ledge on its way
  for (const kind of all) { const g = fight(ice, [LEDGE, BRIDGE]), p = g.put(kind, CANYON, { nest: 1 }), was = g.st.m.front; g.run(40, () => { if ((kind === 'crab' ? [BRIDGE, LEDGE] : [BRIDGE]).some((q) => flat(p.p, q) < p.half + S.HALF + KINDS[kind].bite.reach && Math.abs(p.p[1] - q[1]) < 1)) g.stop = true; }); assert(g.stop, `the ${kind} does not come to the bridge but is at ${p.p.map(Math.round)}`); assert.equal(g.st.m.front, was); }
  console.log('it goes for somebody it can get to');
}
{ // it leaves them be for 10 s and then only asks for a way again: no going to and fro. When they come down it is after them within that time
  const lev = plain(12); for (const kind of all) {
    const g = fight(lev, [[0, 12.01, 0]]), p = g.put(kind, [0, 0, -20]); let first = null; g.run(12, (s) => { if (p.ai.idle) { first = s; g.stop = true; } }); assert(first > 2.5 && first < 8, `the ${kind} gives up after ${first} s`);
    g.run(20); const at = flat(p.p, front(g, lev)); assert(at < 8, `the ${kind} is ${at} m from the vein`); g.run(40, () => { assert(p.ai.idle && p.ai.prey === undefined); assert(flat(p.p, front(g, lev)) < 8, 'it leaves the vein'); });
    g.at = [[20, 0.01, 30]]; g.run(11); assert.equal(p.ai.prey, g.ids[0], `the ${kind} does not go for somebody who came down`); const was = g.st.m.front; g.run(25, () => { if (p.up) g.stop = true; }); assert(g.stop, `the ${kind} does not get to them`); assert(g.st.m.front - was < 1);
    g.at = [[0, 12.01, 0]]; g.run(20); assert(p.ai.idle); g.at = [[p.p[0] + 5, 0.01, p.p[2]]]; g.run(0.5); assert.equal(p.ai.prey, g.ids[0], `the ${kind} lets somebody stand beside it`);
  }
  console.log('it gives up, feeds, and comes back');
}
{ // with a leap it still goes for somebody it sees within it, also at one that it has given up
  const lev = plain(3); for (const kind of LEGS) { const { body: { half }, leap } = KINDS[kind], z = -3.9 + half * 0.8 /* it comes down just on the block */, g = fight(lev, [[0, 3.01, z]]), p = g.put(kind, [0, 0, z - S.HALF - half - Math.min(13, leap.far * 0.9)]), [id] = g.ids; p.ai = { left: { [id]: now + 1e6 }, look: 0 }; let up = false; g.run(6, () => { if (p.ai.leapt && p.v[1] > 2) { up = true; g.stop = true; } }); assert(up, `the ${kind} does not leap: it is at ${p.p}`); assert(!p.ai.left[id]); }
  console.log('it still leaps');
}
{ // somebody who is off the floor for a moment is not given up, and somebody who stays up is, in the end
  const lev = plain(12), run = (s, aloft) => { const g = fight(lev, [null]), p = g.put('small', [0, 0, -20], { ai: { leapt: now + 1e6 } }), q = g.st.players[g.ids[0]]; let idle = false; g.run(s, () => { Object.assign(q, { p: [0, 12.01, 0], v: [0, 0, 0], ground: !aloft, hp: 1e6 }); idle ||= !!p.ai.idle; }); return idle; };
  assert(run(8, false)); assert(!run(8, true), 'given up in the air'); assert(run(14, true), 'never given up');
  console.log('a moment in the air is no reason');
}
console.log('creature give up ok');
