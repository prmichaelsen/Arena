// @scry.entry
// id: code.arena-menu-pad-test~73e63ff8
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:controller", "controller", "gamepad", "topic:menu", "menu"]
// summary: >
//   Checks with a stand-in for the page that a controller gets everywhere in ArenaCraft's menu: up from Fight into a private room's bar,
//   to Copy link and Public game, pressing them, back down to Fight, and every setting in turn, also a tick box between two sliders. Typing
//   fields and the room's link are left out. Also checks when Copy link waits for a click or a key. Also: test-menu-pad.js, fake gamepad,
//   private room bar, unreachable control.
// applies: >
//   changing where the stick goes in ArenaCraft's menu, adding a control to the menu, changing Copy link
// seeded_questions:
//   - "What checks that a controller can leave a private room in ArenaCraft?"
//   - "test-menu-pad.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import { copyLink } from './public/copy-link.js';
import { menuPad } from './public/menu-pad.js';

// ---------- a page, as far as menu-pad.js knows: controls with the places they have in a window of 1440 by 900 ----------
const html = await (await import('node:fs/promises')).readFile(new URL('./public/index.html', import.meta.url), 'utf8');
const rect = ([left, top, right, bottom]) => ({ left, top, right, bottom });
function control(id, at, { tag = 'BUTTON', type = '', row = null, skip = '' } = {}) {
  const on = new Set(), e = { id, tagName: tag, type, disabled: false, hidden: false, isConnected: true, dataset: {}, pressed: 0, value: 5, min: 0, max: 10, step: 1,
    getBoundingClientRect: () => rect(at), getClientRects: () => (e.hidden ? [] : [1]), closest: (s) => (s === 'section label' && row ? { getBoundingClientRect: () => rect(row) } : null),
    matches: (s) => !!skip && s.split(', ').includes(skip), classList: { add: (c) => on.add(c), remove: (c) => on.delete(c) }, get picked() { return on.has('picked'); },
    stepUp(n) { e.value += n; }, stepDown(n) { e.value -= n; }, dispatchEvent() {}, scrollIntoView() {}, click() { e.pressed++; } };
  return e;
}
const line = (id, y, type = 'range') => control(id, type === 'range' ? [795, y, 1047, y + 34] : [1084, y + 5, 1108, y + 29], { tag: 'INPUT', type, row: [563, y, 1111, y + 34] });
function page({ room = true } = {}) {
  const bar = { contains: (e) => bar.all.includes(e), all: [control('room-link', [540, 190, 1000, 240], { tag: 'INPUT', skip: '#room-link' }), control('copy-link', [1012, 190, 1140, 240]), control('public', [1152, 203, 1260, 227], { tag: 'A' })] };
  const frame = { all: [control('go', [310, 270, 540, 330]), control('tutorial', [310, 342, 540, 392]), control('room-typed', [310, 420, 440, 460], { tag: 'INPUT', skip: '.join *' }), control('watch', [310, 480, 540, 510], { tag: 'A' }),
    line('speed', 290), line('splash', 360), line('pierce', 430, 'checkbox'), line('bounces', 500), line('sound', 570, 'checkbox')] };
  const chooser = { all: [control('first', [460, 300, 980, 340]), control('second', [460, 350, 980, 390])] };
  for (const e of bar.all) e.hidden = !room;
  for (const p of [bar, frame, chooser]) p.querySelectorAll = () => p.all;
  const all = [...bar.all, ...frame.all, ...chooser.all], parts = { private: bar, frame, chooser }, $ = (id) => parts[id] ?? all.find((e) => e.id === id);
  globalThis.document = { querySelectorAll: () => all.filter((e) => e.picked) }; globalThis.Event = class {};
  const hand = { f: 0, s: 0 }, state = { played: 0, picking: false, locked: false }; let t = 0;
  const pad = menuPad($, { hand, choice: { here: () => $('first') }, poll: {}, picking: () => state.picking, locked: () => state.locked, play: () => state.played++ });
  const at = () => { const on = all.filter((e) => e.picked); assert(on.length < 2, 'one outline at most'); return on[0]?.id ?? null; };
  const push = (way) => { Object.assign(hand, { up: { f: 1 }, down: { f: -1 }, left: { s: -1 }, right: { s: 1 } }[way]); pad.frame(t += 1000); hand.f = hand.s = 0; pad.frame(t += 20); return at(); };
  return { $, pad, state, at, push, go: (...ways) => ways.map(push) };
}

