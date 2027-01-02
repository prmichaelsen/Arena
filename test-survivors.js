// @scry.entry
// id: code.arena-survivor-marks-test~809ed2ea
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak"]
// summary: >
//   Plays Outbreak in the simulator, keeps what a page would know, and checks that the infected have a mark over exactly the living survivors, that it goes when one turns, and that survivors, watchers and other modes have none. Also: test-survivors.js, survivorMarks, pointAt.
// applies: >
//   changing survivors.js or who counts as a survivor in Outbreak
// seeded_questions:
//   - "What checks who sees the survivors in Outbreak?"
//   - "test-survivors.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inView, pointAt, survivorMarks } from './public/survivors.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60;
{ // a real match, seen as a page sees it: who is there from `who`, where they are and whether they live from the snapshots
  const people = new Map(); let gm = null, turned = 0, looked = 0, fewer = 0, most = 0, late = 0, longest = 0; const st = { mode: 'outbreak', level: 'sandbox', bots: 9, botsHere: 9 };
  const marksOf = (me) => survivorMarks(undefined, 'outbreak', gm, people, me, people.get(me)?.snaps.at(-1)?.p ?? [0, 0, 0]);
  const game = create(st, level, { send() {}, cast(m) {
    if (m.t === 'who') for (const w of m.ps) { const old = people.get(w.id); if (old?.side === 'well' && w.side === 'sick') turned++; people.set(w.id, { snaps: [], dead: true, ...old, ...w }); }
    if (m.t !== 's') return;
    gm = m.gm; for (const [id, x, y, z, , , , , , dead, paused] of m.ps) { const w = people.get(id); if (w) Object.assign(w, { dead: !!dead, paused, snaps: [{ p: [x, y, z] }] }); }
    const real = Object.values(st.players).filter((p) => !p.dummy && !p.flyer && !p.wander && !p.beast && !p.board), live = real.filter((p) => !p.sick && !p.dead && !p.away && !p.paused).map((p) => p.id).sort();
    // who is infected is sent at once when someone turns, and twice a second otherwise: a new round may be that much late
    if (real.some((p) => !!p.sick !== (people.get(p.id)?.side === 'sick'))) { late++; longest = Math.max(longest, late); return; } late = 0;
    for (const p of real) { const got = marksOf(p.id); if (!p.sick || !gm.round) { assert.equal(got, undefined, 'a survivor sees no marks, and between rounds nobody does'); continue; }
      assert.deepEqual(got.map((k) => k.by).sort(), live, 'one over each living survivor, and over nobody else'); assert.equal(got.filter((k) => k.near).length, live.length ? 1 : 0); looked++; most = Math.max(most, got.length); if (got.length < most) fewer++; }
  } });
  const { id } = game.join('Me', 'key'); game.enter(id, false);
  for (let i = 0; i < 200 / DT; i++) { now += DT * 1000; game.tick(DT, now); }
  assert(longest * DT <= 0.6, `${longest} ticks late`); assert(looked > 1000 && turned > 3 && fewer > 0 && most > 3, `${looked} ${turned} ${fewer} ${most}`);
  console.log(`Outbreak: in ${looked} looks by the infected a mark over every living survivor and nobody else, ${most} at most; ${turned} turned and lost theirs`);
}
{ // the cases one by one
  const w = (id, side, x, more) => [id, { id, side, snaps: [{ p: [x, 0, 0] }], dead: false, paused: 0, ...more }], people = new Map([w(1, 'sick', 0), w(2, 'well', 30), w(3, 'well', -8), w(4, 'sick', 2), w(5, 'well', 1, { dead: true }), w(6, 'well', 1, { paused: 1 }), w(7, undefined, 1)]), gm = { round: 9000 };
  const of = (me, mode = 'outbreak', g = gm) => survivorMarks(undefined, mode, g, people, me, [0, 0, 0]);
  assert.deepEqual(of(1), [{ k: 'human', by: 2, near: false }, { k: 'human', by: 3, near: true }]);
  people.get(3).side = 'sick'; assert.deepEqual(of(1).map((m) => [m.by, m.near]), [[2, true]], 'gone as soon as they turn');
  assert.equal(of(2), undefined, 'a survivor'); assert.equal(of(0), undefined, 'the big screen'); assert.equal(of(1, 'outbreak', { round: 0 }), undefined, 'between rounds'); assert.equal(of(1, 'titan'), undefined); const had = [{ k: 'zone' }]; assert.equal(survivorMarks(had, 'hill', gm, people, 1, [0, 0, 0]), had);
}
{ // which way the pointer points
  const d = { firstChild: { style: { transform: '' } } }, turn = (...a) => { pointAt(d, ...a); return d.firstChild.style.transform; };
  assert.equal(turn(true, 1, 0), 'rotate(-90deg)', 'to the right'); assert.equal(turn(true, -1, 0), 'rotate(90deg)', 'to the left'); assert.match(turn(true, 0, 1), /rotate\(-?180deg\)/, 'up'); assert.equal(turn(false, 1, 0), '', 'down at the head');
  assert(inView({ x: 0.9, y: 0.95 }, false, 30), 'in view up to the edge'); assert(inView({ x: 0.2, y: 2 }, false, 3), 'the head above the screen, the rest in front of me'); assert(!inView({ x: 0.2, y: 2 }, false, 30)); assert(!inView({ x: 1.1, y: 0 }, false, 3)); assert(!inView({ x: 0, y: 0 }, true, 3), 'behind me');
}
const page = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8'); assert.equal(page.match(/survivorMarks\(/g)?.length, 1, 'the page uses it');
