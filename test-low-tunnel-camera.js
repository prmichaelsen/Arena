// @scry.entry
// id: code.arena-low-tunnel-camera-test~ca1203f7
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:third-person", "third-person", "camera", "crouch-tunnel", "topic:testing", "testing"]
// summary: >
//   Checks that the third-person camera keeps still in every low tunnel of ArenaCraft (Ice Caverns' four crouch tunnels and the Sandbox's two): somebody crouches through, in from
//   outside and out again, looking along, swaying the mouse or turning all the way round, and the camera may move only so far against the head from one picture to the next, never
//   stands in or behind the ice, and does not blink the own figure on and off. Also: test-low-tunnel-camera.js, camera jumps, camera jitter, within(), ease(), lowTunnel().
// rationale: >
//   Before, it jumped by up to 3 m from one picture to the next in there, and the figure came and went up to 46 times on one way through.
// applies: >
//   changing third.js or slots.js, adding a low tunnel, the third-person view shaking
// seeded_questions:
//   - "How is it tested that the third-person camera is steady in a crouch tunnel?"
//   - "test-low-tunnel-camera.js"
// @scry.entry.end
// `node test-low-tunnel-camera.js`, a few seconds. The figures per tunnel are metres against the head, between two pictures at 60 a second.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { NEAR, ease, stand, within } from './public/third.js';
import { lowTunnel } from './public/slots.js';
import { inCrawl } from './crawl.js';
import level from './level.js';

const lerp = (a, b, k) => a + (b - a) * k, sub = (a, b) => a.map((x, i) => x - b[i]), len = (v) => Math.hypot(...v), DT = 1 / 60;
// what the page does with the camera in every picture (game.js)
function camera() {
  let eye = null, back = 0, duck = 0;
  return (me, yaw, pitch) => {
    duck = lerp(duck, me.low ? 1 : 0, 1 - Math.exp(-18 * DT)); const target = me.p[1] + lerp(S.EYE, S.LOW_EYE, duck), y = eye ? eye[1] : target;
    eye = [me.p[0], me.ground && Math.abs(target - y) < 1.2 ? lerp(y, target, 1 - Math.exp(-25 * DT)) : target, me.p[2]];
    const s = stand(eye, yaw, pitch), q = within(s, eye, me.p, duck, yaw), r = ease(back, q, s.room, DT); back = r.room; return { at: q.from.map((v, i) => v - q.d[i] * r.back), from: q.from, eye, k: q.k };
  };
}
const MOST = { along: 0.2, sway: 0.25, turn: 0.45 }; // turning is at half a turn a second, and the camera goes round the head with it
for (const [id, name, pick] of [['ice', 'Ice Caverns', [0, 1, 2, 3]], ['sandbox', 'the Sandbox', [0, 1]]]) {
  const l = S.allLevels(level).find((x) => x.id === id); S.setLevel(l);
  for (const n of pick) {
    const c = l.crawls[n], worst = { along: 0, sway: 0, turn: 0 };
    for (const [from, to] of [[c[0], c.at(-1)], [c.at(-1), c[0]]]) for (const how of ['along', 'sway', 'turn']) {
      const flat = Math.hypot(to[0] - from[0], to[2] - from[2]), on = (p, k) => [p[0] + (to[0] - from[0]) / flat * k, p[1] + 0.02, p[2] + (to[2] - from[2]) / flat * k], e = { p: on(from, -2.5), v: [0, 0, 0], ground: true, low: false }, goal = on(to, 2.5), cam = camera();
      const head = Math.atan2(from[0] - to[0], from[2] - to[2]), steep = Math.atan2(to[1] - from[1], flat - 3); let pitch = 0, was = null, drawn = null, blinks = 0, hidden = 0, all = 0;
      for (let i = 0; i < 60; i++) cam(e, head, 0);
      for (let t = 0; Math.hypot(e.p[0] - goal[0], e.p[2] - goal[2]) > 0.6; t += DT) {
        assert(t < 7, `${name}, tunnel ${n + 1}: stuck at ${e.p}`);
        pitch = lerp(pitch, inCrawl(l.crawls, e.p) ? steep : 0, 1 - Math.exp(-6 * DT)); // they look up or down the slope as they come to it
        const yaw = head + (how === 'sway' ? 0.25 * Math.sin(t * 3) : how === 'turn' ? t * 3 : 0), up = pitch + (how === 'sway' ? 0.12 * Math.sin(t * 4.3) : 0), rel = Math.atan2(e.p[0] - goal[0], e.p[2] - goal[2]) - yaw;
        S.move(e, { f: Math.cos(rel), s: -Math.sin(rel), jump: false, crouch: true, yaw }, DT); const { at, eye, k } = cam(e, yaw, up), off = sub(at, eye), where = `${name}, tunnel ${n + 1}, ${how}, ${t.toFixed(2)} s, at ${e.p.map((v) => v.toFixed(1))}`;
        if (was && lowTunnel(S.slots, e.p)?.k > 0.3) { const j = len(sub(off, was)); worst[how] = Math.max(worst[how], j); assert(j < MOST[how], `${where}: the camera jumps by ${j} m`); }
        was = off; const far = len(off), now = far > (drawn ? NEAR - 0.1 : NEAR + 0.05); if (drawn !== null && now !== drawn) blinks++; drawn = now; all++; if (!now) hidden++;
        if (k < 1) continue; // in there: in the open, clear of the walls, the roof and the floor, and with nothing between it and the head
        for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) assert(S.rayWorld(at, d) > 0.1, `${where}: the camera is at a wall, ${at}`);
        const v = sub(at, eye), m = len(v); if (m > 0.05) assert(S.rayWorld(eye, v.map((x) => x / m)) > m - 0.02, `${where}: something is between the head and the camera at ${at}`);
      }
      if (how !== 'turn') assert(!blinks && !hidden, `${name}, tunnel ${n + 1}, ${how}: the own figure was gone in ${hidden} of ${all} pictures`); else assert(blinks <= 10, `${blinks} blinks in two turns`);
    }
    console.log(`${name}, tunnel ${n + 1}: the camera moves ${Object.entries(worst).map(([k, v]) => `${v.toFixed(2)} m (${k})`).join(', ')} at most from one picture to the next`);
  }
}
{ // and nowhere else does anything change
  S.setLevel(S.allLevels(level).find((x) => x.id === 'sandbox')); const eye = [0, 0.85, 50], s = stand(eye, 1, 0); assert.deepEqual(within(s, eye, [0, 0, 50], 1, 1), { ...s, k: 0, hold: s.room }); const p = [37, 0.02, 0], t = [37, 0.87, 0]; assert(within(stand(t, 0, 0), t, p, 0, 0).k === 0, 'not for somebody who stands');
}
