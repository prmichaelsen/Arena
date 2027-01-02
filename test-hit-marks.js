// @scry.entry
// id: code.arena-hit-marks-test~92a8a637
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "hit-marks", "damage-direction", "topic:testing", "testing"]
// summary: >
//   Checks the red marks that show where you were shot from in ArenaCraft: real shots in a room from ahead, both sides and behind, a rocket's splash, a rocket
//   of your own, a fall, several shooters at once, the room setting, and the place of a mark on every size of screen. Also: test-hit-marks.js, edge-marks.js, hitmarks.
// rationale: >
//   Without it a change of the sign of an angle or of who is told would point people the wrong way, and no other test would see it.
// applies: >
//   changing edge-marks.js, changing hurt() or explode() in sim.js
// seeded_questions:
//   - "What checks the damage direction marks?"
//   - "test-hit-marks.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import { BOW, LASTS, MOST, bearing, edgeMarks, hitMarks, oval } from './public/edge-marks.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60, deg = (a) => Math.round(a * 180 / Math.PI) + 0, off = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
// just enough of a page for the drawing
const made = []; globalThis.document = { createElementNS: (ns) => { const el = { style: {}, at: {}, kids: [], namespaceURI: ns, setAttribute: (k, v) => { el.at[k] = v; }, append: (x) => { el.kids.push(x); x.up = el; }, remove: () => { el.up.kids = el.up.kids.filter((x) => x !== el); }, replaceChildren: () => { el.kids = []; } }; made.push(el); return el; } };
globalThis.innerWidth = 1440; globalThis.innerHeight = 900;
const page = (me) => { const root = document.createElementNS(''), edges = edgeMarks(root); return { root, edges, hits: hitMarks(edges, me) }; };

const flat = { ...level, id: 'flat', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }, { min: [-6, 0, 40], max: [6, 6, 41], c: 0 }], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function room(st = {}) {
  const log = [], all = { bots: 0, ...st }, game = create(all, flat, { send: (to, m) => log.push({ to, ...JSON.parse(JSON.stringify(m)) }), cast: () => {} });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return all.players[id]; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  const put = (p, at) => Object.assign(p, { p: [...at], v: [0, 0, 0], hp: 1000, dead: false, hist: [], ready: 0, cool: {}, bars: {}, dash: null, charging: null, has: {} });
  const fire = (p, w, to) => { const o = [p.p[0], p.p[1] + S.eyeUp(p), p.p[2]], d = to.map((x, i) => x - o[i]), n = Math.hypot(...d); p.ammo = { [w]: 5 }; game.message(p.id, { t: 'fire', w, d: d.map((x) => x / n) }); };
  const ouches = (p) => log.filter((m) => m.t === 'ouch' && m.to === p.id);
  return { st: all, game, log, join, run, put, fire, ouches };
}
const AROUND = { ahead: 0, 'on the right': 90, behind: 180, 'on the left': -90 };
// who stands `a` degrees to the right of straight ahead of somebody at 0, 0 who looks along `yaw`
const stand = (a, yaw, far = 20) => { const d = S.dir(yaw - a * Math.PI / 180, 0); return [d[0] * far, 0.01, d[2] * far]; };

