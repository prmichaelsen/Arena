// @scry.entry
// id: code.arena-test-creatures~46f2d178
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "test"]
// summary: >
//   Test of ArenaCraft's creatures: their files, a body of each size at gaps, roofs and steps, all twelve guns on all four stages, the Sandbox's pen, that nothing that
//   counts people counts them, and that the feet of their walk stand still. `cost` prints the server's time a step with 24. Also: test-creatures.js.
// rationale: >
//   A creature is an entry in the list of players, so any code that loops over that list can break it or be broken by it.
// applies: >
//   changing a creature, a gun's hit test, move() or what is done with everybody in st.players
// seeded_questions:
//   - "How are the creatures tested in ArenaCraft?"
//   - "what do 24 creatures cost the server a step"
// @scry.entry.end
// The creatures (creatures.js, public/creature-*.js): their files, their bodies against walls, every gun on every stage, the Sandbox's pen, what they are left out of,
// and how their legs move. `node test-creatures.js`, 10 s. `node test-creatures.js cost`: the server's processor time a step with 24 of them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import level from './level.js';
import * as S from './public/shared.js';
import { checkLevel, create } from './sim.js';
import { KINDS, checkKinds, checkPens } from './public/creature-kinds.js';
import { GROUNDED, PHASES, footAt, gait, without } from './public/creature-gait.js';
import { readModel } from './public/creature-look.js';

let seed = +(process.env.SEED ?? 7); Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sandbox = S.allLevels(level).find((l) => l.id === 'sandbox'), stages = Object.keys(KINDS), DT = 1 / 60, ALL = sandbox.pens.flatMap((p) => p.kinds).length;
let now = 1e12; Date.now = () => now;
function arena(st, lev = level) {
  const said = [], sim = create(st, lev, { cast: (m) => said.push(structuredClone(m)), send: (to, m) => said.push({ to, ...m }) });
  const g = { st, sim, said, run(s, each) { for (let i = 0; i < Math.round(s * 60); i++) { now += 1000 / 60; sim.tick(DT, now); each?.(); } return g; }, join(name) { const { id } = sim.join(name, name); sim.enter(id, false); return st.players[id]; },
    all: () => Object.values(st.players), beasts: () => Object.values(st.players).filter((p) => p.beast), of: (k) => Object.values(st.players).find((p) => p.beast === k) };
  return g;
}

{ // a stage's file: the four are good, a missing or senseless number is not
  checkLevel(level); assert.deepEqual(stages, ['larva', 'small', 'sprinter', 'crab']);
  const bad = (change, why) => { const k = structuredClone(KINDS); change(k.small); assert.throws(() => checkKinds(k), why); };
  for (const key of ['name', 'hp', 'run', 'stroll', 'push', 'bite', 'leap', 'body', 'shot', 'grows', 'model']) bad((k) => { delete k[key]; }, /creature small/);
  for (const [path, v] of [['hp', 0], ['hp', NaN], ['run', -1], ['stroll', 99], ['push', 2], ['push', '1'], ['bite.damage', 0], ['bite.every', 5], ['bite.raise', 9999], ['bite.reach', 0], ['leap.far', 0], ['leap.every', undefined], ['body.half', 0], ['body.tall', Infinity], ['shot.half', -1], ['shot.tall', null], ['shot.head', undefined], ['shot.head.r', 0], ['shot.head.up', 9], ['grows.into', 'small'], ['grows.into', 'moth'], ['grows.after', 0], ['model.file', '../x'], ['model.scale', 0], ['model.without', 'eye']]) bad((k) => { const keys = path.split('.'), last = keys.pop(); keys.reduce((o, x) => o[x], k)[last] = v; }, /creature small/);
  for (const change of [(k) => { k.sprint.run = 5; }, (k) => { k.sprint.near = 13; }, (k) => { delete k.sprint.lasts; }, (k) => { k.sprint = null; }, (k) => { k.bite.coming.from = 3; }, (k) => { k.bite.coming.over = 7; }, (k) => { k.bite.coming = null; }]) { const k = structuredClone(KINDS); change(k.crab); assert.throws(() => checkKinds(k), /creature crab: (sprint|bite.coming)/); }
  assert.deepEqual(stages.filter((k) => KINDS[k].sprint || KINDS[k].bite.coming), ['crab'], 'only the crab sprints in bursts and strikes on the way');
  checkKinds({ ...KINDS, pupa: { ...KINDS.larva, name: 'Pupa', run: 0, stroll: 0, bite: null, leap: null, grows: null } }); // one that lies still
  for (const pens of [[{ min: [0, 0, 0], max: [1, 0, 1], kinds: ['larva'] }], [{ ...sandbox.pens[0], kinds: ['moth'] }], [{ ...sandbox.pens[0], min: [-90, 0, 35] }], {}]) assert.throws(() => checkPens({ ...sandbox, pens }), /pen/);
  for (const l of S.allLevels(level)) assert.equal(!!l.pens, l.id === 'sandbox', `pens on ${l.name}`);
}

