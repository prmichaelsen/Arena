// @scry.entry
// id: code.arena-tree-walks~1fb83020
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:walkways", "walkways", "topic:trick-jump", "trick-jump"]
// summary: >
//   Builds wooden walkways between great trees for an ArenaCraft level: the trees, planks, hexagon platforms, low floor lips and the
//   shelf fungi that throw whoever jumps onto them. Mirewood's stand 18 m up and take two jumps to reach; the Sandbox has a low one.
//   Also: treeWalks, span, nest, way up, trick jump, springy fungus, shelf pad, floor lip in place of rails, hexagon platform, hops for bots, no ramp or stair, board walk, canopy.
// rationale: >
//   Every way up is the same shape, turned, so no side has an easier one.
// applies: >
//   adding or moving a walkway or a way up, changing how high the walkways are, changing how bots get up and down
// seeded_questions:
//   - "How do you get up to Mirewood's walkways?"
//   - "How do I add a way up to a tree walkway?"
//   - "tree-walks.js treeWalks shelf fungus jump"
// @scry.entry.end
// Wooden walkways between great trees, and the ways up to them. The look is in public/walks.js, the test in test-tree-walks.js.
//
// A way up is two jumps and never a ramp or stair. In the directions `v` (from tree A to the walkway's tree D) and `u` (from A to tree B):
//   1. from the ground onto a shelf fungus on A's far side, 2.3 m up. It springs, and throws them to a platform round B, 9 m up
//   2. from that platform, over a gap of about 6 m with nothing under it, onto a second fungus on A, 2.2 m higher. It throws them to D, 18 m up
// A fungus is a jump pad (`pads`, with `shelf`) on a solid box too high to step onto, so nobody is thrown by walking.
// Platforms are hexagons (public/hex-deck.js). A low lip (public/lips.js) runs along every edge of platforms and walkways but for the side of a platform half way up that the second jump starts from.
import { ACROSS, inside, reach, rims, solids } from './public/hex-deck.js';
import { THICK as LIP } from './public/lips.js';

export const TRUNK = 1.2, STOUT = 1.7, WIDE = 1.3, THICK = 0.4; // half a great trunk, half a trunk with fungi on it, which has to stop whoever jumps at it a little from the side, half a walkway; how thick a floor is
const ASIDE = ACROSS / 2; // a walkway to the north or south meets a platform beside its corner, in the middle of a slanting side
const SHELF = { half: STOUT, deep: 2.6, reach: 1.9, thick: 0.5, up: 2.3, next: 2.2 }, MIDDLE = 9; // a fungus: half its width (the trunk's, so that nobody is caught in a corner between them), how far it stands out, how near its middle it throws, how high the first is over the ground and the second over its platform; and how high that platform is
const BARK = 0x4a3a2a, PLANK = 0x8a6a45, FUNGUS = 0xff6f91;
const r2 = (v) => Math.round(v * 100) / 100;

