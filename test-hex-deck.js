// @scry.entry
// id: code.arena-hex-deck-test~4019fc4a
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:walkways", "walkways", "topic:hexagon", "hexagon", "lip", "topic:testing", "testing"]
// summary: >
//   Tests of the hexagon platforms round ArenaCraft's great trees and of the wooden floor lips along them and the walkways: the shape is a regular
//   hexagon, its slats cover it and wind outward with a cap along each edge, nobody runs or wanders over a lip, a jump goes over it, shots stop at
//   it and bounce off it. Also: test-hex-deck.js, lip test, rail test, random walkers, run off a platform.
// applies: >
//   changing hex-deck.js, tree-walks.js or lips.js, moving a walkway or a tree platform
// seeded_questions:
//   - "Can anyone walk off Mirewood's tree platforms?"
//   - "Do shots stop at the wooden floor lips?"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { onFloor, WIDE } from './tree-walks.js';
import { ACROSS, CORNER, HOLE, inside, slats, solids } from './public/hex-deck.js';
import { LIP, THICK } from './public/lips.js';
import { facing } from './rail-bounce.js';
S.checkLevel(level);
const still = { f: 0, s: 0, jump: false, yaw: 0 }, show = (p) => p.map((v) => v.toFixed(2)).join(', '), body = (p, v = [0, 0, 0]) => ({ p: [p[0], p[1] + 0.01, p[2]], v: [...v], ground: true }), to = (d) => Math.atan2(-d[0], -d[1]);
const area = (pts) => Math.abs(pts.reduce((s, a, i) => { const b = pts[(i + 1) % pts.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;

{ // ---------- the shape ----------
  const hex = (r) => 2 * Math.sqrt(3) * r * r, all = slats(), caps = all.filter((s) => s.cap), rest = all.filter((s) => !s.cap), off = (p, side) => p[0] * Math.cos(side * Math.PI / 3) + p[1] * Math.sin(side * Math.PI / 3);
  for (const { side, pts } of all) { const d = pts.map((p) => off(p, side)); assert(Math.abs(d[0] - d[3]) < 1e-9 && Math.abs(d[1] - d[2]) < 1e-9 && d[1] - d[0] > 0.3 && d[1] - d[0] < 0.5, 'a slat is not parallel to its edge'); }
  const covered = all.reduce((s, x) => s + area(x.pts), 0); assert(Math.abs(covered - hex(ACROSS) + hex(HOLE)) < 1e-6, `the slats cover ${covered} square metres`);
  assert.equal(caps.length, 6); for (const c of caps) { assert(Math.abs(Math.hypot(c.pts[1][0] - c.pts[2][0], c.pts[1][1] - c.pts[2][1]) - CORNER) < 1e-9, 'a cap is not as long as its edge'); assert(Math.abs(off(c.pts[1], c.side) - ACROSS) < 1e-9); }
  rest.slice(1).forEach((s, i) => assert.equal(s.side, (rest[i].side + 1) % 6, 'the slats do not go round'));
  // each lies against the end of the one before: the middle of every next one is further round and, over a whole turn, further out
  const mid = (s) => s.pts.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]); rest.slice(6).forEach((s, i) => assert(Math.hypot(...mid(s)) > Math.hypot(...mid(rest[i])) + 0.3));
  for (const turn of [0, 1]) for (let a = 0; a < 6.28; a += 0.01) { const x = Math.cos(a), z = Math.sin(a); let edge = 0, solid = 0; for (let r = 3; r < 5; r += 0.01) { if (inside({ x: 0, z: 0, turn }, x * r, z * r) > 0) edge = r; if (solids(turn).some(([w, d]) => Math.abs(x * r) <= w && Math.abs(z * r) <= d)) solid = r; } assert(Math.abs(edge - solid) < 0.19, `the solid edge is ${solid}, the drawn one ${edge} at ${a}`); }
  console.log(`a platform is ${(ACROSS * 2).toFixed(1)} m from side to side and ${(CORNER * 2).toFixed(1)} m from corner to corner, ${all.length} slats`);
}

const seen = {};
for (const id of ['mirewood', 'sandbox']) {
  const l = S.allLevels(level).find((x) => x.id === id); S.setLevel(l);
  const { floors } = l.walks, boards = l.lips.filter((q) => q.board), on = (x, z, y, m = 0) => floors.some((f) => f.y === y && onFloor(f, x, z, m)), near = (x, z, y) => floors.find((f) => f.hex?.open && f.y === y && inside(f.hex, x, z) > -1);
  const atOpen = (p, y) => { const f = near(p[0], p[2], y); return !!f && (p[0] - f.hex.x) * f.hex.open[0] + (p[2] - f.hex.z) * f.hex.open[1] > ACROSS - 0.75; }; // at the side of a platform half way that has no lip
  const places = function* (step) { for (const { y, pts } of boards) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; for (let s = Math.min(step, n) / 2; s < n; s += step) yield { p: [a[0] + d[0] * s, y, a[1] + d[1] * s], in: [-d[1], d[0]], far: Math.min(s, n - s) }; } };

  { // ---------- a lip stands along every edge, and nowhere else ----------
    let n = 0; for (const q of places(0.25)) { const at = (m) => on(q.p[0] + q.in[0] * m, q.p[2] + q.in[1] * m, q.p[1]); assert(at(0.02) && at(-0.02), `the lip at ${show(q.p)} is not on the floor`); if (q.far > 0.4) assert(!at(-0.1), `floor outside the lip at ${show(q.p)}`); n++; }
    for (const f of floors) for (let x = f.x0; x <= f.x1; x += 0.1) for (let z = f.z0; z <= f.z1; z += 0.1) if (onFloor(f, x, z, -0.1) && !S.blocked([x, f.y + 0.02, z])) assert(S.rayWorld([x, f.y + 0.5, z], [0, -1, 0]) < 0.51, `a hole in the floor at ${show([x, f.y, z])}`);
    for (const f of floors) if (!f.hex) assert(Math.abs((f.along ? f.x1 - f.x0 : f.z1 - f.z0) - 2 * WIDE) < 0.011);
  }
  { // ---------- running at it ----------
    let n = 0, over = 0, late = 0, tries = 0; for (const q of places(1)) {
      const from = [q.p[0] + q.in[0] * 1.3, q.p[1], q.p[2] + q.in[1] * 1.3]; if (S.blocked([from[0], from[1] + 0.02, from[2]]) || !on(from[0], from[2], q.p[1])) continue;
      for (const dt of [1 / 125, 1 / 30]) for (const more of [{}, { swift: true }, { low: true }]) for (let a = -1.4; a <= 1.41; a += 0.35) {
        const c = Math.cos(a), s = Math.sin(a), e = { ...body(from), ...more }, yaw = to([-q.in[0] * c + q.in[1] * s, -q.in[1] * c - q.in[0] * s]); n++;
        for (let t = 0; t < 0.9; t += dt) { S.move(e, { ...still, f: 1, yaw, crouch: !!more.low }, dt); if (atOpen(e.p, q.p[1])) break; } if (!atOpen(e.p, q.p[1])) assert(e.ground && Math.abs(e.p[1] - q.p[1]) < 0.02, `over the lip at ${show(q.p)}, angle ${a.toFixed(2)}: ${show(e.p)}`);
      }
      const jump = body(from), yaw = to([-q.in[0], -q.in[1]]); for (let t = 0; t < 1; t += 1 / 125) S.move(jump, { ...still, f: 1, yaw, jump: t < 0.05 }, 1 / 125); if ((jump.p[0] - q.p[0]) * q.in[0] + (jump.p[2] - q.p[2]) * q.in[1] < -0.5) over++; else assert(on(jump.p[0], jump.p[2], q.p[1], 0.5) || S.blocked([jump.p[0] - q.in[0] * 0.05, jump.p[1], jump.p[2] - q.in[1] * 0.05]), `a jump at ${show(q.p)} ends at ${show(jump.p)}`); tries++;
    }
    console.log(`${id}: ${n} runs at the lips at every angle, nobody goes over; a jump goes over at ${over} of ${tries} places`); assert(over > tries * 0.9);
  }
  { // ---------- wandering about without a jump ----------
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; let walked = 0;
    for (let n = 0; n < (id === 'mirewood' ? 400 : 60); n++) {
      const f = floors[n % floors.length]; let p; do p = [f.x0 + rnd() * (f.x1 - f.x0), f.y, f.z0 + rnd() * (f.z1 - f.z0)]; while (!on(p[0], p[2], f.y, -0.7) || S.blocked([p[0], p[1] + 0.02, p[2]])); const e = { ...body(p), swift: n % 3 === 0 }; let yaw = rnd() * 6.3, turn = 0;
      for (let i = 0; i < 1200; i++) { if (rnd() < 0.02) { yaw += (rnd() - 0.5) * 4; turn = (rnd() - 0.5) * 0.1; } yaw += turn; const was = [...e.p]; S.move(e, { ...still, f: 1, yaw }, 1 / 60); walked += Math.hypot(e.p[0] - was[0], e.p[2] - was[2]); if (atOpen(e.p, f.y)) break; assert(Math.abs(e.p[1] - f.y) < 0.02 && on(e.p[0], e.p[2], f.y), `walked off at ${show(was)}, to ${show(e.p)}`); }
    }
    console.log(`${id}: people wander ${(walked / 1000).toFixed(1)} km about the platforms and walkways without a jump, and none falls off`);
  }
  { // ---------- shots: from both sides, from above; over it they pass ----------
    let n = 0; for (const q of places(0.7)) { if (q.far < 0.3) continue;
      for (const s of [1, -1]) for (const slant of [-0.6, 0, 0.6]) { const d = [-q.in[0] * s + q.in[1] * slant, 0, -q.in[1] * s - q.in[0] * slant], k = Math.hypot(...d), u = d.map((v) => v / k), o = (up) => [q.p[0] - u[0], q.p[1] + up, q.p[2] - u[2]], far = S.rayWorld(o(LIP / 2), u), want = 1 - THICK / 2 * k; if (Math.abs(far - want) > 1e-6) { assert(far < want, `a shot passes the lip at ${show(q.p)}`); continue; } // something stands before it
        n++; assert(!(S.rayWorld(o(LIP + 0.02), u) < 1.1) || S.blocked([q.p[0], q.p[1] + LIP + 0.02, q.p[2]], 0.01, 0.1), `a shot over the lip at ${show(q.p)} is stopped`);
        const face = facing(o(LIP / 2), u, far); assert(face && Math.abs(face[0] - q.in[0] * s) < 0.01 && Math.abs(face[2] - q.in[1] * s) < 0.01 && face[1] === 0, `it bounces off ${face} at ${show(q.p)}`); }
      const down = [q.p[0], q.p[1] + 1, q.p[2]]; assert(Math.abs(S.rayWorld(down, [0, -1, 0]) - 1 + LIP) < 1e-6); assert.deepEqual(facing(down, [0, -1, 0], 1 - LIP), [0, 1, 0].map((v) => v + 0));
    }
    console.log(`${id}: ${n} shots stop at the lips and would bounce off them`); assert(n > 100);
  }
  if (id === 'mirewood') { // ---------- seeing over it: from how far behind a lip one sees the ground beside the walkway ----------
    const f = floors.find((x) => x.along === 0 && x.x1 - x.x0 > 15), x = (f.x0 + f.x1) / 2; for (const [what, high] of [['a rail of 0.75 m', 0.75], [`the lip of ${LIP} m`, LIP]]) { const back = S.HALF + THICK, drop = S.EYE - high; seen[what] = (back * (f.y + S.EYE - S.ground.height(x, f.z1 + 5)) / drop).toFixed(1); }
    console.log(`right behind the edge one sees the ground from ${Object.entries(seen).map(([k, v]) => `${v} m out on, over ${k}`).join('; ')}`);
  }
}
console.log('hexagon platforms and floor lips ok');
