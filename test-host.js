// The host rule and the shared aim assist: `node test-host.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import level from './level.js';
import * as sim from './sim.js';
import * as S from './public/shared.js';
import { aimed, pull } from './public/aim.js';

const casts = [], game = (st) => sim.create(st, level, { send() {}, cast: (m) => casts.push(m) });
const st = { bots: 3 };
let g = game(st), ticks = 0;
const run = (now = Date.now()) => { for (let i = 0; i < 120; i++) g.tick(1 / 30, now + ++ticks); };
const who = () => { g.roster(); return casts.at(-1); };
const join = (name, key) => { const { id } = g.join(name, key); g.enter(id, false); return id; };

run(); // bots are in before any person, so they have the lowest ids
assert.equal(who().ps.filter((p) => p.bot).length, 3);
assert.equal(who().host, 0, 'a bot is never host');
const ann = join('Ann', 'a'), bob = join('Bob', 'b');
assert.equal(who().host, ann, 'the person longest in the game is host');
assert.equal(g.level.host, 'Ann');

// everyone else is refused all three
casts.length = 0;
for (const m of [{ t: 'aim', n: 5 }, { t: 'skill', id: 'brutal' }, { t: 'bots', n: 0 }]) g.message(bob, m);
assert.deepEqual(who().set, { skill: 'normal', bots: 3, aim: 0 }, 'only the host changes shared settings');
assert.equal(casts.filter((m) => m.t !== 'who').length, 0);

// the host is allowed, nonsense is ignored, and one level reaches everyone, latecomers included
for (const n of ['5', -1, 11, 2.5, null, NaN, [3]]) g.message(ann, { t: 'aim', n });
assert.equal(g.level.aim, 0, 'nonsense levels ignored');
g.message(ann, { t: 'aim', n: 7 }); g.message(ann, { t: 'skill', id: 'hard' });
assert.deepEqual(casts.filter((m) => m.t === 'aim'), [{ t: 'aim', n: 7, by: 'Ann' }]);
assert.deepEqual(who().set, { skill: 'hard', bots: 3, aim: 7 });
const cat = join('Cat', 'c');
assert.equal(g.level.aim, 7, 'a latecomer gets the level');

// a live code update keeps the level and the host
g = game(st);
assert.equal(g.level.aim, 7); assert.equal(who().host, ann);

// a reload inside the grace time keeps the role; leaving passes it to the next longest
g.away(ann); run(); assert.equal(who().host, ann, 'a dropped connection keeps the role for a while');
assert.deepEqual(g.join('Ann', 'a'), { id: ann, resumed: true }); assert.equal(who().host, ann, 'a reload keeps the host');
g.away(ann); run(Date.now() + 20000);
assert.equal(who().host, bob, 'the next longest takes over');
g.message(bob, { t: 'aim', n: 0 }); assert.equal(g.level.aim, 0);
g.message(cat, { t: 'aim', n: 10 }); assert.equal(g.level.aim, 0);
assert.equal(join('Ann', 'a') > cat && who().host, bob, 'coming back later does not take the role back');
// Bob leaves too, with a fourth player in: the role goes to Cat, the longest-present of those who remain
join('Dan', 'd');
g.away(bob); run(Date.now() + 40000);
assert.deepEqual(who().ps.filter((p) => !p.bot).map((p) => p.name), ['Cat', 'Ann', 'Dan']);
assert.equal(who().host, cat, 'the next longest-present takes over, not just any person');
console.log('host ok');

// aim assist (public/aim.js): off at 0, stronger at 10 than 5, and never through a wall
const aimAt = (wall, level) => {
  const at = { x: 0, y: 0, z: -20 }, snap = { t: 0, p: [0, 0, -20], low: 0 };
  const people = new Map([[2, { snaps: [snap, { ...snap, t: 50 }], mesh: { visible: true, position: at } }]]);
  const state = { S: { ...S, rayWorld: () => (wall ? 5 : Infinity) }, me: { p: [0, 0, 0] }, people, myId: 1, weapon: 'rail', yaw: 0.05, pitch: 0, delay: 80 };
  const turned = 0.05 - pull(state, level, 0.1)[0], d = aimed(state, level), v = S.dir(0.05, 0);
  return { turned, bent: Math.hypot(d[0] - v[0], d[1] - v[1], d[2] - v[2]) };
};
assert.deepEqual(aimAt(false, 0), { turned: 0, bent: 0 }, 'aim assist at 0 changed the aim');
const five = aimAt(false, 5), ten = aimAt(false, 10);
assert(five.turned > 0 && ten.turned > five.turned && ten.bent > 0, 'aim assist did not help, or 10 no more than 5');
assert.deepEqual(aimAt(true, 10), { turned: 0, bent: 0 }, 'aim assist aimed through a wall');
console.log('aim assist ok');