// high(x, z): the ground. Everything that is made is collected in what this returns; finish() adds the lips and hands it over.
export function treeWalks({ high, gravity }) {
  const out = { boxes: [], pads: [], hops: [], ways: [], clear: [], lips: [], walks: { trees: [], floors: [], shelves: [] } }, { walks } = out, spans = [];
  const solid = (x0, x1, y0, y1, z0, z1, c, more) => out.boxes.push({ min: [x0, y0, z0].map(r2), max: [x1, y1, z1].map(r2), c, bare: true, ...more });
  const g = (x, z) => r2(high(x, z));
  const launch = (from, to, clear) => { // the throw that peaks `clear` over the higher of the two
    const up = Math.sqrt(2 * gravity * (Math.max(from[1], to[1]) + clear - from[1])), t = (up + Math.sqrt(up * up - 2 * gravity * (to[1] - from[1]))) / gravity;
    return { p: from.map(r2), v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t], aim: [r2(to[0]), r2(to[2]), t] }; // aim: where it throws to and how long that takes, from wherever on the fungus they are
  };
  function tree(x, z, top, r = TRUNK) { const y = g(x, z); solid(x - r, x + r, y - 2, top, z - r, z + r, BARK); walks.trees.push([x, z, r, y, r2(top - y)]); }
  // `along`: 0 when people mostly go east and west on it, 2 when north and south. `hex`: what hex-deck.js calls a hexagon; x0 to z1 are then the square round it
  function floor(x0, x1, z0, z1, y, more) { walks.floors.push({ x0: r2(x0), x1: r2(x1), z0: r2(z0), z1: r2(z1), y, ...more }); }
  // a platform. `open`: the side without a lip, as a direction
  function nest(x, z, y, turn = 0, open) {
    const sizes = solids(turn), half = [0, 1].map((k) => Math.max(...sizes.map((s) => s[k]))); for (const [w, d] of sizes) solid(x - w, x + w, y - THICK, y, z - d, z + d, PLANK);
    floor(x - half[0], x + half[0], z - half[1], z + half[1], y, { hex: { x, z, turn, ...(open ? { open } : {}) } });
  }
  const nestAt = ([x, z], y) => walks.floors.find((f) => f.hex && f.hex.x === x && f.hex.z === z && f.y === y);
  // Between two platforms that lie east and west of each other, or north and south. `side`: on which side of the trunks one to the north or south runs, 1 for the east
  function span(a, b, y, side = 1) {
    const along = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 0 : 2, [p, q] = (along ? a[1] < b[1] : a[0] < b[0]) ? [a, b] : [b, a], k = along ? 1 : 0, at = (p[1 - k] + q[1 - k]) / 2 + (along ? side * ASIDE : 0);
    const start = (t) => (along ? reach(Math.abs(at - t[0]) + WIDE) : ACROSS) - 0.3, s = p[k] + start(p), e = q[k] - start(q), box = along ? [at - WIDE, at + WIDE, s, e] : [s, e, at - WIDE, at + WIDE]; // its ends lie in the platforms
    solid(box[0], box[1], y - THICK, y, box[2], box[3], PLANK); floor(...box, y, { along }); spans.push({ from: nestAt(p, y), to: nestAt(q, y), at, along, y, half: WIDE, ends: [p, q] });
  }
  const spanOf = (a, b, y) => spans.find((s) => s.y === y && s.ends.includes(a) && s.ends.includes(b));
  // a fungus on the side `d` of a trunk, its top at y, that throws to `to`
  function shelf([x, z], d, y, to, clear, stem) { // `stem`: how far down it is solid, when it stands on the ground
    const near = STOUT, far = STOUT + SHELF.deep, side = (k, a, b) => (d[k] > 0 ? [a, b] : d[k] < 0 ? [-b, -a] : [-SHELF.half, SHELF.half]), [x0, x1] = side(0, near, far), [z0, z1] = side(1, near, far);
    solid(x + x0, x + x1, stem ?? y - SHELF.thick, y, z + z0, z + z1, FUNGUS);
    const mid = [x + (x0 + x1) / 2, y, z + (z0 + z1) / 2]; out.pads.push({ ...launch(mid, to, clear), colour: FUNGUS, shelf: SHELF.reach }); walks.shelves.push([...mid.map(r2), ...d, stem === undefined ? 0 : 1]);
    return mid;
  }
  // A way up: the trees A and B, and D, the walkway's tree. Its floor is at `deck`.
  function way(A, B, D, deck) {
    const sign = (a, b) => (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? [Math.sign(b[0] - a[0]), 0] : [0, Math.sign(b[1] - a[1])]), v = sign(A, D), u = sign(A, B);
    const at = (p, q) => [A[0] + u[0] * p + v[0] * q, A[1] + u[1] * p + v[1] * q], of = (P) => [(P[0] - A[0]) * u[0] + (P[1] - A[1]) * u[1], (P[0] - A[0]) * v[0] + (P[1] - A[1]) * v[1]];
    const [bu, bv] = of(B), [du, dv] = of(D), out_ = STOUT + SHELF.deep / 2;
    const before = [3.5, 5, 6.5, 8].flatMap((k) => [-1, 0, 1].map((s) => at(s, -STOUT - k))), lie = before.map((p) => g(...p)), one = r2(Math.min(Math.max(...lie) + SHELF.up, Math.min(...lie) + SHELF.up + 0.3)), mid = r2(g(...A) + MIDDLE), two = r2(mid + SHELF.next);
    tree(...A, deck + 8, STOUT); tree(...B, mid + 13);
    nest(...B, mid, u[0] ? 0 : 1, [-u[0], -u[1]]);
    const land = at(bu - 1.95, bv - 1.5), top = at(du + 1.95, dv - 0.8), start = at(0, -out_ - 5.5);
    // the first throw comes in over the lip, which lets people in from outside; so does the second, to beside the trunk, which stops those who still hold the key they jumped with
    const s1 = shelf(A, [-v[0], -v[1]], one, [land[0], mid, land[1]], 1.5, Math.min(...lie, g(...A)) - 1.5), s2 = shelf(A, u, two, [top[0], deck, top[1]], 3.2);
    out.hops.push([[start[0], g(...start), start[1]], s1, true], [[land[0], mid, land[1]], s2, true]);
    // nothing else may grow here: where they run up, the two throws and the gap they jump
    out.clear.push([start, [s1[0], s1[2]], 1.9], [[s1[0], s1[2]], land, 1.8], [land, [s2[0], s2[2]], 2], [[s2[0], s2[2]], top, 1.8]);
  }
  // The way on foot along a chain of platforms, round every trunk.
  function stroll(chain, y) {
    const k = 2.3, path = [], door = (a, b) => { const s = spanOf(a, b, y); return s.along ? [s.at - a[0], k * Math.sign(b[1] - a[1])] : [k * Math.sign(b[0] - a[0]), s.at - a[1]]; }; // k: halfway between trunk and edge
    chain.forEach((t, i) => {
      const a = i ? door(t, chain[i - 1]) : null, b = i < chain.length - 1 ? door(t, chain[i + 1]) : null, put = (p) => path.push([r2(t[0] + p[0]), y, r2(t[1] + p[1])]), x = (d) => Math.abs(d[0]) === k;
      if (a) put(a);
      if (a && b) { if (x(a) && x(b)) { put([a[0], k]); put([b[0], k]); } else if (x(a) !== x(b)) put(x(a) ? [a[0], b[1]] : [b[0], a[1]]); }
      if (b) put(b);
    });
    out.ways.push(path);
  }
  // Somewhere for bots to jump down: over the lip in the middle of a walkway, where the ground beside it is clear. `fine(x, z)`: whether it is
  function down(a, b, y, fine) {
    const s = spanOf(a, b, y), [x, z] = s.along ? [s.at, (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, s.at], across = s.along ? [1, 0] : [0, 1];
    for (const far of [6, 8, 5, 10]) for (const s of [1, -1]) { const p = [x + across[0] * far * s, z + across[1] * far * s]; if (fine(...p)) { out.hops.push([[x, y, z], [p[0], g(...p), p[1]], true]); return; } }
  }
  function finish() {
    for (const y of new Set(walks.floors.map((f) => f.y))) {
      const decks = walks.floors.filter((f) => f.hex && f.y === y); for (const pts of rims(decks.map((f) => f.hex), spans.filter((s) => s.y === y).map((s) => ({ ...s, from: decks.indexOf(s.from), to: decks.indexOf(s.to) })), LIP / 2)) out.lips.push({ y, pts, board: true });
    }
    return out;
  }
  return { made: out, tree, nest, span, shelf, way, stroll, down, finish };
}
// Is a place on one of these floors, or no more than `more` metres beside it?
export const onFloor = (f, x, z, more = 0) => (f.hex ? inside(f.hex, x, z) > -more : x > f.x0 - more && x < f.x1 + more && z > f.z0 - more && z < f.z1 + more);
