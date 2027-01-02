// @scry.entry
// id: code.arena-weapon-kits-test~a5e4047b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:weapon-kits", "weapon-kits", "topic:testing", "testing"]
// summary: >
//   Tests of ArenaCraft's Weapons setting: what people and bots have at the start of every life in Shotty Snipers and Instagib on every level and in
//   every mode, that no other gun can be found or fired, that one railgun hit kills anyone, that there is no health in Instagib, that Normal is as it was, and that the
//   buggy and the hover bike fire in Normal (in Capture the Flag right after Instagib too) and say why they do not in the two sets. Also: no vehicle guns, test-kits.js, loadout test, modifier test.
// rationale: >
//   Normal has to stay exactly as it is, and the two sets must hold in modes with rules of their own about health and guns.
// applies: >
//   changing public/kits.js or bot-kit.js, adding a mode or a level, changing who can fire what
// seeded_questions:
//   - "How are Shotty Snipers and Instagib tested?"
//   - "test-kits.js"
// @scry.entry.end
// The weapons a match is played with: Normal, Shotty Snipers and Instagib. `node test-kits.js`. Drives sim.js directly.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { KITS, noVehicleGuns, outfit } from './public/kits.js';
import { MODES } from './public/modes.js';
import { GUNS, KINDS } from './public/vehicles.js';
import { COLD } from './public/storm.js';
import { SUNK } from './public/death-bog.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, levels = S.allLevels(level);
const flat = { ...level, id: 'flat', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]],
  items: [{ p: [30, 0, 30], hp: 50, wait: 1000 }, { p: [30, 0, -30], gun: 'grenade', wait: 1000 }, { p: [-30, 0, 30], power: 'jetpack', wait: 1000 }] };
function arena(l, st) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  const seen = (p) => log.findLast((m) => m.t === 's').ps.find(([id]) => id === p.id);
  const fire = (p, w, d = [0, 0, -1]) => { p.ready = 0; p.cool = {}; const n = log.length; game.message(p.id, { t: 'fire', w, d }); return log.slice(n).filter((m) => ['rail', 'rocket', 'pulse', 'cone', 'dash'].includes(m.t)); };
  return { st, game, log, join, run, seen, fire };
}
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, ...more });
const every = Object.keys(level.weapons), given = Object.entries(KITS).filter(([, k]) => k.guns);
const hp = (it) => !it.gun && !it.power;

