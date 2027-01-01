// @scry.entry
// id: code.arena-thin-ice-test~1d69c879
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "thin-ice", "pane", "topic:testing", "testing"]
// summary: >
//   Checks thin ice in ArenaCraft with real guns: nobody behind a pane is hurt or pulled by any gun, from in front, from above or from below, and with the pane
//   gone each of them is; whoever leans past it, vehicles, crates and bots' eyes as well, and that the Sandbox has one. Also: test-thin-ice.js, blast through a pane.
// applies: >
//   changing blasts, adding a gun, changing thin ice, a red thin ice test
// seeded_questions:
//   - "What checks that no gun reaches through thin ice?"
//   - "test-thin-ice.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
process.env.FILL = '0'; // no bots
const S = await import('./public/shared.js'), sim = await import('./sim.js'), { default: level } = await import('./level.js');
let now = 1e12; Date.now = () => now;

const box = (x0, x1, y0, y1, z0, z1, more) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0, ...more }), ice = { pane: true, bare: true };
// a pane 6 m wide and 4 m high across the middle, and one in the floor of a deck 4 m up
const yard = (pane) => ({ ...level, id: 'yard', levels: undefined, pads: [], items: [], crates: undefined, dummies: undefined, flyers: undefined, belts: undefined, spawns: [[40, 0, 40], [40, 0, -40]],
  boxes: [box(-60, 60, -1, 0, -60, 60), box(20, 27, 3.5, 4, -10, 10), box(33, 40, 3.5, 4, -10, 10), ...(pane ? [box(-3, 3, 0, 4, -0.25, 0.25, ice), box(27, 33, 3.5, 4, -10, 10, ice)] : [])] });
