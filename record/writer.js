// Writes the recordings and the match log. Runs as a worker thread (recorder.js), or in the same thread in the tests.
//
//   <folder>/rec/<start>-<room>.jsonl.gz   everyone's position, aim and health 30 times a second, and every shot, kill and pickup
//   <folder>/levels/<hash>.json.gz         each level as it was played, once
//   <folder>/log/<day>.log                 the match log: a line of plain text for each kill, start, win, level change, join and leave
//
// A recording is a row of gzip pieces of about 5 s, each complete by itself: it starts with a `key` line that holds
// everything, and the lines after it hold what changed. So a crash loses at most the last piece. read.js reads them.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';

const HOUR = 3600000, DAY = 24 * HOUR;
export const LIMITS = { keep: 3 * DAY, keepLog: 30 * DAY, cap: 1e9, chunk: 5000, file: HOUR, fileBytes: 20e6 }; // cap: recordings and levels together, bytes
export const POWERS = 14; // the column of a row that counts down; kept as the time it ends, which does not change
// a row of the `s` message as five whole numbers (centimetres, thousandths of a radian)
export const SCALE = [100, 100, 100, 1000, 1000];
const whole = (row) => SCALE.map((k, i) => Math.round(row[i + 1] * k));
const stamp = (at) => new Date(at).toISOString().replace(/:/g, '-').replace(/\.\d+Z/, 'Z');
export const startOf = (file) => Date.parse(path.basename(file).slice(0, 20).replace(/T(\d\d)-(\d\d)-(\d\d)Z/, 'T$1:$2:$3Z'));
const same = (a, b) => a === b || (typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));

