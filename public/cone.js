// The Range Beam: a cone of light from whoever is firing it. Rings run out along it, and it goes from
// the gun's own colour to white as it heats up. One cone and one hum for each fighter, kept while they fire.
import * as THREE from 'three';

const HOLD = 0.22, FADE = 0.18; // seconds a cone lasts after the last word of it, then fades
const Y = new THREE.Vector3(0, 1, 0);

export function cones(scene) {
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
  make(0xffffff).scale.setScalar(0.001); // stays, unseen, so that the first shot does not wait for the shader
  return {
    geo, live,
    // Word that `id` is firing: which way, and how hot (0 to 1). hum(): starts their sound, returning { set(heat, at), stop() }.
    fire(id, w, d, heat, hum) {
      let c = live.get(id);
      if (!c) { c = { mesh: make(w.colour), hum: hum?.(), d: new THREE.Vector3(...d), heat: heat ?? 0 }; live.set(id, c); }
      c.age = 0; c.to = new THREE.Vector3(...d); c.want = heat ?? c.want ?? 0; c.w = w;
    },
    // from(id): { at, d } to draw it from this frame (d only for our own), or null if that fighter is gone.
    frame(dt, time, from) {
      for (const [id, c] of live) {
        c.age += dt; const f = from(id);
        if (!f || c.age > HOLD + FADE) { this.end(id); continue; }
        if (f.d) c.d.set(...f.d); else c.d.lerp(c.to, 1 - Math.exp(-18 * dt)).normalize();
        c.heat += (c.want - (c.heat ?? 0)) * (1 - Math.exp(-9 * dt));
        const u = c.mesh.material.uniforms, wide = Math.tan(c.w.angle) * c.w.range;
        u.t.value = time; u.heat.value = c.heat; u.reach.value = c.w.range; u.show.value = Math.min(1, (HOLD + FADE - c.age) / FADE);
        c.mesh.position.copy(f.at); c.mesh.quaternion.setFromUnitVectors(Y, c.d); c.mesh.scale.set(wide, c.w.range, wide);
        c.hum?.set(c.heat, u.show.value, f.at);
      }
    },
    end(id) { const c = live.get(id); if (!c) return; c.hum?.stop(); scene.remove(c.mesh); c.mesh.material.dispose(); live.delete(id); },
    clear() { for (const id of [...live.keys()]) this.end(id); },
  };
}
