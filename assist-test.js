// Projectile assist: bodies are bigger for shots people fire, never for bots': `node assist-test.js`. Drives sim.js on its own clock.
import assert from 'node:assert/strict';
import level from './level.js';
import * as sim from './sim.js';
import * as S from './public/shared.js';
import { reachOf } from './public/reach.js';

let now = Date.now(); Date.now = () => now;
const floor = { min: [-60, -1, -60], max: [60, 0, 60], c: 0 }, L = 0.01;
const flat = (...walls) => ({ ...level, boxes: [floor, ...walls], pads: [], items: [], spawns: [[50, 0, 50], [-50, 0, 50]], levels: [] });
// Someone at the origin fires along -z. `by`: 'bot' makes a bot of them. Gives what the other one, with their feet at `at`, lost.
function shoot({ n = 0, by, gun = 'rail', at = [0, L, -10], d = [0, 0, -1], low = false, walls = [], from = [0, L, 0], also }) {
  const hits = [], heard = [], st = { bots: 0, assist: n };
  const g = sim.create(st, flat(...walls), { cast: (m) => heard.push(m), send: (id, m) => { if (m.t === 'hit') hits.push(m); } });
  const join = (name) => { const { id } = g.join(name, name); g.enter(id, false); return st.players[id]; };
  const me = join('Me'), foe = join('Foe'), third = also && join('Third'), l = Math.hypot(...d), w = S.WEAPONS[gun], spread = w.spread;
  me.p = [...from]; Object.assign(foe, { p: [...at], low, hp: 1000 }); if (third) Object.assign(third, { p: [...also], hp: 1000 });
  if (w.ammo) me.ammo[gun] = 9;
  me.bot = by === 'bot'; w.spread = 0; g.message(me.id, { t: 'fire', w: gun, d: d.map((x) => x / l) }); w.spread = spread; me.bot = false; // not a bot that thinks for itself
  for (let i = 0; i < 120; i++) { now += 1000 / 60; g.tick(1 / 60, now); }
  now += 9000;
  return { lost: 1000 - foe.hp, third: third && 1000 - third.hp, self: 100 - me.hp, hits, booms: heard.filter((m) => m.t === 'boom') };
}
S.setLevel(flat());
const HALF = S.HALF, beside = (m, z = -10) => [HALF + m, L, z]; // a shot down the middle passes them `m` metres wide
assert.equal(S.ASSIST * 10, 0.5, 'half a metre at 10');

