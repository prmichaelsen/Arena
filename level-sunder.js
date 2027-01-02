// Sunder: a broken Forerunner site, large and nowhere alike. Layout and reasons:
// agent/design/design.arena-sunder-level~530a54d9.md. x is east, z is south, metres.
// `ways` are walkable routes (lists of [x, y, z]); the tests walk each one both ways.
import { scenery, AT, NEST } from './sunder-scenery.js';
import { craneBoxes, craneBraces, craneLadder } from './public/crane-plan.js';
import { sunderCrates } from './sunder-crates.js';
import { sunderBelts, onBelt, RUNOUTS, STOP } from './sunder-belts.js';

export function sunder(rules) {
  const boxes = [], pads = [], items = [], spawns = [], ways = [], belts = [];
  const DAM = 0xff5a3c, SHELF = 0x9fb4e8, SPIRE = 0x9b6bff, RIDGE = 0x00a8bb, RAFT = 0x00e5ff,
    YARD = 0x7cff4f, ZIG = 0xffc23f, ARCH = 0xff2bd6, GREY = 0x55617c, GROUND = 0x2f4468;
  // Each area keeps its own shape and is moved as one piece (AT, in sunder-scenery.js): at() says which
  // area the lines after it belong to, and their x and z are that area's own. 'open' is the map's.
  let o = AT.open;
  const at = (k) => { o = AT[k]; };
  const move = ([x, y, z]) => [x + o[0], y, z + o[1]];
  const way = (...pts) => ways.push(pts.map(move));
  // box by its edges: x0..x1, bottom..top, z0..z1
  const box = (x0, x1, y0, y1, z0, z1, c) => boxes.push({ min: [x0 + o[0], y0, z0 + o[1]], max: [x1 + o[0], y1, z1 + o[1]], c });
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
    for (const [x, y, z] of pts.slice(1, -1)) { deck(x - W / 2, x + W / 2, z - W / 2, z + W / 2, y, c); leg(x, z, y); }
  };
  // A jump pad from one place to another, rising `clear` metres above the higher one. `aimed`: it throws everyone to `to`
  // from wherever on it they step; without that they land as far off `to` as they stood off the pad's middle.
  const pad = (from, to, clear, aimed) => {
    const g = rules.gravity, up = Math.sqrt(2 * g * (Math.max(from[1], to[1]) + clear - from[1]));
    const t = (up + Math.sqrt(up * up - 2 * g * (to[1] - from[1]))) / g;
    pads.push({ p: move(from), v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t], to: move(to) });
    if (aimed) { const end = move(to); pads.at(-1).aim = [end[0], end[2], t]; } // see thrown() in public/shared.js
  };
  const hp = (n, ...p) => items.push({ p: move(p), hp: n, wait: n > 50 ? 30000 : 15000 });
  const gun = (k, ...p) => items.push({ p: move(p), gun: k, wait: 20000 });
  const spawn = (...p) => spawns.push(move(p));

  // ---------- ground: an irregular outline; space beyond it, east and south-east ----------
  for (const [x0, x1, z0, z1] of [[-120, -30, -90, 65], [-30, 60, -110, 90], [60, 130, -55, 85], [-80, -30, 65, 90]])
    box(x0, x1, -1, 0, z0, z1, GROUND);

  // ---------- Dam: a tall wall along the west, a ledge on it at 14, the Gatehouse at its north end ----------
  at('dam');
  // the wall with its buttresses and pillars looks industrial (`works`, public/works.js); everything round it has the level's own look
  const works = (...b) => { box(...b); boxes.at(-1).works = true; };
  works(-160, -154, 0, 26, -76, 58, DAM);
  deck(-154, -146, -76, 56, 14, DAM);
  for (const z of [-60, -30, 0, 30]) works(-154, -152, 0, 13, z - 1.5, z + 1.5, DAM); // buttresses
  // pillars through the wall, uneven and taller than it; above the ledge they stand out 1.2 m into it
  for (const [z, half, top] of [[-68, 1.5, 31], [-46, 1, 29], [-30, 2, 33], [-12, 1, 28.5], [14, 1.5, 31], [30, 2, 34], [52, 1.2, 29.5]]) works(-155, -152.8, 0, top, z - half, z + half, 0x8e98b0);
  // tanks and a stack on top of it, out of reach; the scenery draws them
  for (const [z, r, top] of [[-58, 2.6, 33], [-21, 2.8, 36], [41, 2.4, 32], [4, 1.1, 48]]) { box(-157 - r, -157 + r, 26, top, z - r, z + r, DAM); boxes.at(-1).bare = true; }
  // the two pipes along its top, and the ones on its face where the Gatehouse's stair passes them
  for (const [x0, x1, y0, y1, z0, z1] of [[-155.25, -154.35, 26.5, 27.45, -75, 57], [-156.05, -155.15, 27.95, 28.85, -75, 57], [-154, -153.3, 21.1, 21.9, -75.5, -62], [-154, -153.45, 20.15, 20.65, -75.5, -62]]) { box(x0, x1, y0, y1, z0, z1, DAM); Object.assign(boxes.at(-1), { bare: true, slim: true }); }
  stair([-142.5, 0, 16], [-142.5, 14, -14], 7, DAM); deck(-146, -138, -21, -14, 14, DAM); // ground to ledge, with a landing
  way([-142.5, 0, 19], [-142.5, 14, -17], [-150, 14, -17]);
  at('damS'); pad([-128, 0, 58], [-150, 14, 54], 3);
  at('dam'); way([-148, 14, 30], [-148, 14, -54], [-148, 14, -58]); // along the ledge
  // N1 Gatehouse, 22: stair from the ledge, pad from the ground
  at('gate');
  deck(-160, -142, -112, -98, 22, DAM);
  stair([-151, 14, -83], [-151, 22, -98], 6, DAM);
  way([-148, 14, -80], [-152, 14, -82], [-152, 22, -97], [-152, 22, -104]);
  pad([-143, 0, -86], [-146, 22, -104], 6); // from the south, between the ledge's stair and the crow's nest
  box(-160, -152, 22, 23.2, -112, -111.2, DAM);
  for (const [x, z] of [[-157, -109], [-145, -109]]) leg(x, z, 22, 3);

  // The crow's nest (NEST, in sunder-scenery.js): a covered passage, wide at its mouth, out of the Gatehouse's south-east corner, diagonally
  // over the map, to a bunker with one long low window. Boxes cannot lie at an angle, so it is made of rows of small ones,
  // `bare` so that they are not drawn; the scenery draws its smooth walls over them.
  at('open');
  {
    const N = NEST, cm = (v) => Math.round(v * 100) / 100, F = N.floor(N.end);
    const bare = (x0, x1, y0, y1, z0, z1) => boxes.push({ min: [x0, y0, z0].map(cm), max: [x1, y1, z1].map(cm), c: DAM, bare: true });
    const half = (list, s) => { const i = list.findIndex((p, k) => k && s <= p[0]), [a, b] = [list[i - 1], list[i]]; return i < 0 ? -1 : a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0] || 1); };
    const inside = (list, s, t) => s >= N.start && Math.abs(t) < half(list, s);
    // rows `size` deep of cells for which `is(s, t)` says the same thing (not null), cut every `long` metres
    const rows = (size, long, is, make) => {
      const [x0, , z0] = N.corner, lo = -5, hi = 23;
      for (let z = z0 + lo; z < z0 + hi; z += size) {
        let from = 0, was = null;
        for (let x = x0 + lo; x <= x0 + hi; x += size) {
          const what = is(...N.from(x + size / 2, z + size / 2), x, z);
          if (what === was && (x - from < long - 0.01 || N.from(from, z)[0] > N.ramp)) continue; // the bunker's floor is level: whole rows
          if (was !== null) make(was, from, x, z, z + size, N.from((from + x) / 2, z + size / 2)[0]);
          from = x; was = what;
        }
      }
    };
    const deckHere = (x, z) => x < N.corner[0] && z < N.corner[2];
    rows(0.5, 0.5, (s, t, x, z) => (!deckHere(x, z) && (inside(N.outer, s, t) || (s < N.start && Math.max(-s, Math.abs(t)) < N.outer[0][1])) ? 1 : null), // and the floor in front of the funnel, back to the deck's edges
     
      (_, a, b, c, d, s) => bare(a, b, N.floor(s) - N.under, N.floor(s), c, d));
    rows(0.5, 1, (s, t) => (s >= 0 && inside(N.outer, s, t) ? 1 : null), (_, a, b, c, d, s) => bare(a, b, N.floor(s) + N.high(s), N.floor(s) + N.high(s) + N.roof, c, d));
    // the walls: cells of 0.25, and of 0.125 at the front, whose wall is too thin for the larger ones to fill
    const front = (x, z) => N.from((Math.floor(x * 4) + 0.5) / 4, (Math.floor(z * 4) + 0.5) / 4)[0] > N.end - 0.75;
    for (const size of [0.25, 0.125]) rows(size, 1, (s, t, x, z) => (front(x, z) !== (size < 0.25) || !inside(N.outer, s, t) || inside(N.inner, s, t) ? null : s > N.end - 0.5 && Math.abs(t) < N.window.half ? 2 : 1), (what, a, b, c, d, s) => {
      if (what === 1) return bare(a, b, N.floor(s) - 0.1, N.floor(s) + N.wall(s), c, d);
      bare(a, b, F, F + N.window.low, c, d); bare(a, b, F + N.window.top, F + N.high(N.end), c, d);
    });
    way([-107, 22, -82], N.at(N.start - 0.5, 0, 22), N.at(0, 0, 22), N.at(N.ramp, 0, F), N.at(N.end - 1.2, 0, F));
  }

  // ---------- Shelf: a hillside in three terraces ----------
  at('shelf');
  box(-122, -46, 0, 3, -110, -66, SHELF);
  box(-112, -54, 3, 6, -106, -73, SHELF);
  box(-104, -62, 6, 9, -100, -77, SHELF);
  stair([-90, 0, -56], [-90, 3, -66], 8, SHELF); stair([-36, 0, -90], [-46, 3, -90], 8, SHELF);
  stair([-82, 3, -70], [-72, 6, -70], 6, SHELF); deck(-72, -66, -73, -67, 6, SHELF); stair([-51, 3, -98], [-51, 6, -88], 6, SHELF); deck(-54, -48, -88, -82, 6, SHELF);
  // both flights off the first terrace have a twin coming up to the same landing from its other end
  stair([-56, 3, -70], [-66, 6, -70], 6, SHELF); stair([-51, 3, -72], [-51, 6, -82], 6, SHELF);
  stair([-111, 6, -88], [-104, 9, -88], 6, SHELF); stair([-59, 6, -91], [-59, 9, -83], 6, SHELF); deck(-62, -56, -83, -77, 9, SHELF);
  way([-90, 0, -53], [-90, 3, -68], [-85, 3, -71], [-73, 6, -71], [-73, 6, -75], [-108, 6, -75], [-111, 6, -88], [-101, 9, -88], [-101, 9, -81]);
  way([-33, 0, -90], [-47, 3, -90], [-47, 3, -100], [-51, 3, -100], [-51, 6, -85], [-54.9, 6, -85], [-54.9, 6, -93.5], [-59, 6, -93.5], [-59, 9, -80], [-66, 9, -80]);
  way([-47, 3, -90], [-47, 3, -69], [-55, 3, -69.5], [-69, 6, -70], [-73, 6, -75]); way([-47, 3, -69], [-51, 3, -70.5], [-51, 6, -85]); // the twins
  box(-96, -90, 9, 10.3, -90, -88.6, SHELF); box(-76, -73, 9, 11.4, -97, -94, SHELF);

  // ---------- Spire: a thin tower, decks at 8 and 16, the crown at 26 ----------
  at('spire');
  deck(20, 44, -130, -104, 8, SPIRE);
  deck(18, 46, -112, -84, 16, SPIRE);
  for (const [x, z] of [[21.5, -128.5], [42.5, -128.5], [20, -86], [44, -86]]) leg(x, z, z < -100 ? 8 : 16);
  box(30.5, 33.5, 0, 7, -99.5, -96.5, SPIRE); box(30.5, 33.5, 7, 15, -99.5, -96.5, SPIRE); box(30.5, 33.5, 16, 25, -99.5, -96.5, SPIRE);
  stair([4, 0, -124], [20, 8, -124], 7, SPIRE);
  // the feet of the two upper flights turn a corner: two wide steps facing the way people come running, a big
  // corner landing 1.5 m up, then the flight itself
  stair([41, 8, -124.25], [44, 9.5, -124.25], 11.5, SPIRE); deck(44, 51, -130, -112, 9.5, SPIRE);
  stair([44, 9.5, -115.25], [26, 16, -115.25], 6.5, SPIRE); deck(19, 26, -119, -112, 16, SPIRE);
  way([2, 0, -124], [22, 8, -124], [39, 8, -124], [47, 9.5, -124], [47, 9.5, -115], [23, 16, -115], [23, 16, -108]);
  // N2 crown: stair from the 16 deck, pad from the 8 deck
  deck(26, 38, -104, -92, 26, SPIRE);
  deck(35, 36, -84, -79, 16, SPIRE); stair([36, 16, -83], [38, 17.5, -83], 8, SPIRE); deck(38, 44, -87, -79, 17.5, SPIRE);
  stair([41, 17.5, -87], [41, 26, -100], 6, SPIRE);
  deck(38, 45, -107, -100, 26, SPIRE);
  way([30, 16, -85.5], [41, 17.5, -83], [41, 26, -102], [35, 26, -101]);
  way([45, 16, -98], [45, 16, -93], [35, 16, -93], [34, 16, -85.5]); // from the east walkway, under the flight
  pad([30, 8, -126], [30, 26, -101], 3);
  // rails up both sides of all three flights and round their landings' open edges. Each piece starts 0.8 m
  // (a body's width) before its step, so nobody backing down is ever within a step's height (STEP) of its top
  const RAIL = 1.1, T = 0.3;
  const railed = (a, b, wide) => {
    const k = a[0] !== b[0] ? 0 : 2, long = b[k] - a[k], s = Math.sign(long), n = Math.ceil((b[1] - a[1]) / 0.75), up = (b[1] - a[1]) / n;
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const p = a[k] + long * i / n - (i ? s * 0.8 : 0), q = a[k] + long * (i + 1) / n - (i < n - 1 ? s * 0.8 : 0);
      const mid = a[2 - k] + side * (wide / 2 - T / 2 - 0.02), y = a[1] + up * i, u = [Math.min(p, q), Math.max(p, q)], v = [mid - T / 2, mid + T / 2];
      box(...(k ? v : u), y, y + up + RAIL, ...(k ? u : v), SPIRE);
    }
  };
  railed([4, 0, -124], [20, 8, -124], 7); railed([44, 9.5, -115.25], [26, 16, -115.25], 6.5); railed([41, 17.5, -87], [41, 26, -100], 6);
  const edge = (x0, x1, z0, z1, y) => box(x0, x1, y, y + RAIL, z0, z1, SPIRE);
  // (these are a little thicker than the flights' rails, so nobody running along one catches on the end of the next)
  const TT = T + 0.06;
  box(41, 44, 8, 9.5 + RAIL, -130, -130 + T, SPIRE); edge(44, 51, -130, -130 + T, 9.5); edge(51 - T, 51, -130 + T, -112 - TT, 9.5); edge(44, 51, -112 - TT, -112, 9.5);
  box(36, 38, 16, 17.5 + RAIL, -79 - T, -79, SPIRE); edge(38, 44, -79 - T, -79, 17.5); edge(44 - TT, 44, -87, -79 - T, 17.5);
  edge(19, 26, -119, -119 + T, 16); edge(19, 19 + T, -119 + T, -112, 16);
  edge(38, 45, -107, -107 + T, 26); edge(38, 38 + T, -107 + T, -104, 26);
  box(30, 38, 26, 27.05, -92.8, -92, SPIRE);
  edge(26, 38, -104, -104 + T, 26); edge(26, 26 + T, -104 + T, -103, 26); // the back of the crown, up to the west walkway

  // ---------- Ridge: broken stepped rock across the middle ----------
  for (const [k, list] of [['ridgeW', [
    [-90, -80, -50, -40, 3], [-82, -72, -46, -34, 5], [-72, -62, -42, -32, 7], [-66, -56, -32, -22, 6], [-56, -46, -28, -16, 4], [-46, -38, -22, -14, 3],
  ]], ['ridgeE', [
    [-24, -16, -2, 8, 4], [-16, -6, 2, 14, 7], [-6, 2, 8, 18, 5], [-2, 8, 18, 28, 3], [10, 20, 20, 32, 6], [20, 30, 26, 36, 4],
  ]]]) { at(k); for (const [x0, x1, z0, z1, h] of list) box(x0, x1, 0, h, z0, z1, RIDGE); }

  // ---------- Raft: a small deck hung over the middle ----------
  at('raft');
  deck(-20, 0, -44, -26, 12, RAFT);
  box(-1.5, 0, 0, 11, -44, -42.5, RAFT); box(-20, -18.5, 0, 11, -27.5, -26, RAFT);
  pad([10, 0, -18], [-6, 12, -31], 3);

  // ---------- Yard: crates and the crane ----------
  at('yard');
  deck(-72, -60, 62, 74, 10, YARD);
  leg(-70.5, 72.5, 10, 2); leg(-61.5, 63.5, 10, 2);
  pad([-50, 0, 82], [-64, 10, 71], 4);
  // N4 cab, 18: stair from the crane deck, pad from the ground
  deck(-74, -64, 78, 90, 18, YARD);
  leg(-69, 84, 18, 3);
  deck(-60, -57, 73, 74, 10, YARD); stair([-60.5, 10, 74], [-60.5, 18, 87], 7, YARD); deck(-64, -57, 87, 94, 18, YARD); deck(-74, -64, 90, 94, 18, YARD);
  way([-62, 10, 71], [-61, 18, 90], [-68, 18, 90]);
  pad([-94, 0, 96], [-71, 18, 86], 3);
  box(-74, -73.2, 18, 19.2, 80, 90, YARD); box(-72, -66, 18, 19.1, 78, 78.8, YARD);

  // ---------- Ziggurat: fifteen steps to 12, broad on the west and steep on the east ----------
  at('zig');
  for (let i = 0; i < 15; i++) {
    const k = i / 14, at = (a, b) => a + (b - a) * k;
    box(at(82, 100), at(146, 134), 0, 0.8 * (i + 1), at(30, 46), at(88, 74), ZIG);
  }
  way([76, 0, 56], [101, 12, 56], [106, 12, 56]); // up the west face
  // N3 Shrine, 17: a stair on its west side and one on its north
  deck(116, 128, 52, 64, 17, ZIG);
  box(125, 127, 12, 16, 61, 63, ZIG);
  stair([106, 12, 58], [116, 17, 58], 6, ZIG);
  stair([107, 12, 49], [120, 17, 49], 6, ZIG); deck(120, 128, 45, 52, 17, ZIG);
  way([103, 12, 58], [106, 12, 58], [118, 17, 58]);
  way([104.5, 12, 49], [123, 17, 49], [123, 17, 55]);
  box(127.2, 128, 17, 18.2, 54, 62, ZIG); box(117, 123, 17, 18.05, 63.2, 64, ZIG);

  // ---------- Aqueduct: broken arches along the open east, and the Stump beyond ----------
  at('arch');
  deck(129, 137, -56, 8, 12, ARCH);
  for (const z of [-54, -34, -10, 6]) box(131, 135, 0, 11, z - 2, z + 2, ARCH);
  stair([98, 0, -54.5], [122, 12, -54.5], 7, ARCH); deck(122, 129, -59, -51, 12, ARCH); deck(129, 137, -59, -56, 12, ARCH);
  way([95, 0, -54.5], [131, 12, -54.5], [133, 12, -46]);
  way([133, 12, -46], [133, 12, -21], [133, 12, 8]);
  // N5 the pink tower: a wide deck at 14 (walkway from the Aqueduct, pad from the ground), then three
  // wide flights round the outside (south, east, north) up to a top deck at 26, as high as the Spire's crown.
  // They come out on its north side, on the right of someone up there facing the map; the front stays open
  deck(146, 172, -34, -8, 14, ARCH);
  box(155, 163, 0, 13, -25, -17, ARCH);
  box(157, 161, 14, 25, -23, -19, ARCH);
  pad([162, 0, 10], [160, 14, -16], 8); // high enough to clear the first flight
  stair([152, 14, -11], [166, 18, -11], 6, ARCH); deck(166, 172, -14, -8, 18, ARCH);
  stair([169, 18, -14], [169, 21, -28], 6, ARCH); deck(166, 172, -34, -28, 21, ARCH); // no higher: the upper walkway passes over it
  stair([166, 21, -31], [156, 26, -31], 6, ARCH); deck(142, 156, -34, -28, 26, ARCH); deck(142, 166, -28, -13, 26, ARCH); // its front reaches out far enough to catch a lift rider who pulls back, and to bring him in over the wall there
  // a wall along the outer edge of every flight and landing, 1.5 m above whatever step it stands on;
  // the inner side is open to the decks
  const wall = (x0, x1, z0, z1, floor) => box(x0, x1, floor, floor + 1.5, z0, z1, ARCH);
  for (let i = 0; i < 6; i++) wall(152 + 14 * i / 6, 152 + 14 * (i + 1) / 6, -8.5, -8, 14 + 4 * (i + 1) / 6);
  for (let i = 0; i < 4; i++) wall(171.5, 172, -17.5 - 3.5 * i, -14 - 3.5 * i, 18.75 + 0.75 * i);
  for (let i = 0; i < 7; i++) wall(166 - 10 * (i + 1) / 7, 166 - 10 * i / 7, -34, -33.5, 21 + 5 * (i + 1) / 7);
  wall(166, 172, -8.5, -8, 18); wall(171.5, 172, -14, -8.5, 18);
  wall(171.5, 172, -34, -28, 21); wall(166, 171.5, -34, -33.5, 21);
  wall(142, 156, -34, -33.5, 26); // round the landing at the top
  way([146, 14, -21], [149, 14, -11], [152, 14, -11], [166, 18, -11], [169, 18, -11], [169, 21, -28], [169, 21, -31],
    [166, 21, -31], [156, 26, -31], [154, 26, -31], [154, 26, -26], [159, 26, -21]);
  // the grav lift in the middle of the map: straight to the top of the pink tower
  at('open'); pad([4, 0, -2], [113, 26, -11], 4, true); Object.assign(pads.at(-1), { colour: ARCH, path: 0x9a1fff }); // pink, with its flight drawn in purple light
  // and its twin, the same throw west: to the top of the orange corner (the Gatehouse), by the sniper. The ledge along
  // the corner's north side catches riders who push hard to the right all the way, who would leave the map without it.
  // It stands 4 m from the Shelf's wall: any closer, and whoever steps on its north side is thrown into that. And it rises
  // high enough to come down over the crow's nest, which a flatter throw grazes just before the landing
  pad([-10, 0, -38], [-113, 22, -84], 11, true); Object.assign(pads.at(-1), { colour: 0xff8a1f, path: 0xff6a00 });
  deck(-120, -102, -94, -90, 22, DAM);
  // the back corner: a rail along the whole west and north edges, so nobody by the sniper runs off into space
  box(-120, -119.7, 22, 23.1, -94, -76, DAM); box(-119.7, -102, 22, 23.1, -94, -93.7, DAM);
  box(-102.3, -102, 22, 23.1, -93.7, -89, DAM); // and round its east end, up to the walkway
  at('arch');
  box(171.2, 172, 14, 15.2, -28, -14, ARCH); box(152, 160, 14, 15.05, -34, -33.2, ARCH);
  box(165.2, 166, 26, 27.2, -28, -26, ARCH); box(165.2, 166, 26, 27.2, -16, -13, ARCH); box(157, 165.2, 26, 27.05, -28, -27.2, ARCH); // the east one stops whoever the lift threw
  // a low wall along the front, for the sniper: shot over standing (from 1.6), and at 1.12 m just higher than what shots meet of someone
  // crouched (1 m, and 0.1 to spare). Their head would show over it (it reaches 1.19): `cover` has them keep it down within 3 m of the wall (tuck() in public/head.js). 1 m or less is walked over. It stands 6 m further out than the deck used to end: any closer and a lift rider who pulls back meets it
  const low = (x0, x1, z0, z1) => { box(x0, x1, 26, 27.12, z0, z1, ARCH); boxes.at(-1).cover = true; };
  // 0.15 m thick, on the outer side: right up against it you can shoot down as steeply as 40 degrees (it was half a metre thick and 1.3 m high, and 18)
  low(142, 142.15, -33.5, -13); low(142.15, 148, -13.15, -13); // and round the south corner

  // ---------- high walkways: one loop (Dam, Shelf, Spire, Aqueduct, Ziggurat, Crane, Dam) and a chord ----------
  at('open');
  road(SHELF, [-106, 14, -56], [-70, 9, -56]);
  road(SHELF, [-28, 9, -74], [10, 16, -74]);
  road(SPIRE, [38, 16, -74], [58, 14, -74], [58, 12, -36], [87, 12, -36]);
  road(ARCH, [91, 12, 18], [91, 12, 28], [68, 12, 28], [68, 12, 40]);
  road(ZIG, [64, 12, 60], [46, 12, 60], [10, 11, 60], [10, 11, 78], [-12, 10, 78], [-12, 10, 44], [-30, 10, 44]);
  road(YARD, [-42, 10, 44], [-78, 12, 44], [-78, 14, 22], [-106, 14, 22]);
  road(SPIRE, [22, 16, -60], [22, 12, -29], [0, 12, -29]);
  road(RAFT, [-10, 12, -20], [-10, 12, 0], [-36, 11, 0], [-36, 10, 38]);
  road(ARCH, [104, 14, -11], [95, 12, -11]);
  // across the platforms the walkways meet at
  way([-70, 9, -56], [-46, 9, -60], [-28, 9, -74]); way([10, 16, -74], [18, 16, -74], [22, 16, -60]); way([10, 16, -74], [20, 16, -79], [38, 16, -74]);
  way([0, 12, -29], [-10, 12, -20]); way([68, 12, 40], [67, 12, 52], [64, 12, 60]); way([-30, 10, 44], [-42, 10, 44]); way([-36, 10, 38], [-36, 10, 44]);

  // ---------- the upper level: a second network at 23, joining the high nests ----------
  at('open');
  {
    // junctions, then the places where it meets a nest (at the nest's own height, at its edge)
    const P = {
      n1: [-56, 23, -84], n2: [-18, 23, -84], n3: [-18, 23, -74], n4: [74, 23, -79], n5: [74, 23, -48], n6: [140, 23, -48], n7: [74, 23, 20],
      n8: [140, 23, -11], n9: [86, 23, 20], n10: [40, 23, 20], n11: [40, 23, 66], n12: [-6, 23, 66], n13: [-56, 23, 20],
      gate: [-102, 22, -84], crownW: [18, 26, -74], crownE: [37, 26, -79], tower: [124, 26, -11], shrine: [86, 17, 39], cab: [-27, 18, 66],
    };
    const colour = { n1: DAM, n2: SHELF, n3: SPIRE, n4: SPIRE, n5: SPIRE, n6: ARCH, n7: ARCH, n8: ARCH, n9: ZIG, n10: ZIG, n11: ZIG, n12: YARD, n13: RAFT };
    for (const [a, b] of [['gate', 'n1'], ['n1', 'n2'], ['n2', 'n3'], ['n3', 'crownW'], ['crownE', 'n4'], ['n4', 'n5'], ['n5', 'n6'], ['n6', 'n8'],
      ['n8', 'tower'], ['n5', 'n7'], ['n9', 'n7'], ['n9', 'shrine'], ['n7', 'n10'], ['n10', 'n11'], ['n11', 'n12'], ['n12', 'cab'], ['n10', 'n13'], ['n13', 'n1']]) {
      const p = [...P[a]], q = [...P[b]], k = p[0] !== q[0] ? 0 : 2, s = Math.sign(q[k] - p[k]);
      if (a in colour) p[k] += s * W / 2;
      if (b in colour) q[k] -= s * W / 2;
      if ((q[k] - p[k]) * s > 0) run(p, q, W, colour[a] ?? colour[b], 0.5);
    }
    for (const [n, c] of Object.entries(colour)) { const [x, y, z] = P[n]; deck(x - W / 2, x + W / 2, z - W / 2, z + W / 2, y, c); }
    // a pillar under a junction, only where it would stand in nothing's way
    for (const n in colour) {
      const [x, y, z] = P[n], m = 2.5;
      const hit = boxes.some((b) => b.max[1] > 0 && b.min[1] < y - 1 && x + m > b.min[0] && x - m < b.max[0] && z + m > b.min[2] && z - m < b.max[2]);
      if (!hit && ['n1', 'n4', 'n6', 'n10', 'n12'].includes(n)) leg(x, z, y);
    }
    const route = (...names) => ways.push(names.map((n) => (typeof n === 'string' ? P[n] : n)));
    route([-112, 22, -82], 'gate', 'n1', 'n2', 'n3', 'crownW', [24, 26, -70], [27, 26, -77]);
    route([32, 26, -78], 'crownE', 'n4', 'n5', 'n6', 'n8', 'tower', [117, 26, -11]);
    route('n5', 'n7', 'n9', 'shrine', [87, 17, 43], [87, 17, 49]);
    route('n9', 'n7', 'n10', 'n11', 'n12', 'cab', [-31, 18, 66]);
    route('n10', 'n13', 'n1');
  }
  // two pads from the ground up to the crossing
  pad([20, 0, 2], [20, 23, 18], 4); pad([-44, 0, -20], [-54, 23, -20], 4);

  // ---------- pickups and spawns ----------
  at('spire'); hp(100, 22, 16, -90);
  at('raft'); hp(100, -15, 12, -39); gun('gravity', -8, 12, -30);
  at('dam'); hp(100, -148, 14, -30);
  at('arch'); hp(100, 133, 0, -22);
  at('shelf'); gun('gravity', -83, 9, -88); spawn(-83, 9, -92);
  at('zig'); gun('grenade', 110, 12, 70);
  // the three snipers: the tops of the Gatehouse, the Spire (the crown) and the pink tower
  const sniper = (...p) => items.push({ p: move(p), gun: 'sniper', wait: 90000 });
  at('gate'); sniper(-150, 22, -106);
  at('spire'); sniper(32, 26, -98);
  at('arch'); sniper(159, 26, -21);
  at('open');
  for (const p of [[-92, 0, 6], [-44, 0, -40], [2, 0, -86], [-20, 0, -14], [-18, 0, 36], [44, 0, 10], [118, 0, 36]]) hp(50, ...p);
  gun('grenade', -5, 0, 70);
  gun('shotgun', -60, 0, 20); gun('shotgun', 24, 0, -84); gun('shotgun', -100, 0, -38);
  items.push({ p: move([-60, 0, 13]), power: 'speed', wait: 30000 }); // a few steps from the Yard's shotgun, for the two together
  at('zig'); items.push({ p: move([122, 17, 58]), power: 'jetpack', wait: 30000 }); at('open'); // the top of the orange pyramid
  at('yard'); items.push({ p: move([-69, 18, 84]), power: 'haste', wait: 30000 }); at('open'); // Overdrive, on the crane cab
  for (const p of [[-92, 0, 22], [-92, 0, -36], [-86, 0, -14], [-4, 0, -80], [44, 0, -94], [-40, 0, -20], [14, 0, -8], [-74, 0, 12], [-20, 0, 80],
    [-60, 0, 80], [36, 0, 80], [34, 0, 16], [118, 0, 15.5], [128, 0, 83.5], [62, 0, -20], [118, 0, -40], [40, 0, -44]]) spawn(...p);

  // ---------- cover: crates and walls of many heights, never on a route, a spawn or a pickup ----------
  let seed = 20261231;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const grounds = boxes.filter((b) => b.max[1] === 0);
  const near = (x, z, hw, hd, x1, z1, m) => Math.abs(x1 - x) < hw + m && Math.abs(z1 - z) < hd + m;
  const clear = (x, z, w, d, h) => {
    const hw = w / 2, hd = d / 2;
    if (onBelt(belts, { min: [x - hw, 0, z - hd], max: [x + hw, h, z + hd] }, 1.5) || (belts.length && onBelt(RUNOUTS, { min: [x - hw, 0, z - hd], max: [x + hw, h, z + hd] }, 0.5))) return false;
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
  const covers = boxes.length;
  scatter(-75, -5, 6, 88, 24, YARD, [CRATE, CRATE, STACK, BOXCAR, PILLAR]); // the Yard
  scatter(-5, 40, 30, 88, 14, ARCH, [WALL, CRATE, STACK, BLOCK]); // south middle
  scatter(-10, 55, -50, -5, 14, SPIRE, [SLAB, WALL, CRATE, PILLAR]); // north middle
  scatter(-100, -60, -28, 20, 12, DAM, [CRATE, STACK, WALL, SLAB]); // below the Dam
  scatter(20, 80, -30, 25, 12, ZIG, [BLOCK, CRATE, SLAB]); // middle east
  scatter(85, 128, -50, 78, 10, GREY, [PILLAR, CRATE, WALL]); // the open edge
  // the crane over the Yard, with a container on its hook (public/crane-plan.js)
  at('yard'); const crane = move([-88.5, 0, 57.5]); boxes.push(...craneBoxes(crane, YARD));
  // Conveyor belts: two lanes across the map, in sunder-belts.js. The scattered cover was placed without knowing of them (or
  // all of it would have moved): what stands in their way goes, and so do two pillars, under walkways that hold without them
  belts.push(...sunderBelts(grounds));
  boxes.push(...boxes.splice(covers).filter((b) => !onBelt(belts, b, 1.5) && !onBelt(RUNOUTS, b, 0.5)));
  at('open'); box(...STOP, GREY);
  boxes.push(...boxes.splice(0).filter((b) => b.c !== GREY || !onBelt(belts, b)));
  items.find((i) => i.hp && i.p[0] === 44 && i.p[2] === 10).p = [44, 0, 1]; // this health pack lay on a lane; now it is beside it
  ways.find((w) => w[0][0] === 40 && w[0][2] === 50)[0] = [44.2, 0, 50]; // and the way up the Ziggurat's west face began on one
  // low cover on one side of some walkways
  at('open');
  for (const [x, y, z] of [[-88, 13, -59.8], [-10, 14, -77.8], [48, 16, -77.8], [54.2, 13, -56], [72, 12, -39.8], [80, 12, 31.8], [30, 11, 63.8],
    [0, 11, 81.8], [-15.8, 10, 60], [-60, 10, 40.2], [-74.2, 12, 34], [25.8, 14, -45], [-39.8, 10, 18]]) {
    const top = Math.max(...boxes.filter((b) => x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2] && b.max[1] <= y + 2).map((b) => b.max[1]));
    if (top > 8) box(x - 0.7, x + 0.7, top, top + 1.15, z - 0.7, z + 0.7, GREY);
  }

  // low cover up top, to one side, with open sky between
  for (const [x, y, z] of [[-80, 22.6, -87], [-36, 23, -87], [56, 23, -82], [77, 23, -62], [105, 23, -51], [130, 23, -45], [77, 23, -6], [12, 23, 17],
    [-30, 23, 23], [-59, 23, -30], [-59, 23, -60], [37, 23, 44], [16, 23, 69]]) {
    const top = Math.max(...boxes.filter((b) => x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2] && b.max[1] <= y + 1).map((b) => b.max[1]));
    if (top > 20) box(x - 1.2, x + 1.2, top, top + 1.15, z - 0.7, z + 0.7, GREY);
  }

  // The great shapes of the scenery stop people and shots. Boxes cannot slope, so each shape is a stack of rows of `bare`
  // ones that follows its outline; the scenery draws it.
  const solids = [], drawn = scenery(solids);
  for (const pts of solids) {
    const cm = (v) => Math.round(v * 100) / 100, cut = (ps, k, v) => { // where a flat cut at v crosses the shape
      const out = []; ps.forEach((a, i) => ps.slice(i + 1).forEach((b) => { if ((a[k] - v) * (b[k] - v) < 0) { const t = (v - a[k]) / (b[k] - a[k]); out.push(a.map((n, j) => n + (b[j] - n) * t)); } })); return out;
    };
    const ends = (ps, k) => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];
    // nudged, so that a cut never runs exactly through a corner
    const [y0, y1] = ends(pts, 1), at = (y) => cut(pts, 1, y + 1e-4), size = (y) => [0, 2].flatMap((k) => ends(at(y), k));
    for (let lo = y0, hi; lo < y1 - 0.01; lo = hi) { // a layer goes on up for as long as the outline moves less than 0.7 m
      hi = Math.min(y1, lo + 0.9);
      for (const from = size(lo + 0.01); hi < y1; hi = Math.min(y1, hi + 0.3)) if (size(Math.min(y1, hi + 0.3) - 0.01).some((v, i) => Math.abs(v - from[i]) > 0.7)) break;
      const slice = at((lo + hi) / 2), [z0, z1] = ends(slice, 2);
      const rows = pts.length === 8 ? 1 : Math.ceil((z1 - z0) / 1.3); // eight corners: a block, square to the map
      for (let r = 0; r < rows; r++) {
        const a = z0 + (z1 - z0) * r / rows, b = z0 + (z1 - z0) * (r + 1) / rows, [x0, x1] = ends(cut(slice, 2, (a + b) / 2 + 1e-4), 0);
        if (hi > 0 && x1 - x0 > 0.05 && b - a > 0.05) boxes.push({ min: [x0, Math.max(0, lo), a].map(cm), max: [x1, hi, b].map(cm), c: GREY, bare: true });
      }
    }
  }

  // what the places are called, for tools/where.js; a long one has several points
  const areas = [], name = (k, n, ...ps) => { at(k); for (const p of ps) areas.push({ name: n, p: move(p) }); at('open'); };
  name('dam', 'Dam', [-148, 14, 30], [-148, 14, -10], [-148, 14, -54]); name('gate', 'Gatehouse', [-150, 22, -106]); name('shelf', 'Shelf', [-83, 9, -88]);
  name('spire', 'Spire', [32, 8, -98], [32, 26, -98]); name('ridgeW', 'Ridge', [-67, 7, -37]); name('ridgeE', 'Ridge', [-11, 7, 8]); name('raft', 'Raft', [-8, 12, -30]); name('yard', 'Yard', [-69, 0, 70]); name('yard', 'crane cab in the Yard', [-69, 18, 84]);
  name('zig', 'Ziggurat', [110, 12, 70]); name('arch', 'Aqueduct', [133, 12, -22]); name('arch', 'Pink tower', [159, 26, -21]);
  areas.push({ name: "Crow's nest", p: NEST.at(20, 0, NEST.floor(20)) });

  const crates = sunderCrates(clear); // the ones that blow up, once everything else is in place
  return { id: 'sunder', name: 'Sunder', card: 'card-sunder-2.jpg', about: 'A broken site, lopsided. Long sight lines and no two places alike.', sky: 0x070a18, fill: 10, boxes, pads, items, spawns, ways, belts, crates, areas, cranes: [crane], ladders: [craneLadder(crane)], braces: [craneBraces(crane)], scenery: drawn };
}
