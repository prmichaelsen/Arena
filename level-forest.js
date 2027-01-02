// Mirewood: an overgrown forest in fog so thick that nobody can be seen from more than about 30 metres off, bots included, with bogs that slow
// whoever wades through them. Layout and reasons: agent/design/design.arena-mirewood-level~8dd7b2da.md.
// x is east, z is south, metres. The water of every bog lies at height 0 and dry ground is above it.
// What stops people and shots: the ground, trunks, logs, boulders, standing stones and the ruins, all of them here. What does
// not, and is only for show: ferns, grass, bushes, reeds, leaves, vines and moss. The browser grows those itself (public/forest.js).
import { terrain } from './public/terrain.js';
import { treeWalks } from './tree-walks.js';
import { hullSolids } from './public/hull-plan.js';
import { EDGE, FAR, OUT, TREETOP, band, wallOf } from './forest-wall.js';

export { EDGE }; // the forest is this far from the middle to each side. What stands there and what lies outside: forest-wall.js
// The walkways in the trees: a chain of great trees from the north-west to the south, and four ways up, [A, B, D] (tree-walks.js): one beside each
// team's flag, one in the north and one in the south, the last two about as far from either flag.
export const DECK = 18, WALK = [[-25, -33], [-25, -17], [-5, -18], [10, -17], [11, 3], [34, 4], [35, 17], [17, 18], [-5, 17], [-5, 36]];
const CLIMBS = [[[-38, -16], [-38, -29], [-25, -17]], [[48, 4], [48, -9], [34, 4]], [[10, -27], [-4, -27], [10, -17]], [[-17, 36], [-18, 50], [-5, 36]]];
export const FOG = { colour: 0x566a66, near: 3, far: 38, sight: 25 };

// ---------- the ground ----------
// Trails join the landmarks: a ring round the forest, and spokes from the shrine in the middle. No tree stands on one.
const TRAILS = [
  [[-29, -40], [-14, -37], [0, -34], [16, -33], [30, -37]], [[50, -26], [54, -10], [56, 8], [58, 24]], [[58, 48], [44, 54], [24, 54], [2, 52], [-12, 42], [-27, 40]], [[-50, 26], [-54, 8], [-56, -12], [-46, -26]],
  [[15, -4.5], [36, -2], [55, 0]], [[-15, 4.5], [-34, 2], [-55, 2]], [[0, -10], [0, -34]], [[0, 10], [4, 26], [8, 32]], [[4, 38], [2, 52]],
  [[10, -10], [22, -20], [33, -30]], [[-10, 10], [-20, 22], [-30, 31]], [[24, -4], [24, 18], [12, 28]], [[-54, 8], [-20, 22]], [[0, -34], [6, -58], [28, -56], [40, -51]],
  [[60, 60], [58, 48]], [[-60, -60], [-51, -51]], [[60, -30], [52, -22]], [[-60, 30], [-51, 24]], [[-28, 60], [-27, 48]], [[30, 60], [30, 54]], // ways out from the starting places
];
// [x, z, radius]. Three pools make the wide bog under the fallen giant.
const POOLS = [[34, 36, 12], [26, 39, 8], [42, 34, 8], [-20, -13, 8], [-29, -16, 6], [18, -46, 7], [-8, 31, 6], [47, 13, 8], [-41, 14, 7], [30, 8, 6], [-14, 53, 7], [-3, -47, 6], [-58, -29, 6], [58, -46, 6]];
const DEEP = 0.7, BED = -1; // how far a pool's bed lies under its water; how high the bed of the death bog is, whose water is at 0 too
function forestFloor() {
  const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const wild = (x, z) => Math.max(0.4, 1.3 + 0.55 * Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.11) + 0.45 * Math.sin(z * 0.19 + x * 0.07) + 0.25 * Math.sin(x * 0.31 - z * 0.27)
    + [[-14, -26, 2.4, 6], [24, -9, 2, 6], [-30, 17, 2.2, 6], [54, -14, 2.4, 7], [-56, 48, 3, 7], [14, 58, 2, 6], [-24, -56, 2.6, 7], [10, 20, 1.6, 5]].reduce((s, [a, b, up, wide]) => s + up * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (2 * wide * wide)), 0));
  // level places: x, z, height, how far out they are flat, and how far out the wild ground begins
  const flat = [[0, 0, 1.2, 15, 21], [-42, -40, 1.4, 10, 17], [42, -38, 1.7, 10, 16], [-40, 38, 1.2, 11, 17], [10, 36, 4.7, 2.8, 12], [58, 36, 4.7, 2.8, 12]];
  const at = (x, z) => {
    let h = wild(x, z);
    for (const [a, b, up, r, out] of flat) h += (up - h) * (1 - ease((Math.hypot(x - a, z - b) - r) / (out - r)));
    h += 2.2 * ease((Math.max(Math.abs(x), Math.abs(z)) - (EDGE - 7)) / 7); // a bank at the edge
    let low = h;
    for (const [a, b, r] of POOLS) { const t = Math.hypot(x - a, z - b) / r; low = Math.min(low, t < 1 ? 0.15 - (DEEP + 0.15) * (1 - t * t) : 0.15 + (h - 0.15) * ease((t - 1) * r / 5)); }
    return low;
  };
  const step = 2, w = OUT * 2 / step + 1, from = -OUT, rim = (i) => i % w === 0 || i % w === w - 1 || i < w || i >= w * (w - 1);
  const ground = { x: from, z: from, step, w, d: w, endless: true, h: Array.from({ length: w * w }, (_, i) => rim(i) ? BED : Math.round(at(from + (i % w) * step, from + Math.floor(i / w) * step) * 100) / 100) };
  return { ground, high: terrain(ground).height, trails: TRAILS, bogs: POOLS.map(([x, z, r]) => ({ x, z, r, y: 0 })) };
}

