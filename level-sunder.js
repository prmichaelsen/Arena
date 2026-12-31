// Sunder: a broken Forerunner site, large and nowhere alike. Layout and reasons:
// agent/design/design.arena-sunder-level~530a54d9.md. x is east, z is south, metres.
// `ways` are walkable routes (lists of [x, y, z]); the tests walk each one both ways.
import { scenery } from './sunder-scenery.js';

export function sunder(rules) {
  const boxes = [], pads = [], items = [], spawns = [], ways = [];
  const DAM = 0xff5a3c, SHELF = 0x9fb4e8, SPIRE = 0x9b6bff, RIDGE = 0x00a8bb, RAFT = 0x00e5ff,
    YARD = 0x7cff4f, ZIG = 0xffc23f, ARCH = 0xff2bd6, GREY = 0x55617c, GROUND = 0x2f4468;
  // box by its edges: x0..x1, bottom..top, z0..z1
  const box = (x0, x1, y0, y1, z0, z1, c) => boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], c });
  const deck = (x0, x1, z0, z1, top, c) => box(x0, x1, top - 1, top, z0, z1, c);
  const leg = (x, z, top, w = 2.4) => box(x - w / 2, x + w / 2, 0, top - 1, z - w / 2, z + w / 2, GREY);

  // Slabs from a to b (along x or z), `wide` across, none more than 0.8 m above the last.
  // `end` is 0 where the last slab should come level with b (stairs), 0.5 where a platform meets it.
  const run = (a, b, wide, c, end) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], dy = b[1] - a[1], long = Math.abs(dx || dz);
    const n = Math.max(1, Math.ceil(Math.abs(dy) / 0.75), end ? Math.ceil(long / 24) : 1);
    for (let i = 0; i < n; i++) {
      const top = a[1] + dy * (i + 1 - end) / (end ? n : n), p = i / n, q = (i + 1) / n;
      const along = (s, t, u) => [Math.min(s + t * p, s + t * q), Math.max(s + t * p, s + t * q), u];
      const [x0, x1] = dx ? along(a[0], dx) : [a[0] - wide / 2, a[0] + wide / 2];
      const [z0, z1] = dz ? along(a[2], dz) : [a[2] - wide / 2, a[2] + wide / 2];
      deck(x0, x1, z0, z1, top, c);
    }
  };
  // A stair from a to b: each step up is at most 0.75 m and the last is level with b.
  const stair = (a, b, wide, c) => run(a, b, wide, c, 0);
  // A high walkway through points. Its ends sit at the edge of a platform; each turn gets a square.
  const W = 10; // how wide the walkways are
  const road = (c, ...pts) => {
    ways.push(pts);
    for (let i = 1; i < pts.length; i++) {
      const a = [...pts[i - 1]], b = [...pts[i]], k = a[0] !== b[0] ? 0 : 2, s = Math.sign(b[k] - a[k]);
      if (i > 1) a[k] += s * W / 2;
      if (i < pts.length - 1) b[k] -= s * W / 2;
      run(a, b, W, c, 0.5);
    }
    for (const [x, y, z] of pts.slice(1, -1)) deck(x - W / 2, x + W / 2, z - W / 2, z + W / 2, y, c);
  };
  // A jump pad from one place to another, rising `clear` metres above the higher one.
  const pad = (from, to, clear) => {
    const g = rules.gravity, up = Math.sqrt(2 * g * (Math.max(from[1], to[1]) + clear - from[1]));
    const t = (up + Math.sqrt(up * up - 2 * g * (to[1] - from[1]))) / g;
    pads.push({ p: from, v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t], to });
  };
  const hp = (n, ...p) => items.push({ p, hp: n, wait: n > 50 ? 30000 : 15000 });
  const gun = (k, ...p) => items.push({ p, gun: k, wait: 20000 });
  const spawn = (...p) => spawns.push(p);

  // ---------- ground: an irregular outline; space beyond it, east and south-east ----------
  for (const [x0, x1, z0, z1] of [[-160, -40, -110, 90], [-40, 80, -140, 125], [80, 175, -60, 110], [-110, -40, 90, 130]])
    box(x0, x1, -1, 0, z0, z1, GROUND);

  // ---------- Dam: a tall wall along the west, a ledge on it at 14, the Gatehouse at its north end ----------
  box(-160, -154, 0, 26, -98, 70, DAM);
  deck(-154, -146, -98, 68, 14, DAM);
  for (const z of [-90, -60, -30, 0, 30, 60]) box(-154, -152, 0, 13, z - 1.5, z + 1.5, DAM); // buttresses
  stair([-142.5, 0, 16], [-142.5, 14, -14], 7, DAM); deck(-146, -138, -21, -14, 14, DAM); // ground to ledge, with a landing
  ways.push([[-142.5, 0, 19], [-142.5, 14, -17], [-150, 14, -17]]);
  pad([-128, 0, 58], [-150, 14, 54], 3);
  ways.push([[-148, 14, 40], [-148, 14, -60], [-148, 14, -80]]); // along the ledge
  // N1 Gatehouse, 22: stair from the ledge, pad from the ground
  deck(-160, -142, -112, -98, 22, DAM);
  stair([-151, 14, -83], [-151, 22, -98], 6, DAM);
  ways.push([[-148, 14, -80], [-152, 14, -82], [-152, 22, -97], [-152, 22, -104]]);
  pad([-125, 0, -108], [-147, 22, -106], 4);
  box(-142.8, -142, 22, 23.1, -110, -102, DAM); box(-160, -152, 22, 23.2, -112, -111.2, DAM);
  for (const [x, z] of [[-157, -109], [-145, -109]]) leg(x, z, 22, 3);

  // ---------- Shelf: a hillside in three terraces ----------
  box(-122, -46, 0, 3, -110, -66, SHELF);
  box(-112, -54, 3, 6, -106, -73, SHELF);
  box(-104, -62, 6, 9, -100, -77, SHELF);
  stair([-90, 0, -56], [-90, 3, -66], 8, SHELF); stair([-36, 0, -90], [-46, 3, -90], 8, SHELF);
  stair([-82, 3, -70], [-72, 6, -70], 6, SHELF); deck(-72, -66, -73, -67, 6, SHELF); stair([-51, 3, -98], [-51, 6, -88], 6, SHELF); deck(-54, -48, -88, -82, 6, SHELF);
  stair([-111, 6, -88], [-104, 9, -88], 6, SHELF); stair([-59, 6, -91], [-59, 9, -83], 6, SHELF); deck(-62, -56, -83, -77, 9, SHELF);
  ways.push([[-90, 0, -53], [-90, 3, -68], [-85, 3, -71], [-73, 6, -71], [-73, 6, -75], [-108, 6, -75], [-111, 6, -88], [-101, 9, -88], [-101, 9, -81]]);
  ways.push([[-33, 0, -90], [-47, 3, -90], [-47, 3, -100], [-51, 3, -100], [-51, 6, -85], [-54.9, 6, -85], [-54.9, 6, -93.5], [-59, 6, -93.5], [-59, 9, -80], [-66, 9, -80]]);
  box(-96, -90, 9, 10.3, -90, -88.6, SHELF); box(-76, -73, 9, 11.4, -97, -94, SHELF);

  // ---------- Spire: a thin tower, decks at 8 and 16, the crown at 26 ----------
  deck(20, 44, -130, -104, 8, SPIRE);
  deck(18, 46, -112, -84, 16, SPIRE);
  for (const [x, z] of [[21.5, -128.5], [42.5, -128.5], [20, -86], [44, -86]]) leg(x, z, z < -100 ? 8 : 16);
  box(30.5, 33.5, 0, 7, -99.5, -96.5, SPIRE); box(30.5, 33.5, 8, 15, -99.5, -96.5, SPIRE); box(30.5, 33.5, 16, 25, -99.5, -96.5, SPIRE);
  stair([4, 0, -124], [20, 8, -124], 7, SPIRE);
  deck(44, 49, -122, -112, 8, SPIRE); stair([44, 8, -115.25], [26, 16, -115.25], 6.5, SPIRE); deck(19, 26, -119, -112, 16, SPIRE); // a landing at each end
  ways.push([[2, 0, -124], [22, 8, -124], [42, 8, -121], [46.5, 8, -120], [46.5, 8, -115], [23, 16, -115], [23, 16, -108]]);
  // N2 crown: stair from the 16 deck, pad from the 8 deck
  deck(26, 38, -104, -92, 26, SPIRE);
  stair([41, 16, -87], [41, 26, -100], 6, SPIRE);
  deck(38, 45, -107, -100, 26, SPIRE);
  ways.push([[40, 16, -85.5], [40, 26, -102], [35, 26, -101]]);
  pad([30, 8, -126], [30, 26, -101], 3);
  box(26, 27, 26, 27.2, -100, -92, SPIRE); box(30, 38, 26, 27.05, -92.8, -92, SPIRE);

  // ---------- Ridge: broken stepped rock across the middle ----------
  for (const [x0, x1, z0, z1, h] of [
    [-90, -80, -50, -40, 3], [-82, -72, -46, -34, 5], [-72, -62, -42, -32, 7], [-66, -56, -32, -22, 6], [-56, -46, -28, -16, 4], [-46, -38, -22, -14, 3],
    [-24, -16, -2, 8, 4], [-16, -6, 2, 14, 7], [-6, 2, 8, 18, 5], [-2, 8, 18, 28, 3], [10, 20, 20, 32, 6], [20, 30, 26, 36, 4],
  ]) box(x0, x1, 0, h, z0, z1, RIDGE);

  // ---------- Raft: a small deck hung over the middle ----------
  deck(-20, 0, -44, -26, 12, RAFT);
  box(-1.5, 0, 0, 11, -44, -42.5, RAFT); box(-20, -18.5, 0, 11, -27.5, -26, RAFT);
  pad([10, 0, -18], [-6, 12, -31], 3);

  // ---------- Yard: crates and the crane ----------
  deck(-72, -60, 62, 74, 10, YARD);
  leg(-70.5, 72.5, 10, 2); leg(-61.5, 63.5, 10, 2);
  pad([-50, 0, 82], [-64, 10, 71], 4);
  // N4 cab, 18: stair from the crane deck, pad from the ground
  deck(-74, -64, 78, 90, 18, YARD);
  leg(-69, 84, 18, 3);
  deck(-60, -57, 73, 74, 10, YARD); stair([-60.5, 10, 74], [-60.5, 18, 87], 7, YARD); deck(-64, -57, 87, 94, 18, YARD); deck(-74, -64, 90, 94, 18, YARD);
  ways.push([[-62, 10, 71], [-61, 18, 90], [-68, 18, 90]]);
  pad([-94, 0, 96], [-71, 18, 86], 3);
  box(-74, -73.2, 18, 19.2, 80, 90, YARD); box(-72, -66, 18, 19.1, 78, 78.8, YARD);

  // ---------- Ziggurat: fifteen steps to 12, broad on the west and steep on the east ----------
  for (let i = 0; i < 15; i++) {
    const k = i / 14, at = (a, b) => a + (b - a) * k;
    box(at(82, 100), at(146, 134), 0, 0.8 * (i + 1), at(30, 46), at(88, 74), ZIG);
  }
  ways.push([[76, 0, 56], [101, 12, 56], [106, 12, 56]]); // up the west face
  // N3 Shrine, 17: a stair on its west side and one on its north
  deck(116, 128, 52, 64, 17, ZIG);
  box(125, 127, 12, 16, 61, 63, ZIG);
  stair([106, 12, 58], [116, 17, 58], 6, ZIG);
  stair([107, 12, 49], [120, 17, 49], 6, ZIG); deck(120, 128, 45, 52, 17, ZIG);
  ways.push([[103, 12, 58], [106, 12, 58], [118, 17, 58]]);
  ways.push([[104.5, 12, 49], [123, 17, 49], [123, 17, 55]]);
  box(127.2, 128, 17, 18.2, 54, 62, ZIG); box(117, 123, 17, 18.05, 63.2, 64, ZIG);

  // ---------- Aqueduct: broken arches along the open east, and the Stump beyond ----------
  deck(129, 137, -56, 8, 12, ARCH);
  for (const z of [-54, -34, -10, 6]) box(131, 135, 0, 11, z - 2, z + 2, ARCH);
  stair([98, 0, -54.5], [122, 12, -54.5], 7, ARCH); deck(122, 129, -59, -51, 12, ARCH); deck(129, 137, -59, -56, 12, ARCH);
  ways.push([[95, 0, -54.5], [131, 12, -54.5], [133, 12, -46]]);
  ways.push([[133, 12, -46], [133, 12, -21], [133, 12, 8]]);
  // N5 the pink tower: a wide deck at 14 (walkway from the Aqueduct, pad from the ground), then four
  // wide flights round the outside that spiral up to a top deck at 26, as high as the Spire's crown
  deck(146, 172, -34, -8, 14, ARCH);
  box(155, 163, 0, 13, -25, -17, ARCH);
  box(157, 161, 14, 25, -23, -19, ARCH);
  pad([162, 0, 10], [160, 14, -16], 8); // high enough to clear the first flight
  stair([152, 14, -11], [166, 17, -11], 6, ARCH); deck(166, 172, -14, -8, 17, ARCH);
  stair([169, 17, -14], [169, 20, -28], 6, ARCH); deck(166, 172, -34, -28, 20, ARCH);
  stair([166, 20, -31], [152, 23, -31], 6, ARCH); deck(146, 152, -34, -28, 23, ARCH);
  stair([149, 23, -28], [149, 26, -14], 6, ARCH); deck(152, 166, -29, -13, 26, ARCH);
  ways.push([[146, 14, -21], [149, 14, -11], [152, 14, -11], [166, 17, -11], [169, 17, -11], [169, 20, -28], [169, 20, -31],
    [166, 20, -31], [152, 23, -31], [149, 23, -31], [149, 23, -28], [149, 26, -15.75], [156, 26, -15.75], [159, 26, -21]]);
  // the grav lift in the middle of the map: straight to the top of the pink tower
  pad([8, 0, -8], [155, 26, -21], 4);
  box(171.2, 172, 14, 15.2, -28, -14, ARCH); box(152, 160, 14, 15.05, -34, -33.2, ARCH);
  box(165.2, 166, 26, 27.2, -29, -13, ARCH); box(154, 163, 26, 27.05, -29, -28.2, ARCH); // the east one stops whoever the lift threw

  // ---------- high walkways: one loop (Dam, Shelf, Spire, Aqueduct, Ziggurat, Crane, Dam) and a chord ----------
  road(SHELF, [-146, 14, -80], [-120, 11, -80], [-104, 9, -80]);
  road(SHELF, [-62, 9, -98], [-20, 13, -98], [18, 16, -98]);
  road(SPIRE, [46, 16, -98], [96, 14, -98], [96, 12, -46], [129, 12, -46]);
  road(ARCH, [133, 12, 8], [133, 12, 18], [104, 12, 18], [104, 12, 46]);
  road(ZIG, [100, 12, 66], [82, 12, 66], [40, 11, 66], [40, 11, 92], [-30, 10, 92], [-30, 10, 68], [-60, 10, 68]);
  road(YARD, [-72, 10, 68], [-112, 12, 68], [-112, 14, 40], [-146, 14, 40]);
  road(SPIRE, [30, 16, -84], [30, 12, -35], [0, 12, -35]);
  road(RAFT, [-10, 12, -26], [-10, 12, 8], [-48, 11, 8], [-48, 10, 50], [-66, 10, 50], [-66, 10, 62]);
  road(ARCH, [146, 14, -21], [137, 12, -21]);
  // across the platforms the walkways meet at
  ways.push([[-104, 9, -80], [-80, 9, -84], [-62, 9, -98]], [[18, 16, -98], [26, 16, -98], [30, 16, -84]], [[18, 16, -98], [28, 16, -103], [46, 16, -98]],
    [[0, 12, -35], [-10, 12, -26]], [[104, 12, 46], [103, 12, 58], [100, 12, 66]], [[-60, 10, 68], [-72, 10, 68]], [[-66, 10, 62], [-66, 10, 68]]);
  for (const [x, z, top] of [[-120, -80, 11], [-20, -98, 13], [96, -46, 12], [133, 18, 12], [104, 18, 12], [40, 66, 11], [40, 92, 11], [-30, 92, 10], [-30, 68, 10],
    [-112, 68, 12], [-112, 40, 14], [30, -35, 12], [-10, 8, 12], [-48, 8, 11], [-48, 50, 10]]) leg(x, z, top);

  // ---------- pickups and spawns ----------
  hp(100, 22, 16, -90); hp(100, -15, 12, -39); hp(100, -148, 14, -40); hp(100, 133, 0, -22);
  for (const p of [[-130, 0, 10], [-70, 0, -60], [10, 0, -110], [-30, 0, -10], [-40, 0, 60], [90, 0, 20], [150, 0, 40]]) hp(50, ...p);
  gun('gravity', -8, 12, -30); gun('gravity', -83, 9, -88);
  gun('grenade', 110, 12, 70); gun('grenade', -40, 0, 100);
  gun('shotgun', -90, 0, 40); gun('shotgun', 32, 0, -108); gun('shotgun', -140, 0, -50);
  // the two snipers: the top of the Gatehouse and the top of the Spire (the crown)
  for (const p of [[-150, 22, -106], [32, 26, -98]]) items.push({ p, gun: 'sniper', wait: 45000 });
  for (const p of [[-138, 0, 30], [-138, 0, -40], [-100, 0, -45], [-83, 9, -92], [0, 0, -105], [55, 0, -125], [-35, 0, -60], [20, 0, -5], [-95, 0, 20], [-25, 0, 100],
    [-90, 0, 115], [60, 0, 100], [70, 0, 45], [160, 0, 60], [120, 0, 95], [100, 0, -30], [160, 0, -45], [60, 0, -60]]) spawn(...p);

  // ---------- cover: crates and walls of many heights, never on a route, a spawn or a pickup ----------
  let seed = 20261231;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const grounds = boxes.filter((b) => b.max[1] === 0);
  const near = (x, z, hw, hd, x1, z1, m) => Math.abs(x1 - x) < hw + m && Math.abs(z1 - z) < hd + m;
  const clear = (x, z, w, d, h) => {
    const hw = w / 2, hd = d / 2;
    if (![[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].every(([i, j]) => grounds.some((g) => x + i >= g.min[0] && x + i <= g.max[0] && z + j >= g.min[2] && z + j <= g.max[2]))) return false;
    if (boxes.some((b) => b.max[1] > 0 && b.min[1] < h + 2 && x + hw + 2 > b.min[0] && x - hw - 2 < b.max[0] && z + hd + 2 > b.min[2] && z - hd - 2 < b.max[2])) return false;
    if ([...spawns, ...items.map((i) => i.p), ...pads.flatMap((p) => [p.p, p.to])].some((p) => p[1] < h + 1 && near(x, z, hw, hd, p[0], p[2], 3))) return false;
    return !ways.some((way) => way.slice(1).some((b, i) => {
      const a = way[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2])) || 1;
      for (let k = 0; k <= n; k++) if (a[1] + (b[1] - a[1]) * k / n < h + 2 && near(x, z, hw, hd, a[0] + (b[0] - a[0]) * k / n, a[2] + (b[2] - a[2]) * k / n, 2)) return true;
      return false;
    }));
  };
  // w, h, d of each kind of cover
  const CRATE = [2.4, 1.3, 2.4], STACK = [2.2, 2.4, 2.2], WALL = [7, 1.4, 1], BLOCK = [3.4, 3.2, 3.4], BOXCAR = [7, 3, 2.6], PILLAR = [2, 4.5, 2], SLAB = [1, 2, 6];
  const scatter = (x0, x1, z0, z1, n, c, kinds) => {
    for (let done = 0, tries = 0; done < n && tries < n * 40; tries++) {
      let [w, h, d] = kinds[Math.floor(rand() * kinds.length)];
      if (rand() < 0.5) [w, d] = [d, w];
      const x = Math.round(x0 + rand() * (x1 - x0)), z = Math.round(z0 + rand() * (z1 - z0));
      if (!clear(x, z, w, d, h)) continue;
      box(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, c); done++;
    }
  };
  scatter(-108, -20, 20, 118, 46, YARD, [CRATE, CRATE, STACK, BOXCAR, PILLAR]); // the Yard
  scatter(-40, 75, 30, 115, 34, ARCH, [WALL, CRATE, STACK, BLOCK]); // south middle
  scatter(-40, 90, -92, -45, 30, SPIRE, [SLAB, WALL, CRATE, PILLAR]); // north middle
  scatter(-140, -45, -55, 25, 26, DAM, [CRATE, STACK, WALL, SLAB]); // below the Dam
  scatter(35, 125, -40, 25, 20, ZIG, [BLOCK, CRATE, SLAB]); // middle east
  scatter(115, 170, -50, 105, 18, GREY, [PILLAR, CRATE, WALL]); // the open edge
  // the crane: mast and jib over the Yard
  box(-90, -87, 0, 30, 56, 59, YARD); box(-90, -56, 30, 31, 56.5, 58.5, YARD); box(-58, -57, 24, 30, 57, 58, GREY);
  // low cover on one side of some walkways
  for (const [x, y, z] of [[-42, 13, -94.2], [-5, 14, -101.8], [70, 15, -101.8], [92.2, 13, -72], [107.8, 12, 30], [60, 11, 69.8], [5, 11, 95.8], [-46, 10, 64.2],
    [-108.2, 12, 55], [33.8, 14, -60], [-51.8, 11, 30], [134.8, 12, -38]]) {
    const top = Math.max(...boxes.filter((b) => x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2] && b.max[1] <= y + 2).map((b) => b.max[1]));
    if (top > 8) box(x - 0.7, x + 0.7, top, top + 1.15, z - 0.7, z + 0.7, GREY);
  }

  return { id: 'sunder', name: 'Sunder', about: 'A broken site, huge and lopsided. Long sight lines and no two places alike.', sky: 0x070a18, fill: 10, boxes, pads, items, spawns, ways, scenery: scenery() };
}
