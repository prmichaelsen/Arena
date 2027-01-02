// @scry.entry
// id: code.arena-hex-deck~1e816c6b
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:walkways", "walkways", "topic:hexagon", "hexagon", "lip"]
// summary: >
//   The hexagon platforms round ArenaCraft's great trees, as numbers: how wide they are, the solid boxes one is made of, its slats in a spiral with a
//   capping slat on each edge, and the one line along every edge of platforms and walkways on which the low floor lip stands. Without three.js, as the
//   server builds the level from it and the page draws from it. Also: hex-deck.js, ACROSS, 7.6 m, cap slat, log cabin spiral, rims(), lips, hexagonal
//   platform, regular hexagon from boxes, steps, opening in a lip, tree-walks.js.
// rationale: >
//   Solid things are boxes that lie square to the map, so a hexagon has to be made of several, and a lip that runs aslant cannot be a box.
// applies: >
//   changing how wide a tree platform is, changing how its slats lie, adding a platform or a walkway with a lip round it, building another hexagon
// seeded_questions:
//   - "How wide are Mirewood's tree platforms?"
//   - "How is a hexagon made solid in ArenaCraft?"
//   - "hex-deck.js rims slats ACROSS"
// @scry.entry.end
// A hexagon here is { x, z, turn }: its middle, and which way it lies. turn 0: a flat side each to the west and the east, and a corner to the north and the
// south. turn 1: the other way round. (u, v) are metres from its middle, u towards a flat side.
export const ACROSS = 3.8; // from the middle to a flat side. Between the trunk (1.2) and the edge are 2.6 m, as wide as a walkway
export const CORNER = ACROSS * 2 / Math.sqrt(3); // from the middle to a corner, and how long a side is
const ROOT = Math.sqrt(3), SIDES = [0, 1, 2, 3, 4, 5], r2 = (v) => Math.round(v * 100) / 100;
const world = ({ x, z, turn }, [u, v]) => (turn ? [x + v, z + u] : [x + u, z + v]);

// how far inside the nearest edge a place is, less than 0 outside
export function inside(h, x, z) {
  const [u, v] = (h.turn ? [z - h.z, x - h.x] : [x - h.x, z - h.z]).map(Math.abs); return ACROSS - Math.max(u, u / 2 + v * ROOT / 2);
}
// how far the edge is from the middle line, beside it by u: for a walkway that comes in from the side of a corner
export const reach = (u) => CORNER - Math.abs(u) / ROOT;

// Boxes of one height that make one up, as half their size [x, z], one inside the other. Their stepped edge is at most 9 cm off the true one.
const STEPS = 10;
export const solids = (turn) => Array.from({ length: STEPS }, (_, i) => { const u = ACROSS * (1 - i / STEPS), v = CORNER / 2 * (1 + (i + 0.5) / STEPS); return turn ? [v, u] : [u, v]; });

// Its slats, each [[u, v] x 4]. They go round the trunk one after the other, each laid along the next side and against the end of the one before it, so that they wind outward;
// the last six are as long as the sides and cap the ends off. `cap` on those.
const RINGS = 7, CAP = 0.4; export const HOLE = 0.3; // HOLE: where they begin, well inside the trunk, which is crooked
export function slats() {
  const wide = (ACROSS - CAP - HOLE) / RINGS, far = SIDES.map(() => HOLE), out = [];
  const lay = (i, w, l, r) => { // on side i, from far[i] on; l and r: how far the sides before and after it lie
    const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), at = (d, e, k) => { const t = k * (2 * e - d) / ROOT; return [d * c - t * s, d * s + t * c]; }, d = far[i];
    return [at(d, l, -1), at(d + w, l, -1), at(d + w, r, 1), at(d, r, 1)];
  };
  for (let n = 0; n < RINGS; n++) for (const i of SIDES) { out.push({ side: i, pts: lay(i, wide, far[(i + 5) % 6], far[(i + 1) % 6]) }); far[i] += wide; }
  for (const i of SIDES) { const own = (d) => lay(i, 0, d, d), d = far[i]; const inner = own(d); far[i] = ACROSS; const outer = own(ACROSS); far[i] = d; out.push({ side: i, cap: true, pts: [inner[0], outer[0], outer[3], inner[3]] }); }
  return out;
}

