// The Dash Beam: two black beams with white glowing edges that slide out to the left and right of whoever is dashing,
// shortest when they set off and longest where the dash ends, and the dark sheet they sweep behind them.
// Picture only: how a dash moves is in shared.js, and whom the beams hit is in sim.js.
import * as THREE from 'three';
import { wingAt } from './shared.js';

const DELAY = 0.08; // s: other fighters are drawn this far in the past (game.js), so their beams are too
const FADE = 0.28, ROWS = 40; // s the beams take to go once the dash is over; how many places the sheet remembers

// One beam, from 0 to 1 along +x: a four-sided spike, and a thin bar along each of its edges.
const ROOT = 0.15, corners = [[ROOT, 0], [0, ROOT * 1.5], [-ROOT, 0], [0, -ROOT * 1.5]]; // [up, ahead]
function spike() {
  const pos = []; corners.forEach(([y, z], i) => { const [b, c] = corners[(i + 1) % 4]; pos.push(0, y, z, 1, 0, 0, 0, b, c, 0, 0, 0, 0, b, c, 0, y, z); });
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}
function edges() {
  const pos = [], R = 0.02;
  for (const [y, z] of corners) for (let i = 0; i < 4; i++) {
    const p = (n) => { const a = n * Math.PI / 2; return [Math.sin(a) * R, Math.cos(a) * R]; }, [a, b] = p(i), [c, d] = p(i + 1);
    pos.push(0, y + a, z + b, 1, a * 0.5, b * 0.5, 0, y + c, z + d, 0, y + c, z + d, 1, a * 0.5, b * 0.5, 1, c * 0.5, d * 0.5);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}

export function wings(scene) {
  const live = new Map(), geo = { spike: spike(), edges: edges() };
  const index = []; for (let i = 0; i < ROWS - 1; i++) for (const s of [0, 2]) { const a = i * 4 + s, b = a + 4; index.push(a, b, a + 1, b, b + 1, a + 1); }
  function sheet() { // each row: left tip, left root, right root, right tip; `edge`: 1 at a tip, and when it was swept
    const g = new THREE.BufferGeometry().setIndex(index);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROWS * 12), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(ROWS * 8), 2).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, wide: { value: 3 } },
      vertexShader: 'attribute vec2 edge; varying vec2 f; void main() { f = edge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t, wide; varying vec2 f;
        void main() {
          float left = clamp(1.0 - (t - f.y) / ${FADE.toFixed(2)}, 0.0, 1.0), line = smoothstep(1.0 - 0.11 / wide, 1.0 - 0.04 / wide, f.x);
          gl_FragColor = vec4(vec3(line * 1.2), max(line, 0.5 * f.x) * left * left);
        }`,
    }));
    m.frustumCulled = false; m.userData.shared = true; scene.add(m);
    return m;
  }
  function make() {
    const black = new THREE.MeshBasicMaterial({ color: 0x030408, side: THREE.DoubleSide, transparent: true }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true });
    const beams = [1, -1].map((s) => { const g = new THREE.Group(); for (const [a, b] of [[geo.spike, black], [geo.edges, white]]) { const m = new THREE.Mesh(a, b); m.frustumCulled = false; m.userData.shared = true; g.add(m); } g.userData.s = s; scene.add(g); return g; });
    return { beams, black, white, sheet: sheet(), rows: [] };
  }
  const warm = make(); warm.beams.forEach((b) => b.scale.setScalar(1e-4)); // stays, unseen, so that the first dash does not wait for the shaders
  const turn = new THREE.Matrix4(), side = new THREE.Vector3(), ahead = new THREE.Vector3(), up = new THREE.Vector3(), mid = new THREE.Vector3();
  function end(id) {
    const c = live.get(id); if (!c) return;
    c.beams.forEach((b) => scene.remove(b)); scene.remove(c.sheet); c.black.dispose(); c.white.dispose(); c.sheet.geometry.dispose(); c.sheet.material.dispose(); live.delete(id);
  }
  return {
    live, end, clear() { for (const id of [...live.keys()]) end(id); },
    // `id` sets off along d with the beams going out along +-across. ms: how long until it ends, for other people's; our own says so itself.
    start(id, w, d, across, ms) { end(id); live.set(id, { ...make(), w, d: new THREE.Vector3(...d), across: new THREE.Vector3(...across), ms, age: ms === undefined ? 0 : -DELAY, k: 0, over: null }); },
    // where(id): { at, up } the feet and how far up the beams are, or { at, own, k } for our own: our eye, and how much is done (null once it is over).
    // Our own are drawn a little ahead of the eye, or they would be out of sight to both sides.
    frame(dt, where) {
      for (const [id, c] of live) {
        const f = where(id); if (!f) { end(id); continue; }
        c.age += dt;
        if (c.over === null) {
          if (f.own) { if (f.k === null) c.over = c.age; else c.k = f.k; } else { c.k = Math.max(0, Math.min(1, c.age * 1000 / c.w.lasts)); if (c.age * 1000 >= c.ms) { c.k = Math.min(1, c.ms / c.w.lasts); c.over = c.age; } }
        }
        const gone = c.over === null ? 0 : (c.age - c.over) / FADE; if (gone >= 1) { end(id); continue; }
        const reach = wingAt(c.w, c.k), shown = c.age >= 0;
        mid.copy(f.at); if (f.own) mid.addScaledVector(c.d, 1.9).y -= 0.42; else mid.y += f.up;
        for (const b of c.beams) {
          b.visible = shown; side.copy(c.across).multiplyScalar(b.userData.s); ahead.copy(c.d); up.crossVectors(ahead, side);
          b.quaternion.setFromRotationMatrix(turn.makeBasis(side, up, ahead)); b.position.copy(mid).addScaledVector(side, f.own ? 0.35 : 0.3); b.scale.set(Math.max(0.05, reach - 0.3), 1, 1);
          b.scale.y = b.scale.z = 1 - 0.7 * gone;
        }
        c.black.opacity = c.white.opacity = 1 - gone * gone;
        c.sheet.visible = shown && c.rows.length > 1; const u = c.sheet.material.uniforms; u.t.value = c.age; u.wide.value = Math.max(0.5, reach);
        if (shown && c.over === null) { c.rows.push({ p: mid.clone(), reach, at: c.age }); if (c.rows.length > ROWS) c.rows.shift(); }
        const { position, edge } = c.sheet.geometry.attributes, n = c.rows.length;
        for (let i = 0; i < ROWS && n; i++) {
          const r = c.rows[Math.min(i, n - 1)];
          [[-r.reach, 1], [-0.3, 0], [0.3, 0], [r.reach, 1]].forEach(([out, tip], j) => {
            position.setXYZ(i * 4 + j, r.p.x + c.across.x * out, r.p.y + c.across.y * out, r.p.z + c.across.z * out); edge.setXY(i * 4 + j, tip, r.at);
          });
        }
        position.needsUpdate = edge.needsUpdate = true;
      }
    },
  };
}
