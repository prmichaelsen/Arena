import * as THREE from 'three';

// The Dash Beam's look, for MODELS in guns.js: a black weapon from Meshy with a heavy crossbow head, whose two short arms end in sockets, a
// rocket nozzle behind each arm, and white light along its edges. Out of each socket comes a curved blade of light, and out of the nozzles the
// flames of a dash: `launch`, drawn by launcher.js. The model points along -x. How it was made: agent/design/mocks/dash-beam/originals.
// Nothing stands between the arms: the originator took out a sword that was there.
// The lights lie on the models: found by lines.py. When a model changes, give its file
// and its `as` a new name (browsers keep assets/ for a day, and an open page keeps what it has) and measure again.
const line = (r, points, thin = 1) => { // a thin round bar through the points, `thin` times as thick at its end; one that keeps its thickness goes straight from point to point
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, thin === 1 ? 'catmullrom' : 'centripetal', 0), n = points.length * (thin === 1 ? 10 : 5), g = new THREE.TubeGeometry(path, n, r, 6);
  if (thin === 1) return g;
  const at = g.attributes.position, v = new THREE.Vector3(), mid = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) { const k = Math.floor(i / 7) / n; path.getPointAt(k, mid); v.fromBufferAttribute(at, i).lerp(mid, k * (1 - thin)); at.setXYZ(i, v.x, v.y, v.z); }
  return g;
};
const both = (r, points, thin) => [1, -1].map((s) => line(r, points.map(([x, y, z]) => [x, y, s * z]), thin));

// On the map and in other fighters' hands. Lights: the front of the arms, two lines over the nose, and two on each flank.
const DASH = { as: 'dash-launcher', src: '/assets/dash-gun-2.glb', long: 1, grip: [0.3, -0.05], day: 1.1, strips: [], glow: () => [
  ...both(0.0062, [[-0.4385, 0.0557, 0.072], [-0.4345, 0.054, 0.0993], [-0.4295, 0.053, 0.1267], [-0.4235, 0.0519, 0.154], [-0.415, 0.051, 0.1813], [-0.4045, 0.0496, 0.2087], [-0.3905, 0.0445, 0.236], [-0.3705, 0.0443, 0.2633], [-0.3465, 0.0437, 0.2907], [-0.3135, 0.043, 0.318]], 0.7),
  ...both(0.0038, [[-0.462, -0.0106, 0.035], [-0.4745, 0.0088, 0.035], [-0.4745, 0.0862, 0.035], [-0.461, 0.1056, 0.035], [-0.43, 0.133, 0.035], [-0.411, 0.1348, 0.035], [-0.375, 0.135, 0.035]]),
  ...both(0.0036, [[-0.133, 0.089, 0.0582], [-0.127, 0.091, 0.0538], [-0.1113, 0.1047, 0.048], [-0.0957, 0.1183, 0.0422], [-0.08, 0.132, 0.0363]]),
  ...both(0.0036, [[-0.038, 0.012, 0.0566], [0.004, 0.048, 0.0535], [0.018, 0.06, 0.0546], [0.036, 0.0607, 0.0545], [0.09, 0.063, 0.0508], [0.1153, 0.093, 0.054], [0.128, 0.108, 0.044]])],
  launch: { root: [-0.257, 0.043, 0.38], out: [0.2, 0, 0.98], rest: 0.3, thick: [0.013, 0.036], jet: [-0.142, 0.033, 0.154], wide: 0.056, flame: [1.3, 0.38, 1.3] } };

// In your own view: the same head, held straight ahead in one gauntlet in the middle of the screen, with a nozzle on each side of the fist.
// Lights: along the top of the front of the arms, where you see them; two lines over the housing; and a ring round the wrist.
DASH.view = 'dash-fist';
const FIST = { as: 'dash-gauntlet-2', src: '/assets/dash-fist-2.glb', long: 1, grip: [0, 0], day: 1.1, strips: [], glow: () => [
  ...both(0.0034, [[-0.1412, 0.0212, 0.05], [-0.14, 0.0205, 0.0662], [-0.137, 0.0203, 0.0824], [-0.133, 0.0202, 0.0987], [-0.128, 0.0199, 0.1149], [-0.122, 0.0146, 0.1311], [-0.11, 0.0146, 0.1473], [-0.0995, 0.0115, 0.1636], [-0.0855, 0.0106, 0.1798], [-0.066, 0.009, 0.196]], 0.7),
  ...both(0.002, [[-0.16, -0.03, 0.0145], [-0.1613, -0.019, 0.0145], [-0.1613, 0.023, 0.0145], [-0.1597, 0.0334, 0.0145], [-0.1525, 0.044, 0.0145], [-0.1456, 0.0468, 0.0145], [-0.1351, 0.0502, 0.0145], [-0.1038, 0.0504, 0.0145], [-0.0933, 0.049, 0.0145], [-0.062, 0.049, 0.0145]]),
  new THREE.TorusGeometry(1, 0.07, 8, 48).rotateY(Math.PI / 2).scale(0.03, 0.0378, 0.0385).translate(0.088, 0, 0)],
  launch: { root: [-0.031, 0, 0.231], out: [0.17, 0, 0.98], rest: 0.2, thick: [0.0068, 0.0095], jet: [0.046, -0.003, 0.118], wide: 0.036, flame: [0.3, 0.2, 0.5] } };
export const DASH_GUN = { dash: DASH, 'dash-fist': FIST };
