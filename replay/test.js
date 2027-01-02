// Plays a recorded match back: `node replay/test.js`. A real server in a repository of its own, two people who fight, and
// somebody who watches. The replay has to give a page what the watcher was given, with the files of the version it ran on.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { cameras, Director } from './page/camera.js';
import { Player } from './page/player.js';
import { real, clock, takeOver } from './page/clock.js';
import * as S from '../public/shared.js';
import { stand } from '../public/third.js';

const wait = (ms) => new Promise((r) => real.setTimeout(r, ms)), copy = (x) => JSON.parse(JSON.stringify(x));
const until = async (f, what, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = await f(); if (x) return x; await wait(25); } throw new Error(`timed out: ${what}`); };

{ // the clock: timers run on it, in order, and stand still with it
  const g = { performance: {}, Date: {} }, said = []; takeOver(g);
  g.setTimeout(() => said.push('b'), 200); g.setTimeout(() => { said.push('a'); g.setTimeout(() => said.push('c'), 150); }, 100); const every = g.setInterval(() => said.push('.'), 120), no = g.setTimeout(() => said.push('never'), 50); g.clearTimeout(no);
  const t = g.performance.now(); clock.step(0); assert.equal(said.join(''), ''); clock.step(260); assert.equal(said.join(''), 'a.b.c'); assert.equal(g.performance.now(), t + 260);
  g.clearInterval(every); clock.step(1000); assert.equal(said.length, 5); console.log('clock ok');
}
{ // whom the camera goes with: whoever is about to score, for a while, and never somebody who is gone
  const who = { 1: { name: 'Ann' }, 2: { name: 'Bob', bot: true }, 3: { name: 'Cat', bot: true } }, d = new Director([[20000, 2, 3], [30000, 1, 2], [40000, 3, 3]], who), all = () => true;
  assert.equal(d.pick(1000, all), 1, 'a person, while nothing happens'); let at = 0; for (let t = 1000; t <= 20000; t += 30) if (d.pick(t, all) === 2 && !at) at = t;
  assert(at > 13000 && at < 18000, `with Bob ${20000 - at} ms before he scores`);
  let cuts = 0, was = d.id; for (let t = 20000; t < 60000; t += 30) { const id = d.pick(t, all); if (id !== was) { cuts++; was = id; } } assert(cuts >= 1 && cuts <= 10, `${cuts} cuts in 40 s`);
  assert.equal(d.pick(60030, (id) => id === 3), d.id); for (let t = 60060; t < 63000; t += 30) d.pick(t, (id) => id === 3); assert.equal(d.id, 3, 'on to somebody who is alive'); assert.equal(d.pick(63030, () => false), 3); for (let t = 63060; t < 66000; t += 30) d.pick(t, () => false); assert.equal(d.id, 0, 'nobody there: the whole level');
  console.log('director ok');
}

const root = path.join(import.meta.dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-replay-')), dir = path.join(tmp, 'game'), PORT = +(process.env.TEST_PORT ?? 3917), base = `http://127.0.0.1:${PORT}`;
fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
for (const f of fs.readdirSync(root)) if (/\.js$|^(public|record|replay|run\.sh|package\.json|\.gitignore)$/.test(f)) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
for (const f of ['glow.jpg', 'soldier.glb']) fs.copyFileSync(path.join(root, 'assets', f), path.join(dir, 'assets', f));
fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'));
const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a]).toString().trim(), commit = (m) => { git('add', '-A'); git('commit', '-qm', m); return git('rev-parse', 'HEAD'); };
fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n.hot/\n.record/\n'); git('init', '-q');
const first = commit('the game');
assert(!await fetch(`${base}/health`).then(() => true, () => false), `another server has port ${PORT}: set TEST_PORT to a free one`);

