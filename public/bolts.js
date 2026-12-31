// The shots of the hover bike's gun, PLASMA BOLTS: a magenta dart with three hooked blades that spin round it and a tail behind,
// after the claws round the gun's own muzzle (bike-gun.js). With it the flash those claws give off, and the splash where a dart lands.
// Only the look: how fast it flies and what it does to people is `bolts` in vehicles.js.
import * as THREE from 'three';

// In linear light. Past 1 a colour glows, however dark it is to the eye (the bloom in game.js); on the screen it stays magenta.
const HOT = [1.7, 0.34, 1.35], MAGENTA = [1.7, 0.012, 1.15], DEEP = [0.5, 0.004, 0.42];
const FLASH = 0.075, SPLASH = 0.34, AT_ONCE = 14; // s; s; how many splashes can show at the same time
export const WIDE_EASE = 0.6; // s a dart takes to close in from its pod onto its true path: long enough that the rider, who looks from behind, sees them go by on both sides
export const REACH = 1.1; // m, how wide a splash opens: the bolts' own `radius`

// ---------- shapes: triangles with a colour and an opacity at every corner. A dart points along +y ----------
function builder() {
  const pos = [], col = [];
  const tri = (...corners) => { for (const [p, c, a = 1] of corners) { pos.push(...p); col.push(...c, a); } };
  return { tri, quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); return g; } };
}
const round = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
// a hooked blade: a curved strip that starts near the axis, swings out and back, and ends in a point. It is tilted, so that it shows from behind too. at(k): [radius, angle, y], wide(k)
function blade(b, at, wide, from, to, steps = 7) {
  const edge = (k, s) => { const [r, a, y] = at(k); return round(r + s * wide(k) * 0.45, a, y + s * wide(k) * 0.85); }, tint = (k) => from.map((x, i) => x + (to[i] - x) * k);
  for (let i = 0; i < steps; i++) { const j = i / steps, k = (i + 1) / steps; b.quad([edge(j, 1), tint(j)], [edge(k, 1), tint(k)], [edge(k, -1), tint(k)], [edge(j, -1), tint(j)]); }
}
function dart() {
  const b = builder(), six = [0, 1, 2, 3, 4, 5].map((i) => i * Math.PI / 3);
  const spindle = (r, top, mid, end, tip, side) => six.forEach((a) => { const p = [round(r, a, mid), side], q = [round(r, a + Math.PI / 3, mid), side]; b.tri([[0, top, 0], tip], p, q); b.tri([[0, end, 0], side], q, p); });
  spindle(0.05, 0.62, 0.2, -0.35, HOT, HOT);
  for (let i = 0; i < 3; i++) { const a0 = i * Math.PI * 2 / 3; blade(b, (k) => [0.05 + 0.2 * Math.sin(k * Math.PI * 0.62), a0 + k * 1.7, 0.42 - 0.85 * k * k], (k) => 0.13 * (1 - k) ** 0.8, HOT, MAGENTA); }
  for (let i = 0; i < 12; i++) b.tri([[0, 0.1, 0], MAGENTA, 0.6], [round(0.32, i * Math.PI / 6, 0.1), MAGENTA, 0], [round(0.32, (i + 1) * Math.PI / 6, 0.1), MAGENTA, 0]); // a round glow, edge on from the side: what whoever fired it sees
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; b.quad([round(0.11, a, 0.05), MAGENTA, 0.85], [round(-0.11, a, 0.05), MAGENTA, 0.85], [round(-0.012, a, -2.1), DEEP, 0], [round(0.012, a, -2.1), DEEP, 0]); } // the tail
  return b.done();
}
// the flash: six claws of light thrown open ahead of the muzzle, three long and three short. It points along -z, as the gun does
function burst() {
  const b = builder();
  for (let i = 0; i < 6; i++) { const long = i % 2 ? 0.55 : 1, a = i * Math.PI / 3; blade(b, (k) => [0.05 + 0.42 * long * Math.sin(k * 1.9), a + k * 0.9, 0.62 * long * k], (k) => 0.12 * (1 - k), HOT, MAGENTA, 6); }
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; b.tri([round(0.13, a, 0), HOT], [round(-0.13, a, 0), HOT], [[0, 0.85, 0], MAGENTA, 0.2]); }
  return b.done().rotateX(-Math.PI / 2);
}
let shapes = null;
const SHAPES = () => (shapes ??= { dart: dart(), burst: burst() });
const lit = (opacity = 1) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

