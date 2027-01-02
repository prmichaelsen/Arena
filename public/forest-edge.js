// @scry.entry
// id: code.arena-forest-edge-look~9fca16d4
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:map-boundary", "map-boundary", "topic:fog", "fog", "topic:rendering", "rendering"]
// summary: >
//   How the edge of ArenaCraft's Mirewood looks: the mossy stone wall that people get onto by rocket jump, the tall trees and thicket that stand shoulder to shoulder
//   behind it, and the fog that fills that forest, so that from the wall one sees a few metres into it and nothing more. Inside the map the fog is as it was. Also:
//   forest-edge.js, hedge, thicket, dense forest, HAZE, hazy(), depth fog, stone wall, masonry, ivy, giant trunks, fog wall.
// rationale: >
//   The trees at the edge are one solid, so they have to look as if nobody could squeeze through, and what lies behind them must not be seen.
// applies: >
//   changing how Mirewood's wall or the forest behind it looks, making its fog thicker or thinner, a frame rate that falls at the edge of Mirewood
// seeded_questions:
//   - "How is the wall round Mirewood drawn?"
//   - "Why can nobody see through the trees at Mirewood's edge?"
//   - "fog in the forest behind the mirewood wall"
// @scry.entry.end
// The solids are in forest-wall.js, and the server sends the wall's stretches as `wood.wall`. Everything is planted in the same squares as the rest of the forest
// (forest.js), so squares lost in the fog are skipped.
import * as THREE from 'three';
import * as A from './forest-art.js';

const HAZE = 5; // metres into the trees from where nothing but fog is seen
const { some, rnd } = A;

// old stones of all sizes, one on the other, with dark gaps and moss
const masonry = () => A.picture('masonry', 512, 512, (g, w, h) => {
  g.fillStyle = 'hsl(80,12%,15%)'; g.fillRect(0, 0, w, h);
  const rows = 7, tall = h / rows;
  for (let j = 0; j < rows; j++) { let x = some(0, 60); const from = x; while (x < from + w - 20) { const wide = Math.min(some(62, 128), from + w - x), l = some(38, 60), y = j * tall;
    for (const at of [x, x - w]) { // a stone: a rounded block, lighter at its top
      const q = (k, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(at + 3 + k, y + 3 + k, wide - 6 - 2 * k, tall - 6 - 2 * k, 16); g.fill(); }; q(0, `hsl(70,9%,${l - 14}%)`); q(4, `hsl(64,8%,${l}%)`); q(11, `hsl(60,7%,${l + 6}%)`); }
    x += wide; } }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `hsla(${some(50, 100)},${some(6, 24)}%,${some(16, 74)}%,0.28)`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, some(1, 5), some(1, 4), rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 150; i++) { g.fillStyle = `hsla(${some(82, 112)},${some(26, 42)}%,${some(22, 38)}%,0.33)`; const x = some(30, w - 30); g.beginPath(); g.ellipse(x, rnd() * h, some(6, 28), some(4, 15), rnd() * 3, 0, 7); g.fill(); }
});

// The fog among the trees, added to a material: the further past `out` metres from the middle a thing is, the more of it is fog, whoever looks from where.
function hazy(m, out, clockU) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r); s.uniforms.hazeClock = clockU;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float hazeClock;').replace('#include <fog_fragment>', `#include <fog_fragment>
      #ifdef USE_FOG
      { vec3 at = cameraPosition + vFogAt * mat3(viewMatrix); float in_ = max(abs(at.x), abs(at.z)) - ${out.toFixed(1)}, t = hazeClock;
        in_ += 1.4 * sin(at.x * 0.37 + at.y * 0.29 + t * 0.23) * sin(at.z * 0.33 - at.y * 0.17 - t * 0.19); // it drifts
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(-2.4, ${HAZE.toFixed(1)}, in_)); }
      #endif`);
  };
  m.customProgramCacheKey = () => `${key} hazy${out}`; return m;
}

