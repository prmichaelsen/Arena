// How a level's conveyor belts look: dark rubber with bright arrows that run along it at the belt's real speed, between
// steel rails, and smaller arrows along both sides, so that the way it goes shows from the ground too.
// Picture only: beltAt() and move() in shared.js do the carrying. A belt's box in the level is `bare`, so shapes.js leaves it to this.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const AMBER = 0xffa51f, RAIL = 0.25;

export function belts(world, list, clockU) {
  if (!list.length) return;
  const steel = [], moving = [];
  for (const { min, max, v } of list) {
    // laid out going towards +z, then turned to the way it runs
    const pace = Math.hypot(...v), h = max[1] - min[1], east = Math.abs(v[0]) > Math.abs(v[1]);
    const long = max[east ? 0 : 2] - min[east ? 0 : 2], wide = max[east ? 2 : 0] - min[east ? 2 : 0], half = wide / 2;
    const put = new THREE.Matrix4().makeRotationY(Math.atan2(v[0], v[1])).setPosition((min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2);
    const block = (w, y0, y1, d, x, z) => steel.push(new THREE.BoxGeometry(w, y1 - y0, d).translate(x, (y0 + y1) / 2, z).applyMatrix4(put));
    // a flat strip with arrows: `run` is how far along it a corner is, how far across, half its width, and the pace
    const strip = (w, turn, x, y) => {
      const g = new THREE.PlaneGeometry(w, long), p = g.attributes.position, run = [];
      for (let i = 0; i < p.count; i++) run.push(p.getY(i), p.getX(i), w / 2, pace);
      g.setAttribute('run', new THREE.Float32BufferAttribute(run, 4));
      moving.push(g.rotateX(Math.PI / 2).rotateZ(turn).translate(x, y, 0).applyMatrix4(put));
    };
    block(wide - 0.2, 0, h - 0.15, long, 0, 0);
    for (const k of [-1, 1]) {
      block(RAIL, h - 0.12, h + 0.02, long, k * (half - RAIL / 2), 0);
      block(wide - RAIL * 2, h - 0.12, h + 0.01, 0.2, 0, k * (long / 2 - 0.1));
      strip(h - 0.18, Math.PI / 2, k * (half - 0.04), h / 2 - 0.03);
    }
    strip(wide - RAIL * 2, 0, 0, h);
  }
  world.add(new THREE.Mesh(mergeGeometries(steel), new THREE.MeshPhongMaterial({ color: 0x59647a, specular: 0x5a6a80, shininess: 38 })));
  world.add(new THREE.Mesh(mergeGeometries(moving), new THREE.ShaderMaterial({
    uniforms: { clockU, c: { value: new THREE.Color(AMBER) } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 run; varying vec4 at; void main() { at = run; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec4 at; uniform float clockU; uniform vec3 c;
      // a stripe over the first \`w\` of every 1, soft at the edges, and its average where stripes get too fine to see
      float stripe(float s, float w) { float f = fwidth(s), k = abs(fract(s) - 0.5) * 2.0; return mix(smoothstep(1.0 - w - f, 1.0 - w + f, k), w, clamp(f * 2.0 - 0.6, 0.0, 1.0)); }
      void main() {
        float along = at.x - clockU * at.w, across = abs(at.y), top = step(0.6, at.z);
        float arrow = stripe((along + across * mix(1.6, 0.75, top)) / mix(1.75, 3.5, top), mix(0.4, 0.2, top)) * (1.0 - smoothstep(0.78, 0.8, across / at.z));
        float rib = stripe(along / 0.5, 0.16) * top;
        gl_FragColor = vec4(mix(vec3(0.022, 0.025, 0.032) * (1.0 + 1.6 * rib), c * 0.8, arrow), 1.0);
      }`,
  })));
}
