// @scry.entry
// id: code.arena-test-leaf-assist~e2719644
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:testing", "testing", "topic:mirewood", "mirewood", "land-assist", "leaf-landing", "leaf-assist"]
// summary: >
//   Test of Land Assist on Mirewood's bunches of leaves: who comes in a little under a bunch's top and beside its edge, moving towards it, lands on it; who moves
//   away or along it, falls straight down, steers against it, rises or is too far under it does not, nor does anybody with one of the two room settings off; and jumps from
//   bunch to bunch. Bots land by the same rule and get down from every tree within seconds. Also: test-leaf-assist.js, leafLift, leafDraw, leafward, leaf edge.
// applies: >
//   changing leaf-assist.js, bot-leaves.js, land-assist.js, leaf-landing.js or move()
// seeded_questions:
//   - "What checks Land Assist on leaves?"
//   - "test-leaf-assist.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import * as sim from './sim.js';
import { leafward } from './bot-leaves.js';
import { leafTops, topAt } from './public/leaf-landing.js';
import { normal, tuned } from './public/dials.js';

const plain = S.allLevels(level).find((l) => l.id === 'mirewood'), room = (leaflanding, landassist) => tuned(plain, { ...normal(), leaflanding, landassist }), both = room(1, 1), leavesOnly = room(1, 0), assistOnly = room(0, 1);
S.setLevel(both);
const all = leafTops({ ground: S.ground, boxes: S.boxes, pads: S.pads, walks: S.walks, wood: S.wood }).list, still = { f: 0, s: 0, jump: false, yaw: 0, leaves: true };
// the place `gap` metres beside the edge of b in a direction, `low` metres under the top's edge there; and the way to the middle
function beside(b, turn, gap, low) {
  const x = Math.sin(turn), z = Math.cos(turn); let r = 0; while (topAt(b, b.x + x * r, b.z + z * r) !== null) r += 0.005;
  return { p: [b.x + x * (r + gap), topAt(b, b.x + x * (r - 0.1), b.z + z * (r - 0.1)) - low, b.z + z * (r + gap)], d: [-x, -z], yaw: turn };
}
// [bunch, side] where nothing else is over, under or beside that edge, so that it is clear what somebody lands on
const sides = []; for (const b of all) if (Math.abs(b.x) < 64 && Math.abs(b.z) < 64 && Math.min(b.a, b.b) > 0.9) for (const turn of [0, 1.6, 2.4, 3.9, 4.7]) {
  const { p } = beside(b, turn, 0.3, 0); if (!S.blocked([p[0], p[1] - 2.5, p[2]], 6, 1.6) && !all.some((o) => o !== b && Math.hypot(o.x - p[0], o.z - p[2]) < Math.max(o.a, o.b) + 2.2 && Math.abs(o.y - p[1]) < 3.5)) sides.push([b, turn]); }
assert(sides.length > 200, `${sides.length} free edges`);
// falls until it stands or is well under the bunch; true when it stands on it
function lands(b, p, v, input = still, dt = 1 / 125, more) { const e = { p: [...p], v: [...v], ground: false, ...more }; for (let t = 0; t < 2 && e.p[1] > b.y - 1.6; t += dt) { S.move(e, input, dt); if (e.ground) return S.onLeaves(e.p) && topAt(b, e.p[0], e.p[2]) !== null; } return false; }

