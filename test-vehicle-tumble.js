// @scry.entry
// id: code.arena-vehicle-tumble-test~2ce01566
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:explosions", "explosions", "test"]
// summary: >
//   Checks how blasts turn and tip ArenaCraft's buggy and hover bike (public/tumble.js, cars.js): which way, for a hit on each side and corner, that the gravity gun does the
//   opposite, that they come back level, that the page of whoever drives and the server agree, and that everybody else is told how it leans. Also: test-vehicle-tumble.js.
// applies: changing tumble.js, changing blast() or jolt() in cars.js, changing what the server says about vehicles
// seeded_questions:
//   - "Which test covers a rocket that spins a buggy?"
//   - "test blast rotation vehicles"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import { knock, kick, raise } from './public/tumble.js';
import { create } from './sim.js';
import level from './level.js';

const real = Date.now; let now = real(); Date.now = () => now;
const yard = { ...level, id: 'yard', levels: undefined, pads: [], items: [], dummies: undefined, flyers: undefined, crates: undefined, belts: undefined, boxes: [{ min: [-150, -1, -150], max: [150, 0, 150], c: 0 }],
  spawns: [[0, 0, 60], [0, 0, -60]], vehicles: [{ kind: 'buggy', p: [0, 0.05, 0], yaw: 0 }, { kind: 'bike', p: [40, 0.05, 0], yaw: 0 }] };
S.checkLevel(yard); S.setLevel(yard);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), deg = (x) => x * 180 / Math.PI;

for (const [kind, K] of Object.entries(V.KINDS)) for (const yaw of [0, 2]) {
  const c = { kind, p: [3, 0, -5], v: [0, 0, 0], yaw }, hit = (x, y, z, push = 6) => knock(V.spot(c, [x, y, z]), c, K, push), side = K.wide + 0.3, end = K.long + 0.3, none = (x, what) => assert(Math.abs(x) < 1e-9, `${kind}: ${what}: ${x}`);
  // beside the front, seen from above it goes round away from the blast: right front, nose to the left (+), and so on round it
  for (const [x, z, way] of [[side, -K.long * 0.8, 1], [-side, -K.long * 0.8, -1], [side, K.long * 0.8, -1], [-side, K.long * 0.8, 1]]) { const w = hit(x, 0.5, z); assert(w[1] * way > 1, `${kind} turns ${w[1]} when hit at ${x}, ${z}`); assert(w[2] * x > 1, `${kind} does not tip away`); }
  for (const x of [side, -side]) for (const y of [0, K.high / 2]) { const w = hit(x, y, 0); none(w[1], 'hit in the middle of its side it turns'); none(w[0], 'and pitches'); assert(w[2] * x > 1, `${kind}: the side that is hit does not rise: ${w}`); }
  for (const [z, up] of [[-end, 1], [end, -1]]) { const w = hit(0, 0.2, z); none(w[1], 'hit in the middle of its end it turns'); none(w[2], 'and rolls'); assert(w[0] * up > 1, `${kind}: the end that is hit does not rise: ${w}`); }
  hit(0, K.high + 0.5, 0).forEach((x) => none(x, 'hit in the middle of its roof')); hit(0, K.high / 2, 0).forEach((x) => none(x, 'a blast inside it'));
  hit(side, 0.3, -1).forEach((x, i) => assert(Math.abs(x + hit(side, 0.3, -1, -6)[i]) < 1e-9, 'what pulls does not do the opposite'));
  hit(side, 0.3, -1, 0.95).forEach((x) => none(x, 'a shot of plasma shakes it')); assert(Math.abs(hit(side, 0.5, -1, 9)[1]) > Math.abs(hit(side, 0.5, -1, 3)[1]), 'a harder hit turns it no faster');
  hit(side, 0.3, -1, 500).forEach((x) => assert(Math.abs(x) <= 6, `${x} radians a second`));
}