export function forest(rules) {
  const CYAN = 0x00e5ff, ORANGE = 0xff8a1f, PALE = 0x9fb4e8, BARK = 0x4a3a2a, ROCK = 0x5d6660, MOSS = 0x3f5a35;
  let seed = 20261231; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // the same forest every time
  const { high, bogs, trails, ground } = forestFloor();
  const boxes = [], pads = [], items = [], spawns = [], ways = [];
  const wood = { trees: [], logs: [], rocks: [], stones: [], stump: null, giant: null, trails, edge: EDGE, plan: 0x86b86a };
  const r2 = (v) => Math.round(v * 100) / 100;
  const solid = (x0, x1, y0, y1, z0, z1, c) => boxes.push({ min: [x0, y0, z0].map(r2), max: [x1, y1, z1].map(r2), c, bare: true }); // drawn by public/forest.js
  const metal = (x0, x1, y0, y1, z0, z1, c) => boxes.push({ min: [x0, y0, z0].map(r2), max: [x1, y1, z1].map(r2), c }); // drawn as every level's are
  const on = (x, z, up = 0) => [x, r2(high(x, z) + up), z];
  const lowest = (x0, x1, z0, z1) => Math.min(...[x0, (x0 + x1) / 2, x1].flatMap((x) => [z0, (z0 + z1) / 2, z1].map((z) => high(x, z))));
  const taken = []; // round places where nothing may grow: [x, z, r]
  const keep = (x, z, r) => taken.push([x, z, r]);
  const free = (x, z, r) => taken.every(([a, b, s]) => Math.hypot(x - a, z - b) > r + s);
  const hp = (n, x, z, up) => { items.push({ p: on(x, z, up), hp: n, wait: n > 50 ? 30000 : 15000 }); keep(x, z, 2.4); };
  const gun = (k, x, z, up) => { items.push({ p: on(x, z, up), gun: k, wait: 20000 }); keep(x, z, 2.6); };

  // ---------- outside the wall: trees too thick to get through and too high to get over (forest-wall.js). The wall itself comes last ----------
  const E = EDGE;
  for (const [x0, z0, x1, z1] of band) { solid(x0, x1, -4, TREETOP, z0, z1, MOSS); boxes.at(-1).edge = true; } // `edge`: left off the menu's plan

  // ---------- the middle: an old shrine, half sunk, with a floor above it ----------
  {
    const g = 1.2, top = 5.2; // the clearing there is level at g (forest-floor.js)
    metal(-8, 8, top - 0.8, top, -8, 8, CYAN); const roof = boxes.at(-1);
    for (const x of [-6.6, 6.6]) for (const z of [-6.6, 6.6]) metal(x - 0.7, x + 0.7, g - 1, top - 0.8, z - 0.7, z + 0.7, PALE);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) { // stairs, on the east side and the west
      const a = 8 + i * 1.2, b = a + 1.2, up = top - 0.8 * (i + 1) + 0.05;
      metal(s > 0 ? a : -b, s > 0 ? b : -a, g - 1, up, s > 0 ? -7 : 2, s > 0 ? -2 : 7, CYAN);
    }
    metal(-1.6, 1.6, top, top + 1.5, -1.6, 1.6, PALE); metal(-7, -4.4, top, top + 1.3, -6.6, -5.4, PALE); metal(4.4, 7, top, top + 1.3, 5.4, 6.6, PALE);
    // The ribbed hull that is drawn under the floor reaches down into the ground there, so it is solid as well. It fills the middle, so the gun that lay in it lies just north of
    // the shrine, on the trail: 48 and 57 m from the flags, where it was 51 and 55
    const joined = (p) => boxes.some((b) => p.every((v, i) => v > b.min[i] - 0.05 && v < b.max[i] + 0.05)); // the stairs, where the picture has no rib either
    for (const h of hullSolids(roof, g - 0.5, (...p) => !joined(p))) { solid(h.min[0], h.max[0], h.min[1], h.max[1], h.min[2], h.max[2], CYAN); boxes.at(-1).slim = true; } // `slim`: nothing to walk on
    items.push({ p: [0, top, -4], hp: 100, wait: 30000 }); items.push({ p: [1.2, g, -10], gun: 'pulse', wait: 20000 });
    ways.push([[14.6, g, -4.5], [10, 3.7, -4.5], [6, top, -4], [-3.8, top, -4], [-3.8, top, 4.5], [-10, 3.7, 4.5], [-14.6, g, 4.5]]);
    for (const s of [1, -1]) ways.push([[7 * s, g, -4.4 * s], [7 * s, g, 0], [12 * s, g, 0]]); // out from behind each flight of stairs, where a pillar and the hull leave one way: without it a bot runs at the pillar
    keep(0, 0, 15.5);
  }

  // ---------- north-west: the great stump, wide enough to fight on ----------
  {
    const [x, z] = [-42, -40], g = high(x, z), top = r2(g + 4.4);
    for (const [w, d] of [[5.2, 2.3], [2.3, 5.2], [4, 4]]) solid(x - w, x + w, g - 2, top, z - d, z + d, BARK);
    const steps = [];
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0]]) for (let i = 0; i < 5; i++) { // roots that climb it on three sides
      const a = 5 + i * 1.4, up = top - 0.8 * (i + 1) + 0.1, mx = x + dx * (a + 0.7), mz = z + dz * (a + 0.7), w = dx ? 0.75 : 1.5, d = dx ? 1.5 : 0.75;
      solid(mx - w, mx + w, g - 2, up, mz - d, mz + d, BARK); steps.push([dx, dz, i, r2(up)]);
    }
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0]]) { keep(x + dx * 14, z + dz * 14, 1.6); ways.push([on(x + dx * 14, z + dz * 14), [x + dx * 8.7, r2(top - 2.3), z + dz * 8.7], [x + dx * 3.5, top, z + dz * 3.5], [x, top, z]]); }
    wood.stump = { x, z, r: 5.3, g: r2(g), top, steps };
    items.push({ p: [x, top, z], gun: 'grenade', wait: 20000 }); keep(x, z, 12);
  }

  // ---------- south-east: a fallen giant, lying across the widest bog from one mound to the other ----------
  {
    const z = 36, x0 = 14, x1 = 54, top = 5;
    solid(x0, x1, top - 2.5, top, z - 1.5, z + 1.5, BARK);
    wood.giant = { x0, x1, z, top, r: 1.6 };
    ways.push([on(8, z), [x0 + 2, top, z], [34, top, z], [x1 - 2, top, z], on(60, z)]);
    items.push({ p: [34, top, z], gun: 'rifle', wait: 20000 });
    for (let x = x0 - 6; x <= x1 + 6; x += 4) keep(x, z, 4);
  }

  // ---------- north-east: a ring of standing stones ----------
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.2, x = 42 + Math.cos(a) * 9, z = -38 + Math.sin(a) * 9, w = 0.8 + rnd() * 0.4, up = i % 4 === 2 ? 1.4 : 3.6 + rnd() * 1.6, g = high(x, z);
    solid(x - w, x + w, g - 1, g + up, z - w, z + w, ROCK); wood.stones.push([r2(x), r2(z), r2(w), r2(g), r2(up)]);
  }
  gun('gravity', 42, -38); keep(42, -38, 11.5);

  // ---------- south-west: a ruin whose roof has gone ----------
  {
    const [x, z] = [-40, 38], g = high(x, z), wall = (x0, x1, z0, z1, h) => metal(x + x0, x + x1, g - 1, g + h, z + z0, z + z1, ORANGE);
    wall(-9, -3, -8, -6.6, 4.2); wall(3, 9, -8, -6.6, 2.4); wall(-9, -7.6, -6.6, -1, 3.2); wall(-9, -7.6, 3, 8, 4.2); wall(-5, 9, 6.6, 8, 3.4); wall(7.6, 9, -3, 3, 1.4);
    wall(-1.5, 1.5, -1.5, 1.5, 1.4);
    items.push({ p: on(x + 3.5, z), hp: 100, wait: 30000 }); gun('shotgun', -36, 41); gun('cone', -45, 33); keep(x, z, 11.5);
  }

  // ---------- pickups in the wood, and where people start ----------
  hp(50, 0, -34); hp(50, 0, 36); hp(50, -34, 0); hp(50, 36, 0); hp(50, 58, -58); hp(50, -58, 58); hp(100, 34, 26); hp(50, -58, -18); hp(50, 20, -58);
  gun('shotgun', 22, -20); gun('plasma', -20, 22); gun('shotgun', 58, 8); gun('grenade', -8, 56); gun('rifle', -14, -56);
  for (const [x, z] of [[-60, -60], [60, 60], [60, -30], [-60, 30], [-22, -26], [24, 18], [-60, 6], [60, -4], [6, -60], [-28, 60], [30, 60], [30, -58]]) { spawns.push(on(x, z)); keep(x, z, 3); }

  // ---------- trees, thick everywhere but on the trails ----------
  const clearOf = (x, z) => Math.min(...trails.flatMap((t) => t.slice(1).map((b, i) => { // how far the nearest trail is
    const a = t[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k);
  })));
  const inBog = (x, z, m = 0) => bogs.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + m);
  const grown = [], trunks = [];
  for (let n = 0; n < 9000 && wood.trees.length < 330; n++) {
    const x = (rnd() * 2 - 1) * (E - 2), z = (rnd() * 2 - 1) * (E - 2), r = 0.42 + rnd() ** 3 * 0.75, swamp = inBog(x, z);
    if (!free(x, z, r) || clearOf(x, z) < 2.6 + r || (swamp && rnd() < 0.8)) continue;
    if (grown.some(([a, b, s]) => Math.hypot(x - a, z - b) < 3.6 + r + s)) continue; // always room to run between two trunks
    const g = high(x, z), tall = swamp ? 5 + rnd() * 5 : 15 + rnd() * 9;
    grown.push([x, z, r]); solid(x - r, x + r, g - 1.5, g + tall, z - r, z + r, swamp ? 0x5a5348 : BARK); trunks.push(boxes.at(-1));
    wood.trees.push([r2(x), r2(z), r2(r), r2(g), r2(tall), swamp ? 1 : 0]);
  }
  for (let n = 0; n < 4000 && wood.logs.length < 22; n++) { // fallen trunks, low enough to run over or crouch behind
    const x = (rnd() * 2 - 1) * (E - 8), z = (rnd() * 2 - 1) * (E - 8), long = 2.5 + rnd() * 2, r = 0.4 + rnd() * 0.25, east = rnd() < 0.5, w = east ? long : r, d = east ? r : long;
    if (!free(x, z, long) || clearOf(x, z) < long + 1 || inBog(x, z, 2) || grown.some(([a, b, s]) => Math.abs(x - a) < w + s + 1.3 && Math.abs(z - b) < d + s + 1.3)) continue;
    const g = lowest(x - w, x + w, z - d, z + d), top = high(x, z) + r * 1.55;
    solid(x - w, x + w, g - 0.5, top, z - d, z + d, BARK); wood.logs.push([r2(x), r2(z), r2(long), r2(r), r2(top), +east]); keep(x, z, long * 0.8);
  }
  for (let n = 0; n < 4000 && wood.rocks.length < 26; n++) { // boulders
    const x = (rnd() * 2 - 1) * (E - 4), z = (rnd() * 2 - 1) * (E - 4), w = 0.8 + rnd() * 1.1, d = 0.8 + rnd() * 1.1, up = 1.1 + rnd() * 1.5, s = Math.max(w, d);
    if (!free(x, z, s + 1) || clearOf(x, z) < s + 2 || inBog(x, z, 1) || grown.some(([a, b, t]) => Math.hypot(x - a, z - b) < s * 1.4 + t + 1.4)) continue;
    const g = high(x, z); solid(x - w, x + w, g - 1.5, g + up, z - d, z + d, ROCK); wood.rocks.push([r2(x), r2(z), r2(w), r2(d), r2(g), r2(up)]); keep(x, z, s + 1);
  }

  // ---------- walkways between great trees ----------
  const W = treeWalks({ high, gravity: rules.gravity });
  for (const t of WALK) { W.tree(...t, DECK + 8); W.nest(...t, DECK); }
  for (let i = 1; i < WALK.length; i++) W.span(WALK[i - 1], WALK[i], DECK);
  for (const c of CLIMBS) W.way(...c, DECK);
  W.stroll(WALK, DECK);
  const up = W.finish(), { floors } = up.walks;
  {
    const off = ([a, b], [c, d], x, z) => { const dx = c - a, dz = d - b, k = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * k, z - b - dz * k); };
    const gone = new Set(), stays = wood.trees.filter((t, i) => { // the trees that were there: none in the way of a great tree or a jump, those under a walkway end below it, and those near one end high above it
      const [x, z, r, g, tall] = t, over = floors.filter((f) => x > f.x0 - r - 0.9 && x < f.x1 + r + 0.9 && z > f.z0 - r - 0.9 && z < f.z1 + r + 0.9), low = Math.min(Infinity, ...over.map((f) => f.y));
      if (up.walks.trees.some(([a, b, s]) => Math.hypot(x - a, z - b) < 2 + r + s) || up.clear.some(([p, q, w]) => off(p, q, x, z) < w + r) || low < DECK) { gone.add(trunks[i]); return false; }
      const end = (y) => { t[4] = r2(y - g); trunks[i].max[1] = r2(y); };
      if (g + tall > low - 1.5) end(low - 1.5);
      else if (!t[5] && low === Infinity && floors.some((f) => x > f.x0 - 24 && x < f.x1 + 24 && z > f.z0 - 24 && z < f.z1 + 24)) end(Math.max(g + tall, DECK + 4.5)); // or its top would be a perch to jump to
      return true;
    });
    for (let i = boxes.length - 1; i >= 0; i--) if (gone.has(boxes[i])) boxes.splice(i, 1);
    wood.trees = stays; boxes.push(...up.boxes);
    const roomy = (x, z) => !inBog(x, z, 1) && boxes.every((b) => b.min[1] > 8 || x < b.min[0] - 1 || x > b.max[0] + 1 || z < b.min[2] - 1 || z > b.max[2] + 1);
    for (let i = 1; i < WALK.length; i++) W.down(WALK[i - 1], WALK[i], DECK, roomy);
    pads.push(...up.pads); ways.push(...up.ways);
  }

  for (const t of trails) ways.push(t.map(([x, z]) => on(x, z)));
  // the wall, higher than a jump from the ground and from every log and boulder beside it
  wood.wall = wallOf(high, [...wood.logs.map(([x, z, long, , top]) => [x, z, long, top]), ...wood.rocks.map(([x, z, w, d, g, up]) => [x, z, Math.max(w, d), g + up])]);
  for (const [x0, z0, x1, z1, top] of wood.wall) { solid(x0, x1, -4, top, z0, z1, MOSS); boxes.at(-1).edge = true; }
  return { id: 'mirewood', name: 'Mirewood', card: 'card-mirewood-4.jpg', about: 'An overgrown forest in thick fog. You hear them before you see them, and the bogs slow you down.', sky: FOG.colour, fill: 8, soloBots: 4,
    fog: FOG, bogs, deathBog: { min: [-FAR, -FAR], max: [FAR, FAR], y: 0 }, ground, boxes, pads, items, spawns, ways, hops: up.hops, lips: up.lips, wood, walks: up.walks };
}
