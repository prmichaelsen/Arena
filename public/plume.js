// @scry.entry
// id: code.arena-plasma-plume~45af7932
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:graphics", "graphics", "jetpack", "hover-bike", "topic:shader", "shader", "plasma"]
// summary: >
//   The stream of blue plasma out of ArenaCraft's jet nozzles, drawn by a shader that looks through a thin can: jets() for the jetpack, and streams() and pool(), the
//   stream and its light on the floor by themselves, which bike-jets.js puts on the hover bike. Everybody's are one material, and one shape for each width between
//   two nozzles. Also: plume.js, shock diamonds, exhaust, thruster, turbine effect, glow at the mouth, steps, burn().
// rationale: >
//   A second effect for the bike would look different from the jetpack's and cost another shader.
// applies: >
//   changing the jetpack's or the hover bike's jet, adding a jet to something else, making jets cheaper to draw
// seeded_questions:
//   - "How is the jetpack's plasma jet drawn?"
//   - "How do I put the jetpack's jet on something else?"
//   - "arena plume shader jet nozzle"
// @scry.entry.end
// The jet of the jetpack and of the hover bike (bike-jets.js): a stream of plasma out of each nozzle, with bright shock bands in it, a glow at the nozzle's mouth and a
// faint light on the floor below. The stream is not a shape with a colour: a thin can stands round it, and for every point of
// the can the shader looks through it and adds up how brightly the plasma glows along the way. So it has no edge, and it looks
// like a stream from every side, also from straight below. All jetpacks' jets are one geometry and one material: a flyer costs
// one draw call for both nozzles and one for the light. The bikes have a geometry of their own and the same materials.
import * as THREE from 'three';
import * as S from './shared.js';

const LONG = 1.75, ROUND = 0.2; // metres: how far down the stream reaches at full thrust, and how wide the can round it is
const RISE = 0.13, FALL = 0.07, LIT = 7; // s to grow and to die down (the time to get two thirds of the way); m above the floor from which it is not lit
const clock = { value: 0 }, power = { value: 0 }, seed = { value: 0 }, size = { value: 1 }, steps = { value: 9 }; // seconds; for whoever is being drawn: 0 off to 1 full, a number of its own, how large the glow at its mouth is, and at how many places the shader looks

const geos = new Map(); let spot = null, glow = null, light = null;
function shape(apart) { // both nozzles, `apart` metres to each side; y is minus the way down the stream
  const pos = [], part = [], tri = [], add = (p, s, kind, q = [0, 0]) => { pos.push(...p); part.push(s, kind, ...q); };
  for (const s of [-1, 1]) {
    const can = new THREE.CylinderGeometry(ROUND, ROUND, LONG * 1.12, 10, 1).translate(0, -LONG * 0.56, 0), at = can.attributes.position, n = pos.length / 3;
    for (let i = 0; i < at.count; i++) add([at.getX(i) + s * apart, at.getY(i), at.getZ(i)], s * apart, 0);
    tri.push(...[...can.index.array].map((i) => i + n));
    const m = pos.length / 3; for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add([s * apart, -0.02, 0], s * apart, 1, q); // the glow, which the shader turns to the eye
    tri.push(m, m + 1, m + 2, m, m + 2, m + 3);
  }
  const g = new THREE.BufferGeometry(); g.setIndex(tri);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 4));
  return g;
}

