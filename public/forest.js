// Grows a forest level's look out of what the server lists in `wood` (level-forest.js): trunks, logs, boulders, standing stones,
// the great stump and the fallen giant are solid there and drawn here. Everything else here (ferns, grass, bushes, reeds, lily
// pads, leaves, vines, moss, glowing mushrooms) is only for show: people and shots pass through it, but for leaves in a room with Leaf Landing
// (leaf-landing.js). Where the trees and their leaves are is in forest-plan.js, which the server can read too.
// Plants of one kind are drawn in one go for each square of the map, and squares lost in the fog are skipped, so a phone can cope.
import * as THREE from 'three';
import * as A from './forest-art.js';
import { plan } from './forest-plan.js';
import { edge } from './forest-edge.js';

const TILE = 27; // metres along one square
const LAMPS = [[0, 0, 0x35e6ff], [-42, -40, 0xffc23f], [42, -38, 0xa678ff], [-40, 38, 0xff8a1f], [34, 36, 0x7cff6a]]; // the mushrooms are the colour of the nearest landmark, to find the way by

export function grow(S, wood, world, clockU) {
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
  const kind = (name, geo, mat, high_ = false, tall = false) => kinds.set(name, { geo, mat, high: high_, tall, tiles: new Map() }); // tall: a tower of a thing, skipped by how far off it is on the ground, or its square would be drawn from the middle of the map
  // `at` its foot, turned by [x, y, z] radians, stretched by [x, y, z], and tinted
  let cards = 0; // ivy and creepers hang flat on one wall and over one another: each a little further out than the one before, or they flicker
  const put = (name, at, turn, size, tint = 0xffffff) => {
    if (name === 'vine' || name === 'creeper') { const out = 0.009 * (cards++ % 6); at = [at[0] + Math.sin(turn[1]) * out, at[1], at[2] + Math.cos(turn[1]) * out]; }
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

  // ---------- the great stump and the fallen giant themselves: one of each ----------
  { const { x, z, r, g, top } = wood.stump;
    const side = A.shape(new THREE.CylinderGeometry(1, 1, 1, 40, 5, true).translate(0, 0.5, 0), ([a, y, b]) => { const t = Math.atan2(b, a), q = 1 + 0.035 * Math.sin(t * 13) + 0.14 * Math.exp(-y * 5) * (1 + Math.sin(t * 7)); return [Math.cos(t) * q, y, Math.sin(t) * q]; }, ([, y]) => 0.75 + 0.25 * y).scale(r, top - g + 1, r).translate(x, g - 1, z), uv = side.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 9);
    world.add(new THREE.Mesh(side, wooden), new THREE.Mesh(A.shape(new THREE.CircleGeometry(r * 1.02, 40).rotateX(-Math.PI / 2).translate(x, top + 0.01, z)), new THREE.MeshLambertMaterial({ map: A.rings() })));
  }
  { const { x0, x1, z, top, r } = wood.giant, long = (x1 - x0) / 2, mid = (x0 + x1) / 2, geo = A.log(), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 8);
    world.add(new THREE.Mesh(geo.scale(long + 0.2, 1.3, r).translate(mid, top - 1.28, z), wooden)); }

  const trees = plan(S, wood, put, tone); // the trunks, boughs, leaves and creepers

  // undergrowth, thinner on the trails
  const sow = (n, f) => { for (let i = 0; i < n; i++) { const x = some(-E, E), z = some(-E, E); f(x, z, high(x, z), far(x, z)); } };
  sow(3400, (x, z, y, t) => { if (t < some(1.4, 3.4) || wet(x, z) && y < 0.12 || inside(x, z)) return; const k = some(0.6, 1.25); put('fern', [x, y - 0.03, z], [0, rnd() * 6, 0], [k, k * some(0.7, 1), k], foliage()); });
  sow(5200, (x, z, y, t) => { if (rnd() > 0.25 + t / 3 || y < 0.1 || inside(x, z)) return; const k = some(0.6, 1.3); put('grass', [x, y - 0.04, z], [0, rnd() * 6, 0], [k, k * some(0.5, 1), k], tone(some(0.16, 0.26), some(0.15, 0.4), some(0.55, 0.85))); });
  sow(1500, (x, z, y, t) => { if (t < 2.6 || y < 0.15 || inside(x, z, 0.6)) return; const k = some(0.7, 1.35); put('bush', [x, y - 0.1, z], [0, rnd() * 6, 0], [k, k * 0.85, k], foliage()); });
  const pads = [], layer = (x, z, r) => { const under = pads.filter((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + r).map((p) => p[3]); let n = 0; while (under.includes(n)) n++; pads.push([x, z, r, n]); return n; }; // lily pads that overlap lie on one another
  for (const b of bogs) {
    for (let i = 0; i < b.r * 13; i++) { const a = rnd() * 6.3, r = b.r * some(0.8, 1.06), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, y = high(x, z); if (y < -0.45 || y > 0.3 || far(x, z) < 1.6 || Math.sin(a * 3 + b.x) < -0.3) continue; put('reed', [x, y - 0.05, z], [0, rnd() * 6, 0], [1, some(0.6, 1.1), 1], tone(some(0.13, 0.22), 0.3, some(0.55, 0.8))); }
    for (let i = 0; i < b.r * 2.4; i++) { const x = b.x + some(-1, 1) * b.r, z = b.z + some(-1, 1) * b.r; if (!under(x, z) || high(x, z) > -0.12) continue; const n = 1 + Math.floor(rnd() * 4); for (let j = 0; j < n; j++) { const k = some(0.16, 0.42), u = x + some(-0.9, 0.9), v = z + some(-0.9, 0.9); put('lily', [u, b.y + 0.012 + 0.006 * layer(u, v, k * 1.1), v], [0, rnd() * 6, 0], [k, 1, k], tone(some(0.22, 0.32), 0.42, some(0.2, 0.34))); } }
  }
  // mushrooms that glow beside the trails, a few together
  for (const t of wood.trails) for (let i = 1; i < t.length; i++) { const [ax, az] = t[i - 1], [bx, bz] = t[i], len = Math.hypot(bx - ax, bz - az); for (let k = 2; k < len; k += some(4, 8)) { const s = (rnd() < 0.5 ? -1 : 1) * some(2, 3), x = ax + (bx - ax) * k / len - (bz - az) / len * s, z = az + (bz - az) * k / len + (bx - ax) / len * s;
    if (high(x, z) < 0.12 || inside(x, z)) continue; const c = lamp(x, z); for (let j = 0, n = 2 + Math.floor(rnd() * 4); j < n; j++) { const q = some(0.18, 0.55), u = x + some(-0.6, 0.6), v = z + some(-0.6, 0.6); put('shroom', [u, high(u, v) - 0.03, v], [some(-0.2, 0.2), rnd() * 6, 0], [q, q * some(0.9, 1.5), q], c); } } }

  // leaves on top of every trunk, last, so that the rest of the forest stays as it was. Those right under a walkway get flat ones
  trees.tops();
  const brink = wood.wall ? edge({ S, wood, world, clockU, kind, put, tone }) : null; // the wall round the forest and what stands behind it

  const meshes = [], c = new THREE.Color();
  for (const [name, k] of kinds) for (const list of k.tiles.values()) {
    const m = new THREE.InstancedMesh(k.geo, k.mat, list.length);
    list.forEach(([mat, tint], i) => { m.instanceMatrix.array.set(mat, i * 16); m.setColorAt(i, c.set(tint)); });
    m.computeBoundingSphere(); m.name = name; m.userData.high = k.high; if (k.tall) { const at = m.boundingSphere.center; m.userData.wide = 4 + Math.max(...list.map(([q]) => Math.hypot(q[12] - at.x, q[14] - at.z))); } world.add(m); meshes.push(m);
  }
  // Once a frame: `sight` is how far the fog lets anyone see from the camera, or Infinity for the view from above, which leaves the treetops out.
  return { update(camera, sight) { brink?.update(camera, sight); for (const m of meshes) { const b = m.boundingSphere; m.visible = sight === Infinity ? !m.userData.high : (m.userData.wide ? Math.hypot(camera.position.x - b.center.x, camera.position.z - b.center.z) < m.userData.wide + sight : camera.position.distanceTo(b.center) < b.radius + sight); } } };
}
