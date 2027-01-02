// The hover bike's gun, PLASMA BOLTS: how it fights, and that what its look needs is there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as V from './public/vehicles.js';
import { REACH, boltShots } from './public/bolts.js';
import { LONG, MODEL, MUZZLE, PODS } from './public/bike-gun.js';

const { name, colour, dart, ...rules } = V.GUNS.bolts;
assert.equal(name, 'PLASMA BOLTS'); assert(dart, 'its shots have a look of their own');
assert.deepEqual(rules, { kind: 'rocket', bolt: true, sound: 'plasma', reload: 87, speed: 75, damage: 11, radius: 1.1, push: 1, self: 0, burst: 24, refill: 4000, open: true }, 'as it was when it was called BIKE BOLTS, but for the reload');
// The reload was 130 ms until 2027-01-02: whoever plays asked for 1.5 times as many shots. Frames come 17 ms apart, and the pace must hold all the same.
for (const [fps, was] of [[60, 130], [144, 130], [30, 130]]) { let ready = 0, shots = 0; for (let i = 1; i <= 60 * fps; i++) { const now = 5000 + i * 1000 / fps; if (now >= ready) { shots++; ready = V.again(ready, now, rules.reload); } } const faster = shots / 60 / (1000 / was); assert(faster > 1.45 && faster < 1.55, `${faster} times as fast at ${fps} frames a second`); }
assert.equal(V.again(1000, 1500, 87), 1587, 'a rest is not made up for with quicker shots');
const [r, g, b] = [colour >> 16, colour >> 8 & 255, colour & 255]; assert(r > 200 && b > 200 && g < 60, 'magenta');
assert.equal(REACH, rules.radius, 'the splash opens as wide as it hurts');

// the model: 1 long, pointing along -z, a pair of them clear of the bike's nose and in front of the rider
const file = fs.readFileSync(new URL(`./assets/${MODEL}.glb`, import.meta.url)), j = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12))), p = j.accessors[j.meshes[0].primitives[0].attributes.POSITION], at = (i) => [p.min[i] / 32767, p.max[i] / 32767];
assert(Math.abs(at(2)[0] + 0.5) < 0.01 && Math.abs(at(2)[1] - 0.5) < 0.01); assert(j.accessors[j.meshes[0].primitives[0].indices].count / 3 <= 5000); assert(j.materials[0].emissiveTexture, 'nothing on it shines');
assert(MUZZLE > -0.5 && MUZZLE < -0.35);
for (const [x, y, z] of PODS) { assert(Math.abs(x) + at(0)[0] * LONG > 0.17, 'in the nose'); assert(z + LONG / 2 < -0.3, 'in the rider'); assert(y + at(1)[0] * LONG < 0.58 && y + at(1)[0] * LONG > 0.46, 'its foot stands on the fin'); }

// a dart points the way it flies, and a splash is over in a third of a second however many come at once
const scene = new THREE.Scene(), shots = boltShots(scene), one = shots.make(), box = new THREE.Box3().setFromObject(one);
assert(box.max.y > 0.5 && box.min.y < -1.5, 'long, with its tail behind'); shots.spin(one, 0.1);
for (let i = 0; i < 40; i++) shots.hit([i, 0, 0]); const lit = () => scene.children.filter((m) => m.material?.uniforms?.t.value < 1).length;
assert(lit() > 5); for (let i = 0; i < 25; i++) shots.frame(1 / 60); assert.equal(lit(), 0);
console.log('plasma bolts ok');
