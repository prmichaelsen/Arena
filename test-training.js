// @scry.entry
// id: code.arena-training-level-test~b42ac3b0
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:testing", "testing", "training-level"]
// summary: >
//   Checks the level of ArenaCraft's tutorial: each of the twelve halls has the room that its step needs, nobody gets out of one, whatever they jump or
//   are thrown at, the two ledges are reached by a rocket and not by a jump, the pit can be left, a kerb stops who runs and not who jumps, and checkLevel
//   refuses a step with a bad start. Also: test-training.js, closed halls, random pilot, ledge 4.5 m and 8 m, no way from one ledge to the other.
// applies: >
//   changing level-training.js, moving a ledge or a cover, changing the jump, the run speed or the rocket's push
// seeded_questions:
//   - "Why does test-training.js fail after I changed the rocket?"
//   - "Can a player get out of a tutorial hall?"
// @scry.entry.end
// `node test-training.js`. Everything is measured from a step's start, where one looks along -z.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
import { suits } from './next-vote.js';

let now = 1e12; Date.now = () => now;
const all = S.allLevels(level), l = all.find((x) => x.id === 'training'), of = (id) => l.steps.find((s) => s.id === id).start; S.setLevel(l);
let seed = +(process.env.SEED ?? 7); const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
// how far it is from a place in a hall to the first solid thing along d
const far = (id, p, d) => { const s = of(id); return S.rayWorld([s[0] + p[0], p[1], s[2] + p[2]], d); };
// nothing solid in this part of a hall, [x0, x1, y0, y1, z0, z1]
const empty = (id, [x0, x1, y0, y1, z0, z1]) => { const s = of(id), b = l.boxes.find((o) => o.min[0] < s[0] + x1 && o.max[0] > s[0] + x0 && o.min[1] < y1 && o.max[1] > y0 && o.min[2] < s[2] + z1 && o.max[2] > s[2] + z0); assert(!b, `${id}: something stands in ${[x0, x1, y0, y1, z0, z1]}: ${b && JSON.stringify(b)}`); };
// a floor at 0 everywhere in it
const floor = (id, [x0, x1, z0, z1]) => { for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) { const d = far(id, [x, 1, z], [0, -1, 0]); assert(Math.abs(d - 1) < 0.01, `${id}: no floor at ${x}, ${z}`); } };

