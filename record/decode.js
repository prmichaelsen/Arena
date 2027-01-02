// Turns a piece of a recording back into what the players were sent. writer.js says how a piece is written. Runs in Node
// (read.js) and in the browser (replay/), so there is nothing of either in here.
export const POWERS = 14; // the column of a row that counts down; kept as the time it ends, which does not change
// a row of the `s` message as five whole numbers (centimetres, thousandths of a radian)
export const SCALE = [100, 100, 100, 1000, 1000];
const fresh = (row, now) => ({ q: SCALE.map((k, i) => Math.round(row[i + 1] * k)), d: [0, 0, 0, 0, 0],
  rest: row.map((v, i) => (i === POWERS && Array.isArray(v) ? v.map((x) => (x > 100 ? x + now : x)) : v)) });

// Everything in one piece, in order: { at, room, level, code, v, commit, who, items, other, ps } for each frame, and
// { at, room, event } for each thing that happened. Frames that `skip(at)` is true for are worked out and not given.
export function* decode(piece, skip = () => false) {
  let key = null, at = 0, rows = null, items = '', other = {}, who = [];
  for (const line of piece.split('\n')) {
    let x; try { x = JSON.parse(line); } catch { continue; } // the last line of a file that was cut short, or an empty one
    if (x.e !== undefined) {
      if (!key) continue;
      if (x.m.t === 'who') who = x.m.ps;
      yield { at: key.key + x.e, room: key.room, event: x.m };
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
    if (skip(at)) continue;
    const now = at, ps = [...rows].map(([id, r]) => r.rest.map((v, i) => (i === 0 ? id : i < 6 ? r.q[i - 1] / SCALE[i - 1]
      : i === POWERS && Array.isArray(v) ? v.map((n) => (n > 1e12 ? Math.max(0, n - now) : n)) : v)));
    yield { at, room: key.room, level: key.level, code: key.code, v: key.v, commit: key.commit, who, items: [...items].map(Number), other, ps };
  }
}
