// The tower crane (over Sunder's Yard, and in the Sandbox): where it stops people and shots, where they climb it, and where public/crane.js puts its parts.
// Metres from the middle of the mast's foot; the jib points east (x), the operator's cab is on the south side.
const TALL = 30, REACH = 32.5, BACK = 12.5, DEEP = 1.5, LOAD = 26.5; // the mast, the jib, the counter-jib, how thick those two are, and how far out the load hangs

// The mast is hollow: people climb the ladder on its south side (ladder.js) into the cab, which is open to it. Nine sections, each a frame round an X of bars on every side.
// The lowest has no bars but on the south, so that people can walk in; the highest none on the south, where the cab is, and no ladder there.
const N = 9, TIER = TALL / N, LEG = [1.12, 1.4], BEAM = 0.31, BARS = 1.25; // where a leg begins and ends, out from the middle; how far a beam reaches from the joint of two sections; and how far out the bars lie
const FLOOR = (N - 1) * TIER + BEAM; // the cab's floor, level with the top of the beam one climbs over to get onto it: under the turntable there is no headroom for a step
const SIDES = [[2, -1], [2, 1], [0, -1], [0, 1]], both = [-1, 1]; // north, south, west, east: the axis across it, and which way
const barred = (i, a, s) => (a === 2 && s === 1 ? i < N - 1 : i > 0);
const side = (a, s, y0, y1, from = LEG[0], more) => { const [p, q] = [s * from, s * LEG[1]].sort((x, y) => x - y), w = LEG[0]; return a ? [-w, w, y0, y1, p, q, more] : [p, q, y0, y1, -w, w, more]; };
const MAST = [
  ...both.flatMap((x) => both.map((z) => [...[x * LEG[0], x * LEG[1]].sort((p, q) => p - q), 0, TALL, ...[z * LEG[0], z * LEG[1]].sort((p, q) => p - q)])),
  // the beams: `slim`, or people would walk from one to another over nothing (across() in shared.js)
  ...SIDES.flatMap(([a, s]) => Array.from({ length: N + 1 }, (_, i) => side(a, s, Math.max(0, i * TIER - BEAM), Math.min(TALL, i * TIER + BEAM), LEG[0], { slim: true }))),
  // `rail`: stops people and no shots, for the bars, with the ladder on the south side
  side(2, -1, TIER, TALL, LEG[0], { rail: true }), side(0, -1, TIER, TALL, LEG[0], { rail: true }), side(0, 1, TIER, TALL, LEG[0], { rail: true }), side(2, 1, 0, TALL - TIER - BEAM, 0.97, { rail: true }),
];
// The cab, from the floor up. Its front window looks along the jib (east) and its side window south; both are open, 0.9 m over the floor: the top of a crouched head still shows. The other glass is solid
const WALL = [1.5, 3.7], HEAD = 29.1; // north and south end; the turntable over the way in
const FRONT = { z: [1.85, 3.35], y: [27.87, 28.82] }, SOUTH = { x: [0.18, 1.14], y: [27.95, 28.81] };
const CAB = [
  [-1.5, 1.5, 26.4, FLOOR, LEG[1], WALL[1]], [-1.5, 1.5, 29.1, 29.5, 1.9, WALL[1]], [-1.5, -1.35, FLOOR, 29.1, WALL[0], WALL[1]], // floor, roof, west wall
  [1.25, 1.5, FLOOR, FRONT.y[0], WALL[0], WALL[1]], [1.25, 1.4, FRONT.y[1], 29.1, WALL[0], WALL[1]], [1.25, 1.45, ...FRONT.y, WALL[0], FRONT.z[0]], [1.25, 1.45, ...FRONT.y, FRONT.z[1], WALL[1]], // the front round its window
  [-1.35, 1.25, FLOOR, SOUTH.y[0], 3.5, WALL[1]], [-1.35, 1.25, SOUTH.y[1], 29.1, 3.5, WALL[1]], [-1.35, SOUTH.x[0], ...SOUTH.y, 3.5, WALL[1]], [SOUTH.x[1], 1.25, ...SOUTH.y, 3.5, WALL[1]], // and the south side round its own
];
// Each is [x0, x1, bottom, top, z0, z1, and what else the box is]
const SOLID = [
  ...MAST, ...CAB, [-1.5, REACH, TALL, TALL + DEEP, -1, 1], [-BACK, -1.5, TALL, TALL + DEEP, -1, 1], // the two arms
  [-BACK, -7.5, 27, TALL, -1.5, 1.5], [-1.9, 1.9, HEAD, 31.7, -1.9, 1.9], // the counterweight, the turntable
  [LOAD - 0.5, LOAD + 0.5, 26, TALL, -0.5, 0.5], [LOAD - 3, LOAD + 3, 22.5, 26, -1.5, 1.5], // the hook on its cables, and the container on the hook
];
// `bare`: shapes.js leaves them out, since crane.js draws what they look like
export const craneBoxes = ([x, y, z], c) => SOLID.map(([x0, x1, y0, y1, z0, z1, more]) => ({ min: [x + x0, y + y0, z + z0], max: [x + x1, y + y1, z + z1], c, bare: true, ...more }));
// For a level's `braces` and `ladders`
export const craneBraces = ([x, y, z]) => ({ min: [x - LEG[1], y, z - LEG[1]], max: [x + LEG[1], y + TALL, z + LEG[1]],
  panels: SIDES.flatMap(([a, s]) => Array.from({ length: N }, (_, i) => i).filter((i) => barred(i, a, s)).map((i) => ({ a, at: (a ? z : x) + s * BARS, u: a ? x : z, y: y + (i + 0.5) * TIER, w: LEG[0], h: TIER / 2 - BEAM }))) });
