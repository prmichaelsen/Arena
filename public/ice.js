// @scry.entry
// id: code.arena-ice-look~fa0ed95d
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:rendering", "rendering", "topic:lighting", "lighting"]
// summary: >
//   Puts the picture of ArenaCraft's ice level together: the roofs of ice, smooth along the outline their boxes are cut from, bridges, fallen ice, the nest's
//   trunks and the icicles, sorted into squares of the map without what nobody can see, and works out the light on all of it. Also: shelter(), marching squares,
//   ceiling, baked light, indoor ground light, amber light, boxes marked `ice`, look: 'ice', tiles, hidden triangles, world.userData.lit.
// rationale: >
//   land.js lights the ground as if nothing were over it, so a hall would be as bright as a canyon.
// applies: >
//   changing how the ice level looks or is lit, adding a kind of thing to it
// seeded_questions:
//   - "How are roofs on the ice level drawn?"
//   - "Why is the ground dark under a roof of ice?"
//   - "ice level light look file"
//   - "How are triangles saved on the ice level?"
// @scry.entry.end
// Only the picture: people and shots meet the boxes (ice-roof.js, ice-east-base.js). What it is made of is in ice-skin.js.
import * as THREE from 'three';
import { below } from './ice-arch.js';
import { burrow, inBurrow } from './ice-burrow.js';
import { inShaft, shaft } from './ice-shaft.js';
import { archEdges, boxEdges, hangers, hull } from './ice-hang.js';
import { doors, grip, ribs, trunks, vein } from './ice-nest.js';
import { apart } from './apart.js';
import { arch, block, plane, sheet } from './ice-pieces.js';
import { covered, extent, near, outside } from './ice-roof.js';
import { grow, nest, resin, skin } from './ice-skin.js';
import { lighter, quick } from './bunker.js';
import { lip } from './lip-look.js';
import { mode } from './performance-mode.js';

const DARK = -36, smooth = (v, lo, hi) => THREE.MathUtils.smoothstep(v, lo, hi);
const C = (x) => new THREE.Color(x), OUT = 0.45; // looked at from this far out: a roof's boxes are steps, and stand out from its smooth side by up to that
const GUESS = C(0x6f8ba0), DIM = C(0x35465a); // the light under the ice before it is worked out, and where nobody sees it
const THROUGH = C(0x5f9fb4), EMBER = C(0xa8764a); // what comes through the ice of a roof in the glacier, and what the nest's amber gives in its half
// shade(p, n): the colour of the light on a place that looks along n
function lights(S) {
  const sun = new THREE.Vector3(...S.LAND.sun).normalize().toArray(), solid = S.boxes.filter((b) => !b.pane && !b.limb), at = lighter(solid, quick(solid, S.ground), sun), day = C(S.LAND.light), dark = C(S.LAND.shade), own = C(0);
  return (p, n) => {
    const [sky, sunny] = at(p.map((v, i) => v + n[i] * OUT), n), c = dark.clone().lerp(day, sunny > 0 ? 1 : 0).multiplyScalar(0.3 + 0.9 * sky + (sunny > 0 ? 0.2 : 0)), shut = 1 - smooth(sky, 0.15, 0.6); // `shut`: how little of the sky is seen
    own.copy(THROUGH).lerp(EMBER, nest(p[0], p[2])).multiplyScalar(shut * (0.34 - 0.12 * n[1]) * smooth(p[1], -40, -9)); return c.add(own);
  };
}
// for landscape() in land.js: where a roof is over the ground, GUESS, and null anywhere else. What light there really is, ice() works out from `later`
export function shelter(S) {
  const later = [], within = inside(S), under = (x, y, z, k) => {
    const roof = covered(S.LAND.roofs, x, Math.min(y, 1), z); if (!roof && !below(S.LAND.arches, x, y, z) && !inBurrow(S.LAND.burrows, x, z) && !inShaft(S.LAND.shafts, x, z)) return null;
    if (roof) y = Math.min(y, roof.y0 - 0.5); // a wall is one triangle high, so its upper end is lit as it is under the roof, or daylight would run down it
    later.push([k, x, y, z]); return GUESS.clone().multiplyScalar(smooth(y, DARK, DARK + 20)); // nobody sees the bottom of a chasm
  };
  const { x: X, z: Z, step, w, h } = S.GRID, known = new Int8Array(h.length), buried = (i, j) => { const k = j * w + i; known[k] ||= within(X + i * step, h[k] + 0.3, Z + j * step) ? 1 : 2; return known[k] === 1; };
  return Object.assign(under, { later, skin, round: 0.8, hidden: (i, j) => buried(i, j) && buried(i + 1, j) && buried(i, j + 1) && buried(i + 1, j + 1), lump: (y) => y > 15.2 || y < -40 });
}
// inside(S)(x, y, z): whether a place is within the ice of a roof, and not only just
function inside(S) {
  return (x, y, z) => near(S.LAND.roofs, x, z).some((r) => y > r.y0 + 0.04 && y < r.y1 - 0.04 && outside(r, x, z) < -0.3);
}
function* floor(S, shade, later, { hue, relight }) {
  for (const [k, x, y, z] of later) { const [sx, sz] = S.ground.slope(x, z), l = Math.hypot(sx, 1, sz); shade([x, y + 0.1, z], [-sx / l, 1 / l, -sz / l]).multiplyScalar(smooth(y, DARK, DARK + 20)).toArray(hue, k * 3); yield; }
  relight();
}

