// The guard bar and the trigger blade, which Meshy's build left out: cut along their outlines in its picture (views.jpg, left side) and
// given a bevel. The blade is wider than drawn and stands a little further forward, or the grip would hide it from whoever holds it. Points are pixels of that view at 1000 across, 0.28 m. Writes shapes.json for pack.py.   node shapes.mjs
import * as THREE from 'three'; import fs from 'fs';
const at = ([x, y]) => new THREE.Vector2((x - 500) * 0.00028, (500 - y) * 0.00028 - 0.03);
const guard = [[440, 350], [262, 350], [250, 358], [246, 371], [249, 384], [249, 776], [299, 830], [440, 830], [440, 794], [319, 794], [287, 761], [287, 395], [440, 395]];
const blade = [[425, 399], [348, 399], [355, 430], [361, 462], [359, 500], [352, 532], [343, 563], [351, 570], [362, 567], [373, 541], [381, 513], [390, 498], [425, 492]];
const make = (line, deep, bevel, inset, on = 0) => { const s = new THREE.Shape(line.map(at)); const g = new THREE.ExtrudeGeometry(s, { depth: deep - 2 * bevel, steps: 1, curveSegments: 4, bevelEnabled: true, bevelThickness: bevel, bevelSize: inset, bevelOffset: -inset, bevelSegments: 2 }).translate(on, 0, bevel - deep / 2); return { P: [...g.attributes.position.array], N: [...g.attributes.normal.array] }; };
fs.writeFileSync(new URL('shapes.json', import.meta.url), JSON.stringify({ guard: make(guard, 0.02, 0.0025, 0.002), blade: make(blade, 0.028, 0.004, 0.003, -0.007) }));
