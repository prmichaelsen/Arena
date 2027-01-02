// @scry.entry
// id: code.arena-bot-edges~2f48f7df
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:bots", "bots", "edges", "falls", "topic:movement", "movement"]
// summary: >
//   How ArenaCraft's bots keep from falling off a level: they stop at edges, jump the gaps they can clear, steer in the air for where they can land, and do not
//   jump in a fight where they would come down on nothing, or more than 3 m lower. The inside of a wall is no floor to them. Also: noFooting, DODGE, bot-edges.js, mindTheGap, lands, drop, void, gap jump, dodge jump, safe footing, landing.
// rationale: >
//   Most of the other levels' floors end in the void, and every mode's bots go through this.
// applies: >
//   bots that fall or jump off a level, changing which gaps bots jump, looking for the floor under a place
// seeded_questions:
//   - "Why do ArenaCraft's bots fall off?"
//   - "How do bots decide to jump a gap?"
//   - "mindTheGap lands drop"
// @scry.entry.end
import * as S from './public/shared.js';

export const drop = (x, y, z) => S.rayWorld([x, y + 0.5, z], [0, -1, 0]) - 0.5; // how far down the floor is
// Nowhere to stand: the inside of a wall, or ground too steep. drop() says -0.5 inside a wall, as if a floor were half a metre up, so this looks down from higher up as well
export function noFooting(x, y, z) {
  const from = drop(x, y, z) < -0.49 ? 2.5 : 0.5, down = S.rayWorld([x, y + from, z], [0, -1, 0]), floor = y + from - down;
  return down < 0.01 || (floor > y - 1 && !!S.ground?.over(x, z) && S.ground.steep(x, z) && floor < S.ground.height(x, z) + 0.05);
}
// Thrown from p at v, does a body come down on something, with room to stop? `deep`: no further down than this
export function lands(p, v, deep = 25) {
  let y = p[1];
  for (let t = 0.1; y > p[1] - deep; t += 0.1) {
    const x = p[0] + v[0] * t, z = p[2] + v[2] * t, under = y - drop(x, y, z); // the floor there, below where it was a moment ago
    y = p[1] + v[1] * t - S.GRAVITY * t * t / 2;
    if (y <= under) return under > p[1] - deep && !noFooting(x, under, z) && drop(x + v[0] * 0.1, under, z + v[2] * 0.1) < 8;
  }
  return false;
}
const DODGE = 3; // m: a jump in a fight comes down no further below than this
// Keeps a bot out of the void: it stops at edges, jumps gaps it can clear, and
// leaves its flight alone after a jump pad. Changes `input` to suit.
export function mindTheGap(b, input) {
  const a = b.ai, [x, y, z] = b.p, run = S.SPEED * (b.swift ? S.SPEED_BOOST : 1), top = run * (b.slowed ?? 1);
  if (S.ground && !S.overChasm(x, z)) { if (b.ground) { a.thrown = false; a.safe = [x, y, z]; } else if (a.thrown) input.f = input.s = 0; return; } // sloped ground everywhere: there is nothing to fall into
  const steer = (dx, dz) => { const s = Math.sin(input.yaw), c = Math.cos(input.yaw); input.f = -s * dx - c * dz; input.s = c * dx - s * dz; };
  if (!b.ground) {
    input.jump = false;
    if (a.thrown) { input.f = input.s = 0; return; }
    // Where will this come down? If that is open space, make for a jump's landing spot or the last safe footing.
    const g = S.GRAVITY * (1 - (b.float?.share ?? 0)), down = (h) => Math.max(0.1, (b.v[1] + Math.sqrt(Math.max(0, b.v[1] ** 2 + 2 * g * (y - h)))) / g);
    const base = (a.hop || a.safe || b.p)[1], t0 = down(base);
    const lost = [0.5, 1, 1.15].some((k) => drop(x + b.v[0] * t0 * k, Math.max(y, base), z + b.v[2] * t0 * k) > 12);
    const to = a.hop || (lost && a.safe);
    if (to) { // brake or push so as to arrive just as we land
      const ex = (to[0] - x) / t0 - b.v[0], ez = (to[2] - z) / t0 - b.v[2];
      if (Math.hypot(ex, ez) > 0.5) steer(ex, ez); else input.f = input.s = 0;
    }
    return;
  }
  a.thrown = false; a.hop = null;
  if (!a.safe || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => drop(x + i, y, z + j) < 8)) a.safe = [x, y, z];
  // standing on the very lip, centre already past it: every step looks like a fall from here, so step back in
  if (drop(x, y, z) > 8) { steer(a.safe[0] - x, a.safe[2] - z); const n = Math.hypot(input.f, input.s) || 1; input.f /= n; input.s /= n; input.jump = false; a.lip = true; return; }
  const s = Math.sin(input.yaw), c = Math.cos(input.yaw);
  let dx = -s * input.f + c * input.s, dz = -c * input.f - s * input.s;
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const speed = Math.hypot(b.v[0], b.v[2]), floor = (d) => drop(x + dx * d, y, z + dz * d);
  // sliding towards an edge in a direction we no longer want
  if (speed > 3 && drop(x + b.v[0] * 0.2, y, z + b.v[2] * 0.2) > 8 && (b.v[0] * dx + b.v[2] * dz) < speed * 0.7) { steer(-b.v[0], -b.v[2]); input.jump = false; return; }
  const reach = top * 2 * S.JUMP / S.GRAVITY; // how far a running jump goes
  const k = run / 10; // the faster they run, the earlier they must look
  // Up a flight of steps with nothing under it, the steps ahead are above this height, and looking down from here misses them: then follow the steps up
  const climbs = (d) => { let up = y; for (let e = 0.3; e < d + 0.01; e += 0.3) { const fall = S.rayWorld([x + dx * e, up + S.STEP, z + dz * e], [0, -1, 0]) - S.STEP; if (fall > 0.1) return false; up -= fall; } return up > y + 0.5; };
  let edge = 0; for (let d = 0.3; d <= 2.4 * k; d += 0.3) if (floor(d) > 8 && !climbs(d)) { edge = d; break; }
  // on a route, an edge beyond the next point does not matter: they turn there
  if (edge && a.to && edge > a.to) { input.jump = false; return; }
  if (!edge) {
    // a jump carries on the way they are already moving, whichever way they would like to go
    if (input.jump && ([0.35, 0.7, 1, 1.15].some((k) => floor(reach * k) > 8) || !lands(b.p, [b.v[0], S.JUMP, b.v[2]], DODGE))) input.jump = false;
    return;
  }
  input.jump = false;
  let land = 0; for (let d = edge + 0.5; d <= edge + reach * 0.8; d += 0.4) { if (noFooting(x + dx * d, y, z + dz * d)) break; if (Math.abs(floor(d)) < 0.8) { land = d; break; } } // not past a wall, nor inside one
  a.leap = !!land && speed > top * 0.85;
  if (land && (edge > 0.6 * k || speed > top * 0.85)) {
    if (edge <= 0.6 * k) { input.jump = true; const far = [1.8, 1.2, 0.7].find((k) => Math.abs(floor(land + k)) < 0.8) || 0.3; a.hop = [x + dx * (land + far), y, z + dz * (land + far)]; }
    return;
  }
  // nowhere to go this way: back off and think of somewhere else
  steer(-dx, -dz); a.goalEnd = 0; a.strafe = -(a.strafe || 1);
}
