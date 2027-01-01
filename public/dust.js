// What a vehicle's wheels throw up, and what a hover bike blows away from under it: low, thin clouds in the colour of the ground.
// One list of specks for everybody, used round and round, drawn in one go and moved by the graphics card. Thin enough to see through.
import * as THREE from 'three';

const LIFE = 1.1, MANY = 200, MANY_PHONE = 110; // s

export function dust(scene, phone) {
  const n = phone ? MANY_PHONE : MANY, g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(n * 4).fill(-1e3), 4), go = new THREE.BufferAttribute(new Float32Array(n * 4), 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('spot', at); g.setAttribute('go', go); for (const a of [at, go]) a.setUsage(THREE.DynamicDrawUsage); // spot: where, and when; go: how fast, and how big
  const u = { t: { value: 0 }, tall: { value: 800 }, colour: { value: new THREE.Color() } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `uniform float t, tall; attribute vec4 go, spot; varying float a;
      void main() { float k = (t - spot.w) / ${LIFE.toFixed(1)}; a = k > 0.0 && k < 1.0 ? 1.0 - k : 0.0;
        vec3 p = spot.xyz + go.xyz * (1.0 - exp(-3.0 * k)) * 0.45; p.y += 0.25 * k;
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = a > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0);
        a *= smoothstep(0.0, 0.12, k) * smoothstep(1.5, 4.0, -v.z); gl_PointSize = min(go.w * (0.5 + 1.2 * k) * tall * projectionMatrix[1][1] * 0.5 / max(0.5, -v.z), 90.0); }`,
    fragmentShader: 'uniform vec3 colour; varying float a; void main() { float r = 1.0 - 2.0 * length(gl_PointCoord - 0.5); if (r <= 0.0) discard; gl_FragColor = vec4(colour, 0.3 * a * r * r); }' }));
  m.frustumCulled = false; m.visible = false; m.userData.shared = true; scene.add(m);
  let next = 0, last = -9; const owed = new Map(), spread = () => Math.random() - 0.5;
  return {
    mesh: m,
    // cars: what garage.js keeps; spots(c): the places on the ground it throws from; t in seconds
    frame(cars, spots, dt, t, colour, tall) {
      let fresh = 0; u.t.value = t; u.tall.value = tall;
      for (const c of cars) {
        const speed = Math.hypot(c.v[0], c.v[2]); let due = (owed.get(c.id) ?? 0) + Math.max(0, speed - 5) * 1.3 * dt; const from = due >= 1 ? spots(c) : [];
        if (!from.length) due = Math.min(due, 1);
        for (; due >= 1 && from.length; due--) {
          const p = from[Math.floor(Math.random() * from.length)], i = next; next = (next + 1) % n; fresh++;
          at.setXYZW(i, p[0] + spread() * 0.4, p[1] + 0.12, p[2] + spread() * 0.4, t); go.setXYZW(i, c.v[0] * 0.25 + spread() * 3, 0.8 + Math.random() * 1.4, c.v[2] * 0.25 + spread() * 3, 0.5 + Math.random() * 0.5);
        }
        owed.set(c.id, due);
      }
      if (fresh) { at.needsUpdate = go.needsUpdate = true; u.colour.value.copy(colour); last = t; }
      m.visible = t - last < LIFE;
    },
  };
}
