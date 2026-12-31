// The model of an exploding crate (made with Replicate and Meshy: agent/design/mocks/exploding-crate/). Its file holds the
// model itself, `near`, and `far`, a plain cube with the model's sides painted on it for a crate that looks small.
import * as THREE from 'three';
import * as S from './shared.js';
import { fetchModel } from './stands.js';

export const LOOKS = ['chevron', 'shard', 'cradle']; // files assets/crate-<look>.glb; all of them stand in the Sandbox
export const LOOK = 'chevron'; // the one the levels use
const BIG = 0.16; // drawn as `near` from this share of half the screen's height: about 12 m away without zoom
const ball = new THREE.Sphere(), sight = new THREE.Frustum(), both = new THREE.Matrix4(), m = new THREE.Matrix4();

// Which of the crates are drawn from the camera, and how: { near: [numbers], far: [numbers] }. `at` is each one's middle, `size` 0 to 1.
export function sorted(at, size, camera) {
  const near = [], far = [];
  sight.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  at.forEach((p, i) => {
    if (size[i] < 1e-2) return;
    ball.center.copy(p); ball.radius = S.CRATE; if (!sight.intersectsSphere(ball)) return;
    (S.CRATE * camera.projectionMatrix.elements[5] > BIG * camera.position.distanceTo(p) ? near : far).push(i);
  });
  return { near, far };
}

// Draws the crates whose undersides' middles are `feet`. frame(camera, size) every frame, size being how far each has grown, 0 to 1.
export async function crateModel(world, feet, look = LOOK) {
  const gltf = await fetchModel(`crate-${look}`), at = feet.map((p) => new THREE.Vector3(p.x, p.y + S.CRATE / 2, p.z)), kinds = {};
  gltf.scene.traverse((x) => {
    if (!x.isMesh) return;
    const k = kinds[x.name] = new THREE.InstancedMesh(x.geometry, new THREE.MeshLambertMaterial({ map: x.material.map, emissiveMap: x.material.emissiveMap, emissive: 0xffffff }), feet.length);
    k.frustumCulled = false; k.count = 0; world.add(k);
  });
  return { frame(camera, size) {
    camera.updateMatrixWorld();
    for (const [kind, list] of Object.entries(sorted(at, size, camera))) {
      const k = kinds[kind]; k.count = list.length; k.visible = list.length > 0;
      list.forEach((i, n) => { const s = S.CRATE * size[i], p = feet[i]; k.setMatrixAt(n, m.makeScale(s, s, s).setPosition(p.x, p.y + s / 2, p.z)); }); // grows from the floor up
      if (list.length) k.instanceMatrix.needsUpdate = true;
    }
  } };
}
