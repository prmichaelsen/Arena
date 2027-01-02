// @scry.entry
// id: code.arena-blizzard-drift~286bbf9b
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:blizzard", "blizzard", "topic:rendering", "rendering", "shader", "drift"]
// summary: >
//   The snow that ArenaCraft's blizzard blows between you and everything else, your own soldier in third person and your gun in first person included: a ball
//   round the camera, drawn over the finished level, with torn white drifts and flakes from one small picture made when the level loads. Also: drift.js,
//   snow over the player, whiteout in front of the character, full-screen snow, blowing snow texture, depthTest off, few.
// rationale: >
//   Fog and flakes alone left a soldier three metres from the camera as clear as on the map, which looked wrong (reported on 2027-01-02).
// applies: >
//   changing how much snow lies over the player, making the blizzard cheaper, drawing other weather close to the camera
// seeded_questions:
//   - "Why does the blizzard's snow show in front of my own soldier in ArenaCraft?"
//   - "snow over the player third person three.js"
// @scry.entry.end
import * as THREE from 'three';

const W = 256, H = 512; // across and down: flakes are long and thin
// The picture, the same again past each of its edges: in red torn drifts, long from side to side, in green flakes as short streaks along the wind.
function picture() {
  const red = new Float32Array(W * H), green = new Float32Array(W * H), smooth = (t) => t * t * (3 - 2 * t);
  for (const [nx, ny, much] of [[3, 7, 0.45], [6, 15, 0.3], [13, 31, 0.16], [29, 64, 0.09]]) { // squares of chance across and down, each finer than the last
    const dice = Float32Array.from({ length: nx * ny }, Math.random), at = (i, j) => dice[(j % ny) * nx + (i % nx)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W * nx, v = y / H * ny, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j); red[y * W + x] += much * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); }
  }
  for (let n = 0; n < 420; n++) {
    const x0 = Math.random() * W, y0 = Math.random() * H, long = 1.5 + Math.random() * 5, wide = 0.7 + Math.random() * 1.1, bright = 0.35 + Math.random() * 0.65;
    for (let i = -10; i <= 10; i++) for (let j = -9; j <= 9; j++) { const s = i * 0.97 - j * 0.12, t = i * 0.48 + j * 0.97, k = bright * Math.exp(-((s / long) ** 2) - (t / wide) ** 2), at = ((Math.floor(y0) + j + H) % H) * W + ((Math.floor(x0) + i + W) % W); green[at] = Math.max(green[at], k); }
  }
  const data = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { data[i * 4] = 255 * Math.min(1, red[i]); data[i * 4 + 1] = 255 * green[i]; data[i * 4 + 3] = 255; }
  const map = new THREE.DataTexture(data, W, H); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.needsUpdate = true; return map;
}

// colour: of the blizzard. few: one layer of snow instead of two, for a phone. Set `uniforms.much` of what comes back, 0 to 1.
export function drift(colour, clockU, few) {
  const map = picture(), layer = (times, fast, down) => `texture2D(map, vec2(at.x * ${times}.0 - t * ${fast}, at.y * ${times}.0 * 0.5 + t * ${down})).rg`;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 12), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, uniforms: { clockU, map: { value: map }, c: { value: colour }, much: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }', // it stays upright and does not turn with the eye
    fragmentShader: `varying vec2 at; uniform sampler2D map; uniform float clockU, much; uniform vec3 c;
      void main() {
        float t = mod(clockU, 600.0), up = abs(at.y - 0.5) * 2.0; vec2 a = ${few ? layer(4, '1.3', '0.325') : layer(3, '1.0', '0.25')}${few ? '' : `, b = ${layer(5, '1.6', '0.4')}`};
        float snow = ${few ? 'a.r' : 'a.r * 0.55 + b.r * 0.45'}, flake = ${few ? 'a.g' : 'max(a.g, b.g)'} * (1.0 - smoothstep(0.6, 0.85, up)); snow = mix(smoothstep(0.34, 0.72, snow), 0.4, smoothstep(0.55, 0.9, up)); // straight up and down the picture would run together in one point
        gl_FragColor = vec4(mix(c * (0.84 + 0.16 * snow), vec3(0.60, 0.67, 0.73), flake), much * max(0.18 + 0.58 * snow, 0.9 * flake));
      }` }));
  m.material.userData.veiled = true; // the fog leaves it alone (fog.js)
  m.material.addEventListener('dispose', () => map.dispose()); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; return m;
}
