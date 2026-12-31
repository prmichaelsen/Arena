// The shape of the ground in Sirocco (level-sirocco.js): where the dunes, the dry river, the mesas, the gullies and the two
// bases lie, and how high the ground is at a place. x runs east, z runs south.
// The map is one half and the same half turned half round: whatever is at (x, z) is at (-x, -z) too. It is turned and not
// mirrored because every square of the ground is split along one diagonal (public/terrain.js), which stays where it is
// when turned but not when mirrored, so only this way are both halves the same to the centimetre.
// Side A is the west half, side B the east. Only side A and the middle are listed here; `both` adds the other side.
import { noise, smooth, near, lay, rounded } from './canyon-ground.js';
import { dig } from './sirocco-bunker.js';

export const turn = ([x, z]) => [-x, -z];
const both = (list, f) => [...list, ...list.map(f)];
const ends = ([a, b, ...more]) => [turn(a), turn(b), ...more];

export const HALF_X = 216, HALF_Z = 126, STEP = 3; // the ground's grid: half its size, and metres between points
export const EDGE_X = 174;                                 // the cliffs east and west stand within this; behind them is only rock, and the bunkers in it
export const BASE = { x: -134, z: 0, r: 23, y: 3 };                    // side A's terrace
export const MESA = 11, PLATEAU = 7;                                   // how high the mesas in the middle and the gullies' blocks are
// the dry river, from the north edge through the Cut between the two mesas to the south edge
export const WADI = rounded([[-46, -130], [-43, -66], [-42, -14], [0, 0], [42, 14], [43, 66], [46, 130]]);
const MESAS = both([[[[-12, -34], [24, -27]], 16]], ([l, w]) => [l.map(turn), w]);
// the gullies: a rocky plateau south of side A with three ways cut through it
const ROCKS = both([[-92, 76, 43, 30]], ([x, z, a, b]) => [-x, -z, a, b]);
export const GULLIES = [[[-150, 64], [-106, 74], [-82, 98], [-46, 108]], [[-90, 36], [-97, 60], [-106, 74]]];
const CUTS = both(GULLIES.map((l) => rounded(l)), (l) => l.map(turn));
// the dunes north of side A: middle and half its size each way
const DUNES = both([[-88, -80, 74, 44]], ([x, z, a, b]) => [-x, -z, a, b]);
// from the foot to the top: the two ends, half the width, how far the foot spreads, and the heights
export const RAMPS = both([
  [[-68, 18], [-33, 28], 4.5, 1, 0.3, MESA], [[-24, -84], [-7, -45], 4.5, 1, 0.3, MESA],     // side A's mesa from the west; the other one from the north
  [[-44, 66], [-66, 72], 4, 0.6, 0.3, PLATEAU], [[-141, 101], [-118, 93], 4, 0.6, 0.3, PLATEAU], [[-130, 32], [-117, 50], 4, 0.6, 0.6, PLATEAU], // one up each block of the gullies
], ends);
// rock towers nobody gets up: x, z, radius, height
export const TOWERS = both([[-86, -20, 6, 17], [-76, 6, 4, 11], [-107.5, -28, 5, 9], [-105, 34, 5, 8], [-66, -42, 5, 14], [-122, -88, 7, 21], [-72, -108, 6, 24], [-20, -104, 5, 15], [-60, 40, 4.5, 12], [-28, 74, 6, 18]], ([x, z, r, h]) => [-x, -z, r, h]);

// low hills in the open, for cover on foot and to fly off in a vehicle: x, z, height, radius
const KNOLLS = both([[-90, 16, 3, 12], [-60, -22, 2.8, 11], [-152, -52, 4, 15], [-152, 36, 3.5, 12], [-40, 88, 3.4, 13], [-8, -66, 2.6, 10], [-2, 104, 3, 12], [-98, 2, 2, 9]], ([x, z, up, r]) => [-x, -z, up, r]);

const oval = (x, z, [cx, cz, a, b]) => Math.hypot((x - cx) / a, (z - cz) / b); // below 1 inside it
// long ridges of sand, gentle on the side the wind comes from and steeper on the other
function dune(x, z) {
  const s = (x * 0.82 + z * 0.57 + (noise(x / 29 + 3, z / 29 + 11) - 0.5) * 40) / 30, t = s - Math.floor(s);
  return (t < 0.6 ? smooth(0, 0.6, t) : smooth(1, 0.6, t)) * (1.6 + 4 * noise(x / 24 + 60, z / 24 + 20));
}
// metres in from the edge of the map to the foot of the cliffs that close it in, all the way round
export const inset = (x, z) => {
  const ex = EDGE_X - Math.abs(x), ez = HALF_Z - Math.abs(z), c = 34, corner = ex < c && ez < c ? c - Math.hypot(c - ex, c - ez) : Math.min(ex, ez);
  return corner - 5 - 4 * noise(x / 13 + 8, z / 13 + 2) - 10 * noise(x / 41 + 30, z / 41 + 12) ** 1.5;
};

function raw(x, z) {
  let y = (noise(x / 10, z / 10 + 90) - 0.5) * 0.9 + (noise(x / 34 + 5, z / 34) - 0.5) * 4.5;
  for (const [kx, kz, up, r] of KNOLLS) y += up * smooth(r, 0, Math.hypot(x - kx, z - kz));
  for (const d of DUNES) y += dune(x, z) * smooth(1, 0.72, oval(x, z, d));
  const rough = (noise(x / 12 + 40, z / 12) - 0.5) * 6;
  { // the gullies' blocks, with the ways through them left at the floor
    const into = Math.max(...ROCKS.map((r) => (1 - oval(x, z, r)) * Math.min(r[2], r[3]))) + rough * 0.6, way = Math.min(...CUTS.map((l) => near(l, x, z))) - 6.5 + rough * 0.25;
    y += (PLATEAU + (noise(x / 14 + 2, z / 14) - 0.5) * 1.4 - y) * smooth(0, 4, Math.min(into, way));
  }
  { const k = smooth(12.5, 5, near(WADI, x, z) + rough * 0.3); y += (-2.6 + (noise(x / 7, z / 7) - 0.5) * 0.5 - y) * k; }
  for (const [l, w] of MESAS) y += (MESA + (noise(x / 15 + 7, z / 15 + 3) - 0.5) * 1.2 - y) * smooth(0, 4.2, w + rough * 0.45 - near(l, x, z));
  for (const s of [1, -1]) y += (BASE.y - y) * smooth(BASE.r + 15, BASE.r, Math.hypot(x - BASE.x * s, z - BASE.z)); // the terraces
  for (const [a, b, half, flare, low, high] of RAMPS) y = lay(y, x, z, [a, b, half, flare], low, high);
  for (const [cx, cz, r, up] of TOWERS) y = Math.max(y, y + (up - y) * smooth(r + 0.5, r - 3.5, Math.hypot(x - cx, z - cz) + rough * 0.3));
  y += (17 + noise(x / 13, z / 13 + 5) * 11) * smooth(1, -7, inset(x, z));
  return dig(y, x, z);                                                          // the bunker behind the base, and the rock round it (sirocco-bunker.js)
}
// both halves the same: each side has its own, and across the middle 40 m the two run into each other
export function height(x, z) { const k = smooth(-20, 20, x); return (k < 1 ? raw(x, z) * (1 - k) : 0) + (k > 0 ? raw(-x, -z) * k : 0); }