export const craneLadder = ([x, y, z]) => ({ min: [x - 0.7, y, z - 0.35], max: [x + 0.7, y + FLOOR, z + 0.6], face: [0, 1] });

// The parts by their names in assets/crane.glb: { p: middle, s: size, back: turned round }. foot and head are mast sections too (`FROM`), with HOLES cut into them as into the cab
// (the arms' sections overlap a little, or a gap shows where their lugs meet)
const row = (n, from, to, put) => Array.from({ length: n }, (_, i) => put(from + (to - from) * (i + 0.5) / n, (to - from) / n)), [foot, ...rest] = row(N, 0, TALL, (y, h) => ({ p: [0, y, 0], s: [3, h, 3] }));
export const FROM = { foot: 'mast', head: 'mast' };
export const PARTS = {
  foot: [foot], mast: rest.slice(0, -1), head: rest.slice(-1),
  jib: [...row(7, 1.3, REACH, (x, w) => ({ p: [x, TALL + DEEP / 2, 0], s: [w * 1.05, DEEP, 2] })), ...row(3, -BACK, -1.3, (x, w) => ({ p: [x, TALL + DEEP / 2, 0], s: [w * 1.05, DEEP, 2] }))],
  top: [{ p: [0, 32.95, 0], s: [3.9, 8.1, 3.8] }],
  cab: [{ p: [0, 28.1, 2.6], s: [3, 3.4, 2.2], back: true }], // its slanted window looks along the jib
  weight: [{ p: [-10, 28.92, 0], s: [5, 3.85, 3] }],
  hook: [{ p: [LOAD, 28.2, 0], s: [1, 2.1, 0.72] }],
  load: [{ p: [LOAD, 24.25, 0], s: [6, 3.5, 3] }],
};
const bars = (a, s, i, from = 1.0) => { const [p, q] = [s * from, s * 1.6].sort((x, y) => x - y), w = 1.145, y0 = i * TIER + 0.305, y1 = (i + 1) * TIER - 0.295; return a ? { a, from: p, to: q, pts: [[-w, y0], [w, y0], [w, y1], [-w, y1]] } : { a, from: p, to: q, pts: [[y0, -w], [y0, w], [y1, w], [y1, -w]] }; };
export const HOLES = {
  foot: SIDES.filter(([a, s]) => !barred(0, a, s)).map(([a, s]) => bars(a, s, 0)),
  head: [bars(2, 1, N - 1, 0.9), { a: 2, from: 0.9, to: 1.13, pts: [[-0.4, 26], [0.4, 26], [0.4, 31], [-0.4, 31]] }], // with what there is of the ladder
  cab: [
    { a: 2, from: 1, to: 1.9, pts: [[-1.04, 26.8], [1.04, 26.8], [1.04, 29.16], [-1.04, 29.16]] }, // the side to the mast
    { a: 0, from: 1, to: 1.6, pts: [[27.86, 1.84], [28.83, 1.84], [28.83, 3.36], [27.86, 3.36]] }, // the front window
    { a: 2, from: 3.3, to: 3.9, pts: [[0.17, 28.1], [0.17, 28.82], [1.03, 28.82], [1.25, 27.9]] }, // the south window
  ],
};
// Plain steel, drawn by crane.js: [x0, x1, bottom, top, z0, z1]: the cab's floor, and a frame round the way in
export const PLATES = [[-1.42, 1.38, FLOOR - 0.06, FLOOR + 0.005, 1.42, 3.62], [-1.12, 1.12, FLOOR - 0.06, FLOOR + 0.005, 1.1, 1.42], [-1.1, -1.03, FLOOR, 29.15, 1.5, 1.62], [1.03, 1.1, FLOOR, 29.15, 1.5, 1.62]];
// Cables, from one place to another, with their thickness: from the peak to the arms, from the trolley to the hook, and from the hook to the container
export const CABLES = [
  ...[-10.6, 11, 25].flatMap((x) => [-0.8, 0.8].map((z) => [[0, 35.9, z / 3], [x, TALL + DEEP, z], 0.07])),
  ...[-0.22, 0.22].map((z) => [[LOAD, 29, z], [LOAD, TALL, z], 0.05]),
  ...[-2.8, 2.8].flatMap((x) => [-1.35, 1.35].map((z) => [[LOAD, 27.3, 0], [LOAD + x, 25.75, z], 0.05])),
];
export const TROLLEY = { p: [LOAD, TALL - 0.1, 0], s: [1.8, 0.4, 2.3] }, LAMP = [0, 36.85, 0];
