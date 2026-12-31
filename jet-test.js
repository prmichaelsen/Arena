// The jetpack, overdrive and speed power-ups: flying, running, which levels have them, and two
// players over the network on a level that exists only in this test.
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';

// Power-ups lie only where the originator has asked for them: on Sunder, speed near its Yard
// shotgun, the jetpack on top of the orange pyramid and Overdrive on the crane cab;
// on Vantage, jetpacks and speed on the side walkways and Overdrive on the centre tower.
const WITH_POWERS = { sandbox: ['haste', 'jetpack', 'speed'], sunder: ['speed', 'jetpack', 'haste'], vantage: ['jetpack', 'jetpack', 'speed', 'speed', 'haste'] };
for (const l of S.allLevels(level)) assert.deepEqual(l.items.filter((it) => it.power).map((it) => it.power), WITH_POWERS[l.id] || [], `power-ups on ${l.name}`);
{
  const s = S.allLevels(level).find((l) => l.id === 'sunder'), at = s.items.find((it) => it.power === 'speed').p;
  assert(s.items.some((it) => it.gun === 'shotgun' && Math.hypot(it.p[0] - at[0], it.p[2] - at[2]) < 10), 'speed is near a shotgun');
}

const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, hold = { ...idle, jump: true };
const floor = { min: [-200, -1, -200], max: [200, 0, 200], c: 0 };
const flat = { ...level, boxes: [floor], pads: [], items: [], spawns: [[0, 0, 0]] };
S.checkLevel(flat); S.setLevel(flat);
assert.throws(() => S.checkLevel({ ...flat, items: [{ p: [0, 0, 0], wait: 1, power: 'wings' }] }), /item 0/);
const run = (e, input, sec) => { for (let i = 0; i < Math.round(sec / DT); i++) S.move(e, input, DT); return e; };
const body = (extra) => run({ p: [0, 0.01, 0], v: [0, 0, 0], ground: false, ...extra }, idle, 0.2);
{
  const e = body({ jet: true });
  run(e, hold, S.JET_BURN / 2); assert(e.p[1] > 8 && e.thrust, `did not fly: ${e.p}`);
  assert(Math.abs(e.fuel - 0.5) < 0.03, `half a tank left after half the burn time: ${e.fuel}`);
  run(e, { ...hold, f: 1 }, 0.5); assert(e.v[2] < -12, `no steering in the air: ${e.v}`);
  run(e, { ...hold, f: -1 }, 0.6); assert(e.v[2] > 5, `cannot turn back in the air: ${e.v}`);
  run(e, hold, S.JET_BURN / 2); assert(!e.thrust, 'flew on an empty tank');
  run(e, hold, 6); assert(e.ground && e.fuel === 1 && !e.thrust, `holding on after running dry must not sputter: ${e.p} ${e.fuel}`);
  run(e, idle, 0.1); run(e, hold, 0.2); assert(e.thrust && !e.ground, 'pressing again flies again');
}
for (const [haste, want] of [[false, 0.5], [true, 1]]) { // three seconds of refilling
  const e = body({ jet: true, haste, fuel: 0 }); e.fuel = 0; run(e, idle, S.JET_FILL / 2);
  assert(Math.abs(e.fuel - want) < 0.02, `refill with overdrive ${haste}: ${e.fuel}`);
}
{
  const e = body({}); let top = 0; for (let i = 0; i < 2 / DT; i++) { S.move(e, i ? idle : hold, DT); top = Math.max(top, e.p[1]); }
  assert(!e.thrust && Math.abs(top - S.JUMP ** 2 / 2 / S.GRAVITY) < 0.5, `without a jetpack it is still a jump: ${top}`);
}
console.log('jetpack flying and refilling ok');
{ // speed: that many times faster on the ground, the same jump, and no extra pull on a jump pad's throw
  const ran = (extra) => { const e = run(body(extra), { ...idle, f: 1 }, 2); return Math.hypot(e.v[0], e.v[2]); };
  assert(Math.abs(ran({}) - S.SPEED) < 0.2 && Math.abs(ran({ swift: true }) - S.SPEED * S.SPEED_BOOST) < 0.3, `running: ${ran({})} and ${ran({ swift: true })}`);
  const thrown = (swift) => { const e = body({ swift }); Object.assign(e, { ground: false, flung: true, v: [0, 12, -8] }); e.p[1] = 3; return run(e, { ...idle, f: 1 }, 0.5).p; };
  assert.deepEqual(thrown(true), thrown(false), 'a throw lands in the same place');
}
console.log('speed running ok');
{ // bots cannot fly and do not steer at speed, so they leave both; overdrive they may take
  const st = { bots: 1 }, game = sim.create(st, { ...flat, items: [{ p: [50, 0, 50], power: 'jetpack', wait: 1000 }, { p: [-50, 0, -50], power: 'haste', wait: 1000 }, { p: [50, 0, -50], power: 'speed', wait: 1000 }] }, { send() {}, cast() {} });
  for (let i = 0; i < 30; i++) game.tick(1 / 60, Date.now());
  const [bot] = Object.values(st.players);
  for (const p of [[50, 0, 50], [-50, 0, -50], [50, 0, -50]]) { Object.assign(bot, { p: [...p], v: [0, 0, 0], ai: {} }); game.tick(1 / 60, Date.now()); }
  assert(!bot.has.jetpack && !bot.has.speed && bot.has.haste > Date.now(), `bot pickups: ${JSON.stringify(bot.has)}`);
  S.setLevel(flat);
}

