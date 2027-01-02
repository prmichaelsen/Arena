// @scry.entry
// id: code.arena-death-bog-look~f8c5ea87
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:death-bog", "death-bog", "bog", "topic:rendering", "rendering", "topic:fog", "fog"]
// summary: >
//   How ArenaCraft's death bog looks: black-red water with slow bubbles that swell and burst, dead trees standing in it outside Mirewood, and for whoever is in it
//   there a fog so thick that they see nine metres. The pool in the Sandbox has the same water and bubbles. Also: bog-look.js, bogLook, swamp water, bubbles,
//   murky water, setFog, dead trunks, NEAR.
// rationale: >
//   It has to look different from the bogs that only slow people down.
// applies: >
//   changing how the death bog looks, giving another level one
// seeded_questions:
//   - "How is ArenaCraft's death bog drawn?"
//   - "bubbles in the death bog three.js"
// @scry.entry.end
// The rules are in death-bog.js.
import * as THREE from 'three';
import * as A from './forest-art.js';
import { setFog } from './fog.js';

const NEAR = 9, WIDE = 160, CELL = 22; // how far one sees in it; how far its water is drawn outside the map; bubbles fill a square of CELL metres round the eye
const f32 = (a, n) => new THREE.Float32BufferAttribute(a, n);

export function bogLook(world, S, clockU, phone) {
  const { min, max, y, inward } = S.deathBog, parts = [], add = (m) => { m.name = 'death bog'; m.frustumCulled = !!inward; world.add(m); parts.push(m); return m; };
  // ---------- the water ----------
  const pos = [], index = [], quad = (x0, z0, x1, z1) => { const b = pos.length / 3; for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) pos.push(x, y, z); index.push(b, b + 2, b + 1, b, b + 3, b + 2); };
  if (inward) quad(...min, ...max); else { const [a, b] = min.map((v) => v + 10), [c, d] = max.map((v) => v - 10); // it goes on in among the trees
     quad(a - WIDE, b - WIDE, c + WIDE, b); quad(a - WIDE, d, c + WIDE, d + WIDE); quad(a - WIDE, b, a, d); quad(c, b, c + WIDE, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(pos, 3)); g.setAttribute('normal', f32(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setAttribute('uv', f32(pos.flatMap((v, i) => (i % 3 === 0 ? [v / 7, pos[i + 2] / 7] : [])), 2)); g.setIndex(index);
  const m = new THREE.MeshPhongMaterial({ map: A.scum(), color: 0xb05a48, specular: 0x3a2420, shininess: 90 });
  m.onBeforeCompile = (s) => { s.uniforms.clockU = clockU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool; uniform float clockU;').replace('#include <map_fragment>', `
      vec2 slow = vPool / 7.0 + 0.05 * vec2(sin(vPool.y * 0.7 + clockU * 0.25), cos(vPool.x * 0.6 - clockU * 0.2)); // it crawls
      vec4 skin = texture2D(map, slow); float vein = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(vPool.x * 0.9 + 2.0 * sin(vPool.y * 0.5 + clockU * 0.15)) * sin(vPool.y * 1.1 - 1.7 * sin(vPool.x * 0.4 - clockU * 0.12)));
      diffuseColor.rgb *= skin.rgb * mix(0.55, 1.0, vein) + vec3(0.10, 0.012, 0.008) * vein;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + 0.1 / (1.0 + 0.01 * dot(vViewPosition, vViewPosition)) * vec3(sin(vPool.x * 1.7 + clockU * 0.6) + sin(vPool.y * 2.9 - clockU * 0.5), 0.0, cos(vPool.y * 2.1 + clockU * 0.5) + sin(vPool.x * 3.7 + clockU * 0.4)));`); };
  m.customProgramCacheKey = () => 'death bog'; add(new THREE.Mesh(g, m));
  // ---------- bubbles: each swells, sits for a moment and is gone, and comes up again somewhere else ----------
  const ball = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), b = new THREE.InstancedBufferGeometry(), many = inward ? 26 : phone ? 60 : 120, seed = new Float32Array(many * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  b.setIndex(ball.index); b.setAttribute('position', ball.attributes.position); b.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); b.instanceCount = many;
  const room = inward ? [Math.max(min[0], S.bounds.min[0] + 1), Math.max(min[1], S.bounds.min[2] + 1), Math.min(max[0], S.bounds.max[0] - 1), Math.min(max[1], S.bounds.max[2] - 1)] : null;
  const bubbles = add(new THREE.Mesh(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { clockU, high: { value: y }, edge: { value: new THREE.Vector4(...min, ...max) }, room: { value: new THREE.Vector4(...(room ?? [0, 0, 1, 1])) } },
    vertexShader: `attribute vec4 seed; uniform float clockU, high; uniform vec4 edge, room; varying vec3 n, to; varying float a;
      float dice(float q) { return fract(sin(q * 91.7) * 4373.3); }
      void main() {
        float turn = clockU / (2.2 + 2.6 * seed.w) + seed.z * 9.0, k = fract(turn), again = floor(turn), size = (0.07 + 0.25 * seed.z * seed.z) * smoothstep(0.0, 0.75, k) * (1.0 + 0.35 * smoothstep(0.93, 1.0, k));
        vec2 at = vec2(dice(seed.x + again), dice(seed.y + again * 1.7));
        ${inward ? 'at = mix(room.xy + 0.4, room.zw - 0.4, at);' : `at = at * ${CELL}.0; at = at + floor((cameraPosition.xz - at) / ${CELL}.0 + 0.5) * ${CELL}.0; if (at.x > edge.x - 0.5 && at.x < edge.z + 0.5 && at.y > edge.y - 0.5 && at.y < edge.w + 0.5) size = 0.0;`}
        vec3 p = vec3(at.x, high, at.y) + position * vec3(size, size * 0.8, size); n = position; to = cameraPosition - p; a = 1.0 - smoothstep(0.94, 1.0, k); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `varying vec3 n, to; varying float a; void main() { float rim = 1.0 - abs(dot(normalize(n), normalize(to))); float shine = pow(max(0.0, dot(normalize(n), normalize(normalize(to) + vec3(0.3, 1.0, 0.2)))), 40.0);
      gl_FragColor = vec4(mix(vec3(0.05, 0.02, 0.015), vec3(0.34, 0.13, 0.08), rim * rim) + shine * 0.5, a * (0.45 + 0.5 * rim)); }` })));
  bubbles.frustumCulled = false; bubbles.renderOrder = 0.4;

  // ---------- dead trees, outside ----------
  if (!inward) {
    A.dice(6661); const { some, rnd } = A, E = max[0], list = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Euler(), mat = new THREE.MeshLambertMaterial({ map: A.bark(), vertexColors: true });
    for (let s = 0; s < 4; s++) for (let k = -E - 20; k < E + 20; k += some(5, 9)) { const far = E + some(2.5, 24), [x, z] = [[k, -far], [k, far], [-far, k], [far, k]][s], r = some(0.25, 0.6); list.push(M.compose(new THREE.Vector3(x, y - 1, z), Q.setFromEuler(R.set(some(-0.14, 0.14), rnd() * 6, some(-0.14, 0.14))), new THREE.Vector3(r, some(5, 11), r)).clone()); }
    const live = []; // the outer side of the trees that stand round the map, for whoever looks back
    for (let s = 0; s < 4; s++) for (const deep of [0.9, 2.8]) for (let k = -E + deep; k < E - deep; k += some(1.9, 2.5)) { const far = E - deep, [x, z] = [[k, -far], [k, far], [-far, k], [far, k]][s], r = some(0.7, 0.95); live.push(M.compose(new THREE.Vector3(x, y - 1, z), Q.setFromEuler(R.set(0, rnd() * 6, 0)), new THREE.Vector3(r, 50, r)).clone()); }
    const bole = A.trunk(false, 8, 4), uv = bole.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 7); const round = add(new THREE.InstancedMesh(bole, mat, live.length)); live.forEach((q, i) => round.setMatrixAt(i, q));
    const dead = add(new THREE.InstancedMesh(A.trunk(true), mat, list.length)); list.forEach((q, i) => dead.setMatrixAt(i, q));
  }

  let usual = null; const murk = new THREE.Color(0x3a4038);
  return {
    // above: a view that is nobody's own, from over the map. The bog outside is drawn for that and for whoever is out there, and for nobody else
    frame(scene, camera, over) {
      if (inward) return;
      const { x, z } = camera.position, out = Math.max(min[0] - x, x - max[0], min[1] - z, z - max[1]), in_ = !over && out > -7; for (const p of parts) p.visible = over ? p !== bubbles : in_; // from just before the end of the trees
      if (!in_) { if (usual) { scene.fog.color.copy(usual.colour); scene.background?.copy?.(usual.sky); setFog(scene, usual, true, false); usual = null; } return; }
      usual ??= { near: scene.fog.near, far: scene.fog.far, colour: scene.fog.color.clone(), sky: scene.background.clone() };
      const k = THREE.MathUtils.smoothstep(out, -7, 1); setFog(scene, { near: usual.near * (1 - k), far: usual.far + (NEAR - usual.far) * k }, true, false); scene.fog.color.lerpColors(usual.colour, murk, k); scene.background.copy(scene.fog.color);
    },
  };
}
