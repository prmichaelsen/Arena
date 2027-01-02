// @scry.entry
// id: code.arena-test-firefight-page~d5a19b3c
// kind: code
// status: active
// weight: 0.35
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "test", "hud", "sounds"]
// summary: >
//   Test of what ArenaCraft's page shows of the firefight: that the vein's front is drawn within a metre of where the server has it, nests that open before a wave and only those
//   it uses, the marks on the last five creatures, the warnings, the line with lives and vein, the end table, a teammate's eyes, and the creatures' sounds with their side,
//   their distance and their limit. Also: test-firefight-page.js.
// applies: >
//   changing firefight-page.js, firefight-vein.js or creature-sounds.js
// seeded_questions:
//   - "Is the drawn front of the vein where the server has it?"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as S from './public/shared.js';
import level from './level.js';
import { announcer } from './public/announcer.js';
import { KINDS } from './public/creature-kinds.js';
import { SOUNDS, creatureSounds, heard } from './public/creature-sounds.js';
import { WAVES, along, lengthOf } from './public/firefight.js';
import { LAST, fireMarks, fireNews, lifeText, near, ranks, reason, teammate } from './public/firefight-page.js';
import { course, mawOf, veinGeometry, veinLook } from './public/firefight-vein.js';

globalThis.document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) }; // for the picture of the glow
const all = S.allLevels(level), yard = all.find((l) => l.id === 'firefight-yard'), box = all.find((l) => l.id === 'sandbox');
S.setLevel(yard);
// where the server has the front: front() in mode-firefight.js
const serverFront = (m) => { const p = along(yard.vein, m), d = S.rayWorld([p[0], p[1] + 1.5, p[2]], [0, -1, 0]); return d < 6 ? [p[0], p[1] + 1.5 - d, p[2]] : p; };
const gm = (o) => ({ wave: 1, of: WAVES.length, foes: 9, coming: 4, lives: 6, front: 6, rest: 0, down: [], ...o });
{ // the vein
  const scene = new THREE.Scene(), v = veinLook(scene, yard, S.rayWorld), long = lengthOf(yard.vein); assert(Math.abs(v.long - long) < 1e-6); let t = 0, worst = 0;
  // fed at the most that 24 creatures can, and shrinking between waves; the page hears of it 20 times a second
  let m = 6, told = 6; for (let i = 0; i < 60 * 40; i++) { t += 1000 / 60; m = Math.max(6, Math.min(long, m + (i < 1500 ? 24 * 25 / 60 : -2) / 60)); if (i % 3 === 0) told = Math.round(m * 10) / 10; v.frame(gm({ front: told }), 1 / 60, t); const a = v.at, b = serverFront(m); worst = Math.max(worst, Math.hypot(...a.map((x, k) => x - b[k]))); }
  assert(worst < 1, `the front is drawn ${worst.toFixed(2)} m from where it is`);
  v.frame(gm({ front: 90 }), 1 / 60, t += 16); v.frame(null, 1 / 60, t += 16); assert(!v.group.visible); v.frame(gm({ front: 6 }), 1 / 60, t += 16); assert(Math.abs(v.front - 6) < 0.01, 'a new match begins with a short one');
  for (const plain of [false, true]) { const g = veinGeometry(course(yard.vein, S.rayWorld), S.rayWorld, plain), p = g.attributes.position; assert([...p.array, ...g.attributes.normal.array].every(Number.isFinite)); assert(g.index.count / 3 < (plain ? 10000 : 20000), `${g.index.count / 3} triangles`); let off = 0; for (let i = 0; i < p.count; i++) { const q = along(yard.vein, Math.min(long, g.attributes.far.getX(i))); off = Math.max(off, Math.hypot(p.getX(i) - q[0], p.getZ(i) - q[2])); } assert(off < 8.5, `something of the vein is ${off} m from its line`); }
  // nests: open before the creatures come, only those that the wave uses, and shut when all are out
  const run = (o, s) => { for (let i = 0; i < s * 60; i++) v.frame(gm(o), 1 / 60, t += 1000 / 60); return [...v.open].slice(0, yard.nests.length).map((x) => Math.round(x * 10) / 10); }, late = yard.nests.findIndex((n) => n.from === 3); assert(late >= 0);
  assert.deepEqual(run({ wave: 0, rest: 9000, coming: 0 }, 3), [0, 0, 0, 0]); const first = run({ wave: 0, rest: 2000, coming: 0 }, 2); assert.deepEqual(first, [1, 1, 1, 0]); assert.deepEqual(run({ wave: 1, coming: 5 }, 2), first); assert.deepEqual(run({ wave: 1, coming: 0 }, 2), [0, 0, 0, 0], 'they stay open though nobody comes any more');
  assert.equal(run({ wave: 2, rest: 2000, coming: 0 }, 2)[late], 1, 'the labyrinth opens before wave 3'); assert.equal(run({ wave: 9, rest: 2000, coming: 0 }, 2).some(Boolean), false);
  for (const n of yard.nests) { assert(v.nestAt(n.p) && !v.nestAt([n.p[0] + n.wide, 0, n.p[2]])); assert(mawOf(n) < n.wide / 2); }
  v.dispose(); assert.equal(scene.children.length, 0); console.log(`the vein's front is drawn at most ${worst.toFixed(2)} m from where the server has it; nests open in time`);
}
{ // the Sandbox has one to look at, and no firefight
  assert(box.showVein && !box.vein && !box.nests); S.setLevel(box); const v = veinLook(new THREE.Scene(), box.showVein, S.rayWorld, { show: true }); let lo = 99, hi = 0, wide = 0; for (let t = 0; t < 24000; t += 16) { v.frame(null, 0.016, t); lo = Math.min(lo, v.front); hi = Math.max(hi, v.front); wide = Math.max(wide, v.open[0]); } assert(v.group.visible && lo < 2 && hi > v.long - 0.5 && wide === 1);
  for (const p of course(box.showVein.vein, S.rayWorld)) assert(Math.abs(p.at[1]) < 0.05, `the Sandbox's vein is not on the floor at ${p.at}`); S.setLevel(yard);
}
{ // marks: the front always, the last creatures from five on, wherever they are; not those of a pen, and none in a pause
  const people = new Map([[1, {}], ...[2, 3, 4, 5, 6, 7].map((id) => [id, { beast: 'larva' }]), [8, { beast: 'crab', pen: '0:1' }], [9, { beast: 'small', dead: true }]]), at = [1, 2, 3], foes = (g) => fireMarks(g, at, people).filter((m) => m.k === 'foe');
  assert.deepEqual(fireMarks(gm(), at, people), [{ k: 'vein', p: at }]); assert.equal(foes(gm({ foes: LAST + 1 })).length, 0); assert.deepEqual(foes(gm({ foes: 5 })).map((m) => m.by), [2, 3, 4, 5, 6]); assert.equal(foes(gm({ foes: 3, rest: 500 })).length, 0); { const eye = { x: 0, y: 0, z: 0 }; people.get(5).snaps = [{ p: [1, 0, 0] }]; for (const k of [2, 3, 4, 6, 7]) people.get(k).snaps = [{ p: [9 + k, 0, 0] }]; assert.deepEqual(fireMarks(gm({ foes: 5 }), at, people, eye, true).slice(1).map((m) => m.by), [5, 2], 'on a small screen the two nearest'); } assert.equal(foes(gm({ wave: 0, foes: 0 })).length, 0);
}
{ // warnings: each is large and said, and two that come at once do not cover each other
  const n = (what, o) => fireNews({ what, ...o }); assert.equal(n('wave', { n: 3 }).big, 'Wave 3'); assert.equal(n('wave', { n: WAVES.length }).big, 'The last wave'); assert.equal(n('clear', { n: WAVES.length }), null); assert.equal(n('clear', { n: 4 }).big, 'Wave 4 cleared'); assert.equal(n('nest', { name: 'Labyrinth' }).big, 'The labyrinth has opened'); assert(n('nest', { name: 'Labyrinth' }).wait > n('wave', { n: 3 }).ms);
  for (const e of [n('wave', { n: 1 }), n('clear', { n: 1 }), n('nest', { name: 'X' }), n('near'), n('lives')]) assert(e.tell === e.big && e.ms > 1000); assert.equal(n('something new'), null);
  assert.equal(reason({ why: 'vein', wave: 6 }), 'Lost in wave 6 of 9: the vein reached your base'); assert.match(reason({ why: 'lives', wave: 2 }), /Lost in wave 2 of 9: .* out of lives/); assert.equal(reason({ why: 'waves', wave: 9 }), 'Won: all 9 waves cleared');
}
{ // the line and the end table
  assert.deepEqual(lifeText(gm({ lives: 1, front: 38.7 }), 1, 134.8), { out: '', lives: '1 life', vein: '38 of 135 m' }); assert.equal(lifeText(gm({ lives: 0, down: [1] }), 1, 134.8, 'Bob').out, "Out  ·  Bob's view"); assert.equal(lifeText(gm({ lives: 0, down: [2] }), 1, 134.8).lives, 'No lives');
  assert(!near(gm({ front: 100 }), 134) && near(gm({ front: 101 }), 134));
  const r = ranks({ did: { 1: [3, 120.4], 2: [9, 500], 4: [3, 300] } }, [{ id: 1, name: 'a' }, { id: 2, name: 'b' }, { id: 3, name: 'c' }, { id: 4, name: 'd' }]); assert.deepEqual(r.map((x) => [x.name, x.slain, x.health]), [['b', 9, 500], ['d', 3, 300], ['a', 3, 120], ['c', 0, 0]]);
}
{ // a teammate's eyes
  const e = teammate(), a = [5, {}], b = [6, {}]; assert.equal(e.of(null, 0), null); assert.equal(e.of([a, b], 10), null, 'first you see where you died'); assert.equal(e.of([a, b], 2000)[0], 5); assert.equal(e.of([a, b], 2100)[0], 5); e.next(); assert.equal(e.of([a, b], 2200)[0], 6); assert.equal(e.of([a, b], 2300)[0], 6); assert.equal(e.of([a], 2400)[0], 5, 'whoever dies is left'); assert.equal(e.of([], 2500), null); assert.equal(e.of([b], 2600)[0], 6);
  assert.equal(e.of(null, 2700), null); assert.equal(e.id, null); e.next(); assert.equal(e.of([a, b], 9000), null); assert.equal(e.of([a, b], 11000)[0], 5, 'a click while you were alive means nothing');
}
{ // sounds: each from its side, quieter further off, and never more steps than a page can play
  const made = []; const param = () => ({ value: 0, setValueAtTime(v) { assert(v > 0 && Number.isFinite(v)); this.value = v; }, exponentialRampToValueAtTime(v) { assert(v > 0 && Number.isFinite(v)); } }), node = (o = {}) => ({ connect: (x) => x, start() {}, stop() {}, ...o });
  const ac = { currentTime: 1, createGain: () => node({ gain: param() }), createStereoPanner() { const n = node({ pan: { value: 0 } }); made.push(n); return n; }, createOscillator: () => node({ frequency: param() }), createBufferSource: () => node(), createBiquadFilter: () => node({ frequency: param(), Q: { value: 1 } }) };
  const ear = { at: [0, 1.6, 0], right: [1, 0, 0] }; let on = true; const c = creatureSounds(() => (on ? { ac, to: node(), noise: {} } : null), () => ear);
  for (const name in SOUNDS) for (const k of Object.keys(KINDS)) assert(c.play(name, k, [5, 0, 0])); assert(made.every((n) => n.pan.value > 0.5)); made.length = 0; c.play('die', 'crab', [-5, 0, 0]); assert(made[0].pan.value < -0.5); assert(!c.play('die', 'crab', [60, 0, 0])); on = false; assert(!c.play('die', 'crab', [1, 0, 0])); on = true;
  assert(heard([4, 0, 0], ear).much > 2 * heard([20, 0, 0], ear).much); assert.equal(heard(ear.at, ear).side, 0);
  // a blade that goes up is heard once; a leap once; a walk step by step
  made.length = 0; const go = (n, f) => { for (let i = 0; i < n; i++) { f(i); c.frame(1 / 60); } return made.splice(0).length; };
  assert.equal(go(60, (i) => c.see(1, 'crab', [3, 0, 0], i > 10 && i < 40, 1 / 60)), 1); assert.equal(go(60, (i) => c.see(1, 'crab', [3 + i * 0.001, Math.max(0, Math.sin(i / 20) * 3), 0], false, 1 / 60)), 1); const steps = go(120, (i) => c.see(2, 'crab', [3, 0, i * 0.2 - 12], false, 1 / 60)); assert(steps >= 8 && steps <= 12, `${steps} steps on 24 m`);
  const many = go(300, (i) => { for (let k = 0; k < 24; k++) c.see(100 + k, 'larva', [k, 0, (i * 0.15) % 3], false, 1 / 60); }); assert(many > 20 && many <= 5 * 14 + 5, `${many} steps in five seconds`);
  console.log(`sounds: a crab takes ${steps} steps on 24 m, 24 larvae are heard with ${many} in 5 s`);
}
{ // what is said: by the browser's own voice, once nobody is speaking, and only the newest; without such a voice a recording stands in where there is one
  const said = [], timers = []; let clock = 0; class Words { constructor(t) { this.text = t; } } const speech = (voices) => ({ getVoices: () => voices, speak(u) { said.push(u.text); u.onend(); }, cancel() {} }), run = (ms) => { for (const end = clock + ms; clock < end; clock += 20) for (const t of timers.splice(0)) (t.at <= clock ? t.f() : timers.push(t)); };
  const make = (voices, on = true) => announcer({ ac: () => null, sound: () => (on ? { ac: {}, out: {}, volume: 1 } : null), after: (f, ms) => timers.push({ f, at: clock + ms }), now: () => clock, speech: speech(voices), Words }), own = [{ localService: true, lang: 'en-US', default: true }];
  const a = make(own); a.tell('Wave 1'); run(500); a.tell('Wave 1 cleared'); run(500); assert.deepEqual(said, ['Wave 1', 'Wave 1 cleared']); make([]).tell('Wave 2', 'You win'); make(own, false).tell('Wave 3'); run(6000); assert.equal(said.length, 2, 'silence where there is no voice, or no sound');
}
console.log('firefight page ok');
