// The host rule and what the host sets for everyone: `node test-host.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import level from './level.js';
import * as sim from './sim.js';
import { normal } from './public/dials.js';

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

// everyone else is refused all of them
casts.length = 0;
for (const m of [{ t: 'assist', n: 5 }, { t: 'skill', id: 'brutal' }, { t: 'bots', n: 0 }, { t: 'mode', id: 'teams' }, { t: 'kit', id: 'insta' }, { t: 'dials', set: { speed: 50 } }]) g.message(bob, m);
assert.deepEqual(who().set, { skill: 'normal', bots: 3, assist: 0, driving: false, mode: 'deathmatch', kit: 'normal', dials: normal() }, 'only the host changes shared settings');
assert.equal(casts.filter((m) => m.t !== 'who').length, 0);

// the host is allowed, nonsense is ignored, and one level reaches everyone, latecomers included
for (const n of ['5', -1, 11, 2.5, null, NaN, [3]]) g.message(ann, { t: 'assist', n });
assert.equal(g.level.assist, 0, 'nonsense levels ignored');
g.message(ann, { t: 'assist', n: 7 }); g.message(ann, { t: 'skill', id: 'hard' });
assert.deepEqual(casts.filter((m) => m.t === 'assist'), [{ t: 'assist', n: 7, by: 'Ann' }]);
assert.deepEqual(who().set, { skill: 'hard', bots: 3, assist: 7, driving: false, mode: 'deathmatch', kit: 'normal', dials: normal() });
const cat = join('Cat', 'c');
assert.equal(g.level.assist, 7, 'a latecomer gets the level');

// a live code update keeps the level and the host
g = game(st);
assert.equal(g.level.assist, 7); assert.equal(who().host, ann);

// a reload inside the grace time keeps the role; leaving passes it to the next longest
g.away(ann); run(); assert.equal(who().host, ann, 'a dropped connection keeps the role for a while');
assert.deepEqual(g.join('Ann', 'a'), { id: ann, resumed: true }); assert.equal(who().host, ann, 'a reload keeps the host');
g.away(ann); run(Date.now() + 20000);
assert.equal(who().host, bob, 'the next longest takes over');
g.message(bob, { t: 'assist', n: 0 }); assert.equal(g.level.assist, 0);
g.message(cat, { t: 'assist', n: 10 }); assert.equal(g.level.assist, 0);
assert.equal(join('Ann', 'a') > cat && who().host, bob, 'coming back later does not take the role back');
// Bob leaves too, with a fourth player in: the role goes to Cat, the longest-present of those who remain
join('Dan', 'd');
g.away(bob); run(Date.now() + 40000);
assert.deepEqual(who().ps.filter((p) => !p.bot).map((p) => p.name), ['Cat', 'Ann', 'Dan']);
assert.equal(who().host, cat, 'the next longest-present takes over, not just any person');
// an arena kept from before projectile assist replaced aim assist starts with it off
const kept = { bots: 0, aim: 8 }; assert.equal(game(kept).level.assist, 0); assert(!('aim' in kept));
console.log('host ok');