// one stretch of the wall: its face. Its top, which is where people stand, comes after
function stretch([x0, z0, x1, z1, top], E, high, parts) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wob = (x, y, z) => 0.13 + 0.1 * Math.sin(x * 1.9 + y * 1.3) * Math.sin(z * 1.7 - y * 0.9) + 0.06 * Math.sin((x + z) * 3.1 + y * 2.3);
  const sides = []; if (cz < -E && Math.abs(cx) < E) sides.push([x0, x1, 0, z1, 1]); if (cz > E && Math.abs(cx) < E) sides.push([x1, x0, 0, z0, -1]); if (cx < -E && Math.abs(cz) < E) sides.push([z1, z0, 2, x1, 1]); if (cx > E && Math.abs(cz) < E) sides.push([z0, z1, 2, x0, -1]);
  const grid = (n, rows, at) => { const base = parts.pos.length / 3; for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) { const [p, uv, c] = at(i, j); parts.pos.push(...p); parts.uv.push(...uv); parts.col.push(c, c * 1.06, c * 0.9); if (i < n && j < rows - 1) { const a = base + j * (n + 1) + i; parts.index.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } } };
  const N = 4, ROWS = 7;
  for (const [a, b, axis, face, s] of sides) grid(N, ROWS, (i, j) => { // from the foot up
    const k = a + (b - a) * i / N, [x, z] = axis ? [face, k] : [k, face], foot = high(Math.max(-E + 0.2, Math.min(E - 0.2, x)), Math.max(-E + 0.2, Math.min(E - 0.2, z))) - 0.7, y = foot + (top - foot) * j / (ROWS - 1), out = j === ROWS - 1 ? 0.06 : wob(x, y, z);
    return [axis ? [x + s * out, y, z] : [x, y, z + s * out], [(k + (s < 0 ? 50 : 0)) / 4.4, y / 4.4], 0.5 + 0.5 * (y - foot) / (top - foot)];
  });
  parts.moss.push([x0, z0, x1, z1, top]);
}

