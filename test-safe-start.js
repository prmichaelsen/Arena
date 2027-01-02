// @scry.entry
// id: code.arena-test-safe-start~4c4743dd
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:safe-start", "safe-start", "topic:testing", "testing"]
// summary: >
//   Runs ArenaCraft's real main.js against a stand-in for the browser, with a game that fails to start in every way we know, and checks that it never ends in a menu that does nothing:
//   no 3D, an effect that throws, a picture that fails every time, blocked site storage, a server that does not answer. Also that one broken effect or shader goes off by itself.
//   Also: test-safe-start.js, only the menu, no level cards, blank menu, keep.plain, WebGL blocked, localStorage SecurityError, fails, suspects.
// rationale: >
//   On 2027-01-02 a player saw only the menu, with no levels, no scene and no word about why.
// applies: >
//   changing main.js, safe-start.js, screen.js, local.js or graphics.js, adding an effect or a setting that is read while the game starts
// seeded_questions:
//   - "What checks that ArenaCraft starts when an effect or a setting fails?"
//   - "test-safe-start.js"
// @scry.entry.end
// `node test-safe-start.js`, 2 s. With an argument, only the parts whose name holds it.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const real = globalThis.setTimeout, wait = (ms = 20) => new Promise((r) => real(r, ms));
globalThis.setTimeout = (f, ms = 0, ...a) => real(f, ms / 50, ...a); // the page's seconds go by fast here
const errors = []; console.error = (...a) => errors.push(a.map(String).join(' '));

