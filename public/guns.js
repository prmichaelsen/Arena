import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// How each gun looks: a Meshy model (assets/gun-<id>.glb) with bright strips in the gun's own
// colour, so you can tell what anyone is holding. A gun with no entry here, such as one added
// during a match, gets a plain shape with the same strips.
// The models are about 1 long and point along -x. long: metres in a fighter's hands;
// grip: where the hand goes (x, y); strips: [x, y, z, length, height, width]; hoop: [x, y, z, radius].
const both = (x, y, z, l, h) => [[x, y, z, l, h, 0.014], [x, y, -z, l, h, 0.014]];
const MODELS = {
  rocket: { long: 1.3, grip: [0.03, -0.03], strips: [...both(-0.35, 0.04, 0.069, 0.22, 0.024), ...both(-0.12, 0.045, 0.054, 0.16, 0.02), [-0.35, 0.112, 0, 0.2, 0.014, 0.024]] },
  rail: { long: 1.35, grip: [0.18, -0.01], strips: [...both(-0.29, 0.088, 0.03, 0.36, 0.02), ...both(0.02, 0.09, 0.06, 0.2, 0.02), [-0.29, 0.124, 0, 0.36, 0.014, 0.02]] },
  shotgun: { long: 1.0, grip: [0.15, 0], strips: [...both(-0.31, 0.085, 0.066, 0.32, 0.024), [-0.29, 0.13, 0, 0.36, 0.016, 0.022]] },
  grenade: { long: 0.75, grip: [0.28, 0.02], strips: [...both(-0.2, 0.08, 0.108, 0.28, 0.034), [-0.2, 0.2, 0, 0.28, 0.018, 0.034]] },
  gravity: { long: 0.95, grip: [0.31, -0.04], strips: [...both(0.29, 0.05, 0.072, 0.3, 0.026), ...both(-0.32, 0.05, 0.088, 0.2, 0.026), [0.02, 0.21, 0, 0.12, 0.014, 0.03]], hoop: [-0.03, 0.045, 0.1, 0.14] },
  rifle: { long: 1.05, grip: [0.17, -0.03], strips: [...both(-0.33, 0.03, 0.05, 0.24, 0.026), ...both(0.02, 0.05, 0.052, 0.16, 0.022), [-0.28, 0.1, 0, 0.2, 0.014, 0.024]] },
  sniper: { long: 1.7, grip: [0.27, -0.045], strips: [...both(-0.06, 0.015, 0.033, 0.18, 0.012), ...both(0.17, 0.006, 0.038, 0.13, 0.011), ...both(0.01, 0.068, 0.027, 0.11, 0.012), [-0.27, 0.028, 0, 0.22, 0.008, 0.01]] },
};
MODELS.plasma = { long: 0.95, grip: [0.28, -0.03], strips: [...both(-0.26, 0.09, 0.078, 0.26, 0.026), ...both(0.03, 0.09, 0.07, 0.2, 0.07), [-0.41, 0.085, 0, 0.1, 0.05, 0.05], [-0.19, 0.176, 0, 0.1, 0.014, 0.03]] };
// Seismic Pulse is built here, not a Meshy model: a short barrel through three discs, with a glowing rim on each.
MODELS.pulse = { long: 0.8, grip: [0.26, -0.03], strips: [], built: () => {
  const round = (x, r, l) => new THREE.CylinderGeometry(r, r, l, 28).rotateZ(Math.PI / 2).translate(x, 0.05, 0), rim = (x, r) => new THREE.TorusGeometry(r, 0.014, 8, 36).rotateY(Math.PI / 2).translate(x, 0.05, 0);
  return { shape: mergeGeometries([round(-0.1, 0.055, 0.72), round(-0.42, 0.17, 0.05), round(-0.27, 0.135, 0.05), round(-0.12, 0.1, 0.05), box(0.2, 0.04, 0, 0.3, 0.16, 0.12), box(0.26, -0.11, 0, 0.07, 0.18, 0.05)]),
    strips: mergeGeometries([rim(-0.42, 0.172), rim(-0.27, 0.137), rim(-0.12, 0.102), round(-0.465, 0.05, 0.02), box(0.2, 0.125, 0, 0.24, 0.014, 0.03), ...both(0.2, 0.06, 0.062, 0.22, 0.026).map((b) => box(...b))]) };
} };
// The Range Beam is built here too: a fat body opening into a wide horn, with glowing rims round its mouth.
MODELS.cone = { long: 0.9, grip: [0.24, -0.03], strips: [], built: () => {
  const tube = (x, front, back, l, open = false) => new THREE.CylinderGeometry(back, front, l, 28, 1, open).rotateZ(-Math.PI / 2).translate(x, 0.05, 0), rim = (x, r, thick = 0.012) => new THREE.TorusGeometry(r, thick, 8, 40).rotateY(Math.PI / 2).translate(x, 0.05, 0);
  const horn = tube(-0.36, 0.2, 0.06, 0.24, true), inside = tube(-0.36, 0.19, 0.05, 0.24, true); inside.index.array.reverse(); inside.attributes.normal.array.forEach((x, i, a) => { a[i] = -x; });
  return { shape: mergeGeometries([horn, inside, tube(-0.12, 0.075, 0.075, 0.26), tube(-0.04, 0.1, 0.1, 0.05), box(0.18, 0.04, 0, 0.32, 0.17, 0.13), box(0.24, -0.11, 0, 0.07, 0.18, 0.05)]),
    strips: mergeGeometries([rim(-0.48, 0.2), rim(-0.38, 0.145, 0.008), rim(-0.29, 0.1, 0.008), tube(-0.27, 0.045, 0.045, 0.03), box(0.18, 0.13, 0, 0.26, 0.014, 0.03), ...both(0.18, 0.06, 0.067, 0.24, 0.028).map((b) => box(...b))]) };
} };
const PLAIN = { long: 1, grip: [0.1, -0.05], strips: [...both(-0.1, 0.03, 0.06, 0.7, 0.03), [-0.1, 0.085, 0, 0.7, 0.02, 0.03]] };