{ // a body of each size goes through a gap it fits, and stops at one it does not: between walls, under a roof and up a step
  const B = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 }), floor = B(-30, -1, -60, 30, 0, 60), plain = (...boxes) => S.setLevel({ ...level, levels: undefined, boxes: [floor, ...boxes], pads: [], items: [], crates: [], belts: [], vehicles: [], rules: { ...level.rules, landAssist: true } });
  const walk = (body, yaw = 0, from = [0, 0.01, 12]) => { const e = { p: [...from], v: [0, 0, 0], ground: false, unaided: true, ...body }; let high = 0; for (let i = 0; i < 60 * 3; i++) { S.move(e, { f: 1, s: 0, jump: false, yaw }, DT); high = Math.max(high, e.p[1]); } return { z: e.p[2], x: e.p[0], high, y: e.p[1] }; };
  const all = { ...Object.fromEntries(stages.map((k) => [k, KINDS[k].body])), person: { half: undefined, tall: undefined } };
  for (const [k, body] of Object.entries(all)) {
    const half = body.half ?? S.HALF, tall = body.tall ?? S.HEIGHT, gap = (d) => [B(-20, 0, -2, -half - d, 12, 2), B(half + d, 0, -2, 20, 12, 2)];
    plain(...gap(0.03)); assert(walk(body).z < -10, `${k} does not get through a gap ${2 * half + 0.06} m wide`);
    plain(...gap(-0.03)); let at = walk(body); assert(at.z > 2 + half - 0.01 && at.z < 2 + half + 0.1, `${k} goes into a gap ${2 * half - 0.06} m wide, to ${at.z}`);
    plain(B(-20, tall + 0.03, -2, 20, tall + 2, 2)); assert(walk(body).z < -10, `${k} does not fit under a roof ${tall + 0.03} m up`);
    plain(B(-20, tall - 0.05, -2, 20, tall + 2, 2)); at = walk(body); assert(at.z > 2 + half - 0.01, `${k} fits under a roof ${tall - 0.05} m up`);
    plain(B(-20, 0, -60, 20, 0.95, 2)); at = walk(body); assert(at.z < -5 && Math.abs(at.y - 0.95) < 0.02, `${k} walks up a step of 0.95 m: ${at.y}`);
    plain(B(-20, 0, -60, 20, 1.2, 2)); at = walk(body); assert(at.z > 2 + half - 0.01, `${k} walks up a step of 1.2 m`);
    // a step under the edge of its body, where its middle is beside it; and a post far from its middle
    plain(B(half - 0.1, 0, -60, 20, 0.5, 2)); at = walk(body); assert(Math.abs(at.y - 0.5) < 0.02, `${k} stands on what is under its edge: ${at.y}`);
    plain(B(half - 0.1, 0, -2, half + 0.1, 12, -1.8)); at = walk(body); assert(at.z > -1.9 + half, `${k} goes through a post at its edge: ${at.z}`);
    plain(B(half + 0.1, 0, -2, half + 0.3, 12, -1.8)); assert(walk(body).z < -10, `${k} meets a post beside it`);
  }
  // wherever a wide body stands it finds the same boxes as by looking at every one
  S.setLevel(S.allLevels(level).find((l) => l.id === 'sunder')); const { min, max } = S.bounds; let met = 0;
  for (let i = 0; i < 20000; i++) { const p = [0, 1, 2].map((a) => min[a] - 3 + Math.random() * (max[a] - min[a] + 6)), { half, tall } = KINDS.crab.body, meets = (b) => [0, 2].every((a) => p[a] + half > b.min[a] && p[a] - half < b.max[a]) && p[1] + tall > b.min[1] && p[1] < b.max[1], is = [...S.boxes, ...S.crates].some(meets); met += is; assert.equal(S.blocked(p, tall, half), is, `a crab at ${p}`); }
  assert(met > 2000);
}

