// @scry.entry
// id: code.arena-performance-mode-test~d7bf5607
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:performance-mode", "performance-mode", "topic:testing", "testing"]
// summary: >
//   Test of ArenaCraft's Performance mode (public/performance-mode.js): it is kept in the browser, comes on by itself on a weak or slow device and never again after the player has
//   turned it off, draws fewer points, holds the effects back without forgetting their switches, and the plainer ground, ice and cavern have shaders of their own.
//   Also: test-performance-mode.js, auto detect, slow pictures, pixel ratio, plain shader.
// rationale: >
//   A mode that turns itself back on, or that loses the player's other settings, is worse than a slow game.
// applies: >
//   changing Performance mode, a graphics setting, the look of sloped ground or of the ice level
// seeded_questions:
//   - "What checks that Performance mode does not turn itself on again?"
//   - "test-performance-mode.js"
// @scry.entry.end
// `node test-performance-mode.js`, 1 s.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
globalThis.matchMedia = () => ({ matches: false });
const kept = new Map(), store = (v) => (v === undefined ? kept.delete('arena-performance') : kept.set('arena-performance', v));
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, writable: true, value: {} });
const perf = await import('./public/performance-mode.js'), gfx = await import('./public/graphics.js'), { mode } = perf, said = () => kept.get('arena-performance');

// ---------- which devices say that they are weak ----------
const is = (deviceMemory, hardwareConcurrency, touch = true) => perf.weak({ deviceMemory, hardwareConcurrency }, touch);
assert.ok(is(2, 8) && is(4, 4) && !is(4, 8) && !is(8, 8)); assert.ok(!is(2, 2, false), 'a computer with a mouse is only timed'); assert.ok(!is(undefined, 4), 'an iPhone says four processors, whatever it has');

// ---------- on and off, and who said so ----------
const yes = () => true, no = () => false;
assert.equal(perf.begin(false, no), false); assert.equal(said(), undefined, 'nothing is kept that nobody asked for');
assert.equal(perf.begin(true, yes), false, 'the big screen is left alone');
assert.equal(perf.begin(false, yes), true); assert.equal(said(), 'auto'); assert.ok(mode.news, 'the player is told'); mode.news = false;
assert.equal(perf.begin(false, no), true, 'it stays on at the next visit'); assert.ok(!mode.news, 'and is not told of again');
perf.choose(false); assert.equal(perf.begin(false, yes), false, 'once turned off it does not come back by itself');
perf.choose(true); assert.equal(perf.begin(false, no), true); perf.choose(false); assert.equal(perf.begin(false, yes), false);
store(); navigator = { webdriver: true }; assert.equal(perf.begin(false, yes), false, 'not in a browser run by a script'); store('1'); assert.equal(perf.begin(false), true, 'unless it is asked for'); navigator = {};

// ---------- by the time the pictures take ----------
// plays for `s` seconds with a picture every `ms`; what comes back is after how many seconds it asked for the mode
function play(ms, { s = 60, id = 'ice', playing = () => true, busy = false, t = perf.timer(), from = 1000 } = {}) { for (let now = from; now < from + s * 1000; now += ms) if (t.tick(now, id, playing((now - from) / 1000), busy)) return (now - from) / 1000; return null; }
store(); perf.begin(false, no);
{ const at = play(70); assert.ok(at > 10 && at < 13, `14 pictures a second: after ${at} s`); }
assert.equal(play(16.7), null, '60 a second'); assert.equal(play(33.4), null, '30 a second, as a phone that saves its battery draws');
assert.equal(play(42, { busy: true }), null, 'slower while the level is still being lit'); assert.ok(play(42)); assert.ok(play(60, { busy: true }));
assert.equal(play(70, { playing: () => false }), null, 'not in the menu'); assert.equal(play(70, { playing: (s) => s % 10 < 7 }), null, 'two spells on end, or not at all');
{ const t = perf.timer(); assert.equal(play(16.7, { t, s: 50 }), null); assert.equal(play(70, { t, from: 60000 }), null, 'only at the beginning of a level, not in the middle of a fight'); assert.ok(play(70, { t, from: 200000, id: 'sunder' }), 'and again on the next level'); }
{ const t = perf.timer(); let now = 0, asked = 0; for (let i = 0; i < 60; i++) { now += 1500; asked += t.tick(now, 'ice', true, false); } assert.equal(asked, 0, 'a page that was away is not a slow one'); }
perf.choose(false); assert.equal(play(70), null, 'never again after the player has turned it off'); store('auto'); perf.begin(false); assert.equal(play(70), null, 'nor while it is on');

