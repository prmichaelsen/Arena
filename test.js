// Checks the physics, then plays against a real server over the network.
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
S.checkLevel(level); S.setLevel(level);

const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 };
const body = (p) => ({ p: [...p], v: [0, 0, 0], ground: false });
const run = (e, input, sec, each) => { for (let i = 0; i < sec / DT; i++) { S.move(e, input, DT); each?.(e); } return e; };

for (const s of S.spawns) {
  const p = [s[0], s[1] + 0.05, s[2]];
  assert(!S.blocked(p), `spawn ${s} is inside a wall`);
  const e = run(body(p), idle, 1);
  assert(e.ground && Math.abs(e.p[1] - s[1]) < 0.1, `spawn ${s} is not on a floor: ${e.p}`);
}
for (const it of S.items) { // every pickup is in the open with a floor under it
  const e = run(body([it.p[0], it.p[1] + 0.05, it.p[2]]), idle, 0.5);
  assert(!S.blocked(e.p) && Math.abs(e.p[1] - it.p[1]) < 1.3, `pickup at ${it.p} cannot be reached: ${e.p}`);
}
{ // running speed and jump height
  const e = run(body([-28, 0.01, 27.5]), { ...idle, f: 1, yaw: -Math.PI / 2 }, 2);
  assert(Math.abs(Math.hypot(e.v[0], e.v[2]) - S.SPEED) < 0.3, `run speed ${e.v}`);
  let top = 0; run(run(body([-9, 0.01, 24]), idle, 0.5), { ...idle, jump: true }, 1.2, (x) => { top = Math.max(top, x.p[1]); });
  const want = S.JUMP ** 2 / 2 / S.GRAVITY; assert(Math.abs(top - want) < want * 0.15, `jump height ${top}, expected ${want}`); console.log(`jump ${top.toFixed(1)} m high`);
}
{ // running at the server's step length never leaves a flat floor
  const e = run(body([-28, 0.01, 27.5]), idle, 0.2);
  for (let i = 0; i < 120; i++) { S.move(e, { ...idle, f: 1, yaw: -Math.PI / 2 }, 1 / 60); assert(e.ground, 'lost footing on a flat floor'); }
}
{ // crouching: half speed, under low gaps, and no standing up into a ceiling
  const right = { ...idle, f: 1, yaw: -Math.PI / 2 }, sneak = { ...right, crouch: true };
  const slow = run(body([-28, 0.01, 27.5]), sneak, 1);
  assert(Math.abs(Math.hypot(slow.v[0], slow.v[2]) - S.SPEED * S.LOW_SPEED) < 0.3, `crouch speed ${slow.v}`);
  S.setLevel({ ...level, boxes: [...level.boxes, { min: [-20, 1.3, 26], max: [-14, 3, 29], c: 0 }] });
  const tallOne = run(body([-28, 0.01, 27.5]), right, 2); assert(tallOne.p[0] < -20, `walked under a low gap standing: ${tallOne.p}`);
  const e = run(body([-28, 0.01, 27.5]), sneak, 1.2); assert(e.p[0] > -19.5 && e.p[0] < -14.5, `not under the gap: ${e.p}`);
  run(e, idle, 0.5); assert(e.low && e.ground && !S.blocked(e.p, S.LOW), 'stood up into a ceiling');
  run(e, right, 2); assert(!e.low && e.p[0] > -13, `did not stand up again: ${e.p}`);
  S.setLevel(level);
}
{ // stairs lead to the balcony
  const e = run(body([-25, 0.01, 25]), { ...idle, f: 1 }, 2);
  assert(e.p[1] > 3.9, `stairs: ended at ${e.p}`);
}
S.pads.forEach((pad, i) => { // each pad throws you onto something, and not back onto a pad
  const e = body([pad.p[0], pad.p[1] + 0.05, pad.p[2]]); S.move(e, idle, DT);
  let t = 0; while (!e.ground && t < 4) { S.move(e, idle, DT); t += DT; }
  assert(e.ground && Math.hypot(e.p[0] - pad.p[0], e.p[2] - pad.p[2]) > 3, `pad ${i} ended at ${e.p}`);
  for (let k = 0; k < 8; k++) { // and still does when a direction is held all the way
    const h = body([pad.p[0], pad.p[1] + 0.05, pad.p[2]]); S.move(h, idle, DT);
    for (t = 0; !h.ground && t < 4; t += DT) S.move(h, { ...idle, f: 1, yaw: k * Math.PI / 4 }, DT);
    assert(h.ground && h.p[1] > e.p[1] - 0.1, `pad ${i} steered ${k * 45} degrees ended at ${h.p}`);
  }
});
{ // no pad goes from one high outpost to another; the low platforms are the way up
  const outpost = (p) => (p[1] < 3.9 || p[1] > 4.5 ? -1 : [[0, -72], [72, 0], [0, 72], [-72, 0]].findIndex(([x, z], i) => Math.abs(p[0] - x) < (i % 2 ? 7.4 : 13.4) && Math.abs(p[2] - z) < (i % 2 ? 13.4 : 7.4)));
  for (const pad of S.pads) {
    const from = outpost(pad.p); if (from < 0) continue;
    const ends = [-1, 0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
      const e = body([pad.p[0], pad.p[1] + 0.05, pad.p[2]]); S.move(e, idle, DT);
      for (let t = 0; !e.ground && t < 4; t += DT) S.move(e, k < 0 ? idle : { ...idle, f: 1, yaw: k * Math.PI / 4 }, DT);
      run(e, idle, 1.5); return e.ground ? outpost(e.p) : -1;
    });
    assert(ends.every((x) => x < 0 || x === from), `outpost ${from} pad ends on another outpost: ${ends}`);
  }
  for (let side = 0; side < 4; side++) for (const [x0, y, z0] of [[26, 0, -38], [64, -3, -59]]) { // both low corner platforms throw you up to the next outpost clockwise, however you steer
    let [x, z] = [x0, z0]; for (let i = 0; i < side; i++) [x, z] = [-z, x];
    assert(S.pads.some((p) => Math.hypot(p.p[0] - x, p.p[1] - y, p.p[2] - z) < 0.1), `no pad up from corner ${side}`);
    for (let k = -1; k < 8; k++) {
      const e = body([x, y + 0.05, z]); S.move(e, idle, DT);
      for (let t = 0; !e.ground && t < 4; t += DT) S.move(e, k < 0 ? idle : { ...idle, f: 1, yaw: k * Math.PI / 4 }, DT);
      run(e, idle, 1.5); assert(e.ground && outpost(e.p) === (side + 1) % 4, `corner ${side} pad at ${x},${z} steered ${k} ended at ${e.p}`);
    }
  }
  assert(!S.pads.some((p) => Math.hypot(p.p[0], p.p[2]) > 40 && (() => { const e = run(body([p.p[0], p.p[1] + 0.05, p.p[2]]), idle, 5); return e.p[1] > 5.5 && Math.hypot(e.p[0], e.p[2]) < 9; })()), 'an outer pad still goes to the tower');
}
for (let side = 0; side < 4; side++) { // the walk around the outside: every gap can be jumped at a run
  const at = (x, z) => { for (let i = 0; i < side; i++) [x, z] = [-z, x]; return [x, z]; };
  for (const [a, b] of [[[0, -28], [0, -38]], [[8, -39], [17, -43]], [[15, -43], [27, -43]], [[37.5, -40], [37.5, -28.5]], [[37.5, -30], [37.5, -18.5]], [[37.5, -20], [37.5, -8]]].map((g) => g.map((p) => at(...p)))) {
    const yaw = Math.atan2(a[0] - b[0], a[1] - b[1]), e = run(body([a[0], 0.01, a[1]]), idle, 0.1);
    const d = [-Math.sin(yaw), -Math.cos(yaw)];
    for (let t = 0; t < 2.5 && (e.p[0] - b[0]) * d[0] + (e.p[2] - b[1]) * d[1] < 0; t += DT) {
      const ahead = S.rayWorld([e.p[0] + d[0] * 0.3, e.p[1] + 0.5, e.p[2] + d[1] * 0.3], [0, -1, 0]);
      S.move(e, { ...idle, f: 1, yaw, jump: ahead > 5 }, DT);
    }
    assert(e.p[1] > -0.5, `gap ${a} to ${b} missed: ${e.p}`);
  }
}
{ // close platforms are walked between without jumping, at any speed and in both directions
  const walk = (a, b, slow) => {
    const yaw = Math.atan2(a[0] - b[0], a[2] - b[2]), e = run(body([a[0], a[1] + 0.01, a[2]]), idle, 0.2);
    let low = Infinity; const gone = () => Math.hypot(e.p[0] - a[0], e.p[2] - a[2]) < Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (let t = 0, k = 0; t < 12 && gone(); t += DT, k++) {
      S.move(e, { ...idle, f: 1, yaw }, DT);
      if (slow) { const v = Math.hypot(e.v[0], e.v[2]); if (v > slow) { e.v[0] *= slow / v; e.v[2] *= slow / v; } }
      assert(e.ground, `left the ground between ${a} and ${b} at ${e.p}`); low = Math.min(low, e.p[1]);
    }
    assert(Math.abs(e.p[1] - b[1]) < 0.05 && low > Math.min(a[1], b[1]) - 0.05, `walk ${a} to ${b} ended at ${e.p}`);
  };
  for (let side = 0; side < 4; side++) {
    const at = ([x, y, z]) => { for (let i = 0; i < side; i++) [x, z] = [-z, x]; return [x, y, z]; };
    for (const g of [[[-8, 0, -28], [-8, 0, -37]], [[9, 0, -43], [17, 0, -43]], [[17, 0, -43], [26, 0, -43]], [[37.5, 0, -38], [37.5, 0, -28.5]], [[37.5, 0, -28.5], [37.5, 0, -18.5]], [[37.5, 0, -18.5], [37.5, 0, -8]], [[-8, 0, -28], [-4, 0, -37]]]) {
      const [a, b] = g.map(at); for (const slow of [0, 3]) { walk(a, b, slow); walk(b, a, slow); }
    }
  }
  for (const s of [-1, 1]) { const a = [22 * s, 4, 0], b = [10 * s, 4.7, 0], c = [4 * s, 5.6, 0]; walk(a, b); walk(b, a); walk(b, c); walk(c, b); } // balcony, bridge, tower
  walk([-25, 4, 11], [-25, 0, 25]); // down the stairs
  // stopping half way, or heading for open space, still means falling
  const e = run(body([-8, 0.01, -29]), idle, 0.2); while (e.p[2] > -32.5) S.move(e, { ...idle, f: 1 }, DT);
  e.v = [0, 0, 0]; run(e, idle, 0.5); assert(e.p[1] < -1, `stood on nothing at ${e.p}`);
  const o = run(body([-8, 0.01, -48]), idle, 0.2); run(o, { ...idle, f: 1 }, 1.5); assert(o.p[1] < -1, `walked into space at ${o.p}`);
  const h = run(body([-13, 0.01, -10]), idle, 0.2); run(h, { ...idle, f: 1 }, 1); assert(h.p[1] < 0.1, `climbed cover ${h.p}`);
}
{ // nobody passes through a floor or ends up inside a box at silly speeds
  for (let k = 0; k < 200; k++) {
    const e = body([0, 0.01, 24]); e.v = [Math.random() * 120 - 60, Math.random() * 20, Math.random() * 120 - 60];
    run(e, { f: 1, s: 1, jump: true, yaw: Math.random() * 6 }, 2);
    assert(!S.blocked(e.p), `stuck at ${e.p}`);
  }
}
for (const l of S.allLevels(level).slice(1)) { // the other levels: every spawn, pickup and pad works
  S.setLevel(l); const b = l.name;
  for (const s of S.spawns) { const e = run(body([s[0], s[1] + 0.05, s[2]]), idle, 1); assert(e.ground && Math.abs(e.p[1] - s[1]) < 0.1, `${b}: spawn ${s} ended at ${e.p}`); }
  for (const it of S.items) { const e = run(body([it.p[0], it.p[1] + 0.05, it.p[2]]), idle, 0.5); assert(!S.blocked(e.p) && Math.abs(e.p[1] - it.p[1]) < 0.2, `${b}: pickup ${it.p} ended at ${e.p}`); }
  for (const pad of S.pads) {
    const e = body([pad.p[0], pad.p[1] + 0.05, pad.p[2]]); S.move(e, idle, DT); let t = 0; for (; !e.ground && t < 9; t += DT) S.move(e, idle, DT);
    assert(e.ground && Math.hypot(e.p[0] - pad.p[0], e.p[2] - pad.p[2]) > 3, `${b}: pad ${pad.p} ended at ${e.p}`); run(e, idle, 1); assert(e.ground, `${b}: pad ${pad.p} slid off`);
  }
  if (l.id === 'vantage') { // every part can be walked to, both ways, without jumping
    for (const s of [1, -1]) for (const path of [[[51, 0, 86.5], [18, 8, 87.5]], [[-51, 0, 86.5], [-18, 8, 87.5]], [[51, 0, 13.5], [84, 10, 13.5]], [[51, 0, -13.5], [84, 10, -13.5]], [[16, 8, 95], [54, 10, 95], [70, 11, 94], [90, 12, 94]], [[-16, 8, 95], [-54, 10, 95], [-70, 9, 96], [-90, 8, 96]],
      [[95, 10, 14], [96.5, 11, 40], [93.5, 11.5, 64], [95, 12, 86]], [[95, 10, -14], [96.5, 9, -36], [93.5, 8.5, -62], [95, 8, -86]], [[0, 8, 86], [0, 6, 61], [0, 6, 47], [0, 8, 15]], [[86, 10, 0], [54, 12, 0], [15, 8, 0]],
      [[-16.3, 8, 8.5], [3, 17, 8.5], [3, 17, 3]], [[80, 11.5, 99.5], [86, 12, 101.5], [99, 18, 101.5], [103, 18, 103]], [[-80, 8.4, 99.5], [-86, 8, 101.5], [-99, 14, 101.5], [-103, 14, 103]]]) for (const way of [path, [...path].reverse()]) {
      const e = run(body([way[0][0] * s, way[0][1] + 0.05, way[0][2] * s]), idle, 0.3);
      for (const q of way.slice(1)) {
        const x = q[0] * s, z = q[2] * s; let t = 0;
        for (; t < 14 && Math.hypot(e.p[0] - x, e.p[2] - z) > 0.7; t += DT) S.move(e, { ...idle, f: 1, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, DT);
        assert(t < 14 && Math.abs(e.p[1] - q[1]) < 1.01, `vantage walk to ${q} (${s}) ended at ${e.p}`);
      }
    }
    assert(S.rayWorld([104, 19.6, 100], [-1, 0, 0]) > 200, 'a long shot reaches across vantage');
    // every way (stairs, and the steps into and out of each sunken court and pit) walks both ways without jumping
    for (const way of l.ways) for (const path of [way, [...way].reverse()]) {
      const e = run(body([path[0][0], path[0][1] + 0.05, path[0][2]]), idle, 0.3);
      for (const q of path.slice(1)) {
        let t = 0;
        for (; t < 14 && Math.hypot(e.p[0] - q[0], e.p[2] - q[2]) > 0.7; t += DT) { S.move(e, { ...idle, f: 1, yaw: Math.atan2(e.p[0] - q[0], e.p[2] - q[2]) }, DT); assert(e.p[1] > -6.1, `fell through the ground at ${e.p}`); }
        assert(t < 14 && Math.abs(e.p[1] - q[1]) < 1.01, `vantage way to ${q} ended at ${e.p}`);
      }
    }
    for (const depth of [-3, -6]) assert(l.ways.some((w) => w.some((p) => p[1] === depth)), `no way to ${depth}`);
    // the ground has no gap: something is under every point of it
    for (let x = -136.7; x < 137; x += 1.9) for (let z = -136.7; z < 137; z += 1.9) assert(S.rayWorld([x, 0.5, z], [0, -1, 0]) < 6.6, `a gap in the ground at ${x}, ${z}`);
  }
  if (l.id === 'foundry') { // closed in, and the stairs work
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const e = run(body([31 * x, 0.51, 21.5 * z]), { ...idle, f: 1, yaw: x * Math.PI / 2 }, 1.2); assert(e.p[1] > 3.9, `foundry stairs ended at ${e.p}`); }
    for (let k = 0; k < 100; k++) { const e = run(body([0, 0.01, 14]), { ...idle, f: 1, jump: true, yaw: k }, 4); assert(e.p[1] > -0.1, `left the foundry at ${e.p}`); }
    // blasted from anywhere, in any direction, far harder than any gun can: still inside
    const floor = [...S.spawns, ...S.items.map((i) => i.p), [-30, 4, 21.5], [30, 4, -21.5], [-9, 5.5, 0], [9, 5.5, 0]];
    for (const s of floor) for (let k = 0; k < 24; k++) for (const up of [10, 25, 50]) {
      const e = body([s[0], s[1] + 0.05, s[2]]), out = k * Math.PI / 12; e.v = [Math.sin(out) * 60, up, Math.cos(out) * 60];
      for (let t = 0; t < 3; t += DT) {
        if (Math.abs(t - 0.4) < DT / 2) e.v = [Math.sin(out) * 60, up, Math.cos(out) * 60]; // and again in mid-air
        S.move(e, idle, DT);
        assert(Math.abs(e.p[0]) < 32 && Math.abs(e.p[2]) < 24 && e.p[1] > -0.1 && e.p[1] < 14, `blasted out of the foundry from ${s} to ${e.p}`);
      }
    }
  }
}
S.setLevel(level);
{ // the sniper: one in every Vantage nest, three on Sunder, and Gulch's own; one shot kills; wide, but never through walls; its own cooldown
  const all = S.allLevels(level), has = all.filter((l) => !['sandbox', 'vantage2', 'sirocco'].includes(l.id)).flatMap((l) => l.items.filter((i) => i.gun === 'sniper').map((i) => [l.id, ...i.p]));
  assert.deepEqual(has, [['vantage', 100.5, 18, 101], ['vantage', -100.5, 18, -101], ['vantage', -100.5, 14, 101], ['vantage', 100.5, 14, -101], ['sunder', -110, 22, -84], ['sunder', 24, 26, -74], ['sunder', 117, 26, -11], ...level.levels.find((l) => l.id === 'gulch').items.filter((i) => i.gun === 'sniper').map((i) => ['gulch', ...i.p])]);
  const real = Date.now; let now = real(); Date.now = () => now;
  const st = { level: 'vantage' }, sent = [], game = sim.create(st, level, { send() {}, cast: (m) => sent.push(m) });
  const [a, b] = ['a', 'b'].map((n) => { const { id } = game.join(n, n); game.enter(id); return st.players[id]; });
  const put = (p, at, low) => Object.assign(p, { p: [...at], v: [0, 0, 0], dead: false, hp: 150, low: !!low, hist: [] });
  const shot = (from, to, w = 'sniper', crouched) => { // from a's feet towards a point
    put(a, from); const d = [0, 1, 2].map((i) => to[i] - from[i] - (i === 1 ? S.EYE : 0));
    sent.length = 0; game.message(a.id, { t: 'fire', w, d, seen: 0 });
    return sent.some((m) => m.t === 'rail' || m.t === 'rocket');
  };
  const fresh = (at, low) => { put(b, at, low); a.ammo.sniper = 4; now += 20000; };
  const far = [-140, 60, -140], me = [140, 60, 140], level_ = 60 + S.EYE;
  fresh(far); shot(me, [-140, level_, -140]); assert(b.dead && b.hp < 0, 'a hit across the whole map did not kill at 150 health');
  const side = (m) => [-140 + m / Math.SQRT2, level_, -140 - m / Math.SQRT2]; // m metres to one side of the middle of them
  fresh(far); shot(me, side(1.2)); assert(b.dead, 'a near miss did not count');
  fresh(far); shot(me, side(2.2)); assert(!b.dead, 'a clear miss counted');
  fresh(far); shot(me, side(1.2), 'rail'); assert(!b.dead, 'the railgun became wide');
  fresh([103, 18, 98.25], true); shot([103, 18, 80], [103.9, 19.2, 98.25]); assert(!b.dead, 'hit someone crouched behind a nest wall');
  fresh([103, 18, 98.25]); shot([103, 18, 80], [103.9, 19.2, 98.25]); assert(b.dead, 'standing up over that wall should be hit');
  fresh([0, 0, 104]); shot([0, 0, 118], [0, 1.2, 104]); assert(!b.dead, 'hit someone through the base wall');
  // the shotgun's pellets are fat: ten of them down one line, just beside someone, all count; further out, none do
  const gun = S.WEAPONS.shotgun, spread = gun.spread, beside = (m) => { fresh([0, 60, 0]); a.ammo.shotgun = 4; gun.spread = 0; shot([0, 60, 8], [S.HALF + m, 61, 0], 'shotgun'); gun.spread = spread; return 150 - b.hp; };
  assert.equal(beside(0.2), gun.damage * gun.pellets, 'a pellet just beside someone did not count'); assert.equal(beside(0.5), 0, 'a pellet well wide of someone counted');
  // cooldown, also after using another gun
  fresh(far); shot(me, [-140, level_, -140]); assert.equal(a.ammo.sniper, 3);
  put(b, far); now += 500; assert(!shot(me, [-140, level_, -140], 'rail'), 'no pause at all after a sniper shot');
  now += 400; assert(shot(me, [0, 90, 0], 'rail'), 'other guns should be ready soon after'); now += 1600;
  assert(!shot(me, [-140, level_, -140]) && !b.dead, 'fired again before cooling, after switching guns');
  now += 600; assert(shot(me, [-140, level_, -140]) && b.dead, 'should be ready after 3 s');
  // the railgun: a second shot is refused before 1 s and accepted after it; overdrive halves the wait
  const railAgain = (ms) => { now += 20000; assert(shot(me, [0, 90, 0], 'rail'), 'the first rail shot'); now += ms; return shot(me, [0, 90, 0], 'rail'); };
  assert(!railAgain(900), 'the railgun fired again before 1 s'); assert(railAgain(1000), 'the railgun was not ready after 1 s');
  const quick = (ms) => { a.has = { haste: now + 60000 }; const again = railAgain(ms); a.has = {}; return again; };
  assert(!quick(400), 'with overdrive, the railgun fired again before 0.5 s'); assert(quick(500), 'with overdrive, the railgun was not ready after 0.5 s');
  // people and bots pick it up
  now += 100000; a.ammo = {}; put(a, [100.5, 18, 101]); a.bot = true; put(b, far); game.tick(1 / 60, now); assert.equal(a.ammo.sniper, 8, 'a bot left the sniper');
  now += 100000; a.ammo = {}; a.bot = false; put(a, [100.5, 18, 101]); game.tick(1 / 60, now); assert.equal(a.ammo.sniper, 8);
  Date.now = real; S.setLevel(level);
  console.log('sniper ok');
}
console.log('physics ok');
{ // the cone you fire yourself starts with no heat from the server: it must still be drawn with real numbers
  const { cones } = await import('./public/cone.js'), THREE = await import('three'), c = cones(new THREE.Scene()), heard = [];
  c.fire(1, level.weapons.cone, [0, 0, -1], undefined, () => ({ set: (heat, show) => heard.push(heat, show), stop() {} }));
  c.frame(0.05, 1, () => ({ at: new THREE.Vector3() })); assert(heard.length && heard.every(Number.isFinite), `cone numbers: ${heard}`); c.clear();
  // its crosshair says "in reach" exactly as far as sim.js hurts, and says nothing of anyone behind a wall
  { const { reachOf } = await import('./public/reach.js'), g = level.weapons.cone, look = (z, x = 0, wall = 500) => reachOf([0, 1.6, 0], [0, 0, -1], g, [{ p: [x, 0, -z] }], 0, () => wall);
    assert(look(g.range).ok && look(g.range).who); assert(look(g.range + 1).who && !look(g.range + 1).ok, 'too far');
    assert.equal(look(8, 6), null, 'outside the ring'); assert(!look(10, 0, 5).who && look(10, 0, 5).ok, 'behind a wall: the wall is what it reads'); }
  { // that crosshair is the four-arc picture, as wide as the beam, with three looks and no ring drawn by the page
    const { reachSight } = await import('./public/reach.js'), made = [], node = () => { const e = { style: {}, kids: [], append(...k) { this.kids.push(...k); }, after() {}, remove() {} }; made.push(e); return e; }, cross = node(); made.length = 0;
    globalThis.document = { getElementById: (id) => id === 'cross' ? cross : null, createElement: node };
    const s = reachSight(), [el, arcs, ink, text] = made, look = (r) => { s.show(r, 187.4, '#2bffb0'); assert(!made.some((e) => e.style.border || e.style.borderRadius || e.style.boxShadow), 'a ring'); return [ink.style.background, arcs.style.opacity, arcs.style.filter.includes('#2bffb0'), text.textContent]; };
    assert.deepEqual(look({ far: 12, ok: true, who: false }), ['#2bffb0', 1, false, '12 m']); assert.deepEqual(look({ far: 9, ok: true, who: true }), ['#fff', 1, true, '9 m']);
    for (const [r, says] of [[{ far: 29.2, ok: false, who: false }, '30 m · too far'], [null, 'nothing in reach']]) assert.deepEqual(look(r), ['#ffb0a0', 0.5, false, says]);
    assert.equal(el.style.width, '374px'); assert.equal(el.style.height, '374px'); s.hide(); assert.equal(el.style.display, 'none'); delete globalThis.document;
    const png = fs.readFileSync(new URL('.' + ink.style.mask.match(/url\((.+?)\)/)[1], import.meta.url)); assert.equal(png.readUInt32BE(16), png.readUInt32BE(20), 'the picture is square'); }
  // its line on the ground is where it stops hurting, or at a wall, bends back at the sides, and is not drawn far below it
  const { outline, LINE } = await import('./public/cone.js'), w = level.weapons.cone, at = new Float32Array(LINE * 3), line = new Float32Array(LINE * 3), eye = new THREE.Vector3(0, 1.6, 0);
  const world = (wall, floor) => (o, d) => Math.min(d[1] < 0 ? (floor - o[1]) / d[1] : 500, d[2] < 0 ? (wall - o[2]) / d[2] : 500), end = (LINE - 5) / 2;
  const lay = (pitch, wall, floor) => { outline(eye, new THREE.Vector3(0, Math.sin(pitch), -Math.cos(pitch)), w, world(wall, floor), at, line); assert(at.every(Number.isFinite) && line.every(Number.isFinite)); return -at[end * 3 + 2]; };
  assert(Math.abs(lay(0, -99, 0) - w.range) < 0.1 && line[end * 3 + 2] === 1, 'the line is at its range'); assert(-at[2] < w.range * 0.6, 'its sides bend back'); assert(Math.abs(lay(0, -6, 0) - 6) < 0.1, 'the line stops at a wall');
  lay(0, -99, -20); assert.equal(line[end * 3 + 2], 0, 'no line far below'); for (const p of [-1.57, -0.8, 0.8, 1.57]) lay(p, -99, 0);
}
{ // the Guide in the menu has something true to say of every gun and power-up
  const { gunFacts, powerFacts } = await import('./public/guide.js');
  for (const w of Object.values(level.weapons)) { const { facts, table } = gunFacts(w), said = JSON.stringify([facts, table]); assert(w.how && facts.some(([k]) => k === 'Damage') && !/NaN|null,|undefined|Infinity/.test(said), `${w.name} in the guide: ${said}`); }
  for (const id in S.POWERS) assert(powerFacts(id).how, `${id} has no text in the guide`);
  assert(gunFacts(level.weapons.rocket).facts[0][1].startsWith('96 '), 'a direct rocket hit'); console.log('guide ok');
}
{ // the Range Beam: a cone that hurts more the longer it is kept firing, drains, and fires again before it is full
  const { create } = await import('./sim.js'), real = Date.now, w = level.weapons.cone; let now = real(), ticks = [];
  Date.now = () => now;
  try {
    const hits = [], st = { level: 'pocket', bots: 0 }, sim = create(st, level, { cast(m) { if (m.t === 'cone') ticks.push(m.k); }, send(id, m) { if (m.t === 'hit') hits.push(m.n); } });
    const join = (name) => { const { id } = sim.join(name, name); sim.enter(id, false); return st.players[id]; };
    const me = join('Me'), at = { ahead: [0, -8], beside: [2.2, -8], wide: [7, -8], behind: [0, 4], far: [0, -16.5] }, o = [-15, 0.01, 15];
    const ring = Object.fromEntries(Object.keys(at).map((k) => [k, join(k)])), others = Object.values(ring);
    const heal = () => { for (const e of others) { e.hp = 1e6; e.dead = false; } };
    const place = () => { me.p = [...o]; for (const k in at) ring[k].p = [o[0] + at[k][0], o[1], o[2] + at[k][1]]; heal(); };
    const hold = (ms) => { ticks = []; hits.length = 0; for (let t = 0; t < ms; t += 10) { now += 10; if (now >= me.ready) sim.message(me.id, { t: 'fire', w: 'cone', d: [0, 0, -1] }); } return ticks.length; };
    place(); assert.equal(hold(500), 0, 'not picked up yet'); me.ammo.cone = 1;
    hold(50); assert.deepEqual(others.map((e) => e.hp < 1e6), [true, true, false, false, false], 'hits ahead and a little to the side; not wide, behind or out of reach');
    assert.equal(me.hp, 100, 'never hurts whoever fires it');
    now += 9000; heal(); const first = hold(w.warm + 500); assert(first > 20, `kept up: ${first}`);
    assert(hits[0] === w.damage && Math.max(...hits) === w.damage * w.ramp && hits.every((n, i) => !i || n >= hits[i - 1]), `climbs: ${hits}`);
    now += 9000; heal(); hold(50); assert.equal(hits[0], w.damage, 'cold again after letting go');
    now += 9000; ring.ahead.hp = 100; const t0 = now; while (!ring.ahead.dead && now < t0 + 9000) { now += 10; if (now >= me.ready) sim.message(me.id, { t: 'fire', w: 'cone', d: [0, 0, -1] }); } const kill = now - t0; assert(kill > 1200 && kill < 2200, `kills in ${kill} ms`);
    heal(); hold(9000); hold(3000); assert(Math.abs(ticks.length - 3000 / (w.refill / w.burst)) <= 2 && Math.max(...ticks) < 0.2, `empty, it only sputters: ${ticks}`);
    now += 1500; assert(hold(400) >= 3, 'a part-filled bar fires at once');
    ring.ahead.p = [-10, 0.01, -14]; me.p = [-10, 0.01, -4]; heal(); now += 9000; hold(300); assert.equal(ring.ahead.hp, 1e6, 'not through a wall');
    for (const l of S.allLevels(level).filter((l) => !['sandbox', 'vantage', 'vantage2', 'gulch', 'sirocco', 'mirewood'].includes(l.id))) assert(!l.items.some((i) => i.gun === 'cone'), `cone on ${l.id}`);
    for (const p of [me, ...others]) p.away = 1; sim.tick(1 / 60, now); // bots use it, in bursts
    st.bots = 6; ticks = []; let frags = 0; for (let i = 0; i < 60 * 60; i++) { now += 1000 / 60; for (const b of Object.values(st.players)) if (i % 600 === 0) b.ammo.cone = 1; sim.tick(1 / 60, now); }
    assert(ticks.length > 50 && ticks.some((k) => k > 0.5), `bots fired it ${ticks.length} times`); console.log(`range beam ok: kills in ${kill} ms, bots fired it ${ticks.length} times`);
  } finally { Date.now = real; S.setLevel(level); }
}
{ // Seismic Pulse: hits all round, never whoever fires it, weaker further out, and nothing past its reach
  const { create } = await import('./sim.js'), real = Date.now, w = level.weapons.pulse; let now = real(), pulses = 0;
  Date.now = () => now;
  try {
    const shoves = new Map(), st = { level: 'pocket', bots: 0 }, sim = create(st, level, { cast(m) { if (m.t === 'pulse') pulses++; }, send(id, m) { if (m.t === 'push') shoves.set(id, m.v); } });
    const join = (name) => { const { id } = sim.join(name, name); sim.enter(id, false); return st.players[id]; };
    const me = join('Me'), at = { east: [3, 0], west: [-3, 0], north: [0, -3], south: [0, 3], edge: [0, 7.9], far: [9, 0] }, o = [0, 0.01, 12];
    const ring = Object.fromEntries(Object.keys(at).map((k) => [k, join(k)]));
    const place = () => { me.p = [...o]; for (const k in at) { ring[k].p = [o[0] + at[k][0], o[1], o[2] + at[k][1]]; ring[k].hp = 100; ring[k].dead = false; } };
    const go = () => sim.message(me.id, { t: 'fire', w: 'pulse', d: [0, 1, 0] });
    place(); go(); assert.equal(pulses, 0, 'cannot fire it before picking it up');
    me.ammo.pulse = w.ammo;
    place(); go(); assert.equal(pulses, 1); assert.equal(me.hp, 100, 'never hurts whoever fires it'); assert(!shoves.has(me.id), 'nor pushes them');
    const near = ['east', 'west', 'north', 'south'].map((k) => 100 - ring[k].hp); assert(near.every((n) => n === near[0] && n > 35), `the same all round: ${near}`);
    const edge = 100 - ring.edge.hp; assert(edge >= w.damage * 0.4 - 1 && edge < near[0], `weaker at the edge: ${edge}`); assert.equal(ring.far.hp, 100, 'out of reach');
    assert(shoves.get(ring.east.id)[0] > 5 && shoves.get(ring.west.id)[0] < -5, 'pushed away');
    go(); assert.equal(pulses, 1, 'cooling down'); now += w.reload; go(); assert.equal(pulses, 2, 'ready again'); assert.equal(me.ammo.pulse, w.ammo - 2);
    for (const l of S.allLevels(level).filter((l) => !['sandbox', 'vantage', 'vantage2', 'gulch', 'sirocco', 'mirewood'].includes(l.id))) assert(!l.items.some((i) => i.gun === 'pulse'), `pulse on ${l.id}`);
    for (const p of [me, ...Object.values(ring)]) p.away = 1; sim.tick(1 / 60, now); // bots use it without breaking anything
    st.bots = 6; let used = 0; for (let i = 0; i < 60 * 90; i++) { now += 1000 / 60; for (const b of Object.values(st.players)) if (i % 600 === 0) b.ammo.pulse = 8; const was = pulses; sim.tick(1 / 60, now); used += pulses - was; }
    assert(used > 5, `bots fired it ${used} times`); console.log(`seismic pulse ok: ${near[0]} at 3 m, ${edge} at the edge, bots fired it ${used} times`);
  } finally { Date.now = real; S.setLevel(level); }
}
{ // the plasma gun: drains while held, then keeps firing as fast as it refills, and never has to fill up first
  const { create } = await import('./sim.js'), real = Date.now, w = level.weapons.plasma; let now = real(), shots = 0;
  Date.now = () => now;
  try {
    const st = { level: 'foundry', bots: 0 }, sim = create(st, level, { cast(m) { if (m.t === 'rocket' && m.w === 'plasma') shots++; }, send() {} });
    const id = sim.join('Gunner', 'k').id; sim.enter(id, false); const p = st.players[id];
    const hold = (ms) => { shots = 0; for (let t = 0; t < ms; t += 10) { now += 10; if (now >= p.ready) sim.message(id, { t: 'fire', w: 'plasma', d: [0, 1, 0] }); } return shots; };
    assert.equal(hold(500), 0, 'not picked up yet');
    p.ammo.plasma = 1; const each = w.refill / w.burst;
    const first = hold(2000); assert(first >= 15, `full bar: ${first} shots in 2 s`);
    hold(8000); const slow = hold(4000); assert(Math.abs(slow - 4000 / each) <= 2, `drained: ${slow} shots in 4 s`); // only as fast as it refills, even for a page that fires early
    now += each * 5; const some = hold(500); assert(some >= 4, `a part refill fires at once: ${some}`);
    assert.equal(p.ammo.plasma, 1, 'never runs out');
    for (const l of S.allLevels(level).filter((l) => !['sandbox', 'vantage', 'vantage2', 'gulch', 'sirocco', 'mirewood'].includes(l.id))) assert(!l.items.some((i) => i.gun === 'plasma'), `plasma on ${l.id}`);
    const { charge, drain } = S; let c = null, t = 0; for (let i = 0; i < 40; i++) { t += w.reload; if (!charge(w, c, t).dry) c = drain(w, c, t); }
    assert(charge(w, c, t + each).dry === false && charge(w, c, t + each).left < 3, 'ready again after one shot of refill');
  } finally { Date.now = real; S.setLevel(level); }
  console.log('plasma gun ok');
}
{ // an automatic gun: fires a whole burst, then nothing until its bar is full; let go early and it refills
  const { create } = await import('./sim.js'), real = Date.now, w = level.weapons.rifle; let now = real(), shots = 0;
  Date.now = () => now;
  try {
    const st = { level: 'foundry', bots: 0 }, sim = create(st, level, { cast(m) { if (m.t === 'rail' && m.w === 'rifle') shots++; }, send() {} });
    const id = sim.join('Gunner', 'k').id; sim.enter(id, false); const p = st.players[id];
    const hold = (ms) => { shots = 0; for (let t = 0; t < ms; t += 10) { now += 10; if (now >= p.ready) sim.message(id, { t: 'fire', w: 'rifle', d: [0, 1, 0] }); } return shots; };
    assert.equal(hold(500), 0, 'cannot fire a rifle not picked up');
    p.ammo.rifle = 1;
    assert.equal(hold(w.burst * w.reload + 1500), w.burst, 'one burst, then it is empty');
    sim.message(id, { t: 'fire', w: 'rocket', d: [0, 1, 0] }); assert.equal(p.hold, 'rocket', 'other guns still work meanwhile');
    assert.equal(hold(500), 0, 'still filling up'); now += 1500; assert(hold(300) >= 2, 'fires again once full');
    assert(p.ammo.rifle === 1, 'never runs out'); now += 5000; hold(1500); now += 1300; assert(hold(2500) >= 24, 'refills after letting go early');
    p.ammo.rifle = 1; now += 5000; hold(3100);
    { // the longer a volley, the wider it sprays; letting go steadies it
      const off = [], st = { level: 'foundry', bots: 0 }, sim = create(st, level, { cast(m) { if (m.t === 'rail') { const v = m.b.map((x, i) => x - m.a[i]); off.push(Math.max(Math.abs(v[0]), Math.abs(v[2])) / v[1]); } }, send() {} });
      const id = sim.join('Sprayer', 's').id; sim.enter(id, false); const p = st.players[id]; p.ammo.rifle = 1;
      const volley = (n) => { for (let i = 0; i < n; i++) { now += w.reload; sim.message(id, { t: 'fire', w: 'rifle', d: [0, 1, 0] }); } };
      const early = [], late = [], again = [];
      for (let i = 0; i < 60; i++) {
        now += 9000; off.length = 0; volley(28); assert.equal(off.length, 28); early.push(off[0]); late.push(...off.slice(w.wild + 1));
        now += 700; off.length = 0; volley(1); again.push(off[0]);
      }
      const top = (a) => Math.max(...a), tight = w.spread * 1.1;
      assert(top(early) < tight && top(again) < tight, `steady at first, and again after a pause: ${top(early)} ${top(again)}`);
      assert(top(late) > w.spray * 0.85 && top(late) < w.spray * 1.15, `wide at the end: ${top(late)}`);
    }
    for (const l of S.allLevels(level).filter((l) => !['sandbox', 'vantage', 'vantage2', 'gulch', 'sirocco', 'mirewood'].includes(l.id))) assert(!l.items.some((i) => i.gun === 'rifle'), `rifle on ${l.id}`);
  } finally { Date.now = real; S.setLevel(level); }
  console.log('assault rifle ok');
}
{ // the originator asked for none of the four new guns on the maps that were there before them, and later for every gun on Vantage
  const old = [level, ...level.levels.filter((l) => ['Foundry', 'Moonshot', 'Pocket'].includes(l.name))], vantage = S.allLevels(level).find((l) => l.id === 'vantage');
  assert.equal(old.length, 4);
  const here = ['laser', 'dash']; // guns for the Sandbox and Vantage only, so far, but that Sirocco has the laser
  for (const l of [level, ...level.levels]) for (const i of l.items) assert(!here.includes(i.gun) || ['sandbox', 'vantage', 'vantage2', ...(i.gun === 'laser' ? ['sirocco'] : [])].includes(l.id), `${l.name} has ${i.gun}`);
  S.setLevel(vantage); // one of each on both halves, away from where people appear, and a walk from the way beside it takes you onto it
  for (const [k, from] of [['laser', [-10, 12.1, 8.5]], ['dash', [0, 6, 47]]]) {
    const at = vantage.items.filter((i) => i.gun === k).map((i) => i.p); assert.equal(at.length, 2, `Vantage needs two of ${k}`); assert.deepEqual(at[1], [-at[0][0], at[0][1], -at[0][2]], `${k} on both halves`);
    at.forEach((q, n) => {
      const s = n ? -1 : 1, e = run(body([from[0] * s, from[1] + 1, from[2] * s]), idle, 1); let t = 0;
      for (; t < 6 && Math.hypot(...q.map((x, i) => x - e.p[i])) > 1; t += DT) S.move(e, { ...idle, f: 1, yaw: Math.atan2(e.p[0] - q[0], e.p[2] - q[2]) }, DT);
      assert(t < 6, `the ${k} at ${q} cannot be walked to: ended at ${e.p}`); assert(vantage.spawns.every((x) => Math.hypot(...x.map((y, i) => y - q[i])) > 10), `${k} on a spawn`);
    });
  }
  S.setLevel(level);
  for (const [k, w] of Object.entries(S.WEAPONS)) if (w.ammo) assert(vantage.items.filter((i) => i.gun === k).length >= 2, `Vantage has too few of ${k}`);
  for (const l of old) for (const i of l.items) assert(!['rifle', 'plasma', 'pulse', 'cone'].includes(i.gun), `${l.name} has ${i.gun}`);
  console.log('no new gun on an old map ok');
}
{ // taking items: health from further off and from a jump, guns and power-ups only from close by, for players and bots
  const { create } = await import('./sim.js'), real = Date.now; let now = real(); Date.now = () => now;
  try {
    const things = [{ hp: 50 }, { gun: 'shotgun' }, { power: 'haste' }];
    const flat = { ...level, levels: undefined, id: 'flat', name: 'Flat', boxes: [{ min: [-200, -1, -200], max: [200, 0, 200], c: 0 }], pads: [], spawns: [[150, 0, 150]], noBots: true, items: things.map((it, i) => ({ ...it, p: [i * 40, 0, 0], wait: 1000 })) };
    const st = { level: 'flat', bots: 0 }, heard = [], sim = create(st, flat, { cast: (m) => heard.push(m), send() {} }), id = sim.join('Tester', 'k').id; sim.enter(id, false); const me = st.players[id];
    const took = (i, by, hp = 60, ms = 2000) => { now += ms; heard.length = 0; me.hp = hp; me.p = by.map((x, k) => x + flat.items[i].p[k]); sim.tick(1 / 60, now); return heard.some((m) => m.t === 'item' && m.i === i && m.by === id); };
    assert(took(0, [2, 0, 0]), 'health 2 m off'); assert.equal(me.hp, 110, 'a small health gives 50'); assert(!took(0, [2, 0, 0], 60, 500), 'taken again before it is back');
    assert(took(0, [0, 0, -S.HEALTH_REACH + 0.01]) && !took(0, [S.HEALTH_REACH + 0.01, 0, 0]), 'how far health reaches'); assert(took(0, [1.7, 0, 1.7]) && !took(0, [1.9, 0, 1.9]), 'and it is round');
    assert(!took(0, [2, 0, 0], 150), 'health taken at 150'); assert(took(0, [2, 0, 0], 140) && me.hp === 150, 'health goes past 150');
    for (const i of [1, 2]) { assert(!took(i, [2, 0, 0]), `item ${i} taken 2 m off`); assert(!took(i, [0, 2, 0]), `item ${i} taken from 2 m above`); assert(took(i, [1.4, 0, 0]), `item ${i} not taken 1.4 m off`); }
    me.bot = true; assert(took(0, [2, 0, 0]) && !took(1, [2, 0, 0]), 'a bot takes things from another distance'); me.bot = false;
    for (const l of S.allLevels(level)) for (const s of l.spawns) assert(!l.items.some((it) => it.hp && Math.hypot(s[0] - it.p[0], s[2] - it.p[2]) <= S.HEALTH_REACH + 0.25 && Math.abs(s[1] - it.p[1]) < 3), `${l.name}: whoever appears at ${s} takes a health at once`);
    for (const l of S.allLevels(level)) { // the top of a jump on each level, and nothing much above it
      flat.rules = l.rules; const s = { level: 'flat', bots: 0 }, got = [], g = create(s, flat, { cast: (m) => got.push(m), send() {} }), n = g.join('Jumper', 'j').id; g.enter(n, false); const j = s.players[n];
      const e = body([0, 1e-3, 0]); let top = 0; run(e, idle, 0.1); run(e, { ...idle, jump: true }, 0.05); run(e, idle, 3, () => { top = Math.max(top, e.p[1]); });
      const at = (y) => { now += 2000; got.length = 0; j.hp = 60; j.p = [2, y, 0]; g.tick(1 / 60, now); return got.some((m) => m.t === 'item' && m.i === 0); };
      assert(top > 2 && at(top), `${l.name}: a jump over health, ${top} m up, does not take it`); assert(!at(top + 0.6), `${l.name}: taken from above a jump`);
    }
    console.log(`taking items ok: health from ${S.HEALTH_REACH} m, the rest from ${S.ITEM_REACH} m`);
  } finally { Date.now = real; S.setLevel(level); }
}
{ // practice dummies: knocked about by every kind of hit, further the more they have taken, never killed, and back in place when left alone
  const { create } = await import('./sim.js'), real = Date.now; let now = real(); Date.now = () => now;
  try {
    const heard = [], st = { level: 'sandbox' }, sim = create(st, level, { cast: (m) => heard.push(m), send() {} });
    const id = sim.join('Tester', 'k').id; sim.enter(id, false); const me = st.players[id];
    const pass = (s, each) => { for (let i = 0; i < s * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); each?.(); } };
    pass(1); const all = Object.values(st.players).filter((p) => p.dummy), d = all[1], home = [...d.p], places = S.allLevels(level).find((l) => l.id === 'sandbox').dummies;
    assert.equal(all.length, places.length); assert(all.every((p, i) => Math.hypot(p.p[0] - places[i][0], p.p[2] - places[i][2]) < 0.1 && p.ground), 'standing in their places');
    const hit = (w) => { me.p = [d.p[0], 0.01, d.p[2] + 8]; me.ready = 0; me.cool = {}; if (S.WEAPONS[w].ammo) me.ammo[w] = 5; sim.message(id, { t: 'fire', w, d: [0, (d.p[1] + 1 - S.EYE) / 8, -1] }); };
    const flight = (w) => { const from = [...d.p]; let far = 0; hit(w); pass(3, () => { far = Math.max(far, Math.hypot(d.p[0] - from[0], d.p[1] - from[1], d.p[2] - from[2])); }); return far; };
    const first = flight('rail'); assert(first > 1.5, `the railgun moved it ${first} m`); assert(d.hp < 1e6, 'it counts the damage');
    pass(9); assert.equal(d.hp, 1e6, 'whole again'); assert(Math.hypot(d.p[0] - home[0], d.p[2] - home[2]) < 0.1, 'back in its place');
    for (let i = 0; i < 6; i++) { hit('rail'); pass(0.1); } pass(3); d.p = [...home]; d.v = [0, 0, 0]; pass(0.2); const later = flight('rail'); assert(later > first * 1.4, `no further when hurt: ${first} then ${later}`);
    pass(9); d.p = [0, 0.05, -66]; d.v = [0, 6, -20]; d.ground = false; pass(0.4); assert(d.v[2] > 3, `does not bounce off a wall: ${d.v}`);
    pass(9); d.p = [0, 5, 80]; d.v = [0, 0, 0]; pass(6); assert(Math.hypot(d.p[0] - home[0], d.p[2] - home[2]) < 0.1, 'over the wall, it comes back');
    for (const w of Object.keys(S.WEAPONS)) { pass(9); const was = d.hp; hit(w); pass(0.7); assert(d.hp < was, `${w} does nothing to a dummy`); }
    pass(9); d.p = [0, 0.05, 44]; const taken = heard.filter((m) => m.t === 'item').length; me.p = [30, 0.01, 60]; pass(1); assert.equal(heard.filter((m) => m.t === 'item').length, taken, 'a dummy took a gun');
    assert(!heard.some((m) => m.t === 'kill') && me.frags === 0, 'hitting a dummy scored');
    sim.message(id, { t: 'choose', id: 'foundry' }); pass(1); assert(!Object.values(st.players).some((p) => p.dummy), 'dummies on another level');
    console.log(`dummies ok: a railgun shot moves one ${first.toFixed(1)} m, ${later.toFixed(1)} m once hurt`);
  } finally { Date.now = real; S.setLevel(level); }
}
{ // flyers: they keep going round in the air, never shoot, die, score or count as bots, and are gone on another level
  const { create } = await import('./sim.js'), real = Date.now; let now = real(); Date.now = () => now;
  try {
    const heard = [], st = { level: 'sandbox' }, sim = create(st, level, { cast: (m) => heard.push(m), send() {} });
    const id = sim.join('Tester', 'k').id; sim.enter(id, false); const me = st.players[id];
    const pass = (s, each) => { for (let i = 0; i < s * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); each?.(); } };
    pass(1); const all = Object.values(st.players).filter((p) => p.flyer); assert.equal(all.length, 1, 'one flyer');
    let low = 99, high = 0, burnt = 0, n = 0; const been = all.map(() => new Set());
    pass(60, () => all.forEach((p, i) => { low = Math.min(low, p.p[1]); high = Math.max(high, p.p[1]); burnt += +p.thrust; n++; been[i].add(`${p.p[0] > 0}${p.p[2] > 33}`); }));
    assert(low > 1.5 && high < 9.5, `they fly between ${low} and ${high} m`); assert(been.every((b) => b.size === 4), 'all the way round'); assert(burnt / n > 0.1 && burnt / n < 0.95, `flames on ${burnt / n} of the time`);
    const f = all[0]; for (const w of ['rail', 'pulse']) { me.p = [f.p[0], f.p[1], f.p[2] + 4]; me.ready = 0; me.cool = {}; me.ammo[w] = 5; sim.message(id, { t: 'fire', w, d: [0, 0, -1] }); pass(0.5); }
    f.p = [0, 5, 90]; pass(15); assert(Math.abs(f.p[0]) < 30 && f.p[2] > 5 && f.p[2] < 60, `back on its way after being knocked out: ${f.p}`); assert(!f.dead && f.hp === 100, 'harmed');
    assert(!heard.some((m) => m.t === 'kill' || (['rail', 'rocket', 'cone', 'pulse'].includes(m.t) && m.by !== id)) && me.frags === 0, 'a flyer shot, died or scored');
    sim.message(id, { t: 'choose', id: 'foundry' }); pass(1); assert(!Object.values(st.players).some((p) => p.flyer), 'flyers on another level');
    console.log(`flyers ok: ${low.toFixed(1)} to ${high.toFixed(1)} m up, flames on ${Math.round(burnt / n * 100)}% of the time`);
  } finally { Date.now = real; S.setLevel(level); }
}
{ // wanderers: one for every gun and power-up, walking about in their own part of the Sandbox, never shooting, scoring, dying or counted as bots
  const { create } = await import('./sim.js'), real = Date.now; let now = real(); Date.now = () => now;
  try {
    const heard = [], hits = [], st = { level: 'sandbox', bots: 4 }, l = S.allLevels(level).find((x) => x.id === 'sandbox');
    const sim = create(st, level, { cast: (m) => heard.push(structuredClone(m)), send: (to, m) => { if (m.t === 'hit') hits.push(m); } });
    const id = sim.join('Tester', 'k').id; sim.enter(id, false); const me = st.players[id];
    const pass = (s, each) => { for (let i = 0; i < s * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); each?.(); } };
    const every = () => Object.values(st.players).filter((p) => p.wander), rows = () => new Map(heard.findLast((m) => m.t === 's').ps.map((r) => [r[0], r]));
    pass(1); const all = every(), of = (key) => all.find((p) => p.wander === key);
    assert.deepEqual(all.map((p) => p.wander).sort(), [...Object.keys(S.WEAPONS).map((k) => `gun:${k}`), ...Object.keys(S.POWERS).map((k) => `power:${k}`)].sort(), 'one for each');
    for (const [k, w] of Object.entries(S.WEAPONS)) { assert.equal(of(`gun:${k}`).name, w.name); assert.equal(rows().get(of(`gun:${k}`).id)[13], k, `${k} is not in its hands`); }
    for (const [i, k] of [[0, 'jetpack'], [1, 'haste'], [3, 'speed']]) for (const p of all) assert.equal(rows().get(p.id)[14][i] > 0, p.wander === `power:${k}`, `${k} on ${p.name}`);
    const been = new Map(all.map((p) => [p.id, new Set()])), last = new Map(all.map((p) => [p.id, [...p.p]])), gone = new Map(all.map((p) => [p.id, 0])); let high = 0, flames = 0, near = 0;
    const SECS = 90, items = heard.filter((m) => m.t === 'item').length;
    pass(SECS, () => { for (const p of all) {
      const a = p.wander.startsWith('gun') ? l.wanderers.guns : l.wanderers.powers, was = last.get(p.id);
      assert([0, 2].every((i) => p.p[i] > a.min[i] - 3 && p.p[i] < a.max[i] + 3), `${p.name} left its part: ${p.p}`); assert(p.p[1] > -0.1 && p.p[1] < 4, `${p.name} is at ${p.p}`);
      been.get(p.id).add(Math.floor(((p.yaw % 6.2832) + 6.2832) % 6.2832 / 1.5708)); gone.set(p.id, gone.get(p.id) + Math.hypot(p.p[0] - was[0], p.p[2] - was[2])); last.set(p.id, [...p.p]);
      if (p.wander === 'power:jetpack') { high = Math.max(high, p.p[1]); flames += +p.thrust; } else assert(p.p[1] < 0.1, `${p.name} is off the floor`);
      if (all.some((o) => o !== p && Math.hypot(o.p[0] - p.p[0], o.p[2] - p.p[2]) < 0.6)) near++;
    } });
    for (const p of all) { assert.equal(been.get(p.id).size, 4, `${p.name} was not seen from every side`); const v = gone.get(p.id) / SECS; assert(v > 2.5 && v < (p.wander === 'power:speed' ? 5 : 3.5), `${p.name} walks at ${v} m/s`); }
    assert(high > 1.2 && flames > 60, `the jetpack hops: ${high} m, ${flames} ticks of flames`); assert(near / (SECS * 60 * all.length) < 0.02, `they walk through each other: ${near}`);
    const shots = (m) => ['rail', 'rocket', 'cone', 'pulse', 'dash'].includes(m.t);
    assert(!heard.some(shots), 'a wanderer fired'); assert.equal(heard.filter((m) => m.t === 'item').length, items, 'a wanderer took something'); assert(!all.some((p) => p.charging), 'a wanderer is charging');
    assert.equal(Object.values(st.players).filter((p) => p.bot && !p.dummy && !p.flyer && !p.wander).length, 0, 'they stand in for bots');
    { // hit by every gun: it shows, it pushes, and nobody dies
      const p = of('gun:rail');
      for (const w of Object.keys(S.WEAPONS)) {
        p.p = [0, 0.01, -45]; p.v = [0, 0, 0]; pass(0.1); // away from the others, who might catch the shot
        const was = p.hp, n = hits.length; me.p = [p.p[0], p.p[1] + 0.01, p.p[2] + 5]; me.dash = null; me.ready = 0; me.cool = {}; me.hold = w; if (S.WEAPONS[w].ammo) me.ammo[w] = 5;
        sim.message(id, { t: 'fire', w, d: [0, (1 - S.EYE) / 5, -1] }); pass(0.4); assert(p.hp < was && hits.length > n && !p.dead, `${w} does nothing to ${p.name}`);
      }
      if (st.cars?.list.length) { // run over at full speed: thrown and hurt, not killed
        me.p = [0, 0.01, 60]; pass(1); const c = st.cars.list[0], was = p.hp; p.p = [0, 0.01, -45]; p.v = [0, 0, 0]; c.p = [0, 0.05, -39]; c.v = [0, 0, -25]; pass(0.6); assert(p.hp < was && !p.dead, `run over, it lost ${was - p.hp}`);
      }
      me.p = [0, 0.01, 60]; p.p = [0, 5, 90]; pass(40); const a = l.wanderers.guns; assert(p.p[0] > a.min[0] - 3 && p.p[2] < a.max[2] + 3 && p.hp === 1e6, `back at its walk, and whole: ${p.p}, ${p.hp}`);
    }
    assert(!heard.some((m) => m.t === 'kill') && me.frags === 0 && all.every((p) => !p.frags && !p.deaths), 'a wanderer died or scored');
    // bots asked for on this level do not count them, shoot at them on purpose or lose their number to them
    sim.message(id, { t: 'bots', n: 3 }); me.p = [0, 0.01, 60]; pass(10, () => { for (const b of Object.values(st.players)) if (b.ai.foe) assert(!st.players[b.ai.foe]?.wander, 'a bot aims at a wanderer'); });
    assert.equal(Object.values(st.players).filter((p) => p.bot && !p.dummy && !p.flyer && !p.wander).length, 3, 'three bots'); assert.equal(every().length, all.length);
    for (const x of S.allLevels(level)) if (x.id !== 'sandbox') assert(!x.wanderers, `${x.name} has wanderers`);
    now += 2000; sim.message(id, { t: 'choose', id: 'foundry' }); if (st.next) pass(6); pass(1); assert.equal(st.level, 'foundry'); assert.equal(every().length, 0, 'wanderers on another level');
    console.log(`wanderers ok: ${all.length} of them, the jetpack up to ${high.toFixed(1)} m`);
  } finally { Date.now = real; S.setLevel(level); }
}
{ // bots with the sniper: half hold the high place they found it in and shoot from there, half run up close, and both shoot slowly
  const { create } = await import('./sim.js'), real = Date.now, l = S.allLevels(level).find((x) => x.id === 'vantage'); let now = real(); Date.now = () => now;
  try {
    const shots = [], st = { level: l.id, bots: 6 }, sim = create(st, level, { cast(m) { if (m.t === 'rail' && m.w === 'sniper') { const p = st.players[m.by]; shots.push([now, p, len3(st.players[p.ai.foe].p, p.p)]); } }, send() {} });
    const len3 = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), bots = () => Object.values(st.players).filter((p) => p.bot), tick = () => { now += 1000 / 60; sim.tick(1 / 60, now); };
    for (let i = 0; i < 60 * 12; i++) tick();
    assert.equal(bots().length, 6);
    const nest = l.items.find((i) => i.gun === 'sniper').p; let up = 0, of = 0; const range = { true: 0, false: 0 }, last = new Map();
    // a dead bot is in neither half until it is back
    for (let i = 0; i < 60 * 3; i++) { for (const b of bots()) { if (!b.dead) b.hp = 1e6; b.ammo = { sniper: 1000 }; } tick(); }
    assert.equal(bots().filter((b) => b.holds).length, 3, 'not half and half');
    const b = bots().find((b) => b.holds); Object.assign(b, { p: [...nest], v: [0, 0, 0], ai: {}, dead: false }); shots.length = 0; // its shots so far were timed by what was just wiped
    // a minute, or up to three if chance has not yet brought both kinds of shot
    for (let i = 0; i < 60 * 60 || (i < 60 * 180 && !(range.true > 20 && range.false > 0)); i++) {
      // the sniper kills in one shot, and a bot shot dead has not walked off: here nobody can die, and nobody gets Overdrive, which halves the wait
      for (const o of bots()) { o.hp = 1e6; o.has = {}; o.ammo = { sniper: 1000 }; }
      tick(); if (i < 60 * 15) { of++; if (b.p[1] > nest[1] - 2) up++; }
      for (const [t, who, far] of shots.splice(0)) { range[who.holds] = Math.max(range[who.holds], far); if (last.has(who)) assert(t - last.get(who) >= 3900, `a bot fired the sniper again after ${t - last.get(who)} ms`); last.set(who, t); }
    }
    assert(up > of * 0.95, `the bot left its nest: up there ${up} of ${of}`);
    // knocked a few steps along its deck, with enemies in sight that hold their fire, it walks back and does not wander off
    for (const [x, z] of [[3.5, 0], [0, 4], [3, 3.5], [-2.8, 0]]) {
      Object.assign(b, { p: [nest[0] + x, nest[1] + 0.05, nest[2] + z], v: [0, 0, 0] }); b.ai.perch = [...nest]; b.ai.seen = now;
      let back = 0; for (let i = 0; i < 90; i++) { for (const o of bots()) { o.hp = 1e6; if (o !== b) o.ready = now + 1000; } tick(); if (Math.hypot(b.p[0] - nest[0], b.p[2] - nest[2]) < 2.5) back++; }
      assert(back > 45 && b.p[1] > nest[1] - 2, `knocked ${x},${z} off its perch it was back for ${back} of 90, and is at ${b.p}`);
    }
    shots.length = 0;
    assert(range.true > 20 && range.false > 0 && range.false < 18, `fired from ${range.true} m and ${range.false} m`);
    console.log(`bots with the sniper ok: from up to ${Math.round(range.true)} m holding, ${Math.round(range.false)} m running`);
  } finally { Date.now = real; S.setLevel(level); }
}
{ // harder bots hurt more: one runner dodging four bots, on a clock of our own so it takes no real time
  const { create } = await import('./sim.js'), real = Date.now, hurt = {}; let now = real();
  Date.now = () => now;
  try {
    for (const id of ['easy', 'normal', 'hard', 'brutal']) {
      const st = { skill: id }; let total = 0, me = 0, e = 0;
      const sim = create(st, level, { cast() {}, send(to, m) { if (to === me && m.t === 'spawn') e = m.e; } });
      me = sim.join('Runner', 'k').id; sim.enter(me, false);
      for (let i = 0; i < 60 * 120; i++) {
        now += 1000 / 60; const p = st.players[me];
        if (!p.dead) { const v = 8 * Math.sign(Math.sin(i / 50)); sim.message(me, { t: 'm', e, p: [v * Math.abs((i % 157) - 78) / 78, 0, 24], v: [v, 0, 0], yaw: 0, pitch: 0 }); }
        const before = p.hp; sim.tick(1 / 60, now); if (p.hp < before) total += before - p.hp; if (p.hp < 40 && !p.dead) p.hp = 100;
      }
      hurt[id] = Math.round(total / 2);
    }
  } finally { Date.now = real; S.setLevel(level); }
  console.log('damage a minute to a runner, by bot difficulty:', hurt);
  assert(hurt.easy < hurt.normal && hurt.normal < hurt.brutal && hurt.easy < hurt.hard, 'difficulty makes no difference');
}

