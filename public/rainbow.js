// The rainbow laser, a gun that is held to charge: the glow that grows at its muzzle, the sound that climbs with it, and
// the beam. Everyone sees and hears the charge, so that they know a shot is coming. How far along it is comes from sim.js.
import * as THREE from 'three';

const HUE = 'vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }\n';
export const BEAM_LIFE = 0.7;
export const SPARKS = [0xff4040, 0xff9a1f, 0xfff04a, 0x4dff6a, 0x3fb4ff, 0xb45cff];

// A ring for the map, once round the colours.
export function ring(r, thick) {
  const geo = new THREE.TorusGeometry(r, thick, 8, 48), p = geo.attributes.position, c = new THREE.Color(), all = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.setHSL(Math.atan2(p.getY(i), p.getX(i)) / 2 / Math.PI + 0.5, 1, 0.6).toArray(all, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(all, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
}

// A sound that climbs an octave and a half, with a throb that quickens. At full it holds as a bright steady chord.
export function riser(ac, out) {
  const g = ac.createGain(), f = ac.createBiquadFilter(), beat = ac.createOscillator(), depth = ac.createGain(), throb = ac.createGain();
  const notes = [['triangle', 1], ['sawtooth', 1.003], ['sine', 1.5], ['sine', 3.01]].map(([type, times]) => { const o = ac.createOscillator(); o.type = type; o.connect(f); o.start(); return [o, times]; });
  g.gain.value = 0; f.type = 'lowpass'; f.Q.value = 3; beat.connect(depth).connect(throb.gain); beat.start(); f.connect(throb).connect(g).connect(out);
  return {
    set(k, loud) {
      const t = ac.currentTime, full = k >= 1;
      for (const [o, times] of notes) o.frequency.setTargetAtTime(130 * 2 ** (1.6 * k) * times, t, 0.03);
      f.frequency.setTargetAtTime(500 + 3200 * k * k, t, 0.03); beat.frequency.setTargetAtTime(full ? 22 : 5 + 11 * k, t, 0.03); depth.gain.setTargetAtTime(full ? 0.12 : 0.4, t, 0.03);
      g.gain.setTargetAtTime((0.035 + 0.05 * k) * loud, t, 0.03);
    },
    stop() { const t = ac.currentTime; g.gain.setTargetAtTime(0, t, 0.02); for (const o of [beat, ...notes.map((n) => n[0])]) o.stop(t + 0.2); setTimeout(() => g.disconnect(), 400); },
  };
}

export function charges(scene) {
  const live = new Map(), geo = new THREE.PlaneGeometry(2, 2);
  const make = () => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, k: { value: 0 }, size: { value: 0 }, bright: { value: 1 } },
      vertexShader: `
        uniform float size; varying vec2 at;
        void main() { at = position.xy; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * size; gl_Position = projectionMatrix * p; }`, // always faces you
      fragmentShader: HUE + `
        uniform float t, k, bright; varying vec2 at;
        void main() {
          float r = length(at), w = atan(at.y, at.x) / 6.2832; if (r > 1.0) discard;
          float edge = 1.0 - smoothstep(0.55, 1.0, r);
          float rings = pow(0.5 + 0.5 * cos((r * 3.0 + t * (1.2 + 2.6 * k)) * 6.2832), 3.0); // drawn in, faster and faster
          float rays = pow(abs(cos((w * 5.0 + t * 0.5) * 6.2832)), 10.0) * (1.0 - r) * k;
          float core = exp(-r * r * (90.0 - 30.0 * k));
          vec3 c = hue(w + r * 0.8 - t * 0.7);
          float full = step(0.995, k) * (0.25 + 0.25 * sin(t * 30.0));
          float a = edge * (0.22 + 0.55 * rings * (0.4 + 0.6 * k) + 0.45 * rays + full * 0.7) * (1.0 - r * 0.6);
          gl_FragColor = vec4(mix(c, vec3(1.2), core), clamp(a + core, 0.0, 1.0) * bright);
        }`,
    }));
    m.frustumCulled = false; m.userData.shared = true; scene.add(m);
    return m;
  };
  make().scale.setScalar(0.001); // stays, with no size, so that the first charge does not wait for the shader
  return {
    live,
    // Call for everyone who is charging, every frame, then frame(). hum(): starts the sound, returning riser()'s.
    show(id, k, hum) { let c = live.get(id); if (!c) live.set(id, c = { mesh: make(), hum: hum?.(), k: 0 }); c.want = k; c.told = true; },
    // from(id): { at } or null; loud(at): how loud it is from there; mine: it is right in front of us, so small and dim
    frame(dt, time, from, eye, mine) {
      for (const [id, c] of live) {
        const f = c.told && from(id); c.told = false; if (!f) { this.end(id); continue; }
        c.k = c.want >= 1 ? 1 : c.k + (c.want - c.k) * (1 - Math.exp(-20 * dt));
        const u = c.mesh.material.uniforms, own = id === mine, far = eye.distanceTo(f.at);
        u.t.value = time; u.k.value = c.k; u.bright.value = own ? 0.75 : 1;
        u.size.value = own ? 0.05 + 0.13 * c.k : (0.3 + 0.75 * c.k) * Math.max(1, far / 22); // from far off it keeps its size on the screen
        c.mesh.position.copy(f.at); c.hum?.set(c.k, own ? 0.8 : Math.min(1, 14 / (1 + far)));
      }
    },
    end(id) { const c = live.get(id); if (!c) return; c.hum?.stop(); scene.remove(c.mesh); c.mesh.material.dispose(); live.delete(id); },
    clear() { for (const id of [...live.keys()]) this.end(id); },
  };
}

