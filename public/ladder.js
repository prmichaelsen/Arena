// @scry.entry
// id: code.arena-ladder~7d4be438
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:movement", "movement", "topic:level-design", "level-design", "ladder", "crane", "climbing"]
// summary: >
//   Ladders that people climb in ArenaCraft; the one in the mast of the tower crane (Sunder and the Sandbox) is the only kind there is. Walking at it takes hold, the same
//   key then climbs, the opposite one climbs down, no key hangs still, and jump lets go. Whoever steps off at the top takes hold by themselves. At the top one is carried over the edge. A hard hit knocks
//   people off for half a second. Bots never climb. Also: ladder.js, climb(), onLadder(), knocked(), ladders level format, e.rung, rung, input.climb, UP, DOWN, hang, let go.
// rationale: >
//   The game had no way up but steps, jumps, pads and the jetpack, and the originator asked for the crane's ladder to work.
// applies: >
//   changing how people climb, adding a ladder to a level, somebody who falls off a ladder or sticks to it, asking why bots do not climb the crane
// seeded_questions:
//   - "How do ladders work in ArenaCraft?"
//   - "How do I add a ladder to a level?"
//   - "Why do bots not climb the crane?"
//   - "ladder climb crane arena"
// @scry.entry.end
// A level's `ladders`: [{ min: [x, y, z], max: [x, y, z], face: [fx, fz] }, ...]: where the middle of somebody's feet is when they can hold on, `max[1]` being
// the floor at the top; `face`, a length of 1 along x or z, is the way one looks at the rungs. One hangs at the far end of the box and gets off PAST it, over that floor.
// move() in shared.js calls climb() first, and only for input that has `climb`, as the page's own player has. The server takes people's word for where they are.
export const UP = 1 / 3, DOWN = 1 / 2; // shares of running speed: 6 and 9 m/s, so 4.5 s up the crane and 3 s down
const PAST = 0.5, OFF = 0.5; // m past the hanging place at which one is off it at the top; s for which a hard hit keeps people off it
const SHORT = 0.06; // m: one hangs this much short of where the rungs stop a body
const HARD = 4; // m/s: what counts as a hard hit

// more: m over the top at which the feet still count as on it; past: m beyond the far end of the box
const inside = (l, p, more = 0, past = 0) => p[1] >= l.min[1] - 0.05 && p[1] < l.max[1] + more && [0, 2].every((a) => { const f = l.face[a / 2] * past; return p[a] >= l.min[a] + Math.min(0, f) && p[a] <= l.max[a] + Math.max(0, f); });
// Is somebody with their feet at p on a ladder, for drawing them? Not while they stand at its foot
export const onLadder = (ladders, p) => ladders.find((l) => p[1] > l.min[1] + 0.3 && inside(l, p, 0.05)) ?? null;
// Something pushed e, at v m/s: too hard to hold on?
export function knocked(e, v) { if (Math.hypot(...v) > HARD) { if (e.rung) delete e.rung; e.loose = OFF; } }

// One step of somebody at a ladder. way: [dx, dz], where their keys point, a length of 1 or 0; speed: how fast they would run. w: slide() of shared.js.
// True when it has moved them, and nothing else is to.
export function climb(ladders, e, input, way, speed, dt, w) {
  if (e.loose > 0) { e.loose -= dt; return false; }
  const l = ladders.find((q) => (e.rung ? inside(q, e.p, 1, PAST + 0.2) : inside(q, e.p, -0.1))), to = l ? way[0] * l.face[0] + way[1] * l.face[1] : 0;
  if (e.ground) e.drop = false;
  if (!l || input.jump) { // jump lets go, and one falls all the way unless one pushes at the ladder again
    if (e.rung) { e.drop = true; e.v = [0, 0, 0]; } delete e.rung; return false;
  }
  if (!e.rung) {
    if (e.flung && e.v[1] > 0) return false; // on its way up off a jump pad or a blast
    if (to < 0.5 && (e.ground || e.drop || e.v[1] > 0)) return false; // from the floor and out of a jump only who pushes at it; who steps off at the top is caught
    e.rung = { key: null, go: 0 };
  }
  // Which way a key climbs is settled when it is pressed, so that one can look round while holding it
  const r = e.rung, key = way[0] || way[1] ? (Math.abs(input.f) >= Math.abs(input.s) ? `f${Math.sign(input.f)}` : `s${Math.sign(input.s)}`) : null;
  if (key !== r.key || !r.go) { r.key = key; r.go = key === null || Math.abs(to) < 0.3 ? 0 : Math.sign(to); }
  e.ground = e.flung = e.thrust = e.drop = false;
  const a = l.face[0] ? 0 : 2, s = l.face[a / 2], side = 2 - a, end = s > 0 ? l.max[a] : l.min[a], top = l.max[1];
  const pull = (v) => Math.max(-4, Math.min(4, v * 10)); // gently to the middle of the rungs
  e.v = [0, 0, 0]; e.v[side] = pull((l.min[side] + l.max[side]) / 2 - e.p[side]);
  if (r.go > 0 && e.p[1] >= top) { // over the edge
    e.p[1] = top + 1e-3; e.v[a] = s * Math.max(speed / 2, 4); w.slide(e, side, e.v[side] * dt); w.slide(e, a, e.v[a] * dt);
    if ((e.p[a] - end) * s >= PAST) { delete e.rung; e.ground = true; }
    return true;
  }
  e.v[a] = pull(end - SHORT * s - e.p[a]); e.v[1] = r.go * speed * (r.go > 0 ? UP : DOWN);
  w.slide(e, side, e.v[side] * dt); w.slide(e, a, e.v[a] * dt);
  if (r.go > 0) e.v[1] = Math.min(e.v[1], (top + 1e-3 - e.p[1]) / dt);
  if (w.slide(e, 1, e.v[1] * dt) && r.go < 0) { e.v[1] = 0; e.ground = true; delete e.rung; } // at the foot: walking on goes away from it
  return true;
}
