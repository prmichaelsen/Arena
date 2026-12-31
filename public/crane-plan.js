// The tower crane (over Sunder's Yard, and in the Sandbox): where it stops people and shots, and where public/crane.js puts its parts.
// Metres from the middle of the mast's foot; the jib points east (x), the operator's cab is on the south side.
const TALL = 30, REACH = 32.5, BACK = 12.5, DEEP = 1.5, LOAD = 26.5; // the mast, the jib, the counter-jib, how thick those two are, and how far out the load hangs

// Each is [x0, x1, bottom, top, z0, z1]
const SOLID = [
  [-1.5, 1.5, 0, TALL, -1.5, 1.5], [-1.5, REACH, TALL, TALL + DEEP, -1, 1], [-BACK, -1.5, TALL, TALL + DEEP, -1, 1], // the mast and the two arms
  [-BACK, -7.5, 27, TALL, -1.5, 1.5], [-1.5, 1.5, 26.5, TALL, 1.5, 3.7], [-1.9, 1.9, 28.9, 31.7, -1.9, 1.9], // the counterweight, the cab, the turntable
  [LOAD - 0.5, LOAD + 0.5, 26, TALL, -0.5, 0.5], [LOAD - 3, LOAD + 3, 22.5, 26, -1.5, 1.5], // the hook on its cables, and the container on the hook
];
// `bare`: shapes.js leaves them out, since crane.js draws what they look like
export const craneBoxes = ([x, y, z], c) => SOLID.map(([x0, x1, y0, y1, z0, z1]) => ({ min: [x + x0, y + y0, z + z0], max: [x + x1, y + y1, z + z1], c, bare: true }));

// The parts by their names in assets/crane.glb: { p: middle, s: size, back: turned round }
// (the arms' sections overlap a little, or a gap shows where their lugs meet)
const row = (n, from, to, put) => Array.from({ length: n }, (_, i) => put(from + (to - from) * (i + 0.5) / n, (to - from) / n));
export const PARTS = {
  mast: row(9, 0, TALL, (y, h) => ({ p: [0, y, 0], s: [3, h, 3] })),
  jib: [...row(7, 1.3, REACH, (x, w) => ({ p: [x, TALL + DEEP / 2, 0], s: [w * 1.05, DEEP, 2] })), ...row(3, -BACK, -1.3, (x, w) => ({ p: [x, TALL + DEEP / 2, 0], s: [w * 1.05, DEEP, 2] }))],
  top: [{ p: [0, 32.95, 0], s: [3.9, 8.1, 3.8] }],
  cab: [{ p: [0, 28.1, 2.6], s: [3, 3.4, 2.2], back: true }], // its slanted window looks along the jib
  weight: [{ p: [-10, 28.92, 0], s: [5, 3.85, 3] }],
  hook: [{ p: [LOAD, 28.2, 0], s: [1, 2.1, 0.72] }],
  load: [{ p: [LOAD, 24.25, 0], s: [6, 3.5, 3] }],
};
// Cables, from one place to another, with their thickness: from the peak to the arms, from the trolley to the hook, and from the hook to the container
export const CABLES = [
  ...[-10.6, 11, 25].flatMap((x) => [-0.8, 0.8].map((z) => [[0, 35.9, z / 3], [x, TALL + DEEP, z], 0.07])),
  ...[-0.22, 0.22].map((z) => [[LOAD, 29, z], [LOAD, TALL, z], 0.05]),
  ...[-2.8, 2.8].flatMap((x) => [-1.35, 1.35].map((z) => [[LOAD, 27.3, 0], [LOAD + x, 25.75, z], 0.05])),
];
export const TROLLEY = { p: [LOAD, TALL - 0.1, 0], s: [1.8, 0.4, 2.3] }, LAMP = [0, 36.85, 0];
