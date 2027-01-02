// @scry.entry
// id: code.arena-graphics-settings~f22706e4
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:graphics", "graphics", "topic:settings", "settings", "shader"]
// summary: >
//   The graphics techniques of ArenaCraft that a player can turn off in Settings, one by one or all at once (the G key), and what puts them on a level: the list with names, the switches, and the lines
//   added to the shaders for shiny metal and for light that comes through ice and leaves. Also: TECHNIQUES, dress, arena-gfx-, Graphics section, turn off effects,
//   choose, allOn, all effects off, compare with and without, specular from the picture, roughness, subsurface scattering, translucent leaves, glowing snow, frame rate.
// rationale: >
//   One list, so that every technique has a switch and a new one cannot be added without.
// applies: >
//   adding a visual effect to ArenaCraft, making an effect a setting, giving a material light that comes through
// seeded_questions:
//   - "How do I add a graphics setting to ArenaCraft?"
//   - "Where are ArenaCraft's visual effects turned on and off?"
//   - "How do I turn all of ArenaCraft's graphics effects off at once?"
//   - "arena graphics toggle localStorage arena-gfx"
// depends_on: ["design.arena-render-techniques~fcae8086"]
// @scry.entry.end
// The graphics techniques that can be turned off in Settings, and what puts them on a level.
import * as THREE from 'three';
import { worn } from './worn.js';
import { contact } from './contact.js';
import { local } from './local.js';

