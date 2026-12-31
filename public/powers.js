// How the jetpack, overdrive (half reload times) and speed power-ups look: on the map and on whoever has them.
// Picture only; what they do is in shared.js (flying, running) and sim.js (pickups and reloads).
import * as THREE from 'three';
import { fetchModel } from './stands.js';

const GOLD = 0xffc21f;
// A jet flame hanging down from its nozzle, given as rings of [metres down, radius, colour]; the colours blend between rings.
function flame(rings) {
  const g = new THREE.LatheGeometry(rings.map(([y, r]) => new THREE.Vector2(r, -y)), 12), c = rings.map((r) => new THREE.Color(r[2])), at = g.attributes.position;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => c[i % rings.length].toArray()).flat(), 3)); // a lathe lists its points ring by ring, one slice after another
  return g;
}
const geo = {
  // cyan out of the nozzle, turning orange half way down, round a short pale cyan core
  flame: flame([[0, 0.09, 0x19d8ff], [0.16, 0.125, 0x14c4ff], [0.36, 0.115, 0x1a9dff], [0.46, 0.1, 0xff7a12], [0.66, 0.065, 0xff7a12], [0.92, 0, 0xff4a00]]),
  core: flame([[0, 0.05, 0xd8fbff], [0.14, 0.06, 0x9af2ff], [0.4, 0, 0x37e0ff]]),
  ring: new THREE.TorusGeometry(0.78, 0.055, 8, 40).rotateX(Math.PI / 2),
  halo: new THREE.CylinderGeometry(0.8, 0.8, 0.3, 48, 1, true), rim: new THREE.TorusGeometry(0.8, 0.016, 6, 64).rotateX(Math.PI / 2),
};
const mat = {
  flame: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }), // not added light: that would turn cyan and orange white
  core: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), gold: new THREE.MeshBasicMaterial({ color: GOLD }),
};
const part = (to, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.userData.shared = true; to.add(o); return o; };

// The jetpack is a model: its file in assets/, how tall it is worn, how far behind the back its middle is, and where its
// two nozzles are. The two looks not chosen are kept for another use: agent/design/mocks/jetpack/set-aside.md.
const JET = { file: 'jetpack-turbine', tall: 0.85, back: 0.1, side: 0.27 };
let jetMetal = null; // one material for everybody's
function jetpack() {
  const { file, tall, back, side } = JET, g = new THREE.Group(), flames = [];
  fetchModel(file).then((gltf) => gltf.scene.traverse((x) => {
    if (!x.isMesh) return;
    jetMetal ??= new THREE.MeshLambertMaterial({ map: x.material.map, emissiveMap: x.material.emissiveMap, emissive: 0xffffff });
    part(g, x.geometry, jetMetal, 0, 0, back).scale.setScalar(tall);
  })).catch((e) => console.warn(`no model ${file}`, e));
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(s * side * tall, -0.48 * tall, back); g.add(f); flames.push(f);
    part(f, geo.flame, mat.flame); part(f, geo.core, mat.core);
  }
  g.userData.flames = flames;
  return g;
}

function twice() { // the "2×" that hangs over someone with overdrive
  const c = document.createElement('canvas'); c.width = 128; c.height = 80;
  const x = c.getContext('2d'); x.font = '900 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 10; x.strokeStyle = '#000'; x.strokeText('2×', 64, 42); x.fillStyle = '#ffc21f'; x.fillText('2×', 64, 42);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false }));
  s.scale.set(0.9, 0.56, 1); s.userData.shared = true;
  return s;
}