// The strips are also a meter for the reload: `along` runs from 0 at the back of the rearmost strip to 1 at the
// front of the foremost, so one sweep goes up the whole gun, bright up to `charge` and dark beyond it.
function meter(geo) {
  geo.computeBoundingBox(); const p = geo.attributes.position, { min, max } = geo.boundingBox; // the muzzle is at -x
  geo.setAttribute('along', new THREE.BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => (max.x - p.getX(i)) / (max.x - min.x)), 1));
  return geo;
}
function meterMaterial() {
  const m = new THREE.MeshBasicMaterial(), charge = { value: 1 };
  m.onBeforeCompile = (s) => {
    s.uniforms.charge = charge;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float along; varying float vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = along;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float charge; varying float vAlong;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vAlong > charge) diffuseColor.rgb *= 0.1;');
  };
  m.customProgramCacheKey = () => 'gun-meter';
  return { m, charge };
}
// How full the strips are `spent` ms into a reload of `whole` ms: they drain fast, then fill until the gun is ready.
// A gun that fires faster than about three times a second stays lit, as its strips would only flicker.
export function chargeAt(spent, whole) {
  if (whole < 300 || spent >= whole) return 1;
  const drain = Math.min(120, whole * 0.2);
  return spent < drain ? 1 - Math.max(0, spent) / drain : (spent - drain) / (whole - drain);
}

const box = (x, y, z, l, h, w) => new THREE.BoxGeometry(l, h, w).translate(x, y, z);
function parts(store, id) {
  const m = MODELS[id], k = m ? id : 'plain', s = store[k] ??= {};
  if (!s.sweep) { // renamed whenever its contents change, as an open page keeps the old ones
    const { strips, hoop } = m && !m.built ? m : PLAIN;
    s.sweep = meter(mergeGeometries([...strips.map((b) => box(...b)), ...(hoop ? [new THREE.TorusGeometry(hoop[3], 0.012, 8, 32).translate(hoop[0], hoop[1], hoop[2])] : [])]));
    s.shape ??= mergeGeometries([new THREE.CylinderGeometry(0.045, 0.055, 0.55, 12).rotateZ(Math.PI / 2).translate(-0.2, 0.03, 0), box(0.2, 0.01, 0, 0.4, 0.15, 0.11), box(0.14, -0.13, 0, 0.07, 0.16, 0.05)].map((g) => g.toNonIndexed()));
  }
  if (m?.built && !s.fetched) { s.fetched = s.ready = true; const made = m.built(); s.shape = made.shape; s.sweep = meter(made.strips); }
  if (m && !m.built && !s.fetched) { // renamed from `asked`, so a page whose models were lost to the plain shape gets them back
    s.fetched = true; s.ready = false; s.map = null;
    new GLTFLoader().load(`/assets/gun-${id}.glb`, (gltf) => gltf.scene.traverse((x) => { if (x.isMesh) { s.map = x.material.map; s.shape = x.geometry; s.ready = true; } }),
      undefined, (e) => console.warn(`no model for ${id}, using a plain shape`, e));
  }
  return s;
}
export const fetchGuns = (store) => { for (const id in MODELS) parts(store, id); };

// Something that holds a gun. show(id, colour) may be called every frame: it only changes
// anything when the gun does, or when its model arrives. charge(0 to 1) sets how full its strips are. The hand is at 0,0,0 and it points along -z.
export function holder(store, scale = 1) {
  const g = new THREE.Group(), turned = new THREE.Group(); turned.rotation.y = -Math.PI / 2; g.add(turned);
  const metal = new THREE.MeshLambertMaterial(), { m: lit, charge } = meterMaterial();
  const body = new THREE.Mesh(undefined, metal), strips = new THREE.Mesh(undefined, lit);
  body.userData.shared = strips.userData.shared = true; turned.add(body, strips);
  let now = null;
  g.charge = (v) => { charge.value = v; };
  g.show = (id, colour = 0xffffff) => {
    const s = parts(store, id), key = `${id} ${colour} ${!!s.ready}`;
    if (key === now) return;
    now = key;
    const { long, grip } = MODELS[id] || PLAIN;
    body.geometry = s.shape; strips.geometry = s.sweep; lit.color.set(colour);
    metal.map = metal.emissiveMap = s.map || null; if (s.map) metal.color.setScalar(2.4); else metal.color.set(0x8a93ad); // the pictures are dark
    metal.emissive.set(s.map ? 0xffffff : 0x000000); metal.emissiveIntensity = 1.1; metal.needsUpdate = true;
    turned.scale.setScalar(long * scale);
    // the model's x runs along z once turned
    turned.position.set(0, -grip[1] * long * scale, -grip[0] * long * scale);
    g.userData.muzzle = -(0.48 + grip[0]) * long * scale;
  };
  return g;
}
