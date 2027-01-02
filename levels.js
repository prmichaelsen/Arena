import { craneBoxes, craneBraces, craneLadder } from './public/crane-plan.js';
import { sunder } from './level-sunder.js';
import { canyon } from './level-canyon.js';
import { forest } from './level-forest.js';
import { sirocco } from './level-sirocco.js';
import { ice } from './level-ice.js';
import { vantage3 } from './level-vantage3.js';
import { training } from './level-training.js';
import { firefightYard } from './level-firefight-yard.js';
import { KINDS } from './public/vehicles.js';
import { PACE } from './sunder-belts.js';
import { treeWalks } from './tree-walks.js';
import { musicFloor } from './public/music.js';
import { HOLE, PENS, creatureYard } from './creature-yard.js';
import * as CLIMB from './sandbox-climb.js';
// The other levels. The first one, Orbit, is in level.js with the guns and the rules.
// Each needs an id, a name, a line about it, boxes, pads, items and spawns. `rules` changes
// only what it names, so a level can have its own gravity.
// `low`: floors below this height are pits to bots: they do not go through one to get somewhere else, and one that falls in works out its way from there (paths.js, sim.js).
// `sides`: which half is whose in a team mode, one for each team, magenta first: [{ name, base, spawns }] (spawn() in sim.js).
// `areas`: what its places are called, [{ name, p }], for tools/where.js.
// `noBots`: a level that starts with no bots each time it is chosen. Setting a number while on it adds them, there only.
// `fill` is how many fighters bots top it up to, when that is more than usual. All of them share the guns.
// `soloBots`: at most this many bots when everyone plays for themselves and nobody has set a number. People and bots together still stop at `fill`.
// `shows`: models that stand there to be looked at (public/stands.js).
// `unfinished`: a level that is still being built: the vote between matches leaves it out (next-vote.js).
// `hidden`: a level nobody can choose: not in the menu, nor the vote, and choose() in sim.js refuses it. A tutorial room opens on the tutorial's (public/tutorial-room.js); the other is for trying the firefight on (level-firefight-yard.js).
// `trial`: a test level, and the match mode it is there to try. Only a server started for it has such a level, and there people can choose it (trial-levels.js).
// `steps`: what the tutorial goes through: [{ id, name, start }] (level-training.js, public/steps.js).
// `pens`: marked places where the creature's stages walk about (creatures.js, public/creature-kinds.js).
// `nests` and `vein`: where creatures come out in a firefight, and the line of what they feed (public/firefight.js).
// `flyers`: figures that fly round a `path` wearing the jetpack, to be looked at (sim.js).
// `vehicles`: what stands where to be driven, [{ kind, p, yaw }] (public/vehicles.js, cars.js); bots drive them round a `track`, a loop of places.
// `circles`: places on the floor that each play a piece of music to whoever stands there, [{ p, play: a track }] (public/music.js).
// `dummies`: where practice dummies stand. They can be hit and knocked about, but never die or score (sim.js).
// `boards`: practice boards, flat targets that stand, pop up or slide on a rail (public/board.js says what one is made of, boards.js what it does).
// `wanderers`: where figures walk about, one holding each gun (`guns`) and one wearing each power-up (`powers`), to be looked at (sim.js).
// Add one to the list at the bottom and it appears in the game's menu.
export function more({ rules, weapons = {} }) {
  const B = (x, y, z, w, h, d, c) => ({ min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2], c });
  const CYAN = 0x00e5ff, PINK = 0xff2bd6, ORANGE = 0xff8a1f, GREEN = 0x7cff4f, VIOLET = 0x9b6bff, GOLD = 0xffc23f, RED = 0xff5a3c, PALE = 0x9fb4e8;
  // Velocity from one place to another, rising `clear` metres above the higher one.
  const throwFrom = (g) => (from, to, clear) => {
    const up = Math.sqrt(2 * g * (Math.max(from[1], to[1]) + clear - from[1])), t = (up + Math.sqrt(up * up - 2 * g * (to[1] - from[1]))) / g;
    return { p: from, v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t] };
  };
  const hp = (n, ...p) => ({ p, hp: n, wait: n > 50 ? 30000 : 15000 }), gun = (k, ...p) => ({ p, gun: k, wait: 20000 });

  // ---------- Foundry: walls all round and a roof, so nobody falls or is blasted out. Corners, catwalks and close fights ----------
  function foundry() {
    const launch = throwFrom(rules.gravity), boxes = [
      B(0, -1, 0, 66, 1, 50, 0x6b3a2a),
      B(-32.5, 0, 0, 1, 14, 50, RED), B(32.5, 0, 0, 1, 14, 50, RED), B(0, 0, -24.5, 64, 14, 1, ORANGE), B(0, 0, 24.5, 64, 14, 1, ORANGE),
      { ...B(0, 14, 0, 66, 1, 50, ORANGE), roof: true },                       // `roof`: left off the menu's plan, and the big screen's camera stays under it
      B(0, 3.5, -21.5, 50, 0.5, 5, GOLD), B(0, 3.5, 21.5, 50, 0.5, 5, GOLD), // catwalks
      B(0, 3.5, 0, 4, 0.5, 38, GOLD),                                         // the bridge between them
      B(-9, 0, 0, 6, 5.5, 10, RED), B(9, 0, 0, 6, 5.5, 10, RED),               // furnaces
      B(-20, 0, -8, 1.2, 4, 12, ORANGE), B(20, 0, 8, 1.2, 4, 12, ORANGE),
      B(-20, 0, 10, 1.2, 2.6, 8, ORANGE), B(20, 0, -10, 1.2, 2.6, 8, ORANGE),
      B(-12, 0, 13, 4, 1.4, 4, GOLD), B(12, 0, -13, 4, 1.4, 4, GOLD), B(-11, 0, -13, 2, 2.8, 5, GOLD), B(11, 0, 13, 2, 2.8, 5, GOLD),
    ];
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 8; i++) boxes.push(B(x * (30.625 - i * 0.75), 0, z * 21.5, 0.75, 0.5 * (i + 1), 5, GOLD));
    return { id: 'foundry', name: 'Foundry', card: 'card-foundry-1.jpg', about: 'Closed in, roof and all. Close fights and catwalks, and no way out.', sky: 0x140604, boxes,
      pads: [launch([-16, 0, 0], [-9, 5.5, 0], 2), launch([16, 0, 0], [9, 5.5, 0], 2)],
      items: [hp(100, 0, 4, 0), hp(50, -28, 0, 0), hp(50, 28, 0, 0), hp(50, 0, 0, -16), hp(50, 0, 0, 16),
        gun('shotgun', 0, 0, 0), gun('shotgun', -26, 0, 12), gun('shotgun', 26, 0, -12), gun('grenade', -9, 5.5, 3), gun('grenade', 9, 5.5, -3), gun('gravity', 0, 4, -21.5), gun('gravity', 0, 4, 21.5)],
      spawns: [[-28, 0, -14, -152], [28, 0, 14, 28], [-28, 0, 15], [28, 0, -15], [-16, 4, -21.5], [16, 4, 21.5], [16, 4, -21.5], [-16, 4, 21.5], [-5, 0, -12], [5, 0, 12]] };
  }

  // ---------- Moonshot: a third of the gravity, islands far apart ----------
  function moonshot() {
    const own = { gravity: 6, jump: 9 }, launch = throwFrom(own.gravity);
    const boxes = [B(0, -2, 0, 28, 2, 28, PALE), B(0, 15, 0, 13, 1, 13, VIOLET), B(-7, 0, 7, 4, 2.4, 4, VIOLET), B(7, 0, -7, 4, 2.4, 4, VIOLET), B(-7, 0, -7, 1.5, 4, 5, PALE), B(7, 0, 7, 1.5, 4, 5, PALE)];
    const pads = [launch([12, 0, 0], [3.5, 16, 0], 4), launch([-12, 0, 0], [-3.5, 16, 0], 4)];
    const items = [hp(100, 0, 16, 0), hp(50, 0, 0, 0), gun('gravity', 0, 0, 11), gun('gravity', 0, 0, -11)], spawns = [[-11, 0, 5], [11, 0, -5], [6, 0, 11], [-6, 0, -11]];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = Math.round(Math.sin(a) * 42), z = Math.round(-Math.cos(a) * 42), top = i % 2 ? 6 : 0, c = [CYAN, PINK, GREEN][i % 3];
      boxes.push(B(x, top - 1.5, z, 18, 1.5, 18, c), B(x, top, z, 2.5, 2.4, 6, c));
      items.push(i % 2 ? hp(100, x + 5, top, z) : hp(50, x + 5, top, z), gun(i % 2 ? 'grenade' : 'shotgun', x - 5, top, z));
      spawns.push(i === 2 ? [x - 2, top, z + 4] : [x + 5, top, z + 5]); // there the wall in the middle of the island would be right ahead
      // each island throws you on to the next one round
      const b = a + Math.PI / 3, end = [Math.sin(b) * 42, -Math.cos(b) * 42], away = Math.hypot(end[0] - x, end[1] - z);
      const to = [end[0] - (end[0] - x) / away * 5, 6 - top, end[1] - (end[1] - z) / away * 5]; // short of the middle, to have room to stop
      pads.push(launch([x - 5, top, z - 6], to, 5));
    }
    return { id: 'moonshot', name: 'Moonshot', card: 'card-moonshot-2.jpg', about: 'Low gravity. Huge jumps between floating islands.', sky: 0x040a1c, rules: own, boxes, pads, items, spawns, also: [[-10, 0, 11], [10, 0, -11], [11, 0, 11], [-11, 0, -11]] };
  }

  // ---------- Pocket: one small deck and two ledges, for quick matches ----------
  function pocket() {
    const launch = throwFrom(rules.gravity), boxes = [
      B(0, -1, 0, 38, 1, 38, 0x6a2a7c), B(0, 0, 0, 5, 2.4, 5, PINK),
      B(-10, 0, -9, 6, 2.6, 1.4, VIOLET), B(10, 0, 9, 6, 2.6, 1.4, VIOLET), B(-10, 0, 9, 1.4, 2.6, 6, VIOLET), B(10, 0, -9, 1.4, 2.6, 6, VIOLET),
      B(-27, 2, 0, 9, 1, 16, CYAN), B(27, 2, 0, 9, 1, 16, ORANGE),
    ];
    return { id: 'pocket', name: 'Pocket', card: 'card-pocket-2.jpg', about: 'Tiny and brutal. Nowhere to hide, and an edge on every side.', sky: 0x0d0316, boxes,
      pads: [launch([-15, 0, 0], [-26, 3, 0], 3), launch([15, 0, 0], [26, 3, 0], 3)],
      items: [gun('gravity', 0, 2.4, 0), gun('shotgun', 0, 0, -13), gun('shotgun', 0, 0, 13), gun('grenade', -28, 3, 5), gun('grenade', 28, 3, -5), hp(50, -14, 0, 14), hp(50, 14, 0, -14), hp(100, -28, 3, -5), hp(100, 28, 3, 5)],
      spawns: [[-15, 0, -15], [15, 0, 15], [17, 0, 4], [-17, 0, -4], [-27, 3, 2], [27, 3, -2], [0, 0, -17], [0, 0, 17]], also: [[15, 0, -11], [-15, 0, 11], [0, 0, -7], [0, 0, 7]] };
  }

  // ---------- Sandbox: everything there is, and no bots until someone adds them. A walled range to try it all on ----------
  // Whatever is added to the game goes here too, in the same change: a gun, a power-up, a vehicle, a belt, a crate (AGENTS.md).
  // The guns and vehicles are taken from their lists in level.js and vehicles.js, so a new one turns up here by itself.
  // Its line in the Levels menu (`about`) stays the one word, whatever is added: the originator found the list too long.
  function sandbox() {
    const launch = throwFrom(rules.gravity), boxes = [
      B(0, -1, 0, 80, 1, 140, 0x2a4a6e),
      B(-40.5, 0, -14.5, 1, 10, 113, CYAN), B(-40.5, 6, 47, 1, 4, 10, ORANGE), B(-40.5, 0, 61.5, 1, 10, 19, CYAN), // with a gate to the creatures' yard, to the left of where people start
      B(40.5, 0, 0, 1, 10, 142, CYAN), B(0, 0, -70.5, 80, 10, 1, VIOLET), B(0, 0, 70.5, 80, 10, 1, VIOLET),
      B(30, 5, -20, 16, 1, 20, ORANGE), B(-30, 5, -20, 16, 1, 20, PINK),       // two decks, to fire down from
      B(-12, 0, 8, 6, 1.3, 2, GOLD), B(12, 0, 8, 6, 2.6, 2, GOLD), B(0, 0, -28, 8, 2.6, 2, GOLD), // cover
    ];
    boxes.push({ ...B(-25, 0, -2, 5, 3, 0.5, 0x9fdcf2), bare: true, pane: true }); // thin ice, as on the ice level, with a dummy behind it that nothing reaches
    for (const s of [-1, 1]) for (const x of [23, 37]) for (const z of [-28, -12]) boxes.push(B(x * s, 0, z, 1.2, 5, 1.2, PALE));
    for (let i = 0; i < 12; i++) boxes.push(B(30, 0, 2.6 - i * 1.1, 5, 0.5 * (i + 1), 1.1, ORANGE)); // stairs up to the orange deck
    // shooting this box opens the menu of jetpack sounds (public/chooser.js), to try them out; take it out once the originator has chosen
    const switches = [{ p: [-17, 0, 40], menu: 'jetpack', name: 'Jetpack sounds' },
      { p: [14, 0, 40], menu: 'music', name: 'Jukebox' }]; // every track on the music floor, in a list; both are for choosing the game's music (public/music.js)
    for (const { p } of switches) boxes.push(B(...p, 1.6, 1.6, 1.6, CYAN));
    const crane = [-36, 0, -62]; boxes.push(...craneBoxes(crane, GOLD)); // Sunder's crane, in the far corner on the left, its load over the range
    // Mirewood's wooden walkway between trees and the fungus that throws whoever jumps onto it, in the far corner on the right, 9 m up
    const wood = treeWalks({ high: () => 0, gravity: rules.gravity }), [A, D, E] = [[10, -60], [22, -60], [35.5, -60]];
    wood.tree(...A, 15, 1.7); for (const t of [D, E]) { wood.tree(...t, 20); wood.nest(...t, 9); } wood.span(D, E, 9); wood.shelf(A, [0, 1], 2.3, [20.1, 9, -58.5], 3.2, 0); wood.finish(); boxes.push(...wood.made.boxes);
    boxes.push(...creatureYard({ B, WALL: CYAN, LINE: ORANGE }));
    // the ice level's crouch tunnel, on the level: 14 m long, 1.2 m wide and 1.3 m high, beside the stairs to the orange deck. Bots crouch through it (crawl.js)
    boxes.push(B(35.7, 0, 0, 1.4, 1.3, 14, CYAN), B(38.3, 0, 0, 1.4, 1.3, 14, CYAN), B(37, 1.3, 0, 4, 1, 14, CYAN));
    const crawls = [[[37, 0, 8.4], [37, 0, 6.8], [37, 0, -6.8], [37, 0, -8.4]], CLIMB.crawl, HOLE];
    boxes.push(...CLIMB.boxes(ORANGE)); // and one that climbs, as the two up to the bridges there: to the orange deck, on the left of its stairs
    const slots = [{ a: [37, 0, 6.6], b: [37, 0, -6.6], wide: 1.2, high: 1.3, ends: [0.4, 0.4] }, ...CLIMB.slots];
    // a basin of meltwater, as on the ice level's firing ledge: 6 by 4 m and knee-deep. Who stands in it jumps low (ice-perch.js)
    const basin = { x: -13, z: -25, w: 6, d: 4, y: 0.33 }, { x: bx, z: bz, w: bw, d: bd } = basin; boxes.push(B(bx + bw / 2, 0, bz - 0.2, bw + 0.8, 0.35, 0.4, CYAN), B(bx + bw / 2, 0, bz + bd + 0.2, bw + 0.8, 0.35, 0.4, CYAN), B(bx - 0.2, 0, bz + bd / 2, 0.4, 0.35, bd, CYAN), B(bx + bw + 0.2, 0, bz + bd / 2, 0.4, 0.35, bd, CYAN));
    const bogs = [0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((j) => ({ x: bx + 0.9 + i * 1.4, z: bz + 0.9 + j * 1.1, r: 1.28, y: basin.y }))), melt = [{ y: basin.y - 0.03, end: [bx, bz, bx + bw, bz + bd] }];
    const PIT = { min: [-40, 61], max: [-29, 70], y: 0.33 }, [[px, pz], [qx, qz]] = [PIT.min, PIT.max]; boxes.push(B((px + qx) / 2 + 0.2, 0, pz - 0.2, qx - px + 0.4, 0.35, 0.4, 0x7a2418), B(qx + 0.2, 0, (pz + qz) / 2, 0.4, 0.35, qz - pz, 0x7a2418));
    const guns = Object.keys(weapons).filter((k) => weapons[k].ammo), apart = Math.min(7, 70 / guns.length);
    // a loop over the guns and the first dummies, from 3 to 7 m up, lowest where people start
    const loop = Array.from({ length: 12 }, (_, i) => { const a = i / 6 * Math.PI; return [Math.sin(a) * 20, 5 - Math.cos(a) * 2, 33 + Math.cos(a) * 19]; });
    // the firefight's vein and a nest, to look at: beside the creatures' yard, just behind its gate. They grow, open and shrink by themselves
    const showVein = { nests: [{ name: 'Sandbox', p: [-43.4, 0, 61], wide: 5, high: 6, stages: ['larva'] }], vein: [[-43.4, 0, 58.5], [-43.4, 0, 46], [-44.4, 0, 31]] };
    return { id: 'sandbox', showVein, lips: [{ y: 6, pts: [[22.07, -10.1], [22.07, -29.9]] }, ...wood.made.lips], /* a thin low lip along the edge of the orange deck, as on the ice level's bridges (lips.js) */ name: 'Sandbox', card: 'card-sandbox-3.jpg', about: 'Sandbox', sky: 0x06101c, noBots: true, boxes, bogs, melt, crawls, slots, switches, cranes: [crane], ladders: [craneLadder(crane)], braces: [craneBraces(crane)],
      // two lanes of conveyor belt from wall to wall, far down the range behind the middle block: Sunder's, there and back
      belts: [[-33, 33, -43, -38, 1, 0x2ee6ff], [-33, 33, -51, -46, -1, 0x9a4dff]].map(([x0, x1, z0, z1, east, c]) => ({ min: [x0, -1, z0], max: [x1, 0, z1], v: [east * PACE, 0], c })),
      circles: musicFloor(0, 59.6), // behind the start: turn round and walk along a row
      pads: [launch([-30, 0, 2], [-30, 6, -20], 3), ...wood.made.pads], walks: wood.made.walks,
      flyers: [{ name: 'Turbine', path: loop }], // shows the jetpack and its flames, which nobody sees on their own back; take it out once the originator has seen them
      shows: [], // models to be looked at, while the originator picks one of several
      dummies: [[-10, 0, 34], [0, 0, 34], [10, 0, 34], [-10, 0, 19], [10, 0, 19], [0, 0, -6], [-25, 0, -4.5]], // 10, 25 and 50 m from the guns, and one behind the thin ice
      // practice boards between the dummies, 16 to 21 m from the guns: a plain one and a soldier that pop up, and one on a rail (boards.js)
      boards: [{ at: [-7.5, 0, 28], yaw: Math.PI, w: 2, h: 2, stay: 5000, back: 1500 }, { at: [7.5, 0, 28], yaw: Math.PI, w: 1, h: 1.8, shape: 'soldier', stay: 4000, back: 1500 },
        { at: [-10, 0, 23], yaw: Math.PI, w: 2.5, h: 2, to: [10, 0, 23], speed: 4, rest: 400, back: 1500 }],
      // exploding crates past the gold blocks: one alone, and four in a row, each of which sets off the next
      crates: [[-6, 0, 0], [2, 0, 0], [5, 0, 0], [8, 0, 0], [11, 0, 0]].map((p) => ({ p })),
      // the blizzard from outside the ice level, in the corner behind the start on the right: walk in from either side. The walls cut it off
      storm: { inward: true, min: [26.5, 57.5], max: [60, 90], from: 0.5, deep: 6, colour: 0xa6b6c2, high: 9, blind: 5, room: [-40, -70, 40, 70] },
      // the death bog from outside Mirewood, in the other corner behind the start, on the left: a pool as deep as a shin, with a rim to step over (public/death-bog.js)
      deathBog: { inward: true, ...PIT },
      pens: PENS, // one of each of the creature's stages, which hurt nobody, and behind them some that do (creatures.js)
      wanderers: { guns: { min: [18.5, 0, 9], max: [37, 0, 37] }, powers: { min: [-37, 0, 9], max: [-18.5, 0, 37] } }, // to the right and the left of the dummies
      items: [...guns.map((k, i) => ({ p: [(i - (guns.length - 1) / 2) * apart, 0, 44], gun: k, wait: 3000 })), hp(50, -34, 0, 56), hp(50, 34, 0, 56), hp(100, -30, 6, -24),
        // the power-ups, between where people start and the guns, and out of the way of anyone running straight ahead
        ...['haste', 'jetpack', 'speed'].map((power, i) => ({ p: [i * 8 - 12, 0, 50], power, wait: 3000 }))],
      // one of each vehicle, past the dummies on the left and the right, with a clear lane ahead: get in and drive ahead. They come back when wrecked or left
      vehicles: Object.keys(KINDS).map((kind, i) => ({ kind, p: [i % 2 ? 19 : -19, 0.05, 3 - Math.floor(i / 2) * 8], yaw: 0 })), vehiclesAlways: true,
      spawns: [[0, 0, 56], [-8, 0, 56], [8, 0, 56], [-16, 0, 56], [16, 0, 56], [-24, 0, 56], [24, 0, 56]] };
  }

  return [foundry(), moonshot(), pocket(), vantage3({ B, launch: throwFrom(rules.gravity), hp, gun }), sunder(rules), canyon(rules), sirocco(rules), forest(rules), ice(), sandbox(), training(throwFrom(rules.gravity)), firefightYard()];
}
