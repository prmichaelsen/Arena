// @scry.entry
// id: code.arena-ice-arch~c7754641
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:level-design", "level-design", "topic:collision", "collision", "bridge"]
// summary: >
//   Open bridges of ice and fallen blocks of ice for ArenaCraft's ice level, as shapes: an arch whose feet follow the slant of the canyon it crosses, and a
//   turned block whose top slopes. Each gives the boxes that stop people and shots; public/ice-pieces.js draws the same shapes smooth.
//   Also: land.arches, land.blocks, archBoxes(), blockBoxes(), under(), span, deck, yaw, tilt, turned box, bridge 1, bridge 4.
// rationale: >
//   A box cannot be turned or round, so both are cut into small boxes, and the picture has to lie where those are.
// applies: >
//   adding an open bridge over a canyon, adding cover that stands at an angle, changing bridge 1
// seeded_questions:
//   - "How is an arched bridge made on the ice level?"
//   - "How do I put a turned block on a level whose boxes cannot turn?"
//   - "ice level arch boxes picture"
// @scry.entry.end
// An arch: { x: [x0, x1], z: [z0, z1], mid: [z at x0, z at x1], half, from, rise, top }. It runs along z, x0 to x1 wide, its floor at `top`. The opening
// under it is half an ellipse: `half` metres to either side of `mid`, from the height `from` up by `rise`. `mid` may differ between its two sides.
// A block: { x, z, w, d, h, yaw, tilt, y }: w by d metres, turned by `yaw` degrees to the left seen from above, standing at height y (0 if not given), its top
// h above that in the middle and rising to the back by `tilt` degrees.
const round = (v) => Math.round(v * 100) / 100, FOOT = -0.6, LAYER = 0.8, WIDE = 1, ROW = 0.5;

export const middle = (a, x) => a.mid[0] + (a.mid[1] - a.mid[0]) * (x - a.x[0]) / (a.x[1] - a.x[0]);
// how high the opening is at a place under the bridge; FOOT where the bridge stands on the ground; undefined beside the bridge
export function under(a, x, z) {
  if (x < a.x[0] || x > a.x[1] || z < a.z[0] || z > a.z[1]) return undefined;
  const k = (z - middle(a, x)) / a.half; return Math.abs(k) >= 1 ? FOOT : a.from + a.rise * Math.sqrt(1 - k * k);
}
// is there an arch over this place?
export const below = (arches, x, y, z) => (arches ?? []).some((a) => y < (under(a, x, z) ?? -Infinity));

export function archBoxes(a, colour) {
  const out = [], put = (x0, x1, y0, y1, z0, z1) => { if (z1 - z0 > 0.05) out.push({ min: [x0, y0, z0].map(round), max: [x1, y1, z1].map(round), c: colour, bare: true }); };
  const crown = a.from + a.rise; put(a.x[0], a.x[1], crown, a.top, a.z[0], a.z[1]);
  const n = Math.ceil(a.rise / LAYER), m = Math.round((a.x[1] - a.x[0]) / WIDE);
  for (let j = 0; j < m; j++) {
    const x0 = a.x[0] + (a.x[1] - a.x[0]) * j / m, x1 = a.x[0] + (a.x[1] - a.x[0]) * (j + 1) / m, mid = middle(a, (x0 + x1) / 2);
    for (let i = 0; i < n; i++) {
      const y0 = a.rise * i / n, y1 = a.rise * (i + 1) / n, far = a.half * Math.sqrt(1 - ((y0 + y1) / 2 / a.rise) ** 2);
      put(x0, x1, i ? a.from + y0 : FOOT, a.from + y1, a.z[0], mid - far); put(x0, x1, i ? a.from + y0 : FOOT, a.from + y1, mid + far, a.z[1]);
    }
  }
  return out;
}

// metres along a block's width and its depth from its middle, and back
const turn = (b) => [Math.cos(b.yaw * Math.PI / 180), Math.sin(b.yaw * Math.PI / 180)];
export const local = (b, x, z) => { const [c, s] = turn(b), dx = x - b.x, dy = b.z - z; return [dx * c + dy * s, dy * c - dx * s]; };
export const placed = (b, u, v) => { const [c, s] = turn(b); return [b.x + u * c - v * s, b.z - u * s - v * c]; };
export const topOf = (b, v) => (b.y ?? 0) + b.h + v * Math.tan(b.tilt * Math.PI / 180);
const within = (b, x, z) => { const [u, v] = local(b, x, z); return Math.abs(u) <= b.w / 2 && Math.abs(v) <= b.d / 2; };

// strips ROW deep, each as long as the block is wide there, and cut where its top has risen by a third of a metre
export function blockBoxes(b, colour) {
  const r = Math.hypot(b.w, b.d) / 2, out = [], s = Math.sin(b.yaw * Math.PI / 180), rises = Math.abs(s * Math.tan(b.tilt * Math.PI / 180));
  for (let z = b.z - r; z < b.z + r; z += ROW) {
    let x0 = null, x1 = null; for (let x = b.x - r; x <= b.x + r; x += 0.05) if (within(b, x, z + ROW / 2)) { x0 ??= x; x1 = x; }
    if (x0 === null || x1 - x0 < 0.2) continue;
    const n = Math.max(1, Math.ceil((x1 - x0) * rises / 0.35));
    for (let i = 0; i < n; i++) {
      const a = x0 + (x1 - x0) * i / n, e = x0 + (x1 - x0) * (i + 1) / n;
      out.push({ min: [a, (b.y ?? 0) + FOOT, z].map(round), max: [e, topOf(b, local(b, (a + e) / 2, z + ROW / 2)[1]), z + ROW].map(round), c: colour, bare: true });
    }
  }
  return out;
}