for (const dt of [1 / 125, 1 / 60, 1 / 30]) for (const [b, turn] of sides) {
  const go = (gap, low, speed, fall = -4, input = still) => { const { p, d } = beside(b, turn, gap, low); return lands(b, p, [d[0] * speed, fall, d[1] * speed], input, dt); }, run = { ...still, f: 1, yaw: turn }, why = `bunch at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}, side ${turn}, step ${dt}`;
  S.setLevel(both);
  for (const gap of [0.05, 0.15, 0.25]) for (const low of [0.1, 0.25]) for (const speed of [5, 12, 18]) { assert(go(gap, low, speed), `${gap} m beside, ${low} m under, at ${speed} m/s: falls past. ${why}`); assert(go(gap, low, speed, -4, run), `the same with the key held. ${why}`); }
  assert(!go(0.15, 0.8, 12), `0.8 m under the top: lifted. ${why}`);
  for (const low of [0.1, 0.3]) { // everybody who is not on the way to it
    assert(!go(0.1, low, -6), `moves away and is pulled. ${why}`); assert(!go(0.1, low, 0), `falls straight past and is pulled. ${why}`); assert(!go(0.1, low, 0.5), `hardly moves and is pulled. ${why}`);
    if (dt < 0.03) assert(!go(0.1, low, 4, -4, { ...still, f: 1, yaw: turn + Math.PI }), `steers away and is pulled. ${why}`);
    assert(!go(-0.3, low + 0.15, 0, 0), `comes down under it after a jump straight up and is lifted. ${why}`);
  }
  for (const l of [leavesOnly, assistOnly]) { S.setLevel(l); assert(!go(0.15, 0.25, 5), `lands with ${l === leavesOnly ? 'Land Assist' : 'Leaf Landing'} off. ${why}`); }
  S.setLevel(both);
}
{ // from above: a fall towards it that would come down up to 0.3 m short of the edge
  let n = 0, without = 0;
  for (const [b, turn] of sides) for (const [short, yes] of [[0.1, true], [0.2, true], [0.27, true], [1.2, false]]) for (const speed of [3, 8]) {
    const { p, d } = beside(b, turn, 0, 0), up = 0.5, fall = -6, time = (fall + Math.sqrt(fall ** 2 + 2 * S.GRAVITY * up)) / S.GRAVITY, back = speed * time + short;
    const at = [p[0] - d[0] * back, p[1] + up, p[2] - d[1] * back], v = [d[0] * speed, fall, d[1] * speed]; S.setLevel(both); assert.equal(lands(b, at, v), yes, `${short} m short at ${speed} m/s, bunch at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}, side ${turn}`);
    S.setLevel(leavesOnly); if (yes) { n++; without += lands(b, at, v); }
  }
  assert(without < n / 4); console.log(`${sides.length} free edges; ${n} falls from above a little short of one land, ${without} of them without Land Assist`);
}
{ // nobody who rises is moved: up through a bunch, straight or at a run, is the same with and without it
  for (const [b, turn] of sides) for (const speed of [0, 6]) { const { p, d } = beside(b, turn, 0.3, 2.2), end = [leavesOnly, both].map((l) => { S.setLevel(l); const e = { p: [...p], v: [d[0] * speed, S.JUMP, d[1] * speed], ground: false }; while (e.v[1] > 0.2) S.move(e, still, 1 / 125); return e.p; }); assert.deepEqual(end[0], end[1]); }
}
{ // running jumps from one bunch to another, let go in the middle: how many end on leaves
  const jumps = []; for (const a of all) for (const b of all) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (a !== b && jumps.length < 3000 && d > a.a + b.a + 0.5 && d < 12 && Math.abs(b.y - a.y) < 2.6) jumps.push([a, b]); }
  const [was, now] = [leavesOnly, both].map((l) => { S.setLevel(l); return jumps.map(([a, b]) => { const yaw = Math.atan2(a.x - b.x, a.z - b.z), e = { p: [a.x, a.y + 0.05, a.z], v: [-Math.sin(yaw) * S.SPEED * 0.7, 0, -Math.cos(yaw) * S.SPEED * 0.7], ground: true }; for (let i = 0; i < 400; i++) { S.move(e, { ...still, f: 1, yaw, jump: i === 0 }, 1 / 125); if (i && e.ground) break; } return S.onLeaves(e.p) ? e.p[1] : -99; }); });
  const on = (x) => x.filter((y) => y > -99).length, lost = was.filter((y, i) => y > -99 && now[i] === -99).length; assert(on(now) > on(was) && lost < on(was) * 0.02, `${on(was)} before, ${on(now)} now, ${lost} lost`);
  console.log(`of ${jumps.length} jumps from bunch to bunch ${on(was)} end on leaves without Land Assist, ${on(now)} with it; ${lost} that did no longer do`);
}
{ // bots: the same rule, and out of the tree again
  S.setLevel(both); for (const [b, turn] of sides) for (const [speed, yes] of [[12, true], [0, false], [-6, false]]) { const { p, d } = beside(b, turn, 0.15, 0.25), bot = { p, ground: false, yaw: 0, ai: {} }, { leaves, ...idle } = still; assert.equal(lands(b, p, [d[0] * speed, -4, d[1] * speed], leafward(bot, idle, 0), 1 / 60), yes, `a bot at ${speed} m/s, side ${turn}`); }
  const real = Date.now, rnd = Math.random; let t = real(), s = 11; Date.now = () => t; Math.random = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  const st = { level: 'mirewood', bots: 8, dials: { ...normal(), leaflanding: 1 } }, g = sim.create(st, level, { send() {}, cast() {} }), { id } = g.join('Ann', 'key-Ann-0123456789'), step = () => { t += 1000 / 60; st.overUntil = 0; g.tick(1 / 60, t); }; g.enter(id, false); step();
  const inside = all.filter((b) => Math.abs(b.x) < 60 && Math.abs(b.z) < 60 && !S.blocked([b.x, b.y + 0.1, b.z])); let n = 0, longest = 0;
  for (let k = 0; k < 8; k++) { const up = new Map(); for (const b of Object.values(st.players)) if (b.bot && !b.dead) { const l = inside[Math.floor(Math.random() * inside.length)]; Object.assign(b, { p: [l.x, l.y + 0.1, l.z], v: [0, 0, 0], ground: false }); b.ai.tree = b.ai.path = null; up.set(b, 0); }
    for (let i = 0; i < 540; i++) { step(); for (const b of up.keys()) { if (b.dead) up.delete(b); else if (b.ground && !S.onLeaves(b.p)) { n++; longest = Math.max(longest, i / 60); up.delete(b); } } }
    assert.equal(up.size, 0, `a bot is still in a tree after 9 s, at ${[...up.keys()].map((b) => b.p.map((v) => v.toFixed(1)))}`); }
  Date.now = real; Math.random = rnd; console.log(`${n} bots put into trees got down, the last after ${longest.toFixed(1)} s`);
}
console.log('leaf assist ok');
process.exit(0);
