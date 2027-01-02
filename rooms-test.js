// Rooms: private rooms by link, matchmaking that fills before it opens, and nothing crossing between rooms.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const here = import.meta.dirname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-rooms-')), PORT = +(process.env.TEST_PORT ?? 3913);
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(20); } throw new Error(`timed out: ${what}`); };
const open = [];
async function client({ room = null, watch = false, name = 'P', key = randomUUID() } = {}) {
  const c = { key, log: [], ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) };
  open.push(c.ws); c.ws.on('error', () => {});
  c.ws.on('message', (d) => { const m = JSON.parse(d); c.log.push(m); c[m.t] = m; });
  await until(() => c.ws.readyState === 1, 'connection');
  c.say({ t: 'join', name, key, room, watch }); await until(() => c.hi || c.full, 'answered');
  c.room = c.hi?.room;
  c.names = () => (c.who?.ps.filter((p) => !p.bot).map((p) => p.name) || []).sort();
  return c;
}
const boot = async (room = '') => (await (await fetch(`http://127.0.0.1:${PORT}/boot?room=${room}`)).json()).level;
let srv;
const run = async (env) => {
  fs.rmSync(path.join(dir, '.hot'), { recursive: true, force: true });
  srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 0, ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((r) => srv.stdout.once('data', r));
};
const stop = async () => { for (const w of open.splice(0)) w.terminate(); srv.kill(); await wait(400); };

try {
  await run({ FILL: 5 });
  // the page is served at a room's link, and the menu has its levels before any room exists
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/r/abcd1234`)).status, 200);
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/r/../server.js`)).status, 404);
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/none.js`)).headers.get('cache-control'), 'no-store', 'no cache keeps a 404');
  assert((await boot()).menu.length > 1);
  const a = await client({ room: 'friends1', name: 'Ann' }), b = await client({ room: 'friends1', name: 'Bob' });
  const c = await client({ name: 'Cat' }), d = await client({ name: 'Dan' });
  assert.equal(a.room, 'friends1'); assert.equal(b.room, 'friends1');
  assert.equal(c.room, d.room); assert.notEqual(c.room, 'friends1', 'matchmaking never uses a private room');
  await until(() => a.names().join() === 'Ann,Bob' && c.names().join() === 'Cat,Dan', 'each room lists its own');
  await until(() => a.who.ps.length === 5 && c.who.ps.length === 5, 'bots fill each room to five');
  console.log('private join by link ok');

  // isolation: settings, levels, shots and scores stay in their room
  c.log = []; d.log = [];
  a.say({ t: 'bots', n: 0 }); a.say({ t: 'choose', id: 'foundry' });
  await until(() => b.bots && b.next, 'told in the same room'); await until(() => b.start, 'new level', 9000);
  a.say({ t: 'fire', w: 'rocket', d: [0, -1, 0] }); await until(() => b.rocket, 'shot seen in the room'); await wait(1500);
  assert(!c.log.some((m) => ['bots', 'next', 'level', 'start'].includes(m.t)), 'nothing crossed');
  assert(!c.log.some((m) => m.t === 'rocket' && m.by === a.hi.id && m.p[0] === b.rocket.p[0] && m.p[2] === b.rocket.p[2]), 'no shot crossed');
  assert.equal((await boot('friends1')).id, 'foundry'); assert.equal((await boot(c.room)).id, c.hi.level.id);
  assert(c.who.ps.filter((p) => p.bot).length === 3 && b.who.ps.every((p) => !p.bot), 'bot settings are per room');
  assert.equal(c.s.ps.length, 5); assert.equal(b.s.ps.length, 2);
  console.log('room isolation ok');
  // a hit and a frag stay in their room: Bob stands where Ann is, and Ann fires at her own feet
  c.say({ t: 'bots', n: 0 }); await until(() => c.s.ps.length === 2 && c.s.ps.every((p) => p[6] > 0), 'no bots next door, and nobody waiting to respawn'); await wait(300);
  const score = (x) => JSON.stringify(x.s.ps.map((p) => [p[0], p[6], p[7], p[8]])); // id, health, frags, deaths
  const before = score(c); c.log = []; d.log = []; b.log = [];
  const bobDied = () => b.log.some((m) => m.t === 'kill' && m.who === b.hi.id);
  for (let i = 0; i < 12 && !bobDied(); i++) {
    b.say({ t: 'm', p: a.spawn.p, v: [0, 0, 0], yaw: 0, pitch: 0, e: b.spawn.e }); await wait(150);
    a.say({ t: 'fire', w: 'rocket', d: [0, -1, 0] }); await wait(850);
  }
  assert(bobDied() && a.log.some((m) => m.t === 'hit'), 'the hit and the frag happened in the room');
  await until(() => b.s.ps.some((p) => p[0] === a.hi.id && p[7] > 0), 'Ann scored'); await wait(200);
  assert(!c.log.concat(d.log).some((m) => ['hit', 'ouch', 'kill', 'over'].includes(m.t)), 'no hit or frag crossed');
  assert.equal(score(c), before, 'health and score next door are unchanged');
  console.log('hit and score isolation ok');

  // the big screen: the busiest public room unless a room is named
  const w = await client({ watch: true }), wp = await client({ watch: true, room: 'friends1' });
  assert.equal(w.room, c.room); assert.equal(wp.room, 'friends1'); await until(() => wp.names().join() === 'Ann,Bob', 'watching the private room');
  console.log('watching ok');
  await stop();

  // matchmaking fills a public room before it opens another, and fills the fuller one first
  await run({ MAX_ROOMS: 4, ROOM_IDLE: 500 });
  const many = [];
  for (let i = 0; i < 24; i++) many.push(await client({ name: `p${i}` }));
  assert.equal(new Set(many.map((x) => x.room)).size, 1, '24 players share one room');
  const extra = await client({ name: 'extra' });
  assert.notEqual(extra.room, many[0].room, 'the 25th opens a second room');
  const again = await client({ name: 'extra2' });
  assert.equal(again.room, extra.room, 'the next joins it');
  many[0].ws.close(); await wait(10500);
  assert.equal((await client({ name: 'late' })).room, many[1].room, 'a freed place in the fuller room is filled first');
  const back = await client({ name: 'p1', key: many[1].key }); assert.equal(back.hi.id, many[1].hi.id, 'a known player gets their place');
  console.log('matchmaking ok');

  // private rooms cannot take the places kept for the public game, and empty ones are removed
  await stop(); await run({ MAX_ROOMS: 3, ROOM_IDLE: 500 });
  const one = await client({ room: 'private1' }); assert.equal(one.room, 'private1');
  assert((await client({ room: 'private2' })).full, 'past the limit');
  assert((await client({ name: 'pub' })).room, 'the public game still has room');
  one.say({ t: 'choose', id: 'pocket' }); await until(() => one.start, 'changed'); one.ws.close();
  await wait(12000);
  assert.notEqual((await boot('private1')).id, 'pocket', 'the empty room is gone');
  assert.equal((await client({ room: 'private2' })).room, 'private2');
  console.log('limits and cleanup ok\nall rooms ok');
} finally { await stop(); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
