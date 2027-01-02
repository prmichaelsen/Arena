// @scry.entry
// id: code.arena-vehicle-glance~ec456adf
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "vehicle-assist", "collision"]
// summary: >
//   What Vehicle Assist of ArenaCraft does in the moment a vehicle touches something: past() moves it aside by a few centimetres when it only just clips a corner, and glance()
//   keeps part of the speed when it runs along a wall. One that stands against a pillar goes aside from up to 2.6 m in, but never off an edge. Neither helps in a crash within 20 degrees of head-on. Also: glance.js, corner correction, clip a corner, slide along a wall, slip, reach.
// applies: >
//   changing what happens when a vehicle touches a wall, changing drive() in vehicles.js
// seeded_questions:
//   - "How does a buggy get past a corner it clips?"
//   - "vehicle corner correction slip reach"
// @scry.entry.end
// What a vehicle with Vehicle Assist does in the moment it touches something: called by drive() in vehicles.js, and only when it has `help`.
import * as S from './shared.js';

// It is stopped by something it only just clips: moved aside, by up to `reach` metres in all, until it is past. Says whether it does that.
// p: where it was before this step. a: the axis it was moving along. `stuck`: it stands against the thing. Then it goes aside from further in, but slower.
const LOOK = 0.05, SIDE = 8; // metres: how finely it looks. m/s: how fast it goes aside
const STUCK = { reach: 2.6, side: 3.5, fast: 5 }; // and how fast it may push on meanwhile, or it would shoot off once it is free
const DROP = 2.6;
export function past(c, p, a, help, t) {
  const { reach = 0, stuck } = help, far = stuck ? STUCK.reach : reach, most = (stuck ? STUCK.side : SIDE) * t, b = 2 - a, on = Math.sign(c.v[a]) * Math.max(0.3, Math.abs(c.v[a] * t));
  const at = (d, ahead) => { const q = [...p]; q[b] += d; q[a] += ahead; return q; }, free = (q) => !S.blocked(q, c.tall, c.half);
  // how far it is to the open on that side, or Infinity
  const open = (side) => {
    for (let d = LOOK; d <= far + 1e-9; d += LOOK) { const to = at(side * d, 0); if (!free(to)) return Infinity; if (free(at(side * d, on))) return stuck && (S.rayWorld([to[0], to[1] + 0.6, to[2]], [0, -1, 0]) > DROP || S.overChasm(to[0], to[2])) ? Infinity : d; } // not off an edge
    return Infinity;
  };
  // the side it leans to unless the other is much nearer; one that is going aside keeps to its side
  const lean = (stuck && help.side) || Math.sign(c.v[b]) || 1, d = [open(lean), open(-lean)], side = d[0] <= (help.side ? Infinity : d[1] * 1.5 + 0.1) && d[0] < Infinity ? lean : -lean, much = d[side === lean ? 0 : 1];
  if (much === Infinity) return false;
  const q = at(side * Math.min(much + 0.01, most), 0); if (!free(q) || (S.ground && S.ground.height(q[0], q[2]) > q[1] + 0.3)) return false;
  c.p = q; if (stuck) { help.aside = side; c.v[a] = Math.max(-STUCK.fast, Math.min(STUCK.fast, c.v[a])); if (c.v[b] * side < 0) c.v[b] = 0; }
  return true;
}
// It ran along something: `slip` (0 to 1) of the speed that cost is kept, as long as it was not driven straight at it.
const ALONG = 0.34; // the share of its speed that has to be left: less, and it met the thing within 20 degrees of head-on
export function glance(c, fast, slip) {
  const left = Math.hypot(c.v[0], c.v[2]); if (!slip || left >= fast - 1e-6 || left < fast * ALONG) return;
  const k = 1 + slip * (fast / left - 1); c.v[0] *= k; c.v[2] *= k;
}
