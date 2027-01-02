// @scry.entry
// id: code.arena-touch-sides-test~70d65bd0
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:touch", "touch", "joystick-side"]
// summary: >
//   Plays ArenaCraft's touch controls (public/touch.js, public/touch-sides.js) with simulated fingers, with the joystick on the left, which is where it is for
//   whoever has chosen nothing, and on the right: each half does its own job, both at once, the choice is kept on the device, every text that names a side names the
//   right one, and no button stands on another, off the screen or on the joystick's half. Also: test-touch-sides.js, two thumbs, tap hold drag, swap sides.
// rationale: A half that still does the old job, or a text with the old side in it, shows only on a phone.
// applies: changing public/touch.js or public/touch-sides.js, adding a touch button, writing a text that names a side of the screen
// seeded_questions:
//   - "What tests the touch controls in ArenaCraft?"
//   - "test joystick side left right"
// @scry.entry.end
// `node test-touch-sides.js`. The clock is simulated.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { touchPad } from './public/touch.js';
import { CSS, PLACES, SMALL, UPRIGHT, touchSides } from './public/touch-sides.js';

const html = fs.readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8');
function page(kept = {}) { // as much of a page as touchSides() needs, with the words of index.html that name a side
  const on = new Set(), words = [...html.matchAll(/<span data-side="(\w+)">(\w+)<\/span>/g)].map(([, side, textContent]) => ({ dataset: { side }, textContent })), made = {};
  const doc = { body: { classList: { toggle: (c, yes) => (yes ? on.add(c) : on.delete(c)) } }, head: { append(e) { made[e.id] = e; } }, createElement: () => ({}), getElementById: (id) => made[id], querySelectorAll: () => words };
  return { kept, on, words, made, sides: touchSides({ getItem: (k) => kept[k] ?? null, setItem(k, v) { kept[k] = v; } }, doc) };
}
let now = 1000; performance.now = () => now; globalThis.innerWidth = 844;
function play(sides) {
  const on = {}, stick = { style: {}, firstElementChild: { style: {} } }, out = { turned: 0, pressed: [], stick };
  const root = { querySelector: () => stick, classList: { contains: () => false }, addEventListener: (k, f) => { on[k] = f; } };
  out.pad = touchPad(root, undefined, { isStick: sides.isStick, aim: (x) => { out.turned += x; }, press: (...a) => out.pressed.push(a) });
  out.finger = (type, id, x, y = 200, what) => on[type]({ type, pointerId: id, clientX: x, clientY: y, preventDefault() {}, target: { closest: () => (what ? { dataset: { do: what } } : null) } });
  return out;
}