const TALL = 3;
// a roof as triangles: its outline by marching squares, flat above and below, upright between. `edges`: where its lower edge is, for the icicles
function slab(roof, edges) {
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
      const n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]; if (under && roof.y0 > -1) edges.push([...a, ...b, roof.y0, n[0], n[2]]);
      for (let r = 0; r < rows; r++) { const lo = roof.y0 + (roof.y1 - roof.y0) * r / rows, hi = roof.y0 + (roof.y1 - roof.y0) * (r + 1) / rows; for (const [q, y] of [[a, lo], [a, hi], [b, lo], [b, lo], [a, hi], [b, hi]]) put([q[0], y, q[1]], n); }
    }
  }
  return { pos, nor };
}
// The light on every corner takes a second or two to work out, and much longer on a phone. So each shape is drawn in one shade at first, and its
// light is worked out in short pieces between the frames, corner by corner. `runs`: [how many corners, light(p, n)], one after the other. Corners that lie together share one.
function* paint(g, runs) {
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 3); let i = 0; const seen = new Map();
  for (const [count, light] of runs) {
    if (!seen.has(light)) seen.set(light, new Map()); const known = seen.get(light);
    for (const end = i + count; i < end; i++) {
      const at = [p.getX(i), p.getY(i), p.getZ(i)], up = [n.getX(i), n.getY(i), n.getZ(i)], k = [...at, ...up].map((v, j) => Math.round(v * (j < 3 ? 50 : 4))).join();
      if (!known.has(k)) { known.set(k, light(at, up)); yield; }
      known.get(k).toArray(out, i * 3);
    }
  }
  g.attributes.color.array.set(out); g.attributes.color.needsUpdate = true;
}
// does the jobs one after the other, for as long as `world` is the one in play; where a frame takes long anyway the pieces are longer too, or it would never be done
function work(world, jobs) {
  let last = performance.now();
  const go = () => {
    if (!world.parent) return; const now = performance.now(), end = now + Math.min(60, Math.max(8, (now - last) * 0.3)); last = now;
    while (jobs.length && performance.now() < end) if (jobs[0].next().done) jobs.shift();
    if (jobs.length) setTimeout(go, 4); else world.userData.lit = true;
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
  return { pos, nor };
}
function box({ min: [a, b, c], max: [d, e, f] }) { // cut into pieces of 2.5 m
  const { pos, nor, quad } = sheet(), P = (...q) => plane(quad, ...q, 2.5);
  P([a, e, f], [d, e, f], [d, e, c], [a, e, c]); P([a, b, c], [d, b, c], [d, b, f], [a, b, f]); P([a, b, f], [d, b, f], [d, e, f], [a, e, f]); P([d, b, c], [a, b, c], [a, e, c], [d, e, c]); P([d, b, f], [d, b, c], [d, e, c], [d, e, f]); P([a, b, c], [a, b, f], [a, e, f], [a, e, c]);
  return { pos, nor };
}

// Nobody can look further than 115 m in there, nor down into the tunnels from far away, so what is further off than that is left out: `list` of [mesh, metres, metres].
// Who looks on from above the ice sees all. It is decided as a frame is drawn and holds from the next one on
function unseen(world, list) {
  const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.frustumCulled = false; world.add(m);
  m.onBeforeRender = (_r, _s, { matrixWorld: { elements: e } }) => { const all = e[13] > 22; for (const [mesh, a, b] of list) { const { center: c, radius } = mesh.geometry.boundingSphere, d = Math.hypot(c.x - e[12], c.z - e[14]) - radius; mesh.visible = all || d < Math.min(a, b); } };
}

// Everything of one stuff that stands on the same square of the map is one shape, so that what lies behind the eye is not drawn. Above and below the canyons' floor are
// apart. Triangles that nobody can see are left out: those that look into the ground, or lie within the ice of a roof
const TILE = 36;
function sorter(S) {
  const within = inside(S), tiles = new Map(), dark = (x, y, z) => S.ground.height(x, z) > y + 0.25 || within(x, y, z);
  const put = (stuff, { pos, nor, grain }, light, sift = true) => {
    for (let t = 0; t < pos.length; t += 9) {
      const m = [0, 1, 2].map((k) => (pos[t + k] + pos[t + 3 + k] + pos[t + 6 + k]) / 3), n = [0, 1, 2].map((k) => (nor[t + k] + nor[t + 3 + k] + nor[t + 6 + k]) / 3 * 0.3), at = (v, c) => dark(...[0, 1, 2].map((k) => (v ? pos[t + c + k] * 0.9 + m[k] * 0.1 : m[k]) + n[k]));
      if (sift && at(0) && at(1, 0) && at(1, 3) && at(1, 6)) continue;
      const key = `${stuff} ${Math.floor(m[0] / TILE)} ${Math.floor(m[2] / TILE)} ${m[1] < -1.6}`; let g = tiles.get(key); if (!g) tiles.set(key, g = { stuff, deep: m[1] < -1.6, pos: [], nor: [], grain: [], runs: [] });
      for (let k = t; k < t + 9; k++) { g.pos.push(pos[k]); g.nor.push(nor[k]); if (grain) g.grain.push(grain[k]); }
      const run = g.runs.at(-1); if (run?.[1] === light) run[0] += 3; else g.runs.push([3, light]);
    }
  };
  return { put, tiles };
}

// `land`: what landscape() returned; `later`: what shelter() left to be done
export function ice(world, S, land, later = []) {
  const shade = lights(S), jobs = [grow()], { put, tiles } = sorter(S), edges = [], L = S.LAND, inAir = (l) => (p, n) => (S.ground.height(p[0], p[2]) > p[1] + 0.4 ? DIM : l(p, n));
  // a canyon's floor is ground in one place and the roof of a tunnel in the next, and so are its walls: both have the same light
  const open = (p, n) => { const [x, y, z] = p.map((v, k) => v + n[k] * 0.6); return n[1] > -0.5 && y > -0.1 && !covered(L.roofs, x, y, z) && !below(L.arches, x, y, z) ? land.shine(x, p[1], z).clone() : shade(p, n); }, lit = inAir(shade), same = inAir(open), far = (p, n) => shade(p.map((v, k) => v + n[k] * 1.6), n), dark = (p, n) => shade(p, n).addScalar(0.08);
  const own = apart(-0.02), rock = (shape, light = lit, sift) => put('ice', own(shape), light, sift), limb = (shape) => put('resin', shape, dark, false);
  for (const r of L.roofs) rock(slab(r, edges), same);
  for (const a of L.arches ?? []) { rock(arch(a)); edges.push(...archEdges(a)); }
  for (const b of L.blocks ?? []) rock(block(b));
  for (const q of S.lips) rock(lip(q));
  for (const b of L.burrows ?? []) rock(burrow(b));
  for (const s of L.shafts ?? []) { const { inner, outer } = shaft(s); rock(inner); rock(outer, same); }
  for (const d of L.domes ?? []) rock(dome(d), far, false);
  for (const t of L.tubes ?? []) hull(t, { ice: (s) => { rock(s); edges.push(...boxEdges({ min: [t.x - 3.55, t.y - 1.3, t.from], max: [t.x + 3.55, t.y, t.to] })); }, hoop: (s, east) => (east > 0.3 ? limb(s) : rock(s)) });
  for (const b of S.boxes) {
    if (b.ice === 'fallen') { rock(box(b)); if (Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]) > 20 && b.max[1] < 0.1) edges.push(...boxEdges(b)); }
  }
  (L.veins ?? []).forEach((v, k) => { const s = vein(S, v, k), at = v.pts[v.pts.length >> 1]; if (nest(at[0], at[2]) > 0.25) limb(s); else rock(s, lit, false); });
  for (const f of [trunks, ribs, doors, grip]) f(S, limb);
  if (!mode.on) hangers(S, edges, { ice: (s) => rock(s, shade, false), dark: limb });
  const stuffs = new Map(), made = (k) => { if (!stuffs.has(k)) stuffs.set(k, k === 'ice' ? land.rock : resin(land.clockU)); return stuffs.get(k); };
  const tilesDrawn = []; for (const { stuff, deep, pos, nor, grain, runs } of tiles.values()) {
    const g = new THREE.BufferGeometry(), put3 = (k, a) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)), col = new Float32Array(pos.length); for (let i = 0; i < col.length; i += 3) GUESS.toArray(col, i);
    put3('position', pos); put3('normal', nor); put3('color', col); if (stuff === 'resin') put3('grain', grain); jobs.push(paint(g, runs)); const m = new THREE.Mesh(g, made(stuff)); world.add(m); g.computeBoundingSphere(); tilesDrawn.push([m, stuff === 'resin' ? 130 : Infinity, deep ? 90 : Infinity]);
  }
  unseen(world, tilesDrawn);
  if (later.length) jobs.splice(1, 0, floor(S, shade, later, land)); work(world, jobs); return jobs;
}
