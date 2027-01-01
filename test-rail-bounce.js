// @scry.entry
// id: code.arena-rail-bounce-test~bf117752
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:railgun", "railgun", "topic:bounce", "bounce"]
// summary: >
//   Checks ArenaCraft's Railgun: one shot hits everybody on its line, once each and for the usual damage; it bounces twice, as steep as it came, off walls,
//   floors, slopes and vehicles; it never hurts the shooter; bots' shots do the same; no other gun does. Also: pierce test, ricochet test, test-rail-bounce.js.
// applies: changing rail-bounce.js, the Railgun's shot in sim.js or its numbers in level.js
// seeded_questions:
//   - "What checks that the Railgun goes through people and bounces?"
//   - "railgun bounce test"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { facing, mirror, trace } from './rail-bounce.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const near = (a, b, e, why) => assert(a.every((x, i) => Math.abs(x - b[i]) < e), `${why}: ${a} and not ${b}`);
const box = (min, max) => ({ min, max, c: 0 }), floor = box([-90, -1, -90], [90, 0, 90]);
const room = (...boxes) => ({ ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [floor, ...boxes], pads: [], items: [], crates: [], belts: [], vehicles: [], weapons: { ...level.weapons, rail: RAIL }, spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] });
function match(l, names, st = { bots: 0 }) {
  const said = [], told = [], game = create(st, l, { send: (id, m) => told.push({ id, ...m }), cast: (m) => said.push(m) });
  const all = names.map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); return st.players[id]; });
  const put = (p, at, more = {}) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], low: false, dead: false, hp: 100, ready: 0, cool: {} }, more);
  const fire = (p, d, w = 'rail') => { now += 5000; p.ready = 0; for (const o of all) o.hist = []; said.length = told.length = 0; const l2 = Math.hypot(...d); game.message(p.id, { t: 'fire', w, d: d.map((x) => x / l2) }); return said.find((m) => m.t === 'rail'); };
  return { st, game, all, put, fire, said, told };
}
const PLAIN = level.weapons.rail, ON = { pierce: true, bounces: 2, reach: 500 }; let RAIL = { ...PLAIN, ...ON };
assert(!PLAIN.pierce && !PLAIN.bounces && !PLAIN.reach, 'off unless a room turns it on');
{ // as it comes: the first body or wall ends it, as with each part of the setting on its own
  const row = (more) => { RAIL = { ...PLAIN, ...more }; const t = match(room(box([-20, 0, -21], [20, 9, -20])), ['A', 'B', 'C']), [a, b, c] = t.all; t.put(a, [0, 0.01, 0]); t.put(b, [0, 0.01, -10], { hp: 300 }); t.put(c, [0, 0.01, -14], { hp: 300 });
    const one = t.fire(a, [0, -0.04, -1]), lost = [300 - b.hp, 300 - c.hp]; t.put(b, [50, 0.01, 0]); t.put(c, [0, 0.01, 10], { hp: 300 }); const two = t.fire(a, [0, 0, -1]); return { lost, end: one.b[2], way: one.way?.length ?? 0, bounced: two.way?.length ?? 0, behind: 300 - c.hp, wall: two.b[2] }; };
  const off = row({}); assert.deepEqual([off.lost, off.way, off.bounced, off.behind], [[90, 0], 0, 0, 0]); near([off.end, off.wall], [-9.5, -20], 0.02, 'ends at the body, and at the wall');
  const through = row({ pierce: true, bounces: 0, reach: 500 }); assert.deepEqual([through.lost, through.way, through.bounced, through.behind], [[90, 90], 0, 0, 0]); near([through.end], [-20], 0.02, 'through both, and the wall ends it');
  const back = row({ bounces: 2, reach: 500 }); assert.deepEqual([back.lost, back.way], [[90, 0], 0]); near([back.end], [-9.5], 0.02, 'the first body ends it'); assert(back.bounced === 1 && back.behind > 0, 'off the wall, and then the first body ends it');
  RAIL = { ...PLAIN, ...ON };
}

