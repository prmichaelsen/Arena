// Game controllers (public/pad.js): which button does what, on controllers the browser knows and on others, in layouts
// saved before a control existed, and after the button setup. `node test-pad.js`.
import assert from 'node:assert/strict';

const saved = {}; globalThis.localStorage = { getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } };
let plugged = []; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => plugged } });
const { controller } = await import('./public/pad.js');

const HELD = ['fire', 'jump', 'crouch', 'zoom', 'scores'];
let made = 0;
function plug(mapping, layout) { // a controller, and what someone pressing its buttons in a match would see
  const id = `Pad ${++made}`, g = { connected: true, index: 0, id, mapping, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  if (layout) saved[`arena-pad-${id}`] = JSON.stringify(layout);
  plugged = [g]; const got = []; let menu = false;
  const pad = controller({ press: (what) => got.push(what), gone() {}, menu: () => menu });
  const set = (i, down) => { g.buttons[i] = { pressed: down, value: +down }; pad.poll(); };
  pad.poll(); pad.poll();
  const does = (i) => { got.length = 0; set(i, true); const all = [...new Set([...got, ...HELD.filter((k) => pad[k])])].sort().join('+'); set(i, false); return all; };
  return { pad, got, set, does, all: () => g.buttons.map((_, i) => does(i)), axis: (i, v) => { g.axes[i] = v; pad.poll(); }, inMenu: (on) => { menu = on; pad.poll(); }, saved: () => JSON.parse(saved[`arena-pad-${id}`]) };
}

// every button, by number: the ones from before SWITCH VIEW are as they were, and it is on the left stick's press
const USUAL = ['jump', 'crouch', 'ride', 'gun', 'zoom', 'fire', 'crouch', 'fire', 'scores', 'pause', 'view', '', '', '', '', '', ''];
const GUESS = ['gun', 'crouch', 'jump', 'ride', 'crouch', 'fire', 'zoom', 'fire', 'scores', 'pause', 'view', '', '', '', '', '', ''];
assert.deepEqual(plug('standard').all(), USUAL); assert.deepEqual(plug('').all(), GUESS);
{ const p = plug('standard'); p.inMenu(true); assert.equal(p.does(10), '', 'nothing in the menu'); }

// a saved layout from before: SWITCH VIEW goes on the lower button beside the right stick, or on the left stick's press if
// that one does something in the game already, and the rest stays
const sticks = { up: [['a', 1, -1, 0]], right: [['a', 0, 1, 0]], lookUp: [['a', 3, -1, 0]], lookRight: [['a', 2, 1, 0]] };
const own = (o) => ({ ...sticks, ...Object.fromEntries(Object.entries(o).map(([k, i]) => [k, [['b', i]]])) });
const old = (mapping, o, view) => { // what each button does: as saved, and `view` on that number
  const now = plug(mapping, own(o)).all(), want = Array(17).fill(''); for (const [k, i] of Object.entries(o)) if (k !== 'select' && k !== 'back') want[i] = k;
  if (view !== undefined) want[view] = 'view'; assert.deepEqual(now, want, `${mapping || 'unknown'} ${JSON.stringify(o)}`);
};
// triggers jump and fire, stick presses crouch and zoom, left button rides, top button changes gun: the lower one is free
const triggers = { jump: 6, fire: 7, crouch: 11, zoom: 10, ride: 2, gun: 3, scores: 8, pause: 9 };
old('standard', triggers, 0); old('', triggers, 0);
old('', { ...triggers, gun: 0, ride: 3 }, 2); // the other common way to number them
old('', { ...triggers, gun: 4, ride: 5, select: 1, back: 2 }, 1); // the lower button as setup learned it
old('', { ...triggers, gun: 4, ride: 1, zoom: 5, select: 1, back: 2 }, 10); // taken, so the left stick's press
old('standard', { ...triggers, jump: 0, zoom: 4 }, 10);
old('standard', { ...triggers, jump: 0 }); // both are taken, and stay with what has them
old('standard', { ...triggers, view: 5 }); // set up by hand
{ const { ride, ...before } = triggers; for (const [mapping, i, view] of [['standard', 2, 0], ['', 3, 2]]) { // from before RIDE too
  const p = plug(mapping, own({ ...before, gun: 4 })); assert.equal(p.does(i), 'ride'); assert.equal(p.does(view), 'view'); } }
{ // the jetpack is the jump button, held: switching the view meanwhile does not let go of it, and the lower button is not it
  const p = plug('standard', own(triggers)); p.set(6, true); assert(p.pad.jump); p.set(0, true); assert(p.pad.jump); p.set(0, false); assert(p.pad.jump); assert.deepEqual(p.got, ['jump', 'view']);
  p.set(6, false); p.set(0, true); assert(!p.pad.jump);
}
{ // the lower button also chooses in the menu: starting a match with it does not switch the view
  const p = plug('standard', own(triggers)); p.inMenu(true); p.set(0, true); p.inMenu(false); p.pad.poll(); p.set(0, false); assert.deepEqual(p.got, ['select']); assert.equal(p.does(0), 'view');
}

// the button setup asks for it, and the button pressed there is the one that does it
for (const mapping of ['standard', '']) {
  const p = plug(mapping), asked = [], push = (i, v) => { p.axis(i, v); p.axis(i, 0); }, tap = (i) => { p.set(i, true); p.set(i, false); };
  p.pad.learn(); p.pad.poll();
  for (const [i, v] of [[1, -1], [0, 1], [3, -1], [2, 1]]) push(i, v);
  const picks = { FIRE: 7, JUMP: 0, CROUCH: 1, GUN: 3, ZOOM: 4, RIDE: 2, VIEW: 11, SCORES: 8, PAUSE: 9 };
  for (let n = 0; n < 20 && p.pad.prompt(); n++) {
    const text = p.pad.prompt(), k = Object.keys(picks).find((w) => text.includes(w)); asked.push(k ?? 'menu');
    if (k === 'VIEW') { assert.match(text, /^11 of 1[35]: Press the button for SWITCH VIEW \(first and third person\)\.$/); tap(2); assert.equal(p.pad.prompt(), text, 'a button that is taken is not accepted'); }
    tap(k ? picks[k] : /LOWER/.test(text) ? 0 : 1);
  }
  assert.deepEqual(asked, [...Object.keys(picks), ...(mapping ? [] : ['menu', 'menu'])]);
  assert.deepEqual(p.saved().view, [['b', 11]]); p.pad.poll();
  assert.equal(p.does(11), 'view'); assert.equal(p.does(10), ''); assert.equal(p.does(2), 'ride'); assert.equal(p.does(9), 'pause');
}
console.log('controllers ok: every button by number, old saved layouts, and the button setup');
