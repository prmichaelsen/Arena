// @scry.entry
// id: code.arena-sirocco-tunnel~bc606d89
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "sirocco", "topic:tunnel", "tunnel", "topic:bridge", "bridge", "topic:bunker", "bunker", "topic:level-design", "level-design"]
// summary: >
//   The way on foot into each base of ArenaCraft's Sirocco from the gullies: an open bridge of rock from the block with the
//   +100 health to the cliff beside the bunker, and a tunnel through the rock that comes out on the bunker's upper floor, on a
//   landing over the foot of the stairs, beside the command room. Posts at the bridge's head and at the tunnel's mouth keep
//   vehicles out. Also: hollow(), HOLLOW, cover, land.drawn, land.gone, ground drawn above a tunnel, direct route into base,
//   sirocco-tunnel.js, MOUTH, LANDING.
// rationale: >
//   The ground is a sheet of heights, so a tunnel is a trench in it with a roof. This file keeps the trench, the roof and the
//   picture of the untouched hillside above them in step.
// applies: >
//   moving Sirocco's bridge or tunnel, building another tunnel through sloped ground, keeping vehicles off a bridge
// seeded_questions:
//   - "Where does the tunnel into Sirocco's base come out?"
//   - "How is a tunnel built through a hill when the ground is a sheet of heights?"
//   - "sirocco bridge gully tunnel base"
// @scry.entry.end
// The bridge and tunnel from the gullies into each base of Sirocco (level-sirocco.js), asked for by the originator on 2026-12-31: "a bridge
// from this mount that goes towards pink base and then tunnels through the brick there, and then is another access point into pink base".
// Written for side A, in the west; level-sirocco.js puts everything down a second time, turned half round.
//
//   bunker            rock
//   ---------+ landing 3.75 m              z 16 to 21, over the foot of the stairs
//            | stairs up, 16 degrees       z 24 to 39
//            +-------- mouth ===== bridge ===== gully block     7 m, from x = -168 to x = -118
import { UPPER, FLOOR } from './sirocco-bunker.js';

export const HIGH = 7;                                          // the floor of the tunnel's mouth, as high as the gullies' blocks
export const HEAD = [-118, 54.5], MOUTH = [-166.6, 41];           // the bridge's two ends
const [X0, X1, Z0, Z1] = [-177, -173, 39, 43], LOW = -6;         // the leg to the bunker lies between X0 and X1, the one to the mouth between Z0 and Z1; the trench's bottom

// the points of the ground's grid that are dug out, [x, z], and the squares that are not drawn because the way goes through the hillside there: [x, z] of the corner with the lowest of both
const HOLLOW = [...[24, 27, 30, 33, 36, 39, 42].flatMap((z) => [[-177, z], [-174, z]]), [-171, 39], [-171, 42]], LESS_HIGH = [[-168, 39, 6.5], [-168, 42, 6.5], [-171, 45, 8.5]]; // and the points beside the mouth that are lowered only as far as its floor needs, [x, z, height]
const GONE = [[-177, 21], [-174, 21], [-171, 39], [-171, 42]];

// Digs the trench into the grid of heights `h`. Returns what the picture needs in order to go on showing the hillside as it was: `drawn`, [point, height], and `gone`, squares.
export function hollow(h, { X, Z, step, w }) {
  const k = (x, z) => Math.round((z - Z) / step) * w + Math.round((x - X) / step), drawn = [];
  for (const [x, z, y = LOW] of [...HOLLOW, ...LESS_HIGH]) for (const s of [1, -1]) { const i = k(x * s, z * s); if (h[i] > y) { drawn.push([i, h[i]]); h[i] = y; } }
  return { drawn, gone: GONE.flatMap(([x, z]) => [k(x, z), k(-x - step, -z - step)]) };
}