for (const [kept, stick, aim] of [[{}, 'left', 'right'], [{ 'arena-joystick': 'left' }, 'left', 'right'], [{ 'arena-joystick': 'right' }, 'right', 'left'], [{ 'arena-joystick': 'middle' }, 'left', 'right']]) {
  const p = page(kept), { sides } = p, STICK = stick === 'left' ? 150 : 700, AIM = 844 - STICK; assert.deepEqual([sides.stick, sides.aim], [stick, aim]); assert.deepEqual([...p.on], [`stick-${stick}`]);
  { // both thumbs at once: one runs forward and to the right, the other turns the view, and neither does the other's job
    const t = play(sides); t.finger('pointerdown', 1, STICK); t.finger('pointerdown', 2, AIM); assert.equal(t.stick.style.left, `${STICK}px`); assert.equal(t.stick.style.display, 'block');
    t.finger('pointermove', 1, STICK + 30, 170); t.finger('pointermove', 2, AIM + 40); assert(t.pad.f > 0.7 && t.pad.s > 0.7, `${stick}: moves`); assert.equal(t.turned, 40, `${stick}: turns`); now += 600; assert(!t.pad.firing(now), 'dragging only aims');
    t.finger('pointerup', 1, STICK + 30); assert.deepEqual([t.pad.f, t.pad.s, t.stick.style.display], [0, 0, 'none']); t.finger('pointermove', 2, AIM + 50); assert.equal(t.turned, 50, 'the other thumb goes on');
    // a thumb that slides over the middle keeps its job
    t.finger('pointerup', 2, AIM + 50); t.finger('pointerdown', 3, STICK); t.finger('pointermove', 3, AIM); assert(Math.abs(t.pad.s) > 0.9 && t.turned === 50);
  }
  { const t = play(sides); t.finger('pointerdown', 1, AIM); now += 80; assert(!t.pad.firing(now)); t.finger('pointerup', 1, AIM); assert(t.pad.firing(now), `${stick}: a tap fires`); t.pad.fired(); assert(!t.pad.firing(now)); assert.deepEqual([t.pad.f, t.pad.s], [0, 0]); }
  { const t = play(sides); t.finger('pointerdown', 1, AIM); now += 300; assert(t.pad.firing(now), `${stick}: holding fires`); now += 900; assert(t.pad.firing(now)); t.finger('pointerup', 1, AIM); assert(!t.pad.firing(now)); }
  { const t = play(sides); t.finger('pointerdown', 1, STICK); now += 900; assert(!t.pad.firing(now)); t.finger('pointerup', 1, STICK); assert(!t.pad.firing(now), `${stick}: the joystick never fires`); }
  { const t = play(sides); t.finger('pointerdown', 1, AIM, 300, 'jump'); t.finger('pointerdown', 2, STICK, 300, 'crouch'); now += 900; assert(!t.pad.firing(now) && !t.pad.f); t.finger('pointerup', 1, AIM); assert.deepEqual(t.pressed, [['jump', true], ['crouch', true], ['jump', false]]); }
  // the words
  assert.equal(sides.tap, `Tap the ${aim} side`); const cap = (s) => s[0].toUpperCase() + s.slice(1); assert.equal(p.words.length, 4); assert.deepEqual(p.words.map((w) => w.textContent), [cap(stick), aim, aim, aim]);
}
{ // the setting: kept, and everything follows at once
  const p = page(); assert.deepEqual(p.kept, {}, 'nothing is written for somebody who has chosen nothing'); p.sides.set('right'); assert.equal(p.kept['arena-joystick'], 'right'); assert.deepEqual([...p.on], ['stick-right']); assert.equal(p.words[0].textContent, 'Right'); assert(p.sides.isStick(700, 844) && !p.sides.isStick(100, 844));
  assert.equal(page(p.kept).sides.stick, 'right', 'the next visit'); p.sides.set('left'); assert.equal(page(p.kept).sides.stick, 'left'); assert.equal(p.sides.tap, 'Tap the right side');
}
{ // no text with a side of its own is left in the page or the game
  assert(/<select id="set-joystick"><option value="left">Left<\/option><option value="right">Right<\/option>/.test(html));
  const bare = html.replace(/<style>[\s\S]*?<\/style>|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ''); assert(!/\b(tap|hold|drag)( on)?( the)? (left|right)\b/i.test(bare)); assert(!/'[^'\n]*\b(tap|hold|drag)( on)?( the)? (left|right) (side|half)/i.test(game));
  assert(!/#touch \[data-do=(jump|crouch|gun|scope|ride|view)\] \{ (left|right)/.test(html), 'the places are in touch-sides.js');
}
// the page has a side on a computer too, where nothing may move: a rule for a side is about #touch or a page that is being touched
for (const rule of CSS.split('}')) if (/\.stick-(left|right)/.test(rule)) assert(/\.stick-(left|right)(\.touch| #touch)/.test(rule), rule);
// every button is there, clear of the others, on the screen and on its own half
for (const [name, w, h] of [['phone on its side', 844, 390], ['small phone on its side', 568, 320], ['iPhone SE on its side', 667, 375], ['phone 360', 740, 360], ['phone', 390, 844], ['small phone', 320, 568], ['tablet', 1180, 820]]) {
  const all = Object.entries(w <= 600 && h > 400 ? { ...PLACES, ...UPRIGHT } : w > 500 && h < 380 ? { ...PLACES, ...SMALL } : PLACES).map(([what, [x, y, size = 68]]) => ({ what, x, y, size }));
  for (const a of all) { assert(html.includes(`data-do="${a.what}"`)); assert(a.x + a.size < w / 2 + (w < 400 ? 20 : 0), `${name}: ${a.what} is on the joystick's half`); assert(a.y + a.size < h - 62, `${name}: ${a.what} is on the top row`);
    for (const b of all) if (a !== b) assert(a.x + a.size <= b.x || b.x + b.size <= a.x || a.y + a.size <= b.y || b.y + b.size <= a.y || Math.hypot(a.x + a.size / 2 - b.x - b.size / 2, a.y + a.size / 2 - b.y - b.size / 2) >= (a.size + b.size) / 2, `${name}: ${a.what} on ${b.what}`); }
}
console.log('touch sides ok: joystick at the left and at the right');