{ // through everyone in a row, the usual damage for each, and a head counts double as before
  const t = match(room(), ['A', 'B', 'C', 'D']), [a, b, c, d] = t.all;
  t.put(a, [0, 0.01, 0]); t.put(b, [0, 0.01, -10], { hp: 300 }); t.put(c, [0, 0.01, -14], { hp: 300 }); t.put(d, [3, 0.01, -12], { hp: 300 });
  t.fire(a, [0, -0.04, -1]); assert.deepEqual([b.hp, c.hp, d.hp, a.hp], [210, 210, 300, 100]); assert.deepEqual(t.told.filter((m) => m.t === 'hit').map((m) => m.n), [90, 90]);
  t.put(b, [0, 0.01, -10], { hp: 300 }); t.put(c, [0, 0.01, -14], { hp: 300 }); t.fire(a, [0, 0, -1]); assert.deepEqual([b.hp, c.hp], [120, 120], 'two heads');
  // whoever dies does not stop it either
  t.put(b, [0, 0.01, -10], { hp: 10 }); t.put(c, [0, 0.01, -14], { hp: 10 }); t.fire(a, [0, -0.04, -1]); assert(b.dead && c.dead); assert.equal(a.frags, 2);
  // other guns still stop at the first
  t.put(b, [0, 0.01, -10], { hp: 1e4 }); t.put(c, [0, 0.01, -14], { hp: 1e4 }); a.ammo.sniper = 5; t.fire(a, [0, -0.04, -1], 'sniper'); assert(b.hp < 1e4 && c.hp === 1e4);
}
{ // off a wall, as steep as it came, and round a corner at somebody the shooter cannot see
  const t = match(room(box([-20, 0, -21], [20, 9, -20]), box([-3, 0, -10], [3, 9, 4])), ['A', 'B']), [a, b] = t.all; // a wall across, and one between the two
  t.put(a, [-10, 0.01, 0]); t.put(b, [9.6, 0.01, 0], { hp: 300 }); const y = 0.01 + S.EYE, d = [10, -0.3, -20];
  const m = t.fire(a, d); near(m.a, [-10, y, 0], 0.011, 'from the eye'); near(m.way[0], [0, y - 0.3, -20], 0.02, 'the wall');
  assert.equal(b.hp, 210, 'hit off the wall'); const out = m.way[1].map((x, i) => x - m.way[0][i]); near([out[0] / out[2]], [0.5], 0.01, 'the same angle');
}
{ // a wall straight ahead sends it back through the shooter, who is not hurt; somebody in front of them is hit once, not on both ways
  const t = match(room(box([-20, 0, -21], [20, 9, -20]), box([-20, 0, 20], [20, 9, 21])), ['A', 'B']), [a, b] = t.all;
  t.put(a, [0, 0.01, 0]); t.put(b, [0, 0.01, -10], { hp: 300 }); const m = t.fire(a, [0, -0.005, -1]);
  assert.equal(a.hp, 100); assert(!t.told.some((x) => x.t === 'ouch' && x.id === a.id)); assert.equal(t.told.filter((x) => x.t === 'hit').length, 1); assert(b.hp < 300);
  assert.equal(m.way.length, 2, 'two bounces'); near([m.way[0][2], m.way[1][2], m.b[2]], [-20, 20, -20], 0.02, 'there, back and there again, and no further');
  // somebody behind the shooter is hit on the way back
  t.put(b, [0, 0.01, 10], { hp: 300 }); t.fire(a, [0, -0.005, -1]); assert(b.hp < 300, 'behind them'); assert.equal(a.hp, 100);
}
{ // off the floor, and 500 m in all
  const t = match(room(), ['A']), [a] = t.all; t.put(a, [0, 0.01, 0]); const m = t.fire(a, [0, -1, -1]), y = 0.01 + S.EYE;
  near(m.way[0], [0, 0, -y], 0.02, 'the floor'); assert.equal(m.way.length, 1, 'nothing above it'); const far = [m.a, ...m.way, m.b].reduce((s, p, i, all) => (i ? s + Math.hypot(...p.map((x, k) => x - all[i - 1][k])) : 0), 0); near([far], [500], 0.1, 'metres');
  assert.equal(t.fire(a, [0, 1, -1]).way, undefined, 'into the sky it is one line');
}
{ // off a vehicle, which takes the damage, from any side however it stands
  for (const yaw of [0, 0.5, 2, 4]) {
    const l = { ...room(), vehicles: [{ kind: 'buggy', p: [0, 0, -12], yaw }], vehiclesAlways: true }, t = match(l, ['A']), [a] = t.all; t.game.tick(1 / 60, now); const c = t.st.cars.list[0], hp = c.hp;
    t.put(a, [0, 0.01, 0]); const m = t.fire(a, [0.02, -0.07, -1]); assert.equal(hp - c.hp, RAIL.damage, `at yaw ${yaw}`); assert(m.way.length >= 1);
    const i = m.way[0].map((x, k) => x - m.a[k]), o = (m.way[1] ?? m.b).map((x, k) => x - m.way[0][k]), li = Math.hypot(...i), lo = Math.hypot(...o); assert(Math.abs(i[1] / li - o[1] / lo) < 0.02, 'level as it came, off an upright side');
  }
}
{ // the same rule for bots: whatever a bot fires is traced as above
  const t = match(room(box([-20, 0, -31], [20, 9, -30])), ['A', 'B'], { bots: 1 }); for (let i = 0; i < 30; i++) { now += 1000 / 60; t.game.tick(1 / 60, now); }
  const bot = Object.values(t.st.players).find((p) => p.bot), [a, b] = t.all; assert(bot); const shots = [];
  for (let k = 0; k < 3000 && (shots.length < 5 || !shots.some((s) => s.both)); k++) { // two in a row, far enough off for the railgun
    for (const [p, z] of [[a, -20], [b, -23]]) t.put(p, [0, 0.01, z], { hp: 1e5 }); Object.assign(bot, { p: [0, 0.01, 0], v: [0, 0, 0], ready: 0, hp: 100, dead: false }); t.said.length = 0; now += 1000 / 60; t.game.tick(1 / 60, now);
    const m = t.said.find((x) => x.t === 'rail' && x.w === 'rail' && x.by === bot.id); if (m) shots.push({ m, both: a.hp < 1e5 && b.hp < 1e5 });
  }
  assert(shots.length >= 5 && shots.every((s) => s.m.way?.length), 'bots’ shots bounce'); assert(shots.some((s) => s.both), 'and go through the first'); assert.equal(bot.hp, 100);
}
{ // on every level: a bounce never goes into what it bounced off, and comes off as steep as it went in
  let s = 7, n = 0, back = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, W = ON, none = () => ({ far: Infinity, c: null });
  for (const l of S.allLevels(level)) {
    S.setLevel(l); S.setCrates(0); let lost = 0, here = 0;
    for (let i = 0; i < 1500; i++) {
      const at = S.spawns[i % S.spawns.length], o = [at[0], at[1] + S.EYE, at[2]], a = rnd() * 6.3, up = (rnd() - 0.6) * 1.2, d = [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)];
      const { legs } = trace(o, d, W, [], () => null, none); assert(legs.length <= 3 && legs.reduce((x, g) => x + g.len, 0) <= 500.001);
      legs.forEach((g, k) => { if (!g.wall || S.rayWorld(g.o, g.d) >= 500) return; const f = facing(g.o, g.d, g.len); here++; if (!f) { lost++; return; }
        const r = mirror(g.d, f), dot = (u) => u.reduce((x, v, j) => x + v * f[j], 0); assert(Math.abs(dot(r) + dot(g.d)) < 1e-9); if (legs[k + 1]) { n++; if (legs[k + 1].len < 0.02) back++; } });
    }
    assert(lost < here * 0.005, `${l.name}: no side found ${lost} times of ${here}`);
  }
  assert(back < n * 0.01, `${back} of ${n} bounces went nowhere`); console.log(`${n} bounces on ${S.allLevels(level).length} levels, ${back} of them into a corner`);
}
{ // the room setting: off until the host turns it on, for the host alone to turn, and the same for everyone, with the insta-kill Railgun too
  for (const kit of ['normal', 'insta']) {
    RAIL = PLAIN; const t = match(room(box([-20, 0, -21], [20, 9, -20])), ['A', 'B', 'C'], { bots: 0, kit }), [a, b, c] = t.all; assert.deepEqual([t.st.dials.pierce, t.st.dials.bounces], [0, 0]);
    const row = (from = a) => { t.put(from, [0, 0.01, 0]); const two = t.all.filter((p) => p !== from); two.forEach((p, i) => t.put(p, [0, 0.01, -10 - 4 * i], { hp: 300 })); const m = t.fire(from, [0, -0.04, -1]); return [two.filter((p) => p.hp < 300 || p.dead).length, m.way?.length ?? 0]; };
    assert.deepEqual(row(), [1, 0], `${kit}: off`); t.game.message(b.id, { t: 'dials', set: { pierce: 1, bounces: 2 } }); assert.deepEqual(row(), [1, 0], 'not for a guest to change');
    t.game.message(a.id, { t: 'dials', set: { pierce: 1 } }); assert.deepEqual(row(), [2, 0], `${kit}: through`); t.game.message(a.id, { t: 'dials', set: { bounces: 2 } }); assert.deepEqual(row(), [2, 2], `${kit}: and off the wall and the floor`); assert.deepEqual(row(c), [2, 2], 'a guest’s too');
    t.game.message(a.id, { t: 'dials', set: { bounces: 1 } }); assert.deepEqual(row(), [2, 1]); t.game.message(a.id, { t: 'dials', set: { pierce: 0, bounces: 0 } }); assert.deepEqual(row(), [1, 0], 'off again'); assert.equal(t.game.level.weapons.rail.reach, undefined); assert.equal(a.hp, 100);
    for (const bad of [{ pierce: true }, { pierce: 2 }, { bounces: 3 }, { bounces: 0.5 }]) { t.game.message(a.id, { t: 'dials', set: bad }); assert.deepEqual([t.st.dials.pierce, t.st.dials.bounces], [0, 0]); }
  }
  RAIL = { ...PLAIN, ...ON };
}
S.setLevel(level);
const g = { ...level, levels: undefined }; for (const bad of [{ bounces: 9 }, { reach: 0 }, { kind: 'rocket', speed: 9, radius: 1 }]) assert.throws(() => S.checkLevel({ ...g, weapons: { ...level.weapons, rail: { ...RAIL, ...bad } } }), /goes through/);
console.log('railgun ok: through everyone, two bounces, 500 m');
