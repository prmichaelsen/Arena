// The Range Beam: a cone of light from whoever is firing it. Rings run out along it, and it goes from
// the gun's own colour to white as it heats up. One cone and one hum for each fighter, kept while they fire.
// On the ground, a curved line marks how far ahead it hurts.
import * as THREE from 'three';

const HOLD = 0.22, FADE = 0.18; // seconds a cone lasts after the last word of it, then fades
const Y = new THREE.Vector3(0, 1, 0);

// The line on the ground: ACROSS pieces from side to side, DEEP pieces thick.
// The true end of the cone is the same distance from the eye all the way along, so to whoever fires it, it would look
// dead straight. So the line is true in the middle, and its sides bend back towards the eye, to BACK of the way out.
const ACROSS = 48, DEEP = 4, ROW = DEEP + 1, BACK = 0.5;
export const LINE = (ACROSS + 1) * ROW; // points in it; the furthest one is ACROSS / 2 * ROW
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const px = new Float32Array(ACROSS + 1), pz = new Float32Array(ACROSS + 1);
// Lays the line for a cone from `eye` along `d`. As in sim.js, its reach is measured from the eye and walls stop it.
// ray(o, d): how far to the level. Fills `at` (x, y, z) and `line` (along it -1 to 1, 0 at its outer edge to 1, how clear).
export function outline(eye, d, w, ray, at, line) {
  const pitch = clamp(Math.asin(clamp(d.y, -1, 1)), w.angle + 0.02 - Math.PI / 2, Math.PI / 2 - w.angle - 0.02), yaw = Math.atan2(d.x, d.z);
  const cp = Math.cos(pitch), sp = Math.sin(pitch), ca = Math.cos(w.angle), wide = Math.acos(Math.min(1, Math.sqrt(ca * ca - sp * sp) / cp));
  const low = [], best = [];
  for (let i = 0; i <= ACROSS; i++) {
    const u = (i / ACROSS * 2 - 1) * Math.PI / 2, turn = Math.sin(u) * wide, x = Math.sin(yaw + turn), z = Math.cos(yaw + turn);
    // the cone's lowest slope on this side, and the slope in it that reaches furthest over the ground
    const a = cp * Math.cos(turn), mid = Math.atan2(sp, a), half = Math.acos(Math.min(1, ca / Math.hypot(a, sp))), up = clamp(0, mid - half, mid + half);
    const cb = Math.cos(up), end = Math.max(0.05, Math.min(w.range, ray([eye.x, eye.y, eye.z], [x * cb, Math.sin(up), z * cb]) - 0.05) * cb);
    const s = end * (BACK + (1 - BACK) * Math.cos(u));
    low[i] = Math.tan(mid - half); best[i] = Math.tan(up); px[i] = x * s; pz[i] = z * s;
  }
  for (let i = 0, n = 0; i <= ACROSS; i++) {
    const a = Math.max(0, i - 1), b = Math.min(ACROSS, i + 1), tx = px[b] - px[a], tz = pz[b] - pz[a], len = Math.hypot(tx, tz) || 1, far = Math.hypot(px[i], pz[i]) || 1;
    let nx = -tz / len, nz = tx / len, facing = (nx * px[i] + nz * pz[i]) / far; // across the line, towards the eye
    if (facing > 0) { nx = -nx; nz = -nz; } else facing = -facing;
    const thick = Math.min(far * 0.5, 0.25 + 1.35 * facing); // seen from the eye, ground ahead is squashed flat: thicker there
    for (let j = 0; j <= DEEP; j++, n++) {
      const k = j / DEEP, x = px[i] + nx * thick * k, z = pz[i] + nz * thick * k, s = Math.hypot(x, z), y = eye.y + s * best[i];
      const ground = y - ray([eye.x + x, y, eye.z + z], [0, -1, 0]);
      at.set([eye.x + x, ground + 0.04, eye.z + z], n * 3);
      // only where the light would catch someone standing there: not far below it, nor over an edge
      line.set([i / ACROSS * 2 - 1, k, 1 - clamp((eye.y + s * low[i] - ground - 1.8) / 0.6, 0, 1)], n * 3);
    }
  }
}

