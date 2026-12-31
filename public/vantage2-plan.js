// The shape of Vantage V2, worked out from curves. The level (level-vantage2.js) cuts its boxes from this and the picture
// (swoop.js) is drawn from it, so what you see is what you stand on. x is east, z is south, metres. Everything is there
// twice, turned half round: (x, z) and (-x, -z).
export const HALF_SIZE = 137, CORNER = 26, STEP_UP = 0.45; // the platform's half width, how round its corners are, and one half step

// How far a place is outside a rectangle with round corners; below 0 inside it.
export const rounded = (x, z, cx, cz, hw, hd, r) => {
  const a = Math.abs(x - cx) - hw + r, b = Math.abs(z - cz) - hd + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};
const blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }; // the smaller of the two, with the corner between them filled in
const clamp = (v) => Math.max(0, Math.min(1, v));
export const ease = (t) => { t = clamp(t); return 0.45 * t + 0.55 * t * t * (3 - 2 * t); }; // a ramp that starts and ends gently

// ---------- the high walkways and the platforms they join: one floor, with curves where they meet ----------
// [x0, x1, z0, z1, corner, how high]: a height, or [along x or z, from, height there, to, height there]
const twice = (list) => list.flatMap(([a, b, c, d, r, h]) => [[a, b, c, d, r, h], [-b, -a, -d, -c, r, Array.isArray(h) ? [h[0], -h[1], h[2], -h[3], h[4]] : h]]);
const W = 6, S = 7.5; // half the width of a walkway, and of the squares along them
const DECK = [[-17, 17, -17, 17, 5, 8], ...twice([
  [-20, 20, 83, 107, 4, 8], [82, 108, -17, 17, 4, 10], [83, 107, 83, 107, 4, 12], [-107, -83, 83, 107, 4, 8], // bases, side platforms, corners
  [-S, S, 54 - S, 54 + S, 5, 6], [54 - S, 54 + S, 95 - S, 95 + S, 5, 10], [-54 - S, -54 + S, 95 - S, 95 + S, 5, 10], [54 - S, 54 + S, -S, S, 5, 12], // squares
  [-W, W, 11, 54, 1, ['z', 17, 8, 47, 6]], [-W, W, 54, 90, 1, ['z', 61, 6, 83, 8]], [12, 54, -W, W, 1, ['x', 17, 8, 47, 12]], [54, 90, -W, W, 1, ['x', 61, 12, 82, 10]],
  [14, 54, 95 - W, 95 + W, 1, ['x', 20, 8, 48, 10]], [54, 90, 95 - W, 95 + W, 1, ['x', 60, 10, 83, 12]], [-54, -14, 95 - W, 95 + W, 1, ['x', -48, 10, -20, 8]], [-90, -54, 95 - W, 95 + W, 1, ['x', -83, 8, -60, 10]],
  [95 - W, 95 + W, 11, 89, 1, ['z', 17, 10, 83, 12]], [95 - W, 95 + W, -89, -11, 1, ['z', -83, 8, -17, 10]],
])];
const LANDINGS = twice([[18, 27, 80.5, 89, 2, 8], [-27, -18, 80.5, 89, 2, 8], [75, 84, 4, 18.5, 2, 10], [75, 84, -18.5, -4, 2, 10], [97, 109, 97, 109, 3, 12], [-109, -97, 97, 109, 3, 8]]);
const out = (r, x, z) => rounded(x, z, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2, r[4]);
const high = ([, , , , , h], x, z) => (Array.isArray(h) ? h[2] + (h[4] - h[2]) * ease(((h[0] === 'x' ? x : z) - h[1]) / (h[3] - h[1])) : h);
function layer(joined, added, k) { // { sd(x, z): metres outside its edge, y(x, z): its height there }
  const all = [...joined, ...added], near = (x, z) => all.map((r) => out(r, x, z));
  return { sd(x, z) { const d = near(x, z); let s = Infinity; joined.forEach((_, i) => { s = blend(s, d[i], k); }); added.forEach((_, i) => { s = blend(s, d[joined.length + i], 1); }); return s; },
    y(x, z) { const d = near(x, z), low = Math.min(...d); let sum = 0, n = 0; all.forEach((r, i) => { if (d[i] > low + 8 && d[i] > 0) return; const w = Math.exp(-Math.max(d[i], -4) / 0.5); sum += w * high(r, x, z); n += w; }); return sum / n; },
    area: [Math.min(...all.map((r) => r[0])) - 3, Math.max(...all.map((r) => r[1])) + 3, Math.min(...all.map((r) => r[2])) - 3, Math.max(...all.map((r) => r[3])) + 3] };
}
export const deck = layer(DECK, LANDINGS, 7);
// Smaller floors above it: the top of the centre tower with the landings of its two stairs, and the four nests.
export const NESTS = [[1, 12], [-1, 8]].flatMap(([s, top]) => [[103 * s, 103, s, 1, top], [-103 * s, -103, -s, -1, top]]); // middle, which way it faces along x and z, and the height of the platform under it
export const uppers = [layer([[-6, 6, -6, 6, 2.5, 17], [0, 6, 3, 12, 1.5, 17], [-6, 0, -12, -3, 1.5, 17]], [], 3), ...NESTS.map(([x, z, , , top]) => layer([[x - 6, x + 6, z - 6, z + 6, 2.5, top + 6]], [], 1))];

