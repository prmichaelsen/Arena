// @scry.entry
// id: code.arena-boards-test~14e5955f
// kind: code
// status: active
// weight: 0.35
// tags: ["topic:arenacraft", "arenacraft", "topic:practice-boards", "practice-boards", "topic:testing", "testing"]
// summary: >
//   Tests of ArenaCraft's practice boards: every gun at a standing and a sliding board, near misses from straight ahead and aslant, the speed and the way on a rail before and after new code,
//   popping up, falling, health, and that nothing counts, aims at or runs into a board. Also: test-boards.js, near miss, moving target, rail speed, boards left out of bots score vote record.
// applies: >
//   changing boards.js, public/board.js or how a shot in sim.js meets a body
// seeded_questions:
//   - "What checks that every ArenaCraft gun hits a practice board?"
//   - "test-boards near miss rail speed"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import level from './level.js';
import * as S from './public/shared.js';
import { checkLevel, create } from './sim.js';
import { FALL, RISE, WHOLE } from './boards.js';
import { FLAT, checkBoard, checkBoards, plate } from './public/board.js';
import { lockOn } from './public/bend.js';
import { reachOf } from './public/reach.js';
import { KINDS } from './public/vehicles.js';
import { under } from './public/third.js';

let seed = +(process.env.SEED ?? 7); Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let now = 1e12; Date.now = () => now;
const sandbox = S.allLevels(level).find((l) => l.id === 'sandbox'), TICK = 1000 / 60, guns = Object.keys(level.weapons);
const floor = { min: [-90, -1, -90], max: [90, 0, 90], c: 0 }, plain = { ...level, boxes: [floor], pads: [], items: [], spawns: [[80, 0, 80], [-80, 0, 80]], levels: [] };
const len = (v) => Math.hypot(...v), unit = (v) => v.map((x) => x / len(v));
function arena(lev = plain, st = { bots: 0 }) {
  const said = [], g = { st, said, sim: create(st, lev, { cast: (m) => said.push(structuredClone(m)), send: (to, m) => said.push({ to, ...m }) }) };
  g.run = (s, each) => { for (let i = 0; i < Math.round(s * 60); i++) { now += TICK; g.sim.tick(TICK / 1000, now); each?.(); } return g; };
  g.join = (name) => { const { id } = g.sim.join(name, name); g.sim.enter(id, false); return st.players[id]; };
  g.again = () => arena(lev, JSON.parse(JSON.stringify(st))); // as when the code is swapped while people play
  g.boards = () => Object.values(st.players).filter((p) => p.board);
  return g;
}
const stand = { at: [0, 0, 0], yaw: Math.PI, w: 2, h: 2, hp: 1e6 }, slide = { ...stand, at: [-6, 0, 0], to: [6, 0, 0], speed: 6, rest: 400 };
function fire(g, me, w, from, at, { seen, steady = true } = {}) {
  Object.assign(me, { p: [...from], v: [0, 0, 0], dash: null, ready: 0, cool: {}, bars: {}, volley: {}, hist: [], hp: 100, dead: false, charging: null }); if (S.WEAPONS[w].ammo) me.ammo[w] = 9;
  const gun = S.WEAPONS[w], was = gun.spread; if (steady) gun.spread = 0; g.sim.message(me.id, { t: 'fire', w, d: unit(at.map((x, i) => x - from[i] - (i === 1 ? S.EYE : 0))), seen }); gun.spread = was;
}

{ // what one is made of is checked, and the levels are good
  checkLevel(level); checkBoard(stand); checkBoard(slide);
  for (const bad of [{ at: [0, 0] }, { w: 0 }, { h: NaN }, { w: 99 }, { shape: 'cow' }, { hp: 0 }, { back: -1 }, { stay: '5' }, { to: [1, 0, 0] }, { speed: 3 }, { to: [1, 0, 0], speed: 99 }, { full: 2 }, { yaw: NaN }]) assert.throws(() => checkBoard({ ...stand, ...bad }), /board/, JSON.stringify(bad));
  assert.throws(() => checkBoards({ boards: Array(25).fill(stand) }), /24/); assert.throws(() => checkBoards({ boards: [{}] }), /board 0/);
}

