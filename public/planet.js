import * as THREE from 'three';

// The ringed gas giant in the sky. Cloud bands are stirred by the nebula picture, the ring is
// thousands of thin bands with gaps, and ice particles orbit inside it (inner ones faster).
// Sizes are in planet radii inside the shaders; `clockU` is the shared clock in seconds.
const R = 90, INNER = 1.28, OUTER = 2.2, GRAINS = 16000;
const POLE = new THREE.Vector3(0.38, 0.9, 0.05).normalize(); // which way the planet leans
const LIGHT = new THREE.Vector3(-0.8, 0.55, 0.35).normalize();

const ringGlsl = `
  float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  float ringAt(float r) { // how solid the ring is at this distance from the planet
    float d = 0.3 + 0.5 * n1(r * 14.0) + 0.3 * n1(r * 47.0) + 0.22 * (n1(r * 130.0) - 0.5);
    d *= mix(0.32, 1.0, smoothstep(1.42, 1.55, r));                       // faint inner ring
    d *= 1.0 - 0.94 * smoothstep(0.045, 0.03, abs(r - 1.88));             // the wide gap
    d *= 1.0 - 0.8 * smoothstep(0.012, 0.006, abs(r - 2.09));             // the narrow one
    return clamp(d, 0.0, 1.0) * smoothstep(${INNER.toFixed(2)}, ${(INNER + 0.05).toFixed(2)}, r) * smoothstep(${OUTER.toFixed(2)}, ${(OUTER - 0.025).toFixed(3)}, r);
  }
  float planetShade(vec3 p, vec3 l) { // the planet's shadow falling across the ring
    float b = dot(p, l);
    return b > 0.0 ? 1.0 : mix(0.06, 1.0, smoothstep(0.96, 1.03, sqrt(max(dot(p, p) - b * b, 0.0))));
  }`;

