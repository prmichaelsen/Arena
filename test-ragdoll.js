// @scry.entry
// id: code.arena-ragdoll-test~fb9b10a0
// kind: code
// status: active
// weight: 0.35
// tags: ["topic:arena", "arena", "topic:practice-dummy", "practice-dummy", "topic:ragdoll", "ragdoll", "crash-test-dummy"]
// summary: >
//   Checks the loose bodies of ArenaCraft's practice dummies: 300 random throws, in which every joint holds, every limb swings and the dummy
//   stands up again, and then real shots at a dummy in the Sandbox, drawn from the server's messages as a page does it. Also: test-ragdoll.js, ragdoll
//   test, joints hold, stands up again, put back in its place.
// rationale: >
//   A limb that comes off or a dummy that stays on the floor shows only now and then, and nobody would see it in a few tries by hand.
// applies: >
//   changing public/ragdoll.js or public/dummy.js, changing how dummies are knocked about in sim.js
// seeded_questions:
//   - "Which test checks the crash-test dummies' ragdoll?"
//   - "test-ragdoll.js dummies"
// depends_on: ["code.arena-ragdoll~79e630a9"]
// @scry.entry.end
// The practice dummies' loose bodies: thrown a few hundred ways, every piece stays on its joint, the limbs flop, and the
// dummy gets up again. Then the whole way from the gun: each pushing gun fired at a dummy in the Sandbox, drawn as a page would.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import level from './level.js';
import * as S from './public/shared.js';
import { create } from './sim.js';
import { ragdoll, RODS, REST, AT } from './public/ragdoll.js';
globalThis.document = { createElement: () => ({ getContext: () => ({ beginPath() {}, moveTo() {}, arc() {}, fill() {} }) }) };
const { dummy } = await import('./public/dummy.js');

let seed = 7; const luck = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; Math.random = luck;
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const loosest = (p) => Math.max(...RODS.map(([a, b, l]) => Math.abs(far(p[a], p[b]) - l)));
const JOINTS = { elbow: ['shoulderL', 'elbowL', 'handL'], knee: ['hipR', 'kneeR', 'footR'], waist: ['neck', 'waist', 'hipL'], neck: ['neck', 'nape', 'head'], shoulder: ['neck', 'shoulderR', 'elbowR'], hip: ['waist', 'hipL', 'kneeL'] };
const angle = (p, [a, b, c]) => { const u = new THREE.Vector3(...p[AT[a]]).sub(new THREE.Vector3(...p[AT[b]])), w = new THREE.Vector3(...p[AT[c]]).sub(new THREE.Vector3(...p[AT[b]])); return u.angleTo(w) * 180 / Math.PI; };