{ // the shape: a ray that ends on a board in any position says how far it is, one between a soldier's legs or beside the neck goes through
  for (let i = 0; i < 3000; i++) {
    const b = { w: 0.5 + Math.random() * 3, h: 0.5 + Math.random() * 3, shape: i % 2 ? 'soldier' : 'plain' }, pose = { p: [0, 1, 2].map(() => Math.random() * 20 - 10), yaw: Math.random() * 7, lean: Math.random() * FLAT }, body = plate(b, pose);
    const o = [0, 1, 2].map(() => Math.random() * 40 - 20), q = body.near(o), far = len(q.map((x, j) => x - o[j])); if (far < 1) continue;
    const hit = body.ray(o, q.map((x, j) => (x - o[j]) / far), 0.001).t; assert(Math.abs(hit - far) < 0.02, `${hit} and not ${far}`);
    const d = unit([0, 1, 2].map(() => Math.random() - 0.5)), { q: p, along, off } = body.closest(o, d), t = body.ray(o, d, 0).t; if (along > 0) { assert(t === Infinity || off < 0.02, `met, yet ${off} m off`); assert(Math.abs(len(p.map((x, j) => x - o[j] - d[j] * along)) - off) < 1e-6); }
  }
  const man = plate({ w: 1, h: 1.8, shape: 'soldier' }, { p: [0, 0, 0], yaw: Math.PI }), at = (x, y) => man.ray([x, y, 10], [0, 0, -1], 0);
  assert.equal(at(0, 0.4).t, Infinity); assert(at(0.2, 0.4).t < 10); assert.equal(at(0.3, 1.6).t, Infinity); assert(at(0, 1.62).head < 10 && at(0, 1.2).t < 10 && at(0, 1.2).head === Infinity); assert(at(0, 1.79).t < 10 && at(0, 1.82).t === Infinity);
}

{ // every gun hits a standing board, and one that slides: where the shooter saw it, and for what flies, ahead of it
  let shots = 0; assert.equal(guns.length, 12);
  for (const [what, spec] of [['standing', stand], ['sliding', slide]]) for (const w of guns) for (const lag of [0, 130]) {
    const g = arena(), me = g.join('Ann'), p = g.sim.boards.put(spec); g.run(0.9 + Math.random() * 0.5); const gun = S.WEAPONS[w], far = { pulse: 3, dash: 9, grenade: 6, shotgun: 6 }[w] ?? 10;
    const moving = spec.to ? p.board.run.dir * spec.speed : 0, flies = gun.kind === 'rocket' ? far / gun.speed : 0, x = p.p[0] + moving * (flies - lag / 1000), hp = p.hp, n = g.said.length;
    fire(g, me, w, [x, 0.01, far], [x, gun.drop ? 0.9 : 1, 0], { seen: lag ? now - lag : undefined }); g.run(1.2); shots++;
    assert(p.hp < hp, `${gun.name} does nothing to a ${what} board, seen ${lag} ms late`); assert(g.said.slice(n).some((m) => m.t === 'hit' && m.to === me.id), `${w}: the shooter hears nothing of it`);
  }
  // a fast one is a metre further by the time the shot arrives: aimed at where it is now, the shot misses, at where it was seen, it hits
  const g = arena(), me = g.join('Ann'), p = g.sim.boards.put({ ...slide, w: 0.8, speed: 10 }); g.run(0.9); const { p: q, dir } = { p: p.p, dir: p.board.run.dir }, hp = p.hp, lag = 150;
  fire(g, me, 'rail', [q[0], 0.01, 10], [q[0], 1, 0], { seen: now - lag }); assert.equal(p.hp, hp); const was = q[0] - dir * 10 * lag / 1000; fire(g, me, 'rail', [was, 0.01, 10], [was + 0.45, 1, 0], { seen: now - lag }); assert(p.hp < hp);
  fire(g, me, 'rail', [was, 0.01, 10], [was - 0.45, 1, 0], { seen: now - lag }); assert.equal(hp - p.hp, 2 * S.WEAPONS.rail.damage, 'to the edge, on both sides');
  console.log(`guns ok: ${shots} shots`);
}