{ // a beam: 0.3 m wide of the body
  const at = beside(0.3), full = S.WEAPONS.rail.damage;
  assert.equal(shoot({ at }).lost, 0, 'off, it misses'); const { lost, hits } = shoot({ at, n: 10 });
  assert.equal(lost, full, 'at 10 it hits'); assert(hits.every((h) => !h.h), 'and is no headshot');
  assert.equal(shoot({ at, n: 10, by: 'bot' }).lost, 0, "a bot's shot misses at 10");
  assert.equal(shoot({ at: beside(0.1 + 0.25 - 0.02), n: 5 }).lost, full, 'half as much at 5'); assert.equal(shoot({ at: beside(0.1 + 0.25 + 0.02), n: 5 }).lost, 0);
  assert.equal(shoot({ at: beside(0.62), n: 10 }).lost, 0, 'and no more than half a metre at 10');
  for (const n of [0, 10]) { // a headshot is one at any level, and a shot just over or beside the head is none
    const head = [-0.03, 1.57 + L - S.EYE - L, -10.18 + 0]; const aim = (dx, dy) => shoot({ n, d: [head[0] + dx, head[1] + dy, head[2]] });
    assert.equal(aim(0, 0).lost, full * 2, `headshot at ${n}`); assert.equal(aim(0, 0).hits[0].h, 1);
    const over = aim(0, 0.45); assert.equal(over.lost, n ? full : 0, `over the head at ${n}`); assert(over.hits.every((h) => !h.h));
  }
  // whoever is really in the line is hit, and their head counts, though the shot passes near someone on the way
  const two = { n: 10, at: beside(0.3, -5), also: [0.03, L, -10], d: [0, -0.003, -1] }, one = shoot({ ...two, gun: 'sniper' }); assert.equal(one.lost, 0); assert(one.third > 0, 'the one aimed at');
  const both = shoot(two); assert.equal(both.lost, full, 'the railgun goes through, so it hits both'); assert.equal(both.third, full * 2);
  // guns that already count a near miss count it from the bigger body
  for (const [gun, wide] of [['sniper', 0.9], ['shotgun', 0.3]]) {
    const near = (n, m, by) => shoot({ n, gun, by, at: beside(m) }).lost > 0;
    assert(near(0, wide - 0.05) && !near(0, wide + 0.4), `${gun} at 0`); assert(near(10, wide + 0.4) && !near(10, wide + 0.6) && !near(10, wide + 0.4, 'bot'), `${gun} at 10`);
  }
}
{ // walls: one between, one they stand behind the corner of, one they crouch behind
  const wall = (x0, x1, h, z = -8) => ({ min: [x0, 0, z - 0.3], max: [x1, h, z], c: 0 });
  const past = { at: beside(0.3, -10), n: 10 };
  for (const gun of ['rail', 'sniper', 'rocket', 'plasma']) {
    assert(shoot({ ...past, gun }).lost > 0, `${gun}, nothing in the way`);
    // a blast has always reached people through a wall, so for a rocket this compares with the assist off
    const through = (n) => shoot({ ...past, n, gun, walls: [wall(-5, 5, 4)] }).lost;
    assert.equal(through(10), through(0), `${gun} through a wall`); if (gun !== 'rocket') assert.equal(through(10), 0);
    // the shot goes by the end of the wall they are wholly behind, near enough to them, and there is a wall beside them too
    assert.equal(shoot({ ...past, gun, walls: [wall(0.2, 5, 4), { min: [0.2, 0, -14], max: [0.3, 4, -8], c: 0 }] }).lost, 0, `${gun} round a wall`);
  }
  const low = { low: true, at: [0, L, -8.8], d: [0, -0.02, -1], n: 10 };
  assert(shoot(low).lost > 0, 'just over someone crouched in the open'); assert.equal(shoot({ ...low, walls: [wall(-5, 5, 1.15)] }).lost, 0, 'crouched behind a wall');
}
{ // rockets and other things that fly: 0.3 m wide of the body they go by and burst far behind it
  for (const gun of ['rocket', 'plasma', 'gravity']) {
    const size = S.WEAPONS[gun].size ?? 0, at = beside(size + 0.3), near = (r) => Math.abs((r.booms[0]?.p[2] ?? -99) + 10) < 1.2 + size;
    assert(!near(shoot({ gun, at })), `${gun} off`); assert(near(shoot({ gun, at, n: 10 })), `${gun} at 10`); assert(!near(shoot({ gun, at, n: 10, by: 'bot' })), `${gun}, a bot's`);
  }
  const direct = (n) => shoot({ gun: 'rocket', n }).lost; assert(Math.abs(direct(0) - direct(10)) <= 1 && direct(0) > 90, 'a direct hit does what it did');
  assert.equal(shoot({ gun: 'rocket', n: 10, at: [0.7, L, 0.9] }).booms.length, 0, 'it does not burst on someone just behind you');
}
{ // blasts: a rocket at the foot of a wall, its blast ending just short of them
  const { radius } = S.WEAPONS.rocket, back = { min: [-9, 0, -10.5], max: [9, 6, -10], c: 0 };
  const near = (n, by, extra = {}) => shoot({ gun: 'rocket', n, by, at: [HALF + radius + 0.2, L, -9.95], d: [0, -0.1, -1], walls: [back], ...extra });
  assert.equal(near(0).lost, 0, 'out of its reach'); assert(near(10).lost > 0, 'caught at 10'); assert.equal(near(10, 'bot').lost, 0, "not by a bot's");
  assert.equal(near(10).booms[0].r, radius, 'the blast is no bigger'); assert.equal(near(10, null, { at: [HALF + radius + 0.7, L, -9.95] }).lost, 0);
  assert.equal(near(10, null, { walls: [back, { min: [2, 0, -12], max: [2.3, 6, -6], c: 0 }] }).lost, 0, 'not through a wall');
  const own = (n) => shoot({ gun: 'rocket', n, at: [40, L, 40], d: [0, -1, -0.6] }).self; assert(own(0) > 0); assert.equal(own(10), own(0), 'your own rocket hurts you no more');
  const pulse = (n, by, m = 0.2) => shoot({ gun: 'pulse', n, by, at: beside(S.WEAPONS.pulse.radius + m, 0) }).lost; assert.equal(pulse(0), 0); assert(pulse(10) > 0); assert.equal(pulse(10, 'bot'), 0);
}
{ // the cone, and its crosshair, which must say the same
  const w = S.WEAPONS.cone, at = [HALF + 8 * Math.tan(w.angle) + 0.3, L, -8], says = (n, p) => !!reachOf([0, S.EYE + L, 0], [0, 0, -1], w, [{ p }], n * S.ASSIST, () => 500)?.ok;
  for (const p of [at, [0, L, -(w.range + HALF + 0.3)]]) {
    const hit = (n, by) => shoot({ gun: 'cone', n, by, at: p }).lost > 0;
    assert(!hit(0) && hit(10) && !hit(10, 'bot'), `cone at ${p}`); assert(!says(0, p) && says(10, p), `its crosshair at ${p}`);
  }
}
{ // the dash beam's wings, which reach furthest at the end of the dash, their tips `bow` metres behind the middle
  const w = S.WEAPONS.dash, tip = (n, m, by, walls) => shoot({ gun: 'dash', n, by, at: [HALF + 0.25 + w.wing + m, L, -w.range + w.bow], walls }).lost;
  assert(tip(0, -0.1) > 0 && tip(0, 0.3) === 0, 'as before at 0'); assert(tip(10, 0.3) > 0 && tip(10, 0.6) === 0, 'half a metre more at 10'); assert.equal(tip(10, 0.3, 'bot'), 0);
  assert.equal(tip(10, 0.3, null, [{ min: [2, 0, -20], max: [2.3, 6, -1], c: 0 }]), 0, 'not through a wall');
}
console.log('projectile assist ok');
