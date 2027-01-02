// Sirocco: a desert of dunes, mesas and gullies, as large as Sunder, with two sides that
// match. The shape of the ground is in sirocco-ground.js. Layout and reasons:
// agent/design/design.arena-sirocco-level~2a86799e.md. x runs east, z runs south, metres.
// The bunkers are in sirocco-bunker.js, the bridge and tunnel into each base in sirocco-tunnel.js. Everything is laid out once, for side A in the west, and put down twice: at (x, z) and, turned half round, at (-x, -z).
import { hash, near } from './canyon-ground.js';
import { HALF_X, HALF_Z, EDGE_X, STEP, BASE, RAMPS, TOWERS, WADI, height } from './sirocco-ground.js';
import { bunker, ROOMS, FLOOR, PAD, NEST } from './sirocco-bunker.js';
import { hollow, tunnel } from './sirocco-tunnel.js';
import { CLIMB } from './public/terrain.js';

export function sirocco(rules) {
  const X = -HALF_X, Z = -HALF_Z, step = STEP, w = HALF_X * 2 / step + 1, d = HALF_Z * 2 / step + 1, h = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) h.push(Math.round(height(X + i * step, Z + j * step) * 20) / 20);
  const was = [...h], { drawn, gone } = hollow(h, { X, Z, step, w }); // `was`: as the hillside over the tunnels is drawn
  // the ground as it will be walked on: the same two triangles a square as terrain.js
  const sheet = (h) => (x, z) => {
    const u = (x - X) / step, v = (z - Z) / step, i = Math.min(w - 2, Math.max(0, Math.floor(u))), j = Math.min(d - 2, Math.max(0, Math.floor(v))), k = j * w + i, a = u - i, b = v - j;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + w] - h[k]) * b : h[k + w + 1] + (h[k + w] - h[k + w + 1]) * (1 - a) + (h[k + 1] - h[k + w + 1]) * (1 - b);
  }, at = sheet(h);
  const on = (x, z, up = 0) => [x, Math.round((at(x, z) + up) * 100) / 100, z];
  const turned = ([x, y, z]) => [-x, y, -z];
  const boxes = [], pads = [], items = [], ways = [], vehicles = [];
  const SAND = 0xb8a78f, STEEL = 0x8f9bb0, SIDE = [0xff70e4, 0x10c4ec]; // the two teams' colours (public/modes.js): magenta in the west, cyan in the east
  const box = (x, y, z, wide, tall, deep, c, more) => boxes.push({ min: [x - wide / 2, y, z - deep / 2], max: [x + wide / 2, y + tall, z + deep / 2], c, ...more });
  // on both sides. c: a colour, or one for each side
  const B = (x, y, z, wide, tall, deep, c, more) => { box(x, y, z, wide, tall, deep, c[0] ?? c, more); box(-x, y, -z, wide, tall, deep, c[1] ?? c, more); };
  const way = (...pts) => ways.push(pts, pts.map(turned));

  // ---------- rock: boulders and bridges. The box stops people and shots; the picture is a stone of the same size (public/land.js) ----------
  const STONE = { bare: true, rock: true };
  // a natural bridge along x or z, or not far off it, from one place to another: stones side by side, rising a little to the middle
  // `ends`: how high it is there, if not as high as the ground
  const bridge = (put, [x0, z0], [x1, z1], wide, thick, rise, ends = [at(x0, z0) + 0.1, at(x1, z1) + 0.1]) => {
    const long = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(long / 4.5), [a, b] = ends, top = (t) => a + (b - a) * t + rise * 4 * t * (1 - t);
    for (let i = 0; i < n; i++) {
      const e = Math.min(i, n - 1 - i), t = (i + 0.5) / n, // the same from both ends
        x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = Math.round(top(t) * 50) / 50, l = long / n + 1.6, deep = thick * (0.75 + 0.5 * hash(e, n)), broad = wide + hash(n, e) * 1.2;
      put(x, y - deep, z, x0 === x1 ? broad : l, deep, x0 === x1 ? l : broad, SAND, STONE);
    }
    const ux = (x1 - x0) / long, uz = (z1 - z0) / long;
    return [on(x0 - ux * 5, z0 - uz * 5), ...[0.04, 0.27, 0.5, 0.73, 0.96].map((t) => { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; return [x, Math.max(at(x, z), ...boxes.filter((q) => q.rock && q.min[0] < x && q.max[0] > x && q.min[2] < z && q.max[2] > z).map((q) => q.max[1])), z]; }), on(x1 + ux * 5, z1 + uz * 5)];
  };
  const across = bridge(box, [0, -21], [0, 21], 6.5, 2.6, 0.9); ways.push(across);        // from mesa to mesa, high over the Cut
  const top = across[3][1];
  way(...bridge(B, [-115, 84], [-78, 84], 5, 1.8, 0.3)); way(...bridge(B, [-117, 59], [-117, 86], 5, 1.8, 0.3)); // between the gullies' blocks

  // ---------- the bases: a landing pad on a terrace with a shelter over each vehicle, and behind it the bunker in the rock (sirocco-bunker.js) ----------
  const { x: bx, y: by } = BASE;
  B(bx, by - 1, 0, 20, 1.25, 30, SIDE);                                                 // the pad; 0.25 m up from the sand
  for (const z of [-5, 5]) B(bx + 21, by - 1.5, z, 1.4, 3, 4.4, STEEL);                  // and two in front of it, clear of the way straight ahead of each vehicle
  for (const z of [-10, 0, 10]) { B(bx + 1, by + 3.9, z, 7, 0.4, 6.4, SIDE); for (const s of [-1, 1]) B(bx - 2, by, z + s * 2.8, 0.5, 3.9, 0.5, STEEL); } // a roof on two posts, open in front
  const prisms = []; bunker({ B, way, on, SIDE, prisms });
  const E = -Math.PI / 2, park = (kind, x, z) => vehicles.push({ kind, p: [x, by + 0.3, z], yaw: E }, { kind, p: [-x, by + 0.3, -z], yaw: -E });
  park('buggy', bx + 2.5, 0); park('bike', bx + 2.5, -10); park('bike', bx + 2.5, 10);

  // ---------- jump pads: out of the base, up onto the mesas and up onto the gullies' blocks ----------
  const g = rules.gravity, throwUp = (from, to, clear) => { const up = Math.sqrt(2 * g * (Math.max(from[1], to[1]) + clear - from[1])), t = (up + Math.sqrt(up * up - 2 * g * (to[1] - from[1]))) / g; return { p: from, to, v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t] }; };
  for (const [a, b, clear] of [[[-104, -10], [-62, -8], 6], [[-50, 4], [-26, 26], 4], [[-46, -40], [-18, -36], 4], [[-100, 52], [-78, 64], 4]]) { const p = throwUp(on(...a, 0.02), on(...b, 0.1), clear); pads.push(p, { p: turned(p.p), to: turned(p.to), v: turned(p.v) }); }

  // ---------- guns and health: the same on both sides, the strongest towards the middle ----------
  const item = (p, what) => { items.push({ p, ...what }, { p: turned(p), ...what }); };
  const gun = (k, p, wait = 20000) => item(p, { gun: k, wait }), hp = (n, p) => item(p, { hp: n, wait: n > 50 ? 30000 : 15000 });
  items.push({ p: [0, top, 0], gun: 'laser', wait: 90000 }, { p: on(0, 0), hp: 100, wait: 30000 }); // on the bridge, in everyone's sight, and under it
  gun('sniper', on(-14, 36), 90000);                                                    // on each mesa, above the Cut
  gun('sniper', [-166, NEST, 10], 90000); hp(50, [-166.5, FLOOR, 9.7]);                    // up in the crow's nest, and in a room of the bunker
  gun('rifle', [bx + 2, by + 0.25, -14]); gun('shotgun', [bx + 2, by + 0.25, 14]); hp(50, [bx - 6, by + 0.25, 0]);
  gun('plasma', on(-90, -66)); gun('gravity', on(-44, -92)); gun('rifle', on(-52, 6)); gun('grenade', on(-74, 74)); gun('cone', on(-104, 75)); gun('pulse', on(-108, 91)); gun('shotgun', on(-66, 104)); gun('grenade', on(-2, 33));
  hp(100, on(-116, 53)); hp(100, on(-130, -72)); // no power-ups: they lie only where the originator has asked for them (jet-test.js)
  for (const [x, z] of [[-104, -50], [-64, -70], [-20, -70], [-100, 26], [-38, 58], [-20, 24], [-70, 84]]) hp(50, on(x, z));

  // ---------- where people start: ten places a side, four of them on the pad and one on the landing between the bunker and the pad, right behind the buggy. None is inside the
  // bunker: behind its firing slits one looks at a wall 2 m away, its gun deck has no short way down, and below everything is corridors ----------
  const mine = [...[[-7, -11], [-7, 11], [-3, -5], [-3, 5]].map(([x, z]) => [bx + x, by + 0.27, z]), [-145.7, by + 0.27, 0], ...[[-162.8, -38.2], [-106, -40], [-140, 62], [-96, 30], [-112, -58]].map(([x, z]) => on(x, z, 0.02))];
  const spawns = [...mine, ...mine.map(turned)];

  // ---------- for bots: up every ramp, through the Cut, along the dry river, and round the loop, which is also where they drive ----------
  for (const [a, b] of RAMPS) { const pts = []; for (let i = -1; i <= 5; i++) pts.push(on(a[0] + (b[0] - a[0]) * i / 4, a[1] + (b[1] - a[1]) * i / 4)); ways.push(pts); }
  const lane = (...pts) => way(...pts.map((p) => on(...p)));
  lane([bx + 13, 0], [-104, 0], [-88, 4], [-66, -4], [-44, -6], [-20, -5], [0, 0]);
  lane([-33, 28], [-14, 36], [6, 34], [0, 24]); lane([-66, 72], [-73, 74], [-73, 84]); lane([-118, 93], [-119, 89], [-120, 84]); lane([-117, 50], [-117, 54]);
  ways.push(WADI.filter((_, i) => i % 3 === 0 && Math.abs(WADI[i][1]) < HALF_Z - 20).map((p) => on(...p)));
  way([bx - 7, by + 0.25, 0], [bx + 9, by + 0.25, 0], on(bx + 13, 0)); for (const s of [1, -1]) way([bx + 8.5, by + 0.25, 13.5 * s], on(-117, 14 * s), on(-116.5, 24 * s), on(-124, 31 * s));
  // off the top of the trench's outer wall, where nobody saw a point of the routes and bots jumped at the bunker's side
  const hops = [-160.5, -154, -147.5, -140, -134.5, -128, -122].flatMap((x) => [22.8, -22.8].map((z) => [[x, PAD + 1.1, z], on(x, z * 1.2, 0.02)])).flatMap(([a, b]) => [[a, b], [turned(a), turned(b)]]);
  // up the flank of a slope where only the exact line can be walked: a little beside it bots slid into the corner at its foot, turned back and came again, for minutes
  const shut = [[[-6, -72], [-15.5, -64.5]], [[-6, -84], [-20, -70]], [[-54, 60], [-66, 72]], [[-102, 48], [-113.8, 54.5]]].map((l) => l.map(([x, z]) => on(x, z))).flatMap((l) => [l, l.map(turned)]);
  const half = [[-141, 37], [-120, 32], [-109, 23], [-99, 12], [-97, -8], [-99, -32], [-94, -62], [-60, -86], [-32, -96], [0, -98], [30, -102], [52, -107], [80, -97], [93, -86], [106, -75], [132, -67], [144, -46]], track = [...half, ...half.map(([x, z]) => [-x, -z])].map(([x, z]) => on(x, z));
  ways.push([...track, track[0]]);

  // ---------- boulders, strewn by a fixed throw of the dice wherever nobody walks, drives, starts or lands ----------
  const keep = [...ways.map((l) => [l.map((p) => [p[0], p[2]]), 7]), ...RAMPS.map((r) => [[r[0], r[1]], 9])];
  const spots = [...items, ...pads].map((i) => i.p).concat(spawns, pads.map((p) => p.to)), stones = [];
  // A boulder beside a slope too steep to walk on leaves a lane of LANE metres there, or it leans against the slope. In a narrower gap bots that came
  // running ran into the boulder's corner, turned back and came again, for up to 40 s (the one by the foot of the mesa, 2027-01-02)
  const LANE = 3, steep = (x, z) => Math.hypot(at(x + 0.05, z) - at(x - 0.05, z), at(x, z + 0.05) - at(x, z - 0.05)) > CLIMB * 0.1;
  const offWall = (x, z, wide, deep) => {
    const gap = (x, z) => { let best = [Infinity]; for (const [dx, dz, half, side] of [[1, 0, wide / 2, deep], [-1, 0, wide / 2, deep], [0, 1, deep / 2, wide], [0, -1, deep / 2, wide]]) for (let t = -0.5; t <= 0.5; t += 0.1) for (let d = 0.1; d < LANE; d += 0.1) if (steep(x + dx * (half + d) + dz * t * side, z + dz * (half + d) + dx * t * side)) { if (d < best[0]) best = [d, dx, dz]; break; } return best; };
    for (let i = 0, [nx, nz] = [x, z]; i < 12; i++) { const [d, dx, dz] = gap(nx, nz); if (d === Infinity) return [nx, nz]; if (d < 0.2) break; nx -= dx * 0.5; nz -= dz * 0.5; }
    return [x, z];
  };
  for (let i = 0; stones.length < 38 && i < 4000; i++) {
    const x = -160 + hash(i, 7) * 160, z = -114 + hash(i, 19) * 228, size = 2.4 + hash(i, 31) ** 2 * 3.6, clear = size / 2 + 3;
    if (Math.hypot(x, z) < 14 || Math.hypot(x - bx, z) < BASE.r + 6 || Math.abs(at(x + 2, z) - at(x - 2, z)) + Math.abs(at(x, z + 2) - at(x, z - 2)) > 2.2) continue; // on fairly level ground
    if (keep.some(([l, far]) => near(l, x, z) < far) || spots.some((p) => Math.hypot(p[0] - x, p[2] - z) < clear + 1.5) || stones.some((s) => Math.hypot(s[0] - x, s[1] - z) < 13) || TOWERS.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 3)) continue;
    stones.push([x, z]); const tall = size * (0.55 + hash(i, 43) * 0.35), deep = size * (0.8 + hash(i, 57) * 0.4), [sx, sz] = offWall(x, z, size, deep);
    B(Math.round(sx * 10) / 10, at(sx, sz) - 1.2, Math.round(sz * 10) / 10, size, tall + 1.2, deep, SAND, STONE);
  }

  // the bridge and the tunnel into each base: last, so that the boulders lie where they did before there was one
  const drop = tunnel({ B, way, SIDE, floor: at, seen: sheet(was), bridge: (from, to, ends) => {
    const first = boxes.length, points = bridge(B, from, to, 5, 1.7, 0.5, ends).slice(1, -1), stones = boxes.slice(first);
    // the three stones at its head and the one at its foot go down to the ground. Under them the slope came so close that bots were wedged between the two, for minutes
    for (const b of [...stones.slice(0, 6), ...stones.slice(-2)]) b.min[1] = Math.min(...[b.min[0], b.max[0]].flatMap((x) => [b.min[2], b.max[2]].map((z) => at(x, z)))) - 0.5;
    return { points, stones: stones.filter((_, i) => i % 2 === 0).map((b) => [(b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2]) };
  } }); hops.push(drop, drop.map(turned));

  // which half is whose: the middle of its base, and where its people start (sim.js uses them in a team mode; team 0 is magenta, side A)
  const sides = [{ name: 'A', base: [bx, by + 0.25, 0], spawns: mine }, { name: 'B', base: [-bx, by + 0.25, 0], spawns: mine.map(turned) }];

  return { id: 'sirocco', name: 'Sirocco', card: 'card-sirocco-1.jpg', about: 'Open desert with a base at each end, a buggy and two hover bikes at both.', sky: 0x274a63, fill: 10,
    fog: { colour: 0xb4966c, near: 110, far: 620 },
    land: { rooms: ROOMS, prisms, drawn, gone, floor: 0xccaf86, wall: 0x9f8f8c, bands: [0x7f6f74, 0xb3a398, 0xcfc0aa, 0x94827f, 0xc0b09f, 0x6d6068], sun: [0.45, 0.62, -0.64], light: 0xfff4e0, shade: 0x8295bd, dusk: [0xb79a72, 0x3f8b9e, 0x123a5c] },
    ground: { x: X, z: Z, step, w, d, h }, boxes, pads, items, spawns, sides, ways, hops, shut, track, vehicles, vehiclesAlways: true, rim: EDGE_X - 10 };
}