const plasma = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: clock, k: power, seed, size, steps },
  vertexShader: `
    attribute vec4 part; uniform float k, seed, size; varying vec3 at, eye; varying vec4 my;
    void main() {
      vec4 p = modelViewMatrix * vec4(position, 1.0); my = vec4(part.yzw, step(0.0, part.x)); // the glow or the stream, where on the glow, which nozzle
      vec3 mouth = vec3(part.x, 0.0, 0.0);
      at = position - mouth; at.y = -at.y;
      mat3 m = mat3(modelViewMatrix); eye = -(transpose(m) * modelViewMatrix[3].xyz) / dot(m[0], m[0]) - mouth; eye.y = -eye.y; // where the camera is, seen from the nozzle
      if (part.y > 0.5) { p.xyz *= 1.0 - min(0.16 * size / length(p.xyz), 0.5); p.xy += part.zw * 0.34 * size * (0.5 + 0.5 * k); } // a little towards the eye, so the nozzle does not cut it
      gl_Position = k > 0.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: `
    uniform float t, k, seed, steps; varying vec3 at, eye; varying vec4 my;
    float dot3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float noise(vec3 p) {
      vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 o = vec2(0.0, 1.0);
      return mix(mix(mix(dot3(i), dot3(i + o.yxx), f.x), mix(dot3(i + o.xyx), dot3(i + o.yyx), f.x), f.y), mix(mix(dot3(i + o.xxy), dot3(i + o.yxy), f.x), mix(dot3(i + o.xyy), dot3(i + 1.0), f.x), f.y), f.z);
    }
    void main() {
      float beat = t * 9.0 + seed * 40.0, own = seed * 17.0 + my.w * 5.3;
      float quiver = noise(vec3(beat * 1.7, own, 0.5));
      if (my.x > 0.5) { // the glow at the mouth
        float r = length(my.yz); if (r > 1.0) discard;
        float a = exp(-r * r * 26.0) * 1.1 + pow(1.0 - r, 2.5) * 0.34;
        gl_FragColor = vec4(mix(vec3(0.05, 0.5, 1.0), vec3(0.75, 0.97, 1.0), exp(-r * r * 30.0)), a * k * (0.8 + 0.3 * quiver)); return;
      }
      float reach = ${LONG.toFixed(2)} * (0.2 + 0.8 * k) * (0.88 + 0.2 * quiver);
      // the part of this line of sight that is near the stream
      vec3 way = normalize(at - eye); float a = max(dot(way.xz, way.xz), 1e-5), b = dot(at.xz, way.xz), c = dot(at.xz, at.xz);
      float inside = b * b - a * (c - ${(ROUND * ROUND * 0.9).toFixed(4)}); if (inside <= 0.0) discard;
      inside = sqrt(inside); float from = max(0.0, (-b - inside) / a), to = (-b + inside) / a, end = ((way.y > 0.0 ? reach : 0.0) - at.y) / (abs(way.y) < 1e-4 ? 1e-4 : way.y);
      to = min(to, max(end, 0.0)); if (way.y < 0.0) from = max(from, (reach - at.y) / way.y); if (to <= from) discard;
      float step_ = (to - from) / steps, grain = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
      float about = (at.y + way.y * (from + to) * 0.5 - t * 7.5) * 3.0; vec2 waver = (vec2(noise(vec3(about, own, 1.0)), noise(vec3(about, own, 7.0))) - 0.5) * 0.1; // the tail moves from side to side
      vec3 sum = vec3(0.0);
      for (int i = 0; i < 9; i++) {
        if (float(i) >= steps) break;
        vec3 p = at + way * (from + (float(i) + grain) * step_); float d = p.y / reach; if (d < 0.0 || d > 1.0) continue;
        float down = p.y - t * 7.5; // the plasma rushes away from the nozzle
        p.xz += waver * d;
        float r = length(p.xz), wide = mix(0.062, 0.125, d) * (0.6 + 0.4 * k);
        float curl = noise(vec3(p.xz * 24.0, down * 3.2 + own)) * 0.62 + noise(vec3(p.xz * 50.0, down * 8.0 - own)) * 0.38;
        float fade = (1.0 - d) * (1.0 - 0.3 * d), body = exp(-r * r / (wide * wide));
        float frayed = smoothstep(0.46 + 0.16 * d, 0.86, curl + body * 0.26);
        float band = abs(fract(p.y / 0.3 + 0.42 + 0.07 * sin(beat * 0.6)) - 0.5) * 2.0; // shock diamonds: the core pinches and swells
        float thin = wide * mix(0.3, 0.8, band), core = max(0.0, 1.0 - r / thin) * exp(-d * 2.6) * smoothstep(1.0, 0.55, d);
        sum += mix(vec3(0.02, 0.16, 1.0), vec3(0.04, 0.72, 1.0), body * fade) * body * frayed * fade * 34.0;
        sum += vec3(0.5, 0.93, 1.0) * core * (0.55 + 1.0 * band * band) * 24.0 * (0.7 + 0.6 * curl);
      }
      gl_FragColor = vec4((1.0 - exp(-sum * step_ * 1.5)) * 1.25, min(1.0, k * 1.6));
    }`,
});
const shine = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: power },
  vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float k; varying vec2 at; void main() { float r = max(0.0, 1.0 - dot(at, at)); gl_FragColor = vec4(0.04, 0.5, 1.0, r * r * r * k); }',
});

// one material for all: what differs is set as each is drawn
const now = (m, set) => { m.userData.shared = true; m.visible = false; m.onBeforeRender = () => { set(); m.material.uniformsNeedUpdate = true; }; return m; };
// A pair of streams, `apart` metres to each side of the middle, which point down. The mesh can be scaled, the same in every direction;
// that leaves the glow at the mouths as it is, which is `glowing` times the jetpack's. show(k, t): how strong, 0 to 1, and the time in seconds.
export function streams(apart, glowing = 1) {
  if (!geos.has(apart)) geos.set(apart, shape(apart)); glow ??= plasma(); let k = 0, looks = 9, drawn = false; const mine = Math.random();
  const mesh = now(new THREE.Mesh(geos.get(apart), glow), () => { drawn = true; power.value = k; seed.value = mine; size.value = glowing; steps.value = looks; });
  return { mesh, show(to, t, at = 9) { k = to; looks = at; clock.value = t % 600; mesh.visible = k > 0 || !drawn; } }; // drawn once with nothing to see, so that the first thrust does not wait for the shader
}
// A round light on the floor, 1 m across, lying flat.
export function pool() {
  spot ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); light ??= shine(); let k = 0; const mesh = now(new THREE.Mesh(spot, light), () => { power.value = k; });
  return { mesh, show(to) { k = to; mesh.visible = k > 0; } };
}

// The jets of one jetpack, to add to it where its nozzles are, `apart` metres to each side of the middle. They show nothing
// until burn(on, t) is called, every frame, for whoever wears it; t in seconds.
export function jets(apart) {
  const g = new THREE.Group(), stream = streams(apart), lit = pool(), floor = lit.mesh, at = new THREE.Vector3(); let k = 0, was = null;
  g.add(stream.mesh, floor);
  g.burn = (on, t) => {
    const dt = Math.max(0, Math.min(0.1, t - (was ?? t))); was = t;
    k += ((on ? 1 : 0) - k) * (1 - Math.exp(-dt / (on ? RISE : FALL))); if (!on && k < 0.02) k = 0;
    stream.show(k, t); lit.show(0); if (!k) return;
    g.getWorldPosition(at); const far = S.rayWorld([at.x, at.y, at.z], [0, -1, 0]), near = 1 - far / LIT;
    if (near <= 0) return;
    at.y += 0.03 - far; floor.position.copy(g.worldToLocal(at)); g.getWorldQuaternion(floor.quaternion).invert(); // straight below and flat, however the jetpack leans
    floor.scale.setScalar(2.4 + far * 0.6);
    lit.show(0.75 * k * near * near * (0.9 + 0.1 * Math.sin(t * 40)));
  };
  return g;
}
