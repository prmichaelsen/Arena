// Grows a forest level's look out of what the server lists in `wood` (level-forest.js): trunks, logs, boulders, standing stones,
// the great stump and the fallen giant are solid there and drawn here. Everything else here (ferns, grass, bushes, reeds, lily
// pads, leaves, vines, moss, glowing mushrooms) is only for show: people and shots pass through it.
// Plants of one kind are drawn in one go for each square of the map, and squares lost in the fog are skipped, so a phone can cope.
import * as THREE from 'three';
import * as A from './forest-art.js';
import { leafless } from './walks.js';
import { topLeaves } from './treetops.js';

const TILE = 27; // metres along one square
const LAMPS = [[0, 0, 0x35e6ff], [-42, -40, 0xffc23f], [42, -38, 0xa678ff], [-40, 38, 0xff8a1f], [34, 36, 0x7cff6a]]; // the mushrooms are the colour of the nearest landmark, to find the way by

export function grow(S, wood, world, clockU) {
  A.dice(4711);
  const { rnd, some } = A, high = (x, z) => S.ground.height(x, z), E = wood.edge, bogs = S.bogs;
  const wet = (x, z, m = 0) => bogs.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + m), under = (x, z) => wet(x, z) && high(x, z) < bogs[0].y;
  const far = (x, z) => { // how far the nearest trail is
    let best = 99; for (const t of wood.trails) for (let i = 1; i < t.length; i++) { const [ax, az] = t[i - 1], dx = t[i][0] - ax, dz = t[i][1] - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k)); } return best;
  };
  const inside = (x, z, m = 0.3) => S.boxes.some((b) => x > b.min[0] - m && x < b.max[0] + m && z > b.min[2] - m && z < b.max[2] + m && b.max[1] < 30);

  // ---------- the ground, on the same triangles people walk on ----------
  {
    const g = S.GRID, geo = new THREE.BufferGeometry(), pos = [], uv = [], col = [], index = [], c = new THREE.Color(), to = new THREE.Color();
    for (let j = 0; j < g.d; j++) for (let i = 0; i < g.w; i++) {
      const x = g.x + i * g.step, z = g.z + j * g.step, y = g.h[j * g.w + i], [sx, sz] = S.ground.slope(x, z), t = far(x, z);
      pos.push(x, y, z); uv.push(x / 7, z / 7);
      c.setRGB(0.2, 0.3, 0.11).lerp(to.setRGB(0.33, 0.36, 0.13), 0.5 + 0.5 * Math.sin(x * 0.21) * Math.cos(z * 0.17)); // moss
      c.lerp(to.setRGB(0.3, 0.21, 0.13), 0.75 * Math.max(0, 1 - t / 2.8)); // trodden earth
      c.lerp(to.setRGB(0.2, 0.18, 0.13), Math.min(0.7, Math.hypot(sx, sz) * 0.5)); // bare banks
      if (wet(x, z, 3)) c.lerp(to.setRGB(0.09, 0.09, 0.055), Math.max(0, Math.min(1, 1.1 - y * 1.6))); // mud
      col.push(c.r, c.g, c.b);
      if (i < g.w - 1 && j < g.d - 1) { const k = j * g.w + i; index.push(k, k + g.w, k + 1, k + 1, k + g.w, k + g.w + 1); }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(index); geo.computeVertexNormals();
    world.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: A.soil(), vertexColors: true })));
  }
  { // the water: every pool in one picture, so that pools that overlap look like one. Not see-through, so legs vanish in it
    const m = new THREE.MeshPhongMaterial({ map: A.scum(), color: 0xc8d6c4, specular: 0x9fb3ad, shininess: 42 });
    m.onBeforeCompile = (s) => { s.uniforms.clockU = clockU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool; uniform float clockU;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + 0.09 / (1.0 + 0.004 * dot(vViewPosition, vViewPosition)) * vec3(sin(vPool.x * 2.1 + clockU * 0.9) + sin(vPool.y * 3.3 - clockU * 0.7), 0.0, cos(vPool.y * 2.4 + clockU * 0.8) + sin(vPool.x * 4.1 + clockU * 0.5)));`); };
    for (const b of bogs) {
      const geo = new THREE.CircleGeometry(b.r, 40).rotateX(-Math.PI / 2).translate(b.x, b.y, b.z), p = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9);
      world.add(new THREE.Mesh(geo, m));
    }
  }

  // ---------- planting ----------
  const kinds = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), R = new THREE.Euler();
  const kind = (name, geo, mat, high_ = false) => kinds.set(name, { geo, mat, high: high_, tiles: new Map() });
  // `at` its foot, turned by [x, y, z] radians, stretched by [x, y, z], and tinted
  const open = leafless(S.walks, S.pads), HANGS = new Set(['crown', 'spray', 'vine', 'branch']); // leaves keep clear of walkways in the trees
  const put = (name, at, turn, size, tint = 0xffffff) => {
    if (HANGS.has(name) && open(...at, name === 'vine' ? 1 : name === 'branch' ? 2 : Math.max(size[0], size[2]), name === 'crown')) return;
    plantAt(name, at, turn, size, tint);
  };
  const plantAt = (name, at, turn, size, tint) => {
    const k = kinds.get(name), key = `${Math.floor((at[0] + E) / TILE)} ${Math.floor((at[2] + E) / TILE)}`; if (!k.tiles.has(key)) k.tiles.set(key, []);
    k.tiles.get(key).push([M.compose(P.set(...at), Q.setFromEuler(R.set(turn[0], turn[1], turn[2], 'YXZ')), Z.set(...size)).toArray(), tint]);
  };
  const sway = (m, much) => { m.onBeforeCompile = (s) => { s.uniforms.clockU = clockU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clockU;').replace('#include <begin_vertex>', `#include <begin_vertex>
    transformed.xz += ${much.toFixed(3)} * position.y * vec2(sin(clockU * 0.9 + instanceMatrix[3].x + instanceMatrix[3].z * 0.4), cos(clockU * 0.7 + instanceMatrix[3].z));`);
    A.bothSides(s); };
    m.customProgramCacheKey = () => `sway${much}`; return m; };
  const plant = (map, much = 0.05, o = {}) => sway(new THREE.MeshLambertMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, ...o }), much);
  const wooden = new THREE.MeshLambertMaterial({ map: A.bark(), vertexColors: true }), stony = new THREE.MeshLambertMaterial({ map: A.soil(), vertexColors: true }), leafy = plant(A.leaves(), 0.02), hung = plant(A.vine(), 0.06);
  kind('trunk', A.trunk(false), wooden); kind('dead', A.trunk(true), wooden); kind('log', A.log(), wooden); kind('rock', A.rock(), stony); kind('branch', A.branch(), wooden); kind('root', A.rock(), wooden);
  kind('bush', A.bush(), leafy); kind('spray', A.spray(), leafy); kind('crown', A.spray(), leafy, true); kind('vine', A.curtain(), hung);
  kind('fern', A.fern(), plant(A.frond(), 0.06)); kind('grass', A.cross(3, 1.1, 0.8), plant(A.blades(), 0.08)); kind('reed', A.cross(2, 0.9, 1.7), plant(A.reed(), 0.05));
  kind('lily', A.pad(), new THREE.MeshLambertMaterial({ vertexColors: true })); kind('shroom', A.shroom(), new THREE.MeshBasicMaterial({ vertexColors: true })); kind('light', new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  const tone = (h, s, l) => new THREE.Color().setHSL(h, s, l).getHex(), foliage = () => tone(some(0.17, 0.33), some(0.12, 0.45), some(0.55, 0.85));
  const lamp = (x, z) => LAMPS.reduce((a, b) => (Math.hypot(x - b[0], z - b[1]) < Math.hypot(x - a[0], z - a[1]) ? b : a))[2];

  const stand = []; // every trunk, for the leaves on its top
  const tree = (x, z, r, g, tall, dead) => {
    stand.push([x, z, r, g + tall, dead]);
    put(dead ? 'dead' : 'trunk', [x, g, z], [0, rnd() * 6.3, 0], [r * 1.1, tall, r * 1.1], tone(some(0.06, 0.12), 0.16, some(0.45, 0.8)));
    if (dead) { for (let i = 0; i < 3; i++) { const a = rnd() * 6.3, y = g + some(1.8, tall * 0.6); put('branch', [x, y, z], [0, a, some(0.1, 0.7)], [some(1, 2.2), 0.09, 0.09], 0xb0a898); if (rnd() < 0.6) put('vine', [x + Math.cos(a) * 0.9, y + 0.2, z - Math.sin(a) * 0.9], [0, rnd() * 6, 0], [some(0.5, 0.9), some(0.8, 1.7), 1], tone(0.2, 0.15, 0.75)); } return; }
    if (rnd() < 0.7) for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) { const a = rnd() * 6.3, y = g + some(1.5, 6); put('vine', [x + Math.sin(a) * r * 1.16, y, z + Math.cos(a) * r * 1.16], [0, a, 0], [r * some(0.9, 1.7), Math.min(y - g, some(1.6, 4)), 1], foliage()); } // ivy on the bark
    for (let i = 0, n = 3 + Math.floor(rnd() * 3); i < n; i++) { // boughs, with leaves at their ends and creepers hanging off them
      const a = rnd() * 6.3, y = g + some(4.4, 11), long = some(1.8, 4.2), up = some(-0.1, 0.45), ex = x + Math.cos(a) * long * 0.9, ez = z - Math.sin(a) * long * 0.9, ey = y + Math.sin(up) * long;
      put('branch', [x, y, z], [0, a, up], [long, r * 0.24, r * 0.24]); put('spray', [ex, ey, ez], [0, rnd() * 6, 0], [some(2.2, 3.8), 1.4, some(2.2, 3.8)], foliage());
      if (rnd() < 0.6) put('vine', [x + (ex - x) * 0.75, y + (ey - y) * 0.75, z + (ez - z) * 0.75], [0, rnd() * 6, 0], [some(0.6, 1.2), some(1.6, 4.2), 1], foliage());
    }
    const bunches = Array.from({ length: 4 }, () => [[x + some(-3, 3), g + some(10.5, Math.min(19, tall)), z + some(-3, 3)], [some(-0.3, 0.3), rnd() * 6, 0], [some(5, 8.5), 2.4, some(5, 8.5)], tone(some(0.2, 0.32), 0.3, some(0.35, 0.6))]);
    for (const b of bunches.sort((a, b) => a[0][1] - b[0][1]).slice(0, 2)) put('crown', ...b); // the lower two: the leaves on top, further down, stand in for the others, so that there is no more to draw
  };
  for (const [x, z, r, g, tall, dead] of wood.trees) tree(x, z, r, g, tall, dead);
  for (const [x, z, long, r, top, east] of wood.logs) { const s = [long, r * 1.02, r * 1.06], y = top - r * 1.02; put('log', [x, y, z], [0, east ? 0 : Math.PI / 2, 0], s, 0xb8b0a0); for (let i = 0; i < 3; i++) { const k = some(-0.8, 0.8) * long, o = r * (rnd() < 0.5 ? -1.05 : 1.05); put('fern', east ? [x + k, high(x + k, z + o), z + o] : [x + o, high(x + o, z + k), z + k], [0, rnd() * 6, 0], [1, 0.9, 1], foliage()); } }
  for (const [x, z, w, d, g, up] of wood.rocks) { put('rock', [x, g, z], [0, 0, 0], [w * 1.06, up, d * 1.06], tone(0.25, 0.08, some(0.5, 0.75))); if (rnd() < 0.5) put('vine', [x + w * 0.4, g + up, z + d * 1.06], [0.1, 0, 0], [1.1, up, 1], foliage()); }
  for (const [x, z, w, g, up] of wood.stones) {
    put('rock', [x, g, z], [0, 0, 0], [w * 1.05, up, w * 1.05], 0xa9b0ae); const a = Math.atan2(42 - x, -38 - z); // a rune facing the middle of the ring
    if (up > 2) for (const [q, y, sw, sh] of [[0, 0.62, 0.07, 0.24], [0.16, 0.7, 0.26, 0.02], [-0.14, 0.55, 0.22, 0.02]]) put('light', [x + Math.sin(a) * w * 1.13 + Math.cos(a) * q * w, g + up * y, z + Math.cos(a) * w * 1.13 - Math.sin(a) * q * w], [0, a, 0], [sw, sh * up, 0.12], 0xb48cff);
  }
  { const { x, z, r, g, top, steps } = wood.stump;
    const side = A.shape(new THREE.CylinderGeometry(1, 1, 1, 40, 5, true).translate(0, 0.5, 0), ([a, y, b]) => { const t = Math.atan2(b, a), q = 1 + 0.035 * Math.sin(t * 13) + 0.14 * Math.exp(-y * 5) * (1 + Math.sin(t * 7)); return [Math.cos(t) * q, y, Math.sin(t) * q]; }, ([, y]) => 0.75 + 0.25 * y).scale(r, top - g + 1, r).translate(x, g - 1, z), uv = side.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 9);
    world.add(new THREE.Mesh(side, wooden), new THREE.Mesh(A.shape(new THREE.CircleGeometry(r * 1.02, 40).rotateX(-Math.PI / 2).translate(x, top + 0.01, z)), new THREE.MeshLambertMaterial({ map: A.rings() })));
    for (const [dx, dz, i, up] of steps) { const a = 5.7 + i * 1.4; put('root', [x + dx * a, up - 1.6, z + dz * a], [0, 0, 0], [dx ? 0.8 : 1.6, 1.6, dx ? 1.6 : 0.8], 0x9a7a56); }
    for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283 + some(0, 0.2); put('vine', [x + Math.cos(t) * r * 1.05, top + 0.03, z + Math.sin(t) * r * 1.05], [0, Math.PI / 2 - t, 0], [some(1, 1.8), some(0.8, 3.4), 1], foliage()); }
    for (let i = 0; i < 12; i++) { const t = rnd() * 6.283; put('shroom', [x + Math.cos(t) * r * 1.12, g + some(0.1, 2.6), z + Math.sin(t) * r * 1.12], [0, 0, 0], [0.5, 0.5, 0.5], 0xffc23f); } }
  { const { x0, x1, z, top, r } = wood.giant, long = (x1 - x0) / 2, mid = (x0 + x1) / 2, geo = A.log(), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 8);
    world.add(new THREE.Mesh(geo.scale(long + 0.2, 1.3, r).translate(mid, top - 1.28, z), wooden));
    for (let x = x0 + 1; x < x1; x += some(0.8, 1.8)) { const s = rnd() < 0.5 ? -1 : 1; put('vine', [x, top - 0.25, z + s * r * 1.01], [s * -0.05, s > 0 ? 0 : Math.PI, 0], [some(0.8, 1.7), some(1, 3.4), 1], foliage()); if (rnd() < 0.3) put('fern', [x, top, z + s * 1.2], [0, rnd() * 6, 0], [0.6, 0.6, 0.6], foliage()); } }

  // over the old metal: ivy down its sides
  for (const b of S.boxes) if (!b.bare) for (const [n, at, turn] of [[b.max[0] - b.min[0], (k) => [b.min[0] + k, b.max[2] + 0.06], 0], [b.max[0] - b.min[0], (k) => [b.min[0] + k, b.min[2] - 0.06], Math.PI], [b.max[2] - b.min[2], (k) => [b.max[0] + 0.06, b.min[2] + k], Math.PI / 2], [b.max[2] - b.min[2], (k) => [b.min[0] - 0.06, b.min[2] + k], -Math.PI / 2]])
    for (let k = some(0.3, 1); k < n - 0.2; k += some(0.7, 2.4)) { const [x, z] = at(k); put('vine', [x, b.max[1] + 0.02, z], [0, turn, 0], [some(0.8, 1.6), Math.min(some(0.7, 3.2), b.max[1] - high(x, z)), 1], foliage()); }

  // the edge: a rocky bank hung with ivy, and more trees behind it
  for (let s = 0; s < 4; s++) for (let k = -E; k <= E; k += 2.6) {
    const o = E + 1.5, w = some(1.7, 2.6), [x, z] = [[k, -o], [k, o], [-o, k], [o, k]][s], g = high(Math.max(-E, Math.min(E, x)), Math.max(-E, Math.min(E, z)));
    put('rock', [x, g - 1, z], [0, 0, 0], [s < 2 ? w : 1.5, some(4, 8), s < 2 ? 1.5 : w], tone(0.24, 0.12, some(0.4, 0.62)));
    if (rnd() < 0.8) put('vine', [s < 2 ? x : x - Math.sign(x) * 1.62, g + some(2.5, 6), s < 2 ? z - Math.sign(z) * 1.62 : z], [0, [0, Math.PI, Math.PI / 2, -Math.PI / 2][s], 0], [some(1.4, 2.6), some(2, 5), 1], foliage());
    if (rnd() < 0.75) { const b = some(2.6, 6); tree(x + (s < 2 ? some(-1, 1) : Math.sign(x) * b), z + (s < 2 ? Math.sign(z) * b : some(-1, 1)), some(0.5, 1.2), g, some(16, 23), false); }
  }

  // undergrowth, thinner on the trails
  const sow = (n, f) => { for (let i = 0; i < n; i++) { const x = some(-E, E), z = some(-E, E); f(x, z, high(x, z), far(x, z)); } };
  sow(3400, (x, z, y, t) => { if (t < some(1.4, 3.4) || wet(x, z) && y < 0.12 || inside(x, z)) return; const k = some(0.6, 1.25); put('fern', [x, y - 0.03, z], [0, rnd() * 6, 0], [k, k * some(0.7, 1), k], foliage()); });
  sow(5200, (x, z, y, t) => { if (rnd() > 0.25 + t / 3 || y < 0.1 || inside(x, z)) return; const k = some(0.6, 1.3); put('grass', [x, y - 0.04, z], [0, rnd() * 6, 0], [k, k * some(0.5, 1), k], tone(some(0.16, 0.26), some(0.15, 0.4), some(0.55, 0.85))); });
  sow(1500, (x, z, y, t) => { if (t < 2.6 || y < 0.15 || inside(x, z, 0.6)) return; const k = some(0.7, 1.35); put('bush', [x, y - 0.1, z], [0, rnd() * 6, 0], [k, k * 0.85, k], foliage()); });
  for (const b of bogs) {
    for (let i = 0; i < b.r * 13; i++) { const a = rnd() * 6.3, r = b.r * some(0.8, 1.06), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, y = high(x, z); if (y < -0.45 || y > 0.3 || far(x, z) < 1.6 || Math.sin(a * 3 + b.x) < -0.3) continue; put('reed', [x, y - 0.05, z], [0, rnd() * 6, 0], [1, some(0.6, 1.1), 1], tone(some(0.13, 0.22), 0.3, some(0.55, 0.8))); }
    for (let i = 0; i < b.r * 2.4; i++) { const x = b.x + some(-1, 1) * b.r, z = b.z + some(-1, 1) * b.r; if (!under(x, z) || high(x, z) > -0.12) continue; const n = 1 + Math.floor(rnd() * 4); for (let j = 0; j < n; j++) { const k = some(0.16, 0.42); put('lily', [x + some(-0.9, 0.9), b.y + 0.015 + j * 0.002, z + some(-0.9, 0.9)], [0, rnd() * 6, 0], [k, 1, k], tone(some(0.22, 0.32), 0.42, some(0.2, 0.34))); } }
  }
  // mushrooms that glow beside the trails, a few together
  for (const t of wood.trails) for (let i = 1; i < t.length; i++) { const [ax, az] = t[i - 1], [bx, bz] = t[i], len = Math.hypot(bx - ax, bz - az); for (let k = 2; k < len; k += some(4, 8)) { const s = (rnd() < 0.5 ? -1 : 1) * some(2, 3), x = ax + (bx - ax) * k / len - (bz - az) / len * s, z = az + (bz - az) * k / len + (bx - ax) / len * s;
    if (high(x, z) < 0.12 || inside(x, z)) continue; const c = lamp(x, z); for (let j = 0, n = 2 + Math.floor(rnd() * 4); j < n; j++) { const q = some(0.18, 0.55), u = x + some(-0.6, 0.6), v = z + some(-0.6, 0.6); put('shroom', [u, high(u, v) - 0.03, v], [some(-0.2, 0.2), rnd() * 6, 0], [q, q * some(0.9, 1.5), q], c); } } }

  // leaves on top of every trunk, last, so that the rest of the forest stays as it was. Those right under a walkway get flat ones
  A.dice(6007);
  for (const [x, z, r, top, dead] of stand) topLeaves(dead ? 'dead' : S.walks?.floors.some((f) => top < f.y && top > f.y - 2.5 && x > f.x0 - 3 && x < f.x1 + 3 && z > f.z0 - 3 && z < f.z1 + 3) ? 'under' : open(x, top, z, 6, true) ? 'beside' : 'tree', x, top, z, r * (dead ? 0.28 : 0.68),
    (at, turn, size) => plantAt('crown', at, turn, size, dead ? tone(some(0.14, 0.2), some(0.14, 0.24), some(0.45, 0.65)) : tone(some(0.2, 0.32), 0.3, some(0.38, 0.62))));

  const meshes = [], c = new THREE.Color();
  for (const [name, k] of kinds) for (const list of k.tiles.values()) {
    const m = new THREE.InstancedMesh(k.geo, k.mat, list.length);
    list.forEach(([mat, tint], i) => { m.instanceMatrix.array.set(mat, i * 16); m.setColorAt(i, c.set(tint)); });
    m.computeBoundingSphere(); m.name = name; m.userData.high = k.high; world.add(m); meshes.push(m);
  }
  // Once a frame: `sight` is how far the fog lets anyone see from the camera, or Infinity for the view from above, which leaves the treetops out.
  return { update(camera, sight) { for (const m of meshes) { const b = m.boundingSphere; m.visible = sight === Infinity ? !m.userData.high : camera.position.distanceTo(b.center) < b.radius + sight; } } };
}
