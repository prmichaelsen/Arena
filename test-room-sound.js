// @scry.entry
// id: code.arena-room-sound-test~3ba1e302
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:sound", "sound", "topic:two-tabs", "two-tabs"]
// summary: >
//   Checks that nobody is left in ArenaCraft's public game who has gone to a private room, a firefight or a tutorial. Against a real server: the
//   public game no longer has them, at once and not after the 10 s a dropped line gets, also when they come by a link. Between tabs of one
//   browser: a paused tab lets go of the public game, one that is being played does not. And that the sound of a room that was left, or of
//   a page in the background, is silent. Also: test-room-sound.js, leavePublic, other-tabs.js, way-out.js.
// applies: >
//   changing how a room is joined or left in server.js or sim.js, changing other-tabs.js or way-out.js
// seeded_questions:
//   - "What checks that a private room takes you out of the public game?"
//   - "test-room-sound.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import WebSocket from 'ws';
import { otherTabs } from './public/other-tabs.js';
import { loudness, shut } from './public/way-out.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// ---------- the tabs of one browser ----------
const lines = new Set(), channel = () => { const me = { postMessage: (data) => { for (const l of lines) if (l !== me) l.onmessage?.({ data }); } }; lines.add(me); return me; };
const tab = (place, playing = false) => { const t = { at: place, playing, left: 0 }; Object.assign(t, otherTabs({ place: () => t.at, playing: () => t.playing, leave: () => { t.left++; t.at = null; } }, channel)); return t; };
{
  const resting = tab('public'), played = tab('public', true), menu = tab(null), friend = tab('abcd');
  const mine = tab('firefight0123456', true); mine.joined(false);
  assert.deepEqual([resting, played, menu, friend].map((t) => t.left), [1, 0, 0, 0], 'only a paused tab in the public game lets go');
  const back = tab('public'); back.joined(true); assert.equal(back.left, 1, 'a tab whose line dropped does not go back to the public game behind a room');
  const pressed = tab('public', true); pressed.joined(false); assert.equal(pressed.left, 0, 'whoever presses Fight is let in'); assert.equal(mine.left, 0);
  lines.clear(); const a = tab('public'), b = tab('public'); b.joined(false); b.joined(true); assert.equal(a.left + b.left, 0, 'two tabs in the public game are two players, as before');
  otherTabs({ place: () => 'abcd' }, () => { throw new Error('none'); }).joined(false); // a browser without it
}
// ---------- the way out to the loudspeaker ----------
assert.equal(loudness(80, false), 0.8); assert.equal(loudness(80, true), 0);
{
  const did = [], gain = { value: 0.8, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime: (x, t) => did.push([x, t]) };
  shut({ currentTime: 5 }, { gain, disconnect: () => did.push('cut') }); await wait(260); assert.deepEqual(did, [[0, 5.1], 'cut']); shut(null, null); // before any sound
}
// ---------- the server ----------
const here = import.meta.dirname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-rooms-')), PORT = +(process.env.TEST_PORT ?? 3957);
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const server = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 3, ARENA_TRIALS: 'on', ARENA_TTS: '/dev/null/none', ARENA_RECORD: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
const until = async (f, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(20); } throw new Error(`timed out: ${what}`); };
async function join(room, name, key = randomUUID()) {
  const c = { key, ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) };
  c.ws.on('message', (d) => { const m = JSON.parse(d); c[m.t] = m; }); c.ws.on('close', (code) => { c.closed = code; }); c.ws.on('error', () => {});
  await until(() => c.ws.readyState === 1, 'connection'); c.say({ t: 'join', name, key, room, watch: false }); await until(() => c.hi, `${name} is let in`);
  c.people = () => (c.who?.ps ?? []).filter((p) => !p.bot).map((p) => p.name).sort().join(); return c;
}
try {
  await new Promise((r) => server.stdout.once('data', r));
  const bob = await join(null, 'Bob'); let ann = await join(null, 'Ann'); const { key } = ann;
  await until(() => bob.people() === 'Ann,Bob', 'both in the public game');
  const { code } = await (await fetch(`http://127.0.0.1:${PORT}/tutorial`)).json();
  for (const room of ['abcd', 'firefight0123456', code]) {
    // as main.js does it: the old line is closed, then the new one opened
    ann.ws.close(); ann = await join(room, 'Ann', key); await until(() => bob.people() === 'Bob', `Ann is out of the public game once she is in ${room}`, 2000);
    await until(() => ann.people() === 'Ann', 'she is in her room'); assert(!ann.closed);
    ann.ws.close(); ann = await join(null, 'Ann', key); assert.equal(ann.hi.room, bob.hi.room, 'and back'); await until(() => bob.people() === 'Ann,Bob', 'seen again in the public game');
  }
  // the link opened in a copy of the tab, which has the same key, while the first one is still connected
  const copy = await join('abcd', 'Ann', key); await until(() => bob.people() === 'Bob', 'the first tab is out', 2000); await until(() => ann.closed === 4000, 'and told so');
  // a dropped line, as in a reload or a bad connection, keeps its place
  const cat = await join(null, 'Cat'); cat.ws.terminate(); await wait(1500); const again = await join(null, 'Cat', cat.key); assert(again.hi.resumed, 'a dropped line gets its player back');
  // another tab of hers, with a key of its own, lets go when it is told to (other-tabs.js)
  await until(() => bob.people() === 'Bob,Cat', 'Cat is back'); again.say({ t: 'leave' }); await until(() => bob.people() === 'Bob', 'gone at once', 2000); again.ws.close();
  assert(!copy.closed && !bob.closed); console.log('nobody stays in the public game behind a room ok');
} finally { server.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
