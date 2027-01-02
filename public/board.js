// @scry.entry
// id: code.arena-practice-boards~2c9ffbb4
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arenacraft", "arenacraft", "topic:practice-boards", "practice-boards", "topic:target-practice", "target-practice", "sandbox", "tutorial"]
// summary: >
//   What an ArenaCraft practice board is: a flat yellow and black target of any width and height, plain or in the outline of a soldier, that stands, pops up or slides on a rail. Has the
//   numbers one is made of, their check, and plate(), which says where a shot meets one; server and page use the same. What boards do in a match is in boards.js, how they look in
//   public/board-look.js. Also: board.js, pop-up target, rail target, moving target, silhouette, target practice, tutorial, level `boards`, checkBoard, shooting range, head of a board.
// rationale: >
//   A board is hit exactly where it is drawn, so its shape is written once and used by the server's shots, by the page's aim and by its picture.
// applies: >
//   putting practice boards into a level, changing a board's shape, asking whether the crosshair is on a board, a shot hits or misses a board it should not
// seeded_questions:
//   - "How do I put a practice board into an ArenaCraft level?"
//   - "How does the page know that the crosshair is on a board?"
//   - "arenacraft pop-up target moving target rail"
// @scry.entry.end
// A board is this, in a level's `boards` or given to put() in boards.js:
//   at: [x, y, z], the middle of its foot on the floor; yaw: where its face looks, as for a player: 0 is towards -z, Math.PI towards +z
//   w, h: metres; shape: 'plain', or 'soldier', whose head counts double
//   hp: it falls when it has taken that much, and is whole again 3 s after the last hit. Without it any hit drops it
//   back: ms after it began to fall until it comes up again. Without it it stays down until code starts it
//   stay: ms it stands before it goes down by itself. Without it it stands until it is hit
//   to: [x, y, z], speed, rest: it slides from `at` to `to` and back at that many m/s, and rests that many ms at each end
//   off: true: it lies there until code starts it. lit: true: it glows. full: 0 to 1: a bar over it
import { rayBox } from './shared.js';

export const THICK = 0.12, FLAT = Math.PI / 2; // metres; and how far back one leans that lies on the floor
// A shape's parts as shares of its width (from the middle) and height: [left, bottom, right, top]. `head`: its middle and its radius, as shares of the height.
export const SHAPES = {
  plain: { parts: [[-0.5, 0, 0.5, 1]] },
  soldier: { parts: [[-0.34, 0, -0.05, 0.5], [0.05, 0, 0.34, 0.5], [-0.34, 0.42, 0.34, 0.8], [-0.5, 0.46, 0.5, 0.78], [-0.12, 0.78, 0.12, 0.86]], head: [0.9, 0.1] },
};
export function checkBoard(b, why = 'board') {
  const need = (ok, what) => { if (!ok) throw new Error(`${why}: ${what}`); }, within = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi, maybe = (x, lo, hi) => x === undefined || within(x, lo, hi), vec = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
  need(b && vec(b.at), 'needs a place, at: [x, y, z]'); need(maybe(b.yaw, -10, 10), 'yaw is in radians');
  need(within(b.w, 0.2, 20) && within(b.h, 0.2, 10), 'needs a w of 0.2 to 20 m and an h of 0.2 to 10 m'); need(Object.hasOwn(SHAPES, b.shape ?? 'plain'), `has no shape called ${b.shape}`);
  need(maybe(b.hp, 1, 1e7), 'hp must be 1 or more'); need(maybe(b.back, 0, 1e7) && maybe(b.stay, 0, 1e7), 'back and stay are in ms'); need(maybe(b.full, 0, 1), 'full is 0 to 1');
  need(b.to === undefined ? b.speed === undefined && b.rest === undefined : vec(b.to) && within(b.speed, 0, 60) && maybe(b.rest, 0, 1e6), 'a rail needs a `to`, a speed of 0 to 60 m/s and perhaps a rest in ms');
}
export function checkBoards(l) {
  if (l.boards === undefined) return;
  if (!Array.isArray(l.boards) || l.boards.length > 24) throw new Error('level: boards must be a list of at most 24');
  l.boards.forEach((b, i) => checkBoard(b, `level: board ${i}`));
}

