// @scry.entry
// id: code.arena-test-creature-hunt~6a35eaac
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "test", "pathfinding"]
// summary: >
//   Test of how ArenaCraft's creatures hunt: who fits through which tunnel, how wide and high the ice level's ways are, 24 of them crossing Sunder and Gulch to one
//   person, ramps, the slanted crouch tunnels, edges, bites that can be dodged, leaps, feeders, blind larvae, bots that fight them, and that their kills count for
//   nobody. Also: test-creature-hunt.js, hunter, feeder, WARY, raised blade, stuck for 8 s, falls, den.
// rationale: >
//   Most of what goes wrong with a creature is that it stands still somewhere, which shows only when it is let run.
// applies: >
//   changing creature-mind.js or creature-paths.js, a stage's size or speed, or a level that creatures are to walk on
// seeded_questions:
//   - "How is it tested that creatures find their way in ArenaCraft?"
//   - "How wide are the ways of the ice level for a creature?"
// @scry.entry.end
// `node test-creature-hunt.js`, about a minute. How fast the crab goes is in test-crab-pace.js. SEED=n for other dice, `say` to have the crossing of each level printed in full.
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { create } from './sim.js';
import { creatures } from './creatures.js';
import { KINDS, checkPens } from './public/creature-kinds.js';
import { SIGHT, WARY, bodyFor } from './creature-mind.js';
import { mapFor, roomOf } from './creature-paths.js';
import { graph } from './paths.js';
import { inCrawl } from './crawl.js';
import { line } from './ice-plan.js';

let seed = +(process.env.SEED ?? 7); Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let now = 1e12; Date.now = () => now;
const stages = Object.keys(KINDS), DT = 1 / 60, LEGS = ['small', 'sprinter', 'crab'], of = (id) => S.allLevels(level).find((l) => l.id === id), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), B = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 });
// a room with a level, one person who stands where they are put and never dies, and put() for creatures
function room(st, lev = level) {
  st = { bots: 0, ...st }; const said = [], sim = create(st, lev, { cast: (m) => said.push(structuredClone(m)), send: (to, m) => said.push({ to, ...m }) }), all = () => Object.values(st.players);
  const { put } = creatures(st, { all, add: (name) => (st.players[st.nextId] = { id: st.nextId++, name, bot: true, key: null, frags: 0, deaths: 0, has: {}, ammo: {}, hist: [], ai: {}, epoch: 0, respawn: 0 }), cast() {}, level: () => ({}), slowed: () => 1 });
  const { id } = sim.join('Ann', 'Ann'); sim.enter(id, false); const me = st.players[id];
  const g = { st, sim, said, all, put, me, at: null, hold: true, beasts: () => all().filter((p) => p.beast), stop: false,
    run(s, each) { g.stop = false; for (let i = 0; i < Math.round(s * 60) && !g.stop; i++) { now += 1000 / 60; if (g.at && g.hold) { me.p = [g.at[0], g.at[1] + 0.01, g.at[2]]; me.v = [0, 0, 0]; me.ground = true; me.dead = false; me.hp = 1e6; } sim.tick(DT, now); each?.(i / 60); } return g; } };
  g.run(0.2); return g;
}
// a plain floor of 60 by 120 m with these boxes on it
const plain = (...boxes) => ({ ...level, levels: [], id: 'plain', ground: undefined, boxes: [B(-30, -1, -60, 30, 0, 60), ...boxes], spawns: [[0, 0, 55], [0, 0, -55]], pads: [], items: [], crates: [], belts: [], vehicles: [], ways: [[[0, 0, 55], [0, 0, -55]]] });
const bites = (g) => g.said.filter((m) => m.t === 'ouch' && m.to === g.me.id).length, reached = (g, p) => flat(p.p, g.me.p) < p.half + S.HALF + KINDS[p.beast].bite.reach;

{ // who fits: a tunnel is the only way through a wall. 4 m wide and 6 m high: all but the crab; 4 by 3.5 m: the sprinter too; 1.2 by 1.3 m: only the larva
  const wall = (w, h) => [B(-30, 0, -6, -w / 2, 12, 6), B(w / 2, 0, -6, 30, 12, 6), B(-w / 2, h, -6, w / 2, 12, 6)];
  for (const [w, h, fit] of [[4, 6, ['larva', 'small', 'sprinter']], [4, 3.5, ['larva', 'small', 'sprinter']], [4.6, 6, stages], [4.6, 4.1, stages], [4.6, 3.5, ['larva', 'small', 'sprinter']], [1.2, 1.3, ['larva']]]) for (const k of stages) {
    const lev = plain(...wall(w, h)); if (w < 2) lev.crawls = [[[0, 0, 7.5], [0, 0, 5.8], [0, 0, -5.8], [0, 0, -7.5]]];
    const g = room({}, lev), p = g.put(k, [6, 0, 25]); g.at = [3, 0, -25]; let inside = false, there = false; g.run(20, () => { inside ||= Math.abs(p.p[2]) < 6 + p.half - 0.1; if (reached(g, p)) { there = true; g.stop = true; } });
    assert.equal(there, fit.includes(k), `${k}, a tunnel ${w} by ${h} m: there ${there}, at ${p.p}`); if (!there && w > 2) assert(!inside, `the ${k} goes into a tunnel ${w} by ${h} m`);
  }
}

