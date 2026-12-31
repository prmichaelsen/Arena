// The reload bar has the colour of the gun in hand, and its three states are told apart from every gun's colour.
// `node test-reloadbar.js`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from './public/shared.js';
import * as VH from './public/vehicles.js';
import level from './level.js';
import { look, paint, css, PLAIN, RED, GOLD } from './public/reloadbar.js';

const element = () => ({ className: '', firstElementChild: { style: {} }, style: { set: {}, setProperty(k, v) { this.set[k] = v; } } });
const guns = { ...level.weapons, ...VH.GUNS }; for (const l of S.allLevels(level)) Object.assign(guns, l.weapons);
assert(Object.keys(guns).length >= 13);

const bar = element(); // one bar, one gun after the other: it follows at once
for (const [id, w] of Object.entries(guns)) {
  paint(bar, w, 0.4, { boost: false, dry: false, charge: null });
  assert.equal(bar.style.set['--fill'], css(w.colour ?? PLAIN), `${id}: the bar has the gun's colour`); assert.equal(bar.className, ''); assert.equal(bar.firstElementChild.style.width, '40%');
}
assert.equal(css(0x00e5ff), '#00e5ff'); assert.equal(css(0x0000ff), '#0000ff', 'zeros in front are kept');
assert.equal(look({}).colour, '#00e5ff', 'a gun without a colour'); assert.equal(look({ colour: 0 }).colour, '#000000', 'black is a colour');

for (const w of [guns.sniper, guns.shotgun, guns.rail]) { // states go over the gun's colour, and never by colour alone
  assert.deepEqual(look(w, { boost: true }), { state: 'boost', colour: GOLD }); assert.deepEqual(look(w, { dry: true }), { state: 'dry', colour: RED });
  assert.equal(look(w, { dry: true, boost: true }).state, 'dry', 'empty matters more: you cannot fire');
  assert.equal(look(w, { charge: 0, boost: true }).state, 'rainbow'); assert.equal(look(w, { charge: 1 }).state, 'rainbow full'); assert.equal(look(w).state, '');
}
paint(bar, guns.laser, 0.5, { charge: 0.5 }); assert.equal(bar.className, 'rainbow'); assert.equal(bar.style.set['--whole'], '200%');
paint(bar, guns.laser, 1, { charge: null }); assert.equal(bar.className, '', 'after the shot it is a plain bar again');

const page = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'), game = readFileSync(new URL('./public/game.js', import.meta.url), 'utf8');
for (const rule of ['var(--fill', '#reload.dry i { background: repeating-linear-gradient', '#reload.boost { box-shadow', '#reload.rainbow i']) assert(page.includes(rule), `index.html has ${rule}`);
assert.equal(game.match(/\$\('reload'\)/g).length, 1, 'one place in game.js sets the bar, so nothing clears what it set');
console.log('ok: the reload bar follows the gun');
