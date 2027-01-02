// The level, the guns and the feel of the game. Save this file while people are
// playing and it changes around them: nobody respawns, reconnects or reloads.
// A level that fails its checks is refused and the current one stays.

// kind 'rocket' flies and explodes; kind 'beam' hits at once;
// kind 'pulse' hits everyone within `radius` of whoever fires it, all round, and never them.
// Optional for both: colour, push, pellets, spread (radians). Rockets: drop (gravity), self (own damage share), selfDown (that share times this, if they aimed down when they fired: public/rocket-jump.js),
// size (metres: passing this close to anyone is a hit; it flies as a swarm of particles as wide as its `radius`).
// `ammo` makes a gun a pickup: nobody starts with it, it is found on the map (see `items`), holds that many
// shots and is lost on death; finding another adds its shots to yours. A gun without `ammo` is everyone's from the start and never runs out.
// `burst` makes a gun automatic: that many shots drain its bar, which refills in `refill` ms once you stop firing.
// Drained completely, it will not fire until the bar is full again. It never runs out, so its `ammo` only makes it a pickup.
// `open`, with `burst`: the bar refills all the time, even while firing, and anything in it can be fired at once.
// `bolt`: a rocket drawn as a small ball of light with a small splash.
// kind 'cone' hits everyone in sight within `range` metres and `angle` radians of the aim. Kept firing for `warm` ms,
// it works up to `ramp` times its damage, and it cools again within about half a second of letting go.
// `slow`, for a cone: whoever it hits runs at this share of their speed (0.7 is 30% slower) until `slowFor` ms after the last hit.
// Two of them on someone slow them no more than one.
// `wide`, for a beam: a shot (or each pellet) passing this many metres from someone still hits, but never through a wall.
// `range`: bots only use it within this many metres. A negative push pulls people in.
// `lift`: a flying shot leaves with this much upward speed on top of where it is aimed, and `drop` pulls it back down.
// `pierce`, for a beam: it goes through everyone it meets. `bounces`: it comes off surfaces this many times. Either needs `reach`, metres in all (rail-bounce.js).
// `zoom`: how many times closer things look while the right button is held. `closer`: the same for a second zoom level.
// `how` is what a player is told on picking the gun up: what the click does, and the one thing worth knowing.
// `spray`, with `spread`: held down, the gun gets less accurate, from `spread` to `spray` radians over `wild` shots. A short pause steadies it. Its crosshair shows how wide (public/rifle-sight.js).
// `sound`: a recording from public/sounds.js to use instead of the usual one.
// `charge`, for a beam: hold to charge, let go to fire. A full charge takes this many ms and then holds until it is let go; it never
// fires by itself. A quick tap does `tap` damage, a full charge `damage`. Others see and hear it charging.
// `lock`, for a gun with `charge`: its shot bends towards someone near the crosshair. `rings`: three rings round the crosshair, the outer
// first, in radians (0.1 is 1 m at 10 m). `pulls`: how much of the way over to someone in that ring a full charge bends it, 0 to 1; less charge bends less.
// `crit: 1`: no extra for a shot to the head. `rainbow`: drawn in every colour; `colour` is then only for small things such as sparks.
// Keys 1 to 9, then 0, pick guns in the order they are listed.
import { more } from './levels.js'; // the other levels

