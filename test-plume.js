// The jetpack's jet (public/plume.js) as far as it can be checked without drawing it: when it shows, how it grows and dies
// down, that everybody shares one shape and one material, and that the floor is lit only when it is near.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { jets } from './public/plume.js';
import { pickup } from './public/powers.js';

S.setLevel({ ...level, boxes: [{ min: [-50, -1, -50], max: [50, 0, 50], c: 0 }], pads: [], items: [], spawns: [[0, 0, 0]] });
const strength = (m) => { m.onBeforeRender(); return m.material.uniforms.k.value; };
const a = jets(0.23), b = jets(0.23), [stream, light] = a.children;
assert(a.children.every((m, i) => m.material === b.children[i].material && m.geometry === b.children[i].geometry), 'one shape and one material for everybody');
assert(a.children.every((m) => m.userData.shared), 'a player who leaves must not take the shape along');
assert(a.children.every((m) => !m.visible), 'nothing before anyone wears it');

let t = 5; const run = (on, sec) => { for (let i = 0; i < Math.round(sec * 60); i++) a.burn(on, t += 1 / 60); };
a.position.y = 1; a.updateMatrixWorld(true);
run(false, 0.1); assert.equal(strength(stream), 0, 'dark while not thrusting'); assert(!light.visible);
run(false, 0.1); assert(!stream.visible, 'not drawn again once the shader is ready');
run(true, 0.05); const early = strength(stream); assert(early > 0.1 && early < 0.6, `it grows, it does not pop in: ${early}`);
run(true, 0.8); assert(strength(stream) > 0.95 && stream.visible, 'full after a moment');
assert(light.visible && Math.abs(light.position.y + 0.97) < 1e-6, `the light lies on the floor: ${light.position.y}`);
const near = strength(light); a.position.y = 4; run(true, 0.1); const far = strength(light); assert(far > 0 && far < near / 2, `fainter from higher up: ${near} ${far}`);
a.position.y = 20; run(true, 0.1); assert(!light.visible, 'too high to light the floor');
b.burn(false, t); assert.equal(strength(b.children[0]), 0, 'somebody else stays dark'); assert(strength(stream) > 0.95);
run(false, 0.5); assert(!stream.visible && !light.visible, 'gone once the thrust stops');

console.warn = () => {}; // its model cannot be fetched here
const stand = pickup('jetpack'); stand.traverse((m) => { if (m.isMesh) assert(!m.visible, 'no jet on the pickup'); });
console.log('jet of plasma ok');
