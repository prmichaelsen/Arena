// @scry.entry
// id: code.arena-test-leaf-landing~dabaca8e
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:testing", "testing", "topic:mirewood", "mirewood", "leaf-landing", "leaves", "one-way-platform"]
// summary: >
//   Test of ArenaCraft's room setting Leaf Landing: off it changes nothing, on it people pass up through Mirewood's bunches of leaves, land on them, run over
//   them, jump from one to the next, stay on them when they crouch and get down over the edge; shots and rockets pass both ways; bots' trial runs and creatures fall through; and the tops lie where the
//   page draws the leaves. Also: one-way platform test, leaf tops against drawn leaves, modes' circles without leaves in them, test-leaf-landing.js.
// applies: >
//   changing Leaf Landing, Mirewood's trees or leaves, or how people move
// seeded_questions:
//   - "What tests the leaf platforms on Mirewood?"
//   - "test-leaf-landing.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as sim from './sim.js';
import level from './level.js';
import { leafTops, topAt } from './public/leaf-landing.js';
import { DIALS, clean, normal, tuned } from './public/dials.js';
const brush = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => brush }) };
const S = await import('./public/shared.js'), { grow } = await import('./public/forest.js'), { walkLook } = await import('./public/walks.js');

const levels = S.allLevels(level), plain = levels.find((l) => l.id === 'mirewood'), ON = { ...normal(), leaflanding: 1 }, on = tuned(plain, ON), DT = 1 / 125;
const still = { f: 0, s: 0, jump: false, yaw: 0, leaves: true }, show = (p) => p.map((v) => v.toFixed(2)).join(', '), body = (p, v = [0, 0, 0]) => ({ p: [...p], v: [...v], ground: false });
const listOf = (l) => { S.setLevel(l); return leafTops({ ground: S.ground, boxes: S.boxes, pads: S.pads, walks: S.walks, wood: S.wood }).list; };
const all = listOf(on), inside = all.filter((b) => Math.abs(b.x) < 64 && Math.abs(b.z) < 64), run = (e, input, sec, each) => { for (let t = 0; t < sec; t += DT) { S.move(e, input, DT); if (each?.(e)) break; } return e; };
// bunches with nothing over, under or beside them for a while, so that it is clear what stops whom
const clear = inside.filter((b) => !all.some((o) => o !== b && Math.hypot(o.x - b.x, o.z - b.z) < Math.max(o.a, o.b) + Math.max(b.a, b.b) + 0.3 && Math.abs(o.y - b.y) < 3.2) && !S.blocked([b.x, b.y - 2.5, b.z], 7, 0.6));
assert(inside.length > 2000 && clear.length > 100, `${inside.length} bunches, ${clear.length} of them by themselves`);

