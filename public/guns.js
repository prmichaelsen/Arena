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
// The plasma gun's model carries its own light map (`shine`), so the plasma in its chamber shines and the metal does not.
// To change a model, give it a new file name: browsers keep assets/ for a day, and an open page keeps what it has.
MODELS.plasma = { as: 'plasma-2', file: 'plasma-2', shine: 1.5, long: 1, grip: [0.2, -0.035], strips: both(0.115, 0.052, 0.046, 0.07, 0.012) };
// Seismic Pulse is no gun: a heavy machine worn on the back (`pack`), and in the hand only a trigger on a cable that
// runs back to it. On the map the machine is what lies there. The trigger is built here, in metres, with +x to the back.
// `as` names the shapes in the store; rename it when they change, as an open page keeps the old ones.
const upright = (x, y, z, r, h, top = r) => new THREE.CylinderGeometry(top, r, h, 18).translate(x, y, z), across = (x, y, z, r, l) => new THREE.CylinderGeometry(r, r, l, 28).rotateX(Math.PI / 2).translate(x, y, z);
const hose = (r, ...points) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 28, r, 8);
MODELS.pulse = { as: 'pulse-trigger', pack: 'pulse-pack', long: 1, grip: [0, -0.05], strips: [], built: () => ({
  shape: mergeGeometries([upright(0.005, -0.06, 0, 0.026, 0.15, 0.03), box(-0.005, 0.03, 0, 0.1, 0.05, 0.07), box(-0.062, -0.055, 0, 0.012, 0.13, 0.02), box(-0.03, -0.125, 0, 0.07, 0.012, 0.02),
    across(0.01, 0.03, -0.045, 0.024, 0.03), hose(0.016, [0.01, 0.03, -0.05], [0.015, 0.025, -0.11], [0.05, -0.07, -0.18], [0.2, -0.26, -0.2], [0.45, -0.3, -0.17], [0.72, -0.14, -0.1])]),
  strips: mergeGeometries([upright(-0.005, 0.063, 0, 0.024, 0.018), box(-0.033, -0.03, 0, 0.016, 0.05, 0.02), ...both(-0.005, 0.03, 0.037, 0.085, 0.018).map((b) => box(...b))]),
}) };
// The machine is a Meshy model, the drum. `fit` turns its painted face to the back, makes it 0.85 m high with its middle at 0,0,0,
// and adds the shoulder straps, which take the colour of one dark spot of its picture.
MODELS['pulse-pack'] = { as: 'pulse-drum', src: '/assets/pulse-drum.glb', shine: 1.5, long: 1, grip: [0, 0], strips: [], glow: () => [1, -1].map((s) => new THREE.TorusGeometry(0.19, 0.012, 8, 40).translate(0, 0.01, s * 0.52)), fit: (drum) => {
  const straps = [1, -1].map((s) => hose(0.026, [-0.3, 0.25, s * 0.14], [-0.44, 0.3, s * 0.15], [-0.64, 0.28, s * 0.15], [-0.77, 0.11, s * 0.14], [-0.77, -0.11, s * 0.15], [-0.6, -0.27, s * 0.2], [-0.3, -0.29, s * 0.18]));
  for (const { attributes: { uv } } of straps) for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.922, 0.133);
  return mergeGeometries([drum.clone().rotateY(Math.PI / 2).scale(0.85, 0.85, 0.85), ...straps]);
} };
// The Range Beam is a wide dish of plates. Its lit parts are round, so `glow` adds them to the strips: a rim and an inner ring in the dish,
// the lens and spike at its middle, coils on the neck and the battery under it. `as` names its shapes in the store, as for the others.
MODELS.cone = { as: 'cone-dish', long: 0.95, grip: [0.3, -0.08], strips: [...both(0.2, 0.062, 0.087, 0.34, 0.018), [0.02, 0.17, 0, 0.16, 0.01, 0.022]], glow: () => {
  const Y = 0.056, rim = (x, r, thick) => new THREE.TorusGeometry(r, thick, 8, 40).rotateY(Math.PI / 2).translate(x, Y, 0);
  return [rim(-0.478, 0.216, 0.011), rim(-0.4, 0.12, 0.008), rim(-0.27, 0.088, 0.01), rim(-0.215, 0.082, 0.01), rim(-0.16, 0.078, 0.01),
    new THREE.CylinderGeometry(0.052, 0.052, 0.02, 24).rotateZ(Math.PI / 2).translate(-0.428, Y, 0), new THREE.ConeGeometry(0.03, 0.07, 8).rotateZ(Math.PI / 2).translate(-0.47, Y, 0), new THREE.CylinderGeometry(0.046, 0.046, 0.16, 20).rotateZ(Math.PI / 2).translate(-0.13, -0.188, -0.002)];
} };
// The rainbow laser: a long tube with a three-sided prism at its front, coils down it and a block for the shoulder. Built here;
// `rainbow` makes its strips run through every colour, and while it charges they fill from the back to the front.
MODELS.laser = { as: 'laser-prism', rainbow: true, long: 1.15, grip: [0.1, -0.05], strips: [], built: () => {
  const Y = 0.04, tube = (x, r, l, n = 20, front = r) => new THREE.CylinderGeometry(r, front, l, n).rotateZ(Math.PI / 2).translate(x, Y, 0), coil = (x, r, n = 32, thick = 0.011) => new THREE.TorusGeometry(r, thick, 8, n).rotateY(Math.PI / 2).translate(x, Y, 0);
  return { shape: mergeGeometries([tube(-0.1, 0.046, 0.56), tube(-0.37, 0.1, 0.13, 3, 0.085), tube(-0.29, 0.066, 0.04), box(0.2, 0.035, 0, 0.36, 0.11, 0.085), box(0.4, 0.015, 0, 0.05, 0.17, 0.075), tube(0.17, 0.017, 0.26).translate(0, 0.07, 0),
    box(0.03, 0.115, 0, 0.1, 0.035, 0.03), box(0.13, -0.09, 0, 0.05, 0.15, 0.04), box(-0.12, -0.03, 0, 0.1, 0.05, 0.04)]),
  strips: mergeGeometries([coil(-0.44, 0.082, 3, 0.012), tube(-0.437, 0.034, 0.012, 3), ...[-0.235, -0.17, -0.105, -0.04].map((x) => coil(x, 0.053)), ...[0.025, 0.055].flatMap((y) => both(0.2, y, 0.045, 0.3, 0.012)).map((b) => box(...b)), box(0.427, 0.015, 0, 0.006, 0.12, 0.045)]) };
} };
// The Dash Beam: black, with its two beams folded back along its sides and white light along every edge. Built here too.
MODELS.dash = { as: 'dash-wings', long: 1, grip: [0.3, -0.05], tint: 0x2c303c, strips: [], built: () => {
  const cone = (x, y, z, r, l) => new THREE.CylinderGeometry(0.004, r, l, 4).rotateY(Math.PI / 4).rotateZ(Math.PI / 2).translate(x, y, z); // a spike, its point at -x
  const sides = (f) => [f(1), f(-1)].flat();
  return { shape: mergeGeometries([box(0.1, 0.02, 0, 0.44, 0.11, 0.08), cone(-0.29, 0.02, 0, 0.07, 0.36), box(0.25, -0.1, 0, 0.065, 0.17, 0.045), box(0.12, -0.06, 0, 0.1, 0.05, 0.03),
    ...sides((s) => [cone(-0.06, 0.03, s * 0.088, 0.062, 0.84), box(0.33, 0.03, s * 0.06, 0.05, 0.12, 0.09)])]),
  strips: mergeGeometries([box(0.06, 0.079, 0, 0.34, 0.008, 0.01),
    ...sides((s) => [[0.045, 0], [-0.045, 0], [0, 0.045], [0, -0.045]].map(([up, out]) => new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0.3, 0.03 + up, s * 0.088 + out), new THREE.Vector3(-0.48, 0.03, s * 0.088)), 1, 0.0042, 5)))]) };
} };
// In your own hand it is a blade: held straight ahead in one fist, its two beams folded into a guard in front of the knuckles.
MODELS.dash.view = 'dash-blade';
MODELS['dash-blade'] = { as: 'dash-blade-2', long: 1, grip: [0, 0], tint: 0x2c303c, strips: [], built: () => {
  const W = 0.062, T = 0.016, tip = -0.86, root = -0.1, hip = -0.6; // half as wide, half as thick; where it ends, starts, and begins to narrow
  const ring = (x, w, t) => [[x, 0, -w], [x, t, 0], [x, 0, w], [x, -t, 0]], quads = (a, b) => a.flatMap((p, i) => { const j = (i + 1) % 4; return [p, a[j], b[i], a[j], b[j], b[i]].flat(); });
  const blade = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...quads(ring(hip, W, T), ring(root, W * 0.8, T)), ...quads(ring(tip, 0.001, 0.001), ring(hip, W, T))], 3)); blade.computeVertexNormals();
  const plain = (g) => { const x = g.index ? g.toNonIndexed() : g; x.deleteAttribute('uv'); return x; }, line = (r, ...points) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.01), 24, r, 6);
  const arm = (s, r) => { // one half of the guard, curved back like the beams and running out to a point
    const path = new THREE.CatmullRomCurve3([[-0.1, 0, s * 0.03], [-0.095, 0, s * 0.1], [-0.06, 0, s * 0.17], [0, 0, s * 0.22]].map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(path, 20, r, 8), at = g.attributes.position, v = new THREE.Vector3(), mid = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) { const k = Math.floor(i / 9) / 20; path.getPointAt(k, mid); v.fromBufferAttribute(at, i).lerp(mid, k ** 2 * 0.97); at.setXYZ(i, v.x, v.y, v.z); }
    return g;
  };
  const shade = (k, g) => { const x = plain(g), n = x.attributes.position.count; x.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(k), 3)); return x; }; // the glove is lighter than the blade, so that it reads as a hand
  const fingers = [-0.054, -0.018, 0.018, 0.054].map((z) => new THREE.CapsuleGeometry(0.02, 0.05, 4, 10).rotateZ(0.25).translate(-0.012, -0.005, z));
  const glove = [...fingers, new THREE.CapsuleGeometry(0.02, 0.05, 4, 10).rotateX(1.2).translate(0.02, 0.04, -0.03),
    box(0.055, 0, 0, 0.09, 0.075, 0.125)];
  const sleeve = new THREE.CylinderGeometry(0.042, 0.058, 0.6, 14).rotateZ(-Math.PI / 2 - 0.42).translate(0.36, -0.13, 0), cuff = new THREE.TorusGeometry(0.047, 0.005, 6, 24).rotateY(Math.PI / 2).rotateZ(-0.42).translate(0.13, -0.028, 0);
  return { shape: mergeGeometries([...[blade, arm(1, 0.016), arm(-1, 0.016), box(-0.085, 0, 0, 0.05, 0.05, 0.09), across(0.03, 0, 0, 0.018, 0.16), sleeve].map((g) => shade(1, g)), ...glove.map((g) => shade(3.2, g))]),
  strips: mergeGeometries([cuff, ...[1, -1].map((s) => line(0.0045, [root, 0, s * W * 0.8], [hip, 0, s * W], [tip, 0, 0])), line(0.003, [root, T, 0], [hip, T, 0], [tip + 0.05, 0.002, 0]), ...[1, -1].map((s) => arm(s, 0.005).translate(-0.013, 0.006, 0))].map(plain)) };
} };
export const inView = (id) => MODELS[id]?.view ?? id; // what your own view shows for it
const PLAIN = { long: 1, grip: [0.1, -0.05], strips: [...both(-0.1, 0.03, 0.06, 0.7, 0.03), [-0.1, 0.085, 0, 0.7, 0.02, 0.03]] };