const weapons = {
  rocket: { name: 'ROCKET', kind: 'rocket', reload: 800, speed: 45, damage: 100, radius: 4, push: 15, self: 0.4, selfDown: 0.5, colour: 0xff8a1f,
    how: 'Left-click to fire. Aim at the ground by their feet: the blast hurts even when you miss. Fire at your own feet as you jump to fly, but it costs you health.' },
  rail: { name: 'RAIL', kind: 'beam', reload: 1000, damage: 90, push: 6, zoom: 2, colour: 0x00e5ff,
    how: 'Left-click to fire. It hits the moment you fire, at any distance, and a shot to the head does double damage.' },
  shotgun: { name: 'SHOTGUN', kind: 'beam', reload: 900, damage: 9, pellets: 10, spread: 0.08, wide: 0.3, push: 1.6, ammo: 10, range: 12, colour: 0xffe94f,
    how: 'Left-click to fire. Get close: it is brutal up close and weak far away.' },
  grenade: { name: 'GRENADES', kind: 'rocket', reload: 900, speed: 26, lift: 5, drop: 16, damage: 120, radius: 7.5, push: 18, self: 0.4, ammo: 8, range: 25, colour: 0x7cff4f,
    how: 'Left-click to fire. They kick up, then drop: aim low up close and high far away. The blast hurts you too.' },
  gravity: { name: 'GRAVITY GUN', kind: 'rocket', sound: 'gravity', reload: 1100, speed: 45, size: 2, damage: 45, radius: 9, push: -22, self: 0, ammo: 6, range: 25, colour: 0xb14dff,
    how: 'Left-click to fire. The blast drags people in, so use it to pull them off an edge.' },
  // One shot kills. `wide`: a shot passing this many metres from someone still hits. `swap`: it cools on its own
  // (`reload`), and other guns are ready this long after firing it. How bots use it: SNIPE in sim.js. (`bots: false` on a gun: bots leave it where it lies.)
  sniper: { name: 'SNIPER', kind: 'beam', sound: 'sniper', reload: 3000, swap: 800, damage: 1000, wide: 0.9, push: 8, zoom: 3.5, closer: 7, ammo: 8, colour: 0xff1f3d,
    how: 'Left-click: one shot kills, at any distance.' },
  pulse: { name: 'SEISMIC PULSE', kind: 'pulse', reload: 700, damage: 55, radius: 8, push: 14, ammo: 10, range: 7, colour: 0xff3d7f,
    how: 'Left-click to blast everyone around you. No need to aim, and it never hurts you. Get close: it reaches 8 metres.' },
};
weapons.rifle = { name: 'ASSAULT RIFLE', kind: 'beam', sound: 'rifle', reload: 100, damage: 8, spread: 0.018, spray: 0.09, wild: 20, push: 0.4, burst: 30, refill: 2500, ammo: 1, range: 25, colour: 0xf4f7ff,
    how: 'Left-click and hold to keep firing. It sprays wider the longer you hold, so fire short bursts to stay accurate. Empty the bar, and you wait until it is full.' };
weapons.plasma = { name: 'PLASMA GUN', kind: 'rocket', bolt: true, sound: 'plasma', reload: 120, speed: 60, damage: 14, radius: 1.2, push: 1.5, self: 0, burst: 20, refill: 5000, open: true, ammo: 1, range: 30, colour: 0x3a6bff,
  how: 'Left-click and hold to keep firing. The bar drains as you fire and is always refilling, so you never have to wait for it to fill.' };
weapons.cone = { name: 'RANGE BEAM', kind: 'cone', reload: 100, damage: 3, ramp: 4, warm: 2000, slow: 0.7, slowFor: 300, angle: 0.3, range: 14, push: 0, burst: 26, refill: 6000, open: true, ammo: 1, colour: 0x2bffb0, // the bar refills while it fires, so 26 shots last about 5 s, not 2.6
  how: 'Left-click and hold to sweep a cone in front of you. It slows people down, and it hurts four times as much once you have held it for two seconds. A full bar lasts about five seconds; let go to fill it.' };
// How bots use it: `a.charge` in sim.js. Only in the Sandbox so far, which lists every gun by itself.
weapons.laser = { name: 'ENERGY LASER', kind: 'beam', reload: 1400, charge: 2500, tap: 15, damage: 120, crit: 1, wide: 0.5, lock: { rings: [0.17, 0.1, 0.05], pulls: [0.4, 0.7, 0.95] }, push: 12, ammo: 6, rainbow: true, colour: 0xff5ad8,
  how: 'Left-click and hold to charge, let go to fire: a full bar kills. The shot bends towards someone inside the rings, more in the inner ones and the longer you charge. Everyone can see and hear it coming.' };