{ // the list, and that nobody can choose the level
  assert.deepEqual(l.steps.map((s) => s.id), ['look', 'jump', 'hit', 'strafe', 'cursor', 'both', 'crates', 'guns', 'rocket', 'dodge', 'cover', 'advance']);
  assert(l.hidden && l.noBots && l.steps.every((s) => s.name && s.start[3] === 0)); assert.deepEqual(l.spawns, [of('look')], 'one begins at the first step');
  assert(!suits('deathmatch', l) && !suits('deathmatch', { ...l, noBots: false }), 'the vote never offers it');
  const refused = (steps, why) => assert.throws(() => S.checkLevel({ ...l, steps }), why), [a, b] = l.steps;
  S.checkLevel(l); refused([], /1 to 20/); refused([a, a], /id of its own/); refused([{ ...a, name: '' }], /name/); refused([{ ...a, start: a.start.slice(0, 3) }], /needs a start/);
  refused([b, { ...a, start: [a.start[0] - 12.2, 0, a.start[2], 0] }], /start of step look is inside/); refused([{ ...a, start: [a.start[0], 1, a.start[2], 0] }], /look has no floor/); refused([{ ...a, start: [500, 0, 0, 0] }], /no floor/);
  console.log('twelve steps, and a bad start is refused');
}
{ // the room each step needs, as the design says
  empty('look', [-10, 10, 0, 7, -22, 3]); floor('look', [-10, 10, -22, 3]); empty('jump', [-9, 9, 0, 11, -8, 3]); floor('jump', [-9, 9, -8, 3]); empty('jump', [-9, 9, 2, 11, -22, -8]); empty('jump', [-9, 9, 0, 11, -32, -23]); floor('jump', [-9, 9, -32, -23]); empty('jump', [-2.9, 2.9, 0, 1.29, -42, -23]);
  for (let a = -60; a <= 60; a += 5) for (const d of [10, 15, 20]) { const x = Math.sin(a * Math.PI / 180) * d, z = -Math.cos(a * Math.PI / 180) * d; empty('hit', [x - 1.5, x + 1.5, 0, 4, z - 0.5, z + 0.5]); }
  const rail = (id, off, long) => empty(id, [-long / 2 - 2, long / 2 + 2, 0, 5, -off - 1, 0]); // with a board 4 m wide at either end of it
  floor('strafe', [-12, 12, -10, 2]); rail('strafe', 10, 12); rail('cursor', 15, 12); floor('both', [-6, 6, -3, 3]); rail('both', 15, 20);
  // crates: from 40 m ahead to the start, up to 16 m and 3.5 m wide themselves; 20 m by 20 m to run about on; and across, 36 m wide, 22 m ahead
  empty('crates', [-10, 10, 0, 20, -42, 10]); floor('crates', [-10, 10, -10, 10]); empty('crates', [-20, 20, 0, 20, -24, -20]); assert(Math.abs(far('crates', [18, 1, -22], [0, -1, 0]) - 3.5) < 0.01, 'the pit lies where they come down');
  empty('guns', [-8, 8, 0, 6, -32, 2]);
  for (const [x, h] of [[-19, 4.5], [19, 8]]) { // the ledges: 10 m deep, and a wall behind them that is at least 20 m higher than they are
    for (const z of [-10.1, -19.9]) assert(Math.abs(far('rocket', [x, 12, z], [0, -1, 0]) - (12 - h)) < 0.01, `no ledge ${h} m high`);
    for (const y of [h + 0.1, h + 10, h + 20]) assert(Math.abs(far('rocket', [x, y, -10], [0, 0, -1]) - 10) < 0.01, `no wall behind the ledge of ${h} m at ${y} m`); }
  // the turret: 20 m from the middle of a floor of 24 m by 10 m; 28 m beside a way of 60 m, with covers 26 m from it; at the end of a way of 45 m, 20 m wide, with 10 m behind it
  floor('dodge', [-12, 12, -5, 5]); empty('dodge', [-12, 12, 0, 6, -22, 5]);
  floor('cover', [-1, 1, -60, 0]); empty('cover', [-1, 1, 0, 6, -60, 0]); empty('cover', [26, 30, 0, 6, -32, -28]);
  const covered = [-9, -23, -37, -51].map((z) => [0, z]);
  for (const [x, z] of covered) { const d = [x - 28, 0, z + 30], n = Math.hypot(...d); assert(far('cover', [28, 1.5, -30], d.map((v) => v / n)) < n - 1, `no cover at ${z}`); }
  for (const z of [-2, -16, -30, -44, -58]) { const d = [0 - 28, 0, z + 30], n = Math.hypot(...d); assert(far('cover', [28, 1.5, -30], d.map((v) => v / n)) > n, `the turret does not see the way at ${z}`); }
  floor('advance', [-2, 2, -55, 3]); floor('advance', [-9.5, 9.5, -55, -37]); empty('advance', [-2, 2, 0, 6, -55, 3]); empty('advance', [-9.5, 9.5, 0, 6, -55, -37]);
  for (const [x, z] of [[-5, 36], [5, 27], [-5, 18], [5, 10]]) assert(far('advance', [x, 2, -45 + z + 3], [0, 0, -1]) < 3, `no cover ${z} m before the turret`);
  for (const [id, x, z] of [['cover', 2, -9], ['cover', 2, -23], ['advance', -5, -9], ['advance', 5, -18]]) { const top = 9 - far(id, [x, 9, z], [0, -1, 0]); assert(top > S.JUMP ** 2 / 2 / S.GRAVITY + 0.5, `${id}: a jump gets onto the cover at ${z}`); }
  console.log('every hall has the room its step needs');
}
const DT = 1 / 60, at = (id, x, y, z) => ({ p: [of(id)[0] + x, y + 0.01, of(id)[2] + z], v: [0, 0, 0], ground: true }), rel = (id, e) => e.p.map((v, i) => v - (i === 1 ? 0 : of(id)[i]));
{ // step 2: a jump gets one onto the block and not over the wall behind it, the pad throws one over that, and only crouched does one get through the tunnel
  const run = (x, y, z, n, f) => { const e = at('jump', x, y, z); for (let i = 0; i < n; i++) S.move(e, { f: 1, s: 0, jump: false, yaw: 0, ...f?.(i, e) }, DT); return rel('jump', e); };
  assert(run(0, 0, -4, 90)[1] < 0.1, 'one walks onto the block'); assert(run(0, 0, -4, 30, (i) => ({ jump: i < 3, f: i < 20 ? 1 : 0 }))[1] > 1.9, 'a jump gets one onto it');
  for (let lead = 0; lead < 60; lead += 3) { const [, , z] = run(5, 2, -12, 200, (i) => ({ jump: i >= lead })); assert(z > -23, `a jump gets one over the wall: ${z}`); }
  for (const dx of [-1, 0, 1]) for (const hold of [0, 1]) { const e = at('jump', dx, 2, -15); let top = 0; for (let i = 0; i < 240 && !(top > 5 && e.ground); i++) { S.move(e, { f: i < 20 || hold ? 1 : 0, s: 0, jump: false, yaw: 0 }, DT); top = Math.max(top, e.p[1]); } const [x, y, z] = rel('jump', e); assert(top > 7.5 && y < 0.1 && Math.hypot(x, z + 28) < 4, `the pad lands one at ${[x, y, z].map((v) => v.toFixed(1))}`); }
  assert(run(0, 0, -28, 120)[2] > -32.5, 'one walks through the tunnel'); assert(run(0, 0, -28, 120, () => ({ crouch: true }))[2] < -39, 'crouched one gets through');
  console.log('the block, the pad and the tunnel do what step 2 says');
}
const SIZES = { look: [12, 12, 24, 4, 8], jump: [10, 10, 42, 4, 12], hit: [21, 21, 24, 4, 8], strafe: [12, 12, 15, 4, 8], cursor: [12, 12, 20, 4, 8], both: [14, 14, 20, 4, 8], crates: [22, 22, 46, 12, 24], guns: [10, 10, 35, 4, 8], rocket: [25, 25, 20, 12, 30], dodge: [12, 12, 26, 5, 8], cover: [4, 32, 64, 4, 10], advance: [10, 10, 55, 4, 10] };
{ // nobody gets out: a pilot who runs, turns and jumps at random, and is thrown about by blasts in the air and on the ground, for four minutes in each hall
  for (const { id } of l.steps) {
    const [left, right, ahead, behind, high] = SIZES[id], e = at(id, 0, 0, 0); let input = { f: 1, s: 0, jump: false, yaw: 0 }, top = 0;
    for (let i = 0; i < 14400; i++) {
      if (i % 20 === 0) input = { f: rand() < 0.8 ? 1 : -1, s: Math.floor(rand() * 3) - 1, jump: rand() < 0.6, yaw: rand() * 7 };
      if (rand() < 0.02) { e.v = e.v.map((v, k) => v + (k === 1 ? rand() * 15 : (rand() - 0.5) * 30)); e.ground = e.flung = false; }
      S.move(e, input, DT); const [x, y, z] = rel(id, e); top = Math.max(top, y);
      assert(x > -left && x < right && z > -ahead && z < behind && y > -3 && y < high, `${id}: out at ${[x, y, z].map((v) => v.toFixed(1))}`);
    }
    assert(top > high - 3, `${id}: the pilot never came near the roof, only ${top.toFixed(1)} m up`);
  }
  console.log('nobody gets out of a hall, not even by rocket jumps');
}
{ // the pit: fall in, and jump out. Whoever runs on is over it before they have fallen a metre, and steps up at the other side
  const e = at('crates', 18, 0, -12); for (let i = 0; i < 90; i++) S.move(e, { f: rel('crates', e)[2] > -20 ? 1 : 0, s: 0, jump: false, yaw: 0 }, DT); assert(rel('crates', e)[1] < -2, 'who stops over it falls in');
  for (let i = 0; i < 60; i++) S.move(e, { f: 1, s: 0, jump: i < 4, yaw: Math.PI }, DT); assert(rel('crates', e)[1] > -0.1, 'and a jump gets one out');
  for (const [id, z] of [['strafe', -3], ['both', -3], ['dodge', -5]]) { // the kerbs
    const run = (jump) => { const b = at(id, 1, 0, 0); for (let i = 0; i < 55; i++) S.move(b, { f: 1, s: 0, jump: jump && i < 5, yaw: 0 }, DT); return rel(id, b)[2]; };
    assert(run(false) > z, `${id}: one runs over the kerb`); assert(run(true) < z - 1, `${id}: a jump gets over it`);
  }
  for (const side of [-1, 1]) { const b = at('both', 0, 0, 0); for (let i = 0; i < 60; i++) S.move(b, { f: 0, s: side, jump: false, yaw: 0 }, DT); const x = rel('both', b)[0]; assert(Math.abs(x) > 5 && Math.abs(x) < 6, `the third drill has 12 m to strafe in, not ${x}`); }
  console.log('the pit and the kerbs do what they are for');
}
{ // the ledges, with the game's own rocket, fired straight down without a jump, and with one
  function up(x, h, { rocket, jump }) {
    const st = { level: 'training', tutorial: true }, sent = [], g = create(st, level, { cast() {}, send: (_, m) => sent.push(m) }), { id } = g.join('A', 'A-0123456789abcdef'); g.enter(id, false);
    const e = Object.assign(at('rocket', x, 0, -8), {}), aim = -85 * Math.PI / 180, say = () => g.message(id, { t: 'm', e: st.players[id].epoch, p: e.p, v: e.v, yaw: 0, pitch: aim, w: 'rocket' }); sent.length = 0; say();
    for (let i = 0; i < 240; i++) {
      now += 1000 / 60; if (i === 10 && rocket) { say(); g.message(id, { t: 'fire', w: 'rocket', d: S.dir(0, aim) }); }
      for (const m of sent.splice(0)) if (m.t === 'push') { e.v = e.v.map((v, k) => v + m.v[k]); e.ground = e.flung = false; }
      S.setLevel(l); S.move(e, { f: i > 12 ? 1 : 0, s: 0, jump: jump && i >= 10 && i < 14, yaw: 0 }, DT); say(); g.tick(DT, now);
      if (e.ground && e.p[1] > h - 0.1) return true;
    }
    return false;
  }
  for (const [x, h, alone] of [[-19, 4.5, true], [19, 8, false]]) {
    assert(!up(x, h, { jump: true }), `a jump gets onto the ledge of ${h} m`); assert.equal(up(x, h, { rocket: true }), alone, `a rocket without a jump, ${h} m`); assert(up(x, h, { rocket: true, jump: true }), `jump and rocket do not reach ${h} m`);
  }
  for (let lead = 0; lead < 30; lead += 2) { const e = at('rocket', -24, 4.5, -15); let best = 0; for (let i = 0; i < 200; i++) { S.move(e, { f: 1, s: 0, jump: i >= lead && i < lead + 4, yaw: -Math.PI / 2 }, DT); const [x, y] = rel('rocket', e); if (x > 12) best = Math.max(best, y); } assert(best < 7, `one jumps from the low ledge to the high one: ${best}`); }
  console.log('the ledges: a jump reaches neither, a rocket the low one, both together the high one');
}
console.log('the training level is ok'); process.exit(0);
