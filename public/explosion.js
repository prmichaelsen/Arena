// The explosion of a crate. The fire and the smoke are a film, 36 frames of it in one picture (how it was made:
// agent/design/mocks/crate-blast), drawn on a card that faces the eye. Sparks that fly off as streaks and a ring that
// runs over the ground as far as the blast reaches are worked out on the graphics card. One explosion is three draws.
import * as THREE from 'three';

export const LIFE = 2.3; // s, the smoke included
const N = 6, SPREAD = 0.75, FLOOR = 0.725; // the film: frames in a row, how it is spread over the frames, where its floor is (flipbook.py)
const FILM = 1.55, SPARKS = 80, POOL = 8; // the card's side for each metre the blast reaches; sparks in each; how many at once
const LIGHT = 300, GLOW = 0.75; // its light on what is near, and for how many seconds

const cardShader = {
  vertexShader: `
    uniform float k, side, flip, turn; varying vec2 at; varying float near;
    void main() {
      at = uv; if (flip > 0.5) at.x = 1.0 - at.x;
      float c = cos(turn), s = sin(turn), size = side * (1.0 + 0.16 * k); vec2 q = position.xy * mat2(c, -s, s, c) * size;
      vec4 p = modelViewMatrix * vec4(0.0, ${(FLOOR - 0.5).toFixed(3)} * side + 0.9 * k * k, 0.0, 1.0); float far = length(p.xyz);
      p.xy += q; p.xyz *= 1.0 - min(0.32 * side / far, 0.5); // nearer to the eye, looking the same, so that the ground and what stands about does not cut it
      near = mix(0.4, 1.0, smoothstep(1.0, 4.5, far)); // whoever stands in it still sees something
      gl_Position = k < 1.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D film, cover; uniform float k; varying vec2 at; varying float near;
    vec2 cell(float i) { return (vec2(mod(i, ${N}.0), ${N - 1}.0 - floor(i / ${N}.0)) + clamp(at, 0.004, 0.996)) / ${N}.0; }
    void main() {
      float i = ${N * N - 1}.0 * pow(k, ${SPREAD}), a = floor(i), b = min(a + 1.0, ${N * N - 1}.0), m = i - a;
      vec3 c = mix(texture2D(film, cell(a)).rgb, texture2D(film, cell(b)).rgb, m);
      float hides = mix(texture2D(cover, cell(a)).r, texture2D(cover, cell(b)).r, m);
      float fire = smoothstep(0.08, 0.6, c.r - 0.6 * c.b), fade = (1.0 - smoothstep(0.55, 1.0, k)) * near;
      float white = smoothstep(0.45, 0.95, c.b); // the hottest parts are white in the film, and with the game's glow on top nothing would be seen in them
      c *= mix(vec3(0.62), mix(vec3(0.95), vec3(0.62, 0.42, 0.16), white), max(fire, white * smoothstep(0.5, 0.2, k))); // the smoke is a little darker than in the film
      vec2 from = at - vec2(0.5, ${(1 - FLOOR + 0.08).toFixed(3)}); float flash = exp(-dot(from, from) * 26.0) * (1.0 - smoothstep(0.0, 0.035, k)) * (1.0 - smoothstep(0.12, 0.25, dot(from, from)));
      gl_FragColor = vec4(c * fade + vec3(1.0, 0.86, 0.62) * flash * 2.0 * near, hides * fade);
    }`,
};
const sparkShader = {
  vertexShader: `
    attribute vec3 dir, seed; uniform float t, reach; varying float heat; varying float across;
    vec3 where(float t) { // thrown out, slowed by the air, falling, and lying on the ground in the end
      float d = 2.4; vec3 p = dir * reach * mix(1.6, 5.2, seed.x * seed.x) * (1.0 - exp(-d * t)) / d; p.y += 0.7 - 6.5 * t * t; p.y = max(p.y, 0.04); return p;
    }
    void main() {
      float life = mix(0.45, 1.25, seed.y), left = 1.0 - t / life, tail = mix(0.02, 0.05, seed.z); heat = max(left, 0.0);
      vec4 a = modelViewMatrix * vec4(where(t), 1.0), b = modelViewMatrix * vec4(where(max(0.0, t - tail)), 1.0);
      vec2 way = a.xy / max(0.1, -a.z) - b.xy / max(0.1, -b.z); way = length(way) > 1e-5 ? normalize(way) : vec2(1.0, 0.0);
      vec4 p = position.y > 0.0 ? a : b; float wide = max(mix(0.022, 0.05, seed.z) * (0.4 + 0.6 * heat), -p.z * 0.0012);
      p.xy += vec2(-way.y, way.x) * position.x * wide + way * position.y * wide; across = position.x;
      gl_Position = left > 0.0 && p.z < -0.1 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: `
    varying float heat, across;
    void main() { float a = 1.0 - across * across; gl_FragColor = vec4(mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.82, 0.45), heat) * (0.5 + 2.2 * heat), a * smoothstep(0.0, 0.25, heat)); }`,
};
const ringShader = {
  vertexShader: `uniform float reach, k; varying vec2 at; void main() { at = uv * 2.0 - 1.0; vec4 p = modelViewMatrix * vec4(position * reach * 2.0 + vec3(0.0, 0.06, 0.0), 1.0); gl_Position = k < 1.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0); }`,
  fragmentShader: `
    uniform float k; varying vec2 at;
    void main() {
      float r = length(at), edge = 1.0 - pow(1.0 - k, 2.6), behind = (edge - r) / 0.3; if (r > 1.0 || r > edge || behind > 1.0) discard;
      gl_FragColor = vec4(1.0, 0.55, 0.2, pow(1.0 - behind, 3.0) * (1.0 - k) * (1.0 - k) * 0.85);
    }`,
};

// art: where pictures are kept while the page is open. lamp(): one of the game's own lights to use for a moment.
export function explosions(scene, art, lamp, ready) {
  const load = (name) => {
    if (art[name]) return art[name];
    const t = art[name] = new THREE.TextureLoader().load(`/assets/${name}.jpg`, () => { t.ready = true; ready(t); }); // on the graphics card before the first crate goes
    if (name === 'blast') t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const film = load('blast'), cover = load('blast-cover');
  const card = new THREE.PlaneGeometry(1, 1), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), streaks = new THREE.InstancedBufferGeometry();
  {
    streaks.setIndex([0, 1, 2, 2, 1, 3]); streaks.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); streaks.instanceCount = SPARKS;
    const dir = [], seed = [], v = new THREE.Vector3();
    for (let i = 0; i < SPARKS; i++) { v.randomDirection(); v.y = Math.abs(v.y) * 1.1 - 0.1; dir.push(...v.normalize().toArray()); seed.push(Math.random(), Math.random(), Math.random()); }
    streaks.setAttribute('dir', new THREE.InstancedBufferAttribute(new Float32Array(dir), 3)); streaks.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 3));
  }
  const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const pool = Array.from({ length: POOL }, () => {
    const mats = [
      new THREE.ShaderMaterial({ ...cardShader, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { film: { value: film }, cover: { value: cover }, k: { value: 1 }, side: { value: 9 }, flip: { value: 0 }, turn: { value: 0 } } }),
      new THREE.ShaderMaterial({ ...sparkShader, ...light, side: THREE.DoubleSide, uniforms: { t: { value: 9 }, reach: { value: 6 } } }),
      new THREE.ShaderMaterial({ ...ringShader, ...light, side: THREE.DoubleSide, uniforms: { k: { value: 1 }, reach: { value: 6 } } })];
    const g = new THREE.Group(); [card, streaks, flat].forEach((geo, i) => { const m = new THREE.Mesh(geo, mats[i]); m.frustumCulled = false; g.add(m); });
    scene.add(g); return { g, mats, t: LIFE, lamp: null };
  });
  let next = 0, warm = 3; // drawn a few times with nothing to see, so that the first explosion does not wait for the shaders
  return {
    ready: () => !!(film.ready && cover.ready),
    // at: the ground under its middle; reach: how far it does harm
    at([x, y, z], reach) {
      const b = pool[next++ % POOL], [fire, sparks, ring] = b.mats.map((m) => m.uniforms);
      b.t = 0; b.g.visible = true; b.g.position.set(x, y, z); b.g.children[1].rotation.y = Math.random() * 7;
      fire.side.value = reach * FILM * (0.92 + Math.random() * 0.16); fire.flip.value = Math.random() < 0.5 ? 1 : 0; fire.turn.value = (Math.random() - 0.5) * 0.3;
      sparks.reach.value = ring.reach.value = reach;
      b.lamp = lamp(); b.lamp.position.set(x, y + 1.6, z); b.lamp.color.set(0xff9a3c); b.where = b.lamp.position.clone();
    },
    frame(dt) {
      if (warm) warm--;
      for (const b of pool) {
        if (b.t >= LIFE) { b.g.visible = warm > 0; continue; }
        b.t += dt; const k = Math.min(1, b.t / LIFE);
        b.mats[0].uniforms.k.value = k; b.mats[1].uniforms.t.value = b.t; b.mats[2].uniforms.k.value = Math.min(1, b.t / 0.42);
        if (!b.lamp) continue;
        if (b.t > GLOW || !b.lamp.position.equals(b.where)) { b.lamp = null; continue; } // done, or something else took the light
        b.lamp.intensity = LIGHT * (1 - b.t / GLOW) ** 2 * (0.85 + 0.15 * Math.sin(b.t * 70));
      }
    },
  };
}
