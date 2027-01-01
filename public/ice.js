// @scry.entry
// id: code.arena-ice-look~fa0ed95d
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:rendering", "rendering", "topic:lighting", "lighting"]
// summary: >
//   Draws what stands over and on the ground of ArenaCraft's ice level: the roofs of ice, smooth along the outline their boxes are cut from, the nest's ribs of
//   resin, fallen ice and the flag's stand, and works out the light under a roof. Rough for now. Also: shelter(), marching squares,
//   ceiling, baked light, indoor ground light, boxes marked `ice`, look: 'ice'.
// rationale: >
//   land.js lights the ground as if nothing were over it, so a hall would be as bright as a canyon.
// applies: >
//   changing how the ice level looks or is lit, adding a kind of thing to it
// seeded_questions:
//   - "How are roofs on the ice level drawn?"
//   - "Why is the ground dark under a roof of ice?"
//   - "ice level light look file"
// @scry.entry.end
// Only the picture: people and shots meet the boxes (ice-roof.js, ice-east-base.js). The ice, snow and light proper come once every piece stands.
import * as THREE from 'three';
import { below } from './ice-arch.js';
import { burrow, inBurrow } from './ice-burrow.js';
import { arch, block } from './ice-pieces.js';
import { covered, extent, outside } from './ice-roof.js';
import { lighter, quick } from './bunker.js';

const DARK = -36, smooth = (v, lo, hi) => THREE.MathUtils.smoothstep(v, lo, hi);
const C = (x) => new THREE.Color(x), OUT = 0.45; // looked at from this far out: a roof's boxes are steps, and stand out from its smooth side by up to that
// shade(p, n): the colour of the light on a place that looks along n
function lights(S) {
  const sun = new THREE.Vector3(...S.LAND.sun).normalize().toArray(), solid = S.boxes.filter((b) => !b.pane), at = lighter(solid, quick(solid, S.ground), sun), day = C(S.LAND.light), dark = C(S.LAND.shade);
  return (p, n) => { const [sky, sunny] = at(p.map((v, i) => v + n[i] * OUT), n); return dark.clone().lerp(day, sunny > 0 ? 1 : 0).multiplyScalar(0.5 + 0.7 * sky + (sunny > 0 ? 0.2 : 0)); };
}
// for landscape() in land.js: the light on the ground where a roof is over it, and null anywhere else
export function shelter(S) {
  const shade = lights(S);
  return (x, y, z) => {
    const roof = covered(S.LAND.roofs, x, Math.min(y, 1), z); if (!roof && !below(S.LAND.arches, x, y, z) && !inBurrow(S.LAND.burrows, x, z)) return null;
    if (roof) y = Math.min(y, roof.y0 - 0.5); // a wall is one triangle high, so its upper end is lit as it is under the roof, or daylight would run down it
    const [sx, sz] = S.ground.slope(x, z), l = Math.hypot(sx, 1, sz); return shade([x, y + 0.1, z], [-sx / l, 1 / l, -sz / l]).multiplyScalar(smooth(y, DARK, DARK + 20)); // nobody sees the bottom of a chasm
  };
}

const TALL = 2, DIM = C(0x35465a);
// a roof as triangles: its outline by marching squares, flat above and below, upright between
// `buried`: is a place inside the ice? Nobody sees it, so its light is not worked out: that is half of them
function slab(roof, shade, buried) {
  const CELL = roof.cell ?? 0.75, under = !/under|both/.test(roof.hide), top = !/top|both/.test(roof.hide), [x0, z0, x1, z1] = extent(roof), nx = Math.ceil((x1 - x0) / CELL) + 2, nz = Math.ceil((z1 - z0) / CELL) + 2, pos = [], nor = [], col = [], known = new Map();
  const X = (i) => x0 + (i - 1) * CELL, Z = (j) => z0 + (j - 1) * CELL, far = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) far.push(outside(roof, X(i), Z(j)));
  const put = (p, n) => { const k = [...p, ...n].map((v) => Math.round(v * 50)).join(); if (!known.has(k)) known.set(k, buried(p) ? DIM : shade(p, n).multiplyScalar(n[1] > 0 ? 0.8 : 1)); const c = known.get(k); pos.push(...p); nor.push(...n); col.push(c.r, c.g, c.b); };
  const rows = Math.max(1, Math.round((roof.y1 - roof.y0) / TALL));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const four = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => ({ x: X(a), z: Z(b), d: far[b * (nx + 1) + a] })); if (four.every((q) => q.d >= 0)) continue;
    const ring = [], cut = []; // what is left of the square, and where the outline comes in and goes out
    four.forEach((a, k) => { const b = four[(k + 1) % 4]; if (a.d < 0) ring.push([a.x, a.z]); if (a.d < 0 !== b.d < 0) { const t = a.d / (a.d - b.d), p = [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]; ring.push(p); cut.push([p, a.d < 0]); } });
    for (let k = 2; k < ring.length; k++) { if (under) for (const q of [ring[0], ring[k - 1], ring[k]]) put([q[0], roof.y0, q[1]], [0, -1, 0]); if (top) for (const q of [ring[0], ring[k], ring[k - 1]]) put([q[0], roof.y1, q[1]], [0, 1, 0]); }
    for (let k = 0; k < cut.length; k++) { // the side: from where the outline is left to where it is met again
      if (!cut[k][1]) continue; const a = cut[k][0], b = cut[(k + 1) % cut.length][0], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) continue;
      const n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l];
      for (let r = 0; r < rows; r++) { const lo = roof.y0 + (roof.y1 - roof.y0) * r / rows, hi = roof.y0 + (roof.y1 - roof.y0) * (r + 1) / rows; for (const [q, y] of [[a, lo], [a, hi], [b, lo], [b, lo], [a, hi], [b, hi]]) put([q[0], y, q[1]], n); }
    }
  }
  return piece(pos, nor, col);
}
function piece(pos, nor, col) { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }
// any shape of three.js, put in its place, with the light on each of its corners
function lit(geo, shade, tint) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, col = [], t = C(tint);
  for (let i = 0; i < p.count; i++) col.push(...shade([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)]).multiply(t).toArray());
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