{ // how wide and how high the ways of Ice Caverns are, as they are measured for the creatures, and how far it is for each of them from the nest to the west base
  const l = of('ice'); S.setLevel(l); const m = mapFor(graph(l)), up = ([x, z]) => [x, S.ground.height(x, z), z];
  const ways = (name) => { const pts = line(name); return pts.slice(1).map((b, i) => roomOf(up(pts[i]), up(b))).filter((r) => r.wide); }, least = (rs) => [Math.min(...rs.map((r) => r.wide)), Math.min(...rs.map((r) => r.high))], close = ([w, h], [x, y], what) => assert(Math.abs(w - x) < 0.35 && Math.abs(h - y) < 0.25, `${what}: ${w} by ${h} m`);
  close(least(ways('west approach').slice(1)), [11.9, 5], 'the west approach'); close(least(ways('east approach').slice(1)), [12, 5], 'the east approach'); close(least(ways('labyrinth')), [3.5, 3.6], 'the labyrinth');
  for (const c of l.crawls) close(least(c.slice(1).map((b, i) => roomOf(c[i], b))), [1.2, 1.35], 'a crouch tunnel'); assert(least(ways('south canyon'))[0] > 6);
  const long = (from, to, k) => { const w = m.way(from, to, bodyFor(KINDS[k])); return w?.all ? w.path.reduce(([s, a], q) => [s + Math.hypot(...q.map((v, i) => v - a[i])), q], [0, from])[0] : Infinity; };
  const bridge = [45, 0.01, 2.5], west = [-101, 6.05, 14], chamber = [12.5, -10.01, 38];
  for (const k of stages) { const d = long(bridge, west, k); assert(d > 138 && d < 165, `${k}: ${d} m from the bridge to the west base`); } // under both roofs, the crab with its tail down
  for (const k of LEGS.slice(0, 2)) assert(long(chamber, west, k) < 170 && long(chamber, bridge, k) < 170, `${k} gets out of the labyrinth`); assert.equal(long(chamber, west, 'crab'), Infinity); assert.equal(long([23, -10.01, 63], bridge, 'crab'), Infinity);
  // the crouch tunnels are the larvae's: one runs aslant, and they are quicker through it than round
  for (const [A, Z] of l.crawls.map((c) => [c[0], c.at(-1)])) for (const [from, to] of [[A, Z], [Z, A]]) { const g = room({ level: 'ice' }), p = g.put('larva', from); g.at = to; let through = 0; g.run(15, () => { through += !!inCrawl(l.crawls, [p.p[0], p.p[1], p.p[2]]); if (reached(g, p)) g.stop = true; }); assert(reached(g, p) && through > 30, `a larva from ${from} to ${to}: at ${p.p}`); }
  S.setLevel(l); assert(Math.abs(l.slots[0].a[0] - l.slots[0].b[0]) > 1, 'it runs aslant');
  for (const k of LEGS) for (const c of l.crawls) assert(!(m.way(c[0], c.at(-1), bodyFor(KINDS[k]))?.path ?? []).some((q) => inCrawl(l.crawls, q)), `${k} takes a crouch tunnel`);
  console.log('who fits where ok');
}

{ // up and down a ramp, each stage: from the floor of Gulch to its east base, 10 m higher, and back
  const low = [106.5, 0.65, 26], high = [124, 10.29, -14];
  for (const k of stages) for (const [from, to] of [[low, high], [high, low]]) { const g = room({ level: 'gulch' }), p = g.put(k, from); g.at = to; p.ai.leapt = now + 1e6; /* on foot */ let most = 0, had = p.p[1]; g.run(25, () => { if (p.ground) { most = Math.max(most, had - p.p[1]); had = p.p[1]; } if (reached(g, p)) g.stop = true; }); assert(reached(g, p) && Math.abs(p.p[1] - to[1]) < 2.6, `${k} from ${from} to ${to}: at ${p.p}`); assert(most < 1.2, `${k} drops ${most} m`); }
}

