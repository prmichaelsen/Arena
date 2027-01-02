// @scry.entry
// id: code.arena-replay-viewer~dc518083
// kind: code
// status: active
// weight: 0.7
// tags: ["topic:arena", "arena", "topic:replay", "replay", "topic:match-recorder", "match-recorder", "topic:camera", "camera"]
// summary: >
//   Watching recorded ArenaCraft matches at /replay: play, pause, any moment, a camera that finds the action by itself, one that follows a fighter and one that is flown, and all
//   recordings one after another with nobody at the controls. Each match is drawn by the files of the commit it was played on, and only if they have the same fingerprint as those the
//   server ran; otherwise the page says why not. On where ARENA_RECORD and ARENA_REPLAY are set, for whoever has the key. Also: replay viewer, spectator, replay.key, ARENA_REPLAY,
//   library.js, builds.js, fingerprint, git cat-file, build drift, player.js, stage.js, clock.js, virtual time, camera.js, Director, auto camera, free camera, keep.view, playlist,
//   #play=all&bare, replay.step, video, 24/7 stream, test.js.
// rationale: >
//   Levels, guns and rules change from one build to the next, so a recording played on today's game would show things that did not happen.
// applies: >
//   changing how the page of the game is started or given messages, changing what the server sends to everyone, changing which files count for a version's fingerprint in server.js,
//   adding a camera to replays, making a video or a stream of matches, finding why a recording cannot be replayed
// seeded_questions:
//   - "How do I watch a recorded ArenaCraft match?"
//   - "How does a replay stay true when the game has changed since?"
//   - "Why does a replay say its version cannot be had?"
//   - "arena replay viewer key playlist step"
// @scry.entry.end
// What the replay page (page/) asks for: the recordings there are, their pieces, the levels, and the game as it was.
// Everything about a match needs the key, because recordings have the names and movements of whoever played. The game's
// own files do not: they are public anyway.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { recordings, split, startsAt, unzip } from '../record/read.js';
import { builds } from './builds.js';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const SHORT = 10000; // ms; anything shorter is not worth a place in the list
const OPEN = 2; // how many recordings are kept unpacked

