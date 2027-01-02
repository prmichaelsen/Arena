// @scry.entry
// id: code.arena-sirocco-bunker-test~71a2e4b7
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:bunker", "bunker", "sirocco", "topic:testing", "testing"]
// summary: >
//   Tests the bunkers behind Sirocco's bases: the way in and out for people and bots, what can be shot and seen through the
//   slits and from the crow's nest, that nobody jumps from the top onto the rim of the map, and the light inside. Also:
//   bot-only match, stuck bots, firing slit, hatch, crow's nest cover.
// applies: >
//   changing the Sirocco bunkers
// seeded_questions:
//   - "What is checked about the Sirocco bunkers?"
//   - "sirocco bunker test"
// @scry.entry.end
// The bunkers of Sirocco (sirocco-bunker.js). That both sides match and that every route can be walked both ways is in test-sirocco.js.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';
import { FLOOR, PAD, UPPER, DECK, TOP, NEST, part, wing } from './sirocco-bunker.js';
import { patches } from './public/bunker.js';
import * as V from './public/vehicles.js';
import level from './level.js';

const l = S.allLevels(level).find((x) => x.id === 'sirocco'); S.setLevel(l);
const G = S.ground, g = graph(l), turn = ([x, y, z], s) => [x * s, y, z * s];
const sees = (a, b) => { const d = b.map((v, i) => v - a[i]), far = Math.hypot(...d); return S.rayWorld(a, d.map((v) => v / far)) > far - 0.3; };
for (const s of [1, -1]) { // s: 1 for side A, -1 for side B
  const at = (...p) => turn(p, s), parts = (from, to) => { const r = route(g, from, to); assert(r, `no way from ${from} to ${to}`); return new Set(r.slice(1).flatMap((q, i) => Array.from({ length: 9 }, (_, k) => part(q.map((v, c) => r[i][c] + (v - r[i][c]) * k / 8))))); };
  { // the way in is the trench: from the pad and from the open ground, through the door at its foot, and up inside
    for (const from of [at(-134, PAD, 5), at(-108, G.height(-108, 0), 0)]) { const way = parts(from, at(-161.3, UPPER, 0)); for (const p of ['trench', 'lower floor', 'inner stairs', 'upper floor']) assert(way.has(p), `not through the ${p}: ${[...way]}`); }
    const up = parts(at(-161.3, UPPER, 0), at(-165.8, NEST, 10)); for (const p of ['hatch stairs', 'top', 'nest stairs', 'nest']) assert(up.has(p), `the crow's nest, not by the ${p}: ${[...up]}`);
    assert(parts(at(-161.3, UPPER, 0), at(-150, G.height(-150, -78), -78)).has('path'), 'no way out over the top');
    assert(!sees(at(-134, PAD + 1.6, 5), at(-149, FLOOR + 1.6, 5)), 'the trench does not hide anyone'); assert(sees(at(-134, PAD + 1.6, 0), at(-153, FLOOR + 6, 4)), 'the front cannot be seen from the pad');
  }
  for (const kind of ['buggy', 'bike']) for (const z of [-19.5, 19.5]) { // no vehicle gets into the trench, from the front, off the pad or over the wall beside it, and is stuck there; people walk between the posts at its mouth
    for (const [x, zz, tx, tz] of [[-100, z * 1.1, -140, z], [-130, z * 0.3, -130, z * 2], [-122, z * 0.3, -122, z * 2], [-138, z * 0.3, -140, z * 2], [-128, z * 1.7, -132, z]]) {
      const c = { kind, p: at(x, G.over(x * s, zz * s) ? Math.max(G.height(x * s, zz * s), Math.abs(zz) < 15 && x < -124 ? PAD : -9) + 0.1 : PAD, zz), v: [0, 0, 0], yaw: 0 }; c.yaw = Math.atan2(c.p[0] - tx * s, c.p[2] - tz * s);
      for (let i = 0; i < 125 * 4; i++) { V.drive(c, { f: 1, s: 0, jump: i > 200, yaw: Math.atan2(c.p[0] - tx * s, c.p[2] - tz * s) }, 1 / 125); assert(part(c.p) !== 'trench', `a ${kind} from ${x}, ${zz} got into the trench at ${c.p.map(Math.round)}`); }
    }
    const e = { p: at(-112, G.height(-112 * s, z * s) + 0.1, z), v: [0, 0, 0], ground: true }; for (let i = 0; i < 125 * 2; i++) S.move(e, { f: 1, s: 0, jump: false, yaw: s * Math.PI / 2 }, 1 / 125); assert.equal(part(e.p), 'trench', `the posts stop people, at ${e.p}`);
  }
  { // a room over their heads everywhere: someone can jump in the corridors, and the roof is shut but for the hatch
    for (const [x, z] of [[-155, 0], [-168, 0], [-174.7, 9], [-161.3, 10], [-167, 9.7]]) for (const floor of [FLOOR, UPPER]) if (floor === FLOOR || Math.abs(z) > 3 || x > -164) { const up = S.rayWorld(at(x, floor + 0.1, z), [0, 1, 0]); assert(up > 3.6 && up < 4.1, `${up} m over ${x}, ${z}`); }
    assert(S.rayWorld(at(-171, TOP, 0), [0, 1, 0]) > 100, 'the hatch is shut');
  }
  { // the front is half a hexagon: flat in the middle, and on either side a wing that goes back at 40 degrees, with slits in it. What stops a shot is where the wall is drawn
    const front = (y, z) => { const o = at(-148, y, z); return 148 + S.rayWorld(o, [-s, 0, 0]); };
    for (const y of [2, 6.5, 9]) { for (const z of [-8, -4, 4, 8]) assert(Math.abs(front(y, z) - 151) < 0.7, `the middle of the front at ${y}, ${z}: ${front(y, z)}`); for (const z of [-20, -18, -14, -12, 12, 14, 18, 20]) { const far = front(y, z) + wing(z); assert(far > -0.01 && far < 0.3, `the wing at ${y}, ${z} is ${far} m behind where it is drawn`); } }
    for (const z of [-18.5, -13.4, 13.4, 18.5]) assert(front(UPPER + 1.5, z) > 160.5, `no slit in the wing at ${z}`);
    const lay = l.land.prisms.map((q) => JSON.stringify([q.mil, q.y0, q.y1, q.foot.map((p) => p.map((v) => Math.round(v * 100) / 100 + 0)).sort()])), other = l.land.prisms.map((q) => JSON.stringify([q.mil, q.y0, q.y1, q.foot.map((p) => p.map((v) => Math.round(-v * 100) / 100 + 0)).sort()])); assert.deepEqual([...lay].sort(), [...other].sort(), 'the two fronts differ');
  }
  { // the slits: shots go out and in, nobody climbs through, and someone crouching behind one is hidden from the field
    const out = at(-154, UPPER + 1.6, 4), field = at(-110, G.height(-110, 4) + 1.2, 4 * 1); assert(sees(out, at(-100, UPPER + 1.6, 4)), 'no shot through a slit'); assert(!sees(at(-153.2, UPPER + 0.6, 4), field), 'a crouched one can be shot through the slit');
    const e = { p: at(-153.5, UPPER + 0.05, 4), v: [0, 0, 0], ground: true }; for (let i = 0; i < 400; i++) S.move(e, { f: 1, s: 0, jump: i % 90 === 0, crouch: true, yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 }, 1 / 125); assert(Math.abs(e.p[0]) > 152.8, `through a slit, to ${e.p}`);
  }
  { // the crow's nest: a wide view, cover for whoever crouches, a sniper rifle in it
    const eye = at(-163.6, NEST + 1.6, 10); for (const p of [[0, 13.5, 0], [-104, 1.5, 0], [-90, 4, -50], [-116, 9, 53], [-122, PAD + 1, -12]]) assert(sees(eye, at(p[0], Math.max(p[1], G.height(...[p[0] * s, p[2] * s]) + 1.6), p[2])), `the crow's nest does not see ${p}`);
    assert(!sees(at(-163.6, NEST + S.LOW, 10), at(-90, 3, 0)) && !sees(at(-163.6, NEST + S.LOW, 10), at(-20, 13, 30)), 'crouching in the nest does not hide');
    assert(l.items.some((i) => i.gun === 'sniper' && part(i.p) === 'nest' && i.p[0] * s < 0));
  }
  { // nobody jumps from the top or the nest onto the rim of the map, whichever way they run
    for (const from of [[-166, NEST, 10], [-172, TOP, 18], [-172, TOP, -17], [-196, TOP, 0], [-196, TOP, 19], [-196, TOP, -19], [-185, TOP, 18]]) for (let a = 0; a < 32; a++) {
      const e = { p: at(from[0], from[1] + 0.1, from[2]), v: [0, 0, 0], ground: true }, yaw = a * Math.PI / 16;
      for (let i = 0; i < 125 * 5; i++) S.move(e, { f: 1, s: 0, jump: true, yaw }, 1 / 125);
      assert(e.p[1] < NEST + 5.5 && !(e.p[1] > TOP + 1.5 && !part(e.p) && e.ground), `from ${from} onto the rim at ${e.p.map(Math.round)}`);
    }
  }
}
{ // the light: dark corners inside, brighter by a lamp, brightest outside; and not too much of it to work out while someone waits
  const sun = l.land.sun, n = Math.hypot(...sun), all = patches(l.boxes, S, sun.map((v) => v / n)), sum = { in: [0, 0], out: [0, 0] }; let lamp = 0;
  for (const { mil, pos, nor, light } of all) if (mil === 'plate' || mil === 'conc') light.forEach(([sky, day, glow], i) => { const p = pos.slice(i * 3, i * 3 + 3), k = part([p[0], p[1] + 0.1, p[2]]); const o = k === 'lower floor' ? sum.in : k === 'deck' ? sum.out : null; if (nor[i * 3 + 1] < 0.5) return; // floors only
    if (o) { o[0] += sky; o[1]++; } if (k === 'lower floor') { lamp = Math.max(lamp, glow); assert(!day || Math.abs(p[0]) < 156, `sun inside at ${p}`); } });
  assert(sum.in[0] / sum.in[1] < 0.3 && sum.out[0] / sum.out[1] > 0.6 && lamp > 0.5, JSON.stringify([sum, lamp]));
  const tris = all.reduce((k, q) => k + q.pos.length / 9, 0); assert(tris < 24000 && all.length < 44, `${tris} triangles in ${all.length} pieces`); assert(all.every((q) => q.pos.every(Number.isFinite) && q.light.every((x) => x.every(Number.isFinite))));
}
{ // the low crate against the corridor's wall: a bot up there finds a way off. It once ran at the wall behind it for minutes, as every route it saw from there led through that wall
  const real = Date.now; let now = 9e11; Date.now = () => now;
  try {
    const sim = { st: { level: 'sirocco', bots: 1 } }; sim.game = create(sim.st, level, { cast() {}, send() {} }); const pass = (sec, done) => { for (let i = 0; i < sec * 60; i++) { now += 1000 / 60; sim.game.tick(1 / 60, now); if (done?.()) return true; } return false; }; pass(2);
    for (const s of [1, -1]) for (const [x, z] of [[-170.3, 3.9], [-169.1, 3.5], [-168.5, 4.2], [-167.9, 3.7]]) {
      for (const c of sim.st.cars?.list ?? []) c.seats.fill(0); // it may have got into a buggy meanwhile, which would seat it again
      const b = Object.values(sim.st.players).find((p) => p.bot); Object.assign(b, { p: [x * s, 0.27, z * s], v: [0, 0, 0], hp: 100, dead: false, car: undefined, ai: {}, ammo: {} });
      assert(pass(12, () => b.dead || b.car || Math.hypot(b.p[0] - x * s, b.p[2] - z * s) > 4), `a bot stays on the crate at ${x * s}, ${z * s}`);
    }
    console.log('a bot gets off the crate in the corridor');
  } finally { Date.now = real; }
}
{ // twelve minutes of bots alone: they use all of it and do not get stuck in it
  const real = Date.now; let now = 9e11; Date.now = () => now;
  try {
    const st = { level: 'sirocco', bots: 10 }, sim = create(st, level, { cast() {}, send() {} }), been = {}, since = {}; let inside = 0, stuck = 0, longest = 0, where = null;
    for (let i = 0; i < 3600 * 12; i++) {
      now += 1000 / 60; sim.tick(1 / 60, now); if (i % 30) continue;
      for (const p of Object.values(st.players)) {
        if (p.dead || p.car) { delete since[p.id]; continue; } const k = part(p.p); if (k) { been[k] = (been[k] ?? 0) + 0.5; inside += 0.5; }
        const a = since[p.id] ??= { p: [...p.p], t: now }; if (Math.hypot(...p.p.map((v, c) => v - a.p[c])) > 3 || (p.holds && p.ammo.sniper > 0)) { a.p = [...p.p]; a.t = now; }
        if (k && now - a.t > 5000) { stuck += 0.5; if (now - a.t > longest) { longest = now - a.t; where = p.p.map(Math.round); } }
      }
    }
    for (const k of ['trench', 'lower floor', 'inner stairs', 'upper floor', 'hatch stairs', 'top', 'path']) assert(been[k] > 0, `no bot has been in: ${k}`);
    assert(inside > 100 && stuck < Math.max(12, inside * 0.03) && longest < 25000, `bots stood still for ${stuck} of ${inside} s in the bunkers, once for ${longest} ms at ${where}`);
    console.log(`sirocco bunkers ok: twelve minutes of bots: ${Math.round(inside)} s in the bunkers, ${stuck} s of it within 3 m for over 5 s, at most ${(longest / 1000).toFixed(1)} s; ${Object.entries(been).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')}`);
  } finally { Date.now = real; }
}
