// How exploding crates look (rules in ../crates.js): orange with a flame on every side, so that nobody takes one for the
// plain crates used as cover, and the plates that fly off when it goes. The model is in crate-model.js. Until it has
// loaded, or if it does not, a crate is a plain orange box in a dark frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from './shared.js';
import { crateModel } from './crate-model.js';

let paint = null; // the picture on each side, drawn once
function side() {
  if (paint) return paint;
  const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d');
  g.fillStyle = '#ff5a14'; g.fillRect(0, 0, n, n);
  for (const y of [0, n - 52]) { // warning stripes along the top and the bottom
    g.save(); g.beginPath(); g.rect(0, y, n, 52); g.clip(); g.fillStyle = '#ffc21f'; g.fillRect(0, y, n, 52); g.fillStyle = '#14110f';
    for (let x = -64; x < n + 64; x += 64) { g.beginPath(); g.moveTo(x, y + 52); g.lineTo(x + 32, y + 52); g.lineTo(x + 84, y); g.lineTo(x + 52, y); g.fill(); }
    g.restore();
  }
  const flame = (k, colour) => { // a pointed flame, `k` times the full size, standing on the same spot
    g.save(); g.translate(128, 196); g.scale(k, k); g.fillStyle = colour; g.beginPath(); g.moveTo(4, -134);
    g.bezierCurveTo(18, -92, 58, -78, 54, -36); g.bezierCurveTo(50, -4, 24, 0, 0, 0); g.bezierCurveTo(-28, 0, -54, -10, -54, -42);
    g.bezierCurveTo(-54, -66, -38, -76, -34, -98); g.bezierCurveTo(-22, -90, -18, -80, -16, -70); g.bezierCurveTo(-4, -88, 6, -106, 4, -134); g.fill(); g.restore();
  };
  flame(1, '#14110f'); flame(0.58, '#ffe9a0');
  paint = new THREE.CanvasTexture(c); paint.colorSpace = THREE.SRGBColorSpace; paint.anisotropy = 8;
  return paint;
}
const skin = () => new THREE.MeshLambertMaterial({ map: side(), emissive: 0xffffff, emissiveMap: side(), emissiveIntensity: 0.45 });
const frame = () => {
  const L = S.CRATE, t = 0.13, bars = [], at = L / 2 - t / 2;
  for (const a of [-at, at]) for (const b of [-at, at]) bars.push(new THREE.BoxGeometry(L, t, t).translate(0, a, b), new THREE.BoxGeometry(t, L, t).translate(a, 0, b), new THREE.BoxGeometry(t, t, L).translate(a, b, 0));
  return mergeGeometries(bars);
};

// The crates of the level in play. show(gone) says which are missing, as S.setCrates does; update(dt, camera) grows the ones that return.
export function crateLook(world) {
  if (!S.crates.length) return { show() {}, update() {} };
  const inner = S.CRATE - 0.08, meshes = [new THREE.InstancedMesh(new THREE.BoxGeometry(inner, inner, inner), skin(), S.crates.length),
    new THREE.InstancedMesh(frame(), new THREE.MeshLambertMaterial({ color: 0x2b303c }), S.crates.length)];
  const size = S.crates.map(() => 1), m = new THREE.Matrix4(); let missing = 0, model = null;
  const put = (i) => {
    const b = S.crates[i], k = Math.max(size[i], 1e-3); // grows from the floor up
    m.makeScale(k, k, k).setPosition((b.min[0] + b.max[0]) / 2, b.min[1] + S.CRATE / 2 * k, (b.min[2] + b.max[2]) / 2);
    for (const x of meshes) { x.setMatrixAt(i, m); x.instanceMatrix.needsUpdate = true; }
  };
  for (const x of meshes) { x.frustumCulled = false; world.add(x); }
  size.forEach((_, i) => put(i));
  crateModel(world, S.crates.map((b) => new THREE.Vector3((b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2)))
    .then((made) => { model = made; for (const x of meshes) x.visible = false; }).catch((e) => console.warn('no model for the crates', e));
  return {
    show(gone) { missing = gone; size.forEach((_, i) => { if (gone >> i & 1) { size[i] = 0; put(i); } }); },
    update(dt, camera) {
      size.forEach((k, i) => { if (k < 1 && !(missing >> i & 1)) { size[i] = Math.min(1, k + dt * 4); put(i); } });
      model?.frame(camera, size);
    },
  };
}

// The plates of a crate that has just gone off, for game.js's effect(): what to add, and how it moves until k is 1.
export function wreck(at) {
  const n = 14, plates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.62, 0.07), skin(), n); plates.frustumCulled = false;
  const bits = Array.from({ length: n }, () => ({ p: new THREE.Vector3(...at), v: new THREE.Vector3().randomDirection().multiplyScalar(7 + Math.random() * 8).add(new THREE.Vector3(0, 6, 0)),
    axis: new THREE.Vector3().randomDirection(), turn: 6 + Math.random() * 10, big: 0.5 + Math.random() * 0.8 }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  return [plates, (k, dt) => {
    bits.forEach((b, i) => {
      b.v.y -= 22 * dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y < at[1] - S.CRATE / 2 + 0.1 && b.v.y < 0) { b.p.y = at[1] - S.CRATE / 2 + 0.1; b.v.set(b.v.x * 0.5, -b.v.y * 0.35, b.v.z * 0.5); b.turn *= 0.5; }
      plates.setMatrixAt(i, m.compose(b.p, q.setFromAxisAngle(b.axis, b.turn * k * 1.4), s.setScalar(b.big * Math.min(1, (1 - k) * 3) + 1e-3)));
    });
    plates.instanceMatrix.needsUpdate = true;
  }];
}
