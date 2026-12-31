// The buggy's body and wheels. The models are from Meshy (agent/design/mocks/buggy-body). The body's file also holds its lamps and light
// strips, which take the driver's colour, and both files hold a version in few triangles that is drawn from far away.
import * as THREE from 'three';
import { fetchModel } from './stands.js';

export const BODY = 'buggy-body-1', WHEEL = 'buggy-wheel-1'; // assets/<this>.glb. A new model needs a new name: browsers keep the old file for a day
export const WHEELS = [[-1.02, 0.56, -1.35], [1.02, 0.56, -1.35], [-1.02, 0.56, 1.3], [1.02, 0.56, 1.3]]; // metres, forward being -z; the front ones steer
const FAR = { body: 45, wheel: 22 }, RING = [0.352, 0.011, 0.222]; // FAR: metres from which the few triangles do; RING: the light round a wheel, how large, how thick, how far out
let shapes = null; // the same for every buggy
const plain = () => (shapes ??= { ring: new THREE.TorusGeometry(RING[0], RING[1], 5, 36).rotateY(Math.PI / 2).translate(RING[2], 0, 0),
  hull: new THREE.BoxGeometry(1.5, 0.4, 4.1).translate(0, 0.65, 0), tyre: new THREE.CylinderGeometry(0.54, 0.54, 0.4, 20).rotateZ(Math.PI / 2), pin: new THREE.CylinderGeometry(0.13, 0.15, 0.08, 16).translate(0, 2.09, 1.22) }); // pin: what the launcher turns on

// Puts the body on `frame`, and the wheels on `g`, as the frame leans in a bend and they do not. glow: the material of its lights.
export function buggyBody(g, frame, glow) {
  const skin = (k) => new THREE.MeshPhongMaterial({ color: new THREE.Color().setScalar(k), specular: 0x20262e, shininess: 35 }), metal = skin(1.65), rubber = skin(1.35), box = new THREE.MeshLambertMaterial({ color: 0x4a515e });
  const mesh = (geo, material, to, turned) => { const m = new THREE.Mesh(geo, material); m.userData.shared = true; if (turned) m.rotation.y = Math.PI; to.add(m); return m; };
  const hull = mesh(plain().hull, box, frame); mesh(plain().pin, box, frame); // plain shapes until the models are here, and if they never come
  const wheels = WHEELS.map((at) => {
    const hub = new THREE.Group(), w = new THREE.Group(); hub.position.set(...at); hub.add(w); g.add(hub); mesh(plain().ring, glow, w, at[0] < 0);
    return { hub, w, tyre: mesh(plain().tyre, box, w), turned: at[0] < 0 };
  });
  let gone = false;
  function put(gltf, material, to, far, turned) { // near and far, whichever the camera asks for
    const lod = new THREE.LOD(); to.add(lod); if (turned) lod.rotation.y = Math.PI;
    gltf.scene.traverse((x) => {
      if (!x.isMesh) return; const lights = x.name === 'glow', m = new THREE.Mesh(x.geometry, lights ? glow : material); m.scale.copy(x.scale); m.userData.shared = true;
      if (lights) to.add(m); else { material.map ??= x.material.map; lod.addLevel(m, x.name === 'far' ? far : 0, 0.1); }
    });
    material.needsUpdate = true;
  }
  const failed = (e) => console.warn('no model for the buggy', e);
  fetchModel(BODY).then((gltf) => { if (gone) return; put(gltf, metal, frame, FAR.body); hull.removeFromParent(); }).catch(failed);
  fetchModel(WHEEL).then((gltf) => { if (gone) return; for (const { w, tyre, turned } of wheels) { put(gltf, rubber, w, FAR.wheel, turned); tyre.removeFromParent(); } }).catch(failed);
  return { wheels, dispose() { gone = true; for (const m of [metal, rubber, box]) m.dispose(); } };
}
