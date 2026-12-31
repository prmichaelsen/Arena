// The team modes: Territories, Bomb and Advance. How each is played and won, that teams swap sides, that bots play it on both teams, and
// that there is a place for it on every level. `node test-team-modes.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { MODES, TEAMS } from './public/modes.js';
import { status } from './public/objective.js';
import { scoreLine } from './public/teams.js';
import { places } from './mode-places.js';
import * as T from './mode-territories.js';
import * as B from './mode-bomb.js';
import * as A from './mode-advance.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
// luck of our own, so that every run is the same: SEED=<n> tries another
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
// the Sandbox's name, so that the circles are where they are there, well away from where people start here
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function arena(l, st) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m.t === 'kill' ? { ...m, teams: [m.by, m.who].map((id) => st.players[id]?.team) } : m) }); // a match that ends deals new teams, so what counts is the team at the time
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  const said = (t, what) => log.filter((m) => m.t === t && (!what || m.what === what));
  return { st, game, log, join, run, said, gm: () => log.findLast((m) => m.t === 's').gm };
}
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, hp: 100, ...more });
const FAR = [70, 0.01, 0];
function two(mode) { // one on each team, both far from everything
  const a = arena(flat, { mode, bots: 0 }), x = a.join('X'), y = a.join('Y'), [me, foe] = x.team ? [y, x] : [x, y]; assert.deepEqual([me.team, foe.team], [0, 1]);
  const away = () => { put(me, FAR); put(foe, [-70, 0.01, 0]); }; away(); a.run(0.1); return { ...a, me, foe, away };
}

