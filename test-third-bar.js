// In third person your gun's cooldown is seen on the gun in your soldier's hands and on the bar beside it, for as long as it runs; in first
// person nothing but the gun in front of you shows it. `node test-third-bar.js`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import level from './level.js';
import { css, GOLD, RED } from './public/reloadbar.js';
import { views } from './public/third.js';
import { ownCharge } from './public/own-charge.js';
import { thirdBar, running, below } from './public/third-bar.js';

// ---------- the bar ----------
const byId = {}, element = () => { const e = { kids: [], className: '', textContent: '', hidden: false, style: { set: {}, setProperty(k, v) { this.set[k] = v; } }, append(x) { e.kids.push(x); }, after(x) { byId[x.id] = x; }, getBoundingClientRect: () => ({ top: e.top }), get firstElementChild() { return e.kids[0]; } }; return e; };
byId.cross = element();
const doc = { head: { append(x) { byId[x.id] = x; } }, getElementById: (id) => byId[id] ?? null, createElement: element, defaultView: { innerWidth: 1440, innerHeight: 900 } };
const show = thirdBar(doc), el = byId.cooling, none = { charge: null, dry: false, boost: false }; let now = 0;
assert(el && el.hidden, 'not there before the first shot');
for (const [id, w] of Object.entries(level.weapons)) { // a whole cooldown of every gun, in both views
  const held = !!w.burst, whole = w.reload, seen = held || whole >= 300 || !!w.charge, charge = w.charge ? 0.4 : null;
  for (const camera of ['first', 'third', 'first', 'third']) {
    const third = views(camera);
    for (const filled of [0, 0.3, 0.99]) {
      show({ third, filled, whole, held }, w, { ...none, charge }, now += 16);
      assert.equal(!el.hidden, third && seen, `${id}, ${camera} person, ${filled}`);
      if (third && seen) { assert.equal(el.firstElementChild.style.width, `${100 * filled}%`); assert.equal(el.style.set['--fill'], css(w.colour)); }
    }
    show({ third, filled: 1, whole, held }, w, none, now += 16); assert(el.hidden, `${id}: gone as soon as the gun is ready`);
  }
  assert(seen, `${id} has a cooldown long enough to be shown`);
}
assert.equal(running({ third: true, filled: 0.5, whole: 120 }), false, 'a very fast gun would only flicker');
assert.equal(running({ third: views('third', { zooming: 1 }), filled: 0.5, whole: 900 }), false, 'zoomed in it is first person');
assert.equal(running({ third: true, filled: 1, charge: 1 }), true, 'a full charge is shown until the shot');
const w = level.weapons.sniper, on = { third: true, filled: 0.5, whole: 900, held: false };
show(on, w, { ...none, dry: true }, now += 16); assert.equal(el.className, 'dry'); assert.equal(el.style.set['--fill'], RED);
show(on, w, { ...none, boost: true }, now += 16); assert.equal(el.className, 'boost'); assert.equal(el.style.set['--fill'], GOLD);
show(on, w, { ...none, charge: 0.5 }, now += 16); assert.equal(el.className, 'rainbow');
for (const rule of ['#cooling.dry i', '#cooling.boost', '#cooling.rainbow i', '#cooling.full']) assert(byId['cooling-look'].textContent.includes(rule), rule);

// where it stands: clear of the crosshair (12 px each way), and above the card in the lower third
for (const [W, H] of [[1440, 900], [3440, 1440], [1080, 1920], [844, 390], [390, 844], [320, 568]]) {
  const free = below(W, H); assert(free >= 15 && free < H * 0.3, `${W}x${H}: ${free}`);
  for (const top of [H / 2 + 30, H / 2 + 60, H * 0.8]) { const y = below(W, H, top); assert(y >= 15 && y + 12 <= top - H / 2, `${W}x${H}, a card at ${top}: ${y}`); }
}
byId.hold = element(); byId.hold.top = 500; show(on, w, none, now += 200); assert.equal(el.style.marginTop, '36px', 'above the card'); byId.hold.hidden = true; show(on, w, none, now += 200); assert.equal(el.style.marginTop, `${below(1440, 900)}px`, 'and back');
assert.equal(thirdBar(doc) && byId.cooling, el, 'new code takes the element that is there');

// ---------- the strips on the gun ----------
const gun = () => ({ v: null, charge(v) { this.v = v; } }), mine = gun(), hand = gun(), pack = gun(), plain = gun(); let me = null;
const charged = ownCharge(mine, () => me);
charged(0.2); assert.equal(mine.v, 0.2, 'first person: no soldier of mine is there');
me = { body: { held: hand }, rig: pack }; charged(0.4); assert.deepEqual([mine.v, hand.v, pack.v], [0.4, 0.4, 0.4]);
me = { held: plain }; charged(0.6); assert.deepEqual([mine.v, plain.v, hand.v], [0.6, 0.6, 0.4], 'the plain figure, before the soldier has loaded');
const game = readFileSync(new URL('./public/game.js', import.meta.url), 'utf8');
assert(!/\bgun\.charge\(/.test(game), 'game.js sets how full my gun is with charged(), so that my soldier\'s gun follows');
console.log('ok: third person shows the cooldown of the gun in hand');
