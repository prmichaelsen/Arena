// The vehicles (public/vehicles.js, cars.js): getting in and out, driving as another player sees it, guns, damage,
// wrecks, running people over, coming back, and bots at the wheel.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import { create } from './sim.js';
import level from './level.js';

const real = Date.now; let now = real(); Date.now = () => now;
const flat = { ...level, id: 'yard', levels: undefined, pads: [], items: [], dummies: undefined, flyers: undefined, crates: undefined, belts: undefined, boxes: [{ min: [-150, -1, -150], max: [150, 0, 150], c: 0 }, { min: [40, 0, -10], max: [42, 5, 10], c: 0 }],
  spawns: [[0, 0, 60], [0, 0, -60]], vehicles: [{ kind: 'buggy', p: [0, 0.05, 0], yaw: 0 }, { kind: 'bike', p: [20, 0.05, 0], yaw: 0 }] };
S.checkLevel(flat); S.setLevel(flat);
assert.throws(() => S.checkLevel({ ...flat, vehicles: [{ kind: 'tank', p: [0, 0, 0], yaw: 0 }] }), /kind of buggy or bike/);

{ // each reaches its top speed, stops, turns where the driver looks, and is stopped by a wall
  for (const [kind, top] of [['buggy', 31], ['bike', 27]]) {
    const c = { kind, p: [-100, 0.05, 0], v: [0, 0, 0], yaw: 0 }, go = (input, sec) => { let hard = 0; for (let i = 0; i < sec * 125; i++) hard = Math.max(hard, V.drive(c, input, 1 / 125)); return hard; }, speed = () => Math.hypot(c.v[0], c.v[2]);
    const east = { f: 1, s: 0, jump: false, yaw: -Math.PI / 2 };
    go(east, 2.5); assert(speed() > top - 2.5 && c.v[0] > top - 3, `${kind} is slow: ${c.v}`); assert(Math.abs(c.yaw + Math.PI / 2) < 0.1, `${kind} points at ${c.yaw}`);
    if (kind === 'bike') { go({ ...east, jump: true }, 0.8); assert(speed() > 44 && speed() < 48.1, `no boost: ${speed()}`); }
    go({ f: 0, s: 0, jump: false, yaw: 0 }, 6); assert(speed() < 0.5, `${kind} rolls on at ${speed()}`);
    Object.assign(c, { p: [20, 0.05, 0], v: [0, 0, 0], yaw: -Math.PI / 2 }); const hard = go(east, 3); assert(c.p[0] < 40 && hard > 10, `${kind} went through a wall, or did not feel it: ${c.p}, ${hard}`);
    go({ ...east, f: -1 }, 1); assert(c.p[0] < 37, `${kind} cannot back away: ${c.p}`);
  }
}
{ // the bike's boost: 5.2 s of it, filling from whatever is left as soon as it is let go, and never locked until it is full
  const input = (jump) => ({ f: 1, s: 0, jump, yaw: 0 }), c = { kind: 'bike', p: [-100, 0.05, 0], v: [0, 0, 0], yaw: 0 };
  const go = (jump, sec) => { let on = 0; for (let i = 0; i < Math.round(sec * 125); i++) { c.p = [-100, 0.05, 0]; V.drive(c, input(jump), 1 / 125); on += c.boosting / 125; } return on; }, near = (a, b, what) => assert(Math.abs(a - b) < 0.03, `${what}: ${a}, not ${b}`);
  near(go(true, 2.6), 2.6, 'boosts'); near(c.fuel, 0.5, 'left after half of it'); go(false, 0.5); near(c.fuel, 0.6, 'fills from there, at once'); near(go(true, 1), 1, 'boosts on a part of a tank'); near(c.fuel, 0.6 - 1 / 5.2, 'left');
  c.fuel = 1; near(go(true, 5.5), 5.2, 'a full boost lasts'); go(false, 0.1); assert(c.fuel < 0.1); near(go(true, 0.08), 0.08, 'let go and pressed again, it boosts at once');
  c.fuel = 1; go(true, 5.3); near(go(true, 2.8), 1.04, 'still held when empty, it comes back by itself after a second');
}
function game(over = {}, set = { driving: true }) { // driving: the host's Vehicles setting
  const sent = [], st = { bots: 0, ...set }, sim = create(st, { ...flat, ...over }, { cast: (m) => sent.push(m), send: (id, m) => sent.push({ ...m, to: id }) });
  const player = (name) => { const { id } = sim.join(name, `${name}-0123456789abcdef`); sim.enter(id, false); return st.players[id]; };
  const tick = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) { now += 1000 / 60; sim.tick(1 / 60, now); } };
  const at = (p, x, z) => { p.p = [x, 0.01, z]; p.v = [0, 0, 0]; }, last = (t, id) => sent.filter((m) => m.t === t && (id === undefined || m.to === id || m.by === id)).at(-1);
  return { st, sim, sent, player, tick, at, last, car: (i) => st.cars.list[i] };
}
{ // two players: in, driven, seen by the other, a passenger, out again
  const g = game(), ann = g.player('Ann'), bob = g.player('Bob'); g.tick(0.5);
  g.at(ann, 10, 10); g.sim.message(ann.id, { t: 'ride' }); assert(!ann.car, 'got in from 14 m away');
  g.at(ann, -2, 0); g.sim.message(ann.id, { t: 'ride' });
  assert.deepEqual(ann.car, { id: 1, seat: 0 }); const on = g.last('on', ann.id); assert(on && on.e === ann.epoch && on.seat === 0);
  g.at(bob, 2, 0); g.sim.message(bob.id, { t: 'ride' }); assert.deepEqual(bob.car, { id: 1, seat: 1 }, 'no second seat');
  const mine = { ...structuredClone(g.car(0)) }; // Ann's browser
  for (let i = 0; i < 60; i++) { for (let k = 0; k < 2; k++) V.drive(mine, { f: 1, s: 0, jump: false, yaw: 0.6 }, 1 / 120); g.sim.message(ann.id, { t: 'd', e: ann.epoch, p: mine.p, v: mine.v, h: mine.yaw, yaw: 0.6, pitch: 0 }); g.tick(1 / 60); }
  const row = g.last('s').cars.find((c) => c[0] === 1); assert(Math.hypot(row[1], row[3]) > 6 && row[6][0] === ann.id && row[6][1] === bob.id, `others see ${row}`);
  const shown = g.last('s').ps.find((p) => p[0] === bob.id); assert(Math.hypot(shown[1] - row[1], shown[3] - row[3]) < 1.2, 'the passenger is not in the vehicle'); assert.equal(shown[12], 1, 'riders are low');
  g.sim.message(bob.id, { t: 'm', e: bob.epoch, p: [50, 0, 50], v: [0, 0, 0], yaw: 1, pitch: 0.1, w: 'rocket' }); assert(Math.abs(bob.p[0]) < 30 && bob.yaw === 1, 'a passenger walked off');
  g.sim.message(ann.id, { t: 'fire', w: 'rail', d: [0, 0, -1] }); assert.equal(g.last('rail', ann.id).w, 'buggyrail', 'the driver fires the railgun');
  g.sim.message(bob.id, { t: 'fire', w: 'rail', d: [-0.999, 0, 0.03] }); assert.equal(g.last('rail', bob.id).w, 'rail'); assert.equal(ann.hp, 100, 'a passenger shot the driver');
  g.sim.message(ann.id, { t: 'ride' }); assert(!ann.car && g.last('off', ann.id).e === ann.epoch && Math.hypot(ann.p[0] - g.car(0).p[0], ann.p[2] - g.car(0).p[2]) > 1.5, 'not beside the vehicle');
  g.tick(5); assert(Math.hypot(...g.car(0).v) < 0.3, 'with nobody at the wheel it rolls on'); assert(bob.car, 'the passenger was thrown out');
  g.sim.message(bob.id, { t: 'pause', on: true }); assert(!bob.car, 'a paused player keeps the seat');
}
{ // running someone over: at speed it kills and counts for the driver; at a crawl it does nothing
  const g = game(), ann = g.player('Ann'), bob = g.player('Bob'); g.at(ann, -2, 0); g.sim.message(ann.id, { t: 'ride' });
  const step = (z, v) => g.sim.message(ann.id, { t: 'd', e: ann.epoch, p: [0, 0.01, z], v: [0, 0, v], h: v < 0 ? 0 : Math.PI, yaw: 0, pitch: 0 });
  g.at(bob, 0.4, -12); step(-6, -4); step(-10, -4); assert.equal(bob.hp, 100);
  step(-1, -30); step(-6, -30); step(-11, -30); assert(bob.dead && ann.frags === 1 && g.last('kill').w === 'BUGGY', `run over: ${bob.hp} ${JSON.stringify(g.last('kill'))}`);
}
{ // shot to pieces: whoever did it gets the credit, the rider is thrown out hurt, others nearby too, and a new one comes later
  const g = game(), ann = g.player('Ann'), bob = g.player('Bob'); g.at(ann, 18.5, 0); g.sim.message(ann.id, { t: 'ride' }); assert.equal(ann.car?.id, 2); g.at(bob, 20, 30);
  g.tick(0.1); assert.deepEqual(g.st.cars.list.map((c) => c.hp), [640, 320]); const rail = () => g.sim.message(bob.id, { t: 'fire', w: 'rail', d: [0, -0.04, -0.999] }); // a hover bike takes four
  for (const left of [230, 140, 50]) { rail(); assert.equal(g.car(1).hp, left, 'a railgun hit on the body'); assert(!g.car(1).back && ann.car, 'wrecked too early'); g.tick(1.6); }
  rail(); assert(g.car(1).back > now && !ann.car, 'not wrecked');
  assert(ann.hp < 100 || ann.dead, 'the rider was not hurt'); if (ann.dead) assert.equal(bob.frags, 1); else assert(ann.shoved?.by === bob.id);
  g.tick(0.2); assert.equal(g.last('s').cars.length, 1, 'a wreck is still shown'); g.tick(3); g.at(ann, -50, 0); g.tick(18); assert.equal(g.last('s').cars.length, 2, 'it did not come back'); assert.equal(g.car(1).hp, 320);
}
{ // the buggy's gun: six railguns, three across and two down, all fired by one press; then a wait
  const g = game(), ann = g.player('Ann'), bob = g.player('Bob'), w = V.GUNS.buggyrail, beams = () => g.sent.filter((m) => m.t === 'rail' && m.by === ann.id);
  assert.equal(w.colour, level.weapons.rail.colour); assert(!level.weapons.buggyrail, 'it can be picked up'); assert.deepEqual([w.pellets, ...w.grid.slice(0, 2)], [6, 3, 2]); assert(!w.burst, 'it has a magazine');
  g.at(ann, -2, 0); g.sim.message(ann.id, { t: 'ride' });
  const pull = (d = [0, -0.02, -1]) => { const n = beams().length; g.sim.message(ann.id, { t: 'fire', w: 'buggyrail', d }); return beams().slice(n); }, near = (a, b, why) => assert(Math.abs(a - b) < 0.011, `${why}: ${a}, not ${b}`);
  // side by side all the way, 0.75 m apart across and 0.45 m up and down, whichever way it is aimed
  for (const d of [[0, 0, -1], [0.6, 0, 0.8], [0.48, 0.6, -0.64]]) {
    g.at(bob, 60, 60); g.tick(3); const six = pull(d); assert.equal(six.length, 6, 'one press, six beams'); assert.deepEqual(six.map((m) => m.n), [0, 1, 2, 3, 4, 5]); assert(six.every((m) => m.w === 'buggyrail' && m.c === w.colour));
    const gap = (i, k, end) => Math.hypot(...six[i][end].map((x, n) => x - six[k][end][n])); for (const [i, k, far] of [[0, 1, 0.75], [1, 2, 0.75], [3, 4, 0.75], [4, 5, 0.75], [0, 3, 0.45], [1, 4, 0.45], [2, 5, 0.45]]) near(gap(i, k, 'a'), far, 'barrels apart');
    assert(six[0].a[1] > six[3].a[1], 'the first three are the upper row'); const way = (m) => { const v = m.b.map((x, i) => x - m.a[i]), l = Math.hypot(...v); return v.map((x) => x / l); }; for (const m of six) way(m).forEach((x, i) => near(x, d[i], 'the beams spread'));
  }
  { // beside a wall that hangs over the buggy, the barrel that would be in it fires from in front of it, and none fires from behind it
    for (const thick of [0.1, 3]) { const wall = { min: [-1 - thick, 1.1, -150], max: [-1.0, 6, 150], c: 0 }, yard = { boxes: [...flat.boxes, wall] }; S.setLevel({ ...flat, ...yard }); const h = game(yard), cat = h.player('Cat'); h.at(cat, -2, 0); h.sim.message(cat.id, { t: 'ride' }); assert(cat.car);
      h.tick(3); h.sim.message(cat.id, { t: 'fire', w: 'buggyrail', d: [0, 0, -1] }); const six = h.sent.filter((m) => m.t === 'rail'); assert.equal(six.length, 6); for (const m of six) assert(m.a[0] > -1 && Math.hypot(...m.b.map((x, i) => x - m.a[i])) > 50, `barrel ${m.n} fires from ${m.a} to ${m.b}`); }
    S.setLevel(flat);
  }
  // damage: 18 a beam. Someone on foot is narrower than the volley: one column hits them, or two when they stand between two; it reaches 1.2 m to each side
  const hit = (x, hp = 1000) => { bob.hp = hp; g.at(bob, -0.48 + x, -30); g.tick(3); bob.hp = hp; g.at(bob, -0.48 + x, -30); bob.hist = []; pull([0, -0.012, -1]); return hp - bob.hp; };
  assert.deepEqual([w.damage, w.damage * w.pellets], [18, 108]); for (const side of [-1, 1]) for (const [x, harm] of [[0, 36], [0.2, 36], [0.4, 72], [0.75, 36], [1.2, 36], [1.4, 0]]) assert.equal(hit(side * x), harm, `${x} m to the side`);
  const kills = ann.frags; hit(0.4, 100); assert.equal(ann.frags, kills, 'one volley killed someone at full health'); assert.equal(bob.hp, 28); hit(0.4, 72); assert.equal(ann.frags, kills + 1, 'a volley kills once');
  // 1 s between volleys, and no volley the page fires is refused although its messages take a little more or less time each
  g.at(bob, 60, 60); g.tick(6); const count = () => beams().length / 6; let n = count(); pull(); g.tick(0.9); pull(); assert.equal(count(), n + 1, 'it fires before it has reloaded'); g.tick(0.1); pull(); assert.equal(count(), n + 2);
  g.tick(5); n = count(); for (let i = 0; i < 60 * 30; i++) { pull(); g.tick(1 / 60); } assert(count() - n >= 29 && count() - n <= 32, `${count() - n} volleys in 30 s`);
  g.sim.message(ann.id, { t: 'ride' }); g.tick(3); n = count(); pull(); assert.equal(count(), n, 'fired on foot');
  // against vehicles, with all six on them: a hover bike takes three, a buggy six
  assert.deepEqual(Object.values(V.KINDS).map((k) => Math.ceil(k.hp / (w.damage * w.pellets))), [6, 3]);
  g.tick(5); g.at(bob, 18.5, 0); g.sim.message(bob.id, { t: 'ride' }); assert.equal(bob.car?.id, 2); g.sim.message(bob.id, { t: 'fire', w: 'bolts', d: [0, 0, -1] }); assert.equal(g.last('rocket', bob.id)?.w, 'bolts', 'the bike does not fire');
}
{ // left somewhere, it goes back to its place; a level change empties every seat; the state survives being saved
  const g = game(), ann = g.player('Ann'); g.at(ann, -2, 0); g.sim.message(ann.id, { t: 'ride' });
  g.sim.message(ann.id, { t: 'd', e: ann.epoch, p: [30, 0.01, 60], v: [0, 0, 0], h: 0, yaw: 0, pitch: 0 }); const copy = JSON.parse(JSON.stringify(g.st)); create(copy, flat, { cast() {}, send() {} }); assert.equal(copy.players[ann.id].car.id, 1);
  g.sim.message(ann.id, { t: 'ride' }); g.at(ann, -60, -60); g.tick(25); assert(g.car(0).p[0] > 25); g.tick(8); assert(Math.abs(g.car(0).p[0]) < 0.1, 'it was not brought back');
}
{ // the Sandbox has one of every kind, on clear floor away from where people start; each can be got into and driven off, and the dummies are not hurt for good
  const box = S.allLevels(level).find((l) => l.id === 'sandbox'); assert.deepEqual(box.vehicles.map((v) => v.kind).sort(), Object.keys(V.KINDS).sort());
  for (const [i, v] of box.vehicles.entries()) {
    const g = game({ ...box }, {}), ann = g.player('Ann'), K = V.KINDS[v.kind]; g.tick(0.5);
    assert(!S.blocked(v.p, K.tall, K.long), `${v.kind} stands in something`); for (const s of box.spawns) assert(Math.hypot(s[0] - v.p[0], s[2] - v.p[2]) > 15, `${v.kind} stands where people start`);
    g.at(ann, v.p[0] + K.wide + 0.8, v.p[2]); g.sim.message(ann.id, { t: 'ride' }); assert.deepEqual(ann.car, { id: i + 1, seat: 0 }, `cannot get into the ${v.kind}`);
    const mine = structuredClone(g.car(i)); let hard = 0; for (let k = 0; k < 250; k++) hard = Math.max(hard, V.drive(mine, { f: 1, s: 0, jump: false, yaw: 0 }, 1 / 125));
    assert(mine.p[2] < v.p[2] - 25 && !hard, `the ${v.kind} has no way ahead: ${mine.p}`);
  }
}
for (const l of S.allLevels(level)) if (!['sandbox', 'gulch', 'sirocco'].includes(l.id)) assert(!l.vehicles, `${l.name} has vehicles`);
assert.deepEqual([...new Set(S.allLevels(level).find((l) => l.id === 'gulch').vehicles.map((v) => v.kind))], ['bike']); // the originator's choice: no buggies on Gulch
{ // each of them stands free, on the ground, and can ride off the way it points
  const gulch = S.allLevels(level).find((l) => l.id === 'gulch'); S.setLevel(gulch);
  for (const v of gulch.vehicles) {
    const K = V.KINDS[v.kind], c = { kind: v.kind, p: [...v.p], v: [0, 0, 0], yaw: v.yaw }; assert(!S.blocked(v.p, K.tall, K.long), `the ${v.kind} at ${v.p} stands in something`);
    let hard = 0; for (let i = 0; i < 125; i++) hard = Math.max(hard, V.drive(c, { f: 1, s: 0, jump: false, yaw: v.yaw }, 1 / 125)); assert(Math.hypot(c.p[0] - v.p[0], c.p[2] - v.p[2]) > 6 && !hard, `the ${v.kind} at ${v.p} has no way ahead: ${c.p}, ${hard}`);
  }
}
{ // the host turns them off: riders are put down, none are left, and nobody else can do it; on again, they are back in place
  const g = game(), ann = g.player('Ann'), bob = g.player('Bob'); g.at(ann, -2, 0); g.sim.message(ann.id, { t: 'ride' }); g.tick(0.1);
  g.sim.message(bob.id, { t: 'driving', on: false }); assert(ann.car, 'someone who is not the host turned them off');
  g.sim.message(ann.id, { t: 'driving', on: false }); g.tick(0.1); assert(!ann.car && !ann.dead && g.last('off', ann.id)); assert.deepEqual(g.last('s').cars, []); assert.equal(g.last('driving').by, 'Ann');
  g.sim.message(ann.id, { t: 'ride' }); assert(!ann.car); assert.equal(g.sim.level.driving, false); assert.equal(g.sim.level.vehicles.length, 2, 'the level lost its list');
  g.sim.message(ann.id, { t: 'driving', on: true }); g.tick(0.1); assert.equal(g.last('s').cars.length, 2); g.sim.message(ann.id, { t: 'ride' }); assert(ann.car);
}
{ // off until the host turns them on; the Sandbox has its own either way, and nobody there is put down by the setting
  const g = game({}, {}), ann = g.player('Ann'); g.at(ann, -2, 0); g.tick(0.1); assert.equal(g.sim.level.driving, false); assert.deepEqual(g.last('s').cars, []); g.sim.message(ann.id, { t: 'ride' }); assert(!ann.car);
  g.sim.message(ann.id, { t: 'driving', on: true }); g.tick(0.1); g.sim.message(ann.id, { t: 'ride' }); assert(ann.car, 'the host turned them on and none came');
  const box = S.allLevels(level).find((l) => l.id === 'sandbox'), s = game({ ...box }, {}), bob = s.player('Bob'), v = box.vehicles[0]; s.at(bob, v.p[0] + V.KINDS[v.kind].wide + 0.8, v.p[2]); s.tick(0.1);
  assert.equal(s.last('s').cars.length, box.vehicles.length); s.sim.message(bob.id, { t: 'ride' }); assert(bob.car);
  for (const on of [true, false]) { s.sim.message(bob.id, { t: 'driving', on }); s.tick(0.1); assert(bob.car && s.last('s').cars.length === box.vehicles.length, 'the setting changed the Sandbox'); }
}
{ // bots drive where a level has vehicles and a track, here the canyon with its hover bikes: three minutes, with some kills from the wheel, and never under the ground
  const gulch = S.allLevels(level).find((l) => l.id === 'gulch'); S.setLevel(gulch);
  const st = { bots: 8, driving: true }; let drove = 0, far = 0, byCar = 0; const was = {};
  const sim = create(st, { ...level, ...gulch, levels: undefined }, { cast(m) { if (m.t === 'kill' && ['BUGGY', 'HOVER BIKE', 'BUGGY RAIL', 'PLASMA BOLTS', 'WRECK'].includes(m.w)) byCar++; }, send() {} });
  for (let i = 0; i < 60 * 180; i++) {
    now += 1000 / 60; sim.tick(1 / 60, now);
    for (const c of st.cars.list) { if (c.back) continue; assert(c.p[1] > S.ground.height(c.p[0], c.p[2]) - 0.05, `a vehicle is under the ground at ${c.p}`); if (c.seats[0]) { drove++; far += Math.hypot(c.p[0] - (was[c.id]?.[0] ?? c.p[0]), c.p[2] - (was[c.id]?.[2] ?? c.p[2])); } was[c.id] = [...c.p]; }
  }
  const secs = drove / 60; assert(secs > 30, `bots drove for only ${secs} s`); assert(far / secs > 9, `at ${far / secs} m/s they are mostly stuck`);
  console.log(`vehicles ok: bots drove ${Math.round(secs)} s in three minutes at ${Math.round(far / secs)} m/s, ${byCar} kills with vehicles`);
}
{ // new code loads while bots drive, again and again: they drive on (on 2026-12-31 that stopped the dev server's match, with no way to land anything)
  const gulch = S.allLevels(level).find((l) => l.id === 'gulch'), yard = { ...level, ...gulch, levels: undefined }, net = { cast() {}, send() {} }; S.setLevel(yard);
  let st = { bots: 8, driving: true }, sim = create(st, yard, net), loads = 0, after = 0; const drivers = () => Object.values(st.players).filter((p) => p.bot && p.car);
  for (let i = 0; i < 60 * 120; i++) {
    now += 1000 / 60; sim.tick(1 / 60, now); if (loads && drivers().length) after++;
    if (i % 600 === 599 && drivers().length) { st = JSON.parse(JSON.stringify(st)); sim = create(st, yard, net); loads++; }
  }
  assert(loads > 2 && after > 600, `new code came ${loads} times, and bots drove for ${after} ticks after`);
}
{ // bots shoot a buggy's railgun straight at people, and hit them
  const gulch = S.allLevels(level).find((l) => l.id === 'gulch'), yard = { ...level, ...gulch, levels: undefined, vehicles: gulch.vehicles.map((v) => ({ ...v, kind: 'buggy' })) }; S.setLevel(yard);
  let fired = 0, hits = 0; const st = { bots: 8, driving: true }, sim = create(st, yard, { cast(m) { if (m.t === 'rail' && m.w === 'buggyrail') { fired++; assert([...m.a, ...m.b].every(Number.isFinite), 'a shot at nowhere'); } if (m.t === 'kill' && m.w === 'BUGGY RAIL') hits++; }, send() {} });
  for (let i = 0; i < 60 * 240; i++) { now += 1000 / 60; sim.tick(1 / 60, now); }
  fired /= 6; assert(fired > 20 && hits > 0, `bots fired it ${fired} times, for ${hits} kills`); console.log(`buggy railgun ok: bots fired it ${fired} times, for ${hits} kills`);
}
Date.now = real;
