// @scry.entry
// id: code.arena-hill-test~d6e57bbc
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:king-of-the-hill", "king-of-the-hill"]
// summary: >
//   Checks King of the Hill's circles on every level (how wide, no belt, no edge, room, a way to every place bots stand in them), the announcer's line, the circle's colour and that bots stay in it. Also: test-hill.js, hill on a conveyor, Hill moved, tintOf.
// applies: >
//   changing hill-places.js, adding a level, a red hill test
// seeded_questions:
//   - "What checks that no hill is on a conveyor belt?"
//   - "What checks how wide the hill is?"
//   - "test-hill.js"
// @scry.entry.end
// King of the Hill: its circle has room on every level and lies on no conveyor belt, the announcer is told each time it moves, the bots
// hold it, and it has the colour of whoever holds it. `node test-hill.js`. How it scores is in test-modes.js; tools/hill-bots.js measures the bots.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LINES } from './public/announcer.js';
import * as S from './public/shared.js';
import { HILL_R, HILL_WIDE } from './public/modes.js';
import { outline, tintOf } from './public/objective.js';
import { graph, route } from './paths.js';
import { places } from './mode-places.js';
import { floorAt, hills, ringPoints } from './hill-places.js';
import { MOVE, inside } from './mode-hill.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const kept = {}, HILL = (id) => (kept[id] ??= hills(id)); // worked out once
const DT = 1 / 60, WIDER = { pocket: 10, moonshot: 8.5 }; // the others are HILL_WIDE, and so is Moonshot's middle one

