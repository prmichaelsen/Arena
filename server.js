// Arena host: serves the page, holds the connections and swaps the game while it runs.
// The game itself is sim.js (rules), level.js (map and guns) and public/ (browser side).
// Saving any of those updates every player in place. See README.md.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { roomCodes } from './room-codes.js';
import { MAX_TUTORIALS, isTutorial, opening, tutorialCode } from './public/tutorial-room.js';
import { isFirefight, opening as firefightOpening } from './public/firefight-room.js';
import { named, written } from './plain-names.js';

const PORT = +(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1'; // set HOST=0.0.0.0 to open it to the network
const here = path.dirname(fileURLToPath(import.meta.url));
const HOT = path.join(here, '.hot'), STATE = path.join(HOT, 'state.json');
fs.mkdirSync(HOT, { recursive: true });
fs.writeFileSync(path.join(HOT, 'package.json'), '{"type":"module"}');

// ---------- recording matches ----------
// Off unless ARENA_RECORD names a folder, and never needed for the game to run. See record/.
let rec = null;
if (process.env.ARENA_RECORD) try {
  rec = (await import('./record/recorder.js')).recorder(path.resolve(here, process.env.ARENA_RECORD), (room) => ({ level: playing(room), code: cur.code, v: cur.v }));
} catch (e) { console.error(`no match recording: ${e.stack}`); }
// Watching them: /replay, for whoever has the key. Off unless ARENA_REPLAY is set too. See replay/.
let replays = null;
if (rec && process.env.ARENA_REPLAY) try { replays = (await import('./replay/door.js')).door(path.resolve(here, process.env.ARENA_RECORD), here); } catch (e) { console.error(`no replays: ${e.stack}`); }

// ---------- rooms ----------
// Each room is a match of its own: its players, bots, scores, level and settings. Nothing
// sent in one room reaches another. Public rooms are filled by matchmaking; a private room
// is made by the first person to open its link, /r/<code>, and matchmaking never uses it.
// A new private room's code has 4 letters (room-codes.js) and a public one's 8 characters, so neither is ever taken for the other.
// A code may be typed in capitals or not.
const rooms = new Map(); // code -> room
const MAX_ROOMS = +(process.env.MAX_ROOMS || 20), RESERVED = 2; // private rooms cannot take the last places kept for the public game
const IDLE = +(process.env.ROOM_IDLE || 120000); // how long a room with nobody in it is kept, ms
const MAX_PLAYERS = 24; // as in sim.js
const CODE = /^[a-z0-9]{4,16}$/, plain = (code) => (typeof code === 'string' ? code.toLowerCase() : code);
const post = (ws, s) => { if (ws?.readyState === 1) ws.send(s); };
function open(code, priv, state = {}) {
  const room = { code, private: priv, state, sim: null, conns: new Map(), watchers: new Set(), since: Date.now() };
  room.net = {
    send: (id, m) => post(room.conns.get(id), JSON.stringify(m)),
    cast: (m) => {
      const s = JSON.stringify(m); for (const w of room.conns.values()) post(w, s); for (const w of room.watchers) post(w, s);
      rec?.cast(room, m, s);
      if (m.t === 'start') for (const p of people(room)) record(p.name);
    },
  };
  rooms.set(code, room);
  return room;
}
const people = (room) => Object.values(room.state.players || {}).filter((p) => !p.bot && !p.beast); // nor the creatures in it (creatures.js)
// the public room with the most people that still has a place, so a few players stay together
function busiest(space) {
  let best = null, most = -1;
  for (const r of rooms.values()) {
    const n = people(r).length;
    if (!r.private && n > most && (!space || n < MAX_PLAYERS)) { best = r; most = n; }
  }
  return best;
}
// Tutorial rooms, for one person each, are counted apart and take no places from the others (public/tutorial-room.js).
const counted = (tutorial) => [...rooms.values()].filter((r) => !!r.state.tutorial === tutorial);
function start(code, priv) {
  const own = isTutorial(code), others = counted(false);
  if (own ? counted(true).length >= MAX_TUTORIALS : others.length >= MAX_ROOMS || (priv && others.filter((r) => r.private).length >= MAX_ROOMS - RESERVED)) return null;
  const room = open(code, priv, own ? opening() : isFirefight(code) ? firefightOpening() : {}); // a firefight room: public/firefight-room.js
  room.sim = cur.mod.create(room.state, cur.level, room.net);
  return room;
}
const freshCode = () => { let c; do c = randomBytes(4).toString('hex'); while (rooms.has(c)); return c; };
const privateCode = roomCodes((c) => rooms.has(c));
// The room for someone arriving: the one in their link, else the one holding their place, else matchmaking.
function find(code, key, watch) {
  if (code) return rooms.get(code) || start(code, true);
  if (key) for (const r of rooms.values()) if (!r.private && people(r).some((p) => p.key === key)) return r;
  return busiest(!watch) || start(freshCode(), false);
}

// Whoever is let into a private room, a firefight or a tutorial is no longer in the public game, whichever way they came.
function leavePublic(key) {
  for (const r of rooms.values()) if (!r.private) for (const p of people(r)) if (p.key === key) {
    const line = r.conns.get(p.id); r.conns.delete(p.id); guard(() => r.sim.leave(p.id)); line?.close(4000, 'went to another room');
  }
}

// ---------- "<name> wins" for people, in the announcer's voice ----------
// The announcer's other lines are recorded in assets/voice/. A person's is made once, in the background,
// by tools/tts.sh, and kept. Where that cannot run, browsers say the general line instead.
const VOICE_ID = 'qVtAUsOVZH23NifAoDty'; // reflect's "Acknowledged" voice
const TTS = process.env.ARENA_TTS || path.join(here, 'tools/tts.sh');
const NAMES = path.join(here, 'assets/voice/names');
const making = new Map(), refused = new Map(); // name line -> when it failed
let queue = Promise.resolve(); // one call at a time
const winClip = (text) => path.join(NAMES, `${createHash('sha1').update(`${VOICE_ID}\n${text}`).digest('hex')}.mp3`);
function record(name) {
  const text = `${name} wins`, file = winClip(text);
  if (making.has(text) || Date.now() - refused.get(text) < 3600000 || fs.existsSync(file) || !fs.existsSync(TTS)) return;
  queue = queue.then(() => promisify(execFile)('sh', [TTS, text, file, VOICE_ID], { timeout: 60000 }))
    .catch((e) => { refused.set(text, Date.now()); console.error(`no clip for "${text}": ${String(e.stderr || e).trim().split('\n').at(-1)}`); })
    .then(() => { making.delete(text); });
  making.set(text, queue);
}

// ---------- versions ----------
// Every version is a frozen copy in .hot/<v>/, so the browser and the server always run
// matching files even while the originals are half way through being edited. It is written whole beside its place and then
// moved there, and never touched again, so an address /v/<v>/... has one content for ever, as browsers are told to keep it.
let cur = null, prev = null, lastV = 0;
const made = new Set(); // the copies this process wrote: it clears away only those, as another server started in this folder has its own
const KEEP = 8; // the newest copies stay: a page may still be fetching one when two updates follow each other quickly
// level.js can hold several levels; the game says which one is on. A room that does not exist yet shows the first.
const unopened = (kind) => (cur.blank ??= {})[kind] ??= cur.mod.create(kind === 'tutorial' ? opening() : kind === 'firefight' ? firefightOpening() : {}, cur.level, { send() {}, cast() {} });
const playing = (room, code) => (room?.sim ?? unopened(isTutorial(code) ? 'tutorial' : isFirefight(code) ? 'firefight' : '')).level;
const isLevel = (f) => /^levels?\.js$/.test(f);
// which files are the game, and in which order: replay/builds.js has to agree, or recordings made from then on cannot be replayed (replay/test.js says so)
const sourceFiles = () => [
  ...fs.readdirSync(here).filter((f) => f.endsWith('.js') && !['server.js', 'test.js', 'hot-test.js', 'rooms-test.js'].includes(f)),
  ...fs.readdirSync(path.join(here, 'public')).filter((f) => /\.(js|html|css)$/.test(f)).map((f) => `public/${f}`)];
const hash = (x) => createHash('sha1').update(x).digest('hex');

// the files as they are once nobody is writing them: a merge puts them down one after the other
async function settled() {
  const read = () => sourceFiles().map((f) => [f, fs.readFileSync(path.join(here, f))]), same = (a, b) => a.length === b.length && a.every(([f, x], i) => f === b[i][0] && x.equals(b[i][1]));
  let files = read();
  for (let i = 0; i < 25; i++) { await new Promise((r) => setTimeout(r, 200)); const now = read(); if (same(files, now)) break; files = now; }
  return files;
}
async function load() {
  const files = await settled();
  const code = hash(files.filter(([f]) => !isLevel(f)).map(([f, b]) => f + hash(b)).join());
  const levelHash = hash(files.filter(([f]) => isLevel(f)).map(([f, b]) => f + hash(b)).join());
  if (cur && cur.code === code && cur.levelHash === levelHash) return null;
  let v = Math.max(Date.now(), lastV + 1); while (fs.existsSync(path.join(HOT, String(v))) || fs.existsSync(path.join(HOT, `${v}.part`))) v++; // another server here may have had the same moment
  lastV = v; const dir = path.join(HOT, String(v)), part = `${dir}.part`;
  try {
    fs.mkdirSync(path.join(part, 'public'), { recursive: true });
    for (const [f, b] of files) fs.writeFileSync(path.join(part, f), b);
    // the browser files never run here, so at least make sure they parse
    if (cur?.code !== code) for (const [f] of files) if (f.startsWith('public/') && f.endsWith('.js')) await promisify(execFile)(process.execPath, ['--check', path.join(part, f)]);
    fs.renameSync(part, dir); made.add(String(v));
    const get = (f) => import(pathToFileURL(path.join(dir, f)).href);
    const mod = await get('sim.js');
    const level = JSON.parse(JSON.stringify((await get('trial-levels.js')).forThis((await get('level.js')).default))); // without the test levels, unless this server is for trying them
    mod.checkLevel(level);
    // a change to the level alone leaves the browser's code as it is
    return { v, codeV: cur?.code === code ? cur.codeV : v, code, levelHash, mod, level };
  } catch (e) { fs.rmSync(part, { recursive: true, force: true }); if (made.delete(String(v))) fs.rmSync(dir, { recursive: true, force: true }); throw e; }
}
function use(next) {
  // try every room on copies first: it throws before anything is replaced
  const trials = [...rooms.values()].map((room) => {
    const before = JSON.stringify(room.state), state = JSON.parse(before);
    return { room, before, state, sim: next.mod.create(state, next.level, room.net) };
  });
  if (!trials.length) next.mod.create({}, next.level, { send() {}, cast() {} });
  const old = cur;
  for (const t of trials) Object.assign(t.room, { state: t.state, sim: t.sim });
  cur = Object.assign(next, { since: Date.now() });
  if (!old) return;
  prev = Object.assign(old, { states: new Map(trials.map((t) => [t.room.code, t.before])) });
  for (const room of rooms.values()) {
    if (old.codeV !== cur.codeV) room.net.cast({ t: 'code', v: cur.codeV, level: playing(room) });
    else if (old.levelHash !== cur.levelHash) room.net.cast({ t: 'level', level: playing(room) });
  }
  const mine = [...made].slice(0, -KEEP), stale = (d) => mine.includes(d) || Date.now() - parseInt(d) > 7 * 86400000; // or left behind long ago by one that is gone
  for (const d of fs.readdirSync(HOT)) if (/^\d+(\.part)?$/.test(d) && stale(d) && ![cur.v, cur.codeV, prev.v, prev.codeV].includes(+d)) { fs.rmSync(path.join(HOT, d), { recursive: true, force: true }); made.delete(d); }
}
function report(ok, text) {
  console.log(`${new Date().toISOString()} ${ok ? 'live' : 'REFUSED'}: ${text}`);
  fs.writeFileSync(path.join(HOT, 'status.json'), JSON.stringify({ ok, text, at: new Date().toISOString(), version: cur?.v, code: cur?.codeV }, null, 1));
}
// Run a piece of the game. If a version breaks soon after going live, go back to the last one.
function guard(f) {
  try { return f(); } catch (e) {
    if (prev && Date.now() - cur.since < 15000) {
      const bad = cur, good = prev; prev = null;
      cur = Object.assign(good, { since: Date.now(), code: bad.code, levelHash: bad.levelHash });
      for (const room of rooms.values()) {
        room.state = JSON.parse(good.states.get(room.code) || '{}');
        for (const p of Object.values(room.state.players || {})) if (!p.bot && !p.beast && !room.conns.has(p.id)) p.away ||= Date.now() + 30000;
        room.sim = good.mod.create(room.state, good.level, room.net);
        room.net.cast({ t: 'code', v: cur.codeV, level: playing(room) });
      }
      report(false, `went back to the last good version after: ${e.stack}`);
    } else if (Date.now() - (guard.said || 0) > 5000) { guard.said = Date.now(); console.error(e); }
  }
}
let timer = 0, busy = false, again = false;
async function refresh() {
  if (busy) { again = true; return; }
  busy = true;
  try {
    const next = await load();
    if (next) { const was = cur; use(next); report(true, was.codeV === next.codeV ? 'level updated' : 'code updated'); }
  } catch (e) { report(false, e.stderr || e.stack || String(e)); }
  busy = false;
  if (again) { again = false; refresh(); }
}
const own = hash(fs.readFileSync(path.join(here, 'server.js')));
async function changed(file) {
  clearTimeout(timer); timer = setTimeout(refresh, 200);
  // this file cannot swap itself: under run.sh it saves the game, exits and comes straight back
  if (file !== 'server.js' || !process.env.SUPERVISED) return;
  await new Promise((r) => setTimeout(r, 300));
  try {
    if (hash(fs.readFileSync(path.join(here, file))) === own) return;
    await promisify(execFile)(process.execPath, ['--check', path.join(here, file)]);
    quit();
  } catch (e) { report(false, e.stderr || String(e)); }
}

// ---------- surviving a restart ----------
const packed = () => JSON.stringify({ at: Date.now(), rooms: [...rooms.values()].map((r) => ({ code: r.code, private: r.private, state: r.state })) });
let saving = false;
setInterval(() => {
  if (saving || !cur) return;
  saving = true;
  fs.writeFile(STATE + '.tmp', packed(), { mode: 0o600 }, (e) => { if (!e) try { fs.renameSync(STATE + '.tmp', STATE); } catch { /* next time */ } saving = false; });
}, 1000);
function quit() { fs.writeFileSync(STATE, packed(), { mode: 0o600 }); if (rec?.flush() === false) process.kill(process.pid, 'SIGKILL'); process.exit(0); }
process.on('SIGTERM', quit); process.on('SIGINT', quit);
try {
  const old = JSON.parse(fs.readFileSync(STATE, 'utf8'));
  if (Date.now() - old.at < 60000) {
    // a match saved before there were rooms becomes a public one
    for (const r of old.rooms || [{ code: randomBytes(4).toString('hex'), private: false, state: old.state }]) {
      for (const p of Object.values(r.state.players || {})) if (!p.bot && !p.beast) p.away = Date.now() + 30000;
      open(r.code, r.private, r.state).restored = Object.keys(r.state.players || {});
    }
  }
} catch { /* first run */ }

// ---------- web page ----------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const server = http.createServer(async (req, res) => {
  try {
    let url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (url === '/health') {
      res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
      return res.end('ok');
    }
    if (url === '/wins') { // waits for a clip that is being made
      const text = `${new URL(req.url, 'http://x').searchParams.get('name')} wins`;
      await making.get(text);
      const body = await fs.promises.readFile(winClip(text));
      res.writeHead(200, { 'content-type': 'audio/mpeg', 'cache-control': 'max-age=86400' });
      return res.end(body);
    }
    if (url === '/boot') {
      const code = plain(new URL(req.url, 'http://x').searchParams.get('room'));
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ v: cur.codeV, level: playing(code ? rooms.get(code) : busiest(true), code) }));
    }
    if (url === '/tutorial') { // a code for a new tutorial room, or none when all are in use
      const full = counted(true).length >= MAX_TUTORIALS;
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify(full ? { full } : { code: tutorialCode(() => randomBytes(4).toString('hex'), (c) => rooms.has(c)) }));
    }
    if (url === '/room') { // a code for a new private room
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ code: privateCode() }));
    }
    if (replays && /^\/replay(\/|$)/.test(url)) return replays(req, res);
    if (url === '/' || /^\/r\/[a-z0-9]{4,16}\/?$/i.test(url)) url = '/index.html';
    const frozen = url.match(/^\/v\/(\d+)(-\d+)?(\/.*)$/), again = frozen?.[2]; // with -<k>, under plain names: public/arrive.js asks so after a first try that failed
    const [root, rest] = url.startsWith('/three/') ? [path.join(here, 'node_modules/three/'), url.slice(7)]
      : url.startsWith('/assets/') ? [path.join(here, 'assets/'), url.slice(8)]
      : frozen ? [path.join(HOT, frozen[1], 'public/'), again ? named(frozen[3].slice(1)) : frozen[3].slice(1)]
        : [path.join(HOT, String(cur.codeV), 'public/'), url.slice(1)];
    const file = path.resolve(root, rest);
    if (!file.startsWith(root)) throw new Error('outside root');
    let body = await fs.promises.readFile(file);
    if (again && file.endsWith('.js')) body = written(body.toString());
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': url.startsWith('/assets/') ? 'max-age=86400' : frozen ? 'max-age=31536000, immutable' : 'no-cache' });
    res.end(body);
  } catch { res.writeHead(404, { 'cache-control': 'no-store' }); res.end('not found'); } // a file asked for just before it landed would otherwise stay away for the minutes a cache keeps this answer
});
const wss = new WebSocketServer({ server, maxPayload: 2048 });
wss.on('connection', (ws) => {
  let id = 0, room = null;
  ws.on('error', () => {});
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (id) { if (room.conns.get(id) === ws) guard(() => room.sim.message(id, m)); return; }
    if (m.t !== 'join' || room) return;
    m.room = plain(m.room);
    if (m.room != null && !(typeof m.room === 'string' && CODE.test(m.room))) return ws.close();
    if (!m.watch && (typeof m.key !== 'string' || !/^[\w-]{16,64}$/.test(m.key))) return ws.close();
    const away = (why) => { post(ws, JSON.stringify({ t: 'full', why })); ws.close(); }; // from a tutorial room
    if (m.watch && isTutorial(m.room)) return away('taken');
    const there = guard(() => find(m.room, m.watch ? null : m.key, m.watch));
    if (!there) return isTutorial(m.room) ? away('full') : post(ws, '{"t":"full"}');
    if (there.state.tutorial && (there.state.owner ??= m.key) !== m.key) return away('taken'); // it stays theirs for as long as the room is kept
    const hi = { t: 'hi', v: cur.codeV, level: playing(there), room: there.code };
    if (m.watch) { room = there; room.watchers.add(ws); post(ws, JSON.stringify({ ...hi, id: 0 })); guard(() => room.sim.roster()); return; }
    const got = guard(() => there.sim.join(m.name, m.key));
    if (!got) return post(ws, '{"t":"full"}');
    room = there; id = got.id; if (room.private) leavePublic(m.key);
    const older = room.conns.get(id); room.conns.set(id, ws);
    older?.close(4000, 'opened elsewhere');
    post(ws, JSON.stringify({ ...hi, id, resumed: got.resumed }));
    guard(() => room.sim.enter(id, got.resumed));
    const me = room.state.players[id]; if (me && !room.state.tutorial) record(me.name);
  });
  ws.on('close', () => {
    room?.watchers.delete(ws);
    if (id && room.conns.get(id) === ws) { room.conns.delete(id); guard(() => room.sim.away(id)); }
  });
});

const first = await load();
for (const room of rooms.values()) room.sim = first.mod.create(room.state, first.level, room.net); // rooms saved before a restart
cur = Object.assign(first, { since: Date.now() });
let last = performance.now();
setInterval(() => {
  const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
  const now = Date.now();
  for (const room of rooms.values()) {
    // a room with nobody in it stands still, and goes after a while
    if (!room.conns.size && !room.watchers.size && !people(room).length) {
      if (now - room.since > IDLE) rooms.delete(room.code);
      continue;
    }
    room.since = now;
    guard(() => room.sim.tick(dt, now));
  }
}, 1000 / 60);
for (const d of [here, path.join(here, 'public')]) fs.watch(d, (_, f) => { if (f && /\.(js|html|css)$/.test(f)) changed(d === here ? f : `public/${f}`); });
server.listen(PORT, HOST, () => { report(true, 'started'); console.log(`arena on http://${HOST}:${PORT}`); });
