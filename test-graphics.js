// @scry.entry
// id: code.arena-test-graphics~6a5d0547
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:graphics", "graphics", "topic:testing", "testing"]
// summary: >
//   Test of ArenaCraft's graphics techniques (public/graphics.js and what it uses): each can be turned off, by itself or all at once, and leaves nothing behind, no two materials end
//   up with one shader, the shade round things lies on floors only, film colours do not darken the dark, and dust comes only from wheels on the ground.
//   Also: test-graphics.js, contact shade, film colours, dust, headlight beams, switch in Settings.
// rationale: >
//   Most of these are lines added to shaders, which fail without a word in a browser nobody is looking at.
// applies: >
//   changing public/graphics.js, contact.js, film.js, dust.js, headlights.js or soft.js, updating three.js, adding a level
// seeded_questions:
//   - "Why does test-graphics.js fail?"
//   - "arena graphics settings test"
// @scry.entry.end
// `node test-graphics.js`, 1 s.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import orbit from './level.js';
import * as S from './public/shared.js';
import * as VH from './public/vehicles.js';
import { rims } from './public/contact.js';
import { film } from './public/film.js';
import { dust } from './public/dust.js';
import { soften } from './public/soft.js';
import { clouds } from './public/worn.js';
globalThis.matchMedia = () => ({ matches: false });
const gfx = await import('./public/graphics.js');

// ---------- the shade round things ----------
for (const own of [orbit, ...orbit.levels]) {
  const level = { ...orbit, ...own }, all = rims(level.boxes), floors = new Set(level.boxes.map((b) => Math.round((b.max[1] + 0.012) * 1000)));
  assert.ok(all.length / 12 < 40000, `${level.id}: ${all.length / 12} triangles of shade`);
  for (let i = 0; i < all.length; i += 12) {
    const [a, b, c] = [0, 4, 8].map((k) => all.slice(i + k, i + k + 4));
    assert.ok(a[1] === b[1] && a[1] === c[1] && floors.has(Math.round(a[1] * 1000)), `${level.id}: it lies flat on a floor`);
    assert.ok((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) < 1e-6, 'and faces up');
    for (const p of [a, b, c]) assert.ok(p[3] >= 0 && p[3] <= 0.62);
  }
}
{ // a crate in the middle of a floor: a rim all round it. One at the floor's edge: nothing over the edge
  const floor = { min: [-10, -1, -10], max: [10, 0, 10] }, at = (x) => ({ min: [x - 1, 0, -1], max: [x + 1, 2, 1] }), far = (list, k, f) => { let m = -f * Infinity; for (let i = k; i < list.length; i += 4) m = f > 0 ? Math.max(m, list[i]) : Math.min(m, list[i]); return m; };
  const mid = rims([floor, at(0)]), edge = rims([floor, at(8.8)]);
  assert.ok(far(mid, 0, 1) > 1.8 && far(mid, 0, 1) < 2.2 && Math.abs(far(mid, 0, 1) + far(mid, 0, -1)) < 1e-9 && Math.abs(far(mid, 2, 1) + far(mid, 2, -1)) < 1e-9); assert.ok(far(edge, 0, 1) <= 10);
  assert.equal(rims([floor, { min: [-1, 3, -1], max: [1, 5, 1] }]).length, 0, 'none under what hangs in the air');
}

// ---------- materials ----------
{
  const pic = (name) => Object.assign(new THREE.Texture(), { userData: { picture: name } }); // not loaded: the clean picture stays
  const shader = (m) => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.phong.vertexShader, fragmentShader: m.isMeshPhongMaterial ? THREE.ShaderLib.phong.fragmentShader : THREE.ShaderLib.lambert.fragmentShader }; m.onBeforeCompile(s); return s.fragmentShader; };
  const a = new THREE.MeshPhongMaterial({ map: pic('deck') }), b = new THREE.MeshPhongMaterial({ map: pic('panel') }), leaf = new THREE.MeshLambertMaterial({ alphaTest: 0.4 }), ice = new THREE.MeshLambertMaterial(), plain = new THREE.MeshLambertMaterial();
  a.onBeforeCompile = (s) => { s.fragmentShader += '// one'; }; b.onBeforeCompile = (s) => { s.fragmentShader += '// two'; }; ice.userData.icy = true;
  const world = new THREE.Group(); for (const m of [a, b, leaf, ice, plain]) world.add(new THREE.Mesh(new THREE.BufferGeometry(), m));
  gfx.dress(world, { boxes: [] }); gfx.dress(world, { boxes: [] });
  assert.ok('GLOSS' in a.defines && 'LEAF_LIGHT' in leaf.defines && 'ICE_LIGHT' in ice.defines && !('GLOSS' in leaf.defines) && !plain.userData.taught);
  assert.notEqual(a.customProgramCacheKey(), b.customProgramCacheKey(), 'two materials with lines of their own keep a shader each');
  for (const m of [a, b]) { const s = shader(m); assert.equal(s.split('#ifdef GLOSS').length, 2, 'the lines are in it, once'); assert.ok(s.endsWith(m === a ? '// one' : '// two')); }
  assert.match(THREE.ShaderChunk.map_fragment, /vec4 sampledDiffuseColor/); assert.match(THREE.ShaderChunk.lights_fragment_begin, /vec3 geometryViewDir/); // the names the lines use
  for (const k of Object.keys(gfx.use)) gfx.use[k] = false; gfx.dress(world, { boxes: [] });
  for (const m of [a, b, leaf, ice]) assert.deepEqual(Object.keys(m.defines), []); assert.equal(world.userData.rims.visible, false);
}

