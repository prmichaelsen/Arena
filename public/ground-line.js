// A line of light that lies on the ground: the Range Beam's, which marks how far it hurts (cone.js), and the Dash Beam's, which marks where a
// dash ends (dash-mark.js). ACROSS pieces from side to side, DEEP pieces thick. Whoever draws one fills its two attributes:
// `position` (x, y, z) and `line` (along it -1 to 1, 0 at its outer edge to 1, how clear), one column of ROW points after the other.
import * as THREE from 'three';

export const ACROSS = 48, DEEP = 4, ROW = DEEP + 1;
export const LINE = (ACROSS + 1) * ROW; // points in it; the furthest one is ACROSS / 2 * ROW
const squares = [];
for (let i = 0; i < ACROSS; i++) for (let j = 0; j < DEEP; j++) { const a = i * ROW + j, b = a + ROW; squares.push(a, b, a + 1, b, b + 1, a + 1); }
// The Range Beam's look. `f` is `line`; `show`, `heat` (0 to 1) and `colour` are set from outside.
const BRIGHT = `
  void main() {
    float edge = 1.0 - smoothstep(0.38, 0.5, f.y), glow = 0.35 * (1.0 - f.y) * (1.0 - f.y);
    float a = max(edge * 0.95, glow) * (1.0 - smoothstep(0.7, 1.0, abs(f.x))) * f.z; // its two ends fade out
    gl_FragColor = vec4(mix(colour, vec3(1.0), 0.25 * edge + 0.4 * heat * heat), a * show);
  }`;
export function groundLine(scene, colour, paint = BRIGHT) {
  const g = new THREE.BufferGeometry().setIndex(squares);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('line', new THREE.BufferAttribute(new Float32Array(LINE * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { heat: { value: 0 }, show: { value: 0 }, colour: { value: new THREE.Color(colour) } },
    vertexShader: `
      attribute vec3 line; varying vec3 f;
      void main() { f = line; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float heat, show; uniform vec3 colour; varying vec3 f; ${paint}`,
  }));
  m.frustumCulled = false; m.userData.shared = true; scene.add(m);
  return m;
}
