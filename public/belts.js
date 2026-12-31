// How a level's conveyor belts look: panels of light set into the floor. The panels stay where they are, and the light runs
// along them at the belt's real speed: a wave with a pointed front, and thin beams down its length. A bright line marks each
// side. Nothing stands above the floor.
// Picture only: beltAt() and move() in shared.js do the carrying.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LIFT = 0.015; // metres above the floor, so that the two do not flicker through each other

export function belts(world, list, clockU) {
  if (!list.length) return;
  const strips = list.map(({ min, max, v, c = 0x2ee6ff }) => {
    const pace = Math.hypot(...v), way = v.map((x) => x / pace), mid = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2], half = [(max[0] - min[0]) / 2, (max[2] - min[2]) / 2];
    const g = new THREE.PlaneGeometry(half[0] * 2, half[1] * 2).rotateX(-Math.PI / 2).translate(mid[0], max[1] + LIFT, mid[1]);
    // for each corner: how far along it is, measured over the map so that the light runs on over a joint, how far across, half the width, and the pace
    const p = g.attributes.position, wide = half[Math.abs(way[0]) > Math.abs(way[1]) ? 1 : 0], tint = new THREE.Color(c), run = [], hue = [];
    for (let i = 0; i < p.count; i++) {
      run.push(p.getX(i) * way[0] + p.getZ(i) * way[1], (p.getZ(i) - mid[1]) * way[0] - (p.getX(i) - mid[0]) * way[1], wide, pace);
      hue.push(tint.r, tint.g, tint.b);
    }
    g.setAttribute('run', new THREE.Float32BufferAttribute(run, 4)); g.setAttribute('hue', new THREE.Float32BufferAttribute(hue, 3));
    return g;
  });
  world.add(new THREE.Mesh(mergeGeometries(strips), new THREE.ShaderMaterial({
    uniforms: { clockU }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute vec4 run; attribute vec3 hue; varying vec4 at; varying vec3 c; void main() { at = run; c = hue; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec4 at; varying vec3 c; uniform float clockU;
      const float PANEL = 3.0, WAVE = 12.0, BEAM = 6.0; // metres: a panel, from one wave to the next, from one streak in a beam to the next
      // 0 to 1 over every 1, dim behind and brightest at the front, or its average \`mean\` where it gets too fine to see
      float comet(float s, float sharp, float mean) { float f = fract(s), w = fwidth(s); return mix(pow(f, sharp) * (1.0 - smoothstep(1.0 - max(w, 0.02) * 2.0, 1.0, f)), mean, clamp(w * 3.0 - 0.5, 0.0, 1.0)); }
      float line(float d, float w) { float f = fwidth(d); return 1.0 - smoothstep(w, w + max(f, 0.015), d); }
      void main() {
        float across = abs(at.y), go = at.x - mod(clockU * at.w, WAVE * BEAM);
        float tile = abs(fract(at.x / PANEL) - 0.5) * PANEL, gap = line(PANEL * 0.5 - tile, 0.05), inner = 1.0 - smoothstep(0.0, 0.9, min(PANEL * 0.5 - tile, at.z - 0.3 - across));
        float wave = comet((go + across * 0.9) / WAVE, 2.5, 0.28);
        float beam = 0.0; for (float k = 0.0; k < 2.0; k++) beam += line(abs(across - k * at.z * 0.46), 0.05) * (0.25 + 0.9 * comet(go / BEAM + k * 0.5, 3.0, 0.25));
        float side = line(abs(across - at.z + 0.16), 0.07);
        vec3 lit = c * (0.05 + 0.10 * inner + 0.6 * wave) * (1.0 - 0.75 * gap) + mix(c, vec3(1.0), 0.45) * (0.75 * beam + 0.35 * wave * wave * wave);
        lit = mix(lit, mix(c, vec3(1.0), 0.25) * (0.95 + 0.4 * wave), side);
        gl_FragColor = vec4(vec3(0.008, 0.011, 0.02) + lit * step(across, at.z - 0.02), 1.0);
      }`,
  })));
}
