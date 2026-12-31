// Reads recordings back (writer.js says how they are kept).
import fs from 'node:fs';
import path from 'node:path';
import { constants, gunzipSync } from 'node:zlib';
import { POWERS, SCALE, startOf } from './writer.js';

// a file that was cut short gives what was whole
const text = (file) => gunzipSync(fs.readFileSync(file), { finishFlush: constants.Z_SYNC_FLUSH }).toString();
export const recordings = (dir) => {
  let names = []; try { names = fs.readdirSync(path.join(dir, 'rec')); } catch { /* nothing recorded yet */ }
  return names.filter((f) => f.endsWith('.jsonl.gz')).sort().map((f) => ({ file: path.join(dir, 'rec', f), start: startOf(f) }));
};
export const level = (dir, hash) => JSON.parse(text(path.join(dir, 'levels', `${hash}.json.gz`)));

// Everything between two times, in order: { at, room, level, code, v, commit, who, items, other, ps } for each of the 30
// frames a second, with `ps` the rows as the players got them, and { at, room, event } for each thing that happened.
export function* read(file, from = -Infinity, to = Infinity) {
  const pieces = text(file).split(/\n(?=\{"key":)/), start = (s) => +(s.match(/^\{"key":(\d+)/)?.[1] ?? NaN);
  for (const [i, piece] of pieces.entries()) {
    if (start(piece) > to || start(pieces[i + 1] ?? '') <= from) continue;
    let key = null, at = 0, rows = null, items = '', other = {}, who = [];
    for (const line of piece.split('\n')) {
      let x; try { x = JSON.parse(line); } catch { continue; } // the last line of a file that was cut short, or an empty one
      if (x.e !== undefined) {
        if (!key) continue;
        if (x.m.t === 'who') who = x.m.ps;
        const t = key.key + x.e; if (t >= from && t <= to) yield { at: t, room: key.room, event: x.m };
        continue;
      }
      if (x.key) {
        key = x; at = x.key; items = x.items; other = x.other; who = x.who;
        rows = new Map(x.ps.map((row) => [row[0], fresh(row, at)]));
      } else if (key) {
        const [dt, changes, also] = x; at += dt;
        const told = new Map(changes.map((c) => [c[0], c]));
        for (const [id, r] of rows) {
          const c = told.get(id) ?? [id], more = typeof c.at(-1) === 'object' ? c.at(-1) : null;
          for (let k = 0; k < 5; k++) { const off = c[k + 1]; r.d[k] += typeof off === 'number' ? off : 0; r.q[k] += r.d[k]; }
          if (more) for (const k in more) r.rest[k] = more[k];
        }
        for (const c of changes) if (Array.isArray(c[1])) rows.set(c[0], fresh(c[1], at));
        for (const id of also?.gone ?? []) rows.delete(id);
        items = also?.items ?? items; other = { ...other, ...also?.other };
      } else continue;
      if (at < from || at > to) continue;
      const now = at, ps = [...rows].map(([id, r]) => r.rest.map((v, i) => (i === 0 ? id : i < 6 ? r.q[i - 1] / SCALE[i - 1]
        : i === POWERS && Array.isArray(v) ? v.map((n) => (n > 1e12 ? Math.max(0, n - now) : n)) : v)));
      yield { at, room: key.room, level: key.level, code: key.code, v: key.v, commit: key.commit, who, items: [...items].map(Number), other, ps };
    }
  }
}
const fresh = (row, now) => ({ q: SCALE.map((k, i) => Math.round(row[i + 1] * k)), d: [0, 0, 0, 0, 0],
  rest: row.map((v, i) => (i === POWERS && Array.isArray(v) ? v.map((x) => (x > 100 ? x + now : x)) : v)) });
