// @scry.entry
// id: code.arena-sirocco-bunker~5ebbb4be
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "sirocco", "topic:bunker", "bunker", "topic:level-design", "level-design"]
// summary: >
//   The bunker in the rock behind each base of ArenaCraft's Sirocco: how the rock is dug out for it, its rooms, corridors,
//   trench, stairs, gun deck, hatch and crow's nest as boxes, and the routes bots take through it. Also: dig, bunker(),
//   crags, shelf, rock path, firing slits, FLOOR, UPPER, DECK, TOP, NEST, sirocco base.
// applies: >
//   moving a wall, stair or room of the Sirocco bunkers, changing the rock behind a base
// seeded_questions:
//   - "How high are the floors of the Sirocco bunker?"
//   - "Where is the crow's nest on Sirocco?"
//   - "sirocco bunker layout boxes"
// @scry.entry.end
// The human bunker behind each base of Sirocco (level-sirocco.js), set into the rock. Written for side A, whose front looks
// east (+x); level-sirocco.js puts everything down a second time, turned half round, for side B. How it looks: public/bunker.js.
// Because the ground is a sheet of heights, a cave cannot be cut into it: the rock is dug out from above, the bunker is built
// in the hole, and boxes that look like rock (`crag`) close it again on top.
import { noise, smooth, lay } from './canyon-ground.js';

// the floors: the trench and the lower one, the upper one with the firing slits, the open gun deck, the top of the rock, the crow's nest
export const FLOOR = -0.75, PAD = 3.25, UPPER = 3.75, DECK = 8.5, TOP = 14, NEST = 21;
const SILL = 2.4;                                              // the ground in front of the trench's mouths
const LOW = -2.5;                                              // the ground under it all, well below the lowest floor
export const PATH = [[-157, -71], [-189, -23], 3.6, 0.4, 0.6, TOP]; // the way down from the top, behind the rock to the dunes: as RAMPS in sirocco-ground.js

// The ground at (x, z) on side A, given how high it would be without the bunker. Its points are 3 m apart, on multiples of 3.
export function dig(y, x, z) {
  if (x > -114 || Math.abs(z) > 84) return y;
  const a = Math.abs(z), rough = (noise(x / 8 + 21, z / 8 + 4) - 0.5) * 3, peak = 30 + 9 * noise(x / 11 + 3, z / 11 + 47), rear = Math.min(TOP + 2.6 * (-199 - x) + rough * 0.3, peak); // the rock goes on up behind the shelf
  if (a <= 22) {
    if (x < -199.5) return Math.max(y, rear);
    if (x < -181.5) return TOP;                                                                // the shelf on top
    if (x < -145.5 || (x < -142.5 && a < 22)) return LOW;                                      // the bunker and the trench along its front
    if (a > 16.5 && x < -128) return LOW;                                                      // the trench's two arms, beside the pad
    if (a > 16.5 && x < -121) return Math.min(y, LOW + 0.8 + (x + 129) * 0.42);                // and where they come up,
    if (a > 16.5 && x < -115) return SILL;                                                     // onto level ground
    return y;
  }
  // a crag on either side, too steep to stand on: up from the bunker's edge, and down again to the cliffs
  const side = (x < -180 ? 18.5 : 16) + 2.3 * (a - 24), front = 8.5 + 2.2 * (-153 - x) - Math.max(0, a - 30) * 0.9, outer = peak + 4 - 1.3 * Math.max(0, a - 38);
  y = Math.max(y, Math.min(side, front, outer) + rough * smooth(24, 30, a), x < -199.5 && a < 40 ? rear : -99);
  return z < 0 ? lay(y, x, z, PATH, PATH[4], PATH[5]) : y;
}

// What nobody sees from further off than the pad: the lower floor, and the upper one behind the gallery. Not drawn from afar (public/bunker.js).
export const ROOMS = [[-178, -152.5, FLOOR - 0.05, 3.3, -21, 21], [-178, -158.6, UPPER - 0.05, 7.8, -21, 21]].flatMap(([x0, x1, y0, y1, z0, z1]) => [{ min: [x0, y0, z0], max: [x1, y1, z1] }, { min: [-x1, y0, -z1], max: [-x0, y1, -z0] }]);

