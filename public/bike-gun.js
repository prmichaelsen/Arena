// The hover bike's gun: a pair of alien pods, one on each front fin, of the same kind as the energy laser. The model is from Meshy
// (agent/design/mocks/plasma-bolts); its light map makes the teal slits and the magenta core between the claws shine. The pods fire in turn.
import * as THREE from 'three';
import { fetchModel } from './stands.js';
import { muzzleFlash } from './bolts.js';

export const MODEL = 'plasma-pod-1'; // assets/<this>.glb. A new model needs a new name: browsers keep the old file for a day
// Metres, in the bike's own measure, forward being -z. The model is 1 long, points along -z and has its middle at 0,0,0.
export const LONG = 1.45, PODS = [-1, 1].map((s) => [s * 0.5, 0.83, -1.3]), MUZZLE = -0.44; // MUZZLE: how far along its length the light comes out

// puts the pair on `frame`. fire(to): the flash of the next one, and `to` set to where its muzzle is in the world
export function bikeGun(frame) {
  const metal = new THREE.MeshLambertMaterial({ emissive: 0xffffff }), pods = PODS.map((at) => {
    const g = new THREE.Group(), flash = muzzleFlash(); g.position.set(...at); flash.mesh.position.z = MUZZLE * LONG; g.add(flash.mesh); frame.add(g);
    return { g, flash };
  });
  let gone = false, turn = 0;
  fetchModel(MODEL).then((gltf) => { if (gone) return; gltf.scene.traverse((x) => {
    if (!x.isMesh) return; metal.map = x.material.map; metal.emissiveMap = x.material.emissiveMap; metal.needsUpdate = true;
    for (const { g } of pods) { const m = new THREE.Mesh(x.geometry, metal); m.scale.setScalar(LONG); m.userData.shared = true; g.add(m); }
  }); }).catch((e) => console.warn('no model for the bike gun', e));
  return { fire(to) { const { g, flash } = pods[turn++ % pods.length]; flash.fire(); g.updateWorldMatrix(true, false); return g.localToWorld(to.set(0, 0, MUZZLE * LONG)); },
    frame(dt) { for (const { flash } of pods) flash.frame(dt); }, dispose() { gone = true; metal.dispose(); for (const { flash } of pods) flash.mesh.material.dispose(); } };
}
