// @scry.entry
// id: code.arena-ice-nest-look~4dbe0745
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "nest", "resin", "topic:rendering", "rendering"]
// summary: >
//   The thick parts of the nest on ArenaCraft's ice level, as round ribbed shapes: trunks that climb the canyons' walls in the east with roots over the floor,
//   ribs up the walls and along the ceilings of the east hall and the chamber, arches round the cavern's east door, and the limbs on bridge 4. No eggs.
//   Also: ice-nest.js, limb(), trunks(), ribs(), door(), grip(), veins, land.climbs, resin, amber slits, live larvae.
// rationale: >
//   Veins drawn on the ice are flat. What one sees against the sky or runs past has to be round.
// applies: >
//   changing or moving the nest's trunks, adding resin to a place on the ice level, looking for what sticks out of a wall there
// seeded_questions:
//   - "How do I add a resin trunk to the ice level?"
//   - "What are the dark ribbed things on the ice level's walls?"
//   - "ice level nest trunks roots code"
// @scry.entry.end
// Only the picture, close to the walls. The thick ones, put with `true`, stop people as high as they get: ice-nest-solid.js. ice-nest-places.js says where the trunks stand, ice-skin.js what they are made of.
// Each function calls put({ pos, nor, grain }).
import { covered } from './ice-roof.js';
import { under } from './ice-arch.js';
import { nest } from './ice-skin.js';

const minus = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const some = (k) => { const s = Math.sin(k * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const bend = (a, b, c, d, t) => a.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));

// A limb along `pts`, `r(t)` thick, t from 0 to 1. `out`: which way it faces the room, one direction or one a point; the side away from it lies in the wall and is
// left out, unless it is `free`. `amber`: 0 to 1
export function limb(pts, r, { out = [0, 1, 0], amber = 0.6, sides = 6, free = false, fine = 2 } = {}) {
  const way = [], outs = []; const o = (i) => (Array.isArray(out[0]) ? out[Math.max(0, Math.min(out.length - 1, i))] : out), p = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i + 1 < pts.length; i++) for (let s = 0; s < fine; s++) { way.push(bend(p(i - 1), p(i), p(i + 1), p(i + 2), s / fine)); outs.push(o(i).map((v, k) => v + (o(i + 1)[k] - v) * s / fine)); }
  way.push(pts.at(-1)); outs.push(o(pts.length - 1));
  const turn = free ? 2 * Math.PI : 1.35 * Math.PI, pos = [], nor = [], grain = []; let run = 0;
  const rings = way.map((at, i) => {
    if (i) run += Math.hypot(...minus(at, way[i - 1])); const t = unit(minus(way[Math.min(way.length - 1, i + 1)], way[Math.max(0, i - 1)])), d = dot(outs[i], t), u = unit(outs[i].map((v, k) => v - t[k] * d)), v = cross(t, u), thick = r(i / (way.length - 1));
    return Array.from({ length: sides + 1 }, (_, j) => { const a = (j / sides - 0.5) * turn, n = u.map((c, k) => c * Math.cos(a) + v[k] * Math.sin(a)); return [at.map((c, k) => c + n[k] * thick), n, [run, 0.5 + a / (2 * Math.PI), amber]]; });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < sides; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) { const [q, n, g] = rings[a][b]; pos.push(...q); nor.push(...n); grain.push(...g); }
  return { pos, nor, grain };
}

// what one stands on there: a canyon's floor over a tunnel is a roof, whose top is at 0
const floorOf = (S, x, z) => { const y = S.ground.height(x, z); return y < -0.3 && S.LAND.roofs.some((r) => Math.abs(r.y1) < 0.1 && covered([r], x, -99, z)) ? 0 : y; };