const play = (l) => { S.setLevel(l); const heard = [], st = {}, g = sim.create(st, l, { cast: (m) => heard.push(m), send: (id, m) => { if (m.t === 'push') heard.push({ ...m, to: id }); } }), person = (n) => { const { id } = g.join(n, `${n}-0123456789abcdef`); g.enter(id, false); return id; };
  const me = person('One'), foe = person('Two'), run = (ms) => { for (let t = 0; t < ms; t += 16) { now += 16; g.tick(0.016, now); } };
  const put = (id, p, to) => Object.assign(st.players[id], { p: [...p], v: [0, 0, 0], yaw: Math.atan2(p[0] - to[0], p[2] - to[2]), hp: 100, dead: false, low: false, hist: [], slow: null, safe: 0, pushed: null });
  return { st, g, me, foe, run, put, heard };
};
const guns = Object.keys(level.weapons); assert(guns.length > 8);
// one fires every gun at the other, held for a while where it can be; returns how much health each gun took, and how far it moved them
function volley(l, from, at, aim) {
  const t = play(l), out = {};
  for (const gun of guns) {
    const w = S.WEAPONS[gun]; t.run(2500); t.put(t.me, from, at); t.put(t.foe, at, from); t.st.rockets = []; t.st.assist = 1; // with all the help in aiming there is
    const p = t.st.players[t.me], foe = t.st.players[t.foe]; let lost = 0; t.heard.length = 0;
    for (let i = 0; i < 12; i++) { p.p = [...from]; p.ready = 0; p.cool = {}; p.bars = {}; if (w.ammo) p.ammo[gun] = 9; const o = [p.p[0], p.p[1] + S.eyeUp(p), p.p[2]], d = aim.map((x, k) => x - o[k]), n = Math.hypot(...d);
      if (w.charge) { t.g.message(t.me, { t: 'charge', w: gun }); t.run(2600); p.ready = 0; }
      t.g.message(t.me, { t: 'fire', w: gun, d: d.map((x) => x / n) }); t.run(w.kind === 'rocket' ? 500 : 120); lost += 100 - foe.hp; foe.hp = 100; if (lost) break; if (foe.dead) { lost = 100; break; } }
    out[gun] = { lost, moved: t.heard.some((m) => m.t === 'push' && m.to === t.foe) }; // people move in their own browser, so the server tells them they are pushed
  }
  return out;
}
for (const [name, from, at, aim] of [
  ['straight at it', [0, 0.01, 4], [0, 0.01, -1], [0, 1.2, -1]], ['right behind it', [0, 0.01, 3], [0, 0.01, -0.7], [0, 1.2, -0.7]], ['from a slant', [1.5, 0.01, 3], [0.3, 0.01, -0.8], [0.3, 1.2, -0.8]],
  ['down through the floor', [30, 4.01, 1.5], [30, 0.01, 0], [30, 1.5, 0]], ['up through the floor', [30, 0.01, 2], [30, 4.01, 0], [30, 4.6, 0]],
]) {
  const kept = volley(yard(true), from, at, aim), through = Object.entries(kept).filter(([, r]) => r.lost || r.moved); assert.deepEqual(through, [], `${name}: some guns reach through`);
  const open = volley(yard(false), from, at, aim), missed = Object.entries(open).filter(([, r]) => !r.lost).map(([k]) => k); // and with no pane there each of them does, or this would show nothing
  assert.deepEqual(missed, [], `${name}: some guns miss with no pane there`); assert(open.gravity.moved && open.rocket.moved);
  console.log(`${name}: none of ${guns.length} guns reaches through thin ice, and all do with none there`);
}
{ // somebody who leans past its edge is hurt, and so is whoever stands on the side of the blast
  const t = play(yard(true)); t.put(t.me, [6, 0.01, 6], [3, 0, 0]); t.put(t.foe, [3.2, 0.01, -0.8], [6, 0, 6]); const p = t.st.players[t.me]; p.ready = 0;
  const o = [6, 0.01 + S.eyeUp(p), 6], d = [3.6, 0, -1].map((x, i) => x - o[i]), n = Math.hypot(...d); t.g.message(t.me, { t: 'fire', w: 'rocket', d: d.map((x) => x / n) }); t.run(600); assert(t.st.players[t.foe].hp < 100, 'past the edge a blast still hurts');
}
{ // a vehicle and a crate behind it; bots do not see through it
  const l = { ...yard(true), crates: [{ p: [0, 0, -1.5] }], vehicles: [{ kind: 'buggy', p: [0, 0.05, -5], yaw: 0 }], vehiclesAlways: true }; const t = play(l); t.run(100); t.put(t.me, [0, 0.01, 5], [0, 0, 0]);
  const p = t.st.players[t.me]; for (let i = 0; i < 6; i++) { p.ready = 0; p.p = [0, 0.01, 5]; t.g.message(t.me, { t: 'fire', w: 'rocket', d: [0, -0.1, -0.995] }); t.run(500); } assert(!t.heard.some((m) => m.t === 'boom' && m.k !== undefined), 'a crate went up behind thin ice');
  assert(S.rayWorld([0, 1.5, 5], [0, 0, -1]) < 5, 'looks end at it');
}
{ // the Sandbox has one, with a dummy behind it, and the picture is made from it
  const sand = S.allLevels(level).find((x) => x.id === 'sandbox'), pane = sand.boxes.filter((b) => b.pane); assert(pane.length && pane.every((b) => b.bare)); assert(sand.dummies.some((d) => d[0] > pane[0].min[0] && d[0] < pane[0].max[0] && d[2] < pane[0].min[2] && pane[0].min[2] - d[2] < 4));
  const { panes } = await import('./public/thin-ice.js'), THREE = await import('three'), world = new THREE.Group(); S.setLevel(sand); panes(world, S); assert.equal(world.children.length, pane.length);
  S.setLevel(S.allLevels(level)[0]); const none = new THREE.Group(); panes(none, S); assert.equal(none.children.length, 0); console.log('the Sandbox has thin ice, with a dummy behind it');
}
