// @scry.entry
// id: code.arena-ice-cavern~dd64d1ba
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "ice-level", "cavern", "topic:level-design", "level-design"]
// summary: >
//   The cavern in the middle of ArenaCraft's ice level: an oval 64 by 54 m with nothing under it, a domed roof 16 m above the big bridge, the lower bridge 10 m
//   further down at a right angle, two crow's nest ledges, thin lips along all four, a wedge in the corner by the way up in the north, a window of thin ice to the north canyon, the roofs of both approaches, and the stair from the lower
//   bridge up to the north canyon. Also: big bridge, lower bridge, north nest, south nest, chasm, fall kills, dome, rings, resin veins, north stair, pane a.
// rationale: >
//   One file for each piece of the level.
// applies: >
//   changing the cavern or its bridges, changing what a fall there does, joining the labyrinth to the lower bridge
// seeded_questions:
//   - "Where is the cavern of the ice level built?"
//   - "What happens to someone who falls into the cavern?"
//   - "ice level big bridge lower bridge crow's nest code"
// @scry.entry.end
// Sizes and places are those of the plan (ice-plan.js) and of agent/design/mocks/ice-level-chunks/cavern/, but that the bridges and nests are bigger since 2027-01-02, with lips (public/lips.js); test-ice-cavern.js and test-lips.js check them.
import { CAVERN, half, line, nests } from './ice-plan.js';
import { slabs } from './public/ice-roof.js';
import { THICK } from './public/lips.js';

const { rx, rz, roof, x: MID } = CAVERN, AXIS = [[MID - rx + rz, 0], [MID + rx - rz, 0]]; // the oval: everything within rz of a line
export const PIT = -45, LOST = -28;     // the bottom, which nobody sees; who falls below LOST is out
const EDGE = rz - 0.6, WALL = rz + 0.5; // the ground's wall begins a little behind where it is dug; what closes the ways in begins at WALL
export const DOME = { pts: AXIS, half: rz, y0: 4, y1: roof };
// how high the dome is so far from the oval's middle line, and how far out it is that high
export const HOLLOW = { pts: AXIS, half: WALL }; // what the ice round it leaves free
const wide = (y) => rz * Math.sqrt(1 - ((y - DOME.y0) / (DOME.y1 - DOME.y0)) ** 2);
// the picture only (public/cavern-haze.js): a faint blue fog in an egg that fits under the dome, and what the pit fades into below the lower bridge
export const HAZE = { at: [MID, -6, 0], size: [rx, roof + 6, rz], colour: 0x5b9cc4, much: 0.0018, deep: [-11.5, -38] };
export const chasm = { y: LOST, min: [MID - rx - 1, -rz - 1], max: [MID + rx + 1, rz + 1] };
// The corner between the lower bridge's east side and the way up to the north canyon: SLANT is the edge of what fills it, from the cavern's wall to the bridge.
// Nothing like it is at the south end, where the labyrinth begins
const SLANT = [[17.6, -28.6], [MID + half('lower bridge') - THICK / 2, -20]], LOW = line('lower bridge')[0][2], FILL = (() => { const [[x0, z0], [x1, z1]] = SLANT, l = Math.hypot(x1 - x0, z1 - z0), n = [(z0 - z1) / l, (x1 - x0) / l], deep = 2.7; return { pts: SLANT.map(([x, z]) => [x + n[0] * deep, z + n[1] * deep]), half: deep + THICK, butt: true }; })();
const WEDGE = { add: [FILL], cut: [{ pts: [[MID, -40], [MID, 40]], half: half('lower bridge') }], y0: LOW - 1.3, y1: LOW, row: 0.8, cell: 0.5 };
const WINDOW = { x0: -1, x1: 5, y0: 1, y1: 4, z0: -30, z1: -28.6 }; // between the cavern and the north canyon

export const cavernDigs = [
  { pts: AXIS.map((p) => [...p, PIT]), half: EDGE, top: roof }, 'north stair',
  { pts: [[2, -32, 0], [2, -25, 0]], half: 2, top: roof }, // room for the window
  { pts: [[6, 24, -10], [6, 32, -10]], half: 2 },           // the south door of the lower bridge, where the labyrinth begins
];

