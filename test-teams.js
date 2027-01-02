// Team mode: who is on which team, that teammates cannot hurt each other with anything, the score, and that a free-for-all
// is as it was. `node test-teams.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import { GUNS, KINDS } from './public/vehicles.js';
import { MODES, TEAMS, limitOf } from './public/modes.js';
import { lineFile, teamWins } from './public/teams.js';
import level from './level.js';
import { create } from './sim.js';
import { SHOW, VOTE } from './next-vote.js';

let now = 1e12; Date.now = () => now;
// luck of our own, so that every run is the same: SEED=<n> tries another
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, wide = [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }];
const flat = { ...level, id: 'flat', name: 'Flat', levels: undefined, boxes: wide, pads: [], items: [], crates: [], vehicles: [{ kind: 'buggy', p: [60, 0.05, 60], yaw: 0 }], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function arena(l, st) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  return { st, game, log, join, run, sizes: () => [0, 1].map((t) => Object.values(st.players).filter((p) => p.team === t).length), who: () => { game.roster(); return log.at(-1); } };
}

{ // even teams, with people spread over both and bots making up the numbers
  for (const id of ['orbit', 'sunder', 'gulch', 'vantage3', 'mirewood', 'pocket']) {
    const a = arena(level, { level: id, mode: 'teams' }), ann = a.join('Ann'); a.run(12);
    let [m, c] = a.sizes(); assert(m === c && m >= 3, `${id}: ${m} against ${c}`);
    const bob = a.join('Bob'); a.run(3); assert.notEqual(ann.team, bob.team, 'the second person goes to the other side');
    [m, c] = a.sizes(); assert(m === c, `${id} with two people: ${m} against ${c}`);
    const cat = a.join('Cat'), dan = a.join('Dan'); a.run(3); assert.notEqual(cat.team, dan.team); [m, c] = a.sizes(); assert.equal(m, c);
    a.game.message(ann.id, { t: 'bots', n: 7 }); a.run(5); [m, c] = a.sizes(); assert(Math.abs(m - c) <= 1 && m + c === 11, `7 bots: ${m} against ${c}`);
    a.game.away(cat.id); a.game.away(ann.id); a.run(16); [m, c] = a.sizes(); assert(Math.abs(m - c) <= 1, `after two leave: ${m} against ${c}`);
    for (const p of Object.values(a.st.players)) assert(p.dummy || p.wander || p.flyer || p.board || p.team === 0 || p.team === 1, `${p.name} has no team`);
  }
  console.log('teams are even: people on both sides, bots make up the numbers');
}
{ // every gun: a teammate is not hurt or pushed, not even by a blast; an enemy in the same place is
  const a = arena(flat, { mode: 'teams', bots: 0, driving: true }), me = a.join('Me'), foe = a.join('Foe'), pal = a.join('Pal'), other = a.join('Other');
  pal.team = me.team; foe.team = other.team = 1 - me.team;
  const shoot = (weapon, target) => {
    for (const p of [me, foe, pal, other]) Object.assign(p, { p: [70, 0.01, p.id * 4], v: [0, 0, 0], hp: 1000, dead: false, hist: [], ready: 0, cool: {}, bars: {}, heat: null, slow: null, dash: null, charging: null, shoved: null, has: {} });
    me.p = [0, 0.01, 0]; target.p = [0, 0.01, -5]; me.ammo = { [weapon]: 5 }; a.log.length = 0; a.st.rockets = [];
    const w = level.weapons[weapon], aim = S.dir(0, w.drop ? -0.2 : -0.1), n = w.kind === 'cone' ? 10 : 1;
    if (w.charge) { a.game.message(me.id, { t: 'charge', w: weapon }); a.run(3); }
    for (let i = 0; i < n; i++) { a.game.message(me.id, { t: 'fire', w: weapon, d: aim }); a.run(0.11); }
    a.run(1.2); return { hurt: 1000 - target.hp, told: a.log.filter((m) => m.to === target.id && ['ouch', 'push', 'beamed'].includes(m.t)).length, hit: a.log.filter((m) => m.to === me.id && m.t === 'hit').length };
  };
  for (const weapon of Object.keys(level.weapons)) {
    const f = shoot(weapon, foe), p = shoot(weapon, pal);
    assert(f.hurt > 0 && f.hit > 0, `${weapon} does nothing to an enemy: ${JSON.stringify(f)}`);
    assert.deepEqual(p, { hurt: 0, told: 0, hit: 0 }, `${weapon} on a teammate: ${JSON.stringify(p)}`);
  }
  // a shot goes through a teammate and hits the enemy behind
  for (const weapon of ['rail', 'rocket', 'sniper']) {
    for (const p of [me, foe, pal]) Object.assign(p, { hp: 1000, dead: false, hist: [], ready: 0, cool: {}, v: [0, 0, 0] });
    me.p = [0, 0.01, 0]; pal.p = [0, 0.01, -5]; foe.p = [0, 0.01, -20]; me.ammo = { [weapon]: 5 };
    a.game.message(me.id, { t: 'fire', w: weapon, d: S.dir(0, -0.02) }); a.run(0.6);
    assert(pal.hp === 1000 && foe.hp < 1000, `${weapon}: the teammate has ${pal.hp}, the enemy behind ${foe.hp}`);
  }
  // your own rocket still hurts you, as it does in a free-for-all
  Object.assign(me, { hp: 100, p: [0, 0.01, 0], ready: 0, hist: [] }); a.game.message(me.id, { t: 'fire', w: 'rocket', d: [0, -1, 0] }); a.run(0.2); assert(me.hp < 100 && me.hp > 0);

  // vehicles: a buggy drives into an enemy and not into a teammate, and a teammate's shots leave it whole
  const car = a.st.cars.list[0];
  const ram = (target) => {
    for (const p of [foe, pal, other]) Object.assign(p, { p: [70, 0.01, p.id * 4], v: [0, 0, 0], hp: 1000, dead: false }); target.p = [0, 0.01, -2.5];
    Object.assign(car, { p: [0, 0.05, 2], v: [0, 0, -20], yaw: 0, mowed: {} }); if (!me.car) { me.p = [1.8, 0.01, 2]; a.game.message(me.id, { t: 'ride' }); } assert(me.car, 'did not get in');
    car.v = [0, 0, -20]; a.game.message(me.id, { t: 'd', e: me.epoch, p: [0, 0.05, -1], v: [0, 0, -20], h: 0, yaw: 0, pitch: 0 }); return 1000 - target.hp;
  };
  assert(ram(foe) > 0, 'a buggy goes through an enemy'); assert.equal(ram(pal), 0, 'a teammate is run over');
  const at = (p, off) => Object.assign(p, { p: [car.p[0] + off, 0.01, car.p[2]], v: [0, 0, 0], ready: 0, hist: [] }), side = KINDS.buggy.wide + 6, was = car.hp;
  at(pal, side); a.game.message(pal.id, { t: 'fire', w: 'rail', d: S.dir(Math.PI / 2, -0.2) }); a.run(0.1); at(pal, side); a.game.message(pal.id, { t: 'fire', w: 'rocket', d: S.dir(Math.PI / 2, -0.2) }); a.run(0.8); assert.equal(car.hp, was, 'a teammate damages the buggy');
  at(pal, 70); at(foe, side); a.game.message(foe.id, { t: 'fire', w: 'rail', d: S.dir(Math.PI / 2, -0.2) }); assert(car.hp < was, 'an enemy does not damage the buggy');
  // the seat beside a driver is for teammates
  at(foe, -1.8); a.game.message(foe.id, { t: 'ride' }); assert(!foe.car, 'an enemy got in beside the driver'); at(foe, 40);
  at(pal, 1.8); a.game.message(pal.id, { t: 'ride' }); assert.equal(pal.car?.id, me.car.id, 'a teammate could not get in');
  assert(Object.keys(GUNS).length > 0);
  console.log(`none of the ${Object.keys(level.weapons).length} guns, no blast and no vehicle hurts or pushes a teammate`);
}
{ // the score, the end of a match, and a new one
  const a = arena(flat, { mode: 'teams', bots: 0 }), me = a.join('Me'), foe = a.join('Foe'), t = me.team, to = limitOf('teams', level.rules.fragLimit);
  assert.equal(to, 40);
  const frag = (by, who) => { Object.assign(by, { p: [0, 0.01, 0], hist: [], ready: 0, hp: 100, dead: false }); Object.assign(who, { p: [0, 0.01, -10], hp: 1, dead: false, hist: [] }); a.game.message(by.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); };
  frag(me, foe); assert.deepEqual(a.st.score, t ? [0, 1] : [1, 0]); assert.equal(me.frags, 1); frag(foe, me); assert.deepEqual(a.st.score, [1, 1]);
  a.run(0.1); assert.deepEqual(a.log.findLast((m) => m.t === 's').sc, [1, 1], 'the page is told the score');
  foe.p = [50, 0.01, 0]; me.dead = false; me.hp = 1; me.p = [0, 0.01, 0]; me.ready = 0; a.game.message(me.id, { t: 'fire', w: 'rocket', d: [0, -1, 0] }); a.run(0.2); assert(me.dead); assert.deepEqual(a.st.score, [1, 1], 'nobody scores for blowing themselves up');
  me.dead = false; a.st.score[t] = to - 1; frag(me, foe);
  assert.deepEqual(a.log.filter((m) => m.t === 'over'), [{ t: 'over', team: t, name: TEAMS[t].name }]);
  a.run((SHOW + VOTE) / 1000 + 0.2); assert.deepEqual(a.st.score, [0, 0]); assert.equal(me.frags, 0); assert(a.log.some((m) => m.t === 'start'));
  for (const [i, { name }] of TEAMS.entries()) { assert.equal(teamWins(i), `Team ${name} wins!`); assert(fs.statSync(new URL(`.${lineFile(teamWins(i))}`, import.meta.url)).size > 5000, 'the announcer has it recorded'); }
  console.log(`the first team to ${to} wins, and a new match starts at 0`);
}
{ // the host picks the mode; bots fight the other team only
  const a = arena(level, { level: 'orbit' }), ann = a.join('Ann'); a.run(4); assert.equal(a.st.mode, 'deathmatch'); assert(Object.values(a.st.players).every((p) => p.team === undefined));
  const own = new Map(Object.values(a.st.players).map((p) => [p.id, p.colour]));
  for (const id of ['nonsense', 'toString', null, 5]) a.game.message(ann.id, { t: 'mode', id }); assert.equal(a.st.mode, 'deathmatch');
  ann.frags = 7; a.log.length = 0; a.game.message(ann.id, { t: 'mode', id: 'teams' }); assert.equal(a.st.mode, 'teams', 'alone it changes at once'); assert.equal(ann.frags, 0, 'and it is a new match');
  const w = a.who(); assert.equal(w.set.mode, 'teams'); assert.equal(a.game.level.mode, 'teams'); for (const p of w.ps) assert.equal(p.c, TEAMS[p.team].colour);
  a.run(60); for (const p of Object.values(a.st.players)) if (p.bot && p.ai.foe) assert.notEqual(a.st.players[p.ai.foe]?.team, p.team, 'a bot aims at a teammate');
  const kills = a.log.filter((m) => m.t === 'kill' && m.by !== m.who && m.by); assert(kills.length > 3, 'bots do not fight in teams'); assert.equal(a.st.score[0] + a.st.score[1], kills.length, 'every frag counts for a team');
  const bob = a.join('Bob'); a.game.message(bob.id, { t: 'mode', id: 'deathmatch' }); a.run(6); assert.equal(a.st.mode, 'teams', 'only the host changes it');
  a.game.message(ann.id, { t: 'mode', id: 'deathmatch' }); assert.equal(a.st.mode, 'teams', 'with others in the fight there is notice'); assert.equal(a.log.findLast((m) => m.t === 'mode').ms, 5000);
  a.game.message(ann.id, { t: 'mode', id: 'teams' }); a.run(6); assert.equal(a.st.mode, 'teams', 'and it can be taken back');
  a.game.message(ann.id, { t: 'mode', id: 'deathmatch' }); a.run(6); assert.equal(a.st.mode, 'deathmatch');
  for (const p of a.who().ps) { assert.equal(p.team, undefined); if (own.has(p.id)) assert.equal(p.c, own.get(p.id), 'everyone has their own colour again'); } assert(!('sc' in JSON.parse(JSON.stringify(a.log.findLast((m) => m.t === 's')))));
  // a live update in the middle of a team match keeps teams and score
  const b = arena(level, { level: 'orbit', mode: 'teams' }); b.join('Ann'); b.run(20); b.st.score = [5, 3]; const before = Object.values(b.st.players).map((p) => [p.id, p.team]), c = arena(level, JSON.parse(JSON.stringify(b.st)));
  c.run(1); assert(c.st.score[0] >= 5 && c.st.score[1] >= 3); assert.deepEqual(Object.values(c.st.players).map((p) => [p.id, p.team]), before);
  console.log('the host picks the mode, with notice when others play, and an update keeps the match');
}
{ // the Sandbox has it too: teams with the bots you add, and its dummies and figures stay out of it
  const a = arena(level, { level: 'sandbox' }), ann = a.join('Ann'); a.run(1); a.game.message(ann.id, { t: 'mode', id: 'teams' }); a.game.message(ann.id, { t: 'bots', n: 5 }); a.run(4);
  assert.deepEqual(a.sizes(), [3, 3]); for (const p of Object.values(a.st.players)) if (p.dummy || p.wander || p.flyer || p.board) assert.equal(p.team, undefined);
  const page = (await import('node:fs')).readFileSync(new URL('./public/index.html', import.meta.url), 'utf8');
  assert.deepEqual([...page.match(/id="set-mode">(.*?)<\/select>/s)[1].matchAll(/value="(\w+)"/g)].map((m) => m[1]), Object.keys(MODES), 'the menu lists every mode');
  console.log('teams work in the Sandbox');
}
