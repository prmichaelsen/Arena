// @scry.entry
// id: code.arena-test-firefight~122ca8d1
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "topic:match-modes", "test", "creature"]
// summary: >
//   Test of ArenaCraft's match mode firefight: where it is offered, the waves, the vein, feeders and hunters, growth, shared lives, helper bots, a creature that is
//   cut off, somebody who only runs, people who come, leave, pause or lose the connection, an empty room, and a swap of the code in mid-match. Also: test-firefight.js.
// applies: >
//   changing mode-firefight.js or its numbers, giving a level nests and a vein
// seeded_questions:
//   - "How is ArenaCraft's firefight tested?"
// @scry.entry.end
// `node test-firefight.js`, about a minute. SEED=n for other dice. Whole matches with bots: tools/firefight-bots.js.
import assert from 'node:assert/strict';
import level from './level.js';
import * as S from './public/shared.js';
import { create } from './sim.js';
import { KINDS, checkKinds } from './public/creature-kinds.js';
import { MODES, plays } from './public/modes.js';
import { pointsLine, status } from './public/objective.js';
import { split } from './public/compass.js';
import { FIRST, HEALTH, MOST, NUMBERS, WAVES, along, checkNests, ending, lengthOf, numbers, offer } from './public/firefight.js';
import { nestWays } from './firefight-ways.js';
import { options, suits } from './next-vote.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, levels = S.allLevels(level), yard = levels.find((l) => l.id === 'firefight-yard'), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), PAUSE = NUMBERS.pause.normal, near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
const box = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 });
// a plain floor of 60 by 120 m: the nest in the north, the defenders in the south, and a pit in a corner that nobody gets out of by themselves
const all = Object.keys(KINDS), plain = { ...yard, id: 'plain', ground: undefined, land: undefined, boxes: [box(-30, -1, -60, 30, 0, 40), box(-30, -1, 40, 10, 0, 60), box(10, -6, 40, 30, -5, 60), box(10, -5, 39.5, 30, -1, 40), box(10, -5, 60, 30, 0, 61), box(30, -5, 40, 31, 0, 60), box(9.5, -5, 40, 10, -1, 60)],
  spawns: [[-20, 0, 50], [0, 0, 50], [-10, 0, 50], [0, 0, -50]], items: [{ p: [-25, 0, 30], hp: 50, wait: 1e6 }], ways: [[[0, 0, 50], [0, 0, -50]], [[-20, 0, 50], [-20, 0, -50]], [[20, -5, 45], [20, -5, 55]]],
  nests: [{ name: 'North', p: [0, 0, -50], wide: 12, high: 12, stages: all }, { name: 'West', p: [-22, 0, -20], wide: 8, high: 8, stages: ['larva', 'small'], from: 3, hunts: true }], vein: [[0, 0, -46], [0, 0, 44]] };
function room(st, lev = plain, lv = level) { // lev: the level it is played on
  const base = { ...lv, levels: [...lv.levels, lev].filter((l, i, a) => a.findLastIndex((x) => x.id === l.id) === i) }; st = { bots: 0, mode: 'firefight', level: lev.id, skill: 'normal', ...st };
  const said = [], net = { cast: (m) => said.push(structuredClone(m)), send: (to, m) => said.push({ to, ...m }) }; let sim = create(st, base, net);
  const g = { said, base, get st() { return st; }, get sim() { return sim; }, get m() { return st.m; }, stop: false, hold: new Map(), all: () => Object.values(st.players), foes: () => g.all().filter((p) => p.beast && !p.dead), bots: () => g.all().filter((p) => p.bot),
    join(name) { const { id, resumed } = sim.join(name, `key-${name}`); sim.enter(id, resumed); return id; }, of: (id) => st.players[id], told: (what) => said.filter((m) => m.t === 'firefight' && m.what === what), over: () => said.find((m) => m.t === 'over'), gm: () => said.findLast((m) => m.t === 's').gm,
    swap() { st = JSON.parse(JSON.stringify(st)); sim = create(st, base, net); }, // as when new code goes live
    run(s, each) { g.stop = false; for (let i = 0; i < Math.round(s * 60) && !g.stop; i++) { now += 1000 / 60; for (const [id, at] of g.hold) if (st.players[id] && !st.players[id].dead) Object.assign(st.players[id], { p: [...at], v: [0, 0, 0], ground: true, hp: 1e6 }); sim.tick(DT, now); each?.(i / 60); } return g; },
    drop(id) { g.hold.delete(id); Object.assign(st.players[id], { p: [0, -500, 0], hp: 100 }); }, // off the level, which is a death
    kill(p, by) { p.hp = 0.5; const q = st.players[by]; Object.assign(q, { p: [p.p[0], p.p[1], p.p[2] + 6], dead: false, ready: 0, cool: {}, hist: [], yaw: 0 }); sim.message(by, { t: 'fire', w: 'rail', d: [0, (p.p[1] + KINDS[p.beast].shot.tall / 2 - q.p[1] - 1.6 * S.SIZE) / 6, -1] }); } };
  return g;
}
const FAR = [-28, 0.01, 56]; // a corner far from the vein