// Trunks up the walls: `climbs`, each [x, z, dx, dz, kind], a place in the open and the way to the wall. Kind: how thick, 0 to 1
export function trunks(S, put) {
  for (const [k, [x, z, dx, dz, big]] of (S.LAND.climbs ?? []).entries()) {
    const wall = (s, y) => { const sx = x - dz * s, sz = z + dx * s; for (let d = 0; d < 24; d += 0.2) { const h = floorOf(S, sx + dx * d, sz + dz * d); if (h > y) return [sx + dx * d, sz + dz * d, d]; } return null; };
    const base = floorOf(S, x, z), foot = wall(0, base + 0.9); if (!foot) continue; const lid = covered(S.LAND.roofs, foot[0] - dx * 0.6, base + 1, foot[1] - dz * 0.6), high = Math.min(lid ? lid.y0 - base - 0.2 : 99, 7 + 9 * some(k + 0.3)), out = [-dx, 0, -dz], r0 = 0.34 + 0.34 * big;
    const up = (from, tall, sway, lean) => { const pts = []; for (let y = from; y <= tall + 0.01; y += 1.5) { const s = lean * (y - from) + sway * Math.sin(y * 0.42 + k * 2.1) * Math.min(1, (y - from) / 3 + (from ? 0 : 0.2)), at = wall(s, base + Math.max(y, 0.5)); if (!at || (pts.length && Math.abs(at[2] - pts.at(-1)[3]) > 2.4)) break; pts.push([at[0] - dx * 0.06, base + y, at[1] - dz * 0.06, at[2]]); } return pts; };
    const main = up(-0.4, high, 0.8, (some(k) - 0.5) * 0.35); if (main.length < 4) continue; const cut = (pts) => pts.map((p) => p.slice(0, 3)), end = main.at(-1); end[0] += dx * 0.5; end[2] += dz * 0.5;
    put(limb(cut(main), (t) => r0 * (1.5 * (1 - t) ** 6 + 1 - 0.72 * t), { out, amber: 0.5 + 0.5 * some(k + 5), sides: 6 }), true);
    for (const s of [-1, 1]) { // a limb to each side of it, further up, thinner
      const at = 1.5 + 1.5 * Math.floor(some(k * 2 + s) * 2.5) - 0.4, i = Math.round((at + 0.4) / 1.5), from = main[i]; if (!from || i + 2 > main.length) continue;
      const lean = s * (0.55 + 0.5 * some(k * 3 + s)), pts = [from.slice(0, 3)], base2 = (from[0] - x) * -dz + (from[2] - z) * dx; for (let y = at + 1.3; y < Math.min(high, at + 7); y += 1.3) { const p = wall(base2 + lean * (y - at) + 0.35 * Math.sin(y * 1.1 + k), base + y); if (!p || Math.abs(p[2] - from[3]) > 3.5) break; pts.push([p[0] - dx * 0.03, base + y, p[1] - dz * 0.03]); }
      if (pts.length > 2) { const e = pts.at(-1); e[0] += dx * 0.35; e[2] += dz * 0.35; put(limb(pts, (t) => r0 * (0.55 - 0.42 * t), { out, amber: 0, sides: 5 })); }
    }
    for (let n = 0; n < 3; n++) { // its roots run out over the floor, no higher than a hand
      const a = (n - 1) * 0.75 + (some(k * 7 + n) - 0.5) * 0.5, long = 2 + 2.6 * some(k * 5 + n), pts = []; const wx = -dx * Math.cos(a) + dz * Math.sin(a), wz = -dz * Math.cos(a) - dx * Math.sin(a);
      for (let d = -0.3; d <= long; d += long / 4) { const bow = 0.35 * Math.sin(d * 1.3 + k + n), px = main[1][0] + wx * d - wz * bow, pz = main[1][2] + wz * d + wx * bow, y = floorOf(S, px, pz); if (y > base + 1.6) continue; pts.push([px, Math.max(y, base - 1) + (d < 0 ? 0.5 : d + long / 4 > long ? -0.12 : 0.02), pz]); }
      if (pts.length > 2) put(limb(pts, (t) => r0 * (0.75 - 0.6 * t), { amber: 0, sides: 5, fine: 1 }));
    }
  }
}

// From each of the boxes marked 'rib' a rib up the wall and along the ceiling to the middle of the room
export function ribs(S, put) {
  for (const [k, b] of S.boxes.filter((v) => v.ice === 'rib').entries()) {
    const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2, u = -Math.sin(b.turn), v = -Math.cos(b.turn), hall = b.max[1] - b.min[1] > 5, y0 = b.min[1], pts = [], out = [];
    const ceiling = (d) => covered(S.LAND.roofs, x + u * d, y0 + 2, z + v * d)?.y0 ?? b.max[1]; // the lowest of those that hang over the place
    for (const [d, y] of [[0.05, 0], [0, 0.25], [0.02, 0.5], [0.1, 0.8]]) { pts.push([x + u * d, y0 + (b.max[1] - 0.4 - y0) * y, z + v * d]); out.push([u, 0, v]); }
    for (const d of hall ? [0.75, 1.7, 3.2, 5, 6.4 + 2 * some(k)] : [0.5, 1.3, 2.1]) { const side = 0.25 * Math.sin(d + k); pts.push([x + u * d - v * side, ceiling(d) - 0.04, z + v * d + u * side]); out.push(d < 1 ? unit([u, -1, v]) : [0, -1, 0]); }
    pts.at(-1)[1] += 0.25; put(limb(pts, (t) => (hall ? 0.52 : 0.36) * (1 + 0.5 * (1 - t) ** 8 - 0.75 * t), { out, amber: 0.75 + 0.25 * some(k), sides: 7 }));
  }
}