// 24 of them from one end of a level to a person at the other: all get there, and none stands still for 8 s on its way
for (const [id, from, to] of [['sunder', [-92, 0, -36], [128, 0, 83.5]], ['gulch', [124, 10.29, -14], [-109.5, 0.57, 10]]]) {
  const g = room({ level: id }); g.at = [...to]; S.setLevel(of(id));
  const list = Array.from({ length: 24 }, (_, i) => { const k = stages[i % 4], { half, tall } = KINDS[k].body, r = 1.5 + i * 0.35, a = i * 2.4; return g.put(k, S.unstick([from[0] + Math.cos(a) * r, from[1] + 0.3, from[2] + Math.sin(a) * r], tall, half)); });
  const there = new Map(), last = new Map(), still = new Map(); let t = 0;
  g.run(100, (s) => { t = s; for (const p of list) { if (there.has(p) || !g.st.players[p.id]) continue; if (reached(g, p) && Math.abs(p.p[1] - to[1]) < p.tall + 1) { there.set(p, s); if (there.size < 18 || (p.beast === 'crab' && list.filter((o) => o !== p && o.beast === 'crab' && there.has(o) && g.st.players[o.id]).length >= 2)) delete g.st.players[p.id]; continue; } /* out of the others' way, but for the last ones, and of those two crabs: no more than two or three fit round him on Sunder */ const q = last.get(p); if (!q || flat(q.p, p.p) > 1) last.set(p, { p: [...p.p], s }); else still.set(p, Math.max(still.get(p) ?? 0, s - q.s)); } if (there.size === 24) g.stop = true; });
  const fell = list.filter((p) => !g.st.players[p.id] && !there.has(p)), longest = Math.max(...still.values());
  console.log(`${id}, ${Math.round(flat(from, to))} m: ${there.size} of 24 there after ${t.toFixed(0)} s, ${fell.length} fell, the longest stood still for ${longest.toFixed(1)} s`);
  if (process.argv[2] === 'say') for (const k of stages) console.log(`  ${k}: ${list.filter((p) => p.beast === k).map((p) => there.get(p)?.toFixed(0) ?? `at ${p.p.map(Math.round)}`).join(', ')}`);
  assert.equal(fell.length, 0); assert.equal(there.size, 24, list.filter((p) => !there.has(p)).map((p) => `${p.beast} at ${p.p.map(Math.round)}`).join('; ')); assert(longest < 8);
  g.run(5); const left = list.filter((p) => g.st.players[p.id]), close = left.flatMap((p, i) => left.slice(i + 1).map((o) => Math.abs(p.p[1] - o.p[1]) < 1 && p.ground && o.ground ? flat(p.p, o.p) / (p.half + o.half) : 1)).filter((d) => d < 0.8); assert(close.length <= 4 && Math.min(1, ...close) > 0.45, `they stand inside each other: ${close}`);
}

{ // its bite: a blade goes up first, for everybody to see, and whoever walks away then is not bitten, whether it stood there or came running. Who stays is bitten, no more often than its file says
  for (const k of stages) {
    const { bite, run } = KINDS[k], g = room({}, plain()); g.at = [0, 0, 0]; const p = g.put(k, [0, 0, 12]); g.run(1.5); g.said.length = 0; g.me.hp = 1e6; let ups = 0, was = 0; g.run(20, () => { ups += p.up && !was; was = p.up; assert(!p.up || Math.hypot(p.v[0], p.v[2]) < run + 0.1); });
    const n = bites(g), most = 20000 / (bite.every + bite.raise) + 1; assert(n <= most && n >= most - 3, `${k} bites ${n} times in 20 s`); assert(Math.abs(ups - n) <= 1); assert(g.said.some((m) => m.t === 's' && m.ps.find((r) => r[0] === p.id)[5] === 1), 'the page is not told of its blade');
    for (let i = 0; i < 12; i++) { // six times from where it stands, six times while it comes running
      g.hold = true; g.at = [0, 0, 0]; Object.assign(p, { p: [Math.sin(i), 0.01, i < 6 ? 2 + p.half : 14], v: [0, 0, 0], up: 0, ai: { leapt: now } }); g.run(4, () => { if (p.up) g.stop = true; }); assert(p.up, `${k} does not raise its blade`);
      g.said.length = 0; g.hold = false; g.me.hp = 1e6; const up = p.up, away = Math.atan2(g.me.p[0] - p.p[0], g.me.p[2] - p.p[2]); g.run((up - now) / 1000 + 0.1, () => { S.move(g.me, { f: 1, s: 0, jump: false, yaw: away + Math.PI }, DT); }); assert.equal(bites(g), 0, `${k} bites somebody who walked away`);
    }
  }
}

