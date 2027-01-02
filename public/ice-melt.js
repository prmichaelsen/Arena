// @scry.entry
// id: code.arena-ice-melt~771ef090
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "ice-level", "topic:rendering", "rendering", "water", "meltwater"]
// summary: >
//   Draws the meltwater that stands in the passage and on the firing ledge of ArenaCraft's ice level: one clear, still sheet of blue water with slow ripples. Also:
//   ice-melt.js, melt, pool on ice, water surface, melt level format, basin in the Sandbox, wading, bogs on the ice level.
// rationale: >
//   People wade there, which makes their jumps low, so they have to see that it is water.
// applies: >
//   changing how the water on the ice level looks, adding another pool of it
// seeded_questions:
//   - "How is the water on the ice level drawn?"
//   - "melt level format"
// @scry.entry.end
// A level's `melt`: [{ y, pts: [[x, z], ...], half, end: [x0, z0, x1, z1] }]: a strip along a line, its edges hidden in the walls, and the square pool it ends in. The
// strip may be left out. `half` may be two widths: how far it reaches to the left of the line and to the right. Where people wade is for the level's `bogs` to say. The ice level's is in ice-perch.js, and the Sandbox has a basin of it.
import * as THREE from 'three';

// what of a flat shape lies below `to` along an axis, or above it with `s` -1
function cut(ring, axis, to, s) {
  return ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], p = (to - a[axis]) * s, q = (to - b[axis]) * s, t = p / (p - q); return [...(p >= 0 ? [a] : []), ...(p >= 0 !== q >= 0 ? [a.map((v, k) => v + (b[k] - v) * t)] : [])]; });
}

export function melt(world, pools = [], clockU) {
  if (!pools.length) return;
  const at = [], put = (...q) => { for (const k of [0, 1, 2, 0, 2, 3]) at.push(...q[k]); };
  for (const { y, pts, half, end: [x0, z0, x1, z1] } of pools) {
    const [left, right] = [half ?? 0].flat().length > 1 ? half : [half, half], line = !pts ? [] : [...pts.filter(([, z]) => z < z0), [(x0 + x1) / 2, z0]], side = line.map(([x, z], i) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; return [[x + v * left, y, z - u * left], [x - v * right, y, z + u * right]]; });
    for (let i = 1; i < side.length; i++) { // where the strip runs into the pool only one of them is drawn, or there is a patch of darker water
      const four = [side[i - 1][0], side[i - 1][1], side[i][1], side[i][0]]; for (const rest of [cut(four, 2, z0, 1), cut(cut(four, 2, z0, -1), 0, x1, -1)]) for (let k = 2; k < rest.length; k++) for (const q of [rest[0], rest[k - 1], rest[k]]) at.push(...q);
    }
    put([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => +(i % 3 === 1)), 3));
  const m = new THREE.MeshPhongMaterial({ color: 0x1c7fa6, emissive: 0x0b3a52, specular: 0x0e1c24, shininess: 30, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.clockU = clockU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPool; uniform float clockU;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + 0.06 * vec3(sin(vPool.x * 3.1 + clockU * 0.9) + sin(vPool.y * 4.3 - clockU * 0.7), 0.0, cos(vPool.y * 3.4 + clockU * 0.8) + sin(vPool.x * 5.1 + clockU * 0.5)));')
      .replace('#include <opaque_fragment>', `{ vec2 w = vPool * 1.7 + 0.25 * vec2(sin(vPool.y * 2.3 + clockU * 0.5), cos(vPool.x * 2.1 - clockU * 0.4)); float r = abs(sin(w.x + 0.6 * sin(w.y * 1.3)) * cos(w.y)); outgoingLight += vec3(0.10, 0.17, 0.20) * smoothstep(0.1, 0.0, r); }
        #include <opaque_fragment>`); // thin bright lines, as light through shallow water makes
  };
  const mesh = new THREE.Mesh(g, m); mesh.name = 'meltwater'; world.add(mesh);
}