{ // ---------- off, unless the host turns it on ----------
  assert.equal(DIALS.leaflanding.normal, 0); assert.equal(tuned(plain, normal()), plain); assert.equal(clean(null).leaflanding, 0);
  S.setLevel(plain); assert.equal(S.leafLanding, false); for (const b of clear.slice(0, 40)) { const e = run(body([b.x, b.y + 2, b.z]), still, 3, (x) => x.ground); assert(e.p[1] < b.y - 1, `landed on leaves with the setting off, at ${show(e.p)}`); }
  for (const l of levels) { S.setLevel(tuned(l, ON)); assert.equal(S.leafLanding, ['mirewood', 'sandbox'].includes(l.id), `${l.id}: only where there are trees`); }
}
S.setLevel(on);
{ // ---------- up through, and down onto it ----------
  let rest = 0;
  for (const b of clear) {
    const e = body([b.x, b.y - 2, b.z], [0, S.JUMP, 0]); let top = -99; run(e, still, 3, (x) => { top = Math.max(top, x.p[1]); return x.ground; });
    assert(top > b.y + 1, `stopped from below at ${show(e.p)}`); assert(e.ground && Math.abs(e.p[1] - topAt(b, e.p[0], e.p[2])) < 0.01, `fell to ${show(e.p)} through the leaves at ${b.y.toFixed(2)}`); assert(S.onLeaves(e.p));
    const at = [...e.p]; run(e, still, 1); assert.deepEqual(e.p.map((v) => +v.toFixed(3)), at.map((v) => +v.toFixed(3)), 'does not stand still'); rest++;
    const f = run(body([b.x, b.y + 3, b.z], [0, -49, 0]), still, 2, (x) => x.ground); assert(Math.abs(f.p[1] - b.y) < 0.1, `fell through at full speed, to ${show(f.p)}`);
  }
  console.log(`up through ${rest} bunches and down onto them`);
}
{ // ---------- running on one, over its edge, and a jump to the next ----------
  let far = 0, n = 0;
  for (const b of clear.slice(0, 120)) for (const yaw of [0, 1.6, 3.1, 4.7]) {
    const e = run(body([b.x, b.y + 0.1, b.z]), still, 0.3); let last = [...e.p]; run(e, { ...still, f: 1, yaw }, 3, (x) => { const y = topAt(b, x.p[0], x.p[2]); if (!x.ground || y === null) return true; assert(Math.abs(x.p[1] - y) < 0.02, `off the top at ${show(x.p)}`); last = [...x.p]; return false; });
    if (e.ground) { assert(S.onLeaves(e.p) ? topAt(b, e.p[0], e.p[2]) === null || S.blocked([e.p[0] - Math.sin(yaw) * 0.1, e.p[1], e.p[2] - Math.cos(yaw) * 0.1]) : S.blocked([e.p[0], e.p[1] - 0.05, e.p[2]]), `hangs in the air at ${show(e.p)}`); continue; } // a trunk in the way, or a step onto the next one
    far += Math.hypot(last[0] - b.x, last[2] - b.z); n++;
  }
  console.log(`running from the middle of a bunch, the edge comes after ${(far / n).toFixed(1)} m`);
  const near = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z); return d > a.a + b.a + 0.5 && d < 11 && b.y - a.y < 2.6 && b.y - a.y > -4; }; let tried = 0, made = 0;
  for (const a of clear) for (const b of inside) { if (a === b || !near(a, b) || tried > 400) continue; const e = run(body([a.x, a.y + 0.1, a.z]), still, 0.2); let i = 0; tried++;
    for (; i < 250; i++) { // somebody who steers: at any moment towards the speed that brings them over it when they come down
      const fall = Math.max(0.05, (e.v[1] + Math.sqrt(Math.max(0, e.v[1] ** 2 + 2 * S.GRAVITY * (e.p[1] - b.y)))) / S.GRAVITY), left = i ? fall : 1, x = (b.x - e.p[0]) / left - e.v[0], z = (b.z - e.p[2]) / left - e.v[2];
      S.move(e, { ...still, f: Math.hypot(x, z) > 0.5 ? 1 : 0, jump: i === 0, yaw: Math.atan2(-x, -z) }, DT); if (i > 5 && e.ground) break;
    }
    if (e.ground && S.onLeaves(e.p)) made++; }
  console.log(`a jump at the next bunch ends on leaves ${made} times of ${tried}`); assert(tried > 100 && made > tried * 0.6);
}
{ // ---------- crouch on leaves is a crouch like any other: nobody falls through (the originator, 2027-01-02) ----------
  let off = 0;
  for (const b of clear) {
    const e = run(body([b.x, b.y + 0.1, b.z]), still, 0.3), at = [...e.p]; assert(e.ground); let low = 0;
    for (const crouch of [true, false, true, true]) run(e, { ...still, crouch }, 0.4, (x) => { assert(x.ground && Math.abs(x.p[1] - at[1]) < 0.01, `crouched and fell to ${show(x.p)}`); if (x.low) low++; }); assert(low > 50, 'does not crouch');
    const f = run(body([b.x, b.y + 2, b.z]), { ...still, crouch: true }, 2, (x) => x.ground); assert(f.ground && Math.abs(f.p[1] - topAt(b, f.p[0], f.p[2])) < 0.01, `fell through with crouch held, to ${show(f.p)}`);
    for (const crouch of [true, false]) for (const yaw of [0, 2.1, 4.2]) { const w = run(body([b.x, b.y + 0.1, b.z]), still, 0.3); run(w, { ...still, crouch, f: 1, yaw }, 3, (x) => x.p[1] < b.y - 1.5); if (w.p[1] < b.y - 1.5) off++; }
  }
  console.log(`over the edge, walking and crouched, ${off} times of ${clear.length * 6}`); assert(off > clear.length * 4, 'people do not get down over the edge');
}
{ // ---------- creatures go through, and so do the trial runs of bots: their input has no `leaves` ----------
  const { leaves, ...trial } = still; assert(leaves); for (const b of clear) { const e = run(body([b.x, b.y + 2, b.z]), trial, 3, (x) => x.ground); assert(e.p[1] < b.y - 1, 'a trial run landed on leaves'); }
}
{ // ---------- shots: nothing in the world's rays, a beam both ways, and a rocket ----------
  for (const b of clear) for (const [from, d] of [[2, -1], [-2, 1]]) assert(S.rayWorld([b.x, b.y + from, b.z], [0, d, 0]) > 2.5, 'a ray stops at the leaves');
  const real = Date.now; let t = real(); Date.now = () => t;
  for (const w of ['rail', 'rocket']) for (const down of [true, false]) {
    const b = clear.find((x) => x.y - S.ground.height(x.x, x.z) < 12 && S.rayWorld([x.x, x.y + 1.6, x.z], [0, -1, 0]) > 7), low = [b.x, S.ground.height(b.x, b.z) + 0.01, b.z], up = [b.x, b.y + 0.01, b.z], casts = [];
    const st = { level: 'mirewood', bots: 0, dials: ON }, g = sim.create(st, level, { send() {}, cast: (m) => casts.push(m) }), join = (name) => { const { id } = g.join(name, `key-${name}-0123456789`); g.enter(id, false); return st.players[id]; }, a = join('Ann'), c = join('Bob');
    const [me, you] = down ? [up, low] : [low, up]; Object.assign(a, { p: [...me], hp: 100 }); Object.assign(c, { p: [you[0] + 0.3, you[1], you[2]], hp: 100 }); const hp = c.hp;
    const o = [me[0], me[1] + S.eyeUp(a), me[2]], to = [c.p[0], c.p[1] + 0.9, c.p[2]], d = to.map((x, i) => x - o[i]), l = Math.hypot(...d);
    g.message(a.id, { t: 'fire', w, d: d.map((x) => x / l) }); for (let i = 0; i < 90 && c.hp === hp && !c.dead; i++) { t += 1000 / 60; g.tick(1 / 60, t); Object.assign(c, { p: [you[0] + 0.3, you[1], you[2]], v: [0, 0, 0] }); }
    assert(c.hp < hp || c.dead, `a ${w} fired ${down ? 'down' : 'up'} through the leaves does not hit`);
  }
  Date.now = real; S.setLevel(on);
}
{ // ---------- the tops lie where the page draws the leaves ----------
  for (const id of ['mirewood', 'sandbox']) {
    const l = tuned(levels.find((x) => x.id === id), ON), list = listOf(JSON.parse(JSON.stringify(l))), world = new THREE.Group(); if (S.wood) grow(S, S.wood, world, { value: 0 }); walkLook(S, world);
    const M = new THREE.Matrix4(), rays = new THREE.Raycaster(), drawn = []; for (const m of world.children) if (['spray', 'crown'].includes(m.name)) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); drawn.push({ m: M.clone(), geo: m.geometry, x: M.elements[12], y: M.elements[13], z: M.elements[14], thick: Math.hypot(M.elements[4], M.elements[5], M.elements[6]) }); }
    assert.equal(drawn.length, list.length, `${id}: as many bunches as are drawn`);
    let off = 0, n = 0; const mesh = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); mesh.matrixAutoUpdate = false;
    drawn.forEach((d, i) => { const b = list.find((o) => Math.abs(o.x - d.x) < 1e-4 && Math.abs(o.z - d.z) < 1e-4 && Math.abs(o.y - d.y) < 0.5); assert(b, `${id}: no top for the bunch at ${show([d.x, d.y, d.z])}`); if (i % 9) return; mesh.geometry = d.geo; mesh.matrixWorld.copy(d.m);
      for (let k = 0; k < 8; k++) for (const r of [0.3, 0.8]) { const x = b.x + Math.cos(k * 0.785) * b.a * r, z = b.z + Math.sin(k * 0.785) * b.a * r, y = topAt(b, x, z); if (y === null) continue; rays.set(new THREE.Vector3(x, b.y + 9, z), new THREE.Vector3(0, -1, 0)); const hit = rays.intersectObject(mesh)[0]; assert(hit, `${id}: no leaves drawn under the feet at ${show([x, y, z])}`); assert(Math.abs(hit.point.y - y) < 0.34 * d.thick, `${id}: the feet are ${(y - hit.point.y).toFixed(2)} m off the leaves`); off += Math.abs(hit.point.y - y); n++; } });
    console.log(`${id}: ${list.length} bunches, feet ${(off / n).toFixed(2)} m from the drawn leaves on average`);
  }
  S.setLevel(on);
}
console.log('leaf landing ok');
process.exit(0);