{ // every circle on every level
  assert.equal(HILL_WIDE, 6.25, 'half of the 12.5 it was until 2027-01-02');
  for (const l of S.allLevels(level).filter((l) => !l.hidden)) { // no mode is played on a hidden one
    S.setLevel(l); const all = hills(l.id), g = graph(l.ways ? l : { ...l, ways: [], free: true, also: ringPoints(l.id) }); assert(all.length >= 3, `${l.id} has ${all.length} circles`);
    all.forEach(({ p, r, lo, hi, stand }, k) => {
      const name = `${l.id}, the circle at ${p}`; assert.equal(r, l.id === 'moonshot' && k === 0 ? HILL_WIDE : WIDER[l.id] ?? HILL_WIDE, `${name} is ${r} wide`);
      // no belt under it or within half a metre: the nearest point of each belt to the middle
      for (const b of S.belts) { const d = Math.hypot(Math.max(b.min[0] - p[0], 0, p[0] - b.max[0]), Math.max(b.min[2] - p[2], 0, p[2] - b.max[2])); assert(Math.abs(b.max[1] - p[1]) > 4 || d > r + 0.5, `${name} is ${(d - r).toFixed(1)} m from a belt`); }
      let n = 0, room = 0;
      for (let x = -r; x <= r; x += 0.5) for (let z = -r; z <= r; z += 0.5) {
        if (Math.hypot(x, z) > r) continue; n++;
        const f = floorAt(p[0] + x, p[1], p[2] + z); assert(f !== null, `${name}: nothing to stand on at ${p[0] + x}, ${p[2] + z}`);
        if (f < p[1] + (S.ground ? 3.5 : 2.5) && !S.blocked([p[0] + x, f + 0.05, p[2] + z])) room++;
      }
      assert(room / n > (r < 8 ? 0.65 : 0.75), `${name}: room in ${Math.round(room / n * 100)}% of it`); assert(hi - lo < 7);
      assert(stand.length > (r < 8 ? 17 : 30) && stand.every((q) => inside({ p: q }, all[k]) && !S.blocked([q[0], q[1] + 0.05, q[2]]) && !S.beltAt(q)), name);
      for (const s of l.spawns) assert(route(g, [s[0], s[1] + 0.05, s[2]], stand[k * 7 % stand.length]), `${name}: no way there from ${s}`);
      for (const q of stand) assert(route(g, [l.spawns[0][0], l.spawns[0][1] + 0.05, l.spawns[0][2]], q), `${name}: a bot that goes to ${q} finds no way`);
      for (const q of all.slice(k + 1)) assert(Math.hypot(...q.p.map((v, i) => v - p[i])) > r, `${name} is almost the same as ${q.p}`);
      for (const [x, y, z] of outline(p, r)) assert(Math.abs(Math.hypot(x - p[0], z - p[2]) - r) < 1e-6 && y > lo - 1.5 && y < hi + 3);
    });
  }
  for (const id of ['vantage3']) { // its six higher platforms have a hill too, and nobody in a nest above one or on the ground below one counts as in it
    S.setLevel(S.allLevels(level).find((l) => l.id === id)); const high = hills(id).filter((h) => Math.abs(h.p[0]) === 94.5);
    assert.deepEqual(high.map((h) => h.p[1]).sort((a, b) => a - b), [8, 8, 10, 10, 12, 12], id);
    for (const h of high) { assert(!inside({ p: [h.p[0], 0, h.p[2]] }, h), 'below'); if (h.p[2]) assert(!inside({ p: [Math.sign(h.p[0]) * 98, h.p[1] + 6, Math.sign(h.p[2]) * 98] }, h), 'in the nest'); }
  }
  { // Mirewood's: dry all over, no jump pad in them or at their edge, and a middle without a tree or a wall
    S.setLevel(S.allLevels(level).find((l) => l.id === 'mirewood')); const all = hills('mirewood'); assert.equal(all.length, 7);
    for (const { p, r } of all) {
      assert(S.pads.every((q) => Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) > r + 1), `a jump pad in the circle at ${p}`);
      for (let x = -r; x <= r; x += 0.5) for (let z = -r; z <= r; z += 0.5) { const d = Math.hypot(x, z), at = [p[0] + x, S.ground.height(p[0] + x, p[2] + z), p[2] + z]; if (d <= r) assert(!S.wet(at), `water in the circle at ${p}`); if (d < 1.5) assert(!S.blocked([at[0], at[1] + 0.3, at[2]]), `something in the middle of the circle at ${p}`); }
    }
  }
  S.setLevel(S.allLevels(level).find((l) => l.id === 'sunder')); for (const use of [undefined, 'zones', 'sites', 'line']) assert(places('sunder', use).every((z) => z.r === HILL_R), 'the circles of the other modes are as they were');
  console.log('its circles are 6.25 m wide to each side, 10 on Pocket, 8.5 on Moonshot\'s islands, clear of every belt and edge, and can be reached');
}
{ // the announcer: once for each move, for everybody, and not when a match starts
  const log = [], st = { mode: 'hill', level: 'sandbox' }, game = create(st, level, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) }), said = () => log.filter((m) => m.t === 'hill');
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } }, { id } = game.join('Me', 'key'); game.enter(id, false);
  run(MOVE / 1000 - 1); assert.equal(said().length, 0, 'not for the first circle'); const zone = () => log.findLast((m) => m.t === 's').gm.marks[0].p, was = zone();
  run(2); assert.deepEqual(said(), [{ t: 'hill', what: 'move' }]); assert.notDeepEqual(zone(), was); run(MOVE / 1000); assert.equal(said().length, 2);
  const page = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'); assert(LINES.includes('Hill moved')); assert.match(page, /hill\(\) \{ announce\('Hill moved'\)/);
  assert(fs.statSync(new URL('assets/voice/hill-moved.mp3', import.meta.url)).size > 10000, 'the recording is there');
  console.log('the announcer says "Hill moved" once each time it moves');
}
{ // the colour
  const colourOf = (id) => ({ 1: 0x00e5ff, 2: 0xff8a1f })[id], zone = (by) => tintOf({ k: 'zone', by }, colourOf);
  assert.equal(zone(1), 0x00e5ff); assert.equal(zone(2), 0xff8a1f); assert.equal(zone(-1), 0xff4040); assert.equal(zone(0), 0xf4f7ff);
  assert.equal(tintOf({ k: 'zone', team: 1 }, colourOf), 0x10c4ec); assert.equal(tintOf({ k: 'relic', by: 1 }, colourOf), 0xffc861);
  console.log('it has the colour of whoever holds it');
}
{ // the bots, on a level of each kind: with a circle of 5 m and nothing to hold them they were in it 2 to 15% of the time. Since 2027-01-02 it has a quarter of
  // the ground it had, so fewer are in it at once: it is 13 to 20% on Orbit and 5 to 11% on Sunder,
  // by seed, where it was 23 to 33% and 14 to 18%; and nobody is in it for up to half and 60% of the time. Other numbers in bot-hold.js did not change that
  for (const [id, least, held] of [['orbit', 0.1, 0.42], ['sunder', 0.04, 0.33], ['moonshot', 0.09, 0.45], ['mirewood', 0.2, 0.55]]) {
    let zone = null, frags = 0, bot = 0, inIt = 0, t = 0, some = 0; const st = { mode: 'hill', level: id }, game = create(st, level, { send() {}, cast(m) { if (m.t === 's') zone = m.gm?.marks[0]; if (m.t === 'kill') frags++; } });
    for (let i = 0; i < 150 / DT; i++) { // what a bot wants was within 9 m when it last thought about it, and it may have been flung away since: 0.25 s at its speed
      now += DT * 1000; game.tick(DT, now); if (i < 15 / DT || !zone || st.overUntil) continue;
      const bots = Object.values(st.players).filter((p) => !p.dead), z = HILL(id).find((h) => h.p[0] === zone.p[0] && h.p[2] === zone.p[2]), n = bots.filter((p) => inside(p, z)).length; bot += bots.length; inIt += n; t++; if (n) some++;
      if (i % 30 === 0) for (const b of bots) if (b.hp > 45 && b.ai.want && !b.ai.fly) assert(Math.hypot(b.ai.want[0] - b.p[0], b.ai.want[2] - b.p[2]) < 9.5 + 0.25 * Math.hypot(...b.v), 'a long way for something it does not need');
    }
    assert(inIt / bot > least && some / t > held, `${id}: bots are in it ${Math.round(inIt / bot * 100)}% of the time, and somebody is ${Math.round(some / t * 100)}%`); assert(frags > 15, `${id}: ${frags} frags`);
  }
  console.log('bots stay in it, and still fight');
}
