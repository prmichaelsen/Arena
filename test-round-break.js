// @scry.entry
// id: code.arena-round-break-test~1eb370e8
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arenacraft", "arenacraft", "topic:round-break", "round-break", "topic:match-modes", "match-modes", "topic:countdown", "countdown"]
// summary: >
//   Plays the break between two rounds of Bomb, Outbreak and Advance in the simulator: nobody is frozen, bots neither, no shot, fall or vehicle counts, what each side sees of how
//   the round ended, everybody is put at a start once, and the page counts 3, 2, 1, Go in time with the server. Says how far the infected get towards a survivor before
//   "Go". Also: test-round-break.js, damage between rounds, head start, countdown test.
// applies: >
//   changing the break between rounds, adding a match mode with rounds, a red test-round-break.js
// seeded_questions:
//   - "What checks that nothing counts between two rounds?"
//   - "test-round-break.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import { bombNews } from './public/bomb.js';
import { MODES, TEAMS } from './public/modes.js';
import { advanceNews } from './public/news.js';
import { status } from './public/objective.js';
import { endOf } from './public/outbreak-voice.js';
import { roleOf, roundBreak } from './public/round-break.js';
import { COUNT, REST, RESULT } from './round-break.js';
import { starts as openings } from './advance-starts.js';
import { places } from './mode-places.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, ROUNDS = ['bomb', 'outbreak', 'advance'], starts = [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80], [80, 0, 0], [-80, 0, 0]];
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [{ kind: 'buggy', p: [0, 0.05, 85], yaw: 0 }], spawns: starts };
function arena(l, st) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (ms, each) => { for (const to = now + ms; now < to - 0.01;) { now += DT * 1000; game.tick(DT, now); each?.(); } };
  return { st, game, log, join, run, gm: () => log.findLast((m) => m.t === 's').gm, all: () => Object.values(st.players).filter((p) => !p.dummy && !p.flyer && !p.wander && !p.board) };
}
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, ...more });
const over = (a) => { a.st.m.until = now; for (let i = 0; i < 1500 && !a.st.m.rest; i++) a.run(16); /* an attacker in the circle has to leave it first */ assert(a.st.m.rest, 'the round did not end'); };
const SPOT = [[0, 0.01, 0], [0, 0.01, -12], [30, 0.01, 30], [-30, 0.01, 30]];

