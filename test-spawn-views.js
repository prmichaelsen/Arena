// Nobody starts a life looking at a wall or out of the level: every place to start of every level, in every match mode, an unfinished level too.
// `node test-spawn-views.js`. The rules and their numbers are in facing.js. A failure names the place: move it to the left or the right, to
// where the middle of the level, or the circle in Advance, can be seen. Only if that cannot be done, give it a direction that leads into the level.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { MODES } from './public/modes.js';
import { facing, looking, outward, view, walled } from './facing.js';
import { places } from './mode-places.js';
import { starts } from './advance-starts.js';
import { LETTERS } from './public/modes.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const levels = S.allLevels(level), deg = (a) => Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 180 / Math.PI), straight = (s, to) => Math.atan2(s[0] - to[0], s[2] - to[2]);
const say = (v) => `${v.ahead.toFixed(1)} m to the first thing ahead, ${v.chest.toFixed(1)} m to a low one, ${Math.round(v.near * 100)}% of the view is near and ${Math.round(v.long * 100)}% goes far`;
// what there is to run to on the level in play
const goals = (l) => [...l.spawns, ...l.items.map((i) => i.p), ...places(l.id).map((z) => z.p)];
// what is wrong with a start, or null
const fault = (s, to, all) => { const yaw = facing(s, to), v = view(s, yaw); return walled(v) ? `looks at a wall: ${say(v)}` : outward(s, yaw, to, all) ? `looks out of the level, ${deg(yaw - straight(s, to))} degrees off` : null; };

{ // the rules themselves, on a small level: a floor with a wall before the start
  const box = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 }), small = (...more) => S.setLevel({ ...levels[0], boxes: [box(-40, -1, -40, 40, 0, 40), ...more], spawns: [[0, 0, 20]], vehicles: [] });
  const s = [0, 0, 20], mid = [0, 0, 0], all = [[0, 0, 0], [10, 0, -5], [-10, 0, -5], [0, 0, -30], [-3, 0, 5], [4, 0, 2]];
  small(); assert.equal(facing(s, mid), 0, 'one looks at the middle'); assert.equal(fault(s, mid, all), null);
  assert.equal(deg(facing([0, 0, 20, 90], mid)), 90, 'or where the place says'); assert.deepEqual(looking(s, undefined), s); assert.deepEqual(looking(s, 90), [0, 0, 20, 90]);
  assert.equal(fault(looking(s, 30), mid, all), null, 'a little to the side is still into the level'); assert.match(fault(looking(s, 180), mid, all), /out of the level/, 'not to its edge'); assert.match(fault(looking(s, 100), mid, all), /out of the level/);
  small(box(-3, 0, 17, 3, 5, 18)); assert.match(fault(s, mid, all), /a wall/, 'a wall 2 m ahead'); assert.equal(facing(s, mid), 0, 'and nothing turns them away from it by itself');
  small(box(-12, 0, 14, 12, 5, 15)); assert.match(fault(s, mid, all), /a wall/, 'a wide wall 5 m ahead fills the view');
  small(box(-20, 0, 8, 20, 5, 9)); assert.match(fault(s, mid, all), /a wall/, 'and a wider one 11 m ahead'); small(box(-2, 0, 8, 2, 5, 9)); assert.equal(fault(s, mid, all), null, 'a narrow one there is fine');
  small(box(-3, 0, -40, -2, 5, 40), box(2, 0, -40, 3, 5, 40)); assert.equal(fault(s, mid, all), null, 'looking along a passage is fine');
  const slit = (z, sill, top, wide = 12) => [box(-wide, 0, z - 1, wide, sill, z), box(-wide, top, z - 1, wide, 6, z)]; // a wall with an opening from `sill` to `top` all along it
  small(...slit(18, 1.1, 2)); assert.match(fault(s, mid, all), /a wall/, 'a firing slit 2 m ahead is a wall, though one sees far through it'); small(...slit(18, 0.9, 2.9)); assert.match(fault(s, mid, all), /a wall/, 'and so is a window');
  small(...slit(8, 1.1, 2, 20)); assert.match(fault(s, mid, all), /a wall/, 'and a wide one 12 m ahead'); small(...slit(-20, 1.1, 2, 30)); assert.equal(fault(s, mid, all), null, 'but not one 40 m off');
  small(box(-12, 0, 17, -1.2, 6, 18), box(1.2, 0, 17, 12, 6, 18), box(-1.2, 2.4, 17, 1.2, 6, 18)); const door = view(s, 0); assert(door.ahead > 20 && door.chest > 20, 'a door is open');
  small(box(-12, 0, 14, 12, 1.1, 15)); assert.equal(fault(s, mid, all), null, 'low cover is none'); small(box(-12, 0, 14, 12, 1.1, 15), box(-12, 2.2, 8, 12, 6, 9)); assert.equal(fault(s, mid, all), null, 'nor with a roof far behind it');
}

let all = 0, own = 0; const bad = [];
for (const l of levels) {
  S.setLevel(l); S.setCrates(0); const line = places(l.id, 'line'), to = goals(l);
  const from = [...l.spawns, ...(l.sides ?? []).flatMap((t) => t.spawns)].map((s) => ({ s, at: [0, 0, 0], of: 'every mode but Advance' }));
  for (const i of line.keys()) for (const attack of [true, false]) for (const s of starts(l.id, line, i, attack)) from.push({ s, at: line[i].p, of: `Advance, ${attack ? 'attacking' : 'defending'} ${LETTERS[i]}` });
  for (const { s, at, of } of from) { all++; if (s[3] !== undefined) own++; const no = fault(s, at, to); if (no) bad.push(`${l.id}, ${of}, start ${s} ${no}`); }
}
assert.equal(bad.length, 0, `\n${bad.join('\n')}`);
console.log(`${all} places to start on ${levels.length} levels: none looks at a wall or out of the level; ${own} have a direction of their own, all others look at the middle or the circle`);

{ // what the game does with it, in every mode: where people and bots really look when they start and when they come back
  let n = 0;
  for (const l of levels) for (const mode of Object.keys(MODES)) {
    const st = { level: l.id, mode, bots: 0 }, sent = [], game = create(st, level, { send(id, m) { if (m.t === 'spawn') sent.push(m); }, cast() {} }), crowd = [];
    for (let i = 0; i < 6; i++) { const { id } = game.join(`P${i}`, `key-${i}`); game.enter(id, false); crowd.push(st.players[id]); }
    const tick = () => game.tick(1 / 60, now += 17); tick(); S.setLevel(levels.find((o) => o.id === st.level)); assert.equal(st.level, l.id);
    for (let k = 0; k < 8; k++) {
      sent.length = 0; for (const p of crowd) Object.assign(p, { dead: true, respawn: 0 }); tick();
      for (const m of sent) { n++; assert.equal(m.p.length, 3); const v = view([m.p[0], m.p[1] - 0.05, m.p[2]], m.yaw); assert(!walled(v), `${l.id}, ${mode}: someone starts at ${m.p} looking at a wall. ${say(v)}`); }
    }
  }
  assert(n > 2000, `only ${n} starts`); console.log(`${n} starts in the game, in ${Object.keys(MODES).length} modes: nobody looks at a wall`);
}