// key, name in Settings, whether it is on by itself, a word more about it
export const TECHNIQUES = [
  ['film', 'Film colours', true], ['worn', 'Worn surfaces', true, 'stains and grit'], ['gloss', 'Shiny metal', true], ['rims', 'Shade round things', true],
  ['soft', 'Soft shadow edges', true], ['leaves', 'Light through ice and leaves', true], ['dust', 'Dust from vehicles', true], ['beams', 'Headlight beams', true],
];
const kept = (k, by) => (local.getItem(`arena-gfx-${k}`) ?? (by ? '1' : '0')) === '1', names = TECHNIQUES.map(([k]) => k);
const asked = Object.fromEntries(TECHNIQUES.map(([k, , by]) => [k, kept(k, by)])); // what each switch says
let all = kept('all', true); // the switch for all of them: off, none is drawn, and each switch keeps what it says
export const use = {}; // what is drawn
const broken = new Map(); // what does not work in this browser, and why: off until the page is loaded again, whatever its switch says
let held = false; // Performance mode draws none of them, and every switch keeps what it says
const settle = () => { for (const k of names) use[k] = all && !held && asked[k] && !broken.has(k); }; settle();
export const hold = (on) => { held = on; settle(); };
// Something failed: it is turned off, and everything else goes on. True when that was news.
export function fails(key, e) {
  if (broken.has(key)) return false;
  broken.set(key, String(e?.message ?? e)); settle(); console.error(`${key} does not work here, so it is off:`, e); return true;
}
// What f() gives, or `or` when it throws, and then it is not called again.
export function guarded(key, f, or) { if (broken.has(key)) return or; try { return f(); } catch (e) { fails(key, e); return or; } }
export const bare = () => { for (const k of names) broken.set(k, 'started without effects'); settle(); }; // for keep.plain, see safe-start.js
export const allFail = (e) => names.filter((k) => fails(k, e)); // the ones that were not off yet
// Which of them had a hand in a shader, by words that only they put in it.
const MARKS = { film: /0\.585122/, gloss: /#define GLOSS\b/, leaves: /#define (LEAF|ICE)_LIGHT\b/, soft: /#define SHADOWMAP_TYPE_VSM\b|VSM_SAMPLES/, dust: /attribute vec4 go, spot/, beams: /varying vec3 n, e, way/ };
export function suspects(source) {
  const all = names.filter((k) => use[k] && MARKS[k]?.test(source)), own = all.filter((k) => k !== 'soft'); // soft shadows are in every lit surface, so they are the last to be blamed
  return own.length ? own : all;
}
// One part of a level: when it cannot be drawn, the level goes without it.
export const piece = (what, f, or) => { try { return f(); } catch (e) { console.error(`${what} not drawn:`, e); return or; } };
export const allOn = () => all;
// Sets one switch, or with 'all' the one for all of them. It is remembered on this device.
export function choose(key, on) {
  if (key === 'all') all = on; else asked[key] = on;
  local.setItem(`arena-gfx-${key}`, +on);
  settle();
}
export const phone = () => matchMedia('(pointer: coarse)').matches;

const LEAF = `
  #ifdef LEAF_LIGHT
    { float through = saturate(0.5 - 0.5 * dot(geometryViewDir, directionalLights[0].direction));
      reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb * vec3(1.1, 1.35, 0.5)) * (0.35 + 3.0 * through * through * through); }
  #endif
  #ifdef ICE_LIGHT
    { vec3 way = directionalLights[0].direction; float at = dot(geometryNormal, way), through = saturate(0.5 - 0.5 * dot(geometryViewDir, way)), edge = 1.0 - saturate(dot(geometryNormal, geometryViewDir));
      float bent = saturate((at + 0.7) / 1.7); // the light comes round to the sides the sun does not reach
      reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb * vec3(0.3, 0.85, 1.15)) * (0.75 * (bent * bent - saturate(at) * saturate(at)) + 0.3 * through * through + 0.6 * edge * edge * edge); }
  #endif`;
const GLOSS = `
  #ifdef GLOSS
    specularStrength = clamp(sampledDiffuseColor.g * 5.0 - 0.5, 0.2, 1.5);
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

// Puts what is turned on onto the fixed parts of a level, and takes the rest off. Call it again after a change.
export function dress(world, level) {
  const small = phone(), seen = new Set(); let waiting = false;
  world.traverse((x) => { for (const m of [x.material].flat()) {
    if (!m || seen.has(m) || !(m.isMeshPhongMaterial || m.isMeshLambertMaterial)) continue; seen.add(m);
    const from = m.userData.own ??= { map: m.map }, named = from.map?.userData.picture, ready = named && from.map.image?.complete && from.map.image.naturalWidth; if (named && !ready) waiting = true;
    if (!named && !m.alphaTest && !m.userData.icy) continue;
    teach(m);
    if (ready) m.map = use.worn ? guarded('worn', () => worn(from.map, small), from.map) : from.map;
    define(m, 'GLOSS', use.gloss && named && m.isMeshPhongMaterial); define(m, 'LEAF_LIGHT', use.leaves && m.alphaTest > 0); define(m, 'ICE_LIGHT', use.leaves && m.userData.icy);
    m.needsUpdate = true;
  } });
  let rims = world.userData.rims; if (use.rims && !rims && (rims = guarded('rims', () => contact(level.boxes)))) world.add(world.userData.rims = rims); if (rims) rims.visible = use.rims;
  if (waiting) setTimeout(() => world.parent && guarded('level surfaces', () => dress(world, level)), 250);
}

// The rows in Settings, the one for all of them first. set(key, on) puts a change on the screen. What comes back shows the switches as they are now.
export function rows(box, set) {
  const row = (key, name, hint, kind) => {
    const row = document.createElement('label'), text = document.createElement('span'), tick = document.createElement('input');
    tick.type = 'checkbox'; tick.dataset.gfx = key; text.textContent = name;
    if (hint) { const small = document.createElement('small'); small.textContent = `(${hint})`; if (kind) small.className = kind; text.append(' ', small); }
    tick.onchange = () => set(key, tick.checked);
    row.append(text, ' ', tick); return row;
  };
  box.replaceChildren(row('all', 'All effects below', 'G', 'mouse'), ...TECHNIQUES.map(([key, name, , hint]) => row(key, name, hint)));
  const show = () => { for (const tick of box.querySelectorAll('[data-gfx]')) { const k = tick.dataset.gfx; tick.checked = k === 'all' ? all : asked[k] && !broken.has(k); tick.disabled = held || k !== 'all' && (!all || broken.has(k)); tick.closest('label').classList.toggle('broken', broken.has(k)); } };
  show(); return show;
}