// The beam along `points`, a straight line or a curve: a soft shell of colours running down it round a white middle. It is as wide as it
// hits at a full charge (the gun's `wide`), and thinner for less. `thin`: your own, which opens out slowly, so that it does not fill your view.
const ROUND = 14;
export function beamMesh(points, k, thin, wide = 0.2) {
  const pts = points.map((p) => new THREE.Vector3(...p)), n = pts.length, size = wide * (0.3 + 0.7 * k), at = [], out = [], along = [], index = [];
  const opens = thin ? 9 : 2.5, start = thin ? 0.02 : 0.06; // metres over which it opens out, from how wide
  const last = pts[n - 1], before = pts[n - 2]; // the last stretch may be long, so it gets a corner where the opening ends
  if (last.distanceTo(before) > opens) pts.splice(n - 1, 0, before.clone().lerp(last, opens / last.distanceTo(before)));
  const side = new THREE.Vector3(), up = new THREE.Vector3(), go = new THREE.Vector3(), v = new THREE.Vector3(); let far = 0;
  pts.forEach((p, i) => {
    if (i) far += p.distanceTo(pts[i - 1]);
    go.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
    if (!i) side.set(0, 1, 0).cross(go); if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.addScaledVector(go, -side.dot(go)).normalize(); up.crossVectors(go, side); // carried along the curve, so it does not twist
    const r = start + (size - start) * Math.min(1, far / opens);
    for (let j = 0; j <= ROUND; j++) { const w = j / ROUND * 2 * Math.PI; v.copy(side).multiplyScalar(Math.cos(w)).addScaledVector(up, Math.sin(w)); at.push(p.x + v.x * r, p.y + v.y * r, p.z + v.z * r); out.push(v.x * r, v.y * r, v.z * r); along.push(far); }
    if (i) for (let j = 0; j < ROUND; j++) { const b = i * (ROUND + 1) + j, a = b - ROUND - 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  const geo = new THREE.BufferGeometry(); geo.setIndex(index);
  for (const [name, list, by] of [['position', at, 3], ['outward', out, 3], ['along', along, 1]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, by)); // outward: from the middle to the skin
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, k: { value: k }, near: { value: thin ? 1 : 0.12 }, bright: { value: thin ? 1 : 0.42 } },
    vertexShader: `
      attribute vec3 outward; attribute float along; uniform float t; varying float far, rim, off;
      void main() { far = along; vec4 p = modelViewMatrix * vec4(position + outward * t * 0.5, 1.0); rim = abs(dot(normalize(normalMatrix * outward), normalize(-p.xyz))); off = length(p.xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: HUE + `
      uniform float t, k, near, bright; varying float far, rim, off; // near: how bright it is right in front of your face, so that a shot past you does not blind you; bright: further off, where a wide shot seen from the side would else be all white
      void main() {
        vec3 c = hue(far / 9.0 - t * 2.5);
        gl_FragColor = vec4(mix(c * 1.3, vec3(1.5), smoothstep(0.93, 1.0, rim) * (1.0 - t) * (0.5 + 0.5 * k)), (0.12 + 0.4 * rim + 0.45 * smoothstep(0.93, 1.0, rim)) * (1.0 - t) * (1.0 - t) * mix(near, bright, smoothstep(1.0, 9.0, off)));
      }`,
  }));
  m.frustumCulled = false;
  return m;
}
