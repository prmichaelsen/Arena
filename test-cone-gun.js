// The Range Beam's lights: they run the length of the gun, and every one of them goes dark as its bar runs down.
import assert from 'node:assert';
import fs from 'node:fs';
import { CONE } from './public/cone-gun.js';

const at = CONE.glow().flatMap((g) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); });
const all = [...at, ...CONE.strips.map(([x, y, z]) => [x, y, z])], fill = all.map((p) => CONE.fill(...p));
assert(at.flat().every(Number.isFinite), 'a light has a corner that is no number');
assert(fill.every((k) => k >= 0 && k <= 1), 'a light lies outside the meter');
assert(fs.existsSync(new URL(`./assets/gun-${CONE.file ?? 'cone'}.glb`, import.meta.url)), 'its model is missing');

// drained from the front to the back: with half the bar gone the mouth is dark and the barrel lit, and nothing on the dish stays lit when it is empty
const lit = (bar, from, to) => { const part = all.filter(([x]) => x >= from && x <= to); return part.filter((p) => CONE.fill(...p) <= bar).length / part.length; };
assert.equal(lit(1, -1, 1), 1); assert.equal(lit(0.5, -1, -0.4), 0); assert.equal(lit(0.5, 0, 1), 1);
const plates = [0.9, 0.7, 0.5, 0.35].map((bar) => lit(bar, -0.36, -0.311)); assert(plates[0] > 0.95 && plates[3] === 0 && plates.every((k, i) => !i || k <= plates[i - 1]), `the plates do not empty bit by bit: ${plates}`);

// the ridges: something is lit all the way from the barrel to the mouth, with no gap longer than a tenth of it
const xs = all.map(([x]) => x).concat(0.03, 0.37).sort((a, b) => a - b); assert(xs[0] < -0.48);
assert(xs.every((x, i) => !i || x > 0.03 || x - xs[i - 1] < 0.1), 'the lights stop somewhere along the gun');
console.log('range beam lights ok');
