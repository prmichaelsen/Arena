// @scry.entry
// id: code.arena-test-trial-levels~f0a572bc
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:levels", "levels", "topic:test-level", "test-level", "topic:testing", "testing", "topic:release", "release"]
// summary: >
//   Keeps ArenaCraft's test levels off the public game: starts the server with the settings of deploy/arena.service and looks for them in the menu, asks for them as a
//   player can, and opens a firefight room. Then starts one with ARENA_TRIALS=on, as dev has it, and checks that the card is there, that choosing it starts the firefight,
//   and that the vote after another match never offers it. Also: test-trial-levels.js, firefight-yard, Firefight test yard, public build check, release check, arena.us.org.
// applies: >
//   adding a test level, changing deploy/arena.service, releasing to arena.us.org, changing who can choose a level
// seeded_questions:
//   - "What keeps the Firefight test yard off arena.us.org?"
//   - "test-trial-levels.js"
// @scry.entry.end
// `node test-trial-levels.js`, about 15 seconds. TEST_PORT=n for another port.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import level from './level.js';
import { allLevels } from './public/shared.js';
import { MODES, plays } from './public/modes.js';
import { options, suits } from './next-vote.js';
import { forThis, trialsOn } from './trial-levels.js';
import { testMark } from './public/safe-start.js';

const here = import.meta.dirname, PORT = +(process.env.TEST_PORT ?? 3914), trials = level.levels.filter((l) => l.trial), ids = trials.map((l) => l.id);
// the settings the public server runs with
const service = fs.readFileSync(path.join(here, 'deploy/arena.service'), 'utf8'), settings = Object.fromEntries([...service.matchAll(/^Environment=(.*)$/gm)].flatMap((m) => m[1].trim().split(/\s+/)).map((x) => x.replace(/"/g, '').split(/=(.*)/s).slice(0, 2)));

{ // without a server
  assert(ids.includes('firefight-yard'));
  for (const l of trials) assert(l.hidden && MODES[l.trial] && plays(l.trial, l), `${l.id}: hidden in level.js, and its mode can be played on it`);
  assert(!/^EnvironmentFile/m.test(service) && !('ARENA_TRIALS' in settings), 'deploy/arena.service turns the test levels on');
  assert(!trialsOn(settings) && !trialsOn({ ...settings, ARENA_TRIALS: 'on' }) && !trialsOn({}) && trialsOn({ ARENA_TRIALS: 'on' }));
  const off = allLevels(forThis(level, false)), on = allLevels(forThis(level, true));
  assert(!off.some((l) => l.trial) && off.length === on.length - trials.length); for (const l of trials) assert.equal(on.find((x) => x.id === l.id).hidden, false); assert(level.levels.find((l) => l.id === 'firefight-yard').hidden, 'level.js is left as it was');
  const offered = (levels, last) => new Set(Array.from({ length: 300 }, () => options(last, levels)).flat().filter((o) => ids.includes(o.level)).map((o) => `${o.mode} ${o.level}`));
  for (const mode of ['hill', 'deathmatch']) assert.equal(offered(off, { mode, level: 'orbit' }).size, 0);
  for (const mode of Object.keys(MODES)) assert.equal(offered(on, { mode, level: 'orbit' }).size, 0, 'the vote on dev does not lead to a test level either');
  assert.deepEqual([...offered(on, { mode: 'firefight', level: 'firefight-yard' })], ['firefight firefight-yard'], 'after a match on it, it can be played again');
  for (const l of on.filter((l) => l.trial)) assert.deepEqual(Object.keys(MODES).filter((m) => suits(m, l)), []);
  const doc = { createElement: () => ({}) }; assert.deepEqual(testMark({ id: 'orbit' }, doc), []); assert.equal(testMark({ trial: 'firefight' }, doc)[1].textContent, 'TEST');
  console.log(`test levels: ${ids.join(', ')}; only a server that is told to has them`);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-trials-'));
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), open = [];
const until = async (f, what, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(20); } throw new Error(`timed out: ${what}`); };
const boot = async (room = '') => (await (await fetch(`http://127.0.0.1:${PORT}/boot?room=${room}`)).json()).level;
async function client(room = null) {
  const c = { all: '', ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) }; open.push(c.ws); c.ws.on('error', () => {});
  c.ws.on('message', (d) => { const m = JSON.parse(d); if (m.t !== 's') c.all += d; c[m.t] = m; }); await until(() => c.ws.readyState === 1, 'connection');
  c.say({ t: 'join', name: 'Ann', key: randomUUID(), room }); await until(() => c.hi, 'answered'); return c;
}
let srv;
async function run(env) {
  fs.rmSync(path.join(dir, '.hot'), { recursive: true, force: true }); const { ARENA_TRIALS, NODE_ENV, ...mine } = process.env;
  srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...mine, FILL: 0, ARENA_TTS: '/dev/null/none', ...env, HOST: '127.0.0.1', PORT }, stdio: ['ignore', 'pipe', 'inherit'] });
  await Promise.race([new Promise((r) => srv.stdout.once('data', r)), new Promise((_, no) => srv.once('exit', (c) => no(new Error(`the server stopped (${c}): is port ${PORT} taken? Set TEST_PORT`))))]);
}
const stop = async () => { for (const w of open.splice(0)) w.terminate(); srv.kill(); await wait(400); };

