// @scry.entry
// id: code.arena-ice-bridge-3-test~3e108818
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:testing", "testing"]
// summary: >
//   Checks bridge 3 of ArenaCraft's ice level: floor, ceiling and sides without a gap, eight panes, and the walk from ledge to ledge and down. Also: test-ice-bridge-3.js, tunnel bridge, closed tube, ledges.
// applies: >
//   changing bridge 3 or the ledges beside it
// seeded_questions:
//   - "What checks the tunnel bridge of the ice level?"
//   - "test-ice-bridge-3.js"
// @scry.entry.end
// Bridge 3 of ArenaCraft's ice level (ice-bridge-3.js): a closed tunnel 6 m wide and 3.5 m high with windows that can be seen through, the ledges at its ends, and bots
// in it. `node test-ice-bridge-3.js`, about five seconds.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { FROM, TO, X } from './ice-bridge-3.js';
import { HEAD, LOOK, WIDE, Y, tunnelBridge } from './ice-tunnel-bridge.js';
import { graph, route } from './paths.js';

const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l); S.checkLevel(level);
const WINDOWS = tunnelBridge({ x: X, end: TO, turned: false }, [[32, -71], [64, -40]]).windows;
const far = (o, d) => S.rayWorld(o, d), up = (x, z) => S.ground.height(x, z);
for (let z = FROM + 0.5; z < TO; z += 0.5) for (const x of [X - 2.9, X, X + 2.9]) {
  assert(Math.abs(far([x, Y + 1, z], [0, -1, 0]) - 1) < 0.01, `no floor at ${x}, ${z}`); assert(Math.abs(far([x, Y + 1, z], [0, 1, 0]) - (HEAD - 1)) < 0.01, `the ceiling is open at ${x}, ${z}`);
  for (const h of [0.4, (LOOK[0] + LOOK[1]) / 2 - Y, 3.3]) for (const s of [-1, 1]) { const d = far([X, Y + h, z], [s, 0, 0]); assert(d >= WIDE - 0.01 && d < WIDE + 0.7, `its side is ${d} m off at ${z}, ${h} m up`); }
}
const panes = l.boxes.filter((b) => b.pane && b.min[1] === LOOK[0] && b.min[2] < TO && b.min[2] > FROM && Math.abs(b.min[0] - X) < 5); assert.equal(panes.length, 2 * WINDOWS.length);
// the canyon runs slantwise under it, so the last window on one side at either end has the ice before it
for (const [a, b] of WINDOWS) assert([-6, 6].some((d) => far([X + d, (LOOK[0] + LOOK[1]) / 2, (a + b) / 2], [0, -1, 0]) > 5), `both windows at ${a} look into the ice`);
assert(far([X, 5, -55], [0, 1, 0]) < 7 && up(X, -55) < 0.5, 'the canyon runs on under it');
// walked from ledge to ledge and back, and off the far ledge down into the canyon
const walk = (pts) => { const e = { p: [pts[0][0], pts[0][2] ?? up(...pts[0]) + 0.05, pts[0][1]], v: [0, 0, 0], ground: true }; let t = 0; for (const [x, z] of pts.slice(1)) while (Math.hypot(x - e.p[0], z - e.p[2]) > 1) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); assert((t += 1 / 125) < 12, `stuck at ${e.p}`); } return e.p[1]; };
const way = [[30, -85], [46, -84.5], [X, -80], [X, -38], [X, -34], [49, -25]]; assert(Math.abs(walk(way) - Y) < 0.3); assert(Math.abs(walk([...way].reverse()) - Y) < 0.3); assert(walk([[X, -38], [51, -37.5], [57, -42]]) < 0.5);
const g = graph(l); assert(route(g, [X, Y + 0.02, -55], [80, 0.05, -35]), 'no way down for a bot'); console.log(`bridge 3: ${TO - FROM} m long, ${2 * WIDE} by ${HEAD} m inside, ${panes.length} panes; ${l.boxes.length} boxes on the level`);