{ // a whole turn of it: never further over than it can come back from, never in the ground, level again within a few seconds, also under a hail of blasts
  for (const [kind, K] of Object.entries(V.KINDS)) for (const hits of [1, 12]) {
    const c = { kind, p: [0, 0, 0], v: [0, 0, 0], yaw: 0 }; let most = 0, secs = 0, turned = 0;
    for (let i = 0; i < hits; i++) { V.jolt(c, [-4, 1, 0], knock([1.6, 0.3, -1.6], { ...c, p: [0, 0, 0], yaw: 0 }, K, 9)); for (let k = 0; k < 10; k++) { const was = c.yaw; V.drive(c, null, 1 / 125); turned += wrap(c.yaw - was); most = Math.max(most, ...c.reel.lean.map(Math.abs)); } }
    while (c.reel && secs < 10) { const was = c.yaw; V.drive(c, null, 1 / 125); secs += 1 / 125; turned += wrap(c.yaw - was); if (c.reel) most = Math.max(most, ...c.reel.lean.map(Math.abs)); }
    assert(secs < 4, `the ${kind} still rocks after ${secs} s`); assert(deg(most) > 12 && deg(most) < 64, `the ${kind} tips ${deg(most)} degrees`); assert(deg(turned) > 30, `the ${kind} turns ${deg(turned)} degrees`); assert([...c.p, c.yaw].every(Number.isFinite));
  }
  const K = V.KINDS.buggy; assert.equal(raise([0, 0], K, 0), 0); assert(raise([0, 0.5], K, 0) >= Math.sin(0.5) * 1.05, 'its wheels are in the ground'); assert.equal(raise([0, 0.5], K, 3), 0, 'lifted although it is in the air');
}
{ // driving on: the blast turns the buggy and not the way it goes, and the driver has it back within two seconds
  const c = { kind: 'buggy', p: [0, 0, 100], v: [0, 0, -25], yaw: 0 }, ahead = { f: 1, s: 0, jump: false, yaw: 0 }; V.jolt(c, [0, 0, 0], [0, 5, 0]); let most = 0, off = 0;
  for (let i = 0; i < 250; i++) { V.drive(c, ahead, 1 / 125); most = Math.max(most, Math.abs(wrap(c.yaw))); if (i < 25) off = Math.max(off, Math.atan2(Math.abs(c.v[0]), -c.v[2])); }
  assert(deg(most) > 35, `it turned only ${deg(most)} degrees`); assert(deg(off) < 20, `its way swung round by ${deg(off)} degrees at once`); assert(Math.abs(deg(wrap(c.yaw))) < 8 && c.v[2] < -15, `after two seconds it points ${deg(c.yaw)} and goes ${c.v}`);
}

