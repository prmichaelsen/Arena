// @scry.entry
// id: code.arena-ice-level-pieces-viewer~6ecc62ee
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout"]
// summary: >
//   The page's seven viewers (build.py copies this into index.html): turn a piece, look from above, lift its roof, stand
//   in it at eye height. Draws only what is on screen, and a finger that moves up
//   or down still scrolls the page. Also: three.js, OrbitControls, pan-y,
//   IntersectionObserver, STL preview on a phone.
// rationale: >
//   The originator looks at the pieces on a phone.
// applies: >
//   changing the ice level's pieces page, making another page that turns
//   models
// seeded_questions:
//   - "How does the ice level pieces page work?"
//   - "3D viewer that lets a phone page scroll"
// @scry.entry.end
// The page's pieces: what is said about each, and a small viewer that turns it. Only the pieces on screen are drawn.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// id, name, text, where the camera starts (a direction), where someone stands and what they look at, the lid's name (if there is one)
const LIST = [
  ['canyon', '1. A stretch of canyon with bridge 1', 'The north canyon, 20 m wide with walls 12 m high, at one of its bends. Blocks of fallen ice give cover on its floor. Bridge 1 is an open arch, 8 m wide, and joins the ledge on the north side to the ice round the cavern.', [0.7, 0.75, 1], [[14, 1.8, -54], [-14, 6.5, -52]]],
  ['tunnel-bridge', '2. Tunnel bridge 3', 'A closed tunnel over the same canyon further east, 6 m wide and 3.5 m high inside. Its sides have thin ice: you see who is inside and cannot hit them.', [1, 0.55, 0.9], [[48, 13.7, -77], [48, 13.2, -50]], 'Roof'],
  ['labyrinth-entrance', '3. The way into the labyrinth', 'A ramp 5 m wide leads from the floor of the south canyon 10 m down to the first junctions. The tunnels are 4 m wide and 3.5 m high. One pane of thin ice is in the canyon floor, with a shaft below it, and one is in a wall between two tunnels.', [-0.35, 1, 0.8], [[-77, 1.7, 49.2], [-50, -7, 41]], 'Canyon floor'],
  ['cavern', '4. The cavern', '64 by 54 m, with a roof 16 m above the big bridge. The big bridge is 10 m wide. The lower bridge is 8 m wide, 10 m further down and at a right angle. The two crow\'s nest ledges, 4 by 3.8 m, are a running leap of 13.5 m away from the big bridge; "From above" shows both. This model has nothing under the lower bridge: what happens to someone who falls is question 1679.', [-0.5, 1.15, 0.7], [[-15, 1.8, -2.5], [20, -1, -11]], 'Roof'],
  ['crouch-tunnel', '5. Crouch tunnel 1', '1.2 m wide and 1.3 m high, from the west end of the big bridge 10 m down to the labyrinth. It is cut open along its middle here. Its floor is a smooth slope, because nobody can climb steps crouched under so low a roof. The figures in it are crouched, 1 m tall. Bots use it too.', [-1, 0.45, 0.75], [[-38.5, 1.7, 1.5], [-35.2, 0.1, 8.6]], 'Front half'],
  ['west-base', '6. The west base', 'A shelf 6 m up under the open sky. Ramps lead down into the north canyon, the middle approach and the south canyon, and a fourth way climbs to the northern ledge. Low walls stand where the view is widest.', [0.55, 1.3, 0.6], [[-106, 7.8, 13], [-84, 5.5, 6]]],
  ['east-base', '7. The east base', 'A hall in the ice at canyon level, 25 m across and 6.5 m high, so nobody can shoot into it from above. Three ways in at ground level, and a ramp up to the southern ledge. The nest has grown through it.', [-0.6, 1.15, 0.6], [[92, 1.8, -12], [106, 2, -6]], 'Roof'],
];
const SKY = 0x14303f, coarse = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.getElementById('nav').innerHTML = LIST.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('');
document.getElementById('pieces').innerHTML = LIST.map(([id, name, text, , , lid]) => `<section id="${id}"><div class="text"><h2>${name}</h2><p>${text}</p>
<p class="files">Files: <a href="${id}/${id}.stl" download>STL</a>, <a href="${id}/${id}.glb" download>GLB</a>${lid ? `. The STL leaves out the ${lid.toLowerCase()}.` : ''}</p></div>
<div><div class="view"></div><div class="bar"><button data-do="turn" aria-pressed="${!still}">Turning</button><button data-do="stand" aria-pressed="false">Stand in it</button><button data-do="top">From above</button>${lid ? `<button data-do="lid" aria-pressed="false">${lid}</button>` : ''}<button data-do="near">Closer</button><button data-do="far">Further</button></div></div></section>`).join('');

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
function open([id, , , from, eye], section) {
  const el = section.querySelector('.view'), { glb, min, max } = window.PIECES[id];
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); el.append(r.domElement);
  r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 900), lo = new THREE.Vector3(...min), hi = new THREE.Vector3(...max), mid = lo.clone().add(hi).multiplyScalar(0.5), size = hi.clone().sub(lo).length();
  scene.add(new THREE.HemisphereLight(0xe8f8ff, 0x2a4658, 1.5));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.copy(mid).add(new THREE.Vector3(-0.45, 1, 0.35).multiplyScalar(size)); sun.target.position.copy(mid); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.15;
  Object.assign(sun.shadow.camera, { left: -size / 2, right: size / 2, top: size / 2, bottom: -size / 2, near: 1, far: size * 2 });
  const ctl = new OrbitControls(cam, r.domElement); r.domElement.style.touchAction = 'pan-y'; ctl.enablePan = false; ctl.enableZoom = coarse; ctl.autoRotateSpeed = 0.8; ctl.maxPolarAngle = Math.PI * 0.62;
  const lids = []; let inside = false, lid = false;
  const shown = () => { for (const m of lids) { m.visible = lid || inside; } r.shadowMap.needsUpdate = true; };
  const outside = (dir) => { inside = false; cam.fov = 42; cam.updateProjectionMatrix(); ctl.target.copy(mid); const narrow = Math.max(1, 1.15 / cam.aspect); cam.position.copy(mid).add(new THREE.Vector3(...dir).normalize().multiplyScalar(size * 1.0 * narrow)); ctl.update(); shown(); };
  new GLTFLoader().parse(bytes(glb), '', (g) => {
    g.scene.traverse((m) => { if (!m.isMesh) return; m.castShadow = !m.material.transparent; m.receiveShadow = true; m.material.flatShading = true; if (m.material.transparent) m.material.depthWrite = false; if (m.name.startsWith('lid')) lids.push(m); });
    scene.add(g.scene); shown();
  });
  const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  fit(); outside(from); new ResizeObserver(fit).observe(el);
  const press = (what, on) => section.querySelector(`[data-do=${what}]`)?.setAttribute('aria-pressed', on);
  const turn = (on) => { ctl.autoRotate = on; press('turn', on); }; turn(!still);
  ctl.addEventListener('start', () => turn(false));
  section.querySelector('.bar').onclick = (e) => {
    const what = e.target.dataset?.do; if (!what) return;
    if (what === 'turn') { if (inside) { press('stand', false); outside(from); } turn(!ctl.autoRotate); }
    if (what === 'lid') { lid = !lid; press('lid', lid); shown(); }
    if (what === 'top') { press('stand', false); turn(false); outside([0, 1, 0.02]); }
    if (what === 'stand') { if (inside) { press('stand', false); outside(from); return; } turn(false); press('stand', true); inside = true; cam.fov = 75; cam.updateProjectionMatrix(); // just in front of the eyes, so that dragging looks round
      const at = new THREE.Vector3(...eye[0]), to = new THREE.Vector3(...eye[1]); ctl.target.copy(at).add(to.sub(at).normalize().multiplyScalar(0.3)); cam.position.copy(at); ctl.update(); shown(); }
    if (what === 'near' || what === 'far') { if (inside) { press('stand', false); outside(from); } cam.position.sub(ctl.target).multiplyScalar(what === 'near' ? 0.75 : 1.33).add(ctl.target); ctl.update(); }
  };
  return () => { ctl.update(); r.render(scene, cam); };
}
const live = new Map(), on = new Set();
const watch = new IntersectionObserver((seen) => { for (const { target, isIntersecting } of seen) { const s = target.closest('section'); if (!isIntersecting) { on.delete(s); continue; } if (!live.has(s)) live.set(s, open(LIST.find(([id]) => id === s.id), s)); on.add(s); } }, { rootMargin: '150px' });
document.querySelectorAll('.view').forEach((v) => watch.observe(v));
(function frame() { requestAnimationFrame(frame); for (const s of on) live.get(s)(); })();
