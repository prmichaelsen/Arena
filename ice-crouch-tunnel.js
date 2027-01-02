// @scry.entry
// id: code.arena-ice-crouch-tunnel-1~334760bc
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "crouch-tunnel", "topic:level-design", "level-design"]
// summary: >
//   Crouch tunnels 1 and 2 of ArenaCraft's ice level, 1.2 m wide and 1.3 m high (3 and 4, which climb to the bridges, are in ice-climb-tunnel.js). Tunnel 1 goes from the west approach by the big bridge 10 m down to the
//   labyrinth, on a smooth slope, and tunnel 2 from the east end of the big bridge to the north canyon, level. Makes the boxes on both sides and overhead out of its line on the plan, what the browser draws, and the line bots crouch
//   along. Also: secret tunnel, shortcut, slope, land.burrows, ROW, strips, crawls, ice-crouch-tunnel.js.
// rationale: >
//   The ground is a grid of 1.25 m, wider than the tunnel, so its walls have to be boxes; and it runs aslant, so they are thin strips.
// applies: >
//   changing a crouch tunnel, somebody getting stuck in it, a gap beside it
// seeded_questions:
//   - "Where are crouch tunnels 1 and 2 of the ice level built?"
//   - "How is a slanting tunnel narrower than the ground's grid made?"
//   - "ice level crouch tunnel walls boxes"
// @scry.entry.end
// The sizes are those of agent/design/mocks/ice-level-chunks/crouch-tunnel/, which shows tunnel 1; test-ice-tunnel.js checks both. The ground is dug 1.6 m to each side of the
// line (ice-ground.js), and its floor is the tunnel's. What is too wide is filled with ice up to TOP, and so is what lies over it.
import { named } from './ice-plan.js';
import { slabs } from './public/ice-roof.js';
import { CAP, TOP, digs } from './ice-ground.js';

export const WIDE = 1.2, HIGH = 1.3;
const ROW = 0.35, FILL = 4.4;   // how deep a strip is, north to south; how far the ice beside the line reaches, in metres across it: into the walls of the dug way
const SPARE = 0.27;             // a strip's end is square and the tunnel runs past it aslant, so it stands back this much further than half the width. What people meet is a smooth wall (slots.js)

const HIGHER = 0.25;            // on a slope a body's lower half is under a roof further down. Its boxes lie so much higher than the smooth roof people touch (slots.js), or whoever jumped there got into one and was put out on top of the ice

// `high`: the ways on top of the ice that run over it, as digs; they stay free. `name`: a crouch tunnel of the plan, whose first and last points lie in the two rooms it joins, and the others at their walls
// `cap`: how high the ice over it stands: nobody should get up there
export function crouchTunnel(name, { on }, high = [], cap = CAP) {
  const [, , pts] = named(name)[0], [a, b] = [pts[1], pts.at(-2)].sort((p, q) => p[1] - q[1]), /* from north to south */ long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / long, v = (b[1] - a[1]) / long;
  const boxes = [], r = (n) => Math.round(n * 100) / 100, aslant = 1 / Math.abs(v), at = (t) => [a[0] + u * t, a[1] + v * t], middle = (z) => a[0] + (z - a[1]) * u / v;
  for (let z = a[1]; z < b[1] - 0.01; z += ROW) {
    const end = Math.min(b[1], z + ROW), x = middle((z + end) / 2), open = (WIDE / 2 + SPARE) * aslant, far = FILL * aslant;
    // the floor under this strip, where the tunnel is: the highest place counts for the roof, the lowest for the walls
    const floor = [z, end].flatMap((q) => [-0.5, 0, 0.5].map((k) => on(middle(q) + k, q, 0)[1])), roof = r(Math.max(...floor) + HIGH + (a[2] === b[2] ? 0 : HIGHER)), foot = r(Math.min(...floor) - 1);
    for (const [x0, x1] of [[x - far, x - open], [x + open, x + far]]) boxes.push({ min: [r(x0), foot, r(z)], max: [r(x1), roof, r(end)], c: ICE, bare: true });
    boxes.push({ min: [r(x - far), roof, r(z)], max: [r(x + far), TOP, r(end)], c: ICE, bare: true });
  }
  // a place to stand in front of each mouth, 1.5 m out, on the tunnel's own line
  const spot = (t) => on(...at(t)), crawls = [[spot(-1.5), spot(0.3), ...[0.2, 0.4, 0.6, 0.8].map((k) => spot(long * k)), spot(long - 0.3), spot(long + 1.5)]];
  const roofs = [{ add: [{ pts: [a, b].map(([x, z]) => [x, z]), half: FILL, butt: true }], cut: digs(high).map((d) => ({ pts: d.pts, half: d.half + 1 })), y0: TOP, y1: cap, row: 1 }];
  boxes.push(...roofs.flatMap((o) => slabs(o, ICE)));
  const slots = [{ a: on(...at(0.4), 0), b: on(...at(long - 0.4), 0), wide: WIDE, high: HIGH, ends: [0.4, 0.4] }]; // a mouth is square to the map and the tunnel aslant: this far in there is a wall on both sides
  return { boxes, roofs, crawls, slots, land: { burrows: [{ a, b, wide: WIDE, high: HIGH, fill: FILL, top: TOP }] } };
}
const ICE = 0x8ad3ea;
export const crouchTunnel1 = (k) => crouchTunnel('crouch tunnel 1', k, ['west crust', { pts: [[-27, 29], [-23, 36]], half: 2.5 }]); // and no pillar of its ice is left between the crust and the canyon
export const crouchTunnel2 = (k) => crouchTunnel('crouch tunnel 2', k, ['east crust'], CAP + 2);
