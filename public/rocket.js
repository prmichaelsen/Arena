// The rocket in flight: a Meshy model (assets/rocket.glb) with a lit engine, and the flame and smoke it leaves
// behind. The smoke is worked out on the graphics card, so a rocket's whole trail costs one draw.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const LONG = 1; // metres, nose to tail. Picture only: what a rocket hits is decided in sim.js
export const SMOKE_LIFE = 0.9;
const N = 460, FLAME = 170;

export function rockets(store) {
  if (!store.asked) {
    store.asked = true;
    new GLTFLoader().load('/assets/rocket.glb', (gltf) => gltf.scene.traverse((x) => {
      if (x.isMesh) { store.map = x.material.map; store.shape = x.geometry.rotateZ(-Math.PI / 2).scale(LONG, LONG, LONG); } // nose up, +y
    }), undefined, (e) => console.warn('no rocket model, using a plain one', e));
  }
  const plain = new THREE.CylinderGeometry(0.07, 0.11, 0.8, 8), engine = new THREE.CylinderGeometry(0.075, 0.05, 0.06, 12).translate(0, -0.49 * LONG, 0);
  const geo = new THREE.BufferGeometry(), dir = new Float32Array(N * 3), seed = new Float32Array(N * 3), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.randomDirection().toArray(dir, i * 3);
    seed.set([Math.random(), Math.random(), i === N - 1 ? 2 : i >= N - FLAME ? 1 : 0], i * 3); // smoke, flame, then the head-on glow
  }
  geo.setAttribute('position', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));

  // points along +y
  function body(colour) {
    const g = new THREE.Group(), metal = new THREE.MeshLambertMaterial();
    if (store.map) { metal.map = metal.emissiveMap = store.map; metal.color.setScalar(2.4); metal.emissive.set(0xffffff); metal.emissiveIntensity = 1.1; } else metal.color.set(0x8a93ad);
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.35) });
    for (const m of [new THREE.Mesh(store.shape || plain, metal), new THREE.Mesh(engine, glow)]) { m.userData.shared = true; g.add(m); }
    return g;
  }
  // from: where it was fired. Set t to the rocket's age each frame, and stop to its age when it goes off.
  function trail(from, vel, colour) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { t: { value: 0 }, stop: { value: 1e6 }, from: { value: from }, vel: { value: vel.clone() }, tall: { value: 800 }, colour: { value: new THREE.Color(colour) } },
      vertexShader: `
        attribute vec3 seed; uniform float t, stop, tall; uniform vec3 from, vel; varying float a, heat; varying float flame;
        void main() {
          flame = seed.z; float life = flame > 0.5 ? mix(0.03, 0.1, seed.y) : mix(0.45, ${SMOKE_LIFE.toFixed(1)}, seed.y);
          float age = mod(t + seed.x * life, life), born = t - age, k = age / life; vec3 way = normalize(vel);
          vec3 p = from + vel * born - way * ${(0.5 * LONG).toFixed(2)}; float size;
          if (flame > 0.5) { p += position * 0.07 * (1.0 - 0.5 * k); size = mix(0.22, 0.06, k); a = 0.4 * (1.0 - k); heat = 1.0 - k; }
          else { p += position * (0.03 + 0.32 * k); p.y += 0.35 * k * k; size = mix(0.16, 0.6, sqrt(k)); a = 0.3 * (1.0 - k) * (1.0 - k); heat = max(0.0, 1.0 - k * 5.0); }
          if (born < 0.0 || born > stop) a = 0.0;
          // a rocket coming at you is small, so its nose glows. Only seen from ahead: it never covers the shooter's target
          bool warn = seed.z > 1.5; float ahead = 0.0;
          if (warn) {
            p = from + vel * t + way * ${(0.62 * LONG).toFixed(2)}; ahead = smoothstep(0.75, 0.97, dot(way, normalize(cameraPosition - p)));
            size = 0.55 * (0.85 + 0.15 * sin(t * 45.0)); a = t <= stop ? 0.9 * ahead : 0.0; heat = 1.0; flame = 1.0;
          }
          vec4 at = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * at;
          a *= smoothstep(0.8, 2.6, -at.z); // never in your face
          // seen from right behind, the smoke piles up over the target, so it is thinner from there
          if (!warn) a *= mix(1.0, 0.18, smoothstep(0.85, 0.99, abs(dot(normalize(at.xyz), mat3(modelViewMatrix) * way))));
          gl_PointSize = clamp(size * tall * projectionMatrix[1][1] * 0.5 / max(0.1, -at.z), warn ? 18.0 : 1.0, 90.0);
        }`,
      fragmentShader: `
        uniform vec3 colour; varying float a, heat; varying float flame;
        void main() {
          float r = 1.0 - 2.0 * length(gl_PointCoord - 0.5); if (r <= 0.0 || a <= 0.0) discard;
          float k = a * smoothstep(0.0, 0.7, r);
          vec3 c = flame > 0.5 ? mix(colour, vec3(1.0, 0.9, 0.7), heat * heat * 0.7) * 1.5 : mix(vec3(0.3, 0.31, 0.35), colour, heat * 0.8);
          gl_FragColor = vec4(c * k, flame > 0.5 ? 0.0 : k); // flame adds light, smoke covers
        }`,
    });
    const m = new THREE.Points(geo, mat); m.frustumCulled = false; m.userData.shared = true;
    m.onBeforeRender = (r) => { mat.uniforms.tall.value = r.domElement.height; };
    return m;
  }
  // One stays in the scene, unseen, so the first rocket does not wait for the shader to compile.
  const warm = trail(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 0); warm.material.uniforms.stop.value = -1;
  return { geo, warm, body, trail };
}
