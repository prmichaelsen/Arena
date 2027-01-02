// @scry.entry
// id: code.arena-side-shots-test~a823ba9a
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:gunfire", "gunfire", "side-shots"]
// summary: >
//   Tests of the marks ArenaCraft shows at the left or right edge of the screen for nearby gunfire (public/side-shots.js): left, right, ahead,
//   behind, out of range, every gun in the list, the setting off, and that bots play the same with it on. Also: test-side-shots.js.
// rationale: >
//   A mark on the wrong side is worse than none, and nobody would notice it in a fight.
// applies: changing public/side-shots.js, adding a gun, changing which way yaw turns
// seeded_questions:
//   - "What tests the gunfire marks at the edge of the screen?"
//   - "test side shots left right out of range"
// @scry.entry.end
// `node test-side-shots.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import level from './level.js';
import * as S from './public/shared.js';
import { GUNS } from './public/vehicles.js';
import { oval } from './public/edge-marks.js';
import { DIALS, normal, tuned } from './public/dials.js';
import { HEARD, heard, sideOf, sideShots } from './public/side-shots.js';

const DEG = Math.PI / 180, me = [10, 2, -5];
// where somebody stands `deg` clockwise of where I look, `far` metres off, by the directions the game itself uses
const round = (yaw, deg, far, up = 0) => { const d = S.dir(yaw - deg * DEG, 0); return [me[0] + d[0] * far, me[1] + up, me[2] + d[2] * far]; };

{ // turning clockwise is a smaller yaw: what the right key runs towards is on the right
  S.setLevel({ ...level, boxes: [{ min: [-100, -1, -100], max: [100, 0, 100], c: 0 }], pads: [], items: [] });
  const e = { p: [0, 0.01, 0], v: [0, 0, 0], ground: true }; for (let i = 0; i < 60; i++) S.move(e, { f: 0, s: 1, jump: false, yaw: 0.7 }, 1 / 60);
  assert.equal(sideOf([0, 0, 0], 0.7, e.p), 1, 'the way the right key goes');
}
for (const yaw of [0, 1, 2.5, -2, 9]) {
  for (const deg of [31, 60, 90, 120, 179]) { assert.equal(sideOf(me, yaw, round(yaw, deg, 12)), 1, `${deg} to the right`); assert.equal(sideOf(me, yaw, round(yaw, -deg, 12)), -1, `${deg} to the left`); }
  for (const deg of [0, 15, -29]) assert.equal(sideOf(me, yaw, round(yaw, deg, 12)), 0, 'ahead: you are looking at it');
  assert.equal(sideOf(me, yaw, round(yaw, 24, 12), 20 * DEG), 1, 'off the side of a narrow screen'); assert.equal(sideOf(me, yaw, round(yaw, 40, 12), 60 * DEG), 1, 'on a wide one still beside');
  assert.equal(sideOf(me, yaw, round(yaw, 90, 1, 9)), 0, 'right above');
}
{ // how near, by how loud
  const at = (gun, far) => heard(gun, round(1, -90, far), me, 1);
  for (const [gun, reach] of Object.entries(HEARD)) { assert.equal(at(gun, reach - 0.1).side, -1); assert.equal(at(gun, reach + 0.1), null, `${gun} out of range`); }
  assert(HEARD.plasma < HEARD.rifle && HEARD.rifle < HEARD.rocket); assert(at('rocket', 5).strength > at('rocket', 35).strength && at('rocket', 39.9).strength >= 0.4);
  assert.equal(heard('rocket', round(1, 90, 20, 36), me, 1), null, 'far above counts as far');
  const guns = new Set([...Object.keys(GUNS), ...S.allLevels(level).flatMap((l) => Object.keys(l.weapons))]);
  for (const gun of guns) assert(HEARD[gun], `say in HEARD how far ${gun} is heard`); for (const gun in HEARD) assert(guns.has(gun), `there is no ${gun}`);
}
{ // what is drawn
  const shown = []; let t = 0, small = false, view = { me, yaw: 1, half: 50 * DEG }; const shot = sideShots({ show: (m) => shown.push(m) }, () => view, () => t, () => small);
  shot('rifle', round(1, -90, 10)); shot('rifle', round(1, 90, 10)); assert.deepEqual(shown.map((m) => [m.key, Math.round(m.angle / DEG)]), [['shot-left', -90], ['shot-right', 90]]);
  shot('rifle', round(1, -90, 12)); assert.equal(shown.length, 2, 'not again within a moment'); shot('rocket', round(1, -90, 4)); assert.equal(shown.length, 3, 'but a nearer one at once');
  t = 100; shot('rifle', round(1, -90, 12)); assert.equal(shown.length, 4); t = 1000;
  shot('rifle', round(1, -90, 31)); shot('rifle', round(1, 0, 10)); shot('cone', undefined); view = null; shot('rocket', round(1, -90, 4)); assert.equal(shown.length, 4, 'far, ahead, from nowhere, setting off');
  // where: at the edge, half way up, all of it on the screen
  view = { me, yaw: 1, half: 50 * DEG };
  for (const [w, h] of [[1440, 900], [1280, 720], [1080, 1920], [3440, 1440], [844, 390], [390, 844], [320, 640]]) for (const way of [-1, 1]) {
    small = Math.min(w, h) < 560; t += 1000; shot('rifle', round(1, 90 * way, 10)); const m = shown.at(-1), [x, y] = oval(m.angle, w, h, m.inset, m.flat), edge = w / 2 - Math.abs(x);
    assert(Math.sign(x) === way && Math.abs(y) < 1); assert(edge >= 14 * (m.size ?? 1) && edge < (w === 3440 ? 400 : w === 844 ? 120 : 30), `${w}x${h}: ${edge} px from the edge`); if (w === 844) assert(edge > 88 + 14 * m.size, 'clear of the GUN button');
  }
}
{ // a room setting, on until the host turns it off (question 1792); nothing else in the level changes with it, so bots play the same
  const d = DIALS.sideshots; assert.deepEqual([d.min, d.max, d.normal, d.words, !!d.more], [0, 1, 1, ['off', 'on'], false]); assert.equal(tuned(level, { ...normal(), sideshots: 0 }).weapons.rail, level.weapons.rail);
  const plain = (l) => JSON.stringify({ ...l, rules: { ...l.rules, size: 1 } }); assert.equal(plain(tuned(level, { ...normal(), sideshots: 0 })), plain(level));
  // every message that is a shot is passed on, and never my own
  const page = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'), calls = page.split('\n').filter((l) => l.includes('shotHeard('));
  assert.deepEqual(calls.map((l) => l.trim().match(/^\w+/)[0]), ['rocket', 'pulse', 'dash', 'cone'].toSpliced(1, 0, 'let')); for (const l of calls) assert.match(l, /m\.by (!==|===) myId/);
}
console.log('side shots ok');
process.exit(0);