{ // the Sandbox's pen: one of each, each walks and rests inside the line, hurts nobody, and is no fighter
  const g = arena({ level: 'sandbox' }), me = g.join('Ann'); g.run(1); const all = g.beasts().filter((p) => p.pen[0] === '0'), pen = sandbox.pens[0];
  assert.deepEqual(all.map((p) => p.beast), pen.kinds); assert.deepEqual([...pen.kinds].sort(), [...stages].sort(), 'the Sandbox has every stage');
  const went = {}, stood = {}; me.p = [-62, 0.01, 47];
  g.run(120, () => { for (const p of all) { const v = Math.hypot(p.v[0], p.v[2]); went[p.beast] = (went[p.beast] ?? 0) + v * DT; if (v < 0.1) stood[p.beast] = (stood[p.beast] ?? 0) + DT; assert([0, 2].every((a) => p.p[a] > pen.min[a] - 1 && p.p[a] < pen.max[a] + 1) && p.p[1] < 0.1, `${p.beast} is at ${p.p}`); } });
  for (const k of stages) assert(went[k] > 60 && stood[k] > 8, `${k} went ${went[k]} m and stood ${stood[k]} s`);
  assert.equal(me.hp, 100); assert(!me.dead); assert.equal(g.beasts().length, ALL);
  const who = g.said.findLast((m) => m.t === 'who').ps, rows = g.said.findLast((m) => m.t === 's').ps;
  for (const p of all) { const w = who.find((x) => x.id === p.id), r = rows.find((x) => x[0] === p.id); assert(w.beast === p.beast && !w.bot && w.side === undefined && w.pen, 'who'); assert(r.length === 10 && r[6] === KINDS[p.beast].hp, 'its row'); }
  // killed, it is back at its walk; and a new version of the game finds it as it was
  for (const p of all) { const n = g.said.length; p.hp = 1; g.sim.message(me.id, { t: 'x' }); const [x, , z] = p.p; me.p = [x + KINDS[p.beast].shot.half + 1.5, 0.01, z]; me.ready = 0; const d = [x - me.p[0], KINDS[p.beast].shot.tall / 2 - S.EYE, 0], l = Math.hypot(...d); g.sim.message(me.id, { t: 'fire', w: 'rail', d: d.map((v) => v / l) });
    assert(p.dead, `${p.beast} is dead`); const gone = g.said.slice(n).filter((m) => m.t === 'slain'); assert.equal(gone.length, 1); assert(gone[0].who === p.id && gone[0].by === me.id); g.run(0.2); assert.equal(g.said.findLast((m) => m.t === 's').ps.find((r) => r[0] === p.id)[9], 1); g.run(3.2); assert(!p.dead && p.hp === KINDS[p.beast].hp && g.beasts().length === ALL, `${p.beast} is back`); }
  assert.equal(me.frags, 0, 'no frags for creatures'); assert(!g.said.some((m) => m.t === 'kill')); assert.equal(me.hp, 100);
  const st = JSON.parse(JSON.stringify(g.st)), h = arena(st); h.run(1); assert.deepEqual(h.beasts().filter((p) => p.pen[0] === '0').map((p) => p.id), all.map((p) => p.id));
  now += 2000; h.sim.message(me.id, { t: 'choose', id: 'foundry' }); h.run(6); assert.equal(h.st.level, 'foundry'); assert.equal(h.beasts().length, 0, 'none on another level');
}