{ // Normal is the level itself: the same guns, the same things on the map
  for (const l of levels) assert.equal(outfit(l, 'normal'), l);
  const a = arena(level, { level: 'orbit', bots: 0 }), me = a.join('Me'), { kit, ...was } = a.game.level; a.run(0.1);
  assert.equal(kit, 'normal'); assert.equal(was.weapons, level.weapons); assert.deepEqual(was.items, levels[0].items); assert(was.items.some((it) => it.gun) && was.items.some(hp)); assert(S.carGuns);
  assert.deepEqual(every.filter((w) => a.fire(me, w).length), ['rocket', 'rail'], 'people start with the rocket and the rail');
  const f = arena(flat, { bots: 0 }), x = f.join('X'), y = f.join('Y');
  put(x, [0, 0.01, 0]); put(y, [0, 0.01, -10], { hp: 100 }); f.fire(x, 'rail', S.dir(0, -0.05)); assert.equal(y.hp, 10, 'one rail hit leaves 10');
  put(x, [30, 0.01, 30], { hp: 40 }); put(y, [30, 0.01, -30]); f.run(0.05); assert.equal(x.hp, 90); assert.equal(y.ammo.grenade, level.weapons.grenade.ammo, 'guns and health are picked up');
  console.log('Normal: the level’s own guns and pickups, two rail hits to kill');
}
{ // both sets on every level: nothing but their guns, power-ups as before, and a level that still passes its checks
  for (const [id, k] of given) for (const l of levels) {
    const o = outfit(l, id); S.checkLevel({ ...o, levels: undefined }); assert.deepEqual(Object.keys(o.weapons), k.guns); assert(!o.items.some((it) => it.gun), `${id} on ${l.id} has a gun lying about`);
    const n = (f, x) => x.items.filter(f).length; assert.equal(n((it) => it.power, o), n((it) => it.power, l)); assert.equal(n(hp, o), k.health === false ? 0 : n(hp, l), `${id} on ${l.id}: health`);
  }
  console.log('Shotty Snipers and Instagib leave no other gun on any level, and Instagib no health');
}
{ // people and bots have them at the start of every life, never run out, and cannot fire anything else
  for (const [id, k] of given) {
    const a = arena(level, { level: 'orbit', kit: id, bots: 3 }), me = a.join('Me'); a.run(4); const all = Object.values(a.st.players); assert.equal(all.length, 4);
    for (const again of [false, true]) {
      if (again) { for (const p of all) { put(p, [0, -200, 0]); } a.run(0.05); assert(all.every((p) => p.dead)); a.run(2); }
      for (const p of all) { put(p, [p.id * 8, 60, 0], { hp: 100 }); assert.deepEqual([...every, ...Object.keys(GUNS)].filter((w) => a.fire(p, w).length), k.guns, `${id}: ${p.name}${again ? ' after dying' : ''}`); }
    }
    put(me, [0, 60, -40], { hp: 100 }); for (let i = 0; i < 30; i++) assert(a.fire(me, k.guns.at(-1)).length, 'endless shots'); me.dead = false; a.run(0.05); assert(k.guns.includes(a.seen(me)[13]), 'and others see that gun');
    a.log.length = 0; a.run(60); const used = new Set(a.log.filter((m) => m.t === 'kill').map((m) => m.w)); for (const w of used) assert([...k.guns.map((g) => level.weapons[g].name), 'VOID'].includes(w), `${id}: killed by ${w}`);
    assert(a.log.filter((m) => m.t === 'kill').length > 5, `${id}: bots fight`);
  }
  console.log('everyone, bots too, has them at the start of every life, with endless shots and nothing else');
}
{ // one hit
  const a = arena(flat, { kit: 'insta', bots: 0 }), x = a.join('X'), y = a.join('Y');
  for (const more of [{ hp: 100 }, { hp: 150 }, { hp: 1e5 }]) { put(x, [0, 0.01, 0]); put(y, [0, 0.01, -60], more); a.fire(x, 'rail', S.dir(0, -0.012)); assert(y.dead, `one hit kills at ${more.hp} health`); }
  assert(!a.log.some((m) => m.t === 'kill' && m.h), 'to the body');
  a.log.length = 0; a.run(3); put(x, [30, 0.01, 30], { hp: 40 }); a.run(1); assert.equal(x.hp, 40, 'no health where it lay'); put(x, [-30, 0.01, 30]); a.run(0.1); assert(x.has.jetpack > now, 'power-ups are there');
  const s = arena(flat, { kit: 'shotty', bots: 0 }), z = s.join('Z'); put(z, [30, 0.01, 30], { hp: 40 }); s.run(0.05); assert.equal(z.hp, 90, 'Shotty Snipers has health'); put(z, [30, 0.01, -30]); s.run(0.1); assert.deepEqual(z.ammo, {}, 'and no grenades');
  // rules of a mode that make someone tougher do not count, and those that protect someone altogether do
  const t = arena(flat, { mode: 'titan', kit: 'insta', bots: 0 }), p = t.join('P'); t.join('Q'); t.run(5); const big = t.st.players[t.st.m.by], other = Object.values(t.st.players).find((o) => o !== big); assert(big.big);
  put(other, [0, 0.01, 0]); put(big, [0, 0.01, -10], { hp: 100 }); t.fire(other, 'rail', S.dir(0, -0.05)); assert(big.dead, 'a Titan too'); assert.equal(t.st.m.by, other.id); assert(p);
  const o = arena(flat, { mode: 'outbreak', kit: 'insta', bots: 0 }), four = ['A', 'B', 'C', 'D'].map((n) => o.join(n)); o.st.nextMode = { id: 'outbreak', at: now }; o.run(0.1); const sick = four.find((f) => f.sick), [w1, w2] = four.filter((f) => !f.sick);
  assert.deepEqual(every.filter((w) => o.fire(sick, w).length), ['dash'], 'the infected have their Dash Beam, and only they'); sick.dash = null; put(w1, [0, 0.01, 0]); put(w2, [0, 0.01, -5], { hp: 100 }); put(sick, [0, 0.01, -10], { hp: 100 }); o.fire(w1, 'rail', S.dir(0, -0.05)); assert(sick.dead && !w2.dead, 'through a fellow survivor');
  const m = arena(flat, { mode: 'teams', kit: 'insta', bots: 0 }), ps = ['A', 'B', 'C', 'D'].map((n) => m.join(n)); m.run(0.1); const [a1, a2] = ps.filter((f) => f.team === 0), foe = ps.find((f) => f.team === 1); put(a1, [0, 0.01, 0]); put(a2, [0, 0.01, -5], { hp: 100 }); put(foe, [0, 0.01, -10], { hp: 100 }); m.fire(a1, 'rail', S.dir(0, -0.05)); assert(foe.dead && a2.hp === 100, 'never a teammate');
  console.log('Instagib: one hit kills at any health, a Titan too, and never a teammate');
}
{ // vehicles only drive; whoever sits behind the driver shoots
  const cars = { ...flat, vehicles: [{ kind: 'buggy', p: [0, 0, 0], yaw: 0 }], vehiclesAlways: true };
  for (const kit of Object.keys(KITS)) {
    const a = arena(cars, { kit, bots: 0 }), d = a.join('D'), r = a.join('R'), gun = KITS[kit].guns?.[0] ?? 'rail'; for (const p of [d, r]) { put(p, [2.2, 0.01, 0]); a.game.message(p.id, { t: 'ride' }); } assert.deepEqual([d.car?.seat, r.car?.seat], [0, 1]);
    assert.equal(a.fire(d, 'buggyrail', [0, 0.1, -1]).length, kit === 'normal' ? 6 : 0, `${kit}: the buggy's gun`); assert(a.fire(r, gun, [0, 0.1, -1]).length, `${kit}: the passenger's`);
    if (kit !== 'normal') assert.equal(a.fire(d, gun, [0, 0.1, -1]).length, 0);
  }
  console.log('vehicles shoot in Normal only');
}
{ // Capture the Flag on Sirocco: both vehicles fire in Normal, also right after a match in which they had no gun, and whoever drives one without is told why
  const a = arena(level, { level: 'sirocco', mode: 'flag', kit: 'insta', bots: 0 }), me = a.join('Me'), fires = (kind) => {
    const c = a.st.cars.list.find((x) => x.kind === kind && x.hp > 0); put(me, [c.p[0], c.p[1] + 0.3, c.p[2]], { hp: 100 }); a.game.message(me.id, { t: 'ride' }); assert.equal(me.car?.id, c.id, `in the ${kind}`);
    const n = a.fire(me, KINDS[kind].gun, [0, 0.1, -1]).length; a.game.message(me.id, { t: 'ride' }); now += 2000; return n > 0;
  };
  const vote = (o) => { Object.assign(a.st, { vote: { from: now - 2, o: [o], by: { [me.id]: 0 } }, overUntil: now - 1 }); a.run(0.1); assert.deepEqual([a.st.mode, a.st.level, a.st.kit], ['flag', o.level, o.kit ?? 'normal']); };
  for (const kind of Object.keys(KINDS)) assert(!fires(kind), `Instagib: the ${kind}`);
  vote({ mode: 'flag', level: 'sirocco' }); for (const kind of Object.keys(KINDS)) assert(fires(kind), `Normal after Instagib: the ${kind}`);
  vote({ mode: 'flag', level: 'sunder', kit: 'shotty' }); vote({ mode: 'flag', level: 'sirocco' }); for (const kind of Object.keys(KINDS)) assert(fires(kind), `Normal after Shotty Snipers on another level: the ${kind}`);
  assert.deepEqual(['insta', 'shotty', 'normal', undefined, 'toString'].map(noVehicleGuns), ['No vehicle guns in Instagib', 'No vehicle guns in Shotty Snipers', ...Array(3).fill('No vehicle guns on this level')]);
  console.log('Capture the Flag: the buggy and the hover bike fire in Normal, also after a match without vehicle guns, and the page says why they do not');
}
{ // every mode is played with every set, on a small level and a big one, and in the Sandbox
  for (const mode of Object.keys(MODES)) for (const [id, k] of given) for (const at of ['pocket', 'gulch', 'sandbox']) {
    const a = arena(level, { level: at, mode, kit: id, bots: 6, botsHere: 6 }); a.run(25); for (let i = 0; i < 3 && !a.log.some((m) => m.t === 'rail'); i++) a.run(25); /* on a big map they may take longer to meet */ const names = [...k.guns.map((g) => level.weapons[g].name), 'VOID', 'BOMB', COLD, SUNK, ...(mode === 'outbreak' ? [level.weapons.dash.name] : []), 'CRATE'];
    for (const m of a.log) if (m.t === 'kill') assert(names.includes(m.w), `${mode}, ${id}, ${at}: killed by ${m.w}`);
    assert(a.log.some((m) => m.t === 'rail' && m.w === k.guns.at(-1)) || a.log.some((m) => m.t === 'rail'), `${mode}, ${id}, ${at}: nobody shot`); assert.equal(a.log.findLast((m) => m.t === 's').items.length, S.items.length);
  }
  console.log('every mode goes with both sets, in the Sandbox too');
}
{ // choosing: the host's, a new match, at once when alone, with notice when not; it stays for the matches and levels after
  const a = arena(level, { level: 'orbit', bots: 0 }), ann = a.join('Ann'); a.run(0.1); ann.frags = 5; a.log.length = 0;
  a.game.message(ann.id, { t: 'kit', id: 'insta' }); assert.equal(a.st.kit, 'insta'); assert.equal(ann.frags, 0); assert.deepEqual(a.log.filter((m) => ['kit', 'level', 'start', 'spawn'].includes(m.t)).map((m) => m.t), ['kit', 'level', 'spawn', 'start']);
  const sent = a.log.find((m) => m.t === 'level').level; assert.deepEqual(Object.keys(sent.weapons), ['rail']); assert(sent.menu.length > 5 && sent.boxes && sent.kit === 'insta'); assert.equal(a.log.findLast((m) => m.t === 'who').set.kit, 'insta'); assert.equal(a.log.find((m) => m.t === 'start').name, 'Instagib');
  now += 2000; a.game.message(ann.id, { t: 'choose', id: 'pocket' }); a.run(0.1); assert.equal(a.st.level, 'pocket'); assert.deepEqual(Object.keys(S.WEAPONS), ['rail']); assert(!S.items.some((it) => it.gun || hp(it)));
  a.st.overUntil = now - 1; a.run(0.1); assert.equal(a.game.level.kit, 'insta', 'the next match has them too');
  const c = arena(level, JSON.parse(JSON.stringify(a.st))); c.run(0.1); assert.deepEqual(Object.keys(c.game.level.weapons), ['rail'], 'and so does an update of the game');
  const bob = a.join('Bob'); a.game.message(bob.id, { t: 'kit', id: 'shotty' }); assert(!a.st.nextKit, 'only the host'); for (const id of ['x', 'toString', 7, null]) a.game.message(ann.id, { t: 'kit', id }); assert(!a.st.nextKit);
  a.log.length = 0; a.game.message(ann.id, { t: 'mode', id: 'hill' }); a.run(2); a.game.message(ann.id, { t: 'kit', id: 'shotty' }); assert.equal(a.st.kit, 'insta'); a.run(3.2); assert.equal(a.st.kit, 'shotty'); assert.equal(a.st.mode, 'hill'); assert.equal(a.log.filter((m) => m.t === 'start').length, 1, 'both start in one new match');
  a.game.message(ann.id, { t: 'kit', id: 'normal' }); a.game.message(ann.id, { t: 'kit', id: 'shotty' }); assert(a.log.at(-2).kept); a.run(6); assert.equal(a.st.kit, 'shotty', 'taken back');
  a.game.message(ann.id, { t: 'kit', id: 'normal' }); a.run(5.2); assert.equal(S.WEAPONS, level.weapons); assert(S.items.some((it) => it.gun)); assert.deepEqual(every.filter((w) => a.fire(ann, w).length), ['rocket', 'rail'], 'back to Normal');
  assert.equal(create({ kit: 'gone' }, level, { send() {}, cast() {} }).level.kit, 'normal');
  console.log('the host chooses, it takes a new match, and it stays');
}