// The band of alien runes that turns round whoever has overdrive. One picture, made once and shared by everyone.
let runes = null;
function runeBand() {
  if (runes) return runes;
  const N = 14, W = 2048, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  x.fillStyle = 'rgba(255,150,20,0.16)'; x.fillRect(0, 0, W, H); // a faint band behind them, so it reads as one ring
  // strokes on a grid 2 wide and 4 high; a lone point is a dot
  const signs = [
    [[0, 0, 0, 4], [0, 1, 2, 0], [0, 3, 2, 4], [2, 2]], [[1, 0, 1, 4], [0, 1, 1, 2, 2, 1], [0, 4, 2, 4]], [[0, 0, 2, 0, 0, 4, 2, 4], [2, 2]],
    [[1, 0, 2, 2, 1, 4, 0, 2, 1, 0], [1, 2]], [[0, 0, 0, 2, 2, 2, 2, 4], [2, 0], [0, 4]], [[0, 4, 1, 0, 2, 4], [1, 2, 1, 4]], [[2, 0, 0, 1, 2, 2, 0, 3, 2, 4]],
  ];
  for (let i = 0; i < N; i++) {
    const left = (i + 0.5) * W / N - 26, path = () => {
      for (const p of signs[(i * 3) % 7]) {
        x.beginPath(); x.moveTo(left + p[0] * 26, 22 + p[1] * 21);
        for (let j = p.length > 2 ? 2 : 0; j < p.length; j += 2) x.lineTo(left + p[j] * 26, 22 + p[j + 1] * 21);
        x.stroke();
      }
    };
    x.shadowColor = '#ff8a10'; x.shadowBlur = 18; x.lineWidth = 13; x.strokeStyle = '#ff9a1c'; path();
    x.shadowBlur = 0; x.lineWidth = 5; x.strokeStyle = '#fff0b8'; path();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return runes = new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
}

// Put on a fighter what they have. Call every frame; low is 0 standing to 1 crouched, t in ms.
export function wear(fighter, jet, thrust, haste, low, t) {
  const u = fighter.userData;
  if (jet && !u.pack) { u.pack = jetpack(); fighter.add(u.pack); }
  if (u.pack) {
    u.pack.visible = jet; u.pack.position.set(0, 1.22 - 0.55 * low, 0.3 - 0.25 * low);
    u.pack.userData.flames.forEach((f, i) => { f.visible = thrust; f.scale.y = 0.85 + Math.sin(t / 23 + i * 2) * 0.2 + Math.random() * 0.25; });
  }
  if (haste && !u.boost) {
    const g = u.boost = new THREE.Group(); fighter.add(g);
    g.userData = { halo: part(g, geo.halo, runeBand()), rims: [part(g, geo.rim, mat.gold), part(g, geo.rim, mat.gold)], sign: twice() };
    g.add(g.userData.sign);
  }
  if (u.boost) {
    const b = u.boost.userData, y = 0.95 - 0.4 * low + Math.sin(t / 450) * 0.04; u.boost.visible = haste; // round the hips, clear of head and chest
    b.halo.position.y = y; b.halo.rotation.y = (t / 1100) % (Math.PI * 2);
    b.rims.forEach((r, i) => { r.position.y = y + (i ? 0.17 : -0.17); });
    b.sign.position.y = 2.95 - 0.8 * low + Math.sin(t / 200) * 0.06;
  }
}

function chevrons() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 80;
  const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  for (const [w, colour] of [[26, '#000'], [14, '#ff3d9a']]) {
    x.lineWidth = w; x.strokeStyle = colour;
    for (const at of [30, 68]) { x.beginPath(); x.moveTo(at, 16); x.lineTo(at + 28, 40); x.lineTo(at, 64); x.stroke(); }
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false }));
  s.userData.shared = true;
  return s;
}

// Sparks off the feet of whoever has the speed power-up. They are left in the world, so they mark the way the
// runner went; they rise a little and fade. Standing still makes none. Add `points` to the scene once, call
// step() for every fighter and update() once a frame.
const SPARKS = 900, LIFE = 0.9, EVERY = 0.16; // how many at most, seconds each lasts, metres run between two
export function footTrail() {
  const at = new Float32Array(SPARKS * 3), shade = new Float32Array(SPARKS * 3), vel = new Float32Array(SPARKS * 3), age = new Float32Array(SPARKS).fill(LIFE);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(at, 3)); shape.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const points = new THREE.Points(shape, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  points.frustumCulled = false;
  const pink = new THREE.Color(0xff3d9a), white = new THREE.Color(0xffd0e8), seen = new Map();
  let next = 0;
  return {
    points,
    step(who, on, p, dt) {
      let s = seen.get(who); if (!s) seen.set(who, s = { x: p.x, y: p.y, z: p.z, due: 0 });
      const dx = p.x - s.x, dy = p.y - s.y, dz = p.z - s.z, run = Math.hypot(dx, dz);
      s.x = p.x; s.y = p.y; s.z = p.z;
      if (!on || run > 8 || run < 2 * dt) return; // a jump this long is a respawn
      for (s.due += run; s.due >= EVERY; s.due -= EVERY) {
        const back = Math.random(), i = next++ % SPARKS, k = i * 3;
        at.set([p.x - dx * back + (Math.random() - 0.5) * 0.5, p.y - dy * back + 0.1 + Math.random() * 0.2, p.z - dz * back + (Math.random() - 0.5) * 0.5], k);
        vel.set([(Math.random() - 0.5) * 1.2, 0.3 + Math.random() * 1.1, (Math.random() - 0.5) * 1.2], k);
        age[i] = 0;
      }
    },
    update(dt) {
      for (let i = 0; i < SPARKS; i++) {
        const k = i * 3, left = Math.max(0, 1 - (age[i] += dt) / LIFE), c = i % 4 ? pink : white;
        shade[k] = c.r * left; shade[k + 1] = c.g * left; shade[k + 2] = c.b * left; // added light, so black is gone
        if (left) for (let j = 0; j < 3; j++) at[k + j] += vel[k + j] * dt;
      }
      shape.attributes.position.needsUpdate = shape.attributes.color.needsUpdate = true;
    },
  };
}

// What lies on the map.
export function pickup(power) {
  const g = new THREE.Group();
  if (power === 'speed') { const sign = chevrons(); sign.scale.set(1.5, 0.95, 1); g.add(sign); return g; }
  if (power === 'jetpack') { const p = jetpack(); p.scale.setScalar(1.4); p.position.z = -1.4 * JET.back; p.userData.flames.forEach((f) => { f.visible = false; }); g.add(p); return g; }
  for (const [y, s] of [[0.28, 0.6], [-0.28, 0.6]]) part(g, geo.ring, mat.gold, 0, y, 0).scale.setScalar(s);
  const sign = twice(); sign.scale.set(1.1, 0.7, 1); g.add(sign);
  return g;
}
