// @scry.entry
// id: code.arena-forest-edge-test~1779a8dd
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:death-bog", "death-bog", "topic:map-boundary", "map-boundary", "topic:testing", "testing"]
// summary: >
//   Checks the edge of ArenaCraft's Mirewood: a real rocket gets people onto the wall all the way round and no walk or jump does, with Land Assist and Leaf Landing
//   too; nobody gets through the trees behind it or over them from the wall; the death bog outside takes 20 a second and is nobody's kill in every match mode; bots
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
import { graph } from './paths.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); const rnd = Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const find = (id) => S.allLevels(level).find((l) => l.id === id), wood = find('mirewood'), DT = 1 / 60, FINE = 1 / 125; S.setLevel(wood);
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], show = (p) => p.map((v) => v.toFixed(1)).join(', '), out = (p) => Math.max(Math.abs(p[0]), Math.abs(p[2])), still = { f: 0, s: 0, jump: false, yaw: 0 };
const spot = ([dx, dz], along, far) => [dx ? dx * far : along, dz ? dz * far : along], yawTo = (dx, dz) => Math.atan2(-dx, -dz); // `along` the wall on one side, `far` from the middle
const topAt = (x, z) => wood.wood.wall.find(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)[4], onWall = (e) => e.ground && out(e.p) > EDGE && out(e.p) < OUT && e.p[1] > topAt(e.p[0], e.p[2]) - 0.01;

