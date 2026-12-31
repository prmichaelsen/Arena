// The explosion of a crate (public/explosion.js) as far as it can be checked without drawing it: that it plays once and is
// gone, how many can play at once, and that it hands back the light it borrows.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { explosions, LIFE } from './public/explosion.js';

const scene = new THREE.Scene(), art = { blast: { ready: true }, 'blast-cover': { ready: false } }, lights = Array.from({ length: 4 }, () => new THREE.PointLight()); let took = 0;
const blasts = explosions(scene, art, () => lights[took++ % 4], () => {}), run = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) blasts.frame(1 / 60); };
const playing = () => scene.children.filter((g) => g.visible).length;
assert(!blasts.ready(), 'the game keeps its plain blast until both pictures are there'); art['blast-cover'].ready = true; assert(blasts.ready());
run(0.1); assert.equal(playing(), 0, 'nothing to draw before the first crate goes');

blasts.at([3, 1, -2], 6); run(0.05); assert.equal(playing(), 1);
const one = scene.children.find((g) => g.visible); assert.deepEqual(one.position.toArray(), [3, 1, -2], 'on the ground where the crate stood'); assert.equal(one.children.length, 3);
assert(lights[0].intensity > 100 && lights[0].position.y > 1, 'it lights what is near'); const early = lights[0].intensity;
run(0.3); assert(lights[0].intensity < early / 2, 'less and less');
lights[0].position.set(50, 0, 0); lights[0].intensity = 7; run(0.1); assert.equal(lights[0].intensity, 7, 'a light that something else has taken is left alone');
run(LIFE); assert.equal(playing(), 0, 'and it is gone');

for (let i = 0; i < 20; i++) blasts.at([i, 0, 0], 6);
run(0.02); const n = scene.children.length; assert.equal(playing(), n, 'more than that many at once: the oldest give way'); assert.equal(n, 8);
run(LIFE + 0.1); assert.equal(playing(), 0); assert.equal(scene.children.length, n, 'nothing is left behind');

// a word GLSL keeps for itself as a name stops the shader in the browser and nowhere else
const code = fs.readFileSync(new URL('./public/explosion.js', import.meta.url), 'utf8');
assert.deepEqual(code.match(/\b(?:float|vec[234]|int)\s+(?:\w+\s*=[^;]*,\s*)*(?:long|short|half|fixed|input|output|sample|filter|flat|smooth|common|active|patch|sampler|texture)\b/g), null);
console.log('explosion ok');
