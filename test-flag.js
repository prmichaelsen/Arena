// @scry.entry
// id: code.arena-flag-test~acae3918
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:tests", "tests"]
// summary: >
//   Checks Capture the Flag: rules, a place for both flags on every level, that somebody who walks onto either stand with the enemy's flag scores, the room setting that lets a flag count while your own is away, bots, texts. Also: test-flag.js, CTF, flaghome, own flag must be home to score, Sunder's stands, flag dropped in a vehicle, no way between the flags.
// applies: >
//   changing Capture the Flag, adding a level
// seeded_questions:
//   - "What does test-flag.js check?"
//   - "ctf test"
//   - "Is it tested that a flag counts at the stand of every level?"
// @scry.entry.end
// Capture the Flag: taking, dropping, returning and scoring, places for the flags on every level (the Sandbox too), that bots play it,
// and what the page says. `node test-flag.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import { MODES } from './public/modes.js';
import { status } from './public/objective.js';
import { LINES } from './public/announcer.js';
import { FLAG_LINES, caller, flagNews } from './public/flag.js';
import { lineFile } from './public/teams.js';
import { graph, route } from './paths.js';
import { floorAt, ringPoints } from './hill-places.js';
import { flags } from './flag-places.js';
import { part } from './sirocco-bunker.js';
import { LIE } from './mode-flag.js';
import level from './level.js';
import { create } from './sim.js';
import { SHOW, VOTE } from './next-vote.js';

