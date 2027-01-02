// Sirocco, the desert level: its size, that both sides are the same, that every place that matters can be reached and left on
// foot, that nothing holds up bots that come running, that every vehicle can be got into and driven, that bots get about, and that the air stays clear.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import { RAMPS, HALF_X, HALF_Z, inset } from './sirocco-ground.js';
import { graph, route } from './paths.js';
import { create } from './sim.js';
import level from './level.js';

// luck of our own, so that every run is the same: SEED=<n> tries another
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level);
const l = S.allLevels(level).find((x) => x.id === 'sirocco'); S.setLevel(l);
const G = S.ground, SUNDER = 74750; // m², from the design of Sunder
const area = { inside: 0, walk: 0 };
{ // as large as Sunder, give or take a tenth; most of it can be walked and driven on, and some of it cannot
  for (let x = -HALF_X + 0.5; x < HALF_X; x++) for (let z = -HALF_Z + 0.5; z < HALF_Z; z++) if (inset(x, z) > 0) { area.inside++; if (!G.steep(x, z) && !S.blocked([x, G.height(x, z) + 0.05, z])) area.walk++; }
  assert(Math.abs(area.inside / SUNDER - 1) < 0.1, `${area.inside} m² of ground`); assert(area.walk > area.inside * 0.8 && area.walk < area.inside * 0.95, `${area.walk} m² can be walked on`);
}
{ // both sides the same: ground, boxes, guns, health, pads, vehicles, starts
  for (let x = -HALF_X; x <= HALF_X; x += 1.7) for (let z = -HALF_Z; z <= HALF_Z; z += 1.3) assert(Math.abs(G.height(x, z) - G.height(-x, -z)) < 1e-6, `the ground at ${x}, ${z}`);
  const key = (p, ...more) => JSON.stringify([...p.map((v) => Math.round(v * 100) / 100 + 0), ...more]), same = (what, list, at) => { const all = new Set(list.map((q) => at(q, 1))); for (const q of list) assert(all.has(at(q, -1)), `${what}: nothing opposite ${at(q, 1)}`); };
  const flip = (p, s) => [p[0] * s, p[1], p[2] * s];
  same('boxes', l.boxes, (b, s) => key(flip([0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2), s), ...b.max.map((v, i) => Math.round((v - b.min[i]) * 100) / 100)));
  same('items', l.items, (i, s) => key(flip(i.p, s), i.gun ?? i.power ?? i.hp, i.wait)); same('pads', l.pads, (p, s) => key(flip(p.p, s), ...flip(p.to, s)));
  same('vehicles', l.vehicles, (v, s) => key(flip(v.p, s), v.kind)); same('starts', l.spawns, (p, s) => key(flip(p, s)));
  assert.equal(l.sides.length, 2); assert.equal(l.sides[0].spawns.length, 10); assert.equal(l.spawns.length, 20);
  for (const [i, side] of l.sides.entries()) for (const p of side.spawns) assert(p[0] * (i ? 1 : -1) > 90, `side ${side.name} starts at ${p}`);
  for (const side of l.sides) assert.deepEqual(l.vehicles.filter((v) => Math.hypot(v.p[0] - side.base[0], v.p[2] - side.base[2]) < 14).map((v) => v.kind).sort(), ['bike', 'bike', 'buggy'], `side ${side.name}'s vehicles`);
}
const g = graph(l), back = g.nodes.map(() => new Set()); g.links.forEach((to, i) => to.forEach((j) => back[j].add(i)));
{ // every start, gun, pad and landing can be reached and left on foot; every way can be walked both ways, and every ramp without a jump
  const spread = (links) => { const from = g.nodes.findIndex((n) => Math.hypot(n[0] - l.track[0][0], n[2] - l.track[0][2]) < 3), seen = new Set([from]), next = [from]; while (next.length) for (const j of links[next.pop()]) if (!seen.has(j)) { seen.add(j); next.push(j); } return seen; };
  const out = spread(g.links), home = spread(back), node = (p) => g.nodes.map((n, i) => [Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2]), i]).sort((a, b) => a[0] - b[0])[0];
  for (const p of [...l.spawns, ...l.items.map((i) => i.p), ...l.pads.flatMap((i) => [i.p, i.to])]) {
    assert(!S.blocked([p[0], p[1] + 0.05, p[2]]), `${p} is inside something`);
    const [far, i] = node(p); assert(far < 2.6 && out.has(i) && home.has(i), `${p} cannot be reached and left on foot`);
  }
  const loose = g.nodes.filter((_, i) => !out.has(i) || !home.has(i)); assert(loose.length < g.nodes.length * 0.12, `${loose.length} loose points`);
  const walk = (from, to) => { const e = { p: [from[0], from[1] + 0.1, from[2]], v: [0, 0, 0], ground: false }; for (let i = 0; i < 125 * 14; i++) { if (Math.hypot(to[0] - e.p[0], to[2] - e.p[2]) < 1 && Math.abs(e.p[1] - to[1]) < 1.5) return null; S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - to[0], e.p[2] - to[2]) }, 1 / 125); } return e.p.map((v) => +v.toFixed(1)); };
  const pads = l.pads; S.pads.length && S.setLevel({ ...l, pads: [] }); // a pad on the way would throw the walker
  for (const w of l.ways) for (const pts of [w, [...w].reverse()]) for (let i = 1; i < pts.length; i++) { const at = walk(pts[i - 1], pts[i]); assert(!at, `from ${pts[i - 1]} to ${pts[i]}: no further than ${at}`); }
  for (const [a, b, , , , up] of RAMPS) for (const off of [-3, 0, 3]) { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], from = [a[0] - u[0] * 5 - u[1] * off, a[1] - u[1] * 5 + u[0] * off], at = walk([from[0], G.height(...from), from[1]], [b[0], G.height(...b), b[1]]); assert(!at && Math.abs(G.height(...b) - up) < 1, `the ramp at ${a}, ${off} m off its middle: no further than ${at}`); }
  S.setLevel(l); assert.equal(l.pads, pads);
}
for (const pad of l.pads) { // each pad lands its rider where it is aimed
  const e = { p: [pad.p[0], pad.p[1] + 0.1, pad.p[2]], v: [0, 0, 0], ground: false }; let thrown = false;
  for (let i = 0; i < 125 * 6; i++) { if (S.move(e, { f: 0, s: 0, jump: false, yaw: 0 }, 1 / 125) === 'pad') thrown = true; if (thrown && e.ground) break; }
  assert(thrown && Math.hypot(e.p[0] - pad.to[0], e.p[2] - pad.to[2]) < 3 && Math.abs(e.p[1] - pad.to[1]) < 2, `the pad at ${pad.p} lands at ${e.p}`);
}
{ // boulders are cover that players count on: they stay where they are, also when bots stick at one. The bots have to get round them (below)
  for (const [x, z, wide, deep] of [[19.6, -9.4, 5.1, 4.3], [156.9, -95.5, 3, 3.1], [93.4, -59.9, 2.5, 2.4], [48.8, -83, 3.8, 4], [59.6, 55.5, 5.9, 6.1]]) for (const s of [1, -1]) // the five pairs that stood elsewhere for two hours on 2027-01-02
    assert(l.boxes.some((b) => [[x * s, wide, 0], [z * s, deep, 2]].every(([at, size, c]) => Math.abs((b.min[c] + b.max[c]) / 2 - at) < 0.1 && Math.abs(b.max[c] - b.min[c] - size) < 0.1)), `the boulder at ${x * s}, ${z * s} is not there`);
}
{ // bots come to a point of their way up to 1.3 m beside it and at a run. Nothing may hold them up at the foot of a slope: at one further north they
  // ran into a corner, turned back and came again (2027-01-02)
  S.setLevel({ ...l, pads: [] });
  // where someone is held up on the way through `pts`, or null
  const run = (from, pts) => {
    const e = { p: [from[0], from[1] + 0.05, from[2]], v: [0, 0, 0], ground: false }; let k = 0, was = [...e.p];
    for (let i = 1; i < 125 * 8; i++) {
      const to = pts[k]; if (e.ground && Math.hypot(to[0] - e.p[0], to[2] - e.p[2]) < 1.3 && Math.abs(to[1] - e.p[1]) < 1.2 && ++k === pts.length) return null;
      if (i % 31 === 0) { if (e.ground && Math.hypot(...e.p.map((v, c) => v - was[c])) < 0.5) break; was = [...e.p]; }
      S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - pts[k][0], e.p[2] - pts[k][2]) }, 1 / 125);
    }
    return e.p.map((v) => +v.toFixed(1));
  };
  for (const [i, a] of g.nodes.entries()) for (const j of g.links[i]) { // up every slope, from nine places round its foot
    const b = g.nodes[j]; if (b[1] - a[1] < 2.5 || Math.abs(a[0]) > 118 || l.pads.some((q) => Math.hypot(q.p[0] - a[0], q.p[2] - a[2]) < 1.5)) continue; let n = 0, held = 0, where;
    for (const [x, z] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) { const p = [a[0] + x, G.height(a[0] + x, a[2] + z), a[2] + z]; if (Math.abs(p[1] - a[1]) > 1.2 || S.blocked([p[0], p[1] + 0.05, p[2]])) continue; n++; const h = run(p, [b]); if (h) { held++; where = h; } }
    assert(held <= n * 0.4, `from ${a.map(Math.round)} up to ${b.map(Math.round)}: ${held} of ${n} are held up, at ${where}`);
  }
  S.setLevel(l);
}
const real = Date.now; let now = 9e11; Date.now = () => now; // a time with clear air
try {
  { // Bots get past the boulder 0.5 m from the mesa's foot by themselves. They ran through that gap into its corner (22.8, 0.3, -11.9), took another goal, ran 14 m back
    // and were sent in again, for up to 40 s in Capture the Flag (2027-01-02)
    const st = { level: 'sirocco', bots: 1, driving: false }, sim = create(st, level, { cast() {}, send() {} }), tick = () => { now += 1000 / 60; sim.tick(1 / 60, now); };
    for (let i = 0; i < 600 && !Object.keys(st.players).length; i++) tick();
    const [bot] = Object.values(st.players), on = (x, z) => [x, G.height(x, z) + 0.02, z]; while (bot.dead) tick();
    // from `from` to `to`, with the way it works out itself or with `path`: in how many seconds, and in how many of them it stood still
    const go = (from, to, path) => {
      Object.assign(bot, { p: [...from], v: [0, 0, 0], ammo: { shotgun: 9 }, ai: {} }); Object.assign(bot.ai, { goal: to, goalEnd: now + 30000, next: now + 250, last: null, path: path ?? route(g, from, to) });
      let t = 0, still = 0; for (; Math.hypot(bot.p[0] - to[0], bot.p[2] - to[2]) > 2 && t < 20; t += 1 / 60) { tick(); if (t > 0.5 && bot.ground && Math.hypot(bot.v[0], bot.v[2]) < 2) still += 1 / 60; if (bot.ai.goal !== to) return { t, still, lost: bot.p.map((v) => +v.toFixed(1)) }; }
      return { t, still };
    };
    let n = 0, slow = 0, still = 0;
    for (const s of [1, -1]) for (const [one, two] of [[[[42, -12], [32, 6], [36, -8], [33, 0], [40, -5]], [[6, -12], [-3, -1], [0, 0], [4, -5]]]]) for (const a of one) for (const b of two) for (const [from, to] of [[a, b], [b, a]]) {
      const r = go(on(from[0] * s, from[1] * s), on(to[0] * s, to[1] * s)); n++; slow = Math.max(slow, r.t); still += r.still;
      assert(!r.lost && r.t < 8 && r.still < 0.7, `a bot from ${from.map((v) => v * s)} to ${to.map((v) => v * s)} past the boulder: ${JSON.stringify(r)}`);
    }
    for (const s of [1, -1]) for (const [x, z] of [[23, -11.6], [23.4, -11.2], [24, -10.5], [23, -9]]) { // sent at the gap, and already at the boulder: it goes round it, to where it was going
      const to = on(6 * s, -12 * s), r = go(on(x * s, z * s), to, [on(18 * s, -12 * s), to]);
      assert(!r.lost && r.t < 8, `a bot that has run into the boulder at ${x * s}, ${z * s}: ${JSON.stringify(r)}`);
    }
    console.log(`bots past the boulder: ${n} ways, the slowest in ${slow.toFixed(1)} s, held up for ${still.toFixed(1)} s in all`);
  }
  { // someone gets into each vehicle and drives it out of the base and round the loop, whatever the host's Vehicles setting
    for (const [i, v] of l.vehicles.entries()) {
      const sent = [], st = { level: 'sirocco', bots: 0 }, sim = create(st, level, { cast() {}, send: (id, m) => sent.push(m) }), { id } = sim.join('Ann', 'Ann-0123456789abcdef'); sim.enter(id, false);
      const p = st.players[id], K = V.KINDS[v.kind]; assert.equal(st.cars.list.length, 6); assert(!S.blocked(v.p, K.tall, K.half), `the ${v.kind} at ${v.p} stands in something`);
      now += 100; sim.tick(1 / 60, now); p.p = V.spot({ p: v.p, yaw: v.yaw }, [K.wide + 0.8, 0.1, 0]); sim.message(id, { t: 'ride' }); assert.deepEqual(p.car, { id: i + 1, seat: 0 }, `cannot get into the ${v.kind} at ${v.p}`);
      { const c = structuredClone(st.cars.list[i]); for (let k = 0; k < 125 * 2; k++) V.drive(c, { f: 1, s: 0, jump: false, yaw: v.yaw }, 1 / 125); assert(Math.abs(c.p[0] - v.p[0]) > 34, `the ${v.kind} at ${v.p} has no way straight ahead: ${c.p}, at ${c.v}`); }
      const c = structuredClone(st.cars.list[i]), s = Math.sign(-v.p[0]), way = [[v.p[0] + 24 * s, 0], ...(s > 0 ? l.track.slice(5, 10) : l.track.slice(23, 28)).map((q) => [q[0], q[2]])]; let t = 0;
      for (const [x, z] of way) { const from = t; while (Math.hypot(c.p[0] - x, c.p[2] - z) > 7) { const yaw = Math.atan2(c.p[0] - x, c.p[2] - z), off = Math.abs(Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw))); V.drive(c, { f: off > 0.7 ? 0.25 : 0.7, s: 0, jump: false, yaw }, 1 / 125); t += 1 / 125; assert(t - from < 12, `the ${v.kind} from ${v.p} is stuck at ${c.p.map(Math.round)} on the way to ${x}, ${z}`); assert(c.p[1] > G.height(c.p[0], c.p[2]) - 0.05); } }
    }
  }
  { // in a team mode each side starts in its own half, magenta in the west, unless an enemy stands there; on their own, people start in both
    for (const mode of ['teams', 'deathmatch']) {
      const st = { level: 'sirocco', bots: 0, mode }, sim = create(st, level, { cast() {}, send() {} }), ids = ['Ann', 'Bob', 'Cat', 'Dan'].map((n) => sim.join(n, `${n}-0123456789abcdef`).id); let west = 0, n = 0;
      for (let k = 0; k < 25; k++) for (const id of ids) { sim.enter(id, false); const p = st.players[id]; n++; if (p.p[0] < 0) west++; if (mode === 'teams') assert(p.p[0] * (p.team ? 1 : -1) > 0, `team ${p.team} starts at ${p.p}`); p.dead = true; }
      if (mode === 'deathmatch') assert(west > n * 0.2 && west < n * 0.8, `${west} of ${n} start in the west`);
    }
  }
  { // the air is clear at all times: no dust storm, and no box that brings one in the Sandbox
    assert.deepEqual(Object.keys(l.fog).sort(), ['colour', 'far', 'near']); assert(l.fog.far >= 600 && !S.murk && S.SIGHT === Infinity);
    assert(!S.allLevels(level).some((x) => x.fog?.gust || x.switches?.some((s) => s.menu === 'sand')));
  }
  { // eight minutes of bots alone, in which matches are played to the end
    let overs = 0, idle = 0, kills = 0, longest = 0, stuck = 0, lived = 0, where = null, drove = 0, far = 0; const st = { level: 'sirocco', bots: 10 }, sim = create(st, level, { cast(m) { if (m.t === 'kill') kills++; if (m.t === 'over') overs++; }, send() {} }), since = {}, was = {}, halves = [0, 0];
    for (let i = 0; i < 60 * 480; i++) {
      now += 1000 / 60; sim.tick(1 / 60, now);
      for (const c of st.cars.list) { if (c.back) continue; assert(c.p[1] > G.height(c.p[0], c.p[2]) - 0.05, `a vehicle is under the ground at ${c.p}`); if (c.seats[0]) { drove++; far += Math.hypot(c.p[0] - (was[c.id]?.[0] ?? c.p[0]), c.p[2] - (was[c.id]?.[2] ?? c.p[2])); } was[c.id] = [...c.p]; }
      if (i % 30) continue;
      for (const p of Object.values(st.players)) {
        if (p.dead) { delete since[p.id]; continue; }
        assert(p.p[1] > G.height(p.p[0], p.p[2]) - 0.05, `${p.name} is under the ground at ${p.p}`); halves[+(p.p[0] > 0)]++; lived += 0.5;
        const a = since[p.id] ??= { p: [...p.p], t: now };
        if (Math.hypot(p.p[0] - a.p[0], p.p[2] - a.p[2]) > 3 || (p.holds && p.ammo.sniper > 0)) { a.p = [...p.p]; a.t = now; }
        if (now - a.t > 5000) { stuck += 0.5; if (!p.ai.foe) idle += 0.5; } if (now - a.t > longest) { longest = now - a.t; where = p.p.map(Math.round); }
      }
    }
    assert(overs > 0, 'no match was finished'); assert(kills > 60, `bots only managed ${kills} kills in eight minutes`); assert(longest < 30000, `a bot stood still for ${longest} ms at ${where}`); assert(stuck < lived * 0.03 && idle < lived * 0.01, `bots stood still for ${stuck} of ${lived} s, ${idle} of them with nobody to fight`);
    assert(Math.min(...halves) > 0.25 * (halves[0] + halves[1]), `bots keep to one half: ${halves}`); assert(drove > 60 * 20 && far / (drove / 60) > 9, `bots drove for ${drove / 60} s, ${far} m`);
    console.log(`sirocco ok: ${area.inside} m² inside the cliffs (Sunder ${SUNDER}), ${area.walk} of them walkable; ${g.nodes.length} route points; eight minutes of bots: ${overs} matches finished, ${kills} kills, within 3 m for over 5 s in ${stuck} of ${Math.round(lived)} s (${idle} s of it with nobody to fight), at most ${Math.round(longest / 1000)} s, drove ${Math.round(drove / 60)} s at ${Math.round(far / (drove / 60))} m/s`);
  }
} finally { Date.now = real; }
