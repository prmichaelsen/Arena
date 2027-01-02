// Reads recordings back (writer.js says how they are kept).
import fs from 'node:fs';
import path from 'node:path';
import { constants, gunzipSync } from 'node:zlib';
import { decode } from './decode.js';
import { startOf } from './writer.js';

// a file that was cut short gives what was whole
export const unzip = (data) => gunzipSync(data, { finishFlush: constants.Z_SYNC_FLUSH }).toString();
const text = (file) => unzip(fs.readFileSync(file));
export const recordings = (dir) => {
  let names = []; try { names = fs.readdirSync(path.join(dir, 'rec')); } catch { /* nothing recorded yet */ }
  return names.filter((f) => f.endsWith('.jsonl.gz')).sort().map((f) => ({ file: path.join(dir, 'rec', f), start: startOf(f) }));
};
export const level = (dir, hash) => JSON.parse(text(path.join(dir, 'levels', `${hash}.json.gz`)));
// the pieces of a recording's text, each complete by itself, and when one starts
export const split = (all) => all.split(/\n(?=\{"key":)/);
export const startsAt = (piece) => +(piece.match(/^\{"key":(\d+)/)?.[1] ?? NaN);

// Everything between two times, in order, as decode.js gives it
export function* read(file, from = -Infinity, to = Infinity) {
  const pieces = split(text(file)), out = (at) => at < from || at > to;
  for (const [i, piece] of pieces.entries()) {
    if (startsAt(piece) > to || startsAt(pieces[i + 1] ?? '') <= from) continue;
    for (const x of decode(piece, out)) if (!x.event || !out(x.at)) yield x;
  }
}
