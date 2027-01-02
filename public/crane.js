// Draws the tower crane whose parts and places are in crane-plan.js. The parts were made on Meshy (agent/design/mocks/crane/); assets/crane.glb
// holds each one twice: `<part>-near` with its picture, and `<part>-far`, about a seventh of the triangles in plain colours, for a part that looks small.
import * as THREE from 'three';
import { fetchModel } from './stands.js';
import { CABLES, craneBoxes, FROM, HOLES, LAMP, PARTS, PLATES, TROLLEY } from './crane-plan.js';
import { cut } from './cut-model.js';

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
function skin(kind, own, open) { // open: with holes in it, through which its inside is seen
  const side = open ? THREE.DoubleSide : THREE.FrontSide, within = open ? ' if (!gl_FrontFacing) { diffuseColor.rgb *= 0.6; totalEmissiveRadiance *= 0.45; }' : ''; // the walls seen from inside are in the shade
  if (kind === 'near') {
    const m = new THREE.MeshLambertMaterial({ map: own.map, emissiveMap: own.map, emissive: 0xffffff, emissiveIntensity: SHINE, side });
    if (open) m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${within}`); };
    return m;
  }
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vColor.rgb * ${SHINE.toFixed(2)};${within}`); };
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
    const slab = (x0, x1, y0, y1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), steel()); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m; };
    g.add(...PLATES.map((q) => slab(...q)));
    for (const { min, max, rail } of craneBoxes(foot, 0)) if (!rail) { const m = new THREE.Mesh(new THREE.BoxGeometry(...max.map((v, i) => v - min[i])), new THREE.MeshLambertMaterial({ color: 0xb98a1c })); m.position.set(...max.map((v, i) => (v + min[i]) / 2)); plain.add(m); }
  }
  if (feet.length) fetchModel('crane').then(async (gltf) => {
    const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), straight = new THREE.Quaternion();
    for (const [name, list] of Object.entries(PARTS)) {
      if (HOLES[name]) await new Promise((go) => setTimeout(go)); // cutting takes a slow device a while: a picture in between
      const parts = feet.flatMap((f) => list.map(({ p, s, back }) => {
        const middle = new THREE.Vector3(...p).add(new THREE.Vector3(...f)), size = new THREE.Vector3(...s);
        return { middle, radius: size.length() / 2, at: new THREE.Matrix4().compose(middle, back ? turned : straight, size) };
      })), kinds = { parts };
      for (const kind of ['near', 'far']) {
        const from = gltf.scene.getObjectByName(`${FROM[name] ?? name}-${kind}`), holes = HOLES[name];
        const k = kinds[kind] = new THREE.InstancedMesh(holes ? cut(from.geometry, holes, list[0]) : from.geometry, skin(kind, from.material, !!holes), parts.length);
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
