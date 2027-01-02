// @scry.entry
// id: code.arena-forest-edge-test~1779a8dd
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:death-bog", "death-bog", "topic:map-boundary", "map-boundary", "topic:testing", "testing"]
// summary: >
//   Checks the edge of ArenaCraft's Mirewood: the old stones stand there as high as they were, with nothing undrawn over them; a real rocket gets people onto them
//   all the way round, and some of them can be jumped onto; nobody is shut in behind them, or gets through the trees or over them; the death bog outside takes 20 a second and is nobody's kill in every match mode; bots
//   stay off the wall and out of the bog, and come down when put there. Also the pool in the Sandbox. Also: test-forest-edge.js, rocket jump test, environment kill.
// applies: >
//   changing forest-wall.js, death-bog.js or Mirewood's ground, a red test of Mirewood's edge, adding something that carries people higher
// seeded_questions:
//   - "What checks that people can rocket jump onto Mirewood's wall?"
//   - "test-forest-edge.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { DRAIN, SUNK, above } from './public/death-bog.js';
import { MODES } from './public/modes.js';
import { leafBunches } from './public/forest-plan.js';
import { EDGE, FAR, OUT, TREETOP } from './forest-wall.js';
import { bank, topOf } from './public/forest-bank.js';
import { graph } from './paths.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); const rnd = Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const find = (id) => S.allLevels(level).find((l) => l.id === id), wood = find('mirewood'), DT = 1 / 60, FINE = 1 / 125; S.setLevel(wood);
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], show = (p) => p.map((v) => v.toFixed(1)).join(', '), out = (p) => Math.max(Math.abs(p[0]), Math.abs(p[2])), still = { f: 0, s: 0, jump: false, yaw: 0 };
const spot = ([dx, dz], along, far) => [dx ? dx * far : along, dz ? dz * far : along], yawTo = (dx, dz) => Math.atan2(-dx, -dz); // `along` the wall on one side, `far` from the middle
const topAt = (x, z) => topOf(wood.wood.wall, x, z) ?? S.ground.height(x, z), restAt = (x, z) => Math.max(...[-0.41, 0, 0.41].flatMap((i) => [-0.41, 0, 0.41].map((j) => topAt(x + i, z + j)))), onWall = (e) => e.ground && out(e.p) > EDGE && out(e.p) < OUT && e.p[1] > topAt(e.p[0], e.p[2]) - 0.01;

{ // the stones: as many and as high as they always were, solid as they are drawn, and nothing over them that is not drawn
  const { stones, ivy } = bank(EDGE, S.ground.height), tall = stones.map((o) => o.size[1] - 1); assert.equal(stones.length, 204); assert.equal(ivy.length, 164); assert.equal(wood.wood.wall.length, 204);
  assert.deepEqual([Math.min(...tall), Math.max(...tall), tall[0], tall[100], tall[203]].map((v) => v.toFixed(2)), ['3.03', '6.97', '6.77', '3.65', '5.26'], 'their heights over the ground at their foot');
  for (const [i, { at, size }] of stones.entries()) { const [x, , z] = at, top = at[1] + size[1]; assert(Math.abs(wood.wood.wall[i][4] - top) < 0.006); const y = topAt(x, z); assert(y >= top - 0.006); assert(S.blocked([x, top - 1, z]), 'solid'); assert(S.rayWorld([x, y + 0.02, z], [0, 1, 0]) > 100, `something nobody sees is over the stone at ${show(at)}`); assert(Math.abs(S.rayWorld([x, y + 60, z], [0, -1, 0]) - 60) < 0.01); }
  for (const d of SIDES) for (let k = -EDGE; k <= EDGE; k += 0.25) assert(topOf(wood.wood.wall, ...spot(d, Math.max(-65.5, Math.min(65.5, k)), 67.5)) !== null, `a gap between the stones at ${show([...spot(d, k, 67.5), 0])}`);
  console.log(`204 stones, ${Math.min(...tall).toFixed(1)} to ${Math.max(...tall).toFixed(1)} m over the ground at their foot, and nothing over them`);
}
{ // nobody gets shut in between them and the trees: whoever comes down anywhere on them gets back into the forest by walking and jumping
  let n = 0; for (const d of SIDES) for (let k = -OUT + 0.4; k < OUT - 0.3; k += 0.35) for (const far of [66.5, 67.5, 68.5]) { const [x, z] = spot(d, k, far), y = Math.max(topAt(x, z), 0) + 9; if (S.blocked([x, y, z])) continue; n++;
    const e = { p: [x, y, z], v: [0, 0, 0], ground: false }; for (let t = 0; t < 1.6; t += FINE) S.move(e, still, FINE); let t = 0; for (; t < 6 && out(e.p) > EDGE - 0.5; t += FINE) S.move(e, { ...still, f: 1, jump: t % 1 < 0.5, yaw: yawTo(-e.p[0], -e.p[2]) }, FINE); assert(t < 6, `shut in at ${show(e.p)}, come down at ${show([x, y, z])}`); }
  console.log(`${n} places on the stones: from each of them one gets back into the forest`);
}

