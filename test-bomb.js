// The Bomb mode: one bomb that one attacker at a time carries, how it is dropped, planted and defused, that bots play it on every level, and
// what the page shows of it to each team. `node test-bomb.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { MODES, TEAMS } from './public/modes.js';
import { status } from './public/objective.js';
import * as THREE from 'three';
import { FLASH, beside, bombMarks, bombNews, bombPose, flashing, ringLeft } from './public/bomb.js';
import { places } from './mode-places.js';
import * as B from './mode-bomb.js';
import { REST } from './round-break.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
// luck of our own, so that every run is the same: SEED=<n> tries another. Any change to a level shuffles it: on 2027-01-02 three or four seeds in ten
// were red with the game as it was (2, 4 and 10, and 1 after guns came to Ice Caverns), so a red run is tried with other seeds, on main as well
let seed = +(process.env.SEED ?? 3); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60;
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function arena(l, st, each) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => { log.push(m); if (m.t === 's') each?.(m, st); } });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  const gm = () => log.findLast((m) => m.t === 's').gm;
  return { st, game, log, join, run, gm, bomb: () => gm().marks.filter((m) => m.k === 'bomb'), said: (t, what) => log.filter((m) => m.t === t && (!what || m.what === what)) };
}
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, hp: 100, ...more });
const FAR = [70, 0.01, 0], WEST = [-70, 0.01, 0], MID = [0, 0.01, 50];
function two(first) { // one on each team, both far from the bomb and the sites
  const a = arena(flat, { mode: 'bomb', bots: 0 }), x = a.join('X'), y = a.join('Y'), { st } = a; a.run(0.05);
  const sides = () => (st.m.attack === x.team ? [x, y] : [y, x]), away = () => { put(x, FAR); put(y, WEST); }; away(); a.run(0.1);
  const site = (i = 0) => places('sandbox', 'sites')[i].p; S.setLevel(flat);
  const start = () => a.bomb()[0].p, grab = (p) => { put(p, st.m.at); a.run(0.05); assert.equal(st.m.by, p.id); }, plant = (p, i = 0) => { if (st.m.by !== p.id) grab(p); put(p, site(i)); a.run(B.PLANT + 0.2); assert.equal(st.m.planted, i); };
  return { ...a, sides, away, site, start, grab, plant };
}
const shoot = (a, by, who) => { put(by, [who.p[0], 0.01, who.p[2] + 10]); who.hp = 1; a.game.message(by.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert(who.dead, 'the shot missed'); };

{ // one bomb, one carrier
  const a = two(), { st } = a, [at, de] = a.sides(); assert.equal(a.bomb().length, 1); assert.equal(a.gm().marks.length, 3); assert(a.bomb()[0].p, 'it lies there for the taking');
  const far = (p) => Math.min(...[0, 1].map((i) => Math.hypot(p[0] - a.site(i)[0], p[2] - a.site(i)[2]))); assert(far(a.start()) > 60, 'where the attackers start');
  put(at, a.site()); a.run(B.PLANT + 1); assert.equal(st.m.planted, -1, 'an attacker without it plants nothing'); assert.equal(st.m.work, 0); a.away();
  put(de, a.start()); a.run(1); assert(!st.m.by, 'a defender does not pick it up'); a.away();
  a.grab(at); assert.deepEqual(a.said('bomb', 'take'), [{ t: 'bomb', what: 'take', by: at.id }]); assert.equal(a.bomb().length, 1); assert.equal(a.bomb()[0].by, at.id); assert.equal(a.bomb()[0].p, undefined);
  const z = a.join('Z'); z.team = at.team; put(z, at.p); a.run(1); assert.equal(st.m.by, at.id, 'a teammate beside the carrier does not get it'); put(z, a.site()); a.run(B.PLANT + 1); assert.equal(st.m.planted, -1, 'nor plants it for them');
  put(at, a.site()); a.run(B.PLANT - 0.5); put(at, FAR); a.run(0.1); put(at, a.site()); a.run(B.PLANT - 0.5); assert.equal(st.m.planted, -1, 'leaving starts it over'); assert(a.gm().work > 80);
  a.run(0.7); assert.equal(st.m.planted, 0); assert.equal(a.said('bomb', 'planted')[0].by, at.id); assert.deepEqual(a.gm().marks.map((m) => m.k), ['bomb']); assert(a.bomb()[0].planted && a.bomb()[0].p && !a.bomb()[0].by);
  // defused
  put(z, FAR); put(at, FAR); a.run(1); put(at, a.site()); a.run(B.DEFUSE + 0.5); assert(a.gm().planted, 'an attacker does not defuse it'); a.away(); put(de, a.site()); a.run(B.DEFUSE - 0.3); assert(a.gm().planted); assert(a.bomb()[0].take > 80); a.run(0.5); assert.equal(a.said('bomb', 'defused')[0].by, de.id); assert.equal(st.score[de.team], 1, 'the round goes to the defenders'); assert.equal(st.score[at.team], 0);
  console.log('one bomb: one attacker at a time carries it, and only they plant it');
}
{ // how it is dropped
  const a = two(), { st } = a, [at, de] = a.sides(); a.grab(at); put(at, MID); a.run(0.1); shoot(a, de, at); a.run(0.05); put(de, WEST);
  assert(!st.m.by); assert.deepEqual([0, 2].map((i) => Math.round(a.bomb()[0].p[i])), [0, 50], 'where they died'); assert(Math.abs(a.bomb()[0].p[1]) < 0.05, 'on the ground'); assert.equal(a.said('bomb', 'drop')[0].by, at.id);
  put(at, FAR); a.run(1); put(de, MID); a.run(0.5); assert.equal(Math.round(a.bomb()[0].p[2]), 50, 'a defender cannot take it home'); put(de, WEST); a.grab(at); assert.equal(a.said('bomb', 'take').length, 2);
  at.paused = now; a.run(0.1); assert(!st.m.by, 'pausing drops it'); at.paused = 0; put(at, FAR); a.run(B.LIE / 1000 - 1); assert.equal(B.LIE, 30000); assert.equal(Math.round(st.m.at[2]), 50); assert(a.bomb()[0].left < FLASH && a.bomb()[0].left > 0); a.run(1.5); assert.equal(a.bomb()[0].left, undefined); assert.equal(Math.abs(st.m.at[2]), 80, 'left lying it is back at the start'); assert.equal(a.said('bomb', 'back').length, 1);
  a.grab(at); put(at, MID); a.run(0.1); at.paused = now; a.run(0.1); at.paused = 0; put(at, FAR); a.run(B.LIE / 1000 - 1); a.grab(at); a.run(3); assert.equal(st.m.by, at.id, 'picked up in time it stays with them'); assert.equal(a.said('bomb', 'back').length, 1);
  a.grab(at); put(at, [30, 0.01, 0]); a.run(0.1); put(at, [200, -80, 0]); a.run(0.5); assert(!st.m.by); assert.deepEqual([0, 2].map((i) => Math.round(st.m.at[i])), [30, 0], 'into space with it: it lies where they last stood');
  if (at.dead) a.run(4); a.away(); a.grab(at); a.game.away(at.id); a.run(0.05); assert(!st.m.by, 'whoever leaves drops it'); assert.equal(a.bomb().length, 1);
  // killed while planting
  const b = two(), [p, q] = b.sides(); b.grab(p); put(p, b.site()); b.run(B.PLANT - 0.5); shoot(b, q, p); b.run(1); assert.equal(b.st.m.planted, -1); assert.equal(b.st.m.work, 0, 'killing them stops it'); assert(!b.st.m.by);
  // a vehicle does not carry it
  const c = arena(level, { level: 'sandbox', mode: 'bomb', botsHere: 0 }), me = c.join('Me'); c.run(0.1); c.st.m.attack = me.team; put(me, c.st.m.at); c.run(0.1); assert.equal(c.st.m.by, me.id, 'the Sandbox has it too');
  const car = c.st.cars.list[0]; put(me, [car.p[0] + 2, car.p[1] + 0.05, car.p[2]]); c.run(0.05); c.game.message(me.id, { t: 'ride' }); assert(me.car, 'did not get in'); c.run(0.1); assert(!c.st.m.by, 'getting in drops it');
  console.log('dropped by dying, pausing, leaving and getting into a vehicle; back at the start after 30 s');
}
{ // rounds
  const a = two(), { st } = a; let [at, de] = a.sides(); const was = st.m.attack; a.plant(at, 1); put(at, FAR); put(de, [a.site(1)[0] + 5, 0.01, a.site(1)[2]]); const deaths = de.deaths; a.run(B.FUSE / 1000 + 0.2);
  assert.equal(st.score[at.team], 1, 'it goes off: the attackers have the round'); assert.equal(de.deaths, deaths + 1, 'the blast'); assert(!at.dead); assert.equal(at.frags + de.frags, 0); assert.equal(a.bomb().length, 0, 'and there is none left');
  a.run(REST / 1000 + 0.2); assert.equal(st.m.attack, 1 - was, 'the teams swap'); [at, de] = a.sides(); a.away(); assert.equal(a.bomb().length, 1, 'a new one for the next round');
  if (st.m.by) { put(st.players[st.m.by], FAR); } const d0 = st.score[de.team]; a.run(B.ROUND / 1000 + 0.2); assert.equal(st.score[de.team], d0 + 1, 'no bomb planted: the defenders have the round'); assert.equal(a.said('bomb', 'held').length, 1);
  a.run(REST / 1000 + 0.2); [at, de] = a.sides(); a.away(); st.score[de.team] = MODES.bomb.to - 1; a.run(B.ROUND / 1000 + 0.2); assert.equal(a.said('over')[0]?.team, de.team, 'four rounds win');
  // a match that was on when this came: its state has no bomb yet
  const b = two(); Object.assign(b.st.m, { at: null, by: undefined, left: undefined }); b.run(0.1); assert.equal(b.bomb().length, 1);
  console.log('it goes off, the teams swap, four rounds win');
}
{ // bots, on every level: never two bombs, nor two who have it
  const lines = []; let all = 0;
  for (const { id } of S.allLevels(level).filter((l) => !l.hidden)) {
    const bad = [], a = arena(level, { level: id, mode: 'bomb', botsHere: 6 }, (m, st) => { const n = m.gm.marks.filter((k) => k.k === 'bomb').length; if (n > 1 || (!n && !st.m.gone)) bad.push(n); if (m.gm.marks[0]?.by && st.players[m.gm.marks[0].by].team !== m.gm.attack) bad.push('team'); });
    a.run(120); const n = (w) => a.said('bomb', w).length; assert.deepEqual(bad, [], id); assert(n('take'), `nobody took the bomb on ${id}`); assert(n('round') > 1, `${id} has no second round`); all += n('planted'); lines.push(`${id} ${n('take')}/${n('planted')}/${n('defused')}/${n('back')}`);
  }
  console.log(`bots, 120 s a level, taken/planted/defused/back at the start: ${lines.join(', ')}`); assert(all >= 5, `bots plant hardly any: ${all}`);
}
{ // bots go with a person who has it. About once in a hundred matches nobody does, so there are three tries
  const near = []; for (let k = 0; k < 3 && !near.some((n) => n >= 1); k++) {
  const a = arena(level, { level: 'orbit', mode: 'bomb', botsHere: 7 }), me = a.join('Me'); a.run(3); put(me, me.p); a.st.m.attack = me.team; a.st.m.until = now + 1e6; Object.assign(a.st.m, { by: 0, at: [...me.p], planted: -1, rest: 0 }); a.run(0.1); assert.equal(a.st.m.by, me.id);
  const at = [...places('orbit', 'sites')[0].p]; for (let i = 0; i < 40; i++) { put(me, at); a.st.m.work = 0; a.run(0.5); if (i > 15) near.push(Object.values(a.st.players).filter((p) => p !== me && p.team === me.team && !p.dead && Math.hypot(p.p[0] - at[0], p.p[2] - at[2]) < 15).length); }
  }
  assert(near.some((n) => n >= 1), 'no bot came along'); console.log(`bots beside a person with the bomb: ${Math.max(...near)} of 3 at most`);
}
{ // what each team sees
  const gm = (marks, more) => ({ left: 61000, attack: 0, round: 9000, marks, ...more }), who = (id) => `P${id}`, bomb = (g, side) => bombMarks(g, side).find((m) => m.k === 'bomb');
  for (const m of [{ k: 'bomb', by: 7 }, { k: 'bomb', p: [0, 0, 0] }]) { assert(!bomb(gm([m]), 0).quiet, 'the attackers always see where it is'); assert(bomb(gm([m]), 1).quiet, 'the defenders do not'); assert(!bomb(gm([m]), undefined).quiet); assert.equal(bomb(gm([m]), 0).secs, undefined, 'no countdown yet'); }
  const lit = gm([{ k: 'bomb', p: [0, 0, 0], planted: true, take: 40 }], { planted: true, round: 8200 }); for (const side of [0, 1, undefined]) { const m = bomb(lit, side); assert(!m.quiet, 'planted, everyone sees it'); assert.equal(m.secs, 9); assert.equal(m.ring, TEAMS[1].colour, 'the ring is the defenders’'); }
  assert.deepEqual([undefined, 0, 40, 100, 130].map(ringLeft), [100, 100, 60, 0, 0], 'the ring empties'); assert.equal(bombMarks(null, 0), undefined); const z = { k: 'zone' }; assert.equal(bombMarks({ marks: [z] }, 0)[0], z);
  const say = (g, mine, side) => status('bomb', g, who, mine, side), held = gm([{ k: 'bomb', by: 7 }], { work: 50 });
  assert.equal(say(held, 7, 0), 'You have the bomb: plant it on A or B  ·  planting 50%  ·  0:09'); assert.match(say(held, 1, 0), /^P7 has the bomb/); assert.match(say(held, 1, 1), /^Defend A and B/); assert(!say(held, 1, 1).includes('P7'), 'the defenders are not told'); assert.match(say(gm([{ k: 'bomb', p: [0, 0, 0] }]), 1, 0), /^Pick up the bomb/); assert.match(say(held, 1, undefined), /^Magenta attacks/); assert.equal(say(lit, 1, 1), 'Defuse the bomb: stand by it');
  const news = (m, side) => bombNews(m, { mine: 7, side, name: who, attack: 0 }); assert.equal(news({ what: 'take', by: 7 }, 0).big, 'You have the bomb'); assert.equal(news({ what: 'take', by: 8 }, 0).note, 'P8 has the bomb'); for (const what of ['take', 'drop', 'back']) assert.deepEqual(news({ what, by: 8 }, 1), {}); assert.deepEqual([0, 1, undefined].map((side) => news({ what: 'boom', won: 0 }, side)).map((n) => [n.big, n.sub]), [['Round won', 'The bomb went off'], ['Round lost', 'The bomb went off'], ['Magenta wins the round', 'The bomb went off']]); assert.equal(news({ what: 'held', won: 1 }, undefined).big, 'Cyan wins the round');
  assert.equal(say(gm([{ k: 'bomb', p: [0, 0, 0], left: 11200 }]), 1, 0), 'Pick up the bomb, 12 s left  ·  0:09');
  // the flash: only in the last 5 s, under three a second, over every part of whatever model there is
  assert(![0, 100, 200, 300].some((t) => flashing({ left: FLASH + 1 }, t) || flashing({}, t) || flashing({ left: 900, off: true }, t))); const on = Array.from({ length: 1000 }, (_, t) => flashing({ left: 900 }, t)), starts = on.filter((x, t) => x && !on[t - 1]).length; assert(starts === 3 && on.some((x) => !x));
  const box = () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()), g = new THREE.Group().add(box(), box()); g.userData.lamp = new THREE.MeshBasicMaterial(); const white = () => { const w = []; g.traverse((x) => { if (x.userData.flash) w.push(x.visible); }); return w; }, parts = () => { let n = 0; g.traverse((x) => { if (x.isMesh && !x.userData.flash) n++; }); return n; }, pose = (left, t) => bombPose(g, { k: 'bomb', p: [1, 2, 3], left }, [1, 2, 3], { now: t }); pose(9000, 0); assert.equal(white().filter(Boolean).length, 0); pose(900, 0); assert(parts() > 0); assert.deepEqual(white(), Array(parts()).fill(true)); pose(900, 200); assert(white().every((v) => !v)); g.add(box()); pose(900, 340); assert.equal(white().filter(Boolean).length, parts(), 'also over a model that came later');
  assert.equal(beside(100, 300, [[300, 300], [100, 400]]), 300); assert.equal(beside(100, 300, [[110, 310]]), 260, 'above the mark of a site'); assert.equal(beside(100, 120, [[110, 130]]), 180, 'below it at the top of the screen'); assert.equal(beside(100, 300, [[100, 300], [100, 260]]), 210, 'clear of both');
  console.log('the attackers always see where the bomb is; planted, everyone sees the seconds and the ring');
}
