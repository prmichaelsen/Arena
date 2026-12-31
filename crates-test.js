// Exploding crates: which levels have them, what sets one off, whom it hurts, chains, and how they come back.
// The game runs here without a server, on a clock the test turns by hand.
import assert from 'node:assert/strict';
process.env.FILL = '0'; // no bots
const S = await import('./public/shared.js'), sim = await import('./sim.js'), { default: level } = await import('./level.js');
const { BLAST, BACK, ROOM } = await import('./crates.js');
let now = 1e12; Date.now = () => now;

// Only Sunder has them: the originator wants the old maps left as they are.
for (const l of S.allLevels(level)) assert.equal((l.crates ?? []).length > 0, l.id === 'sunder', `crates on ${l.name}`);

const floor = { min: [-100, -1, -100], max: [100, 0, 100], c: 0 }, C = S.CRATE;
const flat = (...crates) => ({ ...level, id: 'flat', name: 'Flat', levels: [], boxes: [floor], pads: [], items: [], spawns: [[80, 0, 80]], crates: crates.map((p) => ({ p })) });
S.checkLevel(flat([0, 0, 0]));
assert.throws(() => S.checkLevel(flat([0, 0, 0], [1, 0, 0])), /crate 1 .* inside/);
assert.throws(() => S.checkLevel(flat([0, 3, 0])), /crate 0 .* no floor/);
assert.throws(() => S.checkLevel(flat([80, 0, 80])), /crate 0 .* spawn/);

// A game with people where the test puts them. `heard` is everything sent to everyone, `told` what one person was sent.
function game(l, st = {}) {
  const heard = [], told = [];
  const g = sim.create(st, l, { cast: (m) => heard.push(JSON.parse(JSON.stringify(m))), send: (id, m) => told.push({ id, ...m }) });
  const person = (name, p) => { const { id } = g.join(name, `${name}-0123456789abcdef`); g.enter(id, false); put(id, p); return id; };
  const put = (id, p) => Object.assign(st.players[id], { p: [...p], v: [0, 0, 0] });
  const run = (ms) => { for (let t = 0; t < ms; t += 16) { now += 16; g.tick(0.016, now); } };
  const shoot = (id, at, gun = 'rail') => { const me = st.players[id], o = [me.p[0], me.p[1] + S.EYE, me.p[2]]; me.ready = 0; if (S.WEAPONS[gun].ammo) me.ammo[gun] = 9; g.message(id, { t: 'fire', w: gun, d: at.map((x, i) => x - o[i]) }); };
  const booms = () => heard.filter((m) => m.t === 'boom' && m.k !== undefined).map((m) => m.k);
  const gone = () => { run(40); return heard.filter((m) => m.t === 's').at(-1).cr ?? 0; };
  return { g, st, heard, told, person, put, run, shoot, booms, gone, hp: (id) => st.players[id].hp };
}
const mid = [0, C / 2, 0];

