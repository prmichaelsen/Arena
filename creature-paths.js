// @scry.entry
// id: code.arena-creature-paths~12df3d13
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "topic:pathfinding", "pathfinding", "creature-size"]
// summary: >
//   Ways for ArenaCraft's creatures, which are of any size: how wide and how high each link of the bots' map is (roomOf), whether a body of some size
//   gets along it, and the shortest way made of links it fits through. Also: creature-paths.js, clearance, seat, walk, mapFor, floorFor, narrow
//   tunnel, low roof, scythe crab does not fit, edges, no way there, nearest it can get, A*.
// rationale: >
//   The bots' map (paths.js) is measured for a person, so a crab on it leans on the mouth of every tunnel.
// applies: >
//   changing how creatures find their way, checking whether a stage gets from a nest to some place, adding a creature of another size
// seeded_questions:
//   - "How does ArenaCraft know which tunnels a creature fits through?"
//   - "Can the scythe crab get from a nest to the west base?"
//   - "creature path width height link"
// @scry.entry.end
// A way for a body of any size over the points and links of the bots' map (graph() in paths.js). A body is { half, tall, reach? }: half its width, its height, and how
// far before somebody it may stop. Bodies are square to the map, as in move(), so a wide one needs more room on the slant.
import * as S from './public/shared.js';
import { wade } from './paths.js';
import { keepIn } from './public/slots.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const UP = 0.95, DOWN = 1.05; // a step that is climbed, and a drop that is walked down: no more than can be climbed again
const EACH = 0.5, THIN = { half: 0.25, tall: 0.45 }, FAR = 6, HIGH = 12; // metres between two looks; what joins a point and its seat; how far roomOf measures to each side, and up

// The floor under the middle of something at (x, z) that was over a floor at height y a moment ago, or null where that is an edge.
export function below(x, y, z) { const top = y + UP - S.rayWorld([x, y + UP, z], [0, -1, 0]); return y - top > DOWN ? null : top; }
// The floor somebody that wide has at (x, z), coming from height y, or null over an edge. On stairs a wide body stands higher than the floor under its middle, `mid`.
export function floorFor(x, y, z, half, mid = y) {
  let top = y + UP - S.rayWorld([x, y + UP, z], [0, -1, 0]); if (mid - top > DOWN) return null;
  for (const b of S.around([x, y, z], half)) if (b.max[1] > top && b.max[1] <= y + UP && x + half > b.min[0] && x - half < b.max[0] && z + half > b.min[2] && z - half < b.max[2]) top = b.max[1];
  return top;
}
const onPad = (x, y, z) => S.pads.some((q) => y < q.p[1] + 0.5 && y > q.p[1] - 3 && Math.hypot(x - q.p[0], z - q.p[2]) < (q.shelf || 1.5) + 0.2); // it would throw them
function stands(x, y, z, { half, tall }) { // y: its floor
  if (S.blocked([x, y + 0.02, z], tall, half) || onPad(x, y, z)) return false;
  if (S.ground?.over(x, z) && S.ground.steep(x, z) && y < S.ground.height(x, z) + 0.05) return false;
  if (S.slots.length) { const p = [x, y, z]; keepIn(S.slots, p, [0, 0, 0], half); if (Math.hypot(p[0] - x, p[2] - z) > 0.1) return false; } // in a slanted tunnel
  return true;
}
// Does this body get from a to b in a straight line, over steps and slopes but not off an edge? `short`: it may stop this many metres before b.
export function walk(a, b, body, short = 0) {
  const long = flat(a, b), n = Math.ceil(long / EACH); let y = a[1], mid = below(a[0], a[1], a[2]) ?? a[1] - S.rayWorld([a[0], a[1] + 0.1, a[2]], [0, -1, 0]) + 0.1;
  for (let i = 1; i <= n; i++) {
    if (short && long * (1 - i / n) < short) return Math.abs(y - b[1]) < 2.5;
    const x = a[0] + (b[0] - a[0]) * i / n, z = a[2] + (b[2] - a[2]) * i / n, floor = floorFor(x, y, z, body.half, mid);
    if (floor === null || !stands(x, floor, z, body)) return false; y = floor; mid = y + UP - S.rayWorld([x, y + UP, z], [0, -1, 0]);
  }
  return Math.abs(y - b[1]) < (short ? 2.5 : 1);
}

// How wide and how high a link is at its narrowest and lowest: { wide, high } in metres, at most 12 each. 0 for one that nobody walks, such as a jump over a gap.
export function roomOf(a, b) {
  const long = flat(a, b), n = Math.max(1, Math.ceil(long / EACH)), u = (b[0] - a[0]) / (long || 1), v = (b[2] - a[2]) / (long || 1); let y = a[1], wide = 2 * FAR, high = HIGH;
  for (let i = 0; i <= n; i++) {
    const x = a[0] + (b[0] - a[0]) * i / n, z = a[2] + (b[2] - a[2]) * i / n, floor = floorFor(x, y, z, 0.05); if (floor === null) return { wide: 0, high: 0 }; y = floor;
    high = Math.min(high, 0.1 + S.rayWorld([x, y + 0.1, z], [0, 1, 0])); const eye = [x, y + Math.min(UP + 0.1, high * 0.6), z];
    wide = Math.min(wide, Math.min(FAR, S.rayWorld(eye, [v, 0, -u])) + Math.min(FAR, S.rayWorld(eye, [-v, 0, u])));
    for (const s of S.slots) { const dx = s.b[0] - s.a[0], dz = s.b[2] - s.a[2], l = Math.hypot(dx, dz), t = ((x - s.a[0]) * dx + (z - s.a[2]) * dz) / l, off = Math.abs((x - s.a[0]) * dz - (z - s.a[2]) * dx) / l; if (t > 0 && t < l && off < s.wide / 2 && Math.abs(y - s.a[1] - (s.b[1] - s.a[1]) * t / l) < 1.2) wide = Math.min(wide, s.wide); }
  }
  return { wide, high };
}

