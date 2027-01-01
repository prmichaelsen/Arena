// @scry.entry
// id: code.arena-level-shadows~858a4ef6
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:shadows", "shadows", "topic:graphics", "graphics", "topic:frame-rate", "frame-rate"]
// summary: >
//   The shadows a level of ArenaCraft throws on itself: one picture from the sun's side, drawn when the level is built and kept. Says which levels have them
//   and how bright sky and sun are there, and keeps the switch in Settings that turns them off. Also: shade.js, turn shadows off, arena-shadows, set-shadows, shadow map, PCFShadowMap, soft shadows, static shadows, sun light, air light, no shadow under a player.
// rationale: >
//   Shadows drawn again for every frame would mean drawing the whole level twice.
// applies: >
//   changing how light or shadow falls on a level, adding a level, adding something that should throw a shadow, looking for lost frame rate
// seeded_questions:
//   - "Why do players in ArenaCraft throw no shadow?"
//   - "Which ArenaCraft levels have shadows?"
//   - "arena shadow map resolution phone"
//   - "How does the Shadows switch in ArenaCraft's Settings work?"
// @scry.entry.end
// The shadows a level throws on itself. The sun and the level stand still, so they are drawn once, when the level is built or a
// part of its picture arrives, and after that only looked up. People, vehicles, crates and cranes throw none: they move, and the
// whole level would have to be drawn a second time for every frame. People do not darken in a shadow either, so nobody is hidden by one.
import * as THREE from 'three';

const SIDE = 4096, SIDE_PHONE = 2048; // of the picture of the shadows, in pixels
// three.js looks each point up five times, for a softer edge. Once is enough at this size, as the graphics card blends the four pixels around it by itself.
const CHUNK = 'shadowmap_pars_fragment', FIVE = /shadow = \([^;]*?vogelDiskSample[^;]*\) \* 0\.2;/;
THREE.ShaderChunk[CHUNK] = THREE.ShaderChunk[CHUNK].replace(FIVE, 'shadow = texture( shadowMap, vec3( shadowCoord.xy, shadowCoord.z ) );');
const AIR = 1.7, SUN = 2.15; // the light from the sky and from the sun on these levels: what lies in the sun is as bright as with the 2.2 and 1.6 of the others, and a shadow is darker

// Which levels have them. Not one in thick fog, where nothing has a sunny side, nor one with sloped ground, which has its own worked
// out for every point (land.js), nor one with a roof, where all of it would be dark.
export const shaded = (level) => !level.murk && !level.ground && !level.boxes.some((b) => b.roof);

// The switch in Settings, kept on this device. Without them the light is that of the levels that have none.
const KEY = 'arena-shadows';
export const wanted = () => globalThis.localStorage?.getItem(KEY) !== '0';

const solid = (x) => x.isMesh && !x.material.transparent && (x.material.isMeshLambertMaterial || x.material.isMeshPhongMaterial);

// Where the sun's own view has to stand to see all of `bounds`: the middle, and half its size to the side, up and ahead.
export function frame({ min, max }, way) {
  const view = new THREE.Matrix4().lookAt(way, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).invert(), box = new THREE.Box3(), p = new THREE.Vector3();
  for (let i = 0; i < 8; i++) box.expandByPoint(p.set(...[0, 1, 2].map((a) => (i >> a & 1 ? max : min)[a])).applyMatrix4(view));
  return { middle: box.getCenter(new THREE.Vector3()).applyMatrix4(view.invert()), half: box.getSize(new THREE.Vector3()).multiplyScalar(0.5) };
}

// `air`: the light from the sky. `sun`: the DirectionalLight, which shines from where it stands towards the middle of the level. Call it with the level's fixed parts in `world` and nothing else yet.
// What comes back turns them on and off while the level is on screen, and remembers it for the next level and the next visit.
export function shade(renderer, sun, air, world, level, phone = matchMedia('(pointer: coarse)').matches) {
  const on = shaded(level), { shadow, target } = sun;
  target.position.set(0, 0, 0); target.updateMatrixWorld();
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const keep = (yes) => globalThis.localStorage?.setItem(KEY, +yes);
  sun.castShadow = false; if (!on) return keep;
  const plain = [air.intensity, sun.intensity], turn = (yes) => {
    [air.intensity, sun.intensity] = yes ? [AIR, SUN] : plain; sun.castShadow = yes;
    if (yes) renderer.shadowMap.needsUpdate = true; else { shadow.map?.dispose(); shadow.map = null; } // the picture takes up to 64 MB of the graphics card
  };
  const way = sun.position.clone().normalize(), { middle, half } = frame(level.bounds, way), side = Math.min(phone ? SIDE_PHONE : SIDE, renderer.capabilities.maxTextureSize), c = shadow.camera;
  const over = 60; // towers outside the level's limits throw theirs into it
  target.position.copy(middle); target.updateMatrixWorld(); sun.position.copy(middle).addScaledVector(way, half.z + over);
  Object.assign(c, { left: -half.x, right: half.x, bottom: -half.y, top: half.y, near: 0.5, far: half.z * 2 + over }); c.updateProjectionMatrix();
  if (shadow.mapSize.x !== side) { shadow.map?.dispose(); shadow.map = null; shadow.mapSize.set(side, side); }
  shadow.bias = -0.0004; shadow.normalBias = 0.03;
  const mark = (o) => o.traverse((x) => { if (solid(x)) x.castShadow = x.receiveShadow = true; });
  mark(world); turn(wanted());
  world.addEventListener('childadded', ({ child }) => { if (child.isLOD) { mark(child); renderer.shadowMap.needsUpdate = true; } }); // the models of swoop.js, which arrive later
  return (yes) => { keep(yes); turn(yes); };
}