{ // thrown any way, at any speed, and dropped back on the floor
  const swing = Object.fromEntries(Object.keys(JOINTS).map((k) => [k, []])); let worst = 0, longest = 0, lowest = 9;
  for (let n = 0; n < 300; n++) {
    const r = ragdoll(luck), go = [(luck() - 0.5) * 50, 2 + luck() * 15, (luck() - 0.5) * 50], seen = {}; let y = 0, lying = null, t = 0;
    r.jolt([...go], true); assert.equal(r.state, 'loose');
    for (; r.state !== 'still'; t += 1 / 60) {
      assert(t < 9, 'it never got up'); go[1] -= 16 / 60; y += go[1] / 60;
      if (y <= 0) {
        y = 0; const was = go[1];
        if (was < -5) { go[0] *= 0.6; go[1] = -0.45 * was; go[2] *= 0.6; r.jolt([0, go[1] - was, 0], false); } else { go[1] = 0; go[0] *= 0.9; go[2] *= 0.9; lying ??= t; }
      }
      const before = r.p.map((a) => [...a]); r.step(1 / 60, y > 0.6, go);
      assert(r.p.every((a) => a.every(Number.isFinite))); worst = Math.max(worst, loosest(r.p)); if (y === 0) lowest = Math.min(lowest, ...r.p.map((a) => a[1]));
      for (const k in JOINTS) { const now = angle(r.p, JOINTS[k]); (seen[k] ??= [now, now]); seen[k] = [Math.min(seen[k][0], now), Math.max(seen[k][1], now)]; }
      if (r.state === 'still') assert(before.every((a, i) => far(a, REST[i]) < 0.03), 'it jumps into its stand');
    }
    assert(r.p.every((a, i) => far(a, REST[i]) === 0), 'it stands as it did'); longest = Math.max(longest, t - lying);
    for (const k in seen) swing[k].push(seen[k][1] - seen[k][0]);
  }
  assert(worst < 0.03, `a joint came ${worst} m apart`); assert(longest < 4, `one took ${longest} s to get up`); assert(lowest > 0, `${lowest} m: into the floor`);
  const usual = Object.entries(swing).map(([k, l]) => [k, l.sort((a, b) => a - b)[l.length / 2]]); for (const [k, s] of usual) assert(s > 50, `the ${k} only swings ${s} degrees`);
  console.log(`300 throws: joints hold within ${(worst * 1000).toFixed(0)} mm, up at most ${longest.toFixed(1)} s after landing, swing ${usual.map(([k, s]) => `${k} ${s.toFixed(0)}`).join(', ')} degrees`);
}
{ // how it is drawn
  const g = new THREE.Group(), d = dummy(g, () => () => {}), f = g.getObjectByProperty('isSkinnedMesh', true); assert.equal(f.material.length, 3); assert.equal(f.geometry.groups.length, 3);
  const v = new THREE.Vector3(), box = (o = new THREE.Box3()) => { o.makeEmpty(); f.updateMatrixWorld(true); f.skeleton.update(); for (let i = 0; i < f.geometry.attributes.position.count; i++) o.expandByPoint(f.getVertexPosition(i, v)); return o; };
  const b = box(); assert(b.min.y > -0.02 && b.min.y < 0.03 && b.max.y > 1.75 && b.max.y < 1.86, `it stands from ${b.min.y} to ${b.max.y} m`); assert(b.max.x < 0.55 && b.min.x > -0.55);
  const named = f.skeleton.bones; assert.equal(named.length, 12, 'head, neck, two to the body, two to each arm and leg');
  const at = f.geometry.attributes; let most = 0; for (let i = 0; i < at.position.count; i++) { v.fromBufferAttribute(at.position, i); const was = v.clone(); most = Math.max(most, f.getVertexPosition(i, v).distanceTo(was)); } assert(most < 1e-5, 'it stands as it was made');
  let t = 0; const p = [0, 0, 0]; for (let i = 0; i < 90; i++) d.update(1 / 60, p, 2, 0, 0, false); assert.equal(d.limp.state, 'still');
  for (let i = 0; i < 40; i++, t += 1 / 60) d.update(1 / 60, [12 * t, 8 * t, 3 * t], 2, 0, 0, t > 0.1);
  assert.equal(d.limp.state, 'loose'); const s = box(); assert(far(s.min.toArray(), [0, 0.9, 0]) < 2.6 && far(s.max.toArray(), [0, 0.9, 0]) < 2.6, 'all of it is near its middle'); assert(!f.skeleton.bones.some((x) => !Number.isFinite(x.quaternion.w)));
}
{ // the way from the gun, as a page sees it: 30 pictures a second from the server, drawn 80 ms late
  const real = Date.now; let now = real(); Date.now = () => now;
  try {
    const st = { level: 'sandbox', bots: 0 }; let snaps = []; const sim = create(st, level, { cast: (m) => { if (m.t === 's') snaps.push(m); }, send() {} });
    const id = sim.join('Tester', 'k').id; sim.enter(id, false); const me = st.players[id]; for (let i = 0; i < 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); }
    const two = Object.values(st.players).filter((p) => p.dummy).slice(0, 2), pages = two.map((p) => { const g = new THREE.Group(); return { p, d: dummy(g, () => () => {}), said: 0 }; });
    const pass = (sec, see = () => {}) => { for (let i = 0; i < sec * 60; i++) {
      now += 1000 / 60; sim.tick(1 / 60, now); snaps = snaps.slice(-12); const t = now - 80;
      for (const w of pages) {
        const rows = snaps.map((m) => ({ t: m.now, r: m.ps.find((r) => r[0] === w.p.id) })); let k = rows.length - 1; while (k > 0 && rows[k].t > t) k--;
        const a = rows[k], b = rows[k + 1] ?? a, u = a === b ? 0 : Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))), at = [1, 2, 3].map((j) => a.r[j] + (b.r[j] - a.r[j]) * u), hp = rows.at(-1).r[6];
        if (w.said !== 1e6 - hp) { w.said = 1e6 - hp; if (!w.said) w.d.whole(); }
        w.d.update(1 / 60, at, w.p.yaw, 0, 0, S.rayWorld([at[0], at[1] + 0.3, at[2]], [0, -1, 0]) > 0.9);
      }
      see(pages[0].d.limp, i / 60);
    } };
    pass(2); const [d] = two;
    for (const w of ['rocket', 'gravity', 'pulse', 'rail', 'sniper', 'shotgun'].filter((k) => S.WEAPONS[k])) {
      me.p = [d.p[0], 0.01, d.p[2] + 6]; me.ready = 0; me.cool = {}; if (S.WEAPONS[w].ammo) me.ammo[w] = 5; sim.message(id, { t: 'fire', w, d: [0, w === 'rocket' ? -0.28 : -0.06, -1] });
      let loose = 0, up = null, bent = 0, high = 0; pass(7.5, (l, t) => { high = Math.max(high, d.p[1]); if (l.state === 'loose') { loose++; up = null; bent = Math.max(bent, 180 - angle(l.p, JOINTS.elbow), 180 - angle(l.p, JOINTS.knee)); assert(loosest(l.p) < 0.03); } else if (l.state === 'still' && loose) up ??= t; });
      console.log(`${w}: ${high.toFixed(1)} m up, limp for ${(loose / 60).toFixed(1)} s, bent by ${bent.toFixed(0)} degrees, standing after ${up?.toFixed(1)} s`);
      if (w !== 'shotgun' || loose) { assert(loose > 20, `${w} leaves it stiff`); assert(bent > 60, `${w}: its limbs hardly bend: ${bent}`); assert(up && up < 7, `${w}: it is not up again`); }
      let stirred = 0; pass(4, (l) => { stirred += l.state !== 'still'; }); assert.equal(d.hp, 1e6, 'whole again'); assert.equal(stirred, 0, 'being put back in its place threw it about');
    }
    assert.equal(pages[1].d.limp.state, 'still');
  } finally { Date.now = real; S.setLevel(level); }
}
console.log('loose dummies ok');