// ---------- how many points ----------
const round = (w, h, screen) => Math.round(perf.ratio(w, h, screen) * 100) / 100;
store('0'); perf.begin(false); assert.deepEqual([round(1440, 900, 1), round(1280, 800, 2), round(844, 390, 3)], [1, 1.5, 1.5], 'as it always was');
store('1'); perf.begin(false); assert.deepEqual([round(960, 600, 2), round(1280, 800, 1.5), round(844, 390, 3), round(3440, 1440, 1), round(844, 390, 0.5)], [1, 0.77, 1, 0.6, 0.5]);

// ---------- the effects wait, and their switches keep what they say ----------
gfx.choose('dust', false); gfx.hold(true); assert.ok(Object.values(gfx.use).every((on) => !on)); assert.ok(gfx.allOn(), 'the switch for all of them has not moved');
gfx.hold(false); assert.deepEqual(Object.keys(gfx.use).filter((k) => !gfx.use[k]), ['dust']); gfx.choose('dust', true);

// ---------- the plainer ground ----------
const { skin } = await import('./public/ice-skin.js'), { landscape } = await import('./public/land.js'), { haze } = await import('./public/cavern-haze.js'), S = await import('./public/shared.js'), { default: orbit } = await import('./level.js');
const read = (m) => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader }; m.onBeforeCompile(s); return s.fragmentShader; }, looks = (s) => s.split('textureGrad(growth').length + s.split('textureLod(growth').length - 2;
S.setLevel({ ...orbit, ...orbit.levels.find((l) => l.id === 'sirocco') }); const sand = () => landscape(S.ground, S.GRID, S.LAND, [], { value: 0 }).rock;
store('1'); perf.begin(false); const ice1 = skin({ value: 0 }), sand1 = sand(); store('0'); perf.begin(false); const ice0 = skin({ value: 0 }), sand0 = sand();
for (const [a, b] of [[ice1, ice0], [sand1, sand0]]) { assert.notEqual(a.customProgramCacheKey(), b.customProgramCacheKey(), 'a shader of its own, or the first one made is used for both'); assert.notEqual(read(a), read(b)); }
assert.equal(looks(read(ice1)), 1); assert.ok(looks(read(ice0)) > 3); const calls = (m) => read(m).split('noise3(vAt').length - 1; assert.equal(calls(sand1), 1); assert.ok(calls(sand0) > 3);
for (const s of [read(ice1), read(sand1)]) assert.ok(s.includes('diffuseColor.rgb *= mix(') && !s.includes('undefined'));

// ---------- the cavern: no fog in the room, and the deadly pit still fades into its blue ----------
{ const [h] = orbit.levels.find((l) => l.id === 'ice').land.haze, full = [...haze([h])], light = [...haze([h], true)]; assert.ok(full[3] > 0 && light[3] < 0); assert.deepEqual(light.filter((_, i) => i !== 3), full.filter((_, i) => i !== 3)); assert.ok(haze(undefined, true).every((v) => v === 0)); }

// ---------- the switch is in the page, and the page can start the game anew ----------
const page = readFileSync(new URL('public/index.html', import.meta.url), 'utf8'), main = readFileSync(new URL('public/main.js', import.meta.url), 'utf8');
assert.ok(page.indexOf('id="set-performance"') < page.indexOf('id="set-glow"') && page.indexOf('id="set-performance"') > page.indexOf('<h2>Graphics</h2>'), 'above the switches it holds back'); assert.match(main, /keep\.restart = /);
console.log('performance mode: on for a slow device, off for good once the player says so, plainer ground, fewer points');