// The sloping ways up, each a ribbon from a to b that is `foot` metres wider where it leaves the floor below.
const both = (r) => [r, { ...r, a: [-r.a[0], r.a[1], -r.a[2]], b: [-r.b[0], r.b[1], -r.b[2]] }];
export const ramps = [
  ...[1, -1].flatMap((s) => both({ a: [49 * s, 0, 85.25], b: [27 * s, 8, 85.25], wide: 7, foot: 3 })), ...[14, -14].flatMap((z) => both({ a: [52.5, 0, z], b: [75, 10, z], wide: 7, foot: 3 })),
  ...both({ a: [-15.5, 8, 8.5], b: [0, 17, 8.5], wide: 5, foot: 0.8 }), ...NESTS.map(([x, z, sx, sz, top]) => ({ a: [x - 15.5 * sx, top, z - 1.5 * sz], b: [x - 6 * sx, top + 6, z - 1.5 * sz], wide: 5.5, foot: 0.8 })),
]; // all of them run along x
export const rampWide = (r, t) => r.wide + r.foot * (1 - clamp(t * 1.8)) ** 2;
export const rampHigh = (r, t) => r.a[1] + (r.b[1] - r.a[1]) * ease(t);

// The joints across the walkways, every 7 m or so: middle, which way the walkway runs, half the length of the joint, how steep it is there and how high.
export function ribs() {
  const out = [];
  for (const [x0, x1, z0, z1, , h] of DECK) {
    if (!Array.isArray(h)) continue; const [along, a, , b] = h, n = Math.round((b - a) / 7.2), mid = along === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2, half = Math.min(x1 - x0, z1 - z0) / 2 - 1.75;
    for (let i = 0; i < n; i++) { const s = a + (b - a) * (i + 0.5) / n, at = (s) => (along === 'x' ? [s, mid] : [mid, s]), [x, z] = at(s); out.push({ x, z, along, half, slope: (deck.y(...at(s + 0.5)) - deck.y(...at(s - 0.5))), y: deck.y(x, z) }); }
  }
  return out;
}