{ // a near miss: the Railgun's misses 0.3 m beside, from ahead and from 45 degrees; the others reach as far past the edge as past a person's
  const W = 3, ahead = [0, 0, 1], aslant = [Math.SQRT1_2, 0, Math.SQRT1_2];
  function past(w, off, from, { person, assist = 0 } = {}) { // one shot level with the middle, `off` metres beside the edge
    const g = arena(plain, { bots: 0, assist }), me = g.join('Ann'); let p; if (person) { p = g.join('Bob'); Object.assign(p, { p: [0, 0.01, 0], hp: 1000 }); } else p = g.sim.boards.put({ ...stand, w: W }); g.run(0.5); if (person) Object.assign(p, { p: [0, 0.01, 0], hp: 1000 });
    const right = [from[2], 0, -from[0]], edge = person ? [S.HALF, 0, 0] : [W / 2, 0, 0], at = edge.map((x, i) => x + right[i] * off), hp = p.hp, o = at.map((x, i) => x + from[i] * 12 + (i === 1 ? 0.01 : 0)); g.run(0.05); fire(g, me, w, o, [at[0], S.EYE + 0.01, at[2]]); return p.hp < hp;
  }
  for (const from of [ahead, aslant]) { assert(!past('rail', 0.3, from), 'a miss by 0.3 m hits'); assert(past('rail', -0.1, from), 'inside the edge'); assert(past('rail', 0.3, from, { assist: 10 }), 'projectile assist reaches past a board too'); assert(!past('rail', 0.75, from, { assist: 10 })); }
  for (const w of ['rail', 'rifle', 'shotgun', 'laser', 'sniper']) for (const assist of [0, 4]) { const reach = (person) => { let m = 0; while (past(w, m + 0.02, ahead, { person, assist })) m += 0.02; return m; }, a = reach(false), b = reach(true); assert(Math.abs(a - b) < 0.045, `${w} reaches ${a.toFixed(2)} m past a board and ${b.toFixed(2)} m past a person, assist ${assist}`); }
  // what the page shows agrees: third person, the Range Beam's sight and the Energy Laser's rings
  const others = [{ p: [0, 0, 0], plate: plate({ w: W, h: 2 }, { p: [0, 0, 0], yaw: Math.PI }) }], eye = (x) => [x, 1, 10], d = [0, 0, -1]; S.setLevel(plain);
  assert(Math.abs(under(eye(1.4), d, others) - 9.84) < 0.02); assert.equal(under(eye(1.7), d, others), 220); assert(under(eye(1.7), d, others, 0.5) < 10);
  assert(reachOf([0, 1, 10], d, S.WEAPONS.cone, others).who); assert(!reachOf([8, 1, 10], d, S.WEAPONS.cone, others)?.who);
  const lock = lockOn(S.WEAPONS.laser.lock, eye(2), d, others); assert(lock && Math.abs(lock.at[0] - 1.43) < 0.03 && lock.ring >= 1); assert.equal(lockOn(S.WEAPONS.laser.lock, eye(9), d, others), null);
}

