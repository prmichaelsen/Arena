// @scry.entry
// id: code.arena-tutorial-course-test~c4bcab35
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:testing", "testing"]
// summary: >
//   Plays the built steps of ArenaCraft's tutorial to the end in Node, with the page's course.js and the real sim.js talking to each other and a made-up player
//   who runs, jumps, crouches and shoots with the game's own movement. Also checks the words for keys, controllers and touch, skipping, choosing, what is kept over a
//   reload and over new code, targets that go down by themselves, and where the line stands between a phone's buttons. Also: test-course.js, step 3 targets, control words test.
// rationale: >
//   A step that cannot be passed, or a text that names the wrong button, stops a new player at once.
// applies: >
//   adding or changing a step of the tutorial, changing step-targets.js, course.js, control-words.js or step-line.js
// seeded_questions:
//   - "How do I check that a tutorial step can be passed?"
//   - "test-course.js"
// @scry.entry.end
// `node test-course.js`
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
import { enemy } from './public/auto-fire.js';
import { checkBoard } from './public/board.js';
import { SHOWN, course } from './public/course.js';
import { NAMES, controlWords, placed } from './public/control-words.js';
import { controller } from './public/pad.js';
import { GAP, LOW, room } from './public/step-line.js';

let now = 1e12; Date.now = () => now;
const l = S.allLevels(level).find((x) => x.id === 'training'), DT = 1 / 60, KEY = 'A-0123456789abcdef';
const shelf = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// A room, a page's course and a player in it. tick(input): a step of both; input: what the player does, as move() wants it, and pitch
function play({ st = { level: 'training', tutorial: true }, store = shelf(), was, touch = false } = {}) {
  const sent = [], g = create(st, level, { cast: (m) => sent.push(m), send: (_, m) => sent.push(m) }), { id, resumed } = g.join('A', KEY), e = { p: [0, 0, 0], v: [0, 0, 0], ground: true }, log = [];
  const o = { st, g, id, e, log, store, yaw: 0, pitch: 0, gun: 'rocket', epoch: 0, asked: [], sounds: [] };
  o.c = course({ steps: g.level.steps, store, was, touch: () => touch, tell: (m) => { o.asked.push(m); g.message(id, JSON.parse(JSON.stringify(m))); }, sound: (s) => o.sounds.push(s), gun: (k) => { o.gun = k; } });
  const hear = () => { for (const m of sent.splice(0)) { if (m.t === 'spawn') { e.p = [...m.p]; e.v = [0, 0, 0]; o.yaw = m.yaw; o.pitch = 0; o.epoch = m.e; } else if (m.t === 'resume') { e.p = [...m.p]; o.epoch = m.e; } else if (m.t === 'step') o.c.said(m, now); log.push(m); } };
  g.enter(id, resumed); if (!was) o.c.begin(); hear();
  o.eye = () => [e.p[0], e.p[1] + S.eyeUp(e), e.p[2]];
  o.board = () => { const from = o.eye(), d = S.dir(o.yaw, o.pitch); let t = S.rayWorld(from, d), on = null; for (const b of g.boards.all()) if (!b.dead) { const k = g.boards.seen(b).ray(from, d, 0).t; if (k < t) { t = k; on = b.id; } } return on; };
  o.aim = (to) => { const f = o.eye(), d = to.map((x, i) => x - f[i]); o.yaw = Math.atan2(-d[0], -d[2]); o.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); };
  o.tick = (input = {}) => { now += 1000 / 60; S.setLevel(l); S.move(e, { f: 0, s: 0, jump: false, crouch: false, yaw: o.yaw, ...input }, DT); g.message(id, { t: 'm', e: o.epoch, p: e.p, v: e.v, yaw: o.yaw, pitch: o.pitch, c: +!!e.low, w: o.gun }); g.tick(DT, now); hear(); o.c.frame(now, { p: e.p, yaw: o.yaw, on: o.board() }); };
  o.fire = () => g.message(id, { t: 'fire', w: o.gun, d: S.dir(o.yaw, o.pitch) });
  o.until = (ok, f, most = 1800) => { for (let i = 0; i < most; i++) { if (ok()) return i; o.tick(f?.(i)); } assert.fail(`not within ${most / 60} s: ${JSON.stringify(o.c.line())} at ${e.p.map((v) => v.toFixed(1))}`); };
  return o;
}
const at = (o, n, part) => { const q = o.c.line(); return q.n === n && q.part === part && q.phase === 'run'; }, over = (o, n) => o.c.line().n === n && o.c.line().phase === 'passed';
const middle = (b) => [b.p[0], b.p[1] + b.board.h * 0.5, b.p[2]], standing = (o) => o.g.boards.all().filter((b) => b.board.run.up && b.pitch < 0.1);
const to = (o, x) => { o.aim([x[0], o.eye()[1], x[2]]); return { f: Math.hypot(x[0] - o.e.p[0], x[2] - o.e.p[2]) > 1 ? 1 : 0 }; }, mark = (o) => o.c.marks()[0].p;
const hop = (o) => { const z = o.e.p[2] - l.steps[1].start[2]; return { f: z > -10 ? 1 : 0, jump: z < -2 && z > -6 }; }; // onto the block
const look = (o) => { for (const b of o.g.boards.all()) { const was = o.c.line(); o.until(() => o.c.line().count > was.count || o.c.line().part !== was.part, () => { o.aim(middle(b)); }, 90); } };
const shoot = (o) => { let wait = 0; return () => { const b = standing(o)[0]; if (b) { o.aim(middle(b)); if (wait-- <= 0) { o.fire(); wait = 110; } } }; };