// The board `b` as it stands at `p`, facing `yaw` and leaning back by `lean`: what shots ask of it. Points and rays are the world's.
//   ray(o, d, pad): { t, head }: how far off it is met, or a line `pad` metres beside it, and how far off its head is itself; or Infinity. near(c): the point of it nearest to c.
//   closest(o, d, far): the point q of it nearest to a line, how far along the line that is, and how far off. spots(c): three points of it to look for in plain sight
export function plate(b, { p, yaw, lean = 0 }) {
  const { parts, head } = SHAPES[b.shape] ?? SHAPES.plain, half = THICK / 2, s = Math.sin(yaw), c = Math.cos(yaw), sl = Math.sin(lean), cl = Math.cos(lean);
  const turn = ([x, y, z]) => { const a = x * c - z * s, back = x * s + z * c; return [a, y * cl + back * sl, back * cl - y * sl]; }; // right, up and back of the board
  const local = (q) => turn([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), world = ([a, u, k]) => { const y = u * cl - k * sl, back = u * sl + k * cl; return [p[0] + a * c + back * s, p[1] + y, p[2] - a * s + back * c]; };
  const boxes = parts.map(([x0, y0, x1, y1]) => [[x0 * b.w, y0 * b.h, -half], [x1 * b.w, y1 * b.h, half]]), skull = head && { y: head[0] * b.h, r: head[1] * b.h };
  const hold = (x, lo, hi) => Math.min(Math.max(x, lo), hi);
  function disc(o, d, pad) { // how far off the head is met, a disc as thick as the board: between its two faces and inside its rim at once
    const a = d[0] * d[0] + d[1] * d[1], y = o[1] - skull.y, m = o[0] * d[0] + y * d[1], r = skull.r + pad, z = half + pad, in2 = o[0] * o[0] + y * y - r * r, root = m * m - a * in2;
    let from = 0, to = Infinity; if (a < 1e-12) { if (in2 > 0) return Infinity; } else { if (root < 0) return Infinity; from = (-m - Math.sqrt(root)) / a; to = (-m + Math.sqrt(root)) / a; }
    if (Math.abs(d[2]) < 1e-9) { if (Math.abs(o[2]) > z) return Infinity; } else { const p = (-z - o[2]) / d[2], q = (z - o[2]) / d[2]; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); }
    return to < Math.max(from, 0) ? Infinity : Math.max(from, 0);
  }
  const body = {
    ray(from, dir, pad = 0.1) { // as near beside it as beside a person (rayPlayer in shared.js)
      const o = local(from), d = turn(dir); let t = Infinity, top = Infinity;
      for (const [lo, hi] of boxes) t = Math.min(t, rayBox(o, d, lo.map((x) => x - pad), hi.map((x) => x + pad)));
      if (skull) { const k = disc(o, d, pad); t = Math.min(t, k); if (k < Infinity) top = disc(o, d, 0); }
      return { t, head: top };
    },
    near(at) {
      const q = local(at); let best, least = Infinity; const look = (x) => { const far = Math.hypot(x[0] - q[0], x[1] - q[1], x[2] - q[2]); if (far < least) { least = far; best = x; } };
      for (const [lo, hi] of boxes) look(q.map((x, i) => hold(x, lo[i], hi[i])));
      if (skull) { const x = q[0], y = q[1] - skull.y, k = Math.min(1, skull.r / (Math.hypot(x, y) || 1)); look([x * k, skull.y + y * k, hold(q[2], -half, half)]); }
      return world(best);
    },
    closest(o, d, far = Infinity) {
      let q = world([0, b.h / 2, 0]), along = 0;
      for (let i = 0; i < 12; i++) { along = hold(q.reduce((n, x, j) => n + (x - o[j]) * d[j], 0), 0, far); const was = q; q = body.near(o.map((x, j) => x + d[j] * along)); if (Math.hypot(...q.map((x, j) => x - was[j])) < 1e-4) break; } // closest points of the two, each found from the other in turn
      along = q.reduce((n, x, j) => n + (x - o[j]) * d[j], 0);
      return { q, along, off: Math.hypot(...q.map((x, j) => x - o[j] - d[j] * along)) };
    },
    spots(at) { const q = local(body.near(at)); return [[q[0] * 0.95, hold(q[1], Math.min(0.15, b.h / 2), b.h * 0.97), q[2]], [0, b.h * 0.6, 0], [0, b.h * 0.95, 0]].map(world); },
  };
  return body;
}