// ---------- the switch for all of them ----------
{
  for (const k of Object.keys(gfx.use)) gfx.choose(k, true); gfx.choose('dust', false);
  gfx.choose('all', false); assert.ok(!gfx.allOn() && Object.values(gfx.use).every((on) => !on), 'all off');
  gfx.choose('film', false); assert.ok(!gfx.use.film); gfx.choose('film', true); assert.ok(!gfx.use.film, 'one switch does not bring its effect back while all are off');
  gfx.choose('all', true); assert.deepEqual(Object.keys(gfx.use).filter((k) => !gfx.use[k]), ['dust'], 'what was off by itself before stays off');
}

// ---------- film colours ----------
{
  const pass = new OutputPass(), was = pass.material.fragmentShader, set = film(pass); set(true); const on = pass.material.fragmentShader; set(false); const off = pass.material.fragmentShader;
  assert.ok(on.includes('sqrt(r)') && !on.includes('= sRGBTransferOETF(') && on.includes('max( texture2D')); assert.ok(off.includes('= sRGBTransferOETF(') && off.includes('max( texture2D') && off !== was);
  const [r, q, e] = [0.585122, 0.78314, 0.368263]; for (const n of ['0.585122', '0.783140', '0.368263']) assert.ok(on.includes(n));
  for (let x = 0; x <= 1; x += 0.001) { const s = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055; assert.ok(Math.abs(r * x ** 0.5 + q * x ** 0.25 - e * x ** 0.125 - s) < (x < 0.002 ? 0.03 : 0.004), 'the roots stand for the step to the screen'); }
}

// ---------- soft edges ----------
{
  { const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, vsm = chunk.slice(chunk.indexOf('SHADOWMAP_TYPE_VSM'), chunk.indexOf('#else', chunk.indexOf('SHADOWMAP_TYPE_VSM'))); assert.ok(vsm.includes('float gap') && !vsm.includes('textureLod'), 'the short way of looking a shadow up is in: three.js has changed, see soft.js'); }
  const sun = new THREE.DirectionalLight(), renderer = { shadowMap: { type: THREE.PCFShadowMap } }; soften(renderer, sun, true); assert.equal(renderer.shadowMap.type, THREE.PCFShadowMap, 'a level without shadows is left alone');
  sun.castShadow = true; soften(renderer, sun, true); assert.equal(renderer.shadowMap.type, THREE.VSMShadowMap); assert.ok(renderer.shadowMap.needsUpdate); soften(renderer, sun, false); assert.equal(renderer.shadowMap.type, THREE.PCFShadowMap);
}

// ---------- dust ----------
{
  S.setLevel({ ...orbit, ...orbit.levels.find((l) => l.id === 'sandbox') }); const c = { id: 1, kind: 'buggy', p: [0, 0, 56], v: [20, 0, 0], yaw: 0 };
  assert.equal(VH.trailing(c).length, 2); for (const p of VH.trailing(c)) assert.ok(Math.abs(p[1]) < 0.05, 'on the floor'); assert.equal(VH.trailing({ ...c, p: [0, 4, 56] }).length, 0, 'none from the air');
  const scene = new THREE.Scene(), d = dust(scene, false); d.mesh.onBeforeRender(); const red = new THREE.Color(1, 0, 0); let t = 1; d.frame([{ ...c, v: [1, 0, 0] }], VH.trailing, 0.02, t, red, 800); assert.ok(!d.mesh.visible, 'none when it crawls');
  for (let i = 0; i < 60; i++) d.frame([c], VH.trailing, 0.02, t += 0.02, red, 800); assert.ok(d.mesh.visible); for (let i = 0; i < 80; i++) d.frame([], VH.trailing, 0.02, t += 0.02, red, 800); assert.ok(!d.mesh.visible, 'and not drawn at all once it has settled');
}
{ const v = clouds(64, [5, 11]); let sum = 0; for (const x of v) { assert.ok(x >= 0 && x <= 255); sum += x; } assert.ok(Math.abs(sum / v.length - 128) < 6, 'stains make a picture neither lighter nor darker'); }
console.log('graphics: ok');
