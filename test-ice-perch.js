// @scry.entry
// id: code.arena-ice-perch-test~8ae01bd9
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:testing", "testing", "leap-test"]
// summary: >
//   Checks the cave and the firing ledge over the cavern of ArenaCraft's ice level with the game's own movement: no walk, hop or jump from the ledge reaches
//   a bridge, a leap from the big bridge lands on it, the sheet of thin ice along the passage is whole, seen through and stops people, shots and blasts, both bridges can be seen from it, the cave is closed, and bots neither stand about nor fall there.
//   Also: test-ice-perch.js, one-way leap, rocket jump and jetpack from the ledge, meltwater, perch, SHEET, transparent wall, gap in the ice, no sill.
// applies: >
//   moving the firing ledge, widening or moving a bridge in the cavern, changing how people jump or wade
// seeded_questions:
//   - "What checks that nobody can jump from the ledge to a bridge?"
//   - "test-ice-perch.js"
// @scry.entry.end
// The cave and the ledge of ArenaCraft's ice level (ice-perch.js). `node test-ice-perch.js`, about half a minute.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { LEDGE, SHEET } from './ice-perch.js';
import { off } from './public/ice-roof.js';
import { half, line } from './ice-plan.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); const rnd = Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const DT = 1 / 125, some = (a, b) => a + (b - a) * rnd(), at = (p, t) => Math.atan2(p[0] - t[0], p[2] - t[1]), far = (p, t) => Math.hypot(p[0] - t[0], p[2] - t[1]), body = (p, more) => ({ p: [...p], v: [0, 0, 0], ground: true, ...more });
const BIG = half('big bridge'), LOW = half('lower bridge'), MID = line('lower bridge')[0][0], DOWN = line('lower bridge')[0][2], WALK = line('perch'), { x: [x0, x1], z: [z0, z1] } = LEDGE, HERE = [(x0 + x1) / 2, -0.36, z1 - 2];
const ledge = (p) => p[0] > x0 - 0.5 && p[0] < x1 + 0.5 && p[2] > z0 && p[2] < z1 + 0.5 && p[1] > -0.5 && p[1] < 0.1;
const bridge = (e) => (!e.ground ? null : Math.abs(e.p[1]) < 0.3 && Math.abs(e.p[2]) < BIG + 0.5 ? 'the big bridge' : Math.abs(e.p[1] - DOWN) < 0.3 && Math.abs(e.p[0] - MID) < LOW + 0.5 ? 'the lower bridge' : null);