// run a copy, so a game being played from this folder is left alone
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-test-'));
for (const f of [...fs.readdirSync(import.meta.dirname).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(import.meta.dirname, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(import.meta.dirname, 'node_modules'), path.join(dir, 'node_modules'));
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const PORT = +(process.env.TEST_PORT ?? 3911), start = (fill) => spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: fill }, stdio: ['ignore', 'pipe', 'inherit'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(10); } throw new Error(`timed out: ${what}`); };
async function client(name) {
  const c = { log: [], ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) };
  c.ws.on('message', (d) => { const m = JSON.parse(d); c.log.push(m); if (m.t === 's') c.snap = m; if (m.t === 'spawn') c.spawn = m; if (m.t === 'hi') c.id = m.id; });
  await new Promise((r, j) => { c.ws.on('open', r); c.ws.on('error', j); });
  c.say({ t: 'join', name, key: randomUUID() }); await until(() => c.spawn, 'spawn');
  c.stand = (p, low = 0) => c.say({ t: 'm', e: c.spawn.e, p, v: [0, 0, 0], yaw: 0, pitch: 0, c: low });
  c.row = (id) => c.snap?.ps.find((r) => r[0] === id);
  return c;
}
let srv = start(0);
try {
  await new Promise((r) => srv.stdout.once('data', r));
  const a = await client('Ann'), b = await client('<b>Bob</b>');
  a.stand([-9, 0, 24]); b.stand([9, 0, 24], 1); await until(() => b.row(b.id)?.[12] === 1, 'crouch is shown'); await wait(300);
  a.say({ t: 'fire', w: 'rail', d: [1, 0, 0] }); await wait(1100);
  assert.equal(b.row(b.id)[6], 100, 'a level shot passes over someone crouching');
  // others see the gun in your hands, and never one you do not have
  const hold = (w) => a.say({ t: 'm', e: a.spawn.e, p: [-9, 0, 24], v: [0, 0, 0], yaw: 0, pitch: 0, c: 0, w });
  hold('rail'); await until(() => b.row(a.id)?.[13] === 'rail', 'the gun held is shown');
  hold('shotgun'); await until(() => b.row(a.id)?.[13] === 'rocket', 'a gun not found yet is not shown');
  b.stand([9, 0, 24]); await wait(300);
  a.say({ t: 'fire', w: 'rail', d: [1, -0.03, 0] });
  await until(() => b.row(b.id)?.[6] === 10, 'rail takes 90 health');
  a.say({ t: 'fire', w: 'rail', d: [1, -0.03, 0] }); await wait(200);
  assert.equal(b.row(b.id)[6], 10, 'reload time is enforced');
  a.say({ t: 'fire', w: 'nonsense', d: [1, 0, 0] }); a.ws.send('garbage'); a.say(null); a.say({ t: 'm', e: 1, p: ['x'] });
  await wait(1000);
  a.say({ t: 'fire', w: 'rocket', d: [1, -0.01, 0] });
  const kill = await until(() => b.log.find((m) => m.t === 'kill'), 'rocket kill');
  assert(kill.by === a.id && kill.who === b.id);
  const first = b.spawn.e; await until(() => b.spawn.e > first, 'respawn');
  await until(() => a.row(a.id)[7] === 1, 'frag counted');
  const mine = a.spawn.e; a.stand([0, S.bounds.min[1] - 30, 0]);
  await until(() => a.log.find((m) => m.t === 'kill' && m.who === a.id && m.by === a.id), 'falls into space');
  await until(() => a.spawn.e > mine && a.row(a.id)[8] === 1, 'back after the fall');
  assert.equal(a.row(a.id)[7], 1, 'dying by your own hand costs no points');
  const who = a.log.filter((m) => m.t === 'who').at(-1);
  assert.equal(who.ps.find((p) => p.id === b.id).name, 'bBobb', 'names are cleaned');
  const bad = await fetch(`http://127.0.0.1:${PORT}/..%2fserver.js`); assert.equal(bad.status, 404, 'cannot read outside public');
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/three/build/three.module.js`)).status, 200);
  // pausing: gone from the arena, cannot be hurt, then back in the same place
  const spot = [9, 0, 24]; a.stand([-9, 0, 24]); b.stand(spot); await until(() => b.row(b.id)[1] === 9 && a.row(a.id)[1] === -9, 'in place');
  b.say({ t: 'pause', on: true }); await until(() => b.row(b.id)[9] === 1 && b.row(b.id)[10] === 1, 'paused');
  const hp = b.row(b.id)[6]; await wait(1000); a.say({ t: 'fire', w: 'rail', d: [1, -0.03, 0] }); b.stand([0, 0, 24]); await wait(300);
  assert.equal(b.row(b.id)[6], hp, 'cannot be hit while paused');
  b.say({ t: 'pause', on: false }); await until(() => b.row(b.id)[9] === 0, 'back');
  assert.deepEqual(b.row(b.id).slice(1, 4), spot, 'back in the same place');
  await wait(1000); a.say({ t: 'fire', w: 'rail', d: [1, -0.03, 0] }); await until(() => b.row(b.id)[6] === hp - 90, 'can be hit again');
  // headshots: twice the damage, following where the head really is
  const last = () => a.log.filter((m) => m.t === 'hit').at(-1), shoot = async (d) => { const n = a.log.filter((m) => m.t === 'hit').length; await wait(1050); a.say({ t: 'fire', w: 'rail', d }); await wait(250); return a.log.filter((m) => m.t === 'hit').length > n ? last() : null; };
  const fresh = async (low) => { await until(() => b.row(b.id)?.[6] === 100 && !b.row(b.id)[9], 'a fresh target'); b.stand(spot, low); await until(() => b.row(b.id)[1] === 9 && b.row(b.id)[12] === low, 'in place'); await wait(300); };
  const again = async () => { const e = b.spawn.e; b.stand([0, S.bounds.min[1] - 30, 0]); await until(() => b.spawn.e > e, 'back again'); };
  await again(); await fresh(0);
  let shot = await shoot([1, 0, -0.01]); assert(shot?.h === 1 && shot.n === 180, `level shot at the head: ${JSON.stringify(shot)}`);
  assert.equal(a.log.filter((m) => m.t === 'kill').at(-1).h, 1, 'the kill says it was a headshot');
  await until(() => b.row(b.id)[9] === 0, 'respawn after a headshot'); await fresh(0);
  shot = await shoot([1, -0.03, 0]); assert(shot?.h === 0 && shot.n === 90, `chest shot: ${JSON.stringify(shot)}`);
  await again(); await fresh(1); // crouched and facing -z, the head is 0.58 m in front of the feet, outside the body's box
  shot = await shoot([18.25, 0.94 - 1.6, -0.58]); assert(shot?.h === 1, `crouched head: ${JSON.stringify(shot)}`);
  await until(() => b.row(b.id)[9] === 0, 'respawn after a crouched headshot'); await fresh(1);
  shot = await shoot([18, 0.5 - 1.6, 0.1]); assert(shot?.h === 0, `crouched body: ${JSON.stringify(shot)}`);
  b.stand(spot);
  // guns on the map: not yours until you find one, a few shots each, gone when you die
  const gi = level.items.findIndex((i) => i.gun === 'shotgun'), pellets = () => a.log.filter((m) => m.t === 'rail' && m.w === 'shotgun').length;
  await wait(1500); a.say({ t: 'fire', w: 'shotgun', d: [0, 0, 1] }); await wait(200); assert.equal(pellets(), 0, 'cannot fire a gun not picked up');
  a.stand(level.items[gi].p); await until(() => a.log.some((m) => m.t === 'item' && m.i === gi && m.by === a.id), 'gun picked up');
  const full = level.weapons.shotgun.ammo; await until(() => a.row(a.id)[11].shotgun === full, 'gun is loaded');
  await until(() => a.snap.items[gi] === 0, 'gun is gone from the map');
  // another of a gun you hold adds all its shots, even when yours is full
  await until(() => a.row(a.id)[11].shotgun === full * 2, 'extra shots are added', 30000);
  a.stand([-9, 0, 24]); a.say({ t: 'fire', w: 'shotgun', d: [0, 0, 1] });
  await until(() => pellets() === level.weapons.shotgun.pellets, 'shotgun fires'); await until(() => a.row(a.id)[11].shotgun === full * 2 - 1, 'a shot is used up');
  // the gravity gun pulls: Bob, hit from the west, is thrown west
  const gg = level.items.find((i) => i.gun === 'gravity'); a.stand(gg.p); await until(() => a.row(a.id)[11].gravity > 0, 'gravity gun picked up');
  a.stand([-9, 0, 24]); b.stand([9, 0, 24]); await wait(1500);
  const pushes = b.log.filter((m) => m.t === 'push').length; a.say({ t: 'fire', w: 'gravity', d: [1, 0, 0] });
  const pull = (await until(() => b.log.filter((m) => m.t === 'push')[pushes], 'pulled')).v; assert(pull[0] < -5, `pull ${pull}`);
  // its ring is wide: a shot whose centre passes well clear of Bob still goes off beside him
  await wait(1500); await until(() => !b.row(b.id)[9], 'Bob is up'); b.stand([9, 0, 24]); await wait(300);
  const booms = a.log.filter((m) => m.t === 'boom').length; a.say({ t: 'fire', w: 'gravity', d: [1, 0, 1.7 / 18] });
  const near = (await until(() => a.log.filter((m) => m.t === 'boom')[booms], 'near miss')).p; assert(Math.abs(near[0] - (9 - S.HALF - level.weapons.gravity.size)) < 1, `went off at ${near}`);
  const life = a.spawn.e; a.stand([0, -40, 60]); await until(() => a.spawn.e > life, 'back after falling'); await until(() => !a.row(a.id)[9] && !a.row(a.id)[11].shotgun, 'guns lost on death');
  console.log('gun pickups ok');
  // choosing a level: notice for the others, then a new match there; alone, at once
  a.say({ t: 'choose', id: 'nowhere' }); a.say({ t: 'choose', id: 'foundry' }); await until(() => b.log.some((m) => m.t === 'next' && m.id === 'foundry' && m.by === 'Ann'), 'notice given');
  assert(!b.log.some((m) => m.t === 'level'), 'not at once'); await wait(1100);
  a.say({ t: 'choose', id: 'orbit' }); await until(() => b.log.some((m) => m.t === 'next' && !m.id), 'called off'); await wait(1100);
  const was = b.spawn.e; a.say({ t: 'choose', id: 'foundry' });
  await until(() => b.log.some((m) => m.t === 'start' && m.name === 'Foundry') && b.spawn.e > was, 'new level'); await until(() => b.row(a.id)[7] === 0 && b.row(b.id)[8] === 0, 'scores start again');
  b.say({ t: 'pause', on: true }); await wait(1100); a.say({ t: 'choose', id: 'pocket' }); await until(() => a.log.some((m) => m.t === 'start' && m.name === 'Pocket'), 'at once', 1000);
  console.log('choosing a level ok');
  // number of bots: the host (Ann, first in) sets it for everyone, whatever the number of people; none means none, and nonsense is ignored
  const count = () => a.log.filter((m) => m.t === 'who').at(-1).ps.filter((p) => p.bot).length;
  for (const n of ['3', -1, 1.5, 99, null, [2]]) a.say({ t: 'bots', n }); a.say({ t: 'bots', n: 3 });
  await until(() => count() === 3, 'three bots'); await wait(1200); assert.equal(count(), 3, 'exactly three');
  assert.deepEqual(b.log.filter((m) => m.t === 'bots').map((m) => [m.n, m.by]), [[3, 'Ann']], 'shown to others, nonsense ignored');
  assert.equal((await (await fetch(`http://127.0.0.1:${PORT}/boot`)).json()).level.bots, 3, 'newcomers are told');
  a.say({ t: 'bots', n: 0 }); await until(() => count() === 0, 'bots off', 300); await wait(1200); assert.equal(count(), 0, 'bots stay off');
  // bot difficulty: the host sets it for everyone, nonsense is ignored, and newcomers are told
  const boot = async () => (await (await fetch(`http://127.0.0.1:${PORT}/boot`)).json()).level.skill;
  assert.equal(await boot(), 'normal'); for (const id of ['nonsense', 'toString', null, ['hard']]) a.say({ t: 'skill', id }); a.say({ t: 'skill', id: 'hard' });
  await until(() => b.log.some((m) => m.t === 'skill' && m.id === 'hard' && m.by === 'Ann'), 'difficulty shown to others');
  assert.equal(b.log.filter((m) => m.t === 'skill').length, 1, 'nonsense difficulties ignored'); assert.equal(await boot(), 'hard');
  // chat: reaches everyone, cleaned and cut to length, with a limit on how fast; a paused player can still talk
  a.say({ t: 'pause', on: true }); for (const text of ['  hi\n\u202ethere  ', '   ', 7, null, 'x'.repeat(500)]) a.say({ t: 'chat', text });
  const chat = () => b.log.filter((m) => m.t === 'chat'); await until(() => chat().length === 2, 'chat');
  assert.deepEqual(chat().map((m) => [m.id, m.name, m.text]), [[a.id, 'Ann', 'hi there'], [a.id, 'Ann', 'x'.repeat(120)]]);
  for (let i = 0; i < 6; i++) a.say({ t: 'chat', text: `line ${i}` });
  await until(() => a.log.some((m) => m.t === 'slow'), 'told to slow down'); await wait(100); assert.equal(chat().length, 5, 'no more than 5 lines in 10 s'); a.say({ t: 'pause', on: false });
  a.ws.close(); await until(() => b.row(a.id)[9] === 1 && b.row(a.id)[10] === 1, 'someone who leaves is gone from the fight and the scores');
  b.ws.close();
  console.log('multiplayer ok');
} finally { srv.kill(); await wait(300); }