{ // leaps: those with legs, at somebody they see, as far as their file says and every 4 s at most; not the larva, and not where there is no floor to come down on
  for (const k of stages) {
    const { leap } = KINDS[k], g = room({}, plain()), p = g.put(k, [0, 0, 50]); let first = null, count = 0, was = true, t0 = -9; g.at = [0, 0, -40];
    g.run(24, (t) => { if (was && !p.ground && p.v[1] > 2) { count++; first ??= flat(p.p, g.me.p) - p.half - S.HALF; assert(t - t0 > 3.9, `${k} leaps again after ${t - t0} s`); t0 = t; } was = p.ground; if (reached(g, p)) g.at = [0, 0, g.at[2] > 0 ? -40 : 40]; });
    if (!leap) assert.equal(count, 0, `${k} leaps`); else assert(count >= 1 && first <= leap.far && first > 3, `${k} leaps ${count} times, first from ${first} m`);
    assert(Math.abs(p.p[0]) < 30 && p.p[1] > -0.1);
  }
}

{ // edges: somebody on an island 7 m off. Nobody steps off, and only a push throws one down
  const gap = { ...plain(), boxes: [B(-12, -1, 0, 12, 0, 24), B(-4, -1, -15, 4, 0, -7)], ways: [[[0, 0, 20], [0, 0, 4]]], spawns: [[0, 0, 20], [0, 0, 4]] };
  for (const k of stages) { const g = room({}, gap), list = [[-8, 0, 20], [0, 0, 12], [8, 0, 18]].map((at) => g.put(k, at)); g.at = [0, 0, -11]; g.run(25); assert(list.every((p) => g.st.players[p.id] && p.p[1] > -0.1), `a ${k} fell: ${list.map((p) => p.p)}`); }
  const g = room({}, gap), p = g.put('small', [0, 0, 1]); g.at = [0, 0, -11]; g.run(0.5); p.v = [-25, 6, -25]; p.ground = false; g.run(6); assert(!g.st.players[p.id], 'a push does not throw it off');
}

{ // feeders go to their place and stay, and turn on who comes within 9 m. A larva has no eyes: it notices that through a wall, and keeps to its way while somebody further off stands in plain sight
  for (const k of stages) {
    const g = room({}, plain()), p = g.put(k, [-20, 0, 40], { job: { at: [0, 0, 0] } }); g.at = [20, 0, 0]; g.run(24); const stays = () => flat(p.p, [0, 0, 0]) < p.half + 5; assert(stays(), `the ${k} is not at its place but at ${p.p}`); g.run(5, () => assert(stays())); assert.equal(bites(g), 0);
    g.at = [p.p[0] + WARY - 1, 0, p.p[2]]; g.run(6); assert(bites(g) > 0, `the ${k} lets somebody stand ${WARY - 1} m from it`); g.at = [0, 0, 40]; g.run(16); assert(stays(), `the ${k} does not go back`);
    p.job.at = [0, 0, -30]; g.run(16); assert(flat(p.p, p.job.at) < p.half + 5, 'its place may move');
  }
  const side = [B(-8, 0, -1, 8, 5, 1)], g = room({}, plain(...side)), p = g.put('larva', [0, 0, 4], { job: { at: [0, 0, 3] } }); g.at = [0, 0, -40]; g.run(3); assert(flat(p.p, [0, 0, 3]) < 4); g.at = [p.p[0], 0, p.p[2] - 8]; assert(g.at[2] < -1.5); g.run(0.5); assert.equal(p.ai.prey, g.me.id, 'it does not notice somebody 8 m off behind a wall'); g.run(6); assert(bites(g) > 0);
  // a map whose way goes round by the side, over an open floor: the larva goes round, and everybody else straight on
  const round = { ...plain(), ways: [[[0, 0, 15], [-25, 0, 15], [-25, 0, -15], [0, 0, -15]]], rim: 0 }, far = {};
  for (const k of stages) { const a = room({}, round), q = a.put(k, [0, 0, 15]); a.at = [0, 0, -15]; far[k] = 0; a.run(1.2, () => { far[k] = Math.max(far[k], Math.abs(q.p[0])); }); assert.equal(q.ai.way, k === 'larva' ? null : 'prey', `${k}: ${q.ai.way}`); assert(k !== 'larva' || q.ai.path, 'the larva has no route'); }
  assert(SIGHT === 45 && WARY === 9);
}

