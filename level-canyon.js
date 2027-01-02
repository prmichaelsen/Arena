// Gulch: a canyon with real sloped ground (public/terrain.js) and vehicles (public/vehicles.js).
// A loop of canyon runs right round the map: the Wash, wide and dry with a thread of water, along the west, south
// and east, and the Narrows along the north. Inside the loop are two mesas with a round basin, the Bowl, between them.
// Shelves run along the outside of the loop at the height of the mesas, joined to them by two bridges.
// The ground is worked out here from those lines and handed out as a grid of heights; boxes are only for the
// bridges, the ruins and the boulders. x runs east, z runs south.
import { hullSolids, size } from './public/hull-plan.js';
import { looking } from './facing.js';
import { TOP, RAMPS, RUIN, CRAGS, hash, ring, inside, river, height } from './canyon-ground.js';

export function canyon(rules) {
  const X = -141, Z = -96, step = 3, w = 95, d = 65, h = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) h.push(Math.round(height(X + i * step, Z + j * step) * 20) / 20);
  // the ground as it will be walked on: the same two triangles a square as terrain.js
  const at = (x, z) => {
    const u = (x - X) / step, v = (z - Z) / step, i = Math.min(w - 2, Math.max(0, Math.floor(u))), j = Math.min(d - 2, Math.max(0, Math.floor(v))), k = j * w + i, a = u - i, b = v - j;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + w] - h[k]) * b : h[k + w + 1] + (h[k + w] - h[k + w + 1]) * (1 - a) + (h[k + 1] - h[k + w + 1]) * (1 - b);
  };
  const on = (x, z, up = 0) => [x, Math.round((at(x, z) + up) * 100) / 100, z];
  const boxes = [], pads = [], items = [], spawns = [], ways = [];
  const B = (x, y, z, wide, tall, deep, c, more) => boxes.push({ min: [x - wide / 2, y, z - deep / 2], max: [x + wide / 2, y + tall, z + deep / 2], c, ...more });
  const STEEL = 0x8f9bb0, CYAN = 0x00e5ff, ORANGE = 0xff8a1f, ROCK = 0xb5653a;

  // two unfinished bridges, each from a shelf out over the canyon. The deck lies a little into the ground at the shelf and ends in the air
  // toward the middle of the map (`open`: 0 at z0, 1 at z1). `hops`: where bots drop off that end or jump onto it, one way each (paths.js)
  const hops = [], bridge = (x, z0, z1, wide, c, open) => {
    const y = Math.max(at(x, z0), at(x, z1), TOP) + 0.12;
    B(x, y - 0.8, (z0 + z1) / 2, wide, 0.8, z1 - z0, c);
    { const deck = boxes.at(-1); for (const h of hullSolids(deck, deck.min[1] - size(deck).deep * 2)) boxes.push({ ...h, c, bare: true, slim: true }); } // the hull that is drawn under it, down to its keel's edge: it hangs low where the bridge leaves the shelf
    for (const s of [-1, 1]) for (const z of [z0 + 5, (z0 + z1) / 2, z1 - 5]) B(x + s * (wide / 2 - 0.3), y, z, 0.6, 1.1, 5, c); // low rails with gaps
    ways.push([[x, y, z0 + 1], [x, y, z1 - 1]]);
    const [[z, s], [end, out]] = open ? [[z0, -1], [z1, 1]] : [[z1, 1], [z0, -1]]; ways.push([[x, y, z - s], on(x, z + s * 5)]);
    const last = [x, y, end - out], far = on(x, end + out * 5); hops.push([last, far]); if (y - far[1] < 2) hops.push([on(x, end + out * 4), [x, y, end - out * 12], true]);
    return y;
  };
  const south = bridge(-58, 32, 74, 7, ORANGE, 0), north = bridge(18, -80, -41, 6, CYAN, 1);

  // the ruin in the middle of the Bowl: a dais with steps on all sides, four pillars and a roof. No step may be higher than
  // shared.js's STEP, seen from the dirt too (canyon-ground.js, test-canyon-ruin.js)
  const cx = RUIN.x, cz = RUIN.z, floor = RUIN.step - 0.8;
  B(cx, floor - 3, cz, 14, 3.8, 14, STEEL); B(cx, floor - 3, cz, 10, 4.6, 10, STEEL);
  for (const i of [-1, 1]) for (const j of [-1, 1]) B(cx + i * 4, floor + 1.6, cz + j * 4, 1.1, 5, 1.1, CYAN);
  B(cx, floor + 6.6, cz, 11, 0.8, 11, CYAN);
  ways.push([on(cx - 10, cz), [cx - 6, floor + 0.8, cz], [cx, floor + 1.6, cz], [cx + 6, floor + 0.8, cz], on(cx + 10, cz)]);

  // a wrecked station on each mesa: walls to fight round
  for (const [x, z, a, b, c] of [[-36, -2, 9, 1, ORANGE], [-32, 3, 1, 9, ORANGE], [-78, -28, 1, 10, STEEL], [-73, -33, 8, 1, STEEL], [70, -30, 9, 1, CYAN], [78, 20, 1, 9, CYAN], [52, 78, 8, 1, STEEL]]) B(x, at(x, z) - 1.5, z, a, 4.2, b, c);
  // gate stones in the canyon: tall pairs to drive between
  for (const [x, z] of [[-107, 4], [-91, 6], [58, 45], [62, 61], [-54, -71], [-49, -59.5]]) B(x, at(x, z) - 2, z, 2, 9, 2, STEEL);

  // boulders. The box stops people and shots; the picture is a rock of the same size (public/land.js)
  const rock = (x, z, size, tall) => B(x, at(x, z) - 1.2, z, size, tall + 1.2, size * (0.8 + hash(Math.round(x), Math.round(z)) * 0.4), ROCK, { bare: true, rock: true });
  for (const [x, z, s, t] of [
    [-111, -3, 3.4, 2.4], [-94, 12, 2.6, 1.5], [-104, 26, 4, 3], [-88, 24, 2.4, 1.4], [-80, 48, 3.4, 2.6], [-66, 42, 2.6, 1.4], [-70, 60, 3, 2.2], [-44, 58, 4, 3], [-34, 36, 2.6, 1.5], [-24, 52, 3.2, 2.4], [-6, 36, 3, 2.2], [10, 40, 3.4, 2.6],
    [20, 68, 3, 2.2], [36, 50, 2.6, 1.4], [44, 66, 3.2, 2.4], [74, 58, 3, 2.4], [82, 40, 3.4, 2.6], [96, 34, 2.6, 1.5], [109, 31, 3.2, 2.4], [98, 2, 2.8, 1.5], [110, -20, 3.6, 2.6], [94, -28, 2.8, 2], [106, -44, 3.4, 2.6],
    [82, -60, 2.6, 1.5], [70, -62, 2.4, 2], [40, -60, 2.6, 2.2], [2, -58, 2.6, 1.5], [-22, -72, 2.8, 2.2], [-40, -62, 2.4, 1.4], [-70, -66, 2.8, 2.2], [-88, -48, 2.8, 2],
    [12, -20, 3.2, 2.4], [44, -20, 3, 2.2], [42, 12, 3.4, 2.6], [14, 10, 2.6, 1.5], [22, 16, 2.4, 1.4], [36, -24, 2.4, 1.4], [6, 4, 2.6, 2],
    [-54, 20, 3.4, 2.6], [-70, 2, 3, 2.2], [-46, -22, 2.8, 1.5], [-28, 14, 2.8, 2], [-66, -38, 3, 2], [64, -6, 3, 2.2], [84, -26, 3, 2.4], [71, -1, 2.6, 1.4], [90, 12, 2.6, 2],
    [-34, 78, 3, 2.2], [40, 84, 3, 2.2], [-84, 72, 3, 2.4], [130, 20, 3, 2.2], [126, -34, 2.8, 2], [-126, -30, 3, 2.2], [-128, 18, 2.8, 1.5], [44, -90, 2.6, 2],
  ]) rock(x, z, s, t);

  // jump pads: from the canyon floor up to a mesa
  const g = rules.gravity, throwUp = (from, to, clear) => { const up = Math.sqrt(2 * g * (Math.max(from[1], to[1]) + clear - from[1])), t = (up + Math.sqrt(up * up - 2 * g * (to[1] - from[1]))) / g; return { p: from, to, v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t] }; };
  for (const [a, b] of [[[-30, 44], [-34, 22]], [[8, -58], [-8, -34]], [[92, 30], [73, 17]], [[92, -44], [82, -30]]]) pads.push(throwUp(on(...a, 0.02), on(...b, 0.1), 4));

  const gun = (k, p, wait = 20000) => items.push({ p, gun: k, wait }), hp = (n, p) => items.push({ p, hp: n, wait: n > 50 ? 30000 : 15000 });
  gun('sniper', on(-57, -9, 0.1), 30000); gun('sniper', on(84, -2, 0.1), 30000);         // on the two crags
  gun('gravity', [cx, floor + 1.6, cz]); hp(100, [cx, floor + 7.4, cz]);
  gun('rifle', on(-98, 16)); gun('rifle', on(100, -34)); gun('plasma', on(26, 60)); gun('plasma', on(-78, -56));
  gun('grenade', [-58, south, 53]); gun('grenade', [18, north, -60]);                     // half way over the bridges: drop them on whoever drives below
  gun('shotgun', on(-2, 20)); gun('shotgun', on(24, -40)); gun('cone', on(-40, -8)); gun('pulse', on(62, -66)); gun('gravity', on(-70, 68));
  for (const [x, z] of [[-60, 52], [70, 50], [106, 2], [-30, -66], [-74, -14], [72, -36], [6, -84], [126, 6], [-124, 0], [10, 74]]) hp(50, on(x, z));
  for (const [x, z, look] of [[-109.5, 10], [-78, 40], [-46, 50], [10, 54], [54, 61.5], [106.5, 26], [110, -36.5], [58.5, -71.5], [-3, -68, -127], [-76, -64.5], [-46, -2], [-66, 14], [-30, -20], [74, -8], [40, 28], [28, 14], [27, -78.5], [-36, 72], [124, -14], [-122, -14]]) spawns.push(looking(on(x, z, 0.02), look));

  // for bots: up every ramp, and round the loop, which is also where they drive (sim.js)
  for (const [a, b] of RAMPS) { const pts = []; for (let i = -1; i <= 5; i++) pts.push(on(a[0] + (b[0] - a[0]) * i / 4, a[1] + (b[1] - a[1]) * i / 4)); ways.push(pts); }
  for (const [i, top] of [[0, [-57, -9]], [1, [84, -2]]]) { const [a, b] = CRAGS[i]; ways.push([-0.15, 0.15, 0.45, 0.75, 1].map((k) => on(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)).concat([on(...top)])); }
  ways.push([on(73, 17), on(70.5, 14.5)]); // from where the pad lands to the foot of the east one
  const track = ring.filter((_, i) => i % 4 === 0).map(([x, z]) => on(Math.round(x * 10) / 10, Math.round(z * 10) / 10));
  ways.push([...track, track[0]]);

  // and along the shelves, outside the loop, wherever one can be walked
  let shelf = [];
  for (let i = 0; i <= ring.length; i += 2) {
    const a = ring[i % ring.length], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = inside(a[0] + (b[1] - a[1]) / l * 3, a[1] - (b[0] - a[0]) / l * 3) ? -1 : 1;
    const out = (t) => [a[0] + (b[1] - a[1]) / l * t * s, a[1] - (b[0] - a[0]) / l * t * s];
    let t = 6; while (t < 26 && at(...out(t)) < TOP - 1.4) t++;
    const p = t < 26 && on(...out(t + 4)), last = shelf.at(-1);
    const open = p && Math.abs(p[1] - TOP) < 2 && (!last || Array.from({ length: 12 }, (_, k) => (k + 1) / 12).every((k) => Math.abs(at(last[0] + (p[0] - last[0]) * k, last[2] + (p[2] - last[2]) * k) - TOP) < 1.8));
    if (open) shelf.push(p); else { if (shelf.length > 1) ways.push(shelf); shelf = p && Math.abs(p[1] - TOP) < 2 ? [p] : []; }
  }
  if (shelf.length > 1) ways.push(shelf);

  // hover bikes only, and only while the host has Vehicles on (question 1578)
  const vehicles = [['bike', -29, 46, -0.8], ['bike', -82, -56, -1.2], ['bike', 40, 54, 1.6], ['bike', 66, 0, 3.1], ['bike', -56, 12, 2.2]]
    .map(([kind, x, z, yaw]) => ({ kind, p: on(x, z, 0.05), yaw }));

  return { id: 'gulch', name: 'Gulch', card: 'card-gulch-1.jpg', about: 'A winding canyon with mesas, bridges and a dry river bed. Sloped ground everywhere, and hover bikes when the host turns Vehicles on.', sky: 0x1c0d1f, fill: 8,
    fog: { colour: 0x8a4a38, near: 70, far: 420 },
    land: { floor: 0xd99a62, wall: 0xb5522e, bands: [0x7d2f22, 0xc4683a, 0xe0a068, 0x9a3c26, 0xd98850, 0xb04a2c], sun: [-0.62, 0.5, 0.6], light: 0xffd0a0, shade: 0x8a78b8, dusk: [0xff9a55, 0x6a2a50, 0x140a22],
      water: { y: -0.95, half: 6, colour: 0x39e6d0, path: river.filter((_, i) => i % 2 === 0).map((p) => p.map((v) => Math.round(v * 10) / 10)) } },
    ground: { x: X, z: Z, step, w, d, h }, boxes, pads, items, spawns, ways, hops, track, vehicles };
}
