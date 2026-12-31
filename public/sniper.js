// The sniper's particles: a flash at the muzzle, rings that open one after another down the path of the
// shot, and where it strikes a ring spreading over the surface under a tall plume standing straight out of it, so
// it lies flat on a wall as it does on the ground. It is high enough to be read from across the map.
// Worked out on the graphics card, so a shot costs one draw.
import * as THREE from 'three';

export const SNIPER_LIFE = 1.7;
const N = 2400, RING = 6; // metres between rings

export function sniperShots() {
  const geo = new THREE.BufferGeometry(), dir = new Float32Array(N * 3), seed = new Float32Array(N * 3), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.randomDirection().toArray(dir, i * 3);
    seed.set([Math.random(), Math.random(), Math.random()], i * 3); // z says which part: rings, muzzle, ground ring or plume
  }
  geo.setAttribute('position', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
  const make = (from, to, at, colour, face = new THREE.Vector3(0, 1, 0)) => { // face: which way the surface it struck faces
    const way = to.clone().sub(from), len = way.length() || 1; way.divideScalar(len);
    const side = new THREE.Vector3(0, 1, 0).cross(way); if (side.lengthSq() < 0.01) side.set(1, 0, 0).cross(way); side.normalize();
    const along = new THREE.Vector3(1, 0, 0); if (Math.abs(face.x) > 0.7) along.set(0, 0, 1); along.cross(face).normalize();
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, from: { value: from }, at: { value: at }, way: { value: way }, side: { value: side }, face: { value: face }, along: { value: along }, len: { value: len }, tall: { value: 800 }, colour: { value: new THREE.Color(colour) } },
      vertexShader: `
        attribute vec3 seed; uniform float t, len, tall; uniform vec3 from, at, way, side, face, along; varying float glow, white;
        void main() {
          vec3 up = cross(way, side), over = cross(along, face), p; float size = 0.1, a = seed.y * 6.2832; white = 0.0;
          if (seed.z < 0.5) {
            float d = min(len, (floor(seed.x * ceil(len / ${RING}.0)) + 0.5) * ${RING}.0), age = t - d / 700.0;
            float r = 0.12 + 1.0 * (1.0 - exp(-4.0 * max(0.0, age)));
            p = from + way * d + (side * cos(a) + up * sin(a)) * r;
            glow = age < 0.0 ? 0.0 : 1.0 - age / 0.8; white = max(0.0, 0.6 - age * 4.0); size = 0.11;
          } else if (seed.z < 0.6) {
            float out1 = 1.0 - exp(-14.0 * t);
            p = from + (side * cos(a) + up * sin(a)) * out1 * seed.x * 0.9 + way * out1 * position.x * position.x * 1.6;
            glow = 1.0 - t / 0.22; white = 0.7; size = 0.14;
          } else if (seed.z < 0.76) {
            float out1 = 1.0 - exp(-4.0 * t);
            p = at + face * 0.06 + (along * cos(a) + over * sin(a)) * (0.3 + 3.6 * out1 * mix(0.85, 1.0, seed.x));
            glow = 1.0 - t / 1.0; white = max(0.0, 0.5 - t); size = 0.18;
          } else {
            float rise = 1.0 - exp(-3.0 * t);
            p = at + (along * position.x + over * position.z) * (0.15 + 0.9 * rise * (1.0 - seed.x));
            p += face * (seed.x * seed.x * 9.0 * rise + position.y * 0.4 * rise);
            glow = 1.0 - t / mix(0.7, ${SNIPER_LIFE.toFixed(1)}, seed.y); white = max(0.0, 0.8 - t * 3.0); size = 0.26;
          }
          vec4 eye = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * eye;
          glow = max(0.0, glow) * smoothstep(2.0, 9.0, -eye.z); // never in your face
          // looking along the shot the rings pile up into a glare, so they are faint from there
          if (seed.z < 0.6) glow *= mix(1.0, 0.12, smoothstep(0.9, 0.997, abs(dot(normalize(eye.xyz), mat3(modelViewMatrix) * way))));
          gl_PointSize = clamp(size * tall * projectionMatrix[1][1] * 0.5 / max(0.1, -eye.z), 2.0, 16.0);
        }`,
      fragmentShader: `
        uniform vec3 colour; varying float glow, white;
        void main() { float a = 1.0 - 2.0 * length(gl_PointCoord - 0.5); if (a <= 0.0 || glow <= 0.0) discard; gl_FragColor = vec4(mix(colour, vec3(1.0), white) * 1.7, min(1.0, a * 1.5) * glow); }`,
    });
    const m = new THREE.Points(geo, mat); m.frustumCulled = false; m.userData.shared = true;
    m.onBeforeRender = (r) => { mat.uniforms.tall.value = r.domElement.height; };
    return m;
  };
  // One stays in the scene, unseen, so the first shot does not wait for the shader to compile.
  const warm = make(new THREE.Vector3(), new THREE.Vector3(0, 0, 0.01), new THREE.Vector3(), 0); warm.material.uniforms.t.value = 99;
  return { geo, warm, make };
}