{ // where it is offered: only on a level with nests and a vein; elsewhere the host cannot choose it, and a change of level ends it
  for (const l of levels) { assert.equal(plays('firefight', l), !!l.nests && !!l.vein); assert.equal(suits('firefight', l), !!l.nests && !l.hidden && !l.unfinished && !l.noBots, l.id); checkNests(l); }
  for (const mode of Object.keys(MODES)) assert(plays(mode, yard)); assert(!plays('firefight', levels[0]));
  const shown = [...levels, { ...plain, hidden: false, trial: undefined /* an ordinary level: the vote offers no test level */ }]; let n = 0; for (let i = 0; i < 300; i++) for (const o of options({ mode: 'hill', level: 'orbit' }, shown)) if (o.mode === 'firefight') { n++; assert.equal(o.level, 'plain'); } assert(n > 20, 'the vote never offers it');
  const g = room({ mode: 'deathmatch', level: 'orbit' }), me = g.join('Ann'); g.sim.message(me, { t: 'mode', id: 'firefight' }); g.run(6); assert.equal(g.st.mode, 'deathmatch'); assert(!g.st.nextMode);
  assert.equal(room({ level: 'orbit' }).st.mode, 'deathmatch', 'a room that was saved with it');
  const h = room({}, { ...plain, hidden: false }), ann = h.join('Ann'); h.run(PAUSE + 3); assert(h.foes().length); h.sim.message(ann, { t: 'choose', id: 'orbit' }); h.run(1); assert.equal(h.st.level, 'orbit'); assert.equal(h.st.mode, 'deathmatch'); assert(!h.foes().length && !h.gm());
  h.run(1); h.sim.message(ann, { t: 'choose', id: 'plain' }); h.run(1); h.sim.message(ann, { t: 'mode', id: 'firefight' }); h.run(1); assert.equal(h.st.mode, 'firefight'); assert.equal(h.m.lives, 6); h.sim.message(ann, { t: 'mode', id: 'hill' }); h.run(1); assert.equal(h.st.mode, 'hill'); h.run(PAUSE + 2); assert(!h.foes().length);
  console.log('offered only where a level has nests and a vein');
}
{ // what a level may declare, and that each stage gets from its nest to the vein and to the vein's end, on every level that has nests
  for (const [bad, why] of [[{ vein: undefined }, /vein/], [{ vein: [[0, 0, 0]] }, /vein/], [{ vein: [[0, 0, 0], [0, 0, 5]] }, /long/], [{ nests: [] }, /nests/], [{ nests: [{ ...plain.nests[0], p: [0, 0] }] }, /place/], [{ nests: [{ ...plain.nests[0], wide: 4 }] }, /crab does not fit/], [{ nests: [{ ...plain.nests[0], stages: ['egg'] }] }, /stages/],
    [{ nests: [{ ...plain.nests[0], from: 99 }] }, /wave/], [{ nests: [{ ...plain.nests[0], hunts: true }] }, /feeders/], [{ nests: [{ ...plain.nests[0], stages: ['larva', 'small', 'sprinter'] }] }, /crab in wave 5/]]) assert.throws(() => checkNests({ ...plain, ...bad }), why);
  for (const l of [plain, ...levels.filter((l) => l.nests)]) for (const w of nestWays(l)) assert(Number.isFinite(w.vein) && Number.isFinite(w.end), `${l.id}: a ${w.stage} does not get from ${w.nest} to the vein`);
  const walled = { ...plain, boxes: [...plain.boxes, box(-30, 0, -32, -2, 8, -31), box(2, 0, -32, 30, 8, -31)] }; assert.deepEqual(nestWays(walled).filter((w) => w.end === Infinity).map((w) => w.stage), ['crab'], 'the check does not see a wall with a hole too small for a crab');
  for (const k of all) { assert(KINDS[k].feeds > 0); assert.throws(() => checkKinds({ ...KINDS, [k]: { ...KINDS[k], feeds: -1 } }), /feeds/); } checkKinds({ ...KINDS, larva: { ...KINDS.larva, feeds: 0 } });
  const v = [[0, 0, 0], [10, 2, 0], [10, 2, 10]]; assert.equal(lengthOf(v), 20); assert.deepEqual(along(v, 5), [5, 1, 0]); assert.deepEqual(along(v, 15), [10, 2, 5]); assert.deepEqual(along(v, 99), v[2]); assert.deepEqual(along(v, -1), v[0]);
  for (const [k, n] of Object.entries(NUMBERS)) { assert(n.normal >= n.min && n.normal <= n.max); assert.equal(numbers({ [k]: n.max + 1 })[k], n.normal); assert.equal(numbers({ [k]: n.max })[k], n.max); }
  assert.equal(HEALTH.length, WAVES.length); for (const w of WAVES) near(Object.values(w).reduce((a, b) => a + b), 1, 1e-9, 'the shares of a wave');
  console.log('nests and veins are checked');
}
{ // a wave: nothing before the pause is over; then as much as the table says, one after another, half of them feeders, and no more at once than the team can take
  for (const [people, most] of [[1, 9], [2, 13], [4, 21], [6, 24]]) {
    const g = room({}), ids = Array.from({ length: people }, (_, i) => g.join(`p${i}`)); ids.forEach((id, i) => g.hold.set(id, [FAR[0] + 1.5 * i, 0.01, FAR[2]])); g.run(PAUSE - 0.5); assert(!g.foes().length); assert.equal(g.m.lives, 4 + 2 * people); g.run(1); assert.deepEqual(g.told('wave').map((m) => m.n), [1]);
    const count = Math.round(HEALTH[0] * (1 + 0.8 * (people - 1)) / KINDS.larva.hp); near(g.m.left.length + g.foes().length, count, 0, `${people} people, wave 1`); assert.equal(g.gm().foes, count);
    g.run(14, () => assert(g.foes().length <= most)); assert.equal(g.foes().length, Math.min(most, count)); near(g.foes().filter((p) => p.job).length, g.foes().length / 2, 1, 'feeders'); assert(g.foes().every((p) => p.beast === 'larva' && p.name));
  }
  assert.equal(MOST, 24);
  // each wave as it is in the table, times the difficulty and the room's own number
  for (const [skill, k] of [['newbie', 0.6], ['normal', 1], ['brutal', 2]]) { const g = room({ skill, fire: { health: 200 } }), id = g.join('Ann'); g.hold.set(id, FAR); g.run(1); for (let w = 0; w < WAVES.length; w++) { Object.assign(g.m, { wave: w, rest: now - 1 }); g.run(DT); const n = {}; for (const x of [...g.m.left, ...g.foes().map((p) => p.beast)]) n[x] = (n[x] ?? 0) + 1; assert.deepEqual(n, Object.fromEntries(Object.entries(WAVES[w]).map(([x, s]) => [x, Math.max(1, Math.round(HEALTH[w] * k * 2 * s / KINDS[x].hp))])), `${skill}, wave ${w + 1}`); if (WAVES[w].crab) assert(g.m.left.at(-1) === 'crab'); for (const p of g.foes()) delete g.st.players[p.id]; } }
  // the second nest opens in wave 3 and lets out hunters only
  const g = room({}), id = g.join('Ann'); g.hold.set(id, FAR); g.run(1); Object.assign(g.m, { wave: 1, rest: now - 1 }); const from = { 1: 0, 2: 0, 3: 0 }; for (const w of [2, 3]) { g.run(20, () => { for (const p of g.foes()) { if (!p.seen) { p.seen = 1; from[w] += p.nest === 1; } assert(p.nest !== 1 || !p.job, 'a feeder from a nest of hunters'); } if (g.foes().length > 6) for (const p of g.foes()) delete g.st.players[p.id]; }); if (w === 2) Object.assign(g.m, { rest: now - 1, left: [] }); }
  assert(from[2] === 0 && from[3] > 2, JSON.stringify(from)); assert.deepEqual(g.told('nest').map((m) => m.name), ['West']);
  console.log('the waves are as in the table');
}
{ // the vein: a feeder moves its front on by the number in its file, also while it is after somebody, a hunter does not, and it shrinks in the pause but not below its beginning
  for (const k of all) { const g = room({}), id = g.join('Ann'); g.hold.set(id, FAR); g.run(PAUSE + 0.1); g.m.left = []; for (const p of g.foes()) delete g.st.players[p.id]; g.m.left = ['larva']; g.m.born = Infinity; const put = (job) => { const p = { ...structuredClone(proto(g, k)), ...(job ? { job: { at: [0, 0, 0] } } : {}) }; return p; };
    const p = put(true); g.st.players[p.id] = p; g.run(4); const was = g.m.front; g.run(6); near(g.m.front - was, KINDS[k].feeds / 10, 0.02 + KINDS[k].feeds / 600, `a ${k} in 6 s`); near(flat(p.p, along(plain.vein, g.m.front)), 0, 8, 'it goes along');
    g.hold.set(id, [p.p[0] + 5, 0.01, p.p[2] + 2]); const at = g.m.front; g.run(3); assert.equal(p.ai.prey, id); assert(g.m.front > at, `a ${k} that is after somebody at the front does not feed`);
    delete p.job; g.hold.set(id, FAR); const then = g.m.front; p.p = [...along(plain.vein, then)]; g.run(0.5); assert.equal(g.m.front, then, 'a hunter feeds');
  }
  const g = room({}), id = g.join('Ann'); g.hold.set(id, FAR); g.run(PAUSE + 1); g.m.front = 20; g.m.left = []; for (const p of g.foes()) delete g.st.players[p.id]; g.st.itemAt = [now + 1e6]; const lives = g.m.lives; g.run(0.1); assert.equal(g.told('clear')[0].n, 1); assert.equal(g.m.lives, lives + 1, 'a life back for each person'); assert(!g.st.itemAt.length, 'the pickups do not come back'); g.run(5); near(g.m.front, 10, 0.3, '2 m a second'); g.run(5); assert.equal(g.m.front, FIRST); g.run(3); assert.equal(g.m.wave, 2);
  // at three quarters there is a warning, and at the end of its way the match is lost
  g.m.front = lengthOf(plain.vein) * 0.75 - 0.01; g.run(30, () => { if (g.told('near').length) g.stop = true; for (const p of g.foes()) if (p.job) p.p = [...p.job.at]; }); assert.equal(g.told('near').length, 1); g.m.front = lengthOf(plain.vein) - 0.05; g.run(20, () => { for (const p of g.foes()) if (p.job && !g.over()) p.p = [...p.job.at]; if (g.over()) g.stop = true; }); assert.deepEqual([g.over()?.fire.won, g.over()?.fire.why], [false, 'vein']);
  assert(g.foes().length); g.run(1); assert(g.foes().every((p) => Math.hypot(p.v[0], p.v[2]) < 1), 'they go on after the match'); g.run(36); assert.equal(g.m.wave, 0, 'no new match'); assert(!g.foes().length); assert.equal(g.m.front, FIRST);
  console.log('the vein grows, shrinks and ends the match');
}
function proto(g, k) { const id = g.st.nextId++; return { id, name: KINDS[k].name, beast: k, key: null, frags: 0, deaths: 0, has: {}, ammo: {}, hist: [], ai: {}, epoch: 0, respawn: 0, yaw: 0, pitch: 0, p: [3, 0.05, -40], v: [0, 0, 0], hp: KINDS[k].hp, dead: false, ground: false, half: KINDS[k].body.half, tall: KINDS[k].body.tall, unaided: true, up: 0, nest: 0 }; }
const quiet = (g) => { g.run(PAUSE + 0.1); for (const p of g.foes()) delete g.st.players[p.id]; g.m.left = ['larva']; g.m.born = Infinity; }; // a wave without anybody in it that does not end
{ // growth: by the stage's own file, beside the vein or a nest that the next stage gets out of, with the share of its health; nowhere else
  for (const k of all) { const g = room({}), id = g.join('Ann'), p = proto(g, k), { grows } = KINDS[k]; g.hold.set(id, FAR); quiet(g); g.st.players[p.id] = p; p.job = { at: [0, 0, 0] }; p.hp = KINDS[k].hp / 2; if (!grows) { g.run(50); assert.equal(p.beast, k); continue; } g.run(grows.after - 0.5); assert.equal(p.beast, k); g.run(6, () => { if (p.beast !== k) g.stop = true; }); assert.equal(p.beast, grows.into); near(p.hp, KINDS[grows.into].hp / 2, 1, 'half its health'); assert.equal(p.half, KINDS[grows.into].body.half); }
  const still = (nest, stage) => { const g = room({}), id = g.join('Ann'), p = proto(g, stage); g.hold.set(id, FAR); quiet(g); g.m.wave = 3; g.st.players[p.id] = p; g.run(40, () => { p.p = [nest[0] + 1, 0.05, nest[2]]; p.v = [0, 0, 0]; }); return p.beast; };
  assert.equal(still(plain.nests[1].p, 'larva'), 'small'); assert.equal(still(plain.nests[1].p, 'small'), 'small', 'a sprinter does not get out of that nest'); assert.equal(still([20, 0, 20], 'larva'), 'larva', 'far from everything');
  console.log('they grow where there is something to eat');
}
{ // lives: shared by the team; with none left whoever dies waits for the end of the wave; when everybody waits the match is lost
  const g = room({ fire: { lives: 0, each: 1 } }), [ann, bob] = [g.join('Ann'), g.join('Bob')], die = (id) => { g.drop(id); g.run(0.1); assert(g.of(id).dead); }; quiet(g); g.hold.set(ann, FAR); g.hold.set(bob, [-25, 0.01, 56]); assert.equal(g.m.lives, 2);
  die(ann); assert.equal(g.m.lives, 1); g.run(2); assert(!g.of(ann).dead, 'with lives left they are back after 1.8 s'); g.hold.set(ann, FAR); die(bob); assert.equal(g.m.lives, 0); assert.equal(g.told('lives').length, 1); g.run(2); assert(!g.of(bob).dead); g.hold.set(bob, [-25, 0.01, 56]); die(ann); g.run(20); assert(g.of(ann).dead, 'with none left they wait'); assert.deepEqual(g.gm().down, [ann]); assert(!g.over());
  assert.match(status('firefight', g.gm(), () => '', ann), /out until the wave ends/); assert.match(status('firefight', g.gm(), () => '', bob), /^No lives left/); assert.match(pointsLine('firefight', g.gm(), bob, () => ''), /^Wave 1 of 9  ·  1 left$/);
  g.m.left = []; g.run(0.3); assert(!g.of(ann).dead, 'the end of the wave brings them back'); assert.equal(g.m.lives, 2); g.hold.set(ann, FAR); quiet(g); g.m.lives = 0; die(ann); assert(!g.over()); die(bob); g.run(0.1); assert.deepEqual([g.over()?.fire.won, g.over()?.fire.why], [false, 'lives']); assert(g.all().every((p) => !p.frags), 'nobody gets a point for a death');
  for (const f of [{ won: true, why: 'waves' }, { won: false, why: 'vein' }, { won: false, why: 'lives' }]) assert(ending(f));
  // nobody hurts anybody of their own side, and who did how much is known
  const h = room({}), [me, mate] = [h.join('Me'), h.join('Mate')]; quiet(h); Object.assign(h.of(mate), { p: [0, 0.01, 20] }); Object.assign(h.of(me), { p: [0, 0.01, 30], yaw: 0 }); h.sim.message(me, { t: 'fire', w: 'rail', d: [0, 0, -1] }); assert.equal(h.of(mate).hp, 100);
  const p = proto(h, 'sprinter'); h.st.players[p.id] = p; h.kill(p, me); assert(p.dead); h.run(0.1); assert.deepEqual(h.m.did[me].map(Math.round), [1, 1]); assert.equal(h.gm().pts.find(([id]) => id === me)[1], 1); assert(!h.st.players[p.id]);
  console.log('the team shares its lives');
}
{ // bots fill a team up to four, cost it nothing, come back 10 s after they died, and count as half a person; the host's number of bots is taken instead
  for (const [people, bots] of [[1, 3], [2, 2], [3, 1], [4, 0], [5, 0]]) { const g = room({ bots: 'auto' }); for (let i = 0; i < people; i++) g.join(`p${i}`); g.run(4); assert.equal(g.bots().length, bots, `${people} people`); }
  const g = room({ bots: 'auto' }), id = g.join('Ann'); g.hold.set(id, FAR); g.run(PAUSE + 0.1); assert.equal(g.m.n, 2.5); near(g.m.left.length + g.foes().length, HEALTH[0] * 2.2 / 20, 0.6, 'health for two and a half'); for (const p of g.foes()) delete g.st.players[p.id]; g.m.left = ['larva']; g.m.born = Infinity;
  const [b] = g.bots(), { lives } = g.m; b.p = [0, -500, 0]; g.run(0.1); assert(b.dead); assert.equal(g.m.lives, lives); g.run(9.7); assert(b.dead); g.run(0.5); assert(!b.dead);
  g.m.lives = 0; g.drop(id); g.run(0.1); assert.equal(g.over()?.fire.why, 'lives', 'bots do not hold out alone');
  const six = room({ bots: 6 }); six.join('Ann'); six.run(5); assert.equal(six.bots().length, 6); const none = room({ bots: 0 }); none.join('Ann'); none.run(5); assert.equal(none.bots().length, 0);
  console.log('bots help a small team');
}
{ // a wave that is cleared has the number it began with, from the first to the last
  const g = room({}), id = g.join('Ann'); g.hold.set(id, FAR); g.run(1200, () => { if (g.over()) g.stop = true; if (!g.m.wave || g.m.rest) return; g.m.left = []; for (const p of g.foes()) delete g.st.players[p.id]; });
  assert.deepEqual(g.said.filter((m) => m.t === 'firefight' && ['wave', 'clear'].includes(m.what)).map((m) => `${m.what} ${m.n}`), WAVES.flatMap((_, i) => [`wave ${i + 1}`, `clear ${i + 1}`])); assert.equal(g.over().fire.why, 'waves');
  console.log('a cleared wave has its own number');
}
{ // a creature on a place without a way out, here a pit, is put back at its nest with the health it has, and the wave ends
  for (const k of all) { const g = room({}), id = g.join('Ann'); g.hold.set(id, FAR); quiet(g); g.m.left = []; const p = proto(g, k); Object.assign(p, { p: [20, -4.95, 50], job: { at: [0, 0, 0] }, hp: KINDS[k].hp - 7 }); g.st.players[p.id] = p; g.run(8); assert(p.p[1] < -3 && !g.m.freed, `${k}: at ${p.p}`); g.run(8, () => { if (g.m.freed) g.stop = true; }); assert.equal(g.m.freed, 1, `the ${k} stays in the pit`); assert(flat(p.p, plain.nests[0].p) < 6 && p.p[1] > -0.5); assert.equal(p.hp, KINDS[k].hp - 7);
    g.run(5); assert.equal(g.m.wave, 1); g.kill(p, id); g.run(0.2); assert.equal(g.told('clear').length, 1, 'the wave does not end'); }
  // somebody who stands where no creature gets to is no such case
  const g = room({}), id = g.join('Ann'); g.hold.set(id, [20, -4.95, 50]); quiet(g); const p = proto(g, 'small'); g.st.players[p.id] = p; g.run(25); assert(p.ai.idle && flat(p.p, along(plain.vein, g.m.front)) < 8, 'it should find no way to her and feed'); assert.equal(g.m.freed, 0);
  console.log('nothing holds up a wave');
}
{ // one person who only runs round the level, or round the vein's front, loses it to the vein
  const loop = [[-94, 30], [-80, 50], [-66, 69], [-34, 40], [-2, 70], [30, 40], [57, 69], [82, 44], [97, 14], [90, -32], [64, -40], [32, -71], [0, -41], [-34, -71], [-60, -42], [-88, -38], [-92, -10]]; let secs = null;
  const g = room({}, yard), id = g.join('Ann'); let leg = 0; g.run(PAUSE); const t0 = now;
  g.run(400, () => { const p = g.of(id); if (g.over()) { secs = (now - t0) / 1000; g.stop = true; return; } if (p.dead) return; const to = loop[leg % loop.length]; if (Math.hypot(to[0] - p.p[0], to[1] - p.p[2]) < 4) leg++; S.move(p, { f: 1, s: 0, jump: false, yaw: Math.atan2(p.p[0] - to[0], p.p[2] - to[1]) }, DT); });
  assert.equal(g.over()?.fire.why, 'vein', `who only runs: ${JSON.stringify(g.over()?.fire)}`); assert(secs < 300, `${secs} s`); console.log(`one person who runs round the level has lost it to the vein ${secs.toFixed(0)} s after the first wave began, with ${g.m.deaths} deaths, in wave ${g.m.wave}`);
}
{ // who comes in the middle brings their lives, once; who leaves, pauses or loses the connection breaks nothing; without anybody the match ends, and waits for somebody
  const g = room({}), ann = g.join('Ann'); g.hold.set(ann, FAR); g.run(PAUSE + 3); assert.equal(g.m.lives, 6); const bob = g.join('Bob'); g.hold.set(bob, [-25, 0.01, 56]); g.run(0.2); assert.equal(g.m.lives, 8); assert(!g.of(bob).dead); assert.equal(g.m.wave, 1);
  g.sim.away(bob); g.run(11); assert(!g.of(bob)); const again = g.join('Bob'); g.hold.set(again, [-25, 0.01, 56]); g.run(0.2); assert.equal(g.m.lives, 8, 'leaving and coming back brings no lives');
  g.sim.message(ann, { t: 'pause', on: true }); g.sim.message(again, { t: 'pause', on: true }); const { front } = g.m; g.run(10); assert(g.m.front > front && !g.over(), 'the vein grows on'); g.sim.message(ann, { t: 'pause', on: false }); g.sim.message(again, { t: 'pause', on: false }); g.run(3);
  g.m.lives = 0; g.drop(ann); g.run(0.1); g.sim.away(ann); g.run(2); assert(g.join('Ann') !== undefined && g.of(ann).dead, 'who waits and loads the page again still waits'); g.run(3); assert(g.of(ann).dead && !g.over());
  g.sim.away(ann); g.run(11); assert(!g.of(ann) && !g.over(), 'the other one is still up'); g.swap(); g.run(5); assert(g.m.wave === 1 && g.foes().length && !g.over(), 'a swap of the code');
  g.sim.away(again); g.run(11); assert.equal(g.over()?.fire.why, 'empty'); g.run(40); assert.equal(g.m.wave, 0); assert(!g.foes().length); g.run(30); assert.equal(g.m.wave, 0); g.join('Cleo'); g.run(1); assert.equal(g.m.lives, 6); g.run(PAUSE); assert.equal(g.m.wave, 1);
  // with bots beside them it is the same: bots alone do not go on
  const h = room({ bots: 'auto' }), me = h.join('Ann'); h.hold.set(me, FAR); h.run(PAUSE + 5); h.sim.away(me); h.run(11); assert.equal(h.over()?.fire.why, 'empty');
  console.log('people come, go, pause and drop out');
}
{ // all waves cleared: won. Everybody is told who did how much, and the page has a picture of it at every moment
  const g = room({}), id = g.join('Ann'); g.hold.set(id, FAR); g.run(PAUSE); g.run(400, () => { for (const p of g.foes()) { g.hold.delete(id); g.kill(p, id); g.of(id).p = [...FAR]; } if (g.over()) g.stop = true; const gm = g.said.findLast((m) => m.t === 's').gm; assert(JSON.parse(JSON.stringify(gm)).lives >= 0); });
  const { fire } = g.over(); assert.deepEqual([fire.won, fire.why, fire.wave], [true, 'waves', WAVES.length]); assert(fire.did[id][0] > 100, `${fire.did[id]}`); assert.deepEqual(g.told('wave').map((m) => m.n), WAVES.map((_, i) => i + 1)); assert.equal(g.m.deaths, 0);
  // the menu lists it only where it can be played, also on a page that has taken over new code and keeps the list it had
  let shown = null; const doc = { createElement: (tag) => ({ tag, kids: [], append(...k) { this.kids.push(...k); } }) }, list = { ownerDocument: doc, append(x) { assert(!shown); shown = x; }, querySelector: () => shown && { parentNode: { remove() { shown = null; } } } };
  for (const on of [false, true, true, false, false, true]) { offer(list, on); assert.equal(!!shown, on); } assert.deepEqual([shown.label, shown.kids[0].value, shown.kids[0].textContent], ['Everyone together', 'firefight', MODES.firefight.name]);
  assert.equal(split({ mode: 'firefight', pts: [[1, 3], [2, 5]], mine: { id: 1, frags: 0 }, name: () => 'Bob', limit: 20 }).rest, '', 'there is no first to 20');
  console.log('nine waves won');
}
console.log('firefight ok');