// The strips are also a meter for the reload: `along` runs from 0 at the back of the rearmost strip to 1 at the
// front of the foremost, so one sweep goes up the whole gun, bright up to `charge` and dark beyond it.
function meter(geo) {
  geo.computeBoundingBox(); const p = geo.attributes.position, { min, max } = geo.boundingBox; // the muzzle is at -x
  geo.setAttribute('along', new THREE.BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => (max.x - p.getX(i)) / (max.x - min.x)), 1));
  return geo;
}
function meterMaterial() {
  const m = new THREE.MeshBasicMaterial(), charge = { value: 1 }, rainbow = { value: 0 }, turn = { value: 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { charge, rainbow, turn });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float along; varying float vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = along;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float charge, rainbow, turn; varying float vAlong;').replace('#include <color_fragment>', '#include <color_fragment>\nif (rainbow > 0.5) diffuseColor.rgb = 0.18 + clamp(abs(fract(vAlong * 0.9 - turn + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);\nif (vAlong > charge) diffuseColor.rgb *= 0.1;');
  };
  m.customProgramCacheKey = () => 'gun-meter-2'; // renamed whenever the shader changes, as an open page keeps the old one
  return { m, charge, rainbow, turn };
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
  const m = MODELS[id], k = m ? m.as ?? id : 'plain', s = store[k] ??= {};
  if (!s.sweep) { // renamed whenever its contents change, as an open page keeps the old ones
    const { strips, hoop } = m && !m.built ? m : PLAIN;
    s.sweep = meter(mergeGeometries([...strips.map((b) => box(...b)), ...(m?.glow?.() ?? []), ...(hoop ? [new THREE.TorusGeometry(hoop[3], 0.012, 8, 32).translate(hoop[0], hoop[1], hoop[2])] : [])]));
    s.shape ??= mergeGeometries([new THREE.CylinderGeometry(0.045, 0.055, 0.55, 12).rotateZ(Math.PI / 2).translate(-0.2, 0.03, 0), box(0.2, 0.01, 0, 0.4, 0.15, 0.11), box(0.14, -0.13, 0, 0.07, 0.16, 0.05)].map((g) => g.toNonIndexed()));
  }
  if (m?.built && !s.fetched) { s.fetched = s.ready = true; const made = m.built(); s.shape = made.shape; s.sweep = meter(made.strips); }
  if (m && !m.built && !s.fetched) { // renamed from `asked`, so a page whose models were lost to the plain shape gets them back
    s.fetched = true; s.ready = false; s.map = null;
    new GLTFLoader().load(m.src ?? `/assets/gun-${m.file ?? id}.glb`, (gltf) => gltf.scene.traverse((x) => { if (x.isMesh) { s.map = x.material.map; s.light = m.shine ? x.material.emissiveMap : null; s.shape = m.fit?.(x.geometry) ?? x.geometry; s.ready = true; } }),
      undefined, (e) => console.warn(`no model for ${id}, using a plain shape`, e));
  }
  return s;
}
export const fetchGuns = (store) => { for (const id in MODELS) parts(store, id); };