// ---- two players against a real server ----
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-jet-')), PORT = +(process.env.TEST_PORT ?? 3913);
for (const f of fs.readdirSync(import.meta.dirname)) if (f !== 'node_modules' && f !== '.hot') fs.cpSync(path.join(import.meta.dirname, f), path.join(dir, f), { recursive: true, dereference: f === 'assets' });
fs.symlinkSync(fs.realpathSync(path.join(import.meta.dirname, 'node_modules')), path.join(dir, 'node_modules'));
const src = fs.readFileSync(path.join(dir, 'level.js'), 'utf8');
assert(src.includes('export default {'));
fs.writeFileSync(path.join(dir, 'level.js'), src.replace('export default {', 'const real = {') + `
export default { id: 'powertest', name: 'Power test', about: '', weapons, rules, sky,
  boxes: [{ min: [-30, -1, -30], max: [30, 0, 30], c: 0x2a3350 }], pads: [], spawns: [[0, 0, 20], [0, 0, -20]],
  items: [{ p: [-10, 0, 0], power: 'jetpack', wait: 20000 }, { p: [10, 0, 0], power: 'haste', wait: 20000 }, { p: [0, 0, -10], power: 'speed', wait: 20000 }] };
`);
const srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 0, ARENA_TTS: '/dev/null/none' }, stdio: ['ignore', 'pipe', 'inherit'] }); // no paid clips
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(10); } throw new Error(`timed out: ${what}`); };
async function client(name) {
  const c = { log: [], ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) };
  c.ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 's') c.snap = m; else c.log.push(m); if (m.t === 'hi') c.id = m.id; if (m.t === 'spawn') { c.e = m.e; c.p = m.p; } });
  await new Promise((r, no) => { c.ws.on('open', r); c.ws.on('error', no); });
  c.say({ t: 'join', name, key: randomUUID() });
  await until(() => c.id && c.p, `${name} joined`);
  c.go = (p, extra) => { c.p = p; c.say({ t: 'm', e: c.e, p, v: [0, 0, 0], yaw: 0, pitch: 0, ...extra }); };
  return c;
}
try {
  await new Promise((r) => srv.stdout.once('data', r));
  const a = await client('Ann'), b = await client('Bob');
  const seen = (by, who) => { const row = by.snap?.ps.find((p) => p[0] === who.id); return row && { hp: row[6], pw: row.at(-1) }; };
  const shots = (who) => b.log.filter((m) => (m.t === 'rocket' && m.by === who.id)).length;
  const twice = async (who, gap) => { const n = shots(who); who.say({ t: 'fire', w: 'rocket', d: [0, 1, 0] }); await wait(gap); who.say({ t: 'fire', w: 'rocket', d: [0, 1, 0] }); await wait(150); return shots(who) - n; };
  assert.equal(await twice(a, 500), 1, 'a rocket reloads for 0.8 s');
  await wait(900);
  a.go([-10, 0, 0]);
  await until(() => seen(b, a)?.pw[0] > 28000, 'Bob sees that Ann has the jetpack');
  a.go([-10, 4, 0], { j: 1 });
  await until(() => seen(b, a).pw[2] === 1, 'Bob sees Ann flying');
  b.go([-10, 0, 2], { j: 1 }); await wait(150);
  assert.deepEqual(seen(a, b).pw, [0, 0, 0, 0], 'no jetpack, no flames, and it is not there to take twice');
  a.go([10, 0, 0]);
  await until(() => seen(b, a).pw[1] > 23000, 'Bob sees that Ann has overdrive');
  assert.equal(seen(b, a).pw[2], 0, 'flames stop with the thrust');
  assert.equal(await twice(a, 500), 2, 'with overdrive it reloads in half the time');
  a.go([0, 0, -10]);
  await until(() => seen(b, a).pw[3] > 38000, 'Bob sees that Ann has speed');
  const before = seen(b, a).pw;
  a.say({ t: 'pause', on: true }); await wait(1000); a.say({ t: 'pause', on: false }); await wait(150);
  assert(before[1] - seen(b, a).pw[1] < 500 && before[3] - seen(b, a).pw[3] < 500, 'pausing does not use it up');
  b.go([0, 0, 12]); a.go([0, 0, 0]); await wait(200);
  for (let i = 0; i < 2; i++) { b.say({ t: 'fire', w: 'rail', d: [0, -0.04, -1] }); await wait(1600); }
  await until(() => a.log.some((m) => m.t === 'kill' && m.who === a.id), 'Ann is fragged');
  await until(() => seen(b, a).pw[0] === 0 && seen(b, a).pw[1] === 0 && seen(b, a).pw[3] === 0, 'dying loses them all');
  b.go([0, 0, -10]);
  await wait(200); assert.equal(seen(a, b).pw[3], 0, 'the speed pickup is not back for 20 s');
  console.log('jetpack, overdrive and speed over the network ok');
  a.ws.close(); b.ws.close();
} finally { const gone = new Promise((r) => srv.once('exit', r)); srv.kill(); await gone; fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
