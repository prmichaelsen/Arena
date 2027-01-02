// @scry.entry
// id: code.arena-vehicle-glance~ec456adf
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "vehicle-assist", "collision"]
// summary: >
//   What Vehicle Assist of ArenaCraft does in the moment a vehicle touches something: past() moves it aside by a few centimetres when it only just clips a corner, and glance()
//   keeps part of the speed when it runs along a wall. Neither helps in a crash within 20 degrees of head-on. Also: glance.js, corner correction, clip a corner, slide along a wall, slip, reach.
// applies: >
//   changing what happens when a vehicle touches a wall, changing drive() in vehicles.js
// seeded_questions:
//   - "How does a buggy get past a corner it clips?"
//   - "vehicle corner correction slip reach"
// @scry.entry.end
// What a vehicle with Vehicle Assist does in the moment it touches something: called by drive() in vehicles.js, and only when it has `help`.
import * as S from './shared.js';

// It is stopped by something it only just clips: moved aside, up to `reach` metres in all, until it is past. Says whether it does that.
// p: where it was before this step. a: the axis it was moving along.
const STEP = 0.05, MOST = 0.08; // metres: how finely it looks, and how far aside it goes at a time (it does so up to 100 times a second at full speed)
export function past(c, p, a, { reach = 0 }, t) {
  const b = 2 - a, on = Math.sign(c.v[a]) * Math.max(0.3, Math.abs(c.v[a] * t)), first = Math.sign(c.v[b]) || 1;
  const free = (d, ahead) => { const q = [...p]; q[b] += d; q[a] += ahead; return !S.blocked(q, c.tall, c.half); };
  for (let d = STEP; d <= reach + 1e-9; d += STEP) for (const side of [first, -first]) {
    if (!free(side * d, on) || !free(side * d, 0)) continue;
    const q = [...p]; q[b] += side * Math.min(d + 0.01, MOST); if (S.blocked(q, c.tall, c.half)) continue;
    if (S.ground && S.ground.height(q[0], q[2]) > q[1] + 0.3) continue;
    c.p = q; return true;
  }
  return false;
}
// It ran along something: `slip` (0 to 1) of the speed that cost is kept, as long as it was not driven straight at it.
const ALONG = 0.34; // the share of its speed that has to be left: less, and it met the thing within 20 degrees of head-on
export function glance(c, fast, slip) {
  const left = Math.hypot(c.v[0], c.v[2]); if (!slip || left >= fast - 1e-6 || left < fast * ALONG) return;
  const k = 1 + slip * (fast / left - 1); c.v[0] *= k; c.v[2] *= k;
}