for (const mode of ROUNDS) {
  const a = arena(flat, { mode, bots: 0, driving: true }), { st, game } = a, four = ['A', 'B', 'C', 'D'].map(a.join); st.nextMode = { id: mode, at: now }; a.run(1000);
  const foes = () => { const [p] = four, q = four.find((o) => (mode === 'outbreak' ? !!o.sick !== !!p.sick : o.team !== p.team)); return [p, q]; };
  const gun = (p) => (p.sick ? 'dash' : 'rail'), fire = (p, w, d = [0, 0, -1]) => { p.ready = 0; p.ammo[w] = 9; game.message(p.id, { t: 'fire', w, d }); };
  const books = () => JSON.stringify([st.score, st.m.pts, four.map((p) => [p.frags, p.deaths, p.row ?? 0])]);
  four.forEach((p, i) => put(p, [40, 0.01, i * 10 - 60])); over(a); const ends = st.m.rest, was = books(), epochs = four.map((p) => p.epoch); assert(Math.abs(ends - now - REST) < 40);
  // the result: they walk, they shoot, and nothing comes of it
  const walk = (p, at) => { game.message(p.id, { t: 'm', e: p.epoch, p: at, v: [5, 0, 0], yaw: 1, pitch: 0 }); assert.deepEqual(p.p, at, `${mode}: frozen`); };
  const fight = (when) => {
    const [p, q] = foes(); four.forEach((f, i) => put(f, SPOT[i], { hp: 100 })); put(p, SPOT[0]); put(q, SPOT[1], { hp: 5 }); walk(p, [0, 0.01, 0.5]); fire(p, gun(p)); a.run(400); assert(!q.dead && q.hp === 5, `${mode}, ${when}: a shot counts`);
    put(q, [0, 0.01, -12], { hp: 5 }); q.sick || (fire(q, 'rocket', [0, -1, 0]), a.run(200), assert(!q.dead && q.hp === 5, `${mode}, ${when}: a rocket at your own feet counts`));
    const e = q.epoch; put(q, [0, S.LOST - 5, 0]); a.run(50); assert(!q.dead && q.epoch === e + 1 && q.p[1] > -1, `${mode}, ${when}: whoever falls off is back at a start`);
  };
  fight('the result'); assert.equal(a.gm().round, 0); assert.equal(a.gm().go, undefined, 'nothing is counted yet');
  const car = st.cars.list[0], whole = car.hp, ram = () => { const p = four.find((f) => !f.sick); put(p, [0, 0.01, 75]); fire(p, 'rocket', [0, -0.1, 0.995]); a.run(600); return whole - car.hp; };
  assert.equal(ram(), 0, 'a vehicle takes no harm either');
  // then everybody is at a start, once, whole, and free to go
  const e = four.map((f) => f.epoch); four.forEach((f) => { f.hp = 30; }); a.run(ends - COUNT - now - 40); assert.deepEqual(four.map((f) => f.epoch), e, `${mode}: not before the result has been read`); a.run(60);
  for (const [i, f] of four.entries()) { assert.equal(f.epoch, e[i] + 1, `${mode}: put at a start once`); assert.equal(f.hp, 100); assert((mode === 'advance' ? openings(st.level, places(st.level, 'line'), 0, f.team === st.m.attack) : S.spawns).some((s) => Math.hypot(s[0] - f.p[0], s[2] - f.p[2]) < 0.1), `${mode}: at a start`); } assert.equal(a.gm().round, 0); assert(Math.abs(a.gm().go - COUNT) < 60);
  if (mode === 'bomb') { const f = four.find((o) => o.team === st.m.attack); put(f, st.m.at); a.run(200); assert(!st.m.by, 'the bomb cannot be had before "Go"'); assert(!a.gm().marks.find((m) => m.k === 'bomb').off, 'but it can be seen'); }
  fight('the countdown'); assert.equal(books(), was, `${mode}: something in the break counted`);
  // a rocket on its way as the round begins is taken out of the air, and after that everything counts
  const [x, y] = foes(); a.run(ends - now - 150); four.forEach((f, i) => put(f, [60, 0.01, i * 10 - 20], { hp: 100 })); put(y, [0, 0.01, -25], { hp: 5 }); put(x, SPOT[0]); if (!x.sick) fire(x, 'rocket'); a.run(400); assert(!st.m.rest && !y.dead, `${mode}: a shot from the break`); assert(a.gm().round > 1000); assert.equal(a.gm().go, undefined);
  put(x, SPOT[0], { hp: 100 }); put(y, SPOT[1], { hp: 5 }); fire(x, gun(x)); a.run(400); assert(y.dead, `${mode}: in the round a shot counts again`); assert(ram() > 0, 'also on a vehicle'); assert.equal(st.m[mode === 'advance' ? 'half' : 'round'], 2); assert(Math.abs(st.m.until - ends - { bomb: 90000, outbreak: 75000, advance: 120000 }[mode]) < 20, 'the round has its whole time');
  // no new round for a match that has no time for it
  if (mode !== 'advance') { st.m.ends = now + 6000; over(a); const n = a.log.filter((m) => m.what === 'round').length; a.run(7000); assert.equal(a.log.filter((m) => m.what === 'round').length, n, `${mode}: a round that could not be played`); assert(a.log.some((m) => m.t === 'over')); }
}
console.log('Bomb, Outbreak, Advance: in the break everybody moves and nothing counts, then all are at a start, and at "Go" it counts again');