{ // out of a private room, which nothing but a mouse could do
  const p = page(); assert.equal(p.push('up'), 'go', 'the first push only shows where you are');
  assert.equal(p.push('up'), 'copy-link'); assert.equal(p.push('right'), 'public'); assert.equal(p.push('right'), 'public', 'the last one');
  p.pad.choose(); assert.equal(p.$('public').pressed, 1, 'select presses the link, as a click does'); assert.equal(p.state.played, 0);
  assert.equal(p.push('left'), 'copy-link'); assert.equal(p.push('left'), 'copy-link', 'neither the link to read nor the menu beside it'); p.pad.choose(); assert.equal(p.$('copy-link').pressed, 1);
  assert.equal(p.push('up'), 'copy-link'); assert.equal(p.push('down'), 'go'); p.pad.choose(); assert.equal(p.state.played, 1, 'Fight');
  p.go('up', 'right'); p.pad.at(null); p.pad.frame(1e9); assert.equal(p.at(), 'go', 'Circle goes back to Fight from there too');
}
{ // the public game has no such bar, and above Fight is nothing
  const p = page({ room: false }); assert.deepEqual(p.go('up', 'up', 'down', 'up'), ['go', 'go', 'tutorial', 'go']);
}
for (const room of [true, false]) { // the rest of the menu: each setting in turn, and above the top one Fight is the way out
  const p = page({ room }); p.push('down');
  assert.deepEqual(p.go('right', 'down', 'down', 'down', 'down', 'down'), ['speed', 'splash', 'pierce', 'bounces', 'sound', 'sound'], 'a tick box between two sliders is not passed over');
  assert.deepEqual(p.go('up', 'up', 'up', 'up', 'up'), ['bounces', 'pierce', 'splash', 'speed', 'go']);
  assert.deepEqual(p.go('down', 'down'), ['tutorial', 'watch'], 'not the field for a room code');
  p.pad.at(p.$('splash')); p.push('right'); assert.deepEqual([p.at(), p.$('splash').value], ['splash', 6], 'sideways changes a slider');
}
{ // the menu of a box in the level is by itself, and nothing is outlined while playing
  const p = page(); p.state.picking = true; assert.deepEqual(p.go('up', 'up', 'down', 'down'), ['first', 'first', 'second', 'second']);
  p.state.picking = false; p.state.locked = true; p.pad.frame(1e9); assert.equal(p.at(), null);
}
// the real page has what the above stands for: the bar outside the frame, with these in it, and an outline that shows there
const bar = html.slice(html.indexOf('<div id="private"'), html.indexOf('<div id="frame">')); for (const s of ['id="copy-link"', '<a href="/">Public game</a>', 'id="room-link" readonly']) assert(bar.includes(s), s);
assert.match(html, /:is\([^)]*#private[^)]*\) \.picked \{ outline/);

// ---------- Copy link ----------
for (const how of ['click', 'keydown']) for (const active of [true, undefined, false]) {
  const heard = {}, doc = { addEventListener: (k, f) => { heard[k] = f; } }, wrote = [], button = { textContent: 'Copy link' }, link = { value: 'https://x/r/abcd', select() { link.selected = true; } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userActivation: active === undefined ? undefined : { isActive: active }, clipboard: { writeText: async (t) => { wrote.push(t); } } } });
  copyLink(button, link, doc); const say = async (e) => { heard[how]?.({ isTrusted: true, target: {}, ...e }); await 0; await 0; };
  await say(); assert.deepEqual(wrote, [], 'nothing is copied unasked');
  button.onclick(); await 0; await 0;
  if (active !== false) { assert.deepEqual([wrote.length, button.textContent], [1, 'Copied']); continue; }
  assert.deepEqual([wrote.length, button.textContent], [0, 'Now click or press a key'], 'a controller is neither, and the browser would refuse');
  await say({ code: 'ShiftLeft' }); assert.equal(wrote.length, 0, 'Shift by itself, which the browser does not count');
  navigator.userActivation.isActive = true; await say({ isTrusted: false }); await say({ code: 'Escape' }); assert.equal(wrote.length, 0, 'the select button\'s own click, and Escape');
  await say(); assert.deepEqual([wrote, button.textContent], [['https://x/r/abcd'], 'Copied']); await say(); assert.equal(wrote.length, 1, 'once');
}
console.log('the menu with a controller ok: in and out of a private room\'s bar, every setting in turn, Copy link');
