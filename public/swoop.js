// How a level with `look: 'swoop'` (Vantage V2) is drawn: platforms and bridges as one pearl-white build, a floor in half
// steps, and a hull that tapers away under the edge. The shapes come from vantage2-plan.js, which the boxes people stand on
// are cut from too. The canopies, piers, bridge spans, the tower, the claws of the rim and the cover are Meshy models
// (agent/design/mocks/vantage-v2/); until they have loaded, or if they do not, plain blocks stand in their place.
import * as THREE from 'three';
import { fetchModel } from './stands.js';
import { deck, uppers, ramps, rampWide, rampHigh, floor, rounded, lightAt, PIECES, CLAWS, HALF_SIZE, CORNER } from './vantage2-plan.js';
import { outline, flat, wall, loops, field, rounder } from './swoop-shapes.js';

const PEARL = 0x9ba3b0, WALK = 0x5d6b84, GRAPHITE = 0x3a4352, WARM = [0.85, 0.46, 0.14], COOL = [0.36, 0.56, 0.75];
const FLOOR = { plain: 0x3a4f74, rim: 0x44587c, step: 0x4d5470, lounge: 0x6d5560, rise: 0x52699a, court: 0x2c3a56 }; // the floor's colours: warm down in the lounges, paler up on the rises
const FAR = { pier: 45, nest: 45, span: 55 }, VEC = new THREE.Vector3();
// The rim of every deck, from its top inwards and down: metres outside its edge, metres below its top, what it is made of from there on.
const RIM = [[-0.6, 0.008, 'shell'], [-0.12, -0.05, 'shell'], [0, -0.2, 'shell'], [0, -0.34, 'light'], [0, -0.46, 'shell'], [-0.2, -0.72, 'shell'], [-0.9, -0.98, 'dark'], [-1.6, -1.04, 'dark']];

