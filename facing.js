// @scry.entry
// id: code.arena-facing~9a487503
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:spawn", "spawn", "topic:level-design", "level-design"]
// summary: >
//   Which way people and bots look when they start in ArenaCraft: straight at the middle of the level, or at the circle in Advance, unless the place
//   itself says another way with a fourth number, [x, y, z, degrees]. Nothing is turned by a rule while the game runs: a start that would look at a
//   wall is moved by hand. Also what test-spawn-views.js checks with: what counts as a wall (something nearer than 4 m, half the view nearer than
//   8 m, or hardly anything further off than 14 m), that a wall with a window or a firing slit in it is a wall, and what counts as looking out of
//   the level. Also: facing(), looking(), view(), windowed(), walled(), outward(), spawn yaw, start direction, spawn facing a wall, spawn facing a
//   window, bunker window, edge of the map, respawn, spawn point, low cover, tunnel, test-spawn-views.js.
// rationale: >
//   Until 2027-01-02 a rule turned such starts to the nearest open side. That could leave somebody looking at the edge of the map, so the
//   originator asked for places picked one by one.
// applies: >
//   adding a level or a start, moving a start, changing where people look when they start, seeing test-spawn-views.js fail
// seeded_questions:
//   - "Which way does a player look after a respawn in ArenaCraft?"
//   - "What is the fourth number of a spawn in ArenaCraft?"
//   - "What does test-spawn-views.js count as facing a wall?"
//   - "Does a window count as a wall when a start looks at it?"
//   - "spawn facing a wall arena yaw"
// @scry.entry.end
// Which way someone looks when they start: straight at the middle of the level, or at what the match is about. So a start belongs where that view is
// open. Move one that has a wall ahead to the left or the right. Only where that does not help, as on a ledge between two cliffs, does a start get
// a direction of its own: a fourth number, [x, y, z, degrees], 0 being north (-z), 90 west (-x), -90 east. It has to lead into the level too.
import * as S from './public/shared.js';

const straight = (s, to) => Math.atan2(s[0] - to[0], s[2] - to[2]), RAD = Math.PI / 180;
// the yaw of someone who starts at `s`, in a match that is about `to`
export const facing = (s, to) => (s[3] === undefined ? straight(s, to) : s[3] * RAD);
// a place with a direction of its own, when `look` is given
export const looking = (p, look) => (look === undefined ? p : [...p, look]);

// ---------- what test-spawn-views.js asks of every start ----------
export const AHEAD = 4; // metres: nothing solid may be nearer than this straight ahead, at eye height, nor a box at CHEST height
const CHEST = 1.3; // a box this high leaves little to see over it. Lower cover is no wall: one looks over it and jumps it. The ground does not count here: that would be any slope
const NEAR = 8, MOST = 0.5; // nor may more than this share of the view, 36 degrees to each side, be nearer than NEAR, unless one looks along a way:
// in a tunnel the walls at the sides are always near, and what counts there is that it goes on for NEAR metres ahead
const LONG = 14, LEAST = 0.35; // and this share of the view at least goes further than LONG, unless the way ahead does: a wide wall 11 m off is a wall too
const WINDOW = 2.4, SILL = 0.55, THICK = 2; // a wall is a wall too where the eye looks out through a window or a firing slit in it: something above and something below the
// eye, at most THICK metres apart along the view and about WINDOW metres in height. A sill is at least SILL high. So a door is open, and so is low cover under the sky
const SIDE = 36, EACH = 3; // degrees: half the view, and from one ray to the next

const body = (s) => { const p = [s[0], s[1] + 0.05, s[2]]; if (S.ground?.over(p[0], p[2])) p[1] = Math.max(p[1], S.ground.height(p[0], p[2])); return p; };
const solid = (from, d) => { const r = S.rayWorld(from, d); return S.ground && S.ground.ray(from, d) <= r ? Infinity : r; }; // a slope is no wall
// metres from `eye`, over feet at height `y`, to a wall one looks out of through a window, or Infinity
function windowed(eye, y, d) {
  const at = (h) => solid([eye[0], h, eye[2]], d); let sill = 0, wall = Infinity;
  for (let h = y + SILL; h < eye[1]; h += 0.15) { const r = at(h); if (r < LONG) { sill = h; wall = r; } }
  if (sill) for (let h = eye[1] + 0.15; h <= sill + WINDOW; h += 0.15) { const r = at(h); if (Math.abs(r - wall) < THICK) return Math.min(r, wall); }
  return Infinity;
}
// what someone at `s` sees who looks along `yaw`: metres to the first solid thing straight ahead, and a little to the sides of that, to the first
// box at chest height, and the shares of the view that are near and that go far
export function view(s, yaw) {
  const p = body(s), eye = [p[0], p[1] + S.eyeUp({ p }), p[2]], low = [p[0], p[1] + CHEST, p[2]], d = S.dir(yaw, 0), box = S.rayWorld(low, d), chest = S.ground && S.ground.ray(low, d) <= box ? Infinity : box;
  const far = []; for (let a = -SIDE; a <= SIDE; a += EACH) { const to = S.dir(yaw + a * RAD, 0), r = S.rayWorld(eye, to), w = windowed(eye, p[1], to); far.push(r > w + THICK ? w : r); }
  const mid = far.length >> 1, share = (ok) => far.filter(ok).length / far.length;
  return { ahead: far[mid], beside: Math.min(far[mid - 1], far[mid + 1]), chest, near: share((r) => r < NEAR), long: share((r) => r > LONG) };
}
export const walled = (v) => { const along = Math.min(v.ahead, v.beside); return v.ahead < AHEAD || v.chest < AHEAD || (v.near > MOST && along < NEAR) || (v.long < LEAST && along < LONG); };
// whether someone at `s` who looks along `yaw` and not at `to` looks out of the level: of `places`, what the level has to run to, fewer than
// PART of what the best direction has lie within 50 degrees of it
const PART = 0.45, WIDE = Math.cos(50 * RAD);
export function outward(s, yaw, to, places) {
  if (Math.cos(yaw - straight(s, to)) > Math.cos(5 * RAD)) return false;
  const there = (y) => places.filter((p) => Math.hypot(p[0] - s[0], p[2] - s[2]) > 6 && Math.cos(y - straight(s, p)) > WIDE).length;
  let best = 0; for (let a = 0; a < 360; a += 15) best = Math.max(best, there(a * RAD)); return there(yaw) < PART * best;
}
