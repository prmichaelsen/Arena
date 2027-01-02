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
// Its shape is tunnelBridge() in ice-tunnel-bridge.js; here is where it stands, and the ledges. test-ice-bridge-3.js checks both.
import { looking } from './facing.js';
import { line } from './ice-plan.js';
import { Y, tunnelBridge } from './ice-tunnel-bridge.js';

export const X = line('bridge 3, a tunnel')[0][0], FROM = -79, TO = -40, END = [[48, -34, Y], [49, -23, Y]]; // the ledge behind it, as far as the model shows one
const AT = { x: X, end: TO, turned: false };

// the shelf in the north from where bridge 1's ends, and the way to the east crust; the tunnel's own bed in the ice
export const bridge3High = [['north shelf', { within: [26.9, -90, 60, -80] }], { pts: [[X, -85, Y], [X, FROM, Y]], half: 3.5 }, { pts: [[X, TO, Y], ...END], half: 3.5 }];
export const bridge3Digs = [...bridge3High, { pts: [[X, FROM, Y - 0.1], [X, TO, Y - 0.1]], half: 3.6 }];

// between the shelf and the canyon's edge one point of the ground would stand up as a spike
export const level3 = (x, z, y) => (x > X - 8 && x < X - 4 && z > -82.5 && z < -77 ? Math.min(y, Y) : y);

export function bridge3({ on }) {
  const canyon = line('north canyon'), i = canyon.findIndex((v) => v[0] === 32), { boxes, veins, tubes } = tunnelBridge(AT, canyon.slice(i, i + 2));
  const up = (z, x = X) => [x, Y + 0.02, z], end = END.at(-1);
  return { boxes, land: { veins, tubes },
    ways: [[on(28, -85), on(38, -85), on(46, -84.5), on(X, -80.5), up(-74), up(-59), up(-44), up(-38.5), up(-37.5, X + 3)], [up(-38.5), on(X, -33), on(end[0], end[1] - 1)]],
    hops: [[up(-37.5, X + 3), on(X + 9, -42)]],
    items: [{ p: on(end[0], end[1]), hp: 100, wait: 30000 }], spawns: [on(44, -85, 0.05), looking(on(50, -27, 0.05), 168)] };
}
