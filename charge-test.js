// The rainbow laser, a gun held to charge and fired by letting go: `node charge-test.js`. Drives sim.js on its own clock.
import assert from 'node:assert/strict';
import level from './level.js';
import * as sim from './sim.js';
import * as S from './public/shared.js';
import { gunFacts } from './public/guide.js';

const real = Date.now; let now = real(); Date.now = () => now;
const w = level.weapons.laser, GUN = 'laser';
const floor = { min: [-60, -1, -60], max: [60, 0, 60], c: 0 };
const flat = { ...level, boxes: [floor], pads: [], items: [], spawns: [[0, 0, 0], [0, 0, -20]], levels: [] };
S.checkLevel(flat); S.checkLevel(level);
assert.throws(() => S.checkLevel({ ...flat, weapons: { ...level.weapons, x: { ...w, kind: 'rocket', speed: 1, radius: 1 } } }), /charge/);

function game(st = {}, on = flat) {
  const heard = [], told = []; Object.assign(st, { bots: 0, ...st });
  const g = sim.create(st, on, { cast: (m) => heard.push(JSON.parse(JSON.stringify(m))), send: (id, m) => told.push({ id, ...m }) });
  const join = (name) => { const { id } = g.join(name, name); g.enter(id, false); return st.players[id]; };
  return { st, g, heard, told, join, pass(ms) { for (let t = 0; t < ms; t += 10) { now += 10; g.tick(0.01, now); } } };
}
// two people 10 m apart, the first with the gun
function pair(st) {
  const x = game(st), me = x.join('Ann'), foe = x.join('Bob');
  const place = () => { me.p = [0, 0.01, 0]; Object.assign(foe, { p: [0, 0.01, -10], hp: 100, dead: false, hist: [] }); };
  place(); me.ammo[GUN] = 4; x.pass(50); place();
  const say = (m) => x.g.message(me.id, m), start = () => say({ t: 'charge', w: GUN }), go = () => { foe.p = [0, 0.01, -10]; foe.hist = []; say({ t: 'fire', w: GUN, d: [0, -0.03, -1] }); };
  const hits = () => x.told.filter((m) => m.t === 'hit').map((m) => m.n);
  const after = (ms) => { place(); x.told.length = 0; me.ammo[GUN] = 4; start(); x.pass(ms); go(); const n = hits(); x.pass(1500); return n; };
  return { ...x, me, foe, place, say, start, go, hits, after };
}
{ // the damage climbs from a tap to a full charge, and no further
  const x = pair();
  assert.deepEqual(x.after(0), [15], 'let go at once'); assert.deepEqual(x.after(100), [15], 'a quick tap'); assert.deepEqual(x.after(200), [15]);
  const got = [500, 1000, 1500, 2000, 2400].map((ms) => x.after(ms)[0]);
  assert(got.every((n, i) => n > (i ? got[i - 1] : 15) && n < 120), `climbs: ${got}`);
  assert.deepEqual(x.after(2500), [120], 'full'); assert.deepEqual(x.after(9000), [120], 'long after, no more than full');
  console.log(`laser damage: 15 for a tap, then ${got.join(', ')}, and 120`);
}
{ // held past full it waits, and letting go fires; four shots, then it is gone
  const x = pair(), shots = () => x.heard.filter((m) => m.t === 'rail').length;
  x.start(); x.pass(10000); assert.equal(shots(), 0, 'fired by itself'); assert.equal(x.me.ammo[GUN], 4); assert.equal(x.foe.hp, 100);
  x.go(); assert.equal(shots(), 1); assert.equal(x.me.ammo[GUN], 3); assert(x.foe.dead, 'a full charge kills from full health'); assert.equal(x.heard.findLast((m) => m.t === 'rail').k, 1);
  for (let i = 0; i < 6; i++) { x.pass(1100); x.start(); x.pass(50); x.go(); }
  assert.equal(shots(), 4, 'four shots'); x.pass(1100); x.start(); assert.equal(x.me.charging, null, 'nothing left to charge');
}
{ // nobody gets a charge they did not hold
  const x = pair(); x.go(); assert.deepEqual(x.hits(), [15], 'never held'); x.pass(1500);
  x.place(); x.told.length = 0; x.say({ t: 'charge', w: GUN, k: 1, at: now - 9000 }); x.say({ t: 'fire', w: GUN, d: [0, -0.03, -1], k: 1 }); assert.deepEqual(x.hits(), [15], 'claimed one');
  x.place(); x.told.length = 0; x.start(); x.pass(900); x.go(); assert.deepEqual(x.hits(), [], 'still reloading'); // it cannot charge while it reloads either
  x.pass(1150 + 2500); assert.equal(x.me.charging.k, 1, 'an early press starts once it is ready');
  x.say({ t: 'charge', w: 'rail' }); x.say({ t: 'charge', w: 'constructor' }); assert.equal(x.me.charging, null, 'only a gun that charges');
  const y = pair(); y.me.ammo = {}; y.start(); assert.equal(y.me.charging, null, 'without the gun');
}
{ // what throws a charge away, at the cost of no shot
  const lost = { 'another gun': (x) => { x.say({ t: 'm', e: x.me.epoch, p: x.me.p, v: [0, 0, 0], yaw: 0, pitch: 0, w: 'rail' }); x.pass(20); },
    'firing another gun': (x) => x.say({ t: 'fire', w: 'rail', d: [0, 1, 0] }), 'putting it away': (x) => x.say({ t: 'charge' }),
    'the menu': (x) => { x.say({ t: 'pause', on: true }); x.say({ t: 'pause', on: false }); }, 'leaving': (x) => { x.g.away(x.me.id); x.g.join('Ann', 'Ann'); } };
  for (const [why, f] of Object.entries(lost)) {
    const x = pair(); x.start(); x.pass(3000); f(x); assert.equal(x.me.charging, null, why); assert.equal(x.me.ammo[GUN], 4, `${why} used a shot`);
    x.pass(2000); x.place(); x.told.length = 0; x.go(); assert.deepEqual(x.hits(), [15], `${why} kept the charge`);
  }
  const x = pair(); x.start(); x.pass(2000); x.me.p = [0, -80, 0]; x.pass(20); assert(x.me.dead && !x.me.charging, 'death');
}
{ // overdrive charges it twice as fast, also when it runs out half way
  const x = pair(); x.me.has = { haste: now + 1e6 }; x.start(); x.pass(1250); assert(x.me.charging.k > 0.99, `overdrive: ${x.me.charging.k}`);
  const y = pair(); y.me.has = { haste: now + 500 }; y.start(); y.pass(1500); assert(Math.abs(y.me.charging.k - 0.8) < 0.02, `half a second of overdrive: ${y.me.charging.k}`);
}
{ // a shot to the head is no better, or half a charge would kill
  const x = pair(); x.foe.yaw = Math.PI; x.start(); x.pass(1000); x.foe.p = [0, 0.01, -10]; x.foe.hist = [];
  x.say({ t: 'fire', w: GUN, d: [0.003, -0.003, -1] }); const n = x.told.filter((m) => m.t === 'hit'); assert(n.length === 1 && !n[0].h && n[0].n < 60, `head: ${JSON.stringify(n)}`);
}
{ // everyone else is told how far it is charged
  const x = pair(), seen = () => x.heard.findLast((m) => m.t === 's').ps.find((p) => p[0] === x.me.id);
  x.pass(40); assert.equal(seen()[14][4], 0); x.start(); x.pass(40); assert(seen()[14][4] > 0 && seen()[13] === GUN); x.pass(1210); assert(Math.abs(seen()[14][4] - 0.5) < 0.03, `half way: ${seen()[14][4]}`);
  x.pass(5000); assert.equal(seen()[14][4], 1); x.go(); x.pass(40); assert.equal(seen()[14][4], 0);
}
{ // it lies in the Sandbox and nowhere else, and walking over it gives four shots
  for (const l of S.allLevels(level)) assert.equal(l.items.filter((i) => i.gun === GUN).length, l.id === 'sandbox' ? 1 : 0, l.name);
  const x = game({ level: 'sandbox' }, level), me = x.join('Ann'), it = S.items.find((i) => i.gun === GUN);
  me.p = [...it.p]; x.pass(50); assert.equal(me.ammo[GUN], 4);
}
{ // bots charge it too, and let go
  const x = game({ bots: 4 }); for (let i = 0; i < 9000; i++) { x.pass(10); for (const b of Object.values(x.st.players)) b.ammo[GUN] = 4; }
  const shots = x.heard.filter((m) => m.t === 'rail' && m.w === GUN); assert(shots.length > 5 && shots.every((m) => m.k >= 0.49), `bots: ${shots.map((m) => m.k)}`);
  assert(x.heard.some((m) => m.t === 'kill' && m.w === w.name)); console.log(`bots fired it ${shots.length} times in 90 s`);
}
{ const { facts, table } = gunFacts(w), of = (k) => facts.find((f) => f[0] === k)?.[1];
  assert(/15/.test(of('Damage')) && /120/.test(of('Damage')) && of('Charge') && /4 shots/.test(of('Ammo')) && !of('Headshot'), JSON.stringify(facts)); assert.deepEqual([table.rows[0][1], table.rows[0].at(-1)], [15, 120]); }
Date.now = real; console.log('charge ok');
