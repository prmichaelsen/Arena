// Which way someone looks when they start. Towards the middle of the level, or what the match is about, unless a wall is in the way there:
// then the least turn to a side that is open. A rule for every level and mode, used by spawn() in sim.js, so that a place to start needs no
// direction of its own. test-spawn-views.js checks every place of every level: one from which no side is open has to be moved.
import * as S from './public/shared.js';

export const AHEAD = 4; // metres: nothing solid may be nearer than this straight ahead, at eye height, nor a box at CHEST height
const CHEST = 1.3; // a box this high leaves little to see over it. Lower cover is no wall: one looks over it and jumps it. The ground does not count here: that would be any slope
export const NEAR = 8, MOST = 0.5; // nor may more than this share of the view, 36 degrees to each side, be nearer than NEAR, unless one looks along a way:
// in a tunnel the walls at the sides are always near, and what counts there is that it goes on for NEAR metres ahead
const SIDE = Math.PI / 5, RAYS = 6, STEP = Math.PI / 36; // the view's half width, the rays on each side of its middle, and how finely it turns

const body = (s) => { const p = [s[0], s[1] + 0.05, s[2]]; if (S.ground?.over(p[0], p[2])) p[1] = Math.max(p[1], S.ground.height(p[0], p[2])); return p; };
// what someone at `s` sees who looks along `yaw`: metres to the first solid thing straight ahead, to the first box at chest height, and the share of the view that is near
export function view(s, yaw) {
  const p = body(s), eye = [p[0], p[1] + S.eyeUp({ p }), p[2]], far = (a) => S.rayWorld(eye, S.dir(yaw + a, 0));
  const low = [p[0], p[1] + CHEST, p[2]], d = S.dir(yaw, 0), box = S.rayWorld(low, d), chest = S.ground && S.ground.ray(low, d) <= box ? Infinity : box;
  let near = 0; for (let i = -RAYS; i <= RAYS; i++) near += far(SIDE * i / RAYS) < NEAR;
  return { ahead: far(0), chest, near: near / (2 * RAYS + 1), beside: Math.min(far(STEP), far(-STEP)) };
}
const along = (v) => Math.min(v.ahead, v.beside) >= NEAR;
export const walled = (v) => v.ahead < AHEAD || v.chest < AHEAD || (v.near > MOST && !along(v));
const floor = (s, yaw) => { const p = body(s), d = S.dir(yaw, 0); return [2, 4].every((m) => S.rayWorld([p[0] + d[0] * m, p[1] + 1, p[2] + d[2] * m], [0, -1, 0]) < 8); }; // somewhere to run
const open = (v) => along(v) && v.chest >= NEAR && v.near <= MOST / 2;

// the yaw for someone who starts at `s` and would look at `to`. Kept for each level, as a level does not change while it is played
const known = new WeakMap();
export function facing(s, to) {
  if (!known.has(S.boxes)) known.set(S.boxes, new Map());
  const kept = known.get(S.boxes), key = `${s}|${to}|${S.SIZE}`; if (!kept.has(key)) kept.set(key, turn(s, to));
  return kept.get(key);
}
function turn(s, to) {
  const yaw = Math.atan2(s[0] - to[0], s[2] - to[2]), first = view(s, yaw); if (!walled(first)) return yaw;
  // the other ways, the least turn first, and of two that are as far the one with the longer view: the first that is open. If none is, the first without a wall
  const ways = [];
  for (let a = STEP; a < Math.PI + 1e-6; a += STEP) for (const w of [yaw + a, yaw - a].map((y) => ({ y, v: view(s, y) })).sort((p, q) => q.v.ahead - p.v.ahead)) { if (open(w.v) && floor(s, w.y)) return w.y; ways.push(w); }
  const free = ways.filter((w) => !walled(w.v));
  return (free.find((w) => floor(s, w.y)) ?? free[0] ?? ways.reduce((p, q) => (q.v.ahead > p.v.ahead ? q : p))).y;
}
