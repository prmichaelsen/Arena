// @scry.entry
// id: code.arena-ice-west-crust~34ad5d8d
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "bridge", "ledge", "topic:level-design", "level-design"]
// summary: >
//   Bridge 2 of ArenaCraft's ice level with the west crust: the ledge on top of the ice from bridge 1 round the west of the cavern, and the closed tunnel of ice from
//   its end over the south canyon to the southern ledge, 12 m up. Also: tunnel bridge, pane d, west crust, south shelf, ways on top of the ice, hop into the canyon.
// rationale: >
//   One file for each piece of the level. The two are one piece, as either leads nowhere without the other.
// applies: >
//   changing bridge 2 or the western ledge, joining the southern ledge to bridge 2
// seeded_questions:
//   - "Where is bridge 2 of the ice level built?"
//   - "Where does bridge 1 of the ice level lead?"
//   - "ice level west crust bridge 2 code"
// @scry.entry.end
// No rough model showed these: the places are the plan's, and bridge 2 is bridge 3 turned half round, as the canyon under it runs at the same slant.
import { looking } from './facing.js';
import { CAVERN, line } from './ice-plan.js';
import { Y, tunnelBridge } from './ice-tunnel-bridge.js';
import { slabs } from './public/ice-roof.js';

export const X = line('bridge 2, a tunnel')[0][0], FROM = 39.5, TO = 78.5, CRUST = line('west crust'), SHELF = line('bridge 2, a tunnel')[1]; // the tunnel itself; its south end comes out on the southern ledge
export const AT = { x: X, end: FROM, turned: true };

// the crust, and the way from it into the tunnel; the way out to the southern ledge; the tunnel's own bed in the ice
export const bridge2High = [['west crust'], { pts: [CRUST.at(-1), SHELF], half: 3.5 }]; // no roof of a labyrinth tunnel under it may stand up into it
export const bridge2Digs = [['west crust'], { pts: [CRUST.at(-1), [X, FROM, Y]], half: 3.5 }, { pts: [[X, TO, Y], SHELF], half: 3.5 }, { pts: [[X, FROM, Y - 0.1], [X, TO, Y - 0.1]], half: 3.6 }];

// The ice between the crust and the cavern is only 4 m thick in the north, too thin for the ground's squares, which make a row of spikes of it: this is a smooth ridge
// there, up to the edge of the cavern's roof. Where the canyon comes near in the south there is no room for a ridge: the ledge is open, and people can drop into the canyon
const OVAL = [[CAVERN.x - CAVERN.rx + CAVERN.rz, 0], [CAVERN.x + CAVERN.rx - CAVERN.rz, 0]];
const RIDGE = { add: [{ pts: [[-9, -28], [-15.5, -25], [-28, -13.5]], half: 4 }], cut: [{ pts: OVAL, half: 28 }, { pts: CRUST.map((p) => p.slice(0, 2)), half: 3.9 }], y0: 11, y1: 17.2, row: 1, cell: 1, hide: 'under' };
export const brink = (x, z, y) => ((x > -31 && x < X && z > 25 && z < 38) || (x > -31 && x < -9.4 && z > -29.4 && z < -10 && z - x * 0.77 > -22) ? Math.min(y, Y - 0.05) : y); // in the north RIDGE is what one sees, not the ground before it

// Where the approach and crouch tunnel 1 run under the crust the ground beside their roofs sinks by up to a metre, as its squares reach into what is dug there. This lies over that
const OVER = 0.04, DECK = { add: [{ pts: [[-36, -12.5], [-36, 14], [-20.8, 30.1]], half: 3.9 }], y0: 11, y1: Y + OVER, row: 1, cell: 1.25, hide: 'under' };

export function westCrust({ on }) {
  const canyon = line('south canyon'), i = canyon.findIndex((v) => v[0] === -34), { boxes, veins, tubes } = tunnelBridge(AT, canyon.slice(i, i + 2));
  const up = (z, x = X) => [x, Y + 0.02, z], top = (x, z, over = 0.02) => { const p = on(x, z, over); return [x, Math.max(p[1], Y + OVER + over), z]; };
  return { boxes: [...boxes, ...[DECK, RIDGE].flatMap((r) => slabs(r, 0x8ad3ea))], roofs: [DECK, RIDGE], land: { veins, tubes },
    ways: [[top(-20.5, -26.5), top(-28, -19.5), top(-35.5, -12), top(-36, 0), top(-35.5, 14), top(-27, 23.5), top(X, 33), up(37.5), up(44), up(59), up(74), top(X, 81), top(X, 85)], [up(37.5), up(37.2, X - 3)]],
    hops: [[up(37.2, X - 3), on(X - 9, 41.5)]],
    items: [{ p: top(-36, 1), hp: 100, wait: 30000 }, { p: up(59), hp: 50, wait: 15000 }], spawns: [looking(on(-29, -23, 0.05), 162), looking(top(-34, 18, 0.05), -127), on(X, 82, 0.05)] };
}