export function planet(picture, clockU, pixelRatio) {
  const group = new THREE.Group();
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), POLE);
  const light = { value: LIGHT.clone().applyQuaternion(group.quaternion.clone().invert()) };
  const eye = { value: new THREE.Vector3() }; // towards the player; fixed, as the sky follows the camera
  const place = 'varying vec3 vP; void main() { vP = position / ' + R.toFixed(1) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({
    uniforms: { map: { value: picture }, clockU, light, eye }, vertexShader: place,
    fragmentShader: `uniform sampler2D map; uniform float clockU; uniform vec3 light, eye; varying vec3 vP; ${ringGlsl}
      float swirl(vec2 q) { return dot(textureLod(map, q, 1.0).rgb, vec3(0.5, 0.3, 0.6)); }
      void main() {
        vec3 n = normalize(vP);
        float lat = asin(clamp(n.y, -1.0, 1.0)), lon = atan(n.z, n.x) / 6.2831853 + clockU / 420.0;
        float jet = 0.05 * sin(lat * 17.0) * sin(clockU / 60.0);
        // whole even repeats round the planet, so the mirrored picture has no seam
        float big = swirl(vec2(lon * 2.0 + jet, lat * 1.3)), fine = swirl(vec2(lon * 6.0 - jet * 2.0, lat * 3.4 + 0.3));
        float calm = smoothstep(1.45, 0.9, abs(lat));
        vec2 s = vec2((fract(lon - 0.62) - 0.5) * 6.2831853 * cos(lat), lat + 0.34) / vec2(0.26, 0.11); // one great oval storm
        float eyeWall = dot(s, s), storm = exp(-eyeWall * 1.4);
        float y = lat + ((big - 0.3) * 0.13 + (fine - 0.3) * 0.06) * calm + storm * 0.07 * sin(eyeWall * 5.0);
        float b = 0.62 * n1(y * 9.0 + 20.0) + 0.38 * n1(y * 27.0 + 5.0);
        vec3 c = mix(vec3(0.30, 0.13, 0.055), vec3(0.62, 0.36, 0.15), smoothstep(0.16, 0.42, b));
        c = mix(c, vec3(0.86, 0.66, 0.38), smoothstep(0.4, 0.62, b));
        c = mix(c, vec3(0.95, 0.86, 0.66), smoothstep(0.64, 0.86, b));
        c *= 0.8 + 0.55 * fine * calm + 0.25 * big;
        c = mix(c, vec3(0.75, 0.27, 0.10), storm * 0.75);
        c = mix(c, vec3(0.36, 0.42, 0.50), 0.55 * smoothstep(1.0, 1.4, abs(lat))); // cooler poles
        float day = dot(n, light), lit = smoothstep(-0.12, 0.85, day);
        float t = -n.y / light.y; // where sunlight crossed the ring on its way here
        float shade = t > 0.0 ? 1.0 - 0.72 * ringAt(length(n + light * t)) : 1.0;
        float face = max(dot(n, normalize(eye - vP)), 0.0);
        c *= (0.012 + 0.82 * lit * shade) * mix(0.5, 1.0, pow(face, 0.45));
        c += vec3(0.75, 0.5, 0.28) * pow(1.0 - face, 4.0) * lit * 0.35;
        gl_FragColor = vec4(c, 1.0);
      }` }));

  const haze = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 64, 48), new THREE.ShaderMaterial({
    uniforms: { light, eye }, vertexShader: place, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `uniform vec3 light, eye; varying vec3 vP;
      void main() {
        vec3 n = normalize(vP), v = normalize(vP - eye);
        float miss = length(cross(eye, v)); // closest this line of sight comes to the planet's centre
        gl_FragColor = vec4(vec3(0.95, 0.66, 0.36) * pow(smoothstep(1.05, 0.995, miss), 2.0) * smoothstep(-0.2, 0.7, dot(n, light)) * 0.45, 1.0);
      }` }));

  const ring = new THREE.Mesh(new THREE.RingGeometry(R * INNER, R * OUTER, 160).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { light }, vertexShader: place, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    fragmentShader: `uniform vec3 light; varying vec3 vP; ${ringGlsl}
      void main() {
        float r = length(vP.xz), d = ringAt(r);
        vec3 c = mix(vec3(0.42, 0.30, 0.22), vec3(0.88, 0.76, 0.58), 0.65 * n1(r * 21.0) + 0.35 * n1(r * 80.0));
        gl_FragColor = vec4(c * 0.72 * planetShade(vP, light), d * 0.72);
      }` }));

  // Ice and rock. Each grain keeps its own orbit; the shader moves them, so they cost no script time.
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const orbit = new Float32Array(GRAINS * 3), look = new Float32Array(GRAINS * 2);
  for (let i = 0; i < GRAINS; i++) {
    let r; do r = Math.sqrt(INNER ** 2 + rnd() * ((OUTER + 0.09) ** 2 - INNER ** 2)); while (Math.abs(r - 1.88) < 0.035 && rnd() < 0.93);
    const stray = rnd() < 0.12; // a few drift above and below the ring
    orbit.set([r, rnd() * Math.PI * 2, (rnd() + rnd() - 1) * (stray ? 0.05 : 0.012)], i * 3);
    look.set([rnd() ** 7, rnd()], i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(orbit, 3)); geo.setAttribute('look', new THREE.BufferAttribute(look, 2));
  const grains = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { clockU, light, px: { value: pixelRatio } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 look; uniform float clockU, px; uniform vec3 light; varying vec3 vC; ${ringGlsl}
      void main() {
        float r = position.x, a = position.y - clockU * 0.075 / pow(r, 1.5);
        vec3 p = vec3(cos(a) * r, position.z, sin(a) * r);
        float glint = 0.65 + 0.35 * sin(clockU * (0.6 + look.y * 2.0) + look.y * 90.0);
        vC = mix(vec3(1.0, 0.78, 0.52), vec3(0.8, 0.9, 1.0), look.y) * (0.22 + 0.9 * look.x) * glint * planetShade(p, light);
        gl_PointSize = (1.2 + 2.6 * look.x) * px;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p * ${R.toFixed(1)}, 1.0);
      }`,
    fragmentShader: 'varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * smoothstep(0.5, 0.15, d), 1.0); }' }));
  grains.frustumCulled = false; // its stored positions are orbits, not places

  haze.renderOrder = -0.47; ring.renderOrder = -0.45; grains.renderOrder = -0.4; // over an evening sky (land.js), and behind the sand of a storm (storm.js) and everything in the level
  group.add(ball, haze, ring, grains);
  group.place = (x, y, z) => { group.position.set(x, y, z); eye.value.set(-x, -y, -z).applyQuaternion(group.quaternion.clone().invert()).divideScalar(R); return group; };
  return group;
}
