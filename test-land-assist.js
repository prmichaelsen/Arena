// @scry.entry
// id: code.arena-land-assist-test~087eecbc
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:testing", "testing", "land-assist", "topic:movement", "movement"]
// summary: >
//   Checks the room setting Land Assist, on and off: a fall a little below a crate's top or a little beside its edge ends on it, one well short does not, nobody is
//   lifted while rising or while steering away, rails are nothing to land on, a wall higher than a jump and half a metre stays shut, and the host's tick box
//   reaches server and page. Also: test-land-assist.js, land-assist.js, crate jump, margin, sloped ground's edge.
// applies: >
//   changing land-assist.js or move(), changing how high people jump
// seeded_questions:
//   - "What checks Land Assist?"
//   - "test-land-assist.js"
// @scry.entry.end
// `node test-land-assist.js`, a second or two.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { RISE, REACH } from './public/land-assist.js';
import { DIALS, changes, normal, tuned, withChanges } from './public/dials.js';
import * as sim from './sim.js';
import level from './level.js';

const box = (min, max, more) => ({ min, max, c: 0, ...more }), DT = 1 / 125, TOP = 1.4, EAST = -Math.PI / 2, WEST = -EAST; // yaw EAST runs along +x
const yard = (boxes, more) => ({ ...level, levels: undefined, boxes: [box([-60, -1, -60], [60, 0, 60]), ...boxes], pads: [], items: [], spawns: [[-50, 0, -50]], ...more });
const crate = yard([box([0, 0, -0.7], [TOP, TOP, 0.7])]); // as the crates on the maps: 1.4 m each way
const play = (on, l = crate) => S.setLevel(tuned(l, { ...normal(), landassist: +on }));
const idle = { f: 0, s: 0, jump: false, yaw: EAST }, body = (p, v = [0, 0, 0], ground = false) => ({ p: [...p], v: [...v], ground });
// falls or runs until it has stood for a moment: where it came down first
function fall(e, input = idle, dt = DT) { for (let t = 0; t < 4; t += dt) { S.move(e, input, dt); if (e.ground) return e; } throw new Error('never came down'); }
const on = (e, top = TOP) => Math.abs(e.p[1] - top) < 0.01;

