// The bomb from Meshy: exactly as large as the case it replaced, standing on the ground, cheap to draw, with its lights on its dark glass. `node test-bomb-model.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { bombModel, MODEL, SIZE } from './public/bomb-model.js';

const file = fs.readFileSync(new URL(`./assets/${MODEL}.glb`, import.meta.url)), j = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12))), part = j.meshes[0].primitives[0], at = j.accessors[part.attributes.POSITION], m = (v) => v / 32767;
assert.deepEqual(SIZE, [0.74, 0.6, 0.54], 'the size of the bomb is part of the game');
SIZE.forEach((s, k) => { assert(Math.abs(m(at.max[k] - at.min[k]) - s) < 0.01, `${m(at.max[k] - at.min[k])} m along ${'xyz'[k]}, not ${s}`); assert(Math.abs(m(at.min[k]) - (k === 1 ? 0 : -s / 2)) < 0.01, 'it is not in its place'); });
const n = j.accessors[part.indices].count / 3; assert(n <= 8000 && file.byteLength < 4e5 && j.meshes.length === 1, `${n} triangles, ${file.byteLength} bytes`);

console.warn = () => {}; const g = bombModel(), [box, lights] = g.children, p = lights.geometry.attributes.position; await g.userData.ready; // no model here, as when it does not load
assert.equal(g.children.length, 2); assert(box.visible && lights.material === g.userData.lamp && g.userData.lamp.color, 'without its file there is no bomb, or no lamp to blink');
const size = new THREE.Box3().setFromObject(g), over = Math.max(size.max.x - SIZE[0] / 2, size.max.y - SIZE[1], size.max.z - SIZE[2] / 2); assert(size.min.y >= 0 && over < 0.002, `the lights stick out by ${over} m`);
const sides = new Set(Array.from({ length: p.count }, (_, i) => p.getY(i) < 0.3 && Math.round(Math.atan2(p.getX(i), p.getZ(i)) / (Math.PI / 4)))); for (let k = -3; k <= 4; k++) assert(sides.has(k), 'the band of light does not go all the way round');
const other = bombModel(); assert(other.children[1].geometry === lights.geometry && other.userData.lamp !== g.userData.lamp, 'two bombs blink as one, or each has its own geometry');
assert(/bombModel\(\)/.test(fs.readFileSync('public/objective.js', 'utf8') + (fs.existsSync('public/bomb.js') ? fs.readFileSync('public/bomb.js', 'utf8') : '')), 'the page does not draw it');
assert(/mode === 'bomb'\) loadBomb\(\)/.test(fs.readFileSync('public/game.js', 'utf8')), 'the first bomb of a match is a plain box until its file is here');
console.log(`the bomb ok: ${n} triangles, ${Math.round(file.byteLength / 1000)} kB`);
