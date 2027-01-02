// @scry.entry
// id: code.arena-crane-climb-test~f1d8aa32
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:testing", "testing", "topic:movement", "movement", "crane", "ladder", "sunder"]
// summary: >
//   Checks that people can climb ArenaCraft's tower crane from the ground into its cab and down again, on Sunder and in the Sandbox, with keys and with an analog stick, at three step rates; that
//   jump, a hard hit and a dash take them off the ladder; that nobody gets out of the mast or the cab on the way; that bots do not climb; what stops shots at the mast's bars and round the
//   cab's windows; that the cut parts of the model have their openings there; and that bots do not stay at the crane's foot while somebody is up in the cab. Also: test-crane-climb.js, ladder.js, braces.js, cut-model.js, crane-plan.js.
// applies: >
//   changing the crane, its ladder or its cab, changing move(), adding a ladder to a level
// seeded_questions:
//   - "What checks that people can climb the crane?"
//   - "test-crane-climb.js"
// @scry.entry.end
// `node test-crane-climb.js`, about 20 seconds.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as S from './public/shared.js';
import level from './level.js';
import { FROM, HOLES, PARTS } from './public/crane-plan.js';
import { boxHole, cut } from './public/cut-model.js';
import { knocked, onLadder } from './public/ladder.js';
import { grips, ladderHint, passed } from './public/climb-pose.js';
import { facing } from './rail-bounce.js';
import { create } from './sim.js';

const of = (id) => S.allLevels(level).find((l) => l.id === id), TOP = 27, DT = 1 / 125, close = (a, b, d = 0.05) => Math.abs(a - b) < d;
let C; const load = (id) => { const l = of(id); S.setLevel(l); C = l.cranes[0]; return l; }, at = (x, y, z) => [C[0] + x, C[1] + y, C[2] + z], rel = (e) => e.p.map((v, i) => v - C[i]), show = (e) => rel(e).map((v) => v.toFixed(2)).join(', ');
const body = (p, more) => ({ p: [...p], v: [0, 0, 0], ground: true, ...more }), key = { f: 1, s: 0, jump: false, crouch: false, yaw: Math.PI, leaves: true, edges: true, climb: true }; // as the page's own player; yaw 0 looks north, PI south, at the ladder
const inCab = (e) => { const [x, y, z] = rel(e); return e.ground && close(y, TOP) && z > 1 && z < 3.5 && Math.abs(x) < 1.3; }, inMast = (e) => { const [x, , z] = rel(e); return Math.abs(x) < 0.73 && Math.abs(z) < 0.73; };
function run(e, input, sec, { dt = DT, each } = {}) { let t = 0; for (; t < sec; t += dt) { S.move(e, typeof input === 'function' ? input(e, t) : input, dt); if (each?.(e, t)) break; } return t; }

for (const id of ['sunder', 'sandbox']) {
  load(id); assert.equal(S.ladders.length, 1); S.checkLevel({ ...of(id), levels: undefined });
  for (const dt of [1 / 125, 1 / 60, 1 / 30]) {
    const e = body(at(0, 0.01, -4)), t = run(e, key, 12, { dt, each: inCab }); assert(inCab(e), `${id}: at ${show(e)} after ${t.toFixed(1)} s`); // straight on from the north, holding one key
    assert(t > 4 && t < 6, `${id}: ${t.toFixed(1)} s up`);
    run(e, key, 1, { dt }); assert(inCab(e) && !e.rung, 'does not stay in the cab');
    const down = run(e, { ...key, yaw: 0 }, 12, { dt, each: (b) => b.ground && rel(b)[1] < 0.5 }); assert(rel(e)[1] < 0.5 && Math.abs(rel(e)[2]) < 1.5, `down: at ${show(e)}`); assert(down > 2.5 && down < 4.5, `${down.toFixed(1)} s down`);
    run(e, { ...key, yaw: 0 }, 1, { dt }); assert(rel(e)[2] < -2, 'walks out at the foot, still holding the key');
  }
  // in through the other two open sides, then to the ladder; backwards; sideways; and with a stick that is never quite straight
  for (const [from, yaw] of [[at(3, 0.01, 0), Math.PI / 2], [at(-3, 0.01, 0), -Math.PI / 2]]) { const e = body(from); run(e, { ...key, yaw }, 3, { each: (b) => Math.abs(rel(b)[0]) < 0.3 }); assert(run(e, key, 12, { each: inCab }) < 8, `${id}: from the side, at ${show(e)}`); }
  for (const keys of [{ f: -1, yaw: 0 }, { f: 0, s: 1, yaw: -Math.PI / 2 }, { f: 0.7, s: 0.6 }, { f: 0.9, s: -0.5 }]) { const e = body(at(0, 0.01, 0)); run(e, { ...key, ...keys, yaw: keys.yaw ?? Math.PI }, 12, { each: inCab }); assert(inCab(e), `${id}: ${JSON.stringify(keys)}, at ${show(e)}`); }
  { const e = body(at(0, 0.01, 0)); run(e, key, 1); run(e, (b, t) => ({ ...key, yaw: Math.PI + t * 3 }), 12, { each: inCab }); assert(inCab(e), 'cannot look round while climbing'); }
}

