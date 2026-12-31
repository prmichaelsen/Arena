import * as THREE from 'three';

// The Range Beam's look, for MODELS in guns.js: a Meshy model of a wide dish of plates, and the lights on it.
// The model points along -x; angles are in degrees round its axis, which lies at y = AXIS.
const AXIS = 0.056, TURN = Math.PI / 180, mix = THREE.MathUtils.lerp;
const at = (x, r, degrees) => [x, AXIS + r * Math.sin(degrees * TURN), r * Math.cos(degrees * TURN)];

// Eight of the plates on the back of the dish, the side its holder sees: from and to, in degrees, then how far along
// the gun each corner lies (inner and outer at `from`, inner and outer at `to`), measured on the model.
const INNER = 0.097, OUTER = 0.2;
const PLATES = [
  [92, 121, -0.329, -0.358, -0.324, -0.346],
  [33, 55, -0.309, -0.339, -0.319, -0.350],
  [351, 366, -0.313, -0.339, -0.311, -0.334],
  [314, 328, -0.328, -0.350, -0.326, -0.343],
  [283, 299, -0.331, -0.359, -0.329, -0.354],
  [236, 256, -0.329, -0.353, -0.331, -0.358],
  [194, 212, -0.319, -0.342, -0.325, -0.344],
  [149, 171, -0.319, -0.341, -0.318, -0.342],
];
// a wedge laid just above the dish's own plate, facing +x
function plate([from, to, a, b, c, d]) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 1), { position: p, normal: n } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) + 0.5, out = p.getY(i) + 0.5;
    p.setXYZ(i, ...at(mix(mix(a, b, out), mix(c, d, out), t), mix(INNER, OUTER, out), mix(from, to, t))); n.setXYZ(i, 1, 0, 0);
  }
  return g;
}

// A lit ridge runs through each plate, from the barrel to the mouth: along the neck, then from the plate's outer edge
// over the lip, and inside the dish down to its inner ring. Each stop: [along the gun, how far out, half its width].
const NECK = [[-0.1, 0.098, 0.006], [-0.2, 0.098, 0.006], [-0.26, 0.094, 0.007], [-0.305, 0.09, 0.009], [-0.325, 0.1, 0.011]];
const LIP = [[-0.348, 0.198, 0.02], [-0.362, 0.232, 0.018], [-0.41, 0.238, 0.015], [-0.476, 0.24, 0.013], [-0.492, 0.228, 0.012], [-0.484, 0.205, 0.011], [-0.462, 0.18, 0.01], [-0.408, 0.124, 0.007]];
const DEEP = 0.012;
function ridge(stops, degrees) { // a bar with four sides through the stops, its outer face on them
  const p = [], index = [], side = [-Math.sin(degrees * TURN), Math.cos(degrees * TURN)];
  stops.forEach(([x, r, half], i) => {
    const [x0, r0] = stops[Math.max(0, i - 1)], [x1, r1] = stops[Math.min(stops.length - 1, i + 1)], l = Math.hypot(x1 - x0, r1 - r0);
    const dx = (r1 - r0) / l * DEEP, dr = -(x1 - x0) / l * DEEP; // away from the metal
    for (const [w, k] of [[-1, 0], [1, 0], [1, -1], [-1, -1]]) { const [a, y, z] = at(x + dx * k, r + dr * k, degrees); p.push(a, y + side[1] * w * half, z + side[0] * w * half); }
    if (i) for (let s = 0; s < 4; s++) { const a = i * 4 - 4 + s, b = i * 4 - 4 + (s + 1) % 4; index.push(a, b, a + 4, b, b + 4, a + 4); }
  });
  const g = new THREE.BufferGeometry().setIndex([...index, 0, 2, 1, 0, 3, 2, ...[0, 1, 2, 0, 2, 3].map((c) => c + p.length / 3 - 4)]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals();
  return g;
}

const rim = (x, r, thick) => new THREE.TorusGeometry(r, thick, 8, 40).rotateY(Math.PI / 2).translate(x, AXIS, 0);
const clamp = (v) => Math.min(1, Math.max(0, v));
export const CONE = {
  as: 'cone-dish-3', // the name of its shapes in the store; rename it when they change
  file: 'cone-2', // assets/gun-cone-2.glb; made by the scripts in agent/design/mocks/cone-gun/originals
  long: 0.95, grip: [0.3, -0.08],
  strips: [[0.2, 0.062, 0.087, 0.34, 0.018, 0.014], [0.2, 0.062, -0.087, 0.34, 0.018, 0.014], [0.02, 0.17, 0, 0.16, 0.01, 0.022]],
  // the round lights: a rim and an inner ring in the dish, coils on the neck, the lens and spike in the middle, the battery
  glow: () => [
    rim(-0.478, 0.216, 0.011), rim(-0.4, 0.12, 0.008), rim(-0.27, 0.088, 0.01), rim(-0.215, 0.082, 0.01), rim(-0.16, 0.078, 0.01),
    new THREE.CylinderGeometry(0.052, 0.052, 0.02, 24).rotateZ(Math.PI / 2).translate(-0.428, AXIS, 0),
    new THREE.ConeGeometry(0.03, 0.07, 8).rotateZ(Math.PI / 2).translate(-0.47, AXIS, 0),
    new THREE.CylinderGeometry(0.046, 0.046, 0.16, 20).rotateZ(Math.PI / 2).translate(-0.13, -0.188, -0.002),
    ...PLATES.map(plate), ...PLATES.flatMap(([from, to]) => [ridge(NECK, (from + to) / 2), ridge(LIP, (from + to) / 2)]),
  ],
  // Where a light sits in the ammo meter, 0 to 1: it goes dark once the bar is below that. The barrel takes the first 0.4
  // from the back. The plates are nearly flat, so they take 0.4 to 0.8 from the middle out, and the lip and the mouth the rest.
  fill: (x, y, z) => {
    if (x > -0.31) return 0.4 * clamp((0.37 - x) / 0.68);
    if (x > -0.36) return 0.4 + 0.4 * clamp((Math.hypot(y - AXIS, z) - INNER) / (OUTER - INNER));
    return 0.8 + 0.2 * clamp((-0.36 - x) / 0.13);
  },
};