{ // the wall: as wide all round, no step in it higher than one walks up, and somebody can run all the way round on it
  const w = wood.wood.wall, high = w.map(([x0, z0, x1, z1, top]) => top - S.ground.height(...[x0 + x1, z0 + z1].map((v) => Math.max(-EDGE + 0.5, Math.min(EDGE - 0.5, v / 2)))));
  w.forEach((a, i) => assert(Math.abs(a[4] - w[(i + 1) % w.length][4]) < 0.5)); for (const d of SIDES) for (let k = -OUT + 0.5; k < OUT; k++) { const [x, z] = spot(d, k, (EDGE + OUT) / 2), y = topAt(x, z); assert(Math.abs(y + 1 - S.rayWorld([x, y + 1, z], [0, -1, 0]) - y) < 1e-6); }
  const e = { p: [68, topAt(68, 0) + 0.01, 0], v: [0, 0, 0], ground: true }; let round = 0, last = 0;
  for (let i = 0; i < 125 * 60 && round < 2 * Math.PI; i++) { const [x, , z] = e.p, a = Math.atan2(z, x), to = Math.abs(x) > EDGE && Math.sign(x) * z < 67.5 ? [Math.sign(x) * 68, Math.sign(x) * 90] : [-Math.sign(z) * 90, Math.sign(z) * 68]; S.move(e, { ...still, f: 1, yaw: yawTo(Math.sign(to[0] - x) * Math.min(1, Math.abs(to[0] - x) / 2), Math.sign(to[1] - z) * Math.min(1, Math.abs(to[1] - z) / 2)) }, FINE); round += Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; assert(out(e.p) > EDGE - 0.5 && e.p[1] > topAt(...[0, 2].map((k) => Math.max(-OUT, Math.min(OUT, e.p[k])))) - 0.6, `fell off at ${show(e.p)}`); }
  assert(round > 6.2, `got ${round} round`);
  console.log(`the wall is ${OUT - EDGE} m wide, ${Math.min(...high).toFixed(1)} to ${Math.max(...high).toFixed(1)} m over the ground beside it, ${(high.reduce((a, b) => a + b) / high.length).toFixed(1)} on average, and its top lies at ${Math.min(...w.map((x) => x[4]))} to ${Math.max(...w.map((x) => x[4]))}`);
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
{ // a rocket jump gets people onto it, from every stretch of the ground beside it
  const a = arena(), me = a.join('Me'); let on = 0, n = 0, cost = 0, high = 99; const miss = [];
  for (const d of SIDES) for (let k = -63; k <= 63; k += 3) { const [x, z] = spot(d, k, EDGE - 5), y = S.ground.height(x, z); if (S.wet([x, y, z]) || [0, 1, 2, 3, 4].some((i) => S.blocked([x + d[0] * i, y + 4, z + d[1] * i], 16, 0.6))) continue; // a trunk in the way
    n++; const r = rocketJump(a, me, [x, y + 0.01, z], yawTo(...d)); if (onWall(r.e)) { on++; cost += 100 - r.hp; high = Math.min(high, r.high - topAt(r.e.p[0], r.e.p[2])); } else miss.push(`${show(r.e.p)} from ${show([x, y, z])}`); }
  console.log(`${on} of ${n} rocket jumps from 5 m in front of it land on the wall, for ${(cost / on).toFixed(0)} health; the lowest goes ${high.toFixed(1)} m over its top${miss.length ? `. The others end at ${miss.slice(0, 30).join(' | ')}` : ''}`);
  assert(n > 100 && on > n * 0.9);
}
{ // no walk and no jump does: at the wall from everywhere, jumping all the time, straight and aslant, with a turn or a pause on the way. (With Leaf Landing on, leaves are a way up.)
  let tries = 0;
  for (const d of SIDES) for (let k = -65.4; k <= 65.4; k += 1.5) for (const far of [EDGE - 0.5, EDGE - 4, EDGE - 11]) for (const aslant of [-1, 0, 1]) {
    const [x, z] = spot(d, k, far), y = S.ground.height(x, z); if (S.blocked([x, y + 0.05, z])) continue; tries++; const back = rnd() * 2, turn = (rnd() - 0.5) * 2, e = { p: [x, y + 0.02, z], v: [0, 0, 0], ground: true };
    for (let t = 0; t < 5; t += FINE) { const go = t > back && t < back + 0.4 ? -1 : 1; S.move(e, { f: go, s: 0, jump: tries % 7 !== 0, yaw: yawTo(...d) + aslant * 0.8 + (t > 2.5 ? turn : 0) }, FINE); assert(out(e.p) < EDGE, `from ${show([x, y, z])} somebody got to ${show(e.p)} without a rocket`); }
  }
  console.log(`${tries} runs at the wall, most of them jumping: nobody gets up`);
}
{ // from every log and boulder by the edge
  S.setLevel(wood); let n = 0;
  for (const [x, z, top] of [...wood.wood.logs.map((l) => [l[0], l[1], l[4]]), ...wood.wood.rocks.map((r) => [r[0], r[1], r[4] + r[5]])]) if (out([x, 0, z]) > EDGE - 14) for (let i = 0; i < 32; i++) for (const wait of [0, 0.03, 0.06]) { n++;
    const yaw = i * Math.PI / 16, e = { p: [x, top + 0.02, z], v: [-Math.sin(yaw) * S.SPEED, 0, -Math.cos(yaw) * S.SPEED], ground: true }; for (let t = 0; t < 2.5; t += FINE) { S.move(e, { ...still, f: 1, yaw, jump: t >= wait }, FINE); assert(out(e.p) < EDGE, `a jump from the thing at ${show([x, top, z])} gets onto the wall`); } }
  console.log(`${n} jumps at a run from the logs and boulders beside it: nobody gets up`); assert(n > 300);
}
{ // the trees: solid on all sides, no gap, and too high to get over from the wall with as many rockets as one can take
  const a = arena(), me = a.join('Me'); let high = -99, tries = 0;
  for (const d of SIDES) { for (let k = -FAR + 0.5; k < FAR; k += 0.5) for (const far of [OUT + 0.1, OUT + 6, FAR - 0.1]) for (const y of [0, 10, 30, TREETOP - 2]) { const [x, z] = spot(d, k, far); assert(S.blocked([x, y, z])); }
    for (const k of [-60, -30, 0, 30, 60]) { const [x, z] = spot(d, k, 68), y = topAt(x, z), e = { p: [x, y + 0.01, z], v: [0, 0, 0], ground: true }; for (let i = 0; i < 500; i++) S.move(e, { ...still, f: 1, yaw: yawTo(...d), jump: i < 300 && i % 200 < 9 }, FINE); assert(out(e.p) < OUT && onWall(e), `walked into the trees at ${show(e.p)}`);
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
  a.put(me, [68, topAt(68, 0) + 0.01, 0], { hp: 100 }); a.run(5); assert.equal(me.hp, 100, 'the wall is harmless'); a.put(me, wood.bogs[0] && [34, -0.6, 36], { hp: 100 }); a.run(3); assert.equal(me.hp, 100, 'and so are the bogs in the forest');
  console.log('the death bog takes 20 after every full second, and nobody gets the kill');
}
const LIMIT = 8; // seconds in one go; 6.5 was the longest in 130 matches
for (const mode of Object.keys(MODES)) {
  const a = arena(mode, 7), me = a.join('Me'); a.run(5); a.st.overUntil = 0; if (mode === 'titan') { for (const p of Object.values(a.st.players)) delete p.big; a.st.m.by = me.id; me.big = 1.35; } if (mode === 'outbreak') me.sick = true;
  a.run(a.st.m?.rest ? 6 : 0); a.put(me, far(8), { hp: 300 }); a.run(1.05); assert.equal(me.hp, 280, `${mode}: it took ${300 - me.hp}`);
  a.put(me, far(8), { hp: 20 }); a.log.length = 0; a.run(1.05); assert(me.dead && a.kills().some((k) => k.who === me.id && k.by === me.id && k.w === SUNK), `${mode}: no death by the bog`);
  // with somebody in plain sight on the wall: no bot stays up there. A blast may throw one up, which happens in about one match of twenty, and it gets down again
  let up = 0, most = 0; const since = new Map(); a.run(40, () => { a.st.overUntil = 0; a.put(me, [68, topAt(68, 3) + 0.01, 3], { hp: 100 }); for (const b of Object.values(a.st.players)) if (b.bot && !b.dead && out(b.p) > EDGE) { up++; since.set(b.id, (since.get(b.id) ?? 0) + 1); most = Math.max(most, since.get(b.id)); } else since.delete(b.id); });
  assert(most < LIMIT * 60, `${mode}: a bot stayed on the wall for ${most / 60} s`); console.log(`${mode}: the bog takes 20; bots on the wall for ${(up / 60).toFixed(1)} s of 40, at most ${(most / 60).toFixed(1)} s in one go`);
}
{ // bots: no point of their ways lies on the wall or beyond, and one that lands up there comes down again
  S.setLevel(wood); for (const p of graph(wood).nodes) assert(out(p) < EDGE, `a way of the bots goes to ${show(p)}`);
  const a = arena('deathmatch', 1); a.run(1); const b = Object.values(a.st.players).find((p) => p.bot); let worst = 0;
  for (const d of SIDES) for (const k of [-69, -40, -10, 20, 50, 69]) { const [x, z] = spot(d, k, 68); a.put(b, [x, topAt(x, z) + 0.01, z], { hp: 100, ai: {} }); let t = 0; a.run(20, () => { if (out(b.p) > EDGE) t += DT; }); worst = Math.max(worst, t); }
  console.log(`a bot put on the wall is off it after ${worst.toFixed(1)} s at most`); assert(worst < 8);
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