export function writer(dir, limits = {}, say = console.error) {
  const L = { ...LIMITS, ...limits }, REC = path.join(dir, 'rec'), LEVELS = path.join(dir, 'levels'), LOG = path.join(dir, 'log');
  const rooms = new Map();
  let said = 0;
  const failed = (what, e) => { if (Date.now() - said > 60000) { said = Date.now(); say(`match recording: ${what}: ${e.message}`); } };
  const attempt = (what, f) => { try { return f(); } catch (e) { failed(what, e); return undefined; } };
  const folders = () => { for (const d of [REC, LEVELS, LOG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 }); };
  attempt('cannot make its folder', folders);

  // ---------- room on disk ----------
  const OURS = { [REC]: /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\dZ-[a-z0-9]+\.jsonl\.gz$/, [LEVELS]: /^[0-9a-f]{16}\.json\.gz$/, [LOG]: /^\d{4}-\d\d-\d\d\.log$/ }; // nothing else is counted or deleted
  const list = (d) => fs.readdirSync(d).filter((f) => OURS[d].test(f)).map((f) => { const file = path.join(d, f), st = fs.statSync(file); return { file, size: st.size, touched: st.mtimeMs }; });
  const open = () => new Set([...rooms.values()].map((r) => r.file?.path));
  function prune(now = Date.now()) {
    for (const f of list(REC)) if (now - startOf(f.file) >= L.keep) { fs.rmSync(f.file); for (const r of rooms.values()) if (r.file?.path === f.file) r.file = null; }
    for (const f of list(LEVELS)) if (now - f.touched > L.keep) fs.rmSync(f.file);
    for (const f of list(LOG)) if (now - Date.parse(path.basename(f.file, '.log')) > L.keepLog + DAY) fs.rmSync(f.file);
  }
  // deletes the oldest recordings until `more` bytes fit; false if they cannot
  function fit(more) {
    const all = [...list(REC), ...list(LEVELS)], used = open();
    let total = all.reduce((n, f) => n + f.size, more);
    for (const f of all.filter((f) => path.dirname(f.file) === REC && !used.has(f.file)).sort((a, b) => startOf(a.file) - startOf(b.file))) {
      if (total <= L.cap) break;
      fs.rmSync(f.file); total -= f.size;
    }
    return total <= L.cap;
  }
  function append(file, data) { // all of it or none of it
    let size = 0; try { size = fs.statSync(file).size; } catch { /* new */ }
    try { fs.appendFileSync(file, data, { mode: 0o600 }); } catch (e) { try { fs.truncateSync(file, size); } catch { /* it was never made */ } throw e; }
  }
  const keepLevel = (r) => attempt('cannot keep the level', () => {
    const file = path.join(LEVELS, `${r.level.hash}.json.gz`);
    if (fs.existsSync(file)) { const now = new Date(Date.now()); return fs.utimesSync(file, now, now); }
    const data = gzipSync(r.levelText); if (fit(data.length)) append(file, data);
  });

  // ---------- the recording ----------
  function save(r) { // the piece in memory goes to disk
    const lines = r.lines; r.lines = []; r.prev = null;
    if (!lines.length) return;
    attempt('cannot write', () => {
      const data = gzipSync(lines.join('\n') + '\n', { level: 9 });
      if (r.file && (r.keyAt - r.file.start >= L.file || r.file.size >= L.fileBytes)) r.file = null;
      if (!r.file) {
        folders(); prune(); keepLevel(r);
        let start = r.keyAt, file; while (fs.existsSync(file = path.join(REC, `${stamp(start)}-${r.code}.jsonl.gz`))) start += 1000;
        r.file = { path: file, start: r.keyAt, size: 0 };
      }
      try {
        if (!fit(data.length)) throw new Error('no room left under its limit');
        append(r.file.path, data); r.file.size += data.length;
      } catch (e) { r.file = null; throw e; } // the next piece starts a new file
    });
  }
  const ends = (v, now) => (Array.isArray(v) ? v.map((x) => (x > 100 ? x + now : x)) : v);
  function frame(r, m) {
    const { t, now, ps, items = [], ...other } = m, up = items.join('');
    if (r.lines.length && (now - r.keyAt >= L.chunk || r.changed)) save(r);
    if (!r.prev) {
      r.keyAt = r.at = now; r.changed = false; r.prev = new Map(); r.items = up; r.other = other;
      for (const row of ps) r.prev.set(row[0], { q: whole(row), d: [0, 0, 0, 0, 0], rest: row.map((v, i) => (i === POWERS ? ends(v, now) : v)) });
      if (r.kept !== r.level.hash) { r.kept = r.level.hash; keepLevel(r); }
      r.lines.push(JSON.stringify({ key: now, room: r.code, level: r.level, code: r.codeHash, v: r.v, commit: r.commit, who: r.whoList, items: up, other, ps }));
      return;
    }
    // Each number is written as how far it is from where the last two rows were heading, which is mostly close to 0.
    const rows = [], seen = new Set();
    for (const row of ps) {
      const id = row[0], was = r.prev.get(id), q = whole(row), rest = row.map((v, i) => (i === POWERS ? ends(v, now) : v)); seen.add(id);
      if (!was) { rows.push([id, row]); r.prev.set(id, { q, d: [0, 0, 0, 0, 0], rest }); continue; }
      const d = q.map((v, i) => v - was.q[i]), off = d.map((v, i) => v - was.d[i]), more = {};
      let any = false; for (let i = 6; i < rest.length; i++) if (!same(rest[i], was.rest[i])) { more[i] = rest[i]; any = true; }
      while (off.length && !off.at(-1)) off.pop();
      if (any) off.push(more);
      if (off.length) rows.push([id, ...off]);
      was.q = q; was.d = d; was.rest = rest;
    }
    const gone = [...r.prev.keys()].filter((id) => !seen.has(id)); for (const id of gone) r.prev.delete(id);
    const also = {};
    if (up !== r.items) also.items = r.items = up;
    for (const k of new Set([...Object.keys(other), ...Object.keys(r.other)])) if (!same(other[k], r.other[k])) (also.other ??= {})[k] = other[k] ?? null;
    r.other = other; if (gone.length) also.gone = gone;
    r.lines.push(JSON.stringify([now - r.at, rows, ...(Object.keys(also).length ? [also] : [])]));
    r.at = now;
  }
  const event = (r, at, m) => { if (r.prev) r.lines.push(JSON.stringify({ e: at - r.keyAt, m })); };

  // ---------- the match log ----------
  const tag = (r, id) => (r.who.has(id) ? `${r.who.get(id).name}#${id}` : `someone#${id}`);
  const log = (r, at, kind, text) => attempt('cannot write the match log', () => {
    const time = new Date(at).toISOString();
    append(path.join(LOG, `${time.slice(0, 10)}.log`), `${time} ${r.code} [${r.level.name}] ${kind.padEnd(6)} ${text}\n`);
  });
  const prop = (p) => p.dummy || p.flyer || p.wander; // part of the level, not a fighter
  const fighters = (r) => [...r.who.values()].filter((p) => !prop(p));
  const people = (r) => fighters(r).some((p) => !p.bot);
  const scores = (r) => fighters(r).map((p) => [p, r.frags.get(p.id) || 0]).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${tag(r, p.id)} ${n}`).join(', ');
  function who(r, at, m) {
    const was = r.who;
    r.who = new Map(m.ps.map((p) => [p.id, p]));
    const text = JSON.stringify(m.ps); if (text !== r.whoText) { r.whoText = text; r.whoList = m.ps; event(r, at, m); }
    if (!people(r)) return;
    const already = r.logging; r.logging = true;
    if (!already) { r.settle = r.old.size && !r.begun ? 'restart' : 'first'; r.begun = true; }
    for (const p of fighters(r).sort((a, b) => a.bot - b.bot)) if (!was.has(p.id) && !r.old.has(p.id) && (already || !p.bot)) log(r, at, 'join', `${tag(r, p.id)}${p.bot ? ' (bot)' : ''}`);
  }
  function left(r, at, m) {
    r.old.delete(m.id);
    const p = r.who.get(m.id); if (!p) return;
    if (r.logging && !prop(p)) log(r, at, 'leave', `${tag(r, p.id)}${p.bot ? ' (bot)' : ''}`);
    r.who.delete(m.id); r.frags.delete(m.id);
    if (!people(r)) { r.logging = false; save(r); } // the room may stand still from here on
  }
  function logged(r, at, m) {
    if (!r.logging) return;
    if (m.t === 'kill') {
      const at3 = Array.isArray(m.p) ? `  at ${m.p.join(', ')}` : '';
      if (m.by === m.who) return log(r, at, 'death', `${tag(r, m.who)}  by themselves with ${m.w}${at3}`);
      r.frags.set(m.by, (r.frags.get(m.by) || 0) + 1);
      log(r, at, 'kill', `${tag(r, m.by)} > ${tag(r, m.who)}  with ${m.w}${m.h ? ', headshot' : ''}${at3}`);
    } else if (m.t === 'over') log(r, at, 'win', `${tag(r, m.id)}  scores: ${scores(r)}`);
    else if (m.t === 'start') { r.frags.clear(); r.settle = null; log(r, at, 'start', `a new match on ${r.level.name}`); }
  }
  // The log's own count must be the scoreboard's. Where it cannot be (the first look at a match, or a version of the
  // game that was taken back), a `scores` line says where counting goes on from.
  function agree(r, at, m) {
    if (!r.logging) return;
    const all = m.ps.filter((row) => { const p = r.who.get(row[0]); return p && !prop(p); }), now = r.settle; r.settle = null;
    const off = all.some((row) => (r.frags.get(row[0]) || 0) !== row[7]);
    for (const row of all) r.frags.set(row[0], row[7]);
    if (now === 'first' && all.every((row) => !row[7])) return log(r, at, 'start', `a new match on ${r.level.name}`);
    if (now || off) log(r, at, 'scores', `${now === 'restart' ? 'after a restart: ' : ''}${scores(r)}`);
  }

  function about(r, at, m) {
    const { level: { menu, skill, bots, aim, host, ...level }, code, v } = JSON.parse(m.about), was = r.level;
    r.levelText = JSON.stringify(level);
    r.level = { id: level.id, name: level.name, hash: createHash('sha1').update(r.levelText).digest('hex').slice(0, 16) };
    if (code !== r.codeHash) try { r.commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).toString().trim(); } catch { r.commit = null; }
    r.codeHash = code; r.v = v; r.changed = true;
    if (r.logging && was && was.id !== r.level.id) log(r, at, 'level', `${was.name} > ${r.level.name}`);
  }
  function take(msg) {
    if (msg.flush) return flush();
    let r = rooms.get(msg.room);
    if (!r || msg.first) {
      if (r) save(r);
      rooms.set(msg.room, r = { code: msg.room, lines: [], who: new Map(), whoList: [], frags: new Map(), old: new Set(msg.restored?.map(Number)) });
    }
    r.last = Date.now();
    if (msg.about) return about(r, msg.at, msg);
    const m = JSON.parse(msg.s);
    if (m.t === 's') {
      agree(r, msg.at, m);
      // recorded only while a person is in the arena: not away, not paused
      if (m.ps.some((row) => r.who.get(row[0])?.bot === false && !row[10])) frame(r, m); else save(r);
    } else if (m.t === 'who') who(r, msg.at, m);
    else { event(r, msg.at, m); if (m.t === 'left') left(r, msg.at, m); else logged(r, msg.at, m); }
  }
  const flush = () => { for (const r of rooms.values()) save(r); };
  function tidy() { // rooms that went quiet
    for (const [code, r] of rooms) { if (Date.now() - r.last > 2 * L.chunk) save(r); if (Date.now() - r.last > HOUR) rooms.delete(code); }
  }
  attempt('cannot tidy its folder', prune);
  return { take, flush, tidy, prune: () => attempt('cannot tidy its folder', prune), failed };
}

if (!isMainThread && workerData?.gate) {
  const { dir, gate, limits } = workerData, w = writer(dir, limits);
  parentPort.on('message', (m) => {
    try { w.take(m); } catch (e) { w.failed('a message could not be recorded', e); }
    Atomics.add(gate, 0, 1);
    if (m.flush) { Atomics.store(gate, 1, 1); Atomics.notify(gate, 1); }
  });
  setInterval(w.tidy, 5000); setInterval(w.prune, 600000);
}