// The dash beam carries whoever fires it `range` metres in `lasts` ms. The beams reach `wing` metres to each side by the end
// and curve back like the arms of a crossbow, `bow` metres at the tips,
// and the damage climbs from `least` to `damage` over the first `full` metres.
// Aimed down in the air it is a strike: from `from` degrees below level it goes further, up to `more` of the range more at `full` degrees, and
// that much faster. With the speed power-up every dash goes `swift` times as far. All of them last as long.
// Whoever fires it has `float` less gravity until `floatFor` ms after the dash, 0.2 for a fifth; `float: 0` turns that off (public/dash-float.js).
weapons.dash = { name: 'DASH BEAM', kind: 'dash', reload: 900, range: 18, lasts: 420, least: 20, damage: 100, full: 17, wing: 5, bow: 2, strike: { from: 15, full: 60, more: 0.6 }, swift: 2, float: 0.2, floatFor: 1000, push: 8, ammo: 10, bots: false, colour: 0xd4d9ea,
  how: 'Left-click to dash 18 metres wherever you aim, up or down too. Dive from the air to go faster and further. Curved blades of light shoot out of it to both sides as you go. The further you have come when they hit, the more they hurt.' };
const rules = { fragLimit: 20, speed: 18, gravity: 16, jump: 10 };
const sky = 0x02030b;

// box: centre x, bottom y, centre z, width, height, depth, colour
const B = (x, y, z, w, h, d, c = 0x2a3350) => ({
  min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2], c,
});
const CYAN = 0x00e5ff, PINK = 0xff2bd6, ORANGE = 0xff8a1f, GREEN = 0x7cff4f, VIOLET = 0x9b6bff;

const boxes = [
  B(0, -1, 0, 60, 1, 60, 0x24407a), // floor
  // centre tower: a deck on four pillars
  B(0, 5, 0, 12, 0.6, 12, PINK),
  B(-5, 0, -5, 1.2, 5, 1.2, PINK), B(5, 0, -5, 1.2, 5, 1.2, PINK),
  B(-5, 0, 5, 1.2, 5, 1.2, PINK), B(5, 0, 5, 1.2, 5, 1.2, PINK),
  B(0, 5.6, 0, 2.4, 1.2, 2.4, PINK),
  // side balconies
  B(-25, 3.4, 0, 10, 0.6, 26, CYAN), B(25, 3.4, 0, 10, 0.6, 26, ORANGE),
  // bridges to the tower
  B(-13, 4.2, 0, 14, 0.5, 2.6, CYAN), B(13, 4.2, 0, 14, 0.5, 2.6, ORANGE),
  // ground cover
  B(-13, 0, -14, 6, 2.6, 2), B(13, 0, 14, 6, 2.6, 2),
  B(-13, 0, 14, 2, 2.6, 6), B(13, 0, -14, 2, 2.6, 6),
  B(0, 0, -20, 8, 1.2, 3), B(0, 0, 20, 8, 1.2, 3),
  B(-22, 0, -24, 3, 5, 3), B(22, 0, 24, 3, 5, 3),
  B(22, 0, -24, 3, 5, 3), B(-22, 0, 24, 3, 5, 3),
];
// stairs up to each balcony: 8 steps of 0.5 m
for (let i = 0; i < 8; i++) {
  const h = 0.5 * (i + 1);
  boxes.push(B(-25, 0, 21.8 - i * 1.1, 5, h, 1.1, CYAN));
  boxes.push(B(25, 0, -21.8 + i * 1.1, 5, h, 1.1, ORANGE));
}

// Jump pads set your velocity.
const pads = [
  launch([0, 0, -12], [0, 5.6, -4], 2.5), launch([0, 0, 12], [0, 5.6, 4], 2.5),
  launch([-16, 0, -22], [-24, 4, -9], 3), launch([16, 0, 22], [24, 4, 9], 3),
];
const items = [
  { p: [0, 6.8, 0], hp: 100, wait: 30000 },
  { p: [-26, 4, -8], hp: 50, wait: 15000 }, { p: [26, 4, 8], hp: 50, wait: 15000 },
  { p: [0, 0, 26], hp: 50, wait: 15000 }, { p: [0, 0, -26], hp: 50, wait: 15000 },
];
const spawns = [
  [-26, 0, -19], [26, 0, 19], [18, 0, -28], [-18, 0, 28],
  [-9, 0, 0], [9, 0, 0], [-25, 4, 4], [25, 4, -4], [0, 0, 23], [0, 0, -23], // no spawn within reach of a health pack
];