const l = load('sunder'); {
  const up = (y, more) => { const e = body(at(0, 0.01, 0), more); run(e, key, 8, { each: (b) => rel(b)[1] > y }); assert(e.rung && inMast(e), show(e)); return e; }, still = { ...key, f: 0 };
  const hang = up(10), was = rel(hang)[1]; run(hang, still, 3); assert(hang.rung && close(rel(hang)[1], was, 0.01), 'does not hang still'); assert(onLadder(S.ladders, hang.p)); assert(!onLadder(S.ladders, at(0, 0.01, 0.5)) && !onLadder(S.ladders, at(0, 27, 2.5)) && !onLadder(S.ladders, at(0, 10, 3)));
  run(hang, { ...key, yaw: 0 }, 0.5); assert(rel(hang)[1] < was - 3, 'does not go down'); run(hang, { ...key, f: -1 }, 9, { each: (b) => b.ground }); assert(hang.ground && rel(hang)[1] < 0.1);
  { const e = up(20); run(e, { ...still, jump: true }, DT); assert(!e.rung); run(e, still, 0.8); assert(rel(e)[1] < 16, 'jump does not let go'); run(e, key, 0.1); assert(e.rung, 'pushing at it does not take hold again'); }
  { const e = up(20); run(e, { ...still, jump: true }, DT); run(e, still, 3); assert(e.ground && close(rel(e)[1], 0) && inMast(e), 'does not fall all the way'); }
  { const e = up(20), y = rel(e)[1]; e.v = [0, 2, -6]; knocked(e, e.v); run(e, key, 0.4); assert(!e.rung && rel(e)[1] < y, 'a hard hit does not knock off'); run(e, key, 0.4); assert(e.rung, 'does not catch hold after a hit'); knocked(e, [1, 0, 1]); assert(e.rung, 'a light hit knocks off'); }
  { const e = up(8, { jet: true, fuel: 1 }); run(e, { ...still, jump: true }, 1); assert(!e.rung && rel(e)[1] > 13, 'the jetpack does not fly from it'); }
  { const e = up(8); S.dash(e, level.weapons.dash ?? Object.values(level.weapons).find((w) => w.kind === 'dash'), [0, 0, -1]); run(e, still, 0.6); assert(inMast(e), `dashed out of the mast to ${show(e)}`); }
  { const e = body(at(0, TOP, 2.6)); run(e, { ...key, yaw: 0 }, DT); run(e, (b, t) => ({ ...key, yaw: 0, jump: t < 0.05 }), 1.2); assert(e.rung && rel(e)[1] < TOP, 'who jumps out of the cab into the mast is not caught'); }
  // nobody gets out between the foot and the cab, nor through the cab's windows, whatever they press
  let n = 7; const rnd = () => (n = n * 48271 % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { const cab = i % 2, e = body(at(0, 0.01, 0)); if (cab) e.p = at(0, TOP, 2.6); else run(e, key, 9, { each: (b) => rel(b)[1] > 5 + i / 3 });
    for (let k = 0; k < 14; k++) { run(e, { ...key, yaw: rnd() * 6.3, f: Math.round(rnd() * 2 - 1), s: Math.round(rnd() * 2 - 1), jump: rnd() < 0.3, crouch: rnd() < 0.3 }, 0.35); const [, y] = rel(e); if (y < 3.2) break; assert(inMast(e) || (y > TOP - 0.5 && y < 29.2 && Math.abs(rel(e)[0]) < 1.3 && rel(e)[2] < 3.5), `${i}: got out to ${show(e)}`); } }
  // a bot, or whoever does not ask for it, walks past
  { const e = body(at(0, 0.01, -4)); run(e, { ...key, climb: undefined }, 5); assert(rel(e)[1] < 0.5 && !e.rung); }
}
{ // shots: through between the bars and not through them, in and out of the two open windows and nowhere else, and a shot off a bar knows which way that faces
  const shot = (a, b) => { const o = at(...a), v = at(...b).map((x, i) => x - o[i]), far = Math.hypot(...v), d = v.map((x) => x / far); return { free: S.rayWorld(o, d) > far - 1e-6, o, d, t: S.rayWorld(o, d) }; }, mid = (i) => (i + 0.5) * 30 / 9;
  for (const i of [1, 4, 7]) for (const [x, z] of [[0, -8], [8, 0], [-8, 0], [0, 8]]) {
    const aside = (a, b) => (x ? [0, b, a] : [a, b, 0]), from = (a, b) => (x ? [x, b, a] : [a, b, z]), y = mid(i);
    assert(!shot(from(0, y), aside(0, y)).free, 'a shot goes through the plate'); assert(!shot(from(0.56, y + 0.68), aside(0.56, y + 0.68)).free, 'a shot goes through a bar');
    assert(shot(from(0.7, y), aside(0.7, y)).free && shot(from(0, y + 0.9), aside(0, y + 0.9)).free && shot(from(0, y - 0.9), aside(0, y - 0.9)).free, 'a shot between the bars is stopped'); assert(!shot(from(1.25, y), aside(1.25, y)).free, 'a shot goes through a leg'); assert(!shot(from(0, i * 30 / 9), aside(0, i * 30 / 9)).free, 'a shot goes through a beam');
    const s = shot(from(0, y), aside(0, y)); assert.deepEqual(facing(s.o, s.d, s.t).map((v) => v + 0), [Math.sign(x), 0, Math.sign(z)]);
  }
  for (const [x, z] of [[0, -8], [8, 0], [-8, 0]]) assert(shot([x, 1.6, z], [0, 1.6, 0]).free, 'the way in is shut');
  const eye = [0.5, TOP + 1.58, 2.6];
  for (const [to, free, what] of [[[9, TOP + 1.3, 2.6], true, 'the front window'], [[0.6, TOP + 1.3, 9], true, 'the south window'], [[9, TOP - 12, 2.6], false, 'the front under its window'], [[0.5, 20, 6], false, 'the south side under its window'], [[-9, TOP + 1.3, 2.6], false, 'the west wall'], [[0.5, 40, 2.8], false, 'the roof'], [[0, 0, 2.6], false, 'the floor'], [[-6, TOP + 1.3, 9], false, 'the south wall']]) { assert.equal(shot(eye, to).free, free, `out through ${what}`); assert.equal(shot(to, eye).free, free, `in through ${what}`); }
  assert(!shot([9, TOP + 0.7, 2.6], [0.5, TOP + 0.7, 2.6]).free, 'whoever crouches is hidden');
}
{ // the model: cut, its openings are empty and nothing else is gone
  const sheet = new THREE.PlaneGeometry(1, 1, 1, 1), c = cut(sheet, [boxHole([-0.5, -0.5, -1], [0.5, 0.5, 1])], { p: [0, 0, 0], s: [2, 2, 2] }), area = (g) => { const p = g.attributes.position, i = g.index, v = (k) => new THREE.Vector3().fromBufferAttribute(p, i ? i.getX(k) : k); let sum = 0; for (let k = 0; k < (i ?? p).count; k += 3) sum += new THREE.Triangle(v(k), v(k + 1), v(k + 2)).getArea(); return sum; };
  assert(close(area(c), 0.75, 1e-5), `${area(c)}`); assert(c.attributes.uv && c.attributes.normal); for (let i = 0; i < c.attributes.uv.count; i++) assert(close(c.attributes.uv.getX(i), c.attributes.position.getX(i) + 0.5, 1e-5), 'the picture moves');
  const b = fs.readFileSync(new URL('./assets/crane.glb', import.meta.url)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), bin = b.subarray(28 + b.readUInt32LE(12));
  for (const name of Object.keys(HOLES)) for (const kind of ['near', 'far']) {
    const m = g.meshes[g.nodes.find((q) => q.name === `${FROM[name] ?? name}-${kind}`).mesh].primitives[0], read = (i, size, fn, each) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? size * each; return Array.from({ length: a.count * size }, (_, k) => bin[fn](from + Math.floor(k / size) * step + k % size * each)); };
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(read(m.attributes.POSITION, 3, 'readInt16LE', 2).map((v) => v / 32767), 3)); if (m.indices !== undefined) geo.setIndex(read(m.indices, 1, 'readUInt16LE', 2));
    const put = PARTS[name][0], made = cut(geo, HOLES[name], put), p = made.attributes.position; assert(area(made) < area(geo) && area(made) > area(geo) * 0.6, `${name}-${kind}: ${area(geo)} to ${area(made)}`);
    for (let i = 0; i < p.count; i += 3) { const mid = [0, 1, 2].map((k) => put.p[k] + put.s[k] * (put.back && k !== 1 ? -1 : 1) * (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3);
      for (const h of HOLES[name]) { const [u, v] = [0, 1, 2].filter((k) => k !== h.a), us = h.pts.map((q) => q[0]), vs = h.pts.map((q) => q[1]), m2 = [us.reduce((a, q) => a + q) / 4, vs.reduce((a, q) => a + q) / 4]; assert(!(mid[h.a] > h.from && mid[h.a] < h.to && Math.abs(mid[u] - m2[0]) < 0.3 && Math.abs(mid[v] - m2[1]) < 0.25), `${name}-${kind}: something is left in an opening at ${mid}`); } }
  }
}
{ // the figure on it, the sound of the rungs and the line on the screen
  const q = S.ladders[0]; let g = null; const e = body(at(0, 0.01, 0)), steps = []; run(e, key, 4, { each(b) { if (!b.rung) return; const old = g; g = grips(g, b.p, q, Math.PI, 1, DT); for (const [i, f] of g.feet.entries()) { assert(f[1] > b.p[1] - 0.45 && f[1] < b.p[1] + 0.95, 'a foot is off the body'); if (old) steps.push(Math.abs(f[1] - old.feet[i][1])); } assert(g.hand); } });
  assert(Math.max(...steps) < 0.2, 'a foot jumps'); assert.equal(grips(null, e.p, q, 0, 1, DT).hand, null, 'whoever looks away holds on behind their back');
  const seen = new Map(); let rings = 0; for (let y = 0; y <= 4.2; y += 0.01) rings += passed(seen, 1, y); assert(rings >= 9 && rings <= 10, `${rings} rungs`); passed(seen, 1, null); assert(!passed(seen, 1, 20), 'getting on is no rung');
  const hint = ladderHint(); assert.match(hint(true, 10, 'Space')[1], /Space: let go/); assert.equal(hint(true, 7000, 'Space'), null); for (let i = 0; i < 3; i++) { hint(false, 8000, ''); hint(true, 9000 + i, ''); } assert.equal(hint(true, 9100, ''), null, 'it goes on for ever');
}
{ // bots, with somebody up in the cab: they shoot at them, do not climb, and do not pile up at the foot
  let now = Date.now(); const real = Date.now; Date.now = () => now; const st = { level: 'sunder' }, game = create(st, level, { send() {}, cast() {} }), { id } = game.join('Ann', 'k'); game.enter(id, false); game.message(id, { t: 'bots', n: 8 });
  let foot = 0, all = 0; const spot = at(0.6, TOP, 2.7);
  for (let i = 0; i < 90 * 30; i++) { now += 1000 / 30; game.tick(1 / 30, now); const me = st.players[id]; if (me.dead) continue; me.hp = 1000; game.message(id, { t: 'm', e: me.epoch, p: spot, v: [0, 0, 0], yaw: 0, pitch: 0, w: 'rail' });
    for (const b of Object.values(st.players)) if (b.bot && !b.dead) { const [x, y, z] = rel(b); all++; if (Math.abs(x) < 1.5 && Math.abs(z) < 1.5) { assert(y < 4, `a bot climbed to ${y}`); foot++; } } }
  Date.now = real; assert(all > 0 && foot / all < 0.05, `bots are in the crane's foot ${(foot / all * 100).toFixed(1)}% of the time`);
}
const haste = l.items.find((i) => i.power === 'haste' && i.p[1] === 18); assert(haste && !S.blocked([haste.p[0], 18.05, haste.p[2]]), 'the Overdrive beside the crane is where it was');
console.log('crane climb ok: 4.5 s up the ladder into the cab on Sunder and in the Sandbox, 3 s down; shots pass between the bars and through two windows');
