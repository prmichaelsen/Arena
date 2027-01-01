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
const GUESS = C(0x5b7289), DIM = C(0x35465a); // the light under the ice before it is worked out, and where nobody sees it
// shade(p, n): the colour of the light on a place that looks along n
function lights(S) {
  const sun = new THREE.Vector3(...S.LAND.sun).normalize().toArray(), solid = S.boxes.filter((b) => !b.pane), at = lighter(solid, quick(solid, S.ground), sun), day = C(S.LAND.light), dark = C(S.LAND.shade);
  return (p, n) => { const [sky, sunny] = at(p.map((v, i) => v + n[i] * OUT), n); return dark.clone().lerp(day, sunny > 0 ? 1 : 0).multiplyScalar(0.5 + 0.7 * sky + (sunny > 0 ? 0.2 : 0)); };
}
// for landscape() in land.js: where a roof is over the ground, GUESS, and null anywhere else. What light there really is, ice() works out from `later`
export function shelter(S) {
  const later = [], under = (x, y, z, k) => {
    const roof = covered(S.LAND.roofs, x, Math.min(y, 1), z); if (!roof && !below(S.LAND.arches, x, y, z) && !inBurrow(S.LAND.burrows, x, z)) return null;
    if (roof) y = Math.min(y, roof.y0 - 0.5); // a wall is one triangle high, so its upper end is lit as it is under the roof, or daylight would run down it
    later.push([k, x, y, z]); return GUESS.clone().multiplyScalar(smooth(y, DARK, DARK + 20)); // nobody sees the bottom of a chasm
  };
  return Object.assign(under, { later });
}
function* floor(S, shade, later, { hue, relight }) {
  for (const [k, x, y, z] of later) { const [sx, sz] = S.ground.slope(x, z), l = Math.hypot(sx, 1, sz); shade([x, y + 0.1, z], [-sx / l, 1 / l, -sz / l]).multiplyScalar(smooth(y, DARK, DARK + 20)).toArray(hue, k * 3); yield; }
  relight();
}

const TALL = 2;
// a roof as triangles: its outline by marching squares, flat above and below, upright between
function slab(roof) {
  const CELL = roof.cell ?? 1.1, under = !/under|both/.test(roof.hide), top = !/top|both/.test(roof.hide), [x0, z0, x1, z1] = extent(roof), nx = Math.ceil((x1 - x0) / CELL) + 2, nz = Math.ceil((z1 - z0) / CELL) + 2, pos = [], nor = [], put = (p, n) => { pos.push(...p); nor.push(...n); };
  const X = (i) => x0 + (i - 1) * CELL, Z = (j) => z0 + (j - 1) * CELL, far = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) far.push(outside(roof, X(i), Z(j)));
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
  return piece(pos, nor);
}
function piece(pos, nor) { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }
// The light on every corner takes a second or two to work out, and much longer on a phone. So each shape is drawn in one shade at first, and its
// light is worked out in short pieces between the frames, corner by corner: `light(p, n)` gives its colour. Corners that lie together share one.
function* paint(g, light) {
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 3), known = new Map();
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)], up = [n.getX(i), n.getY(i), n.getZ(i)], k = [...at, ...up].map((v) => Math.round(v * 50)).join();
    if (!known.has(k)) { known.set(k, light(at, up)); yield; }
    known.get(k).toArray(out, i * 3);
  }
  g.attributes.color.array.set(out); g.attributes.color.needsUpdate = true;
}
function bare(geo) { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) GUESS.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
// does the jobs one after the other, for as long as `world` is the one in play; where a frame takes long anyway the pieces are longer too, or it would never be done
function work(world, jobs) {
  let last = performance.now();
  const go = () => {
    if (!world.parent) return; const now = performance.now(), end = now + Math.min(60, Math.max(8, (now - last) * 0.3)); last = now;
    while (jobs.length && performance.now() < end) if (jobs[0].next().done) jobs.shift();
    if (jobs.length) setTimeout(go, 4);
  };
  setTimeout(go, 0);
}

// a dome over an oval, seen from inside: { pts: the two ends of its middle line, half, y0, y1 }
function dome({ pts, half, y0, y1 }) {
  const AROUND = 72, UP = 14, pos = [], nor = [], spot = (i, j) => {
    const a = (i + 0.5) / AROUND * 2 * Math.PI, t = j / UP * Math.PI / 2, c = pts[+(Math.cos(a) > 0)], r = Math.cos(t) * half, n = [-Math.cos(a) * Math.cos(t) / half, -Math.sin(t) / (y1 - y0), -Math.sin(a) * Math.cos(t) / half], l = Math.hypot(...n);
    return [[c[0] + Math.cos(a) * r, y0 + Math.sin(t) * (y1 - y0), c[1] + Math.sin(a) * r], n.map((v) => v / l)];
  };
  const put = (i, j) => { const [p, n] = spot(i % AROUND, j); pos.push(...p); nor.push(...n); };
  for (let j = 0; j < UP; j++) for (let i = 0; i < AROUND; i++) for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) put(a, b);
  return piece(pos, nor);
}
const path = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));

// `land`: what landscape() returned; `later`: what shelter() left to be done
export function ice(world, S, land, later = []) {
  const shade = lights(S), plain = new THREE.MeshLambertMaterial({ vertexColors: true }), jobs = [], tinted = (c) => { const t = C(c); return (p, n) => shade(p, n).multiply(t); };
  const add = (geo, m, light) => { const g = light ? bare(geo) : geo; if (light) jobs.push(paint(g, light)); world.add(new THREE.Mesh(g, m)); };
  // the light on a roof. Half of its corners are inside the ice: nobody sees them, so theirs is not worked out. Its top is as bright as the snow beside it
  const roof = (p, n) => (S.ground.height(p[0], p[2]) > p[1] + 0.4 ? DIM : shade(p, n).multiplyScalar(n[1] > 0 ? 0.8 : 1));
  for (const r of [...S.LAND.roofs].sort((a, b) => Math.abs(a.y1) - Math.abs(b.y1))) add(slab(r), land.rock, roof); // those that are a canyon's floor first
  for (const { pos, nor } of [...(S.LAND.arches ?? []).map(arch), ...(S.LAND.blocks ?? []).map(block), ...(S.LAND.burrows ?? []).map(burrow)]) add(piece(pos, nor), land.rock, (p, n) => shade(p, n).multiplyScalar(0.8));
  for (const d of S.LAND.domes ?? []) add(dome(d), land.rock, (p, n) => shade(p.map((v, k) => v + n[k] * 1.6), n));
  for (const { pts, r, glow } of S.LAND.veins ?? []) add(new THREE.TubeGeometry(path(pts), pts.length * 3, r, 6), glow ? new THREE.MeshBasicMaterial({ color: 0xd07a1e }) : plain, glow ? null : tinted(0x6b4a52));
  for (const b of S.boxes) {
    if (!b.ice) continue; const mid = b.min.map((v, i) => (v + b.max[i]) / 2), size = b.min.map((v, i) => b.max[i] - v);
    if (b.ice === 'rib') { add(new THREE.BoxGeometry(0.9, size[1], 1.1, 1, 4, 1).rotateY(b.turn).translate(...mid), plain, tinted(b.c)); continue; }
    const fallen = b.ice === 'fallen'; add(new THREE.BoxGeometry(1, 1, 1, ...size.map((v) => Math.max(2, Math.ceil(v / 2.5)))).scale(...size).translate(...mid), fallen ? land.rock : plain, tinted(fallen ? 0xffffff : b.c));
  }
  if (later.length) jobs.unshift(floor(S, shade, later, land)); work(world, jobs); return jobs;
}
