// Private rooms with a 4-letter code: how a code is chosen, that it never is one in use, and that old, longer links still work.
// `node test-room-codes.js`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { CODES, LETTERS, roomCodes } from './room-codes.js';
import { codeIn, pathOf, roomIn, inCapitals } from './public/rooms.js';

{ // which codes there are
  assert.equal(LETTERS, 'abcdefghjklmnpqrstuvwxyz'); assert.equal(CODES, 331776);
  const next = roomCodes(() => false), all = Array.from({ length: 10000 }, next);
  assert(all.every((c) => /^[a-hj-np-z]{4}$/.test(c)), 'four letters, no I and no O');
  assert.equal(new Set(all).size, 10000, 'none handed out twice');
  for (let i = 0; i < 4; i++) assert.equal(new Set(all.map((c) => c[i])).size, 24, 'every letter in every place');
}
{ // never one that a room has, or that was just handed out
  const order = ['aaaa', 'bbbb', 'aaaa', 'bbbb', 'cccc', 'aaaa', 'cccc', 'bbbb', 'dddd', 'aaaa'], held = new Set(['aaaa']);
  const next = roomCodes((c) => held.has(c), { remember: 2, pick: () => order.shift() });
  assert.deepEqual([next(), next(), next()], ['bbbb', 'cccc', 'dddd']);
  held.clear(); assert.equal(next(), 'aaaa', 'free again once the room is gone');
}
{ // what the page makes of an address and of what somebody types
  assert.equal(pathOf('kxmp'), '/r/KXMP'); assert.equal(pathOf('3f9a0c7be1'), '/r/3f9a0c7be1'); assert.equal(pathOf(null), '/');
  for (const p of ['/r/KXMP', '/r/kxmp', '/r/Kxmp/']) assert.equal(roomIn(p), 'kxmp');
  assert.equal(roomIn('/r/3f9a0c7be1'), '3f9a0c7be1'); assert.equal(roomIn('/'), null); assert.equal(roomIn('/r/abc'), null);
  assert.equal(inCapitals('kxmp'), 'KXMP'); assert.equal(inCapitals('3f9a0c7be1'), '3f9a0c7be1');
  for (const t of ['kxmp', ' KXMP ', 'k x m p', 'KX-MP', 'https://dev.arena.us.org/r/KXMP', 'dev.arena.us.org/r/kxmp?watch']) assert.equal(codeIn(t), 'kxmp', t);
  assert.equal(codeIn('3F9A0C7BE1'), '3f9a0c7be1'); for (const t of ['', 'abc', 'a/b/c/d', 'https://dev.arena.us.org/']) assert.equal(codeIn(t), null, t);
}

const here = import.meta.dirname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-codes-')), PORT = +(process.env.TEST_PORT ?? 3917), site = `http://127.0.0.1:${PORT}`;
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { try { const x = await f(); if (x) return x; } catch { /* not yet */ } await wait(20); } throw new Error(`timed out: ${what}`); };
const open = [];
async function client(room, name) {
  const c = { ws: new WebSocket(`ws://127.0.0.1:${PORT}`) }; open.push(c.ws); c.ws.on('error', () => {});
  c.ws.on('message', (d) => { const m = JSON.parse(d); c[m.t] = m; });
  await until(() => c.ws.readyState === 1, 'connection');
  c.ws.send(JSON.stringify({ t: 'join', name, key: randomUUID(), room })); await until(() => c.hi || c.full, 'answered');
  c.names = () => (c.who?.ps.filter((p) => !p.bot).map((p) => p.name) || []).sort().join();
  return c;
}
const json = async (p) => (await fetch(site + p)).json(), make = async () => (await json('/room')).code;
const srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 0, ARENA_TTS: '/dev/null/none', SUPERVISED: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
try {
  await until(() => fetch(`${site}/health`), 'server up', 60000); // building the levels alone takes over 8 s on a busy box
  const pub = await client(null, 'Pub'), code = await make(); assert.match(code, /^[a-hj-np-z]{4}$/);
  assert.equal(pub.hi.room.length, 8, 'a public room never has a short code');
  const ann = await client(code, 'Ann'), bob = await client(code.toUpperCase(), 'Bob');
  assert.equal(ann.hi.room, code); assert.equal(bob.hi.room, code, 'capitals or not, it is the same room');
  await until(() => ann.names() === 'Ann,Bob' && bob.names() === 'Ann,Bob', 'they play together');
  assert.equal((await client(null, 'Pub2')).hi.room, pub.hi.room, 'matchmaking never uses the private room');
  assert.equal(pub.names(), 'Pub,Pub2');
  const more = await Promise.all(Array.from({ length: 200 }, make));
  assert(!more.includes(code) && new Set(more).size === 200, 'a new room never gets a code that is in use or was just handed out');
  const cat = await client(more[0], 'Cat'); await until(() => cat.names() === 'Cat', 'she is alone in hers');
  for (const p of [`/r/${code}`, `/r/${code.toUpperCase()}`, '/r/3f9a0c7be1']) assert.equal((await fetch(site + p)).status, 200, p);
  for (const p of ['/r/abc', '/r/../server.js', '/r/ab-d']) assert.equal((await fetch(site + p)).status, 404, p);
  const old = await client('3f9a0c7be1', 'Dan'), old2 = await client('3f9a0c7be1', 'Eve');
  await until(() => old.names() === 'Dan,Eve' && old2.names() === 'Dan,Eve', 'an old, long link still opens one room');
  ann.ws.send(JSON.stringify({ t: 'choose', id: 'pocket' })); await until(() => ann.start, 'another level');
  assert.equal((await json(`/boot?room=${code.toUpperCase()}`)).level.id, 'pocket', 'the page is told of the right room, capitals or not');
  console.log(`room codes ok: ${CODES} codes`);
} finally { for (const w of open) w.terminate(); srv.kill(); await wait(300); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