// The corners, `less` metres further in, in an order that has the floor on the right hand of whoever walks round
function corners(h, less) {
  const k = (ACROSS - less) / ACROSS * CORNER, p = SIDES.map((i) => { const a = Math.PI / 6 + i * Math.PI / 3; return world(h, [k * Math.cos(a), k * Math.sin(a)]); });
  return h.turn ? p.reverse() : p;
}
// The lines on which a lip stands, `less` metres inside every edge of hexagons of one height and the walkways between them, each a list of [x, z]. A walkway is
// { from, to, at, along, half }: two of `hexes`, the line of its middle, 0 when it runs east and west or 2 north and south, and half its width.
// `open`: a direction whose side of the hexagon has none.
export function rims(hexes, walkways, less) {
  const gaps = hexes.map((h) => { // where a lip stops on the way round, and where it goes on: { side, a, b, over }
    const c = corners(h, less);
    return h.open ? SIDES.filter((i) => { const d = c[(i + 1) % 6], m = [(c[i][0] + d[0]) / 2 - h.x, (c[i][1] + d[1]) / 2 - h.z]; return m[0] * h.open[0] + m[1] * h.open[1] > (ACROSS - less) * 0.99; }).map((i) => ({ side: i, a: c[i], b: c[(i + 1) % 6], over: null })) : [];
  });
  walkways.forEach((w, n) => { for (const [here, there] of [[w.from, w.to], [w.to, w.from]]) {
    const h = hexes[here], o = hexes[there], k = w.along === 0 ? 0 : 1, s = Math.sign((k ? o.z : o.x) - (k ? h.z : h.x)), c = corners(h, less), hit = [];
    for (const at of [w.at - w.half + less, w.at + w.half - less]) for (const i of SIDES) { // where its two edges meet this hexagon's
      const p = c[i], q = c[(i + 1) % 6], t = (at - p[1 - k]) / (q[1 - k] - p[1 - k]), m = p[k] + (q[k] - p[k]) * t;
      if (t >= 0 && t <= 1 && (m - (k ? h.z : h.x)) * s > 0) hit.push({ i, t, p: k ? [at, m] : [m, at] });
    }
    if (hit.length !== 2 || hit[0].i !== hit[1].i) throw new Error(`walkway ${n} does not meet one side of the platform at ${h.x}, ${h.z}`);
    hit.sort((a, b) => a.t - b.t); gaps[here].push({ side: hit[0].i, t: hit[0].t, a: hit[0].p, b: hit[1].p, over: n });
  } });
  gaps.forEach((g) => g.sort((a, b) => a.side - b.side || (a.t ?? 0) - (b.t ?? 0)));
  const todo = new Set(gaps.flat()), lines = [];
  hexes.forEach((h, i) => { if (!gaps[i].length) { const c = corners(h, less), m = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2]; lines.push([m, ...c.slice(1), c[0], m]); } });
  while (todo.size) { // from where it goes on after a gap, round the hexagon to the next one, out along the walkway there, and so on until it is back where it began
    let g = [...todo].find((q) => q.over === null) ?? [...todo][0]; const pts = [], first = g;
    for (;;) {
      todo.delete(g); const i = gaps.findIndex((l) => l.includes(g)), c = corners(hexes[i], less), next = gaps[i][(gaps[i].indexOf(g) + 1) % gaps[i].length]; pts.push(g.b);
      let s = g.side; const turns = next === g ? 6 : (next.side - g.side + 6) % 6 || (next.t > g.t ? 0 : 6); for (let n = 0; n < turns; n++) { s = (s + 1) % 6; if (!same(c[s], pts.at(-1)) && !same(c[s], next.a)) pts.push(c[s]); }
      pts.push(next.a); if (next.over === null) { if (first.over !== null) throw new Error('a lip that is open at one end only'); break; }
      g = gaps.flat().find((q) => q !== next && q.over === next.over); if (g === first) break;
    }
    if (first.over !== null) { const m = [0, 1].map((k) => (pts[0][k] + pts.at(-1)[k]) / 2); pts.unshift(m); pts.push(m); } // a ring: it begins and ends in the middle of a walkway, not in a corner
    lines.push(pts);
  }
  return lines.map((l) => l.map((p) => p.map(r2)));
}
const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
