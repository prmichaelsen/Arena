// Where the objectives of the match modes are on each level: flat open places that people and bots pass through anyway,
// picked from where bots went in four minutes of deathmatch. Heights are looked up, so a level can be moved up or down a little.
// `zones` (Territories), `sites` (Bomb: A and B) and `line` (Advance: A, B, C and so on, in the order they are taken) say which of them those modes use;
// a place of its own there, [x, y, z], is one that Relic does not use; with a fourth number it has a circle of that many metres, [x, y, z, r].
// The two `sites` are equally far from the attackers' start and different kinds of place (asked for on 2027-01-02): tools/bomb-sites.js finds and measures them, test-bomb-sites.js checks them.
// `r`: how wide a circle is there, for a small level. test-modes.js checks that each has room and can be walked to.
import * as S from './public/shared.js';
import { HILL_R } from './public/modes.js';

// Sunder's lettered points are its landmarks, the same letter in Territories and Bomb (asked for on 2026-12-31): A the foot of the crane, on the
// side its arm points to; B the floating platform (the Raft), right under its beam of light; C the top of the stump (the pink tower), where the grav lift lands.
const SUNDER = [[-55, 0, 33.5], [-10, 12, -29], [112, 26, -10.5]];
// Advance crosses the whole map there, from the Yard to the Stump, over six places (asked for on 2027-01-02, with these coordinates): the crane's foot; the top of the Shelf, by
// its gravity gun; the Raft; under the Spire's crown, where the sniper is, beside the pillar that carries it; the flat top of the Ziggurat, under the deck with the jetpack; the top of the stump.
const ACROSS = [SUNDER[0], [-50, 9, -66], SUNDER[1], [25, 16, -77], [84, 12, 50], SUNDER[2]];

// The Bomb's A and B elsewhere, A first. Orbit: the side deck in the south-west, out in space; under the edge of the raised deck in the east. Foundry: under the south catwalk, by the stairs; the lane
// behind the tall wall in the west. Moonshot: on top of the middle, up a jump pad; an outer island. Pocket: the ledge beyond a jump pad; the strip between a wall and the edge. Vantage: on the
// deck in the middle, under its tower; the sunken court behind the north base. Gulch: in the canyon under the north bridge; on the shelf in the south. Sirocco: on top of the north mesa; at the
// bottom of the gully in the south. Mirewood: at a big tree in the north, under the platform round it; on the mound where the fallen giant ends. Sandbox: on the pink deck; in the shade under the orange one. Sunder's and the ice level's are the originator's.
const PLACES = {
  orbit: { at: [[0, 0, -3], [18, 0, 0], [0, 0, 39], [-24, 0, -15], [-39, 0, 0], [-9, 0, 24], [0, 0, -39]], zones: [6, 0, 2], sites: [[-35, 0, 43], [22, 0, -11]], line: [2, 0, 6] },
  foundry: { r: 4.5, at: [[-24, 0, 6], [-3, 0, 9], [24, 0, -3], [3, 0, -3], [-18, 0, 18], [24, 0, -15]], zones: [0, 1, 2], sites: [[19, 0, 19], [-25, 0, -9]], line: [0, 3, 2] },
  moonshot: { r: 4.5, at: [[33, 6, -18], [-33, 6, -18], [3, 6, 39], [0, 16, 0], [-9, 0, -9], [9, 0, 9]], zones: [0, 1, 2], sites: [[0, 16, 0], [-31.5, 6, -25.5]], line: [2, 4, 1] },
  pocket: { r: 4, at: [[27, 3, 0], [-27, 3, 0], [3, 0, -6], [-3, 0, 6], [12, 0, 6], [-12, 0, -6]], zones: [1, 2, 0], sites: [[-26.4, 3, 0], [-11.5, 0, -17]], line: [1, 3, 0] },
  vantage3: { at: [[-6, 8, 9], [-1.5, 0, 66], [1.5, 0, -66], [57, 10, 96], [-57, 10, -96], [15, 8, -96], [-84, 0, 21], [84, 0, -21]], zones: [0, 1, 2, 6, 7], sites: [[-2.6, 8, 6.4], [55.5, -3, -123]], line: [1, 0, 2] }, // not in the trenches, whose sloping sides leave too little flat floor for the wide circle
  sunder: { at: [[33, 0, 15], [15, 0, 48], [-57, 0, 18], [30, 0, -30], [-15, 0, -36], [-33, 0, 57], [78, 0, -30], [-93, 0, -9]], zones: SUNDER, sites: SUNDER.slice(0, 2), line: ACROSS },
  gulch: { at: [[15, 0, -15], [0, 0, 21], [51, -1, 51], [-63, 1, -57], [60, 0, -63], [-66, 9, 15], [24, 0, -42], [90, 0, 21]], zones: [0, 2, 3, 4, 5], sites: [[21, 1, -66], [-22, 9.8, 74]], line: [5, 1, 7] },
  sirocco: { at: [[0, -2, 0], [-8, 11, 34], [8, 11, -34], [-97, 0, -4], [97, 0, 4], [-52, 0, -4], [52, 0, 4], [-74, 7, 72], [74, 7, -72]], zones: [0, 1, 2, 5, 6], sites: [[14, 10.7, -36], [43.7, -2.5, 78.6]], line: [5, 0, 6] },
  mirewood: { at: [[-12, 1, 18], [18, 1, -18], [39, 0, 39], [-45, 0, -24], [54, 0, 12], [-42, 1, 33], [-18, 1, -39]], zones: [0, 2, 3], sites: [[-4, 1.8, -24], [56, 4.7, 36]], line: [3, 0, 2] },
  ice: { at: [[8, 0, -49.5], [6, 0, 0], [-2, -10, 49], [-34, 0, 0.5], [46, 0, 0], [98, 0, -11]], zones: [0, 1, 2], sites: [0, 2], line: [3, 4, 5] }, // the north canyon, the middle of the big bridge, the labyrinth's chamber; both ends of that bridge and the hall of the east base
  sandbox: { at: [[-10, 0, -18], [11, 0, -18], [0, 0, 27]], zones: [0, 1, 2], sites: [[-30, 6, -20.5], [28, 0, -23]], line: [2, 0, 1] },
};
export const hasPlaces = (id) => Object.hasOwn(PLACES, id);
// for the level in play (S.setLevel): [{ p, r }]. `use`: only the ones for a team mode, 'zones', 'sites' or 'line'.
// A level without a list uses places where people start, those far from each other first.
export function places(id, use) {
  const l = PLACES[id] ?? guess(), spot = ([x, y, z, r]) => ({ p: [x, Math.round((y + 1.5 - S.rayWorld([x, y + 1.5, z], [0, -1, 0])) * 100) / 100, z], r: r ?? l.r ?? HILL_R });
  return (use ? l[use].map((i) => l.at[i] ?? i) : l.at).map(spot);
}
function guess() {
  const at = [S.spawns[0]], far = (p) => Math.min(...at.map((q) => Math.hypot(p[0] - q[0], p[2] - q[2])));
  while (at.length < Math.min(6, S.spawns.length)) at.push(S.spawns.reduce((a, b) => (far(b) > far(a) ? b : a)));
  const n = at.length - 1, i = (k) => Math.min(k, n); return { at, zones: [0, i(1), i(2)], sites: [i(2), i(3)], line: [0, i(2), i(1)] };
}