{ // every gun hurts every stage, in the Sandbox; a shot at the head counts double; the heavier, the less it is thrown
  const g = arena({ level: 'sandbox' }), me = g.join('Ann'); g.run(1); const guns = Object.keys(S.WEAPONS); let fired = 0; assert.equal(guns.length, 12);
  const far = { larva: [-50, 35], small: [-76, 59], sprinter: [-76, 35], crab: [-52, 58] };
  const still = (p, at) => { Object.assign(p, { p: [at[0], 0.001, at[1]], v: [0, 0, 0], ground: true, yaw: Math.PI / 2, hist: [], slow: null }); p.ai = { rest: now + 1e6 }; if (p.dead) p.respawn = 0; };
  const away = (but) => { for (const p of g.beasts()) if (p !== but) still(p, far[p.beast]); };
  const shoot = (p, w, off, up) => { Object.assign(me, { p: [p.p[0] + off, 0.01, p.p[2]], v: [0, 0, 0], dash: null, ready: 0, cool: {}, bars: {}, volley: {}, hist: [], hp: 100, dead: false }); if (S.WEAPONS[w].ammo) me.ammo[w] = 9; const d = [-off, up - S.EYE, 0], l = Math.hypot(...d); g.sim.message(me.id, { t: 'fire', w, d: d.map((v) => v / l) }); };
  for (const k of stages) for (const w of guns) {
    const p = g.of(k); g.run(0.1); if (p.dead) g.run(3.5); away(p); still(p, [-63, 47]); const hp = p.hp = KINDS[k].hp, n = g.said.length; g.run(0.05); still(p, [-63, 47]);
    shoot(p, w, KINDS[k].shot.half + 4, KINDS[k].shot.tall / 2); g.run(w === 'grenade' ? 1.5 : 0.6); fired++;
    assert(p.hp < hp, `${S.WEAPONS[w].name} does nothing to the ${k}`); assert(g.said.slice(n).some((m) => m.t === 'hit' && m.to === me.id), `${w}: no word of it`);
  }
  const thrown = {};
  for (const k of stages) {
    const p = g.of(k), { head, half } = KINDS[k].shot, { damage, crit = 2 } = S.WEAPONS.rail; g.run(3.5); away(p); still(p, [-63, 47]); g.run(0.05); still(p, [-63, 47]); p.hp = 5000;
    me.ready = 0; me.p = [-63 - head.fore - head.r - 3, 0.01, 47]; const d = [-63 - head.fore - me.p[0], head.up - S.EYE, 0], l = Math.hypot(...d); g.sim.message(me.id, { t: 'fire', w: 'rail', d: d.map((v) => v / l) }); assert.equal(5000 - p.hp, damage * crit, `${k}: a shot at its head`);
    still(p, [-63, 47]); p.hp = 5000; shoot(p, 'rail', half + 4, KINDS[k].shot.tall / 2); assert.equal(5000 - p.hp, damage, `${k}: a shot from behind`); thrown[k] = Math.hypot(...p.v);
    still(p, [-63, 47]); p.hp = 5000; me.ready = 0; me.p = [-63 + 6, 0.01, 47 + half + 0.5]; g.sim.message(me.id, { t: 'fire', w: 'rail', d: [-1, 0, 0] }); assert.equal(p.hp, 5000, `${k}: a shot past its side`);
  }
  for (const k of stages) assert(Math.abs(thrown[k] / thrown.larva - KINDS[k].push / KINDS.larva.push) < 0.02, `${k} is thrown at ${thrown[k]} m/s`);
  console.log(`guns ok: ${fired} shots, ${guns.length} guns at ${stages.length} stages`);
}

{ // whoever counts people does not count them: bots, score, vote, pickups, teams and modes, with and without
  const { creatures } = await import('./creatures.js'), bare = { ...level, levels: level.levels.map((l) => (l.id === 'sandbox' ? { ...l, pens: undefined } : l)) };
  const count = (lev, st, n) => { const g = arena(st, lev); g.join('Ann'); g.join('Bob'); g.run(1); if (n) for (let i = 0; i < n; i++) { const k = stages[i % 4], at = S.spawns[i % S.spawns.length]; creatures(g.st, { all: g.all, add: (name) => (g.st.players[g.st.nextId] = { id: g.st.nextId++, name, bot: true, key: null, frags: 0, deaths: 0, has: {}, ammo: {}, hist: [], ai: {}, epoch: 0, respawn: 0 }), cast() {}, level: () => ({}), slowed: () => 1 }).put(k, at); } g.run(12); return g; };
  for (const [lev, id, n, set] of [[level, 'sandbox', 0, { botsHere: 3 }], [level, 'orbit', 12, {}], [level, 'sunder', 24, { mode: 'teams' }], [level, 'orbit', 6, { bots: 4, mode: 'hill' }]]) {
    const has = count(lev, { level: id, ...structuredClone(set) }, n), not = count(bare, { level: id, ...structuredClone(set) }, 0), bots = (g) => g.all().filter((p) => p.bot && !p.dummy && !p.flyer && !p.wander && !p.beast).length;
    assert(has.beasts().length > 0 && not.beasts().length === 0); assert.equal(bots(has), bots(not), `bots on ${id}`); assert(has.beasts().every((p) => p.team === undefined && !p.frags && p.car === undefined && !Object.keys(p.has ?? {}).length && !Object.keys(p.ammo).length), 'they have a side or took something');
    if (set.mode === 'hill') assert(!has.said.findLast((m) => m.t === 's').gm.pts.some(([i]) => has.st.players[i]?.beast), 'points for a creature');
  }
  { // nobody in the Sandbox but creatures: no host, and no person for server.js either, which closes a room without any
    const g = arena({ level: 'sandbox' }), ann = g.join('Ann'); g.run(1); assert.equal(g.said.findLast((m) => m.t === 'who').host, ann.id); g.sim.away(ann.id); g.run(11); assert.equal(g.said.findLast((m) => m.t === 'who').host, 0); assert.equal(g.beasts().length, ALL);
    assert(/const people = .*!p\.bot && !p\.beast/.test(fs.readFileSync(new URL('./server.js', import.meta.url), 'utf8')), 'server.js counts creatures as people');
  }
  const g = count(level, { level: 'orbit', bots: 0 }, 4), n = g.beasts().length; assert(n > 0); for (const p of g.beasts()) { p.hp = 1; p.p = [0, S.LOST - 5, 0]; } g.run(0.2); assert.equal(g.beasts().length, 0, 'without a pen it is gone for good'); assert.equal(g.said.filter((m) => m.t === 'slain').length, n);
}