// `B`, `way`, `SIDE`: as for bunker(). `bridge(from, to, heights)`: lays stones and returns the points along them. `seen(x, z)`: how high the hillside is as it is drawn;
// `floor(x, z)`: how high the ground is that people stand on.
export function tunnel({ B, way, SIDE, bridge, seen, floor }) {
  const GREY = 0x9a968c, W = (x0, x1, y0, y1, z0, z1, mil, c = GREY, more) => B((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, { bare: true, ...(mil && { mil }), ...more });
  const lamp = (x, y, z, long = 1.6) => W(x - 0.18, x + 0.18, y - 0.1, y, z - long / 2, z + long / 2, 'lamp', 0xffe2b0);

  // ---------- the bridge: open on both sides, so that whoever crosses it is seen from the field, the pad and the crow's nest ----------
  const line = bridge(HEAD, MOUTH, [HIGH, HIGH - 0.1]), [px, py, pz] = line.stones[2]; // posts on the third stone, out over the gully, where a vehicle cannot get on beside them
  for (const z of [-2.45, -0.975, 0.975, 2.45]) W(px - 0.2, px + 0.2, py - 0.3, py + 1.7, pz + z - 0.2, pz + z + 0.2, 'hazard');

  // ---------- the floor: level as far as the corner, then down to the bunker's upper floor ----------
  W(X1, -169.2, HIGH - 1.5, HIGH, Z0, Z1, 'plate'); W(-169.2, MOUTH[0], -1, HIGH, Z0, Z1, 'plate'); W(X0, X1, HIGH - 1.5, HIGH, Z0, Z1, 'plate');
  const STEPS = 6, rise = (HIGH - UPPER) / (STEPS + 1), run = 1.6, foot = Z0 - STEPS * run;
  for (let k = 1; k <= STEPS; k++) W(X0, X1, UPPER - 1, HIGH - rise * k, Z0 - run * k, Z0 - run * (k - 1), 'plate');
  W(X0, X1, UPPER - 1, UPPER, 24, foot, 'plate'); W(X0, X1, UPPER - 1, UPPER, 21, 24, 'plate');

  // ---------- walls and roof ----------
  const TOP = HIGH + 3.6, BEND = 34.2, LESS = UPPER + 4.6;        // how high the roof hangs, first over the level part, then over the steps
  W(X0 - 1, X0, 2, TOP + 1, 24, Z1 + 1, 'conc'); W(X1, X1 + 1, 2, TOP + 1, 24, Z0, 'conc');
  W(X0, -169.2, 4, TOP + 1, Z1, Z1 + 1, 'conc'); W(X1 + 1, -169.2, 4, TOP + 1, Z0 - 1, Z0, 'conc');
  W(X0, -169.2, TOP, TOP + 1, Z0, Z1, 'conc'); W(X0, X1, TOP - 1, TOP + 1, BEND, Z0, 'conc'); W(X0, X1, LESS, TOP + 1, 24, BEND, 'conc');
  for (const z of [26.4, 31]) { W(X0, X0 + 0.3, UPPER, LESS, z, z + 0.4, 'beam'); W(X1 - 0.3, X1, UPPER, LESS, z, z + 0.4, 'beam'); W(X0, X1, LESS - 0.3, LESS, z, z + 0.4, 'beam'); }

  // ---------- the mouth: a frame that stands out of the cliff, and rock above it ----------
  W(-169.2, -167.4, 0, 12.6, Z1, Z1 + 2.3, 'conc'); W(-169.2, -167.4, 0, 12.6, Z0 - 2, Z0, 'conc'); W(-169.2, -167.4, TOP, 12.6, Z0, Z1, 'conc');
  W(-167.4, -167.1, 0, TOP, Z0 - 0.7, Z0, 'hazard'); W(-167.4, -167.1, 0, TOP, Z1, Z1 + 0.7, 'hazard'); W(-167.4, -167.1, TOP, TOP + 0.7, Z0 - 0.7, Z1 + 0.7, 'hazard');
  W(-167.4, -167.25, 11.7, 12.2, Z0 - 0.6, Z1 + 0.6, 'glow', SIDE);                     // whose it is
  for (const z of [Z0 + 0.85, Z1 - 1.25]) W(-168.6, -168.2, HIGH, HIGH + 1.7, z, z + 0.4, 'hazard'); // and posts again, for a vehicle that got onto the bridge from the air
  W(-170.4, -169, TOP + 1, 15, Z0 - 2, Z1 + 2.6, 'crag'); W(-172, -170.4, TOP + 1, 17.2, Z0 - 2, 42.4, 'crag'); W(-172, -170.4, TOP + 1, 18.8, 42.4, Z1 + 2.6, 'crag'); // as high as the edge of what is left out of the picture

  // ---------- where it meets the bunker: through the rock and the wall, onto a landing over the foot of the stairs, with a door to the command room ----------
  W(-177.4, -170.6, 14, 21.5, 22.8, 24.6, 'crag');
  W(-178.2, -170.2, 14, 21.5, 22.45, 22.8); W(-180, -177.4, 14, 22.5, 23.1, 24); // how far that rock and the hillside beside it bulge out over the shelf in the picture
  W(-178, -172.46, UPPER - 0.5, UPPER, 16, 21, 'plate');                              // open to the east: one can drop onto the stairs, and so to the lower floor
  W(X1, X1 + 0.3, UPPER, 7.5, 20.7, 21, 'hazard'); W(X0 - 0.3, X0, UPPER, 7.5, 20.7, 21, 'hazard'); W(X0, X1, 7.2, 7.5, 20.7, 21, 'hazard');

  // ---------- the hillside above is only a picture (`drawn` in land.js). What stops people and shots there are plain boxes just under it ----------
  const S = 1.5;
  for (let x = -180; x < -168; x += S) for (let z = 24; z < 48; z += S) {
    const all = [0, 0.5, 1].flatMap((i) => [0, 0.5, 1].map((j) => [x + i * S, z + j * S])), top = Math.min(...all.map((p) => seen(...p)));
    const from = (x + S > X0 - 1 && x < X1 + 1) || (z + S > Z0 - 1 && z < Z1 + 1) ? TOP + 0.8 : Math.min(...all.map((p) => floor(...p))); // over the tunnel from its roof up, beside it all the way
    if (top > from + 0.3 && all.some((p) => floor(...p) < seen(...p) - 0.3) && !(x >= -171 && z >= 39 && z < 45)) W(x, x + S, from, Math.round(top * 20) / 20, z, z + S);
  }

  // ---------- light ----------
  lamp(-170, TOP, 41); lamp(-175, TOP, 41); lamp(-175, TOP - 1, 36.6); lamp(-175, LESS, 29); lamp(-175, 7.75, 18.5);

  // ---------- for bots: both ways. From the landing they go on through the command room ----------
  way([HEAD[0] + 3.5, floor(HEAD[0] + 3.5, HEAD[1] + 0.9) + 0.02, HEAD[1] + 0.9], ...line.points, [-168.4, HIGH, 41], [-175, HIGH, 41], [-175, HIGH, Z0], [-175, UPPER, 28.6], [-175, UPPER, 18.5], [-175, UPPER, 14.4], [-172, UPPER, 9]);
  return [[-173, UPPER, 18.5], [-170.5, FLOOR + 1, 18.5]];                              // and one way: a step off the landing onto the stairs, down to the lower floor
}
// Is this place on the bridge or in the tunnel? The same for both sides (tools/bunker-bots.js, test-sirocco-tunnel.js)
export function along([x, y, z]) {
  if (x > 0) { x = -x; z = -z; }
  if (x < -167 && x > X0 - 0.5 && z > 21 && z < Z1 + 0.5 && y > UPPER - 0.5 && y < HIGH + 3.6) return 'tunnel';
  const k = (x - HEAD[0]) / (MOUTH[0] - HEAD[0]); return k > 0.08 && k < 1.02 && Math.abs(z - HEAD[1] - (MOUTH[1] - HEAD[1]) * k) < 3.5 && y > HIGH - 1 && y < HIGH + 3.5 ? 'bridge' : null;
}