{ // real shots, from every side and whichever way the victim looks
  const r = room(), me = r.join('Me'), foe = r.join('Foe');
  for (const gun of ['rail', 'rocket', 'shotgun'].filter((g) => level.weapons[g])) for (const [name, a] of Object.entries(AROUND)) for (const yaw of [0, 1, -2.5]) {
    r.log.length = 0; r.st.rockets = []; r.put(me, [0, 0.01, 0]); r.put(foe, stand(a, yaw, 8)); me.yaw = yaw; r.fire(foe, gun, [0, 1, 0]);
    if (gun === 'rocket') foe.p = stand(a + 90, yaw, 8); // it runs on while the rocket flies: the mark stays where it was fired
    r.run(0.8); const [hit] = r.ouches(me); assert(hit?.from, `${gun} ${name}: a hit that says where from`);
    const { root, edges, hits } = page(() => ({ p: [0, 0.01, 0], yaw })); hits.hit(hit.from, 0); edges.frame(0);
    assert.equal(root.kids.length, 1); assert(off(deg(hits.marks[0]), a) <= 1, `${gun} ${name} with yaw ${yaw}: ${deg(hits.marks[0])}`);
    const [, x, y] = root.kids[0].style.transform.match(/translate\((-?[\d.]+)px,(-?[\d.]+)px\)/).map(Number);
    if (a === 0) assert(y < -300 && Math.abs(x) < 15); if (a === 180) assert(y > 300 && Math.abs(x) < 15); if (a === 90) assert(x > 500 && Math.abs(y) < 15); if (a === -90) assert(x < -500 && Math.abs(y) < 15);
  }
  // splash: a rocket that goes off on the wall behind me still points to who fired it, ahead
  r.log.length = 0; r.st.rockets = []; r.put(me, [0, 0.01, 38.5]); r.put(foe, [3, 0.01, 20]); r.fire(foe, 'rocket', [1.5, 1, 40]); r.run(1.5);
  const [splash] = r.ouches(me); assert(splash, 'the blast reached me'); assert.equal(r.st.rockets.length, 0); assert.deepEqual(splash.from, [3, 0.01, 20]);
  // my own rocket hurts and shows nothing, and so does a fall, even when somebody knocked me off
  r.log.length = 0; r.put(me, [0, 0.01, 0]); r.put(foe, [80, 0.01, 0]); r.fire(me, 'rocket', [0, 0, -0.1]); r.run(0.3); assert(me.hp < 1000); assert.equal(r.ouches(me).length, 1); assert.equal(r.ouches(me)[0].from, undefined, 'a rocket jump');
  for (const shoved of [null, { by: foe.id, at: now }]) { r.log.length = 0; r.put(me, [200, S.LOST - 5, 0]); me.hp = 100; me.shoved = shoved; r.run(0.05); assert(me.dead); assert.equal(r.ouches(me).length, 1); assert.equal(r.ouches(me)[0].from, undefined, 'a fall'); r.run(2.5); }
  // the setting: only the host's, and with it off nobody is told where from
  const shot = () => { r.log.length = 0; r.put(me, [0, 0.01, 0]); r.put(foe, [0, 0.01, -8]); r.fire(foe, 'rail', [0, 1, 0]); r.run(0.1); return r.ouches(me)[0]; };
  assert(shot().from, 'on at first'); r.game.message(foe.id, { t: 'dials', set: { hitmarks: 0 } }); assert(shot().from, 'not for a guest to change');
  r.game.message(me.id, { t: 'dials', set: { hitmarks: 0 } }); assert.equal(r.st.dials.hitmarks, 0); assert.equal(shot().from, undefined); assert(!('from' in shot()));
  r.game.message(me.id, { t: 'dials', set: { hitmarks: 1 } }); assert(shot().from);
}
{ // a bot that shoots me is shown too
  const r = room({ bots: 1, skill: 'brutal' }), me = r.join('Me'); let told = null;
  for (let i = 0; i < 90 && !told; i++) { const bot = Object.values(r.st.players).find((p) => p.bot); if (bot && !bot.dead && !me.dead) { me.p = [0, 0.01, 0]; if (i % 10 === 0) bot.p = [0, 0.01, -15]; } r.run(0.5); told = r.ouches(me).find((m) => m.from); }
  assert(told, 'a bot hit me and I was told from where');
}
{ // several at once, turning, running, fading
  let p = [0, 0, 0], yaw = 0; const { root, edges, hits } = page(() => ({ p, yaw })), at = () => hits.marks.map(deg).sort((a, b) => a - b);
  hits.hit([0, 0, -20], 0); hits.hit([20, 0, 0], 10); hits.hit([-20, 0, 0], 20); edges.frame(20); assert.equal(root.kids.length, 3); assert.deepEqual(at(), [-90, 0, 90]);
  hits.hit([3, 0, -20], 30); edges.frame(30); assert.equal(root.kids.length, 3, 'about the same side: the same mark'); assert.deepEqual(at(), [-90, 9, 90]);
  yaw = Math.PI / 2; assert.deepEqual(at(), [0, 99, 180], 'I turned left, they all go right'); yaw = 0;
  p = [3, 0, -40]; assert(hits.marks.some((a) => off(deg(a), 180) < 1), 'I ran past it, so it is behind me'); p = [3, 0, -20]; assert(hits.marks.every(Number.isFinite)); p = [0, 0, 0];
  const seen = []; for (let t = 30; t <= 30 + LASTS + 20; t += 10) { edges.frame(t); seen.push(root.kids.length); } assert(seen.at(-1) === 0 && edges.count === 0, 'gone after 1.5 s'); assert(seen.at(-10) >= 1);
  hits.hit([0, 0, -20], 9000); edges.frame(9000); const first = +root.kids[0].style.opacity; edges.frame(9000 + LASTS * 0.9); assert(+root.kids[0].style.opacity < first / 2 && first < 1, 'it fades');
  for (let i = 0; i < 12; i++) hits.hit([20 * Math.sin(i / 12 * 2 * Math.PI), 0, -20 * Math.cos(i / 12 * 2 * Math.PI)], 20000 + i); edges.frame(20012); assert.equal(root.kids.length, MOST, 'never more than that');
  edges.clear(); assert.equal(root.kids.length, 0); hits.hit([0.1, 9, 0], 30000); edges.frame(30000); assert.equal(root.kids.length, 0, 'from right above there is no side to point to');
  // other marks: a key of their own starts the same one again
  edges.show({ key: 'x', angle: -Math.PI / 2, color: '#fff', inset: 10 }, 40000); edges.show({ key: 'x', angle: -Math.PI / 2, color: '#fff', inset: 10 }, 40500); edges.frame(40500 + 1400); assert.equal(root.kids.length, 1); edges.clear();
}
// on every screen the whole mark is in sight and far from the crosshair
for (const [w, h] of [[1440, 900], [3440, 1440], [1080, 1920], [844, 390], [390, 844], [320, 568]]) {
  const small = Math.min(w, h) < 560, inset = small ? 46 : 104, half = 44 * (small ? 0.7 : 1);
  for (let a = 0; a < 360; a += 5) { const [x, y] = oval(a * Math.PI / 180, w, h, inset), d = Math.hypot(x, y); assert(off(deg(Math.atan2(x, -y)), a) <= 1, 'in the direction it points'); assert(Math.abs(x) + half <= w / 2 + 1 && Math.abs(y) + 12 <= h / 2, `${w}x${h} at ${a}: ${x}, ${y}`); assert(d > 110, `${w}x${h} at ${a}: ${d} px from the crosshair`); }
}
assert.equal(deg(bearing([0, 0, 0], 0, [5, 0, 0])), 90);
{ const html = fs.readFileSync(new URL('public/index.html', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'); assert.match(html, /<div class="hud" id="edges">/); assert.match(game, /if \(m\.from\) hitsFrom\.hit\(m\.from\)/); assert.match(game, /edges\.frame\(now\)/); assert(BOW.length < 120); }
console.log('hit marks ok: ahead, both sides, behind, splash, own rockets, falls, bots, several at once, the setting, six screens');
process.exit(0);
