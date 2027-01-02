// @scry.entry
// id: code.arena-bike-jets-test~91552dcd
// kind: code
// status: active
// weight: 0.35
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "hover-bike", "jet", "topic:testing", "testing"]
// summary: >
//   Checks the jets of ArenaCraft's hover bike (public/bike-jets.js) without drawing them: that they come out of both nozzles and point back, that nobody on it means no
//   jet, that they grow with speed and clearly more with boost, go low as it glides, that all bikes share shape and material, and that the jetpack's jet is drawn as
//   before after a bike's. Also: test-bike-jets.js, NOZZLES, thrust(), IDLE, DRIVE.
// applies: >
//   changing bike-jets.js, plume.js, NOZZLES in bike-body.js or frame() in garage.js
// seeded_questions:
//   - "What checks the hover bike's jets?"
//   - "test-bike-jets boost nozzle"
// @scry.entry.end
// `node test-bike-jets.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { NOZZLES } from './public/bike-body.js';
import { bikeJets, DRIVE, IDLE, thrust } from './public/bike-jets.js';
import { jets } from './public/plume.js';
import { KINDS } from './public/vehicles.js';

const { top, boost } = KINDS.bike;
const make = () => { const g = new THREE.Group(), frame = new THREE.Group(); g.add(frame); return { g, frame, j: bikeJets(g, frame) }; };
const a = make(), b = make(), uniforms = (m) => { m.onBeforeRender(); return m.material.uniforms; };
let t = 3; const run = (sec, state, few, j = a.j) => { for (let i = 0; i < Math.round(sec * 60); i++) j.frame({ driver: 7, boosting: false, speed: 0, top, gap: 0, ...state }, 1 / 60, t += 1 / 60, few); return j.k; };

// where they are: the shape's two mouths lie in the nozzles, and the streams go straight back from there (forward is -z)
a.g.updateMatrixWorld(true); const pos = a.j.jet.geometry.attributes.position, part = a.j.jet.geometry.attributes.part;
for (const [x, y, z] of NOZZLES) {
  const own = [...Array(pos.count).keys()].filter((i) => part.getY(i) === 0 && Math.sign(part.getX(i)) === Math.sign(x)).map((i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(a.j.jet.matrixWorld));
  const mid = (k) => (Math.min(...own.map((p) => p[k])) + Math.max(...own.map((p) => p[k]))) / 2, back = own.map((p) => p.z); assert(own.length > 20);
  assert(Math.abs(mid('x') - x) < 0.02 && Math.abs(mid('y') - y) < 0.02, `beside the nozzle: ${mid('x')} ${mid('y')}`);
  assert(Math.abs(Math.min(...back) - z) < 1e-3 && Math.max(...back) > z + 2.5, `from ${Math.min(...back)} to ${Math.max(...back)}`);
}

// how strong they are
assert.equal(run(0.2, { driver: 0 }), 0); assert(!a.j.jet.visible || uniforms(a.j.jet).k.value === 0, 'nobody on it, no jet'); assert(!a.j.light.visible);
const idle = run(1, {}), half = run(1, { speed: top / 2 }), full = run(1, { speed: top }), fast = run(1, { speed: boost, boosting: true });
assert(a.j.jet.visible && uniforms(a.j.jet).k.value === fast, 'what is drawn is as strong as that'); assert(Math.abs(idle - IDLE) < 0.01 && Math.abs(full - DRIVE) < 0.01);
assert(idle > 0.05 && half > idle * 1.5 && full > half && fast > 0.98 && fast > full * 1.8, `${idle} ${half} ${full} ${fast}`);
assert(run(1, { speed: 0, boosting: true }) > 0.98, 'boosting against a wall'); assert(run(1, { speed: top }) < 0.52, 'back to driving once the boost is over');
let v = top; for (let i = 0; i < 40; i++) run(1 / 60, { speed: v -= 16 / 60 }); assert(a.j.k < IDLE + 0.06 && v > 10, `it glides, and they go low: ${a.j.k}`);
assert.equal(thrust({ driver: 1, speed: top, gain: -1, top }), DRIVE, 'not for a little less speed');
// the same when the speed comes in steps, twenty a second and rounded, as for everybody but the driver
run(1, { speed: top }); for (let i = 0; i < 60; i++) run(1 / 60, { speed: top - 0.1 * (Math.floor(i / 3) % 2) }); assert(a.j.k > DRIVE - 0.05, `steady: ${a.j.k}`);
assert(run(0.05, { boosting: true, speed: top }) > DRIVE + 0.08 && a.j.k < 0.9, 'it swells, it does not pop'); assert.equal(run(1, { driver: 0 }), 0, 'gone when they get off'); assert(!a.j.jet.visible);

// the light on the ground
run(1, { boosting: true }); assert(a.j.light.visible); const low = uniforms(a.j.light).k.value; run(0.1, { boosting: true, gap: 1.5 }); assert(uniforms(a.j.light).k.value < low / 2, 'fainter in the air'); run(0.1, { boosting: true, gap: 4 }); assert(!a.j.light.visible);

// what it costs: one shape and one material for all, and less on a phone
run(1, { boosting: true }, true, b.j); assert(b.j.jet.visible && !b.j.light.visible, 'on a phone no light on the ground');
for (const k of ['jet', 'light']) assert(a.j[k].geometry === b.j[k].geometry && a.j[k].material === b.j[k].material && a.j[k].userData.shared);
assert.equal(uniforms(b.j.jet).steps.value, 5); assert.equal(uniforms(a.j.jet).steps.value, 9);
const pack = jets(0.23).children[0]; assert(pack.material === a.j.jet.material); const u = uniforms(pack); assert(u.size.value === 1 && u.steps.value === 9, 'the jetpack\'s own is as it was');

const garage = fs.readFileSync('public/garage.js', 'utf8'); assert(/jets: kind === 'bike' \? bikeJets\(g, frame\)/.test(garage) && /look\.jets\?\.frame\(\{ driver, boosting: c\.boosting, speed/.test(garage), 'the page does not draw them');
console.log(`the hover bike's jets ok: ${[idle, half, full, fast].map((x) => x.toFixed(2)).join(', ')}`);
