import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ragdoll, AT, REST } from './ragdoll.js';

// A practice dummy: a crash test dummy in yellow and black, with two pieces to each arm, each leg and the body, and a neck.
// Knocked about, it goes limp: every piece flops at its joint (ragdoll.js) until it lies still, and then it gets up.
// Picture only: what can be hit is the same upright box as a player's, and how it flies is in sim.js.
function target() { // the black and yellow quarters of a crash test mark
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffd21f' : '#111'; g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 32, i * Math.PI / 2, (i + 1) * Math.PI / 2); g.fill(); }
  return new THREE.CanvasTexture(c);
}
// Its pieces: from one joint to the next, and what says where its right is, two joints or the piece it hangs from.
const PIECES = {
  chest: ['waist', 'neck', ['shoulderL', 'shoulderR']], hips: [['hipL', 'hipR'], 'waist', ['hipL', 'hipR']], neck: ['neck', 'nape', 'chest'], head: ['nape', 'head', 'neck'],
  upperL: ['elbowL', 'shoulderL', 'chest'], upperR: ['elbowR', 'shoulderR', 'chest'], lowerL: ['handL', 'elbowL', 'upperL'], lowerR: ['handR', 'elbowR', 'upperR'],
  thighL: ['kneeL', 'hipL', 'hips'], thighR: ['kneeR', 'hipR', 'hips'], shinL: ['footL', 'kneeL', 'thighL'], shinR: ['footR', 'kneeR', 'thighR'],
};
const KEYS = Object.keys(PIECES), SKIN = 0, DARK = 1, MARK = 2;
const end = (p, n, to) => (Array.isArray(n) ? to.addVectors(end(p, n[0], new THREE.Vector3()), end(p, n[1], new THREE.Vector3())).multiplyScalar(0.5) : to.fromArray(p[AT[n]]));
const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Matrix4();
function place(bones, p) { // puts every piece between its joints
  KEYS.forEach((k, i) => {
    const [from, to, right] = PIECES[k], bone = bones[i]; end(p, from, a); end(p, to, b); y.subVectors(b, a).normalize();
    if (Array.isArray(right)) x.subVectors(end(p, right[1], x), end(p, right[0], z)); else x.set(1, 0, 0).applyQuaternion(bones[KEYS.indexOf(right)].quaternion);
    z.crossVectors(x, y); if (z.lengthSq() < 1e-4) z.set(0, 0, 1).applyQuaternion(bone.quaternion); // pointing straight to the side: as it was
    z.normalize(); x.crossVectors(y, z).normalize(); z.crossVectors(x, y);
    bone.position.copy(a); bone.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
  });
}
function shape() { // the whole figure as it stands, one shape in three materials, so that it costs three draws
  const made = [[], [], []];
  const part = (mat, piece, geo, px, py, pz, lean = 0) => {
    geo.rotateZ(lean); geo.translate(px, py, pz);
    const n = geo.attributes.position.count, which = new Uint8Array(n * 4), much = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { which[i * 4] = KEYS.indexOf(piece); much[i * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(which, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(much, 4)); made[mat].push(geo);
  };
  const limb = (mat, piece, r, from, to, thin = 0) => { // a rounded piece between two joints, `thin` short of each
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
    part(mat, piece, new THREE.CapsuleGeometry(r, Math.max(0.01, d - 2 * thin), 3, 9), (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0, Math.atan2(from[0] - to[0], to[1] - from[1]));
  };
  const ball = (piece, r, at) => part(DARK, piece, new THREE.SphereGeometry(r, 9, 7), ...at), at = (n) => REST[AT[n]];
  part(SKIN, 'chest', new THREE.CapsuleGeometry(0.225, 0.02, 4, 14).scale(1.08, 0.92, 0.94), 0, 1.165, 0);
  part(SKIN, 'hips', new THREE.CapsuleGeometry(0.19, 0.01, 3, 14).scale(1.15, 0.8, 0.95), 0, 0.82, 0);
  part(DARK, 'hips', new THREE.SphereGeometry(0.17, 14, 7).scale(1.1, 0.6, 1), 0, 0.975, 0); // the waist
  part(DARK, 'neck', new THREE.CylinderGeometry(0.065, 0.075, 0.2, 12), 0, 1.4, 0);
  part(SKIN, 'head', new THREE.SphereGeometry(0.18, 16, 12), 0, 1.64, 0); part(DARK, 'head', new THREE.CylinderGeometry(0.085, 0.075, 0.06, 12), 0, 1.46, 0);
  for (const s of ['L', 'R']) {
    limb(SKIN, `upper${s}`, 0.08, at(`elbow${s}`), at(`shoulder${s}`), 0.06); limb(SKIN, `lower${s}`, 0.072, at(`hand${s}`), at(`elbow${s}`), 0.06);
    ball(`upper${s}`, 0.1, at(`shoulder${s}`)); ball(`lower${s}`, 0.082, at(`elbow${s}`)); ball(`lower${s}`, 0.07, [at(`hand${s}`)[0], at(`hand${s}`)[1] - 0.03, 0]);
    limb(SKIN, `thigh${s}`, 0.108, at(`knee${s}`), at(`hip${s}`), 0.07); limb(SKIN, `shin${s}`, 0.092, at(`foot${s}`), at(`knee${s}`), 0.05);
    ball(`shin${s}`, 0.108, at(`knee${s}`)); part(DARK, `shin${s}`, new THREE.BoxGeometry(0.17, 0.09, 0.3), at(`foot${s}`)[0], 0.05, -0.05);
  }
  for (const [piece, up, out, r] of [['chest', 1.17, 0.222, 0.12], ['head', 1.64, 0.186, 0.085]]) for (const s of [1, -1]) {
    const disc = new THREE.CircleGeometry(r, 20); if (s < 0) disc.rotateY(Math.PI); part(MARK, piece, disc, 0, up, s * out);
  }
  return mergeGeometries(made.map((l) => mergeGeometries(l)), true);
}
export function dummy(parent, flasher) {
  const turn = new THREE.Group(); parent.add(turn);
  const skin = new THREE.MeshLambertMaterial({ color: 0xffc21f, emissive: 0xffc21f, emissiveIntensity: 0.3 }), dark = new THREE.MeshLambertMaterial({ color: 0x23262e, emissive: 0x23262e, emissiveIntensity: 0.4 });
  const mark = new THREE.MeshBasicMaterial({ map: target(), transparent: true });
  const bones = KEYS.map(() => new THREE.Bone()), figure = new THREE.SkinnedMesh(shape(), [skin, dark, mark]), limp = ragdoll();
  place(bones, REST); figure.add(...bones); turn.add(figure); figure.updateMatrixWorld(true); figure.bind(new THREE.Skeleton(bones));
  figure.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2); // however it lies, so that it is not worked out again
  const up = new THREE.Vector3(0, 1, 0), now = new THREE.Vector3(), was = new THREE.Vector3(), dv = new THREE.Vector3();
  let last = null, deaf = 0;
  return {
    show() {}, flash: flasher([skin, dark, mark]), limp,
    whole() { deaf = 0.25; }, // about to be put back in its place, which is no knock
    update(dt, at, yaw, _pitch, _low, air) {
      if (dt <= 0) return;
      const size = parent.scale.x || 1; was.copy(now);
      if (last) now.set(at[0] - last[0], at[1] - last[1], at[2] - last[2]).divideScalar(dt * size).applyAxisAngle(up, -yaw);
      last = [...at]; deaf -= dt;
      const speed = now.length();
      if (speed > 60 || deaf > 0) { now.set(0, 0, 0); if (limp.state !== 'still') { limp.still(); place(bones, limp.p); } return; }
      if (dv.subVectors(now, was).length() > 2) limp.jolt(dv.toArray(), speed > was.length() + 1);
      if (limp.state === 'still') return;
      limp.step(dt, air, now.toArray()); place(bones, limp.p);
    },
  };
}
