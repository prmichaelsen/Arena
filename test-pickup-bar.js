// @scry.entry
// id: code.arena-pickup-bar-test~23a031ad
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:hud", "hud", "pickup-bar"]
// summary: >
//   Tests of the text and bar of a picked up gun in ArenaCraft (public/pickup-bar.js): the bar is empty at the moment the press stops taking the
//   gun, a second gun replaces the first, nothing shows with the other two settings, and it stands above whatever has the corner.
//   Also: test-pickup-bar.js, perch().
// rationale: A bar that ends before or after the time it counts teaches people to press at the wrong moment.
// applies: changing public/pickup-bar.js or public/pickup-choice.js, moving something at the bottom right of the screen
// seeded_questions:
//   - "What tests the pickup bar in ArenaCraft?"
//   - "test pickup bar window overlap"
// @scry.entry.end
// `node test-pickup-bar.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { perch, pickupBar } from './public/pickup-bar.js';
import { WINDOW, pickupChoice } from './public/pickup-choice.js';

const WEAPONS = { rocket: { name: 'ROCKET' }, sniper: { name: 'SNIPER', colour: 0xff1f3d }, plasma: { name: 'PLASMA GUN', colour: 0x3a6bff } };
const part = () => ({ textContent: '', className: '', style: { set: {}, setProperty(k, v) { this.set[k] = v; } }, firstElementChild: { style: {} } });
function screen(choice, taken = []) {
  const el = { hidden: true, children: [part(), part(), part()], style: {}, getBoundingClientRect: () => ({ left: 1152, right: 1432, top: 836, bottom: 892 }) };
  const doc = { defaultView: { innerHeight: 900, getComputedStyle: () => ({ marginBottom: '8px' }) }, querySelectorAll: () => taken.map((r) => ({ getBoundingClientRect: () => r })) };
  const picks = pickupChoice(choice), draw = pickupBar(el, doc), usable = () => true; let hand = 'rocket';
  return { el, picks, hold(g) { hand = g; }, press: (now) => picks.press(now, hand, usable), at(now) { draw(now, picks.choice === 'next', picks.waiting(now, hand, usable), WEAPONS, () => 'press Y');
    return { seen: !el.hidden && el.style.visibility === 'visible', name: el.children[0].textContent, button: el.children[1].textContent, bar: parseFloat(el.children[2].firstElementChild.style.width), colour: el.children[2].style.set['--fill'] }; } };
}

{ // full at the pickup, empty when the time is over, and seen for exactly as long as the press takes the gun
  const s = screen('next'); assert.equal(s.at(900).seen, false, 'nothing picked up yet'); s.picks.got('sniper', 1000);
  assert.deepEqual(s.at(1000), { seen: true, name: 'SNIPER', button: 'press Y to use it', bar: 100, colour: '#ff1f3d' });
  assert.equal(s.at(1000 + WINDOW / 4).bar, 75); assert.equal(s.at(1000 + WINDOW).bar, 0);
  for (let t = 1000; t < 1000 + 1.2 * WINDOW; t += 7) { const other = screen('next'); other.picks.got('sniper', 1000); assert.equal(other.at(t).seen, other.press(t) === 'sniper', `${t - 1000} ms after it`); }
}
{ // a second gun takes the place of the first, with a full bar
  const s = screen('next'); s.picks.got('sniper', 1000); s.at(1700); s.picks.got('plasma', 1800); assert.deepEqual(s.at(1800), { seen: true, name: 'PLASMA GUN', button: 'press Y to use it', bar: 100, colour: '#3a6bff' });
  assert.equal(s.at(2100).seen, true); assert.equal(s.at(1801 + WINDOW).seen, false); }
{ const s = screen('next'); s.picks.got('sniper', 1000); s.at(1100); assert.equal(s.press(1200), 'sniper'); s.hold('sniper'); assert.equal(s.at(1210).seen, false, 'taken'); }
{ const s = screen('next'); s.picks.got('sniper', 1000); s.at(1100); s.hold('sniper'); assert.equal(s.at(1200).seen, false, 'in hand by its number key'); }
for (const choice of ['now', 'never']) { const s = screen(choice); s.picks.got('sniper', 1000); assert.equal(s.at(1100).seen, false, choice); assert.equal(s.el.hidden, true); }
{ const s = screen('next'); s.picks.got('sniper', 1000); s.at(1100); s.picks.choice = 'now'; assert.equal(s.at(1110).seen, false, 'set otherwise meanwhile'); }

// where it stands: 280 x 56 at the right of a page 900 high, 8 above its bottom
const box = { left: 1152, right: 1432, top: 836, bottom: 892 }, r = (left, top, right, bottom) => ({ left, top, right, bottom });
assert.equal(perch(box, [], 8, 900), 8); assert.equal(perch(box, [r(485, 814, 955, 880), r(0, 0, 0, 0)], 8, 900), 8, 'health and gun are in the middle');
assert.equal(perch(box, [r(700, 814, 1165, 880)], 8, 900), 94, 'third person: above them');
assert.equal(perch(box, [r(900, 730, 1200, 790), r(700, 814, 1165, 880)], 8, 900), 178, 'and above what is over them');
assert.equal(perch(box, [r(1100, 100, 1432, 200)], 8, 900), 8, 'the kill feed is far above');
assert.equal(perch({ ...box, top: 400, bottom: 456 }, [r(700, 814, 1165, 880)], 8, 900), 94, 'where it stands now does not matter');

// one place on the page for it, and the old text in the middle is gone
const html = fs.readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8');
assert.equal(html.match(/id="pick"/g).length, 1); assert(!/big\([^;]*to use it/.test(game), 'not in the middle of the screen as well');
console.log('pickup bar ok');
