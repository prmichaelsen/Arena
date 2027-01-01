// @scry.entry
// id: code.arena-ice-bridge-3~af063e14
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "bridge", "topic:level-design", "level-design"]
// summary: >
//   Bridge 3 of ArenaCraft's ice level: a closed tunnel of ice, 6 m wide and 3.5 m high, over the east half of the north canyon, 12 m up, with four windows of
//   thin ice in each side and arches of resin round it, and the ledges at both its ends. Also: tunnel bridge, tube, pane e, north shelf, east crust, hops down.
// rationale: >
//   One file for each piece of the level.
// applies: >
//   changing bridge 3, building bridge 2 like it, joining the ledges on top of the ice in the east
// seeded_questions:
//   - "Where is the tunnel bridge of the ice level built?"
//   - "How do people get off the ledge behind bridge 3?"
//   - "ice level closed bridge thin ice windows"
// @scry.entry.end
// Sizes are those of agent/design/mocks/ice-level-chunks/tunnel-bridge/; test-ice-bridge-3.js checks them.
import { half, line } from './ice-plan.js';

export const X = line('bridge 3, a tunnel')[0][0], Y = 12, WIDE = half('bridge 3, a tunnel'), HEAD = 3.5, FROM = -79, TO = -40;
export const WINDOWS = [-69.5, -61.5, -53.5, -45.5].map((z) => [z, Math.min(z + 6, TO - 0.8)]), LOOK = [12.9, 15]; // along the bridge, and from where to where they are open
const SILL = -34.5;  // its floor goes on this far, as the canyon's edge runs slantwise past its end
const SIDE = 0.6, END = [[48, -34, Y], [49, -23, Y]]; // the ledge behind it, as far as the model shows one

// the shelf in the north from where bridge 1's ends, and the way to the east crust; the tunnel's own bed in the ice
export const bridge3High = [['north shelf', { within: [26.9, -90, 60, -80] }], { pts: [[X, -85, Y], [X, FROM, Y]], half: 3.5 }, { pts: [[X, TO, Y], ...END], half: 3.5 }];
export const bridge3Digs = [...bridge3High, { pts: [[X, FROM, Y - 0.1], [X, TO, Y - 0.1]], half: 3.6 }];

// between the shelf and the canyon's edge one point of the ground would stand up as a spike
export const level3 = (x, z, y) => (x > X - 8 && x < X - 4 && z > -82.5 && z < -77 ? Math.min(y, Y) : y);

export function bridge3({ on }) {
  const ICE = 0x8ad3ea, RESIN = 0x4a3540, boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, more = { ice: 'fallen' }, c = ICE) => boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], c, bare: true, ...more });
  const a = X - WIDE, b = X + WIDE, top = Y + HEAD;
  B(a - SIDE, b + SIDE, Y - 1.2, Y, FROM, SILL); B(a - SIDE, b + SIDE, top, top + SIDE, FROM, TO);
  for (const [x0, x1] of [[a - SIDE, a], [b, b + SIDE]]) {
    B(x0, x1, Y, LOOK[0], FROM, TO); B(x0, x1, LOOK[1], top, FROM, TO);
    [FROM, ...WINDOWS.flat(), TO].forEach((z, i, all) => { if (i + 1 === all.length) return; if (i % 2 === 0) B(x0, x1, ...LOOK, z, all[i + 1]); else B(x0 + 0.05, x1 - 0.05, ...LOOK, z, all[i + 1], { pane: true }, 0xbfeaff); });
  }
  // arches of resin round it, at the windows' edges
  for (const z of [-79, -71.5, -63.5, -55.5, -47.5, -40.8]) {
    const o = SIDE + 0.5, more = { ice: 'resin' }; B(a - o, a - SIDE, Y - 1.7, top + o, z, z + 0.8, more, RESIN); B(b + SIDE, b + o, Y - 1.7, top + o, z, z + 0.8, more, RESIN);
    B(a - SIDE, b + SIDE, top + SIDE, top + o, z, z + 0.8, more, RESIN); B(a - SIDE, b + SIDE, Y - 1.7, Y - 1.2, z, z + 0.8, more, RESIN);
  }
  // it hangs on the canyon's walls by veins, in the picture only
  const [p, q] = [1, 2].map((i) => line('north canyon')[line('north canyon').findIndex((v) => v[0] === 32) + i - 1]), wall = (x, s) => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) + s * 14.5; // where the canyon's walls are, north and south, at x
  const veins = [-1, 1].flatMap((s) => [-1, 1].map((n) => ({ r: 0.5, pts: [[3.8, 11, -6], [5.2, 8.5, -2.5], [6.2, 3, 1]].map(([x, y, z]) => [X + s * x, y, wall(X + s * x, n) + n * z]) })));

  const up = (z, x = X) => [x, Y + 0.02, z], end = END.at(-1);
  return { boxes, land: { veins },
    ways: [[on(28, -85), on(38, -85), on(46, -84.5), on(X, -80.5), up(-74), up(-59), up(-44), up(-38.5), up(-37.5, X + 3)], [up(-38.5), on(X, -33), on(end[0], end[1] - 1)]],
    hops: [[up(-37.5, X + 3), on(X + 9, -42)]],
    items: [{ p: on(end[0], end[1]), hp: 100, wait: 30000 }], spawns: [on(44, -85, 0.05), on(X, -31, 0.05)] };
}
