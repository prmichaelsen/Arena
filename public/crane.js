// Draws the tower crane whose parts and places are in crane-plan.js. The parts were made on Meshy (agent/design/mocks/crane/); assets/crane.glb
// holds each one twice: `<part>-near` with its picture, and `<part>-far`, about a seventh of the triangles in plain colours, for a part that looks small.
import * as THREE from 'three';
import { fetchModel } from './stands.js';
import { CABLES, craneBoxes, LAMP, PARTS, TROLLEY } from './crane-plan.js';

const BIG = 0.075; // drawn as `near` from this share of half the screen's height: a mast section within about 50 m, without zoom
const SHINE = 0.5; // how much of its own colour it gives off, so that the side in the shade does not go black
const ball = new THREE.Sphere(), sight = new THREE.Frustum(), both = new THREE.Matrix4();

// Which of the parts (each { middle, radius }) are drawn from the camera, and how: { near: [numbers], far: [numbers] }
export function sorted(parts, camera) {
  const near = [], far = [];
  sight.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  parts.forEach(({ middle, radius }, i) => {
    ball.center.copy(middle); ball.radius = radius; if (!sight.intersectsSphere(ball)) return;
    (radius * camera.projectionMatrix.elements[5] > BIG * camera.position.distanceTo(middle) ? near : far).push(i);
  });
  return { near, far };
}

const steel = () => new THREE.MeshLambertMaterial({ color: 0x3b3f47, emissive: 0x0c0d10 });
function rope([a, b, r]) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 6, 1, true), steel());
  m.position.copy(from).lerp(to, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); return m;
}
function skin(kind, own) {
  if (kind === 'near') return new THREE.MeshLambertMaterial({ map: own.map, emissiveMap: own.map, emissive: 0xffffff, emissiveIntensity: SHINE });
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vColor.rgb * ${SHINE.toFixed(2)};`); };
  return m;
}

// Stands a crane at each of `feet` ([x, y, z]). What comes back is called every frame with the camera.
export function cranes(world, feet) {
  const plain = new THREE.Group(); world.add(plain); // what stops people is never unseen: plain yellow blocks until the file is here, or for good if it does not come
  const drawn = []; // [{ parts, near, far }], one for each kind of part, once the file is here
  for (const foot of feet) {
    const g = new THREE.Group(); g.position.set(...foot); world.add(g); CABLES.forEach((c) => g.add(rope(c)));
    const cart = new THREE.Mesh(new THREE.BoxGeometry(...TROLLEY.s), steel()); cart.position.set(...TROLLEY.p); g.add(cart);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); lamp.position.set(...LAMP); g.add(lamp);
    for (const { min, max } of craneBoxes(foot, 0)) { const m = new THREE.Mesh(new THREE.BoxGeometry(...max.map((v, i) => v - min[i])), new THREE.MeshLambertMaterial({ color: 0xb98a1c })); m.position.set(...max.map((v, i) => (v + min[i]) / 2)); plain.add(m); }
  }
  if (feet.length) fetchModel('crane').then((gltf) => {
    const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), straight = new THREE.Quaternion();
    for (const [name, list] of Object.entries(PARTS)) {
      const parts = feet.flatMap((f) => list.map(({ p, s, back }) => {
        const middle = new THREE.Vector3(...p).add(new THREE.Vector3(...f)), size = new THREE.Vector3(...s);
        return { middle, radius: size.length() / 2, at: new THREE.Matrix4().compose(middle, back ? turned : straight, size) };
      })), kinds = { parts };
      for (const kind of ['near', 'far']) {
        const from = gltf.scene.getObjectByName(`${name}-${kind}`), k = kinds[kind] = new THREE.InstancedMesh(from.geometry, skin(kind, from.material), parts.length);
        k.frustumCulled = false; k.count = 0; world.add(k);
      }
      drawn.push(kinds);
    }
    plain.visible = false;
  }).catch((e) => console.warn('no crane', e));
  return (camera) => {
    camera.updateMatrixWorld();
    for (const k of drawn) for (const [kind, list] of Object.entries(sorted(k.parts, camera))) {
      const m = k[kind]; m.count = list.length; m.visible = list.length > 0; list.forEach((i, n) => m.setMatrixAt(n, k.parts[i].at)); if (list.length) m.instanceMatrix.needsUpdate = true;
    }
  };
}