export function swoop(world, boxes, art) {
  const out = { shell: [], light: [], dark: [], walk: [], floor: [] }, tint = { light: [], floor: [] }, inside = [];
  const lay = (pts, hex) => { const c = new THREE.Color(hex); out.floor.push(...pts); for (let i = 0; i < pts.length; i += 3) tint.floor.push(c.r, c.g, c.b); };
  const add = (kind, pts, colour) => { out[kind].push(...pts); if (kind === 'light') for (let i = 0; i < pts.length; i += 3) tint.light.push(...(colour ?? lightAt(pts[i], pts[i + 2]))); };

  // ---------- decks: a flat top, and the rim round it ----------
  const plate = (l, thick = 1) => {
    const f = field(l, 2, RIM[0][0] + 0.15); for (const [p, d] of f.top) { out.walk.push(...p); inside.push(d); }
    for (const [p] of f.top.toReversed()) out.dark.push(p[0], p[1] - 1.02 * thick, p[2]); // its underside
    for (const loop of f.edges.map((e) => rounder(l, e, RIM[0][0]))) for (let r = 1; r < RIM.length; r++) add(RIM[r - 1][2], wall(loop.map((q) => [RIM[r - 1], RIM[r]].map(([o, y]) => [q.x + q.nx * (o - RIM[0][0]), q.y + y * thick, q.z + q.nz * (o - RIM[0][0])]))));
  };
  plate(deck); uppers.forEach((l) => plate(l));
  for (const b of boxes.filter((x) => x.part === 'bridge')) { // over the trenches
    const [cx, cz, w, d] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2, b.max[0] - b.min[0], b.max[2] - b.min[2]];
    plate({ sd: (x, z) => rounded(x, z, cx, cz, w / 2, d / 2, 0.6), y: () => b.max[1] + 0.02, area: [b.min[0] - 2, b.max[0] + 2, b.min[2] - 2, b.max[2] + 2] }, 0.6);
  }
  for (const r of ramps) { // ribbons
    const n = 26, at = (t, side, o, y) => { const half = rampWide(r, t) / 2 + o; return [r.a[0] + (r.b[0] - r.a[0]) * t, rampHigh(r, t) + 0.02 + y, r.a[2] + side * half]; }, way = Math.sign(r.b[0] - r.a[0]);
    for (let i = 0; i < n; i++) {
      const t = i / n, u = (i + 1) / n;
      const quad = (kind, a, b, c, d) => { const p = [a, b, c, a, c, d]; add(kind, p.flat()); return p; };
      for (const s of [way, -way]) for (let k = 1; k < RIM.length; k++) { const [o, y, kind] = RIM[k - 1], [p, q] = RIM[k], e = [at(t, s, o, y), at(u, s, o, y), at(u, s, p, q), at(t, s, p, q)]; quad(kind, ...(s === way ? e.reverse() : e)); }
      const o = RIM[0][0], top = [at(t, way, o, 0), at(u, way, o, 0), at(u, -way, o, 0), at(t, -way, o, 0)]; quad('walk', ...top); for (let k = 0; k < 6; k++) inside.push(-9);
      const [io, iy] = RIM.at(-1); quad('dark', at(t, -way, io, iy), at(u, -way, io, iy), at(u, way, io, iy), at(t, way, io, iy));
    }
  }

  // ---------- the floor ----------
  const courts = boxes.filter((b) => b.part === 'court');
  (function spread(s, lounge, up) {
    const base = s.h === 0 && !lounge, holes = s.in.map((c) => outline(...c.at)); if (base) holes.push(...loops(courts));
    lay(flat(outline(...s.at), holes, s.h), base ? FLOOR.plain : !lounge ? FLOOR.rim : up ? FLOOR.rise : s.h < -0.5 ? FLOOR.lounge : FLOOR.step);
    for (const c of s.in) {
      const ring = outline(...c.at), up = c.h > s.h, rises = c.h > 0, [low, high] = [Math.min(c.h, s.h), Math.max(c.h, s.h)], deep = (!base && !lounge) || rises ? COOL.map((v) => v * (c.h > 1 ? 0.45 : 0.8)) : WARM; // the hills have many steps, so theirs are dim
      const strip = (kind, o0, y0, o1, y1, colour) => add(kind, wall(ring.map((q) => [[q.x + q.nx * o0, y0, q.z + q.nz * o0], [q.x + q.nx * o1, y1, q.z + q.nz * o1]]), !up), colour), d = up ? 1 : -1;
      strip('shell', 0, high + 0.012, 0.03 * d, high - 0.1); strip('light', 0.03 * d, high - 0.1, 0.03 * d, high - 0.17, deep); strip('dark', 0.03 * d, high - 0.17, 0.02 * d, low); // the light runs along every half step
      strip('shell', -0.22 * d, high + 0.012, 0, high + 0.012); // a pale edge, so that a step is seen from above
      spread(c, lounge || base, rises);
    }
  })(floor, false, false);
  for (const loop of loops(courts)) { // the walls of the courts, down from the floor
    add('dark', wall(loop.map((q) => [[q.x, 0, q.z], [q.x, -7, q.z]]), true)); add('light', wall(loop.map((q) => [[q.x - q.nx * 0.01, -0.12, q.z - q.nz * 0.01], [q.x - q.nx * 0.01, -0.2, q.z - q.nz * 0.01]]), true));
    add('shell', wall(loop.map((q) => [[q.x + q.nx * 0.3, 0.012, q.z + q.nz * 0.3], [q.x, 0.012, q.z]]), true));
  }
  for (const b of courts) {
    const [x0, , z0] = b.min, [x1, y, z1] = b.max, c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
    lay([0, 1, 2, 0, 2, 3].flatMap((i) => [c[i][0], y, c[i][1]]), FLOOR.court);
    add('dark', wall([...c, c[0]].map(([x, z]) => [[x, y, z], [x, -7, z]])));
    for (const [ax, az, bx, bz] of b.rim ?? []) { const across = ax === bx ? [0.06, 0] : [0, 0.06]; const p = [[ax - across[0], az - across[1]], [ax + across[0], az + across[1]], [bx + across[0], bz + across[1]], [bx - across[0], bz - across[1]]], q = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]; add('light', q.flatMap((i) => [p[i][0], y + 0.015, p[i][1]]), COOL.map((v) => v * 0.6)); }
  }

  // ---------- the hull: a lip, a dark seam with light in it, then long curves in and down to a point ----------
  const HULL = [[0, -0.9, 'shell'], [0.5, -1.05, 'shell'], [1.3, -1.8, 'shell'], [1.5, -2.9, 'shell'], [0.9, -3.9, 'dark'], [-0.4, -4.1, 'light'], [-0.5, -4.6, 'dark'], [0.6, -5, 'shell'], [0.2, -7, 'shell'], [-3, -11, 'shell'], [-9, -15, 'shell'], [-18, -18.5, 'dark'], [-19, -19.6, 'light'], [-19.4, -20.2, 'dark'], [-20, -21, 'shell'],
    [-34, -26, 'shell'], [-52, -30.5, 'dark'], [-53, -31.6, 'light'], [-53.5, -32.2, 'dark'], [-55, -33, 'shell'], [-80, -40, 'shell'], [-104, -49, 'dark'], [-105, -50.4, 'light'], [-105.4, -51, 'dark'], [-108, -53, 'shell'], [-122, -70, 'shell'], [-131, -98, 'shell'], [-136.6, -150, 'shell']];
  const ring = ([o]) => outline(0, 0, HALF_SIZE + o, HALF_SIZE + o, Math.max(CORNER + o * 0.75, 0.3 + (HALF_SIZE + o) * 0.6 * Math.min(1, -Math.min(o, 0) / 90)), 16, 12); // rounder and rounder on the way down
  for (let i = 1; i < HULL.length; i++) { const a = ring(HULL[i - 1]), b = ring(HULL[i]); add(HULL[i - 1][2], wall(a.map((p, k) => [[p.x, HULL[i - 1][1], p.z], [b[k].x, HULL[i][1], b[k].z]]))); }

  // the shoulders of the claws: they come out of the edge, curl over it and go down into the claw, with a light along the top
  const OVER = [[-0.6, -1.02], [0.8, -0.96], [2, -1.02], [3, -1.3], [3.7, -1.85], [4.05, -2.6], [4.1, -3.6]];
  for (const { x, z, nx, nz } of CLAWS) {
    const at = ([o, y], side) => [x + nx * o - nz * side, y, z + nz * o + nx * side], half = (i) => 1.55 + 0.2 * Math.min(i, 2);
    for (let i = 1; i < OVER.length; i++) {
      const [a, b] = [OVER[i - 1], OVER[i]], [h, k] = [half(i - 1), half(i)], low = ([o, y]) => [Math.min(o, 3.2), y - 1.6];
      const quad = (kind, ...q) => add(kind, [q[0], q[1], q[2], q[0], q[2], q[3]].flat());
      quad('shell', at(a, 0.16), at(a, h), at(b, k), at(b, 0.16)); quad('shell', at(a, -h), at(a, -0.16), at(b, -0.16), at(b, -k));
      const up = ([o, y]) => [o, y + 0.02]; quad('light', at(up(a), -0.16), at(up(a), 0.16), at(up(b), 0.16), at(up(b), -0.16));
      quad('shell', at(a, h), at(low(a), h), at(low(b), k), at(b, k)); quad('shell', at(b, -k), at(low(b), -k), at(low(a), -h), at(a, -h));
    }
  }

  // ---------- into the world ----------
  const geometry = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; };
  const mapped = (g, per) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / per; uv[i * 2 + 1] = p.getZ(i) / per; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  const put = (g, m) => { const x = new THREE.Mesh(g, m); world.add(x); return x; };
  const shell = geometry(out.shell); shell.computeVertexNormals(); put(shell, new THREE.MeshLambertMaterial({ color: PEARL }));
  const dark = geometry(out.dark); dark.computeVertexNormals(); put(dark, new THREE.MeshLambertMaterial({ color: GRAPHITE }));
  const lit = geometry(out.light); lit.setAttribute('color', new THREE.Float32BufferAttribute(tint.light, 3)); put(lit, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(0.85) }));
  const ground = mapped(geometry(out.floor), 6); ground.computeVertexNormals(); ground.setAttribute('color', new THREE.Float32BufferAttribute(tint.floor, 3)); put(ground, new THREE.MeshLambertMaterial({ vertexColors: true, map: art, emissive: FLOOR.plain, emissiveMap: art, emissiveIntensity: 0.1 }));
  const walk = mapped(geometry(out.walk), 6); walk.computeVertexNormals(); walk.setAttribute('inside', new THREE.Float32BufferAttribute(inside, 1)); put(walk, walkway(art));

  // ---------- the models ----------
  const plain = new THREE.Group(); world.add(plain);
  const blocks = boxes.filter((b) => b.part === 'piece' || b.part === 'cover');
  const stand = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: PEARL }), blocks.length); stand.frustumCulled = false;
  blocks.forEach((b, i) => { const s = b.max.map((v, k) => v - b.min[k]); stand.setMatrixAt(i, new THREE.Matrix4().makeScale(...s).setPosition(...b.min.map((v, k) => v + s[k] / 2))); }); plain.add(stand);
  const cover = blocks.filter((b) => b.part === 'cover').flatMap(pods), fins = CLAWS.map(({ x, z, nx, nz }) => placed({ at: [x - nx * 4.2, -28.6, z - nz * 4.2], size: [16, 26.6, 3.4], turn: Math.atan2(-nz, nx) })), names = [...new Set(PIECES.map((p) => p.piece)), 'low', 'tall', 'fin'];
  Promise.all(names.map((n) => fetchModel(`v2-${n}`))).then((all) => {
    if (!world.parent) return; // the level has changed meanwhile
    const file = Object.fromEntries(names.map((n, i) => { const m = {}; all[i].scene.traverse((x) => { if (x.isMesh) m[x.name] = x; }); return [n, m]; }));
    const skin = (n, colour) => new THREE.MeshLambertMaterial({ map: file[n].near.material.map, color: new THREE.Color().setScalar(0.52), emissiveMap: file[n].near.material.emissiveMap, emissive: colour, emissiveIntensity: 0.95 });
    for (const p of PIECES) {
      const lod = new THREE.LOD(), m = skin(p.piece, new THREE.Color(...lightAt(p.at[0], p.at[2])).lerp(new THREE.Color(0xffffff), 0.25));
      lod.addLevel(new THREE.Mesh(file[p.piece].near.geometry, m), 0); lod.addLevel(new THREE.Mesh(file[p.piece].far.geometry, m), FAR[p.piece] ?? 75);
      lod.matrixAutoUpdate = false; lod.matrix.copy(placed(p)); world.add(lod);
    }
    const many = (n, list) => { // in groups of those that stand near one another, each drawn coarser from 62 m on, and not at all when out of view
      const m = skin(n, new THREE.Color(0xbfe4ff));
      for (const [at, g] of groups(list, 36)) {
        const lod = new THREE.LOD(); lod.position.copy(at); [['near', 0], ['far', 62]].forEach(([k, from]) => { const x = new THREE.InstancedMesh(file[n][k].geometry, m, g.length); g.forEach((q, i) => x.setMatrixAt(i, q)); x.computeBoundingSphere(); lod.addLevel(x, from); }); world.add(lod);
      }
    };
    many('low', cover.filter((c) => c.piece === 'low').map((c) => c.m)); many('tall', cover.filter((c) => c.piece === 'tall').map((c) => c.m)); many('fin', fins);
    stand.dispose(); stand.geometry.dispose(); stand.material.dispose(); world.remove(plain);
  }).catch((e) => console.warn('Vantage V2 stays in plain blocks', e));
}