// three arches of resin, one behind the other, round an opening in a wall that looks along x: { x: [x0, x1], z: half its width, y: how high it is }
export function doors(S, put) {
  for (const { x: [x0, x1], z, y } of S.LAND.doors ?? []) for (const [i, t] of [0, 0.5, 1].entries()) {
    const at = x0 + (x1 - x0) * t, w = z + 0.55, pts = [[w, -1.2], [w, 1.2], [w, 3], [w - 0.5, 4.6], [w - 2, y + 0.35], [w - 4.2, y + 0.5]], all = [...pts, [0, y + 0.6], ...pts.map(([a, b]) => [-a, b]).reverse()];
    put(limb(all.map(([a, b]) => [at, b, a]), () => 0.62 - 0.1 * i, { out: all.map(([a, b]) => unit([-0.35, b > 4 ? -1 : 0, -Math.sign(a) * (b < 5 ? 1 : 0)])), amber: 0.9 - 0.2 * i, sides: 7, free: true }));
  }
}

// limbs that hold an arch (ice-arch.js) from its feet up to its middle, on both its sides
export function grip(S, put) {
  for (const a of S.LAND.arches ?? []) {
    if (nest((a.x[0] + a.x[1]) / 2, (a.z[0] + a.z[1]) / 2) < 0.5) continue;
    for (const [i, x] of a.x.entries()) for (const s of [-1, 1]) for (const [j, reach] of [0.96, 0.62].entries()) {
      const out = i ? 1 : -1, mid = a.mid[i], pts = [], edge = x - out * (0.1 + j * 1.9), outs = [];
      for (let n = 0; n <= 9; n++) { const q = n / 9 * reach, far = a.half * Math.cos(q * Math.PI / 2), y = n ? under(a, Math.max(a.x[0], Math.min(a.x[1], edge)), mid + s * Math.min(far, a.half * 0.999)) : -0.4; pts.push([edge, n ? y - 0.02 : y, mid + s * (far - 0.05)]); outs.push(unit([out * (j ? 0.1 : 0.8), -0.9 * q, -s * (1 - q)])); }
      pts.at(-1)[1] += 0.5; put(limb(pts, (t) => (j ? 0.3 : 0.5) * (1 + 0.5 * (1 - t) ** 5 - 0.7 * t), { out: outs, amber: j ? 0 : 0.7, sides: 6, free: !j }), true);
    }
  }
}

// the lists of points the pieces give (`veins` in their `land`): { pts, r, glow }
export function vein(S, { pts, r, glow }, k) {
  const at = pts[pts.length >> 1], [sx, sz] = S.ground.slope(at[0], at[2]), steep = Math.hypot(sx, sz), d = S.LAND.domes?.[0], inDome = d && Math.abs(at[2]) < d.half + 1 && at[0] > d.pts[0][0] - d.half - 1 && at[0] < d.pts[1][0] + d.half + 1;
  const out = inDome ? pts.map(([x, , z]) => unit([(d.pts[0][0] + d.pts[1][0]) / 2 - x, 0, -z])) : steep > 0.8 ? [-sx / steep, 0, -sz / steep] : [0, -1, 0];
  let wide = 0; if (!inDome && at[1] > 0) { // an end that stops short of the wall goes on to where the wall is nearest, and well into it, as a wall of squares is full of notches
    const [p, q] = pts.slice(-2), head = Math.atan2(q[2] - p[2], q[0] - p[0]); let best = Infinity, to = null;
    for (let k = -8; k <= 8; k++) for (let g = 0; g < 9; g += 0.25) { const u = Math.cos(head + k * 0.2), v = Math.sin(head + k * 0.2), far = g * (1 + 0.06 * Math.abs(k)); if (far >= best) break; if (S.ground.height(q[0] + u * g, q[2] + v * g) > q[1] + 2.5) { best = far; to = [q[0] + u * (g + 0.7), q[1] - 0.15 * g, q[2] + v * (g + 0.7)]; } }
    if (to) { pts = [...pts.slice(0, -1), to]; wide = 1.5; } // and spreads out on it
  }
  return limb(pts, (t) => r * (1.35 - 0.7 * t + wide * t ** 5) + 0.03 * Math.sin(t * 20 + k), { out, amber: glow ? 1 : 0.35, sides: r > 0.2 ? 6 : 5, free: true, fine: wide ? 2 : 1 });
}
