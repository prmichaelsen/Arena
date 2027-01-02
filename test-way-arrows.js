// @scry.entry
// id: code.arena-way-arrows-test~7db5125e
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:objective-marks", "objective-marks", "topic:testing", "testing", "way-arrows"]
// summary: >
//   Checks the arrows to objectives out of view in ArenaCraft, with the game's own camera: the mark is on the side of the shorter turn and its arrow points
//   there, one behind you has a U-turn at the bottom, it goes round without a jump as you turn, it is gone once the objective is in view, and on
//   every size of screen marks keep apart and off the crosshair, the health, the card in the lower third and a phone's buttons, for every kind of mark of every mode.
//   Also: test-way-arrows.js, way-arrows.js, objective.js.
// rationale: >
//   A wrong sign would send people the long way round, and no other test would see it.
// applies: >
//   changing way-arrows.js, changing how objective.js places its marks, adding a kind of mark
// seeded_questions:
//   - "What checks the objective arrows?"
//   - "test-way-arrows.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { BEHIND, edges, hudOf, seek, spread } from './public/way-arrows.js';
import { PLACES, SMALL, UPRIGHT } from './public/touch-sides.js';
import { across, place } from './public/lower-third.js';

const RAD = Math.PI / 180, deg = (a) => Math.round(a / RAD);
const SCREENS = [['desktop', 1440, 900], ['ultrawide', 3440, 1440], ['on its side', 1080, 1920], ['laptop', 1280, 720], ['phone', 844, 390], ['phone upright', 390, 844], ['small phone', 320, 568], ['small phone on its side', 667, 375], ['tablet', 1180, 820], ['tablet upright', 820, 1180]];
// what stands on those screens: the health (index.html), and the buttons of a phone or tablet, all of them, on the side that is not the joystick's (touch-sides.js)
const touch = (name) => /phone|tablet/.test(name), boxes = (w, h, side) => Object.values(w <= 600 && h > 400 ? { ...PLACES, ...UPRIGHT } : w > 500 && h < 380 ? SMALL : PLACES).map(([x, y, size = 68]) => ({ left: side < 0 ? x : w - x - size, right: side < 0 ? x + size : w - x, top: h - y - size, bottom: h - y, width: size, height: size }));
function hudFor(name, w, h, side, card) { // what hudOf() finds in such a page, with the row of pause and chat
  const row = { left: 16, right: 64, top: 12, bottom: 60, width: 48, height: 48 }, dash = { left: w / 2 - 90, right: w / 2 + 90, top: h - (touch(name) ? 62 : 104), bottom: h - 10, width: 180, height: 50 }, el = (r) => ({ getBoundingClientRect: () => r });
  let hold = null; if (card) { const [cw, ch] = touch(name) ? [310, 68] : [460, 110], to = place(w, h, { below: [dash], beside: touch(name) ? boxes(w, h, side) : [] }), wide = Math.min(cw, to.right - to.left), left = across(w, wide, to), top = Math.max(h / 2 + 22, to.low - ch); hold = { left, right: left + wide, top, bottom: top + ch, width: wide, height: ch }; } // the card in the lower third
  return hudOf({ getElementById: (id) => (id === 'dash' ? el(dash) : id === 'hold' && hold ? el(hold) : null), querySelectorAll: () => (touch(name) ? [row, ...boxes(w, h, side)] : []).map(el) }, w, h);
}
function camera(w, h) { const aspect = w / h, c = new THREE.PerspectiveCamera(Math.min(100, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(50 * RAD) / aspect))), aspect, 0.1, 900); c.rotation.order = 'YXZ'; c.position.set(0, 1.6, 0); return c; } // as resize() in game.js has it
const screen = (name, w, h, side = -1, card) => ({ cam: camera(w, h), e: edges(w, h, hudFor(name, w, h, side, card)) }), v = new THREE.Vector3();
// what the page does for a place p, for somebody who looks along yaw and pitch
function mark({ cam, e }, p, yaw = 0, pitch = 0, was) { cam.rotation.set(pitch, yaw, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); v.set(...p).applyMatrix4(cam.matrixWorldInverse); return seek([v.x, v.y, v.z], 1 / cam.projectionMatrix.elements[5], e, was); }
const at = (turn, far = 40, y = 4) => [Math.sin(turn * RAD) * far, y, -Math.cos(turn * RAD) * far]; // so many degrees to the right of north

