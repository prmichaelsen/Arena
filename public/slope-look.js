// Draws the smooth floors and roofs of sloped tunnels (`bed` in slots.js) on levels whose boxes are all there is to see. The ice level draws its own (ice-shaft.js).
import * as THREE from 'three';
import { plane, sheet } from './ice-pieces.js';

export function slopes(world, S) {
  const beds = S.slots.filter((s) => s.bed && s.c !== undefined); if (!beds.length || S.look === 'ice') return;
  const { pos, nor, quad } = sheet();
  for (const { a, b, wide, high, ends = [0, 0] } of beds) {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = (b[0] - a[0]) / l, w = (b[2] - a[2]) / l, q = (p, far, side, up) => [p[0] + u * far + w * side, p[1] + up, p[2] + w * far - u * side], h = wide / 2;
    for (const [p, r, s, t] of [[a, 0, b, 0], ...(ends[0] ? [[a, -ends[0], a, 0]] : [])]) { plane(quad, q(p, r, h, 0), q(p, r, -h, 0), q(s, t, -h, 0), q(s, t, h, 0)); plane(quad, q(p, r, -h, high), q(p, r, h, high), q(s, t, h, high), q(s, t, -h, high)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: beds[0].c, emissive: 0x2a1606 })); m.name = 'slopes'; world.add(m);
}
