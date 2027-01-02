// @scry.entry
// id: code.arena-sirocco-tunnel-test~b1466247
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tunnel", "tunnel", "topic:bridge", "bridge", "sirocco", "topic:testing", "testing"]
// summary: >
//   Tests the bridge and tunnel into each base of Sirocco: people run through both ways, also a little beside the middle;
//   neither vehicle gets past the posts, and both drive under the bridge; whoever is on the bridge is in the open and whoever
//   is in the tunnel is not; no wall of it is unseen or has a hole; the hillside above is solid where it is drawn; and bots
//   use it in matches. Also: headroom, posts, holes, see through, drawn and gone, flag route, test-sirocco-tunnel.js.
// applies: >
//   changing Sirocco's bridge or tunnel, or the bunker's upper floor
// seeded_questions:
//   - "What is checked about the tunnel into Sirocco's bases?"
//   - "sirocco tunnel test"
// @scry.entry.end
// The bridge and the tunnel into each base of Sirocco (sirocco-tunnel.js). That both sides match is in test-sirocco.js.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';
import { HIGH, HEAD, MOUTH, along } from './sirocco-tunnel.js';
import { UPPER, FLOOR, PAD, NEST, part } from './sirocco-bunker.js';
import level from './level.js';

let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const l = S.allLevels(level).find((x) => x.id === 'sirocco'); S.setLevel(l);
const G = S.ground, g = graph(l), DT = 1 / 125, sees = (a, b) => { const d = b.map((v, i) => v - a[i]), far = Math.hypot(...d); return S.rayWorld(a, d.map((v) => v / far)) > far - 0.3; };
const spot = (k, off = 0) => { const [dx, dz] = [MOUTH[0] - HEAD[0], MOUTH[1] - HEAD[1]], n = Math.hypot(dx, dz); return [HEAD[0] + dx * k - dz / n * off, HEAD[1] + dz * k + dx / n * off]; }; // on the bridge: how far along it, 0 to 1, and metres beside its middle
const top = (x, z) => HIGH + 4 - S.rayWorld([x, HIGH + 4, z], [0, -1, 0]);
for (const s of [1, -1]) { // s: 1 for side A, -1 for side B
  const at = (x, y, z) => [x * s, y, z * s], on = (k, up = 0, off = 0) => { const [x, z] = spot(k, off), p = at(x, 0, z); p[1] = top(p[0], p[2]) + up; return p; };
  const run = (from, pts, sec = 15) => { // where someone is held up on the way through `pts`, or null
    const e = { p: [from[0], from[1] + 0.05, from[2]], v: [0, 0, 0], ground: false }; let k = 0;
    for (let i = 0; i < 125 * sec; i++) { const to = pts[k]; if (Math.hypot(to[0] - e.p[0], to[2] - e.p[2]) < 1.2 && Math.abs(to[1] - e.p[1]) < 1.3 && ++k === pts.length) return null; S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - pts[k][0], e.p[2] - pts[k][2]) }, DT); }
    return e.p.map((v) => +v.toFixed(1));
  };
  const inside = [[-168.4, HIGH, 41], [-175, HIGH, 41], [-175, UPPER, 28.6], [-175, UPPER, 18.5], [-175, UPPER, 14.4], [-172, UPPER, 9]].map((p) => at(...p)), over = [0.03, 0.2, 0.4, 0.6, 0.8, 1].map((k) => on(k));
  for (const off of [-0.5, 0, 0.5]) { // on foot, both ways, without a jump, also a little beside the middle
    const block = at(-116 + off, 0, 53.5 + off); block[1] = G.height(block[0], block[2]); let held = run(block, [...over.map((p) => [p[0], p[1], p[2] + off]), ...inside]); assert(!held, `in over the bridge, ${off} m beside the middle: held up at ${held}`);
    held = run(at(-172 + off, UPPER, 9), [...[...inside].reverse(), ...[...over].reverse().map((p) => [p[0], p[1], p[2] + off]), block]); assert(!held, `out of the base, ${off} m beside the middle: held up at ${held}`);
  }
  { // off the landing onto the stairs, and so to the lower floor, where the flag stands
    const held = run(at(-175, UPPER, 18.5), [at(-170.5, FLOOR + 1, 18.5), at(-174.7, FLOOR, 18.5), at(-174.7, FLOOR, 9.7), at(-174.7, FLOOR, 0), at(-161.3, FLOOR, 0)]); assert(!held, `from the landing down to the flag: held up at ${held}`);
  }
  { // routes: from the gully block into the base over the bridge, and from the pad still by the trench
    const ways = (from, to) => route(g, from, to).slice(1).flatMap((q, i, r) => { const o = i ? r[i - 1] : from; return [0.25, 0.5, 0.75, 1].map((k) => { const p = q.map((v, c) => o[c] + (v - o[c]) * k); return along(p) ?? part(p); }); });
    const block = at(-116, G.height(-116 * s, 53 * s), 53), w1 = ways(block, at(-161.3, UPPER, 0)), w2 = ways(on(0.2), at(-161.3, FLOOR, 0)); // to the flag the trench is as short from the block itself
    assert(['bridge', 'tunnel', 'upper floor'].every((k) => w1.includes(k)) && !w1.includes('trench'), `from the gully block to the upper floor: ${w1}`); assert(['tunnel', 'lower floor'].every((k) => w2.includes(k)) && !w2.includes('trench'), `from the bridge to the flag: ${w2}`);
    assert(ways(at(-161.3, UPPER, 0), block).includes('bridge'), 'not out by the bridge');
    const w = ways(at(-134, PAD, 5), at(-161.3, FLOOR, 0)); assert(w.includes('trench') && !w.includes('tunnel'), `from the pad: ${w}`);
  }
  { // no walls and no roof on the bridge: seen from the pad, the field and the crow's nest. In the tunnel nobody is seen from there
    for (const k of [0.25, 0.4, 0.55, 0.7, 0.85]) {
      const e = on(k, 1.6); assert(S.rayWorld(e, [0, 1, 0]) > 100, 'a roof over the bridge'); for (const d of [[0.26, 0, 0.965], [-0.26, 0, -0.965]]) assert(S.rayWorld(e, d) > 15, `a wall beside the bridge at ${e}`);
      for (const from of [at(-165, NEST + 1.6, 13), at(-128, PAD + 1.6, 8), [-138 * s, G.height(-138 * s, 82 * s) + 1.6, 82 * s]]) assert(sees(from, on(k, 1.2)), `from ${from} nobody sees who is on the bridge at ${k}`);
    }
    for (const p of [[-175, HIGH + 1.2, 38], [-175, UPPER + 1.2, 27], [-175, UPPER + 1.2, 18.5]]) for (const from of [on(0.1, 1.6), on(0.6, 1.6), on(0.95, 1.6), at(-165, NEST + 1.6, 13)]) assert(!sees(from, at(...p)), `${p} is seen from ${from}`);
  }
  { // room over their heads, and walls that can be seen and have no hole: whatever a look from inside meets is drawn, but for the light at the mouth
    const mil = l.boxes.filter((b) => b.mil);
    for (const [x, y, z] of [[-169, HIGH, 41], [-171, HIGH, 39.6], [-171, HIGH, 42.4], [-173.5, HIGH, 41], [-176.4, HIGH, 42.4], [-175, HIGH, 39.5], [-175, HIGH - 1, 36.4], [-175, UPPER + 1.4, 33], [-175, UPPER + 0.5, 30.3], [-176.4, UPPER, 28], [-173.6, UPPER, 25], [-175, UPPER, 22.5], [-175, UPPER, 18.5], [-175, UPPER, 15.7]]) {
      const o = at(x, y, z), up = S.rayWorld([o[0], y + 1.2, o[2]], [0, 1, 0]) + 1.2, down = S.rayWorld([o[0], y + 1.2, o[2]], [0, -1, 0]); assert(up > 2.7 && up < 5 && down > 0.5 && down < 1.9, `at ${o}: ${down - 1.2} m down and ${up} up`);
      for (let a = 0; a < 48; a++) for (const e of [-1.2, -0.5, -0.1, 0.3, 0.8, 1.3]) {
        const eye = [o[0], y + 1.5, o[2]], d = [Math.cos(a * Math.PI / 24) * Math.cos(e), Math.sin(e), Math.sin(a * Math.PI / 24) * Math.cos(e)], far = S.rayWorld(eye, d), end = eye.map((v, i) => v + d[i] * far); if (end[0] * s > -167.5) continue; // out of the mouth
        assert(mil.some((b) => end.every((v, i) => v > b.min[i] - 0.02 && v < b.max[i] + 0.02)), `from ${eye} a look ends at ${end.map((v) => +v.toFixed(2))}, where nothing is drawn`);
      }
    }
  }
  for (const kind of ['buggy', 'bike']) { // vehicles: under the bridge, yes; onto it past the posts, or into the tunnel, no
    const K = V.KINDS[kind], drive = (c, to, sec, each, jump) => { for (let i = 0; i < 125 * sec; i++) { const yaw = Math.atan2(c.p[0] - to[0], c.p[2] - to[2]); V.drive(c, { f: 1, s: 0, jump: jump?.(i) ?? false, yaw }, DT); if (each(c)) return true; } return false; };
    const car = (p, to) => ({ kind, p: [...p], v: [0, 0, 0], yaw: Math.atan2(p[0] - to[0], p[2] - to[2]) });
    for (const x of [-139, -144, -148]) { const a = at(x, 0, 66), b = at(x, 0, 32); a[1] = G.height(a[0], a[2]) + 0.3; assert(drive(car(a, b), b, 6, (c) => Math.abs(c.p[2] - b[2]) < 4), `the ${kind} does not get under the bridge at ${x}`); }
    for (const off of [-2, -1, 0, 1, 2]) for (const jump of [undefined, (i) => i % 200 > 100]) { // from the gully block, at a run
      const to = on(0.9, 0, off), c = car(on(0.03, 0.3, off), to); drive(c, to, 6, (c) => { assert(!(along(c.p) === 'bridge' && Math.abs(c.p[0]) > 131 && c.p[1] > HIGH - 0.3), `the ${kind} is past the posts at ${c.p.map((v) => +v.toFixed(1))}, ${off} m beside the middle`); return false; }, jump);
    }
    for (const off of [-1.5, 0, 1.5]) for (const jump of [undefined, (i) => i % 200 > 100]) { const to = at(-176, HIGH, 41), c = car(on(0.6, 0.4, off), to); drive(c, to, 5, (c) => { assert(along(c.p) !== 'tunnel' || Math.abs(c.p[0]) < 169.5, `the ${kind} is in the tunnel at ${c.p}`); return false; }, jump); } // put down on the bridge
    assert(K.tall > 1);
  }
  { // under the bridge there is either room for someone to stand or nothing but rock. Between a slope and the stones close over it bots were wedged for minutes (2027-01-02)
    for (let x = -167.5; x < -115; x += 0.3) for (let z = 36; z < 60; z += 0.3) {
      const p = at(x, 0, z); p[1] = G.height(p[0], p[2]); const o = [p[0], p[1] + 0.05, p[2]], inside = S.around(o).some((b) => o.every((v, i) => v > b.min[i] && v < b.max[i])); if (inside) continue;
      const up = S.rayWorld(o, [0, 1, 0]); assert(up > S.HEIGHT + 0.1, `only ${up.toFixed(2)} m between the ground and the bridge at ${o.map((v) => +v.toFixed(1))}`);
    }
  }
  { // the hillside over the tunnel: a shot stops where the rock is drawn, or up to a little below it, and never goes through to the tunnel
    const { x: X, z: Z, step, w } = l.ground, h = [...l.ground.h]; for (const [k, y] of l.land.drawn) h[k] = y;
    const seen = (x, z) => { const u = (x - X) / step, v = (z - Z) / step, i = Math.floor(u), j = Math.floor(v), k = j * w + i, a = u - i, b = v - j; return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + w] - h[k]) * b : h[k + w + 1] + (h[k + w] - h[k + w + 1]) * (1 - a) + (h[k + 1] - h[k + w + 1]) * (1 - b); };
    let worst = 0; for (let x = -179.8; x < -168; x += 0.37) for (let z = 24.7; z < 44.9; z += 0.37) { const hit = 60 - S.rayWorld([x * s, 60, z * s], [0, -1, 0]), y = seen(x * s, z * s); if (x > -171 && z > 37) { assert(hit > HIGH + 3, `a hole over the mouth at ${x}, ${z}`); continue; } worst = Math.max(worst, y - hit); assert(y - hit < 7 && (hit > HIGH + 3.5 || (x > -171 && y - hit < 5)), `at ${x}, ${z} the rock is drawn at ${y} and stops a shot at ${hit}`); }
    console.log(`side ${s > 0 ? 'A' : 'B'} ok: the rock over the tunnel stops shots at most ${worst.toFixed(1)} m under where it is drawn`);
  }
}
{ // bots alone, everyone for themselves, for a third of an hour: they use it, and do not get stuck in it. In Capture the Flag they hardly do, as the trench is the shorter way to the flag
  const real = Date.now; let now = 9e11; Date.now = () => now;
  try {
    const st = { level: 'sirocco', bots: 10 }, sim = create(st, level, { cast() {}, send() {} }), been = { bridge: 0, tunnel: 0, trench: 0 }, since = {}, last = {}; let through = 0, longest = 0, where;
    for (let i = 0; i < 3600 * 20; i++) {
      now += 1000 / 60; sim.tick(1 / 60, now); if (i % 15) continue;
      for (const p of Object.values(st.players)) {
        const k = p.dead || p.car ? null : along(p.p) ?? part(p.p); if (k in been) been[k] += 0.25; if (k && last[p.id] && k !== last[p.id] && [k, last[p.id]].sort().join() === 'bridge,tunnel') through++; last[p.id] = k;
        if (k !== 'bridge' && k !== 'tunnel') { delete since[p.id]; continue; } const a = since[p.id] ??= { p: [...p.p], t: now }; if (Math.hypot(...p.p.map((v, c) => v - a.p[c])) > 3) { a.p = [...p.p]; a.t = now; } if (now - a.t > longest) { longest = now - a.t; where = p.p.map(Math.round); }
      }
    }
    assert(through > 2 && been.trench > 30 && longest < 15000, `bots went through ${through} times, ${JSON.stringify(been)} s, once still for ${longest} ms at ${where}`);
    console.log(`sirocco tunnel ok: in twenty minutes bots went through the mouth ${through} times; seconds: ${JSON.stringify(been)}; longest still ${(longest / 1000).toFixed(1)} s at ${where}`);
  } finally { Date.now = real; }
}
{ // no hole in the picture of the hillside: along the edge of every square that is left out, rock boxes reach up to the edge of the picture beside it, or the building hides it
  const { x: X, z: Z, step, w } = l.ground, h = [...l.ground.h]; for (const [k, y] of l.land.drawn) h[k] = y;
  const crag = l.boxes.filter((b) => b.mil === 'crag'); assert.equal(l.land.gone.length, 8);
  for (const k of l.land.gone) for (let i = 0; i <= 4; i++) { const back = k % w * step + X < 0 ? 0 : 1, x = X + (k % w + back) * step, j = Math.floor(k / w), z = Z + (j + i / 4) * step, y = h[j * w + k % w + back] + (h[(j + 1) * w + k % w + back] - h[j * w + k % w + back]) * i / 4; // the edge further back in the rock
    if (Math.abs(z) < 37 || Math.abs(x) > 172) continue; assert(crag.some((b) => x > b.min[0] && x < b.max[0] && z > b.min[2] - 0.01 && z < b.max[2] + 0.01 && b.max[1] > y), `a hole in the rock over the mouth at ${[x, y.toFixed(1), z]}`); }
}
