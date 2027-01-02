// The room's dials: player speed, size and jump, and the rocket's blast: `node test-dials.js`. Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import level from './level.js';
import * as sim from './sim.js';
import * as S from './public/shared.js';
import { DIALS, withChanges, changes, clean, fits, normal, tuned } from './public/dials.js';
import { headOf } from './public/head.js';

const near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a}, wanted ${b}`), levels = S.allLevels(level), DT = 1 / 125;
const idle = { f: 0, s: 0, jump: false, yaw: 0 };
const flat = { ...level, levels: undefined, boxes: [{ min: [-100, -1, -100], max: [100, 0, 100], c: 0 }], pads: [], items: [], spawns: [[0, 0, 0], [30, 0, 0]] };
const play = (d, l = flat) => { S.setLevel(tuned(l, { ...normal(), ...d })); };

{ // at normal it is the game as it was, on every level
  for (const l of levels) { assert.equal(tuned(l, normal()), l); S.setLevel(l); assert.equal(S.SIZE, 1); assert.equal(S.WIDE, S.HALF); }
  assert.deepEqual([level.rules.speed, level.rules.jump, level.weapons.rocket.radius, level.weapons.rocket.damage, S.HEIGHT, S.EYE], [18, 10, DIALS.blast.normal, 100, 1.8, 1.6]);
  assert(levels.every((l) => l.rules.speed === 18), 'no level has a speed of its own');
  for (const [k, d] of Object.entries(DIALS)) for (const v of [d.min, d.max, d.normal]) assert(fits(k, v), `${k} ${v}`);
  assert(DIALS.speed.min === 50 && DIALS.blast.max >= DIALS.blast.normal + 3);
  for (const bad of ['50', 49, 52, NaN, Infinity, null, [50], {}]) assert(!fits('speed', bad)); assert(!fits('constructor', 1));
  assert.deepEqual(clean({ speed: 50, size: 9, x: 1 }), { ...normal(), speed: 50 }); assert.deepEqual(clean(null), normal());
}
{ // running and jumping, for people and bots alike, as both go through move()
  for (const speed of [50, 100, 150]) { play({ speed }); const e = { p: [0, 0.01, 0], v: [0, 0, 0], ground: true }; for (let i = 0; i < 250; i++) S.move(e, { ...idle, f: 1 }, DT); near(Math.hypot(e.v[0], e.v[2]), 18 * speed / 100, 0.05, `running at ${speed}%`); }
  const top = (jump) => { play({ jump }); const e = { p: [0, 0.01, 0], v: [0, 0, 0], ground: true }; let y = 0; for (let i = 0; i < 400; i++) { S.move(e, { ...idle, jump: i === 0 }, DT); y = Math.max(y, e.p[1]); } return y; }, one = top(100);
  for (const jump of [50, 150, 200]) near(top(jump) / one, jump / 100, 0.02, `a jump at ${jump}%`);
}
{ // belts never run faster than people can turn off them
  for (const l of levels) for (const speed of [50, 75, 100, 150]) for (const jump of [50, 200]) S.checkLevel({ ...tuned(l, { ...normal(), speed, jump }), levels: undefined });
  const sunder = levels.find((l) => l.id === 'sunder'), v = (speed) => Math.hypot(...tuned(sunder, { ...normal(), speed }).belts[0].v); assert.equal(v(50), v(100) / 2); assert.equal(v(150), v(100));
}
{ // what the page makes of it is the level the server plays on
  for (const l of levels) { const t = tuned(l, { speed: 50, size: 150, jump: 200, blast: 7, splash: 200 }); assert.deepEqual(withChanges(l, JSON.parse(JSON.stringify(changes(t)))), t); assert.deepEqual(withChanges(t, changes(l)), { ...l, ...(l.belts ? { belts: l.belts } : {}) }); }
}
{ // size: what shots meet grows with the body, walls and doors do not notice
  for (const size of [75, 100, 150]) {
    const k = size / 100; play({ size }); const hits = (x, y) => S.rayPlayer([x, y, 10], [0, 0, -1], [0, 0, 0]) < 20;
    assert(hits(0, 1.8 * k) && !hits(0, 1.8 * k + 0.15), `as high as they are at ${size}%`); assert(hits(0.4 * k, 1) && !hits(0.4 * k + 0.15, 1), `as wide as they are at ${size}%`);
    near(headOf([0, 0, 0], 0, false)[1], 1.57 * k, 0.001, 'the head'); near(S.eyeUp({ p: [0, 0, 0] }), 1.6 * k, 0.001, 'the eyes');
    assert(!S.blocked([0, 0.01, 0]));
  }
  const door = { ...flat, boxes: [...flat.boxes, { min: [-5, 0, -6], max: [-0.5, 3, -5], c: 0 }, { min: [0.5, 0, -6], max: [5, 3, -5], c: 0 }, { min: [-0.5, 1.9, -6], max: [0.5, 3, -5], c: 0 }] };
  play({ size: 150 }, door); const e = { p: [0, 0.01, 0], v: [0, 0, 0], ground: true }; let low = 9;
  for (let i = 0; i < 125; i++) { S.move(e, { ...idle, f: 1 }, DT); const y = e.p[1] + S.eyeUp(e); low = Math.min(low, y); assert(!S.boxes.some((b) => [e.p[0], y, e.p[2]].every((v, a) => v > b.min[a] && v < b.max[a])), 'the eyes are inside the wall over the door'); }
  assert(e.p[2] < -8, 'through a door of 1 m by 1.9 m at 150%'); near(low, 1.75, 0.01, 'with the eyes under it');
}

// ---------- in a room ----------
function room(d = {}, l = flat) {
  const casts = [], st = { bots: 0, dials: { ...normal(), ...d } }, g = sim.create(st, l, { send() {}, cast: (m) => casts.push(JSON.parse(JSON.stringify(m))) });
  const join = (name) => { const { id } = g.join(name, `key-${name}`); g.enter(id, false); return st.players[id]; };
  return { st, g, casts, join, said: (t) => casts.filter((m) => m.t === t) };
}
{ // only the host, only what there is, for everyone, at once, and the match goes on
  const r = room(), a = r.join('Ann'), b = r.join('Bob'); a.frags = 3; const at = [...b.p];
  r.g.message(b.id, { t: 'dials', set: { speed: 50 } }); for (const set of [null, 5, 'x', {}, { speed: 51 }, { blast: 99 }, { speed: 100 }]) r.g.message(a.id, { t: 'dials', set });
  assert.equal(r.said('dials').length, 0); assert.deepEqual(r.st.dials, normal());
  r.g.message(a.id, { t: 'dials', set: { speed: 50, blast: 7, splash: 77 } });
  const [m] = r.said('dials'); assert.deepEqual(m.which, ['speed', 'blast']); assert.equal(m.by, 'Ann'); assert.equal(m.rules.speed, 9); assert.equal(m.guns.rocket.radius, 7); assert.equal(r.g.level.rules.speed, 9); assert.deepEqual(r.g.level.dials, r.st.dials);
  assert.equal(a.frags, 3); assert.deepEqual(b.p, at); assert(!b.dead && r.said('start').length === 0);
  assert(JSON.stringify(m).length < 2000, 'not the whole level again');
  r.g.roster(); assert.equal(r.casts.at(-1).set.dials.speed, 50);
  // a room beside it has its own, a new one starts at normal, and new code or another level keeps them
  const other = room(); other.join('Cat'); assert.equal(other.g.level.rules.speed, 18); r.g.tick(1 / 60, Date.now()); assert.equal(S.SPEED, 9); other.g.tick(1 / 60, Date.now()); assert.equal(S.SPEED, 18);
  const again = sim.create(r.st, level, { send() {}, cast() {} }); assert.equal(again.level.rules.speed, 9); again.message(a.id, { t: 'choose', id: 'sunder' }); assert.deepEqual(r.st.next?.id ?? r.st.level, 'sunder');
  // with weapons that leave the rocket out nothing breaks, and it is there again after them
  const k = room({ blast: 6 }), c = k.join('Kit'); k.g.message(c.id, { t: 'kit', id: 'insta' }); k.g.message(c.id, { t: 'dials', set: { blast: 8, size: 125 } }); assert.equal(k.said('dials')[0].guns.rocket, undefined); assert.equal(k.g.level.rules.size, 1.25);
  k.g.message(c.id, { t: 'kit', id: 'normal' }); assert.equal(k.g.level.weapons.rocket.radius, 8);
}
// What one rocket at the floor `off` metres beside a body of full health costs them, and what it costs whoever fires it at their own feet.
function rocket(d, off, self) {
  const r = room(d), a = r.join('Ann'), b = r.join('Bob'); let t = Date.now(); const real = Date.now; Date.now = () => t;
  Object.assign(a, { p: [0, 0.01, 0], hp: 100 }); Object.assign(b, { p: self ? [90, 0.01, 90] : [0, 0.01, -12], hp: 100 });
  const o = [0, 0.01 + S.eyeUp(a), 0], to = self ? [0, 0, -0.1] : off === null ? [0, 1, -12] : [S.WIDE + off, 0, -12], w = to.map((x, i) => x - o[i]);
  r.g.message(a.id, { t: 'fire', w: 'rocket', d: w }); for (let i = 0; i < 90; i++) { t += 1000 / 60; r.g.tick(1 / 60, t); if (r.said('boom').length) break; }
  Date.now = real; assert.equal(r.said('boom').length, 1); return 100 - (self ? a : b).hp;
}
{ const table = []; for (const [name, d] of [['normal', {}], ['radius 7', { blast: 7 }], ['splash 200%', { splash: 200 }], ['both', { blast: 7, splash: 200 }]]) table.push({ name, direct: rocket(d, null), 'at 0.5 m': rocket(d, 0.5), 'at 1.5 m': rocket(d, 1.5), 'at 3 m': rocket(d, 3), 'at 5 m': rocket(d, 5), 'rocket jump': rocket(d, 0, true) });
  console.table(table); const [n, wide, hard, both] = table;
  assert(n.direct >= 95 && n['at 5 m'] === 0 && wide['at 5 m'] > 0, 'the radius'); assert(hard['at 0.5 m'] >= 100 && hard['at 1.5 m'] >= 100 && hard.direct >= 100, 'at their feet it kills'); assert(hard['at 3 m'] < 60 && hard['at 3 m'] > 0, 'and it fades');
  for (const x of [wide, hard, both]) assert(x['rocket jump'] <= 20, `a rocket jump costs ${x['rocket jump']}`); assert(both['at 3 m'] >= 100); }
{ // "Own flag must be home to score": on at first, a tick box among the room's settings, and it changes nothing of the level
  const d = DIALS.flaghome; assert.deepEqual([d.name, d.min, d.max, d.normal, d.words, !!d.more], ['Own flag must be home to score', 0, 1, 1, ['off', 'on'], false]);
  assert.deepEqual(tuned(flat, { ...normal(), flaghome: 0 }), { ...flat, rules: { ...flat.rules, size: 1 } });
  const r = room(), a = r.join('Ann'), b = r.join('Bob'); r.g.message(b.id, { t: 'dials', set: { flaghome: 0 } }); assert.equal(r.st.dials.flaghome, 1, 'only the host'); r.g.message(a.id, { t: 'dials', set: { flaghome: 0 } }); assert.equal(r.st.dials.flaghome, 0); assert.deepEqual(r.said('dials')[0].which, ['flaghome']);
}
{ // the menu is made from the list, and the page asks for both of its places
  const html = fs.readFileSync(new URL('public/index.html', import.meta.url), 'utf8'), page = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8');
  // a name the page imports from here and then gives to something of its own would be that instead
  for (const name of page.match(/import \{ ([^}]+) \} from '\.\/dials\.js'/)[1].split(', ')) assert(!new RegExp(`(const|let|function) ${name}\\b`).test(page), `${name} is something else in game.js`);
  assert.match(html, /<details><summary>Advanced room settings<\/summary><div data-dials="more">/); assert.match(html, /<fieldset id="room-settings">[^]*data-dials="room"[^]*<\/fieldset>/); assert.match(page, /dialMenu\(/);
}
console.log('dials ok');
process.exit(0);