{ // the rail: speed and way, and the rest at each end, also when the code is swapped while it runs
  for (const spec of [slide, { ...slide, speed: 3, w: 3 }, { ...slide, speed: 8, at: [-10, 0, 3], to: [10, 1, -4] }, { ...slide, speed: 2.5, rest: undefined }]) {
    let g = arena(), p = g.sim.boards.put(spec), id = p.id; const l = len(spec.to.map((x, i) => x - spec.at[i])), at = () => len(p.p.map((x, i) => x - spec.at[i])), log = []; let was = at();
    const note = () => { const s = at(); log.push({ t: now, s, v: Math.abs(s - was) / (TICK / 1000) }); was = s; }; g.run(20, note); g = g.again(); p = g.st.players[id]; assert(Math.abs(at() - was) < 1e-9); g.run(20, note);
    const run = log.filter((x) => x.s > 0.5 && x.s < l - 0.5); for (const half of [run.filter((x) => x.t < log[1200].t), run.filter((x) => x.t > log[1200].t)]) { const v = half.reduce((n, x) => n + x.v, 0) / half.length; assert(Math.abs(v / spec.speed - 1) < 0.02, `${v} m/s and not ${spec.speed}`); }
    assert(Math.abs(Math.max(...log.map((x) => x.s)) / l - 1) < 0.02 && Math.min(...log.map((x) => x.s)) < 0.02 * l, 'its way');
    const turns = log.filter((x, i) => i && i < log.length - 1 && x.s < 1e-9 && log[i - 1].s > 1e-9).map((x) => x.t), cycle = 2 * (l / spec.speed * 1000 + (spec.rest ?? 0)); for (let i = 1; i < turns.length; i++) assert(Math.abs((turns[i] - turns[i - 1]) / cycle - 1) < 0.02, `once there and back in ${turns[i] - turns[i - 1]} ms and not ${cycle}`);
  }
}

{ // pops up, stands, goes down by itself, comes again; a hit drops it at once; health, and whole again
  const g = arena(), me = g.join('Ann'), B = g.sim.boards, p = B.put({ ...stand, hp: undefined, stay: 1000, back: 700 }), fell = () => g.said.filter((m) => m.t === 'fell').length, shot = () => fire(g, me, 'rail', [0, 0.01, 10], [0, 1, 0]);
  g.run(RISE / 1000 + 0.1); assert(p.pitch === 0 && !p.dead); let up = 0; g.run(0.8); assert(!p.dead); g.run(0.2 + FALL / 1000); assert(p.dead && p.pitch === FLAT, 'down by itself'); assert.equal(fell(), 0, 'which is no hit'); shot(); assert.equal(fell(), 0, 'nothing to hit');
  g.run(0.7); assert(!p.dead); g.run(0.2); shot(); assert(p.dead); assert.equal(fell(), 1); const m = g.said.findLast((x) => x.t === 'fell'); assert.deepEqual([m.who, m.by, m.w], [p.id, me.id, 'RAIL']); shot(); assert.equal(fell(), 1, 'once'); g.run(1.2); assert(!p.dead, 'up again');
  g.run(5, () => { up += !p.dead; }); assert(up > 120 && up < 290);
  B.stop(p); g.run(3); assert(p.dead && p.pitch === FLAT); B.start(p); g.run(0.5); assert(!p.dead && p.pitch === 0);
  B.change(p, { stay: undefined, hp: 100, back: undefined }); g.run(4); assert(!p.dead, 'it stays up'); shot(); assert.equal(p.hp, 10); g.run(WHOLE / 1000 - 0.2); assert.equal(p.hp, 10); g.run(0.4); assert.equal(p.hp, 100, 'whole again'); shot(); me.ready = 0; shot(); assert(p.dead); g.run(8); assert(p.dead, 'without `back` it stays down');
  // while it runs: place, size, speed and what it does
  B.start(p); B.change(p, { at: [-4, 0, 0], to: [4, 0, 0], speed: 4, w: 3, lit: true }); g.run(1); assert(Math.abs(p.p[0]) < 0.1, `${p.p}`); B.change(p, { speed: 2 }); const x = p.p[0]; g.run(1); assert(Math.abs(p.p[0] - x - 2) < 0.05, 'on from where it was'); B.change(p, { speed: 0 }); const y = p.p[0]; g.run(1); assert.equal(p.p[0], y); B.change(p, { to: undefined }); g.run(1); assert(Math.abs(p.p[0] - y) < 1e-9 && !p.board.to && p.board.speed === undefined);
  const who = g.said.findLast((m) => m.t === 'who').ps.find((w) => w.id === p.id); assert.deepEqual([who.board.w, who.board.h, who.board.lit], [3, 2, true]); assert.throws(() => B.change(p, { w: -1 }), /board/); assert.equal(p.board.w, 3);
  // neither blasts nor pulls move it; a blast between three drops all three
  B.change(p, { at: [0, 0, 0], hp: 1e6 }); for (const w of ['rocket', 'gravity', 'pulse', 'grenade']) { fire(g, me, w, [0, 0.01, 4], [0, 1, 0]); g.run(1); assert.deepEqual(p.p, [0, 0, 0], w); } B.remove(p); assert(!g.boards().length);
  const three = [-2, 0, 2].map((x) => B.put({ ...stand, hp: undefined, w: 1, at: [x, 0, 0] })); g.run(0.5); fire(g, me, 'rocket', [1, 0.01, 15], [1, 0, 0.3]); g.run(1); assert(three.every((p) => p.dead), 'one rocket, three boards');
  // the head of a soldier counts double
  const man = B.put({ ...stand, at: [20, 0, 0], w: 1, h: 1.8, shape: 'soldier', hp: 1000 }); g.run(0.5); fire(g, me, 'rail', [20, 0.01, 10], [20, 1.62, 0]); assert.equal(man.hp, 1000 - 2 * S.WEAPONS.rail.damage); assert.equal(g.said.findLast((m) => m.t === 'hit').h, 1); fire(g, me, 'rail', [20, 0.01, 10], [20, 1.1, 0]); assert.equal(man.hp, 1000 - 3 * S.WEAPONS.rail.damage);
}