// `B(x, y, z, wide, tall, deep, colour, more)`: a box on both sides. `way(...points)`: a route, the same. SIDE: the two teams' colours.
export function bunker({ B, way, on, SIDE }) {
  const GREY = 0x9a968c;
  // a box from corner to corner; `mil` says what it is made of. `prop: [model, metres wide]`: a model stands where the box does, looking the way the bunker does
  const W = (x0, x1, y0, y1, z0, z1, mil, c = GREY, more) => B((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, { bare: true, mil, ...more });
  const M = (x0, x1, y0, y1, z0, z1, ...more) => { W(x0, x1, y0, y1, z0, z1, ...more); W(x0, x1, y0, y1, -z1, -z0, ...more); }; // at z and at -z
  const lamp = (x, y, z, long = 1.6) => W(x - 0.18, x + 0.18, y - 0.1, y, z - long / 2, z + long / 2, 'lamp', 0xffe2b0);

  // ---------- the trench: from the open ground in front, down both sides of the pad, and along the foot of the bunker ----------
  W(-178, -144.4, FLOOR - 1, FLOOR, -21.5, 21.5, 'plate');                             // the floor, which goes on inside
  M(-144.4, -130.5, FLOOR - 1, FLOOR, 17, 22, 'plate');
  for (let k = 0; k < 8; k++) M(-130.5 + 1.4 * k, -129.1 + 1.4 * k, FLOOR - 1, FLOOR + 0.47 * (k + 1), 17.2, 21.7, 'plate');
  M(-144.4, -119.3, FLOOR - 1, PAD, 15, 17.5, 'steel'); M(-144, -119.3, PAD, PAD + 1.1, 17.1, 17.5, 'steel');
  for (const z of [18.35, 20.25]) M(-119.7, -119.3, FLOOR - 1, SILL + 1.7, z, z + 0.4, 'hazard'); // posts in each mouth: people walk between them, vehicles do not get through
  M(-151, -119.3, FLOOR - 1, PAD + 1.1, 21.5, 23.6, 'steel');
  for (const x of [-142.6, -137.4, -132.2]) M(x - 0.2, x + 0.2, PAD + 1.1, PAD + 1.45, 17, 22, 'beam');
  W(-144.5, -144, FLOOR - 1, PAD, -15, 15, 'steel');                                   // under the back edge of the pad
  W(-147, -144.5, FLOOR, PAD, -1.5, 1.5, 'plate');                                     // from the pad down into it, both ways
  for (let k = 0; k < 7; k++) M(-147, -144.5, FLOOR, PAD - 0.5 * (k + 1), 1.5 + 1.1 * k, 2.6 + 1.1 * k, 'plate');
  M(-147, -144.4, FLOOR, PAD, 13, 17.5, 'steel');

  // ---------- the front: a door at the foot, slits on the upper floor, and a parapet round the gun deck ----------
  M(-152.5, -151, FLOOR - 1, 4.85, 2.5, 24, 'conc'); W(-152.5, -151, 3, 4.85, -2.5, 2.5, 'conc');
  W(-152.5, -151, 4.85, 5.75, -1.5, 1.5, 'conc'); M(-152.5, -151, 4.85, 5.75, 6.5, 8, 'conc'); M(-152.5, -151, 4.85, 5.75, 13, 14.5, 'conc'); M(-152.5, -151, 4.85, 5.75, 19.5, 24, 'conc');
  W(-152.5, -151, 5.75, DECK + 1.1, -24, 24, 'conc');
  for (const z of [7.25, 13.75, 22]) M(-151, -150.4, FLOOR, DECK + 1.6, z - 0.75, z + 0.75, 'conc');
  M(-151, -150.3, FLOOR, 3.7, 2.5, 3.4, 'hazard'); W(-151, -150.3, 3, 3.7, -2.5, 2.5, 'hazard'); // the frame of the door
  M(-151.05, -150.9, 7.4, 8, 0.4, 6.2, 'glow', SIDE); M(-151.05, -150.9, 7.4, 8, 8.3, 12.7, 'glow', SIDE); M(-151.05, -150.9, 7.4, 8, 14.8, 21, 'glow', SIDE); // whose it is, seen from afar

  // ---------- shell ----------
  M(-164, -152.5, FLOOR - 1, DECK + 1.1, 21, 24, 'conc'); M(-183, -164, FLOOR - 1, DECK, 21, 24, 'conc'); M(-183, -164, DECK, TOP, 21, 24, 'crag');
  W(-183, -178, FLOOR - 1, DECK, -21, 21, 'conc'); W(-183, -178, DECK, TOP, -21, 21, 'crag'); W(-186.3, -183, DECK, TOP + 0.02, -21, 21, 'crag', GREY, { lid: true }); // the last covers the edge of the shelf, where the ground has the colour of a cliff

  // ---------- the lower floor: a corridor in from the door, one across at the back, a room on either side ----------
  M(-159.5, -152.5, FLOOR, 3.25, 2.5, 3.1, 'conc'); M(-171.5, -163, FLOOR, 3.25, 2.5, 3.1, 'conc');
  M(-171.5, -170.9, FLOOR, 3.25, 3.1, 7.8, 'conc'); M(-171.5, -170.9, FLOOR, 3.25, 11.6, 16, 'conc');
  M(-170.9, -163.1, FLOOR, 3.25, 15.4, 16, 'conc');
  for (let k = 0; k < 8; k++) M(-172.46 + 1.17 * k, -171.29 + 1.17 * k, FLOOR, FLOOR + 0.5 * (k + 1), 16, 21, 'plate'); // stairs up on both sides
  M(-163.7, -163.1, FLOOR, 3.25, 16, 21, 'conc');
  M(-157, -154.4, FLOOR, FLOOR + 1.3, 12, 14.6, 'crate'); M(-156.6, -155.2, FLOOR + 1.3, FLOOR + 2.4, 12.6, 14, 'crate'); M(-169.6, -168.2, FLOOR, FLOOR + 1.3, 13, 15.4, 'crate'); M(-167.5, -164.5, FLOOR, FLOOR + 1, 5, 6.4, 'crate');

  // ---------- the upper floor: a gallery behind the slits, a hall, a room on either side ----------
  W(-178, -152.5, 3.25, UPPER, -16, 16, 'plate'); M(-163.1, -152.5, 3.25, UPPER, 16, 21, 'plate');
  M(-158.6, -158, UPPER, 7.75, 2.5, 16, 'conc');
  M(-178, -163, UPPER, 7.75, 15.4, 16, 'conc'); M(-159.4, -158.6, UPPER, 7.75, 15.4, 16, 'conc');
  M(-178, -164, UPPER, 7.75, 2.5, 3.1, 'conc'); M(-178, -164, 7.75, DECK, 2.5, 3.1, 'conc'); M(-178, -164, DECK, TOP, 2.5, 3.1, 'steel'); // round the stairs to the top
  for (const z of [7, 11.4]) { M(-177.8, -176.55, UPPER, UPPER + 1.3, z - 2, z + 2, 'desk', GREY, { prop: ['console', 4] }); M(-177.4, -177, UPPER + 1.3, UPPER + 1.9, z - 2, z + 2, 'desk'); } M(-171.4, -167.4, UPPER, UPPER + 1, 12, 13.2, 'crate');

  // ---------- the way out on top: stairs through the rock to a hatch, open to the sky ----------
  for (let k = 0; k < 13; k++) W(-165 - k, -164 - k, UPPER, UPPER + (TOP - UPPER) / 14 * (k + 1), -2.5, 2.5, 'plate');
  W(-178, -177, UPPER, TOP, -2.5, 2.5, 'plate');
  M(-178, -164.4, TOP, TOP + 1.1, 2.8, 3.1, 'rail'); W(-165, -164, TOP + 1.1, TOP + 1.9, -3.8, 3.8, 'hazard'); M(-165, -164, TOP, TOP + 1.1, 3.1, 3.8, 'hazard');

  // ---------- the gun deck over the upper floor, the rock behind it, and stairs between the two ----------
  W(-164, -152.5, 7.75, DECK, -21, 21, 'conc'); M(-178, -164, 7.75, DECK, 3.1, 21, 'conc');
  W(-178, -164, DECK, TOP, 3.1, 21, 'crag');
  W(-178, -167, DECK, TOP, -21, -3.1, 'crag'); W(-167, -164, DECK, TOP, -21, -18, 'crag');
  for (let k = 0; k < 10; k++) W(-167, -164, DECK, DECK + 0.5 * (k + 1), -7.2 - 1.2 * k, -6 - 1.2 * k, 'plate');
  M(-157.6, -156.2, DECK, DECK + 1.1, 9, 13, 'conc'); W(-158.2, -156.8, DECK, DECK + 1.1, -2.2, 2.2, 'conc');

  // ---------- the crow's nest, out over the front edge of the rock ----------
  const [x0, x1, z0, z1] = [-169.5, -162.8, 6.5, 13.5];
  W(x0, x1, NEST - 0.5, NEST, z0, z1, 'plate');
  for (const z of [z0 + 0.1, z1 - 0.6]) { W(x0 + 0.1, x0 + 0.6, TOP, NEST - 0.5, z, z + 0.5, 'beam'); W(-164.9, -164.4, TOP, NEST - 0.5, z, z + 0.5, 'beam'); }
  W(x1 - 0.3, x1, NEST, NEST + 1.1, z0, z1, 'steel'); for (const z of [z0, z1 - 0.3]) W(x0, x1 - 0.3, NEST, NEST + 1.1, z, z + 0.3, 'steel');
  W(x0, x0 + 0.3, NEST, NEST + 1.1, z0 + 0.3, 8.3, 'steel'); W(x0, x0 + 0.3, NEST, NEST + 1.1, 11.7, z1 - 0.3, 'steel');
  for (const x of [x0, x1 - 0.3]) for (const z of [z0, z1 - 0.3]) W(x, x + 0.3, NEST + 1.1, NEST + 3.4, z, z + 0.3, 'beam');
  W(x0 - 0.4, x1 + 0.4, NEST + 3.4, NEST + 3.7, z0 - 0.4, z1 + 0.4, 'steel');
  for (let k = 0; k < 13; k++) W(-183.15 + 1.05 * k, -182.1 + 1.05 * k, k < 3 ? TOP : TOP + 0.5 * k, TOP + 0.5 * (k + 1), 8.3, 11.7, 'plate');
  W(-167, -166.4, NEST + 3.7, NEST + 13, 9.7, 10.3, 'glow', SIDE);                     // a mast that can be seen from the middle

  // ---------- a radar dish on the other end of the rock, looking out over the field ----------
  { const x = -176, z = 17; W(x - 2, x + 2, TOP, TOP + 1.2, z - 2, z + 2, 'dish', GREY, { prop: ['radar', 6.5] }); W(x - 1, x + 1.1, TOP + 1.2, TOP + 3, z - 1.9, z + 1.9, 'dish');
    W(x + 1, x + 2.6, TOP + 2, TOP + 3.6, z - 2.2, z + 2.2, 'dish'); W(x - 0.4, x + 1, TOP + 3, TOP + 5, z - 3.1, z + 3.1, 'dish'); W(x - 1.8, x - 0.4, TOP + 4.4, TOP + 6.3, z - 2.2, z + 2.2, 'dish'); }

  // ---------- light ----------
  for (const x of [-155.5, -161, -167]) lamp(x, 3.25, 0);
  for (const z of [-13.5, -5, 5, 13.5]) lamp(-174.7, 3.25, z);
  for (const s of [-1, 1]) { lamp(-157, 3.25, s * 8); lamp(-166, 3.25, s * 10); lamp(-155.3, 7.75, s * 5.5); lamp(-155.3, 7.75, s * 13); lamp(-161, 7.75, s * 9); lamp(-170, 7.75, s * 9.5); lamp(-168.5, 7.75, s * 18.5); lamp(-175.2, 7.75, s * 18.5); lamp(-160.5, 7.75, s * 18.5); }
  lamp(-155.3, 7.75, 0); lamp(-161, 7.75, 0); lamp(-166, NEST + 3.4, 10);

  // ---------- for bots: every way through it, all of them both ways ----------
  for (const s of [1, -1]) {
    way(on(-115, 19.5 * s), [-120.4, FLOOR + 3.76, 19.5 * s], [-131.6, FLOOR, 19.5 * s], [-140, FLOOR, 19.5 * s], [-149, FLOOR, 19.5 * s], [-149, FLOOR, 11 * s], [-149, FLOOR, 0]);
    way([-141, PAD, 0], [-145.75, PAD, 0], [-145.75, FLOOR, 11 * s], [-149, FLOOR, 11 * s]);
    way([-174.7, FLOOR, 0], [-174.7, FLOOR, 9.7 * s], [-174.7, FLOOR, 18.5 * s], [-161.8, UPPER, 18.5 * s], [-155.3, UPPER, 18.5 * s], [-155.3, UPPER, 9 * s], [-155.3, UPPER, 0]);
    way([-161.3, FLOOR, 0], [-161.3, FLOOR, 9.7 * s], [-167.5, FLOOR, 9.7 * s], [-174.7, FLOOR, 9.7 * s]);
    way([-161.3, UPPER, 0], [-161.3, UPPER, 9 * s], [-161.2, UPPER, 13 * s], [-161.2, UPPER, 18.5 * s]); way([-161.3, UPPER, 9 * s], [-172, UPPER, 9 * s]);
  }
  way([-149, FLOOR, 0], [-155.5, FLOOR, 0], [-161.3, FLOOR, 0], [-168, FLOOR, 0], [-174.7, FLOOR, 0]);
  way([-155.3, UPPER, 0], [-161.3, UPPER, 0], [-180, TOP, 0], [-189, TOP, 0], [-189, TOP, -14], on(-189, -23));
  way([-189, TOP, 0], [-189, TOP, 10], [-184.5, TOP, 10], [-168.5, NEST, 10], [-165.5, NEST, 10]);
  way([-180, TOP, 0], [-180, TOP, -12], [-174, TOP, -19.5], [-165.5, TOP, -19.5], [-165.5, DECK, -4.7], [-161, DECK, -4.7], [-160, DECK, 0], [-160, DECK, 5.6], [-154.5, DECK, 5.6]);
  { const [[ax, az], [bx, bz]] = PATH, pts = []; for (let i = -1; i <= 6; i++) pts.push(on(ax + (bx - ax) * i / 6, az + (bz - az) * i / 6)); way(...pts); }
}

// which part of a bunker a place is in, or null; the same for both sides (tools/bunker-bots.js, test-sirocco-bunker.js)
export function part([x, y, z]) {
  if (x > 0) { x = -x; z = -z; }
  if (z < -23 && z > -73 && x < -156 && y > 2) return 'path';
  if (x > -119 || Math.abs(z) > 24) return null;
  if (y > NEST - 1) return 'nest';
  if (y > TOP - 0.5) return x > -183 && z > 8 && z < 12 && y > TOP + 1 ? 'nest stairs' : 'top';
  if (x > -151) return y < 2.4 ? 'trench' : null;
  if (y > DECK - 0.5 && !(x < -164 && Math.abs(z) < 3)) return x < -163.8 ? 'deck stairs' : 'deck';
  if (y > UPPER - 0.3) return x < -164 && Math.abs(z) < 3 ? 'hatch stairs' : 'upper floor';
  return y > FLOOR + 0.4 && Math.abs(z) > 15.5 ? 'inner stairs' : 'lower floor';
}
