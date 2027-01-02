// @scry.entry
// id: code.arena-point-fill-test~4f61d6d5
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:territories", "territories", "topic:advance", "advance"]
// summary: >
//   Checks that a capture point's ring and beam fill as far as the game says the point is taken: up while a team takes it, still while it is fought over, back when it is left, whole once it is taken. The beam fills round as the ring does, and is there for whoever stands in it. Also: capture progress test, taker, follow, fillable.
// applies: >
//   changing public/point-fill.js, public/ring.js or how circles are taken in Territories or Advance
// seeded_questions:
//   - "What checks the filling ring of a capture point?"
//   - "point fill test capture progress"
//   - "What checks that a capture beam is seen from inside it?"
// @scry.entry.end
// `node test-point-fill.js`. Drives sim.js directly, without a server or a browser.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { places } from './mode-places.js';
import * as T from './mode-territories.js';
import * as A from './mode-advance.js';
import { ROUND, fillable, follow, start } from './public/point-fill.js';
import { ring } from './public/ring.js';
import { beacon } from './public/level-beam.js';
import { flagModel } from './public/flag.js';
import { build } from './public/shapes.js';
import * as S from './public/shared.js';
import { TEAMS } from './public/modes.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const compiled = (mat) => { const { vertexShader, fragmentShader } = THREE.ShaderLib.basic, sh = { uniforms: {}, vertexShader, fragmentShader }; mat.onBeforeCompile(sh); return sh; };
const round = Function('x', 'z', `const atan = Math.atan2, fract = (q) => q - Math.floor(q), vRound = { x, y: z }; ${ROUND.replace('float', 'const')} return vAlong;`); // what the shader works out
const DT = 1 / 60, FAR = [70, 0.01, 0];
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
const put = (p, at) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], dead: false, hp: 100 });
// A match with one on each team, and a page that watches circle `i`: run() gives how full it is drawn on every frame.
function match(mode, i) {
  const st = { mode, bots: 0 }; let gm, s = start(); const game = create(st, flat, { send() {}, cast: (m) => { if (m.t === 's') gm = m.gm; } });
  const all = ['X', 'Y'].map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); return st.players[id]; }).sort((a, b) => a.team - b.team);
  const away = () => { put(all[0], FAR); put(all[1], [-70, 0.01, 0]); }; away();
  const run = (secs) => Array.from({ length: Math.round(secs / DT) }, () => { now += DT * 1000; game.tick(DT, now); if (gm) follow(s, gm.marks[i], DT); return { done: s.done, glow: s.glow, taker: s.taker, mark: gm?.marks[i] }; });
  run(0.2); return { st, all, away, run };
}
const last = (a) => a.at(-1), near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
const rises = (f) => f.every((x, i) => !i || x.done >= f[i - 1].done - 1e-9), steps = (f) => Math.max(...f.slice(1).map((x, i) => Math.abs(x.done - f[i].done)));
{ // Territories
  const m = match('territories', 0), [me, foe] = m.all, at = places('sandbox', 'zones')[0].p; assert.equal(last(m.run(0.1)).taker, null, 'nothing is drawn of a circle left alone');
  put(me, at); let f = m.run(T.TAKE / 2); near(last(f).done, 0.5, 0.05, 'half the time, half the ring'); assert.equal(last(f).taker, 0, 'in the colour of who takes it'); assert(rises(f) && steps(f) < 0.03, `it jumps by ${steps(f)}`);
  for (const x of f.slice(20)) near(x.done, (x.mark.take ?? 0) / 100, 0.05, 'the ring is as full as the game says');
  put(foe, at); f = m.run(1); near(last(f).done, 0.5, 0.05, 'fought over, it stands still'); assert.equal(last(f).mark.team, -2); assert.equal(last(f).taker, 0);
  m.away(); f = m.run(0.75); near(last(f).done, 0.25, 0.06, 'left, it goes back as it came'); f = m.run(1.5); assert.deepEqual([last(f).taker, last(f).glow], [null, 0], 'and is gone');
  put(me, at); f = m.run(T.TAKE + 0.1); assert.equal(last(f).mark.team, 0); assert.equal(last(f).done, 1, 'taken: all of it'); assert(rises(f)); f = m.run(1); assert.equal(last(f).taker, null, 'then it is the circle of that team as before');
  m.away(); put(foe, at); f = m.run(1); assert.equal(last(f).taker, 1, 'and the other team can take it over'); near(last(f).done, 1 / T.TAKE, 0.05, 'from nothing');
}
{ // one team's start of a circle is not the other's
  const s = start(); for (let i = 0; i < 60; i++) follow(s, { team: -1, take: 80, taker: 0 }, DT); near(s.done, 0.8, 0.01, 'x'); follow(s, { team: -1, take: 2, taker: 1 }, DT); assert(s.done < 0.02 && s.taker === 1, 'someone else begins at nothing');
  near(follow(start(), { team: -1, take: 60, taker: 1 }, DT).done, 0.6, 1e-9, 'whoever joins in the middle sees it at once'); assert.equal(follow(start(), { team: 1, take: 60 }, DT).taker, null, 'a bomb site has no taker, and does not fill');
}
{ // Advance: what is done stays done
  const m = match('advance', 0), at = places('sandbox', 'line')[0].p, a = m.all[m.st.m.attack], d = m.all[1 - m.st.m.attack];
  put(a, at); let f = m.run(A.TAKE / 2); near(last(f).done, 0.5, 0.03, 'half way'); assert.equal(last(f).taker, a.team); put(d, at); near(last(m.run(1)).done, 0.5, 0.03, 'a defender stops it'); m.away(); near(last(m.run(2)).done, 0.5, 0.03, 'and it stays');
  put(a, at); f = m.run(A.TAKE / 2 + 0.1); assert.equal(last(f).done, 1); assert.equal(last(f).mark.team, a.team);
}
{ // drawn: the shader takes it, and the ring and the beam say how far along they are
  const mat = new THREE.MeshBasicMaterial(), u = fillable(mat, { strong: 1 }), { vertexShader, fragmentShader } = THREE.ShaderLib.basic, sh = { uniforms: {}, vertexShader, fragmentShader }; mat.onBeforeCompile(sh);
  assert(/vAlong = along/.test(sh.vertexShader) && /uniform float fillDone/.test(sh.fragmentShader) && /step\( vAlong, fillDone \)/.test(sh.fragmentShader), 'three.js has changed its shader'); assert.equal(sh.uniforms.fillDone, u.fillDone);
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}) }) }) };
  const g = ring(), { wall, beam, lay, take } = g.userData; lay([0, 0, 0], 5);
  const w = wall.geometry.attributes, turn = (i) => w.along.getX(i) * 2 * Math.PI; for (let i = 0; i < w.along.count; i++) { near(w.position.getX(i), -5 * Math.sin(turn(i)), 1e-4, 'clockwise, seen from above'); near(w.position.getZ(i), 5 * Math.cos(turn(i)), 1e-4, 'all the way round'); }
  // the beam fills round its middle, and is as far at every side as the ring below it
  const B = compiled(beam.material); assert(B.fragmentShader.includes(ROUND) && /vRound = position\.xz - fillMid/.test(B.vertexShader) && !/along;/.test(B.vertexShader), 'the beam fills round'); assert.deepEqual(B.uniforms.fillMid.value.toArray(), [0, 0]);
  const lap = (x) => Math.abs(x - Math.round(x)); for (let i = 0; i < w.along.count; i++) near(lap(round(w.position.getX(i), w.position.getZ(i)) - w.along.getX(i)), 0, 1e-5, 'the same side first, the same way round');
  const W = compiled(wall.material), z = { team: -1 }; let at = 1000; for (const inside of [false, true]) for (const k of [20, 40, 90]) { for (let i = 0; i < 60; i++) take({ ...z, take: k, taker: 0 }, at += 16, inside); near(B.uniforms.fillDone.value, k / 100, 0.001, 'as far as the game says'); assert.equal(B.uniforms.fillDone.value, W.uniforms.fillDone.value, 'and as the ring'); assert.equal(B.uniforms.fillGlow.value, W.uniforms.fillGlow.value); }
}
{ // whoever stands in the circle, or in the beam itself, still sees the beam, fainter than from outside
  const g = ring(), { beam, lay, take, shine } = g.userData, seen = () => ({ a: beam.material.opacity, full: compiled(beam.material).uniforms.fillStrong.value }), z = { team: -1 }; lay([0, 0, 0], 5);
  assert.equal(beam.material.side, THREE.DoubleSide, 'from inside, its inner side'); assert(!beam.material.depthWrite);
  for (const m of [z, { team: 1 }, { team: -2 }, { by: 7 }, { ...z, take: 40, taker: 0 }]) { const at = JSON.stringify(m); take(m, 1000, false); const out = seen(); assert(beam.visible); take(m, 1016, true); const inn = seen(); assert(beam.visible, `gone from inside: ${at}`); assert(inn.a >= out.a / 2 && inn.a <= out.a && inn.full >= out.full / 2 && inn.full <= out.full, `inside ${inn.a} of ${out.a}: ${at}`); }
  assert(!/discard/.test(compiled(beam.material).fragmentShader.split('map_fragment')[1].split('alphamap')[0]), 'no part of it is left out');
  const f = flagModel(0, g), eye = new THREE.Vector3(0.1, 1.6, 0); for (const goal of [false, true]) { f.userData.show({ base: [0, 0, 0], home: true, goal }, [0, 0, 0], { now: 0, eye }); assert(beam.visible && beam.material.opacity > 0.05, 'nor does the beam over a flag go away'); } shine(false); near(beam.material.opacity, 0.22, 1e-9, 'x');
}
{ // Sunder's own beam over point B is that point's pillar
  const l = S.allLevels(level).find((x) => x.id === 'sunder'), parts = build(l.boxes, l.scenery).parts.filter((p) => p.kind === 'beacon'), [, B] = places('sunder', 'zones'), [A] = places('sunder', 'zones'); assert.equal(parts.length, 1);
  const scene = new THREE.Scene(), world = new THREE.Group(), b = beacon(parts[0].geo, parts[0].colour), was = b.material.color.getHex(), lit = (c) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.25).getHex(); scene.add(world); world.add(b);
  const g = ring(), { lay, take, free, beam } = g.userData; scene.add(g); lay(A.p, A.r); take({ team: 1 }, 1000, false, TEAMS[1].colour); assert.equal(b.material.color.getHex(), was, 'not over A');
  lay(B.p, B.r); take({ team: 0 }, 1016, false, TEAMS[0].colour); assert.equal(b.material.color.getHex(), lit(TEAMS[0].colour), 'it has the colour of who holds B'); near(beam.position.y + beam.scale.y / 2, 140, 1, 'both are as high');
  const box = b.geometry.boundingBox, mid = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2], [inner] = b.children; near(mid[0], B.p[0], 0.01, 'x'); near(mid[1], B.p[2], 0.01, 'z');
  for (const m of [b.material, inner.material]) { take({ team: -1, take: 40, taker: 1 }, 2000, false, TEAMS[0].colour); const c = compiled(m); assert(c.fragmentShader.includes(ROUND)); assert.deepEqual(c.uniforms.fillMid.value.toArray(), mid, 'it fills round its own middle'); assert.equal(c.uniforms.fillDone.value, g.userData.now().done, 'as far as the circle'); }
  assert(inner.material.side === THREE.BackSide && inner.material.transparent && inner.material.opacity <= 0.22 && inner.geometry === b.geometry, 'whoever flies through it sees it too, faintly');
  free(); assert.equal(b.material.color.getHex(), was, 'without a circle it is as the level has it');
}
console.log('a capture point fills as far as it is taken, stands still when fought over, goes back when left');