{ // nobody counts one: bots, scores, vote, modes, and bots do not aim at it
  const many = Array.from({ length: 8 }, (_, i) => ({ ...stand, at: [-12 + i * 3, 0, 20], w: 1, back: 500 })), bare = { ...level, levels: level.levels.map((l) => (l.id === 'sandbox' ? { ...l, boards: undefined } : l)) };
  const count = (lev, st, extra) => { const g = arena(lev, structuredClone(st)); const ann = g.join('Ann'); g.join('Bob'); g.run(1); if (extra) for (const b of extra) g.sim.boards.put({ ...b, at: [b.at[0], 0.02, b.at[2]] }); g.run(8, () => { for (const b of Object.values(g.st.players)) if (b.ai?.foe) assert(!g.st.players[b.ai.foe]?.board, 'a bot aims at a board'); }); return { g, ann, fighters: Object.values(g.st.players).filter((p) => p.bot && !p.dummy && !p.flyer && !p.wander && !p.board).length }; };
  for (const [id, extra, set] of [['sandbox', null, { botsHere: 3 }], ['orbit', many, {}], ['foundry', many, { bots: 4, mode: 'hill' }], ['sunder', many, { mode: 'teams' }]]) {
    const a = count(level, { level: id, ...set }, extra), b = count(bare, { level: id, ...set }); assert(a.g.boards().length >= 3 && !b.g.boards().length); assert.equal(a.fighters, b.fighters, `bots on ${id}`); const who = a.g.said.findLast((m) => m.t === 'who').ps;
    for (const p of a.g.boards()) assert(p.team === undefined && !p.frags && !p.deaths && !p.car && !Object.keys(p.ammo).length && who.find((w) => w.id === p.id).side === undefined, 'it has a side, a score or took something');
  }
  const { g, ann } = count(level, { level: 'sandbox' }), p = g.boards()[0]; g.sim.boards.start(p); g.run(0.5); fire(g, ann, 'rail', [p.p[0], 0.01, p.p[2] + 10], [p.p[0], 1, p.p[2]]); assert(p.dead && ann.frags === 0 && !g.said.some((m) => m.t === 'kill'), 'no point for a board');
  const vote = (lev) => { const g = arena(lev, { level: 'sandbox' }), ann = g.join('Ann'); g.join('Bob'); g.run(1); ann.frags = S.FRAG_LIMIT - 1; const bob = Object.values(g.st.players).find((p) => p.name === 'Bob'); Object.assign(bob, { p: [0, 0.01, 56], hp: 1 }); g.run(0.1); Object.assign(bob, { p: [0, 0.01, 56], hp: 1 }); fire(g, ann, 'rail', [0, 0.01, 60], [0, 1, 56]); g.run(3.5); const open = g.said.findLast((m) => m.t === 's').vt; g.sim.message(ann.id, { t: 'vote', i: 0 }); g.sim.message(bob.id, { t: 'vote', i: 0 }); g.run(0.2); return { over: g.said.find((m) => m.t === 'over'), open, vt: g.said.findLast((m) => m.t === 's').vt }; };
  const a = vote(level), b = vote(bare); assert(a.over && a.open && !a.open.by.length, 'there is a vote'); assert.equal(a.over.name, b.over.name); assert.equal(a.open.o.length, b.open.o.length);
  for (const v of [a, b]) assert(v.vt.by.length === 2 && v.vt.last, 'two votes, and everybody has voted'); // a board that counted would be waited for
}