{ // the three steps, one after the other, as somebody plays them
  const o = play(), start = (i) => l.steps[i].start; assert(at(o, 1, 1)); assert.deepEqual(o.e.p.map(Math.round), start(0).slice(0, 3)); assert.equal(o.c.line().of, 12);
  assert.equal(o.g.boards.all().length, 3); for (let i = 0; i < 90; i++) o.tick(); assert.equal(o.c.line().count, 0, 'nothing is passed by standing there');
  assert(o.c.lights().every(([, w]) => w.lit)); look(o); assert(at(o, 1, 2)); assert.equal(o.g.boards.all().length, 0, 'the boards are gone');
  assert.equal(o.c.marks()[0].name, '1'); o.until(() => o.c.line().count === 1, () => to(o, mark(o))); assert.equal(o.c.marks()[0].name, '2'); o.until(() => at(o, 1, 3), () => to(o, mark(o)));
  assert.equal(o.c.marks()[0].name, '3'); assert(!/turned/.test(o.c.line().text)); o.yaw = 0; o.until(() => over(o, 1), () => { o.yaw = 0; return { s: Math.abs(mark(o)[0] - o.e.p[0]) > 0.5 ? -1 : 0, f: 0 }; });
  assert.match(o.c.line().text, /Passed. Next: Jump and crouch/); const t = now; o.until(() => at(o, 2, 1)); assert(Math.abs(now - t - SHOWN) < 60); o.tick(); assert.deepEqual(o.e.p.map(Math.round), start(1).slice(0, 3), 'and one stands at the next start'); assert.equal(o.yaw, 0);
  o.until(() => at(o, 2, 2), () => hop(o)); const pad = S.pads[0].p; assert.deepEqual(mark(o), pad, 'the mark is on the jump pad'); o.until(() => at(o, 2, 3), () => (o.e.flung ? {} : to(o, pad)));
  o.until(() => over(o, 2), () => ({ ...to(o, mark(o)), crouch: true })); o.until(() => at(o, 3, 1)); assert.equal(o.gun, 'rail', 'with the Railgun in hand');
  const seen = []; for (let part = 1; part <= 3; part++) { assert.equal(o.g.boards.all().length, 1, 'one board at a time'); const places = new Set(), f = shoot(o); o.until(() => !at(o, 3, part), () => { const b = standing(o)[0]; if (b) places.add(b.p.map(Math.round).join()); f(); }, 3600); assert.equal(places.size, 5, 'somewhere else each time'); seen.push(o.log.filter((m) => m.t === 'fell').length); }
  assert.deepEqual(seen, [5, 10, 15]); assert(over(o, 3)); o.until(() => o.c.line().phase === 'end'); assert.match(o.c.line().text, /last step for now/); assert.deepEqual(o.c.list().slice(0, 4).map((s) => [s.passed, s.built]), [[true, true], [true, true], [true, true], [false, false]]);
  assert.equal(o.sounds.filter((s) => s === 'step').length, 3);
  const again = play({ store: o.store }); assert(at(again, 1, 1), 'with all passed it begins again'); assert(again.c.list().slice(0, 3).every((s) => s.passed), 'and the list is as it was');
  console.log('steps 1 to 3 are played to the end');
}
{ // sideways without turning
  const o = play(); look(o); o.until(() => at(o, 1, 3), () => to(o, mark(o))); o.yaw = 0; for (let i = 0; i < 5; i++) { o.yaw = 0; o.tick(); }
  for (let i = 0; i < 90; i++) o.tick(to(o, mark(o))); assert(at(o, 1, 3), 'who turns and runs there has not passed'); assert.match(o.c.line().text, /You turned/);
  for (let i = 0; i < 40; i++) { o.yaw = 0; o.tick(); } assert(at(o, 1, 3), 'nor by looking ahead once there'); for (let i = 0; i < 40; i++) { o.yaw = 0; o.tick({ s: 1 }); } assert(!/turned/.test(o.c.line().text));
  o.until(() => over(o, 1), () => { o.yaw = 0; return { s: mark(o)[0] < o.e.p[0] - 0.5 ? -1 : 0 }; });
  // over the wall of step 2 without the pad, as by a rocket: what lies before it is done
  o.until(() => at(o, 2, 1)); o.tick(); const s = l.steps[1].start; o.e.p = [s[0], 0.01, s[2] - 28]; o.until(() => at(o, 2, 3), null, 30); /* nobody is left standing behind the wall */ console.log('sideways, and another way over the wall');
}
{ // a board that nobody shoots comes up again later and counts for nothing
  const o = play(); o.c.choose('hit'); const f = shoot(o); o.until(() => at(o, 3, 2), f, 3600); o.until(() => standing(o).length); const first = standing(o)[0].p.join(), t = now; o.until(() => !standing(o).length); assert(Math.abs(now - t - 5000) < 400, `down after ${now - t} ms`);
  o.until(() => standing(o).length); assert.notEqual(standing(o)[0].p.join(), first); assert.equal(o.c.line().count, 0); const all = []; o.until(() => at(o, 3, 3), () => { const b = standing(o)[0]; if (b && all.at(-1) !== b.p.join()) all.push(b.p.join()); f(); }, 3600); assert.equal(all.at(-1), first, 'the one that was missed is the last');
  const b = () => o.g.boards.all()[0].board; assert.deepEqual([b().w, b().h, b().shape], [1, 1.8, 'soldier']); const byTouch = play({ touch: true }); byTouch.c.choose('hit'); const g = shoot(byTouch); byTouch.until(() => at(byTouch, 3, 3), g, 7200); assert.deepEqual([byTouch.g.boards.all()[0].board.w, byTouch.asked.at(-1).touch], [1.5, true]);
  for (const x of o.g.boards.all()) assert(!enemy(x.id, x, { me: o.id, mate: () => false, aboard: () => false }), 'auto fire leaves the targets alone'); console.log('targets come up again, and are wider by touch');
}
{ // skipping, choosing, dying, and only in a tutorial room
  const o = play(); o.c.skip(); assert(at(o, 2, 1)); o.c.skip(); assert(at(o, 3, 1)); for (let i = 0; i < 40; i++) o.tick(); o.g.boards.all().forEach((b) => assert(b.p[2] < l.steps[2].start[2])); assert(!o.c.list().some((s) => s.passed), 'a skipped step is not passed');
  o.st.players[o.id].hp = 0; o.st.players[o.id].dead = true; o.st.players[o.id].respawn = 0; o.tick(); o.tick(); assert.deepEqual(o.e.p.map(Math.round), l.steps[2].start.slice(0, 3), 'who dies starts again in the same hall');
  const reload = play({ store: o.store }); assert(at(reload, 3, 1), 'a reload goes on with the step one was at'); o.c.skip(); assert.equal(o.c.line().phase, 'end'); o.c.skip(); o.c.choose('strafe'); assert.equal(o.c.line().phase, 'end', 'a step that is not built cannot be chosen'); o.c.choose('jump'); assert(at(o, 2, 1)); o.until(() => at(o, 2, 2), () => hop(o)); o.c.choose('jump'); for (let i = 0; i < 30; i++) o.tick(); assert(at(o, 2, 1), 'chosen again from the block, it begins at the start');
  const st = { level: 'sandbox' }, g = create(st, level, { cast() {}, send() {} }), { id } = g.join('B', KEY), was = (g.enter(id, false), Object.keys(st.players).length); g.message(id, { t: 'step', id: 'hit', r: 0, put: true }); assert(!st.step && Object.keys(st.players).length === was);
  for (const m of [{ id: 'strafe', r: 0 }, { id: 'hit', r: 9 }, { id: 'hit', r: '__proto__' }, { id: 7 }, {}]) { const x = JSON.stringify(o.st.step); o.g.message(o.id, { t: 'step', put: true, ...m }); assert.equal(JSON.stringify(o.st.step), x); }
  const off = course({ steps: undefined, store: shelf(), tell() {} }); off.begin(); off.frame(1, {}); assert(!off.on && off.line() === null); off.skip(); console.log('skip, choose, die, reload');
}
{ // new code in the middle of a round, for the page and for the server, and a connection that was lost
  const o = play(); o.c.choose('hit'); const f = shoot(o); o.until(() => o.c.line().count === 3, f); const where = o.e.p.join(), board = o.g.boards.all()[0].id;
  const n = play({ st: JSON.parse(JSON.stringify(o.st)), store: o.store, was: o.c.kept() }); assert(at(n, 3, 1)); assert.equal(n.c.line().count, 3); assert.equal(n.e.p.join(), where, 'one stands where one stood'); assert.equal(n.g.boards.all()[0].id, board); assert.equal(n.asked.length, 0);
  n.until(() => at(n, 3, 2), shoot(n)); const puts = n.asked.length; n.c.begin(); assert.equal(n.asked.length, puts + 1); assert(!n.asked.at(-1).put, 'after a lost connection the round goes on');
  { // new code arrives just as a step was chosen, and the page's message is lost: it asks once more
    const q = play(), lost = course({ steps: l.steps, store: q.store, tell() {}, was: q.c.kept() }); lost.choose('jump'); const r = play({ st: q.st, store: q.store, was: lost.kept() }); assert.deepEqual(r.e.p.map(Math.round), l.steps[0].start.slice(0, 3)); r.until(() => r.asked.length, null, 300); r.tick(); assert.deepEqual(r.e.p.map(Math.round), l.steps[1].start.slice(0, 3), 'and one comes to the step'); assert(at(r, 2, 1)); }
  const gone = play({ store: n.store, was: null, st: { level: 'training', tutorial: true } }); assert(at(gone, 3, 1)); assert.equal(gone.g.boards.all().length, 1, 'in a new room the step begins again');
  const other = course({ steps: l.steps.filter((s) => s.id !== 'hit'), store: n.store, tell() {}, was: n.c.kept() }); assert.equal(other.line().n, 1, 'a step that the new code does not have'); console.log('new code and lost connections');
}
{ // the words
  const sides = (stick) => ({ stick, aim: stick === 'left' ? 'right' : 'left' }), pads = (id, mapping = 'standard') => { const g = { id, index: 0, connected: true, mapping, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [g] }, configurable: true }); const c = controller({ press() {}, gone() {}, menu: () => false }); c.poll(); return c; };
  const say = (how) => controlWords(() => ({ sides: sides('left'), ...how })), texts = l.steps.flatMap((s) => s.rounds ?? []).flatMap((r) => [r.text, r.hint ?? '']).concat('{menu}');
  for (const t of texts) for (const w of placed(t)) assert(NAMES.includes(w.toLowerCase()), `{${w}} is no control`);
  const keys = say({ by: 'keys', toggles: false }); assert.equal(keys('{Fire} or {fire}, {jump}, {crouch}, {left}'), 'Left-click or left-click, press Space, hold Shift or C, hold A'); assert.match(say({ by: 'keys', toggles: true })('{crouch}'), /^press Shift or C/);
  const pad = (c, toggles = false) => say({ by: 'pad', toggles, label: c.label, stick: c.stick }), sony = pads('DualSense Wireless Controller (Vendor: 054c)'), all = '{fire}, {jump}, {crouch}, {menu}, {look}, {move}';
  assert.equal(pad(sony)(all), 'press R2, press Cross, hold L2, press your pause button, push the right stick, run with the left stick'); assert.equal(pad(pads('Xbox Wireless Controller (Vendor: 045e)'), true)(all), 'press RT, press A, press LT, press your pause button, push the right stick, run with the left stick'); assert.match(pad(pads('Some pad', ''))(all), /^press your fire button, press your jump button, hold your crouch button/);
  { const kept = new Map([['arena-pad-Xbox own', JSON.stringify({ up: [['a', 3, -1, 0]], right: [['a', 2, 1, 0]], lookUp: [['a', 1, -1, 0]], lookRight: [['a', 0, 1, 0]], fire: [['b', 5]], jump: [['b', 2]], crouch: [['b', 1]], gun: [['b', 3]], zoom: [['b', 4]], ride: [['b', 12]], view: [['b', 10]], scores: [['b', 8]], pause: [['b', 9]] })]]); globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem() {} };
    assert.equal(pad(pads('Xbox own'))(all), 'press RB, press X, hold B, press your pause button, push the left stick, run with the right stick', 'controls that were set up differently'); }
  for (const s of ['left', 'right']) { const t = say({ by: 'touch', toggles: true, sides: sides(s) }), o = sides(s); assert.equal(t('{look}; {move}; {jump}; {fire}; {crouch}'), `drag on the ${o.aim} side; run with your ${o.stick} thumb; tap JUMP; press FIRE; tap CROUCH`); }
  for (const by of ['keys', 'pad', 'touch']) for (const t of texts) { const said = say({ by, toggles: by === 'touch', label: sony.label, stick: sony.stick })(t); assert(!/[{}]|undefined/.test(said), said); assert(said.length <= 100, `${said.length} letters: ${said}`); }
  console.log('the words name the control in use');
}
{ // where the line stands. Buttons as [left, top, right, bottom]
  const r = (a) => ({ left: a[0], top: a[1], right: a[2], bottom: a[3] }), clear = (at, high, all) => all.forEach((b) => assert(at.right <= b.left || at.left >= b.right || at.top + high <= b.top || at.top >= b.bottom, `over ${JSON.stringify(b)}: ${JSON.stringify(at)}`));
  const row = [[16, 12, 64, 60], [76, 12, 124, 60], [136, 12, 184, 60]].map(r), high = 50; let at = room(844, 390, high, row); assert(at.top === GAP && at.right - at.left === 844 - 2 * 192); clear(at, high, row);
  at = room(390, 844, high, row.slice(0, 2)); assert(at.top === 68 && at.left === GAP, 'upright it goes under the row'); clear(at, high, row.slice(0, 2)); at = room(1440, 900, 60, []); assert.deepEqual(at, { top: GAP, left: GAP, right: 1432 });
  const index = [...row, ...[[98, 66, 202, 170], [700, 66, 792, 158], [604, 86, 676, 158]].map(r)]; at = room(844, 390, high, index); clear(at, high, index); assert(at.top === GAP && at.right - at.left === 460); at = room(844, 390, 90, index); assert(at.top <= 390 * LOW, 'never down at the crosshair'); at = room(568, 320, high, row); assert(at.top === 68); clear(at, high, row); console.log('the line keeps clear of the buttons');
}
for (const s of l.steps) for (const q of s.rounds ?? []) { for (const b of q.boards ?? []) checkBoard(b); if (q.targets) { const { places, touch, ...size } = q.targets; for (const more of [{}, touch ?? {}]) checkBoard({ ...size, ...more, at: places[0].slice(0, 3), yaw: places[0][3] }); for (const [x, , z] of places) { const a = Math.abs(Math.atan2(x - s.start[0], s.start[2] - z)) * 180 / Math.PI; assert(a <= 60); } } }
for (const bad of [{ text: '' }, { text: 'x', pass: {} }, { text: 'x', pass: { look: 300 } }, { text: 'x', pass: { go: [[0, 0]], near: 1 } }, { text: 'x', pass: { hit: 2 }, targets: { places: [[0, 0, 0, 0]] } }, { text: 'x', hold: 'hands', pass: { go: [[0, 0, 0]], near: 1 } }]) assert.throws(() => S.checkLevel({ ...l, steps: [{ ...l.steps[0], rounds: [bad] }] }), /round 0 of step look/);
console.log('the steps are ok'); process.exit(0);