// ---------- a browser, as far as main.js and safe-start.js know ----------
class Element {
  constructor(id = '') { this.id = id; this.children = []; this.textContent = ''; this.dataset = {}; }
  setAttribute() {} append(...x) { this.children.push(...x); } replaceChildren(...x) { this.children = x; }
  after(x) { ids[x.id] = x; } remove() { delete ids[this.id]; } addEventListener() {}
}
let ids = {}, page = 0;
const level = { id: 'orbit', menu: [{ id: 'orbit', name: 'Orbit', about: 'The big one.', card: 'a.jpg' }, { id: 'pocket', name: 'Pocket', about: 'Small.' }] };
const DENIED = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } };
// Loads the page with a game of our own. start(keep, n) is the game's n-th start; what comes back tells what the player sees.
async function load(start, { session = { getItem: () => 'k'.repeat(32), setItem() {} }, boots = [] } = {}) {
  const heard = {}, frames = [], keeps = []; let starts = 0, loads = 0;
  ids = { levels: new Element('levels'), name: new Element('name'), menu: new Element('menu') };
  ids.ui = { get innerHTML() { return 'as made'; }, set innerHTML(_) { ids.levels.children = []; delete ids.fault; } };
  Object.assign(globalThis, {
    location: { protocol: 'http:', host: 'x', search: '', pathname: '/', reload() { loads++; } }, sessionStorage: session, history: { pushState() {} },
    requestAnimationFrame(f) { frames.push(f); }, addEventListener(what, f) { heard[what] = f; },
    document: { createElement: () => new Element(), getElementById: (id) => ids[id] ?? null, querySelector: (q) => (q === 'style' ? { textContent: '' } : ids.menu) },
    async fetch() { const s = boots.shift(); if (s) return { ok: false, status: s, json: async () => { throw new Error('not JSON'); } }; return { ok: true, json: async () => ({ v: 1, level }) }; },
    play(keep) { keeps.push({ plain: !!keep.plain, data: keep.data }); return start(keep, ++starts); },
  });
  const main = import(`./public/main.js?${++page}`).catch((e) => errors.push(`main.js stopped: ${e.message}`)); // in a browser this only goes to the console
  await Promise.race([main, wait(40)]); // it goes on for as long as there is no 3D
  const sent = () => { let held = false; heard.submit?.({ preventDefault() { held = true; } }); return !held; };
  return { get cards() { return ids.levels.children.length; }, get says() { return ids.fault?.textContent ?? ''; }, get starts() { return starts; }, get loads() { return loads; }, keeps, sent,
    draw(n = 1) { for (let i = 0; i < n; i++) frames.splice(0).forEach((f) => f(i * 16)); } };
}
registerHooks({ resolve: (what, context, next) => (what.startsWith('/v/') ? { url: `data:text/javascript,export const start = (keep) => play(keep)//${page}`, shortCircuit: true } : next(what, context)) });
const canvas = { addEventListener() {} };
// a game that draws the level cards once it has 3D, as game.js does
const game = (keep, more = {}) => { keep.renderer ??= { domElement: canvas }; ids.levels.children = level.menu.map(() => new Element()); return { frame() {}, note() {}, message() {}, stop: () => ({ hp: 70 }), dispose() {}, ...more }; };
const parts = {
  async 'all is well'() {
    const p = await load((keep) => game(keep)); assert.equal(p.cards, 2); assert.equal(p.says, ''); assert.equal(p.starts, 1); assert.equal(p.keeps[0].plain, false);
    await wait(60); assert.equal(p.says, '', 'no message about loading once it runs');
  },
  async 'an effect or a saved setting throws while the game starts'() {
    const p = await load((keep) => { keep.renderer ??= { domElement: canvas }; if (!keep.plain) throw new Error('film is not a function'); return game(keep); });
    assert.equal(p.cards, 2, 'the level cards are there'); assert.deepEqual(p.keeps.map((k) => k.plain), [false, true], 'the second try is without effects and saved settings');
    assert.match(p.says, /without its graphics effects.*film is not a function/); p.draw(3);
  },
  async 'the browser gives no 3D, and then it does'() {
    const p = await load((keep, n) => { if (n < 4) { keep.why3d = 'blocked'; throw new Error('THREE.WebGLRenderer: Error creating WebGL context.'); } return game(keep); });
    assert.equal(p.cards, 2, 'the level cards are there'); assert.match(p.says, /not giving this page 3D.*The browser says: blocked/); assert.equal(p.sent(), false, 'Fight does not load the page again'); p.draw();
    await wait(300); assert.equal(p.starts, 4, 'it starts by itself when there is 3D'); assert.equal(p.says, ''); assert.equal(p.keeps[3].plain, false, 'with everything on');
  },
  async 'nothing helps'() {
    const p = await load((keep) => { keep.renderer ??= { domElement: canvas }; throw new Error('no level'); });
    assert.equal(p.cards, 2); assert.match(p.says, /could not start.*no level/); assert.equal(p.starts, 2); p.draw(3);
  },
  async 'every picture fails'() {
    let drawn = 0; const p = await load((keep) => game(keep, { frame() { if (!keep.plain) throw new Error('bad picture'); drawn++; } }));
    p.draw(59); assert.equal(p.starts, 1); p.draw(3); await wait(); p.draw(5); assert.equal(p.starts, 2); assert.ok(drawn > 0, 'it draws again');
    assert.deepEqual(p.keeps[1], { plain: true, data: { hp: 70 } }, 'the player keeps their place'); assert.match(p.says, /bad picture/);
  },
  async 'site storage is blocked'() { const p = await load((keep) => game(keep), { session: DENIED }); assert.equal(p.cards, 2); assert.equal(p.starts, 1); },
  async 'the server does not answer at first'() { const p = await load((keep) => game(keep), { boots: [502, 502] }); await wait(300); assert.equal(p.cards, 2); assert.equal(p.says, ''); },
  async 'the settings themselves'() {
    const { local } = await import('./public/local.js'); Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
    assert.equal(local.getItem('arena-glow'), null); local.setItem('arena-glow', 0); assert.equal(local.getItem('arena-glow'), '0', 'kept while the page is open');
    const kept = { 'arena-mouse': '9', 'arena-name': 'Ann', 'arena-pad-x': '{}' }; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept[k] ?? null, setItem(k, v) { kept[k] = String(v); } } });
    assert.equal(local.getItem('arena-mouse'), '9'); local.plain(true); assert.equal(local.getItem('arena-mouse'), null, 'not used'); assert.equal(local.getItem('arena-name'), 'Ann', 'but the name is');
    local.setItem('arena-mouse', 2); assert.equal(local.getItem('arena-mouse'), '2'); assert.equal(kept['arena-mouse'], '2'); local.plain(false);
  },
  async 'one effect fails, and the others stay'() {
    globalThis.matchMedia = () => ({ matches: false }); const THREE = await import('three'), gfx = await import('./public/graphics.js');
    // a picture whose stains cannot be worked out, as there is no canvas here
    const map = Object.assign(new THREE.Texture({ complete: true, naturalWidth: 8, width: 8, height: 8 }), { userData: { picture: 'deck' } }), m = new THREE.MeshPhongMaterial({ map }), world = new THREE.Group(); world.add(new THREE.Mesh(new THREE.BufferGeometry(), m));
    globalThis.document = { createElement() { throw new Error('no canvas'); } }; gfx.dress(world, { boxes: [] });
    assert.equal(m.map, map, 'the clean picture'); assert.ok('GLOSS' in m.defines, 'still shiny'); assert.deepEqual(Object.keys(gfx.use).filter((k) => !gfx.use[k]), ['worn']);
    gfx.choose('all', false); gfx.choose('all', true); gfx.choose('worn', true); assert.ok(!gfx.use.worn, 'no switch brings it back');
    assert.deepEqual(gfx.allFail(new Error('x')).length, 7); assert.ok(Object.values(gfx.use).every((on) => !on)); assert.deepEqual(gfx.allFail(new Error('x')), [], 'news only once');
  },
  async 'a shader that the graphics card does not take'() {
    const gfx = await import('./public/graphics.js?shaders'), { watchShaders, screen } = await import('./public/screen.js'), { film } = await import('./public/film.js'), { OutputPass } = await import('three/addons/postprocessing/OutputPass.js');
    const { dust } = await import('./public/dust.js'), { headlights } = await import('./public/headlights.js'), THREE = await import('three');
    const pass = new OutputPass(), set = film(pass); set(true); assert.deepEqual(gfx.suspects(pass.material.fragmentShader), ['film']); set(false); assert.deepEqual(gfx.suspects(pass.material.fragmentShader), []);
    assert.deepEqual(gfx.suspects(dust(new THREE.Scene(), false).mesh.material.vertexShader), ['dust']); assert.deepEqual(gfx.suspects(headlights(new THREE.Group(), 1, 1).material.fragmentShader), ['beams']);
    const soft = '#define SHADOWMAP_TYPE_VSM\n'; assert.deepEqual(gfx.suspects(soft), ['soft']); assert.deepEqual(gfx.suspects(`${soft}#define GLOSS \n`), ['gloss'], 'soft shadows are in all of them'); assert.deepEqual(gfx.suspects(`${soft}#define ICE_LIGHT \n`), ['leaves']);
    const told = [], r = { debug: {} }; let lost = true; watchShaders(r, (...a) => told.push(a)); const gl = { isContextLost: () => lost, getProgramInfoLog: () => '', getShaderInfoLog: (s) => `${s} bad`, getShaderSource: (s) => s };
    r.debug.onShaderError(gl, 'p', 'v', 'f'); assert.equal(told.length, 0, 'a page that lost its 3D blames no shader'); lost = false; r.debug.onShaderError(gl, 'p', 'v', 'f'); assert.deepEqual(told, [['v\nf', 'v bad\nf bad']]);
    // the smooth edges or the fast card are refused: asked again without them
    globalThis.document = { createElement: () => ({ addEventListener(_, f) { this.f = f; } }) }; const asked = [];
    assert.equal(screen({}, (o) => { asked.push(!!o.antialias); if (o.antialias) throw new Error('no'); return 'yes'; }), 'yes'); assert.deepEqual(asked, [true, false]);
    const keep = {}; assert.throws(() => screen(keep, (o) => { o.canvas.f({ statusMessage: 'blocked' }); throw new Error('none'); }), /none/); assert.equal(keep.why3d, 'blocked');
  },
};
let bad = 0;
for (const [name, run] of Object.entries(parts)) {
  if (process.argv[2] && !name.includes(process.argv[2])) continue;
  errors.length = 0; try { await run(); } catch (e) { bad++; console.log(`FAILED  ${name}: ${e.message.split('\n')[0]}${errors.length ? `   (${errors[0].slice(0, 160)})` : ''}`); }
}
console.log(bad ? `${bad} of ${Object.keys(parts).length} parts failed` : 'the game starts, or says why it does not');
process.exit(bad ? 1 : 0);
