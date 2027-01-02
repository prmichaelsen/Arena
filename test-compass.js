// @scry.entry
// id: code.arena-compass-bar-test~cb2468da
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:compass", "compass", "topic:testing", "testing", "compass-bar"]
// summary: >
//   Checks ArenaCraft's compass bar without a browser: what you look at is in its middle, what is to your right stands right, it is whole whichever way you
//   look, only N E S W are letters, objectives stand where they are, the scores at its ends in every mode, and the room setting. Also: test-compass.js.
// rationale: >
//   A compass that is mirrored or turned round looks right on a picture.
// applies: changing the compass bar, adding a match mode, changing the score line
// seeded_questions:
//   - "What checks ArenaCraft's compass bar?"
//   - "test compass bar arena"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import level from './level.js';
import * as S from './public/shared.js';
import { DIALS, normal, tuned } from './public/dials.js';
import { MARKS, along, bearing, compass, heading, pointed, split } from './public/compass.js';
import { MODES } from './public/modes.js';
import { objectives } from './public/objective.js';
import { edges } from './public/way-arrows.js';

const near = (a, b, what) => assert(Math.abs(a - b) < 1e-6, `${what}: ${a}, wanted ${b}`), rad = Math.PI / 180;
{ // the way people run is the way the bar says
  S.setLevel({ ...level, boxes: [{ min: [-100, -1, -100], max: [100, 0, 100], c: 0 }], pads: [], items: [] });
  for (let d = 0; d < 360; d += 15) { const e = { p: [0, 0.01, 0], v: [0, 0, 0], ground: true }, yaw = -d * rad; for (let i = 0; i < 30; i++) S.move(e, { f: 1, s: 0, jump: false, yaw }, 1 / 60); const to = bearing([0, 0, 0], e.p); assert(Math.abs(((to - d + 540) % 360) - 180) < 0.5, `running ${d}: ${to}`); near(heading(yaw), d, 'heading'); near(heading(yaw - 4 * Math.PI), d, 'after two turns'); }
  near(bearing([5, 3, 5], [5, 9, -5]), 0, 'north is -z'); near(bearing([0, 0, 0], [7, 0, 0]), 90, 'east is +x');
}
{ // where things are on it
  near(along(90, 90), 0.5, 'ahead'); near(along(180, 90), 0.75, 'to the right'); near(along(0, 90), 0.25, 'to the left'); near(along(10, 350), 0.5 + 20 / 360, 'past north'); near(along(271, 90), 1 / 360, 'behind, a little to the left'); near(along(269, 90), 359 / 360, 'behind, a little to the right');
  const letters = MARKS.filter(([, w]) => w.length === 1), large = MARKS.filter(([, w]) => w === 'large'); assert.equal(letters.map(([, w]) => w).join(''), 'SWNESWNE'); assert.equal(large.length, 8); assert(large.every(([d]) => (d + 180) % 90 === 45), 'the large ticks are where NE, SE, SW and NW are'); assert.equal(MARKS.length, 48);
}
// just enough of a page
const node = (tag) => { const e = { tag, style: { setProperty(k, v) { this[k] = v; } }, dataset: {}, at: {}, kids: [], text: '', classes: new Set(), setAttribute: (k, v) => { e.at[k] = v; }, append: (...x) => { for (const y of x) { e.kids.push(y); if (y.tag) y.up = e; } }, replaceChildren: (...x) => { e.kids = []; e.append(...x); }, querySelector: (q) => e.kids.find((k) => k.at?.class === q.slice(1)), get children() { return e.kids; }, get firstChild() { return e.kids[0]; }, get lastChild() { return e.kids.at(-1); }, remove: () => { e.up.kids = e.up.kids.filter((x) => x !== e); }, get textContent() { return e.kids.map((k) => k.textContent ?? k).join(''); }, set textContent(t) { e.kids = [t]; }, set className(c) { e.classes = new Set(c.split(' ')); }, classList: { toggle: (c, on) => (on ? e.classes.add(c) : e.classes.delete(c)), remove: (c) => e.classes.delete(c), contains: (c) => e.classes.has(c) } }; return e; };
let narrow = false; globalThis.matchMedia = () => ({ get matches() { return narrow; } });
globalThis.document = { body: node('body'), head: node('head'), createElement: node, createElementNS: (_, t) => node(t), getElementById: (id) => document.head.kids.find((k) => k.id === id) };
const { body } = document, root = node('div'), bar = compass(root), [left, strip, right] = root.kids, slide = strip.kids[0].kids[0], shift = (e) => +e.style.transform.match(/-?[\d.]+/)[0];
{ // it slides: what is drawn in the middle is what you look at, and both ends are covered
  bar.frame(null); assert(!bar.on && !body.classes.has('compass'));
  for (let d = 0; d < 360; d += 7.5) { bar.frame({ yaw: -d * rad, eye: [0, 0, 0], marks: [] }); const from = -shift(slide) * 2; // per cent of the bar that are off to the left
    assert(from >= 0 && from <= 100, `whole at ${d}: ${from}`);
    for (const [at, w] of MARKS) { const x = parseFloat(slide.kids[MARKS.findIndex((m) => m[0] === at)].style.left) * 2 - from; if (x < 0 || x > 100) continue; assert(Math.abs(x / 100 - along((at + 180) % 360, d)) % 1 < 2e-4 || Math.abs(x / 100 - along((at + 180) % 360, d)) > 0.999, `${w} at ${at}, looking ${d}`); } }
  assert(bar.on && body.classes.has('compass'));
}
{ // the objectives stand where they are, and go when they go
  const flag = (key, p, far) => ({ key, icon: ['M0 0'], p, css: '#fff', far }), to = () => strip.kids.filter((k) => k.classes.has('to'));
  bar.frame({ yaw: 0, eye: [0, 5, 0], marks: [flag('a', [30, 0, 0], 30), flag('b', [0, 0, 9], 9), { ...flag('c', [0, 0, -50], 50), icon: undefined, name: 'B', off: true }] });
  assert.deepEqual(to().map(shift), [75, 0, 50]); assert.equal(to()[2].textContent, 'B'); assert.deepEqual(to().map((t) => t.classes.has('off')), [false, false, true]); assert(+to()[1].style.zIndex > +to()[0].style.zIndex, 'the nearer one in front');
  bar.frame({ yaw: -Math.PI / 2, eye: [0, 5, 0], marks: [flag('a', [30, 0, 0], 30)] }); assert.deepEqual(to().map(shift), [50]); bar.frame({ yaw: 0, eye: [0, 0, 0], marks: [] }); assert.equal(to().length, 0);
}
{ // what objective.js hands it: every mark that is on the screen or at its edge, and not one that I carry or stand in
  Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); Object.assign(document, { querySelectorAll: () => [] });
  const camera = new THREE.PerspectiveCamera(70, 1.6, 0.1, 500), layer = node('div'), goals = objectives(new THREE.Scene(), layer, { at: (id) => [id * 10, 0, 0], colourOf: () => 0x123456, mine: () => 1, camera }); camera.updateMatrixWorld();
  goals.set([{ k: 'titan', by: 2 }, { k: 'home', team: 0, p: [0, 0, 40], off: true }]); goals.frame(1000, true); const seen = goals.seen();
  assert.deepEqual(seen.map((m) => [m.p, m.css, !!m.off]), [[[20, 0, 0], '#ff8a3d', false], [[0, 0, 40], '#ff70e4', true]]); assert(seen.every((m) => m.icon.length && m.far > 0 && m.key)); bar.frame({ yaw: 0, eye: [0, 0, 0], marks: seen }); assert.equal(strip.kids.filter((k) => k.classes.has('to')).length, 2);
  goals.set([{ k: 'home', name: 'A', p: [9, 0, 0] }]); goals.frame(1050, true); assert.deepEqual(goals.seen().map((m) => [m.icon, m.name]), [[null, 'A']], 'a place with a letter shows its letter');
  goals.set([{ k: 'titan', by: 1 }]); goals.frame(1100, true); assert.deepEqual(goals.seen(), [], 'I am the Titan'); goals.frame(1200, false); assert.deepEqual(goals.seen(), []);
}
{ // the scores at its ends, and what is left of the score line, in every mode
  const mine = { id: 1, frags: 5, team: 1 }, top = { id: 2, name: 'Bob', frags: 7 }, name = (id) => ({ 2: 'Bob', 3: 'Cy' })[id], say = (o, text = '', clock = '') => { const s = split({ mine, top, name, limit: 20, ...o }), two = bar.lines(s, text, clock, o.mode); return [left.textContent.trim(), right.textContent.trim(), ...two]; };
  assert.deepEqual(say({ mode: 'deathmatch' }), ['You 5', '7 Bob', '', 'First to 20']); assert.deepEqual(say({ mode: 'deathmatch', top: undefined }), ['You 5', '', '', 'First to 20']);
  assert.deepEqual(say({ mode: 'teams', score: [3, 9] }), ['CYAN 9', '3 MAGENTA', '', 'First to 40'], 'my team is at the left'); assert.deepEqual(say({ mode: 'teams', score: [3, 9], mine: { ...mine, team: 0 } }).slice(0, 2), ['MAGENTA 3', '9 CYAN']);
  assert.deepEqual(say({ mode: 'flag', score: [0, 1] }, 'Your flag: home  ·  7:42'), ['CYAN 1', '0 MAGENTA', '', 'First to 3  ·  Your flag: home  ·  7:42']); assert.equal(body.style['--lines'], '1'); assert.equal(body.style['--above'], '0');
  assert.deepEqual(say({ mode: 'hill', pts: [[3, 30], [1, 12], [2, 4]] }, 'You hold the hill', '7:42'), ['You 12.0', '30.0 Cy', 'First to 60  ·  7:42', 'You hold the hill']); assert.equal(body.style['--lines'], '2'); assert.equal(body.style['--above'], '1');
  assert.deepEqual(say({ mode: 'hill', pts: [] }, '', '0:03').slice(0, 2), ['You 0.0', '']); assert.equal(say({ mode: 'advance', score: [0, 0] }, 'Attack: take A')[3], 'Attack: take A', 'Advance has no number to reach'); assert.equal(say({ mode: 'flag', score: [0, 0] }, 'x'.repeat(80))[3], 'x'.repeat(80), 'a long hint stands alone');
  for (const mode of Object.keys(MODES)) { const s = MODES[mode].teams ? { score: [1, 2] } : MODES[mode].to ? { pts: [[1, 2]] } : {}; assert(say({ mode, ...s }).slice(0, 2).every((t) => !/undefined|NaN/.test(t)), mode); assert.equal(body.classes.has('compass-marks'), pointed(mode)); }
  assert.deepEqual(['deathmatch', 'teams', 'outbreak', 'hill', 'flag', 'advance'].map(pointed), [false, false, false, true, true, true]);
  // an upright phone keeps the score in its corner and the line under it as it was
  narrow = true; assert(bar.ends, 'a narrow window of a desktop has the scores'); body.classes.add('touch'); assert(!bar.ends && bar.on); assert.deepEqual(bar.lines(null, 'Your flag: home  ·  7:42', '', 'flag'), ['', 'Your flag: home  ·  7:42']); assert(!body.classes.has('compass-ends') && !left.textContent); body.classes.delete('touch'); narrow = false;
  bar.frame(null); assert(!bar.ends && !body.classes.has('compass'), 'off: as before');
}
{ // marks at the edge of the screen keep under it, and without it stay where they were
  const hud = { floor: 800, keys: [], side: -1, radar: null }; assert.equal(edges(1440, 900, hud).top, 150 - 450); assert.equal(edges(1440, 900, { ...hud, top: 180 }).top, 180 + 38 - 450); assert.equal(edges(1440, 900, { ...hud, top: 90 }).top, 150 - 450);
}
{ // a room setting, on until the host turns it off; nothing else in the level changes with it
  const d = DIALS.compass; assert.deepEqual([d.min, d.max, d.normal, d.words, !!d.more], [0, 1, 1, ['off', 'on'], false]);
  const plain = (l) => JSON.stringify({ ...l, rules: { ...l.rules, size: 1 } }); assert.equal(plain(tuned(level, { ...normal(), compass: 0 })), plain(level));
  const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'); assert.match(read('public/index.html'), /<div class="hud" id="compass"><\/div>/); assert.match(read('public/game.js'), /bar\.frame\(joined && !watching && !lessons\.on && keep\.level\.dials\?\.compass \?/);
}
console.log('compass ok');
process.exit(0);