// The top of the decks: a darker walk with a pale margin that follows the edge, and thin seams that run along it further in.
function walkway(art) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, map: art });
  m.onBeforeCompile = (s) => {
    s.uniforms.pearl = { value: new THREE.Color(PEARL) }; s.uniforms.walk = { value: new THREE.Color(WALK) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float inside; varying float vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = -inside;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIn; uniform vec3 pearl, walk;').replace('#include <map_fragment>', `
      vec3 grain = texture2D(map, vMapUv).rgb; float g = dot(grain, vec3(0.3333)), w = fwidth(vIn) + 0.004;
      float on = smoothstep(1.25 - w, 1.25 + w, vIn);
      diffuseColor.rgb = mix(pearl, walk * (0.72 + 0.75 * g), on);
      float seam = 1.0 - smoothstep(0.04, 0.04 + w, abs(vIn - 1.25)); seam = max(seam, 0.6 * (1.0 - smoothstep(0.03, 0.03 + w, abs(mod(vIn - 1.25, 3.2) - 1.6))) * on);
      diffuseColor.rgb *= 1.0 - 0.75 * seam;`);
  };
  m.customProgramCacheKey = () => 'swoop-walk';
  return m;
}

// Where a piece of the plan stands, as a matrix for a model that is 1 by 1 by 1. A span leans along its length by its slope.
function placed({ at, size, turn, slope = 0, mirror = [1, 1] }) {
  const lean = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, slope, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  return new THREE.Matrix4().makeTranslation(...at).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(lean).multiply(new THREE.Matrix4().makeScale(size[0] * mirror[0], size[1], size[2] * mirror[1]));
}
// A piece of cover as one model, or as several in a row when it is long and thin.
function pods({ min, max }) {
  const [w, h, d] = max.map((v, i) => v - min[i]), along = w > d, long = Math.max(w, d), thin = Math.min(w, d), piece = h < 1.8 ? 'low' : 'tall', n = Math.max(1, Math.round(long / (Math.max(thin, 1.1) * 2.1)));
  return Array.from({ length: n }, (_, i) => { const s = (i + 0.5) / n * long; return { piece, m: placed({ at: along ? [min[0] + s, min[1], (min[2] + max[2]) / 2] : [(min[0] + max[0]) / 2, min[1], min[2] + s], size: [thin, h, long / n + (n > 1 ? 0.06 : 0)], turn: along ? Math.PI / 2 : 0 }) }; });
}
// Splits a list of places into groups of those in the same square of the map: [[its middle, the places from there]].
function groups(list, wide) {
  const g = new Map();
  for (const m of list) { VEC.setFromMatrixPosition(m); const at = new THREE.Vector3(Math.round(VEC.x / wide) * wide, 0, Math.round(VEC.z / wide) * wide), k = `${at.x} ${at.z}`; if (!g.has(k)) g.set(k, [at, []]); g.get(k)[1].push(m.clone().premultiply(new THREE.Matrix4().makeTranslation(-at.x, 0, -at.z))); }
  return [...g.values()];
}
