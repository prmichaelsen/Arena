// The buggy's gun: six railgun barrels in one wide frame, three across and two down, that all fire at once. The model is from Meshy
// (agent/design/mocks/buggy-volley). The lines of light along the barrels and round their mouths are drawn here: they go out with
// a volley and come back as the gun reloads, so that everyone near can see whether it is ready.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fetchModel } from './stands.js';
import { GUNS, barrel } from './vehicles.js';

export const MODEL = 'buggy-volley-2'; // assets/<this>.glb. A new model needs a new name: browsers keep the old file for a day
// Metres. The model is 1 long, points along -z and has its middle at 0,0,0; `grid` in vehicles.js is where its barrels are.
export const LONG = 2.1, MUZZLE = -LONG / 2, AT = -0.32; // AT: its middle, ahead of the post it turns on
const FLASH = 0.16, KICK = 0.2, BACK = 0.45, READY = GUNS.buggyrail.reload / 1000; // s a flash lasts; m it is thrown back, and s until it has come forward again; s to reload
const gun = GUNS.buggyrail, MOUTHS = Array.from({ length: gun.pellets }, (_, n) => [...barrel(gun, n), MUZZLE]);

const HALF_W = 0.099, HALF_H = 0.088, BORE = 0.145, ROOT = 1.1; // metres: a barrel's half sizes, the frame round its mouth, how far back the lines run
let lines = null; // the same for every buggy
function light() {
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), T = 0.014, list = [], [across, down] = gun.grid;
  MOUTHS.forEach(([x, y, z], n) => {
    const col = n % across, up = n < across, w = BORE / 2, h = BORE * 0.43, at = z - 0.004;
    list.push(box(BORE + T, T, 0.012, x, y + h, at), box(BORE + T, T, 0.012, x, y - h, at), box(T, h * 2, 0.012, x - w, y, at), box(T, h * 2, 0.012, x + w, y, at));
    if (up || n >= across * (down - 1)) list.push(box(0.02, 0.008, ROOT, x, y + (up ? 1 : -1) * HALF_H, z + ROOT / 2 + 0.02));
    if (col === 0 || col === across - 1) list.push(box(0.008, 0.02, ROOT, x + (col ? 1 : -1) * HALF_W, y, z + ROOT / 2 + 0.02));
  });
  return mergeGeometries(list);
}
function flashes() { // one glow at every mouth, all in one draw
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(MOUTHS.flatMap(([x, y, z]) => [x, y, z - 0.06]), 3));
  const u = { k: { value: 1 }, tall: { value: 800 }, colour: { value: new THREE.Color(gun.colour) } };
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float k, tall; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = k < 1.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = min(160.0, (0.28 + 0.25 * k) * tall * projectionMatrix[1][1] * 0.5 / max(0.1, -p.z)); }`,
    fragmentShader: `uniform float k; uniform vec3 colour; void main() { vec2 q = 2.0 * gl_PointCoord - 1.0; float r = length(q), star = 0.12 / (0.12 + abs(q.x * q.y) * 14.0);
      float a = max(0.0, 1.0 - r) * (0.45 + star) * (1.0 - k * k); if (a <= 0.01) discard; gl_FragColor = vec4(mix(colour, vec3(1.0), smoothstep(0.35, 0.9, a)) * 1.5, a); }` }));
  m.frustumCulled = false; m.onBeforeRender = (r) => { u.tall.value = r.domElement.height; };
  return { m, u };
}

// puts it on `mount`, which turns to where the driver aims. fire(): the flash and the kick; tip(n): where barrel n ends, in the world
export function buggyGun(mount) {
  const metal = new THREE.MeshLambertMaterial({ color: new THREE.Color().setScalar(1.35) }), glow = new THREE.MeshBasicMaterial({ color: gun.colour }), block = new THREE.Group(), { m, u } = flashes(); block.position.z = AT; block.add(m); mount.add(block);
  const strips = new THREE.Mesh(lines ??= light(), glow); strips.userData.shared = true; block.add(strips);
  let gone = false, age = BACK, since = READY;
  fetchModel(MODEL).then((gltf) => { if (gone) return; gltf.scene.traverse((x) => {
    if (!x.isMesh) return; metal.map = x.material.map; metal.needsUpdate = true;
    const b = new THREE.Mesh(x.geometry, metal); b.scale.setScalar(LONG); b.userData.shared = true; block.add(b);
  }); }).catch((e) => console.warn('no model for the buggy gun', e));
  return {
    fire() { age = since = 0; u.k.value = 0; },
    tip(n) { mount.updateWorldMatrix(true, false); const [x, y, z] = MOUTHS[n]; return mount.localToWorld(new THREE.Vector3(x, y, z + AT)); },
    frame(dt) { // however slow the page, a flash is seen for a few frames
      u.k.value = Math.min(1, u.k.value + Math.max(0, Math.min(dt, FLASH * 0.4)) / FLASH); age = Math.min(BACK, age + Math.max(0, dt));
      since = Math.min(READY, since + Math.max(0, dt)); glow.color.set(gun.colour).multiplyScalar(since < READY ? 0.12 + 0.5 * since / READY : 1);
      block.position.z = AT + KICK * (1 - age / BACK) ** 2;
    },
    dispose() { gone = true; metal.dispose(); glow.dispose(); m.geometry.dispose(); m.material.dispose(); },
  };
}
