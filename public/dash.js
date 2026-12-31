// The Dash Beam at work: the two curved blades of light of the weapon (launcher.js) shoot out to the left and right of whoever is dashing,
// short when they set off and longest where the dash ends, its jets burn, and the blades leave a sheet of light behind, brightest at the tips.
// They come out of the weapon, and their tips are where the sim has them.
// Picture only: how a dash moves is in shared.js, and whom the beams hit is in sim.js.
import * as THREE from 'three';
import { wingAt, wingBack } from './shared.js';

const OWN = (k) => ({ out: 0.38 + 0.13 * k, back: 0.08 + 0.05 * k }); // metres, in our own view: how far the tips are to the sides and back, so that they stay on the screen
const DELAY = 0.08; // s: other fighters are drawn this far in the past (game.js), so their beams are too
const FADE = 0.28, ROWS = 40, TALL = 0.07; // s the light takes to go once the dash is over; how many places the sheet remembers; half the height of the ribbon behind each tip
const ACROSS = [1, 0.67, 0.33, 0]; // how far along a blade the points of the sheet are, from the tip in

export function wings(scene) {
  const live = new Map();
  const index = []; for (let i = 0; i < ROWS - 1; i++) for (const s of [0, 1, 2, 4, 5, 6, 8, 10]) { const a = i * 12 + s, b = a + 12; index.push(a, b, a + 1, b, b + 1, a + 1); }
  function sheet() { // each row: four places along the left blade, from the tip in, four along the right, from the weapon out, then the ribbon behind each tip, bottom and top. `edge`: 1 at a tip, 2 to 3 up a ribbon; and when it was swept
    const g = new THREE.BufferGeometry().setIndex(index);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROWS * 36), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(ROWS * 24), 2).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, dark: { value: 0 } },
      vertexShader: 'attribute vec2 edge; varying vec2 f; void main() { f = edge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t, dark; varying vec2 f;
        void main() {
          float left = clamp(1.0 - (t - f.y) / ${FADE.toFixed(2)}, 0.0, 1.0), ribbon = step(1.5, f.x), mid = 1.0 - abs(f.x - 2.5) * 2.0;
          float a = mix(0.07 + 0.26 * f.x * f.x, mid * 0.8, ribbon);
          gl_FragColor = vec4(mix(vec3(0.12, 0.27, 1.0), vec3(0.95, 1.0, 1.12), mix(0.35 * f.x + 0.4 * left * left, mid * left, ribbon)), a * left * left);
          if (dark > 0.5) gl_FragColor = vec4(vec3(1.0 - ribbon * 1.4 * smoothstep(0.35, 0.65, mid)), mix(0.03 + 0.2 * f.x * f.x, 0.85 * smoothstep(0.0, 0.4, mid), ribbon) * left * left); // the black look: white, and behind each tip a black line with white edges
        }`,
    }));
    m.frustumCulled = false; m.userData.shared = true; scene.add(m);
    return m;
  }
  sheet(); // stays, with nothing to see, so that the first dash does not wait for the shader
  const mid = new THREE.Vector3(), ends = [new THREE.Vector3(), new THREE.Vector3()], spots = Array.from({ length: 8 }, () => new THREE.Vector3());
  function end(id) { const c = live.get(id); if (!c) return; scene.remove(c.sheet); c.sheet.geometry.dispose(); c.sheet.material.dispose(); live.delete(id); }
  return {
    live, end, clear() { for (const id of [...live.keys()]) end(id); },
    // `id` sets off along d with the beams going out along +-across. ms: how long until it ends, for other people's; our own says so itself.
    start(id, w, d, across, ms) { end(id); live.set(id, { sheet: sheet(), rows: [], w, d: new THREE.Vector3(...d), across: new THREE.Vector3(...across), ms, age: ms === undefined ? 0 : -DELAY, k: 0, over: null }); },
    // where(id): { held } the weapon in their hands (holder in guns.js), with { at, up }, their feet and how far up the tips are, or without them in
    // our own view; `dark`, for the black look (dash-look.js); and { k } for our own dash: how much of it is done, null once it is over. Called after the weapons were put in place.
    frame(dt, where) {
      for (const [id, c] of live) {
        const f = where(id); if (!f) { end(id); continue; }
        c.age += dt;
        if (c.over === null) {
          if ('k' in f) { if (f.k === null) c.over = c.age; else c.k = f.k; } else { c.k = Math.max(0, Math.min(1, c.age * 1000 / c.w.lasts)); if (c.age * 1000 >= c.ms) { c.k = Math.min(1, c.ms / c.w.lasts); c.over = c.age; } }
        }
        const gone = c.over === null ? 0 : (c.age - c.over) / FADE; if (gone >= 1) { end(id); continue; }
        const reach = wingAt(c.w, c.k), shown = c.age >= 0, open = Math.min(1, Math.max(0, c.age) / 0.05) * (1 - gone) ** 2, thrust = shown ? Math.min(1, 0.4 + c.age / 0.06) * (1 - gone) ** 1.5 : 0;
        if (!f.at) { c.sheet.visible = false; f.held.dash(OWN(reach / c.w.wing), open, thrust); continue; }
        mid.copy(f.at); mid.y += f.up;
        if (shown && c.d.y < -0.05 && c.from && c.from.y - mid.y < 0.002 && c.from.distanceTo(mid) > 0.05) c.d.setY(0).normalize(); // its dive has met the floor and goes on along it
        (c.from ??= new THREE.Vector3()).copy(mid);
        ends.forEach((p, i) => p.copy(mid).addScaledVector(c.across, (i ? 1 : -1) * reach).addScaledVector(c.d, -wingBack(c.w, reach)));
        const points = f.held.dash(ends, open, thrust);
        if (points && shown && c.over === null) {
          ACROSS.forEach((k, j) => points(k, spots[j], spots[7 - j])); c.rows.push({ p: spots.map((p) => p.toArray()), at: c.age }); if (c.rows.length > ROWS) c.rows.shift();
        }
        const n = c.rows.length; c.sheet.visible = n > 1; c.sheet.material.uniforms.t.value = c.age; c.sheet.material.uniforms.dark.value = +!!f.dark; if (n < 2) continue;
        const { position, edge } = c.sheet.geometry.attributes;
        for (let i = 0; i < ROWS; i++) {
          const { p, at } = c.rows[Math.min(i, n - 1)], put = (j, [x, y, z], up, tip) => { position.setXYZ(i * 12 + j, x, y + up, z); edge.setXY(i * 12 + j, tip, at); };
          p.forEach((q, j) => put(j, q, 0, ACROSS[j < 4 ? j : 7 - j])); [p[0], p[7]].forEach((q, j) => { put(8 + j * 2, q, -TALL, 2); put(9 + j * 2, q, TALL, 3); });
        }
        position.needsUpdate = edge.needsUpdate = true;
      }
    },
  };
}
