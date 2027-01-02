// @scry.entry
// id: code.arena-tutorial-room-test~7e78a15f
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:private-rooms", "private-rooms", "topic:testing", "testing"]
// summary: >
//   Starts ArenaCraft's server and checks its tutorial rooms: 20 at once beside the other rooms and not a 21st, the level `training` with no bots and settings
//   that stay as they are, nobody but the first person in one, the same place after a reload, and that no other room can choose the level. Then the
//   menu's buttons on a stand-in for the page. Also: test-tutorial-room.js, turned away, owner, watch a tutorial, /tutorial, server restart.
// applies: >
//   changing server.js's rooms, choose() or the host's settings in sim.js, public/tutorial-room.js or its buttons
// seeded_questions:
//   - "What checks that a tutorial room is for one person?"
//   - "test for choosing the hidden level training"
// @scry.entry.end
// `node test-tutorial-room.js`, on TEST_PORT or 3947
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { MAX_TUTORIALS, isTutorial, notYet, tutorialMenu } from './public/tutorial-room.js';
import { roomIn } from './public/rooms.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(20); } throw new Error(`timed out: ${what}`); };

{ // ---------- the menu ----------
  const ids = {}, $ = (id) => (ids[id] ??= { hidden: false, textContent: '', style: {} }), press = (id, more) => ids[id].onclick({ isTrusted: true, ...more });
  let answer = { code: 'tutorial0123abcd' }, went = []; globalThis.fetch = async (url) => { assert.equal(url, '/tutorial'); return { ok: !!answer, status: 500, json: async () => answer }; };
  const menu = (room) => { const keep = { room }, m = tutorialMenu($, { enter: (to) => went.push(to), keep, release: () => went.push('released') }); return { keep, m }; };
  let { keep, m } = menu(null); assert(!ids.tutorial.hidden && ids.others.hidden, 'in the public game there is only Tutorial'); assert.equal(m.started(), null);
  await press('tutorial'); assert.deepEqual(went, ['tutorial0123abcd']); assert.equal(m.started(), null, 'not before we are there');
  keep.room = 'tutorial0123abcd'; assert.deepEqual(m.started(), { room: 'tutorial0123abcd', pad: false }); assert.equal(m.started(), null, 'once');
  ({ keep, m } = menu(null)); answer = { full: true }; went = []; ids.tutorial.disabled = false; await press('tutorial'); assert.deepEqual(went, []); assert.match(ids['tutorial-note'].textContent, /in use/); assert(!ids['tutorial-note'].hidden && !ids.tutorial.disabled);
  const log = console.error; console.error = () => {}; answer = null; await press('tutorial'); console.error = log; assert.match(ids['tutorial-note'].textContent, /Try again/); assert(!ids.tutorial.disabled);
  ({ keep, m } = menu('tutorial0123abcd')); assert(ids.tutorial.hidden && !ids.others.hidden, 'in a tutorial the way back'); press('others', { isTrusted: false }); assert.deepEqual(went, [null]);
  keep.room = null; assert.deepEqual(m.started(), { room: null, pad: true }, 'pressed with a controller');
  ({ keep, m } = menu('tutorial0123abcd')); went = []; assert(!m.away); m.turnedAway('taken'); assert(m.away && !ids.tutorial.hidden && !ids.others.hidden); assert.deepEqual(went, ['released']); assert.equal(ids.go.textContent, 'Fight'); assert.match(ids['tutorial-note'].textContent, /somebody's own tutorial/);
  m.turnedAway('full'); assert.match(ids['tutorial-note'].textContent, /in use/); delete globalThis.fetch;
  for (const [hostname, hidden] of [['arena.us.org', true], ['dev.arena.us.org', false], ['127.0.0.1', false]]) { globalThis.location = { hostname }; menu(null); assert.equal(ids.tutorial.hidden, hidden, `the button on ${hostname}`); assert.equal(notYet(hostname), hidden); } delete globalThis.location;
  console.log('the menu ok');
}

// ---------- the server ----------
const here = import.meta.dirname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-tutorial-')), PORT = +(process.env.TEST_PORT ?? 3947), HOST = `127.0.0.1:${PORT}`;
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const get = (p) => new Promise((done, no) => import('node:http').then(({ default: http }) => http.get(`http://${HOST}${p}`, (r) => { let s = ''; r.on('data', (d) => { s += d; }); r.on('end', () => done(JSON.parse(s))); }).on('error', no)));
const open = [];
async function client({ room = null, watch = false, name = 'P', key = randomUUID() } = {}) {
  const c = { key, log: [], ws: new WebSocket(`ws://${HOST}`), say: (m) => c.ws.send(JSON.stringify(m)) };
  open.push(c.ws); c.ws.on('error', () => {}); c.ws.on('close', () => { c.closed = true; });
  c.ws.on('message', (d) => { const m = JSON.parse(d); c.log.push(m); c[m.t] = m; });
  await until(() => c.ws.readyState === 1, 'connection');
  c.say({ t: 'join', name, key, room, watch }); await until(() => c.hi || c.full, 'answered');
  return c;
}
let srv;
const run = async (env) => {
  srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', ARENA_TTS: '/dev/null/none', ARENA_RECORD: '', ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((r) => srv.stdout.once('data', r));
};
const stop = async () => { for (const w of open.splice(0)) w.terminate(); const gone = new Promise((r) => srv.once('exit', r)); srv.kill(); await gone; };
const newRoom = async () => { const { code } = await get('/tutorial'); assert(isTutorial(code) && roomIn(`/r/${code}`) === code, code); return code; };

try {
  await run({ FILL: 5, MAX_ROOMS: 4, ROOM_IDLE: 60000 });
  // the button's room
  const code = await newRoom(), shown = (await get(`/boot?room=${code}`)).level; assert.equal(shown.id, 'training', 'the page shows the level before one joins'); assert(shown.tutorial);
  const a = await client({ room: code, name: 'Ann' }); assert.equal(a.hi.level.id, 'training'); assert.equal(a.hi.room, code); await until(() => a.spawn, 'started');
  assert.equal(a.hi.level.steps.length, 12); assert(a.hi.level.tutorial); assert(a.hi.level.menu.length > 9 && !a.hi.level.menu.some((m) => m.id === 'training'), 'the level is in no menu');
  const first = a.hi.level.steps[0].start; assert(Math.abs(a.spawn.p[0] - first[0]) < 0.01 && Math.abs(a.spawn.p[2] - first[2]) < 0.01 && Math.abs(a.spawn.yaw) < 0.01, 'one begins at the first step, looking into it');
  await wait(3000); assert.equal(a.who.ps.length, 1, 'no bots');

  // what is fixed
  const was = JSON.stringify(a.who.set); a.log = [];
  const wishes = [{ t: 'mode', id: 'hill' }, { t: 'kit', id: 'insta' }, { t: 'dials', set: { speed: 150, size: 150, jump: 150, blast: 8 } }, { t: 'bots', n: 4 }, { t: 'driving', on: true }, { t: 'assist', n: 5 }, { t: 'skill', id: 'brutal' }];
  for (const m of [{ t: 'choose', id: 'foundry' }, ...wishes]) a.say(m);
  await wait(1500); assert.equal(JSON.stringify(a.who.set), was, 'no setting changes'); assert.equal(a.who.ps.length, 1); assert(!a.log.some((m) => ['level', 'start', 'next', 'dials', 'mode', 'kit', 'bots'].includes(m.t)), 'and no level');
  assert.equal((await get(`/boot?room=${code}`)).level.id, 'training');
  console.log('a room of its own ok');

  // one person only
  a.log = [];
  const b = await client({ room: code, name: 'Bob' }); assert(!b.hi); assert.equal(b.full.why, 'taken'); await until(() => b.closed, 'and the line is closed');
  const w = await client({ room: code, watch: true }); assert(!w.hi); assert.equal(w.full.why, 'taken', 'nor does anybody watch');
  const capitals = await client({ room: code.toUpperCase(), name: 'Bea' }); assert.equal(capitals.full.why, 'taken');
  await wait(800); assert.deepEqual(a.who.ps.map((p) => p.name), ['Ann']); assert(!a.log.some((m) => ['left', 'spawn', 'start'].includes(m.t)), 'she noticed nothing'); assert.equal(a.ws.readyState, 1);
  // a reload: the line drops, and the same page comes back
  const { id } = a.hi; a.ws.close(); await wait(300); const again = await client({ room: code, name: 'Ann', key: a.key }); assert.equal(again.hi.id, id); assert(again.hi.resumed, 'where she was');
  // and after her place has lapsed the room is still hers alone
  again.ws.close(); await wait(11500); assert.equal((await client({ room: code, name: 'Bob', key: b.key })).full.why, 'taken'); const late = await client({ room: code, name: 'Ann', key: a.key }); assert(late.hi && !late.hi.resumed); assert.equal(late.hi.level.id, 'training');
  console.log('one person ok');

  // nobody else gets the level, neither its host nor anybody in the public game
  for (const room of [null, 'friends1']) {
    const p = await client({ room, name: 'Cat' }); await until(() => p.who && p.spawn, 'in'); assert.equal(p.who.host, p.hi.id); assert(!p.hi.level.tutorial); const on = p.hi.level.id; p.log = [];
    p.say({ t: 'choose', id: 'training' }); await wait(1300); assert.equal((await get(`/boot?room=${p.hi.room}`)).level.id, on, `${room ?? 'the public game'} went to the tutorial`); assert(!p.log.some((m) => ['level', 'start', 'next'].includes(m.t)));
    p.say({ t: 'choose', id: 'pocket' }); await until(() => p.start, 'it can still choose another'); assert.equal(p.level.level.id, 'pocket');
    if (room) { const set = { ...p.who.set }; for (const m of wishes) p.say(m); await wait(1500); for (const k of ['mode', 'kit', 'dials', 'bots', 'driving', 'assist', 'skill']) assert.notDeepEqual(p.who.set[k], set[k], `${k} can be set here, so the tutorial's check means something`); }
    p.ws.close();
  }
  await stop();

  // after a restart of the server it is still a tutorial, and still hers
  await run({ FILL: 5, MAX_ROOMS: 4, ROOM_IDLE: 60000 }); assert.equal((await client({ room: code, name: 'Bob', key: b.key })).full.why, 'taken'); assert.equal((await client({ room: code, name: 'Ann', key: a.key })).hi.level.id, 'training');
  await stop(); fs.rmSync(path.join(dir, '.hot'), { recursive: true, force: true });
  console.log('the level and a restart ok');

  // how many: 20 tutorials, and the others have as many places as before (4, two of them kept for the public game)
  await run({ FILL: 0, MAX_ROOMS: 4, ROOM_IDLE: 500 });
  assert.equal(MAX_TUTORIALS, 20); const many = []; for (let i = 0; i < 20; i++) many.push(await client({ room: await newRoom(), name: `p${i}` })); assert(many.every((c) => c.hi?.level.id === 'training'));
  const pub = await client({ name: 'pub' }); assert(pub.hi && !pub.hi.level.tutorial, 'the public game is open'); assert(!many.some((c) => c.hi.room === pub.hi.room));
  assert((await client({ room: 'friends1' })).hi && (await client({ room: 'friends2' })).hi, 'so are private rooms'); assert((await client({ room: 'friends3' })).full && !(await client({ room: 'friends3' })).hi, 'up to their own limit');
  assert.deepEqual(await get('/tutorial'), { full: true }, 'the button is told'); assert.equal((await client({ room: 'tutorial00000000', name: 'late' })).full.why, 'full', 'and nobody gets a 21st by its address');
  many[0].ws.close(); await wait(11500); const free = await client({ room: await newRoom(), name: 'next' }); assert.equal(free.hi.level.id, 'training', 'one that is left makes room');
  console.log('limits ok\nthe tutorial room is ok');
} finally { await stop(); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
