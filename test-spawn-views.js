// Nobody starts a life looking at a wall: every place to start of every level, in every match mode, an unfinished level too.
// `node test-spawn-views.js`. The rule and its numbers are in facing.js. A failure names the place: move it, or open up what stands round it.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { MODES } from './public/modes.js';
import { AHEAD, facing, view, walled } from './facing.js';
import { places } from './mode-places.js';
import { starts } from './advance-starts.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const levels = S.allLevels(level), deg = (a) => Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 180 / Math.PI);
const say = (v) => `${v.ahead.toFixed(1)} m to the first thing ahead, ${v.chest.toFixed(1)} m to a low one, ${Math.round(v.near * 100)}% of the view is near`;
const straight = (s, to) => Math.atan2(s[0] - to[0], s[2] - to[2]);

{ // the rule itself, on a small level: a floor with a wall 2 m before the start, then a hole with walls on all sides
  const box = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 }), small = (...more) => S.setLevel({ ...levels[0], boxes: [box(-40, -1, -40, 40, 0, 40), ...more], spawns: [[0, 0, 20]], vehicles: [] });
  const s = [0, 0, 20], mid = [0, 0, 0];
  small(); assert.equal(facing(s, mid), 0, 'with nothing in the way one looks at the middle');
  small(box(-3, 0, 17, 3, 5, 18)); assert(walled(view(s, 0)), 'a wall 2 m ahead is not seen'); const yaw = facing(s, mid); assert(!walled(view(s, yaw)) && Math.abs(deg(yaw)) <= 90, `turned ${deg(yaw)} degrees`);
  small(box(-12, 0, 14, 12, 5, 15)); assert(walled(view(s, 0)), 'a wide wall 5 m ahead fills the view');
  small(box(-3, 0, -40, -2, 5, 40), box(2, 0, -40, 3, 5, 40)); assert(!walled(view(s, 0)), 'looking along a passage is fine');
  small(box(-3, 0, 16, 3, 5, 17), box(-3, 0, 23, 3, 5, 24), box(-3, 0, 17, -2, 5, 23), box(2, 0, 17, 3, 5, 23)); assert(walled(view(s, facing(s, mid))), 'a closed hole has no open side, and the test below has to say so');
}

let all = 0, turned = 0; const bad = [];
for (const l of levels) {
  S.setLevel(l); S.setCrates(0); const line = places(l.id, 'line');
  const from = [...l.spawns, ...(l.sides ?? []).flatMap((t) => t.spawns)].map((s) => ({ s, to: [0, 0, 0], of: 'every mode but Advance' }));
  for (const i of line.keys()) for (const attack of [true, false]) for (const s of starts(l.id, line, i, attack)) from.push({ s, to: line[i].p, of: `Advance, ${attack ? 'attacking' : 'defending'} ${'ABC'[i]}` });
  for (const { s, to, of } of from) {
    const yaw = facing(s, to), v = view(s, yaw); all++; if (walled(view(s, straight(s, to)))) turned++; else assert.equal(yaw, straight(s, to), `${l.id} ${s}: turned without need`);
    if (walled(v)) bad.push(`${l.id}, ${of}, start ${s}: no side is open. ${say(v)}`);
  }
  // where a level is the same for both teams, half round, so are the looks
  for (const s of l.spawns) { const o = l.spawns.find((q) => q !== s && Math.abs(q[0] + s[0]) < 0.01 && Math.abs(q[2] + s[2]) < 0.01 && Math.abs(q[1] - s[1]) < 0.01); if (o && l.sides) assert.equal(Math.abs(deg(facing(o, [0, 0, 0]) - facing(s, [0, 0, 0]))), 180, `${l.id}: ${s} and ${o} look different ways`); }
}
assert.equal(bad.length, 0, `\n${bad.join('\n')}\nnothing may be nearer than ${AHEAD} m`);
console.log(`${all} places to start on ${levels.length} levels: none looks at a wall, ${turned} are turned away from one`);

{ // what the game does with it, in every mode: where people and bots really look when they start and when they come back
  let n = 0;
  for (const l of levels) for (const mode of Object.keys(MODES)) {
    const st = { level: l.id, mode, bots: 0 }, sent = [], game = create(st, level, { send(id, m) { if (m.t === 'spawn') sent.push(m); }, cast() {} }), crowd = [];
    for (let i = 0; i < 6; i++) { const { id } = game.join(`P${i}`, `key-${i}`); game.enter(id, false); crowd.push(st.players[id]); }
    const tick = () => game.tick(1 / 60, now += 17); tick(); S.setLevel(levels.find((o) => o.id === st.level)); assert.equal(st.level, l.id);
    for (let k = 0; k < 8; k++) {
      sent.length = 0; for (const p of crowd) Object.assign(p, { dead: true, respawn: 0 }); tick();
      for (const m of sent) { n++; const v = view([m.p[0], m.p[1] - 0.05, m.p[2]], m.yaw); assert(!walled(v), `${l.id}, ${mode}: someone starts at ${m.p} looking at a wall. ${say(v)}`); }
    }
  }
  assert(n > 2000, `only ${n} starts`); console.log(`${n} starts in the game, in ${Object.keys(MODES).length} modes: nobody looks at a wall`);
}
