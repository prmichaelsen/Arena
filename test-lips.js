// @scry.entry
// id: code.arena-lips-test~e7d609af
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:testing", "testing", "ice-level", "lip"]
// summary: >
//   Checks the thin low lips along edges, in the Sandbox and in the ice level's cavern: nobody runs off over one, at any angle, pace or frame time; a jump goes over;
//   whoever leaps in from outside is not held back by one; a leap to a crow's nest with the keys held stays there; shots pass; and one runs straight from the lower
//   bridge to the way up in the north. Also: test-lips.js, falling off a bridge, landing, slide, wedge, corner, stutter.
// applies: >
//   changing lips.js or move(), the cavern's bridges or the crow's nests, putting a lip somewhere
// seeded_questions:
//   - "What checks that the lips hold people on the ice bridges?"
//   - "test-lips.js"
// @scry.entry.end
// `node test-lips.js`, a few seconds.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { LIP, THICK } from './public/lips.js';
import { nests } from './ice-plan.js';
import level from './level.js';

S.checkLevel(level);
const at = (id) => { const l = S.allLevels(level).find((x) => x.id === id); S.setLevel(l); return l; }, EDGE = S.HALF + THICK / 2;
const body = (p, v = [0, 0, 0], ground = true) => ({ p: [...p], v: [...v], ground });
const run = (e, yaw, t, dt = 1 / 125, more) => { for (let s = 0; s < t; s += dt) S.move(e, { f: 1, s: 0, jump: false, yaw, ...more?.(e) }, dt); return e; };
const facing = (d) => Math.atan2(-d[0], -d[1]); // the yaw that runs along [x, z]
// places along a lip, `step` metres apart, each with the way towards the floor
function* along({ pts, y }, step = 1) { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz); for (let s = step / 2; s < n; s += step) yield { p: [a[0] + dx * s / n, y, a[1] + dz * s / n], way: [-dz / n, dx / n] }; } }
const free = (p) => !S.blocked(p) && !(S.ground && S.ground.height(p[0], p[2]) > p[1]);

