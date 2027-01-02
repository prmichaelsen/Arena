// The Dash Beam's mark on the ground (public/dash-mark.js): it lies where a fired dash ends, as wide as the blades reach there, and it is seen only when it should be.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
import { dashEnd, layMark, dashMark } from './public/dash-mark.js';
import { ACROSS, DEEP, LINE, ROW } from './public/ground-line.js';
S.checkLevel(level);
const w = level.weapons.dash, TALL = 1.8, at = new Float32Array(LINE * 3), line = new Float32Array(LINE * 3);
const box = (min, max) => ({ min, max, c: 0 }), floor = box([-200, -1, -200], [200, 0, 200]);
const flat = (...boxes) => ({ ...level, levels: undefined, id: 'flat', name: 'Flat', boxes: [floor, ...boxes], pads: [], items: [], spawns: [[150, 0, 150]], noBots: true });
const near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
const point = (i, j = 0) => { const n = (i * ROW + j) * 3; return { p: [...at.slice(n, n + 3)], clear: line[n + 2] }; };
const mark = (p, d, more = {}) => { const e = { p: [...p], v: [0, 0, 0], ...more }, end = dashEnd(e, w, d); layMark(end, w, [p[0], p[1] + S.EYE, p[2]], TALL, at, line); assert.deepEqual(e, { p, v: [0, 0, 0], ...more }, 'trying it out leaves the body alone'); return { end, mid: point(ACROSS / 2), left: point(0), right: point(ACROSS) }; };

const real = Date.now; let now = real(); Date.now = () => now;
try {
  // against the server's own dashes: where the body ends up, and who at its end is hit by the blades
  const wall = box([-40, 0, -9], [-10, 6, -8]), l = flat(wall, box([-100, 0, 20], [-60, 3, 60])), st = { level: 'flat', bots: 0 }, sim = create(st, l, { cast() {}, send() {} });
  const join = (name) => { const { id } = sim.join(name, name); sim.enter(id, false); return st.players[id]; }, me = join('Dasher'), foe = join('Foe');
  const fire = (p, d, swift, other = [150, 0, 100]) => {
    now += 5000; Object.assign(me, { p: [...p], v: [0, 0, 0], dash: null, hp: 100, dead: false, ammo: { dash: 5 }, has: swift ? { speed: now + 60000 } : {} }); Object.assign(foe, { p: [...other], v: [0, 0, 0], hist: [], hp: 1000, dead: false });
    sim.message(me.id, { t: 'fire', w: 'dash', d }); assert(me.dash, 'it dashed'); let n = 0, last; while (me.dash && n++ < 120) { now += 1000 / 60; sim.tick(1 / 60, now); last = [...me.p]; } return { p: last, hit: foe.hp < 1000 };
  };
  const cases = { level: [[0, 1e-4, 0], 0, false, 18], 'level, with speed': [[0, 1e-4, 0], 0, true, 36], 'aimed down on the ground': [[0, 1e-4, 0], -0.7, false, 18], 'a strike from the air': [[0, 6, 0], -0.6, false], 'a strike with speed': [[0, 6, 0], -0.6, true], 'a steep strike': [[0, 9, 0], -1.0, false], upward: [[0, 1e-4, 0], 0.4, false], 'at a wall': [[-25, 1e-4, 0], 0, false, 8 - S.HALF] };
  const told = [];
  for (const [name, [p, pitch, swift, far]] of Object.entries(cases)) {
    const d = S.dir(0, pitch), m = mark(p, d, { swift }), r = fire(p, d, swift);
    near(Math.hypot(m.mid.p[0] - r.p[0], m.mid.p[2] - r.p[2]), 0, 0.15, `${name}: the middle of the mark is where the dash ends`); near(m.mid.p[1], 0.04, 1e-4, `${name}: on the floor`);
    if (far) near(Math.hypot(m.mid.p[0] - p[0], m.mid.p[2] - p[2]), far, 0.15, `${name}: how far`);
    told.push(`${name} ${Math.hypot(m.mid.p[0] - p[0], m.mid.p[2] - p[2]).toFixed(1)} m`);
  }
  { // the width: a body near a tip at the end of the dash is hit, and one past it is not
    const p = [0, 1e-4, 0], d = S.dir(0, 0), m = mark(p, d); near(m.left.p[0], -5, 0.01, 'left tip'); near(m.right.p[0], 5, 0.01, 'right tip'); for (const t of [m.left, m.right]) near(t.p[2], -16, 0.05, 'the tips are 2 m behind the middle'); near(m.mid.p[2], -18, 0.05, 'the middle');
    const reach = (z) => { let out = 0; for (let x = 0; x < 9; x += 0.05) if (fire(p, d, false, [x, 1e-4, z]).hit) out = x; return out - S.HALF - 0.25; }; // 0.25: how much bigger sim.js makes a body for it
    let most = 0; for (const z of [-15, -15.5, -16, -16.5]) most = Math.max(most, reach(z)); near(most, m.right.p[0], 0.35, 'as wide as the server lets the blades hit'); told.push(`blades ${most.toFixed(1)} m to a side, mark ${m.right.p[0].toFixed(1)} m`);
    for (let i = 0; i <= ACROSS; i++) { const { p: [x, , z] } = point(i); near(z, -18 + 2 * (x / 5) ** 2, 0.1, 'bent as the blades are'); }
  }
  console.log(told.join(', '));
} finally { Date.now = real; }

