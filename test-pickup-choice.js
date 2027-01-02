// @scry.entry
// id: code.arena-pickup-choice-test~965380f8
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:pickups", "pickups", "pickup-choice"]
// summary: >
//   Tests of what a picked up gun does in ArenaCraft (public/pickup-choice.js): all three choices, the second it lasts, a newer gun, one use,
//   the setting kept from before there were three, and the names of controller buttons. Runs swap() as game.js has it.
//   Also: test-pickup-choice.js.
// rationale: A press that takes the wrong gun is noticed only in a fight.
// applies: changing public/pickup-choice.js, changing swap() in game.js, changing the setting for picked up guns
// seeded_questions:
//   - "What tests switching to a picked up gun on the next press?"
//   - "test pickup choice window"
// @scry.entry.end
// `node test-pickup-choice.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WINDOW, buttonName, chosen, keptAs, pickupChoice } from './public/pickup-choice.js';

// kept from before, and back
for (const [kept, is] of [[null, 'now'], [undefined, 'now'], ['1', 'now'], ['', 'now'], ['junk', 'now'], ['0', 'never'], ['next', 'next']]) assert.equal(chosen(kept), is, `${kept}`);
for (const c of ['now', 'next', 'never']) assert.equal(chosen(keptAs(c)), c);

// swap() is taken out of game.js, so that what runs here is what the game runs
const game = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'), from = game.indexOf('  function swap(to) {'), text = game.slice(from, game.indexOf('\n  }\n', from) + 4);
assert(from > 0);
function player(choice, { ill = false } = {}) {
  let now = 5000;
  const said = [], ammo = { shotgun: 0, sniper: 0, plasma: 0 }, WEAPONS = Object.fromEntries(['rocket', 'rail', 'shotgun', 'sniper', 'plasma'].map((k) => [k, { name: k.toUpperCase() }])), picks = pickupChoice(choice);
  const usable = (k) => (ill ? k === 'claws' : !(k in ammo) || ammo[k] > 0);
  const hand = new Function('S', 'sick', 'SICK_GUN', 'usable', 'picks', 'performance', 'big', `let weapon = 'rocket', zooming = 0, unzoomed = 0; const unload = () => {}; ${text}; return { swap, get gun() { return weapon; } };`)(
    { WEAPONS }, () => ill, 'claws', usable, picks, { now: () => now }, (t) => said.push(t));
  return { hand, said, ammo, picks, wait: (ms) => { now += ms; },
    get(gun) { ammo[gun] += 5; if (picks.got(gun, now) === 'now') hand.swap(gun); }, press: () => { const took = hand.swap(); return [hand.gun, !!took]; } };
}

{ // on the next press
  const p = player('next'); p.get('sniper'); assert.equal(p.hand.gun, 'rocket', 'not by itself');
  p.wait(WINDOW - 1); assert.deepEqual(p.press(), ['sniper', true], 'the new gun, not the next in the row'); assert.deepEqual(p.said, ['SNIPER']);
  assert.deepEqual(p.press(), ['rocket', false], 'works once, then goes on as usual');
}
{ const p = player('next'); p.get('sniper'); p.wait(WINDOW + 1); assert.deepEqual(p.press(), ['rail', false], 'too late: the next in the row'); assert.deepEqual(p.press(), ['sniper', false]); }
{ // a newer gun starts the second again
  const p = player('next'); p.get('sniper'); p.wait(800); p.get('shotgun'); p.wait(800); assert.deepEqual(p.press(), ['shotgun', true]); assert.deepEqual(p.press(), ['sniper', false], 'the older one is not owed'); }
{ // a number key still picks its gun, and leaves the press alone unless it was that very gun
  const p = player('next'); p.get('sniper'); p.hand.swap('rail'); assert.equal(p.hand.gun, 'rail'); assert.deepEqual(p.press(), ['sniper', true]);
  const q = player('next'); q.get('sniper'); q.hand.swap('sniper'); assert.deepEqual(q.press(), ['rocket', false], 'already in hand: goes on'); }
{ const p = player('next'); p.get('sniper'); p.ammo.sniper = 0; assert.deepEqual(p.press(), ['rail', false], 'lost it by dying'); }
{ const p = player('next'); p.get('sniper'); p.picks.choice = 'never'; assert.deepEqual(p.press(), ['rail', false], 'changed the setting meanwhile'); }
{ const p = player('next', { ill: true }); p.picks.got('sniper', 5000); assert.deepEqual(p.press(), ['claws', false], 'Outbreak: the infected have one gun'); }
{ const p = player('now'); p.get('sniper'); assert.equal(p.hand.gun, 'sniper', 'at once'); assert.deepEqual(p.press(), ['rocket', false]); }
{ const p = player('never'); p.get('sniper'); assert.equal(p.hand.gun, 'rocket'); assert.deepEqual(p.press(), ['rail', false], 'never: the next in the row'); }

// the three choices are in the menu, under the names the code knows
const html = fs.readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'), list = html.match(/<select id="set-switch">.*?<\/select>/)[0];
assert.deepEqual([...list.matchAll(/value="(\w+)"/g)].map((m) => m[1]), ['now', 'next', 'never']);

// the names of buttons, by how Chrome, Firefox and Safari call the controllers
const Y = [['b', 3]];
for (const [id, name] of [['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'Y'], ['045e-02ea-Microsoft X-Box One S pad', 'Y'], ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'Triangle'],
  ['Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', 'Triangle'], ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'X'], ['Test pad', '']]) assert.equal(buttonName(id, true, Y), name, id);
assert.equal(buttonName('Xbox 360 Controller', true, [['b', 1]]), 'B', 'set up otherwise'); assert.equal(buttonName('Xbox 360 Controller', true, [['a', 1, -1, 0]]), '', 'on a stick');
assert.equal(buttonName('Xbox 360 Controller', false, Y), '', 'numbered in a way of its own'); assert.equal(buttonName('Xbox', true, undefined), '');
console.log('pickup choice ok');