// a dome over an oval, seen from inside: { pts: the two ends of its middle line, half, y0, y1 }
function dome({ pts, half, y0, y1 }, shade) {
  const AROUND = 72, UP = 14, pos = [], nor = [], col = [], spot = (i, j) => {
    const a = (i + 0.5) / AROUND * 2 * Math.PI, t = j / UP * Math.PI / 2, c = pts[+(Math.cos(a) > 0)], r = Math.cos(t) * half, n = [-Math.cos(a) * Math.cos(t) / half, -Math.sin(t) / (y1 - y0), -Math.sin(a) * Math.cos(t) / half], l = Math.hypot(...n);
    return [[c[0] + Math.cos(a) * r, y0 + Math.sin(t) * (y1 - y0), c[1] + Math.sin(a) * r], n.map((v) => v / l)];
  };
  const known = new Map(), put = (i, j) => { const k = i % AROUND * 100 + j; if (!known.has(k)) { const [p, n] = spot(i % AROUND, j); known.set(k, [p, n, shade(p.map((v, q) => v + n[q] * 1.6), n)]); } const [p, n, c] = known.get(k); pos.push(...p); nor.push(...n); col.push(c.r, c.g, c.b); };
  for (let j = 0; j < UP; j++) for (let i = 0; i < AROUND; i++) for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) put(a, b);
  return piece(pos, nor, col);
}
const path = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));

// `land`: what landscape() returned
export function ice(world, S, land) {
  const shade = lights(S), plain = new THREE.MeshLambertMaterial({ vertexColors: true }), add = (g, m) => world.add(new THREE.Mesh(g, m));
  const buried = ([x, y, z]) => S.ground.height(x, z) > y + 0.4;
  for (const r of S.LAND.roofs) add(slab(r, shade, buried), land.rock);
  for (const { pos, nor } of [...(S.LAND.arches ?? []).map(arch), ...(S.LAND.blocks ?? []).map(block), ...(S.LAND.burrows ?? []).map(burrow)]) { const col = []; for (let i = 0; i < pos.length; i += 3) col.push(...shade(pos.slice(i, i + 3), nor.slice(i, i + 3)).multiplyScalar(0.8).toArray()); add(piece(pos, nor, col), land.rock); }
  for (const d of S.LAND.domes ?? []) add(dome(d, shade), land.rock);
  for (const { pts, r, glow } of S.LAND.veins ?? []) { const g = new THREE.TubeGeometry(path(pts), pts.length * 3, r, 6); add(glow ? g : lit(g, shade, 0x6b4a52), glow ? new THREE.MeshBasicMaterial({ color: 0xd07a1e }) : plain); }
  for (const b of S.boxes) {
    if (!b.ice) continue; const mid = b.min.map((v, i) => (v + b.max[i]) / 2), size = b.min.map((v, i) => b.max[i] - v);
    if (b.ice === 'rib') { add(lit(new THREE.BoxGeometry(0.9, size[1], 1.1, 1, 4, 1).rotateY(b.turn).translate(...mid), shade, b.c), plain); continue; }
    const g = lit(new THREE.BoxGeometry(1, 1, 1, ...size.map((v) => Math.max(2, Math.ceil(v / 2.5)))).scale(...size).translate(...mid), shade, b.ice === 'fallen' ? 0xffffff : b.c); add(g, b.ice === 'fallen' ? land.rock : plain);
  }
}
