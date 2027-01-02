// @scry.entry
// id: code.arena-hill-places~59564737
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:king-of-the-hill", "king-of-the-hill"]
// summary: >
//   Where King of the Hill's circle can be on each ArenaCraft level, how wide it is there, and where bots can stand in it. It is 6.25 m wide to each side since 2027-01-02, half of the 12.5 m before; Pocket has 10 m and Moonshot's islands 8.5 m. Also: hill spots, HILLS, HILL_WIDE, hill size, radius, no belt, floorAt, ringPoints, WAYS, bots' routes on levels without ways, Moonshot routes, Vantage's higher platforms.
// applies: >
//   adding a level, moving a hill, changing how wide the hill is
// seeded_questions:
//   - "Where can the hill be on Sunder?"
//   - "How wide is the hill, and on which levels is it wider?"
//   - "Why do ringPoints lie outside the hill?"
//   - "Which of Vantage's high platforms can have the hill?"
//   - "king of the hill places level"
// @scry.entry.end
// Where the circle of King of the Hill is on each level. It is a little wider than the circles of the other modes, whose places are
// in mode-places.js, so it has places of its own: the whole circle on one floor, with nothing to fall off inside it and no conveyor belt.
// HILL_WIDE to each side, or `r`, or the fourth number of a place. Until 2027-01-02 HILL_WIDE was 12.5, twice as much; the originator asked for half. These
// stayed as they were: Pocket's 10, and the 8.5 of Moonshot's islands, which it covers from edge to edge; both had been too small for 12.5.
// Mirewood's has been 6.25 since 2027-01-01: all of it dry, with no jump pad in it, no wall through it and no tree near its middle.
// test-hill.js checks all of this against the levels, belts too.
import * as S from './public/shared.js';
import { HILL_WIDE } from './public/modes.js';
import { places } from './mode-places.js';

const HILLS = {
  orbit: { at: [[17, 0, 0], [0, 0, 17], [-17, 0, 0], [0, 0, -17]] },
  foundry: { at: [[-20.5, 0, 6], [20.5, 0, -6], [3, 0, 12], [-3, 0, -12]] },
  moonshot: { at: [[0, 0, 0], [0, 0, -42, 8.5], [36, 6, -21, 8.5], [36, 0, 21, 8.5], [0, 6, 42, 8.5], [-36, 0, 21, 8.5], [-36, 6, -21, 8.5]] },
  pocket: { r: 10, at: [[8.5, 0, 8.5], [-8.5, 0, -8.5], [8.5, 0, -8.5], [-8.5, 0, 8.5]] },
  vantage3: { at: [[-4.5, 8, 4.5], [-1.5, 0, 66], [1.5, 0, -66], [64.5, 0, 88.5], [-64.5, 0, -88.5], [0, 8, -94.5], [0, 8, 94.5], [-82.5, 0, 13.5], [82.5, 0, -13.5],
    // the higher platforms (asked for on 2026-12-31): both sides, then the four corners. The nests (18 and 14 m up), the tower (17 m) and the squares half way along the walkways have room for 6 or 7 m only
    [94.5, 10, 0], [-94.5, 10, 0], [94.5, 12, 94.5], [-94.5, 12, -94.5], [-94.5, 8, 94.5], [94.5, 8, -94.5]] },
  sunder: { at: [[21, 0, 6], [15, 0, 70.5], [-57, 0, 18], [48, 0, -54], [0, 0, -54], [-42, 0, 70.5], [78, 0, -16.5], [-93, 0, -9]] },
  gulch: { at: [[21, 0, -16.5], [-7.5, 0, 31.5], [57, -1, 49.5], [-58.5, 0, -60], [55.5, 0, -66], [-69, 9, 4.5], [22.5, 0, -52.5], [93, 0, 16.5]] },
  sirocco: { at: [[0, -2, 0], [-8, 11, 31], [8, 11, -31], [-92.5, -1, -1], [92.5, -1, 1], [-52, 0, -4], [52, 0, 4], [-74, 7, 72], [74, 7, -72]] },
  mirewood: { r: 6.25, at: [[-12, 1, 16.5], [18, 1, -18], [39, 1, 52.5], [-49.5, 0, -21], [58.5, 1, 3], [-49.5, 1, 24], [-15, 1, -40.5]] },
  ice: { at: [[0, 0, -44], [-2, 0, 69], [100, 0, -10], [-34, 0, -69], [57, 0, 67], [-66, 0, 67], [64, 0, -42]] }, // the bends of both canyons, and the hall of the east base
  sandbox: { at: [[-13, 0, -18], [13, 0, -18], [0, 0, 27]] },
};
export const hasHills = (id) => Object.hasOwn(HILLS, id);

