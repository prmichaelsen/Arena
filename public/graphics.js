// The graphics techniques that can be turned off in Settings, and what puts them on a level.
import * as THREE from 'three';
import { worn, bumps } from './worn.js';
import { contact } from './contact.js';

// key, name in Settings, whether it is on by itself
export const TECHNIQUES = [
  ['film', 'Film colours', true], ['worn', 'Worn surfaces', true], ['gloss', 'Shine', true], ['relief', 'Bumps', true], ['rims', 'Shade round things', true],
  ['sky', 'Sky in the floors', true], ['soft', 'Soft shadows', true], ['leaves', 'Light through leaves', true], ['dust', 'Dust', true], ['beams', 'Headlight beams', true], ['rush', 'Blur at speed', true],
];
const store = () => { try { return localStorage; } catch { return null; } };
export const use = Object.fromEntries(TECHNIQUES.map(([k, , by]) => [k, (store()?.getItem(`arena-gfx-${k}`) ?? (by ? '1' : '0')) === '1']));
export const phone = () => matchMedia('(pointer: coarse)').matches;

const LEAF = `
  #ifdef LEAF_LIGHT
    { float through = saturate(0.5 - 0.5 * dot(geometryViewDir, directionalLights[0].direction));
      reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb * vec3(1.1, 1.35, 0.5)) * (0.35 + 3.0 * through * through * through); }
  #endif
  #ifdef ICE_LIGHT
    { vec3 way = directionalLights[0].direction; float at = dot(geometryNormal, way), through = saturate(0.5 - 0.5 * dot(geometryViewDir, way)), edge = 1.0 - saturate(dot(geometryNormal, geometryViewDir));
      float round_ = saturate((at + 0.7) / 1.7); // the light comes round to the sides the sun does not reach
      reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb * vec3(0.3, 0.85, 1.15)) * (0.75 * (round_ * round_ - saturate(at) * saturate(at)) + 0.3 * through * through + 0.6 * edge * edge * edge); }
  #endif`;
const GLOSS = `
  #ifdef GLOSS
    specularStrength = clamp(sampledDiffuseColor.g * 8.0 - 0.55, 0.25, 3.4);
  #endif`;
// Adds the lines above to a material's shader, once, whatever else has been added to it. They do nothing until their word is defined.
function teach(m) {
  if (m.userData.taught) return; m.userData.taught = true;
  const own = m.onBeforeCompile, key = m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? own.toString() : m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { own.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', `#include <specularmap_fragment>${GLOSS}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${LEAF}`); };
  m.customProgramCacheKey = () => `${key} taught`;
}
const define = (m, word, on) => { m.defines ??= {}; if (on) m.defines[word] = ''; else delete m.defines[word]; };

let cube = null; // the sky, as the floors mirror it
function skyCube(renderer, scene, space) {
  const t = new THREE.WebGLCubeRenderTarget(128, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }), c = new THREE.CubeCamera(1, 1000, t), own = new THREE.Scene(), at = space.position.clone();
  const stars = space.children.filter((x) => x.isPoints && x.visible); for (const x of stars) x.visible = false; // a star would be a square a metre wide
  space.position.set(0, 0, 0); own.add(space); c.update(renderer, own); scene.add(space); space.position.copy(at); for (const x of stars) x.visible = true; cube?.dispose(); cube = t; return t.texture;
}

// Puts what is turned on onto the fixed parts of a level, and takes the rest off. Call it again after a change.
export function dress(world, level, { renderer, scene, space }) {
  const small = phone(), seen = new Set(), sky = use.sky && space.visible ? skyCube(renderer, scene, space) : null; let waiting = false;
  world.traverse((x) => { for (const m of [x.material].flat()) {
    if (!m || seen.has(m) || !(m.isMeshPhongMaterial || m.isMeshLambertMaterial)) continue; seen.add(m);
    const from = m.userData.own ??= { map: m.map }, named = from.map?.userData.picture, ready = named && from.map.image?.complete && from.map.image.naturalWidth; if (named && !ready) waiting = true;
    if (!named && !m.alphaTest && !m.userData.icy) continue;
    teach(m);
    if (ready) { m.map = use.worn ? worn(from.map, small) : from.map; m.normalMap = use.relief ? bumps(from.map, small) : null; }
    define(m, 'GLOSS', use.gloss && named && m.isMeshPhongMaterial); define(m, 'LEAF_LIGHT', use.leaves && m.alphaTest > 0); define(m, 'ICE_LIGHT', use.leaves && m.userData.icy);
    if (m.isMeshPhongMaterial) Object.assign(m, { envMap: sky, combine: THREE.AddOperation, reflectivity: 0.5 });
    m.needsUpdate = true;
  } });
  let rims = world.userData.rims; if (use.rims && !rims) world.add(rims = world.userData.rims = contact(level.boxes)); if (rims) rims.visible = use.rims;
  if (waiting) setTimeout(() => world.parent && dress(world, level, { renderer, scene, space }), 250);
}

// The rows in Settings. set(key, on) puts a change on the screen; it is remembered on this device.
export function rows(box, set) {
  box.replaceChildren(...TECHNIQUES.map(([key, name, , hint]) => {
    const row = document.createElement('label'), text = document.createElement('span'), tick = document.createElement('input');
    tick.type = 'checkbox'; tick.checked = use[key]; tick.dataset.gfx = key; text.textContent = name;
    if (hint) { const small = document.createElement('small'); small.textContent = `(${hint})`; text.append(' ', small); }
    tick.onchange = () => { try { localStorage.setItem(`arena-gfx-${key}`, +tick.checked); } catch { /* kept until the page is closed */ } set(key, tick.checked); };
    row.append(text, ' ', tick); return row;
  }));
}
