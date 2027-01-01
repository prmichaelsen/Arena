// What is worn on the back goes with it: the real soldier (assets/soldier.glb) in every pose, and how far the jetpack and the Seismic
// Pulse's machine are from the skin of the back and from each other. `node test-on-back.js`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
globalThis.self = globalThis; // the loader asks for it
console.warn = () => {}; // the models of the packs cannot be fetched here
const { soldier } = await import('./public/soldier.js'), { wear } = await import('./public/powers.js'), { haul } = await import('./public/guns.js'), { jets } = await import('./public/plume.js');

function load(file) { // a model without its pictures, which need a browser
  const b = fs.readFileSync(new URL(`./assets/${file}.glb`, import.meta.url)), n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n));
  for (const k of ['images', 'textures', 'samplers']) delete g[k]; g.materials = g.materials.map(() => ({}));
  const text = JSON.stringify(g), json = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4)), out = Buffer.concat([b.subarray(0, 20), json, b.subarray(20 + n)]); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(json.length, 12);
  return new GLTFLoader().parseAsync(Uint8Array.from(out).buffer, '');
}
const points = (gltf) => { const out = []; gltf.scene.traverse((x) => { const p = x.geometry?.attributes.position; for (let i = 0; i < (p?.count ?? 0); i++) out.push(new THREE.Vector3().fromBufferAttribute(p, i)); }); return out; };
const art = await load('soldier'), STORE = { 'pulse-drum': { fetched: true, ready: true, shape: new THREE.BoxGeometry() } };
const jet = points(await load('jetpack-turbine')).map((p) => p.multiplyScalar(0.85).add(new THREE.Vector3(0, 0, 0.1))), drum = points(await load('pulse-drum')).map((p) => p.multiplyScalar(0.85)); // as jetpack() and holder() place them
const span = (all) => [Math.min(...all.map((p) => p.z)), Math.max(...all.map((p) => p.z))];

// One fighter in a pose, after a second and a half of it. `big`: a titan. `from`: where in the stride the run starts, 0 to 1. In the game that is
// left to chance, so that a crowd does not run in step; here it is set, so that every run of this test sees the same poses. Returns where the back and the chest are, in the fighter's own space, and the skin.
function pose({ v = [0, 0], yaw = 0, pitch = 0, low = 0, off = false, t = 0, big = 1, both = true, from = 0 }) {
  const g = new THREE.Group(), chance = Math.random; Math.random = () => from;
  const body = soldier(art, g, new THREE.Color('red'), {}), u = g.userData = { body, low }, p = [3, 0, -2]; Math.random = chance; g.scale.setScalar(big);
  for (let i = 0; i < 90 + t; i++) { p[0] += v[0] / 60; p[2] += v[1] / 60; g.position.set(...p); g.rotation.y = yaw; body.update(1 / 60, p, yaw, pitch, low, off, false); wear(g, both, false, false, low, i * 16); haul(STORE, g, 'pulse', 0xffffff); }
  let skin; g.updateMatrixWorld(true); g.traverse((x) => { if (x.isSkinnedMesh) skin = x; }); skin.skeleton.update();
  return { g, u, skin, back: body.back };
}
const STRIDE = Array.from({ length: 16 }, (_, i) => i / 16); // the whole of it: both feet, up and down
// The skin of the back, in the space of what is worn on it, without the arms, and without the legs: a runner kicks a foot up behind, as high as the machine's lower edge.
function back({ skin, back: on }) {
  const { position, skinIndex, skinWeight } = skin.geometry.attributes, to = on.matrixWorld.clone().invert(), all = [];
  for (let i = 0; i < position.count; i++) {
    let limb = 0; for (let k = 0; k < 4; k++) if (/Arm|Hand|Leg|Foot|Toe/.test(skin.skeleton.bones[skinIndex.getComponent(i, k)].name)) limb += skinWeight.getComponent(i, k);
    const p = skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(skin.matrixWorld).applyMatrix4(to); if (limb < 0.3 && Math.abs(p.x) < 0.3 && Math.abs(p.y) < 0.35) all.push(p);
  }
  return Math.max(...all.map((p) => p.z));
}
const turned = ({ back: on }) => new THREE.Vector3(0, 0, 1).applyQuaternion(on.quaternion), up = ({ back: on }) => new THREE.Vector3(0, 1, 0).applyQuaternion(on.quaternion);

