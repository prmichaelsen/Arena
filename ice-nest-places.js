// @scry.entry
// id: code.arena-ice-nest-places~c179a1eb
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "nest", "topic:level-design", "level-design"]
// summary: >
//   Where the nest's trunks climb the walls of ArenaCraft's ice level: every dozen metres along both canyons, the east cleft and the east approach, on either
//   side in turn, and only in the east. The trunks stop people (ice-nest-solid.js). Also: ice-nest-places.js, nestPlaces, climbs, land.climbs, trunks.
// rationale: >
//   The browser does not have the plan, and the trunks follow its lines.
// applies: >
//   moving or thinning out the nest's trunks, a trunk that stands in a way
// seeded_questions:
//   - "Where are the nest's trunks on the ice level?"
// @scry.entry.end
// A climb: [x, z, dx, dz, thick]: a place in the open and the way from it to the wall. public/ice-nest.js finds the wall and draws the trunk.
import { line } from './ice-plan.js';

const WAYS = [['north canyon', 11.5, 27], ['south canyon', 11.5, 27], ['east cleft', 13, 0], ['east approach', 12, 42]]; // metres from one to the next, and from which x on
const CLEAR = [[48, -59, 9], [44, 54, 11], [101, -10, 15]]; // not where bridges 3 and 4 and the hall stand
export function nestPlaces() {
  const climbs = [], r = (v) => Math.round(v * 100) / 100; let n = 0;
  for (const [name, gap, from] of WAYS) {
    const pts = line(name); let left = gap / 2;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l;
      for (; left < l; left += gap) {
        const x = ax + u * left, z = az + v * left, s = n++ % 2 ? 1 : -1; if (x < from || CLEAR.some(([p, q, d]) => Math.hypot(x - p, z - q) < d)) continue;
        for (const k of n % 3 ? [s] : [s, -s]) climbs.push([x, z, -v * k, u * k, (n * 0.618) % 1].map(r));
      }
      left -= l;
    }
  }
  return { land: { climbs } };
}
