import { craneBoxes } from './public/crane-plan.js';
import { sunder } from './level-sunder.js';
import { canyon } from './level-canyon.js';
import { forest } from './level-forest.js';
import { sirocco } from './level-sirocco.js';
import { vantage2, vantage3 } from './level-vantage2.js';
import { KINDS } from './public/vehicles.js';
import { PACE } from './sunder-belts.js';
import { treeWalks } from './tree-walks.js';
import { musicFloor } from './public/music.js';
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
// `flyers`: figures that fly round a `path` wearing the jetpack, to be looked at (sim.js).
// `vehicles`: what stands where to be driven, [{ kind, p, yaw }] (public/vehicles.js, cars.js); bots drive them round a `track`, a loop of places.
// `circles`: places on the floor that each play a piece of music to whoever stands there, [{ p, play: a track }] (public/music.js).
// `dummies`: where practice dummies stand. They can be hit and knocked about, but never die or score (sim.js).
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
      spawns: [[-28, 0, -14], [28, 0, 14], [-28, 0, 15], [28, 0, -15], [-16, 4, -21.5], [16, 4, 21.5], [16, 4, -21.5], [-16, 4, 21.5], [-5, 0, -12], [5, 0, 12]] };
  }

  // ---------- Moonshot: a third of the gravity, islands far apart ----------
  function moonshot() {
    const own = { gravity: 6, jump: 9 }, launch = throwFrom(own.gravity);
    const boxes = [B(0, -2, 0, 28, 2, 28, PALE), B(0, 15, 0, 13, 1, 13, VIOLET), B(-7, 0, 7, 4, 2.4, 4, VIOLET), B(7, 0, -7, 4, 2.4, 4, VIOLET), B(-7, 0, -7, 1.5, 4, 5, PALE), B(7, 0, 7, 1.5, 4, 5, PALE)];
    const pads = [launch([12, 0, 0], [3.5, 16, 0], 4), launch([-12, 0, 0], [-3.5, 16, 0], 4)];
    const items = [hp(100, 0, 16, 0), hp(50, 0, 0, 0), gun('gravity', 0, 0, 11), gun('gravity', 0, 0, -11)], spawns = [[-10, 0, 11], [10, 0, -11], [11, 0, 11], [-11, 0, -11]];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = Math.round(Math.sin(a) * 42), z = Math.round(-Math.cos(a) * 42), top = i % 2 ? 6 : 0, c = [CYAN, PINK, GREEN][i % 3];
      boxes.push(B(x, top - 1.5, z, 18, 1.5, 18, c), B(x, top, z, 2.5, 2.4, 6, c));
      items.push(i % 2 ? hp(100, x + 5, top, z) : hp(50, x + 5, top, z), gun(i % 2 ? 'grenade' : 'shotgun', x - 5, top, z));
      spawns.push([x + 5, top, z + 5]);
      // each island throws you on to the next one round
      const b = a + Math.PI / 3, end = [Math.sin(b) * 42, -Math.cos(b) * 42], away = Math.hypot(end[0] - x, end[1] - z);
      const to = [end[0] - (end[0] - x) / away * 5, 6 - top, end[1] - (end[1] - z) / away * 5]; // short of the middle, to have room to stop
      pads.push(launch([x - 5, top, z - 6], to, 5));
    }
    return { id: 'moonshot', name: 'Moonshot', card: 'card-moonshot-1.jpg', about: 'Low gravity. Huge jumps between floating islands.', sky: 0x040a1c, rules: own, boxes, pads, items, spawns };
  }

  // ---------- Pocket: one small deck and two ledges, for quick matches ----------
  function pocket() {
    const launch = throwFrom(rules.gravity), boxes = [
      B(0, -1, 0, 38, 1, 38, 0x6a2a7c), B(0, 0, 0, 5, 2.4, 5, PINK),
      B(-10, 0, -9, 6, 2.6, 1.4, VIOLET), B(10, 0, 9, 6, 2.6, 1.4, VIOLET), B(-10, 0, 9, 1.4, 2.6, 6, VIOLET), B(10, 0, -9, 1.4, 2.6, 6, VIOLET),
      B(-27, 2, 0, 9, 1, 16, CYAN), B(27, 2, 0, 9, 1, 16, ORANGE),
    ];
    return { id: 'pocket', name: 'Pocket', card: 'card-pocket-1.jpg', about: 'Tiny and brutal. Nowhere to hide, and an edge on every side.', sky: 0x0d0316, boxes,
      pads: [launch([-15, 0, 0], [-26, 3, 0], 3), launch([15, 0, 0], [26, 3, 0], 3)],
      items: [gun('gravity', 0, 2.4, 0), gun('shotgun', 0, 0, -13), gun('shotgun', 0, 0, 13), gun('grenade', -28, 3, 5), gun('grenade', 28, 3, -5), hp(50, -14, 0, 14), hp(50, 14, 0, -14), hp(100, -28, 3, -5), hp(100, 28, 3, 5)],
      spawns: [[-15, 0, -15], [15, 0, 15], [15, 0, -11], [-15, 0, 11], [-27, 3, 2], [27, 3, -2], [0, 0, -7], [0, 0, 7]] };
  }

  // ---------- Vantage: three times Orbit's area, for long shots. High walkways join everything ----------
  // The south half is laid out here and turned half way round to make the north half, in its own colours.
  //   a ring of walkways, 8 to 12 m up: base - corner - side platform - corner - base
  //   four spans from the bases and side platforms in to the centre, whose tower is the highest ground
  //   a sniper's nest above each corner; stairs or a jump pad up from the ground to every part
  function vantage() {
    const launch = throwFrom(rules.gravity), boxes = [], pads = [], items = [], spawns = [];
    const TURNED = new Map([[ORANGE, CYAN], [GOLD, GREEN], [PINK, VIOLET]]), GREY = 0x55617c;
    const box = (x, y, z, w, h, d, c) => boxes.push(B(x, y, z, w, h, d, c), B(-x, y, -z, w, h, d, TURNED.get(c) ?? c));
    const mid = (...b) => boxes.push(B(...b)); // on the centre line, so there is only one
    const pad = (from, to, clear) => { for (const s of [1, -1]) { const end = [to[0] * s, to[1], to[2] * s]; pads.push({ ...launch([from[0] * s, from[1], from[2] * s], end, clear), to: end }); } };
    const item = (it) => items.push(it, { ...it, p: [-it.p[0], it.p[1], -it.p[2]] });
    const spawn = (x, y, z) => spawns.push([x, y, z], [-x, y, -z]);
    // Slabs from one height to another along x or z, none more than a step above the last.
    const climb = (x0, y0, z0, x1, y1, z1, wide, c, steep) => {
      const along = Math.abs(x1 - x0) + Math.abs(z1 - z0), n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / (steep ? 0.6 : 0.8)), steep ? 0 : Math.ceil(along / 24)), deep = along / n;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, top = y0 + (y1 - y0) * (n > 1 ? (i + (steep ? 1 : 0.5)) / n : 1);
        box(x0 + (x1 - x0) * k, top - 1, z0 + (z1 - z0) * k, x0 === x1 ? wide : deep, 1, x0 === x1 ? deep : wide, c);
      }
    };
    const leg = (x, z, top, w = 2.6) => box(x, floorAt(x, z), z, w, top - 1 - floorAt(x, z), w, GREY);

    // The ground has sunken courts (level -1, 3 m down) with deeper pits (level -2, 6 m down) in some.
    // `digs` are [x0, z0, x1, z1, floor] in the south half, a later one winning; steps lead in and out.
    // `ways` are the routes bots follow, up to the high places and down into the courts.
    const digs = [], ways = [];
    const dig = (x0, z0, x1, z1, floor) => digs.push([x0, z0, x1, z1, floor], [-x1, -z1, -x0, -z0, floor]);
    const floorAt = (x, z) => digs.findLast((d) => x > d[0] && x < d[2] && z > d[1] && z < d[3])?.[4] ?? 0;
    const way = (...pts) => ways.push(pts, pts.map(([x, y, z]) => [-x, y, -z]));
    // Steps 3 m down from the middle of an edge at (x, z), going the way (dx, dz).
    const ramp = (x, z, dx, dz, top, wide = 6) => {
      for (let i = 0; i < 3; i++) {
        const ax = x + dx * i * 2, az = z + dz * i * 2, bx = ax + dx * 2, bz = az + dz * 2, side = wide / 2;
        dig(Math.min(ax, bx) - (dz ? side : 0), Math.min(az, bz) - (dx ? side : 0), Math.max(ax, bx) + (dz ? side : 0), Math.max(az, bz) + (dx ? side : 0), top - 0.75 * (i + 1));
      }
      way([x - dx * 1.5, top, z - dz * 1.5], [x + dx * 7.5, top - 3, z + dz * 7.5]);
    };
    // west of the middle: a court with a pit
    dig(-30, 26, -8, 56, -3); dig(-26, 34, -14, 48, -6);
    ramp(-14, 26, 0, 1, 0); ramp(-19, 56, 0, -1, 0); ramp(-26, 44, 1, 0, -3, 4); ramp(-14, 36, -1, 0, -3, 4);
    // east of the middle: another, joined to it by a trench that runs under the centre span
    dig(10, 32, 28, 62, -3); dig(13, 40, 25, 54, -6); dig(-8, 40, 10, 48, -3);
    ramp(19, 32, 0, 1, 0); ramp(19, 62, 0, -1, 0); ramp(13, 52, 1, 0, -3, 4); ramp(25, 42, -1, 0, -3, 4);
    way([-13, -3, 41.5], [-5, -3, 41.5], [0, -3, 44], [11.5, -3, 44]);
    // beside the side platforms
    dig(82, 24, 112, 46, -3); dig(90, 29, 104, 41, -6);
    ramp(82, 35, 1, 0, 0); ramp(112, 35, -1, 0, 0); ramp(90, 31, 1, 0, -3, 4); ramp(104, 39, -1, 0, -3, 4);
    dig(-112, 26, -84, 68, -3); dig(-108, 34, -88, 46, -6);
    ramp(-105, 26, 0, 1, 0); ramp(-91, 68, 0, -1, 0); ramp(-108, 36, 1, 0, -3, 4); ramp(-88, 44, -1, 0, -3, 4);
    // behind the bases
    for (const x of [54, -54]) { dig(x - 12, 108, x + 12, 132, -3); ramp(x - 12, 120, 1, 0, 0); ramp(x + 12, 120, -1, 0, 0); }

    { // the ground: solid from 7 m down up to each floor, so there is no gap to space anywhere
      const cuts = (i) => [...new Set([-137, 137, ...digs.flatMap((d) => [d[i], d[i + 2]])])].sort((a, b) => a - b);
      const xs = cuts(0), zs = cuts(1), SHADE = { 0: 0x2f4468, '-0.75': 0x2d4166, '-1.5': 0x2b3e62, '-2.25': 0x293a5e, '-3': 0x27375a, '-3.75': 0x253456, '-4.5': 0x233152, '-5.25': 0x212e4e, '-6': 0x1f2b4a };
      const rows = [], open = new Map();
      for (let j = 1; j < zs.length; j++) {
        const z = (zs[j - 1] + zs[j]) / 2, run = [];
        for (let i = 1; i < xs.length; i++) {
          const h = floorAt((xs[i - 1] + xs[i]) / 2, z), last = run.at(-1);
          if (last?.h === h) last.x1 = xs[i]; else run.push({ x0: xs[i - 1], x1: xs[i], h });
        }
        for (const r of run) { // one piece for rows that match
          const k = `${r.x0} ${r.x1} ${r.h}`, o = open.get(k);
          if (o?.z1 === zs[j - 1]) o.z1 = zs[j]; else { const n = { ...r, z0: zs[j - 1], z1: zs[j] }; open.set(k, n); rows.push(n); }
        }
      }
      for (const p of rows) {
        // `rim`: the stretches of its edge that drop to a lower floor, for the picture to light
        const rim = [];
        for (const [list, at, step, along] of [[xs, p.z0, -0.01, true], [xs, p.z1, 0.01, true], [zs, p.x0, -0.01, false], [zs, p.x1, 0.01, false]]) {
          for (let i = 1; i < list.length; i++) {
            const a = list[i - 1], b = list[i], m = (a + b) / 2;
            if (a < (along ? p.x0 : p.z0) || b > (along ? p.x1 : p.z1) || Math.abs(at) === 137) continue;
            if (floorAt(along ? m : at + step, along ? at + step : m) < p.h) rim.push(along ? [a, at, b, at] : [at, a, at, b]);
          }
        }
        boxes.push({ ...B((p.x0 + p.x1) / 2, -7, (p.z0 + p.z1) / 2, p.x1 - p.x0, p.h + 7, p.z1 - p.z0, SHADE[p.h]), rim });
      }
    }
    box(0, -0.6, 44, 6, 0.6, 8, PALE); // a bridge over the trench, with room to walk beneath
    // something to go down for, and cover once there; all the health down here is blue, as the reward for going down (asked for on 2026-12-31)
    item(hp(100, -20, -6, 41)); item(hp(100, 19, -6, 47)); item(gun('shotgun', 97, -6, 35)); item(hp(100, -98, -6, 40)); item(hp(100, 54, -3, 126)); item(hp(100, -54, -3, 126));
    for (const [x, z, w, d] of [[-20, 38, 2.4, 1.4], [19, 44, 2.4, 1.4], [101, 35, 1.4, 2.4], [-102, 40, 1.4, 2.4], [-101, 55, 4, 2], [23, 36, 2, 3], [86, 27, 3, 2], [54, 113, 4, 2], [-54, 113, 4, 2]]) box(x, floorAt(x, z), z, w, 1.3, d, GOLD);

    // centre: a wide deck, and a tower on it that sees everything and is seen by everyone
    mid(0, 7, 0, 34, 1, 34, PALE); mid(0, 8, 0, 4, 8, 4, PALE); mid(0, 16, 0, 12, 1, 12, PALE);
    leg(13, 13, 8); leg(-13, 13, 8); mid(0, 0, 0, 6, 7, 6, GREY);
    climb(-15, 8, 8.5, 0, 17, 8.5, 5, GOLD, true); box(3, 16, 9, 6, 1, 6, GOLD); // stairs, and the landing at their top
    box(3, 17, 11.2, 5, 1.3, 1.4, PALE); box(-14.5, 8, 14, 2.6, 1.3, 4, GOLD); box(9, 8, 15.4, 6, 1.3, 1.4, GOLD); box(13.6, 8, 12.4, 2.6, 2.4, 2.6, GOLD);

    // bases
    box(0, 7, 95, 40, 1, 24, ORANGE);
    for (const x of [-18, 18]) for (const z of [85, 105]) leg(x, z, 8);
    box(0, 0, 106, 33, 7, 1.6, ORANGE); box(-11, 0, 85, 9, 7, 1.6, ORANGE); box(11, 0, 85, 9, 7, 1.6, ORANGE);
    for (const s of [1, -1]) { climb(48 * s, 0, 85.25, 27 * s, 8, 85.25, 7, ORANGE, true); box(23.5 * s, 7, 84.75, 7, 1, 8.5, ORANGE); leg(23.5 * s, 84.75, 8); } // stairs, each with a landing
    box(-10, 8, 84.5, 9, 1.3, 1.4, ORANGE); box(10, 8, 84.5, 9, 1.3, 1.4, ORANGE); box(-8, 8, 101, 4, 2.4, 4, GOLD); box(8, 8, 102, 3, 1.4, 3, GOLD); box(0, 0, 97, 5, 2.4, 3, GOLD);

    // side platforms
    box(95, 9, 0, 26, 1, 34, PINK);
    for (const x of [85, 105]) for (const z of [-14, 14]) leg(x, z, 10);
    for (const z of [14, -14]) { climb(54, 0, z, 75, 10, z, 7, PINK, true); box(78.5, 9, z, 7, 1, 9, PINK); leg(78.5, z, 10); }
    box(83, 10, 7.8, 1.4, 1.3, 3.2, PINK); box(83, 10, -7.8, 1.4, 1.3, 3.2, PINK); box(101, 10, 8, 4, 2.4, 4, GOLD); box(102, 10, -9, 3, 3.4, 3, GOLD); box(95, 0, 0, 8, 3, 8, GOLD);

    // corners, each with a nest above it; the south-east one and its opposite stand higher
    for (const [s, top] of [[1, 12], [-1, 8]]) {
      const c = s > 0 ? PINK : ORANGE, up = top + 6;
      box(95 * s, top - 1, 95, 24, 1, 24, c);
      for (const x of [86, 104]) for (const z of [86, 104]) leg(x * s, z, top);
      box(103 * s, up - 1, 103, 12, 1, 12, c);
      for (const [x, z] of [[98.2, 98.2], [106.2, 98.2], [98.2, 106.2]]) box(x * s, top, z, 1.4, 5, 1.4, GREY); // its posts, all on the platform
      climb(88 * s, top, 101.5, 97 * s, up, 101.5, 5.5, c, true); // from the middle of the platform straight into the nest, facing the walkway
      box(103 * s, up, 97.4, 11, 1.05, 0.8, c); box(97.4 * s, up, 106.6, 0.8, 1.05, 4.6, c); box(107 * s, up, 107, 2.4, 2.4, 2.4, GREY); // walls to crouch behind
      box(87 * s, top, 88, 3, 1.3, 3, GOLD); box(103 * s, top, 90, 2.4, 2.4, 2.4, GOLD);
      pad([74 * s, 0, 74], [91 * s, top, 91], 3);
      item(hp(100, 104 * s, up, 102)); item({ p: [100.5 * s, up, 101], gun: 'sniper', wait: 90000 }); // a sniper rifle in every nest
      item(gun(s > 0 ? 'gravity' : 'grenade', 93 * s, top, 95));
      spawn(125 * s, 0, 122); spawn(86 * s, top, 104);
    }

    // walkways, with somewhere to hide every so often
    const WALK = 12; // how wide they are
    climb(20, 8, 95, 48, 10, 95, WALK, ORANGE); box(54, 9, 95, 12, 1, 12, GOLD); climb(60, 10, 95, 83, 12, 95, WALK, PINK);
    climb(-20, 8, 95, -48, 10, 95, WALK, ORANGE); box(-54, 9, 95, 12, 1, 12, GOLD); climb(-60, 10, 95, -83, 8, 95, WALK, ORANGE);
    climb(95, 10, 17, 95, 12, 83, WALK, PINK); climb(95, 10, -17, 95, 8, -83, WALK, PINK);
    climb(0, 8, 83, 0, 6, 61, WALK, ORANGE); box(0, 5, 54, 14, 1, 14, GOLD); climb(0, 6, 47, 0, 8, 17, WALK, ORANGE);
    climb(82, 10, 0, 61, 12, 0, WALK, PINK); box(54, 11, 0, 14, 1, 14, GOLD); climb(47, 12, 0, 17, 8, 0, WALK, PINK);
    for (const [x, z, top] of [[54, 95, 10], [-54, 95, 10], [0, 54, 6], [54, 0, 12], [95, 50, 11], [95, -50, 9]]) leg(x, z, top);
    box(51, 10, 91.5, 4, 1.3, 1.4, GOLD); box(-51, 10, 91.5, 4, 1.3, 1.4, GOLD); box(4.8, 6, 50, 3, 2.4, 3, GOLD); box(-5.2, 6, 57, 1.4, 1.3, 5, GOLD); box(50, 12, 5, 3, 1.3, 3, GOLD); box(58, 12, -5, 3, 2.4, 3, GOLD);
    for (const [x, y, z] of [[72, 11, 97.1], [-72, 9, 92.9], [92.9, 11, 40], [97.1, 11, 64], [92.9, 9, -36], [97.1, 8.5, -62]]) box(x, y - 0.6, z, 1.6, 1.9, 1.6, GOLD);

    // hills, in steps low enough to walk up
    for (let i = 0; i < 3; i++) box(49, 0, 46, 32 - i * 6, 0.9 * (i + 1), 26 - i * 6, GREY);
    for (let i = 0; i < 5; i++) box(-50, 0, 48, 34 - i * 5, 0.9 * (i + 1), 34 - i * 5, GREY);
    box(46, 2.7, 46, 5, 2.4, 3, GOLD); box(53, 2.7, 43, 2.4, 1.3, 2.4, GOLD); box(-50, 4.5, 48, 3, 1.3, 6, GOLD);

    // crates: x, z, width, depth, height, and what is stacked on top
    for (const [x, z, w, d, h, more] of [
      [22, 34, 5, 3, 1.3], [27, 37, 3, 3, 2.6, 1.3], [-20, 30, 3, 6, 2.4], [-24, 36, 3, 3, 1.3], [16, 66, 4, 4, 2.4, 2], [21, 68, 3, 3, 1.3], [-16, 70, 6, 3, 3.2], [-22, 66, 3, 3, 1.6],
      [36, 14, 3, 6, 2.4], [40, 21, 3, 3, 1.3], [-34, 12, 4, 4, 3.4, 1.4], [-39, 16, 3, 3, 1.6], [-70, 24, 5, 5, 2.4, 2.4], [-75, 29, 3, 3, 1.3], [-66, 20, 3, 3, 1.3], [72, 32, 6, 3, 2.4], [77, 36, 3, 3, 1.3],
      [70, 62, 3, 6, 2.4], [-74, 58, 6, 3, 2.4], [-80, 62, 3, 3, 1.3], [36, 72, 8, 2, 4.5], [-38, 74, 8, 2, 4.5], [30, 118, 6, 3, 2.4], [36, 121, 3, 3, 1.3], [-32, 120, 3, 6, 3.2, 1.6], [-37, 116, 3, 3, 1.4], [70, 116, 4, 4, 2.4, 2.4], [-72, 118, 8, 2, 4.5],
      [118, 24, 3, 6, 2.4], [122, 30, 3, 3, 1.3], [120, 66, 2, 8, 4.5], [116, 92, 4, 4, 2.4], [-118, 28, 4, 4, 2.4, 2], [-123, 34, 3, 3, 1.3], [-120, 70, 3, 6, 3.2], [-116, 94, 3, 3, 1.4], [12, 22, 2, 5, 2.4], [-10, 44, 5, 2, 1.3], [30, 56, 2, 5, 3.2],
    ]) { const y = floorAt(x, z); box(x, y, z, w, h, d, GOLD); if (more) box(x - 0.3, y + h, z + 0.2, w * 0.6, more, d * 0.6, GOLD); }

    // up to the centre, over the hills and from the ground beside it
    pad([24, 0, 24], [11, 8, 9], 3); pad([-14, 0, 78], [-9, 8, 13.5], 9);
    items.push(hp(100, 3.5, 17, 0), gun('grenade', -9, 8, 0), gun('grenade', 9, 8, 0));
    item(hp(50, 0, 8, 95)); item(gun('shotgun', 0, 0, 91)); item(hp(50, 0, 6, 54)); item(hp(50, 95, 10, 0)); item(gun('gravity', 54, 12, 0));
    item(hp(50, 49, 2.7, 50)); item(gun('shotgun', -46, 4.5, 48)); item(hp(50, 54, 10, 97)); item(hp(50, -54, 10, 97)); item(gun('shotgun', 8, 0, 8)); item(hp(50, 122, 0, 60));
    spawn(0, 0, 118); spawn(14, 8, 95); spawn(-60, 0, 108); spawn(124, 0, 10); spawn(66, 0, 48); spawn(-28, 0, 60); spawn(95, 10, 12); spawn(40, 0, 32);
    // the newer guns, so that every gun is somewhere here (asked for on 2026-12-31); last, so the other pickups keep their numbers
    item(gun('pulse', 0, -3, 44)); // in the trench, under the bridge
    item(gun('rifle', -13, 8, 95)); item(gun('plasma', 95, 10, 7)); // on the bases and the side platforms
    item(gun('cone', 0, 8, 13)); // on the centre deck, where the walkway from each base comes in (moved on 2026-12-31: hardly anyone found it in the courts behind the bases)
    // power-ups (asked for on 2026-12-31): on the four long walkways at the sides, a jetpack on two and speed on two, and one Overdrive on top of the centre tower
    item({ p: [95, 11, 50], power: 'jetpack', wait: 30000 }); item({ p: [95, 9, -50], power: 'speed', wait: 30000 });
    items.push({ p: [-3.5, 17, 0], power: 'haste', wait: 30000 });
    // the Energy Laser and the dash beam (asked for on 2026-12-31); last, so the other pickups keep their numbers
    item({ p: [3, 17, 9], gun: 'laser', wait: 90000 }); // at the top of each stair up the centre tower: the longest views outside the nests, and everyone sees you charge; back as late as the sniper
    item(gun('dash', 4, 6, 57)); // on the square half way along each centre span: dash along it, up to the decks or down into the courts
    // the ways up, for bots
    for (const x of [1, -1]) {
      way([51 * x, 0, 86.5], [18 * x, 8, 87.5]); way([51 * x, 0, 13.5], [84 * x, 10, 13.5]);
    }
    way([16, 8, 95], [54, 10, 95], [70, 11, 94], [90, 12, 94]); way([-16, 8, 95], [-54, 10, 95], [-70, 9, 96], [-90, 8, 96]);
    way([95, 10, 14], [96.5, 11, 40], [93.5, 11.5, 64], [95, 12, 86]); way([95, 10, -14], [96.5, 9, -36], [93.5, 8.5, -62], [95, 8, -86]);
    way([0, 8, 86], [0, 6, 61], [0, 6, 47], [0, 8, 15]); way([86, 10, 0], [54, 12, 0], [15, 8, 0]);
    way([-16.3, 8, 8.5], [3, 17, 8.5], [3, 17, 3]);
    // round each court and pit in the middle, so that wherever a bot lands down there it knows the way out: two of the pits' steps
    // joined nothing, and from a tenth of the floor no route led anywhere (test-pits.js)
    way([-24, -3, 30], [-28, -3, 28], [-28, -3, 40], [-27.5, -3, 44], [-28, -3, 49], [-11, -3, 49], [-11, -3, 47], [-13.2, -3, 45], [-13.2, -3, 42], [-11, -3, 40], [-9.3, -3, 33], [-9.3, -3, 28]);
    way([-28, -3, 49], [-28, -3, 54]); way([-11, -3, 49], [-11, -3, 54]);
    way([-18.5, -6, 44], [-17, -6, 41], [-17, -6, 39.6], [-24, -6, 39.6], [-24, -6, 41]); way([-18.5, -6, 44], [-18.5, -6, 47], [-24, -6, 47]); way([-22.5, -6, 39.6], [-21.7, -6, 36]);
    way([12, -3, 34], [12, -3, 39], [11.5, -3, 44], [11.5, -3, 55], [26.5, -3, 55], [26.5, -3, 42], [26.5, -3, 39.3], [12, -3, 39]);
    way([11.5, -3, 55], [13, -3, 60]); way([26.5, -3, 55], [25, -3, 60]); way([25, -3, 39.3], [25, -3, 33]);
    way([17.5, -6, 42], [15, -6, 42], [15, -6, 47], [23.5, -6, 47], [23.5, -6, 52], [20.5, -6, 52]);
    // along the strip between the west court and the hill, and up both hills to what lies on them
    way([-31.5, 0, 24.5], [-31.5, 0, 48], [-31.5, 0, 60]); way([30.5, 0, 30], [30.5, 0, 50]); way([-31.5, 0, 48], [-45, 4.5, 48]); way([50.1, 0, 60.5], [50.1, 2.7, 50], [50.1, 2.7, 41], [50.1, 0, 31.5]);
    way([80, 11.5, 99.5], [86, 12, 101.5], [99, 18, 101.5], [103, 18, 103]); way([-80, 8.4, 99.5], [-86, 8, 101.5], [-99, 14, 101.5], [-103, 14, 103]);
    return { id: 'vantage', name: 'Vantage', card: 'card-vantage-1.jpg', about: 'Huge and open. High walkways, sunken courts, sniper nests and very long shots.', sky: 0x061019, fill: 10, boxes, pads, items, spawns, ways, low: -1 };
  }

  // ---------- Sandbox: everything there is, and no bots until someone adds them. A walled range to try it all on ----------
  // Whatever is added to the game goes here too, in the same change: a gun, a power-up, a vehicle, a belt, a crate (AGENTS.md).
  // The guns and vehicles are taken from their lists in level.js and vehicles.js, so a new one turns up here by itself.
  function sandbox() {
    const launch = throwFrom(rules.gravity), boxes = [
      B(0, -1, 0, 80, 1, 140, 0x2a4a6e),
      B(-40.5, 0, 0, 1, 10, 142, CYAN), B(40.5, 0, 0, 1, 10, 142, CYAN), B(0, 0, -70.5, 80, 10, 1, VIOLET), B(0, 0, 70.5, 80, 10, 1, VIOLET),
      B(30, 5, -20, 16, 1, 20, ORANGE), B(-30, 5, -20, 16, 1, 20, PINK),       // two decks, to fire down from
      B(-12, 0, 8, 6, 1.3, 2, GOLD), B(12, 0, 8, 6, 2.6, 2, GOLD), B(0, 0, -28, 8, 2.6, 2, GOLD), // cover
    ];
    for (const s of [-1, 1]) for (const x of [23, 37]) for (const z of [-28, -12]) boxes.push(B(x * s, 0, z, 1.2, 5, 1.2, PALE));
    for (let i = 0; i < 12; i++) boxes.push(B(30, 0, 2.6 - i * 1.1, 5, 0.5 * (i + 1), 1.1, ORANGE)); // stairs up to the orange deck
    // posts the size of a player, 10, 25, 50 and 100 m from the row of guns
    [[34, GREEN], [19, GOLD], [-6, ORANGE], [-56, RED]].forEach(([z, c]) => { for (const x of [-15, -5, 5, 15]) boxes.push(B(x, 0, z, 0.8, 1.8, 0.8, c)); });
    // shooting this box opens the menu of jetpack sounds (public/chooser.js), to try them out; take it out once the originator has chosen
    const switches = [{ p: [-17, 0, 40], menu: 'jetpack', name: 'Jetpack sounds' },
      { p: [14, 0, 40], menu: 'music', name: 'Jukebox' }]; // every track on the music floor, in a list; both are for choosing the game's music (public/music.js)
    for (const { p } of switches) boxes.push(B(...p, 1.6, 1.6, 1.6, CYAN));
    const crane = [-36, 0, -62]; boxes.push(...craneBoxes(crane, GOLD)); // Sunder's crane, in the far corner on the left, its load over the range
    // Mirewood's wooden walkway between trees and the fungus that throws whoever jumps onto it, in the far corner on the right, 9 m up
    const wood = treeWalks({ high: () => 0, gravity: rules.gravity }), [A, D, E] = [[10, -60], [22, -60], [35.5, -60]];
    wood.tree(...A, 15); for (const t of [D, E]) { wood.tree(...t, 20); wood.nest(...t, 9); } wood.span(D, E, 9); wood.shelf(A, [0, 1], 2.3, [20.1, 9, -58.5], 3.2, 0); wood.finish(); boxes.push(...wood.made.boxes);
    const guns = Object.keys(weapons).filter((k) => weapons[k].ammo), apart = Math.min(7, 70 / guns.length);
    // a loop over the guns and the first dummies, from 3 to 7 m up, lowest where people start
    const loop = Array.from({ length: 12 }, (_, i) => { const a = i / 6 * Math.PI; return [Math.sin(a) * 20, 5 - Math.cos(a) * 2, 33 + Math.cos(a) * 19]; });
    return { id: 'sandbox', name: 'Sandbox', card: 'card-sandbox-1.jpg', about: 'Every gun in a row, a buggy and a hover bike to drive, dummies to knock about, music to walk through, and no bots unless you add some.', sky: 0x06101c, noBots: true, boxes, switches, cranes: [crane],
      // two lanes of conveyor belt from wall to wall, far down the range behind the middle block: Sunder's, there and back
      belts: [[-33, 33, -43, -38, 1, 0x2ee6ff], [-33, 33, -51, -46, -1, 0x9a4dff]].map(([x0, x1, z0, z1, east, c]) => ({ min: [x0, -1, z0], max: [x1, 0, z1], v: [east * PACE, 0], c })),
      circles: musicFloor(0, 59.6), // behind the start: turn round and walk along a row
      pads: [launch([-30, 0, 2], [-30, 6, -20], 3), ...wood.made.pads], walks: wood.made.walks,
      flyers: [{ name: 'Turbine', path: loop }], // shows the jetpack and its flames, which nobody sees on their own back; take it out once the originator has seen them
      shows: [], // models to be looked at, while the originator picks one of several
      dummies: [[-10, 0, 34], [0, 0, 34], [10, 0, 34], [-10, 0, 19], [10, 0, 19], [0, 0, -6]], // 10, 25 and 50 m from the guns, between the posts
      // exploding crates past the gold blocks: one alone, and four in a row, each of which sets off the next
      crates: [[-6, 0, 0], [2, 0, 0], [5, 0, 0], [8, 0, 0], [11, 0, 0]].map((p) => ({ p })),
      wanderers: { guns: { min: [18.5, 0, 9], max: [37, 0, 37] }, powers: { min: [-37, 0, 9], max: [-18.5, 0, 37] } }, // to the right and the left of the posts
      items: [...guns.map((k, i) => ({ p: [(i - (guns.length - 1) / 2) * apart, 0, 44], gun: k, wait: 3000 })), hp(50, -34, 0, 56), hp(50, 34, 0, 56), hp(100, -30, 6, -24),
        // the power-ups, between where people start and the guns, and out of the way of anyone running straight ahead
        ...['haste', 'jetpack', 'speed'].map((power, i) => ({ p: [i * 8 - 12, 0, 50], power, wait: 3000 }))],
      // one of each vehicle, past the dummies on the left and the right, with a clear lane ahead: get in and drive ahead. They come back when wrecked or left
      vehicles: Object.keys(KINDS).map((kind, i) => ({ kind, p: [i % 2 ? 19 : -19, 0.05, 3 - Math.floor(i / 2) * 8], yaw: 0 })), vehiclesAlways: true,
      spawns: [[0, 0, 56], [-8, 0, 56], [8, 0, 56], [-16, 0, 56], [16, 0, 56], [-24, 0, 56], [24, 0, 56]] };
  }

  return [foundry(), moonshot(), pocket(), vantage(), vantage2(vantage()), vantage3(vantage()), sunder(rules), canyon(rules), sirocco(rules), forest(rules), sandbox()];
}