const POSES = { idle: {}, running: { v: [0, -9] }, 'to the side': { v: [9, 0] }, backwards: { v: [0, 9] }, 'looking up': { pitch: 1.2 }, 'looking down': { pitch: -1.2 }, crouched: { low: 1 }, 'crouched, walking': { low: 1, v: [0, -3] }, 'crouched, looking up': { low: 1, pitch: 0.8 }, jumping: { off: true, v: [0, -9] }, turned: { yaw: 2, v: [5, 5] }, titan: { big: 2, v: [0, -9] } };
for (const [name, c] of Object.entries(POSES)) {
  if (c.low) continue;
  for (const from of c.v && !c.off ? STRIDE : [0]) {
    const all = pose({ ...c, from }), { u } = all, skin = back(all);
    assert.equal(u.pack.parent, all.back); assert.equal(u.rig.parent, all.back);
    const front = u.rig.position.z + span(drum)[0]; // the drum rests on the skin: it neither floats off it nor goes deep into it
    assert(skin > front - 0.02 && skin < front + 0.17, `${name}, ${from} into the stride: the machine's front is at ${front.toFixed(2)} and the skin at ${skin.toFixed(2)}`);
    assert(u.pack.position.z + span(jet)[0] > u.rig.position.z + span(drum)[1] - 0.02, `${name}, ${from} into the stride: the jetpack is in the machine`);
  }
}
for (const pitch of [-1.2, 0, 1.2]) for (const v of [[0, 0], [0, -3], [3, 0], [0, 3]]) for (let t = 0; t < (v[0] || v[1] ? 40 : 1); t += 8) { // crouched it does not show above the cover they hide behind, and stays off the floor
  const { g, u, back: on } = pose({ low: 1, pitch, v, t }), high = (all, o) => all.map((p) => g.worldToLocal(o.localToWorld(p.clone())).y), all = [...high(drum, u.rig), ...high(jet, u.pack)];
  assert(Math.max(...all) < 1.28, `its top is at ${Math.max(...all).toFixed(2)}, looking ${pitch}, walking ${v}`); assert(Math.min(...all) > 0.03, `its foot is at ${Math.min(...all).toFixed(2)}`);
  assert(turned({ back: on }).z > 0.5, 'behind them');
}
{ // it moves as the chest does
  const still = pose({}), run = STRIDE.map((from) => pose({ v: [0, -9], from })), down = pose({ pitch: -0.9 }), high = pose({ pitch: 0.9 }), low = pose({ low: 1 });
  const most = (far) => Math.max(...run.flatMap((a) => run.map((b) => far(a, b)))); // between any two moments of the stride: 0.08 m and 0.56 radians
  assert(most((a, b) => a.back.position.distanceTo(b.back.position)) > 0.05 && most((a, b) => turned(a).angleTo(turned(b))) > 0.3, 'it bobs and turns as they run');
  assert(up(high).z > up(still).z + 0.2 && up(down).z < up(still).z - 0.2, 'it leans back as they look up, and forward as they look down');
  assert(low.back.position.y < still.back.position.y - 0.25, 'it goes down as they crouch');
  const one = pose({ v: [0, -9] }), two = pose({ v: [0, -9], big: 2 }); assert(Math.abs(two.back.scale.x - 1) < 1e-6 && Math.abs(one.back.position.y - two.back.position.y) < 0.15, 'a big one wears it in the same place, as big as itself');
}
{ // a jetpack alone is on the back itself
  const g = new THREE.Group(), body = soldier(art, g, new THREE.Color('red'), {}); g.userData = { body, low: 0 }; body.update(0.016, [0, 0, 0], 0, 0, 0, false); wear(g, true, false, false, 0, 0); haul(STORE, g, 'rifle', 0xffffff);
  const { pack, rig } = g.userData; assert(!rig); assert(pack.position.z + span(jet)[0] > 0.15 && pack.position.z + span(jet)[0] < 0.26);
  wear(g, false, false, false, 0, 16); assert.equal(pack.visible, false);
}
{ // the box figure, drawn until the soldier has loaded: on the group at its torso
  const g = new THREE.Group(), worn = new THREE.Group(); g.add(worn); g.userData = { worn, low: 0 }; wear(g, true, false, false, 0, 0); haul(STORE, g, 'pulse', 0xffffff);
  assert.equal(g.userData.pack.parent, worn); assert.equal(g.userData.rig.parent, worn);
}
{ // the jets' light lies flat on the floor, straight below the nozzles, however the jetpack leans
  const g = new THREE.Group(), j = jets(0.2); g.add(j); g.position.set(0, 400, 0); g.rotation.set(0.6, 1, 0.2); g.scale.setScalar(2);
  const S = await import('./public/shared.js'), { default: level } = await import('./level.js'); S.setLevel(S.allLevels(level)[0]);
  const at = S.allLevels(level)[0].spawns[0]; g.position.set(at[0], at[1] + 3, at[2]); for (let i = 1; i < 30; i++) j.burn(true, i / 30); g.updateMatrixWorld(true);
  const floor = j.children[1], p = floor.getWorldPosition(new THREE.Vector3()), q = floor.getWorldQuaternion(new THREE.Quaternion()); assert(floor.visible);
  assert(Math.abs(p.x - at[0]) < 1e-3 && Math.abs(p.z - at[2]) < 1e-3 && Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(q).y - 1) < 1e-6, 'flat, and straight below');
  assert(Math.abs(S.rayWorld(p.toArray(), [0, -1, 0]) - 0.03) < 0.01, 'just above the floor');
}
console.log('ok');
