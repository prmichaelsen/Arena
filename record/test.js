// The match recorder, the match log and the where-was-I lookup: `node record/test.js`.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import level from '../level.js';
import * as sim from '../sim.js';
import * as S from '../public/shared.js';
import { closest, find, target, when } from '../tools/where.js';
import { level as levelOf, read, recordings } from './read.js';
import { LIMITS, writer } from './writer.js';

const root = path.join(import.meta.dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-record-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { const x = await f(); if (x) return x; await wait(20); } throw new Error(`timed out: ${what}`); };
const real = Date.now, copy = (x) => JSON.parse(JSON.stringify(x));
const logText = (dir) => { try { return fs.readdirSync(path.join(dir, 'log')).sort().map((f) => fs.readFileSync(path.join(dir, 'log', f), 'utf8')).join(''); } catch { return ''; } };
// Frags as someone reading only the log would count them. `after(line, frags)` sees each line.
function count(text, after = () => {}) {
  let frags = {};
  for (const line of text.trim().split('\n')) {
    const [, , , , kind, rest] = line.match(/^(\S+) (\S+) \[(.+?)\] (\w+) +(.*)$/);
    if (kind === 'start') frags = {};
    if (kind === 'scores') frags = Object.fromEntries([...rest.matchAll(/#(\d+) (\d+)/g)].map((m) => [m[1], +m[2]]));
    if (kind === 'kill') { const by = rest.match(/#(\d+) >/)[1]; frags[by] = (frags[by] || 0) + 1; }
    after(kind, frags, rest);
  }
  return frags;
}

// ---------- a match on a clock of its own ----------
function match(dir, { st = { bots: 6 }, limits, restored, at = Date.UTC(2026, 0, 5, 12) } = {}) {
  let now = at; Date.now = () => now;
  const frames = [], events = [], says = [], w = writer(dir, limits, (s) => says.push(s));
  const net = { send() {}, cast(m) { m = copy(m); if (m.t === 's') frames.push({ m, at: now, people: people() }); else events.push({ at: now, m }); if (m.t === 'level') about(); if (m.t !== 'chat' && m.t !== 'level') w.take({ room: 'test', at: now, s: JSON.stringify(m) }); } };
  const people = () => Object.values(st.players).filter((p) => !p.bot && !p.paused && !p.away).length;
  const L = copy(level); L.rules.fragLimit = 8;
  const g = sim.create(st, L, net);
  const about = (first = false) => w.take({ room: 'test', at: now, about: JSON.stringify({ level: g.level, code: 'c0de', v: 7 }), first, restored });
  about(true);
  const run = (s, each = () => {}) => { for (let i = 0; i < s * 60; i++) { now += i % 3 ? 17 : 16; each(i); g.tick(1 / 60, now); } };
  return { w, g, st, frames, events, says, run, skip: (ms) => { now += ms; }, get now() { return now; },
    join: (name, key = name) => { const { id } = g.join(name, key); g.enter(id, false); return id; }, scores: () => Object.fromEntries(Object.values(st.players).filter((p) => p.frags).map((p) => [p.id, p.frags])) };
}
const all = (dir) => recordings(dir).flatMap(({ file }) => [...read(file)]);
const none = (o) => Object.fromEntries(Object.entries(o).filter(([, n]) => n));

try {
  {
    const dir = path.join(tmp, 'a'), g = match(dir);
    g.run(20);
    assert.equal(recordings(dir).length, 0, 'bots alone are not recorded'); assert.equal(logText(dir), '');
    g.frames.length = g.events.length = 0;
    const ann = g.join('Ann'), p = () => g.st.players[ann];
    // Ann runs about and shoots, so that there are people's own movements and shots too
    const play = (i) => { if (p().dead) return; g.g.message(ann, { t: 'm', e: p().epoch, p: [Math.sin(i / 40) * 9 - 9, 0.5, 24 + Math.cos(i / 40)], v: [0, 0, 0], yaw: i / 50 % 6, pitch: Math.sin(i / 30), c: i % 200 > 150 });
      if (i % 90 === 0) g.g.message(ann, { t: 'fire', w: 'rocket', d: [0, -0.2, -1] }); };
    g.run(60, play);
    g.g.message(ann, { t: 'chat', text: 'a secret plan' });
    const from = g.frames.length; g.g.message(ann, { t: 'pause', on: true }); g.run(20); g.g.message(ann, { t: 'pause' });
    const to = g.frames.length; g.run(60, play); g.g.message(ann, { t: 'choose', id: 'foundry' }); g.run(60, play); g.w.flush();

    const got = all(dir), frames = got.filter((x) => x.ps), want = g.frames.filter((f) => f.people);
    assert.equal(to - from, 600); assert.equal(want.length, g.frames.length - 600);
    assert(frames.length >= want.length - 1 && !frames.some((f) => f.at > g.frames[from].at && f.at < g.frames[to].at), 'every frame while she plays, and none while she is paused');
    const were = new Map(want.map((f) => [f.m.now, f.m]));
    for (const f of frames) { const m = were.get(f.at); assert.deepEqual(copy(f.ps), copy(m.ps)); assert.deepEqual(f.items, m.items); const { t, now, items, ps, ...other } = m; assert.deepEqual(none(f.other), none(other)); }
    const gaps = frames.slice(1).map((f, i) => f.at - frames[i].at).filter((d) => d < 1000); assert(Math.abs(gaps.reduce((a, b) => a + b) / gaps.length - 1000 / 30) < 1, '30 a second');
    for (const t of ['rail', 'rocket', 'boom', 'kill', 'item']) {
      const has = got.filter((x) => x.event?.t === t), had = g.events.filter((e) => e.m.t === t && !(e.at > g.frames[from].at && e.at <= g.frames[to].at) && e.at > want[0].at);
      assert(had.length, `there were ${t}s`); assert.deepEqual(has.map((x) => [x.at, x.event]), had.map((e) => [e.at, e.m]), `each ${t} is kept`);
    }
    assert.deepEqual([...new Set(frames.map((f) => f.level.id))], ['orbit', 'foundry']);
    assert.equal(levelOf(dir, frames.at(-1).level.hash).name, 'Foundry'); assert.equal(levelOf(dir, frames[0].level.hash).name, 'Orbit');
    assert.equal(frames[0].code, 'c0de'); assert.match(frames[0].commit, /^[0-9a-f]{40}$/);
    console.log('recording ok');

    // the log, counted by itself, says what the scoreboard says: at the end, and at each win
    const text = logText(dir), kinds = {}; let wins = 0;
    const end = count(text, (kind, frags, rest) => { kinds[kind] = (kinds[kind] || 0) + 1; if (kind === 'win') { wins++; assert.deepEqual(none(Object.fromEntries([...rest.matchAll(/#(\d+) (\d+)/g)].map((m) => [m[1], +m[2]]))), none(frags)); assert.equal(Math.max(...Object.values(frags)), 8); } });
    assert.deepEqual(none(end), g.scores(), 'frags counted from the log');
    assert.equal(kinds.scores, 1, 'only the first look needed the scoreboard'); assert(wins && kinds.win === g.events.filter((e) => e.m.t === 'over').length);
    assert.equal(kinds.start, g.events.filter((e) => e.m.t === 'start').length); assert.match(text, /join {3}Ann#\d+\n/); assert.match(text, /level {2}\w+ > Foundry\n/);
    // she drops, and leaves the match
    g.g.away(ann); g.run(12); assert.match(logText(dir), /leave {2}Ann#\d+\n$/, 'nothing is logged once she has left');
    const was = fs.readdirSync(path.join(dir, 'rec')).length, size = all(dir).length; g.run(20); g.w.flush(); assert.equal(all(dir).length, size); assert.equal(fs.readdirSync(path.join(dir, 'rec')).length, was);
    // neither what was said nor anyone's join key is anywhere
    const everything = text + recordings(dir).map(({ file }) => JSON.stringify([...read(file)])).join(''); assert(!/secret plan|"key"/.test(everything));
    Date.now = real; console.log('match log ok');

    // a file that was cut off in the middle of a write still gives all that came before
    const { file } = recordings(dir)[0], data = fs.readFileSync(file), before = [...read(file)];
    fs.writeFileSync(file, data.subarray(0, data.length - 100)); const less = [...read(file)];
    assert(less.length > before.length - 400 && less.length < before.length); assert.deepEqual(less.slice(0, -400), before.slice(0, less.length - 400));
    console.log('cut-off file ok');
  }
  { // a new server half way through a match: the first one's work stays as it was, and counting goes on
    const dir = path.join(tmp, 'b'), one = match(dir); one.join('Bob'); one.run(40); one.w.flush();
    const { file } = recordings(dir)[0], data = fs.readFileSync(file), scores = one.scores();
    const two = match(dir, { st: copy(one.st), restored: Object.keys(one.st.players), at: one.now + 1000 }); two.g.roster(); two.run(30); two.w.flush();
    assert(fs.readFileSync(file).equals(data)); assert.equal(recordings(dir).length, 2);
    const text = logText(dir); assert.match(text, /scores after a restart: /); assert.equal(text.match(/join {3}Bob/g).length, 1, 'he did not join twice');
    assert(Object.keys(scores).length); assert.deepEqual(none(count(text)), two.scores());
    Date.now = real; console.log('restart ok');
  }
  { // three days, and the limit on size
    const dir = path.join(tmp, 'c'), g = match(dir, { limits: { file: 20000 } }); g.join('Cat'); g.run(130); g.w.flush();
    const day = 86400000, first = recordings(dir); assert(first.length >= 5, `${first.length} files`);
    const log = path.join(dir, 'log'), rec = path.join(dir, 'rec'); fs.writeFileSync(path.join(rec, 'notes.txt'), 'mine');
    for (const f of fs.readdirSync(path.join(dir, 'levels'))) fs.utimesSync(path.join(dir, 'levels', f), new Date(g.now), new Date(g.now));
    g.skip(3 * day - 70000); g.w.prune(); const kept = recordings(dir); assert(kept.length && kept.length < first.length, 'the oldest go first'); assert(kept.every((f) => g.now - f.start < 3 * day) && first.slice(0, -kept.length).every((f) => g.now - f.start >= 3 * day));
    g.skip(71000); g.w.prune(); assert.equal(recordings(dir).length, 0, 'gone after 3 days'); assert.equal(fs.readdirSync(path.join(dir, 'levels')).length, 0);
    assert.equal(fs.readdirSync(log).length, 1, 'the log is kept for longer'); g.skip(26 * day); g.w.prune(); assert.equal(fs.readdirSync(log).length, 1); g.skip(3 * day); g.w.prune(); assert.equal(fs.readdirSync(log).length, 0);
    assert.equal(fs.readFileSync(path.join(rec, 'notes.txt'), 'utf8'), 'mine', 'files of other kinds are left alone');
    assert.equal(LIMITS.keep, 3 * day); assert.equal(LIMITS.cap, 1e9);
    Date.now = real;
    const cap = 150000, d = path.join(tmp, 'd'), h = match(d, { limits: { file: 10000, cap } }); h.join('Dan');
    const used = () => ['rec', 'levels'].flatMap((k) => fs.readdirSync(path.join(d, k)).map((f) => fs.statSync(path.join(d, k, f)).size)).reduce((a, b) => a + b, 0);
    let most = 0, start = null; for (let i = 0; i < 30; i++) { h.run(10); start ??= recordings(d)[0]?.start; most = Math.max(most, used()); }
    h.w.flush(); assert(most <= cap && most > cap * 0.7, `${most} of ${cap}`); assert(recordings(d)[0].start > start, 'the oldest made room'); assert(all(d).at(-1).at > h.now - 200, 'and the newest is there'); assert.equal(h.says.length, 0);
    Date.now = real; console.log('3 days and size limit ok');
  }
  { // a disk that refuses only costs the recording
    const dir = path.join(tmp, 'e'), g = match(dir); g.join('Eve'); g.run(8); fs.rmSync(path.join(dir, 'rec'), { recursive: true }); fs.writeFileSync(path.join(dir, 'rec'), 'in the way');
    g.run(20); assert(g.says.length); fs.rmSync(path.join(dir, 'rec')); g.run(20); g.w.flush(); assert(all(dir).length > 400, 'it carries on once it can');
    Date.now = real; console.log('write errors ok');
  }
  assert.equal(when('10:08:48', Date.UTC(2026, 0, 5, 12)), Date.UTC(2026, 0, 5, 10, 8, 48)); assert.equal(when('9:08', Date.UTC(2026, 0, 5, 8)), Date.UTC(2026, 0, 4, 9, 8));
  assert.equal(when('2026-01-05T10:08:48.5Z'), Date.UTC(2026, 0, 5, 10, 8, 48, 500)); assert.equal(when('-30', 100000), 70000);

  { // crates and sloped ground, which stop a ray without being boxes
    const s = S.allLevels(level).find((l) => l.id === 'sunder'), c = s.crates[0].p, look = (cr) => target(s, { ps: [], who: [], other: { cr } }, [1, c[0], c[1] + 4, c[2], 0, -Math.PI / 2, 100, 0, 0, 0, 0, {}, 0]);
    assert.equal(look(null).what.kind, 'crate'); assert.equal(look(1).what.kind, 'box', 'gone once it has blown up');
    const hill = { ...s, boxes: [...s.boxes], crates: [], ground: { x: -300, z: -300, step: 600, w: 2, d: 2, h: [40, 40, 40, 40] } };
    assert.equal(target(hill, { ps: [], who: [], other: {} }, [1, 0, 50, 0, 0, -Math.PI / 2, 100, 0, 0, 0, 0, {}, 0]).what.kind, 'ground');
  }

  // ---------- the real server ----------
  const PORT = +(process.env.TEST_PORT ?? 3914), dir = path.join(tmp, 'game'), rec = path.join(dir, '.record'); fs.mkdirSync(dir);
  for (const f of fs.readdirSync(root)) if (/\.js$|^(public|record|tools|run\.sh|package\.json)$/.test(f)) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'));
  let srv; const told = path.join(tmp, 'server.log'), out = fs.openSync(told, 'a');
  const taken = () => fetch(`http://127.0.0.1:${PORT}/health`).then(() => true, () => false);
  const up = async (env) => { assert(!await taken(), `another server has port ${PORT}: set TEST_PORT to a free one`); srv = spawn('./run.sh', { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 0, ARENA_TTS: '/dev/null/none', ARENA_RECORD: '', ...env }, stdio: ['ignore', out, out] }); await answers(); };
  const answers = () => until(async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/health`)).ok; } catch { return false; } }, 'server up', 60000); // building the levels alone takes longer than 10 s on a busy box
  const down = async () => { const gone = new Promise((r) => srv.once('exit', r)); srv.kill(); await gone; };
  async function client(name, key = randomUUID()) {
    const c = { key, log: [], ws: new WebSocket(`ws://127.0.0.1:${PORT}`), say: (m) => c.ws.send(JSON.stringify(m)) };
    c.ws.on('error', () => {}); c.ws.on('close', () => { c.closed = true; }); c.ws.on('message', (d) => { const m = JSON.parse(d); c.log.push(m); c[m.t] = m; });
    await until(() => c.ws.readyState === 1, 'connection'); c.say({ t: 'join', name, key }); await until(() => c.spawn || c.resume, 'joined');
    c.stand = async (p, yaw = 0, pitch = 0) => { c.say({ t: 'm', e: (c.spawn || c.resume).e, p, v: [0, 0, 0], yaw, pitch }); await until(() => { const r = c.s?.ps.find((r) => r[0] === c.hi.id); return r && Math.hypot(r[1] - p[0], r[2] - p[1], r[3] - p[2]) < 0.02 && Math.abs(r[4] - yaw) < 0.002 && Math.abs(r[5] - pitch) < 0.002; }, 'standing').catch((e) => { throw new Error(`${e.message} at ${p}: closed ${c.closed}, row ${JSON.stringify(c.s?.ps.find((r) => r[0] === c.hi.id))}, last ${c.log.slice(-4).map((m) => m.t)}, ${c.log.filter((m) => m.t !== 's' && m.t !== 'who').map((m) => JSON.stringify(m).slice(0, 90)).slice(-8).join(' ')}`); }); await wait(300); return Date.now() - 150; };
    return c;
  }
  try {
    await up(); let a = await client('Ann'); await wait(500); a.ws.close(); await down(); assert(!fs.existsSync(rec), 'off unless asked for');

    await up({ ARENA_RECORD: '.record' });
    a = await client('Ann'); const b = await client('Bob');
    a.say({ t: 'choose', id: 'foundry' }); await until(() => a.level?.level.id === 'foundry' && a.start, 'on Foundry', 9000); await until(() => b.log.filter((m) => m.t === 'spawn').length === 2, 'both there');
    // Foundry's west wall is 1 m thick with its middle at x -32.5, so its near side is at x -32; Bob stands 6 m north of Ann
    await b.stand([-28, 0, 9]);
    const t1 = await a.stand([-28, 0, 15], Math.PI / 2, 0), t2 = await a.stand([-28, 0, 15], 0, 0), t3 = await a.stand([-26, 0, 5], 0.3, -Math.PI / 2);
    await b.stand([-20, 4.2, -21]);
    const hold = await until(() => { const x = find(rec, t3, { name: 'ann' })[0]; return x?.frames.at(-1).at > t3 && x; }, 'on disk within seconds', 12000);
    const look = (t, who = hold) => { const x = closest(who.frames, t); return { row: x.row, l: levelOf(rec, x.f.level.hash), ...target(levelOf(rec, x.f.level.hash), x.f, x.row) }; };
    const one = look(t1), near = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 0.03);
    assert.equal(one.l.name, 'Foundry'); assert(near(one.row.slice(1, 4), [-28, 0, 15])); assert(near(one.at, [-32, 1.6, 15]), `${one.at}`);
    assert.equal(one.what.kind, 'box'); assert.deepEqual([one.what.box.min, one.what.box.max], [[-33, 0, -25], [-32, 14, 25]]); assert.match(one.what.text, /^the east side of a box 1 wide, 14 high, 50 deep/);
    const two = look(t2); assert.equal(two.what.kind, 'fighter'); assert.equal(two.what.id, b.hi.id);
    const three = look(t3); assert(near(three.at, [-26, 0, 5])); assert.match(three.what.text, /^the top of a box 66 wide/);
    const said = execFileSync(process.execPath, ['tools/where.js', new Date(t1).toISOString(), 'Ann'], { cwd: dir }).toString();
    assert.match(said, /^Ann#\d+ on Foundry/); assert.match(said, /stood at {3}x -28, y 0, z 15/); assert.match(said, /facing {5}west, level/); assert.match(said, /it meets it at x -32, y 1.6, z 15, 4 m away/); assert.match(said, /\+1 s/);
    assert.match(execFileSync(process.execPath, ['tools/where.js', 'now'], { cwd: dir }).toString(), /^Ann#[^]*\n\nBob#/, 'now, and everyone');
    console.log('where-was-I ok');

    // not to be had through the web server
    for (const u of ['/.record/', `/.record/log/${new Date().toISOString().slice(0, 10)}.log`, '/v/1/..%2f..%2f.record/', '/assets/..%2f.record%2flog', '/record/writer.js']) assert.equal((await fetch(`http://127.0.0.1:${PORT}${u}`)).status, 404, u);

    // the rules are swapped, then the server restarts, then it is killed outright: all that was recorded stays readable
    const edit = (f) => fs.appendFileSync(path.join(dir, f), '\n// touched\n');
    edit('sim.js'); await until(() => a.code, 'rules swapped', 90000); await wait(700);
    const codes = () => new Set(recordings(rec).flatMap(({ file }) => [...read(file)]).filter((x) => x.ps).map((x) => x.code));
    const t4 = Date.now(); edit('server.js'); await until(() => a.closed, 'restarting', 90000); const t5 = Date.now(); await answers();
    const last = recordings(rec).flatMap(({ file }) => [...read(file)]).filter((x) => x.ps && x.at < t5).at(-1).at;
    assert(last >= t4 && t5 - last < 400, `recorded until ${t5 - last} ms before the restart`); assert.equal(codes().size, 2, 'both versions');
    a = await client('Ann', a.key); assert(a.hi.resumed); const t6 = await a.stand([-28, 0, 12], 0, 0);
    await until(() => find(rec, t6, { name: 'Ann' })[0]?.frames.at(-1).at > t6, 'recording again', 12000);
    const whole = recordings(rec).map(({ file }) => [...read(file)].length); assert.equal(whole.length, 2);
    execFileSync('pkill', ['-9', '-P', String(srv.pid)]); await answers(); await wait(500);
    recordings(rec).slice(0, 2).forEach(({ file }, i) => assert([...read(file)].length >= whole[i]));
    const text = logText(rec); assert.equal(text.match(/join {3}Ann/g).length, 1); assert.match(text, /level {2}\w+ > Foundry/); assert.match(text, /start {2}a new match on Foundry/);
    await down(); console.log('live changes, restart and kill ok');

    // a folder that cannot be made, and one where Node's mkdir never returns: the game is played, and restarts, all the same
    for (const nowhere of ['/dev/null/arena', '/proc/arena']) {
      await up({ ARENA_RECORD: nowhere }); a = await client('Ann', a.key); const n = a.log.length; await wait(1000); assert(a.log.length > n + 20 && !a.closed);
      a.ws.close(); const t = Date.now(); await down(); assert(Date.now() - t < 4000, 'it stops when told to');
    }
    console.log('no disk, still a game ok\nall record ok');
  } catch (e) { console.error(`the server said:\n${fs.readFileSync(told, 'utf8')}\nthe log:\n${logText(rec)}`); throw e; } finally { srv?.kill(); }
} finally { Date.now = real; await wait(300); fs.rmSync(tmp, { recursive: true, force: true }); }
process.exit(0);