// g: graph() of paths.js. Everything is worked out when it is first asked for and kept, so a level without creatures costs nothing.
export function mapFor(g) {
  const rooms = new Map(), sizes = new Map(), n = g.nodes.length, key = (i, j) => i * n + j;
  const room = (i, j) => { const k = key(i, j); if (!rooms.has(k)) rooms.set(k, roomOf(g.nodes[i], g.nodes[j])); return rooms.get(k); };
  const of = (body) => { const k = `${body.half},${body.tall},${body.reach ?? 1}`; if (!sizes.has(k)) sizes.set(k, { body, seats: [], links: new Map(), ends: new Map() }); return sizes.get(k); };
  // the nearest place to p where this body can stand, with a hand's width to spare, and which is not behind a wall from p
  function seatAt(p, body) {
    for (const spare of [0.12, 0]) for (let r = 0; r <= 3.5; r += 0.5) for (let a = 0; a < (r ? 12 : 1); a++) {
      const x = p[0] + Math.cos(a * Math.PI / 6) * r, z = p[2] + Math.sin(a * Math.PI / 6) * r, y = floorFor(x, p[1], z, body.half); if (y === null) continue;
      if (stands(x, y, z, { half: body.half + spare, tall: body.tall }) && (!r || walk(p, [x, y, z], THIN))) return [x, y, z];
    }
    return null;
  }
  const seat = (s, i) => (s.seats[i] === undefined ? (s.seats[i] = seatAt(g.nodes[i], s.body)) : s.seats[i]);
  // the way along a link for this size: the places it goes by, or null. In a bend it may have to go round the corner's middle
  function along(s, i, j) {
    const k = key(i, j); if (s.links.has(k)) return s.links.get(k); let way = null; const { body } = s, a = seat(s, i), b = seat(s, j);
    if (a && b) { if (walk(a, b, body)) way = [b]; else if (flat(a, b) > 3) { const m = seatAt(g.nodes[i].map((v, c) => (v + g.nodes[j][c]) / 2), body); if (m && walk(a, m, body) && walk(m, b, body)) way = [m, b]; } }
    s.links.set(k, way); return way;
  }
  const near = (p) => g.nodes.map((q, i) => [flat(p, q) + 3 * Math.abs(p[1] - q[1]), i]).sort((a, b) => a[0] - b[0]).slice(0, 24);
  // [the point it starts from, whether it can walk there]: from a place without one in reach, as in a hole, it makes for the nearest
  const begin = (s, p) => { const all = near(p), on = all.find(([, i]) => seat(s, i) && walk(p, seat(s, i), s.body)); return [(on ?? all.find(([, i]) => seat(s, i)))?.[1], !!on]; };
  // the point this size can reach somebody at `to` from, or null. Many creatures are after the same person, so it is kept for a while
  function end(s, to) {
    const k = to.map((v) => Math.round(v)).join(); if (!s.ends.has(k)) { if (s.ends.size > 400) s.ends.clear(); s.ends.set(k, near(to).find(([, i]) => seat(s, i) && walk(seat(s, i), to, s.body, s.body.half + (s.body.reach ?? 1)))?.[1] ?? null); }
    return s.ends.get(k);
  }
  // The shortest way: { path: the places it goes by, all: whether it leads to `to` or only as near as this body can get }.
  function way(from, to, body) {
    const s = of(body), [a, on] = begin(s, from), goal = end(s, to); if (a === undefined) return null;
    const cost = new Map([[a, 0]]), came = new Map(), done = new Set(), heap = [[flat(g.nodes[a], to), a]]; let best = a, left = Infinity;
    const push = (e) => { let i = heap.push(e) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= e[0]) break; heap[i] = heap[up]; i = up; } heap[i] = e; };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    while (heap.length) {
      const [, i] = pop(); if (done.has(i)) continue; done.add(i);
      const off = flat(g.nodes[i], to) + 2 * Math.abs(g.nodes[i][1] - to[1]); if (off < left) { left = off; best = i; }
      if (i === goal) break;
      for (const j of g.links[i]) {
        if (done.has(j) || !along(s, i, j)) continue;
        const c = cost.get(i) + Math.hypot(...g.nodes[j].map((v, k) => v - g.nodes[i][k])) * wade(g, i, j); if (c < (cost.get(j) ?? Infinity)) { cost.set(j, c); came.set(j, i); push([c + flat(g.nodes[j], to), j]); }
      }
    }
    const all = goal !== null && done.has(goal), path = all ? [to] : []; let i = all ? goal : best;
    while (came.has(i)) { path.unshift(...along(s, came.get(i), i)); i = came.get(i); }
    path.unshift(seat(s, i)); return { path, all: all && on };
  }
  return { way, room, along: (i, j, body) => along(of(body), i, j), seat: (i, body) => seat(of(body), i) };
}
