// The beams of a driven vehicle's two headlights: a pale cone for each, thin as mist and short. Looking into them they fade away, so
// that they never cover who sits behind them or dazzle whoever is in front.
import * as THREE from 'three';

const LONG = 7, WIDE = 1.15;
let geo = null, mat = null;
function make() {
  const all = []; for (const s of [-1, 1]) for (const turn of [0]) all.push(new THREE.CylinderGeometry(WIDE, 0.09, LONG, 14, 1, true).rotateX(-Math.PI / 2).rotateX(-0.05 + turn).translate(s * 0.62, 0, -LONG / 2));
  geo = new THREE.BufferGeometry(); const pos = [], nor = [], index = []; for (const g of all) { const n = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); index.push(...[...g.index.array].map((i) => i + n)); g.dispose(); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(index);
  mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float far; varying vec3 n, e, way; void main() { far = -position.z / ${LONG.toFixed(1)}; vec4 v = modelViewMatrix * vec4(position, 1.0); e = -v.xyz; n = normalMatrix * normal; way = normalMatrix * vec3(0.0, 0.0, -1.0); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying float far; varying vec3 n, e, way; void main() { vec3 v = normalize(e); float rim = abs(dot(normalize(n), v)), along = abs(dot(normalize(way), v));
      gl_FragColor = vec4(vec3(1.0, 0.93, 0.78), 0.16 * rim * rim * (1.0 - far) * (1.0 - far) * (1.0 - smoothstep(0.75, 0.97, along)) * smoothstep(0.5, 2.5, length(e))); }` });
}
// g: the vehicle's group; front, up: where its lamps are. Returns the mesh, unseen until it is switched on.
export function headlights(g, front, up) {
  if (!geo) make(); const m = new THREE.Mesh(geo, mat); m.position.set(0, up, -front); m.visible = false; m.userData.shared = true; g.add(m); return m;
}