for (const l of S.allLevels(level)) { // every level has its circles, all different and apart
  S.setLevel(l); for (const [use, least] of [['zones', 3], ['sites', 2], ['line', 3]]) { const all = places(l.id, use).map((z) => z.p); assert(all.length >= least && new Set(all.map(String)).size === all.length, `${l.id}: ${use}`); for (const [i, p] of all.entries()) for (const q of all.slice(i + 1)) assert(Math.hypot(p[0] - q[0], (p[1] - q[1]) * 3, p[2] - q[2]) > 9, `${l.id}: two of its ${use} touch`); }
}
{ // a level nobody has picked places for still has some
  S.setLevel(level); for (const use of ['zones', 'sites', 'line']) assert(places('a new level', use).every((z) => z?.p.every(Number.isFinite))); assert(places('a new level').length >= 3);
}
{ // Territories
  const a = two('territories'), { me, foe, st } = a, z = () => a.gm().marks; assert.equal(z().length, 3); assert.deepEqual(z().map((m) => m.team), [-1, -1, -1]);
  put(me, z()[0].p); a.run(T.TAKE - 0.3); assert.equal(z()[0].team, -1); assert(z()[0].take > 80); a.run(0.5); assert.equal(z()[0].team, 0, 'taken after 3 s alone');
  a.away(); let from = st.score[0]; a.run(2); near(st.score[0] - from, 2, 0.05, 'it scores with nobody there'); assert.equal(st.score[1], 0);
  put(me, z()[1].p); a.run(T.TAKE + 0.2); a.away(); from = st.score[0]; a.run(2); near(st.score[0] - from, 4, 0.05, 'two circles score twice as fast');
  put(foe, z()[0].p); put(me, z()[0].p); a.run(5); assert.equal(z()[0].team, -2, 'both in it: fought over'); assert.equal(st.m.own[0].team, 0); put(me, FAR); a.run(1); a.away(); a.run(4); assert.equal(st.m.own[0].k, 0, 'half taken and left, it goes back');
  put(foe, z()[0].p); a.run(T.TAKE + 0.2); assert.equal(z()[0].team, 1, 'and the enemy takes it over'); a.away(); assert.equal(me.frags, 0);
  st.score[1] = MODES.territories.to - 0.5; a.run(1); assert.deepEqual(a.said('over'), [{ t: 'over', team: 1, name: 'Cyan' }]);
  const b = two('territories'); b.st.score = [30, 20]; b.st.m.ends = now + 100; b.run(0.3); assert.equal(b.said('over')[0].team, 0, 'the one ahead wins when the time is up');
  const c = two('territories'); c.st.m.ends = now + 100; c.run(0.3); assert.equal(c.said('over')[0].team, -1, 'a draw is a draw');
  console.log('Territories: taken in 3 s alone, held circles score, fought-over ones cannot be taken');
}
{ // Bomb
  const a = two('bomb'), { st } = a, sides = () => (st.m.attack ? [a.foe, a.me] : [a.me, a.foe]); let [at, de] = sides(); assert.equal(a.gm().marks.length, 2); assert.equal(a.gm().attack, st.m.attack);
  const site = (i = 0) => places('sandbox', 'sites')[i].p; S.setLevel(flat);
  put(de, site()); a.run(B.PLANT + 1); assert.equal(st.m.planted, -1, 'a defender cannot plant'); a.away();
  put(at, site()); a.run(B.PLANT - 0.5); a.away(); a.run(0.1); put(at, site()); a.run(B.PLANT - 0.5); assert.equal(st.m.planted, -1, 'leaving starts it over'); assert(a.gm().work > 80);
  a.run(0.7); assert.equal(st.m.planted, 0); assert.equal(a.said('bomb', 'planted')[0].by, at.id); assert.equal(a.gm().marks[0].k, 'bomb');
  // defused
  put(at, FAR); a.run(1); put(at, site()); a.run(B.DEFUSE + 0.5); assert(a.gm().planted, 'an attacker does not defuse it'); a.away(); put(de, site()); a.run(B.DEFUSE - 0.3); assert(a.gm().planted); a.run(0.5); assert.equal(a.said('bomb', 'defused')[0].by, de.id); assert.equal(st.score[de.team], 1, 'the round goes to the defenders'); assert.equal(st.score[at.team], 0);
  // the teams swap
  const was = st.m.attack; a.run(B.REST / 1000 + 0.2); assert.equal(st.m.attack, 1 - was, 'the teams swap'); [at, de] = sides(); a.away();
  // it goes off: whoever is near dies, the attackers have the round
  put(at, site(1)); a.run(B.PLANT + 0.2); assert.equal(st.m.planted, 1); put(at, FAR); put(de, [site(1)[0] + 5, 0.01, site(1)[2]]); const deaths = de.deaths, before = st.score[at.team]; a.run(B.FUSE / 1000 + 0.2); assert.equal(st.score[at.team], before + 1); assert(de.deaths === deaths + 1, 'the blast'); assert(!at.dead); assert.equal(at.frags + de.frags, 0);
  // nobody plants
  a.run(B.REST / 1000 + 0.2); [at, de] = sides(); a.away(); const d0 = st.score[de.team]; a.run(B.ROUND / 1000 + 0.2); assert.equal(st.score[de.team], d0 + 1, 'no bomb: the defenders have the round'); assert.equal(a.said('bomb', 'held').length, 1);
  a.run(B.REST / 1000 + 0.2); [at, de] = sides(); a.away(); st.score[de.team] = MODES.bomb.to - 1; a.run(B.ROUND / 1000 + 0.2); assert.equal(a.said('over')[0]?.team, de.team, 'four rounds win');
  // killed while planting
  const b = two('bomb'), [p, q] = b.st.m.attack ? [b.foe, b.me] : [b.me, b.foe]; put(p, site()); b.run(B.PLANT - 0.5); put(q, [site()[0], 0.01, site()[2] + 10]); p.hp = 1; b.game.message(q.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert(p.dead); b.run(1); assert.equal(b.st.m.planted, -1); assert.equal(b.st.m.work, 0, 'killing them stops it');
  console.log('Bomb: planted and defused by standing there, it goes off, the teams swap, four rounds win');
}
{ // Advance
  const a = two('advance'), { st } = a, line = () => a.gm().marks; let [at, de] = st.m.attack ? [a.foe, a.me] : [a.me, a.foe]; S.setLevel(flat);
  assert.deepEqual(line().map((z) => z.off), [undefined, true, true]);
  put(at, line()[1].p); a.run(2); assert.equal(st.m.k, 0, 'B is not open yet'); put(at, line()[0].p); a.run(4); near(st.m.k, 4 / A.TAKE, 0.02, 'half way');
  put(de, line()[0].p); a.run(2); near(st.m.k, 4 / A.TAKE, 0.02, 'a defender in it stops them'); assert.equal(line()[0].team, -2); put(at, FAR); a.run(2); near(st.m.k, 4 / A.TAKE, 0.02, 'and what is done stays done');
  a.away(); put(at, line()[0].p); const until = st.m.until; a.run(4.2); assert.equal(st.m.on, 1, 'A has fallen'); assert.equal(st.m.until, until + A.MORE, 'which gives more time'); assert.equal(line()[1].off, undefined); assert.equal(line()[0].team, st.m.attack);
  for (const i of [1, 2]) { put(at, places('sandbox', 'line')[i].p); a.run(A.TAKE + 0.2); } assert.equal(st.score[at.team], 3); assert.equal(a.said('over').length, 0, 'the other team has its turn');
  const first = st.m.attack; a.run(A.REST / 1000 + 0.2); assert.equal(st.m.attack, 1 - first); assert.equal(st.m.on, 0); [at, de] = [de, at]; a.away();
  // the second team is slower: it takes all three too, and loses
  a.run(20); for (const i of [0, 1, 2]) { put(at, places('sandbox', 'line')[i].p); a.run(A.TAKE + 0.2); } assert.deepEqual(a.said('over'), [{ t: 'over', team: first, name: TEAMS[first].name }], 'as many circles: the faster team wins');
  // more circles win, time ends a half, and with nothing done by either it is a draw
  const b = two('advance'); b.away(); b.run(A.HALF / 1000 + 0.2); assert.equal(b.said('advance', 'end').length, 1); b.run(A.REST / 1000 + 0.2); const w = b.st.m.attack ? b.foe : b.me; b.away(); put(w, places('sandbox', 'line')[0].p); b.run(A.TAKE + 0.2); b.away(); b.run((A.HALF + A.MORE) / 1000); assert.equal(b.said('over')[0].team, w.team);
  const c = two('advance'); for (let i = 0; i < 2; i++) { c.away(); c.run((A.HALF + A.REST) / 1000 + 0.3); } assert.equal(c.said('over')[0].team, -1);
  // people come back on their own side of it
  const s = arena(level, { level: 'gulch', mode: 'advance', bots: 8 }); s.run(6); const l = places('gulch', 'line').map((z) => z.p), side = { 0: 0, 1: 0 };
  for (let i = 0; i < 20; i++) { s.st.m.until = now + 1e6; s.game.tick(DT, now += 17); const p = Object.values(s.st.players).find((q) => q.team === i % 2); s.log.length = 0; p.dead = true; p.respawn = 0; s.game.tick(DT, now += 17); side[p.team] += p.p[0] / 20; }
  assert(l[0][0] < l[2][0]); assert(side[s.st.m.attack] < side[1 - s.st.m.attack], `attackers start behind: ${JSON.stringify(side)}`);
  console.log('Advance: one circle opens the next, both teams attack once, more circles or the faster team wins');
}
{ // bots play them on both teams, and teammates never hurt each other there either
  const did = { bomb: 0, advance: 0 };
  for (const id of ['orbit', 'pocket', 'gulch', 'mirewood', 'sandbox']) {
    const t = arena(level, { level: id, mode: 'territories', botsHere: 6 }); t.run(100); assert(t.st.score[0] + t.st.score[1] > 15, `territories on ${id}: ${t.st.score}`);
    const b = arena(level, { level: id, mode: 'bomb', botsHere: 6 }); b.run(150); did.bomb += b.said('bomb', 'planted').length; assert(b.said('bomb', 'round').length > 1, `bomb on ${id} has no second round`);
    const v = arena(level, { level: id, mode: 'advance', botsHere: 6 }); v.run(150); did.advance += v.said('advance', 'taken').length;
    for (const g of [t, b, v]) for (const k of g.said('kill')) if (k.by !== k.who) assert(k.teams[0] !== k.teams[1] || k.teams[0] === undefined, `a teammate was killed on ${id}`);
  }
  assert(did.bomb >= 4 && did.advance >= 4, `bots hardly do anything: ${JSON.stringify(did)}`);
  console.log(`bots play the team modes: ${did.bomb} bombs planted and ${did.advance} circles taken on five levels`);
}
{ // what the page says
  const gm = (marks, more) => ({ left: 61000, marks, ...more }), who = String;
  assert.equal(status('territories', gm([{ team: 1 }, { team: 0 }, { team: 1, name: 'C', take: 40 }]), who, 1, 1), 'You hold 2 of 3  ·  C is being taken: 40%  ·  1:01');
  assert.match(status('bomb', gm([], { attack: 0, round: 9000 }), who, 1, 0), /^Attack: plant/); assert.match(status('bomb', gm([], { attack: 0, round: 9000 }), who, 1, 1), /^Defend A and B/); assert.match(status('bomb', gm([], { attack: 0, round: 9000, planted: true, work: 50 }), who, 1, 1), /^Defuse the bomb.*defusing 50%.*0:09$/);
  assert.equal(status('advance', gm([{ take: 30 }], { attack: 1, round: 5000, name: 'B' }), who, 1, 1), 'Attack: take B  ·  30% taken  ·  0:05'); assert.equal(typeof scoreLine, 'function');
  console.log('the page says how each team mode stands');
}
