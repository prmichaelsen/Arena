// @scry.entry
// id: code.arena-crouch-edge-test~15d770bd
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:testing", "testing", "topic:movement", "movement", "crouch", "ledge"]
// summary: >
//   Checks ArenaCraft's room setting Crouch stops you at edges. Off it changes nothing. On, whoever crouches stays on a crate, a walkway, a gap's edge, a belt and
//   leaves however they walk, gets as far as the edge and slides along it. Standing people and bots walk off; crouched jumps, pushes and dashes go off; slopes, stairs and
//   drops up to 1 m pass. On every level, crouched walks where nobody falls are the same with it and without. Also: test-crouch-edge.js, crouch-edge.js, edge guard.
// applies: >
//   changing crouch-edge.js or move(), changing what people can step down
// seeded_questions:
//   - "What checks that crouching stops people at edges?"
//   - "test-crouch-edge.js"
// @scry.entry.end
// `node test-crouch-edge.js`, about ten seconds.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { PUSHED } from './public/crouch-edge.js';
import { leafTops } from './public/leaf-landing.js';
import { DIALS, changes, clean, normal, tuned, withChanges } from './public/dials.js';
import * as sim from './sim.js';
import level from './level.js';

const box = (min, max, more) => ({ min, max, c: 0, ...more }), DT = 1 / 125, TOP = 1.4, H = S.HALF;
const yard = (boxes, more) => ({ ...level, levels: undefined, boxes: [box([-60, -1, -60], [60, 0, 60]), ...boxes], pads: [], items: [], spawns: [[-50, 0, -50]], ...more });
const play = (on, l, more) => S.setLevel(tuned(l, { ...normal(), ...more, crouchedge: +on }));
const body = (p, v = [0, 0, 0], ground = true) => ({ p: [...p], v: [...v], ground }), show = (p) => p.map((x) => x.toFixed(2)).join(', ');
const low = { f: 1, s: 0, jump: false, crouch: true, yaw: 0, edges: true, leaves: true }, walk = { ...low, crouch: false }; // as the page's own player; yaw 0 runs along -z
const run = (e, input, sec, dt = DT, each) => { for (let t = 0; t < sec; t += dt) { S.move(e, input, dt); if (each?.(e)) break; } return e; };
const crate = yard([box([-3, 0, -3], [3, TOP, 3])]), up = [0, TOP + 1e-4, 0], on = (e, top = TOP) => Math.abs(e.p[1] - top) < 0.01;