// Calls kind(name, shape, material, high) for what it needs, put(...) for each plant, and adds the wall to `world`. Returns what to do once a frame.
export function edge({ S, wood, world, clockU, kind, put, tone }) {
  A.dice(8111); const E = wood.edge, OUT = Math.max(...wood.wall.map((w) => w[2])), high = (x, z) => S.ground.height(x, z), foliage = () => tone(some(0.2, 0.33), some(0.15, 0.4), some(0.34, 0.62));
  const topAt = (x, z) => wood.wall.find(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)?.[4] ?? wood.wall[0][4];

  // ---------- the wall ----------
  const parts = { pos: [], uv: [], col: [], index: [], moss: [] };
  for (const w of wood.wall) stretch(w, E, high, parts);
  const mesh = (p, map) => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['pos', 3], ['uv', 2], ['col', 3]]) g.setAttribute({ pos: 'position', uv: 'uv', col: 'color' }[k], new THREE.Float32BufferAttribute(p[k], n)); g.setIndex(p.index); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map, vertexColors: true })); m.name = 'forest wall'; world.add(m); return m; };
  mesh(parts, masonry());
  { // its top: trodden moss, drawn exactly where feet are, and a riser where one stretch is higher than the next
    const t = { pos: [], uv: [], col: [], index: [] }, quad = (...c) => { const b = t.pos.length / 3; for (const [x, y, z, l = 1] of c) { t.pos.push(x, y, z); t.uv.push((x + y) / 5, (z + y) / 5); t.col.push(0.36 * l, 0.43 * l, 0.22 * l); } t.index.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    for (const [x0, z0, x1, z1, y] of parts.moss) { const l = some(0.85, 1.1), ix0 = x0 === E && z0 > -E - 0.1 && z1 < E + 0.1 ? E - 0.07 : x0, ix1 = x1 === -E && z0 > -E - 0.1 && z1 < E + 0.1 ? -E + 0.07 : x1, iz0 = z0 === E && x0 > -E - 0.1 && x1 < E + 0.1 ? E - 0.07 : z0, iz1 = z1 === -E && x0 > -E - 0.1 && x1 < E + 0.1 ? -E + 0.07 : z1; // a little over the face below
      quad([ix0, y + 0.004, iz0, l], [ix1, y + 0.004, iz0, l], [ix1, y + 0.004, iz1, l], [ix0, y + 0.004, iz1, l]);
      const d = y - 0.5; quad([ix0, y, iz0, 0.95], [ix0, d, iz0, 0.8], [ix1, d, iz0, 0.8], [ix1, y, iz0, 0.95]); quad([ix1, y, iz1, 0.95], [ix1, d, iz1, 0.8], [ix0, d, iz1, 0.8], [ix0, y, iz1, 0.95]); quad([ix0, y, iz1, 0.95], [ix0, d, iz1, 0.8], [ix0, d, iz0, 0.8], [ix0, y, iz0, 0.95]); quad([ix1, y, iz0, 0.95], [ix1, d, iz0, 0.8], [ix1, d, iz1, 0.8], [ix1, y, iz1, 0.95]); }
    mesh(t, A.soil());
  }
  const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]], place = ([dx, dz], k, far) => [dx ? dx * far : k, dz ? dz * far : k], facing = ([dx, dz]) => Math.atan2(-dx, -dz);
  for (const d of SIDES) { // ivy down its face, tufts along its rim and boulders at its foot
    for (let k = -E + 0.6; k < E; k += some(0.9, 2.6)) { const [x, z] = place(d, k, E - 0.24), y = topAt(...place(d, k, E + 1)); put('vine', [x, y + 0.03, z], [0, facing(d), 0], [some(1.1, 2.4), some(1.2, 4.6), 1], tone(some(0.2, 0.32), some(0.15, 0.4), some(0.5, 0.8))); }
    for (let k = -E; k < E; k += some(1.2, 3.4)) { const [x, z] = place(d, k, E + some(0.3, 3.4)), s = some(0.45, 0.85); put(rnd() < 0.55 ? 'grass' : 'fern', [x, topAt(x, z) - 0.03, z], [0, rnd() * 6, 0], [s, s * some(0.5, 0.8), s], tone(some(0.18, 0.28), 0.3, some(0.5, 0.75))); }
  }

  // ---------- the trees behind it, shoulder to shoulder ----------
  const bark = A.bark(), lit = (r, g, b, o) => hazy(new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), vertexColors: true, ...o }), OUT, clockU); // the light of the level, worked out beforehand: these trees fill the whole picture for whoever stands on the wall, and light is half of what a point of them costs
  const cards = { alphaTest: 0.4, side: THREE.DoubleSide }, wooden = lit(0.29, 0.34, 0.49, { map: bark }), leafy = lit(0.55, 0.67, 0.94, { map: A.leaves(), ...cards }), hung = lit(0.3, 0.38, 0.55, { map: A.vine(), ...cards });
  { const g = A.trunk(false, 9, 6), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 7); kind('giant', g, wooden, false, true); } // 46 m and more: bark that is not stretched
  kind('thicket', A.bush(), leafy, false, true); kind('thick leaves', A.spray(), leafy, false, true); kind('thick crown', A.spray(), leafy, true, true); kind('creeper', A.curtain(), hung);
  // row by row: how far in, how thick, how far apart. A third one would be all fog
  const rows = [[0.95, 0.72, 0.95, 1.95], [3, 0.7, 1, 2.3]];
  for (const d of SIDES) for (const [n, [deep, r0, r1, apart]] of rows.entries()) for (let k = -OUT - deep; k < OUT + deep; k += apart * some(0.86, 1.1)) {
    const r = some(r0, r1), [x, z] = place(d, k, OUT + deep + some(-0.15, 0.25)), y = topAt(...place(d, Math.max(-OUT + 0.1, Math.min(OUT - 0.1, k)), OUT - 1)) - 1.2, tall = some(46, 52);
    put('giant', [x, y, z], [0, rnd() * 6.3, 0], [r, tall, r], tone(some(0.06, 0.12), 0.14, some(0.34, 0.6)));
    const [bx, bz] = place(d, k + apart / 2, OUT + deep + 0.35); // and the gap beside it is grown shut
    for (let j = 0; j < (n ? 1 : 2); j++) put('thicket', [bx + some(-0.3, 0.3), y + 1.05 + j * some(0.9, 1.3), bz + some(-0.3, 0.3)], [0, rnd() * 6, 0], [some(1.5, 2.1), some(1.5, 2.2), some(1.5, 2.1)], foliage());
    for (let j = 0; j < (n ? 1 : 3); j++) put('thick leaves', [bx + some(-0.6, 0.6), y + 3.6 + j * some(1.9, 2.6), bz + d[1] * 0.5 + some(0, 0.5) * d[1]], [some(-0.5, 0.5), rnd() * 6, some(-0.4, 0.4)], [some(2.2, 3.2), 2, some(2.2, 3.2)], foliage());
    if (!n && rnd() < 0.75) { const [vx, vz] = place(d, k + some(-0.7, 0.7), OUT + 0.22); put('creeper', [vx, y + some(3.5, 8), vz], [0, facing(d), 0], [some(0.8, 1.7), some(2.4, 5), 1], foliage()); }
    for (let j = 0; j < 2; j++) put('thick crown', [...place(d, k + some(-1, 1), OUT + deep + some(2, 3.2))].reduce((a, v, i) => (i ? [a, y + 11 + j * 6 + some(-2, 3), v] : v), 0), [some(-0.3, 0.3), rnd() * 6, 0], [some(4, 5.6), 2.6, some(4, 5.6)], foliage());
  }
  // behind the last row there is fog and nothing else
  const g = new THREE.BufferGeometry(), far = OUT + HAZE + 1.4, pos = [], index = []; [[-far, -far], [far, -far], [far, far], [-far, far]].forEach(([x, z]) => pos.push(x, -2, z, x, 60, z)); for (let i = 0; i < 4; i++) { const a = i * 2, b = (i + 1) % 4 * 2; index.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); const back = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: S.fog.colour, fog: false, side: THREE.DoubleSide })); back.frustumCulled = false; back.name = 'fog behind the trees'; world.add(back);
  return { update(camera, sight) { back.visible = sight !== Infinity && Math.max(Math.abs(camera.position.x), Math.abs(camera.position.z)) < far; } };
}