function arena(mode = 'deathmatch', bots = 0, id = 'mirewood') {
  const log = [], st = { level: id, bots, mode }, sim = create(st, level, { cast: (m) => log.push(m), send: (to, m) => log.push({ to, ...m }) });
  const run = (secs, each) => { for (let i = 0; i < Math.round(secs / DT); i++) { each?.(); now += DT * 1000; sim.tick(DT, now); } }, join = (n) => { const q = sim.join(n, `${n}-0123456789abcdef`); sim.enter(q.id, false); return st.players[q.id]; };
  return { st, sim, log, run, join, put: (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], bogged: 0, cold: 0, dead: false, ...more }), kills: () => log.filter((m) => m.t === 'kill') };
}
// Somebody at `from` who jumps, fires a rocket at their feet and holds towards `yaw`, as the page does it: it moves them and the server throws them. more: fires again when they can, `down` as steeply as that
function rocketJump(a, me, from, yaw, { shots = 1, pitch = -Math.PI / 2, secs = 4, hp = 100, until } = {}) {
  a.put(me, from, { hp, cool: {}, ready: 0, bars: {}, dash: null }); const e = { p: [...from], v: [0, 0, 0], ground: true }; let fired = 0, at = -9, high = -99;
  for (let t = 0; t < secs; t += DT) {
    for (let i = 0; i < 2; i++) S.move(e, { ...still, f: 1, yaw, jump: t < 0.03 }, DT / 2);
    me.p = [...e.p]; if (fired < shots && t > 0.05 && t - at > 0.85) { const from = a.log.length; me.ammo = { rocket: 9 }; a.sim.message(me.id, { t: 'fire', w: 'rocket', d: S.dir(yaw, pitch) }); if (a.log.slice(from).length || true) { fired++; at = t; } }
    a.log.length = 0; now += DT * 1000; a.sim.tick(DT, now); me.p = [...e.p];
    for (const m of a.log) if (m.t === 'push' && m.to === me.id) { e.v = e.v.map((v, i) => v + m.v[i]); e.ground = false; }
    high = Math.max(high, e.p[1]); if (me.dead || until?.(e) || (e.ground && t > 0.3)) break;
  }
  return { e, hp: me.dead ? 0 : me.hp, high };
}
{ // a rocket jump gets people onto it, from every stretch of the ground beside it that has room
  const a = arena(), me = a.join('Me'); let on = 0, n = 0, cost = 0, high = 99; const miss = [];
  for (const d of SIDES) for (let k = -63; k <= 63; k += 1.5) { let best = null, tried = 0; for (const far of [5, 3, 7]) { const [x, z] = spot(d, k, EDGE - far), y = S.ground.height(x, z); if (best || S.wet([x, y, z]) || Array.from({ length: far }, (_, i) => i).some((i) => S.blocked([x + d[0] * i, y + 4, z + d[1] * i], 16, 0.6))) continue; // a trunk in the way
      tried++; const r = rocketJump(a, me, [x, y + 0.01, z], yawTo(...d)); if (onWall(r.e)) best = r; } if (!tried) continue; n++;
    if (best) { on++; cost += 100 - best.hp; high = Math.min(high, best.high - topAt(best.e.p[0], best.e.p[2])); } else miss.push(show([...spot(d, k, EDGE), 0])); }
  console.log(`rocket jumps get onto the stones at ${on} of ${n} places along them, for ${(cost / on).toFixed(0)} health; the lowest goes ${high.toFixed(1)} m over the stone${miss.length ? `. Not at ${miss.join(' | ')}` : ''}`);
  assert(n > 200); assert.equal(on, n);
}
{ // some of the lower stones can be got onto with a jump alone, as they are 3 m high. That leads onto the stones and no further
  let tries = 0; const got = new Set();
  const note = (e) => { if (onWall(e)) got.add(wood.wood.wall.findIndex((w) => w[4] === topAt(e.p[0], e.p[2]))); assert(out(e.p) < OUT, `through the trees at ${show(e.p)}`); };
  for (const d of SIDES) for (let k = -65.4; k <= 65.4; k += 1.5) for (const far of [EDGE - 0.5, EDGE - 4, EDGE - 11]) for (const aslant of [-1, 0, 1]) {
    const [x, z] = spot(d, k, far), y = S.ground.height(x, z); if (S.blocked([x, y + 0.05, z])) continue; tries++; const back = rnd() * 2, turn = (rnd() - 0.5) * 2, e = { p: [x, y + 0.02, z], v: [0, 0, 0], ground: true };
    for (let t = 0; t < 5; t += FINE) { const go = t > back && t < back + 0.4 ? -1 : 1; S.move(e, { f: go, s: 0, jump: tries % 7 !== 0, yaw: yawTo(...d) + aslant * 0.8 + (t > 2.5 ? turn : 0) }, FINE); note(e); }
  }
  assert(got.size > 0); console.log(`${tries} runs at the stones, most of them jumping, get onto ${got.size} of the 204 without a rocket`);
}
{ // the trees: solid on all sides, no gap, and too high to get over from the wall with as many rockets as one can take
  const a = arena(), me = a.join('Me'); let high = -99, tries = 0;
  for (const d of SIDES) { for (let k = -FAR + 0.5; k < FAR; k += 0.5) for (const far of [OUT + 0.1, OUT + 6, FAR - 0.1]) for (const y of [0, 10, 30, TREETOP - 2]) { const [x, z] = spot(d, k, far); assert(S.blocked([x, y, z])); }
    for (const k of [-60, -30, 0, 30, 60]) { const [x, z] = spot(d, k, 68), y = restAt(x, z), e = { p: [x, y + 0.01, z], v: [0, 0, 0], ground: true }; for (let i = 0; i < 500; i++) S.move(e, { ...still, f: 1, yaw: yawTo(...d), jump: i < 300 && i % 200 < 9 }, FINE); assert(out(e.p) < OUT && onWall(e), `walked into the trees at ${show(e.p)}`);
      const o = [x, y + 1.6, z]; assert(S.rayWorld(o, [d[0], 0, d[1]]) < 2.01, 'a shot ends at the first tree');
      for (const pitch of [-1.57, -1.35, -1.3, -1.25, -1, -0.6]) for (const back of [0, Math.PI]) { tries++; const r = rocketJump(a, me, [x, y + 0.01, z], yawTo(...d) + back, { shots: 9, hp: 150, pitch, secs: 12 }); high = Math.max(high, r.high); assert(out(r.e.p) < OUT || r.hp === 0, `over the trees, at ${show(r.e.p)}`); } } }
  console.log(`${tries} rocket jumps from the wall with up to nine rockets each and 150 health: the highest gets to ${high.toFixed(0)} m, and the trees stop people up to ${TREETOP}`); 
  const leaf = Math.max(...leafBunches(S).filter((b) => out(b[0]) > EDGE - 15).map((b) => b[0][1])); console.log(`the highest leaves beside the wall, which people stand on with Leaf Landing, lie at ${leaf.toFixed(0)} m`); assert(high < TREETOP - 10 && leaf + 13 < TREETOP);
}
const far = (m, d = SIDES[0], up = -0.99) => { const [x, z] = spot(d, 0, FAR + m); return [x, up, z]; };
{ // the death bog: everywhere outside, waded through, 20 after each full second, and nobody's kill
  const b = wood.deathBog; assert.equal(DRAIN, 20); S.setLevel(wood); for (const d of SIDES) for (const m of [0.5, 20, 300]) { assert(above(b, ...[0, 2].map((i) => far(m, d)[i]))); assert(S.wet(far(m, d))); assert.equal(S.waterAt(far(m, d)), 0); } assert(!S.wet([68, 8, 0]));
  const e = { p: far(1), v: [0, 0, 0], ground: true }; for (let i = 0; i < 250; i++) S.move(e, { ...still, f: 1, yaw: yawTo(1, 0) }, FINE); const from = e.p[0]; for (let i = 0; i < 125; i++) S.move(e, { ...still, f: 1, yaw: yawTo(1, 0) }, FINE); assert(Math.abs(e.p[0] - from - S.SPEED * S.BOG_SPEED) < 0.3, `waded ${e.p[0] - from} m in a second`); assert(Math.abs(e.p[1] + 1) < 0.01, 'its bed is flat');
  const a = arena(), me = a.join('Me'), foe = a.join('Foe'); a.put(foe, wood.spawns[0]);
  const lost = []; let hp = 100, t = 0; a.put(me, far(5), { hp: 100 }); a.run(5.5, () => { if (me.hp !== hp) { lost.push([Math.round(t * 10) / 10, hp - me.hp]); hp = me.hp; } t += DT; }); assert.deepEqual(lost.slice(0, 5), [1, 2, 3, 4, 5].map((s) => [s, 20]), JSON.stringify(lost)); assert(me.dead);
  assert.deepEqual(a.kills().map((k) => [k.by, k.who, k.w]), [[me.id, me.id, SUNK]]); assert.equal(me.frags, 0); assert.equal(me.deaths, 1);
  a.log.length = 0; a.put(me, far(5), { hp: 20, shoved: { by: foe.id, at: now } }); a.run(1.1); assert.deepEqual(a.kills().map((k) => [k.by, k.w]), [[me.id, SUNK]], 'not even of whoever threw them in'); assert.equal(foe.frags, 0);
  const hop = { p: far(5), v: [0, 0, 0], ground: true }; a.put(me, far(5), { hp: 100 }); a.run(5.2, () => { for (let i = 0; i < 2; i++) S.move(hop, { ...still, f: 1, jump: true, yaw: 0 }, DT / 2); me.p = [...hop.p]; }); assert(me.dead, 'hopping does not help');
  a.put(me, [68, restAt(68, 0) + 0.01, 0], { hp: 100 }); a.run(5); assert.equal(me.hp, 100, 'the wall is harmless'); a.put(me, wood.bogs[0] && [34, -0.6, 36], { hp: 100 }); a.run(3); assert.equal(me.hp, 100, 'and so are the bogs in the forest');
  console.log('the death bog takes 20 after every full second, and nobody gets the kill');
}
const LIMIT = 8; // seconds in one go; 6.5 was the longest in 130 matches
for (const mode of Object.keys(MODES)) {
  const a = arena(mode, 7), me = a.join('Me'); a.run(5); a.st.overUntil = 0; if (mode === 'titan') { for (const p of Object.values(a.st.players)) delete p.big; a.st.m.by = me.id; me.big = 1.35; } if (mode === 'outbreak') me.sick = true;
  a.run(a.st.m?.rest ? 6 : 0); a.put(me, far(8), { hp: 300 }); a.run(1.05); assert.equal(me.hp, 280, `${mode}: it took ${300 - me.hp}`);
  a.put(me, far(8), { hp: 20 }); a.log.length = 0; a.run(1.05); assert(me.dead && a.kills().some((k) => k.who === me.id && k.by === me.id && k.w === SUNK), `${mode}: no death by the bog`);
  // with somebody in plain sight on the wall: no bot stays up there. A blast may throw one up, which happens in about one match of twenty, and it gets down again
  let up = 0, most = 0; const since = new Map(); a.run(40, () => { a.st.overUntil = 0; a.put(me, [68, restAt(68, 3) + 0.01, 3], { hp: 100 }); for (const b of Object.values(a.st.players)) if (b.bot && !b.dead && out(b.p) > EDGE) { up++; since.set(b.id, (since.get(b.id) ?? 0) + 1); most = Math.max(most, since.get(b.id)); } else since.delete(b.id); });
  assert(most < LIMIT * 60, `${mode}: a bot stayed on the wall for ${most / 60} s`); console.log(`${mode}: the bog takes 20; bots on the wall for ${(up / 60).toFixed(1)} s of 40, at most ${(most / 60).toFixed(1)} s in one go`);
}
{ // bots: no point of their ways lies on the stones or beyond, and one that lands up there comes down again
  S.setLevel(wood); for (const p of graph(wood).nodes) assert(out(p) < EDGE, `a way of the bots goes to ${show(p)}`);
  const a = arena('deathmatch', 1); a.run(1); const b = Object.values(a.st.players).find((p) => p.bot); let worst = 0;
  for (const d of SIDES) for (const k of [-65, -40, -10, 20, 50, 65]) { const [x, z] = spot(d, k, 68); a.put(b, [x, restAt(x, z) + 0.01, z], { hp: 100, ai: {} }); let t = 0; a.run(20, () => { if (out(b.p) > EDGE) t += DT; }); worst = Math.max(worst, t); }
  console.log(`a bot put on the wall is off it after ${worst.toFixed(1)} s at most`); assert(worst < 4);
}
{ // flag, relic and bomb are not left lying in it
  const a = arena('flag'), me = a.join('Me'); a.run(0.5); const f = a.st.m.flags[1 - me.team]; a.put(me, f.p, { hp: 100 }); a.run(0.1); assert.equal(f.by, me.id, 'has the flag'); a.put(me, far(8), { hp: 20 }); a.run(1.2); assert(me.dead && a.st.m.flags[1 - me.team].home, 'the flag is back at its stand');
  const r = arena('relic'), you = r.join('You'); r.run(0.5); r.put(you, r.st.m.p, { hp: 100 }); r.run(0.1); assert.equal(r.st.m.by, you.id); r.put(you, far(8), { hp: 20 }); r.run(1.2); assert(you.dead && out(r.st.m.p) < EDGE, 'the relic is on the map');
  const b = arena('bomb'), he = b.join('He'), she = b.join('She'); b.run(0.5); const m = b.st.m, by = he.team === m.attack ? he : she; b.put(by, m.at, { hp: 100 }); b.run(0.1); assert.equal(m.by, by.id); b.put(by, far(8), { hp: 20 }); b.run(1.2); assert(by.dead && out(m.at) < EDGE, 'the bomb is on the map');
}
{ // the pool in the Sandbox
  const box = find('sandbox'), b = box.deathBog; S.setLevel(box); const a = arena('deathmatch', 0, 'sandbox'), me = a.join('Me'), mid = [(Math.max(b.min[0], -40) + b.max[0]) / 2, 0.01, (b.min[1] + Math.min(b.max[1], 70)) / 2];
  a.put(me, mid, { hp: 100 }); assert(S.wet(mid)); a.run(1.05); assert.equal(me.hp, 80); a.put(me, [b.max[0] + 0.6, 0.01, mid[2]], { hp: 50 }); a.run(3); assert.equal(me.hp, 50, 'beside it is harmless');
  for (const p of [...box.spawns, ...box.items.map((i) => i.p), ...box.dummies, ...box.circles.map((c) => c.p), ...box.boxes.slice(1).map((q) => [(q.min[0] + q.max[0]) / 2, 0, (q.min[2] + q.max[2]) / 2])]) assert(!above(b, p[0], p[2]), `${p} lies in it`);
}
assert.deepEqual(S.allLevels(level).filter((l) => l.deathBog).map((l) => l.id).sort(), ['mirewood', 'sandbox'], 'no other level has one');
console.log('mirewood edge ok');