{ // a creature's kill counts for nobody: it gets no point and ends no match, and the death still counts for who died. Bots fight them with the code they have
  const g = room({ level: 'sandbox' }), { me } = g, far = level.rules.fragLimit + 3; g.said.length = 0; for (let i = 0; i < far; i++) { me.p = [-112, 0.01, 47]; me.hp = 1; g.run(6, () => { if (me.dead) g.stop = true; else me.p = [-112, 0.01, 47]; }); assert(me.dead, 'the Sandbox\'s second yard does not bite'); g.run(2); }
  assert.equal(me.deaths, far); assert(g.beasts().every((p) => !p.frags)); assert.equal(me.frags, 0); assert(!g.said.some((m) => m.t === 'over') && !g.st.overUntil); const kills = g.said.filter((m) => m.t === 'kill'); assert(kills.length === far && kills.every((m) => m.w === 'BITE' && m.n === undefined && g.st.players[m.by].beast));
  for (const mode of ['teams', 'titan', 'outbreak', 'hill']) { const a = room({ level: 'orbit', mode, bots: 3 }); a.run(4); for (let i = 0; i < 6; i++) { const [x, y, z] = S.spawns[i % S.spawns.length]; a.put('sprinter', [x, y + 0.1, z]); } a.run(30); assert(a.beasts().every((p) => !p.frags && !p.sick && p.team === undefined), mode); }
  const b = room({ level: 'foundry', bots: 4 }); b.at = null; b.me.paused = true; b.run(8); const theirs = new Set(); const bitesOf = () => b.said.filter((m) => m.t === 'hit' && theirs.has(m.to)); let secs = 0; /* 40 s, and on until somebody is bitten, as with some dice nobody is by then */ for (let i = 0; i < 40 || (i < 200 && !bitesOf().length); i++) { secs = i + 1; if (b.beasts().length < 6) { const [x, y, z] = S.spawns[i % S.spawns.length]; theirs.add(b.put(stages[i % 3], [x, y + 0.1, z]).id); } b.run(1); }
  const slain = b.said.filter((m) => m.t === 'slain' && b.st.players[m.by]?.bot), bitten = bitesOf(); console.log(`four bots killed ${slain.length} creatures in ${secs} s, and were bitten ${bitten.length} times`); assert(slain.length > 4 && bitten.length > 0, 'bots do not fight them');
}

{ // the Sandbox's second yard: they wait behind its gate, go for whoever comes in, each the way it fits, and do not come out after them
  const l = of('sandbox'), { hunts } = l.pens[1], g = room({ level: 'sandbox' }), den = () => g.beasts().filter((p) => p.pen[0] === '1'), inYard = () => den().every((p) => [0, 2].every((a) => p.p[a] > hunts.min[a] && p.p[a] < hunts.max[a])); g.run(1); assert.deepEqual([...new Set(den().map((p) => p.beast))].sort(), [...stages].sort());
  const e = { p: [-75, 0.01, 47], v: [0, 0, 0], ground: true }; S.setLevel(l); for (let i = 0; i < 180; i++) S.move(e, { f: 1, s: 0, jump: false, yaw: Math.PI / 2 }, DT); assert(e.p[0] > -82, 'somebody walks in through the gate'); for (let i = 0; i < 180; i++) S.move(e, { f: 1, s: 0, jump: e.p[0] > -84.5, yaw: Math.PI / 2 }, DT); assert(e.p[0] < -84, 'nobody can jump in');
  g.at = [-80, 0, 47]; g.run(15, () => assert(inYard())); assert.equal(bites(g), 0); assert(den().every((p) => p.p[0] < -106), 'they do not stay at home');
  const took = {}; g.at = [-90, 0, 47]; g.run(15, () => { assert(inYard()); for (const p of den()) if (p.p[0] > -105 && p.p[0] < -101) (took[p.beast] ??= new Set()).add(p.p[2] < 37 ? 'hole' : p.p[2] < 50 ? 'tunnel' : 'open'); }); assert(den().every((p) => reached(g, p) || p.p[0] > -100), 'not all of them came'); assert.deepEqual([...took.crab], ['open']); assert(took.sprinter.has('tunnel'));
  g.at = [-62, 0, 47]; g.run(25, () => assert(inYard())); assert(den().every((p) => p.p[0] < -106), `they do not go home: ${den().map((p) => p.p.map(Math.round))}`);
  for (const bad of [{ min: [-110, 0, 35], max: [-84, 0, 64] }, { min: [-124, 1, 30], max: [-84, 0, 64] }, {}]) assert.throws(() => checkPens({ ...l, pens: [{ ...l.pens[1], hunts: bad }] }), /hunt/);
}
console.log('creature hunt ok');
