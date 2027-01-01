import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Models on show: they turn on the spot to be looked at, and do nothing else. A level's `shows` says where, as
// { p: [x, y, z], model: a file in assets/ without its .glb, name, tall: metres }.
const loaded = new Map(), loader = new GLTFLoader(), CYAN = 0x37e0ff;
const crisp = (gltf) => { gltf.scene.traverse((x) => { for (const k of ['map', 'emissiveMap']) if (x.material?.[k]) x.material[k].anisotropy = 8; }); return gltf; }; // sharp where it is seen at a low angle
export const fetchModel = (file) => { if (!loaded.has(file)) { const l = loader.loadAsync(`/assets/${file}.glb`).then(crisp); loaded.set(file, l); l.catch(() => loaded.delete(file)); } return loaded.get(file); }; // one that failed is asked for again next time
export function stands(world, shows, label) {
  const turning = shows.map(({ p, model, name, tall = 1.7 }) => {
    const g = new THREE.Group(), turn = new THREE.Group(); g.position.set(...p); turn.position.y = 0.5 + tall / 2; g.add(turn); world.add(g);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.12, 32), new THREE.MeshLambertMaterial({ color: 0x2a3145 })); foot.position.y = 0.06;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: CYAN })); ring.position.y = 0.13;
    const sign = label(name, '#37e0ff'); sign.position.y = 0.85 + tall; g.add(foot, ring, sign);
    fetchModel(model).then((gltf) => gltf.scene.traverse((x) => {
      if (!x.isMesh || x.name === 'far') return; // a crate's file also holds the plain cube drawn from far away
      const m = new THREE.Mesh(x.geometry, new THREE.MeshLambertMaterial({ map: x.material.map, color: new THREE.Color().setScalar(1.1), emissiveMap: x.material.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.1 }));
      m.scale.setScalar(tall); turn.add(m);
    })).catch((e) => console.warn(`no model ${model}`, e));
    return turn;
  });
  return (now) => turning.forEach((t) => { t.rotation.y = now / 2600; });
}
