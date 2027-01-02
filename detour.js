// @scry.entry
// id: code.arena-bot-detour~49895d1a
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:bots", "bots", "topic:pathfinding", "pathfinding", "detour", "boulder"]
// summary: >
//   How one of Arena's bots gets round something it has run into on its route, such as the corner of a boulder: over one point beside it,
//   or by a route that leaves out the point it could not get to. From the steep foot of a wall, where no way begins, it tries out with the game's
//   own movement which direction leads away (wayOut). It keeps its goal. Also: detour.js, stuck bots, corner, narrow gap, around,
//   held up, sidestep, going back and forth, Sirocco, sim.js think, tight links in paths.js, steep foot, wedged, runs at the wall, Ice Caverns.
// rationale: A bot that was held up took a random other goal, ran 14 m back and came into the same gap again, for up to 40 s. Levels are not changed to suit bots.
// applies: bots that stick at a boulder or a corner, changing how bots walk, moving cover on a level because bots stick there
// seeded_questions:
//   - "How does an Arena bot get round a boulder it has run into?"
//   - "arena bot stuck at a corner detour"
//   - "Should a boulder be moved when bots stick at it?"
//   - "How does an Arena bot get away from the steep foot of a wall?"
// @scry.entry.end
import * as S from './public/shared.js';
import { floorAt, onSteep, route, walkable } from './paths.js';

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

// Whoever stands on ground too steep for any way to cross, or is wedged between two things, can walk to no point, and would run at the wall behind which
// the nearest one lies. This runs a body of the same kind in 16 directions (others each time: `turn`), for two seconds at most. Gives the direction that first brings it to a place
// where a route to `to` begins, as a point far off that way, for how many ms, and that route; or null. The place itself is no point to head for: from a
// wedge people get out only by sliding along a wall, aslant to where they end.
const STEP = 1 / 60, WEDGED = 1; // s: as long as the game's own, or another direction seems to lead out; m: who is wedged at a steep foot may hang so far over the ground
function wayOut(p, to, g, turn) {
  const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), been = [];
  let all = Array.from({ length: 16 }, (_, k) => ({ e: { p: [...p], v: [0, 0, 0], ground: true, unaided: true }, yaw: (k + turn) * Math.PI / 8 }));
  for (let t = 1; t <= 20; t++, all = all.filter(({ e }) => flat(e.p, p) > 0.02)) for (const { e, yaw } of all) { // who has not moved after a tenth of a second never does, and costs the most
    for (let i = 0; i < 6; i++) S.move(e, { f: 1, s: 0, jump: false, yaw }, STEP);
    if (!e.ground || flat(e.p, p) < 1.5 || onSteep(...e.p) || S.overChasm(e.p[0], e.p[2]) || been.some((q) => flat(q, e.p) < 1 && Math.abs(q[1] - e.p[1]) < 1)) continue;
    been.push([...e.p]); const way = route(g, e.p, to);
    if (way && walkable(e.p, way[0])) return { way, ms: t * 100, aside: [p[0] - Math.sin(yaw) * 50, p[1], p[2] - Math.cos(yaw) * 50] };
  }
  return null;
}

// Bot b stands still on its route. When the level is in its way (and not a vehicle, or a step it has to jump), its route is changed to go round that.
// `map`: gives the points and links of the level. Says whether it has somewhere new to go.
export function detour(b, now, map) {
  const a = b.ai, next = a.path?.[0]; if (!S.ground || !next) return false;
  const [x, y, z] = b.p, steep = [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([i, j]) => S.ground.over(x + i, z + j) && S.ground.steep(x + i, z + j)) && y < S.ground.height(x, z) + WEDGED; // or right beside it
  const h = a.held, again = h && now - h.since < WITHIN && Math.hypot(...h.p.map((v, i) => v - b.p[i])) < PLACE; if (again) { if (++h.n > TRIES) return false; } else a.held = { p: [...b.p], since: now, n: 1 };
  const free = !steep && walkable(b.p, next); if (free && !again) return false; // the second time that is not believed, nor the point beside it: walkable() looks every 60 cm, which is too coarse for who is wedged
  const off = steep || again ? wayOut(b.p, a.goal, map(), a.held.n / 4) : null; if (off) { a.aside = off.aside; a.off = now + off.ms; } else if (free) return false;
  const past = off ? null : around(b.p, next), way = off ? off.way : past ? [past, ...a.path] : route(map(), b.p, a.goal, new Set([next])); if (!way) return false;
  a.path = way;
  a.goalEnd = Math.max(a.goalEnd, now + 4000); return true;
}
