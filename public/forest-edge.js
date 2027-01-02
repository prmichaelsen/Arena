// @scry.entry
// id: code.arena-forest-edge-look~9fca16d4
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:map-boundary", "map-boundary", "topic:fog", "fog", "topic:rendering", "rendering"]
// summary: >
//   How the edge of ArenaCraft's Mirewood looks: the bank of old stones that people get onto by rocket jump (forest-bank.js), the tall trees and thicket that stand
//   shoulder to shoulder behind it, and the fog that fills that forest, so that from the wall one sees a few metres into it and nothing more. Inside the map the fog is as it was. Also:
//   forest-edge.js, hedge, thicket, dense forest, HAZE, hazy(), depth fog, old stones, ivy, giant trunks, fog wall.
// rationale: >
//   The trees at the edge are one solid, so they have to look as if nobody could squeeze through, and what lies behind them must not be seen.
// applies: >
//   changing how Mirewood's wall or the forest behind it looks, making its fog thicker or thinner, a frame rate that falls at the edge of Mirewood
// seeded_questions:
//   - "How is the wall round Mirewood drawn?"
//   - "Why can nobody see through the trees at Mirewood's edge?"
//   - "fog in the forest behind the mirewood wall"
// @scry.entry.end
// The solids are in forest-wall.js, and the server sends each stone's as `wood.wall`. Everything is planted in the same squares as the rest of the forest
// (forest.js), so squares lost in the fog are skipped.
import * as THREE from 'three';
import * as A from './forest-art.js';
import { bank, topOf } from './forest-bank.js';

const HAZE = 5; // metres into the trees from where nothing but fog is seen
const { some, rnd } = A;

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

// Calls kind(name, shape, material, high) for what it needs, put(...) for each plant. Returns what to do once a frame.
export function edge({ S, wood, world, clockU, kind, put, tone }) {
  const E = wood.edge, OUT = Math.max(...wood.wall.map((w) => w[2])), high = (x, z) => S.ground.height(x, z), foliage = () => tone(some(0.2, 0.33), some(0.15, 0.4), some(0.34, 0.62));

  // ---------- the stones, where and as high as they were from the start (forest-bank.js), and the ivy on them ----------
  const old = bank(E, high, tone); for (const { at, turn, size, tint } of old.stones) put('rock', at, turn, size, tint); for (const { at, turn, size, tint } of old.ivy) put('vine', at, turn, size, tint);
  A.dice(8111);
  const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]], place = ([dx, dz], k, far) => [dx ? dx * far : k, dz ? dz * far : k], facing = ([dx, dz]) => Math.atan2(-dx, -dz);
  // how high the lowest stone is within a trunk's width of that spot along the edge: trees and thicket begin below it, so that nobody sees their feet or a gap over it
  const lowAt = (d, k) => Math.min(...[-1.5, -0.75, 0, 0.75, 1.5].map((q) => topOf(wood.wall, ...place(d, Math.max(-E, Math.min(E, k + q)), OUT - 1)) ?? Infinity));

  // ---------- the trees behind it, shoulder to shoulder ----------
  const bark = A.bark(), lit = (r, g, b, o) => hazy(new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), vertexColors: true, ...o }), OUT, clockU); // the light of the level, worked out beforehand: these trees fill the whole picture for whoever stands on the wall, and light is half of what a point of them costs
  const cards = { alphaTest: 0.4, side: THREE.DoubleSide }, wooden = lit(0.29, 0.34, 0.49, { map: bark }), leafy = lit(0.55, 0.67, 0.94, { map: A.leaves(), ...cards }), hung = lit(0.3, 0.38, 0.55, { map: A.vine(), ...cards });
  { const g = A.trunk(false, 9, 6), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 7); kind('giant', g, wooden, false, true); } // 46 m and more: bark that is not stretched
  kind('thicket', A.bush(), leafy, false, true); kind('thick leaves', A.spray(), leafy, false, true); kind('thick crown', A.spray(), leafy, true, true); kind('creeper', A.curtain(), hung);
  // row by row: how far in, how thick, how far apart. A third one would be all fog
  const rows = [[0.95, 0.72, 0.95, 1.95], [3, 0.7, 1, 2.3]];
  for (const d of SIDES) for (const [n, [deep, r0, r1, apart]] of rows.entries()) for (let k = -OUT - deep; k < OUT + deep; k += apart * some(0.86, 1.1)) {
    const r = some(r0, r1), [x, z] = place(d, k, OUT + deep + some(-0.15, 0.25)), y = lowAt(d, k) - 1.2, tall = some(46, 52);
    put('giant', [x, y, z], [0, rnd() * 6.3, 0], [r, tall, r], tone(some(0.06, 0.12), 0.14, some(0.34, 0.6)));
    const [bx, bz] = place(d, k + apart / 2, OUT + deep + 0.35); // and the gap beside it is grown shut
    for (let j = 0; j < (n ? 1 : 2); j++) put('thicket', [bx + some(-0.3, 0.3), y + 1.05 + j * some(0.9, 1.3), bz + some(-0.3, 0.3)], [0, rnd() * 6, 0], [some(1.5, 2.1), some(1.5, 2.2), some(1.5, 2.1)], foliage());
    for (let j = 0; j < (n ? 1 : 3); j++) put('thick leaves', [bx + some(-0.6, 0.6), y + 3.6 + j * some(1.9, 2.6), bz + d[1] * 0.5 + some(0, 0.5) * d[1]], [some(-0.5, 0.5), rnd() * 6, some(-0.4, 0.4)], [some(2.2, 3.2), 2, some(2.2, 3.2)], foliage());
    if (!n && rnd() < 0.75) { const [vx, vz] = place(d, k + some(-0.7, 0.7), OUT + 0.22); put('creeper', [vx, y + some(3.5, 8), vz], [0, facing(d), 0], [some(0.8, 1.7), some(2.4, 5), 1], foliage()); }
    for (let j = 0; j < 2; j++) put('thick crown', [...place(d, k + some(-1, 1), OUT + deep + some(2, 3.2))].reduce((a, v, i) => (i ? [a, y + 11 + j * 6 + some(-2, 3), v] : v), 0), [some(-0.3, 0.3), rnd() * 6, 0], [some(4, 5.6), 2.6, some(4, 5.6)], foliage());
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (OUT - 0.9), z = b * (OUT - 0.9), y = high(a * E, b * E); // and one in each corner, where the stones leave a gap
    put('giant', [x, y, z], [0, rnd() * 6.3, 0], [0.9, some(46, 52), 0.9], tone(some(0.06, 0.12), 0.14, some(0.34, 0.6))); for (let j = 0; j < 3; j++) put('thicket', [x - a * 0.4, y + 1.5 + j * 1.5, z - b * 0.4], [0, rnd() * 6, 0], [1.5, 1.8, 1.5], foliage()); }
  // behind the last row there is fog and nothing else
  const g = new THREE.BufferGeometry(), far = OUT + HAZE + 1.4, pos = [], index = []; [[-far, -far], [far, -far], [far, far], [-far, far]].forEach(([x, z]) => pos.push(x, -2, z, x, 60, z)); for (let i = 0; i < 4; i++) { const a = i * 2, b = (i + 1) % 4 * 2; index.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); const back = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: S.fog.colour, fog: false, side: THREE.DoubleSide })); back.frustumCulled = false; back.name = 'fog behind the trees'; world.add(back);
  return { update(camera, sight) { back.visible = sight !== Infinity && Math.max(Math.abs(camera.position.x), Math.abs(camera.position.z)) < far; } };
}
