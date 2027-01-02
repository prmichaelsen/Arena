// @scry.entry
// id: code.arena-firefight-ways~83ff5ed5
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "topic:pathfinding", "pathfinding", "level-check"]
// summary: >
//   Checks that on a level with a firefight each stage of the creature gets from each of its nests to the vein and to the vein's end, and how many metres that is.
//   Used by test-firefight.js and tools/firefight-bots.js. Also: firefight-ways.js, nestWays, no way from the nest, stage cannot get out.
// applies: >
//   moving a nest or the vein of a level, changing a stage's size
// seeded_questions:
//   - "Does every creature get from its nest to the vein?"
// @scry.entry.end
import * as S from './public/shared.js';
import { graph } from './paths.js';
import { mapFor } from './creature-paths.js';
import { bodyFor } from './creature-mind.js';
import { KINDS } from './public/creature-kinds.js';
import { FIRST, along } from './public/firefight.js';

// [{ nest, stage, vein, end }]: metres from the nest to the vein's front as the match begins, and to its last point; Infinity where there is no way
export function nestWays(level) {
  S.setLevel(level); const map = mapFor(graph(level.ways ? level : { ...level, ways: [], free: true }));
  const long = (from, to, k) => { const w = map.way(from, to, bodyFor(KINDS[k])); return w?.all ? w.path.reduce(([s, a], q) => [s + Math.hypot(...q.map((v, i) => v - a[i])), q], [0, from])[0] : Infinity; };
  return level.nests.flatMap((n) => n.stages.map((k) => ({ nest: n.name, stage: k, vein: long(n.p, along(level.vein, FIRST), k), end: long(n.p, level.vein.at(-1), k) })));
}
