// The bomb of the Bomb mode: four orange tanks in a steel cradle, made on Meshy (agent/design/mocks/bomb). It stands on 0, 0.74 m wide,
// 0.6 m tall and 0.54 m deep. Its lights, a band all round and a dome on top, are made here. `userData.lamp` is their material: whoever shows
// the bomb sets the colour, which is how it blinks.
import * as THREE from 'three';
import { fetchModel } from './stands.js';

export const SIZE = [0.74, 0.6, 0.54], MODEL = 'bomb-1'; // metres: across, up, deep; and assets/<this>.glb. A new model needs a new name: browsers keep the old file for a day
const GLASS = { x: 0.37, z: 0.2696, round: 0.152, y: [0.211, 0.267], cells: 44 }, DOME = { y: 0.523, r: 0.0955, up: 0.077, rings: 7 }; // where the dark glass is on the model, a hair further out
let shapes = null; // the same for every bomb

// The band's outline, seen from above, `d` metres along it from the middle of a long side: [x, z, and which way is out]
function along(d) {
  const { x, z, round: r } = GLASS, a = x - r, b = z - r, arc = r * Math.PI / 2, all = 4 * (a + b + arc); d = ((d % all) + all) % all;
  for (let k = 0, first = a, u = 1; ; k++) { // side by side: half of the first long one, a corner, a short side, a corner and so on
    const side = k ? (k % 2 ? 2 * b : 2 * a) : first, [cx, cz] = [[a, b], [a, -b], [-a, -b], [-a, b]][k % 4], t = k * Math.PI / 2; u = [Math.cos(t), -Math.sin(t)];
    if (d <= side || k === 4) { const n = [Math.sin(t), Math.cos(t)]; return [cx + n[0] * r - u[0] * (side - d), cz + n[1] * r - u[1] * (side - d), n[0], n[1]]; }
    d -= side; if (d <= arc) { const w = t + d / r, n = [Math.sin(w), Math.cos(w)]; return [cx + n[0] * r, cz + n[1] * r, ...n]; }
    d -= arc;
  }
}
function lights() { // cells of light with the dark glass between them, brightest in their middle, and a dome with ribs like a beacon's.
  // Over 1 is brighter than the lamp's colour, so that it shines like the other lights of the game.
  const at = [], tint = [], index = [], { x, z, round: r, y, cells } = GLASS, all = 4 * (x + z - 2 * r) + 2 * Math.PI * r;
  const strip = (rows) => { const n = rows[0].length, from = at.length / 3; for (const [i, row] of rows.entries()) for (const [j, [p, c]] of row.entries()) { at.push(...p); tint.push(c, c, c); if (i && j) { const q = from + i * n + j; index.push(q - n - 1, q - n, q, q - n - 1, q, q - 1); } } };
  for (let i = 0; i < cells; i++) {
    const ends = [0.05, 0.95].map((k) => along((i + k) / cells * all));
    strip([[y[0], 1], [(y[0] + y[1]) / 2, 1.7], [y[1], 1]].map(([h, c]) => ends.map(([a, b]) => [[a, h, b], c])));
  }
  const rows = []; for (let i = 0; i <= DOME.rings; i++) for (const c of i % 2 ? [0.9, 1.6] : [1.6, 0.9]) { const t = i / DOME.rings * Math.PI / 2; rows.push(Array.from({ length: 25 }, (_, j) => { const s = j / 24 * 2 * Math.PI, w = DOME.r * Math.cos(t); return [[Math.sin(s) * w, DOME.y + DOME.up * Math.sin(t), Math.cos(s) * w], c]; })); }
  for (let i = 1; i + 1 < rows.length; i += 2) strip([rows[i], rows[i + 1]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(index); return g;
}
const plain = () => (shapes ??= { lights: lights(), box: new THREE.BoxGeometry(0.64, 0.5, 0.4).translate(0, 0.25, 0) });

export const loadBomb = () => fetchModel(MODEL).catch(() => {}); // ahead of the first bomb, so that it is not a plain box for a moment
export function bombModel() {
  const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: 0xffa030, vertexColors: true }), skin = new THREE.MeshPhongMaterial({ color: 0x2b303c, emissive: 0x15181f, specular: 0x20262e, shininess: 35 });
  const add = (geo, material) => { const m = new THREE.Mesh(geo, material); m.userData.shared = true; g.add(m); return m; };
  const body = add(plain().box, skin); add(plain().lights, lamp); // a plain box until the model is here, and if it never comes
  g.userData = { lamp, mats: [] };
  g.userData.ready = fetchModel(MODEL).then((gltf) => gltf.scene.traverse((x) => { if (!x.isMesh) return; add(x.geometry, skin).scale.copy(x.scale); body.removeFromParent(); skin.map = x.material.map; skin.color.setScalar(1.65); skin.emissive.set(0); skin.needsUpdate = true; })).catch((e) => console.warn('no model for the bomb', e));
  return g;
}