{ // a vehicle goes through one; its gun does hit it
  const g = arena({ ...plain, vehicles: [{ kind: 'buggy', p: [0, 0.05, 20], yaw: 0 }], vehiclesAlways: true }), ann = g.join('Ann'), bob = g.join('Bob'), p = g.sim.boards.put({ ...stand, hp: 100 }); g.run(0.5); ann.p = [1.5, 0.01, 20]; g.sim.message(ann.id, { t: 'ride' }); assert(ann.car, 'in the buggy'); let met = false;
  for (let z = 20; z > -10; z -= 0.3) { Object.assign(bob, { p: [0.5, 0.01, -5], v: [0, 0, 0] }); g.sim.message(ann.id, { t: 'd', e: ann.epoch, p: [0, 0.05, z], v: [0, 0, -18], h: 0, yaw: 0, pitch: 0 }); g.run(1 / 60); met ||= bob.hp < 100 || bob.dead; }
  assert(met, 'it runs Bob over, so it was fast enough'); assert.equal(p.hp, 100, 'and not the board');
  const gun = Object.keys(KINDS).includes('buggy') && KINDS.buggy.gun; g.sim.message(ann.id, { t: 'd', e: ann.epoch, p: [0, 0.05, 15], v: [0, 0, 0], h: 0, yaw: 0, pitch: 0 }); ann.ready = 0; g.sim.message(ann.id, { t: 'fire', w: gun, d: [0, -0.04, -1] }); g.run(1); assert(p.hp < 100 || p.dead, `${gun} does nothing to a board`);
}

{ // the match record and the replays do not take it for a player
  const { writer } = await import('./record/writer.js'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'boards-'));
  const src = fs.readFileSync(new URL('./record/writer.js', import.meta.url), 'utf8'); assert(writer && /const prop = .*p\.board/.test(src)); fs.rmSync(dir, { recursive: true });
  const { contents } = await import('./replay/library.js'), who = [{ id: 1, name: 'Ann', bot: false, c: 1 }, { id: 2, name: 'Board', bot: true, c: 2, board: { w: 2, h: 2 } }]; assert.deepEqual(Object.keys(contents([`${JSON.stringify({ key: 5, who, level: {} })}\n`]).who), ['1']);
  const page = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'), radar = fs.readFileSync(new URL('./public/radar.js', import.meta.url), 'utf8'); assert(/const ranking = .*!w\.board/.test(page)); assert.equal(radar.match(/!w\.board/g).length, 2);
}

