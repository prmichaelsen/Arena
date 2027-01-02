// @scry.entry
// id: code.arena-ring-colour-test~d6879905
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:territories", "territories", "topic:objective-marks", "objective-marks"]
// summary: >
//   Checks that the circle of a capture point has the colour of the team that holds it on every ground: cyan on sand once came out white and yellow. Also: ring colour test, held zone looks yellow, additive blending, covering, DENSE, GLOW, Sirocco, Gulch.
// applies: >
//   changing public/ring.js, its blending or how strong its parts are, changing the team colours
// seeded_questions:
//   - "What checks that a zone held by Cyan looks cyan?"
//   - "ring colour on sand test additive blending"
// @scry.entry.end
// `node test-ring-colour.js`. Works out what the card draws, without a browser: the materials of the real ring over the grounds of the levels.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DENSE, GLOW, ring } from './public/ring.js';
import { TEAMS } from './public/modes.js';

globalThis.document = { createElement: () => ({ getContext: () => ({ createLinearGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const g = ring(), { wall, line, beam } = g.userData, parts = { wall, line: g.userData.mats[2], beam };
// what stands in the shader is what is worked out below
for (const [name, glow] of [['wall', 1], ['line', GLOW], ['beam', 1]]) {
  const m = parts[name].material ?? parts[name], { vertexShader, fragmentShader } = THREE.ShaderLib.basic, sh = { uniforms: {}, vertexShader, fragmentShader }; m.onBeforeCompile(sh);
  assert(!sh.fragmentShader.includes('#include <fog_fragment>'), `${name}: the haze of a level would colour it from afar`);
  assert(sh.fragmentShader.includes(`float glow = ${glow.toFixed(2)}`) && sh.fragmentShader.includes(`* ${DENSE.toFixed(2)} ) )`), `${name}: three.js has changed its shader, or the ring has`);
  assert(/fillDone/.test(sh.fragmentShader), `${name} still fills`);
  assert.deepEqual([m.blending, m.blendSrc, m.blendDst], [THREE.CustomBlending, THREE.OneFactor, THREE.OneMinusSrcAlphaFactor], `${name} covers what is behind it`);
}
// The colour on the screen of `hue` over `ground`, both 0xrrggbb; `adds`: as it was, light only
function seen(hue, ground, a, glow, adds) {
  const c = new THREE.Color(hue), b = new THREE.Color(ground), cover = adds ? 0 : Math.min(1, Math.max(c.r, c.g, c.b) * a * DENSE), k = adds ? a : a * glow;
  return new THREE.Color(...['r', 'g', 'b'].map((x) => Math.min(1, c[x] * k + b[x] * (1 - cover)))).getHSL({}, THREE.SRGBColorSpace);
}
// grounds as they are on the screen, in the sun
const GROUNDS = { 'sand of Sirocco': 0xd9ae66, 'rock of Gulch': 0xd2521a, 'snow of Ice': 0xcfd6dc, 'green of Sunder': 0x3f9a4a, 'metal of the Sandbox': 0x6c7389 };
const off = (a, b) => { const d = Math.abs(a - b) * 360; return Math.min(d, 360 - d); }, hueOf = (c) => new THREE.Color(c).getHSL({}, THREE.SRGBColorSpace).h, line1 = parts.line.opacity;
for (const [name, ground] of Object.entries(GROUNDS)) for (const team of TEAMS) {
  const s = seen(team.colour, ground, line1, GLOW); assert(off(s.h, hueOf(team.colour)) < 15 && s.s > 0.5, `${team.name} on the ${name}: ${Math.round(off(s.h, hueOf(team.colour)))} degrees off, saturation ${s.s.toFixed(2)}`);
}
{ const s = seen(TEAMS[1].colour, GROUNDS['sand of Sirocco'], 0.8, 1, true); assert(s.l > 0.85, 'the sum is right: as light only, cyan on sand was nearly white'); }
// dimmed, as the hill is between two blinks, it is fainter and not black
{ const dark = new THREE.Color(TEAMS[1].colour).multiplyScalar(0.08), was = new THREE.Color(0xd9ae66).getHSL({}, THREE.SRGBColorSpace).l, s = seen(dark.getHex(), 0xd9ae66, line1, GLOW); assert(was - s.l < 0.08, 'a dimmed ring lets the ground through'); }
console.log('a held circle has its team\'s colour on sand, rock, snow, green and metal');
