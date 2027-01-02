// The match modes for everyone on their own: King of the Hill, Relic, Titan and Outbreak. How each scores, how it is won, what is
// handed on, that bots play it, and that there is a place for it on every level. `node test-modes.js`. Drives sim.js directly.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { BIG, HIDE, MODES, MOST, RUN, TOUGH } from './public/modes.js';
import { cardOf } from './public/lower-third.js';
import { outline, status, pointsLine } from './public/objective.js';
import { graph, route } from './paths.js';
import { places } from './mode-places.js';
import { MOVE } from './mode-hill.js';
import { BACK } from './mode-relic.js';
import { ROUND } from './mode-outbreak.js';
import { REST } from './round-break.js';
import level from './level.js';
import { create } from './sim.js';
import { SHOW, VOTE } from './next-vote.js';

let now = 1e12; Date.now = () => now;
// luck of our own, so that every run is the same: SEED=<n> tries another
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
// the Sandbox's name, so that the circles and the relic are where they are there, well away from where people start here
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function arena(l, st) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  return { st, game, log, join, run, gm: () => log.findLast((m) => m.t === 's').gm, pts: (p) => st.m.pts[p.id] ?? 0 };
}
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, ...more });
const frag = (a, by, who) => { for (const o of Object.values(a.st.players)) if (!o.dead && !o.dummy) o.p = [-60, 0.01, o.id * 3]; put(by, [0, 0.01, 0], { hp: 100 }); put(who, [0, 0.01, -10], { hp: 1 }); a.game.message(by.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert(who.dead, 'the frag did not happen'); };

{ // every level has places with room, that can be walked to from everywhere people start
  for (const l of S.allLevels(level).filter((l) => !l.hidden)) { // no mode is played on a hidden one
    S.setLevel(l); const g = graph(l.ways ? l : { ...l, ways: [], free: true }), all = places(l.id); assert(all.length >= 3, `${l.id} has ${all.length} places`);
    for (const use of ['zones', 'sites', 'line']) for (const z of places(l.id, use)) if (!all.some((q) => String(q.p) === String(z.p))) all.push(z); // a mode's own
    for (const { p, r } of all) {
      let ok = 0; for (const k of [r / 2, r]) for (let i = 0; i < 12; i++) { const q = [p[0] + Math.sin(i * Math.PI / 6) * k, p[1], p[2] + Math.cos(i * Math.PI / 6) * k], y = q[1] + 1.5 - S.rayWorld([q[0], q[1] + 1.5, q[2]], [0, -1, 0]); if (Math.abs(y - p[1]) < (S.ground ? 1.8 : 0.8) && !S.blocked([q[0], y + 0.05, q[2]])) ok++; }
      assert(ok / 24 >= 0.75 && !S.blocked([p[0], p[1] + 0.05, p[2]]) && !S.beltAt(p), `${l.id}: no room at ${p} (${ok} of 24)`);
      const from = l.spawns.filter((s) => route(g, [s[0], s[1] + 0.05, s[2]], p)).length; assert(from >= l.spawns.length * 0.7, `${l.id}: ${p} can be reached from ${from} of ${l.spawns.length} starts`);
    }
  }
  console.log('every level has places for the modes, and they can be reached');
}
{ // King of the Hill
  const a = arena(flat, { mode: 'hill', bots: 0 }), me = a.join('Me'), foe = a.join('Foe'), zone = () => a.gm().marks[0], told = (p) => cardOf('hill', a.gm(), { mine: p.id, alive: !p.dead })?.title; a.run(0.1); // told: on the card in the lower third
  const hold = (secs) => { const from = a.pts(me); a.run(secs); return a.pts(me) - from; };
  put(me, zone().p); put(foe, [0, 0.01, 0]); near(hold(2), 2, 0.05, 'alone in it: a point a second'); assert.equal(zone().by, me.id); assert.equal(told(me), 'You control the hill'); assert.equal(told(foe), undefined, 'somebody else holds it');
  put(foe, zone().p); assert.equal(hold(2), 0, 'with someone else in it nobody scores'); assert.equal(zone().by, -1); assert.equal(told(me) ?? told(foe), undefined, 'fought over'); assert.equal(a.pts(foe), 0);
  put(foe, [0, 0.01, 0]); me.paused = now; assert.equal(hold(1), 0, 'nobody scores while paused'); me.paused = 0;
  put(me, [zone().p[0] + zone().r + 0.5, 0, zone().p[2]]); assert.equal(hold(1), 0, 'beside it');
  const seen = new Set(); for (let i = 0; i < 5; i++) { const was = zone().p; seen.add(String(was)); a.run(MOVE / 1000 + 0.1); assert.notDeepEqual(zone().p, was, 'it moves'); } assert(seen.size >= 3);
  frag(a, me, foe); assert.equal(me.frags, 1); const p = a.pts(me); assert(p < 3, 'a frag is no point');
  a.st.m.pts[me.id] = 59.9; put(me, zone().p); a.run(0.3); assert.deepEqual(a.log.filter((m) => m.t === 'over'), [{ t: 'over', id: me.id, name: 'Me' }]);
  a.run((SHOW + VOTE) / 1000 + 0.2); assert(a.pts(me) < 1, 'the next match starts at 0 (or a moment more, as people start where the circle may be)'); assert(a.log.some((m) => m.t === 'start'));
  // time: the most points win
  a.log.length = 0; a.st.m.pts[foe.id] = 7; put(me, [0, 0.01, 0]); a.st.m.ends = now + 500; a.run(1); assert.equal(a.log.find((m) => m.t === 'over').id, foe.id, 'the one ahead wins when the time is up');
  console.log('King of the Hill: alone scores, two do not, it moves, 60 or the time ends it');
}
{ // Relic
  const a = arena(flat, { mode: 'relic', bots: 0 }), me = a.join('Me'), foe = a.join('Foe'), it = () => a.gm().marks[0]; put(me, [0, 0.01, 0]); put(foe, [5, 0.01, 0]); a.run(0.1); // away from where people start, as the relic may lie there
  put(me, it().p); put(foe, [60, 0.01, 60]); a.run(0.1); assert.equal(it().by, me.id); assert.equal(it().p, undefined);
  const from = a.pts(me); put(me, [10, 0.01, 10]); a.run(2); near(a.pts(me) - from, 2, 0.05, 'a point a second while it is held');
  put(foe, [10, 0.01, 10]); a.run(0.5); assert.equal(it().by, me.id, 'nobody takes it out of your hands');
  put(foe, [10, 0.01, 20]); me.hp = 1; a.game.message(foe.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert(me.dead); a.run(0.05);
  assert.deepEqual(it().p.map((x) => Math.round(x) + 0), [10, 0, 10], 'it drops where they died'); const p = a.pts(me);
  put(foe, [10, 0.01, 10]); a.run(0.2); assert.equal(it().by, foe.id, 'and whoever walks over it has it'); assert.equal(a.pts(me), p);
  a.game.away(foe.id); a.run(0.1); assert(it().p, 'someone who leaves drops it'); put(me, [60, 0.01, 60]); a.run(BACK / 1000 + 0.2); assert.notDeepEqual(it().p.map((x) => Math.round(x) + 0), [10, 0, 10], 'left lying it goes to another place');
  put(me, it().p); a.run(0.1); assert.equal(it().by, me.id); put(me, [200, -80, 0]); a.run(1); assert(it().p && it().p[1] >= -0.1 && Math.abs(it().p[0]) <= 90, 'lost in space it comes back');
  a.st.m.pts[me.id] = 59.9; put(me, it().p); a.run(0.4); assert.equal(a.log.find((m) => m.t === 'over')?.id, me.id);
  console.log('Relic: held it scores, it drops where they die, and comes back when it is lost');
}
{ // Titan
  const a = arena(flat, { mode: 'titan', bots: 0 }), me = a.join('Me'), foe = a.join('Foe'), third = a.join('Third'); a.run(1); assert.deepEqual(a.gm().marks, []); a.run(4);
  const by = () => a.st.m.by; assert(by(), 'someone is chosen'); let t = a.st.players[by()], [x, y] = [me, foe, third].filter((p) => p !== t);
  assert.equal(t.big, BIG); assert.equal(x.big, undefined);
  frag(a, x, y); assert.equal(a.pts(x), 0, 'a frag by anyone else is no point'); put(y, [40, 0.01, 40]);
  // three times as tough, also against a gun that kills anyone else in one shot
  put(x, [0, 0.01, 0], { ammo: { sniper: 9 } }); put(t, [0, 0.01, -10], { hp: 100 }); a.game.message(x.id, { t: 'fire', w: 'sniper', d: S.dir(0, -0.05) }); assert.equal(t.hp, 100 - Math.round(MOST * TOUGH)); assert(!t.dead);
  put(x, [0, 0.01, 0]); put(t, [0, 0.01, -10], { hp: 100 }); a.game.message(x.id, { t: 'fire', w: 'rail', d: S.dir(0, 0.055) }); assert(t.hp < 100, 'a shot over anyone else’s head hits the Titan'); // 2.15 m up
  put(x, [0, 0.01, 0]); put(y, [0, 0.01, -10], { hp: 100 }); put(t, [50, 0.01, 0]); a.game.message(x.id, { t: 'fire', w: 'rail', d: S.dir(0, 0.055) }); assert.equal(y.hp, 100);
  frag(a, t, y); assert.equal(a.pts(t), 1, 'the Titan scores by frags');
  frag(a, x, t); assert.equal(by(), x.id, 'whoever kills the Titan is the next'); assert.equal(a.pts(x), 1); assert.equal(t.big, undefined); assert.equal(x.big, BIG); assert.equal(x.hp, 100);
  put(x, [0, 0.01, 0], { hp: 1 }); put(y, [40, 0.01, 40]); put(t, [40, 0.01, 0]); a.game.message(x.id, { t: 'fire', w: 'rocket', d: [0, -1, 0] }); a.run(0.3); assert(x.dead); assert.equal(by(), 0, 'by their own hand nobody gets it'); a.run(4.5); assert(by(), 'and someone is chosen');
  t = a.st.players[by()]; a.game.away(t.id); a.run(0.1); assert.equal(by(), 0); a.run(4.5); assert(by() && by() !== t.id, 'a Titan who leaves is replaced');
  t = a.st.players[by()]; put(t, [300, -80, 0]); a.run(0.1); assert(t.dead, 'space is deadly to a Titan too');
  a.run(6); t = a.st.players[by()]; x = [me, foe, third].find((p) => p !== t && !p.away); a.st.m.pts[t.id] = 14; frag(a, t, x); a.run(0.1); assert.equal(a.log.find((m) => m.t === 'over')?.id, t.id);
  a.game.message(Math.min(...Object.values(a.st.players).map((p) => p.id)), { t: 'mode', id: 'deathmatch' }); a.run((SHOW + VOTE) / 1000 + 1); assert(Object.values(a.st.players).every((p) => p.big === undefined), 'nobody stays big in another mode');
  console.log('Titan: tougher and bigger, only the Titan scores, and whoever kills the Titan is the next');
}
{ // Outbreak
  const a = arena(flat, { mode: 'outbreak', bots: 0 }), four = ['A', 'B', 'C', 'D'].map((n) => a.join(n)); a.st.nextMode = { id: 'outbreak', at: now }; a.run(0.1);
  const sick = () => four.filter((p) => p.sick), well = () => four.filter((p) => !p.sick); assert.equal(sick().length, 1, 'one in four starts infected'); const [z] = sick(), [p, q, r] = well(), started = new Set([z.id]);
  const apart = () => four.forEach((f, i) => put(f, [i * 20 - 30, 0.01, 40], { hp: 100 }));
  apart(); const from = a.pts(p); a.run(2); near(a.pts(p) - from, 2, 0.05, 'surviving is a point a second'); assert.equal(a.pts(z), 0);
  // the infected have a Dash Beam that never runs out and nothing else; survivors have none and cannot hurt each other
  a.log.length = 0; for (const w of ['rail', 'rocket', 'sniper']) { z.ammo = { sniper: 5 }; put(z, [0, 0.01, 0]); a.game.message(z.id, { t: 'fire', w, d: [0, 0, -1] }); } assert(!a.log.some((m) => m.t === 'rail' || m.t === 'rocket')); z.ammo = {};
  put(p, [0, 0.01, 0]); put(q, [0, 0.01, -2], { hp: 100 }); a.game.message(p.id, { t: 'fire', w: 'dash', d: [0, 0, -1] }); assert(!p.dash); a.game.message(p.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert.equal(q.hp, 100);
  put(z, [0, 0.01, -10], { hp: 100 }); put(q, [40, 0.01, 0]); put(p, [0, 0.01, 0]); a.game.message(p.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert.equal(z.hp, 100 - Math.round(level.weapons.rail.damage * HIDE), 'the infected are tougher');
  a.game.roster(); assert.equal(a.log.findLast((m) => m.t === 'who').ps.filter((w) => w.side === 'sick').length, 1);
  // it spreads, and only through them
  put(p, [0, 0.01, 0], { hp: 1 }); a.game.message(p.id, { t: 'fire', w: 'rocket', d: [0, -1, 0] }); a.run(0.2); assert(p.dead && !p.sick, 'dying by your own hand does not infect'); a.run(2); assert(!p.sick);
  const strike = (by, who) => { put(by, [0, 0.01, 0]); put(who, [0, 0.01, -12], { hp: 60 }); a.game.message(by.id, { t: 'fire', w: 'dash', d: [0, 0, -1] }); a.run(0.5); assert(who.sick, 'the dash did not kill'); };
  const kept = a.pts(p); apart(); strike(z, p); assert(p.sick, 'whoever they kill turns'); a.run(2); assert(!p.dead && p.sick); near(a.pts(p), kept, 0.3, 'and scores no more');
  apart(); strike(p, q); assert(q.sick, 'and passes it on'); a.log.length = 0; strike(q, r); a.run(0.1); assert.equal(a.log.find((m) => m.t === 'outbreak' && m.what === 'end')?.left, 0, 'all infected ends the round');
  for (let i = 0; i < 3; i++) { a.run(REST / 1000 + 0.2); assert.equal(sick().length, 1, 'a new round'); started.add(sick()[0].id); apart(); a.log.length = 0; a.st.m.pts = {}; a.run(ROUND / 1000); assert.equal(a.log.find((m) => m.t === 'outbreak' && m.what === 'end')?.left, 3, 'or the time does'); }
  assert.equal(started.size, 4, 'everyone has started infected once before anyone does twice');
  a.run(REST / 1000 + 0.2); apart(); { const w = well()[0]; a.st.m.pts[w.id] = MODES.outbreak.to - 0.2; } a.run(0.5); assert(a.log.some((m) => m.t === 'over'));
  // someone who comes in half way joins the infected; the infected run faster
  const b = arena(flat, { mode: 'outbreak', bots: 5 }); b.join('A'); b.run(20); assert(b.join('Late').sick); assert(RUN > 1);
  console.log('Outbreak: the infected have the Dash Beam only, it spreads, a round ends when all are infected or the time is up, and everyone has a turn');
}
{ // bots play for the points on small levels and big ones, with somebody on the server who only watches
  for (const mode of ['hill', 'relic', 'titan', 'outbreak']) for (const id of ['orbit', 'sunder', 'gulch', 'mirewood', 'sandbox']) {
    const a = arena(level, { level: id, mode, botsHere: 5 }); a.run(70); const pts = Object.values(a.st.m.pts), sum = pts.reduce((n, x) => n + x, 0);
    assert(sum > (mode === 'titan' ? 1 : 8) && pts.filter((x) => x > 0).length > 1, `${mode} on ${id}: bots have ${pts.map(Math.round)} points after 70 s`);
  }
  console.log('bots play every mode, in the Sandbox too');
}
{ // deathmatch is as it was: nothing of a mode is in it, and a match changes modes cleanly
  const a = arena(level, { level: 'orbit' }), ann = a.join('Ann'); a.run(5); assert(!a.st.m); assert(!('gm' in JSON.parse(JSON.stringify(a.log.findLast((m) => m.t === 's')))));
  for (const id of [...Object.keys(MODES).filter((m) => !MODES[m].needs), 'deathmatch']) /* Firefight cannot be played there */ { a.game.message(ann.id, { t: 'mode', id }); a.run(6); assert.equal(a.st.mode, id); assert.equal(!!a.gm(), !!MODES[id].to, id); a.game.message(ann.id, { t: 'choose', id: a.st.level === 'orbit' ? 'pocket' : 'orbit' }); a.run(2); assert.equal(a.st.mode, id, 'another level keeps the mode'); }
  for (const p of Object.values(a.st.players)) for (const k of ['sick', 'big', 'team']) assert.equal(p[k], undefined, `${k} is left over`);
  { const f = arena(flat, { bots: 0 }), me = f.join('Me'), foe = f.join('Foe'); me.frags = level.rules.fragLimit - 1; frag(f, me, foe); assert.equal(f.log.findLast((m) => m.t === 'over')?.id, me.id, 'first to the frag limit still wins'); }
  // the page keeps whatever comes as `level` for the next live update, so it has to be a whole one: a name there froze pages on 2026-12-31
  for (const m of a.log) assert(!('level' in m) || m.level.boxes, `${m.t} sends a level that is none: ${JSON.stringify(m.level)}`);
  // an update in the middle of a match keeps the points
  const b = arena(level, { level: 'orbit', mode: 'relic' }); b.run(40); const c = arena(level, JSON.parse(JSON.stringify(b.st))); c.run(1); for (const [id, n] of Object.entries(b.st.m.pts)) assert(c.st.m.pts[id] >= n);
  console.log('deathmatch is unchanged, and modes, levels and updates follow each other cleanly');
}
{ // what the page says
  const who = (id) => `P${id}`, gm = (m, more) => ({ left: 61000, pts: [[1, 5], [2, 9]], marks: m, ...more });
  assert.equal(pointsLine('hill', gm([]), 1, who), 'You 5.0  ·  P2 9.0  ·  first to 60  ·  1:01');
  assert.match(status('hill', gm([{ k: 'zone', by: 1, left: 9000 }]), who, 1), /^You hold the hill.*0:09$/); assert.match(status('hill', gm([{ k: 'zone', by: -1, left: 9000 }]), who, 1), /^The hill is contested  ·  it moves in 0:09$/); assert.match(status('hill', gm([{ k: 'zone', by: 2, left: 9000 }]), who, 1), / holds the hill  ·  it moves in 0:09$/); assert.match(status('hill', gm([{ k: 'zone', by: 0, left: 9000 }]), who, 1), /^Nobody holds the hill  ·  /);
  assert.equal(status('relic', gm([{ k: 'relic', by: 2 }]), who, 1), 'P2 has the relic'); assert.equal(status('titan', gm([]), who, 1), 'The next Titan is about to be chosen');
  assert.match(status('outbreak', gm([], { sick: 2, well: 1, round: 5000 }), who, 1, 'sick'), /infected.*2 infected  ·  1 survivor  ·  0:05$/);
  S.setLevel(S.allLevels(level).find((l) => l.id === 'gulch')); for (const { p, r } of places('gulch')) for (const [x, y, z] of outline(p, r)) { near(Math.hypot(x - p[0], z - p[2]), r, 1e-6, 'the circle is round'); const floor = y + 1 - S.rayWorld([x, y + 1, z], [0, -1, 0]); assert(Math.abs(floor - y) < 0.02 || y === p[1] || y === S.ground.height(x, z), `the circle at ${p} is ${y - floor} m off the ground`); }
  console.log('the page says how each mode stands, and its circles lie on the ground');
}
