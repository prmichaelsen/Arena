// The railgun's particles: a bright line of specks with a spiral wound round it, which swells and drifts apart,
// and sparks thrown back from where it hits. Worked out on the graphics card, so a shot costs one draw.
import * as THREE from 'three';

export const TRAIL_LIFE = 1.1;
const N = 2600, SPRAY = 140, PER_METRE = 32;

export function trails() {
  const geo = new THREE.BufferGeometry(), dir = new Float32Array(N * 3), seed = new Float32Array(N * 3), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.randomDirection().toArray(dir, i * 3);
    seed.set([Math.random(), Math.random(), i < SPRAY ? 2 : Math.random()], i * 3); // z: 2 spark, under 0.6 spiral, else the line itself
  }
  geo.setAttribute('position', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
  // tight: under 1, a narrower and fainter one, for several shots side by side
  const make = (from, to, colour, tight = 1) => {
    const way = to.clone().sub(from), len = way.length() || 1; way.divideScalar(len);
    const side = new THREE.Vector3(0, 1, 0).cross(way); if (side.lengthSq() < 0.01) side.set(1, 0, 0).cross(way); side.normalize();
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { tight: { value: tight }, t: { value: 0 }, from: { value: from }, way: { value: way }, side: { value: side }, len: { value: len }, tall: { value: 800 }, colour: { value: new THREE.Color(colour) } },
      vertexShader: `
        attribute vec3 seed; uniform float t, len, tall, tight; uniform vec3 from, way, side; varying float glow, white;
        void main() {
          float d = seed.x * len, size = mix(0.05, 0.13, seed.y * seed.y), out1 = 1.0 - exp(-3.5 * t); vec3 p = from + way * d;
          if (seed.z > 1.5) {
            p = from + way * len + normalize(position - way * 0.9) * mix(0.6, 4.0, seed.x) * (1.0 - exp(-5.0 * t)); p.y -= 4.0 * t * t;
            glow = 1.0 - t / mix(0.25, 0.8, seed.y); white = 0.5 * glow; size *= 1.2;
          } else if (seed.z < 0.6) {
            float a = d * 2.6 + t * 3.0; vec3 up = cross(way, side);
            p += (side * cos(a) + up * sin(a)) * (0.14 + 0.3 * out1) * tight + position * (0.01 + 0.14 * out1 * seed.y) * tight;
            glow = 0.9 * (1.0 - t / mix(0.5, ${TRAIL_LIFE.toFixed(1)}, seed.y)); white = 0.1;
          } else {
            p += position * (0.02 + 0.3 * out1 * seed.y) * tight;
            glow = 1.0 - t / mix(0.2, 0.7, seed.y); white = 0.6 * glow;
          }
          vec4 at = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * at;
          size *= mix(0.45, 1.0, tight); glow = max(0.0, glow) * mix(0.4, 1.0, tight) * smoothstep(0.4, 1.8, -at.z); // never in your face
          // looking along the shot, the specks pile up into a glare over the target, so they are dimmer from there
          glow *= mix(1.0, seed.z > 1.5 ? 0.45 : 0.16, smoothstep(0.85, 0.995, abs(dot(normalize(at.xyz), mat3(modelViewMatrix) * way))));
          gl_PointSize = clamp(size * tall * projectionMatrix[1][1] * 0.5 / max(0.1, -at.z), 1.5, 16.0);
        }`,
      fragmentShader: `
        uniform vec3 colour; varying float glow, white;
        void main() { float a = 1.0 - 2.0 * length(gl_PointCoord - 0.5); if (a <= 0.0 || glow <= 0.0) discard; gl_FragColor = vec4(mix(colour, vec3(1.0), white) * 1.6, a * glow); }`,
    });
    const m = new THREE.Points(geo, mat); m.frustumCulled = false; m.userData.shared = true;
    m.onBeforeRender = (r) => { mat.uniforms.tall.value = r.domElement.height; geo.setDrawRange(0, Math.min(N, SPRAY + Math.ceil(len * PER_METRE))); };
    return m;
  };
  // One stays in the scene, unseen, so the first shot does not wait for the shader to compile.
  const warm = make(new THREE.Vector3(), new THREE.Vector3(0, 0, 0.01), 0); warm.material.uniforms.t.value = 99;
  return { geo, warm, make };
}