{ // the picture: what is drawn is what a shot meets, in any position; bar and light; and it goes when the board does
  const THREE = await import('three'), nothing = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : () => {}), set: () => true }); globalThis.document = { createElement: () => ({ getContext: () => nothing }) };
  const { boardLook } = await import('./public/board-look.js'), scene = new THREE.Scene(), look = boardLook(scene), ray = new THREE.Raycaster(); let met = 0;
  for (const b of [{ w: 2, h: 2, at: [0, 0, 0] }, { w: 1, h: 1.8, shape: 'soldier', at: [0, 0, 0] }, { w: 3, h: 1, at: [0, 0, 0], to: [6, 0, 3] }]) for (const [yaw, lean] of [[Math.PI, 0], [0.7, 0.5], [-2, FLAT]]) {
    const p = [1, 0.5, -2]; look.see(7, b, p, yaw, lean, 1, 0); look.frame(); scene.updateMatrixWorld(true); const [all] = scene.children, body = look.plateOf(7), face = all.children[0].children[0]; assert.equal(scene.children.length, 1);
    for (let i = 0; i < 400; i++) { const o = [0, 1, 2].map(() => Math.random() * 12 - 6), to = [0, 1, 2].map((j) => p[j] + Math.random() * 3 - 1.5), d = unit(to.map((x, j) => x - o[j])); ray.set(new THREE.Vector3(...o), new THREE.Vector3(...d)); const seen = ray.intersectObject(face)[0]?.distance ?? Infinity, hit = body.ray(o, d, 0).t; if (body.closest(o, d).off > 0.02 || seen < Infinity) { assert(Math.abs(seen - hit) < 0.02 || seen === hit, `drawn ${seen} m off and met at ${hit}`); met += seen < Infinity; } }
  }
  assert(met > 300, `${met} rays met one`); const b = { w: 2, h: 2, at: [0, 0, 0] }, see = (hp = 1, more) => { look.see(7, { ...b, ...more }, [0, 0, 0], 0, 0, hp, 0); look.frame(); const stand = scene.children[0].children[0]; return { bar: stand.children[1].visible, glow: stand.children[0].material.emissiveIntensity }; };
  const dull = see().glow; assert(!see().bar); look.tell(7, { full: 0.5 }); assert(see().bar && see().glow === dull); look.tell(7, { full: 1, lit: true }); assert(see().glow > dull); look.tell(7); assert(!see().bar && see().glow === dull); assert(see(1, { lit: true, full: 0.2 }).bar && see(1, { lit: true }).glow > dull); assert(see(40, { hp: 100 }).bar && !see(100, { hp: 100 }).bar, 'health that is gone shows');
  look.frame(); assert.equal(scene.children.length, 0, 'gone with its board'); delete globalThis.document;
}

{ // the Sandbox has them: two that pop up, one on a rail, on the floor and clear of what stands there
  const all = sandbox.boards, rails = all.filter((b) => b.to), pops = all.filter((b) => !b.to && b.stay && b.back); assert(rails.length === 1 && pops.length === 2); S.setLevel(sandbox);
  for (const b of all) for (let k = 0; k <= 1; k += 0.05) for (const side of [-0.5, 0, 0.5]) for (const up of [0.1, 1, b.h]) {
    const at = b.at.map((x, i) => x + ((b.to?.[i] ?? x) - x) * k); at[0] += side * b.w; assert(!S.blocked([at[0], 0.05, at[2]], b.h), `a board stands in something at ${at}`); assert(Math.abs(S.rayWorld([at[0], up, at[2]], [0, -1, 0]) - up) < 0.01, 'no floor');
    for (const q of [...sandbox.dummies, ...sandbox.items.map((i) => i.p), ...sandbox.pads.map((i) => i.p), ...sandbox.spawns, ...sandbox.crates.map((c) => c.p), ...sandbox.vehicles.map((v) => v.p)]) assert(Math.hypot(q[0] - at[0], q[2] - at[2]) > 1, `a board is on top of something at ${q}`);
  }
  const g = arena(level, { level: 'sandbox' }); g.join('Ann'); g.run(2); assert.equal(g.boards().length, 3); const ids = g.boards().map((p) => p.id), h = g.again(); h.run(1); assert.deepEqual(h.boards().map((p) => p.id), ids, 'new code finds them as they were');
  const rows = h.said.findLast((m) => m.t === 's').ps; for (const id of ids) assert.equal(rows.find((r) => r[0] === id).length, 10); for (const l of S.allLevels(level)) assert.equal(!!l.boards, l.id === 'sandbox');
}
console.log('boards ok');
