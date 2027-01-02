// @scry.entry
// id: code.arena-ice-items~201d021f
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "ice-level", "topic:level-design", "level-design", "guns", "pickups", "balance"]
// summary: >
//   Which guns lie where on ArenaCraft's Ice Caverns, west and east beside each other, and how long each takes to come back: shotguns in the bases and the
//   labyrinth, assault rifles and plasma guns in the canyons, grenades and a gravity gun on the big bridge, the Seismic Pulse and the Range Beam in the
//   labyrinth, snipers on the ledges, one Energy Laser on the east crust. No Dash Beam. Health and the Overdrive are in the pieces' own files.
//   Also: gun pickups, GUNS, west and east, magenta and cyan, fairness, respawn wait, topmost canyon crest, crow's nests have no gun.
// rationale: >
//   The two halves are unlike, so what makes them fair is kept in one place where both can be compared.
// applies: >
//   moving a gun on the ice level, adding a gun to it, making its two sides fair
// seeded_questions:
//   - "Which guns are on Ice Caverns, and where?"
//   - "Why does the west crust of the ice level have a sniper?"
//   - "ice level guns pickups balance file"
// @scry.entry.end
// The plan's section "Guns and vehicles" (agent/design/design.arena-ice-level~ab1392ab.md) says why; test-ice-guns.js checks it.
const TOP = 12.02, LONG = 90000; // the height of the ways on top of the ice, and how long the guns that kill with one shot stay away
// [gun, x, z, height where the lowest ground is not what they lie on, ms until it is back]. The west's first, then its counterpart in the east
export const GUNS = [
  ['shotgun', -88, 8], ['shotgun', 92, -10],                       // the bases, a second from each flag
  ['rifle', -52, -50], ['rifle', 46, -57.5],                         // the north canyon, on each side's half of it
  ['plasma', -8, -53],                                             // and its middle, clear of the fallen ice: every gun is also a point of the bots' routes
  ['rifle', -52, 57], ['rifle', 70, 55],                           // the south canyon
  ['plasma', 5, 64, 0.02],                                         // its middle, over the labyrinth
  ['grenade', -33, 2.5], ['grenade', 44, -2.5],                    // both ends of the big bridge
  ['gravity', 6, 4, 0.02],                                         // the middle of it, by the edge over the drop
  ['shotgun', -40, 48], ['shotgun', 31, 56.3],                   // the labyrinth, below each ramp
  ['pulse', -2, 49], ['cone', 2, 71.3],                            // its chamber, and its southern tunnel
  ['sniper', -60, -85, TOP, LONG], ['sniper', 52, 85, TOP, LONG],  // the northern ledge, which is the west's, and the southern one, which is the east's
  ['sniper', -36, -10, TOP, LONG], ['laser', 50, 10, TOP, LONG],   // the crusts over the cavern's two ends. The laser is where the originator wants it; the sniper is the west's answer to it
];
export const guns = ({ on }) => ({ items: GUNS.map(([gun, x, z, y, wait = 20000]) => ({ p: y === undefined ? on(x, z) : [x, y, z], gun, wait })) });
