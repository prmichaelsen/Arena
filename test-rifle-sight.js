// @scry.entry
// id: code.arena-rifle-sight-test~70ef1ab5
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:reticle", "reticle", "assault-rifle", "rifle-sight"]
// summary: >
//   Tests of the assault rifle's crosshair in ArenaCraft (public/rifle-sight.js): its radius is the spread as the game's own camera shows it, at
//   any field of view and zoom, in first and third person; shots that the real sim.js fires land inside it, and fill it; it widens with every
//   shot and narrows at the speed the gun steadies; its three arcs are equal. Also: test-rifle-sight.js, circleOf, arcOf, wander, spray.
// rationale: A circle that is not where the bullets go teaches people to aim wrongly.
// applies: changing public/rifle-sight.js, changing wander() in public/shared.js, changing how fire() in sim.js scatters a shot
// seeded_questions:
//   - "What tests the assault rifle's crosshair in ArenaCraft?"
//   - "test rifle circle matches where bullets land"
// @scry.entry.end
// `node test-rifle-sight.js`
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
import { arcOf, circleOf, spraySight } from './public/rifle-sight.js';
import { sightLayer } from './public/behind.js';

const w = level.weapons.rifle, rad = THREE.MathUtils.degToRad, near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a}, expected ${b}`);
// the camera as game.js sets it: 100 degrees at the wider side, closer by `zoom`
function camera(wide, tall, zoom = 1) {
  const aspect = wide / tall, half = Math.atan(Math.min(Math.tan(rad(50)), Math.tan(rad(50)) / aspect) / zoom), c = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * half), aspect, 0.05, 900);
  c.rotation.order = 'YXZ'; return Object.assign(c, { half, pixels(p) { const v = new THREE.Vector3(...p).project(c); return Math.hypot(v.x * wide / 2, v.y * tall / 2); } });
}
const SCREENS = [['desktop', 1440, 900, 1], ['desktop, zoomed 2 times', 1440, 900, 2], ['phone', 390, 844, 1], ['phone on its side', 844, 390, 1], ['phone, zoomed 3.5 times', 390, 844, 3.5]];

{ // the radius is the spread, as the camera shows it: a shot off by all of it both ways lands on the circle
  for (const [name, wide, tall, zoom] of SCREENS) for (const spread of [w.spread, w.spray]) {
    const c = camera(wide, tall, zoom), px = circleOf(spread, c.half, tall); c.updateMatrixWorld();
    near(px, c.pixels([spread * 20, spread * 20, -20]), 1e-6, `${name}, spread ${spread}`);
  }
  const size = (zoom) => circleOf(w.spread, camera(1440, 900, zoom).half, 900); near(size(2), 2 * size(1), 1e-6, 'zoomed in twice it is twice as big');
}
{ // third person: as big as what the gun covers looks from a camera that stands `room` further back
  const c = camera(1440, 900), far = 12, room = 2.7; c.position.set(0, 0, room); c.updateMatrixWorld();
  near(circleOf(w.spray, c.half, 900, far / (far + room)), c.pixels([w.spray * far, w.spray * far, -far]), 1e-6, 'third person');
}
{ // what the server really fires, against the circle the page draws a moment before each shot
  const real = Date.now; let now = 1e12; Date.now = () => now;
  try {
    const shots = [], st = { level: 'foundry', bots: 0 }, sim = create(st, level, { cast(m) { if (m.t === 'rail') shots.push(m); }, send() {} }), id = sim.join('Sprayer', 's').id; sim.enter(id, false); const me = st.players[id]; me.ammo.rifle = 1; me.p = [0, 25, 0]; // up in the air, with nothing near
    for (const [yaw, pitch] of [[0, 0], [0.4, 0.3], [0.785, 0], [2.2, -0.2], [0.785, 0.6], [1, 1.4]]) {
      const d = S.dir(yaw, pitch), c = camera(1440, 900); c.rotation.set(pitch, yaw, 0); c.updateMatrixWorld();
      let all = 0, inside = 0, most = 0;
      for (let round = 0; round < 60; round++) {
        let was; now += 9000;
        for (let i = 0; i < 28; i++) {
          now += w.reload; was = S.wander(w, was, now); shots.length = 0; const px = circleOf(was.spread, c.half, 900); // as the page does it
          sim.message(id, { t: 'fire', w: 'rifle', d }); assert.equal(shots.length, 1);
          const [m] = shots, v = m.b.map((x, k) => x - m.a[k]); if (Math.hypot(...v) < 4) continue; // so near that the rounded numbers of the message count
          const at = c.pixels(v) / px; all++; if (at < 1.02) inside++; most = Math.max(most, at);
        }
      }
      assert(all > 1000 && inside / all > 0.96, `looking ${yaw}, ${pitch}: ${inside} of ${all} shots inside the circle`);
      assert(most > 0.9 && most < 1.25, `looking ${yaw}, ${pitch}: the widest shot is at ${most.toFixed(2)} of the circle`);
      console.log(`  looking ${yaw}, ${pitch}: ${(100 * inside / all).toFixed(1)}% of shots inside, the widest at ${most.toFixed(2)} of its radius`);
    }
  } finally { Date.now = real; }
}
{ // it widens with every shot until it is as wide as it gets, holds for two shots' time, and is narrow again in a quarter of the time it took
  let was, t = 1000; const now = (at, k) => S.wander(w, was, at, k).spread; assert.equal(now(t), w.spread, 'at rest');
  for (let i = 1; i <= 25; i++) { const before = now(t); was = S.wander(w, was, t); assert(i > w.wild ? now(t) === w.spray : now(t) > before, `shot ${i}`); t += w.reload; }
  t -= w.reload; assert.equal(now(t + 2 * w.reload), w.spray); let last = w.spray;
  for (let ms = 200; ms <= 800; ms += 5) { const s = now(t + ms); assert(s <= last); last = s; }
  near(now(t + 200 + 250), (w.spray + w.spread) / 2, 0.004, 'half way back'); assert(now(t + 690) > w.spread && now(t + 725) === w.spread, 'steady again after 0.7 s');
  assert(now(t + 300, 0.5) < now(t + 300), 'with Overdrive it steadies twice as fast');
}
{ // three equal arcs, so three equal gaps, which stay open on a small circle and do not grow much on a big one
  for (const px of [5, 9, 15, 54, 77, 300]) { const gap = 2 * (Math.PI / 3 - arcOf(px)); assert(arcOf(px) > 0.3 && gap * px >= 6.99 && gap >= rad(29.9), `${px} px: ${gap}`); }
}
{ // it takes the plain crosshair's place, and gives it back
  let shown = null; const cross = { style: { visibility: 'hidden' } }, s = spraySight({ lines: () => ({ hide() { shown = null; }, show(side, set) { shown = { side, ...set }; } }) }, cross);
  assert.equal(cross.style.visibility, '', 'an older page had hidden it'); s.show(15.4); assert.equal(cross.style.visibility, 'hidden'); assert.equal(shown.px, 15.4); assert.equal(shown.arc, arcOf(15.4));
  s.show(2); assert.equal(shown.px, 5, 'never closed up'); s.hide(); assert(!shown && cross.style.visibility === '');
}
{ // behind.js draws it as far off as the other sights, so that the gun covers it, and as big as asked
  const renderer = { domElement: { clientWidth: 1440, clientHeight: 900 }, getPixelRatio: () => 2 }, l = sightLayer(renderer, { renderTarget1: {}, renderTarget2: {} }, camera(1440, 900)), p = l.lines('', { px: { value: 0 } });
  assert(!p.mesh.visible); p.show(90, { px: 86 }); const u = p.mesh.material.uniforms; assert(p.mesh.visible && p.mesh.material.depthTest && p.mesh.material.vertexShader.includes('0.9999'));
  assert.deepEqual([u.reach.value.x * 720, u.reach.value.y * 450, u.side.value, u.px.value, u.fine.value], [90, 90, 90, 86, 0.25].map((x, i) => (i < 2 ? 2 * x / (i ? 900 : 1440) * (i ? 450 : 720) : x))); p.hide(); assert(!p.mesh.visible);
}
for (const [id, x] of Object.entries(level.weapons)) assert.equal(!!x.spray, id === 'rifle', `${id}: a gun with \`spray\` gets this crosshair`);
console.log('the rifle\'s circle is where its shots go');
