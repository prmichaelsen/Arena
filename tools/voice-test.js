// The "<name> wins" clips, with a stand-in for tools/tts.sh: nothing here spends credits.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const here = path.join(import.meta.dirname, '..'), PORT = +(process.env.TEST_PORT ?? 3914);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-voice-'));
for (const f of ['server.js', 'sim.js', 'paths.js', 'level.js', 'levels.js', 'level-sunder.js', 'sunder-scenery.js', 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
// the stand-in notes each call, and refuses anyone called Mute
const calls = path.join(dir, 'calls'), stub = path.join(dir, 'tts.sh');
fs.writeFileSync(stub, `echo "$1" >> '${calls}'\ncase "$1" in Mute*) echo refused >&2; exit 1;; esac\nsleep 0.3; mkdir -p "$(dirname "$2")"; printf 'clip of %s' "$1" > "$2"\n`);
const made = () => fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8').trim().split('\n') : [];
const srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 0, ARENA_TTS: stub }, stdio: ['ignore', 'pipe', 'ignore'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(20); } throw new Error(`timed out: ${what}`); };
const sockets = [];
async function join(name) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}`); let id = 0;
  sockets.push(ws);
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'hi') id = m.id; });
  await new Promise((r, no) => { ws.on('open', r); ws.on('error', no); });
  ws.send(JSON.stringify({ t: 'join', name, key: randomUUID() }));
  await until(() => id, `${name} joined`);
}
const clip = async (name) => { const r = await fetch(`http://127.0.0.1:${PORT}/wins?name=${encodeURIComponent(name)}`); return { status: r.status, body: await r.text() }; };
try {
  await new Promise((r) => srv.stdout.once('data', r));
  await join('Ann');
  assert.deepEqual(await clip('Ann'), { status: 200, body: 'clip of Ann wins' }, 'made on joining, and waited for');
  await join('Ann'); await join('Zed');
  assert.equal((await clip('Zed')).status, 200, 'someone joining mid-match gets one too');
  assert.deepEqual(made(), ['Ann wins', 'Zed wins'], 'one call for each name');
  assert.equal((await clip('Nobody')).status, 404);
  assert.equal(made().length, 2, 'asking for a clip never makes one');
  await join('Mute');
  assert.equal((await clip('Mute')).status, 404, 'a refused call leaves no clip');
  await join('Mute'); await wait(300);
  assert.equal(made().filter((t) => t === 'Mute wins').length, 1, 'and is not retried at once');
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/health`)).status, 200, 'the game carries on');
  console.log('voice: ok');
} finally {
  for (const ws of sockets) ws.close();
  srv.kill(); fs.rmSync(dir, { recursive: true, force: true });
}