fs.rmSync(path.join(dir, '.hot'), { recursive: true, force: true });
srv = start(6);
try { // bots fight each other
  await new Promise((r) => srv.stdout.once('data', r));
  const w = await client('Watcher'); await wait(25000);
  const kills = w.log.filter((m) => m.t === 'kill'), shots = w.log.filter((m) => m.t === 'rocket' || m.t === 'rail');
  console.log(`bots: ${w.snap.ps.length - 1} bots, ${shots.length} shots, ${kills.length} kills, ${kills.filter((k) => k.by === k.who).length} suicides in 25 s`);
  const lost = kills.filter((k) => k.w === 'VOID'), fell = lost.filter((k) => k.by === k.who);
  console.log(`into space: ${lost.length - fell.length} knocked, ${fell.length} fell`);
  const tally = {}; for (const k of kills) tally[k.w] = (tally[k.w] || 0) + 1; console.log('kills by gun:', tally, 'guns picked up:', w.log.filter((m) => m.t === 'item' && level.items[m.i].gun).length);
  assert(kills.length >= 3, 'bots are too passive'); assert(fell.length <= 3, 'bots keep falling off');
  for (const l of level.levels.filter((l) => !l.noBots)) {
    w.log = []; w.say({ t: 'choose', id: l.id }); await until(() => w.log.some((m) => m.t === 'start'), l.name); await wait(15000);
    // Vantage is so big that one 15 s in 13 has fewer than two kills by chance: then watch up to 30 s more
    for (let i = 0; i < 30 && w.log.filter((m) => m.t === 'kill').length < 2; i++) await wait(1000);
    const ks = w.log.filter((m) => m.t === 'kill'), off = ks.filter((k) => k.w === 'VOID' && k.by === k.who).length;
    console.log(`${l.name}: ${ks.length} kills, ${off} fell`); assert(ks.length >= 2, `bots are too passive on ${l.name}`); assert(off <= 4, `bots keep falling off ${l.name}`);
  }
  { // the sandbox: every gun that is picked up, no bots until a number is asked for, and that number stays there
    const l = level.levels.find((x) => x.id === 'sandbox'), bots = () => w.log.filter((m) => m.t === 'who').at(-1)?.ps.filter((p) => p.bot && !p.dummy && !p.flyer && !p.wander).length;
    for (const [k, g] of Object.entries(level.weapons)) if (g.ammo) assert(l.items.some((i) => i.gun === k), `no ${k} in the sandbox`);
    w.log = []; w.say({ t: 'choose', id: l.id }); await until(() => w.log.some((m) => m.t === 'start'), l.name); await wait(3000);
    assert.equal(bots(), 0, 'bots in the sandbox'); assert.equal(w.log.find((m) => m.t === 'level').level.bots, 0, 'the menu is told there are none');
    w.say({ t: 'bots', n: 4 }); await wait(4000); assert.equal(bots(), 4, 'bots can be added to the sandbox');
    await wait(20000); const ks = w.log.filter((m) => m.t === 'kill').length; console.log(`sandbox: ${ks} kills by 4 bots`); assert(ks >= 2, 'bots are too passive in the sandbox');
    w.log = []; w.say({ t: 'choose', id: 'foundry' }); await wait(7000); assert.equal(bots(), 5, 'the usual bots on the next level'); // FILL is 6, with one person
    assert.equal(w.log.find((m) => m.t === 'level').level.bots, 'auto', 'the usual setting is kept');
    w.log = []; w.say({ t: 'choose', id: l.id }); await wait(3000); assert.equal(bots(), 0, 'none again the next time');
    console.log('sandbox ok');
  }
  w.ws.close();
} finally { srv.kill(); }
console.log('all ok');