function game() {
  const sent = [], st = { bots: 0, driving: true }, sim = create(st, yard, { cast: (m) => sent.push(m), send: (id, m) => sent.push({ ...m, to: id }) });
  const player = (name) => { const { id } = sim.join(name, `${name}-0123456789abcdef`); sim.enter(id, false); return st.players[id]; };
  const tick = (sec, each) => { for (let i = 0; i < Math.round(sec * 60); i++) { now += 1000 / 60; sim.tick(1 / 60, now); each?.(); } }, at = (p, x, z) => { p.p = [x, 0.01, z]; p.v = [0, 0, 0]; };
  return { st, sim, sent, player, tick, at, car: (i) => st.cars.list[i], row: (id) => sent.filter((m) => m.t === 's').at(-1).cars.find((c) => c[0] === id) };
}
{ // through the whole game, with each gun that throws things about: an empty one turns and tips, everybody is told, and then it stands still and level
  for (const [weapon, sign] of [['rocket', 1], ['gravity', -1], ['pulse', 1]]) for (const i of [0, 1]) {
    const g = game(), ann = g.player('Ann'), c = g.car(i), K = V.KINDS[c.kind], far = weapon === 'pulse' ? 1.2 : 8; g.at(ann, c.p[0] + K.wide + far, -K.long * 0.7); g.tick(0.5); assert.equal(g.row(i + 1).length, 11, 'it leans before anything has happened');
    ann.ammo = { gravity: 6, pulse: 10 }; ann.guns = undefined; const yaw = c.yaw; let turned = 0, was = yaw, lean = 0;
    g.sim.message(ann.id, { t: 'fire', w: weapon, d: [-1, -0.1, 0] });
    g.tick(5, () => { turned += wrap(c.yaw - was); was = c.yaw; const r = g.row(i + 1); if (r.length > 11) { assert.equal(r.length, 13); lean = Math.abs(r[12]) > Math.abs(lean) ? r[12] : lean; } });
    assert(turned * sign > 0.2, `${weapon}: the ${c.kind} turned ${deg(turned)} degrees`); assert(lean * sign > 0.15, `${weapon}: the ${c.kind} tipped ${deg(lean)} degrees`);
    assert(!c.reel && g.row(i + 1).length === 11, `${weapon}: the ${c.kind} never came to rest`);
  }
}
{ // somebody drives: their page is told, and what it makes of it is what the server makes of an empty one; the others see it lean
  const run = (driven) => {
    const g = game(), ann = g.player('Ann'), bob = g.player('Bob'), c = g.car(0); g.at(bob, 9, -1.5); let mine = null, lean = 0;
    if (driven) { g.at(ann, -2, 0); g.sim.message(ann.id, { t: 'ride' }); assert(ann.car); mine = structuredClone(g.sent.findLast((m) => m.t === 'on')); mine = { kind: 'buggy', p: mine.p, v: mine.v, yaw: mine.yaw, fuel: 1, reel: mine.r }; } else g.at(ann, -60, 60);
    g.tick(0.5); const from = g.sent.length; let heard = from; g.sim.message(bob.id, { t: 'fire', w: 'rocket', d: [-1, -0.1, 0] });
    g.tick(2.5, () => {
      for (; heard < g.sent.length; heard++) { const m = g.sent[heard]; if (m.t === 'jolt') { assert.equal(m.to, ann.id); assert.equal(m.w.length, 3); V.jolt(mine, m.v, m.w); } }
      if (mine) { for (let k = 0; k < 2; k++) V.drive(mine, null, 1 / 120); g.sim.message(ann.id, { t: 'd', e: ann.epoch, p: mine.p, v: mine.v, h: mine.yaw, yaw: 0, pitch: 0 }); }
      lean = Math.max(lean, g.row(1)[12] ?? 0);
    });
    if (mine) assert(!mine.reel); return { yaw: c.yaw, lean, p: c.p };
  };
  const empty = run(false), driven = run(true); assert(Math.abs(empty.yaw) > 0.3 && empty.lean > 0.3, JSON.stringify([empty, driven]));
  assert(Math.abs(empty.yaw - driven.yaw) < 0.05, `turned ${deg(empty.yaw)} degrees empty and ${deg(driven.yaw)} driven`); assert(Math.abs(empty.lean - driven.lean) < 0.05, `tipped ${deg(empty.lean)} and ${deg(driven.lean)}`); assert(Math.hypot(...empty.p.map((x, i) => x - driven.p[i])) < 0.3, `${empty.p} and ${driven.p}`);
  console.log(`vehicle tumble ok: a rocket beside its front turns a buggy ${Math.round(deg(empty.yaw))} degrees and tips it ${Math.round(deg(empty.lean))}`);
}
{ // saved and loaded in the middle of it, as when new code comes; and one that is wrecked comes back level
  const g = game(), c = g.car(0); kick(c, [1, 3, 2]); g.tick(0.1); const st = JSON.parse(JSON.stringify(g.st)); assert(st.cars.list[0].reel.lean[1] > 0); const again = create(st, yard, { cast() {}, send() {} }); now += 17; again.tick(1 / 60, now); assert(st.cars.list[0].yaw > c.yaw);
  delete st.cars.list[1].reel; again.tick(1 / 60, now += 17); // saved before there was any of this
  c.hp = 1; const bob = g.player('Bob'); g.at(bob, 9, 0); kick(c, [1, 3, 2]); g.sim.message(bob.id, { t: 'fire', w: 'rocket', d: [-1, -0.05, 0] }); g.tick(0.6); assert(c.back, 'not wrecked'); g.at(bob, 90, 90); g.tick(21); assert(!c.back && !c.reel && c.yaw === 0);
}
Date.now = real;
