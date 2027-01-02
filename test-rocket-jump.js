// @scry.entry
// id: code.arena-rocket-jump-cost-test~ec5999d0
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:rocket-jump", "rocket-jump", "topic:self-damage", "self-damage", "topic:testing", "testing"]
// summary: >
//   Checks what people's own rockets cost them in ArenaCraft: half when they aimed down as they fired, all of it when they fired ahead into a wall, at
//   every splash damage setting, for bots as for people, and that the push, other people's damage and other guns are as they were. Fires real rockets
//   in a room without a server. Also: test-rocket-jump.js, rocket-jump.js, selfDown, splash setting, 45 degrees, own grenade.
// rationale: >
//   The cheaper rocket jump must not make a rocket caught by accident cheaper, and no setting may make either dearer.
// applies: changing self damage, the rocket's numbers or the angle that counts as aiming down
// seeded_questions:
//   - "What checks that a rocket jump costs half?"
//   - "arena rocket self damage test"
// @scry.entry.end
import assert from 'node:assert/strict';
import level from './level.js';
import * as sim from './sim.js';
import * as S from './public/shared.js';
import { DIALS, normal } from './public/dials.js';
import { DOWN, aimsDown, ownShare } from './public/rocket-jump.js';
import { gunFacts } from './public/guide.js';

process.env.FILL = '0'; let now = 1e12; Date.now = () => now;
// a floor, and a wall whose face is at z = -1
const flat = { ...level, levels: undefined, boxes: [{ min: [-100, -1, -100], max: [100, 0, 100], c: 0 }, { min: [-20, 0, -3], max: [20, 9, -1], c: 0 }], pads: [], items: [], spawns: [[0, 0, 5], [60, 0, 60]] };
const rad = (deg) => deg * Math.PI / 180;

// Somebody at `z` fires once at `pitch` degrees, ahead to the wall. What it costs them and a second person at `other`, and how hard it throws them.
// `old`: with the rocket as it was before rocket jumps were cheaper. `turn`: they look that far up again before it goes off.
function shot({ pitch, z = 40, y = 0.01, dials = {}, gun = 'rocket', bot = false, old = false, other = null, turn = null }) {
  const guns = { ...flat.weapons, rocket: { ...flat.weapons.rocket, ...(old ? { selfDown: undefined } : {}) } };
  const log = [], st = { bots: 0, dials: { ...normal(), ...dials } }, g = sim.create(st, { ...flat, weapons: guns }, { cast: (m) => log.push(m), send: (to, m) => log.push({ to, ...m }) });
  const join = (n) => { const { id } = g.join(n, `${n}-0123456789abcdef`); g.enter(id, false); return st.players[id]; }, me = join('Me'), foe = join('Foe');
  Object.assign(me, { p: [0, y, z], v: [0, 0, 0], yaw: 0, hp: 100, ammo: { [gun]: 9 }, bot }); Object.assign(foe, { p: other ?? [90, 0.01, 90], hp: 100 }); log.length = 0;
  g.message(me.id, { t: 'fire', w: gun, d: S.dir(0, rad(pitch)) }); if (turn !== null) me.pitch = rad(turn);
  const at = [...me.p]; for (let i = 0; i < 120 && !log.some((m) => m.t === 'boom'); i++) { me.p = [...at]; me.v = [0, 0, 0]; now += 1000 / 60; g.tick(1 / 60, now); }
  assert(log.some((m) => m.t === 'boom'), `it went off, at ${pitch}`);
  return { self: 100 - me.hp, foe: 100 - foe.hp, push: bot ? me.v : log.find((m) => m.t === 'push' && m.to === me.id)?.v };
}

{ // the test itself: from 45 degrees on, whatever the length, and never for a shot ahead or up
  assert.equal(DOWN, 45);
  for (const [deg, yes] of [[-90, true], [-60, true], [-45, true], [-44, false], [-20, false], [0, false], [45, false], [90, false]]) for (const yaw of [0, 1, 4]) for (const long of [0.6, 1, 50]) assert.equal(aimsDown(S.dir(yaw, rad(deg)).map((x) => x * long)), yes, `${deg} degrees`);
  assert.equal(ownShare(level.weapons.rocket, false), 0.4); assert.equal(ownShare(level.weapons.rocket, true), 0.2); assert.equal(ownShare({}, true), 0.4);
}
const rows = [], row = (name, o) => { const before = shot({ ...o, old: true }), after = shot(o); rows.push({ name, before: before.self, now: after.self }); return { before, after }; };
{ // down at the feet it costs half and throws as hard
  for (const pitch of [-90, -80, -70, -60, -50, -46]) { const { before, after } = row(`aiming ${-pitch} down`, { pitch }); assert(before.self > 20 && Math.abs(after.self - before.self / 2) <= 1, `${pitch}: ${before.self}, now ${after.self}`); assert(after.self <= 20); assert.deepEqual(after.push, before.push); }
  const { before, after } = row('off the floor by 1 m, 90 down', { pitch: -90, y: 1 }); assert(before.self < 35 && Math.abs(after.self - before.self / 2) <= 1, 'it fades with distance as it did');
}
{ // ahead into a wall, or at a floor further ahead, it costs what it did
  for (const [name, o] of [['ahead into a wall 0.6 m off', { pitch: 0, z: -0.4 }], ['ahead into a wall 2 m off', { pitch: 0, z: 1 }], ['20 down into that wall', { pitch: -20, z: 1 }], ['44 down at the floor', { pitch: -44 }], ['30 down at the floor', { pitch: -30 }]]) { const { before, after } = row(name, o); assert(before.self > 10, name); assert.deepEqual(after, before, name); }
  assert.equal(shot({ pitch: -90, turn: 0 }).self, shot({ pitch: -90 }).self, 'where they looked as they fired counts, not where they look after');
  assert.equal(shot({ pitch: 0, z: -0.4, turn: -90 }).self, shot({ pitch: 0, z: -0.4 }).self);
}
{ // no splash damage setting makes either dearer
  const feet = shot({ pitch: -90 }).self, wall = shot({ pitch: 0, z: -0.4 }).self;
  for (const splash of [DIALS.splash.min, 80, 150, DIALS.splash.max]) { const d = { dials: { splash } }, f = row(`splash ${splash}%, 90 down`, { pitch: -90, ...d }), w = row(`splash ${splash}%, into the wall`, { pitch: 0, z: -0.4, ...d }); assert(Math.abs(f.after.self - feet * Math.min(1, splash / 100)) <= 1 && f.after.self <= 20); assert(Math.abs(w.after.self - wall * Math.min(1, splash / 100)) <= 1); assert.equal(w.after.self, w.before.self); }
}
{ // bots too, and nobody else's damage, nor another gun's, has changed
  for (const o of [{ pitch: -90 }, { pitch: 0, z: -0.4 }]) assert.equal(shot({ ...o, bot: true }).self, shot(o).self, 'a bot');
  const beside = { pitch: -90, other: [1.5, 0.01, 40] }; assert(shot(beside).foe > 50); assert.equal(shot(beside).foe, shot({ ...beside, old: true }).foe);
  const nade = shot({ pitch: -90, gun: 'grenade' }).self; assert(nade > 40, `a grenade costs ${nade}`);
}
{ // the guide says both, for the rocket alone
  const own = (w) => gunFacts(w).facts.find(([k]) => k === 'To yourself')[1]; assert.match(own(level.weapons.rocket), /up to 40, or up to 20 if you aim down/); assert.equal(own(level.weapons.grenade), 'up to 48'); assert.equal(own(level.weapons.gravity), 'none');
}
console.table(rows); console.log('rocket jumps ok');