// What is in some pieces of a recording, without working out every frame: when each starts and ends, its level and version, and who shot whom
export function contents(pieces) {
  const out = { pieces: [], kills: [], who: {} };
  for (const text of pieces) {
    const lines = text.split('\n'); let key; try { key = JSON.parse(lines[0]); } catch { continue; }
    if (!key.key) continue;
    const meet = (ps) => { for (const p of ps) if (!p.dummy && !p.flyer && !p.wander && !p.beast && !p.board) out.who[p.id] = { name: p.name, bot: !!p.bot, c: p.c }; };
    let end = key.key; meet(key.who);
    for (const line of lines) {
      const dt = line.match(/^\[(\d+),/); if (dt) { end += +dt[1]; continue; }
      if (!line.startsWith('{"e":') || !/"t":"(kill|who)"/.test(line)) continue;
      let x; try { x = JSON.parse(line); } catch { continue; }
      if (x.m.t === 'kill') out.kills.push([key.key + x.e, x.m.by, x.m.who]); else if (x.m.t === 'who') meet(x.m.ps);
    }
    out.pieces.push({ at: key.key, end, level: key.level, commit: key.commit, code: key.code });
  }
  return out;
}

export function library(dir, root) {
  const made = builds(root), known = new Map(), texts = new Map();
  const keyFile = path.join(dir, 'replay.key');
  let secret; // made once, and kept beside the recordings
  try { secret = fs.readFileSync(keyFile, 'utf8').trim(); } catch { /* the first time */ }
  if (!/^\w{32,}$/.test(secret || '')) { secret = randomBytes(16).toString('hex'); fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fs.writeFileSync(keyFile, `${secret}\n`, { mode: 0o600 }); }
  const digest = (x) => createHash('sha256').update(String(x ?? '')).digest(), mine = digest(secret);
  const allowed = (key) => timingSafeEqual(digest(key), mine);

  // A recording grows while the match goes on, by whole pieces at its end, so only what is new is unpacked.
  function look(file) {
    const size = fs.statSync(file).size, was = known.get(file);
    if (was?.size === size) return was;
    const fresh = was && size > was.size ? was : { size: 0, pieces: [], kills: [], who: {} };
    const data = fs.readFileSync(file), more = contents(split(unzip(data.subarray(fresh.size))));
    const now = { size: data.length, pieces: [...fresh.pieces, ...more.pieces], kills: [...fresh.kills, ...more.kills], who: { ...fresh.who, ...more.who } };
    known.set(file, now);
    return now;
  }
  const nameOf = (file) => path.basename(file, '.jsonl.gz');
  const fileOf = (name) => { if (!/^[\w-]{1,80}$/.test(name)) return null; const f = path.join(dir, 'rec', `${name}.jsonl.gz`); return fs.existsSync(f) ? f : null; };
  function piece(file, i) {
    const size = fs.statSync(file).size; let t = texts.get(file);
    if (!t?.at.has(i) && t?.size !== size) t = { size, at: new Map() };
    if (!t.at.size) split(unzip(fs.readFileSync(file))).filter((p) => startsAt(p)).forEach((p, j) => t.at.set(j, p));
    texts.delete(file); texts.set(file, t); // the last one used is the last to go
    while (texts.size > OPEN) texts.delete(texts.keys().next().value);
    return t.at.get(i) ?? null;
  }
  const length = (pieces) => pieces.reduce((n, p) => n + p.end - p.at, 0);
  function list() {
    const files = recordings(dir).map((r) => r.file); for (const f of known.keys()) if (!files.includes(f)) known.delete(f);
    return files.map((file) => {
      const x = look(file), levels = [...new Set(x.pieces.map((p) => p.level.name))], people = [...new Set(Object.values(x.who).filter((p) => !p.bot).map((p) => p.name))];
      return { id: nameOf(file), start: x.pieces[0]?.at, length: length(x.pieces), levels, people, bots: new Set(Object.values(x.who).filter((p) => p.bot).map((p) => p.name)).size, kills: x.kills.length };
    }).filter((r) => r.length >= SHORT).reverse();
  }
  async function one(file) {
    const x = look(file), versions = {};
    for (const p of x.pieces) versions[`${p.commit} ${p.code}`] ??= await made.check(p.commit, p.code);
    return { id: nameOf(file), pieces: x.pieces, kills: x.kills, who: x.who, versions };
  }

  const json = (o) => ({ status: 200, type: 'application/json', body: JSON.stringify(o) });
  const missing = { status: 404, body: 'not found' }, text = (body) => (body === null ? missing : { status: 200, type: 'text/plain; charset=utf-8', body });
  const page = (f) => { try { return { status: 200, type: TYPES[path.extname(f)], body: fs.readFileSync(f), cache: 'no-cache' }; } catch { return missing; } };
  return {
    list, one, piece, allowed, stop: () => made.stop(),
    async answer(url, key) {
      const at = decodeURIComponent(new URL(url, 'http://x').pathname).replace(/^\/replay\/?/, ''), here = import.meta.dirname;
      if (at === '') return page(path.join(here, 'page/index.html'));
      if (at === 'decode.js') return page(path.join(here, '../record/decode.js'));
      if (/^page\/[\w-]+\.(js|css)$/.test(at)) return page(path.join(here, at));
      const [, commit, name] = at.match(/^build\/([0-9a-f]{40})\/(.+)$/) ?? [];
      if (commit) { // only versions that some recording was played on
        const body = await made.ready(commit) ? await made.file(commit, name) : null;
        return body ? { status: 200, type: TYPES[path.extname(name)] ?? 'application/octet-stream', body, cache: 'max-age=86400' } : missing;
      }
      if (!at.startsWith('api/')) return missing;
      if (!allowed(key)) return { status: 401, body: 'this needs the key' };
      const [, what, id, n] = at.split('/');
      if (what === 'list') return json(list());
      if (what === 'level' && /^[0-9a-f]{16}$/.test(id)) { const f = path.join(dir, 'levels', `${id}.json.gz`); return fs.existsSync(f) ? { ...text(unzip(fs.readFileSync(f))), type: 'application/json' } : missing; }
      const file = what === 'rec' && fileOf(id ?? ''); if (!file) return missing;
      return n === undefined ? json(await one(file)) : text(piece(file, +n));
    },
  };
}