// the floor of the way up in the north is as high as the bridge and the wedge that lead onto it, but for a hair, or one sees a step
export const even = (x, z, y) => (x > -1 && x < 21 && z > -36 && z < -26 && Math.abs(y - LOW) < 0.2 ? LOW - 0.02 : y);

export function cavern({ on, lid }) {
  const ICE = 0x8ad3ea, RESIN = 0x4a3540, boxes = [], cleft = (n) => ({ pts: line(n).map((p) => p.slice(0, 2)), half: half(n) + 1.7 });
  const B = (x0, x1, y0, y1, z0, z1, ice = 'fallen', c = ICE) => boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], c, bare: true, ice });

  // the two bridges. The big one is thicker where it leaves the walls
  const [bx0, bx1, w] = [MID - rx - 3, MID + rx + 3, half('big bridge')]; B(bx0, bx1, -1.5, 0, -w, w);
  for (const [i, far] of [7, 5, 3].entries()) for (const s of [-1, 1]) { const a = MID + s * (rx + 2), b = MID + s * (rx - far + 1); B(Math.min(a, b), Math.max(a, b), -3 - i * 1.5, -1.5 - i * 1.5, -3.5, 3.5); }
  const l = half('lower bridge'), low = line('lower bridge')[0][2]; B(MID - l, MID + l, low - 1.3, low, -rz - 4, rz + 2); // in the north it goes on over the edge of the ground, whose rim shows as a bright line
  // the corner between it and the way up to the north canyon, filled up slantwise, so that one can run straight from one to the other
  boxes.push(...slabs(WEDGE, ICE));
  // thin lips along every edge one could slide off. Each has the floor on its right hand and ends in a wall; there is none across a way in
  const t = THICK / 2, [ww, we] = [MID - l + t, MID + l - t], n = rz + 3;
  const lips = [{ y: 0, pts: [[bx0 + 0.2, -w - 2.6], [bx0 + 1.4, t - w], [bx1 - 4, t - w]] }, { y: 0, pts: [[bx1 - 4, w - t], [bx0 + 1.4, w - t], [bx0 + 0.2, w + 2.6]] }, // in the west the way in is wider than the bridge, and they lead onto it
    { y: low, pts: [[ww, rz + 2], [ww, -n]] }, { y: low, pts: [...SLANT, [we, rz + 2]] },
    ...nests.map(({ p: [x, z, y], size: [a, b] }) => { const s = Math.sign(z), far = a / 2 - t, front = z - s * (b / 2 - t), back = z + s * 8, pts = [[x - far, back], [x - far, front], [x + far, front], [x + far, back]]; return { y, pts: s > 0 ? pts : pts.reverse() }; })];
  // the crow's nest ledges: each goes back into the wall, on a foot
  for (const { p: [x, z, y], size: [a, b] } of nests) {
    const s = Math.sign(z), from = z - s * b / 2, to = z + s * 8, put = (x0, x1, y0, y1, near) => B(x0, x1, y0, y1, Math.min(near, to), Math.max(near, to));
    put(x - a / 2, x + a / 2, y - 0.8, y, from); put(x - 1.2, x + 1.2, y - 1.8, y - 0.8, z); put(x - 1.2, x + 1.2, y - 3, y - 1.8, z + s * 1.6);
  }
  // the window of thin ice, in a wall of its own
  { const { x0, x1, y0, y1, z0, z1 } = WINDOW, mid = (z0 + z1) / 2;
    B(x0 - 4, x0, -1, roof + 1, z0, z1); B(x1, x1 + 4, -1, roof + 1, z0, z1); B(x0, x1, -1, y0, z0, z1); B(x0, x1, y1, roof + 1, z0, z1);
    boxes.push({ min: [x0, y0, mid - 0.25], max: [x1, y1, mid + 0.25], c: 0xbfeaff, bare: true, pane: true }); }
  // the nest's half: an arch of resin round the way in from the east
  const e = MID + rx - 1.5; B(e, e + 3.5, -0.6, 6, -7, -6, 'resin', RESIN); B(e, e + 3.5, -0.6, 6, 6, 7, 'resin', RESIN); B(e, e + 3.5, 5, 6, -6, 6, 'resin', RESIN);

  // the dome stops people and shots in rings that hang a little under or over what is drawn, and a flat roof closes it from above
  const rings = [4, 6.5, 9, 11.5, 14, 15.6, roof].flatMap((y, i, all) => (i + 1 === all.length ? [] : [{ add: [{ pts: AXIS, half: i ? wide(y) : rz + 3.4 }], cut: y < 15 ? [{ pts: AXIS, half: wide(all[i + 1]) }] : [], y0: (y + all[i + 1]) / 2, y1: 17, row: 1.5 }]));
  for (const r of rings) boxes.push(...slabs(r, ICE));
  // the roofs of the approaches begin where those of the two bases end
  const roofs = [{ add: [{ pts: AXIS, half: rz + 4 }], cut: ['west crust', 'east crust'].map((n) => ({ pts: line(n).map((p) => p.slice(0, 2)), half: 3.9 })).concat({ pts: [[30, 40]], half: 14.6 }) /* it does not hang over them, nor over the edge of the south canyon, where one saw the sky under it */, y0: 17, y1: 18.5, row: 1.5, cell: 3, hide: 'under' },
    ...lid([['west approach', { within: [-52, -20, 0, 20] }], ['east approach', { within: [20, -20, 67, 20] }]], { head: 5, cut: [cleft('west cleft'), cleft('east cleft'),
      { pts: [[-72, 5.1], [-52.3, 2.05]], half: 14, butt: true }, { pts: [[67, -2.3], [80, -14]], half: 8.7 }] }),
    // the stair runs under the window, so the ice over it is left out there, and the floor is not
    ...lid(['north stair']).map((r) => (r.y0 < 0 ? r : { ...r, cut: [...r.cut, { pts: [[2, -34], [2, -24]], half: 3 }] })), ...lid([cavernDigs[3]])];
  for (const r of roofs) boxes.push(...slabs(r, ICE));

  const big = (x, z = 0) => [x, 0.02, z], lower = (z, x = MID) => [x, low + 0.02, z];
  const ways = [
    [on(-44, 1), on(-32, 0.3), big(-22), big(MID), big(34), on(44, 0), on(54, 2.5)],
    [on(32, -69), on(25, -52.5), on(18, -34), on(10, -29.5), lower(-22), lower(0), lower(22), on(6, 30)],
  ];
  const items = [{ p: lower(0), hp: 100, wait: 30000 }, ...nests.map(({ p: [x, z, y] }) => ({ p: [x, y + 0.02, z], hp: 100, wait: 30000, leap: true }))];
  const spawns = [[-41, 2.5], [-33, -2.5], [45, 2.5], [56, 1], [19, -35.5]].map(([x, z]) => on(x, z, 0.05));
  return { roofs: [...roofs, WEDGE], boxes, lips, ways, items, spawns, land: { domes: [DOME], veins: veins(), haze: [HAZE], doors: [{ x: [e + 0.5, e + 3], z: 6, y: 5 }] } };
}