{ // a shot sets it off, for everyone: it is gone from the way of people and of shots, and those who join later are told
  const t = game(flat([0, 0, 0])), a = t.person('A', [0, 0, 20]);
  const walk = () => { S.setLevel(t.g.level); S.setCrates(t.gone()); const e = { p: [0, 0.01, 4], v: [0, 0, 0], ground: true }; for (let i = 0; i < 250; i++) S.move(e, { f: 1, s: 0, jump: false, yaw: 0 }, 1 / 125); return e.p[2]; };
  assert(Math.abs(walk() - (C / 2 + S.HALF)) < 0.05, 'a standing crate stops people');
  assert(Math.abs(S.rayWorld([0, 0.7, 10], [0, 0, -1]) - (10 - C / 2)) < 0.01, 'and shots');
  t.shoot(a, mid);
  assert.deepEqual(t.booms(), [0]); assert.equal(t.gone(), 1);
  assert(walk() < -5, 'a crate that is gone lets people through'); assert(S.rayWorld([0, 0.7, 10], [0, 0, -1]) > 100, 'and shots');
  assert.equal(t.hp(a), 100, 'the shooter was too far off to be hurt');
  t.person('Late', [0, 0, 40]); assert.equal(t.gone(), 1, 'someone who joins later sees that it is gone');
  t.shoot(a, mid); assert.deepEqual(t.booms(), [0], 'it cannot go off again while it is gone');
  const copy = game(flat([0, 0, 0]), JSON.parse(JSON.stringify(t.st))); assert.equal(copy.gone(), 1, 'a new version of the game keeps it gone');
}
{ // people nearby are hurt, less further off, and not at all outside the radius; the shooter gets the credit
  const t = game(flat([0, 0, 0])), a = t.person('A', [0, 0, 30]);
  const at = [1.2, 2.5, 4.5, BLAST.radius + S.HALF + 0.1].map((d, i) => t.person(`P${i}`, [d, 0, 0]));
  t.shoot(a, mid);
  const lost = at.map((id) => 100 - t.hp(id)); console.log(`damage at 1.2, 2.5, 4.5 and ${BLAST.radius + 0.5} m from its middle: ${lost.join(', ')}`);
  assert(lost[0] > lost[1] && lost[1] > lost[2] && lost[2] > 0 && lost[3] === 0, `damage by distance: ${lost}`);
  assert(lost[0] < 100, 'one crate alone does not kill someone in full health');
  assert(t.told.some((m) => m.t === 'push' && m.id === at[0] && m.v[0] > 5), 'and throws them back');
  t.st.players[at[1]].hp = 5; t.run(BACK + 100); t.put(at[0], [50, 0, 0]); t.put(at[1], [50, 0, 5]); t.put(at[2], [50, 0, 9]); t.run(100); assert.equal(t.gone(), 0);
  t.put(at[1], [2, 0, 0]); t.shoot(a, mid);
  assert.equal(t.st.players[a].frags, 1, 'the shooter gets the kill'); assert(t.heard.some((m) => m.t === 'kill' && m.by === a && m.who === at[1] && m.w === 'CRATE'));
  t.run(BACK + 100); t.put(a, [2, 0, 0]); t.shoot(a, mid); assert(t.hp(a) < 100 && t.hp(a) > 0, `your own crate hurts you too, less: ${t.hp(a)}`);
}
{ // a chain: each a moment after the last, each once, and still to the credit of whoever began it
  const t = game(flat([0, 0, 0], [5, 0, 0], [10, 0, 0], [30, 0, 0])), a = t.person('A', [-30, 0, 0]), b = t.person('B', [12, 0, 0]);
  t.st.players[b].hp = 20; t.shoot(a, mid);
  assert.deepEqual(t.booms(), [0], 'the next one waits a moment'); t.run(1000);
  assert.deepEqual(t.booms(), [0, 1, 2], 'one sets off the next, once each, and not one that is far away');
  assert.equal(t.st.players[a].frags, 1, 'a kill at the end of a chain counts for whoever began it');
  const u = game(flat([0, 0, 0], [5, 0, 0])), c = u.person('C', [-30, 0, 0]); u.shoot(c, mid); delete u.st.players[c]; u.run(1000); assert.deepEqual(u.booms(), [0, 1], 'it carries on when they have left');
}
// every kind of gun, and a blast close by
for (const [gun, w] of Object.entries(S.WEAPONS)) {
  if (!['beam', 'rocket', 'pulse', 'cone'].includes(w.kind)) continue;
  const t = game(flat([0, 0, 0])), a = t.person('A', [0, 0, 5]);
  for (let n = 0; n < 12 && !t.booms().length; n++) { t.shoot(a, mid, gun); t.run(w.kind === 'rocket' ? 400 : 120); }
  assert.deepEqual(t.booms(), [0], `${w.name} sets it off`);
}
{
  const t = game(flat([0, 0, 0])), a = t.person('A', [0, 0, 20]);
  t.shoot(a, [2.5, 0, 0], 'rocket'); t.run(1500); assert.deepEqual(t.booms(), [0], 'a rocket that lands beside it sets it off');
  const u = game({ ...flat([0, 0, 0]), boxes: [floor, { min: [-5, 0, 5], max: [5, 4, 6], c: 0 }] }), b = u.person('B', [0, 0, 20]);
  u.shoot(b, mid); assert.deepEqual(u.booms(), [], 'a wall in between protects it from a beam');
}
{ // it comes back after a while, but never on top of anyone, whether they stand there, have paused or have dropped out
  const t = game(flat([0, 0, 0])), a = t.person('A', [0, 0, 30]), b = t.person('B', [40, 0, 0]);
  t.shoot(a, mid); t.put(b, [0.5, 0, 0]);
  t.run(BACK - 1000); assert.equal(t.gone(), 1); t.run(3000); assert.equal(t.gone(), 1, 'it waits for whoever is in the way');
  t.g.message(b, { t: 'pause', on: true }); t.run(1000); assert.equal(t.gone(), 1, 'also while they have paused');
  t.g.message(b, { t: 'pause', on: false }); t.g.away(b); t.run(1000); assert.equal(t.gone(), 1, 'or have lost their connection');
  t.g.join('B', 'B-0123456789abcdef'); t.put(b, [ROOM + C / 2 + 0.1, 0, 0]); assert.equal(t.gone(), 0, 'then it is back');
  t.shoot(a, mid); assert.deepEqual(t.booms(), [0, 0], 'and can go off again');
}
{ // all of them are back for a new match, and on another level
  const other = { ...flat([0, 0, 0]), id: 'other', name: 'Other' }, l = { ...flat([0, 0, 0], [30, 0, 0]), levels: [other] };
  const t = game(l), a = t.person('A', [0, 0, 30]);
  t.shoot(a, mid); t.shoot(a, [30, 0.7, 0]); assert.equal(t.gone(), 3);
  t.st.overUntil = now + 100; t.run(200); assert.equal(t.gone(), 0, 'a new match starts with every crate');
  t.put(a, [0, 0, 30]); t.shoot(a, mid); assert.equal(t.gone(), 1); now += 2000; t.g.message(a, { t: 'choose', id: 'other' }); assert.equal(t.st.level, 'other'); assert.equal(t.gone(), 0, 'so does another level');
}
{ // two rooms on the same level each have their own
  const l = flat([0, 0, 0]), t = game(l), u = game(l), a = t.person('A', [0, 0, 20]), b = u.person('B', [0, 0, 20]);
  t.shoot(a, mid); assert.equal(t.gone(), 1); assert.equal(u.gone(), 0); u.shoot(b, mid); assert.deepEqual(u.booms(), [0], 'a crate gone in one room still stands in another');
  const end = u.heard.find((m) => m.t === 'rail').b[2]; assert(Math.abs(end - C / 2) < 0.05, `and still stops a shot there, which ended at ${end}`);
}
console.log('crates ok');
