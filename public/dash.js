// The Dash Beam: two black beams with white glowing edges that slide out to the left and right of whoever is dashing
// and curve back like the arms of a crossbow, shortest when they set off and longest where the dash ends, the dark sheet they sweep, and a ribbon behind each tip.
// Picture only: how a dash moves is in shared.js, and whom the beams hit is in sim.js.
import * as THREE from 'three';
import { wingAt, wingBack } from './shared.js';

const OWN = 0.13; // how large the beams are on our own weapon, against their true size
const DELAY = 0.08; // s: other fighters are drawn this far in the past (game.js), so their beams are too
const FADE = 0.28, ROWS = 40, TALL = 0.16; // s the beams take to go once the dash is over; how many places the sheet remembers; half the height of a ribbon

// One beam, from 0 to 1 along +x: a four-sided spike, and a thin bar along each of its edges. It is cut into lengths, which bowed() bends.
const ROOT = 0.15, corners = [[ROOT, 0], [0, ROOT * 1.5], [-ROOT, 0], [0, -ROOT * 1.5]]; // [up, ahead]
const lengths = (each) => { const N = 14, thick = (x) => 1 - x ** 1.6; for (let i = 0; i < N; i++) each(i / N, thick(i / N), (i + 1) / N, thick((i + 1) / N)); };
const bowed = (colour, bend) => { // bend: how far back the tip is, in the beam's own measure
  const m = new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide, transparent: true });
  m.onBeforeCompile = (s) => { s.uniforms.bend = bend; s.vertexShader = `uniform float bend;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z -= bend * position.x * position.x;'); };
  m.customProgramCacheKey = () => 'bowed'; return m;
};
function spike() {
  const pos = []; corners.forEach(([y, z], i) => { const [b, c] = corners[(i + 1) % 4]; pos.push(0, 0, 0, 0, b, c, 0, y, z); lengths((x, k, x1, k1) => pos.push(x, y * k, z * k, x1, y * k1, z * k1, x, b * k, c * k, x1, y * k1, z * k1, x1, b * k1, c * k1, x, b * k, c * k)); });
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}
function edges() {
  const pos = [], R = 0.012;
  for (const [y, z] of corners) for (let i = 0; i < 4; i++) {
    const p = (n) => { const a = n * Math.PI / 2; return [Math.sin(a) * R, Math.cos(a) * R]; }, [a, b] = p(i), [c, d] = p(i + 1);
    lengths((x, k, x1, k1) => { const t = 0.5 + k / 2, u = 0.5 + k1 / 2; pos.push(x, y * k + a * t, z * k + b * t, x1, y * k1 + a * u, z * k1 + b * u, x, y * k + c * t, z * k + d * t, x, y * k + c * t, z * k + d * t, x1, y * k1 + a * u, z * k1 + b * u, x1, y * k1 + c * u, z * k1 + d * u); });
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}

export function wings(scene) {
  const live = new Map(), geo = { spike: spike(), edges: edges() };
  const index = []; for (let i = 0; i < ROWS - 1; i++) for (const s of [0, 1, 2, 4, 5, 6, 8, 10]) { const a = i * 12 + s, b = a + 12; index.push(a, b, a + 1, b, b + 1, a + 1); }
  function sheet() { // each row: four places along the left beam, from the tip in, four along the right, from the root out, then the ribbon behind each tip, bottom and top. `edge`: 1 at a tip, 2 to 3 up a ribbon; and when it was swept
    const g = new THREE.BufferGeometry().setIndex(index);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROWS * 36), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(ROWS * 24), 2).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, wide: { value: 3 } },
      vertexShader: 'attribute vec2 edge; varying vec2 f; void main() { f = edge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t, wide; varying vec2 f;
        void main() {
          float left = clamp(1.0 - (t - f.y) / ${FADE.toFixed(2)}, 0.0, 1.0), ribbon = step(1.5, f.x);
          float line = mix(smoothstep(1.0 - 0.11 / wide, 1.0 - 0.04 / wide, f.x), smoothstep(0.62, 0.85, abs(f.x - 2.5) * 2.0), ribbon);
          gl_FragColor = vec4(vec3(line * 0.75), max(line, mix(0.5 * f.x, 0.85, ribbon)) * left * left);
        }`,
    }));
    m.frustumCulled = false; m.userData.shared = true; scene.add(m);
    return m;
  }
  function make() {
    const bend = { value: 0 }, black = bowed(0x030408, bend), white = bowed(0xccd0dc, bend);
    const beams = [1, -1].map((s) => { const g = new THREE.Group(); for (const [a, b] of [[geo.spike, black], [geo.edges, white]]) { const m = new THREE.Mesh(a, b); m.frustumCulled = false; m.userData.shared = true; g.add(m); } g.userData.s = s; scene.add(g); return g; });
    return { beams, black, white, bend, sheet: sheet(), rows: [] };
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
    // where(id): { at, up } the feet and how far up the beams are, or { at, own, k } for our own: the front of the weapon in our hand, how we
    // are turned, and how much is done (null once it is over); in third person { at, up, k }, at full size. Our own are small and stay on the weapon, so that the whole bow is in sight.
    frame(dt, where) {
      for (const [id, c] of live) {
        const f = where(id); if (!f) { end(id); continue; }
        c.age += dt;
        if (c.over === null) {
          if ('k' in f) { if (f.k === null) c.over = c.age; else c.k = f.k; } else { c.k = Math.max(0, Math.min(1, c.age * 1000 / c.w.lasts)); if (c.age * 1000 >= c.ms) { c.k = Math.min(1, c.ms / c.w.lasts); c.over = c.age; } }
        }
        const gone = c.over === null ? 0 : (c.age - c.over) / FADE; if (gone >= 1) { end(id); continue; }
        const reach = wingAt(c.w, c.k), shown = c.age >= 0;
        mid.copy(f.at); if (!f.own) mid.y += f.up;
        if (shown && !f.own && c.d.y < -0.05 && c.from && c.from.y - mid.y < 0.002 && c.from.distanceTo(mid) > 0.05) c.d.setY(0).normalize(); // its dive has met the floor and goes on along it
        (c.from ??= new THREE.Vector3()).copy(mid);
        const size = f.own ? OWN : 1;
        for (const b of c.beams) {
          b.visible = shown; if (f.own) { side.set(1, 0, 0).applyQuaternion(f.own); ahead.set(0, 0, -1).applyQuaternion(f.own); } else { side.copy(c.across); ahead.copy(c.d); }
          side.multiplyScalar(b.userData.s); up.crossVectors(ahead, side);
          b.quaternion.setFromRotationMatrix(turn.makeBasis(side, up, ahead)); b.position.copy(mid).addScaledVector(side, f.own ? 0 : 0.3); b.scale.set(Math.max(0.05, (reach - (f.own ? 0 : 0.3)) * size), 1, 1);
          b.scale.y = b.scale.z = (f.own ? 0.16 : 1.6) * (1 - 0.7 * gone); // stouter on others, to be seen from afar
          c.bend.value = wingBack(c.w, reach) * size / b.scale.z;
        }
        c.black.opacity = c.white.opacity = 1 - gone * gone;
        c.sheet.visible = shown && !f.own && c.rows.length > 1; // on our own screen it would only cut across the view
        const u = c.sheet.material.uniforms; u.t.value = c.age; u.wide.value = Math.max(0.5, reach);
        if (shown && c.over === null) { c.rows.push({ p: mid.clone(), reach, at: c.age }); if (c.rows.length > ROWS) c.rows.shift(); }
        const { position, edge } = c.sheet.geometry.attributes, n = c.rows.length;
        for (let i = 0; i < ROWS && n; i++) {
          const r = c.rows[Math.min(i, n - 1)];
          [[-1, 1, 0], [-0.67, 0.67, 0], [-0.33, 0.33, 0], [-0.06, 0, 0], [0.06, 0, 0], [0.33, 0.33, 0], [0.67, 0.67, 0], [1, 1, 0], [-1, 2, -TALL], [-1, 3, TALL], [1, 2, -TALL], [1, 3, TALL]].forEach(([part, tip, up], j) => {
            const out = part * r.reach, back = wingBack(c.w, out);
            position.setXYZ(i * 12 + j, r.p.x + c.across.x * out - c.d.x * back, r.p.y + up - c.d.y * back, r.p.z + c.across.z * out - c.d.z * back); edge.setXY(i * 12 + j, tip, r.at);
          });
        }
        position.needsUpdate = edge.needsUpdate = true;
      }
    },
  };
}
