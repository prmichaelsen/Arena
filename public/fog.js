// Thick fog, for a level that has `fog` (shared.js): nobody can be seen from `far` metres on, whichever way the camera points.
// three.js measures fog straight ahead of the camera, which would show people twice as far off at the edges of the picture, so
// here it is measured to each point itself. It does that only for a fog that ends within THICK metres: other levels' stays as it is.
import * as THREE from 'three';
import { THICK } from './shared.js';

const C = THREE.ShaderChunk;
if (!C.fog_vertex.includes('vFogAt')) {
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogAt;');
  C.fog_vertex = C.fog_vertex.replace('vFogDepth =', 'vFogAt = mvPosition.xyz; vFogDepth =');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogAt;');
  // things drawn by adding light fade away; mixing them with the fog's colour would make them brighter than the fog
  C.fog_fragment = `#ifdef USE_FOG
    float veil = fogFar < ${THICK}.0 ? smoothstep(fogNear, fogFar, length(vFogAt)) : smoothstep(fogNear, fogFar, vFogDepth);
    #ifdef ADDS_LIGHT
      if (fogFar < ${THICK}.0) gl_FragColor.a *= 1.0 - veil; else
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, veil);
  #endif`;
}

export const ends = { value: new THREE.Vector2(1e6, 2e6) }; // where the fog begins and ends, for the shaders below
// Shots, trails and flames have shaders of their own, which know nothing of fog. This teaches each of them, once.
function teach(m) {
  if (m.userData.veiled) return; m.userData.veiled = true;
  if (m.isShaderMaterial) {
    if (!m.transparent) return;
    const last = (s, add) => { const i = s.lastIndexOf('}'); return s.slice(0, i) + add + s.slice(i); };
    m.uniforms.veilEnds = ends;
    m.vertexShader = 'varying vec3 vVeil;\n' + last(m.vertexShader, ' vVeil = vec3(gl_Position.x / projectionMatrix[0][0], gl_Position.y / projectionMatrix[1][1], gl_Position.w); ');
    m.fragmentShader = 'varying vec3 vVeil; uniform vec2 veilEnds;\n' + last(m.fragmentShader, ' gl_FragColor.a *= 1.0 - smoothstep(veilEnds.x, veilEnds.y, length(vVeil)); ');
  } else if (m.fog && m.blending === THREE.AdditiveBlending) m.defines = { ...m.defines, ADDS_LIGHT: '' };
  else return;
  m.needsUpdate = true;
}

// Sets the scene's fog. `fog` is the level's own, or null for the usual one, from `near` to `far`. `open`: the view from
// above, before joining and on the big screen, which looks through a thin mist, or it would show nothing at all.
export function setFog(scene, fog, thick, open, near, far) {
  if (fog) { near = thick && open ? 50 : fog.near; far = thick && open ? 260 : fog.far; }
  Object.assign(scene.fog, { near, far }); ends.value.set(...(thick && !open ? [near, far] : [1e6, 2e6]));
}
// Call before drawing a frame in thick fog: new shots and flames turn up all the time.
export function veil(scene, except) {
  for (const x of scene.children) if (x !== except && x.visible) x.traverse((o) => { if (o.material) for (const m of [o.material].flat()) teach(m); });
}