{ // bots: none stands still for it, on a real level; and how near the infected have come to a survivor by "Go"
  const near = [], first = [];
  for (const mode of ROUNDS) for (const id of ['orbit', 'gulch']) for (let k = 0; k < 3; k++) {
    const a = arena(level, { level: id, mode, bots: 8, botsHere: 8 }); a.run(4000); if (mode === 'outbreak') for (const p of a.all()) p.hp = 100; over(a);
    const gone = new Map(a.all().map((p) => [p.id, 0])), at = new Map(); a.run(REST - 30, () => { for (const p of a.all()) { const q = at.get(p.id); if (q) { const d = Math.hypot(p.p[0] - q[0], p.p[2] - q[2]); if (d < 3) gone.set(p.id, gone.get(p.id) + d); } at.set(p.id, [...p.p]); } });
    const moved = [...gone.values()]; assert(moved.filter((d) => d > 8).length >= moved.length - 1, `${mode} on ${id}: bots stand still in the break: ${moved.map(Math.round)}`);
    if (mode !== 'outbreak') continue; const ill = a.all().filter((p) => p.sick), well = a.all().filter((p) => !p.sick); near.push(Math.min(...ill.flatMap((p) => well.map((q) => Math.hypot(...p.p.map((v, i) => v - q.p[i]))))));
    a.log.length = 0; const go = now; let t = null; a.run(30000, () => { if (t === null && a.log.some((m) => m.t === 'outbreak' && m.what === 'turned')) t = now - go; }); first.push(t === null ? 30 : t / 1000);
  }
  console.log(`bots run on in the break; in Outbreak the nearest infected is ${near.map((d) => d.toFixed(0)).join(', ')} m from a survivor at "Go", and the first one turns after ${first.map((t) => t.toFixed(1)).join(', ')} s`);
}
{ // what each side sees of how it ended, and of what comes next
  const bomb = (won, side) => { const n = bombNews({ what: 'held', won }, { side, name: String }); return [n.big, n.sub]; };
  assert.deepEqual([bomb(1, 1), bomb(1, 0), bomb(1, undefined)], [['Round won', 'No bomb planted'], ['Round lost', 'No bomb planted'], ['Cyan wins the round', 'No bomb planted']]);
  assert.match(endOf(2, 'well'), /^Round won/); assert.match(endOf(2, 'sick'), /^Round lost/); assert.equal(endOf(2), '2 survived');
  const adv = (side) => advanceNews({ what: 'end', on: 2, attack: 0 }, { side, teams: TEAMS }).big; assert.deepEqual([adv(0), adv(1), adv()], ['Your team took two of three', 'The other team took two of three', 'Magenta took two of three']);
  assert.deepEqual([0, 1, undefined].map((s) => roleOf('bomb', { attack: 0 }, s)), ['You attack: get the bomb', 'You defend A and B', undefined]); assert.deepEqual([7, 8].map((me) => roleOf('bomb', { attack: 0, marks: [{ k: 'bomb', by: 7 }] }, 0, me)), ['You have the bomb', 'You attack: get the bomb'], 'whoever started on top of it'); assert.deepEqual([0, 1].map((s) => roleOf('advance', { attack: 1 }, s)), ['You defend A', 'You attack: take A']); assert.deepEqual(['sick', 'well'].map((s) => roleOf('outbreak', {}, s)), ['You start infected', 'Survive']);
  const line = (mode, go, side) => status(mode, { left: 9e4, attack: 0, round: 0, go, marks: [] }, String, 1, side); for (const mode of ['bomb', 'advance']) { assert.equal(line(mode, undefined, 0), 'The teams swap sides'); assert.match(line(mode, 3000, 0), /^You attack/); assert.match(line(mode, 3000, 1), /^You defend/); assert.equal(line(mode, 3000, undefined), 'Magenta attacks'); }
}
{ // the page: each number once and at its time, with what I am to do under it; then "Go" and that said
  const page = () => { const seen = [], heard = [], r = roundBreak({ big: (text, ms, look, sub) => seen.push(sub ? `${text} / ${sub}` : text), say: (l) => heard.push(l), next: { say: (l) => heard.push(l), clear() {} }, turn: (l) => heard.push(l), role: () => 'Survive' }); return { seen, heard, r, at: (go) => r.clock({ go, round: 0 }) }; };
  const a = page(); for (let t = COUNT; t > 0; t -= 33) { a.at(t); assert(a.r.counting()); } a.r.clock({ round: 75000 }); a.r.clock({ round: 74900 }); assert(!a.r.counting());
  assert.deepEqual(a.seen, ['Next round', '3 / Survive', '2 / Survive', '1 / Survive', 'Go / Survive']); assert.deepEqual(a.heard, ['Next round', 'Three', 'Two', 'One', 'Go', 'Survive']);
  const late = page(); late.at(1700); late.at(900); late.r.clock({ round: 75000 }); assert.deepEqual(late.heard, ['Two', 'One', 'Go', 'Survive'], 'whoever comes in during it');
  const won = page(); won.at(2500); won.r.clock(null); won.r.clock({ round: 75000 }); assert.deepEqual(won.heard, ['Three'], 'the match is over: no "Go"'); const none = page(); none.r.clock(undefined); none.r.clock({ marks: [] }); none.r.clock({ round: 5000 }); assert.deepEqual(none.seen, []);
  const js = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'); assert.match(js, /rounds\.clock\(over \? null : gm\)/); assert.match(js, /'sick' && !gm\?\.go/); assert(RESULT >= 3500 && MODES.outbreak);
}
console.log('each side is told whether it won; "Next round", 3, 2, 1, "Go", each once and in time');