for (const [name, w, h] of SCREENS) {
  const s = screen(name, w, h), e = s.e;
  { // in view: over the objective, just where the camera draws it, and no arrow
    const m = mark(s, at(5)); v.set(...at(5)).project(s.cam); assert(!m.out && Math.abs(m.x - v.x * w / 2) < 0.01 && Math.abs(m.y + v.y * h / 2) < 0.01, `${name}: in view it is over the objective`);
  }
  for (const side of [1, -1]) {
    const m = mark(s, at(90 * side)); assert(m.out && !m.back && m.side === side, name); assert.equal(deg(m.arrow), 90 * side, `${name}: beside me the arrow points there`); assert.equal(Math.sign(m.x), side); assert.equal(Math.abs(m.x), e.x);
    const b = mark(s, at(170 * side)); assert(b.out && b.back && b.side === side && b.y === e.bottom, `${name}: behind me it is a U-turn at the bottom`); assert(Math.abs(b.x) < e.x / 2 && Math.sign(b.x) === side);
  }
  const straight = mark(s, at(180)); assert(straight.back && Math.abs(straight.x) < 1 && straight.y === e.bottom, `${name}: right behind me: the middle of the bottom`);
  assert(mark(s, at(0), 0, -1.2).out && mark(s, at(0), 0, -1.2).arrow === 0, 'looking at my feet: up'); assert.equal(deg(mark(s, [0, 60, -12]).arrow), 0, 'high above me'); assert.equal(deg(mark(s, [0, -60, -12]).arrow), 180, 'far below me');
  // All the way round by yaw: the mark is always on the side of the shorter turn, comes nearer the top the nearer I am to facing it, and never jumps
  let was = null, last = null, backs = 0, most = 0, flips = 0;
  for (let t = 0; t <= 720; t += 0.5) {
    const yaw = t * RAD, m = mark(s, at(0), yaw, 0, was), turn = Math.atan2(Math.sin(yaw), Math.cos(yaw)); // turned t to the left, so it lies to the right
    if (m.out) {
      assert(Math.abs(m.turn - turn) < 0.01, `${name}: ${deg(m.turn)} and not ${deg(turn)}`); if (Math.abs(turn) < 169 * RAD) assert.equal(m.side, Math.sign(turn), `${name}: the shorter way round`);
      assert(Math.abs(m.x) <= e.x + 0.01 && m.y >= e.top - 0.01 && m.y <= e.bottom + 0.01, `${name}: inside the screen`); assert(e.x <= h * 16 / 9 / 2, `${name}: within 16:9`);
      if (m.back) { backs++; assert(Math.abs(turn) >= BEHIND - 0.01); } else assert(Math.abs(turn) < BEHIND + 11 * RAD);
      if (was?.out) { most = Math.max(most, Math.hypot(m.x - last[0], m.y - last[1])); if (was.back !== m.back) flips++; }
    }
    was = m; last = [m.x, m.y];
  }
  assert(backs > 200 && most < Math.max(w, h) / 50, `${name}: a jump of ${most.toFixed(0)} px in half a degree`); assert.equal(flips, 4, `${name}: the U-turn comes and goes once each time round`);
}
{ // a tremble of the hand right behind me does not flip the U-turn
  const s = screen('desktop', 1440, 900); let m = mark(s, at(178)), side = m.side; for (let i = 0; i < 40; i++) { m = mark(s, at(180 + (i % 2 ? 4 : -4)), 0, 0, m); assert.equal(m.side, side); } m = mark(s, at(-165), 0, 0, m); assert.equal(m.side, -1);
}
{ // several marks, wherever they are: apart from each other, off the crosshair, the score, the health and the buttons
  let seed = 5, n = 0, tight = 1e9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const held of [false, true]) for (const keys of [-1, 1]) for (const [name, w, h] of SCREENS) { if (keys > 0 && !touch(name)) continue; const s = screen(name, w, h, keys, held), card = s.e.hud.card, e = s.e, hud = e.hud, buttons = touch(name) ? boxes(w, h, keys) : []; if (buttons.length) assert.equal(hud.side, keys); let order = [];
    for (let k = 0; k < 400; k++) {
      const many = 2 + k % (held ? 2 : 5), same = k % 3 === 0, base = rnd() * 360, list = Array.from({ length: many }, (_, i) => ({ ...mark(s, at(same ? base + i * 0.5 : rnd() * 360, 20 + rnd() * 90, rnd() * 16 - 4)), key: i }));
      order = spread(list, e, order); const out = list.filter((m) => m.out); assert.equal(order.length, out.length);
      for (const m of out) { n++;
        if (held) assert(m.x - e.disc >= card[1] || m.x + e.disc <= card[0] || m.y + e.disc <= card[2], `${name}, buttons ${keys}: ${m.x.toFixed(0)}, ${m.y.toFixed(0)} is on the card in the lower third, ${card.map(Math.round)}`);
        assert(Math.hypot(m.x, m.y) > (e.small ? 50 : 100), `${name}: ${m.x}, ${m.y} is on the crosshair`); assert(m.y - 2.05 * e.disc >= (e.small ? 58 : 86) - h / 2, `${name}: on the score`); assert(m.y + e.disc <= h / 2 - (touch(name) ? 62 : 104) || h < 600, `${name}: on the health`); assert(Math.abs(m.x) + e.disc <= w / 2, `${name}: off the screen`);
        for (const b of buttons) assert(m.x + w / 2 - e.disc >= b.right || m.x + w / 2 + e.disc <= b.left || m.y + h / 2 + e.disc <= b.top, `${name}: ${(m.x + w / 2).toFixed(0)}, ${(m.y + h / 2).toFixed(0)} is on a button at ${b.left}, ${b.top}`); }
      out.forEach((a, i) => out.slice(i + 1).forEach((b) => { const d = Math.hypot(a.x - b.x, a.y - b.y) / (2 * e.disc); tight = Math.min(tight, d); assert(d > 1.05 || (d > 1 && many > 4), `${name}: two marks ${(d * 2 * e.disc).toFixed(0)} px apart, of ${many}`); }));
    } }
  console.log(`${n} marks at the edges of ${SCREENS.length} screens: none on another (the closest ${tight.toFixed(2)} of a disc apart), on the crosshair, the score, the health or a button, which are at the left or the right`);
}