const told = path.join(tmp, 'server.log'), out = fs.openSync(told, 'a'); let srv = null;
const up = async (env) => { srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 4, ARENA_TTS: '/dev/null/none', ARENA_RECORD: '', ARENA_REPLAY: '', ...env }, stdio: ['ignore', out, out] }); await until(() => fetch(`${base}/health`).then((r) => r.ok, () => false), 'server up', 90000); };
const down = async () => { const gone = new Promise((r) => srv.once('exit', r)); srv.kill(); await gone; };
async function client(join) {
  const c = { log: [], ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) };
  c.ws.on('error', () => {}); c.ws.on('message', (d) => { const m = JSON.parse(d); c.log.push(m); c[m.t] = m; }); await until(() => c.ws.readyState === 1, 'connection');
  c.say({ t: 'join', key: randomUUID(), ...join }); await until(() => c.s, 'in the room'); return c;
}
try {
  await up({ ARENA_RECORD: '.record' }); assert.equal((await fetch(`${base}/replay`)).status, 404, 'off unless asked for'); await down();
  await up({ ARENA_RECORD: '.record', ARENA_REPLAY: 'on' });
  const ann = await client({ name: 'Ann' }), bob = await client({ name: 'Bob' }), eye = await client({ watch: true });
  ann.say({ t: 'chat', text: 'a secret plan' });
  // Ann walks in a circle and fires at her feet now and then
  let i = 0; const play = setInterval(() => { const e = ann.spawn?.e; if (!e && e !== 0) return; i++; const r = ann.s.ps.find((p) => p[0] === ann.hi.id); ann.say({ t: 'm', e, p: [r[1] + Math.cos(i / 20) * 0.2, r[2], r[3] + Math.sin(i / 20) * 0.2], v: [0, 0, 0], yaw: (i / 30) % 6, pitch: -0.3 }); if (i % 40 === 0) ann.say({ t: 'fire', w: 'rocket', d: [0, -1, 0] }); }, 33);
  const seconds = async (s) => { const t = Date.now(); await until(() => Date.now() - t > s * 1000, 'time', s * 2000); };
  await seconds(7); const host = eye.who.host === ann.hi.id ? ann : bob; host.say({ t: 'dials', set: { speed: 140 } }); await until(() => eye.dials, 'the speed changed'); const quick = Date.now();
  await seconds(6); fs.appendFileSync(path.join(dir, 'public/dust.js'), '\n// a new version\n'); const second = commit('a new version'); await until(() => eye.code, 'version 2 is on', 90000);
  await seconds(6); fs.appendFileSync(path.join(dir, 'sim.js'), '\n// never committed\n'); delete eye.code; await until(() => eye.code, 'version 3 is on', 90000);
  await seconds(7); clearInterval(play); const played = eye.log; for (const c of [ann, bob, eye]) c.ws.close(); await seconds(7);

  // ---------- who may see it ----------
  const key = fs.readFileSync(path.join(dir, '.record/replay.key'), 'utf8').trim(); assert.match(key, /^[0-9a-f]{32}$/); assert.equal(fs.statSync(path.join(dir, '.record/replay.key')).mode & 0o77, 0, 'for its owner only');
  const ask = (what, k = key) => fetch(`${base}/replay/${what}`, { headers: k ? { 'x-replay-key': k } : {} }), status = async (...a) => (await ask(...a)).status;
  const rows = await (await ask('api/list')).json(); assert.equal(rows.length, 1); const [row] = rows; assert.deepEqual(row.people.sort(), ['Ann', 'Bob']); assert(row.length > 20000 && row.kills > 0, JSON.stringify(row));
  const rec = await (await ask(`api/rec/${row.id}`)).json(), hash = rec.pieces[0].level.hash;
  for (const what of ['api/list', `api/rec/${row.id}`, `api/rec/${row.id}/0`, `api/level/${hash}`]) for (const k of [null, 'x', key.slice(0, -1), `${key}0`]) { const r = await ask(what, k); assert.equal(r.status, 401, `${what} with ${k}`); assert(!/Ann/.test(await r.text())); }
  for (const what of ['', 'page/replay.js', 'page/style.css', 'decode.js']) assert.equal(await status(what, null), 200, what);
  for (const what of ['replay.key', 'page/..%2flibrary.js', 'page/../library.js', 'api/rec/..%2f..%2freplay.key', `build/${first}/..%2fserver.js`, `build/${first}/assets/..%2fserver.js`, `build/${'a'.repeat(40)}/game.js`, 'nothing', 'api/rec/nothing', `api/rec/${row.id}/999`]) assert.equal(await status(what), 404, what);
  assert(!/secret plan/.test((await Promise.all(rec.pieces.map((_, n) => ask(`api/rec/${row.id}/${n}`).then((r) => r.text())))).join()), 'nothing anybody said'); console.log('key ok');

  // ---------- the version it was played on ----------
  const of = (c) => Object.entries(rec.versions).filter(([k]) => k.startsWith(c)).map(([, v]) => v);
  assert.deepEqual(of(first), [{ ok: true }]); assert.deepEqual(of(second).map((v) => v.ok).sort(), [false, true], 'the second version can be had, and what was never committed cannot');
  const file = (c, f) => ask(`build/${c}/${f}`, null).then((r) => r.text()); assert(!(await file(first, 'dust.js')).includes('a new version')); assert((await file(second, 'dust.js')).includes('a new version'));
  for (const f of fs.readdirSync(path.join(dir, 'public'))) { const t = await file(second, f); assert(!/(^|[^\w])\/assets\/[\w$]/.test(t.replaceAll(`/replay/build/${second}/assets/`, '')), `${f} asks for a picture of another version`); }
  assert.match(await file(first, 'game.js'), /keep\.view\?\.\(camera\)/, 'the game asks a replay where its camera is');
  const glb = await (await ask(`build/${first}/assets/soldier.glb`, null)).arrayBuffer(); assert(Buffer.from(glb).equals(fs.readFileSync(path.join(root, 'assets/soldier.glb')))); console.log('versions ok');

  // ---------- playing it ----------
  const given = [], entered = [], known = new Set(); let strangers = 0; // known: whom the game has been told of since it was started
  let time = 0, level = '';
  const stage = { fetch: async () => {}, at: (t) => { time = t; }, send: (m) => { given.push([time, copy(m)]); if (m.t === 'who') { known.clear(); for (const p of m.ps) known.add(p.id); } if (m.t === 's') for (const r of m.ps) if (!known.has(r[0])) strangers++; }, enter: (c, h, text) => { if (c !== entered.at(-1)?.[0]) known.clear(); entered.push([c, h]); level = h; assert(JSON.parse(text).boxes); } };
  const player = new Player(rec, { piece: (n) => ask(`api/rec/${row.id}/${n}`).then((r) => { assert(r.ok); return r.text(); }), level: (h) => ask(`api/level/${h}`).then((r) => r.text()) }, stage);
  await player.seek(0); assert.equal(player.state, 'ready'); assert.equal(given[0][1].t, 'hi'); assert(!player.rec.pieces.some((p, n) => n && p.at < rec.pieces[n - 1].end));
  given.length = 0; const good = (await player.seek(0), rec.pieces.findIndex((p) => !rec.versions[`${p.commit} ${p.code}`].ok)); assert(good > 2);
  let walked = 0, spins = 0; while (player.state !== 'refused' && spins++ < 20000) { const far = player.advance(16.7); walked += far; if (!far) await wait(5); }
  assert.equal(player.state, 'refused', 'it stops where the version was not kept'); assert.match(player.why, /not quite version [0-9a-f]{7}/); assert(Math.abs(walked - player.starts[good]) < 20); assert.equal(player.plays(good + 1), -1);
  const end = rec.pieces[good - 1].end, from = rec.pieces[0].at, seen = given.filter(([, m]) => m.t === 's' && m.ps.length).map(([, m]) => m), was = new Map(played.filter((m) => m.t === 's').map((m) => [m.now, m]));
  const both = [...new Set(seen.map((m) => m.now))].filter((t) => was.has(t)); assert(both.length > 400 && both.length >= 0.98 * [...was.keys()].filter((t) => t >= from && t <= end).length, `${both.length} pictures`);
  for (const m of seen) { const w = was.get(m.now); if (w) { assert.deepEqual(m.ps, w.ps); assert.deepEqual(m.items, w.items); assert.deepEqual(m.gm ?? null, w.gm ?? null); } }
  for (const t of ['rocket', 'boom', 'kill', 'rail', 'who']) { // what happened, in the same order
    const a = given.filter(([, m]) => m.t === t).map(([, m]) => JSON.stringify(m)), b = played.filter((m) => m.t === t).map((m) => JSON.stringify(m)), shared = b.filter((m) => a.includes(m));
    if (t === 'rocket' || t === 'boom') assert(shared.length > 3, `${shared.length} ${t}s`); if (t !== 'who') assert.deepEqual(a.filter((m, n) => a.indexOf(m) === n && b.includes(m)), shared.filter((m, n) => shared.indexOf(m) === n));
  }
  assert(given.every(([t, m]) => m.t !== 's' || m.now === t), 'the clock says when it was'); assert.deepEqual([...new Set(entered.map(([c]) => c))], [first, second], 'one version after the other'); assert.equal(strangers, 0, 'a version that has just been started is told who is there');
  console.log(`played ${both.length} pictures as they were ok`);

  // moving to another moment: as somebody who comes in then
  const levelAt = async (t) => { await player.seek(player.posOf(t)); return JSON.parse(await (await ask(`api/level/${level}`)).text()); };
  assert.equal((await levelAt(quick + 1500)).dials.speed, 140, 'the speed they had set by then'); assert.notEqual((await levelAt(from + 1000)).dials?.speed, 140, 'and not before');
  given.length = 0; const then = [...was.keys()].find((t) => t > from + 6000); await player.seek(player.posOf(then)); assert.equal(given[0][1].t, 'hi');
  const latest = given.filter(([, m]) => m.t === 's' && m.ps.length).at(-1)[1]; assert(Math.abs(latest.now - then) < 60); assert.deepEqual(latest.ps, was.get(latest.now).ps); assert(given.some(([, m]) => m.t === 'who' && m.ps.some((p) => p.name === 'Ann')), 'it knows who is who');
  assert(!given.some(([, m]) => ['rocket', 'boom', 'kill', 'rail'].includes(m.t)), 'without all the noise up to then');
  const stood = player.pos, n = given.length; await wait(300); assert.equal(player.pos, stood); assert.equal(player.advance(0), 0); assert.equal(given.length, n, 'it stands still while paused');
  await player.seek(player.starts[good] + 100); assert.equal(player.state, 'refused'); await player.seek(1e9); assert.equal(player.state, 'refused'); await player.seek(-5); assert.equal(player.state, 'ready'); assert.equal(player.pos, 0);
  const two = [player.seek(8000), player.seek(2000)]; await Promise.all(two); assert.equal(player.pos, 2000, 'the last one asked for'); console.log('seek and pause ok');

  // ---------- cameras ----------
  await player.seek(3000); S.setLevel(JSON.parse(await (await ask(`api/level/${level}`)).text())); const at = { p: [0, 0, 0], r: [0, 0] }, camera = { position: { set: (...p) => { at.p = p; } }, rotation: { set: (...r) => { at.r = r; } } };
  const cams = cameras(player, () => ({ S, stand }), clock), id = ann.hi.id, spot = () => player.where(id, clock.wall - 80); cams.mode = 'follow'; cams.chosen = id;
  let near = 0, runs = 0; for (let k = 0; k < 300; k++) { player.advance(16.7); clock.run += 16.7; clock.wall = time; const w = spot(); if (!cams.place(camera) || !w || w.dead) continue; runs++; const far = Math.hypot(...at.p.map((x, j) => x - w.p[j])); if (far < 6 && Math.abs(Math.sin(at.r[1] - w.yaw)) < 0.5) near++; }
  assert(runs > 100 && near > runs * 0.95, `behind her in ${near} of ${runs}`); cams.takeOver(); cams.mode = 'free'; const p0 = [...at.p]; cams.move(5, 0, 0); cams.place(camera); assert(Math.abs(Math.hypot(...at.p.map((x, j) => x - p0[j])) - 5) < 1e-6, 'it flies on from there');
  cams.mode = 'auto'; clock.wall = time; cams.place(camera); assert(rec.who[cams.at], 'and it finds somebody by itself'); console.log('cameras ok\nall replay ok');
} catch (e) { console.error(`the server said:\n${fs.readFileSync(told, 'utf8')}`); throw e; } finally { srv?.kill(); await wait(300); fs.rmSync(tmp, { recursive: true, force: true }); }
process.exit(0);