{ // the picture: the file has what the code looks for, feet stand still on the ground while they carry the body, and nothing that a stage is drawn without is a wrong name
  for (const k of stages) assert(fs.existsSync(new URL(`./assets/${KINDS[k].model.file}.glb`, import.meta.url)), KINDS[k].model.file);
  const b = fs.readFileSync(new URL('./assets/creature-crab-1.glb', import.meta.url)), { parts, tips, shapes } = readModel(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''));
  const tris = (g) => g.index.count / 3; assert(parts.length === 54 && tris(shapes.near) < 9000 && tris(shapes.far) < 2500, `${parts.length} parts, ${tris(shapes.near)} and ${tris(shapes.far)} triangles`);
  for (const k of stages) for (const x of KINDS[k].model.without ?? []) assert(parts.some((a) => a.name.startsWith(x)), `${k}: no part called ${x}`);
  const off = without(parts, KINDS.larva.model.without); assert(off[parts.findIndex((a) => a.name === 'stinger')] && off[parts.findIndex((a) => a.name === 'arm_blade_L')] && !off[parts.findIndex((a) => a.name === 'tail_6')]);
  const walk = gait(parts, tips), out = new Float32Array(parts.length * 12), root = new THREE.Matrix4(), at = (id) => { const i = parts.findIndex((a) => a.name === id.replace('_', '_blade_')) * 12, t = tips[id]; return [0, 1, 2].map((r) => out[i + r * 4] * t[0] + out[i + r * 4 + 1] * t[1] + out[i + r * 4 + 2] * t[2] + out[i + r * 4 + 3]); };
  assert.equal(walk.legs.length, 4); walk.pose(out, 0, root); const rest = Object.fromEntries(Object.keys(tips).map((id) => [id, at(id)]));
  for (let i = 0; i < PHASES; i++) { walk.pose(out, 0, root, { phase: i / PHASES, go: 1, t: i }); let down = 0; for (const id of Object.keys(tips)) { const late = id === 'leg1_L' || id === 'leg2_R' ? 0 : 0.5, [up, ahead] = footAt(i / PHASES + late), f = at(id); assert(Math.hypot(f[0] - rest[id][0], f[1] - rest[id][1] - up, f[2] - rest[id][2] - ahead) < (up ? 0.08 : 0.02), `${id} at ${i}`); down += f[1] < 0.02; } assert(down >= 2, 'it hops'); }
  assert(GROUNDED >= 0.5); walk.pose(out, 0, root, { dead: 1 }); for (const id of Object.keys(tips)) assert(Math.abs(at(id)[1]) < 0.05, `${id} of a dead one is at ${at(id)}`);
}

if (process.argv[2] === 'cost') { // 24 of them beside eight bots, as on a level with a firefight
  const time = (pens) => { const lev = { ...level, levels: level.levels.map((l) => (l.id === 'sandbox' ? { ...l, pens } : l)) }, g = arena({ level: 'sandbox', botsHere: 8 }, lev); g.join('Ann'); g.run(20); const t0 = process.cpuUsage(); g.run(60); const used = process.cpuUsage(t0); return { ms: (used.user + used.system) / 1000 / 3600, bytes: JSON.stringify(g.said.findLast((m) => m.t === 's')).length, n: g.beasts().length }; };
  const list = Array.from({ length: 24 }, (_, i) => stages[i % 4]); time(undefined);
  for (let i = 0; i < 3; i++) { const a = time(undefined), b = time([{ ...sandbox.pens[0], kinds: list }]); console.log(`${a.ms.toFixed(3)} ms a step without, ${b.ms.toFixed(3)} with ${b.n} creatures; a message ${a.bytes} and ${b.bytes} bytes`); }
}
console.log('creatures ok');
