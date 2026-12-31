// The Dash Beam's two looks (public/dash-look.js): the usual one until a player picks the other, by Settings or the L key; the pick is kept, and
// the server tells everyone. What the gun does stays the same. `node test-dash-look.js`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LOOKS, USUAL, dashLook, isDark, lookOf } from './public/dash-look.js';
import { launcher } from './public/launcher.js';
import { DASH_GUN } from './public/dash-gun.js';
import { wings } from './public/dash.js';
import { create } from './sim.js';
import level from './level.js';

assert.deepEqual([USUAL, isDark(USUAL), isDark('dark')], ['light', false, true]);
for (const x of [undefined, null, 'blue', 'toString', {}, 7]) assert.equal(lookOf(x), 'light', 'anything unknown is the usual look');

{ // the pick on my own page
  globalThis.Option = class { constructor(text, value) { Object.assign(this, { text, value }); } };
  const store = {}, kept = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, told = [], said = [], select = { replaceChildren(...o) { this.options = o; } }, open = () => dashLook({ select, tell: (m) => told.push(m), said: (n) => said.push(n), kept });
  let mine = open(); assert.equal(mine.dark, false); assert.equal(select.value, 'light'); assert.deepEqual(select.options.map((o) => o.value), Object.keys(LOOKS)); assert.equal(told.length, 0, 'nothing to say before the game is joined');
  mine.other(); assert(mine.dark && select.value === 'dark'); assert.deepEqual([told, said], [[{ t: 'look', dash: 'dark' }], [LOOKS.dark]]);
  mine = open(); assert(mine.dark, 'kept for the next visit'); mine.send(); assert.equal(told.at(-1).dash, 'dark');
  select.value = 'light'; select.onchange(); assert(!mine.dark && store['arena-dash-look'] === 'light'); assert.equal(told.at(-1).dash, 'light');
}
{ // what the server does with it
  const all = [], sim = create({}, { ...level }, { send() {}, cast: (m) => all.push(m) }), who = () => all.filter((m) => m.t === 'who'), run = () => { all.length = 0; for (let i = 0; i < 4; i++) sim.tick(0.016); };
  const { id } = sim.join('Ann', 'a'), { id: other } = sim.join('Bob', 'b'); sim.enter(id); sim.enter(other); run(); assert.equal(who().length, 0);
  const lookNow = (p) => who().at(-1).ps.find((x) => x.id === p).look;
  sim.message(id, { t: 'pause', on: true }); sim.message(id, { t: 'look', dash: 'dark' }); run(); assert.equal(who().length, 1, 'told once, also from the menu'); assert.deepEqual([lookNow(id), lookNow(other)], ['dark', undefined]);
  for (let i = 0; i < 50; i++) sim.message(id, { t: 'look', dash: 'dark' }); run(); assert.equal(who().length, 0, 'the same pick again is no news');
  for (let i = 0; i < 51; i++) sim.message(id, { t: 'look', dash: i % 2 ? 'dark' : 'light' }); run(); assert.equal(who().length, 1, 'many changes at once are told once'); assert.equal(lookNow(id), 'light');
  sim.message(id, { t: 'look', dash: { toString: 1 } }); sim.message(id, { t: 'look' }); run(); assert.equal(who().length, 0);
}
{ // the light: the same blades and jets, and the sheet behind them follows whoever dashes, also when they change in the middle of it
  const beams = launcher(); beams.fit(DASH_GUN.dash.launch); assert.equal(beams.uniforms.dark.value, 0, 'the usual look to start with');
  const scene = new THREE.Scene(), run = wings(scene), feet = new THREE.Vector3(), held = { dash: () => (k, a, b) => { a.set(-k, 1, feet.z); b.set(k, 1, feet.z); } };
  run.start(3, level.weapons.dash, [0, 0, -1], [1, 0, 0], level.weapons.dash.lasts); const u = run.live.get(3).sheet.material.uniforms;
  const step = (dark) => { feet.z -= 1; run.frame(0.05, () => ({ held, dark, at: feet, up: 1 })); return u.dark.value; };
  step(false); assert.equal(step(false), 0); assert.equal(step(true), 1); assert.equal(step(undefined), 0);
}
const out = readFileSync(new URL('./node_modules/three/examples/jsm/shaders/OutputShader.js', import.meta.url), 'utf8'); assert(out.includes('texture2D( tDiffuse, vUv )'), 'the line of three.js that game.js changes, so that a colour below black shows as black');
const page = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'); assert(page.includes('id="set-dash"') && page.includes('<dt>L</dt>'), 'it is in Settings and in the list of keys');
console.log('the two looks of the dash beam ok');