for (const dt of [1 / 125, 1 / 60, 1 / 30]) for (let k = 0; k < 24; k++) { // every way off a crate, walking ahead and sideways
  const yaw = k * Math.PI / 12 + 0.03, past = (e) => Math.max(Math.abs(e.p[0]), Math.abs(e.p[2])) - 3;
  for (const keys of [{}, { f: 0, s: 1 }, { f: 1, s: 1 }, { f: -1 }]) {
    play(true, crate); const e = run(body(up), { ...low, yaw, ...keys }, 4, dt); assert(on(e) && e.ground && e.low, `yaw ${yaw}, step ${dt}: fell to ${show(e.p)}`);
    assert(past(e) > 0.04 && past(e) < 0.11, `stopped ${past(e)} m past the edge, not at it`); assert(Math.hypot(e.v[0], e.v[2]) < 1, 'held, but still moving'); // its middle over the edge
    const q = [...e.p]; run(e, { ...low, f: 0 }, 1, dt); assert.deepEqual(e.p, q, 'does not stand still there');
    run(e, { ...walk, yaw, ...keys }, 1, dt); assert(!on(e), 'somebody who stands up does not get down');
  }
  for (const [o, input, why] of [[true, walk, 'standing'], [false, low, 'setting off'], [true, { ...low, edges: undefined }, 'a bot']]) { play(o, crate); assert(on(run(body(up), { ...input, yaw }, 1.5, dt), 0), `${why}: does not walk off`); }
}
{ // along the edge, pressing out over it aslant, and a run that ends in a crouch just before it
  play(true, crate); const e = run(body([-2, TOP + 1e-4, 3.05]), { ...low, yaw: -2.2 }, 0.4); assert(on(e) && e.p[0] > -0.5, `does not slide along: ${show(e.p)}`);
  for (const keys of [{}, { s: 1 }, { f: 0, s: 1 }, { f: -1 }]) { const h = run(body([0, TOP + 1e-4, -3.35]), { ...low, ...keys }, 1); assert(on(h), 'somebody who stood further out falls when they crouch'); }
  for (let z = -2.9; z < 3; z += 0.13) { const r = body([0, TOP + 1e-4, z], [0, 0, -S.SPEED]); assert(on(run(r, low, 2)), `slid off from ${z}`); }
  for (let i = 0; i < 300; i++) { const r = body(up); for (let k = 0; k < 20; k++) run(r, { ...low, yaw: (i * 7 + k * k * 13) % 6.28, s: k % 3 - 1 }, 0.3); assert(on(r), `zigzag ${i}: ${show(r.p)}`); }
}
{ // what still takes people over it: a jump, a push, a dash, a jump pad's throw
  play(true, crate); const at = [0, TOP + 1e-4, -3.05], gone = (e) => e.p[2] < -3 - H - 0.3 && on(e, 0);
  assert(gone(run(run(body(at), { ...low, jump: true }, DT), low, 2)), 'a crouched jump does not go off');
  for (const v of [[0, 0, -6], [0, 0.5, -6], [0, 5, -4]]) for (const keys of [low, { ...low, f: 0 }]) { const e = body(at); e.v = [...v]; e.ground = false; e.pushed = PUSHED; assert(gone(run(e, keys, 2)), `a push of ${v} does not go off: ${show(e.p)}`); } // as push() in game.js
  { const e = body(up); e.v = [0, 0, -3]; e.ground = false; e.pushed = PUSHED; run(e, { ...low, f: 0 }, 1); assert(on(e) && !(e.pushed > 0)); assert(on(run(e, low, 4)), 'after a push that did not take them off, it holds again'); }
  const d = body([0, TOP + 1e-4, -2]); S.dash(d, S.allLevels(level)[0].weapons.dash ?? Object.values(level.weapons).find((w) => w.kind === 'dash'), [0, 0, -1]); assert(run(d, low, 2).p[2] < -3.5, 'a dash does not go off');
  play(true, { ...crate, pads: [{ p: [0, TOP, -3], v: [0, 12, -9] }] }); assert(run(body([0, TOP + 1e-4, -1]), low, 3).p[2] < -5, 'a pad does not throw');
}
{ // how deep: 1 m down is a step, more is an edge, whatever the step
  for (let deep = 0.1; deep < 3; deep += 0.1) { play(true, yard([box([-3, 0, -3], [3, 3, 3]), box([-3, 0, -9], [3, 3 - deep, -3])])); const e = run(body([0, 3.0001, 0]), low, 0.9); assert.equal(on(e, 3), deep > 1.01, `${deep.toFixed(1)} m: at ${show(e.p)}`); }
  const stairs = []; for (let i = 0; i < 12; i++) stairs.push(box([-3, 0, -3 - i], [3, 6 - i * 0.5, -2 - i])); play(true, yard([box([-3, 0, -2], [3, 6, 3]), ...stairs]));
  const down = run(body([0, 6.0001, 0]), low, 1.9); assert(on(down, 0), `stairs down: ${show(down.p)}`); const back = run(down, { ...low, yaw: Math.PI }, 1.9); assert(on(back, 6), `stairs up: ${show(back.p)}`);
}
{ // a gap that people can walk across stops them too; crouching half way over it drops nobody
  const gap = yard([box([-3, 0, -3], [3, TOP, 3]), box([-3, 0, -9], [3, TOP, -5])]); play(true, gap); assert(run(body(up), low, 4).p[2] > -3 - H, 'walks out over a gap'); assert(run(body(up), walk, 0.5).p[2] < -6, 'standing, people do cross it');
  const e = run(body(up), walk, 2, DT, (x) => x.p[2] < -3.9); assert(on(run(e, low, 1)) && e.p[2] < -6, `lost half way: ${show(e.p)}`);
  const thin = yard([box([-3, 0, -3], [3, TOP, 3]), box([-3, 0, -9], [3, TOP, -3.7])]); play(true, thin); assert(run(body(up), low, 1).p[2] < -5, 'a crack narrower than a body stops them');
}
{ // a belt's end
  const l = yard([box([-1, 0, -6], [1, TOP, 6])], { belts: [{ min: [-1, TOP - 0.1, -6], max: [1, TOP, 6], v: [0, -8], c: 0 }] }); for (const keys of [low, { ...low, f: 0 }, { ...low, f: 0, s: 1 }]) { play(true, l); assert(on(run(body(up), keys, 5)), 'carried off a belt'); } play(false, l); assert(on(run(body(up), low, 5), 0));
}
{ // ground: slopes as steep as can be walked pass, a cliff stops, and steep ground no more than a step high passes
  const land = (high, wide) => { const h = []; for (let j = 0; j < 20; j++) for (let i = 0; i < 60; i++) h.push(high * Math.max(0, Math.min(1, (30 + wide - i) / wide))); return yard([box([-60, -3, -60], [-40, -2, -40])], { ground: { x: 0, z: 0, step: 1, w: 60, d: 20, h }, spawns: [[10, high, 10]] }); };
  for (const [high, wide, passes] of [[10, 10, true], [5.5, 5, true], [0.8, 1, true], [0.99, 0.6, true], [6, 4, false], [6, 1, false], [3, 1, false]]) for (const yaw of [-Math.PI / 2, -1.2]) {
    play(true, land(high, wide)); const e = run(body([26, high + 1e-4, 8]), { ...low, yaw }, 2.5); assert.equal(e.p[1] < 0.01, passes, `${high} m down over ${wide} m: ${show(e.p)}`); if (!passes) assert(Math.abs(e.p[1] - high) < 1.01 && e.ground);
  }
}
{ // Mirewood's leaves, with Leaf Landing on
  const l = S.allLevels(level).find((x) => x.id === 'mirewood'); let held = 0, fell = 0;
  for (const o of [true, false]) { play(o, l, { leaflanding: 1 }); const tops = leafTops({ ground: S.ground, boxes: S.boxes, pads: S.pads, walks: S.walks, wood: S.wood }).list;
    for (let i = 0; i < tops.length; i += 23) { const b = tops[i], e = run(body([b.x, b.y + 0.1, b.z], undefined, false), { ...low, f: 0 }, 0.3); if (!e.ground || !S.onLeaves(e.p)) continue; let off = false;
      for (const yaw of [0, 2.1, 4.2]) run(e, { ...low, yaw }, 2, DT, (x) => (off ||= x.v[1] < -Math.sqrt(2 * S.GRAVITY * 1.06))); if (o) { held++; assert(!off, `fell off leaves at ${show(e.p)}`); } else fell += off; } }
  console.log(`leaves: ${held} walks held, without the setting ${fell} of them fall`); assert(held > 50 && fell > held / 2);
}
{ // every level: crouched walks from anywhere, as many a level as the first argument says. Nobody falls more than a step, and the way is the same as without it up to the first edge, to 25 cm
  const MANY = +process.argv[2] || 150; let s = 7; const R = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }; let walks = 0, held = 0, same = 0; const odd = [];
  for (const l of S.allLevels(level)) { const lv = [false, true].map((o) => tuned(l, { ...normal(), crouchedge: +o })); S.setLevel(l); const dropped = [];
    for (let k = 0; k < MANY; k++) {
      const b = l.boxes[Math.floor(R() * l.boxes.length)], g = S.ground && R() < 0.5, p = [0, 1, 2].map((i) => (i === 1 ? b.max[1] + 1e-3 : b.min[i] + R() * (b.max[i] - b.min[i]))); if (g) { p[0] = S.ground.min[0] + 2 + R() * (S.ground.max[0] - S.ground.min[0] - 4); p[2] = S.ground.min[2] + 2 + R() * (S.ground.max[2] - S.ground.min[2] - 4); p[1] = S.ground.height(p[0], p[2]) + 1e-3; }
      if (S.blocked(p) || (S.ground?.over(p[0], p[2]) && (S.ground.height(p[0], p[2]) > p[1] || S.ground.steep(p[0], p[2])))) continue; const yaw = R() * 6.28, turn = (R() - 0.5) * 2; walks++;
      const [was, now] = lv.map((x, o) => { S.setLevel(x); const e = run(body(p), { ...low, f: 0 }, 0.1); if (!e.ground) return null; let fall = 0, from = e.p[1], way = []; for (let i = 0; i < 400; i++) { const ev = S.move(e, { ...low, yaw: yaw + turn * i * DT }, DT); if (ev === 'pad' || e.flung) break; if (e.ground) from = e.p[1]; else fall = Math.max(fall, from - e.p[1]); way.push(...e.p); } return { fall, way, e }; });
      if (!was || !now) continue; if (was.fall > 1.06) held++; if (now.fall > 1.06) dropped.push(`${show(p)} yaw ${yaw.toFixed(2)}: ${now.fall.toFixed(1)} m to ${show(now.e.p)}`);
      let d = 0; while (d < was.way.length && Math.abs(now.way[d] - was.way[d]) < 0.25) d++; d -= d % 3; if (d >= was.way.length) { same++; continue; }
      const [x, , z] = was.way.slice(d), y = was.way[Math.max(1, d - 2)], edge = !S.blocked([x, y - 1.05, z], 1.1, 0.1) && !(S.ground?.over(x, z) && !S.ground.steep(x, z) && S.ground.height(x, z) > y - 1.05); // where the two ways part: is there nothing under the middle of the body?
      if (!edge) odd.push(`${l.id}: another way from ${show(p)} yaw ${yaw.toFixed(2)}, at ${show([x, y, z])}`);
    }
    assert(!dropped.length, `${l.id}: ${dropped.length} fall, from ${dropped.slice(0, 4).join('; ')}`); }
  console.log(`${walks} crouched walks on all levels: ${held} fall without it; ${same} are the same with it, and ${odd.length} part where there is no edge`); assert(odd.length <= walks / 50, odd.slice(0, 5).join('; ')); // a few centimetres can send somebody round the other side of a rock
}
{ // the setting: off in a new room, the host's to change, at once, and the page moves by the same rules
  const D = DIALS.crouchedge; assert.equal(D.normal, 0); assert.equal(D.name, 'Crouch stops you at edges'); assert.deepEqual(D.words, ['off', 'on']); assert(!D.more); assert.equal(tuned(crate, normal()), crate); assert.equal(clean(null).crouchedge, 0);
  const said = [], g = sim.create({ bots: 0 }, crate, { send() {}, cast: (m) => said.push(JSON.parse(JSON.stringify(m))) }), join = (n) => { const { id } = g.join(n, `key-${n}-0123456789`); g.enter(id, false); return id; }, a = join('Ann'), b = join('Bob');
  const now = () => { g.tick(1 / 60, Date.now()); return S.crouchEdge; }; assert.equal(now(), false); g.message(b, { t: 'dials', set: { crouchedge: 1 } }); assert.equal(now(), false, 'somebody else than the host set it');
  g.message(a, { t: 'dials', set: { crouchedge: 1 } }); assert.equal(now(), true); const m = said.find((x) => x.t === 'dials'); assert.deepEqual(m.which, ['crouchedge']); S.setLevel(crate); assert.equal(S.crouchEdge, false); S.setLevel(withChanges(crate, m)); assert.equal(S.crouchEdge, true, 'the page');
  g.message(a, { t: 'dials', set: { crouchedge: 0 } }); assert.equal(now(), false); S.setLevel(withChanges(tuned(crate, { ...normal(), crouchedge: 1 }), changes(crate))); assert.equal(S.crouchEdge, false);
}
console.log('crouch edge ok');
process.exit(0);