// ---------- out in space ----------
// One side is laid out here and turned to make all four. A running jump clears about
// 22 m, and the gaps in the ring are 6 m or less, so they can be walked (GAP in shared.js); the outposts have jump pads.
//   side deck -> stepping stone -> corner deck -> two stones -> next side deck
//   side deck -> pad -> high outpost        corner deck -> pad -> low outpost
//   corner deck and low outpost -> pad -> next high outpost, clockwise: green to orange to violet to cyan to green
//   high outposts have no pads to each other, only one back down to their side deck
// Velocity that throws someone from one place to another, rising `clear` metres above
// the higher of the two. Follows from gravity, so pads stay aimed when that changes.
function launch(from, to, clear) {
  const g = rules.gravity, up = Math.sqrt(2 * g * (Math.max(from[1], to[1]) + clear - from[1]));
  const t = (up + Math.sqrt(up * up - 2 * g * (to[1] - from[1]))) / g;
  return { p: from, v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t] };
}
[GREEN, ORANGE, VIOLET, CYAN].forEach((colour, side) => {
  const at = ([x, y, z]) => { for (let i = 0; i < side; i++) [x, z] = [-z, x]; return [x + 0, y, z + 0]; };
  const deck = (x, top, z, w, d, h = 1) => {
    const [cx, , cz] = at([x, 0, z]);
    boxes.push(side % 2 ? B(cx, top - h, cz, d, h, w, colour) : B(cx, top - h, cz, w, h, d, colour));
  };
  deck(0, 0, -43, 20, 16);                                   // side deck
  deck(-6, 1.4, -42, 2, 5, 1.4); deck(6, 1.4, -42, 2, 5, 1.4); // its cover
  deck(17, 0, -43, 5, 5);                                    // stepping stone
  deck(32, 0, -43, 16, 14);                                  // corner deck
  deck(32, 1.4, -44, 5, 2, 1.4);
  deck(37.5, 0, -28.5, 5, 5); deck(37.5, 0, -18.5, 5, 5);    // stones to the next side
  deck(0, 4, -72, 26, 14);                                   // high outpost
  deck(-7, 6.5, -73, 2, 2, 2.5); deck(7, 6.5, -73, 2, 2, 2.5);
  deck(60, -3, -64, 14, 14);                                 // low outpost
  for (const [from, to, clear] of [
    [[0, 0, -48.5], [0, 4, -72], 4], [[4, 4, -67], [3, 0, -44], 4],
    [[37, 0, -47], [60, -3, -64], 5], [[56, -3, -60], [30, 0, -41], 5],
    [[26, 0, -38], [70, 4, -2], 5], [[64, -3, -59], [72, 4, -2], 3], // from both low platforms up to the next high outpost, clockwise
  ]) pads.push(launch(at(from), at(to), clear));
  items.push({ p: at([0, 4, -75]), hp: 100, wait: 30000 }, { p: at([63, -3, -67]), hp: 50, wait: 15000 });
  spawns.push(at([-3, 0, -38]), at([27, 0, -48]));
});

// Guns to pick up. Walk over one to take it; it returns after `wait` ms.
const G = (gun, ...p) => items.push({ p, gun, wait: 20000 });
G('shotgun', 0, 0, 0);                                 // under the tower
G('shotgun', 43, 0, 0); G('shotgun', -43, 0, 0);       // two of the side decks
G('gravity', 0, 0, -43); G('gravity', 0, 0, 43);       // the other two
G('grenade', -27, 4, 9); G('grenade', 27, 4, -9);      // the balconies

export default { id: 'orbit', name: 'Orbit', card: 'card-orbit-2.jpg', about: 'The big one. Decks and outposts in open space, joined by jump pads.', weapons, rules, sky, boxes, pads, items, spawns, also: [[-26, 0, -27], [26, 0, 27], [27, 0, -27], [-27, 0, 27]], levels: more({ rules, weapons }) };