// veins of resin up the wall of the eastern half, for the picture: each a list of points. Every fourth glows. Above the way in from the east there are none
function veins() {
  const out = [];
  for (let k = 0; k < 17; k++) {
    const t0 = -1.5 + 3 * k / 16, glow = k % 4 === 2, pts = [], high = 3 + 8 * Math.abs(Math.sin(k * 2.3)), bend = (y) => 0.1 * Math.sin(y * 0.11 + k * 1.7) + 0.035 * Math.sin(y * 0.31 + k * 4.1);
    for (let y = -30; y <= high; y += 2.5) { const t = t0 + bend(y), far = (y > DOME.y0 ? wide(y) : rz) - 0.1, p = [AXIS[1][0] + Math.cos(t) * far, y, Math.sin(t) * far]; if (Math.abs(p[2]) < 8 && y > -2) break; if (k || y > -6) pts.push(p); } // the first hangs over the way out of the lower bridge in the north, and ends above it
    for (const p of [pts[0], pts.at(-1)]) { const c = AXIS[1]; p[0] += (p[0] - c[0]) * 0.05; p[2] *= 1.05; } // both ends run into the ice
    out.push({ pts, r: glow ? 0.22 : 0.3 + 0.2 * Math.abs(Math.sin(k * 5.1)), glow });
  }
  return out;
}
