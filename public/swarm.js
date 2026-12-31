// The gravity gun's particles. In flight: a bright core with a short tail, and specks spiralling in from the
// whole reach of the blast. Going off: everything at the edge rushes to the middle in 0.32 s (in time with the
// sound), then scatters. All motion is worked out on the graphics card, so a shot costs one draw.
import * as THREE from 'three';

export const RUSH = 0.32, SWARM_LIFE = 0.95;
const N = 640, CORE = 130;

export function swarms() {
  const geo = new THREE.BufferGeometry(), dir = new Float32Array(N * 3), seed = new Float32Array(N * 3), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.randomDirection().toArray(dir, i * 3);
    seed.set([Math.random(), Math.random(), i < CORE ? 1 : 0], i * 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
  const make = (colour, reach, vel, blast) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, reach: { value: reach }, blast: { value: blast ? 1 : 0 }, vel: { value: vel }, tall: { value: 800 }, colour: { value: new THREE.Color(colour) } },
      vertexShader: `
        attribute vec3 seed; uniform float t, reach, blast, tall; uniform vec3 vel; varying float glow, white;
        vec3 spin(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
        void main() {
          vec3 p; float size = mix(0.16, 0.36, seed.y * seed.y); white = 0.05;
          if (blast > 0.5) {
            float k = t / ${RUSH};
            if (k < 1.0) {
              p = spin(position, 2.5 * k * k) * reach * mix(0.55, 1.0, seed.x) * (1.0 - k * k); glow = 0.45 + 0.55 * k; white = 0.2 * k;
            } else {
              float u = t - ${RUSH}; p = position * mix(1.0, 4.5, seed.x) * (1.0 - exp(-7.0 * u)); p.y -= 3.0 * u * u;
              glow = max(0.0, 1.0 - u / mix(0.3, ${(SWARM_LIFE - RUSH).toFixed(2)}, seed.y)); white = 0.2 * glow;
            }
            size *= 1.3;
          } else if (seed.z > 0.5) {
            p = spin(position, 9.0 * t + 6.0 * seed.x) * mix(0.1, 0.6, seed.y) - vel * 0.07 * seed.x * seed.x;
            glow = 1.0 - 0.7 * seed.x; white = 0.3 * (1.0 - seed.x);
          } else {
            float f = fract(seed.x + t * mix(0.7, 1.3, seed.y));
            p = spin(position, 2.5 * f + 1.2 * t) * reach * pow(1.0 - f, 0.6);
            glow = smoothstep(0.0, 0.15, f) * 0.8;
          }
          if (blast < 0.5) p *= smoothstep(0.0, 0.25, t); // opens out from the gun
          vec4 at = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * at;
          glow *= smoothstep(0.6, 2.5, -at.z); // never in your face
          gl_PointSize = clamp(size * tall * projectionMatrix[1][1] * 0.5 / max(0.1, -at.z), 1.5, 28.0);
        }`,
      fragmentShader: `
        uniform vec3 colour; varying float glow, white;
        void main() { float a = 1.0 - 2.0 * length(gl_PointCoord - 0.5); if (a <= 0.0) discard; gl_FragColor = vec4(mix(colour, vec3(1.0), white) * 1.6, a * glow * 0.8); }`,
    });
    const m = new THREE.Points(geo, mat); m.frustumCulled = false; m.userData.shared = true;
    m.onBeforeRender = (r) => { mat.uniforms.tall.value = r.domElement.height; };
    return m;
  };
  // One stays in the scene, unseen, so the first shot does not wait for the shader to compile. It is a blast long
  // burnt out: every speck has faded to nothing. (One in flight glowed as a ball in the middle of every level.)
  const warm = make(0, 0, new THREE.Vector3(), true); warm.material.uniforms.t.value = 99;
  return { geo, warm, fly: (colour, reach, v) => make(colour, reach, v, false), blast: (colour, reach) => make(colour, reach, new THREE.Vector3(), true) };
}
