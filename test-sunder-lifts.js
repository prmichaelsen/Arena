// @scry.entry
// id: code.arena-test-sunder-lifts~3581885b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:sunder", "sunder", "topic:jump-pads", "jump-pads", "grav-lift", "test"]
// summary: >
//   Tests that Sunder's orange and pink lifts throw everyone to their landing, from every edge of the pad and running in from every side, and that no
//   other pad of any ArenaCraft level is aimed but the shelf fungi: those throw everyone with the one speed the level gives them. Also:
//   test-sunder-lifts.js, grav lift, jump pad misses its landing, pad.aim, thrown(), off-centre, Shelf's wall, crow's nest roof.
// rationale: >
//   People who stepped on the orange lift off its middle were thrown into a wall or onto a roof, and the old test only rode it from the middle.
// applies: >
//   moving a lift on Sunder, building anything near a lift or its flight, changing how jump pads throw, giving another pad `aim`
// seeded_questions:
//   - "Do Sunder's lifts land people at the landing from any side?"
//   - "Which jump pads in ArenaCraft are aimed?"
//   - "sunder lift misses landing test"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';

const idle = { f: 0, s: 0, jump: false, yaw: 0 }, flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), levels = S.allLevels(level);
const sunder = levels.find((l) => l.id === 'sunder'); S.setLevel(sunder);
const lifts = { pink: S.pads.find((p) => p.path && p.to[1] === 26), orange: S.pads.find((p) => p.path && p.to[1] === 22) };
const PLAYER = 1 / 125, BOT = 1 / 60; // the steps people and bots are moved in
const fly = (e, dt, keys = idle, hold = 0) => { for (let t = 0; !e.ground && t < 9 && e.p[1] > -5; t += dt) S.move(e, t < hold ? keys : idle, dt); return e; };

for (const [name, pad] of Object.entries(lifts)) {
  const far = { edge: 0, run: 0, late: 0 }; let rides = 0;
  const ends = (e, most, how) => { const d = flat(e.p, pad.to); rides++; assert(Math.abs(e.p[1] - pad.to[1]) < 0.1 && d < most, `${name} lift, ${how}: lands at ${e.p.map((v) => v.toFixed(1))}, ${d.toFixed(1)} m from ${pad.to}`); return d; };
  // put down on it: the middle and every edge
  for (const [dt, most] of [[PLAYER, 1], [BOT, 1.3]]) for (const r of [0, 0.5, 1, 1.45]) for (let k = 0; k < 32; k++) {
    const a = k * Math.PI / 16, e = { p: [pad.p[0] + r * Math.sin(a), 0.01, pad.p[2] + r * Math.cos(a)], v: [0, 0, 0], ground: false };
    assert(!S.blocked(e.p), `${name} lift: something stands on it`); assert.equal(S.move(e, idle, dt), 'pad');
    far.edge = Math.max(far.edge, ends(fly(e, dt), most, `stepped on ${r} m off its middle at ${k * 11.25} degrees`));
  }
  // running, jumping, crouched and with the speed power-up, from every side and across every part of it; keys let go at the throw, or half a second later
  for (const more of [{}, { jump: true }, { crouch: true }, { swift: true }]) for (let k = 0; k < 24; k++) for (let o = -1.4; o <= 1.41; o += 0.35) for (const hold of [0, 0.5]) {
    const a = k * Math.PI / 12, d = [Math.sin(a), Math.cos(a)], keys = { ...idle, f: 1, yaw: Math.atan2(-d[0], -d[1]), crouch: !!more.crouch };
    const e = { p: [pad.p[0] - d[0] * 2.6 + d[1] * o, 0.05, pad.p[2] - d[1] * 2.6 - d[0] * o], v: [0, 0, 0], ground: false }; if (more.swift) e.swift = true;
    if (S.blocked(e.p)) continue;
    let hit = false; for (let t = 0; t < 2 && !hit; t += PLAYER) hit = S.move(e, { ...keys, jump: !!more.jump }, PLAYER) === 'pad';
    if (!hit) continue; // jumped over it, or past its edge
    const key = hold ? 'late' : 'run'; far[key] = Math.max(far[key], ends(fly(e, PLAYER, keys, hold), hold ? 4 : 1, `${JSON.stringify(more)} from ${k * 15} degrees, ${o.toFixed(2)} m aside, keys held ${hold} s`));
  }
  console.log(`${name} lift: ${rides} rides, at most ${far.edge.toFixed(1)} m off from its edges, ${far.run.toFixed(1)} m running in, ${far.late.toFixed(1)} m with keys held half a second longer`);
}
{ // whatever people push all the way, the orange lift does not throw them off the map
  const pad = lifts.orange;
  for (const [x, z] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) for (let k = 0; k < 64; k++) {
    const e = { p: [pad.p[0] + x, 0.01, pad.p[2] + z], v: [0, 0, 0], ground: false }; S.move(e, idle, PLAYER);
    fly(e, PLAYER, { ...idle, f: 1, yaw: k * Math.PI / 32 }, 9); for (let i = 0; i < 250; i++) S.move(e, idle, PLAYER);
    assert(e.p[1] > -0.2, `orange lift, pushing ${k * 5.625} degrees all the way: off the map at ${e.p.map((v) => v.toFixed(1))}`);
  }
}
// Every other pad throws as it always did: everyone with the one speed it has, wherever on it they stand.
let others = 0;
for (const l of levels) {
  S.setLevel(l);
  for (const pad of S.pads) {
    if (pad.shelf || (l === sunder && Object.values(lifts).includes(pad))) { assert(pad.aim, `a lift of ${l.id} has lost its aim`); continue; }
    assert.equal(pad.aim, undefined, `pad ${pad.p} of ${l.id} is aimed`); others++;
    for (const [x, z] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) {
      const e = { p: [pad.p[0] + x, pad.p[1] + 0.05, pad.p[2] + z], v: [0, 0, 0], ground: false }; if (S.blocked(e.p)) continue;
      if (S.move(e, idle, PLAYER) === 'pad') assert.deepEqual(e.v, pad.v, `pad ${pad.p} of ${l.id}`);
    }
  }
}
// and Sunder's nine others are where they were, with the same speeds
S.setLevel(sunder);
assert.deepEqual(S.pads.filter((p) => !p.path).map((p) => [...p.p, ...p.v.map((v) => +v.toFixed(2))].join(' ')), [
  '-88 0 46 -10.63 23.32 -1.93', '-103 0 -64 -1.1 29.93 -6.58', '22 8 -102 0 25.92 11.2', '10 0 -12 -8.07 21.91 -6.56', '-20 0 58 -6.9 21.17 -5.42',
  '-64 0 72 10.3 25.92 -4.48', '120 0 20 -0.75 26.53 -9.78', '20 0 2 0 29.39 6.29', '-44 0 -20 -3.93 29.39 0']);
console.log(`the ${others} other pads of all levels throw as before`);
