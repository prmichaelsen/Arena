// @scry.entry
// id: code.arena-bot-detour~49895d1a
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:bots", "bots", "topic:pathfinding", "pathfinding", "detour", "boulder"]
// summary: >
//   How one of Arena's bots gets round something it has run into on its route, such as the corner of a boulder: over one point beside it,
//   or by a route that leaves out the point it could not get to. It keeps its goal. Also: detour.js, stuck bots, corner, narrow gap, around,
//   held up, sidestep, going back and forth, Sirocco, sim.js think, tight links in paths.js.
// rationale: A bot that was held up took a random other goal, ran 14 m back and came into the same gap again, for up to 40 s. Levels are not changed to suit bots.
// applies: bots that stick at a boulder or a corner, changing how bots walk, moving cover on a level because bots stick there
// seeded_questions:
//   - "How does an Arena bot get round a boulder it has run into?"
//   - "arena bot stuck at a corner detour"
//   - "Should a boulder be moved when bots stick at it?"
// @scry.entry.end
import * as S from './public/shared.js';
import { floorAt, route, walkable } from './paths.js';

const TRIES = 3, WITHIN = 6000, PLACE = 3; // so many detours from one place, in ms and metres round it; then it thinks of somewhere else to go, as it does without this

// A point beside p from which somebody can walk on to `to`, also when they cut the corner there, as bots do: the one that makes the shortest way, or null.
export function around(p, to) {
  const spots = [];
  for (const r of [2, 3.5, 5, 7]) for (let k = 0; k < 16; k++) {
    const dx = Math.sin(k * Math.PI / 8), dz = Math.cos(k * Math.PI / 8), x = p[0] + dx * r, z = p[2] + dz * r;
    spots.push({ far: r + Math.hypot(x - to[0], z - to[2]), at: [x, z], cut: [p[0] + dx * (r - 1.3), p[2] + dz * (r - 1.3)] });
  }
  for (const s of spots.sort((a, b) => a.far - b.far)) {
    const at = floorAt(s.at[0], p[1], s.at[1]);
    if (walkable(p, at) && walkable(at, to) && walkable(floorAt(s.cut[0], p[1], s.cut[1]), to)) return at;
  }
  return null;
}

// Bot b stands still on its route. When the level is in its way (and not a vehicle, or a step it has to jump), its route is changed to go round that.
// `map`: gives the points and links of the level. Says whether it has somewhere new to go.
export function detour(b, now, map) {
  const a = b.ai, next = a.path?.[0]; if (!S.ground || !next || walkable(b.p, next)) return false;
  const h = a.held; if (h && now - h.since < WITHIN && Math.hypot(...h.p.map((v, i) => v - b.p[i])) < PLACE) { if (++h.n > TRIES) return false; } else a.held = { p: [...b.p], since: now, n: 1 };
  const past = around(b.p, next), g = past ? null : map(), way = g && route(g, b.p, a.goal, new Set([next]));
  if (past) a.path.unshift(past); else if (way) a.path = way; else return false;
  a.goalEnd = Math.max(a.goalEnd, now + 4000); return true;
}
