// Changes a running copy of the game in every way we support, with players connected.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const here = import.meta.dirname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-hot-')), PORT = +(process.env.TEST_PORT ?? 3912);
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'run.sh', 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 60000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = f(); if (x) return x; await wait(20); } throw new Error(`timed out: ${what}`); };
const edit = (f, from, to) => { const p = path.join(dir, f), s = fs.readFileSync(p, 'utf8'); assert(s.includes(from), `${f} has ${from}`); fs.writeFileSync(p, s.replace(from, to)); return () => fs.writeFileSync(p, s); };
const status = () => JSON.parse(fs.readFileSync(path.join(dir, '.hot/status.json'), 'utf8'));
const refused = (what, after) => until(() => { try { const s = status(); return !s.ok && s.at > after && s; } catch { return null; } }, what);
async function client(name, key = randomUUID()) {
  const c = { key, log: [], ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) };
  c.ws.on('error', () => {}); c.ws.on('close', (code) => { c.closed = code; });
  c.ws.on('message', (d) => { const m = JSON.parse(d); c.log.push(m); c[m.t] = m; });
  await until(() => c.ws.readyState === 1, 'connection');
  c.say({ t: 'join', name, key }); await until(() => c.spawn || c.resume, 'joined');
  c.stand = (p) => c.say({ t: 'm', e: (c.spawn || c.resume).e, p, v: [0, 0, 0], yaw: 1, pitch: 0 });
  c.row = () => c.s?.ps.find((r) => r[0] === c.hi.id);
  return c;
}
const at = (c, p) => { const r = c.row(); return r && r[9] === 0 && Math.hypot(r[1] - p[0], r[2] - p[1], r[3] - p[2]) < 0.1; };
const srv = spawn('./run.sh', { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 0 }, stdio: 'ignore' });
try {
  await until(() => { try { return status().ok; } catch { return false; } }, 'server up'); await wait(200);
  let a = await client('Ann'); const spot = [-9, 0, 24]; a.stand(spot); await until(() => at(a, spot), 'standing');

  // a new gun, and a box dropped elsewhere
  edit('level.js', 'const rules', "weapons.scatter = { name: 'SCATTER', kind: 'beam', reload: 100, damage: 5, pellets: 8, spread: 0.1, colour: 0xffffff };\nconst rules");
  await until(() => a.level?.level.weapons.scatter, 'level arrives');
  assert(!a.code, 'a level change does not reload code');
  a.say({ t: 'fire', w: 'scatter', d: [1, 0, 0] }); await until(() => a.log.filter((m) => m.t === 'rail').length === 8, 'new gun fires 8 pellets');
  assert(at(a, spot) && a.log.filter((m) => m.t === 'spawn').length === 1, 'nobody moved');
  console.log('new gun live ok');

  // a box on top of the player pushes them out of it, not to a spawn point
  let undo = edit('level.js', '  // ground cover', '  B(-9, 0, 24, 2, 2, 2),\n  // ground cover');
  await until(() => { const r = a.row(); return r && Math.hypot(r[1] + 9, r[2], r[3] - 24) > 1; }, 'moved out of the box');
  const r = a.row(); assert(Math.hypot(r[1] + 9, r[2], r[3] - 24) < 4, `only just out: ${r}`);
  let n = a.log.length; undo(); await until(() => a.log.slice(n).some((m) => m.t === 'level'), 'box removed'); a.stand(spot);
  console.log('box on a player ok');

  // broken levels and broken code never reach anyone
  for (const [f, x, y] of [['level.js', '[0, 0, 23]', '[0, 5.2, 0]'], ['level.js', 'export default', 'export defalt'], ['public/game.js', 'export function start', 'export function (']]) {
    const now = new Date().toISOString(); n = a.log.length; undo = edit(f, x, y); await refused(`${f} refused`, now); undo(); await wait(500);
    assert(!a.log.slice(n).some((m) => m.t === 'level' || m.t === 'code'), `players saw a refused ${f}: ${status().text}`);
  }
  console.log('broken edits refused ok');

  // another level chosen from the menu survives edits to the level files, and editing it is a level change
  a.say({ t: 'choose', id: 'foundry' }); await until(() => a.level.level.id === 'foundry' && a.start.name === 'Foundry', 'level chosen');
  n = a.log.length; undo = edit('levels.js', "name: 'Foundry'", "name: 'Smithy'"); await until(() => a.level.level.name === 'Smithy', 'edited while playing');
  assert(!a.log.slice(n).some((m) => m.t === 'code' || m.t === 'spawn'), 'nobody moved'); undo(); await until(() => a.level.level.name === 'Foundry', 'put back');
  assert.equal((await (await fetch(`http://127.0.0.1:${PORT}/boot`)).json()).level.id, 'foundry'); await wait(1100);
  a.say({ t: 'choose', id: 'orbit' }); await until(() => a.level.level.id === 'orbit', 'back to the first level'); await until(() => { a.stand(spot); return at(a, spot); }, 'standing again'); // asked again until the new spawn has reached this client
  a.log = a.log.filter((m) => m.t !== 'spawn').concat({ t: 'spawn' });
  console.log('level choice ok');

  // new rules code, then rules that crash once running
  edit('sim.js', "send(p.id, { t: 'ouch'", "cast({ t: 'fresh' }); send(p.id, { t: 'ouch'");
  const c1 = await until(() => a.code, 'code arrives');
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/v/${c1.v}/game.js`)).status, 200);
  const now = new Date().toISOString(); undo = edit('sim.js', '    st.tick++;', "    st.tick++; if (st.tick % 50 === 0) throw new Error('boom');");
  await refused('crash rolled back', now); await until(() => a.code.v === c1.v, 'players told to go back');
  await until(() => at(a, spot), 'still standing'); undo(); await wait(500);
  assert(!a.closed && a.log.filter((m) => m.t === 'spawn').length === 1);
  console.log('code swap and rollback ok');

  // the whole server restarts because server.js changed
  a.say({ t: 'fire', w: 'rocket', d: [0, -1, 0] }); // leave a mark: damage to ourselves
  await until(() => a.row()[6] < 100, 'hurt'); const hp = a.row()[6], id = a.hi.id;
  fs.appendFileSync(path.join(dir, 'server.js'), '\n// touched\n');
  await until(() => a.closed, 'server restarts'); const t0 = Date.now();
  let b; for (;;) { try { b = await fetch(`http://127.0.0.1:${PORT}/boot`); break; } catch { await wait(50); } }
  a = await client('Ann', a.key);
  console.log(`back ${Date.now() - t0} ms after the restart`);
  assert(a.hi.resumed && a.hi.id === id && !a.spawn, 'same fighter'); await until(() => at(a, spot), 'same place'); assert.equal(a.row()[6], hp, 'same health');

  // the same player in a second tab takes over from the first
  const second = await client('Ann', a.key); await until(() => a.closed === 4000, 'first tab let go'); assert.equal(second.hi.id, id);
  console.log('restart ok\nall hot ok');
} finally { srv.kill(); await wait(500); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
