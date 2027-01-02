// @scry.entry
// id: code.arena-bike-climb~f9cc0145
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "hover-bike", "topic:terrain", "terrain", "collision"]
// summary: >
//   Where ArenaCraft's hover bike gets over things while it boosts: climb() takes it up a steep bank of up to 12 m, such as the sides of Gulch's mesas, turning its
//   speed up the slope and forward again at the rim; hop() lifts it over a low edge (1.05 m) or a low boulder (1.6 m). Higher and sheerer walls stop it, as does everything steep without boost.
//   Also: bike-climb.js, BANK, HOP, ramp up, ride up a slope, magical stop, invisible wall, stopped dead, cliff, mesa, rim, crest, ledge, lip, bank().
// applies: >
//   changing what a boosting hover bike can get over, a hover bike stops dead at a slope or a rock, making a level with vehicles and steep ground, changing drive() in vehicles.js
// seeded_questions:
//   - "How steep and how high a bank can the hover bike ride up?"
//   - "Why does the hover bike stop dead at a slope?"
//   - "hover bike boost climb mesa side"
// @scry.entry.end
// What a hover bike does with the ground and the edges in front of it while it boosts. Called by drive() in vehicles.js, in every small step of its way.
// Without boost, and for the buggy, none of this runs: steep ground stops them, and they get over 0.7 m.
import * as S from './shared.js';

export const BANK = { rise: 12, sheer: 3.2 }; // it rides up a steep bank that is at most this high from foot to rim, in metres, and nowhere steeper than this, in metres up per metre along (73 degrees)
export const HOP = { edge: 1.05, rock: 1.6 }; // metres: the highest edge that it lifts itself over, and how high a boulder may stand out of the ground for it to get over that, also from a dip beside it
const DIP = 1.5; // metres: the deepest such dip
const DRAG = 16; // m/s lost in each second of riding straight up, on top of what gravity takes: with no run-up it does not get far
const LEAST = 5; // m/s along the slope: slower than that, it slides back
const CREST = 6; // m/s: as fast as it still rises when it comes over the rim. The rest of its speed goes on along the ground.
const FLAT = 1.5, LOOK = 0.5; // metres: a bank ends where the ground can be driven on for this long; how finely it looks

// The bank a place is on: how high it is from foot to rim, and how steep at most. Follows the steepest way up and down from there.
export function bank(x, z) {
  let sheer = 0; const ends = [1, -1].map((way) => {
    let p = [x, z], end = S.ground.height(x, z), flat = 0;
    for (let n = 0; n < 80 && flat < FLAT; n++) {
      const [sx, sz] = S.ground.slope(...p), s = Math.hypot(sx, sz); if (S.ground.steep(...p)) { sheer = Math.max(sheer, s); flat = 0; } else flat += LOOK;
      if (s < 1e-6) break; p = [p[0] + way * sx / s * LOOK, p[1] + way * sz / s * LOOK]; if (!flat) end = S.ground.height(...p);
    }
    return end;
  });
  return { rise: ends[0] - ends[1], sheer };
}

// It has just been moved along the ground by one small step of `t` seconds. On a bank it can take it goes up it, turning its speed up the slope;
// says whether it did. Comes over the rim with its speed turned forward again, so that it is not thrown into the sky.
export function climb(c, t) {
  const was = c.up; c.up = false; if (c.boosting && onBank(c, t)) return c.up = true;
  if (was && c.v[1] > CREST) {
    const flat = Math.hypot(c.v[0], c.v[2]) || 1, k = c.boosting ? Math.sqrt(Math.max(flat * flat, flat * flat + c.v[1] ** 2 - CREST ** 2)) / flat : 1;
    c.v = [c.v[0] * k, CREST, c.v[2] * k];
  }
  return false;
}
function onBank(c, t) {
  const g = S.ground, [x, y, z] = c.p; if (!g.endless && [0, 2].some((a) => c.p[a] < g.min[a] + 1 || c.p[a] > g.max[a] - 1)) return false; // the edge of the map
  const up = g.height(x, z) - y, flat = Math.hypot(c.v[0], c.v[2]); if (up <= 0 || flat < 1e-3 || !g.steep(x, z)) return false;
  const [sx, sz] = g.slope(x, z), dx = c.v[0] / flat, dz = c.v[2] / flat, rise = dx * sx + dz * sz; if (rise <= 0) return false;
  const along = Math.hypot(1, rise), speed = Math.hypot(flat, Math.max(0, c.v[1])) - DRAG * rise / along * t; if (speed < LEAST) return false;
  const b = bank(x, z); if (b.rise > BANK.rise || b.sheer > BANK.sheer) return false;
  const to = [x, y + up + 1e-4, z]; if (S.blocked(to, c.tall, c.half)) return false; // something stands on the bank
  c.p = to; c.v = [dx * speed / along, speed * rise / along, dz * speed / along]; return true;
}

const low = (b) => b.rock && b.max[1] - (S.ground?.height((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2) ?? b.min[1]) < HOP.rock;
// Stopped at `before` on its way along axis `a`: lifted over what is in its way if that is low enough. Says whether it got over.
export function hop(c, before, a, t) {
  const to = [...before]; to[a] += c.v[a] * t; let high = 0;
  const foot = Math.min(before[1], before[1] + 0.6 - S.rayWorld([before[0], before[1] + 0.6, before[2]], [0, -1, 0])); // an edge is measured from what is under the bike: in the air it would clear posts and railings that are there to stop it
  for (const b of S.around(to, c.half)) if ([0, 2].every((k) => to[k] + c.half > b.min[k] && to[k] - c.half < b.max[k]) && to[1] + c.tall > b.min[1] && to[1] < b.max[1]) { const over = b.max[1] - before[1]; if (b.max[1] - foot > HOP.edge && !(low(b) && over < HOP.rock + DIP)) return false; high = Math.max(high, over); }
  const q = [before[0], before[1] + high + 0.01, before[2]]; if (S.blocked(q, c.tall, c.half)) return false;
  q[a] = to[a]; if (S.blocked(q, c.tall, c.half)) return false;
  c.p = q; return true;
}