let now = 1e12; Date.now = () => now;
// luck of our own, so that every run is the same: SEED=<n> tries another
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60;
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function arena(l, st) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  return { st, game, log, join, run, said: (t, what) => log.filter((m) => m.t === t && (!what || m.what === what)), marks: () => log.findLast((m) => m.t === 's').gm.marks };
}
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, hp: 100, ...more });
const MID = [0, 0.01, 50], FAR = [0, 0.01, -80];
function two() { // one on each team, both far from the flags
  const a = arena(flat, { mode: 'flag', bots: 0 }), x = a.join('X'), y = a.join('Y'), [me, foe] = x.team ? [y, x] : [x, y]; assert.deepEqual([me.team, foe.team], [0, 1]);
  put(me, MID); put(foe, FAR); a.run(0.1); return { ...a, me, foe, base: a.marks().map((m) => m.base) };
}
const shot = (a, by, who) => { put(by, [who.p[0], 0.01, who.p[2] + 10]); who.hp = 1; a.game.message(by.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert(who.dead, 'the shot missed'); };

{ // a flag at two ends of every level, with room round it, and a way from each to the other
  const lines = [];
  for (const l of S.allLevels(level).filter((l) => !l.hidden)) {
    S.setLevel(l); const g = graph(l.ways ? l : { ...l, ways: [], free: true, also: ringPoints(l.id) }), [a, b] = flags(l.id).map((f) => f.p), far = Math.hypot(a[0] - b[0], a[2] - b[2]);
    for (const p of [a, b]) {
      let ok = 0; for (const r of [1.2, ['gulch', 'sirocco'].includes(l.id) ? 1.8 : 3]) for (let i = 0; i < 12; i++) { const x = p[0] + Math.sin(i * Math.PI / 6) * r, z = p[2] + Math.cos(i * Math.PI / 6) * r, f = floorAt(x, p[1], z, 1.5); if (f !== null && Math.abs(f - p[1]) < 1.2 && (!S.blocked([x, f + 0.05, z]) || !S.blocked([x, f + S.STEP, z])) && !S.beltAt([x, f, z])) ok++; }
      assert(ok >= 22 && !S.blocked([p[0], p[1] + 0.05, p[2]]), `${l.id}: no room for a flag at ${p} (${ok} of 24)`); assert(!S.pads.some((q) => Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < 4), `${l.id}: a jump pad at the flag`);
    }
    assert(far > 35, `${l.id}: the flags are ${far} m apart`); assert(route(g, [a[0], a[1] + 0.05, a[2]], b) && route(g, [b[0], b[1] + 0.05, b[2]], a), `${l.id}: no way between the flags`); lines.push(`${l.id} ${Math.round(far)}`);
  }
  S.setLevel(level); const [a, b] = flags('a new level'); assert(Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) > 20, 'a level nobody has picked places for still has two');
  console.log(`flags on every level, metres apart: ${lines.join(', ')}`);
}
{ // take it, bring it home
  const a = two(), { me, foe, st, base } = a; assert(a.marks().every((m) => m.k === 'flag' && m.home));
  put(me, base[0]); a.run(0.3); assert(a.marks()[0].home && !a.said('flag').length, 'your own flag at home is not picked up');
  put(me, base[1]); a.run(0.1); assert.equal(a.marks()[1].by, me.id); assert.deepEqual(a.said('flag'), [{ t: 'flag', what: 'take', team: 1, by: me.id }]); assert.deepEqual(st.score, [0, 0]);
  put(me, base[0]); a.run(0.1); assert.deepEqual(st.score, [1, 0], 'home: a point'); assert(a.marks()[1].home); assert.equal(a.said('flag', 'score')[0].by, me.id); assert.equal(me.frags, 0);
  // both flags out: neither counts
  put(me, base[1]); put(foe, base[0]); a.run(0.1); assert.deepEqual(a.marks().map((m) => m.by), [foe.id, me.id]);
  put(me, base[0]); put(foe, base[1]); a.run(1); assert.deepEqual(st.score, [1, 0], 'it does not count while your own is gone');
  put(foe, FAR); a.run(0.1); shot(a, me, foe); a.run(0.1); assert.equal(a.marks()[0].by, undefined); assert.equal(Math.round(a.marks()[0].p[2]), -80, 'it drops where they died'); assert(a.marks()[0].left > LIE - 500);
  put(me, base[0]); a.run(0.1); assert.deepEqual(st.score, [1, 0], 'nor while it lies somewhere');
  put(me, FAR); a.run(0.1); assert(a.marks()[0].home, 'touching your own flag returns it'); assert.equal(a.said('flag', 'return')[0].by, me.id); assert.equal(a.marks()[1].by, me.id, 'with the other one still on your back');
  put(me, base[0]); a.run(0.1); assert.deepEqual(st.score, [2, 0]);
  put(me, base[1]); a.run(0.1); put(me, base[0]); a.run(0.1); assert.equal(a.said('over')[0].team, 0, 'three win');
  a.run((SHOW + VOTE) / 1000 + 0.2); assert.deepEqual(st.score, [0, 0]); assert(a.marks().every((m) => m.home), 'a new match starts with both at home');
  console.log('taken, brought home, not while your own is gone, returned by touch, three win');
}
{ // on every level, somebody of each team who walks onto their own stand from 6 m away, as the page moves them, scores there
  for (const { id } of S.allLevels(level).filter((l) => !l.hidden)) for (const t of [0, 1]) {
    const a = arena(level, { level: id, mode: 'flag', bots: 0, botsHere: 0 }), me = a.join('Me'); me.team = t; a.run(0.1); const [own, other] = [t, 1 - t].map((k) => a.marks()[k].base);
    put(me, [other[0], other[1] + 0.02, other[2]]); a.run(0.1); assert.equal(a.marks()[1 - t].by, me.id, `${id}: the flag at ${other} is not taken`);
    // from every side that has a floor to walk on
    const from = Array.from({ length: 12 }, (_, i) => [own[0] + Math.sin(i * Math.PI / 6) * 6, own[2] + Math.cos(i * Math.PI / 6) * 6]).map(([x, z]) => [x, floorAt(x, own[1], z, 1.5), z]).filter((p) => p[1] !== null && !S.blocked([p[0], p[1] + 0.05, p[2]]));
    let there = 0; for (const p of from) { const e = { p: [p[0], p[1] + 0.02, p[2]], v: [0, 0, 0], ground: true }; for (let i = 0; i < 200 && Math.hypot(e.p[0] - own[0], e.p[2] - own[2]) > 0.5; i++) S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - own[0], e.p[2] - own[2]) }, DT); if (Math.hypot(e.p[0] - own[0], e.p[2] - own[2]) < 1 && Math.abs(e.p[1] - own[1]) < 0.3) { there++; if (there === 1) { put(me, e.p); a.run(0.1); } } }
    assert(there >= 2, `${id}: only ${there} of ${from.length} ways onto the stand at ${own}`); assert.equal(a.st.score[t], 1, `${id}: bringing the flag to ${own} does not count`);
  }
  console.log('on every level both stands can be walked onto, and a flag counts there');
}
{ // the room setting: with it off a flag counts while your own is carried off, and while it lies somewhere; the host can turn it back on in the middle of a match
  const a = two(), { me, foe, st, base } = a, both = () => { put(me, base[1]); put(foe, base[0]); a.run(0.1); assert.deepEqual(a.marks().map((m) => m.by), [foe.id, me.id]); put(foe, FAR); }, set = (v) => { const host = a.game.level.host === me.name ? me : foe; a.game.message(host.id, { t: 'dials', set: { flaghome: v } }); assert.equal(st.dials.flaghome, v); };
  const gm = () => a.log.findLast((m) => m.t === 's').gm; a.run(0.1); assert.equal(st.dials.flaghome, 1, 'on at first'); assert(!gm().free);
  both(); put(me, base[0]); a.run(0.5); assert.deepEqual(st.score, [0, 0], 'on: it does not count'); set(0); a.run(0.1); assert(gm().free); assert.deepEqual(st.score, [1, 0], 'off: it does'); assert.equal(a.marks()[0].by, foe.id, 'and they still have mine');
  put(me, base[1]); a.run(0.1); shot(a, me, foe); a.run(0.1); assert(a.marks()[0].left > 0); put(me, base[0]); a.run(0.1); assert.deepEqual(st.score, [2, 0], 'also while mine lies somewhere');
  put(foe, MID); put(me, a.marks()[0].p); a.run(0.1); assert(a.marks()[0].home); set(1); both(); put(me, base[0]); a.run(0.5); assert.deepEqual(st.score, [2, 0], 'on again');
  // a bot that carries a flag waits beside its stand for its own, or with the setting off goes onto it
  for (const [v, want] of [[1, false], [0, true]]) {
    const b = arena(flat, { mode: 'flag', bots: 4, dials: { flaghome: v } }), man = b.join('Man'); b.run(1); const bot = Object.values(b.st.players).find((p) => p.bot && p.team !== man.team), its = b.marks().map((m) => m.base);
    put(bot, [0, 0.01, 0]); Object.assign(b.st.m.flags[man.team], { by: bot.id, home: false }); Object.assign(b.st.m.flags[bot.team], { by: man.id, home: false });
    for (const p of Object.values(b.st.players)) if (p !== bot && p !== man) p.paused = now; let n = 0; for (; n < 40 && !b.st.score[bot.team]; n++) { man.hp = bot.hp = 100; put(man, [85, 0.01, 85]); b.run(0.5); }
    assert.equal(b.st.score[bot.team] > 0, want, `setting ${v}: the bot ${want ? 'did not bring it home' : 'scored'}`); assert(Math.hypot(bot.p[0] - its[bot.team][0], bot.p[2] - its[bot.team][2]) < 90);
  }
  console.log('with "Own flag must be home to score" off a flag counts while your own is away, and bots go straight home');
}
{ // how else it is dropped
  const a = two(), { me, foe, st, base } = a, grab = () => { put(me, base[1]); put(foe, FAR); a.run(0.1); assert.equal(a.marks()[1].by, me.id); };
  grab(); put(me, MID); a.run(0.1); shot(a, foe, me); a.run(0.1); put(foe, FAR); const at = a.marks()[1].p; a.run(LIE / 1000 - 1); assert.deepEqual(a.marks()[1].p, at); a.run(1.5); assert(a.marks()[1].home, 'left lying it goes home by itself'); assert.equal(a.said('flag', 'back').length, 1);
  grab(); put(me, [200, -80, 0]); a.run(0.5); a.run(3); assert(a.marks()[1].home, 'lost in space it is home again');
  grab(); put(me, MID); a.run(0.1); me.paused = now; a.run(0.1); assert(a.marks()[1].p && !a.marks()[1].home, 'pausing drops it'); me.paused = 0; a.run(0.1); assert.equal(a.marks()[1].by, me.id, 'and a teammate, or you, can pick it up where it lies');
  me.team = 1; a.run(0.1); assert(!a.marks()[1].by, 'whoever changes sides drops it'); me.team = 0;
  const b = two(), g2 = b.base; put(b.me, g2[1]); b.run(0.1); b.game.away(b.me.id); b.run(0.1); assert(!b.marks()[1].by, 'whoever leaves drops it');
  // the time ends it: the one ahead, or a draw
  const c = two(); c.st.score = [1, 2]; c.st.m.ends = now + 100; c.run(0.3); assert.equal(c.said('over')[0].team, 1); const d = two(); d.st.m.ends = now + 100; d.run(0.3); assert.equal(d.said('over')[0].team, -1);
  console.log('dropped by dying, leaving, pausing and changing sides; it goes home after 30 s');
}
{ // no vehicle carries a flag
  const a = arena(level, { level: 'sandbox', mode: 'flag', botsHere: 0 }), me = a.join('Me'), foe = a.join('Foe'); a.run(0.2); const t = 1 - me.team; put(foe, [0, 0.05, 60]);
  put(me, a.marks()[t].base); a.run(0.1); assert.equal(a.marks()[t].by, me.id, 'the Sandbox has it too');
  const car = a.st.cars.list[0]; put(me, [car.p[0] + 2, car.p[1] + 0.05, car.p[2]]); a.run(0.05); a.game.message(me.id, { t: 'ride' }); assert(me.car, 'did not get in'); a.run(0.1); assert(a.marks()[t].p && !a.marks()[t].by, 'getting in drops it'); assert.equal(a.st.score[1 - t], 0);
  console.log('whoever gets into a vehicle drops it');
}
{ // people come back near their own flag, and bots play it everywhere
  const s = arena(level, { level: 'vantage3', mode: 'flag', bots: 8 }); s.run(8); const side = [0, 0], base = s.marks().map((m) => m.base[2]);
  for (let i = 0; i < 40; i++) { const p = Object.values(s.st.players).filter((q) => q.team === i % 2)[0]; p.dead = true; p.respawn = 0; s.game.tick(DT, now += 17); side[p.team] += Math.sign(p.p[2]) === Math.sign(base[p.team]) ? 1 : 0; } assert(side[0] > 13 && side[1] > 13, `on their own side: ${side} of 20`);
  let took = 0, home = 0;
  for (const { id } of S.allLevels(level).filter((l) => !l.hidden)) { const a = arena(level, { level: id, mode: 'flag', botsHere: 6 }); a.run(100); if (!a.said('flag', 'take').length) a.run(100); /* Gulch's flags are a long way up: one seed in six took none in 100 s */ took += a.said('flag', 'take').length; home += a.said('flag', 'score').length; assert(a.said('flag', 'take').length, `no flag was taken on ${id}`); }
  assert(home >= 8, `bots brought home ${home}`); console.log(`bots on every level, 100 s each: ${took} flags taken, ${home} brought home`);
}
{ // on Sunder they stand 14 m up, where the originator put them, on flat floor, and a bot alone gets up the Dam's open stair and home with one. It once took the steps ahead for a gap
  const l = S.allLevels(level).find((x) => x.id === 'sunder'); S.setLevel(l); assert.deepEqual(flags('sunder').map((f) => f.p), [[108, 14, -11], [-110, 14, -9]]);
  for (const { p } of flags('sunder')) for (let i = 0; i < 24; i++) for (const r of [1.2, 2.5, 3]) { const [x, z] = [p[0] + Math.sin(i * Math.PI / 12) * r, p[2] + Math.cos(i * Math.PI / 12) * r]; assert(floorAt(x, 14, z, 1.5) === 14 && !S.blocked([x, 14.05, z]), `no flat floor at ${x}, ${z}`); }
  const home = [0, 0]; for (let k = 0; k < 4; k++) { const a = arena(level, { level: 'sunder', mode: 'flag', bots: 2 }); a.run(1.1); const [b, other] = Object.values(a.st.players).filter((p) => p.bot); b.team = k % 2; Object.assign(other, { team: 1 - b.team, dead: true, respawn: Infinity }); /* teams are never uneven, so there is another one, which stays dead */ a.run(100); for (const m of a.said('flag', 'score')) home[1 - m.team]++; assert(a.said('flag', 'score').length >= 2, `a bot alone on Sunder brought home ${a.said('flag', 'score').length} in 100 s`); }
  assert(home[0] > 1 && home[1] > 1, `magenta ${home[0]}, cyan ${home[1]}`);
  console.log(`a bot alone on Sunder, 4 times 100 s: ${home[0]} brought home by magenta, ${home[1]} by cyan`);
}
{ // on Vantage they stand in opposite corners, where the originator put them: on the platform 8 m up, under the nest and not on it. Everyone finds a way there, and bots bring flags home to both
  const l = S.allLevels(level).find((x) => x.id === 'vantage3'); S.setLevel(l); const g = graph(l), two = flags('vantage3').map((f) => f.p); assert.deepEqual(two, [[106, 8, -104], [-106, 8, 104]]);
  for (const p of two) { for (let i = 0; i < 24; i++) for (const r of [0.6, 1.25, 1.5]) { const [x, z] = [p[0] + Math.sin(i * Math.PI / 12) * r, p[2] + Math.cos(i * Math.PI / 12) * r]; assert(floorAt(x, 8, z, 1.5) === 8 && !S.blocked([x, 8.05, z]), `no flat floor at ${x}, ${z}`); }
    assert(S.rayWorld([p[0], 9, p[2]], [0, 1, 0]) > 3, 'no room overhead'); for (const from of l.spawns) assert(route(g, [from[0], from[1] + 0.05, from[2]], p) && route(g, [p[0], 8.05, p[2]], from), `no way between ${from} and the flag at ${p}`); }
  const home = [0, 0]; for (let k = 0; k < 2; k++) { const a = arena(level, { level: 'vantage3', mode: 'flag', bots: 8 }); a.run(200); for (const m of a.said('flag', 'score')) home[1 - m.team]++; }
  assert(home[0] && home[1], `magenta ${home[0]}, cyan ${home[1]}`); console.log(`bots on Vantage, twice 200 s: ${home[0]} brought home by magenta, ${home[1]} by cyan`);
}
{ // on Ice Caverns one stands in each base, and bots take both and bring them home
  const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l); const g = graph(l), two = flags('ice').map((f) => f.p); assert.deepEqual(two.map((p) => p.map(Math.round).map((n) => n + 0)), [[-98, 6, 10], [101, 0, -10]], 'each on the floor of its base');
  for (const [a, b] of [two, [...two].reverse()]) assert(route(g, a, b), `no way from ${a} to ${b}`);
  const s = arena(level, { level: 'ice', mode: 'flag', bots: 8 }); s.run(300); const took = [0, 1].map((t) => s.said('flag', 'take').filter((m) => m.team === t).length); assert(took[0] && took[1], `taken: magenta's ${took[0]}, cyan's ${took[1]}`);
  const home = s.said('flag', 'score').length; assert(home, 'none brought home'); console.log(`bots on Ice Caverns, 300 s: magenta's flag taken ${took[0]} times, cyan's ${took[1]}, ${home} brought home`);
}
{ // on Gulch each stands at the open end of an unfinished bridge, and a carrier who came down into the canyon gets back up to it
  const l = S.allLevels(level).find((x) => x.id === 'gulch'); S.setLevel(l); const g = graph(l);
  for (const { p } of flags('gulch')) {
    assert(p[1] - S.ground.height(p[0], p[2]) > 6, `not on the bridge: ${p}`); const out = Math.sign(-p[2]), deck = (d) => p[1] + 1 - S.rayWorld([p[0], p[1] + 1, p[2] + d * out], [0, -1, 0]); assert(Math.abs(deck(4) - p[1]) < 0.1 && deck(7) < p[1] - 1 && Math.abs(deck(-15) - p[1]) < 0.1, 'it is at the open end');
    for (const from of l.spawns) assert(route(g, [from[0], from[1] + 0.05, from[2]], p), `no way from ${from} up to the flag at ${p}`);
  }
}
{ // on Sirocco each is inside its team's bunker, on the lower floor, with a way in from every side; magenta's is the west one
  const l = S.allLevels(level).find((x) => x.id === 'sirocco'); S.setLevel(l); const g = graph(l), two = flags('sirocco').map((f) => f.p); assert(two[0][0] < 0 && two[1][0] > 0);
  for (const p of two) { assert.equal(part(p), 'lower floor'); for (const from of l.spawns) assert(route(g, [from[0], from[1] + 0.05, from[2]], p), `no way from ${from} into the bunker`); for (const [dx, dz] of [[9, 0], [-9, 0], [0, 9], [0, -9]]) { const y = p[1] + 1, len = Math.hypot(dx, dz); assert(S.rayWorld([p[0], y, p[2]], [dx / len, 0, dz / len]) > 7, 'a wall right beside it'); } }
}
{ // what the page says: one small line, never anything in the middle of the screen
  const who = (id) => `P${id}`, gm = (...marks) => ({ left: 61000, marks: marks.map((m, team) => ({ ...m, team })) }), at = { home: true }, say = (g, mine, side) => status('flag', g, who, mine, side);
  assert.equal(say(gm(at, { by: 7 }), 7, 0), 'Bring it home: your magenta ring  ·  1:01'); assert.equal(say(gm({ by: 9 }, { by: 7 }), 7, 0), 'It counts once your own flag is home. Now: P9 has it  ·  1:01');
  assert.equal(say({ ...gm({ by: 9 }, { by: 7 }), free: true }, 7, 0), 'Bring it home: your magenta ring  ·  1:01', 'nothing about your own flag when it does not matter');
  assert.equal(say(gm(at, { left: 11200 }), 1, 1), 'Your flag: dropped, home in 12 s  ·  Enemy flag: home  ·  1:01'); assert.match(say(gm(at, { by: 7 }), 0, undefined), /^Magenta flag: home  ·  Cyan flag: P7 has it/);
  assert.equal(say({ ...gm(at, at), hint: true }, 1, 1), 'You are Cyan. Take the magenta flag and bring it home, to your own cyan flag  ·  1:01'); assert(MODES.flag.teams);
  const page = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'), told = fs.readFileSync(new URL('public/flag-voice.js', import.meta.url), 'utf8'); assert(/^    flag: \(m\) => flags\.news\(m\),/m.test(page) && !told.includes('big('), 'nothing large on the screen'); for (const t of FLAG_LINES) assert(LINES.includes(t), t);
  // the announcer, from each side; whoever only watches hears nothing
  const line = (what, team, side) => flagNews({ what, team, by: 9 }, { side, name: who }).line;
  assert.deepEqual(['take', 'drop', 'score', 'return', 'back'].map((w) => [line(w, 0, 0), line(w, 0, 1), line(w, 0, undefined)]), [['Your flag was taken', 'Enemy flag taken', null], ['Your flag was dropped', 'Enemy flag dropped', null], ['Enemy captured your flag', 'Flag captured', null], ['Your flag is home again', null, null], ['Your flag is home again', null, null]]);
  assert.equal(FLAG_LINES.length, 7); for (const t of FLAG_LINES) assert(fs.statSync(new URL(`.${lineFile(t)}`, import.meta.url)).size > 10000, `no recording of "${t}"`);
  // one after the other, and what is old news is left out
  const heard = [], real = globalThis.setTimeout; let clock = 0, due = []; globalThis.setTimeout = (f, ms) => { due.push([clock + ms, f]); return due.length; };
  const calls = caller((t) => { heard.push([clock, t]); return 2; }, () => clock), pass = (to) => { for (due.sort((a, b) => a[0] - b[0]); due[0]?.[0] <= to; due.sort((a, b) => a[0] - b[0])) { const [t, f] = due.shift(); clock = t; f(); } clock = to; };
  calls.say('a'); pass(500); calls.say('b'); pass(600); calls.say('c'); calls.say('d'); pass(20000); calls.say('e'); globalThis.setTimeout = real;
  assert.deepEqual(heard, [[0, 'a'], [2030, 'b'], [4060, 'c'], [20000, 'e']]);
  console.log('one small line, and seven lines of the announcer from each team\'s side, one after the other');
}