{ // a wall beside the end cuts the blade and the mark; over an edge the mark stops; over an abyss there is none
  S.setLevel(flat(box([2, 0, -40], [3, 6, 0]))); let m = mark([0, 1e-4, 0], S.dir(0, 0)); assert(m.right.p[0] > 1.7 && m.right.p[0] <= 2.01 && m.left.p[0] < -4.9, `cut at the wall: ${m.right.p[0]}`);
  S.setLevel({ ...flat(), boxes: [box([-50, -1, -50], [2, 0, 50]), box([2, -21, -50], [50, -20, 50])] }); m = mark([0, 1e-4, 0], S.dir(0, 0)); near(m.right.p[1], -19.96, 1e-3, 'the floor far below'); for (let i = 0; i < ACROSS; i++) { const a = point(i), b = point(i + 1); assert(Math.abs(a.p[1] - b.p[1]) < 1 || (!a.clear && !b.clear) || a.clear * b.clear === 0, 'nothing hangs over the edge'); } assert(m.left.clear === 1 && m.mid.clear > 0.9 && m.right.clear < 0.5, 'fainter far below');
  S.setLevel({ ...flat(), boxes: [box([-50, -1, -5], [50, 0, 50]), box([-50, -1, -90], [50, 0, -80])] }); m = mark([0, 1e-4, 0], S.dir(0, 0)); for (let i = 0; i <= ACROSS; i++) for (let j = 0; j <= DEEP; j++) assert.equal(point(i, j).clear, 0, 'nothing below');
  for (const a of [at, line]) assert(a.every(Number.isFinite));
}
{ // on every level, from every start, in the Sandbox too: numbers, and nothing under the floor of where the dash ends
  let n = 0, t = 0;
  for (const l of S.allLevels(level)) { S.setLevel(l); for (const s of l.spawns) for (let y = 0; y < 8; y++) for (const pitch of [0, -0.5, 0.3]) for (const swift of [false, true]) {
    const p = [s[0], s[1] + 0.01, s[2]], t0 = performance.now(), m = mark(p, S.dir(y * Math.PI / 4, pitch), { swift }); t += performance.now() - t0; n++;
    assert(at.every(Number.isFinite) && line.every((x) => x >= -1 && x <= 1), `${l.id} at ${p}`); if (m.mid.clear) assert(m.mid.p[1] < m.end.p[1] + 1.2, `${l.id}: over the head of whoever dashes`);
  } }
  assert(n > 2000); console.log(`${n} marks on all levels, ${(t / n).toFixed(2)} ms each`);
}
{ // what is drawn: nothing without the gun, it comes up once it is ready, goes when it is fired, and is not worked out again while nobody moves
  S.setLevel(flat()); const scene = new THREE.Scene(), m = dashMark(scene), aim = (yaw = 0) => ({ me: { p: [0, 1e-4, 0], v: [0, 0, 0] }, w, d: S.dir(yaw, 0), yaw, eye: [0, 1.6, 0] }), show = () => m.mesh.material.uniforms.show.value;
  m.frame(0.016, null); assert.equal(scene.children.length, 0, 'nothing before the gun is in hand'); for (let i = 0; i < 15; i++) m.frame(0.016, aim()); assert(m.mesh.visible && show() === 1);
  const v = m.mesh.geometry.attributes.position.version; m.frame(0.016, aim()); assert.equal(m.mesh.geometry.attributes.position.version, v, 'standing still costs nothing'); m.frame(0.016, aim(0.1)); assert.equal(m.mesh.geometry.attributes.position.version, v + 1);
  for (let i = 0; i < 8; i++) m.frame(0.016, null); assert(!m.mesh.visible, 'gone'); assert.equal(scene.children.length, 1);
}
{ // the page asks for it only for whoever holds a gun that can dash and is ready, and tells nobody else
  const page = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'), ask = page.split('\n').find((x) => x.includes('the floor mark of the Dash Beam'));
  for (const need of ["w.kind === 'dash'", 'alive', '!over', '!watching', '!ride', '!me.dash', 'usable(weapon)', 'now >= ready']) assert(ask.includes(need), need);
  assert(S.allLevels(level).find((l) => l.id === 'sandbox').items.some((i) => i.gun === 'dash'), 'the Sandbox has the gun to try it with');
}
S.setLevel(level); console.log('the Dash Beam\'s mark ok');
