// @scry.entry
// id: code.arena-place-mark-test~35d4c4a7
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:objective-marks", "objective-marks", "topic:territories", "territories", "topic:testing", "testing", "place-mark"]
// summary: >
//   Checks that the marks over the circles of Territories and Advance in ArenaCraft follow the rules of the flags' marks: a flag and a circle at the same place,
//   all the way round, have the same place on the screen, arrow, U-turn and distance, on a desktop and a phone; they have an icon and no look of their own;
//   who holds a circle and how much of it is taken is still said; flags and the Bomb's places are as they were.
//   Also: test-place-marks.js, place-mark.js, objective.js, zone mark same as flag mark.
// rationale: >
//   The two kinds of mark had drifted apart, and only the flags' was clear (2027-01-02).
// applies: >
//   changing place-mark.js, changing how objective.js draws a mark, changing the look of .goal in index.html
// seeded_questions:
//   - "What checks that territory marks look like flag marks?"
//   - "test-place-marks.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import level from './level.js';
import * as S from './public/shared.js';
import { objectives } from './public/objective.js';

S.setLevel({ ...level, boxes: [{ min: [-100, -1, -100], max: [100, 0, 100], c: 0 }], pads: [], items: [] });
// just enough of a page
const ctx = new Proxy({}, { get: (t, k) => t[k] ?? (() => ctx), set: (t, k, v) => { t[k] = v; return true; } });
const node = (tag) => { const e = { tag, style: {}, at: {}, kids: [], text: '', classes: new Set(), getContext: () => ctx, setAttribute: (k, v) => { e.at[k] = v; }, append: (...x) => { for (const y of x) { e.kids.push(y); y.up = e; } }, remove: () => { e.up.kids = e.up.kids.filter((x) => x !== e); }, querySelector: (q) => e.kids.find((k) => k.at.class === q.slice(1)), get children() { return e.kids; }, get firstChild() { return e.kids[0]; }, get lastChild() { return e.kids.at(-1); }, get textContent() { return e.text + e.kids.map((k) => k.textContent).join(''); }, set textContent(t) { e.text = t; e.kids = []; }, set className(c) { e.classes = new Set(c.split(' ')); }, classList: { toggle: (c, on) => (on ? e.classes.add(c) : e.classes.delete(c)), contains: (c) => e.classes.has(c) } }; return e; };
globalThis.document = { body: node('body'), createElement: node, createElementNS: (_, t) => node(t), getElementById: () => null, querySelectorAll: () => [] };
const camera = new THREE.PerspectiveCamera(70, 1.6, 0.1, 500); camera.rotation.order = 'YXZ'; camera.position.set(0, 1.6, 0);
function page(mode) { const layer = node('div'), goals = objectives(new THREE.Scene(), layer, { at: () => null, colourOf: () => 0, mine: () => 1, camera }); return { layer, goals, show(marks, now) { goals.set(marks, 0, mode); goals.frame(now, true); return layer.kids; } }; }
// what somebody sees of a mark, but for its icon
const seen = (d) => { const way = d.querySelector('.way'); return { to: d.style.transform, colour: d.style.color, out: d.classes.has('out'), back: way.classes.has('back'), arrow: [1, 2].map((i) => way.kids[i].style.transform), says: d.lastChild.textContent, shown: d.style.display }; };
const LIFT = 4.2 - 3.1; // a circle's mark stands this much higher over it than a flag's, whose pole is no higher

let same = 0, backs = 0;
for (const [w, h] of [[1440, 900], [844, 390], [390, 844], [1080, 1920], [3440, 1440]]) {
  Object.assign(globalThis, { innerWidth: w, innerHeight: h }); camera.aspect = w / h; camera.updateProjectionMatrix();
  for (const mode of ['territories', 'advance']) { const flags = page('flag'), zones = page(mode); let now = 1000;
    for (let d = 0; d < 720; d += 3) { now += 16; camera.rotation.set(-0.03, d * Math.PI / 180, 0); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); const at = [[30, 0, -20], [-45, 3, 12]];
      const f = flags.show(at.map((p, team) => ({ k: 'flag', team, base: p, p, home: true })), now).map(seen), z = zones.show(at.map(([x, y, zz], team) => ({ k: 'zone', name: 'AB'[team], p: [x, y - LIFT, zz], r: 6, team })), now).map(seen);
      assert.deepEqual(z, f, `${mode}, ${w} by ${h}, turned ${d}: a circle's mark goes where a flag's goes, with the same arrow, colour and words`); same += f.length; backs += f.filter((m) => m.back).length; }
  }
}
assert(backs > 100, 'some of them were behind');
{ // what a circle has to say that a flag has not
  Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); const t = page('territories'), at = { p: [0, 0, 40], r: 6, k: 'zone' }, show = (m) => t.show([{ ...at, name: 'A', ...m }], 5000)[0]; camera.rotation.set(0, 0, 0); camera.updateMatrixWorld();
  const d = show({ team: 1 }), icon = d.firstChild; assert.equal(icon.tag, 'svg', 'an icon, as a flag has'); assert.equal(icon.textContent, 'A', 'with the letter of the circle in it'); assert(d.classes.has('place') && !d.classes.has('letter'));
  assert.match(d.lastChild.textContent, /^\d+ m$/); assert.equal(d.style.color, '#10c4ec'); assert.equal(show({ team: 0 }).style.color, '#ff70e4'); assert.equal(show({ team: -2 }).style.color, '#ff4040', 'fought over'); assert.match(show({ team: -1 }).style.color, /^#(.)\1\1\1\1\1$|^#f/, 'nobody has it');
  assert.match(show({ team: 1, take: 40, taker: 0 }).lastChild.textContent, /^40% \d+ m$/, 'how much is taken, and still how far'); assert(show({ team: 1, off: true }).classes.has('rest')); assert(!show({ team: 1 }).classes.has('rest')); assert.equal(t.layer.kids.length, 1, 'one mark for a circle, whatever becomes of it');
  const bomb = page('bomb').show([{ ...at, name: 'A', team: 1, take: 40 }], 5000)[0]; assert(bomb.classes.has('letter') && bomb.firstChild.tag === 'i' && bomb.firstChild.textContent === 'A'); assert.equal(bomb.lastChild.textContent, '40%', "the Bomb's places are as they were");
}
{ // no size or place of its own in the page, or it would drift from the flag's again
  const rules = fs.readFileSync('public/index.html', 'utf8').match(/[^{}]*\.place\b[^{}]*\{[^}]*\}/g) ?? []; assert.deepEqual(rules.map((r) => r.trim()), ['.goal.place.out.rest { opacity: .45 }']);
}
console.log(`${same} marks of circles are where a flag's mark would be, with its arrow and words, ${backs} of them behind; held, taken, fought over and not open still show`);