for (const dt of [1 / 125, 1 / 60, 1 / 30]) { // the page's steps, the server's, and a slow server's
  // feet `low` metres under the top at the moment they meet the side, at a run
  const short = (low) => on(fall(body([-S.HALF - 0.001, TOP - low, 0], [12, -4, 0]), { ...idle, f: 1 }, dt));
  for (const [low, lands] of [[0.1, true], [0.25, true], [0.4, true], [0.65, false], [1, false]]) { play(true); assert.equal(short(low), lands, `${low} m under the top, on, step ${dt}`); play(false); assert.equal(short(low), false, `${low} m under the top, off`); }
  // straight down `gap` metres beside the edge, on every side and off a corner, with no key held
  const beside = (x, z, v = [0, -3, 0], input = idle) => fall(body([x, TOP + 1, z], v), input, dt);
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]]) for (const [gap, lands] of [[0.05, true], [0.15, true], [0.25, true], [0.4, false], [0.8, false]]) {
    const at = (d) => (d ? 0.7 * d + d * (S.HALF + gap) : 0), go = () => beside(0.7 + at(dx), at(dz));
    play(true); const e = go(); assert.equal(on(e), lands, `${gap} m beside the edge ${dx},${dz}, on, step ${dt}: ${e.p}`);
    if (lands) { const p = [...e.p]; for (let i = 0; i < 250; i++) S.move(e, idle, dt); assert(on(e) && Math.hypot(e.p[0] - p[0], e.p[2] - p[2]) < 0.01, 'it does not stay there'); }
    play(false); assert(!on(go()), `${gap} m beside the edge, off`);
  }
  // who steers away from it is left alone, and so is who comes down on a floor only a step lower
  play(true); assert(!on(beside(-S.HALF - 0.1, 0, [0, -3, 0], { ...idle, f: 1, yaw: WEST })), 'drawn back against the keys');
  play(true, yard([box([0, 0, -5], [5, 0.3, 5])])); const e = beside(-S.HALF - 0.15, 0); assert(Math.abs(e.p[0] + S.HALF + 0.15) < 1e-6 && on(e, 0), `drawn to a low step: ${e.p}`);
}
{ // somebody who flies close past one thing towards another is not drawn onto the first
  const pass = (...more) => { play(true, yard([box([-20, 0, 0.55], [-12, 3, 3]), ...more])); return fall(body([-19, 3.5, 0], [18, -2, 0]), { ...idle, f: 1 }); }; // 15 cm beside a wall of 3 m
  const e = pass(box([-11.9, 0, -2], [-6, TOP, 0.4])); assert(on(e) && Math.abs(e.p[2]) < 0.01, `drawn off their way: ${e.p}`); assert(on(pass(), 3), 'with nothing else to land on');
}
{ // jumps from everywhere on three levels: with it on none ends lower than without
  let s = 5, better = 0; const R = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (const id of ['orbit', 'sunder', 'mirewood']) { const l = S.allLevels(level).find((x) => x.id === id), lv = [tuned(l, { ...normal(), landassist: 0 }), l]; S.setLevel(l);
    for (let k = 0; k < 1500; k++) { const b = l.boxes[Math.floor(R() * l.boxes.length)], p = [0, 1, 2].map((i) => (i === 1 ? b.max[1] + 0.02 : b.min[i] + R() * (b.max[i] - b.min[i]))), yaw = R() * 6.28; if (S.blocked(p) || (S.ground?.over(p[0], p[2]) && S.ground.height(p[0], p[2]) > p[1])) continue;
      const [was, now] = lv.map((x) => { S.setLevel(x); const d = S.dir(yaw, 0), e = body(p, [d[0] * S.SPEED, 0, d[2] * S.SPEED], true); for (let i = 0; i < 300; i++) { S.move(e, { ...idle, f: 1, jump: i === 0, yaw }, DT); if ((i && e.ground) || e.p[1] < S.LOST) break; } return e.p[1]; });
      assert(now > was - 0.05, `${id}: a jump from ${p} at ${yaw} ends at ${now}, not ${was}`); better += now > was + 0.05; } }
  assert(better > 50, `${better}`); console.log(`jumps on three levels: ${better} end higher with it, none lower`);
}
{ // on its edge: with most of the body over nothing it stays, as it always did
  for (const o of [true, false]) { play(o); const e = body([-S.HALF + 0.05, TOP + 0.01, 0], [0, 0, 0], true); for (let i = 0; i < 500; i++) S.move(e, idle, DT); assert(on(e) && Math.abs(e.p[0] + S.HALF - 0.05) < 0.01, `it slid off: ${e.p}`); }
}
for (const high of [0.01, 1.4, 3]) { // real jumps from a run, let go at every 10 cm, over a gap and onto what is higher: none that worked is lost, and what is new is what the margins give
  const deck = (d) => yard([], { boxes: [box([-60, -1, -60], [-d, 0, 60]), box([-60, -9, -60], [60, -8, 60]), box([0, -3, -6], [8, high, 6])] });
  const far = (o) => { const list = []; for (let d = 2; d < 30; d += 0.1) { play(o, deck(d)); const e = body([-d - S.HALF, 0.001, 0], [S.SPEED, 0, 0], true); S.move(e, { ...idle, f: 1, jump: true }, DT); let up = e.p[1]; while (!e.ground) { S.move(e, { ...idle, f: 1 }, DT); assert(e.v[1] <= 0 || e.p[1] - up < 0.1, 'lifted while rising'); up = e.p[1]; } if (on(e, high) && e.p[0] > -1) list.push(d); } return list; }; // the deck they leave ends where they jump
  const was = far(false), now = far(true); assert(was.every((d) => now.includes(d)), 'a jump that worked fails'); const more = now.at(-1) - was.at(-1), late = (y) => Math.sqrt(S.JUMP ** 2 - 2 * S.GRAVITY * y) / S.GRAVITY;
  const most = S.SPEED * (late(high - RISE) - late(high)) + REACH + 0.3; assert(more > 0.5 && more <= most, `${more} m further, at most ${most}`);
  console.log(`a running jump to a deck ${high.toFixed(1)} m up: lands from ${was.at(-1).toFixed(1)} m before it without Land Assist, ${now.at(-1).toFixed(1)} m with it`);
}
{ // how high a wall a jump gets onto, pressed against it: a jump and RISE, no more, and never while rising
  const high = (o) => { let best = 0; for (let h = 2; h < 6; h += 0.05) { play(o, yard([box([0, 0, -6], [6, h, 6])])); const e = body([-1, 0.001, 0], [0, 0, 0], true); for (let i = 0; i < 1000; i++) { const v = e.v[1], y = e.p[1]; S.move(e, { ...idle, f: 1, jump: true }, DT); if (v > 0.2) assert(e.p[1] - y < v * DT + 1e-3, 'lifted while rising'); if (e.ground && on(e, h)) { best = h; break; } } } return best; };
  const was = high(false), now = high(true), jump = S.JUMP ** 2 / 2 / S.GRAVITY; assert(was <= jump && now > was && now <= jump + RISE + 0.01, `${was} and ${now}`); console.log(`a jump of ${jump.toFixed(2)} m gets onto ${was.toFixed(2)} m without, ${now.toFixed(2)} m with it`);
}
{ // not onto a rail, and not where there is no room to stand
  const shut = (...b) => { play(true, yard(b)); return fall(body([-S.HALF - 0.001, TOP - 0.2, 0], [12, -4, 0]), { ...idle, f: 1 }); };
  assert(on(shut(box([0, 0, -5], [0.15, TOP, 5], { rail: true })), 0), 'onto a rail'); assert(on(shut(box([0, 0, -5], [0.15, TOP, 5])), 0), 'onto a bar');
  assert(on(shut(box([0, 0, -5], [0.15, TOP, 5]), box([0.15, 0, -5], [0.3, TOP, 5]))), 'a floor of narrow boards is a floor'); assert(on(shut(box([0, 0, -5], [5, TOP, 5]), box([0, TOP + 1, -5], [5, 5, 5])), 0), 'into a gap of 1 m');
  play(true); assert(on(fall(Object.assign(body([-S.HALF - 0.001, TOP - 0.2, 0], [12, -4, 0]), { unaided: true }), { ...idle, f: 1 }), 0), 'a bot that tries out a move counts on help'); // else the infected dash where only help saves them, and fall off Orbit half as often again
  play(true, { ...crate, helpTo: 1 }); assert(on(fall(body([-S.HALF - 0.001, TOP - 0.2, 0], [12, -4, 0]), { ...idle, f: 1 }), 0) && on(fall(body([-S.HALF - 0.2, TOP + 1, 0], [0, -3, 0])), 0), 'above the height to which a level wants help');
  play(true, yard([box([0, 0, -5], [5, TOP, 5]), box([0, TOP, -5], [5, 5, 5])])); const e = fall(body([-S.HALF - 0.2, TOP + 1, 0], [0, -3, 0])); assert(Math.abs(e.p[0] + S.HALF + 0.2) < 1e-6, 'drawn to a seam in a wall');
}
{ // sloped ground: the upper edge of a slope too steep to climb, from just below it, and not from further down
  const h = []; for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) h.push(i < 10 ? 0 : 6);
  const hill = yard([box([-60, -3, -60], [-40, -2, -40])], { ground: { x: 0, z: 0, step: 2, w: 20, d: 20, h }, spawns: [[10, 0, 20]] }), at = (x, y) => on(fall(body([x, y, 20], [8, -2, 0]), { ...idle, f: 1 }), 6); // it rises from x 18 to 20
  play(true, hill); assert(at(19.75, 5.6), 'just below the edge'); assert(!at(19.3, 4.5), 'from far below the edge'); play(false, hill); assert(!at(19.75, 5.6), 'off');
}
{ // the setting: on in a new room, the host's to change, at once, and the page moves by the same rules
  assert.equal(DIALS.landassist.normal, 1); assert.equal(DIALS.landassist.name, 'Land Assist'); assert.deepEqual(DIALS.landassist.words, ['off', 'on']); assert(!DIALS.landassist.more);
  const said = [], st = { bots: 0 }, g = sim.create(st, crate, { send() {}, cast: (m) => said.push(JSON.parse(JSON.stringify(m))) }), join = (n) => { const { id } = g.join(n, `key-${n}`); g.enter(id, false); return id; }, a = join('Ann'), b = join('Bob');
  const now = () => { g.tick(1 / 60, Date.now()); return S.assisted; }; assert.equal(now(), true); g.message(b, { t: 'dials', set: { landassist: 0 } }); assert.equal(now(), true, 'somebody else than the host set it');
  g.message(a, { t: 'dials', set: { landassist: 0 } }); assert.equal(now(), false); const m = said.find((x) => x.t === 'dials'); assert.deepEqual(m.which, ['landassist']); S.setLevel(crate); assert.equal(S.assisted, true); S.setLevel(withChanges(crate, m)); assert.equal(S.assisted, false, 'the page');
  g.message(a, { t: 'dials', set: { landassist: 1 } }); assert.equal(now(), true); S.setLevel(withChanges(tuned(crate, { ...normal(), landassist: 0 }), changes(crate))); assert.equal(S.assisted, true);
}
assert(REACH < S.HALF && RISE < S.STEP);
console.log('land assist ok');
process.exit(0);
