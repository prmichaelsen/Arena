// Arena host: serves the page, holds the connections and swaps the game while it runs.
// The game itself is sim.js (rules), level.js (map and guns) and public/ (browser side).
// Saving any of those updates every player in place. See README.md.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';

const PORT = +(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1'; // set HOST=0.0.0.0 to open it to the network
const here = path.dirname(fileURLToPath(import.meta.url));
const HOT = path.join(here, '.hot'), STATE = path.join(HOT, 'state.json');
fs.mkdirSync(HOT, { recursive: true });
fs.writeFileSync(path.join(HOT, 'package.json'), '{"type":"module"}');

// ---------- connections ----------
const conns = new Map(), watchers = new Set(); // player id -> socket; spectator sockets
const post = (ws, s) => { if (ws?.readyState === 1) ws.send(s); };
const net = {
  send: (id, m) => post(conns.get(id), JSON.stringify(m)),
  cast: (m) => {
    const s = JSON.stringify(m); for (const w of conns.values()) post(w, s); for (const w of watchers) post(w, s);
    if (m.t === 'start') for (const p of Object.values(state.players)) if (!p.bot) record(p.name);
  },
};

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
// matching files even while the originals are half way through being edited.
let cur = null, prev = null, state = {}, lastV = 0;
const playing = () => cur.sim.level ?? cur.level; // level.js can hold several levels; the game says which one is on
const isLevel = (f) => /^levels?\.js$/.test(f);
const sourceFiles = () => [
  ...fs.readdirSync(here).filter((f) => f.endsWith('.js') && !['server.js', 'test.js', 'hot-test.js'].includes(f)),
  ...fs.readdirSync(path.join(here, 'public')).filter((f) => /\.(js|html|css)$/.test(f)).map((f) => `public/${f}`)];
const hash = (x) => createHash('sha1').update(x).digest('hex');

async function load() {
  const files = sourceFiles().map((f) => [f, fs.readFileSync(path.join(here, f))]);
  const code = hash(files.filter(([f]) => !isLevel(f)).map(([f, b]) => f + hash(b)).join());
  const levelHash = hash(files.filter(([f]) => isLevel(f)).map(([f, b]) => f + hash(b)).join());
  if (cur && cur.code === code && cur.levelHash === levelHash) return null;
  const v = lastV = Math.max(Date.now(), lastV + 1), dir = path.join(HOT, String(v));
  fs.mkdirSync(path.join(dir, 'public'), { recursive: true });
  for (const [f, b] of files) fs.writeFileSync(path.join(dir, f), b);
  try {
    // the browser files never run here, so at least make sure they parse
    if (cur?.code !== code) for (const [f] of files) if (f.startsWith('public/') && f.endsWith('.js')) await promisify(execFile)(process.execPath, ['--check', path.join(dir, f)]);
    const get = (f) => import(pathToFileURL(path.join(dir, f)).href);
    const mod = await get('sim.js');
    const level = JSON.parse(JSON.stringify((await get('level.js')).default));
    mod.checkLevel(level);
    // a change to the level alone leaves the browser's code as it is
    return { v, codeV: cur?.code === code ? cur.codeV : v, code, levelHash, mod, level };
  } catch (e) { fs.rmSync(dir, { recursive: true, force: true }); throw e; }
}
function use(next) {
  const before = JSON.stringify(state);
  const trial = JSON.parse(before);
  const sim = next.mod.create(trial, next.level, net); // throws before anything is replaced
  const old = cur;
  state = trial; cur = Object.assign(next, { sim, since: Date.now() });
  if (!old) return;
  prev = Object.assign(old, { state: before });
  if (old.codeV !== cur.codeV) net.cast({ t: 'code', v: cur.codeV, level: playing() });
  else if (old.levelHash !== cur.levelHash) net.cast({ t: 'level', level: playing() });
  for (const d of fs.readdirSync(HOT)) if (/^\d+$/.test(d) && ![cur.v, cur.codeV, prev.v, prev.codeV].includes(+d)) fs.rmSync(path.join(HOT, d), { recursive: true, force: true });
}
function report(ok, text) {
  console.log(`${new Date().toISOString()} ${ok ? 'live' : 'REFUSED'}: ${text}`);
  fs.writeFileSync(path.join(HOT, 'status.json'), JSON.stringify({ ok, text, at: new Date().toISOString(), version: cur?.v, code: cur?.codeV }, null, 1));
}
// Run a piece of the game. If a version breaks soon after going live, go back to the last one.
function guard(f) {
  try { return f(); } catch (e) {
    if (prev && Date.now() - cur.since < 15000) {
      const bad = cur, good = prev; cur = bad; prev = null;
      state = JSON.parse(good.state);
      for (const p of Object.values(state.players)) if (!p.bot && !conns.has(p.id)) p.away ||= Date.now() + 30000;
      cur = Object.assign(good, { sim: good.mod.create(state, good.level, net), since: Date.now(), code: bad.code, levelHash: bad.levelHash });
      net.cast({ t: 'code', v: cur.codeV, level: playing() });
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
const packed = () => JSON.stringify({ at: Date.now(), state });
let saving = false;
setInterval(() => {
  if (saving || !cur) return;
  saving = true;
  fs.writeFile(STATE + '.tmp', packed(), { mode: 0o600 }, (e) => { if (!e) try { fs.renameSync(STATE + '.tmp', STATE); } catch { /* next time */ } saving = false; });
}, 1000);
function quit() { fs.writeFileSync(STATE, packed(), { mode: 0o600 }); process.exit(0); }
process.on('SIGTERM', quit); process.on('SIGINT', quit);
try {
  const old = JSON.parse(fs.readFileSync(STATE, 'utf8'));
  if (Date.now() - old.at < 60000) {
    state = old.state;
    for (const p of Object.values(state.players)) if (!p.bot) p.away = Date.now() + 30000;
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
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ v: cur.codeV, level: playing() }));
    }
    if (url === '/') url = '/index.html';
    const frozen = url.match(/^\/v\/(\d+)(\/.*)$/);
    const [root, rest] = url.startsWith('/three/') ? [path.join(here, 'node_modules/three/'), url.slice(7)]
      : url.startsWith('/assets/') ? [path.join(here, 'assets/'), url.slice(8)]
      : frozen ? [path.join(HOT, frozen[1], 'public/'), frozen[2].slice(1)]
        : [path.join(HOT, String(cur.codeV), 'public/'), url.slice(1)];
    const file = path.resolve(root, rest);
    if (!file.startsWith(root)) throw new Error('outside root');
    const body = await fs.promises.readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': url.startsWith('/assets/') ? 'max-age=86400' : frozen ? 'max-age=31536000, immutable' : 'no-cache' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
const wss = new WebSocketServer({ server, maxPayload: 2048 });
wss.on('connection', (ws) => {
  let id = 0;
  ws.on('error', () => {});
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const hi = { t: 'hi', v: cur.codeV, level: playing() };
    if (id) { if (conns.get(id) === ws) guard(() => cur.sim.message(id, m)); return; }
    if (m.t !== 'join' || watchers.has(ws)) return;
    if (m.watch) { watchers.add(ws); post(ws, JSON.stringify({ ...hi, id: 0 })); guard(() => cur.sim.roster()); return; }
    if (typeof m.key !== 'string' || !/^[\w-]{16,64}$/.test(m.key)) return ws.close();
    const got = guard(() => cur.sim.join(m.name, m.key));
    if (!got) return post(ws, '{"t":"full"}');
    id = got.id;
    const older = conns.get(id); conns.set(id, ws);
    older?.close(4000, 'opened elsewhere');
    post(ws, JSON.stringify({ ...hi, id, resumed: got.resumed }));
    guard(() => cur.sim.enter(id, got.resumed));
    const me = state.players[id]; if (me) record(me.name);
  });
  ws.on('close', () => {
    watchers.delete(ws);
    if (id && conns.get(id) === ws) { conns.delete(id); guard(() => cur.sim.away(id)); }
  });
});

use(await load());
let last = performance.now();
setInterval(() => {
  const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
  guard(() => cur.sim.tick(dt, Date.now()));
}, 1000 / 60);
for (const d of [here, path.join(here, 'public')]) fs.watch(d, (_, f) => { if (f && /\.(js|html|css)$/.test(f)) changed(d === here ? f : `public/${f}`); });
server.listen(PORT, HOST, () => { report(true, 'started'); console.log(`arena on http://${HOST}:${PORT}`); });
