// The shape of the ground in Gulch (level-canyon.js): the lines the canyon follows, the ramps, and how high the ground
// is at a place. x runs east, z runs south.

const WASH = [[-104, -22], [-98, 22], [-62, 52], [-16, 42], [26, 60], [70, 50], [106, 16], [102, -40]], NARROWS = [[102, -40], [62, -68], [20, -58], [-30, -68], [-78, -60], [-104, -22]];
const PASS = [[-16, 42], [2, 14], [28, -4], [20, -58]];               // through the Bowl, from the Wash to the Narrows
const LINES = [[WASH, 13], [NARROWS, 8], [PASS, 6.5], [[[28, -4], [28.1, -4]], 25]]; // each with half its width; the last is the Bowl
export const TOP = 10;                                              // the mesas and shelves
// from the floor up to a mesa or shelf: the two ends, half the width, and how far the foot spreads (1 if not given; less beside the stream, so as not to bury it)
export const RAMPS = [
  [[-86, 34], [-62, 12], 4.5, 0], [[-56, -58], [-42, -30], 4], [[46, -12], [76, -16], 4.5], [[66, 40], [66, 12], 4, 0], // up to the mesas
  [[4, 52], [-22, 74], 4, 0], [[105.5, 23.5], [128, -1], 4, 0.2], [[-100, -30], [-122, -4], 4], [[52, -70], [28, -88], 4.5],  // up to the shelves
];
// the ways up the two crags on the mesas, to the sniper rifles: the same, and how high the crag is
export const CRAGS = [[[-41, 11], [-54.5, -6], 3, 1, 16.5], [[70.5, 14.5], [81.5, 0.5], 3, 1, 15]];
// the ruin in the middle of the Bowl: where its middle is, half its width, and the top of its lowest step. The dirt is
// banked up to just under that step on every side, so that it can be walked onto from anywhere.
export const RUIN = { x: 28, z: -4, half: 7, step: 0.87 };
const HUMPS = [[-101, -2, 2.6, 9], [-38, 46, 2.2, 8], [48, 57, 2.8, 9], [104, -12, 2.4, 9], [-10, -64, 1.6, 7]]; // x, z, height, radius: a vehicle flies off these

// smooth noise, the same everywhere: 0 to 1
export const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(z - j), mix = (p, q, k) => p + (q - p) * k;
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
};
export const smooth = (lo, hi, v) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
// distance from a place to a line, and how far along it the nearest point is, 0 to 1 of the whole
export function near(line, x, z) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
// corners rounded off, so that the canyon bends instead of turning
export const rounded = (line, times = 3) => { for (let n = 0; n < times; n++) line = [line[0], ...line.slice(1).flatMap((b, i) => { const a = line[i]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), line.at(-1)]; return line; };
export const ring = (() => { let l = [...WASH, ...NARROWS.slice(1, -1)]; for (let n = 0; n < 3; n++) l = l.flatMap((a, i) => { const b = l[(i + 1) % l.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }); return l; })();
export const inside = (x, z) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) odd = !odd; } return odd; };
export const river = rounded(WASH);
const lines = LINES.map(([l, w]) => [l.length > 2 ? rounded(l) : l, w]);

// A way up laid over ground of height y: an even slope from `low` at its foot a to `high` at its end b, with no bumps on
// it. The foot is wider than the rest and runs out far into the floor, and the sides fall off gently there, so that it
// can be walked onto from the side too, not only from straight in front.
export function lay(y, x, z, [[ax, az], [bx, bz], half, flare = 1], low, high) {
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = ((x - ax) * dx + (z - az) * dz) / l, off = Math.abs((x - ax) * dz - (z - az) * dx) / l;
  const foot = flare * smooth(l * 0.5, 0, t), wide = half + 2 + 2 * foot, side = 3 + 4 * foot;
  const k = smooth(wide + side, wide, off) * smooth(-5 - 3 * flare, 0, t) * smooth(l + 7, l + 3, t);
  return y + (low + (high - low) * Math.max(0, Math.min(1, t / l)) - y) * k;
}

export function height(x, z) {
  const rough = (noise(x / 13 + 40, z / 13) - 0.5) * 7;                               // the walls wander in and out
  const d = Math.min(...lines.map(([l, w]) => near(l, x, z) - w)) + rough * 0.55;     // metres into the rock, or below 0 on the canyon floor
  let y = (noise(x / 9, z / 9 + 90) - 0.5) * 1.1 + 1.2 * smooth(-7, 0, d);            // the floor, rising a little to the walls
  for (const [hx, hz, up, r] of HUMPS) y += up * smooth(r, 0, Math.hypot(x - hx, z - hz));
  { const k = smooth(6.5, 2.5, near(river, x, z)); y += (-1.5 - y) * k * 0.95; }      // the stream's bed, all at one depth
  const top = TOP + (noise(x / 17 + 7, z / 17 + 3) - 0.5) * 1.8;
  y += (top - y) * smooth(0, 4.5, d);
  if (!inside(x, z)) y += (15 + noise(x / 11, z / 11 + 5) * 9) * smooth(15, 21, d);   // beyond the shelves the outer walls go on up
  else y += 6.5 * smooth(9, 4.5, Math.hypot(x + 57, z + 9)) + 5 * smooth(8, 4, Math.hypot(x - 84, z + 2)); // a crag on each mesa
  for (const r of RAMPS) y = lay(y, x, z, r, 0.5, TOP);
  for (const c of CRAGS) y = lay(y, x, z, c, TOP, c[4]);
  { // level for 3.5 m out from the ruin, more than a square of the grid, then down to the floor over another 6
    const out = Math.hypot(Math.max(0, Math.abs(x - RUIN.x) - RUIN.half), Math.max(0, Math.abs(z - RUIN.z) - RUIN.half));
    y += (RUIN.step - 0.27 - y) * smooth(9.5, 3.5, out);
  }
  return y;
}
