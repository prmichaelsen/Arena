// The hover bike's body: an alien machine of the same kind as its guns. The model is from Meshy (agent/design/mocks/hover-bike); its light map makes the teal
// slits shine. The rings under its lift discs and the fire in its engines are made here, as they take the colour of whoever rides it.
// It is as large as the body of plain shapes it replaced, which garage.js still shows until the model has loaded, or if it does not load.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fetchModel } from './stands.js';

export const MODEL = 'bike-body-1'; // assets/<this>.glb. A new model needs a new name: browsers keep the old file for a day
export const HALF = 2, FAR = 32; // the model's numbers are its metres divided by HALF; FAR: metres from the eye where the coarse version takes over
export const DISCS = [[0, 0.215, -1.108], [0, 0.215, 0.934]], NOZZLES = [-1, 1].map((s) => [s * 0.445, 0.525, 1.4]); // where its light comes out, in the bike's own measure, forward being -z

let light = null;
const lights = () => (light ??= mergeGeometries([...DISCS.map((at) => new THREE.TorusGeometry(0.36, 0.03, 6, 32).rotateX(Math.PI / 2).translate(...at)), ...NOZZLES.map((at) => new THREE.CylinderGeometry(0.115, 0.115, 0.02, 16).rotateX(Math.PI / 2).translate(...at))]));

// puts the body on `frame` and takes `plain`, a group, off it. glow: the material of its lights
export function bikeBody(frame, glow, plain) {
  const near = new THREE.MeshLambertMaterial({ emissive: 0xffffff }), far = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x120c1c }); let gone = false;
  fetchModel(MODEL).then((gltf) => {
    if (gone) return; const lod = new THREE.LOD(), add = (geo, m, to) => { const x = new THREE.Mesh(geo, m); x.userData.shared = true; to.add(x); return x; };
    const part = {}; gltf.scene.traverse((x) => { if (x.isMesh) part[x.name] = x; });
    near.map = part.near.material.map; near.emissiveMap = part.near.material.emissiveMap; near.needsUpdate = true;
    lod.addLevel(new THREE.Mesh(part.near.geometry, near), 0); lod.addLevel(new THREE.Mesh(part.far.geometry, far), FAR, 0.1); for (const { object } of lod.levels) { object.scale.setScalar(HALF); object.userData.shared = true; }
    frame.remove(plain); frame.add(lod); add(lights(), glow, frame);
  }).catch((e) => console.warn('the hover bike stays in plain shapes', e));
  return { dispose() { gone = true; near.dispose(); far.dispose(); } };
}
