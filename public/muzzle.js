// The assault rifle's muzzle flash: a ragged star that always faces you, and a tongue of flame along the barrel,
// a new shape every shot. Gone in a twentieth of a second, so a held trigger flickers and never hides the fight.
import * as THREE from 'three';

const LIFE = 0.055, OTHERS = 8; // s; how many flashes of other people's guns can show at once
export function muzzleFlashes(scene, gun) {
  const pos = [], part = [], tri = [], quad = (kind, f) => { const n = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...f(u, v)); part.push(u, v, kind); } tri.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  quad(0, () => [0, 0, 0]); // the star: the shader turns it to the eye
  quad(1, (u, v) => [v * 0.32, 0, -1.1 * (u + 1)]); quad(1, (u, v) => [0, v * 0.32, -1.1 * (u + 1)]); // the tongue points along -z, as guns do
  const geo = new THREE.BufferGeometry(); geo.setIndex(tri);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('part', new THREE.Float32BufferAttribute(part, 3));
  const make = (parent, size, bright) => {
    const u = { t: { value: 1 }, seed: { value: 0 }, size: { value: size }, bright: { value: bright } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 part; uniform float t, seed, size; varying vec3 at;
        void main() {
          at = part; float s = size * mix(0.75, 1.15, fract(seed * 7.3)) * (0.8 + 0.4 * t);
          vec4 p = modelViewMatrix * vec4(position * s, 1.0); if (part.z < 0.5) p.xy += part.xy * s;
          gl_Position = t < 1.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0); // spent: off the screen
        }`,
      fragmentShader: `
        uniform float t, seed, bright; varying vec3 at;
        void main() {
          float a;
          if (at.z < 0.5) {
            float r = length(at.xy), w = atan(at.y, at.x) + seed * 6.283;
            float reach = 0.42 + 0.3 * pow(abs(cos(w * 2.5)), 6.0) + 0.2 * pow(abs(cos(w * 3.5 + seed * 20.0)), 8.0);
            a = max(0.0, 1.0 - r / reach);
          } else {
            float x = (at.x + 1.0) * 0.5, wide = 0.75 * sqrt(x) * (1.0 - x) * 2.2;
            a = max(0.0, 1.0 - abs(at.y) / max(wide, 0.001)) * (1.0 - x) * 0.8;
          }
          a *= 1.0 - t * t; if (a <= 0.0) discard;
          gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.06), vec3(1.0, 0.9, 0.62), smoothstep(0.15, 0.6, a)) * 1.7 * bright, smoothstep(0.0, 0.5, a));
        }`,
    }));
    m.frustumCulled = false; parent.add(m); // always in the scene, so the first shot does not wait for the shader to compile
    const fire = () => { u.t.value = 0; u.seed.value = Math.random(); };
    return { m, u, fire };
  };
  // your own is smaller and dimmer: it is right in front of you, ten times a second
  const mine = make(gun, 0.19, 0.5), others = Array.from({ length: OTHERS }, () => make(scene, 0.42, 1));
  let next = 0;
  return {
    mine() { mine.m.position.set(0, 0.03, gun.userData.muzzle || -0.5); mine.fire(); },
    other(at, to) { const f = others[next++ % OTHERS]; f.m.position.copy(at); f.m.lookAt(2 * at.x - to[0], 2 * at.y - to[1], 2 * at.z - to[2]); f.fire(); }, // lookAt turns +z, so away from the target
    frame(dt) { for (const f of [mine, ...others]) f.u.t.value = Math.min(1, f.u.t.value + Math.max(0, Math.min(dt, LIFE * 0.6)) / LIFE); }, // however slow the page, each one is seen; the first frame can run backwards
  };
}
