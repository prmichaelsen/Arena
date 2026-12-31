import * as THREE from 'three';

// A practice dummy: a crash test dummy in yellow and black. It tumbles in the air and rocks back upright when it lands.
// Picture only: what can be hit is the same upright box as a player's, and how it flies is in sim.js.
const MID = 0.9; // it turns about its middle, this far up
function target() { // the black and yellow quarters of a crash test mark
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffd21f' : '#111'; g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 32, i * Math.PI / 2, (i + 1) * Math.PI / 2); g.fill(); }
  return new THREE.CanvasTexture(c);
}
export function dummy(parent, flasher) {
  const turn = new THREE.Group(); turn.position.y = MID; parent.add(turn);
  const skin = new THREE.MeshLambertMaterial({ color: 0xffc21f, emissive: 0xffc21f, emissiveIntensity: 0.3 }), dark = new THREE.MeshLambertMaterial({ color: 0x23262e, emissive: 0x23262e, emissiveIntensity: 0.4 });
  const mark = new THREE.MeshBasicMaterial({ map: target(), transparent: true });
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y - MID, z); turn.add(m); return m; };
  const limb = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  part(limb(0.24, 0.34), skin, 0, 1.08, 0); part(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 16), dark, 0, 0.86, 0);
  part(new THREE.SphereGeometry(0.21, 18, 14), skin, 0, 1.57, 0); part(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10), dark, 0, 1.38, 0);
  for (const s of [-1, 1]) {
    part(limb(0.085, 0.5), skin, s * 0.34, 1.05, 0).rotation.z = s * 0.16; part(new THREE.SphereGeometry(0.1, 10, 8), dark, s * 0.31, 1.32, 0);
    part(limb(0.11, 0.5), skin, s * 0.15, 0.42, 0); part(new THREE.SphereGeometry(0.115, 10, 8), dark, s * 0.15, 0.45, 0); part(new THREE.BoxGeometry(0.17, 0.09, 0.3), dark, s * 0.15, 0.05, -0.05);
  }
  for (const [y, z, r] of [[1.15, 0.25, 0.13], [1.57, 0.215, 0.09]]) for (const s of [-1, 1]) { const m = part(new THREE.CircleGeometry(r, 20), mark, 0, y, s * z); if (s < 0) m.rotation.y = Math.PI; }
  const axis = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  let last = null, was = 0, angle = 0, spin = 0;
  return {
    show() {}, flash: flasher([skin, dark, mark]),
    update(dt, at, yaw, _pitch, _low, off) {
      const step = Math.max(dt, 0.001), x = last ? (at[0] - last[0]) / step : 0, z = last ? (at[2] - last[2]) / step : 0, speed = Math.hypot(x, z);
      last = [...at];
      if (speed > 60) { was = angle = spin = 0; turn.quaternion.identity(); return; } // put back in its place
      if (speed - was > 2) { axis.set(z / speed, 0, -x / speed).applyQuaternion(q.setFromAxisAngle(up, -yaw)); spin = Math.max(spin, Math.min(14, 2 + speed * 0.7)); } // struck: head over heels, the way it is going
      was = speed;
      if (!off) for (let t = Math.min(dt, 0.1); t > 0; t -= 0.01) { spin += ((Math.round(angle / 6.2832) * 6.2832 - angle) * 110 - spin * 7) * 0.01; angle += spin * 0.01; }
      else angle += spin * dt;
      turn.quaternion.setFromAxisAngle(axis, angle);
    },
  };
}
