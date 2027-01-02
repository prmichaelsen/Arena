// Two copies of the server started in the same folder: a change to the code reloads both, and each still has its page.
// Once each cleared away the other's, and the page was gone for everyone. `node test-two-servers.js`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = import.meta.dirname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-two-')), first = +(process.env.TEST_PORT ?? 3914), ports = [first, first + 1];
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), url = (port, p) => `http://127.0.0.1:${port}${p}`;
const until = async (f, what) => { const end = Date.now() + 40000; while (Date.now() < end) { try { const x = await f(); if (x) return x; } catch { /* not up yet */ } await wait(50); } throw new Error(`timed out: ${what}`); };
const version = async (port) => (await (await fetch(url(port, '/boot'))).json()).v;
const servers = [];
try {
  for (const port of ports) { servers.push(spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT: port, HOST: '127.0.0.1', FILL: 0, ARENA_TTS: '/dev/null/none' }, stdio: 'ignore' })); await until(() => version(port), 'server up'); }
  for (let round = 1; round <= 3; round++) { // the version before the last is cleared away as well, so more than one change
    const was = await Promise.all(ports.map(version)); fs.appendFileSync(path.join(dir, 'sim.js'), `\n// change ${round}\n`);
    for (const [i, port] of ports.entries()) await until(async () => (await version(port)) !== was[i], 'reloaded');
    await wait(300);
    for (const port of ports) { const v = await version(port); for (const p of ['/', `/v/${v}/game.js`]) assert.equal((await fetch(url(port, p))).status, 200, `${p} is gone from port ${port} after change ${round}`); }
  }
  const left = fs.readdirSync(path.join(dir, '.hot')).filter((d) => /^\d+$/.test(d)); assert(left.length <= 8, `old copies pile up: ${left}`);
  console.log('two servers in one folder ok');
} finally { for (const s of servers) s.kill(); await wait(300); fs.rmSync(dir, { recursive: true, force: true }); }