try {
  for (const env of [settings, { ...settings, ARENA_TRIALS: 'on' }]) { // as arena.us.org runs, and if somebody set it there by mistake
    await run(env);
    const c = await client(), fire = await client('firefight0123456'), menus = [await boot(), c.hi.level, fire.hi.level, await boot('firefight0123456')].map((l) => l.menu);
    for (const m of menus) { assert(m.length > 5); assert(!m.some((l) => l.trial || ids.includes(l.id))); }
    for (const p of [c, fire]) {
      for (const id of ids) p.say({ t: 'choose', id }); await wait(1200);
      p.say({ t: 'mode', id: 'firefight' }); await wait(300); assert.notEqual(p.who?.mode ?? p.level?.level.mode, 'firefight'); assert(!p.next && !p.start, 'nothing came of asking');
      p.say({ t: 'choose', id: 'foundry' }); await until(() => p.level?.level.id === 'foundry', 'another level can be chosen'); for (const l of trials) assert(!p.all.includes(l.id) && !p.all.includes(l.name), `${l.id} was sent to a player`);
    }
    await stop();
  }
  console.log('a server with the public settings: no test level in the menu, by asking, or in a firefight room');

  await run({ ARENA_TRIALS: 'on' });
  const c = await client(), card = c.hi.level.menu.find((l) => l.id === 'firefight-yard');
  assert.equal(card.name, 'Firefight test yard'); assert.equal(card.trial, 'firefight'); assert(card.relief.h.length > 100, 'a plan of it on the card'); assert.deepEqual(c.hi.level.menu.filter((l) => l.trial).map((l) => l.id), ids);
  c.say({ t: 'mode', id: 'hill' }); await until(() => c.start, 'another mode'); c.start = null;
  c.say({ t: 'choose', id: 'firefight-yard' }); await until(() => c.start, 'the match there'); assert.equal(c.level.level.id, 'firefight-yard'); assert.equal(c.level.level.mode, 'firefight'); await until(() => c.s?.gm?.lives > 0, 'the firefight runs');
  await wait(1100); c.start = null; c.say({ t: 'choose', id: 'foundry' }); await until(() => c.start, 'away again'); assert.equal(c.level.level.id, 'foundry'); assert.notEqual(c.level.level.mode, 'firefight');
  const fire = await client('firefight0123456'); assert.equal(fire.hi.level.id, 'firefight-yard'); assert.equal(fire.hi.level.mode, 'firefight');
  console.log('a server with ARENA_TRIALS=on: the card is there, and choosing it starts the firefight');
} finally { await stop(); fs.rmSync(dir, { recursive: true, force: true }); }