{ // in the Sandbox, on the orange deck
  const l = at('sandbox'), own = l.lips.filter((x) => !x.board), [q] = own; let n = 0; assert.equal(own.length, 1); // the wooden ones are in test-hex-deck.js
  for (const { p, way } of along(q, 3)) { if (Math.abs(p[2] + 20) > 4) continue; // not so near its ends that one runs past them
    for (const dt of [1 / 125, 1 / 60, 1 / 30]) for (let a = -1.5; a <= 1.5; a += 0.25) { // at any angle
      const c = Math.cos(a), s = Math.sin(a), d = [-way[0] * c + way[1] * s, -way[1] * c - way[0] * s], e = run(body([p[0] + way[0] * 3, q.y + 0.01, p[2] + way[1] * 3]), facing(d), 0.3, dt); n++;
      assert(e.p[0] > p[0] + EDGE - 0.01 && Math.abs(e.p[1] - q.y) < 0.01, `over the lip at ${a}: ${e.p}`);
      if (Math.abs(a) === 1 && dt === 1 / 125) assert(Math.abs(e.p[2] - p[2]) > 2.5, `it does not slide along the lip: ${e.p}`); // runs on along it, and does not stick
    }
    const over = run(body([p[0] + 2, q.y + 0.01, p[2]]), facing([-1, 0]), 0.9, 1 / 125, (e) => ({ jump: e.ground && e.p[0] < p[0] + 1 })); assert(over.p[0] < p[0] - 1, 'a jump goes over it');
    const late = [0, 1 / 8, 1].map((wait) => { let t = null; const e = body([p[0] + 4, q.y + 0.01, p[2]]); for (let i = 0; i < 400; i++) { const jump = t === null ? false : e.ground && t >= wait; if (e.p[0] < p[0] + EDGE + 0.01) t = (t ?? 0) + 1 / 125; S.move(e, { f: 1, s: 0, jump, yaw: facing([-1, 0]) }, 1 / 125); if (!e.ground && e.v[1] > 0) break; } return -e.v[0]; });
    assert(late[0] > 15 && late[1] > 15 && late[2] < 5, `who jumps a moment after running into it goes on at ${late} m/s`);
    const into = run(body([p[0] - 0.9, q.y + 0.12, p[2]], [12, 2, 0], false), facing([1, 0]), 0.3); assert(into.p[0] > p[0] + 1 && into.p[1] > q.y - 0.01, `held back from outside: ${into.p}`);
    const pushed = body([p[0] + 2, q.y + 0.01, p[2]], [-25, 0, 0]); for (let i = 0; i < 120; i++) S.move(pushed, { f: 0, s: 0, jump: false, yaw: 0 }, 1 / 125); assert(pushed.p[0] > p[0], 'somebody pushed along the floor goes over it');
    assert(S.rayWorld([p[0] + 3, q.y + LIP / 2, p[2]], [-1, 0, 0]) > 5, 'it stops a shot');
  }
  console.log(`Sandbox: ${n} runs at the lip at every angle, none over it; a jump goes over, and who comes from outside is let in`);
}
{ // in the cavern: every edge holds, all along it
  const l = at('ice'); let n = 0; assert.equal(l.lips.length, 7);
  for (const q of l.lips) for (const { p, way } of along(q, 0.5)) {
    const from = [p[0] + way[0] * 1.5, q.y + 0.03, p[2] + way[1] * 1.5]; if (!free(from)) continue;
    for (let a = -1.4; a <= 1.4; a += 0.35) { const c = Math.cos(a), s = Math.sin(a), e = run(body(from), facing([-way[0] * c + way[1] * s, -way[1] * c - way[0] * s]), 1.2); n++; assert(e.p[1] > q.y - 1, `off the edge at ${p.map((v) => v.toFixed(1))}, ${a.toFixed(2)}: ${e.p}`); }
  }
  // along the bridges, leaning on the lip all the way and into the walls at both ends
  for (const [y, from, d] of [[0, [6, 0], [1, 0.5]], [0, [6, 0], [1, -0.5]], [0, [6, 0], [-1, 0.5]], [0, [6, 0], [-1, -0.5]], [-10, [6, 9], [0.5, 1]], [-10, [6, 9], [-0.5, 1]], [-10, [6, -9], [0.5, -1]], [-10, [6, -9], [-0.5, -1]]]) { const e = run(body([from[0], y + 0.03, from[1]]), facing(d), 4); assert(e.p[1] > y - 1, `off the end of a bridge: ${e.p}`); }
  // and from the approaches, along either wall, onto the big bridge
  for (const s of [-1, 1]) for (const [x, to] of [[-44, 1], [50, -1]]) for (const lean of [0.05, 0.2, 0.5]) { const e = run(body([x, S.ground.height(x, 1) + 0.05, 1]), facing([to, s * lean]), 4); assert(e.p[1] > -1, `from the approach into the pit: ${e.p}`); }
  console.log(`cavern: ${n} runs at the edges of both bridges, both nests and the firing ledge, nobody falls`);
  // leaps from the big bridge to the nests with the key held all the time, from several places and with no care at all: who reaches the nest stays on it
  const leaps = (lips) => { S.setLevel({ ...l, lips }); let on = 0, stay = 0; for (const { p: [x, z, y], size } of nests) { const s = Math.sign(z); for (let u = -6; u <= 6; u += 0.5) for (let aim = -2; aim <= 2; aim += 0.5) for (const back of [0.6, 1, 2]) {
    const e = body([x + u, 0.02, s * (6 - back - 4)]), yaw = facing([x + aim - x - u, z - e.p[2]]); let jumped = false, hit = false;
    for (let i = 0; i < 300; i++) { const jump = !jumped && Math.abs(e.p[2]) > 6 - back; jumped ||= jump; S.move(e, { f: 1, s: 0, jump, yaw }, 1 / 125); if (jumped && !jump && e.ground && Math.abs(e.p[1] - y) < 0.05 && Math.abs(e.p[0] - x) < size[0] / 2 + S.HALF) hit = true; }
    if (hit) { on++; if (Math.abs(e.p[1] - y) < 0.1) stay++; else if (process.env.SAY && lips.length) console.log(u, aim, back, x, e.p); } } } return [on, stay]; };
  const without = leaps([]), held = leaps(l.lips); S.setLevel(l);
  console.log(`leaps to the nests with the key held: ${held[0]} land and ${held[1]} stay; without the lips ${without[0]} and ${without[1]}`);
  assert(held[0] >= without[0] && held[1] > held[0] * 0.95 && without[1] < without[0] * 0.7); // the rest graze a nest's back corner from the side, and were never on it
}
{ // the corner by the way up in the north: straight across it, both ways, without a jump, and quicker than round it
  const A = [9.6, -9.97, -17], B = [19, -9.97, -33], go = (a, b) => { const e = body(a); let t = 0; while (Math.hypot(b[0] - e.p[0], b[2] - e.p[2]) > 0.8) { S.move(e, { f: 1, s: 0, jump: false, yaw: facing([b[0] - e.p[0], b[2] - e.p[2]]) }, 1 / 125); assert(e.p[1] > -10.6, `falls at ${e.p}`); if ((t += 1 / 125) > 3) assert.fail(`stuck at ${e.p}`); } return t; };
  const straight = Math.hypot(B[0] - A[0], B[2] - A[2]) / S.SPEED, t = [go(A, B), go(B, A)]; console.log(`between the lower bridge and the way up: ${t.map((v) => v.toFixed(2)).join(' and ')} s, ${straight.toFixed(2)} s as the crow flies`); assert(Math.max(...t) < straight + 0.35);
}
