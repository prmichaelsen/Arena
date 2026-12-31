import * as THREE from 'three';

// The Dash Beam's look, for MODELS in guns.js: a black weapon from Meshy whose two feathered wings sweep back like the arms of a crossbow,
// and the white light along its edges. The model points along -x. How it was made: agent/design/mocks/dash-beam/originals.
// Nothing stands between the wings: the originator took out a sword that was there.
// The lights lie on the models: pack.py prints the front edge of the wings and lines.py the other points. When a model changes, give its file
// and its `as` a new name (browsers keep assets/ for a day, and an open page keeps what it has) and measure again.
const line = (r, points, thin = 1) => { // a thin round bar through the points, `thin` times as thick at its end; one that keeps its thickness goes straight from point to point
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, thin === 1 ? 'catmullrom' : 'centripetal', 0), n = points.length * (thin === 1 ? 10 : 5), g = new THREE.TubeGeometry(path, n, r, 6);
  if (thin === 1) return g;
  const at = g.attributes.position, v = new THREE.Vector3(), mid = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) { const k = Math.floor(i / 7) / n; path.getPointAt(k, mid); v.fromBufferAttribute(at, i).lerp(mid, k * (1 - thin)); at.setXYZ(i, v.x, v.y, v.z); }
  return g;
};
const both = (r, points, thin) => [1, -1].map((s) => line(r, points.map(([x, y, z]) => [x, y, s * z]), thin));

// On the map and in other fighters' hands. Lights: the wings, two lines over the nose, and two on each flank.
const DASH = { as: 'dash-falcon', src: '/assets/dash-gun-1.glb', long: 1, grip: [0.3, -0.05], day: 1.1, strips: [], glow: () => [
  ...both(0.0062, [[-0.4305, 0.044, 0.071], [-0.4229, 0.044, 0.114], [-0.4048, 0.0435, 0.156], [-0.3666, 0.042, 0.198], [-0.3073, 0.04, 0.241], [-0.2248, 0.0395, 0.283], [-0.1609, 0.0395, 0.305], [-0.0175, 0.041, 0.326]], 0.4),
  ...both(0.0038, [[-0.4577, -0.0113, 0.031], [-0.4648, 0.0262, 0.031], [-0.4646, 0.0825, 0.031], [-0.4557, 0.1012, 0.031], [-0.4361, 0.12, 0.031], [-0.4167, 0.1362, 0.031], [-0.33, 0.137, 0.031]]),
  ...both(0.0036, [[-0.211, 0.084, 0.06], [-0.116, 0.084, 0.06], [-0.1023, 0.095, 0.059], [-0.0885, 0.106, 0.053], [-0.061, 0.128, 0.0394]]),
  ...both(0.0036, [[0.002, 0.029, 0.0607], [0.066, 0.06, 0.0607], [0.121, 0.06, 0.061], [0.137, 0.092, 0.0593], [0.145, 0.108, 0.052]])] };

// In your own view: the same wings on a short housing, held straight ahead in one gauntlet in the middle of the screen. Lights: the wings,
// along the top of their front edge, where you see them; two lines over the housing; and a ring round the wrist.
// `opens`: when you dash, these wings themselves slide out to the sides, see winged().
DASH.view = 'dash-fist';
const FIST = { as: 'dash-gauntlet', src: '/assets/dash-fist-1.glb', long: 1, grip: [0, 0], day: 1.1, strips: [], opens: true, glow: () => [
  ...both(0.0038, [[-0.089, 0.0052, 0.05], [-0.0865, 0.0052, 0.0687], [-0.0815, 0.0052, 0.0874], [-0.0735, 0.0052, 0.1062], [-0.0615, 0.005, 0.1249], [-0.0475, 0.005, 0.1436], [-0.031, 0.0045, 0.1623], [-0.017, 0.0037, 0.1811], [0.015, 0.0031, 0.1998], [0.081, 0.001, 0.2185]], 0.5),
  ...both(0.002, [[-0.1037, -0.02, 0.0134], [-0.1092, -0.01, 0.0134], [-0.1092, 0.01, 0.0134], [-0.107, 0.0183, 0.0134], [-0.096, 0.0236, 0.0134], [-0.085, 0.0283, 0.0134], [-0.063, 0.0283, 0.0134]]),
  new THREE.TorusGeometry(1, 0.075, 8, 48).rotateY(Math.PI / 2).scale(0.0375, 0.0362, 0.041).translate(0.1045, 0, 0)] };
export const DASH_GUN = { dash: DASH, 'dash-fist': FIST };

// The wings of a model that `opens` slide out: a shader moves everything further to the side than ROOT outward, evenly up to the tip, and lets
// the tip fall back in a curve. winged(the metal, the lights) returns set(metres): how far the tips are out, in the model's own measure.
const ROOT = 0.062, TIP = 0.22, BACK = 0.3; // half the width of the arm, which stays; where the folded tips are; how far back a tip goes for each unit it goes out
export function winged(...materials) {
  const open = { value: 0 };
  for (const m of materials) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, gl) => {
      before.call(m, s, gl); s.uniforms.open = open;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float open;').replace('#include <begin_vertex>', `#include <begin_vertex>
float side = (abs(position.z) - ${ROOT}) / ${(TIP - ROOT).toFixed(3)};
if (open > 0.0 && side > 0.0) { transformed.z += sign(position.z) * side * open; transformed.x += side * side * open * ${BACK}; }`);
    };
    m.customProgramCacheKey = () => `${key} winged-1`; // renamed whenever the shader changes, as an open page keeps the old one
  }
  return (out) => { open.value = Math.max(0, out - TIP); };
}
