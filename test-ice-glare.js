// @scry.entry
// id: code.arena-ice-glare-test~07112c9f
// kind: code
// status: active
// weight: 0.3
// tags: ["topic:arena", "arena", "ice-level", "topic:glare", "glare", "topic:testing", "testing"]
// summary: >
//   Checks that the light on ArenaCraft's ice keeps its ceiling: that it is in the shader after every light and before the fog, that it lies where the glow has
//   hardly begun, and that what is brighter still comes out brighter. Also: test-ice-glare.js, snow blown out, white bridge, bloom, MOST, FROM.
// rationale: >
//   Words put into three.js's shaders vanish without an error when three.js renames the place they go to, and then the snow is white again.
// applies: changing the light on the ice level, changing the glow, taking a newer three.js
// seeded_questions:
//   - "What checks that the ice level's snow is not blown out?"
// @scry.entry.end
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { FROM, MOST, skin } from './public/ice-skin.js';

const s = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader }; skin({ value: 0 }).onBeforeCompile(s);
const at = (x) => { const i = s.fragmentShader.indexOf(x); assert(i > 0, `${x} is not in the shader`); return i; };
assert(at('vec3 outgoingLight =') < at('vec3 fallen =') && at('outgoingLight = fallen') < at('#include <opaque_fragment>') && at('#include <opaque_fragment>') < at('#include <fog_fragment>'));
const game = readFileSync(new URL('public/game.js', import.meta.url), 'utf8'), from = +/new UnrealBloomPass\(.*, ([\d.]+)\);/.exec(game)[1], wide = +/smoothWidth\.value = ([\d.]+)/.exec(game)[1];
assert(THREE.MathUtils.smoothstep(MOST, from, from + wide) < 0.25, `the glow takes too much of ${MOST}`);
const out = (l) => (l > FROM ? FROM + (MOST - FROM) * (1 - Math.exp((FROM - l) / (MOST - FROM))) : l); let last = 0;
for (let l = 0; l < 3; l += 0.01) { assert(out(l) > last || l === 0); last = out(l); }
console.log(`ice: light up to ${FROM} as it is, never over ${MOST}; the glow begins at ${from}`);