export function cones(scene, ray) {
  const live = new Map();
  // 1 long and 1 wide at the far end, its point at 0,0,0, along +y
  const geo = new THREE.CylinderGeometry(1, 0.02, 1, 40, 12, true).translate(0, 0.5, 0);
  const make = (colour) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, heat: { value: 0 }, show: { value: 0 }, reach: { value: 1 }, colour: { value: new THREE.Color(colour) } },
      vertexShader: `
        varying float far, turn; varying vec3 at;
        void main() { far = position.y; turn = atan(position.x, position.z); vec4 p = modelViewMatrix * vec4(position, 1.0); at = p.xyz; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `
        uniform float t, heat, show, reach; uniform vec3 colour; varying float far, turn; varying vec3 at;
        void main() {
          float ring = pow(0.5 + 0.5 * sin(far * reach * 2.6 - t * (16.0 + 22.0 * heat)), 5.0);
          float streak = 0.6 + 0.4 * sin(turn * 9.0 + t * 5.0 + far * 7.0) * sin(turn * 5.0 - t * 8.0);
          float a = (0.10 + 0.10 * heat + ring * (0.22 + 0.3 * heat)) * streak * (1.0 - far * far * far);
          a *= smoothstep(0.3, 2.0, length(at)); // never in the face of whoever fires it
          gl_FragColor = vec4(mix(colour, vec3(1.0), 0.65 * heat * heat) * (1.0 + 0.5 * heat), a * show);
        }`,
    }));
    m.frustumCulled = false; m.userData.shared = true; scene.add(m);
    return m;
  };
  const squares = [];
  for (let i = 0; i < ACROSS; i++) for (let j = 0; j < DEEP; j++) { const a = i * ROW + j, b = a + ROW; squares.push(a, b, a + 1, b, b + 1, a + 1); }
  const lay = (colour) => {
    const g = new THREE.BufferGeometry().setIndex(squares);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('line', new THREE.BufferAttribute(new Float32Array(LINE * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { heat: { value: 0 }, show: { value: 0 }, colour: { value: new THREE.Color(colour) } },
      vertexShader: `
        attribute vec3 line; varying vec3 f;
        void main() { f = line; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float heat, show; uniform vec3 colour; varying vec3 f;
        void main() {
          float edge = 1.0 - smoothstep(0.38, 0.5, f.y), glow = 0.35 * (1.0 - f.y) * (1.0 - f.y);
          float a = max(edge * 0.95, glow) * (1.0 - smoothstep(0.7, 1.0, abs(f.x))) * f.z; // its two ends fade out
          gl_FragColor = vec4(mix(colour, vec3(1.0), 0.25 * edge + 0.4 * heat * heat), a * show);
        }`,
    }));
    m.frustumCulled = false; m.userData.shared = true; scene.add(m);
    return m;
  };
  make(0xffffff).scale.setScalar(0.001); lay(0xffffff); // these stay, unseen, so that the first shot does not wait for the shaders
  return {
    geo, live,
    // Word that `id` is firing: which way, and how hot (0 to 1). hum(): starts their sound, returning { set(heat, at), stop() }.
    fire(id, w, d, heat, hum) {
      let c = live.get(id);
      if (!c) { c = { mesh: make(w.colour), hum: hum?.(), d: new THREE.Vector3(...d), heat: heat ?? 0 }; live.set(id, c); }
      c.age = 0; c.to = new THREE.Vector3(...d); c.want = heat ?? c.want ?? 0; c.w = w;
    },
    // from(id): { at, eye, d } to draw it from this frame (d only for our own), or null if that fighter is gone.
    frame(dt, time, from) {
      for (const [id, c] of live) {
        c.age += dt; const f = from(id);
        if (!f || c.age > HOLD + FADE) { this.end(id); continue; }
        if (f.d) c.d.set(...f.d); else c.d.lerp(c.to, 1 - Math.exp(-18 * dt)).normalize();
        c.heat += (c.want - (c.heat ?? 0)) * (1 - Math.exp(-9 * dt));
        const u = c.mesh.material.uniforms, wide = Math.tan(c.w.angle) * c.w.range;
        u.t.value = time; u.heat.value = c.heat; u.reach.value = c.w.range; u.show.value = Math.min(1, (HOLD + FADE - c.age) / FADE);
        c.mesh.position.copy(f.at); c.mesh.quaternion.setFromUnitVectors(Y, c.d); c.mesh.scale.set(wide, c.w.range, wide);
        if (ray && f.eye) {
          c.floor ??= lay(c.w.colour); const g = c.floor.geometry.attributes, v = c.floor.material.uniforms;
          outline(f.eye, c.d, c.w, ray, g.position.array, g.line.array); g.position.needsUpdate = g.line.needsUpdate = true;
          v.heat.value = c.heat; v.show.value = u.show.value;
        }
        c.hum?.set(c.heat, u.show.value, f.at);
      }
    },
    end(id) { const c = live.get(id); if (!c) return; c.hum?.stop(); scene.remove(c.mesh); c.mesh.material.dispose(); if (c.floor) { scene.remove(c.floor); c.floor.geometry.dispose(); c.floor.material.dispose(); } live.delete(id); },
    clear() { for (const id of [...live.keys()]) this.end(id); },
  };
}