// The floor at x, z near the height y, as far as `up` over it, or null where there is none within `down` under it.
// On sloped ground it looks from just over the slope there, or it would find the tops of trees.
export function floorAt(x, y, z, up = 2.6, down = S.ground ? 5 : 1.2) {
  const from = S.ground?.over(x, z) ? Math.max(y + up, S.ground.height(x, z) + 1.5) : y + up, f = from - S.rayWorld([x, from, z], [0, -1, 0]); return f < y - down ? null : f;
}
// For the level in play (S.setLevel): [{ p, r, lo, hi, stand }]. `lo` and `hi`: the lowest and highest floor in it, as on a slope they are
// metres apart. `stand`: where someone can stand in it, 1.5 m apart, not at an edge and not on a jump pad, for the bots. A level without a list uses its other places.
export function hills(id, wide = HILL_WIDE) {
  const l = HILLS[id], all = l ? l.at.map(([x, y, z, r]) => ({ p: [x, y, z], r: r ?? l.r ?? wide })) : places(id).map(({ p, r }) => ({ p, r }));
  return all.map(({ p: [x, y, z], r }) => {
    const mid = S.blocked([x, y + 0.05, z]) ? y : floorAt(x, y, z, 1.5) ?? y, stand = [], n = Math.ceil(r / 1.5); let lo = mid, hi = mid;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const dx = i * 1.5, dz = j * 1.5, far = Math.hypot(dx, dz); if (far > r) continue;
      const f = floorAt(x + dx, mid, z + dz); if (f === null || f > mid + (S.ground ? 3.5 : 2.5)) continue;
      lo = Math.min(lo, f); hi = Math.max(hi, f);
      if (far < r - 1.2 && f < mid + (S.ground ? 3.5 : 0.8) && !S.blocked([x + dx, f + 0.05, z + dz], undefined, 0.7) && !S.ground?.steep(x + dx, z + dz) && !S.pads.some((q) => Math.hypot(q.p[0] - x - dx, q.p[2] - z - dz) < 2.5)
        && [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([a, b]) => floorAt(x + dx + a, f, z + dz + b, 1.5) !== null)) stand.push([x + dx, f, z + dz]);
    }
    return { p: [x, Math.round(mid * 100) / 100, z], r, lo, hi, stand: stand.length ? stand : [[x, mid, z]] };
  });
}
// Eight points round each of these places, for the bots' routes in every mode on a level that lists no ways: without them they found no way round the cover in the
// middle of Moonshot's islands, and one half of an island was cut off from the other. They lie as far out as the old, wider circles reached (WAYS):
// nearer in, bots found no way to the strip behind the Sandbox's wall, which is in the hill there.
const WAYS = 12.5;
export const ringPoints = (id) => hills(id, WAYS).flatMap(({ p, r, stand }) => Array.from({ length: 8 }, (_, i) => {
  const at = [p[0] + Math.sin(i * Math.PI / 4) * (r - 2.5), p[2] + Math.cos(i * Math.PI / 4) * (r - 2.5)], off = (q) => Math.hypot(q[0] - at[0], q[2] - at[1]);
  return stand.reduce((a, b) => (off(b) < off(a) ? b : a));
}));