// ---------- the floor: half steps, one inside the other ----------
// { sd, h, in: [the ones inside it] }. The outermost is the platform's edge, which goes down two half steps before it ends.
const spot = (cx, cz, hw, hd, r, h, ...inside) => ({ sd: (x, z) => rounded(x, z, cx, cz, hw, hd, r), at: [cx, cz, hw, hd, r], h, in: inside });
const steps = (cx, cz, hw, hd, r, n, each, inset, from = 0, more = []) => { // n half steps up (each > 0) or down, each `inset` metres inside the last
  let s = null; for (let i = n - 1; i >= 0; i--) s = spot(cx, cz, hw - inset * i, hd - inset * i, Math.max(1.5, r - inset * i * 0.6), from + each * (i + 1), ...(s ? [s] : more)); return s;
};
const U = STEP_UP, turned = (s) => ({ ...spot(-s.at[0], -s.at[1], ...s.at.slice(2), s.h), in: s.in.map(turned) });
export const LOUNGES = [ // in the south half; the north has the same, turned round
  steps(49, 46, 16, 13, 6, 6, U, 1.2), steps(-50, 48, 17, 17, 9, 10, U, 1), // the two hills of Vantage, now rounded
  // sunken lounges, two half steps deep
  steps(54, 70, 11, 7, 5, 2, -U, 1.6), steps(98, 66, 12, 9, 6, 2, -U, 1.6), steps(-31, 103, 9, 7, 5, 2, -U, 1.6), steps(0, 70, 10, 6, 5, 2, -U, 1.6), steps(34, 0, 8, 7, 5, 2, -U, 1.6), steps(120, -12, 8, 8, 6, 2, -U, 1.6),
  steps(90, 119, 12, 7.5, 6, 2, -U, 1.6, 0, [spot(90, 119, 4, 2, 2, -U)]), steps(-122, 50, 7, 9, 5, 2, -U, 1.6, 0, [spot(-122, 50, 2, 3.5, 2, -U)]), // with an island in the middle
  // and wide rises
  steps(31, 103, 9, 7, 5, 2, U, 1.6), steps(-92, 119, 12, 7, 6, 2, U, 1.6), steps(121, 46, 8, 9, 6, 2, U, 1.6), steps(57, 25, 10, 4.5, 4, 1, -U, 1.6), steps(-54, 25, 8, 4.5, 4, 1, U, 1.6),
];
const edge = (inset, h, ...inside) => ({ ...spot(0, 0, HALF_SIZE - inset, HALF_SIZE - inset, CORNER - inset * 0.5, h), in: inside });
export const floor = edge(0, -2 * U, edge(2.2, -U, edge(4.6, 0, ...LOUNGES, ...LOUNGES.map(turned))));
export function floorAt(x, z) { // without the sunken courts, which the level takes from Vantage; null in space
  if (floor.sd(x, z) >= 0) return null;
  let s = floor; for (let next = s; next; next = s.in.find((c) => c.sd(x, z) < 0)) s = next; return s.h;
}