// A flash to fix on a muzzle. fire() shows it, frame(dt) lets it die down. It rides along with whatever it is fixed to.
export function muzzleFlash() {
  const m = new THREE.Mesh(SHAPES().burst, lit(0)); m.userData.shared = true; m.visible = false; let age = FLASH;
  return { mesh: m, fire() { age = 0; m.visible = true; m.rotation.z = Math.random() * 6.28; m.scale.setScalar(0.5); m.material.opacity = 1; },
    frame(dt) { if (!m.visible) return; age += Math.max(0, Math.min(dt, FLASH * 0.6)); const k = Math.min(1, age / FLASH); m.scale.setScalar(0.5 + 0.55 * k); m.material.opacity = 1 - k * k; m.visible = k < 1; } }; // on a slow page each one still shows
}

// The splash: a ring torn into three curling claws that opens to REACH, and slivers of light thrown out of it.
function splashShape() {
  const pos = [], way = [], part = [], tri = [], quad = (kind, d, corner) => { const n = part.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...corner(u, v)); way.push(...d); part.push(u, v, kind); } tri.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  quad(0, [0, 0, 0], () => [0, 0, 0]);
  const N = 16, up = new THREE.Vector3(), side = new THREE.Vector3();
  for (let i = 0; i < N; i++) { // spread evenly over a ball
    const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; up.set(Math.cos(a) * r, y, Math.sin(a) * r); side.set(-Math.sin(a), 0, Math.cos(a));
    quad(1 + i / N, up.toArray(), (u, v) => [0, 1, 2].map((j) => up.getComponent(j) * v * 0.17 + side.getComponent(j) * u * 0.035));
  }
  const g = new THREE.BufferGeometry(); g.setIndex(tri); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 3));
  return g;
}
const splashMaterial = () => new THREE.ShaderMaterial({
  uniforms: { t: { value: 1 }, turn: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `
    attribute vec3 way, part; uniform float t; varying vec3 at;
    void main() {
      at = part; float out1 = 1.0 - pow(1.0 - t, 3.0); vec3 p = position;
      if (part.z > 0.5) p = position * (1.0 - t) + way * out1 * ${REACH.toFixed(2)} * (0.75 + 0.6 * fract(part.z * 7.7)) - vec3(0.0, 0.5 * t * t, 0.0);
      vec4 v = modelViewMatrix * vec4(p, 1.0);
      if (part.z < 0.5) { v.xy += part.xy * ${REACH.toFixed(2)} * (0.3 + 0.7 * out1); v.xyz *= 1.0 - min(0.45, 0.5 / max(0.6, -v.z)); } // it faces you, and stands clear of the wall it hit
      gl_Position = t < 1.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: `
    uniform float t, turn; varying vec3 at;
    void main() {
      float a, hot;
      if (at.z > 0.5) { a = max(0.0, 1.0 - abs(at.x) - abs(at.y)) * 3.0; hot = a * 0.35; }
      else {
        float r = length(at.xy), w = atan(at.y, at.x) + turn + r * 2.6 + t * 1.5;
        float claw = pow(0.5 + 0.5 * cos(w * 3.0), 1.5), ring = smoothstep(0.5, 0.0, abs(r - 0.68) / 0.3);
        a = ring * claw * 1.7 * smoothstep(1.0, 0.9, r) + (1.0 - t) * smoothstep(0.42, 0.0, r) * 1.3; hot = (1.0 - t) * smoothstep(0.3, 0.0, r);
      }
      a = min(1.0, a) * (1.0 - t * t); if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(${MAGENTA}), vec3(${HOT}), min(1.0, hot)), a);
    }`,
});

export function boltShots(scene) {
  const shared = lit(), geo = splashShape(), pool = Array.from({ length: AT_ONCE }, () => { const m = new THREE.Mesh(geo, splashMaterial()); m.frustumCulled = false; m.userData.shared = true; scene.add(m); return m; }); // always in the scene, so the first one does not wait for its shader
  const first = new THREE.Mesh(SHAPES().dart, shared); first.scale.setScalar(0); first.frustumCulled = false; first.userData.shared = true; scene.add(first); // the same for the dart
  let next = 0;
  return {
    make() { const g = new THREE.Group(), m = new THREE.Mesh(SHAPES().dart, lit()); m.userData.shared = true; m.rotation.y = Math.random() * 6.28; m.scale.setScalar(1.25); g.add(m); g.userData.spin = m; return g; }, // the group is turned to the way it flies, the dart spins in it
    spin(g, dt) { g.userData.spin.rotation.y += 22 * dt; },
    hit(at) { const m = pool[next++ % AT_ONCE]; m.position.set(...at); m.material.uniforms.t.value = 0; m.material.uniforms.turn.value = Math.random() * 6.28; },
    frame(dt) { for (const { material: { uniforms: { t } } } of pool) if (t.value < 1) t.value = Math.min(1, t.value + Math.max(0, dt) / SPLASH); },
  };
}
