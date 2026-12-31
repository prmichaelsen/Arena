// The third-person camera (public/third.js): it stays out of walls, a shot lands under the crosshair, and zooming is
// first person. `node test-third.js`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from './public/shared.js';
import { stand, under, shot, views, FOOT, SEAT } from './public/third.js';
import { create } from './sim.js';
import level from './level.js';

const EYE = (p) => [p[0], p[1] + S.EYE, p[2]], sub = (a, b) => a.map((x, i) => x - b[i]), len = (v) => Math.hypot(...v), on = (o, d, t) => o.map((x, i) => x + d[i] * t);
const sees = (a, b) => { const v = sub(b, a), l = len(v); return l < 1e-6 || S.rayWorld(a, v.map((x) => x / l)) >= l - 1e-6; };

// which view: the setting, and first person while zooming
assert.equal(views('third'), true); assert.equal(views('first'), false);
for (const zooming of [1, 2]) assert.equal(views('third', { zooming }), false, 'zooming goes first person');
assert.equal(views('third', { zooming: 0 }), true, 'and back after'); assert.equal(views('third', { driving: true }), false); assert.equal(views('third', { watching: true }), false);

const levels = S.allLevels(level);
{ // in the open: over the right shoulder and behind; at a wall: closer, and never through it
  const wall = (z) => (o, d) => (d[2] > 1e-9 ? Math.max(0, (z - o[2]) / d[2]) : Infinity), eye = [0, 1.6, 0]; // a wall behind someone who looks along -z
  const open = stand(eye, 0, 0, FOOT, () => Infinity);
  assert.equal(open.room, FOOT.back); assert(open.at[0] > 0.5 && open.at[1] > eye[1] && open.at[2] > 2.5);
  let last = Infinity;
  for (const z of [4, 2.5, 1.5, 1, 0.5]) { const s = stand(eye, 0, 0, FOOT, wall(z)); assert(s.at[2] < z - 0.25, `inside the wall at ${z}`); assert(s.room <= last); last = s.room; }
  assert(last < 0.3, 'right at the shoulder with a wall at your back');
}
let looks = 0, moved = 0, blocked = 0, landed = 0;
for (const l of levels) { // everywhere people start or walk to, looking all round, standing and crouched
  S.setLevel(l);
  for (const p of [...l.spawns, ...l.items.map((i) => i.p)]) for (const up of [S.EYE, S.LOW_EYE]) for (let yaw = 0; yaw < 6.28; yaw += Math.PI / 8) for (const pitch of [-1.5, -0.6, 0, 0.5, 1.4]) for (const place of [FOOT, SEAT]) {
    const eye = [p[0], p[1] + up, p[2]], s = stand(eye, yaw, pitch, place); looks++; if (s.room < place.back) moved++;
    if (S.rayWorld(eye, [0, 1, 0]) < 0.1) continue;
    assert(sees(eye, s.from) && sees(s.from, s.at), `${l.id}: the camera at ${s.at} is cut off from ${eye}, yaw ${yaw}, pitch ${pitch}`);
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) assert(S.rayWorld(s.at, d) > 0.02, `${l.id}: the camera at ${s.at} touches something, from ${eye}, yaw ${yaw}, pitch ${pitch}`);
    // the shot ends at the point under the crosshair, unless a wall is in its way
    const far = under(s.from, s.d, []), to = on(s.from, s.d, far), a = shot(eye, to), end = on(eye, a.d, Math.min(220, S.rayWorld(eye, a.d)));
    if (S.rayWorld(eye, a.d) < a.far - 0.35) { blocked++; continue; }
    if (far < 200) { landed++; assert(len(sub(end, to)) < 0.45 || S.rayWorld(eye, a.d) > a.far, `${l.id}: a shot at ${to} ends at ${end}`); }
  }
}
assert(moved > 100 && blocked > 10 && landed > 1000);

{ // against the server's own rules: with someone under the crosshair the shot hits them, and with their head under it, their head
  let now = Date.now(); Date.now = () => now;
  const flat = { ...level, boxes: [{ min: [-60, -1, -60], max: [60, 0, 60], c: 0 }], pads: [], items: [], spawns: [[50, 0, 50], [-50, 0, 50]], levels: [], vehicles: [] };
  const hits = [], state = { bots: 0 }; S.setLevel(flat);
  const game = create(state, flat, { cast() {}, send: (id, m) => { if (m.t === 'hit') hits.push(m); } });
  const add = (name) => { const { id } = game.join(name, name); game.enter(id, false); return state.players[id]; }, me = add('Me'), foe = add('Foe');
  let tries = 0, heads = 0, plain = 0;
  for (const low of [false, true]) for (const off of [2, 3, 6, 15, 30, 50]) for (const x of [-0.35, 0, 0.35]) for (const h of low ? [0.3, 0.8] : [0.3, 1.1, 1.57]) for (const mine of [false, true]) {
    const head = h === 1.57, spot = [head ? -0.03 : x, h, -off + (head ? -0.18 : 0)];
    Object.assign(me, { p: [0, 0.01, 0], low: mine, hist: [], ready: 0 }); Object.assign(foe, { p: [0, 0.01, -off], low, yaw: 0, hp: 1000, hist: [] });
    const eye = [0, 0.01 + S.eyeUp(me), 0]; let yaw = 0, pitch = 0, s; // turn until the crosshair, which is not in line with the eye, is on the spot
    for (let i = 0; i < 40; i++) { s = stand(eye, yaw, pitch); const v = sub(spot, s.from); yaw = Math.atan2(-v[0], -v[2]); pitch = Math.asin(v[1] / len(v)); }
    const aim = shot(eye, on(s.from, s.d, under(s.from, s.d, [foe]))).d, old = foe.hp; hits.length = 0; now += 9000;
    game.message(me.id, { t: 'fire', w: 'rail', d: aim }); tries++;
    assert(foe.hp < old, `missed at ${off} m, ${x} to the side and ${h} up`); if (head) { heads++; assert.equal(hits[0]?.h, 1, `no headshot at ${off} m`); }
    if (!head) { now += 9000; const hp = foe.hp; game.message(me.id, { t: 'fire', w: 'rail', d: s.d }); if (foe.hp === hp) plain++; } // the same without the correction
  }
  assert(plain > 10, 'shooting along the line of sight instead would miss up close');
  // a wall between the gun and the crosshair's point: the shot ends there
  const wall = { min: [-3, 0, -3], max: [0.35, 3, -2.8], c: 0 }; S.setLevel({ ...flat, boxes: [...flat.boxes, wall] });
  const eye = [0, 1.61, 0], s = stand(eye, 0, 0), a = shot(eye, on(s.from, s.d, under(s.from, s.d, [{ p: [0.62, 0, -20] }])));
  const wallAt = S.rayWorld(eye, a.d);
  assert(a.far > 19 && Math.abs(wallAt - 2.8) < 0.1, `past the corner for the camera, stopped by it for the gun: ${wallAt}`);
}
// the page shows no mark for that and never dims the crosshair: the originator wants only the +
for (const f of ['game.js', 'index.html']) { const page = readFileSync(new URL(`./public/${f}`, import.meta.url), 'utf8'); assert(!/id="stop"|\$\('stop'\)|\$\('cross'\)\.style\.opacity/.test(page), `${f}: only the crosshair in the middle`); }
console.log(`third-person tests passed (${looks} views, ${moved} with the camera moved in, ${blocked} with the shot stopped short)`);