{ // in from the canyon and out onto the ledge at a run; and back
  const go = (pts) => { const e = body(pts[0]); let t = 0; for (const to of pts.slice(1)) while (far(e.p, [to[0], to[2]]) > 0.8) { S.move(e, { f: 1, s: 0, jump: false, yaw: at(e.p, [to[0], to[2]]) }, DT); assert((t += DT) < 9, `stuck at ${e.p}`); } return [e, t]; };
  const way = [[1, 0.05, -37], [1, 0.05, -33], ...WALK.slice(0, -1).map(([x, z, y]) => [x, y + 0.05, z]), HERE], [e, t] = go(way); assert(ledge(e.p), `ends at ${e.p}`); const [f] = go([...way].reverse()); assert(f.p[2] < -36, `back at ${f.p}`);
  console.log(`from the canyon to the ledge in ${t.toFixed(1)} s`);
}
for (let i = 1; i < WALK.length - 1; i++) { const [a, b] = [WALK[i - 1], WALK[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < l; s += 0.25) for (const k of [-1.3, -0.9, 0, 0.9, 1.3]) { // no hole in the floor beside a wall
  const x = a[0] + (b[0] - a[0]) * s / l - (b[1] - a[1]) / l * k, z = a[1] + (b[1] - a[1]) * s / l + (b[0] - a[0]) / l * k, y = 1 - S.rayWorld([x, 1, z], [0, -1, 0]); assert(y > -0.55 && (y < 0.4 || y > 0.99), `the floor at ${x.toFixed(1)}, ${z.toFixed(1)} is at ${y.toFixed(2)}`); } }
{ // closed: from the cave and the passage nobody sees the sky but through the mouth, and nothing is to be seen of the cavern but from the ledge's end
  for (const [x, z, y] of WALK.slice(1, 5)) for (let a = 0; a < 360; a += 4) for (const b of [-30, 0, 30, 60, 90]) { const [p, q] = [a * Math.PI / 180, b * Math.PI / 180], d = [Math.cos(p) * Math.cos(q), Math.sin(q), Math.sin(p) * Math.cos(q)], r = S.rayWorld([x, y + 1.6, z], d); assert(r < 20 || b < 60 && (d[2] < 0 || x < -12), `a gap at ${x}, ${z}: ${a}, ${b}`); if (b >= 60) assert(r < 4, `no roof at ${x}, ${z}`); }
  const eye = [HERE[0], HERE[1] + 1.6, z1 - 0.5], sees = (p) => { const d = p.map((v, i) => v - eye[i]), n = Math.hypot(...d); return S.rayWorld(eye, d.map((v) => v / n)) > n - 0.5; }; let big = 0, low = 0, n = 0;
  for (let k = 0; k < 20; k++) { n++; if (sees([-24 + 3 * k, 1.2, 0])) big++; if (sees([MID, DOWN + 1.2, -25 + 50 * k / 19])) low++; }
  console.log(`from the ledge one sees ${big} of ${n} places on the big bridge and ${low} of ${n} on the lower one`); assert(big > 15 && low > 5);
}
{ // the passage's wall towards the cavern is thin ice from the cave to the ledge: seen through all the way along, and nothing and nobody goes through
  const spots = []; for (let i = 1; i < SHEET.pts.length; i++) { const [a, b] = [SHEET.pts[i - 1], SHEET.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let s = 0.1; s < l; s += 0.25) spots.push({ x: a[0] + u[0] * s, z: a[1] + u[1] * s, n: [u[1], -u[0]] }); } // n: out of the passage, towards the cavern
  const sides = spots.map(({ x, z, n }) => [1, -1].map((k) => [x - n[0] * k, z - n[1] * k])), eyes = [0.05, 0.6, 1.2, 1.8, 2.4, 3], hits = (p, q) => { const d = q.map((v, i) => v - p[i]), r = Math.hypot(...d); return S.rayWorld(p, d.map((v) => v / r)) < r; };
  for (const [i, o] of sides) for (const y of eyes) for (const t of [y, Math.min(3, y + 0.5), Math.max(0, y - 0.5)]) { const [p, q] = [[i[0], y, i[1]], [o[0], t, o[1]]]; assert(hits(p, q) && hits(q, p), `a gap in the sheet at ${p}`); assert(S.paned(p, q) && S.paned(q, p), `a blast goes through at ${p}`); }
  const bridges = []; for (let k = 0; k < 20; k++) bridges.push([-24 + 3 * k, 1.2, 0], [MID, DOWN + 1.2, -25 + 50 * k / 19]);
  const views = () => sides.map(([i]) => bridges.filter((b) => !hits([i[0], 1.2, i[1]], b)).length), shut = views(); S.setLevel({ ...l, boxes: l.boxes.filter((b) => !b.sheet) }); const seen = views(); S.setLevel(l);
  console.log(`thin ice from ${SHEET.pts[0].map((v) => v.toFixed(1))} to ${SHEET.pts.at(-1).map((v) => v.toFixed(1))}: of ${bridges.length} places on the bridges one sees ${Math.min(...seen)} to ${Math.max(...seen)} through it`); assert(Math.min(...seen) > 15, `little to be seen: ${seen}`); assert(shut.slice(0, -14).every((v) => !v), `shots get past it: ${shut}`);
  const inner = (p) => off(WALK.map((w) => w.slice(0, 2)), p[0], p[2]) < 1.45 || ledge(p);
  for (const [[x, z]] of sides) for (const turn of [-0.9, 0, 0.9]) for (const jump of [false, true]) { const e = body([x, -0.3, z]), { n } = spots[sides.findIndex(([i]) => i[0] === x && i[1] === z)]; for (let t = 0; t < 0.8; t += DT) S.move(e, { f: 1, s: 0, jump, yaw: Math.atan2(-n[0], -n[1]) + turn }, DT); assert(inner(e.p) && e.p[1] > -0.6, `somebody gets through the sheet at ${x}, ${z} to ${e.p}`); }
  let stay = 0, n = 0; for (const { x, z } of spots) for (const from of [[x + 5, 0.02, 1 - BIG], [x - 3, 0.02, 1 - BIG], [x, 0.02, -2]]) { const e = body(from); let up = false; n++; // leapt at from the big bridge: nobody gets in by it, and there is no sill to stand on
    for (let t = 0; t < 4 && e.p[1] > -6; t += DT) { const jump = !up && e.p[2] < 0.8 - BIG; up ||= jump; S.move(e, { f: 1, s: 0, jump, yaw: at(e.p, [x, z]) }, DT); } if (e.p[1] > -6 && !ledge(e.p) && !(far(e.p, [x1, z0 + 1.5]) < 1.2 && S.wet(e.p)) && e.p[2] < -BIG - 1) { stay++; console.log(`  stays at ${e.p.map((v) => v.toFixed(2))}`); } }
  assert.equal(stay, 0, 'somebody stands outside the sheet, or got in through it'); console.log(`nobody gets through it from inside, nor by ${n} leaps at it from the big bridge`);
}
// ---------- leaps ----------
// Runs through the passage, hopping or not, to somewhere on the ledge or its lip, leaps from there towards a place on a bridge, straight on for a moment or at once, and steers
const out = (more) => {
  const e = body([1, 0.05, -36], more), pts = [...WALK.slice(0, 6), [some(x0 + 0.1, x1 + 0.3), some(z0 + 1.2, z1 + 0.3)]], hop = rnd() < 0.4 ? some(0, 7) : 9, to = rnd() < 0.5 ? [some(MID - LOW, MID), some(-26, 26)] : [some(-24, 0), some(-BIG, 0)], hold = some(0, 0.5); let i = 0, up = 0, was = 0;
  for (let t = 0; t < 9 && e.p[1] > DOWN - 2; t += DT) {
    if (i < pts.length && far(e.p, pts[i]) < 0.7) i++;
    const last = i >= pts.length, air = last && !e.ground; if (air) up += DT; const yaw = air && up < hold ? was : at(e.p, last ? to : pts[i]); was = yaw;
    S.move(e, { f: 1, s: 0, jump: e.ground && (last || i > hop), yaw }, DT); if (i > 5 && bridge(e)) return [bridge(e), e.p];
  }
  return [null, e.p];
};
{
  let n = 0; for (; n < 2000; n++) { const [hit, p] = out(); assert(!hit, `a leap from the ledge lands on ${hit} at ${p}`); }
  // the same with dry feet, so that the test is known to find the leaps there would be
  const wet = S.bogs.splice(0); let dry = 0; for (let k = 0; k < 200; k++) if (out()[0]) dry++; S.bogs.push(...wet); assert(dry > 40, `only ${dry} of 200 without the water`);
  console.log(`${n} leaps from the ledge: none reaches a bridge. Without the meltwater ${dry} of 200 do`);
  assert(!l.items.some((i) => (i.power && i.power !== 'haste') || i.gun === 'dash') /* Overdrive makes nobody jump further */ && !l.pads.length, 'something on this level carries people further than they jump: try the ledge with it');
}
{ // from the big bridge, run up and jump at its edge, hold back in the air as needed
  let n = 0, on = 0; for (let x = -24; x <= 2; x += 2) for (const z of [BIG - 1, 0, 2 - BIG]) {
    const e = body([x, 0.02, z]); let up = false; n++;
    for (let i = 0; i < 500 && e.p[1] > -5; i++) { const yaw = at(e.p, [HERE[0], HERE[2]]), jump = !up && e.p[2] < 0.8 - BIG, gap = far(e.p, [HERE[0], HERE[2]]), g = S.GRAVITY, left = (e.v[1] + Math.sqrt(Math.max(0, e.v[1] ** 2 + 2 * g * (e.p[1] + 0.4)))) / g; up ||= jump; S.move(e, { f: gap < 0.3 ? 0 : !e.ground && Math.hypot(e.v[0], e.v[2]) * left > gap ? -1 : 1, s: 0, jump, yaw }, DT); if (up && e.ground) break; }
    if (e.ground && ledge(e.p)) on++; else console.log(`  from ${x}, ${z} it ends at ${e.p.map((v) => v.toFixed(1))}`);
  }
  console.log(`${on} of ${n} leaps from the big bridge land on the ledge`); assert(on > n * 0.8);
}
{ // the Sandbox has a basin of the same water: a jump in it is low, and beside it as high as ever
  const s = S.allLevels(level).find((x) => x.id === 'sandbox'); S.setLevel(s); const [x0, z0, x1, z1] = s.melt[0].end, high = (x, z) => { const e = body([x, 0.01, z]); let top = 0; for (let t = 0; t < 1; t += DT) { S.move(e, { f: 0, s: 0, jump: t < 0.02, yaw: 0 }, DT); top = Math.max(top, e.p[1]); } return top; };
  for (const x of [x0 + 0.5, (x0 + x1) / 2, x1 - 0.5]) for (const z of [z0 + 0.5, (z0 + z1) / 2, z1 - 0.5]) assert(high(x, z) < 1.3, `a dry place in the basin at ${x}, ${z}`);
  for (const [x, z] of [[x0 - 0.9, z0 + 2], [x1 + 0.9, z0 + 2], [x0 + 3, z1 + 0.9], [x0 + 3, z0 - 0.9]]) assert(high(x, z) > 2.8, `wet beside the basin at ${x}, ${z}`); S.setLevel(l);
}
{ // what does carry people over: a rocket at their own feet, and a jetpack, which this level has not got
  for (const to of [[HERE[0], 1 - BIG], [MID - LOW + 1, -12]]) for (const jet of [false, true]) {
    const e = body(HERE, { jet }); let shot = false, hit = null; for (let t = 0; t < 7 && !hit; t += DT) { const d = far(e.p, to); S.move(e, { f: jet && Math.hypot(e.v[0], e.v[2]) * 0.5 > d ? -1 : d > 0.5 ? 1 : 0, s: 0, jump: jet ? e.p[1] < 2 && d > 3 : t < 0.02, yaw: at(e.p, to) }, DT); if (!jet && !shot && t > 0.05) { shot = true; e.v = e.v.map((v, i) => v + 15 * Math.SQRT1_2 * (i === 1 ? 1 : (to[i >> 1] - e.p[i]) / d)); } if (t > 0.3) hit = bridge(e); }
    console.log(`  ${jet ? 'a jetpack' : 'a rocket at the feet'} towards ${to.map((v) => v.toFixed(0))}: ${hit ?? 'no bridge'}`);
  }
}
{ // bots: a way in and out again, and eight minutes of eight of them
  const g = graph(l); assert(route(g, [0, 0.02, -41], HERE), 'no way to the ledge'); assert(route(g, HERE, [0, 0.02, -41]), 'no way back');
  for (const put of [false, true]) { let falls = 0, visits = 0, there = 0, longest = 0, where = null; const since = {}, last = {}, st = { level: 'ice', bots: 8 };
  const inside = (p) => p[1] > -0.8 && p[1] < 3 && (ledge(p) || WALK.slice(1).some(([x, z], i) => { const [a, b] = WALK[i], dx = x - a, dz = z - b, t = Math.max(0, Math.min(1, ((p[0] - a) * dx + (p[2] - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a - dx * t, p[2] - b - dz * t) < 2; }));
  const sim = create(st, level, { cast(m) { if (m.t === 'kill' && last[m.id] > now - 4000 && (m.by === m.id || (m.weapon ?? m.w) === 'VOID')) falls++; }, send() {} });
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60;
    if (put && i % 360 === 0) { const all = Object.values(st.players).filter((p) => !p.dead), p = all[Math.floor(rnd() * all.length)]; if (p) { p.p = i % 720 ? [HERE[0] + some(-1, 1), HERE[1], HERE[2] + some(-2, 1)] : [WALK[3][0], WALK[3][2] + 0.1, WALK[3][1]]; p.v = [0, 0, 0]; p.ground = true; } }
    for (const p of Object.values(st.players)) if (!p.dead && inside(p.p)) { if (ledge(p.p)) { if (!(last[p.id] > now - 3000)) visits++; last[p.id] = now; there += 1 / 60; } const q = since[p.id]; if (!q || st.overUntil || Math.hypot(q.p[0] - p.p[0], q.p[2] - p.p[2]) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } } else delete since[p.id]; sim.tick(1 / 60, now); }
  console.log(`eight minutes of 8 bots${put ? ', one put on the ledge or in the passage every 6 s' : ''}: ${visits} visits to the ledge, ${there.toFixed(0)} s on it, ${falls} falls, at most ${(longest / 1000).toFixed(1)} s in one place`);
  assert(longest < 9000, `a bot stood at ${where} for ${longest / 1000} s`); assert(falls <= 1 + visits * 0.15, `${falls} falls from the ledge`); }
}