// ---------- the pieces made on Meshy (assets/v2-*-b.glb), each stretched to `size` around its middle, standing at y ----------
const P = (piece, x, y, z, w, h, d, more) => ({ piece, at: [x, y, z], size: [w, h, d], turn: 0, ...more }), SKIN = 0.35; // how far under a floor's top they end
const under = (piece, x, z, w, top, d, more, y = 0) => P(piece, x, y, z, w, top - SKIN - y, d, more);
const pair = (p) => [p, { ...p, at: [-p.at[0], p.at[1], -p.at[2]], turn: p.turn + Math.PI, slope: p.slope }];
const DEEP = 3.2, INTO = 3, spanX = (x0, y0, x1, y1, z) => P('span', (x0 + x1) / 2, (y0 + y1) / 2 - SKIN - DEEP, z, 11.6, DEEP, x1 - x0 + INTO, { turn: Math.PI / 2, slope: (y1 - y0) / (x1 - x0) }); // `slope`: rises this much a metre along its length
const spanZ = (z0, y0, z1, y1, x) => P('span', x, (y0 + y1) / 2 - SKIN - DEEP, (z0 + z1) / 2, 11.6, DEEP, z1 - z0 + INTO, { slope: (y1 - y0) / (z1 - z0) });
export const PIECES = [
  under('centre', 0, 0, 33.4, 8, 33.4), P('tower', 0, 8, 0, 11.6, 9 - SKIN, 23.6), ...NESTS.map(([x, z, sx, sz, top]) => under('nest', x, z, 11.6, top + 6, 11.6, { mirror: [sx, sz] }, top)),
  ...pair(under('base', 0, 95, 39.4, 8, 23.4)), ...pair(under('side', 95, 0, 25.4, 10, 33.4)), ...pair(under('corner', 95, 95, 23.4, 12, 23.4)), ...pair(under('corner', -95, 95, 23.4, 8, 23.4)),
  ...[[54, 95, 10, 15], [-54, 95, 10, 15], [0, 54, 6, 15], [54, 0, 12, 15], [95, 50, 11, 11.4], [95, -50, 9, 11.4, -3], [23.5, 84.75, 8, 8], [-23.5, 84.75, 8, 8], [78.5, 14, 10, 7.6], [78.5, -14, 10, 7.6]].flatMap(([x, z, top, w, foot]) => pair(under('pier', x, z, w, top, w, {}, foot))), // `foot`: where the floor under it is, when it stands in a sunken court
  ...[spanZ(17, 8, 47, 6, 0), spanZ(61, 6, 83, 8, 0), spanX(17, 8, 47, 12, 0), spanX(61, 12, 82, 10, 0), spanX(20, 8, 47, 10, 95), spanX(61, 10, 83, 12, 95), spanX(-47, 10, -20, 8, 95), spanX(-83, 8, -61, 10, 95),
    spanZ(17, 10, 45, 10.9, 95), spanZ(55, 11.1, 83, 12, 95), spanZ(-45, 9.1, -17, 10, 95), spanZ(-83, 8, -55, 8.9, 95)].flatMap(pair),
];

// ---------- the claws of the rim: where each comes out of the edge, and which way is out ----------
export const CLAWS = (() => {
  const side = HALF_SIZE - CORNER, arc = CORNER * Math.PI / 2, all = 4 * (2 * side + arc), n = 68, list = [];
  for (let i = 0; i < n; i++) {
    let s = (i + 0.5) * all / n; const q = Math.floor(s / (2 * side + arc)); s -= q * (2 * side + arc);
    const a = Math.max(0, s - 2 * side) / CORNER, x = HALF_SIZE - CORNER + CORNER * Math.cos(a), z = s < 2 * side ? s - side : side + CORNER * Math.sin(a), [c, k] = [[1, 0], [0, 1], [-1, 0], [0, -1]][q];
    list.push({ x: x * c - z * k, z: x * k + z * c, nx: Math.cos(a) * c - Math.sin(a) * k, nz: Math.cos(a) * k + Math.sin(a) * c });
  }
  return list;
})();

// ---------- colours of the light along the edges, by place: those of Vantage ----------
const LIGHTS = [[0, 0, 0x9fb4e8], [0, 95, 0xff8a1f], [95, 0, 0xff2bd6], [95, 95, 0xff2bd6], [-95, 95, 0xff8a1f], [0, 54, 0xffc23f], [54, 95, 0xffc23f], [-54, 95, 0xffc23f], [54, 0, 0xffc23f],
  [0, -95, 0x00e5ff], [-95, 0, 0x9b6bff], [-95, -95, 0x9b6bff], [95, -95, 0x00e5ff], [0, -54, 0x7cff4f], [-54, -95, 0x7cff4f], [54, -95, 0x7cff4f], [-54, 0, 0x7cff4f]];
export function lightAt(x, z) { // red, green and blue, 0 to 1, going over into one another
  const c = [0, 0, 0]; let n = 0;
  for (const [a, b, hex] of LIGHTS) { const w = 1 / (60 + (x - a) ** 2 + (z - b) ** 2) ** 2; n += w; [16, 8, 0].forEach((s, i) => { c[i] += w * (hex >> s & 255) / 255; }); }
  return c.map((v) => v / n);
}