// Something that holds a gun. show(id, colour) may be called every frame: it only changes
// anything when the gun does, or when its model arrives. charge(0 to 1) sets how full its strips are. The hand is at 0,0,0 and it points along -z.
// onMap: it lies there to be picked up, so a gun worn on the back shows as its machine and not its trigger.
export function holder(store, scale = 1, onMap = false) {
  const g = new THREE.Group(), turned = new THREE.Group(); turned.rotation.y = -Math.PI / 2; g.add(turned);
  const metal = new THREE.MeshLambertMaterial(), { m: lit, charge, rainbow, turn } = meterMaterial();
  const body = new THREE.Mesh(undefined, metal), strips = new THREE.Mesh(undefined, lit);
  body.userData.shared = strips.userData.shared = true; turned.add(body, strips);
  let now = null;
  g.charge = (v) => { charge.value = v; };
  g.show = (id, colour = 0xffffff) => {
    turn.value = performance.now() / 1600 % 1;
    if (onMap) id = MODELS[id]?.pack ?? id;
    const s = parts(store, id), key = `${id} ${colour} ${!!s.ready}`;
    if (key === now) return;
    now = key;
    const { long, grip } = MODELS[id] || PLAIN;
    body.geometry = s.shape; strips.geometry = s.sweep; lit.color.set(colour); rainbow.value = +!!MODELS[id]?.rainbow;
    metal.map = s.map || null; metal.emissiveMap = s.light || metal.map; if (s.map) metal.color.setScalar(2.4); else metal.color.set(MODELS[id]?.tint ?? 0x8a93ad); // the pictures are dark
    metal.emissive.set(s.map ? 0xffffff : 0x000000); metal.emissiveIntensity = s.light ? MODELS[id].shine : 1.1; metal.vertexColors = !!s.shape.attributes.color; metal.needsUpdate = true;
    turned.scale.setScalar(long * scale);
    // the model's x runs along z once turned
    turned.position.set(0, -grip[1] * long * scale, -grip[0] * long * scale);
    g.userData.muzzle = -(0.48 + grip[0]) * long * scale;
  };
  return g;
}

// The machine on the back of a fighter whose gun has one. Call every frame, after wear(): a jetpack moves out behind it.
export function haul(store, fighter, id, colour, low) {
  const u = fighter.userData, pack = MODELS[id]?.pack;
  if (pack && !u.rig) { u.rig = holder(store); fighter.add(u.rig); }
  if (!u.rig) return;
  u.rig.visible = !!pack; if (!pack) return;
  u.rig.show(pack, colour); u.rig.position.set(0, 1.22 - 0.55 * low, 0.55 - 0.2 * low);
  if (u.pack?.visible) u.pack.position.z += 0.7;
}
export const oneHanded = (id) => !!MODELS[id]?.pack;
