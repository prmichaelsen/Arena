// The sights of the Range Beam and the Energy Laser: what they look like, and that whatever you hold is in front of them (public/behind.js).
import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from 'three';
import { sightLayer } from './public/behind.js'; import { reachSight } from './public/reach.js'; import { lockSight } from './public/lockon.js'; import level from './level.js';

const node = () => ({ style: {}, append() {}, after() {}, remove() { this.gone = true; } }), old = node(), made = [];
globalThis.document = { getElementById: (id) => (id === 'lock' ? old : id === 'cross' ? node() : null), createElement: () => { const e = node(); made.push(e); return e; } };
const parts = [], layer = { part(url, blurs) { const p = { url, blurs, shown: null, hide() { p.shown = null; }, show(px, look) { p.shown = { px, ...look }; } }; parts.push(p); return p; } };
const square = (url) => { const png = fs.readFileSync(new URL(`.${url}`, import.meta.url)); assert.equal(png.readUInt32BE(16), png.readUInt32BE(20), `${url} is square`); };

{ // the Range Beam: the four-arc picture, as wide as the beam, with three looks and the metres as text
  const s = reachSight(layer), [el, text] = made, [arcs] = parts, look = (r) => { s.show(r, 187.4, '#2bffb0'); return [arcs.shown.ink, arcs.shown.show, arcs.shown.rims.includes('#2bffb0'), text.textContent]; };
  assert.deepEqual(look({ far: 12, ok: true, who: false }), ['#2bffb0', 1, false, '12 m']); assert.deepEqual(look({ far: 9, ok: true, who: true }), ['#fff', 1, true, '9 m']);
  for (const [r, says] of [[{ far: 29.2, ok: false, who: false }, '30 m · too far'], [null, 'nothing in reach']]) assert.deepEqual(look(r), ['#ffb0a0', 0.5, false, says]);
  s.show(null, 187.4, '#2bffb0', true); assert.equal(text.textContent, 'nothing\nin reach'); s.show({ far: 29.2, ok: false }, 187.4, '#2bffb0', true); assert.equal(text.textContent, '30 m\ntoo far', 'on two lines in third person, clear of the gun');
  assert.equal(arcs.shown.px, 187.4); assert.equal(el.style.width, '374px'); s.hide(); assert(!arcs.shown && el.style.display === 'none'); square(arcs.url);
}
{ // the Energy Laser: three rings as big as asked, the one someone is in lights up, and the light runs round it with the charge
  parts.length = 0; const s = lockSight(layer), sizes = [300, 180, 90]; assert(old.gone, 'the rings of an older page are taken away'); assert.equal(parts.length, 6);
  let now = 0; const run = (on, k) => { for (let i = 0; i < 60; i++) s.show(sizes, on, k, now += 16); return parts.map((p) => p.shown); };
  let [d0, l0, d1, l1, d2, l2] = run(-1, null); assert.deepEqual([d0.px, d1.px, d2.px], sizes); assert.deepEqual([d0.show, d1.show, d2.show, l0.show, l1.show, l2.show], [0.62, 0.62, 0.62, 0, 0, 0]);
  [d0, l0, d1, l1, d2, l2] = run(1, 0.4); assert.equal(d1.show, 1); assert.equal(l1.full, 0.4); assert(l1.show > 0.95 && l0.show === 0 && l2.show === 0); assert.equal(l1.turn, d1.turn);
  assert.equal(run(1, 1)[3].full, 1, 'a full charge is a whole ring'); s.hide(); assert(parts.every((p) => !p.shown)); parts.forEach((p) => square(p.url));
  assert.equal(level.weapons.laser.lock.rings.length, 3);
}
{ // the layer: after the picture, first what is mine and solid, only how far off it is, then the sight, further off than anything
  const targets = [{}, {}], log = [], camera = new THREE.PerspectiveCamera(100, 1.6, 0.05, 900), img = { complete: true, naturalWidth: 768 };
  globalThis.Image = function () { return img; };
  document.createElement = () => ({ getContext: () => ({ clearRect() {}, drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) });
  const seen = (scene, cam) => { const out = []; scene.traverseVisible((o) => { if (o.isMesh && o.layers.test(cam.layers)) out.push(o.name); }); return out; };
  const renderer = { autoClear: true, domElement: { clientWidth: 1440, clientHeight: 900 }, getPixelRatio: () => 1, getDrawingBufferSize: (v) => v.set(1440, 900), setRenderTarget: (t) => log.push(['target', t]), clearDepth: () => log.push(['clear depth']),
    render(scene, cam) { log.push(['draw', scene.overrideMaterial ? 'mine' : 'sight', scene.overrideMaterial ? seen(scene, cam) : scene.children.filter((m) => m.visible).length, renderer.autoClear, scene.background]); } };
  const composer = { renderTarget1: targets[0], renderTarget2: targets[1], readBuffer: targets[1], render: () => log.push(['picture']) }, l = sightLayer(renderer, composer, camera);
  assert(targets.every((t) => t.depthTexture.isDepthTexture));
  const mesh = (name, more) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(more)); m.name = name; return m; }, gun = new THREE.Group(), body = new THREE.Group(), world = new THREE.Scene();
  gun.add(mesh('metal'), mesh('flame', { transparent: true })); body.add(mesh('body')); body.visible = false; camera.add(gun); world.add(camera, body);
  const p = l.part('/assets/reach-circuit.png', [1, 4, 12]);
  l.render([gun, undefined]); assert.deepEqual(log, [['picture']], 'nothing more to draw without a sight');
  log.length = 0; p.show(187, { ink: '#2bffb0' }); l.render([gun, body]);
  assert.deepEqual(log, [['picture'], ['target', null], ['clear depth'], ['draw', 'mine', ['metal'], false, null], ['draw', 'sight', 1, false, null]]);
  assert(renderer.autoClear && camera.layers.mask === 1 && gun.parent === camera, 'everything is as it was');
  log.length = 0; gun.visible = false; body.visible = true; l.render([gun, body]); assert.deepEqual(log[3][2], ['body'], 'in third person it is my own figure');
  assert(p.mesh.material.depthTest && !p.mesh.material.depthWrite); const z = +p.mesh.material.vertexShader.match(/0\.9\d+/)[0], { near: n, far: f } = camera; assert((f + n) / (f - n) - 2 * f * n / ((f - n) * 8) < z, 'all that is mine, up to 8 m off, is in front of it');
  const w = p.mesh.material.uniforms.reach.value; assert(Math.abs(w.x * 720 - w.y * 450) < 1e-9 && w.y * 450 > 187 && w.y * 450 < 187 + 40, 'round, and as big as asked with room for its rim');
  p.hide(); log.length = 0; l.render([gun]); assert.deepEqual(log, [['picture']]);
}
console.log('the gun is in front of its sight');
