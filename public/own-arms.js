// Your own hands and forearms in first person, on whatever gun you hold. In a team mode their plates have your team's colour, so that you can
// tell at a glance which side you are on; when everyone plays for themselves they are a neutral light grey, as a colour there would say nothing.
// One Meshy model of a right arm with an open hand (assets/own-arm-1.glb) does for both sides. For each gun it is folded once, on the processor,
// with the numbers in grips.js, and the two arms become one mesh that hangs on the gun. How it was made: agent/design/mocks/own-arms.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GRIPS, JOINTS, WRIST } from './grips.js';

const V = (a) => new THREE.Vector3(...a), ASIDE = V([0, 0, -1]), ACROSS = V([0, -1, 0]); // what a finger and the thumb turn about to go to the side
const joints = JOINTS.map(({ at, about }) => ({ at: at.map(V), about: about.map(V) })), wrist = V(WRIST);
export const NEUTRAL = 0xaab3c4;
const LIT = 0.72, OWN = 0.38; // how much of the colour the level's light brings out, and how much shows without any, so that you can tell it on a dark level too
const VERSION = 1; // of grips.js and fold(): raise it when they change, as an open page keeps the arms it has folded
export const armColour = (team, teams) => teams[team]?.colour ?? NEUTRAL; // `team`: 0, 1 or, outside a team mode, nothing

// The open hand folded to a grip. geo: position, normal, uv and `_rig`: which finger a point is on (0 to 4, 5 the arm; over 5) and how much of
// the turn of each of its joints it goes along with. left: the grip is for the mirrored gun, so all of it is mirrored back.
export function fold(geo, { at, turn, bend, close }, left) {
  const { position: P, normal: N, uv, _rig: R } = geo.attributes, n = P.count, p = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), hand = new THREE.Quaternion(...turn).normalize(), move = V(at), side = left ? -1 : 1;
  const about = V(bend), angle = about.length(); if (angle) about.divideScalar(angle);
  const out = new Float32Array(n * 3), dir = new Float32Array(n * 3);
  const by = (axis, a, centre) => { if (!a) return; q.setFromAxisAngle(axis, a); p.sub(centre).applyQuaternion(q).add(centre); d.applyQuaternion(q); };
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i); d.fromBufferAttribute(N, i);
    const f = Math.round(R.getX(i) * 5), k = R.getY(i);
    if (f === 5) by(about, angle * k, wrist);
    else { const j = joints[f], c = close[f]; by(j.about[2], c[2] * R.getW(i), j.at[2]); by(j.about[1], c[1] * R.getZ(i), j.at[1]); by(j.about[0], c[0] * k, j.at[0]); by(f === 4 ? ACROSS : ASIDE, c[3] * k, j.at[0]); }
    p.applyQuaternion(hand).add(move); d.applyQuaternion(hand);
    out.set([p.x * side, p.y, p.z], i * 3); dir.set([d.x * side, d.y, d.z], i * 3);
  }
  const index = Uint16Array.from(geo.index.array); if (left) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; // a mirrored triangle faces the other way
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setAttribute('normal', new THREE.BufferAttribute(dir, 3)); g.setAttribute('uv', uv); g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}
// Both arms on one gun as one shape; null for what is held without them (the claws of the infected are an arm already).
export function armsOn(geo, id) {
  const grip = GRIPS[id]; if (!grip) return null;
  const all = Object.keys(grip).map((s) => fold(geo, grip[s], s === 'left')); if (all.length === 1) return all[0];
  const g = new THREE.BufferGeometry(), n = all[0].attributes.position.count;
  for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const x = new Float32Array(n * size * 2); all.forEach((a, i) => { const from = a.attributes[k]; for (let j = 0; j < n; j++) for (let c = 0; c < size; c++) x[(i * n + j) * size + c] = from.getComponent(j, c); }); g.setAttribute(k, new THREE.BufferAttribute(x, size)); }
  const m = all[0].index.count, index = new Uint16Array(m * 2); all.forEach((a, i) => { for (let j = 0; j < m; j++) index[i * m + j] = a.index.array[j] + i * n; }); g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

// Hangs on the gun in your own view (a holder of guns.js, whose place and zoom it shares). store: outlives a swap of the page's code. show(id, colour)
// may be called every frame.
const MODEL = 'own-arm-1'; // the file, and its name in the store: give a changed model a new one, as browsers and open pages keep what they have
export function ownArms(store) {
  const s = store[`${MODEL}/${VERSION}`] ??= { on: {} }, m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial()), { material } = m; let now = null, shown = null;
  m.userData.shared = true; m.visible = false; m.frustumCulled = false;
  const folded = (id) => (s.on[id] === undefined && s.geo ? s.on[id] = armsOn(s.geo, id) : s.on[id]);
  if (!s.asked) {
    s.asked = true;
    new GLTFLoader().load(`/assets/${MODEL}.glb`, (gltf) => gltf.scene.traverse((x) => { if (!x.isMesh) return; s.geo = x.geometry; s.map = x.material.map; s.map.anisotropy = 4;
      const left = Object.keys(GRIPS), next = () => { if (left.length) { folded(left.pop()); setTimeout(next, 60); } }; next(); }), undefined, (e) => { s.asked = false; console.warn('no arms in your own view', e); }); // one gun at a time, so that no frame waits for all of them
  }
  m.show = (id, colour) => {
    const g = folded(id); m.visible = !!g; if (!g) return;
    if (shown !== g) m.geometry = shown = g;
    if (material.map !== s.map) { material.map = material.emissiveMap = s.map; material.needsUpdate = true; now = null; }
    if (now !== colour) { now = colour; material.color.set(colour).multiplyScalar(LIT); material.emissive.set(colour).multiplyScalar(OWN); }
  };
  return m;
}
